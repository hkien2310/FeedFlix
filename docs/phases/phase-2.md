# Phase 2: Pro Features & Polish

> **Goal:** Phát triển các tính năng cao cấp (Pro Features) bao gồm các bộ lọc thẩm mỹ (Squint, Grayscale, Mobile Simulator), quản lý Preset để so sánh nhiều phương án nháp, chế độ chọn video thủ công trên trang (Click-to-select) và đánh bóng trải nghiệm người dùng với micro-animations.
> **Status:** ⬜ Todo

---

## Definition of Done (Tiêu chí hoàn thành)
- [ ] Bật/tắt bộ lọc **Squint Test (Blur)** trong Side Panel lập tức áp dụng hiệu ứng mờ 6px lên video mockup (hoặc toàn bộ feed YouTube tùy cấu hình).
- [ ] Bật/tắt bộ lọc **Grayscale** chuyển đổi toàn bộ màu sắc của feed sang trắng đen hoàn hảo.
- [ ] Tính năng **Mobile Viewport Simulator** bóp nhỏ feed YouTube chính về chiều rộng 360px (hoặc render khung preview mobile sắc nét trong Side Panel) để creators đánh giá.
- [ ] Chế độ **Click-to-select** hoạt động mượt mà: click nút "Select Video" -> rê chuột highlight các card video bằng viền tím neon -> click chọn card -> swap mockup thành công vào vị trí đó.
- [ ] Lưu thành công bộ cấu hình nháp thành **Preset** với tên tùy chọn. Presets lưu trữ base64 ổn định trong `chrome.storage.local`.
- [ ] Đọc và nạp lại Preset từ danh sách Side Panel cập nhật lập tức giao diện edit.
- [ ] Giới hạn tối đa 3 Presets ở tài khoản Free; không giới hạn ở tài khoản Pro.
- [ ] Trải nghiệm kéo thả (Drag-and-drop) file thumbnail vào upload zone mượt mà, có hiệu ứng ripple/border highlight khi file hover qua.
- [ ] Tích hợp hệ thống **Toast Notifications** thanh lịch hiển thị ở góc dưới Side Panel khi: swap thành công, reset thành công, preset được lưu/xóa.
- [ ] Micro-animations được thêm vào tất cả nút bấm, filter toggle và khi chuyển trang.

---

## Layers & Tasks

### Layer 0 — Pro Filters (Bộ lọc thẩm mỹ - Phụ thuộc Phase 1)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T2.0.1:** Viết CSS rules cho bộ lọc Squint Test (Blur) và Grayscale, áp dụng lên Shadow DOM mockup hoặc toàn bộ feed.
  - **T2.0.2:** Thêm nút toggle bộ lọc vào Side Panel, đồng bộ hóa trạng thái bật/tắt vào `chrome.storage.session`.
  - **T2.0.3:** Xây dựng tính năng Mobile Viewport Simulator bóp nhỏ giao diện feed YouTube chính bằng cách chỉnh sửa CSS biến `--ytd-rich-grid-items-per-row` hoặc áp dụng layout giả lập 360px.
  - **T2.0.4:** Cập nhật file locales (en/vi) cho các nhãn và thông báo của bộ lọc.

### Layer 1 — Preset Manager & Click-to-select (Lưu trữ & Chọn mục tiêu - Phụ thuộc Layer 0)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T2.1.1:** Viết logic CRUD lưu trữ Preset (thumbnail base64, title, channel, views) vào `chrome.storage.local`.
  - **T2.1.2:** Thiết kế danh sách Preset trong Side Panel, cho phép xem danh sách, click để nạp lại dữ liệu chỉnh sửa, hoặc click xóa preset.
  - **T2.1.3:** Xây dựng Canvas Image Compressor: khi user tải ảnh lên, tự động sử dụng HTML5 Canvas để resize ảnh về kích thước chuẩn (1280x720) và nén chất lượng (JPG 0.8) trước khi chuyển thành base64 để tối ưu hóa bộ nhớ lưu trữ preset.
  - **T2.1.4:** Thiết lập chế độ Click-to-select: gửi message `START_SELECT_MODE` xuống content script, phủ một overlay pointer-events, lắng nghe sự kiện hover để highlight các thẻ `ytd-rich-item-renderer`, lắng nghe sự kiện click để bắt trúng index video card và gửi thông tin `TARGET_SELECTED` ngược lại Side Panel.

### Layer 2 — UI Polish & Micro-animations (Đánh bóng giao diện - Phụ thuộc Layer 1)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T2.2.1:** Thiết lập hiệu ứng Drag-and-drop cho upload zone: đổi màu viền, hiển thị icon upload động khi file được rê trên vùng upload.
  - **T2.2.2:** Viết các hiệu ứng micro-animations bằng CSS transitions/animations cho: nút bấm khi click (active scale), filter toggle trượt êm ái, danh sách preset trượt mở mượt mà.
  - **T2.2.3:** Xây dựng component Toast Notification thanh lịch hiển thị các status toast màu xanh (success), đỏ (error), vàng (info) trong Side Panel và tự ẩn sau 3 giây.
  - **T2.2.4:** Kiểm thử toàn diện hiệu năng Side Panel UI, đảm bảo việc load danh sách preset và nạp ảnh base64 không bị giật lag khung hình (FPS > 55).

---

## Dependencies
- **Phase 1: MVP Core** phải hoàn thành 100%.

## Notes
- Do lưu trữ ảnh base64 trong local storage của Extension bị giới hạn khoảng 5MB-10MB (nếu không xin quyền `unlimitedStorage`), việc nén ảnh bằng Canvas ở bước T2.1.3 là **bắt buộc** để tránh lỗi tràn dung lượng lưu trữ (QuotaExceededError).
