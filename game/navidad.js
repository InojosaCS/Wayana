// Parque La Navidad, between Carrera Macagua and Av. Las Américas.
// The two sculptures are 224 m apart. Keep independent bounds so an arrival at
// the mill doesn't force the aluminum tree or promenade into the street pass.
const navidadSoldiers = [
  [510.1, -274.4],
  [502.9, -291],
  [496.6, -312.9],
  [483.2, -348],
  [480.7, -354.6],
  [462.7, -408],
  [452.6, -439.3],
]
const navidadCanes = [
  [506.2, -282],
  [499.5, -300.1],
  [490.8, -334.3],
  [474.4, -370.7],
  [468.4, -387.7],
  [456.7, -424.2],
  [453.9, -451],
]

function navidadGround(x, z) {
  if (x < 441 || x > 573 || z < -521 || z > -246) return false
  if (z < -459) return x > 460 && x < 555
  return (
    hyp(x - 526, z + 271) < 27 ||
    Math.abs(x - (510 + 0.35 * (z + 274))) < 5 ||
    hyp(x - 484, z + 375) < 11 ||
    hyp(x - 559, z + 343) < 6
  )
}

function navidadBarrier(x, z, r) {
  if (x < 441 || x > 573 || z < -529 || z > -246) return false
  if (z < -460) {
    if (hyp(x - 502, z + 494) < 4.44 + r) return true
    // Both fence runs lie on x + z = -13. Leave the 13 m gate clear.
    return (
      Math.abs(x + z + 13) < Math.SQRT2 * (r + 0.056) &&
      ((x >= 463 && x <= 493) || (x >= 506 && x <= 514))
    )
  }
  if (
    hyp(x - 526, z + 271) < 6.6 + r ||
    hyp(x - 484, z + 375) < 4.4 + r ||
    hyp(x - 559, z + 343) < 1.6 + r
  )
    return true
  for (const [a, b] of navidadSoldiers) if (hyp(x - a, z - b) < 0.66 + r) return true
  for (const [a, b] of navidadCanes) if (hyp(x - a, z - b) < 0.36 + r) return true
  return false
}

