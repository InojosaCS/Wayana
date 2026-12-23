# Puerto Ordaz location notebook

Open `References/index.html` after extracting `Puerto-Ordaz-References.zip` from the [private release](https://github.com/InojosaCS/puerto-ordaz/releases/tag/v0.7.0). Select a location and click a thumbnail to enlarge it. The captions open the source records. The game runs independently of this notebook.

## Selection

The [100-place guide](../game/guide.js) is an editorial selection, with priority given to the user's six requests, recurring visitor destinations, local institutions and buildings that identify an avenue. There is no measured popularity ranking. Sources include the [Alta Vista visitor guide](https://www.hotelplazameru.com/news/tips-viaje-aprovechar-visita-alta-vista-hotel-plaza-meru), [VeneTrips](https://www.venetrips.com/puerto-ordaz), [Viajes Ordaz](https://www.viajesordaz.com/destino/ciudad-guayana/), and the [local OSM extract](../MAP-LICENSE.md). Some entries are parts of larger destinations, including the university library and two Costa América businesses. The coordinates mark the approximate site, which can be different from the street arrival.

## What the evidence supports

* Each site has 25 Sentinel-2 views on distinct acquisition dates from 2017 through 2026. Each crop covers 1.28 × 1.28 km at 10 m per pixel. Nearby sites overlap. Compare blocks, parks, river channels and road patterns. Facade reconstruction needs closer views. The brightness score reduces cloud cover, but haze, cloud, shadows and temporal changes remain.
* The [photo manifest](references.csv) contains 380 separate files from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Puerto_Ordaz) grouped under 28 destinations. Photos are selected by matching the series title against the destination, checking the CC0 metadata and excluding duplicate source hashes. Some are interiors or landscapes. The historical Hotel InterContinental Guayana series appears under Hotel Venetur Orinoco, following the [hotel name change](https://www.aporrea.org/internacionales/n159880.html).
* Photo references retain their individual source URLs and a digest of each thumbnail. Site-specific material choices are described in [art direction](art-direction.md). Most buildings use shared materials. The place directory is more extensive than the custom geometry.

## Reproduction

After building the base database, run `python3 tools/corridors.py ../venezuela.osm.pbf` using the same extract and intermediate `../data.ndjson`. Signed indices reference the ordered road array. Run `node tools/approaches.cjs` to rebuild candidate views. Keep the manually reviewed poses in `game/landmark-models.js`.

For the notebook, install GDAL with WebP support and NumPy. Run the following from the repository root with a copy of the release's `photos/` in `../References/`.

```sh
python3 tools/scenes.py
python3 tools/reference_tiles.py ../survey ../References/tiles
python3 tools/catalog.py ../References
```

The [scene list](scenes.csv) records the source rasters. The exporter reads the same 36 full-width scenes, scores brightness near each centre and writes 2,500 georeferenced selections plus a coverage CSV. The indexer verifies 25 dates per location and validates the thumbnails against the checked-in digests. Clear previously generated tiles before changing the selection.

Contains modified Copernicus Sentinel data 2017–2026. See the [Sentinel-2 archive](https://registry.opendata.aws/sentinel-2-l2a-cogs/), [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/) and [map attribution](../MAP-LICENSE.md).
