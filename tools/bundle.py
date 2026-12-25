"""Bundle all game resources in a deterministic, offline HTML document."""

import base64
import re
import sys
from pathlib import Path

GAME = Path(__file__).resolve().parents[1] / "game"
LIMIT = 17 * 1024 * 1024
TYPES = {".mp3": "audio/mpeg", ".webp": "image/webp", ".woff2": "font/woff2"}


def data(name):
    path = GAME / name
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{TYPES[path.suffix]};base64,{encoded}"


def script(match):
    content = (GAME / match[1]).read_text(encoding="utf-8")
    return "<script>\n" + content.replace("</script", r"<\/script") + "\n</script>"


def build():
    page = (GAME / "index.html").read_text(encoding="utf-8")
    css = (GAME / "style.css").read_text(encoding="utf-8")
    css = re.sub(
        r"""url\(['"]?([-\w./]+)['"]?\)""", lambda m: f"url({data(m[1])})", css
    )
    page = re.sub(
        r'<link rel="stylesheet" href="style.css"\s*/?>',
        lambda _: f"<style>{css}</style>",
        page,
    )
    page = re.sub(
        r'src="(textures/[\w-]+\.webp)"', lambda m: f'src="{data(m[1])}"', page
    )
    page = re.sub(r'src="((?:radio|reactions)/[0-9]+\.mp3)"', lambda m: f'src="{data(m[1])}"', page)
    page = re.sub(r'<script src="([^"]+)"></script>', script, page)
    for name in ("OFL.txt", "CDLA.txt", "vendor/THREE-LICENSE.txt"):
        license_text = (GAME / name).read_text(encoding="utf-8")
        page = page.replace("</body>", f"<!--\n{license_text}\n-->\n</body>")
    if '<link rel="stylesheet"' in page or re.search(
        r'<(?:script|img)\b[^>]*\bsrc="(?!data:)', page
    ):
        raise ValueError("Unbundled resource in release HTML")
    if re.search(r"url\((?!data:)", css) or "<style>" not in page:
        raise ValueError("Unbundled CSS resource")
    payload = page.encode("utf-8")
    if len(payload) > LIMIT:
        raise ValueError(f"Offline build exceeds {LIMIT} byte budget")
    return payload


if __name__ == "__main__":
    destination = Path(sys.argv[1])
    artifact = build()
    if sys.argv[2:] == ["--benchmark"]:
        fixture = Path(__file__).with_name("drive-benchmark.js").read_bytes()
        routes = Path(__file__).with_name("drive-routes.json").read_bytes()
        fixture = fixture.replace(b"/* routes */ []", routes)
        artifact = artifact.replace(b"</body>", b"<script>" + fixture + b"</script></body>")
    destination.write_bytes(artifact)
    print(f"{destination.name}  {len(artifact):,} bytes")
