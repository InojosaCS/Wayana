# Casas y bloques de Puerto Ordaz

Entra en [la avenida 04 de Unare](https://inojosacs.github.io/puerto-ordaz-play/#calle-unare) o en [la avenida principal de Curagua](https://inojosacs.github.io/puerto-ordaz-play/#curagua) y selecciona **A pie**. En Unare se ven galerías con barandas, franjas de ventilación y portones de dos hojas. En Curagua aparecen porches con columnas y aleros de teja.

Las huellas de las construcciones y las calles proceden de las [capas cartográficas del juego](../MAP-LICENSE.md). Las referencias fotográficas y las descripciones de inmuebles orientan el diseño de cada sector. No identifican la casa que ocupa cada parcela. Las posiciones de las puertas, el número de ventanas y los acabados sin registro son aproximaciones. El juego dibuja los detalles con los materiales existentes. No descarga fotos ni consulta portales inmobiliarios al jugar.

## Bloques de apartamentos

El [modelo residencial](../game/housing.js) distingue 162 huellas de apartamentos en conjuntos identificados en OpenStreetMap. Se revisaron los polígonos que cubren al menos el 85 % de cada huella, el uso registrado y los datos de altura. Los índices corresponden al orden de las capas de esta versión.

| Conjunto | Huellas | Cambios de altura | Referencia y criterio |
| --- | ---: | ---: | --- |
| Río Aro, Guarapiche y Caroní Plaza | 56 | 30 | [Frente](https://commons.wikimedia.org/wiki/File:Bloques_de_R%C3%ADo_Aro_05.jpg) y [lateral](https://commons.wikimedia.org/wiki/File:Bloques_de_R%C3%ADo_Aro_13.jpg). Paños claros, ventanas salientes y ventilación vertical. Se estimaron cuatro niveles en bloques de forma repetida. |
| Ventuari | 23 | 18 | [Galería](https://commons.wikimedia.org/wiki/File:Bloques_de_Ventuari_01.jpg) y [otra fachada](https://commons.wikimedia.org/wiki/File:Bloques_de_Ventuari_17.jpg). Cuatro niveles, alas rojas y pasillo ocre con baranda blanca. |
| Curagua I y II | 44 | 37 | [Diario Primicia](https://primicia.com.ve/guayana/ciudad/aseo-urbano-recorre-por-donde-pasa-la-reina-en-curagua/) describe 22 bloques de tres pisos en el sector 2. El modelo aplica esa referencia también a los 22 bloques similares del sector 1. La galería se inspira en Ventuari. |
| Gran Sabana | 19 | 16 | [Vista lateral](https://commons.wikimedia.org/wiki/File:Complejo_Residencial_Gran_Sabana_01.jpg) y [frente](https://commons.wikimedia.org/wiki/File:Complejo_Residencial_Gran_Sabana_07.jpg). Tres niveles, paredes claras y cuerpo central de color terracota. |
| Caura y Villa Brasil | 18 | 12 | Se estimaron cuatro y tres niveles, respectivamente, por comparación con las [alturas de las huellas vecinas](../tools/city_heights.py). La galería es una interpretación de los bloques de la zona. |
| Tumeremo | 2 | 0 | [Vista general](https://commons.wikimedia.org/wiki/File:Residencias_Tumeremo_01.jpg) y [detalle](https://commons.wikimedia.org/wiki/File:Residencias_Tumeremo_04.jpg). Muros altos de concreto y franjas de ventanas. |

El [importador original](../tools/export.py) asignaba entre 6 y 27 m según el orden de lectura cuando faltaban alturas. En 113 casos se sustituyeron esos valores por estimaciones de 3 m por nivel. Se conservaron las alturas registradas, las correcciones previas de [Open Buildings](../game/height-data.js) y las huellas de colisión. El conteo de pisos sigue siendo aproximado, especialmente cuando la fuente distingue entre planta baja y pisos superiores.

## Casas y referencias de calle

| Sector | Detalles que orientaron el diseño |
| --- | --- |
| [Villa Granada](https://venezuela.bienesonline.com/ficha-casa-venta-puerto-ordaz-bolivar_CAV122295.php) y [segunda vista](https://omnimls.com/listing/168211_house-for-sale-urbanization-villa-granada) | Estuco amarillo o crema, galerías con baranda metálica, aleros de teja y accesos pavimentados. |
| [Guayana Country Club](https://proyectoguayanacountryclub.blogspot.com/) y [Villa Latina](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-en-villa-latina-puerto-ordaz/) | Cubiertas amarillas y muros bajos en el primero. Porche blanco con tejas en la segunda. El centro de cada huella se compara con los polígonos [900411405](https://www.openstreetmap.org/way/900411405) y [922165690](https://www.openstreetmap.org/way/922165690). |
| [Unare II](https://apartamento.mercadolibre.com.ve/MLV-930016644-apartamento-con-local-en-venta-unare-ii-puerto-ordaz-jt-_JM), [vivienda en vereda](https://ve.anuto.app/ad/en-venta-casa-en-unare-ii-ZvIxj6SRgaJ4jop3jqRE) y [Sur Aeropuerto](https://ledezmaasesores.com/Inmuebles/casa/Urbanizaci%C3%B3n-Sur-Aeropuerto-LAC-PZOU01) | Las calles de uso mixto, los techos ligeros y las terrazas orientaron los diseños. Los portones, los calados y la extensión a Unare I y III son interpretaciones. |
| [Campo A](https://ledezmaasesores.com/public/Inmuebles/casa/Campo-A-Ferrominera-LAPZO-CCAF01), [Villa Brasil](https://www.buscocasita.com/casa-con-3-anexos-urb-villa-brasil_176083.html) y [Villa Africana](https://www.rivinotinto.com/detalle.php?id=23857) | Rejas sobre muros de bloques en Campo A y estacionamientos techados de mayor ancho en las dos villas. |
| [Ventuari](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-urbanizacion-ventuari-mr-440/), [Río Aro](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-sector-rio-aro/) y [Río Negro](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV156003.php) | Hierro blanco sobre muro bajo, tejas y pavimento terracota. El portón ancho de [Río Caura](https://bienesonline.ai/en/venezuela/puerto-ordaz/propiedad/87187-vendo-local-en-urbanizacion-rio-caura-puerto-ordaz) usa un local como referencia indirecta. |
| [Villa Náutica](https://venezuela.bienesonline.com/ficha-casa-venta-ciudad-guayana-bolivar_CAV155477.php), [Curagua](https://venezuela.inmobiliaria.com/casa-en-ciudad-guayana-3-dormitorios-344m2-4-banos-F2575615) y [Caujaro](https://www.inmueblesconlupa.com/inmuebles/casa/venta/bolivar/casa-en-venta-urbanizacion-caujaro-puerto-ordaz-MLV-1006508814) | Celosía cerámica en Villa Náutica y porches junto al garaje en Curagua y Caujaro. |

El resto de las casas se clasifica por el punto de barrio más cercano cuando falta un conjunto identificado. La influencia de un barrio puede cruzar una calle limítrofe. Los colores medidos tienen prioridad.

## Comprobación

Con la ampliación del mapa, los criterios locales se aplican a **6.752 frentes de casas**. El conteo incluye las huellas cuyo estilo contiene `local` y que tienen una entrada asignada en `residentialEdges`.

En una comparación aislada sobre la base de la versión 0.34, 6.412 frentes de casas admitieron los nuevos criterios de barrio. El conteo mide la cobertura del diseño. Las viviendas individuales siguen sin verificarse. Se recorrieron las 29.709 huellas residenciales con ambas cámaras, comprobando la estabilidad del estilo y las entradas. La suma de triángulos emitidos por los lotes residenciales pasó de 1.565.229 a 1.588.879 en calle y de 691.169 a 687.977 en vista aérea. La comparación excluye vegetación y suma todas las zonas, incluso las que no se ven en un mismo cuadro. El cambio en el archivo de viviendas añadió 3.509 bytes al comprimirlo por separado con gzip.

Para revisar las dos cámaras, ejecuta `node tests/flight.cjs` y, tras compilar, `node tools/measure-buildings.cjs --city`. Las vistas 944, 945 y 959 de la [serie de cámaras](../tools/facade-views.json) permiten revisar Ventuari, Curagua y Unare desde posiciones repetibles.
