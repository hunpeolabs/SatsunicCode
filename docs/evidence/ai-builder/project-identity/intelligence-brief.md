# Repository intelligence brief — project identity

Gate2026-10-13: READY, current/healthy CodeGraph and CocoIndex. CodeGraph queried first for BuilderStage/OwnProject; current on-disk OwnProject showed `id.slice(0,60)`. CocoIndex queried second; prior hardening review/plan and v2 checkpoint confirmed separate approved boundaries. Critical conclusions verified in source.

Observed path: PublishedVersion/PublicationReader or ProjectDetail → ProjectWorkPanel → UID/publication-keyed OwnProject → getOwnProjectWork/changeOwnProjectWork → studioIdentity serverUID → users/UID/projectWork/workID. Backend work records and attempts pin versionKey. No schema, indexes, auth, Rules, backend write/receipt behavior changed.

Root cause: valid61–80char publication IDs sharing first60 plus version resolve to same legacy own-work key. Selected UI project definition may disagree with stored version.

Smallest approved correction: short IDs retain exact key; long IDs hash JSON.stringify([fullID,revision]) SHA256 into66char p-hex key, canonical first, legacy only if exact version matches, propagate errors. New UI loader must not mount editable work before verified resolution. Reuse read detail avoids an extra read; canonical path1read and missing/legacy path2reads. All own reads remain bounded, backend permissions unchanged. Account/publication key cancels old component UI assignment.

Scope and ownership: this chat four identity source/test files only; separate v2 content owner. User explicitly approved compatible identity plan and explicitly authorized coordination. Full production activation/deploy/migration excluded. Global source/artifact hold honored pending Profile review, output only /private/tmp while held.

Stack: React19.3, TS7.0.2, Vite8.3.2, Zod4.6.5, Node22.22.2. Firebase client/Admin/Functions and FirestoreUID-scoped data. Vitest5.0.3, Playwright1.63, Prettier3.9.9. Profiles universal, TypeScript/JavaScript, web-app, product-content, concurrency, database, API. No dependency additions. Error/status/Retry retain existing VI/EN text and native semantic controls, no new layout.

Assumptions: immutable publication/version IDs are the course identity. Existing work id/versionKey contract is source verified. Crypto only required for long IDs on HTTPS/localhost; failure has retry, no insecure key fallback.

Unknowns: deployed callable/AppCheck/config/restore proof remain unverified and excluded. Local checks are not production authority. Serial root-author review, no independent reviewer claim. Parent historical checks are not fresh passes for this delta.

Validation:11 behavioral identity contracts +10 original phase2 tests pass in temp. Root frontend and private backend compiler pass. Prepared10actualUI identity cases with real local callables/DB,8failure/compatibility/etc plus refresh/locale. Run3browsers and3legacy regressions after lane. Named synthetic publications/users only, private isolated emulator processes; never reset/restart shared services. Port5197 rejected because owned by DSA; choose free port only after lease/current listener readback.

Rollback: no records deleted/migrated; legacy work/progress/attempts retained. New canonical records must remain; restoring old collision-prone client is not safe operational rollback without separate compatibility follow-up. Do not autodelete or merge records.
