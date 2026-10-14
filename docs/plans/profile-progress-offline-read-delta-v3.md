# Profile / My Progress — minimal offline-read delta

Status: PENDING explicit human approval. Extends batch A only for the independently found PPV2-F04. No app edit applied.

Problem: AccountContent.loadPage uses getDocs then treats cached empty snapshots as ready. Under unavailable WebChannel, Saved/Submissions can incorrectly claim no records. Independent cycle3 triage binds observed shared failures, installed SDK cache contract and v1 PP-07 unavailable/offline acceptance.

Exact application patch: apps/web/src/features/Account.tsx imports getDocsFromServer instead of getDocs and calls it in loadPage. Existing query/cursor/51-lookahead/UID/generation fences, role=alert/native-reload copy (Refresh remains only in ready state), routes/styles/animation and own access stay intact. No new strings, dependencies, schemas, Auth/Rules/backend/config/provider actions. Tradeoff: server-unconfirmed cached rows are not presented as current; existing connection error remains actionable.

Tests: tests/e2e/progress.spec.ts adds two distinct real Firebase SDK offline cases (Saved and Submissions): own synthetic demo identity/fixture; abort only localhost Firestore transport before document navigation; error state must appear and false empty/0-items must not; restore transport +native document reload reads authoritative data; no error-state Refresh control exists or is proposed. Preserve pagination and direct-account-replacement assertions. Existing57 plus2cases×3engines =63 three-engine checks, workers1/retries0. No CAPTCHA/auth bypass/network policy change or fake callable result.

Documentation: task-specific product content inventory/review (displayed-data meaning, all8 principles), evidence/candidate/review/completion ledger and relevant operations limitations. Exact two-line source patch prepared at account-cache-proposal.patch.

Validation after approval: affected real-SDK offline/recovery focus, full63 matrix, web/test noEmit+normalwebbuild, current meaningful unit regression/source attribution; backend/API/Rules sources unchanged and their proof retained only if hashes match. Source/spec/adapter snapshots regenerated; genuineREADY then fresh complete independent cycle4. Fix approved findings and repeat review until passes.

Production still NOT_READY. No deployment, activation, live learner writes, schema broadening or shared8080 restart/reset/reseed. Own private QA runtime only, coordinated finite source/browser lane.

Before hashes:
apps/web/src/features/Account.tsx 3312c47c1c0a03f25bda157e9732669259ee2fa8fad9386738632127e2824072
tests/e2e/progress.spec.ts 8b596320d59be83967fc5738893c58f1be5cd3cf0f1208c1667bfc2506b22a19
