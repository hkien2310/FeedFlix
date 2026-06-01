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

// Cấu hình URL thanh toán LemonSqueezy của bạn
const LEMONSQUEEZY_LIFETIME_URL = "https://coslientlab.lemonsqueezy.com/checkout/buy/9b4d7a62-1ef5-4a76-b758-404b2f76a27f";
const LEMONSQUEEZY_MONTHLY_URL = "https://coslientlab.lemonsqueezy.com/checkout/buy/9b4d7a62-1ef5-4a76-b758-404b2f76a27f"; // Cả hai gói đều hướng về link thanh toán chính

// Export vào ngữ cảnh browser/content-script
if (typeof window !== "undefined") {
  window.YOUTUBE_SELECTORS = YOUTUBE_SELECTORS;
  window.LEMONSQUEEZY_LIFETIME_URL = LEMONSQUEEZY_LIFETIME_URL;
  window.LEMONSQUEEZY_MONTHLY_URL = LEMONSQUEEZY_MONTHLY_URL;
}

// Export module nếu trong môi trường test/Node
if (typeof module !== "undefined" && module.exports) {
  module.exports = { YOUTUBE_SELECTORS, LEMONSQUEEZY_LIFETIME_URL, LEMONSQUEEZY_MONTHLY_URL };
}
