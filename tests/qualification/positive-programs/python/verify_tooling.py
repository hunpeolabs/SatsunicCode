"""Verify completeness guards and private output creation using trusted fixtures."""
import copy
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile

BASE = Path(__file__).resolve().parent
REPO = BASE.parents[3]


def private_json(path, value):
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as stream:
        json.dump(value, stream)


def main():
    source = json.loads(Path(sys.argv[1]).read_text())
    corpus = {'format': source['format'], 'problems': [source['problems'][0]]}
    temporary = Path(tempfile.mkdtemp(prefix='python-tooling-guards-', dir='/private/tmp'))
    checks = []
    def execute(command, expected, name):
        result = subprocess.run(command, cwd=REPO, capture_output=True, timeout=30, check=False)
        passed = (result.returncode == 0) == expected
        checks.append({'check': name, 'status': 'PASSED' if passed else 'FAILED'})
        if not passed:
            raise RuntimeError('TOOLING_GUARD_FAILED: ' + name)
    checker = [sys.executable, str(BASE / 'check_programs.py')]
    private_json(temporary / 'corpus.json', corpus)
    execute([*checker, str(temporary / 'corpus.json')], True, 'valid owned program')
    mode = stat.S_IMODE((temporary / 'python-actual.json').stat().st_mode)
    if mode != 0o600:
        raise RuntimeError('PRIVATE_FILE_PERMISSION')
    checks.append({'check': 'private output created with mode 0600', 'status': 'PASSED'})
    execute([*checker, str(temporary / 'corpus.json')], False, 'existing private output cannot be overwritten')
    for name, mutate in [
        ('missing program rejected', lambda c: c['problems'][0].update(slug='not-a-canonical-program')),
        ('stale revision rejected', lambda c: c['problems'][0].update(revision='stale-revision')),
        ('duplicate program rejected', lambda c: c['problems'].append(copy.deepcopy(c['problems'][0]))),
        ('duplicate case rejected', lambda c: c['problems'][0]['cases'].append(copy.deepcopy(c['problems'][0]['cases'][0]))),
    ]:
        folder = temporary / str(len(checks))
        folder.mkdir(mode=0o700)
        changed = copy.deepcopy(corpus)
        mutate(changed)
        private_json(folder / 'corpus.json', changed)
        execute([*checker, str(folder / 'corpus.json')], False, name)
    actual = json.loads((temporary / 'python-actual.json').read_text())
    runtime = json.loads((BASE / 'local-author-runtime.json').read_text())
    env = dict(os.environ, PYTHON_AUTHOR_COMPILED_ROOT=runtime['compiledRoot'])
    compare = [str(REPO / 'node_modules/node/bin/node'), str(BASE / 'author_checks.cjs'), 'compare']
    for name, mutate in [
        ('compare missing output program rejected', lambda a: a.update(problems=[])),
        ('compare stale source rejected', lambda a: a['problems'][0].update(sourceSHA256='0' * 64)),
        ('compare duplicate output program rejected', lambda a: a['problems'].append(copy.deepcopy(a['problems'][0]))),
        ('compare missing case rejected', lambda a: a['problems'][0]['cases'].pop()),
        ('compare duplicate case rejected', lambda a: a['problems'][0]['cases'].__setitem__(-1, copy.deepcopy(a['problems'][0]['cases'][0]))),
    ]:
        folder = temporary / str(len(checks))
        folder.mkdir(mode=0o700)
        changed = copy.deepcopy(actual)
        mutate(changed)
        private_json(folder / 'corpus.json', corpus)
        private_json(folder / 'python-actual.json', changed)
        result = subprocess.run([*compare, str(folder)], cwd=REPO, env=env, capture_output=True, timeout=30, check=False)
        if result.returncode == 0:
            raise RuntimeError('TOOLING_GUARD_FAILED: ' + name)
        checks.append({'check': name, 'status': 'PASSED'})
    report = {'scope': 'LOCAL_TOOLING_GUARDS_ONLY', 'checks': checks, 'passed': len(checks), 'failed': 0, 'sealedRuntime': 'NOT_RUN'}
    (BASE / 'tooling-checks.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'checks': len(checks), 'passed': len(checks), 'failed': 0}))


if __name__ == '__main__':
    main()
