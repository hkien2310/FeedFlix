/**
 * FeedFlix — shared/constants.js
 * Tập trung các selectors DOM của YouTube nhằm đảm bảo khả năng cập nhật độc lập nếu YouTube thay đổi UI.
 */

const YOUTUBE_SELECTORS = {
  // Trang chủ (Grid chính)
  home: {
    card: "ytd-rich-item-renderer",
    title: "#video-title, #video-title-link",
    thumbnailContainer: "ytd-thumbnail, #thumbnail",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name #text, #channel-name #text",
    channelAvatar: "#avatar-link img, yt-img-shadow #img, img",
    metadataLine: "#metadata-line span"
  },
  // Trang kết quả tìm kiếm
  search: {
    card: "ytd-video-renderer",
    title: "#video-title, h3 a",
    thumbnailContainer: "ytd-thumbnail, #thumbnail",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name #text, #channel-name #text",
    channelAvatar: "#avatar-link img, yt-img-shadow #img, img",
    metadataLine: "#metadata-line span"
  },
  // Cột đề xuất bên phải (khi đang xem video)
  sidebar: {
    card: "ytd-compact-video-renderer",
    title: "#video-title, span#video-title",
    thumbnailContainer: "ytd-thumbnail, #thumbnail",
    thumbnailImg: "img#img, img.yt-core-image, img",
    channelName: "ytd-channel-name #text, #channel-name #text",
    channelAvatar: "yt-img-shadow #img, img",
    metadataLine: "#metadata-line span"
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

// Export vào ngữ cảnh browser/content-script
if (typeof window !== "undefined") {
  window.YOUTUBE_SELECTORS = YOUTUBE_SELECTORS;
}

// Export module nếu trong môi trường test/Node
if (typeof module !== "undefined" && module.exports) {
  module.exports = { YOUTUBE_SELECTORS };
}
