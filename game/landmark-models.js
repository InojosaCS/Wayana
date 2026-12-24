// Local coordinates, measured from OSM outlines. The long axis of Cachamay runs north–south.
const tours3D = [
  {
    short: 'Alta Vista',
    name: 'Plaza Monumental CVG',
    x: -838,
    z: 234,
    scale: 1.38,
    yaw: -0.27,
    tilt: 60,
    site: 11,
  },
  {
    short: 'Cachamay',
    name: 'CTE Cachamay',
    x: 3714,
    z: -1843,
    scale: 1.65,
    yaw: -0.78,
    tilt: 45,
    site: 3,
  },
  {
    short: 'Loyola',
    name: 'Colegio Loyola Gumilla',
    x: 2034,
    z: -402,
    scale: 1.35,
    yaw: 0.37,
    tilt: 43,
    site: 14,
  },
  {
    short: 'Orinokia',
    name: 'Orinokia Mall',
    x: -1275,
    z: 347,
    scale: 1.26,
    yaw: -0.16,
    tilt: 54,
    site: 1,
  },
  {
    short: 'Costa América',
    name: 'C.C. Costa América',
    x: 786,
    z: -961,
    scale: 2.56,
    yaw: 1.32,
    tilt: 52,
    site: 15,
  },
  {
    short: 'UCAB',
    name: 'UCAB Guayana',
    x: 2045,
    z: -95,
    scale: 2.1,
    yaw: -0.88,
    tilt: 49,
    site: 16,
  },
  {
    short: 'El Ítalo',
    name: 'Centro Ítalo Venezolano',
    x: 2262,
    z: 1642,
    scale: 1.44,
    yaw: -0.37,
    tilt: 53,
    site: 17,
  },
  {
    short: 'Caroní',
    name: 'Salto La Llovizna',
    x: 4700,
    z: -2020,
    scale: 0.22,
    yaw: -0.32,
    tilt: 50,
    site: 12,
  },
]
// Public approaches chosen separately from the route planner's car drop-offs.
const approaches = {
  ...viewpoints,
  'Torre Caura': [146, 175, 175, 107],
  'Plaza Monumental CVG': [-797, 265, -794, 113],
  'Hotel Plaza Merú': [-797, 265, -794, 113],
  'CTE Cachamay': [3513, -1839, 3714, -1843],
  'Estadio Cachamay': [3513, -1839, 3714, -1843],
  'Colegio Loyola Gumilla': [1893, -448, 1971, -446],
  'U.E. Colegio Loyola Gumilla': [1893, -448, 1971, -446],
  'Orinokia Mall': [-1325, 469, -1351, 432],
  'C.C. Costa América': [820, -947, 794, -961],
  "Lagar's Restobar": [803, -950, 798, -966],
  'Civeta Café': [807, -957, 788, -947],
  'UCAB Guayana': [1989, -129, 2020, -91],
  'Piscinas del Ítalo': [2215, 1748, 2262, 1755],
  'Centro Ítalo Venezolano': [2250, 1618, 2262, 1573],
  'Plaza del Hierro': [-66, -39, 0, -105],
}
function visitOnFoot() {
  return moveSim(waypoint(), true)
}
function createLandmarkModels(T, parent, batch, solid, texture, board, shops) {
  function campus(x, z) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    parent.add(group)
    return group
  }
  function ground(root, x, z, width, depth, paint, y = 0.12) {
    const canvas = texture(512, 768, (c) => {
      c.scale(512 / width, 768 / depth)
      c.translate(width / 2, depth / 2)
      paint(c)
    })
    const plane = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.MeshBasicMaterial({ map: canvas })
    )
    plane.position.set(x, y, z)
    plane.rotation.x = -Math.PI / 2
    root.add(plane)
  }
  function pitch(c) {
    c.fillStyle = '#568939'
    c.fillRect(-42, -60, 84, 120)
    for (let i = -54; i < 54; i += 12) {
      c.fillStyle = '#70a747'
      c.fillRect(-34, i, 68, 6)
    }
    c.lineWidth = 0.38
    c.strokeStyle = '#fffef2'
    c.strokeRect(-34, -52.5, 68, 105)
    c.strokeRect(-34, 0, 68, 0.05)
    c.beginPath()
    c.arc(0, 0, 9.15, 0, TAU)
    c.stroke()
    for (const k of [-1, 1]) {
      c.strokeRect(-20.15, 52.5 * k, 40.3, -16.5 * k)
      c.strokeRect(-9.15, 52.5 * k, 18.3, -5.5 * k)
      c.strokeRect(-3.66, 52.5 * k, 7.32, 2 * k)
      c.beginPath()
      c.arc(0, 41.5 * k, 0.45, 0, TAU)
      c.fillStyle = 'white'
      c.fill()
    }
  }
  function stage(d, point, segments = 88) {
    return (a, b, color) => {
      for (let i = 0; i < segments; i++) {
        const u = (TAU * i) / segments,
          v = (TAU * (i + 1)) / segments
        d.quad(
          point(u, ...a),
          point(v, ...a),
          point(v, ...b),
          point(u, ...b),
          typeof color === 'function' ? color(i, u) : color
        )
      }
    }
  }
  const bowl = campus(3714, -1843)
  bowl.rotation.y = 0.026
  const d = batch(bowl, solid)
  // A stadium plan has two straights joined by semicircles.
  const point = (a, r, y) => [sin(a) * r, y, cos(a) * r + Math.tanh(cos(a) * 9) * 41]
  const band = stage(d, point, 112)
  band([0, 0.04], [89, 0.04], 0x6a9642)
  band([38, 0.08], [48, 0.08], 0xc8664d)
  band([48, 0.1], [59, 0.1], 0xb65c42)
  for (let i = 0; i < 9; i++) band([38 + i * 1.15, 0.11], [38.12 + i * 1.15, 0.11], 0xffe7c7)
  ground(bowl, 0, 0, 72, 114, pitch, 0.15)
  for (let i = 0; i < 24; i++) {
    const a = 56 + i * 1.76,
      h = 2 + i * 0.9
    band([a, h], [a + 1.8, h + 0.95], (j) =>
      j % 7 === 0
        ? 0xe3d7bf
        : [0x176c9b, 0x297fad, 0xffb72d, 0xf1cb39, 0x226391, 0x337eaa][Math.floor(i / 4)]
    )
  }
  band([97, 0], [101, 24], 0xc6c3b5)
  band([101, 10], [102, 18], 0x235674)
  band([102, 18], [102, 19], 0xeab242)
  for (let i = 0; i < 112; i++) {
    const a = (i * TAU) / 112,
      b = ((i + 1) * TAU) / 112
    const [x, , z] = point(a, 103, 0)
    d.pole(x, 0, z, 0.87, 27, 0xe4dcca)
    const top = (angle) => 28 + 3 * Math.abs(sin(angle))
    const edge = (angle) => (sin(angle) < -0.61 ? 68 : 79)
    d.quad(
      point(a, 109, 25),
      point(b, 109, 25),
      point(b, edge(b), top(b)),
      point(a, edge(a), top(a)),
      i % 2 ? 0xedeae2 : 0xfffcf4
    )
    d.quad(point(a, 109, 25), point(b, 109, 25), point(b, 109, 23.3), point(a, 109, 23.3), 0xf3f1e7)
    d.quad(
      point(a, 109, 25),
      point(a, edge(a), top(a)),
      point(a, edge(a), top(a) + 0.55),
      point(a, 109, 26.8),
      0xadbac0
    )
  }
  for (const x of [-72, 72])
    for (const z of [-127, 127]) {
      d.pole(x, 0, z, 0.75, 46, 0xcbd1d4)
      prism(d, x, z, 12, 2.5, 44, 49, 0x9caaad, 0xe3e3df)
      for (let i = 0; i < 7; i++)
        prism(d, x - 5 + i * 1.6, z - Math.sign(z) * 1.45, 1.28, 0.35, 44.6, 48.7, 0xfff8df)
    }
  for (const z of [-52.5, 52.5]) {
    for (const x of [-3.66, 3.66]) d.pole(x, 0.1, z, 0.12, 2.54, 0xfefdf7)
    prism(d, 0, z, 7.6, 0.2, 2.52, 2.74, 0xfefdf7)
  }
  // Recessed entry bays, glass gates and a covered concourse at the west stand.
  for (let j = -5; j <= 5; j++) {
    const z = j * 7
    prism(d, -102, z, 7, 6.8, 0.1, 7.7, 0x253944, 0xa4adad)
    prism(d, -105.6, z, 0.18, 5.2, 0.2, 5.5, 0x386075)
    for (let i = -2; i <= 2; i++) prism(d, -105.83, z + 1.2 * i, 0.1, 0.13, 0, 5.65, 0xb8c1c2)
    prism(d, -106, z, 0.3, 6, 5.6, 6.3, j % 2 ? 0xedc851 : 0x298297)
    prism(d, -110, z, 12, 7.05, 7.3, 7.8, 0x8b9798, 0xeae6da)
    d.pole(-114.6, 0, z + 3.3, 0.26, 7.5, 0xc9ceca)
    for (let k = -1; k <= 1; k++) d.pole(-118, 0, z + 1.8 * k, 0.18, 1.05, 0xf8d457)
  }
  prism(d, -120, 0, 36, 80, 0.024, 0.09, 0xbdb9b0)
  d.finish()
  board(bowl, 'CTE CACHAMAY', 0, 14, 145, 0, 42, 5.7, '#124568')

  const loyola = campus(1971, -446)
  const school = batch(loyola, solid)
  const chapel = stage(school, (a, r, y) => [r * sin(a), y, r * cos(a)], 64)
  chapel([20, 0], [20, 10.5], 0x9d9079)
  chapel([20.1, 6.8], [20.1, 9.4], 0x364951)
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48
    school.pole(sin(a) * 20.3, 0, cos(a) * 20.3, 0.45, 11.2, 0xd8c9a8)
  }
  chapel([22.6, 10.5], [22.6, 12], 0xdfcfb5)
  chapel([22.6, 12], [6, 14], 0xe6ddc9)
  chapel([6, 14], [6, 16.5], 0x837961)
  chapel([6.6, 16.5], [0, 16.5], 0xf4dfbe)
  school.pole(0, 16.5, 0, 0.16, 5, 0x494642)
  prism(school, 0, 0, 0.35, 3, 19.8, 20.1, 0x494642)
  // Vertical fins around the chapel glazing and shaded threshold.
  for (let j = 0; j < 96; j++) {
    const a = (j * TAU) / 96
    if (sin(a) < -0.91) continue
    prism(school, 21.5 * sin(a), 21.5 * cos(a), 0.19, 1.15, 0, 10.58, 0xe2ceaa, 0xf9ead1, -a)
  }
  for (const z of [-8, 8]) {
    for (let j = 0; j < 4; j++)
      prism(school, -25 - j * 0.52, z, 1.6, 3.2, 0, 1 - j * 0.2, 0xb7a488, 0xe4d7bd)
  }
  prism(school, 0, 0, 3, 0.3, 19.8, 20.1, 0x494642)
  // Shaded walks connect the auditorium, chapel, classrooms and sports pavilion.
  function walk(x, z, x2, z2) {
    const L = hyp(x2 - x, z2 - z),
      a = atan2(z2 - z, x2 - x)
    prism(school, (x + x2) / 2, (z + z2) / 2, L, 4, 3.5, 3.86, 0xb1a08a, 0xf5efe2, a)
    for (let i = 0; i < L; i += 6) school.pole(x + i * cos(a), 0, z + i * sin(a), 0.23, 3.6, 0xa59885)
  }
  walk(0, -20, 0, -38)
  walk(0, -38, 63, -38)
  walk(63, -38, 123, 22)
  walk(30, -38, 30, -125)
  walk(123, 22, 123, 101)
  walk(22, 0, 75, 0)
  for (let i = 0; i < 10; i++) {
    const z = 103 + i * 3.2
    for (const x of [99, 147]) school.pole(x, 0, z, 0.25, 8, 0x67685c)
    for (const k of [-1, 1])
      school.quad(
        [123, 11, z],
        [123 + k * 25, 8, z],
        [123 + k * 25, 8, z + 3.24],
        [123, 11, z + 3.24],
        i % 2 ? 0xa9bcbd : 0xbecdc9
      )
  }
  // Chapel portico and pedestrian gate on the Vía Colombia side.
  prism(school, -20, 0, 3.8, 11, 0, 5.8, 0x47382b)
  for (let k = -2; k <= 2; k++) prism(school, -22, 2 * k, 1.1, 1.83, 0.04, 4.5, 0x473020)
  prism(school, -23, 0, 9, 15, 5.5, 5.9, 0x987e63, 0xcebfaa)
  for (const z of [-6.7, 6.7]) school.pole(-26.8, 0, z, 0.23, 5.6, 0xb6ab90)
  prism(school, -46, 0, 50, 6, 0.02, 0.09, 0xb8a88e)
  for (let i = -5; i <= 5; i++) {
    if (!i) continue
    prism(school, -43, i * 4, 0.55, 3.95, 0, 0.6, 0xa88c72)
    school.pole(-43, 0, i * 4, 0.1, 2.6, 0x425553)
    for (let j = -4; j <= 4; j++) school.pole(-43, 0, i * 4 + j * 0.42, 0.03, 2.2, 0x203f39)
  }
  for (let z of [-4.5, 4.5]) school.pole(-43, 0, z, 0.15, 5.4, 0x214635)
  board(loyola, 'COLEGIO LOYOLA GUMILLA', -43.2, 4.72, 0, -Math.PI / 2, 13.2, 1.5, '#174333')
  school.finish()
  board(loyola, 'COLEGIO LOYOLA GUMILLA', -114, 3.3, -8, -Math.PI / 2, 17, 1.7, '#184335')

  const meru = campus(-798, 113)
  meru.rotation.y = 0.345
  const glass = batch(meru, solid)
  // The crown drops in stages around two curved wings. Continuous vertical
  // strips give the facade a changing reflection without individual rooms.
  prism(glass, 0, 0, 48, 49, 0, 10.6, 0x735343)
  for (const side of [-1, 1]) {
    for (let k = -21; k < 21; k += 3.5) {
      glass.quad(
        [k, 4, side * 24.6],
        [k + 2.8, 4, side * 24.6],
        [k + 2.8, 9, side * 24.6],
        [k, 9, side * 24.6],
        0x183347
      )
      glass.quad(
        [side * 24.1, 4, k],
        [side * 24.1, 4, k + 2.8],
        [side * 24.1, 9, k + 2.8],
        [side * 24.1, 9, k],
        0x17353e
      )
    }
    for (const y of [3.9, 9.5, 10.36]) prism(glass, 0, 0, 49, 50, y, y + 0.21, 0xc4b197)
    const at = (i, y, dr = 0) => {
      const a = (i * Math.PI) / 24
      return [side * (2 + sin(a) * (16 + dr)), y, cos(a) * (21 + dr)]
    }
    for (let i = 0; i < 24; i++) {
      const h = 39 + Math.floor(i / 4) * 4.4
      const strip = (l, r, b, t, f, col) =>
        glass.quad(at(l, b, f), at(r, b, f), at(r, t, f), at(l, t, f), col)
      strip(
        i,
        i + 1,
        10.6,
        h,
        0,
        [0x527a91, 0x648da9, 0x86a4b5, 0x426184, 0x446f96][(i * 7 + 5 + side) % 5]
      )
      strip(i, i + 0.042, 10.6, h, 0.035, 0x243b57)
      strip(i, i + 1, h - 0.42, h + 0.27, 0.09, 0xbdc9d0)
      const inner = (n, y) => [0, y, at(n, y)[2]]
      glass.quad(at(i, h), at(i + 1, h), inner(i + 1, h), inner(i, h), 0x78868d)
      if (i % 4 === 0 && i)
        glass.quad(at(i, h - 4.4), at(i, h), inner(i, h), inner(i, h - 4.4), 0xc4c7c7)
      for (let y = 13; y < h - 1; y += 3.29) {
        strip(i, i + 1, y, y + 0.07, 0.04, 0x25415b)
        if ((Math.round(y * 9) + i * 17) % 15 === 1) {
          strip(i + 0.17, i + 0.85, y + 0.35, y + 1.34, 0.15, 0x152536)
          strip(i + 0.17, i + 0.85, y + 1.34, y + 1.52, 0.25, 0xb4d3de)
        }
      }
    }
  }
  prism(glass, 0, 0, 4.01, 42.1, 10.6, 39, 0x193253)
  prism(glass, 0, -12, 5, 18, 39, 62, 0x1f3955)
  prism(glass, 0, -12, 20, 15, 62, 62.52, 0x9fa8af)
  prism(glass, 0, 27.8, 21, 8, 4.5, 5, 0x9da6a1, 0xc5c5c0)
  for (const x of [-9, 9]) glass.pole(x, 0, 30, 0.27, 4.5, 0xa9acb2)
  glass.finish()
  board(meru, 'Hotel Plaza Merú', 0, 6.23, 31.82, 0, 16, 2.45, '#184d42', '#e5f8c0')
  board(meru, 'Hotel Plaza Merú', 0, 61, -3.97, 0, 18, 3.2, '#164c4a', '#aff592')
  const cvg = campus(-844, 338)
  cvg.rotation.y = 0.345
  const bronze = batch(cvg, solid)
  const plinth = stage(bronze, (a, r, y) => [sin(a) * r, y, cos(a) * r], 36)
  plinth([19, 0.08], [11, 1.55], 0xbf8970)
  plinth([11, 1.55], [0, 1.55], 0xc7c0ab)
  for (const i of [-1, 0, 1])
    prism(
      bronze,
      3 * i,
      0,
      2.5,
      2,
      1.55,
      i ? 8 : 11,
      [0x857460, 0xb69656, 0x999b99][i + 1],
      0xf4d7a7,
      i * 0.43
    )
  for (let i = 0; i < 8; i++)
    prism(bronze, 0, 25 + i * 1.7, 32 + i, 1.8, 0.1, 0.3 + i * 0.12, 0xad9379, 0xe5cfb5)
  bronze.finish()
  // Each entrance uses local coordinates relative to its mapped frontage.
  // Batch construction detail once and share geometry with the atlas scene.
  const districts = []
  // Covered walkway connecting the two shopping centres over Carrera Guri.
  const link = campus(-480, 211)
  link.rotation.y = -avAngle
  districts.push(link)
  const span = batch(link, solid)
  // Carrera Guri looking north (Commons files 181106939 and 181106942).
  // The direction panel sits on the east verge before the walkway.
  span.pole(7.71, 0, 88, 0.112, 7.8, 0x4e5660)
  prism(span, 5.82, 88, 4.26, 0.13, 7.51, 7.66, 0x47555a)
  board(link, 'SAN FÉLIX    →', 4.95, 7.04, 88.21, 0, 5.5, 1.04, '#086954')
  board(link, '↑  AV. LAS AMÉRICAS', 4.95, 6.01, 88.21, 0, 5.5, 1.04, '#086954')
  for (const z of [23, 71, 119]) {
    span.pole(-7.8, 0, z, 0.103, 9, 0x89989c)
    for (const s of [-1, 1]) {
      const x = -7.8 + 2.9 * s
      span.quad([-7.8, 8.78, z], [x, 9.54, z], [x, 9.68, z], [-7.8, 8.94, z], 0x9ca5a2)
      prism(span, x, z, 1, 0.38, 9.47, 9.69, 0x505762)
    }
  }
  prism(span, 0, 0, 53, 6, 5.97, 6.57, 0xd1c2aa)
  span.quad([-26.5, 5.97, -3], [26.5, 5.97, -3], [26.5, 5.97, 3], [-26.5, 5.97, 3], 0x7d7166)
  for (const side of [-1, 1]) {
    const z = side * 2.85
    const beam = (x0, x1, y0, y1, w, c) =>
      span.quad([x0, y0, z], [x1, y1, z], [x1, y1 + w, z], [x0, y0 + w, z], c)
    beam(-26.5, 26.5, 6.57, 6.57, 0.87, 0xa65539)
    beam(-26.5, 26.5, 7.52, 7.52, 0.14, 0xe3d8c1)
    beam(-26.5, 26.5, 9.67, 9.67, 0.26, 0xf6d0a7)
    for (let x = -25; x <= 25; x += 5) {
      beam(x, x + 0.22, 6.57, 6.57, 3.1, 0x775643)
      if (x < 25) beam(x, x + 5, 7.62, 9.6, 0.12, 0x7a5b48)
    }
    span.quad(
      [-26.5, 9.84, side * 3.39],
      [26.5, 9.84, side * 3.39],
      [26.5, 10.67, 0],
      [-26.5, 10.67, 0],
      0xab4b30
    )
    prism(span, side * 16, 0, 1.2, 5.7, 0, 6, 0xc5b9a3)
  }
  span.finish()
  board(link, 'CIUDAD ALTA VISTA', 0, 6.87, 3.04, 0, 13, 1.45, '#8e412e', '#fff5d7')
  // Reuse the same photographed glass door bays used along the streets.
  function windows(root, count, width, height, z) {
    const parts = batch(root, shops)
    const panes = batch(root, solid)
    for (let i = 0; i < count; i++) {
      const l = (i - count / 2) * width,
        r = l + width
      const middle = Math.abs(i - (count - 1) / 2)
      const mullion = 0x819296
      for (let j = 0; j < 4; j++)
        prism(panes, l + (width * j) / 4, z + 0.04, 0.065, 0.08, 0.03, height, mullion)
      prism(panes, (l + r) / 2, z + 0.075, width, 0.06, height * 0.76, height * 0.76 + 0.07, mullion)
      if (middle > 0.5) {
        const tint = [0x2a4d52, 0x356070, 0x284455][i % 3]
        prism(panes, (l + r) / 2, z - 0.02, width, 0.04, 0, height, tint)
        for (let j = 0; j < 4; j++) {
          const x = l + (j * width) / 4
          panes.quad(
            [x, height * 0.42, 0.01 + z],
            [x + width / 4, height * 0.5, z + 0.01],
            [x + width / 4, height, z + 0.01],
            [x, height, z + 0.01],
            i % 2 ? 0x477487 : 0x496c75
          )
        }
        prism(panes, (l + r) / 2, z + 0.05, width, 0.025, 1.06, 1.14, 0xe4e0ce)
        continue
      }
      uvQuad(
        parts,
        [l, 0.1, z],
        [r, 0.1, z],
        [r, height, z],
        [l, height, z],
        i % 2 ? 0xcee0e2 : 0xffffff,
        i % 2 ? 0.996 : 0.504,
        0.755,
        i % 2 ? -0.492 : 0.492,
        0.24
      )
    }
    panes.finish()
    parts.finish()
  }
  const white = 0xf1e6cc,
    steel = 0x344548,
    cedar = 0xa25d36,
    glassBlue = 0x21637e
  function frontage(x, z, yaw) {
    const root = campus(x, z)
    districts.push(root)
    root.rotation.y = yaw
    const mesh = batch(root, solid)
    const slab = (x, z, w, d, base, h, col) => prism(mesh, x, z, w, d, base, base + h, col)
    function arcade(span, depth, height, colour = steel) {
      slab(0, depth / 2, span, depth, height, 0.22, colour)
      slab(0, depth, span, 0.21, height - 0.27, 0.4, colour)
      for (let j = -2; j <= 2; j++) {
        const x = (j * (span - 1)) / 4
        for (const v of [-0.18, 0.18]) mesh.pole(x + v, 0, depth - 0.44, 0.088, height, colour)
        slab(x, depth / 2, 0.18, depth, height - 0.22, 0.24, colour)
      }
    }
    function planter(x, z) {
      const pot = stage(mesh, (a, r, y) => [x + sin(a) * r, y, z + cos(a) * r], 14)
      pot([0.36, 0], [0.5, 0.64], 0xb6744e)
      pot([0.5, 0.64], [0, 0.64], 0x4f3b31)
      for (let i = 0; i < 28; i++) {
        const a = i * 2.4,
          r = 0.6 + (i % 7) * 0.05,
          h = 1.1 + (i % 3) * 0.28
        mesh.tri(
          [x, 0.62, z],
          [x + sin(a) * r, h, z + cos(a) * r],
          [x + sin(a + 0.35) * r * 0.6, 1.1, z + cos(a + 0.35) * r * 0.6],
          [0x405f25, 0x718832, 0x366c37][i % 3]
        )
      }
    }
    return { root, mesh, slab, arcade, planter }
  }
  function terrace(x, z, yaw, label, accent, bg) {
    const { root, mesh, slab, arcade, planter } = frontage(x, z, yaw)
    slab(0, 2, 35, 4, 0, 0.085, 0xba9b81)
    for (let i = -17; i <= 17; i++) slab(i, 2, 0.018, 4, 0.085, 0.01, 0x876851)
    arcade(34, 2.5, 3.34)
    for (let j = -17; j < 17; j++) slab(j + 0.5, 1.17, 0.62, 2.7, 3.56, 0.09, cedar)
    for (let j = -16; j <= 16; j++) slab(j, 0.64, 0.12, 0.13, 4.45, 4.6, cedar)
    slab(0, 0.71, 16, 0.25, 5.37, 2.81, steel)
    board(root, label, 0, 6.77, 0.86, 0, 15.86, 2.62, bg, '#fff2d6')
    for (const u of [-13, -8, 8, 13]) {
      const parasol = stage(mesh, (a, r, y) => [u + sin(a) * r, y, 3.8 + cos(a) * r], 16)
      mesh.pole(u, 0.08, 3.8, 0.04, 2.78, steel)
      parasol([0, 2.99], [1.67, 2.42], (k) => (k % 4 < 2 ? accent : white))
      parasol([1.67, 2.42], [1.67, 2.29], (k) => (k % 4 < 2 ? accent : white))
      parasol([0, 0.88], [0.61, 0.88], cedar)
      parasol([0.61, 0.88], [0.61, 0.8], steel)
      for (const side of [-1, 1]) {
        slab(u + side * 0.83, 3.8, 0.44, 0.47, 0.48, 0.08, cedar)
        slab(u + side * 1.05, 3.8, 0.06, 0.47, 0.54, 0.44, cedar)
        for (const i of [-0.17, 0.17])
          for (const j of [-0.2, 0.2])
            slab(u + side * 0.83 + i, 3.8 + j, 0.044, 0.044, 0.08, 0.4, steel)
      }
    }
    for (const u of [-16.75, -3.7, 3.7, 16.75]) planter(u, 2.87)
    mesh.finish()
  }
  terrace(799, -964.4, 0.072, 'Lagar’s   RESTOBAR', 0x942b24, '#4c211d')
  terrace(781.5, -950.8, Math.PI - 0.493, 'Civeta   CAFÉ', 0x157467, '#173a35')
  {
    const { root, slab, mesh, planter } = frontage(816, -964, 1.3)
    slab(0, 0, 2, 0.62, 0, 7.3, steel)
    for (const u of [-2.8, 2.8]) slab(u, 0, 0.22, 0.4, 0, 7.4, cedar)
    board(root, 'Costa América', 0, 6, 0.34, 0, 6.55, 1.7, '#174354', '#fff6d9')
    board(root, 'LAGAR’S   ·   CIVETA', 0, 4.68, 0.34, 0, 5.39, 0.72, '#ab5a31')
    planter(-2.8, 0.56)
    planter(2.8, 0.56)
    mesh.finish()
  }
  {
    const { root, mesh, slab, arcade, planter } = frontage(-1347.8, 433.85, 0.344)
    arcade(42, 8, 7.25, white)
    windows(root, 6, 6, 4.46, 1.03)
    for (let i = -19; i <= 19; i++) {
      slab(i, 4, 0.14, 8, 7.45, 0.3, 0x667374)
      if (i % 2 === 0) slab(i, 8, 0.11, 0.16, 5.75, 1.5, steel)
      slab(i, 1, 0.09, 0.12, 0.08, 5.63, steel)
    }
    for (let i = -2; i <= 2; i++) slab(i * 7.5, 0.82, 7.44, 0.23, 0.05, 5.62, glassBlue)
    slab(0, 8, 40, 0.25, 5.7, 0.15, steel)
    for (const x of [-11, -5, 5, 11]) slab(x, 7.8, 0.34, 0.54, 7.33, 2.48, steel)
    slab(0, 8, 26, 0.3, 8.1, 3.88, 0x155a47)
    board(root, 'Orinokia   MALL', 0, 10, 8.2, 0, 25.5, 3.6, '#155a47')
    for (const u of [-18, -11, 11, 18]) planter(u, 8.7)
    // Freestanding white pylons and curved coloured fins at the mall.
    for (const u of [-17, -11.4]) {
      slab(u, 17, 0.96, 1.26, 0, 19.1, white)
      slab(u, 17.7, 0.45, 0.14, 0, 18.44, 0xead9b9)
    }
    for (const [i, col] of [0x0a865d, 0xffb31d, 0xcd3925, 0x167db3].entries()) {
      function arc(t, y) {
        return [
          -18.3 + t * 8,
          10 + i * 1.63 + y + sin(t * 2.6 + i * 0.24) * 1.48,
          17.92 + sin(t * 3.14) * 1.4,
        ]
      }
      for (let j = 0; j < 16; j++) {
        const a = j / 16,
          b = (j + 1) / 16
        mesh.quad(arc(a, 0), arc(b, 0), arc(b, 1.22), arc(a, 1.22), col)
      }
    }
    mesh.finish()
  }
  {
    const { root, mesh, slab, arcade, planter } = frontage(2015, -100, -2.25)
    arcade(31, 6, 4.5, white)
    windows(root, 5, 5.76, 3.86, 1.08)
    slab(0, 6, 32, 0.63, 4.44, 2.91, 0x145d80)
    board(root, 'UCAB     GUAYANA', 0, 5.95, 6.36, 0, 22, 2.56, '#115579')
    for (let i = -2; i <= 2; i++) {
      slab(i * 5.8, 0.8, 5.7, 0.29, 0.12, 4.18, glassBlue)
      slab(i * 5.8, 1, 0.13, 0.13, 0.12, 4.18, white)
    }
    for (let i = -6; i <= 6; i++) slab(i * 2.5, 3, 0.24, 6, 4.68, 0.3, white)
    for (const u of [-14, -5.4, 5.4, 14]) planter(u, 7.7)
    for (const side of [-1, 1]) {
      slab(side * 22, 6, 12, 0.56, 0, 0.8, white)
      for (let i = 0; i < 26; i++) slab(side * (16 + i * 0.46), 6, 0.051, 0.051, 0.8, 1.12, steel)
    }
    mesh.finish()
  }
  {
    const { root, mesh, slab, arcade, planter } = frontage(2265, 1573.2, -0.264)
    arcade(32, 6.9, 4.4, white)
    windows(root, 4, 7.5, 3.94, 1.4)
    for (const [i, col] of [0x198959, white, 0xc13b36].entries()) {
      slab((i - 1) * 10.6, 7, 10.6, 0.22, 4.11, 0.61, col)
      mesh.pole(-19 + i * 2.6, 0, 9, 0.066, 9.7, steel)
      slab(-18 + i * 2.6, 9, 2, 0.07, 8, 1.45, col)
    }
    board(root, 'Centro Ítalo Venezolano', 0, 6, 0.91, 0, 26, 2.9, '#185043')
    for (const u of [-15, -6, 6, 15]) planter(u, 7.66)
    mesh.finish()
  }
  const rails = perimeterMaterial(T, texture)
  for (const site of Object.values(grounds)) {
    const fences = campus(0, 0)
    fences.userData.perimeter = true
    buildPerimeter(site, batch(fences, rails), batch(fences, solid))
    districts.push(fences)
  }
  addLandmarkDetails({ T, campus, solid, batch, stage, board, bowl, districts })
  return [bowl, loyola, meru, cvg, ...districts]
}

