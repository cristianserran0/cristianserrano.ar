/* Text colours, live (tools/text-tuner.css): three sliders that set the
   text colours' strengths on <html> as they move, so a change shows on
   the real page at once. "Normal" is --text-default; "subtle" drives
   --text-subdued and --text-subtle together. Light and dark keep their
   own values; what is set is kept for the visit and follows from page to
   page. Reset removes it all and the stylesheet's values return.

   Not for visitors: the panel is opened from the Experiments menu. */
(() => {
  const panel = document.getElementById('text-tuner');
  if (!panel) return;
  const root = document.documentElement;
  const KEY = 'text-tuner';
  // slider -> the tokens it sets
  // (the first of each is where its slider starts: subtle starts at --text-subtle's strength)
  const TOKENS = { strong: ['--text-strong'], normal: ['--text-default'], subtle: ['--text-subtle', '--text-subdued'] };
  const BASE = { light: '--ink', dark: '--white' };

  // A value as the browser resolves it, for one scheme: [r, g, b, a].
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const probe = document.createElement('i');
  probe.hidden = true;
  const resolve = (value, scheme) => {
    if (!probe.isConnected) document.body.append(probe);
    probe.style.colorScheme = scheme;
    probe.style.color = value;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const scheme = () => resolve('light-dark(rgb(255 255 255), rgb(0 0 0))', getComputedStyle(root).colorScheme)[0] ? 'light' : 'dark';

  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) {}

  // The stylesheet's own strengths, read once before anything is set.
  const defaults = {};
  for (const s of ['light', 'dark']) {
    defaults[s] = {};
    for (const k in TOKENS) defaults[s][k] = Math.round(resolve('var(' + TOKENS[k][0] + ')', s)[3] * 100);
  }
  const value = (s, k) => (saved[s] && saved[s][k] != null ? saved[s][k] : defaults[s][k]);

  const apply = () => {
    for (const k in TOKENS) {
      const touched = ['light', 'dark'].some((s) => saved[s] && saved[s][k] != null);
      for (const token of TOKENS[k]) {
        if (!touched) { root.style.removeProperty(token); continue; }
        root.style.setProperty(token, 'light-dark(rgb(from var(' + BASE.light + ') r g b / ' + value('light', k) / 100 + '), rgb(from var(' + BASE.dark + ') r g b / ' + value('dark', k) / 100 + '))');
      }
    }
  };

  const show = () => {
    const s = scheme();
    panel.querySelector('[data-tuner-scheme]').textContent = (s === 'light' ? 'Light' : 'Dark') + ' · contrast on a drop-down';
    const surface = resolve('var(--bg-dropdown)', s);
    const base = resolve('var(' + BASE[s] + ')', s);
    for (const input of panel.querySelectorAll('[data-tuner]')) {
      const v = value(s, input.dataset.tuner);
      input.value = v;
      const mixed = base.map((c, i) => (v / 100) * c + (1 - v / 100) * surface[i]);
      const r = ratio(mixed, surface);
      const out = input.nextElementSibling;
      out.textContent = v + '% · ' + r.toFixed(2) + ':1';
      out.toggleAttribute('data-low', r < 4.5);
    }
  };

  panel.addEventListener('input', (e) => {
    const k = e.target.dataset.tuner;
    if (!k) return;
    const s = scheme();
    (saved[s] = saved[s] || {})[k] = Number(e.target.value);
    try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch (err) {}
    apply();
    show();
  });
  panel.querySelector('[data-tuner-reset]').addEventListener('click', () => {
    saved = {};
    try { sessionStorage.removeItem(KEY); } catch (err) {}
    apply();
    show();
  });
  panel.querySelector('[data-tuner-copy]').addEventListener('click', (e) => {
    const line = (s) => s + ' ' + ['strong', 'normal', 'subtle'].map((k) => value(s, k)).join(' / ');
    const label = e.currentTarget.querySelector('span');
    navigator.clipboard.writeText(line('light') + ', ' + line('dark')).then(() => {
      label.textContent = 'Copied';
      setTimeout(() => { label.textContent = 'Copy values'; }, 1500);
    });
  });
  panel.addEventListener('toggle', (e) => { if (e.newState === 'open') show(); });
  // the appearance changed (the mode button, or the system's): show that scheme's values
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', show);
  new MutationObserver(show).observe(root, { attributes: true, attributeFilter: ['scheme'] });

  apply();
  if (Object.keys(saved).length) panel.showPopover();   /* still set from the last page: keep the panel in view */
})();
