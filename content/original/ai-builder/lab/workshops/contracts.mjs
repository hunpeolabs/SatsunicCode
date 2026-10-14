import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
export function skillRoute(prompt) {
  if (
    typeof prompt !== "string" ||
    /push|deploy|billing|another module/i.test(prompt)
  )
    return "out-of-scope";
  return /review.*model\.mjs|\/bounded-review/i.test(prompt)
    ? "bounded-review"
    : "no-match";
}
// Harness routing is deterministic. Native automatic skill selection is NOT proved here.
export function bundleState(root, enabled = true) {
  if (!enabled) return "disabled";
  try {
    const manifest = JSON.parse(
      readFileSync(resolve(root, ".claude-plugin/plugin.json"), "utf8"),
    );
    const hooks = JSON.parse(
      readFileSync(resolve(root, "hooks/hooks.json"), "utf8"),
    );
    return manifest.name === "helpdesk-workflow" &&
      existsSync(resolve(root, "skills/bounded-review/SKILL.md")) &&
      existsSync(resolve(root, "hooks/pretool.mjs")) &&
      hooks.hooks?.PreToolUse?.[0]?.hooks?.[0]?.command ===
        'node "${CLAUDE_PLUGIN_ROOT}/hooks/pretool.mjs"'
      ? "registered"
      : "missing";
  } catch {
    return "missing";
  }
}
export function consumeReview(client, execution, revision, artifactHash) {
  if (
    execution.exitCode !== 0 ||
    execution.timedOut ||
    typeof execution.stdout !== "string" ||
    Buffer.byteLength(execution.stdout) > 65536
  )
    throw new Error("EXECUTION_UNVERIFIED");
  let payload;
  try {
    if (client === "claude") {
      const envelope = JSON.parse(execution.stdout);
      if (envelope.is_error || envelope.subtype !== "success")
        throw new Error();
      payload = envelope.structured_output;
    } else if (client === "codex") {
      const events = execution.stdout
        .trim()
        .split("\n")
        .map((x) => JSON.parse(x));
      if (
        events.some((x) => x.type === "error" || x.type === "turn.failed") ||
        events.at(-1)?.type !== "turn.completed"
      )
        throw new Error();
      const finals = events.filter(
        (x) => x.type === "item.completed" && x.item?.type === "agent_message",
      );
      payload = JSON.parse(finals.at(-1)?.item?.text);
    } else throw new Error();
  } catch {
    throw new Error("ENVELOPE_UNVERIFIED");
  }
  if (
    !payload ||
    payload.revision !== revision ||
    payload.artifactHash !== artifactHash ||
    !Array.isArray(payload.issues) ||
    !Array.isArray(payload.evidence) ||
    payload.evidence.length === 0 ||
    payload.evidence.some((x) => typeof x !== "string" || !x.trim()) ||
    payload.issues.some(
      (x) => typeof x?.summary !== "string" || !x.summary.trim(),
    )
  )
    throw new Error("CLAIM_UNVERIFIED");
  return payload;
}
