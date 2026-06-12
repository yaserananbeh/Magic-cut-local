const MAX_SIDE = 1800;

const fileInput = document.getElementById('file');
const imageCanvas = document.getElementById('imageCanvas');
const overlayCanvas = document.getElementById('overlayCanvas');
const stage = document.getElementById('stage');
const stageWrap = document.getElementById('stageWrap');
const drop = document.getElementById('drop');
const ctx = imageCanvas.getContext('2d', { willReadFrequently: true });
const octx = overlayCanvas.getContext('2d', { willReadFrequently: true });

const fgBtn = document.getElementById('fg');
const bgBtn = document.getElementById('bg');
const eraserBtn = document.getElementById('eraser');
const panToolBtn = document.getElementById('panTool');
const brush = document.getElementById('brush');
const brushValue = document.getElementById('brushValue');
const segmentBtn = document.getElementById('segment');
const undoBtn = document.getElementById('undo');
const redoBtn = document.getElementById('redo');
const clearBtn = document.getElementById('clear');
const downloadBtn = document.getElementById('download');
const copyBtn = document.getElementById('copy');
const saveLayerBtn = document.getElementById('saveLayer');
const downloadAllBtn = document.getElementById('downloadAll');
const clearLayersBtn = document.getElementById('clearLayers');
const statusEl = document.getElementById('status');
const showMask = document.getElementById('showMask');
const edgeSmooth = document.getElementById('edgeSmooth');
const strictObject = document.getElementById('strictObject');
const currentPreview = document.getElementById('currentPreview');
const layersEl = document.getElementById('layers');
const exportScaleEl = document.getElementById('exportScale');
const zoomInBtn = document.getElementById('zoomIn');
const zoomOutBtn = document.getElementById('zoomOut');
const zoomResetBtn = document.getElementById('zoomReset');
const openPreviewBtn = document.getElementById('openPreview');
const previewModal = document.getElementById('previewModal');
const largePreview = document.getElementById('largePreview');
const closePreviewBtn = document.getElementById('closePreview');
const previewDownloadBtn = document.getElementById('previewDownload');
const edgeTightenEl = document.getElementById('edgeTighten');
const edgeTightenValue = document.getElementById('edgeTightenValue');
const fringeCleanupEl = document.getElementById('fringeCleanup');
const shapeSmoothEl = document.getElementById('shapeSmooth');
const shapeSmoothValue = document.getElementById('shapeSmoothValue');

let mode = 'fg';
let drawing = false;
let lastPoint = null;
let strokes = [];
let redoStrokes = [];
let currentStroke = null;
let imageData = null;
let mask = null;
let layers = [];
let originalImage = null;
let originalWidth = 0;
let originalHeight = 0;
let processScale = 1;
let zoom = 1;
let panX = 0;
let panY = 0;
let isPanning = false;
let panStart = null;
let spaceDown = false;
let modifierPanDown = false;
let lastPointerClient = null;
let previewModalMask = null;
let downloadSerial = 1;
let modalZoom = 1;
let modalPanX = 0;
let modalPanY = 0;
let modalDragging = false;
let modalPanStart = null;
let modalCanvas = null;
let lastFgSeed = null;
let lastBgSeed = null;
let lastFgCenters = null;
let lastBgCenters = null;

init();

function init() {
  fgBtn.onclick = () => setMode('fg');
  bgBtn.onclick = () => setMode('bg');
  eraserBtn.onclick = () => setMode('eraser');
  panToolBtn.onclick = () => setMode('pan');
  brush.oninput = () => brushValue.textContent = brush.value;
  fileInput.onchange = () => fileInput.files[0] && loadFile(fileInput.files[0]);
  segmentBtn.onclick = segment;
  undoBtn.onclick = undo;
  redoBtn.onclick = redo;
  clearBtn.onclick = clearMarks;
  downloadBtn.onclick = () => downloadCanvas(makeCutoutCanvas(mask), uniqueFilename('magic-cut-current'));
  copyBtn.onclick = copyPng;
  saveLayerBtn.onclick = saveCurrentLayer;
  downloadAllBtn.onclick = downloadAllLayers;
  clearLayersBtn.onclick = clearLayers;
  showMask.onchange = renderOverlay;
  exportScaleEl.onchange = updateCurrentPreview;
  edgeTightenEl.oninput = () => { edgeTightenValue.textContent = edgeTightenEl.value; updateCurrentPreview(); };
  fringeCleanupEl.onchange = updateCurrentPreview;
  shapeSmoothEl.oninput = () => { shapeSmoothValue.textContent = shapeSmoothEl.value; updateCurrentPreview(); };
  zoomInBtn.onclick = () => zoomBy(1.18);
  zoomOutBtn.onclick = () => zoomBy(1 / 1.18);
  zoomResetBtn.onclick = resetView;
  openPreviewBtn.onclick = () => openLargePreview(mask, 'Current segmentation preview');
  closePreviewBtn.onclick = closeLargePreview;
  previewModal.addEventListener('click', e => { if (e.target === previewModal) closeLargePreview(); });
  largePreview.addEventListener('wheel', modalWheelZoom, { passive: false });
  largePreview.addEventListener('pointerdown', modalPointerDown);
  window.addEventListener('pointermove', modalPointerMove);
  window.addEventListener('pointerup', modalPointerUp);
  largePreview.addEventListener('contextmenu', e => e.preventDefault());
  previewDownloadBtn.onclick = () => downloadCanvas(makeCutoutCanvas(previewModalMask || mask), uniqueFilename('magic-cut-preview'));

  overlayCanvas.addEventListener('pointerdown', pointerDown);
  overlayCanvas.addEventListener('pointermove', pointerMove);
  window.addEventListener('pointerup', pointerUp);
  overlayCanvas.addEventListener('contextmenu', e => e.preventDefault());
  stageWrap.addEventListener('wheel', wheelZoom, { passive: false });

  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('drag');
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);

  const src = new URL(location.href).searchParams.get('src');
  if (src) loadRemote(src);
}

