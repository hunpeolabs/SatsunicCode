// Scope comes from reviewed server call sites, never from a learner request.
export const PROFILE_PROGRESS_FUNCTIONS = Object.freeze([
  "changeLearnerProfile",
  "changeLearningProgress",
  "getLearnerDashboard",
  "getLearnerProfile",
  "getLearningProgress",
]);
function reviewedConfig(config) {
  if (
    !["true", "false"].includes(config?.LEARNER_PROGRESS_ENABLED) ||
    !["closed", "pilot", "public"].includes(
      config?.LEARNER_PROGRESS_ACCESS_MODE,
    )
  )
    throw new Error("PROFILE_PROGRESS_CONFIG_REQUIRED");
  return {
    enabled: config.LEARNER_PROGRESS_ENABLED === "true",
    configuredMode: config.LEARNER_PROGRESS_ACCESS_MODE,
  };
}
export function validateProfileProgressInventory(functions, config) {
  reviewedConfig(config);
  for (const id of PROFILE_PROGRESS_FUNCTIONS) {
    const matches = functions.filter((row) => row.id === id);
    if (matches.length !== 1 || matches[0].region !== "us-central1")
      throw new Error("PROFILE_PROGRESS_INVENTORY_MISMATCH");
  }
}
export function profileProgressReadback(functions, inventory, config) {
  validateProfileProgressInventory(inventory, config);
  const configuration = reviewedConfig(config);
  return PROFILE_PROGRESS_FUNCTIONS.map((id) => {
    const name = `projects/satsuniccode/locations/us-central1/functions/${id}`;
    const matches = functions.filter((row) => row.name === name);
    const observed = matches[0],
      service = observed?.serviceConfig;
    if (
      matches.length !== 1 ||
      observed.state !== "ACTIVE" ||
      typeof service?.revision !== "string" ||
      !service.revision.trim() ||
      service.environmentVariables?.LEARNER_PROGRESS_ENABLED !==
        config.LEARNER_PROGRESS_ENABLED ||
      service.environmentVariables?.LEARNER_PROGRESS_ACCESS_MODE !==
        config.LEARNER_PROGRESS_ACCESS_MODE
    )
      throw new Error("PROFILE_PROGRESS_PROVIDER_CONFIG_MISMATCH");
    // Metadata only: no claim of admission, pilot membership or public acceptance.
    return { id, revision: service.revision, ...configuration };
  });
}
