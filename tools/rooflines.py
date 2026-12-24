"""Supplement missing roofs from Google Research Open Buildings V3, S2 cell 8dd.

From the repository root, after generating the vector layers, run
python3 tools/rooflines.py ../8dd_buildings.csv.gz game/rooflines.js
Requires Python 3.10, NumPy, Shapely 2.1 and Node 18+. See MAP-LICENSE.md.
"""

import argparse
import gzip
import json
import math
import subprocess
from pathlib import Path

import numpy as np
import shapely as sh

from outskirts import ALPHABET, exclusions, points

BOUNDS = sh.box(-10800, -4500, 4200, 6500)
THRESHOLD = 0.75


def masks():
    """Apply the same closures as the game, including all prior footprint layers."""
    assets = [
        "map", "infill", "district-data", "district", "outskirts",
        "streetscape-data", "guide", "grounds-data",
    ]
    code = "\n".join(Path(f"game/{name}.js").read_text() for name in assets)
    code += """
process.stdout.write(JSON.stringify({
  blocks: city.blocks.map(row => row[2]), fields: ballFields, rails: railWays,
  yards: yardFrontages, sites: highlights,
  parcels: Object.values(grounds).map(site => site.outline)
}))
"""
    data = json.loads(subprocess.check_output(["node"], input=code, text=True))
    occupied = [sh.Polygon(points(r)) for r in data["blocks"]]
    occupied.extend(sh.Polygon(points(p)) for p in data["parcels"] if p)
    occupied.extend(sh.Polygon(points(p)) for *_, p in data["fields"])
    occupied.extend(sh.LineString(points(p)).buffer(4) for p in data["rails"])
    occupied.extend(sh.LineString([(x, z), (u, v)]).buffer(2) for x, z, u, v, _ in data["yards"])
    occupied.extend(sh.Point(x, z).buffer(76) for _, x, z, *_ in data["sites"])
    # Protect the detailed central survey and the Villa Bahía access.
    occupied.extend([sh.box(-1670, -1100, 1360, 1180), sh.box(-7050, 5740, -6960, 5850)])
    return exclusions(), sh.STRtree(occupied)


def detections(source):
    """Keep candidate CSV rows before parsing expensive WKT geometry."""
    with gzip.open(source, "rt") as stream:
        next(stream)
        for row in stream:
            lat, lon, area, score, payload = row.split(",", 4)
            if not 8.237 < float(lat) < 8.337 or not -62.829 < float(lon) < -62.691:
                continue
            if not 28 <= float(area) <= 4000 or float(score) < THRESHOLD:
                continue
            yield float(score), payload.split('"')[1]


def corners(x, z, width, depth, angle):
    s, c = math.sin(angle), math.cos(angle)
    return sh.Polygon([
        (x + (i * width * c - j * depth * s) / 2, z + (i * width * s + j * depth * c) / 2)
        for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ])


def fits(poly, fixed, occupied):
    return (
        BOUNDS.contains(poly)
        and not len(occupied.query(poly, predicate="dwithin", distance=0.38))
        and not len(fixed.query(poly, predicate="intersects"))
    )


