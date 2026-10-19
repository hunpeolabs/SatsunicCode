import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import { acquireSuccessorBaseline } from "../../scripts/release/successor-provider.mjs";
const zip = execFileSync("python3", [
  "-c",
  'import io,zipfile,sys; b=io.BytesIO(); z=zipfile.ZipFile(b,"w"); z.writestr("index.js","fixture"); z.close(); sys.stdout.buffer.write(b.getvalue())',
]);
async function fixture(t) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "successor-baseline-"));
  t.after(() => fs.rm(tmp, { recursive: true, force: true }));
  const gen2 = {
    name: "projects/satsuniccode/locations/us-central1/functions/publicDiscovery",
    environment: "GEN_2",
    state: "ACTIVE",
    buildConfig: {
      runtime: "nodejs22",
      sourceProvenance: {
        resolvedStorageSource: {
          bucket: "source-bucket",
          object: "source.zip",
          generation: "12",
        },
      },
    },
    serviceConfig: {
      revision: "rev1",
      service:
        "projects/satsuniccode/locations/us-central1/services/publicdiscovery",
      serviceAccountEmail: "fixed-sa",
    },
  };
  const gen1 = {
    name: "projects/satsuniccode/locations/us-central1/functions/observeGrowthRegistration",
    status: "ACTIVE",
    versionId: "7",
    runtime: "nodejs22",
    entryPoint: "observeGrowthRegistration",
    eventTrigger: {
      eventType: "providers/firebase.auth/eventTypes/user.create",
      resource: "projects/satsuniccode",
    },
  };
  const calls = [];
  let listCount = 0;
  const state = { gen2, gen1, partial: false, drift: false, clock: () => 1000 };
  const request = async (url, options = {}) => {
    calls.push({ url, options });
    if (url.includes("/functions?pageSize")) {
      listCount++;
      if (state.partial) return { unreachable: ["us-central1"] };
      if (state.drift && listCount > 2)
        state.gen2.serviceConfig.revision = "changed";
      return {
        functions: url.includes("/v2/")
          ? [state.gen2, { name: state.gen1.name, environment: "GEN_1" }]
          : [state.gen1],
      };
    }
    if (url.includes(":getIamPolicy"))
      return {
        bindings: [{ role: "roles/run.invoker", members: ["allUsers"] }],
        etag: "a",
      };
    if (url.includes(":generateDownloadUrl")) {
      assert.deepEqual(options, { method: "POST", body: { versionId: "7" } });
      return {
        downloadUrl:
          "https://storage.googleapis.com/fixture?signature=not-real",
      };
    }
    if (url.startsWith("https://storage.googleapis.com/storage/v1/")) {
      assert.equal(options.binary, true);
      assert(url.endsWith("&generation=12"));
      return zip;
    }
    throw Error("UNEXPECTED_PROVIDER_FIXTURE_ROUTE");
  };
  return {
    state,
    calls,
    directory: path.join(tmp, "baseline"),
    ports: { request, download: async () => zip, clock: () => state.clock() },
  };
}
test("baseline reads exact Gen1 version and Gen2 storage generation, retaining per-archive rollback bytes", async (t) => {
  const f = await fixture(t),
    r = await acquireSuccessorBaseline(f.directory, f.ports);
  assert.equal(r.status, "BASELINE_CAPTURED_NOT_RELEASE_AUTHORITY");
  assert.equal(r.functions.length, 2);
  assert.deepEqual(r.versions.map((v) => v.platform).sort(), [
    "gcfv1",
    "gcfv2",
  ]);
  for (const v of r.versions) {
    assert.equal(sha256(canonical(v.source)), v.sourceKey);
    assert.deepEqual(
      await fs.readFile(path.join(f.directory, `${v.sourceKey}.zip`)),
      zip,
    );
  }
  assert(
    f.calls.every(
      (c) =>
        !c.options.method ||
        (c.options.method === "POST" && c.url.endsWith(":generateDownloadUrl")),
    ),
  );
});
test("incomplete regional listing fails before allocating baseline directory", async (t) => {
  const f = await fixture(t);
  f.state.partial = true;
  await assert.rejects(
    acquireSuccessorBaseline(f.directory, f.ports),
    /BASELINE_INCOMPLETE/,
  );
  await assert.rejects(fs.stat(f.directory), { code: "ENOENT" });
});
test("missing source generation and foreign Function names are denied", async (t) => {
  const f = await fixture(t);
  delete f.state.gen2.buildConfig.sourceProvenance.resolvedStorageSource
    .generation;
  await assert.rejects(
    acquireSuccessorBaseline(f.directory, f.ports),
    /NOT_PINNED/,
  );
  const g = await fixture(t);
  g.state.gen1.name =
    "projects/foreign/locations/us-central1/functions/handler";
  await assert.rejects(
    acquireSuccessorBaseline(g.directory, g.ports),
    /NAME_INVALID/,
  );
});
test("source/config/version drift during acquisition rejects the snapshot", async (t) => {
  const f = await fixture(t);
  f.state.drift = true;
  await assert.rejects(
    acquireSuccessorBaseline(f.directory, f.ports),
    /CHANGED_DURING_READ/,
  );
});
test("expired acquisition window cannot be relabelled fresh", async (t) => {
  const f = await fixture(t);
  let calls = 0;
  f.state.clock = () => (++calls === 1 ? 1000 : 400000);
  await assert.rejects(
    acquireSuccessorBaseline(f.directory, f.ports),
    /CAPTURE_TOO_OLD/,
  );
});

