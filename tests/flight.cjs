// Headless contract tests for the renderer. Exercise real Three.js math without a WebGL context.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const THREE = require('../game/vendor/three.min.js')
const scripts = [
  'engine',
  'map',
  'streets',
  'parking',
  'places',
  'architecture',
  'landmark-models',
  'aerial',
]
const source = scripts.map((file) => fs.readFileSync('game/' + file + '.js', 'utf8')).join('\n')
vm.runInNewContext(source + '\n(' + verify.toString() + ')()', { assert, console, THREE })

function verify() {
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
    pole(...parameters) {
      vector(parameters)
    },
  }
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
  assert(retailByBlock.size > 0)
  assert(shopNames.length <= 128, 'Sign atlas capacity')
  console.log(
    picks,
    'camera picks,',
    city.blocks.length,
    'footprints at both detail levels,',
    retailByBlock.size,
    'named retail blocks verified.'
  )
}
