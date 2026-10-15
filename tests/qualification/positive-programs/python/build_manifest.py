"""Bundle owned Python algorithms into standalone solve(data) learner sources."""

import ast
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def bundle(module, entrypoint):
    tree = ast.parse(module.read_text(), filename=str(module))
    definitions = {}
    imports = []
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
            definitions[node.name] = node
        elif isinstance(node, (ast.Assign, ast.AnnAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            for target in targets:
                if isinstance(target, ast.Name):
                    definitions[target.id] = node
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            imports.append(node)
    if entrypoint not in definitions:
        return None
    needed, pending = set(), [entrypoint]
    while pending:
        name = pending.pop()
        if name in needed:
            continue
        needed.add(name)
        pending.extend(
            node.id for node in ast.walk(definitions[name])
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load)
            and node.id in definitions and node.id not in needed
        )
    selected = [node for node in tree.body if any(definitions[name] is node for name in needed)]
    used = {node.id for definition in selected for node in ast.walk(definition) if isinstance(node, ast.Name)}
    selected_imports = []
    for node in imports:
        aliases = [alias for alias in node.names if (alias.asname or alias.name.split(".")[0]) in used]
        if aliases:
            selected_imports.append(ast.Import(names=aliases) if isinstance(node, ast.Import) else ast.ImportFrom(module=node.module, names=aliases, level=node.level))
    nodes = selected_imports + selected
    code = ast.unparse(ast.Module(body=nodes, type_ignores=[]))
    return code + f"\n\ndef solve(data):\n    return {entrypoint}(data)\n"


def main():
    inventory = json.loads((ROOT / "inventory.json").read_text())
    repository = ROOT.parents[3]
    canonical = json.loads((repository / "tests/qualification/runtime-tuples.generated.json").read_text())
    tuples = {(row["slug"], row["revision"]): row for row in canonical["tuples"] if row["language"] == "python" and row["interface"] == "json-solve-v1"}
    assert len(tuples) == 420
    assert len(inventory['entries']) == len(tuples)
    assert {(row['slug'], row['revision']) for row in inventory['entries']} == set(tuples)
    for source_path, expected_hash in inventory['sourceHashes'].items():
        if digest(repository / source_path) != expected_hash:
            raise ValueError('STALE_INPUT_SOURCE: ' + source_path)
    entries = []
    for item in inventory["entries"]:
        row = {key: item[key] for key in ("slug", "revision", "interface", "language", "publicArtifactHash", "family", "comparison")}
        family = ROOT / "families" / (item["family"].replace("-", "_") + ".py")
        entrypoint = "solve_" + item["slug"].replace("-", "_")
        code = bundle(family, entrypoint) if family.exists() else None
        if code is None:
            row.update(status="MISSING", programPath=None)
        else:
            source = f'"""{item["slug"]} {item["revision"]}; algorithmic Python json-solve-v1."""\n' + code
            target = ROOT / (item["slug"] + ".py")
            assert str(target.relative_to(repository)) == tuples[(item["slug"], item["revision"])]["validSourcePath"]
            target.write_text(source)
            row.update(status="IMPLEMENTED_NOT_SEALED_RUNTIME_QUALIFIED", programPath=str(target.relative_to(ROOT)), sourceSHA256=digest(target), sourceBytes=len(source.encode()), familySourceSHA256=digest(family))
        entries.append(row)
    manifest = {"format": "dsa-positive-python-programs-v1", "scope": "CURRENT_JSON_PYTHON_420", "inventorySHA256": digest(ROOT / "inventory.json"), "canonicalTupleInventorySHA256": digest(repository / "tests/qualification/runtime-tuples.generated.json"), "inputSourceHashes": inventory["sourceHashes"], "tupleCount": len(entries), "implemented": sum(e["programPath"] is not None for e in entries), "sealedRuntimeCorrectness": "NOT_RUN", "entries": entries}
    (ROOT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps({"tuples": len(entries), "implemented": manifest["implemented"], "missing": len(entries) - manifest["implemented"]}))


if __name__ == "__main__":
    main()
