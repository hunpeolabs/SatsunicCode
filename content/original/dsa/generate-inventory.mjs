// Offline public draft evidence only; importing this module never generates or writes files.
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const directory = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(directory, "../../..");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const fail = code => { throw Error(code); };
export const ALGORITHM_SOURCE_FILES = Object.freeze([
  "arrays-a", "arrays-b", "arrays-c", "two-pointers", "sliding-window", "stack",
  "binary-search", "linked-list", "trees-a", "trees-b", "tries-heap",
  "backtracking-intervals", "graphs-a", "graphs-b", "dp-1d", "dp-2d", "math-geometry", "greedy-bit",
].map(name => `content/original/dsa/${name}.ts`));
export const NATIVE_SOURCE_FILE = "content/original/js/public.ts";
export const CONTENT_SOURCE_FILES = Object.freeze([...ALGORITHM_SOURCE_FILES, NATIVE_SOURCE_FILE]);
const PUBLIC_DIRECTORIES = ["content/original/dsa", "content/original/js"];
const FIXED_INPUTS = ["content/original/dsa/ids.json", "content/original/dsa/generate-inventory.mjs",
  "content/reference/neetcode-catalog.json", "packages/contracts/src/dsa-public.ts"];
const JSON_OUTPUT = "docs/qa/dsa-hardening-v1-product-strings.json";
const CSV_OUTPUT = "docs/qa/dsa-hardening-v1-content-inventory.csv";
const INDEX_OUTPUT = "content/original/dsa/public-index.generated.json";

