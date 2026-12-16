"""Write llms.txt, the text behind the "Copy for your agent" button.

Nothing is typed here twice: jobs, projects, writing and links are read out of
index.html, and books and films out of data/site.js. Spotify is left out on purpose:
its terms don't allow putting its data into AI.
"""
import datetime, json, os, re, sys
from html import unescape

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def text(s):
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()


def need(value, what):
    if not value:
        sys.exit(f'llms.txt not written: could not find {what} in index.html')
    return value


def span(cls, s):
    m = re.search(rf'<span class="{cls}[^"]*">(.*?)</span>', s, re.S)
    return m.group(1) if m else ''


def jobs(page):
    out = []
    for li in re.findall(r'<li\b.*?</li>', page[page.index('id="work"'):page.index('id="projects"')], re.S):
        c = span('c', li)
        alt = re.search(r'alt="([^"]+)"', c)
        company = text(c) or (unescape(alt.group(1)) if alt else '')
        roles = re.findall(r'<span class="r">(.*?)</span>', li, re.S)
        dates = re.findall(r'<span class="d[^"]*">(.*?)</span>', li, re.S)
        out += [(text(r.split('<small>')[0]), company, text(d), text((re.search(r'<small>(.*?)</small>', r) or ['', ''])[1])) for r, d in zip(roles, dates)]
    return need(out, 'jobs')


def projects(page):
    part = page[page.index('id="projects"'):page.index('id="now"')]
    out = []
    for tag, body, rest in re.findall(r'<(summary|div) class="row">(.*?)</\1>(.*?)(?=<(?:summary|div) class="row"|$)', part, re.S):
        href = re.search(r'href="(https://github\.com/[^"]+/[^"]+)"', rest) if tag == 'summary' else None
        name, status = text(span('t', body)), text(span('tag', body))
        out.append(f"- {f'[{name}]({href.group(1)})' if href else name}: {text(span('h', body))} ({status})")
    return need(out, 'projects')


def writing(page):
    part = page[page.index('id="writing"'):page.index('id="now"')]
    title = need(re.search(r'<h3 class="wt">(.*?)</h3>', part, re.S), 'the write-up title').group(1)
    link = need(re.search(r'href="(writing/[^"]+)"', part), 'the write-up link').group(1)
    cap = text((re.search(r'<figcaption[^>]*>(.*?)</figcaption>', part, re.S) or [None, ''])[1])
    bars = [f'{text(a)} {text(b)}' for a, b in re.findall(r'<div class="bar-row"><span[^>]*>(.*?)</span>.*?<b>(.*?)</b>', part, re.S)]
    return f"- [{text(title)}]({link})" + (f". {cap} {', '.join(bars)}." if bars else '')


def links(page):
    part = page[page.index('id="contact"'):]
    more = re.findall(r'href="(https?://[^"]+)">More on (\w+)</a>', page)
    return [f'- [{text(body)}]({href})' for href, body in
            re.findall(r'<a [^>]*href="(https?://[^"]+)"[^>]*>(.*?)</a>', part[:part.index('</section>')], re.S)] + [f'- [{name}]({href})' for href, name in more]


def day(s):
    d = datetime.date.fromisoformat(s + '-01' if len(s) == 7 else s)
    return d.strftime('%b %Y') if len(s) == 7 else f'{d:%b} {d.day}, {d.year}'


def book(b):
    return f"{b['t']} by {b['a']}" + (f" ({b['r']}/5)" if b.get('r') else '')


def build():
    page = re.sub(r'<!--.*?-->', '', open(os.path.join(ROOT, 'index.html')).read(), flags=re.S)
    js = open(os.path.join(ROOT, 'data', 'site.js')).read()
    var = lambda n: json.loads(re.search(rf'^window\.{n}=(.*?);?$', js, re.M).group(1))
    site, gh = var('SITE_DATA'), var('GITHUB')
    work = jobs(page)
    L = ['# Brogan Kaczkofsky', '', f'> {work[0][0]} at {work[0][1]}. Personal site, updated {day(site.get('updated') or datetime.date.today().isoformat())}.', '', '## Work', '']
    L += [f'- {r}, {c} ({d})' + (f': {w}' if w else '') for r, c, d, w in work]
    L += ['', '## Projects', ''] + projects(page) + ['', '## Writing', '', writing(page), '', '## Hobbies', '']
    L.append('- Books, current list: https://www.goodreads.com/user/show/166053576')
    L.append('- Favorite books: ' + '; '.join(book(b) for b in site['books'] if b.get('f')))
    L.append('- Recently watched: ' + '; '.join(
        f"{f['t']} ({f['y']}){', ' + format(f['r'], 'g') + '/5' if f.get('r') else ''}, {day(f['d'])}" for f in site['films'][:5]))
    L.append(f"- GitHub: {gh['total']} contributions in the past year")
    L += ['', '## Links', ''] + need(links(page), 'contact links')
    open(os.path.join(ROOT, 'llms.txt'), 'w').write('\n'.join(L) + '\n')


if __name__ == '__main__':
    build()
