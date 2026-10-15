import { assert } from "./core.mjs";
export function renderReleaseNotes({
  repository,
  revision,
  payloadHash,
  runId,
  previousHosting,
}) {
  assert(
    repository === "phamhungptithcm/SatsunicCode" &&
      /^[a-f0-9]{40}$/.test(revision) &&
      /^[a-f0-9]{64}$/.test(payloadHash) &&
      /^[1-9][0-9]*$/.test(String(runId)),
    "RELEASE_NOTES_METADATA_INVALID",
  );
  assert(
    previousHosting === undefined ||
      /^sites\/satsuniccode\/versions\/[A-Za-z0-9]+$/.test(previousHosting),
    "RELEASE_NOTES_RECOVERY_INVALID",
  );
  return `## Overview\n\nVerified production release of the reviewed Feedcode application and infrastructure configuration.\n\n## Included components\n\n- Web application on Firebase Hosting and backend Cloud Functions.\n- Firestore indexes and Firestore, Storage and Realtime Database security rules.\n- Qualified Vercel execution receipt and production configuration readback.\n\n## Verification\n\nRequired quality gates, provider readback, production browser and authorization smoke, and signed postdeploy authenticated acceptance passed for this exact candidate. The bound acceptance record defines the verified scope; this note does not claim additional features or test coverage.\n\n## Operations and recovery\n\nFeature availability follows the verified production configuration. Retain the deployment and acceptance journals for operational recovery. Use the approved compatible Hosting recovery and backend roll-forward procedure.${previousHosting ? ` The recorded previous Hosting version is \`${previousHosting}\`.` : ""}\n\n## Release evidence\n\n- Commit: [\`${revision}\`](https://github.com/${repository}/commit/${revision})\n- Workflow: [production verification](https://github.com/${repository}/actions/runs/${runId})\n- Payload SHA-256: \`${payloadHash}\`\n`;
}
