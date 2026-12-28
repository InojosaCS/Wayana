# Villa Latina in Los Olivos

The study follows the [8.31 ha residential boundary](https://www.openstreetmap.org/way/922165690) in Puerto Ordaz. It includes 165 roof plans. A row can share a roof, and a single house may have several detached structures. The game uses the same outlines for the street grid, collision checks and both cameras.

## Streets and buildings

The original road export missed roads tagged `living_street`. The [street layer](../game/villa-roads.js) restores five connected ways along [Carrera Mirandela](https://www.openstreetmap.org/way/135124120), its [connection to Calle Portugal](https://www.openstreetmap.org/way/1231041214), [Calle Mafra](https://www.openstreetmap.org/way/135124121), [Calle Viseo](https://www.openstreetmap.org/way/135124098) and [Carrera Leiria](https://www.openstreetmap.org/way/135124126). The four interior ways have private access in the source. Their 5.5 m width is an estimate for play.

The [geometry layer](../game/villa-latina.js) revises 50 plans. Three roofs crossed the estimated pavement and four more reached into the verge. Six were trimmed. One narrow fragment beside Viseo lacked supporting evidence. The importer reused its unreferenced block slot for a small detached roof inside the Leiria loop that appears in both Microsoft and Google data. All other block IDs retain their original locations. The closest wall is now 4.25 m from a restored street centre line and 4.75 m from the gate point.

The survey restored vertices on mapped buildings and added sections where a Google outline continues an existing roof. It retains the [plaza service building](https://www.openstreetmap.org/way/694563590) and keeps inferred extensions away from the plaza, gardens and pools. Of the 32 height adjustments, 30 use supported Open Buildings Temporal estimates and one assigns 3.2 m to the recovered annex. A [Leiria house](https://www.openstreetmap.org/way/694296558) is tagged with both two levels and a height of 30 m. The local height grid gives a median near 6 m. The model uses 6.4 m for two floors.

## Walking and driving

The [approach from Calle Portugal](https://inojosacs.github.io/puerto-ordaz-play/#villa-latina) follows the [mapped lift gate](https://www.openstreetmap.org/node/8237038502). The gate stays raised for the game. The [park model](../game/villa-plaza.js) places five benches, a slide, a balance beam, a horizontal bar, a concrete sculpture, Pablo Martínez’s wooden Ofrenda a los Niños and 12 individual plaza trees at their mapped coordinates. The [garden](https://www.openstreetmap.org/way/694590954) follows the orientation of the allotment. Eight more surveyed trees stand in two green areas near Leiria. Posts on the road centreline move to the verge.

The mural design, sculpture shapes, vegetation sizes and gate architecture are original interpretations. Photographs from the [residential survey](villa-latina-homes.md) support a neighbourhood style. The fifteen Commons files titled Residencias Villa Latina show high-rise buildings, so they were excluded. No named street search established every house’s current appearance.

The [driving regression](../tests/villa-latina.cjs) checks 31 linked road nodes and samples both lanes and the walking margins at half-metre intervals. It operates the actual steering and throttle for 3,426 m across six trips, including both loops in both directions and two GPS routes to the ends of Leiria.

## Measured agreement

A hit requires projected game roofs to cover at least half the reference outline. Area coverage divides the total intersections by total reference area. The two camera modes passed the same roof-plan check for all 165 blocks.

| Reference | Before | After | Area before | Area after |
| --- | ---: | ---: | ---: | ---: |
| OpenStreetMap | 22 / 22 | 22 / 22 (100%) | 99.78% | 100% |
| Microsoft Global ML Building Footprints | 37 / 39 | 38 / 39 (97.44%) | 83.40% | 85.52% |
| Google Open Buildings V3, confidence ≥ 0.75 | 150 / 174 | 160 / 174 (91.95%) | 80.62% | 85.67% |

The three inventories differ in date, resolution and how they divide buildings. All three inform the model. The percentages measure agreement with those sources. They cannot verify individual addresses, current finishes, ownership or occupancy. The one Microsoft miss by the plaza is offset from the mapped service structure. Fourteen Google detections remain below the threshold.

The geometry file adds 12,083 bytes, or 3,814 bytes when compressed alone with gzip level 9. The source tiles stay outside the game.

## Reproduction

Use the [pinned extracts and geographic licences](../MAP-LICENSE.md), including Google cell 8dd, Microsoft quadkey 032320310, the OpenStreetMap extract and the two-metre city height grid. Use Node 18+, the project’s Prettier, Python 3.10, Shapely 2.1.2 and NumPy 2.1.3. From the repository root, run the following to compare the shipped collision plans, generated overlay and rendered triangles.

```sh
npm run build
python3 tools/villa_latina.py --rendered
```

The [importer](../tools/villa_latina.py) compares the generated overlay byte for byte by default. Supply `--google` to point to a different local copy of the same Google tile. Use `--write game/villa-latina.js` to regenerate after reviewing any source changes. Rebuild and rerun the rendered checks afterward.
