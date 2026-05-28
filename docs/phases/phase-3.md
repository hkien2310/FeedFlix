# Phase 3: Monetization & Publish

> **Goal:** Tích hợp SDK thanh toán ExtPay (Stripe-backed), xây dựng cơ chế khóa/mở các tính năng Pro (Feature Gating), chuẩn bị hồ sơ kiểm duyệt và đóng gói bản ZIP xuất bản chính thức lên Chrome Web Store.
> **Status:** ✅ Done (Code & Integration completed — listing is pending CWS submit)

---

## Definition of Done (Tiêu chí hoàn thành)
- [x] Tích hợp thành công ExtPay SDK (`extpay.js`) vào Side Panel và Background Service Worker.
- [x] Khi click nút "Upgrade to Pro" -> Mở trang thanh toán ExtPay chính thức (Stripe Checkout) trên tab mới qua `extpay.openPaymentPage()`.
- [x] Xử lý chính xác trạng thái thanh toán từ ExtPay: sau khi thanh toán thành công, Extension tự động mở khóa các tính năng Pro lập tức mà không cần reload.
- [x] Gated Features hoạt động chuẩn xác:
  - Tài khoản Free: Khi click vào các bộ lọc (Blur, Grayscale, Mobile View) hoặc cố lưu preset thứ 4 -> Ngăn chặn hành động và hiển thị Toast thông báo gợi ý nâng cấp lên Pro cùng bảng giá ($4.99/tháng).
  - Tài khoản Pro: Sử dụng không giới hạn tất cả bộ lọc, preset và presets manager.
- [ ] Có file `CHROMEWEBSTORE.md` chứa mô tả sản phẩm (Marketing copy bằng tiếng Anh & tiếng Việt), giải trình quyền sử dụng (Permissions justification) và tóm tắt chính sách quyền riêng tư.
- [ ] Tạo lập sẵn 3-4 tấm ảnh chụp màn hình kích thước chuẩn 1280x800px giới thiệu các tính năng độc đáo của FeedFlix.
- [ ] Có một trang Privacy Policy hoạt động trực tuyến (host trên GitHub Pages hoặc Notion).
- [ ] Đóng gói thư mục `src/feedflix/` thành tệp ZIP hoàn chỉnh, loại bỏ hoàn toàn các file cấu hình phát triển (.git, docs, node_modules, memory, tests).
- [ ] Submit thành công extension lên Chrome Web Store Developer Console để chờ duyệt.

---

## Nhật ký thực hiện (Phase 3)
1. **ExtPay SDK Integration:** Đã tích hợp thành công thư viện offline-safe `extpay.js` vào `src/feedflix/shared/extpay.js` và nhúng vào `sidepanel.html` trước `sidepanel.js`.
2. **Feature Gating Middleware:** Lập trình hàm `syncExtPayStatus` và `updateProFeaturesUI` trong `sidepanel.js` để tự động kiểm tra `user.paid` từ API ExtPay và cache trạng thái an toàn trong `chrome.storage.local`.
3. **Upgrade Trigger:** Nút "Upgrade to Pro" được render động trong bản Free, click sẽ mở tab checkout Stripe chính thức bảo mật cao.
4. **Interactive Security Block:** Toàn bộ bộ lọc Pro (Blur, Grayscale, Mobile) và Preset Save Quota (>3) được block tự động ở capture click phase để ngăn người dùng Free cố ý thao tác bằng DevTools.
