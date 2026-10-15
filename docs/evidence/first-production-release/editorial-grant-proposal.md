# Editorial grant packet — awaiting production permission approval

Human role assignments are now explicit: selected candidate-1 is the author/editor; the separately designated reviewer is reviewer/publisher (human message 01a13bc8-06a7-7e93-8df0-b1c1757c8520). No further identity-independence confirmation is required. Exact lookups found both accounts verified, enabled, Google-linked, with distinct Firebase UIDs. No grants have been written.

The source of truth for payloads and hashes is `editorial-grant-approval-packet.json`; private exact document paths are stored outside the repository in a mode-0600 packet. Public evidence uses role labels and UID hashes only.

## Exact proposed access

| Actor | Roles | Tracks | Expires (UTC) |
| --- | --- | --- | --- |
| Author | editor | dsa | 2026-10-21T19:00:14.452Z |
| Independent reviewer | reviewer, publisher | dsa | 2026-10-21T19:00:14.452Z |

Both grants have active=true. This expiry is exactly seven days from packet preparation, not a silently renewed seven-day period at execution. It is 14:00:14 on October 21 in America/Chicago. No management, wildcard track, organization, access-admin, service-account, or project IAM privileges are proposed.

## Preconditions and rollback

Both exact studioAccess documents were absent at the recorded readback. Apply only after concrete production permission approval, through the designated production writer, as one atomic two-write commit with exists=false on each document. Do not overwrite any grant that appears meanwhile. Recheck both account states and packet expiry before applying. Preserve the commit/readback updateTime for each created grant.

Rollback deactivates only those two newly created grants, conditional on their post-apply updateTime. If either changes, stop and reconcile. Never delete Auth accounts or published content; publication rollback is separate. No signup or grant is proposed for the superseded candidate-2.

Studio activation and deployment remain CI-owned. Each actor must use their genuine authenticated session and AppCheck. This grant packet does not prove production publication acceptance or authorize impersonation.

## Evidence

- editorial-reviewer-lookup.json: exact reviewer lookup and distinct UID hash.
- editorial-candidate-lookup.json: selected primary identity and selection history.
- editorial-grant-approval-packet.json: fresh author recheck, exact grant reads, payloads, preconditions, expiry, private packet hash.
- Official lookup contract: https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/projects.accounts/lookup
