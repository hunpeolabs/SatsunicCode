# Navigation / Google sign-in — implementation review

Date: 2026-10-13. Status: IMPLEMENTED / LOCAL_MATRIX_PASSED. Approval: `docs/plans/profile-progress-v1-navigation-approval.md` records the user's explicit delta approval. Historical standalone `profile-progress-v1-navigation.html` is a design preview only and is not app/provider evidence.

The real app keeps one LearnerLayout heading and navigation outside the child Suspense boundary across Profile, Progress, Saved, Submissions and Settings. Only resolved child content receives the same150ms ease-out opacity fade. Navigation stays interactive during a delayed cold module. Rapid route changes replace content without queued timers, exit delays or stale completion callbacks. Other workspace per-route lifecycle keys are preserved. No transform/blur/layout property is animated by this delta. Reduced-motion turns animation off; without CSS animation the content remains usable. No new library or persistent compositor hint is introduced.

## Current actual app evidence

- Manually inspected actual app at1280×900 and390×844, Vietnamese/light. Centered sign-in card, official multicolor G, readable short copy and46px button; no overflow. Saved `docs/evidence/profile-progress-v1-app-navigation-{desktop,mobile}.png`.
- Browser scenario delays the cold Account module, retains the original navigation DOM and baseline, rapidly selects tabs, dispatches multiple real clicks in one frame, verifies final route and back/forward, preserves keyboard focus, and tests reduced-motion/unavailable sign-in in place. Three-engine measurements/traces: `docs/evidence/profile-progress-v1-navigation-{chromium,firefox,webkit}.{json,zip}`.
- Chromium additionally uses4× CPU throttling. Recorded warm-navigation timings include test-driver overhead and are not an input-latency benchmark or a60fps guarantee. Startup long tasks are reported separately. Physical devices and assistive technology remain NOT_RUN.
- Guest matrix covers VI/EN, light/dark and390/768/1280/1440; centered card axis within1px, actual decoded Google asset, keyboard focus, axe and200% text-only scaling proxy. The learner action reserves symmetric horizontal clearance from the fixed Ask launcher so enlarged text can wrap without obscuring the label, target or focus ring. A bounding-box collision assertion covers every locale/theme text200 state. The proxy doubles computed text sizes without scaling icons or viewport; it does not represent an OS setting.

## Current copy and meaning

| Surface | English | Vietnamese |
| --- | --- | --- |
| Progress title/hint | Save your progress / Sign in to sync your learning. | Lưu tiến độ của bạn / Đăng nhập để đồng bộ việc học. |
| Profile title/hint | Your profile / Sign in to view and edit your profile. | Hồ sơ của bạn / Đăng nhập để xem và sửa hồ sơ. |
| Saved title/hint | Open your saved problems / Sign in to see your saved problems. | Mở bài đã lưu / Đăng nhập để xem bài bạn đã lưu. |
| Submissions title/hint | View your submissions / Sign in to see your submissions. | Xem bài đã nộp / Đăng nhập để xem bài bạn đã nộp. |
| Action | Continue with Google | Tiếp tục với Google |

One title, one sentence and one action explain the need for sign-in. Settings remain browser-local and usable without sign-in. Existing session readiness, real sign-in handler, unavailable-login feedback and route preservation remain intact. No fabricated login or provider outcome is added.

The custom button uses the [official multicolor G source](https://developers.google.com/static/identity/images/g-logo.png) without recoloring. Its styling is custom; full compliance with [Google Identity app-verification branding requirements](https://developers.google.com/identity/branding-guidelines) is NOT_VERIFIED. No font/SDK expansion was made for this real-logo scope. Runtime asset `apps/web/public/brand/google-g.png` displays at20px;46px white action, thin outlined border, Roboto/Arial14px fallback. The image is decorative to assistive technology; accessible button text names the action. No Google Sans or Google-rendered button claim is made.

## Review decision

All eight principles, applicable UI states, meanings and web-platform evidence are mapped in `profile-progress-v1-app-content-review.md`. That implementation review replaces the earlier prototype-only blocked assessment. Final product-language/motion gate: PASSED. Production/provider authentication remains outside this local UI handoff.
