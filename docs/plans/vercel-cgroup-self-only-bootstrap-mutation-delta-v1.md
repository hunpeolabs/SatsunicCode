# Vercel self-only empty-group bootstrap mutation delta v1

Status: PLAN ONLY. Requires specific human approval before implementation or one fresh paid VM. Root is plan/release authority; backend owns local probe/schema/tests; CI is sole provider/budget writer. Existing942407/32 source and all stopped cases remain immutable; no new GET/EXEC/resume authority. This plan changes qualification behavior only, never production memory-group.py, root supervisor, image, SDK, native browser, public execution or deployment.

## Outcome and acceptance boundary

Test whether the fixed owned diagnostic can create an empty512MiB/swap0/OOM-group learner sibling after moving ONLY itself into an owned supervisor child and enabling memory at its SAME current cgroup. The controller need not be pre-enabled by the provider. Passing proves setup/readback/cleanup for this exact candidate and VM only; it does not establish OOM containment, malicious-code isolation, stable production delegation, browser behavior or Run/Submit latency.

Reference assessment: vercel-cgroup-self-only-bootstrap-feasibility-v1.md (2b95e4537467913d03a383ea9af9bec47c1cad8a4bf8c5e81e4b9b13bc857389). Linux primary semantics: https://cdn.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html . Vercel describes an isolated guest VM/kernel at https://vercel.com/docs/sandbox . These support a bounded disposable-guest test, not an exclusive cgroup ownership claim.

Actual readonly aae87: memory available/disabled, populated DOMAIN, root/RW, mapped visible root, memory interfaces; no PID set/children/write proof. ROOT/RW alone never bypass guards. No categorical vendor-response prerequisite is imposed. A specific failed guard may require a different plan or provider clarification.

## Exact file/module impact after approval

- Add dedicated fixed Python source functions/runner/qualification-cgroup-self-bootstrap-probe.py. Do not overwrite prior probes; no shell, subprocess, network, learner or dynamic downloaded code.
- Update operator-only functions/src/execution/vercel-bootstrap-qualification-entry.ts with a new explicit SELF_ONLY_EMPTY_GROUP_BOOTSTRAP mode/profile/purpose/result schema and captured fixed command bytes. Keep old cases denied; bind fresh approval once.
- Update scripts/feedcode-vercel-bootstrap-qualification.cjs receipt/plan/mode/result naming checks; keep safe default and derive without credentials/network, exact source inventory, original Command.wait GET1/file1, existing financial and STOP fences.
- Add exact raw declaration in bootstrap-raw.d.ts; focused Python fixture file and actual pinned SDK synthetic tests. Existing production exports/runtime are unchanged.
- Generate a new source seal, scoped review, immutable human receipt and backend handoff. Preserve historical source snapshots, guards, paid holds and reports. No dependencies or CI/release config changes.

## Immutable provider/financial envelope

One fresh UUID, one CREATE, one fixed START; same image digest7e98e6cae604d043340c83bf13fa3a5f400e458a44952b7341fe110e03a0e402, pinned SDK3.8/source3aa1a0444f3ede9f052b88a807795ca2f8571974308b79c103e382ea5e5cdaa0, sin1,1CPU/2048MiB,deny-all,sudo=false,env{},no stdin/learner/logs/extra EXEC. Fresh exact profile/purpose/receipt and source hashes. Sole CI operator-command lane from CREATE to STOP; no parallel command, job or live user workload in this VM. A backend advisory lock alone does not lock provider guest management; retain that residual risk explicitly.

Original captured Command.wait once (actualGET<=1, wait=true), per-request<=5000ms, shared read<=15000ms, root result<=4096ASCII/read1, work<=45000ms/provider<=60000ms. Local fixed probe monotonic deadline<=2000ms, checked before every bounded read/mutation and before advancing cleanup; no sleeps/poll loops/retries. Timeout or blocking syscall is ultimately bounded by captured HTTP deadline and wholeVM STOP; Python deadline cannot interrupt an uninterruptible kernel operation. Timed-out wait grants no second GET/file/EXEC.

Prior holds>=800000microUSD must be verified from fresh CI ledger; one new hold<=100000 makes>=900000 retained, not final charges. All-in testing5USD includes other shared exposure; compute<=4.5USD leaves>=.5USD shared reserve (or lower if actual liabilities require). Monthly combined100USD unchanged. Fresh source/cost/coverage/revision/headroom before one-case guard/reserve. Preserve STOP ACK/capacity-only release; no money release/settlement from successful probe. Missing actual .80 baseline or headroom blocks paid admission.

## Mutation allowlist — everything else forbidden

All cgroup operations are relative to a verified SAME current-parent directory FD or witnessed owned child FDs. Never follow links, enumerate/write ancestors or accept arbitrary payload paths/PIDs.

