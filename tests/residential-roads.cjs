// Run independently with node tests/residential-roads.cjs.
// Test the game collision grid, street lookup, route graph and keyboard movement.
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
  'aerial',
  'fleet',
  'avenues',
  'traffic',
  'street-life',
  'materials',
  'skylight',
]

const source = scripts.map((file) => fs.readFileSync('game/' + file + '.js', 'utf8')).join('\n')
// Read cost-to-go on the real graph. This exposure exists only in the test VM.
const instrumented = source.replace(
  'return { route, draw, arrived, name }',
  'return { route, draw, arrived, name, vertices }'
)
vm.runInNewContext(instrumented + '\n(' + verify.toString() + ')()', {
  assert,
  console,
  THREE,
  drag: null,
})

function verify() {
  const distance = (a, b) => hyp(a.x - b.x, a.z - b.z)
  const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z)
  const key = ({ x, z }) => x + ',' + z
  const points = ([, , , p]) =>
    Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], z: p[i * 2 + 1] }))

  const vertices = missionGPS(sites[0]).vertices
  const unique = new Set()
  let metres = 0,
    checks = 0
  for (const road of residentialRoads) {
    assert(city.roads.includes(road))
    const path = points(road)
    for (const p of path) {
      unique.add(key(p))
      assert(Number.isFinite(vertices.get(key(p))?.cost), 'No route to Plaza del Hierro at ' + key(p))
    }
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i],
        len = distance(p, q),
        dx = q.x - p.x,
        dz = q.z - p.z
      assert(len > 0)
      metres += len
      const steps = Math.ceil(len * 2)
      for (let j = 0; j <= steps; j++) {
        const x = p.x + (dx * j) / steps,
          z = p.z + (dz * j) / steps
        assert(roadAt(x, z).d < 0.01 && inPlayArea(x, z))
        for (const offset of [0, -1.25, 1.25, -2.15, 2.15]) {
          const u = x - (offset * dz) / len,
            v = z + (offset * dx) / len,
            r = Math.abs(offset) > 2 ? 0.42 : 1
          if (obstructed(u, v, r)) assert.fail('Obstruction on ' + road[0] + ' at ' + u + ', ' + v)
          checks++
        }
      }
    }
  }
  assert.equal(residentialRoads.length, 1174)
  assert.equal(unique.size, 4477)
  assert.equal(Math.round(metres), 102931)
  console.log(
    unique.size,
    'reachable vertices,',
    Math.round(metres),
    'm and',
    checks,
    'collision samples.'
  )
  // Initialise once per trip. Only keyboard input and the game's normal
  // 50 ms step move the vehicle, including turns, braking and the final stop.
  let driven = 0
  function steer(route) {
    stop()
    driving = true
    const { x, z } = route[0]
    Object.assign(car, { x, z, a: bearing(route[0], route[1]) })
    let next = 1
    for (let j = 0; j < 6000; j++) {
      while (next < route.length - 1 && distance(car, route[next]) < 3.3) next++
      const angle = bearing(car, route[next]) - car.a
      const turn = atan2(sin(angle), cos(angle))
      keys.Space = next === route.length - 1 && distance(car, route[next]) < 0.85
      keys.KeyA = turn < -0.027
      keys.KeyD = turn > 0.027
      keys.KeyW = !keys.Space && speed < 4.6
      const previous = { x: car.x, z: car.z }
      tick(0.05)
      const r = roadAt(car.x, car.z)
      const moved = distance(previous, car)
      driven += moved
      assert(r.d < r.w / 2, 'Left road at ' + key(car))
      assert(Math.abs(moved - speed * 0.05) < 1e-6, 'Impact at ' + key(car))
      if (keys.Space && speed === 0) return
      assert(speed > 0, 'Stalled at ' + key(car))
    }
    assert.fail('Missed destination ' + key(route.at(-1)))
  }

  let walked = 0
  function walk(route) {
    stop()
    driving = false
    Object.assign(player, route[0], { a: bearing(route[0], route[1]) })
    let next = 1
    for (let i = 0; i < 6000; i++) {
      while (distance(player, route[next]) < 0.25) {
        if (++next === route.length) return
      }
      const angle = bearing(player, route[next]) - player.a
      const turn = atan2(sin(angle), cos(angle))
      keys.KeyA = turn < -0.065
      keys.KeyD = turn > 0.065
      keys.KeyW = Math.abs(turn) < 0.3
      const last = { x: player.x, z: player.z }
      tick(0.05)
      const moved = distance(last, player)
      if (keys.KeyW) assert(Math.abs(moved - 0.18) < 1e-6, 'Walk blocked at ' + key(player))
      walked += moved
    }
    assert.fail('Could not walk to ' + key(route.at(-1)))
  }

  // OSM start coordinates disambiguate repeated street names. Keep the
  // real bends and shared junctions for every selected route.
  const samples = [
    [-4096.7, 3595, -3837.9],
    [-3316.3, 1935.8],
    [-3865.7, 3760.9],
    [-3819.6, 3399.5],
    [-782.9, 1786.6],
    [-1813.6, 3107.5],
    [1014.2, -2351.2],
    [881.6, -1060.8],
    [1203.9, 413.1],
    [332.9, 1806.9],
    [329.8, 2058.4],
    [384.6, 3183.7],
    [2275.3, -2207.2],
    [2315.5, -1244.1],
    [2755.9, -1824.8],
    [2098.3, 831.4],
  ]
  for (const [x, z, endX] of samples) {
    const road = residentialRoads.find(
      ([, , , p]) => p[0] === x && p[1] === z && (endX === undefined || p.at(-2) === endX)
    )
    assert(road)
    const nodes = points(road)
    walk(nodes)
    steer(nodes)
    steer(nodes.reverse())
  }
  console.log(samples.length, 'walks covering', Math.round(walked), 'm.')
  console.log(samples.length * 2, 'drives covering', Math.round(driven), 'm.')
}
