// Reviewable, non-integrated prototype. Never writes or migrates learner data.
import assert from "node:assert/strict";
const versionKey = ({ id, revision }) => `${id}--${revision}`;
const legacyId = ({ id, revision }) => `${id.slice(0, 60)}-v${revision}`;

export async function canonicalWorkId(publication) {
  if (publication.id.length <= 60) return legacyId(publication);
  const bytes = new TextEncoder().encode(
    JSON.stringify([publication.id, publication.revision]),
  );
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return `p-${Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

// readOwn returns a verified own-work record or null for a genuine not-found.
// Transport/permission errors must propagate; do not reinterpret them as missing.
export async function resolveWorkId(publication, readOwn) {
  const canonical = await canonicalWorkId(publication);
  if (publication.id.length <= 60) return canonical;
  const expected = versionKey(publication);
  const current = await readOwn(canonical);
  if (current) {
    if (current.versionKey !== expected)
      throw new Error("WORK_VERSION_MISMATCH");
    return canonical;
  }
  const old = await readOwn(legacyId(publication));
  return old?.versionKey === expected ? legacyId(publication) : canonical;
}

const short = { id: "existing-project", revision: 4 };
const a = { id: "x".repeat(60) + "a", revision: 4 };
const b = { id: "x".repeat(60) + "b", revision: 4 };
const aId = await canonicalWorkId(a);
const bId = await canonicalWorkId(b);
assert.equal(await canonicalWorkId(short), "existing-project-v4");
assert.notEqual(aId, bId);
assert.match(aId, /^[a-zA-Z0-9-]{1,80}$/);
assert.notEqual(aId, await canonicalWorkId({ ...a, revision: 5 }));
assert.equal(await resolveWorkId(a, async () => null), aId);
assert.equal(
  await resolveWorkId(a, async (id) =>
    id === legacyId(a) ? { versionKey: versionKey(a) } : null,
  ),
  legacyId(a),
);
assert.equal(
  await resolveWorkId(b, async (id) =>
    id === legacyId(b) ? { versionKey: versionKey(a) } : null,
  ),
  bId,
);
await assert.rejects(
  resolveWorkId(a, async () => ({ versionKey: versionKey(b) })),
  /WORK_VERSION_MISMATCH/,
);
await assert.rejects(
  resolveWorkId(a, async () => {
    throw new Error("NETWORK_FAILURE");
  }),
  /NETWORK_FAILURE/,
);
console.log(
  JSON.stringify({
    status: "PASSED",
    assertions: 9,
    scope: "Identity proposal only; not integrated, no DB writes or migration",
  }),
);
