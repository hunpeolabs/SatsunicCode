"use strict";
// Injected only into the private driver copy. Canonical runtime is untouched.
const fs = require("node:fs"),
  path = require("node:path");
const { attachDescendants } = require("./descendants.cjs");
function wrapRuntime(base, packetOutput, attach = attachDescendants) {
  let attached = false;
  return {
    ...base,
    launch(command, args, options) {
      if (path.basename(options?.log || "") !== "emulator.log")
        return base.launch(command, args, options);
      if (attached) throw Error("DUPLICATE_EMULATOR_DIAGNOSTIC");
      const project = args.indexOf("--project");
      if (
        !args.includes("emulators:start") ||
        project < 0 ||
        args[project + 1] !== "demo-satsuniccode" ||
        args.some((a) => a.includes("--inspect-functions")) ||
        options.env?.FUNCTIONS_DISCOVERY_TIMEOUT ||
        options.env?.DEBUG ||
        options.env?.NODE_OPTIONS
      )
        throw Error("UNREVIEWED_EMULATOR_MODE");
      base.assertAllocation(path.dirname(options.log), "lane");
      const debugLog = path.join(
        path.dirname(options.log),
        "diagnostic-firebase.log",
      );
      if (fs.existsSync(debugLog)) throw Error("DIAGNOSTIC_LOG_ALREADY_EXISTS");
      attached = true;
      const owner = base.launch(command, args, {
        ...options,
        env: { ...options.env, FIREBASE_DEBUG_PATH: debugLog },
      });
      let diagnostic,
        setupFailed = false,
        stopping;
      try {
        diagnostic = attach({
          owner,
          log: debugLog,
          output: path.join(packetOutput, "emulator.descendants.json"),
        });
      } catch {
        setupFailed = true;
      }
      const stop = () => {
        if (stopping) return stopping;
        stopping = (async () => {
          let failed = setupFailed;
          try {
            await diagnostic?.stop();
          } catch {
            failed = true;
          } finally {
            await owner.stop();
          }
          if (failed) throw Error("DESCENDANT_DIAGNOSTIC_INCOMPLETE");
        })();
        return stopping;
      };
      return {
        pid: owner.pid,
        done: owner.done,
        wait: () => owner.wait(),
        stop,
        get finished() {
          return owner.finished;
        },
      };
    },
  };
}
function fromRepository(repo, output) {
  if (
    typeof repo !== "string" ||
    !path.isAbsolute(repo) ||
    typeof output !== "string" ||
    !path.isAbsolute(output) ||
    !fs.statSync(output).isDirectory()
  )
    throw Error("PRIVATE_DIAGNOSTIC_PATH_REQUIRED");
  return wrapRuntime(
    require(path.join(repo, "tests/release/e2e/runtime.cjs")),
    output,
  );
}
module.exports = { wrapRuntime, fromRepository };
