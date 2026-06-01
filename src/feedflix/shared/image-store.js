/**
 * FeedFlix Image Store
 * Quản lý việc lưu trữ ảnh (thumbnails, avatars) dưới dạng Blobs trong IndexedDB
 * Giúp vượt giới hạn 10MB của chrome.storage.local
 */

const FeedFlixImageStore = {
  db: null,
  activeUrls: new Set(),

  /**
   * Khởi tạo kết nối IndexedDB
   */
  init() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('feedflix-images', 1);
      
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('images')) {
          db.createObjectStore('images', { keyPath: 'imageId' });
        }
      };

      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };

      request.onerror = (e) => {
        console.error('IndexedDB open error:', e.target.error);
        reject(e.target.error);
      };
    });
  },

  /**
   * Lưu Blob vào IndexedDB
   * @param {Blob} blob - Ảnh cần lưu
   * @param {string} [mime] - Kiểu mime (nếu không có sẽ lấy từ blob.type)
   * @returns {Promise<string>} Trả về ID duy nhất của ảnh
   */
  async save(blob, mime) {
    await this.init();
    const imageId = 'img_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    const item = {
      imageId,
      blob,
      mime: mime || blob.type,
      size: blob.size,
      createdAt: Date.now()
    };
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('images', 'readwrite');
      const store = tx.objectStore('images');
      const req = store.put(item);
      req.onsuccess = () => resolve(imageId);
      req.onerror = (e) => reject(e.target.error);
    });
  },

  /**
   * Lấy ảnh từ IndexedDB và tạo Blob URL để preview
   * @param {string} imageId - ID của ảnh
   * @returns {Promise<{blob: Blob, mime: string, url: string} | null>}
   */
  async get(imageId) {
    if (!imageId) return null;
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('images', 'readonly');
      const store = tx.objectStore('images');
      const req = store.get(imageId);
      req.onsuccess = () => {
        const item = req.result;
        if (!item) {
          resolve(null);
          return;
        }
        const url = URL.createObjectURL(item.blob);
        this.activeUrls.add(url);
        resolve({
          blob: item.blob,
          mime: item.mime,
          url: url
        });
      };
      req.onerror = (e) => reject(e.target.error);
    });
  },

  /**
   * Xóa ảnh từ IndexedDB
   * @param {string} imageId - ID của ảnh
   */
  async delete(imageId) {
    if (!imageId) return;
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('images', 'readwrite');
      const store = tx.objectStore('images');
      const req = store.delete(imageId);
      req.onsuccess = () => resolve();
      req.onerror = (e) => reject(e.target.error);
    });
  },

  /**
   * Lấy tất cả các keys (imageIds) trong IndexedDB
   * @returns {Promise<string[]>}
   */
  async getAllKeys() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('images', 'readonly');
      const store = tx.objectStore('images');
      const req = store.getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  },

  /**
   * Chuyển đổi Blob thành base64 string (dùng cho Chrome message passing)
   * @param {Blob} blob
   * @returns {Promise<string>}
   */
  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = (e) => reject(e.target.error);
      reader.readAsDataURL(blob);
    });
  },

  /**
   * Chuyển đổi base64 string thành Blob (dùng cho việc migrate dữ liệu cũ)
   * @param {string} base64Str
   * @returns {Blob}
   */
  base64ToBlob(base64Str) {
    if (!base64Str) return null;
    const parts = base64Str.split(';base64,');
    let mime = 'image/jpeg';
    let raw = base64Str;
    if (parts.length === 2) {
      mime = parts[0].split(':')[1];
      raw = parts[1];
    }
    const rawData = atob(raw);
    const uInt8Array = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      uInt8Array[i] = rawData.charCodeAt(i);
    }
    return new Blob([uInt8Array], { type: mime });
  },

  /**
   * Tải ảnh gốc từ IndexedDB về máy tính
   * @param {string} imageId - ID của ảnh
   * @param {string} filename - Tên file mong muốn
   */
  async download(imageId, filename = 'image.png') {
    const data = await this.get(imageId);
    if (!data) {
      console.error('Không tìm thấy ảnh để tải về:', imageId);
      return;
    }
    
    // Tự động điều chỉnh phần mở rộng file theo mime type gốc
    let extension = 'png';
    if (data.mime) {
      const match = data.mime.match(/image\/([a-zA-Z0-9]+)/);
      if (match) extension = match[1];
    }
    
    let finalFilename = filename;
    if (!filename.endsWith('.' + extension)) {
      const nameParts = filename.split('.');
      if (nameParts.length > 1) {
        nameParts[nameParts.length - 1] = extension;
        finalFilename = nameParts.join('.');
      } else {
        finalFilename = filename + '.' + extension;
      }
    }

    const a = document.createElement('a');
    a.href = data.url;
    a.download = finalFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  },

  /**
   * Giải phóng bộ nhớ của tất cả Blob URL được tạo ra
   */
  revokeAll() {
    for (const url of this.activeUrls) {
      URL.revokeObjectURL(url);
    }
    this.activeUrls.clear();
  }
};

window.FeedFlixImageStore = FeedFlixImageStore;
