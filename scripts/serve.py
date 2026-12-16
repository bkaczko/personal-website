# Local preview server that never lets the browser cache, so edits always show up on reload.
import functools, http.server, sys
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
d = sys.argv[1] if len(sys.argv) > 1 else '.'
http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(NoCache, directory=d)).serve_forever()
