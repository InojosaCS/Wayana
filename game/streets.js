const $ = (id) => document.getElementById(id),
  TAU = Math.PI * 2,
  hyp = Math.hypot,
  { sin, cos, atan2 } = Math
const sites = [
  ['Plaza del Hierro', -68, -23, 'Alta Vista'],
  ['Orinokia Mall', -1350, 437, 'Alta Vista'],
  ['Mercado de Unare', -3112, 2207, 'Unare'],
  ['CTE Cachamay', 3685, -1850, 'Cachamay'],
  ['Hospital Uyapar', -645, 1260, 'Alta Vista Sur'],
  ['Aeropuerto PZO', -3259, 1058, 'Unare'],
  ['Plaza Los Olivos', 1733, 1441, 'Los Olivos'],
  ['Parque Cachamay', 3650, -1470, 'Cachamay'],
  ['Terminal de pasajeros', -1890, 887, 'Unare'],
  ['Puente Caroní', 4280, -2695, 'Caroní'],
  ['El Guamo', -5737, 2346, 'district'],
  ['Plaza Monumental CVG', -805, 352, 'Alta Vista'],
  ['Salto La Llovizna', 5640, -1540, 'La Llovizna'],
  ['C.C. La Churuata', 762, 1090, 'Villa Asia'],
  ['Colegio Loyola Gumilla', 2028, -423, 'Los Saltos'],
  ['C.C. Costa América', 772, -970, 'Chilemex'],
  ['UCAB Guayana', 2033, -117, 'Los Saltos'],
  ['Centro Ítalo Venezolano', 2273, 1546, 'Los Olivos'],
]
const grid = new Map(),
  tile = 160
function bounds(p) {
  let a = 1e6,
    b = a,
    c = -a,
    d = c
  for (let j = 0; j < p.length; j += 2) {
    a = Math.min(a, p[j])
    b = Math.min(b, p[j + 1])
    c = Math.max(c, p[j])
    d = Math.max(d, p[j + 1])
  }
  return [a, b, c, d]
}
function index(item, p, kind, pad = 0) {
  const [a, b, c, d] = bounds(p)
  item.b = [a, b, c, d]
  for (let x = Math.floor((a - pad) / tile); x <= Math.floor((c + pad) / tile); x++)
    for (let y = Math.floor((b - pad) / tile); y <= Math.floor((d + pad) / tile); y++) {
      let k = x * 10000 + y
      if (!grid.has(k)) grid.set(k, [[], [], [], []])
      grid.get(k)[kind].push(item)
    }
}
// Index local pickup lanes for driving and parking without feeding them
// to the city traffic generator. The campus batch paints the pavement.
for (const lane of [
  [-728.133, -373.662, -708.371, -380.765, -667.449, -266.894],
  [-681.315, -305.478, -654.965, -314.948],
])
  index(['', 6.4, 0, lane], lane, 0, 8)
