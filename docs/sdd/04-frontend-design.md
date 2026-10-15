# Thiết kế frontend

### Routing và composition

`App.tsx` dùng createBrowserRouter, LanguageProvider → ToastProvider → SessionProvider; Shell chứa Suspense, header/footer, analytics/OneTap và assistant tùy route. Lazy route giúp chia bundle nhưng chunk failure cần PageFailure/feature recovery.

| Route family | Surface |
|---|---|
| /, /roadmaps, /roadmaps/dsa | Home, roadmap DSA |
| /roadmaps/:trackSlug, /learn/:lessonSlug | PublishedRoute và fallback |
| /practice, /practice/:challengeSlug | Practice + published challenge reader |
| /published/:versionKey | Immutable published version |
| /studio, /admin | Studio shell |
| /settings, /account/*, /progress | LearnerLayout, account/profile/progress |
| /projects, /projects/:projectSlug | Projects và project detail |
| /interview-board, /org | InterviewWorkspace hiện có; không suy ra live interviews |
| /companies, /companies/:companyId, /salaries | Community public reader |
| /community/contributions, /community/moderation | Own submissions và moderator |
| /account/access | Redeem access; cũng cần kiểm tra tương tác wildcard account |

AI Builder đi qua track/content hiện có; không tự bịa route `/ai-builder`. `NavigationLink` hiện giữ /practice addressable trực tiếp nhưng chuyển link dẫn đến Practice thành text và bỏ action-only button tại các consumer đã dùng wrapper. Có route trong App.tsx không có nghĩa route đó còn là navigation destination; không suy wrapper đã áp dụng mọi chỗ.

### State và dữ liệu

Firebase session là nguồn actor; SessionProvider remount subtree theo UID để clear state khi đổi account. Public reader dùng lang=vi/en hợp lệ trong query để chọn phiên bản nội dung, fallback về UI locale qua usePublicationLocale; catalog list vẫn dùng UI locale trong query. Đây là lựa chọn ngôn ngữ nội dung, không phải quyền truy cập. Domain state không được đồng nhất với trạng thái giao diện. Generic public projection đọc trực tiếp có Rules; DSA V1 published reader dùng getPublishedDsaV1 coherent transaction/registry và versioned callable port. Studio API dùng httpsCallable wrapper. Có local reader code không chứng minh actual direct-route Firebase/BrowserRouter E2E đã pass. Error code mapping giữ trường hợp unauthenticated, permission-denied, aborted, already-exists, unavailable, resource-exhausted và not-found.

### Editor và recovery

Monaco là editor, không phải sandbox. Draft/recovery/storage contract cần đọc feature source; dữ liệu learner không chạy bằng eval trên browser/Functions. Local draft, cloud draft và verified submission là ba đối tượng khác nhau. Với timeout mutation, giữ requestId/payload để reconcile; không biến mất-response thành thất bại đã xác nhận.

### Analytics/privacy

Telemetry content-free, opt-in, không replay backlog trước consent. Private route bị loại; route/query/raw IDs không được gửi nguyên trạng. Completion event cần write thật thành công. Đổi tên brand không đổi key/Firebase identity một cách âm thầm.

---
Bằng chứng: [Source manifest](evidence/source-manifest.json), [API inventory](evidence/api-inventory.json), [data paths](evidence/data-path-inventory.json). Trạng thái cloud: NOT_VERIFIED; product release: NOT_READY.
