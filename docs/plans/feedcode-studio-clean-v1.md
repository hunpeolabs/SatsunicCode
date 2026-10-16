# Feedcode Studio: gọn và dễ dùng theo HunpeoLabs

Plan ID: `FEEDCODE-STUDIO-CLEAN-V1` · 2026-10-15

Trạng thái: `AWAITING_APPROVAL`. Chưa thay đổi ứng dụng. Phạm vi đề xuất: giao diện Studio, điều hướng và cách trình bày; triển khai và kiểm tra local sau khi duyệt.

## Mục tiêu

Người biên tập tìm đúng mục, tạo/mở nội dung và biết thao tác tiếp theo mà không phải đọc nhiều khối hướng dẫn. Học cách tổ chức Studio thực tế của HunpeoLabs, giữ font, màu Feedcode, tiếng Việt/Anh và sáng/tối hiện tại.

## Repository Intelligence Brief

- SatsunicCode HEAD khi khảo sát: `04c669b6517e28c2d30a3189e286c2dedb76be65`.
- HunpeoLabs HEAD khi khảo sát: `3f9997ea31670ffe7611cf280c98dd9e6eb5bfab`.
- CodeGraph: truy vấn thành công ở cả hai repo. Truy vấn HunpeoLabs ban đầu trả về prototype cũ, nên đối chiếu trực tiếp components đang dùng.
- CocoIndex: truy vấn thành công; kết quả liên quan gồm kế hoạch Studio và hợp đồng mở bản ghi DSA. Không có bằng chứng indexed commit; không khẳng định toàn bộ index mới nhất. Dùng source hiện tại cho các kết luận quan trọng.
- Gate: `DEGRADED` về chứng nhận độ mới/phạm vi index; đủ bằng chứng nguồn cho kế hoạch UI có giới hạn này. Chưa đánh giá toàn bộ hệ thống.
- `.ai/context/repository-map.md` và `build-test-commands.md` còn là template; tooling xác minh từ package manifests: React 19, React Router 7, TypeScript, Vite, npm workspaces; Vitest/Playwright/Axe.
- Worktree có nhiều thay đổi đồng thời. Khi kiểm tra, source `apps/web/src/studio/` không có thay đổi Git; `tests/e2e/studio-hardening.spec.ts` có WIP. Phải đọc lại diff trước implementation; không reset, ghi đè hoặc tự nhận ownership phần người khác.
- Không có linked issue được cung cấp. Tham chiếu yêu cầu là chat hiện tại.

## Những gì đã xác minh

| Nguồn | Quan sát và ý nghĩa |
| --- | --- |
| HunpeoLabs `components/blog-admin/chrome.tsx` | `StudioLinks` có icon + chữ, active state, lọc theo vai trò. `StudioShell` dùng sidebar, breadcrumb, menu dialog trên mobile; tách shell khi vào editor. |
| HunpeoLabs `components/blog-admin/dashboard.tsx` | Thao tác tạo, thống kê gọn, bộ lọc trạng thái và danh sách bài nằm trong một luồng rõ. |
| HunpeoLabs `components/blog-editor/editor.tsx` | Header cho quay lại, trạng thái lưu và thao tác; editor có vùng nội dung riêng. Không port autosave hay điều kiện publish của blog sang Feedcode. |
| HunpeoLabs `styles/blog-design.css` | Là nguồn CSS của các class Studio đang dùng; `styles/blog-admin.module.css` không được dùng làm chuẩn cho shell này. |
| Feedcode `Studio.tsx` | Một danh sách tối đa 14 mục cùng cấp; mobile cuộn ngang. Quyền nằm trong capabilities/access; URL dùng `view` và `id`; có dirty blocker. |
| Feedcode `StudioOverview.tsx` | Hàng đợi quản lý, bốn số liệu, hai khối biểu đồ/trạng thái, luồng xuất bản và nhật ký cùng trang. |
| Feedcode `StudioLibrary.tsx` | Nhiều nút tạo theo loại hiện đồng thời. List hỗ trợ search, kind, reviewOnly và cursor; không có bộ lọc draft/published phía server trong lời gọi hiện tại. Tạo mới có requestId và cơ chế giữ yêu cầu chưa rõ kết quả. |
| Feedcode `StudioEditorialEntry.tsx` | Xác minh bản ghi rồi phân nhánh legacy editor hoặc DSA publishing. Không được bỏ bước xác minh này để làm editor trông đơn giản hơn. |
| Feedcode `studio.css` | Font/màu lấy từ token hiện có; nhiều panel bo góc, padding lớn; stylesheet cũng phục vụ các module quản lý và `.studio-public`. |

