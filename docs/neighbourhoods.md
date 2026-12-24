# Puerto Ordaz beyond Alta Vista

In v0.21.1 the playable boundary follows the Puerto Ordaz side of the Caroní. Travel, saved positions, search and the radar use the same perimeter. The industrial strip between the airport and Unare used to be an interior exclusion. The streets now connect [Unare I](https://inojosacs.github.io/puerto-ordaz-play/#unare-1), [II](https://inojosacs.github.io/puerto-ordaz-play/#unare-2) and [III](https://inojosacs.github.io/puerto-ordaz-play/#unare-3). San Félix remains visible in the background.

## What the map represents

The [importer](../tools/city_coverage.py) clips Microsoft detections against the earlier footprints and protected features, including roads, waterways, sports fields and recorded arrival points. It splits some joined roofs into smaller sections. Appending the 8,717 sections preserves the older landmark indices. Street and aerial views share their plans.

The [street renderer](../game/architecture.js) selects one outward-facing edge on eligible low buildings. It tests the distance and direction to the nearest road, then caches the selected edge. Small stores, warehouses, apartment complexes and school buildings have separate treatments. The style draws on the [reference catalogue](Puerto-Ordaz-40.csv), including the approaches to Guanipa and Guarapiche. Colours, gates, canopies, lot subdivisions and individual shop entrances are estimates.

For v0.22.0, see the [updated street counts and the 14-route test](facades.md).

In v0.21.1, **17,104 of 31,328 evaluated buildings (54.60%)** outside Alta Vista received a residential frontage. The denominator includes commercial and institutional buildings. It includes playable blocks by bounding-box centre, excludes open-plaza objects, then filters by a representative point inside each footprint. The numerator requires a selected residential edge. Across the playable city the shop pass also assigned 1,009 tenants to bays on 510 blocks. Indoor tenants and special landmark models limit what can be seen from the road. The tenant count is separate from the residential measure.

## Roof coverage

The [collector](../tools/measure-buildings.cjs) reads the compiled game and checks that both levels of detail generate the same roof plans for ordinary buildings. The audit uses the playable perimeter minus the [Alta Vista districts](alta-vista-boundary.json). A reference belongs to this region when its representative point falls inside. A hit requires the union of projected roof triangles to cover at least half the reference area. The final column divides total intersection area by total reference area.

| Reference | Hits | Hit rate | Area covered |
| --- | ---: | ---: | ---: |
| Microsoft building detections | 19,188 / 22,434 | 85.53% | 83.76% |
| OpenStreetMap closed building ways | 1,470 / 1,503 | 97.80% | 95.35% |

Both datasets also contribute to the model. These results measure how much source geometry reached the renderer. They cannot establish visual likeness, exact occupancy or completeness against buildings missing from both sources. The [Alta Vista audit](alta-vista.md) runs separately.

## Reproduction

Use Node 18+, Python 3.10+ and Shapely 2.1.2. With the checked-in game layers and the [matching extracts](../MAP-LICENSE.md), run the following from the repository root.

```sh
npm run check
python3 tools/city_coverage.py ../pzo.geojsonl.gz --audit ../data.ndjson
python3 tools/bundle.py /tmp/unare.html --benchmark
```

The audit fails below 80% by count or area for either inventory, or below 50% for residential frontages. To regenerate the geometry, run the import steps in [MAP-LICENSE.md](../MAP-LICENSE.md) before the checks.

Open the benchmark file in a fresh browser profile and choose **Unare**. The fixture moves west for about 559 m on Avenida 04. It warms up for 48 frames and records 400 intervals. The comparison used the same fixture and a 1280 × 720 viewport in the in-app browser.

| Metric | v0.20.0 | v0.21.1 |
| --- | ---: | ---: |
| Mean FPS | 60.0 | 60.0 |
| Frame interval, p95 | 18.0 ms | 17.6 ms |
| Draw calls, median / p95 | 59 / 66 | 61 / 68 |
| Triangles, median / p95 | 43,844 / 56,190 | 54,804 / 67,701 |

Geometry cost increased. Both runs reached the display cadence on the test machine. This short drive leaves cold start, peak memory and performance on slower devices unmeasured.
