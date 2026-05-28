/**
 * FeedFlix — content/swap-engine.js
 * Nhân can thiệp DOM tối ưu: Direct DOM swap, per-element MutationObserver locks,
 * CSS background-image fallback, click-to-select.
 */

const FeedFlixEngine = {
  activeMockup: null,
  observer: null,
  isSelectMode: false,
  hoveredCard: null,
  selectedTargetIndex: null,
  _imgGuards: [], // Danh sách MutationObserver khóa ảnh riêng từng thẻ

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
    
    if (cards.length === 0 && window.YOUTUBE_SELECTORS.fallback) {
      cards = document.querySelectorAll(window.YOUTUBE_SELECTORS.fallback.card);
    }
    
    return Array.from(cards).filter(card => {
      return card.offsetHeight > 50 && card.offsetWidth > 50;
    });
  },

  /**
   * Tìm thẻ thumbnail container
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
   * Đệ quy sâu qua cả Light DOM và Shadow DOM để thu thập tất cả các phần tử IMG
   */
  findAllImagesDeep(element, list = []) {
    if (!element) return list;

    if (element.tagName === "IMG") {
      list.push(element);
    }

    if (element.shadowRoot) {
      this.findAllImagesDeep(element.shadowRoot, list);
    }

    const children = element.children || element.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        const node = children[i];
        if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
          this.findAllImagesDeep(node, list);
        }
      }
    }

    return list;
  },

  /**
   * Tìm kiếm thẻ IMG đệ quy, đi xuyên qua mọi ranh giới Shadow DOM
   */
  findImage(element) {
    if (!element) return null;
    const images = this.findAllImagesDeep(element);
    if (images.length === 0) return null;

    const preferred = images.find(img => 
      img.id === "img" || 
      (img.className && img.className.includes && img.className.includes("yt-core-image")) || 
      (img.src && (img.src.startsWith("http") || img.src.startsWith("data:")))
    );

    return preferred || images[0];
  },

  // ========================================================================
  // KHÓA ẢNH: Dùng MutationObserver riêng trên từng <img> để chống Polymer ghi đè
  // ========================================================================

  /**
   * Khóa src của một thẻ <img> — Polymer không thể ghi đè lại.
   * Cơ chế: MutationObserver chặn mọi thay đổi "src" attribute và revert ngay lập tức.
   */
  lockImageSrc(img, newSrc) {
    if (!img || !newSrc) return;

    // Lưu original src
    if (!img.hasAttribute("data-feedflix-original-src")) {
      img.setAttribute("data-feedflix-original-src", img.getAttribute("src") || img.src || "");
    }
    if (img.hasAttribute("srcset") && !img.hasAttribute("data-feedflix-original-srcset")) {
      img.setAttribute("data-feedflix-original-srcset", img.getAttribute("srcset") || "");
    }

    // Gán src mới
    img.removeAttribute("srcset");
    img.setAttribute("src", newSrc);
    img.src = newSrc;

    // Dọn dẹp guard cũ nếu có
    this.unlockImageSrc(img, true);

    // Tạo guard observer riêng cho thẻ img này
    const guard = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "src") {
          const currentSrc = img.getAttribute("src");
          if (currentSrc !== img._feedflixTargetSrc) {
            console.log("FeedFlix Guard: Polymer tried to revert src! Re-locking...");
            img.setAttribute("src", img._feedflixTargetSrc);
            img.src = img._feedflixTargetSrc;
          }
        }
        if (mutation.attributeName === "srcset") {
          img.removeAttribute("srcset");
        }
      }
    });

    img._feedflixTargetSrc = newSrc;
    img._feedflixGuard = guard;
    guard.observe(img, { attributes: true, attributeFilter: ["src", "srcset"] });
    this._imgGuards.push({ img, guard });

    console.log("FeedFlix: Image src locked to:", newSrc.substring(0, 60) + "...");
  },

  /**
   * Mở khóa src của thẻ <img> — cho phép YouTube điều khiển lại.
   */
  unlockImageSrc(img, keepOriginal = false) {
    if (!img) return;

    if (img._feedflixGuard) {
      img._feedflixGuard.disconnect();
      delete img._feedflixGuard;
    }
    delete img._feedflixTargetSrc;

    // Xóa khỏi danh sách guards
    this._imgGuards = this._imgGuards.filter(g => g.img !== img);

    if (!keepOriginal) {
      if (img.hasAttribute("data-feedflix-original-src")) {
        const originalSrc = img.getAttribute("data-feedflix-original-src");
        img.setAttribute("src", originalSrc);
        img.src = originalSrc;
        img.removeAttribute("data-feedflix-original-src");
      }
      if (img.hasAttribute("data-feedflix-original-srcset")) {
        img.srcset = img.getAttribute("data-feedflix-original-srcset");
        img.removeAttribute("data-feedflix-original-srcset");
      }
    }
  },

  /**
   * Mở khóa tất cả ảnh đã bị khóa
   */
  unlockAllImages() {
    const guards = [...this._imgGuards];
    guards.forEach(({ img, guard }) => {
      guard.disconnect();
      delete img._feedflixGuard;
      delete img._feedflixTargetSrc;
    });
    this._imgGuards = [];
  },

  // ========================================================================
  // SWAP ẢNH ĐA CHIẾN LƯỢC
  // ========================================================================

  /**
   * Swap thumbnail image bằng 3 chiến lược đồng thời
   */
  swapThumbnailImage(thumbContainer, newSrc) {
    if (!thumbContainer || !newSrc) return false;
    let swapped = false;

    console.log("FeedFlix DEBUG: swapThumbnailImage called. Container:", thumbContainer.tagName, thumbContainer.id || "");

    // === CHIẾN LƯỢC 1: Tìm <img> bên trong (xuyên Shadow DOM) và khóa src ===
    const img = this.findImage(thumbContainer);
    if (img) {
      console.log("FeedFlix DEBUG: Found <img>:", img.id, "| current src:", (img.src || "").substring(0, 80));
      this.lockImageSrc(img, newSrc);
      swapped = true;
    } else {
      console.warn("FeedFlix DEBUG: NO <img> found inside thumbnail container!");
    }

    // === CHIẾN LƯỢC 2: Override CSS background-image trên yt-image / yt-img-shadow ===
    const ytImageEls = thumbContainer.querySelectorAll("yt-image, yt-img-shadow");
    ytImageEls.forEach(el => {
      // Lưu original
      if (!el.hasAttribute("data-feedflix-original-bg")) {
        el.setAttribute("data-feedflix-original-bg", el.style.backgroundImage || "");
      }
      el.style.backgroundImage = `url(${newSrc})`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";

      // Cũng thử set src attribute/property trên yt-image element
      if (!el.hasAttribute("data-feedflix-original-el-src")) {
        const elSrc = el.getAttribute("src") || "";
        if (elSrc) el.setAttribute("data-feedflix-original-el-src", elSrc);
      }
      try { el.setAttribute("src", newSrc); } catch(e) {}
      try { el.src = newSrc; } catch(e) {}

      swapped = true;
      console.log("FeedFlix DEBUG: CSS background-image set on:", el.tagName);
    });

    // === CHIẾN LƯỢC 3: Override trên thẻ <a id="thumbnail"> link container ===
    const thumbnailLink = thumbContainer.querySelector("a#thumbnail") || thumbContainer.querySelector("a");
    if (thumbnailLink) {
      if (!thumbnailLink.hasAttribute("data-feedflix-original-bg")) {
        thumbnailLink.setAttribute("data-feedflix-original-bg", thumbnailLink.style.backgroundImage || "");
      }
      // Chỉ set nếu chưa swap thành công bằng cách khác
      if (!swapped) {
        thumbnailLink.style.backgroundImage = `url(${newSrc})`;
        thumbnailLink.style.backgroundSize = "cover";
        thumbnailLink.style.backgroundPosition = "center";
        console.log("FeedFlix DEBUG: CSS background-image fallback on <a> link.");
        swapped = true;
      }
    }

    console.log("FeedFlix DEBUG: swapThumbnailImage result:", swapped ? "SUCCESS" : "FAILED");
    return swapped;
  },

  /**
   * Khôi phục thumbnail image về trạng thái gốc
   */
  restoreThumbnailImage(thumbContainer) {
    if (!thumbContainer) return;

    // Unlock và khôi phục <img>
    const img = this.findImage(thumbContainer);
    if (img) {
      this.unlockImageSrc(img);
    }

    // Khôi phục CSS background-image trên yt-image / yt-img-shadow
    const ytImageEls = thumbContainer.querySelectorAll("yt-image, yt-img-shadow");
    ytImageEls.forEach(el => {
      if (el.hasAttribute("data-feedflix-original-bg")) {
        el.style.backgroundImage = el.getAttribute("data-feedflix-original-bg");
        el.removeAttribute("data-feedflix-original-bg");
      } else {
        el.style.removeProperty("background-image");
      }
      el.style.removeProperty("background-size");
      el.style.removeProperty("background-position");

      if (el.hasAttribute("data-feedflix-original-el-src")) {
        try { el.setAttribute("src", el.getAttribute("data-feedflix-original-el-src")); } catch(e) {}
        try { el.src = el.getAttribute("data-feedflix-original-el-src"); } catch(e) {}
        el.removeAttribute("data-feedflix-original-el-src");
      }
    });

    // Khôi phục <a> link
    const thumbnailLink = thumbContainer.querySelector("a#thumbnail") || thumbContainer.querySelector("a");
    if (thumbnailLink && thumbnailLink.hasAttribute("data-feedflix-original-bg")) {
      thumbnailLink.style.backgroundImage = thumbnailLink.getAttribute("data-feedflix-original-bg");
      thumbnailLink.removeAttribute("data-feedflix-original-bg");
      thumbnailLink.style.removeProperty("background-size");
      thumbnailLink.style.removeProperty("background-position");
    }

    // Gỡ badge
    const badge = thumbContainer.querySelector(".feedflix-badge");
    if (badge) badge.remove();
  },

  /**
   * Swap avatar image bằng lockImageSrc
   */
  swapAvatarImage(cardElement, newSrc) {
    if (!cardElement || !newSrc) return;

    const sel = this.getSelectors();
    // Tìm avatar container - ưu tiên #avatar-link, sau đó fallback
    const avatarContainer = cardElement.querySelector("#avatar-link") ||
                            cardElement.querySelector("a[href*='/@']") ||
                            cardElement.querySelector(sel.channelAvatar);
    
    if (!avatarContainer) {
      console.warn("FeedFlix DEBUG: No avatar container found");
      return;
    }

    const avatarImg = this.findImage(avatarContainer);
    if (avatarImg) {
      console.log("FeedFlix DEBUG: Found avatar <img>:", avatarImg.id, "| src:", (avatarImg.src || "").substring(0, 60));
      this.lockImageSrc(avatarImg, newSrc);
    } else {
      console.warn("FeedFlix DEBUG: No avatar <img> found");
    }
  },

  /**
   * Khôi phục avatar image về trạng thái gốc
   */
  restoreAvatarImage(cardElement) {
    if (!cardElement) return;

    const sel = this.getSelectors();
    const avatarContainer = cardElement.querySelector("#avatar-link") ||
                            cardElement.querySelector("a[href*='/@']") ||
                            cardElement.querySelector(sel.channelAvatar);
    
    if (!avatarContainer) return;

    const avatarImg = this.findImage(avatarContainer);
    if (avatarImg) {
      this.unlockImageSrc(avatarImg);
    }
  },

  // ========================================================================
  // METADATA HELPERS
  // ========================================================================

  /**
   * Tìm các thẻ metadata chứa Views và Upload Time
   */
  findMetadataSpans(card) {
    if (!card) return [];
    
    const sel = this.getSelectors();
    
    let spans = card.querySelectorAll(sel.metadataLine);
    if (spans && spans.length > 0) return Array.from(spans);

    const metaLine = card.querySelector("#metadata-line");
    if (metaLine) {
      const lineSpans = metaLine.querySelectorAll("span, .inline-metadata-item");
      if (lineSpans && lineSpans.length > 0) return Array.from(lineSpans);
    }

    const metaBlock = card.querySelector("ytd-video-meta-block");
    if (metaBlock) {
      const blockSpans = metaBlock.querySelectorAll("#metadata-line span, .inline-metadata-item");
      if (blockSpans && blockSpans.length > 0) return Array.from(blockSpans);
    }

    const allSpans = card.querySelectorAll("span");
    const matched = [];
    allSpans.forEach(span => {
      const text = span.textContent || "";
      if (
        text.includes("views") || text.includes("view") || 
        text.includes("lượt xem") || text.includes("trước") || 
        text.includes("ago") || text.includes("stream") || text.includes("phát")
      ) {
        matched.push(span);
      }
    });

    return matched;
  },

  // ========================================================================
  // HIGHLIGHT
  // ========================================================================

  applySelectedHighlight() {
    const targetIndex = this.selectedTargetIndex;
    if (targetIndex === null || targetIndex === undefined) return;

    const cards = this.findVideoCards();
    const targetCard = cards[targetIndex];
    if (targetCard) {
      if (!targetCard.classList.contains("feedflix-selected-card")) {
        cards.forEach((c, idx) => {
          if (idx !== targetIndex) c.classList.remove("feedflix-selected-card");
        });
        targetCard.classList.add("feedflix-selected-card");
      }
    }
  },

  // ========================================================================
  // INJECT (CHÈN MOCKUP)
  // ========================================================================

  /**
   * Thay thế trực tiếp nội dung trên DOM gốc của YouTube
   */
  injectShadowOverlay(cardElement, mockupData, targetIndex) {
    if (!cardElement) return false;

    const sel = this.getSelectors();

    console.log("FeedFlix: === STARTING INJECT at index #" + targetIndex + " ===");
    console.log("FeedFlix: mockupData keys:", Object.keys(mockupData));
    console.log("FeedFlix: has thumbnail?", !!mockupData.thumbnail, "| has avatar?", !!mockupData.channelAvatar);

    // 1. Highlight
    this.selectedTargetIndex = targetIndex;
    this.applySelectedHighlight();

    // 2. THAY THẾ THUMBNAIL IMAGE (đa chiến lược)
    if (mockupData.thumbnail) {
      const thumbContainer = cardElement.querySelector(sel.thumbnailContainer);
      if (thumbContainer) {
        this.swapThumbnailImage(thumbContainer, mockupData.thumbnail);

        // Badge
        let badge = thumbContainer.querySelector(".feedflix-badge");
        if (!badge) {
          badge = document.createElement("div");
          badge.className = "feedflix-badge";
          badge.textContent = chrome.i18n.getMessage("sandboxBadge") || "FeedFlix Sandbox";
          badge.style.cssText = `
            position: absolute; top: 8px; left: 8px;
            background: linear-gradient(135deg, #8b5cf6, #ec4899);
            color: #fff; font-size: 10px; font-weight: 700;
            padding: 3px 8px; border-radius: 6px;
            border: 1px solid rgba(255,255,255,0.2);
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            text-transform: uppercase; letter-spacing: 0.05em;
            z-index: 10; pointer-events: none;
          `;
          thumbContainer.style.position = "relative";
          thumbContainer.appendChild(badge);
        }
      } else {
        console.warn("FeedFlix: No thumbnailContainer found with selector:", sel.thumbnailContainer);
      }
    }

    // 3. THAY THẾ VIDEO TITLE
    if (mockupData.title) {
      const titleEl = cardElement.querySelector(sel.title) || 
                      (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.title));
      if (titleEl) {
        if (!titleEl.hasAttribute("data-feedflix-original-text")) {
          titleEl.setAttribute("data-feedflix-original-text", titleEl.textContent || "");
        }
        if (titleEl.hasAttribute("title") && !titleEl.hasAttribute("data-feedflix-original-title-attr")) {
          titleEl.setAttribute("data-feedflix-original-title-attr", titleEl.getAttribute("title") || "");
        }
        titleEl.textContent = mockupData.title;
        titleEl.setAttribute("title", mockupData.title);
      }
    }

    // 4. THAY THẾ CHANNEL NAME
    if (mockupData.channelName) {
      const channelEl = cardElement.querySelector(sel.channelName) || 
                        (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName));
      if (channelEl) {
        if (!channelEl.hasAttribute("data-feedflix-original-text")) {
          channelEl.setAttribute("data-feedflix-original-text", channelEl.textContent || "");
        }
        if (channelEl.hasAttribute("title") && !channelEl.hasAttribute("data-feedflix-original-title-attr")) {
          channelEl.setAttribute("data-feedflix-original-title-attr", channelEl.getAttribute("title") || "");
        }
        channelEl.textContent = mockupData.channelName;
        channelEl.setAttribute("title", mockupData.channelName);
      }
    }

    // 5. THAY THẾ CHANNEL AVATAR
    if (mockupData.channelAvatar) {
      this.swapAvatarImage(cardElement, mockupData.channelAvatar);
    }

    // 6. THAY THẾ VIEWS & UPLOAD TIME
    const spans = this.findMetadataSpans(cardElement);
    if (spans.length >= 1 && mockupData.views) {
      const viewsSpan = spans[0];
      if (!viewsSpan.hasAttribute("data-feedflix-original-text")) {
        viewsSpan.setAttribute("data-feedflix-original-text", viewsSpan.textContent || "");
      }
      viewsSpan.textContent = mockupData.views;
    }
    if (spans.length >= 2 && mockupData.uploadTime) {
      const timeSpan = spans[1];
      if (!timeSpan.hasAttribute("data-feedflix-original-text")) {
        timeSpan.setAttribute("data-feedflix-original-text", timeSpan.textContent || "");
      }
      timeSpan.textContent = mockupData.uploadTime;
    }

    // Đánh dấu card đã được can thiệp
    cardElement.setAttribute("data-feedflix-swapped", "true");

    this.activeMockup = { targetIndex, mockupData, selectors: sel };
    this.startDOMObserver();

    console.log("FeedFlix: === INJECT COMPLETE ===");
    return true;
  },

  // ========================================================================
  // RESET (KHÔI PHỤC)
  // ========================================================================

  resetFeed() {
    this.stopDOMObserver();
    this.unlockAllImages();
    this.activeMockup = null;
    this.selectedTargetIndex = null;

    const cards = this.findVideoCards();
    cards.forEach(cardElement => {
      cardElement.classList.remove("feedflix-selected-card");
      cardElement.removeAttribute("data-feedflix-swapped");

      const sel = this.getSelectors();

      // Khôi phục Thumbnail
      const thumbContainer = cardElement.querySelector(sel.thumbnailContainer);
      if (thumbContainer) {
        this.restoreThumbnailImage(thumbContainer);
      }

      // Khôi phục Title
      const titleEl = cardElement.querySelector(sel.title) || 
                      (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.title));
      if (titleEl) {
        if (titleEl.hasAttribute("data-feedflix-original-text")) {
          titleEl.textContent = titleEl.getAttribute("data-feedflix-original-text");
          titleEl.removeAttribute("data-feedflix-original-text");
        }
        if (titleEl.hasAttribute("data-feedflix-original-title-attr")) {
          titleEl.setAttribute("title", titleEl.getAttribute("data-feedflix-original-title-attr"));
          titleEl.removeAttribute("data-feedflix-original-title-attr");
        }
      }

      // Khôi phục Channel Name
      const channelEl = cardElement.querySelector(sel.channelName) || 
                        (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName));
      if (channelEl) {
        if (channelEl.hasAttribute("data-feedflix-original-text")) {
          channelEl.textContent = channelEl.getAttribute("data-feedflix-original-text");
          channelEl.removeAttribute("data-feedflix-original-text");
        }
        if (channelEl.hasAttribute("data-feedflix-original-title-attr")) {
          channelEl.setAttribute("title", channelEl.getAttribute("data-feedflix-original-title-attr"));
          channelEl.removeAttribute("data-feedflix-original-title-attr");
        }
      }

      // Khôi phục Avatar
      this.restoreAvatarImage(cardElement);

      // Khôi phục Metadata Spans
      const spans = this.findMetadataSpans(cardElement);
      if (spans.length >= 1) {
        if (spans[0].hasAttribute("data-feedflix-original-text")) {
          spans[0].textContent = spans[0].getAttribute("data-feedflix-original-text");
          spans[0].removeAttribute("data-feedflix-original-text");
        }
      }
      if (spans.length >= 2) {
        if (spans[1].hasAttribute("data-feedflix-original-text")) {
          spans[1].textContent = spans[1].getAttribute("data-feedflix-original-text");
          spans[1].removeAttribute("data-feedflix-original-text");
        }
      }
    });

    // Dọn dẹp legacy Shadow DOM hosts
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

  // ========================================================================
  // BACKWARD COMPAT
  // ========================================================================

  removeMockupFromContainer(containerElement) {
    const existingHost = containerElement.querySelector(".feedflix-mockup-host");
    if (existingHost) existingHost.remove();
  },

  // ========================================================================
  // MUTATION OBSERVER (Infinite scroll & Polymer re-render protection)
  // ========================================================================

  startDOMObserver() {
    if (this.observer) return;

    const targetNode = document.querySelector("ytd-browse, ytd-search, #page-manager, body");
    if (!targetNode) return;

    this.observer = new MutationObserver(() => {
      // 1. Bảo vệ viền neon highlight
      if (this.selectedTargetIndex !== null) {
        this.applySelectedHighlight();
      }

      // 2. Bảo vệ nội dung đã thay thế
      if (this.activeMockup) {
        const { targetIndex, mockupData } = this.activeMockup;
        const cards = this.findVideoCards();
        const targetCard = cards[targetIndex];

        if (targetCard && !targetCard.hasAttribute("data-feedflix-swapped")) {
          console.log("FeedFlix Observer: Re-swapping on DOM mutation at index #" + targetIndex);
          requestAnimationFrame(() => {
            this.injectShadowOverlay(targetCard, mockupData, targetIndex);
          });
        }
      }
    });

    this.observer.observe(targetNode, { childList: true, subtree: true });
    console.log("FeedFlix: MutationObserver active.");
  },

  stopDOMObserver() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
      console.log("FeedFlix: MutationObserver disconnected.");
    }
  },

  // ========================================================================
  // CLICK-TO-SELECT MODE
  // ========================================================================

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
        this.selectedTargetIndex = targetIndex;
        this.applySelectedHighlight();
        this.startDOMObserver();

        const sel = this.getSelectors();
        const titleEl = card.querySelector(sel.title) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.title);
        const channelEl = card.querySelector(sel.channelName) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName);
        
        const originalTitle = titleEl ? titleEl.textContent.trim() : "";
        const originalChannel = channelEl ? channelEl.textContent.trim() : "";

        const spans = this.findMetadataSpans(card);
        const originalViews = spans.length >= 1 ? spans[0].textContent.trim() : "";
        const originalUploadTime = spans.length >= 2 ? spans[1].textContent.trim() : "";

        chrome.runtime.sendMessage({
          action: "TARGET_SELECTED",
          payload: {
            targetIndex,
            originalTitle,
            originalChannel,
            originalViews,
            originalUploadTime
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
