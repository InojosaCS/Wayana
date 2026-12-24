// Tile-local scenery. Draw grounds into the existing canvases and batch
// static objects with the adjoining buildings. Nothing runs per frame.
const streetPlans = new Map()
function streetKey(x, z) {
  return Math.floor(x / tile) * 10000 + Math.floor(z / tile)
}
function registerPlan(p, kind, part, pad) {
  const [x, z, u, v] = bounds(p)
  for (let i = Math.floor((x - pad) / tile); i <= Math.floor((u + pad) / tile); i++)
    for (let j = Math.floor((z - pad) / tile); j <= Math.floor((v + pad) / tile); j++) {
      const key = i * 10000 + j
      if (!streetPlans.has(key)) streetPlans.set(key, { diamonds: [], rails: [] })
      streetPlans.get(key)[kind].push(part)
    }
}
for (const [id, x, z, u, v, p] of ballFields) {
  const length = hyp(u - x, v - z)
  registerPlan(p, 'diamonds', { id, x, z, p, length, dx: (u - x) / length, dz: (v - z) / length }, 20)
}
for (const p of railWays) {
  for (let j = 2; j < p.length; j += 2) {
    const track = p.slice(j - 2, j + 2)
    registerPlan(track, 'rails', track, 4)
  }
}

function streetClearance(x, z) {
  if (bahiaAccess(x, z)) return true
  if (z > 5751 && z < 5845 && Math.abs(x + 7003 - Math.max(0, z - 5780) * 0.4) < 7.2) return true
  const plans = streetPlans.get(streetKey(x, z))
  if (!plans) return false
  for (const f of plans.diamonds)
    if (inside(x, z, f.p) || (x - f.x) ** 2 + (z - f.z) ** 2 < 540) return true
  for (const segment of plans.rails) {
    const [a, b, u, v] = segment
    const dx = u - a,
      dz = v - b
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1)
    if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < 12) return true
  }
  return false
}

function streetBarrier(x, z, r = 0) {
  if (bahiaAccess(x, z) && bahiaBarrier(x, z, r)) return true
  const walls = vergeWalls.get(streetKey(x, z))
  if (walls)
    for (const wall of walls) {
      const dx = x - wall.a,
        dz = z - wall.b
      const t = dx * wall.dx + dz * wall.dz
      if (t >= -r && t <= 5 + r && Math.abs(dx * wall.dz - dz * wall.dx) < r + 0.17) return true
    }
  const plans = streetPlans.get(streetKey(x, z))
  if (!plans) return false
  for (const f of plans.diamonds) {
    const u = (z - f.z) * f.dx - (x - f.x) * f.dz
    const v = (x - f.x) * f.dx + (z - f.z) * f.dz
    if (v < -2.8 && Math.abs(hyp(u, v) - 8) < 0.21 + r) return true
    if (f.id === 134888038 && Math.abs(u + v + 10) < 4.9 + r && Math.abs(u - v + 23) < 13 + r)
      return true
  }
  return false
}

// Interpolate density between grid centres. Handing the same tree field to
// both sides of each boundary avoids conspicuous square gaps from high above.
const canopyWeights = new Map()
function canopyWeight(i, j) {
  const key = i * 10000 + j
  const known = canopyWeights.get(key)
  if (known !== undefined) return known
  const item = grid.get(key)
  if (!item) return 0.76
  const lots = item[1].length
  let density = lots > 30 ? 0.14 : lots > 10 ? 0.3 : lots ? 0.47 : 0.82
  if (item[2].some(([kind]) => kind === 4)) density = Math.min(density, 0.18)
  canopyWeights.set(key, density)
  return density
}
function streetCanopy(x, z) {
  const u = x / tile - 0.5,
    v = z / tile - 0.5
  const i = Math.floor(u),
    j = Math.floor(v)
  const s = u - i,
    t = v - j
  const north = canopyWeight(i, j) * (1 - s) + canopyWeight(i + 1, j) * s
  const south = canopyWeight(i, j + 1) * (1 - s) + canopyWeight(i + 1, j + 1) * s
  // Leave the open industrial basins west of the city visible.
  const works = clamp((-x - 6200) / 1700, 0, 1) * clamp((2300 - z) / 1500, 0, 1)
  return (north * (1 - t) + south * t) * (1 - 0.82 * works)
}

