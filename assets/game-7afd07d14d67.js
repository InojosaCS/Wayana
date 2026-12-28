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
function createAerial({ T, renderer, batch, solid, surfaces, texture, models }) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(AERIAL_FOV, 1, 1, 50000)
  const sun = new T.DirectionalLight(0xfff4e1, 3.28)
  sun.position.set(-50, 76, 60)
  scene.add(sun, new T.HemisphereLight(0xe1f5ff, 0x91b9e5, 1.81))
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
  let overview = null
  const size = AERIAL_TILE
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
  function makeOverview() {
    // Spend the existing texture budget on the reachable ground and its
    // surroundings. Keep river light in metres when cropping the texture.
    const span = 22400
    const map = texture(3200, 3200, (c) => {
      c.fillStyle = '#516334'
      c.fillRect(0, 0, 3200, 3200)
      c.scale(3200 / span, 3200 / span)
      c.translate(span / 2, span / 2)
      const land = $('regional')
      if (land.naturalWidth) c.drawImage(land, -25600, -25600, 51200, 51200)
      c.drawImage(terrain, -13000, -11000, 24000, 20000)
      c.fillStyle = '#71b42229'
      c.fillRect(-25600, -25600, 51200, 51200)
      // The broad city layer is rendered only once. Bake a miniature shadow
      // for each footprint so the service overview keeps the same sun angle.
      c.fillStyle = '#0d3041ac'
      for (const [h, , ring] of city.blocks) {
        c.beginPath()
        const d = Math.max(10, h * 1.25)
        for (let j = 0; j < ring.length; j += 2) c.lineTo(ring[j] + d, ring[j + 1] - d)
        c.fill()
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
    })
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
  const vehicle = new T.Object3D(),
    paint = new T.Color()
  traffic.frustumCulled = false
  scene.add(traffic)
  function moveCars() {
    const economy = globalThis.cityProsperity ?? 55
    upkeep.value = clamp((economy - 55) / 35, -1, 1)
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

    const tx = texture(640, 640, (c) => {
      c.scale(640 / size, 640 / size)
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
      c.fillStyle = '#0b213eaa'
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
    scene.fog.density = 0.088 / distance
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
    const pending = refreshTiles()
    for (const tile of cache.values()) {
      const { x, z } = tile.group.position
      tile.group.userData.focus.set(x - centerX, z + size - centerZ, x, z + size)
    }
    moveCars()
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

;
// Map coordinates and game positions both use metres east and south of the same origin.
const projectMap = (x, z) =>
  inFlight()
    ? flightProject(x, z)
    : [innerWidth / 2 + (x - centerX) * zoomLevel, innerHeight / 2 + (z - centerZ) * zoomLevel]
const unprojectMap = (u, v) =>
  inFlight()
    ? flightPick(u, v)
    : [centerX + (u - innerWidth / 2) / zoomLevel, centerZ + (v - innerHeight / 2) / zoomLevel]
const mapCanvas = $('big'),
  search = $('search'),
  matches = $('matches')
let redraw = 0,
  hitLabels = [],
  searchIndex,
  highlight = -1
const mapPointers = new Map()
const mapLabels = {
  views: 'Switch views',
  locate: 'Locate me',
  orbit: 'Rotate view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  search: 'Search for a street or place',
  servicesMap: 'Show city issues',
  big: 'City map',
}
for (const node of document.querySelectorAll('[data-symbol]'))
  node.innerHTML = icon(node.dataset.symbol, 21)
function updateMapUI() {
  for (const [id, text] of Object.entries(mapLabels)) $(id).title = $(id).ariaLabel = tr(text)
  search.placeholder = tr('Search Puerto Ordaz')
  updateIssues()
  refreshMap()
}
function refreshMap() {
  if (!full || redraw) return
  redraw = requestAnimationFrame(() => {
    redraw = 0
    if (!full || raceStartedAt !== null) return
    const flight = inFlight()
    $('big').classList.toggle('flight', flight)
    $('imageryCredit').hidden = !flight
    if (!flight) return
    drawStats(scene3d.aerial.render(), '3D')
    aerialOverlay()
    positionSim()
    positionRacePin()
    const scale = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
      .filter((d) => d * zoomLevel <= 110)
      .pop()
    $('ruler').textContent = metric(scale).replace('.0 km', ' km')
    $('ruler').style.width = scale * zoomLevel + 'px'
  })
}
function showMap(value) {
  if (full === value) {
    if (value) centerMap()
    return
  }
  stop()
  drag = null
  mapPointers.clear()
  closeSearch()
  full = value
  scene3d?.resize()
  $('atlas').hidden = !value
  $('hud').hidden = value
  $('toStreet').setAttribute('aria-pressed', !value)
  $('toMap').setAttribute('aria-pressed', value)
  if (value) {
    centerMap()
    const [name, x, z] = waypoint()
    if (name && hyp(target().x - x, target().z - z) > 16) markPoint(waypoint(), destination, false)
  } else {
    issueView = false
    $('imageryCredit').hidden = true
    scene3d?.aerial?.release()
    updateHud()
    savePosition()
  }
}
function normalMap() {
  issueView = false
  $('issueDesk').hidden = true
}
function centerMap() {
  normalMap()
  closeSearch()
  $('mapDetail').hidden = true
  centerX = target().x
  centerZ = target().z
  zoomLevel = inFlight() ? clamp(innerWidth / 890, 1.05, 1.68) : driving ? 0.87 : 1.38
  refreshMap()
}
// Constrain the visible ground, not just the crosshair. Project a small
// octagon inside the viewport through the same lens used for picking.
// The remaining strip gives context beyond a road or river at the edge.
const mapInset = [
  [0.11, 0.5],
  [0.89, 0.5],
  [0.5, 0.12],
  [0.5, 0.88],
  [0.24, 0.24],
  [0.76, 0.24],
  [0.24, 0.76],
  [0.76, 0.76],
]
function edgeCorrection(x, z) {
  let best = Infinity,
    dx = 0,
    dz = 0
  const p = playPerimeter
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j],
      az = p[j + 1],
      u = p[i] - ax,
      v = p[i + 1] - az
    const t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1)
    const a = ax + t * u - x,
      b = az + t * v - z,
      d = a * a + b * b
    if (d < best) {
      best = d
      dx = a
      dz = b
    }
  }
  return [dx, dz]
}
function limitMap() {
  zoomLevel = Math.max(zoomLevel, minimumMapScale())
  const lens = inFlight() ? flightLens() : null
  const probes = mapInset.map(([u, v]) => {
    const [x, z] = lens
      ? flightPick(u * innerWidth, v * innerHeight, lens)
      : unprojectMap(u * innerWidth, v * innerHeight)
    return [x - centerX, z - centerZ]
  })
  // Translation preserves the projected offsets. Resolve the largest
  // violation first, then the other side of a corner. Only runs on input.
  for (let pass = 0; pass < 24; pass++) {
    let dx = 0,
      dz = 0
    for (const [u, v] of probes) {
      const x = centerX + u,
        z = centerZ + v
      if (inPlayArea(x, z)) continue
      const [a, b] = edgeCorrection(x, z)
      if (a * a + b * b > dx * dx + dz * dz) {
        dx = a
        dz = b
      }
    }
    if (dx * dx + dz * dz < 0.0001) break
    centerX += dx
    centerZ += dz
  }
  refreshMap()
}
function panMap(dx, dy) {
  const [x, z] = unprojectMap(innerWidth / 2 + dx, innerHeight / 2 + dy)
  centerX = x
  centerZ = z
  limitMap()
}
function mapZoom(k, u = innerWidth / 2, v = innerHeight / 2) {
  const [x, z] = unprojectMap(u, v)
  const scale = clamp(zoomLevel * k, minimumMapScale(), inFlight() ? 4.5 : 9)
  if (scale === zoomLevel) return
  if (zoomLevel >= minimumMapScale() + 0.185) azimuth = atan2(sin(azimuth), cos(azimuth))
  zoomLevel = scale
  const [newX, newZ] = unprojectMap(u, v)
  centerX += x - newX
  centerZ += z - newZ
  limitMap()
}
function pin(i) {
  markPoint(sites[i], i)
}
function markPoint(point, id = -2, focus = true) {
  const [name, x, z, kind] = point
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  const selected = districtSelection(point)
  normalMap()
  closeSearch()
  if (id === -2) customPoint = point
  destination = id
  if (focus) {
    centerX = x
    centerZ = z
    zoomLevel = Math.max(zoomLevel, 1.18)
    if (kind === 'district') {
      zoomLevel = Math.max(innerWidth / 1800, innerHeight / 1050)
      azimuth = 0
      inclination = 40
    }
    if (inFlight() && Object.hasOwn(approaches, name)) {
      const [u, v] = approaches[name]
      azimuth = atan2(u - x, v - z) + 0.29
      inclination = 54
      const framing = landmarkFraming.get(name)
      zoomLevel = clamp(Math.min(innerWidth, innerHeight) / (framing?.[2] ?? 305), 1.24, 4.4)
      if (framing) {
        centerX = framing[0]
        centerZ = framing[1]
        azimuth = framing[3]
        inclination = framing[4]
      }
    }
    if (inFlight() && selected && !Object.hasOwn(approaches, name)) {
      const [l, t, r, b] = selected.b
      const mx = (l + r) * 0.5,
        mz = (t + b) * 0.5
      azimuth = atan2(x - mx, z - mz) + 0.19
      inclination = 53
      const shift = aerialHeight(selected[0]) * 0.52
      centerX = mx - shift * sin(azimuth)
      centerZ = mz - shift * cos(azimuth)
      zoomLevel = clamp(
        Math.min(innerWidth, innerHeight) / (105 + shift * 2 + Math.max(r - l, b - t)),
        1.4,
        4.3
      )
    }
    const tour = inFlight() && tours3D.find((p) => p.site === id || p.name === name)
    if (tour && !landmarkFraming.has(name)) {
      centerX = tour.x
      centerZ = tour.z
      azimuth = tour.yaw
      inclination = tour.tilt
      zoomLevel = tour.scale * Math.min(1.3, innerWidth / 650, innerHeight / 635)
    }
  }
  renderPoint(point, id, selected)
  if (focus && kind === 'district') limitMap()
  else refreshMap()
}
function renderPoint(point, id, selected = districtSelection(point)) {
  const [name, x, z] = point
  const details = $('mapDetail')
  details.hidden = false
  details.innerHTML = `<span data-symbol="location">${icon('location', 26)}</span><div><small></small><strong></strong></div><button id="moveHere" onclick="moveSim()">${tr('Move here')}</button><button id="foot" onclick="visitOnFoot()">${tr('On foot')}</button><button id="travel" onclick="travelToPoint()">${tr('Drive')}</button><button class="dismiss" onclick="clearPoint()" aria-label="${tr('Remove waypoint')}">${icon('close', 19)}</button>`
  details.querySelector('strong').textContent = name
  details.querySelector('div').onclick = () => markPoint(point, id)
  details.querySelector('div').title = tr('Map location')
  details.querySelector('small').textContent =
    (selected ? tr('Building') + ' · ≈' + Math.round(selected[0]) + ' m' : tr('Waypoint')) +
    ' · ' +
    metric(hyp(target().x - x, target().z - z))
}
function clearPoint() {
  customPoint = null
  destination = -3
  $('mapDetail').hidden = true
  refreshMap()
}
function driveAltaVista() {
  clearPoint()
  stop()
  const route = city.roads.find(([name, , , p]) => name === 'Carrera Guri' && p[1] > 360 && p[3] < 0)
  const [x, z, u, v] = route[3]
  const a = atan2(u - x, z - v)
  Object.assign(car, {
    x: x + ((351 - z) * (u - x)) / (v - z) + 1.68 * cos(a),
    z: 351 + 1.68 * sin(a),
    a,
  })
  viewYaw = 0
  viewPitch = 0.055
  driving = true
  hoodView = false
  showMap(false)
  notice('Carrera Guri · V — Camera')
}
function travelToPoint() {
  const [name, x, z] = waypoint()
  if (name === 'Alta Vista' || name === 'Carrera Guri') return driveAltaVista()
  if (name?.includes('Loyola') && Object.hasOwn(approaches, name)) {
    stop()
    Object.assign(car, { x: 1856.6, z: -363.6, a: Math.PI / 2 })
    Object.assign(player, car)
    driving = true
    hoodView = false
    viewYaw = -0.06
    viewPitch = 0.06
    showMap(false)
    return
  }
  relocate(x, z, true)
  if (full) return
  const left = hyp(x - car.x, z - car.z)
  notice(name + (left > 135 ? ' · Last ' + metric(left) + ' on foot' : ''))
}
function inspectMap(u, v) {
  for (const [x0, z0, x1, z1, point, id] of hitLabels) {
    if (u >= x0 && v >= z0 && u <= x1 && v <= z1) return markPoint(point, id)
  }
  const [x, z] = unprojectMap(u, v)
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  if (zoomLevel < 0.18) return markPoint([tr('Marked location'), x, z], -2, false)
  const b =
    (inFlight() && zoomLevel >= 0.65 && districtPick(x, z)) ||
    cell(x, z)[1].find((b) => touches(x, z, b.b) && inside(x, z, b[2]))
  if (b) {
    const site = districtModels.get(b)
    const campus = campusDestinations.get(b)
    if (campus) return markPoint(campus)
    if (site?.name) return markPoint(districtPoint(b, site), -2, false)
    const named = landmarks.find(([, px, pz]) => touches(px, pz, b.b) && inside(px, pz, b[2]))
    if (named) return markPoint(named)
    if (site) return markPoint(districtPoint(b, site), -2, false)
  }
  const r = roadAt(x, z, cell(x, z)[0], 0, true)
  markPoint([r.d < 85 ? r.name : tr('Marked location'), x, z], -2, false)
}

// Defer normalizing several thousand names until someone uses search.
function foldName(s) {
  return s
    .normalize('NFD')
    .replace(/[’‘]/g, "'")
    .replace(/[\u0300-\u036f.]/g, '')
    .toLowerCase()
    .trim()
}
function findPlaces(query) {
  const aliases = {
    sprint: 'pique',
    ucab: 'ucab guayana',
    ibero: 'colegio iberoamericano',
    'ibero americano': 'colegio iberoamericano',
    'entrada ucab': 'entrada de la ucab guayana',
    'modulos ucab': 'modulos de la ucab',
    'ucab padel': 'padel ucab',
    'colegio ibero americano': 'colegio iberoamericano',
    'los proseres': 'colegio los proceres',
    'torres loefling': 'residencias loefling plaza',
    'loefling plaza': 'residencias loefling plaza',
    'loflin towers': 'residencias loefling plaza',
    'colegio gonzalo mendez': 'gonzalo mendez ii',
    'torre loefling': 'residencias loefling plaza',
    'torres loflin': 'residencias loefling plaza',
    'torre loflin': 'residencias loefling plaza',
    loflin: 'residencias loefling plaza',
    'gonzalo mendez': 'gonzalo mendez ii',
    loyola: 'colegio loyola gumilla',
    'plaza de los tubos': 'monumento de las grapas',
    'plaza benvenuto barsanti': 'monumento de las grapas',
    villalatina: 'villa latina',
    'urb villa latina': 'villa latina',
    'urbanizacion villa latina': 'villa latina',
    'villa latina los olivos': 'villa latina',
    'plaza navidad': 'plaza de la navidad',
    'plaza la navidad': 'plaza de la navidad',
    'parque la navidad': 'plaza de la navidad',
    'parque de la navidad': 'plaza de la navidad',
    'el italo': 'centro italo venezolano',
    'piscina del italo': 'piscinas del italo',
    'club italo': 'centro italo venezolano',
    'colegio loyola gumila': 'colegio loyola gumilla',
    'estadio cachamay': 'cte cachamay',
    'centro comercial costa america': 'cc costa america',
    lagars: "lagar's",
    'universidad catolica andres bello': 'ucab guayana',
  }
  const key = foldName(query)
  const q = Object.hasOwn(aliases, key) ? aliases[key] : key
  if (!q) return []
  if (!searchIndex) {
    const entries = sites
      .map((p, i) => [p, i])
      .concat(
        [...extraDestinations.values()].map((p) => [p, -2]),
        highlights.map((p) => [p, -2]),
        [...secondaryViews.values()].map((p) => [p, -2]),
        [...districtModels]
          .filter(([, m]) => m.name)
          .map(([block, m]) => [districtPoint(block, m), -2]),
        landmarks.map((p) => [p, -2])
      )
    entries.push([['Pique · Avenida Loefling', 2515.9, 1256.3, 'race'], -2])
    for (const [name, w, , coords] of city.roads)
      if (name && w >= 4) {
        const i = 2 * Math.floor(coords.length / 4)
        entries.push([
          [name, (coords[i - 2] + coords[i]) / 2, (coords[i - 1] + coords[i + 1]) / 2, 'road'],
          -2,
        ])
      }
    searchIndex = entries
      .filter(([[, x, z]]) => inPlayArea(x, z))
      .map(([p, id]) => [p, id, foldName(p[0])])
  }
  const found = [],
    seen = new Set()
  for (const [p, id, key] of searchIndex) {
    const pos = key.indexOf(q)
    if (pos < 0) continue
    const distance = hyp(p[1] - target().x, p[2] - target().z)
    found.push([
      p,
      id,
      (key === q ? -2 : pos === 0 ? -1 : 0) +
        (id >= 0
          ? -0.5
          : Object.hasOwn(viewpoints, p[0])
            ? -0.28
            : districtSelection(p)
              ? -0.14
              : 0) +
        key.length * 0.001 +
        distance * 0.000001,
      key,
      distance,
    ])
  }
  const result = []
  for (const row of found.sort((a, b) => a[2] - b[2])) {
    const [p, id, , key] = row
    if (seen.has(key)) continue
    if (id >= 0 || p[3] === 'road') seen.add(key)
    if (result.some(([o, , , k]) => key === k && hyp(o[1] - p[1], o[2] - p[2]) < 150)) continue
    result.push(row)
    if (result.length === 12) break
  }
  return result
}
function closeSearch() {
  search.blur()
  search.value = ''
  matches.hidden = true
  matches.replaceChildren()
  highlight = -1
}
function showMatches() {
  highlight = -1
  matches.replaceChildren()
  matches.hidden = !search.value.trim()
  if (matches.hidden) return
  for (const [p, id, , , distance] of findPlaces(search.value)) {
    const [name, , , kind] = p,
      btn = document.createElement('button')
    btn.innerHTML = icon('location', 20) + '<span></span><small></small>'
    btn.querySelector('span').textContent = name
    btn.querySelector('small').textContent =
      id >= 0
        ? kind
        : metric(distance) +
          ' · ' +
          tr(
            kind === 'district'
              ? 'Neighborhood'
              : kind === 'road'
                ? 'Street'
                : kind === 'building'
                  ? 'Building'
                  : 'Landmark'
          )
    btn.onclick = () => {
      if (p[3] === 'race') {
        closeSearch()
        $('racePin').click()
      } else markPoint(p, id)
    }
    matches.appendChild(btn)
  }
  if (!matches.children.length) matches.textContent = tr('No places found')
  matches.scrollTop = 0
}
search.oninput = search.onfocus = showMatches
search.onkeydown = (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearch()
    return
  }
  let nodes = matches.children
  if (e.key === 'Enter') {
    e.preventDefault()
    nodes[Math.max(0, highlight)]?.click()
    return
  }
  if (!nodes.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
  e.preventDefault()
  nodes[highlight]?.classList.remove('highlight')
  highlight = (highlight + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length
  nodes[highlight].classList.add('highlight')
  nodes[highlight].scrollIntoView({ block: 'nearest' })
}
document.addEventListener('pointerdown', (e) => {
  if ((!matches.hidden || document.activeElement === search) && !$('finder').contains(e.target)) {
    tap = null
    closeSearch()
  }
})
let tap
function pointerPair() {
  const [[x, y], [u, v] = [x, y]] = [...mapPointers.values()]
  return [(x + u) / 2, (y + v) / 2, hyp(u - x, v - y)]
}
mapCanvas.oncontextmenu = (e) => e.preventDefault()
mapCanvas.onpointerdown = (e) => {
  if (e.altKey && e.button === 0) {
    moveSim(['', ...unprojectMap(e.clientX, e.clientY)], false, true)
    return
  }
  if (e.button !== 0 && !(inFlight() && e.button === 2)) return
  mapCanvas.setPointerCapture(e.pointerId)
  mapPointers.set(e.pointerId, [e.clientX, e.clientY])
  tap = e.button === 0 && mapPointers.size === 1 ? [e.clientX, e.clientY] : null
}
mapCanvas.onpointermove = (e) => {
  if (!mapPointers.has(e.pointerId)) return
  if (tap && hyp(e.clientX - tap[0], e.clientY - tap[1]) < 4) return
  tap = null
  const [x, y, d] = pointerPair()
  mapPointers.set(e.pointerId, [e.clientX, e.clientY])
  const [u, v, r] = pointerPair()
  if (inFlight() && (e.buttons === 2 || e.shiftKey)) {
    setHeading((u - x) * 0.006, (v - y) * 0.24)
    return
  }
  const [wx, wz] = unprojectMap(x, y),
    [nx, nz] = unprojectMap(u, v)
  centerX += wx - nx
  centerZ += wz - nz
  limitMap()
  if (d > 2 && r > 2) mapZoom(r / d, u, v)
}
mapCanvas.onpointerup = (e) => {
  if (!mapPointers.delete(e.pointerId)) return
  if (tap) inspectMap(e.clientX, e.clientY)
  tap = null
}
mapCanvas.onpointercancel = mapCanvas.onlostpointercapture = (e) => {
  if (mapPointers.delete(e.pointerId)) tap = null
}
mapCanvas.onwheel = (e) => {
  e.preventDefault()
  mapZoom(
    Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1) * (e.ctrlKey ? 0.01 : 0.0025), -1, 1)),
    e.clientX,
    e.clientY
  )
}

// Encode only on request. Reading the WebGL canvas in the render turn avoids
// keeping a full-resolution drawing buffer alive during normal gameplay.
function savePhoto() {
  if (!scene3d) return
  const source = scene3d.capture()
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const c = canvas.getContext('2d')
  c.drawImage(source, 0, 0)
  const credit =
    '© OpenStreetMap contributors' +
    (full && inFlight()
      ? '   ·   Contains modified Copernicus Sentinel data 2024 · Google Open Buildings v1 & v3 · Sentinel-2 2017–26'
      : '')
  const size = Math.max(11, Math.round(canvas.width / 115))
  c.font = size + 'px Arial'
  c.fillStyle = '#0c2033af'
  c.fillRect(
    0,
    canvas.height - size * 2,
    Math.min(canvas.width, c.measureText(credit).width + 24),
    size * 2
  )
  c.fillStyle = '#fff'
  c.fillText(credit, 10, canvas.height - size * 0.6, canvas.width - 20)
  const tag = full ? 'aerial' : 'street'
  canvas.toBlob(
    (blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'puerto-ordaz-' + tag + '.jpg'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    },
    'image/jpeg',
    0.93
  )
}

;
// Label priority and service pin placement for the aerial camera.
const placeOrder = [
  'airport',
  'park',
  'health',
  'market',
  'hotel',
  'culture',
  'school',
  'food',
  'civic',
  'building',
  'shop',
]
const sortedPlaces = landmarks
  .filter((p) => p[3] !== 'district')
  .sort((a, b) => placeOrder.indexOf(a[3]) - placeOrder.indexOf(b[3]))
const districts = landmarks.filter((p) => p[3] === 'district')
function positionIssues(c, reserve, px, py, W, H, s) {
  const compact = s < 0.032 || W < 650 || H < 540
  const positions = []
  for (const [i, site] of issueSites.entries()) {
    const pin = $('mapPins').children[i]
    const [x, y] = projectMap(sites[site][1], sites[site][2])
    pin.hidden = x < 0 || y < 0 || x > W || y > H
    if (pin.hidden) continue
    pin.classList.toggle('smallPin', compact)
    // Offset labels from their anchors when the whole city fits on a phone.
    const margin = compact ? 46 : 92
    let u = clamp(x, margin, W - margin)
    const spacing = compact ? 72 : 83
    const phone = issueView && W <= 650 && H >= 580
    const high = phone ? 205 : W <= 1020 && u > W - 250 ? 186 : 62
    const low = H - (phone ? 188 : 46)
    const anchor = clamp(y, high, low)
    // The avatar is drawn above its ground point. Check its full footprint.
    // Among the free rows choose the one closest to the projected location.
    // All constraints have a top and bottom, so only their edges can win.
    let v = anchor,
      best = Infinity
    function consider(row) {
      const offset = Math.abs(row - anchor)
      if (offset >= best || row < high || row > low) return
      if (Math.abs(u - px) < margin + 34 && row > py - 110 && row < py + 57) return
      for (const [a, b] of positions)
        if (Math.abs(u - a) < margin * 2 && Math.abs(row - b) < spacing - 0.1) return
      best = offset
      v = row
    }
    function fitColumn() {
      consider(anchor)
      consider(py + 57)
      consider(py - 110)
      for (const [, row] of positions) {
        consider(row + spacing)
        consider(row - spacing)
      }
      consider(high)
      consider(low)
    }
    fitColumn()
    // On narrow phones the mayor can occupy an entire free row.
    // Try a neighbouring column before allowing a pin to cover the avatar.
    if (!Number.isFinite(best)) {
      const start = u
      for (const column of [margin, W - margin].sort((a, b) => Math.abs(a - x) - Math.abs(b - x))) {
        u = column
        fitColumn()
        if (Number.isFinite(best)) break
        u = start
      }
    }
    if (hyp(u - x, v - y) > 4) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.strokeStyle = '#36435099'
      c.lineWidth = 1.5
      c.stroke()
    }
    pin.style.left = u + 'px'
    pin.style.top = v + 'px'
    reserve(u, v - 16, margin * 2, spacing)
    positions.push([u, v])
  }
}

;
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
  const skin = (col, rows) => profile(frame, col, rows, hero ? 44 : 16, 0.34)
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
  const windows = skin(
    glass,
    cabin([
      [belt - 0.021, w - 0.055, front, glassBack],
      [roof - 0.086, w - 0.17, header, roofBack],
    ])
  )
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
      const wheel = (color, x, radius, t) => {
        const part = piece(frame, tires, color, s * x, r, end * axle, radius, t, radius)
        part.rotation.z = Math.PI / 2
        return part
      }
      wheel(0x1f2023, w - 0.064, r, 0.115)
      wheel(chrome, w + 0.049, r * 0.602, 0.019).userData.rim = !hero
      if (hero) {
        wheel(0x39404a, w + 0.071, r * 0.514, 0.008)
        for (let i = 0; i < 5; i++)
          add(0xb4bac0, s * (w + 0.079), r, end * axle, 0.015, 0.042, r * 0.99).rotation.x =
            (i * Math.PI) / 5
        wheel(chrome, w + 0.09, 0.071, 0.01)
      }
      const handle = end < 0 ? (truck ? -0.414 : -0.134) : truck ? 0.5 : 0.944
      add(chrome, s * (w - 0.009), belt - 0.145, handle, 0.046, 0.038, 0.148)
      add(0x373d41, s * w, belt - 0.359, handle + 0.15, 0.01, 0.49, 0.012)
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
  // Keep the tailgate recess, high brake light and bumper in the shared
  // traffic mesh. Plate quads stay separate so their numbers can vary.
  if (!hero) {
    add(rubber, 0, belt - 0.231, d - 0.007, 0.57, 0.227, 0.071)
    add(chrome, 0, belt - 0.093, d - 0.021, truck ? 0.68 : 0.96, 0.034, 0.076)
    add(0x951e1a, 0, roof - 0.131, roofBack + 0.049, 0.33, 0.039, 0.043)
    add(0x30343a, 0, r - 0.051, d - 0.03, 1.46, 0.089, 0.095)
  }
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

;
// A flow is parameterised by distance from the start of a mapped way.
// Re-indexing after a camera move never resets the phase of a vehicle.
for (const id of oneWay) city.roads[Math.abs(id) - 1][4] = Math.sign(id)
const baseballWalks = new Set([
  [1400, -1922, 1405, -1913, 1402, -1908, 1410, -1904],
  [1407, -1924, 1412, -1913, 1418, -1908],
  [1402, -1916, 1397, -1911, 1396, -1906, 1401, -1903, 1415, -1898],
])
const plazaWalks = [
  ...baseballWalks,
  [-832, 313, -779, 297],
  [-1889, 872, -1884, 875, -1887, 882],
  [-3285, 1075, -3249, 1058, -3227, 1049],
  [-3018, 2286, -3018, 2265],
  [1744, -1456, 1760, -1451],
  [-687, 1247, -675, 1236],
  [-665.4, 1238.0, -669.0, 1241.5, -673.1, 1245.6, -674.1, 1246.7],
  [-666.1, 1241.1, -668.7, 1238.3, -671.7, 1236.6, -675.5, 1239.0],
  [960, -2258, 985, -2247],
  [723, 1077, 727, 1106],
  [-39, 44, -53, 35, -65, 43],
  [2246, 1594, 2282, 1604],
  [-825, 301, -789, 309],
  [783, -960, 817, -962],
  [782, -957, 798, -949],
  [1994, -110, 2018, -130],
  [2245, 1582, 2282, 1592],
  [-1364, 447, -1325, 434],
  [-1355, 452, -1319, 440],
  [1912, -470, 1912, -424],
  [3517, -1875, 3517, -1800],
  [455.2, 1476.4, 465.0, 1485.0, 476.0, 1492.0],
  [452.0, 1479.0, 461.9, 1487.4, 471.2, 1493.4],
  [450.3, 1484.6, 456.7, 1487.7, 460.7, 1490.8, 468.7, 1498.4],
  // Paths through the forecourts, clear of parking bays.
  [4576.7, -2175.1, 4578.0, -2168.9, 4580.5, -2162.4],
  [953.7, -2184.2, 947.2, -2187.4, 946.7, -2193.2, 951.1, -2202.2, 956.0, -2205.3],
  [-5.0, 1762.0, 12.0, 1762.0, 19.0, 1763.0, 24.0, 1761.0],
  [488.0, -481.0, 499.0, -481.0, 502.0, -483.0, 502.0, -488.0],
]
function localWays(p, roads, radius = 200) {
  const nearby = []
  function add(w, points, walk, direction = 0, motorway = false) {
    let chainage = 0
    const seed = Math.abs(Math.round(points[0] * 137 + points[1] * 79))
    // Keep density constant for the entire way so vehicles and pedestrians
    // never change phase when crossing a tile or a district boundary.
    const residential =
      !walk &&
      !motorway &&
      !commercialDistrict(points[0], points[1]) &&
      (w < 9 || Math.abs(points[0]) > 1100 || Math.abs(points[1]) > 700)
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2],
        z = points[i - 1],
        u = points[i] - x,
        v = points[i + 1] - z,
        l = hyp(u, v)
      if (l < 0.001) continue
      const dx = u / l,
        dz = v / l
      const s = clamp((p.x - x) * dx + (p.z - z) * dz, 0, l)
      const dist = hyp(x + dx * s - p.x, z + dz * s - p.z)
      if (dist < radius)
        nearby.push({
          x,
          z,
          dx,
          dz,
          w,
          walk,
          baseball: walk && baseballWalks.has(points),
          motorway,
          residential,
          direction,
          seed,
          chainage,
          dist,
          lo: Math.max(0, s - radius - 4),
          hi: Math.min(l, s + radius + 4),
        })
      chainage += l
    }
  }
  for (const path of plazaWalks) add(0, path, true)
  for (const [name, width, , path, direction] of roads)
    if (width >= 7 && width < 18) add(width, path, false, direction, name === 'Autopista Guayana')
  return nearby.sort((a, b) => a.dist - b.dist)
}
function sampleFlow(way, time, pedestrian, sign, visit) {
  const { walk, w, seed, chainage, lo, hi, dx, dz, x, z } = way
  if (pedestrian && way.motorway) return
  if (!pedestrian && (walk || (way.direction && sign !== way.direction))) return
  const step = way.motorway
    ? 52
    : pedestrian
      ? walk
        ? way.baseball
          ? 4
          : 10
        : 15
      : way.direction
        ? 31
        : w >= 9
          ? 41
          : 51
  const speed = pedestrian ? 1.18 + (seed % 4) * 0.09 : 6.8 + (seed % 5) * 0.72
  const phase = sign * speed * time + (seed % step) + (sign === 1 ? step * 0.42 : 0) - chainage
  const verge = walk ? 0.49 : w * 0.5 + 1.44
  for (let k = Math.ceil((lo - phase) / step); k * step + phase < hi; k++) {
    const t = k * step + phase,
      id = Math.abs(seed + k * 17 + (sign < 0 ? 11 : 0))
    if (way.residential && id % (pedestrian ? 3 : 2)) continue
    const bus = !pedestrian && w >= 9 && id % 7 === 0
    const lane = way.direction && !bus && id % 2 ? -1 : 1
    const laneDistance = way.motorway
      ? 1.88 / w
      : way.direction && w >= 13
        ? id % 3 === 0
          ? 0.375
          : 0.125
        : 0.23
    const offset = sign * (pedestrian ? verge : w * laneDistance * lane)
    visit(x + dx * t - dz * offset, z + dz * t + dx * offset, -atan2(dx * sign, -dz * sign), id, bus)
  }
}

