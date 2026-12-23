import json
import sys

import osmium as osm

f = open(sys.argv[2], "w")


class Read(osm.SimpleHandler):
    def node(self, n):
        x, y = n.location.lon, n.location.lat
        if -62.85 < x < -62.56 and 8.19 < y < 8.39 and n.tags.get("name"):
            print(json.dumps([0, dict(n.tags), [[x, y]]], ensure_ascii=False), file=f)

    def way(self, w):
        if not w.nodes or not w.tags:
            return
        n = w.nodes[0]
        if not n.location.valid():
            return
        if -63.04 < n.lon < -62.4 and 8.08 < n.lat < 8.54:
            print(
                json.dumps(
                    [
                        w.id,
                        dict(w.tags),
                        [[n.lon, n.lat] for n in w.nodes if n.location.valid()],
                    ],
                    ensure_ascii=False,
                ),
                file=f,
            )


Read().apply_file(sys.argv[1], locations=True, idx="sparse_mem_array")
