// The OSM polygons still drive collisions and picking. Select them by interior
// points so a new extract can change block ordering without moving the model.
const italoWings = new Set()
for (const [x, z] of [
  [2273, 1546],
  [2214, 1591],
  [2255, 1722],
  [2298, 1555],
  [2239, 1557],
  [2213, 1653],
  [2196, 1641],
]) {
  const wing = cell(x, z)[1].find((b) => inside(x, z, b[2]))
  if (wing) italoWings.add(wing)
}

function italoPaving(x, z) {
  return x > 2143 && x < 2323 && z > 1480 && z < 1796
}

// Use the same local frame for the booths, island and drive-through.
const italoGate = { x: 2241.05, z: 1503.23, yaw: -2.641 }
function italoBarrier(x, z, r) {
  const dx = x - italoGate.x,
    dz = z - italoGate.z
  if (Math.abs(dx) > 16 || Math.abs(dz) > 14) return false
  const c = cos(italoGate.yaw),
    s = sin(italoGate.yaw)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  return (
    (Math.abs(Math.abs(u) - 11.24) < 1.48 + r && v > -2.93 - r && v < 4.02 + r) ||
    (Math.abs(u) < 0.635 + r && Math.abs(v - 1.08) < 2.23 + r) ||
    (Math.abs(u + 8.29) < 0.48 + r && Math.abs(v - 1.9) < 0.6 + r)
  )
}

