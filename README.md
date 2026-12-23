# Puerto Ordaz • Alcalde

A single-player 3D mayoral role-playing game set in Ciudad Guayana. You begin on Calle Cuchivero beside Plaza del Hierro. Public services, campaign decisions and in-person visits influence your chances of winning a four-year term.

## Play

Download the HTML file from the private Releases page and open it in Chrome. It runs offline. From a repository checkout, open `game/index.html` directly or serve the game with `python3 -m http.server 7325 --bind 127.0.0.1 --directory game`. Progress is stored locally per browser and origin. Switch between English and Spanish in the HUD or Settings. Changing language preserves the active game.

| Input | Action |
| --- | --- |
| W / S and A / D | Move, reverse, turn and steer |
| Shift / Space | Run on foot or brake in the car |
| E / R | Enter or exit the car / call the car |
| Drag / V | Look around / toggle overhead mode |
| I | Open the illustrated service map, inspect a district, fund a project or review a crisis |
| M | Set a waypoint, pan the map or fast travel |
| P | Answer a protest, respond to a contractor, debate rivals or canvass on foot |
| B / F | Manage city services / review a council decision |
| H / Esc | Controls and FPS / settings |

Before each quarterly vote you can respond to a political event, visit a campaign stop on foot within 135 m, and fund a public works project. Skipping a response gives rivals airtime. Corruption at 50% triggers a procurement audit the next quarter. Keep services at 65% or better and approval at 60% or better, then finish ahead of both other candidates. Election outcomes and named people are fictional.

## Architecture

JavaScript runs a local simulation. It updates political support at decision time, not every frame. There is no backend, account service, or remote save. Python and Shapely prepare map data offline. On the client the JavaScript simulation shares a spatial grid between WebGL street rendering, Canvas navigation and collision detection. Touch and keyboard use the same simulation.

The street renderer batches rigid geometry, draws nearby map tiles, and reduces resolution and local shadows under load. The mini-map refreshes less often than the 3D scene and is throttled while standing still. Both full-screen maps and modal dialogs pause rendering of the 3D world.

## Implementation and limitations

The map uses OpenStreetMap geometry in a local metric projection. See [map provenance](MAP-LICENSE.md). Detailed streets, service lanes, rivers, parks and footprints follow the data where mapped. Building appearance, signs, heights, tree placement and monuments are approximations. The terrain is flat and bridges are at road level. Traffic is ambient and follows short stretches of road. Street view is a stylized third-person simulation. Waypoints show straight-line distance. Fast travel goes to a nearby road. Some sites require walking the last stretch.

Three.js renders nearby 160 m blocks with combined geometry, cached ground textures, fog and adaptive display resolution. The map and no-WebGL fallback use Canvas 2D. In the fallback an arrow represents the player. Navigation and campaign play require no network requests.

## Test and build

Run `node tests/simulation.cjs` and `node tests/language.cjs` with Node 18 or newer. Run `python3 tools/bundle.py Puerto-Ordaz.html` to inline the game, art, licenses and map.

To rebuild the database, use Python with osmium 4.4 and Shapely 2.1. Place the [Venezuela extract](https://download.geofabrik.de/south-america/venezuela.html) at `../venezuela.osm.pbf`. From the repository root run the following commands. The committed map works without these dependencies.

```sh
python3 tools/read.py ../venezuela.osm.pbf ../data.ndjson
python3 tools/water.py ../venezuela.osm.pbf ../water.ndjson
python3 tools/export.py
```

Three.js r160 is distributed under the MIT license. Nunito uses the SIL Open Font License. Advisor portraits were generated for this game. The illustrated issues map uses original AI-generated art. Its markers link to the street navigation map but the art itself is schematic.
