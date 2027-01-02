// The street camera used to be bolted to the bumper, so 20 and 140 km/h looked
// the same. This one hangs back under power, closes in under braking, widens
// with speed and lets the car turn slightly ahead of it.
//
// `follow` returns offsets from the resting pose instead of a pose, because
// city.js still has to shorten the boom near walls.
const LENS = 64
function chaseCamera(still = false) {
  const pose = { lag: 0, gap: 0, fov: LENS, pitch: 0 }
  let x, z, a, before, push
  function settle(car, speed) {
    Object.assign(pose, { lag: 0, gap: 0, fov: LENS, pitch: 0 })
    ;({ x, z, a } = car)
    before = speed
    push = 0
  }
  return function follow(dt, car, speed) {
    if (still || !car) {
      pose.lag = pose.gap = pose.pitch = 0
      pose.fov = LENS
      x = undefined
      return pose
    }
    // Entering the car, a tow or a new mission starts from rest.
    if (!(Math.hypot(car.x - x, car.z - z) < 6)) settle(car, speed)
    if (!dt) return pose
    const near = (rate) => 1 - Math.exp(-dt * rate)
    const turned = Math.atan2(Math.sin(car.a - a), Math.cos(car.a - a))
    pose.lag = clamp(pose.lag + turned, -0.3, 0.3)
    pose.lag -= pose.lag * near(5.5)
    const pull = clamp((speed - before) / dt, -26, 13)
    push += (pull - push) * near(7)
    const pace = Math.min(1, Math.abs(speed) / 39)
    pose.gap += (pace * 0.9 + push * 0.055 - pose.gap) * near(4)
    pose.fov += (LENS + 13 * pace ** 1.4 - pose.fov) * near(3.2)
    // The nose lifts under power and dips under the brakes.
    pose.pitch = push * 0.0017
    ;({ x, z, a } = car)
    before = speed
    return pose
  }
}
if (typeof module === 'object') module.exports = { chaseCamera }
