/**
 * FeedFlix — content/swap-engine.js
 * Nhân can thiệp DOM tối ưu: Shadow DOM overlay builder, MutationObserver, click-to-select.
 * Giải quyết triệt để lỗi Polymer và đè CSS bằng kiến trúc đa bố cục (Responsive Layout Engines).
 */

const FeedFlixEngine = {
  activeMockup: null, // Lưu mockup hiện tại đang hoạt động để MutationObserver tái sử dụng
  observer: null,
  isSelectMode: false,
  hoveredCard: null,

  /**
   * Xác định loại trang YouTube hiện tại và trả về selectors tương ứng
   */
  getSelectors() {
    const url = window.location.href;
    const selectors = window.YOUTUBE_SELECTORS || {};
    
    if (url.includes("/results")) {
      return selectors.search;
    } else if (url.includes("/watch")) {
      return selectors.sidebar;
    } else {
      return selectors.home;
    }
  },

  /**
   * Tìm tất cả các thẻ video cards đang hiển thị trên viewport
   */
  findVideoCards() {
    const sel = this.getSelectors();
    let cards = document.querySelectorAll(sel.card);
    
    // Fallback nếu không tìm thấy card theo selector chuẩn
    if (cards.length === 0 && window.YOUTUBE_SELECTORS.fallback) {
      cards = document.querySelectorAll(window.YOUTUBE_SELECTORS.fallback.card);
    }
    
    return Array.from(cards).filter(card => {
      return card.offsetHeight > 50 && card.offsetWidth > 50;
    });
  },

  /**
   * Tìm thẻ thumbnail của video card cụ thể
   */
  findThumbnailElement(card) {
    const sel = this.getSelectors();
    let thumb = card.querySelector(sel.thumbnailContainer);
    
    if (!thumb && window.YOUTUBE_SELECTORS.fallback) {
      thumb = card.querySelector(window.YOUTUBE_SELECTORS.fallback.thumbnailImg);
      if (thumb) thumb = thumb.closest("a");
    }
    
    return thumb;
  },

  /**
   * Thay thế (Swap) video card ở index cụ thể bằng mockup Shadow DOM
   */
  injectShadowOverlay(cardElement, mockupData, targetIndex) {
    if (!cardElement) return false;

    // Tìm container hiển thị cập dưới (#dismissible hoặc ytd-rich-grid-media)
    const displayContainer = cardElement.querySelector("ytd-rich-grid-media, #dismissible, ytd-video-renderer > div, ytd-compact-video-renderer > div") || cardElement;

    // 1. Dọn dẹp mockup cũ trên container này nếu có sẵn
    this.removeMockupFromContainer(displayContainer);

    // 2. Tạo Shadow Host
    const host = document.createElement("div");
    host.className = "feedflix-mockup-host";
    host.setAttribute("data-target-index", targetIndex);

    // 3. Mở Shadow Root
    const shadowRoot = host.attachShadow({ mode: "open" });

    // 4. Lấy thông tin avatar kênh mặc định từ video gốc nếu mockupData không có avatar riêng
    let channelAvatar = mockupData.channelAvatar;
    if (!channelAvatar) {
      const sel = this.getSelectors();
      const originalAvatarImg = cardElement.querySelector(sel.channelAvatar) || 
                                cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelAvatar);
      if (originalAvatarImg) {
        channelAvatar = originalAvatarImg.src;
      }
    }

    // 5. Xác định Layout Class tương ứng với trang hiện tại
    const url = window.location.href;
    let layoutClass = "layout-home";
    if (url.includes("/results")) {
      layoutClass = "layout-search";
    } else if (url.includes("/watch")) {
      layoutClass = "layout-sidebar";
    }

    // 6. Thiết kế Style cô lập trong Shadow DOM phù hợp với từng Bố cục (Home/Search/Sidebar)
    const cssStyle = `
      :host {
        display: block !important;
        width: 100% !important;
        height: 100% !important;
      }

      .mockup-card {
        display: flex;
        position: relative;
        cursor: pointer;
        font-family: 'Roboto', 'Arial', sans-serif;
        box-sizing: border-box;
        animation: feedflix-fade-in 0.3s ease-out;
      }

      /* ==================== 1. HOMEPAGE LAYOUT (Dọc) ==================== */
      .mockup-card.layout-home {
        flex-direction: column;
        width: 100%;
        height: 100%;
      }
      
      .layout-home .thumbnail-wrapper {
        position: relative;
        width: 100%;
        aspect-ratio: 16/9;
        border-radius: 12px;
        overflow: hidden;
        background-color: #0f0f15;
      }
      
      .layout-home .details-container {
        display: flex;
        margin-top: 12px;
        gap: 12px;
        padding: 0 4px;
      }
      
      .layout-home .avatar-img {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
        background-color: #2a2a35;
      }
      
      .layout-home .video-title {
        font-size: 14px;
        font-weight: 500;
        color: #f1f1f1;
        line-height: 20px;
        margin-bottom: 4px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* ==================== 2. SEARCH LAYOUT (Ngang lớn) ==================== */
      .mockup-card.layout-search {
        flex-direction: row;
        width: 100%;
        gap: 16px;
        padding: 8px 0;
      }

      .layout-search .thumbnail-wrapper {
        position: relative;
        width: 360px;
        min-width: 360px;
        max-width: 360px;
        aspect-ratio: 16/9;
        border-radius: 12px;
        overflow: hidden;
        background-color: #0f0f15;
      }

      .layout-search .details-container {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        padding-top: 4px;
      }

      .layout-search .video-title {
        font-size: 18px;
        font-weight: 400;
        color: #f1f1f1;
        line-height: 26px;
        margin-bottom: 8px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .layout-search .channel-info-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 8px 0;
      }

      .layout-search .avatar-img {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        object-fit: cover;
      }

      /* ==================== 3. SIDEBAR LAYOUT (Ngang nhỏ) ==================== */
      .mockup-card.layout-sidebar {
        flex-direction: row;
        width: 100%;
        gap: 8px;
        padding: 4px 0;
      }

      .layout-sidebar .thumbnail-wrapper {
        position: relative;
        width: 168px;
        min-width: 168px;
        aspect-ratio: 16/9;
        border-radius: 8px;
        overflow: hidden;
        background-color: #0f0f15;
      }

      .layout-sidebar .details-container {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        overflow: hidden;
      }

      .layout-sidebar .video-title {
        font-size: 13px;
        font-weight: 500;
        color: #f1f1f1;
        line-height: 18px;
        margin-bottom: 4px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      /* ==================== COMMON STYLES ==================== */
      .thumbnail-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .badge-sandbox {
        position: absolute;
        top: 8px;
        left: 8px;
        background: linear-gradient(135deg, #8b5cf6, #ec4899);
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        z-index: 10;
      }

      .layout-sidebar .badge-sandbox {
        top: 4px;
        left: 4px;
        font-size: 8px;
        padding: 2px 4px;
      }
      
      .meta-data {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        overflow: hidden;
      }
      
      .channel-name {
        font-size: 12px;
        color: #aaa;
        line-height: 16px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .layout-sidebar .channel-name {
        font-size: 11px;
      }
      
      .metrics-line {
        font-size: 12px;
        color: #aaa;
        line-height: 16px;
      }

      .layout-sidebar .metrics-line {
        font-size: 11px;
      }

      @keyframes feedflix-fade-in {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;

    const badgeText = chrome.i18n.getMessage("sandboxBadge") || "FeedFlix Sandbox";

    // 7. DỰNG CẤU TRÚC HTML MOCKUP TƯƠNG THÍCH ĐA BỐ CỤC
    let detailsHTML = "";
    if (layoutClass === "layout-search") {
      detailsHTML = `
        <div class="details-container">
          <h3 class="video-title">${this.escapeHTML(mockupData.title || "Video Title Mockup")}</h3>
          <div class="metrics-line">
            <span>${this.escapeHTML(mockupData.views || "150K views")}</span>
            <span>•</span>
            <span>${this.escapeHTML(mockupData.uploadTime || "3 hours ago")}</span>
          </div>
          <div class="channel-info-row">
            ${channelAvatar ? `<img class="avatar-img" src="${channelAvatar}" alt="Avatar">` : ""}
            <div class="channel-name">${this.escapeHTML(mockupData.channelName || "Channel Name")}</div>
          </div>
        </div>
      `;
    } else if (layoutClass === "layout-sidebar") {
      detailsHTML = `
        <div class="details-container">
          <h3 class="video-title">${this.escapeHTML(mockupData.title || "Video Title Mockup")}</h3>
          <div class="meta-data">
            <div class="channel-name">${this.escapeHTML(mockupData.channelName || "Channel Name")}</div>
            <div class="metrics-line">
              <span>${this.escapeHTML(mockupData.views || "150K views")}</span>
              <span>•</span>
              <span>${this.escapeHTML(mockupData.uploadTime || "3 hours ago")}</span>
            </div>
          </div>
        </div>
      `;
    } else { // layout-home
      detailsHTML = `
        <div class="details-container">
          ${channelAvatar ? `<img class="avatar-img" src="${channelAvatar}" alt="Avatar">` : ""}
          <div class="meta-data">
            <h3 class="video-title">${this.escapeHTML(mockupData.title || "Video Title Mockup")}</h3>
            <div class="channel-name">${this.escapeHTML(mockupData.channelName || "Channel Name")}</div>
            <div class="metrics-line">
              <span>${this.escapeHTML(mockupData.views || "150K views")}</span>
              <span>•</span>
              <span>${this.escapeHTML(mockupData.uploadTime || "3 hours ago")}</span>
            </div>
          </div>
        </div>
      `;
    }

    shadowRoot.innerHTML = `
      <style>${cssStyle}</style>
      <div class="mockup-card ${layoutClass}">
        <div class="thumbnail-wrapper">
          <div class="badge-sandbox">${badgeText}</div>
          <img class="thumbnail-img" src="${mockupData.thumbnail}" alt="Custom Thumbnail">
        </div>
        ${detailsHTML}
      </div>
    `;

    // 8. Ẩn toàn bộ phần tử hiển thị gốc của YouTube trên displayContainer
    Array.from(displayContainer.children).forEach(child => {
      if (child !== host) {
        child.setAttribute("data-feedflix-original-display", child.style.display || "block");
        child.style.setProperty("display", "none", "important");
      }
    });

    // 9. Append Shadow Host vào displayContainer
    displayContainer.appendChild(host);

    // Lưu lại trạng thái hoạt động để MutationObserver dùng
    this.activeMockup = {
      targetIndex,
      mockupData,
      selectors: this.getSelectors()
    };

    // 10. Kích hoạt MutationObserver theo dõi infinite scroll
    this.startDOMObserver();

    return true;
  },

  /**
   * Khôi phục toàn bộ Feed YouTube về trạng thái nguyên bản
   */
  resetFeed() {
    this.stopDOMObserver();
    this.activeMockup = null;

    const hosts = document.querySelectorAll(".feedflix-mockup-host");
    hosts.forEach(host => {
      const container = host.parentNode;
      if (container) {
        Array.from(container.children).forEach(child => {
          if (child !== host) {
            const originalDisplay = child.getAttribute("data-feedflix-original-display");
            if (originalDisplay && originalDisplay !== "none") {
              child.style.display = originalDisplay;
            } else {
              child.style.removeProperty("display");
            }
            child.removeAttribute("data-feedflix-original-display");
          }
        });
      }
      host.remove();
    });

    console.log("FeedFlix: YouTube Feed fully restored.");
    return true;
  },

  /**
   * Gỡ bỏ Shadow Host trên một container cụ thể
   */
  removeMockupFromContainer(containerElement) {
    const existingHost = containerElement.querySelector(".feedflix-mockup-host");
    if (existingHost) {
      existingHost.remove();
    }
  },

  /**
   * Kích hoạt MutationObserver để chống sập khi infinite scroll/DOM virtualization
   */
  startDOMObserver() {
    if (this.observer) return;

    const targetNode = document.querySelector("ytd-browse, ytd-search, #page-manager, body");
    if (!targetNode) return;

    const config = { childList: true, subtree: true };
    
    this.observer = new MutationObserver((mutationsList) => {
      if (!this.activeMockup) return;

      const { targetIndex, mockupData } = this.activeMockup;
      const cards = this.findVideoCards();
      const targetCard = cards[targetIndex];

      if (targetCard) {
        const displayContainer = targetCard.querySelector("ytd-rich-grid-media, #dismissible, ytd-video-renderer > div, ytd-compact-video-renderer > div") || targetCard;
        const host = displayContainer.querySelector(".feedflix-mockup-host");
        
        if (!host) {
          console.log(`FeedFlix Observer: Re-injecting mockup at index #${targetIndex}...`);
          requestAnimationFrame(() => {
            this.injectShadowOverlay(targetCard, mockupData, targetIndex);
          });
        }
      }
    });

    this.observer.observe(targetNode, config);
    console.log("FeedFlix: MutationObserver started.");
  },

  /**
   * Tắt MutationObserver
   */
  stopDOMObserver() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
      console.log("FeedFlix: MutationObserver disconnected.");
    }
  },

  /**
   * Kích hoạt chế độ click-to-select video card trên YouTube
   */
  startSelectMode() {
    if (this.isSelectMode) return;
    this.isSelectMode = true;

    document.body.classList.add("feedflix-selection-active");

    this.handleMouseOver = this.onMouseOver.bind(this);
    this.handleMouseOut = this.onMouseOut.bind(this);
    this.handleSelectClick = this.onSelectClick.bind(this);

    document.addEventListener("mouseover", this.handleMouseOver, true);
    document.addEventListener("mouseout", this.handleMouseOut, true);
    document.addEventListener("click", this.handleSelectClick, true);

    console.log("FeedFlix: Click-to-select mode enabled.");
  },

  /**
   * Tắt chế độ click-to-select
   */
  stopSelectMode() {
    if (!this.isSelectMode) return;
    this.isSelectMode = false;

    document.body.classList.remove("feedflix-selection-active");

    if (this.hoveredCard) {
      this.hoveredCard.classList.remove("feedflix-highlight-target");
      this.hoveredCard = null;
    }

    document.removeEventListener("mouseover", this.handleMouseOver, true);
    document.removeEventListener("mouseout", this.handleMouseOut, true);
    document.removeEventListener("click", this.handleSelectClick, true);

    console.log("FeedFlix: Click-to-select mode disabled.");
  },

  onMouseOver(e) {
    const card = e.target.closest(this.getSelectors().card) || 
                 (window.YOUTUBE_SELECTORS.fallback && e.target.closest(window.YOUTUBE_SELECTORS.fallback.card));
    
    if (card) {
      if (this.hoveredCard && this.hoveredCard !== card) {
        this.hoveredCard.classList.remove("feedflix-highlight-target");
      }
      this.hoveredCard = card;
      card.classList.add("feedflix-highlight-target");
    }
  },

  onMouseOut(e) {
    const card = e.target.closest(this.getSelectors().card) || 
                 (window.YOUTUBE_SELECTORS.fallback && e.target.closest(window.YOUTUBE_SELECTORS.fallback.card));
    if (card && this.hoveredCard === card) {
      card.classList.remove("feedflix-highlight-target");
      this.hoveredCard = null;
    }
  },

  onSelectClick(e) {
    e.preventDefault();
    e.stopPropagation();

    const card = e.target.closest(this.getSelectors().card) || 
                 (window.YOUTUBE_SELECTORS.fallback && e.target.closest(window.YOUTUBE_SELECTORS.fallback.card));

    if (card) {
      const cards = this.findVideoCards();
      const targetIndex = cards.indexOf(card);

      if (targetIndex !== -1) {
        const sel = this.getSelectors();
        const titleEl = card.querySelector(sel.title) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.title);
        const channelEl = card.querySelector(sel.channelName) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName);
        
        const originalTitle = titleEl ? titleEl.textContent.trim() : "";
        const originalChannel = channelEl ? channelEl.textContent.trim() : "";

        chrome.runtime.sendMessage({
          action: "TARGET_SELECTED",
          payload: {
            targetIndex,
            originalTitle,
            originalChannel
          }
        });
      }
    }

    this.stopSelectMode();
  },

  escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
};

window.FeedFlixEngine = FeedFlixEngine;
