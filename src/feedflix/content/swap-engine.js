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
   * Đệ quy sâu qua cả Light DOM và Shadow DOM để thu thập tất cả các phần tử IMG
   */
  findAllImagesDeep(element, list = []) {
    if (!element) return list;

    if (element.tagName === "IMG") {
      list.push(element);
    }

    // 1. Duyệt qua Shadow DOM nếu có
    if (element.shadowRoot) {
      this.findAllImagesDeep(element.shadowRoot, list);
    }

    // 2. Duyệt qua con trong Light DOM
    if (element.children) {
      for (let i = 0; i < element.children.length; i++) {
        this.findAllImagesDeep(element.children[i], list);
      }
    }

    // 3. Duyệt qua childNodes cho các DocumentFragment của Shadow DOM
    if (element.childNodes) {
      for (let i = 0; i < element.childNodes.length; i++) {
        const node = element.childNodes[i];
        if (node.nodeType === Node.ELEMENT_NODE) {
          this.findAllImagesDeep(node, list);
        }
      }
    }

    return list;
  },

  /**
   * Tìm kiếm thẻ IMG đệ quy, đi xuyên qua mọi ranh giới Shadow DOM lồng nhau
   */
  findImage(element) {
    if (!element) return null;
    const images = this.findAllImagesDeep(element);
    if (images.length === 0) return null;

    // Ưu tiên các ảnh chuẩn của YouTube (có id='img', class chứa yt-core-image, hoặc src có thực tế)
    const preferred = images.find(img => 
      img.id === "img" || 
      img.className.includes("yt-core-image") || 
      (img.src && (img.src.startsWith("http") || img.src.startsWith("data:")))
    );

    return preferred || images[0];
  },

  /**
   * Tìm các thẻ metadata chứa Views và Upload Time cực kỳ vững chắc bằng nhiều tầng fallback
   */
  findMetadataSpans(card) {
    if (!card) return [];
    
    const sel = this.getSelectors();
    
    // Tầng 1: Sử dụng selector cấu hình chuẩn
    let spans = card.querySelectorAll(sel.metadataLine);
    if (spans && spans.length > 0) {
      return Array.from(spans);
    }

    // Tầng 2: Tìm theo container ID #metadata-line
    const metaLine = card.querySelector("#metadata-line");
    if (metaLine) {
      const lineSpans = metaLine.querySelectorAll("span, .inline-metadata-item");
      if (lineSpans && lineSpans.length > 0) {
        return Array.from(lineSpans);
      }
    }

    // Tầng 3: Tìm theo thẻ ytd-video-meta-block
    const metaBlock = card.querySelector("ytd-video-meta-block");
    if (metaBlock) {
      const blockSpans = metaBlock.querySelectorAll("#metadata-line span, .inline-metadata-item");
      if (blockSpans && blockSpans.length > 0) {
        return Array.from(blockSpans);
      }
    }

    // Tầng 4: Tìm toàn bộ span chứa text metadata đặc thù
    const allSpans = card.querySelectorAll("span");
    const matched = [];
    allSpans.forEach(span => {
      const text = span.textContent || "";
      if (
        text.includes("views") || 
        text.includes("view") || 
        text.includes("lượt xem") || 
        text.includes("trước") || 
        text.includes("ago") || 
        text.includes("stream") || 
        text.includes("phát")
      ) {
        matched.push(span);
      }
    });

    if (matched.length > 0) {
      return matched;
    }

    return [];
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
   * Thay thế (Swap) trực tiếp nội dung trên DOM gốc của YouTube để giữ 100% độ trung thực (font-size, CSS, theme).
   */
  injectShadowOverlay(cardElement, mockupData, targetIndex) {
    if (!cardElement) return false;

    const sel = this.getSelectors();

    // 1. Cập nhật persistent highlight của card được chọn
    this.selectedTargetIndex = targetIndex;
    this.applySelectedHighlight();

    // 2. Thay thế Thumbnail Image
    const thumbContainer = cardElement.querySelector(sel.thumbnailContainer);
    if (thumbContainer) {
      const img = this.findImage(thumbContainer);
      if (img) {
        // Lưu trữ ảnh gốc của img
        if (!img.hasAttribute("data-feedflix-original-src")) {
          img.setAttribute("data-feedflix-original-src", img.getAttribute("src") || img.src || "");
        }
        if (img.hasAttribute("srcset") && !img.hasAttribute("data-feedflix-original-srcset")) {
          img.setAttribute("data-feedflix-original-srcset", img.getAttribute("srcset") || img.srcset || "");
        }

        // Ghi đè thumbnail nháp
        img.src = mockupData.thumbnail;
        if (img.srcset) {
          img.removeAttribute("srcset");
        }

        // ĐỐI PHÓ POLYMER & LAZY LOADING: Walk up và lưu/ghi đè thuộc tính & thuộc tính JS của phần tử cha
        let parent = img.parentElement;
        while (parent && parent !== thumbContainer) {
          // Lưu original src của parent nếu chưa lưu
          if (parent.hasAttribute && parent.hasAttribute("src") && !parent.hasAttribute("data-feedflix-original-src")) {
            parent.setAttribute("data-feedflix-original-src", parent.getAttribute("src") || "");
          }
          if (parent.hasAttribute && parent.hasAttribute("srcset") && !parent.hasAttribute("data-feedflix-original-srcset")) {
            parent.setAttribute("data-feedflix-original-srcset", parent.getAttribute("srcset") || "");
          }
          if (parent.src !== undefined && !parent.hasAttribute("data-feedflix-original-src-prop")) {
            parent.setAttribute("data-feedflix-original-src-prop", parent.src || "");
          }

          // Ghi đè mockup lên parent
          if (parent.setAttribute) {
            if (parent.hasAttribute && parent.hasAttribute("src")) {
              parent.setAttribute("src", mockupData.thumbnail);
            }
            if (parent.hasAttribute && parent.hasAttribute("srcset")) {
              parent.removeAttribute("srcset");
            }
          }
          if (parent.src !== undefined) {
            parent.src = mockupData.thumbnail;
          }
          parent = parent.parentElement;
        }
      }

      // 3. Inject FEEDFLIX SANDBOX Badge
      let badge = thumbContainer.querySelector(".feedflix-badge");
      if (!badge) {
        badge = document.createElement("div");
        badge.className = "feedflix-badge";
        badge.textContent = chrome.i18n.getMessage("sandboxBadge") || "FeedFlix Sandbox";
        
        // Style badge cực kỳ premium đè lên góc thumbnail
        badge.style.position = "absolute";
        badge.style.top = "8px";
        badge.style.left = "8px";
        badge.style.background = "linear-gradient(135deg, #8b5cf6, #ec4899)";
        badge.style.color = "#ffffff";
        badge.style.fontSize = "10px";
        badge.style.fontWeight = "700";
        badge.style.padding = "3px 8px";
        badge.style.borderRadius = "6px";
        badge.style.border = "1px solid rgba(255, 255, 255, 0.2)";
        badge.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.3)";
        badge.style.textTransform = "uppercase";
        badge.style.letterSpacing = "0.05em";
        badge.style.zIndex = "10";
        badge.style.pointerEvents = "none";
        
        thumbContainer.style.position = "relative";
        thumbContainer.appendChild(badge);
      }
    }

    // 4. Thay thế Video Title
    const titleEl = cardElement.querySelector(sel.title) || 
                    (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.title));
    if (titleEl) {
      if (!titleEl.hasAttribute("data-feedflix-original-text")) {
        titleEl.setAttribute("data-feedflix-original-text", titleEl.textContent || "");
      }
      if (titleEl.hasAttribute("title") && !titleEl.hasAttribute("data-feedflix-original-title-attr")) {
        titleEl.setAttribute("data-feedflix-original-title-attr", titleEl.getAttribute("title") || "");
      }

      titleEl.textContent = mockupData.title || "Video Title Mockup";
      titleEl.setAttribute("title", mockupData.title || "Video Title Mockup");
    }

    // 5. Thay thế Channel Name
    const channelEl = cardElement.querySelector(sel.channelName) || 
                      (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelName));
    if (channelEl) {
      if (!channelEl.hasAttribute("data-feedflix-original-text")) {
        channelEl.setAttribute("data-feedflix-original-text", channelEl.textContent || "");
      }
      if (channelEl.hasAttribute("title") && !channelEl.hasAttribute("data-feedflix-original-title-attr")) {
        channelEl.setAttribute("data-feedflix-original-title-attr", channelEl.getAttribute("title") || "");
      }

      channelEl.textContent = mockupData.channelName || "Channel Name";
      channelEl.setAttribute("title", mockupData.channelName || "Channel Name");
    }

    // 6. Thay thế Channel Avatar
    const avatarImgContainer = cardElement.querySelector(sel.channelAvatar) || 
                               (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelAvatar));
    if (avatarImgContainer) {
      const avatarImg = avatarImgContainer.tagName === "IMG" ? avatarImgContainer : this.findImage(avatarImgContainer);
      if (avatarImg && mockupData.channelAvatar) {
        if (!avatarImg.hasAttribute("data-feedflix-original-src")) {
          avatarImg.setAttribute("data-feedflix-original-src", avatarImg.getAttribute("src") || avatarImg.src || "");
        }
        if (avatarImg.hasAttribute("srcset") && !avatarImg.hasAttribute("data-feedflix-original-srcset")) {
          avatarImg.setAttribute("data-feedflix-original-srcset", avatarImg.getAttribute("srcset") || avatarImg.srcset || "");
        }

        avatarImg.src = mockupData.channelAvatar;
        if (avatarImg.srcset) {
          avatarImg.removeAttribute("srcset");
        }

        // ĐỐI PHÓ POLYMER & LAZY LOADING: Walk up và lưu/ghi đè thuộc tính & thuộc tính JS của phần tử cha
        let parent = avatarImg.parentElement;
        while (parent && parent !== avatarImgContainer) {
          if (parent.hasAttribute && parent.hasAttribute("src") && !parent.hasAttribute("data-feedflix-original-src")) {
            parent.setAttribute("data-feedflix-original-src", parent.getAttribute("src") || "");
          }
          if (parent.hasAttribute && parent.hasAttribute("srcset") && !parent.hasAttribute("data-feedflix-original-srcset")) {
            parent.setAttribute("data-feedflix-original-srcset", parent.getAttribute("srcset") || "");
          }
          if (parent.src !== undefined && !parent.hasAttribute("data-feedflix-original-src-prop")) {
            parent.setAttribute("data-feedflix-original-src-prop", parent.src || "");
          }

          if (parent.setAttribute) {
            if (parent.hasAttribute && parent.hasAttribute("src")) {
              parent.setAttribute("src", mockupData.channelAvatar);
            }
            if (parent.hasAttribute && parent.hasAttribute("srcset")) {
              parent.removeAttribute("srcset");
            }
          }
          if (parent.src !== undefined) {
            parent.src = mockupData.channelAvatar;
          }
          parent = parent.parentElement;
        }
      }
    }

    // 7. Thay thế Views & Upload Time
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

    this.activeMockup = {
      targetIndex,
      mockupData,
      selectors: this.getSelectors()
    };

    this.startDOMObserver();
    return true;
  },

  /**
   * Khôi phục toàn bộ Feed YouTube về trạng thái nguyên bản
   */
  resetFeed() {
    this.stopDOMObserver();
    this.activeMockup = null;
    this.selectedTargetIndex = null;

    const cards = this.findVideoCards();
    cards.forEach(cardElement => {
      cardElement.classList.remove("feedflix-selected-card");
      cardElement.removeAttribute("data-feedflix-swapped");

      const sel = this.getSelectors();

      // Khôi phục Thumbnail & Gỡ Badge & Khôi phục parents
      const thumbContainer = cardElement.querySelector(sel.thumbnailContainer);
      if (thumbContainer) {
        const img = this.findImage(thumbContainer);
        if (img) {
          if (img.hasAttribute("data-feedflix-original-src")) {
            img.src = img.getAttribute("data-feedflix-original-src");
            img.removeAttribute("data-feedflix-original-src");
          }
          if (img.hasAttribute("data-feedflix-original-srcset")) {
            img.srcset = img.getAttribute("data-feedflix-original-srcset");
            img.removeAttribute("data-feedflix-original-srcset");
          }

          // Khôi phục thuộc tính & thuộc tính JS của các parent
          let parent = img.parentElement;
          while (parent && parent !== thumbContainer) {
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-src")) {
              parent.setAttribute("src", parent.getAttribute("data-feedflix-original-src"));
              parent.removeAttribute("data-feedflix-original-src");
            }
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-srcset")) {
              parent.setAttribute("srcset", parent.getAttribute("data-feedflix-original-srcset"));
              parent.removeAttribute("data-feedflix-original-srcset");
            }
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-src-prop")) {
              parent.src = parent.getAttribute("data-feedflix-original-src-prop");
              parent.removeAttribute("data-feedflix-original-src-prop");
            }
            parent = parent.parentElement;
          }
        }
        const badge = thumbContainer.querySelector(".feedflix-badge");
        if (badge) badge.remove();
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

      // Khôi phục Channel Avatar & Khôi phục parents
      const avatarImgContainer = cardElement.querySelector(sel.channelAvatar) || 
                                 (window.YOUTUBE_SELECTORS.fallback && cardElement.querySelector(window.YOUTUBE_SELECTORS.fallback.channelAvatar));
      if (avatarImgContainer) {
        const avatarImg = avatarImgContainer.tagName === "IMG" ? avatarImgContainer : this.findImage(avatarImgContainer);
        if (avatarImg) {
          if (avatarImg.hasAttribute("data-feedflix-original-src")) {
            avatarImg.src = avatarImg.getAttribute("data-feedflix-original-src");
            avatarImg.removeAttribute("data-feedflix-original-src");
          }
          if (avatarImg.hasAttribute("data-feedflix-original-srcset")) {
            avatarImg.srcset = avatarImg.getAttribute("data-feedflix-original-srcset");
            avatarImg.removeAttribute("data-feedflix-original-srcset");
          }

          // Khôi phục parent elements
          let parent = avatarImg.parentElement;
          while (parent && parent !== avatarImgContainer) {
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-src")) {
              parent.setAttribute("src", parent.getAttribute("data-feedflix-original-src"));
              parent.removeAttribute("data-feedflix-original-src");
            }
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-srcset")) {
              parent.setAttribute("srcset", parent.getAttribute("data-feedflix-original-srcset"));
              parent.removeAttribute("data-feedflix-original-srcset");
            }
            if (parent.hasAttribute && parent.hasAttribute("data-feedflix-original-src-prop")) {
              parent.src = parent.getAttribute("data-feedflix-original-src-prop");
              parent.removeAttribute("data-feedflix-original-src-prop");
            }
            parent = parent.parentElement;
          }
        }
      }

      // Khôi phục Metadata Spans bằng helper robust mới
      const spans = this.findMetadataSpans(cardElement);
      if (spans.length >= 1) {
        const viewsSpan = spans[0];
        if (viewsSpan.hasAttribute("data-feedflix-original-text")) {
          viewsSpan.textContent = viewsSpan.getAttribute("data-feedflix-original-text");
          viewsSpan.removeAttribute("data-feedflix-original-text");
        }
      }
      if (spans.length >= 2) {
        const timeSpan = spans[1];
        if (timeSpan.hasAttribute("data-feedflix-original-text")) {
          timeSpan.textContent = timeSpan.getAttribute("data-feedflix-original-text");
          timeSpan.removeAttribute("data-feedflix-original-text");
        }
      }
    });

    // Fallback dọn dẹp các Shadow DOM cũ nếu có chạy song song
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

      // 2. Bảo vệ nội dung đã thay thế chống re-render của Polymer
      if (this.activeMockup) {
        const { targetIndex, mockupData } = this.activeMockup;
        const cards = this.findVideoCards();
        const targetCard = cards[targetIndex];

        if (targetCard) {
          const sel = this.getSelectors();
          const thumbContainer = targetCard.querySelector(sel.thumbnailContainer);
          const img = thumbContainer ? this.findImage(thumbContainer) : null;
          
          // Kiểm tra xem thẻ đã bị Polymer / Lazy-loader ghi đè ảnh gốc hay chưa
          // (mockupData luôn chứa ảnh base64 bắt đầu bằng "data:", còn ảnh gốc của YouTube là URL http/https)
          const needsSwap = !targetCard.hasAttribute("data-feedflix-swapped") || 
                            (img && img.src && !img.src.startsWith("data:"));

          if (needsSwap) {
            console.log(`FeedFlix Observer: Re-swapping card on Polymer update at index #${targetIndex}...`);
            requestAnimationFrame(() => {
              this.injectShadowOverlay(targetCard, mockupData, targetIndex);
            });
          }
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
        
        const originalTitle = titleEl ? titleEl.textContent.trim() : "";
        const originalChannel = channelEl ? channelEl.textContent.trim() : "";

        // Trích xuất views và upload time nguyên bản của card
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
