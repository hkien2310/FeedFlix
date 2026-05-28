/**
 * FeedFlix — background.js
 * Service Worker: Điều phối Side Panel behavior và trung chuyển tin nhắn.
 */

chrome.runtime.onInstalled.addListener(async () => {
  // Cấu hình Side Panel mở khi click vào extension icon
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    try {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
      console.log("FeedFlix: Side Panel behavior initialized.");
    } catch (error) {
      console.error("FeedFlix: Error setting panel behavior:", error);
    }
  }
});

// Lắng nghe và trung chuyển (relay) tin nhắn giữa Side Panel và Content Script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      // Các tin nhắn đi từ Side Panel xuống Content Script
      if (
        message.action === "SWAP_THUMBNAIL" ||
        message.action === "RESET_FEED" ||
        message.action === "START_SELECT_MODE" ||
        message.action === "APPLY_FILTER"
      ) {
        // Lấy active tab của window hiện tại
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (tab && tab.id && tab.url && tab.url.includes("youtube.com")) {
          // Gửi tin nhắn tới content script trên tab đó
          const response = await chrome.tabs.sendMessage(tab.id, message);
          sendResponse(response || { status: "success", message: "Action forwarded successfully" });
        } else {
          sendResponse({
            status: "error",
            message: "activeTabIsNotYouTube" // Sẽ được i18n hóa ở client
          });
        }
      } else {
        sendResponse({ status: "ignored", message: "Action not handled in background" });
      }
    } catch (error) {
      console.error("FeedFlix SW Relay Error:", error);
      sendResponse({ status: "error", message: error.message });
    }
  })();
  return true; // Giữ kết nối mở để xử lý async sendResponse
});
