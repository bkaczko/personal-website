// Everything the home page does after it loads: books, films, compare, music, the sticky bar, the agent button.
(function () {
  const D = window.SITE_DATA, web = u => /^https:\/\//.test(u || '') ? u : '#', esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const stars = n => '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '');
  const mon = d => d ? new Date(d + (d.length === 7 ? '-15' : 'T12:00')).toLocaleDateString('en-US', d.length === 7 ? {month:'short', year:'numeric'} : {month:'short', day:'numeric'}) : '';

  const GH = window.GITHUB, SP = window.SPOTIFY;
  // github graph: last 53 weeks, Sunday-first columns
  { const first = new Date(GH.days[0][0] + 'T12:00').getDay(), lvl = n => n === 0 ? '' : n < 3 ? 'l1' : n < 6 ? 'l2' : 'l3';
    document.getElementById('gh-grid').innerHTML = '<i style="visibility:hidden"></i>'.repeat(first) + GH.days.map(([d, n]) => `<i class="${lvl(n)}" data-d="${d}" data-n="${n}"></i>`).join('');
    document.getElementById('gh-grid').setAttribute('aria-label', `${GH.total} GitHub contributions in the past year`);
    const gg = document.getElementById('gh-grid'); new ResizeObserver(() => { gg.scrollLeft = gg.scrollWidth; }).observe(gg); // newest weeks in view, whatever the width
    // point at or tap a day to see its date
    const tip = document.getElementById('gh-tip'); let on = null;
    const say = el => { if (on) on.classList.remove('on'); on = el; tip.hidden = !el; if (!el) return; el.classList.add('on');
      const n = +el.dataset.n, f = tip.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
      tip.textContent = `${new Date(el.dataset.d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · ${n} contribution${n === 1 ? '' : 's'}`;
      tip.style.left = Math.max(0, Math.min(f.width - tip.offsetWidth, r.left - f.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
      tip.style.top = r.top - f.top - tip.offsetHeight - 6 + 'px'; };
    gg.addEventListener('pointerover', e => say(e.target.closest('[data-d]')));
    gg.addEventListener('click', e => say(e.target.closest('[data-d]')));
    gg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') say(null); });
    gg.addEventListener('scroll', () => say(null));
    document.addEventListener('pointerdown', e => { if (!gg.contains(e.target)) say(null); });
    document.getElementById('gh-title').textContent = `${GH.total} contributions in the past year`; }
  if (D.updated) { const u = document.getElementById('updated'); u.textContent = `Updated ${mon(D.updated)}, ${D.updated.slice(0, 4)}`; u.hidden = false; }
  // now strip
  // Spotify's sign-in lapses every six months; once its data goes stale, the song tile and top lists just disappear
  const freshSpotify = !!(SP && SP.last && Date.now() - new Date(SP.last.d + 'T12:00') < 14 * 864e5);
  const EX = '<span class="ex" role="img" aria-label="Explicit">E</span> ';
  // dates come from the nightly refresh; a book newer than that just goes without one
  const gr = D.gr || {}, dayOf = (list, b) => Object.entries(list || {}).find(([t]) => t === b.t)?.[1];
  const bookDay = b => { const d = b.cur ? dayOf(gr.cur, b) : b.d !== 'new' && b.d; return d ? ' · ' + mon(d) : ''; };
  function nowStrip() {
    const cur = D.books.find(b => b.cur), book = cur || D.books.find(b => b.d), film = D.films[0];
    const song = freshSpotify ? SP.last : null;
    const tiles = [
      book && [cur ? 'Currently reading' : 'Last read', 'Goodreads', 'https://www.goodreads.com/user/show/166053576', book.t, esc(book.a) + (cur ? '' : book.r ? ' · ' + stars(book.r) : '') + bookDay(book)],
      film && ['Last watched', 'Letterboxd', 'https://letterboxd.com/broganiaa/', film.t, esc((film.r ? stars(film.r) + ' · ' : '') + mon(film.d))],
      song && ['Last played', 'Spotify', 'https://open.spotify.com/user/8xiggklm1qq7utdfze2ndgx4b', song.t, (song.e ? EX : '') + esc(song.a) + ' · ' + mon(song.d) + (song.pl ? `<br>Playlist: <a href="${esc(web(song.pl.u))}">${esc(song.pl.t)}</a>` : ''), song.u],
    ].filter(Boolean);
    const ICONS = {
      Goodreads: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.346.026c.422-.083.859.037 1.179.325.346.284.55.705.557 1.153-.023.457-.247.88-.612 1.156l-2.182 1.748a.601.601 0 0 0-.255.43.52.52 0 0 0 .11.424 5.886 5.886 0 0 1 .832 6.58c-1.394 2.79-4.503 3.99-7.501 2.927a.792.792 0 0 0-.499-.01c-.224.07-.303.18-.453.383l-.014.02-.941 1.254s-.792.985.457.935c3.027-.119 3.817-.119 5.439-.01 2.641.18 3.806 1.903 3.806 3.275 0 1.623-1.036 3.383-3.809 3.383a117.46 117.46 0 0 0-5.517-.03c-.31.005-.597.013-.835.02-.228.006-.41.011-.52.011-.712 0-1.648-.186-1.66-1.068-.008-.729.624-1.12 1.11-1.172.43-.045.815.007 1.24.064.252.034.518.07.815.088.185.011.366.025.552.038.53.038 1.102.08 1.926.087.427.005.759.01 1.025.015.695.012.941.016 1.28-.015 1.248-.112 1.832-.61 1.832-1.376 0-.805-.584-1.264-1.698-1.414-1.564-.213-2.33-.163-3.72-.074a87.66 87.66 0 0 1-1.669.095c-.608.029-2.449.026-2.682-1.492-.053-.416-.073-1.116.807-2.325l.75-1.003c.36-.49.582-.898.053-1.559 0 0-.39-.468-.52-.638-1.215-1.587-1.512-4.08-.448-6.114 1.577-3.011 5.4-4.26 8.37-2.581.253.143.438.203.655.163.201-.032.27-.167.363-.344.02-.04.042-.082.067-.126.004-.01.241-.465.535-1.028l.734-1.41a1.493 1.493 0 0 1 1.041-.785ZM9.193 13.243c1.854.903 3.912.208 5.254-2.47 1.352-2.699.827-5.11-1.041-6.023C10.918 3.537 8.81 5.831 8.017 7.41c-1.355 2.698-.717 4.886 1.147 5.818Z"/></svg>',
      Letterboxd: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="4.2" cy="12" r="3.6"/><circle cx="12" cy="12" r="3.6"/><circle cx="19.8" cy="12" r="3.6"/></svg>',
      Spotify: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>',
    };
    document.getElementById('now-strip').innerHTML = tiles.map(([s, site, url, w, m, link]) => `<div class="item${link ? ' song' : ''}"><a class="src mono" href="${url}" title="${site}" aria-label="${esc(s)}, on ${site}">${ICONS[site]}${esc(s)}</a><span class="what">${link ? `<a href="${esc(web(link))}">${esc(w)}</a>` : esc(w)}</span><span class="meta mono">${m}</span></div>`).join('');
  }

  // library
  const pulled = document.getElementById('pulled'), shelves = document.getElementById('shelves');
  const idx = b => D.books.indexOf(b);
  const lines = (...parts) => parts.filter(Boolean).map(x => '<br>' + x).join('');
  const face = b => `<li><button data-i="${idx(b)}" aria-label="${esc(b.t)} by ${esc(b.a)}">${b.img ? `<img loading="lazy" src="${esc(b.img)}" alt="">` : '<div class="noimg"></div>'}<div class="cap"><b>${esc(b.t)}</b><span>${esc(b.a)}${lines(b.r && stars(b.r), bookDay(b).slice(3))}</span></div></button></li>`;
  function bookFaces() {
    document.getElementById('fav-books').innerHTML = D.books.filter(b => b.f).slice(0, 4).map(face).join('');
    document.getElementById('recent-books').innerHTML = D.books.filter(b => !b.cur && b.d).slice(0, 4).map(face).join('');
  }

  function show(b) {
    pulled.innerHTML = `${b.img ? `<img src="${esc(b.img)}" alt="Cover of ${esc(b.t)}">` : ''}<div><h3>${esc(b.t)}</h3><p class="by">${esc(b.a)}</p><p class="stars"${b.r ? ` aria-label="${b.r} of 5 stars"` : ''}>${b.r ? stars(b.r) : b.cur ? 'Reading now' : ''}</p><p class="mono note">${b.d === 'new' ? 'Read recently' : b.d ? 'Read ' + mon(b.d) : 'Currently reading'}${b.f ? ' · Favorite' : ''}</p></div>`;
  }
  const state = { year: 'all', rating: 'all', q: '' };
  const yearOf = b => b.d === 'new' ? String(new Date().getFullYear()) : b.d.slice(0, 4);
  const seg = (el, key, opts) => { el.innerHTML = opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${state[key] === v}">${l}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; state[key] = b.dataset.v; el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); }; };
  seg(document.getElementById('f-year'), 'year', [['all', 'All'], ...[...new Set(D.books.filter(b => b.d).map(yearOf))].sort().reverse().map(y => [y, y])]);
  seg(document.getElementById('f-rating'), 'rating', [['all', 'All'], ['5', '5★'], ['4', '4★'], ['3', '3★'], ['low', '1–2★']]);
  document.getElementById('f-q').oninput = e => { state.q = e.target.value.trim().toLowerCase(); render(); };

  // Every spine is drawn the same way: colored from its cover, title and author running top to bottom.
  const tint = {};
  function coverColor(src) {
    if (tint[src]) return Promise.resolve(tint[src]);
    return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try {
      // the left edge of the front cover is the part that wraps onto the spine
      const c = document.createElement('canvas'); c.width = 40; c.height = 60; const x = c.getContext('2d');
      x.drawImage(im, 0, 0, 40, 60); const px = x.getImageData(0, 3, 4, 54).data, buckets = {};
      for (let k = 0; k < px.length; k += 4) { const [r, g, b] = [px[k], px[k + 1], px[k + 2]];
        const key = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5), e = buckets[key] ||= [0, 0, 0, 0]; e[0] += r; e[1] += g; e[2] += b; e[3]++; }
      const best = Object.values(buckets).sort((a, b) => b[3] - a[3])[0] || [217, 214, 204, 1];
      res(tint[src] = best.slice(0, 3).map(v => Math.round(v / best[3]))); } catch { res(tint[src] = [217, 214, 204]); } };
      im.onerror = () => res(tint[src] = [217, 214, 204]); im.src = src; });
  }
  // saved books carry their color; only a brand-new book's cover has to be read here
  const paintOf = rgb => { const [bg, ink] = readable(rgb); return `;background-color:rgb(${bg});color:${ink}`; };
  function paint(root) {
    root.querySelectorAll('.bk:not([data-src=""])[data-src]').forEach(el => coverColor(el.dataset.src).then(rgb => {
      const [bg, ink] = readable(rgb); el.style.backgroundColor = `rgb(${bg})`; el.style.color = ink; }));
  }
  // pick black or cream lettering, then nudge the spine color until the two are easy to tell apart
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  function readable(c) {
    const INK = [12, 12, 12], PAPER = [252, 246, 233], dark = contrast(c, INK) >= contrast(c, PAPER), ink = dark ? INK : PAPER;
    // the spine's shading lightens or darkens the color a bit, so aim a little above 4.5
    for (let k = 0; k < 40 && contrast(c, ink) < 5.5; k++) c = c.map(v => dark ? Math.round(v + (255 - v) * .06) : Math.round(v * .94));
    return [c.join(','), dark ? '#0c0c0c' : '#fcf6e9'];
  }
  // Thickness follows the book's page count. Only a title too long for its thin book makes the book thicker.
  const shortTitle = b => b.t.replace(/ \([^)]*\)$/, '').split(':')[0].replace(/, or,.*$/, '').trim(), lastName = b => (b.a || '').split(' ').pop();
  const ruler = document.createElement('canvas').getContext('2d');
  function size(b) { const H = Math.round((b.ht || 8) * 31); ruler.font = '600 12px Archivo, sans-serif'; ruler.fontStretch = 'condensed';
    const room = H - 50 - lastName(b).length * 6.6, lines = Math.ceil(ruler.measureText(shortTitle(b)).width * 1.1 / room);
    return [Math.round(Math.max((b.pg || 300) * .09, lines > 1 ? 4 + lines * 14 : 16)), H]; }
  function spine(b) { const [W, H] = size(b);
    return `<button class="bk" aria-pressed="false" data-i="${idx(b)}" aria-label="${esc(b.t)} by ${esc(b.a)}${b.r ? ', ' + b.r + ' stars' : ''}" ${b.col ? '' : `data-src="${esc(b.img || '')}" `}style="--w:${W}px;--h:${H}px${b.col ? paintOf(b.col) : ''}"><span class="st">${esc(shortTitle(b))}</span><span class="sa">${esc(lastName(b))}</span></button>`; }
  // an open book closes with its ×, with Escape, or by clicking the same book again
  let openBtn = null;
  function closeBook() {
    if (openBtn) openBtn.setAttribute('aria-pressed', 'false');
    openBtn = null; shelves.before(pulled); pulled.innerHTML = '<p class="mono hint">Pick a book to pull it off the shelf.</p>';
    document.getElementById('pulled-say').textContent = '';
  }
  function render() {
    const list = D.books.filter(b => b.d && (state.year === 'all' || yearOf(b) === state.year) && (state.rating === 'all' || (state.rating === 'low' ? b.r > 0 && b.r < 3 : b.r === +state.rating))
      && (!state.q || (b.t + ' ' + b.a).toLowerCase().includes(state.q)));
    if (shelves.contains(pulled)) closeBook();
    document.getElementById('lib-title').textContent = `Every book · ${list.length}`;
    if (!list.length) { shelves.innerHTML = '<p class="empty mono">No books match.</p>'; return; }
    // one run of books, newest first, wrapped onto as many shelves as the width needs
    const avail = (shelves.clientWidth || 720) - 12, lines = [[]]; let used = 0;
    list.forEach(b => { const w = size(b)[0] + 2; if (used + w > avail && lines.at(-1).length) { lines.push([]); used = 0; } lines.at(-1).push(b); used += w; });
    shelves.innerHTML = lines.map(l => `<div class="shelf-scroll"><ul class="shelf">${l.map(b => `<li>${spine(b)}</li>`).join('')}</ul></div>`).join('');
    paint(shelves);
    shelves.querySelectorAll('.bk').forEach((x, k) => x.tabIndex = k ? -1 : 0);
  }
  // width only: phones also fire this when the address bar slides away, and redrawing would put the open book back
  let rw; onWidth(() => { clearTimeout(rw); rw = setTimeout(render, 150); });
  document.querySelector('#library details').addEventListener('toggle', e => e.target.open && render());
  document.getElementById('library').addEventListener('click', e => {
    if (e.target.closest('.close')) { const back = openBtn; closeBook(); if (back) back.focus({ preventScroll: true }); return; }
    const btn = e.target.closest('[data-i]'); if (!btn) return;
    if (btn === openBtn) return closeBook();
    document.querySelectorAll('#library [aria-pressed="true"][data-i]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    btn.setAttribute('aria-pressed', 'true'); openBtn = btn;
    const b = D.books[btn.dataset.i], under = btn.closest('.shelf-scroll, .pairs');
    show(b); pulled.insertAdjacentHTML('beforeend', '<button class="close" type="button" aria-label="Close book">×</button>'); under.after(pulled);
    const r = pulled.getBoundingClientRect(); // keep the book and its details both in view
    if (r.bottom > innerHeight) scrollBy({ top: Math.min(r.bottom - innerHeight + 20, Math.max(0, btn.getBoundingClientRect().top - 70)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    document.getElementById('pulled-say').textContent = `${b.t} by ${b.a}. ${b.r ? b.r + ' of 5 stars. ' : ''}${pulled.querySelector('.note').textContent}`; });
  document.getElementById('library').addEventListener('keydown', e => { if (e.key === 'Escape' && openBtn) { const back = openBtn; closeBook(); back.focus({ preventScroll: true }); } });
  // the shelf is one Tab stop; arrow keys, Home and End move between books
  const focusBook = el => { shelves.querySelectorAll('.bk').forEach(x => x.tabIndex = x === el ? 0 : -1); };
  shelves.addEventListener('focusin', e => e.target.matches('.bk') && focusBook(e.target));
  shelves.addEventListener('keydown', e => { const all = [...shelves.querySelectorAll('.bk')], k = all.indexOf(e.target); if (k < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    let to = { ArrowRight: all[k + 1], ArrowLeft: all[k - 1], Home: all[0], End: all.at(-1) }[e.key];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { // nearest book on the next or previous shelf
      const rows = [...shelves.querySelectorAll('.shelf')], row = rows[rows.indexOf(e.target.closest('.shelf')) + (e.key === 'ArrowDown' ? 1 : -1)], x = e.target.getBoundingClientRect().left;
      if (row) to = [...row.querySelectorAll('.bk')].sort((m, n) => Math.abs(m.getBoundingClientRect().left - x) - Math.abs(n.getBoundingClientRect().left - x))[0];
      e.preventDefault(); }
    if (!to) return; e.preventDefault(); to.focus(); });
  const drawBooks = () => { nowStrip(); bookFaces(); render(); };
  drawBooks();

  // Goodreads' own website widget keeps books current: new reads, ratings and what's being read now.
  // It hands its HTML to a placeholder div; that HTML is read as plain text, never put on the page.
  const key = (t, a) => t.split(/[:(]/)[0].toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + a.trim().toLowerCase().split(/\s+/).pop();
  // Goodreads caches each widget number, so today's date goes in the number to get a fresh list each day.
  function widget(id, shelf, sort, num, user = '166053576') {
    return new Promise((res, rej) => {
      const div = document.createElement('div'); div.id = 'gr_custom_widget_' + id; div.hidden = true;
      const done = html => {
        const doc = new DOMParser().parseFromString(html, 'text/html'), txt = (el, s) => (el.querySelector(s)?.textContent || '').replace(/\s+/g, ' ').trim();
        res([...doc.querySelectorAll('[class^="gr_custom_each_container"]')].map(el => ({
          t: txt(el, '[class^="gr_custom_title"]'), a: txt(el, '[class^="gr_custom_author"]').replace(/^by /, ''),
          r: el.querySelectorAll('img[src$="star_active.png"]').length,
          img: (el.querySelector('[class^="gr_custom_book"] img')?.getAttribute('src') || '').replace(/\._S[XY]\d+_/, '._SY475_'),
        })).filter(b => b.t && b.a));
      };
      Object.defineProperty(div, 'innerHTML', { set: done });
      document.body.appendChild(div);
      const s = document.createElement('script'); s.async = true; s.onerror = rej; setTimeout(rej, 15000);
      s.src = `https://www.goodreads.com/review/custom_widget/${user}.${shelf}?cover_position=left&cover_size=medium&num_books=${num}&order=d&shelf=${shelf}&show_author=1&show_cover=1&show_rating=1&show_review=0&show_tags=0&show_title=1&sort=${sort}&widget_id=${id}`;
      document.body.appendChild(s);
    });
  }
  const today = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  Promise.all([widget('71' + today, 'read', 'date_read', 100), widget('72' + today, 'currently-reading', 'date_added', 5)]).then(([read, reading]) => {
    if (!read.length) return; // something's off: keep the saved copy
    const find = x => D.books.find(b => key(b.t, b.a) === key(x.t, x.a)), fresh = [];
    for (const x of read) { let b = find(x);
      if (b && b.d) { if (x.r) b.r = x.r; continue; }
      if (b) D.books.splice(D.books.indexOf(b), 1); else b = { t: x.t, a: x.a, img: x.img, f: 0 };
      fresh.push(Object.assign(b, { r: x.r, d: dayOf(gr.done, x) || 'new', cur: 0 })); }
    D.books.unshift(...fresh);
    const now = reading.map(x => { const b = find(x) || { t: x.t, a: x.a, r: 0, img: x.img, d: '', f: 0 }; return b.d ? b : Object.assign(b, { cur: 1 }); }).filter(b => b.cur);
    D.books = [...now, ...D.books.filter(b => b.d)];
    const line = b => `${b.t} by ${b.a}` + (b.r ? ` (${b.r}/5)` : '');
    window.LIVE_BOOKS = (now.length ? '- Reading now: ' + now.map(line).join('; ') + '\n' : '') + '- Recently read: ' + read.slice(0, 5).map(line).join('; ');
    drawBooks();
    // brand-new books get their thickness and height from Open Library, remembered in this browser
    let sizes = {}; try { sizes = JSON.parse(localStorage.bookSizes || '{}'); } catch {}
    const ol = p => fetch('https://openlibrary.org/' + p).then(r => { if (!r.ok) throw r.status; return r.json(); });
    const inches = e => { const s = e.physical_dimensions || '', n = (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number); if (n.length < 2) return 0;
      const x = Math.max(...n) / (/\bcm|centim/.test(s) ? 2.54 : /mm|millim/.test(s) ? 25.4 : 1); return x >= 6 && x <= 13 ? x : 0; };
    const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
    async function sizeUp(b) { const k = key(b.t, b.a);
      if (!sizes[k]) { const q = new URLSearchParams({ title: b.t.split(/[:(]/)[0].trim(), author: b.a.trim().split(/\s+/).pop(), fields: 'key,number_of_pages_median,edition_count', limit: 5 });
        const d = (await ol('search.json?' + q)).docs.sort((x, y) => y.edition_count - x.edition_count)[0], s = {};
        if (d) { s.pg = d.number_of_pages_median;
          s.ht = mid((await ol(d.key.slice(1) + '/editions.json?limit=200')).entries.filter(e => !e.languages || e.languages.some(l => l.key.endsWith('eng'))).map(inches).filter(Boolean)); }
        sizes[k] = s; }
      b.pg ||= sizes[k].pg; b.ht ||= sizes[k].ht; }
    (async () => {
      for (const b of fresh.filter(b => !b.pg || !b.ht).slice(0, 40)) await sizeUp(b).catch(() => {}); // one at a time: Open Library turns away bursts
      try { localStorage.bookSizes = JSON.stringify(sizes); } catch {}
      if (fresh.length && pulled.querySelector('.hint')) render();
    })();
  }).catch(() => {});

  // films
  const FAV_FILMS = [
    { t: 'Amadeus', y: 1984, r: 5, d: '2025-12', p: 'https://a.ltrbxd.com/resized/sm/upload/bn/hr/ki/ay/eP2pJudgGzUlo2kZuh0tF1MInsb-0-600-0-900-crop.jpg?v=907dc282ae', u: 'https://letterboxd.com/film/amadeus/' },
    { t: 'Less Than Zero', y: 1987, r: 5, d: '2025-06', p: 'https://a.ltrbxd.com/resized/sm/upload/c1/hm/bb/nj/less-than-zero-0-600-0-900-crop.jpg?v=7478911c7a', u: 'https://letterboxd.com/film/less-than-zero/' },
    { t: 'The Revenant', y: 2015, r: 5, d: '2024-03', p: 'https://a.ltrbxd.com/resized/film-poster/2/0/7/2/2/4/207224-the-revenant-0-600-0-900-crop.jpg?v=f51b30a589', u: 'https://letterboxd.com/film/the-revenant-2015/' },
    { t: 'Moonlight', y: 2016, r: 5, d: '2026-06', p: 'https://a.ltrbxd.com/resized/sm/upload/90/gn/c7/9k/qAwFbszz0kRyTuXmMeKQZCX3Q2O-0-600-0-900-crop.jpg?v=192bde15c6', u: 'https://letterboxd.com/film/moonlight-2016/' },
  ];
  const filmFace = (f, sub) => `<li><a href="${esc(web(f.u))}">${f.p ? `<img loading="lazy" src="${esc(f.p)}" alt="">` : '<div class="noimg"></div>'}<div class="cap"><b>${esc(f.t)}</b><span>${sub}</span></div></a></li>`;
  document.getElementById('fav-films').innerHTML = FAV_FILMS.map(f => filmFace(f, stars(f.r) + lines(mon(f.d)))).join('');
  document.getElementById('recent-films').innerHTML = D.films.slice(0, 4).map(f => filmFace(f, (f.r ? stars(f.r) : 'No rating') + (f.like ? ' ♥' : '') + lines(mon(f.d)))).join('');

  // compare: a visitor types a Goodreads or Letterboxd username and sees what we share. The username goes into the usage stats.
  { const look = (site, name) => fetch(`https://bkaczko-compare.bkaczko.workers.dev/${site}?u=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(12000) }).then(x => x.json()).catch(() => ({ error: 'down' }));
    const rate = n => n ? stars(n) : 'no rating', both = (x, m) => `You ${rate(x.r)}<br>Me ${rate(m.r)}`, MAX = 8;
    function compare(o) {
      const $ = x => document.getElementById(o.id + x), form = $(''), input = $('-q'), msg = $('-say'), res = $('-res'), go = form.querySelector('.go'), x = form.querySelector('.x');
      const say = (t, quiet) => { msg.classList.toggle('sr', !!quiet); msg.textContent = t; };
      const clear = () => { if (res.contains(pulled)) closeBook(); res.hidden = true; res.innerHTML = ''; say(''); };
      input.addEventListener('input', () => { x.hidden = !input.value; });
      x.addEventListener('click', () => { input.value = ''; x.hidden = true; clear(); input.focus(); });
      form.addEventListener('submit', async e => { e.preventDefault(); if (go.disabled) return;
        clear(); go.disabled = true; say(`Getting your ${o.word}s…`);
        const user = input.value.trim().replace(/^@/, ''), got = await o.load(user); go.disabled = false;
        if (got.error) { say(got.error); input.focus(); window.track?.('compare_fail', { site: o.site, user: user.slice(0, 80), why: got.error.slice(0, 40) }); return; }
        input.blur(); // puts a phone's keyboard away
        const { theirs, mine } = got, by = new Map(theirs.map(x => [o.key(x), x])), pairs = mine.filter(m => by.has(o.key(m))).map(m => [by.get(o.key(m)), m]), n = pairs.length;
        const best = [...pairs].sort((a, b) => b[0].r + b[1].r - a[0].r - a[1].r);
        const head = n ? `${n} ${o.word}${n === 1 ? '' : 's'} in common` : 'Nothing in common yet';
        const sum = `From your last ${theirs.length} ${o.word}${theirs.length === 1 ? '' : 's'} on ${o.site}.`;
        res.innerHTML = `<h4 class="big">${head}</h4><p class="sum">${sum}</p><div class="pairs">${n ? `<div><h5 class="sub-h mono">We both ${o.did}</h5><ul class="faces film">${best.map(([x, m]) => o.tile(m, both(x, m), x)).join('')}</ul><button class="and" type="button" hidden></button></div>` : ''}</div><button class="close" type="button" aria-label="Close comparison">×</button>`;
        res.hidden = false; say(head + '.', true);
        { const ul = res.querySelector('.faces'), more = res.querySelector('.and');
          if (ul) { // two full rows at whatever width the grid has, the rest behind "Show N more"
            const cols = getComputedStyle(ul).gridTemplateColumns.split(' ').length, keep = Math.max(MAX, cols * 2), extra = [...ul.children].slice(keep);
            extra.forEach(li => li.hidden = true);
            if (extra.length) { more.hidden = false; more.textContent = `Show ${extra.length} more`;
              more.addEventListener('click', () => { extra.forEach(li => li.hidden = false); more.remove(); extra[0].querySelector('a, button')?.focus({ preventScroll: true }); }, { once: true }); } } } window.track?.('compare', { site: o.site, user: user.slice(0, 80), theirs: theirs.length, common: n });
        if (res.getBoundingClientRect().top > innerHeight * .5) scrollBy({ top: form.getBoundingClientRect().top - 80, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      res.addEventListener('click', e => { if (e.target.closest('.close')?.parentElement === res) { e.stopPropagation(); clear(); input.focus({ preventScroll: true }); } });
    }
    let tries = 0;
    compare({ id: 'cmpb', word: 'book', did: 'read', site: 'Goodreads', key: b => key(b.t, b.a),
      tile: (b, sub) => face(b).replace(/<span>.*<\/span><\/div>/, `<span>${sub}</span></div>`), sub: b => esc(b.a) + '<br>' + stars(b.r),
      async load(q) {
        let id = (q.match(/goodreads\.com\/(?:user\/show|review\/list)\/(\d+)/i) || q.match(/^(\d{1,12})$/) || [])[1];
        const name = (q.match(/^(?:https?:\/\/)?(?:www\.)?goodreads\.com\/([\w.-]+)\/?(?:\?.*)?$/i) || q.match(/^([\w.-]{1,40})$/) || [])[1];
        if (!id && !name) return { error: 'Type your Goodreads username, or paste the link to your profile.' };
        if (!id) { const a = await look('goodreads', name); if (!(id = a.id)) return { error: a.error === 'missing' ? 'No one on Goodreads has that username. Not everyone sets one, so try pasting the link to your profile.' : 'Couldn’t reach Goodreads. Try the link to your profile.' }; }
        if (id === '166053576') return { error: 'That’s me! Try yours.' };
        let theirs = []; try { theirs = (await widget('8' + ++tries + id, 'read', 'date_read', 50, id)).slice(0, 50); } catch {}
        return theirs.length ? { theirs, mine: D.books.filter(b => b.d) } : { error: 'Couldn’t get any books. Your Goodreads profile might be private.' }; } });
    compare({ id: 'cmpf', word: 'film', did: 'watched', site: 'Letterboxd', key: f => f.t.toLowerCase() + '|' + f.y,
      tile: (f, sub, x) => filmFace({ ...f, p: f.p || x?.p }, sub), sub: f => stars(f.r),
      async load(q) {
        const name = (q.match(/^(?:https?:\/\/)?(?:www\.)?letterboxd\.com\/(\w{1,40})(?:\/.*)?$/i) || q.match(/^(\w{1,40})$/) || [])[1];
        if (!name) return { error: 'Type your Letterboxd username, or paste the link to your profile.' };
        if (/^(film|films|list|lists|members|journal|search|settings|pro|about|tag|director|actor|crew|studio|year|decade|genre)$/i.test(name)) return { error: 'That’s not a profile link. Paste the link to your profile, like letterboxd.com/yourname.' };
        if (name.toLowerCase() === 'broganiaa') return { error: 'That’s me! Try yours.' };
        const [a, me] = await Promise.all([look('letterboxd', name), look('letterboxd', 'broganiaa')]); // mine again just for posters
        if (!a.films) return { error: a.error === 'missing' ? 'No one on Letterboxd has that username.' : 'Couldn’t reach Letterboxd. Try again in a bit.' };
        if (!a.films.length) return { error: 'That account hasn’t logged any films yet.' };
        const pics = Object.fromEntries((me.films || []).map(f => [f.t + f.y, f.p])), list = [...FAV_FILMS.map(f => ({ ...f, fav: 1 })), ...D.films.map(f => ({ ...f, p: f.p || pics[f.t + f.y] }))];
        return { theirs: a.films, mine: [...new Map(list.reverse().map(f => [f.t.toLowerCase() + '|' + f.y, f])).values()] }; } }); }

  // music
  if (freshSpotify && SP.songs) {
    document.getElementById('top-songs').innerHTML = SP.songs.map(x => filmFace({ ...x, p: x.img, alt: '' }, (x.e ? EX : '') + esc(x.a))).join('');
    document.getElementById('recent-songs').innerHTML = SP.recent.map(x => filmFace({ ...x, p: x.img, alt: '' }, (x.e ? EX : '') + esc(x.a))).join('');
  } else { document.getElementById('music').hidden = true; document.querySelectorAll('a[href="#music"]').forEach(a => a.hidden = true); }
})();

// nav links and #hashes open the collapsed section they point to
function openFromHash() { const el = document.getElementById(location.hash.slice(1)); const d = el && (el.matches('details') ? el : el.querySelector(':scope > details')); if (d) d.open = true; }
addEventListener('hashchange', openFromHash); openFromHash();
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); const d = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1))?.querySelector(':scope > details'); if (d) d.open = true; });

// slim bar that appears once the camo hero scrolls away
(() => {
  const hero = document.querySelector('.hero'), bar = document.createElement('div');
  bar.className = 'stick'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = hero.querySelector('.top').innerHTML;
  bar.querySelectorAll('a, button').forEach(a => { a.tabIndex = -1; a.classList.remove('cta'); });
  document.body.appendChild(bar);
  new ResizeObserver(() => document.documentElement.style.setProperty('--bar', bar.offsetHeight + 'px')).observe(bar);
  // no slide-in when the page opens already scrolled (reload, back button), only when you scroll past the hero
  let quiet = true; const settle = () => { quiet = true; setTimeout(() => quiet = false, 1000); };
  settle(); addEventListener('pageshow', e => e.persisted && settle());
  new IntersectionObserver(([e]) => {
    if (quiet) bar.style.transition = 'none';
    bar.classList.toggle('on', !e.isIntersecting);
    if (quiet) { bar.offsetHeight; bar.style.transition = ''; }
  }).observe(hero.querySelector('.top'));
})();
// "Copy for your agent": copies a prompt plus llms.txt itself, so it works in chats that can't browse
(() => {
  const b = document.getElementById('agent'), label = b.querySelector('span'), idle = label.textContent;
  const url = new URL('llms.txt', location.href).href;
  const say = document.createElement('p'); say.className = 'sr'; say.setAttribute('role', 'status'); document.body.append(say);
  let facts = '', timer;
  fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => facts = t.trim().replaceAll('](writing/', '](' + new URL('writing/', location.href).href)).catch(() => {});
  b.addEventListener('click', async () => {
    b.style.minWidth = b.offsetWidth + 'px'; // keep the button's size while the label says Copied
    const prompt = 'Tell me about Brogan Kaczkofsky, then help with my questions about Brogan. ' +
      (facts ? 'Here is the summary from Brogan\'s site (' + url + '). If it doesn\'t cover something, say so instead of guessing.\n\n' + facts + (window.LIVE_BOOKS ? '\n\n## Books right now\n\n' + window.LIVE_BOOKS : '')
             : 'Start by reading ' + url + '. If it doesn\'t cover something, say so instead of guessing.');
    try { await navigator.clipboard.writeText(prompt); label.textContent = say.textContent = 'Copied'; window.track?.('agent_copy', { ok: 1 }); }
    catch { label.textContent = say.textContent = 'Couldn\'t copy'; window.track?.('agent_copy', { ok: 0 }); }
    clearTimeout(timer); timer = setTimeout(() => { label.textContent = idle; say.textContent = ''; }, 2000);
  });
})();
// email is assembled here so the address isn't sitting in the HTML for scrapers
document.querySelectorAll('[data-u]').forEach(a => a.href = 'mailto:' + a.dataset.u + '@' + a.dataset.d);
