# Architecture — FeedFlix: YouTube Live Thumbnail & CTR Sandbox

> Tài liệu mô tả kiến trúc kỹ thuật của dự án FeedFlix.
> AI cập nhật file này sau Phase 0 và khi có thay đổi kiến trúc lớn.
> Last updated: 2026-05-28

---

## 1. System Overview

FeedFlix hoạt động như một hệ thống client-side Chrome Extension hoàn chỉnh, tận dụng cơ chế Message Passing của Chrome để điều phối dữ liệu giữa **Side Panel UI** (giao diện cấu hình), **Background Service Worker** (trung chuyển) và **Content Script** (trực tiếp tương tác với YouTube DOM).

```mermaid
graph TD
    subgraph "Extension Package (src/feedflix/)"
        BG["background.js<br/>(Service Worker)"]
        SP["sidepanel/<br/>(Side Panel UI)"]
        CS["content/<br/>(Content Script)"]
        I18N["_locales/<br/>(en + vi)"]
      	SH["shared/<br/>(constants, storage, i18n)"]
    end

    subgraph "YouTube Tab"
        YT["youtube.com DOM"]
        MO["MutationObserver<br/>(Theo dõi infinite scroll)"]
        SHADOW["Shadow DOM Host<br/>(Mockup Card Overlay)"]
    end

    subgraph "Storage Layer"
        LOCAL["chrome.storage.local<br/>(Presets, Settings, Pro Status)"]
        SESSION["chrome.storage.session<br/>(Tạm thời lưu base64 thumbnail nháp)"]
    end

    USER["👤 Creator"] --> SP
    SP -->|"message: SWAP_THUMBNAIL"| BG
    BG -->|"tabs.sendMessage"| CS
    CS --> MO
    MO -->|"re-inject mockup"| CS
    CS -->|"Shadow DOM inject"| SHADOW
    SHADOW --> YT
    SP --> LOCAL
    SP --> SESSION
    I18N --> SP
    I18N --> CS
    SH --> SP
    SH --> CS
```

---

## 2. Tech Stack

| Layer | Technology | Reason |
|-------|------------|--------|
| **Core Extension** | Manifest V3 | Tiêu chuẩn bắt buộc hiện nay của Chrome Extension, tối ưu bảo mật và hiệu năng. |
| **Frontend UI** | Vanilla HTML5 / Vanilla CSS3 / Vanilla JS | Giữ dung lượng cực nhẹ (<500KB bundle), tốc độ load tức thì, không bị overhead bởi các JS frameworks. |
| **Styling** | Vanilla CSS (Variables, Flexbox, Grid) | Dễ dàng tùy biến, tạo hiệu ứng Glassmorphism hiện đại, responsive mượt mà trong Side Panel. |
| **Payment Gateway**| ExtPay SDK (Stripe-backed) | Giải pháp thanh toán freemium/subscription tối ưu nhất cho Chrome Extension không dùng backend. Cực kỳ an toàn, duyệt CWS nhanh. |
| **DOM Isolation** | Shadow DOM (`mode: 'open'`) | Cô lập giao diện mockup khỏi CSS global của YouTube, chống bể layout do YouTube update CSS. |
| **State & Storage**| `chrome.storage.local` + `chrome.storage.session` | Lưu trữ cấu hình cục bộ bảo mật, chia vùng nhớ tạm (Session) và lâu dài (Local) để tối ưu RAM. |
| **Localization** | Chrome Extension native i18n (`_locales/`) | Đa ngôn ngữ chuẩn hóa, tối ưu hiệu năng dịch tự động. |

---

## 3. Data Models

### 3.1 Preset Model
Dùng để lưu trữ các bộ nháp (thumbnail & metadata) lâu dài trong `chrome.storage.local`.

```typescript
interface Preset {
  id: string;               // UUID ngẫu nhiên
  name: string;             // Tên preset do user đặt (e.g. "Draft A - Red Alert")
  title: string;            // Tiêu đề video mockup
  thumbnail: string;        // Data URL (base64) của ảnh thumbnail đã tối ưu
  channelName: string;      // Tên kênh giả lập
  channelAvatar: string;    // Data URL (base64) của avatar kênh
  views: string;            // Số view giả lập (e.g., "150K views")
  uploadTime: string;       // Thời gian upload giả lập (e.g., "3 hours ago")
  createdAt: number;        // Epoch timestamp
}
```

### 3.2 Extension Settings Model
Lưu trữ trạng thái ứng dụng cục bộ trong `chrome.storage.local`.

```typescript
interface ExtensionSettings {
  proUnlocked: boolean;     // Trạng thái Pro (được sync từ ExtPay)
  theme: 'dark' | 'light';  // Giao diện Side Panel (mặc định 'dark')
  defaultLocale: string;    // Ngôn ngữ cài đặt (e.g., 'en' hoặc 'vi')
  savedPresetsCount: number;// Số preset đã lưu (để kiểm tra giới hạn Free Tier)
}
```

---

## 4. Inter-Process Communication (IPC) Design

Hệ thống giao tiếp thông qua cơ chế Message Passing của Chrome:

