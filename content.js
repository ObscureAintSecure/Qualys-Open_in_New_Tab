// Qualys widgets navigate from React click handlers (no href), and the router
// can't be stopped once it runs. So we never let the click reach the app in
// this tab. Instead we record where the element is and ask the background to
// open a copy of this page in a new tab, where we replay the click.
(() => {
  const REPLAY_TIMEOUT_MS = 30000;
  const TICK_MS = 250;
  const STABLE_TICKS = 3; // element must hold still this long (chart load animations)
  let lastContext = null;  // { target, clientX, clientY } from the last right-click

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
  // getAttribute, not className: on SVG elements className is an object.
  // Hover/selection state classes are dropped: the element is hovered when the
  // user clicks it, but not in the new tab (e.g. highcharts-point-hover).
  const STATE_CLASS = /-(hover|inactive|select|selected|active)$/;
  const sigOf = (el) => el.tagName + '.' +
    (el.getAttribute('class') || '').split(/\s+/).filter((c) => c && !STATE_CLASS.test(c)).join(' ');
  const sameSig = (sig) => [...document.body.getElementsByTagName(sig.split('.')[0])].filter((n) => sigOf(n) === sig);

  const pathOf = (el) => {
    const path = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (!n.parentElement) return null;
      path.unshift([...n.parentElement.children].indexOf(n));
    }
    return path;
  };

  const atPath = (path) => {
    let n = document.body;
    for (const i of path) {
      n = n && n.children[i];
      if (!n) return null;
    }
    return n;
  };

  // Scroll offsets of the window and any scrolled ancestor, so lazy-rendered
  // widgets below the fold get rendered in the new tab too.
  const scrollsOf = (el) => {
    const scrolls = [{ path: null, top: window.scrollY, left: window.scrollX }];
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      if (n.scrollTop || n.scrollLeft) scrolls.push({ path: pathOf(n), top: n.scrollTop, left: n.scrollLeft });
    }
    return scrolls;
  };

  const locate = (el, clientX, clientY) => {
    const path = pathOf(el);
    if (!path) return null;
    const sig = sigOf(el);
    const all = sameSig(sig);
    const r = el.getBoundingClientRect();
    // Where inside the element the user clicked, as a fraction of its box.
    // Matters for chart shapes like doughnut slices, whose box center can be off the shape.
    const rel = r.width && r.height && clientX != null
      ? { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height }
      : { x: 0.5, y: 0.5 };
    return { path, sig, nth: all.indexOf(el), total: all.length, rel, scrolls: scrollsOf(el) };
  };

  const resolve = ({ path, sig, nth, total }) => {
    const n = atPath(path);
    if (n && sigOf(n) === sig) return n;
    // Layout shifted (e.g. a banner): fall back once every match has rendered.
    const all = sameSig(sig);
    return all.length === total ? all[nth] : null;
  };

  const restoreScroll = (scrolls) => {
    for (const s of scrolls || []) {
      if (!s.path) {
        if (window.scrollY !== s.top || window.scrollX !== s.left) window.scrollTo(s.left, s.top);
        continue;
      }
      const n = atPath(s.path);
      if (n && (n.scrollTop !== s.top || n.scrollLeft !== s.left)) {
        n.scrollTop = s.top;
        n.scrollLeft = s.left;
      }
    }
  };

  // HTML widgets only need a click. Chart libraries (Highcharts) pick the
  // clicked point from hover state, so SVG shapes get a full mouse sequence
  // at the same spot the user clicked.
  const fire = (el, rel) => {
    if (!(el instanceof SVGElement) && typeof el.click === 'function') return el.click();
    const r = el.getBoundingClientRect();
    const opts = {
      bubbles: true, cancelable: true, composed: true, view: window, button: 0,
      clientX: r.left + r.width * rel.x, clientY: r.top + r.height * rel.y,
    };
    const P = window.PointerEvent || MouseEvent;
    el.dispatchEvent(new P('pointerover', { ...opts, pointerType: 'mouse' }));
    el.dispatchEvent(new MouseEvent('mouseover', opts));
    el.dispatchEvent(new P('pointermove', { ...opts, pointerType: 'mouse' }));
    el.dispatchEvent(new MouseEvent('mousemove', opts));
    el.dispatchEvent(new P('pointerdown', { ...opts, pointerType: 'mouse', buttons: 1 }));
    el.dispatchEvent(new MouseEvent('mousedown', { ...opts, buttons: 1 }));
    el.dispatchEvent(new P('pointerup', { ...opts, pointerType: 'mouse' }));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    el.dispatchEvent(new MouseEvent('click', opts));
  };

  const openCopy = (el, clientX, clientY) => {
    const loc = locate(el, clientX, clientY);
    if (loc) chrome.runtime.sendMessage({ cmd: 'dup', url: location.href, loc });
  };

  const shouldHandle = (el) => !isRealLink(el) && looksClickable(el);

  // Ctrl/Cmd+click.
  window.addEventListener('click', (e) => {
    if (!e.isTrusted || !(e.ctrlKey || e.metaKey) || !shouldHandle(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openCopy(e.target, e.clientX, e.clientY);
  }, true);

  // Middle-click. mousedown preventDefault stops Chrome's autoscroll cursor.
  window.addEventListener('mousedown', (e) => {
    if (e.button === 1 && shouldHandle(e.target)) e.preventDefault();
  }, true);

  window.addEventListener('auxclick', (e) => {
    if (e.button !== 1 || !shouldHandle(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openCopy(e.target, e.clientX, e.clientY);
  }, true);

  // Right-click menu item.
  window.addEventListener('contextmenu', (e) => {
    lastContext = { target: e.target, clientX: e.clientX, clientY: e.clientY };
  }, true);

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.cmd === 'menu' && lastContext && lastContext.target.isConnected) {
      openCopy(lastContext.target, lastContext.clientX, lastContext.clientY);
    }
  });

  // In a tab we opened: scroll to where the user was, wait for the element to
  // render and stop moving, then click it.
  chrome.runtime.sendMessage({ cmd: 'ready' }, (loc) => {
    if (chrome.runtime.lastError || !loc) return;
    const start = Date.now();
    let lastBox = '';
    let still = 0;
    const tick = () => {
      if (Date.now() - start > REPLAY_TIMEOUT_MS) return;
      const el = resolve(loc);
      if (!el) {
        restoreScroll(loc.scrolls);
        return setTimeout(tick, TICK_MS);
      }
      const r = el.getBoundingClientRect();
      const box = [r.left, r.top, r.width, r.height].map(Math.round).join();
      still = box === lastBox && r.width > 0 ? still + 1 : 0;
      lastBox = box;
      if (still < STABLE_TICKS) {
        if (r.bottom < 0 || r.top > innerHeight) el.scrollIntoView({ block: 'center' });
        return setTimeout(tick, TICK_MS);
      }
      fire(el, loc.rel || { x: 0.5, y: 0.5 });
    };
    tick();
  });
})();
