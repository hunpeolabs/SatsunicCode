# Vercel + Firebase DSA resource contract after foreign-PID evidence

Status: READ-ONLY DESIGN ASSESSMENT, no implementation/VM/dependency/credential/provider action or approval request. Preserve Firebase hosting/backend, Vercel Sandbox selection, current limits, immutable source/proofs/financial holds and closed public capabilities. Root owns actual-result/financial audit. No external contact is sent by this assessment.

## Decision

Current self-only bootstrap is blocked by an observed guard, not by a guessed missing kernel controller. No ready executable delta preserving aggregate512MiB and trustworthy OOM receipts follows from the reviewed public API alone. The strongest compatible direction is a genuinely delegated, pre-enabled learner resource subtree or a provider-supported container runtime that establishes one without moving unknown processes. That direction remains conditional on a concrete supported topology/lifecycle; a vendor reply is one evidence source, not a universal policy prerequisite. Whole-VM memory is a different product contract and does not preserve512MiB.

## Fresh actual evidence and exact boundary

Independently read local CI artifact /private/tmp/first-release-dependency-proposal/docs/evidence/vercel-firebase-dsa-release-v1/cgroup-preflight-readonly-5883ee27-4670-41a6-9ee9-e32ec07e9e30.json. Sourcea93f534ab6d7ec2b3e82a234cf778f9bc80d1f6aef77cfa8ff0859015c5511a1. All40 guards PASS except DIRECT_PID_SINGLETON REJECTED. ownPidListed=true, foreignPidPresent=true, zero=false, MANY; no children; DOMAIN; memory available=true, enabled=false; stable root-owned/RW mapped parent and own identity; baseline empty/unchanged. numeric memory.max, MAX swap class; no actual value exported. This observation concerns this VM and does not retroactively prove bbee37bd's exact cause. Foreign means not this owned probe; identity/role/authority to move is UNKNOWN, not proof malicious or provider-owned by name.

Owned diagnostic1.552056ms/.001552056s; provider84ms/.084s; operator19358.941667ms/19.358941667s, GET1/file1/STOP ACK. No learner/mutation; not RunSubmit latency. Do not reopen stopped cases or consume their approvals again. Root/CI readback, not this document, establishes final aggregate held exposure/current revision.

## Current source contract

- Approved migration plan docs/plans/feedcode-vercel-firebase-dsa-release-v1.md line79 explicitly separates VM2GB/vCPU from learner512MiB and requires semantics review if equivalent enforcement fails.
- functions/runner/memory-group.py requires memory already enabled at the selected parent; creates learner cgroup with memory.max536870912, memory.swap.max0, memory.oom.group1; checks oom_kill increase in memory.events. It never enables parent controllers or moves other processes.
- supervisor.py enters that learner group before privilege drop/exec; keeps root supervisor outside; RLIMIT_CPU2 and RLIMIT_NPROC32 plus file/output/wall limits, no_new_privs, learner UID isolation and cleanup. CPU RLIMIT is per process; NPROC is per real UID, not a provider aggregate quota. These existing controls must be preserved precisely, not relabelled as aggregate CPU/PID enforcement without new evidence. childCpuMs reporting does not itself enforce an aggregate deadline.
- run_child classifies MEMORY_LIMIT only from witnessed memory-group OOM counter, not arbitrary SIGKILL/137 or provider session failure. Native observer/supervisor survival and trusted result publication are part of the qualification boundary.
- Pinned SDK3.8 sandbox.d.ts resources exposes vcpus only and documents2048MB/vCPU. Actual candidate requests1vCPU and verifies2048 receipt. No reviewed create option delegates a cgroup, sets learner512MiB, supplies pids.max or attests per-learner OOM.

## Primary published provider and kernel evidence

Reviewed2026-10-14 America/Chicago; public API docs may evolve independently of pinnedSDK.

