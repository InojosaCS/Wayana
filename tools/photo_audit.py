"""Check provenance and measure colour and contrast in unmodified reference photos."""

import csv
import hashlib
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image


def scan(root, manifest):
    by_place = defaultdict(list)
    seen = set()
    with manifest.open() as stream:
        for item in csv.DictReader(stream):
            path = root / (item["page"] + ".jpg")
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            if digest != item["sha256"] or digest in seen or item["license"] != "CC0":
                raise ValueError(path)
            seen.add(digest)
            with Image.open(path) as image:
                pixels = np.asarray(image, dtype=float)[::3, ::3, :3]
                sphere = abs(image.width / image.height - 2) < .02 or b"GPano:" in image.info.get("xmp", b"")
            red, green, blue = pixels.transpose(2, 0, 1)
            neutral = (pixels.max(axis=2) - pixels.min(axis=2)) < 24
            foliage = (green > red * 1.12) & (green > blue * 1.2)
            sky = (blue > red * 1.32) & (blue > green * 1.05)
            luma = pixels @ [.213, .715, .072]
            by_place[item["place"]].append([
                sphere, neutral.mean() * 100, foliage.mean() * 100, sky.mean() * 100,
                *np.percentile(luma, [10, 50, 90]),
            ])
    print("place,photos,possible_spheres,neutral_pct,green_pct,blue_pct,luma10,luma50,luma90")
    by_place["Collection"] = [row for rows in by_place.values() for row in rows]
    for place, stats in by_place.items():
        rows = np.array(stats)
        print(place, len(rows), int(rows[:, 0].sum()), *np.median(rows[:, 1:], axis=0).round(1), sep=",")


if __name__ == "__main__":
    scan(Path(sys.argv[1]), Path(sys.argv[2]))
