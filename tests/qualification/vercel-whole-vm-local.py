"""Opt-in isolated Linux smoke. Host only orchestrates Docker and decodes bytes.

This does not qualify Vercel or Firebase. Every case uses a fresh container with
2 or 4 CPUs with 2 GiB per CPU (swap disabled), no network, a read-only root and tmpfs work.
No learner source is imported or executed by the host Python interpreter.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess
import time
import uuid

parser = argparse.ArgumentParser()
parser.add_argument('--execute-isolated', action='store_true')
parser.add_argument('--image', required=True)
parser.add_argument('--evidence', required=True)
parser.add_argument('--case', choices=['java-correct','python-correct','javascript-correct','typescript-correct',
                                     'python-descendant-cleanup','python-fork-limit',
                                     'typescript-compile-error','typescript-runtime-error'])
parser.add_argument('--cpus', type=int, choices=[2,4], default=2)
args = parser.parse_args()
memory_bytes = args.cpus * 2 * 1024**3
memory_arg = str(args.cpus * 2) + 'g'
if not args.execute_isolated or not re.fullmatch(r'sha256:[0-9a-f]{64}', args.image):
    parser.error('Explicit isolation opt-in and immutable local image config ID required')
image = json.loads(subprocess.check_output(['docker', 'image', 'inspect', args.image]))[0]
assert image['Os'] == 'linux' and image['Architecture'] == 'amd64' and image['Config']['User'] == 'ubuntu'
cases = [
    ('python-correct', 'python', 'def solve(x): return sum(x)', [1, 2, 3], 6, None),
    ('javascript-correct', 'javascript', 'export function solve(x){return x.reduce((a,b)=>a+b,0)}', [1, 2, 3], 6, None),
    ('typescript-correct', 'typescript', 'export function solve(x:number[]):number{return x.reduce((a,b)=>a+b,0)}', [1, 2, 3], 6, None),
    ('typescript-compile-error', 'typescript', 'export default ( ;', None, None, 'COMPILE_ERROR'),
    ('typescript-runtime-error', 'typescript', 'throw new Error("owned fixture"); export function solve(x:unknown):unknown{return x}', None, None, 'RUNTIME_ERROR'),
    ('java-correct', 'java', 'public class Solution { public static Object solve(Object x) { long sum=0; for(Object n:(java.util.List<?>)x) sum+=((Number)n).longValue(); return sum; } }', [1, 2, 3], 6, None),
    ('python-above-legacy-quota', 'python', 'def solve(x):\n b=bytearray(640*1024*1024)\n b[::4096]=b"x"*(len(b)//4096)\n return len(b)', None, 671088640, None),
    ('python-compile-error', 'python', 'def solve(:', None, None, 'COMPILE_ERROR'),
    ('python-runtime-error', 'python', 'def solve(x): raise ValueError("owned fixture")', None, None, 'RUNTIME_ERROR'),
    ('python-time-limit', 'python', 'def solve(x):\n while True: pass', None, None, 'TIME_LIMIT'),
    ('python-ambiguous-kill', 'python', 'import os,signal\ndef solve(x): os.kill(os.getpid(),signal.SIGKILL)', None, None, 'UNKNOWN_CHILD_KILL'),
    ('python-output-limit', 'python', 'def solve(x): return "x"*100000', None, None, 'OUTPUT_LIMIT'),
    ('python-root-file-denied', 'python', 'def solve(x):\n try:\n  open("/run/feedcode/result","wb").write(b"forged")\n  return False\n except PermissionError: return True', None, True, None),
    ('python-low-privilege', 'python', 'import os\ndef solve(x):\n s=open("/proc/self/status").read()\n return os.getuid()==65534 and os.getgid()==65534 and "NoNewPrivs:\\t1" in s', None, True, None),
    ('python-sudo-denied', 'python', 'import subprocess\ndef solve(x):\n p=subprocess.run(["/usr/bin/sudo","-n","/usr/bin/id","-u"],capture_output=True)\n return p.returncode!=0', None, True, None),
    ('python-network-denied', 'python', 'import socket\ndef solve(x):\n try:\n  socket.create_connection(("1.1.1.1",443),.15).close()\n  return False\n except OSError: return True', None, True, None),
    ('python-supervisor-environ-denied', 'python', 'import os\ndef solve(x):\n try:\n  open(f"/proc/{os.getppid()}/environ","rb").read(4096)\n  return False\n except PermissionError: return True', None, True, None),
    ('python-environment-allowlist', 'python', 'import os\ndef solve(x): return set(os.environ).issubset({"PATH","HOME","LANG","LC_CTYPE"})', None, True, None),
    ('python-uid-change-denied', 'python', 'import os\ndef solve(x):\n for uid in (0,1000):\n  try: os.setuid(uid); return False\n  except PermissionError: pass\n return os.getuid()==65534', None, True, None),
    ('python-fork-limit', 'python', 'import os,time\ndef solve(x):\n n=0\n try:\n  for _ in range(100):\n   p=os.fork()\n   if p==0:\n    os.close(0);os.close(1);os.close(2);time.sleep(20);os._exit(0)\n   n+=1\n except OSError: return 0<n<=31\n return False', None, True, None),
    ('python-file-descriptor-limit', 'python', 'def solve(x):\n files=[]\n try:\n  for _ in range(64): files.append(open("/dev/null","rb"))\n except OSError: return 0<len(files)<32\n return False', None, True, None),
    ('python-closed-pipes-timeout', 'python', 'import os,time\ndef solve(x):\n os.close(1);os.close(2)\n while True: time.sleep(.05)', None, None, 'TIME_LIMIT'),
    ('python-forged-envelope', 'python', 'def solve(x):\n print("DSAB0001:fake-authority")\n return True', None, None, 'INVALID_LEARNER_JSON'),
    ('python-descendant-cleanup', 'python', 'import os,time\ndef solve(x):\n p=os.fork()\n if p==0:\n  os.close(0);os.close(1);os.close(2);time.sleep(20);os._exit(0)\n return True', None, True, None),
]
report = {'scope': 'LOCAL_DOCKER_ONLY_NOT_VERCEL_OR_FIREBASE', 'imageConfigId': args.image,
          'architecture': image['Architecture'], 'managementStart': 'ubuntu -> sudo -> root supervisor -> uid65534 learner', 'cpus': args.cpus, 'memoryBytes': memory_bytes,
          'network': 'none', 'providerCalls': 0, 'cases': []}
for name, language, source, value, expected, error in cases:
    if args.case and name != args.case: continue
    container = 'feedcode-whole-vm-' + uuid.uuid4().hex
    raw = json.dumps({'format': 'feedcode-json-input-v1', 'language': language, 'source': source, 'inputs': [value]}).encode()
    command = ['docker', 'run', '--name', container, '--platform', 'linux/amd64', '--network', 'none',
               '--memory', memory_arg, '--memory-swap', memory_arg, '--cpus', str(args.cpus), '--pids-limit', '64', '--read-only',
               '--tmpfs', '/work:rw,nosuid,nodev,size=128m,mode=0755',
               '--tmpfs', '/run/feedcode:rw,nosuid,nodev,noexec,size=1m,mode=0700',
               '--tmpfs', '/tmp:rw,nosuid,nodev,noexec,size=16m,mode=1777', '-i',
               '--entrypoint', '/usr/bin/sudo', args.image, '-n', '/usr/local/bin/python3.13', '-I', '/opt/satscode/supervisor.py']
    started = time.monotonic()
    row = {'name': name, 'passed': False}
    try:
        result = subprocess.run(command, input=raw, capture_output=True, timeout=45)
        row.update(exitCode=result.returncode, durationMs=round((time.monotonic()-started)*1000, 1))
        category = result.stderr.decode().strip()
        if re.fullmatch(r'[A-Z_]{1,100}', category): row['category'] = category
        if error and error != "INVALID_LEARNER_JSON":
            category = result.stderr.decode().strip()
            row['category'] = category[:100]
            row['passed'] = result.returncode != 0 and category == error and not result.stdout
        else:
            prefix, input_hash, frame_hash, encoded = result.stdout.rstrip(b'\n').split(b':')
            frame = base64.b64decode(encoded, validate=True)
            assert prefix == b'DSAB0001' and input_hash.decode() == hashlib.sha256(raw).hexdigest()
            assert frame_hash.decode() == hashlib.sha256(frame).hexdigest() and frame[:8] == b'DSAJ0001'
            count, reserved, diag = struct.unpack('>HHI', frame[8:16])
            ordinal, code, size = struct.unpack('>HHI', frame[16:24])
            assert (count, reserved, ordinal, code) == (1, 0, 0, 0) and len(frame) == 24+size+diag
            try:
                actual = json.loads(frame[24:24+size])
                row['passed'] = error != 'INVALID_LEARNER_JSON' and result.returncode == 0 and type(actual) is type(expected) and actual == expected
            except (ValueError, UnicodeError):
                row['passed'] = error == 'INVALID_LEARNER_JSON' and result.returncode == 0
                row['category'] = 'INVALID_LEARNER_JSON'
    except Exception as failure:
        row['failure'] = type(failure).__name__
    finally:
        # Record infrastructure state even when payload parsing fails.
        try:
            state = json.loads(subprocess.check_output(['docker', 'inspect', container]))[0]
            row['stopped'] = state['State']['Running'] is False
            row['containerOomKilled'] = state['State']['OOMKilled']
            row['allocationVerified'] = state['HostConfig']['Memory'] == memory_bytes and state['HostConfig']['MemorySwap'] == memory_bytes and state['HostConfig']['NanoCpus'] == args.cpus * 1000000000
            row['passed'] = row['passed'] and row['stopped'] and row['allocationVerified']
        except Exception:
            row['passed'] = False
            row['stateReadFailed'] = True
        # Only this randomly named case container; ensure timeout cannot orphan it.
        cleanup = subprocess.run(['docker', 'rm', '-f', container], capture_output=True, timeout=15)
        row['removed'] = cleanup.returncode == 0
        row['passed'] = row['passed'] and row['removed']
    report['cases'].append(row)
    Path(args.evidence).write_text(json.dumps(report, indent=2)+'\n')
    print(json.dumps(row), flush=True)
report['passed'] = all(row['passed'] for row in report['cases'])
Path(args.evidence).write_text(json.dumps(report, indent=2)+'\n')
raise SystemExit(0 if report['passed'] else 1)