function setMode(next) {
  mode = next;
  fgBtn.classList.toggle('active', mode === 'fg');
  bgBtn.classList.toggle('active', mode === 'bg');
  eraserBtn.classList.toggle('active', mode === 'eraser');
  panToolBtn.classList.toggle('active', mode === 'pan');
  updateCursorMode();
}

function updateCursorMode() {
  const hand = mode === 'pan';
  stageWrap.classList.toggle('hand', hand);
  stageWrap.classList.toggle('tempHand', !hand && (spaceDown || modifierPanDown));
}

async function loadRemote(url) {
  setStatus('Fetching image from the page…');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_DATA_URL', url });
    if (!res || !res.ok) throw new Error(res && res.error ? res.error : 'Could not fetch image');
    await loadUrl(res.dataUrl);
  } catch (err) {
    setStatus(`Could not load that web image automatically: ${err.message}. Use Upload image or drag the file here.`);
  }
}

function loadFile(file) {
  const url = URL.createObjectURL(file);
  loadUrl(url, () => URL.revokeObjectURL(url));
}

async function loadUrl(url, done) {
  setStatus('Loading image…');
  const img = new Image();
  img.onload = () => {
    originalImage = img;
    originalWidth = img.naturalWidth;
    originalHeight = img.naturalHeight;
    processScale = Math.min(1, MAX_SIDE / Math.max(originalWidth, originalHeight));
    const w = Math.max(1, Math.round(originalWidth * processScale));
    const h = Math.max(1, Math.round(originalHeight * processScale));
    imageCanvas.width = overlayCanvas.width = w;
    imageCanvas.height = overlayCanvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    imageData = ctx.getImageData(0, 0, w, h);
    strokes = [];
    redoStrokes = [];
    mask = null;
    lastFgSeed = lastBgSeed = lastFgCenters = lastBgCenters = null;
    layers = [];
    stage.classList.remove('hidden');
    drop.classList.add('hidden');
    setButtonsForMask(false);
    renderOverlay();
    renderLayers();
    requestAnimationFrame(resetView);
    setStatus(`Image loaded. Working preview: ${w}×${h}. Original: ${originalWidth}×${originalHeight}. Paint green inside and red outside.`);
    done && done();
  };
  img.onerror = () => setStatus('Could not decode the image. Try uploading a PNG, JPG, or WebP.');
  img.src = url;
}

function setButtonsForMask(enabled) {
  downloadBtn.disabled = !enabled;
  copyBtn.disabled = !enabled;
  saveLayerBtn.disabled = !enabled;
  openPreviewBtn.disabled = !enabled;
  updateCurrentPreview();
}

function pointerDown(e) {
  if (!imageData) return;
  lastPointerClient = { x: e.clientX, y: e.clientY };
  if (e.button === 1 || e.button === 2 || mode === 'pan' || spaceDown || e.altKey || e.ctrlKey || e.metaKey) return startPan(e);
  if (e.button !== 0) return;
  drawing = true;
  overlayCanvas.setPointerCapture(e.pointerId);
  const p = eventPoint(e);
  currentStroke = { mode, brush: Number(brush.value), points: [p] };
  strokes.push(currentStroke);
  redoStrokes = [];
  lastPoint = p;
  renderOverlay();
}

