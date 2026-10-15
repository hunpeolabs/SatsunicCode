"""Compile byte-identical trusted author sources in an isolated CommonJS tree."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

BASE = Path(__file__).resolve().parent
REPO = BASE.parents[3]


def main():
    temporary = Path(tempfile.mkdtemp(prefix='python-author-cjs-', dir='/private/tmp'))
    source, compiled = temporary / 'source', temporary / 'lib'
    source.mkdir()
    paths = set()
    for folder in ('content/private/dsa', 'content/original/dsa', 'packages'):
        paths.update(p for p in (REPO / folder).rglob('*') if p.is_file() and p.suffix in ('.ts', '.json'))
    paths.update(REPO / p for p in ('functions/src/execution/json-grader.ts', 'functions/src/execution/json-result-set.ts', 'content/reference/neetcode-catalog.json'))
    hashes = {}
    for path in sorted(paths):
        relative = path.relative_to(REPO)
        target = source / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
        hashes[str(relative)] = hashlib.sha256(path.read_bytes()).hexdigest()
        if hashlib.sha256(target.read_bytes()).hexdigest() != hashes[str(relative)]:
            raise ValueError('SOURCE_COPY_MISMATCH')
    (source / 'package.json').write_text('{"private":true,"type":"commonjs"}\n')
    (source / 'node_modules').symlink_to(REPO / 'node_modules', target_is_directory=True)
    (temporary / 'node_modules').symlink_to(REPO / 'node_modules', target_is_directory=True)
    config = json.loads((BASE / 'author-compile.config.json').read_text())
    config['compilerOptions'].update(rootDir=str(source), outDir=str(compiled))
    config['include'] = [str(source / path) for path in config['include']]
    config_path = temporary / 'tsconfig.json'
    config_path.write_text(json.dumps(config))
    log_path = temporary / 'compile.log'
    with os.fdopen(os.open(log_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as log:
        result = subprocess.run([str(REPO / 'node_modules/node/bin/node'), str(REPO / 'node_modules/typescript/bin/tsc'), '-p', str(config_path)], cwd=REPO, stdout=log, stderr=subprocess.STDOUT, timeout=180, check=False)
    if result.returncode:
        raise RuntimeError('AUTHOR_COMPILATION_FAILED; private diagnostics at ' + str(log_path))
    metadata = {'compiledRoot': str(compiled), 'sourceClone': str(source), 'cloneSourceHashes': hashes, 'scope': 'TRUSTED_AUTHOR_VALIDATION_ONLY', 'compileStatus': 'PASSED', 'sealedRuntime': 'NOT_RUN'}
    (BASE / 'local-author-runtime.json').write_text(json.dumps(metadata, indent=2) + '\n')
    print(json.dumps({'compileStatus': 'PASSED', 'sourceFiles': len(hashes), 'compiledRoot': str(compiled), 'providerCalls': 0}))


if __name__ == '__main__':
    main()
