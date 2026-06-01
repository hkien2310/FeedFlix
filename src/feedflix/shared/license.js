/**
 * FeedFlix — shared/license.js
 * Quản lý giấy phép kích hoạt (License Key) qua LemonSqueezy API.
 * Đồng bộ hóa trạng thái bản quyền Pro trực tiếp vào FeedFlixStorage.
 */

const FeedFlixLicense = {
  API_BASE: "https://api.lemonsqueezy.com/v1/licenses",

  /**
   * Gọi API LemonSqueezy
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
      return { success: false, error: error.message || "Network error" };
    }
  },

  /**
   * Kích hoạt License Key cho thiết bị hiện tại (Instance)
   */
  async activate(licenseKey) {
    if (!licenseKey) return { success: false, error: "License key is required" };
    
    // Tạo tên thiết bị ngẫu nhiên hoặc lấy thông tin trình duyệt để dễ quản lý trong dashboard
    const platform = typeof navigator !== "undefined" ? navigator.platform : "Chrome Extension";
    const instanceName = `FeedFlix on ${platform} (${Math.random().toString(36).substring(2, 8).toUpperCase()})`;

    const result = await this._post("activate", {
      license_key: licenseKey,
      instance_name: instanceName
    });

    if (result && result.activated) {
      const instanceId = result.instance ? result.instance.id : null;
      await this.save(licenseKey, instanceId, true, result);
      return { success: true, data: result };
    }

    const errorMsg = result.error || (result.meta && result.meta.error) || "Không thể kích hoạt mã bản quyền này.";
    return { success: false, error: errorMsg };
  },

  /**
   * Kiểm tra tính hợp lệ của License Key (không tăng lượt dùng)
   */
  async validate(licenseKey, instanceId = null) {
    if (!licenseKey) return { success: false, error: "License key is required" };

    const params = { license_key: licenseKey };
    if (instanceId) {
      params.instance_id = instanceId;
    }

    const result = await this._post("validate", params);

    if (result && result.valid) {
      return { success: true, data: result };
    }

    return { success: false, error: result.error || "Mã bản quyền không còn hoạt động hoặc không hợp lệ." };
  },

  /**
   * Hủy kích hoạt License Key để chuyển sang máy khác
   */
  async deactivate(licenseKey, instanceId) {
    if (!licenseKey || !instanceId) {
      return { success: false, error: "Missing required parameters" };
    }

    const result = await this._post("deactivate", {
      license_key: licenseKey,
      instance_id: instanceId
    });

    // Bất kể API trả về gì, ta xóa local storage để đưa về bản FREE
    await this.clear();

    if (result && result.deactivated) {
      return { success: true, data: result };
    }

    return { success: false, error: result.error || "Lỗi khi hủy kích hoạt bản quyền." };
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
        productName: apiResponse?.meta?.product_name || "FeedFlix Pro",
        storeId: apiResponse?.meta?.store_id || null,
        productId: apiResponse?.meta?.product_id || null,
        customerEmail: apiResponse?.meta?.customer_email || null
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
