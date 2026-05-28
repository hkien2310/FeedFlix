# Layer 1 — Side Panel UI (FeedFlix Phase 1)

> Tasks này phụ thuộc vào Layer 0 — Foundation.
> Chỉ bắt đầu làm khi Layer 0 hoàn thành 100%.
> Status: ⬜ Todo

---

## Quy tắc
- ✅ Tất cả tasks trong layer này phụ thuộc vào sự sẵn sàng của Layer 0.
- ✅ Mỗi task xong → commit ngay: `feat/fix/test/chore: [mô tả]`.
- ✅ Khi **TẤT CẢ** tasks Done → tạo `tasks/layer-2-todo.md` cho layer tiếp theo.

---

## Danh sách Tasks

| ID | Task | Status | Commit |
|----|------|--------|--------|
| T1.1.1 | Dựng cấu trúc HTML cho Side Panel (`src/feedflix/sidepanel/sidepanel.html`) | ⬜ Todo | - |
| T1.1.2 | Thiết kế CSS cao cấp cho Side Panel (`src/feedflix/sidepanel/sidepanel.css`) | ⬜ Todo | - |
| T1.1.3 | Lập trình logic điều khiển Side Panel (`src/feedflix/sidepanel/sidepanel.js`) | ⬜ Todo | - |

---

## Chi tiết từng Task

### Task T1.1.1: Dựng cấu trúc HTML cho Side Panel
- **Goal:** Xây dựng khung giao diện Side Panel đầy đủ các trường cấu hình mockup video và nút hành động.
- **Type:** ui
- **Scope:**
  - **Files:** `src/feedflix/sidepanel/sidepanel.html` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/sidepanel/sidepanel.html`.
  2. Viết cấu trúc HTML5:
     - Header: Logo `FeedFlix` và nút ngôn ngữ.
     - Section 1: Upload Zone (kéo thả ảnh thumbnail).
     - Section 2: Metadata Edit (Title input, Channel info input, Avatar upload button, views & upload time inputs).
     - Section 3: Action Buttons ("Inject into Feed", "Reset Feed", "Select Video on Page").
     - Section 4: Pro Features placeholder (Blur, Grayscale, Mobile View switches).
     - Section 5: Preset Manager list.
  3. Nhúng liên kết tới file CSS `sidepanel.css` và file JS `sidepanel.js`.
  4. Gán các thuộc tính `data-i18n` vào các thẻ nhãn để tự động dịch.

### Task T1.1.2: Thiết kế CSS cao cấp cho Side Panel
- **Goal:** Đảm bảo Side Panel hiển thị lung linh, premium Dark Mode, Glassmorphism, font Inter thanh lịch và hiệu ứng dynamic tương tác.
- **Type:** ui
- **Scope:**
  - **Files:** `src/feedflix/sidepanel/sidepanel.css` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/sidepanel/sidepanel.css`.
  2. Định nghĩa toàn bộ CSS Variables cho theme (Dark Mode, Purple accent, Neon green, border glass, radius, v.v.).
  3. Load font `Inter` từ Google Fonts.
  4. CSS style cho Upload Zone: viền dashed tím nhạt, đổi viền solid neon tím khi file hover.
  5. CSS style cho form inputs: viền mỏng tím nhạt, focus viền tím sáng kèm bóng mờ.
  6. CSS style cho các buttons: gradient màu tím sang hồng neon, hiệu ứng active scale nhấp nháy, active glow.
  7. Thiết kế scrollbar ẩn hiện thanh mảnh.

### Task T1.1.3: Lập trình logic điều khiển Side Panel
- **Goal:** Xử lý kéo thả upload ảnh, chuyển ảnh thành base64, lưu tạm vào session storage, gửi Message và dịch đa ngôn ngữ khi Side Panel mở.
- **Type:** ui
- **Scope:**
  - **Files:** `src/feedflix/sidepanel/sidepanel.js` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/sidepanel/sidepanel.js`.
  2. Nhúng import hoặc gọi helper i18n từ `shared/i18n.js` để tự động dịch giao diện ngay khi Side Panel mở ra (`DOMContentLoaded`).
  3. Lắng nghe sự kiện kéo thả (dragover, dragleave, drop) và click upload của Upload Zone:
     - Sử dụng `FileReader` đọc ảnh dưới dạng Data URL (base64).
     - Lưu Data URL ảnh nháp vào `chrome.storage.session`.
     - Hiển thị ảnh preview trong Upload Zone.
  4. Lắng nghe sự kiện thay đổi của Title input và các trường metadata khác, lưu liên tục vào session storage.
  5. Lập trình sự kiện click nút "Inject into Feed":
     - Đọc toàn bộ dữ liệu (thumbnail base64, title, metadata) từ storage.
     - Gọi `chrome.runtime.sendMessage` gửi message `SWAP_THUMBNAIL` đi.
  6. Lập trình sự kiện click nút "Reset Feed":
     - Gọi `chrome.runtime.sendMessage` gửi message `RESET_FEED`.
