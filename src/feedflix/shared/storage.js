/**
 * FeedFlix — shared/storage.js
 * Cung cấp lớp trừu tượng bao bọc chrome.storage.local và chrome.storage.session.
 * Có cơ chế fallback thông minh nếu storage.session chưa được hỗ trợ.
 */

const FeedFlixStorage = {
  /**
   * Đọc dữ liệu từ chrome.storage.local (lưu trữ lâu dài)
   */
  async getLocal(key, defaultValue = null) {
    try {
      const result = await chrome.storage.local.get(key);
      return result[key] !== undefined ? result[key] : defaultValue;
    } catch (error) {
      console.error(`FeedFlixStorage: Local get error for [${key}]:`, error);
      return defaultValue;
    }
  },

  /**
   * Ghi dữ liệu vào chrome.storage.local
   */
  async setLocal(key, value) {
    try {
      await chrome.storage.local.set({ [key]: value });
      return true;
    } catch (error) {
      console.error(`FeedFlixStorage: Local set error for [${key}]:`, error);
      return false;
    }
  },

  /**
   * Đọc dữ liệu từ chrome.storage.session (lưu trữ tạm thời, giải phóng khi tắt browser)
   */
  async getSession(key, defaultValue = null) {
    try {
      if (chrome.storage.session) {
        const result = await chrome.storage.session.get(key);
        return result[key] !== undefined ? result[key] : defaultValue;
      }
      // Fallback sang local storage nếu API session không khả dụng
      return await this.getLocal(key, defaultValue);
    } catch (error) {
      console.error(`FeedFlixStorage: Session get error for [${key}]:`, error);
      return defaultValue;
    }
  },

  /**
   * Ghi dữ liệu vào chrome.storage.session
   */
  async setSession(key, value) {
    try {
      if (chrome.storage.session) {
        await chrome.storage.session.set({ [key]: value });
        return true;
      }
      // Fallback sang local storage
      return await this.setLocal(key, value);
    } catch (error) {
      console.error(`FeedFlixStorage: Session set error for [${key}]:`, error);
      return false;
    }
  },

  /**
   * Xóa một key trong storage
   */
  async remove(key, area = 'local') {
    try {
      if (area === 'session' && chrome.storage.session) {
        await chrome.storage.session.remove(key);
      } else {
        await chrome.storage.local.remove(key);
      }
      return true;
    } catch (error) {
      console.error(`FeedFlixStorage: Remove error for [${key}] in [${area}]:`, error);
      return false;
    }
  }
};

// Export vào window object của extension pages
if (typeof window !== "undefined") {
  window.FeedFlixStorage = FeedFlixStorage;
}

// Export module nếu trong môi trường node/ES6 test
if (typeof module !== "undefined" && module.exports) {
  module.exports = { FeedFlixStorage };
}
