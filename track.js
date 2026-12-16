// Anonymous usage events: which pages and features get used, and for how long.
// No cookies, no IP addresses, nothing typed into forms. A random id lives only for the browser tab's session.
// Events go to the site's own Cloudflare helper. Visit any page with ?notrack=1 to stop counting this browser (?notrack=0 undoes it).
(() => {
  const END = 'https://bkaczko-compare.bkaczko.workers.dev/e', q = new URLSearchParams(location.search);
  try { if (q.has('notrack')) q.get('notrack') === '0' ? localStorage.removeItem('notrack') : localStorage.setItem('notrack', '1'); } catch {}
  let off = false; try { off = !!localStorage.getItem('notrack'); } catch {}
  if (off || !/^((www\.)?bkaczko\.com|localhost)$/.test(location.hostname)) { window.track = () => {}; return; }
  let sid; try { sid = sessionStorage.getItem('sid') || Math.random().toString(36).slice(2, 10); sessionStorage.setItem('sid', sid); } catch { sid = Math.random().toString(36).slice(2, 10); }
  const page = location.pathname.replace(/index\.html$/, '') || '/', pv = Math.random().toString(36).slice(2, 8); // pv: this one page load
  const send = (type, data = {}) => { const body = JSON.stringify({ sid, type, page, data, w: innerWidth, dark: document.documentElement.dataset.theme === 'dark' ? 1 : 0, dev: location.hostname === 'localhost' ? 1 : 0 });
    try { if (!navigator.sendBeacon?.(END, body)) fetch(END, { method: 'POST', body, keepalive: true }).catch(() => {}); } catch {} };
  window.track = send;
  let ref = ''; try { const r = new URL(document.referrer); if (r.hostname !== location.hostname) ref = r.hostname; } catch {}
  send('view', { ref, utm: (q.get('utm_source') || '').slice(0, 40) });

  // time on the page while it's visible, how far down they scrolled, and seconds each section spent on screen
  let shown = document.visibilityState === 'visible' ? Date.now() : 0, spent = 0, depth = 0;
  const secs = {}, onScreen = new Map();
  const tally = now => { for (const [id, t] of onScreen) { secs[id] = (secs[id] || 0) + (now - t); onScreen.set(id, now); } };
  const io = new IntersectionObserver(es => { const now = Date.now(); tally(now); es.forEach(e => e.isIntersecting && shown ? onScreen.set(e.target.id || 'top', now) : onScreen.delete(e.target.id || 'top')); }, { rootMargin: '-50% 0px -50% 0px' }); // the section under the middle of the screen, however tall
  addEventListener('DOMContentLoaded', () => document.querySelectorAll('section[id], .hero, .contact[id]').forEach(s => io.observe(s)));
  const seen = () => { depth = Math.min(100, Math.max(depth, Math.round((scrollY + innerHeight) / document.documentElement.scrollHeight * 100))); };
  addEventListener('scroll', seen, { passive: true }); addEventListener('load', seen);
  const leave = () => { const now = Date.now(); tally(now); onScreen.clear(); if (shown) { spent += now - shown; shown = 0; }
    if (spent > 500) send('leave', { pv, secs: Math.round(spent / 1000), depth, sections: Object.fromEntries(Object.entries(secs).map(([k, v]) => [k, Math.round(v / 1000)]).filter(([, v]) => v)) }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else { shown = Date.now(); document.querySelectorAll('section[id], .hero, .contact[id]').forEach(s => { io.unobserve(s); io.observe(s); }); } });

  // clicks: email, outside links, moving between pages, books, dark mode (the agent button logs its own copy)
  document.addEventListener('click', e => { const t = e.target;
    const a = t.closest('a[href]'); if (a) { try { const u = new URL(a.href, location.href);
      if (u.protocol === 'mailto:') send('email');
      else if (u.hostname !== location.hostname) send('link', { host: u.hostname.replace(/^www\./, ''), path: u.pathname.slice(0, 80) });
      else if (u.pathname !== location.pathname) send('nav', { to: u.pathname }); else if (u.hash) send('jump', { to: u.hash.slice(1, 30) }); } catch {} }
    if (t.closest('.theme')) send('theme', { to: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' });
    const b = t.closest('#library [data-i]'); if (b) send('book', { title: (b.getAttribute('aria-label') || '').slice(0, 80) });
  }, true);
  // opening a collapsed section (Library, Films, Music, Projects)
  document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.open) send('open', { section: d.id || d.closest('section')?.id || '' }); }, true);
})();
