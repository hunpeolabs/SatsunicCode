# Concurrent source observations during documentation hardening

The documentation build correctly failed freshness checks while other work changed the working tree. Observed paths included PublicContent.tsx, TrackSwitcher.tsx, Lesson.tsx, ReferenceProblem.tsx, Roadmap.tsx, NavigationLink.tsx, navigation tests, publication-locale.ts and catalog-request.ts. No changes to these files were made by this SDD task.

Relevant current behavior was inspected before refreshing the documentation snapshot: public reader explicit locale fallback; practice navigation wrapper keeps route directly addressable while removing wrapped navigation; public catalog request identity/generation guards. These are documented without claiming all consumer paths were independently tested. Other application suite results remain outside this docs-only task.

The source freshness validator is not weakened: a changed/added/removed scoped source still fails. Documentation can only claim the timestamp/hash snapshot recorded in source-manifest.json. Future concurrent changes require rerun and source review; an earlier PASS is not a guarantee the mutable workspace stays unchanged.
