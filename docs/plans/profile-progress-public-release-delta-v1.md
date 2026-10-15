# Profile/My Progress — public access delta v1

Status: **PLAN_READY_FOR_REVIEW · PUBLIC_ACCESS_EXPANSION_NOT_APPROVED · PRODUCTION_NOT_READY**.
Scope của tài liệu: lập kế hoạch; chưa sửa application, test hành vi, configuration, Rules, runtime hoặc deploy. Baseline: HEAD `6af34c133f01e566d25f0cd0142cc2e4c3eea3df`, branch `hunpeolabs/combined-release-20261013`, ngày 2026-10-14. Worktree đang có thay đổi của nhiều owner; HEAD không đại diện toàn bộ source hiện tại. Hash appendix mới là snapshot của các file đã đọc.

## 1. Kết quả cần đạt và ranh giới approval

Cho phép người dùng Google thông thường lưu/khôi phục hồ sơ và tiến độ riêng, không phải thêm từng UID vào pilot. `public` nghĩa là mở tính năng cho Google accounts đủ điều kiện; hồ sơ/tiến độ vẫn riêng theo owner, không có trang công khai hay anonymous access.

Approval [Vercel/Firebase migration v1](feedcode-vercel-firebase-dsa-release-v1-approval.md) cho phép migration/qualification/release trong phạm vi đã duyệt. Nó không duyệt mở Profile ngoài pilot. Quyền commit/push/private repository và first release trước đó không thay thế review cho access-expansion delta này. Coordinator đưa tài liệu vào release packet để xin approval trực tiếp; peer request chỉ cho phép planning.

Áp dụng [change-impact-plan](../../.ai/skills-src/change-impact-plan/SKILL.md): “Implementation must not begin until explicit developer approval is provided.” Implementation chỉ bắt đầu khi có approval gắn với hash tài liệu này, exact file/hunk ownership và điều kiện qualification. Public activation cần quyền tương ứng và tất cả release gates đạt. Không tự suy ra quyền tăng ngân sách hoặc xóa dữ liệu.

## 2. Repository evidence và hiện trạng

Repository Intelligence Gate đã chạy: **DEGRADED**, CodeGraph và CocoIndex đều Stale/health Passed; không refresh hoặc cài thêm tool. Đã dùng CodeGraph → CocoIndex → bounded `rg` và source reads. Structural conclusions được kiểm tra lại trong source; không tuyên bố full-repository impact coverage. Không có linked issue được xác minh.

Stack quan sát từ manifests: TypeScript, React/Vite web app, Firebase Functions/Admin/Firestore, Node 22 target; Vitest, Rules tests và Playwright. Matching profiles: universal, typescript-javascript, web-app, api, database, concurrency; infrastructure/devops cho phần CI companion. Product-content/visual/motion dùng khi nghiệm thu lại các trạng thái UI chịu ảnh hưởng. Dependencies và runtime manifests đang do CI owner quản lý; delta không đổi phiên bản.

| Source/symbol | Fact đã kiểm tra |
| --- | --- |
| `functions/src/learner-access.ts`: `learnerActor`, `pilotUids`, `learnerOptions` | Production yêu cầu verified Firebase UID, provider `google.com`, App Check, enabled đúng `true`, pilot JSON hợp lệ 1–5 unique UID và membership. Guest/anonymous/non-Google bị từ chối. App token verification thuộc onCall SDK; `request.app` presence check không thay thế validation token. |
| Cùng file: `admitLearnerRead` | Counter CAS theo UID, 60 reads/UTC minute, tối đa 16 version-precondition attempts; lỗi counter/storage/contended exhaustion đóng admission. |
| `functions/src/learner-profile.ts`: `getLearnerProfile`, `changeLearnerProfile`, `learnerQuota` | Schema/owner/CAS/receipt giữ private profile; quota mutation 60/min/UID dùng chung với progress. Receipt replay cùng ID/payload trả ACK trước CAS/quota. |
| `functions/src/progress.ts`: `getLearnerDashboard`, `getLearningProgress`, `changeLearningProgress` | Ba callable progress dùng cùng actor; self-reported practice không tạo trusted Accepted/verified grading. Dashboard/day/event queries bounded. |
| `functions/src/index.ts`: `requireLearner` | **Còn bốn caller ngoài scope**: `enrollRoadmap`, `getNextActions`, `createSubmission`, `createRun`. Đổi public trực tiếp trong actor chung sẽ mở rộng admission của chúng. `getNextActions` cũng dùng `admitLearnerRead`: counter hiện được dùng bởi bốn read endpoints, gồm ba learner reads. |
| `apps/web/src/features/learner/api.ts` | UID fencing; request ID theo owner/callable/payload; uncertain ACK giữ ID cũ; bounded 50 pending IDs là capacity, không phải quota/minute. |
| `firestore.rules`: `owner(uid)` | Kiểm tra auth UID, không kiểm tra sign-in provider. Learner records owner-read/client-write-denied; receipts/counter client-denied; bookmarks/drafts có owner direct-write paths riêng. |
| `scripts/production-config.mjs`, `config/production-config-contract.json` | Release config/digest và environment consumer contract chưa chứa access mode mới. Prepare/bootstrap yêu cầu backend closed; automatic admission cần policy/evidence riêng. |

