// The first real turn within 140 m. A curved street is drawn as many small
// angles, so compare the way in with the way out 30 m further on. Looking at
// one corner at a time called a 90-degree curve "straight ahead".
function nextBend(points) {
  const along = (d) => {
    const i = points.findIndex((p) => p.d >= d)
    if (i < 0) return points.at(-1)
    const a = points[i - 1],
      b = points[i],
      f = (d - (a.d || 0)) / Math.max(0.01, b.d - (a.d || 0))
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }
  }
  const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
  for (let i = 2; i < points.length - 1; i++) {
    const b = points[i]
    if (b.d > 140) break
    if (b.d < 14) continue
    const bend = bearing(b, along(b.d + 30)) - bearing(along(b.d - 12), b)
    const turn = Math.atan2(Math.sin(bend), Math.cos(bend))
    if (Math.abs(turn) > 0.65) return { turn, ahead: Math.round(b.d) }
  }
}
// Notices a driver who has gone past the stop or set off the wrong way.
// A junction or a three-point turn points the car backwards for a moment, so
// wait before speaking up, and stay until the car is clearly heading back.
function detourWatch() {
  let away = 0,
    lost = false
  return ({ turn, ahead }, pace, dt) => {
    // With a bend coming up, `turn` describes the bend instead of the heading.
    const angle = ahead ? 0 : Math.abs(turn)
    if (lost) lost = angle > 1.1
    else {
      away = angle > 2 && pace > 2 ? away + dt : 0
      lost = away > 0.9
    }
    if (lost) away = 0
    return lost
  }
}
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
    if (Math.abs(turn) < 0.35) return { points, length, turn, ...nextBend(points) }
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
if (typeof module === 'object') module.exports = { nextBend, detourWatch }
