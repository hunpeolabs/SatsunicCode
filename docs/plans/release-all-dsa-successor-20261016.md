# DSA successor for the full production candidate

Status: APPROVED — the user answered “Duyệt đúng kế hoạch, tối đa thêm 5 USD” in the direct reply to approval question `call_3ad252dbc47446a295e4e54ae10df8ba`. Execution remains subject to every prerequisite and stop condition below; approval is not a qualification receipt.

## Verified problem

The full candidate packages 114 Functions. Its compiled implementation revision is `f6884f4b84d9eedd4aa4573f6eb4a928b3c2d73430a15d18eaa3d78e9d5e91e2`. Production `createDsaRunV1` is ACTIVE at revision `createdsarunv1-00003-fik`, pinned to implementation `5ac3ee118fe759cdd56e9e388b78381bd144f3ae009afc59137f568a1096ef85`. The candidate is not qualified by the live runtime's proof. Compatibility revisions authorize recovery only; they do not authorize new Run/Submit under a different implementation.

At 2026-10-16T19:34:12Z the read-only financial snapshot showed:

- Both financial and liability authority expired at timestamp `1792125000000`.
- Monthly combined ceiling: USD 100; external obligations: USD 64.29; execution ledger held: USD 3.42, spent: USD 0. Held amounts are obligations, not refundable credit.
- Qualification compute cap: USD 4.03; qualification held: USD 2.82, spent: USD 0; arithmetic headroom: USD 1.21, subject to every other gate.
- The historical plan's shared reserve is USD 0.97. Its USD 5 all-in window is expired. This historical split does not itself authorize reuse or release of money.

The already-approved release delta explicitly excludes billing/provider-budget increases. This proposal therefore needs a separate human decision. All ledger amounts above must be read again before mutation; a mismatch stops the operation.

## Proposed bounded authority

1. Allow **at most USD 5 additional gross qualification liability**, within the unchanged USD 100 monthly combined ceiling. The old USD 5 all-in allowance plus the proposed increment must never exceed USD 10 in aggregate. The compute subcap can rise only by the amount allocated from that increment after current shared/credential reserves and cost bounds are verified; it is not an automatic USD 5 spend.
2. Open one new qualification window lasting at most two hours, starting only after the final candidate's required CI and local final review pass. Do not simply extend the old receipt. Issue new source-bound IDs, hashes, financial authority and immutable admission records under the new approval.
3. Allow only the sealed DSA qualification fixture inventory needed for the existing two profiles, bounded to at most 24 fresh fixture VMs and one authenticated Run plus one authenticated Submit. Before any call, sum current conservative gross cost bounds, outstanding holds and shared exposure. Stop if the approved increment or any existing cap cannot cover the entire planned sequence.
4. Keep concurrency at 1, existing provider scope and region, existing account scope, and existing per-owner daily quota. Do not reset counters, release old holds, infer final billing, broaden public access, or rerun unknown outcomes. If natural daily headroom is insufficient, wait for a new authorized window or return BLOCKED.
5. Use only the existing approved runtime credential mechanism. Do not print, export or commit credential values. Refresh credential-scope evidence by the existing guarded mechanism; if unavailable, stop for the missing input.

## Implementation and verification scope

- Prepare fresh sealed source/fixture packets and exact baseline/rollback records. Reconcile every previous provider ID before considering a successor.
- Implement the minimum successor admission/orchestration under `scripts/release/**`, source-bound qualification tooling under `scripts/feedcode-*qualification*.cjs` and `scripts/lib/feedcode-runtime-activation.ts`, their release tests, and reviewed configuration. Keep signature, identity, immutable-source, IAM, generation, unknown-outcome and cleanup guards. No unrelated application behavior change.
- Read-only reconciliation may show that additional provider work is unnecessary for unchanged fixture components. Any reuse still needs executable source-equivalence and the current qualification contract; old success alone is insufficient.
- Preserve the live runtime until a fully qualified successor can be applied atomically through the guarded workflow. Never turn off live DSA merely to make the new package pass. Preserve recovery compatibility for existing jobs.
- Keep the three Growth frontend flags false. Do not change billing plans, payment providers, tenant data, or other feature activation.
- Require complete current CI, signed admission, exact 114-function inventory and generation/source/runtime/secret readback, Rules/indexes/Hosting readback, authenticated Run/Submit receipts, terminal STOP/FREE evidence, and final browser acceptance. No release-complete claim without those checks.

## Stop conditions and rollback

Stop on source drift, insufficient quota/cost headroom, expired authority, credential-scope failure, unresolved old liability, unknown provider result, failed CI or failed acceptance. Preserve original receipts and held amounts. Before deployment, record the currently live Hosting/rules/function revisions and a verified rollback or safe-off roll-forward plan; do not claim a backend rollback that has not been tested.

## Recorded decision

The user approved this exact successor scope including at most USD 5 additional liability. Approval does not permit bypassing failed tests, resetting daily counters or turning a partial release into a full-production claim.