test("IAM changes during archive acquisition reject an otherwise stable Function inventory", async (t) => {
  const f = await fixture(t),
    original = f.ports.request,
    seen = new Map();
  f.ports.request = async (url, options) => {
    const result = await original(url, options);
    if (url.includes(":getIamPolicy")) {
      const count = (seen.get(url) ?? 0) + 1;
      seen.set(url, count);
      if (count > 1)
        return {
          bindings: [
            { role: "roles/run.invoker", members: ["allAuthenticatedUsers"] },
          ],
          etag: "changed",
        };
    }
    return result;
  };
  await assert.rejects(
    acquireSuccessorBaseline(f.directory, f.ports),
    /BASELINE_IAM_CHANGED_DURING_READ/,
  );
  assert([...seen.values()].some((count) => count === 2));
});

async function eventFilterFixture(t, change) {
  const f = await fixture(t);
  f.state.gen2.eventTrigger = {
    eventType: "google.cloud.firestore.document.v1.created",
    eventFilters: [
      { attribute: "database", value: "(default)" },
      {
        attribute: "document",
        value: "jobs/{jobId}",
        operator: "match-path-pattern",
      },
      { attribute: "namespace", value: "(default)" },
    ],
  };
  const original = f.ports.request;
  let reads = 0;
  f.ports.request = async (url, options) => {
    const response = await original(url, options);
    if (!url.includes("/v2/") || !url.includes("/functions?pageSize"))
      return response;
    const result = structuredClone(response);
    if (++reads > 1) change(result.functions[0].eventTrigger.eventFilters);
    return result;
  };
  return f;
}
test("baseline accepts provider reorder of identical complete Eventarc filters", async (t) => {
  const f = await eventFilterFixture(t, (filters) => filters.reverse());
  const original = structuredClone(f.state.gen2);
  const result = await acquireSuccessorBaseline(f.directory, f.ports);
  assert.equal(result.functions.length, 2);
  assert.deepEqual(f.state.gen2, original);
});
for (const [label, change] of [
  [
    "attribute",
    (filters) => {
      filters[0].attribute = "other";
    },
  ],
  [
    "value",
    (filters) => {
      filters[0].value = "other";
    },
  ],
  [
    "operator",
    (filters) => {
      delete filters[1].operator;
    },
  ],
  ["addition", (filters) => filters.push({ attribute: "extra", value: "x" })],
  ["removal", (filters) => filters.pop()],
  ["duplicate", (filters) => filters.push(structuredClone(filters[0]))],
  [
    "unknown field",
    (filters) => {
      filters[0].futurePolicy = "changed";
    },
  ],
]) {
  test(`baseline rejects real Eventarc filter ${label} drift`, async (t) => {
    const f = await eventFilterFixture(t, (filters) => {
      change(filters);
      filters.reverse();
    });
    await assert.rejects(
      acquireSuccessorBaseline(f.directory, f.ports),
      /CHANGED_DURING_READ/,
    );
  });
}
