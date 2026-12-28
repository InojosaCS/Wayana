"""Build the online game and both static guides for GitHub Pages."""

from hashlib import sha256
from html import escape
import gzip
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

from web_map import pack_infill, pack_map
from web_guide import guide

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "game"
WEB = ROOT / "tools/web"
BASE = "https://inojosacs.github.io/wayana/"
PATHS = {"es": ("", "guia/"), "en": ("en/", "en/guide/")}
VERSION = json.loads((ROOT / "package.json").read_text())["version"]

# Match the terrain classifier's actual sampling grid. Preserve aspect ratios
# and atlas patches. The original, full resolution textures stay in game/.
WIDTHS = {
    "terrain": (1200, 44),
    "regional": (640, 39),
    "sky": (1536, 62),
    "canopy": (704, 62),
    "crowns": (630, 64),
    "asphalt": (448, 50),
    "facades": (800, 58),
    "shops": (800, 58),
    "towers": (800, 61),
    "people": (384, 71),
}
COPY = {
    "es": (
        "Wayana | Juego online de Puerto Ordaz, Ciudad Guayana",
        "Juega Wayana gratis en Puerto Ordaz, Ciudad Guayana. Maneja por Alta Vista, corre en la avenida Loefling y gobierna la ciudad desde tu celular o PC.",
        "Guía de Wayana | Puerto Ordaz y Ciudad Guayana en 3D",
        "Explora Ciudad Guayana en Wayana. Encuentra rutas por Villa Latina, Unare y Castillito, aprende a manejar y descubre cómo ganar las elecciones en Puerto Ordaz.",
        "Juego online de Puerto Ordaz, Ciudad Guayana",
        "Guía de juego y recorridos",
        "Cargando el mapa…",
        "Reintentar",
        "Activa JavaScript y WebGL para jugar. Puedes consultar la guía sin JavaScript.",
        "Vista aérea de Chilemex en el juego Wayana, Puerto Ordaz",
    ),
    "en": (
        "Wayana | Puerto Ordaz online game in Ciudad Guayana",
        "Play Wayana free in Puerto Ordaz, Ciudad Guayana. Drive across Alta Vista, race on Avenida Loefling and run the city on your phone or computer.",
        "Wayana guide | Puerto Ordaz and Ciudad Guayana in 3D",
        "Tour Ciudad Guayana in Wayana. Find routes through Villa Latina, Unare and Castillito, learn the driving controls and win the Puerto Ordaz election.",
        "Puerto Ordaz online game in Ciudad Guayana",
        "Game guide and routes",
        "Loading the map…",
        "Retry",
        "Enable JavaScript and WebGL to play. The guide works without JavaScript.",
        "Aerial view of Chilemex in the Puerto Ordaz game Wayana",
    ),
}


def digest(data):
    return sha256(data).hexdigest()[:12]


def webp(path, width, quality):
    with TemporaryDirectory() as tmp:
        output = Path(tmp) / "small.webp"
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-m",
                "5",
                "-q",
                str(quality),
                "-alpha_q",
                "77",
                "-resize",
                str(width),
                "0",
                str(path),
                "-o",
                str(output),
            ],
            check=True,
        )
        raw = path.read_bytes()
        if path.suffix == ".webp" and len(raw) < output.stat().st_size:
            return raw
        return output.read_bytes()