// The promenade and court surfaces sit on top of the road datum. Keep
// both the walkers' shoes and the contact discs on the finished floor.
function walkingHeight(x, z) {
  if (Math.abs(x + 3018) < 7.93 && Math.abs(z - 2274) < 15.98) return 0.115
  if (Math.abs(x - 460) < 21 && Math.abs(z - 1490) < 21) {
    const along = Math.abs((x - 460) * 0.8 + (z - 1490) * 0.6)
    const across = Math.abs((z - 1490) * 0.8 - (x - 460) * 0.6)
    if (along < 14 && across < 8) return 0.078
    if (along < 16 && across < 12) return 0.066
  }
  return bridgeRise(x, z, true) || loyolaRise(x, z)
}
function createAvenues({
  texture,
  plates,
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
}) {
  const bus = new T.Group()
  const body = 0xffedc8,
    glass = 0x243849,
    trim = 0x067d80
  profile(
    bus,
    body,
    [
      [0.39, 1.13, 4.7],
      [0.67, 1.2, 4.86],
      [1.38, 1.2, 4.86],
      [2.96, 1.16, 4.78],
      [3.13, 1.04, 4.54],
    ],
    20,
    0.19
  )
  box(bus, glass, 0, 2.13, -4.83, 2.2, 1.29, 0.11)
  box(bus, glass, 0, 2.13, 4.82, 2.08, 1.04, 0.11)
  for (let k = -3; k <= 3; k++) box(bus, 0x34424c, 0, 1.16 + k * 0.082, 4.879, 1.59, 0.044, 0.058)
  box(bus, trim, 0, 1.57, 4.89, 2.12, 0.09, 0.052)
  box(bus, 0x99332d, 0, 2.87, 4.77, 0.67, 0.085, 0.094)
  box(bus, 0x171e25, 0, 2.75, -4.9, 1.94, 0.3, 0.07)
  for (let k = 0; k < 11; k++)
    box(bus, 0xfac452, (k - 5) * 0.113, 2.76, -4.944, 0.079, 0.09 + (k % 3) * 0.026, 0.02)
  box(bus, 0xc6c7c3, 0, 3.22, 0.92, 1.58, 0.24, 2.65)
  for (const side of [-1, 1]) {
    for (let j = -3; j <= 3; j++) box(bus, glass, 1.18 * side, 2.17, j * 1.21, 0.08, 1.14, 1.12)
    if (side === 1) {
      for (const pos of [-3.59, 1.26]) {
        box(bus, glass, 1.229, 1.59, pos, 0.063, 2.41, 1.16)
        for (const k of [-1, 0, 1])
          box(bus, 0x878780, 1.265, 1.59, pos + k * 0.54, 0.035, 2.39, 0.046)
        box(bus, 0xdbaa35, 1.258, 0.54, pos, 0.08, 0.071, 1.14)
      }
    }
    box(bus, trim, 1.2 * side, 1.29, 0, 0.05, 0.44, 8.93)
    box(bus, 0xf7a726, 1.2 * side, 0.95, 0, 0.05, 0.126, 8.93)
    box(bus, 0x263238, 1.29 * side, 2.28, -4.43, 0.21, 0.46, 0.18)
    for (const end of [-1, 1]) {
      piece(bus, tires, 0x242327, side * 1.16, 0.51, end * 2.97, 0.525, 0.25, 0.525).rotation.z =
        Math.PI / 2
      piece(bus, tires, 0xa6a7a6, side * 1.3, 0.51, end * 2.97, 0.29, 0.08, 0.29).rotation.z =
        Math.PI / 2
      box(bus, end > 0 ? 0xb62c23 : 0xfff5be, side * 0.84, 0.93, end * 4.85, 0.32, 0.19, 0.08)
    }
  }
  for (let i = 0; i < 4; i++) box(bus, 0x32404b, 0, 0.86 + i * 0.12, -4.864, 1.23, 0.055, 0.03)
  for (const s of [-1, 1]) {
    box(bus, trim, 0, 0.69, s * 4.86, 2.14, 0.133, 0.051)
    box(bus, 0xffbc3e, 0, 1.38, s * 4.85, 2.24, 0.11, 0.04)
    for (const j of [-1, 1]) {
      box(bus, 0x4d3131, j * 0.95, 1.05, s * 4.837, 0.21, 0.68, 0.1)
      for (const k of [0, 1, 2])
        box(
          bus,
          s < 0 ? 0xf2eebe : k === 1 ? 0xffb92e : 0xf03422,
          j * 0.95,
          0.84 + 0.208 * k,
          s * 4.91,
          0.157,
          0.155,
          0.073
        )
    }
  }
  mergeRigid(bus)
  function pedestrian(detail, uniform = false) {
    const shape = detail ? smallOval : new T.SphereGeometry(1, 5, 3)
    const walker = new T.Group(),
      skin = 0xba784d,
      denim = uniform ? 0xe3e2d9 : 0x384459
    const oval = (color, ...dims) => piece(walker, shape, color, ...dims)
    profile(
      walker,
      0xffffff,
      [
        [0.82, 0.166, 0.125],
        [1.05, 0.158, 0.106],
        [1.31, 0.217, 0.125],
        [1.4, 0.16, 0.088],
        [1.425, 0.09, 0.084],
      ],
      9
    )
    oval(skin, 0, 1.45, 0, 0.078, 0.11, 0.078)
    oval(skin, 0, 1.578, -0.016, 0.105, 0.141, 0.111)
    oval(0x312524, 0, 1.655, 0.009, 0.12, 0.103, 0.123)
    oval(0x312524, 0, 1.597, 0.053, 0.115, 0.092, 0.092)
    oval(denim, 0, 0.838, 0, 0.18, 0.111, 0.125)
    for (const side of [-1, 1]) {
      if (detail || uniform) {
        oval(0x37282a, side * 0.043, 1.588, -0.116, 0.014, 0.009, 0.007)
        oval(skin, side * 0.1, 1.56, -0.014, 0.018, 0.035, 0.019)
        oval(0x543333, side * 0.012, 1.516, -0.113, 0.017, 0.004, 0.006)
      }
      oval(0xffffff, side * 0.211, 1.292, 0, 0.07, 0.118, 0.086)
      oval(skin, side * 0.231, 1.14, 0, 0.048, 0.154, 0.052)
      oval(skin, side * 0.244, 0.93, -0.029, 0.039, 0.151, 0.049)
      oval(denim, side * 0.089, 0.637, 0, 0.092, 0.265, 0.104)
      oval(denim, side * 0.099, 0.279, 0.001, 0.072, 0.246, 0.074)
      oval(0x302f32, side * 0.1, 0.065, -0.052, 0.079, 0.064, 0.144)
      oval(0xd0cabe, side * 0.1, 0.032, -0.052, 0.081, 0.032, 0.149)
    }
    if (uniform) {
      oval(0x1d3c78, 0, 1.698, 0, 0.135, 0.082, 0.143)
      oval(0x24386c, 0, 1.658, -0.119, 0.126, 0.017, 0.119)
      oval(0x322c29, 0, 1.576, 0.04, 0.119, 0.097, 0.111)
      oval(0xfcbb44, 0, 1.24, -0.116, 0.136, 0.03, 0.015)
      oval(0x423635, 0, 0.902, 0, 0.186, 0.029, 0.128)
    }
    if (detail) oval(skin, 0, 1.548, -0.123, 0.017, 0.026, 0.023)
    mergeRigid(walker)
    return walker
  }
  const cars = fleet.map((model) => pool(model, 48)),
    buses = pool(bus, 6),
    distantCars = pool(distantCar, 48),
    people = pool(pedestrian(true), 64),
    distantPeople = pool(pedestrian(false), 64),
    team = pool(pedestrian(false, true), 64),
    patrols = pool(patrolCar, 4)
  // Use one animated draw per level of detail. Use per-instance colour only
  // for the fabric so that shoes, hair and skin retain their own tones.
  const clock = { value: 0 }
  // Share the coachwork shader with the fleet. Only the light bar vertices use
  // the response phase, so this needs neither new lights nor a shadow pass.
  // One original decal shared by all units. Orient the door number independently
  // on each side so the lettering is never mirrored.
  const marking = texture?.(512, 256, (c) => {
    c.textAlign = 'center'
    c.fillStyle = '#171e2a'
    c.font = '900 114px Arial'
    c.fillText('255', 122, 222, 210)
    c.translate(126, 0)
    c.beginPath()
    c.moveTo(164, 45)
    c.quadraticCurveTo(256, 2, 348, 45)
    c.quadraticCurveTo(358, 190, 256, 233)
    c.quadraticCurveTo(154, 190, 164, 45)
    c.fillStyle = '#0656a6'
    c.fill()
    c.lineWidth = 6
    c.strokeStyle = '#ffffff'
    c.stroke()
    c.font = '900 34px Arial'
    c.fillStyle = '#ffffff'
    c.fillText('POLICÍA', 256, 76, 150)
    c.fillStyle = '#ffda51'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 23 : 53,
        a = (i * Math.PI) / 5
      c.lineTo(256 + r * Math.sin(a), 142 - r * Math.cos(a))
    }
    c.fill()
  })
  const response = { value: 0 }
  const finish = patrols.material
  patrols.material = finish.clone()
  patrols.material.onBeforeCompile = (shader) => {
    finish.onBeforeCompile(shader)
    shader.uniforms.response = response
    shader.uniforms.patrolMark = { value: marking }
    shader.vertexShader =
      'varying vec3 truckLocal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntruckLocal=position;'
      )
    shader.fragmentShader =
      'uniform sampler2D patrolMark; varying vec3 truckLocal;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if(abs(truckLocal.x)>.89 && abs(truckLocal.z)<2.29 && truckLocal.y>.48 && truckLocal.y<1.07){
          float h=truckLocal.y;
          if(h>.817 && h<.947)diffuseColor.rgb=h>.886?vec3(1.,.72,.02):vec3(.004,.23,.42);
          if(truckLocal.z>-1.16 && truckLocal.z<.71){
            float front=truckLocal.z<-.28?1.:0.;
            float u=front>.5?(truckLocal.z+.72)/.88:(truckLocal.z-.215)/.99;
            vec2 uvD=vec2(.25+.5*front-sign(truckLocal.x)*u*.5,(h-.48)/.59);
            vec4 decal=texture2D(patrolMark,uvD);
            diffuseColor.rgb=mix(diffuseColor.rgb,decal.rgb,decal.a);
          }
        }
      `
      )

    shader.fragmentShader =
      'uniform float response;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(coachwork.y>1.916 && max(vColor.r,vColor.b)>.6 && vColor.g<.3){
        float beacon=mix(.5+response,.5-response,step(vColor.r,vColor.b));
        outgoingLight+=vColor.rgb*(.32+beacon*1.65);
      }
      #include <opaque_fragment>`
      )
  }
  people.material = people.material.clone()
  // Use the same stride in the nearby shadow pass as in the colour pass.
  // Far walkers retain their contact discs, as do devices without shadows.
  function stride(shader, paint) {
    shader.uniforms.streetTime = clock
    shader.vertexShader =
      'uniform float streetTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float side=sign(position.x);
      float phase=streetTime*5.55+instanceMatrix[1][1]*115.;
      float swing=side*sin(phase);
      float leg=clamp(1.-position.y/.83,0.,1.);
      float arm=step(.19,abs(position.x))*clamp((1.32-position.y)*2.,0.,1.);
      transformed.z+=swing*(.255*leg-.18*arm);
      transformed.y+=max(0.,side*cos(phase))*.091*leg+.018*abs(swing);
      #ifdef PZO_FABRIC
      if(color.r<.98)vColor.xyz=color.xyz;
      float variation=fract(instanceMatrix[1][1]*27.35);
      if(color.r>.4 && color.r<.65)vColor.rgb*=.62+variation*.85;
      if(color.b>color.r && color.r<.1)vColor.rgb*=.56+variation*1.64;
      if(position.y>1.53 && color.r<.045 && position.z>.0){
        transformed.y-=max(0.,variation-.55)*.43;
        transformed.z+=max(0.,variation-.55)*.09;
      }
      #endif
    `
      )
    if (paint) shader.vertexShader = '#define PZO_FABRIC\n' + shader.vertexShader
  }
  people.material.onBeforeCompile = (shader) => stride(shader, true)
  people.castShadow = true
  people.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  people.customDepthMaterial.onBeforeCompile = (shader) => stride(shader, false)
  team.castShadow = true
  team.customDepthMaterial = people.customDepthMaterial
  team.material = distantPeople.material = people.material
  const disc = new T.CircleGeometry(1, 12)
  disc.rotateX(-Math.PI / 2)
  const shadows = new T.InstancedMesh(disc, shadeMat, 118)
  shadows.frustumCulled = false
  scene.add(shadows)
  const matrix = new T.Matrix4(),
    slope = new T.Matrix4(),
    v = new T.Vector3(),
    tint = new T.Color()
  const paint = [
    0xe9edee, 0x3d576f, 0xb3b4ac, 0xad3b2f, 0xe6ddd0, 0x436c86, 0x99aba9, 0x424a56, 0xf0efd9,
    0xde973f,
  ]
  const shirts = [
    0xdbb548, 0xa54131, 0xd4d3c5, 0x9bc4cf, 0x604a53, 0x27798f, 0x273743, 0xf0ede9, 0x34856e,
    0xcf734f, 0x3367a2,
  ]
  let ways = [],
    lastX = Infinity,
    lastZ = Infinity
  const groups = [...cars, distantCars, buses, people, distantPeople, team, patrols, shadows]
  return (p, yaw, aspect, time, gathering = false, boarding = false) => {
    const post = gathering ? trafficPost : null
    response.value =
      patrol.active || (post && hyp(p.x - post.x, p.z - post.z) < 100) ? 0.5 * sin(time * 8) : 0

    if (hyp(p.x - lastX, p.z - lastZ) > 36) {
      ways = localWays(p, near(p.x, p.z, 208)[0])
      lastX = p.x
      lastZ = p.z
    }
    plates?.clear()
    clock.value = time
    const sx = sin(yaw),
      sz = -cos(yaw)
    for (const mesh of groups) mesh.count = 0
    let walking = false,
      baseball = false,
      carCount = 0
    function place(x, z, a, id, bus, stationed = false) {
      // The two levels of detail share the same shadow and population budget.
      if (
        walking
          ? people.count + distantPeople.count + team.count >= 64
          : bus
            ? buses.count >= 6
            : carCount >= 48
      )
        return
      const dx = x - p.x,
        dz = z - p.z,
        along = dx * sx + dz * sz
      if (along < -14 || Math.abs(dx * sz - dz * sx) > 16 + (along + 12) * aspect * 0.71) return
      const range = dx * dx + dz * dz
      // Keep moving traffic out of the door swing and passenger close-up.
      if (boarding && !stationed && range < (bus ? 121 : 49)) return
      if (range > (walking ? 95 * 95 : 157 * 157)) return
      if (walking && (blocked(x, z) || groundsBlock(x, z, 0.25))) return
      // Yield at close range instead of removing actors as they touch the car.
      if (!stationed && driving && range < 100) {
        const side = dx * cos(car.a) + dz * sin(car.a)
        const along = dx * sin(car.a) - dz * cos(car.a)
        // Account for the length of crossing traffic, especially on narrow
        // streets where one car can be at right angles to the other.
        const relative = a + car.a
        const across = Math.abs(sin(relative)),
          aligned = Math.abs(cos(relative))
        const halfWidth = bus ? 1.32 : 1.02,
          halfLength = bus ? 5.8 : 2.3
        const gap = walking ? 1.34 : 1.04 + halfWidth * aligned + halfLength * across
        const clearance = walking ? 1.5 : 2.16 + halfLength * aligned + halfWidth * across
        const blend = clamp((clearance + 1.8 - Math.abs(along)) / 1.8, 0, 1)
        const offset = Math.sign(side || 1) * Math.max(0, gap - Math.abs(side)) * blend
        x += offset * cos(car.a)
        z += offset * sin(car.a)
      }
      const police =
        !walking && !bus && patrols.count < 4 && (stationed || (range < 65 ** 2 && id % 13 === 0))
      const mesh = police
        ? patrols
        : walking
          ? baseball
            ? team
            : range < 32 ** 2
              ? people
              : distantPeople
          : bus
            ? buses
            : range < 65 ** 2
              ? cars[fleetType(id)]
              : distantCars
      const deck = walking ? 0 : bridgeRise(x, z)
      const pitch = deck ? bridgePitch(x, z, a) : 0
      if (!walking && range < 32 ** 2)
        plates?.put(x, z, a, bus ? 3 : police ? 2 : fleetType(id), id, deck, pitch)
      if (!walking && !bus) carCount++
      const rise = walking ? (baseball ? 0.104 : walkingHeight(x, z)) : deck
      const scale = walking ? 0.93 + (id % 15) * 0.01 : 1
      matrix.makeRotationY(a)
      if (pitch) matrix.multiply(slope.makeRotationX(pitch))
      matrix.scale(v.set(scale, scale, scale)).setPosition(x, rise, z)
      mesh.setMatrixAt(mesh.count, matrix)
      if (!bus && !police)
        mesh.setColorAt(
          mesh.count,
          tint.setHex(
            walking ? (baseball ? 0x284ea2 : shirts[id % shirts.length]) : paint[id % paint.length]
          )
        )
      mesh.count++
      matrix.makeRotationY(a)
      if (pitch) matrix.multiply(slope)
      matrix
        .scale(v.set(walking ? 0.34 : bus ? 1.97 : 1.62, 1, walking ? 0.49 : bus ? 6.14 : 3.38))
        .setPosition(x, rise + 0.029, z)
      shadows.setMatrixAt(shadows.count++, matrix)
    }
    place(altaPatrol.x, altaPatrol.z, -altaPatrol.angle, 15341, false, true)
    if (post) place(post.x, post.z, -post.angle, 15340, false, true)
    if (Math.abs(p.x + 1872) < 160 && Math.abs(p.z - 876) < 160)
      terminalBuses.forEach((b, i) => place(b.x, b.z, -b.angle, 120 + i, true))
    for (const way of ways) {
      for (const sign of [-1, 1]) {
        walking = false
        sampleFlow(way, time, false, sign, place)
        if (way.dist < 110) {
          walking = true
          baseball = way.baseball
          sampleFlow(way, time, true, sign, place)
        }
      }
    }
    plates?.flush()
    for (const m of groups)
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
  }
}

// Fictional traffic rules. A brief spike won't summon a patrol. Clearing the
// warning takes two continuous seconds at the requested speed or lower.
function trafficWatch() {
  let fast = 0,
    calm = 0,
    warning = false
  return {
    get active() {
      return warning
    },
    step(dt, kmh, inCar) {
      if (!inCar) {
        fast = calm = 0
        warning = false
      } else if (!warning) {
        fast = kmh > 70 ? fast + dt : 0
        if (fast >= 1) {
          fast = 0
          warning = true
          return 'alert'
        }
      } else {
        calm = kmh <= 50 ? calm + dt : 0
        if (calm >= 2) {
          calm = 0
          warning = false
          return 'clear'
        }
      }
    },
  }
}
const patrol = trafficWatch()
function updatePatrol(dt) {
  const event = patrol.step(dt, Math.round(Math.abs(speed) * 3.6), driving)
  if (event === 'alert')
    notice(
      lang === 'es'
        ? 'Policía municipal · Baja a 50 km/h por 2 segundos.'
        : 'Municipal police · Slow to 50 km/h for 2 seconds.'
    )
  if (event === 'clear')
    notice(lang === 'es' ? 'Policía municipal · Puedes continuar.' : 'Municipal police · All clear.')
}
function patrolPrompt() {
  if (!patrol.active) return ''
  return (
    '<span class="trafficNotice">' + (lang === 'es' ? 'Patrulla' : 'Patrol') + ' · ≤ 50 km/h</span>'
  )
}
function buildPatrol(garage) {
  const white = 0xf7f8fa,
    black = 0x1e252a
  const vehicle = buildVehicle(garage, 2, white)
  const panel = (...dims) => garage.box(vehicle, ...dims)
  // Roof beacon, bed rack and the projecting brush guard from the reference.
  panel(black, 0, 1.89, -0.13, 1.46, 0.06, 0.25)
  panel(white, 0, 1.994, -0.13, 0.23, 0.15, 0.236)
  panel(black, 0, 1.78, 0.94, 1.56, 0.082, 0.082)
  panel(black, 0, 0.56, -2.567, 1.97, 0.224, 0.147)
  panel(black, 0, 1.118, -2.581, 1.1, 0.084, 0.08)
  // Tailgate plane closes the gap between the rounded shell and lamp corners.
  panel(white, 0, 0.788, 2.358, 1.78, 0.66, 0.274)
  panel(black, 0, 0.441, 2.472, 1.86, 0.134, 0.158)
  panel(0xffdb55, 0, 0.651, 2.516, 1.78, 0.064, 0.021)
  panel(0x0275ab, 0, 0.589, 2.516, 1.78, 0.061, 0.021)
  for (const side of [-1, 1]) {
    panel(black, side * 0.55, 1.83, -0.13, 0.133, 0.12, 0.16)
    panel(side === 1 ? 0x045afd : 0xf32330, side * 0.41, 1.994, -0.13, 0.58, 0.15, 0.23)
    panel(black, side * 0.75, 1.45, 0.94, 0.082, 0.68, 0.082)
    panel(black, side * 0.77, 1.46, 1.23, 0.077, 0.86, 0.072).rotation.x = -0.83
    panel(black, side * 0.534, 0.89, -2.61, 0.077, 0.584, 0.08).rotation.x = 0.12
    panel(black, side * 0.743, 0.747, -2.581, 0.41, 0.071, 0.075)
    panel(black, side * 0.919, 0.65, -2.584, 0.07, 0.282, 0.08).rotation.z = -side * 0.27
    panel(black, side * 0.98, 0.329, 0, 0.141, 0.08, 2.046)
  }
  return vehicle
}

;
// Locations approximate reported stretches. See docs/road-wear.md.
const streetLife = (() => {
  const holes = [
    // Game placements on the actual driving line. These are fictional.
    ['Paseo Las Américas', -99, -265, 0],
    ['Paseo Las Américas', -508, -116, 0],
    ['Carrera Churum Merú', -779, 276, 0],
    ['Avenida Paseo Caroní', -839, 578, 0],
    ['Carrera Querecure', -3087, 2062, 1],
    ['Carrera Querecure', -3268, 1610, -1],
    ['Avenida Principal de Unare', -3818, 3312, 1],
    ['Avenida Principal de Unare', -3780, 2350, -1],
    ['Carrera Roma', 203, 984, 1],
    ['Paseo Rotario', 1174, -1865, -1],
  ].map(([name, x, z, side]) => {
    const r = roadAt(
      x,
      z,
      city.roads.filter((r) => r[0] === name)
    )
    return { x: r.x + side * 1.15 * cos(r.a), z: r.z + side * 1.15 * sin(r.a), name }
  })
  function paintHoles(c, x, z) {
    for (const h of holes) {
      if (!touches(h.x, h.z, [x, z, x + tile, z + tile], 2)) continue
      c.save()
      c.translate(h.x, h.z)
      c.rotate(h.x)
      c.scale(1.48, 1.3)
      for (const [r, color] of [
        [1.05, '#b8a58b'],
        [0.85, '#17181c'],
        [0.62, '#312e2b'],
      ]) {
        c.beginPath()
        for (let i = 0; i < 13; i++) {
          const a = (TAU * i) / 13,
            s = r * (0.87 + 0.14 * sin(h.z + i * 43))
          c.lineTo(cos(a) * s, sin(a) * s * 0.77)
        }
        c.closePath()
        c.fillStyle = color
        c.fill()
      }
      c.restore()
    }
  }
  const phrases = [
    '¡Epa!',
    '¡Cuidao, chamo!',
    '¿Tas loco?',
    '¡Mosca!',
    '¡Ay, chamo!',
    '¿En serio?',
    '¡Epa, vale!',
    '¿Pa’ dónde vas?',
    '¡Frena, pana!',
    '¡Ay, Dios mío!',
    '¡Señor, por favor!',
    '¡Tenga cuidado!',
    '¡Qué fue, pues!',
    '¿No me viste?',
    '¡Ay, vale!',
    '¡Qué susto!',
    '¡Suave ahí!',
    '¡Mira, chico!',
  ]
  let queue = [],
    previous = -1,
    hide,
    playing
  // The voice stays at the encounter while the car pulls away.
  function voiceLevel(x, z) {
    const meters = Math.hypot(car.x - x, car.z - z)
    return 0.68 / Math.sqrt(1 + (Math.max(0, meters - 3) / 13) ** 2)
  }
  function shout(x, z) {
    if (!queue.length) {
      queue = phrases.map((_, i) => i)
      for (let i = queue.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1))
        ;[queue[i], queue[j]] = [queue[j], queue[i]]
      }
      if (queue.at(-1) === previous) queue.unshift(queue.pop())
    }
    const index = (previous = queue.pop())
    const caption = $('streetCall')
    caption.hidden = false
    caption.textContent = phrases[index]
    clearTimeout(hide)
    hide = setTimeout(() => (caption.hidden = true), 1500)
    playing?.pause()
    playing = $('voice' + index)
    if (playing) {
      playing.currentTime = 0
      const clip = playing
      function follow() {
        if (clip !== playing || clip.paused || clip.ended) return
        clip.volume = voiceLevel(x, z)
        requestAnimationFrame(follow)
      }
      clip.volume = voiceLevel(x, z)
      clip
        .play()
        .then(follow)
        .catch(() => {})
    }
  }
  let bumpTimer,
    lastHit = -10,
    lastCall = -10,
    lastHole = -10,
    intensity = 0
  function impact(time, scale) {
    lastHit = time
    intensity = scale * Math.min(1, Math.abs(speed) / 12)
    speed *= 0.78
  }
  function bump(time) {
    const age = time - lastHit
    return age >= 0 && age < 0.44 ? intensity * sin(age * 32) * Math.exp(-age * 7) : 0
  }
  // Distance to the car's longitudinal axis, with rounded ends. Sample the
  // length of longer vehicles so a side scrape counts without a broad radius.
  function contact(x, z, a, bus, walking) {
    const dx = x - car.x,
      dz = z - car.z
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) return false
    const across = dx * cos(car.a) + dz * sin(car.a),
      along = dx * sin(car.a) - dz * cos(car.a)
    const n = walking ? 0 : bus ? 4 : 1
    const r = walking ? 1.24 : bus ? 2.14 : 1.84
    for (let i = -n; i <= n; i++) {
      const u = across + i * 1.15 * sin(a + car.a),
        v = along - i * 1.15 * cos(a + car.a)
      if (u * u + Math.max(0, Math.abs(v) - 1.22) ** 2 < r * r) return true
    }
    return false
  }
  let ways = [],
    cx = Infinity,
    cz = Infinity,
    lastSample = -10
  function step(time) {
    if (Math.abs(speed) < 0.35 || time - lastSample < 0.021) return
    lastSample = time
    if (time - lastHole > 1.2 && holes.some((h) => (h.x - car.x) ** 2 + (h.z - car.z) ** 2 < 3.1)) {
      lastHole = time
      lastHit = time
      intensity = 0.23 * Math.min(1, Math.abs(speed) / 9)
      speed *= 0.91
      if (typeof document !== 'undefined') {
        const tag = $('roadBump')
        if (tag) {
          tag.hidden = false
          tag.textContent = lang === 'es' ? '¡Hueco!' : 'Pothole!'
          clearTimeout(bumpTimer)
          bumpTimer = setTimeout(() => (tag.hidden = true), 950)
        }
      }
    }
    if (hyp(car.x - cx, car.z - cz) > 10) {
      cx = car.x
      cz = car.z
      ways = localWays(car, near(cx, cz, 30)[0], 23)
    }
    const vehicle = (x, z, a, id, bus) => {
      if (time - lastHit > 0.85 && contact(x, z, a, bus, false)) impact(time, 0.21)
    }
    const pedestrian = (x, z, a) => {
      if (
        time - lastCall > 2.4 &&
        contact(x, z, a, false, true) &&
        !blocked(x, z) &&
        !groundsBlock(x, z, 0.25)
      ) {
        lastCall = time
        shout(x, z)
      }
    }
    for (const way of ways)
      for (const sign of [-1, 1]) {
        if (time - lastHit > 0.85) sampleFlow(way, time, false, sign, vehicle)
        if (time - lastCall > 2.4) sampleFlow(way, time, true, sign, pedestrian)
      }
  }
  return { step, contact, bump, paintHoles, holes, impact }
})()

;
// Cache how much of the sky the static architecture blocks at street level.
// The four channels measure coverage at successive heights. Averaging heights
// directly would let one tall mast darken an entire entrance.
// At 0.5 m per texel, moving 32 m preserves alignment through mip 6.
function skyPatchCenter(x, z) {
  return [Math.round(x / 32) * 32, Math.round(z / 32) * 32]
}
function createSkylight(T, renderer, scene) {
  if (!renderer.capabilities.isWebGL2) return null
  const camera = new T.OrthographicCamera(-128, 128, 128, -128, 1, 190)
  camera.rotation.x = -Math.PI / 2
  camera.layers.set(1)
  const target = new T.WebGLRenderTarget(512, 512, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    stencilBuffer: false,
  })
  const bands = `vec4 coverage(float y) {
    return clamp((y-vec4(.24,1.7,5.75,15.))/vec4(1.46,4.05,9.25,25.),0.,1.);
  }`
  const heights = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float height;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      height=p.y;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying float height;
    ${bands}
    void main(){gl_FragColor=coverage(height);}`,
  })
  const center = new T.Vector2(Infinity, Infinity)
  const shade = `
    uniform sampler2D skyPatch;
    uniform vec2 patchCenter;
    varying vec3 patchPosition;
    ${bands}
    vec3 sheltered(vec3 rgb,vec3 n){
      vec3 p=patchPosition;
      vec2 delta=p.xz-patchCenter;
      // Fade relative to the eye so recentering the cache cannot move the fade.
      float edge=length(p.xz-cameraPosition.xz);
      float blend=(1.-smoothstep(64.,86.,edge))*(1.-smoothstep(24.,40.,p.y));
      if(blend<=0.) return rgb;
      vec2 uv=vec2(.5)+delta*vec2(1.,-1.)/256.;
      vec2 dir=n.xz*vec2(1.,-1.)/256.;
      // Probe away from the wall to avoid treating a building as its own
      // neighbour. Higher mip levels give a wider, softer penumbra.
      vec4 nearField=textureLod(skyPatch,uv+dir*.51,.72).rgba;
      vec4 middle=textureLod(skyPatch,uv+dir*1.32,2.32).rgba;
      vec4 farField=textureLod(skyPatch,uv+dir*3.48,3.84).rgba;
      vec4 above=coverage(p.y+.14);
      vec4 occluded=max(vec4(0.),nearField*.38+middle*.37+farField*.25-above);
      float amount=dot(occluded,vec4(.96,.81,.61,.40));
      amount+=.45*max(0.,-n.y);
      return rgb*mix(vec3(1.),vec3(.21,.24,.29),blend*(1.-exp(-amount)));
    }`
  const seen = new WeakSet()
  function receive(material, ground = false) {
    if (seen.has(material)) return
    seen.add(material)
    const prepare = material.onBeforeCompile
    const normal = ground
      ? 'vec3(0.,1.,0.)'
      : material.isMeshLambertMaterial
        ? 'inverseTransformDirection(normal,viewMatrix)'
        : 'normalize(cross(dFdx(patchPosition),dFdy(patchPosition)))'
    const key = material.customProgramCacheKey() + normal
    material.customProgramCacheKey = () => key
    material.onBeforeCompile = function (shader, gl) {
      prepare.call(this, shader, gl)
      shader.uniforms.skyPatch = { value: target.texture }
      shader.uniforms.patchCenter = { value: center }
      // Only the street camera has a shadow-casting light. The aerial scene
      // reuses the meshes and keeps its own baked shadows.
      shader.vertexShader =
        '#ifdef USE_SHADOWMAP\nvarying vec3 patchPosition;\n#endif\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n#ifdef USE_SHADOWMAP\npatchPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n'
        )
      shader.fragmentShader =
        '#ifdef USE_SHADOWMAP\n' +
        shade +
        '\n#endif\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `#ifdef USE_SHADOWMAP
          outgoingLight=sheltered(outgoingLight,${normal});
         #endif
         #include <opaque_fragment>`
        )
    }
  }
  const clear = new T.Color()
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  function update(x, z) {
    if (!dirty && Math.abs(center.x - x) < 25 && Math.abs(center.y - z) < 25) return false
    center.set(...skyPatchCenter(x, z))
    camera.position.set(center.x, 160, center.y)
    const saved = scene.overrideMaterial,
      oldTarget = renderer.getRenderTarget(),
      oldShadow = renderer.shadowMap.enabled,
      alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    try {
      renderer.shadowMap.enabled = false
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(target)
      scene.overrideMaterial = heights
      renderer.render(scene, camera)
      dirty = false
      return true
    } finally {
      scene.overrideMaterial = saved
      renderer.setRenderTarget(oldTarget)
      renderer.setClearColor(clear, alpha)
      renderer.shadowMap.enabled = oldShadow
    }
  }
  function loaded(x, z, size) {
    if (
      Math.abs(center.x - x - size / 2) < 128 + size / 2 &&
      Math.abs(center.y - z - size / 2) < 128 + size / 2
    )
      dirty = true
  }
  return { receive, loaded, update }
}