Flow hiện tại: Google UI → Firebase callable/App Check SDK → actor/pilot admission → strict schema → read admission hoặc receipt/CAS/mutation quota → owner records → UID-fenced UI. Root cause audience blocker là **gate server chủ đích**, không phải Google button hay route transition. Chưa đọc lại live deployed configuration trong lượt planning này; production runtime/persistence vẫn **NOT_VERIFIED**.

Chế độ này không điều khiển direct Firestore paths. `closed` không thu hồi owner reads, bookmarks hoặc drafts; rollback không phải xóa dữ liệu. Không được mô tả mọi anonymous/non-Google direct owner path là bị deny bởi Rules hiện tại. Muốn đồng nhất provider policy cho direct paths cần Rules/Auth delta riêng.

## 3. Đề xuất nhỏ nhất: mode explicit, scope chỉ năm callable

Thêm server-only `LEARNER_PROGRESS_ACCESS_MODE`, nhận chính xác `closed`, `pilot`, `public`. Giữ `LEARNER_PROGRESS_ENABLED` làm master admission gate của mỗi revision và giữ `LEARNER_PROGRESS_PILOT_UIDS` với validation hiện có. Không thêm `VITE_` flag, client UID list, API/schema field hoặc frontend authorization.

**Không thay mặc định của actor chung.** Đề xuất chữ ký nội bộ `learnerActor(request, accessScope = "legacy")`, với trusted server scope `"profile-progress"`. Chỉ năm handler sau truyền literal scope này: `getLearnerProfile`, `changeLearnerProfile`, `getLearnerDashboard`, `getLearningProgress`, `changeLearningProgress`. Scope không lấy từ request body; giá trị scope lạ fail closed. Bốn caller qua `index.ts/requireLearner` vẫn dùng mặc định legacy và giữ enabled + valid pilot list + membership như hôm nay.

Auth/valid UID/non-anonymous/production Google/App Check checks luôn chạy trước config và trước persistence. Emulator giữ bypass production activation/App Check như hiện tại, không dùng để chứng minh public production admission. Không sửa learnerOptions region `us-central1`, production enforcement hoặc maxInstances 2.

### Mode truth table — chỉ scope `profile-progress`, ngoài emulator

| Enabled | Raw mode | Pilot list | Effective mode / kết quả sau Auth + App Check |
| --- | --- | --- | --- |
| Không đúng `true` | Bất kỳ | Bất kỳ | `closed`; không business reads/writes |
| `true` | `closed` | Bất kỳ | `closed` |
| `true` | `pilot` | Hợp lệ | Chỉ members; outsider bị `LEARNER_NOT_ENABLED` |
| `true` | `pilot` | Thiếu/sai/oversized | `closed` |
| `true` | `public` | Bất kỳ | Mọi verified Google + valid App Check account; không kiểm tra membership |
| `true` | Unset (`undefined`) | Hợp lệ | Legacy-compatible `pilot`; không ngầm public |
| `true` | Unset | Thiếu/sai | `closed` |
| `true` | Empty, padded, khác case hoặc giá trị lạ | Bất kỳ | `closed`; không trim/coerce |