city.roads.forEach((r) => index(r, r[3], 0, r[1] / 2 + 5))
// The automatic footprint layer classified the aluminum Christmas tree as a
// house. The Ferrominera grandstand also has open space under its roof.
// Keep source indices stable but use each object's custom collider.
const treeFootprint = city.blocks.find((b) => b[2][0] === 531.7 && b[2][1] === -273.3)
// Open paths at the CVG monument and the metal tree have no building roof.
// Keep these records in the source inventory and out of the solid-wall grid.
const openPlazaObjects = new Set([treeFootprint, city.blocks[48], city.blocks[49], city.blocks[50]])
// Set back the mapped front of the Calle B outbuilding to the curb.
// Apply before indexing so the rendered facade and collisions stay aligned.
const calleBFront = city.blocks.find((b) => b[2][0] === 1421.4 && b[2][1] === -241.8)
if (calleBFront) {
  calleBFront[2] = [
    1424.1, -242.6, 1429.8, -244.4, 1430.4, -239.6, 1428.4, -237.9, 1425.8, -237.3, 1424.1, -242.6,
  ]
}
city.blocks.forEach((b) => {
  if (openPlazaObjects.has(b) || b === city.blocks[0]) b.b = bounds(b[2])
  else index(b, b[2], 1, 1)
})
city.areas.forEach((a) => index(a, a[1], 2))
city.water.forEach((w) => index(w, w[0], 3))
function cell(x, z) {
  return grid.get(Math.floor(x / tile) * 10000 + Math.floor(z / tile)) || [[], [], [], []]
}
function near(x, z, r) {
  if (r > 3400) return [city.roads, city.blocks, city.areas, city.water]
  let sets = [new Set(), new Set(), new Set(), new Set()]
  for (let i = Math.floor((x - r) / tile); i <= Math.floor((x + r) / tile); i++)
    for (let j = Math.floor((z - r) / tile); j <= Math.floor((z + r) / tile); j++) {
      let data = grid.get(i * 10000 + j)
      if (data) data.forEach((list, k) => list.forEach((a) => sets[k].add(a)))
    }
  return sets.map((s) => Array.from(s))
}
function inside(x, z, p) {
  let hit = false
  for (let j = 0, k = p.length - 2; j < p.length; k = j, j += 2) {
    if (
      p[j + 1] > z != p[k + 1] > z &&
      x < ((p[k] - p[j]) * (z - p[j + 1])) / (p[k + 1] - p[j + 1]) + p[j]
    )
      hit = !hit
  }
  return hit
}
function touches(x, z, b, r = 0) {
  return x >= b[0] - r && z >= b[1] - r && x <= b[2] + r && z <= b[3] + r
}
// The campaign covers a subset of the survey. Keep city.bounds and the
// collision grid intact so older comparison cameras can still be rendered.
// Rings are oriented with the playable side to the left in (east, south).
// The western shoulder retains the shops and clubs around Curagua. The
// south edge follows the north side of Santa Rosa and Mini Fincas.
// Keep the two bridge viewpoints and La Llovizna on this side of the
// Caroní. Neither bridge extends the campaign onto the San Félix bank.
const playPerimeter = [
  -4460, -800, -2770, -2110, -2140, -3430, -370, -5050, 1120, -5400, 2150, -4890, 2460, -3430, 3320,
  -3030, 4610, -3110, 5170, -2770, 7060, -2620, 7330, -980, 6740, -280, 4150, 1520, 2700, 2860, 1100,
  3710, -935, 3760, -2640, 3680, -3550, 3680, -3970, 3910, -4950, 3910, -6340, 3100, -6270, 2190,
  -5590, 1720, -5300, 1430, -4630, 300,
]
const playBounds = bounds(playPerimeter)
function inPlayArea(x, z) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    touches(x, z, playBounds) &&
    inside(x, z, playPerimeter)
  )
}

// A continuous push against the edge should emit only one occasional toast.
let nextEdgeNotice = 0
function stepBlocked(x, z, radius) {
  if (inPlayArea(x, z)) return obstructed(x, z, radius)
  const now = Date.now()
  if (now >= nextEdgeNotice) {
    nextEdgeNotice = now + 3500
    notice('Edge of the playable area')
  }
  return true
}