;
// The player hatchback uses the same fitted glass profile as the traffic fleet.
// Draw the vinyl once and fit it to the actual slopes of the three rear panes.
function rideVinyl(T, texture) {
  const map = texture(512, 128, (c) => {
    c.scale(2, 2)
    c.fillStyle = c.strokeStyle = '#fff'
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = 5.3
    c.save()
    c.transform(1, 0, -0.17, 1, 9, 0)
    c.stroke(new Path2D('M5 9 L5 25 Q6 41 24 25 M25 9 V37 Q25 54 10 53 Q-2 51 25 34'))
    c.stroke(new Path2D('M34 21 V35 Q34 47 50 33 M50 21 V36 Q50 43 59 35'))
    for (const x of [61, 96]) {
      c.save()
      c.translate(x, 0)
      c.stroke(new Path2D('M0 21 V39 M0 28 Q13 13 13 26 V38 M13 28 Q26 13 26 26 V36 Q26 43 34 35'))
      c.restore()
    }
    c.stroke(new Path2D('M131 21 V35 Q131 46 147 33 M147 21 V40 C147 63 121 58 147 37'))
    c.lineWidth = 3.2
    c.stroke(new Path2D('M32 51 Q70 44 126 46'))
    c.restore()
    c.font = '1000 25px Nunito, sans-serif'
    c.textBaseline = 'middle'
    for (let i = 0; i < 5; i++) c.fillText('RIDES'[i], [163, 183, 193, 214, 233][i], 32, 18)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function createRiders({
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
}) {
  const vinyl = rideVinyl(T, texture)
  const stickers = []
  const { roof, width, glassBack, roofBack } = bodyTypes[1]
  const pane = (parent, side) => {
    const rear = side === 0
    const geometry = new T.PlaneGeometry(1, 1, 16, 3)
    const points = geometry.attributes.position
    const curve = (u) => Math.pow(1 - Math.pow(Math.abs(u), 2 / 0.34), 0.34 / 2)
    for (let i = 0; i < points.count; i++) {
      const u = points.getX(i),
        v = points.getY(i)
      const y = rear ? 1.176 + v * 0.228 : 1.2 + v * 0.18
      const t = (y - 0.904) / (roof - 0.086 - 0.904)
      const w = width / 2 - 0.055 - 0.115 * t
      const near = -1.16 + 0.67 * t
      const far = glassBack + (roofBack - glassBack) * t
      const center = (near + far) / 2,
        depth = (far - near) / 2
      if (rear) {
        const x = u * 1.07
        points.setXYZ(i, x, y, center + depth * curve(x / w) + 0.007)
      } else {
        const z = 0.59 - side * u * 0.77
        points.setXYZ(i, side * (w * curve((z - center) / depth) + 0.009), y, z)
      }
    }
    const sticker = new T.Mesh(geometry, vinyl)
    sticker.name = 'Yummy Rides'
    sticker.visible = false
    stickers.push(sticker)
    parent.add(sticker)
  }
  pane(auto, 0)

  // A single uniform cuts out the opening in the player's rigid shell only.
  // The other cars still share their unmodified reflective paint material.
  const shell = sedan.children[0]
  const paint = shell.material
  const sideOpen = { value: 0 }
  shell.material = paint.clone()
  shell.material.onBeforeCompile = (shader) => {
    paint.onBeforeCompile(shader)
    shader.uniforms.openDoor = sideOpen
    shader.vertexShader =
      'varying vec3 panelPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npanelPoint=position;'
      )
    shader.fragmentShader =
      'varying vec3 panelPoint;uniform float openDoor;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      // Opening a side door also exposes the cabin. Remove the horizontal
      // caps of both opaque body sections where they meet at window height.
      if (openDoor != 0. && panelPoint.z > .125 && panelPoint.z < 1.08) {
        if (abs(panelPoint.y-.915)<.0115 && abs(panelPoint.x)<.77) discard;
        if (panelPoint.x*openDoor > .55 && panelPoint.y > .405 + max(0.,panelPoint.z-.86) &&
            panelPoint.y < 1.378) discard;
      }`
      )
  }
  const doors = new Map()
  const glass = new T.MeshPhongMaterial({
    color: 0x162c45,
    transparent: true,
    opacity: 0.61,
    shininess: 42,
    depthWrite: false,
  })
  for (const side of [-1, 1]) {
    const hinge = group(auto, side * 0.823, 0, 0.125)
    const leaf = group(hinge, -hinge.position.x, 0, -hinge.position.z)
    pane(leaf, side)
    const door = group(leaf)
    const interior = group(auto)
    const slab = (color, x, y, z, w, h, l) => box(door, color, side * x, y, z, w, h, l)
    const trim = 0x17212c
    slab(0x963729, 0.799, 0.671, 0.6, 0.082, 0.513, 0.953)
    slab(0x30323a, 0.748, 0.664, 0.6, 0.027, 0.453, 0.9)
    slab(trim, 0.71, 0.665, 0.59, 0.079, 0.044, 0.48)
    slab(0xbfc7cc, 0.845, 0.78, 0.94, 0.023, 0.038, 0.148)
    slab(trim, 0.78, 0.931, 0.6, 0.068, 0.047, 0.95)
    slab(trim, 0.675, 1.365, 0.6, 0.055, 0.033, 0.95)
    for (const z of [0.151, 1.047])
      slab(trim, 0.729, 1.147, z, 0.045, 0.473, 0.047).rotation.z = side * 0.23
    const paneMesh = new T.Mesh(new T.BoxGeometry(0.014, 0.45, 0.856), glass)
    paneMesh.position.set(side * 0.728, 1.148, 0.6)
    paneMesh.rotation.z = side * 0.23
    door.add(paneMesh)
    // Bench, seat back, headrest, front seat and the low sill below the opening.
    box(interior, 0x101724, 0, 0.303, 0.585, 1.47, 0.113, 0.94)
    box(interior, 0x192433, -side * 0.633, 0.87, 0.586, 0.043, 1.006, 1.06)
    box(interior, 0x283449, 0, 0.766, 1.057, 1.43, 0.698, 0.14)
    box(interior, 0x263347, side * 0.41, 1.164, 0.98, 0.3, 0.195, 0.157)
    box(interior, 0x263347, side * 0.4, 0.784, 0.155, 0.512, 0.78, 0.19)
    box(interior, 0x121c2b, side * 0.775, 0.39, 0.586, 0.107, 0.065, 0.945)
    mergeRigid(door)
    mergeRigid(interior)
    door.visible = interior.visible = false
    doors.set(side, { hinge, door, interior })
  }
  function swing(side, amount) {
    sideOpen.value = amount > 0.001 ? side : 0
    for (const [key, { hinge, door, interior }] of doors) {
      door.visible = interior.visible = key === sideOpen.value
      hinge.rotation.y = door.visible ? side * amount * 1.23 : 0
    }
  }

  // Keep one reusable rig per passenger. Hair, accessories and clothing are
  // combined into the same rigid parts as the walking character.
  const riders = new Map()
  const looks = [
    [0xffbd39, 0xbb764e, 0.92], // Mari
    [0x0a9689, 0xc88c61, 1], // Leo
    [0x8056cd, 0x88492e, 0.975], // Andrés
    [0xe74560, 0xd7996f, 0.94], // Clara
  ]
  function passenger(id) {
    if (riders.has(id)) return riders.get(id)
    const [shirt, skin, size] = looks[id]
    let torso, limbs
    const rig = person(shirt, skin, true, (body, joints) => {
      torso = body
      limbs = joints
      const soft = (c, ...params) => piece(body, oval, c, ...params)
      const hair = 0x271b22
      const gold = 0xffba44
      if (id === 0) {
        // High bun, bright band and small crossbody bag.
        soft(hair, 0, 1.89, 0.09, 0.132, 0.136, 0.122)
        soft(0xec5639, 0, 1.82, 0.046, 0.15, 0.038, 0.142)
        soft(hair, 0, 1.636, 0.113, 0.159, 0.171, 0.101)
        box(body, 0x864432, 0.012, 1.189, -0.15, 0.024, 0.657, 0.02).rotation.z = -0.52
        box(body, 0x8c3e23, -0.148, 0.9, -0.137, 0.22, 0.168, 0.099)
        box(body, gold, -0.148, 0.916, -0.19, 0.056, 0.027, 0.01)
      }
      if (id === 1) {
        // Cap and contrast brim.
        soft(0x13244c, 0, 1.817, -0.021, 0.18, 0.126, 0.196)
        soft(0x0c514c, 0, 1.762, -0.167, 0.157, 0.025, 0.123)
        soft(0xf5ebdc, 0, 1.947, -0.015, 0.025, 0.014, 0.025)
        box(body, 0xf1eede, -0.105, 1.324, -0.138, 0.079, 0.068, 0.016)
      }
      if (id === 2) {
        // Dark curls and studio headphones.
        for (let k = 0; k < 9; k++) {
          const a = (k * TAU) / 9
          soft(hair, 0.123 * cos(a), 1.81 + 0.025 * sin(a * 3), 0.132 * sin(a), 0.073, 0.106, 0.077)
        }
        for (const side of [-1, 1]) {
          soft(0x292335, side * 0.164, 1.665, 0.014, 0.053, 0.087, 0.094)
          soft(gold, side * 0.193, 1.665, 0.014, 0.035, 0.066, 0.067)
        }
        box(body, 0x2e2533, 0, 1.935, 0, 0.258, 0.029, 0.048)
        for (const side of [-1, 1])
          box(body, 0x2e2533, 0.15 * side, 1.828, 0, 0.032, 0.239, 0.05).rotation.z = side * 0.35
      }
      if (id === 3) {
        // Long hair, hoop earrings, short jacket, gold pendant.
        soft(hair, 0, 1.55, 0.11, 0.183, 0.315, 0.128)
        for (const s of [-1, 1]) {
          soft(hair, 0.135 * s, 1.576, 0.045, 0.072, 0.271, 0.122).rotation.z = s * 0.16
          soft(0x391f21, 0.163 * s, 1.426, -0.008, 0.065, 0.157, 0.103)
          soft(gold, 0.137 * s, 1.578, -0.072, 0.026, 0.043, 0.023)
          box(body, 0xffdc9d, 0.041 * s, 1.4, -0.135, 0.012, 0.13, 0.015).rotation.z = -s * 0.54
        }
        soft(gold, 0, 1.334, -0.157, 0.029, 0.033, 0.015)
        soft(0xbc2d4c, 0, 1.582, -0.161, 0.044, 0.012, 0.011)
      }
    })
    rig.name = ['Mari', 'Leo', 'Andrés', 'Clara'][id]
    rig.scale.setScalar(size)
    mergeRigid(rig)
    const parts = { rig, torso, limbs }
    riders.set(id, parts)
    return parts
  }
  // A waving character and one floating arrow identify the waiting passenger
  // at street scale without adding another billboard or text prompt.
  const marker = group(scene)
  marker.visible = false
  for (const s of [-1, 1])
    box(marker, 0xffbd12, s * 0.115, 0, 0, 0.334, 0.111, 0.096).rotation.z = s * 0.61
  mergeRigid(marker)
  function waitingSpot(x, z) {
    const road = roadAt(x, z, undefined, 4.8)
    if (!Number.isFinite(road.d)) return { x, z }
    for (const offset of [0, 1.7, -1.7, 3.4, -3.4]) {
      for (const sign of [1, -1]) {
        const verge = sign * (road.w * 0.5 + 0.7)
        const u = road.x + verge * cos(road.a) + offset * sin(road.a)
        const v = road.z + verge * sin(road.a) - offset * cos(road.a)
        if (!obstructed(u, v, 0.34)) return { x: u, z: v }
      }
    }
    return { x, z }
  }
  const smoothStep = (a, b, v) => {
    const f = clamp((v - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)
  }
  function wave(limbs, ms, amount) {
    const [arm, elbow] = limbs[0]
    arm.rotation.z -= amount * (2.23 + 0.23 * sin(ms * 0.008))
    arm.rotation.x += amount * 0.41
    elbow.rotation.x += amount * 0.68
  }
  function stageDoor(wait) {
    const c = cos(car.a),
      s = sin(car.a)
    const localX = (wait.x - car.x) * c + (wait.z - car.z) * s
    const localZ = (wait.z - car.z) * c - (wait.x - car.x) * s
    const preferred = localX >= 0 ? 1 : -1
    // Local x points out of the passenger door, z points towards the boot.
    // Prefer the curb, then test the swing, walk and camera for obstructions.
    let best
    for (const side of [preferred, -preferred]) {
      const point = (x, z) => [car.x + side * x * c - z * s, car.z + side * x * s + z * c]
      const blockedAt = (x, z) => obstructed(...point(x, z), 0.33)
      const startX = clamp(localX * side, 2.15, 2.65)
      const startZ = clamp(localZ, 1.16, 1.93)
      let score = side === preferred ? 0 : 1
      for (const [x, z] of [
        [1.25, 1.17],
        [1.58, 0.48],
        [1.96, 1.17],
        [startX, startZ],
      ])
        if (blockedAt(x, z)) score += 25
      for (const angle of [0.81, 1.02, 0.55]) {
        let cost = score
        for (let r = 2; r < 6; r += 0.6)
          if (blockedAt(0.78 + cos(angle) * r, 0.65 + sin(angle) * r)) cost += 3
        if (!best || cost < best.cost) best = { point, angle, side, startX, startZ, cost }
      }
    }
    return best
  }

  // A handoff owns its short cutaway, but never advances the mission or moves
  // the car. Scrubbing the same animation backwards gives a matching exit.
  function handoff({ rig, torso, limbs }, shot, ride, ms) {
    const { side, point, startX, startZ, angle } = shot
    const t = ride.pickup ? ride.progress : 1 - ride.progress
    const approach = smoothStep(0.015, 0.31, t)
    const pull = smoothStep(0.25, 0.47, t)
    const open = pull * (1 - smoothStep(0.8, 0.975, t))
    const turn = smoothStep(0.522, 0.755, t)
    const sit = smoothStep(0.45, 0.724, t)
    const duck = smoothStep(0.51, 0.65, t) * (1 - smoothStep(0.74, 0.905, t))
    const reach = smoothStep(0.16, 0.27, t) * (1 - smoothStep(0.42, 0.57, t))
    swing(side, open)
    // Stand clear of the moving leaf. Turn at the hips as one foot goes
    // through the doorway, then rotate both knees forward onto the seat.
    const x = startX + (1.27 - startX) * approach - 0.852 * turn
    const z = startZ + (1.228 - startZ) * approach - 0.53 * smoothStep(0.46, 0.64, t)
    const [u, v] = point(x, z)
    const heading = Math.atan2(startX - 1.27, startZ - 1.228)
    const face = ride.pickup ? heading : heading - Math.PI
    const twist = ride.pickup ? 1.51 : -1.51
    const turnToDoor = smoothStep(0.035, 0.235, t)
    const greeting = ride.pickup ? 3.36 : -2.58
    const yaw =
      greeting * (1 - turnToDoor) + (face + (twist - face) * smoothStep(0.16, 0.32, t)) * turnToDoor
    rig.visible = t < 0.969
    rig.position.set(u, auto.position.y, v)
    rig.rotation.y = -car.a + side * yaw * (1 - turn)
    const walking = sin(Math.PI * approach)
    rig.animate(approach * Math.PI * 3, 0.87 * walking)
    torso.rotation.x = -0.05 * walking - 0.51 * duck - 0.27 * sit - 0.17 * reach
    // Lean about the hips, not the origin beneath the shoes.
    torso.position.z = -0.84 * sin(torso.rotation.x)
    // Stay over the planted foot until the hips have cleared the sill.
    const drop = 0.17 * sit + 0.307 * smoothStep(0.586, 0.72, t)
    torso.position.y += 0.84 * (1 - cos(torso.rotation.x)) - drop
    for (const [arm, elbow, leg, calf, sign] of limbs) {
      arm.rotation.z = sign * 0.108
      // Bend both leg segments about the knees as the hips descend.
      const fold = Math.acos(1 - drop / 0.77)
      const knee = smoothStep(sign === side ? 0.448 : 0.594, sign === side ? 0.576 : 0.708, t)
      leg.rotation.x += fold + 0.445 * knee - torso.rotation.x
      calf.rotation.x -= 2 * fold - 0.335 * knee
      // Fold the feet behind the sill, with forearms resting above the knees.
      calf.visible = turn < (sign === side ? 0.43 : 0.51)
      leg.visible = turn < 0.72
      arm.rotation.x += 0.52 * sit - torso.rotation.x
      elbow.rotation.x += 1.15 * sit
      if (sign === side && ride.pickup) {
        arm.rotation.x += reach * (0.21 + 0.29 * (1 - pull))
        elbow.rotation.x += reach * 0.27
        arm.rotation.z -= side * pull * reach * 0.42
      }
    }
    wave(limbs, ms, 1 - smoothStep(0, 0.15, t))
    // Track the action from behind the open door. Keep the same horizontal
    // safe area when the camera is held vertically.
    const fx = 0.52 + 0.55 * (1 - turn) + 0.64 * (1 - approach)
    const fz = 0.72 + 0.32 * (1 - turn)
    const distance = Math.max(3.23, 2.13 / cam.aspect) + 0.52 * (1 - approach)
    const [cx, cz] = point(fx + distance * cos(angle), fz + distance * sin(angle))
    const [tx, tz] = point(fx, fz)
    cam.position.set(cx, auto.position.y + 1.68 - 0.24 * turn, cz)
    cam.lookAt(tx, auto.position.y + 0.956 - 0.118 * turn, tz)
    return atan2(tx - cx, cz - tz)
  }

  let current, shot, wait, lastX, lastZ
  return (ride, ms, yummy = false) => {
    for (const sticker of stickers) sticker.visible = yummy
    const action = Number.isFinite(ride?.progress)
    marker.visible = false
    if (current) current.rig.visible = false
    if (!action) {
      if (shot) swing(0, 0)
      shot = null
    }
    if (!ride || !looks[ride.id] || (!action && !ride.pickup)) return
    if (!action && hyp(car.x - ride.x, car.z - ride.z) > 105) return
    const actor = passenger(ride.id)
    if (current !== actor || ride.x !== lastX || ride.z !== lastZ) {
      current = actor
      lastX = ride.x
      lastZ = ride.z
      wait = waitingSpot(ride.x, ride.z)
      shot = null
    }
    if (action) {
      if (!shot) shot = stageDoor(wait)
      return handoff(actor, shot, ride, ms)
    }
    const { rig, torso, limbs } = actor
    const { x, z } = wait
    const d = hyp(car.x - x, car.z - z)
    rig.visible = true
    rig.position.set(x, walkingHeight(x, z), z)
    rig.rotation.y = atan2(x - car.x, z - car.z)
    rig.animate(ms * 0.004, 0.036)
    torso.position.z = 0
    for (const [arm, , leg, calf, sign] of limbs) {
      arm.rotation.z = sign * 0.108
      calf.visible = leg.visible = true
    }
    wave(limbs, ms, 1)
    marker.visible = true
    marker.position.set(x, rig.position.y + 2.39 + 0.094 * sin(ms * 0.004), z)
    marker.rotation.y = rig.rotation.y
    marker.scale.setScalar(clamp(d / 16, 1, 5))
  }
}

;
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
  scene.fog = new T.Fog(0xcbdae1, 190, 393)
  const hemi = new T.HemisphereLight(0xe4efff, 0xe8d9c9, 1.92),
    sun = new T.DirectionalLight(0xfff0d9, 3.65)
  sun.position.set(-55, 92, 42)
  scene.add(hemi, sun, sun.target)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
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
  const tires = new T.CylinderGeometry(1, 1, 1, 10)
  const garage = { T, profile, piece, box, tires, smallOval }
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
        '#include <begin_vertex>\nroadXY=(modelMatrix*vec4(position,1.)).xz;'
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
      mesh.receiveShadow = material.isMeshLambertMaterial === true
      mesh.castShadow = mesh.receiveShadow || material === surfaces.foliage
      if (skylight && (mesh.receiveShadow || material.userData.skylight)) {
        mesh.layers.enable(1)
        skylight.receive(material)
      }
      par.add(mesh)
      return mesh
    }
    return { tri, quad, pole, finish }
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
    function tree(x, z) {
      plant(leaves, x, z, 7.5 + rand() * 5, false, rand() * 3)
    }
    const bays = parkedCars(data[2], x0, z0, tile)
    const nearMall = x0 >= -960 && x0 < 480 && z0 >= -480 && z0 < 640
    let tx = texture(768, 768, (c) => {
      let s = 768 / tile
      c.fillStyle = '#819446'
      c.fillRect(0, 0, 768, 768)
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
        if (tall) palm(x - x0, z - z0, 6 + rand() * 5)
        else tree(x - x0, z - z0)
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
            if (!motorway && width >= 9 && L < 145) {
              for (const side of [-1, 1]) {
                const edge = side * (width * 0.5 + 0.074)
                const edgePoint = (t, v, h) => {
                  const q = vertex(t, v)
                  q[1] = h
                  return q
                }
                const hue = width >= 10 ? 0xe6ae37 : 0xcfc9b8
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
  function stream(p, yaw = p.a) {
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
    for (let [, k, i, j, urgent] of queue) {
      if (count++ && !urgent) break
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
  drawSimPortrait(T, renderer, avatar)
  function pool(model, capacity) {
    const mesh = new T.InstancedMesh(
      model.children[0].geometry,
      fleet.includes(model) || model === patrolCar ? paintFinish : smooth,
      capacity
    )
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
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
  function draw(dt, ms, stop, finale, ride, yummy = false) {
    let p = target(),
      a = p.a + viewYaw,
      rad = driving ? 7.43 : 5.12
    stream(p, a)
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
    if (fps < 27 && sun.castShadow && ms > 4000) {
      sun.castShadow = false
      shadowPlane.visible = false
    }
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
    auto.rotation.z = bump * 0.39
    const pitch = autoHeight && car.x > 4204 ? bridgePitch(car.x, car.z, -car.a) : 0
    auto.rotation.order = 'YXZ'
    auto.rotation.x = pitch
    auto.rotation.y = -car.a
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
    guideRide(driving && yummy && !finale && cutaway == null ? ride?.points : null, stop)
    sky.position.copy(cam.position)
    base.position.set(p.x, -0.18, p.z)
    if (ms > stamp + 4000) {
      stamp = ms
      let before = quality
      if (fps < 28) quality = Math.max(0.62, quality - 0.12)
      else if (fps > 56) quality = Math.min(1, quality + 0.06)
      if (before !== quality) resize()
    }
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
    avatar.visible = auto.visible = march.visible = false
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
  const aerial = createAerial({ T, renderer, batch, solid, surfaces, texture, models })
  function capture() {
    if (full && inFlight()) aerial.render()
    else renderer.render(scene, cam)
    return renderer.domElement
  }
  return {
    draw,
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

;
// Select a valid point before mutating the actor, camera or save. A rooftop
// click can be resolved to a nearby pavement. Deep water stays off limits.
function walkArrival(point, preset = true) {
  const [name, x, z] = point
  if (!inPlayArea(x, z)) return null
  const pose = preset && Object.hasOwn(approaches, name) ? approaches[name] : null
  const free = (u, v) => inPlayArea(u, v) && !obstructed(u, v, 0.42)
  if (pose && free(pose[0], pose[1])) {
    const [u, v, a, b] = pose
    const heading = atan2(a - u, v - b)
    const lead = walkingLead.get(name)
    if (lead) {
      const x = u + lead * sin(heading),
        z = v - lead * cos(heading)
      if (free(x, z)) return { x, z, a: heading }
    }
    return { x: u, z: v, a: heading }
  }
  const building = preset && districtSelection(point)
  if (building) {
    const arrival = districtArrival(building, x, z)
    if (arrival && inPlayArea(arrival.x, arrival.z)) return arrival
  }
  const heading = target().a
  if (free(x, z)) return { x, z, a: heading }
  for (const radius of [1.5, 3, 5, 8, 12, 17, 23, 30, 40, 55, 70, 90, 120, 145]) {
    let best = null,
      score = Infinity
    for (let k = 0; k < 24; k++) {
      const angle = (k * TAU) / 24,
        u = x + radius * sin(angle),
        v = z + radius * cos(angle)
      if (!free(u, v)) continue
      const r = roadAt(u, v)
      const d = Math.abs(r.d - r.w / 2 - 1.6)
      if (!best || d < score) {
        score = d
        best = { x: u, z: v, a: atan2(x - u, v - z) }
      }
    }
    if (best) return best
  }
  return null
}

function moveSim(point = waypoint(), enterStreet = false, preserveVehicle = false) {
  const [name, x, z] = point
  if (!inPlayArea(x, z)) {
    notice('Outside the playable area')
    return false
  }
  const stayDriving = driving && preserveVehicle
  const landing = stayDriving ? arrivalRoad(x, z) : walkArrival(point)
  if (!landing || (stayDriving && hyp(landing.x - x, landing.z - z) > 150)) {
    notice('Pick a point closer to land or a street')
    return false
  }
  stop()
  if (!stayDriving) {
    const parking = arrivalRoad(landing.x, landing.z)
    if (parking && hyp(parking.x - landing.x, parking.z - landing.z) > 3.3)
      Object.assign(car, { x: parking.x, z: parking.z, a: parking.a })
    else if (hyp(car.x - landing.x, car.z - landing.z) < 3.3) {
      const offset = arrivalRoad(landing.x + sin(car.a) * 7, landing.z - cos(car.a) * 7)
      if (offset) Object.assign(car, { x: offset.x, z: offset.z, a: offset.a })
    }
  }
  driving = stayDriving
  Object.assign(target(), { x: landing.x, z: landing.z, a: landing.a })
  viewYaw = 0
  const building = districtSelection(point)
  viewPitch =
    landmarkPitch.get(name) ??
    (building
      ? clamp(building[0] * 0.006, 0.06, 0.235)
      : /Loyola/.test(name)
        ? 0.14
        : /Torre|Hotel|CVG/.test(name)
          ? 0.128
          : 0.035)
  clearPoint()
  normalMap()
  closeSearch()
  updateHud()
  savePosition()
  if (enterStreet) showMap(false)
  else {
    const [u, v] = projectMap(landing.x, landing.z)
    if (u < 55 || v < 180 || u > innerWidth - 90 || v > innerHeight - 109) {
      centerX = landing.x
      centerZ = landing.z
    }
    refreshMap()
  }
  notice(name || tr('Moved here'))
  return true
}

// Portrait is made once from the same dressed mesh as the street character.
// The atlas keeps it legible at every zoom without a second WebGL context.
function drawSimPortrait(T, renderer, avatar) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-0.57, 0.57, 0.57, -0.57, 0.1, 12)
  scene.background = new T.Color(0xc0eaff)
  const light = new T.DirectionalLight(0xffeed6, 2.5)
  light.position.set(-1, 2, -2)
  scene.add(avatar.clone(), new T.HemisphereLight(0xffffff, 0xffeace, 2.25), light)
  cam.position.set(0.77, 1.75, -3)
  cam.lookAt(0, 1.32, 0)
  renderer.setSize(144, 144, false)
  renderer.render(scene, cam)
  $('simFace').getContext('2d').drawImage(renderer.domElement, 0, 0, 144, 144)
}
const simPin = $('simPin')
let simDrag = null
function positionSim() {
  if (simDrag) return
  const p = target()
  const [x, y] = projectMap(p.x, p.z)
  const clipped = x < 31 || y < 75 || x > innerWidth - 31 || y > innerHeight - 27
  simPin.classList.toggle('outside', clipped)
  simPin.classList.toggle('inCar', driving)
  const a = clipped
    ? atan2(x - innerWidth / 2, innerHeight / 2 - y)
    : p.a - (inFlight() ? flightLens().heading : 0)
  const sx = clipped ? clamp(x, 42, innerWidth - 102) : x
  const sy = clipped ? clamp(y, innerWidth < 690 ? 266 : 222, innerHeight - 146) : y
  simPin.style.transform = `translate3d(${sx}px,${sy}px,0)`
  simPin.style.setProperty('--bearing', a + 'rad')
  $('simTag').textContent = tr(driving ? 'Car' : clipped ? 'Find me' : 'You')
  simPin.title = simPin.ariaLabel = tr('Drag to move your sim. Click to center.')
}
simPin.onpointerdown = (e) => {
  if (e.button !== 0 || simDrag) return
  e.preventDefault()
  simPin.setPointerCapture(e.pointerId)
  simDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
}
simPin.onpointermove = (e) => {
  if (!simDrag || simDrag.id !== e.pointerId) return
  if (!simDrag.moved && hyp(e.clientX - simDrag.x, e.clientY - simDrag.y) < 5) return
  simDrag.moved = true
  simPin.classList.add('moving')
  simPin.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`
}
function cancelSimDrag() {
  simPin.classList.remove('moving')
  simDrag = null
  refreshMap()
}
simPin.onpointerup = (e) => {
  if (!simDrag || simDrag.id !== e.pointerId) return
  const moved = simDrag.moved
  cancelSimDrag()
  if (!moved) return centerMap()
  moveSim(['', ...unprojectMap(e.clientX, e.clientY)], false, true)
}
simPin.onpointercancel = simPin.onlostpointercapture = () => {
  if (simDrag) cancelSimDrag()
}
simPin.onclick = (e) => {
  if (e.detail === 0) centerMap()
}

// Keyboard walking is screen-relative even after orbiting. Only redraw when
// moving, and allow the map to follow once the player approaches an edge.
function walkOnMap(dt) {
  if (issueView || !matches.hidden || simDrag) return
  if (driving) {
    if (!moving && !keys.KeyW && !keys.KeyS) return
    // Travel faster at map scale, preserving the street collision step size.
    const duration = dt * 1.65
    const count = Math.ceil(duration / 0.014)
    for (let i = 0; i < count; i++) tick(duration / count)
    const [u, v] = projectMap(car.x, car.z)
    if (
      u < innerWidth * 0.22 ||
      u > innerWidth * 0.78 ||
      v < innerHeight * 0.3 ||
      v > innerHeight * 0.7
    ) {
      centerX = car.x
      centerZ = car.z
    }
    refreshMap()
    return
  }
  const dx = Number(!!keys.KeyD) - Number(!!keys.KeyA),
    dz = Number(!!keys.KeyS) - Number(!!keys.KeyW)
  if (!dx && !dz) return
  const a = atan2(dx, -dz) + (inFlight() ? flightLens().heading : 0)
  const speed = keys.ShiftLeft || keys.ShiftRight ? 36 : 11
  player.a = a
  const steps = Math.ceil((dt * speed) / 0.35)
  for (let i = 0; i < steps; i++) {
    const x = player.x + (sin(a) * dt * speed) / steps,
      z = player.z - (cos(a) * dt * speed) / steps
    if (!stepBlocked(x, z, 0.32)) {
      player.x = x
      player.z = z
    }
  }
  const [u, v] = projectMap(player.x, player.z)
  if (u < 65 || u > innerWidth - 91 || v < 175 || v > innerHeight - 105) {
    centerX = player.x
    centerZ = player.z
  }
  refreshMap()
}

;
// This panel is a ledger, not a queue. Each row keeps a stable position;
// switching services, reopening the panel or changing language spends nothing.
let budgetTab
function planName(entry) {
  if (entry.category === 5) return tr('Meet voters')
  if (entry.index < 0) return tr(entry.category === 4 ? 'Campaign withdrawn' : 'Plan withdrawn')
  const plan =
    entry.category === 4 ? campaignPlans[entry.index] : cityCases[entry.category].plans[entry.index]
  return tr(plan.name)
}
function planReport(entry) {
  if (entry.category === 5) return tr('Residents join your campaign.')
  if (entry.index < 0) return tr('Plan withdrawn')
  const plan =
    entry.category === 4 ? campaignPlans[entry.index] : cityCases[entry.category].plans[entry.index]
  return tr(plan.report)
}
function effects({ change, shift, risk, next, votes }) {
  const chip = (text, n, dest, bad = false) => {
    const delta = n > 0 ? '+' + n : n
    return `<span class="${n === 0 ? '' : n > 0 !== bad ? 'gain' : 'loss'}">${tr(text)} ${delta}${dest == null ? '' : ' → ' + dest + '%'}</span>`
  }
  return (
    change.map((n, i) => (n ? chip(sectors[i], n, next?.s[i]) : '')).join('') +
    (risk ? chip('Corruption', risk, next?.pol.risk, true) : '') +
    (shift ? chip('Votes', shift, votes?.[0]) : '')
  )
}
function purchase(category, index) {
  if (!g.started || g.done) return
  if (category === 5 && (driving || distanceToStop() > 135)) return
  if (!commitPlan(g, category, index)) return
  save()
  render()
  chime(wins(g) ? [490, 650, 780] : [430, 590])
  showDecision(category === 5 ? 4 : category)
}
// On the plan cards, pair each service icon with its actual before and after
// values. Accessible labels and the decision log retain the full names.
function offerEffects(preview) {
  const pair = (symbol, label, a, b, bad = false) => {
    if (a === b) return ''
    const text = tr(label) + ' ' + a + '% → ' + b + '%'
    return `<span class="${b > a !== bad ? 'gain' : 'loss'}" role="img" title="${text}" aria-label="${text}">${icon(symbol, 16)}<span>${a}</span> → ${b}%</span>`
  }
  return (
    preview.next.s.map((n, i) => pair(sectorIcons[i], sectors[i], g.s[i], n)).join('') +
    pair('alert', 'Corruption', g.pol.risk, preview.next.pol.risk, true) +
    pair('Approval', 'Votes', preview.votes[0] - preview.shift, preview.votes[0])
  )
}
function planButton(category, index, label, step) {
  const preview = previewPlan(g, category, index)
  if (!preview) return ''
  const { price, next, affordable } = preview
  const cost = price > 0 ? '−' + money(price) : money(price)
  const click = category === 5 ? 'tour()' : `purchase(${category},${index})`
  const suggested = step?.category === category && step.index === index
  const tag = lang === 'es' ? 'Sugerido' : 'Suggested'
  const badge = suggested ? `<small class="offerTag">${icon('star', 15)} ${tag}</small>` : ''
  return `<button class="offer ${index === -1 ? 'refund' : ''}${suggested ? ' suggestedPlan' : ''}" onclick="${click}" ${affordable ? '' : 'disabled'}>
    <strong>${tr(label)} <b>${cost}</b></strong>
    ${badge}
    <span class="effects offerPreview">${offerEffects(preview)}</span>
    ${affordable ? '' : `<small class="after short">${tr('Over budget')} ${money(Math.abs(next.money), true)}</small>`}
  </button>`
}
function casePlans(category, step) {
  const political = category === 4
  const plans = political ? campaignPlans : cityCases[category].plans
  const current = political ? g.campaign : g.plans[category]
  const heading = political ? tr('Campaign') : tr(cityCases[category].title)
  const place = political ? tr('Mayoral race') : cityCases[category].place
  const story = political
    ? `<h3>${heading}</h3>`
    : `<details><summary>${heading}</summary><p>${tr(cityCases[category].message)}</p></details>
      <button class="markCase" onclick="visitIssue(${category})">${icon('location', 16)} ${place}</button>`
  let html = `<section class="caseDetail"><div class="caseName">${story}</div>`
  if (political)
    html +=
      '<p>' +
      tr('The contractor offers cash in return for a contract. Corruption costs votes.') +
      '</p>'
  if (current >= 0) {
    const chosen = plans[current]
    const recent = g.log[0]
    const shift = recent?.category === category && recent.index === current ? recent.shift : 0
    const votes = shift
      ? `<small class="${shift > 0 ? 'gain' : 'loss'}">${tr('Votes')} ${shift > 0 ? '+' : ''}${shift}</small>`
      : ''
    html += `<div class="chosen" role="status">${icon('check', 18)}<span>${tr(chosen.name)}</span>${votes}<b>${money(chosen.cost)}</b></div>
      <details class="changePlan" ${step?.category === category ? 'open' : ''}><summary>${lang === 'es' ? 'Cambiar plan' : 'Change plan'}</summary><small>${tr('Net price after refund')}</small>`
  }
  html +=
    '<div class="offers">' +
    plans.map((plan, i) => planButton(category, i, plan.name, step)).join('') +
    (current >= 0 ? planButton(category, -1, 'Remove plan', step) : '') +
    '</div>'
  if (current >= 0) html += '</details>'
  if (political) {
    html += `<div class="fieldVisit"><strong>${tr(protest(g) ? 'Protest at the terminal' : 'Campaign stop')}</strong>`
    if (g.visited) html += `<small>${tr('Visit complete')}</small>`
    else if (distanceToStop() <= 135 && !driving)
      html += planButton(5, 0, 'Meet residents here', step)
    else
      html += `<small>${tr('Visit the terminal on foot to win extra votes once.')}</small>
      <button class="markCase ${step?.category === 5 ? 'suggestedPlan' : ''}" onclick="tour()">${icon('location', 17)} ${tr(distanceToStop() <= 135 ? 'Step out to campaign' : 'Mark on map')} · ${metric(distanceToStop())}</button>`
    html += '</div>'
  }
  return html + '</section>'
}
function budgetFeedback(step) {
  if (!step)
    return wins(g)
      ? `<div role="status" class="receipt"><button class="nextArea" data-act="progress">${tr('Both goals reached')} →</button></div>`
      : ''
  const { category, target, preview } = step
  const tab = Math.min(category, 4)
  const name = tr(sectors[tab] || 'Campaign')
  const problem = tr(sectors[target] || 'Campaign')
  const saving = preview.price < 0 && target !== tab
  // In a shortfall the goal and the cheaper plan may live on different tabs.
  // Navigation never purchases a plan or overwrites the player's choice.
  if (tab === budgetTab)
    return saving
      ? `<div class="receipt" role="status">${icon('Budget', 18)} ${money(preview.price)} ${lang === 'es' ? 'para' : 'for'} ${problem}</div>`
      : ''
  const label = saving ? `${money(preview.price)} ${lang === 'es' ? 'para' : 'for'} ${problem}` : name
  const value = saving ? name : money(preview.price)
  return `<div role="status" class="receipt"><button class="nextArea" onclick="showDecision(${tab})">${icon(saving ? 'Budget' : sectorIcons[tab] || 'Approval', 19)}<span>${label}</span><b>${value}</b>${icon('chevron', 15)}</button></div>`
}
function showDecision(index) {
  if (!g.started) return mandateIntro()
  if (g.done) return results()
  const step = nextCityPlan(g)
  index ??= step ? Math.min(step.category, 4) : weakest(g)
  budgetTab = index
  const votes = shares(g)
  const lead = elected(g)
  const ready = wins(g)
  modal(
    () => showDecision(index),
    '',
    `${tr('City budget')}<span class="electionFunds">${icon('Budget', 21)} ${money(g.money, true)}</span>`,
    `<div class="budgetBoard">
       <div class="goalLine"><span>${tr('At least 50% in every area')}</span><b class="${stableCity(g) ? 'gain' : 'loss'}">${safeCount(g)} / 4</b></div>
       ${serviceStrip(step?.target)}
       <button class="campaignTab" ${step?.target === 4 ? 'aria-current="step"' : ''} aria-pressed="${index === 4}" onclick="politics()">
         <span>${icon('Approval', 18)} ${tr('Campaign')}</span>
         <span class="${lead ? 'gain' : 'loss'}">${tr('You')} ${votes[0]}%</span><span>Soto ${votes[1]}%</span><span>León ${votes[2]}%</span>
       </button>
       ${casePlans(index, step)}
       ${budgetFeedback(step)}
       <div class="boardActions"><button data-act="goals">${tr('How to play')}</button>
       <button data-act="log">${tr('Decision log')}</button>
       <button class="${ready ? 'ready' : ''}" data-act="progress">${ready ? icon('check', 16) : ''}${tr('Results')}</button></div>
     </div>`
  )
}
// Number keys select an area only. Confirmation remains an explicit click
// or keyboard activation on the plan itself, including on touch devices.
document.addEventListener('keydown', (e) => {
  if (
    !popup.open ||
    e.repeat ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    !popup.querySelector('.budgetBoard')
  )
    return
  if (/^[1-4]$/.test(e.key)) showDecision(Number(e.key) - 1)
  if (e.code === 'KeyP') politics()
})

;
// Only counting the votes ends a term. Racing, missions and city management
// can take as long as the player wants.
let raceStartedAt = null
function beginMandate(state) {
  if (!state.done) state.started = true
}
function finishMandate(state) {
  if (!state.started || state.done) return false
  state.done = true
  return true
}
function serviceStrip(target) {
  return `<div class="serviceStrip">${sectors
    .map((name, i) => {
      const n = g.s[i],
        ok = n >= safetyLine
      const focus = i === target
      return `<button class="serviceCell ${ok ? 'safe' : 'urgent'}${focus ? ' nextService' : ''}" aria-pressed="${budgetTab === i}" ${focus ? 'aria-current="step"' : ''} onclick="issue(${i})">
      ${focus ? '<i class="planStar">' + icon('star', 16) + '</i>' : ''}
      <strong>${icon(sectorIcons[i], 18)}<span>${tr(name)}</span><b>${ok ? '✓ ' : ''}${n}%</b></strong>
      <span class="budgetMeter"><i style="width:${n}%"></i></span>
    </button>`
    })
    .join('')}</div>`
}
function mandateIntro() {
  if (g.done || g.started) return story()
  modal(
    mandateIntro,
    `Puerto Ordaz · ${tr('Challenge')} ${g.stage + 1}/${challenges.length}`,
    'Elections',
    `<div class="termGoals"><div>${icon('chart', 21)} <span>Keep every bar at 50% or more.</span></div>
     <div>${icon('goal', 21)} <span>Get more votes than both rivals. A tie loses.</span></div></div>
     <p class="hint">You choose when to vote.</p>` +
      primary('Choose plans', 'begin') +
      '<button class="explore" data-act="close">Explore first</button>'
  )
}
function electionPrompt() {
  if (g.done || !g.started) return story()
  modal(
    electionPrompt,
    'Election forecast',
    'Call the election now?',
    `<p class="forecastSummary">${tr('Stable areas')} ${safeCount(g)}/${sectors.length} · ${voteMargin(g)}</p>` +
      poll(g) +
      '<p>The vote is final. Your budget and the polls will be locked.</p>' +
      primary('Count the votes', 'count') +
      primary('Keep planning', 'story')
  )
}
function voteMargin(state) {
  const [you, ...rivals] = shares(state)
  const lead = you - Math.max(...rivals)
  if (!lead) return lang === 'es' ? 'Empate' : 'Tied'
  const amount = Math.abs(lead)
  const unit = amount === 1 ? ' pt' : ' pts'
  if (lang === 'es') return amount + unit + (lead > 0 ? ' de ventaja' : ' detrás')
  return amount + unit + (lead > 0 ? ' ahead' : ' behind')
}

// Offload the alternate outcomes. The HTTP service is enabled only in the
// local server's document. Portable and Pages builds have no API dependency.
async function scenarioRun(input) {
  if (document.documentElement.dataset.scenarios === 'local') {
    try {
      const response = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(2000),
      })
      if (response.ok) return await response.json()
    } catch {}
  }
  let worker, url, timer
  try {
    const code = [
      electionVotes,
      evaluateMandate,
      'self.onmessage=e=>postMessage(evaluateMandate(e.data))',
    ].join('\n')
    url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    worker = new Worker(url)
    return await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 2000)
      worker.onmessage = (e) => resolve(e.data)
      worker.onerror = reject
      worker.postMessage(input)
    })
  } catch {
    return evaluateMandate(input)
  } finally {
    clearTimeout(timer)
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
  }
}

