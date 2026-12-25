// Local +Z faces the visitor. Reuse the existing landmark materials and
// sign atlas. No campus adds a frame callback, network request or light.
function buildCampuses({ site }) {
  const cream = 0xf1e5ca,
    brick = 0xb9654a,
    steel = 0x344449,
    glass = 0x345266
  function canopy(s, x, z, w, depth, h, trim) {
    s.box(x, z, w, depth, h, h + 0.28, trim, cream)
    for (const side of [-1, 1]) {
      s.box(x + side * (w / 2 - 0.55), z + depth / 2 - 0.65, 0.33, 0.34, 0, h, cream)
      s.box(x + side * (w / 2 - 0.55), z + depth / 2 - 0.65, 0.43, 0.45, 0, 0.34, 0x918a76)
    }
    s.face(x, z + depth / 2 + 0.03, w, h - 0.09, h + 0.03, 0x716450)
  }
  function fence(s, x, z, w, c) {
    s.box(x, z, w, 0.21, 0, 0.48, c)
    for (const y of [0.6, 1.96]) s.face(x, z, w, y, y + 0.08, steel)
    const count = Math.ceil(w / 0.24)
    for (let i = 0; i <= count; i++) {
      const a = x + w * (i / count - 0.5)
      if (i % 14 === 0) s.box(a, z, 0.18, 0.18, 0, 2.18, c)
      else s.face(a, z + 0.02, 0.051, 0.46, 2.07, steel)
    }
  }
  function planter(s, x, z, tree) {
    s.box(x, z, 3.8, 1.6, 0, 0.38, brick, 0x554834)
    for (let i = -2; i <= 2; i++) s.scrub(x + 0.63 * i, z, 0.94 + 0.15 * cos(i))
    if (tree) s.tree(x, z, tree, true)
  }

  // UCAB. Two carriageways enter the western opening at different angles.
  // Keep both lanes clear and set the sentry booth on the traffic island.
  {
    const s = site('Acceso UCAB', 1822.5, -72.4, -1.21, 39)
    canopy(s, 0, 0, 19.3, 6.6, 4.85, cream)
    s.box(0, 3.29, 19.4, 0.24, 4.45, 5.34, 0xe4d7bc)
    s.label('UCAB    GUAYANA', 0, 4.91, 3.44, 10.4, 0.87, '#17455c')
    for (const x of [-7.8, -6.93, -6.06]) {
      s.face(x, 3.45, 0.8, 4.5, 5.3, x === -7.8 ? 0x168359 : x === -6.93 ? 0xe7b533 : 0x2684a4)
    }
    for (const side of [-1, 1]) {
      s.box(10.75 * side, -0.5, 3.2, 0.5, 0, 3.18, brick)
      planter(s, side * 12, 1.2, 7 + side)
      for (let j = 0; j < 4; j++) s.tree(side * 14, -7 - j * 8, 7 + (j % 3), j % 2 === 1)
    }
    s.box(0, -0.6, 2.2, 9, 0, 0.18, 0xe1af42, 0xb6ad99)
    s.box(0, -0.8, 1.9, 3.1, 0.18, 1.2, brick)
    s.box(0, -0.8, 1.86, 3.04, 1.2, 2.42, glass)
    s.box(0, -0.8, 2.7, 4.1, 2.42, 2.66, cream)
    for (const x of [-0.88, 0, 0.88]) s.face(x, 0.75, 0.09, 1.18, 2.46, steel)
    for (const x of [-1.42, 1.42]) {
      s.box(x, 2, 0.25, 0.34, 0, 0.98, 0xe9af3b)
      s.bar([x, 0.98, 2], [x * 1.4, 4.1, 2], 0.09, 0xe9e9dc)
      for (let i = 1; i < 6; i += 2)
        s.face(x * (1 + i / 15), 2.11, 0.16, 0.98 + i * 0.52, 1.23 + i * 0.52, 0xc64235)
    }
  }
  {
    const s = site('Acceso sur UCAB', 1911.3, 92.8, 0.36, 29)
    canopy(s, 0, 0, 11.4, 4, 3.45, 0xeee6d7)
    s.label('UCAB', 0, 3.51, 2.05, 3.3, 0.76, '#17627b')
    for (const x of [-6.8, 6.8]) planter(s, x, 1.8, 8)
    s.flat(0, 0, 9, 12, 0.083, 0xc8bbab)
    s.flat(0, 14.6, 4.3, 17.2, 0.072, 0xd4c2a5)
    for (let i = 0; i < 9; i++) s.flat(0, 6.2 + 2 * i, 4.26, 0.052, 0.083, 0x807363)
    for (const x of [-3.9, 3.9]) for (let i = 0; i < 5; i++) s.scrub(x, 6.2 + i * 1.55, 1.09)
    for (let i = 0; i < 5; i++) s.flat(0, 3.3 + i * 0.48, 9, 0.11, 0.1, 0x8f7866)
  }
  // Brick teaching wings step along the diagonal. Stair towers face the
  // internal access road. End walls are recessed between the long galleries.
  for (const [x, z] of [
    [2102, -88.4],
    [2066.5, -65.6],
    [2042.8, -33.1],
    [2005, -11.3],
  ]) {
    const s = site('Módulo UCAB', x, z, -2.415, 36)
    s.box(0, 0, 6.4, 3.1, 0, 16.35, brick, cream)
    s.face(0, 1.57, 4.95, 0.27, 15.39, glass)
    for (let i = -2; i <= 2; i++) s.face(i * 1.19, 1.61, 0.092, 0.18, 15.45, 0x202d32)
    for (let i = 1; i <= 8; i++) {
      s.face(0, 1.64, 4.98, i * 1.89, i * 1.89 + 0.13, 0x91a0a1)
      s.face(0, 1.66, 4.92, i * 1.89 - 0.34, i * 1.89, i % 2 ? 0x577484 : 0x324d60)
    }
    s.box(0, 0, 7.04, 3.8, 16.35, 16.66, cream)
    canopy(s, 0, 2.65, 7.15, 3.8, 3.14, cream)
    for (const dx of [-5.3, 5.3]) planter(s, dx, 2.7, 0)
  }
  {
    const s = site('Primer módulo UCAB', 1939.7, -47, -1.194, 97)
    // Repeated covered walk on the parking side, interrupted at classroom doors.
    for (let i = -8; i <= 8; i++) {
      const x = i * 6.7
      s.box(x, 9.68, 0.22, 0.23, 0, 3.06, 0xbfb39f)
      if (i % 3 === 1) s.tree(x + 1.7, 12.5, 7.7)
    }
    s.box(0, 8.43, 111, 3.9, 3.06, 3.31, 0xccbfa9, 0x769188)
    s.flat(0, 8.77, 111, 4.56, 0.066, 0xcdbfa8)
  }
  // The concrete shell above the stage flares towards the upper storey.
  // An elliptical section keeps the sightline open from the grass seating.
  {
    const s = site('Aula Magna y anfiteatro UCAB', 1978.2, -55.8, 0.35, 54)
    const edge = (i, y, r) => [6.3 + r * sin(i * 0.091), y, r * 0.54 * cos(i * 0.091) - 1]
    for (let i = -12; i < 12; i++) {
      const color = i % 2 ? 0xbeb9a9 : 0xc5c0b1
      const a = edge(i, 0, 6),
        b = edge(i + 1, 0, 6),
        u = edge(i, 12.6, 10.6),
        v = edge(i + 1, 12.6, 10.6)
      s.d.quad(a, b, v, u, color)
      for (let j = 1; j < 5; j++) {
        const y = j * 2.52,
          r = 6.025 + j * 0.92
        s.d.quad(
          edge(i, y, r),
          edge(i + 1, y, r),
          edge(i + 1, y + 0.043, r + 0.016),
          edge(i, y + 0.043, r + 0.016),
          0xa39a8b
        )
      }
      s.d.tri(u, v, [6.3, 12.6, -4], 0xe9e2d4)
      if ([2, 3, 4, 7, 8, 9, 14, 15, 16, 19, 20, 21].includes(i + 12))
        s.d.quad(
          edge(i, 9.1, 9.48),
          edge(i + 1, 9.1, 9.48),
          edge(i + 1, 10.6, 10.04),
          edge(i, 10.6, 10.04),
          steel
        )
    }
    s.flat(0, 5.2, 31, 9.2, 0.086, 0xb4a28a)
    s.box(4, 5.2, 16, 5.4, 0.08, 0.39, 0x9e8774, cream)
    for (const dx of [-9, -4, 14]) {
      s.box(dx, 5, 0.31, 0.32, 0, 3.7, cream)
      s.box(dx, 2.1, 0.26, 6.3, 3.47, 3.72, cream)
    }
    s.box(-6.5, 5, 5.4, 0.28, 3.45, 3.72, cream)
    for (let i = -8; i <= 8; i++) s.flat(i * 1.74, 9.06, 1.49, 1.6, 0.09, 0xd7cbb5)
    // Stepped amphitheatre around the central lawn, with an aisle each side.
    const point = (i, r, h) => [r * sin(i * 0.093), h, 5 + 0.77 * r * cos(i * 0.093)]
    for (let j = 0; j < 5; j++)
      for (let i = -13; i < 13; i++) {
        if (i === -9 || i === 8 || (i >= -1 && i <= 1)) continue
        const r = 14.3 + j * 0.98,
          h = 0.21 + j * 0.23
        s.d.quad(point(i, r, 0), point(i + 1, r, 0), point(i + 1, r, h), point(i, r, h), 0x96796a)
        s.d.quad(
          point(i, r, h),
          point(i + 1, r, h),
          point(i + 1, r + 0.96, h),
          point(i, r + 0.96, h),
          0xcbad94
        )
      }
    for (const x of [-11.5, 12.5]) s.tree(x, 8.8, 7.45, true)
    // Raised white UCAB letters laid into the grass, readable from the air.
    const glyphs = ['101101101101111', '111100100100111', '010101111101101', '110101110101110']
    glyphs.forEach((glyph, k) => {
      for (let i = 0; i < 15; i++)
        if (glyph[i] === '1')
          s.box(
            (k * 4 + (i % 3) - 7) * 0.72,
            11.4 + 0.58 * Math.floor(i / 3),
            0.736,
            0.59,
            0.07,
            0.16,
            cream
          )
    })
  }
  buildSportsCourts(site)
  buildSchools(site, canopy, fence, planter)
  iberoSports(site)
  for (const [x, z] of [
    [1571.4, 392.1],
    [1595.6, 445.7],
  ]) {
    const s = site('Residencias Loefling Plaza', x, z, -1.03, 63)
    for (const [y, w, l] of [
      [48.3, 36, 13],
      [51.64, 24, 10],
    ]) {
      s.box(0, 0, w, l, y - 0.43, y + 2.68, 0xa85a43, 0xd2b5a2)
      s.box(0, 0, w + 1.3, l + 1.4, y + 2.68, y + 3.04, 0xc79a7c, 0xf1d8bb)
      for (const side of [-1, 1]) s.face(0, side * (l / 2 + 0.05), w - 4, y + 0.51, y + 2.16, glass)
      for (let i = -w / 2 + 2; i < w / 2; i += 2.75)
        s.face(i, l / 2 + 0.1, 0.37, y + 0.48, y + 2.2, brick)
    }
    canopy(s, 0, 9.1, 8.8, 5.3, 3.36, brick)
    for (const dx of [-15, -7, 8, 16]) planter(s, dx, 11.5, 6 + sin(dx))
  }
}

