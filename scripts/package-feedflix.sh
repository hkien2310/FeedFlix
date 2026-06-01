#!/bin/bash

# ==========================================================================
# FeedFlix — Automated Extension Packaging Script (with Code Minification)
# Tự động nén, tối giản hóa mã nguồn (Minification & Mangling) và đóng gói extension FeedFlix.
# Giúp bảo vệ bản quyền mã nguồn trước các nhà phát triển khác bằng cách đổi tên biến/hàm cục bộ.
# Code gốc trong thư mục src/feedflix/ vẫn được giữ nguyên 100% để phát triển.
# ==========================================================================

# Định nghĩa các thư mục
EXT_DIR="/Users/hoangkien/Youtube/auto-yt/extensions"
SRC_DIR="$EXT_DIR/src/feedflix"
OUTPUT_ZIP="$EXT_DIR/feedflix-production.zip"
TMP_DIR="$EXT_DIR/tmp_packaging"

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

# Dọn dẹp thư mục tạm cũ nếu có
if [ -d "$TMP_DIR" ]; then
    rm -rf "$TMP_DIR"
fi

# Tạo thư mục tạm mới
mkdir -p "$TMP_DIR/feedflix"

echo "📂 Đang sao chép mã nguồn sang thư mục đóng gói tạm thời..."
cp -R "$SRC_DIR/" "$TMP_DIR/feedflix/"

echo "⚡ Đang tiến hành rút gọn & làm rối mã nguồn JS (Minification & Mangling) bằng Terser..."
# Chạy terser để nén và làm rối code trong thư mục tạm
find "$TMP_DIR/feedflix" -name "*.js" | while read -r file; do
    # Bỏ qua nếu là thư mục con không cần thiết hoặc file thư viện đã nén (nếu có)
    # Ở đây chúng ta nén toàn bộ background.js, content.js, swap-engine.js, sidepanel.js và shared/*.js
    echo "  - Rút gọn: ${file#$TMP_DIR/feedflix/}"
    
    # Dùng npx terser nén đè lên chính nó
    npx -y terser "$file" --compress --mangle -o "$file"
    
    if [ $? -ne 0 ]; then
        echo "❌ Lỗi: Không thể nén tệp $file bằng Terser!"
        rm -rf "$TMP_DIR"
        exit 1
    fi
done

echo "⚙️  Đang tiến hành nén ZIP sản phẩm..."

# Chuyển sang thư mục tạm để nén
cd "$TMP_DIR" || exit

# Nén zip và loại bỏ các tệp rác (.DS_Store, CHROMEWEBSTORE.md)
zip -r "$OUTPUT_ZIP" feedflix -x "*.DS_Store" "*CHROMEWEBSTORE.md"

# Quay lại thư mục cũ và xóa thư mục tạm
cd "$EXT_DIR" || exit
rm -rf "$TMP_DIR"

if [ -f "$OUTPUT_ZIP" ]; then
    echo "======================================================"
    echo "✅ Đóng gói và bảo vệ mã nguồn THÀNH CÔNG!"
    echo "📁 Đường dẫn tệp ZIP: $OUTPUT_ZIP"
    echo "📊 Dung lượng tệp nén: $(du -sh "$OUTPUT_ZIP" | cut -f1)"
    echo "======================================================"
    echo "👉 Tệp ZIP sản phẩm của bạn đã được MINIFIED & MANGLED để bảo vệ bản quyền!"
    echo "👉 Bạn đã có thể tải tệp này lên Chrome Web Store Developer Console ngay bây giờ!"
else
    echo "❌ Lỗi: Đã xảy ra sự cố trong quá trình nén tệp ZIP."
    exit 1
fi
