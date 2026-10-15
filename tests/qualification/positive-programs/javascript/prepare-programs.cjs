// Owned fixture preparation only. Never run on user-submitted source or deploy this tool.
const fs = require("node:fs"),
  path = require("node:path"),
  { createHash } = require("node:crypto");
const { stripTypeScriptTypes } = require("node:module"),
  acorn = require("acorn"),
  walk = require("acorn-walk");
const root = path.resolve(__dirname, "../../../.."),
  hash = (x) => createHash("sha256").update(x).digest("hex");
const familyFiles = [
  "arrays-a",
  "arrays-b",
  "arrays-c",
  "two-pointers",
  "sliding-window",
  "stack",
  "binary-search",
  "linked-list",
  "trees-a",
  "trees-b",
  "tries-heap",
  "backtracking-intervals",
  "graphs-a",
  "graphs-b",
  "dp-1d",
  "dp-2d",
  "math-geometry",
  "greedy-bit",
];
const globals = new Set([
  "Array",
  "Object",
  "Number",
  "String",
  "Boolean",
  "BigInt",
  "Math",
  "JSON",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "Int8Array",
  "Uint8Array",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "Infinity",
  "NaN",
  "undefined",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "Error",
  "RangeError",
  "TypeError",
  "structuredClone",
]);
function names(pattern, into) {
  if (!pattern) return;
  if (pattern.type === "Identifier") into.add(pattern.name);
  else if (pattern.type === "RestElement") names(pattern.argument, into);
  else if (pattern.type === "AssignmentPattern") names(pattern.left, into);
  else if (pattern.type === "ArrayPattern")
    pattern.elements.forEach((n) => names(n, into));
  else if (pattern.type === "ObjectPattern")
    pattern.properties.forEach((n) => names(n.value ?? n.argument, into));
}
function directBindings(statements) {
  const bindings = new Set();
  for (const raw of statements) {
    const node = raw.type === "ExportNamedDeclaration" ? raw.declaration : raw;
    if (node?.type === "VariableDeclaration")
      node.declarations.forEach((d) => names(d.id, bindings));
    else if (
      node?.type === "FunctionDeclaration" ||
      node?.type === "ClassDeclaration"
    )
      names(node.id, bindings);
  }
  return bindings;
}
/** Lexical free references, excluding property keys, parameter/destructuring bindings and labels. */
function references(rootNode) {
  const free = new Set();
  function visit(node, scopes) {
    if (!node) return;
    const nested = (bindings) => [...scopes, bindings];
    switch (node.type) {
      case "Identifier":
        if (!scopes.some((s) => s.has(node.name))) free.add(node.name);
        return;
      case "BlockStatement":
      case "Program": {
        const local = nested(directBindings(node.body));
        node.body.forEach((n) => visit(n, local));
        return;
      }
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression": {
        const bindings = new Set();
        names(node.id, bindings);
        node.params.forEach((p) => names(p, bindings));
        // var declarations are function-scoped even inside nested blocks.
        const scan = (n) => {
          if (!n || (n !== node && /Function/.test(n.type))) return;
          if (n.type === "VariableDeclaration" && n.kind === "var")
            n.declarations.forEach((d) => names(d.id, bindings));
          for (const value of Object.values(n))
            if (Array.isArray(value))
              value.forEach((v) => {
                if (v?.type) scan(v);
              });
            else if (value?.type) scan(value);
        };
        scan(node.body);
        const local = nested(bindings);
        node.params.forEach((p) => defaults(p, local));
        visit(node.body, local);
        return;
      }
      case "VariableDeclaration":
        node.declarations.forEach((d) => {
          defaults(d.id, scopes);
          visit(d.init, scopes);
        });
        return;
      case "VariableDeclarator":
        defaults(node.id, scopes);
        visit(node.init, scopes);
        return;
      case "MemberExpression":
        visit(node.object, scopes);
        if (node.computed) visit(node.property, scopes);
        return;
      case "Property":
      case "MethodDefinition":
      case "PropertyDefinition":
        if (node.computed) visit(node.key, scopes);
        visit(node.value, scopes);
        return;
      case "ClassDeclaration":
      case "ClassExpression": {
        const b = new Set();
        names(node.id, b);
        visit(node.superClass, scopes);
        visit(node.body, nested(b));
        return;
      }
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement": {
        const b = directBindings([node.init ?? node.left].filter(Boolean));
        const local = nested(b);
        for (const key of ["init", "left", "right", "test", "update", "body"])
          visit(node[key], local);
        return;
      }
      case "CatchClause": {
        const b = new Set();
        names(node.param, b);
        visit(node.body, nested(b));
        return;
      }
      case "LabeledStatement":
        visit(node.body, scopes);
        return;
      case "BreakStatement":
      case "ContinueStatement":
        return;
      case "ImportDeclaration":
        return;
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value))
        value.forEach((v) => {
          if (v?.type) visit(v, scopes);
        });
      else if (value?.type) visit(value, scopes);
    }
  }
  function defaults(p, scopes) {
    if (!p) return;
    if (p.type === "AssignmentPattern") {
      visit(p.right, scopes);
      defaults(p.left, scopes);
    } else if (p.type === "ObjectPattern")
      p.properties.forEach((n) => {
        if (n.computed) visit(n.key, scopes);
        defaults(n.value ?? n.argument, scopes);
      });
    else if (p.type === "ArrayPattern")
      p.elements.forEach((n) => defaults(n, scopes));
    else if (p.type === "RestElement") defaults(p.argument, scopes);
  }
  visit(rootNode, []);
  return free;
}
const inventoryPath = "tests/qualification/runtime-tuples.generated.json",
  inventoryBytes = fs.readFileSync(path.join(root, inventoryPath));
