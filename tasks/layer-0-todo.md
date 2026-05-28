# Layer 0 — Foundation (FeedFlix Phase 1)

> Tasks không phụ thuộc vào nhau. Có thể làm **parallel**.
> Chỉ khi Layer 0 hoàn toàn xong 100% → mới tạo và bắt đầu Layer 1.
> Status: 🔄 In Progress

---

## Quy tắc
- ✅ Tất cả tasks trong layer này **độc lập** — không phụ thuộc nhau.
- ✅ Có thể làm **song song** (parallel).
- ✅ Mỗi task xong → commit ngay: `feat/fix/test/chore: [mô tả]`.
- ✅ Khi **TẤT CẢ** tasks Done → tạo `tasks/layer-1-todo.md` cho layer tiếp theo.
- ❌ KHÔNG được bắt đầu Layer 1 khi Layer 0 chưa xong 100%.

---

## Danh sách Tasks

| ID | Task | Status | Commit |
|----|------|--------|--------|
| T1.0.1 | Khởi tạo Manifest V3 (`src/feedflix/manifest.json`) | ⬜ Todo | - |
| T1.0.2 | Lập trình Background Service Worker (`src/feedflix/background.js`) | ⬜ Todo | - |
| T1.0.3 | Viết file locale Tiếng Anh (`src/feedflix/_locales/en/messages.json`) | ⬜ Todo | - |
| T1.0.4 | Viết file locale Tiếng Việt (`src/feedflix/_locales/vi/messages.json`) | ⬜ Todo | - |
| T1.0.5 | Tạo bộ cấu hình selectors YouTube (`src/feedflix/shared/constants.js`) | ⬜ Todo | - |
| T1.0.6 | Tạo module quản lý storage (`src/feedflix/shared/storage.js`) | ⬜ Todo | - |
| T1.0.7 | Tạo helper tự động dịch giao diện (`src/feedflix/shared/i18n.js`) | ⬜ Todo | - |
| T1.0.8 | Tạo bộ icons chuẩn 16x16, 48x48, 128x128 (`src/feedflix/icons/`) | ⬜ Todo | - |

---

## Chi tiết từng Task

### Task T1.0.1: Khởi tạo Manifest V3
- **Goal:** Định nghĩa đầy đủ quyền hạn, cấu hình Side Panel, Content Scripts và file cấu hình Extension chuẩn hóa MV3.
- **Type:** config
- **Scope:** 
  - **Files:** `src/feedflix/manifest.json` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/manifest.json`.
  2. Viết nội dung Manifest V3 với:
     - `name`: `"__MSG_extName__"`
     - `description`: `"__MSG_extDescription__"`
     - `permissions`: `["storage", "sidePanel", "activeTab"]`
     - `host_permissions`: `["https://*.youtube.com/*"]`
     - `background.service_worker`: `"background.js"`
     - `side_panel.default_path`: `"sidepanel/sidepanel.html"`
     - `content_scripts`: inject `shared/constants.js`, `content/swap-engine.js`, `content/content.js` cùng CSS `content/content.css`.
  3. Validate cấu trúc JSON bằng `python3 -m json.tool` hoặc tương đương.

### Task T1.0.2: Lập trình Background Service Worker
- **Goal:** Cấu hình tự động mở Side Panel khi click icon và thiết lập relay trung chuyển message giữa Side Panel và Content Script.
- **Type:** service
- **Scope:**
  - **Files:** `src/feedflix/background.js` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/background.js`.
  2. Sử dụng `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })` để mở Side Panel khi click.
  3. Thiết lập listener `chrome.runtime.onMessage.addListener` nhận tin nhắn từ Side Panel và chuyển tiếp (relay) tới Active Tab có URL youtube.com.

### Task T1.0.3 & T1.0.4: Viết file locales messages.json (EN & VI)
- **Goal:** Tạo các bản dịch tiếng Anh và tiếng Việt cho i18n native của Chrome.
- **Type:** config
- **Scope:**
  - **Files:** `src/feedflix/_locales/en/messages.json`, `src/feedflix/_locales/vi/messages.json` (Tạo mới)
- **Steps:**
  1. Tạo các thư mục tương ứng.
  2. Tạo `_locales/en/messages.json` với các nhãn: `extName`, `extDescription`, `uploadLabel`, `titlePlaceholder`, `injectBtn`, `resetBtn`, `proUnlocked`, `upgradeBtn`, v.v.
  3. Tạo `_locales/vi/messages.json` với nội dung tiếng Việt tương ứng.

### Task T1.0.5: Tạo bộ cấu hình selectors YouTube
- **Goal:** Tập trung toàn bộ DOM selectors của YouTube để dễ dàng quản lý và cập nhật nếu YouTube thay đổi giao diện.
- **Type:** service
- **Scope:**
  - **Files:** `src/feedflix/shared/constants.js` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/shared/constants.js`.
  2. Khai báo các đối tượng selectors cho Homepage (`ytd-rich-item-renderer`), Search Page (`ytd-video-renderer`), Sidebar (`ytd-compact-video-renderer`) và các fallback selectors tìm thumbnail, title.

### Task T1.0.6: Tạo module quản lý storage
- **Goal:** Đóng gói các hàm đọc/ghi `chrome.storage.local` và `chrome.storage.session` có xử lý try/catch.
- **Type:** service
- **Scope:**
  - **Files:** `src/feedflix/shared/storage.js` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/shared/storage.js`.
  2. Viết wrapper class hoặc các export helpers: `getLocalStorage(key)`, `setLocalStorage(key, val)`, `getSessionStorage(key)`, `setSessionStorage(key, val)` có tích hợp kiểm tra lỗi bằng `chrome.runtime.lastError`.

### Task T1.0.7: Tạo helper tự động dịch giao diện
- **Goal:** Tạo module quét các element trong DOM và tự động dịch dựa theo thuộc tính `data-i18n`.
- **Type:** service
- **Scope:**
  - **Files:** `src/feedflix/shared/i18n.js` (Tạo mới)
- **Steps:**
  1. Tạo file `src/feedflix/shared/i18n.js`.
  2. Viết hàm `initI18n()` quét tất cả phần tử có thuộc tính `data-i18n` và gán `textContent = chrome.i18n.getMessage(key)`.

### Task T1.0.8: Tạo bộ icons chuẩn
- **Goal:** Tạo 3 tệp tin hình ảnh đại diện (icon) với các kích thước 16x16, 48x48, 128x128px đặt trong thư mục `icons/` để Chrome Extensions tải lên hợp lệ.
- **Type:** config
- **Scope:**
  - **Files:** `src/feedflix/icons/icon-16.png`, `src/feedflix/icons/icon-48.png`, `src/feedflix/icons/icon-128.png` (Tạo mới)
- **Steps:**
  1. Tạo thư mục `src/feedflix/icons/`.
  2. Generate hoặc sao chép 3 tệp icon PNG hợp lệ (hoặc sử dụng Canvas/Node script tạo ảnh trống có màu/chữ FeedFlix tạm thời nếu cần thiết).

---

## Xác nhận hoàn thành Layer (Verification Iron Law)
- [ ] Mọi tệp tin cấu hình đã tạo hợp lệ, không có cú pháp lỗi.
- [ ] Cấu trúc monorepo `src/feedflix/` được tổ chức ngăn nắp.
- [ ] Chạy kiểm tra cú pháp và đảm bảo tất cả file JavaScript đều hợp lệ.
