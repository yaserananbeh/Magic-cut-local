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
const exportModal = document.getElementById('exportModal');
const exportPreview = document.getElementById('exportPreview');
const exportTitle = document.getElementById('exportTitle');
const exportEdgeTightenEl = document.getElementById('exportEdgeTighten');
const exportEdgeTightenValue = document.getElementById('exportEdgeTightenValue');
const exportShapeSmoothEl = document.getElementById('exportShapeSmooth');
const exportShapeSmoothValue = document.getElementById('exportShapeSmoothValue');
const exportFringeCleanupEl = document.getElementById('exportFringeCleanup');
const exportSkipNextEl = document.getElementById('exportSkipNext');
const exportConfirmBtn = document.getElementById('exportConfirm');
const exportCancelBtn = document.getElementById('exportCancel');
const exportCancelTopBtn = document.getElementById('exportCancelTop');
const exportPreviewCanvas = document.getElementById('exportPreviewCanvas');
const exportPreviewPlaceholder = document.getElementById('exportPreviewPlaceholder');
const exportBrushSection = document.getElementById('exportBrushSection');
const exportBrushSmoothBtn = document.getElementById('exportBrushSmooth');
const exportBrushShrinkBtn = document.getElementById('exportBrushShrink');
const exportBrushExpandBtn = document.getElementById('exportBrushExpand');
const exportBrushEraseBtn = document.getElementById('exportBrushErase');
const exportBrushSizeEl = document.getElementById('exportBrushSize');
const exportBrushSizeValue = document.getElementById('exportBrushSizeValue');
const exportBrushStrengthEl = document.getElementById('exportBrushStrength');
const exportBrushStrengthValue = document.getElementById('exportBrushStrengthValue');
const exportResetBrushBtn = document.getElementById('exportResetBrush');
const exportZoomInBtn = document.getElementById('exportZoomIn');
const exportZoomOutBtn = document.getElementById('exportZoomOut');
const exportZoomResetBtn = document.getElementById('exportZoomReset');
const exportUndoBtn = document.getElementById('exportUndo');
const exportRedoBtn = document.getElementById('exportRedo');
const stageBrushRing = document.getElementById('stageBrushRing');
const exportBrushRing = document.getElementById('exportBrushRing');
const EXPORT_SKIP_KEY = 'magicCutSkipExportModal';
const EXPORT_UNDO_MAX = 40;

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
let exportModalMask = null;
let exportFilenamePrefix = 'magic-cut-current';
let exportBatchLayers = null;
let exportIntent = 'download';
let exportSourceMask = null;
let exportWorkMask = null;
let exportBaseFloatMask = null;
let exportPreviewBox = null;
let exportBrushMode = 'smooth';
let exportBrushDrawing = false;
let exportLastBrushPoint = null;
let exportBrushEdited = false;
let exportZoom = 1;
let exportPanX = 0;
let exportPanY = 0;
let exportPanning = false;
let exportPanStart = null;
let exportLastPointerClient = null;
let exportUndoStack = [];
let exportRedoStack = [];
let exportBrushStartPoint = null;
let marksLayerCanvas = null;
let marksLayerCtx = null;

init();

function init() {
  fgBtn.onclick = () => setMode('fg');
  bgBtn.onclick = () => setMode('bg');
  eraserBtn.onclick = () => setMode('eraser');
  panToolBtn.onclick = () => setMode('pan');
  brush.oninput = () => {
    brushValue.textContent = brush.value;
    refreshStageBrushRing();
  };
  fileInput.onchange = () => fileInput.files[0] && loadFile(fileInput.files[0]);
  segmentBtn.onclick = segment;
  undoBtn.onclick = undo;
  redoBtn.onclick = redo;
  clearBtn.onclick = clearMarks;
  downloadBtn.onclick = () => requestExport(mask, 'magic-cut-current', null, 'download');
  copyBtn.onclick = () => requestExport(mask, 'magic-cut-current', null, 'copy');
  saveLayerBtn.onclick = saveCurrentLayer;
  downloadAllBtn.onclick = () => requestExport(null, 'magic-cut-layer', layers.slice(), 'download');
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
  window.addEventListener('pointermove', exportPointerMove);
  window.addEventListener('pointerup', exportPointerUp);
  largePreview.addEventListener('contextmenu', e => e.preventDefault());
  previewDownloadBtn.onclick = () => requestExport(previewModalMask || mask, 'magic-cut-preview', null, 'download');

  exportEdgeTightenEl.oninput = () => { exportEdgeTightenValue.textContent = exportEdgeTightenEl.value; rebuildExportWorkMask(); renderExportPreviewInteractive(); };
  exportShapeSmoothEl.oninput = () => { exportShapeSmoothValue.textContent = exportShapeSmoothEl.value; rebuildExportWorkMask(); renderExportPreviewInteractive(); };
  exportFringeCleanupEl.onchange = () => { rebuildExportWorkMask(); renderExportPreviewInteractive(); };
  exportConfirmBtn.onclick = confirmExport;
  exportCancelBtn.onclick = closeExportModal;
  exportCancelTopBtn.onclick = closeExportModal;
  exportModal.addEventListener('click', e => { if (e.target === exportModal) closeExportModal(); });
  exportBrushSmoothBtn.onclick = () => setExportBrushMode('smooth');
  exportBrushShrinkBtn.onclick = () => setExportBrushMode('shrink');
  exportBrushExpandBtn.onclick = () => setExportBrushMode('expand');
  exportBrushEraseBtn.onclick = () => setExportBrushMode('erase');
  exportBrushSizeEl.oninput = () => {
    exportBrushSizeValue.textContent = exportBrushSizeEl.value;
    refreshExportBrushRing();
  };
  exportBrushStrengthEl.oninput = () => { exportBrushStrengthValue.textContent = exportBrushStrengthEl.value; };
  exportResetBrushBtn.onclick = () => { rebuildExportWorkMask(); renderExportPreviewInteractive(); };
  exportUndoBtn.onclick = exportUndoBrush;
  exportRedoBtn.onclick = exportRedoBrush;
  exportZoomInBtn.onclick = () => exportZoomBy(1.18);
  exportZoomOutBtn.onclick = () => exportZoomBy(1 / 1.18);
  exportZoomResetBtn.onclick = resetExportView;
  exportPreview.addEventListener('wheel', exportWheelZoom, { passive: false });
  exportPreview.addEventListener('pointerdown', exportPointerDown);
  exportPreview.addEventListener('pointerleave', hideExportBrushRing);
  exportPreview.addEventListener('contextmenu', e => e.preventDefault());

  overlayCanvas.addEventListener('pointerdown', pointerDown);
  overlayCanvas.addEventListener('pointermove', pointerMove);
  overlayCanvas.addEventListener('pointerleave', hideStageBrushRing);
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
  refreshStageBrushRing();
}

