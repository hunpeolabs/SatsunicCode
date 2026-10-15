"""Current approved migration status; no deployment or live qualification claims."""
from pathlib import Path
import json
out=Path('docs/sdd')
(out/'16-migration-status.md').write_text('''# Migration Vercel + Firebase: current SDD boundary

Plan FEEDCODE-VERCEL-FIREBASE-DSA-RELEASE-v1 và [approval](../plans/feedcode-vercel-firebase-dsa-release-v1-approval.md) là authority hiện hành. Human approved implementation, qualification và gated release, sau đó yêu cầu loại bỏ provider cũ khỏi project/current plans. Source generators và diagram design của SDD đã cập nhật; không chỉ đổi tên provider trên hình cũ.

## Scope and source evidence

| Area | Observed source | Status |
|---|---|---|
| Hosting/Auth/App Check/Firestore/Storage/Functions | Firebase config + current client/handlers | RETAINED; actual deployed state NOT_VERIFIED here |
| DSA V1 published reader/run/submit/capabilities/status/cancel | functions/src/dsa-callables.ts + index.ts exports | SOURCE_IMPLEMENTED; execution registration empty |
| SDK loader + transport | vercel-sdk.ts, vercel-transport.ts and source pin | @vercel/sandbox3.8.0 declared; captured request restrictions present |
| Runtime identity | vercel-identity.ts | Schema binds target/runtime; not qualification or actual allocation proof |
| START + capacity | vercel-start.ts, vercel-capacity.ts | Pure bound fences/two-slot helpers; owning composition still required |
| Execution authority and liabilities | coordinator/budget/proofs | runner-main namespace; source cleanup does not settle external obligations |
| Release workflow | .github/workflows/release.yml + release-gate.mjs | Signed candidate/admission/closed-bootstrap/readback stages; no CI execution performed here |
| Profile/My Progress | learner-access.ts + five scoped callers | Separate approved closed/pilot/public mode; Google Auth/App Check; legacy scopes retain pilot |
| AI Builder Workspace | Phase after DSA end-to-end | DEFERRED; no workspace implementation in this SDD migration |

## Prerequisites before public activation

1. Freeze transitive backend/client/fixture/config/source-pin hashes and exact release candidate.
2. Compose trusted provider association, CREATE/START/INPUT/STOP fences, identity-bound receipts/outcomes/cost/cleanup and money/capacity admission.
3. Verify actual provider account/team/project/region/image and resource enforcement. Memory profile fields, dependency install or label replacement do not prove isolation/enforcement.
4. Qualify every actually advertised problem×revision×language×interface tuple; include negative, timeout, unknown, cancellation and security paths.
5. Validate real app Firebase initialization, direct published URL + BrowserRouter refresh, session/owner boundaries and production App Check. Synthetic fixtures or MemoryRouter alone are narrower proof.
6. Execute exact-candidate CI/release/readback/rollback through the single CI owner; closed bootstrap must remain distinguished from full DSA release.

**Public activation/provider qualification NOT_READY.** This lane ran zero paid provider operations, no application tests and no deployment. Peer-reported results are not new independent Vercel results. Old provider test/render/plan evidence was archived before updating; historical bytes are outside the repository and not rewritten into new provider proof.

## Ownership and source freeze

SDD owner: docs/sdd/** generators/generated documentation/diagrams and its documentation ZIP. Backend owner retains execution/runner/application files; CI retains dependencies/config/workflows/deployment; root retains active plans. No shared application/config/lock edits by SDD. Candidate is a source snapshot in a dirty concurrent worktree: another writer can invalidate freshness after the timestamp in source-manifest.json. Documentation validation never certifies production readiness.
''')
# Preserve other chapters and append the new chapter without duplicating links.
p=out/'README.md';s=p.read_text();anchor='\n## Rebuild và verification'
if '(16-migration-status.md)' not in s:s=s.replace(anchor,'\n16. [Migration Vercel + Firebase](16-migration-status.md)\n'+anchor)
s=s.replace('System Design Document v2','System Design Document — migration snapshot 2026-10-14')
p.write_text(s)
print('Migration chapter generated; qualified public composition NOT_READY')
