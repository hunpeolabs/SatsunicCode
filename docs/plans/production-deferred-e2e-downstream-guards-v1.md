# Preserve downstream gates when approved browser E2E is deferred

Status: IMPLEMENTATION_AUTHORIZED within existing direct human release/E2E-deferral scope; root confirmed exact two-job repair. Provider execution remains gated.

Actual run38729897296 on a7888d845cb758e4ac8c686e30b8a4751f199871 completed quality and candidate successfully, but bootstrap-qualification was skipped. Policy logs prove RELEASE_MODE_BOOTSTRAP and deferred=true; exact dispatch intent stagequalify-bootstrap/payload6b27 is retained. No proof, Google federation, KMS signing or application deployment occurred.

GitHub documents skip propagation through dependency chains and an explicit always() conditional to override it: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs . Candidate already has this override because the approved E2E aggregate is skipped; bootstrap-qualification and production still inherit the default success() condition.

Smallest correction: prepend always() && !cancelled() and explicit needs.verify.result == success, needs.candidate.result == success, needs.policy.result == success to only bootstrap-qualification and production job conditions. Parenthesize and preserve each complete existing event/main/mode/stage condition. No changes to required quality, E2E waiver validation, artifacts, exact payload, signed admission, runtime, KMS, provider scopes or publication. A failed/skipped/cancelled retained prerequisite must still prevent proof and deployment.

CI owns the workflow and tests/release/workflow.test.mjs. Add focused condition contracts, run full release contracts and actionlint, obtain fresh independent review, then publish exactly this repair as a normal successor. Refresh only the exact successor revision pin under the existing fixed expiry. Verify newly generated candidate payload before exact qualification dispatch; no blind rerun of old SHA or claim that green means proof. Actual non-skipped proof/signature readback remains required before deployment.

This repairs the previously authorized exact-candidate manual E2E deferral flow within the direct human deploy-all/continue scope. It does not authorize permanent bypass, failed security checks, new IAM/VM, or unqualified learner execution.