Public cố ý không dùng pilot list để giới hạn. Có thể giữ list server-only để quay lại pilot; malformed/missing list không cản public nhưng khiến pilot rollback đóng. Pilot list không được log/commit. Explicit closed chỉ đóng năm scoped callable; legacy callers vẫn theo cấu hình pilot hiện hành của revision riêng. Enabled false chỉ có hiệu lực khi revision/process tương ứng thực sự nhận giá trị đó; không coi env write là kill tức thời cho mọi deployed function.

Giữ typed terminal rejection `LEARNER_NOT_ENABLED`; config/activation denial không làm UI hiện Retry vô ích. Admission denial sau unknown ACK không chứng minh write trước đó thất bại: giữ same request ID và trạng thái uncertain cho reconciliation sau khi mở lại. Không đổi receipt lookup order để vượt gate khi closed.

## 4. Exact implementation boundary và ownership đề xuất

Chưa file/hunk implementation nào được nhận lane. Sau human approval, cần owner acknowledgement + source recheck trước sửa. Profile owner `01a132c4-7e68-7173-b67e-ef2ad3e79b25` chỉ đang sở hữu tài liệu này và ignored task-local planning receipts.

| Proposed edit | Exact responsibility | Owner/lane |
| --- | --- | --- |
| `functions/src/learner-access.ts` | Private mode resolver + scope branch trong `learnerActor`; preserve legacy/auth/options/UID/read CAS. Không sửa `admitLearnerRead`. | Profile; phối hợp Firebase owner trước protected hunk |
| `functions/src/learner-profile.ts` | Chỉ hai `learnerActor(request, "profile-progress")` call sites; giữ transaction/profileValue/learnerQuota. | Profile; hunk handoff trước sửa |
| `functions/src/progress.ts` | Chỉ ba actor call sites; giữ schema/calendar/status/receipts/queries. | Profile; không chạm trusted DSA progression |
| `tests/unit/learner-access.test.ts` | Reset env mới; truth table, scoped opt-in, legacy regression, guards và no storage on denial. | Profile |
| `tests/integration/learner-profile.test.ts` | Regression owner/CAS/receipt/concurrency/quotas và dual-account data. Emulator proofs được ghi riêng. | Profile; serialized emulator lane |
| `tests/rules/learner-profile.test.ts` | Owner A/B và private client-write/counter/receipt denial regression; không thay Rules policy. | Firebase owner `01a132c1-7376-7e51-b299-10c5d80388da`; handoff exact test hunks trước mở rộng |
| `tests/e2e/profile.spec.ts`, `tests/e2e/progress.spec.ts` | Public/closed/account-switch/pending fixture assertions nếu thiếu; giữ offline/tab regression. | Profile; browser lane phối hợp DSA UI owner |
| `docs/community-progress-operations.md` | Modes, scoped/legacy/direct-path semantics, Google restriction, read counter bốn consumers, rollout/rollback và costs. | Profile |
| Task-scoped content review/release evidence | New candidate hashes, all states, real cloud A/B, privacy-redacted results và review cycles. | Profile; cloud lane sau qualification authorization |

**CI companion bắt buộc, CI owner `01a13a2d-2c91-7ce2-8815-d8fcb5ce9d7c`:** `config/production-config-contract.json` thêm consumer env; `scripts/production-config.mjs`/`scripts/production-config.test.mjs` bind mode trong validated server configuration/digest; applicable `config/release-policy.json`, `scripts/release/` manifest/admission/readback và `tests/release/` cập nhật exact scoped five-callable policy/proof. CI chốt exact file/hunk list trong companion packet trước edit; Profile không sửa vùng này. Missing public mode phải làm public-release gate fail, không chấp nhận prepare/bootstrap closed như public acceptance. Pilot UID values vẫn chỉ nằm server/operator store, proof dùng opaque references thay UID. Không broaden config allowlist hoặc flags khác để gate pass.

Out of scope: `functions/src/index.ts`, release runtime identity, Auth providers, client Firebase config, App Check bypass/debug tokens, Rules/index changes, contracts/schema/API names, quota/CAS algorithms, database migration/backfill/TTL/delete, new dependencies/locks, DSA provider/runner/verdict, Community/Studio/Ask AI/AI Workspace, UI rebrand/animation rewrite. Backend DSA owner `01a13a75-ffc0-7722-8c0b-8dc918023727`; UI DSA owner `01a1386c-0d32-7761-9a1b-290a9690d0bb`; coordinator `01a13ad5-10ac-7082-a3c8-64cbd977d627`.

