"""Import baseball, rail, industrial and residential details from the OSM extracts.

Shore classification requires Pillow with WebP support and NumPy."""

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


def reedbeds(city):
    """Approximate emergent vegetation within OSM's high-water outlines.

    The game's own Sentinel terrain is ten metres per pixel. Green excess
    identifies reed beds, not navigability or an alternative riverbank.
    """
    import numpy as np
    from PIL import Image

    # OSM water polygons can include islands. Maintain those exclusions.
    extent = sh.box(-10800, -4500, 4210, 6500)
    masks = [sh.Polygon(points(w[0]), [points(p) for p in w[1:]]).buffer(0) for w in city["water"]]
    water = sh.union_all([p.intersection(extent) for p in masks if p.intersects(extent)])
    sh.prepare(water)
    roads = [
        edge.buffer(width / 2 + 5)
        for _, width, _, xy in city["roads"]
        if (edge := sh.LineString(points(xy))).intersects(water)
    ]
    water = water.difference(sh.union_all(roads))
    sh.prepare(water)
    with Image.open("game/textures/terrain.webp") as source:
        assert source.size == (2400, 2000)
        red, green, blue = np.asarray(source, dtype=np.int16).transpose(2, 0, 1)
    z, x = np.nonzero((green > red + 7) & (green > blue + 8) & (green > 28))
    x, z = x * 10 - 13000, z * 10 - 11000
    keep = sh.contains_xy(water, x + 5, z + 5)
    x, z = x[keep], z[keep]
    reeds = sh.coverage_union_all(sh.box(x, z, x + 10, z + 10))
    reeds = reeds.buffer(13, quad_segs=2).buffer(-13, quad_segs=2).intersection(water)
    for p in sh.get_parts(reeds):
        if p.area < 7400:
            continue
        ring = p.simplify(10.5).exterior
        yield ["reeds", [round(v) for pair in ring.coords for v in pair]]


def infrastructure(path):
    """Match road markings to both endpoints and import missing service geometry."""
    text = Path("game/map.js").read_text()
    city = json.loads(text.split("const city=", 1)[1].strip().removesuffix(";"))
    roads = {
        (n, *p[:2], *p[-2:]): i
        for i, (n, w, bridge, p) in enumerate(city["roads"])
        if w >= 7
    }
    grass = {
        tuple(p[:2]): i
        for i, (kind, p) in enumerate(city["areas"])
        if kind == 1
    }
    unmarked, medians, areas, lines = set(), set(), [], []
    for row in path.open():
        key, tags, nodes = json.loads(row)
        if len(nodes) < 2:
            continue
        x, z = nodes[0]
        if not (-62.85 < x < -62.68 and 8.23 < z < 8.345):
            continue
        land = tags.get("landuse")
        power = tags.get("power")
        plain = tags.get("lane_markings") == "no"
        if not (plain or land in ("grass", "construction", "brownfield")
                or power in ("substation", "line") or key == 846120583):
            continue
        trace = sh.LineString([((u + 62.73) * 110163, (8.296 - v) * 110595) for u, v in nodes])
        if not trace.intersects(REGION):
            continue
        p = coordinates(trace)
        if plain:
            i = roads.get((tags.get("name", ""), *p[:2], *p[-2:]))
            if i is not None:
                unmarked.add(i)
        elif land == "grass":
            i = grass.get(tuple(p[:2]))
            if i is not None:
                medians.add(i)
        elif power == "line":
            for part in sh.get_parts(trace.intersection(REGION)):
                if part.length > 30:
                    lines.append(coordinates(part.simplify(2).segmentize(140)))
        elif trace.is_closed:
            poly = sh.Polygon(trace).buffer(0)
            if poly.geom_type == "Polygon" and poly.area > 60:
                kind = "pier" if key == 846120583 else power or "earth"
                areas.append([kind, coordinates(poly.simplify(1.1).exterior)])
    areas.extend(reedbeds(city))
    return sorted(unmarked), sorted(medians), areas, lines


def write(items):
    return "[\n" + "".join("  " + json.dumps(row, separators=(",", ":")) + ",\n" for row in items) + "]"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    fields, rails, apartments = extract(args.source)
    yards = list(frontages())
    unmarked, medians, areas, power = infrastructure(args.source)
    args.destination.write_text(
        "// © OpenStreetMap contributors. ODbL 1.0. See tools/streetscape.py and MAP-LICENSE.md.\n"
        f"const ballFields = {write(fields)}\n"
        f"const railWays = {write(rails)}\n"
        f"const yardFrontages = {write(yards)}\n"
        f"const unareApartments = {write(apartments)}\n"
        f"const unmarkedIndices = {unmarked}\n"
        f"const grassIndices = {medians}\n"
        "// Shoreline vegetation contains modified Copernicus Sentinel data 2024.\n"
        f"const serviceParcels = {write(areas)}\n"
        f"const powerRoutes = {write(power)}\n"
    )
    print(len(unmarked), "unmarked roads,", len(medians), "grass areas,", len(areas),
          "land cover parcels,", len(power), "power routes")
    print(len(apartments), "apartment blocks,", len(fields), "diamonds and", len(rails), "railway polylines and", len(yards), "yard frontages")