/** Exact relative paths distinguish both schema.ts files. Contents form an immutable bundle snapshot. */
export async function capturePublicSources(root, io = fs) {
  const names = [...FIXED_INPUTS];
  for (const folder of PUBLIC_DIRECTORIES)
    for (const name of await io.readdir(path.join(root, folder)))
      if (name.endsWith(".ts")) names.push(`${folder}/${name}`);
  names.sort();
  const files = new Map();
  let bytes = 0;
  for (const name of names) {
    const content = await io.readFile(path.join(root, name));
    bytes += content.length;
    if (bytes > 33554432) fail("INVENTORY_SOURCE_EXCESS");
    files.set(name, { hash: sha(content), content });
  }
  for (const name of CONTENT_SOURCE_FILES) if (!files.has(name)) fail("INVENTORY_SOURCE_MISSING");
  return { files };
}
export async function assertUnchangedPublicSources(root, snapshot, io = fs) {
  const current = await capturePublicSources(root, io);
  if (current.files.size !== snapshot.files.size || [...snapshot.files].some(([name, file]) =>
    current.files.get(name)?.hash !== file.hash)) fail("INVENTORY_SOURCE_DRIFT");
}
function validateMembership(algorithmProblems, nativeProblems, catalog) {
  if (!Array.isArray(catalog) || catalog.length !== 450 || new Set(catalog.map(p => p.slug)).size !== 450 ||
    !Array.isArray(algorithmProblems) || algorithmProblems.length !== 420 ||
    !Array.isArray(nativeProblems) || nativeProblems.length !== 30) fail("INVALID_INVENTORY_MEMBERSHIP");
  const identities = new Map(catalog.map(p => [p.slug, p])), slugs = new Set(), revisions = new Set();
  for (const [problems, native] of [[algorithmProblems, false], [nativeProblems, true]])
    for (const p of problems) {
      const identity = identities.get(p.slug);
      if (!identity || slugs.has(p.slug) || revisions.has(p.revision) ||
        p.topic !== identity.topic || p.title?.en !== identity.title || p.difficulty !== identity.difficulty ||
        (p.interface === "js-semantics-v1") !== native ||
        (!native && p.interface !== "json-solve-v1") || (identity.topic === "JavaScript") !== native ||
        typeof p.revision !== "string" || !/^dsa-[0-9]{3}-v[1-9][0-9]*$/.test(p.revision) ||
        p.gradingAvailable !== false || p.authorship !== "INDEPENDENT_DRAFT_REVIEW_REQUIRED")
        fail("INVALID_DRAFT_STATE");
      slugs.add(p.slug); revisions.add(p.revision);
    }
}
function extractRows(problems, native, sources, dependencies) {
  const shared = ["content/original/dsa/generate-inventory.mjs", "content/original/dsa/ids.json",
    "content/reference/neetcode-catalog.json", "content/original/dsa/public-index-contract.ts",
    "packages/contracts/src/dsa-public.ts", "content/original/dsa/generate-public-index.ts", native ? "content/original/js/schema.ts" : "content/original/dsa/schema.ts"];
  if (!native) shared.push("content/original/dsa/authored.ts");
  const rowDependencies = Object.fromEntries(shared.map(name => {
    if (!/^[a-f0-9]{64}$/.test(dependencies[name] ?? "")) fail("INVENTORY_DEPENDENCY_MISSING");
    return [name, dependencies[name]];
  }));
  const definitions = new Map();
  for (const source of sources.filter(s => native ? s.sourceFile === NATIVE_SOURCE_FILE :
    ALGORITHM_SOURCE_FILES.includes(s.sourceFile))) {
    if (source.sourceHash !== sha(source.text)) fail("INVENTORY_SOURCE_HASH_MISMATCH");
    // Only a literal first argument owns a block; repeated entrypoint/example text is not a definition.
    const factories = source.sourceFile === "content/original/dsa/backtracking-intervals.ts"
      ? "p|q|algorithmProblem" : "p|add|algorithmProblem|semanticProblem";
    const pattern = new RegExp(`\\b(?:${factories})\\s*\\(\\s*"([a-z0-9-]+)"\\s*,`, "g");
    for (const match of source.text.matchAll(pattern)) {
      const offset = match.index + match[0].indexOf(JSON.stringify(match[1]));
      const entries = definitions.get(match[1]) ?? [];
      entries.push({ sourceFile: source.sourceFile, sourceHash: source.sourceHash,
        line: source.text.slice(0, offset).split("\n").length });
      definitions.set(match[1], entries);
    }
  }
  const rows = [];
  for (const p of problems) {
    const matches = definitions.get(p.slug) ?? [];
    if (matches.length !== 1) fail("AMBIGUOUS_SOURCE_IDENTITY");
    const source = matches[0];
    const add = (field, locale, value) => {
      if (typeof value !== "string" || !value.trim()) fail("INVALID_DRAFT_FIELD");
      rows.push({ slug: p.slug, revision: p.revision, field, locale, value,
        sourceFile: source.sourceFile, sourceBlockLine: source.line, sourceHash: source.sourceHash,
        sourceDependencies: rowDependencies, inContextStatus: "NOT_RUN_UNPUBLISHED_DRAFT" });
    };
    for (const field of ["title", "statement", "constraints", "solution"])
      for (const locale of ["en", "vi"]) add(field, locale, p[field]?.[locale]);
    if (!Array.isArray(p.hints) || !p.hints.length || !Array.isArray(p.examples) || p.examples.length < 3 || p.examples.length > 10 ||
      (native && p.examples.length !== 3))
      fail("INVALID_DRAFT_FIELD");
    p.hints.forEach((hint, i) => {
      for (const locale of ["en", "vi"]) add(`hints.${i}`, locale, hint?.[locale]);
    });
    const supported = native ? ["javascript", "typescript"] : ["python", "javascript", "typescript", "java"];
    if (!p.starters || Object.keys(p.starters).length !== supported.length ||
      supported.some(language => !Object.hasOwn(p.starters, language))) fail("INVALID_DRAFT_LANGUAGES");
    for (const language of supported) add(`starters.${language}`, "code", p.starters[language]);
    p.examples.forEach((example, i) => {
      const fields = native ? ["setup", "calls", "observed"] : ["input", "output"];
      if (!example || Object.keys(example).length !== fields.length || fields.some(field => !Object.hasOwn(example, field)))
        fail("INVALID_DRAFT_EXAMPLE");
      for (const field of fields) {
        if (native) for (const locale of ["en", "vi"]) add(`examples.${i}.${field}`, locale, example[field]?.[locale]);
        else add(`examples.${i}.${field}`, "data", JSON.stringify(example[field]));
      }
    });
  }
  return rows;
}
/** Pure public-data extraction. No private expectations, string evaluation, I/O or qualification promotion. */
export function extractPublicInventory({ algorithmProblems, nativeProblems, catalog, sources, dependencyHashes, inventory }) {
  validateMembership(algorithmProblems, nativeProblems, catalog);
  if (!Array.isArray(inventory.rows) || inventory.rows.length !== inventory.rowCount)
    fail("EXISTING_APP_INVENTORY_DRIFT");
  const algorithmRows = extractRows(algorithmProblems, false, sources, dependencyHashes);
  const nativeRows = extractRows(nativeProblems, true, sources, dependencyHashes);
  const next = structuredClone(inventory);
  next.unpublishedAuthoredProblems = { ...next.unpublishedAuthoredProblems,
    scope: "420 independently authored unpublished JSON-interface drafts. Source presence does not establish learner runtime qualification.",
    problemCount: algorithmProblems.length, rowCount: algorithmRows.length, sourceDependencies: dependencyHashes, rows: algorithmRows };
  next.unpublishedNativeProblems = {
    scope: "30 independently authored unpublished JavaScript native-interface drafts. Real callable/class/Promise/generator runtime qualification remains pending.",
    problemCount: nativeProblems.length, rowCount: nativeRows.length, sourceDependencies: dependencyHashes,
    gate: "NOT_RUN_UNPUBLISHED_DRAFT", rows: nativeRows,
  };
  next.totalInventoriedRows = next.rowCount + algorithmRows.length + nativeRows.length;
  const present = new Set([...algorithmProblems, ...nativeProblems].map(p => p.slug));
  const fields = ["slug", "title", "topic", "difficulty", "reference_url", "original_statement", "original_constraints", "original_examples", "starters", "reviewed_solution", "hidden_suite_qualified", "runtime_qualified", "real_run_submit_evidence", "release_status"];
  const cell = value => '"' + String(value).replaceAll('"', '""') + '"';
  const csv = [fields, ...catalog.map(p => {
    const state = present.has(p.slug) ? "SOURCE_DRAFT_PRESENT" : "MISSING";
    return [p.slug, p.title, p.topic, p.difficulty, p.externalUrl, state, state, state, state,
      "NOT_VERIFIED", "NOT_QUALIFIED", "NOT_CONFIGURED", "NOT_RUN", "NOT_READY"];
  })].map(row => row.map(cell).join(",")).join("\n") + "\n";
  return { inventory: next, csv };
}
async function optionalFile(file, io) {
  try { return await io.readFile(file); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
}
const sameBytes = (a, b) => a === null || b === null ? a === b : sha(a) === sha(b);
/** Atomic lock, optimistic output/source drift checks and recoverable multi-output replacement. */
export async function replaceEvidenceFiles(root, outputs, verifySources, io = fs) {
  const folder = path.join(root, "docs/qa"), stage = path.join(folder, ".dsa-inventory-stage-lock");
  if ((await io.readdir(folder)).some(name => name.startsWith(".dsa-inventory-stage-")))
    fail("INVENTORY_RECOVERY_REQUIRED");
  try { await io.mkdir(stage); }
  catch (error) { if (error.code === "EEXIST") fail("INVENTORY_RECOVERY_REQUIRED"); throw error; }
  const replaced = []; let keepRecovery = false;
  try {
    for (let i = 0; i < outputs.length; i++) {
      const out = outputs[i], current = await optionalFile(out.target, io);
      if (!sameBytes(current, out.previous)) fail("INVENTORY_OUTPUT_DRIFT");
      if (current !== null) await io.writeFile(path.join(stage, `old-${i}`), current, { flag: "wx" });
      await io.writeFile(path.join(stage, `new-${i}`), out.bytes, { flag: "wx" });
    }
    await verifySources();
    for (let i = 0; i < outputs.length; i++) {
      if (!sameBytes(await optionalFile(outputs[i].target, io), outputs[i].previous)) fail("INVENTORY_OUTPUT_DRIFT");
      await io.rename(path.join(stage, `new-${i}`), outputs[i].target); replaced.push(i);
    }
  } catch (error) {
    const rollbackErrors = [];
    for (const i of replaced.reverse()) {
      try {
        if (!sameBytes(await optionalFile(outputs[i].target, io), Buffer.from(outputs[i].bytes)))
          fail("INVENTORY_ROLLBACK_OUTPUT_DRIFT");
        if (outputs[i].previous === null) await io.unlink(outputs[i].target);
        else await io.rename(path.join(stage, `old-${i}`), outputs[i].target);
      } catch (rollbackError) { rollbackErrors.push(rollbackError); }
    }
    if (rollbackErrors.length) {
      keepRecovery = true;
      throw new AggregateError([error, ...rollbackErrors], `INVENTORY_ROLLBACK_REQUIRED:${stage}`);
    }
    throw error;
  } finally {
    if (!keepRecovery) await io.rm(stage, { recursive: true, force: true });
  }
}
export async function generateInventory({ root = defaultRoot, includePublicIndex = false } = {}) {
  const snapshot = await capturePublicSources(root);
  const originals = new Map();
  for (const name of [JSON_OUTPUT, CSV_OUTPUT, ...(includePublicIndex ? [INDEX_OUTPUT] : [])])
    originals.set(name, await optionalFile(path.join(root, name), fs));
  if (originals.get(JSON_OUTPUT) === null || originals.get(CSV_OUTPUT) === null) fail("EXISTING_APP_INVENTORY_MISSING");
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "dsa-public-inventory-"));
  try {
    const frozenRoot = path.join(temp, "snapshot");
    for (const [name, file] of snapshot.files) {
      const target = path.join(frozenRoot, name);
      await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, file.content);
    }
    const entry = path.join(temp, "public-entry.mjs"), bundled = path.join(temp, "public.cjs");
    await fs.writeFile(entry, [
      ["authoredProblems", "content/original/dsa/authored.ts"], ["javascript", NATIVE_SOURCE_FILE],
      ["parseDsaPublicArtifact", "content/original/dsa/public-index-contract.ts"],
      ["serializeRegisteredPublicIndex", "content/original/dsa/generate-public-index.ts"],
    ].map(([exports, file]) => `export {${exports}} from ${JSON.stringify(path.join(frozenRoot, file))};`).join("\n"));
    const { rolldown } = await import("rolldown");
    const bundle = await rolldown({ input: entry, platform: "node", logLevel: "silent" });
    try { await bundle.write({ file: bundled, format: "cjs" }); } finally { await bundle.close(); }
    const api = createRequire(import.meta.url)(bundled), indexText = api.serializeRegisteredPublicIndex();
    const index = JSON.parse(indexText);
    if (index.entries.length !== 450) fail("INVALID_INVENTORY_MEMBERSHIP");
    const catalog = JSON.parse(snapshot.files.get("content/reference/neetcode-catalog.json").content.toString("utf8"));
    const sources = CONTENT_SOURCE_FILES.map(sourceFile => ({ sourceFile,
      sourceHash: snapshot.files.get(sourceFile).hash, text: snapshot.files.get(sourceFile).content.toString("utf8") }));
    const dependencyHashes = Object.fromEntries([...snapshot.files].map(([name, file]) => [name, file.hash]));
    const result = extractPublicInventory({
      algorithmProblems: api.authoredProblems.map(api.parseDsaPublicArtifact),
      nativeProblems: api.javascript.map(api.parseDsaPublicArtifact), catalog, sources, dependencyHashes,
      inventory: JSON.parse(originals.get(JSON_OUTPUT).toString("utf8")),
    });
    const values = [[JSON_OUTPUT, JSON.stringify(result.inventory, null, 2) + "\n"], [CSV_OUTPUT, result.csv]];
    if (includePublicIndex) values.push([INDEX_OUTPUT, indexText]);
    await replaceEvidenceFiles(root, values.map(([name, bytes]) => ({
      target: path.join(root, name), bytes, previous: originals.get(name),
    })), () => assertUnchangedPublicSources(root, snapshot));
    return { catalogIdentities: 450, algorithmDrafts: 420, nativeDrafts: 30,
      unpublishedDrafts: 450, missingDrafts: 0, unpublishedRows:
        result.inventory.unpublishedAuthoredProblems.rowCount + result.inventory.unpublishedNativeProblems.rowCount,
      totalRows: result.inventory.totalInventoriedRows, qualifiedProblems: 0,
      outputs: Object.fromEntries(values.map(([name, bytes]) => [name, sha(bytes)])),
    };
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}
/** Direct CLI only. Optional index output uses the same frozen source snapshot and rollback group. */
export function parseInventoryFlags(flags) {
  if (!Array.isArray(flags) || flags.some(flag => flag !== "--public-index") || new Set(flags).size !== flags.length)
    fail("INVALID_INVENTORY_ARGUMENTS");
  return { includePublicIndex: flags.includes("--public-index") };
}
export async function runInventoryCli(argv = process.argv) {
  const result = await generateInventory(parseInventoryFlags(argv.slice(2)));
  console.log(JSON.stringify(result));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await runInventoryCli();
