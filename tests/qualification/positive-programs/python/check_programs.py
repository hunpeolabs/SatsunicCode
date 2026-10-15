"""Local preparation checker; no sealed-runtime/provider acceptance claim."""

import ast
import hashlib
import json
import os
import runpy
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent
ALLOWED_IMPORTS = {"collections", "heapq", "math", "bisect", "functools", "itertools", "re", "string", "operator"}


def main():
    corpus_file = Path(sys.argv[1])
    if not corpus_file.resolve().is_relative_to(Path('/private/tmp')):
        raise ValueError('PRIVATE_TEMP_DIRECTORY_REQUIRED')
    corpus = json.loads(corpus_file.read_text())
    manifest = json.loads((ROOT / "manifest.json").read_text())
    by_slug = {row["slug"]: row for row in manifest["entries"] if row["programPath"]}
    results = []
    seen = set()
    for problem in corpus["problems"]:
        slug = problem["slug"]
        if slug not in by_slug or slug in seen:
            raise ValueError('MISSING_OR_DUPLICATE_PROGRAM')
        seen.add(slug)
        row = by_slug[slug]
        if row['revision'] != problem['revision'] or row['comparison'] != problem['comparison']:
            raise ValueError('STALE_PROGRAM_BINDING')
        case_ids = [case['caseId'] for case in problem['cases']]
        if not case_ids or len(case_ids) != len(set(case_ids)):
            raise ValueError('MISSING_OR_DUPLICATE_CASES')
        path = ROOT / row["programPath"]
        source = path.read_text()
        assert hashlib.sha256(source.encode()).hexdigest() == row["sourceSHA256"]
        tree = ast.parse(source, feature_version=(3, 13))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                assert all(alias.name.split(".")[0] in ALLOWED_IMPORTS for alias in node.names)
            elif isinstance(node, ast.ImportFrom):
                assert node.level == 0 and node.module in ALLOWED_IMPORTS
            elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
                assert node.func.id not in {"eval", "exec", "compile", "open", "__import__"}
        solve = runpy.run_path(str(path))["solve"]
        cases = []
        for case in problem["cases"]:
            try:
                # Inputs are copied to prevent one run contaminating the next.
                actual = solve(json.loads(json.dumps(case["input"])))
                json.dumps(actual, allow_nan=False)
                cases.append({"caseId": case["caseId"], "actual": actual})
            except Exception as error:
                cases.append({"caseId": case["caseId"], "errorType": type(error).__name__})
        results.append({"slug": slug, "revision": row["revision"], "sourceSHA256": row["sourceSHA256"], "cases": cases})
    # This private temporary output may contain private case values. Never commit it.
    output = corpus_file.with_name("python-actual.json")
    with os.fdopen(os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as stream:
        json.dump({"localPython": sys.version, "problems": results}, stream, allow_nan=False)
        stream.write('\n')
    print(json.dumps({"programsExecuted": len(results), "casesExecuted": sum(len(row["cases"]) for row in results), "privateOutput": str(output), "sealedRuntime": "NOT_RUN"}))


if __name__ == "__main__":
    main()