Runtime lanes lúc planning: **không acquire**, không build/test/CPU/emulator/browser/provider lane; không restart/reset/reseed shared runtime. Sau approval: serialized Functions/typecheck/test, riêng pp-* fixtures, browser ownership rõ; CI duy nhất packaging/deploy/config. Không commit/push peer WIP hoặc phát hành từ hash snapshot đã drift.

## 5. Dependency, compatibility và non-functional impact

- Request/response/error names và private path/schema giữ nguyên; client không biết server mode. Old client vẫn hoạt động khi admitted; old function revision vẫn pilot-only. Không có data migration hoặc storage cleanup. Không introduce listener/timer/background worker mới.
- Public mở số UID có thể ghi/read. Giữ 60 reads/min/UID qua admission counter (ba scoped reads + legacy `getNextActions`), 60 profile/progress writes/min/UID, bounded queries/transaction effects và maxInstances 2. Không mô tả quota mutation này là áp dụng cho enrollment/bookmarks/drafts/DSA execution.
- Các giới hạn trên **không phải global hard cost cap** cho Functions/Firestore/App Check hoặc direct reads/writes. Receipt/event growth và số accounts có thể tăng. Runner USD100/month và qualification USD10 trong migration approval không tự cấp ngân sách learner services.
- Public go-live cần owner xác nhận spending envelope riêng, alert/monitoring thresholds, storage/retention/support/incident owners và cost admission strategy. Nếu yêu cầu hard global cap chưa có, lập bounded cost-control delta riêng; không giả budget alert là enforcement. Không xóa history để giảm chi phí.
- Giữ concurrency/retry/idempotency boundaries; corruption/transport/admission failure không chuyển thành default profile, zero progress hoặc durable-success ACK. No raw profile/email/UID/code/token/body/pilot-list logs; existing action/outcome/duration/partial-state signals được kiểm chứng khi qualification.
- Region/cohort expansion có thể tăng latency/contended counter failures. Đo request-to-durable-ACK và reload separately, p50/p95, route-transition traces ở production build; không gọi emulator/poll timings là cloud E2E. Không chuyển Functions/Firestore region trong delta.

**Full-product dependency còn mở:** `apps/web/src/features/DsaRoadmap.tsx` và `Roadmap.tsx` vẫn gọi `enrollRoadmap`, legacy pilot-gated. Năm scoped calls có thể public thành công trong khi enrollment của ordinary account bị deny. Coordinator + DSA/Firebase owner phải quyết định và nghiệm thu enrollment với quota/cost/owner plan riêng. Không âm thầm opt-in enrollment thiếu mutation quota, hoặc downgrade full-product release thành pilot. Trusted Accepted → verifiedProgress là proof riêng của backend/UI DSA; self-reported My Progress không thay proof đó.

## 6. Required verification — tất cả implementation/cloud cases hiện NOT_RUN

