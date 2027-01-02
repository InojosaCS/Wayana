// Vehicles near the player. Each one follows a lane through the road graph,
// keeps its distance, takes turns at junctions and brakes for the player.
// The aerial map still uses sampleFlow, where a car is only a few pixels long.
const traffic = (() => {
  const REACH = 172,
    LIMIT = 46
  let nodes = null
  const bins = new Map()
  const binKey = (i, j) => i * 10000 + j
  function eachBin(x, z, u, v, pad, visit) {
    for (
      let i = Math.floor((Math.min(x, u) - pad) / 64);
      i <= Math.floor((Math.max(x, u) + pad) / 64);
      i++
    )
      for (
        let j = Math.floor((Math.min(z, v) - pad) / 64);
        j <= Math.floor((Math.max(z, v) + pad) / 64);
        j++
      )
        visit(binKey(i, j))
  }
  // Build the graph once. A side street often ends on the middle of a block
  // without a shared vertex, so split that block at the nearby endpoint.
  function survey() {
    nodes = new Map()
    const ends = new Map()
    const usable = ([, w]) => w >= 5.8 && w < 18
    function node(x, z) {
      const id = x + ',' + z
      let n = nodes.get(id)
      if (!n) nodes.set(id, (n = { x, z, out: [], arms: 0, half: 0, box: null }))
      return n
    }
    for (const road of city.roads) {
      if (!usable(road) || road[2]) continue
      const p = road[3]
      for (const i of [0, p.length - 2])
        eachBin(p[i], p[i + 1], p[i], p[i + 1], 0, (k) => {
          if (!ends.has(k)) ends.set(k, new Set())
          ends.get(k).add(node(p[i], p[i + 1]))
        })
    }
    // A few mapped streets cross without a shared vertex as well.
    const pieces = new Map()
    for (const road of city.roads) {
      if (!usable(road) || road[2]) continue
      const p = road[3]
      for (let i = 2; i < p.length; i += 2) {
        const piece = [p[i - 2], p[i - 1], p[i], p[i + 1]]
        eachBin(...piece, 0, (k) => {
          if (!pieces.has(k)) pieces.set(k, [])
          pieces.get(k).push(piece)
        })
      }
    }
    function crossings(a, b, cuts) {
      const dx = b.x - a.x,
        dz = b.z - a.z
      eachBin(a.x, a.z, b.x, b.z, 0, (k) => {
        for (const [x, z, u, v] of pieces.get(k) || []) {
          const ex = u - x,
            ez = v - z
          const det = dx * ez - dz * ex
          if (Math.abs(det) < 1e-6) continue
          const t = ((x - a.x) * ez - (z - a.z) * ex) / det,
            q = ((x - a.x) * dz - (z - a.z) * dx) / det
          if (t <= 0 || t >= 1 || q <= 0 || q >= 1) continue
          // Round so that both streets arrive at the very same node. Use
          // an existing vertex where there is one beside the crossing.
          const cx = Math.round((a.x + t * dx) * 10) / 10,
            cz = Math.round((a.z + t * dz) * 10) / 10
          const near = (m, n) => hyp(m - cx, n - cz) < 2.6
          if (near(a.x, a.z) || near(b.x, b.z)) continue
          const shared = near(x, z) ? node(x, z) : near(u, v) ? node(u, v) : node(cx, cz)
          cuts.set(shared, t)
        }
      })
    }
    function join(a, b, w, direction, motorway, quiet) {
      const len = hyp(b.x - a.x, b.z - a.z)
      if (len < 0.05) return
      const pair = []
      for (const [from, to, sign] of [
        [a, b, 1],
        [b, a, -1],
      ]) {
        from.arms++
        from.half = Math.max(from.half, w / 2)
        if (direction && direction !== sign) continue
        const link = { from, to, len, w, motorway, quiet, oneWay: !!direction }
        link.dx = (to.x - from.x) / len
        link.dz = (to.z - from.z) / len
        from.out.push(link)
        pair.push(link)
      }
      if (pair.length === 2) {
        pair[0].back = pair[1]
        pair[1].back = pair[0]
      }
      for (const link of pair)
        eachBin(a.x, a.z, b.x, b.z, 0, (k) => {
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(link)
        })
    }
    for (const road of city.roads) {
      if (!usable(road)) continue
      const [name, w, bridge, p, direction] = road
      const motorway = name === 'Autopista Guayana'
      const quiet =
        !motorway &&
        !commercialDistrict(p[0], p[1]) &&
        (w < 9 || Math.abs(p[0]) > 1100 || Math.abs(p[1]) > 700)
      for (let i = 2; i < p.length; i += 2) {
        const a = node(p[i - 2], p[i - 1]),
          b = node(p[i], p[i + 1])
        const dx = b.x - a.x,
          dz = b.z - a.z,
          l2 = dx * dx + dz * dz
        if (!l2) continue
        const cuts = new Map()
        if (!bridge)
          eachBin(a.x, a.z, b.x, b.z, 3, (k) => {
            for (const n of ends.get(k) || []) {
              if (n === a || n === b) continue
              const t = ((n.x - a.x) * dx + (n.z - a.z) * dz) / l2
              if (t > 0 && t < 1 && hyp(n.x - a.x - t * dx, n.z - a.z - t * dz) < 2.6) cuts.set(n, t)
            }
          })
        if (!bridge) crossings(a, b, cuts)
        let head = a
        for (const [n] of [...cuts].sort((u, v) => u[1] - v[1])) {
          join(head, n, w, direction, motorway, quiet)
          head = n
        }
        join(head, b, w, direction, motorway, quiet)
      }
    }
  }
  // A divided avenue meets a cross street at two or four nodes a few metres
  // apart. Only one conflicting movement may use the whole group at a time.
  function groupJunctions() {
    const cells = new Map()
    for (const n of nodes.values()) {
      if (n.arms < 3) continue
      n.box = { x: n.x, z: n.z, claims: new Map() }
      eachBin(n.x, n.z, n.x, n.z, 14, (k) => {
        for (const m of cells.get(k) || []) {
          if (m.box === n.box || hyp(m.x - n.x, m.z - n.z) > 5 + n.half + m.half) continue
          // Do not let a chain of close corners freeze an entire street.
          if (hyp(m.box.x - n.x, m.box.z - n.z) < 24) n.box = m.box
        }
      })
      const k = binKey(Math.floor(n.x / 64), Math.floor(n.z / 64))
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(n)
    }
  }
  function linksNear(x, z, r) {
    if (!nodes) {
      survey()
      groupJunctions()
    }
    const found = new Set()
    eachBin(x, z, x, z, r, (k) => {
      for (const link of bins.get(k) || []) found.add(link)
    })
    return [...found]
  }

  let seed = 20261230
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  let serial = 1
  const agents = []

  // Offset to the right of travel. One-way roads carry two or four lanes.
  function laneOffset(link, lane) {
    if (link.motorway) return 1.88
    if (!link.oneWay) return link.w * 0.23
    if (link.w >= 13) return link.w * [0.125, -0.125, 0.375, -0.375][lane]
    return link.w * (lane % 2 ? -0.23 : 0.23)
  }
  function chooseNext(link) {
    const ways = link.to.out.filter((o) => o !== link.back)
    let total = 0
    const weights = ways.map((o) => {
      const c = o.dx * link.dx + o.dz * link.dz
      const weight =
        c < -0.8 ? 0.001 : Math.exp(2.4 * c) * (o.w >= 7 ? 1 : 0.12) * (o.motorway ? 0.4 : 1)
      total += weight
      return weight
    })
    if (!ways.length) return link.back
    let r = random() * total
    for (let i = 0; i < ways.length; i++) if ((r -= weights[i]) <= 0) return ways[i]
    return ways.at(-1)
  }
  function addPoint(agent, x, z) {
    const path = agent.path,
      last = path.at(-1)
    if (!last) return path.push({ x, z, s: 0, h: 0 })
    const d = hyp(x - last.x, z - last.z)
    if (d < 0.03) return
    const h = atan2(x - last.x, last.z - z)
    if (path.length === 1) last.h = h
    path.push({ x, z, s: last.s + d, h })
  }
  // Continue the path to the end of its link and round the corner beyond it.
  function extend(agent) {
    const link = agent.link,
      n = link.to
    const next = chooseNext(link)
    if (!next) return false
    const o1 = laneOffset(link, agent.lane),
      o2 = laneOffset(next, agent.lane)
    const straight = link.dx * next.dx + link.dz * next.dz
    const junction = n.arms > 2
    const reach = junction ? n.half + 3.6 : 1.5 + 7 * Math.min(1, 1 - straight)
    const r1 = Math.min(reach, link.len * 0.45),
      r2 = Math.min(reach, next.len * 0.45)
    const ax = n.x - link.dx * r1 - link.dz * o1,
      az = n.z - link.dz * r1 + link.dx * o1
    const bx = n.x + next.dx * r2 - next.dz * o2,
      bz = n.z + next.dz * r2 + next.dx * o2
    // Straight part at one point every two metres.
    const sx = link.from.x + link.dx * agent.along - link.dz * o1,
      sz = link.from.z + link.dz * agent.along + link.dx * o1
    const run = hyp(ax - sx, az - sz)
    const steps = Math.max(1, Math.ceil(run / 2))
    for (let i = agent.path.length ? 1 : 0; i <= steps; i++)
      addPoint(agent, sx + ((ax - sx) * i) / steps, sz + ((az - sz) * i) / steps)
    const enter = agent.path.at(-1).s
    // Control point where both lanes meet, or a U shape at a dead end.
    const cross = link.dx * next.dz - link.dz * next.dx
    let cx = (ax + bx) / 2,
      cz = (az + bz) / 2
    if (Math.abs(cross) > 0.08) {
      const t = ((bx - ax) * next.dz - (bz - az) * next.dx) / cross
      const u = ((bx - ax) * link.dz - (bz - az) * link.dx) / cross
      if (t > 0 && u < 0 && t < 40 && u > -40) {
        cx = ax + link.dx * t
        cz = az + link.dz * t
      }
    }
    const turnBack = straight < -0.8 ? 3.4 : 0
    const chord = hyp(cx - ax, cz - az) + hyp(bx - cx, bz - cz) + turnBack * 2
    const bend = Math.max(2, Math.ceil(chord / 0.9))
    for (let i = 1; i <= bend; i++) {
      const t = i / bend,
        q = 1 - t
      const bulge = turnBack * 4 * t * q
      addPoint(
        agent,
        q * q * ax + 2 * q * t * cx + t * t * bx + link.dx * bulge,
        q * q * az + 2 * q * t * cz + t * t * bz + link.dz * bulge
      )
    }
    if (junction) {
      const leave = agent.path.at(-1).s,
        last = agent.gates.at(-1)
      if (last?.n === n.box) {
        last.leave = leave
        last.straight = last.from.dx * next.dx + last.from.dz * next.dz > 0.8
      } else
        agent.gates.push({
          n: n.box,
          enter: enter - 1,
          leave,
          from: link,
          lane: agent.lane,
          straight: straight > 0.8,
        })
    }
    agent.link = next
    agent.along = r2
    return true
  }
  function pose(agent, s, out) {
    const path = agent.path
    let i = agent.at
    if (s < path[i].s) i = 0
    while (i < path.length - 2 && path[i + 1].s < s) i++
    const a = path[i],
      b = path[i + 1]
    const f = clamp((s - a.s) / (b.s - a.s), 0, 1)
    // Ease between the headings of neighbouring pieces.
    const turn = atan2(sin(b.h - a.h), cos(b.h - a.h))
    const h = i ? a.h + turn * f : b.h
    let x = a.x + (b.x - a.x) * f,
      z = a.z + (b.z - a.z) * f
    const w = agent.swerve
    if (w) {
      const side = swerveAt(w, s)
      x += cos(h) * side
      z += sin(h) * side
    }
    out.x = x
    out.z = z
    out.h = h
    return out
  }
  // Both axles stay on the path and the body follows between them, so a car
  // turns through a corner instead of pivoting on its centre.
  const front = { x: 0, z: 0, h: 0 },
    rear = { x: 0, z: 0, h: 0 }
  function settleBody(agent) {
    const axle = agent.bus ? 2.9 : 1.35
    pose(agent, agent.s - axle, rear)
    pose(agent, agent.s + axle, front)
    agent.x = (front.x + rear.x) / 2
    agent.z = (front.z + rear.z) / 2
    agent.h = atan2(front.x - rear.x, rear.z - front.z)
    if (agent.push) {
      agent.x += agent.push.x
      agent.z += agent.push.z
      agent.h += agent.push.turn
    }
    while (agent.at < agent.path.length - 2 && agent.path[agent.at + 1].s < agent.s) agent.at++
  }
  const ease = (t) => {
    t = clamp(t, 0, 1)
    return t * t * (3 - 2 * t)
  }
  function swerveAt(w, s) {
    return w.side * ease((s - w.start) / 6.5) * (1 - ease((s - w.end) / 8))
  }

  // Bodies are chains of circles. That is accurate enough to a hand's breadth
  // and needs no polygon clipping.
  function circles(b) {
    return b.bus ? [-4.35, -2.2, 0, 2.2, 4.35] : [-1.32, 0, 1.32]
  }
  const reachOf = (b) => (b.bus ? 5.6 : 2.35)
  const radiusOf = (b) => (b.bus ? 1.27 : 1)
  function touching(body, x, z, r) {
    const dx = x - body.x,
      dz = z - body.z
    const far = reachOf(body) + r
    if (dx * dx + dz * dz > far * far) return Infinity
    let best = Infinity
    for (const k of circles(body)) {
      const u = dx - sin(body.h) * k,
        v = dz + cos(body.h) * k
      best = Math.min(best, u * u + v * v)
    }
    return Math.sqrt(best) - radiusOf(body) - r
  }

  let walkers = [],
    walkerAge = 1
  const self = { x: 0, z: 0, h: 0, v: 0, player: true }
  const onFoot = { x: 0, z: 0, h: 0, v: 0, person: true, player: true }
  function obstacles() {
    self.x = car.x
    self.z = car.z
    self.h = car.a
    self.v = driving ? speed : 0
    onFoot.x = player.x
    onFoot.z = player.z
    onFoot.h = player.a
    onFoot.v = speed
  }
  const tangled = (a, b, room) =>
    circles(a).some((k) => touching(b, a.x + sin(a.h) * k, a.z - cos(a.h) * k, radiusOf(a)) < room)
  const probe = { x: 0, z: 0, h: 0 }
  // Distance along the path to the first body in it. Sample every 1.2 metres.
  function lookAhead(agent, distance, others) {
    const half = agent.bus ? 5.3 : 2.25,
      width = agent.bus ? 1.27 : 0.95
    const near = []
    for (const o of others) {
      if (o === agent) continue
      const dx = o.x - agent.x,
        dz = o.z - agent.z,
        d = distance + half + (o.person ? 1 : reachOf(o))
      if (dx * dx + dz * dz < d * d) near.push(o)
    }
    if (!near.length) return null
    const start = Math.max(0.6, half - 1.1)
    for (let u = start; u < distance + half; u += 1.2) {
      pose(agent, agent.s + u, probe)
      for (const o of near) {
        const margin = o.person
          ? hyp(probe.x - o.x, probe.z - o.z) - 0.45 - width
          : touching(o, probe.x, probe.z, width)
        if (margin < 0.12) {
          // Someone already alongside or behind is not an obstacle ahead.
          const ahead = (o.x - agent.x) * sin(agent.h) - (o.z - agent.z) * cos(agent.h)
          if (ahead < 0.2) continue
          // Two cars that already touch would wait for each other forever.
          if (agent.past === o) continue
          const wait = agent.stopped && o.id > agent.id ? clock - agent.stopped : 0
          const crossed = o.v < 0.1 && cos(o.h - agent.h) < 0.7
          if (
            (wait > 2 && tangled(agent, o, 0.25)) ||
            (wait > 5 && crossed && tangled(agent, o, 1.4))
          ) {
            agent.past = o
            continue
          }
          return {
            gap: Math.max(0, u - half + 0.9),
            v: o.v * cos(o.h - probe.h),
            body: o,
            at: agent.s + u,
          }
        }
      }
    }
    return null
  }
  const opposed = (a, b) => a.from.dx * b.from.dx + a.from.dz * b.from.dz < -0.85
  function compatible(a, b) {
    const straight = a.straight && b.straight
    return a.from === b.from ? straight || a.lane === b.lane : straight && opposed(a, b)
  }
  function mayEnter(agent, gate, now) {
    const { claims } = gate.n
    for (const [other, held] of claims) {
      if (other === agent) continue
      if (!other.alive) claims.delete(other)
      // Break a circle of cars that each hold the junction the next one needs.
      // Their bodies still stop for each other.
      else if (other.stopped && now - other.stopped > 6 && agent.waiting && now - agent.waiting > 6)
        continue
      else if (!compatible(gate, held)) return false
    }
    // Let a side street in after a while instead of an endless main flow.
    for (const other of agents) {
      const g = other.held
      if (other !== agent && g?.n === gate.n && other.waiting && !compatible(gate, g))
        if (now - other.waiting > 5 && (!agent.waiting || other.waiting < agent.waiting)) return false
    }
    claims.set(agent, gate)
    return true
  }
  // Pull out around the player's stationary car when the other lane is clear.
  function overtake(agent, hit) {
    if (agents.some((o) => o.swerve && o !== agent && hyp(o.x - agent.x, o.z - agent.z) < 26))
      return false
    const sides = agent.link.oneWay ? [-3.1, 3.1] : [-3.1]
    for (const side of sides) {
      const before = agent.swerve
      agent.swerve = { side, start: agent.s, end: hit.at + 5.5 }
      const length = hit.at - agent.s + 14
      const clear = !lookAhead(agent, length, [...agents, self, ...walkers])
      let oncoming = false
      if (clear && !agent.link.oneWay)
        for (const o of agents) {
          const ahead = (o.x - agent.x) * sin(agent.h) - (o.z - agent.z) * cos(agent.h)
          const across = (o.x - agent.x) * cos(agent.h) + (o.z - agent.z) * sin(agent.h)
          if (
            o !== agent &&
            cos(o.h - agent.h) < -0.3 &&
            ahead > 0 &&
            ahead < 52 &&
            Math.abs(across) < 9
          )
            oncoming = true
        }
      let solid = false
      for (let u = 3; u < length && !solid; u += 2) {
        pose(agent, agent.s + u, probe)
        solid = blocked(probe.x, probe.z, 0.9)
      }
      if (clear && !oncoming && !solid) return true
      agent.swerve = before
    }
    return false
  }
  function decide(agent, now) {
    const v = agent.v
    let limit = agent.cruise
    if (agent.past && (!agent.past.alive || !tangled(agent, agent.past, 1.6))) agent.past = null
    // Slow for the sharpest curvature within the braking distance.
    const horizon = 6 + (v * v) / 5
    const path = agent.path
    for (let i = agent.at + 1; i < path.length - 1; i++) {
      const d = path[i].s - agent.s
      if (d > horizon) break
      const j = Math.min(path.length - 1, i + 2)
      const turn = Math.abs(atan2(sin(path[j].h - path[i].h), cos(path[j].h - path[i].h)))
      const k = turn / Math.max(0.8, path[j].s - path[i].s)
      if (k > 0.015) {
        const corner = Math.max(2.4, Math.sqrt(2.7 / k))
        limit = Math.min(limit, Math.sqrt(corner * corner + 4.4 * Math.max(0, d)))
      }
    }
    let gap = Infinity,
      lead = 0,
      space = 2
    const hit = lookAhead(agent, 9 + v * 2.4, [
      ...agents,
      self,
      ...(driving ? [] : [onFoot]),
      ...walkers,
    ])
    if (hit) {
      gap = hit.gap
      lead = Math.max(0, hit.v)
      if (hit.body.player) space = 3.4
    }
    // The next junction can begin before the tail has cleared the last one.
    let held = null
    for (const gate of agent.gates) {
      if (gate.n.claims.get(agent) === gate) continue
      const line = gate.enter - agent.s - (agent.bus ? 5.3 : 2.25)
      if (line > 7 + (v * v) / 5) break
      // Keep the junction clear if traffic is queued just beyond it.
      const queued = hit && hit.v < 0.8 && hit.at < gate.leave + 5 && !hit.body.person
      if (line <= -2 || (!queued && mayEnter(agent, gate, now))) {
        gate.n.claims.set(agent, gate)
        continue
      }
      held = gate
      if (line < gap) {
        gap = Math.max(0, line)
        lead = 0
        space = 0.6
      }
      break
    }
    if (!held) agent.waiting = 0
    else if (v < 0.6 && !agent.waiting) agent.waiting = now
    agent.held = held
    // Intelligent-driver model: smooth following without a fixed time grid.
    let accel = 2.4 * (1 - (v / Math.max(0.5, limit)) ** 4)
    if (gap < Infinity) {
      const wish = space + Math.max(0, v * 1.15 + (v * (v - lead)) / 5.4)
      accel -= 2.4 * (wish / Math.max(0.35, gap)) ** 2
    }
    if (now < agent.shaken) accel = -8
    agent.accel = clamp(accel, -8.5, 2.4)
    if (v < 0.25) {
      agent.stopped ||= now
      const parked = hit?.body === self && Math.abs(self.v) < 0.3
      if (parked && now - agent.stopped > 2.6 && gap > 1.6) {
        if (overtake(agent, hit)) agent.stopped = now
      }
    } else agent.stopped = 0
  }

  function place(link, along, id) {
    const bus = link.w >= 9 && id % 7 === 0
    const agent = {
      id,
      bus,
      lane: bus ? 0 : id % 4,
      link,
      along,
      path: [],
      gates: [],
      at: 0,
      s: 0,
      v: 0,
      accel: 0,
      swerve: null,
      stopped: 0,
      waiting: 0,
      held: null,
      past: null,
      push: null,
      shaken: 0,
      alive: true,
      cruise: (link.motorway ? 14 : bus ? 8 : 8.4) + (id % 5) * 0.7,
      thinking: random() * 0.1,
      x: 0,
      z: 0,
      h: 0,
    }
    if (!extend(agent)) return null
    while (agent.path.at(-1).s < 50) if (!extend(agent)) return null
    agent.s = 3
    settleBody(agent)
    for (const o of agents)
      for (const k of circles(agent))
        if (touching(o, agent.x + sin(agent.h) * k, agent.z - cos(agent.h) * k, 4) < 0) return null
    agent.v = agent.cruise * 0.8
    // Never start on top of a held junction.
    if (agent.gates[0] && agent.gates[0].enter < 11) return null
    return agent
  }
  let cx = Infinity,
    cz = Infinity,
    links = [],
    wanted = 0,
    sx = Infinity,
    sz = Infinity,
    clock = 0,
    supply = 0
  function forget(agent) {
    agent.alive = false
    for (const g of agent.gates) g.n.claims.delete(agent)
  }
  function index(p) {
    sx = p.x
    sz = p.z
    links = []
    wanted = 0
    for (const link of linksNear(p.x, p.z, REACH)) {
      const t = clamp((p.x - link.from.x) * link.dx + (p.z - link.from.z) * link.dz, 0, link.len)
      const d = hyp(link.from.x + link.dx * t - p.x, link.from.z + link.dz * t - p.z)
      if (d > REACH) continue
      const half = Math.sqrt(REACH * REACH - d * d)
      const lo = Math.max(0, t - half),
        hi = Math.min(link.len, t + half)
      const spacing = link.motorway ? 52 : link.oneWay ? 31 : link.w >= 9 ? 41 : 51
      const share = ((hi - lo) / spacing) * (link.quiet ? 0.5 : 1) * (link.w < 7 ? 0.12 : 1)
      wanted += share
      links.push({ link, lo, hi, share })
    }
  }
  function spawn(p, yaw, anywhere) {
    let r = random() * wanted
    const item = links.find((l) => (r -= l.share) <= 0)
    if (!item) return
    const along = item.lo + random() * (item.hi - item.lo)
    const x = item.link.from.x + item.link.dx * along,
      z = item.link.from.z + item.link.dz * along
    const dx = x - p.x,
      dz = z - p.z,
      d = hyp(dx, dz)
    if (d < 15) return
    // Vehicles join beyond the haze, or behind the camera's back.
    const ahead = dx * sin(yaw) - dz * cos(yaw)
    if (!anywhere && d < (ahead > -20 ? 150 : 75)) return
    const agent = place(item.link, along, serial++)
    if (agent) agents.push(agent)
  }
  // Refill around a new position after a trip on the map or a phone call.
  function settle(p, yaw = p.a || 0) {
    if (hyp(p.x - cx, p.z - cz) < 60) {
      cx = p.x
      cz = p.z
      return
    }
    cx = p.x
    cz = p.z
    agents.forEach(forget)
    agents.length = 0
    index(p)
    obstacles()
    const goal = Math.min(LIMIT, wanted)
    for (let i = 0; i < goal * 5 && agents.length < goal; i++) spawn(p, yaw, true)
  }
  function step(dt) {
    const p = target()
    clock += dt
    settle(p)
    obstacles()
    if (hyp(p.x - sx, p.z - sz) > 24) index(p)
    if ((walkerAge += dt) > 0.12) {
      walkerAge = 0
      walkers = []
      for (const way of localWays(p, near(p.x, p.z, 60)[0], 60))
        for (const sign of [-1, 1])
          sampleFlow(way, elapsed, true, sign, (x, z, a) =>
            walkers.push({ x, z, h: -a, v: 1.2, person: true })
          )
    }
    if ((supply += dt) > 0.15) {
      supply = 0
      if (agents.length < Math.min(LIMIT, wanted)) spawn(p, p.a, false)
    }
    for (let i = agents.length - 1; i >= 0; i--) {
      const agent = agents[i]
      const dx = agent.x - p.x,
        dz = agent.z - p.z,
        d = hyp(dx, dz)
      const seen = dx * sin(p.a) - dz * cos(p.a) > -14
      // Clear a knot of cars once nobody is looking at it.
      const jammed = agent.stopped && clock - agent.stopped > (d > 60 ? 14 : 25)
      if (d > REACH + 22 || (jammed && (!seen || d > 60))) {
        forget(agent)
        agents.splice(i, 1)
        continue
      }
      if ((agent.thinking += dt) > 0.1) {
        agent.thinking = 0
        decide(agent, clock)
      }
      agent.v = Math.max(0, agent.v + agent.accel * dt)
      agent.s += agent.v * dt
      if (agent.push) recover(agent, dt)
      else if (agent.v) settleBody(agent)
      if (agent.swerve && agent.s > agent.swerve.end + 8) agent.swerve = null
      const gate = agent.gates[0]
      if (gate && agent.s > gate.leave + (agent.bus ? 4 : 0.8)) {
        if (gate.n.claims.get(agent) === gate) gate.n.claims.delete(agent)
        agent.gates.shift()
      }
      while (agent.path.at(-1).s - agent.s < 45) if (!extend(agent)) break
      if (agent.at > 40) {
        agent.path.splice(0, 30)
        agent.at -= 30
      }
    }
  }
  // The body the player's circle would run into. Moving away is always allowed.
  function hit(x, z, r, fromX, fromZ) {
    for (const agent of agents) {
      const margin = touching(agent, x, z, r)
      if (margin < 0 && margin < touching(agent, fromX, fromZ, r) - 1e-4) return agent
    }
    return null
  }
  // Move a vehicle just clear of the player's body, mostly sideways, and give
  // it some of the player's speed. A wall behind it makes it stand firm.
  function ram(agent, x, z, a, speed, depth = 0) {
    let deepest = 0,
      nx = 0,
      nz = 0
    for (const k of [-1.32, 0, 1.32]) {
      const u = x + sin(a) * k,
        v = z - cos(a) * k
      for (const j of circles(agent)) {
        const dx = agent.x + sin(agent.h) * j - u,
          dz = agent.z - cos(agent.h) * j - v
        const d = hyp(dx, dz) || 0.01,
          inside = 0.94 + radiusOf(agent) - d
        if (inside <= deepest) continue
        deepest = inside
        nx = dx / d
        nz = dz / d
      }
    }
    if (!deepest) return true
    const across = (agent.x - x) * cos(a) + (agent.z - z) * sin(a)
    const side = across < 0 ? -1 : 1
    nx += cos(a) * side * 0.45
    nz += sin(a) * side * 0.45
    const n = hyp(nx, nz)
    nx /= n
    nz /= n
    const gap = deepest * 1.25 + 0.03
    const moved = { x: agent.x + nx * gap, z: agent.z + nz * gap }
    for (const j of circles(agent))
      if (blocked(moved.x + sin(agent.h) * j, moved.z - cos(agent.h) * j, 0.5)) return false
    const push = (agent.push ||= { x: 0, z: 0, vx: 0, vz: 0, turn: 0, spin: 0 })
    push.x += nx * gap
    push.z += nz * gap
    const kick = Math.min(9, Math.abs(speed) * (agent.bus ? 0.25 : 0.55))
    push.vx = nx * kick
    push.vz = nz * kick
    // A knock ahead of the middle turns the nose and one behind it the tail.
    const lever = (x - agent.x) * sin(agent.h) - (z - agent.z) * cos(agent.h)
    const cross = nx * cos(agent.h) + nz * sin(agent.h)
    push.spin = clamp(lever * cross * kick * (agent.bus ? 0.01 : 0.05), -1.4, 1.4)
    agent.x = moved.x
    agent.z = moved.z
    agent.shaken = clock + 0.9
    agent.v *= 0.5
    // Knock on whatever stands right behind it.
    if (depth < 2)
      for (const o of agents)
        if (o !== agent && hyp(o.x - agent.x, o.z - agent.z) < 9 && tangled(agent, o, -0.05))
          ram(o, agent.x, agent.z, agent.h, speed * 0.6, depth + 1)
    return true
  }
  // Slide after a knock, then steer back into the lane.
  function recover(agent, dt) {
    const push = agent.push
    const was = { ...push }
    const slow = Math.exp(-dt * 3.2)
    push.x += push.vx * dt
    push.z += push.vz * dt
    push.turn = clamp(push.turn + push.spin * dt, -0.6, 0.6)
    push.vx *= slow
    push.vz *= slow
    push.spin *= slow
    if (clock > agent.shaken) {
      const back = Math.exp(-dt * Math.min(1.1, agent.v * 0.25))
      push.x *= back
      push.z *= back
      push.turn *= back
    }
    settleBody(agent)
    const wall = blocked(agent.x, agent.z, 0.9)
    const player = [-1.32, 0, 1.32].some(
      (k) => touching(agent, car.x + sin(car.a) * k, car.z - cos(car.a) * k, 0.94) < 0
    )
    if (wall || player) {
      Object.assign(push, was, { vx: 0, vz: 0, spin: 0 })
      settleBody(agent)
    } else if (hyp(push.x, push.z) < 0.03 && Math.abs(push.turn) < 0.01) agent.push = null
  }
  // The closest pedestrian within r, from the sample the cars already watch.
  function walkerNear(x, z, r) {
    let best = r,
      found = null
    for (const walker of walkers) {
      const d = hyp(walker.x - x, walker.z - z)
      if (d >= best) continue
      best = d
      found = walker
    }
    return found
  }
  return { agents, step, settle, hit, ram, touching, walkerNear }
})()
