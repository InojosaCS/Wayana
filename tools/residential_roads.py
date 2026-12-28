"""Restore drivable OSM living streets omitted by the original map filter.

Run offline from the repository root. The default compares the generated layer
to the checked-in one. Supply --write FILE to generate a new candidate.
"""

from collections import Counter, defaultdict
import argparse
import gzip
import json
from pathlib import Path
import subprocess

import shapely as sh
from city_coverage import points, polygon, project
from villa_latina import LANES
from outskirts import ALPHABET

# Width is estimated throughout, including around private residential compounds.
# Keep 0.25 m beyond the walking collision envelope at the tightest point.
CLEAR = 2.82


def load_map():
    layers = "map infill district-data district outskirts rooflines neighbourhoods villa-roads villa-latina streets"
    js = "\n".join(Path("game", name + ".js").read_text() for name in layers.split())
    js += "; process.stdout.write(JSON.stringify([city,playPerimeter]))"
    city, perimeter = json.loads(subprocess.check_output(["node"], input=js.encode()))
    return city, polygon(perimeter).buffer(-4.5)


def path(coords):
    # Round only after clipping. Do not simplify curves or intersections.
    line = [(round(x, 1), round(z, 1)) for x, z in coords]
    return sh.remove_repeated_points(sh.LineString(line))


def sources(region, source):
    roads = {}
    junctions = set()
    for key, tags, coords in map(json.loads, source.open()):
        if not key or not tags.get("highway") or len(coords) < 2:
            continue
        line = sh.LineString([project(*q) for q in coords])
        if not region.intersects(line):
            continue
        if tags["highway"] == "living_street":
            if key not in LANES:
                roads[key] = (tags, line)
        elif tags["highway"] not in {
            "footway",
            "steps",
            "pedestrian",
            "path",
            "construction",
        }:
            junctions.update(line.coords)
    return roads, junctions


def pruned(roads, junctions, city):
    # Mirror missionGPS's 2.6 metre endpoint split for T-junctions lost
    # when the base polylines were simplified. Never project an arbitrary
    # parallel side street onto another road, or connect across a bridge.
    base = [
        sh.LineString(points(p))
        for _, w, bridge, p, *_ in city["roads"]
        if w >= 4.8 and not bridge and len(p) >= 4
    ]
    index = sh.STRtree(base)
    vertices = set(q for line in base for q in line.coords)
    neighbours = defaultdict(set)
    for key, line in roads:
        for a, b in zip(line.coords, list(line.coords)[1:]):
            neighbours[a].add(b)
            neighbours[b].add(a)
    entries = set(neighbours) & vertices
    for q in (set(neighbours) & junctions) - entries:
        if len(index.query(sh.Point(q), predicate="dwithin", distance=2.55)):
            entries.add(q)
    seen = entries.copy()
    stack = list(seen)
    while stack:
        for q in neighbours[stack.pop()]:
            if q not in seen:
                seen.add(q)
                stack.append(q)
    keep = []
    for key, line in roads:
        coords = list(line.coords)
        if coords[0] not in seen:
            continue
        # Any unsimplified OSM junction can occur in the middle of the way.
        # Make it an endpoint as well for the navigation engine's T splitter.
        first = 0
        for i in range(1, len(coords)):
            if i == len(coords) - 1 or (
                coords[i] in entries and coords[i] not in vertices
            ):
                keep.append((key, sh.LineString(coords[first : i + 1])))
                first = i
    return keep


def possible_plan(idx, original, streets, altavista):
    # Explicit exclusions from the Microsoft hit audit. A setback here
    # would leave less than half the mapped roof in place on five references.
    if (
        idx in {73485, 74958, 50523, 61752, 44574, 75480, 66742}
        or idx < 25_872
        or 33_676 <= idx < 33_892
        or 76013 <= idx <= 76023
        or altavista.intersects(original)
    ):
        return None
    if original.intersects(sh.box(2250, 890, 2485, 1260)):
        return None
    pieces = original.difference(streets.buffer(CLEAR + 0.20, quad_segs=6))
    parts = [
        p for p in sh.get_parts(pieces) if p.geom_type == "Polygon" and p.area >= 14
    ]
    if len(parts) != 1:
        return None
    part = parts[0].simplify(0.08)
    if (
        part.interiors
        or part.area < original.area * 0.55
        or part.buffer(-1.25).is_empty
    ):
        return None
    # Preserve existing vertices as exact coordinate pairs. Only new cuts
    # move onto the 0.1 m grid, and no part may grow into an adjacent lot.
    verts = set(original.exterior.coords)
    outline = [
        q if q in verts else (round(q[0], 1), round(q[1], 1))
        for q in part.exterior.coords
    ]
    p = sh.remove_repeated_points(sh.Polygon(outline))
    if (
        not p.is_valid
        or p.is_empty
        or len(p.exterior.coords) > 24
        or p.distance(streets) < CLEAR
        or p.difference(original).area > 0.4
    ):
        return None
    return p


