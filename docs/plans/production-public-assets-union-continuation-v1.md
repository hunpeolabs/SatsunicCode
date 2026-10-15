# Asset-compatible scoped production continuation

## Observed defect and authority

The human approved production release for all. CI and root identified a correctness defect before any application mutation: the candidate intentionally has no Hosting index.html, publicDiscovery reads the packaged shell, and 33 old immutable asset names differ from the new shell. Functions-before-Hosting could serve new references before assets exist. New-only Hosting would also remove lazy chunks used by already-open tabs. Run38794243284 was cancelled during quality checks, before cloud credentials/deploy.

## Exact candidate and asset contract

Prior verified application8451e68cb0faf896ce95d496a8f281abb124e893, payload6b27deb1a67e4551978a0d55cc16902a21780e739108955750f4d31b52bf66fe, artifact11991959885/digest1c23630ae94cb00db9ea739063aa563ad782030d7018e75430e661e00b0fb3a4. Reviewed successor59bd778cf2f63a7aa6f3f1aa0279aeba24e8aa45, payloadf70a4d18bdb4e5356cf10372e5e4fbb71003f0e38e37e1cc4a44179381399bbe, successful CI38793335608/artifact12000339432/digest5c7ec74fb8946e44ac5a6a3ad430675eab3eb4b983d67cd124d0a8519d9bf009.

Both verified manifests have123 public application files. Exact union156 files, retaining33 prior-only fingerprinted assets under hosting/assets/. No same-path content conflict exists. The only additional provider paths remain exactly __/firebase/init.js and __/firebase/init.json. No private discovery shell, arbitrary extra path, unverified prior asset or wildcard retention. Both sealed artifacts are reverified before deriving the list. Bind sorted union path/content hashes, retained list, counts and both payloads in the fresh typed signed intent.

## Implementation and ownership

CI owns scripts/release/hosting-retention.mjs (new pure strict union/workspace helper), provider.mjs (extract exact-list Hosting verifier while preserving existing wrapper), public-app-rollout.mjs (signed contract and safe order), focused tests and this plan. No product/app/Rules/index/IAM/runner changes. Root owns independent source/artifact review and the two existing E2E binding variables; CI remains sole app/cloud/main publisher.

1. Keep immutable candidate untouched; derive a disposable workspace containing new payload plus exactly33 old-only verified immutable assets. The new Hosting config must equal the old reviewed config and keep private shell ignored; reject same-path content conflicts and nonfingerprinted prior-only files before mutation.
2. Fresh preflight still verifies complete old76 backend/source/runtime/security, Rules/index and Hosting0e8c. Fresh two-hour signed intent binds new candidate, exact union contract and execution order hosting-assets then functions. Old closed bootstrap guards remain unchanged.
3. Persist intent, publish ONE union Hosting version first, verify exact156 public hashes plus2 managed files on canonical origin and provider inventory; verify backend snapshot unchanged. Record the exact staged version. On any uncertain outcome stop with durable journal and no retry.
4. Before Functions writes, re-read that Hosting still equals the recorded union version. Deploy the reviewed full76 single ZIP, with only3Studio/5Profile flags activated. Verify all76 source/runtime/environment and unchanged IAM/UID/ingress/worker routing/scheduler. Recheck unchanged Rules/index.
5. Final Hosting step is readback-only against the same version and exact union. Retain33 old assets for this release; no second publish or asset cleanup. Verify canonical anonymous routes and protected denial, then normal Google/AppCheck/Profile/two-actor content acceptance before tag/notes.

## Validation, failure paths and limits

Test exact union/count/hash, collision, unknown path, mutable/nonfingerprinted prior-only assets, duplicate entries, private shell exclusion, sealed source preservation, pre-existing version drift, union upload/readback failure, zero Functions writes before verified union, Functions failure retaining union, final same-version readback, and signed contract tampering. Run existing release tests and actual CI candidate compare. Provider metadata/local tests are not authenticated public acceptance. Existing financial holds and runner gates remain closed.

This is bounded retention of one explicitly pinned prior application, not accumulated history. Future releases must declare their own reviewed retention/cleanup policy. Retained old client code preserves loading compatibility; users need normal refresh to receive functional fixes. No unknown Hosting rollback or automatic destructive cleanup.

Implementation estimate20-30minutes, then existing CI/deploy time. Root technical plan review required before source edits.

## Root technical review

Technical implementation GO received under direct human release-all authorization. Cancellation38794243284 independently confirmed before the scoped cloud job executed. Final source and artifact review remains required before dispatch.
