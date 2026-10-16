"""Single-job JSON supervisor for a separately qualified Linux Vercel image.

Never invoke this on the developer host. The only public entrypoint checks Linux,
root identity, image-owned assets and a one-use sandbox marker before any child.
No private expectations, credentials, verdicts or financial evidence are accepted.
This source is NOT a qualified image or a native JavaScript observer.
"""
from __future__ import annotations

import base64
import ctypes
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import resource
import selectors
import shutil
import signal
import stat
import struct
import subprocess
import sys
import tempfile
import time

REQUEST_BYTES = 2_097_152
SOURCE_BYTES = 100_000
INPUT_BYTES = 262_144
PAYLOAD_BYTES = 65_536
DIAGNOSTIC_BYTES = 4_096
MAX_CASES = 256
CASE_SECONDS = 2.0
JOB_SECONDS = 25.0
LEARNER_UID = 65534
ROOT = Path("/opt/satscode")
LANGUAGES = {"python": ".py", "javascript": ".mjs", "typescript": ".ts", "java": ".java"}
EXECUTABLES = {"python": "/usr/local/bin/python3.13", "javascript": "/opt/node/bin/node", "typescript": "/opt/node/bin/node", "java": "/opt/java/bin/java"}
_MEMORY_GROUP = None
_SUPERVISOR_PID = os.getpid()
_ROOT_INPUT_DIGEST = None


def remember_input(raw):
    global _ROOT_INPUT_DIGEST
    require_linux_root()
    _ROOT_INPUT_DIGEST = hashlib.sha256(raw).hexdigest()


def write_protected_failure(category):
    require_linux_root()
    if _ROOT_INPUT_DIGEST is None:
        return
    phase = "COMPILE" if category.startswith("COMPILE_") else "EXECUTE"
    known = {"COMPILE_ERROR": "COMPILE_ERROR", "COMPILE_TIME_LIMIT": "TIME_LIMIT", "TIME_LIMIT": "TIME_LIMIT",
             "RUNTIME_ERROR": "RUNTIME_ERROR", "MEMORY_LIMIT": "MEMORY_LIMIT"}
    kind = known.get(category, "INFRASTRUCTURE")
    if kind == "INFRASTRUCTURE":
        phase = "SUPERVISE"
    raw = json.dumps({"format": "feedcode-runner-phase-failure-v1", "inputDigest": _ROOT_INPUT_DIGEST,
                      "phase": phase, "category": kind}, sort_keys=True, separators=(",", ":")).encode("ascii")
    state = Path("/run/feedcode")
    info = state.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o077:
        raise SupervisorFailure("UNSAFE_IMAGE")
    fd = os.open(state / "failure.pending", os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "wb") as file:
        file.write(raw)
        file.flush()
        os.fsync(file.fileno())
    os.link(state / "failure.pending", state / "failure", follow_symlinks=False)
    os.unlink(state / "failure.pending")


