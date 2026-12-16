// runs fn when the page gets wider or narrower, but not when only its height changes
function onWidth(fn) { let was = document.documentElement.clientWidth; new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w !== was) { was = w; fn(); } }).observe(document.documentElement); }
// Background pattern: a triangle grid with a dot at every crossing, on off-white, with chipped paint, faded print and scratches.
// Static: no motion or cursor effects.
(function () {
  const LIGHT = { ink: '18,18,17', line: '38,38,36', base: '#f7f0e1', glow: ['255,251,242', .3, .4], shade: ['90,82,68', .03, .04], fade: '247,240,225', chip: 40, hi: '255,255,255', hiA: .6, lo: '50,50,47', speck: '40,40,38' };
  const DARK = { ink: '226,218,202', line: '205,197,182', base: '#141311', glow: ['70,66,58', .1, .18], shade: ['0,0,0', .12, .15], fade: '20,19,17', chip: 150, hi: '240,233,218', hiA: .15, lo: '0,0,0', speck: '215,207,192' };
  let C = LIGHT; const pick = () => C = document.documentElement.dataset.theme === 'dark' ? DARK : LIGHT; pick();
  const fields = [];
  function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  // The triangles behind words are left out, so the words don't need a box. The grid is sized and
  // placed so each gap is a whole number of rows with its words in the middle.
  function plan(f, S) {
    f.el.querySelectorAll('.agent, .updated').forEach(e => e.style.translate = ''); // measure from their CSS spot
    const o = f.el.getBoundingClientRect(), find = q => [...f.el.querySelectorAll(q)].flatMap(e => { // words: one rect per wrapped line, so a two-line name doesn't clear the empty space beside it
      if (!e.matches('.giant span, h2 span')) return [[e, e.getBoundingClientRect()]];
      const g = document.createRange(); g.selectNodeContents(e); const ls = [];
      for (const r of g.getClientRects()) { const l = ls.find(x => Math.abs(x.top - r.top) < 4); if (l) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); l.bottom = Math.max(l.bottom, r.bottom); } else ls.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }); }
      return ls.map(r => [e, { ...r, width: r.right - r.left, height: r.bottom - r.top }]); }).filter(([, r]) => r.width);
    const floats = ([e]) => getComputedStyle(e).position === 'absolute';
    const all = find('.giant span, h2 span, .btn, .agent, .updated'), main = all.filter(x => !floats(x)).map(x => x[1]), sideEls = all.filter(floats), side = sideEls.map(x => x[1]);
    let H = S * Math.sqrt(3) / 2; if (!main.length) return { S, H, ox: 0, oy: 0, zones: [] };
    const top = Math.min(...main.map(r => r.top)) - o.top, end = Math.max(...main.map(r => r.bottom)) - o.top, right = Math.max(...main.map(r => r.right)) - o.left, mid = (top + end) / 2;
    const rows = (tall, H) => Math.ceil(tall / H), n = H => rows(end - top + 36, H), m = H => 1; // side words (the corner link, the date) sit in exactly one row of triangles
    if (side.length) { // a row height that centers the date too
      const D = Math.abs(side[0].top + side[0].height / 2 - o.top - mid), fits = [];
      for (let k = 1; k < 60; k++) { const x = D / (k / 2); if (k % 2 === Math.abs(n(x) - m(x)) % 2) fits.push(x); }
      const best = fits.sort((x, y) => Math.abs(x - H) - Math.abs(y - H))[0]; if (Math.abs(best - H) < H * .15) H = best; } // unless it would change the triangles' size much
    S = H * 2 / Math.sqrt(3);
    const gap = (c, k) => [c - k * H / 2, c + k * H / 2], [t, b] = gap(mid, n(H)), far = 1e4;
    const lines = Array.from({ length: n(H) }, (_, k) => { const y = t + k * H, hits = main.filter(r => r.bottom - o.top > y - 12 && r.top - o.top < y + H + 12); // words within 12px of a row count, so no line runs along their edge // each row's gap only reaches as far as its own words
      return [-far, y, (hits.length ? Math.max(...hits.map(r => r.right)) - o.left : right) + 39, y + H]; });
    // side words (corner link, date) get nudged to the middle of the nearest row, and only that row is cleared
    const zones = [...lines, ...sideEls.map(([e, r]) => { const c = r.top + r.height / 2 - o.top, y = t + Math.round((c - t - H / 2) / H) * H, z = y + H; e.style.translate = `0 ${y + H / 2 - c}px`; return r.right - o.left < o.width * .75 ? [-far, y, r.right - o.left + 20, z] : [r.left - o.left - 20, y, far, z]; })];
    const wrap = (x, y) => ((x % y) + y) % y;
    return { S, H, ox: wrap(right + 40, S / 2), oy: wrap(t, H), zones };
  }

  function build(f) {
    const w = f.el.clientWidth, h = f.el.clientHeight, dpr = devicePixelRatio || 1;
    f.c.width = w * dpr; f.c.height = h * dpr; f.c.style.width = w + 'px'; f.c.style.height = h + 'px';
    f.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); f.w = w; f.h = h; f.dpr = dpr;
    // triangle size follows the width: about 44px on a phone, 63px on a wide screen or the banner
    const { S, H, ox, oy, zones } = plan(f, Math.min(66, Math.max(44, w / 25))); f.zones = zones;
    const rnd = rng(7 + fields.indexOf(f) * 101), cols = Math.ceil(w / S) + 3, rows = Math.ceil(h / H) + 3, g = [];
    f.pts = []; f.edges = [];
    for (let j = 0; j < rows; j++) { g[j] = [];
      for (let i = 0; i < cols; i++) {
        const bx = (i - 1) * S + (j % 2 ? S / 2 : 0) + ox, by = (j - 1) * H + oy;
        const p = { x: bx, y: by }; g[j][i] = p; f.pts.push(p);
      } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const odd = j % 2, a = g[j][i];
      [g[j][i + 1], g[j + 1] && g[j + 1][odd ? i + 1 : i], g[j + 1] && g[j + 1][odd ? i : i - 1]].forEach(b => b && f.edges.push([a, b]));
    }
    // base, drawn once: cool white with faint uneven shading (like a lit, slightly dirty surface)
    const base = document.createElement('canvas'); base.width = w * dpr; base.height = h * dpr;
    const x = base.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = C.base; x.fillRect(0, 0, w, h);
    for (let k = 0; k < Math.ceil(w * h / 45000); k++) {
      const cx = rnd() * w, cy = rnd() * h, rr = 80 + rnd() * 260, gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      const [col, lo, span] = rnd() > .4 ? C.glow : C.shade; // end stop keeps the same color so the fade doesn't go gray
      gr.addColorStop(0, `rgba(${col},${lo + rnd() * span})`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }
    f.base = base;
    // wear, drawn once on top of the mesh: jagged paint chips, faded print, sharp scratches, grain
    const top = document.createElement('canvas'); top.width = w * dpr; top.height = h * dpr;
    const t = top.getContext('2d'); t.setTransform(dpr, 0, 0, dpr, 0, 0);
    // wear collects at the edges and corners, the middle stays cleaner
    // and never on the words: marks start at least 30px clear of them
    const ob = f.el.getBoundingClientRect(), words = [...f.el.querySelectorAll('.giant span, h2 span, .btn, .agent, .updated')].map(e => e.getBoundingClientRect()).map(r => [r.left - ob.left - 30, r.top - ob.top - 30, r.right - ob.left + 30, r.bottom - ob.top + 30]);
    const onWords = (px, py) => words.some(([l, tp, r, b]) => px > l && px < r && py > tp && py < b);
    const edge = () => { for (let k = 0; k < 30; k++) { const px = rnd() * w, py = rnd() * h;
        const d = Math.min(px, w - px, py, h - py) / (Math.min(w, h) / 2);
        if (!onWords(px, py) && rnd() < (1 - Math.min(d, 1)) ** 2.5 + .04) return [px, py]; } return [-200, -200]; };
    const blob = (cx, cy, r, sx, ang, n) => { t.beginPath();
      for (let q = 0; q < n; q++) { const th = q / n * 6.283, rr = r * (.45 + rnd() * .75);
        const px = Math.cos(th) * rr * sx, py = Math.sin(th) * rr;
        t.lineTo(cx + px * Math.cos(ang) - py * Math.sin(ang), cy + px * Math.sin(ang) + py * Math.cos(ang)); }
      t.closePath(); t.fill(); };
    // faded print: patches where the mesh is worn back toward white
    for (let k = 0; k < Math.ceil(w * h / 40000); k++) { t.fillStyle = `rgba(${C.fade},${.35 + rnd() * .35})`;
      const [fx, fy] = edge(); blob(fx, fy, 14 + rnd() * 50, 1 + rnd() * 2.5, rnd() * 3.14, 14 + Math.floor(rnd() * 10)); }
    // chipped paint showing dark metal underneath, in small clusters
    for (let k = 0; k < Math.ceil(w * h / 45000); k++) {
      const [cx, cy] = edge(), n = 1 + Math.floor(rnd() * 6), ang = rnd() * 3.14;
      for (let q = 0; q < n; q++) { const g = C.chip + rnd() * 30 | 0; t.fillStyle = `rgba(${g},${g},${g - 2},${.55 + rnd() * .35})`;
        blob(cx + (rnd() - .5) * 40, cy + (rnd() - .5) * 18, .8 + rnd() * (q ? 2 : 4.5), 1 + rnd() * 1.8, ang + (rnd() - .5) * .8, 5 + Math.floor(rnd() * 3)); }
    }
    // sharp scratches: thin straight-ish strokes, mostly in one direction, some light, some dark
    t.lineCap = 'round';
    for (let k = 0; k < Math.ceil(w * h / 9000); k++) {
      const [sx, sy] = edge(), ang = (rnd() > .3 ? -.25 : 1.2) + (rnd() - .5) * .5, len = 4 + rnd() * rnd() * 60;
      t.strokeStyle = rnd() > .45 ? `rgba(${C.hi},${C.hiA + rnd() * .4})` : `rgba(${C.lo},${.18 + rnd() * .3})`;
      t.lineWidth = .4 + rnd() * .8; t.beginPath(); t.moveTo(sx, sy);
      t.quadraticCurveTo(sx + Math.cos(ang) * len * .5 + (rnd() - .5) * 3, sy + Math.sin(ang) * len * .5 + (rnd() - .5) * 3, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); t.stroke();
    }
    // pinpoint specks
    for (let k = 0; k < Math.ceil(w * h / 2500); k++) { t.fillStyle = `rgba(${C.speck},${.15 + rnd() * .45})`; const [qx, qy] = edge(); t.fillRect(qx, qy, .6 + rnd(), .6 + rnd()); }
    const img = t.getImageData(0, 0, top.width, top.height), d = img.data; // fine grain only where there is paint
    for (let q = 0; q < d.length; q += 4) if (d[q + 3]) { const nz = (rnd() - .5) * 18; d[q] += nz; d[q + 1] += nz; d[q + 2] += nz; }
    t.putImageData(img, 0, 0);
    f.top = top;
    // per-edge and per-dot print strength, so the mesh is not perfectly uniform
    f.edges.forEach(e => e[2] = .5 + rnd() * .5);
    f.pts.forEach(p => { p.r = 1.5 + rnd() * .7; p.a = .7 + rnd() * .3; });
  }

  const crosses = (a, b, zones) => zones.some(z => { for (let k = 0; k <= 8; k++) { const x = a.x + (b.x - a.x) * k / 8, y = a.y + (b.y - a.y) * k / 8;
    if (x > z[0] && x < z[2] && y > z[1] + .5 && y < z[3] - .5) return true; } return false; });

  function draw(f) {
    const { ctx } = f, zones = f.zones, near = new Map(), open = f.edges.filter(([a, b]) => !crosses(a, b, zones));
    const link = (a, b) => near.set(a, (near.get(a) || new Set()).add(b));
    open.forEach(([a, b]) => { link(a, b); link(b, a); });
    const edges = open.filter(([a, b]) => [...near.get(a)].some(c => near.get(b).has(c))), kept = new Set(edges.flatMap(([a, b]) => [a, b])); // whole triangles only
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(f.base, 0, 0); ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
    ctx.lineWidth = .7;
    for (const [a, b, al] of edges) { ctx.strokeStyle = `rgba(${C.line},${al * .62})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    for (const p of kept) { ctx.fillStyle = `rgba(${C.ink},${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(f.top, 0, 0);
  }

  document.querySelectorAll('.camo').forEach(el => {
    const c = document.createElement('canvas'); c.className = 'camo-canvas'; c.setAttribute('aria-hidden', 'true');
    el.prepend(c); const f = { el, c, ctx: c.getContext('2d') }; fields.push(f); build(f);
  });
  fields.forEach(draw); // static: drawn once, redrawn only on resize
  const redraw = () => fields.forEach(f => { build(f); draw(f); });
  onWidth(redraw);
  addEventListener('load', () => document.fonts.ready.then(redraw)); // the words change size once their font loads
  addEventListener('themechange', () => { const was = C; if (pick() !== was) redraw(); });
})();
