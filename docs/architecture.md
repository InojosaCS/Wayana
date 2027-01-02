# One city, two cameras

A player who marks a building from the air should find it on the same block after stepping out of a car. The coordinate system, building generator and movement rules are shared. Each camera has its own drawing budget.

## Data flow

```mermaid
flowchart LR
  O[OpenStreetMap] --> P[Python and Shapely]
  D[Microsoft building detections] --> P
  P --> G[Local metric grid]
  G --> C[Movement and collisions]
  G --> B[Buildings and parking]
  G --> M[GPS and label overlay]
  B --> S[Street camera]
  B --> A[Aerial camera]
  T[Sentinel-2] --> R[GDAL and WebP]
  R --> A
  C --> V[Campaign visits]
  V --> Q[Budget and campaign]
  Q --> I[Service pins and polls]
```

### Adding detail without reindexing the city

The first 33,892 block indices include the Alta Vista corrections. The [outskirts import](../tools/outskirts.py) appends 21,657 more outlines after those corrections so existing landmark IDs remain stable. Loading the file decodes half-metre coordinate deltas on the client. This trades a larger startup payload for local geometry available to either camera without fetching tiles. The [driving comparison](landmarks.md#driving-comparison) measures steady rendering after warm-up. Startup and memory costs need separate profiling.

[Street details](../game/streetscape.js) use imported field, rail, industrial frontage and apartment data. [Vehicle plates](../game/fleet.js) use fictional identifiers and a decorative pattern. The game never needs to look up a registration.

### Residential streets and playable boundary

The [campaign perimeter](../game/streets.js) covers 74.8 km² including water. Unare I–III and the airport share a continuous playable area. San Félix remains scenery across the river. The map constrains projected ground samples inside the viewport and fits the four service pins separately. The [neighbourhood importer](../tools/city_coverage.py) adds 8,717 estimated sections outside Alta Vista from the Microsoft tile, preserving the existing block indices. Run `python3 tools/city_coverage.py ../pzo.geojsonl.gz --generate` before regenerating education and height data. Subdivisions are inferred.

[Apartment profiles](../game/architecture.js) associate 25 footprints with six complexes. The [photo catalogue](streets.csv) includes La Churuata, Kamarata, Karuay, Atlántico, Vista Hermosa and Karimán Parú. Compare their window spacing, painted panels and base storeys. The [neighbourhood pass](neighbourhoods.md) estimates the street-facing edge for 17,104 low buildings outside Alta Vista. Gates, shaded entrances and porches vary by area and lot width. The location of a gate or an air conditioner is illustrative. [Parking](../game/parking.js) adds 21 occupied bays on Carrera Roma.

Use `python3 tools/loyola-review.py --residential /path/to/v0.18.0.html` for six [street cameras](../tools/residential-views.json). Select **Compare views** at each loopback address. The tool prints the temporary folder for the paired captures. This experiment stays separate from the fixed series of 100 landmarks and 40 city views.

### Position and selection

[The importer](../tools/export.py) projects longitude and latitude into metres around 8.296° N, 62.730° W. East is positive X, south is positive Z and height is positive Y. This local approximation is specific to Ciudad Guayana.

```text
x = (longitude + 62.73) × 110163
z = (8.296 − latitude) × 110595
```

[The grid](../game/streets.js) indexes each feature in every intersected 160 m cell. Collision checks read nearby features. A building belongs to the render tile containing the midpoint of its bounds, so neighboring tiles can see the footprint without drawing the same walls twice.

[The camera](../game/aerial.js) uses a 34° vertical field of view. For viewport height H and scale S in pixels per metre, the distance to the map center is H / (2 S tan(17°)). The overlay projects points analytically and inverts the transform on the ground plane for picking. Zoom compensates for the change in the pointer's ground position. At the widest zoom, the camera settles at 37° from vertical. A separate 34° overview fits the four service pins along the long axis of the screen. The 3,200 px overview texture spans 22.4 km, or 7 m per texel.

[Projection tests](../tests/flight.cjs) compare labels at three heights against Three.js camera matrices. The 2,880 ground picks cover eight camera presets, three poses, five scales, six screen positions and four viewport sizes. [Navigation tests](../tests/atlas.cjs) exercise issue framing up to 3840 × 2160.

### Rendering budgets

| Work | Bound or trigger | Reason |
| --- | --- | --- |
| Street geometry | 160 m tiles, load within 396 m and evict beyond 490 m | Keep nearby blocks resident across short turns |
| Aerial detail | Up to 36 tiles of 480 m, nearest visible tiles first | Limit geometry and 640 × 640 ground textures |
| Tile creation | Yield after a tile when elapsed time passes 8 ms | Spread work across frames. A single dense tile can exceed this target |
| Aerial redraw | Input, resize, image readiness or pending tiles | An idle map has no continuous WebGL draw loop |
| Street raster | At most 2.05 million pixels, pixel ratio capped at 1.5 | Adapt resolution every four seconds under load |
| Street shaders | Linked behind the map, one step per idle moment | The first visit to the street no longer waits for the driver to compile them |
| Movement | Cap elapsed time at 60 ms and split into steps of at most 14 ms | Reduce tunneling after stalls |
| Release | 2.7 MB maximum at gzip level 6 | Cap the first transfer before on-demand audio |

[Street rendering](../game/city.js) merges rigid geometry and shares material atlases. Aerial and street landmarks reuse mesh resources. Returning to the street releases aerial detail tiles and their textures. The regional overview remains reusable. The map stops ongoing vehicle motion. Explicit input can move the player on the map. The campaign changes only on decisions, visits and quarter transitions.

## Street lighting

The street renderer estimates sky visibility near walls from a [512 × 512 orthographic pass](../game/skylight.js). A separate camera layer selects stationary building batches. The four channels record increasing height ranges up to 40 m. Three mip levels approximate the nearby and wider sky obstruction. Sampling outward from each wall reduces self-shadowing. A single overhead view cannot distinguish an enclosed room from an open-sided roof. The court and market use a separate finish on the existing atlas to approximate light from their open sides.

The cache spans 256 m. Its centre moves in 32 m steps with a 25 m movement threshold on each axis. This aligns the sampled mip levels and prevents thrashing when reversing at a boundary. The fade follows the camera. Loading a nearby tile or restoring WebGL invalidates the cache. Older WebGL contexts skip the pass. The adaptive renderer drops it along with directional shadows on slow devices. Aerial views retain their existing baked shadows.

Vehicle glass reuses the existing Alta Vista texture. The glass profile and the wheel hubs share a UV attribute with separate numeric ranges. A reflected strip moves as the camera moves, so no additional scene camera is needed for reflections. The [drive fixture](landmarks.md#driving-comparison) reports frame intervals and cache refreshes.

## Campaign and scenario execution

[The budget board](../game/feed.js) previews the same [plan replacement](../game/engine.js) used when committing a transaction. Four service choices, one campaign option and one optional visit determine the balance and scores. Retallying from the challenge baseline makes an upgrade, downgrade or refund independent of the order of previous changes. The latest 40 receipts are a display history. The test enumerates every affordable combination and verifies preview and commit agree.

[The clock](../game/term.js) uses one absolute deadline in local storage. Every action checks expiry, including the first action after a suspended tab resumes. The current choices stand at zero. Winning requires at least 50% in each area and a strict plurality. The browser owns the clock and save, so this model is intended for a single player. The `pzo.budget.1` key leaves previous quarterly saves intact.

[The model](../game/scenario.js) returns a baseline and three independent projections from the same service scores, project counts, campaign reach, corruption and rival modifiers. On GitHub Pages a short-lived worker runs those calculations. A blocked or unresponsive worker falls back to the same pure function. With `npm run serve`, [the loopback server](../tools/server.cjs) accepts `POST /api/scenarios` and validates numeric ranges and body size. The browser sends aggregates and falls back to the worker after two seconds. No account, remote database or networked gameplay is required.

## Street response and audio

[Traffic](../game/avenues.js) reserves at most four of the existing 48 nearby car slots for patrols. Moving units share the lane sampler. One car uses a fixed bay while the terminal protest is active. That bay blocks movement only while occupied. The light bar reuses the vehicle material with one response uniform. A one-second speeding threshold and two-second recovery interval use active street time. A warning only changes the driving display.

[The chase camera](../game/chase-camera.js) lags in turns, falls back with speed and widens from 64° to 77°. It holds still when the browser asks for reduced motion. [Engine, tyre, crash and horn sounds](../game/car-audio.js) are synthesized with Web Audio, so they add no downloads.

[The batcher](../game/mesh-batch.js) writes triangles into growing typed arrays instead of JavaScript arrays. [The rehearsal](../game/rehearsal.js) builds the street behind the map. It polls program links itself because `compileAsync` in r160 throws from a timer when a material is disposed before its program is ready.

[The album](../game/album.js) stores one 360 × 440 JPEG per place, about 32 KB each. When storage is full it keeps the list of places and drops the pictures.

[Wayana Radio](../game/radio/README.md) streams four stereo recordings by Abstraction. Only one plays at a time. A shuffled queue avoids consecutive repeats. The [audio test](../tests/soundtrack.cjs) checks track transitions, muting and tab suspension.

## Landmark rendering in v0.10

[The site importer](../tools/grounds.py) clips the six perimeter models against projected road widths. A 160 m index limits fence and water collision queries. Both cameras paint courts, steps, lane markings and pools into existing tile textures. The street pass adds seeded curb wear and road repairs. A repeating alpha-tested material keeps rail pickets in one mesh per property. Cars within 32 metres share a plate atlas in two instanced draws, one for moving traffic and one for parking. The embedded WOFF2 is a lossless conversion of Nunito using fontTools 4.65.0 with timestamp recalculation disabled.

The [Calle Cuchivero benchmark](#repeatable-drive) sampled 400 frames after warmup at 1280 × 720 in the in-app browser. The updated scene averaged 60.1 FPS with a 17.0 ms p95 interval. Draw counts were 77 at the median and 86 at p95. Triangle counts were 79,649 and 100,220 respectively. This run covers one route on one machine. It does not establish mobile frame rates or loading time.

## Street rendering in v0.6

[The traffic sampler](../game/avenues.js) accumulates distance along a road polyline. A lane’s spacing, speed and starting offset are deterministic. A vehicle keeps its phase across segment boundaries and while nearby streets are re-indexed. The tests split a straight road and compare actor IDs and coordinates in both directions. These are ambient flows. They can cross each other at junctions and do not plan trips between roads.

A 36 m movement threshold triggers re-indexing. The renderer clips segments near the player and culls instances by range and heading. The two car buffers share a limit of 48 moving cars. Up to six buses use one mesh. The two pedestrian buffers share a limit of 64 people. A vertex shader animates the walking cycle. One instanced mesh supplies the contact shadows for all three groups. The protest crowd and parked vehicles have their own budgets.

The following are individual F3 readings at 1280 × 720 in the in-app browser. Select the named location, choose **On foot** and leave the camera at its arrival heading. Search for Plaza del Hierro by name. Both runs used the first quarter with the protest active. Geometry varies with moving traffic.

| Location | Full-detail moving actors | Distance-based detail | Draw calls before → after |
| --- | ---: | ---: | ---: |
| Plaza Monumental CVG | 118k triangles | 75k | 58 → 60 |
| Plaza del Hierro | 167k | 108k | 72 → 74 |
| C.C. Costa América | 79k | 45k | 56 → 57 |

The second pass switches walking meshes at 32 m and cars at 65 m. It trades up to two additional draws for fewer triangles. The counter stayed near the 60 FPS cap in these views. These observations do not measure sustained frame time on slower devices.

## Online release

The [web build](web.md) writes the game and both guides to `dist/`. Browsers reuse fingerprinted assets on subsequent visits. The [Mac preview launcher](../tools/Play-Wayana.command) serves this same build on 127.0.0.1:7325 after `npm run build`. The public game uses browser storage for saves and loads sound on demand.

## Parking experiment

This comparison uses the two v0.5 development commits below. The later traffic experiment uses a different camera and street model.

The original parking implementation drew every parked car in a visible tile at full detail. This kept draw calls low but made the camera pay for vehicles hundreds of metres away. The current renderer uses a padded frustum and two instance pools. Up to 64 vehicles within 60 m get the detailed model. Up to 512 additional vehicles use a simpler mesh out to 300 m. Collision checks use the same deterministic [bay coordinates](../game/parking.js) independently of rendering.

| Same pedestrian approach | Cached street tiles | Draws | Triangles |
| --- | ---: | ---: | ---: |
| Before, [ff58fde](https://github.com/InojosaCS/wayana/commit/ff58fde) | 20 | 99 | ~215,000 |
| After, [4a6e240](https://github.com/InojosaCS/wayana/commit/4a6e240) | 20 | 94 | ~50,000 |

To reproduce, use a 1280 × 720 CSS viewport, search for **Plaza del Hierro**, choose **On foot**, and leave the camera at its arrival heading. Toggle **F3** after the street tiles settle. The table records individual frames from the in-app browser with the initial protest active. The export control used for captures sat outside the WebGL scene. Moving actors affect the counters. This measures submitted geometry for one view and does not establish a frame-rate guarantee.

Other v0.6 sample frames at that viewport give a sense of the range.

| View | Draws | Triangles |
| --- | ---: | ---: |
| Alta Vista, aerial preset | 79 | ~86,000 |
| Cachamay, aerial preset | 36 | ~40,000 |
| Loyola, aerial preset | 47 | ~39,000 |
| Caroní, aerial preset | 109 | ~76,000 |
| Cachamay, on foot | 34 | ~21,000 |
| Loyola, on foot | 46 | ~17,000 |

## City atlas in v0.7

The aerial camera uses a screen-facing quad for each illustrated tree. The shader resolves the corners in view space. All crowns in a tile share one material. Palm spacing follows accumulated distance along a way. Buildings above 12 m receive 48% extra height on the portion above that threshold for legibility. Only the close aerial renderer uses this exaggeration. Aerial cars are a static traffic sample. Street actors advance with simulation time.

The selected 100 places have precomputed pedestrian poses. A build step samples radial approaches against mapped obstructions, road edges and camera clearance. Hand-set poses override the defaults around major entrances. The game validates a landing before changing position. The same screen projection supports panning, selection and dragging. An index around the approaches excludes vegetation and parked cars from the arrival area.

At 1280 × 720 on the in-app browser, Alta Vista used 66 draws and about 153k triangles after the tiles settled. Costa América used 40 draws and about 64k triangles. The Plaza Monumental street view showed 60 FPS at 74 draws and about 90k triangles in one settled sample. The denser aerial geometry costs more triangles than v0.6. The tile cap and idle redraw rule are unchanged.

## Driving Alta Vista in v0.8

Each mapped shop is assigned to the nearest available outdoor bay in its building, ordered by distance across all candidates. A name can occupy only one bay per building. This placed 189 names on the central streets in v0.8. Version 0.21.1 assigns 1,009 names to bays across 510 blocks inside the campaign. Tenant coordinates can refer to an indoor shop. The exterior presentation, doors and ten roadside directories are design choices. The shared atlas reserves 128 full-size cells, then packs four smaller signs per cell. Each tile submits a single lettering batch.

Three nearby vehicle shapes share a total of 48 moving cars across all levels of detail. The parked fleet has a separate limit of 64 detailed cars. Above 65 m for moving cars and 54 m for parking, one simplified car shape handles the distance. Each close mesh has a fixed cost per instance, including tricolor plate strips. The player's licence plate is drawn once. Street glazing samples the existing tower photograph in reflection space. Each streamed mesh is culled against opaque fog using its own bounding sphere so the edge of a shopping centre can extend across several tiles.

At city scale two additional batches depict trees and towers without loading the close-up grid. The wide view exaggerates the landmarks around their ground anchors. Above the area overview, close aerial towers gain 68% of the portion over 12 m. The orbit and pointer projection share a lens, with a 37° tilt from vertical at wide zoom.

### Repeatable drive

Build the fixture in a separate directory and serve on a different port to isolate saves.

```sh
mkdir -p /tmp/puerto-ordaz-bench
python3 tools/bundle.py /tmp/puerto-ordaz-bench/index.html --benchmark
python3 -m http.server 7336 --bind 127.0.0.1 --directory /tmp/puerto-ordaz-bench
```

Select **Drive benchmark** at 1280 × 720 in the foreground. The fixture warms up for 48 frames, then steps the car west by two metres per frame for 400 intervals. Ambient actors keep their own clock. The test stresses tile streaming at an accelerated speed. It reports presentation intervals, draw calls and triangles, including shadow passes.

| In-app browser | FPS | p95 interval | Draws p50 / p95 | Triangles p50 / p95 |
| --- | ---: | ---: | ---: | ---: |
| 0.7 baseline | 60.0 | 17.1 ms | 74 / 171 | 79,648 / 108,247 |
| 0.8 release | 60.0 | 17.6 ms | 80 / 167 | 76,692 / 101,105 |
| 0.9 release | 60.0 | 17.1 ms | 75 / 160 | 81,739 / 105,973 |

The [Alta Vista district](alta-vista.md) adds 216 footprints and 1,032 mapped building sections. The revised lettering atlas uses eight columns and enough rows for 339 labels. Section models share the existing opaque tile material. Negative horizontal texture coordinates identify window, masonry and roof patterns. The shader fades fine detail as projected texels shrink. A cached roof triangulation serves both cameras. Only the street view adds projecting shade ledges, doors and signs. The area audit runs against the exported HTML, outside the browser render loop.

An intermediate build ran at 30 FPS before the final culling and detail changes. The cause of that run was not isolated. The test has a 60 FPS cap and measures one browser. It does not establish performance on mobile GPUs.

### Limits and next measurements

The map ingests all source arrays at startup. Streaming bounds GPU residency and geometry construction, while source parsing still scales with city size. The next useful measurements would be cold-start time and texture residency on mobile hardware. Moving the renderer to native code would still leave the same GPU submission and fill costs.

The model has flat terrain, simplified bridges, ambient traffic and approximate pedestrian entrances. It does not provide turn-by-turn routing. Walking starts in third person. V changes the walking camera or cycles through chase, hood and overhead views while driving. WebGL failure leaves a playable top-down Canvas view. Three.js is pinned to the vendored r160 classic build for the offline script loader. Its deprecation warning appears in the headless camera test. A library upgrade should include a change to the module bundling strategy.

## Rendering in v0.14

The base geometry contains 55,549 footprints. A [second detector](../tools/rooflines.py) supplies another 11,747 roofs outside surveyed central blocks. Its output fits in 95,040 bytes including the decoder. Each oriented rectangle uses two half-metre centre coordinates, two integer dimensions and a heading. The importer quantizes candidates before checking conflicts. Decoded polygons enter the existing spatial grid before movement, parking and camera picks are indexed. The [data notes](../MAP-LICENSE.md) record the source tile and build recipe.

The aerial view samples the bundled Sentinel scene once into a 1,200 × 1,000 byte grid. Vegetation, exposed earth and pale roof colours influence the local material palette. A deterministic jittered grid seeds tree positions across tile boundaries. Adjacent tiles draw overlapping shadow margins, while only one owns each tree mesh.

A street tile groups shop lettering, cutout foliage, glazing, road paint and solid geometry by material. The visible buildings share material atlases. Close windows use a view-dependent reflection and a repeated dirt texture. A 1,024 × 1,024 directional shadow map follows the player. The ground shadow fades before the edge of its projection. On slow frames the game can turn off that pass and keep the baked shadows.

The [fixed drive](landmarks.md#driving-comparison) measures browser frame intervals with requestAnimationFrame. It records main-pass draw calls and triangles separately. A display-limited result bounds the observed cost on this hardware. It cannot predict performance on a low-end phone.