function paintDiamond(c, f) {
  const dirt = '#ba7851'
  c.save()
  if (f.id === 134888038) {
    c.fillStyle = '#ad8460'
    c.beginPath()
    c.ellipse(f.x, f.z + 8, 26, 22, 0, 0, TAU)
    c.fill()
  }
  c.beginPath()
  path(c, f.p)
  c.clip()
  c.fillStyle = '#678441'
  c.fill()
  c.transform(-f.dz, f.dx, f.dx, f.dz, f.x, f.z)
  const stride = clamp(f.length * 0.235, 16, 27) / Math.SQRT2
  c.fillStyle = dirt
  c.beginPath()
  c.arc(0, 0, stride * 2.49, 0.65, Math.PI - 0.65)
  c.lineTo(-6, -4)
  c.lineTo(6, -4)
  c.fill()
  c.fillStyle = '#71924f'
  c.beginPath()
  c.moveTo(0, 3)
  c.lineTo(stride - 3, stride)
  c.lineTo(0, 2 * stride - 3)
  c.lineTo(3 - stride, stride)
  c.fill()
  c.fillStyle = dirt
  c.beginPath()
  c.arc(0, stride, 2.6, 0, TAU)
  c.fill()
  c.strokeStyle = '#f8efe0'
  c.lineWidth = 0.17
  c.beginPath()
  c.moveTo(-85, 85)
  c.lineTo(0, 0)
  c.lineTo(85, 85)
  c.stroke()
  c.fillStyle = '#fff0cf'
  for (const [u, v] of [
    [0, 0],
    [stride, stride],
    [-stride, stride],
    [0, 2 * stride],
  ])
    c.fillRect(u - 0.27, v - 0.27, 0.54, 0.54)
  c.restore()
}

function diamondStructure(batch, f, ox, oz, street) {
  const steel = 0x585f59,
    wall = 0xb48450
  const point = (u, v, y) => [f.x - ox - u * f.dz + v * f.dx, y, f.z - oz + u * f.dx + v * f.dz]
  const stop = (i, h, r = 8) => point(r * sin(i * 0.3), -r * cos(i * 0.3), h)
  for (let i = -4; i <= 4; i++) {
    const [x, , z] = stop(i, 0)
    batch.pole(x, 0, z, 0.076, 4.7, steel)
    if (i === 4) continue
    batch.quad(stop(i, 0), stop(i + 1, 0), stop(i + 1, 0.38), stop(i, 0.38), wall)
    if (!street) continue
    for (const h of [0.43, 1.34, 2.9, 4.64]) {
      batch.quad(stop(i, h), stop(i + 1, h), stop(i + 1, h + 0.056), stop(i, h + 0.056), steel)
    }
    for (let k = 1; k < 8; k++) {
      const t = i + k / 8
      batch.quad(stop(t, 0.38), stop(t + 0.007, 0.38), stop(t + 0.007, 4.68), stop(t, 4.68), steel)
    }
  }
  // Angled covered stand along the third-base line at Los Criollitos.
  if (f.id === 134888038) {
    const stand = (s, t, y) => point(-16.5 - (s + t) * 0.707, 6.5 + (s - t) * 0.707, y)
    const angle = atan2(f.dz - f.dx, f.dx + f.dz)
    for (let i = 0; i < 7; i++) {
      const [x, , z] = stand(0, i - 3, 0)
      prism(batch, x, z, 18, 1, 0, 0.55 + i * 0.45, 0x9e805f, 0xe1d4bd, angle)
    }
    for (const u of [-8.5, 0, 8.5]) {
      const [x, , z] = stand(u, 2.4, 0)
      batch.pole(x, 0, z, 0.13, 5.83, steel)
    }
    batch.quad(
      stand(-10, -4, 6.6),
      stand(10, -4, 6.6),
      stand(10, 4, 5.6),
      stand(-10, 4, 5.6),
      0x34594f
    )
    if (street)
      for (let u = -10; u <= 10; u += 2)
        batch.quad(stand(u, -4, 6.6), stand(u, 4, 5.6), stand(u, 4, 5.38), stand(u, -4, 6.38), steel)
  }
  for (const side of [-1, 1]) {
    const [x, , z] = point(side * f.length * 0.37, f.length * 0.4, 0)
    batch.pole(x, 0, z, 0.16, 15.4, 0x929694)
    prism(batch, x, z, 2.25, 0.5, 14.3, 15.45, 0xedecdc, steel, atan2(f.dx, -f.dz))
  }
}

