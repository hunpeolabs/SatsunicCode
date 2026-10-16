import { parse, type SourceLocation } from "acorn";
import { LIMITS, TraceFault } from "./trace";
/** Acorn's ESTree fields, used only after parsing and complete allowlist validation. */
export type Ast = {
  type: string;
  start: number;
  end: number;
  loc: SourceLocation;
  name: string;
  value: unknown;
  operator: string;
  kind: string;
  computed: boolean;
  optional: boolean;
  async: boolean;
  generator: boolean;
  method: boolean;
  shorthand: boolean;
  regex?: unknown;
  bigint?: unknown;
  body: Ast & Ast[];
  expression: Ast;
  declarations: Ast[];
  id: Ast;
  init: Ast;
  test: Ast;
  update: Ast;
  left: Ast;
  right: Ast;
  argument: Ast;
  arguments: Ast[];
  callee: Ast;
  object: Ast;
  property: Ast;
  properties: Ast[];
  key: Ast;
  elements: (Ast | null)[];
  params: Ast[];
  consequent: Ast;
  alternate: Ast;
  declaration: Ast;
  prefix: boolean;
  label: Ast | null;
};
const allowed = new Set([
  "Program",
  "ExportNamedDeclaration",
  "FunctionDeclaration",
  "BlockStatement",
  "EmptyStatement",
  "ExpressionStatement",
  "VariableDeclaration",
  "VariableDeclarator",
  "Identifier",
  "Literal",
  "ArrayExpression",
  "ObjectExpression",
  "Property",
  "MemberExpression",
  "CallExpression",
  "NewExpression",
  "BinaryExpression",
  "LogicalExpression",
  "UnaryExpression",
  "UpdateExpression",
  "AssignmentExpression",
  "ConditionalExpression",
  "IfStatement",
  "ForStatement",
  "WhileStatement",
  "ReturnStatement",
  "BreakStatement",
  "ContinueStatement",
  "ThrowStatement",
]);
const forbidden = new Set([
  "__proto__",
  "prototype",
  "constructor",
  "eval",
  "Function",
  "globalThis",
  "window",
  "self",
  "fetch",
  "XMLHttpRequest",
  "importScripts",
  "WebSocket",
  "document",
  "localStorage",
  "indexedDB",
  "arguments",
  "this",
]);
const operators = new Set([
  "+",
  "-",
  "*",
  "/",
  "%",
  "**",
  "<",
  "<=",
  ">",
  ">=",
  "===",
  "!==",
  "&&",
  "||",
  "!",
  "typeof",
  "++",
  "--",
  "=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
]);
export function children(n: Ast): Ast[] {
  const out: Ast[] = [];
  for (const [key, v] of Object.entries(n)) {
    if (key === "loc") continue;
    if (Array.isArray(v))
      for (const x of v) {
        if (x && typeof x === "object" && "type" in x) out.push(x as Ast);
      }
    else if (v && typeof v === "object" && "type" in v) out.push(v as Ast);
  }
  return out;
}
export function parseJavascript(source: string): Ast {
  if (source.length > LIMITS.source)
    throw new TraceFault(
      "execution limit reached",
      "Source exceeds 100,000 characters.",
    );
  let ast: Ast;
  try {
    ast = parse(source, {
      ecmaVersion: 2022,
      sourceType: "module",
      locations: true,
    }) as unknown as Ast;
  } catch (e) {
    throw new TraceFault(
      "syntax error",
      e instanceof Error
        ? e.message.slice(0, 250)
        : "Invalid JavaScript syntax.",
    );
  }
  let nodes = 0;
  function visit(n: Ast, depth: number, parent?: Ast) {
    if (++nodes > LIMITS.nodes || depth > LIMITS.depth)
      throw new TraceFault(
        "execution limit reached",
        "Syntax tree exceeds the visualization limit.",
      );
    const fail = (reason: string): never => {
      throw new TraceFault(
        "unsupported",
        `${reason} (line ${n.loc.start.line})`,
        n.loc.start,
      );
    };
    if (!allowed.has(n.type)) fail(`${n.type} is not supported`);
    if (n.operator && !operators.has(n.operator))
      fail(`Operator ${n.operator} is not supported`);
    if (n.type === "Identifier" && n.name.length > 160)
      fail("Identifier is too long");
    if (n.type === "Identifier" && forbidden.has(n.name))
      fail(`${n.name} is unavailable in the restricted interpreter`);
    if (
      n.type === "Literal" &&
      (n.regex ||
        n.bigint ||
        (typeof n.value === "string" && n.value.length > LIMITS.string))
    )
      fail(
        "Regular expressions, big integers or oversized strings are unsupported",
      );
    if (
      n.type === "FunctionDeclaration" &&
      (n.async ||
        n.generator ||
        !n.id ||
        n.params.some((p) => p.type !== "Identifier"))
    )
      fail("Use named synchronous functions with simple parameters");
    if (
      n.type === "FunctionDeclaration" &&
      parent?.type !== "Program" &&
      parent?.type !== "ExportNamedDeclaration"
    )
      fail(
        "Nested functions and closures are unsupported; use top-level helper functions",
      );
    if (n.type === "VariableDeclaration" && n.kind === "var")
      fail("Use let or const; var is not supported");
    if (
      (n.type === "VariableDeclarator" &&
        ["Math", "console", "Error", "undefined", "NaN", "Infinity"].includes(
          n.id.name,
        )) ||
      (n.type === "FunctionDeclaration" &&
        [n.id, ...n.params].some((p) =>
          ["Math", "console", "Error", "undefined", "NaN", "Infinity"].includes(
            p.name,
          ),
        ))
    )
      fail("Shadowing interpreter built-ins is unsupported");
    if (n.type === "VariableDeclarator" && n.id.type !== "Identifier")
      fail("Destructuring is not supported");
    if (n.type === "Property" && (n.kind !== "init" || n.method || n.computed))
      fail("Use plain, non-computed record properties");
    if (
      n.type === "ExportNamedDeclaration" &&
      n.declaration?.type !== "FunctionDeclaration"
    )
      fail("Only exported function declarations are supported");
    if (n.optional || n.label)
      fail("Optional access and labels are unsupported");
    if (n.type === "NewExpression" && parent?.type !== "ThrowStatement")
      fail("new Error is supported only in throw statements");
    if (
      n.type === "NewExpression" &&
      (n.callee.type !== "Identifier" ||
        n.callee.name !== "Error" ||
        n.arguments.length > 1)
    )
      fail("Only new Error(message) is supported");
    if (
      n.type === "AssignmentExpression" &&
      n.left.type !== "Identifier" &&
      n.left.type !== "MemberExpression"
    )
      fail("Unsupported assignment target");
    if (
      n.type === "UpdateExpression" &&
      n.argument.type !== "Identifier" &&
      n.argument.type !== "MemberExpression"
    )
      fail("Unsupported update target");
    for (const c of children(n)) visit(c, depth + 1, n);
  }
  visit(ast, 0);
  return ast;
}
export function safeKey(key: string) {
  if (key.length > 160)
    throw new TraceFault("unsupported", "Property name is too long.");
  if (forbidden.has(key))
    throw new TraceFault("unsupported", `Property ${key} is unavailable.`);
  return key;
}
