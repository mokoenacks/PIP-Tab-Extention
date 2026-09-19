chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openPip') {
    handleOpenPip(message.url, message.width, message.height, message.zoom)
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; 
  }
  if (message.action === 'getCurrentTab') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      sendResponse({ url: tabs[0]?.url || '' });
    });
    return true;
  }
  // Cleanup rule when PiP is closed
  if (message.action === 'cleanupPip') {
    chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [sender.tab.id] });
  }
});

async function handleOpenPip(url, width = 720, height = 480, zoom = 1.0) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) throw new Error('No active tab found.');

  // 1. SECURE: Apply header stripping ONLY to this specific Tab ID
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [tab.id], // Clear existing rule for this tab if any
    addRules: [{
      id: tab.id, 
      priority: 1,
      action: {
        type: "modifyHeaders",
        responseHeaders: [
          { header: "x-frame-options", operation: "remove" },
          { header: "content-security-policy", operation: "remove" }
        ]
      },
      condition: {
        tabIds: [tab.id], // The rule only works inside this specific tab
        resourceTypes: ["sub_frame"]
      }
    }]
  });

  // 2. Launch the PiP
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: openDocumentPip,
    args: [url, width, height, zoom]
  });
}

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
      
      // SECURE: Removed allow-popups-to-escape-sandbox
      iframe.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation';
      
      // SECURE: Removed camera, microphone, and payment APIs
      iframe.allow = 'autoplay; fullscreen';
      
      pipWin.document.body.appendChild(iframe);

      // Clean up the network rule when the user closes the PiP window
      pipWin.addEventListener('pagehide', () => {
        chrome.runtime.sendMessage({ action: 'cleanupPip' });
      });
    });
}