# Los Saltos and the avenue approaches

The residential model follows the nearest district label and each building’s existing street-facing edge. The houses are artistic interpretations. The game does not assign a listing to any individual address.

* A [Los Saltos villa](https://venezuela.miinmueble.online/propiedad/pdf?id=RFU2Czl04nlT0BJNJmkpww%3D%3D&p=8762) informed the clay tile overhangs, cream trim, gated driveways, columns and flowering gardens.
* [Parque Los Saltos](https://inmuebleoferta.com.ve/inmueble/espectacular-casa-en-residencias-parque-los-saltos/) informed the flat roofs, bright metal gates and planted frontages of the contemporary houses.
* The photos in [Conoce las avenidas de Guayana](https://soypuertoordaz.wixsite.com/website/post/conoce-las-avenidas-de-guayana) informed the yellow curb treatment and planted dividers. The underlying carriageways and the Savoye location come from the [city map data](../MAP-LICENSE.md). The exact storefront, awning and ice cream display on Calle 15 are imagined for the mission.

## What to look for

| Location | Street scene |
| --- | --- |
| Los Saltos, Calle 04 | Slatted gates, divided glazing, terracotta overhangs, palms, balconies and planted gardens on the approach to Clara’s pickup. |
| Calle 15, near Savoye | A berry and cream striped canopy and an oversized cone above the dessert counter. |
| Avenida Guayana | Yellow median curbs, lane arrows, wheel wear and a mix of palms and broadleaf trees. |
| Avenida Las Américas | Tree cover and low planting between the carriageways. |
| Avenida Atlántico and Avenida Guarapiche | Drier planting and shorter ground cover. |

[The scenery module](../game/saltos.js) uses the existing solid, foliage, sign and road surface batches. It measures gaps between opposing carriageways, skips junctions and caches the measurements across both cameras. The scenery follows the existing street network. On Calle B the game sets back one mapped facade to the curb so that the model and its collision boundary both clear the lane.
