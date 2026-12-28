# Residential streets in Puerto Ordaz

[Wayana](https://inojosacs.github.io/wayana/) now includes **102.93 km** of residential streets from 1,127 OpenStreetMap ways across the playable area, in addition to the five [Villa Latina ways](villa-latina-geometry.md). The additions include 1.88 km inside the Alta Vista survey districts. All 4,477 distinct road vertices connect to the Plaza del Hierro navigation graph.

## Where the extra roads came from

The earlier importer covered ordinary residential roads, service roads and tracks but skipped the `living_street` class. Across the playable area, the local extract contained 1,285 such ways. The new [importer](../tools/residential_roads.py) leaves out the five Villa Latina ways already present. It clips to 4.5 m inside the perimeter so the player can use both sides of the road. Three ways only touch the outer margin.

| Stage                                   | Source ways represented | Game polylines |    Length |
| --------------------------------------- | ----------------------: | -------------: | --------: |
| Inside margin, excluding Villa Latina   |                   1,277 |          1,277 | 122.95 km |
| Connected to mapped junctions           |                   1,261 |          1,268 | 121.76 km |
| Clear of obstacles and reachable by GPS |                   1,127 |          1,174 | 102.93 km |

A way can contribute only part of its length. Where a street meets a wall that cannot be safely adjusted, the game ends the road before the obstacle. It removes isolated pieces and routes that would require leaving the playable perimeter. The source provides 217 distinct street names. Unnamed streets remain unnamed.

Of the 1,127 included ways, 529 carry private access tags and 29 are restricted to destination traffic. They are open for gameplay. Actual access may be restricted, and the simulation cannot provide real-world directions or confirm pavement conditions.

## Geometry and performance

The [street layer](../game/residential-roads.js) runs once before the spatial grid is built. It appends roads without renumbering streets or buildings. It stores source junctions and curves on the same 0.1 m grid as the city. A junction missing from a simplified older polyline can use the navigator's endpoint split within 2.55 m when the source also records the crossing. The same geometry feeds the road surface, map, GPS and collision checks.

The model estimates a standard width of 5.5 m, reduced to 5 m for 457 polylines with less than 3.05 m between a centre line and a wall. The smallest measured centre-to-wall distance is 2.82 m. No added centre line crosses mapped water.

The importer sets back 808 automatically generated footprints. It preserves existing corners wherever possible, retaining the original precision of rotated buildings. It protects the original mapped building layer, hand-built districts, the Villa Latina survey and Alta Vista roof geometry. The [city audit](neighbourhoods.md) still finds 20,272 of 22,434 Microsoft and 1,477 of 1,503 OpenStreetMap reference buildings outside Alta Vista. Microsoft area coverage drops from 85.84% to 85.70% as roof edges clear the road. OpenStreetMap area coverage remains 95.36%. The count of street-facing house designs grows from 20,394 to 26,421 in that audit.

The file adds 47,232 bytes before compression and 31,400 bytes when compressed alone with gzip level 9. Coordinates are delta encoded and names share a dictionary. No map server, remote tiles or additional libraries are needed during play.

## Regression checks

The [street test](../tests/residential-roads.cjs) checks every new vertex for a finite navigation cost and samples every segment at intervals of at most half a metre. The centre, two driving lanes and two walking margins give 1,060,825 collision checks. Keyboard simulation also covers 16 walks totalling 4,946 m and 32 drives totalling 9,860 m. The drives follow the selected roads in both directions. Examples include the following mapped ways.

| Area of the grid                | Streets exercised                                                                                                                                                                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Western and southern approaches | [Vereda 70](https://www.openstreetmap.org/way/524953598), [Avenida 03](https://www.openstreetmap.org/way/527105623), [Avenida 05](https://www.openstreetmap.org/way/527107819), [Carretera Principal de Suapure](https://www.openstreetmap.org/way/527114483)          |
| Southern neighbourhoods         | [Calle 7 Río Aro](https://www.openstreetmap.org/way/524444015), [Principal de Los Bucares](https://www.openstreetmap.org/way/525466957), [Calle Vista Al Río](https://www.openstreetmap.org/way/135124105), [Calle Unión](https://www.openstreetmap.org/way/525972996) |
| Central and northern districts  | [Calle Barquisimeto](https://www.openstreetmap.org/way/73306178), [Calle Acapulco](https://www.openstreetmap.org/way/136558512), [Calle Europa](https://www.openstreetmap.org/way/891697074), [Calle Bombay](https://www.openstreetmap.org/way/134861255)              |
| Eastern districts               | [Calle El Junquito](https://www.openstreetmap.org/way/73305293), [Senda Honda](https://www.openstreetmap.org/way/887294911), [Calle Cumaná](https://www.openstreetmap.org/way/919732459), [Calle Pontevedra](https://www.openstreetmap.org/way/134861547)              |

## Reproduce the checks

Use the [pinned geographic sources and licences](../MAP-LICENSE.md), the project's installed Prettier, Node 18+, Python 3.10+, NumPy and Shapely 2.1.2. The default run regenerates in memory and compares the checked-in file byte for byte. It starts from the pre-existing geometry, independently of the scripts in the tests. Use `--write game/residential-roads.js` to replace the file after reviewing input changes.

```sh
python3 tools/residential_roads.py --osm ../data.ndjson
node tests/residential-roads.cjs
node tests/villa-latina.cjs
npm run build
python3 tools/city_coverage.py ../pzo.geojsonl.gz --audit ../data.ndjson
```

Street geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The footprint corrections derive from the bundled Google Open Buildings and Microsoft Global ML Building Footprints layers.
