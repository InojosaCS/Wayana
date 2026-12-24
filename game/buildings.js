// Public entrances and features that project beyond a mapped footprint.
// Local +z points toward the street. Heights are estimates in metres.
function buildCityEntrances({ site }) {
  const white = 0xf2eee4,
    stone = 0xc3b7a4,
    shadow = 0x272e37,
    metal = 0x666463
  {
    const { box, label, windows, d, face, surface, bar } = site(41, -790, 2.4, -2.803)
    box(0, 1, 22, 0.82, 6, 23, 0xe2ded3)
    windows(0, 1.42, 20, 6.14, 10, 0x82939a, 11, 2)
    surface.wall('cladding', 0, 1.46, 21.8, 10.12, 22.83, 6, 4, 0xe1dac4)
    // White portal and the red-on-white retail banner.
    for (const s of [-1, 1]) {
      const x = s * 10.24
      box(x, 1.38, 1.26, 2.63, 0, 23.41, 0xf3efde)
      bar([x, 17, 2.68], [x, 17.86, 3.8], 0.064, 0x52646b)
      box(x, 3.8, 1.22, 0.18, 17.72, 18.28, 0x46474b)
      face(x, 3.69, 1, 17.8, 18.23, 0xfff5db)
    }
    face(0, 1.48, 18.88, 10.29, 21.84, 0xf7f5ea)
    for (const y of [10.43, 21.6]) face(0, 1.5, 18.8, y, y + 0.19, 0x9d2935)
    for (let i = -4; i < 5; i++)
      face(i * 2.05, 1.52, 1.97, 10.59, 11.98, [0xbe7864, 0x92846e, 0xceae71, 0x657d8e][(i + 4) % 4])
    // Printed wrap on the side of the entrance, with faded colour panels
    // and the joints in the vinyl following the anchors at the parapet.
    for (const side of [-1, 1]) {
      const x = side * 17.83
      box(x, 1.08, 13.72, 1.92, 0, 22.24, 0xc8c4b6)
      surface.wall('concrete', x, 2.06, 13.7, 0.06, 22.18, 4, 3, 0xe0ded4)
      for (const s of [-1, 1]) {
        const mid = x + 4.79 * s
        face(mid, 2.1, 3.67, 2.41, 20.87, 0xe4e3db)
        face(mid, 2.14, 3.67, 18.44, 19.33, 0x993645)
        for (let j = 0; j < 6; j++) {
          const u = mid + ((j % 2) - 0.5) * 1.53,
            y = 3.15 + Math.floor(j / 2) * 4.76
          face(
            u,
            2.14,
            1.48,
            y,
            y + 4.33,
            [0x8fa19e, 0xb28462, 0xafa9a3, 0x9c6758, 0x6b7987, 0xbab5ae][j]
          )
          face(u, 2.17, 1.1, y + 0.84, y + 1.06, 0xd9dad2)
        }
      }
      for (const h of [2.39, 20.89]) bar([x - 6.61, h, 2.23], [x + 6.61, h, 2.23], 0.05, metal)
    }
    box(0, 1.3, 23, 2.8, 22.41, 23.33, 0xeee7dd)
    label('Traki', 0, 16.4, 1.53, 18, 6.7, null, '#a51f35', 'bold italic')
    for (const s of [-1, 1]) d.pole(s * 10.4, 0, 1.58, 0.08, 21.4, 0x777772)
  }
  {
    const { box, label, d, windows, face, bar } = site(43, 743.7, 1088, -1.535)
    // Deep soffit with inset downlights above the two retail counters.
    box(0, 1.12, 32, 2.61, 3.36, 4.93, 0x9b9189)
    box(0, 1.19, 31.94, 2.43, 3.27, 3.36, 0x564334)
    for (let i = -3; i <= 3; i++) {
      const x = i * 5 - 1.5
      box(x, 1.95, 0.61, 0.59, 0, 3.36, 0xd2c39e)
      box(x, 1.95, 0.65, 0.62, 0, 0.67, 0x855438)
      for (const z of [0.71, 1.94])
        for (const dx of [-1.42, 1.42]) box(x + dx, z, 0.128, 0.12, 3.24, 3.28, 0xfff7da)
    }
    face(-1.18, 2.46, 7.78, 3.43, 4.88, 0x783e37)
    face(-1.18, 2.48, 7.69, 3.48, 4.83, 0x95b6c7)
    label('Santa María', -0.78, 4.08, 2.53, 6.3, 0.94, null, '#96242b')
    label('SUPERMERCADO', -0.24, 4.61, 2.54, 3.67, 0.31, null, '#23283c')
    // Red and green enamel crest on the supermarket fascia.
    box(-4.42, 2.54, 0.58, 0.08, 3.68, 4.52, 0xe0e4db)
    for (let i = 0; i < 3; i++)
      face(-4.42, 2.595, 0.43, 3.74 + i * 0.21, 3.89 + i * 0.21, [0x316945, 0x39577b, 0xa8483b][i])
    for (let x = -10.52; x < 12; x += 1.73) {
      face(x, 2.45, 0.025, 3.38, 4.91, 0x695448)
      face(x, 2.46, 0.096, 4.14, 4.23, 0x483d36)
    }
    for (let k = 0; k < 2; k++) {
      const x = k ? 1.43 : -0.68
      windows(x, 2.08, 2.09, 0.06, 3.12, 0x242527, 2, 1)
      face(x + (k ? -0.87 : 0.87), 2.12, 0.045, 0.79, 1.47, 0xbaa790)
      face(x, 2.13, 2, 0.146, 0.31, 0x575856)
    }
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
    box(5.86, 2.71, 5.1, 0.14, 2.44, 3.2, 0x852832)
    label('DELSUR', 6.78, 2.85, 2.8, 3.12, 0.67, '#bd7c28', '#37271c')
    d.quad([4.61, 2.39, 2.83], [5.05, 2.8, 2.83], [4.61, 3.2, 2.83], [4.18, 2.8, 2.83], 0x8d2930)
    face(4.61, 2.86, 0.4, 2.72, 2.85, 0xe4a82c)
    for (const x of [3.93, 7.97]) {
      box(x, 2.78, 0.16, 0.21, 0, 2.53, metal)
      box(x, 2.78, 0.17, 0.22, 1.37, 1.78, 0xd0c6ac)
    }
    for (let i = 0; i < 7; i++)
      face(-5.28 + i * 0.41, 2.39, 0.38, 1.13, 1.78, i % 2 ? 0x6c8b59 : 0xad8b44)
  }
  {
    const { box, d, label, windows, bar, face } = site(44, -17.6, -129, -1.22)
    box(0, 1.15, 17, 0.55, 4.33, 5.38, 0xf7e6cd)
    // Upper print-shop board and the office directory below it.
    box(9.94, 3.97, 10.1, 0.12, 8.61, 10.56, 0xe4ddd0)
    label('IMPRENTA DIGITAL', 8.26, 9.72, 4.05, 5.52, 0.69, null, '#213968')
    for (let j = 0; j < 4; j++) {
      const x = 11.6 + j * 0.91
      for (let k = 0; k < 5; k++)
        face(x, 4.05, 0.76 - k * 0.046, 8.86 + k * 0.28, 8.99 + k * 0.28, 0x30323b)
    }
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
    box(-6.03, 3.41, 12.2, 0.26, 3.52, 6.95, 0x264374)
    label('C. C.   M A M Y', -6.02, 6.54, 3.56, 11.93, 0.62, '#efe5c5', '#24436c')
    for (let i = 0; i < 7; i++) {
      const x = -11.22 + i * 1.73
      face(x, 3.57, 1.67, 3.61, 6.14, 0xddd9cc)
      face(x, 3.59, 1.59, 4.61, 6, 0x29477b)
      for (let j = 0; j < 4; j++)
        face(x, 3.61, 1.4 - ((i + j) % 3) * 0.23, 4.82 + j * 0.28, 4.925 + j * 0.28, 0x9cabc6)
      for (let j = 0; j < 4; j++)
        face(
          x - 0.58 + j * 0.38,
          3.59,
          0.35,
          3.9,
          4.52,
          [0x60789a, 0x513d49, 0x7b8bad, 0x5c4842][(i + j) % 4]
        )
      face(x, 3.63, 1.55, 3.65, 3.84, 0x7b3141)
    }
    for (let j = 0; j < 2; j++) {
      const y = j * 3.42
      bar([1, y + 4.53, 3.72], [12.4, y + 1.1, 3.72], 0.064, shadow)
      bar([1, y + 4.27, 3.72], [12.4, y + 0.84, 3.72], 0.044, shadow)
      bar([1, y + 3.42, 3.72], [12.4, y + 0.04, 3.72], 0.17, 0xd0a64c)
      for (let k = 0; k < 8; k++) {
        const a = 1 + k * 1.62,
          b = y + 3.4 - k * 0.48
        bar([a, b, 3.72], [a, b + 1.12, 3.72], 0.044, metal)
      }
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 5.9
      bar([x, 10.42, 2.66], [x, 10.76, 3.84], 0.089, 0x49515b)
      box(x, 3.44, 1.1, 0.09, 0.2, 0.32, 0xe8b535)
    }
    box(-4.44, 3.27, 16.42, 0.29, 10.02, 10.38, 0xfbc331)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 24; i++) {
        const x = 1.27 + i * 0.47,
          y = 3.42 * (j + 1) - i * 0.1425
        box(x, 2.89, 0.47, 1.56, y - 0.19, y, stone)
      }
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.45
      box(x, 4.17, 1.03, 0.32, 0.032, 0.18, 0xdda92c)
      for (const s of [-1, 1]) box(x + s * 0.29, 4.17, 0.17, 0.35, 0.028, 0.187, 0x35363a)
    }
  }
  {
    const { box, windows, d, tree, flat, face, bar } = site(47, 1166, -2232, -0.448)
    box(0, -1, 27, 23, 8, 24, 0xc9c8b9)
    box(0, -1, 27.8, 23.8, 23.87, 24.27, 0x85978c)
    // Ground level runs back behind the projection of the pavement kiosk.
    box(-7.23, 16.17, 16.4, 1.09, 5.15, 7.23, 0x5c7d8a)
    face(-7.23, 16.73, 16.1, 5.34, 7, 0x436779)
    for (let i = 0; i < 16; i++) face(-14.3 + i * 0.89, 16.75, 0.46, 5.76, 6.51, 0xbdc3b6)
    for (let j = 0; j < 4; j++) {
      const y = 10.1 + j * 3.18
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 4.27
        if ((i + j) % 3) continue
        box(x + 0.43, 11.06, 0.92, 0.59, y, y + 0.51, 0x9b9992)
        face(x + 0.43, 11.37, 0.7, y + 0.071, y + 0.44, 0x535553)
        for (const h of [0.14, 0.26, 0.38]) face(x + 0.43, 11.38, 0.7, y + h, y + h + 0.032, 0xb5b1a3)
      }
    }
    // Patchwork metal panels and individual sash windows, facing the kiosk.
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 4.27
      for (let j = 0; j < 6; j++) {
        const y = 8.27 + 2.52 * j
        face(x, 11.15, 2.34, y, y + 0.89, (i + j) % 4 ? 0xaf7660 : 0xc48a70)
        for (let k = -1; k <= 1; k++) {
          face(
            x + k * 0.71,
            11.17,
            0.673,
            y + 1,
            y + 2.41,
            [0x3a5054, 0x535856, 0x777569, 0x464449][(i + j * 3 + k + 4) % 4]
          )
          face(x + k * 0.71, 11.195, 0.68, y + 1.83, y + 1.89, 0xb1aa9c)
        }
      }
    }
    // Overhead lamp arm and amber signal case above the kiosk.
    bar([-15.5, 7.03, 22], [-7, 7.29, 22], 0.092, 0xb18d43)
    bar([-15.5, 6.25, 22], [-10, 7.18, 22], 0.056, 0x906d3d)
    box(-7.13, 22, 0.6, 0.5, 5.55, 7.39, 0xb38632)
    for (const y of [5.91, 6.46, 7]) box(-7.13, 22.31, 0.4, 0.35, y - 0.18, y + 0.18, 0x262a2b)
    for (let i = -2; i <= 2; i++) {
      d.pole(i * 5.1, 0, 16.39, 0.078, 6.01, 0x8c7356)
      box(i * 5.1, 16.39, 4.97, 0.094, 5.91, 6.08, 0xdfd7bd)
      box(i * 5.1, 10.54, 0.097, 0.086, 7.95, 24.43, 0x7c7465)
    }
    box(-7, 11.7, 12.64, 1.98, 6.09, 6.54, 0x7b8792)
    for (let i = 0; i < 3; i++) tree(-12 + i * 6, 17.72, 1.85)
    for (let i = -2; i <= 2; i++) {
      const x = i * 6
      box(x, 15.04, 5.95, 1.2, 2.7, 4.8, 0xac674d)
      windows(x, 15.71, 5.84, 4.83, 6.68, 0x385d69, 3, 1)
      box(x, 15.41, 6, 2.15, 6.72, 7, 0xd8d9cd)
    }
    tree(10, 22.8, 9.5, true)
    tree(15, 22.8, 11, true)
    tree(-10.3, 22, 8.5)
    for (let k = 0; k < 9; k++) {
      const cable = (i) => [-15.5 + 3.45 * i, 7.46 - 0.79 * sin((i * Math.PI) / 9), 22.03]
      bar(cable(k), cable(k + 1), 0.03, 0x29292a)
    }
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
      box(x, 10.6, 2.17, 0.32, 8, 24, i % 2 ? 0xb9927d : 0xae846b)
      windows(x, 10.82, 2.17, 9, 23.7, 0x647371, 2, 6)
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
    const { box, d, windows, bar, band, scrub, face, surface } = site(49, 1276, -1308, 0.85)
    const limestone = 0xc6ae93
    surface.floor('pavers', 4, 5.5, 35, 11, 0.06, 10, 4, 0xcfcbc5)
    for (let j = 0; j < 3; j++) {
      const y = 4.57 + 3.53 * j
      for (let i = 0; i < 3; i++) box(3.2 + i * 7.6, 4.35, 7.47, 0.19, y, y + 0.19, 0xd6baa1)
    }
    for (let j = 0; j < 8; j++) scrub(-5.71 + j * 1.32, 6.11, 0.74 + 0.63 * cos(j * 5), 0xc0cb9c)
    box(-1.1, 9, 0.46, 0.46, 0, 1.24, 0x706e60)
    bar([-1.1, 10, 9], [-1.1, 11.55, 9], 0.053, stone)
    bar([-2.21, 10.5, 9], [0.01, 10.5, 9], 0.074, stone)
    // Set the stair behind a glazed entrance instead of a blank plinth.
    box(-6, 0.25, 12, 1.45, 0, 18, limestone)
    windows(-5.06, 1.04, 9.92, 0.11, 4.42, 0x253343, 8, 2)
    box(-4.68, 2.3, 11.36, 4.61, 3.74, 4.31, 0x6d6556)
    for (const x of [-9.9, -6.42, -2.85, 0.49]) d.pole(x, 0, 4.31, 0.17, 3.95, 0xbcb7ac)
    box(-6.06, 4.41, 7.8, 0.73, 3.72, 4.32, 0x847665)
    for (const y of [3.84, 4.18]) face(-6.06, 4.79, 7.75, y, y + 0.061, 0xd4cabc)
    for (let i = 0; i < 3; i++) {
      const x = 3.65 + 5.25 * i
      box(x, 4.43, 5.13, 0.21, 2.51, 3.58, [0x3b6683, 0xbca883, 0xd1a942][i])
      face(x, 4.56, 4.86, 3.36, 3.44, 0xe1c8a3)
      face(x, 4.56, 4.86, 2.63, 2.72, 0xb1a790)
      windows(x, 4.51, 4.32, 0.37, 2.42, 0x24313a, 4, 1)
    }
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
    for (const [x, y] of [
      [1.1, 4.58],
      [9, 8.11],
      [1.1, 11.64],
    ]) {
      box(x, 4.02, 1.86, 2.21, y - 0.36, y, 0xa29584)
      box(x + 0.78, 4.82, 0.26, 0.36, 0.04, y, 0xada08c)
      bar([x - 0.9, y + 1.09, 5.11], [x + 0.9, y + 1.09, 5.11], 0.055, metal)
      for (const u of [-0.89, 0.89]) bar([x + u, y, 5.11], [x + u, y + 1.09, 5.11], 0.043, metal)
    }
    for (let j = 0; j < 2; j++) {
      const y = 4.58 + j * 3.53,
        start = j ? 9 : 1.1,
        end = j ? 1.1 : 9
      bar([start, y, 4.59], [end, y + 3.53, 4.59], 0.22, 0x997d65)
      for (const h of [0.41, 0.74, 1.08])
        bar([start, y + h, 4.68], [end, y + h + 3.53, 4.68], 0.036, metal)
      for (let k = 0; k < 12; k++) {
        const x = start + ((end - start) * k) / 12,
          step = y + (3.53 * k) / 12
        box(x, 4.37, 0.72, 0.86, step - 0.17, step + 0.08, 0x988574)
        bar([x, step, 4.7], [x, step + 1.07, 4.7], 0.035, metal)
      }
    }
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
    // Shade for the vendor beside the market doors.
    d.pole(3.35, 0, 9.56, 0.042, 2.85, 0x645955)
    band(3.35, 9.56, 1.63, 2.39, 0.08, 2.93, 0xb73342, 10)
    band(3.35, 9.56, 1.63, 2.22, 1.63, 2.39, 0xe34856, 10)
    box(3.35, 9.54, 1.47, 0.88, 0.13, 0.89, 0x525553)
    box(3.35, 9.54, 1.55, 0.94, 0.89, 0.97, 0xb6aca0)
    for (let j = 0; j < 7; j++)
      d.pole(2.78 + j * 0.17, 0.97, 9.71, 0.064, 0.21, j % 2 ? 0xb74634 : 0xd9a655)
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
    for (let j = -5; j <= 5; j++) {
      box(j * 0.86, 8.86, 0.058, 0.08, 4.47, 6.78, 0x342c2b)
      box(j * 0.86, 8.81, 0.14, 0.21, 6.52, 6.61, 0xffedc4)
      box(j * 0.86, 7.91, 0.13, 0.21, 6.52, 6.61, white)
    }
    flat(0, 12.7, 28, 1.55, 0.105, 0x9b9180)
    box(0, 13.6, 32, 0.21, 0.04, 0.15, 0xf2b732)
    band(12, 5, 2.37, 0, 2.37, 8.46, 0xf0e0bd)
    band(12, 5, 2.38, 8.47, 0, 8.47, 0xd9ccb6)
  }
  {
    const { box, bar, flat, d, label, face, surface } = site(55, -3018, 2274, 0)
    // Unare. A long double aisle under a sloping corrugated canopy. The
    // shutters and display cases share the same bay spacing as the trusses.
    flat(0, 0, 16, 32, 0.092, 0x6f6961)
    for (let i = -7; i <= 7; i++) flat(0, i * 2, 16, 0.036, 0.098, 0x544d46)
    for (let k = -5; k <= 5; k++) flat(k * 1.4, 0, 0.024, 32, 0.101, 0x5c504a)
    surface.floor('polished', 0, 0, 15.87, 31.96, 0.115, 4, 7.3, 0xc0b8ae)
    for (let j = 0; j < 6; j++) {
      const z = 11.83 - j * 4.63
      flat(-0.1, z, 1.32, 0.71, 0.123, 0x403736)
      flat(-0.1, z, 1.28, 0.66, 0.128, 0x6c6962)
      for (const s of [-1, 1]) flat(s * 0.5 - 0.1, z, 0.049, 0.24, 0.137, 0x352e2a)
      for (let i = -4; i <= 4; i++) {
        flat(-2.34 + i * 0.075, z, 0.037, 0.28, 0.131, 0x413b36)
        flat(
          0.22 * sin(i * 3.27 + j),
          z + 1.13 + 0.38 * cos(i * 3.2),
          0.023 + 0.014 * cos(i),
          0.056,
          0.13,
          0x493e3b
        )
      }
    }
    // One pitched plane over the passage, with a clerestory over the stalls.
    const roof = (x) => 4.91 - 0.115 * x
    for (const s of [-1, 1]) {
      d.quad(
        [0, roof(0), -15.5],
        [s * 7, roof(s * 7), -15.5],
        [s * 7, roof(s * 7), 15.5],
        [0, roof(0), 15.5],
        0x17524c
      )
      for (let j = 0; j < 64; j++) {
        const x = j * 0.11 * s,
          y = roof(x) - 0.048
        box(x, 0, 0.037, 31, y - 0.041, y + 0.014, 0x7b9d91)
      }
      for (let j = 0; j < 4; j++) {
        const x = j * 2 * s,
          y = roof(x) - 0.117
        box(x, 0, 0.13, 31, y - 0.19, y, 0x386273)
      }
      box(s * 5.06, 0, 1.81, 30, 0.13, 1.94, 0xc6f457)
      box(s * 5.06, 0, 1.85, 30, 0.11, 0.55, 0xe56c58)
      for (let i = -5; i <= 5; i++) {
        const z = i * 2.8
        const h = roof(4.11 * s)
        box(4.11 * s, z, 0.135, 0.131, 0, h - 0.12, 0x31627b)
        bar([s * 4.08, h - 0.19, z], [0, roof(0) - 0.19, z], 0.093, 0x355f75)
        bar([s * 4.08, h - 1.15, z], [s * 2.3, roof(2.3 * s) - 0.27, z], 0.053, metal)
        const y = roof(1.58 * s) - 0.36
        box(s * 1.58, z, 0.48, 0.22, y, y + 0.066, 0xffffee)
        surface.floor('lamp', s * 1.58, z, 0.61, 0.31, y - 0.012, 1, 1, 0xfffceb)
        box(s * 1.58, z, 0.54, 0.24, y + 0.061, y + 0.141, metal)
        if (s > 0) {
          const mesh = (dz, b) => [4.07, b, z + dz]
          surface(
            'grill',
            [mesh(-1.32, 3.15), mesh(1.32, 3.15), mesh(1.32, 4.16), mesh(-1.32, 4.16)],
            2.9,
            1.6,
            0x465c67
          )
          box(4.07, z, 0.053, 2.73, 3.12, 3.17, 0x495d68)
          bar([4.03, 3.13, z], [3.89, 1.84, z], 0.015, 0x232532)
          bar([3.89, 1.84, z], [3.61, 1.52, z + 0.16], 0.016, 0x232532)
        }
      }
    }
    for (let i = -5; i <= 5; i++) {
      const z = i * 2.8
      if (i % 3 !== 0) {
        box(-4.34, z, 0.42, 2.54, 0.12, 3.43, 0xb5b4a9)
        const shutter = (u, y) => [-4.11, y, z + u]
        surface(
          'shutter',
          [shutter(1.26, 0.17), shutter(-1.26, 0.17), shutter(-1.26, 3.32), shutter(1.26, 3.32)],
          1,
          1
        )
        box(-4.09, z, 0.063, 0.14, 0.17, 0.35, 0x413d39)
        box(-4.09, z, 0.044, 2.55, 0.13, 0.19, metal)
      } else {
        box(-4.35, z, 0.48, 2.54, 0.18, 3.51, 0x23313b)
        box(-3.91, z, 0.77, 2.38, 0.09, 1.13, 0x82614b, 0xd5b696)
      }
      box(-4.21, z, 0.45, 2.62, 3.31, 3.86, i % 2 ? 0xeeb35b : 0xac472b)
      if (i % 2) {
        // Blue plastic seat beside the shutter.
        box(-3.32, z - 0.76, 0.47, 0.47, 0.43, 0.49, 0x205668)
        box(-3.32, z - 0.98, 0.47, 0.056, 0.49, 0.89, 0x1b495c)
        for (const u of [-0.18, 0.18])
          for (const w of [-0.18, 0.18])
            bar(
              [-3.32 + u, 0.462, z - 0.76 + w],
              [-3.32 + 1.16 * u, 0.115, z - 0.76 + 1.16 * w],
              0.028,
              0x255f67
            )
      }
    }
    for (let k = 0; k < 6; k++) {
      const z = 8.63 - k * 3.95
      const x = 2.61
      box(x, z, 3.6, 1.51, 0.14, 0.6, 0x8c928b, 0x91aaa2)
      face(x, z + 0.773, 3.44, 0.23, 0.57, 0x5f786c)
      box(x, z - 0.45, 3.58, 0.59, 0.56, 1.74, 0x6d7f7a)
      surface.wall('aluminum', x, z + 0.78, 3.44, 0.23, 0.57, 1, 1, 0x96aeae)
      box(x, z + 0.31, 3.43, 0.76, 0.59, 0.72, 0xb2c0c0, 0xe0e4de)
      for (let i = -9; i <= 9; i++) {
        const u = x + i * 0.166
        if (k % 2 === 0) {
          // Catch on a bed of ice. Each fish has a dark back, belly and tail.
          const pt = (dx, b, w) => [u + dx, b, z + w]
          const h = 0.83 + 0.07 * sin(i * 6.98)
          const nose = pt(0.029, h, 0.64),
            tail = pt(-0.023, 0.89, 0.04),
            top = pt(0, h + 0.128, 0.31)
          for (const side of [-1, 1]) {
            const rib = pt(0.082 * side, h, 0.38)
            d.tri(nose, rib, top, i % 3 ? 0xc7e1e8 : 0x8eafb5)
            d.tri(tail, rib, top, 0x98adb6)
            d.tri(nose, rib, pt(0, 0.708, 0.31), 0xd0d9d8)
          }
          d.tri(tail, pt(0.078, 0.924, -0.094), pt(-0.078, 0.924, -0.094), 0x777f7c)
        } else
          box(
            u,
            z + 0.28,
            0.153,
            0.58,
            0.72,
            0.92 + 0.066 * sin(i * 3.82),
            i % 2 ? 0xb15e4d : 0xdb8b5a
          )
        if (i % 4 === 0) {
          box(u, z + 0.16, 0.095, 0.044, 1.32, 1.39, 0xffffff)
          box(u, z + 0.16, 0.027, 0.039, 1.38, 1.59, 0x404d4c)
          face(u, z + 0.195, 0.047, 1.31, 1.358, 0xffffef)
        }
      }
      for (let i = 0; i < 4; i++) {
        const u = x - 1.21 + i * 0.8
        box(u, z + 0.59, 0.052, 0.12, 0.72, 0.85, metal)
      }
      box(x, z + 0.24, 3.44, 0.063, 1.56, 1.602, 0xffffea)
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 0.61
        bar([u, 1.62, z + 0.44], [u, 1.41, z + 0.46], 0.011, 0x2c3633)
        box(u, z + 0.47, 0.081, 0.071, 1.32, 1.41, 0xf9ffff)
        surface.wall('lamp', u, z + 0.515, 0.135, 1.265, 1.427, 1, 1, 0xe6faff)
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
    box(0, -9.57, 8.04, 0.12, 3.15, 4.11, 0x386968)
    label('MERCADO DE UNARE', 0, 3.63, -9.48, 5.87, 0.64, null)
    box(0, 15.35, 9, 0.16, 4.26, 5.33, 0x304c48)
  }
  {
    // The library's curved blue bay is supported on a central ochre spine.
    const { d, box, face, surface } = site(62, 2011, -96, -2.482)
    box(0, 0.32, 29, 0.97, 0, 21, 0x923b2c)
    for (const s of [-1, 1]) {
      box(s * 9.3, 1.08, 8.69, 1.45, 0, 21.2, 0x61333c)
      surface.wall('brick', s * 9.3, 1.83, 8.69, 0, 21.2, 5.25, 16, 0x777ee8)
      surface.wall('brick', s * 4.29, 1.83, 1.44, 0, 21.2, 0.88, 16, 0x777ee8)
      for (let j = 1; j < 5; j++) {
        const y = j * 4.52
        box(s * 8.68, 1.852, 9.8, 0.032, y, y + 0.06, 0x764954)
      }
      box(s * 8.81, 1.97, 0.91, 0.33, 0.1, 21.3, 0x454853)
      for (let j = 0; j < 4; j++) {
        const y = 5 * j + 0.38
        face(s * 8.81, 2.15, 0.73, y, y + 3.87, 0xa9c8e5)
        box(s * 8.81, 2.14, 0.78, 0.34, y + 3.91, y + 4.11, shadow)
      }
      for (let i = 0; i < 4; i++) face(s * 12.8, 1.85, 1.09, i * 5 + 0.4, i * 5 + 3.2, 0xc8c9d5)
    }
    for (const s of [-1, 1]) {
      face(s * 12.8, 1.74, 1.1, 0.4, 20.4, 0x708596)
      box(s * 14, 1.55, 0.84, 1.35, 0, 21.5, stone)
    }
    const point = (i, y, r = 1) => [
      3.69 * r * sin((i * Math.PI) / 16),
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
          [0x4567b4, 0x6082c5, 0x4463ae, 0x486bb8][(i + 8) % 4],
          -1792.01,
          0.01,
          -0.98,
          1.98
        )
        const frame = (u, v) => point(u, v, 1.008)
        d.quad(
          frame(i, y),
          frame(i + 0.057, y),
          frame(i + 0.057, y + 4.4),
          frame(i, y + 4.4),
          0x1f2f45
        )
        for (const k of [1.96, 3.6])
          d.quad(
            frame(i, y + k),
            frame(i + 1, y + k),
            frame(i + 1, y + k + 0.042),
            frame(i, y + k + 0.042),
            0x222d40
          )
        d.quad(
          point(i, y + 4.4, 1.08),
          point(i + 1, y + 4.4, 1.08),
          point(i + 1, y + 4.94, 1.08),
          point(i, y + 4.94, 1.08),
          0x202431
        )
        d.tri(point(i, y + 4.4, 1.08), point(i + 1, y + 4.4, 1.08), [0, y + 4.4, 1], 0x29252d)
      }
    }
    for (let i = -8; i < 8; i++) {
      d.quad(
        point(i, 19.84, 1.26),
        point(i + 1, 19.84, 1.26),
        point(i + 1, 21.2, 1.28),
        point(i, 21.2, 1.28),
        0x394050
      )
      d.tri(point(i, 19.84, 1.26), point(i + 1, 19.84, 1.26), [0, 19.84, 1], 0x242632)
    }
    box(0, 4.32, 0.34, 0.51, 0, 21, 0x937444)
    face(0, 4.59, 0.19, 0.15, 21, 0xc3a264)
  }
  {
    const { d, box, bar, flat, face, stoneSurface, scrub, surface } = site(70, 869, -72, -2.38, 93)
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
    surface.floor('soil', 0, 34, 59, 12.82, 0.154, 12.1, 3.7, 0xdea86e)
    surface.floor('brick', 0, 0, 55, 29, 4.14, 14, 9, 0x97938a)
    for (let j = 0; j < 94; j++) {
      const x = 31 * sin(j * 46.27),
        z = 38.25 + cos(j * 17.64) * 1.79
      surface.wall(
        'grass',
        x,
        z,
        1.17 + 0.42 * sin(j),
        0.06,
        0.46 + 0.28 * cos(j * 7.29),
        1,
        1,
        0xdbb474
      )
      if (j % 3 === 0)
        box(x, z, 0.39, 0.27, 0.064, 0.22 + 0.043 * sin(j * 7.31), 0x875738, 0xab7851, j * 0.43)
    }
    for (let j = 0; j < 15; j++) {
      const x = -26 + j * 3.6
      bar([x, 3.51, 25.26], [x + 0.03, 4.94 + 0.27 * sin(j), 25.42], 0.052, 0x5c4334)
      bar([x, 4.86, 25.41], [x + 2.19, 3.57, 25.42], 0.033, 0x5e422d)
    }
    box(0, -2, 57, 55, 3.49, 4.13, 0x99806b, 0xb0a091)
    box(0, 0, 55, 27, 0, 3.51, 0x3a3231)
    for (let i = -6; i <= 6; i++) {
      const x = i * 4.36
      for (const z of [-27, -19, 17.5, 24.8]) box(x, z, 0.65, 0.58, 0.06, 3.67, cement)
      box(x, 23, 0.63, 5, 0.15, 0.59, cement)
      if (i === 3 || i === 4) {
        box(x + 1.64, 23.51, 3.81, 1.98, 0.12, 3.5, 0xced0c5)
        surface.wall('concrete', x + 1.64, 24.52, 3.7, 0.13, 3.5, 1, 1, 0xfffbef)
      }
      if (i < 0) bar([x, 3.04, 24.98], [x + 2.18, 0.25, 23.72], 0.04, 0x61483a)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const z = 21 - i * 4.24,
          x = s * (15.6 - 0.19 * i),
          h = 12.92 - i * 0.51
        box(x, z, 1.54, 4.31, 4.12, h, i % 2 ? 0x978779 : 0x9f8c79)
        box(x, z + 2.01, 1.81, 0.25, 4.11, h + 0.04, 0x8c7666)
        formwork(x - 0.788 * s, z - 0.14, 3.94, h, -s * Math.PI * 0.5, i % 2 ? 0x695c4e : 0x7d7264)
        for (let k = 0; k < 6; k++)
          d.pole(x, h, z + 1.81 - k * 0.67, 0.048, 1.9 + 0.75 * sin(k * 37 + i), iron)
        if (i % 2 === 0) box(x + s * 0.82, z, 0.091, 4.11, 6.66, 6.78, 0x7d7169)
      }
      for (let i = s < 0 ? 1 : 0; i < (s < 0 ? 2 : 4); i++) {
        const x = s * (13 + i * 2.51),
          h = 11.4 + 0.54 * i
        box(x, 22, 2.58, 1.56, 4.13, h, cement)
        box(x - 1.23, 22.87, 0.14, 0.31, 4.13, h, 0x847563)
        formwork(x, 22.81, 2.51, h, 0, i % 2 ? 0xc5ac99 : 0xd7bea8)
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
    for (let i = -7; i <= 7; i++) {
      const x = i * 3.83
      box(x, 24.9, 0.23, 0.1, 3.5, 4.33, 0x725343)
      bar([x, 4.13, 24.8], [x + 0.21, 5.09 + 0.29 * sin(i), 24.8], 0.032, iron)
    }
    for (const h of [5.9, 8.1, 10.2]) box(16.7, 22.8, 10, 0.18, h, h + 0.086, 0x897263)
    surface.wall('fence', 0, 38.08, 63.9, 0.07, 2.46, 21, 1.3, 0xd49e76)
    surface.wall('brick', 23, 35.27, 12, 0.1, 2.12, 3, 1, 0xc68372)
    for (let j = 0; j < 13; j++) d.pole(-10 + j * 1.52, 4.11, -2, 0.063, 2.49 + sin(j) * 1.61, iron)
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
      for (let j = side < 0 ? 7 : 0; j < (side < 0 ? 14 : 28); j++) {
        const x = side * (11.81 + j * 0.355)
        const h = 11.38 + 0.54 * Math.floor(j / 7)
        const y = h - 1.1 - 1.01 * sin(x * 52)
        face(x, 22.879, 0.054 + 0.037 * cos(x * 19.2), y, h, 0x746153)
        if (j % 3 === 0) bar([x, h, 22.69], [x + 0.24 * sin(j), h + 1.88, 22.69], 0.029, iron)
      }
      for (let y = 5.48; y < 10.8; y += 1.41) {
        face(side < 0 ? -15.5 : 16.9, 22.91, side < 0 ? 2.53 : 10.22, y, y + 0.045, 0x8f7160)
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
    const { box, d, bar, windows, flat, surface, scrub } = site(37, -1347.8, 433.85, 0.344)
    surface.floor('pavement', 0, 34.5, 67, 10.2, 0.043, 14, 3, 0xaaabb3)
    surface.floor('pavement', 0, 49.5, 21, 19.8, 0.043, 4, 4, 0xaaabb3)
    for (const side of [-1, 1])
      for (const v of [31.95, 34.6, 37.25, 47.5, 50.4, 53.3]) {
        flat(6.19 * side, v, 4.63, 1.87, 0.05, 0x534d4b)
        flat(6.19 * side, v, 3.94, 1.7, 0.053, 0x2b2929)
      }
    for (let i = -4; i <= 4; i++) {
      const z = 14.09 - 0.0075 * (i * 5.74) ** 2
      box(5.74 * i, z, 5.71, 1.07, 7.81, 8.15, 0x423a37, 0x625a57, -Math.atan(0.015 * i * 5.74))
      d.pole(5.74 * i, 0, z, 0.12, 8.18, 0x675d58)
    }
    // The parking aisle points straight at the glazed doors.
    for (const z of [38.5, 47.8]) {
      flat(0, z, 0.59, 1.9, 0.082, white)
      d.tri([-1.02, 0.082, z - 0.61], [0, 0.082, z - 2.12], [1.02, 0.082, z - 0.61], white)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) flat(s * 6.5, 31 + i * 1.64, 5, 0.069, 0.08, 0xe6d49e)
      for (let j = 0; j < 9; j++) scrub(s * (31 + j * 1.05), 16, 1 + 0.33 * cos(j), 0xa7bb76)
      const x = s * 21
      d.pole(x, 0, 32, 0.094, 19, 0xcdb894)
      for (let k = 0; k < 4; k++)
        box(x + cos(k * 1.57) * 0.45, 32 + sin(k * 1.57) * 0.45, 0.51, 0.74, 18.68, 18.95, 0x555456)
    }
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
      // Dark horizontal louvres, exposed tie rods and continuous coping.
      for (let k = 0; k < 23; k++) {
        const y = 8.32 + k * 0.347
        d.quad(
          curve(l, y, 0.122),
          curve(r, y, 0.122),
          curve(r, y + 0.063, 0.048),
          curve(l, y + 0.063, 0.048),
          k % 4 ? 0x484249 : 0x615b5a
        )
      }
      bar(curve(l, 8.15, 0.16), curve(l, 16.54, 0.16), 0.09, 0x797476)
      bar(curve(l, 14.98, 0.21), curve(r, 14.98, 0.21), 0.11, 0x75838b)
      bar(curve(l, 8.37, 0.25), curve(r, 8.37, 0.25), 0.13, 0x65717a)
      bar(curve(l, 16.57), curve(r, 16.57), 0.14, metal)
      if (i % 2 === 0) {
        box(l + 3.7, curve(l + 3.7, 0, -1)[2], 0.98, 1.02, 0, 4.06, 0xbcae95)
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
    const { d, box, label, windows, face } = site(40, 799, -964.4, 0.072)
    box(0, 1.09, 10.21, 0.64, 3.42, 3.77, 0x302934)
    for (const s of [-1, 1]) box(4.62 * s, 1.14, 0.31, 0.57, 0.01, 3.54, 0x222628)
    face(0, 1.14, 7, 0.45, 3.36, 0x536256)
    box(0, 0.74, 14, 0.62, 3.72, 10.07, 0x36242f)
    windows(0, 1.09, 9.2, 0.16, 3.54, 0x192e2c, 5, 2)
    // A fan of violet light strikes the rough split-face stone at
    // each end of the sign. Encode it on the masonry at build time.
    const wash = [0x342e23, 0x463236, 0x572347, 0x8f386a, 0xbe398f, 0xf566cf, 0xffade9]
    for (let j = 0; j < 39; j++) {
      const y = 3.74 + 0.144 * j
      for (let k = -4; k <= 4; k++) {
        const x = k * 1.5 - 0.75
        const seam = 0.7 + 0.52 * sin(8 * k + j * 6.7)
        for (const [l, r] of [
          [0, seam * 0.55],
          [seam * 0.55, seam],
          [seam, seam * 0.5 + 0.75],
          [seam * 0.5 + 0.75, 1.5],
        ]) {
          const t = Math.abs(x + (l + r) / 2)
          const light = 5.65 - (3.8 * Math.abs(5.43 - t)) / (1 + j * 0.044) - j * 0.042
          const noise = sin(k * 49 + j * 13 + l * 62)
          const c = wash[clamp(Math.round(light + 1.67 * noise + 0.44 * sin(14 * j + 7 * r)), 0, 6)]
          d.quad(
            [x + l, y, 1.08],
            [x + r - 0.024, y, 1.08],
            [x + r - 0.024, y + 0.127, 1.14 + 0.046 * noise],
            [x + l, y + 0.127, 1.14 + 0.045 * cos(j * 11 + k)],
            c
          )
        }
      }
    }
    for (let j = 0; j < 5; j++) box(0, 1.4, 13.6, 0.14, 9.45 + j * 0.14, 9.53 + j * 0.14, 0x492737)
    box(0, 1.44, 9.8, 0.18, 3.61, 3.75, 0x24272a)
    box(0, 1.47, 9.64, 0.18, 3.51, 3.6, 0x30513c)
    face(0, 1.24, 6.34, 0.24, 3.37, 0x465848)
    for (const s of [-1, 1]) {
      box(s * 4.61, 1.47, 0.19, 0.41, 0.04, 3.72, 0x191e20)
      box(s * 4.95, 1.28, 0.27, 0.53, 3.4, 3.89, 0x29282a)
      face(s * 4.95, 1.552, 0.146, 3.67, 3.75, 0xffd8ff)
    }
    label('Lagar’s', 0, 7.12, 1.28, 10.88, 4.08, null, '#100d13', '900', true)
    label('Lagar’s', 0, 2.15, 1.26, 5.34, 1.78, null, '#dedcc7', 'bold italic')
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
    // The projecting deck on the hotel's eastern return faces the avenue.
    for (const s of [-1, 1]) {
      box(26.76, s * 10, 5.34, 21, 8.37, 8.67, 0x625a51)
      for (let j = 0; j < 6; j++) {
        const z = (2.28 + j * 3.82) * s
        box(28, z, 0.59, 0.48, 0.14, 8.39, 0x958675)
        tree(29.5, z, 5.2 + 0.94 * sin(j))
      }
      for (let k = 0; k < 3; k++)
        box(29, s * 10, 0.15, 20, 8.79 + 0.41 * k, 8.86 + 0.41 * k, 0x555356)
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
    const { box, flat, d, tree, windows, label, surface, scrub } = site(89, -3259, 1058.4, 0.446, 103)
    // Ochre terminal, columns and long, white drop-off canopy.
    flat(0, 10, 118, 21, 0.064, 0x968c7f)
    box(0, -1, 75, 3, 0, 9.74, 0xcda654, 0xcac4ba)
    windows(0, 0.58, 75, 0.18, 6.36, 0x1f292e, 61, 4)
    for (let i = -3; i <= 3; i++) box(3 + i * 11, 0.71, 1.07, 0.54, 0, 6.62, 0xd4ad58)
    box(0, 1.1, 75, 1, 6.3, 9.89, 0xe5b955)
    box(-18, 7, 27, 16, 5.42, 7.82, 0xb5babc)
    d.pole(-26, 0, 13.94, 0.32, 5.45, white)
    surface.wall('cladding', -18, 15.025, 26.99, 5.43, 7.82, 5, 1.8, 0xd0d5db)
    for (let i = 0; i < 9; i++) box(-5.1 - 3.09 * i, 15.04, 0.044, 0.05, 5.42, 7.82, 0x969a91)
    // Short mullions sit below the fascia. Leave both lines of lettering clear.
    for (let i = -5; i <= 5; i++) {
      const x = 3 + i * 2.06
      box(x, 1.54, 0.042, 0.16, 6.21, 6.67, 0xcc9d44)
      scrub(x, 5.42, 0.75 + 0.27 * cos(i * 13.1), 0xb9ce69)
    }
    for (let i = 0; i < 28; i++) {
      scrub(-15.42 + 1.28 * i, 5.88, 1.94 + cos(i * 2.36) * 0.69, 0x98b45c)
      if (i % 4 === 0) scrub(-15.42 + 1.28 * i, 23, 0.38, 0x84a33a)
      if (i % 3 === 2) tree(-4 + i * 0.78, 4.91, 3.12 + sin(i) * 1.19, true)
    }
    box(-18.1, 7, 19, 16, 5.25, 5.45, 0x848687)
    for (const x of [-21.4, -16.6, -11.9, -6.28]) {
      d.pole(x, 0.18, 13.96, 0.39, 5.11, 0x999da1)
      d.pole(x, 0, 13.96, 0.42, 0.26, 0x616362)
    }
    for (let i = 0; i < 4; i++)
      box(-10.7, 13.95 - i * 0.34, 11, 0.35, 0.06, 0.145 + i * 0.13, 0x91897e)
    box(2.5, 6.18, 18.3, 0.38, 0.11, 0.69, 0xead394, white)
    label('AEROPUERTO INTERNACIONAL', 4, 8.86, 1.83, 19.6, 1.34, null, '#24262b')
    label('MANUEL CARLOS PIAR', 4, 7.48, 1.83, 15.6, 1.38, null, '#24262b')
    for (const x of [-12.1, 0.45, 10.52]) {
      flat(x, 11.6, 4.54, 1.93, 0.072, 0x3a3432)
      flat(x, 11.6, 3.86, 1.77, 0.075, 0x252326)
    }
    for (const x of [-4, 13, 21, 28, 41, -38, -46]) {
      box(x, 4, 6, 3, 0.06, 0.6, 0xd1bb8a, 0x63812c)
      tree(x, 4, 6.6, true)
      tree(x + 2, 4, 2.2)
      tree(x - 2, 4, 2)
    }
    box(0, 16, 111, 0.3, 0, 0.14, 0xe8b238)
    surface.floor('soil', -2, 22.56, 41, 3.4, 0.082, 9, 2, 0xb09677)
    surface.floor('grass', -2, 24.35, 41, 2.8, 0.086, 9, 1, 0x91a86a)
    for (let i = -10; i <= 10; i++) flat(i * 5.35, 18.7, 0.12, 4.8, 0.072, 0xe9c453)
  }
  {
    const { d, box, bar, flat, windows, tree, surface } = site(90, -1878, 864, -0.391)
    flat(0, 8, 63, 24, 0.014, 0x79716a)
    flat(0, 22, 74, 14, 0.063, 0x6c6664)
    flat(0, 32, 24, 11, 0.065, 0x77716e)
    // Grass verges follow the radius of the bus loop. Break the puddle
    // into a worn outer rim, damp gravel and shallow, muddy water.
    surface.floor('concrete', -2, 28, 26, 31, 0.078, 6, 8, 0x817872)
    const shoulder = (i) => 11.2 - 2.46 * sin(i * 0.24)
    for (let i = 0; i < 16; i++) {
      const z = 26 + i * 1.32
      for (const s of [-1, 1]) {
        const x = s * shoulder(i)
        if (i < 15)
          surface(
            'concrete',
            [
              [x, 0.098, z],
              [s * 23, 0.098, z],
              [s * 23, 0.098, z + 1.32],
              [s * shoulder(i + 1), 0.098, z + 1.32],
            ],
            3.7,
            1,
            0x6c8036
          )
        box(x, z, 0.28, 1.43, 0, 0.2, 0xaea595, 0xc5b985, s * 0.39 * cos(i * 0.24))
      }
      const x = sin(i * 2) * 4.42
      d.tri([x - 1, 0.085, z], [x, 0.085, z + 0.6], [x + 1, 0.085, z + 1.34], 0x413c31)
    }
    flat(-3, 26.21, 32, 11, 0.077, 0x726762)
    windows(-9, 6.78, 43, 0.12, 4.1, 0x2c323b, 19, 1)
    for (let k = -4; k < 3; k++) box(k * 5, 6.92, 0.36, 0.32, 0, 6.03, stone)
    tree(-22, 16, 8.4, true)
    tree(25, 21, 8.7)
    const rim = (j, scale, y) => {
      const a = (j * TAU) / 32,
        r = scale * (1 + 0.14 * sin(7 * a) + 0.085 * cos(11 * a))
      return [-2.54 + 2.31 * r * cos(a), y, 31 + 1.23 * r * sin(a)]
    }
    for (let j = 0; j < 32; j++) {
      d.quad(
        rim(j, 1.4, 0.082),
        rim(j + 1, 1.4, 0.082),
        rim(j + 1, 1, 0.114),
        rim(j, 1, 0.114),
        j % 3 ? 0x584c41 : 0x5c5048
      )
      d.quad(
        rim(j, 1, 0.114),
        rim(j + 1, 1, 0.114),
        rim(j + 1, 0.83, 0.087),
        rim(j, 0.83, 0.087),
        j % 5 ? 0x393330 : 0x474344
      )
      d.tri([-2.54, 0.087, 31], rim(j, 0.83, 0.087), rim(j + 1, 0.83, 0.087), 0x715744)
      if (j % 3 === 1) {
        const [x, , z] = rim(j, 1.27 + 0.16 * sin(j), 0)
        flat(x, z, 0.13, 0.078, 0.12, 0x888078)
      }
    }
    for (let i = 0; i < 12; i++)
      flat(
        -1.42 + sin(i * 6.7) * 0.46,
        30.87 + i * 0.044,
        0.28 + 0.21 * sin(i * 26),
        0.047,
        0.09,
        i % 2 ? 0x949295 : 0x747881
      )
    // Finish the inside of the canopy at the waiting platforms.
    for (let j = -3; j < 4; j++) {
      const x = j * 10
      box(x, 7.02, 9.98, 0.29, 4.22, 5.96, 0x342e29)
      box(x, 8.52, 9.98, 0.38, 5.76, 6.07, 0x5b5247)
      for (const u of [-2.2, 2.2]) box(x + u, 7.35, 1.7, 0.17, 5.28, 5.36, 0xede6d5)
    }
    for (const x of [-12.56, 11.86]) {
      d.pole(x, 0, 24, 0.074, 8.14, 0x7b7773)
      bar([x, 8.08, 24], [x, 8.91, 25.16], 0.061, 0x8a8c86)
      box(x, 25.56, 0.28, 0.86, 8.82, 8.99, 0x545150)
    }
    tree(-14.64, 23.17, 8.12, true)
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
        bar([a, 6.57, 10], [x, 8.65, 10], 0.081, 0xa3442c)
        for (let n = 1; n < 5; n++)
          bar([x + n * s, 8.37 - 0.42 * n, 9.81], [x + n * s, 5.7, 9.81], 0.052, metal)
        d.tri([a, 6, 9.88], [x, 8.42, 9.88], [x, 6, 9.88], 0x272624)
      }
      d.pole(x - 5, 0, 8.82, 0.28, 6.42, stone)
      box(x - 5, 8.74, 0.63, 0.66, 0, 1.16, 0x344e7a)
    }
  }
}
