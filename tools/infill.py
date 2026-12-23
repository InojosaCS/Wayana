"""Recover missing building shells in central Puerto Ordaz from a single open tile.

Input is the gzipped Microsoft GeoJSON Lines export for quadkey 032320310.
Existing OSM outlines take precedence. All distances and areas are metric.
"""

import gzip
import json
import sys
from pathlib import Path

import shapely as sh

STUDY = (-3050, -2590, 4200, 2450)
CORE = sh.box(*STUDY)


def points(p):
    return list(zip(p[::2], p[1::2]))


def exclusion(data):
    shapes = [
        sh.Polygon(points(p)).buffer(1.8)
        for _, _, p in data["blocks"]
        if -3500 < p[0] < 4650 and -3040 < p[1] < 2900
    ]
    shapes += [
        sh.LineString(points(p)).buffer(w / 2 + 1.1, quad_segs=2)
        for _, w, _, p in data["roads"]
    ]
    shapes += [sh.Polygon(points(p)).buffer(0) for k, p in data["areas"] if k <= 3]
    shapes += [
        sh.Polygon(points(w[0]), [points(p) for p in w[1:]]).buffer(0)
        for w in data["water"]
    ]
    # The explicitly designed campuses, gateways and central monument are
    # intentionally clear of inferred structures.
    shapes += [
        sh.box(*rect)
        for rect in [
            (1860, -625, 2190, 52),
            (2110, 1410, 2420, 1750),
            (3490, -2010, 3880, -1660),
            (715, -1040, 872, -875),
            (-952, 271, -742, 425),
            (-110, -121, 68, 125),
        ]
    ]
    return sh.STRtree(shapes)


def candidates(filename, exclusions):
    with gzip.open(filename) as features:
        for line in features:
            row = json.loads(line)
            if row["geometry"]["type"] != "Polygon":
                continue
            ring = row["geometry"]["coordinates"][0]
            lon, lat = ring[0]
            if not -62.76 < lon < -62.69 or not 8.272 < lat < 8.321:
                continue
            projected = [
                (round((lon + 62.73) * 110163, 1), round((8.296 - lat) * 110595, 1))
                for lon, lat in ring
            ]
            poly = sh.Polygon(projected).simplify(0.75)
            if (
                not poly.is_valid
                or not 33 <= poly.area <= 1550
                or not CORE.contains(poly)
            ):
                continue
            if poly.area / poly.length**2 < 0.023:
                continue
            if len(exclusions.query(poly, predicate="intersects")):
                continue
            yield poly


def main(path):
    text = Path("game/map.js").read_text()
    data = json.loads(text.split("const city=", 1)[1].strip().removesuffix(";"))
    features = sorted(
        candidates(path, exclusion(data)), key=lambda p: (-p.area, p.bounds)
    )
    idx = sh.STRtree(features)
    accepted = set()
    extra = []
    for i, p in enumerate(features):
        if any(j in accepted for j in idx.query(p, predicate="intersects")):
            continue
        accepted.add(i)
        coords = [round(v * 10) for pt in p.exterior.coords[:-1] for v in pt]
        # Store decimetre offsets from the first vertex to keep the offline build small.
        x, z = coords[:2]
        h = 8 if p.area > 480 else 6 if p.area > 260 else 4
        extra.append(
            [h, x, z] + [v - (x if k % 2 == 0 else z) for k, v in enumerate(coords[2:])]
        )
    print(len(extra), "supplementary footprints")
    with Path("game/infill.js").open("w") as output:
        print(
            "// Microsoft Global ML Building Footprints · CDLA-Permissive-2.0 · see MAP-LICENSE.md",
            file=output,
        )
        print("for (const [h,x,z,...offsets] of ", end="", file=output)
        json.dump(extra, output, separators=(",", ":"))
        print(
            ") {\n  const p=[x/10,z/10,...offsets.map((v,k)=>(v+(k%2?z:x))/10),x/10,z/10]\n  city.blocks.push([h,0,p])\n}",
            file=output,
        )


if __name__ == "__main__":
    main(sys.argv[1])
