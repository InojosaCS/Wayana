# Colegio Loyola Gumilla

[Visit the school](https://inojosacs.github.io/puerto-ordaz-play/#loyola). Select **A pie** for the chapel or **En carro** for the Vía Colombia approach. Select **A pie** at the [courtyard](https://inojosacs.github.io/puerto-ordaz-play/#loyola-patio) or the [gate](https://inojosacs.github.io/puerto-ordaz-play/#loyola-entrada) for the two other street views.

![The chapel, bell wall and shaded drive in the game](images/chapel.jpg)

## Matching the views

| View | Visual anchors | Source |
| --- | --- | --- |
| Chapel | Folded white eaves, freestanding cross wall, three recessed doors, terraced forecourt and parking | [School panorama](https://pbs.twimg.com/profile_banners/161381380/1690912902) |
| Driveway | Letter spacing on the lintel, paired lanes, red gates and yellow curbs | [School rules, 2019–20 cover](https://www.studocu.com/latam/document/universidad-nacional-experimental-del-magisterio-samuel-robinson/tecnicas-basicas-del-servicio-de-policia/acuerdos-de-paz-convivencia-escolar-y-comunitaria-2019-2020/83240621) |
| Courtyard | Canopy slope, screen walls, stair direction and red frames | [Fundación Arquitectura y Ciudad, postal 240](https://fundaayc.com/2020/12/13/algo-mas-sobre-la-postal-no-240/) |
| Aerial | Relative position of the chapel, auditorium and teaching wings | [Archived aerial](https://fundaayc.com/wp-content/uploads/2021/12/postal-240.png?w=1024) and [OpenStreetMap parcel](https://www.openstreetmap.org/way/756056827) |

| Driveway | Courtyard |
| --- | --- |
| ![Game gate](images/loyola-gate.jpg) | ![Game courtyard](images/loyola-court.jpg) |

These are visual estimates. The camera poses were fitted by eye. The aerial shows an earlier configuration than the current map. Wall heights, textures, the simplified crest, tree cover, parking and gate location are inferred. The project ships procedural materials and the game captures above. The reference photographs stay outside the release.

![Aerial view with the auditorium shell and classroom daylight strips](images/loyola-campus.jpg)

## Four views of one campus

The camera poses stayed fixed across releases. The courtyard stair edges now follow the diagonal visible in the photograph. A strip of the existing concrete texture carries the light falloff across each of the seven treads. The same run and bend control the mesh and the walking height. Two piers support the gallery beneath the anniversary banner. Both block movement, leaving a clear path to the doors.

| Camera | v0.15.1 | v0.16–0.17 | v0.18 | What still differs |
| --- | ---: | ---: | ---: | --- |
| Chapel | 90 | 91 | 91 | Skyline behind the trees and spacing of parked cars |
| Entrance | 85 | 90 | 90 | Surface wear, crest details and tree shadows |
| Courtyard | 87 | 90 | 94 | Left stair abutment, tree placement and back wall |
| Campus | 78 | 85 | 85 | Later additions, parking and vegetation |
| Mean | 85 | 89 | 90 | Visual estimates out of 100 |

## Rendering and testing

Nine sample points identify the existing classroom and auditorium footprints. The polygons define the bearing slabs and collision boundaries. Both cameras share the auditorium shell. The map adds the raised classroom roof strips as a single batch. The street camera skips that batch. The stairs and gate have movement tests in [flight.cjs](../tests/flight.cjs). The two cameras use different tree representations. Concrete, screen blocks, paving and windows occupy a single 1024 × 1024 texture. The school group is skipped beyond the street fog.

Run `python3 tools/loyola-review.py /path/to/v0.15.1.html`. Open the two printed loopback links in turn. Press **Compare views**, then **Measure drive** three times per page. The [camera fixture](../tools/loyola-benchmark.js) writes four JPEGs per version to a new temporary directory. It only instruments the review build.

The route follows 114 m of the approach at 1280 × 720, after streaming and 60 warmup frames. Measurements use 400 animation frame intervals per run. These numbers apply to the development Mac and its in-app browser. They exclude page load and initial shader compilation.

| Revision | Median FPS | p95 intervals in three runs (ms) | Median calls | Median triangles |
| --- | ---: | --- | ---: | ---: |
| v0.15.1 | 120 | 9.8, 9.1, 10.0 | 57 | 30,196 |
| v0.16.0 | 120 | 10.3, 9.9, 10.0 | 57 | 29,787 |

The revised gallery and roof geometry reduced the median by 409 triangles. The median of the three p95 intervals increased by 0.2 ms. Both builds reached the display limit. The counters exclude the shadow pass. Compare the two builds on this route only. The earlier Alta Vista tests ran at a different refresh rate.