def learner_memory_group():
    global _MEMORY_GROUP
    require_linux_root()
    if _MEMORY_GROUP is None:
        require_asset(ROOT / "runtime-manifest.json")
        manifest = json.loads((ROOT / "runtime-manifest.json").read_text())
        # Existing images without this field retain the strict legacy policy.
        # Unknown or malformed policies never fall back to whole-VM execution.
        whole_vm = "resourcePolicy" in manifest
        name = "whole-vm-memory.py" if whole_vm else "memory-group.py"
        path = ROOT / name
        require_asset(path)
        if hashlib.sha256(path.read_bytes()).hexdigest() != manifest["assets"].get(name):
            raise SupervisorFailure("UNQUALIFIED_RUNTIME_IMAGE")
        spec = importlib.util.spec_from_file_location("feedcode_learner_memory_policy", path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        try:
            _MEMORY_GROUP = module.WholeVmMemory(manifest["resourcePolicy"]) if whole_vm else module.LearnerMemoryGroup()
        except BaseException:
            raise SupervisorFailure("INVALID_RESOURCE_POLICY" if whole_vm else "MEMORY_CGROUP_UNAVAILABLE") from None
    return _MEMORY_GROUP


def memory_pass_fds(policy):
    return policy.pass_fds if hasattr(policy, "pass_fds") else (policy.fd,)


def check_child_exit(policy, code):
    if policy.oom_killed():
        raise SupervisorFailure("MEMORY_LIMIT", 137)
    if hasattr(policy, "ambiguous_exit") and policy.ambiguous_exit(code):
        raise SupervisorFailure("UNKNOWN_CHILD_KILL", 70)


def write_protected_output(envelope):
    require_linux_root()
    if not isinstance(envelope, bytes) or len(envelope) > 90276:
        raise SupervisorFailure("OUTPUT_LIMIT")
    # Atomic publication only after complete output; partial files are never read as results.
    state = Path("/run/feedcode")
    info = state.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o077:
        raise SupervisorFailure("UNSAFE_IMAGE")
    fd = os.open(state / "result.pending", os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "wb") as file:
        file.write(envelope)
        file.flush()
        os.fsync(file.fileno())
    # Hard-link provides atomic no-overwrite publication on this private tmpfs.
    os.link(state / "result.pending", state / "result", follow_symlinks=False)
    os.unlink(state / "result.pending")


class SupervisorFailure(Exception):
    def __init__(self, category: str, exit_code: int = 70):
        self.category = category
        self.exit_code = exit_code


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise SupervisorFailure("INVALID_REQUEST")
        result[key] = value
    return result


def reject_constant(_):
    raise SupervisorFailure("INVALID_REQUEST")


def json_bytes(value) -> bytes:
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8", "strict")


def decode_request(raw: bytes):
    """Pure validation. Trusted server supplies input-only cases and fixed selection."""
    if not isinstance(raw, bytes) or not 1 <= len(raw) <= REQUEST_BYTES:
        raise SupervisorFailure("INVALID_REQUEST")
    try:
        request = json.loads(raw.decode("utf-8", "strict"), object_pairs_hook=unique_object, parse_constant=reject_constant)
        if type(request) is not dict or set(request) != {"format", "language", "source", "inputs"}:
            raise SupervisorFailure("INVALID_REQUEST")
        if request["format"] != "feedcode-json-input-v1" or request["language"] not in LANGUAGES:
            raise SupervisorFailure("UNSUPPORTED_INTERFACE")
        if type(request["source"]) is not str or not 1 <= len(request["source"].encode("utf-8", "strict")) <= SOURCE_BYTES:
            raise SupervisorFailure("INVALID_REQUEST")
        inputs = request["inputs"]
        if type(inputs) is not list or not 1 <= len(inputs) <= MAX_CASES:
            raise SupervisorFailure("INVALID_REQUEST")
        # Bound tree work before serializing per-case data. JSON finite numbers only.
        pending = [(inputs, 0)]
        nodes = 0
        while pending:
            value, depth = pending.pop()
            nodes += 1
            if nodes > 65_536 or depth > 32:
                raise SupervisorFailure("INVALID_REQUEST")
            if type(value) is float and not math.isfinite(value):
                raise SupervisorFailure("INVALID_REQUEST")
            if type(value) is dict:
                if nodes + len(pending) + len(value) > 65_536:
                    raise SupervisorFailure("INVALID_REQUEST")
                pending.extend((v, depth + 1) for v in value.values())
            elif type(value) is list:
                if nodes + len(pending) + len(value) > 65_536:
                    raise SupervisorFailure("INVALID_REQUEST")
                pending.extend((v, depth + 1) for v in value)
        encoded = tuple(json_bytes(value) for value in inputs)
        if any(len(value) > INPUT_BYTES for value in encoded):
            raise SupervisorFailure("INVALID_REQUEST")
        return request["language"], request["source"], encoded
    except (ValueError, TypeError, KeyError, UnicodeError, RecursionError, OverflowError):
        raise SupervisorFailure("INVALID_REQUEST") from None


def encode_frame(records, diagnostics: bytes) -> bytes:
    """No interpretation of learner stdout. Schedule ordinals are supervisor-owned."""
    if not 1 <= len(records) <= MAX_CASES or type(diagnostics) is not bytes or len(diagnostics) > DIAGNOSTIC_BYTES:
        raise SupervisorFailure("OUTPUT_LIMIT", 125)
    if sum(len(output) for _, output in records) + len(diagnostics) > PAYLOAD_BYTES:
        raise SupervisorFailure("OUTPUT_LIMIT", 125)
    chunks = [b"DSAJ0001", struct.pack(">HHI", len(records), 0, len(diagnostics))]
    for ordinal, (code, output) in enumerate(records):
        if type(code) is not int or not 0 <= code <= 255 or type(output) is not bytes:
            raise SupervisorFailure("INVALID_CHILD_RESULT")
        chunks.extend((struct.pack(">HHI", ordinal, code, len(output)), output))
    chunks.append(diagnostics)
    return b"".join(chunks)


def require_asset(path: Path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
        raise SupervisorFailure("UNSAFE_IMAGE")


def encode_envelope(frame: bytes, raw_input: bytes) -> bytes:
    """Canonical ASCII transport preserving opaque child bytes; no outcome authority."""
    if type(frame) is not bytes or not 16 <= len(frame) <= 67600 or type(raw_input) is not bytes or not 1 <= len(raw_input) <= REQUEST_BYTES:
        raise SupervisorFailure("INVALID_ENVELOPE")
    return (b"DSAB0001:" + hashlib.sha256(raw_input).hexdigest().encode("ascii") + b":"
            + hashlib.sha256(frame).hexdigest().encode("ascii") + b":" + base64.b64encode(frame) + b"\n")


def require_linux_root():
    if sys.platform != "linux" or os.geteuid() != 0:
        raise SupervisorFailure("REMOTE_LINUX_IMAGE_REQUIRED")
    if not shutil.rmtree.avoids_symlink_attacks:
        raise SupervisorFailure("UNSAFE_CLEANUP_RUNTIME")
    if any(value and (any(marker in key.upper() for marker in ('TOKEN','SECRET','PASSWORD','CREDENTIAL')) or key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        raise SupervisorFailure("CREDENTIALS_PRESENT")


def prctl(option, value):
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(option, value, 0, 0, 0) != 0:
        raise SupervisorFailure("SUPERVISION_UNAVAILABLE")


def learner_processes():
    result = []
    entries = tuple(Path("/proc").iterdir())
    if len(entries) > 4096:
        raise SupervisorFailure("PROCESS_LIMIT")
    for entry in entries:
        if not entry.name.isdecimal():
            continue
        try:
            lines = (entry / "status").read_text().splitlines()
            uid = next(line for line in lines if line.startswith("Uid:")).split()[1:]
            if str(LEARNER_UID) in uid:
                result.append(int(entry.name))
        except (FileNotFoundError, ProcessLookupError):
            continue
    return result


def cleanup_learners(process):
    # setsid/double-fork must not evade cleanup. This fresh sandbox has one learner UID/job.
    if process.poll() is None:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
    # A completed parent makes wait() return immediately. Give SIGKILL and
    # subreaper adoption time to finish instead of exhausting four busy scans.
    cleanup_deadline = time.monotonic() + 2
    while time.monotonic() < cleanup_deadline:
        for pid in learner_processes():
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
        try:
            remaining = cleanup_deadline - time.monotonic()
            if remaining <= 0:
                break
            process.wait(timeout=min(.05, remaining))
        except subprocess.TimeoutExpired:
            continue
        while True:
            try:
                pid, _ = os.waitpid(-1, os.WNOHANG)
                if pid == 0:
                    break
            except ChildProcessError:
                break
        if not learner_processes():
            return
        remaining = cleanup_deadline - time.monotonic()
        if remaining > 0:
            time.sleep(min(.01, remaining))
    raise SupervisorFailure("CLEANUP_UNCONFIRMED")


def child_limits():
    learner_memory_group().enter_child()
    prctl(38, 1)  # PR_SET_NO_NEW_PRIVS; no inherited privilege through exec/setuid binaries.
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_NPROC, (32, 32))
    resource.setrlimit(resource.RLIMIT_NOFILE, (32, 32))
    resource.setrlimit(resource.RLIMIT_FSIZE, (1_048_576, 1_048_576))
    os.setgroups([])
    os.setgid(LEARNER_UID)
    os.setuid(LEARNER_UID)
    prctl(1, signal.SIGKILL)
    if os.getppid() != _SUPERVISOR_PID:
        os._exit(70)


def run_child(command, data: bytes, scratch: Path, deadline: float, remaining_output: int):
    require_linux_root()
    if learner_processes():
        raise SupervisorFailure("PRIOR_CHILD_PRESENT")
    memory_group = learner_memory_group()
    selector = selectors.DefaultSelector()
    process = None
    output, errors = bytearray(), bytearray()
    at = 0
    try:
        process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                   cwd=scratch,
                                   env={"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": str(scratch), "LANG": "C.UTF-8"},
                                   close_fds=True, pass_fds=memory_pass_fds(memory_group), start_new_session=True, preexec_fn=child_limits, umask=0o077)
        for stream in (process.stdin, process.stdout, process.stderr):
            os.set_blocking(stream.fileno(), False)
        selector.register(process.stdout, selectors.EVENT_READ, "stdout")
        selector.register(process.stderr, selectors.EVENT_READ, "stderr")
        if data:
            selector.register(process.stdin, selectors.EVENT_WRITE, "stdin")
        else:
            process.stdin.close()
        while selector.get_map():
            check_child_exit(memory_group, process.poll())
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise SupervisorFailure("TIME_LIMIT", 124)
            for key, _ in selector.select(min(remaining, .1)):
                if key.data == "stdin":
                    try:
                        at += os.write(key.fd, data[at:at + 16384])
                    except BrokenPipeError:
                        at = len(data)
                    if at == len(data):
                        selector.unregister(key.fileobj)
                        process.stdin.close()
                    continue
                chunk = os.read(key.fd, 8192)
                if not chunk:
                    selector.unregister(key.fileobj)
                    continue
                target = output if key.data == "stdout" else errors
                target.extend(chunk)
                if len(output) + len(errors) > remaining_output or len(errors) > DIAGNOSTIC_BYTES:
                    raise SupervisorFailure("OUTPUT_LIMIT", 125)
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise SupervisorFailure("TIME_LIMIT", 124)
        try:
            code = process.wait(timeout=remaining)
        except subprocess.TimeoutExpired:
            raise SupervisorFailure("TIME_LIMIT", 124) from None
        check_child_exit(memory_group, code)
        return code if code >= 0 else min(255, 128 - code), bytes(output), bytes(errors)
    finally:
        try:
            selector.close()
        finally:
            if process is not None:
                try:
                    for stream in (process.stdin, process.stdout, process.stderr):
                        stream.close()
                finally:
                    cleanup_learners(process)


def read_input(deadline: float) -> bytes:
    selector = selectors.DefaultSelector()
    raw = bytearray()
    try:
        os.set_blocking(0, False)
        selector.register(0, selectors.EVENT_READ)
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0 or not selector.select(remaining):
                raise SupervisorFailure("INPUT_DEADLINE")
            chunk = os.read(0, 8192)
            if not chunk:
                return bytes(raw)
            raw.extend(chunk)
            if len(raw) > REQUEST_BYTES:
                raise SupervisorFailure("INVALID_REQUEST")
    finally:
        selector.close()


def check_typescript_source(source, executable, scratch, deadline, manifest):
    """Strip and syntax-check without importing candidate code or resetting time."""
    require_linux_root()
    parser = ROOT / "native/parse-source.mjs"
    require_asset(parser)
    if hashlib.sha256(parser.read_bytes()).hexdigest() != manifest["assets"].get("native/parse-source.mjs"):
        raise SupervisorFailure("UNQUALIFIED_RUNTIME_IMAGE")
    code, parsed, _ = run_child([str(executable), str(parser), "typescript"],
                               source.encode("utf-8"), scratch, deadline, SOURCE_BYTES + DIAGNOSTIC_BYTES)
    if code == 65:
        raise SupervisorFailure("COMPILE_ERROR", 126)
    if code != 0:
        raise SupervisorFailure("COMPILER_PROTOCOL_FAILURE")
    if len(parsed) > SOURCE_BYTES:
        raise SupervisorFailure("COMPILER_PROTOCOL_FAILURE")
    try:
        parsed.decode("utf-8", "strict")
    except UnicodeDecodeError:
        raise SupervisorFailure("COMPILER_PROTOCOL_FAILURE") from None
    code, output, _ = run_child([str(executable), "--input-type=module", "--check"],
                               parsed, scratch, deadline, DIAGNOSTIC_BYTES)
    if code == 1:
        raise SupervisorFailure("COMPILE_ERROR", 126)
    if code != 0 or output:
        raise SupervisorFailure("COMPILER_PROTOCOL_FAILURE")


def execute_one_job(raw: bytes):
    require_linux_root()
    prctl(4, 0)  # PR_SET_DUMPABLE: deny child inspection of supervisor memory.
    prctl(36, 1)  # PR_SET_CHILD_SUBREAPER: adopt and reap detached descendants.
    language, source, inputs = decode_request(raw)
    manifest_path = ROOT / "runtime-manifest.json"
    require_asset(manifest_path)
    manifest = json.loads(manifest_path.read_text())
    runtime = manifest["runtimes"][language]
    executable = Path(EXECUTABLES[language])
    require_asset(executable)
    if runtime["executable"] != str(executable) or hashlib.sha256(executable.read_bytes()).hexdigest() != runtime["sha256"]:
        raise SupervisorFailure("UNQUALIFIED_RUNTIME_IMAGE")
    wrapper = ROOT / ("java/feedcode/runner/JsonBridge.class" if language == "java" else "json-wrapper.py" if language == "python" else "json-wrapper.mjs")
    require_asset(wrapper)
    asset_key = str(wrapper.relative_to(ROOT))
    if hashlib.sha256(wrapper.read_bytes()).hexdigest() != manifest["assets"][asset_key]:
        raise SupervisorFailure("UNQUALIFIED_RUNTIME_IMAGE")
    compiler = None
    if language == "java":
        compiler = Path("/opt/java/bin/javac")
        require_asset(compiler)
        codec = ROOT / "java/feedcode/runner/JsonCodec.class"
        require_asset(codec)
        if hashlib.sha256(compiler.read_bytes()).hexdigest() != runtime["compilerSha256"] or hashlib.sha256(codec.read_bytes()).hexdigest() != manifest["assets"][str(codec.relative_to(ROOT))]:
            raise SupervisorFailure("UNQUALIFIED_RUNTIME_IMAGE")
    work = Path("/work")
    info = work.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
        raise SupervisorFailure("UNSAFE_IMAGE")
    started = time.monotonic()
    compile_ms = 0.0
    child_wall_ms = 0.0
    child_cpu_ms = 0.0
    with tempfile.TemporaryDirectory(dir=work, prefix="job-") as directory:
        directory = Path(directory)
        directory.chmod(0o755)
        submission = directory / ("Solution.java" if language == "java" else "submission" + LANGUAGES[language])
        submission.write_text(source, encoding="utf-8")
        submission.chmod(0o444)
        compile_scratch = directory / "compile"
        compile_scratch.mkdir(mode=0o700)
        os.chown(compile_scratch, LEARNER_UID, LEARNER_UID)
        if language == "python":
            compile_command = [str(executable), "-I", "-c",
                               "import ast,sys; ast.parse(open(sys.argv[1],encoding='utf-8').read())", str(submission)]
        elif language == "java":
            compile_command = [str(compiler), "-J-Xmx128m", "-J-XX:ActiveProcessorCount=1", "-J-XX:+UseSerialGC",
                               "-J-XX:TieredStopAtLevel=1",
                               "-proc:none", "--release", "17", "-encoding", "UTF-8", "-d", str(compile_scratch), str(submission)]
        else:
            compile_command = [str(executable)]
            compile_command.extend(("--check", str(submission)))
        compile_started = time.monotonic()
        try:
            compile_deadline = min(started + JOB_SECONDS, compile_started + CASE_SECONDS)
            if language == "typescript":
                check_typescript_source(source, executable, compile_scratch, compile_deadline, manifest)
                code, output = 0, b""
            else:
                code, output, _ = run_child(compile_command, b"", compile_scratch,
                                            compile_deadline, PAYLOAD_BYTES)
        except SupervisorFailure as failure:
            if failure.category == "TIME_LIMIT":
                raise SupervisorFailure("COMPILE_TIME_LIMIT", 124) from None
            if failure.category == "OUTPUT_LIMIT":
                raise SupervisorFailure("COMPILE_OUTPUT_LIMIT", 125) from None
            raise
        compile_ms = (time.monotonic() - compile_started) * 1000
        if code != 0:
            raise SupervisorFailure("COMPILE_ERROR", 126)
        if output:
            raise SupervisorFailure("COMPILER_PROTOCOL_FAILURE")
        if language == "java":
            # Freeze compiler-created classes before any student JVM loads them.
            entries = list(compile_scratch.rglob("*"))
            if len(entries) > 4096:
                raise SupervisorFailure("COMPILE_FILE_LIMIT")
            for entry in entries:
                info = entry.lstat()
                if not (stat.S_ISREG(info.st_mode) or stat.S_ISDIR(info.st_mode)):
                    raise SupervisorFailure("UNSAFE_COMPILE_OUTPUT")
                os.chown(entry, 0, 0)
                entry.chmod(0o755 if stat.S_ISDIR(info.st_mode) else 0o444)
            os.chown(compile_scratch, 0, 0)
            compile_scratch.chmod(0o755)
        else:
            shutil.rmtree(compile_scratch)
        records, diagnostics = [], bytearray()
        for ordinal, data in enumerate(inputs):
            scratch = directory / ("case-" + str(ordinal))
            scratch.mkdir(mode=0o700)
            os.chown(scratch, LEARNER_UID, LEARNER_UID)
            deadline = min(started + JOB_SECONDS, time.monotonic() + CASE_SECONDS)
            command = [str(executable)]
            if language == "python":
                command.append("-I")
            elif language == "typescript":
                command.append("--experimental-strip-types")
            if language == "java":
                command.extend(("-Xmx256m", "-XX:MaxMetaspaceSize=128m", "-XX:ActiveProcessorCount=1", "-XX:+UseSerialGC",
                                "-cp", str(ROOT / "java") + ":" + str(compile_scratch), "feedcode.runner.JsonBridge"))
            else:
                command.extend((str(wrapper), str(submission)))
            child_started = time.monotonic()
            before = resource.getrusage(resource.RUSAGE_CHILDREN)
            code, output, errors = run_child(command, data, scratch, deadline,
                                             PAYLOAD_BYTES - sum(len(value) for _, value in records) - len(diagnostics))
            after = resource.getrusage(resource.RUSAGE_CHILDREN)
            child_wall_ms += (time.monotonic() - child_started) * 1000
            child_cpu_ms += ((after.ru_utime + after.ru_stime) - (before.ru_utime + before.ru_stime)) * 1000
            if code != 0:
                # An authenticated parent-phase failure is separate from a complete case bundle.
                # Do not run later cases and change the first runtime failure into a later timeout.
                raise SupervisorFailure("RUNTIME_ERROR", 127)
            diagnostics.extend(errors)
            if len(diagnostics) > DIAGNOSTIC_BYTES:
                raise SupervisorFailure("OUTPUT_LIMIT", 125)
            records.append((code, output))
            shutil.rmtree(scratch)  # fd-based symlink-safe removal is required above.
        # The entire job tree is removed before any completed frame is emitted.
        frame = encode_frame(records, bytes(diagnostics))
    # Root-only observation, separate from the raw frame and never a claimed grader verdict.
    timing = {"format": "feedcode-supervisor-timing-v1", "compileMs": compile_ms,
              "childWallMs": child_wall_ms, "childCpuMs": child_cpu_ms,
              "supervisionMs": (time.monotonic() - started) * 1000}
    if any(not math.isfinite(value) or value < 0 for key, value in timing.items() if key != "format"):
        raise SupervisorFailure("INVALID_TIMING")
    fd = os.open("/run/feedcode/timing.json", os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, "wb") as file:
        file.write(json_bytes(timing))
    return frame


def main():
    require_linux_root()
    if sys.argv[1:]:
        raise SupervisorFailure("INVALID_ENTRYPOINT")
    # This root-owned directory is created by the immutable image, not learner code.
    state = Path("/run/feedcode")
    info = state.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o077:
        raise SupervisorFailure("UNSAFE_IMAGE")
    fd = os.open(state / "job-claimed", os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    os.close(fd)
    raw = read_input(time.monotonic() + 15)
    remember_input(raw)
    frame = execute_one_job(raw)
    envelope = encode_envelope(frame, raw)
    write_protected_output(envelope)
    sys.stdout.buffer.write(envelope)
    sys.stdout.buffer.flush()


if __name__ == "__main__":
    try:
        main()
    except SupervisorFailure as failure:
        try: write_protected_failure(failure.category)
        except BaseException: pass
        # Fixed category only, no source, inputs, paths, child tracebacks or credentials.
        sys.stderr.write(failure.category + "\n")
        sys.exit(failure.exit_code)
    except BaseException:
        try: write_protected_failure("SUPERVISION_FAILED")
        except BaseException: pass
        sys.stderr.write("SUPERVISION_FAILED\n")
        sys.exit(70)
