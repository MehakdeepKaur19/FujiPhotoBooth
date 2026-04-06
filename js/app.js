import { CAMERA_META, DEFAULT_LOOKS } from './config.js';
import { PRESETS } from './presets.js';
import { STRIP_THEMES } from './themes.js';
import { addGrain, addHalation, addVignette } from './effects.js';
import { renderPhotoboothStrip } from './photobooth.js';
import { $, debounce, downloadCanvas } from './utils.js';

const state = {
  originalImages: [],
  currentPreset: 'fuji200',
  currentTheme: 'filmstrip',
  viewMode: 'after',
  splitPos: 0.5,
  looks: { ...DEFAULT_LOOKS },
  originalCanvases: [],
  processedCanvases: [],
  stripCanvas: document.createElement('canvas'),
  beforeStripCanvas: document.createElement('canvas'),
};

const uploadZone = $('upload-zone');
const uploadSlots = $('upload-slots');
const fileInput = $('file-input');
const editorEl = $('editor');
const previewCanvas = $('preview-canvas');
const loadingOv = $('loading-ov');
const intensityEl = $('intensity');
const intVal = $('int-val');
const grainEl = $('grain');
const grainVal = $('grain-val');
const downloadBtn = $('download-btn');
const resetBtn = $('reset-btn');
const toast = $('toast');
const canvasWrap = $('canvas-wrap');
const filmFrame = $('film-frame');
const dateStamp = $('date-stamp');
const activePresetName = $('active-preset-name');
const themeGrid = $('theme-grid');

let splitCanvas = null;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function updateInfoMeta() {
  const meta = CAMERA_META[state.currentPreset];
  $('info-iso').textContent = meta.iso;
  $('info-f').textContent = meta.f;
  $('info-shutter').textContent = meta.shutter;
  activePresetName.textContent = `${meta.name} · ${STRIP_THEMES[state.currentTheme].name}`;
}

function syncUploadSlots() {
  [...uploadSlots.children].forEach((slot, index) => {
    const image = state.originalImages[index];
    if (!image) {
      slot.className = 'upload-slot';
      slot.innerHTML = `<span>${index + 1}</span><small>Empty</small>`;
      return;
    }
    slot.className = 'upload-slot filled';
    slot.innerHTML = `<img src="${image.src}" alt="Selected photo ${index + 1}"/><small>Shot ${index + 1}</small>`;
  });
}

function updateFilmFrame() {
  filmFrame.classList.remove('show');
}

function updateDateStamp() {
  if (!state.looks.stamp || !state.originalImages.length) {
    dateStamp.textContent = '';
    dateStamp.classList.remove('show');
    return;
  }

  dateStamp.textContent = `${STRIP_THEMES[state.currentTheme].name.toUpperCase()} · 3 SHOT PHOTOBOOTH`;
  dateStamp.classList.add('show');
}

function buildSourceCanvases() {
  state.originalCanvases = [];
  state.processedCanvases = [];

  state.originalImages.forEach((image) => {
    const originalCanvas = document.createElement('canvas');
    originalCanvas.width = image.width;
    originalCanvas.height = image.height;
    const originalCtx = originalCanvas.getContext('2d');
    originalCtx.drawImage(image, 0, 0);
    state.originalCanvases.push(originalCanvas);

    const processedCanvas = document.createElement('canvas');
    processedCanvas.width = image.width;
    processedCanvas.height = image.height;
    const processedCtx = processedCanvas.getContext('2d');
    const imageData = originalCtx.getImageData(0, 0, image.width, image.height);
    PRESETS[state.currentPreset].apply(imageData, Number(intensityEl.value) / 100);
    processedCtx.putImageData(imageData, 0, 0);
    addGrain(processedCtx, image.width, image.height, Number(grainEl.value) / 100);
    if (state.looks.vignette) addVignette(processedCtx, image.width, image.height);
    if (state.looks.halation) addHalation(processedCtx, processedCanvas, image.width, image.height);
    state.processedCanvases.push(processedCanvas);
  });
}

function renderPreviewStrip() {
  renderPhotoboothStrip({
    outputCanvas: state.stripCanvas,
    sourceCanvases: state.processedCanvases,
    preset: state.currentPreset,
    includeFrame: state.looks.frame,
    includeStamp: state.looks.stamp,
    theme: state.currentTheme,
  });

  previewCanvas.width = state.stripCanvas.width;
  previewCanvas.height = state.stripCanvas.height;
  const previewCtx = previewCanvas.getContext('2d');
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  previewCtx.drawImage(state.stripCanvas, 0, 0);
}

function renderBeforeStrip() {
  renderPhotoboothStrip({
    outputCanvas: state.beforeStripCanvas,
    sourceCanvases: state.originalCanvases,
    preset: state.currentPreset,
    includeFrame: state.looks.frame,
    includeStamp: false,
    theme: state.currentTheme,
  });
}

