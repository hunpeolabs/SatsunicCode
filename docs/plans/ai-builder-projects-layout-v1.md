# Projects & labs layout

Approval: direct human request: “cum nay dang bi lech voi layout lam lai dep hon va can doi hon”. Scope: balance this existing cluster; preserve projects, map, requests, retry, pagination and backend. No deployment.

Intelligence: DEGRADED; CodeGraph stale; CocoIndex stale/unhealthy (sandbox daemon permission). Bounded source traces Projects -> PublishedCatalogLinks -> Firestore query. React19/Vite, existing mint theme. Narrow nested sections cause inset layout; generic titles obscure two distinct feeds.

Plan: add isolated Projects.css imported eagerly (works when roadmap import fails); remove narrow outer container, use two responsive cards; optional embedded presentation for catalog only at project/lab call sites. Specific localized h3 labels, unchanged fetching/empty/retry semantics. Other catalog callers retain existing markup and wording. Validate current rendered VI/EN, desktop/mobile, dark/light, retry, keyboard and overflow. Risk low; no persistence/security changes. Source ownership: Projects.tsx small section delta, PublicContent.tsx optional presentation, new Projects.css. Preserve all peer hunks.
