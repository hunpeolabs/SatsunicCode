# Read-only preflight guard diagnostic v1

Status PLAN ONLY. No implementation or VM authorized. Supersedes the suggested mutation-probe instrumentation route in prebaseline-diagnostic-specificity-v1 for the next potential case. New dedicated READ-ONLY fixed probe; never retry the consumed self-bootstrap approval or read its stopped VM. Preserve bf6e2f source and actual bbee37bd/aae87 results. Root reviews this concrete plan before requesting new human approval; backend local-only, CI sole provider writer.

## Proven boundary and unknown

Actual bbee37bd: GUARDED/GUARD_BLOCKED/GUARD_OR_DEADLINE, guarded=false, baselineHash=null, all mutation flags false, guest cleanup NOT_NEEDED, external STOP ACK, GET1/file1. Provider87ms/.087s, guest-local experiment.858006ms/.000858006s, operator15351.016209ms/15.351016209s. No learner/E2E measure. BaselineHash is assigned only after FIRST parent_state, so null does NOT mean baseline was unread. Exact rejected predicate UNKNOWN. Normal2s monotonic expiry conflicts with submillisecond elapsed; do not claim a specific cause from that alone.

Source pre-baseline candidates: ownPID/starttime stat parse; mount mapping/RW; parent dir/root/mode; DOMAIN; controller token parse/memory available; subtree token parse/memory initially absent; three numeric-or-max memory interface value checks; first parent_state FD/path/ownidentity witness, PID parse/singleton, bounded directory scan/no children and controller-baseline equality. Prior readonly came from another VM and only said directProcessesPresent; no evidence that bbee37bd contains foreign PIDs or child groups. No inferred kernel/delegation failure.

## Exact proposed scope

One new fixed functions/runner/qualification-cgroup-preflight-readonly-probe.py; no imported/downloaded runtime code, shell, subprocess, learner, forks, network or cgroup writes. Reuse approved strict bounded mount/member/nofollow FD helpers by source inclusion, not arbitrary exec. Dedicated operator mode READ_ONLY_PREFLIGHT_GUARDS, versioned profile/purpose/result format; update operator entry/schema/raw declaration/CLI exact receipt checks and synthetic tests/source seal only. No production memory module/root runner/browser/image/SDK/deployment changes.

Mutations allowed only root-owned /run/feedcode claim/result files: verified0700 directory FD, job-claimed and cgroup-preflight-readonly.json each O_EXCL/O_NOFOLLOW0600. No mkdir/rmdir/cgroup.procs/subtree_control/resource limit/permission/mount/namespace/process mutation. Output<=4096ASCII; all observations enum/bool/null/count buckets, no raw PID, process name, starttime, paths, mount/proc lines, token lists, environment or exception text/PID hashes.

## Exhaustive fixed checkpoints and observations

Use the original guard predicates with fixed checkpoints written locally BEFORE each read/parse/predicate. This dedicated read-only probe deliberately continues independent safe observations after a predicate rejection when the mapped parent FD remains trustworthy. Record firstFailedGuard, lastVerifiedGuard and per-guard verdicts; lastVerifiedGuard means latest successful check, not a contiguous passing prefix. Never conflate read failure, parse failure, false predicate or deadline. Root/context failure stops everything. Unsafe mapping, parent type/device/ownership/mode/FD witness failure stops all dependent directory reads. Mount RO, a valid non-DOMAIN type, unavailable/enabled memory, numeric-value rejection, foreign/zero PID or existing children are observation failures only: continue other bounded independent reads. A read/parse failure invalidates only its dependent predicate; baseline equality is NOT_REACHED if initial baseline unavailable, self-identity equality NOT_REACHED if initial stat parse failed. No controller/PID/child value is guessed; unsuccessful observation leaves null/UNKNOWN.

