// Qualys widgets navigate from React click handlers (no href), and the router
// can't be stopped once it runs. So we never let the click reach the app in
// this tab. Instead we record where the element is and ask the background to
// open a copy of this page in a new tab, where we replay the click.
(() => {
  const REPLAY_TIMEOUT_MS = 30000;
  let lastContextTarget = null;

  const isRealLink = (el) => {
    const a = el && el.closest && el.closest('a[href]');
    if (!a) return false;
    const h = a.getAttribute('href');
    return !!h && h !== '#' && !h.startsWith('javascript:');
  };

  const looksClickable = (el) =>
    el instanceof Element && getComputedStyle(el).cursor === 'pointer';

  // Element locator: child-index path from <body>, plus tag/class signature
  // and its position among same-signature elements as a fallback.
  const sigOf = (el) => el.tagName + '.' + el.className;
  const sameSig = (sig) => [...document.body.getElementsByTagName(sig.split('.')[0])].filter((n) => sigOf(n) === sig);

  const locate = (el) => {
    const path = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (!n.parentElement) return null;
      path.unshift([...n.parentElement.children].indexOf(n));
    }
    const sig = sigOf(el);
    const all = sameSig(sig);
    return { path, sig, nth: all.indexOf(el), total: all.length };
  };

  const resolve = ({ path, sig, nth, total }) => {
    let n = document.body;
    for (const i of path) {
      n = n && n.children[i];
      if (!n) break;
    }
    if (n && sigOf(n) === sig) return n;
    // Layout shifted (e.g. a banner): fall back once every match has rendered.
    const all = sameSig(sig);
    return all.length === total ? all[nth] : null;
  };

  const openCopy = (el) => {
    const loc = locate(el);
    if (loc) chrome.runtime.sendMessage({ cmd: 'dup', url: location.href, loc });
  };

  const shouldHandle = (el) => !isRealLink(el) && looksClickable(el);

  // Ctrl/Cmd+click.
  window.addEventListener('click', (e) => {
    if (!e.isTrusted || !(e.ctrlKey || e.metaKey) || !shouldHandle(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openCopy(e.target);
  }, true);

  // Middle-click. mousedown preventDefault stops Chrome's autoscroll cursor.
  window.addEventListener('mousedown', (e) => {
    if (e.button === 1 && shouldHandle(e.target)) e.preventDefault();
  }, true);

  window.addEventListener('auxclick', (e) => {
    if (e.button !== 1 || !shouldHandle(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openCopy(e.target);
  }, true);

  // Right-click menu item.
  window.addEventListener('contextmenu', (e) => { lastContextTarget = e.target; }, true);

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.cmd === 'menu' && lastContextTarget && lastContextTarget.isConnected) {
      openCopy(lastContextTarget);
    }
  });

  // In a tab we opened: wait for the element to render, then click it.
  chrome.runtime.sendMessage({ cmd: 'ready' }, (loc) => {
    if (chrome.runtime.lastError || !loc) return;
    const start = Date.now();
    const tick = () => {
      const el = resolve(loc);
      if (el) return el.click();
      if (Date.now() - start < REPLAY_TIMEOUT_MS) setTimeout(tick, 250);
    };
    tick();
  });
})();
