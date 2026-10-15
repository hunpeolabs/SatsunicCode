// Reviewed per-function admission. Caller input cannot expand these lists.
const STUDIO_FUNCTIONS = Object.freeze([
  "changeStudioContent",
  "getStudioCapabilities",
  "getStudioContent",
]);
const PROFILE_FUNCTIONS = Object.freeze([
  "changeLearnerProfile",
  "changeLearningProgress",
  "getLearnerDashboard",
  "getLearnerProfile",
  "getLearningProgress",
]);
const SCOPED_ACTIVATION = Object.freeze({
  schemaVersion: 1,
  studioFunctions: STUDIO_FUNCTIONS,
  profileFunctions: PROFILE_FUNCTIONS,
  editorialManifestSha256:
    "b363ee40649dfbe99eec1fc1b924cc3348e9eb846bc367ccc69faca9d04549de",
  editorialPreflightSha256:
    "57d036e4c73c00aebd8f361c096ff9ca7cadf46bc01c70253b5e2dba4dcc9779",
});
function validateScopedActivation(value) {
  // Compare fields individually so nested arrays and extra keys are checked.
  if (
    !value ||
    Object.keys(value).sort().join() !==
      Object.keys(SCOPED_ACTIVATION).sort().join() ||
    Object.entries(SCOPED_ACTIVATION).some(
      ([key, expected]) =>
        JSON.stringify(value[key]) !== JSON.stringify(expected),
    )
  )
    throw Error("UNREVIEWED_FUNCTION_ACTIVATION_SCOPE");
  return value;
}
function functionEnvironment(id, env) {
  if (
    !/^[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(id) ||
    !env ||
    typeof env !== "object" ||
    Array.isArray(env)
  )
    throw Error("INVALID_FUNCTION_ENVIRONMENT");
  const result = { ...env };
  if (Object.hasOwn(env, "STUDIO_ENABLED") && !STUDIO_FUNCTIONS.includes(id))
    result.STUDIO_ENABLED = "false";
  if (!PROFILE_FUNCTIONS.includes(id)) {
    if (Object.hasOwn(env, "LEARNER_PROGRESS_ENABLED"))
      result.LEARNER_PROGRESS_ENABLED = "false";
    if (Object.hasOwn(env, "LEARNER_PROGRESS_ACCESS_MODE"))
      result.LEARNER_PROGRESS_ACCESS_MODE = "closed";
  }
  return result;
}
module.exports = {
  STUDIO_FUNCTIONS,
  PROFILE_FUNCTIONS,
  SCOPED_ACTIVATION,
  validateScopedActivation,
  functionEnvironment,
};
