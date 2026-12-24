// Large recreation grounds. Local coordinates follow the court or stage
// axes. Geometry and tree clearance are shared between the two cameras.
function recreationGround(x, z) {
  if (x > 1364 && x < 1515 && z > -1996 && z < -1846) return true
  if (x < -3592 && x > -3788 && z > 2836 && z < 3096) return true
  if (x > 3804 && x < 3909 && z > -2613 && z < -2563) return true
  if (x > 4031 && x < 4090 && z > -2497 && z < -2449) return true
  if (x > 3865 && x < 3976 && z > -2730 && z < -2651) return true
  if (x > 3805 && x < 3904 && z > -2562 && z < -2523) return true
  if (x > 3756 && x < 3793 && z > -2640 && z < -2604) return true
  return (
    (x - 460) ** 2 + (z - 1490) ** 2 < 28 ** 2 ||
    (x - 5910) ** 2 + (z + 2075) ** 2 < 36 ** 2 ||
    (x + 190) ** 2 + (z - 239) ** 2 < 19 ** 2
  )
}
function recreationBarrier(x, z, r) {
  if (x > 420 && x < 492 && z > 1450 && z < 1530) {
    const u = (x - 460) * 0.8 + (z - 1490) * 0.6,
      v = (z - 1490) * 0.8 - (x - 460) * 0.6
    return (
      (Math.abs(u) < 16 + r && Math.abs(v + 12) < 0.25 + r) ||
      (Math.abs(u + 16) < 0.31 + r && Math.abs(v) < 12 + r)
    )
  }
  if (x > 3880 && x < 3930 && z > -2695 && z < -2650) {
    const u = (x - 3899) * 0.99748 + (z + 2684) * 0.07094
    const v = (z + 2684) * 0.99748 - (x - 3899) * 0.07094
    if (Math.abs(u - 14) < 7 + r && Math.abs(v - 16) < 5 + r) return true
  }
  if (x > 5870 && x < 5950 && z > -2106 && z < -2040) {
    const u = Math.abs(0.94765 * (x - 5909) - 0.3193 * (z + 2081))
    const v = 0.3193 * (x - 5909) + 0.94765 * (z + 2081)
    if (u < 11 + r && v > -9 - r && v < 8 + r) return true
    if (Math.abs(u - 12.8) < 0.58 + r && Math.abs(v) < 8 + r) return true
    if (u > 12.3 - r && u < 18 + r && Math.abs(v - 8.3) < 0.51 + r) return true
    if (u > 0.68 && u < 21.3 + r && v > 13.3 - r && v < 32.4 + r) return true
  }
  if (x > -206 && x < -174 && z > 223 && z < 255) return hyp(x + 190, z - 239) < 4.7 + r
  if (x < -3610 && x > -3660 && z > 3060 && z < 3095) {
    if (hyp(x + 3629.72, z - 3089) < 1.43 + r) return true
    if (Math.abs(x + 3638) < 8 && z > 3066 && z < 3075) return true
  }
  return false
}

