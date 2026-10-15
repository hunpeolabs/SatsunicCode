# Restore explicit Google sign-in for the public release

## Evidence and authority

The new public application is deployed, but real in-app and Chrome checks both leave Sign in on the same screen without an account chooser. The console reports FedCM rejection and repeated Google Sign-In initialization. Source routes the explicit button through a One Tap prompt and has no normal popup sign-in path. This prevents the two approved editorial actors from publishing the 450 approved DSA problems.

The human has explicitly requested fixing release failures, production/public access, and most recently “Release toan bo”. Implementing a working sign-in action through the existing Firebase Google provider is a necessary compatible repair under that authority. It does not authorize new OAuth scopes, identities, roles, token bypass, App Check bypass, or direct content seeding.

## Smallest implementation

1. Keep the existing Firebase project and Google provider. The explicit Sign in button must invoke the supported Firebase Google popup flow directly from the user's click, with normal account selection. Do not depend on One Tap/FedCM as the only explicit sign-in method. No extra OAuth scopes.
2. Cancel competing One Tap prompts before manual sign-in; prevent duplicate popup requests and stale cleanup from cancelling a new prompt. Preserve logout suppression and authenticated state from Firebase's actual auth observer. Automatic One Tap may remain optional when available; it must not block the explicit action.
3. Preserve the page and drafts on cancel/failure. Treat user cancellation calmly, expose a concise recoverable failure for genuine errors, and prevent duplicate clicks while pending. Keep VI/EN, keyboard access, accessible labels and existing Feedcode styling.
4. Scope source to existing Google sign-in/session/GoogleAction/OneTapController helpers and focused tests; no unrelated navigation, account permission or backend changes. UI lane prepares an isolated allowlist patch; CI remains sole publisher/deployer.
5. Validate the actual call path: explicit user click invokes one popup, One Tap unavailable does not prevent it, repeated clicks do not duplicate, cancel/error restores controls, success comes only from Firebase auth state, and sign-out suppression remains. Apply write-product-content and render changed states at narrow/wide VI/EN sizes. Typecheck/build and final independent review before integration.

## Release and acceptance

Integrate with the already-authorized minimal editorial activation once the current deployed application readback is finished. Preserve backend authentication, App Check, actor roles/expiry, editorial separation and quotas. Perform real Google sign-in for the designated accounts after deploy; a popup opening is not proof of successful auth/App Check. User-facing 2FA or explicit Google blocks must be handled through the normal flow, never bypassed.

Full E2E remains deferred by the human. No DSA execution admission or AI workspace activation is authorized by this repair. Root technical implementation GO is recorded for this concrete scope; no repeated human permission is needed for the compatible repair.

## Review correction: existing toast countdown contrast

The expanded actual-component scan found the existing `.satsunic-toast-time` countdown at 3.75:1 against the light toast background. The new fallback message uses that toast. Under the human's fix/full-public-release authority, extend the isolated UI allowlist only to this timer text color in `apps/web/src/styles.css`, choosing a project-consistent value that reaches 4.5:1 on the applicable light/dark toast surfaces. Preserve text, behavior, timing and layout. Rerun current focused accessibility checks and refresh the exact source packet. This reversible review fix needs no new production access or human approval. Do not broaden to unrelated style changes.

## Existing toast contrast repair addendum

Final expanded local scan found the existing .satsunic-toast-time light color #7b858e on white at3.75:1 (required4.5). Coordinator maps the minimal correction into existing human fix/release authority. UI additionally owns only this token in apps/web/src/styles.css: set light counter color to a verified >=4.5 value; preserve dark override, dimensions, timer and toast behavior. Verify actual warning/error component states in VI/EN390/1280 light/dark, retain axe threshold and refresh source seal. CI remains sole integration/deploy owner.

## Actual Firebase Auth domain repair

Read-only production configuration at 2026-10-15T18:38:59.870652Z confirms three existing authorized domains, including satsuniccode.firebaseapp.com and satsuniccode.web.app, but not feedcode.me. Evidence: google-auth-domain-readback.json. The explicit popup on the released canonical website would fail without this exact origin authorization. Within the human instruction to release the public website with working Google sign-in, CI (sole cloud writer) may prepare and apply the smallest Firebase Auth configuration delta: append exactly feedcode.me to authorizedDomains, preserving every existing entry and every other configuration field. Read current state immediately before mutation, reject unexpected drift from the reviewed packet, use updateMask=authorizedDomains, then read back the exact old set plus feedcode.me. No wildcard, subdomain, provider change, new scopes, new credentials, extra IAM or OAuth consent changes. A failed/unknown write must be reconciled before any retry. Root reviews the concrete before/after metadata packet/operator before application; no repeated human permission is needed for this necessary bounded configuration repair.
