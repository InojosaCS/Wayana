// Villa Latina, Los Olivos. Survey points from OpenStreetMap, ODbL 1.0.
// Materials and positions of the artworks are mapped. Shapes, colours, the gate
// frame and the mural composition are local interpretations for Wayana.
const villaShade = [
  [2351.6, 1022.1],
  [2388.1, 1057.9],
  [2369.8, 1032.3],
  [2383.5, 1038.7],
  [2331.1, 1006.9],
  [2328.8, 996.8],
  [2336.8, 999.1],
  [2333.3, 1017],
  [2317.2, 996.2],
  [2317.3, 986.5],
  [2309.6, 992.5],
  [2310.4, 983.6],
  [2465.4, 1233],
  [2389.3, 1267.2],
  [2388.7, 1256.3],
  [2386.3, 1272.6],
  [2376.4, 1281.7],
  [2396.7, 1311],
  [2374.3, 1290.3],
  [2376, 1274],
]
const villaBenches = [
  [2376, 1050.7, -0.6],
  [2357.2, 1038.6, 0.77],
  [2358.5, 1034.4, -0.92],
  [2351.8, 1024.8, 0.12],
  [2352.3, 1027.9, 3.24],
]
// Two OSM sign points coincide with the surveyed centreline. Put the posts
// on the verge so both cars and pedestrians can pass the junctions.
const villaSigns = [
  [2287.1, 997.3, -2.16, 'MIRANDELA'],
  [2321.4, 943.5, -0.72, 'MAFRA'],
  [2378.9, 1033.6, 2.93, 'VISEO'],
  [2426.2, 1216.4, -1.16, 'LEIRIA'],
]
function villaGround(x, z) {
  if (x < 2240 || x > 2500 || z < 901 || z > 1330) return false
  return (
    hyp(x - 2261, z - 982) < 13 ||
    hyp(x - 2390, z - 1193) < 6 ||
    hyp(x - 2391, z - 1252) < 19 ||
    (x > 2298 && x < 2400 && z > 974 && z < 1080 && Math.abs(z - 1017 - (x - 2347) * 0.82) < 26) ||
    villaSigns.some(([a, b]) => hyp(a - x, b - z) < 2.5)
  )
}
function villaBarrier(x, z, r) {
  if (x < 2240 || x > 2500 || z < 901 || z > 1330) return false
  if (x < 2272) {
    const u = (x - 2260.9) * -0.775 + (z - 982.5) * 0.632
    const v = (x - 2260.9) * -0.632 - (z - 982.5) * 0.775
    return Math.abs(Math.abs(u) - 3.5) < 0.42 + r && Math.abs(v) < 0.72 + r
  }
  if (z > 1241 && x < 2408) {
    const u = (x - 2391.7) * -0.25 - (z - 1251.7) * 0.968
    const v = (x - 2391.7) * 0.968 - (z - 1251.7) * 0.25
    if (Math.abs(u) < 4.5 + r && Math.abs(v) < 0.16 + r) return true
    if (hyp(x - 2385.9, z - 1265.8) < 1.12 + r) return true
  }
  if (x >= 2335 && x < 2388 && z > 1000 && z < 1055) {
    if (hyp(x - 2346.8, z - 1016.8) < 1.04 + r || hyp(x - 2382.3, z - 1046.6) < 1.06 + r) return true
    if (Math.abs(x - 2375.2) < 2.05 + r && Math.abs(z - 1039.5) < 0.61 + r) return true
    if (Math.abs(x - 2367.2) < 1.86 + r && Math.abs(z - 1029.5) < 0.15 + r) return true
    if (Math.abs(x - 2360) < 1.16 + r && Math.abs(z - 1022.2) < 0.1 + r) return true
    for (const [a, b, v] of villaBenches) {
      if (
        Math.abs((x - a) * cos(v) + (z - b) * sin(v)) < 0.92 + r &&
        Math.abs((z - b) * cos(v) - (x - a) * sin(v)) < 0.32 + r
      )
        return true
    }
  }
  return villaShade.some(([a, b]) => hyp(a - x, b - z) < 0.14 + r)
}
function buildVillaPlaza({ site }) {
  const clay = 0xb75738,
    sand = 0xf4e6c7,
    leaf = 0x196653,
    iron = 0x30444a,
    yellow = 0xffbc36,
    sea = 0x157890
  // Node 8237038502. Keep the lift arm raised for the playable entrance.
  {
    const { box, d, label, bar, scrub } = site('Villa Latina', 2260.9, 982.5, -2.458, 20)
    for (const side of [-1, 1]) {
      const u = side * 3.5
      box(u, 0, 0.72, 1.32, 0, 4.22, sand)
      box(u, 0, 0.84, 1.47, 0, 0.88, 0xac6a43)
      for (const y of [0.95, 3.78, 4.07]) box(u, 0, 0.85, 1.5, y, y + 0.11, clay)
      box(u, 0.71, 0.24, 0.14, 2.51, 2.97, iron)
      box(u, 0.79, 0.16, 0.08, 2.59, 2.92, 0xffdf91)
      for (let i = 0; i < 5; i++) scrub(side * (3.9 + i * 0.38), 1.04, 0.59 + 0.09 * i)
    }
    box(0, 0, 8.15, 1.54, 4.19, 5.12, leaf)
    box(0, 0, 8.36, 1.65, 4.1, 4.22, sand)
    label('VILLA LATINA', 0, 4.66, 0.785, 5.95, 0.78, null, '#ffefcc')
    for (const side of [-1, 1]) {
      const edge = [-4.41, 5.11, side * 1.14],
        end = [4.41, 5.11, side * 1.14]
      d.quad(edge, end, [4.41, 5.73, 0], [-4.41, 5.73, 0], clay)
      for (let i = -21; i <= 21; i++)
        bar([i * 0.205, 5.75, 0], [i * 0.205, 5.13, side * 1.14], 0.038, 0xe58951)
    }
    box(3.11, 0.94, 0.38, 0.4, 0, 1.18, yellow)
    for (let i = 0; i < 7; i++)
      bar(
        [3.06 - i * 0.051, 1.08 + i * 0.48, 0.94],
        [3.009 - i * 0.051, 1.56 + i * 0.48, 0.94],
        0.056,
        i % 2 ? 0xf6efdd : 0xd84331
      )
  }
  for (const [x, z, yaw, street] of villaSigns) {
    const { box, d, label } = site('Villa Latina · ' + street, x, z, yaw, 8)
    d.pole(0, 0, 0, 0.05, 2.69, iron)
    box(0, 0, 1.98, 0.08, 2.19, 2.65, sand)
    label(street, 0, 2.42, 0.055, 1.92, 0.405, '#156256')
  }
  {
    const { box, tree, scrub, d, bar, band } = site('Plaza Villa Latina', 2350, 1020, 0, 73)
    for (const [i, [x, z]] of villaShade.slice(0, 12).entries())
      tree(x - 2350, z - 1020, 6.6 + ((i * 7) % 5))
    // Recessed planting beds along the major axis of way 694590954.
    const garden = (u, v) => [-6.2 + 0.76 * u - 0.65 * v, -11.98 + 0.65 * u + 0.76 * v]
    for (const j of [-1, 0, 1]) {
      const [x, z] = garden(0, 1.46 * j)
      box(x, z, 7.99, 1.08, 0, 0.24, clay, 0x843e28, 0.708)
      box(x, z, 7.74, 0.9, 0.23, 0.26, 0x674631, 0x674631, 0.708)
      for (let k = -5; k <= 5; k++)
        scrub(...garden(k * 0.7, 1.46 * j), 0.74 + (k % 2) * 0.19, j === 1 ? 0xa0c556 : 0x639848)
    }
    for (const [a, b, v] of villaBenches) {
      const x = a - 2350,
        z = b - 1020
      const at = (u, w) => [x + u * cos(v) - w * sin(v), z + u * sin(v) + w * cos(v)]
      for (const u of [-0.69, 0.69]) {
        box(...at(u, 0), 0.17, 0.57, 0, 0.44, 0xbcb6aa, 0xd3cdbf, v)
        box(...at(u, -0.24), 0.06, 0.07, 0.43, 1, iron, iron, v)
      }
      for (const r of [-1, 0, 1])
        box(...at(0, r * 0.18), 1.88, 0.15, 0.44, 0.51, 0x91502c, 0xc5844b, v)
      for (const y of [0.65, 0.86])
        box(...at(0, -0.25), 1.88, 0.08, y, y + 0.145, 0xb67441, 0xc5844b, v)
    }
    // Interpretations of the wooden Ofrenda a los Niños and the concrete sculpture.
    const base = (x, z) => {
      band(x, z, 1.02, 0, 1.02, 0.46, 0xac9882)
      band(x, z, 1.02, 0.46, 0, 0.47, sand)
      band(x, z, 1.95, 0.042, 1.04, 0.043, 0xd7b587)
    }
    base(-3.2, -3.2)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const pt = (k) => [
          -3.2 + sign * (0.41 + sin(k * 0.7) * 0.29),
          0.5 + k * 0.31,
          -3.2 + sign * 0.23 * cos(k * 0.7),
        ]
        bar(pt(i), pt(i + 1), 0.17, i % 2 ? 0x9a522f : 0xbb7540)
      }
      band(-3.2 + sign * 0.62, -3.2, 0.14, 3.51, 0.32, 3.8, 0xb26741, 8)
      band(-3.2 + sign * 0.62, -3.2, 0.32, 3.8, 0, 4.21, 0x904727, 8)
    }
    base(32.3, 26.6)
    for (let i = 0; i < 9; i++)
      box(32.3, 26.6, 1.69, 0.42, 0.47 + i * 0.31, 0.78 + i * 0.31, 0xdecfb6, sand, 0.37 * i)
    // The three mapped play pieces stand between Viseo and the service hut.
    for (const u of [-1.08, 1.08]) d.pole(10 + u, 0, 2.2, 0.075, 2.25, sea)
    bar([8.9, 2.24, 2.2], [11.1, 2.24, 2.2], 0.062, yellow)
    for (const x of [16, 18.4]) box(x, 9.5, 0.18, 0.18, 0, 0.41, sea)
    box(17.2, 9.5, 3.7, 0.24, 0.41, 0.55, yellow)
    for (const z of [18.98, 20.02]) {
      for (const u of [24.0, 24.76]) d.pole(u, 0, z, 0.063, 2.24, sea)
      bar([23.5, 0.1, z], [24, 2.17, z], 0.052, sea)
      bar([24.75, 1.67, z], [27.22, 0.26, z], 0.11, clay)
    }
    for (let i = 1; i <= 6; i++)
      bar([23.5 + i * 0.055, i * 0.249, 18.98], [23.5 + i * 0.055, i * 0.249, 20.02], 0.046, yellow)
    box(24.36, 19.5, 0.92, 1.02, 1.38, 1.49, leaf)
    d.quad([24.75, 1.52, 20], [27.23, 0.14, 20], [27.23, 0.14, 19], [24.75, 1.52, 19], yellow)
    for (const z of [18.89, 20.11]) bar([23.7, 2.2, z], [25, 2.2, z], 0.06, sea)
  }
  {
    const { box, label } = site('Huerto de Villa Latina', 2347.1, 1006.4, 2.43, 12)
    for (const x of [-1.14, 1.14]) box(x, 0, 0.1, 0.14, 0, 1.73, 0x774834)
    box(0, 0, 2.86, 0.12, 1, 1.8, 0x75442b)
    label('HUERTO', 0, 1.39, 0.068, 2.58, 0.55, '#287451')
  }
  {
    const { box, label } = site('Plaza Villa Latina', 2364, 1043, 2.44, 14)
    box(0, 2.13, 3.65, 0.18, 1.72, 2.62, sand)
    label('PLAZA VILLA LATINA', 0, 2.19, 2.25, 3.51, 0.65, '#135c53')
  }
  // A painted garden wall at the actual dead end. Original Guayana sunrise.
  {
    const { box, d, band, scrub } = site('Mural Calle Ciega', 2391.7, 1251.7, 1.824, 21)
    box(0, 0, 9, 0.25, 0, 3.03, 0x257b93)
    box(0, 0, 9.18, 0.34, 3.03, 3.15, sand)
    for (let i = 0; i < 20; i++) {
      const p = (j) => [-1.9 + 0.83 * cos((j * TAU) / 20), 1.98 + 0.83 * sin((j * TAU) / 20), 0.136]
      d.tri([-1.9, 1.98, 0.136], p(i), p(i + 1), yellow)
    }
    for (let i = 0; i < 28; i++) {
      const x = (i / 28 - 0.5) * 8.92,
        w = 8.92 / 28
      const y = (j) => 1.24 + 0.44 * sin(j * 0.41) + (j >= 15 && j < 23 ? 0.69 : 0)
      d.quad(
        [x, 0.13, 0.14],
        [x + w, 0.13, 0.14],
        [x + w, y(i + 1), 0.14],
        [x, y(i), 0.14],
        i > 14 && i < 23 ? 0x97423c : leaf
      )
      for (let k = 0; k < 3; k++) {
        const h = (j) => 0.3 + 0.13 * sin(j * 0.48 + k) + 0.23 * k
        d.quad(
          [x, h(i) - 0.22, 0.152],
          [x + w, h(i + 1) - 0.22, 0.152],
          [x + w, h(i + 1), 0.152],
          [x, h(i), 0.152],
          [0x164c69, 0x2fa2a0, 0xcfe5d5][k]
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.7 + i * 0.91,
        y = 2.3 + 0.24 * sin(i * 2)
      for (const side of [-1, 1])
        d.tri([x, y, 0.155], [x + side * 0.43, y + 0.2, 0.155], [x, y - 0.12, 0.155], sand)
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++) scrub(side * (4.2 + k * 0.43), 0.38, 1.5 - k * 0.15)
  }
  {
    const { tree, band } = site('Jardines de Leiria', 2410, 1270, 0, 83)
    for (const [x, z] of villaShade.slice(12)) tree(x - 2410, z - 1270, 7 + sin(x) * 2)
    band(-24.1, -4.2, 1.1, 0, 1.1, 2.08, 0x536f74)
    band(-24.1, -4.2, 1.15, 2.08, 0, 2.32, 0x355960)
  }
}
