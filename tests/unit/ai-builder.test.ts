import { describe, expect, it } from "vitest";
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  availableBuilderStages,
  builderPhases,
  builderLabDownload,
  builderSources,
  builderStages,
  findBuilderStage,
  searchBuilderStages,
} from "../../packages/domain/src/ai-builder-catalog";
import {
  builderPilot,
  builderTaskPrompt,
} from "../../content/original/ai-builder/pilot";
import {
  defaultSiteConfig,
  siteConfig,
} from "../../packages/domain/src/studio-site";
describe("AI Builder curriculum contract", () => {
  it("has a valid suggested DAG, six phases and two optional branches", () => {
    expect(builderStages).toHaveLength(14);
    expect(builderPhases).toHaveLength(6);
    const seen = new Set<string>();
    for (const stage of builderStages) {
      expect(seen.has(stage.id)).toBe(false);
      for (const parent of stage.parents) expect(seen.has(parent)).toBe(true);
      seen.add(stage.id);
      expect(stage.phase).toBeGreaterThanOrEqual(0);
      if (stage.optional) expect(stage.phase).toBe(6);
      else expect(stage.phase).toBeLessThan(6);
    }
    expect(builderStages.slice(0, 12).map((s) => s.n)).toEqual(
      Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")),
    );
    expect(findBuilderStage("missing")).toBeUndefined();
    expect(findBuilderStage(null)).toBeUndefined();
  });
  it("publishes complete bilingual lessons and actionable practice for all fourteen approved stages", () => {
    expect(Object.keys(builderPilot).sort()).toEqual(
      [...availableBuilderStages].sort(),
    );
    for (const stage of builderStages) {
      for (const locale of ["vi", "en"] as const) {
        expect(stage.title[locale].length).toBeGreaterThan(5);
        expect(stage.checks[locale].length).toBeGreaterThanOrEqual(2);
        const pilot = builderPilot[stage.id];
        expect(pilot).toBeDefined();
        if (pilot) {
          expect(pilot.lessons).toHaveLength(3);
          expect(pilot.lab.steps.length).toBeGreaterThanOrEqual(3);
          for (const field of [
            "start",
            "expected",
            "hint",
            "challenge",
            "answer",
          ] as const)
            expect(pilot.lab[field][locale].trim()).toBeTruthy();
          for (const lesson of pilot.lessons) {
            expect(lesson.title[locale]).toBeTruthy();
            expect(lesson.body.length).toBeGreaterThanOrEqual(1);
            for (const p of lesson.body) expect(p[locale].trim()).toBeTruthy();
            expect(lesson.example[locale]).toBeTruthy();
          }
        }
      }
    }
  });
  it("uses official HTTPS references for every source", () => {
    for (const stage of builderStages)
      for (const id of stage.sources) {
        const source = builderSources[id]!;
        expect(source).toBeDefined();
        const u = new URL(source.url);
        expect(u.protocol).toBe("https:");
        expect([
          "academy.claude.com",
          "code.claude.com",
          "www.anthropic.com",
          "claude.com",
          "learn.chatgpt.com",
          "developers.openai.com",
          "github.com",
          "modelcontextprotocol.io",
          "www.cs.cmu.edu",
          "www.cmu.edu",
          "docs.github.com",
          "owasp.org",
        ]).toContain(u.hostname);
        if (u.hostname === "github.com")
          expect(
            u.pathname.startsWith("/anthropics/") ||
              u.pathname === "/modelcontextprotocol/servers",
          ).toBe(true);
      }
  });
  it("searches both languages, numbers, accents and no-result queries", () => {
    expect(searchBuilderStages("y tuong").map((s) => s.id)).toContain("idea");
    expect(searchBuilderStages("ĐẦU").map((s) => s.id)).toContain("build");
    expect(searchBuilderStages("đầu").map((s) => s.id)).toContain("build");
    expect(searchBuilderStages("permissions").map((s) => s.id)).toContain(
      "setup",
    );
    expect(searchBuilderStages(" 04 ").map((s) => s.id)).toEqual(["prompt"]);
    expect(searchBuilderStages("zzzzzz")).toEqual([]);
    expect(searchBuilderStages("")).toHaveLength(14);
  });
  it("keeps planning read-only and later edits scoped to the learner's lab", () => {
    for (const client of ["claude", "codex"] as const) {
      const guide = client === "claude" ? "CLAUDE.md" : "AGENTS.md";
      for (const stage of builderStages) {
        const p = builderTaskPrompt(stage, client);
        expect(p.en).toContain(guide);
        expect(p.en).toContain(
          "Do not read secrets, install packages, send data externally or deploy",
        );
        expect(p.vi).toContain("Dùng dữ liệu giả");
        if (builderPilot[stage.id]!.lab.edit.length) {
          expect(p.en).toContain("Edit only in the separate lab copy:");
          expect(p.en).toContain("Preserve supplied tests");
          expect(p.en).not.toContain("Do not edit files.");
        } else {
          expect(p.en).toContain("Do not edit files.");
          expect(p.vi).toContain("Không sửa tệp.");
        }
      }
      const setupRules = builderTaskPrompt(findBuilderStage("rules")!, client);
      expect(setupRules.en).toContain(
        `separate lab copy: ${guide}, handoff.md`,
      );
      expect(setupRules.en).not.toContain("AGENTS.md or CLAUDE.md");
      const build = builderTaskPrompt(findBuilderStage("build")!, client);
      expect(build.en).toContain("model.mjs (function createTicket)");
      expect(build.vi).toContain("model.mjs (hàm createTicket)");
      expect(build.en).not.toContain("model.mjs:createTicket");
    }
  });
  it("keeps optional tool work out of the core handoff command", () => {
    expect(builderPilot.team!.lab.command).not.toContain("tools.test");
    expect(builderPilot.team!.lab.expected.en).toContain("17 tests");
    for (const [id, file] of Object.entries({
      build: "build",
      security: "access",
      review: "search",
      quality: "quality",
      operate: "operate",
      tools: "tools",
    })) {
      expect(builderPilot[id]!.lab.command).toBe(
        `node --test tests/${file}.test.mjs`,
      );
    }
  });
  it("retains the projects path and configuration contract", () => {
    expect(siteConfig.safeParse(defaultSiteConfig).success).toBe(true);
    expect(
      defaultSiteConfig.navigation.find((n) => n.path === "/projects")?.label,
    ).toEqual({ vi: "AI Builder", en: "AI Builder" });
  });
});

