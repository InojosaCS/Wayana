"""Measure released geometry against both complete local reference sets.

Run after npm run build. The three data snapshots in docs/ make this check
independent of the source downloads and height model. Requires Shapely 2.
"""

import csv
import json
import subprocess
import sys
from pathlib import Path

import shapely as sh
from infill import points


def load(name):
    return json.loads(Path("docs/alta-vista-" + name + ".json").read_text())


def rendered():
    mesh = json.loads(subprocess.check_output(["node", "tools/measure-buildings.cjs"]))
    # Retain the full reference denominator, including the tree and plaza.
    # Require an explicit audit if the set of expected roof meshes changes.
    with open("docs/alta-vista.csv") as catalog:
        records = {r["block"] for r in csv.DictReader(catalog)}
    if records - mesh.keys() != {"48", "49", "50", "31216"} or mesh.keys() - records:
        raise ValueError("Unexpected roof inventory change")
    polygons = {}
    for n, (ring, tris) in mesh.items():
        g = sh.union_all(
            [sh.Polygon(points(t)).buffer(0) for t in tris], grid_size=0.001
        )
        p = sh.Polygon(points(ring)).buffer(0)
        if g.is_empty or g.intersection(p).area < 0.5 * p.area:
            raise ValueError(f"Missing or displaced roof on block {n}")
        polygons[n] = g
    return polygons


def measure(polygons):
    index = sh.STRtree(list(polygons.values()))
    references = load("sources")
    result = []
    for name, items in references.items():
        covered = 0
        area = overlap = 0
        for num, sector, hex_wkb in items:
            g = sh.from_wkb(hex_wkb)
            # Union prevents multiple storeys or overlapping roofs inflating the score.
            candidates = index.geometries[index.query(g)]
            hit = g.intersection(sh.union_all(candidates)).area
            share = hit / g.area
            covered += int(share >= 0.5)
            area += g.area
            overlap += hit
            result.append((name, num, sector, g, share))
        print(
            f"{name}   {covered}/{len(items)}  {covered / len(items):.2%}   area {overlap / area:.2%}"
        )
        if covered / len(items) < 0.80 or overlap / area < 0.80:
            raise ValueError(f"{name} falls below the district target")
    return result


def path(g):
    # Generalise the visualisation only, after measuring full-precision intersections.
    return "".join(
        "M" + " ".join(f"{x:.1f},{y:.1f}" for x, y in part.exterior.coords) + "Z"
        for part in sh.get_parts(g.simplify(0.3))
        if part.geom_type == "Polygon"
    )


def report(polygons, results, out):
    with open("docs/alta-vista.csv") as f:
        rows = {r["block"]: r for r in csv.DictReader(f)}
    labels = []
    for n, g in polygons.items():
        r = rows[n]
        labels.append(
            [
                path(g),
                r["name"] or f"#{n}",
                r["sector"],
                r["vertical_source"],
                r["top_m"],
                int(r["added"]),
            ]
        )
    data = {"scene": labels, "boundary": [p for _, p in load("boundary").values()][:2]}
    for name in ("OSM", "Microsoft"):
        data[name] = [
            [path(g), f"{name} {num}", sector, round(100 * share, 1), int(share >= 0.5)]
            for source, num, sector, g, share in results
            if source == name
        ]
    template = Path("tools/coverage.html").read_text()
    out.write_text(
        template.replace(
            "/* dataset */ null",
            json.dumps(data, separators=(",", ":")).replace("</", r"<\/"),
        )
    )


if __name__ == "__main__":
    polygons = rendered()
    results = measure(polygons)
    with open("docs/alta-vista-rendered.csv", "w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["source", "id", "sector", "rendered_share", "covered"])
        w.writerows(
            [src, num, sector, round(share, 6), int(share >= 0.5)]
            for src, num, sector, _, share in results
        )
    if len(sys.argv) > 1:
        report(polygons, results, Path(sys.argv[1]))