const padelCenters = [
  [2133.14, -263.75],
  [2146.52, -265.46],
]
function buildSportsCourts(site) {
  const steel = 0x243941,
    white = 0xf1efe3
  const s = site('Pádel UCAB', 2133.14, -263.75, 0.127, 42)
  s.flat(6.75, 0, 29, 24.6, 0.073, 0xc0ab91)
  for (const x of [0, 13.49]) {
    s.flat(x, 0, 10, 20, 0.095, 0x25859c)
    for (const side of [-1, 1]) {
      s.flat(x, side * 6.95, 10, 0.09, 0.12, white)
      s.flat(x, side * 3.5, 0.082, 7, 0.12, white)
      for (const i of [-5, -2.5, 0, 2.5, 5]) s.box(x + i, side * 10, 0.105, 0.105, 0, 3.95, steel)
      for (const z of [-8, -6, -4, -2, 2, 4, 6, 8])
        s.box(x + side * 5, z, 0.11, 0.11, 0.08, Math.abs(z) > 5 ? 4 : 3.12, steel)
      for (const y of [0.21, 2.97, 3.96]) {
        s.face(x, side * 10, 10.15, y, y + 0.087, steel)
        for (const d of [-1, 1]) {
          s.bar([x + side * 5, y, d * (y > 3 ? 6 : 2)], [x + side * 5, y, d * 10], 0.05, steel)
        }
      }
      for (let i = 0; i <= 40; i++) s.face(x - 5 + i / 4, side * 10, 0.026, 3, 4, steel)
      for (const y of [3.25, 3.5, 3.75]) s.face(x, side * 10, 10, y, y + 0.025, steel)
      // Narrow diagonal highlights on clear panels leave the court visible.
      for (let i = -4; i < 5; i += 2.5)
        s.d.quad(
          [x + i, 0.25, side * 10],
          [x + i + 0.1, 0.25, side * 10],
          [x + i + 0.68, 2.98, side * 10],
          [x + i + 0.59, 2.98, side * 10],
          0x92babb
        )
      for (const z of [-6, 6]) {
        s.box(x + side * 5, z, 0.15, 0.15, 4, 6, steel)
        s.box(x + side * 5, z, 0.37, 1.23, 5.94, 6.26, 0xcdd4d2)
      }
      s.box(x + side * 5, 0, 0.12, 0.12, 0, 1.17, steel)
    }
    for (let i = 1; i <= 9; i++) s.face(x, 0, 10, i * 0.099, i * 0.099 + 0.028, steel)
    s.face(x, 0, 10, 0.97, 1.06, white)
  }
  s.box(6.75, 10, 3.1, 0.2, 0, 1.16, steel)
  s.label('PÁDEL', 6.75, 0.64, 10.12, 2.91, 0.73, '#1d5756')
  // Posts and open nets sit on the end lines of all three mapped pitches.
  for (const [, kind, sport, p] of grounds.ucab.features) {
    if (kind !== 'pitch' || sport !== 'soccer' || p.length !== 10) continue
    const span = hyp(p[2] - p[0], p[3] - p[1]),
      depth = hyp(p[6] - p[0], p[7] - p[1])
    const a = span < depth ? 0 : 2
    const pitch = site(
      'Fútbol UCAB',
      (p[0] + p[4]) / 2,
      (p[1] + p[5]) / 2,
      atan2(p[a + 1] - p[a + 3], p[a + 2] - p[a]),
      Math.max(span, depth) * 0.6
    )
    const w = Math.min(span, depth) > 40 ? 7.32 : 3.7,
      h = w > 5 ? 2.44 : 2
    for (const side of [-1, 1]) {
      const z = (side * Math.max(span, depth)) / 2
      for (const x of [-w / 2, w / 2]) pitch.box(x, z, 0.14, 0.14, 0, h, white)
      pitch.box(0, z, w + 0.14, 0.14, h, h + 0.14, white)
      for (let i = -8; i <= 8; i++)
        pitch.bar([(w * i) / 16, h, z], [(w * i) / 16, 0, z + side * 1.35], 0.019, 0xd8d5bb)
    }
  }
}

