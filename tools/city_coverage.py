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
from reference_tiles import raster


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


# These hand-built wings occupied the four slots immediately after the first
# neighbourhood pass. Emit them in place before new blocks, so every importer,
# collision test and renderer sees precisely the same numbering.
PROCERES = [
    [10.5, 0, [1257, 1078, 1294, 1097, 1287, 1111, 1250, 1092, 1257, 1078]],
    [4.3, 0, [1250, 1093, 1262, 1099, 1241, 1139, 1229, 1133, 1250, 1093]],
    [7.3, 0, [1268, 1054, 1288, 1064, 1280, 1079, 1260, 1069, 1268, 1054]],
    [6.6, 0, [1211, 1159, 1223, 1142, 1252, 1157, 1243, 1177, 1211, 1159]],
]


def extra_masks(fixed, source):
    """Protect the full school parcels, views and drives from later additions."""
    from education import parcels

    barriers = list(fixed.geometries)
    with source.open() as stream:
        barriers.extend(p for _, _, p in parcels(stream))
    for name in ("facade", "loyola"):
        for _, _, _, *pose in json.loads(Path(f"tools/{name}-views.json").read_text()):
            if len(pose) == 7:
                x, _, z, u, _, v, _ = pose
                barriers.append(sh.LineString([(x, z), (u, v)]).buffer(5))
    for _, _, route in json.loads(Path("tools/drive-routes.json").read_text()):
        barriers.append(sh.LineString(points(route)).buffer(3))
    # The open court at Los Próceres and unroofed parts of the stadium.
    barriers.extend([sh.box(1205, 1045, 1300, 1182), sh.box(3598, -1994, 3830, -1692)])
    return sh.STRtree(barriers)


def small_buildings(region, source, occupied, fixed):
    """Recover compact outbuildings omitted by the original 14 m² threshold."""
    with source.open() as stream:
        for key, tags, ring in map(json.loads, stream):
            kind = tags.get("building")
            if not key or not kind or kind in {"roof", "no", "carport"}:
                continue
            if len(ring) < 4 or ring[0] != ring[-1]:
                continue
            p = sh.Polygon([project(*q) for q in ring])
            if not p.is_valid or not 6 <= p.area < 14 or not region.covers(p):
                continue
            if p.area < 0.03 * p.length**2:
                continue
            if any(len(t.query(p, predicate="dwithin", distance=0.35))
                   for t in (occupied, fixed)):
                continue
            height = float(tags["height"]) if "height" in tags else (
                3.2 * float(tags.get("building:levels", 1)))
            yield [height, int(kind == "retail"), [v for xy in p.exterior.coords for v in xy]]


