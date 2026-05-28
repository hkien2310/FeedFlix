# Implementation Plan: FeedFlix — YouTube Live Thumbnail & CTR Sandbox

> Bản đồ TỔNG của dự án FeedFlix. Tạo trong Phase 0, **KHÔNG BAO GIỜ XÓA**.
> Chỉ update status khi hoàn thành phase/layer.

---

## Project Overview

- **Objective:** Phát triển thành công Chrome Extension (Manifest V3) hỗ trợ các YouTuber xem trước, so sánh và kiểm thử thumbnail & title trực tiếp trên trang chủ và trang tìm kiếm YouTube thật, tích hợp thanh toán ExtPay nhằm tạo nguồn doanh thu thụ động bền vững.
- **Stack:** HTML5, CSS3, Vanilla JS, Shadow DOM, ExtPay SDK, Chrome Storage & Native i18n.
- **Monorepo:** Đặt trong `src/feedflix/` thuộc extensions repo.
- **Timeline:** Ước tính 5-7 ngày làm việc để hoàn tất CWS Submit (Phase 1-3).

---

## Phases

> Status: ⬜ Todo | 🔄 In Progress | ✅ Done

### Phase 0 — Planning & Workspace Setup ✅
- **Scope:** Nghiên cứu thị trường, hoàn thiện tài liệu thiết kế (Brief, Specs, Architecture), tạo cấu trúc thư mục, thiết lập Git và các file ADR.
- **Layers:** 1 Layer (Setup & Document).
- **Definition of Done:** Mọi tài liệu thiết kế được tạo lập hoàn chỉnh; Workspace được cấu trúc chuẩn hóa theo template; files cấu hình `AGENTS.md` và `.ai-context.md` được đồng bộ.
- **Details:** [docs/phases/phase-0.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/phases/phase-0.md) (Xem chi tiết bên dưới).

### Phase 1 — MVP Core (Mục tiêu: Load Unpacked test được) ⬜
- **Scope:** Xây dựng khung Extension Manifest V3, cấu trúc Side Panel điều khiển, viết nhân Swap Engine cô lập bằng Shadow DOM, tích hợp MutationObserver để duy trì swap khi scroll vô hạn.
- **Layers:** 4 Layers (Layer 0: Foundation, Layer 1: UI, Layer 2: Content Swap, Layer 3: Integration Testing).
- **Definition of Done:** Extension chạy ổn định khi load unpack; thực hiện swap được thumbnail/title của video đầu tiên và video bất kỳ khi chọn thủ công; khôi phục (Reset) hoạt động hoàn hảo; không crash khi scroll vô hạn.
- **Details:** [docs/phases/phase-1.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/phases/phase-1.md)

### Phase 2 — Pro Features & Polish ⬜
- **Scope:** Bổ sung các bộ lọc thẩm mỹ (Squint Test Blur, Grayscale, Mobile Simulator), xây dựng trình quản lý Preset (lưu các phương án draft cục bộ), đánh bóng UI với các hiệu ứng micro-animations, drag-and-drop và toast notifications.
- **Layers:** 3 Layers (Layer 0: Pro Filters, Layer 1: Presets & Multi-card, Layer 2: UI Polish).
- **Definition of Done:** Các filter CSS hoạt động mượt mà; lưu trữ preset base64 không bị lag; UI đẹp đẽ bắt mắt, trải nghiệm người dùng cực kỳ premium.
- **Details:** [docs/phases/phase-2.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/phases/phase-2.md)

### Phase 3 — Monetization & Publish ⬜
- **Scope:** Tích hợp ExtPay SDK, phân quyền Free/Pro cho các tính năng, đóng gói extension dạng ZIP, chuẩn bị các tài nguyên listing cho Chrome Web Store, submit kiểm duyệt.
- **Layers:** 2 Layers (Layer 0: Payment & Gate, Layer 1: CWS Submit).
- **Definition of Done:** Hệ thống ExtPay nhận diện thanh toán chính xác và khóa/mở tính năng Pro tương ứng; extension được build ZIP loại bỏ file rác và submit thành công lên CWS.
- **Details:** [docs/phases/phase-3.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/phases/phase-3.md)

