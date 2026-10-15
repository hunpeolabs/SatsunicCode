# VCR authentication: bounded read-only research

Date: 2026-10-14 (America/Chicago). Status: RESEARCH_COMPLETE; live authorization NOT_RUN; production NOT_READY.

## Conclusion

A repository-list 403 alone does **not** establish that the existing project-scoped PAT cannot use VCR. The installed CLI requires both team and project selectors and exposes a first-class project-token exchange. Neither source nor documentation establishes that this particular PAT is permitted to perform that exchange. No special permission-bypassing header was found in the inspected request path.

The coordinator reports successful exact-project GET/Sandbox listing, a VCR list 403, and an approved exact-repository/main/release-workflow OIDC policy. These are supplied context, **not independently verified provider facts in this review**. Different resource authorization checks cannot be treated as equivalent.

## Verified installed implementation

Read package code directly without invoking the CLI. Package root: `/private/tmp/first-release-vercel-cli/node_modules/vercel/`; package version: **64.0.2**. Minified files have long lines; offsets below are zero-based string offsets rather than misleading line references.

| File under package root | SHA256 | Evidence anchor |
| --- | --- | --- |
| `dist/chunks/chunk-DFVNL5ML.js` | `041cf2c75c506c1d50fd94fbf63ccdba31fb8ae3dac408488e970b8c4956a184` | offset 321: `baseQuery`; offset 603: repository endpoint |
| `dist/chunks/login-LGUJR7CK.js` | `68c7614fa9194b80169424a1f4c14d1e5848c3e37a2afda701eb87fa55454051` | offset 3593: project-token mint |
| `dist/chunks/chunk-4CDUQXUK.js` | `2feff9fe88b44bf8e0e0b7a96d3ec2dd22fcee3ae96334a5d60249f8414a3e2a` | offset 1200: scope resolution; 7962: password stdin |
| `dist/chunks/ls-MCI6TODA.js` | `f29037b62362d48c12aaea70b9db73c3fedfc6c756295d33f5721dc8972c720c` | offset 3888: ordinary `client.fetch(path)` |

1. **Repository selector:** the exact list route is `GET /v1/vcr/repository?teamId=<team-id>&projectId=<project-id>` (singular `repository`). Both selectors are emitted by `baseQuery`. Compare the previous sanitized request receipt with this shape before attributing its 403 to missing capability. This is a comparison recommendation; no request was sent. [Official paths source, lines 2–19](https://github.com/vercel/vercel/blob/main/packages/cli/src/commands/vcr/utils/paths.ts#L2-L19).
2. **Explicit target:** `--project` resolves inside the current team; without it the CLI uses the linked project. Missing team or denied project resolution fails before registry work. [Scope resolver, lines 41–131](https://github.com/vercel/vercel/blob/main/packages/cli/src/commands/vcr/utils/resolve-vcr-scope.ts#L41-L131).
3. **Exchange:** `vercel vcr login docker --project <project-id> --scope <team>` is the supported first-class shape. It POSTs `/projects/<project-id>/token`, with `accountId: teamId`, JSON body `{ "source": "vercel-cli" }`, then sends the returned token to the engine via stdin with username `oidc`. This proves a supported exchange exists, not that the current PAT can mint it. [Login source, lines 114–137](https://github.com/vercel/vercel/blob/main/packages/cli/src/commands/vcr/login.ts#L114-L137).
4. **Headers/query:** ordinary client authorization is Bearer authentication; `accountId` beginning `team_` becomes the `teamId` query parameter. No VCR-specific capability header occurs in the inspected list/login flow. [Client source, lines 541–578](https://github.com/vercel/vercel/blob/main/packages/cli/src/util/client.ts#L541-L578). Installed `chunk-KLH6NMWT.js` also contains this Bearer path (offset 13292).

Public `main` source is corroborating, mutable evidence; the installed-file hashes above bind the local observations.

## Documented alternatives and limits

The [VCR overview](https://vercel.com/docs/container-registry#authenticate-with-a-vercel-token) documents direct engine authentication using the existing PAT as password over stdin and the owning **team ID** as username. This differs from CLI-minted project OIDC (`oidc`, approximately 12 hours). It does not promise every project-scoped PAT has registry permissions. A REST listing denial and registry-protocol authentication are distinct checks; successful login still would not prove push authorization.

The [official GitHub Actions route](https://vercel.com/docs/container-registry/github-actions#how-it-works) uses `vercel/vcr-action/login@v1`, `id-token: write`, and a matching repository/workflow OIDC policy granting VCR read-write. It exchanges GitHub OIDC for a short-lived team-scoped token, authenticates the engine using the team ID, then logs out and revokes the token after the job. Use only the already-approved policy and exact workflow subject; do not broaden it or create a new PAT. Remote policy configuration and workflow publication were not checked here. A bounded current local search of `.github/workflows/release.yml` found no `vcr`, `oidc`, or `registry` references; this does not establish published-main state.

## Smallest next path for the authorized coordinator

1. Compare the prior list-request receipt against both exact selectors above. If already correct, retain the 403 as a permission failure for that operation; do not loop or guess headers/endpoints.
2. Prefer the existing approved GitHub OIDC workflow route once the exact candidate/workflow is published and its policy subject is verified. This avoids expanding the persistent PAT. CLI project-OIDC mint or direct PAT engine auth remain documented alternatives whose live permissions are unverified; none was attempted here.
3. Keep authentication, upload, and digest reconciliation as separate gates. After an authorized upload, inspect the exact project/repository tag/image and compare the returned digest with the sealed local OCI digest. A login or successful project GET is insufficient. The installed paths file provides project-bound tag/image inspection endpoints; prefer first-class CLI commands over hand-built API calls.
4. If correctly scoped operations or the supported exchange are denied, preserve the denial and escalate through the approved OIDC path/provider support. Do not infer a new broad token is necessary. Treat interrupted uploads as unknown until readback, not as grounds for a blind push retry.

## Review and scope receipt

Fresh review: selectors, exchange, authentication distinctions, credential-store side effects, failure boundaries, and claims checked against installed code and primary sources. PASS for this bounded research deliverable. CLI login can write engine credentials and, on a stale credential-store conflict, logout/retry once; therefore it was deliberately not executed in this read-only lane.

Only this report was written. No credential/config/secret reads, provider-account API calls, CLI execution, login, upload, installation, workflow/source/UI/fixture edits, or production action. Browser/emulator runtimes were not started. No application tests apply to a research-only Markdown report. Live PAT capability, OIDC exchange, upload, provider digest, runner qualification, and release remain NOT_RUN by this lane. Token usage/cost unavailable; no paid provider jobs initiated. Memory candidates: None.