| Target | Allowed change | Preconditions |
| --- | --- | --- |
| current-parent/feedcode-supervisor-UUIDhex | mkdir0755 once; later rmdir only witnessed empty child | Exclusive fresh name; no preexisting child; parent witness unchanged |
| owned-supervisor/cgroup.procs | one write of this process's os.getpid(), once | Own stable identity; supervisor empty and witnessed |
| current-parent/cgroup.subtree_control | one +memory; later one -memory ONLY if this probe successfully added it | Original memory absent; exact baseline retained; no foreign children/state |
| current-parent/feedcode-learner-UUIDhex | mkdir0755 once; rmdir only witnessed empty child | Parent controller addition witnessed; exclusive name |
| owned-learner/memory.max | one write536870912 | Empty root-owned witnessed learner group |
| owned-learner/memory.swap.max | one write0 | Same |
| owned-learner/memory.oom.group | one write1 | Same |
| original-parent/cgroup.procs | one write of this SAME process's os.getpid() to restore | Learner removed; original controller set restored; parent identity stable |
| /run/feedcode | one job-claimed marker; one protected cgroup-self-bootstrap.json | Verified root-owned0700 directory FD; O_EXCL/no-follow0600 files |

No parent/ancestor resource-limit writes, other controllers/types, cgroup.kill/freeze, chmod/chown, mount/remount/setns/unshare, provider/foreign PID moves or signals, process forks/threads, learner code, RLIMIT workaround, permission widening or browser-sandbox change. Never restore the whole controller set by overwriting it. No mutation retry after ambiguous write. No second CREATE or repair command.

## Stable identity and preflight guards

1. Root Linux UID triple0; deny credential-bearing environment; exact canonical nonce. Verify /run/feedcode and claim once before work. Output only fixed enums/booleans/hashes/timings, no raw paths/PIDs/controller lists/mount lines/environment/error text.
2. Bounded /proc/self/cgroup4096 and mountinfo131072; unique reviewed /sys/fs/cgroup cgroup2 mapping. Traverse all path components with nofollow directory FDs and device checks. Retain parent FD plus device/inode witness. Revalidate FD and path-entry identity before every parent mutation; no inode/path fallback. Namespace-visible root does not imply global root.
3. Require DOMAIN; memory in controllers but not subtree baseline. Read bounded full controller tokens, validate syntax/uniqueness, retain sorted baseline internally and output hash only. Require fixed known interface availability. Read exact current PID/starttime identity via bounded /proc/self/stat (handle parenthesized comm safely); same process/UID throughout. Never use a PID obtained from enumeration as a move target.
4. Read cgroup.procs<=8192 completely: strict positive decimal PID tokens, no0, no truncation/duplicate foreign PID; deduplicated set must equal {ownPID}. Duplicate own entries tolerated. Read errors/namespace ambiguity/unknown=>STOP before mutations. No /proc enumeration of other PIDs.
5. Bounded directory scan of current parent (<=512 entries, <=65536 total name bytes, nofollow metadata): require zero child directories, no symlink entries and no unknown entry types. Existing service/foreign child=>STOP; never inspect or move its contents. Initial no-child guard avoids knowingly modifying foreign descendant controller interfaces.
6. Recheck exact singleton/no children/controller baseline immediately before first mkdir. These checks are observations, not an atomic ownership lock. No claim of delegation solely from mode/access bits or snapshots.

## Mutation/cleanup state machine

State advances only after actual syscall plus exact readback/witness; retain flags separately for attempted/succeeded/verified/uncertain so partial failures never disappear.

- GUARDED: all preflight checks pass; create supervisor with mkdir exclusive. Open nofollow child FD and retain device/inode/root-owner/mode/name witness. Verify directory entry matches FD and cgroup.procs is empty. EEXIST => foreign/preexisting, no adoption/removal.
- SUPERVISOR_CREATED: write ownPID only into witnessed supervisor/cgroup.procs. Verify /proc/self/cgroup resolves to that exact child and child PID set is ownPID. Require original parent PID set empty, parent baseline unchanged and only witnessed supervisor directory present.
- SELF_MOVED: revalidate parent FD/entry, empty parent, baseline and child set; attempt single +memory. No process evacuation/retry on EBUSY/EACCES/EPERM. Verify parent subtree tokens equal baseline union memory, available flags and supervisor state; flag ADDED_BY_THIS_PROBE only on acknowledged write+verified readback. Ambiguous success => uncertain, terminal STOP; never blind -memory.
- MEMORY_ENABLED: create fresh learner sibling exclusive; witness FD/inode/device/root0755 and empty processes. Recheck parent only expected children. Write/readback512MiB,swap0,oom.group1 via learner FD only. Partial configuration remains owned-empty cleanup candidate if identity/membership unambiguous.
- EMPTY_CONFIG_VERIFIED: do not run learner or OOM. Begin cleanup within local deadline.
- CLEANUP_LEARNER: require exact learner witness and empty/no children; remove only it. Verify absence via parent FD. On uncertain/nonempty/foreign change stop cleanup and VM.
- CLEANUP_CONTROLLER: ensure only supervisor remains, self still solely there, parent empty and subtree tokens exactly baseline+memory. Disable only memory known added by this probe. Verify exact baseline. Never disable on foreign children or changed controls. Failure/ambiguity => leave VM to STOP, not force restoration.
- RESTORE_SELF: only after controller baseline restored, write SAME ownPID to original parent/cgroup.procs; verify original membership and singleton parent. Then require witnessed supervisor empty/no children, remove it and verify absence. Final original controller set and zero children required.
- COMPLETE: report passed empty-setup metadata only when configuration AND entire cleanup verified; protected result write then exit0. Guard failure => fixed blocked result/exit79 with no mutation. Known clean operational failure => failed/exit79. Any uncertain partial mutation/cleanup => CLEANUP_UNCERTAIN/exit79 if result can be safely written; operator still STOPs wholeVM. UID/context failures77/78 produce no protected result.