function pointerMove(e) {
  lastPointerClient = { x: e.clientX, y: e.clientY };
  if (isPanning) return movePan(e);
  if (!drawing || !currentStroke) return;
  const p = eventPoint(e);
  const dx = p.x - lastPoint.x, dy = p.y - lastPoint.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 4));
  for (let i = 1; i <= steps; i++) currentStroke.points.push({ x: lastPoint.x + dx * i / steps, y: lastPoint.y + dy * i / steps });
  lastPoint = p;
  renderOverlay();
}

function pointerUp(e) {
  if (isPanning) stopPan();
  drawing = false;
  currentStroke = null;
  lastPoint = null;
}

function eventPoint(e) {
  const r = overlayCanvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(overlayCanvas.width - 1, (e.clientX - r.left) * overlayCanvas.width / r.width)),
    y: Math.max(0, Math.min(overlayCanvas.height - 1, (e.clientY - r.top) * overlayCanvas.height / r.height))
  };
}

function startPan(e) {
  try { overlayCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  isPanning = true;
  panStart = { x: e.clientX, y: e.clientY, panX, panY };
  stageWrap.classList.add('panning');
}
function movePan(e) {
  if (!panStart) return;
  panX = panStart.panX + (e.clientX - panStart.x);
  panY = panStart.panY + (e.clientY - panStart.y);
  applyView();
}
function stopPan() {
  isPanning = false;
  panStart = null;
  stageWrap.classList.remove('panning');
}
function wheelZoom(e) {
  if (!imageData) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
  zoomAt(factor, e.clientX, e.clientY);
}
function zoomBy(factor) {
  const r = stageWrap.getBoundingClientRect();
  const p = lastPointerClient || { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  zoomAt(factor, p.x, p.y);
}
function zoomAt(factor, clientX, clientY) {
  const r = stageWrap.getBoundingClientRect();
  const cx = clientX - (r.left + r.width / 2);
  const cy = clientY - (r.top + r.height / 2);
  const before = zoom;
  const worldX = (cx - panX) / before;
  const worldY = (cy - panY) / before;
  zoom = clamp(zoom * factor, 0.08, 16);
  panX = cx - worldX * zoom;
  panY = cy - worldY * zoom;
  applyView();
}
function resetView() {
  if (!imageData) return;
  const fit = Math.min((stageWrap.clientWidth - 60) / imageCanvas.width, (stageWrap.clientHeight - 60) / imageCanvas.height, 1);
  zoom = clamp(fit || 1, 0.08, 1);
  panX = 0; panY = 0;
  applyView();
}
function applyView() {
  stage.style.transform = `translate(-50%, -50%) translate(${panX}px, ${panY}px) scale(${zoom})`;
  zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
}

function renderOverlay() {
  octx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  if (mask && showMask.checked) drawMaskOverlay();
  drawAllStrokes(octx);
}

function drawAllStrokes(targetCtx) {
  for (const stroke of strokes) drawStroke(stroke, targetCtx);
}
function drawStroke(stroke, targetCtx = octx) {
  if (!stroke.points.length) return;
  targetCtx.save();
  targetCtx.lineCap = 'round';
  targetCtx.lineJoin = 'round';
  targetCtx.lineWidth = stroke.brush;
  if (stroke.mode === 'eraser') {
    targetCtx.globalCompositeOperation = 'destination-out';
    targetCtx.strokeStyle = 'rgba(0,0,0,1)';
  } else {
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.strokeStyle = stroke.mode === 'fg' ? 'rgba(34,197,94,.92)' : 'rgba(239,68,68,.92)';
  }
  targetCtx.beginPath();
  targetCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (const p of stroke.points) targetCtx.lineTo(p.x, p.y);
  targetCtx.stroke();
  targetCtx.restore();
}

function drawMaskOverlay() {
  const w = overlayCanvas.width, h = overlayCanvas.height;
  const img = octx.createImageData(w, h);
  for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
    if (mask[i]) { img.data[j] = 34; img.data[j+1] = 197; img.data[j+2] = 94; img.data[j+3] = 78; }
    else { img.data[j] = 239; img.data[j+1] = 68; img.data[j+2] = 68; img.data[j+3] = 34; }
  }
  octx.putImageData(img, 0, 0);
}

function undo() {
  if (!strokes.length) return;
  redoStrokes.push(strokes.pop());
  mask = null;
  setButtonsForMask(false);
  renderOverlay();
  setStatus('Undo mark. Use Ctrl/Cmd+Y to redo.');
}

function redo() {
  if (!redoStrokes.length) return;
  strokes.push(redoStrokes.pop());
  mask = null;
  setButtonsForMask(false);
  renderOverlay();
  setStatus('Redo mark. Preview segmentation again when ready.');
}

function clearMarks() {
  strokes = [];
  redoStrokes = [];
  mask = null;
  setButtonsForMask(false);
  renderOverlay();
  setStatus('Marks cleared. Paint green inside the object and red outside it.');
}

function setStatus(text) { statusEl.textContent = text; }

function buildSeedMasks() {
  const w = imageCanvas.width, h = imageCanvas.height;
  const markCanvas = document.createElement('canvas');
  markCanvas.width = w; markCanvas.height = h;
  const mctx = markCanvas.getContext('2d', { willReadFrequently: true });
  for (const s of strokes) {
    if (!s.points.length) continue;
    mctx.save();
    mctx.lineCap = 'round'; mctx.lineJoin = 'round'; mctx.lineWidth = s.brush;
    if (s.mode === 'eraser') {
      mctx.globalCompositeOperation = 'destination-out';
      mctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      mctx.globalCompositeOperation = 'source-over';
      mctx.strokeStyle = s.mode === 'fg' ? 'rgb(0,255,0)' : 'rgb(255,0,0)';
    }
    mctx.beginPath(); mctx.moveTo(s.points[0].x, s.points[0].y);
    for (const p of s.points) mctx.lineTo(p.x, p.y);
    mctx.stroke(); mctx.restore();
  }
  const data = mctx.getImageData(0, 0, w, h).data;
  const fg = new Uint8Array(w * h);
  const bg = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < fg.length; i++, j += 4) {
    if (data[j+3] < 5) continue;
    if (data[j+1] > data[j]) fg[i] = 1;
    else bg[i] = 1;
  }
  return { fg, bg };
}

