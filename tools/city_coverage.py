"""Fill and audit the playable city outside Alta Vista.

Use the same reference convention as coverage.py. Never rebuild the core or
renumber an existing block. All clipping, validation and queries run offline.
"""
import argparse
import gzip
import json
import math
from pathlib import Path
import subprocess

import numpy as np
import shapely as sh
from shapely.ops import split

from outskirts import ALPHABET, DECODER, encode, points


def project(u, v):
    return round((u + 62.73) * 110163, 1), round((8.296 - v) * 110595, 1)


def polygon(ring):
    return sh.Polygon(points(ring)).buffer(0)


def inventory():
    # Always start with the previous layers. Repeated builds are idempotent.
    assets = ["map", "infill", "district-data", "district", "outskirts", "rooflines",
              "streets", "streetscape-data", "guide", "grounds-data"]
    code = "\n".join(Path("game", name + ".js").read_text() for name in assets)
    code += """
process.stdout.write(JSON.stringify({
  boundary: playPerimeter, roofs: city.blocks.map(b => b[2]),
  fields: ballFields, rails: railWays, yards: yardFrontages, sites: highlights,
  parcels: Object.values(grounds).map(site => site.outline)
}))
"""
    data = json.loads(subprocess.check_output(["node"], input=code, text=True))
    districts = json.loads(Path("docs/alta-vista-boundary.json").read_text())
    core = sh.union_all([sh.Polygon(p) for _, p in districts.values()])
    region = polygon(data["boundary"]).difference(core)
    sh.prepare(region)
    return region, data


def references(region, rows):
    for ring in rows:
        x, z = project(*ring[0])
        if not (-7500 < x < 8500 and -6500 < z < 5200):
            continue
        shape = sh.Polygon([project(*pair) for pair in ring]).buffer(0)
        if shape.area and region.covers(shape.representative_point()):
            yield shape


def microsoft(region, path):
    with gzip.open(path) as stream:
        rows = (obj["geometry"]["coordinates"][0] for obj in map(json.loads, stream)
                if obj["geometry"]["type"] == "Polygon")
        return list(references(region, rows))


def osm(region, path):
    with path.open() as stream:
        rows = (p for key, tags, p in map(json.loads, stream)
                if key and len(p) >= 4 and p[0] == p[-1] and tags.get("building")
                and tags["building"] not in {"roof", "no"})
        return list(references(region, rows))


def protection(data):
    from outskirts import exclusions

    fixed = list(exclusions().geometries)
    fixed.extend(polygon(p) for p in data["parcels"] if p)
    fixed.extend(polygon(p) for *_, p in data["fields"])
    fixed.extend(sh.LineString(points(p)).buffer(4) for p in data["rails"])
    fixed.extend(sh.LineString([(x, z), (u, v)]).buffer(2)
                 for x, z, u, v, _ in data["yards"])
    fixed.extend(sh.Point(x, z).buffer(45) for _, x, z, *_ in data["sites"])
    for name in ("district", "education", "residential", "extra"):
        for _, _, _, *pose in json.loads(Path(f"tools/{name}-views.json").read_text()):
            if len(pose) == 7:
                x, _, z, u, _, v, _ = pose
                fixed.append(sh.LineString([(x, z), (u, v)]).buffer(5))
    # Leave the three newly accessible industrial waypoints clear.
    for anchor in [(-2591, 1226), (-3464, 1553), (-4481, 1898)]:
        fixed.append(sh.Point(anchor).buffer(3))
    return sh.STRtree(fixed)


def overlap(index, poly):
    matches = index.geometries[index.query(poly)]
    return poly.intersection(sh.union_all(matches)).area if len(matches) else 0


def score(index, shapes, label):
    areas = [overlap(index, p) for p in shapes]
    hits = sum(a >= p.area / 2 for a, p in zip(areas, shapes))
    count = hits / len(shapes)
    area = sum(areas) / sum(p.area for p in shapes)
    print(f"{label}: {hits}/{len(shapes)} ({count:.2%}), area {area:.2%}")
    return count, area


