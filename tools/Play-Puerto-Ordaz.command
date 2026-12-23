#!/usr/bin/env python3
"""Double-click on macOS to restore the local preview and its browser save."""

import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ADDRESS = ("127.0.0.1", 7325)
HOST = "%s:%d" % ADDRESS
URL = f"http://{HOST}/"


def game_file():
    for path in [HERE / "Puerto-Ordaz-3D.html", HERE.parent / "Puerto-Ordaz.html"]:
        if path.is_file():
            return path
    sys.exit("Keep Puerto-Ordaz-3D.html next to this launcher or run npm run build.")


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != HOST:
            return self.send_error(400)
        if self.path == "/":
            body = game_file().read_bytes()
            mime = "text/html"
        elif (
            self.path == "/preview-worker.js" and (HERE / "preview-worker.js").is_file()
        ):
            body = (HERE / "preview-worker.js").read_bytes()
            mime = "text/javascript"
        else:
            return self.send_error(404)
        self.send_response(200)
        if self.path == "/":
            self.send_header("X-Puerto-Ordaz", "packed")
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    path = game_file()
    show = "--no-browser" not in sys.argv
    try:
        server = ThreadingHTTPServer(ADDRESS, Preview)
    except OSError:
        if show:
            webbrowser.open(path.as_uri())
        sys.exit("Port 7325 is busy. The offline copy is at " + str(path))
    with server:
        print(f"Puerto Ordaz · {URL}  (Ctrl+C to stop)", flush=True)
        if show:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
