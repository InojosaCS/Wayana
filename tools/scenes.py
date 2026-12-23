import concurrent.futures
import csv
import os
import pathlib
import subprocess

out = pathlib.Path("../survey")
out.mkdir(exist_ok=True)
os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"
os.environ["CPL_VSIL_CURL_ALLOWED_EXTENSIONS"] = ".tif"


def tile(r):
    key = r["scene"]
    dst = out / (key + ".tif")
    if dst.exists():
        return
    args = [
        "gdalwarp",
        "-q",
        "-overwrite",
        "-of",
        "GTiff",
        "-co",
        "COMPRESS=DEFLATE",
        "-t_srs",
        "EPSG:4326",
        "-te",
        "-62.848006953",
        "8.214621999",
        "-62.630147963",
        "8.395462001",
        "-ts",
        "2400",
        "2000",
        "/vsicurl/" + r["true_colour"],
        str(dst) + ".partial",
    ]
    try:
        res = subprocess.run(args, capture_output=True, text=True, timeout=120)
        if res.returncode:
            print(key, res.stderr[:175], flush=True)
        else:
            os.replace(str(dst) + ".partial", dst)
            print(key, dst.stat().st_size, flush=True)
    except Exception as e:
        print(key, str(e)[:140], flush=True)


rows = [r for r in csv.DictReader(open("docs/scenes.csv")) if r["full_width"] == "True"]
by_date = {r["scene"][9:17]: r for r in reversed(rows)}
rows = sorted(by_date.values(), key=lambda r: float(r["tile_cloud_percent"]))
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(tile, rows[:36]))
if any(not (out / (row["scene"] + ".tif")).exists() for row in rows[:36]):
    raise SystemExit("Incomplete scene set. Retry before running reference_tiles.py.")
