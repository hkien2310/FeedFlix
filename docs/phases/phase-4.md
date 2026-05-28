# Phase 4: Vision AI & Growth (Tương lai)

> **Goal:** Tích hợp trí tuệ nhân tạo thị giác (Vision AI) bằng cơ chế Bring Your Own Key (BYOK) để phân tích, đánh giá ảnh thumbnail mockup trực tiếp trong bối cảnh feed thật, đề xuất cải thiện độ tương phản, bố cục, tiêu điểm thị giác để tối ưu hóa CTR vượt trội.
> **Status:** ⬜ Todo

---

## Definition of Done (Tiêu chí hoàn thành)
- [ ] Thêm tab "AI Assistant" (hoặc Settings) trong Side Panel cho phép người dùng cấu hình nhập API Key của riêng họ (OpenAI GPT-4o hoặc Gemini 1.5 Pro). API Key được lưu trữ cực kỳ bảo mật cục bộ bằng `chrome.storage.local`.
- [ ] Tính năng **Vision Analysis:** Click nút "Analyze with AI" -> Chụp ảnh canvas thumbnail mockup kết hợp với ảnh chụp toàn bộ màn hình feed YouTube (viewport screenshot) -> gửi payload ảnh kèm prompt phân tích tới OpenAI/Gemini API.
- [ ] Hiển thị báo cáo đánh giá cực kỳ chuyên nghiệp ngay trong Side Panel với cấu trúc:
  - *CTR Score (Dự đoán):* Điểm số CTR giả lập từ 1-10 dựa trên phân tích visual.
  - *Visual Focus:* Tiêu điểm thu hút mắt đầu tiên (chân dung, chữ, hay nền).
  - *Contrast & Readability:* Đánh giá chữ tiêu đề trên thumbnail có bị chìm không, phối màu nền đã nổi bật chưa.
  - *Actionable Tips:* 3 đề xuất cụ thể để sửa ảnh ngay lập tức (e.g. "Tăng độ bão hòa màu đỏ 15%", "Phóng to khuôn mặt thêm 20%", "Viết lại tiêu đề ngắn đi 3 từ").
- [ ] Chế độ **A/B Comparison Mode:** Cho phép tải lên 2+ thumbnail nháp, hiển thị luân phiên hoặc side-by-side trên feed thật để người dùng tự cảm nhận hoặc gửi cả 2 bản cho AI so sánh trực tiếp.
- [ ] Tính năng **Export Report:** Xuất báo cáo đánh giá của AI kèm hình ảnh mockup dưới dạng file PDF hoặc ảnh chụp để chia sẻ cho team/khách hàng.

---

## Layers & Tasks

### Layer 0 — BYOK Settings & API Client (Thiết lập API & Key - Dự kiến)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T4.0.1:** Tạo giao diện nhập API Key (OpenAI / Gemini) bảo mật trong Side Panel, có nút kiểm tra kết nối (Test connection) và ẩn/hiện key.
  - **T4.0.2:** Thêm quyền `host_permissions` cho các API endpoint: `https://api.openai.com/*` và `https://generativelanguage.googleapis.com/*` vào `manifest.json`.
  - **T4.0.3:** Viết module `shared/ai-client.js` xử lý việc format payload hình ảnh (Base64 JPEG), gửi HTTP POST request bất đồng bộ tới API AI và xử lý lỗi kết nối, hết hạn key, quá hạn ngạch (rate limit).

### Layer 1 — Screen Capture & Payload Generator (Chụp màn hình & Gửi dữ liệu - Dự kiến)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T4.1.1:** Tận dụng `chrome.tabs.captureVisibleTab` để chụp ảnh màn hình hiện tại của tab YouTube ở định dạng ảnh nén.
  - **T4.1.2:** Dùng HTML5 Canvas cắt ghép vùng hiển thị mockup video của người dùng và các video đối thủ xung quanh để tạo ngữ cảnh so sánh chân thực nhất cho AI.
  - **T4.1.3:** Soạn thảo prompt chuyên gia YouTube Marketing (bằng tiếng Việt/Anh tương ứng) để chỉ thị cho AI phân tích sâu sắc cấu trúc hình ảnh và CTR.

### Layer 2 — UI Presentation & Actionable Insights (Giao diện Báo cáo - Dự kiến)
- **Status:** ⬜ Todo
- **Tasks:**
  - **T4.2.1:** Dựng giao diện hiển thị kết quả phân tích AI cực đẹp: biểu đồ điểm số, highlight vùng thu hút ánh nhìn đầu tiên, danh sách đề xuất dạng checklist.
  - **T4.2.2:** Thiết lập hiệu ứng loading dynamic (quét sóng ánh sáng trên ảnh thumbnail) trong thời gian chờ đợi AI trả kết quả (khoảng 3-5 giây).
  - **T4.2.3:** Hoàn thiện tính năng lưu trữ lịch sử phân tích (AI History Log) cục bộ để người dùng có thể xem lại các phân tích cũ mà không cần tốn token gửi lại.

---

## Dependencies
- **Phase 3: Monetization & Publish** đã hoàn thành (hoặc có thể triển khai song song nếu muốn cung cấp tính năng AI như một đặc quyền cao cấp cho Pro users).

## Notes
- Do việc tích hợp Vision AI tốn nhiều chi phí API nếu sử dụng key của Extension, phương án **BYOK (Bring Your Own Key)** là tối ưu nhất cho nhà phát triển độc lập (solopreneur), giúp loại bỏ chi phí duy trì server AI và hóa đơn API đắt đỏ, duy trì mô hình 95%+ profit margin.
