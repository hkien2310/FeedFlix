# Layer 3 — Integration Testing & Optimization (FeedFlix Phase 1)

> Tasks này phụ thuộc vào Layer 2 — Content Script & Swap Engine.
> Status: ⬜ Todo

---

## Quy tắc
- ✅ Tất cả tasks trong layer này phụ thuộc vào sự sẵn sàng của Layer 2.
- ✅ Mỗi task xong → tích chọn hoàn thành.
- ✅ Khi **TẤT CẢ** tasks Done → Hoàn tất Phase 1, chuyển sang Phase 2.

---

## Checklist Kiểm thử Liên thông (Integration Checklist)

### 1. Cài đặt Unpacked Extension
- [ ] **T1.3.1:** Mở trình duyệt Chrome -> Truy cập `chrome://extensions/`.
- [ ] Bật chế độ **Developer Mode** (Góc trên cùng bên phải).
- [ ] Click **Load Unpacked** -> Chọn thư mục `/Users/hoangkien/Youtube/auto-yt/extensions/src/feedflix/`.
- [ ] Xác nhận: Extension FeedFlix hiển thị bình thường, không có bất kỳ thông báo lỗi hoặc cảnh báo màu đỏ nào.

### 2. Mở Side Panel
- [ ] **T1.3.2:** Ghim (Pin) extension FeedFlix lên thanh công cụ.
- [ ] Click vào icon FeedFlix màu tím.
- [ ] Xác nhận: Side Panel tự động trượt mở ở bên phải trình duyệt mượt mà.
- [ ] Giao diện hiển thị đúng chuẩn Dark Mode cao cấp với font chữ Inter và Glassmorphism sang trọng.

### 3. Tải lên Thumbnail & Chèn mặc định
- [ ] **T1.3.3:** Kéo thả một hình ảnh nháp từ máy tính vào vùng upload (hoặc click để chọn).
- [ ] Xác nhận: Ảnh preview hiển thị đúng tỷ lệ 16:9 sắc nét.
- [ ] Nhập tiêu đề video giả lập, tên kênh, lượt xem, thời gian đăng.
- [ ] Nhấn nút **"Inject Mockup into Feed"** (khi đang ở trang chủ youtube.com).
- [ ] Xác nhận: Video card đầu tiên trên trang chủ YouTube được thay thế bằng hình ảnh và tiêu đề nháp của bạn, có kèm badge màu tím neon `"Hộp cát FeedFlix"`.

### 4. Click-to-select (Chọn mục tiêu thủ công)
- [ ] **T1.3.4:** Nhấn nút **"Select Video Target on Page"** trong Side Panel.
- [ ] Xác nhận: Nút chuyển sang trạng thái active màu xanh lá, con trỏ chuột toàn trang đổi thành dạng chữ thập (`crosshair`).
- [ ] Rê chuột qua các video card trên YouTube -> Có viền tím neon highlight mỏng bao quanh card đó.
- [ ] Click chọn 1 video bất kỳ.
- [ ] Xác nhận: Chế độ chọn tắt đi, Side Panel tự động nạp vị trí đích và **Smart Fill** tự động điền tiêu đề/kênh gốc của video đó vào các trường nhập liệu.

### 5. Infinite Scroll & Reset Feed
- [ ] **T1.3.5:** Cuộn chuột vô hạn (infinite scroll) trên trang chủ YouTube 10-15 trang.
- [ ] Xác nhận: Mockup video của bạn vẫn hiển thị ổn định, không bị YouTube re-render đè lại (MutationObserver hoạt động tốt).
- [ ] Nhấn nút **"Reset YouTube Feed"** trong Side Panel.
- [ ] Xác nhận: Toàn bộ feed YouTube khôi phục nguyên trạng ngay lập tức, các overlay Shadow DOM biến mất hoàn hảo.

### 6. i18n & Preset Manager
- [ ] **T1.3.6:** Nhấn nút Quả địa cầu 🌐 trong Side Panel.
- [ ] Xác nhận: Hiển thị Toast thông báo song ngữ về việc tự động dịch theo ngôn ngữ Chrome.
- [ ] **T1.3.7:** Điền tên Preset (ví dụ: `Option A`) và nhấn **"Save Preset"**.
- [ ] Xác nhận: Preset được hiển thị trong danh sách bên dưới, có nút xóa ✕.
- [ ] Nhấp chọn Preset -> Dữ liệu form edit được khôi phục chính xác.
