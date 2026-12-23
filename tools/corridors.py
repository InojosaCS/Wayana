"""Append sparse directional and transit details to the existing OSM grid."""

import json
import sys
from pathlib import Path

import osmium


class StreetNodes(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.stops = []
        self.signals = []
        self.crossings = []

    def node(self, n):
        if not n.tags:
            return
        h = n.tags.get("highway")
        if (
            h not in ("traffic_signals", "crossing", "bus_stop")
            and n.tags.get("public_transport") != "platform"
        ):
            return
        x = round((n.location.lon + 62.73) * 110163, 1)
        z = round((8.296 - n.location.lat) * 110595, 1)
        if not (-10800 < x < 8800 and -8600 < z < 6500):
            return
        if h == "traffic_signals":
            self.signals.append([x, z])
        elif h == "crossing":
            self.crossings.append([x, z])
        elif n.tags.get("railway") != "platform":
            self.stops.append([x, z])


def write(path):
    reader = StreetNodes()
    reader.apply_file(path)
    city = json.loads(
        Path("game/map.js").read_text().split("const city=")[1].strip().strip(";")
    )
    by_start = {}
    for i, (name, _, _, p) in enumerate(city["roads"]):
        by_start.setdefault((name, *p[:2], *p[-2:]), []).append(i)
    turns = []
    with open("../data.ndjson") as input:
        for row in input:
            i, t, coords = json.loads(row)
            if not i or not t.get("highway") or len(coords) < 2:
                continue
            flag = t.get(
                "oneway",
                "yes"
                if t.get("junction") == "roundabout" or t["highway"] == "motorway"
                else "",
            )
            if flag not in ("yes", "1", "true", "-1", "reverse"):
                continue
            key = (
                t.get("name", ""),
                *(
                    round(c, 1)
                    for x, y in (coords[0], coords[-1])
                    for c in ((x + 62.73) * 110163, (8.296 - y) * 110595)
                ),
            )
            for idx in by_start.get(key, []):
                turns.append(-(idx + 1) if flag in ("reverse", "-1") else idx + 1)
    with open("game/corridors.js", "w") as out:
        print(
            "// © OpenStreetMap contributors. See MAP-LICENSE.md. Signed, one-based way numbers.",
            file=out,
        )
        for name, data in [
            ("oneWay", sorted(set(turns))),
            ("signals", reader.signals),
            ("busStops", reader.stops),
            ("crossings", reader.crossings),
        ]:
            print(name, len(data))
            print(
                "const " + name + "=" + json.dumps(data, separators=(",", ":")) + ";",
                file=out,
            )


if __name__ == "__main__":
    write(sys.argv[1])
