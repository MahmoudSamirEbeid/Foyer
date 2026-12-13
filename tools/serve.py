"""Local development server for Foyer. Binds to 127.0.0.1 and serves an allow-list only:

  /                  app/index.html (the TV experience); other files directly in app/, e.g. /preview.html
  /src/ /styles/ /fonts/ /demo/ /engine/ /themes/ /schema/   the same folders of this repository
  /private/          an optional content pack folder outside the repository (--private PATH or FOYER_PRIVATE)

Everything else is 404: dotfiles, *.env files, tools/, tests/, node_modules/, directory listings.

Usage: python tools/serve.py [PORT] [--private PATH]
"""
import argparse
import http.server
import os
import sys
from urllib.parse import unquote

REPO = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FOLDERS = ('src', 'styles', 'fonts', 'demo', 'engine', 'themes', 'schema')
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
         '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'}


def inside(path, root):
    path, root = os.path.normcase(os.path.realpath(path)), os.path.normcase(root)
    return path == root or path.startswith(root + os.sep)


def resolve(url_path, private):
    """Map a URL path to a file under an allowed root, or None."""
    p = unquote(url_path.split('?', 1)[0].split('#', 1)[0])
    parts = [s for s in p.split('/') if s]
    if any(s.startswith('.') or s.lower().endswith('.env') or any(c in s for c in '\\:\0') for s in parts):
        return None
    if not parts:
        root, rel = os.path.join(REPO, 'app'), ['index.html']
    elif len(parts) == 1:
        root, rel = os.path.join(REPO, 'app'), parts
    elif parts[0] in FOLDERS:
        root, rel = os.path.join(REPO, parts[0]), parts[1:]
    elif parts[0] == 'private' and private:
        root, rel = private, parts[1:]
    else:
        return None
    root = os.path.realpath(root)
    full = os.path.join(root, *rel)
    if not inside(full, root) or not os.path.isfile(full):
        return None
    return full


class Server(http.server.ThreadingHTTPServer):
    # The browser fetches the ES modules in parallel; Python's default backlog of 5 makes Windows refuse connections
    request_queue_size = 128
    daemon_threads = True


class Handler(http.server.SimpleHTTPRequestHandler):
    private = None
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

    def send_head(self):
        self._file = resolve(self.path, self.private)
        if not self._file:
            self.send_error(404)
            return None
        return super().send_head()

    def translate_path(self, path):
        return getattr(self, '_file', None) or os.path.join(REPO, '.missing')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('X-Robots-Tag', 'noindex')
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser(description='Serve Foyer on 127.0.0.1.')
    ap.add_argument('port', nargs='?', type=int, default=8770)
    ap.add_argument('--private', default=os.environ.get('FOYER_PRIVATE'), help='content pack folder served at /private/')
    a = ap.parse_args()
    if a.private:
        a.private = os.path.realpath(a.private)
        if not os.path.isdir(a.private):
            sys.exit(f'--private: not a folder: {a.private}')
        if inside(a.private, REPO):
            sys.exit('--private must be outside the repository')
    Handler.private = a.private
    srv = Server(('127.0.0.1', a.port), Handler)
    print(f'Foyer on http://127.0.0.1:{srv.server_address[1]}/  (preview: /preview.html)'
          + (f'  private pack: {a.private}' if a.private else '  no private pack'), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
