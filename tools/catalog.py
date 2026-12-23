"""Audit and index the two independent sources of the offline location notebook."""

import csv
import hashlib
import json
import shutil
import sys
from collections import defaultdict
from pathlib import Path


def load(path):
    with Path(path).open(encoding="utf-8") as file:
        return list(csv.DictReader(file))


def build(root):
    locations = json.loads(
        Path("game/guide.js")
        .read_text()
        .split("const highlights = ")[1]
        .strip()
        .strip(";")
    )
    rows = load(root / "coverage.csv")
    photos = load("docs/references.csv")
    scenes = {r["scene"]: r["true_colour"] for r in load("docs/scenes.csv")}
    places = {
        name: dict(
            group=group,
            lat=round(8.296 - z / 110595, 6),
            lon=round(-62.73 + x / 110163, 6),
            photos=[],
            images=[],
        )
        for name, x, z, _, group in locations
    }
    ids = set()
    for p in photos:
        data = (root / "photos" / (p["page"] + ".jpg")).read_bytes()
        assert (
            p["license"] == "CC0"
            and p["page"] not in ids
            and data.startswith(b"\xff\xd8")
        )
        assert hashlib.sha256(data).hexdigest() == p["sha256"]
        ids.add(p["page"])
        places[p["place"]]["photos"].append([p["page"], p["title"], p["source"]])
    dates = defaultdict(set)
    for r in rows:
        name = r["place"]
        date = r["scene"].split("_")[2]
        data = (root / "tiles" / r["file"]).read_bytes()
        assert (
            data[8:12] == b"WEBP"
            and len(data) == int.from_bytes(data[4:8], "little") + 8
        )
        dates[name].add(date)
        places[name]["images"].append([r["file"], date, scenes[r["scene"]]])
    assert len(places) == 100 and all(
        len(dates[name]) == len(p["images"]) == 25 for name, p in places.items()
    )
    shutil.copyfile("docs/references.csv", root / "photos.csv")
    shutil.copyfile("docs/scenes.csv", root / "scenes.csv")
    page = Path("tools/catalog.html").read_text()
    (root / "index.html").write_text(
        page.replace(
            "/* notebook */",
            json.dumps(places, ensure_ascii=False).replace("</", r"<\/"),
        )
    )
    print(
        len(ids),
        "CC0 photo files across",
        sum(bool(p["photos"]) for p in places.values()),
        "locations and",
        len(rows),
        "dated scenes verified.",
    )


if __name__ == "__main__":
    build(Path(sys.argv[1]))
