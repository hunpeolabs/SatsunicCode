# Vercel cgroup read-only contract diagnostic v1

Status: PLAN ONLY; no implementation, provider request or additional VM authorized. Preserve current completion source1e9d3e9a76ac058aedc47bf58f2b184885409273554c5fe46f2e0f3f53aa62d2 and actual a7c97e24-97b3-4c0e-87a7-78f3bf271ac1 evidence. Root owns primary provider/kernel research; this note specifies the source ambiguity and the smallest discriminating read-only contract.

## Proven observation versus unsupported conclusions

Actual completion read succeeded: CommandFinished79, provider-reported command duration92ms, UID triple0/0/0, Linux true, sudo binary/package absent and ubuntu account absent. Protected result read succeeded. Selected cgroup metadata reported membershipValid=true, memoryControllerEnabled=false, fixed MEMORY_CONTROLLER_UNAVAILABLE; no child was created/configured/removed. GET1/file1 and STOP acknowledged; operator total17408.604125ms is not learner/Run latency.

Current cgroup_metadata() checks exactly one syntactically valid0:: membership, constructs /sys/fs/cgroup plus that membership, rejects a final-component symlink and tests lexical resolved containment. It does NOT read mountinfo, verify the selected parent exists/is a cgroup directory, or distinguish a namespace-relative mount root. Path.resolve uses non-strict default, so a nonexistent candidate can pass that containment test.

It then reads selectedparent/cgroup.subtree_control, requiring a regular file, O_NOFOLLOW, <=4096 bytes and ASCII decoding. The boolean is false both when a successful read lacks the memory token AND on every caught open/stat/read/decode/oversize/type error. It never reads cgroup.controllers. Therefore actual false means only that the probe did not observe memory already enabled for child groups at its chosen path. It does NOT establish missing kernel memory support, an unavailable controller at the correct parent, a read-only mount, bad namespace mapping, absent delegation or a safe ability to enable memory.

empty_group() exits at this boolean before loading/hash-checking memory-group.py or calling LearnerMemoryGroup.__init__. No actual group-writability, memory.max/swap/OOM-group configuration or OOM enforcement was tested. RootUID is necessary but not proof of delegated cgroup control. Current92ms also disproves a long hang for this particular owned probe, without explaining previous metadata-snapshot null responses.

## Relevant supported prerequisite, not a change permission

Kernel primary reference reviewed by root: https://cdn.kernel.org/doc/html/latest/admin-guide/cgroup-v2.html . cgroup.controllers advertises controllers available at a cgroup; cgroup.subtree_control selects controllers enabled for children. Controllers are not enabled by default. Top-down and domain/internal-process constraints matter; visible namespace root must not be assumed to be the host/global hierarchy root.

Current memory-group.py intentionally requires memory already enabled at the selected parent and never enables controllers or changes ancestors. A usable contract needs an accurately resolved cgroupv2 parent plus actual provider-authorized delegation/configuration. Vercel custom-image docs do not supply that contract; image ENTRYPOINT/CMD is ignored, so an image startup script is not an established bootstrap mechanism.

No proposed enable, mount, remount, namespace change, process move, parent limit write, privileged container, host path access, RLIMIT substitute or browser sandbox relaxation is included. A later enable/bootstrap proposal would need exact ownership/delegation and kernel constraints established first plus its own impact/approval and real containment tests.

## Selected discriminating probe, if separately approved

One new fixed owned read-only cgroup diagnostic, root/environment guarded before metadata. Fresh UUID/profile/purpose/receipt; old case stays stopped and is never read/resumed again. Same immutable image, SDK3.8, sudo=false, one CREATE/START, original captured Command.wait once (GETwait=true<=5s), no input/learner/logs/extraEXEC, one protected result-file read, existing STOP/capacity/full-hold invariants. Code bytes change explicitly for this read-only diagnostic; do not pretend it is the old required-empty-group probe.

Program collects only fixed bounded metadata, using no shell/subprocess/network and making NO cgroup writes or group creation. It writes only a new root-owned0600/O_EXCL/no-follow result under verified0700 /run/feedcode. Result<=4096ASCII bytes, fixed schema/nonce/UID identity and enums/booleans; never raw proc/mount/cgroup paths, mountinfo lines, PIDs, namespace IDs, account/environment lists or exception text.

### Resolve the selected hierarchy before interpreting controller state

