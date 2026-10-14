// Explicit opt-in provider qualification, never discovered as a unit/emulator test.
import { createHash } from "node:crypto";
import { readFile, writeFile, open } from "node:fs/promises";
import type { Sandbox } from "modal";
import {
  boundedModalOutput,
  modalFailureCategory,
  modalSandboxName,
  openModalClient,
} from "../../functions/src/execution/modal";

const baseImage =
  "python:3.13-slim-bookworm@sha256:a1165e272e578941b84abc79e4ab38a0305cd12803a5c4247979ac7655f4d641";
const probe = `import json,os,socket,sys
def blocked(host,port):
    try:
        with socket.create_connection((host,port),timeout=1):
            return False
    except OSError:
        return True
print(json.dumps({"python":sys.version.split()[0],"region":os.getenv("MODAL_REGION"),"internetProbeConnectionFailed":blocked("1.1.1.1",443),"metadataProbeConnectionFailed":blocked("169.254.169.254",80),"credentialsPresent":[k for k in ["MODAL_TOKEN_ID","MODAL_TOKEN_SECRET","MODAL_IDENTITY_TOKEN","GOOGLE_APPLICATION_CREDENTIALS"] if os.getenv(k)]}))
`;

/** One creation only. All conservative budget remains held until actual billing reconciliation. */
export async function qualifyModalProvider(
  credentials: { tokenId: string; tokenSecret: string },
  evidencePath: string,
) {
  if (
    !evidencePath.endsWith(
      "/docs/evidence/dsa-hardening-v1-modal-qualification.json",
    )
  )
    throw Error("INVALID_EVIDENCE_TARGET");
  const evidence = JSON.parse(await readFile(evidencePath, "utf8"));
  if (
    evidence.workspace !== "hunpeo97" ||
    evidence.environment !== "main" ||
    evidence.status !== "RESERVED" ||
    evidence.reservedTotalUsageMicroUsd !== 42000000 ||
    evidence.netSpendCapMicroUsd !== 12000000 ||
    Date.now() - evidence.capsVerifiedAtMs > 7200000 ||
    evidence.capsVerifiedAtMs > Date.now() ||
    !Number.isSafeInteger(evidence.capsVerifiedAtMs)
  )
    throw Error("PROVIDER_AUTHORITY_NOT_CURRENT");
  // Process death/unknown provider outcome must never permit another creation.
  const lock = await open(`${evidencePath}.dispatch-claimed`, "wx", 0o600);
  await lock.close();
  const persist = () =>
    writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
  evidence.status = "DISPATCHING";
  evidence.startedAt = new Date().toISOString();
  // Validate policy before the first paid image/build operation.
  const sandboxName = modalSandboxName(
    createHash("sha256").update(evidence.startedAt).digest("hex"),
  );
  evidence.sandboxName = sandboxName;
  evidence.baseImage = baseImage;
  evidence.probeSha256 = createHash("sha256").update(probe).digest("hex");
  await persist();
  const client = await openModalClient(credentials, Date.now() + 120000);
  let sandbox: Sandbox | undefined;
  try {
    const app = await client.apps.fromName("satscode-dsa-qualification", {
      environment: "main",
      createIfMissing: true,
    });
    evidence.appId = app.appId;
    evidence.phase = "IMAGE_BUILD_STARTED";
    await persist();
    const image = client.images.fromRegistry(baseImage);
    await image.build(app);
    evidence.imageId = image.imageId;
    evidence.phase = "SANDBOX_CREATE_STARTED";
    await persist();
    sandbox = await client.sandboxes.create(app, image, {
      name: sandboxName,
      runtime: "gvisor",
      cpu: 1,
      cpuLimit: 1,
      memoryMiB: 512,
      memoryLimitMiB: 512,
      timeoutMs: 15000,
      idleTimeoutMs: 5000,
      command: ["python3", "-I", "-c", probe],
      blockNetwork: true,
      i6pn: false,
      includeOidcIdentityToken: false,
      experimentalEnableSnapshot: false,
      regions: ["ap-southeast"],
      verbose: false,
    });
    evidence.sandboxId = sandbox.sandboxId;
    evidence.phase = "SANDBOX_RECEIPT_RECORDED";
    await persist();
    const [output, exitCode] = await Promise.all([
      boundedModalOutput(
        sandbox.stdout,
        sandbox.stderr,
        Date.now() + 20000,
        4096,
      ),
      sandbox.wait(),
    ]);
    // Raw remote stderr/output must never be copied into evidence or logs.
    const result = JSON.parse(output.stdout);
    if (
      exitCode !== 0 ||
      output.stderr ||
      !/^3\.13\./.test(result.python) ||
      result.internetProbeConnectionFailed !== true ||
      result.metadataProbeConnectionFailed !== true ||
      !Array.isArray(result.credentialsPresent) ||
      result.credentialsPresent.length !== 0 ||
      typeof result.region !== "string" ||
      !result.region.includes("ap-southeast")
    )
      throw Error("PROVIDER_PROBE_FAILED");
    evidence.result = {
      python: result.python,
      region: result.region,
      internetProbeConnectionFailed: true,
      metadataProbeConnectionFailed: true,
      testedCredentialVariablesAbsent: true,
      exitCode,
      outputBytes: output.bytes,
    };
    evidence.status = "SMOKE_PASSED";
    evidence.phase = "REMOTE_EXIT_CONFIRMED";
  } catch (error) {
    evidence.status = "UNKNOWN_REQUIRES_RECONCILIATION";
    evidence.failureCategory = modalFailureCategory(error);
    // No retry, replacement Sandbox, fabricated verdict or budget release.
  } finally {
    if (sandbox) {
      try {
        await sandbox.terminate();
        evidence.termination = "ACKNOWLEDGED";
      } catch {
        evidence.termination = "UNKNOWN_REQUIRES_RECONCILIATION";
      }
    }
    client.close();
    evidence.finishedAt = new Date().toISOString();
    evidence.actualBilledCost = "Unavailable";
    evidence.budgetReservation = "HELD_PENDING_BILLING_RECONCILIATION";
    await persist();
  }
  return {
    status: evidence.status,
    phase: evidence.phase,
    termination: evidence.termination ?? "NO_RECEIPT",
  };
}
