// A temporary street fair. Share the same geometry between city and street cameras.
function districtModel(T, zone, level = 0) {
  const group = new T.Group()
  const buckets = new Map()
  const cube = new T.BoxGeometry(),
    crown = new T.IcosahedronGeometry(1, 1),
    column = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  const tmp = new T.Object3D()
  function part(shape, color, x, y, z, w, h, d, tilt = 0, roll = 0) {
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    tmp.rotation.set(tilt, 0, roll)
    tmp.updateMatrix()
    if (!buckets.has(shape)) buckets.set(shape, [])
    buckets.get(shape).push([tmp.matrix.clone(), color])
  }
  const box = (...args) => part(cube, ...args)
  const pole = (x, z, h) => part(column, 0x25384a, x, h / 2, z, 0.35, h, 0.35)
  const cream = 0xffefc4,
    blue = 0x106190,
    dark = 0x19293a,
    yellow = 0xffb929
  const shades = [0xea4842, 0x189c9d, 0xf59428]
  function tree(x, z) {
    pole(x, z, 3.7)
    part(crown, 0x247452, x, 4, z, 2.55, 2.8, 2.55)
    part(crown, 0x82bc4b, x - 0.5, 5.3, z - 0.5, 2.2, 2.4, 2.2)
  }
  function strings(x, z, length, vertical) {
    for (let k = 0; k <= length; k++) {
      const a = x + (vertical ? 0 : k),
        b = z + (vertical ? k : 0)
      const y = 6.4 - 0.95 * Math.sin((Math.PI * k) / length)
      box(dark, a, y, b, vertical ? 0.09 : 1.08, 0.11, vertical ? 1.08 : 0.09)
      if (k % 2 === 1)
        part(crown, [yellow, cream, 0xff544b, 0x66deff][k % 8 >> 1], a, y - 0.22, b, 0.36, 0.4, 0.36)
    }
  }
  function kiosk(x, z, n) {
    const color = shades[n % 3]
    box(0x94422c, x, 1.35, z, 10, 2.7, 6)
    box(cream, x, 2.63, z + 0.2, 10.5, 0.25, 6.6)
    for (let a of [-4.7, 4.7]) for (let b of [-2.65, 2.65]) pole(x + a, z + b, 5.1)
    for (let k = -5; k <= 5; k++) {
      const stripe = k % 2 ? color : cream
      for (const side of [-1, 1])
        box(stripe, x + k, 5.6, z + side * 2, 1.015, 0.36, 4.56, side * 0.41)
      box(stripe, x + k, 4.45, z + 4, 1, 0.7, 0.24)
    }
    for (let j = -3; j <= 3; j++) part(column, yellow, x + j, 2.92, z + 2.9, 0.78, 0.18, 0.78)
    for (let side of [-1, 1]) {
      const u = x + side * 4
      part(column, 0x996842, u, 1.18, z + 6, 2.4, 0.32, 2.4)
      pole(u, z + 6, 1.16)
      for (let k of [-1, 1]) box(color, u + k * 1.6, 0.6, z + 6, 0.87, 1.2, 0.87)
    }
  }
  function lighting(x, z) {
    for (let a of [-6, 6])
      for (let b of [-5, 5]) {
        pole(x + a, z + b, 6.4)
        part(crown, cream, x + a, 6.6, z + b, 0.88, 0.94, 0.88)
      }
    for (const b of [-5, 5]) strings(x - 6, z + b, 12, false)
    for (const a of [-6, 6]) strings(x + a, z - 5, 10, true)
    tree(x - 2, z - 1)
    tree(x + 2, z + 1)
    for (const a of [-1, 1]) box(0xda7840, x, 1, z + 4 * a, 6, 0.65, 1.2)
  }
  function bus(x, z, n) {
    box(0x535762, x, 0.35, z + 2, 16, 0.1, 7)
    box([blue, 0xd85735, 0x238a80][n % 3], x, 2.2, z + 2, 12, 3.4, 4.7)
    box(cream, x, 4, z + 2, 12.1, 0.4, 4.9)
    for (let a = -5; a <= 5; a += 2)
      for (let b of [-0.38, 4.38]) box(dark, x + a, 2.68, z + b, 1.8, 1.6, 0.15)
    for (let a of [-4, 4])
      for (let b of [-0.28, 4.28]) part(column, dark, x + a, 1, z + b, 1.9, 0.5, 1.9, Math.PI / 2)
    box(dark, x + 6, 2.68, z + 2, 0.16, 1.65, 4.25)
    for (let a of [-4, 4]) pole(x + a, z - 4, 4)
    box(yellow, x, 4, z - 4, 10, 0.36, 3.8)
    box(blue, x, 1, z - 4, 8, 0.45, 1)
  }
  function apartments() {
    for (const side of [-1, 1]) {
      const h = level ? 24 : 11
      const x = side * 7
      box(cream, x, h / 2, 0, 11, h, 17)
      box(0xa54736, x, h + 0.5, 0, 12, 1, 18)
      box(0xe2864f, x - 4.5, h / 2, 0, 2, h, 17.5)
      for (let y = 2; y < h; y += 3) {
        for (let k = -1; k <= 1; k++)
          for (const wall of [-1, 1]) box(0x24506a, x + k * 3, y, wall * 8.6, 1.85, 1.45, 0.28)
        for (let k = -2; k <= 2; k++) box(0x366581, x + side * 5.6, y, k * 3, 0.25, 1.5, 1.8)
        box(0xfdf4da, x, y - 1, 9.2, 10, 0.3, 1.6)
      }
      box(0xd9ccae, x, h + 1.45, 0, 4, 1.5, 5)
    }
    tree(-10, 12)
    tree(10, 12)
  }
  function workshop() {
    box(0x778590, 0, 5, 2, 27, 10, 18)
    for (let i = -2; i <= 2; i++) {
      box(0xcedde1, i * 5.4, 11, 2, 5.9, 0.75, 19, 0, 0.29)
      box(blue, i * 5.4, 4, 11.1, 4, 7, 0.25)
    }
    for (const x of [-10, -4]) {
      part(column, 0x913935, x, 10, -9, 3.5, 20, 3.5)
      for (let y of [14, 18]) part(column, cream, x, y, -9, 3.6, 2, 3.6)
    }
    box(yellow, 9, 2, -10, 9, 4, 4)
  }
  function utility() {
    for (const x of [-8, 0, 8])
      for (let j = -1; j <= 1; j++) {
        box(dark, x, 2, j * 8, 7, 0.6, 7, 0.34)
        for (let k = -1; k <= 1; k++) box(blue, x + k * 2.25, 2.3, j * 8, 2.12, 0.28, 6.8, 0.34)
      }
    for (const x of [-13, 13]) {
      pole(x, -10, 14)
      box(yellow, x, 13, -10, 1, 1, 6)
    }
  }
  if (zone >= 0) {
    box(zone === 5 ? 0x76af50 : 0xafa995, 0, 0.25, 0, 32, 0.45, 32)
    box(cream, 0, 0.5, 14.5, 32, 0.2, 2)
    if (zone === 0) apartments()
    if (zone === 1) {
      kiosk(-7, -4, 0)
      kiosk(7, -4, 1)
      if (level) kiosk(0, 7, 2)
      tree(-12, 9)
    }
    if (zone === 2) workshop()
    if (zone === 3) utility()
    if (zone === 4) {
      bus(0, -6, 0)
      bus(0, 6, 1)
      tree(-12, 0)
      tree(12, 0)
    }
    if (zone === 5) {
      for (let x of [-10, 0, 10]) for (let z of [-10, 10]) tree(x, z)
      lighting(0, 0)
    }
  } else {
    const places = [
      [-20, -20],
      [0, -20],
      [20, -20],
      [-20, 0],
      [20, 0],
      [-20, 20],
      [0, 20],
      [20, 20],
    ]
    const lots = [0, 1, 0, 1, 1, 0, 1, 0]
    box(0xc4a97a, 0, 0.09, 0, 65, 0.18, 65)
    for (let x of [-29, 29]) for (let z of [-30, -10, 10, 30]) tree(x, z)
    for (let side of [-1, 1]) {
      box(cream, side * 10, 0.23, 0, 3, 0.14, 64)
      box(cream, 0, 0.23, side * 10, 64, 0.14, 3)
      for (let j of [-30, -10, 10, 30]) pole(j, side * 30, 6.4)
      for (let j of [-30, -10, 10]) strings(j, side * 30, 20, false)
    }
    // The central bandstand and the tricolor canopy.
    part(column, 0x964c28, 0, 0.6, 0, 15, 1.2, 15)
    for (const a of [-6, 6]) {
      pole(a, -4, 7)
      pole(a, 4, 7)
      box(dark, a, 2.6, 4, 1.9, 3.3, 1.8)
    }
    for (let j = 0; j < 3; j++) box([yellow, blue, 0xe54541][j], 0, 7, -3.8 + j * 3.8, 15, 0.52, 3.8)
    for (let j = -3; j <= 3; j++)
      part(crown, cream, j * 1.45, 7.5, Math.abs(j) * 0.26 - 0.4, 0.33, 0.33, 0.33)
    const count = [0, 0, 0]
    places.forEach(([x, z], i) => {
      const type = lots[i]
      box(type < 0 ? 0x78a061 : 0xdbc691, x, 0.23, z, 16.8, 0.22, 16.8)
      if (type < 0) {
        for (const side of [-1, 1]) {
          box(cream, x + side * 8.1, 0.39, z, 0.23, 0.1, 16.3)
          box(cream, x, 0.39, z + side * 8.1, 16.3, 0.1, 0.23)
        }
      } else [kiosk, lighting, bus][type](x, z, count[type]++)
    })
  }
  const mat = new T.MeshStandardMaterial({ roughness: 0.86 })
  for (const [shape, items] of buckets) {
    const mesh = new T.InstancedMesh(shape, mat, items.length)
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(c))
    })
    group.add(mesh)
  }

  return group
}
