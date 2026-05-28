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
  selectedTargetIndex: null, // Lưu chỉ mục card được chọn làm mục tiêu thử nghiệm

  /**
   * Duyệt qua toàn bộ cây DOM của element (bao gồm cả các Shadow DOM) và trả về danh sách phẳng của tất cả các elements.
   */
  flattenDOM(element, result = []) {
    if (!element) return result;

    if (element.nodeType === 1) { // ELEMENT_NODE
      result.push(element);
    }

    if (element.shadowRoot) {
      this.flattenDOM(element.shadowRoot, result);
    }

    const children = element.children || element.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        if (children[i].nodeType === 1 || children[i].nodeType === 11) {
          this.flattenDOM(children[i], result);
        }
      }
    }

    return result;
  },

  /**
   * Cập nhật văn bản bền bỉ cho các custom elements của Polymer/Lit trên YouTube, đệ quy xuyên Shadow DOM.
   */
  forceTextUpdate(element, newText) {
    if (!element) return;
    
    // Lưu original text để khôi phục
    if (!element.hasAttribute("data-feedflix-original-text")) {
      element.setAttribute("data-feedflix-original-text", element.textContent || "");
    }
    
    // 1. Cập nhật textContent/innerText của chính nó
    element.textContent = newText;
    element.innerText = newText;
    
    // 2. Cập nhật Polymer properties/attributes nếu có
    if (element.hasAttribute("text")) {
      if (!element.hasAttribute("data-feedflix-original-text-attr")) {
        element.setAttribute("data-feedflix-original-text-attr", element.getAttribute("text") || "");
      }
      element.setAttribute("text", newText);
    }
    
    // Cập nhật JS property 'text' (đặc thù Polymer yt-formatted-string)
    try {
      if ('text' in element) {
        element.text = newText;
      }
    } catch(e) {}
    
    // 3. Đệ quy đi sâu vào mọi Shadow DOM bên dưới để ghi đè mọi phần tử con hiển thị văn bản!
    const allInnerElements = this.flattenDOM(element);
    allInnerElements.forEach(el => {
      const tagName = el.tagName;
      if (tagName === "SPAN" || tagName === "A" || tagName === "YT-FORMATTED-STRING" || tagName === "DIV") {
        if (!el.hasAttribute("data-feedflix-original-text")) {
          el.setAttribute("data-feedflix-original-text", el.textContent || "");
        }
        el.textContent = newText;
        el.innerText = newText;
        
        if (el.hasAttribute("text")) {
          if (!el.hasAttribute("data-feedflix-original-text-attr")) {
            el.setAttribute("data-feedflix-original-text-attr", el.getAttribute("text") || "");
          }
          el.setAttribute("text", newText);
        }
        try {
          if ('text' in el) {
            el.text = newText;
          }
        } catch(e) {}
      }
    });

    // 4. Đồng bộ hóa title attribute
    if (element.hasAttribute("title")) {
      if (!element.hasAttribute("data-feedflix-original-title-attr")) {
        element.setAttribute("data-feedflix-original-title-attr", element.getAttribute("title") || "");
      }
      element.setAttribute("title", newText);
    }
  },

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
   * Tìm kiếm thẻ IMG đệ quy, có khả năng đi xuyên qua ranh giới Shadow DOM (Polymer custom elements như yt-img-shadow)
   */
  findImage(element) {
    if (!element) return null;
    if (element.tagName === "IMG") return element;

    // Tìm trong Light DOM trước
    let img = element.querySelector("img");
    if (img) return img;

    // Nếu phần tử có Shadow Root (Web Component như yt-img-shadow)
    if (element.shadowRoot) {
      img = this.findImage(element.shadowRoot);
      if (img) return img;
    }

    // Duyệt qua các phần tử con
    for (let i = 0; i < element.children.length; i++) {
      img = this.findImage(element.children[i]);
      if (img) return img;
    }

    return null;
  },

  /**
   * Thu thập TẤT CẢ thẻ <img> trong một element, xuyên qua mọi Shadow DOM.
   * Không phụ thuộc vào cấu trúc DOM — chỉ cần tìm <img>.
   */
  findAllImages(element, result = []) {
    if (!element) return result;

    if (element.tagName === "IMG") {
      result.push(element);
    }

    // Xuyên vào Shadow Root nếu có
    if (element.shadowRoot) {
      this.findAllImages(element.shadowRoot, result);
    }

    // Duyệt Light DOM children
    const children = element.children || element.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        if (children[i].nodeType === 1 || children[i].nodeType === 11) {
          this.findAllImages(children[i], result);
        }
      }
    }

    return result;
  },

  /**
   * Áp dụng viền neon bảo vệ mục tiêu được chọn bền vững
   */
  applySelectedHighlight() {
    const targetIndex = this.selectedTargetIndex;
    if (targetIndex === null || targetIndex === undefined) return;

    const cards = this.findVideoCards();
    const targetCard = cards[targetIndex];
    if (targetCard) {
      if (!targetCard.classList.contains("feedflix-selected-card")) {
        // Gỡ highlight khỏi toàn bộ card khác
        cards.forEach((c, idx) => {
          if (idx !== targetIndex) {
            c.classList.remove("feedflix-selected-card");
          }
        });
        // Thêm highlight cho card được chọn
        targetCard.classList.add("feedflix-selected-card");
      }
    }
  },

  /**
   * Thay thế trực tiếp nội dung DOM gốc YouTube.
   * 
   * TRIẾT LÝ: Tìm element theo NỘI DUNG (src pattern, text content),
   * KHÔNG phụ thuộc vào tên thẻ hay cấu trúc DOM của YouTube.
   * → Miễn nhiễm với mọi thay đổi DOM trong tương lai.
   */
  injectShadowOverlay(cardElement, mockupData, targetIndex) {
    if (!cardElement) return false;

    const sel = this.getSelectors();

    // 1. Highlight card được chọn
    this.selectedTargetIndex = targetIndex;
    this.applySelectedHighlight();

    // 2. THU THẬP TẤT CẢ <img> trong card (xuyên Shadow DOM)
    const allImages = this.findAllImages(cardElement);
    
    // Phân loại ảnh theo role đánh dấu hoặc theo src pattern
    const thumbnailImg = allImages.find(img => 
      img.getAttribute("data-feedflix-role") === "thumbnail" ||
      (!img.hasAttribute("data-feedflix-role") && img.src && (img.src.includes("ytimg.com") || img.src.includes("i.ytimg")))
    );
    const avatarImg = allImages.find(img => 
      img.getAttribute("data-feedflix-role") === "avatar" ||
      (!img.hasAttribute("data-feedflix-role") && img.src && img.src.includes("ggpht.com") && img !== thumbnailImg)
    );

    console.log("FeedFlix: Found", allImages.length, "images | thumbnail?", !!thumbnailImg, "| avatar?", !!avatarImg);

    // 3. THAY THẾ THUMBNAIL
    if (thumbnailImg && mockupData.thumbnail) {
      // Đánh dấu role để tìm lại ở các lần inject sau
      thumbnailImg.setAttribute("data-feedflix-role", "thumbnail");

      if (!thumbnailImg.hasAttribute("data-feedflix-original-src")) {
        thumbnailImg.setAttribute("data-feedflix-original-src", thumbnailImg.src || "");
      }
      if (thumbnailImg.srcset && !thumbnailImg.hasAttribute("data-feedflix-original-srcset")) {
        thumbnailImg.setAttribute("data-feedflix-original-srcset", thumbnailImg.srcset || "");
      }
      thumbnailImg.src = mockupData.thumbnail;
      thumbnailImg.removeAttribute("srcset");

      // Badge trên container cha của thumbnail
      const badgeParent = thumbnailImg.closest("a") || thumbnailImg.parentElement;
      if (badgeParent && !badgeParent.querySelector(".feedflix-badge")) {
        const badge = document.createElement("div");
        badge.className = "feedflix-badge";
        badge.textContent = chrome.i18n.getMessage("sandboxBadge") || "FeedFlix Sandbox";
        badge.style.cssText = `
          position:absolute; top:8px; left:8px; z-index:10; pointer-events:none;
          background:linear-gradient(135deg,#8b5cf6,#ec4899); color:#fff;
          font-size:10px; font-weight:700; padding:3px 8px; border-radius:6px;
          border:1px solid rgba(255,255,255,0.2); box-shadow:0 4px 6px rgba(0,0,0,0.3);
          text-transform:uppercase; letter-spacing:0.05em;
        `;
        const computedStyle = window.getComputedStyle(badgeParent);
        if (computedStyle.position !== "absolute" && computedStyle.position !== "relative" && computedStyle.position !== "fixed") {
          badgeParent.style.position = "relative";
        }
        badgeParent.appendChild(badge);
      }
    }

    // 4. THAY THẾ TITLE — tìm theo selector, fallback theo pattern
    const titleEl = cardElement.querySelector(sel.title) || 
                    (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.title));
    if (titleEl && mockupData.title) {
      this.forceTextUpdate(titleEl, mockupData.title);
      console.log(`[FeedFlix Debug] Title Swap SUCCESS: set title to "${mockupData.title}"`);
    }

    // 5. THAY THẾ CHANNEL NAME
    const channelEl = cardElement.querySelector(sel.channelName) || 
                      (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName));
    
    console.log("[FeedFlix Debug] Channel Swap Lookup:", {
      configuredSelector: sel.channelName,
      fallbackSelector: window.YOUTUBE_SELECTORS.fallback ? window.YOUTUBE_SELECTORS.fallback.channelName : null,
      foundElement: !!channelEl,
      elementTagName: channelEl ? channelEl.tagName : null,
      currentTextValue: channelEl ? channelEl.textContent.trim() : null
    });

    if (!channelEl) {
      console.warn("[FeedFlix Debug] Could not find channel name element inside card. Listing light DOM anchors:");
      const allAnchors = Array.from(cardElement.querySelectorAll("a")).map(a => ({
        href: a.href,
        text: a.textContent.trim(),
        outerHTML: a.outerHTML.substring(0, 150)
      }));
      console.dir(allAnchors);
    }

    if (channelEl && mockupData.channelName) {
      this.forceTextUpdate(channelEl, mockupData.channelName);
      console.log(`[FeedFlix Debug] Channel Swap SUCCESS: set channelName to "${mockupData.channelName}"`);
    }

    // 6. THAY THẾ AVATAR — dùng ảnh đã phân loại ở bước 2
    if (avatarImg && mockupData.channelAvatar) {
      // Đánh dấu role để tìm lại ở các lần inject sau
      avatarImg.setAttribute("data-feedflix-role", "avatar");

      if (!avatarImg.hasAttribute("data-feedflix-original-src")) {
        avatarImg.setAttribute("data-feedflix-original-src", avatarImg.src || "");
      }
      if (avatarImg.srcset && !avatarImg.hasAttribute("data-feedflix-original-srcset")) {
        avatarImg.setAttribute("data-feedflix-original-srcset", avatarImg.srcset || "");
      }
      avatarImg.src = mockupData.channelAvatar;
      avatarImg.removeAttribute("srcset");
    }
    // 7. THAY THẾ DESCRIPTION (trang search có description snippet)
    if (mockupData.description) {
      // Tìm mô tả qua danh sách selectors rộng
      const descEl = cardElement.querySelector("#description-text yt-formatted-string") ||
                     cardElement.querySelector("#description-text") ||
                     cardElement.querySelector(".metadata-snippet-text") ||
                     cardElement.querySelector("#metadata-snippet") ||
                     cardElement.querySelector(".ytd-video-renderer[id='description-text']") ||
                     cardElement.querySelector("[class*='snippet-text']") ||
                     cardElement.querySelector("[class*='snippet']");

      console.log("[FeedFlix Debug] Description Swap Lookup:", {
        foundElement: !!descEl,
        elementTagName: descEl ? descEl.tagName : null,
        currentTextValue: descEl ? descEl.textContent.trim() : null
      });

      if (!descEl) {
        console.warn("[FeedFlix Debug] Could not find description element inside card. Listing elements containing description-like text:");
        const textElements = Array.from(cardElement.querySelectorAll("yt-formatted-string, span, div"))
          .filter(el => el.textContent.trim().length > 15)
          .map(el => ({
            tagName: el.tagName,
            id: el.id,
            className: el.className,
            text: el.textContent.trim().substring(0, 100)
          }));
        console.dir(textElements);
      }

      if (descEl) {
        this.forceTextUpdate(descEl, mockupData.description);
        console.log(`[FeedFlix Debug] Description Swap SUCCESS: set description to "${mockupData.description}"`);
      }
    }

    // Đánh dấu card đã được can thiệp
    cardElement.setAttribute("data-feedflix-swapped", "true");

    this.activeMockup = {
      targetIndex,
      mockupData,
      selectors: sel
    };

    this.startDOMObserver();
    return true;
  },

  /**
   * Khôi phục toàn bộ Feed YouTube về trạng thái nguyên bản.
   * 
   * TRIẾT LÝ: Tìm element đã bị swap bằng marker attribute (data-feedflix-original-*),
   * KHÔNG phụ thuộc vào cấu trúc DOM.
   */
  resetFeed() {
    this.stopDOMObserver();
    this.activeMockup = null;
    this.selectedTargetIndex = null;

    // Khôi phục tất cả ảnh đã bị swap (tìm bằng marker attribute)
    const swappedImages = document.querySelectorAll("[data-feedflix-original-src]");
    swappedImages.forEach(img => {
      img.src = img.getAttribute("data-feedflix-original-src");
      img.removeAttribute("data-feedflix-original-src");
      img.removeAttribute("data-feedflix-role");
      if (img.hasAttribute("data-feedflix-original-srcset")) {
        img.srcset = img.getAttribute("data-feedflix-original-srcset");
        img.removeAttribute("data-feedflix-original-srcset");
      }
    });

    // Khôi phục tất cả text đã bị swap
    const swappedTexts = document.querySelectorAll("[data-feedflix-original-text]");
    swappedTexts.forEach(el => {
      el.textContent = el.getAttribute("data-feedflix-original-text");
      el.removeAttribute("data-feedflix-original-text");

      // Khôi phục thuộc tính 'text' của Polymer nếu có
      if (el.hasAttribute("data-feedflix-original-text-attr")) {
        el.setAttribute("text", el.getAttribute("data-feedflix-original-text-attr"));
        el.removeAttribute("data-feedflix-original-text-attr");
      }
      try {
        if ('text' in el) {
          el.text = el.textContent;
        }
      } catch(e) {}
    });

    // Khôi phục tất cả title attribute đã bị swap
    const swappedTitles = document.querySelectorAll("[data-feedflix-original-title-attr]");
    swappedTitles.forEach(el => {
      el.setAttribute("title", el.getAttribute("data-feedflix-original-title-attr"));
      el.removeAttribute("data-feedflix-original-title-attr");
    });

    // Gỡ badge và highlight
    document.querySelectorAll(".feedflix-badge").forEach(badge => badge.remove());
    document.querySelectorAll(".feedflix-selected-card").forEach(card => {
      card.classList.remove("feedflix-selected-card");
    });
    document.querySelectorAll("[data-feedflix-swapped]").forEach(card => {
      card.removeAttribute("data-feedflix-swapped");
    });

    // Dọn dẹp legacy Shadow DOM hosts
    document.querySelectorAll(".feedflix-mockup-host").forEach(host => {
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
   * Giữ tương thích ngược với API cũ của template
   */
  removeMockupFromContainer(containerElement) {
    // Không dùng Shadow DOM nữa nhưng giữ lại để tương thích ngược nếu cần dọn dẹp
    const existingHost = containerElement.querySelector(".feedflix-mockup-host");
    if (existingHost) existingHost.remove();
  },

  /**
   * Theo dõi infinite scroll để tự động swap lại nếu YouTube re-render/lazy-load phần tử
   */
  startDOMObserver() {
    if (this.observer) return;

    const targetNode = document.querySelector("ytd-browse, ytd-search, #page-manager, body");
    if (!targetNode) return;

    const config = { childList: true, subtree: true };
    
    this.observer = new MutationObserver((mutationsList) => {
      // 1. Bảo vệ viền neon highlight ngay lập tức nếu đã chọn
      if (this.selectedTargetIndex !== null) {
        this.applySelectedHighlight();
      }

      // 2. Bảo vệ nội dung đã thay thế
      if (this.activeMockup) {
        const { targetIndex, mockupData } = this.activeMockup;
        const cards = this.findVideoCards();
        const targetCard = cards[targetIndex];

        if (targetCard && !targetCard.hasAttribute("data-feedflix-swapped")) {
          console.log(`FeedFlix Observer: Re-swapping card on infinite scroll at index #${targetIndex}...`);
          requestAnimationFrame(() => {
            this.injectShadowOverlay(targetCard, mockupData, targetIndex);
          });
        }
      }
    });

    this.observer.observe(targetNode, config);
    console.log("FeedFlix: Direct Swapping MutationObserver active.");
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
        // Lưu và áp dụng viền neon bảo vệ mục tiêu được chọn ngay lập tức!
        this.selectedTargetIndex = targetIndex;
        this.applySelectedHighlight();
        this.startDOMObserver(); // Kích hoạt bộ bảo vệ MutationObserver ngay lập tức!

        const sel = this.getSelectors();
        const titleEl = card.querySelector(sel.title) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.title);
        const channelEl = card.querySelector(sel.channelName) || card.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName);
        const descEl = card.querySelector("#description-text yt-formatted-string") ||
                       card.querySelector("#description-text") ||
                       card.querySelector(".metadata-snippet-text") ||
                       card.querySelector("[class*='snippet']");
        
        const originalTitle = titleEl ? titleEl.textContent.trim() : "";
        const originalChannel = channelEl ? channelEl.textContent.trim() : "";
        const originalDescription = descEl ? descEl.textContent.trim() : "";

        chrome.runtime.sendMessage({
          action: "TARGET_SELECTED",
          payload: {
            targetIndex,
            originalTitle,
            originalChannel,
            originalDescription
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
