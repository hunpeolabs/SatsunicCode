import { FieldPath, getFirestore } from "firebase-admin/firestore";
import type {
  PublicCollection,
  PublicStore,
} from "../../../packages/domain/src/discovery/resolve";

const allowed = (collection: PublicCollection) => {
  if (collection !== "companies" && collection !== "publicStudioContent")
    throw Error("PUBLIC_COLLECTION_REQUIRED");
  const base = getFirestore().collection(collection);
  return collection === "companies"
    ? base.where("publicationState", "==", "PUBLISHED")
    : base.where("kind", "in", ["lesson", "roadmap", "project", "lab"]);
};
const read = async (collection: string, id: string) => {
  if (!/^[a-zA-Z0-9_-]{1,200}$/.test(id)) throw Error("INVALID_PUBLIC_KEY");
  const snapshot = await getFirestore().collection(collection).doc(id).get();
  return snapshot.exists ? snapshot.data()! : null;
};
export const publicStore: PublicStore = {
  curriculum: () => read("publicCurricula", "ai-builder"),
  site: () => read("publicSiteConfig", "current"),
  publication: (key) => read("publicStudioContent", key),
  version: (key) => read("publicStudioVersions", key),
  company: (id) => read("companies", id),
  async page(collection, after, limit) {
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      (after && !/^[a-zA-Z0-9_-]{1,200}$/.test(after))
    )
      throw Error("INVALID_PUBLIC_PAGE");
    let q = allowed(collection).orderBy(FieldPath.documentId()).limit(limit);
    if (after) q = q.startAfter(after);
    return (await q.get()).docs.map((d) => ({ id: d.id, data: d.data() }));
  },
  async ids(collection) {
    // Bounded catalog inventory. Overflow fails visibly; never silently truncate a sitemap.
    const rows = (
      await allowed(collection)
        .orderBy(FieldPath.documentId())
        .select()
        .limit(10001)
        .get()
    ).docs;
    if (rows.length > 10000) throw Error("DISCOVERY_CATALOG_LIMIT");
    return rows.map((d) => d.id);
  },
};