// Proportions from public exterior views, tied to the same OSM frame as
// the fields. Structural detailing is illustrative. See docs/grounds.md.
function addLandmarkDetails({ T, campus, solid, batch, stage, board, bowl, districts }) {
  function landmark(x, z, yaw = 0) {
    const group = campus(x, z)
    group.rotation.y = yaw
    districts.push(group)
    return [group, batch(group, solid)]
  }
  const chalk = 0xf4f1e6,
    metal = 0x586571
  const west = batch(bowl, solid)
  // West grandstand, yellow stair drums and scalloped canopy.
  for (const end of [-1, 1]) {
    const drum = (a, r, y) => [-91 + r * cos(a), y, end * 74 + r * sin(a)]
    const wrap = stage(west, drum, 36)
    for (let i = 0; i < 5; i++) {
      wrap([18, i * 6], [18, i * 6 + 5.32], 0xf3ac29)
      wrap([17.78, i * 6 + 5.3], [17.78, (i + 1) * 6], 0x534333)
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36,
        b = ((i + 1) * TAU) / 36
      const top = (t) => 33 - 3.3 * cos(t)
      west.quad(drum(a, 18, 30), drum(b, 18, 30), drum(b, 18, top(b)), drum(a, 18, top(a)), 0xffbf38)
      west.tri(drum(a, 18, top(a)), drum(b, 18, top(b)), [-91, 33, end * 74], 0xb4bec1)
    }
  }
  for (let bay = -4; bay <= 4; bay++) {
    const z = bay * 10
    prism(west, -106, z, 4, 9.95, 8, 24, 0x354956)
    for (let level = 0; level < 3; level++) {
      const h = 8 + level * 5
      prism(west, -109, z, 4, 10, h, h + 0.54, 0x969d9b, chalk)
      for (let j = -4; j <= 4; j += 2) prism(west, -110, z + j, 0.1, 0.1, h + 0.54, h + 1.7, metal)
      prism(west, -110, z, 0.12, 10, h + 1.7, h + 1.8, chalk)
    }
    west.pole(-111, 0, z - 5, 0.31, 25.8, chalk)
    for (let i = 0; i < 10; i++) {
      const roof = (x, t) => [x, 25.8 + 2.9 * sin((Math.PI * t) / 10), z - 5 + t]
      west.quad(roof(-113, i), roof(-78, i), roof(-78, i + 1), roof(-113, i + 1), chalk)
      west.quad(
        roof(-113, i),
        roof(-113, i + 1),
        [-113, 25, z - 4 + i],
        [-113, 25, z - 5 + i],
        0xdfdfda
      )
    }
  }
  prism(west, -111.28, 0, 4, 12, 0, 29, 0x2d5668)
  for (const z of [-6, 6]) prism(west, -113, z, 1.3, 1.6, 0, 29.5, chalk)
  for (let j = 0; j <= 6; j++) prism(west, -113.36, 0, 0.24, 12, 4 * j, 4 * j + 0.22, metal)
  for (let j = 0; j < 10; j++)
    prism(west, -123 - j * 0.64, 0, 0.65, 78, 0, 1.56 - j * 0.15, 0x9d9284, 0xe1d6be)
  west.finish()
  board(bowl, 'C T E    C A C H A M A Y', -114, 21, 0, -Math.PI / 2, 41, 3.75, '#1b4254')
  // El Ítalo. The long pool runs obliquely to north. Terraces, a steel
  // stair tower and two helical flumes sit beside the competition lanes.
  const [, pool] = landmark(2232.2, 1743.2, 0.235)
  for (let i = 0; i < 8; i++)
    prism(pool, 14 + i * 0.81, 0, 0.83, 47, 0, 0.37 * (i + 1), 0xa25339, 0xd69262)
  for (const x of [-10.8, 10.8]) for (const z of [-25.4, 25.4]) pool.pole(x, 0, z, 0.105, 4.5, metal)
  for (let k = -4; k <= 4; k++) {
    prism(pool, k * 2.12, -25.46, 0.55, 0.57, 0, 0.54, 0x2f6883, chalk)
    prism(pool, k * 2.12, 25.46, 0.55, 0.57, 0, 0.54, 0x2f6883, chalk)
  }
  const [, slide] = landmark(2237.56, 1765.57, 0.235)
  for (const x of [23, 27]) for (const z of [-12, -8]) slide.pole(x, 0, z, 0.155, 14, 0x32667b)
  for (let j = 0; j < 5; j++) {
    prism(slide, 25, -10, 4.4, 4.4, 2.6 * j, 2.6 * j + 0.2, metal)
    for (let step = 0; step < 13; step++)
      prism(
        slide,
        24 + 2 * (j % 2),
        -10 + (step - 6) * 0.29 * (j % 2 ? -1 : 1),
        1.82,
        0.3,
        2.6 * j + 0.2 * step,
        2.6 * j + 0.2 * step + 0.18,
        0x879392
      )
  }
  prism(slide, 25, -10, 4.8, 4.8, 14, 14.28, 0xb55238)
  for (const [h, r] of [
    [13, 6],
    [10.6, 4.86],
  ]) {
    const lip = (i, side, y) => [
      25 + (r + side) * sin(i * 0.15),
      h - ((h - 1.05) * i) / 104 + y,
      -2 - (r + side) * cos(i * 0.15),
    ]
    for (let i = 0; i < 104; i++) {
      slide.quad(
        lip(i, -0.65, 0),
        lip(i, 0.65, 0),
        lip(i + 1, 0.65, 0),
        lip(i + 1, -0.65, 0),
        0x398ec0
      )
      for (const s of [-0.65, 0.65])
        slide.quad(lip(i, s, 0), lip(i + 1, s, 0), lip(i + 1, s, 0.67), lip(i, s, 0.67), 0x8accda)
      if (i % 18 === 0) {
        const [x, y, z] = lip(i, 0, 0)
        slide.pole(x, 0, z, 0.105, y, metal)
      }
    }
  }
  prism(slide, 22, 4, 10, 4.85, 0.05, 0.21, chalk)
  prism(slide, 22, 4, 9.5, 4.35, 0.21, 0.26, 0x229cbe)
  slide.finish()
  pool.finish()
  // Red brick and blue glazing on the diagonal UCAB library elevation.
  const [library, wall] = landmark(2011, -96, 0.66)
  prism(wall, 0, 0, 28.4, 1.1, 0, 20.6, 0x953f2b)
  for (const side of [-1, 1]) {
    prism(wall, side * 14, -0.58, 1.08, 2.7, 0, 21.6, 0xd1c7ac)
    prism(wall, side * 9, -0.95, 5.7, 1.25, 0.3, 20.7, 0x517f9d)
    for (let i = -2; i <= 2; i++)
      prism(wall, side * 9 + i * 1.39, -1.6, 0.055, 0.075, 0.3, 20.7, metal)
    for (let i = 0; i < 13; i++)
      prism(wall, side * 9, -1.6, 5.7, 0.085, 0.3 + i * 1.67, 0.36 + i * 1.67, metal)
  }
  prism(wall, 0, 0, 29, 2.8, 20.6, 21.65, 0xcfc6b4)
  wall.finish()
  board(library, 'BIBLIOTECA    •    UCAB', 0, 14, -0.65, Math.PI, 10, 1.75, '#823f31')
  // Service frontage along Avenida Las Américas.
  const [retail, walk] = landmark(826, -978, 1.17)
  for (let i = 0; i < 6; i++) {
    prism(walk, 0, -1, 19, 9, 0.23 * i, 0.23 * i + 0.18, 0xc5a88d)
    prism(walk, 0, 3.7 + i * 0.32, 19, 0.34, 0, 1.29 - 0.21 * i, 0x987e6e, 0xcdb49c)
  }
  for (const u of [-8, -4, 4, 8]) {
    walk.pole(u, 1.2, 3.5, 0.09, 2.98, metal)
    prism(walk, u, 3.5, 2.7, 1.27, 4.14, 4.35, 0x773e31)
    for (let j = -3; j <= 3; j++) prism(walk, u + j * 0.37, 3.5, 0.12, 1.37, 4.32, 4.44, 0xb98458)
  }
  walk.finish()
  board(retail, 'COSTA AMÉRICA', 0, 3.2, 3.8, 0, 8, 1.5, '#163b43')
  // Parking lot light crowns and taxi rank outside Orinokia.
  const [mall, lot] = landmark(-1350, 437, 0.34)
  for (const u of [-52, -2, 55, 104]) {
    lot.pole(u, 0, 27, 0.14, 16, metal)
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      prism(lot, u + cos(a), 27 + sin(a), 1, 0.55, 15.42, 15.72, metal, chalk, a)
    }
  }
  for (const u of [6, 17]) lot.pole(u, 0, 11, 0.13, 3.35, metal)
  prism(lot, 11.5, 11, 12.3, 2.45, 3.3, 3.56, 0x9da09c, chalk)
  prism(lot, 11.5, 11, 10, 0.58, 0.39, 0.52, 0xaa9977)
  board(mall, 'TAXI    •    ORINOKIA', 11.5, 3.3, 12.3, 0, 6.45, 0.93, '#ffc530', '#183044')
  lot.finish()
}
