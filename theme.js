// light or dark: the visitor's last pick, else their device's setting
(() => { const root = document.documentElement, sys = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
  const set = () => { const t = saved() || (sys.matches ? 'dark' : 'light'); root.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#141311' : '#fcf6e9');
    document.querySelectorAll('.theme').forEach(b => b.setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} mode`));
    dispatchEvent(new Event('themechange')); };
  set(); sys.addEventListener('change', set); document.addEventListener('DOMContentLoaded', set);
  document.addEventListener('click', e => { if (!e.target.closest('.theme')) return;
    try { localStorage.setItem('theme', root.dataset.theme === 'dark' ? 'light' : 'dark'); set(); } catch {} });
})();
// links to other sites open in a new tab (covers links the scripts add later, like book and film links)
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="http"]');
  if (a && a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; }
}, true);