def sections(piece, depth=0):
    """Partition long, connected detections along their principal axis.

    Short setbacks between sections prevent a single roof from bridging
    patios. The subdivisions suggest attached housing, not surveyed lots.
    """
    if piece.geom_type != "Polygon" or piece.area < 27 or depth > 7:
        return
    # GEOS evaluates intermediate slopes for parallel road-aligned edges.
    with np.errstate(divide="ignore", invalid="ignore"):
        rect = piece.minimum_rotated_rectangle
    if rect.geom_type != "Polygon" or not rect.is_valid:
        return
    a, b, c, *_ = rect.exterior.coords
    if math.dist(a, b) < math.dist(b, c):
        a, b = b, c
    span = math.dist(a, b)
    x, z = rect.centroid.coords[0]
    industrial = z < -3050 or x < -2140 and z < 2400
    limit = 68 if industrial else 27
    if (not piece.interiors and len(piece.exterior.coords) <= 19
            and span <= limit and piece.area <= (3100 if industrial else 435)):
        yield piece
        return
    u, v = b[0] - a[0], b[1] - a[1]
    axis = sh.LineString([(x - v, z + u), (x + v, z - u)])
    for part in split(piece, axis).geoms:
        if part.area < piece.area - 1:
            yield from sections(part, depth + 1)


def fragments(shape, index, fixed):
    # A detection can span several existing buildings. Clip the open
    # portions instead of replacing an OSM building or obstructing a road.
    cutters = []
    for tree in (index, fixed):
        near = tree.query(shape, predicate="dwithin", distance=1.5)
        cutters.extend(p.buffer(0.9, join_style="mitre") for p in tree.geometries[near])
    free = shape.difference(sh.union_all(cutters)) if cutters else shape
    for piece in sh.get_parts(free):
        if piece.geom_type != "Polygon" or piece.area < 27:
            continue
        simple = piece.simplify(0.65)
        for section in sections(simple):
            poly = sh.set_precision(section.buffer(-0.34, join_style="mitre").simplify(0.6), 0.5)
            if poly.geom_type != "Polygon" or poly.is_empty or poly.interiors:
                continue
            if poly.area < 24 or poly.area < 0.018 * poly.length**2:
                continue
            if len(poly.exterior.coords) > 19 or poly.bounds[1] < -4500:
                continue
            if any(len(tree.query(poly, predicate="dwithin", distance=0.35))
                   for tree in (index, fixed)):
                continue
            yield poly


def generate(region, data, shapes):
    index = sh.STRtree([polygon(p) for p in data["roofs"]])
    fixed = protection(data)
    candidates = []
    for shape in shapes:
        if not 25 <= shape.area <= 16000 or not region.covers(shape):
            continue
        if overlap(index, shape) >= 0.85 * shape.area:
            continue
        candidates.extend(fragments(shape, index, fixed))
    candidates.sort(key=lambda p: (-p.area, p.bounds))
    others = sh.STRtree(candidates)
    selected = set()
    pieces = []
    for i, p in enumerate(candidates):
        if any(j in selected for j in others.query(p, predicate="dwithin", distance=0.35)):
            continue
        selected.add(i)
        pieces.append("".join(ALPHABET[v] for v in encode(p)))
    output = DECODER.replace("ALPHABET", ALPHABET).replace("DATA", "".join(pieces))
    output = output.replace("tools/outskirts.py. Load after district.js",
                            "tools/city_coverage.py. Load after rooflines.js")
    if len(output) > 200000:
        raise ValueError("Neighbourhood layer exceeds the 200 kB budget")
    Path("game/neighbourhoods.js").write_text(output)
    print(len(selected), "new footprints,", len(output.encode()), "bytes")
    score(sh.STRtree([*index.geometries, *(candidates[i] for i in selected)]),
          shapes, "Microsoft, collision geometry")


def audit(region, shapes, source):
    """Read the real street and map triangle recorder from the built HTML."""
    rows = json.loads(subprocess.check_output(
        ["node", "tools/measure-buildings.cjs", "--city"]))
    roofs = []
    fronts = total = 0
    for ring, triangles, front in rows.values():
        footprint = polygon(ring)
        if region.covers(footprint.representative_point()):
            total += 1
            fronts += int(front)
        if triangles:
            roofs.append(sh.union_all([sh.Polygon(points(t)) for t in triangles],
                                      grid_size=0.001))
    print(f"Street-facing house designs: {fronts}/{total} ({fronts/total:.2%})")
    index = sh.STRtree(roofs)
    for label, refs in [("Microsoft", shapes), ("OSM", osm(region, source))]:
        if min(score(index, refs, label)) < 0.8:
            raise ValueError(f"{label} roof coverage below 80%")
    if fronts / total < 0.5:
        raise ValueError("Road-facing house designs below 50%")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("microsoft", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--generate", action="store_true")
    mode.add_argument("--audit", type=Path, metavar="OSM_NDJSON")
    args = parser.parse_args()
    region, data = inventory()
    shapes = microsoft(region, args.microsoft)
    if args.generate:
        generate(region, data, shapes)
    else:
        audit(region, shapes, args.audit)
