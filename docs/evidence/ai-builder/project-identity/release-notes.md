# Release/rollback limits — compatible project identities

Local change is approved and queued for verification. No deployment, provider activation, schema/Rules/index/contract migration, production write or restore.

Expected compatibility: publication IDs1–60chars retain exact legacy work path. Valid61–80chars use SHA256(fullID,revision) only for new canonical work when no verified canonical/legacy work is available; verified existing legacy work continues in place. Work/submissions/history are not copied, merged, rewritten or deleted. New and old records remain independent.

Existing backend owns UID/auth/revision/receipt/submission integrity. No caller-supplied owner UID or new public callable. Hash encodes identity and is not an authorization mechanism. Initial long-ID reads1–2; subsequent history/save/submit behavior remains existing. Normal shortID path1read. Pending calls are read-only/bounded and late results ignored after account/publication unmount; transport request itself is not aborted.

Operational rollback is partially reversible: code can be restored but an old client still truncates long IDs and cannot safely represent new canonical work. Do not auto-delete/merge canonical records or claim source revert is a complete rollback. Preserve both record sets and use a separately approved compatibility/release plan if rollback or repair is needed. Previously misfiled work cannot be reliably reconstructed automatically.

Mixed client versions: an already-open old client retains the previous bug until refreshed. New client guards new/matching legacy selection; no retroactive guarantee for old cached tabs or historically misfiled work. This remains a release planning limit, not authority to migrate/repair production data.

Live status derives from the prior audit only, not fresh provider readback in this delta: production Functions/AppCheck/callable availability and restore acceptance remain separate, unverified/unready. Local suite success does not close these gates or certify product production readiness.
