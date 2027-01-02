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
  gradeColours(T, renderer)
  // Each check is a blocking round trip to the graphics process, several per
  // program. Keep them for development, where a broken shader must be loud.
  renderer.debug.checkShaderErrors = !$('startup')?.hasAttribute('data-web')
  // Phones keep the smaller ground sheets and shadow map.
  const roomy = matchMedia('(pointer: fine)').matches && innerWidth >= 900
  const sheet = roomy ? 1024 : 768
  let quality = 1,
    stamp = 0,
    drawn = 0,
    slowSpells = 0
  // Checked every four seconds on the street. Give up resolution first and
  // shadows if that was not enough. Resolution returns step by step, but shadows
  // stay off so a borderline device does not flicker between the two.
  function adaptQuality(ms) {
    // Blocks are still streaming in just after arriving from the map.
    if (ms - drawn > 500) stamp = ms
    drawn = ms
    if (ms < stamp + 4000) return
    stamp = ms
    const before = quality
    if (fps < 28) quality = Math.max(0.62, quality - 0.12)
    else if (fps > 56) quality = Math.min(1, quality + 0.06)
    slowSpells = fps < 27 ? slowSpells + 1 : 0
    if (slowSpells === 2) {
      sun.castShadow = false
      shadowPlane.visible = false
    }
    if (before !== quality) resize()
  }
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.5, Math.sqrt(2050000 / (innerWidth * innerHeight))) *
        (full && inFlight() ? 1 : quality)
    )
    renderer.setSize(innerWidth, innerHeight, false)
  }
  scene.fog = new T.Fog(0xcbdae1, 190, 393)
  const hemi = new T.HemisphereLight(0xe4efff, 0xe8d9c9, 1.92),
    sun = new T.DirectionalLight(0xfff0d9, 3.65)
  sun.position.set(-55, 92, 42)
  scene.add(hemi, sun, sun.target)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(roomy ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -51, right: 51, top: 51, bottom: -51, near: 1, far: 193 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00016
  sun.shadow.normalBias = 0.061
  const shadowPlane = new T.Mesh(
    new T.PlaneGeometry(114, 114),
    new T.ShadowMaterial({ opacity: 0.54, color: 0x0a1e2d })
  )
  // Let the dynamic shadows settle into the baked tree and roof silhouettes
  // before the edges of the light frustum. Keep the light centre on full metres.
  shadowPlane.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 footprint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfootprint=position.xy;'
      )
    shader.fragmentShader =
      'varying vec2 footprint;\n' +
      shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.a*=1.-smoothstep(35.,50.,length(footprint));\n#include <tonemapping_fragment>'
      )
  }
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.receiveShadow = true
  scene.add(shadowPlane)
  const density = cloudDensity(T)
  const skyTexture = surfaceImage(T, 'sky')
  const sky = new T.Mesh(
    new T.SphereGeometry(510, 48, 32),
    new T.MeshBasicMaterial({ map: skyTexture, side: T.BackSide, depthWrite: false, fog: false })
  )
  sky.material.onBeforeCompile = (shader) => {
    skyLighting(shader, density)
    shader.vertexShader =
      'varying vec3 skyRay;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nskyRay=mat3(modelMatrix)*position;'
      )
    shader.fragmentShader = 'varying vec3 skyRay;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float altitude=smoothstep(.486,.676,vMapUv.y);
      float cloud=smoothstep(.28,.79,diffuseColor.r);
      vec3 tropical=mix(vec3(.65,.8,.92),vec3(.035,.246,.648),altitude);
      diffuseColor.rgb=mix(tropical,diffuseColor.rgb*vec3(1.55,1.62,1.52),.36+cloud*.59);
      vec3 ray=normalize(skyRay);
      float clouds=cloudCover(ray);
      vec3 bank=mix(vec3(.45,.548,.68),vec3(1.,.976,.938),clouds);
      diffuseColor.rgb=mix(diffuseColor.rgb,bank,.94*clouds);
      // Warm haze and a soft disc around the light used by the shadows.
      float glare=max(0.,dot(ray,vec3(-.448,.81,.379)));
      diffuseColor.rgb+=vec3(1.,.86,.62)*(.1*pow(glare,5.)+.3*pow(glare,48.)+2.*smoothstep(.9992,.9997,glare));
      `
    )
  }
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
    return canvasTexture(c)
  }
  function canvasTexture(canvas) {
    const t = new T.CanvasTexture(canvas)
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
    m.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor*=texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));'
      )
    }
    m.position.set(x, y, z)
    m.rotation.y = a
    parent.add(m)
    return m
  }
  const shadeMat = new T.MeshBasicMaterial({
    color: 0x192b40,
    transparent: true,
    opacity: 0.72,
    map: texture(64, 64, (c) => {
      const edge = c.createRadialGradient(32, 32, 6, 32, 32, 32)
      edge.addColorStop(0, '#ffffff')
      edge.addColorStop(0.48, '#ffffffbc')
      edge.addColorStop(1, '#ffffff00')
      c.fillStyle = edge
      c.fillRect(0, 0, 64, 64)
    }),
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
  function person(color = 0x1976bc, skin = 0xb6734c, detail = true, outfit) {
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
      if (!outfit)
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
    outfit?.(body, limbs)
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
  const tires = new T.CylinderGeometry(1, 1, 1, 18),
    arches = new T.TorusGeometry(1.17, 0.055, 4, 14, Math.PI)
  const garage = { T, profile, piece, box, tires, arches, smallOval }
  const avatar = person(),
    auto = group(scene)
  const sedan = buildVehicle(garage, 1, 0x963729, true)
  auto.add(sedan)
  shade(auto, 1.67, 3.34)
  const createPlates = fleetPlates(T, scene, texture)
  const parkingPlates = createPlates(64)
  const plateMat = new T.MeshBasicMaterial({ map: plateTexture(texture) })
  for (const end of [-1, 1]) {
    const plate = new T.Mesh(new T.PlaneGeometry(plateWidth, plateHeight), plateMat)
    plate.position.set(0, end > 0 ? 0.69 : 0.695, end * (bodyTypes[1].length / 2 + 0.052))
    if (end < 0) plate.rotation.y = Math.PI
    auto.add(plate)
  }
  onSurface('terrain', sampleCover)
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
  // Wear and patches in thermoplastic road markings. Sample in world
  // metres so stripes do not change when the street tile is evicted.
  paintMat.onBeforeCompile = (shader) => {
    shader.uniforms.wear = { value: grit }
    shader.vertexShader =
      'varying vec2 roadXY;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nroadXY=(modelMatrix*vec4(position,1.)).xz+position.y*vec2(.8,1.7);'
      )
    shader.fragmentShader =
      'uniform sampler2D wear;varying vec2 roadXY;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float abrasion=texture2D(wear,roadXY*.29).r;
      float roadWear=texture2D(wear,roadXY*.039).r;
      diffuseColor.rgb*=.37+.56*smoothstep(.16,.77,abrasion+.42*(roadWear-.5));
      if(abrasion+.4*roadWear<.4) discard;`
      )
  }
  const walls = surfaces.wall
  const solid = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  })
  const skylight = createSkylight(T, renderer, scene)
  const linear = linearPalette(T)
  function batch(par, material) {
    const buffer = meshBuffer(T, linear),
      trunks = [],
      { tri } = buffer
    function quad(a, b, c, d, col, w = 1, h = 1) {
      const start = [0, 0],
        end = [w, h]
      tri(a, b, c, col, start, [w, 0], end)
      tri(a, c, d, col, start, end, [0, h])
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
      const geo = buffer.geometry()
      if (!geo) return
      // The owner may still be moved into place, so read its position later.
      if (trunks.length) planted.push([par, trunks])
      let mesh = new T.Mesh(geo, material)
      mesh.receiveShadow = material.isMeshLambertMaterial === true
      mesh.castShadow = mesh.receiveShadow || material === surfaces.foliage
      if (skylight && (mesh.receiveShadow || material.userData.skylight)) {
        mesh.layers.enable(1)
        skylight.receive(material)
      }
      par.add(mesh)
      return mesh
    }
    return { tri, quad, pole, finish, trunks }
  }
  const planted = [],
    rootPoint = new T.Vector3()
  function rootTrees() {
    for (const [owner, list] of planted.splice(0)) {
      owner.updateWorldMatrix(true, false)
      for (const [x, z, h] of list) {
        rootPoint.set(x, 0, z).applyMatrix4(owner.matrixWorld)
        addTrunk(rootPoint.x, rootPoint.z, h)
      }
    }
  }

  // Sky variation on glazed panels without another render target.
  const reflectedTowers = surfaceImage(T, 'towers')
  const homes = apartmentWindows(T, texture)
  solid.onBeforeCompile = (shader) => {
    shader.fragmentShader = '#define STREET_FINISH 1\n' + shader.fragmentShader
    districtFinish(shader)
    skyLighting(shader, density)
    shader.uniforms.reflection = { value: reflectedTowers }
    shader.uniforms.reflectedSky = { value: skyTexture }
    // One reused mipmapped texture for street-scale concrete and paint wear.
    shader.uniforms.patina = { value: grit }
    shader.uniforms.homes = { value: homes }
    shader.vertexShader =
      'varying vec3 localSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalSurface=position;'
      )
    shader.fragmentShader =
      'varying vec3 localSurface;uniform sampler2D patina, homes;\n' + shader.fragmentShader
    shader.fragmentShader = 'uniform sampler2D reflection, reflectedSky;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      bool residential=facadeUV.x < -2816. && facadeUV.x > -3072.;
      bool curtain=facadeUV.x < -768. && facadeUV.x > -1024.;
      if(curtain || residential || (facadeUV.x > -2048. && diffuseColor.b>diffuseColor.r*1.68 && diffuseColor.b>.055 && diffuseColor.b>diffuseColor.g*1.18)){
        vec3 skyDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float horizon=smoothstep(-.15,.21,skyDir.y);
        vec3 frameLight=outgoingLight;
        vec2 streetUV=vec2(abs(fract((skyDir.x-skyDir.z)*1.23)*2.-1.),clamp(.5+skyDir.y*.99,.19,.88));
        vec3 street=texture2D(reflection,streetUV).rgb;
        vec3 environment=street*vec3(.36,.39,.41)+vec3(.076,.145,.209)*horizon;
        float fresnel=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        float pane=mix(.142,.94,smoothstep(.031,.19,diffuseColor.g));
        if(curtain){
          // Keep the tint of smoked and bronze panes under the sky reflection.
          float cloud=cloudCover(skyDir);
          vec3 tint=normalize(max(vColor.rgb,vec3(.006)));
          environment=(environment+vec3(.26,.212,.162)*cloud)*(.46+.91*tint);
          pane=mix(.235,.83,smoothstep(.024,.21,vColor.g));
        }
        if(residential) pane=.125+.14*horizon;
        outgoingLight=outgoingLight*.69+environment*(.68+fresnel)*pane;
        if(facadeUV.x < -1792. && facadeUV.x > -2048.){
          vec3 bright=vec3(.32,.53,.88)*smoothstep(.03,.76,skyDir.y);
          float shine=pow(max(0.,dot(skyDir,normalize(vec3(-.4,.79,-.46)))),7.);
          // Reuse the skydome for the curved glass bays. Its cylindrically
          // mapped clouds move across the facets as the player walks.
          float azimuth=atan(skyDir.z,skyDir.x)+${sky.rotation.y};
          vec2 skyUV=vec2(fract(.5-azimuth*.159155),.5+asin(clamp(skyDir.y,-1.,1.))*.31831);
          vec3 clouds=texture2D(reflectedSky,skyUV).rgb;
          float head=1.-.42*smoothstep(.81,1.,fract(facadeUV.y));
          outgoingLight=(diffuseColor.rgb*.32+bright*(.24+.42*abs(skyDir.x))+environment*.29+vec3(.16,.23,.28)*shine+clouds*vec3(.29,.33,.42))*head;
        }
        outgoingLight=mix(outgoingLight,frameLight,frameCoverage);
      }
      float proximity=1.-smoothstep(32.,102.,length(vViewPosition));
      if (proximity>0.) {
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec2 wallCoord=abs(n.y)>.75 ? localSurface.xz
          : vec2(dot(localSurface.xz,vec2(n.z,-n.x)),localSurface.y);
        float rain=texture2D(patina,wallCoord*vec2(.25,.026)).r-.5;
        float grain=texture2D(patina,wallCoord*.65).r-.5;
        float base=1.-smoothstep(.0,1.27,localSurface.y+.44*rain);
        float streak=abs(n.y)>.75 ? .39 : .56;
        float patinaMix=1.+grain*.26+rain*streak-base*(.40+.38*rain);
        outgoingLight*=mix(1.,patinaMix,proximity*(curtain?.22:1.));
      }
      if(facadeUV.x < -2560. && facadeUV.x > -2816.){
        // Narrow pools at the base of the Rosa Bela piers. Baking the cone
        // profile into their UVs avoids a shadow map per ground fixture.
        float side=abs(fract(-facadeUV.x)-.5);
        float beam=(1.-smoothstep(.01,.58,facadeUV.y))*
                   (1.-smoothstep(.04,.28+.5*facadeUV.y,side));
        outgoingLight+=vec3(.08,.47,.65)*beam;
      }
      #include <opaque_fragment>
    `
    )
  }
  const patrolCar = buildPatrol(garage)
  const fleet = bodyTypes.map((_, type) => buildVehicle(garage, type))
  // Analytic skyline reflections need no secondary cameras or cube maps.
  const paintFinish = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 37,
    specular: 0x586268,
  })
  paintFinish.onBeforeCompile = (shader) => {
    shader.uniforms.skylineStrip = { value: reflectedTowers }
    shader.vertexShader =
      'varying vec3 coachwork;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
      coachwork=vec3(uv.x, position.y, uv.y);
      if(min(color.r,min(color.g,color.b))<.996)vColor.xyz=color.xyz;
    `
      )
    shader.fragmentShader =
      'uniform sampler2D skylineStrip;varying vec3 coachwork;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec3 env=mix(vec3(.035,.055,.062),vec3(.54,.71,.82),smoothstep(.05,.21,r.y));
      outgoingLight+=env*.24*rim;
      // Use the glass plane itself rather than the interpolated roof normal.
      vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      // A darker rocker panel and a reflected tree line give the clear
      // coat its shape. Wheel spokes use axle-local coordinates so they
      // stay attached to each parked car without extra mesh instances.
      float h=coachwork.y;
      float belt=smoothstep(.29,.74,h);
      float road=smoothstep(-.14,.18,r.y-.05*sin(r.x*22.));
      outgoingLight*=mix(.51,1.,belt)*(.77+.24*road);
      outgoingLight+=env*(.059*road*belt);
      if(coachwork.x>2.5) {
        float t=coachwork.x-3.;
        vec3 ray=reflect(-normalize(vViewPosition),face);
        vec3 refl=inverseTransformDirection(ray,viewMatrix);
        // A slightly curved window moves the reflected roofline across the
        // pane. Reuse the mural of buildings already bound for shop glass.
        float u=.9*refl.x-.78*refl.z+coachwork.z*.047;
        vec2 panel=vec2(.04+.88*abs(2.*fract(u)-1.),clamp(.39+.65*refl.y+.27*(t-.6),.345,.775));
        vec3 street=texture2D(skylineStrip,panel).rgb;
        float sky=smoothstep(.37,.84,panel.y);
        vec3 pane=vec3(.006,.012,.017)+street*vec3(.19,.24,.27)+vec3(.026,.049,.065)*sky;
        float edging=smoothstep(.01,.09,min(t,1.-t));
        float fresnel=1.-abs(dot(normalize(vViewPosition),face));
        outgoingLight=mix(vec3(.009,.013,.014),pane*(.73+.51*fresnel+.21*t),edging);
      }
      if(coachwork.x < 1.1 && length(vViewPosition)<36.){
        float wheel=length(coachwork.xz);
        if(wheel>.16 && wheel<.93) {
          float spoke=smoothstep(-.16,.45,cos(6.*atan(coachwork.z,coachwork.x)));
          float metal=max(spoke,smoothstep(.74,.88,wheel));
          outgoingLight=mix(outgoingLight,vec3(.035,.041,.049)+outgoingLight*metal,1.-smoothstep(21.,36.,length(vViewPosition)));
        }
      }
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
    for (const { x, z, angle, curb } of bays) {
      c.save()
      c.translate(x, z)
      c.rotate(angle)
      if (curb) {
        c.fillStyle = '#665e55'
        c.fillRect(-1.34, -2.89, 2.68, 5.78)
        c.fillStyle = '#dfc9a591'
        for (const end of [-2.79, 2.69]) c.fillRect(-1.19, end, 2.38, 0.104)
        c.restore()
        continue
      }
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
    const crowns = []
    function crownRoom(x, z, roads) {
      let room = 6.6
      for (const o of crowns) room = Math.min(room, hyp(o.x - x, o.z - z) - o.r * 0.7)
      for (const road of roads) {
        if (road[1] < 4) continue
        const { d, w } = roadAt(x, z, [road])
        // Branches may reach over the kerb but not into the lanes. Keep the
        // trunk itself off the line people walk along.
        if (d < w / 2 + 2.3) return 0
        room = Math.min(room, d - w / 2 + 0.9)
      }
      while (room > 1.4 && blocked(x, z, room * 0.86)) room -= 0.5
      return room
    }
    const bays = parkedCars(data[2], x0, z0, tile)
    const nearMall = x0 >= -960 && x0 < 480 && z0 >= -480 && z0 < 640
    let tx = texture(sheet, sheet, (c) => {
      let s = sheet / tile
      c.fillStyle = '#819446'
      c.fillRect(0, 0, sheet, sheet)
      c.scale(s, s)
      c.translate(-x0, -z0)
      // Preserve the transition from red laterite to grass in undeveloped lots.
      // All masks are under the street and sidewalk passes.
      for (let u = 0; u < tile; u += 20)
        for (let v = 0; v < tile; v += 20) {
          const x = x0 + u + 10,
            z = z0 + v + 10
          const cover = coverAt(x, z)
          if (!cover) continue
          const gradient = c.createRadialGradient(x, z, 2, x, z, 21)
          gradient.addColorStop(
            0,
            cover === 2 ? '#af734ce0' : cover === 1 ? '#3f682abe' : '#bdab86b0'
          )
          gradient.addColorStop(
            1,
            cover === 2 ? '#af734c00' : cover === 1 ? '#3f682a00' : '#bdab8600'
          )
          c.fillStyle = gradient
          c.fillRect(x - 21, z - 21, 42, 42)
        }
      paint(c, data, s, true)
      if (nearMall) paintAvenues(c, data[0], x0, z0)
      paintGrounds(c, x0, z0, tile)
      paintRepairs(c, x0, z0, data[0])
      paintParking(c, bays)
      paintStreetscape(c, data, x0, z0, tile, d, signs, leaves)
      streetLife.paintHoles(c, x0, z0)
      c.fillStyle = '#ffffff13'
      for (let k = 1; k < 2600; k++)
        c.fillRect(x0 + ((k * 3.38) % 160), z0 + ((k * k * 1.91) % 160), 0.28, 0.21)
      c.fillStyle = '#13243663'
      c.beginPath()
      for (let block of data[1]) {
        const [h, , p] = block
        c.moveTo(p[0] + h * 0.54, p[1] - h * 0.41)
        for (let b = 2; b < p.length; b += 2) c.lineTo(p[b] + h * 0.54, p[b + 1] - h * 0.41)
        if (!ownsBlock(block, x0, z0, tile)) continue
        buildBlock(block, x0, z0, { walls: w, solid: d, shops, signs, leaves }, true)
        const site = facadeSites.get(block)
        if (skylineTowers.has(site)) drawTowerFront(site, x0, z0, d, leaves, signs)
      }
      drawFrontageTrees(c, leaves, x0, z0)
      c.fill()
      for (let k = 0; k < 146; k++) {
        let x = x0 + rand() * tile,
          z = z0 + rand() * tile,
          rd = roadAt(x, z, data[0])
        if (
          palmarApron(x, z) ||
          clearApproach(x, z) ||
          outdoorField(x, z) ||
          rd.d < rd.w / 2 + 1.7 ||
          curbOccupied(x, z, 0.71) ||
          blocked(x, z, 0.5)
        )
          continue
        if (rd.name === 'Autopista Guayana' && rd.d < rd.w / 2 + 8) continue
        if (data[2].some(([k, p]) => (k === 2 || k === 3 || k === 4) && inside(x, z, p))) continue
        let close = rd.d < rd.w / 2 + 7
        if (!close && rand() < (nearMall ? 0.77 : 0.61)) continue

        if (
          (x > 3505 && x < 3616 && Math.abs(z + 1841) < 22) ||
          (x > 1890 && x < 1952 && Math.abs(z + 448) < 10) ||
          (Math.abs(x + 799) < 13 && z < 307 && z > 122)
        )
          continue
        const boulevard = nearMall && commercialDistrict(x, z)
        if (close && !boulevard && coverAt(x, z) !== 1 && rand() < 0.42) continue
        let tall = close && rand() > (boulevard ? 0.36 : 0.89)
        let height = tall ? 6 + rand() * 5 : 7.5 + rand() * 5
        // Fit the crown between the walls, the kerb and its neighbours.
        // Where a broad tree would cut into one of them, use a slim palm.
        const room = crownRoom(x, z, data[0])
        if (!tall && room / 0.5 < 5.5) tall = true
        height = Math.min(height, room / (tall ? 0.34 : 0.5))
        if (height < 4.4) continue
        crowns.push({ x, z, r: height * (tall ? 0.34 : 0.5) })
        plant(leaves, x - x0, z - z0, height, tall, rand() * 3)
        const roots = c.createRadialGradient(x, z, 0.12, x, z, tall ? 1.65 : 3.64)
        roots.addColorStop(0, '#0b1b24ae')
        roots.addColorStop(1, '#0b1b2400')
        c.fillStyle = roots
        c.fillRect(x - 4, z - 4, 8, 8)
        c.fillStyle = '#0d19285c'
        c.beginPath()
        c.ellipse(x + 3.8, z - 3.3, tall ? 4.4 : 6.2, tall ? 2.5 : 4.35, -0.65, 0, TAU)
        c.moveTo(x, z)
        c.lineTo(x + 0.23, z)
        c.lineTo(x + 3.4, z - 2.7)
        c.lineTo(x + 3.1, z - 2.7)
        c.fill()
      }
      for (let [name, width, bridge, p] of data[0]) {
        if (width < 7 || name === 'Autopista Guayana' || (bridge && name === 'Puente Caroní'))
          continue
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
              bahiaAccess(x, z) ||
              curbOccupied(x, z, 0.92) ||
              palmarApron(x, z) ||
              inLane(x, z, 0.35) ||
              inLane(x + dx, z + dz, 0.3)
            )
              continue
            d.pole(x - x0, 0, z - z0, 0.099, 6.25, 0x546575)
            d.pole(x - x0, 0, z - z0, 0.18, 0.52, 0xe4b53e)
            if (width >= 9 && !bridge)
              streetFurniture(d, x - x0, z - z0, dx, dz, Math.round(m + length), false)
            let a1 = x - x0,
              b1 = z - z0
            if (!bridge && width >= 8 && (nearMall || width >= 10)) {
              let px = x - dz * 2,
                pz = z + dx * 2
              if (
                !inLane(px, pz, 1) &&
                !blocked(px, pz) &&
                !curbOccupied(px, pz, 0.75) &&
                !outdoorField(px, pz) &&
                !clearApproach(px, pz)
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
    float soil=texture2D(grit,vMapUv*.92).r-.5;
    float mottling=texture2D(grit,vMapUv*3.).r-.5;
    vec3 albedo=diffuseColor.rgb;
    float isRoad=(1.-smoothstep(.01,.055,abs(albedo.r-albedo.g)+abs(albedo.g-albedo.b)))*(1.-smoothstep(.11,.22,albedo.g));
    vec3 scan=texture2D(tarmac,vMapUv*29.).rgb;
    diffuseColor.rgb*=1.+rough*.57+mottling*.45;
    diffuseColor.rgb*=mix(vec3(1.),clamp(scan*2.15,vec3(.49),vec3(1.9)),.28+.72*isRoad);
    float turf=smoothstep(.04,.14,albedo.g-albedo.r);
    vec3 grass=mix(vec3(.36,.52,.32),vec3(1.42,1.21,1.16),smoothstep(-.2,.2,soil+mottling*.39+rough*.22));
    diffuseColor.rgb*=mix(vec3(1.),grass*(1.+rough*.52),turf);
    diffuseColor.rgb+=isRoad*vec3(.028,.035,.039)*smoothstep(0.,.36,soil+rough*.44);
    // Sun-bleached asphalt is a warm mid grey, not black.
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.62,1.55,1.46),isRoad);
  `
        )
    }
    skylight?.receive(ground.material, true)
    skylight?.loaded(x0, z0, tile)
    ground.rotation.x = -Math.PI / 2
    ground.position.set(tile / 2, 0, tile / 2)
    root.add(ground)
    addStreetDetails(d, lanes, x0, z0, data[0])
    // Lane stripes are geometry, so they stay sharp up close without larger ground textures.
    // Positions shared by different carriageways are junctions. Leave the
    // mouth unpainted instead of crossing multiple centre-lines over it.
    const ends = new Map()
    const node = (p, i) => Math.round(p[i] * 10) * 1000000 + Math.round(p[i + 1] * 10)
    for (const [, width, , p] of data[0]) {
      if (width < 7) continue
      for (const i of [0, p.length - 2]) {
        const key = node(p, i)
        ends.set(key, (ends.get(key) || 0) + 1)
      }
    }
    for (let [name, width, bridge, p, oneWay] of data[0]) {
      if (bridge && name === 'Puente Caroní') continue
      if (width < 7 || unmarkedWays.has(p)) continue
      const motorway = name === 'Autopista Guayana'
      let offset = 0
      for (let a = 2; a < p.length; a += 2) {
        const x = p[a - 2] - x0,
          z = p[a - 1] - z0,
          L = hyp(p[a] - p[a - 2], p[a + 1] - p[a - 1])
        if (L < 0.01) continue
        const dx = (p[a] - p[a - 2]) / L,
          dz = (p[a + 1] - p[a - 1]) / L
        const vertex = (t, edge) => [x + dx * t - dz * edge, 0.011, z + dz * t + dx * edge]
        // Three through lanes along the Alcasa approach. Farther west the
        // outer strips taper to broad shoulders on the same carriageway.
        const middleX = (p[a] + p[a - 2]) * 0.5
        const alcasa = motorway && width >= 12 && middleX > -8900 && middleX < -7800
        const startGap = !motorway && a === 2 && ends.get(node(p, 0)) > 2 ? Math.min(9, L / 2) : 0
        const endGap =
          !motorway && a === p.length - 2 && ends.get(node(p, a)) > 2 ? Math.min(9, L / 2) : 0
        const edgeLine = motorway ? (alcasa ? 5.42 : 3.82) : width / 2 - 0.39
        if (L > 16 && width < 18) {
          let [px, , pz] = vertex(L / 2, 0)
          if (px >= 0 && px < tile && pz >= 0 && pz < tile) {
            for (let edge of [-edgeLine - 0.05, edgeLine - 0.05]) {
              lanes.quad(
                vertex(startGap + 0.1, edge),
                vertex(startGap + 0.1, edge + 0.1),
                vertex(L - endGap - 0.1, edge + 0.1),
                vertex(L - endGap - 0.1, edge),
                0xd2c7a4
              )
            }
            if (!motorway && (width >= 9 || (width >= 8 && oneWay))) {
              for (const side of [-1, 1]) {
                const edge = side * (width * 0.5 + 0.074)
                const edgePoint = (t, v, h) => {
                  const q = vertex(t, v)
                  q[1] = h
                  return q
                }
                const hue = width >= 10 || oneWay ? 0xe6ae37 : 0xcfc9b8
                for (const [from, to] of curbSpans(
                  p,
                  a,
                  edge,
                  Math.max(1, startGap),
                  L - Math.max(1, endGap)
                )) {
                  lanes.quad(
                    vertex(from, edge),
                    vertex(to, edge),
                    edgePoint(to, edge, 0.118),
                    edgePoint(from, edge, 0.118),
                    hue
                  )
                  lanes.quad(
                    edgePoint(from, edge, 0.118),
                    edgePoint(to, edge, 0.118),
                    edgePoint(to, edge + side * 0.22, 0.118),
                    edgePoint(from, edge + side * 0.22, 0.118),
                    hue
                  )
                }
              }
            }
          }
        }
        for (let start = -offset; start < L; start += 7) {
          let l = Math.max(startGap, start),
            h = Math.min(L - endGap, start + 3.27)
          if (l >= h) continue
          let [u, , v] = vertex((l + h) * 0.5, 0)
          if (u < 0 || v < 0 || u >= tile || v >= tile) continue
          if (alcasa || (oneWay && width >= 13 && !motorway))
            for (const e of alcasa ? [-1.8, 1.8] : [-width / 4, width / 4]) {
              lanes.quad(
                vertex(l, e - 0.061),
                vertex(h, e - 0.061),
                vertex(h, e + 0.061),
                vertex(l, e + 0.061),
                0xdfdece
              )
            }
          if (alcasa) continue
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
    streetDirectories(d, signs, x0, z0)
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
  const oversized = oversizedOwners(tile, 10000)
  // Builds at most `limit` missing tiles and reports whether the road ahead
  // still needs more.
  function stream(p, yaw = p.a, limit = Infinity) {
    let ix = Math.floor(p.x / tile),
      iz = Math.floor(p.z / tile),
      queue = []
    for (let i = ix - 2; i <= ix + 2; i++)
      for (let j = iz - 2; j <= iz + 2; j++) {
        let k = i * 10000 + j,
          dist = hyp((i + 0.5) * tile - p.x, (j + 0.5) * tile - p.z)
        if (dist < 396 && !cache.has(k)) queue.push([dist, k, i, j])
      }
    for (const [key, a] of oversized) {
      const d = footprintDistance(p, a)
      if (d > scene.fog.far + 12 || cache.has(key)) continue
      const existing = queue.find((item) => item[1] === key)
      if (existing) existing[0] = Math.min(existing[0], d)
      else queue.push([d, key, a.i, a.j])
    }
    // Keep the roadway under traffic in the same frame, even when a slow
    // device skips several frames or the driver resumes at a new location.
    const sx = sin(yaw),
      sz = -cos(yaw)
    for (const item of queue) {
      const [distance, , i, j] = item
      const dx = (i + 0.5) * tile - p.x,
        dz = (j + 0.5) * tile - p.z
      const forward = Math.min(200, Math.max(0, dx * sx + dz * sz))
      item[4] = distance <= 125 || hyp(dx - sx * forward, dz - sz * forward) < 125
    }
    queue.sort((a, b) => Number(b[4]) - Number(a[4]) || a[0] - b[0])
    let count = 0
    const waiting = queue.filter((item) => item[4]).length > limit
    for (let [, k, i, j, urgent] of queue) {
      if (count >= limit || (count && !urgent)) break
      count++
      cache.set(k, makeTile(i, j))
      previous.x = Infinity
    }
    for (let [k, v] of cache) {
      let t = v.root.position
      // Use each mesh's actual bounds, since a mall can overhang its owning
      // tile by more than 100 metres. Cull only beyond the opaque fog.
      for (const child of v.root.children) {
        const geometry = child.geometry
        if (!geometry.boundingSphere) geometry.computeBoundingSphere()
        const { center, radius } = geometry.boundingSphere
        const dx = t.x + child.position.x + center.x - p.x,
          dz = t.z + child.position.z + center.z - p.z
        child.visible = dx * dx + dz * dz < (scene.fog.far + radius + 11) ** 2
      }
      if (
        hyp(t.x + 80 - p.x, t.z + 80 - p.z) > 490 &&
        (!oversized.has(k) || footprintDistance(p, oversized.get(k)) > 490)
      ) {
        v.dispose()
        cache.delete(k)
      }
    }
    return waiting
  }
  const base = new T.Mesh(
    new T.PlaneGeometry(1400, 1400),
    new T.MeshBasicMaterial({ color: 0x94a268 })
  )
  base.rotation.x = -Math.PI / 2
  scene.add(base)
  function streetSign(x, z, a, n) {
    let post = group(scene, x, 0, z)
    box(post, 0x3d5357, 0, 1.4, 0, 0.1, 2.8, 0.1)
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
  // Tri-color flag at the plaza.
  let flag = group(scene, -34, 0, -25)
  box(flag, 0x465f62, 0, 5, 0, 0.12, 10, 0.12)
  flag.rotation.y = -1.18
  ;[0xffcb15, 0x214cb7, 0xea372c].forEach((col, i) =>
    box(flag, col, 1.91, 9.45 - 0.78 * i, 0, 3.8, 0.79, 0.05)
  )
  for (let i = 0; i < 8; i++)
    box(flag, 0xffffff, 1.18 + i * 0.214, 8.58 + 0.24 * sin(i * 0.45), 0.031, 0.09, 0.09, 0.02)
  const models = createLandmarkModels(
    T,
    scene,
    batch,
    solid,
    texture,
    board,
    surfaces.shops,
    surfaces.foliage
  )
  const localModels = models.filter((m) => m.userData.siteRadius)
  const cascades = localModels.flatMap((m) => m.children.filter((child) => child.userData.cascade))
  const schoolModel = models.find((m) => m.name === 'Loyola')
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
  let march = group(scene, -1898, 0, 883)
  for (let i = 0; i < 7; i++) {
    let part = person([0xe2654e, 0x39949b, 0xe4ae37][i % 3], 0xad6943, false)
    march.add(part)
    part.position.set(i * 1.41, 0, (i % 2) * 0.89 + i * 0.72)
    part.rotation.y = 2.68
    if (i % 3 === 0) {
      box(part, 0x986741, 0, 1.7, -0.25, 0.044, 1.73, 0.044)
      board(
        part,
        ['¡REPUESTOS!', '¡MÁS RUTAS!', '¡TRANSPORTE!'][i / 3],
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
    // Only the near car meshes need the optional hub coordinates.
    const wheelUV = parent === sedan || parent === patrolCar || fleet.includes(parent) ? [] : null
    for (let m of chunks) {
      m.updateMatrix()
      let nm = new T.Matrix3().getNormalMatrix(m.matrix)
      const attr = m.geometry.attributes.position,
        idx = m.geometry.index,
        vec = new T.Vector3()
      for (let i = 0; i < (idx ? idx.count : attr.count); i++) {
        vec.fromBufferAttribute(attr, idx ? idx.getX(i) : i)
        if (wheelUV) {
          if (m.userData.rim) wheelUV.push(vec.x, vec.z)
          else if (m.userData.window) {
            const [lower, upper] = m.userData.window
            wheelUV.push(3 + (vec.y - lower) / (upper - lower), vec.z)
          } else wheelUV.push(2, 2)
        }
        vec.applyMatrix4(m.matrix)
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
    if (wheelUV) geo.setAttribute('uv', new T.Float32BufferAttribute(wheelUV, 2))
    const merged = new T.Mesh(geo, smooth)
    merged.castShadow = merged.receiveShadow = true
    parent.add(merged)
  }
  ;[...fleet, patrolCar, distantCar, march, auto, avatar, flag, feria, gardens].forEach(mergeRigid)
  sedan.children[0].material = paintFinish
  const riders = createRiders({
    T,
    scene,
    cam,
    auto,
    sedan,
    person,
    group,
    piece,
    oval,
    box,
    texture,
    mergeRigid,
  })
  const portrait = simPortrait(T, renderer, avatar)
  function pool(model, capacity) {
    const mesh = new T.InstancedMesh(
      model.children[0].geometry,
      fleet.includes(model) || model === patrolCar ? paintFinish : smooth,
      capacity
    )
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Three.js adds this on the first tint, which would select another program.
    // White leaves models that are never tinted, such as the buses, unchanged.
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3)
    // Per-vehicle frustum tests below replace a stale aggregate bounding sphere.
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    return mesh
  }
  const nearCars = fleet.map((model) => pool(model, 64)),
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
    for (const m of nearCars) m.count = 0
    farCars.count = 0
    parkingPlates.clear()
    let detailed = 0
    visible.sort((a, b) => a.d - b.d)
    for (const { bay, d } of visible) {
      const style = bay.style ?? fleetType(Math.round(bay.x * 13 + bay.z * 31))
      // The little nose-in forecourts are visible across wide roads. Reuse
      // the same 64-car pool and prioritize near traffic as before.
      const radius = bay.chapel ? (z < -380 && x > 1940 ? 85 : 26) : bay.curb ? 86 : 54
      const mesh = d < radius ** 2 && detailed < 64 ? nearCars[style] : farCars
      if (mesh !== farCars) {
        detailed++
        if (d < 32 ** 2)
          parkingPlates.put(bay.x, bay.z, -bay.angle, style, Math.round(bay.x * 327 + bay.z * 13))
      }
      if (mesh.count === mesh.instanceMatrix.count) break
      transform.makeRotationY(-bay.angle).setPosition(bay.x, 0, bay.z)
      mesh.setMatrixAt(mesh.count, transform)
      mesh.setColorAt(mesh.count, tint.set(bay.color))
      mesh.count++
    }
    parkingPlates.flush()
    for (const mesh of [...nearCars, farCars]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
  const ambientStart = scene.children.length
  const avenues = createAvenues({
    texture,
    plates: createPlates(54),
    T,
    scene,
    pool,
    fleet,
    patrolCar,
    distantCar,
    mergeRigid,
    profile,
    box,
    piece,
    tires,
    smallOval,
    shadeMat,
  })
  const ambient = scene.children.slice(ambientStart)
  function citizens(p, yaw, boarding) {
    march.visible = trafficPost.active
    avenues(p, yaw, cam.aspect, elapsed, march.visible, boarding)
  }
  let extraCalls = 0,
    extraFaces = 0
  // Keep the active landmark legible from either approach without placing
  // any new structures on the street. The marker follows the mall, not the HUD.
  let missionSign, signTarget
  function highlightStop(stop) {
    if (signTarget !== stop) {
      if (missionSign) {
        scene.remove(missionSign)
        missionSign.material.map.dispose()
        missionSign.material.dispose()
        missionSign.geometry.dispose()
        missionSign = null
      }
      signTarget = stop
      if (stop) {
        const [name, x, z] = stop
        missionSign = board(
          scene,
          name === 'Ciudad Traki Alta Vista' ? 'Ciudad Traki' : name,
          x,
          26,
          z,
          0,
          4,
          1,
          '#123052',
          '#ffdc5b'
        )
        missionSign.material.depthTest = missionSign.material.depthWrite = false
        missionSign.material.fog = false
        missionSign.material.transparent = true
        missionSign.renderOrder = 100
      }
    }
    if (!missionSign) return
    const d = cam.position.distanceTo(missionSign.position)
    missionSign.visible = d < 380
    missionSign.material.opacity = clamp((380 - d) / 80, 0, 1)
    missionSign.quaternion.copy(cam.quaternion)
    missionSign.scale.setScalar(d * Math.min(0.066, cam.aspect * 0.1))
  }
  // The same short strip of paint is instanced four times. Its outline
  // stays legible over both the dark asphalt and the white lane markings.
  const markSlope = new T.Matrix4()
  let routeMarks, markedPath
  function makeRouteMarks() {
    const paint = batch(
      new T.Group(),
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      })
    )
    for (const side of [-1, 1]) {
      const wing = (width, front, back, slant) => [
        [0, 0, front],
        [side * width, 0, front + slant],
        [side * width, 0, back + slant],
        [0, 0, back],
      ]
      const edge = wing(1.36, -2.06, -0.36, 2.27)
      const fill = wing(1.19, -1.74, -0.68, 1.986)
      paint.quad(...fill, 0x733bd4)
      for (let i = 0; i < 3; i++) paint.quad(edge[i], edge[i + 1], fill[i + 1], fill[i], 0xffffff)
    }
    const mark = paint.finish()
    const mesh = new T.InstancedMesh(mark.geometry, mark.material, 4)
    mesh.name = 'Ride route'
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  function guideRide(points, stop) {
    if (!points?.length || !stop || hyp(car.x - stop[1], car.z - stop[2]) <= stop[3]) {
      if (routeMarks) routeMarks.visible = false
      markedPath = null
      return
    }
    if (markedPath === points) return
    markedPath = points
    routeMarks ??= makeRouteMarks()
    routeMarks.count = 0
    // Count back from the destination so painted arrows stay fixed on the
    // road as the GPS updates. Skip the connector from the car to the road.
    const length = points.at(-1).d
    const spacing = 8,
      first = length - spacing * Math.floor((length - 7) / spacing)
    let segment = 1
    for (let i = 0; i < routeMarks.instanceMatrix.count; i++) {
      const d = first + i * spacing
      if (d > length - 2) break
      while (points[segment].d < d) segment++
      const a = points[segment - 1],
        b = points[segment]
      if (segment === 1 && points.length > 2) continue
      const gap = b.d - (a.d || 0)
      if (gap < 0.1) continue
      const dx = (b.x - a.x) / gap,
        dz = (b.z - a.z) / gap
      const x = b.x - dx * (b.d - d),
        z = b.z - dz * (b.d - d)
      if ((x - car.x) * sin(car.a) - (z - car.z) * cos(car.a) < 1.5) continue
      const road = roadAt(x, z, undefined, 4.8)
      if (road.d > road.w / 2 - 1.2 || blocked(x, z, 0.8)) continue
      const y = roadHeight(x, z),
        heading = atan2(-dx, -dz)
      transform.makeRotationY(heading)
      if (y) transform.multiply(markSlope.makeRotationX(bridgePitch(x, z, heading)))
      transform.setPosition(x, y + 0.025, z)
      routeMarks.setMatrixAt(routeMarks.count++, transform)
    }
    routeMarks.visible = routeMarks.count > 0
    routeMarks.instanceMatrix.needsUpdate = true
  }
  const marker = stickerMarker(T, scene)
  const chase = chaseCamera(matchMedia('(prefers-reduced-motion: reduce)').matches)
  function draw(dt, ms, stop, finale, ride, yummy = false) {
    let p = target(),
      a = p.a + viewYaw,
      rad = driving ? 7.43 : 5.12
    stream(p, a)
    const sway = chase(dt, driving && !finale ? car : null, speed)
    a -= sway.lag
    rad += sway.gap
    if (cam.fov !== sway.fov) {
      cam.fov = sway.fov
      cam.updateProjectionMatrix()
    }
    if (planted.length) rootTrees()
    // The campus fits inside a 205 m sphere. Skip its batches beyond opaque fog.
    if (schoolModel)
      schoolModel.visible = (p.x - 1971) ** 2 + (p.z + 446) ** 2 < (scene.fog.far + 205) ** 2
    for (const m of localModels) {
      const reach = scene.fog.far + m.userData.siteRadius
      m.visible = (p.x - m.position.x) ** 2 + (p.z - m.position.z) ** 2 < reach * reach
    }
    for (const m of cascades) if (m.parent.visible) m.material.map.offset.y = -ms * 0.00055
    let cx = Math.round(p.x + sin(a) * 13),
      cz = Math.round(p.z - cos(a) * 13)
    sun.target.position.set(cx, 0, cz)
    sun.position.set(cx - 52, 94, cz + 44)
    shadowPlane.position.set(cx, 0.017, cz)
    // A render target pass resets the Three.js counters. Include any
    // refresh in the frame metrics alongside the main colour pass.
    const refreshed = sun.castShadow && skylight?.update(p.x, p.z)
    extraCalls = refreshed ? renderer.info.render.calls : 0
    extraFaces = refreshed ? renderer.info.render.triangles : 0
    avatar.visible = !driving && !eyeLevel
    avatar.position.set(player.x, walkingHeight(player.x, player.z), player.z)
    avatar.rotation.y = -player.a
    avatar.animate(walkTime * 2.31, speed ? (Math.abs(speed) > 4 ? 1.28 : 0.81) : 0)
    const autoHeight = roadHeight(car.x, car.z)
    const bump = driving ? streetLife.bump(elapsed) : 0
    auto.position.set(car.x, autoHeight + Math.abs(bump), car.z)
    // The body leans away from the bend.
    auto.rotation.z = bump * 0.39 + (driving ? wheel * Math.min(Math.abs(speed), 20) * 0.0021 : 0)
    const pitch = autoHeight && car.x > 4204 ? bridgePitch(car.x, car.z, -car.a) : 0
    auto.rotation.order = 'YXZ'
    auto.rotation.x = pitch + (driving ? sway.pitch : 0)
    auto.rotation.y = -car.a - (driving ? slip : 0)
    let sx = sin(a),
      sz = -cos(a)
    if (!driving) {
      if (!eyeLevel) rad = walkingRadius(p, sx, sz)
    } else
      for (let t = 1; t < rad; t += 0.7) {
        let x = p.x - sx * t,
          z = p.z - sz * t
        if (cell(x, z)[1].some((b) => touches(x, z, b.b) && inside(x, z, b[2]))) {
          rad = Math.max(t - 1.42, 1.25)
          break
        }
      }
    const tight = driving ? 0 : clamp((4.6 - rad) / 3.9, 0, 1)
    cam.position.set(p.x - sx * rad, driving ? 2.87 : 2.38 - 0.78 * tight, p.z - sz * rad)
    cam.lookAt(
      p.x + sx * 3.5,
      (driving ? 0.98 : 1.34) + (Math.tan(viewPitch) - 0.24 * tight) * (rad + 3.5),
      p.z + sz * 3.5
    )
    if (driving && hoodView) {
      cam.position.set(p.x + sin(p.a) * 1.04, 1.42, p.z - cos(p.a) * 1.04)
      cam.lookAt(
        cam.position.x + sx,
        cam.position.y + Math.tan(viewPitch - 0.05 + pitch),
        cam.position.z + sz
      )
    }
    if (!driving && eyeLevel) {
      const bob = moving ? 0.026 * sin(walkTime * 3.7) : 0
      cam.position.set(p.x, 1.69 + bob, p.z)
      cam.lookAt(p.x + sx, cam.position.y + Math.tan(viewPitch + 0.035), p.z + sz)
    }
    auto.visible = !(driving && hoodView && Math.abs(viewYaw) > 0.95)
    cam.position.y += driving ? autoHeight + bump * 0.47 : walkingHeight(p.x, p.z)
    if (finale === 'menu') {
      cam.position.set(p.x + 65, 79, p.z + 93)
      cam.lookAt(p.x, 4, p.z)
    } else if (finale) {
      // A cutaway above the canopy keeps the last scene clear even if the
      // driver stopped next to a palm. The actual car stays parked.
      cam.position.set(-1310, 48, 286)
      cam.lookAt(-1310, 5, 437)
    }
    const cutaway = riders(ride, ms, yummy)
    if (cutaway != null) auto.visible = true
    citizens(p, cutaway ?? a, cutaway != null)
    updateParking(cutaway ?? a)
    highlightStop(stop)
    marker.place(finale ? null : album.next, ms)
    guideRide(driving && yummy && !finale && cutaway == null ? ride?.points : null, stop)
    surfaces.breeze.value = ms * 0.001
    surfaces.veil.value = driving ? (hoodView ? 1.2 : 7) : eyeLevel ? 0.9 : Math.max(1, rad - 0.4)
    sky.position.copy(cam.position)
    base.position.set(p.x, -0.18, p.z)
    adaptQuality(ms)
    renderer.render(scene, cam)
  }
  // A separate camera and two cars share the actual street scene, tile
  // cache, sky and materials. Neither race position enters the city save.
  let race
  function prepareSprint(route, padLane) {
    const root = group(scene)
    const driver = auto.clone()
    root.add(driver)
    const opponent = group(root)
    const coupe = buildVehicle(garage, 1, 0x126cff, true)
    mergeRigid(coupe)
    opponent.add(coupe)
    shade(opponent, 1.64, 3.1)
    const camera = cam.clone()
    const glow = new T.MeshBasicMaterial({ color: 0x38fcff, side: T.DoubleSide })
    const arrows = batch(root, glow)
    for (let n = 15; n * 3 < route.length; n += 26) {
      const p = route.pose(n * 3, padLane(n) * 0.62)
      const vertex = (x, z) => [
        p.x + x * cos(p.a) + z * sin(p.a),
        0.125,
        p.z + x * sin(p.a) - z * cos(p.a),
      ]
      for (const side of [-1, 1])
        for (const z of [-1, 0, 1])
          arrows.quad(
            vertex(0, z),
            vertex(0.8 * side, z - 0.55),
            vertex(0.8 * side, z - 0.2),
            vertex(0, z + 0.35),
            0xffffff
          )
    }
    arrows.finish()
    const end = route.pose(route.length)
    const goal = group(root, end.x, 0, end.z)
    goal.rotation.y = -end.a
    for (const x of [-4, 4]) box(goal, 0x171b30, x, 2.6, 0, 0.19, 5.2, 0.19)
    board(goal, 'META   /   LOEFLING', 0, 4.85, 0, 0, 8.4, 1, '#eaff38', '#11172d')
    return { root, driver, opponent, camera }
  }
  function sprint(route, distance, offset, rival, boost, padLane) {
    if (!race) race = prepareSprint(route, padLane)
    const { root, driver, opponent, camera } = race
    root.visible = driver.visible = true
    riders(null)
    guideRide(null)
    avatar.visible = auto.visible = march.visible = marker.mesh.visible = false
    for (const obj of ambient) obj.visible = false
    const p = route.pose(distance, offset)
    stream(p)
    for (const m of localModels)
      m.visible = hyp(p.x - m.position.x, p.z - m.position.z) < scene.fog.far + m.userData.siteRadius
    if (schoolModel) schoolModel.visible = false
    function place(model, pos) {
      model.position.set(pos.x, roadHeight(pos.x, pos.z), pos.z)
      model.rotation.y = -pos.a
    }
    place(driver, p)
    place(opponent, route.pose(rival, 1.55))
    const sx = sin(p.a),
      sz = -cos(p.a)
    camera.aspect = innerWidth / innerHeight
    camera.fov += ((boost ? 76 : 61) - camera.fov) * 0.12
    camera.updateProjectionMatrix()
    const back = camera.aspect < 0.85 ? 9 : 6.6
    camera.position.set(p.x - back * sx, 2.92, p.z - back * sz)
    camera.lookAt(p.x + 7 * sx, 1.12, p.z + 7 * sz)
    sky.position.copy(camera.position)
    base.position.set(p.x, -0.18, p.z)
    sun.target.position.set(p.x, 0, p.z)
    sun.position.set(p.x - 52, 94, p.z + 44)
    shadowPlane.position.set(p.x, 0.017, p.z)
    if (sun.castShadow) skylight?.update(p.x, p.z)
    renderer.render(scene, camera)
  }
  function endSprint() {
    if (race) race.root.visible = false
    for (const obj of ambient) obj.visible = true
    previous.x = Infinity
  }
  const aerial = createAerial({
    T,
    renderer,
    batch,
    solid,
    surfaces,
    texture,
    canvasTexture,
    models,
  })
  // One frame from a guide pose, cropped to a small canvas. The caller paints
  // the regular view straight after, so nothing flashes on screen.
  function picture({ x, z, tx, tz }, pitch, w, h) {
    const source = renderer.domElement,
      shape = source.width / source.height,
      crop = w / h
    const lens = new T.PerspectiveCamera(48, shape, 0.1, 610)
    // Keep the same field of view inside the crop on a tall or a wide screen.
    if (shape < crop)
      lens.fov = (360 / Math.PI) * Math.atan((Math.tan((24 * Math.PI) / 180) * crop) / shape)
    lens.updateProjectionMatrix()
    const heading = atan2(tx - x, z - tz),
      eye = walkingHeight(x, z) + 1.69
    lens.position.set(x, eye, z)
    lens.lookAt(x + sin(heading), eye + Math.tan(pitch + 0.06), z - cos(heading))
    const hidden = [auto, avatar, marker.mesh].filter((o) => o.visible)
    for (const o of hidden) o.visible = false
    sky.position.copy(lens.position)
    surfaces.veil.value = 0.9
    renderer.render(scene, lens)
    for (const o of hidden) o.visible = true
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const cw = Math.min(source.width, source.height * crop),
      ch = cw / crop
    canvas
      .getContext('2d')
      .drawImage(source, (source.width - cw) / 2, (source.height - ch) / 2, cw, ch, 0, 0, w, h)
    return canvas
  }
  function capture() {
    if (full && inFlight()) aerial.render()
    else renderer.render(scene, cam)
    return renderer.domElement
  }
  // Everything the first street frame needs, in steps of one tile or one frame.
  // See rehearsal.js. Each step leaves the map on the canvas.
  function* rehearse() {
    yield portrait.ready()
    portrait.draw()
    resize()
    aerial.render()
    yield
    // The player's own block supplies a mesh for every tile material.
    let more = stream(target(), target().a, 1)
    skylight?.prepare()
    yield linkScene(renderer, scene, cam)
    while (more) {
      more = stream(target(), target().a, 1)
      yield
    }
    // Shadow depth programs are private to Three.js. One clipped frame links
    // them and uploads the textures, then the map is painted over it.
    renderer.setScissor(0, 0, 1, 1)
    renderer.setScissorTest(true)
    draw(0, performance.now())
    renderer.setScissorTest(false)
    aerial.render()
  }
  return {
    draw,
    rehearse,
    picture,
    clearRiders() {
      riders(null)
      guideRide(null)
    },
    scene,
    sprint,
    endSprint,
    resize,
    aerial,
    capture,
    metrics: () => ({
      tiles: cache.size,
      draws: renderer.info.render.calls + extraCalls,
      skylightCalls: extraCalls,
      triangles: renderer.info.render.triangles + extraFaces,
    }),
  }
}
