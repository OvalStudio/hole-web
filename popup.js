// HOLE.WEB Popup Launcher
(() => {
  const btnEat = document.getElementById('btn-eat-page');
  const btnArena = document.getElementById('btn-city-arena');
  const statusEl = document.getElementById('status-msg');
  const statWeb = document.getElementById('stat-web');
  const statArena = document.getElementById('stat-arena');

  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['holeweb_web_eaten', 'holeweb_arena_best'], (res) => {
      statWeb.textContent = String(res.holeweb_web_eaten || 0);
      statArena.textContent = String(res.holeweb_arena_best || 0);
    });
  }

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.classList.remove('hidden');
  }

  btnEat.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) {
        showStatus('No active tab found—launch City Arena instead!');
        return;
      }
      const url = tab.url || '';
      if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('edge://') || url.startsWith('about:') || url.includes('chromewebstore.google.com')) {
        showStatus('Chrome protects system/new-tab pages! Open any website (YouTube, Wikipedia, Google) OR click Play City Arena below.');
        return;
      }
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['webpage_hole.js']
      });
      window.close();
    } catch (err) {
      showStatus('Cannot run on this restricted page—try Wikipedia, YouTube, Google, or launch City Arena!');
    }
  });

  btnArena.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('arena.html') });
    window.close();
  });
})();
