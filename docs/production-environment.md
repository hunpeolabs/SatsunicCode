# Production configuration

GitHub Environment `production` is the source for the production preparation workflow. The Environment permits only `main`. Public web configuration belongs in Variables; credentials stay in Secret Manager. `FEEDCODE_MODAL_CREDENTIALS` was found by name only; its payload was neither read nor moved.

## Verified baseline, 2026-10-14

Firebase SDK metadata and the live Hosting bundle agree on the Firebase web API key, app ID and bucket. The live bundle contains the Google OAuth client ID, `G-246ELXERW5`, production Firebase selection and consent-controlled Analytics enabled. It does not initialize App Check. Both Firebase CLI and gcloud list zero deployed Functions. Backend flags therefore represent an explicit closed preparation policy, not observed live runtime values.

Remote `main` at `d72dfb0605416752da8590206e33a932a673e9c0` lacks the Analytics source present in the live bundle. The preparation gate must reject that source until separately reviewed production/source parity is established. This change does not publish local application WIP.

## Environment variables

Required public frontend values: `VITE_FIREBASE_ENV`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_GOOGLE_CLIENT_ID`, `VITE_FIREBASE_MEASUREMENT_ID`, `VITE_FIREBASE_ANALYTICS_REVIEWED`.

Required inactive frontend values: `VITE_FIREBASE_APPCHECK_SITE_KEY=disabled`, `VITE_RECAPTCHA_ENABLED=false`, `VITE_RECAPTCHA_SCORE_SITE_KEY=disabled`, `VITE_RECAPTCHA_CHALLENGE_SITE_KEY=disabled`. The guard converts the explicit `disabled` sentinel to an empty string before Vite runs. Absence is never interpreted as intentional disabling.

Required closed backend policy: `STUDIO_ENABLED=false`, `COMMUNITY_PROGRESS_ENABLED=false`, `LEARNER_PROGRESS_ENABLED=false`, `RECAPTCHA_MODE=off`, `RECAPTCHA_LIVE_ENABLED=false`, `RECAPTCHA_SCORE_SITE_KEY=disabled`, `RECAPTCHA_CHALLENGE_SITE_KEY=disabled`, `RECAPTCHA_ALLOWED_HOSTS=disabled`, `RECAPTCHA_THRESHOLD=0.3`, `RECAPTCHA_MONTHLY_LIMIT=1000`, `PRODUCTION_FUNCTIONS_BASELINE=not-deployed`.

No pilot UIDs are stored. A future Learner pilot needs a separately approved backend baseline and a private UID configuration mechanism. No provider credentials, OAuth client secrets, admin keys or tokens belong in `VITE_*` or these Variables.

`PRODUCTION_CONFIG_SHA256` pins the exact ordered configuration values. Syntactically valid substitutions fail this comparison. `PRODUCTION_SOURCE_CONTRACT_JSON` pins all frontend/backend files consuming environment variables, from the inspected local source contract. Additions, deletion or modification require review; CI never refreshes the contract itself. The contract is intentionally conservative: even unrelated changes in a consumer file require review and renewal. It is a source/configuration guard, not protection against a trusted administrator deliberately changing both the workflow and its baselines.

## Preparation and release

`production-config.yml` runs guard tests on its pull requests. Only main may use the production Environment. Manual dispatch or a scoped main push checks all values and source parity before installing packages or building. Vite builds through its JavaScript API with `configFile: false`, an empty temporary `envDir`, production mode and explicit process env values. Local `.env*`, Vite `define` overrides and repository-config plugins cannot replace that configuration. Existing development and verification workflows are preserved.

The artifact contains Hosting files, hashes, commit/config/source-contract identities, and an inactive `functions.env.satsuniccode` template. The latter demonstrates runtime transport; runner env alone does not configure Functions. No Functions deployment is admitted by this baseline.

There is **no deployment command**, deployment credential, release publication or automatic promotion in this workflow. The existing full-product readiness gate remains unchanged and blocks full release. A future approved deploy workflow must depend on successful configuration preparation plus product readiness, consume this exact immutable artifact, verify the manifest/config/commit before deployment, inject backend runtime configuration through Firebase's supported mechanism, and read back provider configuration. It must never rebuild or accept an unrelated artifact. No claim is made that this change controls manual deployments outside that workflow.

## Updating a value

1. Verify the intended provider identity and approved feature state without reading secret payloads.
2. Review the source contract and the complete proposed configuration. Do not derive authority from a local `.env` or a failed workflow.
3. Update individual Environment Variables and their independent baseline digest together; read back all values. Partial updates intentionally block preparation.
4. Review and renew the source contract if env-consumer files changed. A new backend baseline or App Check/reCAPTCHA activation also requires changing the explicit admission policy in the guard under an approved plan.
5. Run guard tests, failure-path checks and production preparation. Preparation success alone is not deployment approval or full-product readiness.

Rollback: restore the prior verified variables/contract or revert this PR. Production was not changed. Retain the explicit release blocker until all required evidence is current.

References: [GitHub Variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables), [Vite build API](https://vite.dev/guide/api-javascript.html), [Firebase runtime configuration](https://firebase.google.com/docs/functions/config-env).
