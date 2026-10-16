import { describe, it, expect } from "vitest";
import { bundledCurriculum } from "../../content/original/ai-builder/cms";
import {
  resolveDocument,
  type PublicStore,
} from "../../packages/domain/src/discovery/resolve";
import { renderContent } from "../../packages/domain/src/discovery/model";
function store(value: unknown): PublicStore {
  return {
    curriculum: async () => value,
    site: async () => null,
    publication: async () => null,
    version: async () => null,
    company: async () => null,
    page: async () => [],
    ids: async () => [],
  };
}
describe("published curriculum discovery consumers", () => {
  it("uses the complete published lessons and current titles in public guides", async () => {
    const input = structuredClone(bundledCurriculum);
    input.stages[0]!.title.en = "CMS current title";
    input.stages[0]!.pilot.lessons[0]!.title.en = '<script>alert("x")</script>';
    const s = store({ input, revision: 1, publishedAtMs: 1 });
    const d = await resolveDocument("/guides/ai-builder/foundations", "en", s);
    expect(d.title).toContain("CMS current title");
    expect(renderContent(d)).toContain("&lt;script&gt;");
    expect(renderContent(d)).not.toContain("<script>alert");
    expect(
      renderContent(await resolveDocument("/projects", "en", s)),
    ).toContain("CMS current title");
  });
  it.each([null, { revision: 1, input: {} }])(
    "keeps bundled guides readable for missing/invalid CMS %j",
    async (value) => {
      const d = await resolveDocument(
        "/guides/ai-builder/foundations",
        "en",
        store(value),
      );
      expect(d.status).toBe(200);
      expect(d.title).toContain("Understand AI agents");
    },
  );
  it("keeps the guide available when the public store read fails", async () => {
    const s = store(null);
    s.curriculum = async () => {
      throw Error("unavailable");
    };
    expect(
      (await resolveDocument("/guides/ai-builder/foundations", "en", s)).status,
    ).toBe(200);
  });
});
