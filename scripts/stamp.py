# Sets ?v= on the site's own scripts and stylesheets to a hash of the file,
# so browsers fetch a changed file right away instead of a cached old copy.
# Run after editing any of them: python3 scripts/stamp.py
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
assets = ['theme.js', 'track.js', 'camo.js', 'main.js', 'fonts/fonts.css']
ver = {a: hashlib.sha1((root / a).read_bytes()).hexdigest()[:10] for a in assets}
for page in [root / 'index.html', root / '404.html', *sorted((root / 'writing').glob('*.html'))]:
    s = page.read_text()
    for a, v in ver.items():
        s = re.sub(r'("(?:\.\./|/)?' + re.escape(a) + r')(\?v=[0-9a-z]*)?"', lambda m: m.group(1) + '?v=' + v + '"', s)
    page.write_text(s)
    print('stamped', page.relative_to(root))