1. Read fixed /proc/self/cgroup<=4096 and /proc/self/mountinfo<=131072 bytes. Parse bounded line/component counts and kernel octal escaping for mountinfo; reject malformed/oversize/ambiguous input explicitly. No subprocess calls.
2. Select a unique cgroup2 mount at the reviewed fixed mountpoint /sys/fs/cgroup. If absent, multiple or a different mountpoint, report a fixed discovery state instead of traversing arbitrary paths. An amended broader mountpoint allowlist is a separate reviewed choice.
3. Relate mount root and process membership using verified prefix/namespace semantics. Resolve a relative path only when that relationship is unambiguous. Do not blindly concatenate the full membership onto a subtree mount, fall back to another parent or report controller absence on unresolved mapping. Reject dot-dot, NUL and unsafe components.
4. Open the fixed mount and resolved path with bounded no-follow directory-FD traversal; require an existing directory and consistent mount identity. Record selectedParentExists/selectedParentDirectory and mapping state. Mountinfo cgroup2 type plus optional platform-verified statfs identity are metadata evidence, not provider ownership attestation.
5. Report membershipAtVisibleRoot and parentAtVisibleMountRoot booleans separately. OwnershipAttested remains NOT_VERIFIED absent a provider contract. A namespace root or UID0 is not proof of a writable exclusive guest/host root.

### Separate read outcome, availability and enablement

Read only these fixed files relative to the verified parent directory FD:

| File | Bound | Output |
| --- | --- | --- |
| cgroup.controllers | 4096 bytes | readState and memoryAvailable boolean only on successful parse |
| cgroup.subtree_control | 4096 bytes | readState and memoryEnabledForChildren boolean only on successful parse |
| cgroup.type | 256 bytes | fixed domain/threaded/domain-threaded/UNKNOWN class |
| cgroup.procs | 8192 bytes | directProcessesPresent boolean only, never PID values |
| memory.max, memory.swap.max, memory.oom.group | 256 bytes each | fixed interface-present/read-state flags; no arbitrary file values |

Every observation has an independent readState enum: OK, MISSING, PERMISSION_DENIED, NOT_REGULAR, SYMLINK_REJECTED, OVERSIZE, DECODE_INVALID or OTHER_IO. Map only exact errno/type checks; never output strerror or provider text. On failure availability/enabled are UNKNOWN, not false. On a valid read memoryAvailable=false means not advertised at THAT correctly resolved parent, not globally unsupported. Enabled=false with available=true means present but not currently selected for children.

Read-only ownership/mount flags: ownerIsRoot, groupWritable/otherWritable, mountReadOnly from verified metadata and optional accessWouldPermitWrite. Access/mode bits are hints, never actual delegation proof. Do not test writes. If namespace comparison is needed, compare only fixed current and PID1 cgroup namespace references and output equality/UNKNOWN without namespace IDs; equality still does not prove host/global-root ownership.

Any unsafe resolution or missing critical metadata yields a fixed diagnosis/UNKNOWN and no controller interpretation. Record READ_ONLY_METADATA_COMPLETE only when the selected schema is fully observed; it is never a DSA qualification status.

## Decision table after a valid future observation

- Mapping/file read failure: fix observation/resolution only after exact evidence; no kernel-support conclusion.
- Correct parent, memoryAvailable=true, memoryEnabledForChildren=false: ask provider for a supported delegated/bootstrap contract. Do not auto-enable +memory from a visible root assumption.
- Correct parent, memoryAvailable=false: unavailable at this parent; provider/ancestor/kernel configuration remains to be established from authoritative evidence.
- Correct parent, enabled=true but read-only/ownership unverified: metadata does not authorize group creation or writes.
- Supported delegation attested and correctly enabled: only then separately review the minimal owned empty-group configuration validation and later real descendant/OOM/512MiB/swap0/oom.group containment. No bypass for production.

## Minimal candidate source and validation impact

New fixed diagnostic Python source and strict read-only result schema, operator profile protocol identity, receipt/case/purpose binding and existing SDK synthetic tests. Do not edit production memory-group.py, root supervisor, native browser, deployment or SDK/transport. Prefer a dedicated read-only diagnostic mode/schema so this result cannot be mistaken for required empty-group validation.

Local fixtures cover mount-root/member mapping, namespace-root ambiguity, missing/multiple cgroup2 mount, escaped/unsafe/oversize paths, parent absent/non-directory/symlink, each errno/readState, controllers present versus selected, malformed data and nullable unknowns. Prove zero cgroup mutation/process move/subprocess/network in code and fixtures. Reuse one completion GET and protected file association/timeout/hold tests; no host cgroup mutations in tests. New source/profile/purpose/approval hashes and scoped review before CI copy.

## Budget and authority

Current completed case consumed its ONE VM authority. A possible future case would need specific new authorization for exactly one read-only diagnostic VM and at most100000microUSD new hold; no provider call is made by this note. Existing held exposure is expected700000microUSD after this case but must be confirmed from actual CI ledger readback before another job; retain all holds. One new approved hold would make at least800000microUSD, not a final charge. Keep user5USD all-in qualification, >=500000 shared testing reserve plus any other liabilities, compute subcap<=4500000 or lower, monthly100USD and fresh cost/coverage/revision/headroom checks. No new image/storage or cap increase.

A read-only result resolves ambiguity; it does not itself create delegation or establish production readiness. Full DSA correctness/security/OOM/native/recovery/business/UI/performance and release remain blocked until the actual containment contract is supported and qualified.