function buildSchools(site, canopy, fence, planter) {
  const cream = 0xf1e7cf,
    blue = 0x335a85,
    red = 0xb44635,
    metal = 0x2c3f49
  // Los Próceres, Los Olivos. Recessed entry and a low green gallery on
  // the right side of the forecourt, as seen from the parking spaces.
  {
    const s = site('Los Próceres', 1268.5, 1101.5, -0.476, 78)
    s.flat(6, 19.2, 29.2, 38.4, 0.069, 0x968f81)
    s.flat(6, 4, 29.4, 8, 0.08, 0xc6b9a2)
    for (let i = -2; i <= 5; i++) s.flat(i * 3.48, 21.2, 0.14, 7.8, 0.09, 0xf8d67c)
    for (const x of [-6.2, 5.68, 10.7, 15.7]) {
      s.box(x, 8, 4.85, 0.29, 0.09, 0.28, 0xeab141)
      planter(s, x, 5.1, x > 9 ? 6.1 : 3.9)
    }
    for (let i = -2; i <= 4; i++) s.box(i * 3.48, 17, 1.43, 0.2, 0.09, 0.21, 0xdca33d)
    canopy(s, 0, 3.1, 9.3, 5.8, 3.28, 0xb6c396)
    s.box(0, 6, 9.4, 0.35, 3.33, 4.15, 0xbaca9d)
    s.label('COLEGIO LOS PRÓCERES', 0, 3.77, 6.2, 8.95, 0.74, '#b6c697', '#243c4c')
    for (const x of [-3.2, -2.35, 2.35, 3.2]) s.box(x, 5.22, 0.42, 0.46, 0, 3.26, 0xe1bd72)
    s.face(0, 1.38, 6.6, 0.09, 3.18, 0x2e393a)
    for (let i = -3; i <= 3; i++) s.face(i, 1.41, 0.073, 0.12, 3.18, metal)
    for (let i = 0; i < 3; i++)
      s.box(0, 6.61 + i * 0.41, 6.1, 0.42, 0.08, 0.53 - 0.14 * i, 0xb9957a, 0xd2bf9f)
    for (const x of [-5.9, 6.3, 10.4, 14.5]) fence(s, x, 6.4, 3.82, 0x829977)
    s.box(18.1, 11, 4.25, 22, 3.03, 3.32, 0x9cad8b)
    for (let i = 1; i < 22; i += 4) s.box(16.1, i, 0.18, 0.18, 0, 3.03, cream)
    s.tree(13, 9.4, 8.4)
    for (const x of [-19, 16]) s.tree(x, 35, 8.5)
    fence(s, -13.2, 39, 16.8, cream)
    fence(s, 13.2, 39, 16.8, cream)
    for (const x of [-5.2, 5.2]) s.box(x, 39, 0.55, 0.55, 0, 3.1, red)
  }
  {
    // OSM 1460798189. Local z=0 follows the 58 m south wall. The roof
    // remains continuous over the two-storey assembly hall.
    const s = site('Colegio Iberoamericano', -602, -268.1, 0.345, 79)
    const green = 0x16745a,
      glass = 0x345266,
      white = 0xf5f2e7,
      sand = 0xd7b58b,
      tile = 0xd6ddd9
    s.flat(0, 8, 50, 15, 0.083, 0xc3b9a6)
    canopy(s, 0, 3.9, 13, 7, 3.4, green)
    s.box(0, 7.3, 13.04, 0.4, 3.09, 4.17, green)
    s.label('COLEGIO IBEROAMERICANO', 0, 3.65, 7.54, 12.2, 0.94, '#135a4b')
    s.flat(0, -14, 31, 32, 0.096, 0xb9aa95)
    for (let j = 0; j < 25; j++) s.flat(0, -j * 1.2, 30, 0.026, 0.106, 0x83786b)
    for (let j = -12; j <= 12; j++) s.flat(j * 1.2, -15, 0.024, 30, 0.107, 0x897e71)
    // A shaded entrance leads to the light well and galleries.
    for (const side of [-1, 1]) {
      fence(s, side * 15.6, 12.2, 19, cream)
      s.box(side * 6.1, 12.2, 0.65, 0.64, 0, 2.84, green)
      for (const k of [10, 18]) planter(s, side * k, 9, k === 10 ? 6.5 : 8)
      s.box(side * 15, 3, 19, 5.95, 3.13, 3.37, sand)
      for (const k of [7, 13, 19, 24]) s.box(side * k, 5.7, 0.31, 0.31, 0, 3.17, green)
      s.box(side * 2.93, -3.4, 0.26, 7.2, 0, 3.3, tile)
      s.box(side * 9, -7, 12.4, 0.3, 0, 6.6, tile)
      for (let i = 0; i < 10; i++) s.face(side * (3.04 + i * 0.27), 0.23, 0.076, 0, 3.18, white)
      for (const h of [0.28, 1.4, 3.06]) s.face(side * 4.25, 0.24, 2.68, h, h + 0.105, white)
      s.box(side * 15, -18.5, 0.28, 23, 0, 6.6, tile)
      s.box(side * 12.8, -18.5, 4.6, 23, 3.06, 3.32, white)
      s.box(side * 10.55, -18.5, 0.24, 23, 3.3, 4.31, sand)
      for (let k = 0; k < 5; k++) {
        const z = -7.2 - k * 5.6
        s.box(side * 10.55, z, 0.31, 0.31, 0, 6.45, green)
        if (k === 4) continue
        for (const y of [0, 3.3]) {
          s.box(side * 14.8, z - 2.8, 0.07, 5.36, y + 2.19, y + 2.88, glass)
          for (let j = 0; j < 6; j++)
            s.box(side * 14.74, z - 0.22 - j * 1.03, 0.08, 0.06, y + 2.18, y + 2.9, white)
          s.box(side * 14.77, z - 1, 0.1, 1.38, y + 0.09, y + 2.2, glass)
          for (let j = 0; j <= 6; j++)
            s.box(side * 14.66, z - 0.31 - j * 0.23, 0.09, 0.082, y + 0.09, y + 2.22, white)
          s.box(side * 14.63, z - 1, 0.08, 1.43, y + 1.13, y + 1.22, white)
        }
        for (let j = 0; j < 6; j++)
          s.box(side * 10.41, z - 0.64 - j * 0.9, 0.04, 0.026, 3.31, 4.28, 0xb69a79)
      }
      // The tiled planter rims double as benches at the book fair.
      for (const z of [-12, -20]) {
        s.box(side * 9.32, z, 1.55, 5.8, 0, 0.84, white, 0x574636)
        s.box(side * 8.31, z, 0.58, 5.8, 0.4, 0.54, cream)
        for (let j = -3; j <= 3; j++) s.scrub(side * 9.32, z + j * 0.78, 1.47 + 0.15 * cos(j))
      }
      for (let j = 0; j < 18; j++) {
        s.box(side * 10.75, -22.9 - j * 0.35, 2.8, 0.36, 0, 0.28 + j * 0.18, 0xa7b4a0, 0xc5cab5)
      }
      for (const x of [9.32, 12.18])
        s.bar([side * x, 1.16, -22.8], [side * x, 4.21, -28.87], 0.062, green)
    }
    s.box(0, -3.5, 6.05, 7.35, 3.15, 3.32, white)
    s.box(0, -30, 30, 0.28, 0, 6.58, tile)
    s.box(0, -27.97, 15.8, 3.9, 0.09, 0.78, 0x65513c, 0xab7352)
    s.box(0, -29.66, 15.7, 0.22, 0.78, 4.22, 0x1c366e)
    s.label('FERIA DEL LIBRO', 0, 3, -29.48, 8, 0.87, '#1c366e', '#ffe295')
    s.label('IBEROAMERICANO', 0, 1.99, -29.48, 6, 0.59, '#1c366e')
    for (let j = -6; j <= 6; j++) {
      s.windows(j * 2.16, -29.81, 2.01, 4.56, 5.89, glass, 2, 1)
      if (Math.abs(j) > 4) s.box(j * 1.07, -29.42, 0.8, 0.19, 0.8, 4.22, j % 2 ? 0xede3d5 : 0xe1d2bd)
    }
    // Book fair displays flank a clear central aisle.
    const covers = [0xc44736, 0xdba639, 0x208790, 0x365183, 0xbf6a8b, 0x60954d]
    for (const x of [-5, 5]) {
      s.box(x, -17, 1.25, 6.8, 0.1, 0.88, 0xded6b9, white)
      for (let j = 0; j < 17; j++) {
        for (const side of [-1, 1]) {
          const y = 0.91 + 0.036 * ((j + side + 3) % 4)
          const z = -20.1 + j * 0.39
          s.box(x + side * 0.31, z, 0.435, 0.314, 0.88, y, cream)
          s.flat(x + side * 0.31, z, 0.45, 0.32, y + 0.005, covers[(j * 5 + side + 6) % 6])
          s.flat(x + side * 0.31, z - 0.07, 0.31, 0.05, y + 0.01, white)
        }
      }
    }
    s.box(0, -18.45, 30, 23, 6.27, 6.4, white)
    for (let j = 0; j < 5; j++) {
      const z = -7.2 - j * 5.6
      s.box(0, z, 21, 0.19, 6.02, 6.27, green)
      for (const x of [-6, 0, 6]) s.flat(x, z - 1.5, 2.41, 0.32, 6.24, 0xfff6cb)
    }
  }
  {
    const s = site('Gonzalo Méndez I', 317.6, -1699, 0.64, 62)
    s.flat(0, 10, 26, 19.75, 0.064, 0xcabca3)
    canopy(s, 0, 3.3, 12.4, 5, 3.24, blue)
    s.label('GONZALO MÉNDEZ  I', 0, 3.36, 5.9, 9.38, 0.89, '#265179')
    for (const side of [-1, 1]) {
      planter(s, side * 8.4, 6.8, 6.7)
      fence(s, side * 10, 12, 10, cream)
    }
    s.box(-9, 17, 2.2, 2.2, 0, 0.39, 0xb49671)
    s.box(-9, 17, 0.93, 0.93, 0.39, 1.34, 0x785a47)
    s.band(-9, 17, 0.46, 1.34, 0.26, 2.03, 0x473b2f)
    s.band(-9, 17, 0.26, 2.03, 0, 2.38, 0x564334)
  }
  {
    const s = site('Gonzalo Méndez II', 679, 369.3, -2.737, 54)
    s.box(0, 1.14, 16, 3, 0, 5.65, 0xe4ac75)
    s.box(-4.7, 0.62, 4.8, 4.8, 0, 7.59, 0xe6a267)
    s.box(-4.7, 0.62, 5.4, 5.2, 7.59, 7.88, blue)
    s.face(-4.7, 3.05, 2.72, 5.89, 7.47, blue)
    for (let j = -3; j <= 3; j++) s.face(-4.7 + j * 0.37, 3.07, 0.055, 5.89, 7.47, cream)
    s.face(1.3, 2.7, 9.14, 0, 3.56, 0x66473d)
    s.box(1.3, 2.88, 10.58, 0.74, 3.68, 4.08, blue)
    s.box(1.4, 2.69, 10.6, 0.22, 4.36, 5.37, 0x984a3c)
    for (let i = -16; i <= 16; i++) s.face(1.3 + i * 0.277, 2.83, 0.067, 0.7, 3.6, cream)
    s.label('GONZALO MÉNDEZ  II', 2.92, 4.92, 2.86, 7.2, 0.81, '#994a3b', '#fff2c9')
    for (let i = 0; i < 5; i++)
      s.box(1.28, 3.04 + i * 0.42, 10, 0.44, 0, 0.77 - 0.15 * i, 0x8c5141, 0xc58265)
    for (const x of [-13, 12]) fence(s, x, 2, 9.4, 0xe2a56f)
    s.bar([1.22, 1.65, 2.99], [1.22, 0.98, 5.04], 0.044, blue)
    for (const z of [3, 4.95]) s.bar([1.22, 0, z], [1.22, z < 4 ? 1.65 : 0.98, z], 0.041, blue)
    for (let i = 0; i < 16; i++) {
      const p = (t) => [-1.46 + 0.32 * cos((t * TAU) / 16), 4.89 + 0.32 * sin((t * TAU) / 16), 2.89]
      s.d.tri(p(i), p(i + 1), [-1.46, 4.89, 2.89], 0xeebc60)
    }
    planter(s, 7.2, 5.1, 9.36)
    planter(s, -10.5, 3.6, 5.6)
  }
  // A pair of continuous barrel vaults. Share each rib between roof strips.
  {
    const s = site('Gimnasio Gonzalo Méndez', 746, 390, 0.52, 48)
    s.flat(0, 0, 36.3, 24.1, 0.09, 0x61879c)
    for (const x of [-8.85, 8.85]) {
      s.flat(x, 0, 15.2, 21.9, 0.11, 0x38748a)
      for (const z of [-10, 0, 10]) s.flat(x, z, 14, 0.075, 0.13, cream)
      for (const k of [-7, 7]) s.flat(x + k, 0, 0.08, 20, 0.13, cream)
      const arc = (i, z, r = 1) => [
        x + r * 8.85 * cos((i * Math.PI) / 18),
        4.45 + r * 4.5 * sin((i * Math.PI) / 18),
        z,
      ]
      for (let i = 0; i < 18; i++) {
        s.d.quad(
          arc(i, -12),
          arc(i + 1, -12),
          arc(i + 1, 12),
          arc(i, 12),
          i % 2 ? 0x507fa5 : 0x608bad
        )
        for (const z of [-12, 12]) {
          s.bar(arc(i, z), arc(i + 1, z), 0.128, cream)
          s.bar(arc(i, z, 0.84), arc(i + 1, z, 0.84), 0.09, metal)
          s.bar(arc(i, z, 0.84), arc(i + 1, z), 0.063, cream)
        }
      }
    }
    for (const x of [-17.65, 0, 17.65])
      for (let z = -12; z <= 12; z += 6) s.box(x, z, 0.29, 0.29, 0, 4.53, blue)
    s.box(0, 12.04, 35.9, 0.35, 0, 0.79, blue, cream)
  }
  {
    const s = site('Piscina Gonzalo Méndez', 722, 412, 0.52, 26)
    s.flat(0, 0, 13.5, 21.2, 0.092, cream)
    s.flat(0, 0, 10.2, 18.4, 0.121, 0x2fa7c4)
    for (let i = -2; i <= 2; i++) {
      s.flat(i * 2, 0, 0.12, 16.3, 0.126, 0x236685)
      for (const z of [-8, 8]) s.flat(i * 2, z, 0.96, 0.14, 0.13, 0x236685)
    }
    for (let i = -1; i <= 2; i++) s.flat(i * 2 - 1, 0, 0.08, 18.4, 0.139, 0xf4edc9)
    for (let j = 0; j < 3; j++) s.box(6.2 + j * 0.58, 0, 0.57, 16, 0, 0.3 * (j + 1), red, cream)
  }
}

