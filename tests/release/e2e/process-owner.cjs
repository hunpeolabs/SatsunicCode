// Stable process-group leader: never release its PID before parent cleanup.
// The target may finish or fork descendants; this leader retains group identity.
const { spawn } = require("node:child_process");
if (!process.send || process.argv.length < 3)
  throw Error("OWNED_SUPERVISOR_IPC_REQUIRED");
const target = spawn(process.argv[2], process.argv.slice(3), {
  stdio: ["ignore", "inherit", "inherit"],
  env: process.env,
});
const notify = (value) => {
  if (process.connected) process.send(value);
};
target.once("error", () => notify({ type: "target-error" }));
target.once("exit", (code, signal) =>
  notify({ type: "target-exit", code, signal }),
);
// Parent sends signals to the whole owned group. Keep the leader alive until
// SIGKILL, so even TERM-resistant descendants cannot cause PGID reuse.
process.on("SIGTERM", () => {});
process.on("SIGINT", () => {});
process.on("message", () => {});
process.on("disconnect", () => {
  try {
    process.kill(-process.pid, "SIGKILL");
  } catch {
    process.exit(1);
  }
});

notify({ type: "owner-ready" });
