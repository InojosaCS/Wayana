# Shops, hotels and workshops beyond Alta Vista

Select a link and choose **A pie** to face the entrance. The new views use the same search destinations, mapped walls and road network as the driving missions. The photos informed the models. The game never requests the reference pages or downloads their images.

## Places to visit

| Stop | What the reference supports | What the game estimates |
| --- | --- | --- |
| [Gran Feria de Villa Colombia](https://inojosacs.github.io/wayana/#gran-feria) | [Diario Primicia](https://primicia.com.ve/especiales/sociales/gran-feria-de-alta-vista-centro-de-compras-favorito-de-puerto-ordaz/) describes the original produce shop. [Its footprint](https://mapcarta.com/es/W887466424) faces Avenida Venezuela. | Green and yellow awnings and fruit displays mark Mari’s pickup. Both short façades are interpretations. |
| [Hotel 286 in Los Saltos](https://inojosacs.github.io/wayana/#hotel-286) | [Venezuela Tuya](https://www.venezuelatuya.com/hoteles/mostrarhotel.htm?1784%2CDos_Ocho_Seis_HOTEL_286) and [a second night view](https://awarenity.com/2025/05/14/badih-antar-ghayar-presenta-una-alternativa-hotelera-unica-en-venezuela/) show a white entrance, vertical screens and brick-coloured wings. | Screen spacing, door width, height and the street-facing canopy. |
| [Hotel Mara Inn](https://inojosacs.github.io/wayana/#mara-inn) | [Expo Metal, page 22](https://www.atonet.org.tr/medya/tr/2025/03/expo_metal_2025.pdf#page=22) shows brick and arched glazing. | The arcade rhythm and entry position in the recessed court on Calle Neverí. |
| [Hotel Doral Inn](https://inojosacs.github.io/wayana/#doral-inn) | The [Calle Neverí property listing](https://inmueble.mercadolibre.com.ve/MLV-1007172554-hotel-en-venta-con-todos-sus-permisos-y-obligaciones-al-dia-ubicado-en-la-calle-neveri-frente-al-aeropuerto-de-puerto-ordaz-_JM) describes a ground floor and two upper floors. | The previous 24 m warehouse becomes a three-storey hotel. The 10.5 m height, ochre paint, window grid and lobby are estimates. |
| [Roraima Inn Express](https://inojosacs.github.io/wayana/#roraima-inn) | [Exterior views](https://www.tripadvisor.co.uk/Hotel_Review-g316073-d2054345-Reviews-Hotel_Roraima_Inn-Ciudad_Guayana_Guayana_Region.html) show a glass shaft, pale walls, balconies and a projecting canopy. | The shaft position and balcony spacing on the Monseñor Zabaleta side. |
| [Toyo Gil](https://inojosacs.github.io/wayana/#toyo-gil) and [Automotriz Yocoima](https://inojosacs.github.io/wayana/#yocoima) | [Toyo Gil](https://es.scribd.com/presentation/126278806/Presentacion-Toyogil-2) shows the local showroom. [Yocoima](https://mapcarta.com/es/W527313564) faces Paseo Caroní. [Chevrolet dealership photographs](https://www.grupoassaoriente.com/nuestrasempresas) give a regional comparison. | Five mapped dealerships, including Roraima Motors, Souki and Super Autos Puerto Ordaz, use inferred display windows, service walls and plain text signs. |
| Farmatodo along the Atlántico and Venezuela corridors | [Producto, page 61](https://www.telefonica.com.ve/wp-content/uploads/sites/3/2024/07/PM_El-Olimpo-de-las-Marcas_ranking-legendario-2024.pdf#page=61) shows the chain’s white walls, blue pitched trim and glass front. | Three standalone shops share these details. The photo does not establish each branch’s current appearance. |

## Centro and Castillito

The [photos of central Puerto Ordaz in Correo del Caroní](https://correodelcaroni.com/region/ciudad-guayana/centro-de-puerto-ordaz-entre-el-olvido-y-proyectos-de-reactivacion-sin-respuesta/) and a [Castillito property listing](https://rivinotinto.com/margaritacaribe/detalle.php?id=23605) inform a separate set of street details. Visit [Centro](https://inojosacs.github.io/wayana/#centro-puerto-ordaz) and [Castillito](https://inojosacs.github.io/wayana/#castillito) to compare the frontages. The [façade renderer](../game/facades.js) uses shutters, faded walls, awnings and upper railings on selected shopfronts. The finishes are estimates. Closed shutters do not indicate whether a real business is operating.

## Industrial streets

The [Calle Neverí exterior](https://www.century21.com.ve/propiedad/979895_galpon-en-venta-o-alquiler-calle-neveri-unare-puerto-ordaz), [Puerto Ordaz aerial listings](https://listado.mercadolibre.com.ve/inmuebles/galpones/venta/bolivar/pto-ordaz/) and [Matanzas warehouse](https://venezuela.bienesonline.com/ficha-galpon-venta-ciudad-guayana-bolivar_GAV166588.php) show different combinations of shutters, metal roofing, vents and long industrial walls.

The [renderer](../game/architecture.js) checks the direction and distance to the road and rejects candidates obstructed at the approach sample. It uses the best qualifying edge for loading doors and simpler panels on the other sides. If no candidate qualifies, the previous treatment remains. Low rectangular sheds can receive one or two shallow ridges aligned with their long axis. Other roofs keep their flat geometry. The ridge shape and door layout are inferred from the building’s proportions.

The playable-area check found 149 industrial roofs with ridges and 317 buildings with a selected loading side. Some buildings received both changes, for a total of 350 distinct industrial footprints. The 13 named commercial exteriors above are separate. These counts measure how often the game applies each treatment.

Both cameras use the same projected roof plans. Small details such as door handles, individual arched windows and sign lettering appear only at street level. The geometry uses existing tile batches, materials and the shared text atlas. Run `node tests/flight.cjs` to exercise every footprint at both detail levels and check the pedestrian approaches.
