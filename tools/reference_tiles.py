"""Export 25 date-distinct, north-up neighbourhoods for each mapped destination."""

import argparse
import concurrent.futures
import csv
import json
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np


def raster(path):
    # Local Sentinel source rasters share the grid defined in tools/scenes.py.
    with tempfile.TemporaryDirectory() as tmp:
        ppm = Path(tmp) / "source.ppm"
        subprocess.run(
            ["gdal_translate", "-q", "-of", "PNM", str(path), str(ppm)], check=True
        )
        data = ppm.read_bytes()
    header, dimensions, scale, raw = data.split(b"\n", 3)
    assert (header, dimensions, scale) == (b"P6", b"2400 2000", b"255")
    return np.frombuffer(raw, dtype="uint8").reshape(2000, 2400, 3)


def tile(row):
    file, x, y, output = row
    if not output.exists():
        subprocess.run(
            [
                "gdal_translate",
                "-q",
                "-srcwin",
                str(x),
                str(y),
                "128",
                "128",
                "-of",
                "WEBP",
                "-co",
                "QUALITY=87",
                str(file),
                str(output),
            ],
            check=True,
            env={**os.environ, "GDAL_PAM_ENABLED": "NO"},
        )


def export(source, dest):
    points = json.loads(
        Path("game/guide.js")
        .read_text()
        .split("const highlights = ")[1]
        .strip()
        .strip(";")
    )
    dest.mkdir(exist_ok=True, parents=True)
    candidates = [[] for _ in points]
    for path in sorted(source.glob("S2*.tif")):
        img = raster(path)
        for i, (_, x, z, *_) in enumerate(points):
            u, v = round(1300 + x / 10), round(1100 + z / 10)
            crop = img[v - 64 : v + 64, u - 64 : u + 64]
            # Penalise white clouds, especially near the destination. A
            # brightness proxy cannot completely exclude haze and thin cloud.
            if crop.shape != (128, 128, 3) or (crop.max(axis=2) == 0).mean() > 0.005:
                continue
            white = crop.min(axis=2) > 224
            score = white.mean() + 3 * white[42:86, 42:86].mean()
            candidates[i].append((score, path, u - 64, v - 64))
    jobs = []
    with (dest.parent / "coverage.csv").open("w") as file:
        report = csv.writer(file)
        report.writerow(["place", "scene", "white_score", "file"])
        for i, rows in enumerate(candidates):
            top = sorted(rows)[:25]
            assert len({p.stem.split("_")[2] for _, p, x, y in top}) == 25, points[i]
            for score, p, x, y in top:
                target = dest / f"{i + 1:03}-{p.stem.split('_')[2]}.webp"
                jobs.append((p, x, y, target))
                report.writerow([points[i][0], p.stem, f"{score:.5f}", target.name])
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(tile, jobs))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("dest", type=Path)
    args = parser.parse_args()
    export(args.source, args.dest)