### Phase 4 — Vision AI & Growth (Tương lai) ⬜
- **Scope:** BYOK (Bring Your Own Key) cho phép người dùng nhập API Key OpenAI/Gemini; tích hợp Vision AI chụp ảnh mockup thumbnail và phân tích đề xuất tối ưu hóa bố cục, màu sắc bằng GPT-4o/Gemini Pro; so sánh A/B test nâng cao.
- **Definition of Done:** Chụp ảnh canvas thumbnail và gửi đi phân tích thành công; hiển thị panel phân tích chuyên nghiệp của AI ngay trong Side Panel.
- **Details:** [docs/phases/phase-4.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/phases/phase-4.md)

---

## Layer Overview (Phase hiện tại: Phase 1 — MVP Core)

> Section này được **overwrite** mỗi khi chuyển phase.
> Xem chi tiết layer tại `tasks/layer-N-todo.md`.

| Layer | Mô tả | Status |
|-------|--------|--------|
| **Layer 0** | **Foundation:** Tạo Manifest V3, background.js, locales (i18n), shared utils (storage, constants). | ⬜ Todo |
| **Layer 1** | **UI:** Dựng Side Panel HTML/CSS (Glassmorphism, dark mode) & Logic file upload base64. | ⬜ Todo |
| **Layer 2** | **Content Swap:** Nhân Swap Engine, Shadow DOM injector, MutationObserver trên YouTube. | ⬜ Todo |
| **Layer 3** | **Integration Test:** Cài đặt Unpacked, chạy checklist liên thông, fix lỗi. | ⬜ Todo |

---

## Key Decisions

| # | Decision | Rationale | ADR |
|---|----------|-----------|-----|
| 1 | **Side Panel API over Popup** | Giúp duy trì panel điều hướng khi user click ra ngoài, hỗ trợ kéo thả ảnh mượt mà, tối ưu không gian hiển thị thông tin. | [decisions/001-side-panel.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/001-side-panel-over-popup.md) |
| 2 | **Shadow DOM DOM Isolation** | Cô lập style mockup hoàn toàn khỏi YouTube, chống bể layout do YouTube update CSS động và cơ chế DOM virtualization. | [decisions/002-shadow-dom.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/002-shadow-dom-injection.md) |
| 3 | **ExtPay Stripe Integration** | Cổng thanh toán freemium nhanh nhất, không cần xây dựng backend server, tối đa hóa biên lợi nhuận ròng (95%+). | [decisions/003-extpay.md](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/003-extpay-monetization.md) |

---

## Risks & Assumptions

- **Risk 1:** YouTube thay đổi class/DOM bất thường phá vỡ tính năng tìm kiếm video card.
  - *Mitigation:* Tập trung selectors vào `shared/constants.js`. Sử dụng fallback thông minh (query các element gốc chứa liên kết `href*="/watch?v="` hoặc `img[src*="ytimg"]`).
- **Risk 2:** Tràn dung lượng lưu trữ `chrome.storage.local` khi lưu quá nhiều ảnh thumbnail base64.
  - *Mitigation:* Dùng canvas nén ảnh tải lên về độ phân giải chuẩn 1280x720 (dung lượng <150KB/ảnh). Chỉ dùng `storage.session` lưu tạm thời ảnh đang edit. Giới hạn số lượng presets lưu trữ ở bản Free.
- **Assumption:** Người dùng cuối đã bật chế độ Developer Mode trong Chrome để load unpacked extension trong giai đoạn test.

---

> ℹ️ File này là **bản đồ tổng** — luôn giữ nguyên, chỉ update status.
> Chi tiết từng phase → `docs/phases/phase-N.md`
> Tasks đang làm → `tasks/layer-N-todo.md`
> Lịch sử → `tasks/done.md`
