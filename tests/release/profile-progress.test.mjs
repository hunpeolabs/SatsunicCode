import test from "node:test";
import strict from "node:assert/strict";
import {
  PROFILE_PROGRESS_FUNCTIONS,
  validateProfileProgressInventory,
  profileProgressReadback,
} from "../../scripts/release/profile-progress.mjs";

const inventory = PROFILE_PROGRESS_FUNCTIONS.map((id) => ({
  id,
  region: "us-central1",
}));
const config = {
  LEARNER_PROGRESS_ENABLED: "false",
  LEARNER_PROGRESS_ACCESS_MODE: "closed",
};
function rows(values = config) {
  return inventory.map(({ id }) => ({
    name: `projects/satsuniccode/locations/us-central1/functions/${id}`,
    state: "ACTIVE",
    serviceConfig: {
      revision: `synthetic-${id}`,
      environmentVariables: { ...values },
    },
  }));
}
test("all five frozen functions require actual revision and exact closed config", () => {
  const result = profileProgressReadback(rows(), inventory, config);
  strict.deepEqual(
    result.map((row) => row.id),
    PROFILE_PROGRESS_FUNCTIONS,
  );
  strict.ok(
    result.every(
      (row) => !row.enabled && row.configuredMode === "closed" && row.revision,
    ),
  );
});
test("public metadata is scoped and does not certify public acceptance", () => {
  const publicConfig = {
    LEARNER_PROGRESS_ENABLED: "true",
    LEARNER_PROGRESS_ACCESS_MODE: "public",
  };
  const observed = rows(publicConfig);
  observed.push({
    name: "projects/satsuniccode/locations/us-central1/functions/enrollRoadmap",
    state: "FAILED",
  });
  const result = profileProgressReadback(
    observed,
    [...inventory, { id: "enrollRoadmap", region: "us-central1" }],
    publicConfig,
  );
  strict.equal(result.length, 5);
  strict.ok(
    result.every(
      (row) =>
        !Object.hasOwn(row, "accepted") && !Object.hasOwn(row, "effectiveMode"),
    ),
  );
});
for (const [label, patch] of [
  ["missing function", (v) => v.pop()],
  ["duplicate function", (v) => v.push(v[0])],
  [
    "cross project",
    (v) => {
      v[0].name = v[0].name.replace("satsuniccode", "other");
    },
  ],
  [
    "cross region",
    (v) => {
      v[0].name = v[0].name.replace("us-central1", "europe-west1");
    },
  ],
  [
    "inactive revision",
    (v) => {
      v[0].state = "DEPLOYING";
    },
  ],
  [
    "missing revision",
    (v) => {
      delete v[0].serviceConfig.revision;
    },
  ],
  [
    "missing mode",
    (v) => {
      delete v[0].serviceConfig.environmentVariables
        .LEARNER_PROGRESS_ACCESS_MODE;
    },
  ],
  [
    "mixed mode",
    (v) => {
      v[0].serviceConfig.environmentVariables.LEARNER_PROGRESS_ACCESS_MODE =
        "public";
    },
  ],
  [
    "mixed enabled",
    (v) => {
      v[0].serviceConfig.environmentVariables.LEARNER_PROGRESS_ENABLED = "true";
    },
  ],
])
  test(`one ${label} blocks scoped readback`, () => {
    const observed = rows();
    patch(observed);
    strict.throws(
      () => profileProgressReadback(observed, inventory, config),
      /PROVIDER_CONFIG_MISMATCH/,
    );
  });
test("incomplete/unreviewed source inventory and malformed config are rejected", () => {
  for (const values of [
    inventory.slice(1),
    [...inventory, inventory[0]],
    inventory.map((v) => ({ ...v, region: "europe-west1" })),
  ])
    strict.throws(
      () => validateProfileProgressInventory(values, config),
      /INVENTORY_MISMATCH/,
    );
  for (const values of [
    {},
    { ...config, LEARNER_PROGRESS_ENABLED: "TRUE" },
    { ...config, LEARNER_PROGRESS_ACCESS_MODE: " public" },
  ])
    strict.throws(
      () => validateProfileProgressInventory(inventory, values),
      /CONFIG_REQUIRED/,
    );
});
