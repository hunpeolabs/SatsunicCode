import { onRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { createDiscoveryHandler, type DiscoveryShell } from "./handler";
import { publicStore } from "./store";
let shell: DiscoveryShell | undefined;
function loadShell() {
  if (!shell) {
    const candidate = JSON.parse(
      readFileSync(
        resolve(__dirname, "../../../../discovery-shell.json"),
        "utf8",
      ),
    ) as DiscoveryShell;
    if (
      typeof candidate.template !== "string" ||
      createHash("sha256").update(candidate.template).digest("hex") !==
        candidate.sha256
    )
      throw Error("DISCOVERY_SHELL_INTEGRITY");
    shell = candidate;
  }
  return shell;
}
const handle = createDiscoveryHandler(publicStore, loadShell);
export const publicDiscovery = onRequest(
  {
    region: "us-central1",
    timeoutSeconds: 15,
    memory: "512MiB",
    invoker: "public",
  },
  async (req, res) => {
    const result = await handle(req.method, req.originalUrl);
    if (result.status === 503) logger.warn("public_discovery_unavailable"); // No URL/query/user data in logs.
    res.set(result.headers).status(result.status).send(result.body);
  },
);