| Guard/checkpoint | Fixed evidence, decision and failure distinction |
| --- | --- |
| SELF_STAT_READ / SELF_STAT_PARSE | readState; own PID syntax match and numeric starttime parse booleans; malformed prefix/comm boundary/field count/starttime differentiated |
| MEMBERSHIP_READ / MEMBERSHIP_PARSE | bounded unique0::/safe path state; no raw path |
| MOUNTINFO_READ / MOUNT_PARSE / MOUNT_SELECT / MOUNT_MAP | malformed escaping/fields/device vs missing/ambiguous/noncgroup2 vs unresolved root/member mapping; visible-root booleans nullable |
| MOUNT_WRITABLE | mountReadOnly bool; RW=false predicate distinct from mount read error |
| PARENT_OPEN / PARENT_TYPE / PARENT_DEVICE / PARENT_OWNER / PARENT_MODE | open/stat state; exists/directory/sameDevice/ownerRoot/groupWritable/otherWritable; separately attributed predicate failures |
| DOMAIN_READ / DOMAIN_PARSE / DOMAIN_REQUIRED | type enum DOMAIN/THREADED/DOMAIN_THREADED/DOMAIN_INVALID/UNKNOWN; malformed distinct from valid non-DOMAIN |
| CONTROLLERS_READ / CONTROLLERS_PARSE / MEMORY_AVAILABLE | readState; duplicate/invalid/oversize token parse enum; memoryAvailable nullablebool |
| SUBTREE_READ / SUBTREE_PARSE / MEMORY_DISABLED | same; memoryEnabledForChildren nullablebool; stable baseline token hash only, no raw list |
| MEMORY_MAX_READ / MEMORY_MAX_PARSE | readState and NUMERIC/MAX/INVALID enum; no numeric value |
| MEMORY_SWAP_READ / MEMORY_SWAP_PARSE | same |
| MEMORY_OOM_READ / MEMORY_OOM_PARSE | same original numeric-or-max grammar classification, do not silently strengthen original predicate |
| DEADLINE_RECHECK | monotonic check has DEADLINE_EXCEEDED fixed reason and interrupted checkpoint, never GUARD_OR_DEADLINE |
| PARENT_FD_RECHECK / SELF_ID_RECHECK / PARENT_PATH_OPEN / PARENT_PATH_WITNESS | parent FD identity stable; own PID/starttime same; freshly nofollow mapped path same device/inode; no IDs in output |
| DIRECT_PID_READ / DIRECT_PID_PARSE / DIRECT_PID_SINGLETON | readState; zeroPidPresent; valid-token parse; ownPidListed; foreignPidPresent; pidCountBucket EMPTY/ONE/MANY/UNKNOWN; zero never silently omitted; singleton exactself required |
| CHILD_SCAN_READ / CHILD_SCAN_TYPE / CHILD_SCAN_BOUNDS / NO_CHILDREN | scanState; symlink/unknown-type/entry-or-name-byte overflow distinction; childCountBucket ZERO/ONE/MANY/UNKNOWN; never names/counts beyond bucket |
| BASELINE_RECHECK_READ / BASELINE_RECHECK_PARSE / BASELINE_UNCHANGED | exact token set equality bool, separate read/parse error; no lists |

Every listed guard is in the strict schema fixed universe. Guard verdict PASS/FAIL/NOT_REACHED; dependent NULL is mandatory for unavailable values. A read failure has one fixed readState: MISSING, PERMISSION_DENIED, SYMLINK_REJECTED, NOT_REGULAR, NOT_DIRECTORY, OVERSIZE, DECODE_INVALID, IO_ERROR or UNKNOWN_ERRNO; exact fixed errnoClass may additionally distinguish EIO/EBUSY/EINVAL/ENOTSUP/OTHER without strerror. Unexpected owned-code failure yields INTERNAL_DIAGNOSTIC_ERROR plus the exact checkpoint, never falsely names a rejected predicate. Such a result is not counted as successful discriminating diagnosis and cannot justify a paid retry automatically.

