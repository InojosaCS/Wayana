# Puerto Ordaz · Alcalde

A single-player mayoral simulation set in Ciudad Guayana, Venezuela. Walk the streets, drive between districts and govern for sixteen quarters. A power cut in Unare can stop the water pumps, put clinics under pressure and swing the election.

**[Play in your browser](https://inojosacs.github.io/puerto-ordaz-play/)** · [Download the game](https://github.com/InojosaCS/puerto-ordaz/releases/latest) · [Rendering and performance](docs/architecture.md) · [Map sources](MAP-LICENSE.md) · [Visual references](docs/art-direction.md)

![The 3D map above Chilemex, including Costa América and its palm-lined avenues](docs/images/chilemex.jpg)

[How map travel works](docs/architecture.md) · [Design review of 25 games](docs/game-design.md) · [Offline research notebook](docs/research.md)

## A tour of Puerto Ordaz

[Visit 100 landmarks](docs/landmarks.md#places-and-references) with direct links and a photographic reference for each. Open [CTE Cachamay](https://inojosacs.github.io/puerto-ordaz-play/#pzo-28) from the air, walk up to [Orinokia](https://inojosacs.github.io/puerto-ordaz-play/#pzo-37) or see the blue library façade at [UCAB Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-62). The map and street cameras share the same exterior models. See the [scores and limitations](docs/landmarks.md#visual-review) for the selected views and [40 comparisons across seven sectors](docs/city-sample.md).

| [Centro Ítalo Venezolano](https://inojosacs.github.io/puerto-ordaz-play/#pzo-29) | [Plaza de la Navidad](https://inojosacs.github.io/puerto-ordaz-play/#pzo-111) |
| --- | --- |
| ![Deep overhang and fins above the club entrance](docs/images/italo-front.jpg) | ![Multicoloured blades above the playground](docs/images/navidad.jpg) |

The [100 landmark comparisons](docs/Puerto-Ordaz-100.csv) average 87.33/100 in v0.17, up from 81.59 in v0.13. The [repeatable street comparison](docs/landmarks.md#driving-comparison) covers the impact on frame times, geometry and draw calls. The [40 urban views](docs/city-sample.md) went from 65.98 to 80.25. These are visual estimates from the same viewpoints used during modelling. The separate [roof audit](docs/alta-vista.md) measures geometric coverage.

| [Torre Colón](https://inojosacs.github.io/puerto-ordaz-play/#pzo-83) | [General de Seguros](https://inojosacs.github.io/puerto-ordaz-play/#pzo-149) |
| --- | --- |
| ![Curved blue façade with circular parapet openings](docs/images/colon.jpg) | ![Weathered concrete panels and timber-coloured ventilation slats](docs/images/seguros.jpg) |

## Alta Vista

[How the 3D coverage was measured](docs/alta-vista.md) · [Building inventory](docs/alta-vista.csv)

Search for **Torre Maxys**, **Torre Guayana** or **Residencias Grand Palms** and select **On foot** to see the building from the street. The map and driving view use 1,079 footprints across Alta Vista, including 216 recovered from a second inventory. A geometric check compares the rendered roofs with two local inventories. It found at least half of each reference outline covered for 489 of 498 OpenStreetMap buildings and 718 of 895 Microsoft detections. The counts include four open-air features that have no roof in the scene.

| Alta Vista Norte | Torre Maxys |
| --- | --- |
| ![Stepped residential towers near Calle Los Raudales](docs/images/grand-palms.jpg) | ![Walking toward Torre Maxys](docs/images/torre-maxys.jpg) |

## Five minutes to election night

The game opens in Spanish above Alta Vista. Select **EN** or press **L** to switch languages from the map, street or a decision card. Explore for as long as you want. **Jugar → Empezar** starts a five-minute clock that keeps running across tab changes and reloads.

Each of 16 rounds has two cards. Answer a protest, campaign challenge or contract offer, then decide how to spend the municipal budget. Tap a choice, swipe **← ↑ →**, or use **1 / 2 / 3**. The next card shows what happened. **Historial** keeps the details. Public works and campaign visits are optional. At 50% corruption risk, the next political event becomes an audit.

On election night, **every service must reach 45%** and **you must beat each rival**. A tie loses. Missed votes harm services. Explore how a blackout, strike or audit could have changed the result. The candidates, events, budgets and polls are fictional.

## Colegio Loyola Gumilla

| Entrance from Vía Colombia | Central courtyard |
| --- | --- |
| ![The school gates and split driveway](docs/images/loyola-gate.jpg) | ![Chapel steps, covered walk and classroom screens](docs/images/loyola-court.jpg) |

[Open the school](https://inojosacs.github.io/puerto-ordaz-play/#loyola) and choose **A pie** for the chapel or **En carro** for the drive in from Vía Colombia. Search for **Patio del Loyola** to explore the covered walks. [References, camera matching and performance](docs/loyola.md)

## Explore the city

Open `Puerto-Ordaz-3D.html` in Chrome with WebGL enabled, or use the public game link. Search for a landmark or street. Choose **A pie** to walk, **En carro** to drive, or **Mover aquí** to move on the map. You can also drag your portrait. Press **M** to switch views without changing your position.

Try **Carrera Guri** by car, **Costa América** on foot between Lagar’s and Civeta, or **Piscinas del Ítalo** for the pool terraces. See [six landmark sites and the evidence behind their models](docs/grounds.md).

![The walkway between the two malls on Carrera Guri](docs/images/carrera-guri.jpg)

| Map | Street |
| --- | --- |
| ![Alta Vista and Plaza Monumental CVG](docs/images/alta-vista.jpg) | ![Approach to Hotel Plaza Merú](docs/images/churum-meru.jpg) |
| ![Colegio Loyola Gumilla, chapel and pitches](docs/images/loyola.jpg) | ![Chapel seen from across the courtyard](docs/images/chapel.jpg) |
| ![Cachamay stadium bowl and track](docs/images/cachamay.jpg) | ![Cachamay pedestrian entrance](docs/images/stadium-gate.jpg) |

The game exports these views directly from the renderer. Five local photographs supply material samples. Street furniture, façades, traffic and storefront layouts are reconstructed. The most detailed area is Alta Vista.

## Controls

| Action | Input |
| --- | --- |
| Map ↔ Street | **M** or the switch at the top |
| Pan, zoom, orbit, tilt | Drag, scroll or pinch, right-drag or Shift-drag. **Q / E** rotate on the map |
| Walk or steer | **W A S D** or arrows. Hold **Shift** to run |
| Enter or exit, call car, brake | **E**, **R**, **Space** |
| Look around, switch street camera | Drag to look. **V** switches between third person and eye level on foot, or between chase and hood views in a car |
| Issues, City Hall, politics, council vote | **I**, **B**, **P**, **F** |
| Switch language | **L** or **ES / EN** |
| Help, settings | **H**, **Esc** on the street |
| Export a JPEG, show render counters | **G**, **F3** |

Use **ES / EN** on the map, on foot, while driving or in an open dialog. The browser remembers your preference. The same decision stays open and its deadline keeps running. Saves stay in browser storage. A downloaded copy and a server address can have separate saves. Gameplay runs offline.

On macOS the optional preview ZIP includes a launcher for the original address. Extract it, keep the three files together and open **Play-Puerto-Ordaz.command** with Python 3 installed. The first successful load caches the build in that browser when service workers are available. Use the HTML directly for a first launch without a server.

## Engineering

The client renders two views of a shared metric grid containing **9,451 road paths, 67,296 building footprints and 2,842 named places**. Three.js draws the street and aerial scenes on one WebGL context. Canvas draws labels, ground textures and the street GPS. Python prepares the geographic data and builds a single portable HTML file. The simulation runs locally without an account or API key.

[Moving traffic](game/avenues.js) uses shared geometry and distance-based detail. At Plaza Monumental CVG the second level of detail cut a sampled frame from 118,000 to 75,000 triangles at the cost of two draw calls. [See the measurements, limits and test setup](docs/architecture.md#street-rendering-in-v06).

The [v0.15 driving comparison](docs/landmarks.md#driving-comparison) covers 114 m in Alta Vista. In the same in-app browser, both builds averaged 30 FPS with 73 median draw calls and a 34.2 ms p95 frame interval. A separate [800 m route](docs/architecture.md#driving-alta-vista-in-v08) uses different display conditions.

![The approach from the driver's seat](docs/images/hood.jpg)

## Development

Use Node.js 18+ and Python 3.10+. The repository contains the processed city, textures, Three.js and font. Prettier is the only npm dependency.

```sh
npm ci --ignore-scripts
npm start
```

Open [127.0.0.1:7325](http://127.0.0.1:7325/). In a second terminal, run `npm run check` to verify formatting, run the tests, build `Puerto-Ordaz.html` and inspect the offline artifact. Use `npm run build` for just the bundle. The [Actions template](docs/ci/verify.yml) also compares two builds byte for byte.

`npm run serve` builds a local copy at [127.0.0.1:7330](http://127.0.0.1:7330/) with a Node.js scenario endpoint. The public and portable editions run the same model in a browser worker. [Clock, saves and scenario transport](docs/architecture.md#campaign-and-scenario-execution) describe both paths.

The tests cover 5,000 seeded election runs, bilingual text, search and arrival points, pin placement, perspective picking, parking, moving traffic budgets, sign placement, mesh generation and offline recovery. [Map regeneration](MAP-LICENSE.md#regeneration) is optional.

[Geographic data credits](MAP-LICENSE.md) · [Three.js license](game/vendor/THREE-LICENSE.txt) · [Nunito license](game/OFL.txt)
