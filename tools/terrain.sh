#!/bin/sh
# Transform the Sentinel-2 true-colour raster to the game's equirectangular grid.
set -eu
scene=${1:-https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/20/P/NQ/2024/11/S2A_20PNQ_20241101_0_L2A/TCI.tif}
out=${2:-game/textures/terrain.webp}
export GDAL_DISABLE_READDIR_ON_OPEN=EMPTY_DIR
export CPL_VSIL_CURL_ALLOWED_EXTENSIONS=.tif
# x=-13000..11000, z=-11000..9000. Each texel represents 10 m.
gdalwarp -overwrite -q -of WEBP -co QUALITY=92 -r bilinear -t_srs EPSG:4326 \
  -te -62.848006953 8.214621999 -62.630147963 8.395462001 -ts 2400 2000 "/vsicurl/$scene" "$out"
