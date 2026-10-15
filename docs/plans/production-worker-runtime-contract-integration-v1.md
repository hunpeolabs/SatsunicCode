# Exact DSA worker runtime contract integration

Status: IMPLEMENTED_WITHIN_EXISTING_APPROVED_PRODUCTION_INTEGRATION_SCOPE; application deployment NOT_RUN. Direct human “continue” after the linked failing job and earlier deploy-all instruction preserve authority; root independently confirmed this contract repair is within scope.

## Verified trigger and impact

Exact published production candidate db5ea8b3cee0e4b766a10361417cdb6e8f1728d6 has 76 actual compiled function endpoints. Running the same runtime validation used by packageCandidate finds exactly two mismatches: dispatchDsaExecutionV1 has release-runner-runtime@satsuniccode.iam.gserviceaccount.com, minInstances0/maxInstances2/concurrency1; recoverDsaExecutionsV1 has that same dedicated principal, min0/max1/concurrency1. The other 74 endpoints satisfy the existing common release-runtime/min0/max2/concurrency2 contract.

The application worker declarations were previously reviewed. Packaging and artifact verification still assume every endpoint uses the common profile. Removing validation or coercing the application workers to the common identity would defeat the retained deployment safety boundary. Manual prepare run38685726361 completed with retained quality SUCCESS and package failure; no deploy ran.

## Smallest proposed correction

CI owns scripts/release/runtime.mjs, package.mjs, core.mjs, provider.mjs and focused release tests. No application worker, IAM, credential, Rules, resource admission or provider configuration change.

1. Select an immutable runtime contract by exact function export ID. Only dispatchDsaExecutionV1 and recoverDsaExecutionsV1 select their respective existing dedicated worker identity and scaling. All other IDs retain the common runtime profile.
2. Package actual compiled endpoints only after validating their ID-bound profile. Write that exact validated profile into the manifest; do not replace it with the common constant.
3. Verify manifest runtime by the same function ID. An unknown export cannot select a dedicated worker profile. Swapped worker profiles, mismatched principal, higher limits, or arbitrary runtime objects must fail. Common exports retain the existing compiled-source-bound contract.
4. Bind provider runtime readback to the expected manifest function ID, principal and scaling. Keep dedicated build identity, compiled-source provenance, closed flags, signed admission and every other existing gate.
5. Add focused positive and negative checks for both actual workers, common functions, unknown-ID impersonation, profile swapping, wrong principal and altered limits. Re-run existing runtime/manifest/provider/release contracts and actual 76-endpoint check. Validate current build/types/security before publishing one reviewed successor candidate.

## Operational sequencing

Current main is already db5ea8b; do not rewrite it or silently treat a successor as the same approved SHA. A successor requires reviewed exact source hashes, normal fast-forward publication, newly reviewed expiring exact-revision pins, current retained CI, immutable artifact/payload, and signed bootstrap proof. Preserve old run outcomes and deferred E2E evidence; no false acceptance. Do not dispatch a new deployment while this contract is unresolved.

## Authority and review

This is a concrete change-impact plan under the existing production CI integration scope. Existing scope mapping was confirmed by root after the direct human continue; independent scoped review has passed code inspection and focused tests. The attempt to send this finding to the coordinator failed because automatic approval review hit a usage limit; it was not delivered and was not rejected as unsafe. Do not route around that failed messaging check.
