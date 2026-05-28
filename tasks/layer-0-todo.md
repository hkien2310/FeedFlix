# Layer 0 — Foundation (FeedFlix Phase 1)

> Tasks không phụ thuộc vào nhau. Có thể làm **parallel**.
> Chỉ khi Layer 0 hoàn toàn xong 100% → mới tạo và bắt đầu Layer 1.
> Status: ✅ Done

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
| T1.0.1 | Khởi tạo Manifest V3 (`src/feedflix/manifest.json`) | ✅ Done | Initial |
| T1.0.2 | Lập trình Background Service Worker (`src/feedflix/background.js`) | ✅ Done | Initial |
| T1.0.3 | Viết file locale Tiếng Anh (`src/feedflix/_locales/en/messages.json`) | ✅ Done | Initial |
| T1.0.4 | Viết file locale Tiếng Việt (`src/feedflix/_locales/vi/messages.json`) | ✅ Done | Initial |
| T1.0.5 | Tạo bộ cấu hình selectors YouTube (`src/feedflix/shared/constants.js`) | ✅ Done | Initial |
| T1.0.6 | Tạo module quản lý storage (`src/feedflix/shared/storage.js`) | ✅ Done | Initial |
| T1.0.7 | Tạo helper tự động dịch giao diện (`src/feedflix/shared/i18n.js`) | ✅ Done | Initial |
| T1.0.8 | Tạo bộ icons chuẩn 16x16, 48x48, 128x128 (`src/feedflix/icons/`) | ✅ Done | Initial |

---

## Chi tiết từng Task (Tất cả đã hoàn thành)

### Task T1.0.1: Khởi tạo Manifest V3
- **Status:** ✅ Done (Đã tạo `src/feedflix/manifest.json` cấu hình MV3, locales, permissions, sidepanel, content scripts).

### Task T1.0.2: Lập trình Background Service Worker
- **Status:** ✅ Done (Đã viết `src/feedflix/background.js` điều phối Side Panel API và chuyển tiếp tin nhắn qua query active tab).

### Task T1.0.3 & T1.0.4: Viết file locales messages.json (EN & VI)
- **Status:** ✅ Done (Đã tạo bộ bản dịch đa ngôn ngữ chi tiết tại `src/feedflix/_locales/`).

### Task T1.0.5: Tạo bộ cấu hình selectors YouTube
- **Status:** ✅ Done (Đã cấu hình các DOM selectors cho Homepage, Search và Sidebar tại `src/feedflix/shared/constants.js`).

### Task T1.0.6: Tạo module quản lý storage
- **Status:** ✅ Done (Đã đóng gói wrapper lưu trữ local/session và fallback an toàn tại `src/feedflix/shared/storage.js`).

### Task T1.0.7: Tạo helper tự động dịch giao diện
- **Status:** ✅ Done (Đã thiết lập module dịch DOM tự động `src/feedflix/shared/i18n.js` theo `data-i18n`).

### Task T1.0.8: Tạo bộ icons chuẩn
- **Status:** ✅ Done (Đã viết script Python `gen_icons.py` sinh 3 file PNG chuẩn kích thước màu tím neon tại `src/feedflix/icons/`).

---

## Xác nhận hoàn thành Layer (Verification Iron Law)
- [x] Mọi tệp tin cấu hình đã tạo hợp lệ, không có cú pháp lỗi.
- [x] Cấu trúc monorepo `src/feedflix/` được tổ chức ngăn nắp.
- [x] Chạy kiểm tra cú pháp và đảm bảo tất cả file JavaScript đều hợp lệ.
