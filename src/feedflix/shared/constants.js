/**
 * FeedFlix — shared/constants.js
 * Tập trung các selectors DOM của YouTube nhằm đảm bảo khả năng cập nhật độc lập nếu YouTube thay đổi UI.
 * 
 * CẬP NHẬT 2026-05: YouTube đã migrate sang "Lockup View Model" components.
 * Cũ: ytd-thumbnail > a#thumbnail > yt-img-shadow > img
 * Mới: a.ytLockupViewModelContentImage > img (hoặc yt-thumbnail-view-model)
 */

const YOUTUBE_SELECTORS = {
  // Trang chủ (Grid chính)
  home: {
    card: "ytd-rich-item-renderer",
    title: "#video-title, #video-title-link, h3 a",
    thumbnailContainer: "ytd-thumbnail, #thumbnail, yt-thumbnail-view-model, a.ytLockupViewModelContentImage",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name a, #channel-name a, #channel-info a, ytd-channel-name yt-formatted-string, #channel-name yt-formatted-string, ytd-channel-name #text, #channel-name #text, yt-formatted-string#text",
    channelAvatar: "#avatar-link img, yt-img-shadow #img, yt-image img, img"
  },
  // Trang kết quả tìm kiếm
  search: {
    card: "ytd-video-renderer",
    title: "#video-title, h3 a",
    thumbnailContainer: "ytd-thumbnail, #thumbnail, yt-thumbnail-view-model, a.ytLockupViewModelContentImage",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name a, #channel-name a, #channel-info a, ytd-channel-name yt-formatted-string, #channel-name yt-formatted-string, ytd-channel-name #text, #channel-name #text, yt-formatted-string#text",
    channelAvatar: "#avatar-link img, yt-img-shadow #img, yt-image img, img"
  },
  // Cột đề xuất bên phải (khi đang xem video)
  sidebar: {
    card: "ytd-compact-video-renderer",
    title: "#video-title, span#video-title",
    thumbnailContainer: "ytd-thumbnail, #thumbnail, yt-thumbnail-view-model, a.ytLockupViewModelContentImage",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name a, #channel-name a, #channel-info a, ytd-channel-name yt-formatted-string, #channel-name yt-formatted-string, ytd-channel-name #text, #channel-name #text, yt-formatted-string#text",
    channelAvatar: "yt-img-shadow #img, yt-image img, img"
  },
  // Bộ fallback thông minh nếu YouTube thay đổi cấu trúc hoàn toàn
  fallback: {
    card: "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer",
    title: "h3 a, #video-title, [id*='video-title'], a.ytd-video-renderer",
    thumbnailImg: "img[src*='i.ytimg.com'], img#img, img",
    channelName: "[class*='channel-name'], #channel-info #text, a[href*='/@']",
    channelAvatar: "img[src*='ggpht.com'], #avatar img, #avatar-link img"
  }
};

// Cấu hình URL thanh toán Gumroad của bạn
const GUMROAD_PRODUCT_URL = "https://hkien2310.gumroad.com/l/feedflix"; // Link sản phẩm Gumroad chính thức của bạn
const GUMROAD_PRODUCT_PERMALINK = "feedflix"; // Phần sau chữ /l/ trong link Gumroad của bạn (mã định danh sản phẩm)

// Export vào ngữ cảnh browser/content-script
if (typeof window !== "undefined") {
  window.YOUTUBE_SELECTORS = YOUTUBE_SELECTORS;
  window.GUMROAD_PRODUCT_URL = GUMROAD_PRODUCT_URL;
  window.GUMROAD_PRODUCT_PERMALINK = GUMROAD_PRODUCT_PERMALINK;
}

// Export module nếu trong môi trường test/Node
if (typeof module !== "undefined" && module.exports) {
  module.exports = { YOUTUBE_SELECTORS, GUMROAD_PRODUCT_URL, GUMROAD_PRODUCT_PERMALINK };
}
