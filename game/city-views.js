// Map and street cameras share the same landmarks. The numeric key is a
// stable share URL, independent of translations and search ranking.
// key, block (when the site owns a facade), eye x/z, aim x/z, walking pitch.
const streetViews = [
  [0, 0, 5694, -1564, 5646, -1544, 0.077], // Parque La Llovizna
  [2, 0, 3597, -1441, 3627, -1429, 0.051], // Parque Cachamay
  [3, 0, 3014, 176, 2998, 186, 0.022], // Parque Loefling
  [4, 24068, 6612, -1061, 6608, -1041, 0.092], // Ecomuseo del Caroní
  [13, 0, -60, 34, -50, 54, 0.044], // Plaza del Hierro
  [14, 0, -824, 391, -844, 338, 0.02], // Plaza Monumental CVG
  [15, 24964, 964, -2234, 991, -2254, 0.056], // Centro Cívico
  [26, 0, -5022, 1883, -5078, 1868, 0.086], // Redoma La Piña (Bauxilum)
  [28, 0, 3513, -1839, 3714, -1843, 0.05], // CTE Cachamay
  [29, 0, 2297, 1607, 2263, 1576, 0.112], // Centro Ítalo Venezolano
  [37, 0, -1332, 478, -1346, 437, 0.1], // Orinokia Mall
  [38, 25407, -369, 81, -331, 106, 0.113], // C.C. Ciudad Alta Vista I
  [39, 25408, -581, 355, -648, 318, 0.11], // C.C. Ciudad Alta Vista II
  [40, 0, 800, -953, 799, -963, 0.282], // C.C. Costa América
  [41, 25429, -825, -12, -793, 9, 0.216], // Ciudad Traki Alta Vista
  [42, 320, -4607, 3654, -4614, 3674, 0.13], // C.C. Plaza Atlántico Mall
  [43, 24230, 725, 1086, 743, 1087, 0.104], // C.C. La Churuata
  [44, 31, -41, -118, -14, -126, 0.093], // C.C. Mamy
  [45, 25614, 202, 302, 169, 282, 0.153], // C.C. Naraya
  [46, 25624, 87, 263, 66, 248, 0.196], // C.C. Babilonia
  [47, 24212, 1155, -2188, 1167, -2220, 0.149], // C.C. Caroní
  [49, 25519, 1306, -1293, 1274, -1306, 0.193], // C.C. Torre Loreto
  [54, 24180, 1249, 793, 1271, 815, 0.061], // Central Santo Tomé III
  [55, 0, -3018, 2292, -3018, 2274, 0.059], // Mercado de Unare
  [62, 0, 1999, -112, 2011, -96, 0.34], // UCAB Guayana
  [63, 24760, -14, 1810, 7, 1750, 0.094], // UNEXPO
  [70, 24, 842, -139, 869, -94, 0.083], // Parroquia Catedral San Juan Pablo II
  [75, 0, -700, 130, -798, 113, 0.196], // Hotel Plaza Merú
  [76, 25102, 4557, -2182, 4577, -2170, 0.081], // Hotel Venetur Orinoco
  [77, 24641, 974, -2181, 944, -2199, 0.105], // Hotel Rasil
  [78, 24198, 2064, -2241, 2030, -2198, 0.223], // Hotel Embajador
  [79, 25702, 151, 196, 175, 107, 0.186], // Torre Caura
  [80, 25680, 328, 153, 410, 96, 0.188], // Torre Edelca
  [82, 25752, -1325, 644, -1268, 562, 0.188], // Torre Bell
  [85, 25729, -306, 401, -373, 379, 0.323], // Torre El Alférez
  [87, 25439, -571, 47, -496, 60, 0.214], // Torre Empresarial Atlantis
  [89, 71, -3250, 1088, -3259, 1059, 0.075], // Aeropuerto Internacional Manuel Carlos Piar
  [90, 55, -1886, 893, -1875, 863, 0.061], // Terminal de Pasajeros de Puerto Ordaz
  [93, 57, -678, 1222, -663, 1249, 0.106], // Hospital Uyapar
  [95, 24913, 1730, -1425, 1760, -1474, 0.145], // Clínica Puerto Ordaz
  [100, 27, 255, 143, 279, 68, 0.157], // Torre Maxys
  [101, 25630, -164, 253, -120, 201, 0.204], // Torre Nekuima
  [102, 25488, 31, -115, 76, -179, 0.237], // Torre Guayana
  [104, 25422, -695, 103, -678, 148, 0.268], // Torre Belear
  [105, 25728, -417, 263, -395, 334, 0.166], // Torre CEM
  [106, 25625, 18, 112, 26, 163, 0.131], // Edificio Provincial
  [107, 25440, -484, 148, -476, 90, 0.261], // Edificio Altamira
  [108, 25441, -322, 93, -341, 33, 0.183], // Edificio Tamanaco I
  [109, 43, 102, 379, 171, 418, 0.215], // Edificio Urimán II
  [110, 28, 439, 239, 438, 167, 0.204], // Edificio Araguaney
]
const landmarkLinks = new Map()
const landmarkPitch = new Map()
const facadeSites = new Map()
for (const [key, index, x, z, tx, tz, pitch] of streetViews) {
  const block = city.blocks[index]
  // Stop 0 frames the falls. Index 0 in the guide is the separate park entrance.
  const point =
    key < 100 ? highlights[key === 0 ? 1 : key] : districtPoint(block, districtModels.get(block))
  landmarkLinks.set('#pzo-' + key, point)
  landmarkPitch.set(point[0], pitch)
  approaches[point[0]] = [x, z, tx, tz]
  if (index) facadeSites.set(block, key)
}
approaches['Aeropuerto PZO'] = approaches['Aeropuerto Internacional Manuel Carlos Piar']
approaches['Terminal de pasajeros'] = approaches['Terminal de Pasajeros de Puerto Ordaz']
// Exceptions where the area centroid or the district tour misses the entrance.
// Center x/z, short-axis extent in metres, azimuth, and camera inclination.
const landmarkFraming = new Map([
  ['Salto La Llovizna', [5646, -1544, 178, 1.966, 54]],
  ['Parque Cachamay', [3627, -1429, 160, -1.96, 51]],
  ['Plaza Monumental CVG', [-844, 345, 148, 0.345, 36]],
  ['Plaza del Hierro', [-50, 54, 142, -2.69, 45]],
  ['Aeropuerto PZO', [-3259, 1058, 192, 0.446, 52]],
  ['C.C. Costa América', [799, -963, 141, 0.072, 53]],
  ['CTE Cachamay', [3714, -1843, 296, -1.05, 56]],
  ['UCAB Guayana', [2020, -91, 158, -2.48, 58]],
  ['Centro Ítalo Venezolano', [2264, 1578, 165, 0.43, 53]],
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
