"""Prepare Alta Vista's 2023 Open Buildings height and presence rasters.

Run independently of the game. Requires curl and GDAL >=3.7. Pixel (0, 0)
is the 1 m square beginning at (-2400, -1100) in city coordinates.
"""

import subprocess
from pathlib import Path

# S2 cell 8d, WGS84 / UTM zone 20N. Objects listed in the public manifest
# https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/8d_EPSG_32620_2023_06_30.json
TILES = [
    "8dc94_2023_06_30/tile_C-Gmmkz6cVE.tif",
    "8dc94_2023_06_30/tile_zUh3CXqVoP4.tif",
    "8dcbc_2023_06_30/tile_5-6py8XgJdw.tif",
    "8dcbc_2023_06_30/tile_6ErDxzl4vug.tif",
]
URL = "https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/"
ROOT = Path("../heights")


def prepare():
    ROOT.mkdir(exist_ok=True)
    paths = []
    for tile in TILES:
        path = ROOT / Path(tile).name
        if not path.exists():
            tmp = path.with_suffix(".tmp")
            subprocess.run(
                ["curl", "-fsSL", "--retry", "3", URL + tile, "-o", tmp], check=True
            )
            tmp.replace(path)
        paths.append(path)
    # Different UTM sheets overlap at the tile seam. Preserve nodata during the mosaic.
    extent = [
        -62.73 - 2400 / 110163,
        8.296 - 1400 / 110595,
        -62.73 + 1500 / 110163,
        8.296 + 1100 / 110595,
    ]
    subprocess.run(
        [
            "gdalwarp",
            "-q",
            "-overwrite",
            "-of",
            "ENVI",
            "-co",
            "INTERLEAVE=BSQ",
            "-b",
            "2",
            "-b",
            "3",
            "-ot",
            "Float32",
            "-r",
            "near",
            "-t_srs",
            "EPSG:4326",
            "-te",
            *map(str, extent),
            "-ts",
            "3900",
            "2500",
            "-srcnodata",
            "-99",
            "-dstnodata",
            "-99",
            *paths,
            ROOT / "district.bin",
        ],
        check=True,
    )


if __name__ == "__main__":
    prepare()
