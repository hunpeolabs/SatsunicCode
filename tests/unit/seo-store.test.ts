import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => {
  const chain: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const name of [
    "collection",
    "doc",
    "where",
    "orderBy",
    "limit",
    "startAfter",
    "select",
  ])
    chain[name] = vi.fn(() => chain);
  chain.get = vi.fn(async () => ({ exists: false, docs: [] }));
  return chain;
});
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: () => mocks,
  FieldPath: { documentId: () => "__name__" },
}));
import { publicStore } from "../../functions/src/discovery/store";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.get!.mockResolvedValue({ exists: false, docs: [] });
});
describe("Admin SDK public adapter boundary", () => {
  it("excludes public DSA workspace rows from reading sitemap queries", async () => {
    await publicStore.ids("publicStudioContent"); await publicStore.page("publicStudioContent", "", 100);
    expect(mocks.where).toHaveBeenCalledWith("kind", "in", ["lesson", "roadmap", "project", "lab"]);
    expect(mocks.where).toHaveBeenCalledTimes(2);
  });

  it("reads only literal approved collection/document selectors", async () => {
    await publicStore.site();
    await publicStore.publication("lesson--example--en");
    await publicStore.version("example--1");
    await publicStore.company("example");
    expect(mocks.collection!.mock.calls.map((c) => c[0])).toEqual([
      "publicSiteConfig",
      "publicStudioContent",
      "publicStudioVersions",
      "companies",
    ]);
    expect(mocks.doc!.mock.calls[0]).toEqual(["current"]);
  });
  it.each([
    "users",
    "studioDrafts",
    "submissions",
    "publicReviews",
    "salaryContributions",
  ])("rejects unapproved collection %s at runtime", async (name) => {
    await expect(publicStore.page(name as "companies", "", 30)).rejects.toThrow(
      "PUBLIC_COLLECTION_REQUIRED",
    );
    await expect(publicStore.ids(name as "companies")).rejects.toThrow(
      "PUBLIC_COLLECTION_REQUIRED",
    );
    expect(mocks.get).not.toHaveBeenCalled();
  });
  it("filters company inventory and pages by actual publication state", async () => {
    await publicStore.ids("companies");
    await publicStore.page("companies", "last-id", 100);
    expect(mocks.where).toHaveBeenCalledWith(
      "publicationState",
      "==",
      "PUBLISHED",
    );
    expect(mocks.where).toHaveBeenCalledTimes(2);
    expect(mocks.startAfter).toHaveBeenCalledWith("last-id");
  });
  it("bounds queries, keys and inventory size", async () => {
    await expect(publicStore.page("companies", "", 101)).rejects.toThrow(
      "INVALID_PUBLIC_PAGE",
    );
    await expect(
      publicStore.page("companies", "users/private", 30),
    ).rejects.toThrow("INVALID_PUBLIC_PAGE");
    await expect(publicStore.company("../users/private")).rejects.toThrow(
      "INVALID_PUBLIC_KEY",
    );
    mocks.get!.mockResolvedValueOnce({
      docs: Array.from({ length: 10001 }, (_, id) => ({ id: String(id) })),
    });
    await expect(publicStore.ids("companies")).rejects.toThrow(
      "DISCOVERY_CATALOG_LIMIT",
    );
  });
});