| Layer | Required acceptance và negative cases | Giới hạn bằng chứng |
| --- | --- | --- |
| Unit production branch | Truth table; valid public outsider; pilot outsider denial; master disabled; invalid/unset modes; strict scope opt-in; all four legacy callers giữ pilot semantics, public mode không bypass default actor. Guest/invalid UID/anonymous/password/custom/GitHub/missing provider/missing app denied trước storage. MaxInstances/AppCheck unchanged; Community remains independent. | Synthetic `request.app` chứng minh branch, không chứng minh valid App Check token. |
| Callable/contract | Verify đúng năm literal scoped actor sites và không caller khác opt-in; schemas reject forged UID/role/accessScope, invalid cursors/resource/status. Read/mutation 60th vs 61st boundary, cross-call shared counters, corruption/storage/CAS exhaustion, same-ID replay/conflict/unknown outcome và concurrent profile+progress. | Emulator bypass production mode/provider restrictions; ghi riêng source/unit/SDK evidence. Không cần đổi public contract. |
| Rules regression | A own data reads, B cannot read/write A; learner writes/receipts/counters client denied; bookmarks/drafts giữ existing owner semantics. Include auth-null denial và distinct owner/provider fixtures đúng Rules policy. | Không claim Rules hiện có enforce Google provider trên mọi direct path. |
| Browser local | Existing Profile/Progress fixtures + offline Saved/Submissions recovery; loading/empty/partial/denied/uncertain/conflict/rate-limit/capacity, stale response/account switch, reload/new session; no private data flash/optimistic durable success. | Injected auth/callable fixtures không phải real Google/cloud proof. |
| Real public cloud | **Hai human-authorized Google accounts A/B đều ngoài pilot list**; production App Check verified, exact five deployed revision/config digest public. A edit/save/server ACK/revision/reload/new session; practice self-report/day/streak/timezone/calendar/events bounded/pagination. B own defaults/data, cannot read/write A; switch B→A restores A. Verify all five, logout/expired session/no signed-out private data. | Hai pilot accounts hoặc old cloud screenshot không đạt public acceptance. Fresh candidate/source/config/runtime/proof binding bắt buộc. |
| Cloud negatives | Guest/missing/invalid App Check rejected by SDK; expired/non-Google/anonymous tokens denied where safely available; forged selectors/cross-owner/private direct writes denied; retry/replay/closed during unknown ACK/re-enable reconcile same ID. | Không enable thêm Auth provider hoặc bypass challenge chỉ để chạy case; unavailable cases BLOCKED, không coi unit thay live. Không copy token/credential vào chat/artifact. |
| Capacity/operations | Bounded read/write quota probes/concurrency, dashboards/log visibility, failed-query sections không thành zero, scoped closed/pilot/public readback, rollback rehearsed. | Production probe volume/cost/test accounts cần exact authorized reservation; không flood endpoints hoặc xóa QA production records. |
| UX/content/motion | VI/EN, light/dark, desktop/mobile 390, keyboard/focus, zoom/reduced motion. Profile/Progress/Saved/Submissions tab transitions consistent, interrupted rapid clicks không stale pane/long-task spike; production trace + in-context captures. | Không thêm arbitrary latency threshold hoặc claim “không lag” chỉ từ passing tests. DSA browser lane phải nhường trước. |

Commands dự kiến sau lane approval: `npm run typecheck`; focused `npx vitest run tests/unit/learner-access.test.ts tests/unit/learner-profile.test.ts`; integration/Rules theo existing configs trong namespace riêng; `npx playwright test tests/e2e/profile.spec.ts tests/e2e/progress.spec.ts` trên configured three browsers; CI production-config/release tests và exact production artifact build. Không chạy manifest `test:rules`/emulators wrapper nếu nó sẽ restart/load Rules/reseed shared instance. Chốt config/ports/cost tại lane handoff, không đoán command live.

Product Language Gate khi implementation/activation nghiệm thu: inventory các unchanged nhưng affected terminal/pending states trong `StateNotice`, Profile/Progress/Saved/Submissions; hoàn thành current [product-content template](../../.ai/templates/product-content-review.md), từng principle Purpose, Agency, Responsibility, Familiarity, Flexibility, Simplicity, Craft, Delight + web platform fit. Copy hiện có `LEARNER_NOT_ENABLED` không hứa saved success/recovery chưa có. Không có user-facing string edit trong planning này; historical screenshots/reviews không thay current rendering proof.

## 7. Rollout, readback và rollback

1. Human approve hash/scope/cohort/cost conditions; acquire exact owner hunks. Recheck snapshot, update evidence if peer drift; implement smallest approved scope + CI companion. Run focused checks, content review và mandatory fresh final-review cycles; unresolved mandatory cases block release.
2. CI freeze combined source/client/server artifacts, runtime manifest/config digest, IAM/App Check/function inventory và rollback packet. Production project `satsuniccode`, current Firebase Hosting giữ nguyên; không tự tạo staging project. Initial deploy five scoped callables **closed**, verify deployment readiness/guard negatives and legacy endpoints unchanged; publish compatible reviewed client only under release packet.
3. Controlled pilot qualification với explicitly authorized accounts/cost; all five effective mode readback. Human login/MFA/Google challenge thực hiện trên browser, không yêu cầu email/password/MFA code trong chat. Sau pilot, muốn public acceptance phải dùng accounts ngoài list và authorized public revision/canary; pilot pass không đủ.
4. CI chuyển exact five to enabled true + explicit public sau gates. Env/config thay đổi đòi runtime revision rollout; không coi env file saved là đã activate. Mixed-revision window có thể trả denial: closed-first rollout, revision/config readback từng function, public canary rồi full A/B proof trước declare READY. Admission parser fallback không thay release admission proof.
5. Theo dõi callable denial/error/resource-exhausted/conflict/latency/partial-section signals, Firestore/Functions/App Check usage và cost/storage. Incident owner giữ rollback authority; không log personal payload. DSA/provider hoặc Community availability phải được kiểm chứng riêng.