function segment() {
  if (!imageData) return;
  const { fg, bg } = buildSeedMasks();
  const fgCount = countOnes(fg), bgCount = countOnes(bg);
  if (fgCount < 10 || bgCount < 10) return setStatus('Add at least one green mark inside the object and one red mark outside it.');

  setStatus('Segmenting locally…');
  setTimeout(() => {
    try {
      const t0 = performance.now();
      mask = computeMask(imageData, fg, bg, edgeSmooth.checked, strictObject.checked, Number(shapeSmoothEl.value || 0));
      renderOverlay();
      setButtonsForMask(true);
      setStatus(`Mask ready in ${Math.round(performance.now() - t0)}ms. Shape smoothing can regularize jagged edges; add more marks if the mask still needs refinement.`);
    } catch (err) {
      setStatus('Segmentation failed: ' + err.message);
    }
  }, 20);
}

function updateCurrentPreview() {
  currentPreview.innerHTML = '';
  if (!mask) {
    currentPreview.classList.add('muted');
    currentPreview.textContent = 'No segmentation preview yet.';
    return;
  }
  currentPreview.classList.remove('muted');
  const c = makeCutoutCanvas(mask, 1, true);
  currentPreview.appendChild(c);
}

function saveCurrentLayer() {
  if (!mask) return;
  const id = layers.length + 1;
  const storedMask = new Uint8Array(mask);
  const thumbCanvas = makeCutoutCanvas(storedMask, 1, true);
  const box = getMaskBounds(storedMask);
  const layer = { id, name: `Layer ${id}`, mask: storedMask, created: new Date(), thumb: thumbCanvas.toDataURL('image/png'), box };
  layers.push(layer);
  renderLayers();
  clearMarks();
  setStatus(`${layer.name} saved. Mark the next object to create another layer.`);
}

function renderLayers() {
  downloadAllBtn.disabled = layers.length === 0;
  clearLayersBtn.disabled = layers.length === 0;
  layersEl.innerHTML = '';
  layersEl.classList.toggle('empty', layers.length === 0);
  if (!layers.length) {
    layersEl.textContent = 'No layers yet. Segment an object, then save it as a layer.';
    return;
  }
  for (const layer of layers) {
    const item = document.createElement('div'); item.className = 'layerItem';
    const thumb = document.createElement('div'); thumb.className = 'layerThumb';
    const img = document.createElement('img'); img.src = layer.thumb; thumb.appendChild(img);
    const meta = document.createElement('div'); meta.className = 'layerMeta';
    const title = document.createElement('strong'); title.textContent = layer.name;
    const size = document.createElement('span'); size.textContent = layer.box ? `${layer.box.w}×${layer.box.h} cropped layer` : `${imageCanvas.width}×${imageCanvas.height} mask`;
    const buttons = document.createElement('div'); buttons.className = 'layerButtons';
    const dl = document.createElement('button'); dl.textContent = 'Download'; dl.onclick = () => downloadCanvas(makeCutoutCanvas(layer.mask), uniqueFilename(`magic-cut-${slug(layer.name)}`));
    const preview = document.createElement('button'); preview.textContent = 'Load'; preview.className = 'secondary'; preview.onclick = () => { mask = new Uint8Array(layer.mask); renderOverlay(); setButtonsForMask(true); setStatus(`${layer.name} loaded as current preview.`); };
    const large = document.createElement('button'); large.textContent = 'Large'; large.className = 'secondary'; large.onclick = () => openLargePreview(layer.mask, layer.name);
    const del = document.createElement('button'); del.textContent = 'Delete'; del.className = 'secondary'; del.onclick = () => { layers = layers.filter(x => x !== layer); renderLayers(); };
    buttons.append(dl, preview, large, del);
    meta.append(title, size, buttons);
    item.append(thumb, meta);
    layersEl.appendChild(item);
  }
}

