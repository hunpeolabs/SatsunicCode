# Extend the current DSA testing window to 04:30 UTC

Proposal only; human approval pending. Current authority ends 2026-10-16 02:44:10 UTC (Oct15 21:44 Chicago). Requested fixed end is 2026-10-16 04:30 UTC (Oct15 23:30 Chicago).

Change only the verified time, expiration and linked revision of executionBudgetAuthority/runner-main and executionLiabilityAuthority/runner-main. Keep the existing all-in $5 qualification cap ($4.33 compute plus $0.67 shared exposure), $100 monthly combined cap, 2vCPU/4GB, retained holds, liability accounting, permissions and credentials unchanged. No refund/settlement or new subscription. No automatic renewal after the proposed deadline.

Current read-only proposal is /private/tmp/feedcode-budget-fixed-expiry-renewal-v2/preview-packet.json, SHA d96c09aa540be99a51eb4167c124ca543353d9e299ad4d796a475de765cd2e81. Its preview observed $2.28 held while the approved campaign was active. Before mutation CI must capture fresh ledger/provider state with all previous sessions stopped and slots free; retain any newer holds. Recompute the linked revision against that exact baseline; do not apply the stale active-campaign snapshot. Only these two document field allowlists may change. A guarded one-use transaction and exact readback remain required.

After approval, unfinished tests may be rebound to the renewed authority and exact reviewed cost proofs within the unchanged budget. No rerun of completed/uncertain job IDs, no unreviewed image change, and no production qualification claim from this time extension. Native diagnostic and bounded worker recovery work continue under the existing implementation authorization; actual tests and release still require their technical checks.
