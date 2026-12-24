# Puerto Ordaz visual references

The design starts with the city's road widths, commercial blocks and the channels of the Caroní. The player can compare a landmark from two camera positions because both render the same constructed model. The images below came from the game's JPEG export.

## Illustrated aerial layer

The warm roofs, lit balcony rims, shadows and palms interpret the supplied Alta Vista reference. The six illustrated tree cutouts in [crowns.webp](../game/textures/crowns.webp) were generated with OpenAI image generation and encoded as a single 1050 × 700 WebP atlas. They are decorative. The game keeps the mapped building outlines, roads and rivers when the camera changes.

The [street photo index](references.csv) informed [thirteen façade designs](../game/elevations.js), including the vertical fins of Torre Edelca, alternating white and blue surfaces on Torre Bell, the masts of Torre Caura and Torre Movistar, the arched bays of Ciudad Alta Vista II and the brick and glass of the UCAB library. These are interpretations. Exact entrances, materials, dimensions and current tenants remain uncertain.

## References

The supplied views of Alta Vista informed the placement of the camera across the divided avenues, the plaza and Hotel Plaza Merú. Frame samples from the six videos informed the median planting, intersections, low roofs, trees and relative scale of the roads. No footage, video frames, private photographs or third-party map tiles are distributed with the game.