function updateCursorMode() {
  const hand = mode === 'pan';
  stageWrap.classList.toggle('hand', hand);
  stageWrap.classList.toggle('tempHand', !hand && (spaceDown || modifierPanDown));
}

function pointerClientFromLast() {
  return lastPointerClient ? { clientX: lastPointerClient.x, clientY: lastPointerClient.y } : null;
}

function exportPointerClientFromLast() {
  return exportLastPointerClient ? { clientX: exportLastPointerClient.x, clientY: exportLastPointerClient.y } : null;
}

function shouldShowStageBrushRing() {
  if (!imageData || !stageBrushRing) return false;
  if (exportModal && !exportModal.classList.contains('hidden')) return false;
  if (mode === 'pan' || isPanning || spaceDown || modifierPanDown) return false;
  return mode === 'fg' || mode === 'bg' || mode === 'eraser';
}

function updateStageBrushRing(e) {
  if (!shouldShowStageBrushRing()) return hideStageBrushRing();
  if (e.altKey || e.ctrlKey || e.metaKey) return hideStageBrushRing();
  const r = overlayCanvas.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) return hideStageBrushRing();
  const scale = r.width / overlayCanvas.width;
  const size = Math.max(1, Number(brush.value) * scale);
  stageBrushRing.className = 'brushRing visible ' + mode;
  stageBrushRing.style.width = `${size}px`;
  stageBrushRing.style.height = `${size}px`;
  stageBrushRing.style.left = `${e.clientX}px`;
  stageBrushRing.style.top = `${e.clientY}px`;
  stageWrap.classList.add('brushCursor');
}

function hideStageBrushRing() {
  if (!stageBrushRing) return;
  stageBrushRing.className = 'brushRing';
  stageWrap.classList.remove('brushCursor');
}

function refreshStageBrushRing() {
  const p = pointerClientFromLast();
  if (p) updateStageBrushRing(p);
  else hideStageBrushRing();
}

function shouldShowExportBrushRing() {
  if (!exportBrushRing || exportModal.classList.contains('hidden')) return false;
  if (exportBatchLayers || exportPanning || spaceDown) return false;
  if (!exportPreviewCanvas.width || exportPreviewCanvas.classList.contains('hidden')) return false;
  return true;
}

function updateExportBrushRing(e) {
  if (!shouldShowExportBrushRing()) return hideExportBrushRing();
  if (e.altKey || e.ctrlKey || e.metaKey) return hideExportBrushRing();
  const r = exportPreview.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) return hideExportBrushRing();
  const cr = exportPreviewCanvas.getBoundingClientRect();
  const scale = cr.width / exportPreviewCanvas.width;
  const size = Math.max(1, Number(exportBrushSizeEl.value) * 2 * scale);
  exportBrushRing.className = `brushRing visible export-${exportBrushMode}`;
  exportBrushRing.style.width = `${size}px`;
  exportBrushRing.style.height = `${size}px`;
  exportBrushRing.style.left = `${e.clientX}px`;
  exportBrushRing.style.top = `${e.clientY}px`;
  exportPreview.classList.add('brushCursor');
}

