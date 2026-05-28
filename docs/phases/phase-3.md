# Phase 3: Monetization & Publish

> **Goal:** Tích hợp SDK thanh toán ExtPay (Stripe-backed), xây dựng cơ chế khóa/mở các tính năng Pro (Feature Gating), chuẩn bị hồ sơ kiểm duyệt và đóng gói bản ZIP xuất bản chính thức lên Chrome Web Store.
> **Status:** ⬜ Todo

---

## Definition of Done (Tiêu chí hoàn thành)
- [ ] Tích hợp thành công ExtPay SDK vào Side Panel và Background Service Worker.
- [ ] Khi click nút "Upgrade to Pro" -> Mở trang thanh toán ExtPay chính thức (Stripe Checkout) trên tab mới.
- [ ] Xử lý chính xác trạng thái thanh toán từ ExtPay: sau khi thanh toán thành công, Extension tự động mở khóa các tính năng Pro lập tức mà không cần reload.
- [ ] Gated Features hoạt động chuẩn xác:
  - Tài khoản Free: Khi click vào các bộ lọc (Blur, Grayscale, Mobile View) hoặc cố lưu preset thứ 4 -> Hiển thị popup/modal gợi ý nâng cấp lên Pro cùng bảng giá ($4.99/tháng hoặc $29.99 trọn đời).
  - Tài khoản Pro: Sử dụng không giới hạn tất cả bộ lọc, preset và swap nhiều video cùng lúc.
- [ ] Có file `CHROMEWEBSTORE.md` chứa mô tả sản phẩm (Marketing copy bằng tiếng Anh & tiếng Việt), giải trình quyền sử dụng (Permissions justification) và tóm tắt chính sách quyền riêng tư.
- [ ] Tạo lập sẵn 3-4 tấm ảnh chụp màn hình kích thước chuẩn 1280x800px giới thiệu các tính năng độc đáo của FeedFlix.
- [ ] Có một trang Privacy Policy hoạt động trực tuyến (host trên GitHub Pages hoặc Notion).
- [ ] Đóng gói thư mục `src/feedflix/` thành tệp ZIP hoàn chỉnh, loại bỏ hoàn toàn các file cấu hình phát triển (.git, docs, node_modules, memory, tests).
- [ ] Submit thành công extension lên Chrome Web Store Developer Console để chờ duyệt.

---

## Layers & Tasks

### Layer 0 — Monetization & Feature Gating (Thanh toán & Phân quyền - Phụ thuộc Phase 2)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T3.0.1:** Đăng ký tài khoản ExtPay Developer, tạo extension mới và lấy Extension ID duy nhất.
  - **T3.0.2:** Tích hợp thư viện `extpay.js` vào `src/feedflix/shared/` hoặc import trực tiếp trong `sidepanel.html`.
  - **T3.0.3:** Khởi tạo ExtPay Client trong background worker và sidepanel JS, đồng bộ hóa quyền Pro (`proUnlocked`) vào storage local.
  - **T3.0.4:** Thiết kế giao diện Upgrade UI trong Side Panel: nút "Go Pro", hiển thị giá cả ($4.99/tháng hoặc $29.99 một lần), thông tin quyền lợi Pro.
  - **T3.0.5:** Thực hiện phân quyền tính năng (Feature Gating): chèn middleware kiểm tra trạng thái Pro trước khi kích hoạt bộ lọc, lưu preset quá giới hạn, hoặc swap nhiều video.

### Layer 1 — Package & Web Store Submission (Đóng gói & Phát hành - Phụ thuộc Layer 0)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T3.1.1:** Viết file `src/feedflix/CHROMEWEBSTORE.md` chuẩn bị nội dung Listing (Short/Long Description tối ưu từ khóa SEO cho YouTuber, What's New).
  - **T3.1.2:** Viết bản thuyết minh quyền truy cập (Permissions Justification) gửi cho kiểm duyệt viên Chrome để giải thích tại sao cần dùng quyền `activeTab`, `storage`, `sidePanel`.
  - **T3.1.3:** Tạo trang điều khoản chính sách Privacy Policy (không thu thập dữ liệu người dùng) và đưa lên online.
  - **T3.1.4:** Thiết kế các banner giới thiệu sản phẩm kích thước 1280x800px và icon quảng bá 440x280px.
  - **T3.1.5:** Viết script tự động đóng gói ZIP loại bỏ toàn bộ file rác, file ẩn.
  - **T3.1.6:** Thực hiện submit bản ZIP lên Chrome Web Store Console, đóng phí Developer $5 (nếu có) và theo dõi tình trạng duyệt.

---

## Dependencies
- **Phase 2: Pro Features & Polish** phải hoàn thành 100%.

## Notes
- Khi tích hợp ExtPay, cần lưu ý kiểm tra hoạt động ổn định của Service Worker (Background) vì Service Worker trong MV3 có thể tự động dừng hoạt động sau 30 giây rảnh rỗi. Đảm bảo trạng thái Pro được cache trong `chrome.storage.local` để có thể truy xuất tức thì mà không cần đợi API request tới ExtPay server.
