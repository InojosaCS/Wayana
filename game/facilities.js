// Forecourts follow the street-facing edge of each mapped building. Use the
// same metre frame for mesh generation, vehicle parking and collision.
const facilityCourts = new Map()
const forecourtBuckets = new Map()
function indexForecourt(id, x, z, yaw, width, length, walls, bays = []) {
  const c = cos(yaw),
    s = sin(yaw)
  const court = { id, x, z, yaw, width, length, c, s, walls, bays: [] }
  facilityCourts.set(id, court)
  // A side wing can project beyond the cleared forecourt. Include its
  // entire frontage in the collision bounds without clearing more trees.
  court.wallReach = walls.reduce((reach, [u, , w]) => Math.max(reach, Math.abs(u) + w), width)
  const extent = Math.ceil(hyp(court.wallReach, length)) + 5
  for (let i = Math.floor((x - extent) / 64); i <= Math.floor((x + extent) / 64); i++) {
    for (let j = Math.floor((z - extent) / 64); j <= Math.floor((z + extent) / 64); j++) {
      const key = 10000 * i + j
      if (!forecourtBuckets.has(key)) forecourtBuckets.set(key, [])
      forecourtBuckets.get(key).push(court)
    }
  }
  for (const [u, v, angle, color] of bays) {
    const bay = { x: x + u * c + v * s, z: z + v * c - u * s, angle: angle - yaw, color }
    court.bays.push(bay)
    fixedBays.push(bay)
  }
}
// Wall rectangles are [centre x, centre z, half width, half depth].
// Parking angles are relative to the facade, as seen from above.
indexForecourt(4, 6607.5, -1037.35, 2.929, 19, 13, [
  [0, 1.49, 19, 1.51],
  [-11.2, 8.9, 7.8, 0.19],
  [13.5, 8.9, 5.5, 0.19],
  [-5, 6, 0.2, 2.7],
  [8, 6, 0.2, 2.7],
])
indexForecourt(
  15,
  979,
  -2258.8,
  -0.462,
  25,
  13,
  [
    [0, 0.58, 24.5, 0.59],
    [-18, 5.1, 4.1, 1.3],
  ],
  [
    [5.8, 7.9, 0.26, 0xd3d3d5],
    [9.4, 7.9, 0.26, 0x7c2b37],
    [13, 7.9, 0.26, 0x403d3e],
  ]
)
indexForecourt(
  63,
  12,
  1752,
  0,
  27,
  27,
  [
    [0, 1.03, 17.9, 1.1],
    [-3, 5.3, 12.6, 2.9],
    [20.7, -2.6, 2.75, 5],
  ],
  [
    [-15, 14, -1.48, 0xe2e4e4],
    [-8, 14, -1.48, 0x91352a],
    [17, 10, -1.48, 0xe9e8e0],
  ]
)
indexForecourt(
  76,
  4583,
  -2158,
  -2.626,
  29,
  30,
  [
    [0, 1.3, 26, 2],
    [-14, 8.5, 9, 5.31],
    [-5.03, 13.12, 0.48, 0.49],
    [6.1, 13.12, 0.48, 0.49],
  ],
  [
    [8.2, 13, 0.08, 0xc8c3bf],
    [18.1, 11.9, 1.53, 0xe3e4e8],
  ]
)
indexForecourt(
  77,
  944,
  -2199,
  1.113,
  23,
  23,
  [
    [0, 1.5, 18, 1.52],
    [0, 12, 6.95, 2.27],
  ],
  [
    [7.2, 18, 0.15, 0xe0e4e0],
    [10.3, 18, 0.15, 0xafaead],
    [-12, 18, -0.12, 0x45404c],
  ]
)
indexForecourt(
  78,
  2035.7,
  -2204.5,
  2.456,
  15,
  29,
  [
    [0, 0.57, 12.37, 0.74],
    [-10.3, 5.3, 1.45, 4.46],
    [-5, 5.3, 2, 0.77],
    [6, 5.3, 4, 0.77],
  ],
  [[4.5, 11.83, 0.09, 0xe5e6e5]]
)
indexForecourt(93, -663, 1249, -2.352, 22, 18, [
  [-5.21, 3.46, 5.8, 3.67],
  [10.38, 4.33, 1.9, 3.4],
])
indexForecourt(
  95,
  1760,
  -1475,
  -0.59,
  28,
  30,
  [
    [-5, 14.01, 19, 3.44],
    [-2, 19, 5.5, 2.45],
    [-29.92, 18.77, 7.28, 2.88],
    [-30.3, 22.06, 4.49, 1.32],
  ],
  [
    [9.3, 23, 0.06, 0x959aa1],
    [-14.02, 23, 0.065, 0x405466],
  ]
)
function facilitiesGround(x, z) {
  // The unfinished cathedral has an open fenced construction yard.
  if (Math.abs(x - 869) < 48 && Math.abs(z + 72) < 48) return true
  const courts = forecourtBuckets.get(entranceBucket(x, z))
  if (!courts) return false
  for (const f of courts) {
    const u = (x - f.x) * f.c - (z - f.z) * f.s,
      v = (x - f.x) * f.s + (z - f.z) * f.c
    if (Math.abs(u) < f.width && v > -1 && v < f.length) return true
    if (f.id === 95 && Math.abs(u) < 31 && v > 14 && v < 43.3) return true
  }
  return false
}
function facilitiesBarrier(x, z, r = 0) {
  const courts = forecourtBuckets.get(entranceBucket(x, z))
  if (!courts) return false
  for (const f of courts) {
    const u = (x - f.x) * f.c - (z - f.z) * f.s,
      v = (x - f.x) * f.s + (z - f.z) * f.c
    if (Math.abs(u) > f.wallReach + 4 || v < -10 || v > f.length + 4) continue
    for (const [a, b, w, l] of f.walls)
      if (Math.abs(u - a) < w + r && Math.abs(v - b) < l + r) return true
    for (const bay of f.bays) if (inBay(x, z, r, bay, 1, 2.2)) return true
  }
  return false
}
function buildFacilities({ site }) {
  const ivory = 0xf3f2ec,
    stone = 0xc9bbac,
    iron = 0x51525b,
    blueGlass = 0x465a63
  const entrance = (id) => {
    const { x, z, yaw } = facilityCourts.get(id)
    return site(id, x, z, yaw, id === 76 ? 73 : 64)
  }
  function flagpole({ d, bar }, x, z, h) {
    d.pole(x, 0, z, 0.05, h, 0xb8b4a6)
    d.pole(x, 0, z, 0.12, 0.75, iron)
    bar([x, h, z], [x + 0.02, h + 0.25, z], 0.11, 0xc3944d)
  }
  function stains({ d }, w, h, z, n, color) {
    for (let i = 0; i < n; i++) {
      const x = w * sin(i * 19.0076) * 0.49,
        dh = 0.035 + 0.22 * (1 + sin(i * 46.9)),
        dx = 0.015 + 0.037 * (1 + cos(i * 72))
      const top = h - 0.13 * (1 + cos(i * 11.32))
      d.quad(
        [x - dx, top, z],
        [x + dx, top, z],
        [x + dx * 0.49, top - 0.82 * dh, z],
        [x - 0.61 * dx, top - dh, z],
        color
      )
    }
  }
  // Ecomuseo. The diagonal grass seams in the apron meet at the walkway
  // through the break in the two low concrete walls.
  {
    const m = entrance(4)
    const { d, box, face, windows, flat, bar, label, band, surface } = m
    flat(0, 7, 37.5, 14, 0.045, 0xb8a588)
    surface.floor('concrete', 0, 7, 37.5, 14, 0.079, 7.8, 3.4, 0xcebda6)
    for (let i = -18; i <= 17; i++) {
      const x = i * 1.03
      if (x < -4 || x > 7)
        surface.wall(
          'grass',
          x,
          9.41 + 0.15 * sin(i),
          1.08,
          0.069,
          0.21 + 0.07 * cos(i * 4),
          1,
          1,
          0xb3ab8a
        )
      const u = x - 0.38
      d.tri([u, 0.092, 9.4], [u + 0.42, 0.092, 9.63], [u + 0.39, 0.092, 9.4], 0x978962)
    }
    for (let i = 0; i < 9; i++) {
      const x = -15 + i * 3.4
      bar([x - 2.7, 0.083, 8.57], [x + 2.6, 0.083, 13.89], 0.051, 0x7f8351)
    }
    box(0, 1.5, 38.2, 3, 0, 9.22, 0xbf4d40)
    box(0, 1.54, 38.2, 3.02, 9.21, 10.42, 0xc2bbab)
    box(0, -5.01, 20.3, 10.07, 10, 12.51, 0xb4b1a8)
    surface.wall('concrete', 0, 3.013, 38.18, 0.04, 9.21, 8.2, 2.26, 0xd04a45)
    surface.wall('concrete', 0, 3.057, 38.18, 9.225, 10.42, 7, 0.46, 0xc8c6c0)
    surface.wall('concrete', 0, 0.031, 20.3, 10.48, 12.51, 5.1, 0.61, 0xd3d0c7)
    surface.wall('concrete', 15, -10.762, 5.2, 10.38, 18, 1.4, 1.66, 0xcac8bf)
    for (let x = -18; x <= 18; x += 2.22) face(x, 3.022, 0.028, 0.05, 9.22, 0x9a594e)
    face(1.36, 0.04, 10.4, 10.42, 11.66, 0x635e50)
    stains(m, 37.5, 10.41, 3.061, 114, 0xa69e8f)
    box(15, -14, 5.2, 6.41, 0, 18, 0xb5b0a1)
    for (let i = 0; i < 3; i++) d.pole(12.91 + 2.1 * i, 18, -14, 0.045, 3.3, iron)
    for (let i = 0; i < 5; i++)
      box(15, -10.77, 5.2, 0.22, 10.3 + i * 1.28, 10.34 + i * 1.28, 0x807665)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.23
      face(x, 3.017, 0.038, 0, 9.21, 0x9c5546)
      face(x, 3.065, 0.04, 9.25, 10.41, 0x938978)
    }
    for (const y of [2.84, 5.49]) face(0, 3.02, 38.2, y, y + 0.044, 0x92463d)
    face(1.64, 3.051, 16.78, 0.04, 3.48, 0x222526)
    face(1.64, 3.059, 3.04, 3.36, 8.51, 0x191b20)
    windows(1.64, 3.083, 8.5, 0.09, 3.28, 0x22252d, 7, 1)
    box(1.64, 3.42, 17.07, 1.52, 3.48, 3.72, 0x8f8579)
    for (const s of [-1, 1]) {
      windows(1.64 + 6.99 * s, 3.09, 2.46, 0, 3.47, 0x4a5556, 13, 16)
      const x = 1.64 + 1.88 * s
      box(x, 3.31, 1.63, 0.15, 3.7, 9.84, ivory)
      face(x, 3.4, 1.45, 4.03, 4.15, 0xb6ac9e)
      // Two different exhibition banners hang from the roof truss.
      if (s === 1) {
        for (let k = -1; k <= 1; k++)
          for (let j = 0; j < 4; j++) {
            const y = 5.52 + j * 0.75 + k * 0.4,
              u = x + k * 0.422
            d.quad(
              [u - 0.256, y, 3.42],
              [u, y + 0.34, 3.42],
              [u + 0.256, y, 3.42],
              [u, y - 0.34, 3.42],
              [0x9b403a, 0x242c31, 0x806d5a, 0x5a7492][(k + j + 1) % 4]
            )
          }
      } else {
        face(x, 3.417, 1.52, 9.18, 9.83, 0xa1252c)
        for (let j = 0; j < 5; j++) {
          const u = x - 0.586 + 0.291 * j
          face(u, 3.42, 0.274, 7.61, 8.58, j % 2 ? 0x252731 : 0x686067)
          face(u, 3.421, 0.126, 7.79, 8.36, 0xd3b99b)
          face(u, 3.423, 0.267, 5.48, 6.87, [0xc29159, 0x989264, 0x96647b, 0x8e6138, 0xb2b843][j])
        }
      }
      for (const y of [4.38, 4.58, 4.77, 4.92]) face(x, 3.421, 1.14, y, y + 0.039, 0x686865)
      const pane = 1.64 + 4.04 * s
      surface.wall('grill', 1.64 + s * 6.98, 3.164, 2.48, 0.08, 3.37, 1.67, 1.76, 0x787878)
      box(pane, 3.181, 0.117, 0.14, 0.051, 3.46, 0x505052)
      box(1.64 + s * 1.61, 3.211, 0.088, 0.21, 0.063, 3.49, 0x303434)
      box(1.64 + s * 1.61, 3.347, 0.036, 0.06, 0.81, 1.76, iron)
      surface.wall(
        'concrete',
        s < 0 ? -11.2 : 13.5,
        9.118,
        s < 0 ? 15.6 : 11,
        0.081,
        1.28,
        3.4,
        0.32,
        0xd7cfc5
      )
      box(1.5 + s * 6.5, 5.92, 0.32, 5.74, 0, 1.03, stone)
      for (let j = 0; j < 3; j++)
        bar(
          [1.64 + s * (2.28 + j * 2), 9.94, 0.02],
          [1.64 + s * (2.28 + j * 2), 10.08, 3.92],
          0.043,
          iron
        )
    }
    for (let k = 0; k < 6; k++)
      bar([-4.65, 9.96 + k * 0.022, k * 0.76], [7.92, 9.96 + k * 0.022, k * 0.76], 0.034, iron)
    for (let k = 0; k < 5; k++) box(1.5, 7.93 + k * 0.39, 12.6, 0.4, 0.03, 0.43 - 0.07 * k, 0xb8b0a3)
    for (const x of [-11.2, 13.5]) box(x, 8.9, x < 0 ? 15.6 : 11, 0.4, 0.05, 1.29, 0xc0b8a9)
    label('ECOMUSEO  DEL  CARONÍ', -11.7, 0.78, 9.14, 12.5, 1.11, null, '#695f50', '500')
    for (let i = 0; i < 32; i++) {
      const p = (j) => [
        -4.84 + (0.15 + j * 0.019) * cos(j * 0.62),
        0.75 + (0.05 + j * 0.012) * sin(j * 0.62),
        9.135,
      ]
      bar(p(i), p(i + 1), 0.035, 0x706452)
    }
    for (let i = -2; i <= 2; i++) {
      const x = 1.56 + i * 2.49
      d.pole(x, 0.09, 10.71, 0.35, 0.47, 0xb7ac9b)
      band(x, 10.71, 0.362, 0.19, 0.364, 0.3, 0xb7ac9b, 12)
      face(x, 11.072, 0.35, 0.218, 0.37, 0x3e3831)
      band(x, 10.71, 0.362, 0.49, 0.374, 0.53, 0xaca696, 12)
      band(x, 10.71, 0.37, 0.54, 0, 0.59, stone, 12)
    }
  }
  // Centro Cívico. Keep the open gallery visible from below its
  // cantilevered upper floors. Most of the shutters in the reference are down.
  {
    const m = entrance(15)
    const { d, box, windows, flat, bar, label, face, surface } = m
    const plaster = 0xd7bf95,
      steel = 0x736e5e
    flat(-6.3, 16.4, 53.5, 32.74, 0.069, 0x857769)
    for (let i = -4; i < 3; i++) flat(-0.72 + i * 3.59, 8.56, 0.078, 4.89, 0.096, 0xc0ae8d)
    flat(-1.3, 3.48, 44, 6.96, 0.107, 0xb8ab97)
    surface.floor('concrete', -6.3, 16.4, 53.5, 32.74, 0.101, 5.8, 3.31, 0xa79682)
    surface.floor('pavers', -1.3, 3.48, 44, 6.96, 0.116, 13, 2, 0xd0c3b2)
    for (let i = -8; i < 8; i++) {
      const x = -9 + 0.56 * i,
        z = 8.7 + sin(i * 6.4) * 0.7
      d.quad(
        [x - 0.68, 0.113, z - 0.44],
        [x + 0.84, 0.113, z - 0.39],
        [x + 0.61, 0.113, z + 0.27],
        [x - 0.33, 0.113, z + 0.19 + cos(i) * 0.33],
        0x625441
      )
    }
    for (let i = -5; i <= 4; i++) flat(0.43 + 3.56 * i, 13.81, 0.121, 1.2, 0.128, 0xdac399)
    surface.wall('concrete', 0, 4.314, 50, 6.89, 7.38, 9, 0.22, 0xc5ad87)
    box(0, 1.89, 49, 4.77, 3.06, 3.48, 0x968061, 0xd1bd92)
    box(0, 4.08, 49, 0.31, 3.26, 3.74, 0xb2a483)
    box(0, 2, 50, 4.6, 6.87, 7.37, plaster)
    box(0, 0.52, 49, 1.25, 0, 3.05, 0x504737)
    windows(0, 0.68, 49, 3.48, 6.97, 0x2d3541, 22, 1)
    for (let i = 0; i < 10; i++) {
      const x = -20.7 + i * 4.6
      if (i !== 3 && i !== 8) {
        face(x, 1.16, 4.42, 0.12, 2.75, i % 3 === 0 ? 0xb9b6a3 : 0xa89887)
        surface.wall('shutter', x, 1.18, 4.29, 0.143, 2.72, 1, 1, i % 3 === 0 ? 0xe9e0d1 : 0xb8a796)
        box(x, 1.21, 4.33, 0.069, 0.14, 0.19, 0x615348)
      } else {
        windows(x, 1.17, 4.35, 0.16, 2.91, 0x363e3b, 4, 2)
      }
      surface.wall('grill', x, 0.916, 4.46, 3.78, 5.93, 1.75, 1.21, 0x938b78)
      for (const level of [2.91, 6.81]) {
        box(x, 2.76, 0.51, 0.32, level - 0.04, level, 0x332e22)
        box(x, 2.76, 0.31, 0.14, level - 0.067, level - 0.036, 0xbba87a)
      }
      face(x, 0.79, 4.52, 5.91, 6.89, [0x743a28, 0x304760, 0x43412a][i % 3])
      for (let k = 0; k < 17; k++) {
        const u = x - 2.13 + 0.267 * k
        bar([u, 3.54, 0.86], [u, 5.94, 0.86], 0.018, 0xa19478)
        if (i !== 1) bar([u, 3.61, 4.19], [u, 4.55, 4.19], 0.017, 0x61594a)
      }
      for (let k = 0; k < 7; k++) face(x, 0.88, 4.46, 3.78 + k * 0.325, 3.81 + k * 0.325, 0x7d7064)
      if (i !== 1) box(x, 4.19, 4.6, 0.09, 4.53, 4.6, steel)
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 4.6
      box(x, 3.89, 0.23, 0.31, 0.09, 6.88, plaster)
      box(x, 3.89, 0.27, 0.34, 0.09, 0.55, 0xb5a665)
      box(x, 1.18, 0.19, 0.26, 0.09, 3.08, 0xc3b064)
    }
    for (const x of [-15.57, 16.9]) {
      box(x, 1.94, 18.16, 4.5, 7.37, 10.79, 0xdac6a0)
      surface.wall('concrete', x, 4.205, 18.1, 7.38, 10.76, 4.9, 0.91, 0xdfc9aa)
      surface.wall('concrete', x, 4.351, 18.27, 10.46, 10.87, 6.22, 0.25, 0xa99373)
      for (const h of [7.79, 9.79, 10.38]) face(x, 4.24, 18.11, h, h + 0.023, 0x8a775b)
      for (const k of [-1, 1]) {
        const u = x + k * 7.06
        bar([u, 7.4, 4.24], [u, 10.47, 4.24], 0.034, 0x574f42)
      }
      for (let k = -1; k <= 1; k++) {
        const u = x + k * 5.49
        windows(u, 4.212, 4.77, 8.03, 10.04, 0x3a3530, 3, 1)
        if (k === 0)
          for (let j = -8; j <= 8; j++)
            bar([u + j * 0.28, 8.05, 4.28], [u + j * 0.28, 10.02, 4.28], 0.021, steel)
        box(u - 2.68, 4.2, 0.043, 0.05, 7.38, 10.78, 0x806f5e)
      }
      box(x, 4.24, 18.3, 0.19, 10.44, 10.85, 0xb1a07d)
    }
    for (let i = 0; i < 19; i++)
      box(-22 + i * 0.31, 5.3, 0.325, 2.21, 0, 0.183 * (i + 1), 0xa39277, 0xcdbb97)
    for (const z of [4.3, 6.29]) {
      bar([-22, 1.18, z], [-16.44, 4.54, z], 0.046, steel)
      for (let i = 0; i < 19; i++)
        bar([-22 + i * 0.31, 0.18 + i * 0.183, z], [-22 + i * 0.31, 1.18 + i * 0.183, z], 0.02, steel)
    }
    for (let i = 0; i < 18; i++) {
      const x = -21.98 + i * 0.31
      surface.wall('rubble', x, 6.437, 0.315, 0.02, 0.176 * (i + 1), 0.17, 0.094 * (i + 1), 0xc6b599)
    }
    for (const x of [-13.71, -4.44, 9.37, 18.61]) {
      d.pole(x, 0, 4.14, 0.042, 6.93, 0x736244)
      for (const y of [1.38, 4.96]) bar([x - 0.15, y, 4.168], [x + 0.13, y, 4.168], 0.038, iron)
      box(x, 4.21, 0.39, 0.11, 3.07, 3.47, 0x6c5743)
      box(x, 4.26, 0.32, 0.054, 3.15, 3.33, 0x564d44)
    }
    surface.wall('concrete', 4, 4.793, 12, 3.12, 4.51, 3, 0.57, 0xd5c6aa)
    box(-15.17, 5.31, 2.35, 2.21, 3.05, 3.47, plaster)
    box(4, 4.42, 12, 0.73, 3.1, 4.51, 0xbcb398)
    stains(m, 48, 7.36, 4.31, 56, 0xb29c7b)
    stains(m, 48, 3.68, 4.247, 44, 0x8a7d69)
    label('ARTESANÍAS', -16.1, 6.41, 0.91, 4.19, 0.78, null, '#dbc895', '500')
    label('CENTRO CÍVICO', 4, 3.86, 4.805, 8.26, 0.94, null, '#504836', '500')
  }
  // UNEXPO, Conjunto Vicerrectorado. Two screens of brick fins between
  // the open ground floor and the recessed upper gallery.
  {
    const m = entrance(63)
    const { d, box, windows, flat, tree, bar, label, face, surface } = m
    const concrete = 0xd0c8bc
    flat(-2, 10, 47, 20, 0.092, 0xa9a293)
    flat(-2, 17, 47, 6, 0.102, 0x80786a)
    surface.floor('soil', 0, 23.11, 47, 5.81, 0.061, 11.7, 1.31, 0xc0b288)
    surface.floor('concrete', -2, 17, 47, 5.87, 0.116, 4, 1.2, 0x857b72)
    flat(-2, 19.46, 47, 0.11, 0.128, 0xc29e53)
    box(0, 1.6, 36.1, 3.18, 4.36, 5.4, concrete)
    box(0, 1.48, 36.05, 3, 0, 4.36, 0x232628)
    windows(0, 3.01, 34.4, 0.09, 4.32, 0x2f3237, 18, 1)
    surface.wall('concrete', 0, 4.456, 36, 4.31, 5.36, 7, 0.38, 0xded9d1)
    surface.wall('concrete', 0, 4.129, 36.49, 15.49, 16.06, 8, 0.39, 0xaba8a1)
    for (let i = -3; i <= 3; i++) box(i * 5.83, 4.03, 0.5, 0.58, 0, 4.38, 0xb8ab9a)
    box(0, 3.64, 36, 1.6, 4.29, 5.37, concrete)
    for (let i = 0; i < 13; i++)
      box(-2, 4.16 + 0.351 * i, 29, 0.352, 0, 1.59 - 0.118 * i, 0x8d8377, 0xb4a893)
    for (const x of [-11.9, 5.11]) {
      for (let i = 0; i < 4; i++) d.pole(x, 0.48 + i * 0.38, 8.4 - 1.34 * i, 0.029, 1.09, iron)
      bar([x, 1.56, 8.4], [x, 2.71, 4.35], 0.039, iron)
    }
    for (const y of [5.42, 9.04]) {
      face(0, 1.41, 35.77, y, y + 3.62, 0x974f34)
      windows(0, 1.46, 35.4, y + 0.6, y + 3.57, 0x34393b, 34, 1)
      for (let k = -16; k <= 16; k++) {
        const x = k * 1.074
        box(x, 2.16, 0.224, 1.52, y, y + 3.62, 0xbc6640, 0xd79355)
        surface.wall('brick', x, 2.943, 0.228, y, y + 3.49, 0.16, 1.43, 0xf5b78a)
        for (const sign of [-1, 1]) {
          const p = (v, h) => [x + sign * 0.129, h, v]
          surface(
            'brick',
            [p(1.5, y), p(2.91, y), p(2.91, y + 3.52), p(1.5, y + 3.52)],
            0.62,
            1.47,
            0xad775c
          )
        }
      }
      box(0, 2.19, 36.07, 2.24, y + 3.45, y + 3.74, concrete)
    }
    windows(0, 1.55, 36, 12.81, 15.57, 0x505760, 31, 2)
    for (let k = -3; k <= 3; k++) box(k * 5.84, 2.48, 0.4, 2.29, 12.79, 16.1, concrete)
    box(0, 1.85, 36.52, 4.51, 15.43, 16.06, 0xa5a399)
    box(0, 3.05, 36.52, 0.48, 12.68, 13.18, 0xaba49a)
    for (let k = -49; k <= 49; k++) bar([k * 0.36, 13.18, 3.29], [k * 0.36, 13.97, 3.29], 0.016, iron)
    bar([-17.67, 13.97, 3.29], [17.67, 13.97, 3.29], 0.041, iron)
    box(20.7, -2.77, 5.5, 11.7, 0, 16.39, 0x959088)
    for (let j = 0; j < 4; j++)
      windows(20.7, 3.13, 4.9, 0.4 + j * 4.03, 3.58 + j * 4.03, 0x4a5357, 3, 1)
    for (const x of [18.2, 23.2]) box(x, 3.18, 0.26, 0.62, 0, 16.63, 0xc4b6aa)
    for (let k = 0; k < 4; k++) d.pole(19.16 + k, 16.35, -2.15, 0.043, 3.67 + sin(k * 4.2), iron)
    for (let k = -10; k <= 10; k++) d.pole(k * 1.51, 15.79, 3.84, 0.027, 0.964, iron)
    bar([-15.62, 16.06, 3.89], [15.62, 16.06, 3.89], 0.034, iron)
    for (let j = 0; j < 8; j++) {
      const x = 20.63 + 0.54 * (j % 2)
      bar([x, 16.43 + j * 0.42, -1.98], [41.8 - x, 16.85 + j * 0.42, -1.98], 0.029, iron)
    }
    for (const x of [19.42, 21.94])
      for (const y of [17.3, 18.42, 19.17]) box(x, -1.86, 0.126, 0.164, y, y + 0.41, 0xb9bbbe)
    for (let i = 0; i < 16; i++)
      m.scrub(-17.18 + 2.2 * i, 8.73, 0.31 + 0.18 * sin(i * 6.98), 0x708755)
    label(
      'CONJUNTO VICERRECTORADO PUERTO ORDAZ',
      0,
      16.38,
      4.06,
      31.7,
      1.55,
      null,
      '#285a77',
      'bold italic'
    )
    label('ADMINISTRATIVO', 0, 4.83, 4.473, 9.7, 1.05, null, '#315976', 'bold italic')
    flagpole(m, -7, 10.51, 17)
    tree(12, 10.7, 3.5, true)
    for (const x of [-26, 22, 27]) tree(x, 26, 13, x === 22)
    stains(m, 35, 16, 4.129, 90, 0x978e80)
  }
  // Venetur. Long repetitive room wing behind the entrance pavilion.
  // The frame of the two-storey glass corner continues around its return.
  {
    const m = entrance(76)
    const { d, tree, box, windows, bar, flat, face, surface } = m
    // The driveway light and the cable running above the planted island.
    d.pole(9.24, 0, 22.2, 0.062, 8.34, 0x524d45)
    d.pole(9.24, 8.24, 22.2, 0.19, 0.32, 0xe9b448)
    d.pole(9.24, 8.56, 22.2, 0.25, 0.091, 0x393839)
    for (let j = 0; j < 12; j++) {
      const point = (k) => [-21 + k * 2.52, 8.45 - 0.58 * sin((k * Math.PI) / 12), 22.2]
      bar(point(j), point(j + 1), 0.014, 0x504845)
    }
    d.pole(-21, 0, 22.2, 0.076, 8.65, 0x564d44)
    const marble = 0xf6f6f2,
      brick = 0xad6a4b
    box(-38, -28, 44, 14, 8.85, 23.58, marble)
    for (let j = 0; j < 4; j++) {
      const h = 9 + j * 3.47
      box(-38, -20.92, 44, 0.34, h, h + 0.2, brick)
      for (let i = 0; i < 12; i++) {
        const x = -58.15 + i * 3.5
        box(x, -20.79, 1.27, 0.4, h + 0.16, h + 3.47, brick)
        windows(x, -20.54, 1.26, h + 0.58, h + 2.93, 0x707f83, 1, 1)
      }
    }
    box(-38, -21, 44.4, 0.78, 22.92, 23.57, brick)
    flat(1, 16.6, 49, 33, 0.041, 0xcfc2ae)
    for (let k = 0; k < 11; k++) {
      const u = 10.4 + k * 1.2,
        v = 25.32 + sin(k) * 0.93
      m.scrub(u, v, 1.03 + sin(k * 42) * 0.45, k % 2 ? 0xcc7c51 : 0x817d56)
    }
    tree(8.89, 22.71, 6.53, true)
    for (const x of [7.78, 9.51, 10.61]) {
      m.scrub(x, 22.84, 1.74, 0x739c54)
      tree(x + 0.38, 22.14, 3.04, true)
    }
    for (let i = 0; i < 14; i++) {
      m.scrub(
        6.74 + i * 0.39,
        23.02 + sin(i) * 0.4,
        0.89 + 0.38 * cos(i),
        i % 2 ? 0xdf6880 : 0xd9af4b
      )
      m.scrub(
        -11.7 + i * 0.39,
        17.7 + sin(i) * 0.5,
        1.09 + 0.25 * cos(i),
        i % 2 ? 0xa7ce62 : 0xc4ce46
      )
    }
    m.band(8.43, 22.28, 1.66, 0.12, 1.69, 0.31, 0xefba3d)
    m.band(8.43, 22.28, 1.69, 0.31, 0, 0.51, 0x63813e)
    for (let k = 0; k < 8; k++)
      m.scrub(
        8.43 + 1.19 * sin(k * 0.78),
        22.28 + 1.21 * cos(k * 0.78),
        1.05,
        k % 2 ? 0xce5250 : 0xa88a41
      )
    for (let i = 0; i < 12; i++)
      m.scrub(-18 + i * 0.81, 18.3 + sin(i), 1.3 + 0.59 * cos(i * 2.91), 0x68824b)
    for (let j = -2; j < 4; j++) flat(j * 4.21, 13.32, 0.044, 26.2, 0.089, 0x92887c)
    for (let i = 0; i < 6; i++) flat(0, 3 + i * 4.25, 48, 0.047, 0.091, 0x938777)
    surface.floor('concrete', 1, 16.6, 49, 33, 0.086, 3.42, 2.8, 0xcdbfb0)
    surface.wall('concrete', 0, 3.294, 51.96, 0.09, 9.4, 8.7, 2.1, 0xfffdfa)
    for (let k = 0; k < 6; k++) {
      const x = 1.7 + k * 4
      box(x, 3.48, 0.28, 0.57, 0.11, 9.43, 0xf8f6ee)
      box(x, 4.06, 0.41, 0.39, 4.11, 4.51, 0xe7e7de)
    }
    box(10.83, 3.91, 25.28, 1.26, 4.11, 4.33, 0xe5e4e1)
    box(10.83, 3.85, 25.28, 1.18, 8.59, 8.97, 0xe2e0da)
    box(0, 1.23, 52, 4.1, 0, 9.42, marble)
    for (const x of [0, 4, 8, 12, 16, 20, 24]) {
      windows(x, 3.31, 0.99, 0.08, 3.24, blueGlass, 1, 1)
      windows(x, 3.31, 0.99, 5.38, 8.42, blueGlass, 1, 1)
    }
    box(-14, 8.43, 18, 10.62, 0, 9.23, marble)
    windows(-14, 13.78, 18, 0.2, 7.87, 0x455b60, 11, 3)
    uvQuad(
      d,
      [-4.97, 0.2, 13.75],
      [-4.97, 0.2, 3.23],
      [-4.97, 7.87, 3.23],
      [-4.97, 7.87, 13.75],
      0x4a6163,
      -768.01,
      0.01,
      -6.98,
      2.98
    )
    for (let j = 0; j < 4; j++) {
      const y = 5.26 + j * 0.64
      box(-14, 14.07, 18.93, 0.72, y, y + 0.09, 0xa2a5a2)
      box(-4.69, 8.31, 0.73, 11.79, y, y + 0.09, 0xa2a5a2)
    }
    for (let i = 0; i < 8; i++) {
      const x = -21.68 + i * 2.27
      box(x, 13.91, 0.083, 0.192, 0.12, 7.93, 0xb2b8ad)
    }
    for (const h of [3.12, 4.92, 7.62]) box(-14, 13.94, 17.96, 0.14, h, h + 0.12, 0x939e92)
    box(-9.4, 13.86, 4.22, 0.28, 0.1, 3.01, 0x172025)
    windows(-9.4, 14.02, 4.14, 0.11, 2.41, 0x36484b, 4, 1)
    box(-9.4, 14.26, 5.59, 1.23, 2.95, 3.11, 0xcdccbf)
    face(-9.4, 14.05, 0.07, 0.11, 2.94, ivory)
    for (let i = -1; i <= 1; i += 2) {
      box(-9.4 + i * 0.163, 14.132, 0.037, 0.052, 0.89, 1.46, 0xcbc7b4)
      const x = -9.4 + i * 2.92
      box(x, 14.06, 0.91, 0.07, 0.22, 2.11, iron)
      face(x, 14.11, 0.81, 0.28, 2.02, 0x173549)
      face(x, 14.115, 0.67, 1.81, 1.89, 0xe8ded2)
      face(x, 14.115, 0.52, 0.44, 0.49, 0x85afa2)
    }
    // White, panelled, flat porte-cochère with a visible underside.
    box(-2.61, 13.81, 18.12, 8.26, 4.29, 5.46, 0xeae9e3)
    flat(-2.59, 13.81, 18.02, 8.26, 4.286, 0xedeae0)
    surface.wall('concrete', -2.61, 17.951, 18.12, 4.31, 5.45, 4, 0.45, 0xfefefb)
    for (let j = 0; j < 4; j++) {
      const x = -8.06 + 3.72 * j
      box(x, 15.39, 0.31, 0.31, 4.211, 4.266, 0x696666)
      box(x, 15.39, 0.23, 0.23, 4.194, 4.212, 0xf6f5df)
    }
    for (let k = 0; k <= 10; k++) {
      const x = -11.53 + k * 1.78
      box(x, 13.8, 0.026, 8.19, 4.256, 4.29, 0x928d82)
      face(x, 17.958, 0.031, 4.31, 5.45, 0xb9b7af)
    }
    for (let k = 0; k < 5; k++) box(-2.59, 9.82 + k * 1.94, 18.04, 0.027, 4.25, 4.28, 0xa99d86)
    for (const x of [-5.03, 6.1]) {
      box(x, 13.12, 0.66, 0.71, 0.07, 4.33, marble)
      tree(x - 0.5, 13, 3.12, true)
    }
    for (const x of [-13, 3.91, 19.11]) {
      const z = x === 3.91 ? 14.55 : 19.59
      const r = x === 3.91 ? 2.38 : 5.25
      for (let k = 0; k < 15; k++) {
        const pt = (j, y) => [x + r * cos((j * TAU) / 15), y, z + 0.72 * r * sin((j * TAU) / 15)]
        d.tri(pt(k, 0.26), pt(k + 1, 0.26), [x, 0.47, z], 0x65813d)
        d.quad(pt(k, 0.082), pt(k + 1, 0.082), pt(k + 1, 0.27), pt(k, 0.27), 0xebad34)
        if (k % 2 === 0)
          tree(
            x + 0.68 * r * cos((k * TAU) / 15),
            z + 0.49 * r * sin((k * TAU) / 15),
            1.19 + 0.41 * sin(k * 2)
          )
      }
      tree(x, z, x === 3.91 ? 3.35 : 7.98, true)
      for (let j = 0; j < 8; j++) {
        const u = x + r * 0.8 * sin(j * 0.83),
          v = z + r * 0.52 * cos(j * 0.83)
        m.scrub(u, v, 0.81 + 0.31 * sin(j * 2.23), j % 2 ? 0xea727b : 0xc8cc48)
        surface.wall('blooms', u, v + 0.31, 0.96, 0.29, 0.96, 1, 1, j % 2 ? 0xff9e8f : 0xe8e084)
      }
    }
    for (let i = 0; i < 4; i++) tree(23, 12 + 3 * i, 10.5 + i * 0.69, true)
    for (let k = 0; k < 9; k++) bar([8 + k, 4.54, 4.07], [8 + k, 5.42, 4.07], 0.026, iron)
    box(12, 4.01, 9, 1.21, 4.21, 4.52, marble)
    box(12, 4.06, 8.16, 0.09, 5.4, 5.48, iron)
  }
  // Hotel Rasil. The pair of palms and low basin sit on a single island.
  {
    const m = entrance(77)
    const { box, d, windows, band, flat, tree, face, bar, surface } = m
    const cream = 0xfff1cf
    flat(0, 11.5, 44, 22.9, 0.1, 0x91877c)
    surface.floor('concrete', 0, 11.5, 44, 22.9, 0.119, 4.2, 2.3, 0x948c81)
    surface.floor('pavers', 0, 6.43, 35.7, 6, 0.141, 11, 1.8, 0xead9bc)
    box(0, 1, 36, 3, 3.8, 33.85, cream)
    surface.wall('concrete', 0, 2.519, 35.97, 4.87, 33.8, 5.11, 4.1, 0xfff2d9)
    for (const x of [-10.8, -9.2, 4.61, 6.19]) box(x, 2.75, 0.16, 0.53, 4.9, 33.8, 0xd5c5a3)
    for (const x of [-5.09, 1.1]) box(x, 2.84, 0.19, 0.69, 4.9, 33.8, 0xdfc59e)
    windows(-2, 2.57, 5.9, 4.63, 33.73, 0x526578, 4, 16)
    windows(-2, 2.64, 8, 0.22, 3.91, 0x2b302e, 5, 1)
    for (let i = 0; i < 8; i++) {
      const y = 6.4 + i * 3.42
      for (const x of [-16, -12, -8, 3, 8, 12, 16])
        windows(x, 2.58, 1.88, y, y + 1.36, 0x62696a, 2, 1)
      for (const x of [5.4, -10]) {
        box(x, 2.82, 1.62, 0.62, y - 0.99, y - 0.89, 0xb09e89)
        box(x, 2.59, 1.43, 0.19, y - 0.98, y + 1.87, 0x766d63)
        box(x, 2.94, 1.19, 0.57, y - 0.94, y - 0.14, 0xd4cdbe)
        box(x, 3.25, 0.63, 0.06, y - 0.82, y - 0.26, 0x928d80)
        for (let j = 0; j < 5; j++)
          face(x, 3.302, 0.6, y - 0.75 + 0.092 * j, y - 0.731 + 0.092 * j, 0x5b5654)
      }
    }
    box(0, 5, 35.8, 8, 3.61, 4.88, cream)
    flat(0, 5, 35.8, 8, 3.6, 0xcfc2a8)
    box(0, 9.13, 20, 2.73, 3.6, 4.87, cream)
    box(0, 10.48, 20.13, 0.15, 4.82, 4.98, 0xd8c7a5)
    for (const s of [-1, 1]) {
      box(s * 11.29, 1.68, 13.18, 2.14, 0, 3.62, 0x807260)
      windows(s * 10.67, 2.78, 10.2, 0.85, 3.53, 0x695749, 6, 1)
      for (const x of [1.9, 6.2, 13.8]) {
        box(s * x, 8.21, 0.41, 0.54, 0, 3.74, 0xbda885)
        box(s * x, 8.21, 0.64, 0.74, 0.18, 0.67, 0x776651)
      }
      tree(s * 4.27, 12, 11.04, true)
      d.pole(s * 4.27, 0.31, 12, 0.176, 6.18, 0x544336)
      for (let j = 0; j < 14; j++)
        band(s * 4.27, 12, 0.193, 0.71 + j * 0.34, 0.181, 0.779 + j * 0.34, 0x362a25, 8)
      for (let k = 0; k < 9; k++)
        surface.wall(
          'grass',
          s * (1.04 + 0.623 * k),
          10.52,
          0.95,
          4.98,
          5.26 + 0.07 * sin(k),
          1,
          1,
          0x6f814a
        )
      for (let j = 0; j < 7; j++) tree(s * (2.82 + j * 0.51), 12 + sin(j), 1.26)
      for (let j = 0; j < 5; j++) flat(s * (5.68 + j * 3.1), 18, 0.103, 5.2, 0.134, ivory)
      band(s * 4.51, 12, 2.48, 0.11, 2.45, 0.55, 0x976a46)
      band(s * 4.51, 12, 2.44, 0.55, 0, 0.55, 0x456824)
      for (let i = 0; i < 9; i++)
        bar([s * 6.1 + i * 0.12, 0.31, 13.15], [s * 6.1 + i * 0.12, 0.67, 13.15], 0.013, iron)
    }
    band(0, 12.4, 3.22, 0.12, 3.26, 0.44, 0x89633f, 24)
    band(0, 12.4, 3.21, 0.45, 0, 0.45, 0x327797, 24)
    for (let i = 0; i < 8; i++)
      bar([-9, 0.146, 16.6 + i * 0.5], [-6.21, 0.146, 17.21 + i * 0.5], 0.055, ivory)
    band(-8, 17, 0.37, 0.12, 0.47, 0.65, ivory, 10)
    tree(-8, 17, 2.22, true)
    for (let i = 0; i < 8; i++) m.scrub(-9.99 + 2.69 * i, 8.98, 0.83)
    for (let j = 0; j < 7; j++) flat(-10.34 + j * 0.36, 20.56, 0.079, 1.58, 0.151, ivory)
    for (let k = 0; k < 12; k++)
      bar(
        [1.9 * sin(0.52 * k), 0.46, 12.4 + 1.16 * cos(0.52 * k)],
        [1.78 * sin(0.52 * k), 0.71, 12.4 + 1.11 * cos(0.52 * k)],
        0.016,
        0xb3d4dd
      )
    tree(10.51, 23.11, 15.13, true)
    tree(-11.71, 20.56, 14.92, true)
  }
  // Embajador. Cladding joints, individually tilted vents and the
  // blue pedestrian stair roof are visible from opposite directions.
  {
    const { d, box, windows, face, bar, tree, label, flat, surface, scrub } = entrance(78)
    box(0, 0.45, 24.65, 1.76, 0.02, 34.6, 0x1d5b74)
    windows(0, 1.37, 24.57, 0.14, 34.57, 0x2b86a7, 19, 16)
    box(0, -7.8, 24.54, 16, 30.8, 34.6, 0x1c697c, 0xafa595)
    for (const [x, w, y, h, red] of [
      [-10.6, 3.44, 5.1, 32.04, true],
      [-4.86, 5.44, 6.82, 31.63, false],
      [2.78, 5.92, 3.22, 35.04, true],
      [9.11, 4.57, 6.82, 31.74, false],
      [12.03, 0.62, 4.48, 33.28, true],
    ]) {
      const depth = red ? 1.97 : 1.61
      box(x, 1.41, w, 2 * (depth - 1.41), y, h, red ? 0xbb4954 : 0xe0c49e)
      if (red)
        surface.wall(
          'cladding',
          x,
          depth + 0.012,
          w,
          y,
          h,
          Math.ceil(w / 1.31) * 0.25,
          5.75,
          0xe66166
        )
      else
        surface.wall('concrete', x, depth + 0.012, w, y, h, Math.ceil(w / 1.31) * 0.23, 2.7, 0xefd6b0)
      const cols = Math.ceil(w / 1.31)
      for (let i = 1; i < cols; i++)
        face(x - w / 2 + (w * i) / cols, depth + 0.035, 0.038, y, h, red ? 0x812634 : 0xd4b689)
      for (let i = 1; i < 23; i++) {
        const a = y + ((h - y) * i) / 23
        face(x, depth + 0.018, w, a, a + 0.035, red ? 0x843839 : 0xd8b584)
      }
    }
    for (let k = 0; k < 7; k++)
      for (const x of [1.03, 4.55]) {
        const y = 7.33 + k * 3.81
        face(x, 2.04, 1.11, y, y + 0.45, 0x4f2631)
        d.quad(
          [x - 0.56, y + 0.14, 2.33],
          [x + 0.56, y + 0.14, 2.33],
          [x + 0.56, y + 0.58, 2],
          [x - 0.56, y + 0.58, 2],
          0xb34349
        )
      }
    for (let j = -5; j <= 5; j++) d.pole(j * 1.66, 34.59, 0.67, 0.049, 1.94, iron)
    for (const s of [-1, 1]) bar([s * 8.51, 34.64, 1], [s * 9.4, 36.13, 1.12], 0.06, iron)
    box(0, 0.41, 18, 0.11, 35.33, 35.48, iron)
    label('embajador', 0, 36.26, 1.17, 17.4, 3.54, null, '#b3313b')
    for (let j = -1; j <= 1; j++) {
      const u = j * 8.56
      box(u, 1.11, 1.17, 0.28, 34.54, 34.73, iron)
      for (const k of [-1, 1]) bar([u + k * 0.4, 34.65, 1.11], [u, 35.29, 1.15], 0.032, iron)
    }
    box(0, 3.04, 12.56, 4.97, 3.09, 3.61, 0x283333)
    flat(0, 2.99, 12.56, 4.91, 3.076, 0x6f6258)
    for (const x of [-4.83, 4.83]) box(x, 4.92, 0.56, 0.47, 0, 3.09, stone)
    for (let i = -3; i < 6; i++) {
      if (i === 0 || i === 1) continue
      const x = i * 1.95
      box(x, 5.3, 1.87, 1.35, 0.05, 0.57, 0x504637)
      scrub(x, 5.38, 2.17, 0x607644)
      scrub(x + 0.76, 5.72, 2.02, 0x899f55)
    }
    for (let i = 0; i < 23; i++) {
      const z = 1.92 + i * 0.342,
        h = 4.26 - 0.177 * i
      box(-10.41, z, 2.28, 0.35, 0, h, stone)
      for (const s of [-1, 1]) d.pole(-10.41 + s * 1.13, h, z, 0.035, 1.04, iron)
    }
    for (let i = 0; i < 10; i++) {
      const p = (j, z) => [
        -10.41 + 1.41 * cos((j * Math.PI) / 10),
        6.49 + 0.97 * sin((j * Math.PI) / 10) - 0.51 * (z - 1.64),
        z,
      ]
      d.quad(p(i, 1.64), p(i + 1, 1.64), p(i + 1, 9.86), p(i, 9.86), 0x547897)
      bar(p(i, 9.9), p(i + 1, 9.9), 0.061, stone)
    }
    for (const side of [-1, 1]) {
      bar([-10.41 + side * 1.13, 5.32, 1.92], [-10.41 + side * 1.13, 1.36, 9.61], 0.055, iron)
      for (let j = 0; j < 4; j++) {
        const z = 1.91 + j * 2.54,
          h = 6.49 - 0.51 * (z - 1.64)
        bar([-10.41 + side * 1.29, h, z], [-10.41 + side * 1.15, h - 1.41, z], 0.037, iron)
      }
    }
    surface.floor('concrete', 0, 10, 25, 20, 0.09, 3.76, 2.62, 0x938c82)
    box(-5, 7, 0.13, 0.13, 0.08, 6.95, iron)
    for (const s of [-1, 1]) {
      box(-5 + s * 0.31, 7, 0.48, 0.36, 6.73, 7.04, iron)
      box(-5 + s * 0.31, 7.16, 0.41, 0.114, 6.82, 6.99, 0xe4dec3)
    }
    flat(0, 10, 25, 20, 0.047, 0x98897e)
    for (let k = -4; k <= 4; k++) flat(k * 2.89, 11.82, 0.08, 5.1, 0.095, 0xdbcaab)
    d.pole(7.93, 0.07, 7.1, 0.085, 4.04, ivory)
    for (let j = -1; j <= 1; j++) {
      bar([7.93, 3.38, 7.1], [7.93 + j * 0.62, 3.99, 7.1], 0.056, ivory)
      box(7.93 + j * 0.62, 7.1, 0.36, 0.36, 3.97, 4.26, ivory)
    }
  }
  // The exposed masonry annex next to the Embajador occupies footprint
  // 24778. Its long axis runs from the service entrance to the street.
  {
    const [x, z, u, v, p, q, r, t] = city.blocks[24778][2]
    const w = hyp(p - u, q - v),
      l = hyp(u - x, v - z)
    const { d, box, bar, surface, windows } = site(
      78,
      (x + p) / 2,
      (z + q) / 2,
      atan2(u - x, v - z),
      36
    )
    const brick = 0x9d5943,
      stone = 0xc7bdab
    const edge = l / 2,
      side = w / 2
    box(0, 0, w, l, 0, 3.9, stone)
    box(0, -0.23, w - 0.51, l - 0.84, 3.9, 8.2, brick)
    box(0, -0.18, w - 0.33, l - 0.48, 8.2, 11.73, brick, 0x876b5b)
    box(0.61, -0.7, 9.9, 13.26, 11.73, 13.81, brick, 0x6d6053)
    for (const y of [3.83, 8.02, 11.65]) box(0, 0, w + 0.33, l + 0.21, y, y + 0.21, 0x918477, stone)
    for (const s of [-1, 1]) {
      for (const level of [0, 4.1, 8.3]) {
        const point = (k, j, e = 0.01) => [s * (side + e), level + j, k]
        const wall = (u, v, b, h, e) => [
          point(u, b, e),
          point(v, b, e),
          point(v, h, e),
          point(u, h, e),
        ]
        if (level > 0)
          surface('brick', wall(-edge + 0.12, edge - 0.21, 0.06, 3.36, 0.016), 12, 1.6, 0xcd8d6e)
        else surface('concrete', wall(-edge, edge, 0.03, 3.78, 0.014), 7, 1.11, 0xe8e1d1)
        for (let j = 0; j < 7; j++) {
          const a = -edge + 5 * j
          if (level === 0) surface('shutter', wall(a + 0.18, a + 4.7, 0.14, 3.29, 0.036))
          else if (j === 4 && level > 7) {
            d.quad(...wall(a + 0.14, a + 4.81, 0.07, 3.24, 0.041), 0x302722)
            for (let k = 0; k < 16; k++)
              box(
                s * (side + 0.032),
                a + 0.46 + 0.239 * k,
                0.31,
                0.24,
                level + 0.18 * k,
                level + 0.18 + 0.18 * k,
                stone
              )
            bar(point(a + 0.3, 0.97, 0.31), point(a + 4.38, 3.31, 0.31), 0.039, iron)
          } else {
            uvQuad(
              d,
              ...wall(a + 0.43, a + 4.37, 0.81, 3.15, 0.041),
              0x3e3e3d,
              -768.01,
              0.003,
              -2.98,
              0.994
            )
            if (level < 7) d.quad(...wall(a + 0.08, a + 4.8, 0.071, 1.02, 0.094), 0xc8bcb1)
          }
          box(s * side, a, 0.245, 0.194, level + 0.05, level + 3.61, 0xab9f8e)
        }
      }
      box(s * side, 0, 0.78, l, 3.22, 3.49, 0x934437)
      for (const y of [4.05, 8.25]) {
        surface.wall('brick', 0, s * (edge + 0.038), w - 0.48, y, y + 3.38, 8, 1.35, 0xb9765f)
        windows(0, s * (edge + 0.059), w - 2.61, y + 0.8, y + 2.91, 0x49464a, 11, 1)
        for (const i of [-1, 0, 1]) box(i * w * 0.304, s * edge, 0.22, 0.27, y, y + 3.6, stone)
      }
      for (let i = -1; i <= 1; i++)
        surface.wall('shutter', i * 5.99, s * (edge + 0.043), 5.5, 0.19, 3.21, 1, 1)
      box(0, s * edge, w, 1.16, 3.21, 3.49, 0x953d2e)
    }
  }
  // Hospital Uyapar. The narrow vertical sun screens in front of the
  // wards continue behind the weathered drop-off canopy.
  {
    const m = entrance(93)
    const { d, box, windows, label, flat, face, tree, bar, surface } = m
    box(0, 3.99, 23.9, 6.64, 0, 17.92, 0xad9778)
    surface.wall('concrete', 0, 7.329, 23.84, 4.58, 17.9, 6, 3, 0xcab198)
    face(0, 7.34, 23.86, 0, 4.73, 0x7392a6)
    surface.wall('concrete', 0, 7.353, 23.86, 0.07, 4.61, 6, 1.24, 0x85a9c8)
    for (const s of [-1, 1]) {
      windows(s * 8.31, 7.37, 3.11, 1.68, 3.11, 0x324256, 4, 1)
      box(s * 8.31, 7.46, 3.13, 0.22, 1.58, 1.69, ivory)
      surface.wall('grill', s * 8.31, 7.43, 3.11, 1.68, 3.11, 1.6, 0.79, 0xa5a6a7)
    }
    box(0, 3.85, 24.2, 7.25, 17.91, 18.47, 0xb8ae9b)
    for (let i = 0; i < 4; i++) {
      const y = 4.61 + i * 3.29
      windows(0, 7.36, 23.8, y, y + 1.91, 0x45505b, 18, 1)
      box(0, 7.53, 24.06, 0.61, y - 0.18, y + 0.08, 0x938a7e)
      for (let k = -3; k <= 3; k++) {
        const x = k * 3.32 + 0.6
        if ((k + i) % 3 === 1) continue
        box(x, 7.62, 0.89, 0.61, y - 0.72, y - 0.16, 0xbcb5a8)
        for (let j = 0; j < 5; j++)
          face(x, 7.948, 0.76, y - 0.64 + j * 0.086, y - 0.6 + j * 0.086, 0x6f716c)
      }
    }
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.93
      box(x, 7.78, 0.085, 0.17, 4.26, 18.41, 0xe6e7de)
      bar([x, 7.2, 18.21], [x, 7.81, 18.21], 0.051, stone)
    }
    windows(-1.71, 7.38, 9.42, 0.15, 3.38, 0x242e39, 8, 1)
    for (let j = 0; j < 7; j++) {
      const x = 1.2 + 0.746 * j
      box(x, 8.034, 0.713, 0.39, 0.57, 0.65, 0x363c4a)
      box(x, 7.83, 0.714, 0.062, 0.64, 1.23, 0x334c5c)
      box(x, 8.031, 0.143, 0.277, 0.14, 0.59, iron)
    }
    box(4.27, 7.44, 2.19, 0.09, 1.56, 2.79, 0x3a5063)
    for (let k = 0; k < 4; k++) {
      const x = 3.55 + 0.46 * k
      face(x, 7.51, 0.391, 1.72, 2.56, ivory)
      for (let i = 0; i < 4; i++) face(x, 7.517, 0.287, 2.31 - i * 0.08, 2.329 - i * 0.08, 0x938475)
    }
    box(0, 8.91, 15.1, 7.01, 3.71, 5.54, 0xf1edeb)
    flat(0, 8.91, 15.03, 6.98, 3.7, 0xe1ddd5)
    box(0, 9.23, 15.11, 6.53, 0.05, 0.19, 0x827b6e)
    for (const x of [-5.19, -1.76, 1.76, 5.19]) {
      box(x, 11.41, 0.35, 0.42, 0.16, 3.75, 0xcfc9bd)
      box(x, 11.41, 0.46, 0.48, 0.17, 1.21, 0xa8a398)
      box(x, 9.1, 0.54, 1.05, 3.58, 3.71, ivory)
    }
    surface.wall('concrete', 0, 12.423, 15.02, 3.73, 5.53, 3.2, 0.651, 0xf6f3f1)
    surface.floor('ceramic', 0, 9.33, 15.06, 6.21, 0.204, 4, 1.3, 0xbfaea0)
    for (const side of [-1, 1]) {
      const pt = (z, y) => [7.569 * side, y, z]
      surface(
        'concrete',
        [pt(7.48, 3.74), pt(12.41, 3.74), pt(12.41, 5.54), pt(7.48, 5.54)],
        1.32,
        0.52
      )
      for (let j = 0; j < 11; j++) {
        const i = (j * 7) % 11,
          x = side * (0.31 + i * 0.654)
        const top = 5.5 - 0.27 * sin(j * 5.47),
          y = top - 0.33 - 0.11 * cos(j * 8.2)
        d.tri(
          [x - 0.083, top, 12.439],
          [x + 0.1, top - 0.05, 12.439],
          [x + 0.038, y, 12.439],
          0x987f73
        )
      }
      box(7.46 * side, 10.08, 0.09, 0.11, 3.53, 5.52, 0xb2a198)
    }
    label('H O S P I T A L   U Y A P A R', 0, 4.64, 12.45, 11.6, 1.06, null, '#352e2d', '500')
    stains(m, 15, 5.5, 12.43, 74, 0xad9d92)
    stains(m, 14.5, 4.19, 12.43, 37, 0xafa39d)
    for (const s of [-1, 1]) {
      tree(s * 9.01, 9.34, 4.41, true)
      for (let i = 0; i < 8; i++) tree(s * (8.54 + i * 0.63), 11.14 + sin(i) * 0.28, 1.06)
      box(s * 10.25, 10.63, 4.83, 0.93, 0.05, 0.3, 0x827556, 0x586937)
      for (let j = 0; j < 3; j++) {
        const x = s * (5.92 - 1.34 * j)
        d.pole(x, 0.13, 12.63, 0.075, 0.78, 0xeaaf2c)
      }
    }
    for (let i = -7; i <= 7; i++)
      box(i * 0.86, 14.39, 0.094, 3.13, 0.086, 0.092, 0xddb451, 0xddb451, 0.47)
    flat(0, 16.01, 19, 7.32, 0.083, 0x655f58)
    for (const x of [-10, 10]) tree(x, 14.02, 4.17, true)
  }
  // Clínica Puerto Ordaz. Match the radius of the main mapped drum. The
  // dark glazing is continuous behind the individual off-white spandrels.
  {
    const { box, d, windows, flat, bar, tree, band, surface, scrub } = entrance(95)
    const porcelain = 0xbebdbc
    const arc = (k, r, h) => [0.59 + r * sin(k * 0.115), h, -0.26 + r * cos(k * 0.115)]
    for (let i = -15; i < 15; i++) {
      const panel = (r, y, t, c) =>
        d.quad(arc(i, r, y), arc(i + 1, r, y), arc(i + 1, r, t), arc(i, r, t), c)
      panel(15.84, 2, 23.96, 0x343847)
      uvQuad(
        d,
        arc(i, 15.857, 2.15),
        arc(i + 1, 15.857, 2.15),
        arc(i + 1, 15.857, 23.96),
        arc(i, 15.857, 23.96),
        i % 4 === 2 ? 0x4a4e59 : 0x303444,
        -768.01,
        0.003,
        -1.98,
        6.994
      )
      for (let j = 0; j < 7; j++) {
        const y = 22.27 - 3.18 * j
        panel(16.04, y, y + 1.82, porcelain)
        panel(16.08, y - 0.15, y, 0x6b6c73)
        panel(16.07, y + 1.69, y + 1.8, 0x9f9fa4)
        const q = (k, h) => arc(k, 16.066, h)
        surface(
          'concrete',
          [q(i, y + 0.02), q(i + 1, y + 0.02), q(i + 1, y + 1.69), q(i, y + 1.69)],
          0.466,
          0.381,
          0xcfcecf
        )
        bar(arc(i, 16.08, y), arc(i, 16.08, y + 1.81), 0.014, 0x999792)
        bar(arc(i, 15.89, y - 1.39), arc(i, 15.89, y - 0.15), 0.027, 0x9d9d95)
      }
      panel(16.18, 24.09, 24.41, iron)
      d.quad(
        arc(i, 16.18, 24.39),
        arc(i + 1, 16.18, 24.39),
        arc(i + 1, 12.91, 24.4),
        arc(i, 12.91, 24.4),
        stone
      )
    }
    // Curved corner of the neighbouring clinical wing, tangential to
    // the long frontage, with brick piers and continuous horizontal glazing.
    const west = (k, r, h) => [-30.31 + r * sin(k * 0.073), h, 11.4 + r * cos(k * 0.073)]
    for (let i = -9; i < 9; i++) {
      const arcStrip = (r, b, h, c) =>
        d.quad(west(i, r, b), west(i + 1, r, b), west(i + 1, r, h), west(i, r, h), c)
      arcStrip(11.86, 0.11, 16.21, 0x292d37)
      for (let j = 0; j < 5; j++) {
        const h = 1.65 + j * 3.25
        arcStrip(12.1, h, h + 1.77, 0xc8beb1)
        arcStrip(12.12, h + 1.76, h + 1.83, 0x817569)
        bar(west(i, 11.95, h - 1.46), west(i, 11.95, h), 0.018, 0x6f6867)
      }
      d.quad(
        west(i, 12.1, 16.5),
        west(i + 1, 12.1, 16.5),
        west(i + 1, 4.3, 16.5),
        west(i, 4.3, 16.5),
        0xbdb1a2
      )
    }
    for (const x of [-36.94, -23.27]) {
      box(x, 18.52, 2.31, 6.82, 0.07, 16.91, 0xaf7359)
      surface.wall('brick', x, 21.951, 2.29, 0.07, 16.88, 1.37, 7, 0xc1886a)
      for (let j = 0; j < 5; j++)
        windows(x, 21.98, 1.27, 1.66 + 3.18 * j, 2.79 + 3.18 * j, 0x424049, 1, 1)
    }
    box(-6.89, 13.86, 36, 6.71, 0.04, 4.85, 0xbfbcb6)
    windows(-6.81, 17.25, 35.89, 0.18, 4.72, 0x30333c, 21, 2)
    box(-6.9, 17.34, 36, 0.54, 2.29, 3.13, 0xc8c9c0)
    box(-6.9, 17.34, 36, 0.63, 4.57, 5.43, 0xd9d9d0)
    box(-2, 17.7, 11.23, 5.7, 5.91, 7.28, 0xc3c0b9)
    flat(-2, 17.7, 11.23, 5.69, 5.9, 0x9e9488)
    box(-15, 18.64, 15, 2.84, 2.8, 3.41, 0x876849)
    for (let j = 0; j < 4; j++) d.pole(-21 + j * 4.45, 0, 19.57, 0.12, 2.84, 0x714a34)
    for (let j = 0; j < 13; j++) {
      const z = 17.61 + j * 0.32
      box(-2, z, 9.44, 0.34, 0.03, 2.46 - j * 0.18, 0x928b82, 0xb3b0a8)
    }
    for (const x of [-6.87, -2, 2.87]) {
      d.pole(x, 0.04, 19.28, 0.115, 5.98, iron)
      for (let k = 0; k < 5; k++) d.pole(x, 2.42 - k * 0.531, 17.74 + 0.93 * k, 0.035, 1.08, iron)
      bar([x, 3.48, 17.74], [x, 1.36, 21.46], 0.044, iron)
    }
    surface.wall('concrete', -2, 20.57, 11.2, 5.94, 7.28, 2.1, 0.41, 0xbcbab7)
    for (let j = 0; j < 5; j++) box(-6.51 + j * 2.29, 20.61, 0.035, 0.082, 5.97, 7.28, 0x7f7d7b)
    surface.floor('concrete', -4, 23, 48, 13.37, 0.078, 5.2, 2.9, 0xaaa096)
    surface.floor('concrete', -3.1, 36.41, 51, 13.5, 0.079, 3.4, 1.08, 0x666264)
    for (let j = 0; j < 6; j++) {
      const x = -2.23 + j * 1.03
      scrub(x, 27.82, 0.41 + 0.14 * cos(j), 0x729354)
      surface.wall('blooms', x, 27.97, 0.98, 0.11, 0.72, 1, 1)
    }
    for (let j = 0; j < 4; j++) {
      const x = 13.28 + j * 3.08,
        z = 25.1 + sin(j * 3.62) * 1.86
      tree(x, z, 6.7 + sin(j * 2.27) * 1.04)
      scrub(x, z, 1.24, 0x626b3e)
    }
    flat(-4, 23, 48, 13.37, 0.044, 0x897d74)
    flat(-3.1, 36.41, 51, 13.5, 0.044, 0x5b5650)
    flat(-3.1, 29.87, 51, 0.26, 0.082, 0xd9ac5b)
    for (let i = -4; i < 4; i++) flat(i * 6.18, 37.14, 2.35, 0.11, 0.084, ivory)
    for (let i = -7; i < 6; i++) if (i < -3 || i > 1) flat(i * 3.1 + 1.54, 23, 0.11, 5, 0.085, ivory)
    for (const x of [-15.39, 8.82]) {
      band(x, 28.67, 2.76, 0.1, 2.79, 0.38, 0xc6a762)
      band(x, 28.67, 2.79, 0.38, 0, 0.41, 0x71954a)
      tree(x, 28.67, 5.44, true)
      for (let i = 0; i < 7; i++) tree(x + 1.49 * sin(i * 0.9), 28.67 + 1.56 * cos(i * 0.9), 1.56)
    }
    d.pole(4.92, 0.09, 24.93, 0.092, 8.28, 0x51565d)
    bar([4.92, 6.97, 24.93], [4.92, 8.13, 22.93], 0.055, iron)
    bar([4.92, 8.31, 24.93], [4.92, 8.13, 9.49], 0.076, iron)
    bar([4.92, 8.28, 24.93], [1.19, 9.08, 24.93], 0.068, iron)
    bar([4.92, 6.97, 24.93], [2.48, 8.78, 24.93], 0.039, iron)
    for (const x of [1.34, 2.83]) {
      box(x, 24.96, 0.239, 0.28, 8.15, 8.93, 0x292627)
      for (let k = 0; k < 3; k++)
        box(x, 25.119, 0.12, 0.08, 8.23 + k * 0.217, 8.36 + k * 0.217, k === 2 ? 0xb4502e : 0x453c35)
    }
    for (let i = 0; i < 3; i++) {
      box(4.92, 9.99 + i * 4.13, 0.34, 1.11, 7.82, 8.32, 0x393439)
      box(4.72, 9.99 + i * 4.13, 0.09, 0.85, 7.89, 8.13, 0x966951)
    }
  }
}
