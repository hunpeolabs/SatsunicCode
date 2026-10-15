# Projects/labs data recovery — BLOCKED for real data

Found and verified:
- Preview5344 uses demo-satsuniccode emulator8080. Four SDK reads return unavailable; direct bounded REST read returns500 Internal. Shared service was not restarted, reset or reseeded.
- Four public provider reads for project/lab × vi/en return403 PERMISSION_DENIED. Confirmed again through actual application production-configured Firebase SDK (isEmulator:false, satsuniccode). No documents were readable; count/existence unknown. Exact provider Rules/App Check configuration difference is not verified. Source Rules permit bounded public lists and source index matches query; not proof of deployed configuration.

Implemented: initial/empty/pending states stay visible; failed next-page Retry preserves existing20 rows and appends remaining1; disabled pending retry;12s deadline with late result ignored; locale change discards stale requests. Query, parser, routes and data untouched. No deployment or provider configuration changes. No auth bypass. Existing peer publication navigation preserved.

Checks:3 helper units PASS; scoped strict TypeScript PASS;33 Chromium/Firefox/WebKit browser cases PASS, including12 scoped axe scans;4 further final-source screenshot/recovery checks PASS. Dedicated emulator18084 with source Rules and synthetic44 publications; fixtures never written to real or shared database. Locale link, empty result, denied->retry, failed pagination->retry, network failure->retry and locale race verified. Real-data recovery remains BLOCKED, not certified by synthetic proof. Full application build NOT_RUN (scoped compiler and served Vite path checked; no deploy artifact generated).

Review history:
1. Found missing loading/empty state, unbounded wait and pagination Retry reset. Fixed request/state flow and added executable checks.
2. Test script screenshot variable and language selector were wrong; interrupted outputs retained. Corrected script,33 cases green. Extra format-only peer hunks removed; Prettier-normalized tested/current source identical (TypeScript7 transpile API and Babel parser unavailable, no false AST claim).
3. Fresh full scoped diff review: frontend checks pass; real-data requirement still BLOCKED by external service/access. Overall final review BLOCKED; production NOT_READY. No successful release handoff.

Remaining: investigate deployed public-read enforcement with authorized provider configuration access; restore shared emulator through its owner with data preservation. No permission relaxation, shared reset or deploy performed. Authentication/trust gates from the separate native-client work also remain unresolved; this task does not close those.

Usage and billed cost Unavailable. Memory candidates None. Plan/approval: docs/plans/ai-builder-projects-data-v1.md. Current app preview5344 retains actual failed backend status. The temporary provider preview5345 was stopped after read-only checks. Do not interpret the test screenshots as production content.
