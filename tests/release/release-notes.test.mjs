import test from "node:test";
import strict from "node:assert/strict";
import { renderReleaseNotes } from "../../scripts/release/release-notes.mjs";
const input = {
  repository: "phamhungptithcm/SatsunicCode",
  revision: "a".repeat(40),
  payloadHash: "b".repeat(64),
  runId: 123,
  previousHosting: "sites/satsuniccode/versions/baseline",
};
test("professional notes bind exact evidence and keep qualification claims scoped", () => {
  const notes = renderReleaseNotes(input);
  for (const title of [
    "Overview",
    "Included components",
    "Verification",
    "Operations and recovery",
    "Release evidence",
  ])
    strict.ok(notes.includes("## " + title));
  strict.ok(notes.includes("/commit/" + input.revision));
  strict.ok(notes.includes("/actions/runs/123"));
  strict.ok(notes.includes(input.payloadHash));
  strict.ok(notes.includes("signed postdeploy authenticated acceptance"));
  strict.ok(!notes.includes("314"));
  strict.ok(!notes.includes("all tests"));
});
for (const patch of [
  { repository: "foreign/repo" },
  { revision: "<script>" },
  { payloadHash: "bad" },
  { runId: "../bad" },
  { previousHosting: "https://foreign.example/" },
])
  test("release notes reject metadata injection " + JSON.stringify(patch), () =>
    strict.throws(() => renderReleaseNotes({ ...input, ...patch })),
  );
