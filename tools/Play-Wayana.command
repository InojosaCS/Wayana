#!/usr/bin/env python3
"""Preview the current web release on macOS after npm run build."""

import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "dist"
ADDRESS = ("127.0.0.1", 7325)
HOST = "%s:%d" % ADDRESS
URL = f"http://{HOST}/"


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def send_head(self):
        if self.headers.get("Host") != HOST:
            return self.send_error(400)
        return super().send_head()

    def list_directory(self, path):
        return self.send_error(404)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    if not (SITE / "index.html").is_file():
        sys.exit("Run npm run build in Wayana-source to preview the web release.")
    try:
        server = ThreadingHTTPServer(ADDRESS, Preview)
    except OSError as error:
        sys.exit(f"Cannot start the preview at {URL} ({error})")
    with server:
        print(f"Wayana · {URL}  (Ctrl+C to stop)", flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
