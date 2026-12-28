# Puerto Ordaz beyond Alta Vista

The playable boundary follows the Puerto Ordaz side of the Caroní. Travel, saved positions, search and the radar use the same perimeter. The industrial strip between the airport and Unare used to be an interior exclusion. The streets now connect [Unare I](https://inojosacs.github.io/wayana/#unare-1), [II](https://inojosacs.github.io/wayana/#unare-2) and [III](https://inojosacs.github.io/wayana/#unare-3). San Félix remains visible in the background.

## What the map represents

The [importer](../tools/city_coverage.py) preserves all 76,017 previous block IDs and adds **1,842 roof plans** across the playable city, outside the Alta Vista survey. The complete database now contains 77,859 blocks, including scenery beyond the playable boundary. The street and aerial views use the same geometry. The new plans occupy about 147,534 m². A block may represent part of a row, an outbuilding or a small shop.

The first pass retains 8,717 sections from the previous release. The four hand-built Los Próceres wings keep their positions immediately afterward. The new pass restores seven small OpenStreetMap buildings and 1,835 Microsoft outlines or sections. It clips around previous footprints and protected features, including streets, railways, water, parks, parking, school grounds, arrival views and driving routes. It removes narrow remnants before quantizing to 0.25 m. The decoded plans all clear the protected masks, other buildings and each other by over 0.35 m. The road masks already include the mapped half-width plus a verge.

Google Open Buildings Temporal provides a second check on the Microsoft detections wherever the local 2023 height grid covers them. At least a quarter of the two-metre samples must indicate a building. For small structures up to 100 m², the importer also checks a one-cell margin to allow for alignment error. Beyond the northern edge of the grid, it retains only compact footprints of at least 30 m². For 130 new structures with strong, consistent height evidence, it uses the median rounded to half a metre. Remaining heights are estimates from size or mapped attributes.

See the [Villa Latina survey](villa-latina-geometry.md) for the subsequent 50 local ring corrections, including one relocated infill fragment. The [residential street survey](residential-roads.md) adjusted 808 generated outlines to clear 102.93 km of roads. This affected 23 of the 1,842 additions. The table below includes both corrections.

## Roof colours and street details

The roof importer samples 36 Sentinel-2 scenes from 2017–2026. For each roof it chooses the ten-metre pixel with the greatest overlap, requiring at least 50 m² and six usable dates. The median RGB values are adjusted for the warm cast seen on mapped grey roofs. A green-dominant sample keeps the existing finish. **18,489 blocks** carry a three-bit palette cue. Explicit roof colours and special models take precedence. Coarse pixels can mix walls, trees and paving with the roof.

The [neighbourhood file](../game/neighbourhoods.js) grew from 164,330 to 240,855 bytes. Compressing this file alone with gzip level 9 increased the payload by 38,405 bytes. None of the source scenes or height grids load during play.

The [façade survey](../tools/facade_survey.py) now matches 1,659 blocks, including 181 compound memberships. The [street renderer](../game/architecture.js) chooses a road-facing edge for 26,421 of the 33,169 evaluated blocks outside Alta Vista, up from 19,445 of 31,328. This denominator includes shops, institutions and industrial buildings. The counts require a bounding-box centre inside the playable perimeter and a representative point outside Alta Vista. The survey excludes open-plaza objects. The [earlier street comparison](facades.md) describes the 14 test routes.

[Residential façades](residential-facades.md) use photo references by sector and street. The [avenue models](more-avenues.md) and [public art](plaza-art.md) have individual references. An assigned street front does not imply a photograph of that particular address.

## Roof coverage

The [collector](../tools/measure-buildings.cjs) runs the relevant game scripts in release order and checks that both levels of detail generate the same roof plans for ordinary buildings. The audit uses the playable perimeter minus the [Alta Vista districts](alta-vista-boundary.json). A reference belongs to this region when its representative point falls inside. A hit requires the union of projected roof triangles to cover at least half the reference area. The final column divides total intersection area by total reference area.

| Reference | Previous hits | Current hits | Previous area | Current area |
| --- | ---: | ---: | ---: | ---: |
| Microsoft building detections | 19,188 / 22,434 (85.53%) | 20,272 / 22,434 (90.36%) | 83.76% | 85.70% |
| OpenStreetMap closed building ways | 1,470 / 1,503 (97.80%) | 1,477 / 1,503 (98.27%) | 95.35% | 95.36% |

The same audit found 1,084 additional Microsoft matches and seven additional OpenStreetMap matches. No previous match was lost. Some custom landmarks outside Alta Vista, including the stadium, use bespoke meshes that this collector does not count.

| Area | Added plans | Microsoft hits before | Microsoft hits now | OpenStreetMap hits now |
| --- | ---: | ---: | ---: | ---: |
| North | 117 | 373 | 474 / 655 | 14 / 14 |
| East | 153 | 1,152 | 1,219 / 1,414 | 84 / 89 |
| Airport and northern Unare | 97 | 816 | 861 / 949 | 161 / 161 |
| Curagua and El Guamo | 196 | 2,181 | 2,313 / 2,540 | 176 / 176 |
| Southern Unare | 330 | 3,206 | 3,401 / 3,742 | 195 / 195 |
| South | 448 | 5,883 | 6,163 / 6,822 | 289 / 297 |
| Central districts outside Alta Vista | 501 | 5,577 | 5,841 / 6,312 | 558 / 571 |

These broad reporting areas follow the local metre grid. Apply the first matching rule to each representative point. North uses z < −2,850 and east uses x > 2,550. West of x = −2,100, separate the airport at z < 2,000, then Curagua at x < −4,400 and assign the remainder to southern Unare. South uses z > 1,100. The other points are central. These divisions are approximate.

Both datasets also contribute to the model. These results measure how much source geometry reached the renderer. They cannot establish visual likeness, exact occupancy or completeness against buildings missing from both sources. The [Alta Vista audit](alta-vista.md) runs separately.

## Reproduction

Use Node 18+, Python 3.10+, NumPy 2.1.3 and Shapely 2.1.2. With the checked-in game layers and the [matching extracts](../MAP-LICENSE.md), run the following from the repository root.

```sh
npm run check
python3 tools/city_coverage.py ../pzo.geojsonl.gz --audit ../data.ndjson
python3 tools/bundle.py /tmp/unare.html --benchmark
```

The audit checks that each new mesh matches the decoded plan to 0.01 m² and respects the clearance masks. Minimum count and area rates are 90% and 85% for Microsoft, 98.2% and 95% for OpenStreetMap. The minimum frontage rate remains 50%. Geometry regeneration also needs GDAL, the local height grid and the 36 scenes in [the import steps](../MAP-LICENSE.md#regeneration).

## Historical drive benchmark

Open the benchmark file in a fresh browser profile and choose **Unare**. The fixture moves west for about 559 m on Avenida 04. It warms up for 48 frames and records 400 intervals. The comparison used the same fixture and a 1280 × 720 viewport in the in-app browser.

| Metric | v0.20.0 | v0.21.1 |
| --- | ---: | ---: |
| Mean FPS | 60.0 | 60.0 |
| Frame interval, p95 | 18.0 ms | 17.6 ms |
| Draw calls, median / p95 | 59 / 66 | 61 / 68 |
| Triangles, median / p95 | 43,844 / 56,190 | 54,804 / 67,701 |

Geometry cost increased. Both runs reached the display cadence on the test machine. This short drive leaves cold start, peak memory and performance on slower devices unmeasured.
