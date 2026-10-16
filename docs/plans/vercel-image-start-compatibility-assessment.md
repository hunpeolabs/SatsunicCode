# Vercel image START compatibility assessment

Decision: CONDITIONAL PLAN ONLY. Actual START400 cause is not established. No recipe, source, build, provider, credential or financial mutation is authorized by this note. Backend owns only this new assessment. The current54-file source freeze remains intact.

## Evidence and uncertainty

Actual R5 CREATE association passed; START returned HTTP400 before input, no command was recorded, STOP was acknowledged. Readback confirms stopped/resume=false, both global slots free, both admission flags closed and300000microUSD gross holds retained. A hold is not a final charge. Evidence: `docs/evidence/first-production-release/first-json-smoke-r5-provider-detail-readback.json` and `first-json-smoke-r5-financial-readback.json`. Original error text was intentionally not retained; future bounded hints remain untrusted and do not themselves confirm the cause.

The source-pinned SDK3.8.0 command body matches the current transport fence: absolute Python command, fixed -I plus supervisor path, cwd /opt/satscode, empty env, sudo=true and attachStdin=true. Detached affects client waiting and is not a request body field. There is no current evidence that changing these fields fixes the server rejection.

The successful fixed local metadata probe of CI JSON image configsha653cc23de43f8b504b487e8b169c5de878dcdb84ae95f5e77689a57e90490f21 confirmed Python and supervisor present, /usr/bin/sudo and /bin/sudo absent, and no ubuntu account. It did not execute learner code or test provider privilege escalation. A later additional Docker Config.User inspection was denied socket access; the actual OCI user selection was not independently verified and must not be guessed.

Primary corroboration, reviewed read-only:

- https://raw.githubusercontent.com/vercel/sandbox/main/images/ubuntu/Dockerfile explicitly installs sudo, configures ubuntu sudoers and selects USER ubuntu. This is the managed-image implementation, not proof of a universal custom-image requirement.
- https://vercel.com/docs/sandbox/concepts/images supports custom Linux root filesystems, ignores Docker ENTRYPOINT/CMD, honors WORKDIR and permits scoped image references without the VCR hostname. It does not specify the private agent's user/sudo execution mechanics.

Repository observations: both generated recipes use the same digest-pinned Debian Python base. The JSON generator installs no sudo/service account; native inherits all JSON recipe commands then adds pinned Chromium. Supervisor requires Linux root before privileged preparation; learner drops groups/gid/uid to65534 with no-new-privileges. Native browser drops groups/gid/uid to65533 with no-new-privileges and retains Chromium sandbox. Files: `scripts/feedcode-vercel-image-recipe.cjs`, `scripts/feedcode-vercel-native-image-recipe.cjs`, `functions/runner/supervisor.py`, `functions/runner/native/main.py`.

## Select the smallest fix from confirmed cause

| Confirmed requirement | Smallest candidate delta | What stays unchanged |
| --- | --- | --- |
| Provider actually invokes a missing sudo executable; its execution user already exists and policy is otherwise valid | Add the exact verified sudo package and only missing runtime dependencies, plus the minimum validated sudo policy | Runtime versions/bytes where unaffected, user identity, fixed direct Python START, harness and isolation |
| Provider requires a missing named service account but does not require an additional sudo binary | Add only that confirmed account/group/home with a verified non-reserved UID/GID and required ownership | No unnecessary sudo package, no broad sudoers grant, same START and runtime assets |
| Provider requires both account and sudo | Add both narrowly, with the explicit policy below | No changes to learner/browser identities, root bootstrap, START input contract or security limits |
| Rejection identifies a request schema, path, executable format, permission, session or other cause | Do not install sudo/account merely because they are missing; prepare the specific request/path/image delta instead | Current immutable image remains a historical candidate |
| Only an untrusted hint or generic400 is available | Continue bounded diagnosis or explicitly authorized provider assistance; select no fix | No blind job retry, speculative image push or isolation fallback |

The provider's actual user name/UID, direct versus shell-wrapped sudo invocation, required executable path and error semantics must be established from concrete provider evidence or a verified execution contract. Do not copy Ubuntu26's account assumptions onto Debian blindly.

## Package and privilege requirements for a selected image delta

Keep the current three immutable roots:

- Python3.13 slim-bookworm digest a1165e272e578941b84abc79e4ab38a0305cd12803a5c4247979ac7655f4d641.
- Node22.22.2 bookworm-slim digest868499d55378719bffa87b0ed1f099591823c029b543043c09c2483468e93201.
- Temurin17.0.18_8 JDK digest e3974f13922cd530c157e71702a2ceb7bb2c77fde9bd7f75122a96740e001282.

Before implementation, resolve and review the exact Debian sudo version, architecture, signed repository/snapshot identity, package SHA256 and dependency closure. These values are currently UNRESOLVED; this note invents none. Use signed metadata over HTTPS and exact package versions; no apt upgrade, rolling base or sandbox-startup installation. Record any required existing-library byte change; a dependency upgrade is not silently covered as an unchanged-runtime claim.

