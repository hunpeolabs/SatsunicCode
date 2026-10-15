# Hạ tầng cloud và môi trường

### Desired configuration trong repo

| Resource | Khai báo | Điều đã biết / chưa biết |
|---|---|---|
| Firebase project | .firebaserc | production `satsuniccode`, local `demo-satsuniccode`; không có staging alias được khai báo |
| Hosting | firebase.json | SPA rewrite về index.html; output apps/web/dist; nosniff, no-referrer, DENY frame |
| Functions | firebase.json + index.ts | Node 22, codebase default; callable options us-central1, maxInstances 2 |
| Firestore | firebase.json | Rules + indexes file; vị trí database, edition, backup chưa xác minh |
| Auth | web/firebase.ts | Browser session persistence; production web config fail nếu thiếu API key/appId |
| Storage | firebase.json, storage.rules | Bucket qua build env; private assets do server mediation |
| RTDB | database.rules.json | Cấu hình có nhưng read/write đều false; không vẽ collaboration đang chạy |
| App Check | web/firebase.ts + handlers | reCAPTCHA Enterprise provider khi có site key; callable production enforceAppCheck |
| GA4 | analytics.ts | Production + hợp lệ G-ID + reviewed flag + consent + route allowlist |
| Vercel Sandbox | execution/vercel-sdk.ts, vercel-transport.ts | SDK 3.8.0 declared/pinned; identity/START/capacity helpers có source; qualified composition chưa hoạt động |
| Gemini/Genkit | gemini-provider.ts + index.ts | Provider source tồn tại; exported flow unavailable |

Không tìm thấy Terraform/Kubernetes/VPC/load balancer tự quản trong phạm vi khảo sát. Không tự thêm subnet, Cloud SQL, Redis, Pub/Sub hay cluster vào as-is.

### Local topology từ firebase.json

Auth 9099; Firestore 8080; RTDB 9000; Storage 9199; Functions 5001, bind 127.0.0.1. Vite có lệnh host localhost; `dev:google` pin 5173. Các port là **config**, không chứng minh runtime đang chạy. Không restart/reseed môi trường chia sẻ.

### Feature activation

`STUDIO_ENABLED`, `COMMUNITY_PROGRESS_ENABLED`, `LEARNER_PROGRESS_ENABLED` là server-side gates; riêng năm Profile/My Progress APIs dùng LEARNER_PROGRESS_ACCESS_MODE closed/pilot/public, Google Auth + App Check; legacy caller vẫn pilot; `RECAPTCHA_MODE` có off/observe/enforce. Browser VITE flags được đóng gói build; thay env cloud không tự thay static bundle. App Check token và risk assessment nghiệp vụ là hai kiểm soát khác nhau.

### Cloud inventory cần bổ sung trước go-live

Owner cần readback IAM/service identity, enabled APIs, actual deployed function options/revisions, bucket policies, database location/index readiness, Auth authorized domains/providers, Hosting release hashes, secret binding và expiration. Chỉ ghi tên cấu hình, không ghi giá trị secret. [Runbook](10-operations-release.md) mô tả gate tiếp theo.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
