# Public history regression fix

Scope: only `tests/unit/dsa-public-history.test.ts` and this evidence directory. Current approved content, Java fixture sources and deployment inputs were not edited.

Cause: the test pinned the pre-correction index and assumed no retained revisions. The approved correction changed 16 localized fields across 11 slugs, selected v2 and retained v1. Git HEAD confirms the original index hash; the current index differs only in those 11 revision/hash pairs.

Fix: pin the current450 hash, enumerate the exact11 revision successors, validate archive source bytes and lazy loaders, and reconstruct the original catalog to retain its original SHA-256 assertion. This also protects the439 unchanged bindings.

Validation: history12/12passed; independent editorial provenance1/1passed;125content inputs match the coordinator baseline. Root typecheck has one unrelated diagnostic: `functions/src/execution/vercel-bootstrap-qualification-entry.ts:4 TS2578` (unused ts-expect-error). No diagnostic remains in the changed test. This was reported to the coordinator without editing another lane's file.

Review cycles: corrected stale snapshot/empty archive assumptions; corrected raw archive JSON typing using the existing parser; fresh focused tests passed. Scoped test review passed; whole-repository typecheck and release readiness remain blocked by external gates. Full unit suite was not rerun by this lane.

Exact file hashes and evidence: `review-and-seal.json`. Shared worktree remains dirty. No commit, deploy, provider call, emulator or browser run. Product language review: not applicable. Runtime ledger CLI unavailable as previously recorded. Token usage and billed cost: unavailable. Memory candidates: None.
