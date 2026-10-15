# Feedcode Vercel START400 investigation v1

Decision: DIAGNOSIS_INCOMPLETE; no image/SDK/command/isolation change approved by this document. Current54-file source seal2bcb6a9b098c485ec1da03fdafe69625e53d86ccbbf37bb58f86227560b7077a remains frozen until CI releases it.

## Observed evidence and boundaries

CI reports actual R5 UUID1aeb44a4-beda-435f-8ae2-338e839ca4da: CREATE association passed, START HTTP400 with unrecognized provider code redacted, no input or grading, STOP acknowledged. Total15735.94325ms is operator AFTER_HOLD→cleanup, not learner or client latency. R3 capacity recovery completed with money unchanged; cumulative300000microUSD holds remain reserved, not final billed cost. Backend has made no provider or Google calls.

Actual pinned SDK3.8.0 source sends POST /v2/sandboxes/sessions/<sid>/cmd with command,args,cwd,env,sudo,attachStdin and optional timeout. The source-owned fence matches the serialized body. Detached affects SDK waiting; it is not sent as a request field. HTTP400 confirms a server rejection, not a source request-body mismatch. It does not establish which field or image prerequisite was rejected.

Local fixed metadata-only probe of CI JSON image configsha653cc23de43f8b504b487e8b169c5de878dcdb84ae95f5e77689a57e90490f21 found absolute Python and supervisor present, no /usr/bin/sudo or /bin/sudo, and no ubuntu account. The pinned Debian Python recipe contains no sudo install or ubuntu user provisioning. This is a plausible missing prerequisite, not proof of the server-side400 cause.

Official primary references checked:

- https://vercel.com/docs/sandbox/concepts/images : custom Linux root filesystems supported; Docker ENTRYPOINT/CMD are not executed; commands use runCommand.
- https://raw.githubusercontent.com/vercel/sandbox/main/README.md : default image runs ubuntu with passwordless sudo; sudo execution preserves PATH/environment and sets root HOME.
- https://raw.githubusercontent.com/vercel/sandbox/main/images/ubuntu/Dockerfile : managed Ubuntu image explicitly installs sudo, configures ubuntu sudoers and USER/workdir.
- https://vercel.com/docs/sandbox/run-commands-in-sandbox : sudo command option is supported.

These sources do not disclose the private control-plane implementation or guarantee how it chooses the user for every arbitrary custom image. They do not prove that Debian is unsupported or that adding ubuntu/sudo will resolve400.

## Safe next steps within existing approval

1. Preserve R5 source, exact case, status/category evidence, stopped-session readback, command inventory, consumed phases, closed admission flags, capacity and retained holds. Never replay this UUID/START.
2. CI/root inspect existing provider UI/history read-only, resume=false where applicable. Seek only a static classification such as missing sudo/user, executable lookup failure, unsupported request field or other provider validation. No new command, body/log export or learner input. Do not expose raw provider response text, source, IDs or credentials in new diagnostics.
3. If historical metadata cannot recover the original cause, report the limit explicitly. Provider support contact requires separate explicit sending authorization; do not silently email or spend another VM solely to repeat the same opaque error.
4. Keep arbitrary provider codes redacted. Extend the finite code/category allowlist only from verified official/provider evidence, with synthetic secret-bearing negative tests, released source lane, fresh seal and reviewer acceptance.

## Conditional minimal image delta, not yet selected or implemented

Only after cause evidence establishes missing image execution prerequisites, propose a separate human-reviewed delta before protected recipe edits:

- Retain the same digest-pinned Debian Python, Node and JDK runtimes and same supervisor/native harness bytes; add only the actual required sudo package and provider service account/home configuration.
- Pin package/version/artifact source and record build input hashes. Do not switch to a rolling managed image, widen runtime APIs or install at sandbox startup.
- Choose the provider account/UID only from verified execution requirements. Keep it distinct from learner65534 and native browser UIDs. Do not grant learner/browser users or supplemental groups sudo access. Prefer narrowly required supervisor sudo rules where compatible with provider's verified invocation; do not blindly copy managed-image NOPASSWD:ALL.
- Keep root supervisor requirement, protected0700 output, no-new-privileges for untrusted processes, memory512MiB/swap0/OOM-group, Chromium sandbox, deny-all network and one CREATE/START/input/STOP fences. Dropping sudo or permitting root learner execution is not an accepted shortcut.
- Regenerate image recipes from owned generator sources, rebuild local images and manifests through CI, then publish immutable new OCI digest. No direct generated-file edits. Derive new exact profiles/purpose/qualification records; old image qualification cannot transfer.
- Before paid qualification: local metadata and sudo policy checks, source review, valid/wrong/invalid synthetic transport cases, fresh exact package/image/source seal, live headroom covering existing0.30USD holds plus new full conservative reservation. CI alone runs the separately reviewed fresh case.
- Require real START ACK, root identity, cgroup readiness, protected failure/output read, input fence, owned grading, cleanup and money/capacity readback. No production activation from image metadata or smoke alone.

Risk: image/user/sudo changes affect a trust boundary and require explicit delta approval after concrete selection. No runtime edits or paid jobs are authorized by this investigation note. Full correctness/security/business/UI/performance and release gates remain open.
