// Exercise the real collision grid, mission navigator and driving physics without a browser.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const source = [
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
  'campuses',
  'parking',
  'facilities',
]
  .map((name) => fs.readFileSync('game/' + name + '.js', 'utf8'))
  .join('\n')
vm.runInNewContext(source + '\n(' + verify.toString() + ')()', { assert, console, drag: null })

function verify() {
  const north = { x: 2334.1, z: 909.8 },
    south = { x: 2396.8, z: 1250.9 }
  const gate = { x: 2260.9, z: 982.5 },
    entry = { x: 2248.6, z: 967.4 },
    portugal = { x: 2261.2, z: 949.8 }
  const distance = (a, b) => hyp(a.x - b.x, a.z - b.z)
  const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z)
  const key = ({ x, z }) => x + ',' + z
  const points = ([, , , p]) =>
    Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], z: p[i * 2 + 1] }))

  // Shared vertices are essential. Nearby parallel streets cannot substitute
  // for the actual junction, even if the resulting gap is small enough to drive.
  const nodes = new Map()
  let length = 0
  for (const road of villaLatinaRoads) {
    const name = road[0]
    assert(city.roads.includes(road), name + ' missing from city')
    const path = points(road)
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = distance(a, b)
      assert(len > 0, name + ' has a zero-length segment')
      length += len
      for (const [p, q] of [
        [a, b],
        [b, a],
      ]) {
        if (!nodes.has(key(p))) nodes.set(key(p), new Set())
        nodes.get(key(p)).add(key(q))
      }
      // Sample the centre, both traffic lanes and the two walking margins.
      const n = Math.ceil(len * 2)
      for (let i = 0; i <= n; i++) {
        const x = a.x + (dx * i) / n,
          z = a.z + (dz * i) / n
        const nearest = roadAt(x, z)
        assert(nearest.d < 0.01 && inPlayArea(x, z), name + ' missing from street grid')
        if (i > 0 && i < n) assert.equal(nearest.name, name)
        for (const offset of [-2.15, -1.25, 0, 1.25, 2.15]) {
          const radius = Math.abs(offset) > 2 ? 0.42 : 1
          const u = x - (dz * offset) / len,
            v = z + (dx * offset) / len
          assert(!obstructed(u, v, radius), name + ' obstructed at ' + u + ', ' + v)
        }
      }
    }
  }
  assert(Math.abs(length - 1069.34) < 0.25, 'Villa Latina street length changed')
  const reached = new Set([key(entry)])
  for (const p of reached) for (const q of nodes.get(p)) reached.add(q)
  assert.equal(reached.size, nodes.size, 'Disconnected Villa Latina street')
  const ends = [...nodes.keys()].filter((p) => nodes.get(p).size === 1)
  assert.deepEqual(ends.sort(), [entry, north, south].map(key).sort())
  const approach = bearing(entry, gate)
  const post = (d) => obstructed(gate.x + cos(approach) * d, gate.z + sin(approach) * d, 1)
  for (const side of [-1, 1]) {
    assert(post(side * 3.5), 'Missing entrance column')
    assert(!post(side * 2), 'Six-metre passage narrowed')
  }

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

  // Reach both cul-de-sacs through Portugal. The navigator clips its
  // final polyline at the arrival radius, so aim at the actual end to park.
  for (const end of [north, south]) {
    const gps = missionGPS(['Leiria', end.x, end.z, 1])
    const route = gps.route({ ...portugal, a: bearing(portugal, entry) })
    assert(
      route.points.some((p) => distance(p, gate) < 0.1),
      'GPS bypassed the entrance'
    )
    assert(gps.arrived(route.points.at(-1)))
    const stops = route.points
      .slice(0, -1)
      .filter((p, i, a) => i === 0 || distance(a[i - 1], p) > 0.2)
    steer([...stops, end])
    assert(gps.arrived(car), 'Failed to park at ' + key(end))
  }

  // A shortest path skips the two curved streets. Drive the outer and
  // inner loops in both directions and exit through the same gate.
  const road = (name) => points(villaLatinaRoads.find((r) => r[0] === name))
  const mafra = road('Calle Mafra').reverse()
  const approachRoad = [portugal, entry, gate]
  for (const arc of [road('Calle Viseo'), road('Carrera Leiria').slice(1, -1)]) {
    const turn = mafra.findIndex((p) => distance(p, arc[0]) < 0.01)
    assert(turn > 0, 'Missing junction on Mafra')
    const route = [
      ...approachRoad,
      ...mafra.slice(0, turn),
      ...arc,
      mafra[0],
      ...approachRoad.slice().reverse(),
    ]
    steer(route)
    steer(route.reverse())
  }
  console.log(
    'Villa Latina verified',
    nodes.size,
    'road nodes, two GPS arrivals and four loops covering',
    Math.round(driven),
    'm across six drives.'
  )
}