function clearLayers() {
  layers = [];
  renderLayers();
  setStatus('Saved layers cleared.');
}

function downloadAllLayers() {
  layers.forEach((layer, i) => setTimeout(() => downloadCanvas(makeCutoutCanvas(layer.mask), uniqueFilename(`magic-cut-${slug(layer.name)}`)), i * 250));
}

function countOnes(arr) { let n = 0; for (const v of arr) n += v; return n; }

function sampleColors(data, seed, maxSamples = 2500) {
  const out = [];
  const total = seed.length;
  const step = Math.max(1, Math.floor(total / maxSamples));
  for (let i = 0; i < total; i += step) {
    if (!seed[i]) continue;
    const j = i * 4;
    out.push([data[j], data[j+1], data[j+2]]);
  }
  return out;
}

function kmeans(samples, k) {
  if (samples.length <= k) return samples.slice();
  const centers = [];
  for (let i = 0; i < k; i++) centers.push(samples[Math.floor(i * (samples.length - 1) / Math.max(1, k - 1))].slice());
  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => [0,0,0,0]);
    for (const s of samples) {
      let best = 0, bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = colorDistSq(s[0], s[1], s[2], centers[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      sums[best][0] += s[0]; sums[best][1] += s[1]; sums[best][2] += s[2]; sums[best][3]++;
    }
    for (let c = 0; c < k; c++) if (sums[c][3]) centers[c] = [sums[c][0]/sums[c][3], sums[c][1]/sums[c][3], sums[c][2]/sums[c][3]];
  }
  return centers;
}

function minDistToCenters(r, g, b, centers) {
  let d = Infinity;
  for (const c of centers) d = Math.min(d, colorDistSq(r, g, b, c));
  return Math.sqrt(d);
}
function colorDistSq(r, g, b, c) {
  const dr = r - c[0], dg = g - c[1], db = b - c[2];
  return dr*dr + dg*dg + db*db;
}

function computeMask(img, fgSeed, bgSeed, smooth, strict, shapeSmooth = 0) {
  const { width: w, height: h, data } = img;
  const n = w*h;
  const fgCenters = kmeans(sampleColors(data, fgSeed), 5);
  const bgCenters = kmeans(sampleColors(data, bgSeed), 5);
  lastFgSeed = fgSeed;
  lastBgSeed = bgSeed;
  lastFgCenters = fgCenters;
  lastBgCenters = bgCenters;
  let score = new Float32Array(n);

  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = data[j], g = data[j+1], b = data[j+2];
    const dFg = minDistToCenters(r, g, b, fgCenters);
    const dBg = minDistToCenters(r, g, b, bgCenters);
    let v = (dBg - dFg) / 255;
    // Strict object mode: do not keep large untouched regions merely because
    // they are different from the background. A pixel must also look similar
    // to one of the user's green samples. This helps separate a character from
    // an icon/avatar background circle.
    if (strict && !fgSeed[i] && !bgSeed[i]) {
      const fgGate = 92 * 92;
      if (dFg > fgGate) v -= 3.2;
      else v += 0.45;
    }
    score[i] = v;
    if (fgSeed[i]) score[i] = 4;
    if (bgSeed[i]) score[i] = -5;
  }

  if (smooth) score = edgeAwareSmooth(score, data, fgSeed, bgSeed, w, h, strict ? 3 : 5);

  let raw = new Uint8Array(n);
  for (let i = 0; i < n; i++) raw[i] = score[i] > 0 ? 1 : 0;
  raw = keepSeedConnectedComponents(raw, fgSeed, w, h);
  const morphRounds = smooth ? 1 + Math.min(2, Math.floor(shapeSmooth / 2)) : 1;
  for (let m = 0; m < morphRounds; m++) raw = morphological(raw, w, h, 'close');
  raw = morphological(raw, w, h, 'open');
  if (smooth) raw = majoritySmooth(raw, w, h, 1 + (shapeSmooth >= 4 ? 1 : 0));
  if (shapeSmooth > 0) raw = smoothMaskContour(raw, w, h, shapeSmooth);
  return raw;
}

