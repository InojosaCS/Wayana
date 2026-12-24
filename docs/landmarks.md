# Puerto Ordaz from 50 viewpoints

Open a place from the table. **A pie** puts you at a pedestrian viewpoint. **En carro** uses a reachable street, which may be some distance from the entrance. **Mover aquí** keeps the map open. The links select a destination without moving the player or starting a term.

| [Orinokia Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-37) | [Centro Ítalo Venezolano](https://inojosacs.github.io/puerto-ordaz-play/#pzo-29) |
| --- | --- |
| ![Bowed canopy over the entrance and taxi lane](images/orinokia-front.jpg) | ![Deep overhangs and brick screens above the entrance court](images/italo-front.jpg) |
| [UCAB Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-62) | [Manuel Carlos Piar Airport](https://inojosacs.github.io/puerto-ordaz-play/#pzo-89) |
| ![Projecting library windows](images/ucab-library.jpg) | ![Yellow terminal and sheltered drop-off](images/piar-terminal.jpg) |

## Selection and limits

The [city overview](https://es.wikipedia.org/wiki/Puerto_Ordaz), [travel recommendations](https://www.reddit.com/r/vzla/comments/1pbitxn) and [a local discussion](https://www.reddit.com/r/venezuela/comments/1k9mniw) informed the short list. Access to exterior photographs and a mappable position also influenced the selection. The 50 include everyday destinations and skyline buildings visible on a drive through Alta Vista. The order is a suggested route through the review images. There is no popularity score. [Colegio Loyola Gumilla](loyola.md) has a separate four-view study.

The goal for each stop is a recognizable first view. Examples include the radial seating and exposed steel around Cachamay, the curved blue bay of the UCAB library and the rounded window bands at Clínica Puerto Ordaz. The airport uses the passenger terminal for the arrival. The falls and the entrance to Parque La Llovizna have distinct destinations.

The reference pages below document individual views. They span different dates. The cathedral, for example, appears during construction. Camera poses, floor heights, hidden elevations, storefront contents and vegetation are estimates. A match from one direction says little about the rest of the site. These are exterior reconstructions, with no surveyed dimensions or claim of current conditions. No reference photos from this study are bundled in the game.

## How to reproduce the comparisons

1. From the project root, run `python3 tools/loyola-review.py --city /path/to/previous-release.html`. Omit the previous file to capture just the current checkout. The original four school views remain available without `--city`.
2. Open the loopback URLs printed by the script. Select **Compare views** on each page. The server accepts JPEGs only at the local capture endpoints and writes to a new temporary directory. The filenames contain the same numeric key as the game links. Stop the server with Ctrl+C.
3. Compare each pair with its source. The two game builds use identical camera parameters from [the camera table](../tools/city-views.json). The reference positions were inferred visually. The reviewer hides the HUD and player and warms nearby tiles. It uses 48 street projections and the aerial renderer at CVG and CTE Cachamay. The game uses a wider third-person camera by default.

[The landmark registry](../game/city-views.js) maps destinations to walking positions, sightlines and optional façade geometry. [Elevation profiles](../game/facades.js) write straight into the existing building buffers. [Freestanding elements](../game/buildings.js) and [outdoor spaces](../game/public-spaces.js) share geometry across the street and map views. Lettering shares one atlas. Small details disappear at low zoom and whole sites drop out beyond street fog. An entrance index keeps new vegetation and parked vehicles from covering the walking views.

## Driving comparison

Reload before each **Measure drive** run. The fixture follows the same 114 m segment of Alta Vista in both releases. It warms 60 frames and measures 400 frame intervals at 1280 × 720 with pixel ratio 1. Each table entry is the median of three fresh loads per version in the desktop test browser on one Mac. Triangle and draw counts come from the renderer. Frame intervals include display scheduling.

| Build | FPS | Frame interval p95 | Draw calls median / p95 | Triangles median / p95 | HTML bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.11.0 | 120.0 | 8.4 ms | 69 / 83 | 69,916 / 76,522 | 11,344,866 |
| 0.12.0 | 120.0 | 8.4 ms | 71 / 86 | 72,470 / 78,726 | 11,411,017 |

Both builds hit the display ceiling. Earlier passes reached 10.1 ms p95 on the same route. The short drive measures steady motion through Alta Vista. It cannot predict cold loading, performance at the waterfalls or lower-end phone frame rates.

`npm run check` verifies the 50 destination links, unobstructed arrivals, camera directions, vehicle placements and geometry alongside the campaign and release tests. Automated checks cannot tell if a neighbouring wall hides a recognizable feature. Inspecting the paired views caught this at Torre El Alférez and Edificio Altamira.

## Places and references

| In game | Review camera | Photograph |
| --- | --- | --- |
| [CTE Cachamay](https://inojosacs.github.io/puerto-ordaz-play/#pzo-28) | Aerial | [alejandroudit.blogspot.com](<https://alejandroudit.blogspot.com/2012/06/cte-cachamay.html>) |
| [Orinokia Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-37) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Orinokia_Mall_12.jpg>) |
| [Centro Ítalo Venezolano](https://inojosacs.github.io/puerto-ordaz-play/#pzo-29) | Street | [sosbrutalism.org](<https://www.sosbrutalism.org/cms/19088773>) |
| [UCAB Guayana · Biblioteca](https://inojosacs.github.io/puerto-ordaz-play/#pzo-62) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Biblioteca_de_la_UCAB_Guayana_20.jpg>) |
| [C.C. Costa América · Lagar’s](https://inojosacs.github.io/puerto-ordaz-play/#pzo-40) | Street | [cg.com.ve](<https://cg.com.ve/inauguracion-de-lagars-restobar/>) |
| [Hotel Plaza Merú](https://inojosacs.github.io/puerto-ordaz-play/#pzo-75) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_Plaza_Mer%C3%BA_06.jpg>) |
| [Plaza del Hierro](https://inojosacs.github.io/puerto-ordaz-play/#pzo-13) | Street | [travelfeed.com](<https://travelfeed.com/%40wilfredocav/plaza-del-hierro-restored>) |
| [Plaza Monumental CVG](https://inojosacs.github.io/puerto-ordaz-play/#pzo-14) | Aerial | [fundaayc.com](<https://fundaayc.com/2022/08/16/2004-plaza-monumento-cvg-puerto-ordaz/>) |
| [C.C. Ciudad Alta Vista I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-38) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_I_01.jpg>) |
| [C.C. Ciudad Alta Vista II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-39) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_II_01.jpg>) |
| [Salto La Llovizna](https://inojosacs.github.io/puerto-ordaz-play/#pzo-0) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Parque_La_Llovizna_(2014-01)_066.jpg>) |
| [Parque Cachamay](https://inojosacs.github.io/puerto-ordaz-play/#pzo-2) | Street | [fotopaises.com](<https://www.fotopaises.com/foto/ciudad-guayana-venezuela-94414>) |
| [Ecomuseo del Caroní](https://inojosacs.github.io/puerto-ordaz-play/#pzo-4) | Street | [megaconstrucciones.net](<https://megaconstrucciones.net/?construccion=ciudad-guayana>) |
| [Parque Loefling](https://inojosacs.github.io/puerto-ordaz-play/#pzo-3) | Street | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/del-parque-loefling-solo-quedan-jaulas-llenas-de-monte/>) |
| [Centro Cívico](https://inojosacs.github.io/puerto-ordaz-play/#pzo-15) | Street | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/centro-de-puerto-ordaz-entre-el-olvido-y-proyectos-de-reactivacion-sin-respuesta/>) |
| [Redoma La Piña · Bauxilum](https://inojosacs.github.io/puerto-ordaz-play/#pzo-26) | Street | [soypuertoordaz.wixsite.com](<https://soypuertoordaz.wixsite.com/website/post/en-puerto-ordaz-siempre-cambiamos-los-nombres-de-las-direcciones>) |
| [Ciudad Traki Alta Vista](https://inojosacs.github.io/puerto-ordaz-play/#pzo-41) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Ciudad_Traki_Alta_Vista_01.jpg>) |
| [C.C. Plaza Atlántico Mall](https://inojosacs.github.io/puerto-ordaz-play/#pzo-42) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Plaza_Atl%C3%A1ntico_01.jpg>) |
| [C.C. La Churuata](https://inojosacs.github.io/puerto-ordaz-play/#pzo-43) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_La_Churuata_27.jpg>) |
| [C.C. Mamy](https://inojosacs.github.io/puerto-ordaz-play/#pzo-44) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Mamy_02.jpg>) |
| [C.C. Naraya](https://inojosacs.github.io/puerto-ordaz-play/#pzo-45) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Naraya_05.jpg>) |
| [C.C. Babilonia](https://inojosacs.github.io/puerto-ordaz-play/#pzo-46) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Babilonia_Mall_Center_03.jpg>) |
| [C.C. Caroní](https://inojosacs.github.io/puerto-ordaz-play/#pzo-47) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Caron%C3%AD_05.jpg>) |
| [C.C. Torre Loreto](https://inojosacs.github.io/puerto-ordaz-play/#pzo-49) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Centro_Comercial_Torre_Loreto_05.jpg>) |
| [Central Santo Tomé III](https://inojosacs.github.io/puerto-ordaz-play/#pzo-54) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Central_Santo_Tom%C3%A9_III_(01).jpg>) |
| [Mercado de Unare](https://inojosacs.github.io/puerto-ordaz-play/#pzo-55) | Street | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/mercado-de-unare-arranco-2025-con-pocos-puestos-activos-ante-la-baja-de-poder-adquisitivo/>) |
| [UNEXPO · Puerto Ordaz](https://inojosacs.github.io/puerto-ordaz-play/#pzo-63) | Street | [poz.unexpo.org](<https://poz.unexpo.org/prensa/index.php/es/565-otro-robo-en-la-unexpo>) |
| [Parroquia Catedral San Juan Pablo II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-70) | Street | [correodelcaroni.com](<https://correodelcaroni.com/region/ciudad-guayana/roban-en-la-construccion-de-la-catedral-de-ciudad-guayana/>) |
| [Hotel Venetur Orinoco](https://inojosacs.github.io/puerto-ordaz-play/#pzo-76) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_InterContinental_Guayana_(012).jpg>) |
| [Hotel Rasil](https://inojosacs.github.io/puerto-ordaz-play/#pzo-77) | Street | [tripadvisor.jp](<https://www.tripadvisor.jp/Hotel_Review-g316073-d585106-Reviews-Hotel_Rasil_Puerto_Ordaz-Ciudad_Guayana_Guayana_Region.html>) |
| [Hotel Embajador](https://inojosacs.github.io/puerto-ordaz-play/#pzo-78) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Hotel_Embajador_03.jpg>) |
| [Torre Caura](https://inojosacs.github.io/puerto-ordaz-play/#pzo-79) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Caura_01.jpg>) |
| [Torre Edelca](https://inojosacs.github.io/puerto-ordaz-play/#pzo-80) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Edelca_01.jpg>) |
| [Torre Bell](https://inojosacs.github.io/puerto-ordaz-play/#pzo-82) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Bell_06.jpg>) |
| [Torre El Alférez](https://inojosacs.github.io/puerto-ordaz-play/#pzo-85) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_El_Alf%C3%A9rez_05.jpg>) |
| [Torre Empresarial Atlantis](https://inojosacs.github.io/puerto-ordaz-play/#pzo-87) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Empresarial_Atlantis_03.jpg>) |
| [Aeropuerto Manuel Carlos Piar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-89) | Street | [reallatino-tours.com](<https://www.reallatino-tours.com/venezuela-reisen/reiseziele/ciudad-guayana-94/>) |
| [Terminal de Pasajeros](https://inojosacs.github.io/puerto-ordaz-play/#pzo-90) | Street | [primicia.com.ve](<https://primicia.com.ve/guayana/ciudad/denuncian-condiciones-deplorables-en-terminal-de-puerto-ordaz/>) |
| [Hospital Uyapar](https://inojosacs.github.io/puerto-ordaz-play/#pzo-93) | Street | [aporrea.org](<https://www.aporrea.org/regionales/n329976.html>) |
| [Clínica Puerto Ordaz](https://inojosacs.github.io/puerto-ordaz-play/#pzo-95) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Cl%C3%ADnica_Puerto_Ordaz_01.jpg>) |
| [Torre Maxys](https://inojosacs.github.io/puerto-ordaz-play/#pzo-100) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Maxis.jpg>) |
| [Torre Nekuima](https://inojosacs.github.io/puerto-ordaz-play/#pzo-101) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Nekuima.jpg>) |
| [Torre Guayana](https://inojosacs.github.io/puerto-ordaz-play/#pzo-102) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Guayana_01.jpg>) |
| [Torre Belear](https://inojosacs.github.io/puerto-ordaz-play/#pzo-104) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_Belear_06.jpg>) |
| [Torre CEM](https://inojosacs.github.io/puerto-ordaz-play/#pzo-105) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Torre_CEM.jpg>) |
| [Edificio Provincial](https://inojosacs.github.io/puerto-ordaz-play/#pzo-106) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_del_Provincial_02.jpg>) |
| [Edificio Altamira](https://inojosacs.github.io/puerto-ordaz-play/#pzo-107) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Altamira_02.jpg>) |
| [Edificio Tamanaco I](https://inojosacs.github.io/puerto-ordaz-play/#pzo-108) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Tamanaco_I_01.jpg>) |
| [Edificio Urimán II](https://inojosacs.github.io/puerto-ordaz-play/#pzo-109) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Urim%C3%A1n_II_01.jpg>) |
| [Edificio Araguaney](https://inojosacs.github.io/puerto-ordaz-play/#pzo-110) | Street | [commons.wikimedia.org](<https://commons.wikimedia.org/wiki/File:Edificio_Araguaney_02.jpg>) |
