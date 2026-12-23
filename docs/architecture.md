# One city, two cameras

A player who marks a building from the air should find it on the same block after stepping out of a car. The coordinate system, building generator and movement rules are shared. Each camera has its own drawing budget.

## Data flow

```mermaid
flowchart LR
  O[OpenStreetMap] --> P[Python and Shapely]
  P --> G[Local metric grid]
  G --> C[Movement and collisions]
  G --> B[Buildings and parking]
  G --> M[Canvas road map]
  B --> S[Street camera]
  B --> A[Aerial camera]
  T[Sentinel-2] --> R[GDAL and WebP]
  R --> A
  C --> V[Campaign visits]
  V --> Q[Quarterly decisions]
  Q --> I[Service pins and polls]
```

### Position and selection

[The importer](../tools/export.py) projects longitude and latitude into metres around 8.296° N, 62.730° W. East is positive X, south is positive Z and height is positive Y. This local approximation is specific to Ciudad Guayana.

```text
x = (longitude + 62.73) × 110163
z = (8.296 − latitude) × 110595
```

[The grid](../game/streets.js) indexes each feature in every intersected 160 m cell. Collision checks read nearby features. A building belongs to the render tile containing the midpoint of its bounds, so neighboring tiles can see the footprint without drawing the same walls twice.

[The camera](../game/aerial.js) uses a 34° vertical field of view. For viewport height H and scale S in pixels per metre, the distance to the map center is H / (2 S tan(17°)). The overlay projects points analytically and inverts the transform on the ground plane for picking. Zoom compensates for the change in the pointer's ground position. At city scale the view becomes vertical so all service pins can fit even after rotation.

[Projection tests](../tests/flight.cjs) compare labels at three heights against Three.js camera matrices. The 1,440 ground picks cover all four landmarks, three poses, five scales, six screen positions and four viewport sizes. [Navigation tests](../tests/atlas.cjs) exercise issue framing up to 3840 × 2160.

### Rendering budgets

| Work | Bound or trigger | Reason |
| --- | --- | --- |
| Street geometry | 160 m tiles, load within 396 m and evict beyond 490 m | Keep nearby blocks resident across short turns |
| Aerial detail | Up to 36 tiles of 480 m, nearest visible tiles first | Limit geometry and 640 × 640 ground textures |
| Tile creation | Yield after a tile when elapsed time passes 8 ms | Spread work across frames. A single dense tile can exceed this target |
| Aerial redraw | Input, resize, image readiness or pending tiles | An idle map has no continuous WebGL draw loop |
| Street raster | At most 2.05 million pixels, pixel ratio capped at 1.5 | Adapt resolution every four seconds under load |
| Movement | Cap elapsed time at 60 ms and split into steps of at most 14 ms | Reduce tunneling after stalls |
| Release | 11 MiB maximum | Keep a portable download with all runtime assets embedded |

[Street rendering](../game/city.js) merges rigid geometry and shares material atlases. Aerial and street landmarks reuse mesh resources. Returning to the street releases aerial detail tiles and their textures. The regional overview remains reusable. The map pauses movement. The campaign changes only on decisions, visits and quarter transitions.

## Parking experiment

The original parking implementation drew every parked car in a visible tile at full detail. This kept draw calls low but made the camera pay for vehicles hundreds of metres away. The current renderer uses a padded frustum and two instance pools. Up to 64 vehicles within 60 m get the detailed model. Up to 512 additional vehicles use a simpler mesh out to 300 m. Collision checks use the same deterministic [bay coordinates](../game/parking.js) independently of rendering.

| Same pedestrian approach | Cached street tiles | Draws | Triangles |
| --- | ---: | ---: | ---: |
| Before, [ff58fde](https://github.com/InojosaCS/puerto-ordaz/commit/ff58fde) | 20 | 99 | ~215,000 |
| After, [4a6e240](https://github.com/InojosaCS/puerto-ordaz/commit/4a6e240) | 20 | 94 | ~50,000 |

To reproduce, use a 1280 × 720 CSS viewport, search for **Plaza del Hierro**, choose **On foot**, and leave the camera at its arrival heading. Toggle **F3** after the street tiles settle. The table records individual frames from the in-app browser with the initial protest active. The export control used for captures sat outside the WebGL scene. Moving actors affect the counters. This measures submitted geometry for one view and does not establish a frame-rate guarantee.

Other sample frames at that viewport give a sense of the range.

| View | Draws | Triangles |
| --- | ---: | ---: |
| Alta Vista, aerial preset | 79 | ~86,000 |
| Cachamay, aerial preset | 36 | ~40,000 |
| Loyola, aerial preset | 47 | ~39,000 |
| Caroní, aerial preset | 109 | ~76,000 |
| Cachamay, on foot | 34 | ~21,000 |
| Loyola, on foot | 46 | ~17,000 |

### Limits and next measurements

The map ingests all source arrays at startup. Streaming bounds GPU residency and geometry construction, while source parsing still scales with city size. The next useful measurements would be cold-start time, frame-time percentiles during long drives and texture residency on mobile hardware. Moving the renderer to native code would still leave the same GPU submission and fill costs.

The model has flat terrain, simplified bridges, ambient traffic and approximate pedestrian entrances. It does not provide turn-by-turn routing. The street camera follows a third-person avatar. WebGL failure leaves a playable top-down Canvas view. Three.js is pinned to the vendored r160 classic build for the offline script loader. Its deprecation warning appears in the headless camera test. A library upgrade should include a change to the module bundling strategy.