function paintStreetscape(c, data, ox, oz, span, solid, signs) {
  const street = span === tile
  if (street) roadsideHardware(solid, data[0], ox, oz)
  const tracks = new Set(),
    fields = new Set()
  for (let i = ox; i < ox + span; i += tile)
    for (let j = oz; j < oz + span; j += tile) {
      const walls = vergeWalls.get(streetKey(i, j))
      if (walls)
        for (const wall of walls)
          if (wall.a >= i && wall.a < i + tile && wall.b >= j && wall.b < j + tile)
            paintVerge(solid, wall, ox, oz, street)
      const plans = streetPlans.get(streetKey(i, j))
      if (!plans) continue
      for (const p of plans.rails) tracks.add(p)
      for (const f of plans.diamonds) fields.add(f)
    }
  c.save()
  if (ox < -6970 && ox + span > -7050 && oz < 5850 && oz + span > 5740) {
    bahiaGround(c)
    if (ox <= -7026 && ox + span > -7026 && oz <= 5774 && oz + span > 5774)
      bahiaFronts(solid, signs, ox, oz, street)
  }
  if (tracks.size) {
    c.beginPath()
    for (const track of tracks) path(c, track)
    c.lineCap = 'butt'
    for (const [width, color, dash] of [
      [4.5, '#806653'],
      [2.35, '#483931', [0.29, 0.43]],
      [1.67, '#c5ae9b'],
      [1.31, '#5f4940'],
    ]) {
      c.setLineDash(dash || [])
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
  }
  for (const f of fields) {
    paintDiamond(c, f)
    if (f.x >= ox && f.x < ox + span && f.z >= oz && f.z < oz + span)
      diamondStructure(solid, f, ox, oz, street)
  }
  c.restore()
}

// Street-height fixtures use station distances along each way. The same
// coordinate owns both ends of a span even if it crosses a 160 m tile seam.
function roadsideHardware(batch, roads, ox, oz) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  const steel = 0x777a77
  const cable = 0x302d2e
  function rod(a, b, w, color) {
    batch.quad(
      [a[0], a[1] - w, a[2]],
      [b[0], b[1] - w, b[2]],
      [b[0], b[1] + w, b[2]],
      [a[0], a[1] + w, a[2]],
      color
    )
  }
  function lines(a, b) {
    for (const shift of [-1.14, 0, 1.14]) {
      const h = shift ? 8.87 : 7.73
      const ax = a.x - ox - a.dz * shift,
        az = a.z - oz + a.dx * shift
      const dx = b.x - ox - b.dz * shift - ax,
        dz = b.z - oz + b.dx * shift - az
      const sag = Math.min(1.1, (dx * dx + dz * dz) * 0.00047)
      let last = [ax, h, az]
      for (let k = 1; k <= 4; k++) {
        const t = k / 4
        const next = [ax + dx * t, h - 4 * sag * t * (1 - t), az + dz * t]
        rod(last, next, shift ? 0.019 : 0.03, cable)
        last = next
      }
    }
  }
  function pole({ x, z, dx, dz }, transformer) {
    x -= ox
    z -= oz
    batch.pole(x, 0, z, 0.132, 9.14, 0x897969)
    const at = (s, y) => [x - s * dz, y, z + s * dx]
    rod(at(-1.42, 8.6), at(1.42, 8.6), 0.087, 0x574c39)
    for (const side of [-1, 1]) {
      rod(at(0, 7.95), at(side * 0.81, 8.58), 0.032, steel)
      batch.pole(x - side * dz * 1.14, 8.6, z + side * dx * 1.14, 0.065, 0.28, cable)
    }
    if (transformer) {
      batch.pole(x + dx * 0.36, 6.2, z + dz * 0.36, 0.27, 0.91, 0x99a1a2)
      batch.pole(x + dx * 0.36, 7.09, z + dz * 0.36, 0.3, 0.083, steel)
    }
  }
  function median(x, z, dx, dz) {
    x -= ox
    z -= oz
    batch.pole(x, 0, z, 0.107, 8.3, steel)
    const at = (s, y) => [x - s * dz, y, z + s * dx]
    for (const side of [-1, 1]) {
      rod(at(0, 8.22), at(side * 0.37, 8.92), 0.085, steel)
      rod(at(side * 0.37, 8.92), at(side * 1.22, 9.53), 0.058, steel)
      rod(at(side * 1.22, 9.53), at(side * 3.4, 9.9), 0.058, steel)
      rod(at(side * 2.95, 9.85), at(side * 3.9, 9.9), 0.095, 0x555952)
      rod(at(side * 3, 9.75), at(side * 3.84, 9.8), 0.043, 0xffebbe)
    }
  }
  for (const [name, width, bridge, p, direction] of roads) {
    if (!name || bridge || width < 6.5 || width >= 18) continue
    const step = width >= 12 ? 48 : 38
    let next = step / 2,
      previous,
      station = 0
    for (let i = 2; i < p.length; i += 2) {
      const u = p[i - 2],
        v = p[i - 1]
      const length = hyp(p[i] - u, p[i + 1] - v)
      if (!length) continue
      const dx = (p[i] - u) / length,
        dz = (p[i + 1] - v) / length
      for (; next < length; next += step, station++) {
        const cx = u + next * dx,
          cz = v + next * dz
        if (cx < ox - 62 || cx > ox + tile + 62 || cz < oz - 62 || cz > oz + tile + 62) {
          previous = null
          continue
        }
        const downtown = cx > -1510 && cx < 1320 && cz > -1080 && cz < 1100
        if (direction && width >= 8 && dz * direction > 0) {
          const offset = width + 4
          const x = cx + offset * dz * direction,
            z = cz - offset * dx * direction
          const other = roadAt(x, z, cell(x, z)[0], 7)
          const mx = (cx + other.x) / 2,
            mz = (cz + other.z) / 2
          if (
            other.name === name &&
            other.d < 8 &&
            owns(mx, mz) &&
            hyp(mx - cx, mz - cz) > width * 0.5 + 0.65 &&
            roadAt(mx, mz).d > width * 0.5 + 0.45 &&
            !blocked(mx, mz) &&
            !clearApproach(mx, mz)
          )
            median(mx, mz, dx, dz)
        }
        if (downtown || width > 9) {
          previous = null
          continue
        }
        const offset = (width / 2 + 2.5) * (direction || 1)
        const x = cx - dz * offset,
          z = cz + dx * offset
        const nearRoad = roadAt(x, z)
        if (
          nearRoad.d < nearRoad.w * 0.5 + 0.32 ||
          blocked(x, z) ||
          clearApproach(x, z) ||
          outdoorField(x, z)
        ) {
          previous = null
          continue
        }
        const current = { x, z, dx, dz }
        if (owns(x, z)) {
          pole(current, station % 4 === 0)
          if (previous) lines(previous, current)
        }
        previous = current
      }
      next -= length
    }
  }
}