def metadata(lang, is_guide, rel):
    page = PATHS[lang][is_guide]
    canonical = BASE + page
    title, desc = COPY[lang][2 * is_guide : 2 * is_guide + 2]
    image = BASE + "wayana.jpg"
    game = BASE + PATHS[lang][0]
    entity = {
        "@context": "https://schema.org",
        "@type": "WebPage" if is_guide else "VideoGame",
        "@id": canonical + ("#guide" if is_guide else "#wayana"),
        "name": title if is_guide else "Wayana",
        "url": canonical,
        "description": desc,
        "image": image,
        "inLanguage": lang,
    }
    if is_guide:
        entity["about"] = {
            "@id": game + "#wayana",
            "@type": "VideoGame",
            "name": "Wayana",
        }
    else:
        entity.update(
            {
                "isAccessibleForFree": True,
                "gamePlatform": "Web browser",
                "applicationCategory": "GameApplication",
                "operatingSystem": "Web",
                "playMode": "https://schema.org/SinglePlayer",
                "softwareVersion": VERSION,
                "genre": ["Simulación", "Conducción"]
                if lang == "es"
                else ["Simulation", "Driving"],
                "contentLocation": {
                    "@type": "Place",
                    "name": "Puerto Ordaz, Ciudad Guayana, Bolívar, Venezuela",
                },
                "offers": {
                    "@type": "Offer",
                    "price": "0",
                    "priceCurrency": "USD",
                    "url": canonical,
                },
                "screenshot": image,
            }
        )
    locale = "es_VE" if lang == "es" else "en_US"
    alt = "en_US" if lang == "es" else "es_VE"
    return f"""
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#14293e">
<link rel="canonical" href="{canonical}">
<link rel="alternate" hreflang="es" href="{BASE}{PATHS["es"][is_guide]}">
<link rel="alternate" hreflang="en" href="{BASE}{PATHS["en"][is_guide]}">
<link rel="alternate" hreflang="x-default" href="{BASE}{PATHS["es"][is_guide]}">
<link rel="icon" type="image/svg+xml" href="{rel}icon.svg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wayana">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="{locale}">
<meta property="og:locale:alternate" content="{alt}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1909">
<meta property="og:image:height" content="1073">
<meta property="og:image:alt" content="{COPY[lang][9]}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{escape(title)}">
<meta name="twitter:description" content="{escape(desc)}">
<meta name="twitter:image" content="{image}">
<meta name="twitter:image:alt" content="{COPY[lang][9]}">
<script type="application/ld+json">{json.dumps(entity, ensure_ascii=False)}</script>
"""


def build(output):
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()) and output != ROOT / "dist":
        raise ValueError("Build into an empty staging directory")
    static = []

    def write(path, data):
        dest = output / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data.encode() if isinstance(data, str) else data)

    def asset(name, data):
        if isinstance(data, str):
            data = data.encode()
        path = Path(name)
        filename = f"assets/{path.stem}-{digest(data)}{path.suffix}"
        write(filename, data)
        if path.suffix != ".mp3":
            static.append(filename)
        return filename

    source = (GAME / "index.html").read_text()
    styles = (GAME / "style.css").read_text()
    for name in re.findall(r"url\((.*?)\)", styles):
        raw = GAME / name
        data = (
            webp(raw, *WIDTHS[raw.stem])
            if raw.suffix == ".webp"
            else (WEB / "nunito-latin.woff2").read_bytes()
            if name == "nunito.woff2"
            else raw.read_bytes()
        )
        styles = styles.replace(
            "url(" + name + ")", "url(" + Path(asset(name, data)).name + ")"
        )
    css = asset("style.css", styles)
    # Keep classic-script evaluation order. Each section is below 2 MB
    # uncompressed and changes to controls don't invalidate the geometry.
    names = re.findall(r'<script src="([^"]+)"></script>', source)
    groups = []
    breaks = {
        "vendor/three.min.js": "three",
        "map.js": "map",
        "infill.js": "buildings",
        "campaign.js": "world",
        "materials.js": "architecture",
        "aerial.js": "game",
    }
    for name in names:
        if name in breaks:
            groups.append((breaks[name], []))
        text = (GAME / name).read_text()
        if name == "map.js":
            text = pack_map(text)
        elif name == "infill.js":
            text = pack_infill(text)
        groups[-1][1].append(text)
    chunks = []
    for name, parts in groups:
        source_text = "\n;\n".join(parts)
        # Keep the map decoder and packing boundary byte-testable.
        if name in {"architecture", "world", "game"}:
            source_text = subprocess.check_output(
                ["node", str(ROOT / "tools/web_minify.cjs")], input=source_text, text=True
            )
        chunks.append(asset(name + ".js", source_text))
    body = re.sub(
        r'<script src="[^"]+"></script>',
        "",
        source.split("<body>")[1].split("</body>")[0],
    )
    media = {}
    for name in re.findall(r'src="([^"]+)"', body):
        path = GAME / name
        raw = (
            webp(path, *WIDTHS.get(path.stem, (600, 58)))
            if path.suffix == ".webp"
            else path.read_bytes()
        )
        media[name] = asset(name, raw)
    body = body.replace('class="radioTrack"', 'class="radioTrack" data-opt-in')
    body = body.replace('preload="auto"', 'preload="none"')
    for name, path in media.items():
        body = body.replace('src="' + name + '"', 'src="@ROOT@' + path + '"')
    body = re.sub(r'<div id="startup">.*?</div>', "", body, count=1, flags=re.S)
    body = body.replace('id="world"', 'id="world" aria-label="Wayana · Puerto Ordaz, Ciudad Guayana"')
    body = body.replace(
        '    </div>\n    <a id="credit"', '    @TOUR@</div>\n    <a id="credit"'
    )
    assert "@TOUR@" in body
    write(".nojekyll", "")
    write("README.md", (WEB / "README.md").read_text())
    write("icon.svg", (WEB / "icon.svg").read_bytes())
    static.append("icon.svg")
    # One game screenshot for social previews. It is never fetched by the game.
    preview = ROOT / "docs/images/chilemex.jpg"
    write("wayana.jpg", preview.read_bytes())
    splash = asset("chilemex.webp", webp(preview, 560, 37))
    write(
        "licenses.txt",
        "\n\n".join(
            re.sub(r"(?m)[ \t]+$", "", (GAME / f).read_text())
            for f in [
                "OFL.txt",
                "CDLA.txt",
                "vendor/THREE-LICENSE.txt",
                "radio/LICENSE.txt",
            ]
        )
        + "\n\nhttps://github.com/InojosaCS/wayana/blob/main/MAP-LICENSE.md\n",
    )
    for photo in ["chilemex", "carrera-guri", "cachamay", "campo-b"]:
        write(
            f"images/{photo}.webp",
            webp(
                ROOT / f"docs/images/{photo}.jpg",
                960 if photo == "chilemex" else 600,
                64,
            ),
        )
    for stop in ["villa-latina", "suprema", "upata-guasipati"]:
        write(f"images/{stop}.webp", (WEB / f"{stop}.webp").read_bytes())
    for lang, (game, route) in PATHS.items():
        rel = "../" if game else "./"
        other = "en/" if lang == "es" else ""
        label = "English" if lang == "es" else "Español"
        _, description, _, _, heading, link, loading, retry, nojs, _ = COPY[lang]
        about = "Acerca del juego" if lang == "es" else "About the game"
        tour = f'<div id="gameInfo"><details><summary>{about}</summary></details><a id="tourLink" href="{rel}{route}" data-root="{rel}" target="_blank" rel="noopener">{link} ↗</a></div>'
        head = metadata(lang, False, rel)
        start = (WEB / "start.css").read_text().replace("CITYSCAPE", rel + splash)
        boot = (WEB / "boot.js").read_text()
        boot += "\n;" + (WEB / "players.js").read_text()
        scripts = "".join(
            f'<script defer src="{rel}{file}"></script>\n' for file in chunks
        )
        html = f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{head}