// Compare like-for-like service levels with this challenge's opening state.
// The muted part of the bar is the opening level. The extension is the gain.
function serviceReport(state) {
  const opening = challenges[state.stage].start
  const rows = sectors.map((name, i) => {
    const before = opening[i],
      now = state.s[i],
      diff = now - before
    const delta = diff > 0 ? '+' + diff : diff === 0 ? '—' : String(diff)
    const change =
      diff === 0
        ? tr('No change')
        : delta + (lang === 'es' ? ' puntos porcentuales' : ' percentage points')
    return `<div class="progressRow">
      <div class="progressTitle">${icon(sectorIcons[i], 22)}<strong>${tr(name)}</strong>
      <span>${before}% <span aria-hidden="true">→</span> <b>${now}%</b></span>
      <span class="difference ${diff > 0 ? 'gain' : diff < 0 ? 'loss' : ''}" aria-label="${change}" title="${change}">${delta}</span></div>
      <span class="progressTrack" aria-hidden="true"><i style="width:${Math.min(before, now)}%"></i><i class="${diff < 0 ? 'decrease' : 'increase'}" style="width:${Math.abs(diff)}%"></i></span>
    </div>`
  })
  return `<section class="serviceReport" aria-label="${tr('City services')}">
    <div class="reportKey"><span>${tr('Before')}</span><span>${tr('Now')}</span></div>
    ${rows.join('')}</section>`
}
function results() {
  const last = g.stage === challenges.length - 1
  const success = wins(g)
  const completed = g.done && success && last
  const summary = g.done ? tr(elected(g) ? 'Reelected' : 'Lost') : tr('Estimated vote')
  const label = lang === 'es' ? 'Votar' : 'Vote'
  const actions = g.done
    ? primary(
        !success ? 'Try again' : last ? 'Play again' : 'Next challenge',
        success ? 'next' : 'retry'
      ) +
      '<button class="explore" data-act="log">Review decisions</button>' +
      '<details class="outlook"><summary>What could change the result?</summary><div id="branches">…</div></details>'
    : `<div class="reportActions"><button data-act="story" class="primary">Back to budget</button><button data-act="election">${icon('ballot', 20)} ${label}</button></div>`
  modal(
    results,
    '',
    'Results',
    serviceReport(g) +
      `<div class="voteLine">${icon('ballot', 20)}<span>${summary} <b>${shares(g)[0]}%</b></span><span>${voteMargin(g)}</span></div>` +
      (completed ? '<p class="gain">All challenges complete</p>' : '') +
      actions
  )
  const outlook = popup.querySelector('.outlook')
  if (!outlook) return
  const box = $('branches')
  const input = ballot(g)
  outlook.addEventListener(
    'toggle',
    async () => {
      const rows = await scenarioRun(input)
      if (!box.isConnected) return
      box.innerHTML = rows
        .slice(1)
        .map(
          ({ stable, reelected, weak, floor, votes }, j) =>
            `<section><b>${tr(['Another blackout', 'A transit strike', 'A public audit'][j])}</b>
        <p>${tr(sectors[[3, 3, 0, 1, 2][weak]])} ${floor}% · ${tr(stable ? 'Stable' : 'In crisis')}<br>
        ${tr('Vote share')} ${votes[0]}% · ${tr(reelected ? 'Reelected' : 'Lost')}</p></section>`
        )
        .join('')
    },
    { once: true }
  )
}

;
// Westbound carriageway. Chain the shared OSM endpoints in travel order.
function loeflingRoute(roads) {
  const points = []
  let x = 2515.9,
    z = 1256.3,
    d = 0
  for (;;) {
    const link = roads.find(
      ([name, , , p]) => name === 'Avenida Loefling' && p[0] === x && p[1] === z
    )
    if (!link) break
    if (points.length > 100) throw Error('Loop in Loefling route')
    const p = link[3]
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - x,
        dz = p[i + 1] - z
      points.push({ x, z, d, angle: Math.atan2(dz, -dx) })
      d += Math.hypot(dx, dz)
      x = p[i]
      z = p[i + 1]
    }
  }
  return {
    length: d,
    // Follow the surveyed polyline exactly. Only smooth the viewing direction.
    pose(meters, offset = 0) {
      const s = Math.max(0, Math.min(d, meters))
      let section = points[0]
      for (const next of points) {
        if (next.d > s) break
        section = next
      }
      const yaw = -Math.PI / 2 - this.heading(s)
      return {
        x: section.x - Math.cos(section.angle) * (s - section.d) + Math.cos(yaw) * offset,
        z: section.z + Math.sin(section.angle) * (s - section.d) + Math.sin(yaw) * offset,
        a: yaw,
      }
    },
    heading(s) {
      let a = points[0].angle
      for (let i = 1; i < points.length; i++) {
        const t = Math.max(0, Math.min(1, (s - points[i].d + 45) / 90))
        if (!t) break
        a += (points[i].angle - points[i - 1].angle) * t
      }
      return a
    },
  }
}
function positionRacePin() {
  const pin = $('racePin'),
    [x, y] = projectMap(2515.9, 1256.3)
  pin.hidden = issueView || x < 55 || x > innerWidth - 68 || y < 135 || y > innerHeight - 84
  pin.style.left = x + 'px'
  pin.style.top = y + 'px'
  pin.textContent = lang === 'es' ? '🏁 Pique' : '🏁 Sprint'
}
;(() => {
  const root = $('pique'),
    canvas = root.querySelector('canvas'),
    c = canvas.getContext('2d'),
    grid = $('gridRace'),
    keysPanel = $('raceKeys')
  const route = loeflingRoute(city.roads),
    held = new Set()
  const text = (es, en) => (lang === 'es' ? es : en)
  let w,
    h,
    frameID,
    last,
    time,
    speed,
    distance,
    lane,
    charge,
    boost,
    phase,
    best = 0
  try {
    best = Number(localStorage.getItem('pzo.loefling.2')) || 0
  } catch {}
  function resizeRace() {
    const ratio = Math.min(devicePixelRatio, 1920 / innerWidth, 1200 / innerHeight)
    w = canvas.width = Math.round(innerWidth * ratio)
    h = canvas.height = Math.round(innerHeight * ratio)
  }
  const rivalDistance = (t) => Math.max(0, t - 2.65) * 47
  function draw() {
    const gap = rivalDistance(time) - distance
    scene3d.sprint(route, distance, lane * 0.62, rivalDistance(time), boost, padLane)
    c.clearRect(0, 0, w, h)
    const wash = c.createLinearGradient(0, 0, 0, h)
    wash.addColorStop(0, '#0d1028ad')
    wash.addColorStop(0.32, '#ff973308')
    wash.addColorStop(0.75, '#f8494205')
    wash.addColorStop(1, '#12092785')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    if (phase !== 'run') return
    if (boost) {
      c.strokeStyle = '#81fbff77'
      c.lineWidth = 2
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4,
          r = 0.37 + ((time * 1.3 + i * 0.23) % 0.43)
        c.beginPath()
        c.moveTo(w * (0.5 + r * Math.cos(a)), h * (0.5 + r * Math.sin(a)))
        c.lineTo(w * (0.5 + (r + 0.13) * Math.cos(a)), h * (0.5 + (r + 0.13) * Math.sin(a)))
        c.stroke()
      }
    }
    const unit = Math.max(13, Math.min(w / 30, h / 27))
    c.textAlign = 'left'
    c.fillStyle = 'white'
    c.font = '900 ' + unit + 'px Nunito, sans-serif'
    c.fillText(Math.round(speed * 3.6) + ' km/h', 20, 42)
    c.font = 'bold ' + unit * 0.77 + 'px Arial'
    c.fillText(
      Math.max(0, Math.ceil(route.length - distance)) +
        ' m   /   ' +
        (gap > 0 ? '2' : '1') +
        'º   /   ' +
        Math.max(0, time).toFixed(2) +
        ' s',
      20,
      70
    )
    c.fillStyle = '#35324c'
    c.fillRect(20, 83, w * 0.31, 7)
    c.fillStyle = '#3cffff'
    c.fillRect(20, 83, w * 0.31 * charge, 7)
    c.fillStyle = '#fcff55'
    c.fillRect(0, 0, (w * distance) / route.length, 5)
    if (time < 0.7) {
      c.textAlign = 'center'
      c.font = 'italic 1000 ' + unit * 4 + 'px Nunito,sans-serif'
      c.fillText(time < 0 ? Math.ceil(-time) : text('¡YA!', 'GO!'), w / 2, h * 0.42)
    }
  }
  function padLane(n) {
    return [-3, 0, 3, 0][Math.floor(n / 26) % 4]
  }
  function tickRace(now) {
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    time += dt
    if (time >= 0) {
      boost = held.has(2) && charge > 0
      const steer = Number(held.has(1)) - Number(held.has(-1))
      lane = clamp(lane + steer * dt * 6.8, -4.8, 4.8)
      const curb = Math.abs(lane) > 4.1
      speed = clamp(
        speed + dt * (curb ? -24 : boost ? 17 : 9),
        0,
        curb ? 30 : boost ? 67 : Math.max(46, speed - 10 * dt)
      )
      if (boost) charge = Math.max(0, charge - dt * 0.18)
      const before = distance
      distance += speed * dt
      lane -= speed * (route.heading(distance) - route.heading(before)) * 0.14
      // Keep the passing lane clear when both cars are side by side.
      const gap = Math.abs(rivalDistance(time) - distance)
      if (gap < 12) lane = Math.min(lane, -0.6 + Math.max(0, gap - 5) * 0.76)
      const n = Math.floor(before / 3) + 1
      if (n % 26 === 15 && before < n * 3 && distance >= n * 3 && Math.abs(lane - padLane(n)) < 1.25)
        charge = Math.min(1, charge + 0.38)
    }
    draw()
    if (distance >= route.length) {
      phase = 'finish'
      if (!best || time < best) {
        best = time
        try {
          localStorage.setItem('pzo.loefling.2', String(best))
        } catch {}
      }
      menu(
        rivalDistance(time) < route.length ? text('¡GANASTE!', 'VICTORY') : text('SEGUNDO', 'SECOND'),
        time.toFixed(2) + ' s'
      )
    } else frameID = requestAnimationFrame(tickRace)
  }
  function menu(title, detail) {
    keysPanel.hidden = true
    grid.hidden = false
    grid.querySelector('h2').textContent = title
    grid.querySelector('p').textContent =
      detail + (best ? ' · ' + text('Récord ', 'Best ') + best.toFixed(2) + ' s' : '')
    $('goRace').textContent =
      phase === 'finish' ? text('Revancha', 'Retry') : text('Iniciar pique', 'Start sprint')
  }
  function resetRace() {
    time = -3
    distance = speed = 0
    lane = -2
    charge = 0.66
    boost = false
    held.clear()
  }
  function openRace() {
    if (!scene3d?.sprint) return
    if (!root.hidden || popup.open) return
    stop()
    raceStartedAt = Date.now()
    root.hidden = false
    scene3d.aerial.release()
    phase = 'grid'
    resetRace()
    resizeRace()
    // Warm adjacent street tiles while the driver reads the controls.
    let warm = 20
    function preview() {
      draw()
      if (--warm > 0) frameID = requestAnimationFrame(preview)
    }
    preview()
    menu(
      'LOEFLING',
      (route.length / 1000).toFixed(2) +
        ' km · ' +
        text(
          'Aceleras automáticamente. Gira con A/D o ◀ ▶. Recoge flechas celestes y usa espacio para el nitro.',
          'Auto throttle. Steer with A/D or ◀ ▶. Collect cyan arrows and press Space for nitro.'
        )
    )
  }
  function start() {
    if (phase === 'run') return
    cancelAnimationFrame(frameID)
    resetRace()
    phase = 'run'
    grid.hidden = true
    keysPanel.hidden = false
    last = performance.now()
    frameID = requestAnimationFrame(tickRace)
  }
  function leave() {
    cancelAnimationFrame(frameID)
    held.clear()
    root.hidden = true
    phase = ''
    raceStartedAt = null
    canvas.width = 1
    scene3d.endSprint()
    if (location.hash === '#pique')
      history.replaceState(null, '', location.pathname + location.search)
    refreshMap()
  }
  $('racePin').onclick = openRace
  $('goRace').onclick = start
  $('leaveRace').onclick = leave
  for (const b of keysPanel.children) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      held.add(+b.dataset.turn)
    }
    b.onlostpointercapture = b.onpointercancel = b.onpointerup = () => held.delete(+b.dataset.turn)
  }
  for (const event of ['keydown', 'keyup'])
    addEventListener(
      event,
      (e) => {
        if (root.hidden) return
        e.stopImmediatePropagation()
        e.preventDefault()
        const code = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, Space: 2 }[e.code]
        if (event === 'keyup') held.delete(code)
        else if (e.code === 'Escape') leave()
        else if (e.code === 'Enter' && !e.repeat) start()
        else if (code) held.add(code)
      },
      true
    )
  addEventListener('blur', () => held.clear())
  addEventListener('resize', () => {
    if (!root.hidden) {
      resizeRace()
      draw()
    }
  })
  function link() {
    if (location.hash === '#pique') openRace()
  }
  addEventListener('hashchange', link)
  // Restore the city and the election clock before following a direct link.
  addEventListener('DOMContentLoaded', link, { once: true })
})()

;
// Navigation reads positions only. Build one shortest-path tree per destination
// so missing a turn only requires a new projection onto the street network.
function missionGPS([name, x, z, reach]) {
  const goal = { x, z },
    radius = typeof reach === 'number' ? reach : 135
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const arrived = (p) => distance(p, goal) <= radius
  const vertices = new Map(),
    edges = [],
    queue = []
  function vertex(x, z) {
    const id = x + ',' + z
    if (!vertices.has(id)) {
      const v = { x, z, links: [], cost: Infinity }
      if (arrived(v)) {
        v.cost = 0
        queue.push(v)
      }
      vertices.set(id, v)
    }
    return vertices.get(id)
  }
  // Simplified street polylines sometimes omit the shared vertex at a T junction.
  // Split at nearby endpoints so navigation follows the road instead of cutting across blocks.
  const bins = new Map()
  const key = (i, j) => i * 10000 + j
  for (const [, width, bridge, p] of city.roads) {
    if (width < 4.8 || bridge) continue
    for (const i of [0, p.length - 2]) {
      const x = p[i],
        z = p[i + 1]
      if (!inPlayArea(x, z)) continue
      const k = key(Math.floor(x / 64), Math.floor(z / 64))
      if (!bins.has(k)) bins.set(k, new Set())
      bins.get(k).add(vertex(x, z))
    }
  }
  function link(a, b, width) {
    // A pickup can sit halfway down a long block. Insert its projection in
    // the road graph instead of routing straight through buildings when
    // neither end of the block is in the pickup circle.
    if (radius <= 20 && !arrived(a) && !arrived(b)) {
      const dx = b.x - a.x,
        dz = b.z - a.z
      const fraction = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)
      if (fraction > 0 && fraction < 1) {
        const u = a.x + fraction * dx,
          v = a.z + fraction * dz
        if (Math.hypot(x - u, z - v) <= radius) {
          const point = vertex(u, v)
          link(a, point, width)
          link(point, b, width)
          return
        }
      }
    }
    const cost = distance(a, b) * (width < 7 ? 1.24 : 1)
    if (!cost) return
    a.links.push({ to: b, cost })
    b.links.push({ to: a, cost })
    edges.push({ a, b, cost })
  }
  for (const [, width, bridge, points] of city.roads) {
    if (width < 4.8) continue
    let a
    for (let j = 0; j < points.length; j += 2) {
      const x = points[j],
        z = points[j + 1]
      const b = inPlayArea(x, z) ? vertex(x, z) : null
      if (a && b && a !== b) {
        const cuts = [],
          dx = x - a.x,
          dz = z - a.z
        if (!bridge) {
          for (
            let i = Math.floor((Math.min(a.x, x) - 3) / 64);
            i <= Math.floor((Math.max(a.x, x) + 3) / 64);
            i++
          )
            for (
              let j = Math.floor((Math.min(a.z, z) - 3) / 64);
              j <= Math.floor((Math.max(a.z, z) + 3) / 64);
              j++
            )
              for (const v of bins.get(key(i, j)) || []) {
                if (v === a || v === b) continue
                const t = ((v.x - a.x) * dx + (v.z - a.z) * dz) / (dx * dx + dz * dz)
                if (t > 0 && t < 1 && Math.hypot(v.x - a.x - t * dx, v.z - a.z - t * dz) < 2.6)
                  cuts.push({ v, t })
              }
        }
        let head = a
        for (const { v } of cuts.sort((u, v) => u.t - v.t)) {
          link(head, v, width)
          head = v
        }
        link(head, b, width)
      }
      a = b
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i]
    v.pending = false
    for (const { to, cost } of v.links) {
      if (to.cost <= v.cost + cost) continue
      to.cost = v.cost + cost
      to.next = v
      if (!to.pending) {
        to.pending = true
        queue.push(to)
      }
    }
  }
  let previousCost
  function route(p) {
    const sx = Math.sin(p.a),
      cz = Math.cos(p.a)
    let chosenCost
    let best = Infinity,
      foot,
      next
    for (const { a, b, cost } of edges) {
      if (!Number.isFinite(a.cost)) continue
      const dx = b.x - a.x,
        dz = b.z - a.z
      const f = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1)
      const u = a.x + dx * f,
        v = a.z + dz * f
      // At junctions avoid snapping to the crossing carriageway for a frame.
      const cross = dx * cz + dz * sx
      const remaining = Math.min(a.cost + cost * f, b.cost + cost * (1 - f))
      // Prefer a continuous route when two roads overlap. A true detour
      // wins once we are six metres clear of the old carriageway.
      const jump = Math.abs(previousCost - remaining) > 60 ? 36 : 0
      const d = jump + (u - p.x) ** 2 + (v - p.z) ** 2 + (24 * cross * cross) / (dx * dx + dz * dz)
      if (d >= best) continue
      best = d
      chosenCost = remaining
      foot = { x: u, z: v }
      next = a.cost + cost * f < b.cost + cost * (1 - f) ? a : b
    }
    previousCost = chosenCost
    const points = [{ x: p.x, z: p.z }]
    if (foot) points.push(foot)
    for (let v = next; v; v = v.next) points.push({ x: v.x, z: v.z })
    points.push(goal)
    // Clip the final segment exactly where the mission triggers.
    let length = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      if (arrived(b)) {
        let lo = 0,
          hi = 1
        const at = (f) => ({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f })
        for (let j = 0; j < 16; j++) {
          const m = (lo + hi) / 2
          if (arrived(at(m))) hi = m
          else lo = m
        }
        points.length = i + 1
        points[i] = at(hi)
      }
      length += distance(a, points[i])
      points[i].d = length
    }
    // Warn before the junction, even when the next straight is a long segment.
    const look = points.find((v) => v.d >= 14) || points.at(-1)
    const delta = Math.atan2(look.x - p.x, p.z - look.z) - p.a
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    if (Math.abs(turn) < 0.35) {
      for (let i = 2; i < points.length - 1; i++) {
        const a = points[i - 1],
          b = points[i],
          c = points[i + 1]
        if (b.d > 115) break
        if (b.d < 14 || distance(a, b) < 2 || distance(b, c) < 2) continue
        const bend = Math.atan2(c.x - b.x, b.z - c.z) - Math.atan2(b.x - a.x, a.z - b.z)
        const angle = Math.atan2(Math.sin(bend), Math.cos(bend))
        if (Math.abs(angle) > 0.65) return { points, length, turn: angle, ahead: Math.round(b.d) }
      }
    }
    return { points, length, turn }
  }
  function draw(canvas, p, points, wide) {
    const c = canvas.getContext('2d')
    let x = p.x,
      z = p.z,
      s = 1.1
    if (wide) {
      const xs = points.map((v) => v.x),
        zs = points.map((v) => v.z)
      x = (Math.min(...xs) + Math.max(...xs)) / 2
      z = (Math.min(...zs) + Math.max(...zs)) / 2
      s = Math.min(1, 180 / Math.max(1, Math.max(...xs) - x), 135 / Math.max(1, Math.max(...zs) - z))
    }
    c.fillStyle = '#e5e1d4'
    c.fillRect(0, 0, 420, 320)
    c.save()
    c.translate(210, wide ? 160 : 222)
    if (!wide) c.rotate(-p.a)
    c.scale(s, s)
    c.translate(-x, -z)
    paint(c, near(x, z, 320 / s), s)
    c.beginPath()
    c.arc(goal.x, goal.z, radius, 0, Math.PI * 2)
    c.fillStyle = '#ffad2277'
    c.fill()
    c.beginPath()
    for (const v of points) c.lineTo(v.x, v.z)
    c.strokeStyle = 'white'
    c.lineWidth = 15 / s
    c.stroke()
    c.strokeStyle = '#733bd4'
    c.lineWidth = 9 / s
    c.stroke()
    const end = points.at(-1)
    c.beginPath()
    c.arc(end.x, end.z, 12 / s, 0, Math.PI * 2)
    c.fillStyle = '#ffcb26'
    c.strokeStyle = '#16284c'
    c.lineWidth = 4 / s
    c.fill()
    c.stroke()
    c.translate(p.x, p.z)
    c.rotate(p.a)
    c.scale(1 / s, 1 / s)
    c.beginPath()
    c.moveTo(0, -21)
    c.lineTo(15, 15)
    c.lineTo(0, 9)
    c.lineTo(-15, 15)
    c.closePath()
    c.fillStyle = '#04c8ff'
    c.lineWidth = 5
    c.fill()
    c.stroke()
    c.restore()
  }
  return { route, draw, arrived, name }
}

;
// Original practice questions. The first answer is correct before shuffling.
const bachillerato = [
  [
    'Álgebra',
    'Si 3x − 5 = 16, ¿cuánto vale x?',
    '7',
    '11',
    '3',
    'Suma 5 a ambos lados y divide 21 entre 3.',
  ],
  [
    'Geometría',
    'Una cancha mide 30 m por 40 m. ¿Cuánto mide su diagonal?',
    '50 m',
    '70 m',
    '35 m',
    'Por Pitágoras, la diagonal es la raíz de 900 + 1.600.',
  ],
  [
    'Probabilidad',
    'Hay 3 metras azules y 2 verdes en una bolsa. Sacas una al azar. ¿Qué probabilidad hay de que sea verde?',
    '40 %',
    '60 %',
    '20 %',
    'Dos de las cinco metras son verdes.',
  ],
  [
    'Física',
    'Una buseta recorre 18 km en 30 minutos. ¿Cuál es su rapidez media?',
    '36 km/h',
    '9 km/h',
    '54 km/h',
    'Divide 18 km entre media hora.',
  ],
  [
    'Física',
    'En la central de Guri, ¿qué energía entrega el generador a la red?',
    'Eléctrica',
    'Térmica',
    'Química',
    'Las turbinas giran y el generador convierte ese movimiento en electricidad.',
  ],
  [
    'Química',
    'Un átomo neutro de carbono tiene 6 protones. ¿Cuántos electrones tiene?',
    '6',
    '12',
    '3',
    'La carga positiva y la negativa se compensan.',
  ],
  [
    'Química',
    'A 25 °C, una solución tiene pH 3. ¿Cómo se clasifica?',
    'Ácida',
    'Básica',
    'Neutra',
    'A esa temperatura, un pH menor que 7 indica acidez.',
  ],
  [
    'Biología',
    '¿En qué orgánulo de una hoja ocurre la fotosíntesis?',
    'Cloroplasto',
    'Mitocondria',
    'Núcleo',
    'Los cloroplastos contienen clorofila que capta la luz.',
  ],
  [
    'Biología',
    '¿Qué células de la sangre transportan la mayor parte del oxígeno?',
    'Glóbulos rojos',
    'Plaquetas',
    'Glóbulos blancos',
    'La hemoglobina de los glóbulos rojos se une al oxígeno.',
  ],
  [
    'Historia',
    '¿Qué se declaró en Venezuela el 5 de julio de 1811?',
    'La independencia',
    'La abolición de la esclavitud',
    'La creación de la Gran Colombia',
    'El Congreso declaró la independencia de siete provincias.',
  ],
  [
    'Historia',
    '¿En qué año se libró la batalla de Carabobo que consolidó la independencia?',
    '1821',
    '1810',
    '1830',
    'El ejército patriota venció el 24 de junio de 1821.',
  ],
  [
    'Geografía',
    '¿Qué río desemboca en el Orinoco en Ciudad Guayana?',
    'Caroní',
    'Apure',
    'Caura',
    'Puerto Ordaz y San Félix están junto a la confluencia del Caroní y el Orinoco.',
  ],
  [
    'Geografía',
    '¿Cuál es la capital del estado Bolívar?',
    'Ciudad Bolívar',
    'Ciudad Guayana',
    'Upata',
    'Ciudad Bolívar se conocía antes como Angostura.',
  ],
  [
    'Castellano',
    'En «Llegaron los muchachos a clase», ¿cuál es el sujeto?',
    'Los muchachos',
    'Llegaron',
    'A clase',
    'El sujeto concuerda en número con el verbo, aunque aparezca después.',
  ],
  [
    'Literatura',
    '¿Quién escribió Doña Bárbara?',
    'Rómulo Gallegos',
    'Andrés Bello',
    'Arturo Uslar Pietri',
    'Gallegos situó la novela en los llanos venezolanos.',
  ],
  [
    'Castellano',
    '¿Por qué lleva tilde la palabra «río»?',
    'Por el hiato con í tónica',
    'Porque es aguda',
    'Porque es esdrújula',
    'La vocal cerrada tónica se separa de la abierta en dos sílabas, rí-o.',
  ],
]
function schoolQuiz() {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    return items
  }
  // Keep a mix of language, sciences, math and Venezuelan studies on every attempt.
  const questions = shuffle(
    [
      [0, 3, 2],
      [3, 7, 2],
      [7, 9, 1],
      [9, 13, 3],
      [13, 16, 2],
    ].flatMap(([a, b, count]) => shuffle(bachillerato.slice(a, b)).slice(0, count))
  )
  return {
    questions: questions.map(([subject, text, a, b, c, why]) => ({
      subject,
      text,
      options: shuffle([a, b, c]),
      answer: a,
      why,
    })),
    index: 0,
    score: 0,
    choice: null,
  }
}

;
// Street entrances, in pickup/drop-off pairs. The initial camera faces west
// along Calle Cuchivero, looking toward the Movistar tower.
const yummyRoute = {
  start: { x: 469.5, z: -220.6, a: -1.915 },
  quick: [
    ['Torre Movistar', 311, -164, 16],
    ['Orinokia Mall', -1129, 207, 16], // Las Américas entrance facing Daka and Traki
    ['C.C. Alta Vista II', -597, 339, 16],
    ['Colegio Loyola', 1855, -373, 16],
    ['UCAB Guayana', 1783, -67, 16],
    ['Monumento a la Familia', 1093, -13, 16],
    ['Los Saltos · Calle 04', 1500.2, -198.1, 16],
    ['C.C. Costa América', 800, -928, 16],
  ],
  clients: ['Mari', 'Leo', 'Andrés', 'Clara'],
  fares: [4, 5, 6],
}

