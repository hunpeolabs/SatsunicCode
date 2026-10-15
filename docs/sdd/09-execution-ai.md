# Execution và AI subsystem

### Current execution boundary

Migration plan FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1 đã được human approved. Firebase giữ Hosting/Auth/App Check/Firestore/Storage và Functions; Vercel Sandbox là hướng runtime DSA. Không chuyển Hosting/DNS và không triển khai AI Builder Workspace trong scope này.

`index.ts` vẫn giữ legacy getExecutionCapabilities=false, createRun/createSubmission unavailable. Đồng thời nó reexport sáu DSA V1 handlers từ dsa-callables.ts: published reader, capabilities, run, submit, status, cancel. `buildDsaExecutionRegistration([], ...)` là composition hiện tại: runtime registration rỗng. Có callable export không nghĩa public execution activated. Public activation/provider qualification: **NOT_READY**.

### Implemented source versus composition

| Module | Source-observed responsibility | Evidence boundary |
|---|---|---|
| vercel-sdk.ts + source pin JSON | Verify declared @vercel/sandbox 3.8.0 package/source, Node22 and explicit loader | Không tự inject credential hoặc compose worker |
| vercel-transport.ts | Captured transport; exact scope/URL/method/body identity; consume request sequence before I/O; deadline/response bounds; reject retry/resume/foreign scope | Không thay money/dispatch authority |
| vercel-identity.ts | Firebase/team/project-bound target + immutable runtime profile hashes | Schema/digest không phải VM/memory/isolation qualification |
| vercel-start.ts | Pure START state fence PREPARED→CONSUMED→ACKNOWLEDGED/UNKNOWN; short expiry and exact receipt/command binding | Owning transaction phải verify association; helper không gọi SDK |
| vercel-capacity.ts | Pure two-slot planning bound provider scope and attempt; release only via exact cleanup proof | Caller phải atomically read/write both slots + fences; TTL alone không release |
| coordinator/budget/proofs | Owner/request/revision, runner-main authority, Vercel target/profile binding và qualification hashes có source | Migration work in progress; schema/hash matching hoặc unchanged historical tests không phải live Vercel proof |
| dsa-callables.ts | Versioned admission + published-reader transaction; empty execution registration | Active local code is not a deployed provider inventory |

### Runtime policy contract, not live sandbox claims

Current Vercel runner profile schema binds immutable image digest, entrypoint/harness/protocol/resource/start hashes, region, vCPU1, nonpersistent, deny-all network, empty ports/mounts, session timeout60s and learnerMemoryBytes536870912. **Learner memory value is a policy contract, not provider VM allocation or a verified enforcement mechanism.** No gVisor-specific implementation is claimed for this runtime. Exact live image/account/team/project, CREATE/START/INPUT/STOP fences and provider receipts must be qualified before admission.

### Unknown and cost recovery

Owner/request/exact revision/language remain bound; one money/dispatch fence precedes external mutation. Current backend budget/admission/liability authority uses provider-neutral runner-main namespace. Historical uncertain liabilities are not erased or transferred into new-provider successes by project cleanup. Receipt/outcome/final cost are independent proofs; UNKNOWN does not redispatch, release money or free capacity merely because TTL elapsed. Run/self-report/infrastructure failure cannot award verified solve.

### AI boundary

Exported Ask Genkit flow is still unavailable, isolated provider source is not a live model path. AI Builder curriculum can exist without an agent workspace. New workspace runtime, RAG, project-agent orchestration and commercial packaging are deferred; no new AI Workspace implementation is asserted.

### Qualification and release still required

Exact source/artifact freeze; approved target and dependency/readback; SDK retry/source-pin tests; authenticated provider CREATE/START/INPUT/read/STOP evidence; unknown-create/command/input/cost/cleanup recovery; all advertised problem×revision×language×interface tuples; resource/security parity; owner/Auth/App Check/versioned UI E2E; live release readback/rollback. This SDD lane runs only document checks. It does not run paid probes or turn label changes/historical fixtures into provider results.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
