# Cómo se evaluaron las vistas urbanas

Se compararon vistas del propio juego con fotografías de calle y recortes de Sentinel-2. La [tabla de 40 vistas](Puerto-Ordaz-40.csv) recoge valoraciones visuales. La cobertura de edificios se estudia por separado. El objetivo fue comprobar si una persona reconocería una calle o un sector fuera de la lista turística.

## Muestra

Se fijaron 13 ventanas cenitales y 13 fotografías a nivel de calle antes de renderizar la primera versión. Se buscaron avenidas, calles comerciales, viviendas, corredores industriales, instalaciones deportivas y riberas. Los ángulos de calle no tienen por objeto lugares de la guía. Es inevitable que algunas vistas de sectores abarquen lugares conocidos. No se otorgaron puntos adicionales por su presencia. Los fondos de la ribera incluyen agua y pueden mostrar pequeñas partes de la otra orilla. No se evaluó San Félix como destino.

Tras trabajar sobre esas 26 vistas se reservaron 14 encuadres distintos, uno de cada tipo en cada sector. Esta segunda selección quedó fijada antes de renderizarla. La primera lectura de los 14 sirvió para contrastar los resultados sin ajustar esas vistas. Después se revisaron el corredor de la autopista, los frentes industriales, el color del agua, la cubierta vegetal, los bloques de Unare y el acceso de tierra de Villa Bahía. Por ello las notas finales de los 14 ya incorporan lo aprendido con esas referencias. Se volvió a renderizar la versión anterior del juego para comparar esos 14 puntos con la misma cámara. Comparte sensor, zonas e incluso trayectos fotográficos con la primera. No es una muestra aleatoria de la ciudad. Los 20 planos suman 48 km² brutos y 47,51 km² sin duplicar áreas. El solapamiento entre los dos grupos es de 0,34 km². Los puntos de calle se concentran en vías con fotos disponibles. La cobertura fotográfica es menor en la periferia y en plantas industriales.

| Sector | Planos iniciales | Calles iniciales | Plan adicional | Calle adicional |
| --- | --- | --- | --- | --- |
| Oeste industrial | 301, 302 | 314 | 327 | 334 |
| Suroeste | 303 | 315 | 328 | 335 |
| Unare | 304, 305 | 316–318 | 329 | 336 |
| Sur | 306, 307 | 319, 320, 326 | 330 | 337 |
| Centro | 308, 309 | 321, 322 | 331 | 338 |
| Norte | 310, 311 | 323, 324 | 332 | 339 |
| Este | 312, 313 | 325 | 333 | 340 |

## Proyección y fuentes

Se usaron capturas del juego sin interfaz a 800 × 480 px. El tamaño del lienzo y la relación de aspecto de la cámara se mantuvieron fijos. Para los planos se fijaron acimut e inclinación en cero, campo vertical de 34° y altura de 1962,51157 m. El encuadre plano cubre 2000 × 1200 m. La altura interior de la ventana debe ser al menos 312 px para que no se interpole la inclinación general del mapa. La escala es exacta sobre el suelo plano. Los tejados altos muestran desplazamiento de perspectiva.

Los recortes de referencia miden 200 × 120 px a 10 m por píxel. Contienen datos modificados de Copernicus Sentinel-2 de [2 de octubre de 2025](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_20PNQ_20251002_0_L2A), [17 de octubre de 2025](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_20PNQ_20251017_0_L2A) y [17 de octubre de 2026](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_20PNQ_20261017_0_L2A). Se eligieron las tomas menos veladas entre cuatro fechas ajenas a las 36 escenas usadas para estudiar techos y a la base del juego del 1 de noviembre de 2024. El sensor y la convención de reproyección son compartidos. El agua y la vegetación pueden cambiar entre fechas. No se deducen fachadas ni materiales de una casa concreta con esa resolución.

