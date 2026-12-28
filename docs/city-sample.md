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

Se mantuvieron los mismos 40 encuadres y criterios en las versiones 0.14.1 a 0.19.0. Las dos series ya se habían visto al ajustar el modelo. La columna `anterior_pct` del CSV corresponde a la versión 0.18.0 y `actual_pct` a la 0.19.0. Las notas urbanas se mantuvieron estables. La vista 334 remite al artículo original.

| Serie | Planos | Calle | Media |
| --- | ---: | ---: | ---: |
| 26 iniciales · 0.13 | 72,000 | 62,615 | 67,308 |
| 26 iniciales · 0.14.1 a 0.19.0 | 82,462 | 79,154 | 80,808 |
| 14 adicionales · 0.13 | 68,286 | 58,714 | 63,500 |
| 14 adicionales · 0.14.1 a 0.19.0 | 79,714 | 78,714 | 79,214 |
| 40 en conjunto · 0.13 | 70,700 | 61,250 | 65,975 |
| 40 en conjunto · 0.14.1 a 0.19.0 | 81,500 | 79,000 | 80,250 |

En 28 de los 40 encuadres se alcanzaron al menos 80 puntos. Las calles aún presentan diferencias de relieve, sombras, retiros y fachadas vecinas. Las notas evalúan lo visible en el encuadre. Los resultados iniciales se conservan en [el informe de la 0.13](https://github.com/InojosaCS/Wayana-source/blob/v0.13.0/docs/city-sample.md).

| Sector | Vistas | 0.13 | 0.14.1 a 0.19.0 |
| --- | ---: | ---: | ---: |
| Oeste industrial | 5 | 60,20 | 78,20 |
| Suroeste | 4 | 70,00 | 80,00 |
| Unare | 7 | 66,29 | 79,86 |
| Sur | 7 | 68,00 | 81,71 |
| Centro | 6 | 70,00 | 82,00 |
| Norte | 6 | 62,50 | 78,33 |
| Este | 5 | 64,60 | 81,20 |

## Límite jugable en la versión 0.19

Se mantuvieron las 40 cámaras para que un cambio de límite no altere la serie. Once centros de cámara quedan fuera del área de juego actual (301, 302, 303, 306, 314, 315, 327, 328, 330, 334 y 335). Los otros 29 encuadres promedian 80,48 puntos. Son 13 aéreos con una media de 81,08 y 16 de calle con 80,00. El contorno sombreado del mapa pertenece a la interfaz y queda fuera de las capturas.

## Comprobación de huellas

En la versión 0.13 se hizo un diagnóstico complementario del área ocupada por las huellas en las siete ventanas iniciales del oeste, sur y Unare. Se comparó una rasterización de polígonos del juego a 2 m por píxel con la banda 3 de [Open Buildings 2.5D Temporal de Google Research](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1) de junio de 2023, con umbral de presencia de 0,50. De unas 248 ha de techos detectadas, las huellas de la base y el relleno central coincidían con 32,4 ha. El relleno nuevo elevó el solapamiento a 112,5 ha. Esto solo orientó dónde faltaban casas. El sensor estima presencia, no comprueba el estado de cada inmueble. El juego usa esa fuente en el centro para ajustar alturas. Ningún resultado de este cruce se incorporó a las notas visuales.