def candidates(source, fixed, occupied):
    sh.prepare(BOUNDS)
    for score, wkt in detections(source):
        shape = sh.from_wkt(wkt)
        if shape.geom_type != "Polygon" or shape.interiors:
            continue
        poly = sh.Polygon([((u + 62.73) * 110163, (8.296 - v) * 110595)
                           for u, v in shape.exterior.coords])
        if not poly.is_valid or poly.area < 25 or not fits(poly.centroid, fixed, occupied):
            continue
        # GEOS may raise an invalid-value flag when testing an isolated
        # collinear edge. Retain only a finite, non-degenerate envelope.
        with np.errstate(invalid="ignore"):
            envelope = poly.minimum_rotated_rectangle
        if envelope.geom_type != "Polygon" or not math.isfinite(envelope.area) or envelope.area < 25:
            continue
        if poly.area < envelope.area * 0.65:
            continue
        (x0, z0), (x1, z1), (x2, z2) = list(envelope.exterior.coords)[:3]
        x, z = round(x0 + x2) / 2, round(z0 + z2) / 2
        angle = round(math.atan2(z1 - z0, x1 - x0) * 64 / math.pi) % 64
        width = min(63, int(math.hypot(x1 - x0, z1 - z0)))
        depth = min(63, int(math.hypot(x2 - x1, z2 - z1)))
        # Test the final quantized rectangle. A one-metre inset can absorb
        # a small geolocation error along closely spaced party walls.
        # Keep the regular footprint set ahead of smaller annexes and
        # irregular shapes even where their confidence score is higher.
        extra = poly.area < 38 or poly.area < envelope.area * 0.77
        if extra and score < 0.82:
            continue
        for inset in (0, 1, 2, 3):
            w, d = width - inset, depth - inset
            if min(w, d) < 4 or w * d < max(24, 0.56 * poly.area):
                break
            box = corners(x, z, w, d, angle * math.pi / 64)
            addon = extra or inset == 3 or w * d < max(31, 0.58 * poly.area)
            if addon and (score < 0.82 or box.intersection(poly).area < 0.84 * box.area):
                continue
            if fits(box, fixed, occupied):
                yield score - int(addon), box, (x, z, w, d, angle)
                break


def encode(x, z, w, d, angle):
    """Two 15-bit half-metre centre coordinates, then three 6-bit symbols."""
    centre = (int(x * 2) + 21600) * 32768 + int(z * 2) + 9000
    chars = [ALPHABET[(centre >> shift) & 63] for shift in (24, 18, 12, 6, 0)]
    return "".join(chars + [ALPHABET[w], ALPHABET[d], ALPHABET[angle]])


DECODER = """// Google Research Open Buildings V3, 2023 · ODbL 1.0 · see MAP-LICENSE.md
// Generated by tools/rooflines.py. Eight symbols per oriented footprint.
{
  const data = "DATA"
  const table = new Uint8Array(128)
  for (const [i, c] of [..."ALPHABET"].entries()) table[c.charCodeAt(0)] = i
  let offset = 0
  const read = () => table[data.charCodeAt(offset++)]
  while (offset < data.length) {
    let centre = 0
    for (let k = 0; k < 5; k++) centre = (centre << 6) | read()
    const x = ((centre >> 15) - 21600) * 0.5
    const z = ((centre & 32767) - 9000) * 0.5
    const w = read(), d = read(), angle = read() * (Math.PI / 64)
    const c = Math.cos(angle) * 0.5, s = Math.sin(angle) * 0.5
    const u = w * c, v = w * s, a = -d * s, b = d * c
    const p = [
      x - u - a, z - v - b, x + u - a, z + v - b,
      x + u + a, z + v + b, x - u + a, z - v + b,
      x - u - a, z - v - b,
    ]
    const area = w * d
    city.blocks.push([area < 260 ? 4 : area < 540 ? 6 : 8, area > 1450 ? 1 : 0, p])
  }
}
"""


def generate(source, destination):
    detections = sorted(candidates(source, *masks()), key=lambda item: -item[0])
    index = sh.STRtree([p for _, p, _ in detections])
    keep = set()
    pieces = []
    for i, (_, poly, params) in enumerate(detections):
        if any(j in keep for j in index.query(poly, predicate="dwithin", distance=0.38)):
            continue
        keep.add(i)
        pieces.append(encode(*params))
    text = DECODER.replace("ALPHABET", ALPHABET).replace("DATA", "".join(pieces))
    if len(text.encode()) > 125000:
        raise ValueError("Additional roof layer exceeds 125,000 bytes")
    destination.write_text(text)
    print(len(pieces), "supplementary footprints,", destination.stat().st_size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    generate(args.source, args.destination)