def supported_height(grid, p):
    """Check 2023 Open Buildings presence before keeping a small or clipped roof.

    The two-metre grid is coarser than the study grid in Alta Vista. Use at
    least two positive cells even for small sheds. Require stronger evidence
    for a height than for the existence of a structure.
    """
    left, top, right, bottom = p.bounds
    if top < -4598:
        # Outside the available tiles, keep only large, compact outlines.
        return 0 if p.area >= 30 and p.area >= 0.021 * p.length**2 else None
    zs, xs = np.mgrid[int((top+4600)//2)-1:int((bottom+4600)//2)+2,
                      int((left+6400)//2)-1:int((right+6400)//2)+2]
    own = sh.contains_xy(p, 2*xs - 6399, 2*zs - 4599)
    heights, presence = grid[:, zs[own], xs[own]]
    if np.count_nonzero((heights > 0) & (presence >= 0.5)) < max(2, 0.25 * len(heights)):
        # Small shelters are only a handful of pixels across. Check the
        # neighboring cells for a one-pixel georegistration discrepancy.
        if p.area > 100:
            return None
        halo = sh.contains_xy(p.buffer(2), 2*xs - 6399, 2*zs - 4599)
        hs, ps = grid[:, zs[halo], xs[halo]]
        if np.count_nonzero((hs > 0) & (ps >= 0.5)) < max(3, 0.25 * len(hs)):
            return None
        return 0
    samples = heights[(heights > 0) & (presence >= 0.65)]
    if len(samples) >= max(12, 0.6 * len(heights)):
        median = float(np.median(samples))
        if 2.5 <= median <= 31 and np.median(np.abs(samples - median)) <= 1.8:
            return max(6, round(median * 2))
    return 0


def residuals(shape, occupied, fixed):
    # Leave enough space for rounding when clipping around old walls.
    cutters = []
    for tree in (occupied, fixed):
        ids = tree.query(shape, predicate="dwithin", distance=1)
        cutters.extend(p.buffer(0.8, join_style="mitre") for p in tree.geometries[ids])
    free = shape.difference(sh.union_all(cutters)) if cutters else shape
    for part in sh.get_parts(free):
        if part.geom_type != "Polygon" or part.area < 13:
            continue
        # An opening separates compact annexes from thin ribbons of
        # misaligned roof around an existing shell. Preserve intact rings.
        if part.interiors or part.area < 0.035 * part.length**2 or len(part.exterior.coords) > 19:
            part = part.buffer(-1.25, join_style="mitre").buffer(1.2, join_style="mitre")
        for section in sh.get_parts(part):
            if section.geom_type != "Polygon" or section.area < 13:
                continue
            poly = sh.set_precision(section.simplify(0.23), 0.25)
            if (poly.geom_type != "Polygon" or poly.interiors or poly.area < 13
                    or len(poly.exterior.coords) > 19 or poly.area < 0.021 * poly.length**2
                    or poly.area > 8000 or poly.buffer(-1.1).is_empty):
                continue
            if poly.intersection(shape).area < 0.9 * poly.area:
                continue
            if any(len(t.query(poly, predicate="dwithin", distance=0.35))
                   for t in (occupied, fixed)):
                continue
            yield poly


def recover(region, fixed, original, shapes, source, grid):
    fixed = extra_masks(fixed, source)
    original = [*original, *(polygon(row[2]) for row in PROCERES)]
    tiny = []
    for row in small_buildings(region, source, sh.STRtree(original), fixed):
        if all(polygon(row[2]).distance(polygon(b[2])) > 0.35 for b in tiny):
            tiny.append(row)
    original.extend(polygon(row[2]) for row in tiny)
    occupied = sh.STRtree(original)
    candidates = []
    for shape in shapes:
        if shape.area < 13 or not region.covers(shape):
            continue
        if overlap(occupied, shape) >= 0.70 * shape.area:
            continue
        for p in residuals(shape, occupied, fixed):
            if not region.covers(p):
                continue
            height = supported_height(grid, p)
            if height is not None:
                candidates.append((p, height))
    candidates.sort(key=lambda pair: (-pair[0].area, pair[0].bounds))
    others = sh.STRtree([p for p, _ in candidates])
    selected = set()
    result = []
    for i, (p, height) in enumerate(candidates):
        if any(j in selected for j in others.query(p, predicate="dwithin", distance=0.35)):
            continue
        selected.add(i)
        result.append((p, height))
    print(len(tiny), "OSM additions,", len(result), "Microsoft additions,",
          sum(bool(height) for p, height in result), "modelled heights")
    return original, tiny, result


def roof_samples(region, buildings):
    cells = {}
    for j, p in enumerate(buildings):
        if p.area < 50 or not region.covers(p.representative_point()):
            continue
        l, t, r, b = p.bounds
        # Compare only the pixels overlapping this roof, on Sentinel's 10 m grid.
        zs, xs = np.mgrid[math.floor(t/10):math.ceil(b/10),math.floor(l/10):math.ceil(r/10)]
        x, z = (10 * xs.ravel(), 10 * zs.ravel())
        cover = sh.area(sh.intersection(p, sh.box(x,z,x+10,z+10)))
        best = cover.argmax()
        if cover[best] >= 50:
            cells[j] = (int(z[best]//10+1100), int(x[best]//10+1300))
    zz, xx = zip(*cells.values())
    scenes = sorted(Path("../survey").glob("S2*.tif"))
    if len(scenes) != 36:
        raise ValueError("Expected 36 Sentinel-2 scenes from tools/scenes.py")
    images = np.stack([raster(path)[zz,xx] for path in scenes])
    return classify(images, cells, len(buildings))


def classify(images, cells, count):
    # The local stacks have a warm cast, including roofs explicitly tagged grey.
    # Compare the red and blue channels against this approximate neutral point.
    valid = (images.min(axis=2) < 222) & (images.max(axis=2) > 48) & (images.min(axis=2) > 4)
    good = valid.sum(axis=0) >= 6
    clean = np.where(valid[..., None], images, np.nan)[:, good]
    red, green, blue = np.nanmedian(clean, axis=0).T
    red /= 1.14
    blue /= 0.80
    total = red + green + blue
    groups = np.select([
        green > red * 1.09,  # Likely vegetation. Keep the local default.
        (red > blue * 1.31) & (red > green * 1.15),
        (red > blue * 1.16) & (red > green * 1.06),
        blue > red * 1.14,
        total > 405, total > 318, total > 250,
    ], [0, 1, 2, 3, 4, 5, 6], default=7)
    # Two three-bit samples per symbol. Zero also denotes missing evidence.
    colours = np.zeros(count + count % 2, dtype=np.uint8)
    colours[np.array(list(cells))[good]] = groups
    print(np.count_nonzero(colours), "roof colour cues from 36 dates")
    return "".join(ALPHABET[a] for a in colours[::2] * 8 + colours[1::2])


def encode_annex(p, height):
    """Quarter-metre origins and edges, half-metre heights, no additional requests."""
    pairs = [(int(x * 4), int(z * 4)) for x, z in p.exterior.coords[:-1]]
    if not height:
        height = 6 if p.area < 40 else 8 if p.area < 265 else 12 if p.area < 510 else 16
    yield height
    yield (16 if p.area >= 1450 else 0) | (len(pairs) - 3)
    x, z = pairs[0]
    for v in (x + 25600, z + 21600):
        yield v >> 12
        yield v >> 6 & 63
        yield v & 63
    for u, v in pairs[1:]:
        for delta in (u - x, v - z):
            if -31 <= delta <= 31:
                yield delta + 31
            else:
                if not -2048 <= delta <= 2047:
                    raise ValueError("Unencodable annex edge")
                yield 63
                yield (delta + 2048) >> 6
                yield delta & 63
        x, z = u, v


def supplement(tiny, additions, colours):
    data = "".join(ALPHABET[v] for p, h in additions for v in encode_annex(p, h))
    wings = json.dumps(PROCERES, separators=(",", ":"))
    observed = json.dumps(tiny, separators=(",", ":"))
    return f"""
// © OpenStreetMap contributors, Google Open Buildings 2023 · ODbL 1.0
// Contains modified Copernicus Sentinel data 2017–2026. See MAP-LICENSE.md.
const proceresWings = {wings}
city.blocks.push(...proceresWings, ...{observed})
{{
  const data = "{data}"
  const colours = "{colours}"
  const lookup = new Uint8Array(128)
  for (const [i, c] of [..."{ALPHABET}"].entries()) lookup[c.charCodeAt(0)] = i
  let offset = 0
  const read = () => lookup[data.charCodeAt(offset++)]
  const position = () => read() * 4096 + read() * 64 + read()
  const delta = () => {{
    const code = read()
    return code === 63 ? read() * 64 + read() - 2048 : code - 31
  }}
  while (offset < data.length) {{
    const height = read() / 2, header = read(), count = (header & 15) + 3
    let x = position() - 25600, z = position() - 21600
    const ring = [x / 4, z / 4]
    for (let i = 1; i < count; i++) {{
      x += delta()
      z += delta()
      ring.push(x / 4, z / 4)
    }}
    ring.push(ring[0], ring[1])
    city.blocks.push([height, header >> 4, ring])
  }}
  const palette = [0, 0xc15839, 0xdc8656, 0x92b0bb, 0xe6ded1, 0xc9bfb0, 0xb4b1a6, 0x989590]
  for (let i = 0; i < colours.length; i++) {{
    const pair = lookup[colours.charCodeAt(i)]
    if (pair >> 3) city.blocks[2 * i].roofTint = palette[pair >> 3]
    if (pair & 7) city.blocks[2 * i + 1].roofTint = palette[pair & 7]
  }}
}}
"""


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
    source = Path("../data.ndjson")
    grid = np.memmap("../heights/city.bin", dtype="<f4", mode="r", shape=(2,4300,7600))
    # Recreate decoded rings on the ordinary floating-point grid. GEOS would
    # otherwise carry the first pass's 0.5 m precision into the finer clip.
    original = list(index.geometries)
    original.extend(sh.Polygon(candidates[i].exterior.coords).buffer(0)
                    for i in sorted(selected))
    original, tiny, additions = recover(region, fixed, original, shapes, source, grid)
    # Pixel intersections should retain all fractional areas. Drop the
    # 0.25 m GEOS precision flag while preserving the encoded vertices.
    all_roofs = [*original, *(sh.Polygon(p.exterior.coords) for p, _ in additions)]
    output += supplement(tiny, additions, roof_samples(region, all_roofs))
    if len(output.encode()) > 250000:
        raise ValueError("Neighbourhood layer exceeds the 250 kB budget")
    Path("game/neighbourhoods.js").write_text(output)
    print(len(all_roofs), "total footprints,", len(output.encode()), "bytes")
    score(sh.STRtree(all_roofs), shapes, "Microsoft, collision geometry")


def audit(region, data, shapes, source):
    """Read rendered plans and check clearance on the decoded second pass."""
    rows = json.loads(subprocess.check_output(
        ["node", "tools/measure-buildings.cjs", "--city"]))
    # Find the four stable classroom records in the *released* artifact.
    first = next(int(i) for i, row in rows.items() if row[0] == PROCERES[0][2])
    for i, wing in enumerate(PROCERES):
        if rows[str(first+i)][0] != wing[2]:
            raise ValueError("Los Próceres wing order changed")
    first_new = first + len(PROCERES)
    previous = [polygon(p) for p in data["roofs"]]
    additions = []
    roofs = []
    fronts = total = 0
    for key, (ring, triangles, front) in rows.items():
        footprint = polygon(ring)
        if region.covers(footprint.representative_point()):
            total += 1
            fronts += int(front)
        if triangles:
            roofs.append(sh.union_all([sh.Polygon(points(t)) for t in triangles],
                                      grid_size=0.001))
        if int(key) >= first_new:
            if not region.covers(footprint):
                raise ValueError(f"Added block {key} outside study area")
            if not triangles or roofs[-1].symmetric_difference(footprint).area > 0.01:
                raise ValueError(f"Added block {key} has a mismatched roof plan")
            additions.append(footprint)
        elif int(key) >= len(data["roofs"]):
            previous.append(footprint)
    fixed = extra_masks(protection(data), source)
    for tree in (fixed, sh.STRtree(previous)):
        ids, _ = tree.query(additions, predicate="dwithin", distance=0.35)
        if len(ids):
            raise ValueError(f"Added block {first_new+ids[0]} violates clearance")
    ids, peers = sh.STRtree(additions).query(additions, predicate="dwithin", distance=0.35)
    if np.any(ids != peers):
        raise ValueError("Overlapping new blocks")
    print(f"{len(additions)} new roofs match their footprints and clear all protected features")
    print(f"Street-facing house designs: {fronts}/{total} ({fronts/total:.2%})")
    index = sh.STRtree(roofs)
    for label, refs, hits, area in [("Microsoft", shapes, 0.9, 0.85),
                                     ("OSM", osm(region, source), 0.982, 0.95)]:
        count, fraction = score(index, refs, label)
        if count < hits or fraction < area:
            raise ValueError(f"{label} coverage below {hits:.1%} by count or {area:.0%} by area")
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
        audit(region, data, shapes, args.audit)
