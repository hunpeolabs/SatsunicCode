"""Run private author comparisons without exposing fixtures in reports."""
import json
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import tempfile

BASE = Path(__file__).resolve().parent
REPO = BASE.parents[3]
config = json.loads((BASE / 'local-author-runtime.json').read_text())
for relative, expected in config['cloneSourceHashes'].items():
    for path in (REPO / relative, Path(config['sourceClone']) / relative):
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('STALE_AUTHOR_SOURCE: ' + relative)
env = {**os.environ, 'PYTHON_AUTHOR_COMPILED_ROOT': config['compiledRoot']}
target = tempfile.mkdtemp(prefix='python-positive-', dir='/private/tmp')
commands = [
    [str(REPO / 'node_modules/node/bin/node'), str(BASE / 'author_checks.cjs'), 'export', target, *sys.argv[1:]],
    [sys.executable, str(BASE / 'check_programs.py'), str(Path(target) / 'corpus.json')],
    [str(REPO / 'node_modules/node/bin/node'), str(BASE / 'author_checks.cjs'), 'compare', target],
]
for command in commands:
    subprocess.run(command, env=env, cwd=REPO, check=True, timeout=180)
