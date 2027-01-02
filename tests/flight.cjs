// Headless contract tests for the renderer. Exercise real Three.js math without a WebGL context.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const THREE = require('../game/vendor/three.min.js')
const scripts = [
  'engine',
  'map',
  'infill',
  'district-data',
  'district',
  'outskirts',
  'rooflines',
  'neighbourhoods',
  'villa-roads',
  'villa-latina',
  'residential-roads',
  'streets',
  'turno-route',
  'rides',
  'streetscape-data',
  'streetside-data',
  'streetside',
  'streetscape',
  'grounds-data',
  'grounds',
  'loyola',
  'italo',
  'navidad',
  'villa-plaza',
  'plaza-art',
  'recreation',
  'parking',
  'facilities',
  'places',
  'guide',
  'arrivals',
  'corridors',
  'landmark-models',
  'city-views',
  'facades',
  'towers',
  'profiles',
  'frontages',
  'public-spaces',
  'buildings',
  'elevations',
  'alta-vista',
  'north-avenues',
  'east-avenues',
  'west-avenues',
  'more-avenues',
  'paseo-avenues',
  'architecture',
  'education-data',
  'education',
  'campuses',
  'height-data',
  'height-corrections',
  'facade-data',
  'residential-facades',
  'housing',
  'saltos',
  'issues',
  'aerial',
  'fleet',
  'avenues',
  'traffic',
  'street-life',
  'materials',
  'skylight',
]
const source = scripts.map((file) => fs.readFileSync('game/' + file + '.js', 'utf8')).join('\n')
const cameras = JSON.parse(fs.readFileSync('tools/city-views.json', 'utf8'))
const driveRoutes = JSON.parse(fs.readFileSync('tools/drive-routes.json', 'utf8'))
vm.runInNewContext(source + '\n(' + verify.toString() + ')()', {
  assert,
  console,
  THREE,
  cameras,
  driveRoutes,
  albumPages: fs
    .readFileSync('game/album.js', 'utf8')
    .match(/\['#[^\]]+\]/g)
    .map((page) => JSON.parse(page.replace(/'/g, '"'))),
})

function verify() {
  // Every sticker needs a picture pose, and a spot a player can actually reach.
  const places = albumPages.flat()
  assert.equal(places.length, 24)
  assert.equal(new Set(places).size, 24)
  for (const link of places) {
    const point = landmarkLinks.get(link) ?? secondaryViews.get(link)
    assert(point, link)
    const [x, z] = approaches[point[0]]
    assert(inPlayArea(x, z) && !obstructed(x, z, 0.27), link + ' is out of reach')
  }
  assert.equal(streetLife.holes.length, 10)
  for (const hole of streetLife.holes) assert.equal(roadAt(hole.x, hole.z).name, hole.name)
  assert(inLane(-14.7, -295.7))
  const crossing = city.roads.find(
    (r) => r[0] === 'Paseo Las Américas' && r[3][0] === -14.7 && r[3][1] === -295.7
  )
  assert(curbSpans(crossing[3], 2, crossing[1] / 2 + 0.07, 1, 57).every(([a]) => a > 2))
  // Take Carrera Tocoma instead of following Paseo Las Américas.
  const gps = missionGPS(sites[2])
  const start = { x: -14.7, z: -295.7, a: -1.921 }
  const detour = { x: -28.87, z: -328.4, a: -0.28 }
  const rerouted = gps.route(detour)
  assert(rerouted.length > gps.route(start).length + 30)
  assert(Math.abs(rerouted.turn) > 2.3)
  assert(gps.arrived(rerouted.points.at(-1)))
  let position = start
  for (const stop of [highlights.find(([name]) => name === 'Ciudad Traki Alta Vista'), sites[1]]) {
    const nav = missionGPS(stop)
    const { points, length } = nav.route(position)
    assert(length > 650 && length < 800)
    assert(points.length >= 10)
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        b = points[j]
      for (let f = 0; f < 1; f += 2 / Math.hypot(b.x - a.x, b.z - a.z))
        assert(!obstructed(a.x + f * (b.x - a.x), a.z + f * (b.z - a.z), 1))
    }
    position = { ...points.at(-1), a: start.a }
    assert(nav.arrived(position))
  }
  for (const [initial, stops] of [
    [yummyRoute.start, yummyRoute.quick],
    [{ x: -1397, z: 336.7, a: 1.357 }, [sites[14]]],
  ]) {
    let pos = initial
    for (const destination of stops) {
      const nav = missionGPS(destination)
      const { points, length, turn } = nav.route(pos)
      const issues = []
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j]
        for (let f = 0; f < 1; f += 2 / Math.hypot(b.x - a.x, b.z - a.z)) {
          const x = a.x + f * (b.x - a.x),
            z = a.z + f * (b.z - a.z)
          if (obstructed(x, z, 1)) issues.push([Math.round(x), Math.round(z), roadAt(x, z)?.name])
        }
      }
      if (destination === yummyRoute.quick[5]) {
        // Keep the UCAB ride short and reach the gate via its driveway,
        // without triggering the handoff on the parallel avenue.
        const end = points.at(-1)
        assert(length > 2200 && length < 2800, destination[0])
        assert(Math.hypot(end.x - 2236, end.z - 1504) < 6, 'El Ítalo gate')
      } else assert(length > 100 && length < 4200)
      if (initial === yummyRoute.start) {
        const [, x, z] = destination
        assert(!obstructed(x, z, 1), destination[0])
        assert(roadAt(x, z).d < 1, destination[0])
        if (destination === stops[4]) {
          const r = roadAt(x, z)
          const verge = r.w / 2 + 0.7
          const u = r.x + verge * cos(r.a),
            v = r.z + verge * sin(r.a)
          assert(!obstructed(u, v, 0.34) && !inLane(u, v), 'Andrés waits off the access lane')
          assert(Math.hypot(u - 1799, v + 63) < 15, 'UCAB entrance on Vía Colombia')
        }
        if (destination === stops[0]) {
          assert(length < 250 && Math.abs(turn) < 0.35, 'Open facing Torre Movistar')
        } else if (stops.indexOf(destination) % 2 === 1) {
          assert(length > 900, destination[0])
        }
      }
      assert.equal(issues.length, 0, destination[0])
      assert(nav.arrived(points.at(-1)))
      pos = { ...points.at(-1), a: 0 }
    }
  }
  // At this location the owning tile center is past both fetch and eviction
  // thresholds, while the western facade is still inside the camera fog.
  const mall = oversizedOwners(160, 10000).get(-79999)
  assert(mall && mall.l < -1600 && mall.r > -930)
  for (const x of [-1650, -1720, -1840, -1720, -1650]) {
    assert(footprintDistance({ x, z: 300 }, mall) < 250)
  }
  assert(oversizedOwners(480, 1000).get(-3000).l < -1600)
  assert.equal(montevideoHomes.size, 2)
  const frontages = [...montevideoHomes].map(([block, edge]) => {
    const p = block[2],
      x = (p[2 * edge] + p[2 * edge + 2]) / 2
    assert(x > 530 && x < 555)
    return (p[2 * edge + 1] + p[2 * edge + 3]) / 2 + 1795
  })
  assert(frontages[0] < 0 && frontages[1] > 0)

  // Every refresh must restore the colour target and the shadow pass.
  // Sub-texel turns and surrounding tiles outside the cache do no GPU work.
  const street = new THREE.Scene()
  let redraws = 0,
    restored
  const gl = {
    capabilities: { isWebGL2: false },
    shadowMap: { enabled: true },
    domElement: {
      addEventListener: (type, cb) => {
        if (type === 'webglcontextrestored') restored = cb
      },
    },
    clear: new THREE.Color(0x192940),
    alpha: 0.65,
    target: null,
    getClearColor(c) {
      return c.copy(this.clear)
    },
    setClearColor(c, a) {
      this.clear.set(c)
      this.alpha = a
    },
    getClearAlpha() {
      return this.alpha
    },
    setRenderTarget(t) {
      this.target = t
    },
    getRenderTarget() {
      return this.target
    },
    render(view, cam) {
      redraws++
      assert(cam.layers.isEnabled(1) && !cam.layers.isEnabled(0))
      assert.equal(view, street)
      assert(view.overrideMaterial.isShaderMaterial)
      assert(!this.shadowMap.enabled)
      assert.equal(this.target.width, 512)
      assert(this.target.texture.generateMipmaps)
      assert.equal(this.alpha, 0)
    },
  }
  assert.equal(createSkylight(THREE, gl, street), null)
  gl.capabilities.isWebGL2 = true
  const light = createSkylight(THREE, gl, street)
  light.update(-12, 3)
  for (let i = 0; i < 25; i++) light.update(i, 3)
  assert.equal(redraws, 1)
  light.loaded(160, -160, 160)
  light.update(8, 7)
  assert.equal(redraws, 1)
  light.loaded(-160, 0, 160)
  assert(light.update(22, 0))
  assert(!light.update(20, 0))
  const material = new THREE.MeshLambertMaterial()
  light.receive(material)
  light.receive(material)
  const program = { ...THREE.ShaderLib.lambert, uniforms: {} }
  material.onBeforeCompile(program, gl)
  assert.equal(program.fragmentShader.split('outgoingLight=sheltered').length, 2)
  assert.equal(program.uniforms.patchCenter.value.x, 32)
  restored()
  assert(light.update(20, 0))
  assert(light.update(-313, 44))
  assert.equal(redraws, 4)
  assert.equal(street.overrideMaterial, null)
  assert.equal(gl.target, null)
  assert.equal(gl.clear.getHex(), 0x192940)
  assert.equal(gl.alpha, 0.65)
  assert(gl.shadowMap.enabled)

  assert.equal(walkingHeight(460, 1490), 0.078)
  assert.equal(walkingHeight(472, 1499), 0.066)
  assert.equal(walkingHeight(-3018, 2274), 0.115)
  assert.equal(walkingHeight(-3006, 2274), 0)
  assert.equal(walkingHeight(2037, -437), 1.19)
  // The reflection field must be repeatable offline and small enough to
  // share with low-power devices. Guard against flat or saturated output.
  const clouds = cloudDensity(THREE)
  const density = clouds.image.data
  assert.equal(density.byteLength, 65536)
  assert.equal(clouds.format, THREE.RedFormat)
  assert(clouds.generateMipmaps)
  assert.equal(clouds.wrapS, THREE.RepeatWrapping)
  assert.equal(clouds.wrapT, THREE.RepeatWrapping)
  assert.deepEqual(density, cloudDensity(THREE).image.data)
  assert(density.some((v) => v < 88) && density.some((v) => v > 170))
  clouds.dispose()
  // Aerial roof colours use a low-resolution sample of the bundled scene.
  // Exercise the classifier directly so the fallback needs no canvas in Node.
  assert.equal(classifyCover(63, 99, 66), 1)
  assert.equal(classifyCover(103, 84, 60), 2)
  assert.equal(classifyCover(172, 168, 162), 3)
  assert.equal(classifyCover(56, 55, 54), 0)
  assert.equal(coverAt(0, 0), 0)
  assert.equal(shadedRoof(0xf08020), 0xd2701c)
  for (const cover of [0, 1, 2, 3]) {
    const values = new Set()
    for (let i = 0; i < 160; i++) {
      const colour = localRoof(i, cover)
      assert.equal(colour, localRoof(i, cover))
      assert(colour >= 0x100000 && colour <= 0xffffff)
      values.add(colour)
    }
    assert(values.size > 6)
  }
  const normals = []
  prism(
    {
      quad: (a, b, c) => {
        const u = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a))
        const v = new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a))
        normals.push(u.cross(v).normalize())
      },
    },
    0,
    0,
    4,
    8,
    0,
    7,
    0xffffff
  )
  assert.equal(normals[0].y, 1)
  assert.equal(normals[1].z, -1)
  assert.equal(normals[2].x, 1)
  assert.equal(normals[3].z, 1)
  assert.equal(normals[4].x, -1)
  let picks = 0
  // Use a real camera as an independent reference for the lightweight label projection.
  for (const [width, height] of [
    [390, 844],
    [751, 854],
    [1366, 768],
    [1920, 1080],
  ]) {
    innerWidth = width
    innerHeight = height
    const camera = new THREE.PerspectiveCamera(AERIAL_FOV, width / height, 1, 100000)
    for (const tour of tours3D) {
      assert.equal(sites[tour.site][0], tour.name)
      centerX = tour.x
      centerZ = tour.z
      for (const [angle, tilt] of [
        [tour.yaw, tour.tilt],
        [-3.1, 61],
        [1.8, 15],
      ]) {
        azimuth = angle
        inclination = tilt
        for (const scale of [0.05, 0.16, 0.8, tour.scale, 4.5]) {
          zoomLevel = scale
          const { sa, ca, sp, cp, distance } = flightLens()
          camera.position.set(
            centerX + sa * sp * distance,
            cp * distance,
            centerZ + ca * sp * distance
          )
          camera.up.set(-sa * cp, sp, -ca * cp)
          camera.lookAt(centerX, 0, centerZ)
          camera.updateMatrixWorld()
          for (const [u, v] of [
            [0, 0],
            [width, 0],
            [width, height],
            [0, height],
            [width / 2, height / 2],
            [61, 119],
          ]) {
            const [x, z] = flightPick(u, v)
            const [px, py] = flightProject(x, z)
            assert(hyp(px - u, py - v) < 1e-6, 'Ground pick failed')
            for (const y of [0, 23, 60]) {
              const reference = new THREE.Vector3(x, y, z).project(camera)
              const [a, b] = flightProject(x, z, y)
              assert(
                hyp(a - (width * (1 + reference.x)) / 2, b - (height * (1 - reference.y)) / 2) < 1e-6,
                'Camera and label disagree'
              )
            }
            picks++
          }
        }
      }
    }
  }
  for (const [name, [x, z, u, v]] of Object.entries(approaches)) {
    assert(!obstructed(x, z, 0.4), name + ' pedestrian approach')
    assert(arrivalRoad(x, z), name + ' parking')
    assert(hyp(u - x, v - z) > 0, name + ' line of sight')
  }
  assert.equal(landmarkLinks.size, 100)
  assert.equal(cameras.length, landmarkLinks.size)
  for (const [key, , , ...pose] of cameras) {
    const point = landmarkLinks.get('#pzo-' + key)
    assert(point && pose.every(Number.isFinite), key)
    if (pose.length === 5) {
      assert(landmarkFraming.has(point[0]) && pose[4] > 0, key)
    } else {
      assert.equal(pose.length, 7)
      const [x, z, u, v] = approaches[point[0]]
      assert(x === pose[0] && z === pose[2] && u === pose[3] && v === pose[5], point[0])
    }
  }
  assert.equal(new Set(cameras.map((row) => row[0])).size, 100)
  assert.equal(new Set([...landmarkLinks.values()].map((p) => p[0])).size, 100)
  for (const [key, block, x, z, u, v, pitch] of streetViews) {
    const point = landmarkLinks.get('#pzo-' + key)
    assert(point && pitch > 0 && pitch < 0.4)
    assert.deepEqual(approaches[point[0]], [x, z, u, v])
    if (block) assert.equal(facadeSites.get(city.blocks[block]), key)
  }
  for (const key of Object.keys(siteHeights))
    assert(streetViews.some(([i, b]) => i === Number(key) && b))
  for (const bay of [...frontBays, ...airportBays, ...terminalBuses]) {
    const road = roadAt(bay.x, bay.z)
    const label = 'Bay ' + bay.x + ', ' + bay.z + ' distance to edge ' + (road.d - road.w / 2)
    assert(parkedAt(bay.x, bay.z, 0.1), label)
    assert(!blocked(bay.x, bay.z, 1), label)
    assert(road.d > road.w / 2 + 1, label)
  }
  for (const [id, grove] of frontageTrees) {
    for (const [x, z, height] of grove) {
      const r = roadAt(x, z),
        name = 'Tree at ' + id + ' near ' + x + ', ' + z
      assert(r.d > r.w / 2 + 0.6 && !obstructed(x, z, 0.5) && !nearEntrance(x, z, 5), name)
      const ox = Math.floor(x / tile) * tile,
        oz = Math.floor(z / tile) * tile
      for (const size of [tile, AERIAL_TILE]) {
        let count = 0
        eachFrontageTree(
          Math.floor(ox / size) * size,
          Math.floor(oz / size) * size,
          size,
          (u, v, h, palm) => {
            if (x === u && z === v && height === (palm ? -h : h)) count++
          }
        )
        assert.equal(count, 1, name)
      }
    }
  }
  for (const b of curbBays) {
    const name = 'Curb at ' + b.landmark + ' near ' + b.x + ', ' + b.z
    assert(!nearEntrance(b.x, b.z, 5), name)
    for (const offset of [-2, 0, 2]) {
      const x = b.x + sin(b.angle) * offset,
        z = b.z - cos(b.angle) * offset
      const r = roadAt(x, z)
      assert(r.d > r.w / 2 + 1 && !blocked(x, z, 1), name)
      assert(parkedAt(x, z, 0), name)
      assert(!fixedBays.some((other) => b !== other && inBay(x, z, 0.95, other, 1, 2.25)), name)
    }
  }
  // Material sinks validate each vertex while discarding triangle buffers immediately.
  let vehicles = 0
  for (const area of city.areas) {
    if (area[0] !== 3) continue
    for (const bay of parkingBays(area)) {
      assert(inside(bay.x, bay.z, area[1]), 'Car outside lot')
      const road = roadAt(bay.x, bay.z)
      assert(road.d > road.w / 2 + 2.5, 'Blocked road')
      assert(parkedAt(bay.x, bay.z, 0), 'Missing collision')
      vehicles++
    }
  }
  assert(vehicles > 0)
  assert(!obstructed(player.x, player.z, 0.4) && !obstructed(car.x, car.z, 1))
  console.log(
    vehicles,
    'parked cars and',
    Object.keys(approaches).length,
    'pedestrian approaches verified.'
  )
  let triangles = 0
  function vector(v) {
    assert(v.every(Number.isFinite), 'Non-finite mesh coordinate')
  }
  const sink = {
    tri(a, b, c, color, ...uv) {
      vector(a)
      vector(b)
      vector(c)
      uv.forEach(vector)
      assert(Number.isFinite(color))
      triangles++
    },
    quad(a, b, c, d, color) {
      this.tri(a, b, c, color)
      this.tri(a, c, d, color)
    },
    pole(x, y, z, radius, height, color) {
      // An omitted ground height shifts all arguments. A colour then
      // becomes a kilometre-high pole, even if every input was finite.
      vector([x, y, z, radius, height, color])
      assert(radius > 0 && height > 0 && height < 150, 'Invalid pole at ' + x + ', ' + z)
    },
  }
  // Roof materials must survive long UV runs on multi-part buildings
  // such as Orinokia. A material overflow can shade roofing as glazing.
  const roofMaterials = new Set()
  sink.roofTriangle = (a, b, c, colour, ...uv) => {
    for (const [u] of uv) {
      const slot = Math.floor(-u / 256)
      assert(slot === 5 || slot === 6, 'Roof texture outside its slot')
      roofMaterials.add(slot)
    }
    sink.tri(a, b, c, colour, ...uv)
  }
  // Exercise the real entrance geometry and board call signatures. A missing
  // yaw used to pass the background colour as height and produce NaN bounds.
  const signNames = []
  const recordSign = (_, name, ...args) => {
    vector(args.slice(0, 6))
    assert(args[4] > 0 && args[5] > 0, name)
    signNames.push(name)
  }
  const scene = new THREE.Scene()
  const models = createLandmarkModels(
    THREE,
    scene,
    () => ({ ...sink, finish() {} }),
    null,
    () => new THREE.Texture(),
    recordSign,
    null
  )
  assert.equal(models.length, scene.children.length)
  assert.equal(adjustedHeightCount, 3895)
  assert.equal(campusWalls.size, 474)
  assert.equal(new Set(educationParcels.map(([id]) => id)).size, 88)
  const probeBlocks = Array.from({ length: 34 }, () => [0])
  assert.equal(applyHeightCorrections('AGgBO', probeBlocks), 2)
  assert.equal(probeBlocks[0][0], 3)
  assert.equal(probeBlocks[33][0], 7)
  assert.throws(() => applyHeightCorrections('A', probeBlocks))
  assert.throws(() => applyHeightCorrections('gC-', probeBlocks))
  // Keep existing block IDs, including the four previously appended classrooms.
  assert.equal(city.blocks.length, 77859)
  const avenueIds = new Set()
  for (const match of [
    eastAvenueModels,
    westAvenueModels,
    northAvenueModels,
    paseoAvenueModels,
    moreAvenueModels,
  ]) {
    for (const [id, model] of match) {
      const block = city.blocks[id]
      assert(!avenueIds.has(id), model.name)
      avenueIds.add(id)
      assert(
        !campusWalls.has(block) && !districtModels.has(block) && !facadeSites.has(block),
        model.name
      )
      const facade = outerFronts.get(block)
      assert(facade?.render && shopNames[facade.sign][0] === model.name, model.name)
      assert(model.edge >= 0 && model.edge * 2 + 3 < block[2].length, model.name)
    }
  }
  assert.equal(moreAvenueModels.size, 13)
  assert.equal(avenueIds.size, 39)
  assert.equal(surveyedRoots.length, 1631)
  assert.equal(surveyedGates.length, 355)
  assert.equal(surveyedSeats.length, 5)
  assert.equal(city.blocks.filter((b) => b.roofTint).length, 18489)
  for (const [i, wing] of proceresWings.entries()) {
    assert.equal(wing, city.blocks[76013 + i])
    assert.equal(campusDestinations.get(wing), secondaryViews.get('#los-proceres'))
    assert(campusWalls.has(wing))
    const [l, t, r, b] = wing.b
    assert(blocked((l + r) / 2, (t + b) / 2, 0.3))
  }
  for (const block of city.blocks.slice(76017)) {
    const [x, z, u, v] = block.b
    assert(inPlayArea((x + u) / 2, (z + v) / 2))
    assert(cell((x + u) / 2, (z + v) / 2)[1].includes(block))
    assert(!signatureBuilding(block))
  }
  assert(campusBarrier(722, 412, 0.42))
  assert(campusBarrier(1822.5, -72.4, 0.42))
  for (const [x, z] of padelCenters) {
    assert(campusBarrier(x, z, 0.42))
    assert(!campusBarrier(x, z + 3, 0.42))
  }
  assert.equal(loyolaWings.size, 9)
  // The new side flight should meet its landing without changing the chapel rise.
  for (let step = 0; step <= 7; step++) {
    const rise = loyolaRise(2030 + step * 0.6, -437)
    assert(Math.abs(rise - step * 0.17) < 1e-6)
  }
  assert.equal(loyolaRise(2037, -437), 1.19)
  assert.equal(loyolaRise(2037, -430), 0)
  assert(loyolaBarrier(1863.9, -367.2, 0.28))
  assert(loyolaBarrier(2035, -426.9, 0.28))
  for (const r of [8.1, 14.35, 20.6]) {
    const x = 1971 + (74.32 + r) * courtAxis,
      z = -446 + (74.32 - r) * courtAxis
    assert.equal(loyolaBarrier(x, z, 0.25), r !== 14.35, 'Leave the opening beneath the banner clear')
  }
  // Sample the actual mesh to catch a collapsed shell or an inverted lip.
  const heights = []
  const collect = (...vertices) => heights.push(...vertices.filter(Array.isArray).map((v) => v[1]))
  auditoriumShell({ tri: collect, quad: collect }, collect)
  assert(Math.max(...heights) > 15 && Math.min(...heights) > 8)
  assert(new Set(heights).size > 10)
  const roofStart = triangles
  loyolaRoofscape(sink)
  assert(triangles - roofStart <= 1200, 'Loyola aerial roof budget')
  triangles = roofStart
  assert(chapelBays.length >= 5)
  for (const { x, z } of chapelBays) {
    assert(parkedAt(x, z, 0.25))
    assert(!blocked(x, z, 1))
  }
  for (const r of [-15, 0, 18]) {
    let height = 1.19
    for (let f = 20; f <= 36; f += 0.2) {
      const y = loyolaRise(1971 + (f + r) * courtAxis, -446 + (f - r) * courtAxis)
      assert(y >= 0 && y <= height && height - y < 0.06, 'Smooth chapel descent')
      height = y
    }
    assert.equal(height, 0)
  }
  assert(loyolaTrees().every(([x, z]) => hyp(x - 1971, z + 446) > 23))
  for (const wing of loyolaWings) assert(signatureBuilding(wing))
  assert(loyolaBarrier(1871, -368.4, 0.4))
  assert(loyolaBarrier(1961.6, -414.25, 0.4))
  for (let x = 1857; x <= 1912; x++) {
    for (const lane of [-373.27, -363.53])
      assert(!obstructed(x, lane + Math.max(0, x - 1871) * 0.053, 1.2), 'Loyola driveway ' + x)
  }
  const inventory = Object.values(grounds).flatMap((s) => s.features)
  assert.equal(inventory.filter((f) => f[1] === 'swimming_pool').length, 6)
  assert.equal(inventory.filter((f) => f[1] === 'pitch').length, 29)
  assert.equal(new Set(inventory.map((f) => f[0])).size, inventory.length)
  assert(groundsBlock(2232, 1743, 0.3))
  assert(!groundsBlock(1893, -448, 0.4))
  for (const site of Object.values(grounds)) {
    assert(site.runs.length)
    for (const p of site.runs) {
      vector(p)
      assert(groundsBlock(p[0], p[1], 0.3))
    }
  }
  const codes = Array.from({ length: 65 }, (_, i) => plateNumber(i))
  assert(codes.every((code) => /^[A-Z]\d{2}[A-Z]{2}\d[A-Z]$/.test(code)))
  assert.equal(new Set(codes).size, 65)
  for (let id = -127; id <= 127; id++) {
    for (const type of [0, 1, 2, 3]) {
      const slot = plateCell(id, type)
      assert(slot >= 0 && slot < 64)
      assert.equal(slot >= 56, type === 2)
    }
  }
  const parked = new THREE.Scene()
  const plates = fleetPlates(THREE, parked, () => new THREE.Texture())(3)
  for (let i = 0; i < 4; i++) plates.put(5, 4, 0.71, i, i)
  plates.flush()
  const mesh = parked.children[0]
  assert.equal(mesh.count, 6)
  vector(mesh.instanceMatrix.array)
  plates.clear()
  plates.flush()
  assert(!mesh.visible)
  assert.equal(italoWings.size, 7)
  assert(italoBarrier(2241.05, 1503.23, 1), 'Card reader island')
  assert(italoBarrier(2231.2, 1508.6, 1), 'West booth')
  for (let step = 0; step <= 20; step++) {
    const t = step / 20
    assert(!obstructed(2235.6 + 1.8 * t, 1494.1 + 12 * t, 1.3), 'Calle de Los Clubes vehicle lane')
    assert(!obstructed(2237.4 - 0.4 * t, 1506.1 + 7.1 * t, 1.3), 'El Ítalo motor court')
  }
  for (const wing of italoWings) assert(signatureBuilding(wing))
  for (const name of ['Centro Ítalo Venezolano', 'Plaza de la Navidad'])
    assert(
      models.some((m) => m.name === name && m.userData.siteRadius),
      name
    )
  assert(!blocked(526, -271) && navidadBarrier(526, -271, 1))
  for (const keyword of ['Lagar', 'Civeta', 'Orinokia', 'UCAB', 'CACHAMAY']) {
    assert(
      signNames.some((name) => name.includes(keyword)),
      keyword
    )
  }
  assert(oneWay.length > 1900 && busStops.length > 300 && signals.length > 250)
  for (const sign of [-1, 1]) {
    const segment = localWays({ x: 0, z: 0 }, [['avenue', 10, 0, [-110, 0, 110, 0], sign]]).find(
      (w) => !w.walk
    )
    let count = 0
    sampleFlow(segment, 10, false, -sign, () => count++)
    assert.equal(count, 0)
    sampleFlow(segment, 10, false, sign, () => count++)
    assert(count > 0)
  }
  // Splitting one continuous avenue into source segments cannot create
  // duplicate vehicles or move them along the lane.
  const sample = (path, sign, time, walk = false) => {
    const positions = []
    for (const w of localWays({ x: 0, z: 0 }, [['test', 10, 0, path]])) {
      if (!w.walk)
        sampleFlow(w, time, walk, sign, (x, z, yaw, id, bus) => {
          vector([x, z, yaw, id])
          assert(Math.abs(z - sign * (walk ? 6.44 : 2.3)) < 1e-8)
          positions.push([Math.round(x * 1e6), id, bus])
        })
    }
    return positions.sort((a, b) => a[0] - b[0])
  }
  for (const side of [-1, 1])
    for (const time of [0, 4.2, 500])
      for (const walk of [true, false]) {
        const a = sample([-128, 0, 128, 0], side, time, walk)
        const b = sample([-128, 0, -9, 0, 0, 0, 3, 0, 128, 0], side, time, walk)
        assert.deepEqual(a, b)
        assert(a.length > 5)
        assert.equal(
          a.some((v) => v[2]),
          !walk
        )
      }
  // Instantiate real Three.js instance buffers with primitive shape factories
  // stubbed out. Exercise the full indexing, culling, LOD and shadow paths.
  assert.equal(caroniDecks.length, 2)
  assert.equal(bridgeRise(4247, -2950), 0, 'Open water between decks')
  for (const span of caroniDecks) {
    const { x, z, len, dx, dz } = span
    assert(bridgeRise(x, z) > 8 && bridgeRise(x, z) < 10)
    let last = 0
    for (let k = 0; k <= 512; k++) {
      const t = len * (k / 512 - 0.5),
        u = x + dx * t,
        v = z + dz * t
      const h = bridgeRise(u, v)
      assert(Math.abs(h - last) < 0.11, 'Continuous approach')
      assert.equal(walkingHeight(u, v), h)
      assert(!obstructed(u, v, 1.02), 'Open lane')
      assert(obstructed(u + 6.91 * dz, v - 6.91 * dx, 0.4), 'Bridge railing')
      last = h
    }
  }
  const crowdScene = new THREE.Scene(),
    buffers = []
  function pool(_, capacity) {
    const mesh = new THREE.InstancedMesh(
      new THREE.BufferGeometry(),
      new THREE.MeshLambertMaterial(),
      capacity
    )
    buffers.push(mesh)
    return mesh
  }
  const drawActors = createAvenues({
    T: THREE,
    scene: crowdScene,
    pool,
    fleet: bodyTypes.map(() => ({})),
    patrolCar: {},
    distantCar: {},
    mergeRigid() {},
    profile() {},
    box() {},
    piece: () => new THREE.Object3D(),
    shadeMat: new THREE.MeshBasicMaterial(),
  })
  const [sedans, hatches, pickups, buses, farCars, people, farPeople, team, patrols] = buffers
  const shadows = crowdScene.children[0]
  drawActors({ x: 1422, z: -1915 }, -2.15, 1.78, 0)
  assert(team.count > 0 && team.count <= 64)
  assert.equal(team.material, people.material)
  assert.equal(team.customDepthMaterial, people.customDepthMaterial)
  drawActors({ x: -61, z: -28 }, 1.23, 1.78, 0)
  assert.equal(team.count, 0)
  // Walk from the clubhouse entrance to the pontoon between its two wings.
  for (let v = 12; v <= 41; v++)
    assert(!recreationBarrier(3899 - v * 0.07094, -2684 + v * 0.99748, 0.38))
  for (const x of [3886, 3912]) assert(recreationBarrier(x, -2654, 0.38))
  const [arrivalX, arrivalZ, terminalX, terminalZ] = approaches[sites[8][0]]
  assert(hyp(arrivalX - sites[8][1], arrivalZ - sites[8][2]) < 50, 'On foot at the campaign stop')
  const atTerminal = { x: arrivalX, z: arrivalZ }
  const view = atan2(terminalX - arrivalX, arrivalZ - terminalZ)
  // The pickup is visible at the Alta Vista start but clear of both roads.
  drawActors(start, start.a, 1.5, 0)
  const unit = new THREE.Matrix4()
  patrols.getMatrixAt(0, unit)
  assert(patrols.count > 0 && parkedAt(altaPatrol.x, altaPatrol.z, 0.27))
  for (const x of [-1.1, 1.1])
    for (const z of [-2.67, 2.67]) {
      const point = new THREE.Vector3(x, 0, z).applyMatrix4(unit)
      const road = roadAt(point.x, point.z)
      assert(road.d > road.w / 2 + 2 && !blocked(point.x, point.z, 0.15))
    }
  trafficPost.active = true
  drawActors(atTerminal, view, 1.78, 0, true)
  assert(patrols.count > 0)
  assert(parkedAt(trafficPost.x, trafficPost.z, 0.27))
  trafficPost.active = false
  assert(!parkedAt(trafficPost.x, trafficPost.z, 0.27))
  const watch = trafficWatch()
  assert.equal(watch.step(0.7, 73, true), undefined)
  assert.equal(watch.step(0.7, 70, true), undefined)
  assert.equal(watch.step(1, 71, true), 'alert')
  watch.step(1.5, 50, true)
  watch.step(0.25, 51, true)
  assert(watch.active)
  assert.equal(watch.step(1.5, 50, true), undefined)
  assert.equal(watch.step(0.51, 49, true), 'clear')
  assert(!watch.active)
  watch.step(1, 90, true)
  watch.step(0.1, 0, false)
  assert(!watch.active)
  let patrolFrames = 0
  let peak = 0,
    busFrames = 0
  for (const [x, z] of Object.values(approaches))
    for (let i = 0; i < 12; i++) {
      drawActors({ x, z }, (i * TAU) / 12, 1.78, 5 * i)
      const cars = sedans.count + hatches.count + pickups.count + farCars.count + patrols.count,
        walkers = people.count + farPeople.count + team.count
      assert(cars <= 48 && buses.count <= 6 && walkers <= 64)
      assert.equal(shadows.count, cars + walkers + buses.count)
      assert(shadows.count <= shadows.instanceMatrix.count)
      assert(shadows.instanceMatrix.array.every(Number.isFinite))
      if (patrols.count) patrolFrames++
      if (buses.count) busFrames++
      peak = Math.max(peak, shadows.count)
    }
  assert(peak > 25 && busFrames > 0 && patrolFrames > 0)
  console.log('Peak ambient actors:', peak, 'views with buses:', busFrames)
  const surfaces = { walls: sink, solid: sink, shops: sink, signs: sink }
  for (const block of city.blocks) {
    const [x, z, u, v] = block.b
    for (const size of [tile, AERIAL_TILE]) {
      const ox = size * Math.floor((x + u) / (2 * size)),
        oz = size * Math.floor((z + v) / (2 * size))
      assert(ownsBlock(block, ox, oz, size))
      assert(!ownsBlock(block, ox + size, oz, size))
      assert(!ownsBlock(block, ox, oz - size, size))
      const before = triangles
      buildBlock(block, ox, oz, surfaces, size === tile)
      if (!signatureBuilding(block)) assert(triangles > before, 'Missing building geometry')
    }
  }
  const survey = city.blocks.filter((b) => surveyedFacades.has(b))
  assert.equal(survey.length, 1659)
  assert.equal(survey.filter((b) => surveyedFacades.get(b).compound).length, 181)
  const finishes = city.blocks.filter((b) => localFinishes.has(b))
  const gates = finishes.filter((b) => residentialEdges.get(b) >= 0)
  assert(gates.every((b) => surveyedFacades.get(b)?.use !== 'apartments' && b[0] <= 9.5))
  assert(gates.length >= 19450)
  assert.equal(new Set(finishes.map((b) => localFinishes.get(b).family)).size, 7)
  for (const b of finishes) {
    const style = localFinishes.get(b)
    assert.equal(housingFinish(b, 0, 0, 0), style)
    const wall = surveyedFacades.get(b)?.wall
    if (wall != null) assert.equal(style.paint, wall)
  }
  console.log(
    finishes.length,
    'local finishes and',
    gates.length,
    'street fronts in the playable area'
  )
  const zones = new Set(driveRoutes.map((row) => row[0]))
  assert.equal(zones.size, driveRoutes.length)
  for (const area of ['Campo B', 'Chilemex', 'Villa Alianza', 'Los Olivos', 'Alta Vista', 'Unare'])
    assert(zones.has(area))
  for (const [zone, name, p] of driveRoutes) {
    assert(p.length >= 4 && p.length % 2 === 0)
    assert(city.roads.some((r) => r[0] === name))
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2],
        dz = p[i + 1] - p[i - 1],
        len = hyp(dx, dz)
      assert(len > 0)
      for (let k = 0; k <= len; k += 2) {
        const x = p[i - 2] + (k * dx) / len,
          z = p[i - 1] + (k * dz) / len
        assert(roadAt(x, z).d < 0.1, zone)
        assert(inPlayArea(x, z) && !obstructed(x - (1.55 * dz) / len, z + (1.55 * dx) / len, 1), zone)
      }
    }
  }
  console.log(zones.size, 'benchmark routes on playable roads')
  assert.equal(districtModels.size, 1079)
  const available = new Set()
  let parts = 0
  for (const [block, model] of districtModels) {
    assert.equal(city.blocks[model.index], block)
    assert(!available.has(block))
    available.add(block)
    if (signatureBuilding(block)) continue
    assert.equal(model.mesh.length, model.parts.length || 1)
    parts += model.parts.length
    for (const volume of model.mesh) {
      assert(volume.planes.roof.length > 0, model.index)
      assert(volume.top > volume.bottom)
      assert(Number.isInteger(volume.roof) && Number.isInteger(volume.wall))
      const area = volume.planes.roof.reduce(
        (sum, [[a], [b], [c]]) =>
          sum + Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) * 0.5,
        0
      )
      const plan = Math.abs(THREE.ShapeUtils.area(volume.ring))
      assert(
        Math.abs(area - plan) < Math.max(0.002, plan * 0.0001),
        `Roof mismatch on ${model.index} (${area}/${plan})`
      )
    }
  }
  assert(roofMaterials.has(5) && roofMaterials.has(6))
  assert.equal(parts, 1032)
  console.log(districtModels.size, 'Alta Vista buildings and', parts, 'separate 3D sections')
  let installed = 0
  for (const [block, tenants] of retailByBlock) {
    const slots = tenantBays.get(block)
    if (!slots) continue
    const names = new Set()
    for (const bay of slots.values())
      for (const id of bay) {
        if (id === null) continue
        assert(tenants.includes(id))
        const [name, , x, z] = shopNames[id]
        assert(!names.has(name))
        assert(inside(x, z, block[2]))
        names.add(name)
        installed++
      }
  }
  assert(installed > 100)
  for (const [x, z, labels] of directories) {
    const road = roadAt(x, z)
    assert(road.d - road.w / 2 > 2 && !blocked(x, z, 1), labels[0])
    for (const label of labels)
      assert(
        shopNames.some(([name]) => name === label),
        label
      )
    streetDirectories(sink, sink, tile * Math.floor(x / tile), tile * Math.floor(z / tile))
  }
  const vehicleShapes = new Set()
  for (const [type, shape] of bodyTypes.entries()) {
    const extent = new THREE.Box3()
    const profiles = []
    const count = buildVehicle(
      {
        T: THREE,
        piece: () => new THREE.Object3D(),
        box: () => new THREE.Object3D(),
        profile: (_, color, rows) => {
          for (const row of rows) {
            vector(row)
            extent.expandByPoint(new THREE.Vector3(row[1], row[0], row[2]))
          }
          const part = new THREE.Object3D()
          profiles.push({ part, rows })
          return part
        },
      },
      type
    )
    assert(count.isGroup)
    const windows = profiles.filter(({ part }) => part.userData.window)
    assert.equal(windows.length, 1)
    assert.deepEqual(
      windows[0].part.userData.window,
      windows[0].rows.map((row) => row[0])
    )
    assert(Math.abs(extent.max.z * 2 - shape.length) < 0.01)
    vehicleShapes.add(extent.max.z)
  }
  assert.equal(vehicleShapes.size, 3)
  console.log(installed, 'distinct shop assignments across Puerto Ordaz')
  assert(retailByBlock.size > 0)
  assert(signRows <= 64, 'Sign atlas capacity')
  const reserved = new Set()
  for (let id = 0; id < shopNames.length; id++) {
    const [x, y, scale] = signSlot(id)
    assert(x >= 0 && x + 256 * scale <= 2048 && y >= 0 && y + 64 * scale <= signRows * 64)
    for (let u = x; u < x + 256 * scale; u += 128)
      for (let v = y; v < y + 64 * scale; v += 32) {
        const slot = v * 2048 + u
        assert(!reserved.has(slot))
        reserved.add(slot)
      }
  }
  console.log(
    picks,
    'camera picks,',
    city.blocks.length,
    'footprints at both detail levels,',
    retailByBlock.size,
    'named retail blocks verified.'
  )
}