// Rotate an offset back into the site's local frame. The entrance lanes and
// side openings remain traversable. Court glazing and pool water are solid.
function campusBarrier(x, z, r) {
  if (x > -830 && x < -620 && z > -458 && z < -238) {
    const [u, v] = frame(-602, -268.1, 0.345)
    if (
      r > 0.65 &&
      ((u < -65.3 + r && u > -191 - r && v > -121 - r && v < -46 + r) ||
        (u > -61 - r && u < -22 + r && v > -196 - r && v < -154 + r))
    )
      return true
    if (
      (Math.abs(v + 120) < r + 0.14 && u > -190 - r && u < -72 + r) ||
      (Math.abs(u + 190) < r + 0.13 && v > -120 - r && v < -48 + r) ||
      (Math.abs(u + 72) < r + 0.11 && v > -120 - r && v < -48 + r && Math.abs(v + 78) > 4 - r)
    )
      return true
  }
  if (x < -670 || x > 2170 || z < -1735 || z > 1170) return false
  function frame(cx, cz, yaw) {
    const a = x - cx,
      b = z - cz
    return [a * cos(yaw) - b * sin(yaw), a * sin(yaw) + b * cos(yaw)]
  }
  if (x > 2119 && z < -242 && z > -285) {
    for (const [cx, cz] of padelCenters) {
      const [u, v] = frame(cx, cz, 0.127),
        a = Math.abs(u),
        b = Math.abs(v)
      if (
        a < 5.13 + r &&
        b < 10.13 + r &&
        (b > 9.92 - r || b < 0.07 + r || (a > 4.91 - r && b > 1.9 - r))
      )
        return true
    }
  }
  if (x > 1800 && x < 1840 && z > -90 && z < -51) {
    const [u, v] = frame(1822.5, -72.4, -1.21)
    return Math.abs(u) < 1.1 + r && Math.abs(v + 0.6) < 4.5 + r
  }
  if (x > 700 && x < 747 && z > 390 && z < 438) {
    const [u, v] = frame(722, 412, 0.52)
    return Math.abs(u) < 5.1 + r && Math.abs(v) < 9.2 + r
  }
  if (x > 650 && x < 699 && z > 349 && z < 386) {
    const [u, v] = frame(679, 369.3, -2.737)
    return (
      (Math.abs(u) < 8 + r && v > -0.4 - r && v < 2.7 + r) ||
      (Math.abs(v - 2) < 0.11 + r && Math.abs(u) > 8 - r && Math.abs(u) < 17.7 + r)
    )
  }
  if (x > 291 && x < 354 && z > -1710 && z < -1665) {
    const [u, v] = frame(317.6, -1699, 0.64)
    return Math.abs(v - 12) < 0.11 + r && Math.abs(u) < 15 + r && Math.abs(u) > 5 - r
  }
  if (x > 1190 && x < 1328 && z > 1090) {
    const [u, v] = frame(1268.5, 1101.5, -0.476)
    return Math.abs(v - 39) < 0.11 + r && Math.abs(u) < 21.6 + r && Math.abs(u) > 4.8 - r
  }
  if (x < -550 && z > -290 && z < -210) {
    const [u, v] = frame(-602, -268.1, 0.345)
    return Math.abs(v - 12.2) < 0.11 + r && Math.abs(u) < 25.1 + r && Math.abs(u) > 6.1 - r
  }
  return false
}

