# Source-bound financial ledger preflight

Read-only plan for CI's existing-authority preflight. No cloud reads or writes performed here. Financial cycle4 corrects42USD to a PROPOSED envelope, not a verified existing durable hold. Known34microUSD remains included once; no more legacy history or month-end settlement is required for the accepted observed/attested workload scope.

## Exact primary reads

Use one consistent Firestore read-only snapshot/readTime where supported, project satsuniccode, existing operator identity. Current month is UTC YYYY-MM per source, presently2026-10; not the Vercel invoice cycle or local timezone. Recompute it at execution.

1. batchGet exact docs: executionBudgetAuthority/runner-main; executionBudgetMonths/2026-10; executionAdmissionControl/runner-main; executionLiabilities/runner-main; executionLiabilityAuthority/runner-main; executionQualificationBudgetMonths/2026-10.
2. Completely enumerate the source-owned top-level collections below, ordered by document name with cursor pagination. Use pages<=200 and a safety ceiling10000 per collection; ceiling/error means INCOMPLETE, never empty. Expand only after examining actual size; do not run an unbounded account-wide scan. Avoid state/month filters on the initial inventory so old-month or malformed state records cannot disappear.

| Collection | Financial purpose / minimum metadata |
| --- | --- |
| executionBudgetMonths | month,heldMicroUsd,spentMicroUsd,revision,initializationEvidenceHash; include old months to locate carry. |
| executionBudgetDispatches | month,amountMicroUsd,state,dispatchId,coordinationOwner,createdAtMs,changedAtMs,authorityRevision,providerScopeHash,finalCostMicroUsd,settlementEvidenceHash,settlementKind; full owner/request linkage only inside protected operator audit if records exist. |
| executionQualificationBudgetMonths | month,providerScopeHash,heldMicroUsd,spentMicroUsd,revision,initializationEvidenceHash. |
| executionQualificationReservations | id,month,providerScopeHash,amountMicroUsd,state,purposeHash,authorityRevision,createdAtMs,consumptionId. |
| executionDispatchQueue | Dispatch identity/status metadata; cross-check queued work has matching financial hold. A queue item is not a second financial charge. |
| executionAttempts | dispatchId,originMonth,reservedMicroUsd,gateState,liabilityGenerationHash plus necessary exact ownership/policy linkage privately; detects claimed/consumed/unknown work. Do not export payloads, permit secrets or learner source. |
| executionVercelReceipts | Existing receipt index confirms provider identity for a dispatch; not another cost. Read metadata/hash linkage privately only when entries exist. |
| executionVercelStarts | START lifecycle evidence, including uncertain starts. Absence does not undo a create or release a hold. |
| executionVercelCapacityBindings; executionGlobalSlots | Current occupancy/dispatch links; cleanup/capacity release is not billing settlement. |

Source control singletons above cover liability inventory/authority. executionQualifications stores technical proof, not money; read exact candidate policy qualification IDs for readiness, not to calculate a financial refund. No invented billing collection is needed.

If reservations/attempts are found, follow only their exact referenced executionOwners/{owner}/jobs/{requestId}, executionVercelCleanups/{dispatchId}, and executionProofs/{digest} metadata needed to reconcile state. Do not scan users or executionPayloads; do not expose raw owner IDs, tokens, learner code, proof secrets or private expected answers. A public report should contain counts, totals, state classes, readTime and hashes; retain raw identifiers in protected operator evidence.

## How to reconcile without double counting

- RESERVED/DISPATCHING/UNKNOWN/RECEIPTED money reservations retain amountMicroUsd. SETTLED uses finalCost and authoritative settlement evidence; CANCELLED is not a new hold. Validate existing schemas/identity/fingerprint in protected process before accepting terminal claims.
- Qualification RESERVED/CONSUMED/UNKNOWN all retain full amount. The qualification month is a SUBLEDGER of the global budget month: reserve() increments BOTH; do not add both totals as independent obligations. Qualification has no automatic expiry refund.
- Liabilities openByOriginMonth summarize owned dispatch holds, not extra spend. Compare membership/amount to reservations and attempts, not simply add them again. Prior-month unresolved holds cannot be silently moved or deleted; requirePaidAdmission rejects nonzero old-month exposure.
- Reconcile global held/spent against dispatch and qualification ledgers. If summaries disagree or orphan dispatch/attempt/provider indexes exist, stop initialization and reconcile the concrete discrepancy. Do not replace unknown summaries with zeros.
- Plan gross21,320,000microUSD is one external expense. Proposed42,000,000 legacyCarry includes confirmed34microUSD; it is not a second42M existinghold. Keep real discovered holds once and document whether the envelope covers external legacy obligations or a ledger-held amount; never cover the same amount in both without an explicit intentional conservative reservation.
- combined.untrackedUsageMicroUsd must equal planExpenseMicroUsd + legacyCarryMicroUsd + otherExternalExposureMicroUsd. Global admission adds that to month held+spent. Qualification additionally enforces its <=10M subcap. VCR storage/network/tax commitments belong in approved reservations exactly once; localDocker builds have zero provider charges in the controlled journal.

## Absence and initialization

An explicit batchGet missing result proves that exact document absent at readTime. Complete paginated empty results prove no documents in that named source collection at that snapshot. Permission denied, network error, incomplete pagination or missing response is UNKNOWN. Two missing authority/month docs alone do not prove no holds.

When all source-owned financial/dispatch collections are empty at a consistent preflight, the accepted provider/owner journal establishes no additional activity, and controlled Vercel paid starts/uploads/cloudbuilds are0, CI can record an evidence-backed EMPTY_LEDGER_INITIALIZATION_CANDIDATE. That is a concrete basis to initialize numeric0 held/spent values; it is not an inference from one absent document or a guarantee about arbitrary future actors. CI must preserve existing controls/data, recheck relevant document versions/absence in its approved initialization transaction, bind evidence hashes, and read back writes. Any concurrent operation invalidates an old absence snapshot.

Schema-bound admission also needs matching generation/authority revisions, allocation-review revision, provider scope, budget month, enabled/non-overrun admission and fresh authority. liabilityAuthority can preserve externalUnknownResolved=false while externalReservationEvidenceHash matches metadataHash(combined), explicitly supporting a complete conservative reserve without claiming settlement. Source freshness window is <=7200000ms. Test actual proposed docs through requirePaidAdmission/admitVercelQualification before paid calls; this audit does not call reserve/consume or activate anything.

Sources: functions/src/execution/{budget,vercel-qualification-budget,proofs,coordinator,vercel-recovery-store,vercel-cleanup-store}.ts. CI owns read-only provider preflight and approved durable initialization. No new budget, roles, secrets or credential authority is introduced by this plan.
