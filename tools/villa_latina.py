"""Verify or rebuild the Villa Latina geometry overlay.

Use the pinned source extracts and height grid described in MAP-LICENSE.md.
Run from the repository root. This does not request any network resources.
"""

import argparse
import gzip
import json
import subprocess
from pathlib import Path

import numpy as np
import shapely as sh

from city_coverage import project, polygon, score, points, microsoft
from city_heights import estimate

NEIGHBOURHOOD = 922165690
LANES = {135124098, 135124120, 135124121, 135124126, 1231041214}
GATE = (2260.9, 982.5)


def trace(geometry):
    return [round(v, 1) for xy in geometry.exterior.coords for v in xy]


def fit_plan(shell, mask, occupied, area):
    """Check the quantized geometry, including the actual street setback."""
    clipped = shell.difference(mask)
    parts = [
        p for p in sh.get_parts(clipped) if p.geom_type == "Polygon" and p.area >= area
    ]
    if not parts:
        return None
    p = sh.set_precision(max(parts, key=lambda p: p.area).simplify(0.15), 0.1)
    if (
        p.geom_type != "Polygon"
        or p.area < area
        or p.interiors
        or len(p.exterior.coords) > 22
        or p.buffer(-1.1).is_empty
    ):
        return None
    p = polygon(trace(p))
    if any(p.distance(q) <= 0.35 for q in occupied):
        return None
    return p


def refine(region, road, other, plans, osm, ms, google, heights):
    setbacks = sh.union_all([road.buffer(4.3), sh.Point(GATE).buffer(4.9), other])
    original = plans.copy()
    # The thin remnant on Viseo lies entirely on the new verge. It has no
    # Google outline or OSM building to support moving it behind the street.
    del plans[75400]
    # Replace oversimplified OSM rings, retaining party walls as recorded.
    for _, _, p in osm:
        j = max(plans, key=lambda i: plans[i].intersection(p).area)
        if plans[j].intersection(p).area > 0.89 * p.area:
            if p.distance(road) > 4.2 and all(
                p.intersection(q).area < 0.05 for i, q in plans.items() if i != j
            ):
                plans[j] = p
    for j, p in list(plans.items()):
        if p.distance(road) < 4.2 or p.distance(sh.Point(GATE)) < 4.8:
            q = fit_plan(p, setbacks, [], 14)
            if q is None:
                raise ValueError(f"Unresolved road conflict on block {j}")
            plans[j] = q
    # Two independent detections support a small detached structure near
    # the middle of the Leiria loop. Keep the vacated unreferenced slot so
    # all other indices, including hand-authored landmarks, remain stable.
    candidate = next(p for p in ms if p.contains(sh.Point(2436.3, 1071.8)))
    if not any(candidate.intersection(p).area > candidate.area * 0.6 for p in google):
        raise ValueError("Missing second source for small Leiria roof")
    mask = sh.union_all([setbacks, *(q.buffer(0.55) for q in plans.values())])
    recovered = fit_plan(candidate, mask, plans.values(), 16)
    if recovered is None:
        raise ValueError("Missing Leiria annex clearance")
    plans[75400] = recovered
    # Recover missed lobes of adjoining roof sections from the Google outlines.
    # Refuse speculative bridges between separate shells or across streets.
    for g in sorted(google, key=lambda q: -q.area):
        if g.area < 22 or not region.covers(g):
            continue
        shared = {
            j: p.intersection(g).area for j, p in plans.items() if p.intersects(g)
        }
        if not shared or sum(shared.values()) > 0.82 * g.area:
            continue
        j = max(shared, key=shared.get)
        old = plans[j]
        if j < 25872 or j >= 76017 or shared[j] < 0.14 * min(g.area, old.area):
            continue
        nearby = [p for i, p in plans.items() if i != j and p.distance(g) < 3]
        if any(p.distance(old) < 0.4 for p in nearby):
            continue
        mask = sh.union_all(
            [setbacks, *(q.buffer(0.6, join_style="mitre") for q in nearby)]
        )
        shell = old.union(g.intersection(old.buffer(6)))
        if shell.geom_type != "Polygon":
            continue
        q = fit_plan(shell, mask, nearby, old.area + 4)
        if q is None or q.area > 2 * old.area or not region.covers(q):
            continue
        if q.distance(road) < 4.1 or q.distance(sh.Point(GATE)) < 4.6:
            continue
        if old.difference(q).area > 1 or q.area < 0.018 * q.length**2:
            continue
        if q.intersection(g).area < shared[j] + 4:
            continue
        plans[j] = q
    for j, p in plans.items():
        if p.distance(road) < 4.1 or p.distance(sh.Point(GATE)) < 4.6:
            raise ValueError(f"Street obstructed by block {j}")
    # 694296558 is tagged as both a two-level house and 30 m tall. Adopt
    # two local 3.2 m floors, consistent with the independent 6 m estimate.
    corrections = {24073: 6.4, 75400: 3.2}
    grid = np.memmap(
        "../heights/city.bin", dtype="<f4", mode="r", shape=(2, 4300, 7600)
    )
    for j, p in plans.items():
        if j < 25872 or j >= 76017 or j in corrections:
            continue
        h = estimate(grid, p)
        if h and 6 <= h <= 15 and abs(h / 2 - heights[j]) >= 1:
            corrections[j] = h / 2
    changed = {j: trace(p) for j, p in plans.items() if not p.equals(original[j])}
    return changed, corrections


