# Design Specification: FeedFlix UI/UX and DOM Injection Engine

> **Date:** 2026-05-28
> **Topic:** Giao diện Side Panel & Cơ chế Swapping Shadow DOM trên YouTube
> **Status:** ✅ Approved

---

## 1. UI/UX Design System (Side Panel)

Side Panel của FeedFlix được thiết kế theo phong cách **Premium Dark Mode** mặc định để mang lại trải nghiệm đồng bộ nhất với giao diện của YouTube và tạo cảm giác hiện đại, sang trọng cho các Content Creators.

### 1.1 CSS Theme Tokens & Color Palette
Chúng ta sử dụng các CSS variables tùy chỉnh để duy trì tính nhất quán:

```css
:root {
  /* Color Palette */
  --bg-primary: #0f0f15;      /* Nền tối chính, hơi xanh sâu */
  --bg-secondary: #1a1a24;    /* Nền phụ cho các card/section */
  --bg-glass: rgba(26, 26, 36, 0.7); /* Nền Glassmorphism */
  
  --accent-purple: #8b5cf6;   /* Tím Neon chủ đạo (Brand Color) */
  --accent-purple-hover: #a78bfa;
  --accent-neon-green: #10b981;/* Xanh lá neon cho các thông báo/active status */
  
  --border-color: rgba(139, 92, 246, 0.2); /* Viền tím mỏng */
  --border-color-hover: rgba(139, 92, 246, 0.5);
  
  --text-main: #f3f4f6;       /* Chữ sáng chính */
  --text-muted: #9ca3af;      /* Chữ xám phụ */
  
  /* Typography */
  --font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  
  /* Shadows & Radius */
  --radius-lg: 12px;
  --radius-md: 8px;
  --shadow-glow: 0 0 15px rgba(139, 92, 246, 0.3);
}
```

### 1.2 Layout & Component Sections

Side Panel có chiều rộng co giãn (250px - 400px), hiển thị cuộn dọc mượt mà với thanh scrollbar ẩn hiện thanh lịch.

#### A. Header
- Logo chữ `FeedFlix` phong cách Gradient (Tím sang Hồng Neon).
- Badge phiên bản nhỏ `v0.1.0`.
- Nút bật/tắt ngôn ngữ nhanh (EN/VI).

#### B. Upload Zone (Vùng tải ảnh)
- Thiết kế hình hộp chữ nhật bo góc nét đứt tím nhạt.
- Hỗ trợ Kéo & Thả (Drag-and-Drop) file hình ảnh.
- Khi rê ảnh lên, viền chuyển thành tím neon sáng và đổi hiệu ứng nét liền.
- Khi ảnh đã được tải lên: Hiển thị ảnh xem trước (crop 16:9 chuẩn), kèm nút xóa ảnh (icon ❌ nhỏ ở góc phải).

#### C. Metadata Inputs (Thông tin Video)
- **Title Input:** Ô text lớn, font Inter, hỗ trợ hiển thị đếm ký tự (0/100).
- **Channel Inputs:** Nhập tên kênh, và một nút tải ảnh Avatar kênh tùy chỉnh (kèm nút click nhanh "Dùng avatar mặc định").
- **Metrics Group (Lượt xem & Thời gian):** 2 ô nhập nhỏ nằm cạnh nhau để nhập số view (e.g. `250K views`) và thời gian đăng (e.g. `5 hours ago`).

#### D. Core Action Buttons (Nút hành động chính)
- **Nút "Inject into Feed" (Chèn vào Feed):** Nút tím neon lớn, có hiệu ứng shadow glow tím đẹp mắt. Khi di chuột qua (hover), nút sẽ sáng hơn và nhích nhẹ lên trên.
- **Nút "Reset Feed" (Khôi phục):** Nút viền bán trong suốt màu đỏ nhạt, trả YouTube về nguyên bản khi click.
- **Nút "Select Video on Page" (Chọn video thủ công):** Icon con trỏ chuột, kích hoạt chế độ rê chuột chọn video card đích.