[Video 1](https://www.youtube.com/watch?v=qJuWLWmZf08) · [Video 2](https://www.youtube.com/watch?v=ADEN50D1l1M) · [Video 3](https://www.youtube.com/watch?v=6SLAZCr_yeg) · [Short 1](https://www.youtube.com/shorts/nJtNJGfZiN4) · [Short 2](https://www.youtube.com/shorts/_MDPp1eOGQA) · [Short 3](https://www.youtube.com/shorts/-tXQ5D8paVg)

| Location | Visual reference | Built into the scene |
| --- | --- | --- |
| Colegio Loyola Gumilla | [Fundación Arquitectura y Ciudad, postal 240](https://fundaayc.com/2020/12/13/algo-mas-sobre-la-postal-no-240/) | [Chapel, bell wall, entrance, classroom screens and covered walks](loyola.md) |
| Plaza Monumental CVG | [Fundación Arquitectura y Ciudad, plaza y monumento](https://fundaayc.com/2022/08/16/2004-plaza-monumento-cvg-puerto-ordaz/) | Stepped plaza and sculptural forms beside the Alta Vista avenue grid |
| CTE Cachamay | [Estadio CTE Cachamay](https://cyberneticoscidec.wordpress.com/2011/11/11/el-estadio-cte-cachamay/) | Oval stands, track, roof panels, floodlights and west concourse |

![Colegio Loyola Gumilla from above](images/loyola.jpg)

## What is modeled

See [the landmark generator](../game/landmark-models.js), [the shared building generator](../game/architecture.js) and [the geographic data notes](../MAP-LICENSE.md). Buildings use mapped footprints. The featured models are interpretations using measured plan positions and approximate dimensions. Seating colors, glass bands, entrance gates and roof equipment are artistic choices. The light and weather are simulated.

The sign layer associates public names with 45 mapped blocks. Shared fallback signs represent categories such as panadería, farmacia and abasto. Shop names, opening status and exact frontage positions are unverified. The parking generator also makes synthetic placements inside mapped parking areas.

![Calle Cuchivero near Plaza del Hierro](images/cuchivero.jpg)

## Photographed surfaces

Wguayana published the following local photographs on Wikimedia Commons under CC0. The game ships resized WebP copies and [samples rectangles](../game/materials.js) into shared texture atlases. The same details repeat on multiple buildings. The names and locations of Lagar’s and Civeta come from the map. The terraces, signs and shop windows are reconstructions.

| WebP | Source | Use |
| --- | --- | --- |
| [towers](../game/textures/towers.webp) | [Ciudad Alta Vista II 44](https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_II_44.jpg) | Recessed glazing and concrete residential bays |
| [brick](../game/textures/brick.webp) | [Orinokia Mall 13](https://commons.wikimedia.org/wiki/File:Orinokia_Mall_13.jpg) | Terracotta wall surfaces |
| [doors](../game/textures/doors.webp) | [Ciudad Alta Vista I 13](https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_I_13.jpg) | Reflections on entrance doors |
| [gallery](../game/textures/gallery.webp) | [Ciudad Alta Vista II 36](https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_II_36.jpg) | Display windows |
| [music](../game/textures/music.webp) | [Ciudad Alta Vista I 36](https://commons.wikimedia.org/wiki/File:Centro_Comercial_Ciudad_Alta_Vista_I_36.jpg) | Retail glazing |

The entrance sculpture draws on [Orinokia Mall 18](https://commons.wikimedia.org/wiki/File:Orinokia_Mall_18.jpg). The generic sky and asphalt are CC0 samples from Poly Haven’s [Kloppenheim 05 Pure Sky](https://polyhaven.com/a/kloppenheim_05_puresky) and [Asphalt 02](https://polyhaven.com/a/asphalt_02). The skyline, foliage, traffic and lighting are assembled in real time.

| Costa América | Orinokia Mall |
| --- | --- |
| ![Lagar’s and Civeta facing the courtyard](images/costa-america.jpg) | ![Mall canopy and entrance sculpture](images/orinokia.jpg) |
| **UCAB Guayana** | **Centro Ítalo Venezolano** |
| ![University entrance](images/ucab.jpg) | ![Club entrance](images/italo.jpg) |


## Generated materials

The following texture sheets were produced in built-in image generation mode and encoded as WebP. The game selects regions of each sheet using texture coordinates. Sign lettering is rendered separately in Canvas. The advisor portraits in [people.webp](../game/people.webp) were created for an earlier build. The original concept map remains in the art directory for reference and is excluded from the offline game.

<details>
<summary>Building façades · generation prompt</summary>

[game/textures/facades.webp](../game/textures/facades.webp)

Create one square seamless game environment texture atlas, a flat, front-on photorealistic Albedo texture sheet for a physically modeled tropical Venezuelan city game. 4 equal square texture swatches laid edge to edge in a precise 2 by 2 grid. No padding, NO divider lines, no border, no gaps, no labels. Every quadrant shows a tightly cropped RECTIFIED orthographic elevation of a different building exterior material spanning exactly three floors and 4 bays wide, tileable in both axes. Top left: cream concrete midcentury Puerto Ordaz apartment block, repeating deep balcony cavities, windows with weathered aluminum frames, muted rust red brick bands, ochre, plants, AC condensers, curtains and slatted shutters. Top right: 1990s Venezuelan office building, turquoise blue continuous mirror glass curtain wall, thin dark aluminum grid, sky reflections and faint reflected distant city in glazing, grey spandrels. Bottom left: faded warm ivory painted stucco modernist tropical apartment flats with louvered windows, white concrete, external AC units and vertical terracotta breeze blocks. Bottom right: modern shopping centre or commercial office with pale sandstone aggregate cladding, alternating horizontal broad bands of warm concrete and wide strips of tinted dark blue reflective glass held by fine vertical framing. Each quadrant extends completely from edge to edge, no roof, ground, sky, signs, lettering, no people, no foreground trees or cars. Shadows in recesses only. Dead straight verticals and horizontals, zero perspective. Sharp detailed photogrammetric realism, convincing believable wear.

</details>

<details>
<summary>Retail frontages · generation prompt</summary>

[game/textures/shops.webp](../game/textures/shops.webp)

Generate a single square game texture atlas: FOUR full-width photorealistic rectangular strips tightly stacked vertically. Each of the four strips MUST occupy exactly one quarter of the image height. Each shows one ground-floor frontage in Alta Vista, Puerto Ordaz, Venezuela. Professional perfectly rectified perpendicular front orthographic image, no perspective. Frame only the elevation from top of fascia to bottom of doors. Fill each strip from side to side with a 14 metre wide glass storefront beneath solid BLANK long colored fascia band across the top 22 percent of the strip for me to add my own signage later. No lettering of any kind. The four ground-floor facades are independent, tileable horizontally without padding, margins, borders or gaps. First strip: city bakery, warm mustard yellow fascia, broad slightly reflective glass showing bakery shelves, delicious bread, a couple of wicker cafe chairs by the window, glazed door. Second strip: real Venezuelan pharmacy with deep teal green blank signboard, white retail shelving, glass swing doors. Third strip: busy bodega supermarket with a strong scarlet red blank sign above, a pair of drinks fridges, some fruit crates and different brightly colored groceries visible through windows, sliding doors. Fourth strip: business lobby and bank with a midnight navy blue blank fascia, dark reflective green-tinted glazing reflecting trees and sunny street, polished stone columns and modern silver double doors. Daylight. Actual realistic materials, dark ambient shadows, no street, no pavement, no foreground vehicles, people or trees, no text anywhere. Perfectly straight edges and equal horizontal strip heights.

</details>

<details>
<summary>Tropical foliage · generation prompt</summary>

[game/textures/canopy.webp](../game/textures/canopy.webp)

A professional game texture atlas containing EXACTLY TWO isolated full tropical trees, side by side, both fully in frame, on transparent alpha. Landscape aspect 2:1, two square halves. Left half contains just one mature Venezuelan broadleaf tropical shade tree, a rain tree with irregular dense, spreading, finely branching feathery green canopy, detailed dark brown branching trunk, green leaves with subtle warm highlights. Right half just one isolated tall royal PALM tree with large graceful drooping curving feathered palm fronds, gently bent gray stem, no coconuts. Photorealistic botanical photographic cutouts viewed at eye height. Each tree has its trunk base at bottom center of ITS OWN half. Each tree fills its square half with narrow safe transparent margins. Trees separated by 5% of canvas width. No overlap. No ground, absolutely no shadows below tree or ground plane. Transparent background with air through the leaves. Balanced natural midmorning light coming from top left, rich natural olive green Caribbean foliage, botanical detail, high resolution. No text or other objects.

</details>

## Carrera Guri

Compare [Carrera Guri 009](https://commons.wikimedia.org/wiki/File:Carrera_Guri_(009).jpg), [011](https://commons.wikimedia.org/wiki/File:Carrera_Guri_(011).jpg) and [012](https://commons.wikimedia.org/wiki/File:Carrera_Guri_(012).jpg) with the [in-game approach](images/carrera-guri.jpg). The covered link, split streetlights, reddish bands, arched openings and the two green destination boards are useful cues from a moving car. An [account of walking between the malls](https://shrewdies.com/blog/belkyscabrera/my-visit-to-the-altavista) also describes the connection. The stores have plain lettering. Shop placements, walkway dimensions and the road furniture are approximate.

[Historical Venezuelan sales](https://bestsellingcarsblog.com/2014/05/venezuela-1997-2013-historical-data-now-available-2/) and the Carrera Guri photographs informed the mix of small hatchbacks, compact saloons and pickups. The models have original proportions and no manufacturer badges. The [tricolor plate design](https://matriculasdelmundo.com/venezuela.html) uses a fictional player number and a Bolívar caption. Nearby traffic uses simplified stripes.