Rollback ưu tiên CI deploy enabled false + explicit closed cho **đúng năm** functions; chờ revision readiness, đọc effective config và probe mọi endpoint denied trước declare closed. Warm/old revisions và in-flight writes có thể hoàn tất trước close, nên không hứa kill tức thời. Nếu quay về pilot: list phải hợp lệ, outsider denied, từng revision verified; public handler revision không nhận pilot config còn có thể admit.

Giữ receipt/history/profile/status data và compatible contracts; unknown ACK giữ original request ID để reconcile khi được admit lại. Presentation rollback không undo server write. Direct Firestore owner access/bookmarks/drafts vẫn theo Rules; muốn emergency revoke toàn bộ direct access cần separately approved operation/delta. Legacy endpoints/config không bị đổi bởi scoped deployment; master enabled flag chỉ đóng revision nào thực nhận nó.

## 8. Alternatives, risks và unknowns

| Alternative | Trade-off / decision |
| --- | --- |
| Chỉ giữ pilot 1–5 | Ít code, phù hợp qualification; không đạt ordinary-public learner acceptance. |
| Bỏ pilot khỏi actor chung | Ít dòng nhưng mở enrollment/next actions/legacy Run/Submit admission ngoài scope; **không chọn**. |
| Public scope explicit + legacy default | Thêm năm trusted literal call-site changes và mode branch; kiểm soát blast radius, giữ client/contracts/legacy behavior. **Đề xuất**. |
| Client-only public flag hoặc rộng Rules writes | Không enforce backend/private mutation integrity; **không chọn**. |

Risk **HIGH**: audience/authorization expansion và cloud/private-data assurance; giảm bằng server scope, Google/App Check/owner/schema/rates preserved, negative tests và fresh public A/B. Risk **HIGH**: multi-account costs/direct paths không có global hard cap; gate riêng spending/monitoring/admission quyết định. Risk **MEDIUM**: legacy/pilot fallback và mixed revisions/rollback; strict truth table, scoped manifest/readback và same-ID recovery. Risk **MEDIUM**: peer source/config drift; exact ownership + current hashes, không dùng HEAD đơn lẻ. Không có migration/delete nhưng immutable data/storage tăng khi mở public.

Verified facts: source gate/callers/quotas/Rules/config consumers ở snapshot. Assumption để review: public eligible cohort là mọi Google user có valid App Check; không public sharing, không mở providers khác. Unknowns: effective live revisions/config/App Check baseline, ordinary-account cloud write/isolation, exact learner budget/retention/incident owner, companion hunks CI sẽ chọn, enrollment/trusted-grading full-product readiness. Deadline 17–18/10/2026 là release target, không bypass bất kỳ gate nào.

## 9. Approval và handoff

Decision cần duyệt: mode truth table + server-only scope opt-in **năm callable**, exact Profile hunks/tests/docs và CI companion contract, bounded authorized qualification/rollout theo release authority hiện có. Nếu muốn mở enrollment hoặc đổi quota/Auth/Rules/cost controls: delta riêng trước edit. Approval phải ghi source-plan SHA, cohort/cost authority/owner, không dùng peer approval.

Planning artifact có thể review ngay. Implementation, public-account cloud acceptance, production configuration, rollout và fresh implementation review: **NOT_RUN/NOT_READY**. Không deploy/bật public trong lượt này; không tạo production data, không commit/push và không đổi repository visibility lại. Token usage/cost: **Unavailable**. Memory candidates: **None**.

## Appendix — source hashes tại planning snapshot