#### E. Pro Filters Section (Bộ lọc thẩm mỹ - Phụ thuộc Trạng thái Pro)
- Các nút toggle chuyển mạch (switch sliders) trượt cực kỳ êm ái:
  - **Squint Test (Blur):** Làm mờ video.
  - **Grayscale:** Lọc trắng đen.
  - **Mobile View:** Bóp chiều rộng màn hình.
- Các nút này sẽ có icon khóa 🔒 nhỏ nếu user chưa nâng cấp Pro.

---

## 2. YouTube DOM Injection Engine (Content Script)

Để thực hiện swapping (thay thế) các phần tử video trên YouTube mà không bị phá vỡ cấu trúc CSS của trang gốc và vượt qua được cơ chế DOM Virtualization khi scroll, chúng ta xây dựng nhân **Swap Engine** cô lập.

### 2.1 YouTube DOM Target Selectors (2025/2026 Standard)

YouTube sử dụng các thẻ Web Component đặc thù, cấu trúc thay đổi tùy theo từng trang:

| Trang YouTube | Thẻ bọc ngoài (Card Selector) | Thẻ tiêu đề (Title Selector) | Thẻ ảnh thu nhỏ (Thumbnail Selector) |
|---|---|---|---|
| **Trang chủ (Homepage)** | `ytd-rich-item-renderer` | `#video-title-link`, `#video-title` | `ytd-thumbnail a#thumbnail` |
| **Tìm kiếm (Search)** | `ytd-video-renderer` | `#video-title` | `ytd-thumbnail a#thumbnail` |
| **Đề xuất bên phải (Sidebar)** | `ytd-compact-video-renderer` | `#video-title` | `ytd-thumbnail a#thumbnail` |

### 2.2 Shadow DOM Isolation Structure (Cơ chế cô lập)

Khi tiến hành swap, thay vì ghi đè trực tiếp các thẻ HTML của YouTube (dễ bị code YouTube phát hiện và re-render đè lại, hoặc lỗi CSS), ta chèn một **Shadow DOM** đè lên trên card video gốc:

1. **Tìm video card mục tiêu:** Ví dụ lấy thẻ `ytd-rich-item-renderer` đầu tiên.
2. **Tạo Shadow Host:** Chèn một thẻ `div` tùy chỉnh làm host (`class="feedflix-mockup-host"`) vào ngay bên trong video card đó.
3. **Mở Shadow Root:**
   ```javascript
   const shadowRoot = hostElement.attachShadow({ mode: 'open' });
   ```
4. **Ẩn nội dung gốc của YouTube:** Áp dụng CSS `display: none !important;` (hoặc bóp nhỏ chiều cao về 0) lên các thẻ con gốc của `ytd-rich-item-renderer` nhưng KHÔNG xóa chúng đi. Điều này giúp khôi phục (Reset) cực kỳ nhanh.
5. **Render Giao diện Mockup cô lập:** Render cấu trúc video card giả lập giống hệt cấu trúc gốc của YouTube vào trong Shadow Root, kèm theo CSS cô lập riêng của FeedFlix.

