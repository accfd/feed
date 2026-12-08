(() => {
  const STORAGE_KEY = "efdeyeee_feed_v2";
  const DB_NAME = "efdeyeee_feed_gallery";
  const DB_STORE = "posts";

  const RATIOS = {
    "4:5": { width: 1080, height: 1350, frameClass: "" },
    "3:4": { width: 1080, height: 1440, frameClass: "" },
    "1:1": { width: 1080, height: 1080, frameClass: "ratio-square" },
    "9:16": { width: 1080, height: 1920, frameClass: "ratio-story" },
  };

  const THEMES = {
    white: { bg: "#FFFFFF", text: "#141414", muted: "#525252", dark: false },
    paper: { bg: "#FAF9F6", text: "#1A1A1A", muted: "#5C5B57", dark: false },
    soft: { bg: "#F3F4F6", text: "#141414", muted: "#55585F", dark: false },
    dark: { bg: "#111111", text: "#F3F3F3", muted: "#A3A3A3", dark: true },
  };

  const SAMPLES = {
    short: "nanti kalo udh asing\nbaru tau rasanya",
    medium:
      "yes of course, ketika aku jatuh cinta aku tidak menilai dirinya tapii aku lebih dulu menanyakan pantaskah aku bersamanya atau tidak",
    long:
      'dulu mikirnya fall in love itu sesederhana "aku suka kamu, kamu suka aku, yaudah jalanin" but now... i think about everything. mindset, values, emotional, maturity, how she treats people, how she handles conflict, his ambition, his relationship with family, bahkan cara dia melihat masa depan. growing up is realizing that choosing partner is also choosing the kind of life you\'ll live',
  };

  const FONT_STACK =
    '"Arial Nova Light", "Arial Nova", "Helvetica Neue", "Inter", Arial, sans-serif';

  // Application State (calibrated 1:1 to @efdeyeee Canva template)
  const defaultState = {
    editingPostId: null,
    slides: [SAMPLES.short],
    activeSlide: 0,
    ratio: "4:5",
    theme: "white",
    align: "left",
    fontWeight: "300",
    autoSize: true,
    fontSize: 70,
    lineHeight: 1.25,
    marginPct: 11,
    showWatermark: true,
    wmWidth: 125,
    customLogoDataUrl: null,
    caption: "",
  };

  let state = loadState();
  let defaultWatermarkImg = null;
  let customWatermarkImg = null;
  let galleryItems = [];
  let galleryFilter = "all";
  let activeModalItem = null;
  let toastTimer = null;
  let dbPromise = null;

  // DOM Elements
  const studioView = document.getElementById("studioView");
  const galleryView = document.getElementById("galleryView");
  const viewTabs = document.querySelectorAll(".view-tab");
  const galleryCount = document.getElementById("galleryCount");

  const canvas = document.getElementById("quoteCanvas");
  const canvasFrame = document.getElementById("canvasFrame");
  const resolutionBadge = document.getElementById("resolutionBadge");
  const slideBar = document.getElementById("slideBar");

  const quoteInput = document.getElementById("quoteInput");
  const charCount = document.getElementById("charCount");
  const btnClearText = document.getElementById("btnClearText");

  const ratioGroup = document.getElementById("ratioGroup");
  const themeGroup = document.getElementById("themeGroup");
  const alignGroup = document.getElementById("alignGroup");
  const weightGroup = document.getElementById("weightGroup");

  const autoSizeToggle = document.getElementById("autoSizeToggle");
  const fontSizeSlider = document.getElementById("fontSizeSlider");
  const fontSizeValue = document.getElementById("fontSizeValue");
  const lineHeightSlider = document.getElementById("lineHeightSlider");
  const lineHeightValue = document.getElementById("lineHeightValue");
  const marginSlider = document.getElementById("marginSlider");
  const marginValue = document.getElementById("marginValue");

  const watermarkToggle = document.getElementById("watermarkToggle");
  const watermarkFields = document.getElementById("watermarkFields");
  const wmSizeSlider = document.getElementById("wmSizeSlider");
  const wmSizeValue = document.getElementById("wmSizeValue");
  const logoInput = document.getElementById("logoInput");
  const logoThumb = document.getElementById("logoThumb");
  const logoStatus = document.getElementById("logoStatus");
  const btnResetLogo = document.getElementById("btnResetLogo");

  const captionInput = document.getElementById("captionInput");
  const btnCopyCaption = document.getElementById("btnCopyCaption");

  const btnShare = document.getElementById("btnShare");
  const btnDownload = document.getElementById("btnDownload");
  const btnDownloadLabel = document.getElementById("btnDownloadLabel");
  const btnSaveGallery = document.getElementById("btnSaveGallery");
  const btnSaveGalleryLabel = document.getElementById("btnSaveGalleryLabel");
  const btnNewPost = document.getElementById("btnNewPost");

  const galleryGrid = document.getElementById("galleryGrid");
  const galleryEmpty = document.getElementById("galleryEmpty");
  const galleryFilterGroup = document.getElementById("galleryFilterGroup");
  const btnGoStudio = document.getElementById("btnGoStudio");

  const galleryModal = document.getElementById("galleryModal");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalMeta = document.getElementById("modalMeta");
  const modalImage = document.getElementById("modalImage");
  const modalBtnEdit = document.getElementById("modalBtnEdit");
  const modalBtnToggleStatus = document.getElementById("modalBtnToggleStatus");
  const modalBtnDownload = document.getElementById("modalBtnDownload");
  const modalBtnDelete = document.getElementById("modalBtnDelete");

  const toastEl = document.getElementById("toast");

  // --- IndexedDB Helpers for Local Gallery ---
  function openGalleryDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function dbGetAll() {
    const db = await openGalleryDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(item) {
    const db = await openGalleryDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDelete(id) {
    const db = await openGalleryDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --- State Persistence ---
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState, slides: [...defaultState.slides] };
      const parsed = JSON.parse(raw);
      const merged = { ...defaultState, ...parsed };
      if (!Array.isArray(merged.slides) || merged.slides.length === 0) {
        merged.slides = [SAMPLES.short];
      }
      merged.activeSlide = Math.min(
        Math.max(0, Number(merged.activeSlide) || 0),
        merged.slides.length - 1
      );
      merged.editingPostId = null;
      return merged;
    } catch {
      return { ...defaultState, slides: [...defaultState.slides] };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }

  // --- Typography & Canvas Renderer ---
  function getFontSpec(sizePx, customWeight) {
    const weight = (customWeight || state.fontWeight) === "400" ? "400" : "300";
    if (weight === "400") {
      return `400 ${sizePx}px "Arial Nova", "Helvetica Neue", "Inter", Arial, sans-serif`;
    }
    return `300 ${sizePx}px ${FONT_STACK}`;
  }

  function wrapTextLines(context, text, maxWidth) {
    const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
    const lines = [];

    for (const para of paragraphs) {
      if (para.trim() === "") {
        lines.push("");
        continue;
      }

      const words = para.split(/\s+/);
      let currentLine = "";

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (context.measureText(testLine).width <= maxWidth) {
          currentLine = testLine;
        } else {
          if (currentLine) {
            lines.push(currentLine);
          }
          if (context.measureText(word).width > maxWidth) {
            let chunk = "";
            for (const ch of word) {
              if (context.measureText(chunk + ch).width > maxWidth && chunk) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            currentLine = chunk;
          } else {
            currentLine = word;
          }
        }
      }

      if (currentLine) {
        lines.push(currentLine);
      }
    }

    return lines;
  }

  function computeAutoFontSize(context, text, maxWidth, maxHeight, lineHeightRatio, fontWeight) {
    const trimmed = text.trim();
    const len = trimmed.length;
    const explicitLines = trimmed.split("\n").length;

    let size;
    if (len <= 48 && explicitLines <= 2) {
      size = 70;
    } else if (len <= 95 && explicitLines <= 3) {
      size = 58;
    } else if (len <= 175) {
      size = 46;
    } else if (len <= 320) {
      size = 40;
    } else {
      size = 35;
    }

    while (size > 26) {
      context.font = getFontSpec(size, fontWeight);
      const lines = wrapTextLines(context, text, maxWidth);
      const totalHeight = lines.length * size * lineHeightRatio;
      if (totalHeight <= maxHeight) {
        return size;
      }
      size -= 2;
    }

    return 26;
  }

  function renderSlideToCanvas(targetCanvas, slideText, cfg = state) {
    const ratioSpec = RATIOS[cfg.ratio] || RATIOS["4:5"];
    const theme = THEMES[cfg.theme] || THEMES.white;
    const width = ratioSpec.width;
    const height = ratioSpec.height;

    if (targetCanvas.width !== width || targetCanvas.height !== height) {
      targetCanvas.width = width;
      targetCanvas.height = height;
    }

    const c = targetCanvas.getContext("2d");

    // 1. Solid background
    c.fillStyle = theme.bg;
    c.fillRect(0, 0, width, height);

    // 2. Quote text block
    const marginX = Math.round(width * ((cfg.marginPct || 11) / 100));
    const maxWidth = width - marginX * 2;
    const safeTop = cfg.ratio === "9:16" ? 200 : 110;
    const safeBottom = cfg.ratio === "9:16" ? 270 : 175;
    const maxTextHeight = height - safeTop - safeBottom;

    const textToDraw = slideText.trim() ? slideText : "tulis kata-kata kamu di sini...";
    const isPlaceholder = !slideText.trim();

    let fontSize = cfg.fontSize || 70;
    if (cfg.autoSize) {
      fontSize = computeAutoFontSize(
        c,
        textToDraw,
        maxWidth,
        maxTextHeight,
        cfg.lineHeight || 1.25,
        cfg.fontWeight
      );
    }

    c.font = getFontSpec(fontSize, cfg.fontWeight);
    c.fillStyle = isPlaceholder ? theme.muted : theme.text;
    c.globalAlpha = isPlaceholder ? 0.35 : 1;
    c.textBaseline = "top";
    c.textAlign = cfg.align === "center" ? "center" : "left";

    const lines = wrapTextLines(c, textToDraw, maxWidth);
    const lineHeightPx = fontSize * (cfg.lineHeight || 1.25);
    const totalHeight = lines.length * lineHeightPx - (lineHeightPx - fontSize);

    const startY = Math.round((height - totalHeight) / 2 - (cfg.ratio === "9:16" ? 30 : 18));
    const startX = cfg.align === "center" ? width / 2 : marginX;

    lines.forEach((line, idx) => {
      c.fillText(line, startX, startY + idx * lineHeightPx);
    });

    c.globalAlpha = 1;

    // 3. Official FDY Watermark
    if (cfg.showWatermark !== false) {
      drawWatermark(c, width, height, theme, cfg);
    }

    return fontSize;
  }

  function drawWatermark(c, width, height, theme, cfg = state) {
    const img = customWatermarkImg || defaultWatermarkImg;
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const drawW = Number(cfg.wmWidth) || 125;
    const aspect = img.naturalHeight / img.naturalWidth;
    const drawH = drawW * aspect;

    const bottomOffset = cfg.ratio === "9:16" ? 165 : 68;
    const x = Math.round((width - drawW) / 2);
    const y = Math.round(height - bottomOffset - drawH / 2);

    c.save();
    if (theme.dark) {
      const off = document.createElement("canvas");
      off.width = Math.ceil(drawW * 2);
      off.height = Math.ceil(drawH * 2);
      const oc = off.getContext("2d");
      oc.drawImage(img, 0, 0, off.width, off.height);
      oc.globalCompositeOperation = "source-in";
      oc.fillStyle = "#E5E5E5";
      oc.fillRect(0, 0, off.width, off.height);
      c.drawImage(off, x, y, drawW, drawH);
    } else {
      c.drawImage(img, x, y, drawW, drawH);
    }
    c.restore();
  }

  function createThumbnailDataUrl(cfg = state) {
    const full = document.createElement("canvas");
    renderSlideToCanvas(full, (cfg.slides && cfg.slides[0]) || "", cfg);
    const thumbW = 540;
    const thumbH = Math.round((full.height / full.width) * thumbW);
    const thumb = document.createElement("canvas");
    thumb.width = thumbW;
    thumb.height = thumbH;
    const tc = thumb.getContext("2d");
    tc.drawImage(full, 0, 0, thumbW, thumbH);
    return thumb.toDataURL("image/jpeg", 0.9);
  }

  function render() {
    const ratioSpec = RATIOS[state.ratio] || RATIOS["4:5"];
    resolutionBadge.textContent = `${ratioSpec.width} × ${ratioSpec.height} px`;
    canvasFrame.className = `canvas-frame ${ratioSpec.frameClass}`.trim();

    const currentText = state.slides[state.activeSlide] || "";
    const usedSize = renderSlideToCanvas(canvas, currentText);

    fontSizeValue.textContent = state.autoSize ? `Auto (${usedSize})` : `${state.fontSize}px`;
    charCount.textContent = `${currentText.length} karakter`;
    btnDownloadLabel.textContent =
      state.slides.length > 1 ? `Download (${state.slides.length} Slide)` : "Download PNG";
    btnSaveGalleryLabel.textContent = state.editingPostId ? "Update di Galeri" : "Simpan ke Galeri";
    btnNewPost.hidden = !state.editingPostId;
  }

  // --- Slides UI ---
  function renderSlideBar() {
    slideBar.innerHTML = "";
    state.slides.forEach((_, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `slide-tab${idx === state.activeSlide ? " active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === state.activeSlide));

      const label = document.createElement("span");
      label.textContent = `Slide ${idx + 1}`;
      btn.appendChild(label);

      if (state.slides.length > 1) {
        const rm = document.createElement("span");
        rm.className = "remove-slide";
        rm.textContent = "×";
        rm.title = `Hapus Slide ${idx + 1}`;
        rm.addEventListener("click", (e) => {
          e.stopPropagation();
          removeSlide(idx);
        });
        btn.appendChild(rm);
      }

      btn.addEventListener("click", () => {
        state.activeSlide = idx;
        quoteInput.value = state.slides[idx] || "";
        renderSlideBar();
        render();
        saveState();
      });

      slideBar.appendChild(btn);
    });

    if (state.slides.length < 10) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "slide-add-btn";
      addBtn.title = "Tambah slide carousel";
      addBtn.textContent = "+";
      addBtn.addEventListener("click", addSlide);
      slideBar.appendChild(addBtn);
    }
  }

  function addSlide() {
    if (state.slides.length >= 10) return;
    state.slides.push("");
    state.activeSlide = state.slides.length - 1;
    quoteInput.value = "";
    renderSlideBar();
    render();
    saveState();
    quoteInput.focus();
  }

  function removeSlide(idx) {
    if (state.slides.length <= 1) return;
    state.slides.splice(idx, 1);
    if (state.activeSlide >= state.slides.length) {
      state.activeSlide = state.slides.length - 1;
    }
    quoteInput.value = state.slides[state.activeSlide] || "";
    renderSlideBar();
    render();
    saveState();
  }

  function syncControlsFromState() {
    quoteInput.value = state.slides[state.activeSlide] || "";
    captionInput.value = state.caption || "";

    ratioGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ratio === state.ratio);
    });

    themeGroup.querySelectorAll(".swatch").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === state.theme);
    });

    alignGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.align === state.align);
    });

    weightGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.weight === state.fontWeight);
    });

    autoSizeToggle.checked = state.autoSize;
    fontSizeSlider.value = state.fontSize;
    fontSizeSlider.disabled = state.autoSize;

    lineHeightSlider.value = state.lineHeight;
    lineHeightValue.textContent = Number(state.lineHeight).toFixed(2);

    marginSlider.value = state.marginPct;
    marginValue.textContent = `${state.marginPct}%`;

    watermarkToggle.checked = state.showWatermark;
    watermarkFields.style.display = state.showWatermark ? "block" : "none";
    wmSizeSlider.value = state.wmWidth;
    wmSizeValue.textContent = `${state.wmWidth}px`;

    updateLogoPreviewUI();
    renderSlideBar();
  }

  function updateLogoPreviewUI() {
    if (state.customLogoDataUrl) {
      logoThumb.src = state.customLogoDataUrl;
      logoStatus.textContent = "Watermark custom tersimpan";
      btnResetLogo.hidden = false;
    } else {
      logoThumb.src = window.EFDEYEEE_WATERMARK_DATA_URL || "assets/watermark-fdy.png";
      logoStatus.textContent = "Watermark asli FDY";
      btnResetLogo.hidden = true;
    }
  }

  // --- Gallery Logic ---
  function switchView(viewName) {
    const isGallery = viewName === "gallery";
    studioView.hidden = isGallery;
    galleryView.hidden = !isGallery;
    viewTabs.forEach((tab) => {
      const active = tab.dataset.view === viewName;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    if (isGallery) {
      renderGallery();
    }
  }

  function formatShortDate(ts) {
    if (!ts) return "";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  }

  function getSnapshotSignature(snap) {
    return JSON.stringify({
      slides: snap.slides,
      ratio: snap.ratio,
      theme: snap.theme,
      align: snap.align,
      fontWeight: snap.fontWeight,
      autoSize: snap.autoSize,
      fontSize: snap.fontSize,
      lineHeight: snap.lineHeight,
      marginPct: snap.marginPct,
      showWatermark: snap.showWatermark,
      wmWidth: snap.wmWidth,
      caption: snap.caption,
    });
  }

  async function saveCurrentToGallery(silent = false) {
    const hasContent = state.slides.some((s) => (s || "").trim().length > 0);
    if (!hasContent) {
      if (!silent) showToast("Tulis kata-kata dulu sebelum disimpan.");
      return null;
    }

    try {
      const now = Date.now();
      const snapshot = {
        slides: [...state.slides],
        ratio: state.ratio,
        theme: state.theme,
        align: state.align,
        fontWeight: state.fontWeight,
        autoSize: state.autoSize,
        fontSize: state.fontSize,
        lineHeight: state.lineHeight,
        marginPct: state.marginPct,
        showWatermark: state.showWatermark,
        wmWidth: state.wmWidth,
        caption: state.caption,
      };

      // Only overwrite if user explicitly opened an item via "Edit di Studio"
      const existing = state.editingPostId
        ? galleryItems.find((it) => it.id === state.editingPostId)
        : null;

      // Avoid duplicate if clicking Download/Share/Save twice on the exact same unchanged design
      if (!existing && galleryItems.length > 0) {
        const latest = galleryItems[0];
        if (latest.snapshot && getSnapshotSignature(latest.snapshot) === getSnapshotSignature(snapshot)) {
          if (!silent) showToast("Desain ini sudah ada di Galeri.");
          return latest;
        }
      }

      const item = {
        id: existing ? existing.id : `post_${now}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
        status: existing ? existing.status : "draft",
        thumbnail: createThumbnailDataUrl(state),
        snapshot,
      };

      await dbPut(item);

      // Clear editingPostId after updating so next new quote saves as a separate item
      if (existing) {
        state.editingPostId = null;
        saveState();
      }

      await refreshGallery();
      render();

      if (!silent) {
        showToast(existing ? "Feed di galeri diperbarui!" : "Tersimpan sebagai feed baru di Galeri!");
      }
      return item;
    } catch {
      if (!silent) showToast("Gagal menyimpan ke galeri lokal.");
      return null;
    }
  }

  async function refreshGallery() {
    try {
      galleryItems = await dbGetAll();
    } catch {
      galleryItems = [];
    }
    galleryCount.textContent = String(galleryItems.length);
    if (!galleryView.hidden) {
      renderGallery();
    }
  }

  function renderGallery() {
    const filtered = galleryItems.filter((item) => {
      if (galleryFilter === "all") return true;
      return item.status === galleryFilter;
    });

    galleryGrid.innerHTML = "";
    if (filtered.length === 0) {
      galleryGrid.hidden = true;
      galleryEmpty.hidden = false;
      return;
    }

    galleryGrid.hidden = false;
    galleryEmpty.hidden = true;

    filtered.forEach((item) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "ig-grid-item";

      const img = document.createElement("img");
      img.src = item.thumbnail;
      img.alt = (item.snapshot && item.snapshot.slides && item.snapshot.slides[0]) || "Quote";
      img.loading = "lazy";
      card.appendChild(img);

      const badge = document.createElement("span");
      badge.className = `ig-badge${item.status === "posted" ? " posted" : ""}`;
      badge.textContent = item.status === "posted" ? "Sudah Post" : "Draft";
      card.appendChild(badge);

      const slideCount = (item.snapshot && item.snapshot.slides && item.snapshot.slides.length) || 1;
      if (slideCount > 1) {
        const sBadge = document.createElement("span");
        sBadge.className = "ig-slide-badge";
        sBadge.textContent = `${slideCount} slide`;
        card.appendChild(sBadge);
      }

      card.addEventListener("click", () => openGalleryModal(item));
      galleryGrid.appendChild(card);
    });
  }

  function openGalleryModal(item) {
    activeModalItem = item;
    const slides = (item.snapshot && item.snapshot.slides) || [""];
    const previewTitle = (slides[0] || "Tanpa teks").replace(/\s+/g, " ").trim();
    modalTitle.textContent =
      previewTitle.length > 42 ? previewTitle.slice(0, 42) + "…" : previewTitle;
    modalMeta.textContent = `${item.status === "posted" ? "Sudah Post" : "Draft"} · ${
      (item.snapshot && item.snapshot.ratio) || "4:5"
    } · ${formatShortDate(item.updatedAt)}`;
    modalImage.src = item.thumbnail;
    modalBtnToggleStatus.textContent =
      item.status === "posted" ? "Kembalikan ke Draft" : "Tandai Sudah Post";
    galleryModal.hidden = false;
  }

  function closeGalleryModal() {
    galleryModal.hidden = true;
    activeModalItem = null;
  }

  // --- Export Helpers ---
  function makeTimestamp() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return (
      now.getFullYear() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      "-" +
      pad(now.getHours()) +
      pad(now.getMinutes())
    );
  }

  function canvasToBlob(targetCanvas) {
    return new Promise((resolve) => {
      targetCanvas.toBlob((blob) => resolve(blob), "image/png", 1.0);
    });
  }

  async function buildSlideFiles(cfg = state) {
    const ts = makeTimestamp();
    const files = [];
    const offscreen = document.createElement("canvas");
    const slides = cfg.slides || [""];

    for (let i = 0; i < slides.length; i++) {
      renderSlideToCanvas(offscreen, slides[i] || "", cfg);
      const blob = await canvasToBlob(offscreen);
      const suffix = slides.length > 1 ? `-slide${i + 1}` : "";
      files.push(new File([blob], `efdeyeee-${ts}${suffix}.png`, { type: "image/png" }));
    }

    return files;
  }

  function downloadFile(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function copyCaptionQuietly(capText) {
    const cap = (capText !== undefined ? capText : state.caption || "").trim();
    if (!cap) return false;
    try {
      await navigator.clipboard.writeText(cap);
      return true;
    } catch {
      return false;
    }
  }

  // --- Event Listeners ---
  viewTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  btnGoStudio.addEventListener("click", () => switchView("studio"));

  galleryFilterGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    galleryFilter = btn.dataset.filter;
    galleryFilterGroup.querySelectorAll(".filter-pill").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderGallery();
  });

  btnCloseModal.addEventListener("click", closeGalleryModal);
  galleryModal.addEventListener("click", (e) => {
    if (e.target === galleryModal) closeGalleryModal();
  });

  modalBtnEdit.addEventListener("click", () => {
    if (!activeModalItem || !activeModalItem.snapshot) return;
    state = {
      ...state,
      ...activeModalItem.snapshot,
      slides: [...activeModalItem.snapshot.slides],
      activeSlide: 0,
      editingPostId: activeModalItem.id,
    };
    saveState();
    syncControlsFromState();
    render();
    closeGalleryModal();
    switchView("studio");
    showToast("Feed dimuat ke Studio.");
  });

  modalBtnToggleStatus.addEventListener("click", async () => {
    if (!activeModalItem) return;
    activeModalItem.status = activeModalItem.status === "posted" ? "draft" : "posted";
    await dbPut(activeModalItem);
    await refreshGallery();
    openGalleryModal(activeModalItem);
    showToast(
      activeModalItem.status === "posted"
        ? "Ditandai sebagai Sudah Post!"
        : "Dikembalikan ke Draft."
    );
  });

  modalBtnDownload.addEventListener("click", async () => {
    if (!activeModalItem || !activeModalItem.snapshot) return;
    const files = await buildSlideFiles(activeModalItem.snapshot);
    files.forEach((f, idx) => {
      setTimeout(() => downloadFile(f), idx * 180);
    });
    showToast("PNG HD berhasil disimpan!");
  });

  modalBtnDelete.addEventListener("click", async () => {
    if (!activeModalItem) return;
    const targetId = activeModalItem.id;
    await dbDelete(targetId);
    if (state.editingPostId === targetId) {
      state.editingPostId = null;
      saveState();
      render();
    }
    closeGalleryModal();
    await refreshGallery();
    showToast("Feed dihapus dari galeri.");
  });

  btnSaveGallery.addEventListener("click", () => saveCurrentToGallery(false));

  btnNewPost.addEventListener("click", () => {
    state.editingPostId = null;
    state.slides = [""];
    state.activeSlide = 0;
    state.caption = "";
    syncControlsFromState();
    render();
    saveState();
    quoteInput.focus();
    showToast("Kanvas baru siap ditulis!");
  });

  quoteInput.addEventListener("input", () => {
    state.slides[state.activeSlide] = quoteInput.value;
    render();
    saveState();
  });

  btnClearText.addEventListener("click", () => {
    state.slides[state.activeSlide] = "";
    quoteInput.value = "";
    render();
    saveState();
    quoteInput.focus();
  });

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sample = SAMPLES[btn.dataset.sample];
      if (!sample) return;
      state.slides[state.activeSlide] = sample;
      quoteInput.value = sample;
      render();
      saveState();
    });
  });

  ratioGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.ratio = btn.dataset.ratio;
    ratioGroup.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
    saveState();
  });

  themeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".swatch");
    if (!btn) return;
    state.theme = btn.dataset.theme;
    themeGroup.querySelectorAll(".swatch").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
    saveState();
  });

  alignGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.align = btn.dataset.align;
    alignGroup.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
    saveState();
  });

  weightGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.fontWeight = btn.dataset.weight;
    weightGroup.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
    saveState();
  });

  autoSizeToggle.addEventListener("change", () => {
    state.autoSize = autoSizeToggle.checked;
    fontSizeSlider.disabled = state.autoSize;
    render();
    saveState();
  });

  fontSizeSlider.addEventListener("input", () => {
    state.fontSize = Number(fontSizeSlider.value);
    render();
    saveState();
  });

  lineHeightSlider.addEventListener("input", () => {
    state.lineHeight = Number(lineHeightSlider.value);
    lineHeightValue.textContent = state.lineHeight.toFixed(2);
    render();
    saveState();
  });

  marginSlider.addEventListener("input", () => {
    state.marginPct = Number(marginSlider.value);
    marginValue.textContent = `${state.marginPct}%`;
    render();
    saveState();
  });

  watermarkToggle.addEventListener("change", () => {
    state.showWatermark = watermarkToggle.checked;
    watermarkFields.style.display = state.showWatermark ? "block" : "none";
    render();
    saveState();
  });

  wmSizeSlider.addEventListener("input", () => {
    state.wmWidth = Number(wmSizeSlider.value);
    wmSizeValue.textContent = `${state.wmWidth}px`;
    render();
    saveState();
  });

  logoInput.addEventListener("change", () => {
    const file = logoInput.files && logoInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result);
        customWatermarkImg = await loadImage(dataUrl);
        state.customLogoDataUrl = dataUrl;
        updateLogoPreviewUI();
        render();
        saveState();
        showToast("Watermark diperbarui!");
      } catch {
        showToast("Gagal memuat file watermark.");
      }
    };
    reader.readAsDataURL(file);
    logoInput.value = "";
  });

  btnResetLogo.addEventListener("click", () => {
    state.customLogoDataUrl = null;
    customWatermarkImg = null;
    updateLogoPreviewUI();
    render();
    saveState();
    showToast("Watermark dikembalikan ke asli FDY.");
  });

  captionInput.addEventListener("input", () => {
    state.caption = captionInput.value;
    saveState();
  });

  btnCopyCaption.addEventListener("click", async () => {
    const cap = (state.caption || "").trim();
    if (!cap) {
      showToast("Caption masih kosong.");
      return;
    }
    try {
      await navigator.clipboard.writeText(cap);
      showToast("Caption berhasil di-copy!");
    } catch {
      showToast("Gagal copy caption.");
    }
  });

  btnDownload.addEventListener("click", async () => {
    const files = await buildSlideFiles();
    files.forEach((f, idx) => {
      setTimeout(() => downloadFile(f), idx * 180);
    });
    await saveCurrentToGallery(true);
    const copied = await copyCaptionQuietly();
    showToast(
      copied
        ? "PNG HD tersimpan, masuk Galeri & caption ter-copy!"
        : `${files.length > 1 ? files.length + " gambar" : "PNG HD"} disimpan & masuk Galeri!`
    );
  });

  btnShare.addEventListener("click", async () => {
    const files = await buildSlideFiles();
    const caption = (state.caption || "").trim();
    await saveCurrentToGallery(true);
    const copied = await copyCaptionQuietly();

    if (navigator.canShare && navigator.canShare({ files })) {
      try {
        await navigator.share({
          files,
          title: "efdeyeee feed",
          text: caption || undefined,
        });
        showToast(
          copied
            ? "Dibuka ke menu Share (caption sudah ter-copy)!"
            : "Selesai dibagikan!"
        );
        return;
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
      }
    }

    files.forEach((f, idx) => {
      setTimeout(() => downloadFile(f), idx * 180);
    });
    showToast(
      copied
        ? "PNG disimpan & caption ter-copy. Buka di HP untuk Share langsung ke IG!"
        : "PNG disimpan. Buka di HP untuk Share langsung ke IG!"
    );
  });

  // Boot
  async function init() {
    syncControlsFromState();

    const defaultSrc = window.EFDEYEEE_WATERMARK_DATA_URL || "assets/watermark-fdy.png";
    const loaders = [
      loadImage(defaultSrc)
        .then((img) => {
          defaultWatermarkImg = img;
        })
        .catch(() => {}),
    ];

    if (state.customLogoDataUrl) {
      loaders.push(
        loadImage(state.customLogoDataUrl)
          .then((img) => {
            customWatermarkImg = img;
          })
          .catch(() => {
            state.customLogoDataUrl = null;
            customWatermarkImg = null;
            updateLogoPreviewUI();
          })
      );
    }

    await Promise.allSettled([
      ...loaders,
      document.fonts ? document.fonts.ready : Promise.resolve(),
      refreshGallery(),
    ]);

    render();
  }

  // --- PWA Registration & Install Prompt ---
  const btnInstallApp = document.getElementById("btnInstallApp");
  let deferredInstallPrompt = null;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstallApp) btnInstallApp.hidden = false;
  });

  if (btnInstallApp) {
    btnInstallApp.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      btnInstallApp.hidden = true;
      if (choice && choice.outcome === "accepted") {
        showToast("Aplikasi feed terpasang di layar utama!");
      }
    });
  }

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (btnInstallApp) btnInstallApp.hidden = true;
  });

  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  init();
})();
