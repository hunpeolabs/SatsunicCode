# Thiết kế tổng quan

### Kiến trúc chính

SPA React/Vite chạy trên browser, Firebase Hosting phân phối `apps/web/dist`. Browser gọi Firebase Auth, đọc Firestore/Storage theo Rules, và gọi HTTPS callable cho nghiệp vụ nhạy cảm. Functions dùng Admin SDK nên **bỏ qua Rules**; mỗi handler phải tự xác thực actor, grant/scope, schema, revision, quota và receipt.

`packages/contracts` giữ Zod contract; `packages/domain` giữ logic thuần, catalogs, policy và transition. Hai thư mục được import bằng relative source paths; root npm workspaces chỉ khai báo `apps/web` và `functions`. Không suy ra chúng là các microservice riêng.

### Khối chức năng

| Khối | Entry/source | Trách nhiệm và trạng thái |
|---|---|---|
| Web shell | App.tsx, session.tsx, i18n.tsx | Routing, session, lazy page, theme, VI/EN |
| Learning | pages, hooks, domain/learning.ts | Roadmap, nội dung phiên bản, hoạt động và gợi ý |
| DSA | pages + studio-dsa.ts + execution modules | Editor/publication có code; callable chạy code vẫn unavailable |
| AI Builder | domain/ai-builder-catalog.ts, web pages | Nội dung học/lab; không đồng nghĩa AI runtime trực tiếp |
| Community | community.ts, domain/community.ts, compensation.ts | Gửi/duyệt contribution, logo và aggregate |
| Learner | progress.ts, learner-profile.ts | Profile, self-report, dashboard; có activation gate riêng |
| Studio editorial | studio.ts, domain/studio.ts | Soạn, duyệt, xuất bản bản công khai bất biến |
| Studio management | studio-*.ts | Project review, support, assets, imports, team, site, audit |
| Ask | index.ts, gemini-provider.ts | Export streaming callable đang ném unavailable; provider tách riêng |
| Execution | execution/*, dsa-callables.ts | Versioned handlers + empty registration; Vercel 3.8.0 implementation in progress, public activation NOT_READY |

### Đường dữ liệu

Public reader dùng projection công khai, không đọc draft authoring. Sensitive mutation đi callable → transaction → canonical record + receipt + audit. SDK write chỉ có những ngoại lệ owner nhỏ được Rules cho phép như bookmarks/drafts. Storage private asset dùng mediated reader; không giả định staff có SDK quyền đọc mọi file.

Các biểu đồ tách context, deployment, component, trust boundary và lifecycle để không dồn toàn hệ thống vào một sơ đồ khó đọc.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