def fit(plans, roads, altavista):
    edges = sh.STRtree([line for _, line in roads])
    idx = sh.STRtree(plans)

    candidates = set(
        idx.query(edges.geometries, predicate="dwithin", distance=CLEAR)[1]
    )
    changes, blocked = {}, []
    for j in sorted(candidates):
        nearby = edges.query(plans[j], predicate="dwithin", distance=CLEAR + 0.5)
        lines = sh.MultiLineString(list(edges.geometries[nearby]))
        p = possible_plan(j, plans[j], lines, altavista)
        if p is None or any(
            i != j
            and (
                p.intersection(plans[i]).area > 0.01
                or p.distance(plans[i]) + 1e-5
                < min(0.3501, plans[j].distance(plans[i]))
            )
            for i in idx.query(p, predicate="dwithin", distance=0.351)
        ):
            blocked.append(plans[j])
        else:
            changes[int(j)] = p
    return changes, blocked


def clip(roads, obstacles):
    # Do not draw a through street through an unmovable wall. Truncate the
    # affected branches on either side, then remove any unreachable islands.
    masks = sh.STRtree([p.buffer(CLEAR + 0.28, quad_segs=6) for p in obstacles])
    result = []
    for key, line in roads:
        hits = masks.query(line, predicate="intersects")
        if not len(hits):
            result.append((key, line))
            continue
        for p in sh.get_parts(line.difference(sh.union_all(masks.geometries[hits]))):
            if p.length >= 5:
                result.append((key, path(p.coords)))
    return result


def length(roads):
    return sum(line.length for k, line in roads)


def grounds():
    js = Path("game/grounds-data.js").read_text()
    js += "; process.stdout.write(JSON.stringify(Object.values(grounds).flatMap(site=>site.runs)))"
    paths = json.loads(subprocess.check_output(["node"], input=js.encode()))
    return [sh.LineString(points(p)) for p in paths if len(p) >= 4]


def gps(roads):
    # Use the game's actual navigation graph to rule out connections that
    # depend on leaving the playable perimeter. Expose vertices offline only.
    addition = [
        ["", 5.5, 0, [q for xy in line.coords for q in xy]] for k, line in roads
    ]
    js = "\n".join(
        Path("game", f + ".js").read_text()
        for f in "engine map villa-roads streets turno-route".split()
    )
    js = js.replace("return { route, draw, arrived, name }", "return vertices")
    js += (
        "; const candidates="
        + json.dumps(addition)
        + ";city.roads.push(...candidates);"
    )
    js += """
    const graph=missionGPS(sites[0])
    process.stdout.write(JSON.stringify(candidates.map(([,,,p]) =>
      Number.isFinite(graph.get(p[0]+','+p[1])?.cost))))
    """
    connected = json.loads(subprocess.check_output(["node"], input=js.encode()))
    return [road for road, ok in zip(roads, connected) if ok]


def generate(source):
    city, region = load_map()
    plans = [polygon(p) for h, use, p in city["blocks"]]
    cores = json.loads(Path("docs/alta-vista-boundary.json").read_text())
    altavista = sh.union_all([sh.Polygon(ring) for _, ring in cores.values()])
    sh.prepare(altavista)
    roads, junctions = sources(region, source)
    trials = [
        (k, path(piece.coords))
        for k, (_, line) in roads.items()
        for piece in sh.get_parts(line.intersection(region))
        if piece.length > 0.5
    ]
    print("candidate", len(roads), len(trials), round(length(trials)))
    trials = pruned(trials, junctions, city)
    print(
        "connected",
        len(set(k for k, line in trials)),
        len(trials),
        round(length(trials)),
    )
    changes, blocked = fit(plans, trials, altavista)
    blocked += grounds()

    keep = pruned(clip(trials, blocked), junctions, city)
    keep = gps(keep)
    print("kept", len(set(k for k, line in keep)), len(keep), round(length(keep)))
    edges = sh.STRtree([line for _, line in keep])
    changes = {
        j: p
        for j, p in changes.items()
        if len(edges.query(plans[j], predicate="dwithin", distance=CLEAR))
    }
    revised = sh.STRtree([changes.get(j, p) for j, p in enumerate(plans)])
    # Check neighbouring corrections together, and exclude any proposed
    # water crossing even though the runtime's road layer overrides water.
    for j, p in changes.items():
        for i in revised.query(p, predicate="intersects"):
            if i != j and p.intersection(revised.geometries[i]).area > 0.01:
                raise ValueError(f"Setback {j} overlaps {i}")
    for bank, *islands in city["water"]:
        water = sh.Polygon(points(bank), [points(q) for q in islands]).buffer(0)
        if len(edges.query(water, predicate="intersects")):
            raise ValueError("A new street crosses mapped water")
    _, clearance = revised.query_nearest(
        edges.geometries, return_distance=True, all_matches=False
    )
    if clearance.min() < 2.80:
        raise ValueError("Insufficient clearance from roof to street")
    narrow = set(i for i, d in enumerate(clearance) if d < 3.05)
    print(
        "Adjusted outlines",
        len(changes),
        "minimum clearance",
        round(float(clearance.min()), 2),
    )
    print("Narrow roads", len(narrow))
    print(
        "Access", Counter(roads[k][0].get("access") for k in set(k for k, line in keep))
    )
    print(
        "Distinct names",
        len(set(roads[k][0]["name"] for k, line in keep if "name" in roads[k][0])),
    )
    return encode(
        city,
        [(k, roads[k][0], list(line.coords)) for k, line in keep],
        {j: list(p.exterior.coords) for j, p in changes.items()},
        narrow,
    )