<link rel="stylesheet" href="{rel}{css}">
<style>{start}</style>
{scripts}
</head>
<body>
<main id="startup" data-web>
<h1><b>Wayana</b> {heading}</h1>
<p>{description}</p>
<progress value="0" max="{len(chunks) + body.count("<img ")}" aria-label="{loading}"></progress>
<span role="status">{loading}</span>
<div><a href="{rel}{route}">{link}</a> · <a hreflang="{"en" if lang == "es" else "es"}" href="{rel}{other}">{label}</a></div>
<noscript>{nojs}</noscript>
<button type="button" onclick="location.reload()">{retry}</button>
</main>
<script>{boot}</script>
{body.replace("@TOUR@", tour).replace("@ROOT@", rel)}
</body>
</html>"""
        write(game + "index.html", re.sub(r"(?m)^[ \t]+$", "", html).rstrip() + "\n")
        base = "../" * route.count("/")
        write(route + "index.html", guide(lang, metadata(lang, True, base), base))
    sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for pair in PATHS.values():
        sitemap += [f"<url><loc>{BASE}{p}</loc></url>" for p in pair]
    write("sitemap.xml", "\n".join(sitemap + ["</urlset>"]))
    # Existing installations need a final update to retire the old worker.
    # New visitors use HTTP caching and never register a service worker.
    write("sw.js", (WEB / "sw.js").read_bytes())
    total = 0
    for name in ["index.html", "sw.js", *static]:
        raw = (output / name).read_bytes()
        size = (
            len(gzip.compress(raw, compresslevel=6))
            if name.endswith((".js", ".html", ".css", ".svg"))
            else len(raw)
        )
        print(f"{size:>9,}  {name}")
        total += size
    print(f"{total:,} bytes at gzip level 6, excluding on-demand sound")
    if (
        total > 2_700_000
        or max((output / p).stat().st_size for p in chunks) >= 2_000_000
    ):
        raise ValueError("Web transfer budget exceeded")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist")