function buildNavidad({ site }) {
  const ivory = 0xf8e9c6,
    beam = 0x573427,
    iron = 0x272837
  // Molino de la Navidad, OSM way 676670495. North-facing lattice sails,
  // six corrugated faces and a timber entrance on the opposite elevation.
  {
    const { band, box, d, face, bar, tree, surface, scrub } = site(111, 502, -494, 0, 57)
    // The red earth around the foundation stops before the concrete path.
    const dirt = (j, inner) => {
      const a = (TAU * j) / 49,
        r = (inner ? 6.2 : 11.3) + sin(a * 5 + 0.6) * 0.93 + 0.45 * sin(13 * a)
      return [r * sin(a), inner ? 0.055 : 0.045, r * cos(a)]
    }
    for (let j = 0; j < 49; j++) {
      d.quad(
        dirt(j, true),
        dirt(j + 1, true),
        dirt(j + 1, false),
        dirt(j, false),
        j % 3 ? 0xb39763 : 0xbca06a
      )
      d.tri(dirt(j, true), dirt(j + 1, true), [0, 0.063, 0], 0xc19b69)
      const patched = (n, outer) => {
        const [x, y, z] = dirt(n, !outer)
        return [x, y + 0.014, z]
      }
      surface(
        'soil',
        [patched(j, false), patched(j + 1, false), patched(j + 1, true), patched(j, true)],
        0.34,
        1.3,
        j % 3 ? 0xf8e7d3 : 0xf3e2c6
      )
      if (j % 6 === 0) {
        const [x, , z] = dirt(j, false)
        if (Math.abs(x) > 2.65) scrub(x, z, 0.27 + 0.13 * sin(x), 0xada35e)
      }
    }
    box(0, 8.56, 2.5, 6.68, 0.036, 0.08, 0xc9b899)
    surface.floor('pavement', 0, 8.56, 2.5, 6.68, 0.094, 1, 3)
    surface.floor('soil', 0, 0, 11.53, 11.53, 0.085, 3, 3)
    for (const s of [-1, 1]) {
      bar([s * 1.29, 0.145, 5.27], [s * 1.29, 0.11, 11.84], 0.047, 0xc3aa90)
      for (let i = 0; i < 5; i++) {
        const x = s * (6.38 + 1.32 * i),
          z = 7.61 + 1.12 * sin(i * 6.73)
        surface.wall('grass', x, z, 0.79, 0.035, 0.42 + 0.17 * cos(i), 1, 1, 0xcfc388)
      }
    }
    const mesh = 0x466453
    // Leave access gaps on both pedestrian approaches.
    function fence(x, z, u, v, n) {
      const point = (i, h) => [x + ((u - x) * i) / n, h, z + ((v - z) * i) / n]
      for (let h of [0.24, 1.73]) bar(point(0, h), point(n, h), 0.024, mesh)
      for (let i = 0; i <= n; i++) {
        const p = point(i, 0)
        d.pole(p[0], 0, p[2], 0.044, 1.91, mesh)
        if (i % 3 === 0 && i < n) bar(point(i, 1.73), point(i + 1, 0.24), 0.028, mesh)
        if (i < n)
          surface(
            'fence',
            [point(i, 0.24), point(i + 1, 0.24), point(i + 1, 1.73), point(i, 1.73)],
            2.6,
            1.4,
            0x9eac8d
          )
      }
    }
    fence(-39, 18, -9, -12, 13)
    fence(4, -25, 12, -33, 3)
    box(0, 0, 10.5, 10.5, 0, 0.14, 0x287449, 0x459963)
    band(0, 0, 4.65, 0.14, 4.65, 0.26, beam, 6)
    band(0, 0, 4.68, 2.86, 5.27, 3.05, 0x492128, 6)
    band(0, 0, 5.27, 3.04, 5.27, 3.36, 0x832726, 6)
    for (let side = 0; side < 6; side++) {
      const a = (side * TAU) / 6,
        b = ((side + 1) * TAU) / 6
      // u follows a single face. Trim and windows share the taper.
      function panel(u, v, y, h, color, offset = 0, tile) {
        function point(t, l) {
          const r = (l < 3.05 ? 4.65 : 5.27 - 0.118 * (l - 3.32)) + offset
          return [r * (sin(a) * (1 - t) + sin(b) * t), l, r * (cos(a) * (1 - t) + cos(b) * t)]
        }
        const q = [point(u, y), point(v, y), point(v, h), point(u, h)]
        if (tile) surface(tile, q, 2.25, 3.39, color)
        else d.quad(...q, color)
      }
      panel(0, 1, 0.26, 3, 0xfff3d8)
      panel(0, 1, 2.7, 3, 0xc5af95, 0.014)
      const atDoor = side === 0 || side === 5
      for (const s of [0.25, 0.75]) {
        if (atDoor && (side === 0 ? s < 0.5 : s > 0.5)) continue
        panel(s - 0.09, s + 0.09, 1.19, 2.36, beam, 0.026)
        panel(s - 0.074, s + 0.074, 1.25, 2.3, atDoor ? 0x975830 : 0x292738, 0.038)
        for (const dx of [-0.04, 0, 0.04])
          panel(s + dx - 0.004, s + dx + 0.004, 1.24, 2.32, atDoor ? beam : 0x684848, 0.05)
      }
      if (atDoor) {
        for (const h of [0.23, 1.05, 2.29]) panel(0, 1, h, h + 0.14, beam, 0.056)
        panel(0.0, 0.036, 0.2, 3, beam, 0.06)
        panel(0.964, 1, 0.2, 3, beam, 0.06)
        const tx = side === 0 ? 1 : -1
        for (const h of [0.39, 1.03])
          bar([tx * 1.5, h, 3.88], [tx * 4.04, 1.42 - h, 2.39], 0.065, beam)
      }

      panel(0, 1, 3.3, 14.7, 0xa73428)
      panel(0, 1, 3.3, 14.6, side % 2 ? 0xf7dadd : 0xf8e6de, 0.017, 'brickRed')
      for (let h = 4.05; h < 14; h += 0.9) panel(0.02, 0.98, h, h + 0.017, 0x753029, 0.031)
      panel(0, 1, 14.05, 14.7, 0x681f24, 0.035)
      panel(-0.016, 0.023, 3.27, 14.55, ivory, 0.062)
      panel(0.022, 0.03, 3.3, 14.53, 0x70291f, 0.063)
      for (let i = 0; i < 3; i++) {
        const y = [5.36, 9.39, 12.5][i]
        for (let j = 0; j < 3 - i; j++) {
          const s = 0.5 + (j - (2 - i) / 2) * 0.265,
            w = 0.066 + i * 0.007
          panel(s - w - 0.012, s + w + 0.012, y, y + 1.09, ivory, 0.052)
          panel(s - w, s + w, y + 0.055, y + 1.035, 0x24202a, 0.068)
          panel(s - w, s + w, y + 0.06, y + 0.16, 0x403139, 0.079)
          panel(s - w - 0.014, s + w + 0.014, y - 0.035, y + 0.049, 0xd1b295, 0.11)
          panel(s - w - 0.01, s + w + 0.01, y - 0.11, y - 0.036, 0x6c2721, 0.09)
          panel(s - w + 0.008, s + w - 0.008, y + 0.95, y + 1.02, 0x4f3835, 0.089)
        }
      }
    }
    box(0, 4.21, 3.28, 0.94, 0.14, 2.82, beam)
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * 0.184
      face(x, 4.71, 0.179, 0.21, 2.63, [0x824525, 0x915632, 0x7a452a, 0x8b5033][i % 4])
    }
    for (const side of [-1, 1]) {
      face(side * 0.09, 4.725, 0.08, 1.28, 1.51, iron)
      for (let i = 0; i < 7; i++) {
        const x = side * (0.118 + i * 0.181)
        face(x, 4.719, 0.007, 0.29, 2.54, 0x552d1f)
        face(x + 0.013, 4.717, 0.014, 0.27, 2.54, 0xae6334)
      }
      box(side * 0.09, 4.79, 0.053, 0.103, 1.28, 1.51, 0x372219)
      box(side * 1.51, 4.73, 0.18, 0.12, 0.14, 2.67, 0x4d261a)
      box(side * 1.61, 4.63, 0.14, 0.27, 0.14, 0.41, 0x805137)
      box(side * 0.82, 4.73, 1.63, 0.23, 2.67, 2.74, 0x936238)
      for (const y of [0.45, 2.37]) face(side * 1.3, 4.72, 0.32, y, y + 0.085, ivory)
    }
    // The cap has flat front and rear faces above the corners of the body.
    // Offset the octagon half a face so the folded trim sits on the slope.
    for (let i = 0; i < 8; i++) {
      function corner(j, r, h) {
        const a = ((j + 0.5) * TAU) / 8
        return [r * sin(a), h, r * cos(a)]
      }
      const eave = (r, b, R, t, col) =>
        d.quad(corner(i, r, b), corner(i + 1, r, b), corner(i + 1, R, t), corner(i, R, t), col)
      eave(3.4, 14.32, 4.85, 14.4, 0x221e26)
      eave(4.85, 14.4, 4.66, 15.62, 0x30303a)
      eave(4.66, 15.62, 2.45, 18.15, i % 2 ? 0x393846 : 0x3e3c46)
      eave(4.89, 14.35, 4.91, 14.46, 0x2b2630)
      eave(4.72, 15.58, 4.71, 15.63, 0x50484b)
      for (let j = 1; j < 4; j++) {
        const t = j * 0.25
        const p = (r, h) => corner(i, r, h).map((a, k) => a * (1 - t) + corner(i + 1, r, h)[k] * t)
        bar(p(4.701, 15.61), p(2.48, 18.16), 0.015, 0x514f56)
      }
      d.tri(corner(i, 2.45, 18.15), corner(i + 1, 2.45, 18.15), [0, 18.16, 0], iron)
      bar(corner(i, 4.66, 15.62), corner(i, 2.45, 18.15), 0.035, 0x24242b)
    }
    const folded = [
      [-0.9, 17.24, 3.29],
      [-0.34, 16.29, 4.09],
      [0.31, 17.24, 3.29],
      [0.9, 16.29, 4.09],
    ]
    for (let k = 1; k < folded.length; k++) bar(folded[k - 1], folded[k], 0.116, ivory)
    for (const s of [-1, 1]) {
      box(s * 2.21, 3.69, 0.55, 0.28, 14.12, 14.46, iron)
      face(s * 2.21, 3.84, 0.43, 14.18, 14.34, ivory)
    }
    // Keep the sails open from both sides, including the wire stays. Flat
    // lattice strips share one mesh and avoid individual shadow casters.
    box(0, -4.84, 0.68, 1.8, 14.79, 15.5, iron)
    box(0, -5.91, 1.7, 0.48, 14.3, 16, 0x171e2a)
    for (const x of [-0.71, 0.71])
      for (const h of [14.49, 15.8]) box(x, -6.17, 0.097, 0.1, h, h + 0.1, 0x5d6976)
    const rotor = (a, r, w) => [r * sin(a) + w * cos(a), 15.15 + r * cos(a) - w * sin(a), -5.85]
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.098,
        c = [0x1458a7, 0xfff9ed, 0xfc3e49, 0xffc433][i]
      function strip(r, R, w, W) {
        d.quad(rotor(a, r, w), rotor(a, r, W), rotor(a, R, W), rotor(a, R, w), c)
      }
      bar(rotor(a, 0.62, 0), rotor(a, 11.12, 0), 0.108, c)
      for (const edge of [-0.71, 0.71]) {
        const A = rotor(a, 0.8, edge),
          B = rotor(a, 11.13, edge)
        d.quad(A, B, [B[0], B[1], -5.66], [A[0], A[1], -5.66], c)
      }
      for (let j = 0; j <= 3; j++) {
        const w = (j - 1.5) * 0.442
        strip(0.77, 11.15, w - 0.054, w + 0.054)
      }
      for (let j = 0; j < 5; j++) {
        const h = 0.87 + 2.52 * j
        bar(rotor(a, h, -0.72), rotor(a, h, 0.72), 0.044, c)
      }
      for (let n = 0; n <= 35; n++) {
        const r = 0.8 + n * 0.294
        strip(r - 0.04, r + 0.04, -0.7, 0.7)
      }
      bar(rotor(a, 3.87, 0.66), rotor(a + TAU / 4, 3.87, -0.66), 0.024, iron)
    }
    for (const [x, z, h] of [
      [20, -3, 5.4],
      [16, 7, 6],
      [-17, 3, 5],
      [-11, 16, 4.6],
      [12, 25, 5.7],
      [20, 20, 7.1],
    ])
      tree(x, z, h)
  }
  // Alejandro Otero's aluminum tree (676670474). Ten rings of suspended
  // vanes leave gaps through to the wire diagonals and central shaft.
  {
    const { box, band, bar, d, tree, surface, scrub } = site(111, 526, -271, 0, 84)
    const steel = [0x798f9a, 0xf7eaca, 0xcbcbcb, 0xe8dfd9, 0x97afbd, 0xecebe9]
    box(0, 0, 4.2, 4.2, 0, 0.12, 0xb2a790)
    surface.floor('pavement', 0, 0, 4.21, 4.21, 0.138, 1.5, 1.5)
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14
      const x = 10 * sin(a),
        z = 10 * cos(a)
      if (z < 4) scrub(x, z, 1.25 + 0.32 * cos(a * 4), 0x6b864f)
    }
    band(0, 0, 0.64, 0.12, 0.34, 0.69, 0xc8c6c1, 10)
    band(0, 0, 0.34, 0.69, 0.17, 19.9, steel[0], 10)
    for (let j = 0; j < 10; j++) {
      const y = 1.78 + j * 1.77,
        r = 7.17 - j * 0.741,
        n = Math.max(1, Math.round(r * 0.67))
      const axis = (a, h) => [sin(a) * r, h, cos(a) * r]
      for (let side = 0; side < 8; side++) {
        const a = (side * TAU) / 8,
          b = ((side + 1) * TAU) / 8
        const A = axis(a, y),
          B = axis(b, y)
        bar(A, B, 0.069, 0xe1ded6)
        bar(axis(a, y + 1.74), axis(b, y + 1.74), 0.048, 0x9a9ba2)
        bar(A, [0, y, 0], 0.038, steel[0])
        d.quad(A, axis(b, y + 1.69), axis(b, y + 1.74), axis(a, y + 0.05), steel[2])
        bar(A, axis(a, y + 1.77), 0.031, steel[0])
        d.quad(B, axis(a, y + 1.69), axis(a, y + 1.74), axis(b, y + 0.05), steel[1])
        const step = (r * sin(TAU / 16)) / n
        for (let k = 0; k < n; k++) {
          // Alternating sheet angles pick up the sun on different faces.
          const t = (k + 0.5) / n,
            x = A[0] * (1 - t) + B[0] * t,
            z = A[2] * (1 - t) + B[2] * t
          const angle = (a + b) / 2 + 0.96 * sin(side * 11 + k * 4 + j * 2.8)
          const u = step * cos(angle) * 0.82,
            v = -step * sin(angle) * 0.82
          function point(f, h) {
            return [x + f * u, y + h, z + f * v]
          }
          d.quad(
            point(-0.88, 0.18),
            point(1, 0.18),
            point(1, 1.68),
            point(-0.88, 1.68),
            steel[(k + side + j) % 6]
          )
          d.quad(point(-1, 0.18), point(-0.88, 0.18), point(-0.88, 1.68), point(-1, 1.68), 0xffefdb)
          const polished = (f, h) => [
            x + f * u - (0.021 * v) / step,
            y + h,
            z + f * v + (0.021 * u) / step,
          ]
          surface(
            'aluminum',
            [polished(-0.87, 0.18), polished(1, 0.18), polished(1, 1.68), polished(-0.87, 1.68)],
            1,
            1,
            steel[(k + side + j * 2) % 6]
          )
          bar(point(-0.83, 0.17), point(-0.83, 1.69), 0.018, 0xabaeb3)
        }
      }
    }
    // A folded five-point star, turned towards Carrera Macagua.
    function star(i) {
      const a = (i * TAU) / 10,
        w = i % 2 ? 0.49 : 1.09
      return [0.37 * w * sin(a), 20.59 + w * cos(a), 0.93 * w * sin(a)]
    }
    for (let j = 0; j < 10; j++) {
      d.tri(star(j), star(j + 1), [-0.21, 20.59, 0.085], j % 2 ? steel[0] : steel[1])
      d.tri(star(j), star(j + 1), [0.21, 20.59, -0.085], j % 2 ? steel[1] : steel[0])
      bar(star(j), star(j + 1), 0.033, 0xfff1c1)
    }
    // Painted light standard and white pickets at the ceremonial side.
    d.pole(-5, 0, 8, 0.073, 4.5, 0xab352c)
    band(-5, 8, 0.17, 4.23, 0.3, 4.51, 0xfff3d2, 7)
    band(-5, 8, 0.39, 4.51, 0, 4.73, 0xa83829, 7)
    for (let i = 0; i < 19; i++) {
      const x = -10.3 + i * 0.24,
        z = -2.25 + i * 0.19
      d.quad(
        [x - 0.09, 0, z - 0.075],
        [x + 0.09, 0, z + 0.075],
        [x + 0.09, 0.73, z + 0.075],
        [x - 0.09, 0.73, z - 0.075],
        ivory
      )
      d.tri([x - 0.09, 0.73, z - 0.075], [x + 0.09, 0.73, z + 0.075], [x, 0.9, z], ivory)
    }
    for (const y of [0.22, 0.59]) bar([-10.3, y, -2.25], [-5.98, y, 1.17], 0.038, ivory)
    for (const [x, z, h] of [
      [14, -11, 10],
      [12, 7, 6.6],
      [18, 1, 9],
      [2, -13, 6],
      [-14, -11, 7.5],
      [-4, 13, 5],
      [23, -9, 8],
    ])
      tree(x, z, h)
    // El Pozo de la Felicidad, on the eastern spur of the footpath.
    band(33, -72, 1.57, 0, 1.57, 1.05, 0xa36144, 12)
    band(33, -72, 1.72, 1.05, 1.1, 1.13, ivory, 12)
    band(33, -72, 1.15, 0.91, 0, 0.91, 0x215568, 12)
    for (let i = 0; i < 12; i++) {
      const point = (j, y) => [33 + 1.584 * sin((j * TAU) / 12), y, -72 + 1.584 * cos((j * TAU) / 12)]
      surface('brick', [point(i, 0), point(i + 1, 0), point(i + 1, 1.05), point(i, 1.05)], 0.43, 0.5)
    }
    for (const s of [-1, 1]) {
      box(33 + s * 1.36, -72, 0.19, 0.19, 1, 2.74, beam)
      d.quad(
        [33, 3.67, -73.56],
        [33 + s * 1.68, 2.56, -73.56],
        [33 + s * 1.68, 2.56, -70.44],
        [33, 3.67, -70.44],
        0x99362c
      )
    }
    bar([31.6, 2.1, -72], [34.4, 2.1, -72], 0.08, beam)
    d.pole(33, 1.03, -72, 0.017, 1.08, iron)
  }
  // The OSM footways are already in the road mesh. Place artwork at the
  // surveyed nodes, keeping the promenade and gates walkable.
  {
    const { box, d, band, bar, tree } = site(111, 490, -380, 0, 123)
    const red = 0xc33126,
      gold = 0xe9b742,
      navy = 0x17314f
    for (const [u, v] of navidadSoldiers) {
      const x = u - 490,
        z = v + 380
      band(x, z, 0.69, 0, 0.61, 0.28, 0x7a7767, 8)
      band(x, z, 0.61, 0.28, 0, 0.28, ivory, 8)
      for (const s of [-1, 1]) {
        const a = x + 0.067 * s,
          b = z + 0.186 * s
        d.pole(a, 0.3, b, 0.145, 1.16, ivory)
        d.pole(a, 0.29, b, 0.15, 0.61, iron)
        box(a - 0.07, b + 0.02, 0.42, 0.245, 0.28, 0.44, iron, iron, -0.35)
        d.pole(x + 0.154 * s, 1.39, z + 0.422 * s, 0.115, 0.87, red)
        d.pole(x + 0.154 * s, 1.37, z + 0.422 * s, 0.115, 0.18, ivory)
      }
      band(x, z, 0.36, 1.35, 0.418, 2.28, red, 8)
      band(x, z, 0.42, 2.28, 0.28, 2.38, gold, 8)
      band(x, z, 0.391, 1.51, 0.395, 1.62, iron, 8)
      d.pole(x, 2.36, z, 0.326, 0.62, 0xd99f6a)
      band(x, z, 0.37, 2.94, 0.42, 3.65, navy, 8)
      band(x, z, 0.42, 3.65, 0, 3.68, navy, 8)
      band(x, z, 0.397, 2.95, 0.396, 3.04, gold, 8)
      band(x, z, 0.429, 3.54, 0.432, 3.6, gold, 8)
      for (const s of [-1, 1]) {
        box(x - 0.294 + 0.04 * s, z + 0.107 + 0.107 * s, 0.049, 0.053, 2.66, 2.74, iron)
        bar(
          [x - 0.36 + 0.071 * s, 1.76, z + 0.13 + 0.196 * s],
          [x - 0.38 - 0.071 * s, 2.23, z + 0.14 - 0.196 * s],
          0.044,
          ivory
        )
      }
    }
    for (const [u, v] of navidadCanes) {
      const x = u - 490,
        z = v + 380
      for (let n = 0; n < 10; n++) d.pole(x, n * 0.28, z, 0.14, 0.28, n % 2 ? ivory : red)
      function hook(n) {
        const a = (n * TAU) / 20,
          offset = 0.48 * (1 - cos(a))
        return [x + offset * 0.34, 2.8 + 0.48 * sin(a), z + offset * 0.94]
      }
      for (let n = 0; n < 10; n++) bar(hook(n), hook(n + 1), 0.14, n % 4 < 2 ? red : ivory)
    }

    // Roundabout and small lookout along the western bend.
    band(-6, 5, 4.75, 0.06, 4.75, 0.36, red, 16)
    band(-6, 5, 4.75, 0.36, 0, 0.36, 0xc59259, 16)
    band(-6, 5, 0.49, 0.36, 0.54, 4.8, red, 8)
    for (let i = 0; i < 16; i++) {
      const onRing = (j, y, r) => [-6 + sin((j * TAU) / 16) * r, y, 5 + cos((j * TAU) / 16) * r]
      d.tri(onRing(i, 3.51, 4.97), onRing(i + 1, 3.51, 4.97), [-6, 5.22, 5], i % 2 ? ivory : red)
      d.quad(
        onRing(i, 3.51, 4.97),
        onRing(i + 1, 3.51, 4.97),
        onRing(i + 1, 3.19, 4.97),
        onRing(i, 3.19, 4.97),
        gold
      )
      if (i % 2 === 0) {
        const [x, , z] = onRing(i, 0.36, 3.75)
        d.pole(x, 0.36, z, 0.049, 3.51, gold)
        box(x, z, 0.93, 0.38, 0.98, 1.26, i % 4 ? navy : red, ivory, (i * TAU) / -16)
      }
    }
    for (const x of [-16.5, -12.5]) for (const z of [-15, -11]) d.pole(x, 0, z, 0.16, 6, beam)
    box(-14.5, -13, 4.57, 4.57, 3.28, 3.52, beam)
    band(-14.5, -13, 4.14, 5.75, 0, 7.44, 0xa23b23, 4)
    for (let k = 0; k < 4; k++) {
      const corner = (i, y) => [
        -14.5 + 2 * (i % 4 < 2 ? 1 : -1),
        y,
        -13 + 2 * (i % 4 === 0 || i % 4 === 3 ? 1 : -1),
      ]
      for (const h of [3.92, 4.43]) bar(corner(k, h), corner(k + 1, h), 0.059, beam)
      bar(corner(k, 0), corner(k + 1, 3.29), 0.09, beam)
    }

    // The sand play areas sit on opposite sides of the mill's approach.
    for (const [x, z, r] of [
      [-11, -85, 8.1],
      [47, -102, 8.8],
      [-25, -62, 4.5],
    ]) {
      band(x, z, r, 0.061, 0, 0.061, 0xe1b883, 12)
      band(x, z, r + 0.17, 0.068, r, 0.071, 0xb36940, 12)
      const h = r > 5 ? 3.44 : 2.15
      d.quad(
        [x - 0.53, 0.08, z + h],
        [x + 0.53, 0.08, z + h],
        [x + 0.53, h, z],
        [x - 0.53, h, z],
        0xb4b5ad
      )
      for (const s of [-0.54, 0.54]) {
        bar([x + s, 0.08, z + h], [x + s, h, z], 0.094, red)
        bar([x + s, h + 0.58, z], [x + s, 0, z - h / 2], 0.063, red)
        d.pole(x + s, 0.08, z, 0.073, h + 0.53, red)
      }
      for (let i = 1; i < 9; i++)
        bar(
          [x - 0.55, (i * h) / 9, z - (h - (i * h) / 9) * 0.5],
          [x + 0.55, (i * h) / 9, z - (h - (i * h) / 9) * 0.5],
          0.043,
          iron
        )
      if (r > 5) {
        const frame = (side, end) => [x + 3 + side * 1.6, end ? 0 : 2.71, z + end * 1.4]
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) bar(frame(s, t), frame(s, 0), 0.054, red)
          for (const dx of [-0.25, 0.25]) d.pole(x + 3 + s * 0.72 + dx, 0.62, z, 0.017, 2.1, iron)
          box(x + 3 + s * 0.72, z, 0.56, 0.32, 0.54, 0.62, navy)
        }
        bar(frame(-1, 0), frame(1, 0), 0.066, red)
      }
    }
    // Short red lamps and paired floodlights follow the playground path.
    for (const [x, z] of [
      [-15, -78],
      [-15, -38],
      [6, -51],
      [-23, -72],
      [22, -12],
      [29, 23],
      [-2, 14],
      [18, 68],
      [28, 90],
    ]) {
      d.pole(x, 0, z, 0.19, 0.48, 0xaaa495)
      d.pole(x, 0.48, z, 0.05, 3.1, red)
      band(x, z, 0.19, 3.51, 0.32, 3.76, ivory, 7)
      band(x, z, 0.38, 3.76, 0, 3.96, red, 7)
      box(x + 1.41, z, 0.64, 1.84, 0.37, 0.49, 0x984d37)
      box(x + 1.14, z, 0.11, 1.84, 0.49, 0.91, 0x984d37)
      for (const j of [-0.68, 0.68]) d.pole(x + 1.41, 0, z + j, 0.055, 0.37, iron)
    }
    for (const [x, z] of [
      [-26, -82],
      [31, -87],
      [19, -45],
      [-13, 31],
      [51, 77],
    ]) {
      d.pole(x, 0, z, 0.09, 8.65, 0x4b4e4a)
      bar([x - 0.7, 8.62, z], [x + 0.7, 8.62, z], 0.04, iron)
      for (const j of [-0.41, 0.41]) box(x + j, z, 0.62, 0.39, 8.61, 9.02, iron)
    }
    for (const [x, z, h] of [
      [-22, -112, 5],
      [-6, -73, 5.8],
      [20, -66, 6],
      [5, -22, 7],
      [18, 3, 9],
      [7, 19, 6],
      [31, 57, 4.5],
      [29, 64, 4],
      [60, 59, 9],
    ])
      tree(x, z, h)
  }
}
