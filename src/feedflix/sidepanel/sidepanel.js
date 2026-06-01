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


  let proUnlocked = true; // MỞ KHÓA TẠM THỜI ĐỂ QUAY VIDEO DEMO (Nhớ đổi lại thành false khi đóng gói chính thức!)

  // Khởi tạo Trạng thái ban đầu từ Storage và đồng bộ hóa License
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
    
    // Xóa tất cả các ảnh trong carousel khỏi IDB
    const images = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    for (const imgId of images) {
      await FeedFlixImageStore.delete(imgId);
    }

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
      await updateCarouselUI(images, index);
    }
  });

  elBtnNextThumb.addEventListener("click", async (e) => {
    e.stopPropagation();
    const images = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    let index = await FeedFlixStorage.getSession("mockup_thumbnail_index", 0);
    if (images.length > 1) {
      index = (index + 1) % images.length;
      await updateCarouselUI(images, index);
    }
  });

  async function handleFilesSelect(files) {
    if (!files || files.length === 0) return;
    
    let imageFiles = Array.from(files).filter(file => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      showToast(getTranslation("errOnlyImages", "Vui lòng chỉ tải lên file hình ảnh!"), "error");
      return;
    }

    // Giới hạn bản Free (Chỉ cho phép upload 1 ảnh, Carousel đa ảnh cần Pro)
    if (!proUnlocked && imageFiles.length > 1) {
      showToast(getTranslation("errFreeLimitCarousel", "🔒 Bản Free giới hạn upload 1 ảnh. Hãy nâng cấp Pro để dùng Carousel thử nghiệm đa ảnh!"), "error");
      imageFiles = [imageFiles[0]]; // Lấy duy nhất ảnh đầu tiên
    }

    for (let file of imageFiles) {
      if (file.size > 4 * 1024 * 1024) {
        showToast(getTranslation("errImageExceedsLimit", 'Hình ảnh "{{NAME}}" vượt quá 4MB!').replace("{{NAME}}", file.name), "error");
        return;
      }
    }

    showToast(getTranslation("errProcessingImages", 'Đang xử lý {{COUNT}} hình ảnh nháp...').replace("{{COUNT}}", imageFiles.length), "info");

    try {
      // Xóa các ảnh cũ trong session khỏi IDB để tránh tràn bộ nhớ
      const oldImages = await FeedFlixStorage.getSession("mockup_thumbnails", []);
      for (const imgId of oldImages) {
        await FeedFlixImageStore.delete(imgId);
      }

      // Nén tất cả các ảnh song song sang Blobs và lưu vào IndexedDB
      const savePromises = imageFiles.map(async (file) => {
        const optimizedBlob = await compressImageToBlob(file, 1280, 720, 0.85);
        const imageId = await FeedFlixImageStore.save(optimizedBlob, file.type);
        return imageId;
      });

      const imageIds = await Promise.all(savePromises);

      await FeedFlixStorage.setSession("mockup_thumbnails", imageIds);
      await FeedFlixStorage.setSession("mockup_thumbnail_index", 0);
      
      await updateCarouselUI(imageIds, 0);
      showToast(getTranslation("errImagesUploaded", 'Đã tải thành công {{COUNT}} ảnh! Bấm các mũi tên để duyệt nhanh.').replace("{{COUNT}}", imageIds.length), "success");
    } catch (err) {
      console.error(err);
      showToast(getTranslation("errProcessError", "Đã xảy ra lỗi trong quá trình xử lý ảnh!"), "error");
    }
  }

  async function updateCarouselUI(imageIds, index) {
    if (!imageIds || imageIds.length === 0) {
      elPreviewImg.src = "";
      elPreviewContainer.classList.add("hidden");
      elUploadPrompt.classList.remove("hidden");
      elCarouselControls.classList.add("hidden");
      return;
    }

    const activeImageId = imageIds[index];
    const imageData = await FeedFlixImageStore.get(activeImageId);
    
    if (imageData && imageData.url) {
      elPreviewImg.src = imageData.url;
      elPreviewContainer.classList.remove("hidden");
      elUploadPrompt.classList.add("hidden");
    } else {
      elPreviewImg.src = "";
    }

    // Lưu ảnh hiện tại làm mockup chính hoạt động
    await FeedFlixStorage.setSession("mockup_thumbnail", activeImageId);
    await FeedFlixStorage.setSession("mockup_thumbnail_index", index);

    if (imageIds.length > 1) {
      elCarouselControls.classList.remove("hidden");
      elCarouselIndicator.textContent = `${index + 1} / ${imageIds.length}`;
    } else {
      elCarouselControls.classList.add("hidden");
    }

    // Tự động đồng bộ hóa sang YouTube Feed TRỰC TIẾP nếu video đã được can thiệp
    await triggerAutoSwapIfInjected(activeImageId);
  }

  async function triggerAutoSwapIfInjected(newThumbnailId) {
    const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);
    const swapped = await FeedFlixStorage.getSession("mockup_swapped_flag", false);
    
    if (swapped && targetIndex !== null) {
      const title = await FeedFlixStorage.getSession("mockup_title", "");
      const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
      const channelAvatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
      const description = await FeedFlixStorage.getSession("mockup_description", "");

      try {
        let thumbnailBase64 = null;
        if (newThumbnailId) {
          const thumbData = await FeedFlixImageStore.get(newThumbnailId);
          if (thumbData && thumbData.blob) {
            thumbnailBase64 = await FeedFlixImageStore.blobToBase64(thumbData.blob);
          }
        }

        let avatarBase64 = null;
        if (channelAvatarId) {
          const avatarData = await FeedFlixImageStore.get(channelAvatarId);
          if (avatarData && avatarData.blob) {
            avatarBase64 = await FeedFlixImageStore.blobToBase64(avatarData.blob);
          }
        }

        await chrome.runtime.sendMessage({
          action: "SWAP_THUMBNAIL",
          payload: {
            thumbnail: thumbnailBase64,
            title,
            channelName,
            channelAvatar: avatarBase64,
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
      (async () => {
        try {
          showToast(getTranslation("errProcessingAvatar", "Đang xử lý ảnh avatar..."), "info");
          const optimizedAvatarBlob = await compressImageToBlob(file, 120, 120, 0.9);
          
          const oldAvatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
          if (oldAvatarId) {
            await FeedFlixImageStore.delete(oldAvatarId);
          }

          const avatarId = await FeedFlixImageStore.save(optimizedAvatarBlob, file.type);
          const avatarData = await FeedFlixImageStore.get(avatarId);
          
          if (avatarData && avatarData.url) {
            elAvatarPreview.src = avatarData.url;
            elAvatarPreviewContainer.classList.remove("hidden");
          }

          await FeedFlixStorage.setSession("mockup_channel_avatar", avatarId);
          showToast(getTranslation("errAvatarSuccess", "Đã tải avatar thành công!"), "success");
          
          // Kích hoạt auto swap nếu đang inject
          await triggerAutoSwapIfInjected(await FeedFlixStorage.getSession("mockup_thumbnail"));
        } catch (err) {
          console.error(err);
          showToast(getTranslation("errAvatarError", "Lỗi khi xử lý avatar!"), "error");
        }
      })();
    }
  });

  elBtnAvatarDefault.addEventListener("click", async () => {
    const oldAvatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
    if (oldAvatarId) {
      await FeedFlixImageStore.delete(oldAvatarId);
    }

    elAvatarPreview.src = "";
    elAvatarPreviewContainer.classList.add("hidden");
    elFileAvatar.value = "";
    await FeedFlixStorage.setSession("mockup_channel_avatar", null);
    await triggerAutoSwapIfInjected(await FeedFlixStorage.getSession("mockup_thumbnail"));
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
    const thumbnailId = await FeedFlixStorage.getSession("mockup_thumbnail");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const channelAvatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const description = await FeedFlixStorage.getSession("mockup_description", "");
    const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);

    if (!thumbnailId) {
      showToast(getTranslation("errUploadThumbnailFirst", "Vui lòng tải lên ảnh Thumbnail nháp trước!"), "error");
      return;
    }

    showToast(getTranslation("errProcessingMockup", "Đang chèn mockup..."), "info");

    try {
      let thumbnailBase64 = null;
      const thumbData = await FeedFlixImageStore.get(thumbnailId);
      if (thumbData && thumbData.blob) {
        thumbnailBase64 = await FeedFlixImageStore.blobToBase64(thumbData.blob);
      }

      let avatarBase64 = null;
      if (channelAvatarId) {
        const avatarData = await FeedFlixImageStore.get(channelAvatarId);
        if (avatarData && avatarData.blob) {
          avatarBase64 = await FeedFlixImageStore.blobToBase64(avatarData.blob);
        }
      }

      const response = await chrome.runtime.sendMessage({
        action: "SWAP_THUMBNAIL",
        payload: {
          thumbnail: thumbnailBase64,
          title,
          channelName,
          channelAvatar: avatarBase64,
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

        await FeedFlixStorage.setLocal("filter_blur", false);
        await FeedFlixStorage.setLocal("filter_grayscale", false);
        await FeedFlixStorage.setLocal("filter_mobile", false);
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
        showToast(getTranslation("errTargetSelected", 'Đã chọn video ở vị trí #{{INDEX}}! Sẵn sàng chèn mockup.').replace("{{INDEX}}", targetIndex + 1), "success");
        sendResponse({ status: "acknowledged" });
      })();
      return true;
    }
  });

  // --- LOGIC 9: PRO AESTHETIC FILTERS (PHASE 2) ---
  
  elFilterBlur.addEventListener("change", async (e) => {
    const isChecked = e.target.checked;
    await FeedFlixStorage.setLocal("filter_blur", isChecked);
    sendFilterMessage("blur", isChecked);

    if (isChecked && elFilterGrayscale.checked) {
      elFilterGrayscale.checked = false;
      await FeedFlixStorage.setLocal("filter_grayscale", false);
      sendFilterMessage("grayscale", false);
    }
  });

  elFilterGrayscale.addEventListener("change", async (e) => {
    const isChecked = e.target.checked;
    await FeedFlixStorage.setLocal("filter_grayscale", isChecked);
    sendFilterMessage("grayscale", isChecked);

    if (isChecked && elFilterBlur.checked) {
      elFilterBlur.checked = false;
      await FeedFlixStorage.setLocal("filter_blur", false);
      sendFilterMessage("blur", false);
    }
  });

  elFilterMobile.addEventListener("change", async (e) => {
    await FeedFlixStorage.setLocal("filter_mobile", e.target.checked);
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

  // --- LOGIC 10: LEMONSQUEEZY LICENSE KEY SYSTEM (PHASE 3) ---

  async function syncLicenseStatus() {
    if (typeof FeedFlixLicense === "undefined") return;
    try {
      const info = await FeedFlixLicense.getInfo();
      if (info && info.licenseKey) {
        proUnlocked = info.isValid;
      } else {
        proUnlocked = false;
      }
      await FeedFlixStorage.setLocal("pro_unlocked", proUnlocked);
      updateProFeaturesUI();
    } catch (error) {
      console.warn("FeedFlix: License sync offline fallback:", error);
      proUnlocked = await FeedFlixStorage.getLocal("pro_unlocked", false);
      updateProFeaturesUI();
    }
  }

  function updateProFeaturesUI() {
    const elHeaderTitle = elProSection.querySelector(".section-title");
    const elProTag = elProSection.querySelector(".pro-tag");
    const elActionsContainer = document.getElementById("pro-actions-container");
    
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

      // Hiển thị thông tin License kèm nút Deactivate (hủy kích hoạt)
      if (elActionsContainer) {
        elActionsContainer.innerHTML = ""; // Clear existing

        const licenseActiveDiv = document.createElement("div");
        licenseActiveDiv.className = "license-info-active";
        
        FeedFlixLicense.getInfo().then(info => {
          if (info && info.licenseKey) {
            // Hiển thị dạng mask: XXXX-XXXX-...
            const maskedKey = info.licenseKey.substring(0, 8) + "-XXXX-XXXX-XXXX";
            
            let emailHtml = "";
            if (info.customerEmail) {
              emailHtml = `
                <div class="license-email-label" style="font-size: 11px; color: var(--accent-purple-hover); margin-bottom: 6px; width: 100%; text-align: left; display: flex; align-items: center; gap: 4px;">
                  <span>📧 Email:</span> <span style="color: #fff; font-weight: 600; font-family: monospace;">${info.customerEmail}</span>
                </div>
              `;
            }

            licenseActiveDiv.innerHTML = `
              ${emailHtml}
              <div style="font-size: 11px; color: var(--text-muted); width: 100%; text-align: left; margin-bottom: 12px; display: flex; align-items: center; gap: 4px;">
                <span>🔑 Key:</span> <code style="font-family: monospace; color: #fff; background: rgba(0,0,0,0.2); padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.05);">${maskedKey}</code>
              </div>
              <button id="btn-deactivate-license" class="btn-deactivate" style="width: 100%; font-weight: 500; letter-spacing: 0.02em;">${getTranslation("btnDeactivate", "Deactivate License")}</button>
            `;

            const btnDeactivate = licenseActiveDiv.querySelector("#btn-deactivate-license");
            if (btnDeactivate) {
              btnDeactivate.addEventListener("click", async () => {
                const confirmDeactivate = confirm(getTranslation("errConfirmDeactivate", "Bạn có chắc chắn muốn hủy kích hoạt bản quyền trên thiết bị này?"));
                if (!confirmDeactivate) return;

                try {
                  showToast(getTranslation("errDeactivating", "Đang hủy kích hoạt thiết bị..."), "info");
                  const res = await FeedFlixLicense.deactivate(info.licenseKey, info.instanceId);
                  if (res.success) {
                    proUnlocked = false;
                    updateProFeaturesUI();
                    showToast(getTranslation("errDeactivationSuccess", "Đã hủy kích hoạt bản quyền."), "success");
                  } else {
                    showToast(`⚠️ ${res.error}`, "error");
                  }
                } catch (e) {
                  showToast(`⚠️ ${e.message}`, "error");
                }
              });
            }
          }
        });

        elActionsContainer.appendChild(licenseActiveDiv);
      }

    } else {
      // 2. Nếu là bản Free (Reset lại toàn bộ giao diện tiêu đề/nhãn về mặc định)
      elProTag.textContent = "PRO";
      elProTag.style.background = "";
      elProTag.style.boxShadow = "";
      elHeaderTitle.textContent = getTranslation("proFiltersTitle", "Aesthetic Pro Filters");

      elGates.forEach(el => {
        el.disabled = true;
        // Bắt sự kiện click ở capture phase để ngăn toggle và gợi ý nâng cấp
        el.parentNode.parentNode.addEventListener("click", handleProGateClick, true);
      });

      // Tạo nút nâng cấp và khung nhập License Key
      if (elActionsContainer) {
        elActionsContainer.innerHTML = ""; // Clear existing

        // Tạo Paywall Card "Lifetime / Monthly Pro Selector"
        const paywallCard = document.createElement("div");
        paywallCard.className = "pro-paywall-card";
        paywallCard.innerHTML = `
          <h3 class="paywall-title" style="margin-bottom: 12px; font-size: 14px; text-transform: uppercase; color: var(--text-muted);">${getTranslation("proUpgradeTitle", "Unlock FeedFlix Pro")}</h3>
          
          <!-- Segmented Plan Options -->
          <div class="plan-options-container" style="display: flex; gap: 8px; margin-bottom: 16px; width: 100%;">
            <!-- Gói hàng tháng (Monthly) -->
            <div class="plan-option-card" id="plan-monthly" data-plan="monthly" style="flex: 1; padding: 12px; border-radius: var(--radius-md); border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.02); cursor: pointer; text-align: left; transition: all var(--transition-fast);">
              <div class="plan-option-badge" style="font-size: 8px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.05em;">${getTranslation("planMonthlyBadge", "Monthly")}</div>
              <div class="plan-option-price" style="font-size: 18px; font-weight: 700; color: #fff;">$4.99<span style="font-size: 10px; font-weight: 400; color: var(--text-muted);">/mo</span></div>
              <div class="plan-option-desc" style="font-size: 9px; color: var(--text-muted); margin-top: 4px; line-height: 1.3;">${getTranslation("planMonthlyDesc", "Auto-renews, cancel anytime")}</div>
            </div>
            
            <!-- Gói trọn đời (Lifetime - Selected) -->
            <div class="plan-option-card active" id="plan-lifetime" data-plan="lifetime" style="flex: 1; padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--accent-purple); background: rgba(139, 92, 246, 0.08); cursor: pointer; text-align: left; transition: all var(--transition-fast); position: relative;">
              <div class="plan-option-hot-tag" style="position: absolute; top: -8px; right: 8px; background: linear-gradient(135deg, var(--accent-pink), #a855f7); color: #fff; font-size: 7px; font-weight: 800; padding: 1px 6px; border-radius: 10px; letter-spacing: 0.05em;">${getTranslation("planHotTag", "BEST VALUE")}</div>
              <div class="plan-option-badge" style="font-size: 8px; font-weight: 700; color: var(--accent-purple-hover); text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.05em;">${getTranslation("planLifetimeBadge", "Lifetime")}</div>
              <div class="plan-option-price" style="font-size: 18px; font-weight: 700; color: #fff;">$19.99<span style="font-size: 9px; text-decoration: line-through; color: var(--text-muted); font-weight: 400; margin-left: 4px;">$39.00</span></div>
              <div class="plan-option-desc" style="font-size: 9px; color: var(--text-muted); margin-top: 4px; line-height: 1.3;">${getTranslation("planLifetimeDesc", "One-time payment, own forever")}</div>
            </div>
          </div>

          <ul class="paywall-features-list" style="margin-bottom: 16px;">
            <li>✔️ ${getTranslation("proFeature1", "Upload Carousel đa ảnh để đổi nhanh & so sánh")}</li>
            <li>✔️ ${getTranslation("proFeature2", "Preset Manager không giới hạn + Tải ảnh gốc 1-click")}</li>
            <li>✔️ ${getTranslation("proFeature3", "Bộ lọc visual Pro (Làm mờ, Trắng đen, Giả lập Mobile)")}</li>
            <li>✔️ ${getTranslation("proFeature4", "Lưới so sánh ngách & Trợ lý Vision AI CTR (Sắp ra mắt)")}</li>
          </ul>

          <button id="btn-upgrade-pro" class="btn-upgrade-glow">
            💎 <span id="upgrade-btn-text">${getTranslation("upgradeBtnLifetime", "Get Lifetime Pro Access")}</span>
          </button>
        `;

        const planMonthly = paywallCard.querySelector("#plan-monthly");
        const planLifetime = paywallCard.querySelector("#plan-lifetime");
        const btnUpgrade = paywallCard.querySelector("#btn-upgrade-pro");
        const btnUpgradeText = paywallCard.querySelector("#upgrade-btn-text");
        let selectedPlan = "lifetime"; // Default selected

        if (planMonthly && planLifetime) {
          planMonthly.addEventListener("click", () => {
            planLifetime.classList.remove("active");
            planLifetime.style.border = "1px solid rgba(255,255,255,0.08)";
            planLifetime.style.background = "rgba(255,255,255,0.02)";

            planMonthly.classList.add("active");
            planMonthly.style.border = "1px solid var(--accent-purple)";
            planMonthly.style.background = "rgba(139, 92, 246, 0.08)";

            selectedPlan = "monthly";
            btnUpgradeText.textContent = getTranslation("upgradeBtnMonthly", "Upgrade to Pro Monthly");
          });

          planLifetime.addEventListener("click", () => {
            planMonthly.classList.remove("active");
            planMonthly.style.border = "1px solid rgba(255,255,255,0.08)";
            planMonthly.style.background = "rgba(255,255,255,0.02)";

            planLifetime.classList.add("active");
            planLifetime.style.border = "1px solid var(--accent-purple)";
            planLifetime.style.background = "rgba(139, 92, 246, 0.08)";

            selectedPlan = "lifetime";
            btnUpgradeText.textContent = getTranslation("upgradeBtnLifetime", "Get Lifetime Pro Access");
          });
        }

        if (btnUpgrade) {
          btnUpgrade.addEventListener("click", () => {
            let checkoutUrl;
            if (selectedPlan === "monthly") {
              checkoutUrl = window.LEMONSQUEEZY_MONTHLY_URL && !window.LEMONSQUEEZY_MONTHLY_URL.includes("placeholder")
                ? window.LEMONSQUEEZY_MONTHLY_URL
                : (window.LEMONSQUEEZY_LIFETIME_URL || "https://coslientlab.lemonsqueezy.com/checkout/buy/9b4d7a62-1ef5-4a76-b758-404b2f76a27f");
            } else {
              checkoutUrl = window.LEMONSQUEEZY_LIFETIME_URL || "https://coslientlab.lemonsqueezy.com/checkout/buy/9b4d7a62-1ef5-4a76-b758-404b2f76a27f";
            }
            chrome.tabs.create({ url: checkoutUrl });
          });
        }

        // Form nhập kích hoạt License Key
        const licenseForm = document.createElement("div");
        licenseForm.className = "license-form-container";
        licenseForm.innerHTML = `
          <div class="license-input-wrapper">
            <input type="text" id="input-license-key" placeholder="${getTranslation("licensePlaceholder", "Nhập License Key...")}" autocomplete="off" spellcheck="false" />
            <button id="btn-activate-license" class="btn-activate">${getTranslation("btnActivate", "Kích hoạt")}</button>
          </div>
          <div class="license-hint-text">${getTranslation("licenseHint", "💡 License Key sẽ gửi về Email của bạn sau khi mua hàng.")}</div>
        `;

        const btnActivate = licenseForm.querySelector("#btn-activate-license");
        const inputLicense = licenseForm.querySelector("#input-license-key");

        if (btnActivate && inputLicense) {
          btnActivate.addEventListener("click", async () => {
            const key = inputLicense.value.trim();
            if (!key) {
              showToast(getTranslation("errLicenseEmpty", "Vui lòng nhập License Key!"), "error");
              return;
            }

            try {
              showToast(getTranslation("errActivating", "Đang kích hoạt mã bản quyền..."), "info");
              btnActivate.disabled = true;
              btnActivate.textContent = "...";
              
              const res = await FeedFlixLicense.activate(key);
              if (res.success) {
                proUnlocked = true;
                updateProFeaturesUI();
                showToast(getTranslation("errActivationSuccess", "🎉 Kích hoạt thành công FeedFlix Pro!"), "success");
              } else {
                showToast(`⚠️ ${res.error || getTranslation("errLicenseInvalid", "Mã bản quyền không hợp lệ!")}`, "error");
              }
            } catch (e) {
              showToast(`⚠️ ${e.message}`, "error");
            } finally {
              btnActivate.disabled = false;
              btnActivate.textContent = getTranslation("btnActivate", "Kích hoạt");
            }
          });
        }

        elActionsContainer.appendChild(paywallCard);
        elActionsContainer.appendChild(licenseForm);
      }
    }
  }

  function handleProGateClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const upgradeMsg = getTranslation("errUpgradeFilters", "Nâng cấp Pro để mở khóa các bộ lọc thẩm mỹ cao cấp!");
    showToast(`🔒 ${upgradeMsg}`, "error");
  }

  // --- CÁC HÀM TRỢ GIÚP (HELPERS) ---

  async function initPanelState() {
    // 1. Thực hiện migration cho presets cũ trước tiên!
    await migratePresetsToIDB();
    
    // 2. Chạy bộ dọn dẹp rác (Garbage Collector) IndexedDB để xóa các ảnh mồ côi
    await runGarbageCollector();

    const thumbnails = await FeedFlixStorage.getSession("mockup_thumbnails", []);
    const thumbnailIndex = await FeedFlixStorage.getSession("mockup_thumbnail_index", 0);
    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");

    if (thumbnails.length > 0) {
      await updateCarouselUI(thumbnails, thumbnailIndex);
    } else if (thumbnail) {
      await updateCarouselUI([thumbnail], 0);
    }

    const title = await FeedFlixStorage.getSession("mockup_title", "");
    elInputTitle.value = title;
    elCharCounter.textContent = `${title.length}/100`;

    elInputChannelName.value = await FeedFlixStorage.getSession("mockup_channel_name", "");

    const avatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
    if (avatarId) {
      const avatarData = await FeedFlixImageStore.get(avatarId);
      if (avatarData && avatarData.url) {
        elAvatarPreview.src = avatarData.url;
        elAvatarPreviewContainer.classList.remove("hidden");
      } else {
        elAvatarPreview.src = "";
        elAvatarPreviewContainer.classList.add("hidden");
        await FeedFlixStorage.setSession("mockup_channel_avatar", null);
      }
    }

    elInputDescription.value = await FeedFlixStorage.getSession("mockup_description", "");

    // Đọc Pro Status offline cache trước
    proUnlocked = await FeedFlixStorage.getLocal("pro_unlocked", false);
    
    // Đồng bộ các bộ lọc Pro từ storage lên UI Side Panel
    elFilterBlur.checked = await FeedFlixStorage.getLocal("filter_blur", false);
    elFilterGrayscale.checked = await FeedFlixStorage.getLocal("filter_grayscale", false);
    elFilterMobile.checked = await FeedFlixStorage.getLocal("filter_mobile", false);

    updateProFeaturesUI();

    // Sync Pro Status trực tuyến thông qua License Manager
    if (typeof FeedFlixLicense !== "undefined") {
      await syncLicenseStatus();
    }
    
    proUnlocked = true; // QUAY VIDEO DEMO: GHI ĐÈ BẮT BUỘC PRO
    updateProFeaturesUI();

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

  function compressImageToBlob(input, maxWidth, maxHeight, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      let srcUrl = '';
      if (input instanceof Blob || input instanceof File) {
        srcUrl = URL.createObjectURL(input);
        img.src = srcUrl;
      } else {
        img.src = input;
      }

      img.onload = () => {
        if (srcUrl) URL.revokeObjectURL(srcUrl);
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

        let format = "image/jpeg";
        if (input instanceof Blob || input instanceof File) {
          if (input.type === "image/png" || input.type === "image/webp") {
            format = input.type;
          }
        } else if (typeof input === "string" && input.startsWith("data:image/")) {
          const match = input.match(/data:(image\/[a-zA-Z0-9+.-]+);/);
          if (match && (match[1] === "image/png" || match[1] === "image/webp")) {
            format = match[1];
          }
        }

        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Compression canvas.toBlob failed"));
          }
        }, format, quality);
      };

      img.onerror = (e) => {
        if (srcUrl) URL.revokeObjectURL(srcUrl);
        if (input instanceof Blob) {
          resolve(input);
        } else if (typeof input === "string" && input.startsWith("data:")) {
          try {
            resolve(FeedFlixImageStore.base64ToBlob(input));
          } catch (err) {
            reject(e);
          }
        } else {
          reject(e);
        }
      };
    });
  }

  // --- PRESET CRUD IMPLEMENTATION ---

  async function renderPresets() {
    const presets = await FeedFlixStorage.getLocal("presets", []);
    elPresetsList.innerHTML = "";
    
    if (presets.length === 0) {
      const emptyText = getTranslation("noPresets", "No presets saved.");
      elPresetsList.innerHTML = `<p class="preset-empty-text">${emptyText}</p>`;
      return;
    }

    presets.forEach(preset => {
      const elItem = document.createElement("div");
      elItem.className = "preset-item";

      const titleApply = getTranslation("titleApplyPreset", "Apply Preset");
      const titleDownload = getTranslation("titleDownloadPreset", "Tải ảnh gốc");
      const titleDelete = getTranslation("titleDeletePreset", "Delete");
      
      const textApply = getTranslation("presetApplyBtnText", "Apply");
      const textDownload = getTranslation("presetDownloadBtnText", "Download");

      elItem.innerHTML = `
        <div class="preset-info">
          <span class="preset-name">${preset.name}</span>
          <span class="preset-meta-title">${preset.title ? preset.title.substring(0, 30) + '...' : ''}</span>
        </div>
        <div class="preset-actions">
          <button class="btn-preset-use" title="${titleApply}">⚡ ${textApply}</button>
          <button class="btn-preset-download" title="${titleDownload}">📥 ${textDownload}</button>
          <button class="btn-preset-delete" title="${titleDelete}">✕</button>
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

        // Kế thừa thumbnail của preset bằng cách nhân bản để có thể sửa đổi độc lập
        let activeThumbnailId = null;
        if (preset.thumbnailId) {
          const thumbData = await FeedFlixImageStore.get(preset.thumbnailId);
          if (thumbData) {
            // Nhân bản làm mockup active mới
            activeThumbnailId = await FeedFlixImageStore.save(thumbData.blob, thumbData.mime);
            
            elPreviewImg.src = thumbData.url;
            elPreviewContainer.classList.remove("hidden");
            elUploadPrompt.classList.add("hidden");
            elCarouselControls.classList.add("hidden"); // Ẩn carousel controls cũ khi load preset
            
            await FeedFlixStorage.setSession("mockup_thumbnails", [activeThumbnailId]);
            await FeedFlixStorage.setSession("mockup_thumbnail_index", 0);
            await FeedFlixStorage.setSession("mockup_thumbnail", activeThumbnailId);
          }
        }

        // Tương tự cho avatar
        let activeAvatarId = null;
        if (preset.channelAvatarId) {
          const avatarData = await FeedFlixImageStore.get(preset.channelAvatarId);
          if (avatarData) {
            // Nhân bản làm mockup avatar active mới
            activeAvatarId = await FeedFlixImageStore.save(avatarData.blob, avatarData.mime);
            elAvatarPreview.src = avatarData.url;
            elAvatarPreviewContainer.classList.remove("hidden");
            await FeedFlixStorage.setSession("mockup_channel_avatar", activeAvatarId);
          }
        } else {
          elAvatarPreview.src = "";
          elAvatarPreviewContainer.classList.add("hidden");
          await FeedFlixStorage.setSession("mockup_channel_avatar", null);
        }

        const loadMsg = getTranslation("presetLoaded", `Loaded Preset [${preset.name}]!`);
        showToast(loadMsg, "success");

        // Gọi ngay SWAP_THUMBNAIL đến Content Script để chèn tức thì!
        const targetIndex = await FeedFlixStorage.getSession("mockup_target_index", 0);
        if (activeThumbnailId) {
          try {
            const thumbData = await FeedFlixImageStore.get(activeThumbnailId);
            const thumbBase64 = await FeedFlixImageStore.blobToBase64(thumbData.blob);

            let avatarBase64 = null;
            if (activeAvatarId) {
              const avatarData = await FeedFlixImageStore.get(activeAvatarId);
              avatarBase64 = await FeedFlixImageStore.blobToBase64(avatarData.blob);
            }

            await chrome.runtime.sendMessage({
              action: "SWAP_THUMBNAIL",
              payload: {
                thumbnail: thumbBase64,
                title: preset.title,
                channelName: preset.channelName,
                channelAvatar: avatarBase64,
                description: preset.description,
                targetIndex
              }
            });
            await FeedFlixStorage.setSession("mockup_swapped_flag", true);
          } catch (err) {
            console.warn("FeedFlix: Auto-inject on preset apply failed:", err);
          }
        }
      };

      elItem.querySelector(".preset-name").addEventListener("click", loadAndApplyPreset);
      elItem.querySelector(".btn-preset-use").addEventListener("click", loadAndApplyPreset);

      elItem.querySelector(".btn-preset-download").addEventListener("click", async (e) => {
        e.stopPropagation();
        if (preset.thumbnailId) {
          showToast(getTranslation("errPreparingDownload", 'Đang chuẩn bị tải ảnh cho [{{NAME}}]...').replace("{{NAME}}", preset.name), "info");
          const safeName = preset.name.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'preset_image';
          await FeedFlixImageStore.download(preset.thumbnailId, safeName);
        } else {
          showToast(getTranslation("errDownloadNoThumb", "Không tìm thấy ảnh thumbnail trong Preset này!"), "error");
        }
      });

      elItem.querySelector(".btn-preset-delete").addEventListener("click", async (e) => {
        e.stopPropagation();
        const confirmDelete = confirm(getTranslation("errConfirmDeletePreset", 'Bạn có chắc chắn muốn xóa Preset [{{NAME}}] không?').replace("{{NAME}}", preset.name));
        if (!confirmDelete) return;

        let currentPresets = await FeedFlixStorage.getLocal("presets", []);
        currentPresets = currentPresets.filter(p => p.id !== preset.id);
        await FeedFlixStorage.setLocal("presets", currentPresets);
        
        // Giải phóng ảnh trong IndexedDB của preset bị xóa
        if (preset.thumbnailId) {
          await FeedFlixImageStore.delete(preset.thumbnailId);
        }
        if (preset.channelAvatarId) {
          await FeedFlixImageStore.delete(preset.channelAvatarId);
        }

        showToast(getTranslation("errPresetDeleted", 'Deleted Preset [{{NAME}}]').replace("{{NAME}}", preset.name), "info");
        await renderPresets();
      });

      elPresetsList.appendChild(elItem);
    });
  }

  elBtnSavePreset.addEventListener("click", async () => {
    const name = elInputPresetName.value.trim();
    if (!name) {
      showToast(getTranslation("errEnterPresetName", "Vui lòng nhập tên cho Preset!"), "error");
      return;
    }

    const presets = await FeedFlixStorage.getLocal("presets", []);
    
    // Giới hạn bản Free (Tối đa 1 preset)
    if (!proUnlocked && presets.length >= 1) {
      showToast(getTranslation("errFreeLimitPresets", "🔒 Gói Free giới hạn lưu tối đa 1 Preset. Vui lòng nâng cấp Pro!"), "error");
      return;
    }

    const activeThumbnailId = await FeedFlixStorage.getSession("mockup_thumbnail");
    const activeAvatarId = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const description = await FeedFlixStorage.getSession("mockup_description", "");

    if (!activeThumbnailId) {
      showToast(getTranslation("errUploadThumbnailFirst", "Vui lòng tải lên ảnh Thumbnail nháp trước!"), "error");
      return;
    }

    try {
      showToast(getTranslation("errSavingPreset", "Đang lưu Preset..."), "info");

      // Nhân bản thumbnail blob để lưu riêng cho Preset tránh bị xóa khi xóa preview active
      const thumbData = await FeedFlixImageStore.get(activeThumbnailId);
      if (!thumbData) {
        showToast(getTranslation("errPresetNoOriginal", "Không tìm thấy ảnh thumbnail gốc!"), "error");
        return;
      }
      const presetThumbnailId = await FeedFlixImageStore.save(thumbData.blob, thumbData.mime);

      // Nhân bản avatar blob nếu có
      let presetAvatarId = null;
      if (activeAvatarId) {
        const avatarData = await FeedFlixImageStore.get(activeAvatarId);
        if (avatarData) {
          presetAvatarId = await FeedFlixImageStore.save(avatarData.blob, avatarData.mime);
        }
      }

      const newPreset = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        name,
        title,
        thumbnailId: presetThumbnailId,
        channelAvatarId: presetAvatarId,
        channelName,
        description,
        createdAt: Date.now()
      };

      presets.push(newPreset);
      await FeedFlixStorage.setLocal("presets", presets);
      elInputPresetName.value = "";
      showToast(getTranslation("errPresetSavedSuccess", 'Đã lưu Preset [{{NAME}}] thành công!').replace("{{NAME}}", name), "success");
      await renderPresets();
    } catch (err) {
      console.error(err);
      showToast(getTranslation("errPresetSaveError", "Lỗi khi lưu Preset!"), "error");
    }
  });

  /**
   * Tự động nâng cấp các presets cũ đang nhúng base64 sang IndexedDB blobs
   */
  async function migratePresetsToIDB() {
    const isMigrated = await FeedFlixStorage.getLocal("idb_migrated", false);
    if (isMigrated) return;

    try {
      const presets = await FeedFlixStorage.getLocal("presets", []);
      let needsSave = false;

      for (let preset of presets) {
        // Nếu preset chứa .thumbnail dạng base64 string cũ
        if (preset.thumbnail && !preset.thumbnailId) {
          try {
            const blob = FeedFlixImageStore.base64ToBlob(preset.thumbnail);
            if (blob) {
              const thumbnailId = await FeedFlixImageStore.save(blob, blob.type);
              preset.thumbnailId = thumbnailId;
              delete preset.thumbnail; // xóa base64 cũ để giải phóng dung lượng chrome.storage.local
              needsSave = true;
            }
          } catch (err) {
            console.error("Migration error for preset thumbnail:", preset.name, err);
          }
        }

        // Tương tự cho channel avatar cũ
        if (preset.channelAvatar && !preset.channelAvatarId) {
          try {
            const blob = FeedFlixImageStore.base64ToBlob(preset.channelAvatar);
            if (blob) {
              const avatarId = await FeedFlixImageStore.save(blob, blob.type);
              preset.channelAvatarId = avatarId;
              delete preset.channelAvatar; // xóa base64 cũ
              needsSave = true;
            }
          } catch (err) {
            console.error("Migration error for preset avatar:", preset.name, err);
          }
        }
      }

      if (needsSave) {
        await FeedFlixStorage.setLocal("presets", presets);
        console.log("FeedFlix: Đã nâng cấp thành công hệ thống presets từ base64 sang IndexedDB!");
      }
      
      await FeedFlixStorage.setLocal("idb_migrated", true);
    } catch (err) {
      console.error("FeedFlix: Preset migration failed:", err);
    }
  }

  /**
   * Bộ dọn dẹp rác (Garbage Collector) cho IndexedDB
   * Tìm và xóa tất cả các Blobs ảnh không còn được liên kết với bất kỳ Preset nào
   * và không thuộc về phiên làm việc hiện tại (sessionStorage).
   */
  async function runGarbageCollector() {
    try {
      // 1. Lấy toàn bộ imageIds hiện có trong IndexedDB
      const allImageIds = await FeedFlixImageStore.getAllKeys();
      if (!allImageIds || allImageIds.length === 0) return;

      // 2. Lấy toàn bộ imageIds đang được sử dụng bởi các Presets (được lưu trong chrome.storage.local)
      const presets = await FeedFlixStorage.getLocal("presets", []);
      const referencedInPresets = new Set();
      presets.forEach(preset => {
        if (preset.thumbnailId) referencedInPresets.add(preset.thumbnailId);
        if (preset.channelAvatarId) referencedInPresets.add(preset.channelAvatarId);
      });

      // 3. Lấy toàn bộ imageIds đang hoạt động trong session hiện tại (sessionStorage)
      const referencedInSession = new Set();
      
      const activeThumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
      if (activeThumbnail) referencedInSession.add(activeThumbnail);
      
      const carouselThumbnails = await FeedFlixStorage.getSession("mockup_thumbnails", []);
      if (Array.isArray(carouselThumbnails)) {
        carouselThumbnails.forEach(id => {
          if (id) referencedInSession.add(id);
        });
      }
      
      const activeAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
      if (activeAvatar) referencedInSession.add(activeAvatar);

      // 4. Tìm các imageId "mồ côi" (orphaned)
      let deletedCount = 0;
      for (const id of allImageIds) {
        if (id && !referencedInPresets.has(id) && !referencedInSession.has(id)) {
          await FeedFlixImageStore.delete(id);
          deletedCount++;
        }
      }

      if (deletedCount > 0) {
        console.log(`[FeedFlix GC] Successfully garbage collected ${deletedCount} orphaned images from IndexedDB.`);
      }
    } catch (err) {
      console.warn("[FeedFlix GC] Run garbage collection warning:", err);
    }
  }

  // --- LOGIC 11: SUPPORT & FEEDBACK EMAIL SENDER ---
  const elBtnSupportEmail = document.getElementById("btn-support-email");
  if (elBtnSupportEmail) {
    elBtnSupportEmail.addEventListener("click", async () => {
      let activeEmail = "None";
      let maskedKey = "None";
      const isPro = proUnlocked ? "PRO (Active)" : "FREE (Basic)";
      
      if (typeof FeedFlixLicense !== "undefined") {
        try {
          const info = await FeedFlixLicense.getInfo();
          if (info) {
            activeEmail = info.customerEmail || "None";
            maskedKey = info.licenseKey ? info.licenseKey.substring(0, 8) + "-XXXX-XXXX-XXXX" : "None";
          }
        } catch (err) {
          console.warn("Support diagnostics error reading license:", err);
        }
      }
      
      const currentVer = "v1.0.0";
      const emailTo = "hkien.trading@gmail.com";
      const subject = encodeURIComponent("[FeedFlix Support] Request / Bug Report");
      
      const body = encodeURIComponent(
        `Hi FeedFlix Support,\n\n[Vui lòng nhập nội dung hỗ trợ hoặc ý kiến đóng góp của bạn tại đây... / Please enter your support message or feedback here...]\n\n` +
        `----------------------------------------\n` +
        `🔧 SYSTEM DIAGNOSTICS (Helpful for developer):\n` +
        `- Extension Version: ${currentVer}\n` +
        `- Subscription Tier: ${isPro}\n` +
        `- Registered Email: ${activeEmail}\n` +
        `- Masked License: ${maskedKey}\n` +
        `- Browser UserAgent: ${navigator.userAgent}\n` +
        `----------------------------------------`
      );
      
      chrome.tabs.create({ url: `mailto:${emailTo}?subject=${subject}&body=${body}` });
    });
  }
});
