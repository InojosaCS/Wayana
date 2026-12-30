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
// Seven fictional characters. Numbers remain stable when an instance leaves
// the view or switches level of detail. Reserve the last atlas row for cargo.
function plateNumber(id) {
  const number = (Math.abs(id) * 157 + 628) % 1000
  return 'P' + String(number).padStart(3, '0').slice(0, 2) + 'ZO' + (number % 10) + 'V'
}
function plateCell(id, type) {
  return type === 2 ? 56 + (Math.abs(id) % 8) : Math.abs(id) % 56
}
const plateWidth = 0.36,
  plateHeight = 0.15
// Canvas artwork is shared at startup. No plate or code from a real vehicle
// is copied. The square in the corner is just a decorative stipple.
function platePainter(canvas) {
  const base = canvas.ownerDocument.createElement('canvas')
  base.width = 768
  base.height = 336
  const p = base.getContext('2d')
  p.scale(2, 2)
  const rect = (x, y, w, h, r, fill) => {
    p.beginPath()
    p.roundRect(x, y, w, h, r)
    p.fillStyle = fill
    p.fill()
  }
  rect(0, 0, 384, 168, 10, '#a4adb9')
  rect(2, 2, 380, 164, 9, '#15161d')
  rect(6, 6, 372, 156, 6, '#edf1f7')
  p.clip()
  for (const [i, hue] of ['#fff075', '#3275df', '#e83b44'].entries()) {
    const y = 54 + 40 * i
    p.fillStyle = hue
    p.beginPath()
    p.moveTo(0, y + 9)
    p.bezierCurveTo(56, y + 5, 147, y - 34, 184, y - 9)
    p.bezierCurveTo(216, y + 14, 279, y - 27, 384, y - 6)
    p.lineTo(384, 168)
    p.lineTo(0, 168)
    p.fill()
  }
  for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * 0.18
    p.beginPath()
    for (let j = 0; j < 10; j++) {
      const t = (Math.PI * j) / 5 + a,
        r = j % 2 ? 2.7 : 6.3
      p.lineTo(192 + 110 * sin(a) + r * sin(t), 202 - 110 * cos(a) - r * cos(t))
    }
    p.fillStyle = '#f8f9fc'
    p.fill()
  }
  const wash = p.createRadialGradient(0, 0, 0.43, 0, 0, 1)
  wash.addColorStop(0, '#dde4ecbf')
  wash.addColorStop(0.86, '#dfe7eeaa')
  wash.addColorStop(1, '#ffffff00')
  p.save()
  p.translate(192, 79)
  p.scale(211, 100)
  p.fillStyle = wash
  p.fillRect(-1, -1, 2, 2)
  p.restore()
  for (const x of [70, 288])
    for (const y of [10, 147]) {
      rect(x - 1, y - 1, 29, 9, 5, '#eef2f2')
      rect(x, y, 27, 7, 4, '#1a1e29')
      rect(x + 2, y + 3, 23, 3, 2, '#5b6574')
    }
  p.textAlign = 'center'
  p.fillStyle = '#145db5'
  p.font = 'bold 13px Arial'
  p.fillText('REPÚBLICA BOLIVARIANA DE VENEZUELA', 192, 31, 323)
  p.fillStyle = '#101018'
  rect(333, 125, 28, 28, 1, '#eeeef1')
  p.fillStyle = '#292539'
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 13; j++)
      if ((i * 7 + j * 17 + i * j) % 11 < 6) p.fillRect(334 + i * 2, 126 + j * 2, 2, 2)
  // Stretch the glyphs vertically into separate embossed cells so narrow
  // digits and wide letters have the same advance on every platform.
  return (c, code, cargo = false) => {
    c.save()
    c.drawImage(base, 0, 0, 384, 168)
    c.fillStyle = '#171922'
    c.textAlign = 'center'
    c.font = '900 22px Arial'
    c.fillText(cargo ? 'BARINAS' : 'BOLÍVAR', 192, 152, 90)
    if (cargo) {
      c.font = 'bold 19px Arial'
      for (let i = 0; i < 5; i++) c.fillText('CARGA'[i], 21, 52 + i * 17, 16)
    }
    const start = cargo ? 34 : 16,
      step = (366 - start) / 7
    c.translate(start + step / 2, 117)
    c.scale(1, 1.55)
    c.font = '900 68px Arial'
    for (const [i, ch] of [...code].entries()) {
      c.fillStyle = '#fffefa'
      c.fillText(ch, i * step + 1.1, 1.55, step * 0.8)
      c.fillStyle = '#15171a'
      c.fillText(ch, i * step, 0, step * 0.8)
    }
    c.restore()
  }
}
function plateTexture(texture) {
  return texture(768, 336, (c) => {
    c.scale(2, 2)
    platePainter(c.canvas)(c, plateNumber(0))
  })
}
function fleetPlates(T, scene, texture) {
  const atlas = texture(1536, 768, (c) => {
    const paintPlate = platePainter(c.canvas)
    for (let i = 0; i < 64; i++) {
      c.setTransform(0.5, 0, 0, 96 / 168, (i % 8) * 192, Math.floor(i / 8) * 96)
      paintPlate(c, plateNumber(i + 1), i >= 56)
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
    const geo = new T.PlaneGeometry(plateWidth, plateHeight)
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
      put(x, z, yaw, type, id, elevation = 0, pitch = 0) {
        if (plates.count >= capacity * 2) return
        const depth = type === 3 ? 4.908 : bodyTypes[type].length / 2
        const height = type === 3 ? 0.92 : type === 2 ? 0.9 : 0.695
        const cell = plateCell(id, type)
        for (const end of [-1, 1]) {
          const d = end * (depth + 0.061)
          pose
            .makeRotationY(yaw + (end < 0 ? Math.PI : 0))
            .setPosition(x + sin(yaw) * d, height + elevation - d * sin(pitch), z + cos(yaw) * d)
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
  { T, profile, piece, box, tires, arches, smallOval },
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
  const sides = hero ? 44 : 16
  const skin = (col, rows) => profile(frame, col, rows, sides, 0.34)
  const cabin = (rows) =>
    rows.map(([y, b, front, rear]) => [y, b, (rear - front) / 2, (rear + front) / 2])
  skin(rubber, [
    [r - 0.124, w - 0.11, d - 0.15],
    [r + 0.058, w - 0.015, d - 0.064],
  ])
  const shell = [
    [r - 0.031, w - 0.052, d - 0.03],
    [r + 0.068, w, d],
    [belt - 0.24, w, d - 0.012],
    [belt - 0.051, w - 0.036, d - 0.078],
    [belt, w - 0.102, d - 0.19],
  ]
  skin(paint, shell)
  // Trim follows the same rounded plan as the panel behind it. Flat boxes at
  // the corners would stand clear of the body. Angles run from the tail (0)
  // around the right-hand side to the nose (PI).
  const trim = (col, rows, y0, y1, a0, a1, out, steps = 6, wall = 0) => {
    const at = (y) => {
      let k = 1
      while (k < rows.length - 1 && y > rows[k][0]) k++
      const a = rows[k - 1],
        b = rows[k],
        t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1)
      return [1, 2, 3].map((n) => (a[n] || 0) + ((b[n] || 0) - (a[n] || 0)) * t)
    }
    const round = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.34)
    const position = [],
      index = []
    const section = [
      [y0, -0.02],
      [y0 + 0.004, out],
      // Follow every crease in the panel, or it would show through the trim.
      ...rows.filter(([y]) => y > y0 + 0.01 && y < y1 - 0.01).map(([y]) => [y, out]),
      [y1 - 0.004, out],
      [y1, wall ? -wall : -0.02],
    ]
    // Free-standing panels, such as the pickup bed, also need an inside face.
    if (wall) section.push([y0, -wall])
    const n = section.length
    // Reuse the panel's own corners between the ends for the same reason.
    const facet = TAU / sides,
      stations = [a0]
    for (let j = 1; j < steps; j++) stations.push(a0 + ((a1 - a0) * j) / steps)
    for (let k = Math.ceil(a0 / facet); k * facet < a1; k++)
      if (k * facet > a0) stations.push(k * facet)
    stations.push(a1)
    stations.sort((a, b) => a - b)
    steps = stations.length - 1
    for (const [j, a] of stations.entries()) {
      for (const [y, lift] of section) {
        const [b, l, z] = at(y),
          rise = wall || (j && j < steps) ? lift : -0.02
        position.push((b + rise) * round(sin(a)), y, z + (l + rise) * round(cos(a)))
      }
    }
    for (let j = 0; j < steps; j++)
      for (let k = 0; k < n - 1; k++) {
        const p = j * n + k
        index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1)
      }
    let geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setIndex(index)
    // Keep the edges of each moulding crisp.
    geometry = geometry.toNonIndexed()
    geometry.computeVertexNormals()
    return piece(frame, geometry, col, 0, 0, 0, 1, 1, 1)
  }
  // Polar angle at which the rounded plan reaches a fraction of its half-width.
  const corner = (u) => Math.asin(Math.pow(u, 1 / 0.34))
  const both = (col, rows, y0, y1, a0, a1, out, steps) => {
    trim(col, rows, y0, y1, a0, a1, out, steps)
    trim(col, rows, y0, y1, TAU - a1, TAU - a0, out, steps)
  }
  const front = truck ? -1.27 : -1.16,
    header = truck ? -0.75 : -0.49
  const greenhouse = cabin([
    [belt - 0.021, w - 0.055, front, glassBack],
    [roof - 0.086, w - 0.17, header, roofBack],
  ])
  const windows = skin(glass, greenhouse)
  // Encode panel height in the spare part of the wheel UV range. The same
  // profile drives both the glass and the placement of the weather strips.
  windows.userData.window = [belt - 0.021, roof - 0.086]
  skin(
    paint,
    cabin([
      [roof - 0.089, w - 0.164, header - 0.016, roofBack + 0.025],
      [roof - 0.025, w - 0.195, header + 0.058, roofBack - 0.047],
      [roof, w - 0.297, header + 0.21, roofBack - 0.14],
    ])
  )
  if (truck) {
    add(0x282e30, 0, belt + 0.008, 1.56, 1.42, 0.035, 1.34)
    trim(paint, shell, belt - 0.03, belt + 0.155, -1.53, 1.53, 0.012, 22, 0.07)
    add(chrome, 0, 0.43, d, 0.89, 0.12, 0.06)
    add(rubber, 0, 0.925, d - 0.029, 0.32, 0.063, 0.051)
  }
  const lampH = hatch ? 0.33 : truck ? 0.29 : 0.177
  const nose = Math.PI
  // Painted corner pillars, a continuous window seal and wrapped bumpers.
  both(paint, greenhouse, belt - 0.02, roof - 0.08, corner(0.87), hatch ? 1.13 : 1.05, 0.012, 7)
  both(paint, greenhouse, belt - 0.02, roof - 0.08, nose - 0.93, nose - corner(0.87), 0.012, 6)
  trim(rubber, greenhouse, belt - 0.02, belt + 0.022, 0, TAU, 0.014, hero ? 44 : 20)
  const bumper = truck ? 0x9aa3a8 : hero ? 0x2b333c : 0x30363c
  trim(bumper, shell, r - 0.029, r + 0.13, -1.02, 1.02, 0.036, 14)
  trim(bumper, shell, r - 0.029, r + 0.13, nose - 1.02, nose + 1.02, 0.036, 14)
  trim(0x11161b, shell, r + 0.02, r + 0.085, nose - corner(0.62), nose + corner(0.62), 0.043, 4)
  for (const s of [-1, 1]) {
    const pillar = (z0, z1, size, col) => {
      const rise = roof - belt - 0.067
      const post = add(
        col,
        s * (w - 0.096),
        belt + rise / 2,
        (z1 + z0) / 2,
        0.068,
        Math.hypot(rise, z1 - z0, 0.11),
        size
      )
      post.rotation.order = 'ZXY'
      post.rotation.x = Math.atan2(z1 - z0, rise)
      post.rotation.z = s * (truck ? 0.17 : 0.23)
    }
    pillar(truck ? -0.264 : 0.07, truck ? -0.264 : 0.07, 0.107, rubber)
    add(truck ? chrome : rubber, s * w, r + 0.089, 0, 0.014, 0.052, axle * 1.47)
    for (const end of [-1, 1]) {
      const wheel = (color, x, radius, t) => {
        const part = piece(frame, tires, color, s * x, r, end * axle, radius, t, radius)
        part.rotation.z = Math.PI / 2
        return part
      }
      // A dark well and a painted lip recess the tyre into the flat body side.
      wheel(0x0c0f12, w - 0.029, r * 1.16, 0.06)
      const lip = piece(frame, arches, paint, s * (w - 0.004), r, end * axle, r, r, r)
      lip.rotation.y = Math.PI / 2
      wheel(0x1f2023, w - 0.041, r, 0.115)
      wheel(chrome, w + 0.011, r * 0.64, 0.019).userData.rim = !hero
      if (hero) {
        wheel(0x2a3038, w + 0.02, r * 0.565, 0.008)
        for (let i = 0; i < 5; i++)
          add(0xb4bac0, s * (w + 0.022), r, end * axle, 0.015, 0.046, r * 1.13).rotation.x =
            (i * Math.PI) / 5
        wheel(chrome, w + 0.029, 0.062, 0.01)
      }
      const handle = end < 0 ? (truck ? -0.414 : -0.134) : truck ? 0.5 : 0.944
      add(chrome, s * (w - 0.009), belt - 0.145, handle, 0.046, 0.038, 0.148)
      add(0x373d41, s * w, belt - 0.359, handle + 0.15, 0.01, 0.49, 0.012)
    }
    piece(frame, smallOval, paint, s * (w + 0.074), belt + 0.084, front + 0.216, 0.144, 0.075, 0.092)
    add(rubber, s * (w + 0.078), belt + 0.088, front + 0.277, 0.192, 0.091, 0.043)
  }
  // Lens clusters wrap from the end panels a short way along each side.
  const inner = corner(truck ? 0.74 : 0.56),
    outer = truck ? 0.86 : 0.98
  const low = belt - 0.17 - lampH / 2,
    high = low + lampH
  both(0x2b0f12, shell, low, high, inner, outer, 0.014, 8)
  both(0xff2a1c, shell, low + lampH * 0.42, high - 0.018, inner + 0.03, outer - 0.03, 0.02, 7)
  both(0xf2ddc4, shell, low + 0.028, low + lampH * 0.3, inner + 0.04, corner(0.86), 0.02, 5)
  both(0xf08a2a, shell, low + 0.028, low + lampH * 0.3, corner(0.87), outer - 0.04, 0.02, 4)
  const lampBase = belt - 0.274
  both(0x2a3139, shell, lampBase, belt - 0.098, nose - 0.94, nose - corner(0.52), 0.012, 8)
  both(0xe9f1f6, shell, lampBase + 0.022, belt - 0.116, nose - 0.7, nose - corner(0.55), 0.019, 6)
  both(0xf0932b, shell, lampBase + 0.022, belt - 0.116, nose - 0.91, nose - 0.73, 0.019, 3)
  add(rubber, 0, belt - 0.226, -d + 0.018, 0.764, 0.248, 0.079)
  for (const y of [-0.26, -0.18, -0.1]) add(chrome, 0, belt + y, -d - 0.027, 0.732, 0.019, 0.022)
  // Keep the tailgate recess, high brake light and bumper in the shared
  // traffic mesh. Plate quads stay separate so their numbers can vary.
  if (!hero) {
    add(rubber, 0, belt - 0.231, d - 0.007, 0.57, 0.227, 0.071)
    trim(chrome, shell, belt - 0.11, belt - 0.076, -corner(0.5), corner(0.5), 0.03, 4)
    add(0x951e1a, 0, roof - 0.131, roofBack + 0.049, 0.33, 0.039, 0.043)
  }
  if (hero) {
    add(rubber, 0, belt - 0.227, d - 0.005, 0.61, 0.267, 0.074)
    trim(chrome, shell, belt - 0.092, belt - 0.052, -corner(0.5), corner(0.5), 0.036, 4)
    add(0x9d1f21, 0, roof - 0.132, roofBack + 0.066, 0.355, 0.032, 0.057)
    piece(frame, tires, chrome, 0.5, 0.236, d - 0.045, 0.045, 0.13, 0.045).rotation.x = Math.PI / 2
    piece(frame, tires, rubber, 0.5, 0.236, d + 0.022, 0.034, 0.006, 0.034).rotation.x = Math.PI / 2
  }
  return frame
}