| Action Message | Source | Target | Payload | Description |
|----------------|--------|--------|---------|-------------|
| `SWAP_THUMBNAIL`| Side Panel | Content Script | `{ title, thumbnail, channelName, channelAvatar, views, uploadTime, targetIndex? }` | Thực hiện swap video cụ thể trên feed YouTube. |
| `RESET_FEED` | Side Panel | Content Script | `none` | Gỡ bỏ toàn bộ Shadow DOM mockup và khôi phục feed. |
| `START_SELECT_MODE` | Side Panel | Content Script | `none` | Kích hoạt chế độ click-to-select video card trên YouTube. |
| `TARGET_SELECTED` | Content Script | Side Panel | `{ targetIndex, originalTitle, originalChannel }` | Báo cáo về Side Panel sau khi user click chọn 1 video trên feed. |
| `SYNC_PRO_STATUS` | Side Panel (ExtPay)| Content/BG | `{ proUnlocked: boolean }` | Đồng bộ hóa quyền lợi Pro trên toàn extension. |

---

## 5. Folder Structure

Tất cả code của extension sẽ nằm trong `src/feedflix/` thuộc cấu trúc monorepo:

```
src/feedflix/
├── manifest.json                   # Định nghĩa quyền và cấu hình extension
├── background.js                   # Service Worker trung chuyển message, setPanelBehavior
├── _locales/                       # Bản dịch đa ngôn ngữ
│   ├── en/messages.json            # Bản dịch Tiếng Anh
│   └── vi/messages.json            # Bản dịch Tiếng Việt
├── shared/                         # Các module dùng chung
│   ├── constants.js                # Các selectors YouTube, config mặc định
│   ├── storage.js                  # Lớp trừu tượng quản lý local/session storage
│   └── i18n.js                     # Bộ biên dịch DOM tự động
├── sidepanel/                      # Giao diện điều khiển Side Panel
│   ├── sidepanel.html
│   ├── sidepanel.css
│   └── sidepanel.js
├── content/                        # Scripts chạy trực tiếp trên youtube.com
│   ├── content.js                  # Lắng nghe message và khởi chạy
│   ├── content.css                 # CSS chung cho overlay, highlight
│   └── swap-engine.js              # Nhân swap core, Shadow DOM builder, MutationObserver
└── icons/                          # Chứa bộ icons bắt buộc
    ├── icon-16.png
    ├── icon-48.png
    └── icon-128.png
```

---

## 6. Key Decisions

Để xem phân tích sâu các quyết định thiết kế kiến trúc, tham khảo các tài liệu ADR sau:
1. [ADR 001: Side Panel API over Popup](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/001-side-panel-over-popup.md) — Giúp duy trì giao diện cấu hình persistent và tạo trải nghiệm kéo thả kéo thả ảnh tối ưu.
2. [ADR 002: Shadow DOM Isolation](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/002-shadow-dom-injection.md) — Tránh xung đột CSS của YouTube và chống vỡ layout khi YouTube áp dụng DOM virtualization.
3. [ADR 003: ExtPay Monetization](file:///Users/hoangkien/Youtube/auto-yt/extensions/docs/decisions/003-extpay-monetization.md) — Mô hình kiếm tiền freemium nhanh gọn, bảo mật không cần backend, tối ưu chi phí vận hành.

---

## 7. Risks & Mitigations

| Risk (Rủi ro) | Impact (Ảnh hưởng) | Mitigation (Giải pháp khắc phục) |
|---|---|---|
| **YouTube thay đổi DOM / CSS selectors** | Cao. Khiến engine không tìm thấy video card hoặc thumbnail. | Đặt toàn bộ selectors tập trung vào `shared/constants.js`. Sử dụng nhiều selector dự phòng (fallback) như tìm theo thuộc tính `[src*="i.ytimg.com"]` thay vì chỉ phụ thuộc vào ID/class của YouTube. |
| **Tràn bộ nhớ do ảnh base64 quá lớn** | Trung bình. Gây lag trình duyệt của user. | Giới hạn dung lượng upload 4MB. Tự động resize/nén ảnh về kích thước chuẩn của YouTube (1280x720px) ở phía client bằng Canvas API trước khi lưu base64. Chỉ lưu base64 tạm thời vào `chrome.storage.session`. |
| **YouTube DOM Virtualization (Infinite Scroll)** | Cao. Khi người dùng scroll xuống dưới, các card video trên cùng bị gỡ bỏ, khi scroll lên lại chúng được render lại khiến mockup biến mất. | Sử dụng `MutationObserver` kết hợp lưu trữ target index / video ID đang active. Khi DOM thay đổi hoặc card tái xuất hiện, engine tự động phát hiện và re-inject mockup Shadow DOM lập tức. |
| **Quá trình duyệt Chrome Web Store bị chậm do xin nhiều quyền** | Thấp. Kéo dài thời gian duyệt lên 1-2 tuần. | Chỉ sử dụng các quyền tối thiểu: `storage`, `sidePanel`, `activeTab`. Tránh xin quyền host rộng `*://*/*`, chỉ giới hạn cụ thể trong `https://*.youtube.com/*`. Điều này giúp thời gian duyệt giảm xuống chỉ còn 24-48 giờ. |

---

> Tài liệu này được duy trì và cập nhật liên tục bởi Antigravity Agent trong suốt quá trình phát triển dự án.
