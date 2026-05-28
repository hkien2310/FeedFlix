/**
 * FeedFlix — shared/i18n.js
 * Quét DOM và tự động dịch các phần tử có thuộc tính data-i18n hoặc data-i18n-placeholder.
 * Hỗ trợ chuyển đổi ngôn ngữ động bằng cách đọc file locale cục bộ thông qua Fetch API.
 */

const FeedFlixI18n = {
  currentLocale: "en", // Ngôn ngữ hoạt động mặc định
  translations: null,

  /**
   * Khởi tạo bộ máy dịch, tự động phục hồi lựa chọn của người dùng hoặc theo trình duyệt
   */
  async init() {
    if (typeof chrome === "undefined" || !chrome.i18n) {
      console.warn("FeedFlixI18n: chrome.i18n API not available.");
      return;
    }

    // Đọc cài đặt ngôn ngữ thủ công từ Storage
    let savedLang = null;
    if (typeof FeedFlixStorage !== "undefined") {
      savedLang = await FeedFlixStorage.getLocal("user_lang");
    }

    if (!savedLang) {
      // Tự động chọn theo UI browser
      const uiLang = chrome.i18n.getUILanguage() || "en";
      savedLang = uiLang.startsWith("vi") ? "vi" : "en";
      if (typeof FeedFlixStorage !== "undefined") {
        await FeedFlixStorage.setLocal("user_lang", savedLang);
      }
    }

    this.currentLocale = savedLang;
    await this.loadTranslations(savedLang);
  },

  /**
   * Thay đổi ngôn ngữ hoạt động và tự động dịch lại DOM
   */
  async setLocale(locale) {
    this.currentLocale = locale;
    if (typeof FeedFlixStorage !== "undefined") {
      await FeedFlixStorage.setLocal("user_lang", locale);
    }
    await this.loadTranslations(locale);
    this.translateDOM();
  },

  /**
   * Tải tệp locale tương ứng qua HTTP Fetch
   */
  async loadTranslations(locale) {
    try {
      const url = chrome.runtime.getURL(`_locales/${locale}/messages.json`);
      const response = await fetch(url);
      const raw = await response.json();
      
      // Parse sang map phẳng: { key: "message" }
      this.translations = {};
      for (const [key, obj] of Object.entries(raw)) {
        this.translations[key] = obj.message;
      }
    } catch (error) {
      console.error("FeedFlixI18n: Failed to load locale:", locale, error);
      this.translations = null;
    }
  },

  /**
   * Lấy chuỗi dịch tương ứng theo khóa
   */
  getMessage(key) {
    if (this.translations && this.translations[key]) {
      return this.translations[key];
    }
    // Fallback sang API i18n mặc định của Chrome
    if (typeof chrome !== "undefined" && chrome.i18n) {
      return chrome.i18n.getMessage(key);
    }
    return key;
  },

  /**
   * Quét và dịch toàn bộ các phần tử có thuộc tính chỉ định
   */
  translateDOM(root = document) {
    // 1. Dịch nội dung chữ (textContent)
    const textElements = root.querySelectorAll("[data-i18n]");
    textElements.forEach(element => {
      const key = element.getAttribute("data-i18n");
      const message = this.getMessage(key);
      if (message) {
        element.textContent = message;
      }
    });

    // 2. Dịch văn bản gợi ý (placeholder)
    const placeholderElements = root.querySelectorAll("[data-i18n-placeholder]");
    placeholderElements.forEach(element => {
      const key = element.getAttribute("data-i18n-placeholder");
      const message = this.getMessage(key);
      if (message) {
        element.setAttribute("placeholder", message);
      }
    });

    // 3. Dịch tiêu đề title tooltip
    const titleElements = root.querySelectorAll("[data-i18n-title]");
    titleElements.forEach(element => {
      const key = element.getAttribute("data-i18n-title");
      const message = this.getMessage(key);
      if (message) {
        element.setAttribute("title", message);
      }
    });
  }
};

// Export vào window object
if (typeof window !== "undefined") {
  window.FeedFlixI18n = FeedFlixI18n;
}

// Export module nếu trong môi trường test/Node
if (typeof module !== "undefined" && module.exports) {
  module.exports = { FeedFlixI18n };
}
