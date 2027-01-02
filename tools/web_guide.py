"""A static, bilingual guide. Routes point directly at playable camera and mission IDs."""

from pathlib import Path
from html import escape

ROUTES = [
    (
        "Alta Vista",
        "Empieza en la plaza, localiza la torre y termina frente al centro comercial.",
        "Start in the plaza, find the tower and finish at the mall entrance.",
        [
            ("pzo-13", "Plaza del Hierro"),
            ("pzo-83", "Torre Colón"),
            ("pzo-37", "Orinokia"),
        ],
    ),
    (
        "Villa Latina · Los Olivos",
        "Entra desde la calle Portugal por la garita de Mirandela. Gira en Mafra y sigue por Viseo hasta los juegos y el huerto. Regresa por Leiria hasta la calle ciega. Las calles internas son privadas en la vida real.",
        "In the game, enter from Calle Portugal through the Mirandela gate. Turn onto Mafra and follow Viseo past the playground and garden. Continue on Leiria to the painted wall at the dead end. In real life, access to these streets is private.",
        [
            ("villa-latina", "Villa Latina"),
            ("villa-mirandela", "Carrera Mirandela"),
            ("villa-mafra", "Calle Mafra"),
            ("villa-viseo", "Calle Viseo"),
            ("plaza-villa-latina", "Plaza Villa Latina"),
            ("huerto-villa-latina", "Huerto de Villa Latina"),
            ("ofrenda", "Ofrenda a los Niños"),
            ("villa-leiria", "Carrera Leiria"),
            ("mural-leiria", "Mural Calle Ciega"),
        ],
    ),
    (
        "La Rubiera, Río Aro y El Guamo",
        "Busca los muros blancos con divisiones azules en La Rubiera. Sigue por la calle 16 de Río Aro para comparar los arcos de los porches con las casas de El Guamo.",
        "Look for white walls with blue dividers in La Rubiera. Visit Calle 16 in Río Aro and compare the porch arches with the homes of El Guamo.",
        [("la-rubiera","La Rubiera"),("rio-aro-16","Río Aro · Calle 16"),("el-guamo-03","El Guamo · Avenida 03")],
    ),
    (
        "Villa Antillana, La Arboleda y Villa Africana",
        "Fíjate en los marcos de piedra de las entradas. Cambia a la vista aérea para seguir las calles cortas de las urbanizaciones de Puerto Ordaz.",
        "Find the stone-framed entrances. Switch to the aerial view to follow the short residential streets of Puerto Ordaz.",
        [("villa-antillana","Las Antillas"),("la-arboleda","La Arboleda"),("arq-argelia","Calle Argelia"),("alto-aponwao","Alto Aponwao"),("orinoco-mariguitar","Marigüitar")],
    ),
    (
        "Las Américas y La Urbana",
        "Desde la torre Camcaroní, sigue las bandas de vidrio hasta la esquina. Compara los balcones de San Antonio y los locales de la planta baja en La Urbana.",
        "Start at Camcaroní and follow the glass bands around the corner. Compare the balconies of San Antonio and the ground-floor shops on La Urbana.",
        [("camcaroni","Camcaroní"),("san-antonio","San Antonio"),("eliana-marina","Eliana Marina"),("don-andres","Don Andrés"),("bancaribe-urbana","Bancaribe"),("la-meseta","La Meseta"),("dimeca","Dimeca"),("residencias-cachamay","Residencias Cachamay"),("la-mansion","La Mansión")],
    ),
    (
        "Parque Caroní y el río",
        "Mira las torres de Parque Caroní desde la avenida, acércate a los comercios y busca las dos obras de arte en Puerto Ordaz.",
        "Take in the Parque Caroní towers from the avenue, walk to the storefronts and find two works of public art in Puerto Ordaz.",
        [("parque-caroni-ii","Parque Caroní II"),("parque-caroni-iii","Parque Caroní III"),("cc-parque-caroni-iii","C.C. Parque Caroní III"),("vista-al-rio","Vista al Río"),("cisne-negro","Cisne Negro · UCAB"),("piedra-fundacional","Piedra Fundacional")],
    ),
    (
        "Centro y Castillito",
        "Lee los letreros de la Carrera Upata y sigue las santamarías de la avenida Principal.",
        "Read the shop signs on Carrera Upata and follow the rows of steel shutters along Avenida Principal.",
        [
            ("centro-puerto-ordaz", "Carrera Upata"),
            ("upata-guasipati", "Upata con Guasipati"),
            ("saba", "C.C. Saba"),
            ("piarde", "Edificio Piarde"),
            ("el-trebol", "El Trébol"),
            ("anto", "C.C. Anto"),
            ("gaina", "Edificios Gaina"),
            ("marfil", "Edificio Marfil"),
            ("riviera", "Edificio Riviera"),
            ("zabaleta", "Av. Monseñor Zabaleta"),
            ("negro-felipe", "Negro Felipe"),
            ("castillito", "Castillito"),
        ],
    ),
    (
        "Guarapiche y avenida 02",
        "En la avenida Guarapiche, busca la galería de Río Plaza y los bloques de Unare. En la esquina de la panadería, dobla por la avenida 2 Paragua. Sigue hasta el tramo de la avenida 02 que lleva a Guanipa.",
        "Find Río Plaza and the Unare apartments on Avenida Guarapiche. Turn by the bakery onto Avenida 2 Paragua and continue along Avenida 02 toward Guanipa.",
        [
            ("rio-plaza", "C.C. Río Plaza"),
            ("bloques-guarapiche", "Bloques 33 y 34"),
            ("suprema", "Panadería Suprema"),
            ("biblos", "Biblos Center"),
            ("unare-24", "Bloque 24"),
            ("unare-19", "Bloque 19"),
            ("tv-zamora", "TV Zamora"),
        ],
    ),
    (
        "Paseo Caroní y avenida Atlántico",
        "En la avenida Norte-Sur 4, compara la entrada amarilla del centro comercial con la torre de ventanas oscuras cerca del Paseo Caroní. Continúa hacia el sur por las avenidas Yuruaní y Atlántico.",
        "On Avenida Norte-Sur 4, compare the yellow mall entrance with the dark windows of the tower near Paseo Caroní. Head south toward Avenida Yuruaní and Avenida Atlántico.",
        [
            ("guayana-mall", "Guayana Mall"),
            ("loma-linda", "Torre Loma Linda"),
            ("ceciamb", "CECIAMB"),
            ("da-giovanna", "Da Giovanna"),
        ],
    ),
    (
        "Unare y Curagua",
        "Busca el terminal aéreo frente a Calle Neverí. Desde allí puedes comparar los hoteles, el mercado y las casas de Curagua.",
        "Look across Calle Neverí toward the airport. Compare the hotel entrances, market and houses of Curagua.",
        [
            ("pzo-89", "Aeropuerto PZO"),
            ("suata", "C.C. Suata"),
            ("mara-inn", "Mara Inn"),
            ("doral-inn", "Doral Inn"),
            ("toyo-gil", "Toyo Gil"),
            ("yocoima", "Yocoima"),
            ("pzo-55", "Mercado de Unare"),
            ("calle-unare", "Avenida 04"),
            ("curagua", "Curagua"),
            ("guarapiche", "Guarapiche"),
            ("ventuari", "Ventuari"),
            ("gran-sabana", "Gran Sabana"),
        ],
    ),
    (
        "Campo B y Villa Colombia",
        "Gira la cámara en Calle Montevideo para ver las dos aceras. En la Gran Feria busca el toldo verde y amarillo.",
        "Turn around on Calle Montevideo to compare both sides. Look for the green and yellow awning at Gran Feria.",
        [
            ("villa-granada", "Villa Granada"),
            ("campo-a", "Campo A"),
            ("montevideo", "Calle Montevideo"),
            ("campo-b", "Carrera Colombia"),
            ("roraima-inn", "Roraima Inn"),
            ("gran-feria", "Gran Feria"),
            ("banco-caroni", "Banco Caroní"),
            ("kings", "Residencias King's"),
            ("chilemex", "Chilemex"),
        ],
    ),
    (
        "Los Saltos y Los Olivos",
        "Pasa de la fachada del hotel al patio del colegio y recorre el campus de la Católica antes de visitar El Ítalo.",
        "Go from the hotel to the school courtyard, then explore the university campus before visiting El Ítalo.",
        [
            ("hotel-286", "Hotel 286"),
            ("loyola-patio", "Loyola Gumilla"),
            ("pzo-62", "UCAB Guayana"),
            ("los-olivos", "Los Olivos"),
            ("italo-piscinas", "El Ítalo"),
            ("portugues", "Club Portugués"),
            ("cnp-guayana", "CNP Guayana"),
        ],
    ),
    (
        "Villa Asia y el sur",
        "Compara los balcones de Kamarata con las casas de la Carrera Pekín. Sigue hacia las torres de la Calle Mediterráneo.",
        "Compare the balconies at Kamarata with the houses on Carrera Pekín. Continue toward the towers on Calle Mediterráneo.",
        [
            ("churuata", "La Churuata"),
            ("villa-asia", "Carrera Pekín"),
            ("kamarata", "Kamarata"),
            ("atlantico", "Residencias Atlántico"),
            ("villa-africana", "Villa Africana"),
        ],
    ),
    (
        "Cachamay y el Caroní",
        "Busca las dos torres amarillas del estadio. Cambia a la vista aérea para seguir la ribera hasta el salto.",
        "Spot the stadium’s two yellow towers. Switch to the aerial map and follow the river to the falls.",
        [
            ("pzo-28", "CTE Cachamay"),
            ("casa-bote", "Casa Bote"),
            ("macagua-iii", "Macagua III"),
            ("pzo-2", "Parque Cachamay"),
            ("pzo-0", "La Llovizna"),
            ("pzo-4", "Ecomuseo del Caroní"),
        ],
    ),
]
MODES = [
    (
        "planta",
        "¡Prende la final!",
        "Power up the final",
        "Recoge la planta en Ciudad Traki y llévala a Orinokia. Pulsa T dentro de la franja verde para ganar una estrella.",
        "Collect the generator at Ciudad Traki and deliver it to Orinokia. Press T inside the green band to earn a star.",
    ),
    (
        "cita",
        "Tres carreritas y una cita",
        "Three fares and a date",
        "Recoge a Mari en Torre Movistar y sigue las flechas hasta Orinokia. Tras tres carreras, lleva a Clara de Los Saltos a Costa América.",
        "Pick up Mari at Torre Movistar and follow the arrows to Orinokia. After three fares, take Clara from Los Saltos to Costa América.",
    ),
    (
        "bachillerato",
        "¡Por fin bachiller!",
        "Graduation day",
        "Maneja desde Orinokia hasta el Loyola. Acierta siete de diez preguntas para llevarte el diploma.",
        "Drive from Orinokia to Loyola. Answer seven of ten questions in Spanish to earn a diploma.",
    ),
    (
        "pique",
        "Pique en la avenida Loefling",
        "Race on Avenida Loefling",
        "Corre 1,96 km, recoge las flechas celestes y mantén presionada la barra espaciadora para usar el nitro.",
        "Race for 1.96 km, collect the cyan arrows and hold the space bar to use nitro.",
    ),
    (
        "alcaldia",
        "Alcaldía de Puerto Ordaz",
        "Run Puerto Ordaz",
        "Reparte el presupuesto. Mantén cinco estrellas y un apoyo del 70 % o más durante tres cierres sin deuda ni déficit.",
        "Set the budget. Keep five stars and at least 70% approval for three monthly closes without debt or a deficit.",
    ),
]


