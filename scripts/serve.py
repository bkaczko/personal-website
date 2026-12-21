# Local preview server that never lets the browser cache, so edits always show up on reload.
import functools, http.server, os, sys
class NoCache(http.server.SimpleHTTPRequestHandler):
    # Like GitHub Pages, /writing/x serves writing/x.html.
    def translate_path(self, path):
        p = super().translate_path(path)
        return p + '.html' if not os.path.exists(p) and os.path.isfile(p + '.html') else p
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
d = sys.argv[1] if len(sys.argv) > 1 else '.'
http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(NoCache, directory=d)).serve_forever()