;
// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let previous,
    listeners,
    errand,
    returnFocus,
    handoff = 0,
    waiting = 0
  const t = (es, en) => (lang === 'es' ? es : en)
  let spawn = { x: -14.7, z: -295.7, a: -1.921 }
  let stage = 0,
    mode,
    root,
    checkpoint,
    gps,
    wide,
    lastGuide,
    initialDistance,
    routePoints
  function halt() {
    held.clear()
    stop()
  }
  const held = new Set()
  const generator = [highlights.find(([name]) => name === 'Ciudad Traki Alta Vista'), sites[1]]
  const { start: firstFare, quick, clients, fares } = yummyRoute
  const jobs = {
    date: { spawn: firstFare, route: quick },
    school: { spawn: { x: -1397, z: 336.7, a: 1.357 }, route: [sites[14]] },
    power: { spawn, route: generator },
  }
  let jobId = 'power',
    destinations = generator,
    stops = generator.map((d) => d[0]),
    exam
  const client = () => Math.floor(stage / 2)
  const pickup = () => stage % 2 === 0
  const wallet = () => fares.slice(0, client()).reduce((a, b) => a + b, 0)
  const isRide = () => !errand && jobId === 'date'
  const stamped = () => {
    try {
      return JSON.parse(localStorage.getItem('wayana.trips.1')) || {}
    } catch {
      return {}
    }
  }
  const keep = () => {
    try {
      localStorage.setItem('wayana.trips.1', JSON.stringify({ ...stamped(), [jobId]: true }))
    } catch {}
  }
  function select(id) {
    jobId = id
    spawn = jobs[id].spawn
    destinations = jobs[id].route
    stops = destinations.map((d) => d[0])
    stage = seconds = 0
    exam = null
    running = perfect = false
    Object.assign(car, spawn)
    mode = 'intro'
    halt()
    show()
  }
  function menu() {
    const done = stamped()
    const item = (id, symbol, title, desc) =>
      button(
        icon(symbol, 29) +
          '<span><b>' +
          (done[id] ? '✓ ' : '') +
          title +
          '</b>' +
          desc +
          '</span>' +
          icon('chevron', 16),
        'pick-' + id
      )
    panel(
      t('¿Pa’ dónde vamos?', 'Where to?'),
      '<div class="jobCards missions">' +
        item(
          'date',
          'Approval',
          t('Tres carreritas y una cita', 'Three fares and a date'),
          t('3 viajes para ver a Clara', '3 fares to meet Clara')
        ) +
        item(
          'school',
          'book',
          t('¡Por fin bachiller!', 'Graduation day'),
          t('Acierta 7 de 10 en el Loyola', 'Score 7/10 at Loyola · Spanish quiz')
        ) +
        item(
          'power',
          'Power',
          t('¡Prende la final!', 'Power the final!'),
          t('Lleva la planta a Orinokia', 'Deliver the generator to Orinokia')
        ) +
        '</div>',
      checkpoint ? button(t('Continuar · ', 'Resume · ') + checkpoint.label, 'continue') : ''
    )
  }
  function rideAction() {
    return (pickup() ? t('Recoge a ', 'Pick up ') : t('Deja a ', 'Drop off ')) + clients[client()]
  }
  function rideProgress() {
    return (
      '<span class="fareTrack" aria-label="' +
      client() +
      ' / 3">' +
      fares
        .map(
          (fare, i) =>
            '<span class="' +
            (i < client() ? 'paid' : i === client() ? 'current' : '') +
            '">' +
            (i < client() ? '✓ ' : '') +
            '$' +
            fare +
            '</span>'
        )
        .join('') +
      '</span><b>$' +
      wallet() +
      ' / $15</b>'
    )
  }
  // Preserve the stop ID and the position of the car throughout boarding.
  // The payout is derived from the completed pair, so replaying an input,
  // pausing or resuming cannot award a second fare.
  function board() {
    halt()
    mode = 'handoff'
    handoff = 0
    root.className = 'handoff'
    root.innerHTML =
      backButton() +
      '<div class="rideCue" role="status">' +
      (pickup() ? t('Sube ', 'Boarding · ') : t('Baja ', 'Leaving · ')) +
      clients[client()] +
      '</div>'
  }
  function completeStop() {
    const id = client()
    const boarded = pickup()
    if (stage === destinations.length - 1) {
      mode = 'end'
      chime([392, 494, 587, 784])
      show()
      return
    }
    stage++
    chime(boarded ? [523, 659] : [659, 784, 1047])

    go(false)
    if (boarded) {
      root.insertAdjacentHTML(
        'beforeend',
        '<div role="status" class="rideCue success"><span>✓</span>' +
          clients[id] +
          t(' a bordo', ' on board') +
          '</div>'
      )
    } else routeCue(fares[id])
  }
  function farePair() {
    const i = client() * 2
    return (
      '<div class="ridePair"><strong>' +
      stops[i] +
      '</strong>' +
      icon('chevron', 20) +
      '<strong>' +
      stops[i + 1] +
      '</strong></div>'
    )
  }
  function routeCue(payment = 0) {
    if (!isRide() || !pickup()) return
    const i = client()
    const title = fares[i] ? t('Carrera ', 'Fare ') + (i + 1) + '/3' : t('♥ Cita', '♥ Date')
    const earned = payment ? '<b>✓ +$' + payment + '</b>' : ''
    root.insertAdjacentHTML(
      'beforeend',
      '<div role="status" class="rideCue success newFare"><div>' +
        earned +
        title +
        ' · ' +
        clients[i] +
        '</div>' +
        farePair() +
        '</div>'
    )
  }
  function quiz() {
    const q = exam.questions[exam.index]
    const answered = exam.choice !== null,
      ok = exam.choice === q.answer
    panel(
      q.subject,
      '<b>' +
        t('Aciertos', 'Correct') +
        ' · ' +
        exam.score +
        '/10　' +
        t('Meta', 'Goal') +
        ' 7</b><p lang="es">' +
        q.text +
        '</p><div class="jobCards" lang="es">' +
        q.options
          .map((o, i) =>
            answered
              ? '<div class="answer ' +
                (o === q.answer ? 'right' : o === exam.choice ? 'miss' : '') +
                '">' +
                (o === q.answer ? '✓ ' : o === exam.choice ? '✗ ' : '') +
                o +
                '</div>'
              : button(o, 'answer' + i)
          )
          .join('') +
        '</div>' +
        (answered ? '<p><b>' + (ok ? '¡Bien!' : 'Repaso') + '</b> · ' + q.why + '</p>' : ''),
      answered
        ? button(exam.index === 9 ? t('Ver nota', 'Results') : t('Siguiente →', 'Next →'), 'next')
        : ''
    )
  }
  function roadTips() {
    return (
      '<p class="how">' +
      t(
        'Sigue el GPS. Al llegar, toca el botón o pulsa T.',
        'Follow the GPS. Tap the button or press T on arrival.'
      ) +
      '</p>'
    )
  }
  const other = () => button(t('Misiones', 'Missions'), 'menu')
  function jobIntro() {
    if (jobId === 'date')
      return panel(
        t('Tres carreritas y una cita', 'Three fares and a date'),
        '<div class="call"><div class="portrait p1"></div><p><b>Clara · Los Saltos</b><br>' +
          t('«¿Vamos por helados a Costa América?»', '“Ice cream at Costa América?”') +
          '</p></div><div class="fareGoal">Yummy Rides <b>3 ' +
          t('viajes', 'rides') +
          ' → $15</b></div>',
        button(t('Empezar', 'Start'), 'drive')
      )
    return panel(
      t('¡Por fin bachiller!', 'Graduation day'),
      '<p>' +
        t(
          'Maneja al Loyola y acierta 7 de 10. Puedes repetir el examen allí mismo.',
          'Drive to Loyola and score 7/10 on the Spanish quiz. You can retry at the school.'
        ) +
        '</p>' +
        roadTips(),
      button(t('Ir al Loyola', 'To Loyola'), 'drive')
    )
  }
  const par = 90
  let seconds = 0,
    running = false,
    spin = 0,
    perfect = false
  const timeText = () =>
    Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
  const inGreen = () => Math.abs(Math.sin(spin)) <= 0.34
  function meter() {
    const needle = $('startNeedle')
    needle.style.left = 50 + Math.sin(spin) * 49 + '%'
    needle.style.background = inGreen() ? '#fff' : '#10253e'
    $('startCue').textContent = inGreen()
      ? t('¡AHORA!', 'NOW!')
      : t('Espera el centro…', 'Wait for the middle…')
  }
  function button(label, id) {
    return '<button data-turno="' + id + '">' + label + '</button>'
  }
  function awardPower() {
    if (mode !== 'end' || jobId !== 'power' || g.done || g.uyapar) return false
    g.uyapar = true
    tally(g)
    save()
    return true
  }
  function finish() {
    if (mode === 'handoff') completeStop()
    if (!errand && !['menu', 'intro'].includes(mode))
      checkpoint = ['drive', 'pause', 'ignition', 'quiz', 'failed'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            jobId,
            label: stops[stage],
            exam,
            position: { ...car },
            seconds,
            running,
            spin,
          }
        : null
    halt()
    listeners.abort()
    gps = null
    scene3d.clearRiders()
    root.remove()
    document.body.classList.remove('short')
    Object.assign(car, previous.car)
    ;({ driving, hoodView, viewPitch, viewYaw } = previous)
    globalThis.shortStory = null
    if (awardPower()) notice(t('Primeros auxilios · Salud +10', 'First aid · Health +10'))
    else save()
    showMap(true)
    if (previous.issues) showIssues()
    render()
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    if (errand) {
      const done = errand
      errand = null
      done(mode === 'delivered')
    }
  }
  function feedback() {
    const title = 'Wayana beta · ' + stops[stage]
    const body = t(
      '¿Dónde te quedaste? ¿Qué esperabas que pasara?',
      'Where did you get stuck? What did you expect to happen?'
    )
    return (
      '<a class="tripFeedback" target="_blank" rel="noopener noreferrer" href="https://github.com/InojosaCS/Wayana/issues/new?title=' +
      encodeURIComponent(title) +
      '&amp;body=' +
      encodeURIComponent(body) +
      '">' +
      t('Opinar sobre la beta · GitHub público ↗', 'Beta feedback · Public GitHub ↗') +
      '</a>'
    )
  }
  function backButton() {
    const intro = mode === 'intro'
    const label = intro ? t('Misiones', 'Missions') : t('Mapa', 'Map')
    return (
      '<button class="missionBack" data-turno="' +
      (intro ? 'menu' : 'map') +
      '" aria-label="' +
      t('Volver a ', 'Back to ') +
      label +
      '">' +
      icon('chevron', 21) +
      '<span>' +
      label +
      '</span></button>'
    )
  }
  function panel(title, body, actions) {
    root.scrollTop = 0
    root.className = 'brief'
    root.innerHTML =
      backButton() +
      '<div class="tools">' +
      button(lang === 'es' ? 'EN' : 'ES', 'lang') +
      musicButton() +
      '<button class="skipSong" onclick="soundtrack.next()" aria-label="' +
      t('Siguiente canción', 'Next track') +
      '" title="' +
      t('Siguiente canción', 'Next track') +
      ' (N)">⏭</button>' +
      '</div><article><div class="tricolor"></div><small>PUERTO ORDAZ / ' +
      (mode === 'menu'
        ? t('3 MISIONES', '3 MISSIONS')
        : mode === 'quiz'
          ? 'LOYOLA · ' + (exam.index + 1) + '/10'
          : mode === 'intro'
            ? { power: 'ALTA VISTA', school: 'ORINOKIA', date: 'YUMMY RIDES' }[jobId]
            : mode === 'end'
              ? timeText()
              : stops[stage]) +
      '</small><h1>' +
      title +
      '</h1>' +
      body +
      '<footer>' +
      actions +
      '</footer>' +
      (mode === 'pause' || mode === 'end' ? feedback() : '') +
      '</article>'
  }
  function show() {
    const job = errand
      ? t('Busca materiales', 'Pick up supplies')
      : stage
        ? t('Lleva la planta', 'Deliver the generator')
        : t('Recoge la planta', 'Pick up the generator')
    if (mode === 'menu') return menu()
    if (mode === 'quiz') return quiz()
    if (mode === 'failed')
      return panel(
        exam.score + '/10',
        '<p>' +
          t(
            'Te faltaron ' + (7 - exam.score) + ' para graduarte. ¡Vamos otra vez!',
            'You needed ' + (7 - exam.score) + ' more to graduate. Try again!'
          ) +
          '</p>',
        button(t('Repetir examen', 'Retry exam'), 'retry') + other()
      )
    if (mode === 'end') {
      keep()
      if (jobId === 'date')
        return panel(
          t('¡Cita con Clara!', 'Date with Clara!'),
          '<div class="call"><div class="portrait p1"></div><p>' +
            t(
              '«Tú invitas hoy. ¡La próxima me toca a mí!»',
              '“Your treat today. Next time’s on me!”'
            ) +
            '</p></div><div class="fareGoal">✓ 3/3 Yummy <b>+$15</b></div><p>♥ ' +
            stops[stage] +
            ' · −$15</p>',
          other() + button(t('Repetir', 'Replay'), 'replay')
        )
      if (jobId === 'school')
        return panel(
          t('¡Te graduaste!', 'You graduated!'),
          '<div class="diploma">★ WAYANA ★<h2>Bachiller de la República</h2>Colegio Loyola Gumilla<br><b>' +
            exam.score +
            '/10</b><br><small>Recuerdo del juego · Sin validez oficial</small></div>',
          other() + button(t('Otro examen', 'New quiz'), 'retry')
        )
    }
    if (mode === 'intro' && jobId !== 'power') return jobIntro()
    if (mode === 'intro')
      return panel(
        t('¡Prende la final!', 'Power the final!'),
        '<div class="call"><div class="portrait p1"></div><p><b>' +
          t('Dani · Orinokia', 'Dani · Orinokia') +
          '</b><br>' +
          t(
            '«¡Se fue la luz en los penales! Trae la planta de Traki a Orinokia.»',
            '“Blackout during penalties! Bring the generator from Traki to Orinokia.”'
          ) +
          '</p></div>' +
          guide(),
        button(t('Ir a Traki →', 'Go to Traki →'), 'drive')
      )
    if (mode === 'ignition') {
      panel(
        t('¡Dale arranque!', 'Fire it up!'),
        '<p>' +
          t(
            'Toca o pulsa T en la zona verde para ganar ★.',
            'Tap or press T in the green zone for a ★.'
          ) +
          '</p>' +
          '<div style="position:relative;height:34px;background:linear-gradient(to right,#e59738 33.33%,#078468 33.33% 66.67%,#e59738 66.67%);border-radius:10px"><span id="startNeedle" style="position:absolute;top:-4px;bottom:-4px;width:6px;transform:translateX(-50%);border-radius:4px"></span></div><p id="startCue" style="text-align:center;font-weight:1000"></p>',
        button(t('T · Encender', 'T · Start'), 'collect')
      )
      meter()
      return
    }
    if (mode === 'end') {
      const stars = 1 + Number(seconds <= par) + Number(perfect)
      return panel(
        t('¡Gooool de Guayana!', 'Guayana scores!'),
        '<div style="background:#123052;border-radius:14px;color:#ffd44a;text-align:center;padding:12px;font-size:28px;font-weight:1000">' +
          '★'.repeat(stars) +
          '☆'.repeat(3 - stars) +
          '　' +
          timeText() +
          '</div><p>' +
          t(
            'Volvió la luz en Orinokia justo para el último penal. ¡El puesto de primeros auxilios también está activo!',
            'Lights came back at Orinokia for the final penalty. The first aid tent is back up too!'
          ) +
          '</p>' +
          '<div>✓ ' +
          t('Planta entregada', 'Generator delivered') +
          '</div><div>' +
          (seconds <= par ? '✓ ' : '○ ') +
          t('Llegar en 90 segundos', 'Arrive in 90 seconds') +
          '</div><div>' +
          (perfect ? '✓ ' : '○ ') +
          t('Arranque en verde', 'Green start') +
          '</div>',
        button(
          t('Mapa', 'Map') + (!g.done && !g.uyapar ? t(' · Salud +10', ' · Health +10') : ''),
          'map'
        ) +
          button(t('Repetir', 'Replay'), 'replay') +
          other()
      )
    }
    root.scrollTop = 0
    root.className = isRide() ? 'trip yummy' : 'trip'
    root.innerHTML =
      backButton() +
      '<aside><small style="font-size:0.9em">' +
      (errand
        ? 'Paseo Las Américas'
        : isRide()
          ? stops[stage]
          : stage + 1 + ' / ' + stops.length + '　' + stops[stage]) +
      '</small>' +
      (errand || jobId === 'power'
        ? job
        : jobId === 'date'
          ? rideAction()
          : t('Presenta el examen', 'Take the exam')) +
      (errand
        ? ''
        : '<div id="runTime" style="font-size:13px;font-variant-numeric:tabular-nums;color:#88f9ca"></div>') +
      '<progress max="1"></progress><div id="meters"></div><div id="direction"></div></aside><div class="tools">' +
      button(t('Pausa', 'Pause'), 'pause') +
      '</div><button id="routeBox" data-turno="zoom"><canvas width="420" height="320"></canvas><span></span></button><div id="pedals">' +
      button('◀', 'left') +
      button('▼', 'reverse') +
      button(t('Freno', 'Brake'), 'brake') +
      button('▲', 'gas') +
      button('▶', 'right') +
      '</div><div id="tip"></div><button id="collect" data-turno="collect" hidden></button>'
    if (isRide()) {
      $('runTime').innerHTML = rideProgress()
      root.querySelector('#routeBox').insertAdjacentHTML('afterbegin', farePair())
    }
    root.querySelector('#routeBox').classList.toggle('wide', wide)
    lastGuide = -Infinity
    updateGuide()
  }
  function guide() {
    if (isRide()) return farePair() + '<p class="how">' + rideAction() + ' · ' + stops[stage] + '</p>'
    if (jobId !== 'power')
      return (
        '<p>' +
        stops[stage] +
        ' · ' +
        (jobId === 'date' ? rideAction() : t('Acierta 7 de 10', 'Get 7 out of 10')) +
        '</p>' +
        roadTips()
      )
    return (
      roadTips() +
      '<p class="how">★ ' +
      t('Extra si llegas en 90 s', 'Bonus for arriving within 90s') +
      '</p>'
    )
  }
  function updateGuide() {
    if (!errand && !isRide())
      $('runTime').textContent =
        jobId === 'school'
          ? t('Meta · 7/10', 'Goal · 7/10')
          : timeText() + (seconds <= par ? '　★ ≤ 1:30' : '　' + t('¡Sigue!', 'Keep going!'))
    const ready = gps.arrived(car)
    const collect = $('collect')
    collect.hidden = !ready
    if (ready) root.querySelector('.rideCue.success')?.remove()
    if (ready) {
      const label = [
        t('recoger la planta', 'pick up the generator'),
        t('instalar la planta', 'install the generator'),
      ][stage]
      collect.textContent = errand
        ? t('Presiona T para recoger materiales', 'Press T to pick up supplies')
        : jobId === 'date'
          ? 'T · ' + (pickup() ? t('Subir', 'Pick up') : t('Bajar', 'Drop off'))
          : jobId === 'school'
            ? t('T · Presentar examen', 'T · Start exam')
            : 'T · ' + label
      $('tip').hidden = true
    } else $('tip').hidden = running && speed >= 0 && !(speed === 0 && held.has('gas'))
    const { length, turn, points, ahead } = gps.route(car)
    routePoints = ready ? null : points
    gps.draw(root.querySelector('canvas'), car, points, wide)
    root.querySelector('#routeBox span').textContent = wide
      ? t('− Volver al GPS', '− Back to GPS')
      : t('+ Ver ruta', '+ View route')
    $('meters').textContent =
      (ready ? 0 : Math.ceil(length)) + ' m  ·  ' + Math.round(Math.abs(speed) * 3.6) + ' km/h'
    root.querySelector('progress').value = 1 - length / initialDistance
    $('direction').textContent = ready
      ? t('⚑ Llegaste · Pulsa T', '⚑ Arrived · Press T')
      : length < 25
        ? t('⚑ Llegando', '⚑ Arriving')
        : Math.abs(turn) > 2.3
          ? t('↶ Da la vuelta despacio', '↶ Turn around slowly')
          : Math.abs(turn) < 0.35
            ? t('↑ Sigue recto', '↑ Straight ahead')
            : turn > 0
              ? t('↱ Gira a la derecha', '↱ Turn right')
              : t('↰ Gira a la izquierda', '↰ Turn left')
    if (isRide() && ready)
      $('direction').textContent =
        Math.abs(speed) < 1.2 ? t('✓ Llegaste', '✓ Arrived') : t('Frena para parar', 'Brake to stop')
    else if (ahead && !ready) $('direction').textContent += t(' en ', ' in ') + ahead + ' m'
    $('tip').textContent =
      speed < 0
        ? t('↓ Reversa', '↓ Reverse')
        : !speed && held.has('gas')
          ? t('↓ Retrocede y gira', '↓ Reverse and steer')
          : t('↑ Acelera · ← → Gira', '↑ Gas · ← → Steer')
  }
  function setupGPS() {
    waiting = 0
    gps = missionGPS(errand ? ['Paseo Las Américas', -827, 2] : destinations[stage])
    initialDistance = Math.max(1, gps.route(car).length)
    wide = false
  }
  function go(announce = true) {
    mode = 'drive'
    halt()
    setupGPS()
    show()
    if (announce) routeCue()
  }
  function pause() {
    mode = 'pause'
    halt()
    if (errand)
      return panel(
        t('Materiales para la ciudad', 'City supplies'),
        '<p>' +
          t(
            'Sigue el GPS y pulsa T en la zona amarilla.',
            'Follow the GPS and press T in the yellow zone.'
          ) +
          '</p>',
        button(t('Seguir', 'Resume'), 'resume') +
          button(t('Volver a la alcaldía', 'Back to city hall'), 'map')
      )
    panel(
      t('En pausa', 'Paused'),
      guide() +
        '<p class="how">' +
        t(
          '↑ Acelera · ↓ Reversa · ← → Gira · Espacio frena. M guarda tu avance en esta pestaña.',
          '↑ Gas · ↓ Reverse · ← → Steer · Space brakes. M keeps your place in this tab.'
        ) +
        '</p>',
      button(t('Seguir', 'Resume'), 'resume') + button(t('Reiniciar', 'Restart'), 'again')
    )
  }
  function action(id) {
    if (id === 'menu' || id === 'replay') awardPower()
    if (id === 'menu') {
      mode = 'menu'
      return show()
    }
    if (id?.startsWith('pick-')) return select(id.slice(5))
    if (id === 'retry') {
      exam = schoolQuiz()
      mode = 'quiz'
      return show()
    }
    if (mode === 'quiz' && id?.startsWith('answer') && exam.choice === null) {
      const q = exam.questions[exam.index]
      exam.choice = q.options[Number(id.slice(6))]
      if (exam.choice === q.answer) {
        exam.score++
        chime([523, 659])
      }
      return show()
    }
    if (mode === 'quiz' && id === 'next' && exam.choice !== null) {
      if (exam.index === 9) {
        mode = exam.score >= 7 ? 'end' : 'failed'
        if (mode === 'end') chime([392, 494, 587, 784])
      } else {
        exam.index++
        exam.choice = null
      }
      return show()
    }
    if (id === 'lang') {
      changeLanguage()
      return mode === 'pause' ? pause() : show()
    }
    if (id === 'collect' && mode === 'drive' && gps.arrived(car)) {
      if (errand) {
        mode = 'delivered'
        return finish()
      }
      if (isRide()) return board()
      chime([494, 660])
      if (jobId === 'school') {
        halt()
        exam = schoolQuiz()
        mode = 'quiz'
        return show()
      }
      if (!stage) {
        stage++
        setupGPS()
        show()
      } else {
        halt()
        mode = 'ignition'
        spin = -Math.PI / 2
        show()
      }
      return
    }
    if (id === 'collect' && mode === 'ignition') {
      perfect = inGreen()
      mode = 'end'
      chime([392, 494, 587, 784])
      show()
      return
    }
    if (id === 'zoom') {
      root.querySelector('.rideCue.success')?.remove()
      wide = !wide
      root.querySelector('#routeBox').classList.toggle('wide', wide)
      updateGuide()
      return
    }
    if (id === 'map') return finish()
    if (id === 'continue' && checkpoint) {
      select(checkpoint.jobId)
      ;({ stage, mode, exam } = checkpoint)
      ;({ seconds, running, spin } = checkpoint)
      Object.assign(car, checkpoint.position)
      checkpoint = null
      if (mode === 'drive') setupGPS()
      show()
      if (mode === 'drive') routeCue()
      return
    }
    if (id === 'again' || id === 'replay') {
      checkpoint = null
      stage = 0
      seconds = 0
      running = false
      perfect = false
      mode = 'intro'
      Object.assign(car, spawn)
      halt()
      if (id === 'replay') return go()
      show()
    }
    if (id === 'pause') pause()
    if (id === 'resume') {
      mode = 'drive'
      show()
    }
    if (id === 'drive' && mode === 'intro') {
      checkpoint = null
      go()
    }
  }
  function start(run = null, direct = 'menu') {
    if (globalThis.shortStory || popup.open || raceStartedAt !== null) return
    returnFocus = document.activeElement
    errand = run
    spawn = jobs.power.spawn
    jobId = 'power'
    destinations = generator
    stops = generator.map((d) => d[0])
    previous = { car: { ...car }, driving, hoodView, viewPitch, viewYaw, issues: issueView }
    globalThis.shortStory = nightShift
    listeners = new AbortController()
    stage = 0
    seconds = 0
    running = false
    perfect = false
    showMap(false)
    stop()
    driving = true
    hoodView = false
    viewPitch = viewYaw = 0
    Object.assign(car, spawn)
    document.body.classList.add('short')
    root = document.createElement('div')
    root.id = 'turno'
    document.body.append(root)
    root.onanimationend = (e) => {
      if (e.target.matches('.rideCue.success')) e.target.remove()
    }
    root.onclick = (e) => action(e.target.closest('[data-turno]')?.dataset.turno)
    root.onpointerdown = (e) => {
      const key = e.target.dataset.turno
      if (['left', 'right', 'gas', 'reverse', 'brake'].includes(key)) {
        e.target.setPointerCapture(e.pointerId)
        held.add(key)
        e.target.onlostpointercapture = () => held.delete(key)
      }
    }
    for (const name of ['keydown', 'keyup'])
      window.addEventListener(
        name,
        (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'KeyJ' || e.code === 'KeyN') return
          e.stopImmediatePropagation()
          if (e.code === 'KeyM' && name === 'keydown' && !e.repeat) {
            e.preventDefault()
            finish()
            return
          }
          if (e.code === 'KeyT' && name === 'keydown' && !e.repeat) return action('collect')
          const key = {
            Space: 'brake',
            KeyS: 'reverse',
            ArrowDown: 'reverse',
            KeyW: 'gas',
            ArrowUp: 'gas',
            KeyA: 'left',
            ArrowLeft: 'left',
            KeyD: 'right',
            ArrowRight: 'right',
          }[e.code]
          if (name === 'keyup') {
            held.delete(key)
            return
          }
          if (e.code === 'Escape' && !e.repeat) {
            if (mode === 'drive') pause()
            else if (mode === 'pause') action('resume')
            else if (mode === 'intro') action('menu')
            else finish()
          }
          if (key && mode === 'drive') {
            held.add(key)
            e.preventDefault()
          }
        },
        { capture: true, signal: listeners.signal }
      )
    window.addEventListener('blur', halt, { signal: listeners.signal })
    if (errand) return go()
    if (direct === 'continue' && checkpoint) return action('continue')
    if (jobs[direct]) return select(direct)
    mode = 'menu'
    show()
  }
  function frame(dt, ms) {
    if (mode === 'ignition') {
      spin += dt * 2.5
      meter()
    }
    if (mode === 'handoff') {
      handoff += dt
      if (handoff >= 2.6) completeStop()
    }
    if (mode === 'drive') {
      if (!errand) {
        if (held.has('gas') || held.has('reverse')) running = true
        if (running) seconds += dt
      }
      keys.KeyW = held.has('gas')
      keys.KeyS = held.has('reverse')
      keys.KeyA = held.has('left')
      keys.KeyD = held.has('right')
      keys.Space = held.has('brake')
      const sub = Math.ceil(dt / 0.014)
      for (let i = 0; i < sub; i++) {
        driveStep(dt / sub)
      }
      if (isRide()) {
        // Stopping in the marked zone is enough. T or a tap works too.
        waiting = gps.arrived(car) && Math.abs(speed) < 1.2 ? waiting + dt : 0
        if (waiting > 0.55) board()
      }
      if (mode === 'drive' && ms - lastGuide > 110) {
        lastGuide = ms
        updateGuide()
      }
    }
    const atDoor = mode === 'handoff'
    const rider =
      isRide() && (mode === 'drive' || atDoor)
        ? {
            id: client(),
            points: atDoor ? null : routePoints,
            pickup: pickup(),
            progress: atDoor ? handoff / 2.6 : null,
            x: destinations[stage][1],
            z: destinations[stage][2],
          }
        : null
    scene3d.draw(
      dt,
      ms,
      errand || mode === 'menu' || atDoor || mode === 'end' ? null : destinations[stage],
      mode === 'menu' ? 'menu' : jobId === 'power' && (mode === 'end' || mode === 'ignition'),
      rider,
      isRide() && mode !== 'menu'
    )
  }
  function status() {
    const stamps = stamped()
    const ids = Object.keys(jobs)
    return {
      total: ids.length,
      completed: ids.filter((id) => stamps[id] === true).length,
      paused: !!checkpoint,
    }
  }
  return { start, frame, status }
})()

;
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

;
// A fictional monthly model. Monetary values use millions of game dollars.
// Forecasting is pure: every preview and the actual close use this function.
const citySettings = {
  health: [0, 10, 4],
  education: [0, 10, 4],
  police: [0, 10, 4],
  fire: [0, 10, 3],
  transit: [0, 10, 4],
  roads: [0, 10, 3],
  power: [0, 100, 40],
  water: [0, 100, 50],
  fuel: [0, 100, 30],
  tax: [4, 20, 10],
  crime: [0, 100, 0],
  bets: [0, 1, 0],
  border: [0, 1, 0],
}
function policyStart() {
  return {
    month: 1,
    cash: 27,
    streak: 0,
    won: false,
    medals: 0,
    readings: [],
    settings: Object.fromEntries(Object.entries(citySettings).map(([k, v]) => [k, v[2]])),
    metrics: {
      approval: 55,
      economy: 55,
      tourists: 3200,
      roads: 48,
      commute: 41,
      life: 73.2,
      literacy: 91.3,
      robbery: 58,
      murder: 3.8,
      blackouts: 12,
      response: 17,
      water: 76,
      fuel: 71,
      demand: 0,
    },
  }
}
// Each neighbourhood gets three months, then the next unsolved request takes over.
const petitions = [
  [
    'Villa Colombia',
    'blackouts',
    'power',
    8,
    -1,
    '¡Otra vez se fue la luz!',
    'Another blackout!',
    'Ya podemos abrir la panadería de noche.',
    'Our bakery can stay open after dark.',
  ],
  [
    'Unare',
    'commute',
    'transit',
    35,
    -1,
    'Se nos va el día en la parada.',
    'We spend all day at the bus stop.',
    '¡Llegamos a tiempo al turno!',
    'We made it to work on time!',
  ],
  [
    'Alta Vista',
    'robbery',
    'police',
    46,
    -1,
    'Nos robaron al salir del cine.',
    'We got robbed outside the movies.',
    'La gente volvió a la plaza.',
    'The square is busy again.',
  ],
  [
    'Los Saltos',
    'literacy',
    'education',
    94,
    1,
    'Faltan cupos en la escuela.',
    'We need more school places.',
    '¡Abrimos el club de lectura!',
    'Our reading club is open!',
  ],
  [
    'San Félix',
    'water',
    'water',
    85,
    1,
    'El tanque está seco.',
    'The water tank is empty.',
    '¡Volvió el agua!',
    'The taps are running again!',
  ],
  [
    'Chilemex',
    'response',
    'fire',
    14,
    -1,
    'Los bomberos tardan demasiado.',
    'Fire engines take too long.',
    'El mercado se salvó del incendio.',
    'The market survived the fire.',
  ],
]
function civicRequest(s) {
  const round = Math.floor((s.month - 1) / 3)
  return s.petition ?? round % petitions.length
}
function honors(s) {
  return petitions.filter((_, i) => s.medals & (1 << i)).length
}
function activeDistricts(s) {
  return honors({ medals: s.medals & ~s.suspended })
}
function policyForecast(state) {
  const { settings: p, metrics: m, cash } = state
  const cap = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
  const round = (x, d = 1) => Math.round(x * d) / d
  const next = {}
  const move = (k, target, lo = 0, hi = 100, rate = 0.32, unit = 1) => {
    const a = m[k],
      b = cap(target, lo, hi)
    const change = (b - a) * rate
    return (next[k] = round(
      a + Math.sign(change) * Math.min(Math.abs(b - a), Math.max(1 / unit, Math.abs(change))),
      unit
    ))
  }
  const subsidies = round((p.power + p.water + p.fuel) * 0.05, 10)
  const services = p.health + p.education + p.police + p.fire + p.transit + p.roads
  const grantBonus = activeDistricts(state)
  const grants = 10 + grantBonus
  const taxes = round(p.tax * (1.45 + m.economy * 0.019), 10)
  const visitors = round(m.tourists / 2300, 10)
  const income = round(grants + taxes + visitors + p.bets * 3 + p.crime * 0.05, 10)
  const costs = round(5 + services + subsidies + m.demand / 500, 10)
  const net = round(income - costs, 10)
  const balance = round(cash + net, 10)
  const debt = balance < 0 ? Math.min(15, 3 - balance * 0.12) : 0
  const traffic = m.demand / 200 + m.tourists / 2400
  const roads = move('roads', 32 + 7 * p.roads - traffic - p.fuel * 0.045 - debt)
  const water = move('water', 46 + p.water * 0.53 - debt)
  const fuel = move('fuel', 50 + p.fuel * 0.48 - debt)
  const blackouts = move(
    'blackouts',
    19 - p.power * 0.18 + traffic * 0.25 + debt * 0.6,
    0,
    40,
    0.42,
    10
  )
  const response = move(
    'response',
    23 - 1.6 * p.fire + (55 - roads) * 0.09 + traffic * 0.18 + debt * 0.3,
    3,
    45,
    0.45,
    10
  )
  const commute = move(
    'commute',
    60 - 2.6 * p.transit - 0.24 * roads + p.fuel * 0.08 + traffic * 1.3,
    10,
    100,
    0.45,
    10
  )
  const literacy = move(
    'literacy',
    86 + 1.55 * p.education - 0.075 * blackouts - debt * 0.12,
    40,
    100,
    0.13,
    10
  )
  const robbery = move(
    'robbery',
    89 -
      6.1 * p.police +
      p.crime * 0.53 +
      p.bets * 8 -
      (literacy - 90) * 1.6 -
      (m.economy - 50) * 0.32 +
      debt,
    2,
    220,
    0.4,
    10
  )
  const murder = move(
    'murder',
    1.7 + 0.043 * robbery + p.crime * 0.032 - 0.17 * p.police,
    0.1,
    20,
    0.28,
    10
  )
  const life = move(
    'life',
    70 +
      p.health * 1.17 +
      water * 0.052 -
      response * 0.16 -
      murder * 0.25 -
      blackouts * 0.12 -
      debt * 0.25,
    48,
    88,
    0.15,
    10
  )
  const safety = cap(112 - robbery * 0.65 - murder * 4)
  const health = cap((life - 55) * 3.4)
  const mobility = cap(123 - commute * 1.5)
  const quality = cap(
    0.23 * safety +
      0.19 * health +
      0.18 * roads +
      0.12 * water +
      0.13 * mobility +
      0.15 * (100 - blackouts * 4)
  )
  const demand = move(
    'demand',
    p.border ? Math.max(0, quality - 38) * 18 : 0,
    0,
    1200,
    p.border ? 0.48 : 1
  )
  const tourists = move(
    'tourists',
    Math.max(0, quality - 30) ** 1.5 * (p.border ? 32 : 19) + p.bets * 500,
    0,
    32000,
    0.38
  )
  const economy = move(
    'economy',
    23 +
      0.21 * roads +
      0.15 * fuel +
      0.2 * safety +
      (literacy - 85) * 1.4 +
      tourists / 780 +
      demand * 0.012 +
      p.bets * 3 -
      (p.tax - 10) * 2.2 -
      blackouts * 0.59 -
      p.crime * 0.14 -
      debt
  )
  const parts = [
    health * 0.17,
    (literacy - 70) * 0.32,
    safety * 0.19,
    mobility * 0.15,
    water * 0.08,
    fuel * 0.06,
    economy * 0.25,
    19 - blackouts * 0.5,
    -p.tax * 1.5,
    -p.crime * 0.1,
    -debt,
  ].map((n) => round(n, 10))
  const target = cap(
    round(
      parts.reduce((a, b) => a + b, 0),
      10
    )
  )
  move('approval', target, 0, 100, 0.45, 10)
  const [, metric, , goal, sign] = petitions[civicRequest(state)]
  const missed =
    honors(state) < petitions.length && state.turns === 1 && (next[metric] - goal) * sign < 0
  if (missed) next.approval = Math.max(0, round(next.approval - 2, 10))
  return {
    missed,
    next,
    net,
    balance,
    income,
    costs,
    services,
    subsidies,
    taxes,
    visitors,
    parts,
    target,
    quality,
    health,
    mobility,
    safety,
  }
}
function policyMonth(s) {
  const f = policyForecast(s)
  const i = civicRequest(s),
    [, k, , goal, sign] = petitions[i]
  s.lastMiss = f.missed ? i : null
  s.lastMedal = null
  if (!(s.medals & (1 << i)) && (f.next[k] - goal) * sign >= 0) {
    s.medals |= 1 << i
    s.lastMedal = i
  }
  if (s.lastMedal !== null || (s.turns ?? 3) === 1) {
    s.petition = (i + 1) % petitions.length
    for (let n = 0; n < petitions.length && s.medals & (1 << s.petition); n++)
      s.petition = (s.petition + 1) % petitions.length
    if (Number.isInteger(s.priority) && !(s.medals & (1 << s.priority))) s.petition = s.priority
    delete s.priority
    s.turns = 3
  } else {
    s.petition = i
    s.turns = (s.turns ?? 3) - 1
  }
  // A short interruption is forgiven. A second missed close suspends funding.
  s.suspended = 0
  s.slips = petitions.map(([, key, , target, direction], j) => {
    if (!(s.medals & (1 << j)) || (f.next[key] - target) * direction >= 0) return 0
    const months = (s.slips?.[j] || 0) + 1
    if (months >= 2) s.suspended |= 1 << j
    return months
  })
  s.balanced = f.net >= 0 && f.balance >= 0
  // Immutable history keeps trial closes independent from the saved game.
  s.readings = [...(s.readings || []).slice(-5), petitions.map(([, k]) => s.metrics[k])]
  s.metrics = f.next
  s.cash = f.balance
  s.month++
  s.streak =
    s.cash >= 0 && f.net >= 0 && s.metrics.approval >= 70 && activeDistricts(s) >= 5
      ? s.streak + 1
      : 0
  if (s.streak >= 3) s.won = true
}
// Hold every other slider fixed. Check solvency for the whole request
// window, even if a higher setting would earn the star in the first month.
function districtOffer(state, index) {
  if (!petitions[index]) return null
  const [, metric, key, target, sign] = petitions[index]
  const current = state.settings[key]
  const [, max] = citySettings[key]
  const step = max === 100 ? 5 : 1
  const months =
    state.medals & (1 << index) ? 1 : index === civicRequest(state) ? (state.turns ?? 3) : 3
  const meets = (value) => (value - target) * sign >= 0
  if (current >= max || meets(state.metrics[metric])) return null

  function simulate(amount) {
    const trial = { ...state, settings: { ...state.settings, [key]: amount } }
    return Array.from({ length: months }, () => {
      policyMonth(trial)
      return { value: trial.metrics[metric], cash: trial.cash, slips: trial.slips }
    })
  }
  const baseline = simulate(current)
  if (baseline.some((m) => meets(m.value))) return null
  const protectedStars = state.medals & ~state.suspended
  const unsafe = (m, j) =>
    m.cash < 0 || m.slips.some((n, i) => protectedStars & (1 << i) && n > baseline[j].slips[i])
  let partial = null
  // The cheapest successful setting wins. Otherwise keep the strongest
  // affordable improvement over both today and the unchanged projection.
  for (let amount = (Math.floor(current / step) + 1) * step; amount <= max; amount += step) {
    const trial = simulate(amount)
    if (trial.some(unsafe)) continue
    const first = trial.findIndex((m) => meets(m.value))
    const reaches = first >= 0
    const horizon = reaches ? first + 1 : months
    const metricValue = trial[horizon - 1].value
    if (
      !reaches &&
      ((metricValue - baseline[horizon - 1].value) * sign <= 0 ||
        (metricValue - (partial?.metricValue ?? state.metrics[metric])) * sign <= 0)
    )
      continue
    const balance = trial[0].cash
    const net = Math.round((balance - state.cash) * 10) / 10
    const offer = { key, amount, horizon, metricValue, net, balance, reaches }
    if (reaches) return offer
    partial = offer
  }
  return partial
}

