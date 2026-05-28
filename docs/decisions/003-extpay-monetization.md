# ADR-003: Tích hợp Thanh toán ExtPay (Stripe-backed) Không dùng Backend

**Status:** Accepted  
**Date:** 2026-05-28  
**Author:** Antigravity AI  

---

## Context
FeedFlix được định hướng là một sản phẩm thương mại nhằm tạo nguồn doanh thu thụ động bền vững cho nhà phát triển (Solopreneur). Chúng ta cần tích hợp giải pháp thanh toán theo mô hình Freemium ($4.99/tháng hoặc $29.99 trọn đời) để mở khóa các tính năng nâng cao (Pro Features). Giải pháp thanh toán này cần đảm bảo: triển khai nhanh chóng, bảo mật tuyệt đối thông tin thẻ, và có chi phí vận hành/bảo trì tối thiểu để đạt biên lợi nhuận ròng 95%+.

## Options Considered

### Option A: Tự xây dựng Backend API (Firebase/Node.js + Stripe API)
Tự dựng một server API và cơ sở dữ liệu để quản lý tài khoản người dùng, trạng thái đăng ký, và kết nối Webhook với Stripe để cập nhật giao dịch.
- ✅ **Pros:** 
  - Tự chủ 100% về cơ sở dữ liệu và luồng nghiệp vụ.
  - Phí giao dịch chỉ có phí gốc của Stripe (2.9% + $0.30), không mất phí cho bên thứ ba.
  - Dễ dàng mở rộng quy mô lớn hoặc tích hợp thêm nhiều hệ thống khác sau này.
- ❌ **Cons:**
  - **Mất thời gian:** Phải lập trình hệ thống Authentication (Auth), database quản lý User, API routes, Stripe Checkout Session, và xử lý Stripe Webhook bảo mật. Thời gian phát triển tối thiểu 3-5 ngày.
  - **Chi phí vận hành:** Tốn chi phí duy trì server hosting, cơ sở dữ liệu hàng tháng kể cả khi chưa có khách hàng.
  - **Rủi ro bảo mật:** Tự chịu trách nhiệm bảo vệ dữ liệu người dùng, chống tấn công API.

### Option B: Sử dụng dịch vụ ExtPay SDK (ExtensionPay)
Sử dụng giải pháp thanh toán trung gian ExtPay được tối ưu riêng cho Chrome Extension. Dữ liệu thanh toán được Stripe trực tiếp xử lý và quản lý thông qua Client SDK gọn nhẹ.
- ✅ **Pros:**
  - **Không cần Backend:** Triển khai thanh toán trực tiếp ở client-side trong Extension chỉ với khoảng 15-20 dòng code JavaScript. Không cần server, database hay hệ thống auth riêng.
  - **Bảo mật tuyệt đối:** Stripe trực tiếp xử lý thanh toán thông qua trang Stripe Checkout chuẩn PCI, an toàn tuyệt đối cho người dùng.
  - **Launch cực nhanh:** Tích hợp thành công và hoạt động được ngay trong vòng 2 giờ.
  - **Zero Cost Maintenance:** Không tốn phí duy trì server hàng tháng. Chỉ mất một khoản phí hoa hồng giao dịch rất nhỏ khi có người dùng thanh toán. Biên lợi nhuận thực tế vẫn duy trì cực cao (>95%).
- ❌ **Cons:**
  - Phụ thuộc hoàn toàn vào uptime và sự phát triển ổn định của dịch vụ bên thứ ba ExtPay.
  - Ít tính năng tùy biến sâu so với việc tự xây dựng backend riêng.

## Decision
Chúng ta quyết định chọn **Option B: Sử dụng dịch vụ ExtPay SDK**.  
FeedFlix hướng tới mô hình Lean Start-up phát triển nhanh, gọn nhẹ và tối ưu hóa chi phí vận hành. ExtPay giúp chúng ta bỏ qua hoàn toàn công đoạn phát triển backend phức tạp, loại bỏ chi phí máy chủ hàng tháng và đưa sản phẩm lên Chrome Web Store thương mại hóa sớm nhất có thể.

## Consequences
- **Positive:** Tích hợp cổng thanh toán Stripe chính thức cực kỳ nhanh gọn. Không tốn chi phí cố định duy trì server hàng tháng. Quy trình duyệt Chrome Web Store diễn ra nhanh hơn vì không chứa mã nguồn gọi API ngoài phức tạp.
- **Negative:** Nếu ExtPay server gặp sự cố (downtime), việc kiểm tra bản quyền của user có thể bị gián đoạn.
- **Mitigation (Khắc phục rủi ro):** Cache trạng thái Pro của người dùng vào `chrome.storage.local` kèm theo timestamp kiểm tra lần cuối. Nếu ExtPay server downtime, extension sẽ tạm thời sử dụng trạng thái Pro đã cache trong vòng 48 giờ trước khi yêu cầu sync lại, đảm bảo trải nghiệm sử dụng không bị gián đoạn.
