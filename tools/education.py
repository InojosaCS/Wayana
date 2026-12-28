"""Associate education parcels and school buildings with the shipped street grid.

Run python3 tools/education.py ../data.ndjson after updating any footprint layer.
Uses Node and Shapely 2. Keeps the spatial join out of the browser.
"""

import json
from pathlib import Path
import subprocess
import sys

import shapely as sh

SCHOOLS = {"school", "kindergarten", "college", "university"}
# These have dedicated models, including an entrance and sports areas.
SPECIAL = {756056827, 756054751, 681001873, 881731443, 887909913, 1460798189}


def inventory():
    files = ["map", "infill", "district-data", "district", "outskirts", "rooflines", "neighbourhoods", "villa-roads", "villa-latina", "streets"]
    source = "\n".join(Path(f"game/{f}.js").read_text() for f in files)
    source += """
process.stdout.write(JSON.stringify(city.blocks.map(([h, commercial, ring], i) => {
  const [l,t,r,b] = city.blocks[i].b
  return inPlayArea((l+r)/2,(t+b)/2) ? ring : null
})))
"""
    return json.loads(subprocess.check_output(["node"], input=source, text=True))


def parcels(source):
    for row in source:
        key, tags, points = json.loads(row)
        if not key or len(points) < 4 or points[0] != points[-1]:
            continue
        use = tags.get("amenity")
        if use not in SCHOOLS:
            use = tags.get("building")
        if use in SCHOOLS:
            polygon = sh.Polygon([((x + 62.73) * 110163, (8.296 - y) * 110595)
                                  for x, y in points]).buffer(0)
            yield key, use, polygon


def main(path):
    rings = inventory()
    shapes = [sh.Polygon(zip(p[::2], p[1::2])).buffer(0) if p else None for p in rings]
    tree = sh.STRtree(shapes)
    assigned = set()
    rows = []
    with path.open() as source:
        # Prefer an explicit campus to an individual school tag within it.
        areas = sorted(parcels(source), key=lambda a: (-a[2].area, a[0]))
    for key, use, parcel in areas:
        match = []
        for i in sorted(map(int, tree.query(parcel))):
            footprint = shapes[i]
            if i in assigned or footprint.area < 38:
                continue
            if footprint.intersection(parcel).area < 0.80 * footprint.area:
                continue
            assigned.add(i)
            match.append(i)
        if match and key not in SPECIAL:
            rows.append([key, int(use in {"university", "college"}), *match])
    header = ("// © OpenStreetMap contributors · ODbL 1.0 · see MAP-LICENSE.md\n"
              "// tools/education.py · OSM way, higher education flag, building indices\n")
    output = header + "const educationParcels = [\n"
    output += "".join(json.dumps(row, separators=(",", ":")) + ",\n" for row in sorted(rows))
    Path("game/education-data.js").write_text(output + "]\n")
    print(f"{len(rows)} sites, {sum(len(row) - 2 for row in rows)} building matches, "
          f"{sum(p is not None for p in rings)} active footprints checked")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
