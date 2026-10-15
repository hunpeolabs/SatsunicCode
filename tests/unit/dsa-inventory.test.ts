/** Public-source extraction and tmp-only transaction tests; no learner/example evaluation. */
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import metadata from "../../content/reference/neetcode-catalog.json";
import { authoredProblems } from "../../content/original/dsa/authored";
import { javascript } from "../../content/original/js/public";

type Source = { sourceFile: string; sourceHash: string; text: string };
type Snapshot = { files: Map<string, { hash: string; content: Buffer }> };
type Row = { slug: string; revision: string; field: string; locale: string; value: string;
  sourceFile: string; sourceBlockLine: number; sourceHash: string; sourceDependencies: Record<string, string>;
  inContextStatus: string };
type Section = { problemCount: number; rowCount: number; rows: Row[]; sourceDependencies: Record<string, string> };
type Inventory = Record<string, unknown> & { rows: unknown[]; rowCount: number; totalInventoriedRows: number;
  unpublishedAuthoredProblems: Section; unpublishedNativeProblems: Section };
type Output = { target: string; bytes: string; previous: Buffer | null };
type Input = { algorithmProblems: readonly unknown[]; nativeProblems: readonly unknown[]; catalog: readonly unknown[];
  sources: Source[]; dependencyHashes: Record<string, string>; inventory: Record<string, unknown> };
type InventoryApi = {
  CONTENT_SOURCE_FILES: readonly string[];
  NATIVE_SOURCE_FILE: string;
  capturePublicSources(root: string, io?: typeof fs): Promise<Snapshot>;
  assertUnchangedPublicSources(root: string, snapshot: Snapshot, io?: typeof fs): Promise<void>;
  extractPublicInventory(input: Input): { inventory: Inventory; csv: string };
  replaceEvidenceFiles(root: string, outputs: Output[], verify: () => Promise<void>, io?: typeof fs): Promise<void>;
  parseInventoryFlags(flags: unknown): { includePublicIndex: boolean };
};
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const moduleUrl = new URL("../../content/original/dsa/generate-inventory.mjs", import.meta.url);
const hash = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
let api: InventoryApi, base: Input;
const roots: string[] = [];
beforeAll(async () => {
  // Nonliteral URL + narrow local interface avoids an untyped static .mjs import under strict noEmit.
  api = await import(moduleUrl.href) as InventoryApi;
  const snapshot = await api.capturePublicSources(repositoryRoot);
  const sources = api.CONTENT_SOURCE_FILES.map(sourceFile => ({ sourceFile,
    sourceHash: snapshot.files.get(sourceFile)!.hash,
    text: snapshot.files.get(sourceFile)!.content.toString("utf8"),
  }));
  base = { algorithmProblems: authoredProblems, nativeProblems: javascript, catalog: metadata, sources,
    dependencyHashes: Object.fromEntries([...snapshot.files].map(([name, file]) => [name, file.hash])),
    inventory: JSON.parse(await fs.readFile(path.join(repositoryRoot, "docs/qa/dsa-hardening-v1-product-strings.json"), "utf8")) as Record<string, unknown>,
  };
});
afterEach(async () => { for (const root of roots.splice(0)) await fs.rm(root, { recursive: true, force: true }); });
async function temporaryRoot(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "dsa-inventory-unit-")); roots.push(root);
  await fs.mkdir(path.join(root, "docs/qa"), { recursive: true }); return root;
}
async function sourceRoot(): Promise<string> {
  const root = await temporaryRoot();
  const files = new Set([...api.CONTENT_SOURCE_FILES,
    "content/original/dsa/schema.ts", "content/original/js/schema.ts", "content/original/dsa/authored.ts",
    "content/original/dsa/public-index-contract.ts", "content/original/dsa/generate-public-index.ts",
    "packages/contracts/src/dsa-public.ts", "content/original/dsa/ids.json", "content/original/dsa/generate-inventory.mjs",
    "content/reference/neetcode-catalog.json"]);
  for (const name of files) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), name);
  }
  return root;
}
async function transaction(count = 3): Promise<{ root: string; outputs: Output[] }> {
  const root = await temporaryRoot();
  const names = ["docs/qa/dsa-hardening-v1-product-strings.json", "docs/qa/dsa-hardening-v1-content-inventory.csv",
    "content/original/dsa/public-index.generated.json"].slice(0, count);
  const outputs: Output[] = [];
  for (let i = 0; i < names.length; i++) {
    const target = path.join(root, names[i]!); await fs.mkdir(path.dirname(target), { recursive: true });
    const previous = Buffer.from(`previous-${i}`); await fs.writeFile(target, previous);
    outputs.push({ target, previous, bytes: `next-${i}` });
  }
  return { root, outputs };
}
async function expectOriginal(outputs: Output[]): Promise<void> {
  for (const output of outputs) expect(await fs.readFile(output.target)).toEqual(output.previous);
}
const noDrift = async () => {};

