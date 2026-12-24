# Colegio Loyola Gumilla

[Visit the school](https://inojosacs.github.io/puerto-ordaz-play/#loyola). Select **A pie** for the chapel or **En carro** for the Vía Colombia approach. For a second pedestrian view search for **Patio del Loyola**.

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

## Rendering and testing

Nine sample points identify the existing classroom and auditorium footprints. The same polygons drive the custom roofs and the collision tests. The street scene and the atlas share the landmark meshes. The two cameras use different tree representations. Concrete, screen blocks, paving and windows occupy a single 1024 × 1024 texture. The school group is skipped beyond the street fog.

Run `python3 tools/loyola-review.py /path/to/v0.10.0.html`. Open the two printed loopback links in turn. Press **Compare views**, then **Measure drive** three times per page. The [camera fixture](../tools/loyola-benchmark.js) writes four JPEGs per version to a new temporary directory. It only instruments the review build.

The route follows 114 m of the approach at 1280 × 720, after streaming and 60 warmup frames. Measurements use 400 animation frame intervals per run. These numbers apply to the development Mac and its in-app browser. They exclude page load and initial shader compilation.

| Revision | Median FPS | p95 intervals in three runs (ms) | Median calls | Median triangles |
| --- | ---: | --- | ---: | ---: |
| v0.10.0 | 120 | 8.4, 9.3, 9.1 | 55 | 20,869 |
| v0.11.0 | 120 | 9.3, 9.3, 9.3 | 56 | 25,319 |

Both versions reached the display limit. Extra geometry still has a cost, especially on lower-end GPUs.
