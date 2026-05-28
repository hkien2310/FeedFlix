/**
 * FeedFlix — content/content.js
 * Cầu nối tin nhắn: Nhận lệnh từ Side Panel/Background và gọi nhân Swap Engine thực thi.
 */

console.log("FeedFlix: Content Script loaded on YouTube tab.");

// Lắng nghe tin nhắn từ Extension Background Service Worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message.action === "SWAP_THUMBNAIL") {
        const { payload } = message;
        const targetIndex = payload.targetIndex !== undefined ? parseInt(payload.targetIndex, 10) : 0;
        
        // Quét tìm tất cả các card trên trang
        const cards = FeedFlixEngine.findVideoCards();
        const targetCard = cards[targetIndex];

        if (targetCard) {
          // Thực hiện chèn mockup qua Shadow DOM
          const success = FeedFlixEngine.injectShadowOverlay(targetCard, payload, targetIndex);
          sendResponse({
            status: success ? "success" : "error",
            message: success ? "Mockup swap completed" : "Mockup swap failed in engine"
          });
        } else {
          sendResponse({
            status: "error",
            message: `Không tìm thấy video nào ở vị trí #${targetIndex + 1} trên trang này!`
          });
        }
      } 
      
      else if (message.action === "RESET_FEED") {
        const success = FeedFlixEngine.resetFeed();
        sendResponse({
          status: success ? "success" : "error",
          message: success ? "Feed fully restored" : "Feed restoration failed"
        });
      } 
      
      else if (message.action === "START_SELECT_MODE") {
        FeedFlixEngine.startSelectMode();
        sendResponse({ status: "success", message: "Selection mode active" });
      }
    } catch (error) {
      console.error("FeedFlix Content Listener Error:", error);
      sendResponse({ status: "error", message: error.message });
    }
  })();
  return true; // Giữ async channel mở
});
