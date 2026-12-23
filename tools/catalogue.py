"""Index Copernicus Sentinel-2 L2A scenes that intersect central Ciudad Guayana."""
import csv
import json
import sys
from pathlib import Path
from urllib.request import urlopen

ENDPOINT = "https://earth-search.aws.element84.com/v1/search"
QUERY = "?collections=sentinel-2-l2a&bbox=-62.76,8.27,-62.68,8.32&limit=100"
FIELDS = ""


def query():
    url = ENDPOINT + QUERY + FIELDS.replace("+", "%2B")
    scenes = {}
    while url:
        with urlopen(url, timeout=60) as response:
            result = json.load(response)
        for feature in result["features"]:
            scene = feature["id"]
            west, south, east, north = feature["bbox"]
            if not (west < -62.73 < east and south < 8.296 < north):
                continue
            coverage = west < -62.835 and east > -62.645
            cloud = round(feature["properties"].get("eo:cloud_cover", 100), 3)
            scenes[scene] = (cloud, coverage, feature["assets"]["visual"]["href"])
        print(len(scenes), "scenes", flush=True)
        url = next((link["href"] for link in result["links"] if link["rel"] == "next"), None)
        if url and not url.startswith(ENDPOINT):
            raise ValueError("Unexpected pagination origin")
    return scenes


if __name__ == "__main__":
    items = query()
    with Path(sys.argv[1]).open("w", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["scene", "tile_cloud_percent", "full_width", "true_colour"])
        for key, values in sorted(items.items(), key=lambda pair: pair[1][0]):
            writer.writerow([key, *values])

