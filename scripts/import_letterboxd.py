"""One-time import of the full Letterboxd history from the account export, into data/site.js.

The public feed only holds the last 50 entries, so on its own the site (and the film compare)
only knows recent films. Export from letterboxd.com > Settings > Data > Export your data, then:

    python3 scripts/import_letterboxd.py ~/Downloads/letterboxd-broganiaa-....zip

Films already in site.js keep their entry (and poster); the rest are added after them, newest
first. Running it again adds nothing twice. The daily refresh then adds new films on top.
"""
import csv, io, os, sys, zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from refresh import SITE, read_var, write_var


def read_export(path):
    if os.path.isdir(path):
        get = lambda name: open(os.path.join(path, name), encoding='utf-8').read() if os.path.exists(os.path.join(path, name)) else ''
    else:
        z = zipfile.ZipFile(path)
        names = set(z.namelist())
        get = lambda name: z.read(name).decode('utf-8') if name in names else ''
    rows = lambda name: list(csv.DictReader(io.StringIO(get(name))))
    return rows('watched.csv'), rows('ratings.csv'), rows('diary.csv'), rows('likes/films.csv')


def main():
    if len(sys.argv) != 2:
        sys.exit('usage: import_letterboxd.py <export .zip or unzipped folder>')
    watched, ratings, diary, likes = read_export(sys.argv[1])
    if not watched:
        sys.exit('no watched.csv in that export')
    key = lambda name, year: name.lower() + '|' + (year or '')
    rating = {key(r['Name'], r['Year']): float(r['Rating']) for r in ratings if r.get('Rating')}
    liked = {key(r['Name'], r['Year']) for r in likes}
    last = {}
    for r in diary:
        k, day = key(r['Name'], r['Year']), r.get('Watched Date') or r.get('Date')
        if day and day > last.get(k, ''):
            last[k] = day
        if r.get('Rating') and k not in rating:  # ratings.csv is the current rating; the diary only fills gaps
            rating[k] = float(r['Rating'])
    films = []
    for r in watched:
        k = key(r['Name'], r['Year'])
        films.append({'t': r['Name'], 'y': r['Year'], 'r': rating.get(k), 'd': last.get(k) or r.get('Date') or None,
                      'u': r.get('Letterboxd URI') or None, 'like': k in liked, 'p': None})
    films.sort(key=lambda f: f['d'] or '', reverse=True)

    js = open(SITE).read()
    data = read_var(js, 'SITE_DATA')
    have = {key(f['t'], f['y']) for f in data['films']}
    new = [f for f in films if key(f['t'], f['y']) not in have]
    data['films'] += new
    open(SITE, 'w').write(write_var(js, 'SITE_DATA', data))
    print(f'export: {len(watched)} watched films; added {len(new)}; site now has {len(data["films"])}')


if __name__ == '__main__':
    main()
