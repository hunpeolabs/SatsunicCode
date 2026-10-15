# Studio phase 2 flows

Source contracts: `functions/src/studio-*.ts`, `packages/domain/src/studio*.ts`, `apps/web/src/studio`. These diagrams describe the implemented local candidate, not a production deployment.

```mermaid
flowchart LR
  UI[Studio form / table / stepper] --> Auth[Auth actor]
  Auth --> Grant[Current grant + membership + scope]
  Grant --> Schema[Bounded schema]
  Schema --> Receipt[Payload-bound receipt + revision]
  Receipt --> Policy[Domain invariants]
  Policy --> TX[Atomic canonical data + audit + receipt]
  TX --> Read[Scoped reader / immutable public version]
  Read --> UI
  Receipt -->|same request, current authority| Replay[Confirmed saved result]
  UI -->|response uncertain| Retry[Block other commands; retry same request]
  Retry --> Grant
```

```mermaid
flowchart TD
  Draft[Author project / lab draft] --> Review[Independent editorial review]
  Review --> Publish[Immutable assignment version]
  Publish --> Begin[Learner starts pinned version]
  Begin --> Self[Self-marked milestone progress]
  Begin --> Submit[New immutable attempt: repo + full commit + milestone evidence]
  Asset[Private upload staging] --> Verify[Verify bytes / MIME / hash]
  Verify --> Submit
  Submit --> Dispatch[Current dispatcher assigns eligible reviewer]
  Dispatch --> Human[Assigned reviewer reads pinned evidence]
  Human --> Rubric[Exact criteria: Met / Partial / Not met / Not observed]
  Rubric --> Gate{Mapped milestone evidence + all mandatory MET + required artifact verified?}
  Gate -->|yes| Evidence[Immutable reviewed evidence + current projection]
  Gate -->|no| Feedback[Review history / feedback, no attainment]
  Human --> Correction[Correction linked to latest review + expected revision]
  Correction --> NewReview[Append review and evidence]
  NewReview --> Projection[Supersede / revoke current projection; keep original]
```

```mermaid
flowchart LR
  Org[Current organization membership] --> Bank[Private question bank]
  Bank --> Version[Released immutable question / rubric version]
  Version --> Template[Template pins question versions]
  Template --> Approve[Independent internal approval / release]
  Approve --> Workspace[Member-only interview workspace]
  Learner[Signed-in learner] --> Case[Own support case]
  Case --> Triage[Minimal dispatch projection]
  Triage --> Lease[Assignment with reason + bounded lease]
  Lease --> Staff[Assigned current staff reads allowlisted context]
  Staff --> Reply[Public reply / private internal note]
  Lease --> Reassign[Reassign atomically revokes previous reader]
```

```mermaid
flowchart TD
  Propose[Current administrator proposes exact scoped grant + reason] --> Decide[Different administrator reviews old/new scope + expiry]
  Decide --> Quorum[Current authority + old/new scope union + two-admin quorum]
  Quorum --> Link[Recipient-bound expiring one-use digest link]
  Link --> Redeem[Intended signed-in recipient redeems]
  Redeem --> Recheck[Recheck proposer / approver / membership / scope / revision]
  Recheck --> Atomic[Apply grant + org memberships + receipt + audit atomically]
  Atomic --> Retry[Same receipt retry confirms result; revoked authority denies]
```