The control-plane service account must be distinct from learner65534/browser65533, must not own /opt/satscode, runtime binaries or /run/feedcode, and must not place learner/browser in its group. Check collisions in the exact rebuilt image before choosing UID/GID. A service account is not a learner account.

Keep supervisor privilege escalation available only through the verified provider execution path. Prefer root-owned0440 sudoers entries for the exact existing JSON/native Python executable and exact fixed argv, without wildcard arguments, SETENV, arbitrary shell, arbitrary Python snippets or arbitrary command grants. Example policy intent is only the root-owned supervisor.py or native/main.py with -I; exact deployable syntax and compatibility must be checked with visudo and the provider's verified invocation. Never treat a sudoers whitelist as safe if the matched root program accepts arbitrary untrusted command options.

If provider implementation actually requires a broader wrapper invocation that the narrow policy cannot support, stop and present that concrete security/command delta; do not quietly grant managed-image NOPASSWD:ALL. A root-owned fixed no-argument launcher would itself change START command/identity and needs an explicit separate impact decision. Do not drop sudo or assume OCI root merely to bypass the400.

Untrusted children remain non-root with empty supplementary groups and no-new-privileges, protecting against any setuid sudo binary. Verify this for learner and browser subprocesses on the actual provider before release. Root supervisor stays outside learner cgroup, constructs the delegated learner group before input execution, and protects output/failure files. Preserve memory.max512MiB, swap.max0, oom.group1, Chromium sandbox, deny-all network, empty ports/mounts and one CREATE/START/input/STOP fences.

## Source ownership and rebuild impact

After cause selection, concrete dependency locks and explicit human delta approval:

1. Backend changes the owned generator `scripts/feedcode-vercel-image-recipe.cjs` for only the confirmed base compatibility requirements. If a native-specific distinction is required, document and approve the narrowly scoped edit to `scripts/feedcode-vercel-native-image-recipe.cjs`.
2. Regenerate JSON recipe first, then native recipe, which reads and inherits base.commands. Do not edit `.ai-agent-kit/runtime/*/recipe.json` or generated Dockerfiles directly.
3. CI reviews and freezes generator/recipe/renderer/source inputs, builds both Linux/amd64 image families, and verifies asset/runtime/sudo policy/account metadata. `scripts/release/runner-build-context.mjs` currently accepts only RUN/COPY commands: a USER/WORKDIR/ENV directive requires its own reviewed renderer-contract change. Avoid sneaking such directives into an otherwise package-only fix. Existing fixed START already supplies cwd, so a WORKDIR change is not inherently required.
4. CI publishes new immutable OCI digests only after approval and local checks. JSON base command changes propagate into native; both OCI image identities change even when supervisor/observer bytes do not. If the confirmed fix touches only one family, source that exception explicitly instead of assuming inherited recipes stay unchanged.
5. Rebuild both exact profiles with `scripts/feedcode-vercel-profile.cjs` using actual remote digests and provider readiness. Under a package/account-only change, entrypointHash, harnessHash, protocolHash, resourceProfileHash and startProtocolHash can remain equal only if their actual inputs are unchanged. imageReference/imageDigest and aggregate profileHash change. Do not force unrelated hashes to change or assert unchanged hashes without comparison.
6. New profileHash changes the qualification smoke purpose and its cost-bound binding. Use fresh source/profile/SDK/credential evidence and cost authority, new logical case UUID and full conservative hold with live headroom inclusive of the existing0.30USD obligations. Never replay old CREATE/START or transfer old qualification to the new image.
7. Qualification records, production registrations and immutable manifest references must bind the new image/profile/implementation evidence. Regenerate compiled implementation seals after the final package build. Preserve old source/image/purpose/financial/session evidence unchanged for recovery; no automatic compatibility grant or refund.

## Required evidence before release

Local preparation: verify exact package/dependency lock and binary hashes, account/group separation, root-owned assets/sudoers, visudo validation, fixed positive sudo invocation and rejected extra-command/extra-argument/learner/browser privilege attempts. Check that the supervisor still fails closed without root/delegated memory cgroup. Validate generated recipes, renderer, profile digest derivation and source-pinned SDK synthetic happy/negative/cleanup tests. Host/local evidence is not provider privilege or containment proof.

A separately reviewed fresh CI-owned provider case must demonstrate START ACK for the actual fixed root supervisor, cgroup readiness, one input fence, owned valid result, protected root-file observation and cleanup/capacity readback with financial holds intact. Then require both image families and all six language profiles, valid/wrong/invalid correctness, native browser isolation, OOM/timeout/output/negative/security/recovery, business/UI journeys, cold/warm phase timings in ms/seconds and authenticated production acceptance. The full1740-tuple/20892-invocation coverage requirement is unchanged; no batching or budget reduction is authorized here.

