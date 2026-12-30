// Los Saltos. Draw the house and its entrance in the frame of the actual
// road-facing edge. A local mirror keeps either garage layout possible.
function saltosFront(solid, edge, len, h, style, street, ox, oz, leaves) {
  const [x0, , z0] = edge(0, 0)
  if (ox + x0 === 1269 && oz + z0 === -346.5) return savoyeCounter(solid, edge, len, h, street)
  const { modern, paint, tile: clay, variant } = style
  const reverse = variant & 2
  const at = (u, y, d = 0) => edge(reverse ? len - u : u, y, d)
  const face = (a, b, bottom, top, d, tint) =>
    solid.quad(at(a, bottom, d), at(b, bottom, d), at(b, top, d), at(a, top, d), tint)
  const ledge = (a, b, back, front, y, tint) =>
    solid.quad(at(a, y, back), at(b, y, back), at(b, y, front), at(a, y, front), tint)
  const cheek = (x, base, top, back, front, tint) =>
    solid.quad(at(x, base, back), at(x, base, front), at(x, top, front), at(x, top, back), tint)
  const floor = h >= 5.4 ? Math.min(3.4, h * 0.51) : h
  const upper = h > floor
  const gate = Math.min(6.25, len * 0.51)
  const post = gate + 0.55
  const door = post + 0.34
  const room = door + 1.6
  const ivory = 0xfff9eb
  const light = variant % 4 === 1 || modern
  const trim = light ? ivory : 0xf1dfc1
  const iron = light ? 0xeceee8 : style.metal
  const stone = [0xb28c72, 0xc5b299, 0x968375, 0xd8bea0][(variant >>> 12) % 4]
  const wood = [0x875237, 0xa46842, 0x69402a][(variant >>> 7) % 3]
  const lintel = Math.min(2.52, floor - 0.35)
  const glass = modern ? 0x416477 : 0x334b57
  const cap = modern ? trim : clay
  const eaves = (a, b, y, d) => {
    const top = modern ? y : y + d * 0.32
    if (modern) ledge(a, b, 0, d, y, ivory)
    else
      uvQuad(
        solid,
        at(a, top),
        at(b, top),
        at(b, y, d),
        at(a, y, d),
        clay,
        -1280.01,
        0,
        -(b - a) * 4.2,
        d * 3.4
      )
    face(a, b, y - 0.145, y, d, cap)
    if (street) {
      ledge(a, b, 0, d, y - 0.145, modern ? 0xcec6b2 : 0x67483b)
      for (const x of [a, b])
        solid.quad(at(x, y - 0.145), at(x, top), at(x, y, d), at(x, y - 0.145, d), cap)
    }
  }

  // Broad portón, timber pedestrian door and a shaded room behind the garden.
  cladding(solid, at, 0, len, 0, h, 0, paint, 9, len / 4)
  cladding(solid, at, 0.32, post - 0.21, 0.03, lintel, 0.06, iron, modern ? 18 : 20, 2)
  cladding(solid, at, door, door + 1.15, 0.04, lintel, 0.07, wood, 18)
  const panes = Math.max(1, Math.ceil((len - room) / 4.7))
  cladding(solid, at, room, len - 0.28, 0.68, lintel, 0.058, glass, modern ? 3 : 15, panes)
  if (upper) {
    cladding(solid, at, 0.45, post - 0.27, floor + 0.22, h - 0.46, 0.052, glass, 3, 3)
    cladding(solid, at, post + 0.29, len - 0.24, floor, h, 0.05, paint, modern ? 16 : 17, panes)
    eaves(-0.15, len + 0.15, h - 0.27, modern ? 0.75 : 1.02)
  }
  // Project different rooflines over the entry and the carport.
  eaves(-0.12, post + 0.24, lintel + 0.22, modern ? 1.18 : 1.43)
  eaves(post + 0.24, len + 0.1, lintel + 0.29, 0.79)
  if (!street) return

  for (const x of [0.17, post, door + 1.35, len - 0.15]) {
    const size = x === post ? 0.24 : 0.16
    const y = x === post && modern && upper ? h - 0.18 : lintel + 0.12
    const colour = x === post ? stone : trim
    cladding(solid, at, x - size, x + size, 0, y, 0.34, colour, x === post ? 13 : 9, 1, y / 2.6)
    for (const t of [x - size, x + size]) cheek(t, 0, y, 0, 0.34, colour)
    face(x - size - 0.045, x + size + 0.045, y - 0.115, y + 0.04, 0.38, ivory)
    face(x - size - 0.02, x + size + 0.02, 0, 0.42, 0.37, stone)
  }
  face(door + 0.9, door + 0.955, 0.76, 1.59, 0.1, 0xcfa664)
  face(door + 1.24, door + 1.46, 1.43, 1.85, 0.365, 0x3b3732)
  face(door + 1.26, door + 1.44, 1.49, 1.79, 0.385, 0xffdf91)
  face(room - 0.08, len - 0.26, 0.57, 0.69, 0.16, trim)
  const centre = (post + 0.11) * 0.5
  face(centre - 0.034, centre + 0.034, 0, lintel, 0.094, 0x47453d)
  if (upper) {
    // A projecting gallery gives the front room depth even from a passing car.
    const a = 0.16,
      b = post + 0.08,
      d = 1.05
    ledge(a, b, 0, d, floor + 0.16, 0xd4c1a9)
    face(a, b, floor, floor + 0.16, d, trim)
    ledge(a, b, 0, d, floor, stone)
    for (const x of [a, b]) face(x - 0.09, x + 0.09, floor + 0.16, h - 0.33, d, trim)
    for (const t of [a, b]) {
      cheek(t, floor, floor + 0.16, 0, d, stone)
      cheek(t, floor + 1, floor + 1.07, 0, d, style.metal)
    }
    const count = modern ? 4 : 15
    if (modern) cladding(solid, at, a, b, floor + 0.2, floor + 0.95, d, 0x627b7c, 8, count)
    for (let j = 0; j <= count; j++) {
      const u = a + ((b - a) * j) / count
      face(u - 0.031, u + 0.031, floor + 0.16, floor + 1, d + 0.01, style.metal)
    }
    face(a - 0.04, b + 0.04, floor + 1, floor + 1.07, d + 0.025, style.metal)
    face(a, b, floor + 0.2, floor + 0.26, d + 0.025, style.metal)
  } else if (!modern) {
    const ridge = at(centre, h + 0.71)
    solid.tri(at(0, h), at(post, h), ridge, trim)
    for (const end of [0, post]) {
      solid.quad(
        at(end, h + 0.03, -0.9),
        at(end, h + 0.03, 0.43),
        at(centre, h + 0.74, 0.43),
        at(centre, h + 0.74, -0.9),
        clay
      )
      solid.quad(
        at(end, h - 0.1, 0.43),
        at(end, h + 0.03, 0.43),
        at(centre, h + 0.74, 0.43),
        at(centre, h + 0.61, 0.43),
        clay
      )
    }
    face(centre - 0.41, centre + 0.41, h + 0.02, h + 0.21, 0.04, wood)
  } else eaves(-0.08, len + 0.08, h, 0.53)

  // Limit each paved or planted strip using both ends and the middle.
  // A short setback at a corner needn't erase the entire front garden.
  function setback(a, b) {
    let depth = 11
    for (const u of [a, (a + b) * 0.5, b]) {
      const [x, , z] = at(u, 0)
      const road = roadAt(x + ox, z + oz, cell(x + ox, z + oz)[0], 4)
      depth = Math.min(depth, road.d - road.w / 2 - 0.44)
    }
    return depth
  }
  const pad = setback(0, room)
  if (pad > 0.5) {
    ledge(0, room, 0, pad, 0.071, modern ? 0xc9c7bd : 0xd4b99c)
    for (const p of [0, post - 0.12, room - 0.18]) ledge(p, p + 0.16, 0, pad, 0.089, stone)
    for (let k = 0.93; k < pad; k += 1.08) ledge(0, room, k - 0.047, k, 0.085, 0xa89782)
  }
  const depth = setback(room, len)
  if (depth < 0.96) return
  const width = len - room
  const bed = Math.min(4.7, depth - 0.2)
  ledge(room, len, 0, depth, 0.067, 0x728941)
  face(room, len, 0, 0.43, bed, stone)
  ledge(room, len, bed - 0.19, bed + 0.04, 0.44, trim)
  for (const x of [room, len]) cheek(x, 0, 0.43, 0, bed, stone)
  if (!leaves) return
  const plants = Math.min(8, Math.ceil(width / 1.3))
  const flowers = variant % 3 ? 0xfe528f : 0xffb93e
  for (let j = 0; j < plants; j++) {
    const t = room + (width * (j + 0.5)) / plants
    const [x, , z] = at(t, 0, bed - 0.37)
    const y = 0.94 + ((variant + j * 2) % 5) * 0.053
    weedClump(leaves, x, z, y + 0.14, 1.04)
    for (let i = 0; i < 5; i++) {
      const u = t + (i - 2) * 0.165,
        v = y - 0.085 * Math.abs(i - 2) + 0.05 * sin(i * 4 + j)
      solid.quad(
        at(u - 0.08, v, bed),
        at(u, v + 0.08, bed - 0.05),
        at(u + 0.08, v, bed),
        at(u, v - 0.08, bed + 0.07),
        flowers
      )
    }
  }
  if (width > 2 && depth > 2.65) {
    const [x, , z] = at(len - 0.95, 0, bed * 0.54)
    plant(leaves, x, z, 5.8 + (variant % 4) * 0.44, true, variant % 31)
  }
}

