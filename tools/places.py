"""Export named public destinations and districts from the same OSM extract as export.py."""

import json
import re
from pathlib import Path

from shapely import Polygon


def category(t):
    amenity = t.get("amenity", "")
    building = t.get("building", "")
    shop = t.get("shop", "")
    if t.get("place") in ("suburb", "neighbourhood"):
        return "district"
    if t.get("aeroway") == "aerodrome":
        return "airport"
    if (
        amenity in ("hospital", "clinic", "pharmacy", "doctors")
        or building == "hospital"
    ):
        return "health"
    if (
        t.get("leisure") in ("garden", "park", "stadium", "sports_centre")
        or t.get("place") == "square"
    ):
        return "park"
    if shop in ("mall", "supermarket", "department_store") or amenity == "marketplace":
        return "market"
    if t.get("tourism") in ("hotel", "hostel", "motel") or building == "hotel":
        return "hotel"
    if amenity in ("college", "university", "school", "library") or building in (
        "university",
        "school",
    ):
        return "school"
    if (
        t.get("tourism") in ("museum", "artwork", "attraction", "gallery")
        or "historic" in t
    ):
        return "culture"
    if amenity in (
        "bank",
        "townhall",
        "courthouse",
        "theatre",
        "cinema",
        "police",
        "bus_station",
        "place_of_worship",
        "fuel",
    ):
        return "civic"
    if (
        amenity in ("restaurant", "fast_food", "cafe", "ice_cream", "bar")
        or shop == "bakery"
    ):
        return "food"
    if shop and shop not in ("vacant", "no"):
        return "shop"
    if building in (
        "commercial",
        "retail",
        "office",
        "apartments",
        "industrial",
        "public",
    ) or t.get("office"):
        return "building"


def extract():
    for line in Path("../data.ndjson").open():
        _, tags, points = json.loads(line)
        name = " ".join(tags.get("name", "").split())
        if not points or not 2 < len(name) <= 75 or "highway" in tags:
            continue
        kind = category(tags)
        if (
            not kind
            or tags.get("access") == "private"
            or re.search(r"[<>@]|\d{7}", name)
        ):
            continue
        if len(points) > 3 and points[0] == points[-1]:
            poly = Polygon(points)
            point = poly.centroid
            if not poly.contains(point):
                point = poly.representative_point()
            lon, lat = point.coords[0]
        else:
            lon, lat = points[0]
        x = round((lon + 62.73) * 110163)
        z = round((8.296 - lat) * 110595)
        if -10800 <= x <= 8800 and -8600 <= z <= 6500:
            yield (name, x, z, kind)


if __name__ == "__main__":
    records = sorted(set(extract()))
    with Path("game/places.js").open("w") as out:
        print(
            "// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.", file=out
        )
        print("const landmarks=[", file=out)
        for item in records:
            print(
                json.dumps(item, ensure_ascii=False, separators=(",", ":")) + ",",
                file=out,
            )
        print("]", file=out)
    print(len(records), "named places")
