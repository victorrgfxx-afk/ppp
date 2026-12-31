#!/usr/bin/env python3
"""Poiana Campina - serverul local al jocului (Mac, Linux; merge si pe Windows).

    python3 tools/server.py [port] [--no-browser] [--export]        (portul implicit: 8765)

Raspunde doar acestui calculator (127.0.0.1) si nu lasa browserul sa tina fisiere vechi: ce modifici in src se vede la
reincarcarea paginii. (`python3 -m http.server` merge si el, dar browserul poate tine in cache modulele vechi, iar pe
Windows registrul poate da fisierelor .js un tip pe care browserul il refuza.)
--export deschide pagina care scoate harta pentru Blender si Unreal (V137).
"""
import functools
import http.server
import os
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    # (a module script served as text/plain is refused by the browser: the types are fixed here)
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
        '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_request(self, code='-', size='-'):
        if str(getattr(code, 'value', code)) == '404' and self.path != '/favicon.ico':
            print('  404 ', self.path)

    def log_error(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != 'nt'      # (on Windows it would let two servers share one port)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    first = int(args[0]) if args else 8765
    server = None
    for port in range(first, first + 10):
        try:
            server = Server(('127.0.0.1', port), functools.partial(Handler, directory=ROOT))
            break
        except OSError:
            continue
    if server is None:
        sys.exit(f'Nu gasesc un port liber de la {first} in sus.')
    url = f'http://127.0.0.1:{port}/' + ('?export' if '--export' in sys.argv else '')      # (V137: the export for Blender and Unreal)
    print(f'\n  Poiana Campina ruleaza local la:  {url}')
    print('  Prima incarcare construieste toata harta si dureaza: asteapta ecranul de start.')
    print('  Lasa fereastra aceasta deschisa cat te joci (Ctrl+C o opreste).\n', flush=True)
    if '--no-browser' not in sys.argv:
        threading.Timer(0.4, webbrowser.open, (url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
