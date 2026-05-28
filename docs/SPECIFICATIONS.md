# Specifications: FeedFlix — YouTube Live Thumbnail & CTR Sandbox

> Chi tiết requirements và chức năng của dự án FeedFlix.

---

## Functional Requirements

### 1. Upload & Metadata Editing (Side Panel UI)
- **Tải lên Thumbnail:** Hỗ trợ kéo thả (drag-and-drop) hoặc click để chọn ảnh từ máy tính (định dạng JPG, PNG, WebP). Dung lượng tối đa 4MB.
  - Ảnh sẽ được đọc dưới dạng Data URL (base64) để lưu trữ tạm thời trong `chrome.storage.session` (tự động xóa khi tắt browser để tối ưu bộ nhớ) hoặc `chrome.storage.local` (nếu lưu preset).
- **Biên tập tiêu đề (Title):** Ô nhập văn bản hỗ trợ tối đa 100 ký tự (giới hạn của YouTube). Có bộ đếm ký tự trực quan.
- **Biên tập Channel & Metrics:**
  - Nhập tên kênh (Channel Name).
  - Tải lên ảnh đại diện kênh (Channel Avatar) tùy chỉnh, hoặc tự động giữ nguyên avatar của video gốc bị thay thế.
  - Nhập số lượt xem giả lập (ví dụ: `150K views` hoặc `1.2M views`).
  - Nhập thời gian tải lên giả lập (ví dụ: `3 hours ago` hoặc `1 day ago`).

### 2. Swap Engine & Feed Injection (Content Script)
- **Chế độ Swap mặc định:** Thay thế video đầu tiên (vị trí top-left) trên trang chủ YouTube khi click "Inject into Feed".
- **Chế độ Click-to-select (Chọn mục tiêu):** 
  - Người dùng click vào nút "Select Video on Page" trong Side Panel.
  - Một overlay mờ màu tím neon xuất hiện trên trang YouTube. Khi di chuột qua các video card, card đó sẽ được highlight (viền neon mỏng).
  - Người dùng click vào video mong muốn -> Side Panel ghi nhận đích và thực hiện thay thế ngay lập tức.
- **Shadow DOM Isolation:**
  - Để tránh việc CSS của YouTube làm vỡ giao diện video mockup, hoặc các thay đổi class của YouTube làm mất style, extension sẽ chèn một **Shadow DOM** (`mode: 'open'`) làm overlay đè lên trên card video gốc.
  - Giao diện mockup được dựng trong Shadow DOM với CSS cô lập hoàn toàn.
  - Có một badge nhỏ `"FeedFlix Sandbox"` màu tím neon ở góc trên bên trái của thumbnail giả lập để creator phân biệt được đâu là video thật và đâu là mockup của họ.
- **Duy trì hiển thị (MutationObserver):**
  - YouTube là một Single Page Application cực kỳ dynamic, liên tục re-render và sử dụng cơ chế ảo hóa DOM (DOM virtualization) khi cuộn trang.
  - Một `MutationObserver` sẽ theo dõi các thay đổi trên DOM của YouTube. Nếu phát hiện card video đã swap bị thay đổi cấu trúc hoặc bị YouTube re-render về nguyên bản, engine sẽ tự động re-inject Shadow DOM mockup ngay lập tức mà không cần người dùng thao tác lại.

### 3. Feed Restoration (Khôi phục Feed)
- Nút **"Reset Feed"** trong Side Panel sẽ xóa bỏ tất cả các Shadow DOM overlay được inject bởi FeedFlix, khôi phục feed YouTube nguyên thủy ngay lập tức.
- Tự động reset feed khi tab YouTube được F5 (reload) hoặc điều hướng sang trang khác (như Watch page), đảm bảo không ảnh hưởng đến trải nghiệm lướt web thông thường của người dùng.

