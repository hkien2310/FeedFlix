# ADR-002: Bọc Mockup Video trong Shadow DOM Cô lập

**Status:** Accepted  
**Date:** 2026-05-28  
**Author:** Antigravity AI  

---

## Context
Khi thực hiện thay thế (swapping) ảnh thumbnail, tiêu đề và thông tin của video gốc trên YouTube bằng dữ liệu mockup của Creator, chúng ta cần đảm bảo giao diện mockup hiển thị hoàn hảo, không bị ảnh hưởng bởi hàng ngàn dòng CSS global phức tạp của YouTube. Đồng thời, cấu trúc DOM mới phải bền bỉ, không làm lỗi mã nguồn chạy ngầm của YouTube (dễ dẫn đến việc bị YouTube phát hiện chặn hoặc crash trang).

## Options Considered

### Option A: Thao tác DOM trực tiếp (Direct DOM Manipulation)
Thay đổi trực tiếp thuộc tính `src` của thẻ `img` và nội dung chữ của các thẻ tiêu đề gốc trên YouTube DOM.
- ✅ **Pros:** 
  - Cực kỳ đơn giản, chỉ cần dùng `element.src = newSrc` và `element.textContent = newTitle`.
  - Tốn cực ít dòng code.
- ❌ **Cons:**
  - **Dễ bị ghi đè:** YouTube là một Single Page Application sử dụng Polymer/Web Components và cơ chế Virtual Scroll cực kỳ dynamic. Khi người dùng scroll trang hoặc khi YouTube cập nhật dữ liệu ngầm, DOM gốc sẽ liên tục được re-render, ngay lập tức xóa sạch các chỉnh sửa trực tiếp này.
  - **Mất kiểm soát giao diện:** Không thể thêm các thành phần bổ sung đẹp đẽ (như badge `"FeedFlix Sandbox"` tím neon) một cách an toàn mà không làm hỏng layout float/flex của YouTube.

### Option B: Nhúng qua Iframe (Iframe Injection)
Chèn một thẻ `<iframe>` chứa trang HTML mockup đè lên trên card video cũ.
- ✅ **Pros:**
  - Cô lập tuyệt đối về mặt HTML, CSS và JavaScript. Style của YouTube hoàn toàn không thể lọt vào trong Iframe.
- ❌ **Cons:**
  - **Nặng nề (High Overhead):** Mỗi iframe hoạt động như một ngữ cảnh trình duyệt (browsing context) riêng biệt, tiêu tốn rất nhiều RAM. Khi người dùng cuộn vô hạn trên trang chủ và ta chèn hàng chục iframe, RAM trình duyệt sẽ tăng vọt, gây giật lag nghiêm trọng.
  - **Khó truyền dữ liệu:** Giao tiếp giữa Extension content script và Iframe phức tạp (phải dùng `window.postMessage`).
  - **Không mượt mà:** Khó đồng bộ responsive kích thước thẻ Iframe khớp hoàn hảo 100% với card video co giãn của YouTube.

### Option C: Sử dụng Shadow DOM Isolation (`mode: 'open'`)
Chèn một Shadow Host (`div`) đè lên card gốc, ẩn các element cũ đi bằng CSS (`display: none`) và mở một Shadow Root để render mockup độc lập.
- ✅ **Pros:**
  - **Cô lập CSS tuyệt đối:** Mọi style định nghĩa bên trong Shadow Root chỉ áp dụng cho mockup, không bị CSS của YouTube đè lên và ngược lại. Đảm bảo giao diện mockup hiển thị 100% chính xác như thiết kế.
- ❌ **Cons:**
  - Dựng cấu trúc Shadow DOM bằng Vanilla JavaScript dài dòng và phức tạp hơn, phải nhúng style inline hoặc chèn thẻ `<style>` thủ công vào trong Shadow Root.

## Decision
Chúng ta quyết định chọn **Option C: Sử dụng Shadow DOM Isolation**.  
Shadow DOM mang lại sự cân bằng hoàn hảo giữa tính **cô lập bảo vệ style** của Iframe và sự **nhẹ nhàng, linh hoạt** của Direct DOM Manipulation. Nó cho phép ta dựng một card video mockup lung linh, hiện đại với style riêng biệt ngay trong lòng trang YouTube mà không lo sợ bị CSS của YouTube phá vỡ layout hay làm chậm hiệu năng tải trang.

## Consequences
- **Positive:** Mockup video hiển thị sắc nét, đẹp mắt, an toàn tuyệt đối trước mọi thay đổi CSS global của YouTube.
- **Negative:** Code trong `swap-engine.js` sẽ phức tạp hơn khi phải tự build cấu trúc HTML của Shadow DOM bằng mã Javascript.
- **Risks:** Khi YouTube cập nhật cấu trúc DOM lớn, việc ẩn thẻ gốc bằng `display: none` có thể bị lệch thẻ. Ta cần duy trì bộ fallback selectors thông minh trong `shared/constants.js`.
