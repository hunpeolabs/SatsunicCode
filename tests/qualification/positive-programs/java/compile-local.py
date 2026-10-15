"""Compile only; never execute learner code, fixtures, providers, or shared runtimes."""
import datetime
import hashlib
import json
import pathlib
import subprocess
import tempfile
import time

root = pathlib.Path(__file__).resolve().parent
work_owner = tempfile.TemporaryDirectory(prefix='feedcode-java-compile-')
work = pathlib.Path(work_owner.name)
compiler = '/opt/homebrew/opt/openjdk@17/bin/javac'
report_path = root / 'compile-report.json'
previous = json.loads(report_path.read_text()) if report_path.exists() else {}
cache = {row['slug']: row for row in previous.get('entries', [])}
rows = []

def run(args):
    for attempt in range(4):
        try:
            return subprocess.run(args, capture_output=True, text=True, timeout=60)
        except BlockingIOError:
            if attempt == 3:
                raise
            time.sleep(2)

version = run([compiler, '-version']).stdout.strip()
for source in sorted(root.glob('*.java')):
    # Compile immutable bytes and bind the receipt to those exact bytes.
    data = source.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    old = cache.get(source.stem)
    if (previous.get('compiler') == version and old and
            old['sourceSha256'] == digest and old['exitCode'] == 0):
        rows.append({**old, 'reusedUnchangedCompileReceipt': True})
    else:
        dest = work / source.stem
        dest.mkdir()
        copied = dest / 'Solution.java'
        copied.write_bytes(data)
        result = run([compiler, '--release', '17', '-encoding', 'UTF-8',
                      '-proc:none', '-d', str(dest), str(copied)])
        rows.append({'slug': source.stem, 'sourceSha256': digest,
                     'exitCode': result.returncode,
                     'diagnostics': result.stderr[:2000] if result.returncode else '',
                     'compiledAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                     'reusedUnchangedCompileReceipt': False})
    report = {
        'scope': 'LOCAL_COMPILE_ONLY_NOT_PINNED_IMAGE_EXECUTION',
        'compiler': version,
        'observedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'passed': sum(row['exitCode'] == 0 for row in rows),
        'total': len(rows), 'entries': rows,
        'runtimeCorrectness': 'NOT_RUN',
        'privateFixtureChecks': 'BACKEND_CAMPAIGN_PENDING',
    }
    # Preserve completed receipts even if local process limits interrupt the batch.
    report_path.write_text(json.dumps(report, indent=2) + '\n')
work_owner.cleanup()
print('compile', report['passed'], '/', report['total'])
print('failures', [row['slug'] for row in rows if row['exitCode']])
raise SystemExit(any(row['exitCode'] for row in rows))
