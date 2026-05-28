# Project Brief: FeedFlix — YouTube Live Thumbnail & CTR Sandbox

> File này chứa ý tưởng ban đầu của project FeedFlix.
> AI đọc file này đầu tiên trong Phase 0 để hiểu context.

---

## Mô tả ý tưởng

**FeedFlix** là một Chrome Extension (Manifest V3) cho phép YouTubers và Content Creators xem trước (preview) và "thử lửa" (stress-test) các thumbnail và tiêu đề video tùy chỉnh trực tiếp trên giao diện YouTube thật (Homepage, Search Results, Sidebar). Việc này giúp creators đánh giá mức độ nổi bật, tính thẩm mỹ, và tối ưu hóa tỷ lệ nhấp chuột (CTR) trước khi chính thức xuất bản video.

---

## Target Users
- **Primary:** YouTubers, Video Creators, Video Editors muốn tối ưu CTR cho video.
- **Secondary:** YouTube SEO Specialists, Marketing Agencies quản lý các kênh lớn cần test nhiều phương án thumbnail/title trước khi publish.

## Problem
- Các creator thường gặp khó khăn trong việc đánh giá thumbnail và title của mình khi đứng cạnh các video khác trên feed thật của người dùng.
- Các công cụ mockup hiện tại chỉ hiển thị độc lập hoặc trên một giao diện giả lập tĩnh, không mang lại cảm giác chân thực của một feed YouTube sống động và cá nhân hóa.
- Quá trình upload unlisted rồi thay đổi thumbnail mất thời gian và không tối ưu.

## Key Features (brain dump)
- **Tải lên Thumbnail tùy chỉnh:** Kéo thả hoặc click để tải lên ảnh thumbnail mới (hỗ trợ PNG, JPG, WebP).
- **Edit Metadata linh hoạt:** Nhập tiêu đề mới, tên kênh, số lượt xem, thời gian upload để kiểm tra độ hiển thị của chữ.
- **Chèn (Inject) vào Feed thật:** Tìm kiếm và swap (thay thế) vị trí đầu tiên hoặc bất kỳ vị trí nào trên feed YouTube hiện tại bằng video mockup của bạn.
- **MutationObserver:** Tự động duy trì việc thay thế kể cả khi cuộn chuột vô hạn (infinite scroll) trên YouTube.
- **Reset Feed nhanh:** Phục hồi feed YouTube về trạng thái ban đầu chỉ với một click.
- **Bộ lọc Pro (Phase 2):** 
  - *Squint Test (Blur):* Làm mờ feed để kiểm tra tiêu điểm thị giác của thumbnail.
  - *Grayscale:* Chuyển sang trắng đen để kiểm tra độ tương phản sáng tối.
  - *Mobile Simulator:* Giả lập hiển thị trên màn hình điện thoại di động nhỏ.
- **Preset Manager (Phase 2):** Lưu và quản lý các draft (bộ thumbnail + title) để so sánh nhanh.
- **Monetization (Phase 3):** Tích hợp ExtPay thu phí $4.99/tháng hoặc $29.99 trọn đời để mở khóa các tính năng Pro.

## Tech Preferences
- **Platform:** Chrome Extension Manifest V3 (Native JS/CSS).
- **UI:** Side Panel API thay vì Popup (persistent, dễ kéo thả thumbnail).
- **DOM Injection:** Shadow DOM isolation để bảo vệ styles của extension không bị phá vỡ bởi CSS của YouTube.
- **i18n:** Đa ngôn ngữ từ đầu (Tiếng Anh - mặc định + Tiếng Việt).
- **Payment:** ExtPay (Stripe-backed).

## Constraints
- Không dùng React/Tailwind ở frontend của Extension để giữ dung lượng nhẹ dưới 500KB và bảo đảm hiệu năng tối đa.
- Không dùng backend phức tạp ở MVP, lưu trữ draft thông qua `chrome.storage.local` và ảnh tạm qua `chrome.storage.session`.
- Tuân thủ quy trình kiểm duyệt của Chrome Web Store (chỉ xin quyền tối thiểu `activeTab`, `storage`, `sidePanel`).

---

> ℹ️ Đây là tài liệu Brief chính thức của FeedFlix để định hướng quá trình phát triển.
