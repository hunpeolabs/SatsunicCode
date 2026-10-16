# Google OAuth canonical JavaScript origin delta v1

Concrete prerequisite gap verified in authenticated Google Cloud UI and matched to the only public clientID in the current candidate. Readback: docs/evidence/first-production-release/google-oauth-javascript-origins-readback.json.

Target project satsuniccode, existing Web application client295420145391-vhal6oenlu1tjd86ue61rperlnc9h4a5.apps.googleusercontent.com. Append exactly https://feedcode.me to Authorized JavaScript origins. Existing five origins: http://localhost; http://localhost:5000; https://satsuniccode.firebaseapp.com; https://satsuniccode.web.app; http://localhost:5173. Existing redirect URI https://satsuniccode.firebaseapp.com/__/auth/handler remains unchanged. No scopes, clientID, client secret, branding, audience, user roles or other configuration change.

Before Save, re-read exact origins and redirect URI. If they differ from reviewed baseline, stop and reconcile concurrent edit. Enter one new origin, verify exact field bytes and preservation, then Save once only. If result is unknown, read back; do not blind-repeat. Reload normal config screen and verify exact six origins and original redirect. Record only non-secret origin/client metadata. Do not read client-secret values or tokens.

User intent to fix OneTap/release exists; browser confirmation policy separately requires action-time confirmation for expanding a security-sensitive trusted-origin set, even with earlier general approval. Mutation remains NOT_RUN pending this exact confirmation.

Rollback, if needed, is a separately authorized removal of only the newly appended origin; never replace the complete client. Config readback does not certify login. After exact Hosting/Functions release, test normal OneTap and explicit popup, cancel/retry, designated actor auth persistence, AppCheck and Studio authorization without bypass.

Execution completed after direct action-time reply call_b88a9a9a73b649f0a919c43366e62873, independently verified using root read_thread. One Save only; fresh provider UI reload verifies six exact origins and original redirect. Evidence google-oauth-origin-append-readback.json. Previous pending status is historical; current configuration delta VERIFIED. Actual sign-in remains NOT_VERIFIED.
