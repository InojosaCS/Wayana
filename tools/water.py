import sys

import osmium as o
import shapely

factory = o.geom.WKBFactory()
area = shapely.box(-62.86, 8.23, -62.63, 8.405)
with open(sys.argv[2], "w") as out:
    for a in (
        o.FileProcessor(sys.argv[1])
        .with_locations("sparse_mem_array")
        .with_areas()
        .with_filter(o.filter.EntityFilter(o.osm.AREA))
        .with_filter(
            o.filter.TagFilter(("natural", "water"), ("waterway", "riverbank"))
        )
    ):
        try:
            g = shapely.from_wkb(factory.create_multipolygon(a))
            if g.intersects(area):
                p = g.buffer(0).intersection(area).simplify(0.000035)
                if p.area > 1e-7:
                    print(shapely.to_geojson(p), file=out)
        except Exception as e:
            print(str(e)[:65])
