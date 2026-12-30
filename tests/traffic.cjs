// Run the real traffic model headlessly around a stopped car. Vehicles must
// keep their lanes, wait for the player and each other, and keep moving.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const THREE = require('../game/vendor/three.min.js')
const list = fs.readFileSync('tests/residential-roads.cjs', 'utf8')
const scripts = vm.runInNewContext(list.match(/const scripts = (\[[\s\S]*?\n\])/)[1])
const source = scripts.map((file) => fs.readFileSync('game/' + file + '.js', 'utf8')).join('\n')
vm.runInNewContext(source + '\nvar elapsed = 0\n;(' + verify.toString() + ')()', {
  assert,
  console: { log: console.log, warn() {} },
  THREE,
  drag: null,
})

function verify() {
  const parts = (o) =>
    (o.bus ? [-4.35, -2.2, 0, 2.2, 4.35] : [-1.32, 0, 1.32]).map((k) => [
      o.x + sin(o.h) * k,
      o.z - cos(o.h) * k,
      o.bus ? 1.2 : 0.9,
    ])
  const overlap = (a, b) =>
    hyp(a.x - b.x, a.z - b.z) < 12 &&
    parts(a).some(([x, z, r]) => parts(b).some(([u, v, q]) => hyp(x - u, z - v) < r + q - 0.15))
  for (const [name, x, z] of [
    ['Alta Vista', -61, -28],
    ['Las Américas', -827, 2],
    ['Unare', -3780, 2350],
    ['Roma', 203, 984],
    ['Paseo Rotario', 1174, -1865],
  ]) {
    const r = roadAt(x, z, near(x, z, 300)[0], 7)
    driving = true
    speed = 0
    // Stop in the right-hand lane, where the old traffic drove through the car.
    Object.assign(car, { x: r.x + cos(r.a) * r.w * 0.23, z: r.z + sin(r.a) * r.w * 0.23, a: r.a })
    let samples = 0,
      touching = 0,
      idle = 0,
      total = 0,
      strayed = 0
    for (let i = 0; i < 60 * 40; i++) {
      elapsed += 1 / 60
      traffic.step(1 / 60)
      if (i % 12) continue
      samples++
      const { agents } = traffic
      total += agents.length
      assert(agents.length <= 46)
      agents.forEach((a, n) => {
        assert([a.x, a.z, a.h, a.v].every(Number.isFinite))
        assert(!overlap(a, { x: car.x, z: car.z, h: car.a }), 'Drove into the player in ' + name)
        if (a.v < 0.2) idle++
        const lane = roadAt(a.x, a.z, near(a.x, a.z, 12)[0])
        if (!a.swerve && lane.d > lane.w / 2) strayed++
        for (let m = n + 1; m < agents.length; m++) if (overlap(a, agents[m])) touching++
      })
    }
    assert(total / samples > 12, 'Empty streets in ' + name)
    assert(touching / total < 0.012, name + ': ' + touching + ' overlaps in ' + total)
    assert(idle / total < 0.5, 'Gridlock in ' + name)
    assert(strayed / total < 0.03, 'Off the road in ' + name)
    console.log(
      name,
      Math.round(total / samples),
      'vehicles,',
      ((touching / total) * 100).toFixed(2) + '% touching,',
      Math.round((idle / total) * 100) + '% waiting'
    )
  }
  // The player's car is the stronger one. It pushes a stationary vehicle
  // aside without driving through it and keeps most of its speed.
  const other = traffic.agents.find(
    (a) =>
      !a.bus &&
      a.v > 3 &&
      !blocked(a.x, a.z, 4) &&
      !traffic.agents.some((o) => o !== a && hyp(o.x - a.x, o.z - a.z) < 14)
  )
  other.v = other.accel = 0
  const from = { x: other.x, z: other.z }
  Object.assign(car, { x: other.x - sin(other.h) * 9, z: other.z + cos(other.h) * 9, a: other.h })
  speed = 14
  keys.KeyW = true
  for (let i = 0; i < 70; i++) {
    tick(0.014)
    assert(!overlap(other, { x: car.x, z: car.z, h: car.a }), 'Passed through a vehicle')
  }
  assert(speed > 11, 'Lost too much speed: ' + speed)
  assert(hyp(other.x - from.x, other.z - from.z) > 0.8, 'The other car did not give way')
  stop()
  const lane = traffic.agents.length
  assert(lane > 0)
  const x = car.x,
    z = car.z
  traffic.agents.length = 0
  Object.assign(car, { x: -61, z: -27.95, a: 1.23 })
  const tree = { x: car.x + sin(car.a) * 6, z: car.z - cos(car.a) * 6 }
  trunks.set(trunkKey(Math.floor(tree.x / 8), Math.floor(tree.z / 8)), [{ ...tree, r: 0.3 }])
  keys.KeyW = true
  for (let i = 0; i < 40; i++) {
    tick(0.014)
    assert(hyp(car.x - tree.x, car.z - tree.z) > 1, 'Passed through a tree')
  }
  stop()
  keys.KeyS = true
  const before = hyp(car.x - tree.x, car.z - tree.z)
  for (let i = 0; i < 60; i++) tick(0.014)
  assert(hyp(car.x - tree.x, car.z - tree.z) > before + 1, 'Stuck beside a tree')
}
