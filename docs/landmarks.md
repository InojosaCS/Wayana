# Puerto Ordaz from 100 viewpoints

Open a place from the table. **A pie** puts you at a pedestrian viewpoint. **En carro** uses a reachable street, which may be some distance from the entrance. **Mover aquí** keeps the map open. The links select a destination without moving the player or starting a term.

| [Orinokia Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-37) | [Centro Ítalo Venezolano](https://inojosacs.github.io/puerto-ordaz-play/#pzo-29) |
| --- | --- |
| ![Bowed canopy over the entrance and taxi lane](images/orinokia-front.jpg) | ![Deep overhangs and vertical fins above the entrance court](images/italo-front.jpg) |
| [UCAB Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-62) | [Manuel Carlos Piar Airport](https://inojosacs.github.io/puerto-ordaz-play/#pzo-89) |
| ![Projecting library windows](images/ucab-library.jpg) | ![Yellow terminal and sheltered drop-off](images/piar-terminal.jpg) |

## Selection and limits

The [city overview](https://es.wikipedia.org/wiki/Puerto_Ordaz), [travel recommendations](https://www.reddit.com/r/vzla/comments/1pbitxn) and [a local discussion](https://www.reddit.com/r/venezuela/comments/1k9mniw) informed the short list. Access to exterior photographs and a mappable position also influenced the selection. The 100 include everyday destinations and skyline buildings visible on a drive through Alta Vista. The selection overlaps the existing travel guide. Towers with useful reference photographs and visible civic structures also have entries here. There is no popularity score. [Colegio Loyola Gumilla](loyola.md) has a separate four-view study.

The goal for each stop is a recognizable first view. Examples include the radial seating and exposed steel around Cachamay, the curved blue bay of the UCAB library and the rounded window bands at Clínica Puerto Ordaz. The airport uses the passenger terminal for the arrival. The falls and the entrance to Parque La Llovizna have distinct destinations.

The reference pages below document individual views. They span different dates. The cathedral, for example, appears during construction. Camera poses, floor heights, hidden elevations, storefront contents and vegetation are estimates. A match from one direction says little about the rest of the site. These are exterior reconstructions, with no surveyed dimensions or claim of current conditions. No reference photos from this study are bundled in the game.

## How to reproduce the comparisons

1. From the project root, run `python3 tools/loyola-review.py --all /path/to/previous-release.html`. Omit the previous file to capture just the current checkout. This writes 155 views per build. The combined set includes the raised windmill, the four school views and the six supplemental angles. Use `--city` for the original 100 poses or omit the flag for just the school. Use `--districts` for [40 urban views](../tools/district-views.json) or `--extra` for [alternate cameras](../tools/extra-views.json) at the club and park, including the raised view of the windmill (111) and a plate close-up (208). Use separate output directories for these sets because 111 has two viewpoints.
2. Open the loopback URLs printed by the script. Select **Compare views** on each page. The server accepts JPEGs only at the local capture endpoints and writes to a new temporary directory. The filenames contain the same numeric key as the game links. Stop the server with Ctrl+C.
3. Compare each pair with its source. The two game builds use identical camera parameters from [the camera table](../tools/city-views.json). The reference positions were inferred visually. The reviewer hides the HUD and player and warms nearby tiles. It uses 97 street projections and three aerial projections. The game uses a wider third-person camera by default.

For a gameplay check, run `python3 tools/loyola-review.py --arrivals` and click **Compare views**. The 100 captures use the third-person camera, including the avatar and nearby vehicle. The reference cameras above remain fixed. At sixteen stops the pedestrian starts a few steps ahead of the photographic viewpoint so there is space to follow the avatar. At Teatro de Piedras the character starts farther down the central aisle.

[The landmark registry](../game/city-views.js) maps destinations to walking positions, sightlines and optional façade geometry. [Elevation profiles](../game/facades.js) write straight into the existing building buffers. [Freestanding elements](../game/buildings.js) and [outdoor spaces](../game/public-spaces.js) share geometry across the street and map views. Lettering shares one atlas. Small details disappear at low zoom and whole sites drop out beyond street fog. An entrance index keeps new vegetation and parked vehicles from covering the walking views.

## Visual review

[Scores, observations and sources for all 100 landmarks](Puerto-Ordaz-100.csv) · [40 urban comparisons](Puerto-Ordaz-40.csv) · [Sampling method and results by district](city-sample.md)

We graded the rendered exteriors by eye against the linked photographs. Each of five criteria contributes up to 20 points. The criteria cover silhouette, proportions, materials and colour, distinctive details, and surroundings. A missing feature earns zero, a partial match about 10, a recognizable match with clear differences about 16 and a very close match up to 20. Add the five components to read the score out of 100.

The 100 landmarks averaged **87.61** in v0.19.0, up from 87.38 in v0.18.0 and 81.59 in v0.13. The previous column in the CSV uses v0.18.0. Ten scores increased. The range is 85 to 91 against a target of 95. The same photos informed modelling and evaluation. Differences of a few tenths in the mean are smaller than the likely uncertainty of a visual judgement.

Loyola was the original 80-point reference. Its four [fixed-camera estimates](loyola.md) now average 90, up from 85 in v0.15.0. The club and park also have four reference views each. Each of the other 97 estimates describes one selected angle. Most views leave the far side, forecourt dimensions or interior unverified.

The [40 district views](city-sample.md) averaged **80.25** in v0.19.0, unchanged since v0.14.1, up from 65.975 in v0.13. The 20 aerial comparisons averaged 81.50 and the 20 street comparisons 79.00. 28 views reached 80 individually. This sample was used for tuning and cannot measure the accuracy of every street.

The six [supplemental camera poses](../tools/extra-views.json) cover Civeta (210), Lagar’s (211), the UCAB library (212), the terminal (213), Orinokia (214) and Loyola’s courtyard (215). They help compare photos taken at an angle. The scores still use the original views. The poses are independent of player arrival points.

### Streets and riverfront in v0.19

The review keeps all 40 original cameras, including 11 outside the new playable boundary. The remaining 29 average 80.48. The six new [residential views](../tools/residential-views.json) are a separate check and contribute no points to either series.

[Puente Caroní](https://inojosacs.github.io/puerto-ordaz-play/#puente-caroni) now follows two mapped spans. A common height function raises the deck, pedestrians, traffic and camera over the river. Compare the [boathouse and slipway](https://inojosacs.github.io/puerto-ordaz-play/#pzo-34), the [Ferrominera grandstand](https://inojosacs.github.io/puerto-ordaz-play/#pzo-30) and the [lower cascade](https://inojosacs.github.io/puerto-ordaz-play/#pzo-2). Shoreline details, water flow and bridge elevations are reconstructed.

### Covered entrances and courts

Select **A pie** at the [Loyola courtyard](https://inojosacs.github.io/puerto-ordaz-play/#loyola-patio) to inspect the chapel steps and the portico on the opposite side of the court. The [gate](https://inojosacs.github.io/puerto-ordaz-play/#loyola-entrada) is a separate stop. A [local height map](architecture.md#street-lighting) shades the portico, recessed shops and the entrance at [Uyapar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-93). The [Unare market](https://inojosacs.github.io/puerto-ordaz-play/#pzo-55) and [Loefling court](https://inojosacs.github.io/puerto-ordaz-play/#pzo-67) use a brighter finish for light reflected from the open sides.

### Street changes in v0.17

[Torre Angi](https://inojosacs.github.io/puerto-ordaz-play/#pzo-86) has two offset wings over a shared retail podium. [Torre Latina](https://inojosacs.github.io/puerto-ordaz-play/#pzo-88) has projecting balcony stacks on either side of its terracotta stairwell. Their side elevations and the eight parking spaces at Angi are estimates. The existing 64-car pool also serves the curbside bays across wider streets.

The game generates a 512 × 256 apartment window texture at startup. Repeating panes vary by story and bay. The brick shader has a separate treatment for walls with modeled windows. The street and map now share 200 placed trees and palms. A spatial index lets a tree stay visible when the block across the road streams out. Tests check clearances against buildings, roads, parked vehicles and player arrivals.

## Driving comparison

Use **Measure drive** with `--city` or `--all` at 1280 × 720 and pixel ratio 1. For each build, reload once, then run three times on the same page. Each drive covers 114 m in Alta Vista. The fixture discards 60 warm-up frames and records 400 frames. The first pass and repeat passes start with different cached scene content. Compare like passes.

| Metric | v0.18.0 | v0.19.0 |
| --- | ---: | ---: |
| FPS across all three runs | 120.0 | 120.0 |
| Frame interval p95 per run, ms | 9.3, 8.5, 8.9 | 9.2, 9.0, 9.0 |
| Frame interval p99 per run, ms | 9.4, 9.3, 9.2 | 9.3, 9.3, 9.2 |
| Frames over 16.67 ms out of 1,200 | 0 | 0 |
| First run draw calls, median / p95 | 73 / 90 | 75 / 90 |
| Repeat draw calls, median / p95 | 79 / 95 | 80 / 95 |
| Maximum calls, first / repeat | 98 / 103 | 98 / 103 |
| First run triangles, median / p95 | 74,691 / 80,030 | 75,033 / 80,609 |
| Repeat triangles, median / p95 | 79,847 / 85,260 | 80,123 / 85,536 |
| Offline HTML, bytes | 12,421,824 | 12,455,789 |

The in-app browser on this Mac reached the 120 Hz display limit on both builds. Each measured drive refreshed the light cache three times. Counters include those draws and the colour pass. Three.js resets the counters after shadow rendering, so the additional nearby pedestrian shadow pass is reflected only in frame intervals. These runs cover one route after warm-up. They cannot measure the remaining GPU capacity or predict performance on a phone.

## Places and references

| In game | Visual estimate | Sources |
| --- | ---: | --- |
| [Centro Ítalo Venezolano](https://inojosacs.github.io/puerto-ordaz-play/#pzo-29) | 90% | [Club](<https://www.sosbrutalism.org/cms/19088773>) · [Piscinas](<https://commons.wikimedia.org/wiki/File:Centro_Italo_Venezolano_de_Guayana_-_panoramio.jpg>) · [Gradas](<https://venezuela.italiani.it/centro-italo-de-guayana-mas-de-cuatro-decadas-de-historia/>) · [Terraza](<https://www.pinterest.com/pin/432204895462346499/>) |
| [Plaza de la Navidad](https://inojosacs.github.io/puerto-ordaz-play/#pzo-111) | 91% | [Molino](<https://es.pinterest.com/pin/fotosvideo-areo-de-venezuela-on-instagram-cuantos-conocen-este-icono-de-todos-los-guayaneses-parque-la-navidad-puerto-ordaz--707135578981148435/>) · [Acceso](<https://ecency.com/relevant/%40carminasalazarte/christmas-park-a-fantasy-in-the-middle-of-the-city-engesp>) · [Aspas](<https://soypuertoordaz.wixsite.com/website/post/parque-la-navidad-un-espacio-guayan%C3%A9s-lleno-de-magia>) · [Árbol](<https://fundaayc.com/2018/03/28/1988-parque-de-la-navidad-puerto-ordaz-estado-bolivar/>) |
| [Colegio Loyola Gumilla](https://inojosacs.github.io/puerto-ordaz-play/#pzo-61) | 90% | [Capilla](<https://x.com/colegioloyola>) · [Portón](<https://www.studocu.com/latam/document/universidad-nacional-experimental-del-magisterio-samuel-robinson/tecnicas-basicas-del-servicio-de-policia/acuerdos-de-paz-convivencia-escolar-y-comunitaria-2019-2020/83240621>) · [Patio](<https://fundaayc.com/2020/12/13/algo-mas-sobre-la-postal-no-240/>) · [Conjunto](<https://fundaayc.com/2020/12/13/algo-mas-sobre-la-postal-no-240/>) |
| [CTE Cachamay](https://inojosacs.github.io/puerto-ordaz-play/#pzo-28) | 90% | [alejandroudit.blogspot.com](<https://alejandroudit.blogspot.com/2012/06/cte-cachamay.html>) |
| [Orinokia Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-37) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Orinokia_Mall_12.jpg>) |
| [UCAB Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-62) | 90% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Biblioteca_de_la_UCAB_Guayana_20.jpg>) |
| [C.C. Costa América](https://inojosacs.github.io/puerto-ordaz-play/#pzo-40) | 86% | [cg.com.ve](<https://cg.com.ve/inauguracion-de-lagars-restobar/>) |
| [Civeta Café](https://inojosacs.github.io/puerto-ordaz-play/#pzo-58) | 88% | [eatoutmap.com](<https://eatoutmap.com/es/venezuela/ciudad-guayana/civeta-cafe>) |
| [Aeropuerto Internacional Manuel Carlos Piar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-89) | 89% | [reallatino-tours.com](<https://www.reallatino-tours.com/venezuela-reisen/reiseziele/ciudad-guayana-94/>) |
| [C.C. Babilonia](https://inojosacs.github.io/puerto-ordaz-play/#pzo-46) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Babilonia_Mall_Center_03.jpg>) |
| [C.C. Caroní](https://inojosacs.github.io/puerto-ordaz-play/#pzo-47) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Caron%C3%AD_05.jpg>) |
| [C.C. Chilemex](https://inojosacs.github.io/puerto-ordaz-play/#pzo-51) | 90% | [empresasmorgado.com](<https://empresasmorgado.com/inmuebles/centro-comercial-chilemex>) |
| [C.C. Ciudad Alta Vista I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-38) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_I_01.jpg>) |
| [C.C. Ciudad Alta Vista II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-39) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_II_01.jpg>) |
| [C.C. Doña Delia](https://inojosacs.github.io/puerto-ordaz-play/#pzo-140) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Do%C3%B1a_Delia_02.jpg>) |
| [C.C. Gran Sabana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-142) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Gran_Sabana_04.jpg>) |
| [C.C. La Churuata](https://inojosacs.github.io/puerto-ordaz-play/#pzo-43) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_La_Churuata_27.jpg>) |
| [C.C. Mamy](https://inojosacs.github.io/puerto-ordaz-play/#pzo-44) | 90% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Mamy_02.jpg>) |
| [C.C. Naraya](https://inojosacs.github.io/puerto-ordaz-play/#pzo-45) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Naraya_05.jpg>) |
| [C.C. Plaza Atlántico Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-42) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Plaza_Atl%C3%A1ntico_01.jpg>) |
| [C.C. Torre Loreto](https://inojosacs.github.io/puerto-ordaz-play/#pzo-49) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Torre_Loreto_05.jpg>) |
| [Central Santo Tomé III](https://inojosacs.github.io/puerto-ordaz-play/#pzo-54) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Central_Santo_Tom%C3%A9_III_(01).jpg>) |
| [Centro Cívico](https://inojosacs.github.io/puerto-ordaz-play/#pzo-15) | 87% | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/centro-de-puerto-ordaz-entre-el-olvido-y-proyectos-de-reactivacion-sin-respuesta/>) |
| [Ciudad Traki Alta Vista](https://inojosacs.github.io/puerto-ordaz-play/#pzo-41) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Ciudad_Traki_Alta_Vista_01.jpg>) |
| [Club Náutico Caroní](https://inojosacs.github.io/puerto-ordaz-play/#pzo-34) | 87% | [culturaminiteka.com](<https://culturaminiteka.com/archivo/templos/club-nautico-caroni>) |
| [Clínica Chilemex](https://inojosacs.github.io/puerto-ordaz-play/#pzo-96) | 87% | [confirmado.com.ve](<https://confirmado.com.ve/en-puerto-ordaz-roban-pacientes-en-una-clinica/>) |
| [Clínica Puerto Ordaz](https://inojosacs.github.io/puerto-ordaz-play/#pzo-95) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Cl%C3%ADnica_Puerto_Ordaz_01.jpg>) |
| [Ecomuseo del Caroní](https://inojosacs.github.io/puerto-ordaz-play/#pzo-4) | 88% | [megaconstrucciones.net](<https://megaconstrucciones.net/?construccion=ciudad-guayana>) |
| [Edificio Aloha](https://inojosacs.github.io/puerto-ordaz-play/#pzo-143) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Aloha.jpg>) |
| [Edificio Altamira](https://inojosacs.github.io/puerto-ordaz-play/#pzo-107) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Altamira_02.jpg>) |
| [Edificio Amaral](https://inojosacs.github.io/puerto-ordaz-play/#pzo-144) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Amaral_02.jpg>) |
| [Edificio Araguaney](https://inojosacs.github.io/puerto-ordaz-play/#pzo-110) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Araguaney_02.jpg>) |
| [Edificio Banvenez](https://inojosacs.github.io/puerto-ordaz-play/#pzo-145) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Banvenez.jpg>) |
| [Edificio Budapest](https://inojosacs.github.io/puerto-ordaz-play/#pzo-146) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Budapest_01.jpg>) |
| [Edificio Camino Real](https://inojosacs.github.io/puerto-ordaz-play/#pzo-132) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Camino_Real_02.jpg>) |
| [Edificio Coronado Plaza](https://inojosacs.github.io/puerto-ordaz-play/#pzo-147) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Coronado_Plaza_03.jpg>) |
| [Edificio El Yagual](https://inojosacs.github.io/puerto-ordaz-play/#pzo-130) | 90% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_El_Yagual_02.jpg>) |
| [Edificio General de Seguros](https://inojosacs.github.io/puerto-ordaz-play/#pzo-149) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_General_de_Seguros_05.jpg>) |
| [Edificio Majo](https://inojosacs.github.io/puerto-ordaz-play/#pzo-123) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Majo_02.jpg>) |
| [Edificio Mediterráneo](https://inojosacs.github.io/puerto-ordaz-play/#pzo-129) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Mediterr%C3%A1neo.jpg>) |
| [Edificio Mimu](https://inojosacs.github.io/puerto-ordaz-play/#pzo-128) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Mimu_02.jpg>) |
| [Edificio Monterrey](https://inojosacs.github.io/puerto-ordaz-play/#pzo-133) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Monterrey_02.jpg>) |
| [Edificio Paris](https://inojosacs.github.io/puerto-ordaz-play/#pzo-151) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Paris_01.jpg>) |
| [Edificio Provincial](https://inojosacs.github.io/puerto-ordaz-play/#pzo-106) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_del_Provincial_02.jpg>) |
| [Edificio Tamanaco I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-108) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Tamanaco_I_02.jpg>) |
| [Edificio Tamanaco II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-124) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Tamanaco_II_02.jpg>) |
| [Edificio Tibidabo](https://inojosacs.github.io/puerto-ordaz-play/#pzo-127) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Tibidabo_02.jpg>) |
| [Edificio Urimán I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-131) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Urim%C3%A1n_I_01.jpg>) |
| [Edificio Urimán II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-109) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Urim%C3%A1n_II_01.jpg>) |
| [Edificio Yocoima](https://inojosacs.github.io/puerto-ordaz-play/#pzo-153) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Yocoima.jpg>) |
| [Hospital Uyapar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-93) | 90% | [cronica.uno](<https://cronica.uno/medicos-y-enfermeros-quieren-mostrar-a-la-onu-crisis-en-hospitales-de-guayana/>) |
| [Hospital de Ferrominera](https://inojosacs.github.io/puerto-ordaz-play/#pzo-94) | 88% | [ferrominera.com](<https://www.ferrominera.com/publicaciones/arribamos-al-66-aniversario-de-la-clinica-piar-y-el-hospital-dr-americo-babo/>) |
| [Hotel Embajador](https://inojosacs.github.io/puerto-ordaz-play/#pzo-78) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_Embajador_03.jpg>) |
| [Hotel Plaza Merú](https://inojosacs.github.io/puerto-ordaz-play/#pzo-75) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_Plaza_Mer%C3%BA_06.jpg>) |
| [Hotel Rasil](https://inojosacs.github.io/puerto-ordaz-play/#pzo-77) | 89% | [tripadvisor.jp](<https://www.tripadvisor.jp/Hotel_Review-g316073-d585106-Reviews-Hotel_Rasil_Puerto_Ordaz-Ciudad_Guayana_Guayana_Region.html>) |
| [Hotel Venetur Orinoco](https://inojosacs.github.io/puerto-ordaz-play/#pzo-76) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_InterContinental_Guayana_(012).jpg>) |
| [Mercado de Puerto Ordaz](https://inojosacs.github.io/puerto-ordaz-play/#pzo-56) | 89% | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/mercado-de-puerto-ordaz-solitario-y-a-espera-de-remodelacion/>) |
| [Mercado de Unare](https://inojosacs.github.io/puerto-ordaz-play/#pzo-55) | 87% | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/mercado-de-unare-arranco-2025-con-pocos-puestos-activos-ante-la-baja-de-poder-adquisitivo/>) |
| [Monumento de Las Grapas](https://inojosacs.github.io/puerto-ordaz-play/#pzo-24) | 91% | [peakd.com](<https://peakd.com/hive-163772/%40carminasalazarte/plaza-de-los-tubos-puerto-ordaz-engesp>) |
| [Parque Cachamay](https://inojosacs.github.io/puerto-ordaz-play/#pzo-2) | 88% | [fotopaises.com](<https://www.fotopaises.com/foto/ciudad-guayana-venezuela-94414>) |
| [Parque Habitania](https://inojosacs.github.io/puerto-ordaz-play/#pzo-134) | 90% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Parque_Habitania_05.jpg>) |
| [Parque Loefling](https://inojosacs.github.io/puerto-ordaz-play/#pzo-3) | 88% | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/del-parque-loefling-solo-quedan-jaulas-llenas-de-monte/>) |
| [Parroquia Catedral San Juan Pablo II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-70) | 87% | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/roban-en-la-construccion-de-la-catedral-de-ciudad-guayana/>) |
| [Parroquia Nuestra Señora de Coromoto](https://inojosacs.github.io/puerto-ordaz-play/#pzo-71) | 87% | [primicia.com.ve](<https://primicia.com.ve/mas/servicios/iglesias-catolicas-en-las-que-puedes-contraer-nupcias-en-caroni/>) |
| [Plaza Monumental CVG](https://inojosacs.github.io/puerto-ordaz-play/#pzo-14) | 88% | [fundaayc.com](<https://fundaayc.com/2022/08/16/2004-plaza-monumento-cvg-puerto-ordaz/>) |
| [Plaza del Hierro](https://inojosacs.github.io/puerto-ordaz-play/#pzo-13) | 88% | [travelfeed.com](<https://travelfeed.com/%40wilfredocav/plaza-del-hierro-restored>) |
| [Polideportivo Venalum](https://inojosacs.github.io/puerto-ordaz-play/#pzo-31) | 86% | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/polideportivo-venalum-ofrece-actividades-a-la-comunidad-guayanesa/>) |
| [Polideportivo de Ferrominera](https://inojosacs.github.io/puerto-ordaz-play/#pzo-30) | 87% | [ferrominera.com](<https://www.ferrominera.com/publicaciones/todo-listo-para-el-panamericano-de-softbol-en-el-estadio-de-ferrominera/>) |
| [Redoma La Piña (Bauxilum)](https://inojosacs.github.io/puerto-ordaz-play/#pzo-26) | 89% | [soypuertoordaz.wixsite.com](<https://soypuertoordaz.wixsite.com/website/post/en-puerto-ordaz-siempre-cambiamos-los-nombres-de-las-direcciones>) |
| [Residencias Angostura](https://inojosacs.github.io/puerto-ordaz-play/#pzo-126) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Angostura_03.jpg>) |
| [Residencias Arivana Plaza](https://inojosacs.github.io/puerto-ordaz-play/#pzo-120) | 89% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Arivana_Plaza.jpg>) |
| [Residencias Arivana Suites](https://inojosacs.github.io/puerto-ordaz-play/#pzo-122) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Arivana_Suites.jpg>) |
| [Residencias Braga Park](https://inojosacs.github.io/puerto-ordaz-play/#pzo-136) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Braga_Park_02.jpg>) |
| [Residencias Monte Carmel](https://inojosacs.github.io/puerto-ordaz-play/#pzo-121) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Montecarmel.jpg>) |
| [Residencias Parque Caroní I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-156) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Parque_Caron%C3%AD_I_02.jpg>) |
| [Residencias Villa Verde](https://inojosacs.github.io/puerto-ordaz-play/#pzo-135) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Residencias_Villa_Verde.jpg>) |
| [Rosa Bela Hotel & Convention Center](https://inojosacs.github.io/puerto-ordaz-play/#pzo-114) | 86% | [stayoverhere.com](<https://www.stayoverhere.com/es/pernoctar/rosa-bela-hotel-convention-center~emcmnvzoth>) |
| [Sala de Arte Sidor](https://inojosacs.github.io/puerto-ordaz-play/#pzo-113) | 87% | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/sala-de-arte-sidor-un-exito-desde-su-reapertura/>) |
| [Salto La Llovizna](https://inojosacs.github.io/puerto-ordaz-play/#pzo-0) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Parque_La_Llovizna_(2014-01)_066.jpg>) |
| [Sede de la CVG](https://inojosacs.github.io/puerto-ordaz-play/#pzo-98) | 87% | [correodelcaroni.com](<https://correodelcaroni.com/laboral-economia/falta-de-autonomia-de-los-presidentes-impedira-mejoras-en-la-produccion-y-beneficios-en-las-filiales-de-cvg/>) |
| [Teatro de Piedras](https://inojosacs.github.io/puerto-ordaz-play/#pzo-5) | 88% | [parquelallovizna.blogspot.com](<https://parquelallovizna.blogspot.com/2014/02/teatro-y-tren.html>) |
| [Terminal de Pasajeros de Puerto Ordaz](https://inojosacs.github.io/puerto-ordaz-play/#pzo-90) | 89% | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/denuncian-condiciones-deplorables-en-terminal-de-puerto-ordaz/>) |
| [Torre Angi](https://inojosacs.github.io/puerto-ordaz-play/#pzo-86) | 91% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Angi_03.jpg>) |
| [Torre Belear](https://inojosacs.github.io/puerto-ordaz-play/#pzo-104) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Belear_06.jpg>) |
| [Torre Bell](https://inojosacs.github.io/puerto-ordaz-play/#pzo-82) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Bell_06.jpg>) |
| [Torre CEM](https://inojosacs.github.io/puerto-ordaz-play/#pzo-105) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_CEM.jpg>) |
| [Torre Caura](https://inojosacs.github.io/puerto-ordaz-play/#pzo-79) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Caura_01.jpg>) |
| [Torre Colón](https://inojosacs.github.io/puerto-ordaz-play/#pzo-83) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Col%C3%B3n_01.jpg>) |
| [Torre Continental](https://inojosacs.github.io/puerto-ordaz-play/#pzo-125) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Continental.jpg>) |
| [Torre Edelca](https://inojosacs.github.io/puerto-ordaz-play/#pzo-80) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Edelca_01.jpg>) |
| [Torre El Alférez](https://inojosacs.github.io/puerto-ordaz-play/#pzo-85) | 88% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_El_Alf%C3%A9rez_05.jpg>) |
| [Torre Empresarial Atlantis](https://inojosacs.github.io/puerto-ordaz-play/#pzo-87) | 85% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Empresarial_Atlantis_03.jpg>) |
| [Torre Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-102) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Guayana_05.jpg>) |
| [Torre Latina](https://inojosacs.github.io/puerto-ordaz-play/#pzo-88) | 90% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Latina_03.jpg>) |
| [Torre Maxys](https://inojosacs.github.io/puerto-ordaz-play/#pzo-100) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Maxis.jpg>) |
| [Torre Movistar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-84) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Movistar_(Puerto_Ordaz)_03.jpg>) |
| [Torre Nekuima](https://inojosacs.github.io/puerto-ordaz-play/#pzo-101) | 86% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Nekuima.jpg>) |
| [Torre Royal](https://inojosacs.github.io/puerto-ordaz-play/#pzo-159) | 87% | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Royal_01.jpg>) |
| [U.E. Colegio Loefling](https://inojosacs.github.io/puerto-ordaz-play/#pzo-67) | 87% | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/colegio-loefling-celebra-su-38-aniversario/>) |
| [UNEXPO](https://inojosacs.github.io/puerto-ordaz-play/#pzo-63) | 89% | [poz.unexpo.org](<https://poz.unexpo.org/prensa/index.php/es/712-hace-47-anos-se-creo-el-politecnico-de-guayana>) |