Guard table uses compact fixed-key objects/indices for<=4096bytes; checkpoint vocabulary is source-compiled, never user-supplied. Output top-level nonce/root UID/Linux, protocol/mode, firstFailedGuard/lastVerifiedGuard, verdicts, typed observations, durationMs and durationSeconds. EMPTY_SETUP_NOT_ATTEMPTED always true. Overall PREFLIGHT_MATCHES_SELF_ONLY_GUARDS or PREFLIGHT_GUARD_REJECTED only for fully attributable paths; READ_INCOMPLETE/INTERNAL_DIAGNOSTIC_ERROR distinguish observation failure. Both are diagnostic outcomes, never DSA/setup/OOM qualification. Operator success means trustworthy associated diagnostic+STOP ACK, not all preflight predicates pass.

## Bounds and stopping

Fixed proc self cgroup4096, mountinfo131072, self stat8192, controller/proc reads4096/8192, type/limit256; directory scan<=512entries/65536name bytes. Monotonic guest deadline2s checked per bounded operation; no sleeps/retries/poll loops. Safe mapping failures prevent subsequent directory traversal/controller interpretation. Continue all independent safe fixed reads after predicate failures within the2s deadline; only dependency/identity safety failures or deadline stop affected reads. NOT_REACHED fields remain explicit, not guessed. Fixed schedule: initial stat+membership+mount reads; mapped parent witness; type/controllers/initial subtree/three interface reads; recheck own stat and fresh parent FD; direct PID read; one bounded child scan; final subtree read. No adaptive followup, retry or extra process inspection. Revalidate parent FD/device/inode and mapped path identity before each independent directory read; any witness loss stops the remaining directory schedule. No foreign /proc reads, process enumeration outside current cgroup or extra currentVMread.

One future fresh UUID/VM/CREATE/fixedSTART only if approved, same image/SDK/sin1/1CPU2GiB/denyall/sudo=false/env{}. Original captured wait GET1<=5s, rootfile1<=4096, sharedread15s/work45s/provider60s and exact association/onecase financial guards. Always durable external STOP; retain moneyhold/capacity only release after STOP ACK. No input/logs/additional EXEC/GET/resume/VM repair.

## Mandatory local proof before any paid call

- Synthetic fault-injection covers EVERY checkpoint/predicate/read/parse category in table and asserts firstFailedGuard/lastVerifiedGuard plus NOT_REACHED/null semantics and continued independent results after mountRO/nonDOMAIN/controller/PID/child predicate rejection; no catchall mistaken for an exact predicate.
- PID own/duplicateown/foreign/zero/empty/malformed/oversize, child zero/one/many/symlink/unknown/overflow; no raw values leak. Root/nonroot/env/nonce/protectedoutput failures.
- Mapping/identity/owner/mode/type/controller/value/baseline/ownstarttime changes, namespace ambiguity, deadline at each checkpoint. Match original guards without relaxing or strengthening acceptance by accident.
- Static/synthetic syscall audit proves NO cgroup write/mkdir/rmdir/move/control-enable; only fixed protected result/claim write. No provider calls from local tests.
- Result worst-case4096 bound, strict typed schema/nonce/root association; readonly modes cannot certify empty-group mutation; exact humanreceipt/caseonce/cap/priorhold/source. Actual SDK fixture coverage keeps GET1/file1/deadline/STOP/fullhold invariants.
- Python tests, both TypeScript compilers, CLI syntax/credential-free derive, source inventory/hash, scoped final review and independent root review. Every category must be exercised locally before asking CI to spend; missing specificity test blocks execution.

## Budget and authorization

Consumed bbee37bd authority cannot fund this probe. Fresh CI ledger confirmed prior900000microUSD held/rev9, stopped/free/closed; reverify before any new admission. Proposed one additional fresh VM hold<=100000 would yield>=1000000microUSD ($1.00) retained, not final charges. All-in testing5USD includes shared liabilities; compute<=4.5 leaves>=.5 shared reserve or lowercompute as needed; monthly100USD unchanged. No current implementation/VM authority. Root reviews plan then obtains scope-specific approval. Full execution/OOM/native/recovery/UI/E2E/production NOT_READY. Memory candidates None; tokenusage/actualbilledcost Unavailable.
