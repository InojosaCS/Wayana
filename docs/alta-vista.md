# Alta Vista building coverage

The two cameras share 1,079 footprints in a 3.85 km² study area. Version 0.9 recovers 210 outlines from the Microsoft layer and six small OpenStreetMap structures. The previous district contained 863 footprints. A complex, a row of connected homes or a detached building section can occupy one footprint.

[Rendered roof overlap](alta-vista-rendered.csv) · [Before and after collision outlines](alta-vista-overlap.csv) · [Building attributes and source IDs](alta-vista.csv)

## What counts

The [boundary snapshot](alta-vista-boundary.json) stores projected outer rings by OpenStreetMap relation ID. The area is the union of [Alta Vista](https://www.openstreetmap.org/relation/12490652) and [Alta Vista Sur](https://www.openstreetmap.org/relation/12487990), including the six northern sectors. A polygon belongs to the sector containing its interior representative point. Central Alta Vista is the remainder after removing the north and south.

An outline counts once when the union of the game's projected roof triangles covers **at least half its area**. For Hotel Plaza Merú the check uses the hand-built podium. Each source is evaluated separately. Both sources also informed construction, so this is a measure of agreement with the maps. It gives no independent estimate of the number of occupied buildings, the accuracy of every elevation or the percentage of photographed storefronts.

| Sector | In game | Added | OSM buildings covered | Microsoft detections covered |
| --- | ---: | ---: | ---: | ---: |
| Central | 359 | 32 | 245 / 253 | 151 / 236 |
| North | 116 | 20 | 49 / 50 | 82 / 117 |
| South | 604 | 164 | 195 / 195 | 485 / 542 |
| **Total** | **1,079** | **216** | **489 / 498 (98.2%)** | **718 / 895 (80.2%)** |

Version 0.14 retains all 1,079 records. The roof check now inspects 1,075 roofs, including the cathedral podium and the hotel podium. The three fountain beds at Plaza Monumental CVG and the Christmas tree at Plaza de la Navidad occupy four mapped outlines without roofs. Both source inventories still count those areas. The change reduces the number of matches by three in each inventory. The audit fails if any other roof disappears.

Weighting each outline by its area gives 99.55% overlap for OSM and 81.43% for Microsoft. The district result depends on the boundary. Detections in the central and northern sectors match less often than in the south. Nine OSM outlines and 177 Microsoft outlines fall below the threshold. The sources can disagree on the limits of a tower, combine a whole row of houses, split a roof, or place structures inside a road or existing courtyard. The importer leaves conflicts visible in the audit.

## Reproduce the audit

Run from the repository root with Node, Python and Shapely 2.1.2. This path uses the committed [reference polygons](alta-vista-sources.json) and works offline. The JSON contains a source ID, sector and little-endian WKB geometry for each reference polygon. Microsoft IDs are local indices in the source snapshot.

```sh
npm run build
python3 tools/coverage.py /tmp/Alta-Vista-Coverage.html
```

Open the resulting file in a browser. Select either source, pan, zoom or filter by sector, then select an outline to see its coverage. The game layer marks new footprints. Simplification for this display happens after measurement.

[The collector](../tools/measure-buildings.cjs) reads the script bodies in the released HTML and runs the real mesh builder with a triangle recorder. It compares the two cameras' horizontal roof coordinates. Version 0.14 records roof triangles directly. The previous test inferred surfaces from texture coordinates, which missed part of Orinokia and confused street glazing with roof tiles. This correction affects two area fractions. It leaves the counts unchanged. [The spatial check](../tools/coverage.py) rejects empty or displaced roofs and fails if either inventory falls below 80% by count or area. The ordinary test suite also verifies roof area conservation, valid mesh coordinates, all 135 named approaches and 188 shop assignments.

## Geometry and confidence

| Vertical source | Footprints | Interpretation |
| --- | ---: | --- |
| Mapped sections | 137 | 1,032 separate masses with local base and top elevations |
| Height tag | 168 | Height recorded in OpenStreetMap |
| Level tag | 223 | Estimated using 3.2 m per floor |
| Google Open Buildings | 402 | Modelled height, subject to registration and low-rise error |
| Hand model | 1 | Hotel Plaza Merú |
| Fallback | 148 | Approximate massing |

The importer assigns an OSM shell to the best overlap above 54% of the larger footprint. For a mapped part the denominator is the part area. It removes sub-2 m² sections and unsupported shapes. It stores decimetre offsets, a shared colour palette and a profile per unique combination of heights, material, levels and roof. A gable is clipped against each triangle of the actual plan. Rounded and domed roofs use a small number of planes. The upper parts of towers are exaggerated in the aerial camera. The wide city overview still uses simplified silhouettes.

The [height grid](../tools/height_grid.py) reprojects four 2023 [Google Open Buildings](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1) tiles onto the game grid. The model has about 4 m effective resolution. A retained 1 m sample needs positive height and a presence score of at least 0.5. A footprint needs 16 retained samples and at least 50% support before the median height is used. Checking the mapped one- and two-level subsets yielded median predictions near 5.0 and 6.1 m. The overlap between those distributions is large, so explicit floor counts take precedence.

For supplemental detection geometry the threshold is 25% support after subtracting roads, protected open space and earlier shells. The importer rejects fragments below 20 m², narrow slivers and holes. Fewer than half of the samples can support an outline without supplying its height. A common grid also supports roof-colour estimates from 36 Sentinel-2 scenes spanning 2017–2026. A 10 m cell needs 50 m² of overlap and six usable dates to influence a palette. Some pixels mix vegetation, pavement and roof. Materials, doors, gates and individual windows remain artistic interpretations.

## Rebuild from source

Prepare the vector files described in [the data credits](../MAP-LICENSE.md#regeneration). Run from the repository root with NumPy 2.1, Shapely 2.1, curl and GDAL 3.7 or newer. The first two commands use the network. The height tiles occupy about 950 MiB. The final command produces an interactive local report.

```sh
python3 tools/height_grid.py
python3 tools/scenes.py
python3 tools/district.py
npm run check
python3 tools/coverage.py /tmp/Alta-Vista-Coverage.html
```

The generated district references the order of `map.js` and `infill.js`. Regenerate it whenever that order changes. Recheck the two entrance overrides and the hand-built hotel after a source refresh. The [data credits](../MAP-LICENSE.md) cover the derived database.
