"""Build the original starter archive and verify identical tests red -> green.

No dependency install, model call, database, deployment or repository mutation.
Only this design folder's generated archive/evidence is written.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--node', default='node')
args = parser.parse_args()
evidence = root / 'evidence'
evidence.mkdir(exist_ok=True)
archive = root / 'mini-helpdesk-starter.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as output:
    for source in sorted((root / 'lab').rglob('*')):
        if not source.is_file():
            continue
        assert not source.is_symlink()
        name = 'mini-helpdesk/' + source.relative_to(root / 'lab').as_posix()
        info = zipfile.ZipInfo(name, (2026, 10, 13, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        output.writestr(info, source.read_bytes())

result = {'node': subprocess.check_output([args.node, '--version'], text=True).strip()}
for mode in ('starter', 'reference'):
    with tempfile.TemporaryDirectory(prefix=f'ai-builder-{mode}-') as temp:
        with zipfile.ZipFile(archive) as package:
            for name in package.namelist():
                assert name.startswith('mini-helpdesk/') and '..' not in Path(name).parts
            package.extractall(temp)
        workspace = Path(temp) / 'mini-helpdesk'
        if mode == 'reference':
            shutil.copy2(root / 'reference/model.mjs', workspace / 'model.mjs')
        tests = sorted(p.relative_to(workspace).as_posix() for p in (workspace / 'tests').glob('*.test.mjs'))
        run = subprocess.run([args.node, '--test', '--test-reporter=tap', *tests], cwd=workspace, text=True, capture_output=True, timeout=30)
        (evidence / f'{mode}-tests.log').write_text(run.stdout + run.stderr)
        counts = {key: int(value) for key, value in re.findall(r'^# (tests|pass|fail) (\d+)$', run.stdout, re.M)}
        result[mode] = {'exit': run.returncode, **counts}
        assert counts['tests'] == 20
        if mode == 'reference':
            assert run.returncode == 0 and counts['pass'] == 20
        else:
            assert run.returncode != 0 and counts['fail'] == 16

result['archive'] = {'file': archive.name, 'bytes': archive.stat().st_size,
                     'sha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
                     'referenceIncluded': False}
result['sourceHashes'] = {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                          for p in sorted((root / 'lab').rglob('*')) if p.is_file()}
(evidence / 'lab-results.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