// The Unare residential slabs are painted concrete, not office towers.
// Match each footprint to the largest mapped building part at import.
const unareColours = new Map()
for (const [index, height, colour] of unareApartments) {
  const block = city.blocks[index]
  block[0] = height
  unareColours.set(block, colour)
}
function unareEdge(panel, len, h, tint, levels, street) {
  panel(0, len, 0, h, 0, tint)
  if (len < 2.5) return
  panel(0, len, h - 0.3, h + 0.23, 0.07, 0x97928d)
  if (!street || len < 5) return
  const bays = Math.max(1, Math.floor(len / 3.9))
  const w = len / bays
  for (let i = 0; i < levels; i++) {
    const y = i * 3
    panel(0, len, y, y + 0.17, 0.09, 0xc3b7ae)
    for (let j = 0; j < bays; j++) {
      const x = j * w + w / 2
      panel(x - 1.06, x + 1.06, y + 0.9, y + 2.4, 0.035, 0x343e46)
      panel(x - 0.05, x + 0.05, y + 0.9, y + 2.4, 0.06, 0xaca69d)
      panel(x - 1.14, x + 1.14, y + 0.85, y + 0.98, 0.135, 0xe8e5d7)
    }
  }
  for (let j = 1; j < bays; j += 2) panel(j * w - 0.2, j * w + 0.2, 0, h, 0.14, 0x9c9691)
}

