# Checks the published site in one go. Run after launch, and after any change:
#   python3 scripts/live_check.py                  (checks https://bkaczko.com)
#   python3 scripts/live_check.py http://127.0.0.1:8765   (dry run against the preview)
# Never prints Spotify data, only whether it's there.
import hashlib, pathlib, re, ssl, subprocess, sys, urllib.request, urllib.error, socket

root = pathlib.Path(__file__).resolve().parent.parent
base = (sys.argv[1] if len(sys.argv) > 1 else 'https://bkaczko.com').rstrip('/')
live = base.startswith('https://')
host = re.sub(r'^https?://', '', base).split('/')[0]
fails = 0

def ok(cond, label, detail=''):
    global fails
    fails += not cond
    print(('PASS ' if cond else 'FAIL ') + label + (f'  ({detail})' if detail else ''))

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None

def get(url, follow=True):
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(url, headers={'User-Agent': 'site-check', 'Cache-Control': 'no-cache'})
    try:
        r = opener.open(req, timeout=20)
        return r.status, r.read(), r.headers
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers
    except Exception as e:
        return 0, str(e).encode(), {}

if live:
    # DNS (Cloudflare, proxy off)
    want = {'185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'}
    try: got = set(socket.gethostbyname_ex(host)[2])
    except Exception as e: got = set()
    ok(got == want, 'DNS: apex A records point to GitHub Pages', ', '.join(sorted(got)) or 'none')
    cn = subprocess.run(['dig', '+short', 'CNAME', 'www.' + host], capture_output=True, text=True).stdout.strip()
    ok(cn.rstrip('.') == 'bkaczko.github.io', 'DNS: www CNAME to bkaczko.github.io', cn or 'none')
    # HTTPS
    s, _, h = get('http://' + host + '/', follow=False)
    ok(s in (301, 308) and str(h.get('Location', '')).startswith('https://'), 'HTTPS: http redirects to https', f'{s} {h.get("Location", "")}')
    s, _, h = get('https://www.' + host + '/', follow=False)
    ok(s in (301, 308) and str(h.get('Location', '')).startswith(('https://' + host + '/', 'http://' + host + '/')), 'HTTPS: www redirects to the apex', f'{s} {h.get("Location", "")}')
    try:
        with socket.create_connection((host, 443), timeout=10) as sock, ssl.create_default_context().wrap_socket(sock, server_hostname=host) as t:
            c = t.getpeercert()
        ok(True, 'HTTPS: certificate valid', f"until {c['notAfter']}")
    except Exception as e:
        ok(False, 'HTTPS: certificate valid', str(e)[:80])

# Pages
s, body, h = get(base + '/')
ok(s == 200, 'Home page loads', str(s))
html = body.decode('utf-8', 'replace')
if live: print('     cache: ' + str(h.get('Cache-Control', 'none')))

# Fresh files: the live ?v= hash and the live file's own hash must both match this folder
for a in ['theme.js', 'track.js', 'camo.js', 'main.js', 'fonts/fonts.css']:
    local = hashlib.sha1((root / a).read_bytes()).hexdigest()[:10]
    m = re.search(re.escape(a) + r'\?v=([0-9a-f]+)', html)
    s, b, _ = get(f'{base}/{a}?v={local}')
    served = hashlib.sha1(b).hexdigest()[:10]
    ok(m and m.group(1) == local and s == 200 and served == local, f'Fresh: {a}', f'page v={m.group(1) if m else "missing"}, file {served}, local {local}')

for path in ['writing/pressured-repair', 'data/site.js', 'llms.txt', 'robots.txt', 'sitemap.xml',
             'fonts/archivo-latin.woff2', 'fonts/jetbrains-mono-latin.woff2', 'icons/favicon.svg',
             'icons/apple-touch-icon.png', 'icons/preview.jpg', 'img/ingot-graph.gif', 'img/ingot-graph.jpg']:
    s, _, _ = get(f'{base}/{path}')
    ok(s == 200, f'Loads: /{path}', str(s))

if live:  # the preview server has no 404 page of its own, so this only runs live
    s, b, _ = get(base + '/no-such-page')
    ok(s == 404 and b"doesn't exist" in b, 'Missing pages show the 404 page', str(s))

s, b, _ = get(base + '/data/spotify.js')
has = s == 200 and not b.strip().startswith(b'window.SPOTIFY=null')
ok(has, 'Spotify data present (contents not shown)', str(s))

if live:
    r = subprocess.run(['gh', 'run', 'list', '-R', 'bkaczko/personal-website', '--workflow', 'Refresh', '-L', '1',
                        '--json', 'status,conclusion,createdAt', '--jq', '.[0] | "\\(.status) \\(.conclusion) \\(.createdAt)"'],
                       capture_output=True, text=True)
    out = r.stdout.strip()
    ok(out.startswith('completed success'), 'Refresh workflow: last run succeeded', out or r.stderr.strip()[:80])

print(f'\n{"ALL PASS" if not fails else f"{fails} FAILED"}')
sys.exit(1 if fails else 0)
