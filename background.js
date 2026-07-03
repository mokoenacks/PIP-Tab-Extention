// Listen for messages from the popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openPip') {
    handleOpenPip(message.url, message.width, message.height, message.zoom)
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep message channel open for async response
  }
  // return current tab info for popup
  if (message.action === 'getCurrentTab') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      sendResponse({ url: tabs[0]?.url || '' });
    });
    return true;
  }
});

async function handleOpenPip(url, width = 720, height = 480, zoom = 1.0) {
  // Find the active tab to execute the script in
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) throw new Error('No active tab found.');

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: openDocumentPip,
    args: [url, width, height, zoom]
  });
}

// This function runs in the page context
function openDocumentPip(url, width, height, zoom) {
  if (!('documentPictureInPicture' in window)) {
    throw new Error('Document PIP API not supported.');
  }

  return documentPictureInPicture.requestWindow({ width, height })
    .then(pipWin => {
      pipWin.document.title = 'PIP: ' + url;
      pipWin.document.body.style.margin = '0';
      pipWin.document.body.style.overflow = 'hidden';
      pipWin.document.body.style.background = '#000';

      const iframe = pipWin.document.createElement('iframe');
      iframe.src = url;
      iframe.style.border = 'none';
      iframe.style.transform = `scale(${zoom})`;
      iframe.style.transformOrigin = '0 0';
      iframe.style.width = (100 / zoom) + '%';
      iframe.style.height = (100 / zoom) + '%';
      iframe.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
      iframe.allow = 'autoplay; camera; microphone; payment';
      pipWin.document.body.appendChild(iframe);

      pipWin.addEventListener('pagehide', () => {
        // PIP closed
      });
    });
}