const MENU_ID = 'qnt-open';

// New tab id -> element locator to click once its page is ready.
const pending = new Map();

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Open in new tab (Qualys)',
    contexts: ['all'],
    documentUrlPatterns: chrome.runtime.getManifest().content_scripts[0].matches,
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab) return;
  chrome.tabs.sendMessage(tab.id, { cmd: 'menu' }, { frameId: info.frameId ?? 0 });
});

// Content scripts only run on the Qualys hosts in the manifest, so only open
// URLs on the same origin as the page that asked.
const isSameOrigin = (u, sender) => {
  try {
    return new URL(u).origin === sender.origin;
  } catch {
    return false;
  }
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !sender.tab) return;

  if (msg.cmd === 'dup' && isSameOrigin(msg.url, sender)) {
    chrome.tabs.create({
      url: msg.url,
      active: true,
      index: sender.tab.index + 1,
      openerTabId: sender.tab.id,
    }).then((tab) => pending.set(tab.id, msg.loc));
    return;
  }

  if (msg.cmd === 'ready') {
    const loc = pending.get(sender.tab.id);
    pending.delete(sender.tab.id);
    sendResponse(loc || null);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => pending.delete(tabId));