// Future closes use the real model on a copy. No news choices are assumed.
function policyPath(state, settings = state.settings) {
  const trial = { ...state, settings }
  const months = []
  for (let n = 0; n <= 12; n++) {
    if (n) policyMonth(trial)
    months.push({ ...trial.metrics, cash: trial.cash })
  }
  return months
}

// Solid segments are recorded readings. Short dashed segments are projections.
// The annual report instead compares two budgets on the same vertical scale.
function cityPlot(series, { history = null, baseline = [], large = false, lower = false } = {}) {
  const w = large ? 348 : 74,
    h = large ? 66 : 29
  const all = [...series, ...baseline]
  const min = Math.min(...all),
    max = Math.max(...all)
  const range = Math.max(max - min, 1)
  const x = (i) => Math.round(5 + (i * (w - 10)) / (series.length - 1))
  const y = (n) => Math.round(h / 2 - ((n - (min + max) / 2) / range) * (h - 12))
  const point = (values, i) => x(i) + ',' + y(values[i])
  const line = (values, start, end, cls) =>
    '<polyline class="' +
    cls +
    '" points="' +
    values
      .slice(start, end + 1)
      .map((n, i) => point(values, i + start))
      .join(' ') +
    '"/>'
  const dot = (i, cls) =>
    '<circle class="' + cls + '" r="3.5" cx="' + x(i) + '" cy="' + y(series[i]) + '"/>'
  const delta = history ? series[history] - series[0] : series.at(-1) - series[0]
  const tone = !delta ? 'steady' : (lower ? delta < 0 : delta > 0) ? 'improves' : 'declines'
  let body = ''
  if (large) {
    for (const i of [0, 3, 6, 9, 12])
      body += '<path class="plotGrid" d="M' + x(i) + ' 3v' + (h - 6) + '"/>'
    body +=
      '<polygon class="plotFill" points="5,' +
      h +
      ' ' +
      series.map((n, i) => point(series, i)).join(' ') +
      ' ' +
      x(12) +
      ',' +
      h +
      '"/>'
    if (baseline.length) body += line(baseline, 0, 12, 'plotPrior')
  }
  if (history) body += line(series, 0, history, '')
  body += line(series, history ?? 0, series.length - 1, history == null ? '' : 'plotFuture')
  body += dot(history ?? 0, 'plotNow') + dot(series.length - 1, 'plotEnd')
  return (
    '<svg class="cityPlot ' +
    tone +
    '" aria-hidden="true" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    body +
    '</svg>'
  )
}

const governmentKey = 'wayana.government.2'
function loadGovernment() {
  const initial = policyStart()
  try {
    const a = JSON.parse(localStorage.getItem(governmentKey))
    if (
      a &&
      Number.isSafeInteger(a.month) &&
      a.month > 0 &&
      Number.isSafeInteger(a.streak) &&
      Number.isFinite(a.cash) &&
      [a.petition, a.priority, a.lastMiss, a.lastMedal].every(
        (index) =>
          index == null || (Number.isInteger(index) && index >= 0 && index < petitions.length)
      ) &&
      (a.bulletin == null || [-1, 0, 1, 2, 3].includes(a.bulletin)) &&
      (a.turns == null || [1, 2, 3].includes(a.turns)) &&
      Number.isFinite(a.metrics?.approval) &&
      Object.entries(citySettings).every(
        ([k, [lo, hi]]) =>
          Number.isInteger(a.settings[k]) && a.settings[k] >= lo && a.settings[k] <= hi
      ) &&
      Object.keys(initial.metrics).every((k) => Number.isFinite(a.metrics[k]))
    ) {
      if (!Number.isInteger(a.medals)) {
        a.medals = 0
        a.streak = 0
        a.petition = 0
      }
      if (
        !Array.isArray(a.readings) ||
        a.readings.length > Math.min(a.month - 1, 6) ||
        !a.readings.every(
          (row) =>
            Array.isArray(row) &&
            row.length === petitions.length &&
            row.every((n) => Number.isFinite(n) && n >= 0 && n <= 220)
        )
      )
        a.readings = []
      return a
    }
  } catch {}
  return initial
}
function cityCouncil(host, t, action, onWin, s, initialTab = 0) {
  const opening = policyStart().metrics
  let tab = initialTab,
    pace = 0,
    seconds = 0,
    motion = 0,
    language,
    drawer = '',
    request = 0
  const saveCity = () => {
    try {
      localStorage.setItem(governmentKey, JSON.stringify(s))
    } catch {}
  }
  const groups = [
    ['health', 'education', 'police', 'fire'],
    ['transit', 'roads', 'power', 'water', 'fuel'],
    ['tax', 'crime', 'bets', 'border'],
  ]
  const links = {
    health: 'life',
    education: 'literacy',
    police: 'robbery',
    fire: 'response',
    transit: 'commute',
    roads: 'roads',
    power: 'blackouts',
    water: 'water',
    fuel: 'fuel',
    tax: 'approval',
    crime: 'murder',
    bets: 'economy',
    border: 'demand',
  }
  const lower = ['response', 'robbery', 'murder', 'commute', 'blackouts']
  const strings = () => ({
    health: t('Salud', 'Health'),
    education: t('Educación', 'Education'),
    police: t('Policía', 'Police'),
    fire: t('Bomberos', 'Fire service'),
    transit: t('Transporte público', 'Public transit'),
    roads: t('Vialidad', 'Roads'),
    power: t('Electricidad', 'Electricity'),
    water: t('Agua', 'Water'),
    fuel: t('Gasolina', 'Gasoline'),
    tax: t('Impuestos', 'Taxes'),
    crime: t('Tolerar crimen organizado', 'Tolerate organized crime'),
    bets: t('Permitir apuestas', 'Allow betting'),
    border: t('Abrir fronteras', 'Open borders'),
  })
  const metrics = () => ({
    approval: t('Apoyo', 'Approval'),
    economy: t('Economía', 'Economy'),
    tourists: t('Turistas al mes', 'Tourists / mo'),
    demand: t('Nuevos residentes al mes', 'New residents / mo'),
    roads: t('Estado vial', 'Road condition'),
    commute: t('Trayecto medio', 'Commute'),
    life: t('Esperanza de vida', 'Life expectancy'),
    literacy: t('Alfabetización', 'Literacy'),
    robbery: t('Robos', 'Robberies'),
    murder: t('Homicidios', 'Homicides'),
    response: t('Respuesta al fuego', 'Fire response'),
    blackouts: t('Apagones', 'Outages'),
    water: t('Agua continua', 'Reliable water'),
    fuel: t('Gasolina asequible', 'Affordable fuel'),
  })
  const format = (n) =>
    n.toLocaleString(lang === 'es' ? 'es-VE' : 'en-US', { maximumFractionDigits: 1 })
  const money = (n) => (n < 0 ? '−' : '') + '$' + format(Math.abs(n)) + 'M'
  const signed = (n) => (n > 0 ? '+' : '') + money(n)
  function value(k, n) {
    const unit = {
      response: ' min',
      commute: ' min',
      life: t(' años', ' yr'),
      blackouts: t(' h/mes', ' h/mo'),
      literacy: '%',
      water: '%',
      fuel: '%',
      approval: '%',
      economy: '/100',
      roads: '/100',
    }
    return format(n) + (unit[k] || '')
  }
  const comparison = (k, f) => {
    const a = s.metrics[k],
      b = f.next[k],
      good = b > a !== lower.includes(k)
    if (a === b) return value(k, a)
    return (
      '<span>' +
      value(k, a) +
      '</span> → <b class="' +
      (a === b ? '' : good ? 'better' : 'worse') +
      '">' +
      value(k, b) +
      '</b>'
    )
  }
  const svg = (path) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>'
  const art = {
    health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    education: 'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7',
    police: 'M12 2l9 4v5q0 7-9 11-9-4-9-11V6z M8 12l3 3 5-6',
    fire: 'M10 2q2 6-4 10-5 9 6 10 11-1 7-13l-3 4Q17 5 10 2z M12 22q-5-3 0-8 5 6 0 8',
    transit: 'M5 18V6q0-3 7-3t7 3v12H5z M5 12h14M8 15h1m6 0h1M7 18v3m10-3v3',
    roads: 'M3 21L8 3m13 18L16 3M12 4v3m0 4v3m0 4v3',
    power: 'M14 2L4 14h7l-1 8 10-12h-7z',
    water: 'M12 2Q8 9 6 12a7 7 0 1 0 12 0z',
    fuel: 'M3 21h13M5 21V4h9v17M5 10h9m0 3h2q2 0 2 3t3 0V8l-4-4',
    tax: 'M4 20L20 4M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    crime: 'M12 3L2 21h20z M12 10v4m0 3v.5',
    bets: 'M3 3h18v18H3zM7 7h.1M17 7h.1M7 17h.1M17 17h.1M12 12h.1',
    border: 'M2 8h19l-4-4M22 16H3l4 4',
  }
  let selectedPolicy = '',
    lastPath,
    currentOffer = null
  const metricName = (key) => (key === 'cash' ? t('Caja', 'Cash') : metrics()[key])
  const reading = (key, n) => (key === 'cash' ? money(n) : value(key, n))
  const budgetMetric = () => links[selectedPolicy] || 'cash'
  function refreshYear() {
    const metric = budgetMetric()
    const series = lastPath.map((row) => row[metric])
    const year = $('wYear')
    const end = reading(metric, series.at(-1))
    const label = (metric === 'cash' ? t('Caja · ', 'Cash · ') : '') + t('12 meses', '12 months')
    year.setAttribute(
      'aria-label',
      t('Proyección', 'Forecast') + ' · ' + label + ' · ' + metricName(metric) + ' ' + end
    )
    year.innerHTML =
      cityPlot(series, { lower: lower.includes(metric) }) +
      '<span>' +
      label +
      '<b>' +
      end +
      '</b></span>' +
      icon('chevron', 16)
  }
  function annualReport() {
    const before = previous && policyPath(s, previous)
    const focus = budgetMetric()
    const indicators = [...new Set([focus, 'cash', 'approval', petitions[civicRequest(s)][1]])].slice(
      0,
      3
    )
    const legend = before
      ? '<div class="plotLegend"><span>' +
        t('Presupuesto actual', 'Current budget') +
        '</span><span>' +
        t('Anterior', 'Previous') +
        '</span></div>'
      : ''
    return (
      '<div class="yearReport">' +
      legend +
      indicators
        .map((key) => {
          const series = lastPath.map((m) => m[key])
          const baseline = before ? before.map((m) => m[key]) : []
          const now = reading(key, series[0]),
            later = reading(key, series.at(-1))
          const debt = key === 'cash' ? series.findIndex((n, i) => i > 0 && n < 0) : -1
          const note =
            debt > 0
              ? '<small class="debtNotice">' +
                t('Deuda en ', 'Debt in ') +
                t('mes ', 'month ') +
                debt +
                '</small>'
              : ''
          const prior =
            baseline.length && baseline.at(-1) !== series.at(-1)
              ? '<small>' + t('Antes', 'Before') + ' ' + reading(key, baseline.at(-1)) + '</small>'
              : ''
          return (
            '<section data-metric="' +
            key +
            '"><div class="plotHeading"><b>' +
            metricName(key) +
            '</b><span>' +
            now +
            ' → <strong>' +
            later +
            '</strong></span></div>' +
            cityPlot(series, { baseline, large: true, lower: lower.includes(key) }) +
            '<div class="plotDates"><small>' +
            t('Hoy', 'Today') +
            '</small>' +
            note +
            prior +
            '<small>' +
            t('+12 meses', '+12 mo') +
            '</small></div></section>'
          )
        })
        .join('') +
      '<small>' +
      t('Mismo presupuesto, sin nuevas decisiones.', 'Same budget, no new decisions.') +
      '</small></div>'
    )
  }
  function districtTrend(i, compact = false) {
    const [, key, , , direction] = petitions[i]
    const past = (s.readings || []).map((row) => row[i])
    const values = past.concat(lastPath.slice(0, 4).map((row) => row[key]))
    const change = past.length ? s.metrics[key] - past[0] : values.at(-1) - values[0]
    const directionLabel = change === 0 ? '–' : change > 0 ? '↑' : '↓'
    const result = !change ? 'steady' : change * direction > 0 ? 'improves' : 'declines'
    const alt =
      (past.length ? t('Últimos meses', 'Recent months') : t('Proyección', 'Forecast')) +
      ' · ' +
      (change * direction > 0
        ? t('Mejora', 'Improving')
        : !change
          ? t('Sin cambio', 'Steady')
          : t('Empeora', 'Worsening')) +
      ' · ' +
      reading(key, values[0]) +
      ' → ' +
      reading(key, values[past.length || 3])
    return (
      '<span class="districtTrend ' +
      result +
      '" title="' +
      alt +
      '" role="img" aria-label="' +
      alt +
      '">' +
      cityPlot(values, { history: past.length, lower: direction < 0 }) +
      (compact ? '' : '<b aria-hidden="true">' + directionLabel + '</b>') +
      '</span>'
    )
  }
  function districtList() {
    return (
      '<div class="districtOverview"><div class="districtMoney">★ ' +
      activeDistricts(s) +
      '/6 <span>' +
      signed(activeDistricts(s)) +
      t('/mes', '/mo') +
      '</span></div>' +
      '<div class="plotLegend"><span>' +
      t('Historial', 'History') +
      '</span><span>' +
      t('Proyección', 'Forecast') +
      '</span></div></div>' +
      '<div class="districtList">' +
      petitions
        .map(([name, metric, key, goal, sign], i) => {
          const earned = !!(s.medals & (1 << i))
          const priority = i === guidanceDistrict()
          const next = s.priority === i
          const tag = earned
            ? s.slips?.[i]
              ? t('Recuperar', 'Restore')
              : '★'
            : i === civicRequest(s)
              ? t('Ahora', 'Now')
              : next
                ? '✓ ' + t('Siguiente', 'Next')
                : ''
          const task =
            earned || i === civicRequest(s)
              ? t('Ver presupuesto', 'View budget')
              : t('Elegir siguiente', 'Choose next')
          return (
            '<button data-city="neighbour' +
            i +
            '" title="' +
            task +
            '" class="districtLink' +
            (priority ? ' urgent' : '') +
            (next ? ' chosenNext' : '') +
            '">' +
            '<i>' +
            svg(art[key]) +
            '</i><span class="districtName"><strong>' +
            name +
            '</strong>' +
            (tag ? ' <em>' + tag + '</em>' : '') +
            '<small>' +
            metrics()[metric] +
            ' ' +
            format(s.metrics[metric]) +
            ' · ' +
            (sign > 0 ? '≥' : '≤') +
            value(metric, goal) +
            '</small></span>' +
            districtTrend(i) +
            '<span class="srOnly">' +
            task +
            '</span>' +
            icon('chevron', 16) +
            '</button>'
          )
        })
        .join('') +
      '</div>' +
      '<details class="districtHelp"><summary>' +
      t('Cómo ganar estrellas', 'How to earn stars') +
      '</summary><p>' +
      t(
        'Toca un barrio para ponerlo en la fila. Cumple su meta para ganar $1M al mes. Dos fallos seguidos pausan el aporte hasta que te recuperes.',
        'Tap a district to queue it. Reach its goal for $1M a month. Two missed closes pause the grant until service recovers.'
      ) +
      '</p></details>'
    )
  }

  function rows() {
    const labels = strings(),
      out = metrics()
    if (tab === 3)
      return (
        '<div class="wTable">' +
        Object.keys(out)
          .map((k) => '<div><span>' + out[k] + '</span><output id="out-' + k + '"></output></div>')
          .join('') +
        '</div><small>' +
        t(
          'Robos y homicidios por cada 100.000 habitantes al mes. Datos simulados.',
          'Robberies and homicides per 100,000 residents per month. Simulated data.'
        ) +
        '</small>'
      )
    return groups[tab]
      .map((k) => {
        const [min, max] = citySettings[k],
          toggle = max === 1
        return (
          '<div class="wRow' +
          (toggle ? ' isToggle' : '') +
          '"><label for="p-' +
          k +
          '"><i>' +
          svg(art[k]) +
          '</i>' +
          labels[k] +
          '</label>' +
          (toggle
            ? '<input type="checkbox" role="switch" ' + (s.settings[k] ? 'checked' : '')
            : '<strong id="val-' +
              k +
              '"></strong><input type="range" min="' +
              min +
              '" max="' +
              max +
              '" step="' +
              (max === 100 ? 5 : 1) +
              '" value="' +
              s.settings[k] +
              '"') +
          ' id="p-' +
          k +
          '" aria-describedby="out-' +
          k +
          '" data-budget="' +
          k +
          '"></div>'
        )
      })
      .join('')
  }
  function forecasts() {
    if (tab === 3) return ''
    const out = metrics()
    return groups[tab]
      .map(
        (k) =>
          `<div class="wEffect"><span>${out[links[k]]} · ${t('+1 mes', '+1 mo')}</span><output id="out-${k}"></output></div>`
      )
      .join('')
  }
  function build() {
    const focused = host.contains(document.activeElement) ? document.activeElement.dataset.city : null
    language = lang
    selectedPolicy = ''
    host.innerHTML =
      '<div class="wBar">' +
      action('govMap', icon('chevron', 18) + t('Mapa', 'Map')) +
      '<strong>' +
      t('Presupuesto', 'Budget') +
      '<span> / ' +
      (visiting === null ? 'Alta Vista' : petitions[visiting][0]) +
      '</span></strong>' +
      action('driveNow', icon('race', 17) + t('Misiones', 'Missions')) +
      action('moreGov', '•••') +
      '</div>' +
      '<div class="wPanel"><div class="wLedger"><div class="wFinance"><div><small id="wMonth"></small><strong id="wCash"></strong></div><div>' +
      (pace ? action('pauseGov', 'Ⅱ ' + pace + '×') : '') +
      action('monthGov', t('+1 mes', '+1 mo') + icon('chevron', 14)) +
      '</div></div>' +
      '<div id="wBalance"></div><progress max="15" id="wClock" ' +
      (pace ? '' : 'hidden') +
      '></progress></div><div class="wControls">' +
      '<div class="wTabs">' +
      [
        t('Servicios', 'Services'),
        t('Subsidios', 'Utilities'),
        t('Leyes', 'Laws'),
        t('Datos', 'Stats'),
      ]
        .map((v, i) => action('section' + i, v, i === tab ? 'chosen' : ''))
        .join('') +
      '</div>' +
      '<div class="wReach"><div class="wForecast"><div class="wLegend"><b>' +
      (tab === 3
        ? t('Hoy → Próximo mes', 'Today → Next month')
        : t('Toca un control', 'Select a control')) +
      '</b></div>' +
      forecasts() +
      '</div><button id="wYear" data-city="yearGov"></button></div><div class="wScroll">' +
      rows() +
      '</div>' +
      '<div class="wFoot">' +
      action('undoGov', t('↶ Deshacer', '↶ Undo')) +
      action('whyGov', t('¿Cómo funciona?', 'How it works')) +
      '</div></div></div>' +
      '<div id="wPin" hidden></div><section class="wPulse"><div id="wGoal"><div id="wStats"></div>' +
      action('districtGov', '') +
      '<details id="wTarget"><summary></summary><div></div></details></div>' +
      '<button id="wAlert" data-city="protectGov" hidden></button><button data-city="requestGov" id="wRequest"></button></section><div id="wSheet" hidden></div>'
    host
      .querySelector('[data-city=moreGov]')
      .setAttribute('aria-label', t('Más opciones', 'More options'))
    host.querySelector('[data-city=govMap]').ariaLabel = t('Volver al mapa', 'Back to map')
    host.querySelector('[data-city=monthGov]').ariaLabel = t('Avanzar un mes', 'Advance one month')
    host.querySelector('[data-city=pauseGov]')?.setAttribute('aria-label', t('Pausar', 'Pause'))
    host
      .querySelectorAll('.wTabs button')
      .forEach((button, i) => button.setAttribute('aria-pressed', String(i === tab)))
    if (focused) host.querySelector('[data-city="' + focused + '"]')?.focus({ preventScroll: true })
    function previewRow(input) {
      const effect = $('out-' + input.dataset.budget).parentElement
      if (effect.classList.contains('preview')) return
      host.querySelector('.wRow.current')?.classList.remove('current')
      input.closest('.wRow').classList.add('current')
      selectedPolicy = input.dataset.budget
      refreshYear()
      host.querySelector('.wEffect.preview')?.classList.remove('preview')
      effect.classList.add('preview')
    }
    host.querySelector('.wScroll').addEventListener('focusin', (e) => {
      if (e.target.dataset.budget) previewRow(e.target)
    })
    host.oninput = (e) => {
      const k = e.target.dataset.budget
      if (!k) return
      previewRow(e.target)
      if (drag !== k) {
        previous = { ...s.settings }
        drag = k
      }
      s.settings[k] = e.target.type === 'checkbox' ? Number(e.target.checked) : +e.target.value
      draw()
      saveCity()
    }
    host.onchange = () => {
      drag = ''
    }
    draw()
  }
  let previous = null,
    drag = ''
  function outlook(state) {
    const preview = { ...state }
    let horizon = 0
    do {
      policyMonth(preview)
      horizon++
    } while (horizon < (state.turns ?? 3) && preview.lastMedal == null)
    return { preview, horizon, ready: preview.lastMedal != null }
  }
  function choose(state, [, cash, k, delta, side, impact]) {
    if (side) choose(state, ['', 0, side, impact])
    state.cash = Math.round((state.cash + cash) * 10) / 10
    state.metrics[k] = Math.max(
      k === 'commute' ? 10 : k === 'response' ? 3 : k === 'robbery' ? 2 : 0,
      Math.min(k === 'tourists' ? 32000 : 100, Math.round((state.metrics[k] + delta) * 10) / 10)
    )
  }
  let reveal = false,
    atRisk = []
  // Try only the relevant slider. Related budgets and future news can change this result.
  function remedy(state) {
    const [, metric, key] = petitions[civicRequest(state)]
    const [, max] = citySettings[key]
    let prediction
    for (let n = state.settings[key]; n <= max; n += max === 100 ? 5 : 1) {
      prediction = outlook({ ...state, settings: { ...state.settings, [key]: n } })
      if (prediction.ready) return ''
    }
    return (
      strings()[key] +
      t(' al máximo → ', ' at max → ') +
      value(metric, prediction.preview.metrics[metric]) +
      t(' · No basta por sí solo', ' · Not enough on its own')
    )
  }
  function optionPreview(option) {
    const trial = { ...s, metrics: { ...s.metrics } }
    choose(trial, option)
    const { preview, horizon, ready } = outlook(trial)
    const [place, k, , goal, sign] = petitions[civicRequest(s)]
    const projected = { ...trial }
    policyMonth(projected)
    const details =
      honors(s) === 6
        ? ''
        : '<div class="timing"><b>' +
          place +
          ' · ' +
          metrics()[k] +
          ' ' +
          (sign === 1 ? '≥' : '≤') +
          value(k, goal) +
          '</b>' +
          '<span>' +
          t('Ahora', 'Now') +
          '<strong>' +
          value(k, trial.metrics[k]) +
          '</strong></span>' +
          '<span>' +
          t('Al cierre', 'At close') +
          '<strong>' +
          value(k, projected.metrics[k]) +
          (projected.lastMedal === civicRequest(s) ? ' ★' : '') +
          '</strong></span>' +
          (horizon > 1
            ? '<span>' +
              t('En ', 'In ') +
              horizon +
              t(' meses', ' mo') +
              '<strong>' +
              value(k, preview.metrics[k]) +
              (ready ? ' ★' : '') +
              '</strong></span>'
            : '') +
          '</div>' +
          (ready ? '' : remedy(trial))
    return {
      details,
      line:
        '<div class="wConsequence">' +
        t('Caja ', 'Cash ') +
        money(trial.cash) +
        (s.bulletin === -1 && !reveal
          ? ''
          : t(' · Próximo apoyo ', ' · Next approval ') + format(projected.metrics.approval) + '%') +
        t(' · Al cierre ★ ', ' · At close ★ ') +
        activeDistricts(projected) +
        '/6' +
        '</div>',
    }
  }
  const anchors = [
    [1905, -1087],
    [-3112, 2207],
    [-68, -23],
    [1514, -162],
    [6330, -5190],
    [772, -970],
  ]
  let visiting = null
  function visit(i) {
    visiting = i
    const [x, z] = anchors[i]
    host.querySelector('.wBar strong span').textContent = ' / ' + petitions[i][0]
    const small = innerWidth <= 760 && innerHeight > innerWidth
    const gap = host.querySelector('.wPulse').getBoundingClientRect().top
    const top = small ? host.querySelector('.wLedger').getBoundingClientRect().bottom : 70
    const [u, v] = flightPick(
      small ? innerWidth / 2 : host.querySelector('.wPanel').getBoundingClientRect().left / 2,
      (gap + top) / 2
    )
    centerX += x - u
    centerZ += z - v
    refreshMap()
    marker()
  }
  function marker() {
    const pin = $('wPin')
    if (visiting === null || !pin) return
    const [x, y] = flightProject(...anchors[visiting])
    const gap = host.querySelector('.wPulse').getBoundingClientRect().top
    const top = host.querySelector('.wLedger').getBoundingClientRect().bottom
    pin.hidden = y < Math.max(94, top + 30) || y > gap || x < 70 || x > innerWidth - 70
    if (pin.hidden) return
    const awarded = s.medals & ~s.suspended & (1 << visiting)
    const [place, k] = petitions[visiting]
    pin.style.left = x + 'px'
    pin.style.top = y + 'px'
    pin.classList.toggle('earned', !!awarded)
    const v = (awarded ? '★ ' : '') + place + ' · ' + metrics()[k] + ' ' + value(k, s.metrics[k])
    if (pin.textContent !== v) pin.textContent = v
  }
  function urgentDistrict() {
    const urgent = petitions.findIndex((_, j) => s.slips?.[j] === 1)
    return urgent === -1 ? petitions.findIndex((_, j) => s.slips?.[j] > 0) : urgent
  }
  function guidanceDistrict() {
    const urgent = urgentDistrict()
    if (urgent >= 0 && lastPath && s.slips[urgent] > 0) {
      const [, k, , goal, sign] = petitions[urgent]
      if ((lastPath[1][k] - goal) * sign < 0) return urgent
    }
    if (honors(s) === petitions.length) return -1
    return civicRequest(s)
  }

  function guidanceCard() {
    const index = guidanceDistrict()
    const today = petitions[index]
    const key = today?.[2]
    const row = key ? $('p-' + key)?.closest('.wRow') : null
    host.querySelectorAll('.wTabs button').forEach((button, i) => {
      button.classList.toggle('pointsHere', !!key && !!groups[i]?.includes(key))
    })
    host.querySelectorAll('.wRow.activePetition').forEach((el) => {
      if (el !== row) {
        el.classList.remove('activePetition')
        el.querySelector('.wPlan')?.remove()
      }
    })
    currentOffer = null
    if (!row) return
    row.classList.add('activePetition')
    let plan = row.querySelector('.wPlan')
    if (!plan) {
      plan = document.createElement('div')
      plan.className = 'wPlan'
      row.append(plan)
    }
    const [name, metric, , goal, sign] = today
    const horizon = s.medals & (1 << index) ? 1 : (s.turns ?? 3)
    const inTime = lastPath.findIndex(
      (m, n) => n > 0 && n <= horizon && (m[metric] - goal) * sign >= 0
    )
    const months = (n) => n + t(n === 1 ? ' mes' : ' meses', ' mo')
    const dial = (n) => (citySettings[key][1] === 100 ? n + '%' : money(n))
    if (inTime > 0) {
      plan.innerHTML =
        '<b>✓ ' +
        name +
        '</b><span>★ ' +
        value(metric, lastPath[inTime][metric]) +
        ' · ' +
        months(inTime) +
        '</span>'
      return
    }
    currentOffer = districtOffer(s, index)
    if (!currentOffer) {
      const cash = lastPath.slice(1, horizon + 1).some((m) => m.cash < 0)
      plan.innerHTML =
        '<b>' +
        name +
        '</b><span>' +
        (cash
          ? t('Revisa la caja', 'Check cash')
          : t('Meta ', 'Goal ') + (sign > 0 ? '≥' : '≤') + value(metric, goal)) +
        '</span>'
      return
    }
    const { amount, reaches, metricValue, net, horizon: by } = currentOffer
    const outcome = (reaches ? '★ ' : '') + value(metric, metricValue) + ' · ' + months(by)
    const hint = t('Usar ', 'Set ') + dial(amount)
    plan.innerHTML =
      '<div><b>' +
      name +
      ' · ' +
      outcome +
      '</b><small>' +
      t('Saldo mensual ', 'Monthly net ') +
      signed(net) +
      '</small></div>' +
      action('offerGov', hint)
    plan
      .querySelector('button')
      .setAttribute('aria-label', strings()[key] + ' · ' + hint + ' · ' + outcome)
  }

  function draw() {
    lastPath = policyPath(s)
    refreshYear()
    const f = policyForecast(s)
    $('wClock').value = seconds
    $('wMonth').textContent = t('Mes ', 'Month ') + s.month
    $('wCash').innerHTML =
      money(s.cash) +
      ' <span class="' +
      (f.net < 0 ? 'minus' : 'plus') +
      '">' +
      signed(f.net) +
      t('/mes', '/mo') +
      '</span>'
    $('wBalance').textContent =
      t('Ingresos ', 'Income ') +
      money(f.income) +
      t('  −  Gastos ', '  −  Costs ') +
      money(f.costs) +
      t('  ·  Cierre ', '  ·  Close ') +
      money(f.balance)
    $('wBalance').hidden = tab !== 3 && f.balance >= 0
    const count = activeDistricts(s),
      i = civicRequest(s),
      [place, k, , goal, sign] = petitions[i]
    const projected = { ...s }
    policyMonth(projected)
    const change = (now, next) => (now === next ? String(now) : now + ' → ' + next)
    $('wStats').innerHTML =
      icon('Approval', 20) + '<output>' + comparison('approval', f) + '</output>'
    $('wStats').title = metrics().approval
    $('wStats').querySelector('output').ariaLabel = metrics().approval + ' ' + $('wStats').textContent
    const districts = host.querySelector('[data-city=districtGov]')
    districts.textContent = '★ ' + change(count, activeDistricts(projected)) + '/6'
    districts.title = t('Barrios activos', 'Active districts')
    districts.ariaLabel = districts.title + ' ' + districts.textContent
    const target = $('wTarget')
    target.querySelector('summary').textContent = s.won
      ? t('✓ Ganaste', '✓ You won')
      : t('Reelección ', 'Re-election ') + change(s.streak, projected.streak) + '/3'
    const status = (ok, label) =>
      '<span class="' + (ok ? 'wOk' : 'wNeed') + '">' + (ok ? '✓ ' : '○ ') + label + '</span>'
    target.querySelector('div').innerHTML =
      t('3 meses seguidos', '3 months in a row') +
      '<br>' +
      status(f.next.approval >= 70, t('Apoyo ≥70%', 'Approval ≥70%')) +
      ' · ' +
      status(f.net >= 0 && f.balance >= 0, t('Sin deuda ni déficit', 'No debt or deficit')) +
      ' · ' +
      status(activeDistricts(projected) >= 5, t('5 barrios', '5 districts'))
    const done = honors(s) === petitions.length
    const reward = s.lastMedal != null ? petitions[s.lastMedal] : null
    const req = $('wRequest')
    const risk = urgentDistrict()
    const alerts = $('wAlert')
    alerts.hidden = risk < 0
    if (risk >= 0) {
      const [district, metric, , n, dir] = petitions[risk]
      alerts.textContent =
        district +
        ' · ' +
        (projected.slips[risk] === 0
          ? t('★ a salvo al cierre', '★ safe at close')
          : s.slips[risk] === 1
            ? t('Pierdes ★ al cierre', 'Lose ★ at close')
            : t('Recupera ★', 'Restore ★')) +
        ' · ' +
        metrics()[metric] +
        ' ' +
        (dir > 0 ? '≥' : '≤') +
        value(metric, n) +
        ' →'
    }
    const { preview, horizon, ready } = outlook(s)
    const missed = s.lastMiss != null ? petitions[s.lastMiss] : null
    const update = missed
      ? missed[0] +
        ' · ' +
        value(missed[1], s.metrics[missed[1]]) +
        t(' · Plazo vencido · −2 de apoyo', ' · Missed · −2 approval')
      : reward
        ? '★ ' + reward[0] + t(' · +$1M/mes', ' · +$1M/mo')
        : ''
    const months = (n) => n + t(n === 1 ? ' mes' : ' meses', ' mo')
    req.innerHTML =
      (update ? '<b class="wUpdate">' + update + '</b>' : '') +
      (done
        ? t('Ver datos de la ciudad →', 'View city stats →')
        : portrait(i % 4) +
          '<span><b>' +
          place +
          ' · ' +
          months(s.turns ?? 3) +
          '</b><br>' +
          metrics()[k] +
          ' ' +
          format(s.metrics[k]) +
          ' · ' +
          (sign > 0 ? '≥' : '≤') +
          value(k, goal) +
          (ready ? ' ✓' : '') +
          '</span>' +
          (s.readings?.length ? districtTrend(i, true) : '') +
          icon('chevron', 17))
    req.title = done
      ? t('Datos', 'Stats')
      : strings()[petitions[i][2]] +
        ' · ' +
        t('Proyección ', 'Forecast ') +
        value(k, preview.metrics[k])
    req.classList.toggle('ready', !done && ready)
    marker()
    guidanceCard()
    for (const k of tab === 3 ? Object.keys(s.metrics) : groups[tab]) {
      $('out-' + k).innerHTML = comparison(tab === 3 ? k : links[k], f)
      if (tab === 3 || citySettings[k][1] === 1) continue
      const [min, max] = citySettings[k],
        v = s.settings[k]
      const label = max === 10 ? money(v) : v + '%'
      $('val-' + k).textContent = label
      $('p-' + k).setAttribute('aria-valuetext', label)
      $('p-' + k).style.setProperty('--pct', ((v - min) / (max - min)) * 100 + '%')
    }
    for (const [index, [district, , key, limit, dir]] of petitions.entries()) {
      const row = $('p-' + key)?.closest('.wRow')
      if (!row || !(s.medals & (1 << index))) continue
      let hint = row.querySelector('.wRisk')
      if (!hint) {
        hint = document.createElement('div')
        hint.className = 'wRisk'
        row.append(hint)
      }
      const misses = projected.slips[index]
      hint.classList.toggle('unsafe', misses > 0)
      const status =
        misses === 0
          ? s.suspended & (1 << index)
            ? t('Recuperas ★', 'Regain ★')
            : t('Mantienes ★', 'Keep ★')
          : misses === 1
            ? t('★ en riesgo · 1 mes de margen', '★ at risk · 1 month left')
            : misses === 2
              ? t('Pierdes ★ al cerrar', 'Lose ★ at close')
              : t('★ en pausa', '★ paused')
      hint.hidden = misses === 0 && !(s.suspended & (1 << index))
      hint.textContent =
        district + ' · ' + status + ' · ' + (dir > 0 ? '≥' : '≤') + value(petitions[index][1], limit)
    }
    host.querySelector('[data-city=undoGov]').disabled = !previous
    globalThis.transitLevel = s.settings.transit === 0 ? 0 : s.settings.transit < 6 ? 1 : 2
    globalThis.cityProsperity = s.metrics.economy
  }
  function show(mode) {
    drawer = mode
    const panel = $('wSheet')
    panel.hidden = !mode
    if (!mode) {
      panel.replaceChildren()
      return
    }
    const f = policyForecast(s)
    let title = '',
      body = ''
    if (mode === 'warning') {
      title = t('Vas a perder una estrella', 'A star is about to lapse')
      const next = { ...s }
      policyMonth(next)
      body =
        '<p>' +
        t(
          'Segundo mes sin cumplir la meta. Si cierras así, pierdes la estrella y su aporte hasta que el servicio se recupere.',
          'Second month below target. If you close now, the star and its grant pause until service recovers.'
        ) +
        '</p>' +
        atRisk
          .map((i) => {
            const [place, metric, , goal, sign] = petitions[i]
            return action(
              'neighbour' + i,
              place +
                ' · ' +
                metrics()[metric] +
                ' ' +
                value(metric, next.metrics[metric]) +
                ' · ' +
                t('Meta ', 'Goal ') +
                (sign === 1 ? '≥' : '≤') +
                value(metric, goal) +
                '<br>' +
                t('Ajustar presupuesto →', 'Adjust budget →')
            )
          })
          .join('') +
        (!s.extension && s.cash >= 4
          ? action(
              'extendGov',
              t(
                'Usar reserva · $4M por un mes de gracia (una sola vez)',
                'Use reserves · $4M for one extra month (once per term)'
              )
            )
          : '') +
        action(
          'acceptGov',
          t('Cerrar igual · ', 'Close anyway · ') +
            '★ ' +
            activeDistricts(s) +
            ' → ' +
            activeDistricts(next)
        )
    } else if (mode === 'districts') {
      title = t('Barrios de Guayana', 'Guayana districts')
      body = districtList()
    } else if (mode === 'year') {
      title = t('Proyección · 12 meses', '12-month forecast')
      body = annualReport()
    } else if (mode === 'news') {
      const [headline, story, ...options] = s.bulletin === -1 ? debate() : bulletins()[s.bulletin]
      title = headline
      const previews = options.map(optionPreview)
      const same = previews[0].details === previews[1].details && previews[0].details
      body =
        '<div class="wStory"><small>' +
        t('EN VIVO · MES ', 'LIVE · MONTH ') +
        s.month +
        '</small><h3>' +
        story +
        '</h3>' +
        t('Caja ', 'Cash ') +
        money(s.cash) +
        '　' +
        t('Apoyo ', 'Approval ') +
        format(s.metrics.approval) +
        '%</div>' +
        action(
          'forecastGov',
          reveal ? t('Ocultar proyección', 'Hide forecast') : t('Ver proyección', 'View forecast')
        ) +
        options
          .map(([name, cost, k, delta, side, impact], i) =>
            action(
              'vote' + i,
              name +
                '<br><small>' +
                signed(cost) +
                ' · ' +
                metrics()[k] +
                ' ' +
                (delta > 0 ? '+' : '') +
                value(k, delta) +
                (side
                  ? '<br>' + metrics()[side] + ' ' + (impact > 0 ? '+' : '') + value(side, impact)
                  : '') +
                '</small>' +
                (reveal ? previews[i].line + (same ? '' : previews[i].details) : '')
            )
          )
          .join('') +
        (same && reveal
          ? '<div class="sharedOutlook">' +
            t('Con ambas opciones', 'With either choice') +
            same +
            '</div>'
          : '')
    } else if (mode === 'victory') {
      title = t('¡Puerto Ordaz te reeligió!', 'Puerto Ordaz re-elected you!')
      const bestKey = governmentKey + '.best'
      let record
      try {
        record = Math.min(s.month - 1, Number(localStorage.getItem(bestKey)) || Infinity)
        localStorage.setItem(bestKey, String(record))
      } catch {}
      body =
        '<div class="wHeadline"><small>' +
        t('RESULTADOS AL CIERRE DEL MES ', 'RESULTS AT THE END OF MONTH ') +
        (s.month - 1) +
        '</small><h2>' +
        t('¡Guayana se arregló!', 'Guayana bounces back!') +
        '</h2>' +
        petitions
          .flatMap(([name, metric, , goal, sign, , , es, en], i) =>
            s.medals & (1 << i)
              ? [
                  '<p><b>' +
                    name +
                    '</b> · ' +
                    metrics()[metric] +
                    ' ' +
                    value(metric, opening[metric]) +
                    ' → ' +
                    value(metric, s.metrics[metric]) +
                    '<br>' +
                    (s.slips?.[i]
                      ? (s.slips[i] === 1
                          ? t(
                              '★ Activa · Se pierde si fallas el próximo mes',
                              '★ Active · Expires on another miss next month'
                            )
                          : t('☆ En pausa', '☆ Paused')) +
                        t(' · Meta ', ' · Goal ') +
                        (sign > 0 ? '≥' : '≤') +
                        value(metric, goal)
                      : t(es, en)) +
                    '</p>',
                ]
              : []
          )
          .join('') +
        '</div>' +
        '<h2>' +
        format(s.metrics.approval) +
        '% · ' +
        money(s.cash) +
        '</h2><p>' +
        t(
          'Tres meses de apoyo sin déficit. Barrios activos',
          'Three months of support with a balanced budget. Active districts'
        ) +
        ' · ' +
        activeDistricts(s) +
        '/6</p>' +
        petitions
          .map(([place], i) => (s.medals & ~s.suspended & (1 << i) ? '★ ' : '○ ') + place)
          .join(' · ') +
        '<p>' +
        (record
          ? t('Récord personal · ', 'Personal best · ') + record + t(' meses', ' months')
          : '') +
        '</p>' +
        action('closeGov', t('Seguir gobernando', 'Keep governing')) +
        action('resetGov', t('Intentar otro mandato', 'Try another term'))
    } else if (mode === 'more') {
      title = t('Alcaldía', 'City hall')
      body =
        action(
          'autoGov',
          pace
            ? t('Pausar meses automáticos', 'Pause automatic months')
            : t('Meses automáticos · 15 s', 'Automatic months · 15 s')
        ) +
        action('fastGov', t('Meses rápidos · 5 s', 'Fast months · 5 s')) +
        action('langGov', lang === 'es' ? 'English' : 'Español') +
        action('buildMode', t('Modo aparte · Construir', 'Separate mode · Build')) +
        action('resetGov', t('Reiniciar gobierno', 'Restart term'))
    } else if (mode === 'reset') {
      title = t('¿Reiniciar el gobierno?', 'Restart city hall?')
      body =
        '<p>' +
        t('Se borrará esta partida de gobierno.', 'This city hall save will be cleared.') +
        '</p>' +
        action('confirmGov', t('Reiniciar', 'Restart'))
    } else {
      title = t('Cómo cambia la ciudad', 'How the city changes')
      const parts = [
        t('Salud', 'Health'),
        t('Educación', 'Education'),
        t('Seguridad', 'Safety'),
        t('Movilidad', 'Mobility'),
        t('Agua', 'Water'),
        t('Gasolina', 'Fuel'),
        t('Economía', 'Economy'),
        t('Electricidad', 'Power'),
        t('Impuestos', 'Taxes'),
        t('Crimen', 'Crime'),
        t('Deuda', 'Debt'),
      ]
      body =
        '<p>' +
        t(
          'Mantén cinco estrellas vecinales activas. Cada barrio aporta $1M mensual, hasta $6M. Dos cierres sin mantener la meta suspenden la estrella y el aporte hasta recuperarla. Si se vence una petición, pierdes dos puntos de apoyo y la petición volverá. Para ganar, mantén 70% de apoyo, ingresos iguales o superiores a gastos y caja sin deuda tres meses seguidos.',
          'Keep five district stars active. Each district adds $1M a month, up to $6M. Two missed closes suspend its star and grant until service recovers. Missed requests cost two approval points and return later. Keep approval at 70% or higher with no monthly loss and no debt for three consecutive months.'
        ) +
        '</p>' +
        '<p>' +
        t(
          'Ajusta el gasto. Toca +1 mes para aplicar la proyección. En ••• puedes activar meses automáticos.',
          'Adjust spending and tap +1 mo to apply the forecast. Use ••• to enable automatic months.'
        ) +
        '</p><b>' +
        t('Apoyo a largo plazo', 'Long-term approval') +
        ' · ' +
        format(f.target) +
        '%</b><div class="wParts">' +
        parts
          .map(
            (name, i) =>
              '<span>' +
              name +
              ' <b>' +
              (f.parts[i] > 0 ? '+' : '') +
              format(f.parts[i]) +
              '</b></span>'
          )
          .join('') +
        '</div><p>' +
        t(
          'El apoyo recorre el 45% de la diferencia cada mes. Mejor salud, calles y seguridad atraen visitantes. Abrir fronteras aumenta la demanda de vivienda y la presión sobre el transporte.',
          'Approval moves 45% toward the target each month. Better health, roads and safety attract visitors. Open borders raise demand for housing and transit.'
        ) +
        '</p><p>' +
        t(
          'Subvencionar gasolina ayuda al bolsillo, pero suma tráfico. La deuda deteriora los servicios. El gasto en subsidios es de ',
          'Fuel subsidies improve affordability but increase traffic. Debt weakens services. Total subsidies cost '
        ) +
        money(f.subsidies) +
        t(' al mes.', ' per month.') +
        '</p><small>' +
        t(
          'Simulación ficticia. Las cifras no son datos reales de Puerto Ordaz.',
          'Fictional model. These figures are not real Puerto Ordaz statistics.'
        ) +
        '</small><p id="wAdvice"></p>' +
        (document.documentElement.dataset.scenarios === 'local'
          ? action('tutorGov', t('Consultar a Ollama', 'Ask Ollama'))
          : '<a href="https://github.com/InojosaCS/Wayana/blob/main/docs/alcaldia.md" target="_blank" rel="noopener">' +
            t('Ver las fórmulas ↗', 'See formulas ↗') +
            '</a>')
    }
    panel.dataset.view = mode
    panel.innerHTML =
      '<div role="dialog" aria-modal="true" aria-labelledby="sheetHeading"><div class="wLegend">' +
      (mode === 'news'
        ? action('newsMap', icon('chevron', 17) + t('Mapa', 'Map'))
        : action('closeGov', icon('chevron', 17) + t('Volver', 'Back'))) +
      '<b id="sheetHeading">' +
      title +
      '</b></div>' +
      body +
      '</div>'
  }
  async function tutor() {
    const node = $('wAdvice'),
      id = ++request
    node.textContent = t('Consultando…', 'Asking…')
    const f = policyForecast(s)
    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          month: s.month,
          net: f.net,
          settings: s.settings,
          scores: s.metrics,
          next: f.next,
        }),
        signal: AbortSignal.timeout(60000),
      })
      if (!response.ok) throw Error()
      const data = await response.json()
      if (id === request) node.textContent = data.text
    } catch {
      node.textContent = t(
        'Abre Ollama y descarga qwen2.5:1.5b.',
        'Open Ollama and download qwen2.5:1.5b.'
      )
    }
  }
  function debate() {
    const critical = urgentDistrict()
    const [name, metric, , target, sign] = petitions[critical >= 0 ? critical : civicRequest(s)]
    const service =
      activeDistricts(s) === 6
        ? ['roads', 1, 15]
        : [metric, sign, Math.max(1, Math.ceil((target - s.metrics[metric]) * sign) + 4)]
    const [k, direction, size] = service
    return [
      t('Último debate · Plaza del Hierro', 'Final debate · Plaza del Hierro'),
      activeDistricts(s) === 6
        ? t(
            'Los seis barrios te apoyan. ¿Contratas una cuadrilla para arreglar las vías o cierras calles para una jornada vecinal?',
            'All six districts back you. Hire a crew for street repairs or close roads for volunteers?'
          )
        : name +
          t(
            ' pide una solución antes de votar. ¿Pagas una cuadrilla o apoyas la jornada vecinal con desvíos de tráfico?',
            ' wants action before voting. Hire a crew or redirect traffic for a volunteer drive?'
          ),
      [t('Contratar una cuadrilla', 'Hire a crew'), -12, k, direction * size, 'approval', 2],
      [
        t('Organizar una jornada vecinal', 'Organize volunteers'),
        -2,
        k,
        direction * Math.ceil(size / 2),
        'commute' === k ? 'roads' : 'commute',
        k === 'commute' ? -6 : 3,
      ],
    ]
  }
  function bulletins() {
    return [
      [
        t('¡Llenazo en el Cachamay!', 'Packed stadium at Cachamay!'),
        t(
          'Juega la Vinotinto. Unare pide buses para volver del estadio. Alta Vista pide vigilancia a la salida. Solo hay personal para un turno.',
          'La Vinotinto is playing. Unare needs buses home. Alta Vista needs patrols near the exit. You can staff one shift.'
        ),
        [t('Buses a Unare', 'Buses to Unare'), -5, 'commute', -9, 'robbery', 6],
        [t('Patrullas en Alta Vista', 'Patrol Alta Vista'), -3, 'robbery', -18, 'commute', 4],
      ],
      [
        t('Lluvias en Alta Vista', 'Storm in Alta Vista'),
        t(
          'Se inundó el paso al hospital Uyapar. ¿Reparamos el paso o reservamos un canal para emergencias?',
          'The road to Uyapar hospital flooded. Repair the crossing or reserve an emergency lane?'
        ),
        [t('Reparar los drenajes', 'Repair drainage'), -9, 'roads', 15, 'commute', 3],
        [t('Dar prioridad a emergencias', 'Prioritize emergencies'), -2, 'response', -6, 'roads', -6],
      ],
      [
        t('Festival en La Llovizna', 'La Llovizna festival'),
        t(
          'La tarima está lista. ¿Entrada libre o preventa para turistas?',
          'The stage is set. Free admission or tourist passes?'
        ),
        [t('Abrir las puertas', 'Open the gates'), -7, 'approval', 4],
        [t('Vender pases', 'Sell passes'), 4, 'tourists', 1200],
      ],
      [
        t('Un apagón en Orinokia', 'Blackout at Orinokia'),
        t(
          'Los comercios cierran en plena quincena. ¿Alquilamos plantas de emergencia?',
          'Shops are closing on payday. Rent emergency generators?'
        ),
        [t('Alquilar plantas', 'Rent generators'), -5, 'blackouts', -5],
        [t('Esperar la reparación', 'Wait for repairs'), 0, 'economy', -6],
      ],
    ]
  }
  function closeMonth(confirmed = false) {
    if (!confirmed && !s.won && s.slips?.includes(1)) {
      const next = { ...s }
      policyMonth(next)
      atRisk = petitions.flatMap((_, i) => (next.slips[i] === 2 ? [i] : []))
      if (atRisk.length) {
        seconds = 0
        draw()
        chime([440, 330])
        return show('warning')
      }
    }
    const before = s.won
    policyMonth(s)
    seconds = 0
    previous = null
    drag = ''
    draw()
    saveCity()
    if (s.lastMedal != null) {
      visit(s.lastMedal)
      $('wRequest').animate([{ background: '#ffce35' }, { background: '#afffd6' }], {
        duration: 1150,
      })
    }
    if (!before && s.won) {
      chime([523, 659, 784])
      show('victory')
    } else if (!s.won && ((s.streak === 2 && !s.debated) || s.month % 4 === 3)) {
      reveal = false
      s.bulletin = s.streak === 2 && !s.debated ? -1 : Math.floor(s.month / 4) % bulletins().length
      saveCity()
      chime([392, 523])
      show('news')
    } else if (s.lastMedal != null) chime([494, 659])
  }
  function act(id) {
    if (drawer === 'warning' && (id === 'acceptGov' || id === 'extendGov')) {
      if (id === 'extendGov' && !s.extension && s.cash >= 4) {
        s.extension = true
        s.cash = Math.round((s.cash - 4) * 10) / 10
        for (const i of atRisk) s.slips[i] = 0
      }
      show('')
      closeMonth(true)
      return true
    }
    if (drawer === 'news') {
      if (id === 'forecastGov') {
        reveal = !reveal
        show('news')
        return true
      }
      if (!/^vote[01]$/.test(id)) return true
      const event = s.bulletin === -1 ? debate() : bulletins()[s.bulletin]
      if (s.bulletin === -1) s.debated = true
      choose(s, event[2 + Number(id.slice(-1))])
      delete s.bulletin
      saveCity()
      show('')
      draw()
      chime([440, 660])
      return true
    }
    if (id === 'yearGov') {
      show('year')
      host.querySelector('[data-city=closeGov]').focus({ preventScroll: true })
      return true
    }
    if (id === 'offerGov') {
      if (!currentOffer) return true
      const { key, amount } = currentOffer
      const input = $('p-' + key)
      previous = { ...s.settings }
      drag = ''
      input.value = amount
      s.settings[key] = amount
      input.focus({ preventScroll: true })
      draw()
      saveCity()
      chime([523, 659])
      return true
    }
    if (id === 'districtGov') {
      show('districts')
      return true
    }
    if (id.startsWith('neighbour') && drawer === 'warning') {
      pace = 0
    }
    if (id.startsWith('neighbour')) {
      const j = +id.slice(9)
      if (!(s.medals & (1 << j)) && j !== civicRequest(s)) {
        s.priority = j
        saveCity()
        show('districts')
        host.querySelector('[data-city="neighbour' + j + '"]').focus()
        return true
      }
      show('')
    }
    if (id === 'requestGov' || id === 'protectGov' || id.startsWith('neighbour')) {
      const i = id.startsWith('neighbour')
        ? +id.slice(9)
        : id === 'protectGov'
          ? urgentDistrict()
          : civicRequest(s)
      if (i < 0) return true
      const key = petitions[i][2]
      tab =
        id === 'requestGov' && honors(s) === petitions.length
          ? 3
          : groups.findIndex((g) => g.includes(key))
      build()
      const el = $('p-' + key)
      if (el) {
        visit(i)
        el.focus({ preventScroll: true })
        el.closest('.wRow').scrollIntoView({ block: 'nearest' })
      }
    } else if (id.startsWith('section')) {
      tab = +id.slice(7)
      drag = ''
      build()
    } else if (id === 'pauseGov' || id === 'autoGov' || id === 'fastGov') {
      pace = id === 'fastGov' ? 3 : id === 'autoGov' && !pace ? 1 : 0
      seconds = 0
      drawer = ''
      build()
    } else if (id === 'monthGov') closeMonth()
    else if (id === 'undoGov' && previous) {
      const row = selectedPolicy
      s.settings = previous
      previous = null
      drag = ''
      saveCity()
      build()
      const control = $('p-' + row)
      if (control) {
        control.focus({ preventScroll: true })
        control.closest('.wRow').scrollIntoView({ block: 'nearest' })
      }
    } else if (id === 'whyGov') show('why')
    else if (id === 'moreGov') show('more')
    else if (id === 'closeGov') {
      const year = drawer === 'year'
      show('')
      if (year) $('wYear').focus({ preventScroll: true })
    } else if (id === 'resetGov') show('reset')
    else if (id === 'tutorGov') tutor()
    else if (id === 'confirmGov') {
      visiting = null
      centerX = -182
      centerZ = -177
      refreshMap()
      s = policyStart()
      tab = 0
      pace = 0
      seconds = 0
      previous = null
      drag = ''
      drawer = ''
      saveCity()
      build()
    } else if (id === 'langGov') {
      changeLanguage()
      drawer = ''
      build()
    } else return false
    return true
  }
  function tick(dt) {
    if (language !== lang) {
      build()
      if (drawer) show(drawer)
    }
    if (visiting != null) marker()
    if (drawer || !pace) return
    motion += dt
    seconds += dt * pace
    if (motion >= 0.1) {
      globalThis.cityFlowTime = (globalThis.cityFlowTime || 0) + motion
      motion = 0
      refreshMap()
    }
    if (seconds >= 15) closeMonth()
    $('wClock').value = seconds
  }
  build()
  if (s.bulletin != null) show('news')
  return { act, tick, state: () => s, won: () => false }
}

