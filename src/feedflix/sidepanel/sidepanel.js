/**
 * FeedFlix — sidepanel/sidepanel.js
 * Logic điều khiển giao diện Side Panel: Upload, lưu trữ, gửi message, hiển thị Toast, tích hợp ExtPay Pro và bộ lọc thẩm mỹ.
 */

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Khởi tạo bộ dịch động và dịch DOM
  if (typeof FeedFlixI18n !== "undefined") {
    await FeedFlixI18n.init();
    FeedFlixI18n.translateDOM();
  }

  // Helper hàm lấy dịch thuật cục bộ động
  function getTranslation(key, fallback = "") {
    if (typeof FeedFlixI18n !== "undefined") {
      return FeedFlixI18n.getMessage(key) || fallback;
    }
    if (typeof chrome !== "undefined" && chrome.i18n) {
      return chrome.i18n.getMessage(key) || fallback;
    }
    return fallback;
  }

  // --- KẾT NỐI PORT ĐỂ PHÁT HIỆN KHI ĐÓNG SIDE PANEL ---
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (activeTab && activeTab.id) {
      chrome.runtime.connect({ name: `feedflix-panel-port-${activeTab.id}` });
    }
  });

  // Khai báo các elements
  const elUploadZone = document.getElementById("upload-zone");
  const elFileThumbnail = document.getElementById("file-thumbnail");
  const elUploadPrompt = document.getElementById("upload-prompt");
  const elPreviewContainer = document.getElementById("upload-preview-container");
  const elPreviewImg = document.getElementById("upload-preview");
  const elBtnDeletePreview = document.getElementById("btn-delete-preview");

  // Carousel elements declared early to prevent reference errors during initPanelState
  const elBtnPrevThumb = document.getElementById("btn-prev-thumb");
  const elBtnNextThumb = document.getElementById("btn-next-thumb");
  const elCarouselIndicator = document.getElementById("carousel-indicator");
  const elCarouselControls = document.getElementById("carousel-controls");

  const elInputTitle = document.getElementById("input-title");
  const elCharCounter = document.getElementById("char-counter");
  const elInputChannelName = document.getElementById("input-channel-name");
  const elBtnAvatarUpload = document.getElementById("btn-avatar-upload");
  const elBtnAvatarDefault = document.getElementById("btn-avatar-default");
  const elFileAvatar = document.getElementById("file-avatar");
  const elAvatarPreviewContainer = document.getElementById("avatar-preview-container");
  const elAvatarPreview = document.getElementById("avatar-preview");

  const elInputDescription = document.getElementById("input-description");

  const elBtnSelectTarget = document.getElementById("btn-select-target");
  const elBtnInject = document.getElementById("btn-inject");
  const elBtnReset = document.getElementById("btn-reset");

  const elBtnLang = document.getElementById("btn-lang");
  
  // Pro filters & Presets elements
  const elInputPresetName = document.getElementById("input-preset-name");
  const elBtnSavePreset = document.getElementById("btn-save-preset");
  const elPresetsList = document.getElementById("presets-list");

  // Filter elements
  const elFilterBlur = document.getElementById("filter-blur");
  const elFilterGrayscale = document.getElementById("filter-grayscale");
  const elFilterMobile = document.getElementById("filter-mobile");
  const elProSection = document.querySelector(".pro-section");

  let proUnlocked = false; // Mặc định là false cho Free Tier
  let extpay = null;

  // Khởi tạo ExtPay nếu SDK khả dụng
  if (typeof ExtPay !== "undefined") {
    // Đăng ký ID duy nhất cho FeedFlix trên ExtensionPay (dùng ID test hoặc official của bạn)
    extpay = ExtPay("feedflix-youtube-sandbox");
  }

  // Khởi tạo Trạng thái ban đầu từ Storage và đồng bộ hóa ExtPay
  await initPanelState();

  // --- LOGIC 1: UPLOAD THUMBNAIL & QUICK-SWAP CAROUSEL ---

  elUploadZone.addEventListener("click", (e) => {
    // Chỉ kích hoạt click input nếu KHÔNG bấm trúng các nút điều hướng hoặc xóa preview
    if (!e.target.closest("#btn-delete-preview") && !e.target.closest("#carousel-controls")) {
      elFileThumbnail.click();
    }
  });

  elFileThumbnail.addEventListener("change", (e) => {
    handleFilesSelect(e.target.files);
  });

  elUploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    elUploadZone.classList.add("dragover");
  });

  elUploadZone.addEventListener("dragleave", () => {
    elUploadZone.classList.remove("dragover");
  });

  elUploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    elUploadZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
      handleFilesSelect(e.dataTransfer.files);
    }
  });

  elBtnDeletePreview.addEventListener("click", async (e) => {
    e.stopPropagation();
    elPreviewImg.src = "";
    elPreviewContainer.classList.add("hidden");
    elUploadPrompt.classList.remove("hidden");
    elCarouselControls.classList.add("hidden");
    elFileThumbnail.value = "";
    await FeedFlixStorage.remove("mockup_thumbnail", "session");
    await FeedFlixStorage.remove("mockup_thumbnails", "session");
    await FeedFlixStorage.remove("mockup_thumbnail_index", "session");
    await FeedFlixStorage.remove("mockup_swapped_flag", "session");
  });

  elBtnPrevThumb.addEventListener("click", async (e) => {
    e.stopPropagation();
    const images = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    let index = await FeedFlixStorage.getSession("mockup_thumbnail_index", 0);
    if (images.length > 1) {
      index = (index - 1 + images.length) % images.length;
      updateCarouselUI(images, index);
    }
  });

  elBtnNextThumb.addEventListener("click", async (e) => {
    e.stopPropagation();
    const images = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    let index = await FeedFlixStorage.getSession("mockup_thumbnail_index", 0);
    if (images.length > 1) {
      index = (index + 1) % images.length;
      updateCarouselUI(images, index);
    }
  });

  async function handleFilesSelect(files) {
    if (!files || files.length === 0) return;
    
    const imageFiles = Array.from(files).filter(file => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      showToast("Vui lòng chỉ tải lên file hình ảnh!", "error");
      return;
    }

    for (let file of imageFiles) {
      if (file.size > 4 * 1024 * 1024) {
        showToast(`Hình ảnh "${file.name}" vượt quá 4MB!`, "error");
        return;
      }
    }

    showToast(`Đang xử lý ${imageFiles.length} hình ảnh nháp...`, "info");

    try {
      // Nén tất cả các ảnh song song
      const base64Promises = imageFiles.map(file => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = async (event) => {
            const base64Data = event.target.result;
            const optimized = await compressImage(base64Data, 1280, 720, 0.85);
            resolve(optimized);
          };
          reader.readAsDataURL(file);
        });
      });

      const base64Images = await Promise.all(base64Promises);

      await FeedFlixStorage.setSession("mockup_thumbnails", base64Images);
      await FeedFlixStorage.setSession("mockup_thumbnail_index", 0);
      
      updateCarouselUI(base64Images, 0);
      showToast(`Đã tải thành công ${base64Images.length} ảnh! Bấm các mũi tên để duyệt nhanh.`, "success");
    } catch (err) {
      console.error(err);
      showToast("Đã xảy ra lỗi trong quá trình xử lý ảnh!", "error");
    }
  }

  function updateCarouselUI(images, index) {
    if (!images || images.length === 0) {
      elPreviewImg.src = "";
      elPreviewContainer.classList.add("hidden");
      elUploadPrompt.classList.remove("hidden");
      elCarouselControls.classList.add("hidden");
      return;
    }

    const activeImg = images[index];
    elPreviewImg.src = activeImg;
    elPreviewContainer.classList.remove("hidden");
    elUploadPrompt.classList.add("hidden");

    // Lưu ảnh hiện tại làm mockup chính hoạt động
    FeedFlixStorage.setSession("mockup_thumbnail", activeImg);
    FeedFlixStorage.setSession("mockup_thumbnail_index", index);

    if (images.length > 1) {
      elCarouselControls.classList.remove("hidden");
      elCarouselIndicator.textContent = `${index + 1} / ${images.length}`;
    } else {
      elCarouselControls.classList.add("hidden");
    }

    // Tự động đồng bộ hóa sang YouTube Feed TRỰC TIẾP nếu video đã được can thiệp
    triggerAutoSwapIfInjected(activeImg);
  }

  async function triggerAutoSwapIfInjected(newThumbnail) {
    const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);
    const swapped = await FeedFlixStorage.getSession("mockup_swapped_flag", false);
    
    if (swapped && targetIndex !== null) {
      const title = await FeedFlixStorage.getSession("mockup_title", "");
      const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
      const channelAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
      const description = await FeedFlixStorage.getSession("mockup_description", "");

      try {
        await chrome.runtime.sendMessage({
          action: "SWAP_THUMBNAIL",
          payload: {
            thumbnail: newThumbnail,
            title,
            channelName,
            channelAvatar,
            description,
            targetIndex
          }
        });
      } catch (err) {
        console.warn("FeedFlix: Quick-swap real-time update failed:", err);
      }
    }
  }

  // --- LOGIC 2: EDIT METADATA & CHAR COUNTER ---
  elInputTitle.addEventListener("input", async () => {
    const text = elInputTitle.value;
    elCharCounter.textContent = `${text.length}/100`;
    await FeedFlixStorage.setSession("mockup_title", text);
  });

  elInputChannelName.addEventListener("input", async () => {
    await FeedFlixStorage.setSession("mockup_channel_name", elInputChannelName.value);
  });

  elInputDescription.addEventListener("input", async () => {
    await FeedFlixStorage.setSession("mockup_description", elInputDescription.value);
  });

  elBtnAvatarUpload.addEventListener("click", () => elFileAvatar.click());
  elFileAvatar.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target.result;
        const optimizedAvatar = await compressImage(base64Data, 120, 120, 0.9);
        elAvatarPreview.src = optimizedAvatar;
        elAvatarPreviewContainer.classList.remove("hidden");
        await FeedFlixStorage.setSession("mockup_channel_avatar", optimizedAvatar);
      };
      reader.readAsDataURL(file);
    }
  });

  elBtnAvatarDefault.addEventListener("click", async () => {
    elAvatarPreview.src = "";
    elAvatarPreviewContainer.classList.add("hidden");
    elFileAvatar.value = "";
    await FeedFlixStorage.setSession("mockup_channel_avatar", null);
  });

  // --- LOGIC 3: SELECT TARGET ON PAGE ---
  elBtnSelectTarget.addEventListener("click", async () => {
    elBtnSelectTarget.classList.add("active");
    const activeText = getTranslation("selectBtnActive", "Click video on YouTube page...");
    elBtnSelectTarget.querySelector("span:not(.btn-icon)").textContent = activeText;
    
    try {
      const response = await chrome.runtime.sendMessage({ action: "START_SELECT_MODE" });
      if (response && response.status === "error") {
        handleRelayError(response.message);
        resetSelectTargetButton();
      }
    } catch (err) {
      console.error(err);
      handleRelayError(err.message);
      resetSelectTargetButton();
    }
  });

  function resetSelectTargetButton() {
    elBtnSelectTarget.classList.remove("active");
    const originalText = getTranslation("selectBtn", "Select Video Target on Page");
    elBtnSelectTarget.querySelector("span:not(.btn-icon)").textContent = originalText;
  }

  // --- LOGIC 4: INJECT MOCKUP ---
  elBtnInject.addEventListener("click", async () => {
    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const channelAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const description = await FeedFlixStorage.getSession("mockup_description", "");
    const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);

    if (!thumbnail) {
      showToast("Vui lòng tải lên ảnh Thumbnail nháp trước!", "error");
      return;
    }

    showToast("Đang chèn mockup...", "info");

    try {
      const response = await chrome.runtime.sendMessage({
        action: "SWAP_THUMBNAIL",
        payload: {
          thumbnail,
          title,
          channelName,
          channelAvatar,
          description,
          targetIndex
        }
      });

      if (response && response.status === "success") {
        await FeedFlixStorage.setSession("mockup_swapped_flag", true);
        showToast(getTranslation("swapSuccess", "Mockup injected successfully!"), "success");
      } else {
        handleRelayError(response ? response.message : "Unknown error");
      }
    } catch (err) {
      console.error(err);
      handleRelayError(err.message);
    }
  });

  // --- LOGIC 5: RESET FEED & FILTERS ---
  elBtnReset.addEventListener("click", async () => {
    try {
      const response = await chrome.runtime.sendMessage({ action: "RESET_FEED" });
      if (response && response.status === "success") {
        await FeedFlixStorage.setSession("mockup_swapped_flag", false);
        showToast(getTranslation("resetSuccess", "YouTube feed restored!"), "success");
        await FeedFlixStorage.setSession("mockup_target_index", 0);
        
        // Reset toàn bộ filter check-boxes trên Side Panel
        elFilterBlur.checked = false;
        elFilterGrayscale.checked = false;
        elFilterMobile.checked = false;
      } else {
        handleRelayError(response ? response.message : "Error resetting");
      }
    } catch (err) {
      console.error(err);
      handleRelayError(err.message);
    }
  });

  // --- LOGIC 6: TOAST NOTIFICATION UTILITY ---
  function showToast(message, type = "info") {
    const elContainer = document.getElementById("toast-container");
    if (!elContainer) return;

    // Giới hạn tối đa 3 toast đang hoạt động (gỡ cái cũ nhất)
    const activeToasts = elContainer.querySelectorAll(".toast");
    if (activeToasts.length >= 3) {
      const oldestToast = activeToasts[0];
      oldestToast.style.animation = "toast-fade-out 0.2s forwards";
      setTimeout(() => oldestToast.remove(), 200);
    }

    const elToast = document.createElement("div");
    elToast.className = `toast ${type}`;
    
    let iconSvg = "";
    if (type === "success") {
      iconSvg = `<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="var(--accent-neon-green)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    } else if (type === "error") {
      iconSvg = `<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="var(--text-danger)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
      iconSvg = `<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    elToast.innerHTML = `
      <div class="toast-content-wrapper">
        <span class="toast-icon-container">${iconSvg}</span>
        <span class="toast-message">${message}</span>
      </div>
      <button class="toast-close">✕</button>
      <div class="toast-progress"></div>
    `;

    elToast.querySelector(".toast-close").addEventListener("click", () => {
      elToast.style.animation = "toast-fade-out 0.2s forwards";
      setTimeout(() => elToast.remove(), 200);
    });

    elContainer.appendChild(elToast);

    setTimeout(() => {
      if (elToast.parentNode) {
        elToast.style.animation = "toast-fade-out 0.3s forwards";
        elToast.addEventListener("animationend", () => elToast.remove());
      }
    }, 3500);
  }

  // --- LOGIC 7: DỊCH NGÔN NGỮ CHROME ---
  elBtnLang.addEventListener("click", async () => {
    if (typeof FeedFlixI18n !== "undefined") {
      const currentLang = FeedFlixI18n.currentLocale;
      const newLang = currentLang === "en" ? "vi" : "en";
      await FeedFlixI18n.setLocale(newLang);
      
      // Vẽ lại Presets để dịch chữ placeholder nếu rỗng
      await renderPresets();
      
      const successMsg = newLang === "vi" ? "Đã chuyển sang Tiếng Việt!" : "Switched to English!";
      showToast(successMsg, "success");
    }
  });

  // --- LOGIC 8: LẮNG NGHE CHỌN MỤC TIÊU TỪ TAB YOUTUBE ---
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "TARGET_SELECTED") {
      const { targetIndex, originalTitle, originalChannel, originalDescription } = message.payload;
      
      (async () => {
        await FeedFlixStorage.setSession("mockup_target_index", targetIndex);
        
        // Smart Fill
        if (!elInputTitle.value.trim() && originalTitle) {
          elInputTitle.value = originalTitle;
          elCharCounter.textContent = `${originalTitle.length}/100`;
          await FeedFlixStorage.setSession("mockup_title", originalTitle);
        }
        if (!elInputChannelName.value.trim() && originalChannel) {
          elInputChannelName.value = originalChannel;
          await FeedFlixStorage.setSession("mockup_channel_name", originalChannel);
        }
        if (!elInputDescription.value.trim() && originalDescription) {
          elInputDescription.value = originalDescription;
          await FeedFlixStorage.setSession("mockup_description", originalDescription);
        }

        resetSelectTargetButton();
        showToast(`Đã chọn video ở vị trí #${targetIndex + 1}! Sẵn sàng chèn mockup.`, "success");
        sendResponse({ status: "acknowledged" });
      })();
      return true;
    }
  });

  // --- LOGIC 9: PRO AESTHETIC FILTERS (PHASE 2) ---
  
  elFilterBlur.addEventListener("change", (e) => {
    sendFilterMessage("blur", e.target.checked);
  });

  elFilterGrayscale.addEventListener("change", (e) => {
    sendFilterMessage("grayscale", e.target.checked);
  });

  elFilterMobile.addEventListener("change", (e) => {
    sendFilterMessage("mobile", e.target.checked);
  });

  async function sendFilterMessage(filterName, isEnabled) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: "APPLY_FILTER",
        payload: {
          filter: filterName,
          value: isEnabled
        }
      });
      if (response && response.status === "error") {
        handleRelayError(response.message);
      }
    } catch (err) {
      console.error(err);
      handleRelayError(err.message);
    }
  }

  // --- LOGIC 10: EXTPAY STRIPE GATEWAY (PHASE 3) ---

  async function syncExtPayStatus() {
    if (!extpay) return;
    try {
      // Gọi lên ExtPay server để kiểm tra xem user đã trả phí chưa
      const user = await extpay.getUser();
      proUnlocked = user.paid;
      
      // Cache trạng thái Pro vào local storage để có thể truy xuất offline lập tức
      await FeedFlixStorage.setLocal("pro_unlocked", proUnlocked);
    } catch (error) {
      console.warn("FeedFlix: ExtPay sync offline fallback initialized:", error);
      // Nếu offline, sử dụng trạng thái Pro đã được cache từ trước
      proUnlocked = await FeedFlixStorage.getLocal("pro_unlocked", false);
    }
    
    updateProFeaturesUI();
  }

  function updateProFeaturesUI() {
    const elHeaderTitle = elProSection.querySelector(".section-title");
    const elProTag = elProSection.querySelector(".pro-tag");
    
    // Gỡ bỏ listeners click gác cũ
    const elControlRows = elProSection.querySelectorAll(".control-row");
    elControlRows.forEach(row => {
      row.removeEventListener("click", handleProGateClick, true);
    });

    const elGates = elProSection.querySelectorAll(".pro-gate");

    if (proUnlocked) {
      // 1. Nếu đã unlock Pro
      elProTag.textContent = "ACTIVE";
      elProTag.style.background = "linear-gradient(135deg, #10b981, #059669)";
      elProTag.style.boxShadow = "0 2px 4px rgba(16, 185, 129, 0.3)";
      elHeaderTitle.textContent = getTranslation("proUnlockedTitle", "FeedFlix Pro Active");
      
      // Mở khóa checkbox toggles
      elGates.forEach(el => el.disabled = false);

      // Ẩn nút nâng cấp nếu có
      const elUpgradeBtn = document.getElementById("btn-upgrade-pro");
      if (elUpgradeBtn) elUpgradeBtn.remove();

    } else {
      // 2. Nếu là bản Free
      elGates.forEach(el => {
        el.disabled = true;
        // Bắt sự kiện click ở capture phase để ngăn toggle và gợi ý nâng cấp
        el.parentNode.parentNode.addEventListener("click", handleProGateClick, true);
      });

      // Tạo nút nâng cấp nếu chưa có
      if (!document.getElementById("btn-upgrade-pro")) {
        const btnUpgrade = document.createElement("button");
        btnUpgrade.id = "btn-upgrade-pro";
        btnUpgrade.className = "btn-action btn-primary";
        btnUpgrade.style.marginTop = "14px";
        btnUpgrade.style.background = "linear-gradient(135deg, #ec4899, #8b5cf6)";
        btnUpgrade.style.boxShadow = "0 0 15px rgba(236, 72, 153, 0.4)";
        btnUpgrade.innerHTML = `<span class="btn-icon">💎</span> <span>${getTranslation("upgradeBtn", "Upgrade to Pro ($4.99)")}</span>`;
        
        btnUpgrade.addEventListener("click", () => {
          if (extpay) {
            extpay.openPaymentPage();
            showToast("Đang mở trang thanh toán Stripe Checkout...", "info");
          } else {
            showToast("ExtPay Server tạm thời ngắt kết nối. Vui lòng thử lại sau!", "error");
          }
        });
        
        elProSection.appendChild(btnUpgrade);
      }
    }
  }

  function handleProGateClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const upgradeMsg = getTranslation("upgradeBtn", "Nâng cấp Pro để mở khóa các bộ lọc thẩm mỹ cao cấp!");
    showToast(`🔒 ${upgradeMsg}`, "error");
  }

  // --- CÁC HÀM TRỢ GIÚP (HELPERS) ---

  async function initPanelState() {
    const thumbnails = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    const thumbnailIndex = await FeedFlixStorage.getSession("mockup_thumbnail_index", 0);
    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");

    if (thumbnails.length > 0) {
      updateCarouselUI(thumbnails, thumbnailIndex);
    } else if (thumbnail) {
      updateCarouselUI([thumbnail], 0);
    }

    const title = await FeedFlixStorage.getSession("mockup_title", "");
    elInputTitle.value = title;
    elCharCounter.textContent = `${title.length}/100`;

    elInputChannelName.value = await FeedFlixStorage.getSession("mockup_channel_name", "");

    const avatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    if (avatar) {
      elAvatarPreview.src = avatar;
      elAvatarPreviewContainer.classList.remove("hidden");
    }

    elInputDescription.value = await FeedFlixStorage.getSession("mockup_description", "");

    // Đọc Pro Status offline cache trước
    proUnlocked = await FeedFlixStorage.getLocal("pro_unlocked", false);
    updateProFeaturesUI();

    // Sync Pro Status trực tuyến từ ExtPay API
    if (extpay) {
      await syncExtPayStatus();
    }
    
    await renderPresets();
  }

  function handleRelayError(msg) {
    const errorStr = String(msg || "");
    if (errorStr.includes("Could not establish connection") || errorStr.includes("Receiving end does not exist")) {
      const confirmReload = confirm(getTranslation("reloadPrompt", "FeedFlix cần tải lại trang YouTube này để kết nối môi trường Sandbox. Tải lại trang ngay bây giờ chứ?"));
      if (confirmReload) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0] && tabs[0].id) {
            chrome.tabs.reload(tabs[0].id);
          }
        });
      }
    } else if (errorStr === "activeTabIsNotYouTube") {
      const localizedError = getTranslation("activeTabIsNotYouTube", "Please open a YouTube tab before performing this action!");
      showToast(localizedError, "error");
    } else {
      showToast(`Lỗi: ${errorStr}`, "error");
    }
  }

  function compressImage(base64Str, maxWidth, maxHeight, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(base64Str);
    });
  }

  // --- PRESET CRUD IMPLEMENTATION ---

  async function renderPresets() {
    const presets = await FeedFlixStorage.getLocal("presets", []);
    elPresetsList.innerHTML = "";
    
    if (presets.length === 0) {
      const emptyText = getTranslation("noPresets", "No presets saved.");
      elPresetsList.innerHTML = `<p class="char-counter" style="text-align:center; padding:10px;">${emptyText}</p>`;
      return;
    }

    presets.forEach(preset => {
      const elItem = document.createElement("div");
      elItem.className = "preset-item";
      elItem.innerHTML = `
        <div class="preset-info">
          <span class="preset-name">${preset.name}</span>
          <span class="preset-meta-title">${preset.title ? preset.title.substring(0, 30) + '...' : ''}</span>
        </div>
        <div class="preset-actions">
          <button class="btn-preset-use" title="Apply Preset">⚡ Apply</button>
          <button class="btn-preset-delete" title="Delete">✕</button>
        </div>
      `;

      // Hàm nạp dữ liệu từ Preset và TỰ ĐỘNG CHÈN (INJECT) LẬP TỨC vào YouTube feed!
      const loadAndApplyPreset = async () => {
        elInputTitle.value = preset.title;
        elCharCounter.textContent = `${preset.title.length}/100`;
        elInputChannelName.value = preset.channelName;
        elInputDescription.value = preset.description || "";

        await FeedFlixStorage.setSession("mockup_title", preset.title);
        await FeedFlixStorage.setSession("mockup_channel_name", preset.channelName);
        await FeedFlixStorage.setSession("mockup_description", preset.description || "");

        if (preset.thumbnail) {
          elPreviewImg.src = preset.thumbnail;
          elPreviewContainer.classList.remove("hidden");
          elUploadPrompt.classList.add("hidden");
          await FeedFlixStorage.setSession("mockup_thumbnail", preset.thumbnail);
        }

        if (preset.channelAvatar) {
          elAvatarPreview.src = preset.channelAvatar;
          elAvatarPreviewContainer.classList.remove("hidden");
          await FeedFlixStorage.setSession("mockup_channel_avatar", preset.channelAvatar);
        } else {
          elAvatarPreview.src = "";
          elAvatarPreviewContainer.classList.add("hidden");
          await FeedFlixStorage.setSession("mockup_channel_avatar", null);
        }

        const loadMsg = getTranslation("presetLoaded", `Loaded Preset [${preset.name}]!`);
        showToast(loadMsg, "success");

        // Gọi ngay SWAP_THUMBNAIL đến Content Script để chèn tức thì!
        const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);
        if (preset.thumbnail) {
          try {
            await chrome.runtime.sendMessage({
              action: "SWAP_THUMBNAIL",
              payload: {
                thumbnail: preset.thumbnail,
                title: preset.title,
                channelName: preset.channelName,
                channelAvatar: preset.channelAvatar,
                description: preset.description,
                targetIndex
              }
            });
          } catch (err) {
            console.warn("FeedFlix: Auto-inject on preset apply failed:", err);
          }
        }
      };

      elItem.querySelector(".preset-name").addEventListener("click", loadAndApplyPreset);
      elItem.querySelector(".btn-preset-use").addEventListener("click", loadAndApplyPreset);

      elItem.querySelector(".btn-preset-delete").addEventListener("click", async (e) => {
        e.stopPropagation();
        let currentPresets = await FeedFlixStorage.getLocal("presets", []);
        currentPresets = currentPresets.filter(p => p.id !== preset.id);
        await FeedFlixStorage.setLocal("presets", currentPresets);
        showToast(`Deleted Preset [${preset.name}]`, "info");
        await renderPresets();
      });

      elPresetsList.appendChild(elItem);
    });
  }

  elBtnSavePreset.addEventListener("click", async () => {
    const name = elInputPresetName.value.trim();
    if (!name) {
      showToast("Vui lòng nhập tên cho Preset!", "error");
      return;
    }

    const presets = await FeedFlixStorage.getLocal("presets", []);
    
    // Giới hạn bản Free (Tối đa 3 presets)
    if (!proUnlocked && presets.length >= 3) {
      showToast("🔒 Bản Free giới hạn lưu tối đa 3 Presets. Vui lòng nâng cấp Pro!", "error");
      return;
    }

    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const channelAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const description = await FeedFlixStorage.getSession("mockup_description", "");

    const newPreset = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name,
      title,
      thumbnail,
      channelName,
      channelAvatar,
      description,
      createdAt: Date.now()
    };

    presets.push(newPreset);
    await FeedFlixStorage.setLocal("presets", presets);
    elInputPresetName.value = "";
    showToast(`Đã lưu Preset [${name}] thành công!`, "success");
    await renderPresets();
  });
});