Se consultaron metadatos de Wikimedia Commons en torno a 16 puntos de la región. Pertenecen a esta comparación 19 fotos de Commons con identificadores diferentes de los dos catálogos previos del proyecto. Las secuencias de Mapillary datan de 2016 y 2017. Se usó el siguiente punto de cada secuencia y el trazado de la vía para inferir orientación, con ajustes de encuadre en el carril. La altura, el ángulo y el campo de visión son aproximados. La vista 315 queda a unos 21 m de su geoetiqueta y no permite fijar el ramal con certeza. La vista 334 usa la calle descrita por [Soy Nueva Prensa Digital](https://soynuevaprensadigital.com/npd/botes-de-agua-y-colapso-vial-cercan-la-sede-de-la-hidrologica-estatal-en-la-ud-321/) y carece de posición precisa. Se conservaron ambas notas bajas con esa advertencia. Los originales de las fotografías no se distribuyen en el juego.

## Notas

Cada comparación de vista tiene cinco criterios de 0 a 20. En plantas se juzgan forma de las manzanas, entorno, elementos distintivos, tonos de las superficies y ubicación relativa. En calles se observan además la sección vial, los frentes, los cierres y los postes. Una ausencia completa vale 0. Alrededor de 5 hay escasos indicios, 10 indica coincidencia parcial, 12 indica que aún hay diferencias grandes en una escena reconocible, 16 equivale al nivel de referencia de Loyola propuesto por el usuario y 20 exigiría coincidencia muy estrecha. Los vehículos, la meteorología y los peatones cambian y no deben coincidir uno por uno. Cada vista pesa lo mismo. Se separan planos, calles y las 14 vistas de contraste. Las cifras no son independientes y no justifican intervalos de confianza.

| Serie | Planos | Calle | Media |
| --- | ---: | ---: | ---: |
| Los 26 iniciales en la versión anterior | 56,38 | 45,69 | 51,04 |
| Los 26 iniciales tras el primer ajuste | 71,69 | 60,23 | 65,96 |
| Los 26 iniciales en la versión actual | 72,00 | 62,62 | 67,31 |
| Los 14 adicionales en la versión anterior | 50,71 | 48,86 | 49,79 |
| Los 14 adicionales en su primera lectura | 66,71 | 52,29 | 59,50 |
| Los 14 adicionales después de los ajustes | 68,29 | 58,71 | 63,50 |
| Los 40 en la versión anterior | 54,40 | 46,80 | 50,60 |
| Los 40 tras el primer ajuste | 69,95 | 57,45 | 63,70 |
| Los 40 en la versión actual | 70,70 | 61,25 | 65,975 |

En 36 encuadres subió la valoración, en tres se mantuvo y en uno bajó un punto. En el 331 se aclaró demasiado la franja de bosque. Las medias de los 20 planos y de las 20 calles superan por separado los 60 puntos. Siete vistas individuales quedan por debajo de ese umbral. Entre ellas están el acceso aproximado de Villa Bahía y el muro industrial de Matanzas. La media de calle en el grupo adicional de siete vistas tampoco llega a 60. La media de todo el conjunto es orientativa y no supone que cada lugar de Puerto Ordaz esté representado con esa calidad.

| Sector | Vistas | Anterior | Actual |
| --- | ---: | ---: | ---: |
| Oeste industrial | 5 | 39,20 | 60,20 |
| Suroeste | 4 | 36,25 | 70,00 |
| Unare | 7 | 47,86 | 66,29 |
| Sur | 7 | 43,29 | 68,00 |
| Centro | 6 | 68,17 | 70,00 |
| Norte | 6 | 56,50 | 62,50 |
| Este | 5 | 59,40 | 64,60 |

## Comprobación de huellas

Se hizo un diagnóstico complementario del área ocupada por las huellas en las siete ventanas iniciales del oeste, sur y Unare. Se comparó una rasterización de polígonos del juego a 2 m por píxel con la banda 3 de [Open Buildings 2.5D Temporal de Google Research](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1) de junio de 2023, con umbral de presencia de 0,50. De unas 248 ha de techos detectadas, las huellas de la base y el relleno central coincidían con 32,4 ha. El relleno nuevo elevó el solapamiento a 112,5 ha. Esto solo orientó dónde faltaban casas. El sensor estima presencia, no comprueba el estado de cada inmueble. El juego usa esa fuente en el centro para ajustar alturas. Ningún resultado de este cruce se incorporó a las notas visuales.
