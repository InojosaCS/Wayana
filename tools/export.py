"""Build the local projected game database. See README for the OpenStreetMap license."""

import json
import re

import shapely as sh
from shapely.ops import transform


def project(x, y):
    return ((x + 62.73) * 110163, (8.296 - y) * 110595)


def pairs(p):
    # Keep the decimetre precision without paying two bytes per integral ordinate.
    values = (round(c, 1) for pt in p for c in pt)
    return [int(v) if v.is_integer() else v for v in values]


limits = (-10800, -8600, 8800, 6500)
box = sh.box(*limits)
areas = []
roads = []
blocks = []
water = []
details = []
shells = []


def parts(g):
    if g.geom_type == "Polygon":
        yield g
    elif hasattr(g, "geoms"):
        for item in g.geoms:
            yield from parts(item)


for line in open("../water.ndjson"):
    g = transform(project, sh.from_geojson(line)).intersection(box.buffer(700))
    for p in parts(g.simplify(3)):
        if p.area > 500:
            water.append(
                [pairs(p.exterior.coords)]
                + [pairs(b.coords) for b in p.interiors if sh.Polygon(b).area > 500]
            )
types = {
    "motorway": 14,
    "trunk": 13,
    "primary": 10,
    "secondary": 9,
    "tertiary": 8,
    "residential": 7,
    "unclassified": 7,
    "living_street": 5.5,
    "service": 4.8,
    "pedestrian": 3,
    "footway": 2.4,
    "path": 2,
    "track": 3,
    "steps": 2,
}


def num(t, d=0):
    try:
        return float(re.split("[ ;]", str(t))[0])
    except ValueError:
        return d


for line in open("../data.ndjson"):
    i, t, p = json.loads(line)
    if not i or len(p) < 2:
        continue
    x, y = project(*p[0])
    n = t.get("name", "")
    if not -13500 < x < 11600 or not -10300 < y < 9000:
        continue
    h = t.get("highway", "")
    if t.get("aeroway") in ["runway", "taxiway"]:
        h = t["aeroway"]
    if h and (h.split("_")[0] in types or h in ["runway", "taxiway"]):
        w = {"runway": 45, "taxiway": 18}.get(h, types.get(h, 5))
        if w >= 7:
            w = max(w, num(t.get("lanes")) * 3.35)
        line = sh.LineString([project(*a) for a in p]).simplify(0.5)
        if line.length < 1 or not box.intersects(line):
            continue
        roads.append(
            [
                n,
                round(w, 1),
                int(bool(t.get("bridge", "") and t["bridge"] != "no")),
                pairs(line.coords),
            ]
        )
    elif len(p) > 3 and p[0] == p[-1]:
        if (
            not limits[0] - 500 < x < limits[2] + 500
            or not limits[1] - 500 < y < limits[3] + 500
        ):
            continue
        b = t.get("building")
        if b and b not in ["roof", "no", "carport"] or t.get("building:part") == "yes":
            geom = sh.Polygon([project(*a) for a in p]).simplify(0.55)
            if geom.area < 14:
                continue
            height = num(t.get("height")) or num(t.get("building:levels")) * 3.2
            if not b:
                if height and not t.get("min_height"):
                    details.append((geom, height))
                continue
            shells.append(geom)
            if not height:
                height = (
                    30 + i % 7 * 3
                    if "torre" in n.lower()
                    else 6 + i % 8 * 3
                    if b in ("apartments", "office", "hotel")
                    or re.search("residencias|edificio", n, re.I)
                    else 8
                    if geom.area > 520
                    else (3.5 if i % 4 else 6.5)
                )
            category = (
                1
                if b
                in ("commercial", "industrial", "retail", "warehouse", "supermarket")
                or "C.C." in n
                else 0
            )
            blocks.append(
                [round(min(height, 85), 1), category, pairs(geom.exterior.coords)]
            )
        else:
            tpe = (
                t.get("landuse")
                or t.get("leisure")
                or t.get("natural")
                or t.get("amenity")
                or t.get("aeroway")
            )
            cat = {
                "park": 1,
                "garden": 1,
                "forest": 1,
                "wood": 1,
                "grass": 1,
                "scrub": 1,
                "pitch": 2,
                "stadium": 2,
                "parking": 3,
                "apron": 3,
                "industrial": 4,
                "residential": 5,
                "commercial": 5,
                "retail": 5,
                "school": 5,
                "hospital": 5,
            }.get(tpe)
            if cat:
                geom = sh.Polygon([project(*a) for a in p]).simplify(1.5)
                if geom.area > 50:
                    areas.append([cat, pairs(geom.exterior.coords)])
# Avoid coplanar faces where OSM contains both a building and detailed parts.
tree = sh.STRtree(shells)
for geom, height in details:
    idx = tree.query(geom.representative_point(), predicate="within")
    if len(idx):
        i = idx[0]
        if geom.area > shells[i].area * 0.09:
            blocks[i][0] = max(blocks[i][0], min(85, height))
    else:
        blocks.append([min(85, height), 0, pairs(geom.exterior.coords)])
print(len(roads), len(blocks), len(areas), len(water))
with open("game/map.js", "w") as f:
    print(
        "// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.\nconst city=",
        file=f,
    )
    json.dump(
        dict(
            bounds=limits,
            roads=roads,
            blocks=blocks,
            areas=sorted(areas, reverse=True),
            water=water,
        ),
        f,
        ensure_ascii=False,
        separators=(",", ":"),
    )
    print(";", file=f)
