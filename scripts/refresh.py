"""Refresh the site's data file (data/site.js). Covers and posters are linked live, never copied.

Pulled automatically:
  - Letterboxd: public RSS feed (last 50 entries), added on top of the older films already saved;
    the full history came once from the account export (scripts/import_letterboxd.py)
  - GitHub: contribution calendar via the gh CLI
  - Spotify: scripts/spotify_pull.py (uses the saved refresh token), into data/spotify.js, never committed
  - llms.txt: rebuilt from the page and the data by scripts/build_llms.py
  - Goodreads: dates only (when the current book was started, when a new one was finished)
The books themselves come from Goodreads' own website widget, which the page loads, so
they stay current by themselves; the books in site.js are the saved copy it starts from.

If one source fails, its old data stays, the rest still update, and the script
exits 1 at the end so a scheduled run shows up as failed. Spotify only warns: its
sign-in lapses every six months, and the page leaves Spotify out until it's back.
"""
import datetime, hashlib, html as H, json, os, re, subprocess, sys, urllib.request, xml.etree.ElementTree as ET

import build_llms

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SITE = os.path.join(ROOT, 'data', 'site.js')
UA = {'User-Agent': 'Mozilla/5.0 (personal site refresh)'}
NS = {'letterboxd': 'https://letterboxd.com', 'tmdb': 'https://themoviedb.org'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def read_var(js, name):
    m = re.search(rf'^window\.{name}=(.*?);?$', js, re.M)
    return json.loads(m.group(1)) if m else None


def write_var(js, name, value):
    line = f'window.{name}=' + json.dumps(value, separators=(',', ':'), ensure_ascii=False) + ';'
    js, n = re.subn(rf'^window\.{name}=.*$', lambda m: line, js, flags=re.M)
    if n != 1:
        sys.exit(f'window.{name} not found in site.js')
    return js


def letterboxd(old_films):
    root = ET.fromstring(get('https://letterboxd.com/broganiaa/rss/'))
    films = []
    for it in root.iter('item'):
        title = it.findtext('letterboxd:filmTitle', namespaces=NS)
        if not title:  # lists and other non-watch entries
            continue
        year = it.findtext('letterboxd:filmYear', namespaces=NS) or ''
        poster = re.search(r'<img src="([^"]+)"', it.findtext('description') or '')
        f = {'t': title, 'y': year,
             'r': float(it.findtext('letterboxd:memberRating', namespaces=NS) or 0) or None,
             'd': it.findtext('letterboxd:watchedDate', namespaces=NS),
             'u': it.findtext('link'),
             'like': it.findtext('letterboxd:memberLike', namespaces=NS) == 'Yes'}
        f['p'] = poster.group(1) if poster else None
        films.append(f)
    if not films:
        return old_films
    # the feed only holds the last 50 entries, so keep everything older from earlier runs (and the export import)
    key = lambda f: f['t'].lower() + '|' + (f['y'] or '')
    seen = {key(f) for f in films}
    return films + [f for f in old_films if key(f) not in seen]


def goodreads(books, old):
    """Dates the widget leaves out. cur: {title: day it went on the current shelf}, from the public
    profile. done: {title: day a finished book was first seen here}."""
    page = get('https://www.goodreads.com/user/show/166053576').decode()
    cur = {}
    for part in page.split('class="bookTitle"')[1:]:
        title = H.unescape(re.search(r'>([^<]+)</a>', part).group(1)).strip()
        day = re.search(r'\b([A-Z][a-z]{2} \d{1,2}, 20\d\d) \d\d:\d\d[AP]M', part)
        if day and 'currently-reading' in part[:day.start()]:
            cur[title] = datetime.datetime.strptime(day.group(1), '%b %d, %Y').date().isoformat()
    today = datetime.date.today().isoformat()
    widget = get('https://www.goodreads.com/review/custom_widget/166053576.read?num_books=10&shelf=read&order=d'
                 '&sort=date_read&show_title=1&widget_id=8' + today.replace('-', '')).decode()
    titles = re.findall(r'gr_custom_title_\d+\\">.*?>(.*?)<\\/a>', widget, re.S)
    if not titles:
        raise ValueError('no books in the Goodreads widget')
    name = lambda t: re.sub(r'[^a-z0-9]', '', re.split(r'[:(]', t)[0].lower())
    known = {name(b['t']) for b in books if b.get('d')}
    done = old.get('done', {})
    for t in titles:
        t = H.unescape(t.replace("\\'", "'").replace('\\"', '"'))
        if name(t) not in known:
            done.setdefault(t, today)
    return {'cur': cur, 'done': done}


def github():
    q = '{user(login:"bkaczko"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}'
    out = subprocess.run(['gh', 'api', 'graphql', '-f', 'query=' + q], capture_output=True, text=True, check=True).stdout
    cal = json.loads(out)['data']['user']['contributionsCollection']['contributionCalendar']
    return {'total': cal['totalContributions'],
            'days': [[d['date'], d['contributionCount']] for w in cal['weeks'] for d in w['contributionDays']]}


def stamp_page():
    """Change the version on the page's data link whenever the data changes, so browsers don't show an old copy."""
    page = os.path.join(ROOT, 'index.html')
    html = open(page).read()
    for name in ('site', 'spotify'):
        version = hashlib.sha256(open(os.path.join(ROOT, 'data', name + '.js'), 'rb').read()).hexdigest()[:10]
        html, n = re.subn(rf'data/{name}\.js\?v=\w+', f'data/{name}.js?v={version}', html)
        if n != 1:
            raise ValueError(f'data/{name}.js link not found in index.html')
    open(page, 'w').write(html)


def main():
    js = open(SITE).read()
    data = read_var(js, 'SITE_DATA')
    failed = []

    def attempt(name, fn, old):
        try:
            return fn()
        except (Exception, SystemExit) as e:
            print(f'{name} failed, keeping the last good data: {e}', file=sys.stderr)
            failed.append(name)
            return old

    data['films'] = attempt('letterboxd', lambda: letterboxd(data['films']), data['films'])
    data['gr'] = attempt('goodreads dates', lambda: goodreads(data['books'], data.get('gr', {})), data.get('gr', {}))
    js = write_var(js, 'GITHUB', attempt('github', github, read_var(js, 'GITHUB')))
    if not failed:  # the "Updated" date on the page only moves when everything came through
        data['updated'] = datetime.date.today().isoformat()
    js = write_var(js, 'SITE_DATA', data)
    open(SITE, 'w').write(js)
    attempt('spotify', lambda: subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'spotify_pull.py')], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL), None)
    if 'spotify' in failed:  # no old copy kept: the page just leaves Spotify out until the next good run
        open(os.path.join(ROOT, 'data', 'spotify.js'), 'w').write('window.SPOTIFY=null;\n')
    attempt('page version', stamp_page, None)
    attempt('llms.txt', build_llms.build, None)
    print(f"films {len(data['films'])} (latest {data['films'][0]['t']}, {data['films'][0]['d']}), "
          f"books {len(data['books'])}")
    if 'spotify' in failed:
        failed.remove('spotify')
        print('::warning::Spotify needs a new sign-in: run scripts/spotify_pull.py on the Mac after removing refresh_token')
    if failed:
        sys.exit('failed: ' + ', '.join(failed))


if __name__ == '__main__':
    main()
