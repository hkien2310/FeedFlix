/**
 * FeedFlix — shared/i18n.js
 * Quét DOM và tự động dịch các phần tử có thuộc tính data-i18n hoặc data-i18n-placeholder.
 */

const FeedFlixI18n = {
  /**
   * Quét và dịch toàn bộ DOM trong ngữ cảnh hiện tại
   * @param {HTMLElement|Document} root - Node gốc để bắt đầu tìm kiếm dịch
   */
  translateDOM(root = document) {
    if (typeof chrome === "undefined" || !chrome.i18n) {
      console.warn("FeedFlixI18n: chrome.i18n API not available.");
      return;
    }

    // 1. Dịch nội dung chữ (textContent)
    const textElements = root.querySelectorAll("[data-i18n]");
    textElements.forEach(element => {
      const key = element.getAttribute("data-i18n");
      const message = chrome.i18n.getMessage(key);
      if (message) {
        element.textContent = message;
      }
    });

    // 2. Dịch văn bản gợi ý (placeholder) trong các thẻ input/textarea
    const placeholderElements = root.querySelectorAll("[data-i18n-placeholder]");
    placeholderElements.forEach(element => {
      const key = element.getAttribute("data-i18n-placeholder");
      const message = chrome.i18n.getMessage(key);
      if (message) {
        element.setAttribute("placeholder", message);
      }
    });

    // 3. Dịch văn bản tiêu đề khi di chuột qua (title tooltip)
    const titleElements = root.querySelectorAll("[data-i18n-title]");
    titleElements.forEach(element => {
      const key = element.getAttribute("data-i18n-title");
      const message = chrome.i18n.getMessage(key);
      if (message) {
        element.setAttribute("title", message);
      }
    });
  }
};

// Export vào window object của extension pages (như Side Panel, Content script)
if (typeof window !== "undefined") {
  window.FeedFlixI18n = FeedFlixI18n;
}

// Export module nếu trong môi trường node/ES6 test
if (typeof module !== "undefined" && module.exports) {
  module.exports = { FeedFlixI18n };
}
