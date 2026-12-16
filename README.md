# bkaczko.com

My personal site: work, projects, writing, books and films. Plain HTML, CSS and JavaScript, no build step, published by GitHub Pages.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The home page (markup and styles) |
| `main.js` | What the home page does once loaded: books, films, compare, music, the agent button |
| `theme.js` | Light and dark mode, and opening outside links in a new tab (shared by every page) |
| `camo.js` | The triangle background |
| `track.js` | Cookieless visit counting |
| `llms.txt` | The site as plain text for AI tools, built by `scripts/build_llms.py` |
| `writing/` | Write-ups; the `.html` is built from the `.md` by `scripts/build_writeup.py` |
| `data/site.js` | Books, films and GitHub activity, refreshed daily |
| `fonts/` | Archivo and JetBrains Mono, served from the site (SIL Open Font License) |
| `icons/` | Logos, favicon and the link preview image |
| `scripts/` | The daily refresh (`refresh.py`), Spotify pull, and the two builders above |
| `compare-helper/` | The Cloudflare Worker behind compare and visit counting, its D1 table, and `stats.sh` for a usage summary |
| `.github/workflows/refresh.yml` | Daily: refresh the data, commit it, publish the site |

## Running it locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765. The Spotify section stays hidden locally unless `scripts/spotify_pull.py` has been run.

## License

Code is MIT (see `LICENSE`). The writing, the book and film data, and my name and likeness are not covered by it. Company and site logos in `icons/` belong to their owners. Fonts are under the SIL Open Font License (`fonts/OFL-*.txt`).