function renderImage() {
  if (!state.originalImages.length) return;

  loadingOv.classList.add('show');
  window.setTimeout(() => {
    buildSourceCanvases();
    renderBeforeStrip();
    renderPreviewStrip();
    updateFilmFrame();
    updateDateStamp();
    $('info-size').textContent = `${state.stripCanvas.width}×${state.stripCanvas.height}`;
    loadingOv.classList.remove('show');

    if (state.viewMode === 'before') {
      previewCanvas.width = state.beforeStripCanvas.width;
      previewCanvas.height = state.beforeStripCanvas.height;
      previewCanvas.getContext('2d').drawImage(state.beforeStripCanvas, 0, 0);
    } else if (state.viewMode === 'split') {
      previewCanvas.style.display = 'none';
      drawSplit();
    }
  }, 60);
}

function buildSplit() {
  const old = canvasWrap.querySelector('.split-cv');
  if (old) old.remove();

  splitCanvas = document.createElement('canvas');
  splitCanvas.className = 'split-cv';
  const width = previewCanvas.clientWidth || previewCanvas.width || 420;
  const height = previewCanvas.clientHeight || previewCanvas.height || 720;
  splitCanvas.width = width;
  splitCanvas.height = height;
  splitCanvas.style.cssText = `position:absolute;inset:0;display:block;width:${width}px;height:${height}px;cursor:ew-resize;z-index:10`;
  canvasWrap.appendChild(splitCanvas);
  splitCanvas.addEventListener('mousedown', startDrag);
  splitCanvas.addEventListener('touchstart', startDrag, { passive: true });
  drawSplit();
}

function drawContain(ctx, canvas, width, height) {
  const scale = Math.min(width / canvas.width, height / canvas.height);
  const drawWidth = canvas.width * scale;
  const drawHeight = canvas.height * scale;
  const x = (width - drawWidth) / 2;
  const y = (height - drawHeight) / 2;
  ctx.drawImage(canvas, x, y, drawWidth, drawHeight);
  return { x, y, drawWidth, drawHeight };
}

function drawSplit() {
  if (!splitCanvas || !state.originalImages.length) return;

  if (!state.beforeStripCanvas.width || !state.stripCanvas.width) {
    buildSourceCanvases();
    renderBeforeStrip();
    renderPreviewStrip();
  }

  const ctx = splitCanvas.getContext('2d');
  const width = splitCanvas.width;
  const height = splitCanvas.height;
  ctx.clearRect(0, 0, width, height);

  const sx = Math.round(width * state.splitPos);
  const originalBounds = drawContain(ctx, state.beforeStripCanvas, width, height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(sx, 0, width - sx, height);
  ctx.clip();
  drawContain(ctx, state.stripCanvas, width, height);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, 0);
  ctx.lineTo(sx, height);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.beginPath();
  ctx.arc(sx, height / 2, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#666';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⟨⟩', sx, height / 2);

  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('RAW STRIP', Math.max(10, originalBounds.x + 10), 12);
  ctx.textAlign = 'right';
  ctx.fillText('FILM STRIP', width - 10, 12);
}

function startDrag(event) {
  if (!splitCanvas) return;

  const rect = splitCanvas.getBoundingClientRect();
  const move = (pointerEvent) => {
    const clientX = pointerEvent.touches ? pointerEvent.touches[0].clientX : pointerEvent.clientX;
    state.splitPos = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    drawSplit();
  };

  const stop = () => {
    window.removeEventListener('mousemove', move);
    window.removeEventListener('touchmove', move);
    window.removeEventListener('mouseup', stop);
    window.removeEventListener('touchend', stop);
  };

  window.addEventListener('mousemove', move);
  window.addEventListener('touchmove', move, { passive: true });
  window.addEventListener('mouseup', stop);
  window.addEventListener('touchend', stop);
  event.preventDefault();
}

function setView(mode) {
  state.viewMode = mode;
  document.querySelectorAll('.vt-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === mode);
  });

  const old = canvasWrap.querySelector('.split-cv');
  if (old) old.remove();
  splitCanvas = null;

  if (!state.originalImages.length) return;

  if (mode === 'before') {
    previewCanvas.style.display = 'block';
    previewCanvas.width = state.beforeStripCanvas.width;
    previewCanvas.height = state.beforeStripCanvas.height;
    previewCanvas.getContext('2d').clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    previewCanvas.getContext('2d').drawImage(state.beforeStripCanvas, 0, 0);
    filmFrame.classList.remove('show');
    dateStamp.classList.remove('show');
    return;
  }

  if (mode === 'after') {
    previewCanvas.style.display = 'block';
    renderPreviewStrip();
    updateDateStamp();
    return;
  }

  previewCanvas.style.display = 'none';
  buildSplit();
}

