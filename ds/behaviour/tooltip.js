/* Tooltips (ds/core/components/tooltip.css): a control's name, shown on
   hover and on keyboard focus. Each is drawn in the top layer, so no panel
   cuts it, and placed against the window: on the side the control asks for
   if it fits there, on the other side if not, and always inside the edges.

   Under the pointer it waits --delay-hint, unless another was just showing
   (within --delay-hint-warm): then it shows at once, as the pointer runs
   along a row of controls. On keyboard focus it shows at once. The pointer
   can move onto it without it closing, and Escape closes it until the
   control is left (WCAG 1.4.13). None on touch, on a disabled control, or
   while the menu its button opens is showing. */
(function () {
  if (!HTMLElement.prototype.showPopover) return;
  var SELECTOR = '.button[data-has-text="false"], [data-tooltip]';
  var EDGE = 8, LEAVE = 100;   // px kept from the window's edge; ms to cross from a control to its tooltip
  var root = document.documentElement;
  var on = null, tip = null, waiting = null, next = null, leaving = null, dismissed = null, lastShown = -Infinity;

  function token(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function ms(name, fallback) {
    var v = token(name), n = parseFloat(v);
    return isNaN(n) ? fallback : /ms$/.test(v) ? n : n * 1000;
  }
  function find(target) { return target && target.closest ? target.closest(SELECTOR) : null; }
  function allowed(el) {
    var menu = el.popoverTargetElement;
    return el.isConnected && !el.matches(':disabled') && !(menu && menu.matches(':popover-open')) &&
      (!el.checkVisibility || el.checkVisibility());
  }

  function write() {
    var text = on.getAttribute('data-tooltip-text') || on.getAttribute('aria-label') || '';
    var keys = on.getAttribute('data-shortcut');
    var name = document.createElement('span');
    name.textContent = text;
    tip.replaceChildren(name);
    if (keys) {
      var kbd = document.createElement('kbd');
      kbd.className = 'shortcut';
      kbd.textContent = keys;
      tip.append(kbd);
    }
    return !!text;
  }

  function place() {
    var c = on.getBoundingClientRect(), t = tip.getBoundingClientRect(), w = Math.ceil(t.width), h = Math.ceil(t.height);
    var W = root.clientWidth, H = window.innerHeight;
    var want = on.getAttribute('data-tooltip');
    var gap = EDGE / 2 * (on.matches(':focus-visible') ? 2 : 1);   // clear of the focus ring
    var x, y, bar = on.parentElement;
    // the header's controls stacked in a column: beside, not over the next one
    if (bar && bar.matches('.site-actions') && /^column/.test(getComputedStyle(bar).flexDirection)) {
      x = c.left - EDGE - w;
      if (x < EDGE) x = c.right + EDGE;
      y = c.top + (c.height - h) / 2;
    } else {
      var below = c.bottom + gap, above = c.top - gap - h;
      var fitsBelow = below + h <= H - EDGE, fitsAbove = above >= EDGE;
      y = want === 'top' ? (fitsAbove || !fitsBelow ? above : below) : (fitsBelow || !fitsAbove ? below : above);
      x = want === 'start' ? c.left : want === 'end' ? c.right - w : c.left + (c.width - w) / 2;
    }
    tip.style.left = Math.round(Math.max(EDGE, Math.min(x, W - EDGE - w))) + 'px';   // CSSOM: CSP-safe
    tip.style.top = Math.round(Math.max(EDGE, Math.min(y, H - EDGE - h))) + 'px';
  }

  // its name can change while it shows ("Copy", then "Copied")
  var renamed = new MutationObserver(function () {
    if (!on) return;
    if (write()) place(); else hide();
  });

  function show(el) {
    cancel();
    if (on === el || !allowed(el)) return;
    hide();
    on = el;
    tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.setAttribute('popover', 'manual');
    tip.setAttribute('aria-hidden', 'true');
    if (!write()) { on = tip = null; return; }
    document.body.append(tip);
    tip.showPopover();
    place();
    tip.offsetWidth;   // drawn clear once, so it fades in
    tip.setAttribute('data-shown', '');
    renamed.observe(el, { attributes: true, attributeFilter: ['aria-label', 'data-tooltip-text', 'data-shortcut'] });
    watch();
  }
  function hide() {
    clearTimeout(leaving); leaving = null;
    if (!on) return;
    var old = tip;
    renamed.disconnect();
    on = tip = null;
    lastShown = performance.now();
    old.removeAttribute('data-shown');
    setTimeout(function () { old.remove(); }, ms('--duration-interaction', 120) + 50);
  }
  function cancel() { clearTimeout(waiting); waiting = next = null; }
  // the control can go, or open its menu, without the pointer moving
  function watch() {
    if (!on) return;
    if (allowed(on)) requestAnimationFrame(watch); else hide();
  }

  document.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch') return;
    var el = find(event.target);
    if (dismissed && dismissed !== el) dismissed = null;
    if (tip && (el === on || tip.contains(event.target))) { clearTimeout(leaving); leaving = null; cancel(); return; }
    if (el && el !== dismissed) {
      if (el === next) return;
      cancel();
      if (on || performance.now() - lastShown < ms('--delay-hint-warm', 600)) { show(el); return; }
      next = el;
      waiting = setTimeout(function () { if (el.matches(':hover')) show(el); }, ms('--delay-hint', 500));
      return;
    }
    cancel();
    if (on && !leaving && !on.matches(':focus-visible')) leaving = setTimeout(hide, LEAVE);
  });
  root.addEventListener('pointerleave', function () { cancel(); if (on && !on.matches(':focus-visible')) hide(); });

  document.addEventListener('focusin', function (event) {
    var el = find(event.target);
    if (dismissed && dismissed !== el) dismissed = null;
    if (el && el === event.target && el !== dismissed && el.matches(':focus-visible')) show(el);
  });
  document.addEventListener('focusout', function (event) {
    if (on && event.target === on && !on.matches(':hover')) hide();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    dismissed = on || next;
    cancel();
    hide();
  });

  function follow() {
    if (!on) return;
    var c = on.getBoundingClientRect();
    if (c.bottom < 0 || c.top > window.innerHeight) hide(); else place();
  }
  window.addEventListener('scroll', follow, { passive: true, capture: true });
  window.addEventListener('resize', follow);
})();
