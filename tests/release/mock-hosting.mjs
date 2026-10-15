// Subprocess-only provider simulator. Never used by release.yml or production scripts.
import { GoogleAuth } from "google-auth-library";
import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

GoogleAuth.prototype.getAccessToken = async () => "synthetic-token";
globalThis.fetch = async (url, options) => {
  assert.match(url, /^https:\/\/firebasehosting\.googleapis\.com\//);
  await appendFile(process.env.MOCK_REQUEST_LOG, `${options.method}\n`);
  if (options.method === "POST") {
    const journal = JSON.parse(
      await readFile(
        path.join(process.env.RELEASE_EVIDENCE_DIR, "journal.json"),
        "utf8",
      ),
    );
    assert.equal(journal.recovery.status, "INTENT"); // Write-ahead recovery journal.
    return new Response(JSON.stringify({}), {
      status: process.env.MOCK_FAIL === "true" ? 503 : 200,
    });
  }
  return new Response(
    JSON.stringify({
      releases: [
        {
          type: "DEPLOY",
          version: { name: "sites/satsuniccode/versions/previous" },
        },
      ],
    }),
    { status: 200 },
  );
};
