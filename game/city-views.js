// Map and street cameras share the same landmarks. The numeric key is a
// stable share URL, independent of translations and search ranking.
// key, block (when the site owns a facade), eye x/z, aim x/z, walking pitch.
const extraDestinations = new Map([
  [113, ['Sala de Arte Sidor', -102, 302, 'building']],
  [114, ['Rosa Bela Hotel & Convention Center', -5090, 2138, 'building']],
  [140, ['C.C. Doña Delia', 1926, -2075, 'building']],
  [142, ['C.C. Gran Sabana', -6042, 2891, 'building']],
  [143, ['Edificio Aloha', 1507, -2261, 'building']],
  [144, ['Edificio Amaral', 1145, -1848, 'building']],
  [145, ['Edificio Banvenez', 1675, -2052, 'building']],
  [146, ['Edificio Budapest', 1566, -1642, 'building']],
  [147, ['Edificio Coronado Plaza', 1411, -2482, 'building']],
  [149, ['Edificio General de Seguros', 1285, -1356, 'building']],
  [151, ['Edificio Paris', 1532, -1274, 'building']],
  [153, ['Edificio Yocoima', 1686, -2473, 'building']],
  [156, ['Residencias Parque Caroní I', 1294, 1611, 'building']],
  [159, ['Torre Royal', 1687, -2384, 'building']],

  [111, ['Plaza de la Navidad', 502, -494, 'park']],
])
const streetViews = [
  [0, 0, 5694, -1564, 5646, -1544, 0.077], // Parque La Llovizna
  [2, 0, 3597, -1441, 3627, -1429, 0.051], // Parque Cachamay
  [3, 0, 3014, 176, 2998, 186, 0.031], // Parque Loefling
  [4, 24068, 6619.37, -1069.57, 6609.23, -1040.15, 0.095], // Ecomuseo del Caroní
  [13, 0, -58, 31, -54, 47, 0.045], // Plaza del Hierro
  [14, 0, -824, 391, -844, 338, 0.02], // Plaza Monumental CVG
  [15, 24964, 945.92, -2251.81, 974.44, -2258.61, 0.068], // Centro Cívico
  [26, 0, -5017, 1885, -5078, 1868, 0.078], // Redoma La Piña (Bauxilum)
  [28, 0, 3513, -1839, 3714, -1843, 0.05], // CTE Cachamay
  [29, 0, 2294, 1605, 2268.8, 1573.8, 0.221], // Centro Ítalo Venezolano
  [37, 0, -1331, 481, -1346, 437, 0.114], // Orinokia Mall
  [38, 25407, -369, 81, -331, 106, 0.113], // C.C. Ciudad Alta Vista I
  [39, 25408, -581, 355, -648, 318, 0.11], // C.C. Ciudad Alta Vista II
  [40, 0, 800, -953, 799, -963, 0.282], // C.C. Costa América
  [41, 25429, -825, -12, -793, 9, 0.216], // Ciudad Traki Alta Vista
  [42, 320, -4607, 3654, -4614, 3674, 0.13], // C.C. Plaza Atlántico Mall
  [43, 24230, 727, 1082, 743, 1087, 0.136], // C.C. La Churuata
  [44, 31, -41, -118, -17, -128, 0.179], // C.C. Mamy
  [45, 25614, 202, 302, 169, 282, 0.153], // C.C. Naraya
  [46, 25624, 91, 266, 70, 252, 0.318], // C.C. Babilonia
  [47, 24212, 1138, -2191, 1162, -2222, 0.233], // C.C. Caroní
  [49, 25519, 1303, -1298, 1274, -1306, 0.269], // C.C. Torre Loreto
  [54, 24180, 1249, 793, 1271, 815, 0.061], // Central Santo Tomé III
  [55, 0, -3019, 2289, -3016, 2274, 0.026], // Mercado de Unare
  [62, 0, 2003, -108, 2011, -96, 0.38], // UCAB Guayana
  [63, 24760, 20.4, 1803, 13.24, 1753.98, 0.14], // UNEXPO
  [70, 24, 794, -108, 869, -72, 0.069], // Parroquia Catedral San Juan Pablo II
  [75, 0, -700, 130, -798, 113, 0.196], // Hotel Plaza Merú
  [76, 25102, 4562.38, -2187.69, 4576.48, -2167.09, 0.089], // Hotel Venetur Orinoco
  [77, 24641, 975.89, -2184.54, 953.14, -2196.1, 0.11], // Hotel Rasil
  [78, 24198, 2059.83, -2248.06, 2034.54, -2204.72, 0.258], // Hotel Embajador
  [79, 25702, 158, 200, 174, 109, 0.225], // Torre Caura
  [80, 25680, 499, 157, 412, 107, 0.208], // Torre Edelca
  [82, 25752, -1334, 499, -1268, 561, 0.254], // Torre Bell
  [85, 25729, -271, 340, -374, 378, 0.252], // Torre El Alférez
  [87, 25439, -547, 96, -496, 60, 0.283], // Torre Empresarial Atlantis
  [89, 71, -3250, 1088, -3259, 1059, 0.075], // Aeropuerto Internacional Manuel Carlos Piar
  [90, 55, -1900, 904, -1875, 863, 0.05], // Terminal de Pasajeros de Puerto Ordaz
  [93, 57, -675.61, 1224.79, -670.56, 1241.37, 0.151], // Hospital Uyapar
  [95, 24913, 1711.1, -1430.72, 1749.5, -1469.87, 0.13], // Clínica Puerto Ordaz
  [100, 27, 256, 155, 279, 68, 0.251], // Torre Maxys
  [101, 25630, -169, 250, -120, 201, 0.242], // Torre Nekuima
  [102, 25488, 28, -120, 79, -181, 0.284], // Torre Guayana
  [104, 25422, -663, 196, -679, 151, 0.325], // Torre Belear
  [105, 25728, -438, 279, -402, 342, 0.177], // Torre CEM
  [106, 25625, 49, 114, 26, 163, 0.148], // Edificio Provincial
  [107, 25440, -488, 157, -476, 90, 0.246], // Edificio Altamira
  [108, 25441, -322, 93, -341, 33, 0.223], // Edificio Tamanaco I
  [109, 43, 142, 339, 171, 418, 0.257], // Edificio Urimán II
  [110, 28, 432, 232, 438, 167, 0.271], // Edificio Araguaney
  [111, 0, 501, -517, 502, -494, 0.27], // Plaza de la Navidad
  [5, 0, 5918.9, -2051.62, 5909, -2081, 0.03], // Teatro de Piedras
  [24, 0, -185.58, 251.32, -190, 239, 0.056], // Monumento de Las Grapas
  [30, 0, 1422, -1915, 1390, -1894, 0.054], // Polideportivo de Ferrominera
  [31, 0, -3631.9, 3094.1, -3631.08, 3088.3, 0.076], // Polideportivo Venalum
  [34, 0, 3898, -2663, 3902, -2717, 0.018], // Club Náutico Caroní
  [51, 24221, 543, -1262, 546, -1222, 0.146], // C.C. Chilemex
  [56, 24588, 1509, -2481, 1520, -2472, 0.085], // Mercado de Puerto Ordaz
  [58, 24334, 783.7, -955.2, 781.5, -950.8, 0.071], // Civeta Café
  [61, 0, 2003, -399, 1965, -440, 0.1], // Colegio Loyola Gumilla
  [67, 0, 456, 1497, 462, 1482, 0.089], // U.E. Colegio Loefling
  [71, 24492, 1815, 1250, 1778, 1299, 0.191], // Parroquia Nuestra Señora de Coromoto
  [83, 25727, -387, 231, -320, 282, 0.225], // Torre Colón
  [84, 25460, 246, -225, 295, -190, 0.38], // Torre Movistar
  [86, 24169, 1555, -1503, 1611, -1575, 0.209], // Torre Angi
  [88, 25458, 185, -34, 148, -150, 0.221], // Torre Latina
  [94, 24224, 1348, -2686, 1335.3, -2703, 0.081], // Hospital de Ferrominera
  [96, 24808, 604, -829, 614, -839, 0.182], // Clínica Chilemex
  [98, 25703, 349, -314, 372, -231, 0.153], // Sede de la CVG
  [113, 32, -94, 326, -90.5, 310.8, 0.121], // Sala de Arte Sidor
  [114, 564, -5047, 2189, -5073, 2151, 0.378], // Rosa Bela Hotel & Convention Center
  [120, 23, 1052, 3, 1052, 101, 0.189], // Residencias Arivana Plaza
  [121, 29, 206, 218, 201, 152, 0.278], // Residencias Monte Carmel
  [122, 45, 751, 119, 780, 198, 0.178], // Residencias Arivana Suites
  [123, 25421, -695, 219, -711, 159, 0.195], // Edificio Majo
  [124, 25443, -430, 125, -412, 58, 0.23], // Edificio Tamanaco II
  [125, 25459, 160, -243, 237, -179, 0.264], // Torre Continental
  [126, 25499, -68, -487, 3, -417, 0.286], // Residencias Angostura
  [127, 25620, 87, 269, 116, 218, 0.296], // Edificio Tibidabo
  [128, 25621, 186, 249, 138, 209, 0.252], // Edificio Mimu
  [129, 25629, -135, 285, -105, 232, 0.231], // Edificio Mediterráneo
  [130, 25631, -33, 416, -3, 481, 0.233], // Edificio El Yagual
  [131, 25634, 22, 392, 89, 448, 0.255], // Edificio Urimán I
  [132, 25639, -386, 700, -379, 618, 0.248], // Edificio Camino Real
  [133, 25726, -414, 289, -349, 294, 0.311], // Edificio Monterrey
  [134, 25756, -778, 547, -895, 502, 0.247], // Parque Habitania
  [135, 25760, -1371, 903, -1395, 868, 0.39], // Residencias Villa Verde
  [136, 25761, -1404, 911, -1464, 861, 0.235], // Residencias Braga Park
  [140, 24193, 1902, -2048, 1920, -2067, 0.272], // C.C. Doña Delia
  [142, 477, -5963, 2810, -6001, 2848, 0.061], // C.C. Gran Sabana
  [143, 24899, 1549, -2250, 1507, -2261, 0.135], // Edificio Aloha
  [144, 24387, 1161, -1886, 1148.5, -1854.65, 0.241], // Edificio Amaral
  [145, 24954, 1643, -2026, 1675, -2052, 0.109], // Edificio Banvenez
  [146, 24586, 1602, -1674, 1566, -1642, 0.171], // Edificio Budapest
  [147, 24393, 1383, -2420, 1406, -2472, 0.23], // Edificio Coronado Plaza
  [149, 24300, 1245, -1343, 1279, -1348, 0.291], // Edificio General de Seguros
  [151, 24186, 1491, -1302, 1521, -1283, 0.176], // Edificio Paris
  [153, 24457, 1680, -2411, 1686, -2473, 0.132], // Edificio Yocoima
  [156, 24172, 1343, 1582, 1294, 1611, 0.162], // Residencias Parque Caroní I
  [159, 24202, 1652, -2355, 1687, -2384, 0.285], // Torre Royal
]
// A photo marks the camera, not the character. Step forward on the same
// sightline at tight entrances, leaving the original photo poses unchanged.
// Values are metres of walkable frontage before the kerb, gate or stairs.
const walkingLead = new Map()
const frontageSpace = new Map([
  [5, 18.3], // level aisle in front of the theatre seating
  [34, 5.6], // out from under the canopy, facing the pier
  [39, 5.15],
  [44, 4.9],
  [46, 4.6],
  [58, 1.9],
  [83, 6],
  [84, 3.49],
  [96, 4.1],
  [102, 1.94],
  [108, 2.24],
  [127, 4.1],
  [132, 4.58],
  [140, 4.33],
  [147, 5.47],
  [156, 0.61],
])
// Additional walkable views share the search and deep-link coordinates.
// Keep these separate from the 100 primary landmark comparison cameras.
const secondaryViews = new Map([
  ['#el-guamo', sites[10]],
  ['#unare-1', ['Zona Industrial Unare I', -2591, 1226, 'district']],
  ['#unare-2', ['Zona Industrial Unare II', -3464, 1553, 'district']],
  ['#unare-3', ['Zona Industrial Unare III', -4481, 1898, 'district']],
  ['#puente-caroni', sites.find(([name]) => name === 'Puente Caroní')],
  ['#loyola-patio', ['Patio del Loyola', 2004, -437, 'school']],
  ['#loyola-entrada', ['Entrada del Loyola', 1871, -368.4, 'school']],
  ['#italo-piscinas', ['Piscinas del Ítalo', 2232, 1743, 'park']],
])
const landmarkLinks = new Map()
const landmarkPitch = new Map()
// Cameras use the visitor's approach. A search hit, a map pick and a shared
// link all lead to the same point, even for campuses with several gates.
const campusViews = [
  ['ucab-entrada', 'Entrada de la UCAB Guayana', 1799, -63, 1822, -72, 0.088],
  ['ucab-sur', 'Acceso sur de la UCAB', 1921, 118, 1911, 93, 0.062],
  ['ucab-modulos', 'Módulos de la UCAB', 2054, -87, 2067, -65, 0.212],
  ['ucab-patio', 'Anfiteatro de la UCAB', 1994, -28, 1982, -56, 0.112],
  ['ucab-padel', 'Pádel UCAB', 2149, -242, 2140, -264, 0.043],
  ['los-proceres', 'Colegio Los Próceres', 1265, 1133, 1270, 1103, 0.079],
  ['iberoamericano', 'Colegio Iberoamericano', -597, -244, -600, -262, 0.117],
  ['gonzalo-mendez', 'Gonzalo Méndez II', 672, 353, 679, 369, 0.086],
  ['gonzalo-mendez-i', 'Gonzalo Méndez I', 325, -1672, 317, -1699, 0.054],
  ['torres-loefling', 'Residencias Loefling Plaza', 1475, 430, 1585, 420, 0.216, 'residential'],
]
for (const [id, name, x, z, tx, tz, pitch, kind] of [
  ...campusViews.map((row) => (row.length === 7 ? [...row, 'school'] : row)),
  ['loma-linda', 'Torre Loma Linda', -4959, 2219, -4996, 2233, 0.184, 'building'],
  ['rio-plaza', 'C.C. Río Plaza', -2263, 2272, -2249, 2275, 0.15, 'market'],
  ['suprema', 'Panadería Suprema', -2281, 1844, -2301.8, 1819.8, 0.081, 'shop'],
  ['tv-zamora', 'TV Zamora', -3461, 1853, -3485, 1840, 0.14, 'building'],
  ['biblos', 'Biblos Center · Avenida 02', -2958, 1980, -2954, 2010, 0.11, 'shop'],
  ['bloques-guarapiche', 'Guarapiche · Bloques 33 y 34', -2273.5, 1954, -2309, 1915, 0.201],
  ['unare-24', 'Unare · Bloque 24', -3031, 2012, -3098, 2105, 0.162],
  ['unare-19', 'Unare · Bloque 19', -3315, 2120, -3309, 2156, 0.332],
  ['banco-caroni', 'Sede del Banco Caroní', 1624.63, -1645.21, 1603.85, -1626.45, 0.315, 'building'],
  ['kings', "Residencias King's", 1990.1, -1424.6, 1954.1, -1421.8, 0.344, 'building'],
  ['gaina', 'Edificio Gaina I', 1741.51, -2406.94, 1738.1, -2378.35, 0.142, 'building'],
  ['marfil', 'Funeraria La Esperanza', 1666.1, -2439.64, 1657.6, -2422.65, 0.059, 'shop'],
  ['riviera', 'Edificio Riviera', 1442.7, -2564.4, 1430.4, -2530.4, 0.313, 'building'],
  ['piarde', 'Edificio Piarde', 1414.79, -2193.46, 1407.1, -2222.95, 0.292, 'building'],
  ['saba', 'C.C. Saba', 1359.15, -2178.68, 1376.45, -2189.2, 0.201, 'market'],
  [
    'upata-guasipati',
    'Carrera Upata · Calle Guasipati',
    1388.05,
    -2158.05,
    1376.45,
    -2189.2,
    0.124,
    'market',
  ],
  ['anto', 'C.C. Anto', 1765.7, -2262.9, 1725.3, -2282.8, 0.06, 'building'],
  ['portugues', 'Salón del Club Portugués', 2519.2, 1343.9, 2511.6, 1365.9, 0.13, 'building'],
  ['macagua-iii', 'Macagua III', 5522.7, -834.2, 5527.1, -801, 0.08, 'building'],
  ['cnp-guayana', 'CNP Guayana', 1634, 1947.9, 1620.7, 1971.3, 0.283, 'building'],
  ['casa-bote', 'Casa Bote', 3944.5, -2703.3, 3930.8, -2737.4, 0, 'building'],
  ['guayana-mall', 'C.C. Guayana Mall', -5034, 2064, -5065, 2051, 0.08, 'market'],
  ['ceciamb', 'CECIAMB', -3255, 3162, -3258, 3179, 0.11, 'civic'],
  ['da-giovanna', 'Da Giovanna · Costa Atlántica', -2668, 3211, -2664, 3221, 0.16, 'market'],
  ['camcaroni', 'Torre Empresarial Camcaroní', 757.98, -897.67, 728.7, -877.7, 0.304, 'building'],
  ['san-antonio', 'Edificio San Antonio', 1334.54, -1452.59, 1351.4, -1432.4, 0.3, 'building'],
  [
    'eliana-marina',
    'Residencias Eliana Marina',
    1785.64,
    -2153.66,
    1765.55,
    -2176.05,
    0.354,
    'building',
  ],
  ['don-andres', 'Residencias Don Andrés', 1927.01, -2112.94, 1908.95, -2139.9, 0.384, 'building'],
  [
    'bancaribe-urbana',
    'Bancaribe · Calle La Urbana',
    1896.13,
    -2086.44,
    1883.3,
    -2103.3,
    0.1,
    'civic',
  ],
  ['la-meseta', 'Edificio La Meseta', 1472.19, -2284.97, 1454.2, -2310.9, 0.252, 'building'],
  ['dimeca', 'Edificio Dimeca', 1559.61, -2333.38, 1535.15, -2321.9, 0.188, 'building'],
  [
    'residencias-cachamay',
    'Residencias Cachamay',
    1848.1,
    -1416.1,
    1846.1,
    -1471.1,
    0.234,
    'building',
  ],
  ['la-mansion', 'Residencias La Mansión', 1304.86, -278.29, 1303.95, -307.4, 0.335, 'building'],
  [
    'parque-caroni-ii',
    'Residencias Parque Caroní II',
    1322.26,
    1743.26,
    1324.95,
    1706.5,
    0.318,
    'building',
  ],
  [
    'parque-caroni-iii',
    'Residencias Parque Caroní III',
    1449.32,
    1785.26,
    1479.35,
    1771.25,
    0.297,
    'building',
  ],
  [
    'cc-parque-caroni-iii',
    'C.C. Parque Caroní III',
    1454.76,
    1791.26,
    1472.15,
    1775.4,
    0.09,
    'market',
  ],
  ['vista-al-rio', 'Residencias Vista Al Río', 1500.29, 1910.11, 1466.15, 1892.8, 0.159, 'building'],
  ['la-rubiera', 'La Rubiera', -1619.9, 2726.8, -1616.6, 2738.2, 0.08],
  ['rio-aro-16', 'Río Aro · Calle 16', -2444.2, 2708.3, -2434, 2702, 0.08],
  [
    'orinoco-mariguitar',
    'Urbanización Orinoco · Carrera Marigüitar',
    3108.2,
    -1627,
    3103.1,
    -1616.6,
    0.08,
  ],
  ['villa-antillana', 'Villa Antillana · Carrera Las Antillas', 289.7, -747.4, 295.7, -756.1, 0.09],
  ['alto-aponwao', 'Toro Muerto · Alto Aponwao', 461, 3133.6, 466.8, 3140, 0.11],
  ['el-guamo-03', 'El Guamo · Avenida 03', -5856.4, 2567.2, -5850.5, 2577.2, 0.08],
  ['la-arboleda', 'La Arboleda', 2206.2, 764.9, 2197.6, 777.7, 0.06],
  ['arq-argelia', 'Villa Africana · Calle Argelia', 1150.9, 1602.6, 1156.9, 1613.1, 0.08],
  ['piedra-fundacional', 'Piedra Fundacional', 1034.1, -2291.1, 1026.1, -2291.1, -0.018, 'culture'],
  ['cisne-negro', 'Cisne Negro · UCAB Guayana', 2050, -109.6, 2042.9, -104.2, 0.04, 'culture'],
  ['villa-latina', 'Villa Latina', 2252.5, 972.1, 2260.9, 982.5, 0.129, 'residential'],
  ['villa-mirandela', 'Villa Latina · Carrera Mirandela', 2351.3, 1116.7, 2382, 1149.2, 0.07],
  ['villa-mafra', 'Villa Latina · Calle Mafra', 2314.75, 959.6, 2324.6, 945.9, 0.061],
  ['villa-viseo', 'Villa Latina · Calle Viseo', 2398.3, 1054.1, 2405.3, 1087.8, 0.05],
  ['villa-leiria', 'Villa Latina · Carrera Leiria', 2428.7, 1203.8, 2432, 1212, 0.11],
  ['plaza-villa-latina', 'Plaza Villa Latina', 2380.3, 1030.7, 2367.2, 1031.4, 0.018, 'park'],
  ['huerto-villa-latina', 'Huerto de Villa Latina', 2351.4, 1003.3, 2343.8, 1008, 0.015, 'park'],
  ['ofrenda', 'Ofrenda a los Niños', 2354.8, 1014.3, 2346.8, 1016.8, 0.06, 'culture'],
  ['mural-leiria', 'Mural Calle Ciega', 2400.7, 1245.4, 2391.7, 1251.7, 0.015, 'culture'],
  ['gran-feria', 'Gran Feria de Villa Colombia', 1816.8, -1383.6, 1816.55, -1364.6, 0.085, 'shop'],
  ['hotel-286', 'Hotel 286', 1282.7, -377.6, 1288.6, -359.5, 0.126, 'hotel'],
  ['mara-inn', 'Mara Inn Hotel', -3237.6, 1394.2, -3227, 1423.3, 0.135, 'hotel'],
  ['doral-inn', 'Hotel Doral Inn', -3127.4, 1416.9, -3121.75, 1432.9, 0.098, 'hotel'],
  ['roraima-inn', 'Roraima Inn Express', 1715.65, -1979.15, 1730.4, -2007.55, 0.159, 'hotel'],
  ['yocoima', 'Ford - Automotríz Yocoima, C.A.', -3869.3, 1891.1, -3877.8, 1867.6, 0.068, 'shop'],
  [
    'toyo-gil',
    'Toyota - Toyo Gil Puerto Ordaz, C.A.',
    -5006.7,
    2070.7,
    -4984.25,
    2062.25,
    0.075,
    'shop',
  ],
  ['montevideo', 'Campo B · Calle Montevideo', 546, -1795, 547, -1813, 0.095],
  ['montevideo-sur', 'Campo B · Montevideo sur', 546, -1795, 542, -1776, 0.095],
  ['orinokia-oeste', 'Orinokia · Acceso oeste', -1720, 300, -1575, 345, 0.035, 'market'],
  [
    'ibero-futbol',
    'Campo de fútbol del Iberoamericano',
    -697.048,
    -301.949,
    -743.676,
    -307.508,
    0.04,
    'school',
  ],
  [
    'ibero-canchas',
    'Canchas de baloncesto del Iberoamericano',
    -710.811,
    -390.513,
    -696.798,
    -413.614,
    0.045,
    'school',
  ],
  [
    'ibero-recogida',
    'Recogida escolar del Iberoamericano',
    -690.005,
    -311.919,
    -691.123,
    -332.77,
    0.035,
    'school',
  ],
  [
    'ibero-patio',
    'Patio del Colegio Iberoamericano',
    -606.74,
    -281.27,
    -612.15,
    -296.33,
    0.045,
    'school',
  ],
  ['campo-b', 'Campo B · Carrera Colombia', 940.2, -1599.2, 951.8, -1604.1, 0.081],
  ['chilemex', 'Chilemex · Avenida Estados Unidos', 716.7, -1143.5, 726, -1153.5, 0.056],
  ['villa-alianza', 'Villa Alianza · Calle Filadelfia', 1218, -783.7, 1206.9, -771.9, 0.05],
  ['los-olivos', 'Los Olivos · Carrera España', 1780, 1379.2, 1766.3, 1387, 0.056],
  ['suata', 'C.C. Suata', -4162, 1625, -4190, 1660, 0.087, 'market'],
  ['samanes-plaza', 'Residencias Los Samanes Plaza', -1332, 877, -1357, 843, 0.346, 'building'],
  ['residencias-303', 'Residencias 303', 438.3, 57.1, 486, 40, 0.328, 'building'],
  ['curagua', 'Curagua · Avenida Principal', -5429.6, 2941, -5425.5, 2946, 0.083],
  ['calle-unare', 'Unare · Avenida 04', -3948, 2680, -3972, 2666, 0.049],
  ['churuata', 'La Churuata · Carrera Roma', 445, 1164, 458, 1114, 0.29],
  ['villa-asia', 'Villa Asia · Carrera Pekín', 548, 1392, 511, 1364, 0.056],
  ['kamarata', 'Kamarata · Carrera Formosa', 622, 1239.9, 648, 1200, 0.29],
  ['atlantico', 'Residencias Atlántico · Calle Mediterráneo', 727, 1774, 698, 1721, 0.25],
  ['karuay', 'Residencias Karuay · Fachada sur', 882, 1160, 904, 1094, 0.245],
  ['villa-granada', 'Villa Granada · Calle Bonaire', -242, -1973, -252, -1978, 0.065],
  ['villa-africana', 'Villa Africana · Calle Nigeria', 958.4, 1877, 950.9, 1870.2, 0.06],
  ['ventuari', 'Ventuari · Bloques', -3897, 3108, -3891, 3088, 0.185],
  ['gran-sabana', 'Gran Sabana · Residencias', -6134, 2814, -6144, 2834, 0.115],
  ['guarapiche', 'Bloques de la avenida Guarapiche', -2180.1, 2527.3, -2188.3, 2533.8, 0.115],
  ['campo-a', 'Campo A · Carrera Escuque', 550, -2610, 560, -2600, 0.066],
  [
    'centro-puerto-ordaz',
    'Centro de Puerto Ordaz · Carrera Upata',
    1447.6,
    -2136.8,
    1442.1,
    -2125.4,
    0.117,
    'market',
  ],
  ['el-trebol', 'Centro · Calle Guasipati', 1339, -2049.6, 1329.9, -2053.8, 0.12, 'market'],
  [
    'zabaleta',
    'Avenida Monseñor Zabaleta · Comercios',
    1836.5,
    -1948,
    1840.3,
    -1956.2,
    0.114,
    'market',
  ],
  ['castillito', 'Castillito · Avenida Principal', 2634.6, -1968.4, 2638.4, -1977.8, 0.058, 'shop'],
  ['negro-felipe', 'Castillito · Negro Felipe', 2173.8, -2193.3, 2177.3, -2200.6, 0.115, 'market'],
]) {
  // Use the same map pin as search, even where the camera aims past
  // the entrance towards the upper storeys or a campus courtyard.
  const entry = kind === 'building' && [...districtModels].find(([, model]) => model.name === name)
  const point = entry
    ? districtPoint(...entry)
    : (sites.find((p) => p[0] === name) ??
      highlights.find((p) => p[0] === name) ??
      landmarks.find((p) => p[0] === name) ?? [name, tx, tz, kind ?? 'residential'])
  secondaryViews.set('#' + id, point)
  approaches[name] = [x, z, tx, tz]
  landmarkPitch.set(name, pitch)
}
// The long-form names also appear as original OSM school points.
for (const [name, short] of [
  ['U.E. Colegio Los Próceres', 'Colegio Los Próceres'],
  ['U.E. Colegio Combinado Gonzalo Méndez I', 'Gonzalo Méndez I'],
  ['U.E. Instituto Combinado Gonzalo Méndez II', 'Gonzalo Méndez II'],
]) {
  approaches[name] = approaches[short]
  landmarkPitch.set(name, landmarkPitch.get(short))
}
const facadeSites = new Map()
for (const [key, index, x, z, tx, tz, pitch] of streetViews) {
  const block = city.blocks[index]
  // Stop 0 frames the falls. Index 0 in the guide is the separate park entrance.
  const point =
    extraDestinations.get(key) ??
    (key < 100 ? highlights[key === 0 ? 1 : key] : districtPoint(block, districtModels.get(block)))
  landmarkLinks.set('#pzo-' + key, point)
  landmarkPitch.set(point[0], pitch)
  if (frontageSpace.has(key)) walkingLead.set(point[0], frontageSpace.get(key))
  approaches[point[0]] = [x, z, tx, tz]
  if (index) facadeSites.set(block, key)
}
approaches['Aeropuerto PZO'] = approaches['Aeropuerto Internacional Manuel Carlos Piar']
approaches['Terminal de pasajeros'] = approaches['Terminal de Pasajeros de Puerto Ordaz']
// Exceptions where the area centroid or the district tour misses the entrance.
// Center x/z, short-axis extent in metres, azimuth, and camera inclination.
const landmarkFraming = new Map([
  ['Villa Latina', [2376, 1090, 375, -0.49, 43]],
  ['Plaza Villa Latina', [2350, 1023, 97, 2.56, 47]],
  ['Mural Calle Ciega', [2396, 1251, 53, 1.84, 39]],
  ['Puente Caroní', [4247, -2949, 326, -1.08, 61]],
  ['Club Náutico Caroní', [3897, -2607, 265, -1.91, 58]],

  ['Plaza de la Navidad', [498, -392, 285, 0.08, 44]],
  ['Salto La Llovizna', [5646, -1544, 178, 1.966, 54]],
  ['Parque Cachamay', [3627, -1429, 160, -1.96, 51]],
  ['Plaza Monumental CVG', [-844, 345, 148, 0.345, 36]],
  ['Plaza del Hierro', [-50, 54, 142, -2.69, 45]],
  ['Aeropuerto PZO', [-3259, 1058, 192, 0.446, 52]],
  ['C.C. Costa América', [799, -963, 141, 0.072, 53]],
  ['CTE Cachamay', [3714, -1843, 296, -1.05, 56]],
  ['UCAB Guayana', [2031, -90, 348, -2.45, 48]],
  ['Módulos de la UCAB', [2065, -61, 175, -2.56, 51]],
  ['Anfiteatro de la UCAB', [1981, -49, 104, 0.45, 46]],
  ['Entrada de la UCAB Guayana', [1830, -72, 122, -1.22, 49]],
  ['Pádel UCAB', [2140, -262, 99, 0.44, 48]],
  ['Residencias Loefling Plaza', [1582, 422, 183, -1.26, 52]],
  ['Colegio Los Próceres', [1257, 1121, 185, -0.52, 51]],
  ['Colegio Iberoamericano', [-609, -283, 160, 0.42, 49]],
  ['Gonzalo Méndez II', [718, 391, 166, -2.79, 54]],
  ['Centro Ítalo Venezolano', [2248, 1639, 350, 0.2, 49]],
  ['Terminal de pasajeros', [-1878, 864, 163, -0.39, 54]],
])

landmarkFraming.set(
  'Aeropuerto Internacional Manuel Carlos Piar',
  landmarkFraming.get('Aeropuerto PZO')
)
landmarkFraming.set(
  'Terminal de Pasajeros de Puerto Ordaz',
  landmarkFraming.get('Terminal de pasajeros')
)
approaches["Lagar's Restobar"] = approaches['C.C. Costa América']