### 4. Bộ lọc thẩm mỹ Pro (Phase 2)
- **Squint Test (Blur):** Áp dụng hiệu ứng `filter: blur(6px)` lên toàn bộ feed YouTube (hoặc riêng phần thumbnail mockup) để kiểm tra xem thumbnail có đủ độ tương phản và tiêu điểm thị giác khi mắt người dùng lướt nhanh hay không.
- **Grayscale:** Áp dụng `filter: grayscale(100%)` để loại bỏ màu sắc, giúp đánh giá độ tương phản sáng tối (value contrast) và phân bổ bố cục hình khối của thumbnail.
- **Mobile Viewport Simulator:** 
  - Thu nhỏ chiều rộng của feed chính hoặc hiển thị một khung preview nhỏ kích thước 360px trong Side Panel để creator nhìn rõ thumbnail của họ trông thế nào trên màn hình điện thoại di động nhỏ (nơi chiếm 70%+ traffic YouTube).

### 5. Preset Manager (Phase 2)
- Cho phép người dùng lưu bộ draft hiện tại (gồm thumbnail base64 + tiêu đề + metadata) thành một Preset với tên tùy chọn (ví dụ: *"Option A - Red Banner"*, *"Option B - Close up"*).
- Bản **Free:** Hỗ trợ tối đa 3 Presets lưu trong máy.
- Bản **Pro:** Không giới hạn số lượng Presets.

### 6. Đa ngôn ngữ (i18n)
- Hỗ trợ hoàn toàn Tiếng Anh (English - mặc định) và Tiếng Việt (Vietnamese) từ giao diện Side Panel cho đến các câu thông báo, badge trên trang YouTube. Tự động chuyển đổi dựa theo cấu hình ngôn ngữ của Chrome.

### 7. Monetization (ExtPay Integration - Phase 3)
- Sử dụng **ExtPay** làm cổng thanh toán chính (kết nối trực tiếp với Stripe).
- **Free Tier:** 
  - Swap thumbnail & title cơ bản trên Homepage/Search.
  - Reset feed.
  - Lưu tối đa 3 presets.
- **Pro Tier ($4.99/mo hoặc $29.99 trọn đời):**
  - Mở khóa Squint Test (Blur), Grayscale, Mobile Simulator.
  - Không giới hạn Presets.
  - Swap nhiều video cùng lúc trên trang (Niche Sandbox Grid - giúp test thumbnail cạnh các video của đối thủ cạnh tranh trực tiếp).

---

## Non-Functional Requirements

### 1. Performance & Memory Efficiency
- **Siêu nhẹ:** Toàn bộ Extension bundle khi đóng gói ZIP phải có dung lượng dưới 500KB.
- **Bộ nhớ tối ưu:** Vì ảnh thumbnail có dung lượng lớn (base64 chiếm nhiều RAM), extension chỉ sử dụng `chrome.storage.session` để lưu trữ ảnh tạm thời khi đang edit. Ảnh chỉ lưu vào `chrome.storage.local` khi người dùng lưu Preset cố định.
- **Không Block Main Thread:** Việc query DOM của YouTube và áp dụng `MutationObserver` phải được tối ưu hóa cực đoan (sử dụng debounce, giới hạn scope query trong khu vực viewport) để không làm giảm khung hình (FPS) khi người dùng scroll YouTube.

### 2. Privacy & Security
- **Offline-first:** 100% dữ liệu hình ảnh và tiêu đề được xử lý cục bộ trên thiết bị của người dùng. Không upload lên bất kỳ máy chủ nào khác.
- **Quyền tối thiểu (Least Privilege):** Chỉ xin quyền `activeTab`, `storage`, `sidePanel`. Không xin quyền rộng `chrome://*` hay `all_urls` để đảm bảo qua vòng duyệt tự động của Chrome Web Store trong 24-48 giờ.

### 3. UI/UX Design Excellence
- Giao diện Side Panel sử dụng ngôn ngữ thiết kế **Premium Dark Mode** mặc định để hòa hợp với giao diện Dark Mode của YouTube.
- Sử dụng hiệu ứng **Glassmorphism** (backdrop-filter mờ, viền bán trong suốt) tạo cảm giác cực kỳ hiện đại và sang trọng.
- Font chữ: **Inter** hoặc **Outfit** (load từ Google Fonts).
- Micro-animations mượt mà cho các tương tác: kéo thả file, bật tắt bộ lọc, lưu preset, và khi inject thành công.

---

> ℹ️ Specs này là kim chỉ nam cho việc kiểm thử và nghiệm thu các tính năng trong suốt các Phase phát triển.
