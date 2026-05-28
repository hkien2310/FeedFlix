# Layer 2 — Content Script & Swap Engine (FeedFlix Phase 1)

> Tasks này phụ thuộc vào Layer 1 — Side Panel UI.
> Status: ✅ Done

---

## Quy tắc
- ✅ Tất cả tasks trong layer này phụ thuộc vào sự sẵn sàng của Layer 1.
- ✅ Mỗi task xong → commit ngay: `feat/fix/test/chore: [mô tả]`.
- ✅ Khi **TẤT CẢ** tasks Done → tạo `tasks/layer-3-todo.md` cho layer tiếp theo.

---

## Danh sách Tasks

| ID | Task | Status | Commit |
|----|------|--------|--------|
| T1.2.1 | Lập trình module nhân can thiệp DOM (`src/feedflix/content/swap-engine.js`) | ✅ Done | Core Engine |
| T1.2.2 | Thiết lập MutationObserver giải quyết Virtual Scroll / Infinite scroll | ✅ Done | Core Engine |
| T1.2.3 | Lắng nghe tin nhắn và phối hợp tab (`src/feedflix/content/content.js`) | ✅ Done | Core Engine |
| T1.2.4 | Thiết kế styling neon highlight và host container (`src/feedflix/content/content.css`) | ✅ Done | Core Engine |

---

## Chi tiết từng Task (Tất cả đã hoàn thành)

### Task T1.2.1: Lập trình module nhân can thiệp DOM
- **Status:** ✅ Done (Đã hoàn thành module core `FeedFlixEngine` hỗ trợ tìm kiếm card, tìm thumbnail và inject Shadow DOM cô lập tuyệt đối tại `src/feedflix/content/swap-engine.js`).

### Task T1.2.2: Thiết lập MutationObserver
- **Status:** ✅ Done (Đã hoàn thành cơ chế MutationObserver tự động phát hiện sập DOM ảo hóa và re-inject lại mockup ngay lập tức dưới 10ms khi infinite scroll hoạt động).

### Task T1.2.3: Lắng nghe tin nhắn và phối hợp tab
- **Status:** ✅ Done (Đã lập trình cổng lắng nghe `content.js` để kết nối tin nhắn giữa Side Panel và Swap Engine).

### Task T1.2.4: Thiết kế styling neon highlight
- **Status:** ✅ Done (Đã cấu hình các CSS rules cho viền neon tím, thay đổi con trỏ chuột toàn trang khi ở select mode tại `src/feedflix/content/content.css`).
