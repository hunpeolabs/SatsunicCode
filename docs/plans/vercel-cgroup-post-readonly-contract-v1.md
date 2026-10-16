# Vercel cgroup contract after actual read-only diagnostic

Status: PLAN ONLY. No implementation, provider call, VM, extra GET, cgroup change or production activation authorized by this document. Candidate942407/32 inputs remains frozen. CI alone owns provider operations.

## Actual evidence

Independently read CI artifact `/private/tmp/first-release-dependency-proposal/docs/evidence/vercel-firebase-dsa-release-v1/cgroup-readonly-aae87d76-06d9-49c1-a033-c6688ae439f1.json`, source94240725f762bb45f09a87f089bc9f9401fdf0b6d90922139fda6c2f8c932939. Numeric exit0, READ_ONLY_METADATA_COMPLETE; UID0/0/0; MAPPED, all observations OK. memoryAvailable=true, memoryEnabledForChildren=false, DOMAIN, directProcessesPresent=true, membershipAtVisibleRoot=true, parentAtVisibleMountRoot=true, ownerIsRoot=true, mountReadOnly=false. memory.max, memory.swap.max and memory.oom.group interfaces present. ownershipAttested remains NOT_VERIFIED. GET1/file1, STOP acknowledged, input0/publicqualificationwrites0.

Provider command63ms /0.063s. Operator phases: create2071.812ms /2.071812s; START1222.526ms /1.222526s; completionHTTP941.842ms /0.941842s; resultread891.026ms /0.891026s; STOP5077.500ms /5.077500s. Total15613.762209ms /15.613762209s includes ledger/phase orchestration beyond listed HTTP phases. None is learner execution or end-to-end Run/Submit latency. New100000microUSD hold retained; expected cumulative800000 requires CI financial readback; no final-charge conclusion.

## Source interpretation

The fixed probe independently parsed bounded membership/mount metadata, opened selected directory without following links, checked device identity and separated read outcomes from controller booleans. It did not create a group, write a controller, move a process or test delegation/OOM.

`functions/runner/memory-group.py` currently requires memory already selected in the parent subtree control. For this observation its constructor fails closed before mkdir/configuration. This is now a proven unmet prerequisite, rather than the previous conflation of missing controller versus read failure. Production source stays unchanged.

## Primary kernel contract and inference

Reference: https://cdn.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html sections Controlling Controllers, No Internal Process Constraint and Memory Interface Files, accessed2026-10-14 America/Chicago.

The kernel distinguishes controllers available at a cgroup from controllers enabled for its children. Populated non-root domain cgroups cannot enable domain controllers; the global root has an exception. memory.max and memory.oom.group are documented for non-root cgroups. Namespace-visible root paths do not establish global hierarchy root or delegated ownership.

Inference: visible-root flags together with present non-root memory interfaces are consistent with a namespace/subtree root, so treating this parent as globally exempt would be unsupported. UID0 and a read-write mount do not establish a supported delegation contract. No automatic +memory write or process evacuation follows from this result.

## Bounded next plan

1. Root obtains authoritative Vercel support/contract evidence for the exact Sandbox custom-image execution model: whether guest cgroupv2 delegation is supported; which hierarchy belongs exclusively to this sandbox; whether provider/service processes share it; how an empty delegated parent with memory enabled is provisioned; which supported mechanism runs before learner dispatch. Include lifecycle/cleanup, namespace and ancestor-boundary guarantees. Existing image ENTRYPOINT assumptions do not qualify a bootstrap contract.
2. Review supplied contract against current constructor and the populated DOMAIN observation. If a provider creates an empty delegated parent, specify its exact identity/mapping and authority. If establishing a new hierarchy or moving owned processes is required, enumerate exact owned processes, containment and cleanup witnesses, provider boundary, crash/cancellation behavior and strict no-foreign-process controls in a separate delta. Do not implement an inferred generic bootstrap.
3. Only with a supported contract, produce a concrete minimal impact plan for empty-owned-group setup/readback/cleanup; any controller changes, process movement, image change or additional paid case needs its own reviewed approval. Preserve SDK one-shot fences, full holds and exact source/profile binding. No RLIMIT, privileged-container, host-mount or browser-sandbox workaround.
4. After that scoped qualification passes, separately qualify descendant512MiB/swap0/OOM-group enforcement, supervisor survival, malicious/fork/memory pressure cases and cleanup. Then run correctness/native/recovery/business/UI and client-to-result performance tests against the exact qualified source before release.

If the provider cannot support delegated memory enforcement, record that architecture blocker and prepare explicit alternatives for human choice; do not silently relax the execution contract or change providers.

## Gates and cost

No new execution authority remains from the completed readonly case. Keep all prior holds, all-in qualification5USD, compute<=4.5USD with shared reserve>=.5USD and any additional liabilities, monthly100USD. Fresh authoritative headroom/cost readback is required before any newly approved paid case. Documentation/research can continue without a VM. Current full DSA/OOM/native/RunSubmit E2E/production status: NOT_READY. Token usage and actual billed cost: Unavailable. Memory candidates: None.