#### Sơ đồ cấu trúc Shadow DOM:
```html
<ytd-rich-item-renderer>
  <!-- Các thẻ gốc của YouTube bị ẩn đi -->
  <div id="content" style="display: none !important;">
    ... (Thumbnail & Metadata thật của YouTube) ...
  </div>
  
  <!-- Shadow Host được inject bởi FeedFlix -->
  <div class="feedflix-mockup-host">
    #shadow-root (open)
      <style>
        /* CSS cô lập hoàn toàn của FeedFlix */
        .mockup-card { display: flex; flex-direction: column; position: relative; }
        .thumbnail-container { position: relative; width: 100%; aspect-ratio: 16/9; border-radius: 12px; overflow: hidden; }
        .thumbnail-img { width: 100%; height: 100%; object-fit: cover; }
        .badge-sandbox { position: absolute; top: 8px; left: 8px; background: rgba(139,92,246,0.9); color: white; font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: bold; border: 1px solid #a78bfa; }
        .metadata-container { display: flex; margin-top: 12px; gap: 12px; }
        .avatar { width: 36px; height: 36px; border-radius: 50%; }
        .title { font-size: 14px; font-weight: 500; color: #f1f1f1; line-height: 20px; }
      </style>
      
      <div class="mockup-card">
        <div class="thumbnail-container">
          <img class="thumbnail-img" src="[base64_thumbnail]" />
          <div class="badge-sandbox">FeedFlix Sandbox</div>
        </div>
        <div class="metadata-container">
          <img class="avatar" src="[base64_channel_avatar]" />
          <div>
            <div class="title">[Tiêu đề video Mockup]</div>
            <div class="channel-name">[Tên Kênh]</div>
            <div class="metrics">[Số view] • [Thời gian đăng]</div>
          </div>
        </div>
      </div>
  </div>
</ytd-rich-item-renderer>
```

### 2.3 MutationObserver & Virtual Scroll Resolution

YouTube dùng cơ chế Virtual Scroll (chỉ render các thẻ nằm trong viewport, khi scroll xuống các thẻ trên cùng sẽ bị tái sử dụng DOM hoặc bị gỡ bỏ).

**Giải quyết:**
1. Khi user thực hiện Inject, ta lưu cấu hình Mockup kèm theo thông tin định danh vị trí (Index của thẻ card, hoặc ID video gốc bị đè).
2. Thiết lập `MutationObserver` theo dõi sự thay đổi của container chứa video grid (`ytd-rich-grid-renderer`).
3. Mỗi khi phát hiện có node mới được thêm vào hoặc thay đổi thuộc tính:
   - Quét qua các card mục tiêu.
   - Nếu phát hiện card đích đã swap bị YouTube tái dựng (mất đi thẻ `.feedflix-mockup-host`), ta lập tức chạy hàm `injectShadowOverlay()` để tái áp dụng mockup Shadow DOM tức thời.
   - Quá trình này diễn ra dưới 10ms, người dùng không hề cảm nhận thấy sự nhấp nháy giao diện.

---

## 3. Interactive User Swapping Flow

```mermaid
sequenceDiagram
    actor Creator as 👤 Creator
    participant SP as Side Panel UI
    participant BG as Background Service Worker
    participant CS as Content Script
    participant YT as YouTube DOM

    Creator->>SP: Tải lên thumbnail & nhập title
    Creator->>SP: Click "Select Video on Page"
    SP->>BG: Message: START_SELECT_MODE
    BG->>CS: Relay Message
    CS->>YT: Highlight video cards khi di chuột qua (neon border)
    Creator->>YT: Click chọn video card cụ thể
    YT-->>CS: Bắt sự kiện click & chặn điều hướng mặc định
    CS->>SP: Message: TARGET_SELECTED (chứa targetIndex, channel info)
    SP->>Creator: Hiển thị video đã chọn và nạp avatar mặc định của kênh đó
    Creator->>SP: Click "Inject into Feed"
    SP->>BG: Message: SWAP_THUMBNAIL (chứa mockup base64 + metadata)
    BG->>CS: Relay Message
    CS->>YT: Inject Shadow DOM mockup overlay đè lên card mục tiêu
    CS->>YT: Kích hoạt MutationObserver theo dõi vị trí card
    YT-->>Creator: Giao diện video mới hiển thị nổi bật trên YouTube!
    Creator->>SP: Click "Reset Feed"
    SP->>BG: Message: RESET_FEED
    BG->>CS: Relay Message
    CS->>YT: Gỡ bỏ Shadow DOM host & khôi phục style gốc của YouTube
```

---

> Tài liệu Spec này là cơ sở kỹ thuật cốt lõi để lập trình viên (hoặc các AI coding sub-agents) tiến hành viết code cho các module `swap-engine.js` và `sidepanel.js` mà không bị lệch định hướng thiết kế.
