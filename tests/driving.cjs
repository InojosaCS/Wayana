// What the driver feels and hears: the chase camera, the gearbox behind the
// engine note, and the guidance that speaks up after a missed stop.
const assert = require('node:assert/strict')
globalThis.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const { chaseCamera } = require('../game/chase-camera.js')
const { gearbox } = require('../game/car-audio.js')
const { nextBend, detourWatch } = require('../game/turno-route.js')

const dt = 1 / 60
function cruise(follow, car, speed, seconds, turn = 0) {
  let pose
  for (let t = 0; t < seconds; t += dt) {
    car.a += turn * dt
    car.x += Math.sin(car.a) * speed * dt
    car.z -= Math.cos(car.a) * speed * dt
    pose = follow(dt, car, speed)
  }
  return { ...pose }
}
{
  const follow = chaseCamera()
  const car = { x: 0, z: 0, a: 0 }
  const parked = cruise(follow, car, 0, 1)
  assert.equal(parked.fov, 64)
  const fast = cruise(follow, car, 39, 4)
  assert(fast.fov > 75 && fast.fov < 78, 'speed widens the lens')
  assert(fast.gap > 0.8 && fast.gap < 1.1, 'speed lets the car pull ahead')
  const bend = cruise(follow, car, 12, 1, 1.5)
  assert(bend.lag > 0.15 && bend.lag <= 0.3, 'the car turns ahead of the camera')
  assert(Math.abs(cruise(follow, car, 12, 2).lag) < 0.001, 'the camera catches up on the straight')
  const stopped = follow(dt, car, 0)
  assert(stopped.pitch < 0, 'the nose dips under the brakes')
  car.x += 400
  assert.deepEqual(
    { ...follow(dt, car, 0) },
    { lag: 0, gap: 0, fov: 64, pitch: 0 },
    'a tow resets it'
  )
  // A heading that crosses half a turn is a small change, not a full spin.
  car.a = Math.PI - 0.01
  cruise(follow, car, 0, 3)
  car.a = -Math.PI + 0.01
  assert(Math.abs(follow(dt, car, 5).lag) < 0.05)
}
{
  const follow = chaseCamera(true)
  const car = { x: 0, z: 0, a: 0 }
  const calm = cruise(follow, car, 39, 2, 1)
  assert.deepEqual(
    calm,
    { lag: 0, gap: 0, fov: 64, pitch: 0 },
    'reduced motion keeps the camera still'
  )
}
{
  let gear = 0
  const climb = []
  for (let v = 0; v < 39; v += 0.1) {
    const next = gearbox.shift(gear, v)
    if (next !== gear) {
      climb.push(next)
      assert(gearbox.revs(next, v) < gearbox.revs(gear, v) - 700, 'the needle drops on a change up')
    }
    gear = next
  }
  assert.deepEqual(climb, [1, 2, 3, 4])
  // Hovering around a change point must not chatter between two gears.
  let changes = 0
  for (let i = 0; i < 200; i++) {
    const next = gearbox.shift(gear, 30 + Math.sin(i) * 0.8)
    if (next !== gear) changes++
    gear = next
  }
  assert(changes <= 1)
  for (let v = 39; v >= 0; v -= 0.1) gear = gearbox.shift(gear, v)
  assert.equal(gear, 0)
}
// Cumulative distances, as missionGPS.route fills them in.
function measured(points) {
  let d = 0
  return points.map((p, i) => {
    if (i) d += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z)
    return i ? { ...p, d } : p
  })
}
{
  const straight = measured([0, 20, 60, 100, 180, 300].map((d) => ({ x: 0, z: -d })))
  assert.equal(nextBend(straight), undefined)
  const corner = measured([
    { x: 0, z: 0 },
    { x: 0, z: -1 },
    { x: 0, z: -70 },
    { x: 80, z: -70 },
    { x: 200, z: -70 },
  ])
  const right = nextBend(corner)
  assert(right.turn > 1.2 && right.ahead === 70)
  // Ninety degrees to the left spread over nine small angles.
  const curve = [
    { x: 0, z: 0 },
    { x: 0, z: -1 },
  ]
  for (let i = 0; i <= 9; i++) {
    const a = (i * Math.PI) / 18
    curve.push({ x: -25 + 25 * Math.cos(a), z: -60 - 25 * Math.sin(a) })
  }
  curve.push({ x: -200, z: -85 })
  const left = nextBend(measured(curve))
  assert(left && left.turn < -0.65 && left.ahead >= 48 && left.ahead <= 66, JSON.stringify(left))
}
{
  const lost = detourWatch()
  const run = (route, pace, seconds) => {
    let said
    for (let t = 0; t < seconds; t += 0.11) said = lost(route, pace, 0.11)
    return said
  }
  assert.equal(run({ turn: 0.2 }, 15, 3), false)
  assert.equal(run({ turn: 3 }, 15, 0.5), false, 'a junction is not a detour')
  assert.equal(run({ turn: 0.1 }, 15, 1), false)
  assert.equal(run({ turn: -3 }, 0, 5), false, 'a parked car is not going the wrong way')
  assert.equal(run({ turn: -2.2, ahead: 60 }, 15, 5), false, 'a hairpin ahead is not a detour')
  assert.equal(run({ turn: 3 }, 15, 1.5), true)
  assert.equal(run({ turn: 1.6 }, 4, 1), true, 'it stays while the car is turning')
  assert.equal(run({ turn: 0.9 }, 4, 0.2), false)
}
{
  const { rideTalk, rideStars, rideLines, rideShocks } = require('../game/ride-talk.js')
  const calm = (talk, seconds, state) => {
    const said = []
    for (let t = 0; t < seconds; t += 0.11) {
      const line = talk(0.11, state(t / seconds))
      if (line) said.push(line)
    }
    return said
  }
  for (const client of rideLines.keys())
    assert.deepEqual(
      calm(rideTalk(client, 7), 60, (progress) => ({ progress, pace: 14, bumps: 7 })),
      rideLines[client],
      'a quiet ride has two lines, in order'
    )
  const talk = rideTalk(0, 0)
  assert.equal(talk(0.11, { progress: 0, pace: 9, bumps: 1 }), rideShocks[0])
  assert.equal(talk(0.11, { progress: 0, pace: 9, bumps: 2 }), null, 'one scare per scrape')
  assert.deepEqual([0, 1, 2, 5, 6, 40].map(rideStars), [3, 3, 2, 2, 1, 1])
}
console.log('Driving feel and guidance pass.')
