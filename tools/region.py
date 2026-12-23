"""Draw the adjoining river basins at overview zoom, leaving the playable grid unchanged."""

import json
import sys

import osmium as osm
import shapely as sh
from shapely.ops import transform

area = sh.box(-63.25, 7.84, -62.21, 8.75)
play = sh.box(-10800, -8600, 8800, 6500)
factory = osm.geom.WKBFactory()


def project(x, y):
    return ((x + 62.73) * 110163, (8.296 - y) * 110595)


def coords(ring):
    return [round(v) for pair in ring.coords for v in pair]


def polygons(g):
    if g.geom_type == "Polygon":
        yield g
    elif hasattr(g, "geoms"):
        for geom in g.geoms:
            yield from polygons(geom)


greens, rivers, urban, roads = [], [], [], []
tags = (
    ("natural", "water"),
    ("waterway", "riverbank"),
    ("natural", "wood"),
    ("landuse", "forest"),
    ("landuse", "residential"),
    ("landuse", "industrial"),
    ("landuse", "farmland"),
    ("natural", "scrub"),
    ("leisure", "park"),
)
features = (
    osm.FileProcessor(sys.argv[1])
    .with_locations("sparse_mem_array")
    .with_areas()
    .with_filter(osm.filter.EntityFilter(osm.osm.AREA))
    .with_filter(osm.filter.TagFilter(*tags))
)
for feature in features:
    try:
        geom = sh.from_wkb(factory.create_multipolygon(feature))
    except RuntimeError:
        continue
    if not geom.intersects(area):
        continue
    t = feature.tags
    is_water = t.get("natural") == "water" or t.get("waterway") == "riverbank"
    layer = (
        rivers
        if is_water
        else urban
        if t.get("landuse") in ("residential", "industrial")
        else greens
    )
    for poly in polygons(transform(project, geom.buffer(0).intersection(area))):
        if play.contains(poly) or poly.area < (18000 if is_water else 100000):
            continue
        p = poly.simplify(22 if is_water else 45)
        layer.append(
            [coords(p.exterior)]
            + [coords(r) for r in p.interiors if sh.Polygon(r).area > 40000]
        )

with open("../data.ndjson") as stream:
    for line in stream:
        _, t, p = json.loads(line)
        road = t.get("highway", "")
        if (
            road
            not in (
                "motorway",
                "primary",
                "trunk",
                "secondary",
                "tertiary",
                "residential",
            )
            or len(p) < 2
        ):
            continue
        geometry = sh.LineString([project(*point) for point in p])
        if play.contains(geometry):
            continue
        major = road not in ("tertiary", "residential")
        roads.append([int(major), coords(geometry.simplify(8))])

with open("game/region.js", "w") as out:
    print("// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.", file=out)
    print("const region={", file=out)
    for name, layer in [
        ("urban", urban),
        ("greens", greens),
        ("rivers", rivers),
        ("roads", roads),
    ]:
        print(name, len(layer))
        print(name + ":[", file=out)
        for item in layer:
            print(json.dumps(item, separators=(",", ":")) + ",", file=out)
        print("],", file=out)
    print("}", file=out)
