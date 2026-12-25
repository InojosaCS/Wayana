# Campuses and residential towers

A destination should look familiar before the player reads the label. The street renderer and the map share building rings, entrance positions and the foreground details that identify each site. The [review cameras](../tools/education-views.json) record 20 views in metres. These are additional regression views. They do not change the historical 100-landmark score.

## Evidence and limits

| Stop | What anchors the reconstruction | What remains approximate |
| --- | --- | --- |
| UCAB [west gate](https://inojosacs.github.io/puerto-ordaz-play/#ucab-entrada) and [south gate](https://inojosacs.github.io/puerto-ordaz-play/#ucab-sur) | [OSM boundary](https://www.openstreetmap.org/way/756054751), access roads and a [campus retrospective](https://elucabista.com/2018/10/05/ucab-guayana-20-anos-suenos-cumplidos/) | Widths of the lanes, guard booth, canopy, sign and exact operation of the gates |
| [UCAB teaching blocks](https://inojosacs.github.io/puerto-ordaz-play/#ucab-modulos) | [Library view toward the low wings](https://commons.wikimedia.org/wiki/File:Biblioteca_de_la_UCAB_Guayana_40.jpg), [academic buildings from the field](https://commons.wikimedia.org/wiki/File:Biblioteca_de_la_UCAB_Guayana_65.jpg), mapped footprint orientations | Stair cores, individual openings, glazing and storey heights |
| [UCAB amphitheatre](https://inojosacs.github.io/puerto-ordaz-play/#ucab-patio) | [View from the seating](https://www.elimpulso.com/2020/11/06/ucab-guayana-dona-mas-de-200-libros-a-la-udo-para-recuperar-su-biblioteca-central/) | Flaring concrete wall, seating and lettering modelled from an older view. A later overhead photo shows shade fabric over the stage |
| [UCAB pádel](https://inojosacs.github.io/puerto-ordaz-play/#ucab-padel) | [One mapped court](https://www.openstreetmap.org/way/729965864) has no sport tag. [Padelmesh](https://padelmesh.com/es/ve/ciudad-guayana/clubs/padel-ucab-guayana) and [TrustPadel](https://trustpadel.com/padel-courts/unipadel-ucab-guayana/) describe two courts | [Another directory](https://www.padelinn.com/es/venezuela/ciudad-guayana/club-deportivo-unipadel/) lists four. The game puts a second court parallel to the first. The three mapped football pitches are separate |
| [Los Próceres](https://inojosacs.github.io/puerto-ordaz-play/#los-proceres) | [School photograph](https://colegiolosproceres.org/sitepad-data/uploads/2021/07/1624981841835-1.jpg), [school grounds](https://www.openstreetmap.org/way/681001873), Microsoft detections | Split the broad detection into teaching wings around a walkable courtyard. Individual roof edges and parking stripes are inferred |
| [Iberoamericano](https://inojosacs.github.io/puerto-ordaz-play/#iberoamericano) | [School history](https://datacreativos.com/project/diseno-editorial-anuario-escolar-colegio-iberoamericano/), [street intersection](https://banesco-prod-2020.s3.amazonaws.com/wp-content/uploads/listado-de-comercios-afiliados-american-express.pdf#page=352), [two-storey school footprint](https://www.openstreetmap.org/way/1460798189) | [Walk inside](https://inojosacs.github.io/puerto-ordaz-play/#ibero-patio). The [book fair](https://correodelcaroni.com/sociedad/cultura/historias-sin-fronteras-la-magia-en-iii-feria-del-libro-iberoamericano-2026/) and [IAMUN gallery](https://www.colegiokalilgibran.com/blog/estudiantes-del-kalil-gibran-participan-en-iamun-2025) show green posts, pale gallery walls, barred doors, planted benches, stairs and a stage. The courtyard dimensions, circulation, exterior gate and signage are artistic estimates. No verified street elevation or floor plan. |
| Gonzalo Méndez [I](https://inojosacs.github.io/puerto-ordaz-play/#gonzalo-mendez-i) and [II](https://inojosacs.github.io/puerto-ordaz-play/#gonzalo-mendez) | [School gallery](https://site-6333750-8114-5716.mystrikingly.com/), [first parcel](https://www.openstreetmap.org/way/887909913), [second parcel](https://www.openstreetmap.org/way/881731443) | II uses the ochre entry, curved gym roofs and pool. Placement of the sports facilities and the design of I are inferred |
| [Loefling Plaza](https://inojosacs.github.io/puerto-ordaz-play/#torres-loefling) | Two 48 m outlines, [street elevation](https://commons.wikimedia.org/wiki/File:Residencias_Loefling_Plaza_11.jpg) and [balcony detail](https://commons.wikimedia.org/wiki/File:Residencias_Loefling_Plaza_14.jpg) | Floor spacing, penthouse setbacks, entrance canopies and railings |

The game ships original geometry and materials. The reference photographs stay outside the portable build. The [street catalogue](streets.csv) includes Commons file IDs and licences.

## Reproduction

These counts describe the v0.20.0 survey. The [v0.21.1 study](neighbourhoods.md) uses the smaller Puerto Ordaz perimeter and additional residential footprints.

Use the [matching source extracts](../MAP-LICENSE.md), Node 18+, Python 3.10+, NumPy, Shapely 2 and GDAL 3.7+. From the repository root, run the following after regenerating the base map.

```sh
python3 tools/education.py ../data.ndjson
python3 tools/height_grid.py --city
python3 tools/city_heights.py ../data.ndjson
npm run check
python3 tools/loyola-review.py --education /path/to/previous.html
```

- The offline spatial join checked 46,206 active imported building records. A footprint of at least 38 m² needs 80% overlap with an education polygon. The general layer matched 629 buildings on 162 sites before exceptions. Dedicated facades take priority. The final classroom renderer handles 648 buildings including four new Los Próceres wings. An education tag establishes use only.
- Height corrections use a 2 m sample grid over the available 2023 Open Buildings tiles. Of 43,874 candidate records, 22,432 intersected OSM height or floor evidence and were protected. 5,195 of the remainder met the support and dispersion thresholds. 2,875 changed by at least 1.5 m after rounding to half metres. The other heights remain untouched. There is no extrapolation into missing northern coverage. Model error and misregistration can still affect a particular building.
- All imported indices stay stable. A delta-coded string stores the 2,875 corrections in 6,036 characters. Regenerate both data layers after changing the footprint order. Classroom transoms, fins and structural bays use the existing solid geometry pass. Distant map tiles omit mullions and balcony rails. The landmark sign sheet remains 1024 × 2048.
- Use **Compare views** on both review pages for matching poses. Use **Measure drive** with `#ucab` appended to each local review URL to run the same 114 m approach. The normal game does not include the review controls.

## Campus driving comparison

Three 400-frame passes per build at 1280 × 720 in the test Mac's in-app browser. Each run includes 60 warm-up frames outside the measurement window. The table reports the median of the three runs for each metric. The 120 Hz refresh limit masks spare capacity.

| Metric | 0.19.0 | 0.20.0 |
| --- | ---: | ---: |
| FPS | 120 | 120 |
| Frame time, p95 | 9.6 ms | 9.4 ms |
| Frame time, p99 | 10.2 ms | 10.1 ms |
| Frames over 16.67 ms | 0 | 0 |
| Draw calls, median | 42 | 49 |
| Triangles, median | 15,853 | 23,611 |
| Portable HTML | 12,455,789 B | 12,501,923 B |

Geometry cost rose at the campus. No slowdown was visible on this route and hardware. Mobile GPUs and lower-power computers remain unmeasured.

### Iberoamericano sports grounds

Use `#ibero-futbol`, `#ibero-canchas` and `#ibero-recogida` for street review.
The [football pitch](https://www.openstreetmap.org/way/524114255)
and [two](https://www.openstreetmap.org/way/1460810417)
[courts](https://www.openstreetmap.org/way/1460810418) use rounded dimensions
in the school frame. The [football report](https://asofutbolivar.blogspot.com/2013/06/iberoamericano-se-corono-en-la-sub-12.html)
informed the goals and lighting. [Local tournament coverage](https://soynuevaprensadigital.com/npd/prosigue-este-12-y-13-de-abril-el-baloncesto-menor-del-iberoamericano/)
names courts A and B. Their order, finishes, shelters and pickup circulation
between the parking aisle and the [school drive](https://www.openstreetmap.org/way/1455234570)
are interpretations. The atlas test samples both driving and walking connections
at intervals of at most 25 cm and checks the car arrival separately.
