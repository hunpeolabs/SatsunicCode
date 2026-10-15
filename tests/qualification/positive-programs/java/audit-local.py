"""Check fixture inventory and immutable bindings without executing Java programs."""
import ast
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
catalog_path = ROOT / 'content/original/dsa/public-index.generated.json'
catalog = [e for e in json.loads(catalog_path.read_text())['entries']
           if e['interface'] == 'json-solve-v1' and 'java' in e['languages']]
manifest = json.loads((HERE / 'manifest.json').read_text())
compiled = json.loads((HERE / 'compile-report.json').read_text())
receipts = {e['slug']: e for e in compiled['entries']}
assert manifest['catalogSha256'] == sha(catalog_path), 'stale catalog binding'
assert len(catalog) == len(manifest['entries']) == manifest['implemented'] == 420
assert {p.stem for p in HERE.glob('*.java')} == {e['slug'] for e in catalog}
checks = []
for expected, row in zip(catalog, manifest['entries']):
    for key in ('slug', 'revision', 'interface', 'hashFormat', 'publicArtifactHash', 'chunk'):
        assert row[key] == expected[key], (row['slug'], key)
    path = ROOT / row['source']
    assert path == HERE / (row['slug'] + '.java')
    digest = sha(path)
    assert digest == row['sourceSha256'] == receipts[row['slug']]['sourceSha256']
    assert receipts[row['slug']]['exitCode'] == 0
    source = path.read_text()
    assert 'public static Object solve(Object data)' in source
    assert 'public class Solution' in source
    prohibited = r'java\.(?:io|nio|net|lang\.reflect)|ProcessBuilder|Runtime\.getRuntime|System\.(?:in|out|err|getenv|exit)|ScriptEngine|content/private|expectedOutput|fixtureBank'
    assert not re.search(prohibited, source), row['slug']
    checks.append({'slug': row['slug'], 'sourceSha256': digest, 'status': 'PASSED_STATIC_AND_COMPILE'})

# Rebuild in a private directory: deterministic source output and negative generator gates.
with tempfile.TemporaryDirectory(prefix='feedcode-java-generator-audit-') as folder:
    base = pathlib.Path(folder)
    target = base / 'tests/qualification/positive-programs/java'
    target.mkdir(parents=True)
    public = base / 'content/original/dsa'
    public.mkdir(parents=True)
    (public / catalog_path.name).write_bytes(catalog_path.read_bytes())
    for path in [HERE / 'build-programs.py', *HERE.glob('bodies-*.json')]:
        (target / path.name).write_bytes(path.read_bytes())
    command = [sys.executable, str(target / 'build-programs.py')]
    result = subprocess.run(command, capture_output=True, text=True, timeout=30)
    assert result.returncode == 0, 'private regeneration failed'
    assert (target / 'manifest.json').read_bytes() == (HERE / 'manifest.json').read_bytes()
    for path in HERE.glob('*.java'):
        assert (target / path.name).read_bytes() == path.read_bytes(), path.name
    duplicate = target / 'bodies-duplicate-check.json'
    duplicate.write_text(json.dumps({catalog[0]['slug']: 'return null;'}))
    assert subprocess.run(command, capture_output=True, timeout=30).returncode != 0
    duplicate.unlink()
    unknown = target / 'bodies-unknown-check.json'
    unknown.write_text(json.dumps({'not-a-catalog-problem': 'return null;'}))
    assert subprocess.run(command, capture_output=True, timeout=30).returncode != 0

for path in HERE.glob('*.py'):
    ast.parse(path.read_text(), filename=str(path))
report = {
    'scope': 'STATIC_BINDING_AND_LOCAL_COMPILE_ONLY',
    'status': 'PASSED', 'total': len(checks),
    'catalogSha256': sha(catalog_path),
    'manifestSha256': sha(HERE / 'manifest.json'),
    'compileReportSha256': sha(HERE / 'compile-report.json'),
    'deterministicRegeneration': 'PASSED',
    'duplicateBodyRejection': 'PASSED', 'unknownSlugRejection': 'PASSED',
    'pythonSyntax': 'PASSED', 'javaInterfaceAndProhibitedApiScan': 'PASSED',
    'runtimeCorrectness': 'NOT_RUN', 'productionReadiness': 'NOT_READY',
    'entries': checks,
}
(HERE / 'audit-report.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k != 'entries'}))