1. https://vercel.com/docs/sandbox/sdk-reference — resources.vcpus determines RAM at2048MB/vCPU; memory accessor reports allocation. Session CPU usage is available after STOP for billing, not a learner CPU enforcement receipt. Reviewed page contains no cgroup/PID-limit/OOM API contract. This is bounded absence in inspected docs/source, not proof no private/special offering exists. Fractional .25vCPU or an unexposed memory option is NOT assumed supported.
2. https://vercel.com/docs/sandbox/concepts/images — custom images supply filesystem/toolchain; ENTRYPOINT/CMD are not executed. A Dockerfile startup script is not established pre-command delegation/bootstrap.
3. https://vercel.com/sandbox FAQ — each sandbox has a Firecracker guest kernel; Docker/FUSE and elevated privileges inside the VM are described as supported. This is useful evidence for investigating an isolated nested-runtime route; it does not attest this custom-image command's cgroup delegation, controller setup, daemon location, ownership or OOM receipts.
4. https://vercel.com/docs/sandbox/concepts/firewall — explicit deny-all denies outbound traffic including DNS. That preserves the outer egress policy, but does not itself prove learner-to-local-agent/browser/loopback isolation or trusted internal result separation.
5. https://cdn.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html — non-root populated domain cannot enable domain controllers; child interfaces depend on parent enablement. Cgroup namespace remapping does not move existing processes or create a private resource tree. Self-only migration cannot empty a parent that still contains others. Root/RW is not an exclusive ownership witness.
6. https://docs.docker.com/engine/containers/resource_constraints/ — Docker hard memory/CPU limits depend on kernel support. Equal memory and memory-swap caps prevent swap; memory-swap0 is ignored, so it is not the same setting as cgroup memory.swap.max0. Runtime flags alone do not prove actual backend enforcement/topology.

## Option comparison against unchanged acceptance

| Option | Preserves learner512MiB aggregate? | What it can retain | Specific missing evidence / decision |
| --- | --- | --- | --- |
| Provider-supported delegated empty subgroup/pre-enabled bootstrap | Yes, if actually available and qualified | Existing memory/OOM proof semantics, outer denyall, supervisor survival and current UID/CPU/PID controls | No reviewed API supplies it; exact parent identity, exclusive ownership, lifecycle, enabled memory and access boundary required. Do not move foreign PIDs to manufacture it. |
| Supported nested OCI/Docker inside the owned Vercel VM | Potentially, through a real constrained learner cgroup | Kernel aggregate limits and an observer outside learner group; outer denyall plus inner no-network | Product supports Docker broadly; exact guest daemon/cgroup driver/delegated parent for this image UNKNOWN. Docker still needs usable cgroups, so not a bypass. No dependency/image change or trial now. |
| Current self-only bootstrap with guard loosened | No supported safe path | Nothing justifies altering foreign processes | Actual foreign PID blocks its precondition. Accepting MANY, moving PID1/agent by name or reparenting unknown services is outside approval. |
| Whole-VM RAM as learner cap | No | Cross-sandbox VM isolation, outer denyall, provider wall timeout/billing usage | Current allocation2048MB includes services/supervisor/browser. No documented independent512MiB knob. VM OOM may kill verifier/agent and lose result; no reviewed cause-specific provider OOM receipt. Needs explicit product/security/resource semantics redesign, not a compatibility delta. |
| RSS polling, RLIMIT_AS, Java heap/Node heap flags, timeout-only | No | Supplemental telemetry/runtime-specific controls | Not aggregate descendant memory enforcement/precise OOM evidence; not accepted substitutes. |

## Compatible delegated-subgroup direction — bounded prerequisites

Evidence must identify an exclusive resource parent for ONE job, with memory enabled for the learner child and a protected observer outside it. It must show where command shim/daemon/provider services live and that setting learner limits neither moves them nor alters their resource limits. A verifiable provider API/bootstrap contract, shipped runtime implementation/source or already-authorized exact topology evidence could support this; attestation is not demanded for its own sake.

Then a separately reviewed minimal delta could change only parent discovery/injection (trusted fixed path/FD binding, never learner-supplied) and owned learner setup/cleanup. Preserve memory536870912/swap0/oom.group1, protect child movement before exec and descriptor closure, record initial/final OOM counters with nonce/source/profile identity, retain PID/CPU/UID/network/file/output restrictions. If resource limits change meaning, stop for product/security review instead of silently broadening scope.

Qualification would first test empty setup/readback/witness/cleanup, then descendant allocation/fork pressure, exact OOM attribution, observer/agent survival, forged137/non-OOM SIGKILL, CPU/fork floods, denyall/metadata/localservice reachability, cancellation/crash/recovery and cleanup. Run Python/Java/JS/TS/native with current hidden-fixture/protocol boundaries. Source/artifact/provider receipts and actual client-to-result timings remain required before production. No new paid case is proposed until the parent contract exists.

## Nested-runtime route — evidence-supported research candidate, not executable delta

Vercel's Docker support makes this a plausible engineering alternative, not a proven fix. Before writing an implementation plan, determine from official supported configuration/source whether a root-owned runtime can obtain an enabled empty cgroup parent in this custom-image model WITHOUT touching unknown processes/ancestor limits or exposing a host/socket to learner. Require exact immutable runtime/image pins and controller driver ownership. Adding Docker inside the same populated parent with no delegation would reproduce the original blocker.