Source hash receipt và recheck dưới `.ai/local/profile-progress-public-release-delta-v1/`; không đưa personal account identifiers hoặc tokens vào evidence. Nếu file drift sau snapshot, rebind scope/test/release proof trước implementation, không overwrite peer changes.

Recorded UTC: `2026-10-14T16:44:32.711956+00:00`. Recheck against intake: drift in functions/src/index.ts.

| Path | SHA256 |
| --- | --- |
| `functions/src/learner-access.ts` | `1a840d6e9be54f67b7e745ce220de9675c497120f161c1c332a47e4af5aca182` |
| `functions/src/learner-profile.ts` | `ad5d42e28c95b016d1c5191cb85a5946413a9ff9721eb955e2b8b2a02db045ef` |
| `functions/src/progress.ts` | `c9679c6a6b3652d4a920f203c87c43591f19701a2f48093ea3479e3ce26a9c53` |
| `functions/src/index.ts` | `0001a5895473eed74b87244bc978ab0fc6ecb025000f257c0c8d928218991e80` |
| `apps/web/src/features/learner/api.ts` | `6b4121a00c0d26a38a23e2f034b7620517b02a8c54ea3dafd375bf88828a4d75` |
| `apps/web/src/features/learner/StateNotice.tsx` | `efc531fdd64022b6754f7d922c12c53c661d3680868e2fbc2b7ec2ad66716bce` |
| `apps/web/src/features/Account.tsx` | `f4ff20ff514e2c30f6bbcec6ad336e0dad5364353878b7624139bb441b088b37` |
| `apps/web/src/firebase.ts` | `1229765de9ccea4e1a2f6d65379a2b2f934549418de217354ee5aa36cbde3b47` |
| `firestore.rules` | `b9c2e189069e45d72d7fe2e0530c00082a22c39a8027f9cfa5e865bcfd1245bf` |
| `firestore.indexes.json` | `2fc6d45a72b473c5a9dce972772dc5438ecff71d68a43579e441a73b92523fab` |
| `tests/unit/learner-access.test.ts` | `a39aa1853336301440beec8dda970d3d58e03fb42492e04fdd10859b3dd88c5b` |
| `tests/integration/learner-profile.test.ts` | `e6eee474566e50f9b88e188fe152b1770a935ae17a431dc61e0ef8f161dd107a` |
| `tests/rules/learner-profile.test.ts` | `717cafaaad4272f321e4dbdf49d686a546a8c5b00b2f5a3d15b75253d5f2de7c` |
| `tests/e2e/profile.spec.ts` | `de913f2ca757b800e313423ae0a387d6cefcbe03a6443301da1326c1393b4a4b` |
| `tests/e2e/progress.spec.ts` | `3052309961684021aa155a1119ed7a4fcc98274d4445c208772333272f0ad5ed` |
| `docs/community-progress-operations.md` | `fb0da5513eda94fd7b3b540549a27615a4d82af31f3a00a8645949632636d36e` |
| `docs/plans/feedcode-vercel-firebase-dsa-release-v1.md` | `e0cd7854cad1e5863d69185474e058dcb8487f04f00d8ca4833fe24cbf951685` |
| `functions/src/release-runtime.ts` | `d6f9569a0eda4157b9d65c7b46bc0325667565ef598972020d12fd963aa26581` |
| `apps/web/src/features/DsaRoadmap.tsx` | `24c94da90f415cf63abe521251228e9472ec9aab363fc80827e4f4b75e9e9ec7` |
| `apps/web/src/features/Roadmap.tsx` | `bdf5dcb7ca1fab36e30613e0ffd4d40b929fd5aa05e1291f8321678191c06755` |
| `scripts/production-config.mjs` | `3f8676e8ad4047527a68f9ff63179623d93ff361e672578526b34b6649aad61b` |
| `scripts/production-config.test.mjs` | `f87043739c8783d11c6084abe78c82287b29b862331832fa80ca36d66002355f` |
| `config/production-config-contract.json` | `f18ef5618b6fbd2bd557ba439843f4aa7387608138b56ee8d84ac1353e9cb053` |
| `config/release-policy.json` | `b444bf0d4f8b07c26eeafb1d05e1f3ae39f2624fd8cd320346a605b91e460d17` |
