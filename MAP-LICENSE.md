# Geographic data and attribution

## Vector map

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database in [map.js](game/map.js), [places.js](game/places.js), [guide.js](game/guide.js), [arrivals.js](game/arrivals.js), [corridors.js](game/corridors.js), [facade-data.js](game/facade-data.js) and [region.js](game/region.js) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The source is the [Geofabrik Venezuela extract](https://download.geofabrik.de/south-america/venezuela.html).

The exterior survey retains only use, six-digit wall and roof colours, selected materials and compound membership. [Field notes](docs/facades.md) link to public reference pages. No real estate images, contact details or listing text are included in the game.

The export selects roads, water, land use and building outlines, simplifies shapes, projects coordinates onto a local grid, rounds positions and estimates missing widths and heights. It uses published height or floor counts when available. The playable rectangle spans 19.6 km east to west and 15.1 km north to south. Public place names come from the same extract. Business signs are matched to containing polygons where possible. Their position on a particular wall is approximate.

The [six site database](game/grounds-data.js) uses projected OSM ways and the Orinokia Mall multipolygon. It is covered by the same ODbL terms. Run `python3 tools/grounds.py ../venezuela.osm.pbf` after generating `game/map.js` from the same extract. The importer reads `../data.ndjson` and uses the road widths in the game to leave crossing gaps. See [the site notes](docs/grounds.md) for source IDs and limitations.

## Alta Vista

The [district profiles](game/district-data.js), the projected boundaries and both audit inventories are distributed as part of the ODbL 1.0 database. © OpenStreetMap contributors. The supplementary outlines carry the Microsoft notice below. Source identifiers, geometric transformations, coverage rules and gaps appear in the [district notes](docs/alta-vista.md).

[Google Research, Open Buildings 2.5D Temporal v1](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1), 2023, used under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The importer reprojects the height and presence bands, tests roof support and computes a median per footprint. Contains modified Copernicus Sentinel data 2017–2026. Thirty-six Sentinel-2 scenes provide a coarse colour cue on roofs with enough coverage.

## Schools and city heights

The [education parcel matches](game/education-data.js) and [height corrections](game/height-data.js) form part of the same ODbL 1.0 database, with contributions from OpenStreetMap and Google Research Open Buildings 2.5D Temporal v1 (2023). The supplementary building inventory retains the Microsoft licence below. [Campus notes](docs/campuses.md) list the source pages, site-specific estimates and generation commands. Web photographs were consulted for architectural details and are not bundled with the game.

## Additional building outlines

[Google Research Open Buildings V3](https://sites.research.google/gr/open-buildings/) contributes 11,747 approximate roof outlines to [the additional layer](game/rooflines.js). The project uses the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) option. This layer and its decoder are embedded in the downloadable HTML. The [importer](tools/rooflines.py) fits oriented rectangles to the detections. Heights, finishes and roof type are estimates.

To reproduce the layer, download [cell 8dd](https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_4_gzip/8dd_buildings.csv.gz) with SHA-256 `2c6a89401aac11dc123449cb3ec65ac8fd3edbcc172be0390f65a4167716a96e`. With the other generated game layers present, run `python3 tools/rooflines.py ../8dd_buildings.csv.gz game/rooflines.js` from the repository root. The recorded build used Python 3.10, NumPy 2.1.3 and Shapely 2.1.2 with Node.js. The importer excludes existing geometry, surveyed areas and transport corridors, then rechecks intersections after quantization.

The seasonal shoreline details use the same 2024 Copernicus Sentinel image already bundled as `game/textures/terrain.webp`. Rebuilding those classifications requires Pillow with WebP support and NumPy. The shoreline material is visual. Water collisions follow the original mapped banks.

[Street details](game/streetscape-data.js) belong to the same ODbL database. © OpenStreetMap contributors. The importer estimates the orientation of 15 ball fields, retains 58 railway traces, infers 1,010 industrial frontage segments and reads building part colours and heights for 34 apartment blocks in Unare. The inferred segments and placements are approximate.

The [supplementary layer](game/infill.js) uses [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), [CDLA Permissive 2.0](game/CDLA.txt). The [web notices](https://inojosacs.github.io/wayana/licenses.txt) include the agreement. The source is [Venezuela quadkey 032320310](https://bfppub.z5.web.core.windows.net/2026-11-12/global-buildings.geojsonl/RegionName=Venezuela/quadkey=032320310/part-00096-4b4e6876-7466-49a9-940f-834dab87ccde.c000.csv.gz) from the 2026-11-12 export. Its compressed SHA-256 digest is `d159b070e3ea7cec93b5d9a838d1094e3d0a81b74080ebe147201bc688ef90ff`.

[The import](tools/infill.py) limits the new geometry to 7.25 × 5.04 km around the central districts, reprojects and simplifies the polygons, and excludes overlaps with existing outlines, roads, water, parks, lots and selected campus grounds. Larger detections take precedence over intersecting smaller ones. It encodes closed rings using decimetre offsets. The 7,804 retained polygons bring the total to 33,676. The detections can include garages, sheds or false positives. Heights in this layer are area-based estimates of 4, 6 or 8 metres. The game uses the same polygons for collisions, street geometry and aerial selection.

[Western and southern districts](game/outskirts.js) use 21,657 additional detections from the same Microsoft tile under CDLA Permissive 2.0. [The second pass](tools/outskirts.py) excludes conflicts, simplifies outlines and stores half-metre deltas with estimated heights of 4, 6, 8 or 10 m. It brings the total after district corrections to 55,549 records. Keep the load order stable as landmark references depend on earlier indices.

[Neighbourhood sections](game/neighbourhoods.js) use the same Microsoft quadkey 032320310 under [CDLA Permissive 2.0](game/CDLA.txt). The [importer](tools/city_coverage.py) clips detections against existing OpenStreetMap, Microsoft and Google Open Buildings layers and protected areas. After the original 8,717 sections and four hand-built classroom wings, the second pass adds 1,835 Microsoft sections and seven small OpenStreetMap structures. Google Research Open Buildings Temporal v1 (2023) supplies presence and height estimates. © OpenStreetMap contributors and Google Research under ODbL 1.0. The file includes palette estimates derived from 36 modified Copernicus Sentinel-2 scenes, 2017–2026. The [audit and build instructions](docs/neighbourhoods.md) describe the selection and measurement. The existing ODbL attribution and source offers apply to the combined database.

Save the linked tile as `../pzo.geojsonl.gz` and run `python3 tools/infill.py ../pzo.geojsonl.gz` from the repository after any change to `game/map.js`. With Shapely 2.1.2 and the checked-in base map, `game/infill.js` has SHA-256 digest `eb0a0f5c7163c23b7d7e2a021883317ba520572abac0f10a6df1b68ddf8feb3b`.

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
python3 tools/infill.py ../pzo.geojsonl.gz
# Rebuild the district against the new block order. See the district notes
# for the raster inputs required by this offline import.
python3 tools/district.py
python3 tools/outskirts.py ../pzo.geojsonl.gz game/outskirts.js
python3 tools/streetscape.py ../data.ndjson game/streetscape-data.js
# With the rooflines and grounds described above in place, reuse or prepare
# the two-metre city grid and 36 Sentinel-2 scenes. These two steps need GDAL.
python3 tools/height_grid.py --city
python3 tools/scenes.py
python3 tools/city_coverage.py ../pzo.geojsonl.gz --generate
python3 tools/education.py ../data.ndjson
python3 tools/facade_survey.py ../data.ndjson
python3 tools/city_heights.py ../data.ndjson
npm run check
python3 tools/coverage.py
python3 tools/city_coverage.py ../pzo.geojsonl.gz --audit ../data.ndjson
```

The separate imagery pipeline needs network access. Reproject the pinned scene with GDAL built with WebP and remote TIFF support. The catalogue command independently refreshes metadata and can return newer acquisitions.

```sh
sh tools/terrain.sh
python3 tools/catalogue.py docs/scenes.csv
```

[Visual references and material provenance](docs/art-direction.md) document where the design uses interpretation. The simulation is unsuitable for real navigation.

## Villa Latina and avenue façades

The [Villa Latina geometry](docs/villa-latina-geometry.md) uses the same sources listed above. The [five street sections](game/villa-roads.js) and [plaza positions](game/villa-plaza.js) come from © OpenStreetMap contributors under ODbL 1.0. Positions were projected using the same origin and rounded to 0.1 m. The [street comparisons](docs/avenidas.md) link to the photographs and credit their authors. The game draws its own meshes and uses its own gameplay captures for the public guide. No source photography is embedded in the game.

## Residential streets and street furniture

The [residential roads](game/residential-roads.js) and [street fixtures](game/streetside-data.js) use the Geofabrik extract above, © OpenStreetMap contributors, ODbL 1.0. The [street survey](docs/residential-roads.md) documents the 1,127 mapped ways and 808 adjustments to generated footprints from Microsoft and Google. The data licenses above apply to the respective layers.

Run `python3 tools/streetside.py ../venezuela.osm.pbf --write` after generating the street network. The importer keeps 1,631 tree locations, 355 gates and five benches. It aligns entrances to the road and skips obstacles. Gate widths, open leaves, raised barriers and plant heights are visual estimates. The game does not establish public access.