DECODER = """// OSM living streets · © OpenStreetMap contributors, Google Open Buildings (ODbL 1.0).
// Adjusted Microsoft Global ML Building Footprints (CDLA-Permissive 2.0).
// Generated offline by tools/residential_roads.py. See docs/residential-roads.md.
const residentialRoads = []
{
  // prettier-ignore
  const names = NAMES
  const packed = 'PACKED'
  const table = new Uint8Array(128)
  for (const [i, c] of [...'ALPHABET'].entries()) table[c.charCodeAt(0)] = i
  let cursor = 0
  function read() {
    let v = 0, shift = 0, part
    do {
      part = table[packed.charCodeAt(cursor++)]
      v |= (part & 31) << shift
      shift += 5
    } while (part & 32)
    return v
  }
  function delta() {
    const n = read()
    return (n >>> 1) ^ -(n & 1)
  }
  let x = 0, z = 0
  // Decode 0.1 m coordinates once, before grid, GPS and render setup.
  const count = read()
  for (let i = 0; i < count; i++) {
    const name = names[read()], header = read(), p = []
    for (let j = (header >> 2) + 2; j; j--) {
      x += delta()
      z += delta()
      p.push(x / 10, z / 10)
    }
    const road = [name, header & 2 ? 5 : 5.5, 0, p]
    if (header & 1) road.push(1)
    residentialRoads.push(road)
  }
  city.roads.push(...residentialRoads)
  // Retain exact coordinates for unchanged roof corners, even on rotated blocks.
  let id = 0
  while (cursor < packed.length) {
    id += read()
    const block = city.blocks[id], original = block[2], p = []
    for (let j = read(); j; j--) {
      const ref = read()
      if (ref) {
        const i = (ref - 1) * 2
        p.push(original[i], original[i + 1])
      } else {
        x += delta()
        z += delta()
        p.push(x / 10, z / 10)
      }
    }
    p.push(p[0], p[1])
    block[2] = p
  }
}
"""


def encode(city, roads, changes, narrow):
    chunks = []

    def write(n):
        if n < 0:
            raise ValueError("Negative header")
        while n >= 32:
            chunks.append(ALPHABET[32 | (n & 31)])
            n >>= 5
        chunks.append(ALPHABET[n])

    previous = [0, 0]

    def pair(xy):
        for axis, value in enumerate(xy):
            value = round(value * 10)
            diff = value - previous[axis]
            previous[axis] = value
            write((diff << 1) ^ (diff >> 31))

    names = sorted(set(t.get("name", "") for _, t, p in roads))
    write(len(roads))
    for i, (_, t, coords) in enumerate(roads):
        write(names.index(t.get("name", "")))
        write(
            ((len(coords) - 2) << 2)
            | (2 if i in narrow else 0)
            | int(t.get("oneway") == "yes")
        )
        for xy in coords:
            pair(xy)
    last = 0
    for j, coords in sorted(changes.items()):
        write(j - last)
        last = j
        base = list(points(city["blocks"][j][2]))
        write(len(coords) - 1)
        for xy in coords[:-1]:
            if xy in base:
                write(base.index(xy) + 1)
            else:
                write(0)
                pair(xy)
    names = json.dumps(names, ensure_ascii=False, separators=(",", ":"))
    text = (
        DECODER.replace("ALPHABET", ALPHABET)
        .replace("PACKED", "".join(chunks))
        .replace("NAMES", names)
    )
    code = subprocess.check_output(
        ["node_modules/.bin/prettier", "--parser", "babel"], input=text.encode()
    )
    print(
        "Overlay",
        len(code),
        "bytes,",
        len(gzip.compress(code, compresslevel=9)),
        "gzip",
    )
    return code


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--osm", type=Path, default=Path("../data.ndjson"))
    parser.add_argument("--write", type=Path)
    args = parser.parse_args()
    code = generate(args.osm)
    if args.write:
        args.write.write_bytes(code)
    elif code != Path("game/residential-roads.js").read_bytes():
        raise ValueError("Residential road layer differs from sources")
