# Casas de Villa Latina en Los Olivos

El juego sitúa Villa Latina dentro de la [urbanización delimitada en OpenStreetMap](https://www.openstreetmap.org/way/922165690), al norte de la avenida Loefling. Las viviendas del circuito tienen acabados claros, porches de teja terracota, portones de metal y accesos peatonales independientes. La [plaza de la calle Viseo](https://www.openstreetmap.org/way/694296557) tiene un edificio de servicio con calados, sin entrada residencial.

## Calles y fachadas

El modelo de [viviendas](../game/housing.js) aplica este acabado a 164 huellas bajas. La cifra incluye anexos y techos compartidos. Para orientar las entradas se evalúa la longitud de cada lado, su ángulo respecto de las [calles internas](../game/villa-roads.js), la distancia a la calzada y los obstáculos entre el edificio y la calle. Las avenidas exteriores quedan fuera de esta selección. Los planos de techo y las alturas se cargan desde [la capa de Villa Latina](../game/villa-latina.js).

| Calle interna | Huellas con frente seleccionado |
| --- | ---: |
| [Carrera Leiria](https://www.openstreetmap.org/way/135124126) | 49 |
| [Carrera Mirandela](https://www.openstreetmap.org/way/135124120) y [tramo de acceso](https://www.openstreetmap.org/way/1231041214) | 29 |
| [Calle Viseo](https://www.openstreetmap.org/way/135124098) | 12 |
| [Calle Mafra](https://www.openstreetmap.org/way/135124121) | 7 |

En las otras 67 huellas se conserva el tratamiento de paredes y techos. La puerta puede quedar oculta en una construcción contigua o detrás de otra parcela. Ninguna posición de puerta representa un domicilio verificado.

## Referencias

La segunda revisión abarcó cuatro galerías de Villa Latina. Las [imágenes del porche](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-en-villa-latina-puerto-ordaz/) y la [vista lateral](https://anggelljhonn.blogspot.com/2014/09/bienes-raices-rascacielos-vende-casa-en_26.html) orientaron el diseño de las sillas de hierro, las rejas y los equipos de aire acondicionado. La [galería MR-431](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-en-villa-latina-puerto-ordaz-mr-431/) solo mostraba interiores y no se usó para reconstruir la fachada.

- La [galería de Inmueble Oferta](https://inmuebleoferta.com.ve/inmueble/casa-en-venta-en-villa-latina-puerto-ordaz/) muestra un porche con paredes blancas, teja y plantas en macetas. La [publicación en Inmobiliaria](https://venezuela.inmobiliaria.com/casa-en-ciudad-guayana-3-dormitorios-333m2-3-banos-F2602416) describe una distribución coincidente. Se consideraron una sola referencia.
- La [ficha de Atlantis en Inmuebles con Lupa, MLV-982836264](https://www.inmueblesconlupa.com/inmuebles/casa/venta/bolivar/atlantis-brsca-ofrece-en-venta-casa-en-villa-latina-MLV-982836264) describe tres puestos, dos de ellos cubiertos, y un portón eléctrico. El diseño adapta el ancho del portón y la cubierta a cada frente.
- Una [publicación de Bienes Raíces Rascacielos](https://anggelljhonn.blogspot.com/2014/09/bienes-raices-rascacielos-vende-casa-en_26.html) describe el control de acceso al conjunto y un estacionamiento de cuatro puestos.

Los colores de las rejas, las lámparas, las barandas, los detalles de madera y la distribución de aberturas son interpretaciones. El juego genera estas piezas con geometría y materiales compartidos. No necesita descargar fotografías de los anuncios.
