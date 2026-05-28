/**
 * FeedFlix — sidepanel/sidepanel.js
 * Logic điều khiển giao diện Side Panel: Upload, lưu trữ, gửi message, hiển thị Toast.
 */

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Tự động dịch giao diện Side Panel bằng i18n
  if (typeof FeedFlixI18n !== "undefined") {
    FeedFlixI18n.translateDOM();
  }

  // Khai báo các elements
  const elUploadZone = document.getElementById("upload-zone");
  const elFileThumbnail = document.getElementById("file-thumbnail");
  const elUploadPrompt = document.getElementById("upload-prompt");
  const elPreviewContainer = document.getElementById("upload-preview-container");
  const elPreviewImg = document.getElementById("upload-preview");
  const elBtnDeletePreview = document.getElementById("btn-delete-preview");

  const elInputTitle = document.getElementById("input-title");
  const elCharCounter = document.getElementById("char-counter");
  const elInputChannelName = document.getElementById("input-channel-name");
  const elBtnAvatarUpload = document.getElementById("btn-avatar-upload");
  const elBtnAvatarDefault = document.getElementById("btn-avatar-default");
  const elFileAvatar = document.getElementById("file-avatar");
  const elAvatarPreviewContainer = document.getElementById("avatar-preview-container");
  const elAvatarPreview = document.getElementById("avatar-preview");

  const elInputViews = document.getElementById("input-views");
  const elInputTime = document.getElementById("input-time");

  const elBtnSelectTarget = document.getElementById("btn-select-target");
  const elBtnInject = document.getElementById("btn-inject");
  const elBtnReset = document.getElementById("btn-reset");

  const elBtnLang = document.getElementById("btn-lang");
  
  // Pro filters & Presets elements
  const elProGates = document.querySelectorAll(".pro-gate");
  const elInputPresetName = document.getElementById("input-preset-name");
  const elBtnSavePreset = document.getElementById("btn-save-preset");
  const elPresetsList = document.getElementById("presets-list");

  let proUnlocked = false; // Mặc định là false cho Free Tier

  // 2. Khởi tạo trạng thái ban đầu từ Storage
  await initPanelState();

  // --- LOGIC 1: UPLOAD THUMBNAIL (Drag & Drop + File selector) ---
  elUploadZone.addEventListener("click", (e) => {
    // Tránh click trùng khi bấm nút xóa ảnh preview
    if (e.target !== elBtnDeletePreview) {
      elFileThumbnail.click();
    }
  });

  elFileThumbnail.addEventListener("change", (e) => {
    handleFileSelect(e.target.files[0]);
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
      handleFileSelect(e.dataTransfer.files[0]);
    }
  });

  elBtnDeletePreview.addEventListener("click", async (e) => {
    e.stopPropagation();
    elPreviewImg.src = "";
    elPreviewContainer.classList.add("hidden");
    elUploadPrompt.classList.remove("hidden");
    elFileThumbnail.value = "";
    await FeedFlixStorage.remove("mockup_thumbnail", "session");
  });

  async function handleFileSelect(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Vui lòng chỉ tải lên file hình ảnh!", "error");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast("Hình ảnh không được vượt quá 4MB!", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target.result;
      
      // Tối ưu hóa: Nén ảnh bằng Canvas ở client trước khi lưu trữ
      const optimizedBase64 = await compressImage(base64Data, 1280, 720, 0.85);

      elPreviewImg.src = optimizedBase64;
      elPreviewContainer.classList.remove("hidden");
      elUploadPrompt.classList.add("hidden");
      
      // Lưu vào session storage để tránh rò rỉ bộ nhớ local storage
      await FeedFlixStorage.setSession("mockup_thumbnail", optimizedBase64);
    };
    reader.readAsDataURL(file);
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

  elInputViews.addEventListener("input", async () => {
    await FeedFlixStorage.setSession("mockup_views", elInputViews.value);
  });

  elInputTime.addEventListener("input", async () => {
    await FeedFlixStorage.setSession("mockup_time", elInputTime.value);
  });

  // Upload avatar kênh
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
    const activeText = chrome.i18n.getMessage("selectBtnActive") || "Click video on YouTube page...";
    elBtnSelectTarget.querySelector("span:not(.btn-icon)").textContent = activeText;
    
    try {
      // Gửi message xuống content script qua background logic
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
    const originalText = chrome.i18n.getMessage("selectBtn") || "Select Video Target on Page";
    elBtnSelectTarget.querySelector("span:not(.btn-icon)").textContent = originalText;
  }

  // --- LOGIC 4: INJECT MOCKUP ---
  elBtnInject.addEventListener("click", async () => {
    // Đọc toàn bộ dữ liệu từ session storage
    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const channelAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const views = await FeedFlixStorage.getSession("mockup_views", "");
    const uploadTime = await FeedFlixStorage.getSession("mockup_time", "");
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
          views,
          uploadTime,
          targetIndex
        }
      });

      if (response && response.status === "success") {
        showToast(chrome.i18n.getMessage("swapSuccess") || "Mockup injected successfully!", "success");
      } else {
        handleRelayError(response ? response.message : "Unknow error");
      }
    } catch (err) {
      console.error(err);
      handleRelayError(err.message);
    }
  });

  // --- LOGIC 5: RESET FEED ---
  elBtnReset.addEventListener("click", async () => {
    try {
      const response = await chrome.runtime.sendMessage({ action: "RESET_FEED" });
      if (response && response.status === "success") {
        showToast(chrome.i18n.getMessage("resetSuccess") || "YouTube feed restored!", "success");
        // Xóa index đã chọn
        await FeedFlixStorage.setSession("mockup_target_index", 0);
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
    const elToast = document.createElement("div");
    elToast.className = `toast ${type}`;
    
    elToast.innerHTML = `
      <span>${message}</span>
      <button class="toast-close">✕</button>
    `;

    elToast.querySelector(".toast-close").addEventListener("click", () => {
      elToast.remove();
    });

    elContainer.appendChild(elToast);

    // Tự động gỡ bỏ sau 3.5 giây
    setTimeout(() => {
      if (elToast.parentNode) {
        elToast.style.animation = "toast-fade-out 0.3s forwards";
        elToast.addEventListener("animationend", () => elToast.remove());
      }
    }, 3500);
  }

  // --- LOGIC 7: DỊCH NGÔN NGỮ HƯỚNG DẪN CHROME ---
  elBtnLang.addEventListener("click", () => {
    const viMsg = "Giao diện FeedFlix tự động thay đổi theo ngôn ngữ hiển thị hệ thống của trình duyệt Chrome (English / Tiếng Việt).";
    const enMsg = "FeedFlix interface dynamically adapts to your Chrome browser display language (English / Tiếng Việt).";
    
    // Hiện thông báo song ngữ siêu thân thiện
    showToast(chrome.i18n.getUILanguage().startsWith("vi") ? viMsg : enMsg, "info");
  });

  // --- LOGIC 8: LẮNG NGHE CHỌN MỤC TIÊU TỪ TAB YOUTUBE ---
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "TARGET_SELECTED") {
      const { targetIndex, originalTitle, originalChannel } = message.payload;
      
      (async () => {
        // Lưu index đích vào storage session
        await FeedFlixStorage.setSession("mockup_target_index", targetIndex);
        
        // Smart Fill: Tự động điền metadata gốc nếu trường nhập trống để tăng trải nghiệm UX!
        if (!elInputTitle.value.trim() && originalTitle) {
          elInputTitle.value = originalTitle;
          elCharCounter.textContent = `${originalTitle.length}/100`;
          await FeedFlixStorage.setSession("mockup_title", originalTitle);
        }
        if (!elInputChannelName.value.trim() && originalChannel) {
          elInputChannelName.value = originalChannel;
          await FeedFlixStorage.setSession("mockup_channel_name", originalChannel);
        }

        resetSelectTargetButton();
        showToast(`Đã chọn video ở vị trí #${targetIndex + 1}! Sẵn sàng chèn mockup.`, "success");
        sendResponse({ status: "acknowledged" });
      })();
      return true; // async channel open
    }
  });

  // --- CÁC HÀM TRỢ GIÚP (HELPERS) ---

  /**
   * Khởi chạy nạp trạng thái lưu tạm khi Side Panel mở lại
   */
  async function initPanelState() {
    // Đọc ảnh thumbnail
    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
    if (thumbnail) {
      elPreviewImg.src = thumbnail;
      elPreviewContainer.classList.remove("hidden");
      elUploadPrompt.classList.add("hidden");
    }

    // Đọc tiêu đề
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    elInputTitle.value = title;
    elCharCounter.textContent = `${title.length}/100`;

    // Đọc tên kênh
    elInputChannelName.value = await FeedFlixStorage.getSession("mockup_channel_name", "");

    // Đọc avatar
    const avatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    if (avatar) {
      elAvatarPreview.src = avatar;
      elAvatarPreviewContainer.classList.remove("hidden");
    }

    // Đọc views & time
    elInputViews.value = await FeedFlixStorage.getSession("mockup_views", "");
    elInputTime.value = await FeedFlixStorage.getSession("mockup_time", "");

    // Kiểm tra trạng thái Pro
    proUnlocked = await FeedFlixStorage.getLocal("pro_unlocked", false);
    updateProFeaturesGating();
    
    // Nạp danh sách Presets
    await renderPresets();
  }

  /**
   * Xử lý lỗi truyền dẫn tin nhắn
   */
  function handleRelayError(msg) {
    if (msg === "activeTabIsNotYouTube" || msg.includes("Could not establish connection")) {
      const localizedError = chrome.i18n.getMessage("activeTabIsNotYouTube") || "Please open a live YouTube tab first!";
      showToast(localizedError, "error");
    } else {
      showToast(`Lỗi: ${msg}`, "error");
    }
  }

  /**
   * Nén ảnh bằng Canvas API ở phía client
   */
  function compressImage(base64Str, maxWidth, maxHeight, quality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // Tính toán tỷ lệ scale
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

        // Trả về data url nén dạng JPEG
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(base64Str); // Fallback nếu lỗi load ảnh
    });
  }

  // --- CÁC TÍNH NĂNG PRO PHỤ THUỘC TRẠNG THÁI PRO (PHASE 2 & 3) ---

  function updateProFeaturesGating() {
    elProGates.forEach(checkbox => {
      if (!proUnlocked) {
        checkbox.disabled = true;
        // Bắt click để hiện toast gụi ý Pro
        checkbox.parentNode.addEventListener("click", handleProGateClick, true);
      } else {
        checkbox.disabled = false;
        checkbox.parentNode.removeEventListener("click", handleProGateClick, true);
      }
    });
  }

  function handleProGateClick(e) {
    if (!proUnlocked) {
      e.preventDefault();
      e.stopPropagation();
      const upgradeMsg = chrome.i18n.getMessage("upgradeBtn") || "Nâng cấp Pro ($4.99/mo) để mở khóa các bộ lọc thẩm mỹ cao cấp!";
      showToast(`🔒 ${upgradeMsg}`, "error");
    }
  }

  async function renderPresets() {
    const presets = await FeedFlixStorage.getLocal("presets", []);
    elPresetsList.innerHTML = "";
    
    if (presets.length === 0) {
      elPresetsList.innerHTML = `<p class="char-counter" style="text-align:center; padding:10px;">Chưa có Preset nào.</p>`;
      return;
    }

    presets.forEach(preset => {
      const elItem = document.createElement("div");
      elItem.className = "preset-item";
      elItem.innerHTML = `
        <span class="preset-name">${preset.name}</span>
        <button class="btn-preset-delete" title="Xóa">✕</button>
      `;

      // Nạp Preset khi click
      elItem.querySelector(".preset-name").addEventListener("click", async () => {
        elInputTitle.value = preset.title;
        elCharCounter.textContent = `${preset.title.length}/100`;
        elInputChannelName.value = preset.channelName;
        elInputViews.value = preset.views;
        elInputTime.value = preset.uploadTime;

        // Lưu session
        await FeedFlixStorage.setSession("mockup_title", preset.title);
        await FeedFlixStorage.setSession("mockup_channel_name", preset.channelName);
        await FeedFlixStorage.setSession("mockup_views", preset.views);
        await FeedFlixStorage.setSession("mockup_time", preset.uploadTime);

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

        showToast(`Đã nạp Preset [${preset.name}]!`, "success");
      });

      // Xóa Preset khi click
      elItem.querySelector(".btn-preset-delete").addEventListener("click", async (e) => {
        e.stopPropagation();
        let currentPresets = await FeedFlixStorage.getLocal("presets", []);
        currentPresets = currentPresets.filter(p => p.id !== preset.id);
        await FeedFlixStorage.setLocal("presets", currentPresets);
        showToast(`Đã xóa Preset [${preset.name}]`, "info");
        await renderPresets();
      });

      elPresetsList.appendChild(elItem);
    });
  }

  // Lưu preset
  elBtnSavePreset.addEventListener("click", async () => {
    const name = elInputPresetName.value.trim();
    if (!name) {
      showToast("Vui lòng nhập tên cho Preset!", "error");
      return;
    }

    const presets = await FeedFlixStorage.getLocal("presets", []);
    
    // Kiểm tra giới hạn bản Free (Tối đa 3 presets)
    if (!proUnlocked && presets.length >= 3) {
      showToast("🔒 Bản Free giới hạn lưu tối đa 3 Presets. Vui lòng nâng cấp Pro!", "error");
      return;
    }

    const thumbnail = await FeedFlixStorage.getSession("mockup_thumbnail");
    const title = await FeedFlixStorage.getSession("mockup_title", "");
    const channelName = await FeedFlixStorage.getSession("mockup_channel_name", "");
    const channelAvatar = await FeedFlixStorage.getSession("mockup_channel_avatar");
    const views = await FeedFlixStorage.getSession("mockup_views", "");
    const uploadTime = await FeedFlixStorage.getSession("mockup_time", "");

    const newPreset = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name,
      title,
      thumbnail,
      channelName,
      channelAvatar,
      views,
      uploadTime,
      createdAt: Date.now()
    };

    presets.push(newPreset);
    await FeedFlixStorage.setLocal("presets", presets);
    elInputPresetName.value = "";
    showToast(`Đã lưu Preset [${name}] thành công!`, "success");
    await renderPresets();
  });
});
