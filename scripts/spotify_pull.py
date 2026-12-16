"""Pull Brogan's Spotify listening into data/spotify.js.

First run: opens Spotify's sign-in page, catches the redirect on 127.0.0.1:8888,
and saves a refresh token. Later runs reuse the token, so a scheduled job can call this.

Secrets live in ~/.config/brogan-site/spotify.json (outside git, mode 600):
  {"client_id": "...", "client_secret": "...", "refresh_token": "..."}
On GitHub's servers they come from SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN instead.
"""
import base64, datetime, http.server, json, os, secrets, sys, urllib.error, urllib.parse, urllib.request, webbrowser

CONF = os.path.expanduser('~/.config/brogan-site/spotify.json')
REDIRECT = 'http://127.0.0.1:8888/callback'
SCOPES = 'user-read-recently-played user-top-read'
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'spotify.js')


def load():
    keys = ('client_id', 'client_secret', 'refresh_token')
    env = {k: os.environ.get('SPOTIFY_' + k.upper()) for k in keys}
    if all(env.values()):
        return env
    with open(CONF) as f:
        return json.load(f)


def save(conf):
    if os.environ.get('SPOTIFY_REFRESH_TOKEN'):  # on GitHub: nowhere to keep it, and Spotify reuses the old one
        return
    os.makedirs(os.path.dirname(CONF), exist_ok=True)
    with open(CONF, 'w') as f:
        json.dump(conf, f)
    os.chmod(CONF, 0o600)


def token_request(conf, data):
    auth = base64.b64encode(f"{conf['client_id']}:{conf['client_secret']}".encode()).decode()
    req = urllib.request.Request('https://accounts.spotify.com/api/token', data=urllib.parse.urlencode(data).encode(),
                                 headers={'Authorization': 'Basic ' + auth, 'Content-Type': 'application/x-www-form-urlencoded'})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def first_auth(conf):
    state = secrets.token_urlsafe(16)
    url = 'https://accounts.spotify.com/authorize?' + urllib.parse.urlencode(
        {'client_id': conf['client_id'], 'response_type': 'code', 'redirect_uri': REDIRECT, 'scope': SCOPES, 'state': state})
    got = {}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            got.update({k: v[0] for k, v in q.items()})
            self.send_response(200); self.send_header('Content-Type', 'text/plain'); self.end_headers()
            self.wfile.write(b'Spotify connected. You can close this tab.')

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(('127.0.0.1', 8888), H)
    print('Open this to approve:', url, flush=True)
    webbrowser.open(url)
    while 'code' not in got and 'error' not in got:
        srv.handle_request()
    if got.get('state') != state or 'code' not in got:
        sys.exit('Authorization failed: ' + got.get('error', 'state mismatch'))
    tok = token_request(conf, {'grant_type': 'authorization_code', 'code': got['code'], 'redirect_uri': REDIRECT})
    conf['refresh_token'] = tok['refresh_token']
    save(conf)
    return tok['access_token']


def api(path, access):
    req = urllib.request.Request('https://api.spotify.com/v1/' + path, headers={'Authorization': 'Bearer ' + access})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def local_day(stamp):
    """Spotify's times are UTC; show the day it was where this runs (TZ is set in the scheduled job)."""
    return datetime.datetime.fromisoformat(stamp[:19] + '+00:00').astimezone().date().isoformat()


def last_playlist(plays, access):
    """The latest playlist played from, or None. Public ones only: a private playlist's name stays off the site."""
    seen = set()
    for play in plays:
        context = play.get('context') or {}
        if context.get('type') != 'playlist' or context['uri'] in seen:
            continue
        seen.add(context['uri'])
        try:
            p = api('playlists/' + context['uri'].split(':')[-1] + '?fields=name,public,external_urls', access)
        except urllib.error.HTTPError:  # Spotify doesn't share its own mixes
            continue
        if p.get('public') and p.get('name'):
            return {'t': p['name'], 'u': p['external_urls']['spotify']}
    return None


def main():
    conf = load()
    if conf.get('refresh_token'):
        tok = token_request(conf, {'grant_type': 'refresh_token', 'refresh_token': conf['refresh_token']})
        if tok.get('refresh_token'):
            conf['refresh_token'] = tok['refresh_token']; save(conf)
        access = tok['access_token']
    else:
        access = first_auth(conf)
    top = api('me/top/tracks?time_range=short_term&limit=4', access)['items']  # about the last month
    recent = api('me/player/recently-played?limit=50', access)['items']
    pic = lambda images: next((i['url'] for i in sorted(images, key=lambda i: i['width'] or 0) if (i['width'] or 0) >= 200), '')
    song = lambda t: {'t': t['name'], 'a': names(t), 'img': pic(t['album']['images']), 'u': t['external_urls']['spotify'], 'e': bool(t.get('explicit'))}
    names = lambda t: ', '.join(a['name'] for a in t['artists'])
    out = {
        'songs': [song(t) for t in top],
        'recent': [song(t) for t in {p['track']['id']: p['track'] for p in recent}.values()][:4],
        'last': None,
    }
    if recent:
        t = recent[0]['track']
        out['last'] = {'t': t['name'], 'a': names(t), 'u': t['external_urls']['spotify'], 'd': local_day(recent[0]['played_at']), 'e': bool(t.get('explicit')), 'pl': last_playlist(recent, access)}
    # Replaced on every run and never committed: Spotify's terms don't allow keeping copies.
    # Nothing is printed, because the terms also bar putting this data into AI coding tools.
    open(OUT, 'w').write('window.SPOTIFY=' + json.dumps(out) + ';\n')
    print('Spotify updated')


if __name__ == '__main__':
    main()
