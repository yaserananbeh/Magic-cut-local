const MENU_ID = 'magic-cut-open-image';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Open in Magic Cut Local',
    contexts: ['image']
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID || !info.srcUrl) return;
  const editorUrl = chrome.runtime.getURL('editor.html') + '?src=' + encodeURIComponent(info.srcUrl);
  await chrome.tabs.create({ url: editorUrl });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'FETCH_IMAGE_AS_DATA_URL') return false;

  (async () => {
    try {
      const response = await fetch(message.url, { credentials: 'include', cache: 'force-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      sendResponse({ ok: true, dataUrl, mime: blob.type || 'image/png' });
    } catch (error) {
      sendResponse({ ok: false, error: error.message || String(error) });
    }
  })();

  return true;
});

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image blob'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
