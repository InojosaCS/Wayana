// Perspective projection shared by the camera, pointer picking and the label overlay.
// At city scale use a shallow north-up perspective to keep the pins legible.
const AERIAL_FOV = 34
// Keep the widest normal orbit to a neighbourhood-sized view on
// phones, ultrawide monitors and conventional landscape displays alike.
const cityScaleFloor = () => Math.max(innerWidth / 7600, innerHeight / 4200)
function minimumMapScale() {
  const normal = cityScaleFloor()
  return issueView ? Math.min(normal, issueScale) : normal
}
let azimuth = -0.34,
  inclination = 58
function inFlight() {
  return !!scene3d?.aerial
}
function flightLens() {
  const floor = cityScaleFloor()
  const t = clamp((zoomLevel - floor) / 0.185, 0, 1)
  const baseTilt = issueView ? 34 : 37
  const bearing = issueView ? issueBearing() : 0
  const pitch = ((baseTilt + (inclination - baseTilt) * t) * Math.PI) / 180,
    heading = bearing + (azimuth - bearing) * t
  const distance = innerHeight / (2 * zoomLevel * Math.tan((AERIAL_FOV * Math.PI) / 360))
  return { distance, heading, cp: cos(pitch), sp: sin(pitch), ca: cos(heading), sa: sin(heading) }
}
function flightProject(x, z, y = 0, lens = flightLens()) {
  const { distance, cp, sp, ca, sa } = lens
  const dx = x - centerX,
    dz = z - centerZ
  const side = ca * dx - sa * dz,
    depth = sa * dx + ca * dz
  const denominator = distance - depth * sp - y * cp
  if (denominator <= 0) return [-1e6, -1e6]
  const scale = (zoomLevel * distance) / denominator
  return [innerWidth / 2 + side * scale, innerHeight / 2 + (depth * cp - y * sp) * scale]
}
function flightPick(u, v, lens = flightLens()) {
  const { distance, cp, sp, ca, sa } = lens
  const d = (v - innerHeight / 2) / zoomLevel
  const depth = d / (cp + (d * sp) / distance)
  const side = ((u - innerWidth / 2) / zoomLevel) * (1 - (depth * sp) / distance)
  return [centerX + side * ca + depth * sa, centerZ - side * sa + depth * ca]
}
function setHeading(delta, tilt = 0) {
  azimuth += delta
  inclination = clamp(inclination + tilt, 15, 61)
  limitMap()
}
function flyTo(i) {
  const poi = tours3D[i]
  if (!full) showMap(true)
  normalMap()
  closeSearch()
  markPoint(sites[poi.site], poi.site, false)
  centerX = poi.x
  centerZ = poi.z
  azimuth = poi.yaw
  inclination = poi.tilt
  zoomLevel = poi.scale * Math.min(1.3, innerWidth / 650, innerHeight / 635)
  limitMap()
}
const AERIAL_TILE = 480,
  MAX_AERIAL_TILES = 36
