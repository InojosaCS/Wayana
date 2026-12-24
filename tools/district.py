"""Join the Alta Vista scene to OSM buildings, MS detections and Open Buildings.

All geometric tests use the game's local metre grid. No map service is called
by this script or by the game. See docs/alta-vista.md for data preparation.
"""

import csv
import gzip
import json
import math
from pathlib import Path

import numpy as np
import shapely as sh
from infill import points
from reference_tiles import raster
from shapely.ops import nearest_points

DISTRICTS = {
    name: sh.Polygon(coords)
    for name, coords in json.loads(
        Path("docs/alta-vista-boundary.json").read_text()
    ).values()
}
REGION = sh.union_all(list(DISTRICTS.values()))
WINDOW = REGION.buffer(180).envelope
HEIGHTS = np.memmap(
    "../heights/district.bin", dtype="<f4", mode="r", shape=(2, 2500, 3900)
)


def sector(poly):
    p = poly.representative_point()
    return next(
        (name for name, geom in list(DISTRICTS.items())[1:] if geom.covers(p)),
        "Alta Vista",
    )


def projection(lon, lat):
    return round((lon + 62.73) * 110163, 1), round((8.296 - lat) * 110595, 1)


def within(p):
    return REGION.covers(p.representative_point())


def height_sample(g):
    """Median over roof pixels. Do not treat 1 m samples as independent observations."""
    l, t, r, b = g.bounds
    z, x = np.mgrid[math.floor(t) : math.ceil(b), math.floor(l) : math.ceil(r)]
    mask = sh.contains_xy(g, x + 0.5, z + 0.5)
    h, p = HEIGHTS[:, z[mask] + 1100, x[mask] + 2400]
    valid = (h > 0) & (p >= 0.5)
    if valid.sum() < 16:
        return 0, 0
    return float(np.median(h[valid])), float(np.mean(valid))


def orthos():
    # Use only this district's window, in chronological-independent order.
    images = [
        raster(path)[990:1240, 1060:1450].copy()
        for path in sorted(Path("../survey").glob("S2*.tif"))
    ]
    assert len(images) == 36
    return np.stack(images)


