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

    // === Title attribute ===
    if (element.hasAttribute("title")) {
      if (!element.hasAttribute("data-feedflix-original-title-attr")) {
        element.setAttribute("data-feedflix-original-title-attr", element.getAttribute("title") || "");
      }
      element.setAttribute("title", newText);
    }

    // === CASE 1: Multiple direct <span> children (description snippet) ===
    const directSpans = Array.from(element.querySelectorAll(":scope > span"));
    if (directSpans.length > 1) {
      directSpans.forEach((span, idx) => {
        if (!span.hasAttribute("data-feedflix-original-text")) {
          span.setAttribute("data-feedflix-original-text", span.textContent || "");
        }
        if (idx === 0) {
          span.textContent = newText;
        } else {
          if (!span.hasAttribute("data-feedflix-original-display")) {
            span.setAttribute("data-feedflix-original-display", span.style.display || "");
          }
          span.style.display = "none";
        }
      });
      return;
    }

    // === CASE 2: Contains an <a> child (channel name link) ===
    const innerA = element.querySelector("a");
    if (innerA && innerA.textContent.trim().length > 0) {
      if (!innerA.hasAttribute("data-feedflix-original-text")) {
        innerA.setAttribute("data-feedflix-original-text", innerA.textContent || "");
      }
      innerA.textContent = newText;
      return;
    }

    // === CASE 3: Leaf element (title, etc.) — set directly ===
    if (!element.hasAttribute("data-feedflix-original-text")) {
      element.setAttribute("data-feedflix-original-text", element.textContent || "");
    }
    element.textContent = newText;
  },

  /**
   * Tìm thẻ chứa Tiêu đề video (hoàn toàn class-free, sử dụng tag/ID/href semantic fallback và Shadow DOM traversal)
   */
  findTitleElement(card) {
    if (!card) return null;
    const sel = this.getSelectors();
    const allElements = this.flattenDOM(card);
    
    // 1. Lục soát trong allElements (bao gồm cả các phần tử ẩn sâu trong Shadow DOM)
    let titleEl = allElements.find(el => 
      el.id === "video-title" || 
      el.id === "video-title-link" ||
      el.classList.contains("yt-lockup-metadata-view-model-title")
    );
    
    // 2. Fallback dùng querySelector truyền thống trước
    if (!titleEl) {
      titleEl = card.querySelector(sel.title) || 
                (window.YOUTUBE_SELECTORS.fallback && card.querySelector(window.YOUTUBE_SELECTORS.fallback.title));
    }
    
    // 3. Fallback tìm thẻ A xem video
    if (!titleEl) {
      const allLinks = allElements.filter(el => el.tagName === "A");
      titleEl = allLinks.find(a => 
        a.href && (a.href.includes("watch?v=") || a.href.includes("/shorts/")) && 
        a.textContent.trim().length > 5 && 
        !a.querySelector("img")
      );
    }
    
    return titleEl;
  },

  /**
   * Tìm thẻ chứa Tên kênh (hoàn toàn class-free, sử dụng tag/ID/href semantic fallback và Shadow DOM traversal)
   */
  findChannelElement(card) {
    if (!card) return null;
    const sel = this.getSelectors();
    const allElements = this.flattenDOM(card);
    
    // Helper: check phần tử có HIỂN THỊ không (không nằm trong parent bị hidden)
    const isVisibleInCard = (el) => {
      let node = el.parentElement;
      while (node && node !== card) {
        if (node.hidden || node.hasAttribute("hidden")) return false;
        node = node.parentElement;
      }
      return true;
    };
    
    // 1. Tìm TẤT CẢ ytd-channel-name containers, chọn cái HIỂN THỊ
    const channelContainers = allElements.filter(el => el.tagName === "YTD-CHANNEL-NAME");
    const visibleContainer = channelContainers.find(el => isVisibleInCard(el)) || channelContainers[0];
    
    // 2. Khoan sâu vào container hiển thị để tìm phần tử lá chứa text
    if (visibleContainer) {
      const innerElements = this.flattenDOM(visibleContainer);
      
      // Ưu tiên: yt-formatted-string bên trong có text
      const ytfEl = innerElements.find(el => 
        el.tagName === "YT-FORMATTED-STRING" && 
        el !== visibleContainer && 
        el.textContent.trim().length > 0
      );
      if (ytfEl) return ytfEl;
      
      // Fallback: thẻ A bên trong có text (link tới channel)
      const anchorEl = innerElements.find(el => 
        el.tagName === "A" && 
        el !== visibleContainer && 
        el.textContent.trim().length > 0 &&
        !el.querySelector("img")
      );
      if (anchorEl) return anchorEl;
      
      return visibleContainer;
    }
    
    // 3. Fallback: tìm yt-formatted-string thuộc class ytd-channel-name (ưu tiên visible)
    let channelEl = allElements.find(el => 
      el.tagName === "YT-FORMATTED-STRING" && el.classList.contains("ytd-channel-name") && isVisibleInCard(el)
    );
    
    // 4. Fallback dùng querySelector truyền thống
    if (!channelEl) {
      channelEl = card.querySelector(sel.channelName) || 
                  (window.YOUTUBE_SELECTORS.fallback && card.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName));
    }
    
    // 5. Fallback tìm thẻ A trỏ tới profile kênh (ưu tiên visible)
    if (!channelEl) {
      const allLinks = allElements.filter(el => el.tagName === "A");
      channelEl = allLinks.find(a => 
        a.href && (a.href.includes("/@") || a.href.includes("/channel/") || a.href.includes("/user/") || a.href.includes("/c/")) &&
        a.textContent.trim().length > 0 && isVisibleInCard(a)
      );
    }
    
    return channelEl;
  },

  /**
   * Tìm thẻ chứa Mô tả video (hoàn toàn class-free, sử dụng tag/ID/href/length semantic fallback và Shadow DOM traversal)
   */
  findDescriptionElement(card, titleEl, channelEl) {
    if (!card) return null;
    const allElements = this.flattenDOM(card);
    
    // Helper: check phần tử có HIỂN THỊ không
    const isVisibleInCard = (el) => {
      let node = el;
      while (node && node !== card) {
        if (node.hidden || node.hasAttribute("hidden") || node.hasAttribute("is-empty")) return false;
        node = node.parentElement;
      }
      return true;
    };
    
    // 1. Trang search: tìm metadata-snippet-text HIỂN THỊ (description snippet thực tế)
    const snippetEl = allElements.find(el => 
      el.tagName === "YT-FORMATTED-STRING" &&
      el.classList.contains("metadata-snippet-text") &&
      isVisibleInCard(el)
    );
    if (snippetEl) return snippetEl;
    
    // 2. Tìm #description-text hoặc #metadata-snippet HIỂN THỊ (bỏ qua hidden/empty)
    const descContainer = allElements.find(el => 
      (el.id === "description-text" || el.id === "metadata-snippet") &&
      isVisibleInCard(el)
    );
    
    if (descContainer) {
      const innerElements = this.flattenDOM(descContainer);
      const ytfEl = innerElements.find(el => 
        el.tagName === "YT-FORMATTED-STRING" && el !== descContainer
      );
      if (ytfEl) return ytfEl;
      if (descContainer.tagName === "YT-FORMATTED-STRING") return descContainer;
      return descContainer;
    }
    
    // 3. Tìm metadata-snippet-container > yt-formatted-string
    const snippetContainer = card.querySelector(".metadata-snippet-container");
    if (snippetContainer) {
      // Tìm yt-formatted-string HIỂN THỊ bên trong (bỏ qua cái trong <a hidden>)
      const ytfs = Array.from(snippetContainer.querySelectorAll("yt-formatted-string"));
      const visibleYtf = ytfs.find(el => isVisibleInCard(el));
      if (visibleYtf) return visibleYtf;
    }
    
    // 4. Fallback dùng querySelector truyền thống
    let descEl = card.querySelector("#description-text:not([hidden]) yt-formatted-string") ||
                 card.querySelector("#description-text:not([hidden])") ||
                 card.querySelector("#metadata-snippet:not([hidden]) yt-formatted-string") ||
                 card.querySelector("#metadata-snippet:not([hidden])");
    if (descEl) {
      if (descEl.tagName !== "YT-FORMATTED-STRING") {
        const inner = descEl.querySelector("yt-formatted-string");
        if (inner) return inner;
      }
      return descEl;
    }
                 
    // 5. Fallback tìm theo đặc trưng văn bản HIỂN THỊ
    descEl = allElements.find(el => {
      const text = el.textContent.trim();
      const tagName = el.tagName;
      return (tagName === "YT-FORMATTED-STRING" || tagName === "SPAN" || tagName === "DIV") &&
             text.length > 25 && 
             el !== titleEl && 
             !titleEl?.contains(el) && 
             el !== channelEl && 
             !channelEl?.contains(el) &&
             isVisibleInCard(el);
    });
    
    return descEl;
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

    // 4. THAY THẾ TITLE
    const titleEl = this.findTitleElement(cardElement);
    if (titleEl && mockupData.title) {
      this.forceTextUpdate(titleEl, mockupData.title);
      console.log(`[FeedFlix Debug] Title Swap SUCCESS: set title to "${mockupData.title}"`);
    }

    // 5. THAY THẾ CHANNEL NAME
    const channelEl = this.findChannelElement(cardElement);
    if (mockupData.channelName) {
      console.log("[FeedFlix Debug] Channel Swap Lookup:", {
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

      if (channelEl) {
        this.forceTextUpdate(channelEl, mockupData.channelName);
        console.log(`[FeedFlix Debug] Channel Swap SUCCESS: set channelName to "${mockupData.channelName}"`);
      }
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
    // 7. THAY THẾ DESCRIPTION (trang search mới có description snippet)
    if (mockupData.description && window.location.href.includes("/results")) {
      const descEl = this.findDescriptionElement(cardElement, titleEl, channelEl);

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
        // CSS line-clamp: truncate tự nhiên với "..." giống YouTube
        descEl.style.display = "-webkit-box";
        descEl.style.webkitLineClamp = "1";
        descEl.style.webkitBoxOrient = "vertical";
        descEl.style.overflow = "hidden";
        descEl.style.maxHeight = "";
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

    // Disconnect tất cả Polymer MutationObserver guards
    document.querySelectorAll("yt-formatted-string").forEach(el => {
      if (el._feedflixGuard) {
        try { el._feedflixGuard.disconnect(); } catch(e) {}
        delete el._feedflixGuard;
      }
    });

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

    // Để khôi phục triệt để các thuộc tính text, runs của Polymer xuyên Shadow DOM,
    // ta tìm tất cả các thẻ video cards và duyệt phẳng toàn bộ các phần tử con bên trong.
    const cards = this.findVideoCards();
    cards.forEach(card => {
      const allElements = this.flattenDOM(card);
      allElements.forEach(el => {
        // Khôi phục text
        if (el.hasAttribute("data-feedflix-original-text")) {
          el.textContent = el.getAttribute("data-feedflix-original-text");
          el.removeAttribute("data-feedflix-original-text");
          
          if (el.hasAttribute("data-feedflix-original-text-attr")) {
            el.setAttribute("text", el.getAttribute("data-feedflix-original-text-attr"));
            el.removeAttribute("data-feedflix-original-text-attr");
          }
          try {
            if ('text' in el) {
              el.text = el.textContent;
            }
          } catch(e) {}
        }
        
        // Khôi phục runs
        if (el.hasAttribute("data-feedflix-original-runs")) {
          try {
            const originalRuns = JSON.parse(el.getAttribute("data-feedflix-original-runs"));
            el.runs = originalRuns;
          } catch(e) {}
          el.removeAttribute("data-feedflix-original-runs");
        }

        // Khôi phục title attribute
        if (el.hasAttribute("data-feedflix-original-title-attr")) {
          el.setAttribute("title", el.getAttribute("data-feedflix-original-title-attr"));
          el.removeAttribute("data-feedflix-original-title-attr");
        }
      });
    });

    // Fallback bổ sung cho các phần tử ngoài card nếu có
    const extraSwappedTexts = document.querySelectorAll("[data-feedflix-original-text]");
    extraSwappedTexts.forEach(el => {
      el.textContent = el.getAttribute("data-feedflix-original-text");
      el.removeAttribute("data-feedflix-original-text");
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

    // Khôi phục spans bị ẩn (do multi-span description handling)
    document.querySelectorAll("[data-feedflix-original-display]").forEach(span => {
      span.style.display = span.getAttribute("data-feedflix-original-display") || "";
      span.removeAttribute("data-feedflix-original-display");
    });

    // Khôi phục CSS line-clamp trên description elements
    document.querySelectorAll(".metadata-snippet-text").forEach(el => {
      el.style.display = "";
      el.style.webkitLineClamp = "";
      el.style.webkitBoxOrient = "";
      el.style.overflow = "";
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

        const titleEl = this.findTitleElement(card);
        const channelEl = this.findChannelElement(card);
        const descEl = this.findDescriptionElement(card, titleEl, channelEl);
        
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
