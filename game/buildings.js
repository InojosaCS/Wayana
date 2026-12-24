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
    const { box, label, d } = site(43, 743.7, 1088, -1.535)
    box(0, 1.1, 32, 2.4, 3.43, 4.38, 0xaba195)
    for (let i = -3; i <= 3; i++) d.pole(i * 5, 0, 1.96, 0.29, 3.55, 0xcebc95)
    label('C.C. LA CHURUATA', 0, 3.92, 2.33, 7.8, 0.88, '#c3b6a6', '#483932')
  }
  {
    const { box, d, label } = site(44, -17.6, -129, -1.22)
    box(0, 1.15, 17, 0.55, 4.33, 5.38, 0xf7e6cd)
    label('C. C.  M A M Y', 0, 4.86, 1.47, 10, 0.94, '#dccba7', '#503326')
    for (let i = 0; i < 20; i++) {
      const f = i * 0.32
      box(6 - f, 2.41, 0.325, 1.67, 0, 3.47 - 0.17 * i, stone)
      d.pole(6 - f, 0, 3.22, 0.036, 4.47 - 0.17 * i, 0x806e52)
    }
  }
  {
    const { box, windows, d } = site(47, 1166, -2232, 0.447)
    box(0, -1, 27, 23, 8, 24, 0xe3d8b8)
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
    const { box, bar, flat, d, label, windows } = site(55, -3018, 2274, 0)
    flat(0, 0, 16, 32, 0.092, 0x675649)
    for (let i = -7; i <= 7; i++) flat(0, i * 2, 16, 0.036, 0.094, 0x4a4039)
    for (let k = -5; k <= 5; k++) flat(k * 1.4, 0, 0.025, 32, 0.095, 0x44362e)
    for (let i = -4; i <= 4; i++) {
      const z = i * 2.8
      box(0, z, 8.2, 0.11, 4.46, 4.55, 0x386069)
      box(0, z, 2.5, 0.16, 4.34, 4.46, 0xf8f3d4)
      for (let j = -3; j <= 3; j++)
        bar([j, 4.55, z], [j + 1, 6.25 - Math.abs(j) * 0.33, z], 0.046, 0x5a7e79)
    }
    for (const s of [-1, 1]) {
      box(5.3 * s, 0, 2, 29, 0.13, 2.2, 0x9eae4c)
      box(5.3 * s, 0, 2.05, 29, 0.08, 0.63, 0xab4036)
      for (let i = -5; i <= 5; i++) {
        const z = i * 2.8
        d.pole(4 * s, 0, z, 0.083, 5.37, 0x435b5c)
        box(4.14 * s, z, 0.23, 2.56, 0.85, 1.02, 0x919089)
        if (i % 3 === 1) box(s * 4.1, z, 0.25, 2.5, 1.02, 3.11, 0x817e71)
        bar([s * 4, 4.3, z], [0, 6, z], 0.089, 0x405457)
        bar([s * 4, 5.13, z], [0, 6.82, z], 0.077, 0x405457)
        bar([s * 4, 4.3, z], [0, 6.82, z], 0.042, metal)
        d.quad(
          [0, 6.87, z - 1.4],
          [s * 6, 4.53, z - 1.4],
          [s * 6, 4.53, z + 1.4],
          [0, 6.87, z + 1.4],
          0x447574
        )
      }
    }
    for (const z of [-10, -6, 1, 6]) {
      for (let j = -3; j <= 3; j++) {
        box(
          2.7 + j * 0.31,
          z + 0.11,
          0.26,
          0.5,
          0.86,
          1.14 + 0.13 * cos(j * 3),
          [0xb92f12, 0xe2bf50, 0x669635][(j + 3) % 3]
        )
      }
      box(2.71, z, 2.78, 1.1, 0.15, 0.86, 0x936040, 0xac7956)
    }
    box(2.8, 6, 2.72, 1.15, 0.1, 0.84, 0x737e84)
    windows(2.8, 6.6, 2.54, 0.85, 1.32, 0x738b84, 4, 1)
    label('MERCADO DE UNARE', 0, 4.77, 15.46, 6, 0.93, '#365353')
    box(0, 15.35, 8, 0.16, 4.26, 5.33, 0x304c48)
  }
  {
    // The library's curved blue bay is supported on a central ochre spine.
    const { d, box, face } = site(62, 2011, -96, -2.482)
    box(0, 0.32, 29, 0.97, 0, 21, 0x923b2c)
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
    const { box, tree, d } = site(63, 12, 1752)
    box(0, 1, 39, 5, 3.7, 4.09, 0xb1a691)
    for (let i = -3; i <= 3; i++) d.pole(i * 5.8, 0, 3, 0.22, 3.75, stone)
    for (const x of [-24, 20, 29]) tree(x, 18, 18)
    for (let k = 0; k < 11; k++) box(-2, 5 + k * 0.33, 13, 0.47, 0, 1.24 - 0.11 * k, 0xafa795)
  }
  {
    const { d, box, bar } = site(70, 869, -72, -2.38)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = s * (6 + i * 3.29),
          y = 18 - i * 1.08
        box(x, 0.4, 3.25, 3.48, 7.9, y, i % 2 ? 0x96877c : 0x9b9087)
        for (let k = -2; k <= 2; k++)
          d.pole(x + k * 0.61, y, 0.82, 0.058, 3.1 + sin(k * 37 + i), 0x654633)
      }
      box(s * 10, 5, 8, 17, 8, 14.72, 0x8c7967)
      for (let j = 0; j < 10; j++) d.pole(s * (6 + j * 0.8), 14.7, 13, 0.064, 2.28, 0x775043)
    }
    for (let i = -10; i <= 10; i++) {
      bar([i * 3, 0, 27], [i * 3, 2.73, 27], 0.043, metal)
      bar([i * 3, 2.53, 27], [i * 3 + 3, 2.53, 27], 0.031, metal)
    }
  }

  {
    const { d, bar, box, windows } = site(15, 979, -2258.8, -0.462)
    windows(0, 0.88, 46, 0.2, 2.9, 0x303332, 19, 1)
    box(0, 2.02, 49, 4.3, 3.15, 3.49, 0xb2956c, 0xc9b798)
    box(0, 4, 49, 0.19, 3.29, 3.88, 0xbca06f)
    for (let i = -5; i <= 5; i++) {
      d.pole(i * 4.6, 0.15, 3.86, 0.12, 6.69, 0xe2d1ad)
      for (let n = 0; n < 12; n++)
        bar([i * 4.6 + n * 0.34, 3.8, 4], [i * 4.6 + n * 0.34, 4.46, 4], 0.018, 0x726953)
    }
    box(0, 4, 50, 0.1, 4.47, 4.54, 0x736954)
    box(0, 2, 50, 4.5, 6.85, 7.28, 0xe3d2ae)
    for (let i = 0; i < 19; i++) box(-14 + i * 0.3, 5.55, 0.315, 2.8, 0, 0.18 * (i + 1), stone)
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
  {
    const { d, box, windows, tree, flat } = site(29, 2265, 1573.2, -0.264)
    flat(0, 15, 60, 29, 0.115, 0x9d4937)
    box(0, -2, 51, 22, 8, 9.3, stone, 0xd6c7aa)
    box(0, -2, 52, 24, 9.31, 14, 0x372c27)
    windows(0, 10.05, 51.8, 9.6, 13.8, 0x46362c, 34, 2)
    box(0, -2, 53, 24.5, 14, 14.37, 0xe5d2b0)
    for (let i = -24; i <= 24; i++) box(i * 1.07, 10.22, 0.16, 0.64, 9.28, 14.2, 0xb99770)
    box(-3, 9, 7.4, 3.6, 0.05, 8.22, 0xbba47b)
    for (const side of [-1, 1]) {
      box(side * 22, 4.34, 6.7, 9, 0, 5.8, 0xbc9d77)
      for (const u of [16, 21]) d.pole(side * u, 0, 9.62, 0.2, 8.26, stone)
      tree(side * 19, 12.2, 11, true)
    }
    box(6, 10.36, 13.4, 3.4, 3.7, 4.71, 0xedddbb)
    for (let k = 0; k < 4; k++) box(6, 12.01 + k * 0.41, 12, 0.46, 0, 0.67 - k * 0.15, 0xe1ccb4)
  }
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
  {
    const { d, box, windows, flat, tree } = site(76, 4583, -2158, -2.626)
    flat(0, 13, 61, 26, 0.081, 0xcdb99f)
    box(0, 4, 49, 9, 0, 9.43, 0xe3dfd5)
    windows(0, 8.55, 43, 0.14, 4.24, 0x425055, 26, 2)
    windows(12, 8.55, 18, 5.14, 8.5, 0x758180, 11, 3)
    for (let j = -5; j <= 5; j++) box(j * 4.35, 8.72, 0.51, 0.5, 4.21, 9.64, 0xfffdf1)
    for (let i = 0; i < 7; i++) box(13, 9.13, 19, 0.97, 5.21 + i * 0.46, 5.31 + i * 0.46, 0x978f83)
    for (let i = -5; i <= 5; i++) box(i * 1.93, 16, 0.08, 11, 4.12, 4.29, 0x9c9889)
    for (let i = -8; i <= 8; i++) box(i * 1.36, 21.81, 0.028, 0.05, 4.27, 5.57, 0xb2afa0)
    for (const s of [-1, 1]) {
      flat(s * 18, 21, 11, 12, 0.12, 0x6c9148)
      flat(s * 12.46, 21, 0.29, 12, 0.139, 0xffbe35)
      for (let j = 0; j < 7; j++) tree(s * (13.43 + sin(j) * 0.61), 17 + j * 1.46, 1.74)
    }
    box(0, 13.28, 24, 17, 4.27, 5.56, white)
    box(0, 13.28, 24.6, 17.6, 5.56, 5.75, white)
    for (const s of [-1, 1]) {
      for (const z of [11, 19]) d.pole(s * 10, 0, z, 0.24, 4.3, white)
      tree(s * 17, 17, 13, true)
      tree(s * 23, 18, 10)
    }
  }
  {
    const { box, d, windows, band, flat, tree } = site(77, 944, -2199, 1.113)
    const cream = 0xf6ecd3
    flat(0, 13, 43, 25, 0.1, 0x99918c)
    box(0, 1, 36, 3, 3.8, 33.85, cream)
    windows(-2, 2.57, 5.9, 4.63, 33.73, 0x405165, 4, 16)
    windows(-2, 2.6, 8, 0.22, 3.91, 0x28221e, 5, 1)
    for (let i = 0; i < 8; i++) {
      const y = 6.4 + i * 3.42
      for (const x of [-16, -12, -8, 3, 8, 12, 16])
        windows(x, 2.58, 1.88, y, y + 1.36, 0x474748, 2, 1)
      for (const x of [5.4, -10]) {
        box(x, 2.59, 1.43, 0.19, y - 0.98, y + 1.87, 0x908577)
        box(x, 2.94, 1.19, 0.57, y - 0.94, y - 0.14, 0xc0b8ab)
        box(x, 3.25, 0.63, 0.06, y - 0.82, y - 0.26, 0x82786f)
      }
    }
    box(0, 5, 35.8, 8, 3.79, 4.94, cream)
    for (const s of [-1, 1]) {
      d.pole(s * 5.4, 0, 8.2, 0.27, 3.79, stone)
      tree(s * 5, 12, 13, true)
      for (let j = 0; j < 6; j++) tree(s * (3 + j * 0.54), 12 + sin(j), 1.47)
      for (let j = 0; j < 5; j++) flat(s * (6 + j * 3.1), 17, 0.11, 5.2, 0.134, white)
      band(s * 4.7, 12, 2.48, 0.11, 2.45, 0.52, 0x846444)
      band(s * 4.7, 12, 2.44, 0.52, 0, 0.52, 0x456824)
    }
    band(0, 12.4, 3.22, 0.12, 3.26, 0.44, 0x89633f, 24)
    band(0, 12.4, 3.21, 0.45, 0, 0.45, 0x327797, 24)
    box(0, 10, 20, 0.33, 3.65, 4.92, cream)
    box(0, 8.65, 20, 3.1, 3.73, 4.56, cream)
  }
  {
    const { box, label, d } = site(78, 2035.7, -2204.5, 2.456)
    for (let j = -5; j <= 5; j++) d.pole(j * 1.85, 30.41, 0.4, 0.048, 2.54, metal)
    box(0, 0.41, 23, 0.11, 31.6, 31.72, metal)
    label('hotel embajador', 0, 32, 0.68, 22, 2.67, null, '#aa2836')
    box(0, 1.3, 15, 4.3, 3.21, 3.76, shadow)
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
    const { d, box, bar, flat, windows } = site(90, -1878, 864, -0.391)
    flat(0, 8, 63, 24, 0.014, 0x79716a)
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
  {
    const { box, d, windows, label } = site(93, -663, 1249, -2.352)
    box(0, 4.4, 24, 11.4, 3.5, 5.57, 0xf4f3ee)
    box(0, 4.4, 24, 11.4, 0.075, 0.18, 0x716e68)
    box(0, 7, 10, 4, 0.18, 0.194, 0x4f4840)
    windows(0, 0.34, 13, 0.14, 3.47, 0x273645, 7, 1)
    for (let j = -2; j <= 2; j++) {
      d.pole(j * 5.12, 0, 8.87, 0.26, 3.56, 0xbeb9aa)
      box(j * 5.12, 8.87, 0.86, 0.86, 0, 1.25, 0xada89a)
    }
    label('H O S P I T A L    U Y A P A R', 0, 4.48, 10.14, 15, 1.28, null, '#252228')
  }
  {
    const { box, d, windows, flat } = site(95, 1760, -1475, -0.59)
    flat(0, 22, 61, 13, 0.063, 0x8c7d73)
    for (let i = -7; i <= 7; i++) flat(i * 3.25, 25, 0.1, 5, 0.071, 0xd1c7a6)
    box(-9, 14, 37, 7.62, 0, 4.9, 0xafa99f)
    windows(-9, 17.9, 35, 0.14, 3.71, 0x2f383e, 20, 1)
    box(-9, 17.9, 39, 5.1, 3.82, 4.36, 0xb7b4ac)
    for (let i = -3; i <= 3; i++) d.pole(-9 + i * 6, 0, 20, 0.12, 3.84, metal)
  }
}
