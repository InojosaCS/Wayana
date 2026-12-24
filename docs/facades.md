# Street façades · v0.22.0

[Campo B](https://inojosacs.github.io/puerto-ordaz-play/#campo-b) · [Chilemex](https://inojosacs.github.io/puerto-ordaz-play/#chilemex) · [Villa Alianza](https://inojosacs.github.io/puerto-ordaz-play/#villa-alianza) · [Los Olivos](https://inojosacs.github.io/puerto-ordaz-play/#los-olivos)

Select **A pie** on the map. Each shared view starts on a public street. The map pin identifies a street or a named site. A portal listing is never attached to an inferred private address.

## What changed

| Campo B · Carrera Colombia | Chilemex · Avenida Estados Unidos |
| --- | --- |
| ![Brick and concrete frame](images/campo-b.jpg) | ![White portal with tall glass](images/chilemex-house.jpg) |
| **Villa Alianza · Calle Filadelfia** | **Los Olivos · Carrera España** |
| ![Dark metal fence, lower garden and shutter](images/villa-alianza.jpg) | ![Short green awnings over the garage](images/los-olivos.jpg) |
| **[C.C. Suata](https://inojosacs.github.io/puerto-ordaz-play/#suata)** | **[Los Samanes Plaza](https://inojosacs.github.io/puerto-ordaz-play/#samanes-plaza)** |
| ![Suata on Calle Neverí](images/suata.jpg) | ![Salmon high-rise and brick entrance](images/samanes-plaza.jpg) |

All six pictures are in-game captures. No listing photographs ship in the renderer. The source pages below may expire or change.

## How much of the city is covered?

The playable perimeter contains 32,408 building footprints by bounding-box centre after removing open-plaza objects. This includes annexes and joined roofs. A footprint is not necessarily one dwelling.

* **29,709** use the new [residential finishes](../game/housing.js). Of these, 565 get apartment or tall-building treatment. Some of the remaining low buildings are likely garages or outbuildings. Other renderers handle the 2,699 remaining footprints, including retail, schools, district models and warehouses.
* **19,450** have a road-facing residential entrance in that same perimeter. A building without a suitable road-facing edge can still receive side windows, materials and a roof. The comparable [outside Alta Vista audit](neighbourhoods.md) counts 19,445 out of 31,328 (62.07%), up from 17,104 (54.60%). The denominator includes shops, institutions and industrial buildings.
* **1,641** have at least one mapped attribute or compound match: 221 materials, 158 wall colours, 114 roof colours and 168 compound memberships, with overlaps. Many records specify only use. Hand-built landmarks and campus models keep their own finishes. The tag count is not a count of properties matched to photos.

These counts measure renderer coverage. There is insufficient independent street photography to estimate a citywide similarity percentage. The 32 review cameras are purposive cases including repeat angles and an unchanged control.

## What the photographs support

| Site | Evidence carried into the model | Remaining uncertainty |
| --- | --- | --- |
| [C.C. Suata](https://www.century21.com.ve/v/propiedad/168199_centro-comercial-en-venta-c-c-suata-unare-ii/oficina_2344-century-21-guayana-plaza_local) · [second angle](https://inmueble.mercadolibre.com.ve/MLV-1000737282-en-venta-excelente-centro-comercial-suata-ubicado-en-zona-industrial-unare-ii-calle-neveri-frente-al-aeropuerto-de-puerto-ordaz-_JM) | Glazed corner, dark frame, panel crown, low fence and three palms | Bay widths, projecting roof depth and sign position |
| [Los Samanes Plaza](https://venezuela.bienesonline.com/ficha-apartamento-venta-ciudad-guayana-bolivar_APV201200.php) | Salmon tower, cream horizontal projections, brick gatehouse and two-line sign | Lobby glazing and gate setback |
| [Residencias 303](https://apartamento.mercadolibre.com.ve/MLV-776090003-en-alquiler-apartamento-semi-amoblado-en-el-conj-resd-303-en-la-urb-alta-vista-en-puerto-ordaz-_JM) | Two cream stepped towers above shops with long window bands | Street view partly blocked by the shopping podium |
| [C.C. Chilemex](https://empresasmorgado.com/inmuebles/centro-comercial-chilemex) | Existing angled brick wings, dark glazing and upright lettering retained as a control | Ground-floor detail and spacing |
| [Campo B](https://rivinotinto.com/concorde/detalle.php?id=24460) · [second property](https://espaciosideral.net/inmuebles/casa/puerto-ordaz/se-vende-comoda-casa-en-circuito-cerrado-del-campo-b-de-ferrominera-orinoco-amplios-y-comodos-espacios-c-32678-mts%C2%B2-t-58208-mts%C2%B2-puerto-ordaz-estado-bolivar/) | Brick panels, asymmetric openings, concrete terrace frame, separate pedestrian access and planted wall | The references are examples in the neighbourhood. Individual house identities are unknown |
| [Chilemex](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV136925.php) · [Los Olivos](https://listado.mercadolibre.com.ve/inmuebles/venta/los-olivos-puerto-ordaz_BEDROOMS_3-3) | Tall glass faces and white rails in Chilemex, paired green awnings and a tiled wall cap in Los Olivos | Neither listing establishes a match to a specific lot |
| Villa Alianza · [commercial reference](https://webven.genioi.com/listing/38047_commercial-premises-for-sale-with-warehouse-and-land-on-avenida-colombia) | Public street alignment, contrasting ironwork and a low garden fence | Commercial frontage is a weak proxy. No verified photograph of the specific homes on Calle Filadelfia |
| [Curagua](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV230094.php) · [Río Negro](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV156003.php) · [Villa Náutica](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV155477.php) | Arched openings, light paint, metal grilles and tiled eaves | Heights and additions behind the walls |
| [Villa Guayana](https://venezuela.bienesonline.com/ficha-casa-venta-bolivar-bolivar_CAV135626.php) · [Río Aro](https://venezuela.bienesonline.com/fotos-APV99860-inicio.php) · [Ventuari](https://listado.mercadolibre.com.ve/inmuebles/alquiler/inmobiliaria/apartamentos-en-ventuari-puerto-ordaz) | Ochre rows, brick finishes and apartment service cores | No unit-by-unit survey |
| [Unare](https://apartamento.mercadolibre.com.ve/MLV-930016644-apartamento-con-local-en-venta-unare-ii-puerto-ordaz-jt-_JM) · [Neverí](https://www.century21.com.ve/propiedad/979895_galpon-en-venta-o-alquiler-calle-neveri-unare-puerto-ordaz) | Mixed-use frontages, long galleries and steel doors | Individual tenant openings and materials |

## Repeatable checks

The [offline join](../tools/facade_survey.py) reads the same local OpenStreetMap extract used for education. A match must cover at least 80% of the larger polygon. For a named housing compound, at least 85% of the footprint must lie inside the parcel. Only selected fields are serialized into the [8,303-byte table](../game/facade-data.js). The nearest district point is an estimate where no parcel information exists. A weak map caches each finish. Masonry, bars and window variation use the existing shader, and planting uses the tile foliage batch. Small yard geometry is street-only.

Run from the repository root with Shapely 2 and the extracts described in [neighbourhoods](neighbourhoods.md). The review fixture renders both builds at the [same 32 poses](../tools/facade-views.json).

```sh
python3 tools/facade_survey.py ../data.ndjson
npm run check
python3 tools/city_coverage.py ../pzo.geojsonl.gz --audit ../data.ndjson
python3 tools/loyola-review.py --facades ../previous-release.html
```

### Driving test

Create a separate, instrumented build with `python3 tools/bundle.py drive.html --benchmark`. Serve it on an isolated loopback origin and select **Residential suite**. The release omits the fixture. The [route table](../tools/drive-routes.json) uses game coordinates in metres. The flight tests sample each path at 2 m intervals to check proximity to the road, playable limits and collision clearance.

Single browser run per release, 1280 × 720, same 14 polylines, same order, 48 warm-up frames then 400 measured per route. The fixture forces car poses to keep geometry and camera motion reproducible. It bypasses acceleration and steering. Distances differ. Compare versions along a row. Frame intervals include browser scheduling and are not isolated GPU times. The 60 Hz display limits average FPS.

| Area / road | m | FPS before → after | p95 ms before → after | p95 draws | p95 triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Campo B · Carrera Colombia | 455 | 60.0 → 60.0 | 17.1 → 18.1 | 72 → 64 | 57317 → 64025 |
| Chilemex · Avenida Estados Unidos | 285 | 60.0 → 60.0 | 17.6 → 17.9 | 87 → 78 | 62626 → 68288 |
| Villa Alianza · Calle Filadelfia | 302 | 60.0 → 60.0 | 17.5 → 18.0 | 82 → 75 | 59674 → 71328 |
| Los Olivos · Carrera España | 334 | 60.0 → 59.9 | 17.3 → 18.2 | 73 → 65 | 97032 → 69614 |
| Villa Asia · Carrera India | 346 | 60.0 → 60.0 | 17.6 → 18.3 | 69 → 60 | 113535 → 98663 |
| Río Aro · Calle 12 | 274 | 60.0 → 60.0 | 17.6 → 18.2 | 73 → 67 | 73660 → 73486 |
| Curagua · Avenida Principal de Curagua | 351 | 60.0 → 59.9 | 17.6 → 18.2 | 73 → 67 | 57278 → 58064 |
| Villa Granada · Calle Bonaire | 210 | 60.0 → 60.0 | 17.5 → 18.2 | 65 → 55 | 47914 → 55312 |
| Villa Brasil · Senda Curitiba | 201 | 60.0 → 59.6 | 17.5 → 18.1 | 70 → 60 | 48087 → 48349 |
| Los Saltos · Calle 05 | 267 | 60.0 → 60.0 | 17.5 → 18.0 | 67 → 60 | 44297 → 48035 |
| Villa Africana · Transversal 05 | 164 | 60.0 → 60.0 | 17.4 → 18.1 | 70 → 61 | 106954 → 88087 |
| Castillito · Avenida Principal de Castillito | 342 | 60.0 → 60.0 | 17.3 → 18.0 | 83 → 77 | 69861 → 81217 |
| Unare · Avenida 04 | 559 | 59.5 → 60.0 | 17.4 → 18.0 | 67 → 60 | 66057 → 76663 |
| Alta Vista · Calle Cuchivero | 850 | 60.0 → 60.0 | 17.5 → 18.3 | 100 → 100 | 126346 → 126346 |

The comparison used the published v0.21.2 HTML and v0.22.0 with the same fixture. The release grew 34,298 bytes to 12,489,651 bytes. Draw calls dropped in 13 routes. The 95th percentile of frame time increased by 0.3 to 1.0 ms. A single run does not isolate the source of that increase or predict performance on mobile hardware.