function loadFiles(files) {
  const incomingFiles = [...files];
  if (!incomingFiles.length) return;

  const openSlots = Math.max(0, 3 - state.originalImages.length);
  if (!openSlots) {
    showToast('Your strip already has 3 shots — tap reset to start over');
    fileInput.value = '';
    return;
  }

  const list = incomingFiles.slice(0, openSlots);
  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const invalid = list.find((file) => !validTypes.includes(file.type));
  if (invalid) {
    showToast('Only JPG, PNG or WebP images are supported');
    fileInput.value = '';
    return;
  }
  const tooLarge = list.find((file) => file.size > 30 * 1024 * 1024);
  if (tooLarge) {
    showToast('Each image must be under 30MB');
    fileInput.value = '';
    return;
  }

  Promise.all(list.map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load image'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  }))).then((images) => {
    state.originalImages = [...state.originalImages, ...images].slice(0, 3);
    syncUploadSlots();
    editorEl.style.display = 'block';
    setView('after');
    renderImage();
    editorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const totalLoaded = state.originalImages.length;
    if (images.length < incomingFiles.length) {
      showToast(`Added ${images.length} shot${images.length > 1 ? 's' : ''} — strip now has ${totalLoaded}/3 photos`);
    } else if (totalLoaded === 1) {
      showToast('1 shot loaded — add 2 more or it will repeat across the strip');
    } else {
      showToast(`${totalLoaded}/3 shots loaded ✓`);
    }

    fileInput.value = '';
  }).catch((error) => {
    console.error(error);
    showToast('Could not load one of the images');
    fileInput.value = '';
  });
}

function renderThemeOptions() {
  themeGrid.innerHTML = Object.entries(STRIP_THEMES).map(([key, theme]) => `
    <button class="theme-card ${key === state.currentTheme ? 'active' : ''}" data-theme="${key}" type="button">
      <div class="theme-thumb"><img src="${theme.preview}" alt="${theme.name} preview"/></div>
      <div class="theme-meta">
        <span class="theme-name">${theme.name}</span>
        <span class="theme-desc">${theme.description}</span>
      </div>
    </button>
  `).join('');

  themeGrid.querySelectorAll('.theme-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.currentTheme = card.dataset.theme;
      themeGrid.querySelectorAll('.theme-card').forEach((item) => item.classList.toggle('active', item === card));
      updateInfoMeta();
      if (state.originalImages.length) renderImage();
    });
  });
}

uploadZone.addEventListener('click', (event) => {
  if (event.target !== fileInput) fileInput.click();
});
uploadZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') fileInput.click();
});
fileInput.addEventListener('change', (event) => loadFiles(event.target.files));
uploadZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  uploadZone.classList.add('drag-over');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', (event) => {
  event.preventDefault();
  uploadZone.classList.remove('drag-over');
  loadFiles(event.dataTransfer.files);
});

document.querySelectorAll('.cam-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.cam-card').forEach((item) => {
      item.classList.remove('active');
      item.setAttribute('aria-checked', 'false');
    });
    card.classList.add('active');
    card.setAttribute('aria-checked', 'true');
    state.currentPreset = card.dataset.preset;
    updateInfoMeta();
    if (state.originalImages.length) renderImage();
  });

  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') card.click();
  });
});

const rerender = debounce(() => {
  if (state.originalImages.length) renderImage();
});

intensityEl.addEventListener('input', () => {
  intVal.textContent = `${intensityEl.value}%`;
  rerender();
});

grainEl.addEventListener('input', () => {
  grainVal.textContent = `${grainEl.value}%`;
  rerender();
});

document.querySelectorAll('.look-btn').forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.look;
    state.looks[key] = !state.looks[key];
    button.classList.toggle('active', state.looks[key]);
    if (state.originalImages.length) renderImage();
  });
});

document.querySelectorAll('.vt-btn').forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

downloadBtn.addEventListener('click', () => {
  if (!state.originalImages.length) return;
  buildSourceCanvases();
  renderPreviewStrip();
  if (state.viewMode === 'split') drawSplit();
  downloadCanvas(state.stripCanvas, `fujicolor-photobooth-${state.currentTheme}-${state.currentPreset}-${Date.now()}.jpg`);
  showToast('Photobooth strip downloaded ✓');
});

resetBtn.addEventListener('click', () => {
  state.originalImages = [];
  state.originalCanvases = [];
  state.processedCanvases = [];
  fileInput.value = '';
  editorEl.style.display = 'none';
  filmFrame.classList.remove('show');
  dateStamp.classList.remove('show');
  const old = canvasWrap.querySelector('.split-cv');
  if (old) old.remove();
  splitCanvas = null;
  syncUploadSlots();
  uploadZone.scrollIntoView({ behavior: 'smooth' });
});

renderThemeOptions();
syncUploadSlots();
updateInfoMeta();
