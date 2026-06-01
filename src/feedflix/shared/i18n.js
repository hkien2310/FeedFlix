/**
 * FeedFlix — shared/i18n.js
 * Quét DOM và tự động dịch các phần tử có thuộc tính data-i18n hoặc data-i18n-placeholder.
 * Tích hợp sẵn bộ dịch động đồng bộ (bundled locales) để tránh MV3 fetch block ở thư mục _locales/.
 */

const FeedFlixLocales = {
  vi: {
    "extName": "FeedFlix: Hộp cát Thumbnail & CTR YouTube",
    "extDescription": "Xem trước, so sánh và kiểm thử tiêu đề và ảnh thu nhỏ tùy chỉnh trực tiếp trên feed YouTube thật.",
    "uploadLabel": "Ảnh Thumbnail Nháp",
    "uploadHint": "Kéo & thả ảnh vào đây hoặc click để tải lên (PNG, JPG, WebP)",
    "titlePlaceholder": "Nhập tiêu đề video của bạn (Tối đa 100 ký tự)...",
    "channelPlaceholder": "Tên kênh của bạn (ví dụ: MrBeast)...",
    "descriptionPlaceholder": "Mô tả video (hiển thị trên trang tìm kiếm)...",
    "injectBtn": "Chèn Video Mockup vào Feed",
    "resetBtn": "Khôi phục Feed YouTube",
    "selectBtn": "Chọn Video Đích trên Trang",
    "selectBtnActive": "Click chọn video trên trang YouTube...",
    "proUnlockedTitle": "Đã mở khóa FeedFlix Pro",
    "proFiltersTitle": "Bộ lọc Thẩm mỹ Pro",
    "blurFilterLabel": "Squint Test (Làm mờ)",
    "grayscaleFilterLabel": "Độ Tương phản (Trắng đen)",
    "mobileFilterLabel": "Giả lập Mobile (360px)",
    "presetTitle": "Quản lý Preset",
    "savePresetBtn": "Lưu Preset",
    "presetNamePlaceholder": "Nhập tên Preset (ví dụ: Phương án A)...",
    "upgradeBtn": "💎 Nâng cấp lên FeedFlix Pro",
    "pricingHint": "Có sẵn gói Tháng $4.99 và Trọn đời $19.99. Chọn gói tại trang thanh toán!",
    "activeTabIsNotYouTube": "Vui lòng mở tab YouTube để chèn video mockup này!",
    "swapSuccess": "Đã chèn video mockup thành công!",
    "resetSuccess": "Đã khôi phục feed YouTube về nguyên bản!",
    "presetSaved": "Đã lưu Preset thành công!",
    "selectTargetPrompt": "Chọn một video trên YouTube để thay thế",
    "sandboxBadge": "Hộp cát FeedFlix",
    "noPresets": "Chưa có Preset nào.",
    "reloadPrompt": "FeedFlix cần tải lại trang YouTube này để kết nối môi trường Sandbox. Tải lại trang ngay bây giờ chứ?",
    "errOnlyImages": "Vui lòng chỉ tải lên file hình ảnh!",
    "errUploadThumbnailFirst": "Vui lòng tải lên ảnh Thumbnail nháp trước!",
    "errEnterPresetName": "Vui lòng nhập tên cho Preset!",
    "errFreeLimitPresets": "🔒 Gói Free giới hạn lưu tối đa 1 Preset. Vui lòng nâng cấp Pro!",
    "errExtPayOffline": "ExtPay Server tạm thời ngắt kết nối. Vui lòng thử lại sau!",
    "errImageExceedsLimit": "Hình ảnh \"{{NAME}}\" vượt quá 4MB!",
    "errProcessingImages": "Đang xử lý {{COUNT}} hình ảnh nháp...",
    "errImagesUploaded": "Đã tải thành công {{COUNT}} ảnh! Bấm các mũi tên để duyệt nhanh.",
    "errProcessError": "Đã xảy ra lỗi trong quá trình xử lý ảnh!",
    "errProcessingAvatar": "Đang xử lý ảnh avatar...",
    "errAvatarSuccess": "Đã tải avatar thành công!",
    "errAvatarError": "Lỗi khi xử lý avatar!",
    "errProcessingMockup": "Đang chèn mockup...",
    "errTargetSelected": "Đã chọn video ở vị trí #{{INDEX}}! Sẵn sàng chèn mockup.",
    "errOpeningPayment": "Đang mở trang thanh toán Stripe Checkout...",
    "errPreparingDownload": "Đang chuẩn bị tải ảnh cho [{{NAME}}]...",
    "errDownloadNoThumb": "Không tìm thấy ảnh thumbnail trong Preset này!",
    "errPresetDeleted": "Đã xóa Preset [{{NAME}}]",
    "errSavingPreset": "Đang lưu Preset...",
    "errPresetNoOriginal": "Không tìm thấy ảnh thumbnail gốc!",
    "errPresetSavedSuccess": "Đã lưu Preset [{{NAME}}] thành công!",
    "errPresetSaveError": "Lỗi khi lưu Preset!",
    "errConfirmDeletePreset": "Bạn có chắc chắn muốn xóa Preset [{{NAME}}] không?",
    "titleApplyPreset": "Áp dụng Preset",
    "titleDownloadPreset": "Tải ảnh gốc",
    "titleDeletePreset": "Xóa Preset",
    "presetApplyBtnText": "Áp dụng",
    "presetDownloadBtnText": "Tải về",
    "restorePurchaseBtn": "Bạn đã mua rồi? Khôi phục thanh toán",
    "infoOpeningRestore": "Đang kết nối để khôi phục thanh toán của bạn...",
    "errExtPayInvalidId": "Lỗi: Extension ID chưa được đăng ký trên ExtensionPay.com!",
    "licensePlaceholder": "Nhập License Key...",
    "btnActivate": "Kích hoạt",
    "btnDeactivate": "Hủy bản quyền",
    "errActivating": "Đang kích hoạt mã bản quyền...",
    "errActivationSuccess": "🎉 Kích hoạt thành công FeedFlix Pro!",
    "errDeactivating": "Đang hủy kích hoạt thiết bị...",
    "errDeactivationSuccess": "Đã hủy kích hoạt bản quyền trên thiết bị này.",
    "errLicenseEmpty": "Vui lòng nhập License Key!",
    "errLicenseInvalid": "Mã bản quyền không hợp lệ hoặc hết lượt dùng!",
    "proLifetimeBadge": "MUA ĐỨT TRỌN ĐỜI",
    "proUpgradeTitle": "SỞ HỮU TRỌN ĐỜI PRO",
    "proUpgradeSubtitle": "Thanh toán một lần duy nhất, sở hữu mãi mãi. Giới hạn sử dụng trên 7 thiết bị.",
    "proFeature1": "Upload Carousel đa ảnh để đổi nhanh & so sánh",
    "proFeature2": "Preset Manager không giới hạn + Tải ảnh gốc 1-click",
    "proFeature3": "Bộ lọc visual Pro (Làm mờ, Trắng đen, Giả lập Mobile)",
    "proFeature4": "Lưới so sánh ngách & Trợ lý Vision AI CTR (Sắp ra mắt)",
    "errConfirmDeactivate": "Bạn có chắc chắn muốn hủy kích hoạt bản quyền trên thiết bị này?",
    "planMonthlyBadge": "Gói Tháng",
    "planMonthlyDesc": "Tự động gia hạn, hủy bất cứ lúc nào.",
    "planHotTag": "TIẾT KIỆM NHẤT",
    "planLifetimeBadge": "Trọn đời",
    "planLifetimeDesc": "Thanh toán 1 lần, sở hữu mãi mãi.",
    "upgradeBtnMonthly": "Nâng cấp gói Tháng Pro",
    "supportTitle": "Hỗ trợ & Góp ý",
    "supportBtn": "Gửi Mail Hỗ trợ"
  },
  en: {
    "extName": "FeedFlix: YouTube Thumbnail & CTR Sandbox",
    "extDescription": "Preview, compare, and stress-test custom thumbnails and titles directly in your live YouTube feed.",
    "uploadLabel": "Mockup Thumbnail",
    "uploadHint": "Drag & drop image here or click to upload (PNG, JPG, WebP)",
    "titlePlaceholder": "Enter your video title (Max 100 characters)...",
    "channelPlaceholder": "Channel name (e.g. MrBeast)...",
    "descriptionPlaceholder": "Description (for search page)...",
    "injectBtn": "Inject Mockup into Feed",
    "resetBtn": "Reset YouTube Feed",
    "selectBtn": "Select Video Target on Page",
    "selectBtnActive": "Click video on YouTube page...",
    "proUnlockedTitle": "FeedFlix Pro Unlocked",
    "proFiltersTitle": "Aesthetic Pro Filters",
    "blurFilterLabel": "Squint Test (Blur)",
    "grayscaleFilterLabel": "Value Contrast (Grayscale)",
    "mobileFilterLabel": "Mobile Simulator (360px)",
    "presetTitle": "Preset Manager",
    "savePresetBtn": "Save Preset",
    "presetNamePlaceholder": "Enter preset name (e.g. Draft A)...",
    "upgradeBtn": "💎 Upgrade to FeedFlix Pro",
    "pricingHint": "Available in $4.99/mo or $19.99 lifetime plans. Choose on checkout!",
    "activeTabIsNotYouTube": "Please navigate to a YouTube tab to inject this mockup!",
    "swapSuccess": "Mockup injected successfully!",
    "resetSuccess": "YouTube feed restored to original!",
    "presetSaved": "Preset saved successfully!",
    "selectTargetPrompt": "Select a video on YouTube to swap",
    "sandboxBadge": "FeedFlix Sandbox",
    "noPresets": "No presets saved.",
    "reloadPrompt": "FeedFlix needs to reload this YouTube page to connect with the Sandbox environment. Reload the page now?",
    "errOnlyImages": "Please upload image files only!",
    "errUploadThumbnailFirst": "Please upload a mockup thumbnail first!",
    "errEnterPresetName": "Please enter a name for the Preset!",
    "errFreeLimitPresets": "🔒 Free version is limited to 1 Preset. Please upgrade to Pro!",
    "errExtPayOffline": "ExtPay Server is temporarily disconnected. Please try again later!",
    "errImageExceedsLimit": "Image \"{{NAME}}\" exceeds 4MB!",
    "errProcessingImages": "Processing {{COUNT}} draft images...",
    "errImagesUploaded": "Successfully uploaded {{COUNT}} images! Click arrows to browse.",
    "errProcessError": "An error occurred while processing images!",
    "errProcessingAvatar": "Processing avatar image...",
    "errAvatarSuccess": "Avatar uploaded successfully!",
    "errAvatarError": "Error processing avatar!",
    "errProcessingMockup": "Injecting mockup...",
    "errTargetSelected": "Video at position #{{INDEX}} selected! Ready to inject mockup.",
    "errOpeningPayment": "Opening Stripe Checkout page...",
    "errPreparingDownload": "Preparing to download image for [{{NAME}}]...",
    "errDownloadNoThumb": "No thumbnail image found in this Preset!",
    "errPresetDeleted": "Deleted Preset [{{NAME}}]",
    "errSavingPreset": "Saving Preset...",
    "errPresetNoOriginal": "Original thumbnail image not found!",
    "errPresetSavedSuccess": "Preset [{{NAME}}] saved successfully!",
    "errPresetSaveError": "Error saving Preset!",
    "errConfirmDeletePreset": "Are you sure you want to delete Preset [{{NAME}}]?",
    "titleApplyPreset": "Apply Preset",
    "titleDownloadPreset": "Download original image",
    "titleDeletePreset": "Delete Preset",
    "presetApplyBtnText": "Apply",
    "presetDownloadBtnText": "Download",
    "restorePurchaseBtn": "Already paid? Restore purchase",
    "infoOpeningRestore": "Connecting to restore your purchase...",
    "errExtPayInvalidId": "Error: Extension ID is not registered on ExtensionPay.com!",
    "licensePlaceholder": "Enter License Key...",
    "btnActivate": "Activate",
    "btnDeactivate": "Deactivate",
    "errActivating": "Activating license key...",
    "errActivationSuccess": "🎉 Successfully activated FeedFlix Pro!",
    "errDeactivating": "Deactivating device...",
    "errDeactivationSuccess": "Successfully deactivated license on this device.",
    "errLicenseEmpty": "Please enter a License Key!",
    "errLicenseInvalid": "Invalid license key or activation limit reached!",
    "proLifetimeBadge": "ONE-TIME PAYMENT",
    "proUpgradeTitle": "LIFETIME PRO ACCESS",
    "proUpgradeSubtitle": "One-time payment, lifetime access. Limit 7 devices.",
    "proFeature1": "Upload Carousel to quick-swap & compare multiple thumbnails",
    "proFeature2": "Unlimited Presets & Direct 1-Click HD Download",
    "proFeature3": "Pro Aesthetic Filters (Blur, Grayscale, Mobile Sim)",
    "proFeature4": "Isolated Niche Grid & AI Vision CTR (Coming Soon)",
    "upgradeBtnLifetime": "Get Lifetime Pro Access",
    "licenseHint": "💡 License Key will be sent to your Email after purchase.",
    "errFreeLimitCarousel": "🔒 Free version is limited to 1 image upload. Please upgrade to Pro to use Carousel quick-swap!",
    "errConfirmDeactivate": "Are you sure you want to deactivate the license on this device?",
    "planMonthlyBadge": "Monthly",
    "planMonthlyDesc": "Auto-renews, cancel anytime.",
    "planHotTag": "BEST VALUE",
    "planLifetimeBadge": "Lifetime",
    "planLifetimeDesc": "One-time payment, own forever.",
    "upgradeBtnMonthly": "Upgrade to Pro Monthly",
    "supportTitle": "Support & Feedback",
    "supportBtn": "Contact Support"
  }
};

const FeedFlixI18n = {
  currentLocale: "en", // Ngôn ngữ hoạt động mặc định
  translations: null,

  /**
   * Khởi tạo bộ máy dịch, tự động phục hồi lựa chọn của người dùng hoặc theo trình duyệt
   */
  async init() {
    // Đọc cài đặt ngôn ngữ thủ công từ Storage
    let savedLang = null;
    if (typeof FeedFlixStorage !== "undefined") {
      savedLang = await FeedFlixStorage.getLocal("user_lang");
    }

    if (!savedLang) {
      // Tự động chọn theo UI browser
      if (typeof chrome !== "undefined" && chrome.i18n) {
        const uiLang = chrome.i18n.getUILanguage() || "en";
        savedLang = uiLang.startsWith("vi") ? "vi" : "en";
      } else {
        savedLang = "en";
      }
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
   * Tải tệp locale tương ứng từ tệp Bundled Locales đồng bộ
   */
  loadTranslations(locale) {
    const raw = FeedFlixLocales[locale] || FeedFlixLocales["en"];
    this.translations = {};
    for (const [key, msg] of Object.entries(raw)) {
      this.translations[key] = msg;
    }
    return Promise.resolve();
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
