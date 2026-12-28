// Villa Latina, Los Olivos · © OpenStreetMap contributors · ODbL 1.0.
// The general map import omitted living_street. Preserve the original IDs and
// all shared nodes at 0.1 m precision, including the junction on Calle Portugal.
// The driveable width is an estimate. The four internal roads are private in real life.
const villaLatinaRoads = [
  // OSM way 1231041214
  ['Carrera Mirandela', 5.5, 0, [2260.9, 982.5, 2248.6, 967.4]],
  // OSM way 135124120
  ['Carrera Mirandela', 5.5, 0, [2418.5, 1218.3, 2376.7, 1155.4, 2275.2, 1000, 2260.9, 982.5]],
  // OSM way 135124121
  ['Calle Mafra', 5.5, 0, [2345.8, 918.2, 2324.6, 945.9, 2306.9, 970.7, 2284.3, 994.5, 2275.2, 1000]],
  // OSM way 135124098
  [
    'Calle Viseo',
    5.5,
    0,
    [
      2306.9, 970.7, 2380, 1023.8, 2388.8, 1035.3, 2396.4, 1047.7, 2401.9, 1065.4, 2405.2, 1082.6,
      2405.4, 1095, 2404.2, 1106.4, 2397.9, 1125, 2376.7, 1155.4,
    ],
  ],
  // OSM way 135124126
  [
    'Carrera Leiria',
    5.5,
    0,
    [
      2334.1, 909.8, 2345.8, 918.2, 2419.2, 967.5, 2433.5, 982.7, 2447.2, 1000.9, 2460.4, 1024.1,
      2467, 1048.4, 2470.9, 1076.3, 2471.4, 1102.3, 2469.4, 1118.9, 2466.8, 1133.3, 2462.7, 1145.5,
      2455.2, 1162.8, 2437.8, 1191.2, 2418.5, 1218.3, 2396.8, 1250.9,
    ],
  ],
]
city.roads.push(...villaLatinaRoads)
