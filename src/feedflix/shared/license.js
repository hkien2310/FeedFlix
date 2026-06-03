/**
 * FeedFlix — shared/license.js
 * Quản lý giấy phép kích hoạt (License Key) qua LemonSqueezy API.
 * Đồng bộ hóa trạng thái bản quyền Pro trực tiếp vào FeedFlixStorage.
 */

const FeedFlixLicense = {
  API_BASE: "https://api.gumroad.com/v2/licenses",

  /**
   * Gọi API Gumroad
   */
  async _post(endpoint, bodyParams) {
    try {
      const response = await fetch(`${this.API_BASE}/${endpoint}`, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams(bodyParams).toString()
      });
      return await response.json();
    } catch (error) {
      console.error(`FeedFlixLicense: API Error [${endpoint}]:`, error);
      return { success: false, message: error.message || "Network error" };
    }
  },

  /**
   * Kích hoạt License Key (Gumroad increment_uses_count = true)
   */
  async activate(licenseKey) {
    if (!licenseKey) return { success: false, error: "License key is required" };
    
    const productPermalink = typeof window !== "undefined" && window.GUMROAD_PRODUCT_PERMALINK
      ? window.GUMROAD_PRODUCT_PERMALINK
      : "feedflix";

    const result = await this._post("verify", {
      product_permalink: productPermalink,
      license_key: licenseKey,
      increment_uses_count: "true"
    });

    if (result && result.success) {
      // Gumroad không có instanceId như LemonSqueezy, ta dùng purchase.id làm instance ID
      const purchaseId = result.purchase ? result.purchase.id : "GUMROAD_GENERIC";
      await this.save(licenseKey, purchaseId, true, result);
      return { success: true, data: result };
    }

    const errorMsg = result.message || "Mã bản quyền không hợp lệ hoặc đã đạt giới hạn sử dụng.";
    return { success: false, error: errorMsg };
  },

  /**
   * Kiểm tra tính hợp lệ của License Key mà không tăng lượt sử dụng (Gumroad increment_uses_count = false)
   */
  async validate(licenseKey, instanceId = null) {
    if (!licenseKey) return { success: false, error: "License key is required" };

    const productPermalink = typeof window !== "undefined" && window.GUMROAD_PRODUCT_PERMALINK
      ? window.GUMROAD_PRODUCT_PERMALINK
      : "feedflix";

    const result = await this._post("verify", {
      product_permalink: productPermalink,
      license_key: licenseKey,
      increment_uses_count: "false"
    });

    if (result && result.success) {
      return { success: true, data: result };
    }

    return { success: false, error: result.message || "Mã bản quyền không còn hoạt động hoặc không hợp lệ." };
  },

  /**
   * Hủy kích hoạt License Key (Gumroad không hỗ trợ hủy từ client, ta chỉ xóa offline cache)
   */
  async deactivate(licenseKey, instanceId) {
    await this.clear();
    return { success: true };
  },

  /**
   * Lưu thông tin License vào storage
   */
  async save(licenseKey, instanceId, isValid, apiResponse = null) {
    try {
      const licenseInfo = {
        licenseKey,
        instanceId,
        isValid,
        lastChecked: Date.now(),
        productName: apiResponse?.purchase?.product_name || "FeedFlix Pro",
        storeId: null,
        productId: apiResponse?.purchase?.product_id || null,
        customerEmail: apiResponse?.purchase?.email || null
      };

      if (typeof FeedFlixStorage !== "undefined") {
        await FeedFlixStorage.setLocal("license_info", licenseInfo);
        await FeedFlixStorage.setLocal("pro_unlocked", isValid);
      } else {
        // Fallback trực tiếp nếu chưa nạp FeedFlixStorage
        await chrome.storage.local.set({
          "license_info": licenseInfo,
          "pro_unlocked": isValid
        });
      }
      return true;
    } catch (e) {
      console.error("FeedFlixLicense: Error saving license:", e);
      return false;
    }
  },

  /**
   * Xóa thông tin bản quyền (Reset về bản FREE)
   */
  async clear() {
    try {
      if (typeof FeedFlixStorage !== "undefined") {
        await FeedFlixStorage.remove("license_info");
        await FeedFlixStorage.setLocal("pro_unlocked", false);
      } else {
        await chrome.storage.local.remove("license_info");
        await chrome.storage.local.set({ "pro_unlocked": false });
      }
      return true;
    } catch (e) {
      console.error("FeedFlixLicense: Error clearing license:", e);
      return false;
    }
  },

  /**
   * Lấy thông tin License hiện tại từ Storage
   */
  async getInfo() {
    try {
      let info = null;
      if (typeof FeedFlixStorage !== "undefined") {
        info = await FeedFlixStorage.getLocal("license_info", null);
      } else {
        const res = await chrome.storage.local.get("license_info");
        info = res.license_info || null;
      }
      return info;
    } catch (e) {
      console.error("FeedFlixLicense: Error getting license info:", e);
      return null;
    }
  },

  /**
   * Đồng bộ và kiểm tra giấy phép trực tuyến (Dành cho background recheck định kỳ)
   */
  async performSilentCheck() {
    const info = await this.getInfo();
    if (!info || !info.licenseKey || !info.isValid) {
      await this.clear();
      return false;
    }

    console.log("FeedFlixLicense: Performing silent license re-check...");
    const check = await this.validate(info.licenseKey, info.instanceId);
    
    if (check.success) {
      // Cập nhật timestamp checked
      await this.save(info.licenseKey, info.instanceId, true, check.data);
      console.log("FeedFlixLicense: License is valid.");
      return true;
    } else {
      console.warn("FeedFlixLicense: Silent check failed, revoking PRO tier:", check.error);
      await this.clear();
      return false;
    }
  }
};

// Export vào window object của extension pages
if (typeof window !== "undefined") {
  window.FeedFlixLicense = FeedFlixLicense;
}

// Export module nếu trong môi trường node/ES6 test hoặc background service worker
if (typeof module !== "undefined" && module.exports) {
  module.exports = { FeedFlixLicense };
}