function buildRecreation({ site }) {
  const steel = 0x69707b,
    blue = 0x223c78,
    chalk = 0xfaf0d7
  function lamps({ d, box }, x, z, h) {
    d.pole(x, 0, z, 0.16, h, steel)
    box(x, z, 3.6, 0.23, h - 0.3, h + 1.5, steel)
    for (let i = -2; i <= 2; i++)
      for (const y of [h, h + 0.78]) box(x + i * 0.68, z, 0.56, 0.47, y, y + 0.51, chalk)
  }
  // Follow the inside and outside edges of a curved stand independently.
  // Each section spans one pair of surveyed cross-sections, including bends.
  function grandstand({ d, bar }, points) {
    function rail(i, t, h) {
      const [x, z, u, v] = points[i]
      return [x + (u - x) * t, h, z + (v - z) * t]
    }
    for (let i = 0; i < points.length; i++) {
      const p = (t, h) => rail(i, t, h)
      bar(p(0.011, 0), p(0.011, 8.1), 0.094, steel)
      bar(p(0.985, 0), p(0.985, 8.57), 0.14, blue)
      bar(p(0, 8.08), p(1, 8.55), 0.108, blue)
      bar(p(0.025, 2.63), p(0.99, 6.54), 0.14, steel)
      if (i === 0 || i === points.length - 1) continue
      bar(p(0.53, 0), p(0.53, 4.94), 0.113, blue)
    }
    for (let i = 1; i < points.length; i++) {
      const p = (t, h) => rail(i - 1, t, h),
        q = (t, h) => rail(i, t, h)
      const span = (t, h, T, H, c) => d.quad(p(t, h), q(t, h), q(T, H), p(T, H), c)
      span(0, 8.13, 1, 8.63, 0x8797aa)
      span(0, 7.94, 0, 8.13, blue)
      span(1, 8.35, 1, 8.63, blue)
      for (let j = 0; j < 4; j++) bar(p(j / 4, 8 + j * 0.125), q(j / 4, 8 + j * 0.125), 0.052, steel)
      for (let j = 0; j < 11; j++) {
        const t = 0.098 + j * 0.08,
          h = 2.96 + j * 0.31
        span(t, h, t + 0.079, h, 0xc7c3b1)
        span(t, h, t, h - 0.21, 0xb7b3aa)
      }
      for (const y of [6.29, 6.74, 7.19]) bar(p(0.983, y), q(0.983, y), 0.034, steel)
      span(0.018, 2.59, 0.018, 2.81, 0xd25d38)
      span(0.018, 2.17, 0.018, 2.59, blue)
      span(0.75, 0.17, 0.75, 2.54, 0x1b3040)
      // Bench, backrest and individual bays under the bleachers.
      span(0.5, 0.51, 0.62, 0.51, 0x8b9798)
      span(0.5, 0.41, 0.5, 0.51, 0x5976a0)
      span(0.62, 0.51, 0.64, 0.98, 0x334c70)
      bar(q(0.49, 0), q(0.49, 2.58), 0.091, 0x366396)
      bar(q(0.75, 0), q(0.75, 2.58), 0.105, 0x5b89ae)
      bar(q(0.087, 2.83), q(0.97, 6.22), 0.073, chalk)
      for (const t of [0.19, 0.49, 0.79]) {
        const bulb = p(t, 7.84 + t * 0.47)
        d.pole(bulb[0], bulb[1], bulb[2], 0.145, 0.13, chalk)
      }
      if (i % 4 === 0) {
        bar(p(0.072, 3.77), p(0.91, 6.97), 0.036, steel)
        bar(p(0.072, 3.77), p(0.072, 2.84), 0.03, steel)
        bar(p(0.91, 6.97), p(0.91, 6.2), 0.03, steel)
      }
      for (const t of [0.11, 0.27, 0.43, 0.59, 0.75, 0.91]) {
        const a = p(0.013, 0),
          b = q(0.013, 0)
        const x = a[0] * (1 - t) + b[0] * t,
          z = a[2] * (1 - t) + b[2] * t
        bar([x, 0, z], [x, 8.07, z], 0.014, 0x878a89)
      }
      for (const y of [0.8, 1.51, 2.12, 3.33, 4.43, 5.53, 6.63, 7.61])
        bar(p(0, y), q(0, y), 0.021, steel)
    }
  }
  // Ferrominera. Ways 115670737 and 115670738 describe a common boundary.
  {
    const stand = site(30, 1390, -1900, 0, 140),
      { d, bar, box } = stand
    const rim = [
      [21.2, -47.6, 12.7, -53.2],
      [-2.4, -10.9, -11, -16.2],
      [-4.2, -6.2, -13.6, -8.9],
      [-4.8, -1.5, -14.2, -2.1],
      [-3.6, 2.9, -13, 4.9],
      [-0.3, 7.3, -9.8, 11.7],
      [4.7, 10.8, -4.2, 17.6],
      [46.4, 27.5, 42.8, 36],
    ]
    const divided = []
    for (let i = 0; i < rim.length - 1; i++) {
      const n = i === 0 || i === rim.length - 2 ? 6 : 1
      for (let k = 0; k < n; k++)
        divided.push(rim[i].map((a, j) => a + ((rim[i + 1][j] - a) * k) / n))
    }
    grandstand(stand, [...divided, rim.at(-1)])
    const line = [
      ...rim,
      [105.6, 51.6],
      [116.2, 26.9],
      [122, 3.1],
      [120.5, -23.2],
      [110.5, -44.3],
      [94.2, -63],
      [74.2, -78.9],
      [48.7, -91.5],
      rim[0],
    ]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      d.tri([x, 0.077, z], [u, 0.077, v], [13, 0.077, -8], 0xad704a)
      if (i > rim.length) {
        d.quad([x, 0, z], [u, 0, v], [u, 2.57, v], [x, 2.57, z], blue)
        bar([x, 2.58, z], [u, 2.58, v], 0.068, 0xd8954c)
      }
    }
    for (const [x, z] of [
      [100, 48],
      [48, -89],
    ])
      bar([12, 0.108, -8], [x, 0.108, z], 0.067, chalk)
    for (const [x, z] of [
      [12, -8],
      [27, -1],
      [34, -16],
      [19, -23],
    ])
      box(x, z, 0.56, 0.56, 0.08, 0.147, chalk, chalk, 0.43)
    for (const [x, z] of [
      [6, -49],
      [41, 38],
      [65, -87],
      [121, -17],
    ])
      lamps(stand, x, z, 19)
  }
  // Venalum. The blue supports and white service rooms face the forecourt.
  {
    const stand = site(31, -3637, 3066, 0, 114),
      { d, box, tree } = stand
    const rim = [
      [-31, -32, -38, -27],
      [-26, -25, -33, -20],
      [-21, -18, -28, -13],
      [-16, -11, -23, -6],
      [-11, -4, -18, 1],
      [-7, 0, -12, 7],
      [-2, 1, -3, 10],
      [4, 0, 7, 8],
      [10, -3.8, 15, 3.2],
      [17, -8, 22, -1],
      [24, -12, 29, -5],
    ]
    grandstand(stand, rim)
    const outfield = [
      [52, -29],
      [33, -60],
      [24, -70],
      [13, -74],
      [-13, -69],
      [-38, -47],
    ]
    const boundary = [...rim, ...outfield, rim[0]]
    for (let i = 1; i < boundary.length; i++) {
      const [x, z] = boundary[i - 1],
        [u, v] = boundary[i]
      d.tri([x, 0.056, z], [u, 0.056, v], [0, 0.056, -15], 0xb68455)
      if (i >= rim.length) continue
      const [, , a, b] = boundary[i - 1],
        [, , c, e] = boundary[i]
      function panel(t, T, y, h, col) {
        const p = (k, Y) => [a + (c - a) * k, Y, b + (e - b) * k]
        d.quad(p(t, y), p(T, y), p(T, h), p(t, h), col)
      }
      panel(0, 1, 0, 0.73, blue)
      panel(0, 1, 0.73, 0.81, 0xd16232)
      panel(0, 1, 0.81, 2.55, 0xf1f0e8)
      panel(0, 1, 2.55, 3.79, 0x9cabb8)
      panel(0, 1, 3.79, 3.91, blue)
      for (let k = 0; k < 9; k++) panel(k / 9, k / 9 + 0.018, 2.55, 3.79, 0x737c85)
      box(a, b, 0.32, 0.32, 0, 8.66, blue)
      if (i < 6 || i > 7) box((a + c) * 0.5, (b + e) * 0.5, 0.92, 1.08, 0.91, 1.8, 0x423f46)
    }
    for (const x of [-2, 3]) box(x, 9.8, 1.46, 1, 0, 2.25, blue)
    for (let k = 0; k < 4; k++) box(0.5, 10.9 - k * 0.4, 4, 0.46, 0, 0.15 * (k + 1), blue)
    for (const s of [-1, 1]) {
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0, 0.37, blue)
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0.37, 0.47, 0xd05e34)
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0.47, 0.82, chalk, 0x5a742f)
      tree(s * 7.4, 10.7, 5.6, true)
    }
    for (const [x, z] of [
      [8, 15],
      [-3, 16],
      [-21, 10],
      [19, 8],
    ])
      tree(x, z, 7.7, true)
    for (const [x, z] of [
      [-18, -10],
      [11, -10],
      [31, -49],
      [-31, -58],
    ])
      lamps(stand, x, z, 15)
    box(0, 15, 27, 8, 0, 0.056, 0xcfb292)
    const sign = site(31, -3629.72, 3089, -0.64, 20)
    sign.box(0, 0, 2.76, 0.08, 0.74, 3.38, steel)
    for (const s of [-1, 1]) sign.d.pole(s * 0.99, 0, 0, 0.033, 0.87, steel)
    sign.face(0, 0.047, 2.72, 0.77, 3.35, 0xfff7e8)
    sign.face(0, 0.052, 2.72, 2.57, 3.35, 0xcd773b)
    sign.label('BIENVENIDOS', 0, 2.82, 0.057, 1.54, 0.29, null, '#241d31')
    sign.label('POLIDEPORTIVO CVG VENALUM', 0, 2.34, 0.058, 2.37, 0.21, null, '#282339')
    sign.label('NORMAS GENERALES', 0, 1.73, 0.058, 1.55, 0.18, null, '#b85a32')
    for (const x of [-0.24, 0.07, 0.24]) {
      sign.d.tri([x - 0.09, 3.28, 0.06], [x + 0.11, 3.29, 0.06], [x + 0.025, 3.14, 0.06], chalk)
    }
    for (const y of [1.59, 1.86, 2.08]) sign.face(0, 0.054, 2.72, y, y + 0.023, 0xb56330)
    for (let i = 0; i < 10; i++)
      sign.face(-0.61, 0.055, 1.19 + sin(i) * 0.12, 0.91 + i * 0.056, 0.926 + i * 0.056, 0x797472)
    for (const x of [-1, 0, 1]) sign.face(x * 0.86, 0.056, 0.66, 1.98, 2.03, 0xb25c37)
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        b = ((i + 1) * TAU) / 10
      sign.d.tri(
        [0.83, 1.16, 0.06],
        [0.83 + 0.285 * cos(a), 1.16 + 0.28 * sin(a), 0.06],
        [0.83 + 0.285 * cos(b), 1.16 + 0.28 * sin(b), 0.06],
        i % 3 ? blue : 0xe98534
      )
    }
    for (let i = 0; i < 13; i++) sign.tree(-2.31, i * 0.54 - 2.86, 1.24 + 0.14 * sin(i))
  }
  // Football pitch and red perimeter track, on the long axis of OSM 138185604.
  {
    const { flat, d, bar, band } = site(31, -3688, 2926, -0.2, 110)
    for (const s of [-1, 1]) {
      band(0, 40 * s, 45, 0.061, 37, 0.061, 0xb36742, 32)
      flat(41 * s, 0, 8, 80, 0.061, 0xb36742)
      flat(34 * s, 0, 0.18, 104, 0.089, chalk)
      for (const w of [8, 19.5]) {
        flat(0, (51 - w * 0.74) * s, w * 2, 0.16, 0.089, chalk)
        for (const side of [-1, 1]) flat(w * side, (51 - w * 0.37) * s, 0.16, w * 0.74, 0.089, chalk)
      }
      for (const side of [-1, 1]) d.pole(3.65 * side, 0, 51 * s, 0.073, 2.49, chalk)
      bar([-3.65, 2.49, 51 * s], [3.65, 2.49, 51 * s], 0.073, chalk)
    }
    for (let i = 0; i < 12; i++)
      flat(0, (i - 5.5) * 8.54, 68, 8.54, 0.077, i % 2 ? 0x649350 : 0x6b9c52)
    for (const z of [0, -51, 51]) flat(0, z, 68, 0.18, 0.09, chalk)
    band(0, 0, 9.1, 0.09, 8.91, 0.09, chalk, 24)
  }
  // Loefling's covered court. The rear mural is an original panorama inspired
  // by the landscape and birds on the school's wall.
  {
    const { d, box, bar, face, flat, band, tree } = site(67, 460, 1490, -0.6435, 50)
    const bronze = 0x927759
    flat(0, 0, 32, 24, 0.066, 0x863f36)
    flat(0, 0, 28, 16, 0.078, 0x2f5747)
    band(0, 0, 3.12, 0.089, 3.05, 0.089, chalk, 32)
    flat(0, 0, 0.082, 16, 0.092, chalk)
    for (const s of [-1, 1]) {
      flat(s * 14, 0, 0.088, 16, 0.089, chalk)
      flat(0, s * 8, 28, 0.09, 0.089, chalk)
      d.quad([0, 8.25, -12], [16 * s, 5.85, -12], [16 * s, 5.85, 12], [0, 8.25, 12], 0x9b9284)
      for (let k = 1; k < 10; k++) {
        const x = k * 1.62 * s,
          y = 8.23 - k * 0.243
        box(x, 0, 0.095, 24, y - 0.13, y, 0xc7ad89)
      }
      for (const z of [-12, -6, 0, 6, 12]) {
        bar([0, 8.09, z], [16 * s, 5.68, z], 0.145, bronze)
        box(s * 15.9, z, 0.245, 0.258, 0, 5.75, bronze)
        box(s * 4.17, z, 0.4, 0.29, 7.19, 7.39, 0x29232b)
        box(s * 4.17, z, 0.33, 0.26, 7.14, 7.21, 0xcdff99)
      }
    }
    box(-16, 0, 0.27, 24, 0, 5.69, 0x7c906b)
    for (const s of [-1, 1]) {
      flat(11 * s, 0, 0.096, 5.65, 0.091, chalk)
      for (const z of [-2.84, 2.84]) flat(s * 12.5, z, 3, 0.088, 0.091, chalk)
      for (let k = 0; k < 112; k++) {
        const z = 11.88 - k * 0.212
        d.quad(
          [s * 1.2, 8.035, z],
          [s * 12.4, 6.34, z],
          [s * 12.4, 6.34, z + 0.051],
          [s * 1.2, 8.035, z + 0.051],
          0x847d69
        )
      }
    }
    // Small goal frames beneath the wall-mounted hoops.
    for (const z of [-5.25, -1.95]) d.pole(-14.8, 0.05, z, 0.062, 2.16, chalk)
    bar([-14.8, 2.21, -5.25], [-14.8, 2.21, -1.95], 0.061, chalk)
    box(-16, 2, 1, 7, 1, 4.47, 0x9c7548)
    for (const x of [-15.8, -14.7]) bar([x, 3.54, -7], [x, 3.54, -3], 0.053, chalk)
    for (const z of [-10, -7, -4]) {
      box(-15.8, z, 0.16, 2.6, 2.31, 2.87, 0x4b3725)
      for (let k = 0; k < 11; k++)
        box(-15.67, z - 1.15 + k * 0.235, 0.055, 0.054, 2.31, 2.87, 0xc4a169)
    }
    box(-5, -20, 18, 9, 0, 5.3, 0xefbe72)
    for (const s of [-1, 1]) {
      d.tri([-5, 7, -15.5], [-5 + s * 9, 5.3, -15.5], [-5, 5.3, -15.5], 0xefbe72)
      d.quad(
        [-5, 7, -15.55],
        [-5 + s * 9, 5.3, -15.55],
        [-5 + s * 9, 5.3, -24.5],
        [-5, 7, -24.5],
        0xbc643f
      )
      face(-5 + s * 4, -15.47, 1.58, 2.6, 4.78, 0x754e31)
    }
    box(0, -12, 32, 0.24, 0, 2.53, 0x7f9899)
    for (let i = -40; i <= 40; i++) {
      const x = i * 0.4
      const h = 8.25 - Math.abs(x) * 0.15
      d.quad(
        [x - 0.017, 2.5, -12],
        [x + 0.017, 2.5, -12],
        [x + 0.017, h, -12],
        [x - 0.017, h, -12],
        steel
      )
      if (i % 10 === 0) d.pole(x, 2.5, -12, 0.049, h - 2.5, steel)
    }
    for (let i = 0; i < 24; i++) {
      const x = -16 + (i * 4) / 3
      face(
        x + 0.666,
        -11.86,
        1.34,
        0.03,
        2.48,
        [0x7f998d, 0xc5a360, 0x739299, 0x78988d][Math.floor(i / 6)]
      )
      const h = (k) => 1.24 + 0.45 * sin(1.64 * k) + 0.32 * sin(k + 0.54)
      d.quad(
        [x, 0.01, -11.84],
        [x + 4 / 3, 0.01, -11.84],
        [x + 4 / 3, h(i + 1), -11.84],
        [x, h(i), -11.84],
        0x435b3e
      )
      if (i % 3 === 0) {
        const y = 1.91 + 0.24 * sin(i)
        bar([x, 0.12, -11.79], [x + 0.25, y, -11.79], 0.036, 0x503c26)
        for (let k = -2; k <= 2; k++)
          d.tri(
            [x + 0.25, y, -11.75],
            [x + 0.12 + k * 0.42, y + 0.34 - 0.14 * Math.abs(k), -11.75],
            [x + 0.06 + k * 0.56, y + 0.29 - 0.32 * Math.abs(k), -11.75],
            0x244831
          )
      }
    }
    for (const [x, y, c] of [
      [-6, 1.9, 0xca643f],
      [4, 1.1, 0xabe3cf],
      [10, 1.98, 0xe4bf56],
    ]) {
      d.tri([x, y, -11.73], [x + 0.55, y - 0.21, -11.73], [x - 0.72, y - 0.65, -11.73], c)
      d.tri(
        [x - 0.5, y - 0.53, -11.71],
        [x + 0.36, y - 0.32, -11.71],
        [x - 0.91, y - 1.14, -11.71],
        0x304553
      )
      d.tri([x + 0.31, y, -11.69], [x + 0.74, y - 0.11, -11.69], [x + 0.21, y - 0.35, -11.69], c)
    }
    for (let i = 0; i < 4; i++) {
      const x = -11.34 + i * 7.53
      d.pole(x, 0, -10.28, 0.061, 3.89, 0x29232b)
      box(x, -10.26, 1.88, 0.09, 2.91, 4.07, 0x3b302a)
      face(x, -10.19, 1.75, 2.96, 4, 0xe5d4c0)
      face(x, -10.17, 0.63, 3.07, 3.54, 0x392a27)
      face(x, -10.15, 0.56, 3.12, 3.49, 0xe2c7a8)
      band(x, -9.91, 0.26, 3.04, 0.23, 3.08, 0xa83028, 12)
      for (let k = 0; k < 8; k++) {
        const u = cos((k * TAU) / 8),
          v = sin((k * TAU) / 8)
        bar(
          [x + 0.23 * u, 3.04, -9.91 + 0.23 * v],
          [x + 0.13 * u, 2.69, -9.91 + 0.13 * v],
          0.012,
          chalk
        )
      }
    }
    for (const x of [-10, 5, 11, 17]) tree(x, -17, 7)
  }
  // Club Náutico. The long axis of the floating docks is perpendicular
  // to the bank, with a second finger serving Casa Bote across the inlet.
  {
    const { d, box, bar, tree } = site(34, 3899, -2684, -0.071, 179)
    box(0, 5, 46, 12, 0, 0.38, 0x93775a, 0xb8b29e)
    for (let i = 0; i < 15; i++) box(0, -1 - i * 3, 3.12, 2.97, 0, 0.43, 0x836749, 0xbfaa88)
    box(0, -41, 17, 1.36, 0.01, 0.46, 0x836749, 0xaf9e89)
    box(17.5, -50, 26.9, 1.65, 0, 0.43, 0x836749, 0xb8aa92, -0.76)
    for (let i = 0; i < 5; i++) {
      d.pole(8.6 + 4.75 * i, 0, -40.4 - 4.5 * i, 0.12, 1.13, steel)
      d.pole(7.4 + 4.75 * i, 0, -41.6 - 4.5 * i, 0.12, 1.13, steel)
    }
    for (const s of [-1, 1]) {
      for (let n = 0; n < 7; n++) {
        const z = -4 - n * 6
        d.pole(s * 1.69, -0.3, z, 0.13, 1.32, 0x554d43)
        d.pole(s * 1.69, 0.98, z, 0.14, 0.18, chalk)
        box(s * 6, z, 0.22, 1, 0, 0.17, 0x795445)
        if (n % 3 === s + 1) continue
        const hull = (x, t, h) => [s * x, h, z + t]
        for (const f of [-1, 1]) {
          d.quad(
            hull(2.8, f * 1.28, 0.77),
            hull(10, f * 1.25, 0.89),
            hull(9, f * 0.86, 0.02),
            hull(3, f * 1.1, 0.02),
            chalk
          )
          d.tri(hull(10, f * 1.25, 0.89), hull(12, 0, 1.22), hull(9, f * 0.86, 0.02), chalk)
          d.quad(
            hull(6, f * 0.94, 0.87),
            hull(9, f * 0.87, 0.87),
            hull(8, f * 0.78, 1.84),
            hull(6, f * 0.8, 1.84),
            0x253a49
          )
        }
        d.tri(hull(10, 1.25, 0.89), hull(12, 0, 1.22), hull(10, -1.25, 0.89), chalk)
        box(s * 6.4, z, 7.2, 2.47, 0.68, 0.91, chalk, 0xd7cdc0)
        box(s * 7, z, 2.68, 2, 1.83, 1.95, n % 3 === 1 ? blue : chalk)
        box(s * 2.74, z, 0.44, 0.59, 0.04, 1.12, 0x353942)
        bar(hull(8.1, 0, 1.84), hull(8, 0, 3.16), 0.031, steel)
      }
    }
    box(14, 16, 14, 10, 0, 4.7, 0xd5d0c0)
    box(6, 16, 32, 11, 4.68, 5.22, chalk)
    for (let i = 1; i <= 3; i++) box(6 + 4 * i, 21, 3.2, 0.2, 0.46, 3.93, 0x426474)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) d.pole(s * 15.5, 0, 1 + k * 2, 0.14, 4.3, chalk)
      box(s * 15.5, 5, 14, 10.84, 4.17, 4.49, chalk)
      for (const k of [-1, 1])
        d.quad(
          [s * 15.5, 6.21, -0.42],
          [s * 15.5, 6.21, 10.42],
          [s * 15.5 + k * 7, 4.49, 10.42],
          [s * 15.5 + k * 7, 4.49, -0.42],
          0xdacfb5
        )
      for (let k = 0; k < 8; k++) tree(s * (20 + k * 3), 10 + sin(k * 2.87) * 7, 7 + (k % 3), true)
    }
    for (const [x, z] of [
      [-29, -1],
      [-41, 9],
      [28, 12],
      [39, 7],
      [-20, 17],
      [16, 20],
      [32, 32],
    ])
      tree(x, z, 11)
    box(-121, 68, 33, 18, 0, 0.12, 0xc6bca6)
    // The approach and ramp share the same alignment as the dry parking.
    box(-120, 46, 32, 24, 0, 0.077, 0xbcae9c)
    box(-102, 76, 48, 9, 0, 0.076, 0xb3a78a)
    for (const i of [-1, 1]) {
      box(-120 + i * 15.03, 49, 0.18, 27, 0.1, 0.57, 0xc0af9b)
      box(i * 22.59, 3.02, 0.31, 15.35, 0, 0.52, 0xbbab94)
    }
    for (let i = 0; i < 4; i++) {
      const x = 7.86 + i * 3.4
      box(x, 23.52, 2.46, 3.59, 0.09, 0.45, 0xd1c5b0)
      box(x, 23.52, 2.46, 3.59, 3.25, 3.46, 0xbaa689)
      for (const s of [-1, 1]) d.pole(x + s, 0.41, 24.65, 0.084, 2.89, 0x796850)
    }
    for (const z of [71.55, 120.2]) {
      box(-26, z, 93, 5.04, 0.02, 0.086, 0xc3b897)
      for (let k = 0; k < 13; k++) tree(-66 + k * 7.01, z + 2.78, 5.27 + 1.48 * sin(k * 5.21), true)
    }
    box(-118, 82, 31, 11, 0, 0.081, 0x9e927d)
    for (const x of [-126, -118, -110]) box(x, 52, 5, 26, 0, 0.12, 0xc6bca6)
    for (const x of [-126, -118, -110])
      for (let i = 0; i < 3; i++) {
        const z = 47 + i * 6,
          paint = [steel, chalk, 0x872515, 0x637880][(i + Math.abs(x) / 2) % 4]
        box(x, z, 1.86, 4.34, 0.27, 0.91, paint)
        box(x, z - 0.09, 1.57, 2.51, 0.88, 1.49, 0x263b49, paint)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) box(x + 0.86 * a, z + b * 1.39, 0.24, 0.62, 0.13, 0.56, 0x26272b)
      }
    box(-26, 96, 95, 39, 0, 0.063, 0xb7c9af)
    // A pair of open-sided parking shelters behind the tennis courts.
    for (const z of [134, 151]) {
      box(-32, z, 63, 10, 0, 0.07, 0xb1a18c)
      for (let i = 0; i < 11; i++)
        for (const s of [-1, 1]) d.pole(-62 + i * 6, 0, z + s * 3.7, 0.087, 3.11, steel)
      box(-32, z, 63, 8.44, 3.04, 3.29, chalk)
    }
    for (let i = 0; i < 5; i++) {
      const x = -63 + i * 18.5
      box(x, 96, 14, 31, 0.064, 0.09, 0x74a790)
      for (const s of [-1, 1]) {
        box(x + s * 5.5, 96, 0.102, 24, 0.093, 0.12, chalk)
        box(x, 96 + s * 12, 11, 0.11, 0.093, 0.12, chalk)
        box(x, 96 + s * 6, 11, 0.09, 0.093, 0.115, chalk)
        d.pole(x + 6 * s, 0.1, 96, 0.046, 1.13, steel)
        d.pole(x + 9 * s, 0.1, 96 + 18 * s, 0.055, 3.3, steel)
      }
      for (let y = 0.19; y < 1.18; y += 0.16)
        bar([x - 6, y, 96], [x + 6, y, 96], 0.026, y > 1 ? chalk : steel)
    }
  }
  {
    const { flat, box, d, tree } = site(34, 4061, -2474, 0.55, 63)
    flat(0, 0, 57, 29, 0.069, 0xe5d9b7)
    flat(0, 0, 49.5, 20, 0.074, 0x26acb6)
    for (let i = -3; i <= 3; i++) flat(0, i * 2.5, 49.5, 0.11, 0.088, 0x236d91)
    for (let k = -4; k <= 4; k++)
      for (const s of [-1, 1]) {
        box(k * 5.33, s * 12, 1.31, 2.13, 0.09, 0.41, chalk)
        if (k % 2 === 0) {
          d.pole(k * 5.33, 0.08, s * 13, 0.06, 2.67, steel)
          for (let j = 0; j < 10; j++) {
            const tip = (a) => [
              k * 5.33 + 1.78 * sin((a * TAU) / 10),
              2.33,
              s * 13 + 1.78 * cos((a * TAU) / 10),
            ]
            d.tri(tip(j), tip(j + 1), [k * 5.33, 2.83, s * 13], j % 2 ? 0x26a4ad : chalk)
          }
        }
      }
    for (let i = 0; i < 8; i++) tree(i * 7.8 - 27, 16, 8, true)
  }
  // Teatro de Piedra. An open granite stage, stepped seating and paired
  // banks of lamps. The centre aisle stays at ground level for walking.
  {
    const { box, d, flat, tree } = site(5, 5909, -2081, 0.325, 70)
    const stones = [0x796552, 0x766d63, 0x524943, 0xab9279, 0x938975, 0x635b54]
    box(0, 0, 22, 16, 0.04, 0.82, 0x584942, 0xa58d75)
    flat(0, 0, 0.055, 16, 0.837, 0x473c33)
    flat(0, 0, 22, 0.056, 0.84, 0x473c33)
    function granite(x, z, w, angle) {
      const c = cos(angle),
        s = sin(angle)
      box(
        x - c * w * 0.5 + s * 0.51,
        z - s * w * 0.5 - c * 0.51,
        w,
        1,
        0,
        4.47,
        0x554c40,
        0x95816a,
        angle
      )
      const point = (u, h) => [x - c * u, h, z - s * u]
      const n = Math.round(w * 1.62)
      const corner = (j, k) =>
        point(
          ((j + 0.145 * sin(j * 8 + k * 3) + (k % 2) * 0.27) * w) / n,
          0.32 * k + 0.024 + 0.073 * cos(j * 5.7 + k * 8.17)
        )
      for (let k = 0; k < 13; k++)
        for (let j = 0; j < n - 1; j++) {
          const a = corner(j, k),
            b = corner(j + 1, k),
            c = corner(j + 1, k + 1),
            e = corner(j, k + 1)
          const color = stones[(j * j + k * 7 + j * k) % 6]
          d.tri(a, b, c, color)
          d.tri(a, c, e, k % 3 === 0 ? stones[(j + k) % 6] : color)
        }
    }
    granite(11, -8, 22, 0)
    for (const s of [-1, 1]) {
      granite(12.3 * s, 8 * s, 16, (s * Math.PI) / 2)
      granite(s > 0 ? 18 : -12.3, 8.8, 5.7, 0)
      for (let k = 0; k < 6; k++)
        box(s * 11.61, 8.74 - k * 0.34, 1.19, 0.35, 0.04, 0.14 * k + 0.13, 0x6a5e51, 0xaf9e91)
      for (let k = 0; k < 3; k++) {
        const x = s * 14,
          z = 4 - k * 4.4
        d.pole(x, 0, z, 0.106, 8.94, chalk)
        for (let j = 0; j < 4; j++)
          box(x + 0.22 * s, z, 0.36, 0.31, 7.2 + j * 0.53, 7.52 + j * 0.53, chalk)
      }
      for (let k = 0; k < 14; k++) {
        const z = 14 + k * 1.36,
          h = 0.32 + k * 0.32
        box(11 * s, z, 20.6, 1.37, 0, h, 0x786d60, 0x9b8a74)
        flat(11 * s, z - 0.12, 20.6, 0.73, h + 0.016, 0x789350)
      }
    }
    flat(0, 11.1, 39, 5.44, 0.058, 0x736554)
    for (let k = 0; k < 15; k++)
      tree(-27 + k * 3.54, -22 - 9 * sin(k * 4.76), 7 + 3 * cos(k * 3), true)
    for (let k = 0; k < 8; k++) tree(-33 + k * 8, -42, 11 + 2 * cos(k * 5))
  }
  // Benvenuto Barsanti (Plaza de Los Tubos). The OSM artwork point is at
  // the south approach. Centre the cup fountain on the circular terrace.
  {
    const { d, bar, band, tree, flat, box } = site(24, -190, 239, 0.344, 53)
    const green = 0x436e63,
      stone = 0xc2bcad,
      sky = 0x89afaa
    band(0, 0, 23, 0.056, 17, 0.095, 0x73924e, 52)
    band(0, 0, 17, 0.1, 0, 0.1, 0x968e83, 52)
    band(0, 0, 4.61, 0.1, 4.61, 0.49, 0x264939, 40)
    band(0, 0, 4.74, 0.49, 4.74, 0.61, stone, 40)
    band(0, 0, 4.74, 0.61, 4.02, 0.61, 0xd9d2bf, 40)
    band(0, 0, 4.02, 0.61, 4.02, 0.81, stone, 40)
    band(0, 0, 4.02, 0.81, 2.98, 0.81, 0x667a3d, 40)
    band(0, 0, 3, 0.81, 3, 1.22, 0x164881, 32)
    band(0, 0, 3, 1.22, 2.92, 1.22, 0x4977ac, 32)
    band(0, 0, 2.93, 1.16, 2.28, 1.16, 0x244051, 32)
    band(0, 0, 2.28, 1.16, 2.28, 1.56, 0x83919e, 32)
    band(0, 0, 2.28, 1.56, 0, 1.56, steel, 32)
    for (let i = 0; i < 44; i++) {
      const a = (i * TAU) / 44,
        x = sin(a) * 2.28,
        z = cos(a) * 2.28
      d.pole(x, 1.16, z, 0.032, 0.24, 0x526473)
      box(x, z, 0.061, 0.061, 1.41, 1.47, 0x18273e)
    }
    function cup(x, z, r, h, c) {
      band(x, z, r * 0.36, 1.5, r * 0.36, h - 0.66, c, 14)
      band(x, z, r * 0.36, h - 0.66, r, h - 0.54, 0x435566, 18)
      band(x, z, r, h - 0.54, r, h, c, 20)
      band(x, z, r, h, 0, h, 0x444e59, 20)
    }
    cup(0, 0, 0.81, 5.17, 0x8597a6)
    for (let i = 0; i < 7; i++) {
      const a = -0.22 + (i * TAU) / 7,
        x = sin(a) * 1.57,
        z = cos(a) * 1.57
      cup(
        x,
        z,
        0.54,
        3.57 - i * 0.23 + (i > 3 ? 1.28 : 0),
        [0x8996ac, sky, 0x276097, 0x3c7a85, 0x7da698, blue, green][i]
      )
      const point = (r, h) => [r * sin(a), h, r * cos(a)]
      bar(point(0.65, 5.03), point(1, 5.03), 0.04, steel)
      bar(point(1, 5.03), point(1.1, 4.9), 0.042, steel)
      bar(point(1.1, 4.91), point(1.1, 1.58), 0.04, steel)
      box(2.71 * sin(a), 2.71 * cos(a), 0.41, 0.25, 1.14, 1.35, 0x292d37)
    }
    for (let i = 0; i < 19; i++) {
      const a = (i * TAU) / 19,
        x = sin(a),
        z = cos(a)
      tree(x * 15.2, z * 15.2, 9.37 + sin(i) * 2.67, true)
      if (i % 5 === 0) continue
      box(x * 12, z * 12, 3.89, 0.67, 0.1, 0.65, green, stone, -a)
      box(x * 12.23, z * 12.23, 3.89, 0.16, 0.64, 1.09, sky, stone, -a)
      const p = (t, h) => [x * 16 + z * t, h, z * 16 - x * t]
      const c = [blue, steel, stone][i % 3]
      bar(p(-1.3, 0.1), p(-1.3, 1.36), 0.087, c)
      bar(p(1.3, 0.1), p(1.3, 1.36), 0.087, c)
      bar(p(-1.3, 1.36), p(1.3, 1.36), 0.087, c)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      tree(21 * sin(a), 21 * cos(a), 10.5, true)
      const x = 9 * sin(a + 0.27),
        z = 9 * cos(a + 0.27)
      d.pole(x, 0, z, 0.067, 4.47, steel)
      for (const side of [-1, 1]) {
        bar([x, 4.29, z], [x + side * 0.73, 5.42, z], 0.057, steel)
        bar([x + side * 0.73, 5.42, z], [x + side * 1.67, 5.67, z], 0.069, steel)
      }
    }
    flat(0, 23, 4.31, 13, 0.08, 0xa6988a)
    for (let i = 0; i < 11; i++) flat(0, 17 + i * 0.38, 4.31, 0.071, 0.09, 0xeee0c9)
    for (let i = -2; i <= 2; i++) flat(i * 2, 8, 0.083, 16, 0.109, 0x69899d)
  }
}