If that contract exists, an outer fixed supervisor could own one pinned no-network learner container with hard memory536870912, verified swap0, PID/CPU settings matching the approved meanings, no privileged learner/no Docker socket, no inherited root FDs, minimal mounts/capabilities and protected result plumbing. CPU quota controls rate, not total CPU seconds; pids.max counts tasks rather than UID processes. Neither may silently replace the present CPU/NPROC semantics. Container .State.OOMKilled or exit137 alone must be bound to the exact attempt and corroborated with trusted runtime/kernel enforcement; group-wide OOM and observer survival still need proof. Hidden grader data must stay outside learner-readable mounts. Native Chromium sandbox must remain enabled.

Image/runtime/dependency additions, start/input fences, daemon cleanup, root-versus-learner trust, cost/start latency and recovery would be material scope requiring a concrete reviewed delta. No Docker install, daemon launch, pull, build, new dependency or cloud call is authorized or performed here. Present evidence is insufficient to specify safe exact cgroup setup for this route, so no executable/paid delta is emitted.

## Whole-VM contract redesign gaps

Changing the limit to VM allocation would affect problem fairness and displayed resource semantics, qualification profiles, native/browser overhead accounting, verdict taxonomy, recovery, bank fixtures and possibly admission/cost. A2GB allocation does not leave a deterministic2GB or512MiB to learner; subtracting sampled service RSS cannot create a hard cap. VM loss cannot safely mean learner MEMORY_LIMIT: provider stop, infrastructure fault, timeout, OOM or user SIGKILL may look alike. Need a durable external, cause-specific trusted receipt before a result can be graded or a reservation resolved.

An approved redesign could keep Firebase and Vercel but would need a new explicit memory policy, accountable observer placement, CPU/PID definitions, OOM/infra distinction and security qualification. It would intentionally change acceptance, so it is not offered as preserving current512MiB. No approval is requested now.

## Present next step

Root can evaluate exact supported cgroup/bootstrap or nested-runtime contract evidence already available, or decide whether to pursue resource semantics redesign. Do not spend on another generic probe, infer foreign ownership, relax the singleton guard or mark current infrastructure globally incapable. Public Run/Submit remains closed. No new VM/GET/credential/external message/dependency/source edits. Only this assessment document changed. Production NOT_READY; full DSA/OOM/native/recovery/UI/E2E NOT_VERIFIED. Memory candidates None; token usage and actual billed cost Unavailable.

## Final bounded decision — no equivalent probes

Supported in the reviewed published contract: isolated Vercel guest VM/custom filesystem, pinned SDK command/file/STOP interfaces, RAM allocation tied to vCPU, deny-all egress; general Docker execution is advertised. UNKNOWN: a usable exclusive pre-enabled learner cgroup/container parent for this custom-image execution, and durable exact-attempt OOM cause evidence with supervisor survival. Observed current topology has foreign processes; the approved self-only bootstrap cannot satisfy its own precondition.

Current Help is AI-only and no human engineering support case is established. A further message is not evidence that engineers will inspect private infrastructure logs or provide a new resource contract. Do not upgrade the plan, promise a reply, reopen stopped VMs, repeat equivalent probes or spend because budget remains. Generic advice to run Docker/sudo, use ENTRYPOINT or increase VM memory does not resolve these exact unknowns.

The minimal provider question is:

> For custom-image Sandbox execution, is there a supported API or runtime configuration that provides an exclusive learner cgroupv2 subtree with memory enabled, leaves the command service and trusted supervisor outside it, enforces aggregate536870912-byte memory with no swap, and preserves trustworthy per-attempt OOM evidence, without moving service/unknown processes? If yes, please identify the exact supported configuration/version and lifecycle guarantees; if no, please confirm that limitation.

This asks for a public/supported capability, not private logs. Existing draft is copy-ready only; no delivery or human escalation is claimed. If only AI guidance is available and it supplies no verifiable configuration/source, the capability remains UNKNOWN rather than inferred supported.

Realistic decision path:

1. Continue independent CI/local correctness/recovery/UI repairs already in scope; keep Run/Submit closed. They cannot certify this missing runtime contract.
2. Reassess this blocker only when concrete supported configuration/source or a real authenticated technical response supplies new evidence. No more paid observation of the same populated topology is proposed.
3. If no such evidence is available, full first release under the current512MiB/OOM contract stays BLOCKED. Root can present the actual business choices: keep that feature unreleased, explicitly redesign resource/verdict semantics, or separately scope an execution backend whose required contract is evidenced. None is silently selected or authorized here; Firebase/Vercel choice and production controls remain unchanged.

A positive answer would enable a concrete impact plan and qualification, not automatically production readiness. A negative/no actionable answer does not authorize weaker limits. No new approval request is made by this assessment.
