#!/bin/bash

# ==========================================================================
# FeedFlix — Automated Extension Packaging Script
# Tự động nén và đóng gói extension FeedFlix sản xuất chuẩn bị cho CWS.
# Loại bỏ hoàn toàn các file ẩn và file cấu hình phát triển để tối ưu dung lượng.
# ==========================================================================

# Định nghĩa các thư mục
EXT_DIR="/Users/hoangkien/Youtube/auto-yt/extensions"
SRC_DIR="$EXT_DIR/src/feedflix"
OUTPUT_ZIP="$EXT_DIR/feedflix-production.zip"

echo "======================================================"
echo "📦 FeedFlix: Bắt đầu đóng gói Extension sản xuất..."
echo "======================================================"

# Kiểm tra thư mục nguồn có tồn tại không
if [ ! -d "$SRC_DIR" ]; then
    echo "❌ Lỗi: Thư mục nguồn $SRC_DIR không tồn tại!"
    exit 1
fi

# Xóa tệp ZIP cũ nếu có
if [ -f "$OUTPUT_ZIP" ]; then
    echo "🗑️  Đang dọn dẹp tệp ZIP cũ..."
    rm "$OUTPUT_ZIP"
fi

echo "⚡ Đang tiến hành nén thư mục src/feedflix/..."

# Chuyển hướng sang thư mục chứa src để zip chuẩn hóa cấu trúc thư mục gốc bên trong tệp nén
cd "$EXT_DIR/src" || exit

# Nén zip và loại bỏ các tệp rác (.DS_Store, CHROMEWEBSTORE.md)
zip -r "$OUTPUT_ZIP" feedflix -x "*.DS_Store" "*CHROMEWEBSTORE.md"

if [ $? -eq 0 ]; then
    echo "======================================================"
    echo "✅ Đóng gói THÀNH CÔNG!"
    echo "📁 Đường dẫn tệp ZIP: $OUTPUT_ZIP"
    echo "📊 Dung lượng tệp nén: $(du -sh "$OUTPUT_ZIP" | cut -f1)"
    echo "======================================================"
    echo "👉 Bạn đã có thể tải tệp này lên Chrome Web Store Developer Console ngay bây giờ!"
else
    echo "❌ Lỗi: Đã xảy ra sự cố trong quá trình nén tệp ZIP."
    exit 1
fi