// Coordinates in metres in the school's frame. Keep all three pitches and
// the pickup walk in one static batch, centred on the sports grounds.
function iberoSports(site) {
  const s = site('Deportes · Iberoamericano', -733.69, -327.03, 0.345, 135)
  const white = 0xfff9df,
    green = 0x11624f,
    steel = 0x42595a,
    yellow = 0xffc345
  const flat = (x, z, w, l, h, c) => s.flat(x + 104, z + 100, w, l, h, c)
  const box = (x, z, w, l, b, t, c) => s.box(x + 104, z + 100, w, l, b, t, c)
  const line = (x, z, u, v, h = 0.153, c = white, width = 0.14) =>
    s.bar([x + 104, h, z + 100], [u + 104, h, v + 100], width / 2, c)
  function arc(x, z, r, start = 0, end = Math.PI * 2, h = 0.155, c = white, w = 0.125) {
    const n = Math.ceil((end - start) * 5)
    for (let i = 0; i < n; i++) {
      const a = start + ((end - start) * i) / n,
        b = start + ((end - start) * (i + 1)) / n
      line(x + r * cos(a), z + r * sin(a), x + r * cos(b), z + r * sin(b), h, c, w)
    }
  }
  function markings(x, z, w, l) {
    for (const k of [-1, 1]) {
      flat(x + (k * w) / 2, z, 0.14, l, 0.15, white)
      flat(x, z + (k * l) / 2, w, 0.14, 0.15, white)
    }
    flat(x, z, 0.14, l, 0.15, white)
  }
  function goal(x, z, k, w, h) {
    for (const side of [-1, 1]) {
      box(x, z + (side * w) / 2, 0.13, 0.13, 0, h, white)
      box(x + k * 0.7, z + (side * w) / 2, 1.4, 0.09, 0.15, 0.23, white)
      s.bar(
        [104 + x, h, 100 + z + (side * w) / 2],
        [104 + x + k * 1.4, 0.17, 100 + z + (side * w) / 2],
        0.04,
        white
      )
    }
    box(x, z, 0.14, w + 0.14, h, h + 0.13, white)
    for (let i = 1; i < 12; i++) {
      const a = 100 + z + w * (i / 12 - 0.5)
      s.bar([104 + x, h, a], [104 + x + k * 1.4, 0.17, a], 0.013, white)
    }
    for (let i = 1; i < 6; i++)
      line(
        x + (k * 1.4 * i) / 6,
        z - w / 2,
        x + (k * 1.4 * i) / 6,
        z + w / 2,
        h - ((h - 0.17) * i) / 6,
        white,
        0.025
      )
  }
  // Long grass pitch, white perimeter wall and lattice floodlights.
  for (let i = 0; i < 18; i++)
    flat(-188.4 + (i + 0.5) * 6.4, -84, 6.4, 66.4, 0.12, i % 2 ? 0x76a34b : 0x689642)
  markings(-130.8, -84, 105, 63)
  arc(-130.8, -84, 9.15)
  flat(-130.8, -84, 0.46, 0.46, 0.16, white)
  for (const k of [-1, 1]) {
    const x = -130.8 + 52.5 * k
    goal(x, -84, k, 7.32, 2.44)
    for (const [depth, width] of [
      [16.5, 40.32],
      [5.5, 18.32],
    ]) {
      flat(x - depth * k, -84, 0.14, width, 0.15, white)
      for (const j of [-1, 1])
        flat(x - (k * depth) / 2, -84 + (j * width) / 2, depth, 0.14, 0.15, white)
    }
    const a = k === 1 ? Math.PI : 0
    arc(x - 11 * k, -84, 9.15, a - 0.92, a + 0.92)
    flat(x - 11 * k, -84, 0.35, 0.35, 0.15, white)
    for (const j of [-1, 1]) {
      const u = -130.8 + 47 * k,
        v = -84 + 34.6 * j
      for (const d of [-1, 1]) box(u + d * 0.39, v, 0.105, 0.14, 0, 15, steel)
      for (let i = 0; i < 15; i++)
        s.bar(
          [104 + u + 0.39 * (-1) ** i, i, 100 + v],
          [104 + u - 0.39 * (-1) ** i, i + 1, 100 + v],
          0.046,
          steel
        )
      box(u, v, 3.3, 0.36, 14, 15.7, steel)
      for (let i = -2; i <= 2; i++)
        for (const y of [14.15, 14.9]) box(u + i * 0.62, v, 0.48, 0.44, y, y + 0.57, white)
    }
  }
  box(-190, -84, 0.25, 71, 0, 2.1, 0xdddcca)
  box(-131, -120, 118, 0.28, 0, 1.97, 0xdddcca)
  for (const [z, l] of [
    [-101, 38],
    [-61, 26],
  ]) {
    box(-72, z, 0.22, l, 0, 0.56, green)
    box(-72, z, 0.1, l, 1.96, 2.04, steel)
    for (let i = 0; i <= l; i += 2) box(-72, z - l / 2 + i, 0.12, 0.12, 0.55, 2.05, steel)
  }
  // Two adjoining multi-use courts with futsal goals under the backboards.
  for (const z of [-164.7, -185]) {
    const x = z === -185 ? -39.8 : -39.4
    flat(x, z, 32, 20, 0.12, 0xb56645)
    flat(x, z, 28, 15, 0.13, 0x438e89)
    markings(x, z, 28, 15)
    arc(x, z, 1.8)
    for (const k of [-1, 1]) {
      const u = x + 14 * k
      flat(u - k * 2.9, z, 5.8, 4.9, 0.14, 0x28637a)
      for (const j of [-1, 1]) flat(u - k * 2.9, z + j * 2.45, 5.8, 0.12, 0.15, white)
      flat(u - k * 5.8, z, 0.12, 4.9, 0.15, white)
      arc(u - k * 5.8, z, 1.8)
      const a = k === 1 ? Math.PI : 0
      arc(u - k * 1.55, z, 6.75, a - 1.8, a + 1.8)
      goal(u, z, k, 3, 2)
      box(u + k * 1.55, z, 0.2, 0.2, 0, 3.6, green)
      box(u + k * 0.2, z, 2.8, 0.19, 3.41, 3.57, green)
      box(u - k * 1.2, z, 0.1, 1.8, 2.92, 4.01, white)
      box(u - k * 1.27, z, 0.06, 0.6, 3.06, 3.54, green)
      box(u - k * 1.31, z, 0.05, 0.49, 3.12, 3.48, white)
      arc(u - k * 1.54, z, 0.24, 0, Math.PI * 2, 3.05, 0xe34119, 0.053)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        s.bar(
          [104 + u - k * 1.54 + 0.23 * cos(a), 3.04, z + 100 + 0.23 * sin(a)],
          [104 + u - k * 1.54 + 0.14 * cos(a + 0.6), 2.69, z + 100 + 0.14 * sin(a + 0.6)],
          0.014,
          white
        )
      }
    }
    box(-59, z, 2.6, 9, 3, 3.2, green)
    for (const j of [-1, 1]) box(-60, z + j * 4, 0.15, 0.15, 0, 3, steel)
    box(-59.6, z, 0.53, 7, 0.18, 0.61, 0xe1d3b9)
    s.label(z === -185 ? 'CANCHA B' : 'CANCHA A', 45, 2.86, z + 104.56, 2.6, 0.6, '#145945')
  }
  // North parking aisle to Los Raudales, with a branch to the school drive.
  flat(-62, -81, 6.4, 122, 0.09, 0x676867)
  flat(-72, -142, 26, 6, 0.09, 0x676867)
  flat(-48, -62, 28, 6.4, 0.09, 0x676867)
  for (const z of [-126, -106, -84, -66, -34]) {
    flat(-62, z, 0.29, 3, 0.12, white)
    for (const k of [-1, 1]) line(-62, z + 1.52, -62 + k * 0.91, z + 0.3, 0.13, white, 0.29)
  }
  flat(-68.7, -101, 6.6, 110, 0.12, 0xd4c4a7)
  flat(-60, -154, 20, 4, 0.125, 0xd4c4a7)
  flat(-39, -28, 3, 43, 0.12, 0xd4c4a7)
  flat(-39, -1, 3, 9, 0.12, 0xd4c4a7)
  flat(-38, 2, 4, 3, 0.13, 0xd4c4a7)
  flat(-49, -48, 20, 3, 0.13, 0xd4c4a7)
  flat(-14.5, 2, 29, 3, 0.13, 0xd4c4a7)
  for (let i = 0; i < 26; i++) flat(-65.35, -129 + i * 3, 0.33, 3, 0.14, i % 2 ? white : yellow)
  for (const [x, z] of [
    [-62, -48],
    [-33, 2],
  ])
    for (let i = -3; i <= 3; i++) flat(x + i * 0.86, z, 0.46, 3, 0.16, white)
  for (let i = -3; i <= 3; i++) flat(-39, -7 + i * 0.78, 3, 0.4, 0.16, white)
  for (const z of [-112, -94, -65]) {
    box(-69, z, 5.8, 13, 3.25, 3.48, green)
    for (const k of [-1, 1]) {
      box(-71, z + k * 5.9, 0.2, 0.2, 0, 3.25, green)
      box(-66.6, z + k * 5.9, 0.2, 0.2, 0, 3.25, green)
      box(-70.8, z + k * 2.5, 0.54, 4, 0.12, 0.58, 0xf4dcac)
    }
  }
  for (const [z, text] of [
    [-118, 'RECOGIDA'],
    [-71, 'PRIMARIA'],
  ]) {
    box(-69, z, 5.8, 0.22, 2.63, 3.47, green)
    s.label(text, 35, 3.05, z + 99.86, 5.4, 0.76, '#145945')
    s.label(text, 35, 3.05, z + 100.14, 5.4, 0.76, '#145945')
  }
  for (let i = 0; i < 5; i++) {
    box(-45 - i * 3.2, -49.35, 0.17, 0.17, 0, 2.92, green)
    box(-45 - i * 3.2, -48, 3.22, 3.4, 2.92, 3.14, green)
  }
}
