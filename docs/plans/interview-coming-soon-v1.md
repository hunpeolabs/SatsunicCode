# SATSCODE-INTERVIEW-COMING-SOON-v1

Status: PLAN_READY / AWAITING_HUMAN_APPROVAL.

## Requested result

Replace the public Interview materials/sign-in surface shown in the supplied screenshot with a centered, cute modern robot and `Coming soon...`. Remove Practice from public navigation.

## Repository intelligence brief

- Gate: DEGRADED. CodeGraph health query succeeded; local gate reports stale metadata. CocoIndex MCP search succeeded, but local CLI health failed because its daemon log is outside writable roots and metadata is stale. Indexed results are discovery evidence only; critical facts verified in current source.
- Current source: `apps/web/src/App.tsx` mounts InterviewWorkspace at `/interview-board`; `apps/web/src/studio/LearnerStudio.tsx` renders Interview materials and Sign in to continue for guests, and InterviewGate for authenticated users.
- `apps/web/src/components/SiteChrome.tsx` has fallback navigation plus remote-config navigation; primaryLinks drives desktop/mobile menus. The footer also links to Practice.
- Existing substantial WIP must be preserved. No linked work item supplied. No complete repository impact claim.

## Concrete implementation plan

1. Replace the public InterviewWorkspace rendering with a dedicated Coming Soon presentation for all session states. Leave Studio interview editing/reading components and server authorization intact. Remove obsolete private InterviewGate code only if unused after this change.
2. Add a compact decorative SVG robot component: rounded head, small antenna, friendly eyes, subtle smile, theme-aware mint/neutral colors; approximately 112px. Mark artwork aria-hidden and use a real heading `Coming soon...`. Vietnamese locale: `Sắp ra mắt...`. No release date or notification promise.
3. Add locally scoped responsive styles, centering the robot and heading within the available page area, with generous space, light/dark support and no required animation. Expected files: LearnerStudio.tsx, a dedicated ComingSoon component/style file.
4. In SiteChrome.tsx remove Practice from fallback links and filter `/practice` from configured primaryLinks; remove its footer navigation link. Preserve Practice routes and links from lessons/progress/workspaces.
5. Verify TypeScript/build and focused browser checks: guest/authenticated public placeholder, English/Vietnamese, narrow/wide layouts, light/dark themes, desktop/mobile configured/fallback menu and footer, keyboard behavior, preserved direct Practice routes. Complete product-content review and final implementation review before handoff.

## Impact, constraints and risk

- Low technical risk; public Interview Board will become a placeholder even for signed-in readers. This is an explicit proposed behavior change requiring approval.
- No data mutation, new dependencies, API/schema/security/config changes, deployment, commit or push.
- Keep shared WIP; compare only task-specific changes against captured pre-edit source. Rollback only task changes.
- Alternative: replace only the guest surface, retaining authenticated public interview access. Recommended: consistent public placeholder for all sessions as described above.
- Product language principles: Purpose/Simplicity through one status; Agency through existing navigation; Responsibility through no invented date; Familiarity through standard heading; Flexibility through localization/responsive/theme support; Craft through rendered verification; Delight through restrained friendly robot. These are planned checks, not passed evidence.
- Implementation, rendered acceptance and final review: NOT_RUN pending approval. Production readiness: NOT_VERIFIED. Memory candidates: None.