const allTuples = JSON.parse(inventoryBytes).tuples;
const algorithms = new Map(),
  sourceHashes = {};
for (const family of familyFiles) {
  const file = `content/private/dsa/${family}.ts`,
    bytes = fs.readFileSync(path.join(root, file));
  sourceHashes[file] = hash(bytes);
  const code = stripTypeScriptTypes(bytes.toString(), { mode: "transform" });
  const ast = acorn.parse(code, {
      ecmaVersion: "latest",
      sourceType: "module",
    }),
    declarations = new Map();
  for (const raw of ast.body) {
    const n = raw.type === "ExportNamedDeclaration" ? raw.declaration : raw;
    if (n?.type === "VariableDeclaration")
      for (const d of n.declarations) {
        const ns = new Set();
        names(d.id, ns);
        for (const name of ns)
          declarations.set(name, {
            node: d,
            code: `${n.kind} ${code.slice(d.start, d.end)};`,
            position: d.start,
          });
      }
    else if (
      n?.id &&
      ["FunctionDeclaration", "ClassDeclaration"].includes(n.type)
    )
      declarations.set(n.id.name, {
        node: n,
        code: code.slice(n.start, n.end),
        position: n.start,
      });
  }
  walk.simple(ast, {
    CallExpression(n) {
      if (n.callee.type !== "Identifier" || n.callee.name !== "k") return;
      const slug = n.arguments[0]?.value,
        reference = n.arguments[2];
      if (typeof slug !== "string" || !reference)
        throw Error("NON_LITERAL_ALGORITHM_ENTRY");
      const selected = new Set(),
        needed = [...references(reference)];
      for (let i = 0; i < needed.length; i++) {
        const name = needed[i];
        if (globals.has(name) || selected.has(name)) continue;
        const declaration = declarations.get(name);
        if (!declaration)
          throw Error(`UNRESOLVED_ALGORITHM_HELPER:${slug}:${name}`);
        selected.add(name);
        needed.push(...references(declaration.node));
      }
      const helpers = [...selected]
        .map((name) => declarations.get(name))
        .sort((a, b) => a.position - b.position);
      const runtime =
        helpers.map((h) => h.code).join("\n\n") +
        `\n\nconst implementation = ${code.slice(reference.start, reference.end)};\n`;
      const runtimeAst = acorn.parse(runtime, {
        ecmaVersion: "latest",
        sourceType: "module",
      });
      const unresolved = [...references(runtimeAst)].filter(
        (name) => !globals.has(name),
      );
      if (unresolved.length)
        throw Error(`UNRESOLVED_RUNTIME:${slug}:${unresolved.join(",")}`);
      walk.simple(runtimeAst, {
        ImportDeclaration() {
          throw Error("RUNTIME_IMPORT_FORBIDDEN");
        },
        ImportExpression() {
          throw Error("RUNTIME_IMPORT_FORBIDDEN");
        },
        Identifier(node) {
          if (
            ["process", "require", "eval", "fetch", "WebSocket"].includes(
              node.name,
            )
          )
            throw Error(`RUNTIME_CAPABILITY_FORBIDDEN:${slug}`);
        },
      });
      if (algorithms.has(slug)) throw Error("DUPLICATE_ALGORITHM");
      algorithms.set(slug, {
        family,
        file,
        authorSha256: hash(bytes),
        runtime,
        helpers: [...selected],
        referenceSha256: hash(code.slice(reference.start, reference.end)),
      });
    },
  });
}
if (algorithms.size !== 420) throw Error(`ALGORITHM_COUNT:${algorithms.size}`);
for (const language of ["javascript", "typescript"]) {
  const entries = [],
    dir = path.join(root, "tests/qualification/positive-programs", language);
  fs.mkdirSync(dir, { recursive: true });
  for (const tuple of allTuples.filter(
    (t) => t.interface === "json-solve-v1" && t.language === language,
  )) {
    const a = algorithms.get(tuple.slug);
    if (!a) throw Error(`MISSING_ALGORITHM:${tuple.slug}`);
    const header = `${language === "typescript" ? "// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.\n" : ""}// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.\n// Adapted algorithm family: ${a.family}; no author/oracle/bank imports at learner runtime.\n`;
    const exportSolve =
      language === "typescript"
        ? "export function solve(data: unknown): unknown { return implementation(data); }\n"
        : "export function solve(data) { return implementation(data); }\n";
    const text = header + a.runtime + exportSolve,
      target = path.join(root, tuple.validSourcePath);
    if (path.dirname(target) !== dir) throw Error("UNOWNED_OUTPUT_PATH");
    fs.writeFileSync(target, text);
    entries.push({
      ...tuple,
      sourceSha256: hash(text),
      family: a.family,
      adaptedFrom: a.file,
      authorSourceSha256: a.authorSha256,
      referenceExpressionSha256: a.referenceSha256,
      helperNames: a.helpers,
      status: "IMPLEMENTED_NOT_RUNTIME_QUALIFIED",
    });
  }
  if (entries.length !== 420) throw Error("TUPLE_COUNT");
  fs.writeFileSync(
    path.join(dir, "manifest.json"),
    JSON.stringify(
      {
        format: "feedcode-owned-positive-programs-v1",
        scope: `${language.toUpperCase()}_CURRENT_420_JSON_TUPLES`,
        status: "LOCAL_PREPARATION_ONLY_NOT_RUNTIME_QUALIFIED",
        language,
        node: process.version,
        inventoryPath,
        inventorySha256: hash(inventoryBytes),
        sourceHashes,
        families: Object.fromEntries(
          familyFiles.map((f) => [
            f,
            entries.filter((e) => e.family === f).length,
          ]),
        ),
        entries,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`${language}: ${entries.length} standalone algorithm programs`);
}