describe("Typed public inventory extraction:450 drafts, no publication or execution promotion", () => {
  it("is import-inert and accepts only the exact optional public-index flag", async () => {
    const spies = [vi.spyOn(fs, "mkdtemp"), vi.spyOn(fs, "mkdir"), vi.spyOn(fs, "writeFile"),
      vi.spyOn(fs, "rename"), vi.spyOn(fs, "rm")];
    try {
      const fresh = new URL(moduleUrl); fresh.searchParams.set("author-test", "import-inert");
      const imported = await import(fresh.href) as InventoryApi;
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      expect(imported.parseInventoryFlags([])).toEqual({ includePublicIndex: false });
      expect(imported.parseInventoryFlags(["--public-index"])).toEqual({ includePublicIndex: true });
      for (const flags of [["--public-index", "--public-index"], ["--root=/tmp"], ["--output=/tmp/file"], ["--unknown"], ["file"], null])
        expect(() => imported.parseInventoryFlags(flags)).toThrow("INVALID_INVENTORY_ARGUMENTS");
    } finally { for (const spy of spies) spy.mockRestore(); }
  });
  it("preserves the204 app rows and420 JSON section while adding900 native localized/code rows", () => {
    const result = api.extractPublicInventory(base), inventory = result.inventory;
    expect(inventory.rows).toEqual(base.inventory.rows); expect(inventory.rowCount).toBe(204);
    for (const field of ["scope", "extraction", "files", "locales"])
      expect(inventory[field]).toEqual(base.inventory[field]);
    expect(inventory.unpublishedAuthoredProblems.problemCount).toBe(420);
    expect(inventory.unpublishedAuthoredProblems.rowCount).toBe(8402);
    expect(inventory.unpublishedNativeProblems.problemCount).toBe(30);
    expect(inventory.unpublishedNativeProblems.rowCount).toBe(900);
    expect(inventory.totalInventoriedRows).toBe(9506);
    const rows = [...inventory.unpublishedAuthoredProblems.rows, ...inventory.unpublishedNativeProblems.rows];
    expect(new Set(rows.map(r => `${r.slug}:${r.revision}:${r.field}:${r.locale}`)).size).toBe(rows.length);
    expect(rows.every(r => r.inContextStatus === "NOT_RUN_UNPUBLISHED_DRAFT")).toBe(true);
    expect(api.extractPublicInventory({ ...base, inventory }).inventory).toEqual(inventory);
  });
  it("extracts setup/calls/observed EN/VI and two native starters with real source/dependency ownership", () => {
    const result = api.extractPublicInventory(base), rows = result.inventory.unpublishedNativeProblems.rows;
    for (const native of javascript) {
      const own = rows.filter(row => row.slug === native.slug);
      expect(own).toHaveLength(30);
      expect(own.filter(row => row.field.startsWith("starters.")).map(row => row.field))
        .toEqual(["starters.javascript", "starters.typescript"]);
      for (let i = 0; i < 3; i++) for (const field of ["setup", "calls", "observed"] as const)
        for (const locale of ["en", "vi"] as const)
          expect(own.find(row => row.field === `examples.${i}.${field}` && row.locale === locale)?.value)
            .toBe(native.examples[i]![field][locale]);
      expect(own.some(row => /examples\..*\.(input|output)$/.test(row.field))).toBe(false);
      for (const row of own) {
        expect(row.sourceFile).toBe(api.NATIVE_SOURCE_FILE);
        expect(row.sourceHash).toBe(base.dependencyHashes[api.NATIVE_SOURCE_FILE]);
        expect(row.sourceBlockLine).toBeGreaterThan(0);
        expect(base.sources.find(s => s.sourceFile === row.sourceFile)!.text.split("\n")[row.sourceBlockLine - 1])
          .toContain(JSON.stringify(native.slug));
        expect(row.sourceDependencies["content/original/js/schema.ts"])
          .toBe(base.dependencyHashes["content/original/js/schema.ts"]);
        expect(row.sourceDependencies).not.toHaveProperty("content/private/js/private.ts");
      }
    }
    for (const row of [...result.inventory.unpublishedAuthoredProblems.rows, ...result.inventory.unpublishedNativeProblems.rows]) {
      expect(row.sourceDependencies["packages/contracts/src/dsa-public.ts"]).toBe(base.dependencyHashes["packages/contracts/src/dsa-public.ts"]);
      expect(row.sourceDependencies["content/original/dsa/public-index-contract.ts"]).toBe(base.dependencyHashes["content/original/dsa/public-index-contract.ts"]);
    }
    expect(result.inventory.unpublishedAuthoredProblems.sourceDependencies).toEqual(base.dependencyHashes);
    expect(result.inventory.unpublishedNativeProblems.sourceDependencies).toEqual(base.dependencyHashes);
  });
  it("retains450 CSV identities,14 columns and source presence without runtime/release promotion", () => {
    const lines = api.extractPublicInventory(base).csv.trimEnd().split("\n");
    const cells = (line: string) => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map(m => m[1]!.replaceAll('""', '"'));
    expect(lines).toHaveLength(451); expect(cells(lines[0]!)).toHaveLength(14);
    lines.slice(1).forEach((line, i) => {
      const values = cells(line); expect(values).toHaveLength(14); expect(values[0]).toBe(metadata[i]!.slug);
      expect(values.slice(5, 9)).toEqual(Array(4).fill("SOURCE_DRAFT_PRESENT"));
      expect(values.slice(9)).toEqual(["NOT_VERIFIED", "NOT_QUALIFIED", "NOT_CONFIGURED", "NOT_RUN", "NOT_READY"]);
    });
  });
  it("rejects missing/duplicate/cross-interface drafts, malformed examples/languages and source hashes", () => {
    const first = javascript[0]!;
    for (const input of [
      { ...base, nativeProblems: javascript.slice(1) },
      { ...base, nativeProblems: javascript.map((p, i) => i === 1 ? first : p) },
      { ...base, nativeProblems: javascript.map((p, i) => i ? p : { ...p, interface: "json-solve-v1" }) },
      { ...base, nativeProblems: javascript.map((p, i) => i ? p : { ...p, examples: [{ input: null, output: 1 }, ...p.examples.slice(1)] }) },
      { ...base, nativeProblems: javascript.map((p, i) => i ? p : { ...p, starters: { ...p.starters, python: "bad" } }) },
      { ...base, sources: base.sources.map((s, i) => i ? s : { ...s, sourceHash: "0".repeat(64) }) },
      { ...base, inventory: { ...base.inventory, rowCount: 205 } },
      { ...base, dependencyHashes: { ...base.dependencyHashes, "content/original/js/schema.ts": "" } },
    ]) expect(() => api.extractPublicInventory(input)).toThrow();
  });
  it("locates the real q-owned subsets block and rejects missing/duplicate q definitions", () => {
    const owner = "content/original/dsa/backtracking-intervals.ts";
    const source = base.sources.find(s => s.sourceFile === owner)!;
    const result = api.extractPublicInventory(base);
    const row = result.inventory.unpublishedAuthoredProblems.rows.find(r => r.slug === "subsets")!;
    expect(row.sourceFile).toBe(owner);
    expect(source.text.split("\n")[row.sourceBlockLine - 1]).toContain('"subsets"');
    const replace = (text: string): Input => ({ ...base,
      sources: base.sources.map(s => s.sourceFile === owner ? { ...s, text, sourceHash: hash(text) } : s) });
    const missing = source.text.replace(/q\(\s*"subsets"\s*,/, 'q("not-the-subsets-definition",');
    expect(missing).not.toBe(source.text);
    expect(() => api.extractPublicInventory(replace(missing))).toThrow("AMBIGUOUS_SOURCE_IDENTITY");
    const duplicate = source.text + '\nq("subsets",';
    expect(() => api.extractPublicInventory(replace(duplicate))).toThrow("AMBIGUOUS_SOURCE_IDENTITY");
    const helper = { sourceFile: "content/original/dsa/generate-public-index.ts", text: 'q("subsets",',
      sourceHash: hash('q("subsets",') };
    const foreign = base.sources[0]!, foreignText = foreign.text + '\nq("subsets",';
    expect(api.extractPublicInventory({ ...base, sources: [...base.sources.map(s => s === foreign ?
      { ...s, text: foreignText, sourceHash: hash(foreignText) } : s), helper] }).inventory.totalInventoriedRows).toBe(9506);
  });
  it("requires exactly one actual source block and ignores helper-file slug literals", () => {
    const first = base.sources[0]!, quoted = JSON.stringify(authoredProblems[0]!.slug);
    const duplicateText = first.text + "\np(\n" + quoted + ",\n";
    expect(() => api.extractPublicInventory({ ...base, sources: base.sources.map((s, i) => i ? s :
      { ...s, text: duplicateText, sourceHash: hash(duplicateText) }) })).toThrow("AMBIGUOUS_SOURCE_IDENTITY");
    const missingText = first.text.replace(quoted, '"not-an-authored-slug"');
    expect(() => api.extractPublicInventory({ ...base, sources: base.sources.map((s, i) => i ? s :
      { ...s, text: missingText, sourceHash: hash(missingText) }) })).toThrow("AMBIGUOUS_SOURCE_IDENTITY");
    const extra = { sourceFile: "content/original/dsa/generate-public-index.ts", text: quoted, sourceHash: hash(quoted) };
    expect(api.extractPublicInventory({ ...base, sources: [...base.sources, extra] }).inventory.totalInventoriedRows).toBe(9506);
  });
});

describe("Frozen public dependency paths and drift", () => {
  it("hashes both schema paths, native public, generator/contract and metadata while excluding private paths", async () => {
    const root = await sourceRoot();
    const privatePath = path.join(root, "content/private/js/private.ts");
    await fs.mkdir(path.dirname(privatePath), { recursive: true }); await fs.writeFile(privatePath, "not public");
    const snapshot = await api.capturePublicSources(root);
    for (const name of ["content/original/dsa/schema.ts", "content/original/js/schema.ts", api.NATIVE_SOURCE_FILE,
      "content/original/dsa/generate-public-index.ts", "content/original/dsa/public-index-contract.ts",
      "packages/contracts/src/dsa-public.ts", "content/original/dsa/ids.json", "content/reference/neetcode-catalog.json"])
      expect(snapshot.files.has(name)).toBe(true);
    expect(snapshot.files.get("content/original/dsa/schema.ts")!.hash)
      .not.toBe(snapshot.files.get("content/original/js/schema.ts")!.hash);
    expect([...snapshot.files.keys()].some(name => name.includes("content/private"))).toBe(false);
    await expect(api.assertUnchangedPublicSources(root, snapshot)).resolves.toBeUndefined();
    await fs.appendFile(path.join(root, "content/original/js/schema.ts"), "changed");
    await expect(api.assertUnchangedPublicSources(root, snapshot)).rejects.toThrow("INVENTORY_SOURCE_DRIFT");
  });
  it("captures the sole neutral parser bytes and binds both neutral and compatibility entry drift", async () => {
    const root = await sourceRoot(), neutral = "packages/contracts/src/dsa-public.ts";
    const actual = await fs.readFile(path.join(repositoryRoot, neutral));
    await fs.writeFile(path.join(root, neutral), actual);
    const snapshot = await api.capturePublicSources(root);
    expect(snapshot.files.get(neutral)!.content).toEqual(actual);
    expect(snapshot.files.get(neutral)!.hash).toBe(hash(actual));
    await fs.appendFile(path.join(root, neutral), "\n// changed parser bytes");
    await expect(api.assertUnchangedPublicSources(root, snapshot)).rejects.toThrow("INVENTORY_SOURCE_DRIFT");
    await fs.writeFile(path.join(root, neutral), actual);
    await expect(api.assertUnchangedPublicSources(root, snapshot)).resolves.toBeUndefined();
    await fs.appendFile(path.join(root, "content/original/dsa/public-index-contract.ts"), "\n// changed compatibility entry");
    await expect(api.assertUnchangedPublicSources(root, snapshot)).rejects.toThrow("INVENTORY_SOURCE_DRIFT");
  });
  it("rejects a missing sole parser and missing per-row parser dependency rather than generating partial evidence", async () => {
    const root = await sourceRoot(), neutral = "packages/contracts/src/dsa-public.ts";
    await fs.unlink(path.join(root, neutral));
    await expect(api.capturePublicSources(root)).rejects.toMatchObject({ code: "ENOENT" });
    const dependencyHashes = { ...base.dependencyHashes };
    delete dependencyHashes[neutral];
    expect(() => api.extractPublicInventory({ ...base, dependencyHashes })).toThrow("INVENTORY_DEPENDENCY_MISSING");
  });
  it("preserves all three staged output originals when neutral parser source drifts before commit", async () => {
    const root = await sourceRoot(), snapshot = await api.capturePublicSources(root);
    const outputs: Output[] = [];
    for (const name of ["docs/qa/dsa-hardening-v1-product-strings.json", "docs/qa/dsa-hardening-v1-content-inventory.csv", "content/original/dsa/public-index.generated.json"]) {
      const target = path.join(root, name), previous = Buffer.from(`previous-${outputs.length}`);
      await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, previous);
      outputs.push({ target, previous, bytes: `next-${outputs.length}` });
    }
    await expect(api.replaceEvidenceFiles(root, outputs, async () => {
      await fs.appendFile(path.join(root, "packages/contracts/src/dsa-public.ts"), "changed before output commit");
      await api.assertUnchangedPublicSources(root, snapshot);
    })).rejects.toThrow("INVENTORY_SOURCE_DRIFT");
    await expectOriginal(outputs);
    expect((await fs.readdir(path.join(root, "docs/qa"))).some(name => name.startsWith(".dsa-inventory-stage-"))).toBe(false);
  });
  it("rejects new relative-path membership and missing authored source", async () => {
    const root = await sourceRoot(), snapshot = await api.capturePublicSources(root);
    await fs.writeFile(path.join(root, "content/original/js/additional.ts"), "new source");
    await expect(api.assertUnchangedPublicSources(root, snapshot)).rejects.toThrow("INVENTORY_SOURCE_DRIFT");
    await fs.unlink(path.join(root, api.NATIVE_SOURCE_FILE));
    await expect(api.capturePublicSources(root)).rejects.toThrow("INVENTORY_SOURCE_MISSING");
  });
});

