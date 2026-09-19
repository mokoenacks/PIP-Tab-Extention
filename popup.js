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

function openPipFromTab(url) {
  if (!('documentPictureInPicture' in window)) {
    alert('Document Picture-in-Picture not supported.');
    return;
  }

  // Tell background script to apply the network rule for this tab
  chrome.runtime.sendMessage({ action: 'openPip', url: url });
}