function edgeAwareSmooth(score, data, fgSeed, bgSeed, w, h, iterations) {
  let cur = score;
  const n = w*h;
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
  for (let it = 0; it < iterations; it++) {
    const next = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y*w + x;
      if (fgSeed[i] || bgSeed[i]) { next[i] = cur[i]; continue; }
      const j = i*4;
      let sum = cur[i] * 1.8, weight = 1.8;
      for (const [dx, dy] of dirs) {
        const xx = x+dx, yy = y+dy;
        if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
        const ni = yy*w + xx, nj = ni*4;
        const cd = Math.abs(data[j]-data[nj]) + Math.abs(data[j+1]-data[nj+1]) + Math.abs(data[j+2]-data[nj+2]);
        const wt = Math.exp(-cd / 55);
        sum += cur[ni] * wt;
        weight += wt;
      }
      next[i] = sum / weight;
    }
    cur = next;
  }
  return cur;
}

function keepSeedConnectedComponents(raw, fgSeed, w, h) {
  const n = w*h;
  const out = new Uint8Array(n);
  const seen = new Uint8Array(n);
  const q = [];
  for (let i = 0; i < n; i++) if (raw[i] && fgSeed[i] && !seen[i]) {
    seen[i] = 1; q.push(i); out[i] = 1;
    for (let head = 0; head < q.length; head++) {
      const p = q[head], x = p % w;
      const neighbors = [p-1, p+1, p-w, p+w];
      for (const ni of neighbors) {
        if (ni < 0 || ni >= n || seen[ni] || !raw[ni]) continue;
        if ((ni === p-1 && x === 0) || (ni === p+1 && x === w-1)) continue;
        seen[ni] = 1; out[ni] = 1; q.push(ni);
      }
    }
  }
  return out;
}

function morphological(src, w, h, type) {
  if (type === 'close') return erode(dilate(src, w, h), w, h);
  if (type === 'open') return dilate(erode(src, w, h), w, h);
  return src;
}
function dilate(src, w, h) {
  const out = new Uint8Array(src.length);
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    let v = 0;
    for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
      const xx=x+dx, yy=y+dy;
      if (xx>=0 && xx<w && yy>=0 && yy<h && src[yy*w+xx]) v=1;
    }
    out[y*w+x]=v;
  }
  return out;
}
function erode(src, w, h) {
  const out = new Uint8Array(src.length);
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    let v = 1;
    for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
      const xx=x+dx, yy=y+dy;
      if (xx<0 || xx>=w || yy<0 || yy>=h || !src[yy*w+xx]) v=0;
    }
    out[y*w+x]=v;
  }
  return out;
}
function majoritySmooth(src, w, h, rounds) {
  let cur = src;
  for (let r=0; r<rounds; r++) {
    const out = new Uint8Array(cur.length);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      let c = 0, t = 0;
      for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
        const xx=x+dx, yy=y+dy;
        if (xx>=0 && xx<w && yy>=0 && yy<h) { t++; c += cur[yy*w+xx]; }
      }
      out[y*w+x] = c >= Math.ceil(t/2) ? 1 : 0;
    }
    cur = out;
  }
  return cur;
}

function smoothMaskContour(src, w, h, amount) {
  let cur = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) cur[i] = src[i];
  const passes = Math.max(1, Math.min(5, amount));
  for (let p = 0; p < passes; p++) cur = boxBlurFloat(cur, w, h);
  const threshold = amount >= 4 ? 0.48 : 0.5;
  const out = new Uint8Array(src.length);
  for (let i = 0; i < out.length; i++) out[i] = cur[i] >= threshold ? 1 : 0;
  return out;
}

function makeAlphaMask(cleanMask) {
  const smoothAmount = Math.max(0, Number(shapeSmoothEl ? shapeSmoothEl.value : 0) || 0);
  const out = new Float32Array(cleanMask.length);
  for (let i = 0; i < cleanMask.length; i++) out[i] = cleanMask[i];
  if (!smoothAmount) return out;
  let cur = out;
  const passes = Math.max(1, Math.min(4, smoothAmount));
  for (let p = 0; p < passes; p++) cur = boxBlurFloat(cur, imageCanvas.width, imageCanvas.height);
  // keep interiors solid while softening only the edge transition
  for (let i = 0; i < cur.length; i++) {
    if (cleanMask[i]) cur[i] = Math.max(cur[i], 0.84);
    else cur[i] = Math.min(cur[i] * 0.9, 0.7);
  }
  return cur;
}

function boxBlurFloat(src, w, h) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0, count = 0;
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        if (xx < 0 || xx >= w) continue;
        sum += src[y * w + xx];
        count++;
      }
      tmp[y * w + x] = sum / count;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0, count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        sum += tmp[yy * w + x];
        count++;
      }
      out[y * w + x] = sum / count;
    }
  }
  return out;
}