;
// Open land beside mapped streets. Distances and service radii are in metres.
const mayorAreas = [
  [
    'Alta Vista',
    [
      [-450, -356],
      [-26, -236],
      [-434, -4],
      [-194, -36],
      [-250, -252],
      [-418, -180],
      [-298, -396],
      [-130, -300],
      [-338, -220],
      [-114, -212],
      [-50, -316],
      [-314, -316],
    ],
  ],
  [
    'Unare',
    [
      [-3192, 1956],
      [-2776, 1796],
      [-2824, 2124],
      [-3040, 1732],
      [-2968, 1940],
      [-3152, 1812],
      [-2912, 1788],
      [-3072, 2004],
      [-2864, 1900],
    ],
  ],
  [
    'Los Olivos',
    [
      [1562, 1402],
      [1874, 1218],
      [1794, 1450],
      [1858, 1330],
      [1666, 1386],
    ],
  ],
  [
    'Uyapar',
    [
      [-783, 1200],
      [-431, 1016],
      [-615, 880],
      [-663, 1056],
      [-599, 976],
      [-703, 1144],
      [-719, 1272],
    ],
  ],
]
const lots = mayorAreas.flatMap(([, points], district) =>
  points.map(([x, z]) => ({ x, z, district }))
)
const zoningPrices = [3, 3, 5, 4, 3, 2]
function zoning(zones) {
  const grid = mayorAreas.map(() => 2)
  const demand = mayorAreas.map(() => 0)
  const available = zones.map((z, i) => {
    const d = lots[i].district
    if (z === 3) grid[d] += 6
    if (z >= 0 && z < 3) demand[d]++
    return true
  })
  const remaining = grid.slice()
  let homes = 0,
    jobs = 60,
    shops = 0,
    served = 0
  const reaches = (i, type, range) =>
    zones.some(
      (z, j) => type === z && Math.hypot(lots[i].x - lots[j].x, lots[i].z - lots[j].z) <= range
    )
  const details = zones.map((z, i) => {
    const d = lots[i].district
    const linked = reaches(i, 4, 220),
      green = reaches(i, 5, 160),
      smog = reaches(i, 2, 110)
    if (z >= 0 && z < 3) available[i] = remaining[d]-- > 0
    const beds =
      z === 0 && available[i] ? 100 + (linked ? 60 : 0) + (green ? 40 : 0) - (smog ? 30 : 0) : 0
    const work = available[i] && (z === 1 || z === 2) ? (z === 1 ? 90 : 180) + (linked ? 40 : 0) : 0
    homes += beds
    jobs += work
    if (z === 1 && work) shops++
    if (beds && linked) served++
    return { linked, green, smog, beds, work, power: available[i] }
  })
  return { grid, demand, details, homes, jobs, served, shops, limit: Math.min(homes, jobs * 2) }
}
const mayor = (() => {
  const t = (es, en) => (lang === 'es' ? es : en)
  const names = () => [
    t('Vivienda', 'Homes'),
    t('Comercio', 'Shops'),
    t('Industria', 'Industry'),
    t('Energía', 'Power'),
    t('Bus', 'Bus'),
    t('Parque', 'Park'),
  ]
  const colors = ['#52cf8b', '#58b7ff', '#ffbc57', '#f8e35d', '#ab98ff', '#97da58']
  const symbols = [
    'M3 11L12 3L21 11V21H15V14H9V21H3Z',
    'M3 10L5 4H19L21 10Q19 15 16 11Q12 15 8 11Q5 15 3 10 M5 14V21H19V14 M10 21V16H14V21',
    'M2 21V10L9 6V11L16 7V12H21V21Z M17 10V3H20V10 M6 16H8M12 16H14',
    'M14 2L4 14H11L10 22L20 9H13Z',
    'M5 18V5Q5 3 12 3T19 5V18ZM5 12H19M8 15H9M15 15H16M7 18V21M17 18V21',
    'M12 2L5 11H8L3 17H21L16 11H19ZM12 17V22',
  ]
  const svg = (i) =>
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    symbols[i] +
    '"/></svg>'
  const key = 'wayana.mayor.1'
  function fresh() {
    return {
      zones: lots.map(() => -1),
      cash: 20,
      pop: 0,
      month: 1,
      area: 0,
      won: false,
      trip: false,
      tax: 1,
    }
  }
  let council,
    governing = true
  let state = fresh()
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (
      data?.zones?.length === lots.length &&
      data.zones.every((z) => Number.isInteger(z) && z >= -1 && z <= 5) &&
      [data.cash, data.pop, data.month, data.area].every((v) => Number.isFinite(v) && v >= 0) &&
      mayorAreas[data.area]
    )
      state = data
  } catch {}
  if (![0, 1, 2].includes(state.tax)) state.tax = 1
  let stats = zoning(state.zones),
    root,
    selected = 0,
    choice = -1,
    pace = 1,
    monthTime = 0,
    old,
    freeCamera = false,
    lastLang,
    lastSave = 0
  let models = [],
    history = [],
    lastLevel = -1,
    toastUntil = 0
  function storeCity() {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {}
  }
  function income() {
    return (
      1 +
      Math.floor(
        (state.pop / 180 +
          stats.shops +
          state.zones.filter((z, i) => z === 2 && stats.details[i].power).length) *
          [0.65, 1, 1.5][state.tax]
      )
    )
  }
  function attach() {
    if (!scene3d?.aerial) return
    const zoneList = [...state.zones, state.won || council?.won() ? -2 : -1]
    zoneList.forEach((type, i) => {
      const level = type >= 0 && stats.details[i].linked && stats.details[i].power ? 1 : 0
      const model = models[i]
      if (model && model.type === type && model.level === level) return
      if (model) {
        model.street.removeFromParent()
        model.air.removeFromParent()
        for (const m of model.street.children) {
          m.geometry.dispose()
          m.material.dispose()
          m.dispose()
        }
        models[i] = null
      }
      if (type === -1) return
      const { x, z } = lots[i] || { x: -55, z: 42 }
      const street = districtModel(THREE, type, level)
      street.position.set(x, 0, z)
      const air = street.clone()
      scene3d.scene.add(street)
      scene3d.aerial.scene.add(air)
      models[i] = { street, air, type, level }
    })
  }
  // The unpowered variants use the low-rise models in districtModel.
  const roofHeights = [13, 7, 12]
  const outageIcon =
    '<svg aria-hidden="true" viewBox="0 0 28 24"><path fill="#ffdb56" d="M10 1 1 14h7l-1 9L19 9h-8l3-8Z"/><path stroke="white" stroke-linecap="round" stroke-width="3.6" d="M24 5v9m0 5v.1"/></svg>'
  function fit() {
    if (!root) return
    if (governing) {
      centerX = -182
      centerZ = -177
      azimuth = -0.13
      inclination = 40
      zoomLevel = Math.max(0.7, innerWidth / 950)
      return refreshMap()
    }
    const points = lots.filter((l) => l.district === state.area)
    const xs = points.map((l) => l.x),
      zs = points.map((l) => l.z)
    const x = (Math.min(...xs) + Math.max(...xs)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2
    inclination = 32
    azimuth = -0.13
    freeCamera = false
    const side = innerHeight <= 550 && innerWidth >= 550
    const left = side ? Math.min(326, innerWidth * 0.56) : 0
    const outage = stats.demand[state.area] > stats.grid[state.area]
    const top = (side ? 30 : $('mTop').getBoundingClientRect().bottom + 33) + (outage ? 18 : 0)
    const bottom = side ? innerHeight - 35 : $('mBottom').getBoundingClientRect().top - 35
    const middle = (top + bottom) / 2
    let lo = 0.03,
      hi = 3
    for (let k = 0; k < 14; k++) {
      zoomLevel = (lo + hi) / 2
      centerX = x
      centerZ = z
      const [u, v] = flightPick((innerWidth + left) / 2, middle)
      centerX += x - u
      centerZ += z - v
      const ok = points.every((l) => {
        const [a, b] = projectMap(l.x, l.z)
        return a > left + 30 && a < innerWidth - 33 && b > top && b < bottom
      })
      if (ok) lo = zoomLevel
      else hi = zoomLevel
    }
    zoomLevel = lo
    pins()
    refreshMap()
  }
  function pins() {
    if (governing) return
    $('mLots').innerHTML = lots
      .map(({ x, z, district }, i) => {
        if (district !== state.area) return ''
        const type = state.zones[i],
          info = stats.details[i]
        const [a, b] = info.power ? projectMap(x, z) : flightProject(x, z, roofHeights[type])
        const boost =
          type < 0 &&
          (selected === 4 || selected === 5) &&
          lots.some(
            (l, j) =>
              state.zones[j] === 0 &&
              stats.details[j].power &&
              !(selected === 4 ? stats.details[j].linked : stats.details[j].green) &&
              Math.hypot(x - l.x, z - l.z) <= (selected === 4 ? 220 : 160)
          )
        const preview =
          choice >= 0 &&
          Math.hypot(x - lots[choice].x, z - lots[choice].z) <= (selected === 4 ? 220 : 160) &&
          (selected === 4 || selected === 5) &&
          type === 0
        return (
          '<button data-lot="' +
          i +
          '" aria-label="' +
          (type < 0 ? t('Terreno libre', 'Open lot') : names()[type]) +
          ' ' +
          (i + 1) +
          (info.power ? '' : t(' sin luz', ' without power')) +
          '" class="lot ' +
          (type < 0 ? 'free' : 'built') +
          (info.power ? '' : ' outage') +
          (i === choice ? ' selected' : '') +
          (preview ? ' served' : '') +
          (boost ? ' boost' : '') +
          '" style="left:' +
          a +
          'px;top:' +
          b +
          'px;--lot:' +
          (colors[type] || colors[selected]) +
          '">' +
          (type < 0 ? (boost ? '★' : '+') : !info.power ? outageIcon : svg(type)) +
          '</button>'
        )
      })
      .join('')
    const ctx = $('mLines').getContext('2d')
    ctx.canvas.width = innerWidth
    ctx.canvas.height = innerHeight
    if (choice >= 0 && state.zones[choice] === -1 && [2, 4, 5].includes(selected)) {
      const r = selected === 4 ? 220 : selected === 2 ? 110 : 160
      const { x, z } = lots[choice]
      ctx.beginPath()
      for (let i = 0; i <= 96; i++) {
        const a = (i * Math.PI) / 48
        ctx.lineTo(...projectMap(x + Math.cos(a) * r, z + Math.sin(a) * r))
      }
      ctx.fillStyle = colors[selected] + '38'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.setLineDash([6, 5])
      ctx.strokeStyle = colors[selected]
      ctx.stroke()
    }
  }
  const action = (id, label, cls = '') =>
    '<button data-city="' + id + '" class="' + cls + '">' + label + '</button>'
  function advice() {
    const a = state.area
    if (state.zones.every((v, i) => v !== -1 || lots[i].district !== a)) {
      if (stats.demand[a] > stats.grid[a])
        return [3, t('Retira un edificio y coloca energía.', 'Remove a building and add power.')]
      return [0, t('Sector lleno. Elige otro arriba.', 'District full. Choose another above.')]
    }
    if (stats.demand[a] > stats.grid[a])
      return [3, t('Toca + para dar luz.', 'Tap + to restore power.')]
    if (!state.zones.includes(0))
      return [0, t('Construye viviendas. Toca un + en el mapa.', 'Build homes. Tap a + on the map.')]
    if (stats.demand[a] === stats.grid[a])
      return [3, t('Instala energía para sumar 6 conexiones.', 'Add solar for 6 more connections.')]
    if (!stats.shops)
      return [
        1,
        t('Abre un comercio para crear empleos. Toca un +.', 'Open a shop to create jobs. Tap a +.'),
      ]
    if (stats.jobs * 2 < stats.homes)
      return [
        stats.shops ? 2 : 1,
        t('Para llenar las viviendas faltan ', 'To fill homes add ') +
          (Math.ceil(stats.homes / 2) - stats.jobs) +
          t(' empleos.', ' jobs.'),
      ]
    if (!stats.served && state.zones.includes(1))
      return [4, t('Pon una parada cerca de las viviendas.', 'Place a bus stop near homes.')]
    if (!state.zones.includes(5) && stats.served)
      return [
        5,
        t('Un parque cerca de las casas atrae familias.', 'Parks near homes attract more families.'),
      ]
    if (stats.limit >= 1000 && !state.won)
      return [
        0,
        t(
          '¡Hay espacio para mil! Acelera con 3× o sigue construyendo.',
          'Room for 1,000! Use 3× or keep building.'
        ),
      ]
    return [0, t('Agrega viviendas cerca del bus o el parque.', 'Add homes near a bus or park.')]
  }
  function preview(i) {
    const z = state.zones.slice(),
      prior = z[i]
    z[i] = prior < 0 ? selected : -1
    return {
      result: zoning(z),
      blocked: prior < 0 && selected < 3 && stats.demand[state.area] >= stats.grid[state.area],
      price: prior < 0 ? zoningPrices[selected] : -zoningPrices[prior],
      prior,
    }
  }
  function describe() {
    const [kind, hint] = advice()
    if (choice < 0) {
      const descriptions = [
        t('Viviendas para 100 vecinos.', 'Homes for 100 residents.'),
        t('90 empleos y más ingresos.', '90 jobs and extra income.'),
        t('180 empleos. Aléjala de las casas.', '180 jobs. Keep away from homes.'),
        t('Energía para 6 edificios.', 'Power for 6 buildings.'),
        t('Conecta casas y empleos a 220 m.', 'Links homes and jobs within 220 m.'),
        t('40 vecinos más por vivienda a 160 m.', '40 more residents per home within 160 m.'),
      ]
      return (
        '<b>' +
        ([4, 5].includes(selected) ? t('★ beneficia viviendas · ', '★ helps homes · ') : '') +
        (selected === kind ? hint : descriptions[selected]) +
        '</b>' +
        (selected !== kind ? action('type' + kind, '→ ' + names()[kind]) : '')
      )
    }
    const { result, price, prior, blocked } = preview(choice)
    const cancel = action('cancel', '×')
    if (blocked)
      return (
        '<b>' +
        t('Red llena', 'Grid full') +
        '</b>' +
        cancel +
        action('type3', t('Energía', 'Power'), 'confirm')
      )
    if (!stats.details[choice].power) {
      const room = lots.some((l, i) => l.district === state.area && state.zones[i] < 0)
      return (
        '<span class="outageLabel"><b>' +
        t('Sin luz', 'No power') +
        '</b><small>' +
        names()[prior] +
        '</small></span>' +
        cancel +
        action('build', t('Retirar', 'Remove') + ' +$' + -price, 'refund') +
        (room
          ? action('type3', svg(3) + t('Energía', 'Power') + ' $' + zoningPrices[3], 'confirm')
          : '')
      )
    }
    const building = prior < 0
    const buildingType = building ? selected : prior
    const change = (n, label) => (n ? (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + label : '')
    const capacity = result.limit - stats.limit
    const jobs = result.jobs - stats.jobs
    const power =
      result.grid[state.area] -
      stats.grid[state.area] -
      (result.demand[state.area] - stats.demand[state.area])
    const impact = [
      change(capacity, t('de capacidad', 'capacity')),
      change(jobs, t('empleos', 'jobs')),
      change(power, t('de luz', 'power')),
    ].filter(Boolean)
    if (!capacity && result.homes > stats.homes && result.limit === result.jobs * 2)
      impact.unshift(t('Faltan empleos', 'More jobs needed'))
    if (!impact.length) impact.push(t('Sin efecto inmediato', 'No immediate effect'))
    const money = state.cash - price
    return (
      '<span><b>' +
      impact.join(' · ') +
      '</b><small>' +
      names()[buildingType] +
      ' · $' +
      state.cash +
      ' → $' +
      money +
      '</small></span>' +
      cancel +
      (money >= 0
        ? action('build', building ? t('Construir', 'Build') : t('Retirar', 'Remove'), 'confirm')
        : '<b>' + t('Falta dinero', 'Need funds') + '</b>')
    )
  }
  function ui() {
    lastLang = lang
    $('mTabs').innerHTML = mayorAreas
      .map(([name], i) => action('area' + i, name, state.area === i ? 'on' : ''))
      .join('')
    $('mTools').innerHTML = names()
      .map(
        (name, i) =>
          '<button data-city="type' +
          i +
          '" style="--lot:' +
          colors[i] +
          '" aria-pressed="' +
          (selected === i) +
          '">' +
          svg(i) +
          '<b>' +
          name +
          '</b><small>$' +
          zoningPrices[i] +
          '</small></button>'
      )
      .join('')
    if (stats.demand[state.area] > stats.grid[state.area]) $('mNews').hidden = true
    $('mHint').innerHTML = describe()
    $('mOther').innerHTML =
      action('undo', t('↶ Deshacer', '↶ Undo')) +
      action('speed', pace === 0 ? '▶' : pace + '×') +
      action(
        'trip',
        state.trip ? t('✓ Materiales', '✓ Supplies') : t('Manejar · +$5', 'Drive · +$5')
      ) +
      action('budget', t('Impuestos', 'Taxes')) +
      action('extra', t('Más', 'More'))
    $('mOther').firstChild.disabled = !history.length
    $('mOther').children[2].disabled = state.trip
    $('mTabs').insertAdjacentHTML('afterbegin', action('govern', t('Gobierno', 'Govern')))
    $('mGoal').textContent = state.won
      ? t('Ciudad libre', 'Free play')
      : t('Meta · 1.000 vecinos', 'Goal · 1,000 residents')
    $('fairExit').innerHTML = icon('chevron', 18) + t('Mapa', 'Map')
    $('fairExit').ariaLabel = t('Volver al mapa', 'Back to map')
    meters()
    if (freeCamera) {
      pins()
      refreshMap()
    } else fit()
  }
  function meters() {
    $('mCount').textContent = Math.floor(state.pop).toLocaleString(lang === 'es' ? 'es-VE' : 'en-US')
    $('mBar').value = state.pop
    $('mCash').textContent = '$' + state.cash
    $('mIncome').textContent = '+$' + income() + '/' + t('mes', 'mo')
    const used = stats.demand[state.area],
      supply = stats.grid[state.area]
    $('mInfo').classList.toggle('powerAlert', used >= supply)
    $('mInfo').textContent =
      t('Capacidad ', 'Capacity ') +
      stats.limit +
      (used > supply
        ? ' · ' + (used - supply) + t(' sin luz', ' without power')
        : used === supply
          ? ' · ' + t('Luz ', 'Power ') + used + '/' + supply
          : '')
    $('mMonth').textContent = t('Mes ', 'Month ') + state.month
  }
  function tell(s) {
    $('mNews').hidden = false
    $('mNews').textContent = s
    toastUntil = performance.now() + 2400
  }
  function update() {
    stats = zoning(state.zones)
    choice = -1
    attach()
    storeCity()
    ui()
  }
  function panel(title, body, actions) {
    $('mModal').hidden = false
    $('mModal').innerHTML =
      '<article>' +
      action('close', '← ' + t('Volver', 'Back'), 'buildBack') +
      '<h2>' +
      title +
      '</h2><p>' +
      body +
      '</p><footer>' +
      actions +
      '</footer></article>'
  }
  function act(id) {
    if (id === 'govMap' || id === 'newsMap') return leave()
    if (id === 'sheetBack') return back()
    if (id === 'driveNow') {
      leave()
      return nightShift.start()
    }
    if (id === 'buildMode' || id === 'govern') {
      council.act('closeGov')
      governing = id === 'govern'
      root.classList.toggle('gov', governing)
      freeCamera = false
      return ui()
    }
    if (governing && council.act(id)) return
    if (id === 'budget')
      return panel(
        t('Impuestos', 'Taxes'),
        t(
          'Elige la tasa municipal. Menos impuestos atraen vecinos más rápido. Con una tasa alta aumenta la recaudación.',
          'Lower taxes attract residents faster. Higher taxes raise more money.'
        ) +
          '<br><br>' +
          t('Ingreso mensual', 'Monthly revenue') +
          ' · $' +
          income(),
        [6, 10, 15]
          .map((n, i) =>
            action(
              'tax' + i,
              n +
                '% · ' +
                [t('Crecer', 'Grow'), t('Equilibrio', 'Balanced'), t('Recaudar', 'Earn')][i],
              state.tax === i ? 'confirm' : ''
            )
          )
          .join('') + action('close', t('Volver', 'Back'))
      )
    if (id.startsWith('tax')) {
      state.tax = +id.slice(3)
      act('close')
      storeCity()
      meters()
      return
    }
    if (id === 'zoomIn' || id === 'zoomOut') {
      zoom(id === 'zoomIn' ? 1.4 : 1 / 1.4, innerWidth / 2, innerHeight / 2)
      return
    }
    if (id === 'center') return fit()
    if (id === 'leave') return leave()
    if (id === 'close') {
      $('mModal').hidden = true
      return
    }
    if (id === 'extra')
      return panel(
        t('Alcaldía', 'City hall'),
        stats.jobs +
          t(' empleos × 2 · ', ' jobs × 2 · ') +
          stats.homes +
          t(' plazas · ', ' beds · ') +
          t('Luz ', 'Power ') +
          stats.demand[state.area] +
          '/' +
          stats.grid[state.area] +
          '<br>' +
          t('Crecimiento mensual máximo ', 'Max monthly growth ') +
          Math.ceil(15 * [4.8, 3.4, 2.3][state.tax]) +
          '<br><br>' +
          t(
            'Cada empleo sostiene a dos personas. Las casas crecen junto al bus y los parques. Toca un edificio para retirarlo y recuperar su costo.',
            'Each job supports two people. Homes grow near buses and parks. Tap a building to remove it for a full refund.'
          ),
        action('close', t('Seguir', 'Continue'), 'confirm') +
          action('lang', lang === 'es' ? 'English' : 'Español') +
          musicButton() +
          action('election', t('Elecciones', 'Election')) +
          (state.won ? action('festival', t('Ver feria', 'View fair')) : '') +
          action('reset', t('Nueva ciudad', 'New city'))
      )
    if (id === 'lang') {
      changeLanguage()
      ui()
      return act('extra')
    }
    if (id === 'reset')
      return panel(
        t('¿Empezar de cero?', 'Start over?'),
        t('Esto borra solo las obras de tu alcaldía.', 'This clears only your city builds.'),
        action('close', t('Cancelar', 'Cancel')) +
          action('restart', t('Reiniciar', 'Restart'), 'confirm')
      )
    if (id === 'restart') {
      freeCamera = false
      state = fresh()
      history = []
      monthTime = 0
      pace = 1
      act('close')
      return update()
    }
    if (id === 'election') {
      leave()
      return story()
    }
    if (id === 'festival' || id === 'seeFair') {
      leave()
      centerX = -55
      centerZ = 42
      zoomLevel = clamp(innerWidth / 102, 2, 6)
      inclination = 44
      azimuth = -0.25
      refreshMap()
      return
    }
    if (id === 'trip' && !state.trip) {
      leave()
      return nightShift.start((ok) => {
        if (ok) {
          state.trip = true
          state.cash += 5
          storeCity()
        }
        start()
        if (ok) tell(t('Materiales entregados · +$5', 'Supplies delivered · +$5'))
      })
    }
    if (id === 'speed') {
      pace = pace === 1 ? 3 : pace === 3 ? 0 : 1
    }
    if (id === 'undo' && history.length) {
      const { slot, prior, price } = history.at(-1)
      if (state.cash + price < 0) return tell(t('Espera al próximo cobro.', 'Wait for more income.'))
      history.pop()
      state.cash += price
      state.zones[slot] = prior
      freeCamera = false
      state.area = lots[slot].district
      return update()
    }
    if (id.startsWith('area')) {
      freeCamera = false
      state.area = +id.slice(4)
      choice = -1
      selected = advice()[0]
    }
    if (id.startsWith('type')) {
      selected = +id.slice(4)
      if (state.zones[choice] >= 0) choice = -1
    }
    if (id === 'cancel') choice = -1
    if (id === 'build' && choice >= 0) {
      const { prior, price, result, blocked } = preview(choice)
      if (state.cash < price || blocked) return
      const jobsDelta = result.jobs - stats.jobs
      const delta = result.limit - stats.limit
      state.zones[choice] = prior < 0 ? selected : -1
      state.cash -= price
      history.push({ slot: choice, prior, price })
      const kind = prior < 0 ? selected : prior
      const lostPower = prior === 3 && result.demand[state.area] > result.grid[state.area]
      if (lostPower) selected = 3
      update()
      if (lostPower) return
      tell(
        names()[kind] +
          ' · ' +
          (jobsDelta
            ? (jobsDelta > 0 ? '+' : '') + jobsDelta + t(' empleos', ' jobs')
            : delta
              ? (delta > 0 ? '+' : '') + delta + t(' de capacidad', ' capacity')
              : prior >= 0
                ? t('Reembolso +$', 'Refund +$') + -price
                : [
                    t('Viviendas listas', 'Homes ready'),
                    t('Locales abiertos', 'Stores open'),
                    t('Taller abierto', 'Workshop open'),
                    t('Red ampliada', 'Power expanded'),
                    t('Ruta abierta', 'Route opened'),
                    t('Parque abierto', 'Park opened'),
                  ][kind])
      )
      return
    }
    ui()
  }
  function zoom(factor, x, y) {
    const [a, b] = flightPick(x, y)
    zoomLevel = clamp(zoomLevel * factor, 0.32, 4)
    const [u, v] = flightPick(x, y)
    centerX += a - u
    centerZ += b - v
    freeCamera = true
    pins()
    refreshMap()
  }
  // Enter the selected panel directly, preserving the current mode after a supply run.
  let government, returnFocus
  function governmentState() {
    if (council) return council.state()
    return (government ??= loadGovernment())
  }
  function start(view) {
    if (root || globalThis.shortStory || popup.open || raceStartedAt !== null || !scene3d?.aerial)
      return
    returnFocus = document.activeElement
    if (view) governing = view !== 'build'
    globalThis.mayorOpenNow = true
    if (!full) showMap(true)
    old = { centerX, centerZ, azimuth, inclination, zoomLevel, issueView }
    normalMap()
    stop()
    closeSearch()
    document.body.classList.add('buildingCity')
    root = document.createElement('section')
    root.id = 'mayor'
    document.body.append(root)
    root.innerHTML =
      '<canvas id="mLines"></canvas><div id="mLots"></div><div id="mTop"><div id="mStatus"><button id="fairExit" data-city="leave"></button><div><small id="mGoal"></small><b id="mCount"></b><progress id="mBar" max="1000"></progress></div><div><small id="mMonth"></small><b id="mCash"></b> <span id="mIncome"></span></div></div><div id="mTabs"></div></div><div id="mZoom"><button data-city="zoomIn">+</button><button data-city="center">◎</button><button data-city="zoomOut">−</button></div><div id="mNews" hidden></div><section id="mBottom"><div id="mHint"></div><div id="mTools"></div><div id="mInfo"></div><div id="mOther"></div></section><div id="mModal" hidden></div>'
    freeCamera = false
    root.insertAdjacentHTML('beforeend', '<div id="council"></div>')
    root.classList.toggle('gov', governing)
    council = cityCouncil(
      $('council'),
      t,
      action,
      () => {
        attach()
        refreshMap()
      },
      governmentState(),
      view === 'stats' ? 3 : 0
    )
    if (view === 'districtGov') council.act(view)
    let dragStart
    root.onwheel = (e) => {
      if (!$('mModal').hidden || e.target.closest('#council')) return
      e.preventDefault()
      zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY)
    }
    root.onpointerdown = (e) => {
      if (e.target !== root) return
      dragStart = [e.clientX, e.clientY]
      root.setPointerCapture(e.pointerId)
    }
    root.onlostpointercapture = () => (dragStart = null)
    root.onpointermove = (e) => {
      if (!dragStart || !root.hasPointerCapture(e.pointerId)) return
      const [x, z] = flightPick(...dragStart)
      dragStart = [e.clientX, e.clientY]
      const [a, b] = flightPick(...dragStart)
      centerX += x - a
      centerZ += z - b
      freeCamera = true
      pins()
      refreshMap()
    }
    root.onclick = (e) => {
      const lot = e.target.closest('[data-lot]')
      if (lot) {
        choice = +lot.dataset.lot
        return ui()
      }
      const id = e.target.closest('[data-city]')?.dataset.city
      if (id) act(id)
    }
    choice = -1
    selected = advice()[0]
    attach()
    ui()
  }
  function back() {
    if (governing && !$('wSheet').hidden) {
      const close = $('wSheet').querySelector('[data-city=closeGov]')
      if (close) close.click()
      else leave()
      return
    }
    if (!$('mModal').hidden) return act('close')
    leave()
  }
  function leave() {
    if (!root) return
    root.remove()
    root = null
    globalThis.mayorOpenNow = false
    document.body.classList.remove('buildingCity')
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    ;({ centerX, centerZ, azimuth, inclination, zoomLevel, issueView } = old)
    if (issueView) showIssues()
    storeCity()
    save()
    render()
    refreshMap()
  }
  function frame(dt, ms) {
    if (!$('mModal').hidden || document.hidden) return
    if (governing) return council.tick(dt)
    if (lastLang !== lang) ui()
    if (ms > toastUntil) $('mNews').hidden = true
    if (!pace || !$('mModal').hidden || document.hidden) return
    const prev = Math.floor(state.pop)
    const target = stats.limit
    state.pop += clamp(target - state.pop, -dt * pace * 7, dt * pace * [4.8, 3.4, 2.3][state.tax])
    monthTime += dt * pace
    if (monthTime >= 15) {
      state.month++
      monthTime -= 15
      state.cash += income()
      if (choice >= 0) $('mHint').innerHTML = describe()
      meters()
    }
    if (prev !== Math.floor(state.pop)) {
      meters()
      const step = Math.floor(state.pop / 250)
      if (step > 0 && step < 4 && step > lastLevel)
        tell(
          [
            null,
            t('250 vecinos · La plaza vuelve a tener vida', '250 residents · The plaza comes alive'),
            t('500 vecinos · ¡Ya vamos por la mitad!', '500 residents · Halfway there!'),
            t('750 vecinos · La feria está cerca', '750 residents · Almost time for the fair'),
          ][step]
        )
      lastLevel = step
    }
    if (ms - lastSave > 2500) {
      lastSave = ms
      storeCity()
    }
    if (state.pop >= 1000 && !state.won) {
      state.won = true
      if (!g.done) {
        g.feria = true
        tally(g)
        save()
      }
      attach()
      storeCity()
      ui()
      panel(
        t('¡Mil vecinos!', '1,000 residents!'),
        t(
          '«¿Venezuela se arregló?» «Bueno, ¡la plaza está full!» Abriste la feria de Plaza del Hierro.',
          'You opened the Plaza del Hierro night market.'
        ) +
          ' ' +
          (g.done ? '' : t('Economía +10.', 'Economy +10.')),
        action('festival', t('Ver la feria', 'See the fair'), 'confirm') +
          action('close', t('Seguir construyendo', 'Keep building'))
      )
    }
  }
  addEventListener('pagehide', storeCity)
  return {
    start,
    governmentState,
    back,
    leave,
    fit,
    frame,
    attach,
    get active() {
      return !!root
    },
  }
})()