def payload(changed, corrections):
    lines = [
        "// Villa Latina · generated by tools/villa_latina.py before the street grid.",
        "// © OpenStreetMap contributors and Google Open Buildings v1/v3 · ODbL 1.0",
        "// Microsoft Global ML Building Footprints · CDLA 2.0 · see MAP-LICENSE.md",
        "for (const [id, ring] of [",
    ]
    for j in sorted(changed):
        lines.append("  [" + str(j) + ", " + json.dumps(changed[j][:-2]) + "],")
    lines.extend(
        [
            """\
]) {
  ring.push(ring[0], ring[1])
  city.blocks[id][2] = ring
}
""",
            "// A two-storey Leiria house, a detached annex and supported local height samples.",
        ]
    )
    for j in sorted(corrections):
        lines.append(
            "city.blocks["
            + str(j)
            + "][0] = "
            + str(float(corrections[j])).removesuffix(".0")
        )
    return subprocess.check_output(
        ["node_modules/.bin/prettier", "--parser", "babel"],
        input="\n".join(lines),
        text=True,
    )


def grefs(source):
    with gzip.open(source, "rt") as f:
        next(f)
        for row in f:
            lat, lon, area, score, content = row.split(",", 4)
            if not 8.283 < float(lat) < 8.289 or not -62.711 < float(lon) < -62.706:
                continue
            p = sh.from_wkt(content.split('"')[1])
            if p.geom_type != "Polygon":
                continue
            poly = sh.Polygon([project(*xy) for xy in p.exterior.coords]).buffer(0)
            yield float(score), poly


def base():
    # Inventory before the corrections, with the same height table as the game.
    layers = [
        "map",
        "infill",
        "district-data",
        "district",
        "outskirts",
        "rooflines",
        "neighbourhoods",
        "villa-roads",
        "streets",
        "height-data",
        "height-corrections",
    ]
    code = "\n".join(Path("game", name + ".js").read_text() for name in layers)
    code += """
process.stdout.write(JSON.stringify({
  roofs: city.blocks.map(b => b[2]),
  heights: city.blocks.map(b => b[0]),
  streets: villaLatinaRoads.map(b => b[3])
}))
"""
    data = json.loads(subprocess.check_output(["node"], input=code, text=True))
    return [polygon(r) for r in data["roofs"]], data["heights"], data["streets"]


def survey(source, streets):
    features = {}
    for key, tags, ring in map(json.loads, source):
        if not key or not ring:
            continue
        x, z = project(*ring[0])
        if not (2050 < x < 2700 and 770 < z < 1450):
            continue
        coords = [project(*xy) for xy in ring]
        if key in LANES:
            features[key] = (tags, sh.LineString(coords))
        elif len(coords) >= 4 and ring[0] == ring[-1]:
            features[key] = (tags, sh.Polygon(coords).buffer(0))
    region = features[NEIGHBOURHOOD][1]
    lanes = sh.union_all([p for k, (_, p) in features.items() if k in LANES])
    if not lanes.equals(sh.union_all([sh.LineString(points(r)) for r in streets])):
        raise ValueError("Game streets differ from Villa Latina source ways")
    buildings, protected = [], []
    for k, (tags, p) in features.items():
        if tags.get("building") and region.intersects(p):
            buildings.append((k, tags, p))
        if tags.get("leisure") in {
            "garden",
            "park",
            "swimming_pool",
        } and region.intersects(p):
            protected.append(p)
    return region, lanes, sh.union_all(protected), buildings