Luồng cần giữ: `/studio` → session/account ready → capabilities → module theo quyền → API hiện có → trạng thái dữ liệu. Mở nội dung tiếp tục qua `StudioEditorialEntry`; legacy vẫn giữ save/validate/review/publish và kiểm tra revision, DSA vẫn giữ manifest/preview/recovery riêng.

## Phương án cụ thể

1. **Khung Studio:** sidebar khoảng 216–224 px; hàng menu icon + chữ; ba nhóm: nội dung, cộng đồng/học viên, quản trị. Tổng quan đứng đầu; giữ đủ các mục và quyền hiện tại. Breadcrumb gọn; mobile chuyển thành nút mở menu có Escape, focus trap/restore và đóng sau điều hướng thành công. Menu phải cuộn được khi viewport thấp.
2. **Danh sách nội dung:** tiêu đề và một nút chính “Tạo nội dung”; chọn loại trong popover/dialog có label rõ. Giữ nguyên `create()` và retry/idempotency. Thanh tìm kiếm + loại nội dung trên một hàng desktop, xếp dọc mobile. Dùng hai lối vào sẵn có cho tất cả nội dung và duyệt; không tạo bộ lọc draft/published giả bằng cách lọc một trang cursor.
3. **Tổng quan:** đưa hàng đợi cần xử lý và số liệu đã có lên trước. Biểu đồ chi tiết và hướng dẫn xuất bản chuyển vào vùng mở khi cần; hoạt động gần đây giữ năm dòng mặc định. Không suy ra số thiếu thành 0, không thêm request để trang trông đầy đủ hơn.
4. **Soạn thảo:** header gọn gồm quay lại, trạng thái thật, thao tác theo quyền. Thêm chế độ tập trung có thể bật/tắt để thu menu, dành chiều ngang cho editor. Giữ các bước soạn/kiểm tra/duyệt/xuất bản và cảnh báo xung đột/chưa rõ kết quả luôn thấy được. Không thay editor bằng trình soạn blog hoặc tự thêm autosave.
5. **Hình thức:** bớt viền lồng nhau, giảm khoảng cách và bo góc thừa; dùng đường chia nhẹ, kiểu chữ và màu Feedcode hiện có. Icon hỗ trợ chữ. Nút và vùng chạm vẫn đủ dùng trên điện thoại; có focus rõ và hỗ trợ reduced motion.

HunpeoLabs là tham chiếu chính. Skill `awesome-design-md-ui-ux` và reference HashiCorp chỉ dùng để đối chiếu mật độ, hierarchy và cách dùng token; không nhập font, palette hoặc nội dung của reference.

## Phạm vi file và hàm

| File | Thay đổi dự kiến |
| --- | --- |
| `apps/web/src/studio/Studio.tsx` | `Studio`: nhóm menu, mobile dialog, header, trạng thái focus mode; giữ dispatch, navigate, auth và dirty blocker. |
| `apps/web/src/studio/StudioNavigation.tsx` (mới, nếu cần) | Component menu dùng chung desktop/mobile; nhận các mục đã lọc quyền từ shell, không tự quyết định authorization. |
| `apps/web/src/studio/StudioOverview.tsx` | `StudioOverview`: phân cấp nội dung, disclosure cho chi tiết; giữ dữ liệu và semantics `complete/historyComplete`. |
| `apps/web/src/studio/StudioLibrary.tsx` | `StudioLibrary`: gom nút tạo, bố cục toolbar/table; giữ `create`, query, cursor và pending request. |
| `apps/web/src/studio/StudioEditor.tsx` | Bố cục header/actions; giữ command, check, compareLatest và toàn bộ field/domain behavior. |
| `apps/web/src/studio/studio.css` | CSS scoped Studio shell và các class mới; rà cascade, không áp đổi diện rộng vào `.studio-public`. |
| `tests/e2e/studio-clean.spec.ts` (mới) | Regression cho navigation/mobile/keyboard/focus mode/create flow và ảnh các trạng thái. Tận dụng fixture hiện có, không sửa WIP trong studio-hardening. |
| `docs/evidence/studio-clean-v1/` | String inventory VI/EN, product-content review, ảnh browser, kết quả kiểm tra và final review. |

