// Public entrances and features that project beyond a mapped footprint.
// Local +z points toward the street. Heights are estimates in metres.
function buildCityEntrances({ site }) {
  const white = 0xf2eee4,
    stone = 0xc3b7a4,
    shadow = 0x272e37,
    metal = 0x666463
  {
    const { box, label, windows, d } = site(41, -790, 2.4, -2.803)
    box(0, 1, 22, 0.82, 6, 23, 0xe2ded3)
    windows(0, 1.42, 20, 6.14, 10, 0x82939a, 11, 2)
    label('Traki', 0, 16.4, 1.48, 18, 6.7, null, '#a51f35', 'bold italic')
    for (const s of [-1, 1]) d.pole(s * 10.4, 0, 1.58, 0.08, 21.4, 0x777772)
  }
  {
    const { box, label, d, windows, face, bar } = site(43, 743.7, 1088, -1.535)
    box(0, 1.1, 32, 2.4, 3.43, 4.38, 0xaba195)
    for (let i = -3; i <= 3; i++) d.pole(i * 5, 0, 1.96, 0.29, 3.55, 0xcebc95)
    box(0, 1.91, 30, 0.7, 4.37, 4.94, 0xbdbab4)
    label('C.C. LA CHURUATA', 0, 4.24, 2.35, 7.8, 1.35, '#d3d3ce', '#5a3132')
    for (let i = -4; i <= 4; i++) {
      const x = i * 3.4
      face(x, 2.23, 3.31, 4.98, 6.97, [0x4a464b, 0x47404c, 0x384452][(i + 6) % 3])
      for (let j = 0; j < 5; j++) box(x - 1.7 + j * 0.68, 2.28, 0.061, 0.09, 4.93, 6.92, 0xc2c1b9)
      for (const y of [5.1, 5.82, 6.71]) bar([x - 1.7, y, 2.29], [x + 1.7, y, 2.29], 0.034, 0xadb0ab)
      box(x, 1.95, 3.32, 0.68, 6.96, 9.17, 0xbdbab4)
      if (i % 2 === 0) box(x, 2.09, 0.46, 0.52, 9.22, 9.57, shadow)
      box(x, 1.94, 0.16, 0.27, 3.21, 3.44, white)
    }
    windows(0.5, 1.72, 8.36, 0.11, 3.19, 0x282222, 4, 1)
    box(-4, 1.83, 3, 0.94, 0, 0.86, 0x8e5b3c)
    box(-4, 1.83, 3.3, 1.1, 0.86, 1.01, 0x473933)
    box(6, 2.07, 4.6, 0.88, 0, 1.24, 0xceb488)
    windows(6, 2.64, 4.33, 1.22, 2.6, shadow, 3, 1)
    label('DELSUR', 6, 2.85, 2.74, 4.11, 0.66, '#bd7c28', '#37271c')
  }
  {
    const { box, d, label, windows, bar } = site(44, -17.6, -129, -1.22)
    box(0, 1.15, 17, 0.55, 4.33, 5.38, 0xf7e6cd)
    label('C. C.  M A M Y', 0, 4.86, 1.47, 10, 0.94, '#dccba7', '#503326')
    for (let j = 0; j < 3; j++) {
      const y = 3.42 * j
      box(0, 2.38, 30, 1.34, y + 3.11, y + 3.42, 0xe8dba9)
      if (j)
        for (let n = 0; n < 4; n++)
          bar([-15, y + n * 0.21 + 0.3, 3], [15, y + n * 0.21 + 0.3, 3], 0.048, metal)
      for (let n = -2; n <= 2; n++) {
        const x = n * 6
        windows(x, 1.63, 5.7, y + 0.2, y + 2.94, 0x233040, 3, 1)
        box(x - 2.98, 2.21, 0.32, 0.57, y, y + 3.24, 0xe8b437)
      }
    }
    box(-3, 1.35, 25, 5, 10.71, 11.27, 0x25354b)
    box(-3, 3.86, 25, 0.23, 11.2, 11.45, 0xe7b445)
    label('C. C.   M A M Y', -5, 4.42, 3.16, 9.12, 1.53, '#e6e4d7', '#2e445d')
    for (let i = 0; i < 20; i++) {
      const f = i * 0.32
      box(6 - f, 2.41, 0.325, 1.67, 0, 3.47 - 0.17 * i, stone)
      d.pole(6 - f, 0, 3.22, 0.036, 4.47 - 0.17 * i, 0x806e52)
    }
  }
  {
    const { box, windows, d, tree, flat } = site(47, 1166, -2232, -0.448)
    box(0, -1, 27, 23, 8, 24, 0xd6d0b8)
    for (let i = -2; i <= 2; i++) {
      const x = i * 6
      box(x, 15.04, 5.95, 1.2, 2.7, 4.8, 0xac674d)
      windows(x, 15.71, 5.84, 4.83, 6.68, 0x385d69, 3, 1)
      box(x, 15.41, 6, 2.15, 6.72, 7, 0xd8d9cd)
    }
    tree(10, 22.8, 9.5, true)
    tree(15, 22.8, 11, true)
    tree(-10.3, 22, 8.5)
    box(-7, 22.69, 5.1, 0.62, 2.5, 2.75, 0x853733)
    for (let i = 0; i < 6; i++) box(-7, 22.45, 4.18, 0.12, i * 0.14, 0.04 + i * 0.14, 0x6c6b69)
    flat(0, 17, 48, 10, 0.091, 0xb9a993)
    box(-7, 21, 4.2, 2.7, 0, 2.72, 0xa2a297)
    box(-7, 21, 4.8, 3.26, 2.72, 2.98, 0x8b3935)
    windows(-7, 22.37, 3.72, 0.78, 2.38, 0x48433a, 4, 1)
    for (const x of [-15.5, 15.5]) {
      d.pole(x, 0, 22, 0.19, 7, metal)
      box(x, 22, 0.34, 0.34, 6.97, 7.24, 0xc89137)
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 4.27
      box(x, 10.6, 2.17, 0.32, 8, 24, i % 2 ? 0xc18669 : 0xba785c)
      windows(x, 10.82, 2.17, 9, 23.7, 0x686869, 2, 6)
      for (let j = 0; j < 6; j++)
        box(x, 10.9, 2.25, 0.46, 10.41 + j * 2.45, 11.4 + j * 2.45, 0xb9795f)
    }
    for (const s of [-1, 1]) d.pole(s * 11, 0, 15, 0.21, 8.2, stone)
    box(0, -1, 28, 24, 24, 24.36, 0xa19279)
    for (const s of [-1, 1]) {
      const p = (x, h) => [13.57 * s, h, x]
      uvQuad(d, p(-11, 9), p(9, 9), p(9, 23), p(-11, 23), 0xdcb58a, -256.01, 0.01, -4.98, 4.98)
    }
  }
  {
    // Torre Loreto's projecting, faceted stair and stepped parking deck.
    const { box, d, windows, bar, band } = site(49, 1276, -1308, 0.85)
    const limestone = 0xc6ae93
    box(-6, 0.25, 12, 1.45, 0, 18, limestone)
    windows(-5, 0.99, 9, 4.8, 17.9, 0x435167, 6, 6)
    box(-11.7, 0.87, 3.35, 3.1, 0.08, 20.4, limestone)
    for (let i = -2; i <= 2; i++) {
      const v = (u, y) => [-11.7 + 1.64 * sin(u * 0.63), y, 2.42 + 1.13 * cos(u * 0.63)]
      uvQuad(
        d,
        v(i - 0.5, 1.3),
        v(i + 0.5, 1.3),
        v(i + 0.5, 17.83),
        v(i - 0.5, 17.83),
        0x496788,
        -768.01,
        0.01,
        -0.98,
        7.98
      )
    }
    band(-11.7, 2.38, 1.63, 17.82, 1.63, 20.48, limestone)
    band(-11.7, 2.38, 1.64, 20.47, 0, 21.18, limestone)
    box(-11.7, 4, 0.7, 0.12, 19.14, 19.96, 0x433336)
    for (let i = 0; i < 3; i++) {
      const b = 3.56 + i * 3.5
      box(10.6, 0.75, 21, 2.41, b, b + 0.91, 0x9b806d)
      windows(10.6, 1.72, 20.8, b + 0.94, b + 3.45, 0x282e34, 11, 1)
    }
    for (let i = 0; i < 22; i++) box(8 - i * 0.29, 2.61, 0.3, 1.3, 0, 0.171 * (i + 1), 0xab9780)
    bar([8.1, 0.88, 3.3], [1.9, 4.51, 3.3], 0.08, metal)
    for (let j = 0; j < 3; j++) {
      const base = 3.34 + 3.53 * j
      box(11.2, 2.67, 21.44, 3.32, base, base + 1.23, 0xb7a58c)
      for (let k = -3; k < 4; k++) box(11.2 + 3 * k, 3.97, 0.21, 1.12, base, base + 3.54, stone)
      for (let k = 0; k < 3; k++)
        bar([0.5, base + 1.37 + k * 0.22, 4.25], [21.94, base + 1.37 + k * 0.22, 4.25], 0.042, metal)
    }
    d.pole(-1.1, 0, 9, 0.11, 10.2, stone)
    for (const x of [-2.4, 0.2]) {
      bar([-1.1, 9.42, 9], [x, 9.42, 9], 0.082, stone)
      d.pole(x, 8.75, 9, 0.25, 0.56, white)
    }
    for (let j = -2; j <= 2; j++) d.pole(j * 4.9 + 10.66, 0, 2.03, 0.14, 11.1, stone)
  }
  {
    const { d, box, tree, band, windows, flat, label } = site(54, 1272, 812, -2.055)
    flat(0, 9, 44, 17, 0.091, 0xb4a995)
    box(0, 2, 35, 8, 7.07, 8.62, 0xe2d9bf)
    box(0, 4, 35, 4.5, 3.35, 4.42, 0xd6c7a1)
    windows(0, 6.26, 19, 0.14, 3.37, 0x24303a, 9, 2)
    box(0, 7.3, 9, 3.5, 6.67, 7.4, 0x412c28)
    for (let j = -3; j <= 3; j++) box(j * 1.2, 8.5, 0.32, 0.21, 6.59, 6.71, 0xf1e6c6)
    box(0, 7, 35, 0.28, 0.04, 0.26, 0xffc543)
    windows(0, 6.12, 21, 4.41, 6.91, 0x433731, 10, 1)
    box(0, 6.62, 10.4, 0.42, 3.44, 6.19, 0x392921)
    label('SANTO TOMÉ', 0, 4.02, 6.88, 7.1, 0.88, '#5c3028', '#f2ddaa')
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) box(s * (3.12 + j * 2.93), 6.6, 0.3, 0.45, 0, 3.48, 0xe1d7c4)
      windows(s * 1.52, 6.64, 2.96, 0.16, 3.37, 0x263e42, 3, 2)
      box(s * 0.14, 6.76, 0.058, 0.08, 1.16, 1.83, 0xc9c8bd)
      label(
        s > 0 ? 'PANADERÍA' : 'OFERTAS',
        s * 7.7,
        2.9,
        6.94,
        3.06,
        0.54,
        s > 0 ? '#9a4818' : '#396645'
      )
      tree(s * 11.4, 9.4, 2.2)
    }
    for (let i = 0; i < 5; i++) flat(0, 8 + i * 1.26, 3.4, 0.44, 0.107, 0xede8d4)
    for (const side of [-1, 1]) {
      d.pole(side * 9, 0, 5.7, 0.6, 5.9, stone)
      tree(side * 10, 9, 10, true)
      tree(side * 14, 8, 8, true)
    }
    band(12, 5, 2.37, 0, 2.37, 8.46, 0xf0e0bd)
    band(12, 5, 2.38, 8.47, 0, 8.47, 0xd9ccb6)
  }
  {
    const { box, bar, flat, d, label, face } = site(55, -3018, 2274, 0)
    // Unare. A long double aisle under a sloping corrugated canopy. The
    // shutters and display cases share the same bay spacing as the trusses.
    flat(0, 0, 16, 32, 0.092, 0x6f6961)
    for (let i = -7; i <= 7; i++) flat(0, i * 2, 16, 0.036, 0.098, 0x544d46)
    for (let k = -5; k <= 5; k++) flat(k * 1.4, 0, 0.024, 32, 0.101, 0x5c504a)
    for (const s of [-1, 1]) {
      d.quad([0, 5.61, -15.5], [s * 7, 4.23, -15.5], [s * 7, 4.23, 15.5], [0, 5.61, 15.5], 0x236361)
      for (let j = 0; j < 64; j++) {
        const x = j * 0.11 * s,
          y = 5.58 - j * 0.0217
        box(x, 0, 0.037, 31, y - 0.041, y + 0.014, 0x7b9d91)
      }
      for (let j = 0; j < 4; j++) {
        const x = j * 2 * s,
          y = 5.55 - j * 0.394
        box(x, 0, 0.13, 31, y - 0.19, y, 0x386273)
      }
      box(s * 5.06, 0, 1.81, 30, 0.13, 1.94, 0x9ccb43)
      box(s * 5.06, 0, 1.85, 30, 0.11, 0.55, 0xb94e3d)
      for (let i = -5; i <= 5; i++) {
        const z = i * 2.8
        box(4.11 * s, z, 0.135, 0.131, 0, 4.81, 0x3d6175)
        bar([s * 4.08, 4.61, z], [0, 5.4, z], 0.093, 0x314d60)
        bar([s * 4.08, 3.61, z], [s * 2.3, 5, z], 0.053, metal)
        box(s * 1.58, z, 0.58, 0.31, 4.83, 4.94, 0xffffda)
      }
    }
    for (let i = -5; i <= 5; i++) {
      const z = i * 2.8
      if (i % 3 !== 0) {
        box(-4.34, z, 0.42, 2.54, 0.12, 3.43, 0xb5b4a9)
        for (let j = 0; j < 22; j++)
          box(-4.107, z, 0.059, 2.53, 0.17 + j * 0.14, 0.204 + j * 0.14, 0x746f63)
      } else {
        box(-4.35, z, 0.48, 2.54, 0.18, 3.51, 0x23313b)
        box(-3.91, z, 0.77, 2.38, 0.09, 1.13, 0x82614b, 0xd5b696)
      }
      box(-4.21, z, 0.45, 2.62, 3.31, 3.86, i % 2 ? 0xeeb35b : 0xac472b)
    }
    for (let k = 0; k < 6; k++) {
      const z = 8.63 - k * 3.95
      const x = 2.61
      box(x, z, 3.6, 1.51, 0.14, 0.6, 0x8c928b, 0x91aaa2)
      face(x, z + 0.773, 3.44, 0.23, 0.57, 0x5f786c)
      box(x, z - 0.45, 3.58, 0.59, 0.56, 1.74, 0x6d7f7a)
      for (let i = -5; i <= 5; i++) {
        const u = x + i * 0.295
        box(u, z, 0.24, 0.42, 0.6, 0.8 + 0.19 * sin(i * 4), k % 2 ? 0xd89959 : 0xaab7b3)
        if (i % 2 === 0) box(u, z - 0.086, 0.099, 0.07, 1.32, 1.45, 0xffffff)
      }
      for (const w of [-1.75, -0.61, 0.61, 1.75])
        bar([x + w, 0.61, z + 0.74], [x + w, 1.62, z + 0.29], 0.042, metal)
      for (const offset of [-1, 0, 1]) {
        const u = x + offset * 1.16
        d.quad(
          [u - 0.34, 0.67, z + 0.74],
          [u - 0.27, 0.67, z + 0.74],
          [u + 0.31, 1.6, z + 0.29],
          [u + 0.24, 1.6, z + 0.29],
          0xc0cece
        )
      }
      box(x, z + 0.75, 3.59, 0.057, 0.58, 0.66, metal)
      box(x, z + 0.26, 3.59, 0.11, 1.61, 1.73, 0xb9b9b5)
      box(x, z, 3.61, 0.68, 1.71, 1.78, 0x526566)
    }
    box(0, -10, 11, 0.12, 2.77, 5.36, 0x467577)
    label('MERCADO DE UNARE', 0, 3.73, -9.91, 8.24, 0.96, null)
    box(0, 15.35, 9, 0.16, 4.26, 5.33, 0x304c48)
  }
  {
    // The library's curved blue bay is supported on a central ochre spine.
    const { d, box, face } = site(62, 2011, -96, -2.482)
    box(0, 0.32, 29, 0.97, 0, 21, 0x923b2c)
    for (const s of [-1, 1]) {
      box(s * 9.3, 1.08, 8.69, 1.45, 0, 21.2, 0x804234)
      for (let i = 0; i < 4; i++) face(s * 12.8, 1.85, 1.09, i * 5 + 0.4, i * 5 + 3.2, 0xc8c9d5)
    }
    for (const s of [-1, 1]) {
      face(s * 12.8, 1.74, 1.1, 0.4, 20.4, 0x708596)
      box(s * 14, 1.55, 0.84, 1.35, 0, 21.5, stone)
    }
    const point = (i, y, r = 1) => [
      5.3 * r * sin((i * Math.PI) / 16),
      y,
      1.04 + 3 * r * cos((i * Math.PI) / 16),
    ]
    for (let j = 0; j < 4; j++) {
      const y = j * 5 + 0.2
      for (let i = -8; i < 8; i++) {
        const a = point(i, y),
          b = point(i + 1, y)
        uvQuad(
          d,
          a,
          b,
          point(i + 1, y + 4.4),
          point(i, y + 4.4),
          0x40629a,
          -768.01,
          0.01,
          -0.98,
          1.98
        )
        d.quad(
          point(i, y + 4.4, 1.08),
          point(i + 1, y + 4.4, 1.08),
          point(i + 1, y + 4.94, 1.08),
          point(i, y + 4.94, 1.08),
          0x27212a
        )
        d.tri(point(i, y + 4.4, 1.08), point(i + 1, y + 4.4, 1.08), [0, y + 4.4, 1], 0x2d2320)
      }
    }
    box(0, 4.32, 0.45, 0.51, 0, 21, 0xb99751)
  }
  {
    const { d, box, bar, flat, face, stoneSurface, scrub } = site(70, 869, -72, -2.38, 93)
    // Coarse cast panels with separate concrete lifts, form ties and
    // irregular drips beneath the top row of reinforcing bars.
    function formwork(x, z, w, h, angle, tint) {
      const point = (t, y) => [x + t * cos(angle), y, z + t * sin(angle)]
      const L = -w / 2,
        R = w / 2
      uvQuad(
        stoneSurface,
        point(L, 4.14),
        point(R, 4.14),
        point(R, h),
        point(L, h),
        tint,
        x * 0.21,
        z * 0.63,
        w * 0.25,
        (h - 4.14) * 0.107
      )
      for (let j = 0; j < 4; j++) {
        const y = 4.32 + (j * (h - 4.5)) / 4
        bar(point(L, y), point(R, y), 0.022, 0x776454)
        for (const t of [-w * 0.31, w * 0.31]) {
          const p = point(t, y + 0.28)
          d.pole(p[0], p[1], p[2], 0.055, 0.074, 0x594637)
        }
      }
      for (let j = 0; j < 11; j++) {
        const a = L + (w * (j + 0.5)) / 11
        const y = h - 0.25 - 0.81 * (1 + sin(x * 3 + j * 14.5))
        const u = point(a, h),
          v = point(a + 0.028, y)
        const offset = (p) => [p[0] - 0.014 * sin(angle), p[1], p[2] + 0.014 * cos(angle)]
        bar(offset(u), offset(v), 0.018 + 0.027 * (1 + sin(j + z)), j % 2 ? 0x937153 : 0x8b7766)
      }
    }
    const cement = 0xa89382,
      iron = 0x714831
    // Unfinished cathedral, block 24. A low open podium and twin shear
    // walls, with raw reinforcement extending above the poured concrete.
    flat(0, 0, 58, 55, 0.12, 0xa58d75)
    flat(0, 33, 60, 12, 0.104, 0xc3804c)
    box(0, -2, 57, 55, 3.49, 4.13, 0x99806b, 0xb0a091)
    box(0, 0, 55, 27, 0, 3.51, 0x3a3231)
    for (let i = -6; i <= 6; i++) {
      const x = i * 4.36
      for (const z of [-27, -19, 17.5, 24.8]) box(x, z, 0.65, 0.58, 0.06, 3.67, cement)
      box(x, 23, 0.63, 5, 0.15, 0.59, cement)
      if (i % 3 === 0) box(x + 1.64, 23.51, 2.9, 1.98, 0.12, 3.5, 0xb29f86)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const z = 21 - i * 4.24,
          x = s * (15.6 - 0.19 * i),
          h = 12.92 - i * 0.51
        box(x, z, 1.54, 4.31, 4.12, h, i % 2 ? 0x978779 : 0x9f8c79)
        box(x, z + 2.01, 1.81, 0.25, 4.11, h + 0.04, 0x8c7666)
        formwork(x - 0.788 * s, z - 0.14, 3.94, h, -s * Math.PI * 0.5, i % 2 ? 0xb9af9e : 0xc8bbab)
        for (let k = 0; k < 6; k++)
          d.pole(x, h, z + 1.81 - k * 0.67, 0.048, 1.9 + 0.75 * sin(k * 37 + i), iron)
        if (i % 2 === 0) box(x + s * 0.82, z, 0.091, 4.11, 6.66, 6.78, 0x7d7169)
      }
      for (let i = 0; i < 4; i++) {
        const x = s * (13 + i * 2.51),
          h = 11.4 + 0.54 * i
        box(x, 22, 2.58, 1.56, 4.13, h, cement)
        box(x - 1.23, 22.87, 0.14, 0.31, 4.13, h, 0x847563)
        formwork(x, 22.81, 2.51, h, 0, i % 2 ? 0xd5c2a8 : 0xe4d3b9)
        for (let j = 0; j < 6; j++)
          d.pole(x + 1.08 - j * 0.41, h, 22.23, 0.043, 2 + 0.74 * cos(j * 6.2 + i), iron)
      }
    }
    for (const [x, h, z] of [
      [-40, 31, -40],
      [-29, 39, -37],
      [-23, 31, -43],
      [-14, 27, -35],
      [-6, 33, -44],
    ]) {
      for (const s of [-1, 1]) d.pole(x + s * 0.48, 0, z, 0.073, h, metal)
      for (let j = 0; j < h - 1; j += 1.45)
        bar([x - 0.48, j, z], [x + 0.48, j + 1.45, z], 0.039, metal)
      for (const y of [h - 2, h - 4, h - 6]) {
        box(x, z, 1.38, 0.61, y, y + 0.41, metal)
        box(x - 0.42, z + 0.23, 0.33, 0.31, y - 0.59, y + 0.95, 0x706c67)
      }
      d.pole(x, h, z, 0.041, 1.94, metal)
    }
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.66
      bar([x, 0, 38], [x, 2.48, 38], 0.047, metal)
      bar([x, 2.48, 38], [x, 2.77, 38.37], 0.042, metal)
      for (let j = 0; j < 6; j++)
        for (const s of [-1, 1])
          bar([x + 0.43 * j, 0.15, 38], [x + 0.43 * j + s * 1.94, 2.44, 38], 0.009, 0x714e37)
    }
    bar([-32, 2.41, 38], [32, 2.41, 38], 0.041, metal)
    for (let i = -8; i <= 8; i++) {
      const x = i * 3.83
      box(x, 24.9, 0.23, 0.1, 3.5, 4.33, 0x725343)
      bar([x, 4.13, 24.8], [x + 0.21, 5.09 + 0.29 * sin(i), 24.8], 0.032, iron)
    }
    for (const s of [-1, 1])
      for (const h of [5.9, 8.1, 10.2]) box(s * 16.7, 22.8, 10, 0.18, h, h + 0.086, 0x897263)
    box(23, 35, 12, 0.49, 0, 2.12, 0xaa543c)
    face(22, 35.26, 9, 0.28, 0.33, 0xcf8167)
    uvQuad(
      stoneSurface,
      [-28.5, 3.51, 25.52],
      [28.5, 3.51, 25.52],
      [28.5, 4.13, 25.52],
      [-28.5, 4.13, 25.52],
      0xc8b295,
      0,
      0,
      11,
      0.42
    )
    for (let i = 0; i < 45; i++) {
      const x = 29.21 * sin(i * 7.43),
        z = 38.7 + 2.31 * cos(i * 2.17)
      scrub(x, z, 0.19 + 0.32 * (1 + cos(i * 28.21)), i % 3 === 0 ? 0x74663d : 0x977749)
    }
    for (let i = 0; i < 14; i++) {
      const x = -30.21 + i * 4.44
      box(x, 38, 0.17, 0.19, 0, 2.86, 0x6a4b34)
      bar([x, 2.71, 38], [x + 0.14, 3.19, 38.48], 0.048, iron)
    }
    bar([-30.21, 3.14, 38.42], [27.66, 3.14, 38.42], 0.018, iron)
    // Rust below the projecting bars and ties across the raw form joints.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 28; j++) {
        const x = side * (11.81 + j * 0.355)
        const h = 11.38 + 0.54 * Math.floor(j / 7)
        const y = h - 1.1 - 1.01 * sin(x * 52)
        face(x, 22.879, 0.054 + 0.037 * cos(x * 19.2), y, h, 0x746153)
        if (j % 3 === 0) bar([x, h, 22.69], [x + 0.24 * sin(j), h + 1.88, 22.69], 0.029, iron)
      }
      for (let y = 5.48; y < 10.8; y += 1.41) {
        face(side * 16.9, 22.91, 10.22, y, y + 0.045, 0x8f7160)
      }
      for (let j = 0; j < 10; j++) {
        const x = side * (16.46 - 0.19 * j),
          z = 20 - j * 4.27,
          h = 12.79 - j * 0.51
        bar([x, 5.3, z], [x, h, z], 0.053, 0x7f6451)
        bar([x, h, z], [x - 0.19 * side, h - 0.51, z - 4.27], 0.091, 0x695448)
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = -28.3 + i * 3.14
      d.tri(
        [x, 0.11, 39.84],
        [x + 1.79, 0.18, 32.41],
        [x + 4.71, 0.12, 38.55 + 1.71 * sin(i * 8.44)],
        i % 2 ? 0x9c734e : 0xbf885f
      )
    }
  }

  {
    // CTE: tiered stair drums, perimeter fascia and exposed stair flights.
    const { d, band, box, bar, tree } = site(28, 3714, -1843, 0.026, 215)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        band(-91, side * 74, 18.14, i * 6 + 0.04, 18.14, i * 6 + 1.03, 0xf3c243, 36)
        band(-91, side * 74, 18.24, i * 6 + 5.23, 18.24, i * 6 + 5.54, 0x955924, 36)
      }
      for (let i = 0; i < 6; i++) {
        const z = side * (43 + i * 2)
        box(-116.8, z, 12.9, 1.93, 0, 1.2 + i * 0.87, 0xb6a792, stone)
        d.pole(-128, 0, z, 0.075, 9.6, 0x65767e)
        d.quad(
          [-128, 9.6, z],
          [-127.3, 9.4, z + 2.7],
          [-127.3, 8, z + 2.7],
          [-128, 8.22, z],
          [0xdfad20, 0x245791, 0xa63832][i % 3]
        )
      }
      for (let j = 0; j < 14; j++) {
        const t = (j - 7) * 0.189
        const rim = (a, r, y) => [sin(a) * r, y, side * (41 + cos(a) * r)]
        d.quad(
          rim(t, 108, 17),
          rim(t + 0.19, 108, 17),
          rim(t + 0.19, 108, 25),
          rim(t, 108, 25),
          0x383337
        )
        bar(rim(t, 110, 18), rim(t + 0.19, 110, 18), 0.42, 0x815844)
        bar(rim(t, 110, 22), rim(t + 0.19, 110, 22), 0.42, 0x815844)
        bar(rim(t, 110, 0), rim(t, 110, 25), 0.46, 0x203049)
        for (const h of [5, 10, 15, 20]) {
          bar(rim(t, 110, h), rim(t + 0.19, 110, h), 0.32, 0x193252)
          bar(rim(t, 110, h), rim(t + 0.19, 110, h + 4.6), 0.17, 0x495265)
        }
      }
    }
    for (let k = -8; k <= 8; k++) tree(-157, k * 12.8, 11 + cos(k * 2), true)
  }
  buildItalo({ site })
  {
    const { box, d, bar, windows } = site(37, -1347.8, 433.85, 0.344)
    // Bay lines and wheel stops at the end of the approach aisle.
    for (let j = -8; j <= 8; j++) box(j * 3.18, 35, 0.089, 5.69, 0.057, 0.072, white)
    for (let j = -8; j <= 8; j++) box(j * 3.18, 30.83, 3.11, 0.69, 0, 0.18, 0xb39d78)
    // Bowed steel truss roof in front of the entrance atrium.
    const curve = (x, y, offset = 0) => [x, y, 14 - 0.0075 * x * x + offset]
    for (let i = -8; i < 8; i++) {
      const l = i * 3.7,
        r = l + 3.7
      d.quad(
        curve(l, 8.23),
        curve(r, 8.23),
        curve(r, 16.55),
        curve(l, 16.55),
        i % 2 ? 0x231f24 : 0x292529
      )
      d.quad(curve(l, 16.55), curve(r, 16.55), [r, 16.55, -9], [l, 16.55, -9], 0x66605c)
      d.quad(curve(l, 8.23), curve(r, 8.23), [r, 8.23, -1], [l, 8.23, -1], 0x282126)
      bar(curve(l, 8.15, 0.1), curve(l, 16.54, 0.1), 0.076, 0x474045)
      bar(curve(l, 16.57), curve(r, 16.57), 0.14, metal)
      if (i % 2 === 0) {
        bar(curve(l, 7.16, -1), curve(l + 3.7, 4.3, -1), 0.085, white)
        bar(curve(l + 7.4, 7.16, -1), curve(l + 3.7, 4.3, -1), 0.085, white)
        bar(curve(l + 3.7, 0, -1), curve(l + 3.7, 8.41, -1), 0.18, white)
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        bar([s * 22, 7.7, 11], [s * (19 + j * 2), 13.24, 10], 0.089, 0x736457)
      box(s * 30, 3, 7.2, 8.3, 0, 15.6, 0x854a36)
      windows(s * 30, 7.24, 4.46, 2, 13.7, 0x372933, 3, 5)
    }
  }
  {
    const { d, box, label, windows } = site(40, 799, -964.4, 0.072)
    box(0, 0.74, 14, 0.62, 3.72, 9.51, 0x3f3231)
    windows(0, 1.09, 9.2, 0.16, 3.54, 0x192e2c, 5, 2)
    for (let j = 0; j < 33; j++) {
      const y = 3.74 + 0.17 * j
      for (let k = -4; k <= 4; k++) {
        const tone = [0x4b4642, 0x645348, 0x644751, 0x87516a, 0xab5089]
        const x = k * 1.5
        const c = tone[Math.max(0, Math.abs(k) - (j % 3 === 1 ? 1 : 0))]
        const seam = 0.54 + 0.33 * sin(8 * k + j * 6.7)
        for (const [l, r] of [
          [0, seam],
          [seam, 1.5],
        ])
          d.quad(
            [x + l, y, 1.11],
            [x + r - 0.02, y, 1.11],
            [x + r - 0.02, y + 0.16, 1.13],
            [x + l, y + 0.16, 1.13],
            c
          )
      }
    }
    label('Lagar’s', 0, 6.37, 1.18, 10, 3.75, null, '#1d141d', 'bold italic', true)
    label('Lagar’s', 0, 2.35, 1.17, 5, 1.43, null, '#dedcc7', 'bold italic')
    for (let i = -1; i < 2; i++) d.pole(5 + i * 0.7, 0, 1.5, 0.09, 2.4, metal)
  }

  {
    const { d, box, windows, tree } = site(75, -798, 113, 0.345, 90)
    // Street podium continues around both corners of the twin glass wings.
    box(0, 0, 54, 54, 0.04, 9, 0xd6d1c5)
    for (const s of [-1, 1]) {
      const p = (x, y) => [27.09 * s, y, x]
      uvQuad(d, p(-26, 2), p(26, 2), p(26, 8.31), p(-26, 8.31), 0x293446, -768.01, 0.01, -29.98, 1.98)
      for (let j = -6; j <= 6; j++) box(s * 27.24, j * 4.32, 0.38, 0.28, 0, 8.6, stone)
    }
    windows(0, 27.12, 52, 3.1, 8.35, 0x212435, 30, 2)
    box(0, 0, 54.4, 54.4, 8.49, 9.26, white)
    for (let i = -6; i <= 6; i++) d.pole(i * 4.32, 0.03, 27.34, 0.13, 8.62, white)
    for (const s of [-1, 1]) {
      box(s * 25, 2, 4.61, 40, 8.96, 10.7, 0xbcb6ac)
      tree(s * 19, 29, 12, true)
      for (let n = 0; n < 6; n++) tree(s * (7 + n * 2.3), 30.4, 3)
      for (let j = 0; j < 4; j++) box(s * 2.47, -14 - j * 1.32, 1.63, 1.1, 62.42, 63.61, metal)
    }
  }
  for (const [id, x, z, h] of [
    [79, 174, 123, 51],
    [80, 400, 120, 42],
    [85, -376, 370, 63],
    [100, 274, 70, 37],
    [102, 85, -177, 50.3],
  ]) {
    const { d, box } = site(id, x, z, 0, h + 32)
    box(0, 0, 5.3, 4.4, h - 1, h + 0.85, 0x928979)
    rooftopMast(d, 0, 0, h + 0.85)
    if (id === 80 || id === 85)
      for (const s of [-1, 1]) {
        d.pole(s * 2.8, h, 1, 0.074, 12.7 + s, metal)
        for (let j = 0; j < 4; j++) box(s * 2.8, 1, 0.33, 0.33, h + 2 + j * 2, h + 3 + j * 2, stone)
      }
  }
  {
    const { box, flat, d, tree, windows, label } = site(89, -3259, 1058.4, 0.446, 103)
    // Ochre terminal, columns and long, white drop-off canopy.
    flat(0, 10, 118, 21, 0.064, 0x968c7f)
    box(0, -1, 75, 3, 0, 9.74, 0xcda654, 0xcac4ba)
    windows(0, 0.58, 75, 0.18, 6.36, 0x1f292e, 61, 4)
    for (let i = -3; i <= 3; i++) box(3 + i * 11, 0.71, 1.07, 0.54, 0, 6.62, 0xd4ad58)
    box(0, 1.1, 75, 1, 6.3, 9.89, 0xe5b955)
    box(-20, 7, 24, 16, 5.42, 7.82, white)
    for (let k = -2; k <= 2; k++) d.pole(-19.22 + k * 4.72, 0, 13.94, 0.23, 5.45, white)
    label('AEROPUERTO INTERNACIONAL', 4, 8.78, 1.64, 21, 1.4, null, '#1a1519')
    label('MANUEL CARLOS PIAR', 4, 7.4, 1.64, 16.6, 1.4, null, '#1a1519')
    for (const x of [-4, 13, 21, 28, 41, -38, -46]) {
      box(x, 4, 6, 3, 0.06, 0.6, 0xd1bb8a, 0x63812c)
      tree(x, 4, 6.6, true)
      tree(x + 2, 4, 2.2)
      tree(x - 2, 4, 2)
    }
    box(0, 16, 111, 0.3, 0, 0.22, 0xe8b238)
    for (let i = -10; i <= 10; i++) flat(i * 5.35, 18.7, 0.12, 4.8, 0.072, 0xe9c453)
  }
  {
    const { d, box, bar, flat, windows, tree } = site(90, -1878, 864, -0.391)
    flat(0, 8, 63, 24, 0.014, 0x79716a)
    flat(0, 22, 74, 14, 0.063, 0x6c6664)
    flat(0, 32, 24, 11, 0.065, 0x77716e)
    flat(-3, 26.21, 32, 11, 0.077, 0x726762)
    windows(-9, 6.78, 43, 0.12, 4.1, 0x2c323b, 19, 1)
    for (let k = -4; k < 3; k++) box(k * 5, 6.92, 0.36, 0.32, 0, 6.03, stone)
    tree(-22, 16, 8.4, true)
    tree(25, 21, 8.7)
    for (let i = 0; i < 16; i++) {
      const point = (j) => [3.8 * cos(j * 0.3927) - 3, 0.08, 1.48 * sin(j * 0.3927) + 28]
      d.tri([-3, 0.08, 28], point(i), point(i + 1), 0x433f36)
    }
    for (let i = -4; i <= 4; i++) flat(i * 6, 8, 0.09, 23, 0.017, 0x685f59)
    for (let i = -3; i <= 2; i++) flat(i * 10, 11, 0.13, 10, 0.019, 0xcbb56f)
    windows(-7, 1.2, 28, 0.22, 4.23, 0x33414c, 16, 2)
    for (let j = -4; j <= 4; j++) {
      const x = j * 10
      for (const s of [-1, 1]) {
        const a = x + s * 5
        d.quad([a, 6.45, 10], [x, 8.57, 10], [x, 8.57, -9], [a, 6.45, -9], 0x574336)
        bar([a, 6.45, 10], [x, 8.57, 10], 0.29, 0x856246)
        bar([a, 5.96, 10], [x, 8.12, 10], 0.24, 0x423a31)
        bar([a, 5.96, 10], [a, 5.96, -7], 0.23, stone)
      }
      d.pole(x - 5, 0, 8.82, 0.28, 6.42, stone)
      box(x - 5, 8.74, 0.63, 0.66, 0, 1.16, 0x344e7a)
    }
  }
}
