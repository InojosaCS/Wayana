"""Join exterior attributes from the local OSM extract to playable footprints.

Run after the neighbourhood import. Attribute joins and named compound tests
are offline. No addresses, listing images or third-party queries in the client.
"""
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

import shapely as sh

from education import inventory

# Only apply a compound's design to the buildings inside its actual polygon.
COMPOUNDS = {73422921: "nautica", 527323475: "guayana",
             527165495: "ventuari", 527165497: "ventuari",
             524804704: "rio", 524914900: "rio", 887012801: "olivos"}
USES = {"house", "apartments", "industrial", "commercial", "retail"}


def colour(value):
    if re.fullmatch(r"#[0-9a-fA-F]{6}", value):
        return int(value[1:], 16)


def attributes(tags):
    use = tags.get("building")
    wall = colour(tags.get("building:colour", ""))
    roof = colour(tags.get("roof:colour", ""))
    material = tags.get("building:material")
    return (use if use in USES else None, wall, roof,
            material if material in {"glass", "metal", "brick", "concrete"} else None)


def survey(stream, shapes):
    index = sh.STRtree(shapes)
    compounds = {}
    matches = {}
    for line in stream:
        key, tags, coords = json.loads(line)
        if not key or len(coords) < 4 or coords[0] != coords[-1]:
            continue
        compound = COMPOUNDS.get(key)
        if not compound and not (tags.get("building") or tags.get("building:part")):
            continue
        info = attributes(tags)
        if not compound and not any(info):
            continue
        shape = sh.Polygon([((x + 62.73) * 110163, (8.296 - y) * 110595)
                            for x, y in coords]).buffer(0)
        for i in map(int, index.query(shape)):
            f = shapes[i]
            if not f.area or not shape.area:
                continue
            overlap = f.intersection(shape).area
            if compound:
                if overlap >= 0.85 * f.area:
                    compounds[i] = compound
                continue
            # A colour on one minor extension cannot repaint a whole block.
            ratio = overlap / max(shape.area, f.area)
            if ratio >= 0.80 and (i not in matches or ratio > matches[i][0]):
                matches[i] = ratio, info

    groups = defaultdict(list)
    for i in sorted(matches.keys() | compounds.keys()):
        info = matches[i][1] if i in matches else (None,) * 4
        groups[(*info, compounds.get(i))].append(i)
    return groups


def main(path):
    shapes = [sh.Polygon(zip(p[::2], p[1::2])).buffer(0) if p else None for p in inventory()]
    with path.open() as source:
        groups = survey(source, shapes)
    rows = []
    counts = Counter()
    for (use, wall, roof, material, compound), ids in groups.items():
        counts[use or "other"] += len(ids)
        for k, value in (("wall", wall), ("roof", roof), ("material", material), ("compound", compound)):
            if value is not None:
                counts[k] += len(ids)
        # Store gaps within each repeated finish, preserving the block order.
        gaps = [ids[0]] + [b - a for a, b in zip(ids, ids[1:])]
        rows.append([use, wall, roof, material, compound, gaps])
    js = "// tools/facade_survey.py · © OpenStreetMap contributors (ODbL)\n"
    js += "const facadeSurvey = " + json.dumps(rows, separators=(",", ":")) + "\n"
    Path("game/facade-data.js").write_text(js)
    print(sum(map(len, groups.values())), "records,", len(js.encode()), "bytes", counts)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