// Industrial parcels have high masonry bases, clerestory windows and
// sheet-metal loading doors. Reuse the building's opaque batch.
function warehouseEdge(panel, len, h, seed, street) {
  const siding = [0xc4b59b, 0xbbc0bc, 0xc5bfb1, 0x9d9584][seed % 4]
  panel(0, len, 0, h, 0, siding)
  if (!street || len < 2) return
  const steel = [0x665956, 0x535d5b, 0x775749][seed % 3]
  panel(0, len, 0, h * 0.26, 0.02, 0x94816b)
  panel(0, len, h - 0.26, h + 0.16, 0.08, steel)
  if (len < 6 || h < 3.3) return
  panel(0.36, len - 0.36, h * 0.72, h * 0.86, 0.035, 0x464e54)
  for (let s = 0.21; s < len - 0.21; s += 3.6) panel(s, s + 0.13, 0, h, 0.06, steel)
  const door = Math.min(h * 0.86, 4.7)
  for (let centre = 4.6; centre < len - 3; centre += 23) {
    panel(centre - 2.91, centre + 2.91, 0, door + 0.12, 0.08, steel)
    panel(centre - 2.74, centre + 2.74, 0, door, 0.1, 0x82837b)
    for (let y = 0.38; y < door - 0.08; y += 0.44)
      panel(centre - 2.74, centre + 2.74, y, y + 0.047, 0.12, 0x54534a)
  }
}

// Short wall runs inferred from the street photographs. Each pair follows
// one side of a road. Breaks leave space for driveways and service access.
const vergeRuns = [
  [-3366.2, 2137.1, -3377.5, 2106.2, 0xf2ead3, 2.35],
  [-3365.6, 2135.9, -3381.3, 2141.4, 0xf2ead3, 2.35],
  [-3401, 1995, -3433, 1907, 0x44958d, 2.3],
  [-2895, 1944, -3028, 2004, 0xa3745d, 2.2],
  [-2889, 1961, -3024, 2022, 0x796f5a, 1.1],
  [-2261, 2081, -2264, 1965, 0xd4c6a9, 2],
  [-2134, 2549, -2179, 2499, 0x908277, 2.1],
  [-2182, 2495, -2214, 2443, 0x9e8877, 2],
  [14, 1390, 16, 1454, 0x9e7556, 1],
  [-714, 481, -684, 562, 0x948268, 1.1],
  [-699, 474, -669, 556, 0xd5cac1, 2],
  [612, -1215, 638, -1181, 0xc2b296, 2.5],
  [638, -1181, 704, -1124, 0xc2b296, 2.5],
  [1500, -362, 1644, -411, 0xead9b8, 2.45],
  [1511, -351, 1647, -397, 0xa7795e, 1.3],
]
// The side sign points away from the road and into the factory yard.
for (const [x, z, u, v, side] of yardFrontages) vergeRuns.push([x, z, u, v, 0xb2a38c, 3.2, side])
const vergeWalls = new Map()
for (const [x, z, u, v, color, height, yard = 0] of vergeRuns) {
  const length = hyp(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  for (let s = 1; s < length - 3; s += 5) {
    if (!yard && s % 25 === 21) continue
    const a = x + s * dx,
      b = z + s * dz
    let clear = true
    // Road setbacks for factory yards have already been checked at build time.
    for (let i = 0; i <= 5 && clear; i += yard ? 2.5 : 1) {
      const px = a + i * dx,
        pz = b + i * dz
      if (blocked(px, pz, 0.3) || streetClearance(px, pz)) clear = false
      else if (!yard) {
        const rd = roadAt(px, pz)
        if (rd.d < rd.w / 2 + 1.74) clear = false
      }
    }
    if (!clear) continue
    const wall = { a, b, dx, dz, color, height, yard, gate: yard && s === 6 }
    for (let i = Math.floor((a - 7) / tile); i <= Math.floor((a + 7) / tile); i++)
      for (let j = Math.floor((b - 7) / tile); j <= Math.floor((b + 7) / tile); j++) {
        const key = i * 10000 + j
        if (!vergeWalls.has(key)) vergeWalls.set(key, [])
        vergeWalls.get(key).push(wall)
      }
  }
}

function paintVerge(batch, wall, ox, oz, street) {
  const { a, b, dx, dz, color, height, yard, gate } = wall
  const x = a - ox,
    z = b - oz
  const angle = atan2(dz, dx)
  const h = height <= 1.3 ? 0.54 : gate ? 4.1 : height
  prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.21, 0, h, gate ? 0x767971 : color, 0xd1c3ac, angle)
  if (!street) return
  const at = (s, y, offset = 0) => [x + s * dx - offset * dz, y, z + s * dz + offset * dx]
  const strip = (s, u, y, top, offset, tint) =>
    batch.quad(at(s, y, offset), at(u, y, offset), at(u, top, offset), at(s, top, offset), tint)
  if (gate) {
    for (const s of [0, 5])
      prism(batch, x + s * dx, z + s * dz, 0.36, 0.41, 0, 4.3, 0x796757, 0xb09d8a, angle)
    prism(
      batch,
      x + 2.5 * dx - yard * dz,
      z + 2.5 * dz + yard * dx,
      5.6,
      3.5,
      4.19,
      4.34,
      0x776e62,
      0xb8afa1,
      angle
    )
    for (let s = 0.24; s < 4.8; s += 0.19) strip(s, s + 0.047, 0, 4.1, -yard * 0.118, 0x535650)
    strip(2.45, 2.55, 0, 4.12, -yard * 0.142, 0x504439)
    return
  }
  prism(batch, x, z, 0.3, 0.33, 0, height + 0.25, 0xaa9a87, 0xd5c9ac, angle)
  if (height > 1.3) {
    for (const side of [-1, 1]) {
      const base = color === 0xf2ead3
      strip(0, 5, 0.03, base ? 0.95 : 0.4, side * 0.119, base ? 0xb87952 : 0x806b58)
    }
    return
  }
  const frame = 0x444942
  for (let i = 0; i <= 5; i += 0.31)
    batch.quad(at(i, h), at(i + 0.027, h), at(i + 0.027, 1.9), at(i, 1.9), frame)
  batch.quad(at(0, 1.88), at(5, 1.88), at(5, 1.94), at(0, 1.94), frame)
}