describe("Recoverable evidence staging; not a crash-atomic transaction", () => {
  for (const count of [2, 3]) it(`replaces the approved ${count}-output group and removes only its own stage`, async () => {
    const { root, outputs } = await transaction(count);
    await api.replaceEvidenceFiles(root, outputs, noDrift);
    for (const output of outputs) expect(await fs.readFile(output.target, "utf8")).toBe(output.bytes);
    expect((await fs.readdir(path.join(root, "docs/qa"))).some(n => n.startsWith(".dsa-inventory-stage-"))).toBe(false);
  });
  it("writes none of the three outputs when source drift occurs before replacement", async () => {
    const { root, outputs } = await transaction();
    await expect(api.replaceEvidenceFiles(root, outputs, async () => { throw Error("INVENTORY_SOURCE_DRIFT"); }))
      .rejects.toThrow("INVENTORY_SOURCE_DRIFT");
    await expectOriginal(outputs);
  });
  it("preserves all three originals when staging a file fails", async () => {
    const { root, outputs } = await transaction();
    const io: typeof fs = { ...fs, writeFile: async (file, data, options) => {
      if (String(file).endsWith("new-2")) throw Error("INJECTED_STAGE_WRITE_FAILURE");
      await fs.writeFile(file, data, options);
    } };
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift, io)).rejects.toThrow("INJECTED_STAGE_WRITE_FAILURE");
    await expectOriginal(outputs);
  });
  it("refuses a concurrent writer without removing the active writer's lock", async () => {
    const { root, outputs } = await transaction();
    let release!: () => void, entered!: () => void;
    const waiting = new Promise<void>(resolve => { release = resolve; });
    const ready = new Promise<void>(resolve => { entered = resolve; });
    const first = api.replaceEvidenceFiles(root, outputs, async () => { entered(); await waiting; });
    await ready;
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift)).rejects.toThrow("INVENTORY_RECOVERY_REQUIRED");
    expect(await fs.stat(path.join(root, "docs/qa/.dsa-inventory-stage-lock"))).toBeDefined();
    release(); await first;
    for (const output of outputs) expect(await fs.readFile(output.target, "utf8")).toBe(output.bytes);
  });
  it("preserves evidence already changed before the transaction starts", async () => {
    const { root, outputs } = await transaction();
    await fs.writeFile(outputs[0]!.target, "peer changed before commit");
    const verify = vi.fn(noDrift);
    await expect(api.replaceEvidenceFiles(root, outputs, verify)).rejects.toThrow("INVENTORY_OUTPUT_DRIFT");
    expect(verify).not.toHaveBeenCalled();
    expect(await fs.readFile(outputs[0]!.target, "utf8")).toBe("peer changed before commit");
    await expectOriginal(outputs.slice(1));
  });
  it("restores both earlier outputs if the third replacement fails", async () => {
    const { root, outputs } = await transaction();
    const io: typeof fs = { ...fs, rename: async (from, to) => {
      if (String(from).endsWith("new-2")) throw Error("INJECTED_THIRD_RENAME_FAILURE");
      await fs.rename(from, to);
    } };
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift, io)).rejects.toThrow("INJECTED_THIRD_RENAME_FAILURE");
    await expectOriginal(outputs);
    expect((await fs.readdir(path.join(root, "docs/qa"))).some(n => n.startsWith(".dsa-inventory-stage-"))).toBe(false);
  });
  it("keeps recoverable originals after rollback failure and refuses a later generation", async () => {
    const { root, outputs } = await transaction();
    const io: typeof fs = { ...fs, rename: async (from, to) => {
      if (String(from).endsWith("new-2") || String(from).endsWith("old-0")) throw Error("INJECTED_RENAME_FAILURE");
      await fs.rename(from, to);
    } };
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift, io)).rejects.toThrow("INVENTORY_ROLLBACK_REQUIRED");
    const stage = path.join(root, "docs/qa/.dsa-inventory-stage-lock");
    expect(await fs.readFile(path.join(stage, "old-0"))).toEqual(outputs[0]!.previous);
    expect(await fs.readFile(outputs[1]!.target)).toEqual(outputs[1]!.previous);
    expect(await fs.readFile(outputs[2]!.target)).toEqual(outputs[2]!.previous);
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift)).rejects.toThrow("INVENTORY_RECOVERY_REQUIRED");
  });
  it("preserves externally changed evidence before commit and restores only its own earlier replacement", async () => {
    const { root, outputs } = await transaction();
    await expect(api.replaceEvidenceFiles(root, outputs, async () => {
      await fs.writeFile(outputs[1]!.target, "peer change");
    })).rejects.toThrow("INVENTORY_OUTPUT_DRIFT");
    expect(await fs.readFile(outputs[0]!.target)).toEqual(outputs[0]!.previous);
    expect(await fs.readFile(outputs[1]!.target, "utf8")).toBe("peer change");
    expect(await fs.readFile(outputs[2]!.target)).toEqual(outputs[2]!.previous);
  });
  it("does not overwrite a peer change encountered during rollback", async () => {
    const { root, outputs } = await transaction();
    const io: typeof fs = { ...fs, rename: async (from, to) => {
      if (String(from).endsWith("new-1")) {
        await fs.writeFile(outputs[0]!.target, "peer change after first replace");
        throw Error("INJECTED_SECOND_RENAME_FAILURE");
      }
      await fs.rename(from, to);
    } };
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift, io)).rejects.toThrow("INVENTORY_ROLLBACK_REQUIRED");
    expect(await fs.readFile(outputs[0]!.target, "utf8")).toBe("peer change after first replace");
    expect(await fs.readFile(path.join(root, "docs/qa/.dsa-inventory-stage-lock/old-0"))).toEqual(outputs[0]!.previous);
  });
  it("removes a newly created output on a later failed replacement", async () => {
    const { root, outputs } = await transaction();
    const index = outputs.pop()!; await fs.unlink(index.target); index.previous = null; outputs.unshift(index);
    const io: typeof fs = { ...fs, rename: async (from, to) => {
      if (String(from).endsWith("new-2")) throw Error("INJECTED_LATER_RENAME_FAILURE");
      await fs.rename(from, to);
    } };
    await expect(api.replaceEvidenceFiles(root, outputs, noDrift, io)).rejects.toThrow("INJECTED_LATER_RENAME_FAILURE");
    await expect(fs.stat(index.target)).rejects.toMatchObject({ code: "ENOENT" });
    await expectOriginal(outputs.slice(1));
  });
});