def rendered_roofs(region, plans):
    """Compare actual street and aerial meshes from the offline artifact."""
    rows = json.loads(
        subprocess.check_output(["node", "tools/measure-buildings.cjs", "--city"])
    )
    roofs = []
    for key, (ring, triangles, _) in rows.items():
        p = polygon(ring)
        if p.distance(region) > 80:
            continue
        roof = sh.union_all([sh.Polygon(points(t)) for t in triangles], grid_size=0.001)
        if int(key) in plans:
            if p.symmetric_difference(plans[int(key)]).area > 0.01:
                raise ValueError(f"Stale collision plan for {key}")
            if roof.symmetric_difference(p).area > 0.15:
                raise ValueError(f"Roof and collision plan differ on {key}")
        roofs.append(roof)
    if any(str(j) not in rows for j in plans):
        raise ValueError("Missing a Villa Latina model in the game")
    print(f"Checked {len(plans)} roof meshes in both camera modes")
    return sh.STRtree(roofs)


def run(args):
    all_roofs, heights, streets = base()
    with args.osm.open() as source:
        region, road, protected, osm = survey(source, streets)
    ms = microsoft(region, args.microsoft)
    google = [
        p
        for confidence, p in grefs(args.google)
        if confidence >= 0.75 and region.covers(p.representative_point())
    ]
    previous = sh.STRtree(all_roofs)
    plans = {
        int(j): all_roofs[j]
        for j in sorted(previous.query(region))
        if region.covers(all_roofs[j].representative_point())
    }
    if (len(plans), len(osm), len(ms), len(google)) != (165, 22, 39, 174):
        raise ValueError(
            "Source inventories have changed. Review the block assignments."
        )
    changed, corrections = refine(
        region, road, protected, plans, osm, ms, google, heights
    )
    for j in changed:
        all_roofs[j] = plans[j]
    revised = sh.STRtree(all_roofs)
    for j in changed:
        p = plans[j]
        for k in revised.query(p):
            if k != j and p.intersection(all_roofs[k]).area > 0.1:
                raise ValueError(f"Block {j} overlaps block {k}")
    print(f"{len(changed)} revised plans and {len(corrections)} adjusted heights")
    print(
        f"Minimum clearance to street centre {road.distance(sh.union_all(list(plans.values()))):.2f} m"
    )
    print(
        f"Minimum clearance to gate {min(sh.Point(GATE).distance(p) for p in plans.values()):.2f} m"
    )
    rendered = rendered_roofs(region, plans) if args.rendered else None
    for label, refs in [
        ("OSM", [p for _, _, p in osm]),
        ("Microsoft", ms),
        ("Google", google),
    ]:
        score(previous, refs, label + " before")
        expected = score(revised, refs, label + " after")
        if rendered is not None:
            actual = score(rendered, refs, label + " rendered")
            if max(abs(a - b) for a, b in zip(expected, actual)) > 0.0001:
                raise ValueError(f"Rendered coverage changed for {label}")
    output = payload(changed, corrections)
    if args.write:
        args.write.write_text(output)
    elif output != Path("game/villa-latina.js").read_text():
        raise ValueError(
            "Stale Villa Latina overlay. Verify references before updating."
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--osm", type=Path, default=Path("../data.ndjson"))
    parser.add_argument("--microsoft", type=Path, default=Path("../pzo.geojsonl.gz"))
    parser.add_argument("--google", type=Path, default=Path("../8dd_buildings.csv.gz"))
    parser.add_argument(
        "--write", type=Path, help="Only write when a destination is supplied"
    )
    parser.add_argument(
        "--rendered",
        action="store_true",
        help="Compare both levels of the game's rendered roofs",
    )
    run(parser.parse_args())