function roadAt(x, z, roads = cell(x, z)[0], min = 0, requireName = false) {
  let best = { d: Infinity, w: 0, name: '' }
  for (let [name, w, bridge, p, direction] of roads) {
    if (w < min || (requireName && !name)) continue
    for (let j = 2; j < p.length; j += 2) {
      let u = p[j - 2],
        v = p[j - 1],
        dx = p[j] - u,
        dz = p[j + 1] - v,
        t = clamp(((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      u += dx * t
      v += dz * t
      let d = (u - x) ** 2 + (v - z) ** 2
      if (d < best.d)
        best = {
          d,
          w,
          name,
          x: u,
          z: v,
          a: atan2(dx, -dz) + (direction === -1 ? Math.PI : 0),
          bridge,
        }
    }
  }
  best.d = Math.sqrt(best.d)
  return best
}
// Use the two mapped spans directly. Heights are a visual estimate from
// the riverbank, shared by rendering, movement and the trailing camera.
const caroniDecks = city.roads
  .filter(([name, , bridge]) => bridge && name === 'Puente Caroní')
  .map(([, , , [x, z, u, v]]) => {
    const len = hyp(u - x, v - z)
    return { x: (x + u) / 2, z: (z + v) / 2, len, dx: (u - x) / len, dz: (v - z) / len }
  })
function deckProfile(t, len) {
  const k = clamp((len / 2 - Math.abs(t)) / 150, 0, 1)
  return 0.055 + 9.25 * k * k * (3 - 2 * k)
}
function bridgeRise(x, z, onFoot = false) {
  if (x < 4204 || x > 4290 || z < -3216 || z > -2684) return 0
  for (const span of caroniDecks) {
    const u = x - span.x,
      v = z - span.z
    const lateral = Math.abs(u * span.dz - v * span.dx)
    if (lateral > 7.4) continue
    const t = u * span.dx + v * span.dz
    if (Math.abs(t) <= span.len / 2 + 0.001)
      return deckProfile(t, span.len) + (onFoot && lateral > 5.22 ? 0.17 : 0)
  }
  return 0
}
// Local +Z points toward the rear axle. Use the change in road height
// between the two axles for the vehicle and its contact shadow.
function bridgePitch(x, z, yaw) {
  const dx = sin(yaw),
    dz = cos(yaw)
  return Math.atan((bridgeRise(x - dx, z - dz) - bridgeRise(x + dx, z + dz)) / 2)
}
function roadHeight(x, z) {
  return bridgeRise(x, z) || loyolaRise(x, z)
}
// A covered courtyard inside the mapped roof. Keep vehicles outside.
function iberoPassage(x, z, r) {
  if (r > 0.65) return false
  const a = x + 602,
    b = z + 268.1
  const u = Math.abs(a * cos(0.345) - b * sin(0.345)),
    v = a * sin(0.345) + b * cos(0.345)
  if (Math.abs(u - 5) < 0.625 + r && Math.abs(v + 17) < 3.4 + r) return false
  return (u < 2.78 - r && v > -25.9 + r) || (u < 7.98 - r && v < -7.2 - r && v > -25.9 + r)
}
function blocked(x, z, r = 0) {
  let [a, b, , w] = cell(x, z)
  if (x < city.bounds[0] || z < city.bounds[1] || x > city.bounds[2] || z > city.bounds[3])
    return true
  if (
    w.some(
      (w) => touches(x, z, w.b) && inside(x, z, w[0]) && !w.slice(1).some((p) => inside(x, z, p))
    )
  ) {
    let rd = roadAt(x, z, a)
    if (rd.d > rd.w * 0.6) return true
  }
  return b.some(
    (b) =>
      touches(x, z, b.b, r) &&
      !(b === city.blocks[25652] && iberoPassage(x, z, r)) &&
      (inside(x, z, b[2]) ||
        (r &&
          (inside(x + r, z, b[2]) ||
            inside(x - r, z, b[2]) ||
            inside(x, z + r, b[2]) ||
            inside(x, z - r, b[2]))))
  )
}
// Intersect the shoulder camera arm with the mapped walls. Query at most
// four grid cells. A continuous distance avoids steps as the player turns.
// The extra length catches shop canopies extending past the footprint.
function walkingRadius(p, sx, sz) {
  const reach = 5.12,
    gallery = 2.88,
    span = reach + gallery
  const x = p.x,
    z = p.z,
    endX = x - sx * span,
    endZ = z - sz * span
  const left = Math.min(x, endX),
    right = Math.max(x, endX)
  const top = Math.min(z, endZ),
    bottom = Math.max(z, endZ)
  let radius = reach
  for (let i = Math.floor(left / tile); i <= Math.floor(right / tile); i++) {
    for (let j = Math.floor(top / tile); j <= Math.floor(bottom / tile); j++) {
      const entry = grid.get(i * 10000 + j)
      if (!entry) continue
      for (const block of entry[1]) {
        const bounds = block.b
        if (bounds[0] > right || bounds[2] < left || bounds[1] > bottom || bounds[3] < top) continue
        const site = facadeSites.get(block)
        const clearance =
          site === 38 || site === 39 ? gallery : site && shopArcades.has(site) ? 1.62 : 1.1
        const ring = block[2]
        for (let k = 2; k < ring.length; k += 2) {
          const ax = ring[k - 2] - x,
            az = ring[k - 1] - z
          const dx = ring[k] - ring[k - 2],
            dz = ring[k + 1] - ring[k - 1]
          const det = sz * dx - sx * dz
          if (Math.abs(det) < 1e-8) continue
          const distance = (ax * dz - az * dx) / det
          if (distance < 0 || distance >= radius + clearance) continue
          const along = (az * sx - ax * sz) / det
          if (along >= 0 && along <= 1) radius = Math.max(0.55, distance - clearance)
        }
      }
    }
  }
  return radius
}
const player = { x: -65, z: -24, a: 1.23 },
  car = { x: -61, z: -27.95, a: -1.915 },
  keys = {}
let hoodView = false
let eyeLevel = false,
  viewPitch = 0
let driving = false,
  speed = 0,
  walkTime = 0,
  viewYaw = 0,
  destination = 0,
  road = '',
  at = 0,
  dist = 0,
  moving = false,
  scene3d = null,
  full = false,
  zoomLevel = 0.062,
  centerX = -900,
  centerZ = -900
let customPoint = null
// Trunks are registered as the street scene plants them. Crowns stay passable.
const trunks = new Map(),
  trunkKey = (i, j) => i * 100000 + j
function addTrunk(x, z, h) {
  // Hedges and saplings give way, and nothing may close a mapped lane.
  if (h < 3 || inLane(x, z, 0.2)) return
  const key = trunkKey(Math.floor(x / 8), Math.floor(z / 8))
  if (!trunks.has(key)) trunks.set(key, [])
  const list = trunks.get(key)
  if (!list.some((t) => hyp(t.x - x, t.z - z) < 0.1))
    list.push({ x, z, r: clamp(h * 0.024, 0.16, 0.36) })
}
// Contact counts only on the way in, so nobody is trapped beside a tree.
function trunkHit(x, z, r, fromX, fromZ) {
  const i = Math.floor(x / 8),
    j = Math.floor(z / 8)
  for (let u = i - 1; u <= i + 1; u++)
    for (let v = j - 1; v <= j + 1; v++)
      for (const t of trunks.get(trunkKey(u, v)) || []) {
        const d = hyp(x - t.x, z - t.z)
        if (d < r + t.r && d < hyp(fromX - t.x, fromZ - t.z)) return t
      }
  return null
}
function waypoint() {
  if (destination === -3) return [null, target().x, target().z]
  if (destination === -2 && customPoint) return customPoint
  return destination === -1 ? [null, car.x, car.z] : sites[destination] || sites[0]
}
const target = () => (driving ? car : player)
function nearest(x, z) {
  let id = 0,
    min = Infinity
  sites.forEach((s, i) => {
    let d = hyp(x - s[1], z - s[2])
    if (d < min) {
      min = d
      id = i
    }
  })
  return id
}
function stop() {
  speed = wheel = slip = stick.x = stick.y = 0
  moving = false
  for (let k in keys) delete keys[k]
}
function drive() {
  hoodView = false
  if (driving) {
    for (let a of [car.a - 1.57, car.a + 1.57, car.a + 3.14, car.a]) {
      let x = car.x + sin(a) * 2.6,
        z = car.z - cos(a) * 2.6
      if (inPlayArea(x, z) && !obstructed(x, z, 0.25)) {
        Object.assign(player, { x, z, a: car.a })
        driving = false
        break
      }
    }
  } else if (hyp(player.x - car.x, player.z - car.z) < 6) driving = true
  else {
    destination = -1
    notice(
      touchUI
        ? 'Your car is marked on the map.'
        : 'Your car is marked on the map. Press R to call it.'
    )
  }
  stop()
  viewYaw = 0
  updateHud()
}
// The same area policy applies to both the requested location and a
// snapped parking position. Survey checks can pass the full map instead.
function arrivalRoad(x, z, allowed = inPlayArea) {
  if (!allowed(x, z)) return null
  // The UCAB campus drives are mapped as 4.8 m service roads. Rejecting
  // them would leave a visitor at the perimeter, up to 300 m from the courts.
  const minWidth =
    touches(x, z, grounds.ucab.bounds, 4) &&
    (inside(x, z, grounds.ucab.outline) || hyp(x - 1911, z - 93) <= 4)
      ? 4.8
      : 5.4
  const roads = near(x, z, 1250)[0]
  const r = roadAt(x, z, roads, minWidth)
  if (!isFinite(r.d) || r.d > 1250) return null
  if (allowed(r.x, r.z) && !obstructed(r.x, r.z, 1)) return r
  // For a gate or a building crossing a road, walk out along the road in both directions.
  for (let offset = 3; offset < 90; offset += 3) {
    for (const sign of [-1, 1]) {
      const probe = roadAt(
        r.x + offset * sign * sin(r.a),
        r.z - offset * sign * cos(r.a),
        roads,
        minWidth
      )
      if (probe.d < 5 && allowed(probe.x, probe.z) && !obstructed(probe.x, probe.z, 1)) return probe
    }
  }
  // At the boundary a closer road can be on the other side of the
  // industrial estate. Find the next legal approach in the same query.
  if (!allowed(r.x, r.z)) {
    let closest = null
    for (const segment of roads) {
      if (segment[1] < minWidth) continue
      const candidate = roadAt(x, z, [segment])
      if (
        candidate.d <= 1250 &&
        (!closest || candidate.d < closest.d) &&
        allowed(candidate.x, candidate.z) &&
        !obstructed(candidate.x, candidate.z, 1)
      )
        closest = candidate
    }
    return closest
  }
  return null
}
function relocate(x, z, arrive = false) {
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  let r = arrivalRoad(x, z)
  if (!r) return notice('No road nearby')
  if (!arrive && r.d > 5) {
    // Off-road recovery when called from a park or the riverbank.
    let found = false
    for (let a = 0; a < TAU; a += 0.4) {
      let u = x + 3.2 * sin(a),
        v = z + 3.2 * cos(a)
      if (inPlayArea(u, v) && !obstructed(u, v, 1)) {
        r.x = u
        r.z = v
        r.a = player.a
        found = true
        break
      }
    }
    if (!found) return notice('Move to an open spot to call your car.')
  }
  Object.assign(car, { x: r.x, z: r.z, a: r.a })
  if (arrive) {
    Object.assign(player, car)
    driving = true
    showMap(false)
  }
  stop()
  viewYaw = 0
  updateHud()
}
function obstructed(x, z, radius) {
  return (
    blocked(x, z, radius) ||
    loyolaBarrier(x, z, radius) ||
    navidadBarrier(x, z, radius) ||
    villaBarrier(x, z, radius) ||
    plazaArtBarrier(x, z, radius) ||
    recreationBarrier(x, z, radius) ||
    facilitiesBarrier(x, z, radius) ||
    campusBarrier(x, z, radius) ||
    streetBarrier(x, z, radius) ||
    groundsBlock(x, z, radius) ||
    parkedAt(x, z, radius)
  )
}
// Analogue input from the round pad: x steers and y is throttle or reverse.
const stick = { x: 0, y: 0 }
// `slip` is how far the tail hangs out while the handbrake is on. Only the body
// shows it: the collision circles keep following the direction of travel.
let wheel = 0,
  slip = 0,
  throttle = 0,
  offRoad = false,
  lastScrape = -10
// Three circles cover the body, so the bonnet stops at a wall and not only the
// middle of the car. An end that is already touching something may leave it.
function carBlocked(x, z, a) {
  if (stepBlocked(x, z, 0.99)) return true
  for (const k of [-1.32, 0, 1.32]) {
    const u = x + sin(a) * k,
      v = z - cos(a) * k
    if (trunkHit(u, v, 0.86, car.x + sin(car.a) * k, car.z - cos(car.a) * k)) return true
  }
  for (const k of [-1.32, 1.32])
    if (
      obstructed(x + sin(a) * k, z - cos(a) * k, 0.78) &&
      !obstructed(car.x + sin(car.a) * k, car.z - cos(car.a) * k, 0.78)
    )
      return true
  return !!carHit(x, z, a)
}
function carHit(x, z, a) {
  if (typeof traffic === 'undefined') return null
  for (const k of [-1.32, 0, 1.32]) {
    const other = traffic.hit(
      x + sin(a) * k,
      z - cos(a) * k,
      0.94,
      car.x + sin(car.a) * k,
      car.z - cos(car.a) * k
    )
    if (other) return other
  }
  return null
}
function scrape(strength, keep) {
  if (typeof elapsed === 'undefined' || elapsed - lastScrape < 0.5) return
  lastScrape = elapsed
  if (typeof carAudio !== 'undefined') carAudio.thud(strength)
  streetLife.impact(elapsed, strength, keep)
}
function moveCar(dt, heading) {
  const gone = speed * dt
  const at = (h, d) => [car.x + sin(h) * d, car.z - cos(h) * d]
  const accept = (x, z, a) => {
    if (carBlocked(x, z, a)) return false
    Object.assign(car, { x, z, a })
    walkTime += Math.abs(gone)
    return true
  }
  if (accept(...at(heading, gone), heading)) return
  // The tail or nose may be what touches. Straighten up and carry on.
  if (heading !== car.a && accept(...at(car.a, gone), car.a)) return
  // The player's car is the heavy one: it shoulders traffic out of the way
  // and keeps most of its speed. A bus costs more.
  const ahead = at(heading, gone)
  for (let i = 0; i < 4; i++) {
    const other = carHit(...ahead, heading)
    if (!other) break
    if (Math.abs(speed) > 4) scrape(0.2, other.bus ? 0.8 : 0.93)
    if (!traffic.ram(other, ...ahead, heading, speed)) break
    speed *= Math.exp(-dt * (other.bus ? 1.6 : 0.5))
  }
  if (accept(...ahead, heading)) return
  // Slide along a wall or a car, losing speed with the angle of the hit.
  for (const bend of [0.25, 0.5, 0.8, 1.1])
    for (const side of [-1, 1]) {
      const turn = side * bend
      const [x, z] = at(car.a + turn, gone * cos(bend))
      const eased = car.a + side * Math.sign(speed) * Math.min(bend, dt * 1.7)
      if (accept(x, z, eased) || accept(x, z, car.a)) {
        if (Math.abs(speed) > 5) scrape(0.12)
        speed *= Math.exp(-dt * (0.8 + 5 * bend))
        return
      }
    }
  if (Math.abs(speed) > 3) scrape(0.24)
  speed = Math.abs(speed) > 3 ? -Math.sign(speed) * clamp(Math.abs(speed) * 0.16, 0.6, 2.4) : 0
}
function tick(dt) {
  const p = target(),
    k = keys,
    forward = clamp(
      Number(!!(k.KeyW || k.ArrowUp)) - Number(!!(k.KeyS || k.ArrowDown)) + stick.y,
      -1,
      1
    ),
    steer = clamp(
      Number(!!(k.KeyD || k.ArrowRight)) - Number(!!(k.KeyA || k.ArrowLeft)) + stick.x,
      -1,
      1
    )
  if (driving) {
    const r = roadAt(p.x, p.z)
    offRoad = r.d > r.w * 0.6 || r.w < 4
    throttle = forward
    const v = Math.abs(speed),
      sliding = k.Space && v > 7 && Math.abs(wheel) > 0.4
    // Strong at low speed and gentler near the top. The pedal brakes first
    // when it points against the direction of travel.
    speed += dt * forward * (forward * speed < 0 ? 22 : 13 - v * 0.09)
    speed =
      Math.sign(speed) *
      Math.max(
        0,
        Math.abs(speed) -
          dt * (sliding ? 15 : k.Space ? 32 : offRoad && v > 21 ? 14 : forward ? 0.35 : 3.6)
      )
    speed = clamp(speed, -9, 39)
    // The front wheels take a moment to turn and return faster than they lock.
    // Grip then limits how tightly the car can turn at speed.
    const rate = Math.abs(steer) < Math.abs(wheel) || steer * wheel < 0 ? 11 : 6.5
    wheel += clamp(steer - wheel, -dt * rate, dt * rate)
    const pace = Math.abs(speed)
    // The handbrake lets the tail swing, which turns in tighter.
    const loose = k.Space && pace > 7
    slip += ((loose ? wheel * 0.42 : 0) - slip) * (1 - Math.exp(-dt * (loose ? 7 : 5)))
    const tight = pace * 0.38,
      grip = (loose ? 27 : 18) / Math.max(1, pace)
    const heading =
      p.a + (wheel * dt * Math.sign(speed) * tight * grip) / Math.max(0.01, hyp(tight, grip))
    moving = !!speed
    if (moving) moveCar(dt, heading)
  } else {
    p.a += steer * dt * 2.45
    speed = forward * (k.ShiftLeft || k.ShiftRight ? 7.6 : 3.6)
    moving = !!speed
    if (moving) {
      const dx = sin(p.a) * speed * dt,
        dz = -cos(p.a) * speed * dt
      const stopped = (x, z) =>
        stepBlocked(x, z, 0.27) ||
        trunkHit(x, z, 0.27, p.x, p.z) ||
        (typeof traffic !== 'undefined' && traffic.hit(x, z, 0.27, p.x, p.z))
      if (!stopped(p.x + dx, p.z + dz)) {
        p.x += dx
        p.z += dz
        walkTime += Math.abs(speed) * dt
      } else if (!stopped(p.x + dx, p.z)) p.x += dx
      else if (!stopped(p.x, p.z + dz)) p.z += dz
      else speed = 0
    }
  }
  if ((forward || steer) && !drag) viewYaw *= Math.exp(-dt * 6)
}
function path(c, p) {
  c.moveTo(p[0], p[1])
  for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1])
}
function paint(c, items, s, real = false) {
  let [roads, blocks, areas, water] = items
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (let [k, p] of real
    ? [...areas].sort((a, b) => Number(a[0] === 3) - Number(b[0] === 3))
    : areas) {
    if (!real && s < 0.3 && k > 2) continue
    c.fillStyle = (
      real
        ? ['', '#709149', '#568545', '#656569', '#a49f89', '#b1ac91']
        : ['', '#b0e1b6', '#87cda9', '#dfe2e6', '#e1e1de', '#f1efeb']
    )[k]
    c.beginPath()
    path(c, p)
    c.fill()
  }
  if (real) {
    pave(c)
    commercialPaving(c, blocks)
  }
  // The Caroní runs dark with tannins, even at noon.
  c.fillStyle = real ? '#2b4f63' : '#8ecdfb'
  for (let w of water) {
    c.beginPath()
    for (let p of w) path(c, p)
    c.fill('evenodd')
  }
  if (!real && s > 0.24) {
    c.fillStyle = '#c9c5bf'
    c.beginPath()
    for (let b of blocks) path(c, b[2])
    c.fill('evenodd')
  }
  for (let pass = real ? 0 : 1; pass < 2; pass++) {
    for (let [n, w, b, p] of roads) {
      if (real && b && n === 'Puente Caroní') continue
      if (!real && ((s < 0.045 && w < 7) || (s < 0.14 && w < 5) || (s < 0.35 && w < 4))) continue

      c.beginPath()
      path(c, p)
      if (pass === 0) {
        c.strokeStyle = n === 'Autopista Guayana' && !b ? '#8d8b53' : '#b9b4a3'
        c.lineWidth = w + 2.9
      }
      if (pass === 1) {
        c.strokeStyle = real
          ? w < 4
            ? '#ded1b6'
            : '#484949'
          : w >= 9
            ? '#ffce76'
            : w >= 7
              ? '#fff'
              : '#fbfbfb'
        c.lineWidth = Math.max(w, (w >= 9 ? 2.4 : 1) / s)
      }

      c.stroke()
    }
  }
  c.setLineDash([])
}
const metric = (d) => (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m')
function drawRadar(canvas, x, z, s) {
  let c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  c.resetTransform()
  c.fillStyle = '#edf0ec'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2, h / 2)
  c.rotate(-target().a)
  c.scale(s, s)
  c.translate(-x, -z)
  paint(c, near(x, z, hyp(w, h) / 2 / s), s)
  // Show the same boundary on the street radar, behind the waypoint.
  c.beginPath()
  path(c, playPerimeter)
  c.closePath()
  c.lineWidth = 1.5 / s
  c.strokeStyle = '#193b60aa'
  c.stroke()
  const [, gx, gz] = waypoint()
  if (destination !== -3) {
    c.strokeStyle = '#3172cf'
    c.lineWidth = 2.8 / s
    c.setLineDash([7 / s, 6 / s])
    c.beginPath()
    c.moveTo(target().x, target().z)
    c.lineTo(gx, gz)
    c.stroke()
    c.setLineDash([])
    c.fillStyle = '#e04544'
    c.strokeStyle = '#fff'
    c.lineWidth = 2 / s
    c.beginPath()
    c.arc(gx, gz, 7 / s, 0, TAU)
    c.fill()
    c.stroke()
  }
  if (!driving) {
    c.save()
    c.translate(car.x, car.z)
    c.rotate(car.a)
    c.fillStyle = '#ffb42c'
    c.strokeStyle = '#142431'
    c.lineWidth = 1.5 / s
    c.fillRect(-5 / s, -9 / s, 10 / s, 18 / s)
    c.strokeRect(-5 / s, -9 / s, 10 / s, 18 / s)
    c.restore()
  }
  let p = target()
  c.translate(p.x, p.z)
  c.rotate(p.a)
  c.scale(1 / s, 1 / s)
  c.beginPath()
  path(c, [0, -15, 11, 12, 0, 7, -11, 12, 0, -15])
  c.fillStyle = '#216df3'
  c.strokeStyle = '#fff'
  c.lineWidth = 2
  c.fill()
  c.stroke()
  c.restore()
}

// Test every overlapping carriageway, including wider roads whose center
// line is farther away. Narrow footpaths do not consume a vehicle lane.
function inLane(x, z, pad = 0, source = null, segment = -1) {
  for (const [, w, bridge, p] of cell(x, z)[0]) {
    if (w < 4 || bridge) continue
    const r = w / 2 + pad
    for (let i = 2; i < p.length; i += 2) {
      if (p === source && i === segment) continue
      const u = p[i - 2],
        v = p[i - 1],
        dx = p[i] - u,
        dz = p[i + 1] - v
      const t = clamp(((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      if ((x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < r * r) return true
    }
  }
  return false
}
function curbSpans(p, i, edge, lo, hi) {
  const x = p[i - 2],
    z = p[i - 1],
    len = hyp(p[i] - x, p[i + 1] - z)
  const dx = (p[i] - x) / len,
    dz = (p[i + 1] - z) / len
  const spans = []
  let start
  for (let t = lo; t <= hi; t = Math.min(hi, t + 1)) {
    const clear = !inLane(x + t * dx - edge * dz, z + t * dz + edge * dx, 0.85, p, i)
    if (clear && start === undefined) start = t
    if (!clear || t === hi) {
      const end = clear ? t : t - 1
      if (start !== undefined && end - start > 1) spans.push([start, end])
      start = undefined
    }
    if (t === hi) break
  }
  return spans
}
