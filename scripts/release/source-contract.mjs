import { parsers } from "prettier/plugins/typescript";
import { assert, canonical, sha256 } from "./core.mjs";

const isMember = (node) =>
  ["MemberExpression", "OptionalMemberExpression"].includes(node?.type);
const member = (node) =>
  isMember(node)
    ? !node.computed && node.property.type === "Identifier"
      ? node.property.name
      : node.computed &&
          ["StringLiteral", "Literal"].includes(node.property.type) &&
          typeof node.property.value === "string"
        ? node.property.value
        : null
    : null;
function envRoot(node) {
  if (member(node) !== "env") return false;
  const parent = node.object;
  return (
    (parent?.type === "Identifier" && parent.name === "process") ||
    (isMember(parent) &&
      member(parent) === "process" &&
      parent.object?.type === "Identifier" &&
      parent.object.name === "globalThis") ||
    (parent?.type === "MetaProperty" &&
      parent.meta.name === "import" &&
      parent.property.name === "meta")
  );
}
export function environmentKeys(source, filename) {
  let tree;
  try {
    tree = parsers.typescript.parse(source, { filepath: filename });
  } catch {
    throw new Error("INVALID_ENV_CONSUMER_SOURCE");
  }
  const keys = new Set();
  function walk(node, parent) {
    if (node.type === "ImportDeclaration")
      assert(
        !["process", "node:process"].includes(node.source.value),
        "PROCESS_IMPORT_ALIAS_FORBIDDEN",
      );
    if (node.type === "CallExpression" && node.callee?.name === "require")
      assert(
        !["process", "node:process"].includes(node.arguments[0]?.value),
        "PROCESS_IMPORT_ALIAS_FORBIDDEN",
      );
    if (
      node.type === "Identifier" &&
      node.name === "process" &&
      !(isMember(parent) && parent.property === node && !parent.computed)
    ) {
      assert(
        isMember(parent) && parent.object === node && member(parent),
        "PROCESS_ALIAS_FORBIDDEN",
      );
    }
    if (
      isMember(node) &&
      member(node) === "process" &&
      node.object?.name === "globalThis"
    )
      assert(
        isMember(parent) && parent.object === node && member(parent) === "env",
        "PROCESS_ALIAS_FORBIDDEN",
      );
    if (
      node.type === "MetaProperty" &&
      node.meta.name === "import" &&
      node.property.name === "meta"
    )
      assert(
        isMember(parent) && parent.object === node && member(parent),
        "IMPORT_META_ALIAS_FORBIDDEN",
      );
    if (isMember(node) && envRoot(node)) {
      const container = parent;
      assert(
        isMember(container) && container.object === node,
        "ENV_OBJECT_ALIAS_FORBIDDEN",
      );
      const key = member(container);
      assert(key, "DYNAMIC_ENV_LOOKUP_FORBIDDEN");
      keys.add(key);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value))
        for (const child of value) {
          if (child?.type) walk(child, node);
        }
      else if (value?.type) walk(value, node);
    }
  }
  walk(tree);
  return [...keys].sort();
}
export function validateConsumerContract(actual, contract, readSources) {
  assert(
    contract?.schemaVersion === 2 &&
      typeof contract.consumers === "object" &&
      !Array.isArray(contract.consumers),
    "INVALID_CONSUMER_CONTRACT",
  );
  assert(
    canonical(Object.keys(actual).sort()) ===
      canonical(Object.keys(contract.consumers).sort()),
    "ENV_CONSUMER_SET_CHANGED",
  );
  for (const [filename, keys] of Object.entries(contract.consumers)) {
    assert(
      Array.isArray(keys) &&
        keys.length > 0 &&
        keys.every((key) => /^[A-Z][A-Z0-9_]*$/.test(key)),
      "INVALID_ENV_KEY_CONTRACT",
    );
    const source = readSources[filename];
    assert(
      typeof source === "string" && sha256(source) === actual[filename],
      "CONSUMER_CONTENT_CHANGED",
    );
    assert(
      canonical(environmentKeys(source, filename)) ===
        canonical([...keys].sort()),
      "ENV_KEY_CONTRACT_CHANGED",
    );
  }
  return actual;
}
