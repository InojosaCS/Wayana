"""Rebuild the six landmark grounds in the same metric grid as map.js.

Run after tools/read.py and tools/export.py against the matching Geofabrik
extract. Site boundaries are evidence for the parcel only. Railings, curb
profiles and openings along those boundaries are a scenic interpretation.
"""

from collections import Counter
import json
from pathlib import Path
import sys

import osmium
import shapely as sh

SITES = {
    "loyola": 756056827,
    "ucab": 756054751,
    "orinokia": 20009350,  # multipolygon, four untagged outer ways
    "italo": 469671124,
    "costa": 881956676,
    "cachamay": 158105610,
}
MALL = {1461955051, 1461955047, 1461886323, 1461886322}


def project(x, y):
    return (x + 62.73) * 110163, (8.296 - y) * 110595


def pairs(points):
    return [round(c, 1) for pair in points for c in pair]


class Mall(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.children = []

    def way(self, way):
        if way.id in MALL:
            self.children.append([project(n.lon, n.lat) for n in way.nodes])


def load(source):
    mall = Mall()
    mall.apply_file(source, locations=True, idx="sparse_mem_array")
    geom = sh.line_merge(sh.MultiLineString(mall.children))
    if not sh.is_ring(geom):
        raise ValueError("Recheck Orinokia relation 20009350 against the extract")
    parcels = {SITES["orinokia"]: sh.Polygon(geom)}
    features = []
    for line in Path("../data.ndjson").open():
        w, tags, p = json.loads(line)
        if not w or len(p) < 2:
            continue
        kind = tags.get("leisure") or tags.get("barrier") or tags.get("aeroway")
        if tags.get("highway") == "steps":
            kind = "steps"
        if w in SITES.values():
            parcels[w] = sh.Polygon([project(*a) for a in p])
        elif kind in {"pitch", "swimming_pool", "track", "helipad", "fence", "handrail", "steps"}:
            shape = sh.LineString([project(*a) for a in p])
            features.append((w, kind, tags.get("sport", ""), shape))
    return parcels, features


def main(source):
    parcels, features = load(source)
    city = json.loads(Path("game/map.js").read_text().split("const city=")[1].strip().rstrip(";"))
    roads = [
        (sh.LineString(list(zip(p[::2], p[1::2]))), w)
        for _, w, _, p in city["roads"]
    ]
    tree = sh.STRtree([line for line, w in roads])
    grounds = {}
    for name, wid in SITES.items():
        parcel = parcels[wid]
        assert parcel.is_valid and parcel.area > 10000
        nearby = [roads[i] for i in tree.query(parcel.buffer(15), predicate="intersects")]
        # Leave space at mapped paths and service drives. No barriers in front
        # of the shared Loyola-UCAB edge or along the club's river frontage.
        edge = parcel.exterior
        if name == "ucab":
            edge = edge.difference(parcels[SITES["loyola"]].buffer(1))
        if name == "italo":
            p = list(edge.coords)
            edge = sh.LineString([p[-2], p[0], p[1], p[2]])
        if name == "loyola":
            edge = edge.difference(sh.Point(1878, -446).buffer(12))
        open_space = sh.union_all([r.buffer(w / 2 + 1.8) for r, w in nearby])
        runs = [pairs(a.coords) for a in sh.get_parts(edge.difference(open_space)) if a.length > 3]
        items = [
            [w, kind, sport, pairs(line.coords)]
            for w, kind, sport, line in features
            if parcel.covers(line.interpolate(0.5, normalized=True))
        ]
        grounds[name] = dict(id=wid, outline=pairs(parcel.exterior.coords), runs=runs, features=items)
        print(name, len(nearby), "roads and paths", len(runs), "runs", Counter(i[1] for i in items))
    data = json.dumps(grounds, ensure_ascii=False, separators=(",", ":"))
    Path("game/grounds-data.js").write_text(
        "// © OpenStreetMap contributors. ODbL 1.0. See tools/grounds.py and MAP-LICENSE.md.\n"
        "const grounds=" + data + "\n"
    )


if __name__ == "__main__":
    main(sys.argv[1])
