// The site's small helper on Cloudflare:
//   /goodreads?u=name   -> { id } for a public Goodreads username
//   /letterboxd?u=name  -> { films } from a public Letterboxd RSS feed (last 50)
//   /e (POST)           -> one usage event from track.js, saved to D1 with Cloudflare's city, region and network for the request
// Fixed hosts, checked names. Visitor IPs are used only to rate-limit and are never stored.
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; personal-site)' };
const NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,39}$/;
const SITE = /^(https:\/\/(www\.)?bkaczko\.com|http:\/\/localhost:8765)$/;
const un = s => s.replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export default { async fetch(req, env) {
  const u = new URL(req.url), origin = req.headers.get('origin') || '';
  const cors = SITE.test(origin) ? { 'access-control-allow-origin': origin } : {};
  const head = { vary: 'Origin', ...cors };
  // good lookups can be cached for an hour; failures never are, so a retry really retries
  const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...head, 'content-type': 'application/json', 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' } });
  const empty = status => new Response(null, { status, headers: { ...head, 'cache-control': 'no-store' } });
  const ip = req.headers.get('cf-connecting-ip') || 'none';

  if (u.pathname === '/e') {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    if (req.method !== 'POST' || !cors['access-control-allow-origin']) return empty(403); // browsers always send Origin here
    if (!(await env.LIMIT.limit({ key: 'e:' + ip })).success) return empty(429);
    const t = await req.text(); if (t.length > 4000) return empty(413);
    let e; try { e = JSON.parse(t); } catch { return empty(400); }
    const data = JSON.stringify(e.data || {}), str = (v, n) => String(v ?? '').slice(0, n);
    if (!/^[a-z_]{1,20}$/.test(e.type || '') || !/^[a-z0-9]{4,12}$/.test(e.sid || '') || (e.vid && !/^[a-z0-9]{4,16}$/.test(e.vid)) || data.length > 1500) return empty(400); // too long is refused, never cut: cut JSON breaks the stats
    const ua = req.headers.get('user-agent') || '', device = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'phone' : 'desktop';
    const bot = /bot|crawl|spider|headless|preview|fetch/i.test(ua) ? 1 : 0;
    try {
      await env.DB.prepare('INSERT INTO events (ts, sid, type, page, data, w, dark, dev, country, device, bot, city, region, org, vid) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(Date.now(), e.sid, e.type, str(e.page, 80), data, +e.w || 0, e.dark ? 1 : 0, e.dev ? 1 : 0, str(req.cf?.country, 2), device, bot,
          str(req.cf?.city, 60), str(req.cf?.region, 60), str(req.cf?.asOrganization, 80), e.vid || null).run(); // org: the network, e.g. a company, university or home ISP
    } catch { return empty(503); }
    return empty(204);
  }

  if (u.pathname !== '/goodreads' && u.pathname !== '/letterboxd') return out({ error: 'path' }, 404);
  const name = u.searchParams.get('u') || '';
  if (!NAME.test(name)) return out({ error: 'name' }, 400);
  if (!(await env.LIMIT.limit({ key: 'l:' + ip })).success) return out({ error: 'slow' }, 429);
  try {
    if (u.pathname === '/goodreads') {
      const r = await fetch('https://www.goodreads.com/' + name, { headers: UA, redirect: 'manual' }), id = /\/user\/show\/(\d+)/.exec(r.headers.get('location') || '');
      return id ? out({ id: id[1] }) : out({ error: 'missing' }, 404); }
    const r = await fetch(`https://letterboxd.com/${name.toLowerCase()}/rss/`, { headers: UA, redirect: 'manual' });
    if (!r.ok) return out({ error: r.status === 404 ? 'missing' : 'blocked' }, r.status === 404 ? 404 : 502);
    const x = await r.text(), seen = new Set(), films = [];
    for (const [, it] of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const g = t => un((new RegExp(`<letterboxd:${t}>([\\s\\S]*?)</`).exec(it) || [])[1] || ''), t = g('filmTitle'), y = g('filmYear');
      if (!t || seen.has(t + y)) continue; seen.add(t + y);
      films.push({ t, y, r: +g('memberRating') || 0, p: (/<img src="(https:\/\/a\.ltrbxd\.com\/[^"]+)"/.exec(it) || [])[1] || '' }); }
    return out({ films });
  } catch { return out({ error: 'down' }, 502); }
} };