function getMaskBounds(maskToUse) {
  if (!maskToUse) return null;
  const w = imageCanvas.width, h = imageCanvas.height;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      if (!maskToUse[i]) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const pad = 8;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function makeMaskedFullCanvas(maskToUse, cleanMask = null, alphaMask = null) {
  if (!maskToUse) return null;
  const baseW = imageCanvas.width, baseH = imageCanvas.height;
  const maskForPixels = cleanMask || maskToUse;
  const alphaForPixels = alphaMask;
  const tmp = document.createElement('canvas');
  tmp.width = baseW; tmp.height = baseH;
  const tmpCtx = tmp.getContext('2d');
  const src = ctx.getImageData(0, 0, baseW, baseH);
  for (let i = 0, j = 0; i < maskForPixels.length; i++, j += 4) {
    if (!maskForPixels[i]) {
      src.data[j] = 0; src.data[j+1] = 0; src.data[j+2] = 0; src.data[j+3] = 0;
    } else if (alphaForPixels) {
      src.data[j+3] = Math.max(0, Math.min(255, Math.round(alphaForPixels[i] * 255)));
    }
  }
  tmpCtx.putImageData(src, 0, 0);
  return tmp;
}

function makeCutoutCanvas(maskToUse, scaleOverride = null, preview = false) {
  if (!maskToUse) return null;
  const cleanMask = makeExportMask(maskToUse);
  const alphaMask = makeAlphaMask(cleanMask);
  const box = getMaskBounds(cleanMask);
  if (!box) return null;
  const exportScale = preview ? 1 : Number(scaleOverride || exportScaleEl.value || 1);
  const full = makeMaskedFullCanvas(maskToUse, cleanMask, alphaMask);
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(box.w * exportScale));
  out.height = Math.max(1, Math.round(box.h * exportScale));
  const outCtx = out.getContext('2d');
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(full, box.x, box.y, box.w, box.h, 0, 0, out.width, out.height);
  return out;
}

function makeExportMask(maskToUse) {
  let out = new Uint8Array(maskToUse);
  const w = imageCanvas.width, h = imageCanvas.height;
  const tighten = Math.max(0, Math.min(5, Number(edgeTightenEl ? edgeTightenEl.value : 0) || 0));
  for (let i = 0; i < tighten; i++) out = erode(out, w, h);
  if (fringeCleanupEl && fringeCleanupEl.checked) out = removeBackgroundFringe(out, w, h);
  return out;
}

function removeBackgroundFringe(srcMask, w, h) {
  if (!lastBgCenters || !lastFgCenters || !imageData) return srcMask;
  const out = new Uint8Array(srcMask);
  const data = imageData.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!srcMask[i] || !isMaskBoundary(srcMask, w, h, x, y)) continue;
    const j = i * 4, r = data[j], g = data[j+1], b = data[j+2];
    const dBg = minDistToCenters(r, g, b, lastBgCenters);
    const dFg = minDistToCenters(r, g, b, lastFgCenters);
    const veryLight = r > 230 && g > 230 && b > 230;
    // Only trim boundary pixels that look more like the user's red/background samples
    // than the green/foreground samples. This targets white halos and matte pixels.
    if (dBg + 10 < dFg || (veryLight && dBg < 80 && dBg + 25 < dFg)) out[i] = 0;
  }
  return out;
}

function isMaskBoundary(maskToCheck, w, h, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dy === 0) continue;
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || xx >= w || yy < 0 || yy >= h) return true;
    if (!maskToCheck[yy * w + xx]) return true;
  }
  return false;
}

function downloadCanvas(out, filename) {
  if (!out) return;
  const a = document.createElement('a');
  a.href = out.toDataURL('image/png');
  a.download = filename;
  a.click();
  setStatus(`Downloaded ${filename} (${out.width}×${out.height}).`);
}

