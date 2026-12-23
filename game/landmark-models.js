// Local coordinates, measured from OSM outlines. The long axis of Cachamay runs north–south.
const tours3D = [
  {
    short: 'Alta Vista',
    name: 'Plaza Monumental CVG',
    x: -838,
    z: 234,
    scale: 1.08,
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
    z: 1582,
    scale: 1.72,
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
  'Centro Ítalo Venezolano': [2250, 1618, 2262, 1573],
  'Plaza del Hierro': [-66, -39, 0, -105],
}
function visitOnFoot() {
  const [name] = waypoint()
  if (!Object.hasOwn(approaches, name)) return
  const [x, z, u, v] = approaches[name]
  if (blocked(x, z, 0.4)) return notice('No road nearby')
  const parked = arrivalRoad(x, z)
  if (parked) Object.assign(car, { x: parked.x, z: parked.z, a: parked.a })
  Object.assign(player, { x, z, a: atan2(u - x, z - v) })
  driving = false
  viewYaw = 0
  viewPitch = name.includes('Merú') || name.includes('CVG') ? 0.093 : 0.059
  eyeLevel = true
  clearPoint()
  showMap(false)
  notice(name)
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
  board(bowl, 'CTE CACHAMAY', -106, 14, 0, -Math.PI / 2, 29, 4.6, '#124568')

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
  ground(loyola, -46, 178, 89, 146, (c) => {
    c.fillStyle = '#bb7049'
    c.fillRect(-45, -73, 90, 146)
    pitch(c)
  })
  ground(loyola, 97, 206, 70, 102, (c) => {
    c.scale(0.94, 0.91)
    pitch(c)
  })
  for (let i = 0; i < 42; i++) {
    const x = -71 + i * 5
    school.pole(x, 0, -149, 0.09, 2.8, 0x536956)
    for (const y of [0.4, 2.5]) prism(school, x + 2.5, -149, 5, 0.07, y, y + 0.07, 0x4e7057)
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
  board(loyola, 'COLEGIO LOYOLA GUMILLA', 19, 3.35, -150, Math.PI, 17, 1.65, '#184335')
  board(loyola, 'COLEGIO LOYOLA GUMILLA', -114, 3.3, -8, -Math.PI / 2, 17, 1.7, '#184335')

  const meru = campus(-798, 113)
  meru.rotation.y = 0.345
  const glass = batch(meru, solid)
  const ring = stage(glass, (a, r, y) => [sin(a) * r, y, cos(a) * r * 1.14], 64)
  for (let k = 0; k < 3; k++) {
    ring([23, k * 4], [23, k * 4 + 3.4], 0x315669)
    ring([24, k * 4 + 3.4], [24, k * 4 + 4], 0xe6e1d1)
  }
  ring([24, 12], [16, 12], 0xbcb5a9)
  for (let i = 0; i < 15; i++) {
    ring(
      [16, 12 + i * 3.28],
      [16, 15.1 + i * 3.28],
      (j, a) => [0x235367, 0x286279, 0x46849c, 0x356984][(j * 9 + (i % 2)) % 4]
    )
    ring([16.04, 15.1 + i * 3.28], [16.04, 15.31 + i * 3.28], 0x143a50)
  }
  for (let i = 0; i < 48; i++)
    glass.pole(sin((i * TAU) / 48) * 16, 12, cos((i * TAU) / 48) * 18.24, 0.1, 49, 0x7499a8)
  ring([16.4, 61], [16.4, 62], 0xdcdacf)
  ring([16.4, 62], [0, 62], 0x859598)
  prism(glass, 0, 0, 10, 10, 62, 66, 0x757f81)
  for (let i = 0; i < 64; i++)
    glass.pole(sin((i * TAU) / 64) * 23.25, 0, cos((i * TAU) / 64) * 26.46, 0.13, 12, 0xc4ccc7)
  prism(glass, 0, 27.8, 21, 8, 4.5, 5, 0x9da6a1, 0xc5c5c0)
  for (const x of [-9, 9]) glass.pole(x, 0, 30, 0.27, 4.5, 0xa9acb2)
  glass.finish()
  board(meru, 'Hotel Plaza Merú', 0, 62, 17, 0, 21, 3.5, '#164c4a', '#aff592')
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
  // Reuse the same photographed glass door bays used along the streets.
  function windows(root, count, width, height, z) {
    const parts = batch(root, shops)
    for (let i = 0; i < count; i++) {
      const l = (i - count / 2) * width,
        r = l + width
      uvQuad(
        parts,
        [l, 0.1, z],
        [r, 0.1, z],
        [r, height, z],
        [l, height, z],
        0xffffff,
        0.504,
        0.755,
        0.492,
        0.24
      )
    }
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
    slab(49, 29, 21, 40, 0.03, 0.1, white)
    slab(49, 29, 18, 37, 0.13, 0.02, 0x149bb2)
    for (let u = -6; u <= 6; u += 3) slab(49 + u, 29, 0.14, 35, 0.15, 0.04, 0x165b77)
    mesh.finish()
  }
  return [bowl, loyola, meru, cvg, ...districts]
}