function buildItalo({ site }) {
  const cream = 0xf7ebcd,
    steel = 0x425455,
    terracotta = 0xb65436,
    chalk = 0xf6f4e9
  // Gran Salón faces the inner red plaza. Its longitudinal axis differs
  // from both pool decks and the road entrance.
  {
    const { d, box, flat, face, windows, bar, label, tree, scrub, surface } = site(
      29,
      2265,
      1573.2,
      -0.264,
      84
    )
    const copper = 0xa17750
    flat(3, 15, 74, 32, 0.087, 0xaf4029)
    for (let x = -33; x <= 40; x += 4) flat(x, 15, 0.023, 32, 0.091, 0x813a30)
    for (let z = 1; z < 31; z += 4) flat(3, z, 74, 0.023, 0.091, 0x813a30)
    flat(0, 1.5, 42, 5, 0.098, 0x793226)
    // The cantilever shelters the lobby and casts a deep band of shade
    // across the inner edge of the red plaza.
    surface.floor('concrete', 3, 19.8, 74, 22, 0.105, 11, 4, 0xb83e2d)
    surface.floor('concrete', 0, 4.3, 48, 8.6, 0.107, 8, 2, 0x72291f)
    surface.floor('concrete', -15, 19.8, 3.2, 22, 0.125, 1, 4, 0x9d3b30)
    for (const sign of [-1, 1]) {
      const x = sign * 10
      box(x, 7.79, 6.3, 1.18, 0.1, 0.46, 0x845d44, 0xb09778)
      for (let i = -2; i <= 2; i++) scrub(x + 1.1 * i, 7.74, 1 + 0.16 * cos(i))
    }
    // Fine expansion joints in the red paving. The narrow strip of shadow
    // under the front rail leaves the broad central walk free of planting.
    for (let j = -8; j <= 9; j++) flat(j * 4, 19.8, 0.021, 22, 0.116, 0x902b21)
    for (let j = 0; j < 6; j++) flat(3, 10 + 4 * j, 74, 0.024, 0.118, 0x902b21)
    flat(1, 11.42, 42, 0.48, 0.127, 0x711e18)
    for (const side of [-1, 1]) {
      const anchor = side * 12.6
      box(anchor, 9.6, 13.9, 1.43, 0.12, 0.47, 0x774530, 0xc9886c)
      for (let i = -5; i <= 5; i++) {
        const h = 1.18 + sin(i * 4 + side) * 0.23
        scrub(anchor + i * 1.28, 9.61, h, i % 2 ? 0x79944b : 0x698653)
      }
      for (let j = 0; j < 2; j++)
        bar(
          [side * 5.43, 0.48 + j * 0.27, 11.28],
          [side * 19.5, 0.48 + j * 0.27, 11.28],
          0.035,
          steel
        )
    }
    // Recessed lobby, side terraces and three strips of dark glass.
    box(0.6, -30, 38.7, 54, 0, 8.4, 0x72513b)
    box(-29, -9, 20.8, 16, 0, 4.2, 0xb9906d, cream)
    windows(-29, -0.97, 19, 0.7, 3.5, 0x473a2f, 14, 1)
    box(27.7, -30, 15, 40, 0, 1.09, 0xb3957a, 0xd2b498)
    for (let j = 0; j <= 5; j++) d.pole(20.3 + j * 2.9, 1.08, -10.2, 0.045, 0.87, steel)
    bar([20.3, 1.92, -10.2], [34.8, 1.92, -10.2], 0.06, steel)
    flat(29.2, -1, 18.5, 17, 0.12, 0xb9a287)
    for (const side of [-1, 1]) {
      const x = 0.6 + 19.4 * side
      for (const y of [0.6, 3.48, 6.2]) {
        d.quad([x, y, 0], [x, y, -56], [x, y + 1.9, -56], [x, y + 1.9, 0], 0x2b3540)
        box(x, -28, 0.24, 56, y + 1.9, y + 2.66, cream)
      }
      for (let z = -54; z <= 0; z += 2.25) {
        const f = x + side * 0.046
        d.quad([f, 0.5, z], [f, 0.5, z + 0.085], [f, 8.11, z + 0.085], [f, 8.11, z], 0x948063)
      }
    }
    box(-11, 0.5, 15.5, 6.8, 2.7, 7.35, 0xc79d72)
    surface.wall('concrete', -11, 3.94, 15.5, 2.7, 7.35, 5, 2, 0xd8b38d)
    for (const x of [-15, -14.3, -11, -7, -6.3]) face(x, 3.99, 0.11, 2.72, 7.33, 0x856948)
    // Deep overhang and street-facing corner of the Gran Salón.
    // The long smoked-glass bands wrap around towards the access road.
    for (let i = 0; i < 3; i++) {
      const y = 0.61 + i * 2.8
      d.quad(
        [-18.8, y, -57.04],
        [19.92, y, -57.04],
        [19.92, y + 1.93, -57.04],
        [-18.8, y + 1.93, -57.04],
        0x25333b
      )
      box(0.55, -57.08, 38.93, 0.23, y + 1.94, y + 2.57, 0xd7c29e)
    }
    for (let x = -18.7; x < 20; x += 2.38) box(x, -57.07, 0.059, 0.12, 0.55, 8.13, 0x988365)
    for (let i = 0; i < 5; i++) {
      const z = -8.2 - i * 9.1
      box(-20.32, z, 2.58, 7.31, 0, 0.44, 0x87664b, 0x9b8057)
      tree(-20.65, z, 6.7 + sin(i * 3.4) * 1.9, true)
      for (let j = -2; j <= 2; j++) scrub(-20.73, z + j * 1.28, 1.28 + 0.32 * cos(j + i))
    }
    // Deep reveals, tinted sidelights and the paired entrance portals.
    face(0.4, 1.08, 4.96, 0.21, 4.08, 0x402d21)
    for (const x of [5.1, 8.1, 11.1]) {
      face(x, -2.83, 2.92, 2.12, 4.12, 0x2e2829)
      for (const dx of [-1.36, 0, 1.36]) face(x + dx, -2.77, 0.066, 2.12, 4.12, 0x987b57)
      for (const dx of [-0.13, 0.13]) face(x + dx, -2.74, 0.038, 2.68, 3.22, 0xe4d8bd)
    }
    for (const x of [-16, -12, -8]) d.pole(x, 7.33, 1.13, 0.79, 1.14, 0x956b46)
    for (const x of [-15, -7, 15, 18]) d.pole(x, 0, 1.2, 0.62, 8.45, copper)
    box(-1.3, -0.3, 3.4, 5.5, 0, 8.4, 0xe0c8a0)
    box(17.9, -0.95, 4.1, 4.2, 0, 8.4, copper)
    windows(8, -2.96, 15, 0, 8, 0x2b211d, 9, 2)
    for (let i = 0; i < 12; i++) box(8, 3 - i * 0.49, 13, 0.5, 0, 0.2 + i * 0.18, 0xb2977b, 0xe8d2b6)
    box(13.8, 0.55, 0.42, 5.8, 0.2, 2.2, cream)
    bar([13.8, 1, 3.36], [13.8, 3.3, -2.3], 0.07, steel)
    // Balcony and deep, panelled soffit under the cantilever.
    box(7, 1.9, 16, 5.7, 4.12, 5.36, 0xe5c4a6)
    d.quad([-1, 4.12, 4.75], [15, 4.12, 4.75], [15, 5.36, 5], [-1, 5.36, 5], cream)
    for (let x = -0.94; x < 15; x += 0.51) {
      d.quad(
        [x, 4.12, 4.76],
        [x + 0.028, 4.12, 4.76],
        [x + 0.028, 5.36, 5.01],
        [x, 5.36, 5.01],
        0xba9771
      )
    }
    flat(7, 1.9, 16, 5.7, 4.12, 0x402d24)
    face(7, 5.01, 16, 5.36, 6.15, 0x352c24)
    for (const h of [5.4, 5.62, 6.13]) face(7, 5.04, 16, h, h + 0.061, cream)
    for (let j = -1; j <= 15; j += 2) face(j, 5.05, 0.072, 5.36, 6.17, cream)
    box(6, 1.4, 6.2, 2.7, 6.22, 8.41, 0xc59d72)
    for (const x of [1.1, 12.4]) {
      face(x, 2.84, 4.09, 6.14, 8.29, 0x261b18)
      for (const off of [-1.2, 0.12, 1.34]) face(x + off, 2.92, 0.062, 6.14, 8.29, 0x714c32)
    }
    // Pendant lights beneath the deep upper soffit.
    for (let x = -18; x < 19; x += 5) {
      flat(x, 4.05, 0.39, 0.39, 8.31, 0xe4cea7)
      flat(x, 4.05, 0.26, 0.26, 8.29, 0xf1edcf)
    }
    for (let j = 0; j < 12; j++) flat(1 + j, 3, 0.1, 0.1, 4.09, 0xfff4ac)
    label('Gran Salón', 6, 7.15, 2.8, 4.31, 0.62, null, '#563b27')
    // A splayed cornice with closely spaced concrete sunbreaks on all sides.
    flat(0, -27, 47, 65, 8.35, 0x613a23)
    box(0, -27, 48, 66, 10.56, 13.65, 0x392d23, 0xc0ab91)
    for (const sign of [-1, 1]) {
      for (const axial of [true, false]) {
        const span = axial ? 24 : 33,
          depth = axial ? 33 : 24
        const p = (x, y, r = 0) =>
          axial ? [x, y, sign * (depth + r) - 27] : [sign * (depth + r), y, x - 27]
        d.quad(
          p(-span + 0.5, 8.35, -0.5),
          p(span - 0.5, 8.35, -0.5),
          p(span, 10.56),
          p(-span, 10.56),
          cream
        )
        for (let j = -span + 0.15; j < span; j += 0.85) {
          d.quad(
            p(j, 8.35, -0.491),
            p(j + 0.038, 8.35, -0.491),
            p(j + 0.038, 10.56, 0.01),
            p(j, 10.56, 0.01),
            0xc5a788
          )
          d.quad(
            p(j, 10.56, 0.01),
            p(j, 10.56, 0.54),
            p(j, 13.65, 0.54),
            p(j, 13.65, 0.01),
            axial ? 0x806548 : 0x503a2a
          )
          d.quad(
            p(j, 10.56, 0.54),
            p(j + 0.135, 10.56, 0.54),
            p(j + 0.135, 13.65, 0.54),
            p(j, 13.65, 0.54),
            axial ? 0xa48d70 : 0x6a543f
          )
        }
      }
    }
    box(0, -27, 49.1, 67.1, 13.64, 13.86, 0x80664e, 0xdbc9a8)
    for (const side of [-1, 1]) {
      for (const z of [-59.6, 5.94]) {
        const x = side * 24.21
        box(x, z, 0.65, 0.55, 10.49, 13.71, 0x907459)
        for (let j = 0; j < 3; j++)
          box(x + 0.46 * side, z, 0.38, 0.36, 10.83 + j * 1.16, 11.09 + j * 1.16, 0x373330)
      }
    }
    for (let j = -1; j <= 1; j++) box(j * 10, -34, 7, 16, 13.86, 14.55, 0xa69783, 0xe1d3be)
    for (let j = -18; j <= 19; j += 3) {
      if (j === 3 || j === 6) continue
      d.pole(j, 0, 11.3, 0.058, 1.02, steel)
      box(j + 1.5, 11.3, 3, 0.17, 0.94, 1.11, 0x704635)
      face(j + 1.5, 11.3, 3, 0.12, 0.22, steel)
    }
    // Italian, Venezuelan and club flags at the west end of the plaza.
    for (let i = 0; i < 3; i++) {
      const x = -17 + 3 * i,
        z = 17.1 - 1.9 * i
      d.pole(x, 0, z, 0.055, 8.6, 0xb3b3a0)
      const flag = (u, v) => [
        x - 1.12 * u - 0.42 * v,
        8.34 - 4.62 * v - 0.54 * u * u,
        z + 1.14 * u + 0.21 * sin(8 * u + i) * v,
      ]
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 3; k++) {
          const a = j / 6,
            b = (j + 1) / 6,
            c = k / 3,
            dn = (k + 1) / 3
          const col =
            i === 0
              ? [0x148355, chalk, 0xbe3732][j >> 1]
              : i === 1
                ? [0xe9b731, 0x20408a, 0xc92629][k]
                : chalk
          d.quad(flag(a, c), flag(b, c), flag(b, dn), flag(a, dn), col)
        }
    }
    // Small shield beneath the gallery. The colours identify the club
    // without reproducing an official crest.
    for (const [i, c] of [0x0e683d, cream, 0xab322a].entries()) {
      const x = -1.76 + i * 0.62
      face(x, 2.48, 0.62, 1.64, 2.96, c)
      d.tri([x - 0.31, 1.64, 2.48], [x + 0.31, 1.64, 2.48], [-1.14, 1.1, 2.48], c)
    }
    for (const x of [-13, 8, 16]) {
      d.pole(x, 0, 10.5, 0.075, 3.3, steel)
      bar([x - 0.5, 3.3, 10.5], [x + 0.5, 3.3, 10.5], 0.052, steel)
      for (const s of [-0.51, 0.51]) {
        d.pole(x + s, 3.25, 10.5, 0.223, 0.34, 0xf7efda)
        d.pole(x + s, 3.2, 10.5, 0.134, 0.057, steel)
      }
    }
    for (const x of [-23, -9, 15, 17]) tree(x, 4.1, x === 17 ? 7.3 : 5.5, true)
    for (let i = -6; i <= 6; i++) scrub(-18 + i * 2.1, 9.4, 1.45 + 0.36 * cos(i))
    for (let i = -5; i <= 5; i++) tree(-32, 8 + i * 3, 5.5 + sin(i) * 2)
    // Shaded food terrace at the far side of the red plaza.
    for (const [x, z, h] of [
      [16.3, 5.87, 8.4],
      [19.5, 4.9, 6.3],
      [21.6, 6.24, 8.15],
    ]) {
      tree(x, z, h, true)
      scrub(x, z, 1.31)
    }
    box(32.3, -1, 20.7, 6.7, 0.07, 3.27, 0x603b2b, 0xb4623e)
    windows(32.3, 2.38, 19.89, 0.69, 2.93, 0x25333c, 12, 1)
    box(32.45, 3.57, 21.18, 3.59, 3.04, 3.39, 0x523f35, 0xbf6843)
    for (let i = -3; i <= 3; i++) {
      const x = 32.5 + i * 3.28
      d.pole(x, 0.1, 5.06, 0.074, 3, 0x564434)
      flat(x, 4.9, 0.2, 0.2, 3.014, 0xfaf1c0)
    }
    for (let i = 0; i < 4; i++) {
      const x = 25.3 + i * 4.69
      box(x, 4.41, 1.65, 0.81, 0.87, 0.96, 0x5c3b28, 0xe4c088)
      for (const side of [-1, 1]) {
        d.pole(x + side * 0.58, 0.12, 4.41, 0.04, 0.76, steel)
        box(x + side * 0.48, 5.37, 0.48, 0.49, 0.49, 0.54, 0x904a32)
        box(x + side * 0.48, 5.59, 0.48, 0.064, 0.46, 1.04, 0x674431)
      }
    }
    box(-45, 30, 24, 14, 0, 3.7, 0xc18e62, terracotta)
    for (const side of [-1, 1]) {
      windows(-45, 30 + side * 7.03, 22, 0.6, 3.42, 0x263336, 14, 1)
      box(-45, 30 + side * 7.08, 24.4, 2.94, 3.52, 3.81, 0x654c39, terracotta)
      for (let i = -6; i < 6; i++) {
        const x = -44 + i * 2
        box(
          x,
          30 + side * 7.68,
          1.99,
          1.78,
          3.29,
          3.44,
          i % 2 ? 0xf5dec0 : side === 1 ? 0x256647 : 0xa33626
        )
        if (i % 2 === 0) d.pole(x - 1, 0.08, 30 + side * 8.36, 0.07, 3.23, steel)
      }
    }
  }

  // Offset the gate toward the lane as it bends inside the property.
  // Set the canopy just inside the parcel. The driveway cuts obliquely
  // under the west bay, with a clear approach from Calle de Los Clubes.
  {
    const { d, box, face, windows, label, tree, flat, surface, scrub, bar } = site(
      29,
      italoGate.x,
      italoGate.z,
      italoGate.yaw,
      63
    )
    const bronze = 0x554b41,
      stone = 0xd6bd95,
      green = 0x087345,
      red = 0xb92b2f,
      light = 0xe8decc
    const stripe = [green, chalk, red]
    // An offset apron follows the mapped lane back into the club.
    const edge = (s, h) => [s * 9.07, h, 5.45]
    const end = (s, h) => [s * 3.35 + 8.9, h, -9.6]
    d.quad(edge(-1, 0.028), edge(1, 0.028), end(1, 0.028), end(-1, 0.028), 0x4b4b4b)
    for (const s of [-1, 1]) {
      const a = edge(s, 0.06),
        b = end(s, 0.06)
      bar(a, b, 0.095, 0xe5c883)
      for (let i = 0; i < 4; i++) {
        const x = s * (s === 1 ? 11.5 + i : 7.98 - 0.74 * i)
        scrub(x + s * 1.16, -1 - i * 2, 1.08 + sin(i) * 0.16)
      }
    }
    for (let i = 0; i < 6; i++) flat(-0.1, 4 - i * 2.36, 0.095, 1.15, 0.054, 0xe0cda2)
    // Paired guard booths with recessed wraparound glass, deep sills,
    // plaster bands and a projecting cap.
    box(0, 0, 26, 6.56, 4.58, 5.81, stone, light)
    surface.wall('concrete', 0, 3.3, 26, 4.58, 5.81, 9, 1, 0xfffbe8)
    box(0, 0, 26.25, 6.86, 5.8, 5.97, 0x806e58, 0xefe2c7)
    box(0, 0, 26.11, 6.68, 4.45, 4.6, bronze)
    flat(0, 0, 25.88, 6.55, 4.44, 0x665244)
    for (let x = -12; x <= 12; x += 2) flat(x, 0, 0.052, 6.38, 4.43, 0x322f28)
    for (let i = 0; i < 3; i++) face((i - 1) * 8.66, 3.34, 8.67, 4.61, 4.76, stripe[i])
    label('CENTRO ÍTALO VENEZOLANO DE GUAYANA', 0, 5.27, 3.365, 21.5, 1.04, null, '#292b28')
    // Pennant in relief at each end. The short tricolour also reads
    // at the shallow angle of the turn off the avenue.
    for (const side of [-1, 1]) {
      const x = 11.24 * side
      const u = side * 11.4
      face(u, 3.38, 1.09, 5.06, 5.78, bronze)
      d.tri([u - 0.545, 5.06, 3.38], [u + 0.545, 5.06, 3.38], [u, 4.79, 3.38], bronze)
      for (let i = -1; i <= 1; i++) {
        const a = u + i * 0.295
        face(a, 3.41, 0.296, 5.11, 5.71, stripe[i + 1])
        d.tri([a - 0.148, 5.11, 3.41], [a + 0.148, 5.11, 3.41], [u, 4.88, 3.41], stripe[i + 1])
      }
      box(x, 0, 2.9, 5.86, 0, 1.04, stone)
      surface.wall('brick', x, 2.948, 2.9, 0.04, 1.035, 2, 1, 0xecdcc2)
      box(x, 0, 3.14, 6.08, 1.04, 1.18, bronze, cream)
      box(x, 0, 2.52, 5.64, 1.18, 2.78, 0x244558)
      windows(x, 2.84, 2.5, 1.19, 2.75, 0x274e5a, 3, 1)
      box(x, 0, 3.2, 6.46, 2.76, 2.93, bronze, cream)
      box(x, 0, 2.9, 5.9, 2.94, 4.46, cream)
      for (let i = 0; i < 4; i++) {
        box(x + (i - 1.5) * 0.84, 2.875, 0.06, 0.12, 1.18, 2.77, 0xdad6be)
        box(x - 1.29 * side, 2.78 - i * 1.84, 0.08, 0.07, 1.18, 2.77, 0xb1b9af)
      }
      box(x - 1.5 * side, -1.79, 0.11, 1.35, 0.04, 2.78, 0x384948)
      for (const y of [1.7, 2.35]) box(x, 0.0, 2.62, 5.69, y, y + 0.045, 0x99b2b0)
      for (let i = 0; i < 8; i++) face(x + (i - 3.5) * 0.36, 2.965, 0.029, 2.95, 4.43, 0xb5926f)
      // Club-coloured pennants and planted ends frame the vehicle opening.
      const post = side * 9.31
      d.pole(post, 0, 2.92, 0.059, 4.42, 0xb5b4a3)
      for (let i = 0; i < 3; i++) {
        const u = post - 0.23 * side * (i + 0.5)
        face(u, 2.96, 0.235, 2.21, 4.1, stripe[side === -1 ? i : 2 - i])
        d.tri(
          [u - 0.118, 2.21, 2.96],
          [u + 0.118, 2.21, 2.96],
          [post - side * 0.35, 1.89, 2.98],
          stripe[side === -1 ? i : 2 - i]
        )
      }
      // Lights and small cameras below the canopy.
      for (const z of [-2.22, 2.22])
        for (const u of [2.8, 6.7]) {
          flat(side * u, z, 0.81, 0.35, 4.395, steel)
          flat(side * u, z, 0.65, 0.23, 4.383, 0xfff6c3)
        }
      const camera = side * 7.92
      d.pole(camera, 4.08, 2.33, 0.038, 0.34, steel)
      box(camera, 2.46, 0.22, 0.55, 3.97, 4.17, 0xede8dc)
      face(camera, 2.755, 0.174, 3.99, 4.14, 0x15252c)
      // Water-table and low hedge return to the existing fence line.
      box(x, 3.61, 3.28, 0.81, 0.01, 0.36, 0x91654a, 0xc69e79)
      for (let i = -2; i <= 2; i++) scrub(x + i * 0.65, 3.68, 0.7 + 0.14 * cos(i))
      for (let i = 0; i < 6; i++) {
        const u = side * (14.3 + i * 3.04)
        tree(u, i % 2 ? -0.85 : 2.6, 8.27 + sin(i * 4) * 2.32, true)
        scrub(u, 4, 1.52 + cos(i * 5) * 0.22)
        scrub(u + side * 1.4, 3.9, 1.8 + 0.2 * sin(i))
      }
    }
    // Central card reader, raised arms and a pedestrian turnstile.
    box(0, 1.08, 1.27, 4.45, 0.03, 0.21, 0xd7a034, 0xb9b9af)
    for (const side of [-1, 1]) {
      const x = side * 0.46
      box(x, 0.12, 0.32, 0.4, 0.21, 1.16, 0xc35724, steel)
      for (let i = 0; i < 9; i++) {
        const x0 = x + i * side * 0.038
        bar(
          [x0, 1.08 + i * 0.34, 0.12],
          [x0 + side * 0.038, 1.42 + i * 0.34, 0.12],
          0.054,
          i % 2 ? red : chalk
        )
      }
      box(x, 2.3, 0.17, 0.14, 0.2, 1.33, steel)
      box(x, 2.36, 0.25, 0.16, 1.14, 1.46, 0x242e35)
      face(x, 2.46, 0.17, 1.29, 1.38, 0x87eb9d)
    }
    box(-8.42, 1.9, 0.43, 1.05, 0, 1.11, 0x848b89, light)
    for (let i = 0; i < 3; i++) {
      const a = 2.094 * i
      bar([-8.2, 0.82, 1.9], [-7.61, 0.82 + 0.54 * sin(a), 1.9 + 0.54 * cos(a)], 0.033, 0xc4c9c7)
    }
    // Keep the path into the motor court clear through the planting beds.
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = side * (side === 1 ? 14.8 + i * 2.82 : 10.12 + i * 2.1)
        tree(x, -6.82 - i * 1.47, 7.5 + cos(i) * 1.51, i !== 3)
        scrub(x, -5.82 - i * 1.47, 1.53 + 0.2 * cos(i))
      }
  }
  function parasol({ d, flat, bar, box }, x, z, striped = false) {
    d.pole(x, 0.08, z, 0.038, 2.63, steel)
    const segments = striped ? 24 : 12
    const color = striped ? [0x1d2a3f, chalk] : [0xe9af3c, 0xd69b2e]
    for (let k = 0; k < 8; k++) {
      const shade = (a) => [
        x + 0.5 + 1.55 * cos((a * TAU) / 8),
        0.104,
        z - 0.34 + 1.32 * sin((a * TAU) / 8),
      ]
      d.tri(shade(k), shade(k + 1), [x + 0.5, 0.104, z - 0.34], 0xab8965)
    }
    function rim(i) {
      return [x + 1.59 * cos((i * TAU) / segments), 2.05, z + 1.59 * sin((i * TAU) / segments)]
    }
    for (let j = 0; j < segments; j++) {
      const a = rim(j),
        b = rim(j + 1)
      if (striped) {
        const lower = (p) => [p[0], 1.86, p[2]]
        const bend = (p) => [x + 0.81 * (p[0] - x), 2.32, z + 0.81 * (p[2] - z)]
        d.tri(bend(a), bend(b), [x, 2.74, z], color[j % 2])
        d.quad(a, b, bend(b), bend(a), color[j % 2])
        d.quad(a, b, lower(b), lower(a), color[j % 2])
      } else d.tri(a, b, [x, 2.66, z], color[j % 2])
    }

    for (let i = 0; i < 10; i++) {
      const p = (k) => [x + 0.58 * cos((k * TAU) / 10), 0.79, z + 0.58 * sin((k * TAU) / 10)]
      d.tri([x, 0.79, z], p(i), p(i + 1), striped ? 0x7c6655 : cream)
    }
    if (striped) d.pole(x, 0.11, z, 0.23, 0.62, cream)
    for (const i of [-1, 1]) {
      const c = x + i * 1.15
      flat(c, z, 0.55, 0.61, 0.5, 0x34496c)
      for (const side of [-0.3, 0.3]) {
        bar([c - i * 0.23, 0.1, z + side], [c + i * 0.34, 1.04, z + side], 0.036, chalk)
        bar([c + i * 0.19, 0.1, z + side], [c - i * 0.24, 0.54, z + side], 0.036, chalk)
      }
      d.quad(
        [c + i * 0.22, 0.5, z - 0.3],
        [c + i * 0.22, 0.5, z + 0.3],
        [c + i * 0.34, 1, z + 0.3],
        [c + i * 0.34, 1, z - 0.3],
        striped ? 0x302426 : 0x3b4a68
      )
    }
  }

  // Olympic pool, 50.5 × 21.9 m. The deck uses the bearing of OSM 138190923.
  // Looking south from the shallow end puts El Mirador on the left.
  {
    const deck = site(29, 2232.2, 1743.2, 0.244, 64)
    const { d, box, flat, flow, bar, tree, surface } = deck
    const blue = 0x347495
    flat(1, 0, 45, 76, 0.08, 0xd9be99)
    for (let x = -20; x <= 20; x += 5) flat(x, 0, 0.1, 76, 0.092, 0xb58361)
    for (let z = -36; z <= 36; z += 6) flat(1, z, 45, 0.11, 0.093, 0xb58361)
    flat(0, 0, 22.64, 51.2, 0.11, chalk)
    flow.quad(
      [-10.95, 0.13, -25.24],
      [10.95, 0.13, -25.24],
      [10.95, 0.13, 25.24],
      [-10.95, 0.13, 25.24],
      0x49bce7,
      3,
      8
    )
    for (let j = -4; j <= 4; j++) {
      const x = j * 2.4
      flat(x, 0, 0.15, 47, 0.152, 0x3282a1)
      for (const s of [-1, 1]) {
        flat(x, 23.46 * s, 1.4, 0.18, 0.153, 0x3282a1)
        box(x, s * 25.67, 0.55, 0.7, 0.1, 0.69, blue, chalk)
      }
    }
    for (let j = -4; j < 4; j++) {
      const x = j * 2.4 + 1.2
      for (let i = -12; i <= 12; i++) {
        const z = i * 2
        const shade = Math.abs(i) > 9 ? 0xc53e35 : i % 2 ? 0xf3eacf : 0x1979ae
        bar([x, 0.213, z - 0.98], [x, 0.213, z + 0.98], 0.044, shade)
      }
    }
    // Eight stepped rows and three radial aisles along the west touchline.
    for (let i = 0; i < 8; i++) {
      const x = -14.3 - i * 0.88,
        h = 0.47 + i * 0.36
      box(x, 1, 0.89, 47, 0, h, 0x803927, 0xcc8050)
      flat(x + 0.36, 1, 0.13, 47, h + 0.01, 0xe7cfa8)
      for (const z of [-15, -1, 13]) {
        const f = x + 0.457
        flat(x, z, 0.89, 1.55, h + 0.018, 0xc5b8a7)
        d.quad(
          [f, h, z - 0.78],
          [f, h, z + 0.78],
          [f, h - 0.36, z + 0.78],
          [f, h - 0.36, z - 0.78],
          0x978f82
        )
      }
      const t = x + 0.45
      d.quad([t, h, 24.5], [t, h, -22.5], [t, h - 0.063, -22.5], [t, h - 0.063, 24.5], 0xf2d5a7)
    }
    // Steel handrail at the upper deck and stair access.
    surface(
      'fence',
      [
        [-21.1, 3, -22.5],
        [-21.1, 3, 24.5],
        [-21.1, 4.16, 24.5],
        [-21.1, 4.16, -22.5],
      ],
      19,
      1
    )
    for (const y of [3.1, 4.19]) bar([-21.1, y, -22.5], [-21.1, y, 24.5], 0.05, steel)
    for (let z = -22; z < 25; z += 3.5) d.pole(-21.1, 3, z, 0.039, 1.24, steel)
    for (const z of [-15, -1, 13]) bar([-14, 0.87, z - 0.61], [-20.94, 3.67, z - 0.61], 0.044, steel)
    // Removable metal platform at the west edge of the lanes.
    box(-8.6, 8.8, 5.55, 1.47, 0.136, 0.31, steel, 0xb2aba0)
    for (const z of [8.12, 9.48]) {
      for (const x of [-11.2, -8.5, -5.9]) d.pole(x, 0.28, z, 0.025, 0.98, steel)
      bar([-11.2, 1.24, z], [-5.9, 1.24, z], 0.029, steel)
      bar([-11.2, 0.68, z], [-5.9, 0.68, z], 0.026, steel)
    }
    for (const z of [-21, -2, 22]) {
      d.pole(-21, 0.15, z, 0.073, 5.54, 0x4a5742)
      d.pole(-21, 5.65, z, 0.21, 0.38, chalk)
    }
    // Retaining wall and open gallery on the opposite terrace.
    box(23.65, -8.5, 12.7, 29, 0.04, 3.27, 0xedd997, 0xe8caa4)
    box(28, -18, 15, 20, 0, 3.25, 0xe0c783)
    box(25, -9, 9, 23, 3.26, 6.5, 0x62432b)
    for (let i = -20; i <= -2; i += 3) {
      d.quad(
        [20.45, 3.6, i],
        [20.45, 3.6, i + 2.82],
        [20.45, 6.44, i + 2.82],
        [20.45, 6.44, i],
        0x213440
      )
      d.quad(
        [17.25, 0.61, i],
        [17.25, 0.61, i + 1.62],
        [17.25, 2.27, i + 1.62],
        [17.25, 2.27, i],
        0xa47542
      )
    }
    for (let i = -22; i < 6; i += 3.4) {
      d.pole(17.5, 3.26, i, 0.043, 1.06, blue)
      d.pole(19.5, 3.27, i, 0.19, 3.54, 0x9f7b40)
    }
    for (const h of [3.58, 3.91, 4.29]) bar([17.48, h, -23], [17.48, h, 6], 0.043, blue)
    const left = [24, 9, -18],
      right = [24, 9, -2]
    for (const s of [-1, 1]) {
      const x = 24 + s * 6.5,
        z = -10 + s * 14
      d.quad([x, 6.58, -24], [x, 6.58, 4], right, left, terracotta)
      d.tri([17.5, 6.58, z], [30.5, 6.58, z], s === 1 ? right : left, 0xcd6e3a)
    }
    box(0, -37.4, 41, 0.68, 0, 0.41, 0x446022, 0x78954b)
    for (const x of [-2.6, 2.6]) box(x, -37.48, 0.29, 0.57, 0.41, 2.28, 0x738e95, 0xd0d1c1)
    bar([-2.6, 2.1, -37.45], [2.6, 2.1, -37.45], 0.11, 0xa7b0b3)
    for (const x of [-12, -5.6, 5.6, 12]) parasol(deck, x, -31.8)
    for (const z of [-21, -15, -3, 4, 11, 18]) parasol(deck, 14.8, z)
    for (const z of [-22, 21]) parasol(deck, -12.5, z)
    for (const x of [-7.4, 7.4]) {
      d.pole(x, 0.1, -34, 0.058, 4.3, 0x285b42)
      d.pole(x, 4.32, -34, 0.172, 0.21, chalk)
    }
    for (const z of [-4, 14]) {
      d.pole(12.32, 0.11, z, 0.074, 3.85, 0x293c32)
      box(12.32, z, 0.36, 0.36, 3.96, 4.18, cream)
    }
    for (const x of [-25, 29]) {
      for (const z of [-29, 32]) {
        d.pole(x, 0, z, 0.099, 14, steel)
        box(x, z, 1.8, 0.3, 13.4, 14.4, steel)
        for (const u of [-0.6, 0, 0.6]) box(x + u, z, 0.5, 0.42, 13.58, 14.18, chalk)
      }
    }
    // Blue steel stair cage and double spiral beside the bleachers.
    // Leave the flume clear of the 20.9 m outer bleacher wall.
    const tower = -29
    for (const x of [tower - 2.25, tower + 2.25])
      for (const z of [5, 9.5]) d.pole(x, 0, z, 0.114, 13.8, blue)
    box(tower, 7.25, 5.2, 5.1, 13.7, 13.89, 0x7c3f32, terracotta)
    for (let i = 0; i < 5; i++) {
      const h = i * 2.57
      box(tower, 7.25, 4.7, 4.7, h, h + 0.16, blue)
      const z1 = i % 2 ? 9.46 : 5,
        z2 = 14.46 - z1
      for (const x of [tower + 2.25, tower - 2.25]) bar([x, h, z1], [x, h + 2.57, z2], 0.065, blue)
      d.quad(
        [tower - 1.25, h, z1],
        [tower + 1.25, h, z1],
        [tower + 1.25, h + 2.57, z2],
        [tower - 1.25, h + 2.57, z2],
        0x94a6ad
      )
      bar([tower + 2.22, h + 1.14, z1], [tower + 2.22, h + 1.14, z2], 0.043, blue)
      bar([tower - 2.25, h, 5], [tower + 2.25, h + 2.57, 5], 0.066, blue)
      for (let j = 1; j < 6; j++) {
        const z = 5 + j * 0.75
        bar([tower + 2.25, h, z], [tower + 2.25, h + 1.13, z], 0.031, blue)
      }
      bar([tower - 2.25, h + 1.12, 5], [tower + 2.25, h + 1.12, 5], 0.05, steel)
      for (let j = 0; j < 10; j++) {
        const z = z1 + ((z2 - z1) * j) / 10
        flat(tower, z, 2.32, 0.45, h + 0.25 + j * 0.257, 0xd4cbc1)
      }
    }
    box(tower, 7.25, 4.75, 4.75, 12.69, 12.85, steel)
    surface(
      'fence',
      [
        [tower + 2.33, 0, 5],
        [tower + 2.33, 0, 9.5],
        [tower + 2.33, 13.68, 9.5],
        [tower + 2.33, 13.68, 5],
      ],
      2,
      5
    )
    surface.wall('fence', tower, 4.91, 4.62, 0.18, 13.68, 2, 5)
    for (let j = 0; j < 5; j++) {
      const y = j * 2.57
      bar([tower + 2.35, y, 4.96], [tower + 2.35, y + 2.56, 9.54], 0.075, 0x487488)
      bar([tower + 2.35, y + 2.56, 4.96], [tower + 2.35, y, 9.54], 0.075, 0x487488)
    }
    for (const [height, r] of [
      [12.75, 6.9],
      [10.3, 5.25],
    ]) {
      box(tower, 10.2, 1.32, 1.85, height - 0.13, height, 0x72abc2)
      const lip = (i, offset = 0, y = 0) => [
        tower + (r + offset) * sin(i * 0.175),
        height - ((height - 0.88) * i) / 84 + y,
        16.22 - (r + offset) * cos(i * 0.175),
      ]
      for (let i = 0; i < 84; i++) {
        d.quad(lip(i, -0.66), lip(i, 0.66), lip(i + 1, 0.66), lip(i + 1, -0.66), 0x539fbc)
        for (const s of [-0.66, 0.66])
          d.quad(lip(i, s), lip(i + 1, s), lip(i + 1, s, 0.71), lip(i, s, 0.71), 0x97cce2)
        if (i % 14 === 3) {
          const [x, y, z] = lip(i)
          d.pole(x, 0, z, 0.115, y, blue)
        }
      }
    }
    flat(tower + 3.6, 20, 7, 7, 0.15, chalk)
    flat(tower + 3.6, 20, 6.5, 6.5, 0.17, 0x39b3d6)
    for (let i = -4; i <= 4; i++) {
      tree(i * 6, 40, 10 + sin(i * 3.8) * 3)
      tree(-37, i * 7, 8 + cos(i) * 3, i % 3 === 0)
    }
  }

  // Family terrace. Preserve the two irregular basins on the ground map.
  // The rectangular basin, fountain jets and promenade are in the foreground.
  {
    const deck = site(29, 2240.25, 1636, 0.471, 102)
    const { d, flow, bar, tree, flat, box, windows, scrub, surface } = deck
    flat(-5, 0, 49, 24, 0.08, 0xd2b58b)
    flat(0, 0, 26.8, 12.8, 0.09, chalk)
    flow.quad(
      [-13.2, 0.11, -5.7],
      [-12.4, 0.11, 5.8],
      [13.1, 0.11, 6],
      [11.9, 0.11, -6.2],
      0x48c7d7,
      3,
      2
    )
    for (const x of [-10, -5, 0, 5, 10]) parasol(deck, x, 8.9, true)
    box(1, -5.5, 20, 1.65, 0.02, 0.89, 0x25618a, 0x36adc2)
    surface.wall('basin', 1, -4.62, 20, 0.12, 0.94, 9, 1, 0x83b6f1)
    box(1, -4.65, 20, 0.16, 0.9, 0.99, 0xcae2dc)
    for (let j = -8; j <= 10; j += 2) {
      const x = j - 0.53
      bar([x, 1.39, -6.21], [x, 1.99, -6.21], 0.035, chalk)
      bar([x, 1.97, -6.21], [x + 1.04, 1.97, -6.21], 0.038, chalk)
      bar([x + 1.04, 1.97, -6.21], [x + 1.04, 1.39, -6.21], 0.035, chalk)
    }
    // Parallel canopy over the loungers between the two pools.
    box(-1, -10.8, 24, 3, 2.97, 3.13, 0xbbb395)
    for (let j = -13; j <= 11; j += 4) {
      d.pole(j, 0.08, -11.21, 0.081, 2.91, 0xede2cb)
      scrub(j, -9.14, 0.94)
    }
    box(1, -6.26, 20, 0.18, 0.89, 1.55, 0xa6ab79)
    for (let j = -8; j <= 10; j += 2) {
      d.pole(j, 1.47, -6.25, 0.029, 0.63, chalk)
      const h = 1.76 + 0.22 * cos(j)
      flow.quad(
        [j - 0.12, 0.88, -5.24],
        [j + 0.12, 0.88, -5.24],
        [j + 0.04, h, -5.24],
        [j - 0.04, h, -5.24],
        0xf0ffff
      )
    }
    bar([-8, 2.08, -6.25], [10, 2.08, -6.25], 0.039, chalk)
    box(-9.6, -5, 2.9, 2.3, 0, 2.02, 0x2a7394, 0x84c9cd)
    surface.wall('basin', -9.6, -3.81, 2.92, 0.19, 2.01, 2, 1)
    for (const x of [-14, -12.8, -10.9, -9.5]) {
      tree(x, -8.67, 5.71 + sin(x), true)
      scrub(x, -7.21, 2.08)
    }
    for (const [x, z, h] of [
      [-9.6, -3.5, 2],
      [-11.9, -2.7, 1.1],
    ]) {
      box(x, z, 1, 4, h, h + 0.1, 0x9ac0aa, chalk)
      for (const s of [-0.5, 0.5]) {
        for (const k of [-1.6, 0.14]) d.pole(x + s, h, z + k, 0.024, 1, chalk)
        bar([x + s, h + 1, z - 1.6], [x + s, h + 1, z + 0.14], 0.029, chalk)
      }
    }
    for (const x of [-18, 18]) {
      box(x, 0, 4, 26, 3.19, 3.4, cream)
      for (let i = -12; i <= 12; i += 4.8) d.pole(x, 0, i, 0.11, 3.24, chalk)
      for (let i = -12; i <= 12; i += 8) tree(x - Math.sign(x) * 2.66, i, 6 + sin(i) * 2, true)
    }
    for (let i = -3; i <= 3; i++) tree(22, 4 * i, 8 + sin(i) * 1.6, i % 2 === 0)
    for (let i = -1; i <= 3; i++) tree(6 * i, -15, 7 + cos(i) * 2, true)
    // Pavilions along the western edge of the deck.
    for (const [x, z, w, l] of [
      [-32, 3, 25, 17],
      [-40.5, -16, 23, 10],
    ]) {
      box(x, z, w, l, 0, 5.9, 0x926347)
      const f = x + w / 2 + 0.02
      for (const h of [0.4, 3.1])
        d.quad(
          [f, h, z - l / 2],
          [f, h, z + l / 2],
          [f, h + 1.99, z + l / 2],
          [f, h + 1.99, z - l / 2],
          0x263b47
        )
      windows(x, z + l / 2 + 0.02, w - 0.4, 2.9, 5.6, 0x223237, 14, 1)
      box(x, z, w + 1.6, l + 1.6, 2.4, 2.78, cream)
      const point = (i, j) => [x + i * (w / 2 + 1), 6, z + j * (l / 2 + 1)]
      for (const s of [-1, 1]) {
        d.quad(point(-1, s), point(1, s), [x + 5, 9, z], [x - 5, 9, z], terracotta)
        d.tri(point(s, 1), point(s, -1), [x + s * 5, 9, z], 0xcd7643)
      }
      box(x, z, w + 2, l + 2, 5.8, 6, 0x543123)
      for (let k = -6; k <= 6; k += 3) d.pole(x + w / 2 + 0.36, 2.78, z + k, 0.093, 3.21, 0x473425)
    }
    // The amphitheatre steps arc around the west side of the open stage.
    box(-60, -40, 8, 14, 0, 0.46, 0x8e887b, 0xe9ddc7)
    for (let i = 0; i < 7; i++) {
      const p = (a, r, y) => [-60 - (10 + i + r) * cos(a), y, -40 + (10 + i + r) * sin(a)]
      const h = 0.39 * (i + 1)
      for (let j = -5; j < 5; j++) {
        const a = j * 0.21,
          b = a + 0.21
        d.quad(p(a, 0, h), p(b, 0, h), p(b, 1, h), p(a, 1, h), 0xa1a197)
        d.quad(p(a, 0, h - 0.39), p(b, 0, h - 0.39), p(b, 0, h), p(a, 0, h), 0x666f6d)
      }
    }
    for (let j = 0; j < 9; j++) tree(-79, -49 + j * 3, 9 + sin(j) * 2)
    for (const x of [-26, -19, -12, -5]) parasol(deck, x, -16, true)
  }
}