;
// Map navigation. Keep the city's monthly ledger separate from the election budget.
const cityHud = (() => {
  const toggleButton = $('cityToggle')
  const menu = $('cityMenu')
  const options = $('mapOptions')
  const tools = $('mapToolsPanel')
  const toolsOpen = () => options.getAttribute('aria-expanded') === 'true'
  function showTools(open) {
    if (open === toolsOpen()) return
    options.setAttribute('aria-expanded', String(open))
    options.innerHTML = icon(open ? 'close' : 'menu', 22)
    refreshMap()
  }
  options.onclick = () => showTools(!toolsOpen())
  tools.addEventListener('click', (e) => {
    if (e.target.closest('#servicesMap')) showTools(false)
  })
  const t = (es, en) => (lang === 'es' ? es : en)
  const items = [...menu.querySelectorAll('button')]

  function toggle(open) {
    if (menu.hidden === !open) return
    menu.hidden = !open
    toggleButton.setAttribute('aria-expanded', String(open))
    refreshMap()
  }
  toggleButton.onclick = () => toggle(menu.hidden)
  const closeOutside = (event) => {
    // Dismissing a menu with a map tap must not also place a waypoint.
    if (event.target === mapCanvas && (!menu.hidden || toolsOpen())) tap = null
    if (!$('cityActions').contains(event.target)) toggle(false)
    if (!options.contains(event.target) && !tools.contains(event.target)) showTools(false)
  }
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
  menu.onclick = (event) => {
    const view = event.target.closest('button')?.dataset.office
    if (!view) return
    toggle(false)
    toggleButton.focus({ preventScroll: true })
    if (view === 'election') story()
    else mayor.start(view)
  }
  $('mapStats').onclick = () => mayor.start('stats')
  $('nightShift').onclick = () =>
    nightShift.start(null, nightShift.status().paused ? 'continue' : 'menu')
  $('allMissions').onclick = () => nightShift.start()

  function handleKey(e) {
    if (e.code === 'Escape' && !menu.hidden) {
      toggle(false)
      toggleButton.focus()
      return true
    }
    if (e.code === 'Escape' && toolsOpen()) {
      showTools(false)
      options.focus()
      return true
    }
    if (e.code === 'Escape' && !$('mapDetail').hidden) {
      clearPoint()
      return true
    }
    if (e.code === 'Escape' && issueView) {
      centerMap()
      return true
    }
    if (['KeyM', 'KeyI', 'KeyF', 'KeyB', 'KeyP'].includes(e.code)) {
      toggle(false)
      showTools(false)
    }
    if (!$('cityActions').contains(e.target) || !['ArrowDown', 'ArrowUp'].includes(e.code))
      return false
    e.preventDefault()
    toggle(true)
    const next = e.code === 'ArrowDown' ? 1 : -1
    const index = items.indexOf(e.target)
    items[((index < 0 && next < 0 ? 0 : index) + next + items.length) % items.length].focus()
    return true
  }

  function render() {
    const state = mayor.governmentState()
    options.title = options.ariaLabel = t('Opciones del mapa', 'Map options')
    const format = (n) => n.toLocaleString(t('es-VE', 'en-US'), { maximumFractionDigits: 1 })
    const amount = Math.abs(state.cash)
    const cash =
      (state.cash < 0 ? '−' : '') +
      '$' +
      (amount >= 1000 ? format(amount / 1000) + t(' mil M', 'B') : format(amount) + 'M')
    const stars = activeDistricts(state)
    const stats = [
      ['Budget', t('Fondos', 'Funds'), cash],
      ['Approval', t('Apoyo', 'Approval'), format(state.metrics.approval) + '%'],
      ['star', t('Barrios', 'Districts'), stars + '/' + petitions.length],
    ]
    const report = t('Ver datos de la ciudad', 'View city stats')
    $('mapStats').title = report
    $('mapStats').ariaLabel =
      report + ' · ' + stats.map(([, name, value]) => name + ' ' + value).join(' · ')
    $('mapStats').innerHTML =
      stats
        .map(
          ([symbol, name, value]) =>
            '<span>' +
            icon(symbol, 25) +
            '<span><small>' +
            name +
            '</small><b>' +
            value +
            '</b></span></span>'
        )
        .join('') + icon('chevron', 16)
    $('mapStats').classList.toggle('inDebt', state.cash < 0)

    toggleButton.innerHTML = icon('hall', 28) + t('Alcaldía', 'City hall') + icon('down', 20)
    const item = (symbol, label, detail = '') =>
      icon(symbol, 23) +
      '<span>' +
      label +
      '</span>' +
      (detail ? '<small>' + detail + '</small>' : icon('chevron', 15))
    $('mayorOpen').innerHTML = item('Budget', t('Presupuesto', 'Budget'))
    const risk = state.slips?.some((count) => count === 1)
    $('districtOpen').innerHTML = item(
      'Population',
      t('Barrios', 'Districts'),
      risk ? t('En riesgo', 'At risk') : ''
    )
    $('buildOpen').innerHTML = item('homes', t('Construir', 'Build'))
    $('buildOpen').title = t('Ciudad independiente', 'Separate city')
    $('nextVote').innerHTML = item(
      'ballot',
      g.done ? t('Resultados', 'Results') : t('Elecciones', 'Election'),
      g.done ? shares(g)[0] + '%' : g.started ? money(g.money, true) + ' · ' + shares(g)[0] + '%' : ''
    )
    const { completed, total, paused } = nightShift.status()
    const label = paused
      ? t('Continuar misión', 'Resume mission')
      : completed === total
        ? t('Volver a jugar', 'Play again')
        : t('Elegir misión', 'Choose mission')
    const progress =
      completed && !paused
        ? '<small>' + completed + '/' + total + t(' completadas', ' complete') + '</small>'
        : ''
    $('nightShift').innerHTML =
      icon('race', 27) + '<span>' + progress + label + '</span>' + icon('chevron', 17)
    $('allMissions').hidden = !paused
    $('allMissions').title = $('allMissions').ariaLabel = t(
      'Ver todas las misiones',
      'View all missions'
    )
    $('allMissions').innerHTML = icon('list', 22)
  }
  return { render, handleKey }
})()

;
let lastAngle = 0,
  lastPrompt = '',
  drag,
  timeout,
  elapsed = 0,
  last = 0,
  lastMap = 0,
  lastHUD = 0,
  fps = 60
function notice(s) {
  clearTimeout(timeout)
  $('toast').textContent = tr(s)
  $('toast').className = 'show'
  timeout = setTimeout(() => ($('toast').className = ''), 3000)
}
function render() {
  trafficPost.active = protest(g)
  updateMapUI()
  cityHud.render()
  const votes = shares(g)[0]
  $('stat').innerHTML =
    `<button onclick="story()">${icon('Budget', 22)} ${money(g.money, true)}</button><button onclick="politics()">${icon('Approval', 21)} ${votes}%</button>`
  const active = g.started && !g.done
  $('stat').hidden = $('mission').hidden = !active
  $('mission').innerHTML = active
    ? `<button onclick="story()">${portrait(1)}<span><small>${safeCount(g)}/4 ${tr('stable')} · F</small>${tr('City budget')}</span></button>`
    : ''
  $('controls').innerHTML = '<button onclick="help()"><kbd>H</kbd> Controls</button>'
  translate($('controls'))
  updateHud()
}
function help() {
  const instructions = [
    'W / S to move or reverse. A / D to steer. Hold Shift to run. Drag to look around.',
    'E to enter or leave your car. Space brakes. R brings your car to a nearby road.',
    'Press M or tap Map and Street to switch views. Search for a place or tap the map to set a waypoint. V changes the street camera.',
    'Drag to pan. Right-drag to rotate or tilt. Q and E rotate the aerial view. G saves a photo. F3 shows rendering statistics.',
    'B or F opens the budget. P opens the campaign. I shows the four issues.',
    'J toggles music. L switches languages.',
    'Municipal patrols warn you after a second above 70 km/h. Stay at or below 50 km/h for two seconds to clear the warning.',
    'When driving, press V to switch between chase and hood views.',
  ]
  modal(
    help,
    tr('Free roam') + ' · ' + Math.round(fps) + ' FPS',
    'Street controls',
    `<button class="choice" onclick="toggleView();popup.close()"><kbd>V</kbd> Switch camera</button>
    <button class="choice" onclick="relocate(target().x,target().z);popup.close()"><kbd>R</kbd> Call car</button>
    <button class="choice" onclick="popup.close();showIssues()"><kbd>I</kbd> Issues</button>
    <button class="choice" data-act="story"><kbd>B</kbd> City budget</button>
    <button class="choice" onclick="politics()"><kbd>P</kbd> Campaign</button>
    <details><summary>${lang === 'es' ? 'Cómo moverte y manejar' : 'Walking and driving'}</summary>
    ${instructions.map((text) => `<p>${tr(text)}</p>`).join('')}</details>`
  )
}
function toggleView() {
  if (driving) hoodView = !hoodView
  else eyeLevel = !eyeLevel
  viewPitch = 0
  viewYaw = 0
  savePosition()
  resize()
}
function updateHud() {
  let p = target()
  at = nearest(p.x, p.z)
  let r = roadAt(p.x, p.z, cell(p.x, p.z)[0], 0, true)
  road = r.d < 65 ? r.name : sites[at][3]
  $('street').textContent = road
  let d = waypoint()
  dist = hyp(p.x - d[1], p.z - d[2])
  let close = hyp(player.x - car.x, player.z - car.z) < 6,
    txt = driving ? 'Exit car' : close ? 'Drive car' : 'Call car'
  let html = `${driving ? '<b>' + Math.round(Math.abs(speed) * 3.6) + ' km/h' + (typeof patrolPrompt === 'function' ? patrolPrompt() : '') + '</b>' : ''}<button onclick="${driving || close ? 'drive()' : 'relocate(player.x,player.z)'}"><kbd>${driving || close ? 'E' : 'R'}</kbd>${tr(txt)}</button>`
  if (!driving && g.started && !g.done && !g.visited && distanceToStop() <= 135)
    html += `<button class="meet" onclick="politics()"><kbd>P</kbd>${tr('Meet residents')}</button>`
  if (lastPrompt !== html) {
    $('context').innerHTML = html
    lastPrompt = html
  }
  let badge = $('waypoint')
  badge.textContent = (d[0] || tr('Car')) + ' · ' + metric(dist)
  badge.hidden = dist < 16
  $('radar').title =
    destination === -3
      ? tr('City map')
      : sites[at][3] + ' · ' + (d[0] || tr('Car')) + ' ' + metric(dist)
}
function resetStreet() {
  Object.assign(player, { x: -65, z: -24, a: 1.23 })
  Object.assign(car, { x: -61, z: -27.95, a: 1.23 })
  destination = 0
  customPoint = null
  driving = false
  stop()
  savePosition()
}
function savePosition() {
  if (globalThis.shortStory) return
  try {
    localStorage.setItem(
      'pzo.pos',
      JSON.stringify({
        car,
        player,
        driving,
        destination,
        customPoint,
        eyeLevel,
        bounded: true,
        perimeter: 2,
      })
    )
  } catch {}
}
function restorePosition(pos) {
  if (!pos) return
  const valid = (x, z) => Number.isFinite(x) && Number.isFinite(z) && inPlayArea(x, z)
  const validActor = (actor) => actor && valid(actor.x, actor.z) && Number.isFinite(actor.a)
  // Slot 10 used to point to Plaza Bolívar across the river. Discard
  // that waypoint without moving a player who is still in Puerto Ordaz.
  const id = pos.destination === 10 && pos.perimeter !== 2 ? -3 : pos.destination
  const point = id === -2 ? pos.customPoint : sites[id]
  // Old site 13 was Matanzas. A saved numeric ID can now point at a
  // different place, even if the corresponding new site is inside bounds.
  if (
    !validActor(pos.car) ||
    !validActor(pos.player) ||
    !Number.isInteger(id) ||
    (id === 13 && !pos.bounded) ||
    (![-3, -1].includes(id) && (!Array.isArray(point) || !valid(point[1], point[2])))
  ) {
    resetStreet()
    return
  }
  for (const actor of [player, car]) {
    const { x, z, a } = actor === car ? pos.car : pos.player
    if (obstructed(x, z, actor === car ? 1 : 0.27)) {
      const road = arrivalRoad(x, z)
      if (!road || !valid(road.x, road.z)) {
        resetStreet()
        return
      }
      Object.assign(actor, { x: road.x, z: road.z, a: road.a })
    } else Object.assign(actor, { x, z, a })
  }
  eyeLevel = pos.eyeLevel === true
  driving = pos.driving === true
  customPoint = id === -2 ? point : null
  destination = id
}
try {
  restorePosition(JSON.parse(localStorage.getItem('pzo.pos')))
} catch {}
setInterval(savePosition, 4000)
addEventListener('pagehide', savePosition)
{
  const c = $('world')
  c.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY]
    c.setPointerCapture(e.pointerId)
  }
  c.onpointermove = (e) => {
    if (!drag) return
    let dx = e.clientX - drag[0],
      dy = e.clientY - drag[1]
    drag = [e.clientX, e.clientY]
    if (!driving && eyeLevel) {
      player.a += dx * 0.0045
      viewPitch = clamp(viewPitch - dy * 0.0038, -0.86, 1.12)
    } else {
      viewYaw -= dx * 0.006
      viewPitch = clamp(viewPitch - dy * 0.003, -0.42, 0.46)
    }
  }
  c.onpointerup = c.onpointercancel = () => (drag = null)
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target === $('search')) return
  const k = e.code
  if (k === 'KeyL' && !e.repeat) return changeLanguage()
  if (popup.open) return
  if (mayor.active) {
    if (k === 'Escape') mayor.back()
    if (k === 'KeyM') mayor.leave()
    return
  }
  if (full && cityHud.handleKey(e)) return
  if (full && k === 'Space' && e.target instanceof HTMLButtonElement && !(driving && moving)) return
  if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (k === 'KeyG') {
    savePhoto()
    return
  }
  if (k === 'F3') {
    e.preventDefault()
    $('perf').hidden = !$('perf').hidden
    refreshMap()
    return
  }
  if (k === 'KeyI') return full && issueView ? showMap(false) : showIssues()
  if (k === 'KeyM' || (full && k === 'Escape')) return showMap(!full)
  if (full) {
    if (k === 'KeyF') return story()
    if (k === 'KeyB') return office()
    if (k === 'KeyP') return politics()
    if (k === 'Enter' && e.target === document.body && !$('mapDetail').hidden) {
      e.preventDefault()
      moveSim()
      return
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'].includes(k))
      keys[k] = true
    if (inFlight() && (k === 'KeyQ' || k === 'KeyE')) setHeading(k === 'KeyQ' ? -0.3 : 0.3)
    if (k === 'Equal' || k === 'NumpadAdd') mapZoom(1.5)
    if (k === 'Minus' || k === 'NumpadSubtract') mapZoom(1 / 1.5)
    if (k.startsWith('Arrow'))
      panMap(
        95 * ((k === 'ArrowRight') - (k === 'ArrowLeft')),
        95 * ((k === 'ArrowDown') - (k === 'ArrowUp'))
      )
    return
  }
  keys[k] = true
  const actions = {
    KeyE: drive,
    KeyH: help,
    KeyR: () => relocate(target().x, target().z),
    KeyF: story,
    KeyB: office,
    KeyP: politics,
    KeyV: toggleView,
    Escape: settings,
  }
  actions[k]?.()
})
addEventListener('keyup', (e) => (keys[e.code] = false))
addEventListener('blur', stop)
document.querySelectorAll('[data-move]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[b.dataset.move] = true
  }
  b.onpointercancel = b.onpointerup = () => (keys[b.dataset.move] = false)
})
function resize() {
  if (scene3d) scene3d.resize()
  if (mayor.active) return mayor.fit()
  if (full && issueView) fitIssues()
  else if (full) return limitMap()
  refreshMap()
}
addEventListener('resize', resize)
function driveStep(dt) {
  elapsed += dt
  tick(dt)
  if (driving) streetLife.step(elapsed)
}
function frame(ms) {
  requestAnimationFrame(frame)
  let raw = (ms - last) * 0.001,
    dt = Math.min(0.06, raw)
  if (dt < 0.012) return
  last = ms
  if (popup.open || document.hidden || raceStartedAt !== null) return
  if (globalThis.shortStory) return globalThis.shortStory.frame(Math.min(raw, 0.2), ms)
  if (mayor.active) return mayor.frame(Math.min(raw, 0.25), ms)
  if (full) return walkOnMap(dt)
  fps += 0.04 * (1 / Math.max(0.001, raw) - fps)
  let sub = Math.ceil(dt / 0.014)
  for (let i = 0; i < sub; i++) driveStep(dt / sub)
  if (typeof updatePatrol === 'function') updatePatrol(dt)
  let p = target()
  if (ms - lastHUD > 160) {
    updateHud()
    lastHUD = ms
  }
  if (
    ms - lastMap > 85 &&
    (moving || Math.abs(target().a - lastAngle) > 0.001 || ms - lastMap > 650)
  ) {
    lastAngle = target().a
    drawRadar($('mini'), p.x, p.z, driving ? 0.63 : 1.5)
    lastMap = ms
  }
  if (scene3d) {
    scene3d.draw(dt, ms)
    if (!$('perf').hidden && ms === lastHUD) drawStats(scene3d.metrics(), Math.round(fps) + ' FPS')
  }
}
if (typeof createWorld === 'function')
  try {
    scene3d = createWorld()
  } catch (e) {
    console.error(e)
  }
resize()
render()
if (!$('startup').hasAttribute('data-web')) $('startup').remove()
requestAnimationFrame(frame)
if (scene3d?.aerial) {
  if (!location.hash || location.hash === '#turno') {
    resetStreet()
    destination = -3
  }
  showMap(true)
  function openLandmark() {
    if (location.hash === '#loyola') flyTo(tours3D.findIndex((p) => p.short === 'Loyola'))
    const point = landmarkLinks.get(location.hash) ?? secondaryViews.get(location.hash)
    if (point) {
      if (!full) showMap(true)
      markPoint(point)
    }
  }
  mayor.attach()
  openLandmark()
  if (['#turno', '#cita', '#bachillerato', '#planta'].includes(location.hash))
    nightShift.start(
      null,
      { '#cita': 'date', '#bachillerato': 'school', '#planta': 'power' }[location.hash]
    )
  else if (location.hash === '#alcaldia') mayor.start('budget')
  addEventListener('hashchange', openLandmark)
} else {
  $('unavailable').hidden = false
  $('unavailable').textContent = tr('Enable WebGL and reload to explore the city.')
}

// Only the packaged loopback preview has an offline worker. Opening the HTML
// directly needs neither an HTTP server nor service-worker support.
if (
  location.origin === 'http://127.0.0.1:7325' &&
  $('terrain').getAttribute('src').startsWith('data:') &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker.register('/preview-worker.js').catch(() => {}) // Storage can be disabled independently of WebGL.
}
