function createWorld() {
  const T = THREE,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(64, 1, 0.085, 610)
  const renderer = new T.WebGLRenderer({
    canvas: $('world'),
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  let quality = 1,
    stamp = 0
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.5, Math.sqrt(2050000 / (innerWidth * innerHeight))) *
        (full && inFlight() ? 1 : quality)
    )
    renderer.setSize(innerWidth, innerHeight, false)
  }
  scene.fog = new T.Fog(0xbed8e2, 162, 386)
  const hemi = new T.HemisphereLight(0xd9edff, 0xeac398, 1.58),
    sun = new T.DirectionalLight(0xffedce, 2.98)
  sun.position.set(-55, 92, 42)
  scene.add(hemi, sun, sun.target)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -33, right: 33, top: 33, bottom: -33, near: 12, far: 146 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.048
  const shadowPlane = new T.Mesh(
    new T.PlaneGeometry(54, 54),
    new T.ShadowMaterial({ opacity: 0.28, color: 0x172f43 })
  )
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.receiveShadow = true
  scene.add(shadowPlane)
  const skyTexture = surfaceImage(T, 'sky')
  const sky = new T.Mesh(
    new T.SphereGeometry(510, 48, 32),
    new T.MeshBasicMaterial({ map: skyTexture, side: T.BackSide, depthWrite: false, fog: false })
  )
  sky.rotation.y = 1.55
  sky.scale.x = 1
  scene.add(sky)
  const materials = new Map(),
    cube = new T.BoxGeometry(1, 1, 1),
    ball = new T.IcosahedronGeometry(1, 1),
    cylinder = new T.CylinderGeometry(1, 1, 1, 16)
  function mat(color) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color, flatShading: false }))
    return materials.get(color)
  }
  function piece(group, geo, col, x, y, z, w, h, d) {
    let m = new T.Mesh(geo, mat(col))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    group.add(m)
    return m
  }
  const box = (par, col, ...args) => piece(par, cube, col, ...args)
  function group(par, x = 0, y = 0, z = 0) {
    let a = new T.Group()
    a.position.set(x, y, z)
    par.add(a)
    return a
  }
  function texture(w, h, fn) {
    let c = document.createElement('canvas')
    c.width = w
    c.height = h
    fn(c.getContext('2d'))
    let t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    return t
  }
  function board(parent, label, x, y, z, a, w, h, bg = '#086951', fg = '#ffffff') {
    let t = texture(512, 128, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 128)
      c.strokeStyle = fg
      c.lineWidth = 5
      c.strokeRect(7, 7, 498, 114)
      c.fillStyle = fg
      c.font = 'bold 57px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(label, 256, 66, 470)
    })
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })
    )
    m.position.set(x, y, z)
    m.rotation.y = a
    parent.add(m)
    return m
  }
  const shadeMat = new T.MeshBasicMaterial({
    color: 0x192b40,
    transparent: true,
    opacity: 0.39,
    depthWrite: false,
  })
  function shade(par, w, d) {
    let m = new T.Mesh(new T.CircleGeometry(1, 16), shadeMat)
    m.rotation.x = -Math.PI / 2
    m.scale.set(w, d, 1)
    m.position.y = 0.034
    par.add(m)
  }
  // Fitted cross sections give clothing, limbs and car panels curved silhouettes.
  function profile(par, col, rows, sides = 14, exponent = 1) {
    const pos = [],
      idx = []
    for (let j = 0; j < rows.length; j++) {
      let [y, w, d, z = 0] = rows[j]
      for (let k = 0; k < sides; k++) {
        let a = (TAU * k) / sides,
          sh = (v) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
        pos.push(w * sh(sin(a)), y, z + d * sh(cos(a)))
        if (j) {
          let l = (j - 1) * sides + k,
            r = (j - 1) * sides + ((k + 1) % sides)
          idx.push(l, r, l + sides, l + sides, r, r + sides)
        }
      }
    }
    for (let k = 1; k < sides - 1; k++) {
      let e = (rows.length - 1) * sides
      idx.push(0, k + 1, k, e, e + k, e + k + 1)
    }
    let geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    let m = new T.Mesh(geo, mat(col))
    par.add(m)
    return m
  }
  const oval = new T.SphereGeometry(1, 14, 10),
    smallOval = new T.SphereGeometry(1, 8, 6)
  function person(color = 0x1976bc, skin = 0xb6734c, detail = true) {
    let rig = group(scene),
      body = group(rig),
      limbs = [],
      sides = detail ? 18 : 9,
      dark = 0x22314b
    const fit = (p, c, r) => profile(p, c, r, sides)
    const soft = (p, c, ...a) => piece(p, detail ? oval : smallOval, c, ...a)
    shade(rig, 0.36, 0.28)
    fit(body, dark, [
      [0.765, 0.159, 0.107],
      [0.814, 0.192, 0.143],
      [0.96, 0.181, 0.123],
    ])
    fit(body, color, [
      [0.922, 0.189, 0.144],
      [0.97, 0.19, 0.144],
      [1.02, 0.18, 0.133],
      [1.19, 0.207, 0.143],
      [1.328, 0.23, 0.151],
      [1.39, 0.242, 0.126],
      [1.462, 0.109, 0.104],
    ])
    fit(body, 0x392626, [
      [0.904, 0.195, 0.145],
      [0.95, 0.198, 0.148],
    ])
    fit(body, skin, [
      [1.4, 0.094, 0.086],
      [1.586, 0.083, 0.086, -0.02],
    ])
    fit(body, skin, [
      [1.506, 0.063, 0.084, -0.065],
      [1.545, 0.112, 0.123, -0.04],
      [1.65, 0.142, 0.155, -0.021],
      [1.739, 0.143, 0.151, -0.017],
      [1.79, 0.103, 0.132],
    ])
    soft(body, 0x231c20, 0, 1.742, 0.005, 0.159, 0.153, 0.178)
    soft(body, 0x312126, -0.019, 1.83, -0.054, 0.147, 0.089, 0.144).rotation.z = 0.18
    if (detail) {
      fit(body, 0x164876, [
        [1.422, 0.135, 0.117],
        [1.49, 0.117, 0.113],
      ])
      soft(body, 0x221921, 0.104, 1.827, 0.017, 0.072, 0.061, 0.137)
      soft(body, skin, 0, 1.637, -0.164, 0.029, 0.036, 0.033)
      soft(body, 0x60332c, 0, 1.584, -0.161, 0.041, 0.009, 0.01)
      // The sash follows the shirt instead of floating in front of the torso.
      for (let f of [1, -1])
        for (let j = 0; j < 3; j++) {
          let q = []
          for (let n = 0; n < 12; n++) {
            let t = n / 11,
              y = 0.955 + 0.465 * t
            for (let k of [0, 1]) {
              let x = (0.148 - 0.316 * t + (j + k - 1.5) * 0.035) * f
              let z =
                f *
                (0.012 +
                  (0.147 - 0.013 * Math.sin(t * 5.9)) *
                    Math.sqrt(Math.max(0.05, 1 - (x / (0.195 + 0.045 * t)) ** 2)))
              q.push(x, y, z)
            }
          }
          let mesh = new T.BufferGeometry(),
            tri = []
          for (let n = 0; n < 22; n += 2) tri.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
          mesh.setAttribute('position', new T.Float32BufferAttribute(q, 3))
          mesh.setIndex(tri)
          mesh.computeVertexNormals()
          body.add(new T.Mesh(mesh, mat([0xffcc24, 0x124b9b, 0xe73537][j])))
        }
    }
    for (let s of [-1, 1]) {
      let arm = group(body, s * 0.223, 1.362),
        leg = group(body, s * 0.098, 0.841),
        calf = group(leg, 0, -0.379, 0),
        elbow = group(arm, 0, -0.275, 0)
      arm.rotation.z = s * 0.108
      fit(arm, color, [
        [-0.212, 0.081, 0.087],
        [-0.077, 0.087, 0.097],
        [0.011, 0.079, 0.099],
        [0.043, 0.062, 0.068],
        [0.06, 0.025, 0.042],
      ])
      fit(arm, skin, [
        [-0.287, 0.059, 0.064],
        [-0.2, 0.065, 0.071],
      ])
      fit(elbow, skin, [
        [-0.274, 0.038, 0.039],
        [-0.123, 0.056, 0.069],
        [-0.054, 0.061, 0.071],
        [0.027, 0.057, 0.058],
      ])
      soft(elbow, skin, 0, -0.306, -0.008, 0.045, 0.09, 0.06)
      fit(leg, dark, [
        [-0.41, 0.075, 0.079],
        [-0.19, 0.089, 0.107],
        [0, 0.102, 0.126],
      ])
      fit(calf, dark, [
        [-0.392, 0.072, 0.079],
        [-0.31, 0.066, 0.079],
        [-0.113, 0.08, 0.094, 0.014],
        [0.015, 0.079, 0.081],
      ])
      soft(calf, 0x302c32, 0, -0.387, -0.056, 0.081, 0.069, 0.148)
      soft(calf, 0xe9e4d3, 0, -0.433, -0.056, 0.084, 0.025, 0.15)
      limbs.push([arm, elbow, leg, calf, s])
      soft(body, skin, s * 0.138, 1.649, 0.004, 0.031, 0.051, 0.027)
      if (detail) {
        soft(body, 0x221e24, s * 0.061, 1.668, -0.162, 0.016, 0.012, 0.012)
        soft(body, 0x322226, s * 0.066, 1.693, -0.158, 0.037, 0.009, 0.012)
        fit(arm, 0x193d71, [
          [-0.222, 0.082, 0.09],
          [-0.196, 0.083, 0.089],
        ])
        if (s < 0)
          fit(elbow, 0x192233, [
            [-0.266, 0.048, 0.049],
            [-0.225, 0.048, 0.054],
          ])
      }
    }
    rig.animate = (t, amount) => {
      let stride = amount * 0.59
      body.position.y = 0.012 + 0.034 * amount * Math.abs(sin(t)) - 0.018 * amount
      body.rotation.y = 0.115 * amount * sin(t)
      body.rotation.x = -0.05 * amount
      for (let [arm, elbow, leg, calf, sign] of limbs) {
        leg.rotation.x = sign * stride * sin(t) + 0.06 * amount
        calf.rotation.x = -amount * (0.06 + 0.74 * Math.max(0, sign * cos(t)))
        arm.rotation.x = -leg.rotation.x * 0.88
        elbow.rotation.x = 0.14 + amount * 0.41
      }
    }
    return rig
  }
  function vehicle(color, detail = false) {
    let root = group(scene),
      carriage = group(root),
      pan = (c, r) => profile(carriage, c, r, detail ? 40 : 20, 0.32)
    shade(root, 1.24, 2.73)
    pan(0x21242b, [
      [0.25, 0.83, 2.04],
      [0.36, 0.94, 2.18],
      [0.48, 0.955, 2.23],
    ])
    pan(color, [
      [0.349, 0.929, 2.177],
      [0.488, 0.994, 2.293],
      [0.76, 1.011, 2.25],
      [0.91, 0.984, 2.229],
      [1.003, 0.938, 2.091],
      [1.041, 0.86, 1.851],
    ])
    pan(0x183649, [
      [0.998, 0.924, 1.57, 0.074],
      [1.108, 0.916, 1.47, 0.087],
      [1.48, 0.764, 1.002, 0.167],
      [1.535, 0.731, 0.931, 0.168],
    ])
    pan(color, [
      [1.473, 0.778, 1.037, 0.15],
      [1.543, 0.754, 0.985, 0.15],
      [1.603, 0.67, 0.845, 0.17],
      [1.618, 0.49, 0.659, 0.17],
    ])
    pan(0xd4e1df, [
      [1.035, 0.93, 1.566, 0.074],
      [1.067, 0.924, 1.534, 0.079],
    ])
    pan(0x1c2831, [
      [0.41, 0.989, 2.31],
      [0.47, 1.01, 2.329],
      [0.495, 1.008, 2.315],
    ])
    for (let i of [-1, 1]) {
      let side = box(carriage, 0x1a2e37, i * 0.851, 1.285, 0.06, 0.052, 0.48, 0.073)
      side.rotation.z = i * 0.37
      for (let j of [-1, 1]) {
        let tire = piece(
          carriage,
          cylinder,
          0x191f24,
          i * 0.936,
          0.361,
          j * 1.424,
          0.362,
          0.226,
          0.362
        )
        tire.rotation.z = Math.PI / 2
        piece(
          carriage,
          cylinder,
          0xc3ced6,
          i * 1.056,
          0.361,
          j * 1.424,
          0.223,
          0.026,
          0.223
        ).rotation.z = Math.PI / 2
        let post = box(carriage, color, i * 0.769, 1.284, 0.125 + j * 1.155, 0.1, 0.691, 0.115)
        post.rotation.x = -j * 0.755
        post.rotation.z = i * 0.31
        if (detail) {
          piece(
            carriage,
            cylinder,
            0x263343,
            i * 1.073,
            0.361,
            j * 1.424,
            0.184,
            0.03,
            0.184
          ).rotation.z = Math.PI / 2
          for (let k = 0; k < 5; k++)
            box(carriage, 0xa9b5bf, i * 1.09, 0.361, j * 1.424, 0.016, 0.032, 0.373).rotation.x =
              (k * TAU) / 5
          box(carriage, 0xf2ebdc, i * 1.0, 0.913, 0.47 + j * 0.608, 0.024, 0.039, 0.157)
        }
      }
      piece(carriage, oval, 0xec3521, i * 0.612, 0.787, 2.235, 0.283, 0.119, 0.062)
      piece(carriage, oval, 0xd2eeff, i * 0.64, 0.79, -2.24, 0.273, 0.112, 0.066)
      piece(carriage, smallOval, 0x132939, i * 1.011, 1.108, -0.92, 0.144, 0.078, 0.09)
      if (detail) {
        piece(carriage, smallOval, 0xffb348, i * 0.815, 0.805, 2.217, 0.09, 0.066, 0.056)
        box(carriage, 0xdbe5df, i * 0.622, 0.755, 2.299, 0.286, 0.024, 0.011)
        piece(carriage, cylinder, 0x354150, i * 0.639, 0.302, 2.172, 0.074, 0.131, 0.074).rotation.x =
          Math.PI / 2
      }
    }
    if (detail) {
      board(carriage, 'PZO  01', 0, 0.708, 2.278, 0, 0.507, 0.164, '#fff8e1', '#152333')
      box(carriage, 0x344656, 0, 0.897, 2.238, 0.72, 0.042, 0.048)
      box(carriage, 0xaa1813, 0, 1.488, 1.215, 0.39, 0.038, 0.04)
      piece(carriage, oval, 0x1c2833, 0, 0.631, -2.286, 0.457, 0.144, 0.045)
    }
    return root
  }

  const avatar = person(),
    auto = vehicle(0xffa018, true)
  const surfaces = streetMaterials(T, texture)
  const tarmac = surfaceImage(T, 'asphalt')
  tarmac.wrapS = tarmac.wrapT = T.RepeatWrapping
  tarmac.colorSpace = T.NoColorSpace
  // One mipmapped sample provides both fine road grain and broad wear patches.
  const grit = texture(512, 512, (c) => {
    let state = 931
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    for (const [n, alpha] of [
      [16, 1],
      [64, 0.44],
      [512, 0.64],
    ]) {
      const sample = document.createElement('canvas')
      sample.width = sample.height = n
      const g = sample.getContext('2d'),
        buf = g.createImageData(n, n)
      for (let j = 0; j < buf.data.length; j += 4) {
        const value = random() * 255
        buf.data[j] = buf.data[j + 1] = buf.data[j + 2] = value
        buf.data[j + 3] = 255
      }
      g.putImageData(buf, 0, 0)
      c.globalAlpha = alpha
      c.drawImage(sample, 0, 0, 512, 512)
    }
  })
  grit.colorSpace = T.NoColorSpace
  grit.wrapS = grit.wrapT = T.RepeatWrapping

  const paintMat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const walls = surfaces.wall
  const solid = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  })
  function batch(par, material) {
    let pos = [],
      colors = [],
      uv = [],
      color = new T.Color()
    function tri(a, b, c, col, u = [0, 0], v = [0, 0], w = [0, 0]) {
      pos.push(...a, ...b, ...c)
      color.set(col)
      for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
      uv.push(...u, ...v, ...w)
    }
    function quad(a, b, c, d, col, w = 1, h = 1) {
      tri(a, b, c, col, [0, 0], [w, 0], [w, h])
      tri(a, c, d, col, [0, 0], [w, h], [0, h])
    }
    function pole(x, y, z, r, h, col) {
      for (let i = 0; i < 5; i++) {
        let a = (TAU * i) / 5,
          b = (TAU * (i + 1)) / 5,
          u = x + cos(a) * r,
          v = z + sin(a) * r,
          j = x + cos(b) * r,
          k = z + sin(b) * r
        quad([u, y, v], [j, y, k], [j, y + h, k], [u, y + h, v], col)
      }
    }
    function finish() {
      if (!pos.length) return
      let geo = new T.BufferGeometry()
      for (let [k, v, l] of [
        ['position', pos, 3],
        ['color', colors, 3],
        ['uv', uv, 2],
      ])
        geo.setAttribute(k, new T.Float32BufferAttribute(v, l))
      geo.computeVertexNormals()
      let mesh = new T.Mesh(geo, material)
      mesh.castShadow = material !== paintMat && material !== surfaces.foliage
      par.add(mesh)
    }
    return { tri, quad, pole, finish }
  }

  // Two shared meshes cover the entire parking layer. Keep the shadow
  // in the ground texture to avoid a separate alpha pass per vehicle.
  const parkedModel = new T.Group()
  profile(
    parkedModel,
    0xffffff,
    [
      [0.26, 0.86, 2.06],
      [0.46, 0.97, 2.23],
      [0.83, 0.96, 2.2],
      [1, 0.9, 1.91],
    ],
    12,
    0.32
  )
  profile(
    parkedModel,
    0x354858,
    [
      [0.97, 0.91, 1.57],
      [1.48, 0.74, 1, 0.15],
    ],
    12,
    0.33
  )
  profile(
    parkedModel,
    0xffffff,
    [
      [1.45, 0.76, 1.03, 0.15],
      [1.56, 0.65, 0.89, 0.16],
    ],
    12,
    0.35
  )
  const tires = new T.CylinderGeometry(1, 1, 1, 12)
  profile(
    parkedModel,
    0x222b33,
    [
      [0.19, 0.85, 2.13],
      [0.36, 0.96, 2.25],
      [0.41, 0.968, 2.25],
    ],
    16,
    0.32
  )
  profile(
    parkedModel,
    0xaeccdb,
    [
      [0.97, 0.925, 1.61],
      [1.018, 0.922, 1.6],
    ],
    16,
    0.33
  )
  box(parkedModel, 0x1b272e, 0, 0.68, -2.216, 0.94, 0.25, 0.04)
  box(parkedModel, 0x343b43, 0, 0.64, 2.228, 0.61, 0.24, 0.036)
  for (const end of [-1, 1]) {
    box(parkedModel, 0xe6e4d3, 0, 0.64, end * 2.25, 0.48, 0.153, 0.023)
    box(parkedModel, 0xe7b019, 0, 0.705, end * 2.265, 0.46, 0.03, 0.01)
    box(parkedModel, 0x4d5960, 0, 0.635, end * 2.265, 0.29, 0.042, 0.01)
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      piece(parkedModel, tires, 0x252729, side * 0.9, 0.34, end * 1.38, 0.34, 0.22, 0.34).rotation.z =
        Math.PI / 2
      piece(
        parkedModel,
        tires,
        0xbcc2bf,
        side * 1.02,
        0.34,
        end * 1.38,
        0.19,
        0.022,
        0.19
      ).rotation.z = Math.PI / 2
    }
    box(parkedModel, 0x283640, side * 0.844, 1.204, 0.12, 0.055, 0.48, 0.109).rotation.z =
      side * 0.351
    for (const end of [-1, 1]) {
      const pillar = box(
        parkedModel,
        0xffffff,
        side * 0.774,
        1.247,
        end * 1.077 + 0.123,
        0.094,
        0.648,
        0.13
      )
      pillar.rotation.x = -end * 0.75
      pillar.rotation.z = side * 0.28
      box(parkedModel, 0xd6d7cd, side * 0.969, 0.892, end * 0.566 + 0.48, 0.047, 0.046, 0.18)
      box(parkedModel, 0x3e454d, side * 0.966, 0.507, end * 0.39, 0.022, 0.051, 1.03)
      piece(
        parkedModel,
        tires,
        0x404247,
        side * 1.033,
        0.34,
        end * 1.38,
        0.144,
        0.018,
        0.144
      ).rotation.z = Math.PI / 2
      for (let i = 0; i < 3; i++)
        box(parkedModel, 0xbcbdbf, side * 1.049, 0.34, end * 1.38, 0.014, 0.033, 0.308).rotation.x =
          (i * Math.PI) / 3
    }
    piece(parkedModel, smallOval, 0x21313a, side * 1.016, 1.06, -0.918, 0.166, 0.076, 0.104)
    box(parkedModel, 0xf03d29, side * 0.57, 0.72, 2.17, 0.48, 0.16, 0.095)
    box(parkedModel, 0xf4f5fb, side * 0.57, 0.72, -2.17, 0.48, 0.16, 0.095)
  }
  // Analytic skyline reflections need no secondary cameras or cube maps.
  const paintFinish = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 37,
    specular: 0x586268,
  })
  paintFinish.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
      if(color.g<.96)vColor.xyz=color.xyz;
    `
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.14,.22,.3)*rim;
      #include <opaque_fragment>`
    )
  }
  const distantCar = new T.Group()
  profile(
    distantCar,
    0xe0e0dc,
    [
      [0.16, 0.86, 2.04],
      [1, 0.96, 2.15],
    ],
    8,
    0.3
  )
  profile(
    distantCar,
    0x49535e,
    [
      [0.96, 0.89, 1.64],
      [1.48, 0.73, 1.04, 0.08],
    ],
    8,
    0.3
  )
  box(distantCar, 0xffffff, 0, 1.48, 0.08, 1.38, 0.05, 1.98)
  function paintParking(c, bays) {
    c.fillStyle = '#eee0ae'
    for (const { x, z, angle } of bays) {
      c.save()
      c.translate(x, z)
      c.rotate(angle)
      c.fillRect(-1.62, -2.56, 0.115, 5.12)
      c.fillRect(1.53, -2.56, 0.115, 5.12)
      c.fillRect(-1.62, -2.56, 3.26, 0.115)
      c.restore()
    }
    c.fillStyle = '#101a29cc'
    for (const { x, z, angle } of bays) {
      c.beginPath()
      c.ellipse(x + 0.23, z - 0.19, 1.38, 2.6, angle, 0, TAU)
      c.fill()
    }
  }
  function makeTile(i, j) {
    let x0 = i * tile,
      z0 = j * tile,
      root = group(scene, x0, 0, z0)
    let data = grid.get(i * 10000 + j) || [[], [], [], []],
      w = batch(root, walls),
      d = batch(root, solid),
      lanes = batch(root, paintMat)
    let leaves = batch(root, surfaces.foliage),
      shops = batch(root, surfaces.shops),
      signs = batch(root, surfaces.letters)
    let seed = (100000 + i * 2001 + j) * 2 + 1
    function rand() {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0
      return (seed >>> 0) / 4294967296
    }

    function palm(x, z, h) {
      plant(leaves, x, z, h, true, rand() * 3)
    }
    function tree(x, z) {
      plant(leaves, x, z, 7.5 + rand() * 5, false, rand() * 3)
    }
    const bays = parkedCars(data[2], x0, z0, tile)
    let tx = texture(768, 768, (c) => {
      let s = 768 / tile
      c.fillStyle = '#88aa49'
      c.fillRect(0, 0, 768, 768)
      c.scale(s, s)
      c.translate(-x0, -z0)
      paint(c, data, s, true)
      paintParking(c, bays)
      c.fillStyle = '#ffffff13'
      for (let k = 1; k < 2600; k++)
        c.fillRect(x0 + ((k * 3.38) % 160), z0 + ((k * k * 1.91) % 160), 0.28, 0.21)
      c.fillStyle = '#16253659'
      c.beginPath()
      for (let block of data[1]) {
        const [h, , p] = block
        c.moveTo(p[0] + h * 0.54, p[1] - h * 0.41)
        for (let b = 2; b < p.length; b += 2) c.lineTo(p[b] + h * 0.54, p[b + 1] - h * 0.41)
        if (!ownsBlock(block, x0, z0, tile)) continue
        buildBlock(block, x0, z0, { walls: w, solid: d, shops, signs }, true)
      }
      c.fill()
      for (let k = 0; k < 146; k++) {
        let x = x0 + rand() * tile,
          z = z0 + rand() * tile,
          rd = roadAt(x, z, data[0])
        if (clearApproach(x, z) || outdoorField(x, z) || rd.d < rd.w / 2 + 1.7 || blocked(x, z, 0.5))
          continue
        if (data[2].some(([k, p]) => k === 3 && inside(x, z, p))) continue
        let close = rd.d < rd.w / 2 + 7
        if (!close && rand() < 0.61) continue
        if (Object.values(approaches).some(([u, v]) => hyp(x - u, z - v) < 11)) continue
        if (
          (x > 3505 && x < 3616 && Math.abs(z + 1841) < 22) ||
          (x > 1890 && x < 1952 && Math.abs(z + 448) < 10) ||
          (Math.abs(x + 799) < 13 && z < 307 && z > 122)
        )
          continue
        let tall = close && rand() > 0.25
        if (tall) palm(x - x0, z - z0, 6 + rand() * 5)
        else tree(x - x0, z - z0)
        c.fillStyle = '#132d408c'
        c.beginPath()
        c.ellipse(x + 3.1, z - 2.8, tall ? 3.8 : 5.3, tall ? 2.5 : 4, -0.65, 0, TAU)
        c.moveTo(x, z)
        c.lineTo(x + 0.23, z)
        c.lineTo(x + 3.4, z - 2.7)
        c.lineTo(x + 3.1, z - 2.7)
        c.fill()
      }
      for (let [name, width, bridge, p] of data[0]) {
        if (width < 7) continue
        for (let a = 2; a < p.length; a += 2) {
          let dx = p[a] - p[a - 2],
            dz = p[a + 1] - p[a - 1],
            length = hyp(dx, dz)
          if (length < 12) continue
          dx /= length
          dz /= length
          for (let m = 10; m < length; m += 41) {
            let x = p[a - 2] + dx * m - dz * (width * 0.5 + 0.76),
              z = p[a - 1] + dz * m + dx * (width * 0.5 + 0.76)
            if (
              x < x0 ||
              x >= x0 + tile ||
              z < z0 ||
              z >= z0 + tile ||
              roadAt(x, z, data[0]).d < width * 0.49
            )
              continue
            d.pole(x - x0, 0, z - z0, 0.099, 6.25, 0x546575)
            d.pole(x - x0, 0, z - z0, 0.18, 0.52, 0xe4b53e)
            if (width >= 9 && !bridge)
              streetFurniture(d, x - x0, z - z0, dx, dz, Math.round(m + length))
            let a1 = x - x0,
              b1 = z - z0
            if (!bridge && width >= 8) {
              let px = x - dz * 2,
                pz = z + dx * 2
              if (
                roadAt(px, pz, data[0]).d > width / 2 + 1 &&
                !blocked(px, pz) &&
                !outdoorField(px, pz)
              )
                palm(px - x0, pz - z0, 8.1)
            }
            d.quad(
              [a1, 6.25, b1],
              [a1 + dz * 1.6, 6.25, b1 - dx * 1.6],
              [a1 + dz * 1.6, 6.1, b1 - dx * 1.6],
              [a1, 6.1, b1],
              0x455266
            )
          }
        }
      }
    })
    let ground = new T.Mesh(
      new T.PlaneGeometry(tile + 0.018, tile + 0.018),
      new T.MeshBasicMaterial({ map: tx })
    )
    ground.material.onBeforeCompile = (shader) => {
      shader.uniforms.grit = { value: grit }
      shader.uniforms.tarmac = { value: tarmac }
      shader.fragmentShader =
        'uniform sampler2D grit;uniform sampler2D tarmac;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
    float rough=texture2D(grit,vMapUv*18.).r-.5;
    float mottling=texture2D(grit,vMapUv*3.).r-.5;
    vec3 albedo=diffuseColor.rgb;
    float isRoad=(1.-smoothstep(.01,.055,abs(albedo.r-albedo.g)+abs(albedo.g-albedo.b)))*(1.-smoothstep(.11,.22,albedo.g));
    vec3 scan=texture2D(tarmac,vMapUv*29.).rgb;
    diffuseColor.rgb*=1.+rough*.57+mottling*.45;
    diffuseColor.rgb*=mix(vec3(1.),clamp(scan*2.15,vec3(.49),vec3(1.9)),.28+.72*isRoad);
    float turf=smoothstep(.04,.14,albedo.g-albedo.r);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.75,.91,.73)*(1.+rough*.46),turf);
  `
        )
    }
    ground.rotation.x = -Math.PI / 2
    ground.position.set(tile / 2, 0, tile / 2)
    root.add(ground)
    // Lane stripes are geometry, so they stay sharp up close without larger ground textures.
    for (let [, width, , p] of data[0]) {
      if (width < 7) continue
      let offset = 0
      for (let a = 2; a < p.length; a += 2) {
        const x = p[a - 2] - x0,
          z = p[a - 1] - z0,
          L = hyp(p[a] - p[a - 2], p[a + 1] - p[a - 1])
        if (L < 0.01) continue
        const dx = (p[a] - p[a - 2]) / L,
          dz = (p[a + 1] - p[a - 1]) / L
        const vertex = (t, edge) => [x + dx * t - dz * edge, 0.011, z + dz * t + dx * edge]
        if (L > 16 && width < 18) {
          let [px, , pz] = vertex(L / 2, 0)
          if (px >= 0 && px < tile && pz >= 0 && pz < tile) {
            for (let edge of [-width / 2 + 0.34, width / 2 - 0.45]) {
              lanes.quad(
                vertex(0.1, edge),
                vertex(0.1, edge + 0.1),
                vertex(L - 0.1, edge + 0.1),
                vertex(L - 0.1, edge),
                0xd2c7a4
              )
            }
            if (width >= 9 && L < 145) {
              for (const side of [-1, 1]) {
                const edge = side * (width * 0.5 + 0.074)
                const edgePoint = (t, v, h) => {
                  const q = vertex(t, v)
                  q[1] = h
                  return q
                }
                const hue = width >= 10 ? 0xe6ae37 : 0xcfc9b8
                lanes.quad(
                  vertex(1, edge),
                  vertex(L - 1, edge),
                  edgePoint(L - 1, edge, 0.118),
                  edgePoint(1, edge, 0.118),
                  hue
                )
                lanes.quad(
                  edgePoint(1, edge, 0.118),
                  edgePoint(L - 1, edge, 0.118),
                  edgePoint(L - 1, edge + side * 0.22, 0.118),
                  edgePoint(1, edge + side * 0.22, 0.118),
                  hue
                )
              }
            }
            if (a === 2 && L > 25 && width >= 8) {
              for (let edge = -width / 2 + 0.65; edge < width / 2 - 0.68; edge += 0.94)
                lanes.quad(
                  vertex(5.4, edge),
                  vertex(5.4, edge + 0.43),
                  vertex(8.1, edge + 0.43),
                  vertex(8.1, edge),
                  0xece6d9
                )
            }
          }
        }
        for (let start = -offset; start < L; start += 7) {
          let l = Math.max(0, start),
            h = Math.min(L, start + 3.27)
          if (l >= h) continue
          let [u, , v] = vertex((l + h) * 0.5, 0)
          if (u < 0 || v < 0 || u >= tile || v >= tile) continue
          lanes.quad(
            vertex(l, -0.084),
            vertex(h, -0.084),
            vertex(h, 0.084),
            vertex(l, 0.084),
            width >= 9 ? 0xe8dfcc : 0xcfc9b7
          )
        }
        offset = (offset + L) % 7
      }
    }
    d.finish()
    w.finish()
    lanes.finish()
    shops.finish()
    signs.finish()
    leaves.finish()
    return {
      root,
      bays,
      dispose() {
        scene.remove(root)
        tx.dispose()
        ground.material.dispose()
        root.children.forEach((m) => m.geometry.dispose())
      },
    }
  }
  const cache = new Map()
  function stream(p) {
    let ix = Math.floor(p.x / tile),
      iz = Math.floor(p.z / tile),
      queue = []
    for (let i = ix - 2; i <= ix + 2; i++)
      for (let j = iz - 2; j <= iz + 2; j++) {
        let k = i * 10000 + j,
          dist = hyp((i + 0.5) * tile - p.x, (j + 0.5) * tile - p.z)
        if (dist < 396 && !cache.has(k)) queue.push([dist, k, i, j])
      }
    queue.sort((a, b) => a[0] - b[0])
    let count = 0
    for (let [d, k, i, j] of queue) {
      if (count++ && d > 125) break
      cache.set(k, makeTile(i, j))
      previous.x = Infinity
    }
    for (let [k, v] of cache) {
      let t = v.root.position
      if (hyp(t.x + 80 - p.x, t.z + 80 - p.z) > 490) {
        v.dispose()
        cache.delete(k)
      }
    }
  }
  const base = new T.Mesh(
    new T.PlaneGeometry(1400, 1400),
    new T.MeshBasicMaterial({ color: 0x94a268 })
  )
  base.rotation.x = -Math.PI / 2
  scene.add(base)
  function streetSign(x, z, a, n) {
    let post = group(scene, x, 0, z)
    box(post, 0x3d5357, 0, 1.85, 0, 0.1, 3.7, 0.1)
    board(post, n, 0, 3.24, 0, a, 3.8, 0.875)
  }
  streetSign(-50, -27, -1.2, 'PLAZA DEL HIERRO')
  streetSign(-9, -43, -1.2, 'LA LLOVIZNA')
  streetSign(-4, -58, 0.35, 'CALLE CUCHIVERO')
  // Planters, benches and paths at the edge of Plaza del Hierro.
  const gardens = group(scene, -42, 0, -29)
  gardens.rotation.y = 0.345
  for (let i = 0; i < 6; i++) {
    const x = i * 5.2
    box(gardens, 0xe8d7ba, x, 0.22, 1, 4.96, 0.46, 1.27)
    piece(gardens, oval, 0x3c8a40, x, 0.62, 1, 2.42, 0.47, 0.65)
    for (let f = 0; f < 9; f++)
      piece(
        gardens,
        smallOval,
        [0xf87164, 0xffbf43, 0xec4273][f % 3],
        x - 1.9 + f * 0.48,
        0.89 + 0.1 * sin(f * 3),
        0.61 + 0.06 * cos(f),
        0.19,
        0.155,
        0.162
      )
    let bench = group(gardens, x, 0, 3.35)
    for (let j = 0; j < 3; j++) {
      box(bench, 0xb66931, 0, 0.48, j * 0.16, 2.3, 0.08, 0.147)
      box(bench, 0xbe783c, 0, 0.63 + j * 0.15, 0.42, 2.3, 0.13, 0.055)
    }
    for (let s of [-1, 1]) box(bench, 0x243e46, 0.85 * s, 0.263, 0.16, 0.105, 0.516, 0.412)
  }
  // Plaza gardens and the silver stars over the fountain.
  let plaza = group(scene, -52, 0, 53)
  piece(plaza, cylinder, 0xb09274, 0, 0.23, 0, 9, 0.48, 9)
  piece(plaza, cylinder, 0x3bc5d7, 0, 0.49, 0, 8.5, 0.08, 8.5)
  for (let i = 0; i < 7; i++) {
    let a = (TAU * i) / 7,
      x = cos(a) * 4,
      z = sin(a) * 4,
      y = 3 + (i % 3)
    box(plaza, 0xbac6c5, x, y / 2, z, 0.1, y, 0.1)
    let sh = new T.Shape()
    for (let j = 0; j < 10; j++) {
      let r = j % 2 ? 0.4 : 0.95
      sh.lineTo(sin((j * TAU) / 10) * r, cos((j * TAU) / 10) * r)
    }
    let star = new T.Mesh(
      new T.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }),
      mat(0xe1e7ea)
    )
    star.position.set(x, y, z)
    star.rotation.y = a
    plaza.add(star)
  }
  // Tri-color flag at the plaza.
  let flag = group(scene, -34, 0, -25)
  box(flag, 0x465f62, 0, 5, 0, 0.12, 10, 0.12)
  flag.rotation.y = -1.18
  ;[0xffcb15, 0x214cb7, 0xea372c].forEach((col, i) =>
    box(flag, col, 1.91, 9.45 - 0.78 * i, 0, 3.8, 0.79, 0.05)
  )
  for (let i = 0; i < 8; i++)
    box(flag, 0xffffff, 1.18 + i * 0.214, 8.58 + 0.24 * sin(i * 0.45), 0.031, 0.09, 0.09, 0.02)
  const models = createLandmarkModels(T, scene, batch, solid, texture, board, surfaces.shops)
  // Market awnings and hand-painted shop signs.
  const feria = group(scene, -3097, 0, 2241)
  feria.rotation.y = 0.19
  for (let i = 0; i < 6; i++) {
    let x = i * 5.4
    let col = [0xd6492e, 0xeaa534, 0x2a9682][i % 3]
    for (let side of [-1, 1]) box(feria, 0x453c2f, x + side * 2.32, 1.42, 0, 0.1, 2.84, 0.1)
    box(feria, col, x, 2.94, 0, 5.2, 0.26, 3.1).rotation.x = 0.08
    box(feria, 0xb08052, x, 0.49, 0, 4.64, 0.98, 1.5)
    board(
      feria,
      ['AREPAS', 'FRUTAS', 'EMPANADAS', 'JUGOS', 'CAFÉ', 'VERDURAS'][i],
      x,
      2.56,
      -1.56,
      Math.PI,
      4.78,
      0.73,
      '#13595a'
    )
  }
  streetSign(-3119, 2217, 0.2, 'MERCADO DE UNARE')
  let march = group(scene, -58, 0, -21)
  for (let i = 0; i < 7; i++) {
    let part = person([0xe2654e, 0x39949b, 0xe4ae37][i % 3], 0xad6943, false)
    march.add(part)
    part.position.set(i * 1.53, 0, (i % 2) * 1.4 - i * 0.54)
    part.rotation.y = 1.18
    if (i % 3 === 0) {
      box(part, 0x986741, 0, 1.7, -0.25, 0.044, 1.73, 0.044)
      board(
        part,
        ['¡LUZ YA!', '¡AGUA!', '¡BASTA!'][i / 3],
        0,
        2.5,
        -0.25,
        Math.PI,
        1.55,
        0.59,
        '#ffefbc',
        '#36261e'
      )
    }
  }
  // Consolidate each car and rigid body section into one vertex-colored mesh.
  const smooth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  function mergeRigid(parent) {
    for (let obj of [...parent.children]) if (obj.isGroup) mergeRigid(obj)
    let chunks = parent.children.filter((o) => o.isMesh && o.material.isMeshLambertMaterial)
    if (chunks.length < 2) return
    let pos = [],
      color = [],
      normals = []
    for (let m of chunks) {
      m.updateMatrix()
      let nm = new T.Matrix3().getNormalMatrix(m.matrix)
      const attr = m.geometry.attributes.position,
        idx = m.geometry.index,
        vec = new T.Vector3()
      for (let i = 0; i < (idx ? idx.count : attr.count); i++) {
        vec.fromBufferAttribute(attr, idx ? idx.getX(i) : i).applyMatrix4(m.matrix)
        pos.push(vec.x, vec.y, vec.z)
        vec
          .fromBufferAttribute(m.geometry.attributes.normal, idx ? idx.getX(i) : i)
          .applyNormalMatrix(nm)
        normals.push(vec.x, vec.y, vec.z)
        color.push(m.material.color.r, m.material.color.g, m.material.color.b)
      }
      parent.remove(m)
    }
    let geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    const merged = new T.Mesh(geo, smooth)
    merged.castShadow = true
    parent.add(merged)
  }
  ;[parkedModel, distantCar, march, auto, avatar, plaza, flag, feria, gardens].forEach(mergeRigid)
  drawSimPortrait(T, renderer, avatar)
  function pool(model, capacity) {
    const mesh = new T.InstancedMesh(
      model.children[0].geometry,
      model === parkedModel ? paintFinish : smooth,
      capacity
    )
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Per-vehicle frustum tests below replace a stale aggregate bounding sphere.
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    return mesh
  }
  const nearCars = pool(parkedModel, 64),
    farCars = pool(distantCar, 512)
  const frustum = new T.Frustum(),
    transform = new T.Matrix4(),
    tint = new T.Color()
  const probe = new T.Sphere(new T.Vector3(), 12)
  const previous = { x: Infinity, z: Infinity, yaw: 0, aspect: 0 }
  const visible = []
  function updateParking(yaw) {
    const { x, z } = cam.position
    if (
      hyp(x - previous.x, z - previous.z) < 2.5 &&
      Math.abs(yaw - previous.yaw) < 0.04 &&
      cam.aspect === previous.aspect
    )
      return
    Object.assign(previous, { x, z, yaw, aspect: cam.aspect })
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      transform.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    )
    visible.length = 0
    for (const tile of cache.values())
      for (const bay of tile.bays) {
        const d = (bay.x - x) ** 2 + (bay.z - z) ** 2
        if (d > 300 ** 2) continue
        probe.center.set(bay.x, 0.8, bay.z)
        if (frustum.intersectsSphere(probe)) visible.push({ bay, d })
      }
    nearCars.count = farCars.count = 0
    visible.sort((a, b) => a.d - b.d)
    for (const { bay, d } of visible) {
      const mesh = d < 60 ** 2 && nearCars.count < nearCars.instanceMatrix.count ? nearCars : farCars
      if (mesh.count === mesh.instanceMatrix.count) break
      transform.makeRotationY(-bay.angle).setPosition(bay.x, 0, bay.z)
      mesh.setMatrixAt(mesh.count, transform)
      mesh.setColorAt(mesh.count, tint.set(bay.color))
      mesh.count++
    }
    for (const mesh of [nearCars, farCars]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
  const avenues = createAvenues({
    T,
    scene,
    pool,
    parkedModel,
    distantCar,
    mergeRigid,
    profile,
    box,
    piece,
    tires,
    smallOval,
    shadeMat,
  })
  function citizens(p, yaw) {
    avenues(p, yaw, cam.aspect, elapsed)
    march.visible = protest(g)
    if (march.visible) {
      let i = tours[g.q],
        s = sites[i]
      if (!i) march.position.set(-51, 0, -22)
      else if (march.userData.stop !== i) {
        let r = roadAt(s[1], s[2], near(s[1], s[2], 240)[0], 5)
        if (isFinite(r.d))
          march.position.set(r.x + cos(r.a) * (r.w * 0.5 + 1), 0, r.z + sin(r.a) * (r.w * 0.5 + 1))
      }
      march.userData.stop = i
    }
  }
  function draw(dt, ms) {
    let p = target(),
      a = p.a + viewYaw,
      rad = driving ? 8.45 : 5.12
    stream(p)
    citizens(p, a)
    let cx = Math.round(p.x),
      cz = Math.round(p.z)
    sun.target.position.set(cx, 0, cz)
    sun.position.set(cx - 37, 67, cz + 31)
    shadowPlane.position.set(cx, 0.017, cz)
    if (fps < 33 && sun.castShadow && ms > 4000) {
      sun.castShadow = false
      shadowPlane.visible = false
    }
    avatar.visible = !driving && !eyeLevel
    avatar.position.set(player.x, 0, player.z)
    avatar.rotation.y = -player.a
    avatar.animate(walkTime * 2.31, speed ? (Math.abs(speed) > 4 ? 1.28 : 0.81) : 0)
    auto.position.set(car.x, 0, car.z)
    auto.rotation.y = -car.a
    let sx = sin(a),
      sz = -cos(a)
    for (let t = 1; t < rad; t += 0.7) {
      let x = p.x - sx * t,
        z = p.z - sz * t
      if (cell(x, z)[1].some((b) => touches(x, z, b.b) && inside(x, z, b[2]))) {
        rad = Math.max(t - 0.48, 1.25)
        break
      }
    }
    cam.position.set(p.x - sx * rad, driving ? 3.48 : 2.38, p.z - sz * rad)
    cam.lookAt(p.x + sx * 3.5, driving ? 0.98 : 1.34, p.z + sz * 3.5)
    if (!driving && eyeLevel) {
      const bob = moving ? 0.026 * sin(walkTime * 3.7) : 0
      cam.position.set(p.x, 1.69 + bob, p.z)
      cam.lookAt(p.x + sx, cam.position.y + Math.tan(viewPitch + 0.035), p.z + sz)
    }
    updateParking(a)
    sky.position.copy(cam.position)
    base.position.set(p.x, -0.18, p.z)
    if (ms > stamp + 4000) {
      stamp = ms
      let before = quality
      if (fps < 36) quality = Math.max(0.62, quality - 0.12)
      else if (fps > 56) quality = Math.min(1, quality + 0.06)
      if (before !== quality) resize()
    }
    renderer.render(scene, cam)
  }
  const aerial = createAerial({ T, renderer, batch, solid, surfaces, texture, models })
  function capture() {
    if (full && inFlight()) aerial.render()
    else renderer.render(scene, cam)
    return renderer.domElement
  }
  return {
    draw,
    resize,
    aerial,
    capture,
    metrics: () => ({
      tiles: cache.size,
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  }
}
