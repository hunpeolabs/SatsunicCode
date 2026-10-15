// Original Claude PreToolUse adapter. Parse data; never execute input commands.
import { fileURLToPath } from "node:url";
export function decide(payload) {
  if (
    !payload ||
    payload.tool_name !== "Bash" ||
    typeof payload.tool_input?.command !== "string"
  )
    throw new Error("INVALID_EVENT");
  const command = payload.tool_input.command;
  const allowed = command === "printf lab-ok" || command === "node --version";
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: allowed ? "allow" : "deny",
      permissionDecisionReason: allowed
        ? "Known harmless lab command."
        : "Outside the lab command allowlist.",
    },
  };
}
export async function runStdin() {
  let input = "";
  try {
    for await (const part of process.stdin) {
      input += part;
      if (Buffer.byteLength(input) > 8192) throw new Error("INPUT_TOO_LARGE");
    }
    process.stdout.write(JSON.stringify(decide(JSON.parse(input))) + "\n");
  } catch {
    process.stderr.write(
      "Hook input could not be checked; no pass recorded.\n",
    );
    process.exitCode = 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await runStdin();
