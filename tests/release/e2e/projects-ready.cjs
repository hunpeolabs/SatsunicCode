// Proposal: fixed owned demo endpoints only. No data or Rules mutation.
const PROJECT = "demo-projects-data-v1";
async function projectsReady({ process: proc, deadline, expectedRules }, fetcher = fetch, now = Date.now) {
  const live = () => !proc.finished && now() < deadline;
  const get = async (url) => {
    if (!live()) return null;
    const remaining = Math.floor(deadline - now());
    if (remaining < 1) return null;
    const response = await fetcher(url, {
      method: "GET", redirect: "error",
      signal: AbortSignal.timeout(Math.min(1000, remaining)),
    });
    if (!response.ok || !live()) return null;
    const value = await response.json();
    return live() ? value : null;
  };
  if (typeof expectedRules !== "string" || !expectedRules.trim()) throw Error("EXPECTED_RULES_REQUIRED");
  try {
    const hub = await get("http://127.0.0.1:18085/emulators");
    if (hub?.firestore?.host !== "127.0.0.1" || hub.firestore.port !== 18084) return false;
    const response = await get(`http://127.0.0.1:18084/emulator/v1/projects/${PROJECT}:securityRules`);
    const rules = response?.rules?.files;
    return live() && Array.isArray(rules) && rules.length === 1 &&
      typeof rules[0].name === "string" && rules[0].name.split(/[\\/]/).at(-1) === "firestore.rules" &&
      rules[0].content === expectedRules &&
      (response.issues === undefined || (Array.isArray(response.issues) && response.issues.every(issue => issue && issue.severity !== "ERROR")));
  } catch { return false; }
}
module.exports = { projectsReady };