// Cache one measured width per station. The map and street views can
// stream neighbouring tiles containing exactly the same road segment.
const medianWidths = new WeakMap()
function medianGap(name, width, x, z, dx, dz, halfSpan) {
  const other = roadAt(x + dz * (width + 5), z - dx * (width + 5), undefined, 7)
  if (other.name !== name || other.bridge || dx * sin(other.a) - dz * cos(other.a) > -0.92) return 0
  const edge = width / 2
  const gap = (other.x - x) * dz - (other.z - z) * dx - edge - other.w / 2
  if (gap < 1.8 || gap > 14) return 0
  const middle = edge + gap / 2
  if (inLane(x + dz * middle, z - dx * middle, 0.62)) return 0
  for (const t of [-halfSpan, halfSpan]) {
    const u = x + dx * t,
      v = z + dz * t
    for (const d of [edge + 0.18, middle, edge + gap - 0.18]) {
      if (inLane(u + dz * d, v - dx * d, 0.04)) return 0
    }
  }
  return gap
}

// Follow the two actual one-way road centrelines. Keep the surveyed lanes
// intact. Only add a median where another carriageway runs the opposite way.
function paintBoulevards(c, roads, ox, oz, span, leaves, signs) {
  if (signs && ox <= 1269 && ox + span > 1269 && oz <= -346.5 && oz + span > -346.5) {
    const id = shopNames.findIndex(([name]) => name === 'Savoye')
    const at = (u, y) => [
      1269 - ox + (u - 0.92) / Math.sqrt(17),
      y,
      -346.5 - oz + (u * 4 + 0.23) / Math.sqrt(17),
    ]
    if (id >= 0) signFace(signs, id, at(2.42, 3.8), at(7.58, 3.8), at(7.58, 5.1), at(2.42, 5.1))
  }
  const street = span === tile
  const cx = ox + span / 2,
    cz = oz + span / 2
  const radius = span * Math.SQRT1_2 + 20
  for (const [name, width, bridge, p, dir] of roads) {
    if (!dir || bridge || width < 7 || width >= 18 || !/^(Avenida |Paseo )/.test(name)) continue
    const dry = /Atlántico|Guarapiche|Unare/.test(name)
    const canopy = /Loefling|Américas|Paseo Caroní/.test(name)
    const edge = width / 2
    let station = 0
    for (let i = 2; i < p.length; i += 2) {
      const length = hyp(p[i] - p[i - 2], p[i + 1] - p[i - 1])
      const offset = station
      station += length
      if (length < 3) continue
      const start = dir > 0 ? i - 2 : i
      const x = p[start],
        z = p[start + 1]
      const dx = (dir * (p[i] - p[i - 2])) / length,
        dz = (dir * (p[i + 1] - p[i - 1])) / length
      const centre = (cx - x) * dx + (cz - z) * dz
      const from = Math.max(0, centre - radius),
        to = Math.min(length, centre + radius)
      if (to <= from || Math.abs((cx - x) * dz - (cz - z) * dx) > radius) continue
      if (commercialDistrict(x + (dx * length) / 2, z + (dz * length) / 2)) continue
      c.save()
      c.translate(x, z)
      c.rotate(atan2(dz, dx))
      if (street && length > 15 && !unmarkedWays.has(p)) {
        // The outer lanes pick up dark wheel tracks. The centre dashes and
        // mapped pedestrian crossings still use the original geometry pass.
        const count = width >= 13 ? 4 : 2
        for (let lane = 0; lane < count; lane++) {
          const u = width * ((lane + 0.5) / count - 0.5)
          c.fillStyle = '#161a211e'
          for (const e of [-0.78, 0.78]) c.fillRect(2, u + e - 0.24, length - 4, 0.48)
          c.fillStyle = '#f4f1d5cb'
          for (let t = 39 - (offset % 95); t < to - 7; t += 95) {
            if (t < Math.max(8, from) || inLane(x + dx * t - dz * u, z + dz * t + dx * u, 0.35, p, i))
              continue
            c.fillRect(t - 2.2, u - 0.15, 3.05, 0.3)
            c.beginPath()
            c.moveTo(t + 2.3, u)
            c.lineTo(t + 0.55, u - 0.72)
            c.lineTo(t + 0.55, u + 0.72)
            c.fill()
          }
        }
      }
      // Only one of the paired ways owns planting. Sample in short spans,
      // leaving room at breaks for turns, cross streets and access lanes.
      if (Math.abs(dx) > Math.abs(dz) ? dx > 0 : dz > 0) {
        const step = 8
        if (!medianWidths.has(p)) medianWidths.set(p, [])
        const widths = (medianWidths.get(p)[i] ??= [])
        for (let a = Math.floor(from / step) * step; a < to; a += step) {
          const b = Math.min(a + step, length),
            t = (a + b) / 2
          if (b - a < 1) continue
          const u = x + dx * t,
            v = z + dz * t
          const gap = (widths[a / step] ??= medianGap(name, width, u, v, dx, dz, (b - a) / 2))
          if (!gap) continue
          const reach = edge + gap / 2
          const mx = u + dz * reach,
            mz = v - dx * reach
          c.fillStyle = dry ? '#96934f' : '#7d993e'
          c.fillRect(a, -edge - gap + 0.18, b - a + 0.06, gap - 0.36)
          c.fillStyle = street ? '#e2b04d' : '#edca70'
          const lip = street ? 0.29 : 0.47
          // Wider avenues have raised curbs in the street view.
          if (!street || width < 8)
            for (const transverse of [-edge - lip, -edge - gap]) c.fillRect(a, transverse, b - a, lip)
          if (
            !street ||
            !leaves ||
            mx < ox - 8 ||
            mx >= ox + span + 8 ||
            mz < oz - 8 ||
            mz >= oz + span + 8
          )
            continue
          const k = Math.floor((offset + t) / step)
          const tree = k % 3 === 1
          if (blocked(mx, mz, 0.8) || outdoorField(mx, mz) || clearApproach(mx, mz)) continue
          if (tree) {
            c.beginPath()
            c.ellipse(
              t + 3.2 * (dx - dz),
              -reach - 3.2 * (dx + dz),
              4.3,
              2.1,
              -0.72 - atan2(dz, dx),
              0,
              TAU
            )
            c.fillStyle = '#0c1d2955'
            c.fill()
          }
          if (mx < ox || mx >= ox + span || mz < oz || mz >= oz + span) continue
          if (tree) {
            const palm = gap < 4 || (!canopy && k % 2 === 1)
            plant(leaves, mx - ox, mz - oz, (palm ? 10.2 : 8.2) + sin(mx + mz), palm, 0.51 * k)
          } else {
            const tall = canopy ? 0.93 : dry ? 0.48 : 0.72
            weedClump(leaves, mx - ox, mz - oz, tall, 1.3)
          }
        }
      }
      c.restore()
    }
  }
}

