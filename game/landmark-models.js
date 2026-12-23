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
  'Plaza Monumental CVG': [-810, 317, -798, 113],
  'Hotel Plaza Merú': [-810, 317, -798, 113],
  'CTE Cachamay': [3513, -1839, 3714, -1843],
  'Estadio Cachamay': [3513, -1839, 3714, -1843],
  'Colegio Loyola Gumilla': [1893, -448, 1971, -446],
  'U.E. Colegio Loyola Gumilla': [1893, -448, 1971, -446],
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
  clearPoint()
  showMap(false)
  notice(name)
}
function createLandmarkModels(T, parent, batch, solid, texture, board) {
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
  return [bowl, loyola, meru, cvg]
}