Cleanup before +memory can restore self then remove empty supervisor if witnesses and original baseline remain exact. Cleanup after +memory MUST remove learner, disable memory, THEN restore self, THEN remove supervisor. Moving self back while memory remains enabled at a non-root domain is invalid. Do not move a foreign PID or disable controls just to salvage cleanup. If the exact safe next action cannot be established, stop and dispose the VM. SIGKILL/deadline cannot guarantee guest finally executes; durable external STOP is terminal recovery. Never reuse this VM even after clean success.

## Race and partial-failure validation required locally

Pure synthetic filesystem/FD/process fixtures only; no host cgroup mutation. Tests must prove syscall allowlist and exact order, not mirror a success boolean.

- singleton ownPID, duplicate ownPID, foreignPID, zero/invisible PID, malformed/truncated listing; malformed self stat; changed own starttime; guarded root/environment/nonce failures.
- missing/ambiguous/subtree mount; symlink/non-directory/device/inode replacement; unsafe paths; bounded read/scan overflow; initial child/service group; preexisting nonce collision, never adopted/removed.
- foreign PID/child/controller arriving at each recheck; no move/kill of foreign PID; +memory EBUSY/EACCES/EPERM/partial or ambiguous write; changed baseline; unexpected memory already enabled.
- mkdir success then open/read failure; child witness mismatch; self move acknowledged but membership unreadable/wrong; timeout before/after each mutation. Only witnessed cleanup; uncertain=>STOP classification.
- each learner limit write and readback failure, nonempty learner, foreign replacement, cleanup unlink failure, -memory failure, exact-baseline mismatch, self restoration failure, supervisor nonempty/removal failure. Verify restore order and no broad controller overwrite, no duplicate mutation retries.
- safe cleanup before enabling vs after enabling; cancellation/deadline/result write failure; SIGKILL represented as no guest cleanup guarantee/external STOP required, not a claimed catchable Python path.
- strict result schema/nonce, output4096 bound/redaction, readonly result rejected as mutation proof; claim once, consumed approval/case denied, actual SDK timeout/retry1GET/file1/noinput, STOP unknown holds capacity, STOP acknowledged releases capacity only, all financial holds retained.

## Diagnostics and review gate

New fixed result format feedcode-cgroup-self-bootstrap-result-v1, mode SELF_ONLY_EMPTY_GROUP_BOOTSTRAP, ownershipAttested remains NOT_VERIFIED. Include fixed stage enum, guarded booleans, baseline hash, witnessed created/moved/controller/configured/restored/removed flags, cleanup COMPLETE/NOT_NEEDED/UNCERTAIN, fixed errno class and monotonic phase ms/seconds. No arbitrary exception text/PID/path/raw listing. Successful outcome EMPTY_GROUP_SETUP_AND_CLEANUP_VERIFIED_NOT_DSA; guard outcomes GUARD_BLOCKED/FAILED_CLEAN/CLEANUP_UNCERTAIN. Strict cross-field implications prevent false success; operator passed requires exit0, strict associated result and external STOP ACK.

Before CI: source/impact comparison, focused Python/actual-SDK tests, root+Functions compilation, CLI dry derive/syntax, source-seal zero drift and fresh independent root final review. Product-content gate NA (internal operator only). No UI or deployment changes. New one-case human receipt must bind exact plan hash, allowed mutations/self-only restriction, explicit disposable command-service residual risk, oneVM/.10/.80 priorhold/$5/$100 and no extra EXEC/reads. Approval must precede protected implementation; CI executes only after approved local candidate/root GO/fresh financial checks.

Residual: cgroup snapshots do not serialize against a guest manager. Concurrent edits or new processes can invalidate checks between syscalls and may damage the command service of THIS sole disposable VM. Fail-closed kernel writes, no foreign migrations, strict witnesses, no workload reuse and external STOP bound the experiment; they do not prove production reliability. Existing provider credentials/billing boundaries are unchanged. Token usage/actual billed cost Unavailable. Memory candidates None. Production NOT_READY.