// The mapped Savoye point sits inside the shopping block. Give its street
// annex a visible takeaway window and a sculpted cone on the Calle 15 side.
function savoyeCounter(solid, at, len, h, street) {
  const cream = 0xfff6df,
    berry = 0xb52a4b,
    mint = 0x318779
  const face = (a, b, base, cap, d, tint) =>
    solid.quad(at(a, base, d), at(b, base, d), at(b, cap, d), at(a, cap, d), tint)
  face(0, len, 0, h, 0, cream)
  face(0, len, 0, 0.48, 0.03, mint)
  cladding(solid, at, 0.48, 8.43, 0.6, 2.8, 0.047, 0x305050, 3, 5)
  cladding(solid, at, 8.95, len - 0.39, 0.18, 2.75, 0.05, 0x53868a, 3, 6)
  face(0, len, 3.54, h + 0.08, 0.05, mint)
  if (!street) return
  const n = 27
  for (let j = 0; j < n; j++) {
    const a = 0.17 + (j * (len - 0.34)) / n,
      b = a + (len - 0.34) / n,
      cloth = j % 2 ? cream : berry
    solid.quad(at(a, 3.54, 0.08), at(b, 3.54, 0.08), at(b, 2.81, 1.39), at(a, 2.81, 1.39), cloth)
    face(a, b, 2.59, 2.81, 1.39, cloth)
    solid.tri(at(a, 2.59, 1.39), at(b, 2.59, 1.39), at((a + b) / 2, 2.46, 1.39), cloth)
  }
  for (const t of [0.18, 8.63, len - 0.35]) face(t, t + 0.16, 0, 3.56, 0.125, mint)
  face(0.46, 8.44, 0.1, 0.95, 0.38, mint)
  face(0.36, 8.54, 0.95, 1.1, 0.58, cream)
  solid.quad(at(0.36, 1.1), at(8.54, 1.1), at(8.54, 1.1, 0.58), at(0.36, 1.1, 0.58), cream)
  for (let k = 0; k < 9; k++)
    face(
      0.62 + k * 0.86,
      1.37 + k * 0.86,
      1.11,
      1.32,
      0.22,
      [0xffbe54, 0xff859f, 0xf3efcf, 0x96563f, 0x99c88a][k % 5]
    )
  for (let k = 0; k < 2; k++) {
    const y = k === 0 ? 1.4 : 1.97
    face(2.1, 6.83, y, y + 0.065, 0.137, 0xf0c985)
  }
  // Faceted ice cream scoops share the shop's single static triangle batch.
  const scoop = (u, y, d, r, color) => {
    const point = (i, j) => {
      const lon = (TAU * i) / 9,
        lat = Math.PI * (j / 4 - 0.5)
      return at(u + r * cos(lon) * cos(lat), y + r * sin(lat), d + r * sin(lon) * cos(lat))
    }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 4; j++) {
        if (j !== 0) solid.tri(point(i, j), point(i + 1, j), point(i + 1, j + 1), color)
        if (j !== 3) solid.tri(point(i, j), point(i + 1, j + 1), point(i, j + 1), color)
      }
  }
  const top = (i) => at(1.47 + 0.51 * cos((TAU * i) / 9), 4.51, 0.67 + 0.48 * sin((TAU * i) / 9))
  for (let i = 0; i < 9; i++)
    solid.tri(top(i), top(i + 1), at(1.47, 3.23, 0.67), i % 2 ? 0xe39438 : 0xf6b957)
  scoop(1.17, 4.67, 0.65, 0.43, 0xff7299)
  scoop(1.79, 4.62, 0.7, 0.42, 0xffe5a6)
  scoop(1.48, 5.06, 0.63, 0.44, 0x70c9a8)
  scoop(1.48, 5.49, 0.64, 0.135, 0xdf2649)
  face(2.34, 7.66, 3.73, 5.17, 0.21, cream)
}