No new provider call is made by this assessment. Original400cause, exact package/account selection, human delta approval, rebuilt images and physical qualification remain outstanding. Current production readiness: NOT_READY.

## R6 follow-up: non-paid diagnostic path and support draft

CI subsequently reported R6 UUID1dc0acce-3dd5-46c0-8ce2-4f89aff1eb53 using the same54-file27d7ece2ddfa62fe22a3a0bbb14635a016f1adb7e811f270e0dfaf3cb5294990 source: CREATE passed, START HTTP400, causeHint UNCLASSIFIED, codeHash aea61653030f6800a185e160114067ccba8dd590f5c62d5fd952ef1ec485c882 with untrusted-hint label, no input, cleanup acknowledged. Operator total16993.744291ms is not learner/Run latency. Admission closure is reported; separate latest financial/provider readback is pending at this note's update. Expected cumulative0.40USD held must not be promoted to independently verified final cost or refunded. Earlier independently read0.30USD evidence remains an R5 snapshot.

Stop opaque paid retries. A namespaced hash of an unrecognized code is only an equality fingerprint. The SDK's private server error dictionary is not published in the inspected client contract. Do not enumerate arbitrary token strings or infer a cause from a failed finite dictionary match. Existing UI/history and command inventory did not retain the original rejection message. A later hint cannot recover discarded prior text.

Non-paid actions, in order:

1. Root/CI finish exact R6 stopped/resume=false, command inventory, phase/slot/admission and retained-hold readback. Preserve the original result and source; no command, resume, additional CREATE or financial correction.
2. Compare the fingerprint only against a bounded named code from actual official documentation or a provider-supplied code. Record its provenance. No brute-force dictionary attack and no hash of messages, tokens or other raw fields.
3. Prepare the provider assistance request below. Root assembles the minimum exact case/session/time metadata from verified readback in a private attachment. Missing fields remain explicit placeholders until verified. Do not attach credentials, Firestore documents, financial ledgers, hidden tests, source, network dumps or error bodies.
4. Obtain explicit user authorization for the reviewed recipient/channel and concrete outbound packet before sending. Existing authority for jobs/deployment or retired-provider billing email does not silently authorize Vercel support messages. This note is a draft and has not been sent.
5. Ask for the static original code and exact failed prerequisite/request validation or a read-only diagnostic method that does not create/resume/start a VM. Once the cause is established, select the smallest conditional fix above and obtain its concrete delta approval.

### Copy-ready support draft — NOT SENT

Subject: Sandbox custom OCI image: START HTTP400 before command record; request read-only diagnosis

We can create and stop a non-persistent Sandbox from our private Linux/amd64 custom OCI image, but the first SDK runCommand request returns HTTP400. The command inventory remains empty and no input or learner code is delivered. We have stopped repeat attempts pending diagnosis.

Environment: @vercel/sandbox3.8.0, region sin1,1vCPU/2048MiB,60-second timeout, deny-all network, no ports or mounts. The image is based on digest-pinned python:3.13-slim-bookworm and includes the absolute Python executable and root-owned supervisor. Local metadata inspection found no sudo executable or ubuntu account; we do not know whether either is the actual prerequisite rejected by your agent.

The SDK request uses command=/usr/local/bin/python3.13, args=[-I,/opt/satscode/supervisor.py], cwd=/opt/satscode, env={}, sudo=true, attachStdin=true, detached=true in SDK parameters. Detached is not serialized into the API command body. We use the unmodified pinned SDK request serialization with an external one-use HTTP fence.

Private correlation fields to fill from verified readback before sending:

- Team/project: [exact reviewed provider team/project IDs]
- Sandbox/session: [exact R6 name/session ID from stopped readback]
- Request/start/stop UTC times: [exact verified provider timestamps]
- Image: [exact private OCI reference/digest]
- HTTP status:400
- Returned static error code: not retained; equality fingerprint only. Hash formula: SHA256(UTF8("feedcode-provider-error-code-v1" + LF + code)); observed fingerprint aea61653030f6800a185e160114067ccba8dd590f5c62d5fd952ef1ec485c882.

Could you identify the original static error code and exact rejected prerequisite from that session without starting or resuming it? Specifically:

1. For custom OCI images, what execution user is selected when no explicit OCI USER is configured, and what user/account/home entries are required?
2. Does sudo=true invoke a sudo executable inside the custom filesystem or use a provider agent privilege mechanism? What exact invocation and policy must a narrowly configured image support?
3. Are detached stdin-attached commands supported for arbitrary custom images with the request fields above? Was a command field, cwd, permission, executable or other prerequisite rejected in this case?
4. Is there an authorized read-only diagnostic endpoint/history view exposing a sanitized static code or reason for a rejected command that never received a command ID?

We need to keep the root supervisor, non-root untrusted children, memory containment and deny-all networking. Please advise the minimum supported compatibility change rather than a security fallback. We can provide additional redacted metadata if necessary after review.

End of draft. No message or attachment has been sent and no new provider request is authorized by this text.
