// These are original silhouettes, in metres. All models point down local -Z.
// Body panels share a material. Nearby plates use two instanced draws.
const bodyTypes = [
  { length: 4.42, width: 1.76, roof: 1.48, glassBack: 1.53, roofBack: 0.98, axle: 1.32 },
  { length: 3.79, width: 1.68, roof: 1.47, glassBack: 1.81, roofBack: 1.56, axle: 1.21 },
  { length: 5.04, width: 1.94, roof: 1.81, glassBack: 0.82, roofBack: 0.72, axle: 1.55 },
]
function fleetType(seed) {
  return [0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0][Math.abs(seed) % 11]
}
// Fictional registrations only. The same car keeps its code when
// visibility changes or the parking instancer sorts its visible slots.
function plateNumber(id) {
  const serial = String((Math.abs(id) * 157 + 108) % 1000).padStart(3, '0')
  return 'PZ' + serial + 'AV'
}
function paintPlate(c, serial) {
  c.fillStyle = '#fffdf4'
  c.fillRect(0, 0, 384, 168)
  c.strokeStyle = '#192531'
  c.lineWidth = 9
  c.strokeRect(3, 3, 378, 162)
  for (const [i, hue] of ['#f9ce23', '#2367bb', '#db2934'].entries()) {
    const y = 29 + 24 * i
    c.beginPath()
    c.moveTo(7, y)
    c.bezierCurveTo(101, y + 72, 232, y - 42, 377, y + 12)
    c.lineTo(377, y + 37)
    c.bezierCurveTo(232, y - 17, 101, y + 97, 7, y + 25)
    c.fillStyle = hue
    c.fill()
  }
  c.textAlign = 'center'
  c.fillStyle = '#163e75'
  c.font = 'bold 20px Arial'
  c.fillText('REPÚBLICA BOLIVARIANA DE VENEZUELA', 192, 26, 351)
  c.font = '900 89px Arial'
  c.lineWidth = 4
  c.strokeStyle = '#ffffffd9'
  c.strokeText(serial, 192, 122, 333)
  c.fillStyle = '#10161e'
  c.fillText(serial, 192, 122, 333)
  c.font = 'bold 25px Arial'
  c.fillText('BOLÍVAR', 192, 151)
}
function plateTexture(texture) {
  return texture(384, 192, (c) => {
    c.scale(1, 192 / 168)
    paintPlate(c, plateNumber(0))
  })
}
function fleetPlates(T, scene, texture) {
  const atlas = texture(1536, 768, (c) => {
    for (let i = 0; i < 64; i++) {
      c.setTransform(0.5, 0, 0, 96 / 168, (i % 8) * 192, Math.floor(i / 8) * 96)
      paintPlate(c, plateNumber(i + 1))
    }
  })
  const material = new T.MeshBasicMaterial({ map: atlas })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 plateOffset;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv = (vMapUv * .97 + .015 + plateOffset) / 8.;'
      )
  }
  return function createPool(capacity) {
    const geo = new T.PlaneGeometry(0.3, 0.15)
    const offset = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 2)
    geo.setAttribute('plateOffset', offset)
    const plates = new T.InstancedMesh(geo, material, capacity * 2)
    plates.frustumCulled = false
    plates.count = 0
    scene.add(plates)
    const pose = new T.Matrix4()
    return {
      clear() {
        plates.count = 0
      },
      put(x, z, yaw, type, id) {
        if (plates.count >= capacity * 2) return
        const depth = type === 3 ? 4.908 : bodyTypes[type].length / 2
        const height = type === 3 ? 0.92 : type === 2 ? 0.9 : 0.695
        const cell = Math.abs(id) % 64
        for (const end of [-1, 1]) {
          const d = end * (depth + 0.061)
          pose
            .makeRotationY(yaw + (end < 0 ? Math.PI : 0))
            .setPosition(x + sin(yaw) * d, height, z + cos(yaw) * d)
          offset.setXY(plates.count, cell % 8, 7 - Math.floor(cell / 8))
          plates.setMatrixAt(plates.count++, pose)
        }
      },
      flush() {
        plates.visible = plates.count > 0
        if (plates.visible) {
          plates.instanceMatrix.needsUpdate = true
          offset.needsUpdate = true
        }
      },
    }
  }
}
function buildVehicle(
  { T, profile, piece, box, tires, smallOval },
  type,
  paint = 0xffffff,
  hero = false
) {
  const frame = new T.Group()
  const { length, width, roof, glassBack, roofBack, axle } = bodyTypes[type]
  const truck = type === 2,
    hatch = type === 1
  const d = length / 2,
    w = width / 2,
    r = truck ? 0.396 : 0.317,
    belt = truck ? 1.13 : 0.925
  const glass = 0x1f3647,
    rubber = 0x181e24,
    chrome = 0xb2bbc1
  const add = (...args) => box(frame, ...args)
  const skin = (col, rows) => profile(frame, col, rows, hero ? 44 : 16, 0.27)
  const cabin = (rows) =>
    rows.map(([y, b, front, rear]) => [y, b, (rear - front) / 2, (rear + front) / 2])
  skin(rubber, [
    [r - 0.124, w - 0.11, d - 0.15],
    [r + 0.058, w - 0.015, d - 0.064],
  ])
  skin(paint, [
    [r - 0.031, w - 0.052, d - 0.03],
    [r + 0.068, w, d],
    [belt - 0.24, w, d - 0.012],
    [belt - 0.051, w - 0.036, d - 0.078],
    [belt, w - 0.102, d - 0.19],
  ])
  const front = truck ? -1.27 : -1.16,
    header = truck ? -0.75 : -0.49
  skin(
    glass,
    cabin([
      [belt - 0.021, w - 0.055, front, glassBack],
      [roof - 0.086, w - 0.17, header, roofBack],
    ])
  )
  skin(
    paint,
    cabin([
      [roof - 0.089, w - 0.164, header - 0.016, roofBack + 0.025],
      [roof - 0.025, w - 0.195, header + 0.058, roofBack - 0.047],
      [roof, w - 0.297, header + 0.21, roofBack - 0.14],
    ])
  )
  if (truck) {
    add(0x282e30, 0, belt + 0.008, 1.57, 1.67, 0.035, 1.4)
    add(0x414346, 0, belt + 0.064, 1.57, 1.69, 0.11, 0.06)
    add(chrome, 0, 0.43, d, 0.89, 0.12, 0.06)
    add(rubber, 0, 0.925, d - 0.029, 0.32, 0.063, 0.051)
  }
  const lampH = hatch ? 0.33 : truck ? 0.29 : 0.177
  for (const s of [-1, 1]) {
    const pillar = (z0, z1, size, col) => {
      const rise = roof - belt - 0.067
      const post = add(
        col,
        s * (w - 0.114),
        belt + rise / 2,
        (z1 + z0) / 2,
        0.068,
        Math.hypot(rise, z1 - z0, 0.11),
        size
      )
      post.rotation.order = 'ZXY'
      post.rotation.x = Math.atan2(z1 - z0, rise)
      post.rotation.z = s * 0.19
    }
    pillar(front + 0.105, header + 0.073, 0.099, paint)
    pillar(glassBack - 0.126, roofBack - 0.14, hatch ? 0.18 : 0.23, paint)
    pillar(truck ? -0.264 : 0.07, truck ? -0.264 : 0.07, 0.107, rubber)
    add(
      rubber,
      s * (w - 0.056),
      belt + 0.006,
      (front + glassBack) / 2,
      0.048,
      0.041,
      glassBack - front - 0.15
    )
    add(truck ? chrome : rubber, s * w, r + 0.089, 0, 0.014, 0.052, axle * 1.47)
    if (truck) add(paint, s * (w - 0.054), belt + 0.07, 1.56, 0.126, 0.17, 1.44)
    for (const end of [-1, 1]) {
      const wheel = (color, x, radius, t) =>
        (piece(frame, tires, color, s * x, r, end * axle, radius, t, radius).rotation.z = Math.PI / 2)
      wheel(0x1f2023, w - 0.064, r, 0.115)
      wheel(chrome, w + 0.049, r * 0.602, 0.019)
      if (hero) {
        wheel(0x39404a, w + 0.071, r * 0.514, 0.008)
        for (let i = 0; i < 5; i++)
          add(0xb4bac0, s * (w + 0.079), r, end * axle, 0.015, 0.042, r * 0.99).rotation.x =
            (i * Math.PI) / 5
        wheel(chrome, w + 0.09, 0.071, 0.01)
      }
      const handle = (end < 0 ? -0.134 : truck ? 0.5 : 0.944) - (truck ? 0.28 : 0)
      add(chrome, s * (w - 0.009), belt - 0.145, handle, 0.046, 0.038, 0.148)
      if (hero) add(0x374255, s * w, belt - 0.359, handle + 0.15, 0.01, 0.49, 0.012)
    }
    piece(frame, smallOval, paint, s * (w + 0.074), belt + 0.084, front + 0.216, 0.144, 0.075, 0.092)
    add(rubber, s * (w + 0.078), belt + 0.088, front + 0.277, 0.192, 0.091, 0.043)
    const lampX = w - (truck ? 0.195 : 0.258),
      lampW = truck ? 0.217 : 0.392
    const lamp = (col, x, y, z, b, h, t) => (add(col, s * x, y, z, b, h, t).rotation.y = s * 0.13)
    lamp(0x812629, lampX, belt - 0.179, d - 0.096, lampW + 0.04, lampH + 0.034, 0.164)
    lamp(0xe12518, lampX, belt - 0.158, d - 0.021, lampW, lampH * 0.68, 0.045)
    lamp(0xffd7a6, lampX - 0.025, belt - 0.218, d + 0.006, lampW * 0.81, 0.033, 0.024)
    lamp(0xdce6ef, w - 0.262, belt - 0.189, -d + 0.084, 0.422, 0.166, 0.148)
    lamp(0xe78525, w - 0.092, belt - 0.19, -d + 0.051, 0.08, 0.153, 0.094)
    if (hero) {
      lamp(0xfc5c36, lampX + 0.115, belt - 0.155, d + 0.003, 0.07, 0.074, 0.022)
      add(0x9f1c1b, s * 0.595, 0.388, d - 0.032, 0.19, 0.032, 0.065)
    }
  }
  add(rubber, 0, belt - 0.226, -d + 0.018, 0.764, 0.248, 0.079)
  for (const y of [-0.26, -0.18, -0.1]) add(chrome, 0, belt + y, -d - 0.027, 0.732, 0.019, 0.022)
  add(rubber, 0, r + 0.108, -d + 0.009, 1.2, 0.149, 0.065)
  if (hero) {
    add(rubber, 0, belt - 0.227, d - 0.005, 0.61, 0.267, 0.074)
    add(chrome, 0, belt - 0.072, d - 0.022, 1.06, 0.04, 0.089)
    add(0x9d1f21, 0, roof - 0.132, roofBack + 0.066, 0.355, 0.032, 0.057)
    add(0x364557, 0, r - 0.061, d - 0.026, 1.53, 0.087, 0.11)
    piece(frame, tires, chrome, 0.542, 0.194, d - 0.012, 0.059, 0.114, 0.059).rotation.x = Math.PI / 2
    piece(frame, tires, rubber, 0.542, 0.194, d + 0.108, 0.043, 0.006, 0.043).rotation.x = Math.PI / 2
  }
  return frame
}
