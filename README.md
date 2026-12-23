# Puerto Ordaz · Alcalde

A single-player mayoral simulation set in Ciudad Guayana, Venezuela. Walk the streets, drive between districts and govern for sixteen quarters. A power cut in Unare can stop the water pumps, put clinics under pressure and swing the election.

**[Download the game](https://github.com/InojosaCS/puerto-ordaz/releases/latest)** · [Rendering and performance](docs/architecture.md) · [Map sources](MAP-LICENSE.md) · [Visual references](docs/art-direction.md)

![Aerial view of CTE Cachamay, rendered by the game](docs/images/cachamay.jpg)

## First visit

Open `Puerto-Ordaz-3D.html` in Chrome. A fresh game starts above Alta Vista. Choose **Cachamay** or **Loyola**, rotate the view with the right mouse button, then select **On foot** to see the entrance. **Street** returns to your current player or car without moving it. **Fast travel** takes the car to a nearby road.

Select **Issues** to see power, water, healthcare, transit and jobs across the city. Before voting, you can fund a project, respond to a protest or contractor, and visit a campaign stop on foot. Mariela Soto and Rafael León gain support from different service failures. At 50% corruption risk, the next political event becomes an audit.

You win by finishing ahead of both rivals with at least 60% approval and every service at 65% or better. The candidates, events, budgets and polling model are fictional.

| Map | Street |
| --- | --- |
| ![Alta Vista and Plaza Monumental CVG](docs/images/alta-vista.jpg) | ![Calle Cuchivero near Plaza del Hierro](docs/images/cuchivero.jpg) |
| ![Colegio Loyola Gumilla, chapel and pitches](docs/images/loyola.jpg) | ![Approaching the chapel on foot](docs/images/chapel.jpg) |
| ![Cachamay stadium bowl and track](docs/images/cachamay.jpg) | ![Cachamay pedestrian entrance](docs/images/stadium-gate.jpg) |

These are photos exported by the renderer with the HUD hidden. The city combines mapped roads and buildings with custom landmarks, generated surface textures and estimated heights. Coverage varies by neighborhood.

## Controls

| Action | Input |
| --- | --- |
| Map ↔ Street | **M** or the switch at the top |
| Pan, zoom, orbit, tilt | Drag, scroll or pinch, right-drag or Shift-drag. **Q / E** rotate on the map |
| Walk or steer | **W A S D** or arrows. Hold **Shift** to run |
| Enter or exit, call car, brake | **E**, **R**, **Space** |
| Look around, switch street camera | Drag, **V** |
| Issues, City Hall, politics, council vote | **I**, **B**, **P**, **F** |
| Help, settings | **H**, **Esc** on the street |
| Export a JPEG, show render counters | **G**, **F3** |

English and Spanish are available from the street HUD and settings. Saves stay in browser storage. A downloaded copy and a server address can have separate saves. Gameplay runs offline. The optional Satellite link opens an external map.

## Engineering

The client renders two views of a shared metric grid containing **9,451 road paths, 25,872 building footprints and 2,842 named places**. Three.js draws the street and aerial scenes on one WebGL context. Canvas handles labels, the road map and the fallback when WebGL is unavailable. Python prepares the geographic data and builds a single portable HTML file. There is no runtime server, account or API key.

A parking pass initially submitted about 215,000 triangles in the Plaza del Hierro street view. Visibility filtering and two instanced levels of detail brought the same view to about 50,000. [Reproduce the measurement and inspect the trade-offs](docs/architecture.md#parking-experiment).

![Driving along Carrera Churum Merú](docs/images/churum-meru.jpg)

## Development

Use Node.js 18+ and Python 3.10+. The repository contains the processed city, textures, Three.js and font. Prettier is the only npm dependency.

```sh
npm ci --ignore-scripts
npm start
```

Open [127.0.0.1:7325](http://127.0.0.1:7325/). In a second terminal, run `npm run check` to verify formatting, run the tests, build `Puerto-Ordaz.html` and inspect the offline artifact. Use `npm run build` for just the bundle. The [Actions template](docs/ci/verify.yml) also compares two builds byte for byte.

The tests cover 5,000 seeded election runs, bilingual text, search and arrival points, pin placement, perspective picking, parking and mesh generation. [Map regeneration](MAP-LICENSE.md#regeneration) is optional.

[OpenStreetMap and Copernicus credits](MAP-LICENSE.md) · [Three.js license](game/vendor/THREE-LICENSE.txt) · [Nunito license](game/OFL.txt)