Đọc lại nguồn/hashes trước sửa để xử lý tiến triển đồng thời. Không đổi Functions, domain contracts, Firebase rules, schema, API, dữ liệu, dependencies, CI/release, website công khai hoặc repository HunpeoLabs. Không deploy/commit/push trong phạm vi này.

## Tác động và rủi ro

- Mức rủi ro trung bình: shared shell/CSS ảnh hưởng nhiều module; menu dialog/focus và dirty navigation có thể gây mất ngữ cảnh nếu xử lý sai.
- Bảo toàn permission filtering lẫn server authorization; overview không mở thêm dữ liệu ngoài scope. DSA bound records vẫn phân nhánh đúng và không rơi vào editor legacy.
- Giữ URL cũ, deep link, Back/Forward; mở/đóng menu không tạo dữ liệu hoặc xóa draft. Không remount editor khi chỉ bật/tắt focus mode.
- CSS rộng có thể đổi các màn đội ngũ/hỗ trợ/dự án hoặc public learner: cần smoke các module và kiểm tra `.studio-public`.
- UI mới không có migration/rollback dữ liệu. Rollback chỉ patch thuộc phạm vi, không revert WIP khác.
- Phương án chỉ đổi CSS ít tác động hơn nhưng không giải quyết menu quá dài và nhiều nút tạo. Phương án nhập toàn bộ CMS HunpeoLabs sai domain và quá rộng. Chọn chỉnh shell + ba màn cốt lõi bằng API hiện có.
- Chưa quan sát browser ở lượt lập kế hoạch này; đánh giá thị giác là suy luận từ source, phải xác nhận bằng browser sau approval.

## Điều kiện nghiệm thu và validation sau duyệt

- Mọi mục hiện có vẫn truy cập được theo quyền; management-only, editorial-only và combined role đúng; deep links/Back/Forward hoạt động.
- Mobile không phải kéo ngang để tìm mục; keyboard mở/đóng menu và chọn loại nội dung được; focus về đúng trigger khi hủy, chuyển sang nội dung khi điều hướng thành công.
- Save failure, permission denied, conflict, uncertain request, dirty leave/cancel, logout/account change không làm mất draft hoặc tạo trùng.
- DSA entry vẫn xác minh; danh sách/tổng quan mở đúng loại editor; không hạ publication guard.
- Empty/loading/error/partial/success hiển thị đúng; totals thiếu giữ unavailable; cả VI/EN, light/dark, 360/390/768/1440 px, text zoom 200%, long titles được kiểm tra.
- `npx tsc --noEmit`; `npm run build -w apps/web`; unit Studio UI/optimization và các unit navigation thực sự cần thiết. Không thêm unit chỉ kiểm tra class CSS.
- Playwright/Axe với isolated demo emulator/fixtures; không chạy các suite thay grants trên emulator đang được task khác dùng. Config Studio hiện có trỏ 5173 nên phải xác minh server và fixture trước dùng.
- Rerun bộ `studio-hardening` phù hợp, `dsa-studio-publishing` và smoke project/access/support/site/assets/community; record kết quả và failure ngoài scope riêng.
- Áp dụng `write-product-content`, hoàn thành review đủ tám nguyên tắc với ảnh/state hiện tại; sau implementation chạy `final-implementation-review` và vòng fix/verify/review đến khi đạt.

## Trạng thái bàn giao kế hoạch

- Hoàn thành: khảo sát source hai Studio, đối chiếu luồng, phạm vi file, phân tích tác động và tiêu chí nghiệm thu.
- Còn lại: human approval, implementation, browser/quality/content verification, final implementation review.
- Application changes: `NOT_STARTED`; tests/browser: `NOT_RUN`; production readiness: `NOT_READY`.
- Final implementation review: `NOT_RUN` (chưa implementation); chưa có cycle review implementation.
- Provider token usage, API-equivalent estimate và billed cost: `Unavailable`.
- Memory candidates: None. Không ghi thêm durable memory.

Approval cần ghi rõ plan ID, approver/task reference, scope local UI nêu trên và constraints. Yêu cầu hiện tại xác lập mục tiêu, chưa phải approval của kế hoạch mới này.