function createAerial({ T, renderer, batch, solid, surfaces, texture, canvasTexture, models }) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(AERIAL_FOV, 1, 1, 50000)
  const sun = new T.DirectionalLight(0xfff4e1, 3.28)
  sun.position.set(-50, 76, 60)
  const daylight = new T.HemisphereLight(0xe1f5ff, 0x91b9e5, 1.81)
  scene.add(sun, daylight)
  scene.background = new T.Color(0x66a9ad)
  scene.fog = new T.FogExp2(0xbcd6e1, 0.00023)
  const landmarks3D = models.map((object) => object.clone())
  for (const model of landmarks3D)
    for (const m of model.children) {
      if (m.userData.streetTrees) m.visible = false
      if (m.userData.aerialOnly) m.visible = true
    }
  scene.add(...landmarks3D)
  const terrain = $('terrain')
  // A repeating, deterministic ground pattern prevents the optical image from
  // turning into featureless pixels under a neighbourhood-level camera.
  const grain = document.createElement('canvas')
  grain.width = grain.height = 128
  const ctx = grain.getContext('2d'),
    pixels = ctx.createImageData(128, 128)
  let state = 4723
  for (let i = 0; i < pixels.data.length; i += 4) {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    const value = state >>> 24
    pixels.data.set([value, value, value, 18], i)
  }
  ctx.putImageData(pixels, 0, 0)
  // One view-facing quad per crown. Opposite signs on the vertical
  // coordinate encode the two ends, so no per-frame CPU billboarding.
  const canopy = new T.MeshBasicMaterial({
    map: surfaceImage(T, 'crowns'),
    alphaTest: 0.31,
    side: T.DoubleSide,
    vertexColors: true,
  })
  canopy.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      float rise=abs(position.y);
      vec4 mvPosition=modelViewMatrix*vec4(position.x,0.,position.z,1.);
      float height=mix(.72,1.,abs(viewMatrix[1].y));
      mvPosition.xy+=rise*vec2((fract(uv.x*3.)-.5)*1.12,
        height*(.5*sign(position.y)+.415));
      gl_Position=projectionMatrix*mvPosition;
    `
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
        #include <map_fragment>
        float cap=fract(vMapUv.y*2.);
        float edge=fract(vMapUv.x*3.);
        diffuseColor.rgb*=mix(vec3(.43,.55,.6),vec3(1.13,1.08,.95),smoothstep(.08,.94,cap+.24*(.5-edge)));
      `
    )
  }
  // Vary reflected sky over adjoining panes. This runs only on the
  // blue-glass sections in the existing opaque tile pass.
  const upkeep = { value: 0 }
  const porcelain = solid.clone()
  porcelain.onBeforeCompile = (shader) => {
    districtFinish(shader)
    shader.uniforms.cityUpkeep = upkeep
    shader.vertexShader =
      'varying vec3 blockPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nblockPosition=position;'
      )
    shader.fragmentShader =
      'varying vec3 blockPosition; uniform float cityUpkeep;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(diffuseColor.b>.29 && diffuseColor.r<.045 && diffuseColor.g>.1){
          vec3 p=blockPosition;
          float u=(p.x+p.z)*.19;
          float h=p.y*.29;
          float sparkle=fract(19.71*fract(floor(2.*u)*.067+floor(h)*.554));
          float cloud=smoothstep(.54,1.07,sin(u*.43+h*.62)+.23*cos(u*.77-h));
          outgoingLight*=.55+sparkle*.41+.011*p.y;
          outgoingLight+=vec3(.21,.36,.41)*cloud*smoothstep(3.,32.,p.y);
        }
        if (blockPosition.y>1.8) {
          float age=max(0.,-cityUpkeep);
          float streak=.5+.5*sin(1.8*blockPosition.x+1.5*blockPosition.z+.3*sin(blockPosition.y*.93));
          outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.24,.62,.14)))*vec3(.72,.64,.53),age*(.32+.5*streak));
          outgoingLight+=max(0.,cityUpkeep)*(.09+.1*outgoingLight);
        }
        outgoingLight*=.76+.28*smoothstep(0.,14.,blockPosition.y);
        #include <opaque_fragment>
      `
      )
  }
  const cache = new Map()
  let overview = null,
    linked = ''
  const size = AERIAL_TILE
  const fineSheets = matchMedia('(pointer: fine)').matches && innerWidth >= 900
  const sheet = fineSheets ? 832 : 640
  const shadowLayer = document.createElement('canvas')
  shadowLayer.width = shadowLayer.height = sheet
  const oversized = oversizedOwners(size, 1000)
  function plane(root, w, h, x, z, y, map) {
    const mat = new T.MeshBasicMaterial({ map })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, y, z)
    root.add(mesh)
    return mesh
  }

  // Add broad colour variation and a few sun glints to blue water pixels in
  // the existing ground pass. The two scales share world-space wavelengths.
  const waterLight = `
    vec3 base=diffuseColor.rgb;
    float riverMask=smoothstep(.052,.16,base.b-base.r)*smoothstep(.015,.11,base.g-base.r);
    float waveWidth=length(fwidth(riverXY)*vec2(.35,1.9));
    if(riverMask>0.){
      vec2 area=riverXY*.00074;
      float depth=.42+.13*sin(2.85*area.y+.75*sin(area.x*3.7))+.12*sin(area.x*2.33-area.y*1.27+sin(area.y*3.5)*2.);
      depth+=.14*sin(area.x*1.7+sin(area.y*.94)*3.9);
      vec3 flow=mix(vec3(.006,.044,.078),vec3(.002,.311,.362),depth);
      // The sediment-rich Orinoco enters from the west. Keep the lower
      // Caroní cool and blend the currents approaching their confluence.
      float silt=max(1.-smoothstep(-5900.,-2600.,riverXY.x),smoothstep(2620.,3890.,riverXY.y));
      flow=mix(flow,mix(vec3(.082,.064,.045),vec3(.39,.262,.139),depth),silt*.84);
      // Narrow, staggered wavelets. Fade subpixel highlights at city
      // scale to avoid flicker during an orbit.
      vec2 wave=riverXY*vec2(.35,1.9);
      wave.x+=sin(wave.y*.47+area.x*39.)*.52;
      vec2 line=floor(wave);
      float sparkle=fract(sin(dot(line,vec2(15.2452,7.793)))*2763.91);
      float fade=1.-smoothstep(.65,2.5,waveWidth);
      float crest=smoothstep(.12,.48,.5-abs(fract(wave.y)-.5));
      flow+=.011+fade*(.02*(sparkle-.5)+smoothstep(.945,1.,sparkle)*crest*.37);
      diffuseColor.rgb=mix(base,flow,riverMask*.86);
    }
  `
  // At city scale the normal building tiles would exceed the memory
  // budget. Use one skyline and one canopy batch, anchored to the same
  // footprints. Only these silhouettes are exaggerated for readability.
  let skyline
  function cityScale() {
    const root = new T.Group()
    const buildings = batch(root, porcelain),
      trees = batch(root, canopy)
    for (const block of city.blocks) {
      const [h, , ring] = block
      if (h < 15 || signatureBuilding(block)) continue
      const [l, t, r, b] = block.b,
        x = (l + r) * 0.5,
        z = (t + b) * 0.5
      const height = h * 5.7
      const angle = atan2(ring[3] - ring[1], ring[2] - ring[0])
      const width = Math.max(40, Math.min(110, (r - l) * 1.75))
      const depth = width * 0.71
      const seed = Math.abs(Math.floor(7 * x + 13 * z))
      const tone = seed % 5 === 2 ? 0x166798 : seed % 3 ? 0xeed9b8 : 0xefb48d
      prism(buildings, x, z, width, depth, 0, height, tone, 0xfff0ce, angle)
      prism(
        buildings,
        x,
        z,
        width * 0.69,
        depth * 0.7,
        height,
        height + 14,
        0xbdafa2,
        0xfff7da,
        angle
      )
      for (let y = 18; y < height - 10; y += 25) {
        const point = (u, v) => [
          x + cos(angle) * u - sin(angle) * (depth * 0.5 + 1),
          v,
          z + sin(angle) * u + cos(angle) * (depth * 0.5 + 1),
        ]
        const w = width * 0.39
        buildings.quad(point(-w, y), point(w, y), point(w, y + 11), point(-w, y + 11), 0x334756)
      }
    }
    // A grove represents several smaller trees at this scale.
    for (let i = 0; i < city.blocks.length; i += 3) {
      const [x, z] = city.blocks[i][2]
      const h = 42 + (i % 47),
        a = [x, -h, z],
        b = [x, h, z]
      const species = i % 37 === 1 ? 4 : i % 2 ? 1 : 0
      uvQuad(
        trees,
        a,
        a,
        b,
        b,
        0xffffff,
        (species % 3) / 3 + 0.003,
        species === 4 ? 0.004 : 0.504,
        0.327,
        0.492
      )
    }
    buildings.finish()
    trees.finish()
    scene.add(root)
    return root
  }
  // The shared backdrop beyond the detailed tiles: land, every roof with its
  // shadow, rivers and main roads. Painting 55,000 footprints in one go froze
  // weaker phones for about a second, so the land appears first and the rest is
  // painted over the following frames.
  const OVERVIEW_SPAN = 22400
  function overviewSheet(pixels) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = pixels
    const c = canvas.getContext('2d')
    c.fillStyle = '#516334'
    c.fillRect(0, 0, pixels, pixels)
    c.scale(pixels / OVERVIEW_SPAN, pixels / OVERVIEW_SPAN)
    c.translate(OVERVIEW_SPAN / 2, OVERVIEW_SPAN / 2)
    const land = $('regional')
    if (land.naturalWidth) c.drawImage(land, -25600, -25600, 51200, 51200)
    c.drawImage(terrain, -13000, -11000, 24000, 20000)
    c.fillStyle = '#71b42229'
    c.fillRect(-25600, -25600, 51200, 51200)
    return c
  }
  function* paintCity(c) {
    const pauseEvery = 1500
    // Bake a miniature shadow for each footprint so the service overview keeps
    // the same sun angle.
    c.fillStyle = '#0d3041ac'
    let painted = 0
    for (const [h, , ring] of city.blocks) {
      c.beginPath()
      const d = Math.max(10, h * 1.25)
      for (let j = 0; j < ring.length; j += 2) c.lineTo(ring[j] + d, ring[j + 1] - d)
      c.fill()
      if (++painted % pauseEvery === 0) yield
    }
    // Keep built-up areas visible beyond the close-detail tile budget.
    c.lineWidth = 5.5
    for (const block of city.blocks) {
      const [h, commercial, ring] = block
      const shade = Math.abs(Math.round(ring[0] * 113 + ring[1] * 73))
      const roof =
        surveyedFacades.get(block)?.roof ??
        block.roofTint ??
        (h <= 7 && !commercial ? localRoof(shade, coverAt(ring[0], ring[1])) : 0xfce4c8)
      c.fillStyle = '#' + roof.toString(16).padStart(6, '0')
      c.strokeStyle = c.fillStyle
      c.beginPath()
      path(c, ring)
      c.fill()
      c.stroke()
      if (++painted % pauseEvery === 0) yield
    }
    c.fillStyle = '#008cadda'
    for (const w of region.rivers) {
      c.beginPath()
      for (const p of w) path(c, p)
      c.fill('evenodd')
    }
    for (const w of city.water) {
      if (w.b[0] < -10800 || w.b[1] < -8600 || w.b[2] > 8800 || w.b[3] > 6500) continue
      c.beginPath()
      for (const p of w) path(c, p)
      c.fill('evenodd')
    }
    yield
    c.lineCap = 'round'
    for (const edge of [true, false])
      for (const [, w, bridge, p] of city.roads) {
        if (w < 8) continue
        c.strokeStyle = edge ? '#fbe5b5' : bridge ? '#d9d3c1' : '#585568'
        c.lineWidth = w + (edge ? 16 : 4)
        c.beginPath()
        path(c, p)
        c.stroke()
      }
  }
  let backdrop = null
  // Returns true while there is more to paint.
  function paintBackdrop(budget) {
    if (!backdrop) return false
    const start = performance.now()
    while (!backdrop.steps.next().done) if (performance.now() - start >= budget) return true
    const { material } = overview,
      draft = material.map
    material.map = canvasTexture(backdrop.canvas)
    draft.dispose()
    backdrop = null
    return false
  }
  function makeOverview() {
    const span = OVERVIEW_SPAN
    const c = overviewSheet(fineSheets ? 3200 : 2048)
    backdrop = { canvas: c.canvas, steps: paintCity(c) }
    const map = canvasTexture(overviewSheet(1024).canvas)
    const base = plane(scene, span, span, 0, 0, -1, map)
    base.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 riverXY=(vMapUv-.5)*${span}.;
        ${waterLight}
        if(base.g>base.r && base.g>base.b){
          float forest=smoothstep(.002,.07,base.g-base.r);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.85,1.24,.81),forest);
        }`
      )
    }
    return base
  }
  // Reuse one vehicle mesh as the camera moves between districts.
  const traffic = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), 6000)
  traffic.instanceColor = new T.InstancedBufferAttribute(new Float32Array(6000 * 3), 3)
  const vehicle = new T.Object3D(),
    paint = new T.Color()
  traffic.frustumCulled = false
  scene.add(traffic)
  // A neglected city sits under dusty light; a thriving one gets a clear noon.
  const dust = { sun: new T.Color(0xe3b27c), sky: new T.Color(0xd6c6ab), air: new T.Color(0xc9b58f) }
  const clear = { sun: sun.color.clone(), sky: daylight.color.clone(), air: scene.fog.color.clone() }
  let haze = 0
  function weather(mood) {
    upkeep.value = mood
    haze = Math.max(0, -mood)
    sun.color.lerpColors(clear.sun, dust.sun, haze)
    daylight.color.lerpColors(clear.sky, dust.sky, haze)
    scene.fog.color.lerpColors(clear.air, dust.air, haze)
    sun.intensity = 3.28 - haze * 0.75 + Math.max(0, mood) * 0.22
    daylight.intensity = 1.81 - haze * 0.4
  }
  // "Se fue la luz". The canvas dims twice, like a transformer giving up.
  function outage() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dark = { filter: 'brightness(.34) saturate(.5)' },
      lit = { filter: 'none' }
    renderer.domElement.animate(
      [
        { ...lit, offset: 0 },
        { ...dark, offset: 0.04 },
        { ...lit, offset: 0.1 },
        { ...dark, offset: 0.14 },
        { ...dark, offset: 0.72 },
        { ...lit, offset: 1 },
      ],
      { duration: 1500 }
    )
  }
  function moveCars() {
    const economy = globalThis.cityProsperity ?? 55
    weather(clamp((economy - 55) / 35, -1, 1))
    let n = 0
    for (const { group, ways } of cache.values()) {
      if (!group.visible) continue
      const { x: ox, z: oz } = group.position
      function add(x, z, a, id, bus) {
        if (x < ox || x >= ox + size || z < oz || z >= oz + size || n >= 6000) return
        if (
          bus &&
          globalThis.mayorOpenNow &&
          (globalThis.transitLevel === 0 || (globalThis.transitLevel === 1 && id % 2))
        )
          return
        const premium = !bus && id % 100 < Math.max(0, (economy - 46) * 0.68)
        vehicle.position.set(x, bridgeRise(x, z) + (bus ? 1.55 : 0.85), z)
        vehicle.rotation.y = a
        vehicle.scale.set(
          bus ? 2.55 : premium ? 2.2 : 2,
          bus ? 2.95 : 1.5,
          bus ? 9.5 : premium ? 5.35 : 4.6
        )
        vehicle.updateMatrix()
        traffic.setMatrixAt(n, vehicle.matrix)
        traffic.setColorAt(
          n++,
          paint.set(
            bus
              ? 0xf4ad26
              : premium
                ? [0xfff8e9, 0x17304f, 0xd6bb82, 0x19212c][id % 4]
                : paintColors[id % paintColors.length]
          )
        )
      }
      for (const way of ways)
        for (const sign of [-1, 1]) sampleFlow(way, globalThis.cityFlowTime || 0, false, sign, add)
    }
    traffic.count = n
    traffic.instanceMatrix.needsUpdate = true
    if (traffic.instanceColor) traffic.instanceColor.needsUpdate = true
  }
  function makeTile(ix, iz) {
    const ox = ix * size,
      oz = iz * size
    const data = near(ox + size / 2, oz + size / 2, size / 2 + 85)
    const group = new T.Group()
    group.position.set(ox, 0, oz)
    const shell = batch(group, porcelain),
      walls = batch(group, surfaces.wall),
      leaves = batch(group, canopy)
    let seed = (ix * 13781 + iz * 20011 + 9718) | 0
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296

    const tx = texture(sheet, sheet, (c) => {
      c.scale(sheet / size, sheet / size)
      c.translate(-ox, -oz)
      c.drawImage(terrain, -13000, -11000, 24000, 20000)
      // Evaluate the same colour ramp on both sides of every tile boundary.
      const undergrowth = c.createRadialGradient(0, 0, 1650, 0, 0, 4100)
      undergrowth.addColorStop(0, '#99b93346')
      undergrowth.addColorStop(1, '#84a32b10')
      c.fillStyle = undergrowth
      c.fillRect(ox, oz, size, size)
      for (const [k, p] of data[2].sort(
        (a, b) => (b[0] === 3 ? -1 : b[0]) - (a[0] === 3 ? -1 : a[0])
      )) {
        c.fillStyle = ['', '#39822754', '#7bbb33a8', '#878378c3', '#c59c603e', '#be956527'][k]
        c.beginPath()
        path(c, p)
        c.fill()
      }
      pave(c)
      c.fillStyle = '#018aabef'
      for (const w of data[3]) {
        c.beginPath()
        for (const ring of w) path(c, ring)
        c.fill('evenodd')
      }
      c.lineCap = 'round'
      c.lineJoin = 'round'
      for (let pass = 0; pass < 3; pass++) {
        for (const [name, w, bridge, p] of data[0]) {
          if (bridge && name === 'Puente Caroní') continue
          if ((w < 4 && pass !== 1) || (pass === 2 && w < 7)) continue
          c.strokeStyle =
            pass === 0
              ? name === 'Autopista Guayana' && !bridge
                ? '#8d8b53'
                : '#eee3c6'
              : pass === 2
                ? '#e7e2c6cd'
                : w < 4
                  ? '#c4bda9'
                  : bridge
                    ? '#86857e'
                    : w > 7
                      ? '#62616b'
                      : '#747078'
          c.lineWidth = pass === 0 ? w + 2.6 : pass === 1 ? w : 0.42
          if (pass === 2) c.setLineDash([3.5, 5])
          c.beginPath()
          path(c, p)
          c.stroke()
        }
      }
      c.setLineDash([])
      paintGrounds(c, ox, oz, size)
      paintStreetscape(c, data, ox, oz, size, shell)
      c.fillStyle = c.createPattern(grain, 'repeat')
      c.fillRect(ox, oz, size, size)
      // Draw roof silhouettes and walls into the ground texture once for long shadows.
      // Composite them as one layer so that overlaps don't add up to black.
      const ground = c
      c = shadowLayer.getContext('2d')
      c.resetTransform()
      c.clearRect(0, 0, sheet, sheet)
      c.scale(sheet / size, sheet / size)
      c.translate(-ox, -oz)
      c.fillStyle = '#10233d'
      for (const block of data[1]) {
        const [h, , p] = block
        const rise = loyolaWings.has(block)
          ? 8
          : signatureBuilding(block)
            ? p[0] < 0
              ? 60
              : 20
            : aerialHeight(h)
        const dx = rise * 0.91,
          dz = -rise * 0.94
        c.beginPath()
        for (let j = 2; j < p.length; j += 2) {
          const x = p[j - 2],
            z = p[j - 1],
            u = p[j],
            v = p[j + 1]
          if ((u - x) * dz - (v - z) * dx < 0) continue
          c.moveTo(x, z)
          c.lineTo(u, v)
          c.lineTo(u + dx, v + dz)
          c.lineTo(x + dx, z + dz)
          c.closePath()
        }
        c.fill()
        c.save()
        c.translate(dx, dz)
        c.beginPath()
        path(c, p)
        c.fill()
        c.restore()
        if (ownsBlock(block, ox, oz, size)) buildBlock(block, ox, oz, { walls, solid: shell })
      }
      c = ground
      c.save()
      c.resetTransform()
      c.globalAlpha = 0.56
      c.drawImage(shadowLayer, 0, 0)
      c.restore()
      // Densify verges and parks, leaving roads, water and mapped buildings clear.
      function tree(x, z, h, kind) {
        const bottom = [x - ox, -h, z - oz],
          top = [x - ox, h, z - oz]
        if (x >= ox && x < ox + size && z >= oz && z < oz + size)
          uvQuad(
            leaves,
            bottom,
            bottom,
            top,
            top,
            random() < 0.28 ? 0xdcebdd : 0xffffff,
            (kind % 3) / 3 + 0.003,
            kind < 3 ? 0.504 : 0.004,
            1 / 3 - 0.006,
            0.492
          )
        const palm = kind === 2
        c.fillStyle = palm ? '#123629a3' : '#0933205c'
        c.beginPath()
        c.ellipse(
          x + h * 0.37,
          z - h * 0.44,
          h * (palm ? 0.34 : 0.72),
          h * (palm ? 0.19 : 0.39),
          -0.81,
          0,
          TAU
        )
        c.fill()
      }
      for (const [x, z, h] of loyolaTrees()) {
        if (x >= ox - 30 && x < ox + size + 30 && z >= oz - 30 && z < oz + size + 30) tree(x, z, h, 1)
      }
      // Chainage is measured from the start of the way. Changing tile
      // ownership cannot reset spacing along a curved avenue.
      for (const [name, w, bridge, p] of data[0]) {
        if (w < 8 || bridge || w >= 18 || name === 'Autopista Guayana') continue
        let next = 10
        for (let k = 2; k < p.length; k += 2) {
          const ax = p[k - 2],
            az = p[k - 1],
            dx = p[k] - ax,
            dz = p[k + 1] - az,
            len = hyp(dx, dz)
          for (; next < len; next += 15.6) {
            for (const offset of [-w * 0.5 - 2.65, w * 0.5 + 2.65]) {
              const x = ax + (dx * next - dz * offset) / len,
                z = az + (dz * next + dx * offset) / len
              if (x < ox - 20 || x >= ox + size + 20 || z < oz - 20 || z >= oz + size + 20) continue
              const rd = roadAt(x, z)
              if (
                rd.d < rd.w * 0.5 + 1 ||
                blocked(x, z, 1.3) ||
                clearApproach(x, z) ||
                outdoorField(x, z)
              )
                continue
              tree(x, z, 13.75 + Math.sin(x + z) * 1.75, 2)
            }
          }
          next -= len
        }
      }
      // Generate the same jittered sites on both sides of a tile boundary.
      // The 30 m fringe contains the full shadow of the largest crown.
      const step = 11
      for (let u = Math.floor((ox - 30) / step); u <= (ox + size + 30) / step; u++) {
        for (let v = Math.floor((oz - 30) / step); v <= (oz + size + 30) / step; v++) {
          let hash = Math.imul(u, 73856093) ^ Math.imul(v, 19349663)
          hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
          seed = hash ^ (hash >>> 13)
          const x = (u + random()) * step,
            z = (v + random()) * step
          const cover = coverAt(x, z)
          const density = cover === 2 ? 0.04 : cover === 3 ? 0.25 : cover === 1 ? 0.74 : 0.76
          const chance = random()
          if (chance > density) continue
          if (clearApproach(x, z) || outdoorField(x, z) || blocked(x, z, 0.6)) continue
          const [roads, , areas] = cell(x, z)
          const rd = roadAt(x, z, roads)
          if (rd.d < rd.w / 2 + (rd.w >= 8 ? 6 : 2.6)) continue
          if (areas.some(([k, p]) => (k === 2 || k === 3) && inside(x, z, p))) continue
          const green = areas.some(([k, p]) => k === 1 && inside(x, z, p))
          if (!green && (cover !== 1 || x < -6200) && chance > density * streetCanopy(x, z)) continue
          if (!green && rd.d > rd.w / 2 + 8 && random() < 0.26) continue
          const roll = random()
          const kind = roll < 0.019 ? 4 : roll < 0.049 ? 5 : roll < 0.25 ? 1 : roll < 0.49 ? 3 : 0
          tree(x, z, 9.4 + random() * (green ? 16 : 11), kind)
        }
      }
      eachFrontageTree(ox, oz, size, (x, z, h, palm) => tree(x, z, h, palm ? 2 : 1))
      for (const { x, z, angle, color } of parkedCars(data[2], ox, oz, size)) {
        prism(shell, x - ox, z - oz, 1.9, 4.35, 0, 1.38, 0x43505a, color, angle)
      }
    })
    shell.finish()
    walls.finish()
    leaves.finish()
    const mesh = plane(group, size + 0.02, size + 0.02, size / 2, size / 2, 0, tx)
    // Only the inner ring needs detailed ground. Soften its outer edge over
    // the shared orthophoto instead of exposing individual tile boundaries.
    mesh.material.transparent = true
    mesh.material.depthWrite = false
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.mapFocus = { value: focus }
      shader.fragmentShader =
        'uniform vec4 mapFocus;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
    #include <map_fragment>
    vec2 riverXY=vMapUv*480.+vec2(mapFocus.z,-mapFocus.w);
    ${waterLight}
    diffuseColor.rgb=max(vec3(0.),(diffuseColor.rgb-.14)*1.12+.14);
    float dist=length((vMapUv*vec2(480.,-480.)+mapFocus.xy));
    diffuseColor.a*=1.-smoothstep(820.,1240.,dist);
   `
        )
    }
    const focus = new T.Vector4()
    group.userData.focus = focus
    scene.add(group)
    return {
      group,
      ways: localWays({ x: ox + size / 2, z: oz + size / 2 }, data[0], 345),
      dispose() {
        scene.remove(group)
        mesh.material.dispose()
        tx.dispose()
        for (const node of group.children) node.geometry.dispose()
      },
    }
  }
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    box = new T.Box3()
  function refreshTiles() {
    const wanted = []
    if (zoomLevel > 0.145) {
      const cx = Math.floor(centerX / size),
        cz = Math.floor(centerZ / size)
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      )
      for (let i = cx - 5; i <= cx + 5; i++)
        for (let j = cz - 5; j <= cz + 5; j++) {
          const x = i * size,
            z = j * size
          if (
            x + size < city.bounds[0] ||
            x > city.bounds[2] ||
            z + size < city.bounds[1] ||
            z > city.bounds[3]
          )
            continue
          const ext = oversized.get(i * 1000 + j)
          box.min.set((ext?.l ?? x) - 150, 0, (ext?.t ?? z) - 150)
          box.max.set((ext?.r ?? x + size) + 150, 90, (ext?.b ?? z + size) + 150)
          if (!frustum.intersectsBox(box)) continue
          wanted.push({
            i,
            j,
            key: i * 1000 + j,
            dist: ext
              ? footprintDistance({ x: centerX, z: centerZ }, ext)
              : hyp(x + size / 2 - centerX, z + size / 2 - centerZ),
          })
        }
    }
    wanted.sort((a, b) => a.dist - b.dist)
    wanted.length = Math.min(wanted.length, MAX_AERIAL_TILES)
    const active = new Set(wanted.map((item) => item.key))
    for (const [key, tile] of cache) tile.group.visible = active.has(key)
    const start = performance.now()
    for (const { key, i, j } of wanted) {
      if (cache.has(key)) continue
      if (cache.size === MAX_AERIAL_TILES) {
        const old = [...cache.keys()].find((k) => !active.has(k))
        cache.get(old).dispose()
        cache.delete(old)
      }
      cache.set(key, makeTile(i, j))
      if (performance.now() - start >= 8) return true
    }
    return false
  }
  // Rendering links programs one by one and waits for each. Hand the driver
  // everything in the first view together, and the remaining sites afterwards.
  function linkVisible() {
    if (linked === 'all') return
    const everything = linked === 'view'
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    )
    for (const object of scene.children)
      if (everything || (object.visible && frustum.intersectsBox(box.setFromObject(object))))
        renderer.compile(object, cam, scene)
    linked = everything ? 'all' : 'view'
  }
  function render() {
    if (!terrain.complete || !terrain.naturalWidth || !$('regional').complete) return
    if (!overview) overview = makeOverview()
    const { ca, sa, cp, sp, distance } = flightLens()
    cam.aspect = innerWidth / innerHeight
    cam.near = Math.max(1, distance * 0.012)
    cam.far = distance * 5 + 13000
    cam.position.set(centerX + sa * sp * distance, cp * distance, centerZ + ca * sp * distance)
    cam.up.set(-sa * cp, sp, -ca * cp)
    cam.lookAt(centerX, 0, centerZ)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    scene.fog.density = (0.088 + haze * 0.2) / distance
    const wide = zoomLevel <= 0.145
    if (wide && !skyline) skyline = cityScale()
    if (skyline) {
      skyline.visible = wide
      skyline.scale.y = clamp((0.155 - zoomLevel) / 0.095, 0.12, 1)
    }
    for (const object of landmarks3D) {
      if (object.userData.siteRadius) {
        object.visible = zoomLevel * object.userData.siteRadius > 6
        for (const child of object.children)
          if (child.userData.closeDetail) child.visible = zoomLevel > 0.68
        continue
      }
      if (object.userData.perimeter) {
        object.visible = zoomLevel > 0.6
        continue
      }
      const stadium = object.position.x > 3500
      const extra = wide ? clamp((0.145 - zoomLevel) * 10, 0, 1) : 0
      const size = 1 + extra * (stadium ? 1.8 : 0.58)
      object.scale.set(size, 1 + extra * 4.8, size)
    }
    // Nearby blocks first. The backdrop fills in once they are standing.
    const pending = refreshTiles() || paintBackdrop(8)
    for (const tile of cache.values()) {
      const { x, z } = tile.group.position
      tile.group.userData.focus.set(x - centerX, z + size - centerZ, x, z + size)
    }
    moveCars()
    linkVisible()
    renderer.render(scene, cam)
    if (pending) refreshMap()
    return {
      tiles: cache.size,
      triangles: renderer.info.render.triangles,
      draws: renderer.info.render.calls,
      pending,
    }
  }
  $('regional').addEventListener('load', refreshMap, { once: true })
  terrain.addEventListener('load', refreshMap, { once: true })
  return {
    render,
    scene,
    outage,
    release() {
      for (const tile of cache.values()) tile.dispose()
      cache.clear()
    },
  }
}

// Only trace the outside edge. The terrain keeps its natural colours.
// Clip each edge just in front of the eye before projecting it. A vertex
// behind the camera cannot be projected with the label offscreen sentinel.
function playAreaOverlay(c, lens) {
  const { sa, ca, sp, distance } = lens
  const cutoff = distance * 0.9
  const depth = (x, z) => ((x - centerX) * sa + (z - centerZ) * ca) * sp
  c.save()
  c.beginPath()
  const ring = playPerimeter
  let first = true
  function line(x, z) {
    const [u, v] = flightProject(x, z, 0, lens)
    if (first) c.moveTo(u, v)
    else c.lineTo(u, v)
    first = false
  }
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const x = ring[i],
      z = ring[i + 1],
      px = ring[j],
      pz = ring[j + 1]
    const a = depth(px, pz),
      b = depth(x, z)
    const crossed = a < cutoff !== b < cutoff
    if (crossed) {
      const t = (cutoff - a) / (b - a)
      line(px + t * (x - px), pz + t * (z - pz))
    }
    if (b < cutoff) line(x, z)
  }
  if (!first) c.closePath()
  c.lineWidth = 1.5
  c.strokeStyle = '#ffffecc4'
  c.stroke()
  c.restore()
}

// Labels are screen-space controls. Geography and landmarks stay in WebGL.
function aerialOverlay() {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(devicePixelRatio || 1, 1.6)
  if (mapCanvas.width !== Math.round(w * dpr) || mapCanvas.height !== Math.round(h * dpr)) {
    mapCanvas.width = Math.round(w * dpr)
    mapCanvas.height = Math.round(h * dpr)
  }
  const c = mapCanvas.getContext('2d')
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  const lens = flightLens(),
    [px, py] = flightProject(target().x, target().z, 1, lens)
  playAreaOverlay(c, lens)
  hitLabels = []
  const occupied = []
  function reserve(x, y, width, height) {
    occupied.push([x - width / 2, y - height / 2, x + width / 2, y + height / 2])
  }
  for (const id of [
    'finder',
    'views',
    'mapActions',
    'lang',
    'servicesMap',
    'mapStats',
    'mapDetail',
    'mapOptions',
    'mapToolsPanel',
    'cityActions',
    'cityMenu',
    'missionActions',
    'issueDesk',
  ]) {
    const el = $(id)
    if (el.hidden) continue
    const r = el.getBoundingClientRect()
    reserve(r.x + r.width / 2, r.y + r.height / 2, r.width + 10, r.height + 10)
  }
  reserve(px, py - 31, 67, 82)
  positionIssues(c, reserve, px, py, w, h, zoomLevel)
  const [name, gx, gz] = waypoint()
  if (name && hyp(gx - target().x, gz - target().z) > 16 && !issueSites.includes(destination)) {
    const building = districtSelection(waypoint())
    if (building && zoomLevel > 0.55) {
      const ring = building[2]
      c.beginPath()
      for (let i = 0; i < ring.length; i += 2)
        c.lineTo(...flightProject(ring[i], ring[i + 1], 0.1, lens))
      c.strokeStyle = '#ffd34f'
      c.lineWidth = 3
      c.stroke()
    }
    const [u, v] = flightProject(gx, gz, 3, lens)
    if (u > 0 && u < w && v > 0 && v < h) {
      reserve(u, v - 13, 35, 42)
      c.save()
      c.translate(u, v)
      c.fillStyle = '#ff6a4b'
      c.strokeStyle = '#fff'
      c.lineWidth = 2
      const pin = new Path2D('M0 0 Q-11 -11 -11 -18 A11 11 0 0 1 11 -18 Q11 -11 0 0')
      c.fill(pin)
      c.stroke(pin)
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(0, -18, 3.5, 0, TAU)
      c.fill()
      c.restore()
    }
  }
  function label(point, heading = false) {
    const [title, x, z, , height = 0] = point
    const [u, v] = flightProject(x, z, height, lens)
    if (u < 5 || v < 10 || u > w - 5 || v > h - 12 || !inPlayArea(x, z)) return
    c.font = (heading ? '1000 16px' : '900 13px') + ' Nunito,Arial'
    const width = c.measureText(title).width + 24,
      left = u - width / 2,
      right = u + width / 2
    if (
      left < 4 ||
      right > w - 4 ||
      occupied.some(([l, t, r, b]) => l < right && r > left && t < v + 19 && b > v - 19)
    )
      return
    reserve(u, v, width, 38)
    c.strokeStyle = '#10243cf2'
    c.lineWidth = heading ? 5 : 4
    c.strokeText(title, u, v)
    c.fillStyle = '#ffffff'
    c.fillText(title, u, v)
    hitLabels.push([left, v - 18, right, v + 18, point, -2])
  }
  if (zoomLevel > 0.115) {
    for (const p of [
      ['C.C. Costa América', 772, -970, 'market', 21],
      ['UCAB Guayana', 2033, -117, 'school', 27],
      ['Centro Ítalo Venezolano', 2273, 1546, 'culture', 18],
      ['CTE Cachamay', 3714, -1843, 'park', 49],
      ['Colegio Loyola Gumilla', 2032, -426, 'school', 62],
      ['Hotel Plaza Merú', -798, 113, 'hotel', 70],
      ['Plaza Monumental CVG', -845, 340, 'park', 14],
      ['Plaza del Hierro', -50, 54, 'park', 8],
      ['Orinokia Mall', -1250, 380, 'market', 22],
      ['Torre Caura', 175, 107, 'building', 48],
      ['Parque La Llovizna', 6147, -1930, 'park', 18],
      ['Parque Cachamay', 3210, -1140, 'park', 13],
    ])
      label(p, true)
    if (zoomLevel > 1.6)
      for (const p of [
        ["Lagar's Restobar", 808, -975, 'food', 12],
        ['Civeta Café', 792, -941, 'food', 12],
      ])
        label(p)
    if (zoomLevel < 0.48) for (const p of districts) label(p)
    // Reveal smaller destinations as players zoom into a block.
    if (zoomLevel > 1.75)
      for (const p of [...highlights, ...extraDestinations.values()]) {
        const [name, x, z] = p
        if (
          !tours3D.some((t) => t.name === name) &&
          name !== 'Hotel Plaza Merú' &&
          name !== 'Torre Caura' &&
          name !== 'Plaza del Hierro'
        )
          label([name, x, z, p[3], 8])
      }
    if (zoomLevel > 1.9) for (const p of sortedPlaces) if (p[3] !== 'building') label(p)
  } else {
    if (!issueView) label(['Puerto Ordaz', -840, -1900, 'district'], true)
    label(['Río Orinoco', 1000, -6400, 'district'])
    label(['Río Caroní', 5350, 220, 'district'])
  }
}
function drawStats(info, kind) {
  if (!info || $('perf').hidden) return
  const units = lang === 'es' ? ['sectores', 'llamadas', 'triángulos'] : ['tiles', 'draws', 'tris']
  $('perf').textContent = [
    kind,
    info.tiles + ' ' + units[0],
    info.draws + ' ' + units[1],
    Math.round(info.triangles / 1000) + 'k ' + units[2],
  ].join(' · ')
}
