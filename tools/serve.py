#!/usr/bin/env python3
"""
Local development server.

  python tools/serve.py            # http://localhost:8000/src/  (ES modules, edit and reload)
                                   # http://localhost:8000/       (the built single-file app)
  python tools/serve.py 9000       # another port

Why not `python -m http.server`: in development the browser loads ~50 module files at once,
and the standard server's small connection backlog makes some of them fail on Windows
(net::ERR_CONNECTION_REFUSED). This server accepts more pending connections and sends
no-cache headers so a reload always picks up edited files.

Run `python tools/build.py` once first: src/js/i18n/messages.generated.js is created by it.

Copyright (c) 2026 Sam Lin <samlin0925@gmail.com> - MIT License
"""
import functools, http.server, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    if not (ROOT / 'src/js/i18n/messages.generated.js').exists():
        print('Note: run `python tools/build.py` first, or the dev page cannot load its dictionaries.')
    with Server(('127.0.0.1', port), functools.partial(Handler, directory=str(ROOT))) as httpd:
        print(f'Dev page:   http://localhost:{port}/src/')
        print(f'Built app:  http://localhost:{port}/')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
