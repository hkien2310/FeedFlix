/**
 * FeedFlix — content/content.js
 * Cầu nối tin nhắn: Nhận lệnh từ Side Panel/Background và gọi nhân Swap Engine thực thi.
 */

console.log("FeedFlix: Content Script loaded on YouTube tab.");

// Tự động khôi phục các bộ lọc thẩm mỹ Pro khi load lại trang YouTube
chrome.storage.local.get(["filter_blur", "filter_grayscale", "filter_mobile"], (res) => {
  if (res.filter_blur) document.body.classList.add("feedflix-blur-all");
  if (res.filter_grayscale) document.body.classList.add("feedflix-grayscale-all");
  if (res.filter_mobile) document.body.classList.add("feedflix-mobile-all");
});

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
        
        // Gỡ bỏ toàn bộ filter class trên body
        document.body.classList.remove("feedflix-blur-all", "feedflix-grayscale-all", "feedflix-mobile-all");
        
        sendResponse({
          status: success ? "success" : "error",
          message: success ? "Feed fully restored" : "Feed restoration failed"
        });
      } 
      
      else if (message.action === "START_SELECT_MODE") {
        FeedFlixEngine.startSelectMode();
        sendResponse({ status: "success", message: "Selection mode active" });
      }

      // Phase 2: Áp dụng các bộ lọc thẩm mỹ lên toàn trang
      else if (message.action === "APPLY_FILTER") {
        const { filter, value } = message.payload;
        const className = `feedflix-${filter}-all`;
        
        if (value) {
          document.body.classList.add(className);
        } else {
          document.body.classList.remove(className);
        }
        
        sendResponse({
          status: "success",
          message: `Filter ${filter} toggled to ${value}`
        });
      }
    } catch (error) {
      console.error("FeedFlix Content Listener Error:", error);
      sendResponse({ status: "error", message: error.message });
    }
  })();
  return true; // Giữ async channel mở
});