// Villa Bahía. The two street fronts and dirt access are inferred from
// Wilmer Osario’s CC0 photograph and the space between detected houses.
// The exact lot, dimensions and position of the junction are uncertain.
const bahiaCos = cos(0.365),
  bahiaSin = sin(0.365)
const bahiaLots = [
  [8, 2.8, 7.8, 5.6, 4.14, 0xae7a50],
  [-8, 1, 7.9, 7, 6.84, 0x907b6d],
  [-6.2, 7.2, 4.25, 5.4, 2.74, 0x917661],
  [6.4, 7, 4.8, 2.8, 2.96, 0x99816a],
]
function bahiaAccess(x, z) {
  return z > 5756 && z < 5790 && x > -7042 && x < -7008
}
function bahiaBarrier(x, z, r) {
  const u = (x + 7026) * bahiaCos - (z - 5774) * bahiaSin
  const v = (x + 7026) * bahiaSin + (z - 5774) * bahiaCos
  return bahiaLots.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + r && Math.abs(v - b) < d / 2 + r)
}
function bahiaFronts(solid, signs, ox, oz, street) {
  const at = (u, v, y) => [
    -7026 - ox + u * bahiaCos + v * bahiaSin,
    y,
    5774 - oz - u * bahiaSin + v * bahiaCos,
  ]
  const box = (u, v, w, d, low, high, col, roof) => {
    const [x, , z] = at(u, v, 0)
    prism(solid, x, z, w, d, low, high, col, roof, -0.365)
  }
  const iron = 0x453a32,
    cement = 0xb39e88
  for (const [u, v, w, d, h, tint] of bahiaLots) box(u, v, w, d, 0, h, tint, 0xa1937e)
  if (!street) return
  // Recessed shutters behind the apron's concrete posts.
  function front(u, v, w, y, h, col) {
    solid.quad(
      at(u + w / 2, v, y),
      at(u - w / 2, v, y),
      at(u - w / 2, v, y + h),
      at(u + w / 2, v, y + h),
      col
    )
  }
  for (const u of [6.2, 9.88]) {
    front(u, -0.023, 3.31, 0.03, 3.04, iron)
    for (let y = 0.12; y < 3; y += 0.148) front(u, -0.048, 3.24, y, 0.04, 0x79706a)
  }
  for (const u of [4.27, 8, 11.73]) box(u, -0.16, 0.3, 0.42, 0, 3.37, 0xc79c77)
  box(8, -0.55, 8.04, 1.32, 3.08, 3.35, iron)
  box(8, -1.14, 7.96, 0.22, 3.32, 4.72, 0xe9c887)
  if (signs)
    uvQuad(
      signs,
      at(11.83, -1.28, 3.41),
      at(4.17, -1.28, 3.41),
      at(4.17, -1.28, 4.65),
      at(11.83, -1.28, 4.65),
      0xffffff,
      (bahiaSign % 8) / 8 + 0.001,
      1 - (Math.floor(bahiaSign / 8) + 1) / signRows + 0.001,
      0.123,
      1 / signRows - 0.002
    )
  // Unfinished second floor and exposed reinforcement.
  for (const u of [-11.74, -8.12, -4.23]) {
    box(u, -2.59, 0.26, 0.27, 0, 7.05, cement)
    box(u, -2.61, 0.053, 0.053, 7.05, 7.65, iron)
  }
  for (const u of [-9.87, -6.17]) {
    front(u, -2.54, 1.46, 4.32, 1.37, iron)
    for (let t = -0.58; t < 0.7; t += 0.27) front(u + t, -2.59, 0.04, 4.32, 1.37, cement)
  }
  for (const h of [3.27, 6.76]) box(-8, -2.65, 8, 0.44, h, h + 0.26, cement)
  front(-6.04, -2.55, 2.65, 0, 3.2, 0x68615b)
  for (const v of [-1.82, 1, 3.99]) box(-4.01, v, 0.16, 0.28, 0, 7.02, cement)
  for (const [u, v] of [
    [-3.81, -3.41],
    [-3.74, 10.2],
  ]) {
    box(u, v, 0.19, 0.19, 0, 8.27, 0x806a54)
    box(u, v, 2.06, 0.14, 7.77, 7.9, 0x6e5642)
    for (const s of [-0.83, 0, 0.83]) box(u + s, v, 0.078, 0.08, 7.89, 8.08, iron)
  }
  for (const s of [-0.83, 0, 0.83]) {
    let prev = at(-3.81 + s, -3.41, 8)
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      const next = at(-3.81 + s + t * 0.07, -3.41 + 13.61 * t, 8 - 1.7 * t * (1 - t))
      const raised = ([x, y, z]) => [x, y + 0.045, z]
      solid.quad(prev, next, raised(next), raised(prev), iron)
      prev = next
    }
  }
}

const bahiaPath = [-7004, 5756, -7002, 5783, -6995, 5800, -6989, 5817, -6979, 5839]
function bahiaGround(c) {
  c.save()
  c.translate(-7026, 5774)
  c.rotate(-0.365)
  c.fillStyle = '#a57b55'
  c.fillRect(-12.5, -5.87, 25, 15.76)
  c.fillStyle = '#6146349a'
  for (const [u, v, w, d, h] of bahiaLots)
    c.fillRect(u - w / 2 + h * 0.25, v - d / 2 - h * 0.47, w, d)
  c.restore()
  c.beginPath()
  path(c, [-7029, 5767, -7026, 5774, -7024, 5781, -7030, 5787])
  c.lineWidth = 7.3
  c.strokeStyle = '#bc8b5d'
  c.stroke()
  c.beginPath()
  path(c, bahiaPath)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [width, color] of [
    [11, '#96734484'],
    [8, '#bb885a'],
    [5.4, '#c99265'],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.strokeStyle = '#b98052c7'
  c.setLineDash([0.23, 0.38, 1.1, 0.47])
  c.lineWidth = 0.62
  c.stroke()
  c.setLineDash([])
}