function hideExportBrushRing() {
  if (!exportBrushRing) return;
  exportBrushRing.className = 'brushRing';
  exportPreview.classList.remove('brushCursor');
}

function refreshExportBrushRing() {
  const p = exportPointerClientFromLast();
  if (p) updateExportBrushRing(p);
  else hideExportBrushRing();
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
  if (isPanning) {
    movePan(e);
    hideStageBrushRing();
    return;
  }
  updateStageBrushRing(e);
  if (!drawing || !currentStroke) return;
  let p = eventPoint(e);
  if (isStraightLineModifier(e) && currentStroke.points.length) {
    p = clampCanvasPoint(constrainToStraightLine(currentStroke.points[0], p));
  }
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

function isStraightLineModifier(e) {
  return !!(e && e.shiftKey);
}

function constrainToStraightLine(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return { x: to.x, y: to.y };
  const step = Math.PI / 4;
  const snapped = Math.round(Math.atan2(dy, dx) / step) * step;
  return {
    x: from.x + Math.cos(snapped) * dist,
    y: from.y + Math.sin(snapped) * dist
  };
}

function clampCanvasPoint(p) {
  return {
    x: Math.max(0, Math.min(overlayCanvas.width - 1, p.x)),
    y: Math.max(0, Math.min(overlayCanvas.height - 1, p.y))
  };
}

function clampImagePoint(p) {
  return {
    x: Math.max(0, Math.min(imageCanvas.width - 1, p.x)),
    y: Math.max(0, Math.min(imageCanvas.height - 1, p.y))
  };
}

function startPan(e) {
  try { overlayCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  isPanning = true;
  panStart = { x: e.clientX, y: e.clientY, panX, panY };
  stageWrap.classList.add('panning');
  hideStageBrushRing();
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
  refreshStageBrushRing();
}

function renderOverlay() {
  const w = overlayCanvas.width, h = overlayCanvas.height;
  octx.clearRect(0, 0, w, h);
  if (mask && showMask.checked) drawMaskOverlay();
  if (strokes.length) {
    renderMarkStrokesToLayer(w, h);
    octx.drawImage(marksLayerCanvas, 0, 0);
  }
}

function renderMarkStrokesToLayer(w, h) {
  if (!marksLayerCanvas) {
    marksLayerCanvas = document.createElement('canvas');
    marksLayerCtx = marksLayerCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (marksLayerCanvas.width !== w || marksLayerCanvas.height !== h) {
    marksLayerCanvas.width = w;
    marksLayerCanvas.height = h;
  }
  marksLayerCtx.clearRect(0, 0, w, h);
  for (const stroke of strokes) drawStroke(stroke, marksLayerCtx);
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
    layersEl.textContent = 'No layers yet.';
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
    const dl = document.createElement('button'); dl.textContent = 'Download'; dl.onclick = () => requestExport(layer.mask, `magic-cut-${slug(layer.name)}`, null, 'download');
    // const preview = document.createElement('button'); preview.textContent = 'Load'; preview.className = 'secondary'; preview.onclick = () => { mask = new Uint8Array(layer.mask); renderOverlay(); setButtonsForMask(true); setStatus(`${layer.name} loaded as current preview.`); };
    const large = document.createElement('button'); large.textContent = 'Large'; large.className = 'secondary'; large.onclick = () => openLargePreview(layer.mask, layer.name);
    const del = document.createElement('button'); del.textContent = 'Delete'; del.className = 'secondary'; del.onclick = () => { layers = layers.filter(x => x !== layer); renderLayers(); };
    // buttons.append(dl, preview, large, del);
    buttons.append(dl, large, del);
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

function getSidebarExportSettings() {
  return {
    edgeTighten: Math.max(0, Math.min(5, Number(edgeTightenEl ? edgeTightenEl.value : 0) || 0)),
    shapeSmooth: Math.max(0, Math.min(5, Number(shapeSmoothEl ? shapeSmoothEl.value : 0) || 0)),
    fringeCleanup: fringeCleanupEl ? fringeCleanupEl.checked : true,
  };
}

function getExportModalSettings() {
  return {
    edgeTighten: Math.max(0, Math.min(5, Number(exportEdgeTightenEl.value) || 0)),
    shapeSmooth: Math.max(0, Math.min(5, Number(exportShapeSmoothEl.value) || 0)),
    fringeCleanup: exportFringeCleanupEl.checked,
  };
}

function syncExportModalFromSidebar() {
  const settings = getSidebarExportSettings();
  exportEdgeTightenEl.value = settings.edgeTighten;
  exportEdgeTightenValue.textContent = settings.edgeTighten;
  exportShapeSmoothEl.value = settings.shapeSmooth;
  exportShapeSmoothValue.textContent = settings.shapeSmooth;
  exportFringeCleanupEl.checked = settings.fringeCleanup;
}

function syncSidebarFromExportModal() {
  const settings = getExportModalSettings();
  edgeTightenEl.value = settings.edgeTighten;
  edgeTightenValue.textContent = settings.edgeTighten;
  shapeSmoothEl.value = settings.shapeSmooth;
  shapeSmoothValue.textContent = settings.shapeSmooth;
  fringeCleanupEl.checked = settings.fringeCleanup;
  updateCurrentPreview();
}

function shouldSkipExportModal() {
  try { return localStorage.getItem(EXPORT_SKIP_KEY) === '1'; } catch (_) { return false; }
}

function setSkipExportModal(skip) {
  try {
    if (skip) localStorage.setItem(EXPORT_SKIP_KEY, '1');
    else localStorage.removeItem(EXPORT_SKIP_KEY);
  } catch (_) {}
}

function requestExport(maskToUse, filenamePrefix, batchLayers = null, intent = 'download') {
  if (batchLayers && !batchLayers.length) return;
  if (!batchLayers && !maskToUse) return;
  exportIntent = intent;
  exportFilenamePrefix = filenamePrefix;
  exportBatchLayers = batchLayers;
  exportModalMask = batchLayers ? batchLayers[0].mask : maskToUse;
  if (shouldSkipExportModal()) {
    performExport(getSidebarExportSettings());
    return;
  }
  openExportModal();
}

function openExportModal() {
  syncExportModalFromSidebar();
  exportSkipNextEl.checked = false;
  exportSourceMask = exportModalMask ? new Uint8Array(exportModalMask) : null;
  exportWorkMask = null;
  exportPreviewBox = null;
  exportBrushEdited = false;
  exportBrushMode = 'smooth';
  setExportBrushMode('smooth');
  exportBrushSection.classList.toggle('hidden', !!exportBatchLayers);
  exportTitle.textContent = exportBatchLayers
    ? `Smooth borders before downloading ${exportBatchLayers.length} layers`
    : (exportIntent === 'copy' ? 'Smooth borders before copy' : 'Smooth borders before export');
  exportConfirmBtn.textContent = exportBatchLayers
    ? `Download ${exportBatchLayers.length} PNGs`
    : (exportIntent === 'copy' ? 'Copy PNG' : 'Download PNG');
  exportModal.classList.remove('hidden');
  document.body.classList.add('modalOpen');
  hideStageBrushRing();
  rebuildExportWorkMask();
  renderExportPreviewInteractive();
  requestAnimationFrame(resetExportView);
}

function closeExportModal() {
  exportModal.classList.add('hidden');
  if (previewModal.classList.contains('hidden')) document.body.classList.remove('modalOpen');
  exportModalMask = null;
  exportBatchLayers = null;
  exportSourceMask = null;
  exportWorkMask = null;
  exportBaseFloatMask = null;
  exportPreviewBox = null;
  exportBrushDrawing = false;
  exportLastBrushPoint = null;
  exportPanning = false;
  exportPanStart = null;
  exportZoom = 1;
  exportPanX = 0;
  exportPanY = 0;
  exportPreview.classList.remove('panning', 'tempHand');
  exportPreviewCanvas.classList.add('hidden');
  exportPreviewPlaceholder.classList.remove('hidden');
  exportPreviewPlaceholder.textContent = 'Preview will appear here.';
  exportPreview.classList.add('muted');
  resetExportHistory();
  hideExportBrushRing();
}

function resetExportHistory() {
  exportUndoStack = [];
  exportRedoStack = [];
  updateExportHistoryButtons();
}

function cloneExportWorkMask() {
  return exportWorkMask ? new Float32Array(exportWorkMask) : null;
}

function updateExportHistoryButtons() {
  if (!exportUndoBtn || !exportRedoBtn) return;
  exportUndoBtn.disabled = exportUndoStack.length === 0 || !!exportBatchLayers;
  exportRedoBtn.disabled = exportRedoStack.length === 0 || !!exportBatchLayers;
}

function pushExportUndoBeforeStroke() {
  if (!exportWorkMask || exportBatchLayers) return;
  exportUndoStack.push(cloneExportWorkMask());
  if (exportUndoStack.length > EXPORT_UNDO_MAX) exportUndoStack.shift();
  exportRedoStack = [];
  updateExportHistoryButtons();
}

function exportUndoBrush() {
  if (!exportUndoStack.length || !exportWorkMask || exportBatchLayers) return;
  exportRedoStack.push(cloneExportWorkMask());
  exportWorkMask = exportUndoStack.pop();
  exportBrushEdited = exportUndoStack.length > 0;
  updateExportHistoryButtons();
  renderExportPreviewInteractive();
}

function exportRedoBrush() {
  if (!exportRedoStack.length || !exportWorkMask || exportBatchLayers) return;
  exportUndoStack.push(cloneExportWorkMask());
  exportWorkMask = exportRedoStack.pop();
  exportBrushEdited = true;
  updateExportHistoryButtons();
  renderExportPreviewInteractive();
}

function resetExportView() {
  if (!exportPreviewCanvas.width || exportPreviewCanvas.classList.contains('hidden')) return;
  const fit = Math.min(
    (exportPreview.clientWidth - 80) / exportPreviewCanvas.width,
    (exportPreview.clientHeight - 80) / exportPreviewCanvas.height,
    1
  );
  exportZoom = clamp(fit || 1, 0.05, 20);
  exportPanX = 0;
  exportPanY = 0;
  applyExportView();
}

function applyExportView() {
  if (!exportPreviewCanvas || exportPreviewCanvas.classList.contains('hidden')) return;
  exportPreviewCanvas.style.transform = `translate(-50%, -50%) translate(${exportPanX}px, ${exportPanY}px) scale(${exportZoom})`;
  exportZoomResetBtn.textContent = `${Math.round(exportZoom * 100)}%`;
  refreshExportBrushRing();
}

function exportZoomBy(factor) {
  const r = exportPreview.getBoundingClientRect();
  const p = exportLastPointerClient || { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  exportZoomAt(factor, p.x, p.y);
}

function exportZoomAt(factor, clientX, clientY) {
  if (!exportPreviewCanvas.width || exportPreviewCanvas.classList.contains('hidden')) return;
  const r = exportPreview.getBoundingClientRect();
  const cx = clientX - (r.left + r.width / 2);
  const cy = clientY - (r.top + r.height / 2);
  const before = exportZoom;
  const worldX = (cx - exportPanX) / before;
  const worldY = (cy - exportPanY) / before;
  exportZoom = clamp(exportZoom * factor, 0.05, 20);
  exportPanX = cx - worldX * exportZoom;
  exportPanY = cy - worldY * exportZoom;
  applyExportView();
}

function exportWheelZoom(e) {
  if (!exportPreviewCanvas.width || exportPreviewCanvas.classList.contains('hidden')) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
  exportZoomAt(factor, e.clientX, e.clientY);
}

function startExportPan(e) {
  e.preventDefault();
  try { exportPreview.setPointerCapture(e.pointerId); } catch (_) {}
  exportPanning = true;
  exportPanStart = { x: e.clientX, y: e.clientY, panX: exportPanX, panY: exportPanY };
  exportPreview.classList.add('panning');
  hideExportBrushRing();
}

function moveExportPan(e) {
  if (!exportPanStart) return;
  exportPanX = exportPanStart.panX + (e.clientX - exportPanStart.x);
  exportPanY = exportPanStart.panY + (e.clientY - exportPanStart.y);
  applyExportView();
}

function stopExportPan() {
  exportPanning = false;
  exportPanStart = null;
  exportPreview.classList.remove('panning');
}

function exportPointerDown(e) {
  if (!exportPreviewCanvas.width || exportPreviewCanvas.classList.contains('hidden')) return;
  exportLastPointerClient = { x: e.clientX, y: e.clientY };
  const usePan = e.button === 1 || e.button === 2 || spaceDown || e.altKey || e.ctrlKey || e.metaKey;
  if (usePan) return startExportPan(e);
  if (e.button !== 0 || exportBatchLayers || !exportWorkMask) return;
  exportBrushDrawing = true;
  try { exportPreview.setPointerCapture(e.pointerId); } catch (_) {}
  const p = exportBrushPoint(e);
  if (!p) return;
  pushExportUndoBeforeStroke();
  exportBrushStartPoint = { x: p.x, y: p.y };
  exportLastBrushPoint = p;
  applyExportBrush(p.x, p.y);
  exportBrushEdited = true;
  renderExportPreviewInteractive();
}

function exportPointerMove(e) {
  if (exportModal.classList.contains('hidden')) return;
  exportLastPointerClient = { x: e.clientX, y: e.clientY };
  if (exportPanning) {
    moveExportPan(e);
    hideExportBrushRing();
    return;
  }
  updateExportBrushRing(e);
  if (!exportBrushDrawing || !exportWorkMask || !exportLastBrushPoint) return;
  let p = exportBrushPoint(e);
  if (!p) return;
  if (isStraightLineModifier(e) && exportBrushStartPoint) {
    p = clampImagePoint(constrainToStraightLine(exportBrushStartPoint, p));
  }
  const dx = p.x - exportLastBrushPoint.x;
  const dy = p.y - exportLastBrushPoint.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 3));
  for (let i = 1; i <= steps; i++) {
    applyExportBrush(
      exportLastBrushPoint.x + dx * i / steps,
      exportLastBrushPoint.y + dy * i / steps
    );
  }
  exportLastBrushPoint = p;
  renderExportPreviewInteractive();
}

function exportPointerUp() {
  if (exportPanning) stopExportPan();
  if (!exportBrushDrawing) return;
  exportBrushDrawing = false;
  exportLastBrushPoint = null;
  exportBrushStartPoint = null;
}

function setExportBrushMode(next) {
  exportBrushMode = next;
  exportBrushSmoothBtn.classList.toggle('active', next === 'smooth');
  exportBrushShrinkBtn.classList.toggle('active', next === 'shrink');
  exportBrushExpandBtn.classList.toggle('active', next === 'expand');
  exportBrushEraseBtn.classList.toggle('active', next === 'erase');
  refreshExportBrushRing();
}

function rebuildExportWorkMask() {
  if (!exportSourceMask) {
    exportWorkMask = null;
    exportBaseFloatMask = null;
    exportPreviewBox = null;
    return;
  }
  const settings = getExportModalSettings();
  const binary = makeExportMask(exportSourceMask, settings);
  exportWorkMask = new Float32Array(binary.length);
  for (let i = 0; i < binary.length; i++) exportWorkMask[i] = binary[i];
  const passes = Math.max(0, Math.min(4, settings.shapeSmooth || 0));
  for (let p = 0; p < passes; p++) exportWorkMask = boxBlurFloat(exportWorkMask, imageCanvas.width, imageCanvas.height);
  for (let i = 0; i < exportWorkMask.length; i++) {
    if (binary[i]) exportWorkMask[i] = Math.max(exportWorkMask[i], 0.84);
    else exportWorkMask[i] = Math.min(exportWorkMask[i], 0.16);
  }
  exportBaseFloatMask = new Float32Array(exportWorkMask);
  exportPreviewBox = getMaskBoundsFromAlpha(exportWorkMask);
  exportBrushEdited = false;
  resetExportHistory();
}

function getMaskBoundsFromAlpha(alphaMask, threshold = 0.5) {
  if (!alphaMask) return null;
  const w = imageCanvas.width, h = imageCanvas.height;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      if (alphaMask[i] < threshold) continue;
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

function renderExportPreviewInteractive() {
  if (!exportSourceMask) return;
  const settings = getExportModalSettings();
  const canvas = exportBatchLayers
    ? makeCutoutCanvas(exportSourceMask, null, true, settings)
    : makeCutoutCanvas(exportSourceMask, null, true, settings, exportWorkMask);
  if (!canvas) {
    exportPreview.classList.add('muted');
    exportPreviewPlaceholder.classList.remove('hidden');
    exportPreviewPlaceholder.textContent = 'Nothing to export yet.';
    exportPreviewCanvas.classList.add('hidden');
    return;
  }
  exportPreview.classList.remove('muted');
  exportPreviewPlaceholder.classList.add('hidden');
  exportPreviewCanvas.classList.remove('hidden');
  exportPreviewCanvas.width = canvas.width;
  exportPreviewCanvas.height = canvas.height;
  const pctx = exportPreviewCanvas.getContext('2d');
  pctx.clearRect(0, 0, canvas.width, canvas.height);
  pctx.drawImage(canvas, 0, 0);
  if (!exportBatchLayers) exportPreviewBox = getMaskBoundsFromAlpha(exportWorkMask);
  applyExportView();
}

function exportBrushPoint(e) {
  const r = exportPreview.getBoundingClientRect();
  if (!exportPreviewBox || !exportPreviewCanvas.width) return null;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const w = exportPreviewCanvas.width;
  const h = exportPreviewCanvas.height;
  const localX = (e.clientX - cx - exportPanX + w / 2) / exportZoom;
  const localY = (e.clientY - cy - exportPanY + h / 2) / exportZoom;
  if (localX < 0 || localY < 0 || localX >= w || localY >= h) return null;
  return {
    x: exportPreviewBox.x + localX,
    y: exportPreviewBox.y + localY
  };
}

function applyExportBrush(cx, cy) {
  const w = imageCanvas.width, h = imageCanvas.height;
  const radius = Number(exportBrushSizeEl.value) || 28;
  const strength = (Number(exportBrushStrengthEl.value) || 70) / 100;
  if (exportBrushMode === 'smooth') applyExportSmoothBrush(cx, cy, radius, strength, w, h);
  else if (exportBrushMode === 'shrink') applyExportMorphBrush(cx, cy, radius, strength, w, h, 'shrink');
  else if (exportBrushMode === 'expand') applyExportMorphBrush(cx, cy, radius, strength, w, h, 'expand');
  else applyExportEraseBrush(cx, cy, radius, strength, w, h);
}

function applyExportEraseBrush(cx, cy, radius, strength, w, h) {
  if (!exportBaseFloatMask) return;
  const ir = Math.ceil(radius);
  for (let dy = -ir; dy <= ir; dy++) {
    for (let dx = -ir; dx <= ir; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const x = Math.round(cx) + dx, y = Math.round(cy) + dy;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const i = y * w + x;
      const t = strength * (1 - dist / radius);
      exportWorkMask[i] = clamp(exportWorkMask[i] * (1 - t) + exportBaseFloatMask[i] * t, 0, 1);
    }
  }
}

function isNearAlphaBoundary(alphaMask, w, h, x, y, range) {
  const i = y * w + x;
  const v = alphaMask[i];
  for (let dy = -range; dy <= range; dy++) {
    for (let dx = -range; dx <= range; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || xx >= w || yy < 0 || yy >= h) return true;
      const nv = alphaMask[yy * w + xx];
      if ((v >= 0.5) !== (nv >= 0.5)) return true;
      if (Math.abs(v - nv) > 0.22) return true;
    }
  }
  return false;
}

function applyExportSmoothBrush(cx, cy, radius, strength, w, h) {
  const ir = Math.ceil(radius);
  const blurR = 2;
  for (let dy = -ir; dy <= ir; dy++) {
    for (let dx = -ir; dx <= ir; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const x = Math.round(cx) + dx, y = Math.round(cy) + dy;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const i = y * w + x;
      const val = exportWorkMask[i];
      if (!isNearAlphaBoundary(exportWorkMask, w, h, x, y, 3) && val > 0.92) continue;
      if (!isNearAlphaBoundary(exportWorkMask, w, h, x, y, 3) && val < 0.08) continue;
      let sum = 0, count = 0;
      for (let by = -blurR; by <= blurR; by++) {
        for (let bx = -blurR; bx <= blurR; bx++) {
          const xx = x + bx, yy = y + by;
          if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
          sum += exportWorkMask[yy * w + xx];
          count++;
        }
      }
      const blurred = sum / count;
      const t = strength * (1 - dist / radius);
      exportWorkMask[i] = clamp(exportWorkMask[i] * (1 - t) + blurred * t, 0, 1);
    }
  }
}

function applyExportMorphBrush(cx, cy, radius, strength, w, h, mode) {
  const ir = Math.ceil(radius);
  const next = exportWorkMask.slice();
  for (let dy = -ir; dy <= ir; dy++) {
    for (let dx = -ir; dx <= ir; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const x = Math.round(cx) + dx, y = Math.round(cy) + dy;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      if (!isNearAlphaBoundary(exportWorkMask, w, h, x, y, 4)) continue;
      let best = mode === 'expand' ? 0 : 1;
      for (let by = -1; by <= 1; by++) {
        for (let bx = -1; bx <= 1; bx++) {
          const xx = x + bx, yy = y + by;
          if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
          const v = exportWorkMask[yy * w + xx];
          best = mode === 'expand' ? Math.max(best, v) : Math.min(best, v);
        }
      }
      const t = strength * (1 - dist / radius);
      const i = y * w + x;
      next[i] = clamp(exportWorkMask[i] * (1 - t) + best * t, 0, 1);
    }
  }
  exportWorkMask = next;
}

function updateExportPreview() {
  renderExportPreviewInteractive();
}

function confirmExport() {
  const settings = getExportModalSettings();
  setSkipExportModal(exportSkipNextEl.checked);
  syncSidebarFromExportModal();
  performExport(settings);
  closeExportModal();
}

function performExport(settings) {
  const floatMask = (!exportBatchLayers && exportWorkMask) ? exportWorkMask : null;
  if (exportBatchLayers && exportBatchLayers.length) {
    const batch = exportBatchLayers.slice();
    exportBatchLayers = null;
    exportModalMask = null;
    exportSourceMask = null;
    exportWorkMask = null;
    batch.forEach((layer, i) => {
      setTimeout(() => downloadCanvas(
        makeCutoutCanvas(layer.mask, null, false, settings),
        uniqueFilename(`magic-cut-${slug(layer.name)}`)
      ), i * 250);
    });
    setStatus(`Downloading ${batch.length} layers with your border settings.`);
    return;
  }
  const maskToUse = exportSourceMask || exportModalMask;
  const prefix = exportFilenamePrefix;
  const intent = exportIntent;
  exportModalMask = null;
  exportBatchLayers = null;
  exportSourceMask = null;
  exportWorkMask = null;
  const out = makeCutoutCanvas(maskToUse, null, false, settings, floatMask);
  if (!out) return setStatus('Nothing to export.');
  if (intent === 'copy') copyExportCanvas(out);
  else downloadCanvas(out, uniqueFilename(prefix));
}

async function copyExportCanvas(out) {
  if (!out || !navigator.clipboard || !window.ClipboardItem) return setStatus('Clipboard image copy is not supported in this browser. Use Download instead.');
  out.toBlob(async blob => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus('Transparent PNG copied to clipboard.');
    } catch (_) {
      setStatus('Could not copy PNG. Use Download instead.');
    }
  }, 'image/png');
}

function downloadAllLayers() {
  requestExport(null, 'magic-cut-layer', layers.slice(), 'download');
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

function makeAlphaMask(cleanMask, exportSettings = null) {
  const settings = exportSettings || getSidebarExportSettings();
  const smoothAmount = Math.max(0, settings.shapeSmooth || 0);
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
  const useFloatAlpha = alphaForPixels instanceof Float32Array;
  const tmp = document.createElement('canvas');
  tmp.width = baseW; tmp.height = baseH;
  const tmpCtx = tmp.getContext('2d');
  const src = ctx.getImageData(0, 0, baseW, baseH);
  for (let i = 0, j = 0; i < maskForPixels.length; i++, j += 4) {
    const alpha = useFloatAlpha
      ? alphaForPixels[i]
      : (alphaForPixels ? alphaForPixels[i] : (maskForPixels[i] ? 1 : 0));
    if (alpha <= 0) {
      src.data[j] = 0; src.data[j+1] = 0; src.data[j+2] = 0; src.data[j+3] = 0;
    } else {
      src.data[j+3] = Math.max(0, Math.min(255, Math.round(alpha * 255)));
    }
  }
  tmpCtx.putImageData(src, 0, 0);
  return tmp;
}

function makeCutoutCanvas(maskToUse, scaleOverride = null, preview = false, exportSettings = null, floatMaskOverride = null) {
  if (!maskToUse) return null;
  const settings = exportSettings || getSidebarExportSettings();
  let cleanMask;
  let alphaMask;
  if (floatMaskOverride) {
    alphaMask = floatMaskOverride;
    cleanMask = new Uint8Array(floatMaskOverride.length);
    for (let i = 0; i < cleanMask.length; i++) cleanMask[i] = floatMaskOverride[i] >= 0.5 ? 1 : 0;
  } else {
    cleanMask = makeExportMask(maskToUse, settings);
    alphaMask = makeAlphaMask(cleanMask, settings);
  }
  const box = floatMaskOverride ? getMaskBoundsFromAlpha(floatMaskOverride) : getMaskBounds(cleanMask);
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

function makeExportMask(maskToUse, exportSettings = null) {
  const settings = exportSettings || getSidebarExportSettings();
  let out = new Uint8Array(maskToUse);
  const w = imageCanvas.width, h = imageCanvas.height;
  const tighten = Math.max(0, Math.min(5, settings.edgeTighten || 0));
  for (let i = 0; i < tighten; i++) out = erode(out, w, h);
  if (settings.fringeCleanup) out = removeBackgroundFringe(out, w, h);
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

function keyDown(e) {
  const inInput = e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName);

  if (!exportModal.classList.contains('hidden')) {
    if (inInput) {
      if (e.key === 'Escape') closeExportModal();
      return;
    }
    if (e.code === 'Space') { spaceDown = true; exportPreview.classList.add('tempHand'); hideExportBrushRing(); e.preventDefault(); return; }
    if (e.key === 'Escape') { closeExportModal(); return; }
    if (e.key === 'Enter') { e.preventDefault(); confirmExport(); return; }
    if (e.key === '+' || e.key === '=') { exportZoomBy(1.18); return; }
    if (e.key === '-' || e.key === '_') { exportZoomBy(1 / 1.18); return; }
    if (e.key === '0') { resetExportView(); return; }
    if (e.key === 'ArrowLeft') { exportPanX += 40; applyExportView(); return; }
    if (e.key === 'ArrowRight') { exportPanX -= 40; applyExportView(); return; }
    if (e.key === 'ArrowUp') { exportPanY += 40; applyExportView(); return; }
    if (e.key === 'ArrowDown') { exportPanY -= 40; applyExportView(); return; }
    if (e.key === '[') {
      exportBrushSizeEl.value = clamp(Number(exportBrushSizeEl.value) - 4, Number(exportBrushSizeEl.min), Number(exportBrushSizeEl.max));
      exportBrushSizeValue.textContent = exportBrushSizeEl.value;
      refreshExportBrushRing();
      return;
    }
    if (e.key === ']') {
      exportBrushSizeEl.value = clamp(Number(exportBrushSizeEl.value) + 4, Number(exportBrushSizeEl.min), Number(exportBrushSizeEl.max));
      exportBrushSizeValue.textContent = exportBrushSizeEl.value;
      refreshExportBrushRing();
      return;
    }
    if (e.key.toLowerCase() === 'e') { setExportBrushMode('erase'); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) { e.preventDefault(); exportRedoBrush(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); exportUndoBrush(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); exportRedoBrush(); return; }
    return;
  }

  if (inInput) return;
  if (e.code === 'Space') {
    spaceDown = true;
    updateCursorMode();
    hideStageBrushRing();
    e.preventDefault();
    return;
  }
  if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') { modifierPanDown = true; updateCursorMode(); refreshStageBrushRing(); }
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
  else if (e.key.toLowerCase() === 'd') { if (!downloadBtn.disabled) requestExport(mask, 'magic-cut-current', null, 'download'); }
  else if (e.key === '+' || e.key === '=') zoomBy(1.18);
  else if (e.key === '-' || e.key === '_') zoomBy(1/1.18);
  else if (e.key === '0') resetView();
  else if (e.key === 'ArrowLeft') { panX += 40; applyView(); }
  else if (e.key === 'ArrowRight') { panX -= 40; applyView(); }
  else if (e.key === 'ArrowUp') { panY += 40; applyView(); }
  else if (e.key === 'ArrowDown') { panY -= 40; applyView(); }
}
function keyUp(e) {
  if (!exportModal.classList.contains('hidden') && e.code === 'Space') {
    spaceDown = false;
    exportPreview.classList.remove('tempHand');
    refreshExportBrushRing();
    return;
  }
  if (e.code === 'Space') spaceDown = false;
  if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') modifierPanDown = false;
  updateCursorMode();
  refreshStageBrushRing();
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

function setBrush(v) { brush.value = clamp(v, Number(brush.min), Number(brush.max)); brushValue.textContent = brush.value; refreshStageBrushRing(); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'layer'; }