def guide(lang, head, base):
    es = lang == "es"

    def tr(spanish, english):
        return spanish if es else english

    play = base + ("" if es else "en/")
    swap = base + ("en/guide/" if es else "guia/")

    def jump(key, label):
        return f'<a href="{play}#{key}">{escape(label)}</a>'

    routes = []
    for i, (name, short, english, stops) in enumerate(ROUTES, 1):
        title = (
            name
            if es
            else name.replace(" y el sur", " and the south").replace(" y ", " and ")
        )
        links = "".join(jump(key, value) for key, value in stops)
        photo = ""
        if stops[0][0] in {"villa-latina", "rio-plaza", "centro-puerto-ordaz"}:
            key, alt = {
                "villa-latina": (
                    "villa-latina",
                    tr(
                        "Entrada a Villa Latina por la carrera Mirandela en Wayana",
                        "The Villa Latina entrance on Carrera Mirandela in Wayana",
                    ),
                ),
                "rio-plaza": (
                    "suprema",
                    tr(
                        "Esquina de la Panadería Suprema en la avenida Guarapiche del juego",
                        "Panadería Suprema at the Guarapiche junction in the game",
                    ),
                ),
                "centro-puerto-ordaz": (
                    "upata-guasipati",
                    tr(
                        "Centro Comercial Saba y Edificio Piarde en la carrera Upata de Wayana",
                        "C.C. Saba and Edificio Piarde on Carrera Upata in Wayana",
                    ),
                ),
            }[stops[0][0]]
            photo = f'<a href="{play}#{key}"><img loading="lazy" width="640" height="370" src="{base}images/{key}.webp" alt="{alt}"></a>'
        routes.append(
            f'<li><span>{i:02}</span><div><h3>{title}</h3>{photo}<p>{tr(short, english)}</p><div class="stops">{links}</div></div></li>'
        )
    modes = "".join(
        f"<article><h3>{jump(key, tr(a, b))} ↗</h3><p>{tr(c, d)}</p></article>"
        for key, a, b, c, d in MODES
    )
    css = Path(__file__).with_name("web").joinpath("guide.css").read_text()
    return f"""<!doctype html>
<html lang="{lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{head}
<style>{css}</style></head>
<body>
<header><div class="wrap"><a class="word" href="{play}">Wayana</a>
<nav><a href="#rutas">{tr("Recorridos", "Routes")}</a><a href="#misiones">{tr("Misiones", "Missions")}</a>
<a href="{swap}" lang="{tr("en", "es")}">{tr("English", "Español")}</a></nav></div></header>
<main>
<section class="hero"><div class="wrap"><div>
<span class="label">Ciudad Guayana · Venezuela</span>
<h1>{tr("Puerto Ordaz<br>a tu ritmo", "Explore Puerto Ordaz")}</h1>
<p>{tr("En Wayana puedes pasear por tu barrio, correr un pique o decidir el presupuesto de la ciudad. Juega gratis en 3D desde el navegador, sin instalar nada.", "In Wayana you can walk your neighborhood, race on Avenida Loefling or set the city budget. Play this free 3D game in your browser, with no installation.")}</p>
<a class="play" href="{play}">{tr("Jugar Wayana", "Play Wayana")} <span>▶</span></a>
</div>
<figure><img width="960" height="540" src="{base}images/chilemex.webp" alt="{tr("La redoma de Chilemex entre las avenidas y las casas de Puerto Ordaz en Wayana", "The Chilemex roundabout, avenues and homes of Puerto Ordaz in Wayana")}" fetchpriority="high">
<figcaption>{jump("chilemex", tr("Ver Chilemex en el mapa ↗", "Open Chilemex on the map ↗"))}</figcaption></figure>
</div></section>
<div class="wrap content">
<section id="rutas"><span class="label">{tr("Mapa de Puerto Ordaz", "Puerto Ordaz map")}</span>
<h2>{len(ROUTES)} {tr("recorridos por la ciudad", "city tours")}</h2>
<p>{tr("Elige una parada para abrir el mapa en ese punto. Toca <b>A pie</b> para mirar de frente o <b>En carro</b> para salir desde una calle cercana. También puedes buscar un lugar con la lupa.", "Choose a stop to open it on the map. Select <b>On foot</b> to face the landmark or <b>Drive</b> to start on a nearby street. Use the magnifying glass to find another place.")}</p>
<ol>{"".join(routes)}</ol>
<p class="note">{tr("La zona jugable cubre el lado de Puerto Ordaz del río Caroní. San Félix aparece al fondo. Las fachadas y algunas alturas son aproximadas.", "The playable area covers the Puerto Ordaz side of the Caroní. San Félix is visible in the background. Façades and some heights are approximate.")}</p>
</section>
<aside>
<section id="misiones">
<img width="600" height="340" src="{base}images/carrera-guri.webp" alt="{tr("Un carro en Carrera Guri, Alta Vista", "A car on Carrera Guri in Alta Vista")}">
<h2>{tr("Cómo jugar", "How to play")}</h2>
{modes}
<p>{tr("En <b>Alcaldía → Elecciones</b>, lleva cada servicio al 50 % y supera a tus rivales. Revisa el progreso en <b>Resultados</b> y vota cuando quieras.", "In <b>City Hall → Elections</b>, bring each service to 50% and beat both rivals. Review your progress in <b>Results</b> and vote when you’re ready.")}</p>
<p>{tr("Llena el <b>Álbum</b> con 24 barajitas de la ciudad. Acércate a un lugar y su foto queda pegada. Puedes compartir una o el álbum completo.", "Fill the <b>Album</b> with 24 stickers of the city. Get close to a place to collect its picture. Share one or the whole album.")}</p>
</section>
<section class="keys">
<h2>{tr("Controles", "Controls")}</h2>
<p>{tr("En el celular, arrastra para mirar y usa las flechas en pantalla. Para cambiar de idioma, abre el menú del mapa y elige ES o EN.", "On mobile, drag to look around and use the on-screen arrows. Open the map menu to switch between ES and EN.")}</p>
<dl><dt>W A S D</dt><dd>{tr("Caminar o manejar", "Walk or steer")}</dd>
<dt>E</dt><dd>{tr("Subir o bajar del carro", "Get in or out")}</dd>
<dt>M</dt><dd>{tr("Mapa y calle", "Map and street")}</dd>
<dt>V</dt><dd>{tr("Cambiar la cámara", "Switch camera")}</dd>
<dt>C</dt><dd>{tr("Tocar corneta", "Honk the horn")}</dd>
<dt>J</dt><dd>{tr("Activar o silenciar la radio", "Toggle radio")}</dd>
<dt>H</dt><dd>{tr("Ayuda en la calle", "Street help")}</dd></dl>
</section>
</aside>
</div>
<section class="wrap scenes">
<figure><img loading="lazy" width="600" height="360" src="{base}images/campo-b.webp" alt="{tr("Vivienda de ladrillo y concreto en Campo B", "A brick and concrete house in Campo B")}"><figcaption>{jump("campo-b", "Campo B ↗")}</figcaption></figure>
<figure><img loading="lazy" width="600" height="360" src="{base}images/cachamay.webp" alt="{tr("Vista aérea del estadio CTE Cachamay en el juego", "Aerial view of CTE Cachamay stadium in the game")}"><figcaption>{jump("pzo-28", "CTE Cachamay ↗")}</figcaption></figure>
</section>
<section class="wrap more"><h2>{tr("Antes de salir", "Before you set out")}</h2>
<p>{tr("Usa un navegador con WebGL. El mapa y las misiones se ejecutan en tu dispositivo. La música y las voces se descargan al sonar. La radio empieza apagada para ahorrar datos. Actívala en el menú del mapa o con la tecla J.", "Use a WebGL browser. The map and missions run on your device. Music and voices load when played. The radio starts muted to save data. Enable it in the map menu or press J.")}</p>
<a class="play" href="{play}">{tr("Jugar online gratis", "Play free online")} <span>▶</span></a></section>
</main>
<footer><div class="wrap"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
<a href="https://github.com/InojosaCS/wayana/blob/main/MAP-LICENSE.md">{tr("Datos del mapa", "Map data")}</a>
<a href="{base}licenses.txt">{tr("Licencias", "Licenses")}</a>
<a href="https://github.com/InojosaCS/wayana">GitHub</a>
<a href="{base}sitemap.xml">Sitemap</a>
<small>Contains modified Copernicus Sentinel data 2024 · Google Open Buildings v1 &amp; v3 · Sentinel-2 2017–26</small></div></footer>
</body></html>"""