function uniqueFilename(prefix) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}${String(d.getSeconds()).padStart(2,'0')}`;
  return `${prefix}-${stamp}-${String(downloadSerial++).padStart(3,'0')}.png`;
}

async function copyPng() {
  const out = makeCutoutCanvas(mask);
  if (!out || !navigator.clipboard || !window.ClipboardItem) return setStatus('Clipboard image copy is not supported in this browser. Use Download instead.');
  out.toBlob(async blob => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus('Transparent PNG copied to clipboard.');
    } catch (err) {
      setStatus('Could not copy PNG. Use Download instead.');
    }
  }, 'image/png');
}

function keyDown(e) {
  if (e.target && ['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Space') { spaceDown = true; updateCursorMode(); e.preventDefault(); return; }
  if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') { modifierPanDown = true; updateCursorMode(); }
  if (!previewModal.classList.contains('hidden')) {
    if (e.key === 'Escape') { closeLargePreview(); return; }
    if (e.key === '0') { resetModalView(); return; }
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) { e.preventDefault(); redo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (e.key === '1') setMode('fg');
  else if (e.key === '2') setMode('bg');
  else if (e.key.toLowerCase() === 'e') setMode('eraser');
  else if (e.key.toLowerCase() === 'h') setMode('pan');
  else if (e.key.toLowerCase() === 'o') { strictObject.checked = !strictObject.checked; setStatus(`Strict object mode ${strictObject.checked ? 'on' : 'off'}. Preview segmentation again when ready.`); }
  else if (e.key === '[') setBrush(Number(brush.value) - 3);
  else if (e.key === ']') setBrush(Number(brush.value) + 3);
  else if (e.key === 'Enter') { e.preventDefault(); segment(); }
  else if (e.key.toLowerCase() === 'p') { if (!openPreviewBtn.disabled) openLargePreview(mask, 'Current segmentation preview'); }
  else if (e.key.toLowerCase() === 's') { if (!saveLayerBtn.disabled) saveCurrentLayer(); }
  else if (e.key.toLowerCase() === 'd') { if (!downloadBtn.disabled) downloadCanvas(makeCutoutCanvas(mask), uniqueFilename('magic-cut-current')); }
  else if (e.key === '+' || e.key === '=') zoomBy(1.18);
  else if (e.key === '-' || e.key === '_') zoomBy(1/1.18);
  else if (e.key === '0') resetView();
  else if (e.key === 'ArrowLeft') { panX += 40; applyView(); }
  else if (e.key === 'ArrowRight') { panX -= 40; applyView(); }
  else if (e.key === 'ArrowUp') { panY += 40; applyView(); }
  else if (e.key === 'ArrowDown') { panY -= 40; applyView(); }
}
function keyUp(e) {
  if (e.code === 'Space') spaceDown = false;
  if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') modifierPanDown = false;
  updateCursorMode();
}

function openLargePreview(maskToShow, title = 'Large preview') {
  if (!maskToShow) return;
  largePreview.innerHTML = '';
  previewModalMask = new Uint8Array(maskToShow);
  modalCanvas = makeCutoutCanvas(previewModalMask, 1, true);
  if (!modalCanvas) return;
  modalCanvas.className = 'modalCanvas';
  largePreview.appendChild(modalCanvas);
  document.getElementById('previewTitle').textContent = title;
  previewModal.classList.remove('hidden');
  document.body.classList.add('modalOpen');
  requestAnimationFrame(resetModalView);
}
function closeLargePreview() {
  previewModal.classList.add('hidden');
  document.body.classList.remove('modalOpen');
  previewModalMask = null;
  modalCanvas = null;
}
function resetModalView() {
  if (!modalCanvas) return;
  const fit = Math.min((largePreview.clientWidth - 80) / modalCanvas.width, (largePreview.clientHeight - 80) / modalCanvas.height, 1);
  modalZoom = clamp(fit || 1, 0.05, 20);
  modalPanX = 0;
  modalPanY = 0;
  applyModalView();
}
function applyModalView() {
  if (!modalCanvas) return;
  modalCanvas.style.transform = `translate(-50%, -50%) translate(${modalPanX}px, ${modalPanY}px) scale(${modalZoom})`;
}
function modalPointerDown(e) {
  if (!modalCanvas) return;
  if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
  e.preventDefault();
  try { largePreview.setPointerCapture(e.pointerId); } catch (_) {}
  modalDragging = true;
  modalPanStart = { x: e.clientX, y: e.clientY, panX: modalPanX, panY: modalPanY };
  largePreview.classList.add('panning');
}
function modalPointerMove(e) {
  if (!modalDragging || !modalPanStart) return;
  modalPanX = modalPanStart.panX + (e.clientX - modalPanStart.x);
  modalPanY = modalPanStart.panY + (e.clientY - modalPanStart.y);
  applyModalView();
}
function modalPointerUp() {
  modalDragging = false;
  modalPanStart = null;
  largePreview.classList.remove('panning');
}
function modalWheelZoom(e) {
  if (!modalCanvas) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
  const r = largePreview.getBoundingClientRect();
  const cx = e.clientX - (r.left + r.width / 2);
  const cy = e.clientY - (r.top + r.height / 2);
  const before = modalZoom;
  const worldX = (cx - modalPanX) / before;
  const worldY = (cy - modalPanY) / before;
  modalZoom = clamp(modalZoom * factor, 0.05, 20);
  modalPanX = cx - worldX * modalZoom;
  modalPanY = cy - worldY * modalZoom;
  applyModalView();
}

function setBrush(v) { brush.value = clamp(v, Number(brush.min), Number(brush.max)); brushValue.textContent = brush.value; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'layer'; }
