"""Serve a fixed-camera review on an isolated loopback origin.

Usage: python3 tools/loyola-review.py [--all | --city | --districts | --residential | --facades | --education | --extra | --arrivals] [path/to/previous-release.html]
"""

import argparse
import json
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import mkdtemp

from bundle import build

HOST = "127.0.0.1"
PORT = 7341
BASE = f"http://{HOST}:{PORT}"
SCRIPT = Path(__file__).with_name("loyola-benchmark.js")
BAR = """
<style>
body>*:not(#world):not(#rig){display:none!important}
#world{display:block!important;visibility:visible!important;object-fit:contain}
#rig{position:absolute;top:0;z-index:10000;color:black;background:white;padding:15px}
#rig button{color:black;margin:10px}
</style>
<div id="rig">
<button id="snap11">Compare views</button>
<button id="bench11">Measure drive</button>
<output id="status11"></output>
</div>
"""


def camera_set(name):
    """Resolve a named review into unique capture IDs, preserving the scoring poses."""
    def load(group):
        return json.loads(SCRIPT.with_name(f"{group}-views.json").read_text(encoding="utf-8"))

    if name == "arrivals":
        return [[key, 800, 450] for key, *_ in load("city")]
    if name != "all":
        return load(name or "loyola")
    # The published review uses the higher windmill view, four school
    # angles instead of one arrival, and omits the plate detail.
    views = [v for v in load("city") if v[0] not in ("61", "111")]
    views.extend(load("district"))
    views.extend(v for v in load("extra") if v[0] != "208")
    views.extend(load("loyola"))
    if len({v[0] for v in views}) != len(views):
        raise ValueError("Two camera poses would overwrite the same capture")
    return views


def instrument(page, group=None):
    """Expose test hooks on this copy of the bundle only."""
    setup = f"const reviewShots = {json.dumps(camera_set(group))}, schoolDrive = {json.dumps(group is None)}"
    hooks = {
        "requestAnimationFrame(frame)": "void 0",
        "if (scene3d?.aerial) {\n  showMap(true)": "if (scene3d?.aerial) {\n  full=false",
        "  return {\n    draw,": (
            "  return {\n    cam,renderer,scene,stream,\n    draw,"
        ),
        "cam.aspect = innerWidth / innerHeight\n    cam.near": (
            "cam.aspect = renderer.domElement.width / renderer.domElement.height\n    cam.near"
        ),
        "</body>": BAR + "<script>" + setup + "\n" + SCRIPT.read_text() + "</script></body>",
    }
    for old, new in hooks.items():
        if old not in page:
            raise ValueError(f"Unsupported bundle. Missing {old!r}")
        page = page.replace(old, new)
    return page.encode()


class Review(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != f"{HOST}:{PORT}" or self.path not in self.server.pages:
            return self.send_error(404)
        raw = self.server.pages[self.path]
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):
        match = re.fullmatch(r"/(before|after)-(capilla|patio|campus|entrada|[0-9]{1,3})\.jpg", self.path)
        if not match or self.headers.get("Host") != f"{HOST}:{PORT}" or self.headers.get("Origin") != BASE:
            return self.send_error(403)
        size = self.headers.get("Content-Length", "")
        if not size.isdecimal() or not 0 < int(size) < 2_000_000:
            return self.send_error(400)
        data = self.rfile.read(int(size))
        if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
            return self.send_error(400)
        (self.server.output / self.path[1:]).write_bytes(data)
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    cameras = parser.add_mutually_exclusive_group()
    for name, flag, description in (
        ("all", "--all", "Capture all 155 views used in the comparison"),
        ("city", "--city", "Review 100 sites and drive through Alta Vista"),
        ("arrivals", "--arrivals", "Render all 100 playable third-person walking arrivals"),
        ("district", "--districts", "Review 40 fixed views across seven sectors"),
        ("education", "--education", "Review campuses and the Loefling residential towers"),
        ("facade", "--facades", "Compare Puerto Ordaz housing, towers and industrial frontages"),
        ("residential", "--residential", "Review six residential street views south of Alta Vista"),
        ("extra", "--extra", "Inspect the club, the Christmas park and a plate close-up"),
    ):
        cameras.add_argument(flag, action="store_const", dest="views",
                             const=name, help=description)
    parser.add_argument("previous", type=Path, nargs="?")
    args = parser.parse_args()
    with ThreadingHTTPServer((HOST, PORT), Review) as server:
        server.pages = {"/after": instrument(build().decode(), args.views)}
        if args.previous:
            server.pages["/before"] = instrument(args.previous.read_text(), args.views)
        server.output = Path(mkdtemp(prefix="pzo-review-"))
        print("Captures", server.output, flush=True)
        for path in server.pages:
            print(BASE + path, flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
