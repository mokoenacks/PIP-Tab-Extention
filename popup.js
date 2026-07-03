document.getElementById('openBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) {
    document.getElementById('status').textContent = '❌ No active tab';
    return;
  }

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: openPipFromTab,
    args: [tab.url]
  }).catch(err => {
    document.getElementById('status').textContent = '❌ ' + err.message;
  });

  window.close();
});

// This function runs in the page context (therefore it has access to documentPictureInPicture)
function openPipFromTab(url) {
  if (!('documentPictureInPicture' in window)) {
    alert('Document Picture-in-Picture not supported. Please use Chrome 116 or newer.');
    return;
  }

  documentPictureInPicture.requestWindow({ width: 720, height: 480 })
    .then(pipWin => {
      pipWin.document.title = 'PIP: ' + url;
      pipWin.document.body.style.margin = '0';
      pipWin.document.body.style.overflow = 'hidden';
      pipWin.document.body.style.background = '#000';

      const iframe = pipWin.document.createElement('iframe');
      iframe.src = url;
      iframe.style.width = '100%';
      iframe.style.height = '100vh';
      iframe.style.border = 'none';
      iframe.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
      iframe.allow = 'autoplay; camera; microphone; payment';
      pipWin.document.body.appendChild(iframe);
    })
    .catch(err => {
      alert('Failed to open PIP: ' + err.message);
    });
}