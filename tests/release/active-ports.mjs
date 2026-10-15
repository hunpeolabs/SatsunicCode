// Retained provider metadata double. verifyFunctions is instrumented locally; real source/archive proof is required in CI.
import { readFileSync } from "node:fs";
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
export function activePorts() {
  const s = read("./fixtures/active-bootstrap-control-plane.json"),
    r = read("../../config/bootstrap-active-recovery.json");
  let sourceChecks = 0,
    journalChecks = 0;
  const ports = {
    verifyFunctions: async () => {
      sourceChecks++;
      return { functions: s.functions.map((f) => f.name) };
    },
    currentHosting: async () => r.previousHosting,
    ruleRelease: async (k) => ({ rulesetName: r.previousRules[k] }),
    verifyIndexes: async () => ({ indexes: 44, fieldOverrides: 5 }),
    readPriorActiveJournal: async () => {
      journalChecks++;
    },
    request: async (url, args = {}) => {
      if (args.method || args.body) throw Error("READ_ONLY");
      const u = new URL(url),
        p = u.pathname;
      if (p.endsWith("/.settings/rules.json"))
        return readFileSync(
          new URL("./fixtures/database-rules-recovery.raw", import.meta.url),
        );
      if (u.hostname === "cloudfunctions.googleapis.com")
        return p.endsWith("/functions")
          ? { functions: s.functions }
          : { operations: s.functionOperations };
      if (u.hostname === "cloudbuild.googleapis.com")
        return { builds: s.builds };
      if (u.hostname === "eventarc.googleapis.com")
        return p.endsWith("/operations")
          ? { operations: s.eventOperations }
          : { triggers: s.triggers };
      if (u.hostname === "cloudscheduler.googleapis.com")
        return { jobs: s.schedules };
      if (u.hostname === "run.googleapis.com") {
        if (p.endsWith("/operations")) return { operations: s.runOperations };
        if (p.endsWith("/services"))
          return { services: s.runNames.map((name) => ({ name })) };
        const policy = p.endsWith(":getIamPolicy"),
          name = p.slice(4).replace(/:getIamPolicy$/, "");
        const row = s.services.find((x) => x.service.name === name);
        if (!row) throw Error("UNKNOWN_SERVICE");
        return policy ? row.policy : row.service;
      }
      throw Error("UNKNOWN_GET");
    },
  };
  return {
    ports,
    s,
    r,
    get sourceChecks() {
      return sourceChecks;
    },
    get journalChecks() {
      return journalChecks;
    },
  };
}
