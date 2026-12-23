# Geographic data and attribution

## Vector map

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database in [map.js](game/map.js), [places.js](game/places.js) and [region.js](game/region.js) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The source is the [Geofabrik Venezuela extract](https://download.geofabrik.de/south-america/venezuela.html).

The export selects roads, water, land use and building outlines, simplifies shapes, projects coordinates onto a local grid, rounds positions and estimates missing widths and heights. It uses published height or floor counts when available. The playable rectangle spans 19.6 km east to west and 15.1 km north to south. Public place names come from the same extract. Business signs are matched to containing polygons where possible. Their position on a particular wall is approximate.

## Satellite imagery

Contains modified Copernicus Sentinel data 2024. The two background textures come from the [Sentinel-2 Level-2A archive](https://registry.opendata.aws/sentinel-2-l2a-cogs/), observed 1 November 2024, [scene S2A_20PNQ_20241101_0_L2A](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/20/P/NQ/2024/11/S2A_20PNQ_20241101_0_L2A/TCI.tif). GDAL crops, reprojects and resamples the true-colour raster. The renderer adds local land cover, water, shadows, roads and structures. This is a historical base layer. The optional external map link loads separately.

| Asset | Ground coverage | Sampling |
| --- | --- | --- |
| [terrain.webp](game/textures/terrain.webp) | 24 × 20 km | 10 m per pixel |
| [regional.webp](game/textures/regional.webp) | 51.2 × 51.2 km | 32 m per pixel |

The [scene catalogue](docs/scenes.csv) contains 1,940 distinct scene records and true-colour links returned by [Earth Search](https://earth-search.aws.element84.com/v1/). The search filters bounding boxes around the city center. The cloud percentage describes a source tile. The width flag is a longitude coverage check. Five candidate previews were compared visually. One acquisition supplies both shipped layers. The catalogue is excluded from the game download.

## Regeneration

Normal builds use committed data. To refresh the vector map, use Python 3.10+, osmium 4.4.0 and Shapely 2.1.2. Place the Venezuela extract at `../venezuela.osm.pbf` in a dedicated parent directory. Run these commands from the repository root. They replace the generated files. A newer extract will change counts and may require updated access points.

```sh
python3 tools/read.py ../venezuela.osm.pbf ../data.ndjson
python3 tools/water.py ../venezuela.osm.pbf ../water.ndjson
python3 tools/export.py
python3 tools/places.py
python3 tools/region.py ../venezuela.osm.pbf
npm run check
```

The separate imagery pipeline needs network access. Reproject the pinned scene with GDAL built with WebP and remote TIFF support. The catalogue command independently refreshes metadata and can return newer acquisitions.

```sh
sh tools/terrain.sh
python3 tools/catalogue.py docs/scenes.csv
```

[Visual references and material provenance](docs/art-direction.md) document where the design uses interpretation. The simulation is unsuitable for real navigation.
