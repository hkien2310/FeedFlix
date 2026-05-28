# Phase 1: MVP Core

> **Goal:** Xây dựng khung nền tảng cho extension FeedFlix, hoàn thiện giao diện điều khiển Side Panel, viết nhân Swap Engine cô lập bằng Shadow DOM và chạy thử nghiệm tích hợp trên YouTube Homepage/Search.
> **Status:** ⬜ Todo

---

## Definition of Done (Tiêu chí hoàn thành)
- [ ] Load Unpacked thư mục `src/feedflix/` vào trình duyệt Chrome không gặp bất kỳ lỗi cảnh báo nào.
- [ ] Click icon extension mở được giao diện **Side Panel** bên phải màn hình ổn định.
- [ ] Tải lên một hình ảnh tùy chỉnh -> Side Panel chuyển đổi thành base64 thành công và hiển thị thumbnail nháp.
- [ ] Điền tiêu đề mockup video -> nhấn "Inject into Feed" -> video mockup hiển thị thay thế cho video đầu tiên trên trang chủ YouTube.
- [ ] Giao diện mockup được bọc trong Shadow DOM hoàn toàn cô lập, không bị ảnh hưởng bởi styles gốc của YouTube.
- [ ] Video mockup có badge `"FeedFlix Sandbox"` nhỏ màu tím neon ở góc trên bên trái của thumbnail để nhận biết.
- [ ] Khi cuộn trang (infinite scroll), MutationObserver hoạt động chính xác và re-inject lại mockup nếu bị YouTube re-render.
- [ ] Nhấn nút "Reset Feed" -> gỡ bỏ Shadow DOM mockup, trả trang YouTube về nguyên bản hoàn toàn.
- [ ] Đổi ngôn ngữ trình duyệt sang Tiếng Việt / Tiếng Anh -> toàn bộ giao diện Side Panel và badge trên trang YouTube tự động cập nhật ngôn ngữ tương ứng.
- [ ] Không có lỗi runtime (Uncaught Exception) trong Console của tab YouTube hoặc Background Service Worker.

---

## Layers & Tasks

### Layer 0 — Foundation (Khung nền tảng - Không dependencies)
- **Status:** ✅ Done
- **Tasks:**
  - **T1.0.1:** Tạo `src/feedflix/manifest.json` cấu hình quyền `activeTab`, `storage`, `sidePanel`, `host_permissions` youtube.com, setup `default_locale` và đăng ký Content Scripts, Background Service Worker.
  - **T1.0.2:** Viết `src/feedflix/background.js` cấu hình `setPanelBehavior` để mở Side Panel khi click icon, và thiết lập message relay trung chuyển.
  - **T1.0.3:** Tạo `src/feedflix/_locales/en/messages.json` chứa toàn bộ từ khóa tiếng Anh.
  - **T1.0.4:** Tạo `src/feedflix/_locales/vi/messages.json` chứa toàn bộ từ khóa tiếng Việt.
  - **T1.0.5:** Tạo `src/feedflix/shared/constants.js` chứa các selectors của YouTube (cho homepage, search, sidebar) và cấu hình mặc định.
  - **T1.0.6:** Tạo `src/feedflix/shared/storage.js` viết wrapper đóng gói thao tác đọc/ghi `chrome.storage.local` và `chrome.storage.session`.
  - **T1.0.7:** Tạo `src/feedflix/shared/i18n.js` cung cấp hàm tự động dịch các phần tử DOM có thuộc tính `data-i18n`.
  - **T1.0.8:** Chuẩn bị 3 icons 16px, 48px, 128px đặt trong `src/feedflix/icons/`.

### Layer 1 — Side Panel UI (Giao diện điều khiển - Phụ thuộc Layer 0)
- **Status:** ✅ Done
- **Tasks:**
  - **T1.1.1:** Dựng `src/feedflix/sidepanel/sidepanel.html` với cấu trúc: vùng kéo thả upload thumbnail, ô nhập tiêu đề video, ô nhập metadata (Channel, Views, Time), nút "Inject into Feed" và "Reset Feed".
  - **T1.1.2:** Thiết kế `src/feedflix/sidepanel/sidepanel.css` theo phong cách Dark Mode cao cấp, hiệu ứng Glassmorphism sang trọng, sử dụng font Inter sắc nét, các hiệu ứng hover mượt mà.
  - **T1.1.3:** Viết `src/feedflix/sidepanel/sidepanel.js` để bắt sự kiện upload file chuyển sang base64 lưu vào session storage, gửi tin nhắn `SWAP_THUMBNAIL`/`RESET_FEED` đi, và khởi tạo i18n dịch giao diện Side Panel.

### Layer 2 — Content Script & Swap Engine (Nhân can thiệp DOM - Phụ thuộc Layer 0 + 1)
- **Status:** ✅ Done
- **Tasks:**
  - **T1.2.1:** Viết `src/feedflix/content/swap-engine.js` xây dựng hàm `findVideoCards()` và `findThumbnail()` sử dụng selectors từ `shared/constants.js`.
  - **T1.2.2:** Viết hàm `injectShadowOverlay(cardElement, mockupData)` để bọc thumbnail & metadata gốc trong một Shadow DOM mỏng, hiển thị mockup mới kèm badge `FeedFlix Sandbox`.
  - **T1.2.3:** Tích hợp `MutationObserver` trong `swap-engine.js` để phát hiện cuộn vô hạn hoặc re-render và tự động áp dụng lại Shadow DOM overlay.
  - **T1.2.4:** Viết `src/feedflix/content/content.js` lắng nghe các Message từ Background/Side Panel để kích hoạt quá trình Swap hoặc Reset.
  - **T1.2.5:** Viết `src/feedflix/content/content.css` để định nghĩa styles cho Shadow DOM, hiệu ứng fade-in mượt mà khi mockup xuất hiện, và viền neon highlight.

### Layer 3 — Integration Testing & Optimization (Kiểm thử & Tinh chỉnh - Phụ thuộc Layer 2)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T1.3.1:** Load Unpacked chạy thực tế trên YouTube Homepage và Search Page.
  - **T1.3.2:** Kiểm thử chức năng swap thumbnail & title của video đầu tiên.
  - **T1.3.3:** Kiểm thử chức năng Reset Feed.
  - **T1.3.4:** Kiểm thử cuộn vô hạn (infinite scroll) trên trang chủ YouTube 10 phút liên tục xem có bị mất mockup hoặc rò rỉ bộ nhớ (leak RAM) không.
  - **T1.3.5:** Kiểm thử chuyển đổi ngôn ngữ của browser xem có tự động dịch đúng hay không.
  - **T1.3.6:** Tinh chỉnh các lỗi CSS/DOM selectors phát sinh và hoàn tất Phase 1.

---

## Dependencies
- **Phase 0:** Đã hoàn thành và được phê duyệt.

## Notes
- Toàn bộ code trong Phase 1 phải sử dụng Vanilla JavaScript thuần túy, tuyệt đối không cài đặt hay nhúng các thư viện bên ngoài để bảo đảm Bundle Size tối thiểu.
- Mọi hàm xử lý bất đồng bộ (async/await) phải được bao bọc cẩn thận bằng cấu trúc `try/catch` để tránh lỗi Uncaught gây dừng luồng thực thi của Extension.
