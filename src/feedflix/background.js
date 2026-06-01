/**
 * FeedFlix — background.js
 * Service Worker: Điều phối Side Panel behavior, quản lý kích hoạt per-tab và trung chuyển tin nhắn.
 */

// Import Storage and License modules for verification and persistence
importScripts("shared/storage.js", "shared/license.js");

// Cấu hình Side Panel chỉ kích hoạt trên các tab youtube.com
async function updateSidePanelState(tabId, url) {
  if (!url) return;
  
  try {
    if (url.includes("youtube.com")) {
      await chrome.sidePanel.setOptions({
        tabId: tabId,
        path: "sidepanel/sidepanel.html",
        enabled: true
      });
      console.log(`FeedFlix: Side Panel enabled for tab #${tabId}`);
    } else {
      await chrome.sidePanel.setOptions({
        tabId: tabId,
        enabled: false // Tự động đóng side panel khi chuyển sang tab không phải YouTube!
      });
      console.log(`FeedFlix: Side Panel disabled for tab #${tabId}`);
    }
  } catch (error) {
    console.warn(`FeedFlix: Error setting side panel options for tab #${tabId}:`, error);
  }
}

// Theo dõi khi tab cập nhật URL
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    await updateSidePanelState(tabId, changeInfo.url);
  }
});

// Theo dõi khi người dùng chuyển tab (activated)
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url) {
      await updateSidePanelState(activeInfo.tabId, tab.url);
    }
  } catch (err) {
    console.warn("FeedFlix: Error in onActivated side panel sync:", err);
  }
});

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

  // Khởi tạo alarm kiểm tra giấy phép định kỳ mỗi 24 giờ
  try {
    await chrome.alarms.create("feedflix-license-check", { periodInMinutes: 1440 });
    console.log("FeedFlix: Periodic license check alarm scheduled.");
  } catch (error) {
    console.error("FeedFlix: Failed to schedule license check alarm:", error);
  }
});

// Lắng nghe alarm để thực hiện kiểm tra giấy phép trong nền
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "feedflix-license-check") {
    if (typeof FeedFlixLicense !== "undefined") {
      await FeedFlixLicense.performSilentCheck();
    }
  }
});

// Lắng nghe Port để phát hiện khi Side Panel đóng và reset feed của tab tương ứng
chrome.runtime.onConnect.addListener((port) => {
  if (port.name.startsWith("feedflix-panel-port-")) {
    const tabId = parseInt(port.name.replace("feedflix-panel-port-", ""), 10);
    console.log(`FeedFlix: Side Panel connected for tab #${tabId}`);
    
    port.onDisconnect.addListener(async () => {
      console.log(`FeedFlix: Side Panel closed for tab #${tabId}. Resetting feed...`);
      try {
        await chrome.tabs.sendMessage(tabId, { action: "RESET_FEED" });
      } catch (error) {
        console.warn(`FeedFlix: Port disconnect reset failed for tab #${tabId}:`, error);
      }
    });
  }
});

// Lắng nghe và trung chuyển (relay) tin nhắn giữa Side Panel và Content Script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (
        message.action === "SWAP_THUMBNAIL" ||
        message.action === "RESET_FEED" ||
        message.action === "START_SELECT_MODE" ||
        message.action === "APPLY_FILTER"
      ) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (tab && tab.id && tab.url && tab.url.includes("youtube.com")) {
          const response = await chrome.tabs.sendMessage(tab.id, message);
          sendResponse(response || { status: "success", message: "Action forwarded successfully" });
        } else {
          sendResponse({
            status: "error",
            message: "activeTabIsNotYouTube"
          });
        }
      } else {
        sendResponse({ status: "ignored", message: "Action not handled in background" });
      }
    } catch (error) {
      const errorStr = String(error.message || error);
      if (errorStr.includes("Could not establish connection") || errorStr.includes("Receiving end does not exist")) {
        console.warn("FeedFlix: Content script not loaded or tab connection lost:", errorStr);
      } else {
        console.error("FeedFlix SW Relay Error:", error);
      }
      sendResponse({ status: "error", message: errorStr });
    }
  })();
  return true;
});