describe("downloadable AI Builder starter", () => {
  const archivePath = `apps/web/public${builderLabDownload}`;
  it("ships the exact starter source and excludes the reference solution", () => {
    const archive = readFileSync(archivePath),
      entries = new Map<string, Buffer>();
    let offset = 0;
    while (archive.readUInt32LE(offset) === 0x04034b50) {
      const size = archive.readUInt32LE(offset + 18),
        nameLength = archive.readUInt16LE(offset + 26),
        extraLength = archive.readUInt16LE(offset + 28);
      const name = archive
        .subarray(offset + 30, offset + 30 + nameLength)
        .toString();
      expect(name.startsWith("mini-helpdesk/")).toBe(true);
      expect(name).not.toContain("..");
      expect(name).not.toContain("reference");
      expect(archive.readUInt16LE(offset + 8)).toBe(0);
      const start = offset + 30 + nameLength + extraLength;
      entries.set(name, archive.subarray(start, start + size));
      offset = start + size;
    }
    expect(entries.size).toBe(62);
    expect(archive.readUInt32LE(offset)).toBe(0x02014b50);
    for (const [name, contents] of entries) {
      const file = name.slice("mini-helpdesk/".length);
      expect(
        contents.equals(
          readFileSync(`content/original/ai-builder/lab/${file}`),
        ),
      ).toBe(true);
    }
    expect(entries.get("mini-helpdesk/README.md")!.toString()).toContain(
      "deliberate exercise bugs",
    );
  });
  it("builds the same archive twice from unchanged source", () => {
    const before = readFileSync(archivePath);
    const run = spawnSync(
      process.execPath,
      ["scripts/build-ai-builder-lab.mjs", "--check"],
      { encoding: "utf8" },
    );
    expect(run.status, run.stderr).toBe(0);
    const again = spawnSync(
      process.execPath,
      ["scripts/build-ai-builder-lab.mjs", "--check"],
      { encoding: "utf8" },
    );
    expect(again.status, again.stderr).toBe(0);
    expect(again.stdout).toBe(run.stdout);
    expect(readFileSync(archivePath).equals(before)).toBe(true);
  });
  it("has solvable behavioral checks with an honest red-to-green starting point", () => {
    const workspace = mkdtempSync(join(tmpdir(), "ai-builder-unit-"));
    try {
      cpSync("content/original/ai-builder/lab", workspace, { recursive: true });
      const files = [
        "access",
        "build",
        "operate",
        "quality",
        "search",
        "tools",
      ].map((x) => `tests/${x}.test.mjs`);
      const run = () =>
        spawnSync(
          process.execPath,
          ["--test", "--test-reporter=tap", ...files],
          { cwd: workspace, encoding: "utf8", timeout: 20000 },
        );
      const starter = run();
      expect(starter.status).toBe(1);
      expect(starter.stdout).toMatch(/# fail 16\b/);
      writeFileSync(
        join(workspace, "model.mjs"),
        readFileSync("content/original/ai-builder/reference/model.mjs"),
      );
      const reference = run();
      expect(reference.status, reference.stdout + reference.stderr).toBe(0);
      expect(reference.stdout).toMatch(/# pass 20\b/);
      expect(reference.stdout).toMatch(/# fail 0\b/);
    } finally {
      rmSync(workspace, { recursive: true, force: true });
    }
  });
  it("rejects symlinked source files, source folders and archive destinations", () => {
    for (const kind of ["file", "folder", "output"]) {
      const workspace = mkdtempSync(join(tmpdir(), "ai-builder-symlink-"));
      try {
        const lab = join(workspace, "content/original/ai-builder/lab");
        const script = join(workspace, "scripts/build-ai-builder-lab.mjs");
        mkdirSync(join(workspace, "scripts"), { recursive: true });
        cpSync("scripts/build-ai-builder-lab.mjs", script);
        cpSync("content/original/ai-builder/lab", lab, { recursive: true });
        const fixture = join(workspace, "outside-fixture.mjs");
        writeFileSync(fixture, "synthetic fixture must stay unchanged");
        if (kind === "file") {
          rmSync(join(lab, "model.mjs"));
          symlinkSync(fixture, join(lab, "model.mjs"));
        } else if (kind === "folder") {
          const outside = join(workspace, "outside-tests");
          cpSync(join(lab, "tests"), outside, { recursive: true });
          rmSync(join(lab, "tests"), { recursive: true });
          symlinkSync(outside, join(lab, "tests"), "dir");
        } else {
          const output = join(workspace, "apps/web/public/downloads");
          mkdirSync(output, { recursive: true });
          symlinkSync(fixture, join(output, "ai-builder-lab.zip"));
        }
        const result = spawnSync(process.execPath, [script], {
          cwd: workspace,
          encoding: "utf8",
        });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain("symlinks");
        expect(readFileSync(fixture, "utf8")).toBe(
          "synthetic fixture must stay unchanged",
        );
      } finally {
        rmSync(workspace, { recursive: true, force: true });
      }
    }
  });
});
