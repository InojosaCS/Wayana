"""Import baseball, rail, industrial and residential details from the OSM extracts."""

import argparse
import json
from pathlib import Path

import shapely as sh

from outskirts import exclusions, points

# From the diamond's narrow corner toward centre field in game coordinates.
# Home and the direction are estimates from the surveyed pitch perimeter.
# Ferrominera and Venalum have more detailed stadium models.
PLATES = {
    134888038: (309, 1688, 310, 1588),
    138185593: (2438, 1579, 2423, 1661),
    156338132: (600, 1330, 593, 1240),
    158102003: (-5988, 2605, -6043, 2533),
    158136505: (-4398, 3433, -4327, 3498),
    524801107: (-2183, 1906, -2125, 1856),
    524933186: (-2820, 1867, -2806, 1803),
    529254110: (-5940, 2437, -5937, 2508),
    532585606: (-9348, 5818, -9347, 5892),
    630765570: (3498, -1658, 3497, -1593),
    639944721: (4019, -2200, 4032, -2270),
    639944727: (4109, -2398, 4081, -2332),
    842061177: (2608, 1494, 2650, 1541),
    881451232: (1081, 2103, 1080, 2006),
    1457165111: (1443, -2667, 1501, -2672),
}
REGION = sh.box(-10810, -4490, 4210, 6500)


def coordinates(line):
    return [round(c, 1) for xy in line.coords for c in xy]


def extract(path):
    fields, rails, blocks, parts = [], [], [], []
    for line in path.open():
        key, tags, nodes = json.loads(line)
        apartment = tags.get("building:architecture") == "brutalist"
        part = tags.get("building:part") and tags.get("building:colour") and tags.get("height")
        if key not in PLATES and tags.get("railway") != "rail" and not (apartment or part):
            continue
        if len(nodes) < 2:
            continue
        trace = sh.LineString([((x + 62.73) * 110163, (8.296 - y) * 110595) for x, y in nodes])
        if apartment or part:
            poly = sh.Polygon(trace).buffer(0)
            if not poly.is_empty and -4300 < poly.centroid.x < -2200 and 1360 < poly.centroid.y < 3360:
                if apartment:
                    blocks.append(poly)
                else:
                    parts.append((tags, poly))
        elif key in PLATES:
            if not sh.Polygon(trace).contains(sh.Point(*PLATES[key][:2])):
                raise ValueError(f"Home plate outside OSM way {key}")
            fields.append([key, *PLATES[key], coordinates(trace)])
        elif not tags.get("tunnel") and trace.intersects(REGION):
            for part in sh.get_parts(trace.intersection(REGION)):
                if part.length > 9:
                    rails.append(coordinates(part.simplify(0.5)))
    assert {row[0] for row in fields} == PLATES.keys()
    return fields, rails, unare(blocks, parts)


def unare(blocks, parts):
    """Match the 34 Unare apartment envelopes to their largest tagged part.

    Small roof structures have their own min_height. They must not change
    the height assigned to the walls of the inhabited part of a block.
    """
    text = Path("game/map.js").read_text()
    city = json.loads(text.split("const city=", 1)[1].strip().removesuffix(";"))
    outlines = {
        i: sh.Polygon(points(p)).buffer(0)
        for i, (_, _, p) in enumerate(city["blocks"])
        if -4500 < p[0] < -1900 and 1200 < p[1] < 3500
    }
    centres = {i: shape.centroid for i, shape in outlines.items()}
    result = []
    for shape in blocks:
        centre = shape.centroid
        index = min(centres, key=lambda i: centre.distance(centres[i]))
        if centre.distance(centres[index]) > 0.5 or abs(outlines[index].area / shape.area - 1) > 0.02:
            raise ValueError("Cannot match Unare apartment footprint")
        tags, part = max(parts, key=lambda pair: pair[1].intersection(shape).area)
        if shape.intersection(part).area < shape.area * 0.7:
            raise ValueError("Tagged part does not cover the apartment footprint")
        result.append([index, int(tags["height"]), int(tags["building:colour"][1:], 16)])
    assert len({row[0] for row in result}) == 34
    return sorted(result)


def frontages():
    """Infer short wall runs from mapped industrial tracts and street edges.

    The walls are scenery. Leave a driveway between successive runs and
    exclude other roads, water, parks, mapped buildings and known approaches.
    """
    text = Path("game/map.js").read_text()
    city = json.loads(text.split("const city=", 1)[1].strip().removesuffix(";"))
    works = sh.union_all([
        sh.Polygon(points(p)).buffer(0)
        for kind, p in city["areas"]
        if kind == 4 and min(p[::2]) < -3400
    ])
    sh.prepare(works)
    masks = exclusions()
    for name, width, bridge, p in city["roads"]:
        if not name or bridge or not 6.5 <= width <= 9 or min(p[::2]) >= -3400:
            continue
        line = points(p)
        for (x, z), (u, v) in zip(line, line[1:]):
            length = ((u - x) ** 2 + (v - z) ** 2) ** 0.5
            if length < 49:
                continue
            dx, dz = (u - x) / length, (v - z) / length
            for side in (-1, 1):
                offset = side * (width / 2 + 4)
                # Six five-metre bays and an eight-metre drive opening.
                for station in range(9, int(length) - 38, 38):
                    a, b = x + dx * station - dz * offset, z + dz * station + dx * offset
                    edge = sh.LineString([(a, b), (a + 31.5 * dx, b + 31.5 * dz)])
                    if works.contains(edge) and not len(masks.query(edge, predicate="intersects")):
                        yield [*coordinates(edge), side]


def write(items):
    return "[\n" + "".join("  " + json.dumps(row) + ",\n" for row in items) + "]"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    fields, rails, apartments = extract(args.source)
    yards = list(frontages())
    args.destination.write_text(
        "// © OpenStreetMap contributors. ODbL 1.0. See tools/streetscape.py and MAP-LICENSE.md.\n"
        f"const ballFields = {write(fields)}\n"
        f"const railWays = {write(rails)}\n"
        f"const yardFrontages = {write(yards)}\n"
        f"const unareApartments = {write(apartments)}\n"
    )
    print(len(apartments), "apartment blocks,", len(fields), "diamonds and", len(rails), "railway polylines and", len(yards), "yard frontages")