def roof_sample(g, images):
    """Sample the most interior 10 m cell across dates. Use hue as a palette cue only."""
    l, t, r, b = g.bounds
    cover, x, z = max(
        (g.intersection(sh.box(i, j, i + 10, j + 10)).area, i, j)
        for i in range(math.floor(l / 10) * 10, math.ceil(r / 10) * 10, 10)
        for j in range(math.floor(t / 10) * 10, math.ceil(b / 10) * 10, 10)
    )
    samples = images[:, z // 10 + 110, x // 10 + 240].astype(float)
    valid = samples[
        (samples.min(axis=1) < 222)
        & (samples.max(axis=1) > 48)
        & (samples.min(axis=1) > 4)
    ]
    if len(valid) < 6 or cover < 50:
        return 0, round(cover, 2), len(valid)
    red, green, blue = np.median(valid, axis=0)
    # A stylized roof palette. Do not carry vegetation or hard shadows into paint.
    color = (
        0xC15839
        if red > blue * 1.31 and red > green * 1.15
        else 0xDC8656
        if red > blue * 1.16 and red > green * 1.06
        else 0x92B0BB
        if blue > red * 1.14
        else 0xE6DED1
        if red + green + blue > 405
        else 0xB4B1A6
    )
    return color, round(cover, 2), len(valid)


def game_data():
    doc = json.loads(
        Path("game/map.js").read_text().split("const city=")[1].strip().rstrip(";")
    )
    old = len(doc["blocks"])
    supplement = json.loads(
        Path("game/infill.js").read_text().split(" of ")[1].split(") {")[0]
    )
    for h, x, z, *o in supplement:
        doc["blocks"].append(
            [
                h,
                0,
                [
                    x / 10,
                    z / 10,
                    *[(v + (z if k % 2 else x)) / 10 for k, v in enumerate(o)],
                    x / 10,
                    z / 10,
                ],
            ]
        )
    return doc, old


def nearby(p):
    return WINDOW.contains(sh.Point(*p))


def load_sites(doc):
    sites = {}
    for n, (_, _, p) in enumerate(doc["blocks"]):
        if nearby(p[:2]):
            shape = sh.Polygon(points(p)).buffer(0)
            if not shape.is_empty:
                sites[n] = shape
    return sites


def sources():
    ways = []
    detections = []
    with open("../data.ndjson") as rows:
        for line in rows:
            num, t, p = json.loads(line)
            if (
                not num
                or len(p) < 4
                or p[0] != p[-1]
                or not ("building" in t or "building:part" in t)
            ):
                continue
            if not nearby(projection(*p[0])):
                continue
            g = sh.Polygon([projection(*v) for v in p]).buffer(0)
            if g.area:
                ways.append((g, num, t))
    with gzip.open("../pzo.geojsonl.gz") as rows:
        for line in rows:
            geo = json.loads(line)["geometry"]
            if geo["type"] != "Polygon":
                continue
            p = geo["coordinates"][0]
            if not nearby(projection(*p[0])):
                continue
            g = sh.Polygon([projection(*v) for v in p]).buffer(0)
            if g.area and within(g):
                detections.append(g)
    return ways, detections


def union_near(tree, poly):
    return sh.union_all(tree.geometries[tree.query(poly, predicate="intersects")])


def intersect_ratio(tree, poly):
    return poly.intersection(union_near(tree, poly)).area / poly.area


def recover(doc, sites, detections, ways):
    """Keep the corroborated remainder of a detection, not a box around it."""
    fixed = sh.STRtree(list(sites.values()))
    forbidden = [geom.buffer(0.48) for geom in sites.values()]
    forbidden.extend(
        sh.LineString(points(p)).buffer(w / 2 + 0.65, quad_segs=2)
        for _, w, _, p in doc["roads"]
    )
    forbidden.extend(sh.Polygon(points(p)).buffer(0) for k, p in doc["areas"] if k <= 3)
    forbidden.extend(
        sh.Polygon(points(w[0]), [points(r) for r in w[1:]]).buffer(0)
        for w in doc["water"]
    )
    forbidden.extend(
        [
            sh.box(-952, 271, -742, 425),
            sh.box(-110, -121, 68, 125),
            sh.box(715, -1040, 872, -875),
        ]
    )
    reserved = sh.STRtree(forbidden)
    accepted = []
    # The citywide importer drops shells under 14 square metres. Restore
    # standalone kiosks unless a mapped path, site or building occupies them.
    for g, _, t in ways:
        if not (
            t.get("building") in ("shed", "retail", "yes")
            and g.geom_type == "Polygon"
            and 2 < g.area < 14
            and within(g)
        ):
            continue
        if reserved.query(g, predicate="intersects").size:
            continue
        accepted.append(g)
        sites[len(doc["blocks"])] = g
        doc["blocks"].append([3, 0, [v for xy in g.exterior.coords for v in xy]])
    for s in sorted(detections, key=lambda g: (-g.area, g.bounds)):
        if intersect_ratio(fixed, s) >= 0.5:
            continue
        remaining = s.difference(union_near(reserved, s))
        for earlier in accepted:
            if earlier.distance(remaining) < 0.45:
                remaining = remaining.difference(earlier.buffer(0.45))
        for piece in sh.get_parts(remaining):
            if piece.area < 20 or piece.geom_type != "Polygon" or piece.interiors:
                continue
            shape = sh.set_precision(piece.simplify(0.28), 0.1)
            if (
                shape.geom_type != "Polygon"
                or shape.area < 20
                or shape.area / shape.length**2 < 0.011
                or not within(shape)
            ):
                continue
            if fixed.query(shape, predicate="intersects").size:
                continue
            _, p = height_sample(shape)
            if p < 0.25:
                continue
            accepted.append(shape)
            sites[len(doc["blocks"])] = shape
            doc["blocks"].append(
                [
                    6 if shape.area > 300 else 4,
                    0,
                    [v for xy in shape.exterior.coords for v in xy],
                ]
            )
    return accepted


def associate(sites, ways):
    index = sh.STRtree(list(sites.values()))
    ids = list(sites)
    matches = {n: [] for n in sites}
    for g, num, t in ways:
        if t.get("building") in ("roof", "no", "carport"):
            continue
        candidates = index.query(g, predicate="intersects")

        # Prefer a matching standalone part over an enclosing parent in a tie.
        def rank(k, g=g, t=t):
            shell = sites[ids[k]]
            overlap = shell.intersection(g).area
            return (
                overlap / (g.area if "building:part" in t else max(shell.area, g.area)),
                overlap / max(g.area, shell.area),
                ids[k],
            )

        score, _, n = max(map(rank, candidates), default=(0, 0, None))
        if score > 0.54:
            matches[n].append((g, num, t))
    return matches


def write_audit(ways, detections, sites, initial):
    osm = [
        (num, g)
        for g, num, t in ways
        if t.get("building") not in (None, "no", "roof", "carport") and within(g)
    ]
    # Preserve the exact evaluation set, including misses. The release
    # check should run without re-downloading Venezuela or the height tiles.
    snapshot = {"OSM": osm, "Microsoft": list(enumerate(detections))}
    Path("docs/alta-vista-sources.json").write_text(
        compact(
            {
                label: [
                    [i, sector(g), sh.to_wkb(g, hex=True, byte_order=1)]
                    for i, g in shapes
                ]
                for label, shapes in snapshot.items()
            }
        )
        + "\n"
    )
    rows = []
    before = sh.STRtree([g for n, g in sites.items() if n < initial])
    after = sh.STRtree(list(sites.values()))
    for name, polys in snapshot.items():
        fractions = []
        for num, g in polys:
            a = intersect_ratio(before, g)
            b = intersect_ratio(after, g)
            fractions.append((a, b, g.area))
            rows.append(
                [
                    name,
                    num,
                    sector(g),
                    round(g.centroid.x, 1),
                    round(g.centroid.y, 1),
                    round(g.area, 1),
                    round(a, 6),
                    round(b, 6),
                    int(b >= 0.5),
                ]
            )
        a, b, area = np.array(fractions).T
        print(
            name, len(area), sum(a >= 0.5), sum(b >= 0.5), np.average(b, weights=area)
        )
    with open("docs/alta-vista-overlap.csv", "w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(
            ["source", "id", "sector", "x", "z", "sqm", "before", "after", "covered"]
        )
        w.writerows(rows)


def main():
    data, osm_count = game_data()
    initial = len(data["blocks"])
    sites = load_sites(data)
    ways, detections = sources()
    added = recover(data, sites, detections, ways)
    print(len(added), "recovered")
    write_audit(ways, detections, sites, initial)
    selection = {n: g for n, g in sites.items() if within(g)}
    export(data, selection, associate(selection, ways), initial, osm_count)


def entrance(g, p, roads, buildings):
    """Prefer long walls with clear sightlines to a nearby street over party walls."""
    v = points(p)

    def cost(i):
        a, b = v[i : i + 2]
        edge = sh.LineString([a, b])
        mid = edge.centroid
        road = roads.geometries[roads.nearest(mid)]
        end = nearest_points(mid, road)[1]
        ray = sh.LineString([mid, end])
        # A short edge can face a recess or the next apartment block.
        # Penalise entrances that have no room for the player and camera.
        dx, dz = b[1] - a[1], a[0] - b[0]
        norm = max(0.01, edge.length)
        if g.covers(sh.Point(mid.x + dx * 0.16 / norm, mid.y + dz * 0.16 / norm)):
            norm = -norm
        line = sh.LineString(
            [(mid.x + dx * d / norm, mid.y + dz * d / norm) for d in (0.3, 14)]
        )
        blocked = buildings.query(line, predicate="intersects").size
        return (
            ray.length
            + (95 if blocked else 0)
            + (70 if ray.intersection(g).length > 0.2 else 0)
            + 120 / max(0.1, edge.length)
            + (35 if edge.length < 7 else 0)
            - min(20, edge.length) * 0.35
        )

    return min(range(len(v) - 1), key=cost)


def number(t, key, default=0):
    try:
        return float(str(t.get(key, default)).split()[0])
    except ValueError:
        return default


def paint(t, key, default):
    color = t.get(key, "")
    if color.startswith("#") and len(color) == 7:
        return int(color[1:], 16)
    return default


def profile(t, height, sample=0):
    low = number(t, "min_height")
    levels = number(t, "building:levels")
    h = number(t, "height") or (levels * 3.2 + low if levels else height)
    wall = {"brick": 1, "glass": 2, "metal": 3}.get(t.get("building:material"), 0)
    color = paint(t, "building:colour", [0xEAD9BF, 0xC37049, 0x24658A, 0xC5C9BE][wall])
    finish = t.get("roof:material")
    roof = paint(
        t,
        "roof:colour",
        {
            "metal": 0xB5BCCC,
            "glass": 0x7EAABB,
            "roof_tiles": 0xC6522D,
            "concrete": 0xE3DBCB,
            "brick": 0xB65739,
        }.get(finish, sample or 0xE4D8C6),
    )
    slope = {
        "gabled": 1,
        "saltbox": 1,
        "skillion": 2,
        "hipped": 3,
        "pyramidal": 3,
        "round": 4,
        "dome": 5,
    }.get(t.get("roof:shape"), 0)
    if (
        "roof:shape" not in t
        and not finish
        and h < 8
        and (sample in (0xC15839, 0xDC8656) or t.get("building") == "house")
    ):
        slope = 1
    rise = (
        min(
            max(0, h - low - 0.25),
            number(t, "roof:height") or min(1.35, (h - low) * 0.22),
        )
        if slope
        else 0
    )
    # Integer decimetres for elevation, compass degrees for down-slope bearing.
    return (
        round(low * 10),
        round(h * 10),
        round(levels),
        wall,
        color,
        roof,
        slope,
        round(rise * 10),
        round(number(t, "roof:direction", -1)),
    )


def outline(g, anchor):
    return [
        round((v - anchor[j]) * 10)
        for xy in g.simplify(0.32).exterior.coords[:-1]
        for j, v in enumerate(xy)
    ]


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def export(doc, sites, matches, initial, osm_count):
    roads = sh.STRtree(
        [sh.LineString(points(p)) for _, w, _, p in doc["roads"] if w >= 4]
    )
    buildings = sh.STRtree(list(sites.values()))
    views = orthos()
    styles = {}

    def style(profile):
        return styles.setdefault(profile, len(styles))

    palette = {}
    extra, rows, log = [], [], []
    for n, g in sites.items():
        base, _, p = doc["blocks"][n]
        results = matches[n]
        master = max(
            results,
            key=lambda r: ("building" in r[2], r[0].area),
            default=(g, None, {}),
        )
        _, ident, t = master
        h, fraction = height_sample(g)
        roof, cover, dates = roof_sample(g, views)
        calibrated = h if fraction >= 0.5 else 0
        shell = profile(t, calibrated or base, roof)
        parts = []
        used = []
        # Do not overlap the hand-built Hotel Plaza Merú with a second tower.
        for geom, num, tags in results:
            if ident == 524144408 or num == ident or "building:part" not in tags:
                continue
            if geom.area < 2 or geom.geom_type != "Polygon" or geom.interiors:
                continue
            if not ("height" in tags or "building:levels" in tags):
                continue
            attrs = profile(tags, base, roof)
            if attrs[1] <= max(1, attrs[0]) or attrs[0] < 0:
                continue
            vertices = outline(geom, p[:2])
            if len(vertices) < 6:
                continue
            parts.append([style(attrs), *vertices])
            used.append((geom, num, attrs))
        # Use the broadest continuous podium layer for street-level trim.
        top = shell[1]
        if parts:
            podium = [a[1] for geom, _, a in used if geom.area > 0.55 * g.area]
            top = max(podium, default=min(42, max(a[1] for _, _, a in used)))
        name = t.get("name", "")
        # Face Calle Los Raudales at Grand Palms. The shortest approach
        # lands in a filled parking bay on the opposite side of the tower.
        # The north edge of Torre Guayana faces a narrow gap between
        # two low annexes. The west edge gives a clear view of the crown.
        edge = {1460872825: 0, 1456316687: 50}.get(
            ident, entrance(g, p, roads, buildings)
        )
        if n >= initial:
            x, z = (round(v * 10) for v in p[:2])
            extra.append(
                [x, z, *[round(v * 10) - (x, z)[i % 2] for i, v in enumerate(p[2:-2])]]
            )
        source = (
            "custom"
            if ident == 524144408
            else "parts"
            if parts
            else "height"
            if number(t, "height")
            else "levels"
            if number(t, "building:levels")
            else "estimate"
            if calibrated
            else "fallback"
        )
        use = t.get("building", t.get("building:part", ""))
        # Contiguous groups of low houses can be a single detected roof.
        kind = (
            1
            if use in ("house", "terrace") or (not use and g.area < 480)
            else 2
            if use == "apartments"
            else 3
            if use in ("office", "hotel")
            else 4
            if use in ("industrial", "service", "shed")
            else 5
            if not use and g.area >= 480 and shell[1] <= 79
            else 0
        )
        rows.append([n, style(shell), edge, kind, top, name or 0, *parts])
        log.append(
            [
                n,
                sector(g),
                ident or "",
                name,
                use,
                round(g.centroid.x, 1),
                round(g.centroid.y, 1),
                round(g.area, 1),
                "OSM" if n < osm_count or ident else "Microsoft",
                int(n >= initial),
                source,
                max((a[1] for _, _, a in used), default=shell[1]) / 10,
                round(h, 2),
                round(fraction, 4),
                cover,
                dates,
                f"{roof:06x}" if roof else "",
                len(parts),
                " ".join(str(k) for _, k, _ in used),
            ]
        )
    packed = []
    for row in styles:
        values = list(row)
        for k in [4, 5]:
            values[k] = palette.setdefault(values[k], len(palette))
        packed.append(values)
    with open("game/district-data.js", "w") as f:
        print(
            "// Alta Vista · © OpenStreetMap contributors · Microsoft · Google Open Buildings v1 · Sentinel-2 · see MAP-LICENSE.md",
            file=f,
        )
        for key, val in [
            ("districtInfill", extra),
            ("districtPalette", list(palette)),
            ("districtStyles", packed),
            ("districtSites", rows),
        ]:
            print(f"const {key}={compact(val)};", file=f)
    with open("docs/alta-vista.csv", "w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(
            [
                "block",
                "sector",
                "way",
                "name",
                "use",
                "x",
                "z",
                "sqm",
                "outline",
                "added",
                "vertical_source",
                "top_m",
                "model_m",
                "model_share",
                "cell_m2",
                "dates",
                "tint",
                "parts",
                "part_ids",
            ]
        )
        w.writerows(log)
    print(
        len(log),
        "footprints",
        len(styles),
        "profiles",
        sum(len(r) - 6 for r in rows),
        "parts",
    )


if __name__ == "__main__":
    main()
