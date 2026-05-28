# ADR-001: Sử dụng Side Panel API thay cho Popup API

**Status:** Accepted  
**Date:** 2026-05-28  
**Author:** Antigravity AI  

---

## Context
Khi phát triển extension FeedFlix, chúng ta cần lựa chọn phương án thiết kế giao diện điều khiển (UI) nơi người dùng tải ảnh thumbnail lên, chỉnh sửa tiêu đề và cấu hình các bộ lọc thẩm mỹ. Giao diện này cần đảm bảo trải nghiệm Kéo & Thả (Drag-and-Drop) mượt mà và không làm mất đi các dữ liệu đang chỉnh sửa khi người dùng tương tác với trang web YouTube bên dưới.

## Options Considered

### Option A: Popup API (`default_popup` trong Manifest)
- ✅ **Pros:** 
  - Là phương án truyền thống, dễ cấu hình và lập trình.
  - Hiển thị ngay bên dưới icon extension rất trực quan.
  - Tương thích tốt với tất cả các phiên bản Chrome cũ.
- ❌ **Cons:**
  - **Tự động đóng (Auto-dismiss):** Khi người dùng click ra ngoài khu vực popup (ví dụ: click vào trang YouTube để cuộn xem feed), popup sẽ bị đóng lập tức và toàn bộ trạng thái form (ảnh base64 đang tải lên, tiêu đề đang gõ dở) sẽ bị xóa sạch nếu không lưu vào storage liên tục.
  - **Không gian chật hẹp:** Kích thước popup bị giới hạn tối đa 800x600px nhưng thường nhỏ hơn nhiều, gây khó khăn cho việc nhúng nhiều trường nhập liệu và các danh sách preset dài.
  - **Kéo thả kém:** Việc kéo thả file từ máy tính vào popup dễ gặp lỗi mất focus hoặc crash extension.

### Option B: Side Panel API (`chrome.sidePanel`)
- ✅ **Pros:**
  - **Duy trì liên tục (Persistent):** Panel xuất hiện cố định ở thanh bên phải của trình duyệt. Người dùng có thể thoải mái click sang tab khác, click cuộn chuột trên trang YouTube bên dưới, click thực hiện các thao tác khác mà Side Panel vẫn mở và giữ nguyên 100% dữ liệu đang nhập liệu.
  - **Kéo thả hoàn hảo:** Trải nghiệm kéo thả file ảnh từ Explorer/Finder vào Side Panel cực kỳ mượt mà, tỷ lệ lỗi bằng 0.
  - **Không gian thoải mái:** Chiều rộng Side Panel có thể co giãn tự nhiên theo ý muốn của người dùng, giao diện hiển thị dọc rất phù hợp để dựng danh sách Preset, các nút toggle điều khiển và form nhập liệu.
- ❌ **Cons:**
  - Chỉ hỗ trợ từ phiên bản Chrome 114 trở lên.
  - Cần viết logic chuyển tiếp tin nhắn (Message Passing) qua Background script để phối hợp với tab hiện tại do Side Panel không có quyền `activeTab` trực tiếp từ các sự kiện click chuột.

## Decision
Chúng ta quyết định chọn **Option B: Side Panel API**.  
Lý do cốt lõi là giải quyết triệt để rủi ro mất mát dữ liệu khi lướt web (Auto-dismiss) của Popup, đồng thời mang lại trải nghiệm kéo thả hình ảnh ưu việt nhất cho YouTubers — những người cần liên tục chuyển đổi qua lại giữa việc chỉnh sửa thumbnail trong panel và cuộn xem feed YouTube chính để so sánh.

## Consequences
- **Positive:** Giao diện điều khiển cực kỳ vững chãi, không bị tự đóng. Trải nghiệm người dùng cao cấp, hiện đại và thuận tiện cho việc kéo thả file.
- **Negative:** Đòi hỏi thêm code cấu hình `chrome.sidePanel.setPanelBehavior` trong Background Service Worker. Không hỗ trợ các trình duyệt Chromium phiên bản cực cũ (<114).
- **Risks:** Đảm bảo giải phóng bộ nhớ (clear cache base64) trong `chrome.storage.session` khi người dùng đóng Side Panel để tránh rò rỉ RAM lâu dài.
