# Local editorial SDK fixture: reuse existing callable exports

Source-read handoff to UI runtime owner. No application edits, emulator starts or production calls by this lane.

Selected fixture-entry reexports (bundle to CJS using the existing owned runtime Vite pattern):

```ts
export { getStudioSession, listStudioContent, getStudioContent,
  changeStudioContent, getStudioOverview } from "../../functions/src/studio";
export { getStudioCapabilities } from "../../functions/src/studio-capabilities";
export { getPublishedDsaV1 } from "../../functions/src/dsa-callables";
```

These are already Firebase onCall handlers. The local Functions package exports them directly; do not wrap them with another onCall or synthesize request.auth. Importing full functions/src/index.ts is unnecessary and pulls unrelated Genkit/runtime composition.

Runtime guards must restrict to an owned fresh demo project and explicitly allocated loopback Firestore/Auth/Functions endpoints; reject production project IDs, remote hosts and missing emulator environment. Set FUNCTIONS_EMULATOR and both emulator hosts before module loading. Generated local index initializes default firebase-admin app once with the demo project and credential.getAccessToken throwing REAL_ADC_DISABLED_IN_FIXTURE, then requires the bundled selected exports. Matching default getFirestore/project/host is essential: the real handlers use getFirestore(), not an injected custom Firestore instance. Existing tests/integration/dsa-publication-handler.test.ts demonstrates registry-backed handler transactions on a dedicated emulator, but its synthetic CallableRequest is not browser Auth acceptance.

Create two emulator email/password identities, then seed ONLY their local studioAccess grants: editor versus reviewer+publisher, tracks[dsa], active and bounded expiry. Use real browser Firebase Auth SDK sign-in to those emulator accounts, then httpsCallable through the Functions emulator. No anonymous user or manually supplied UID impersonation. getStudioCapabilities reads the editorial grant and returns management:null when no management grant exists; do not fabricate management privileges. getStudioSession must be the real export rather than the existing execution harness's deliberate always-denied staff stub.

Use an entirely fresh editorial database or fresh isolated project. Do not seed publicDsaBindings/publicStudioVersions/studioContent for initial-publication tests. Existing createPublishedDsaE2eFixture seedData already creates a public pair/aliases and is unsuitable for proving initial absent->STAGED->PROMOTED. The actual getPublishedDsaV1 export supports the full source registry and coherent transaction readback; avoid the execution fixture's single-artifact reader.

Test production-manifest admission separately from synthetic browser operations. Local end-to-end identities necessarily have different UID hashes; generate a clearly labeled test-only paired manifest and operator preflight for the emulator fixture using the same algorithms. Confine synthetic pins/dependency injection to the owned test composition/copied snapshot. Never edit v2 b363ee manifest or introduce a production fallback/env switch that accepts arbitrary actors/manifests. Test at least one JSON and one native pair; verify absent first, staged no current pointer, promotion with full ENVI metadata match, real authorization denial and exact receipt replay through SDK.

UI owns the runtime harness, source snapshot, fixtures and tests; preserve its port allocation and cleanup. This handoff establishes source reuse, not executed SDK evidence. Production Google/Auth/AppCheck remains a separate gate; emulator AppCheck relaxation is the existing local behavior, not production verification.

## SDK compatibility correction (2026-10-14)

The earlier plain credential-object suggestion was incompatible with this installed firebase-admin SDK: `firestore-internal.js:getFirestoreOptions` only accepts its service-account or application-default credential classes. UI's local runtime now constructs `applicationDefault()`, overrides token acquisition to throw, fixes project discovery to `demo-editorial-ui`, and disables compute credential discovery before initializing the app. The constructor itself creates GoogleAuth; lookup occurs in its methods. This corrects fixture initialization, not production authentication.

Firestore creates its own client, so overriding Admin credential methods alone is not a network boundary. The reviewed runtime also requires FUNCTIONS_EMULATOR=true, the exact demo project and Firestore endpoint 127.0.0.1:28713 before importing handlers; sets Auth to 127.0.0.1:28711; and starts the emulator subprocess with GOOGLE_APPLICATION_CREDENTIALS=/dev/null. Installed Firestore source routes an emulator host through an insecure local channel with the emulator owner header. These are source-level findings only; no executed network-denial or credential-file-read trace was collected by this review lane. Browser SDK results remain the runtime owner's separate evidence.

Review scope: targeted runtime and installed SDK reads, no application/runtime edits or emulator operations. Repository Intelligence Gate returned DEGRADED: both indexes stale, health checks passed; no complete structural-impact claim is made.
