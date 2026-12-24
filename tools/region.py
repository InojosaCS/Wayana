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


rivers = []
tags = (("natural", "water"), ("waterway", "riverbank"))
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
    for poly in polygons(transform(project, geom.buffer(0).intersection(area))):
        if play.contains(poly) or poly.area < 18000:
            continue
        p = poly.simplify(22)
        rivers.append(
            [coords(p.exterior)]
            + [coords(r) for r in p.interiors if sh.Polygon(r).area > 40000]
        )

with open("game/region.js", "w") as out:
    print("// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.", file=out)
    print("const region={\nrivers:[", file=out)
    for item in rivers:
        print(json.dumps(item, separators=(",", ":")) + ",", file=out)
    print("],\n}", file=out)
