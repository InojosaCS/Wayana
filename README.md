# Puerto Ordaz · Alcalde

A single-player mayoral simulation set in Ciudad Guayana, Venezuela. Walk the streets, drive between districts and govern for sixteen quarters. A power cut in Unare can stop the water pumps, put clinics under pressure and swing the election.

**[Play in your browser](https://inojosacs.github.io/puerto-ordaz-play/)** · [Download the game](https://github.com/InojosaCS/puerto-ordaz/releases/latest) · [Rendering and performance](docs/architecture.md) · [Map sources](MAP-LICENSE.md) · [Visual references](docs/art-direction.md)

![The 3D map above Chilemex, including Costa América and its palm-lined avenues](docs/images/chilemex.jpg)

[How map travel works](docs/architecture.md) · [Design review of 25 games](docs/game-design.md) · [Offline research notebook](docs/research.md)

## First visit

Choose **Drive Alta Vista** to start on Carrera Guri. Follow the signs toward Avenida Las Américas and pass under the walkway between the malls. Press **V** for the view over the hood. **M** returns to the map.

![The walkway between the two malls on Carrera Guri](docs/images/carrera-guri.jpg)

The offline edition opens in Chrome as `Puerto-Ordaz-3D.html`. A fresh game starts above Alta Vista. Choose **Alta Vista** and **On foot** for the avenue facing Hotel Plaza Merú. Choose **Costa América** to walk between Lagar’s and Civeta. Additional shortcuts take you to Colegio Loyola Gumilla, UCAB Guayana, Orinokia, CTE Cachamay and El Ítalo. **Street** returns to your current player or car without moving it. **Drive** takes the car to a nearby road.

Drag your portrait to move without leaving the map. Select **100 places** to browse by category and distance. Select a location and **Move here** to arrive on foot while staying in the map. The main search also includes streets and other places. The interface is available in English and Spanish.

Select the current decision below the map or **City services** to see power, water, healthcare, transit and jobs across the city. Before voting, you can fund a project, respond to a protest or contractor, and visit a campaign stop on foot. Mariela Soto and Rafael León gain support from different service failures. At 50% corruption risk, the next political event becomes an audit.

You win by finishing ahead of both rivals with at least 60% approval and every service at 65% or better. The candidates, events, budgets and polling model are fictional.

| Map | Street |
| --- | --- |
| ![Alta Vista and Plaza Monumental CVG](docs/images/alta-vista.jpg) | ![Approach to Hotel Plaza Merú](docs/images/churum-meru.jpg) |
| ![Colegio Loyola Gumilla, chapel and pitches](docs/images/loyola.jpg) | ![Approaching the chapel on foot](docs/images/chapel.jpg) |
| ![Cachamay stadium bowl and track](docs/images/cachamay.jpg) | ![Cachamay pedestrian entrance](docs/images/stadium-gate.jpg) |

The game exports these views directly from the renderer. Five local photographs supply material samples. Street furniture, façades, traffic and storefront layouts are reconstructed. The most detailed area is Alta Vista.

## Controls

| Action | Input |
| --- | --- |
| Map ↔ Street | **M** or the switch at the top |
| Pan, zoom, orbit, tilt | Drag, scroll or pinch, right-drag or Shift-drag. **Q / E** rotate on the map |
| Walk or steer | **W A S D** or arrows. Hold **Shift** to run |
| Enter or exit, call car, brake | **E**, **R**, **Space** |
| Look around, switch street camera | Drag to look. **V** switches between third person and eye level on foot, or between chase, hood and overhead views in a car |
| Issues, City Hall, politics, council vote | **I**, **B**, **P**, **F** |
| Help, settings | **H**, **Esc** on the street |
| Export a JPEG, show render counters | **G**, **F3** |

English and Spanish are available from the map, street HUD and settings. Saves stay in browser storage. A downloaded copy and a server address can have separate saves. Gameplay runs offline. The optional Satellite link opens an external map.

On macOS the optional preview ZIP includes a launcher for the original address. Extract it, keep the three files together and open **Play-Puerto-Ordaz.command** with Python 3 installed. The first successful load caches the build in that browser when service workers are available. Use the HTML directly for a first launch without a server.

## Engineering

The client renders two views of a shared metric grid containing **9,451 road paths, 33,676 building footprints and 2,842 named places**. Three.js draws the street and aerial scenes on one WebGL context. Canvas handles labels, the road map and the fallback when WebGL is unavailable. Python prepares the geographic data and builds a single portable HTML file. The simulation runs locally without an account or API key.

[Moving traffic](game/avenues.js) uses shared geometry and distance-based detail. At Plaza Monumental CVG the second level of detail cut a sampled frame from 118,000 to 75,000 triangles at the cost of two draw calls. [See the measurements, limits and test setup](docs/architecture.md#street-rendering-in-v06).

[The current driving benchmark](docs/architecture.md#driving-alta-vista-in-v08) follows 800 metres of Calle Cuchivero. The release build sustained 60 FPS with a 17.6 ms 95th-percentile frame interval at 1280 × 720 in the test browser.

![The approach from the driver's seat](docs/images/hood.jpg)

## Development

Use Node.js 18+ and Python 3.10+. The repository contains the processed city, textures, Three.js and font. Prettier is the only npm dependency.

```sh
npm ci --ignore-scripts
npm start
```

Open [127.0.0.1:7325](http://127.0.0.1:7325/). In a second terminal, run `npm run check` to verify formatting, run the tests, build `Puerto-Ordaz.html` and inspect the offline artifact. Use `npm run build` for just the bundle. The [Actions template](docs/ci/verify.yml) also compares two builds byte for byte.

The tests cover 5,000 seeded election runs, bilingual text, search and arrival points, pin placement, perspective picking, parking, moving traffic budgets, sign placement, mesh generation and offline recovery. [Map regeneration](MAP-LICENSE.md#regeneration) is optional.

[Geographic data credits](MAP-LICENSE.md) · [Three.js license](game/vendor/THREE-LICENSE.txt) · [Nunito license](game/OFL.txt)
