Plan: REMOVE-PRACTICE-LINKS-V1
Approval: APPROVED by human user in this chat, 2026-10-13: "apporved".
Scope: Remove all links opening /practice and /practice/*; keep titles/history readable; preserve routes, saved data, backend behavior. Verify TypeScript/build and affected UI.
Implementation: shared navigation renderer for static and dynamic Practice destinations, removal of action-only CTAs, configured-navigation filtering. No deployment, data changes, dependency changes, or unrelated cleanup.
Intelligence: CodeGraph and CocoIndex MCP queries succeeded. Local intelligence checker DEGRADED (CocoIndex CLI socket permission failure); bounded source inspection verifies destinations. Shared dirty worktree preserved; task-only baseline captured for review.
