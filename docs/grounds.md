# Six landmark sites

Type a name into search, then select **A pie** to compare a street view with the aerial view. Use **Piscinas del Ítalo** to reach the pool deck. The same metre grid feeds both cameras. Only the local horizontal coordinates have a consistent real-world scale. Aerial height emphasis, architectural details, terrain and entrance placement limit comparisons with a physical survey.

## Evidence

The research pass searched 4,331 unique filenames in the cached Commons upload catalogue. Of those titles, 76 matched the UCAB library and 40 matched Orinokia Mall. The [earlier manifests](research.md) include many of the same files. A separate Commons geosearch within 550 m of each landmark returned 32 records for Loyola, 23 for UCAB, 48 for Orinokia, one for the club, 29 for Costa América and one for Cachamay. Nearby photos can overlap and may face away from a landmark. Additional title matches exposed the stadium exterior. Only selected frames were visually inspected. These totals do not represent thousands of independent street views at each location.

| Search | Mapped geometry | Reference and interpretation |
| --- | --- | --- |
| Colegio Loyola Gumilla | [Way 756056827](https://www.openstreetmap.org/way/756056827), running track, two pitches | [Architectural history](https://fundaayc.com/2020/12/13/algo-mas-sobre-la-postal-no-240/) and [approach road](https://commons.wikimedia.org/?curid=203503437). Chapel fins, covered paths, entrance and rail profile are modeled. |
| UCAB Guayana | [Way 756054751](https://www.openstreetmap.org/way/756054751), four pitches, twelve stairways, four handrails and one fence | [Library](https://commons.wikimedia.org/?curid=179150934) and [glass panels](https://commons.wikimedia.org/?curid=179151049). Brick, recessed glazing and concrete frames are reconstructed. |
| Orinokia Mall | [Relation 20009350](https://www.openstreetmap.org/relation/20009350), surrounding access roads and stairs | [Street](https://commons.wikimedia.org/?curid=203501949) and [parking lights](https://commons.wikimedia.org/?curid=179164587). Lamp crowns, a taxi shelter and yellow curbs are interpreted. |
| Centro Ítalo Venezolano | [Way 469671124](https://www.openstreetmap.org/way/469671124), six pools and eighteen sports areas | [Poolside view](https://commons.wikimedia.org/?curid=59123263). The race lanes follow the long pool. Slide curvature, bleachers and tower placement are approximate. |
| C.C. Costa América | [Way 881956676](https://www.openstreetmap.org/way/881956676), access roads and tenant locations | [Avenida Las Américas](https://commons.wikimedia.org/?curid=203524710) and [nearby bend](https://commons.wikimedia.org/?curid=203524518). These are historic streetscape references. They do not establish the current tenancy or the layout of the café terraces. |
| CTE Cachamay | [Way 158105610](https://www.openstreetmap.org/way/158105610), five fields including the stadium pitch and helipad | [Aerial](https://commons.wikimedia.org/wiki/File:Cte_cachamay_aereo.jpg) and [west facade](https://commons.wikimedia.org/wiki/File:Cte_cachamay_frente.jpg). Yellow stair drums, white vaults, balconies and columns follow the reference silhouettes. |

## What the game infers

[The importer](../tools/grounds.py) uses parcel outlines as guides for fence runs, then subtracts road and footpath clearance. The club waterfront and duplicate university boundary are excluded. The runs have collision geometry. A parcel line does not establish a physical fence or gate at that location. Aerial LOD suppresses the railing meshes at low zoom. Road patches, cracks and chipped curb paint are deterministic visual details. They do not report current street conditions.

The player car and nearby traffic use [Venezuelan-style plates](https://es.wikipedia.org/wiki/Matr%C3%ADculas_automovil%C3%ADsticas_de_Venezuela) with fictional serials. The 64 traffic variants repeat across the city. No plate transcription or owner data is used.

The linked photographs remain at their source sites. The new exterior models use original geometry. Current, licensed, overlapping street-level views with camera poses, measured elevations and field checks would be necessary to validate each facade, opening and road condition.
