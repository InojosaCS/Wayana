// Tile-local scenery. Draw grounds into the existing canvases and batch
// static objects with the adjoining buildings. Nothing runs per frame.
const unmarkedWays = new Set(unmarkedIndices.map((i) => city.roads[i][3]))
// Two well-used local streets have no center-line paint in the reference
// photographs. OSM records their widths but not the state of the markings.
for (const [name, , , p] of city.roads) {
  if (name === 'Calle 02' && p[0] > 1170 && p[0] < 1630 && p[1] > -428 && p[1] < -233)
    unmarkedWays.add(p)
  if (name === 'Calle 01' && p[0] < -8500 && p[1] > 3800 && p[1] < 5200) unmarkedWays.add(p)
}
const streetPlans = new Map()
function registerPlan(p, kind, part, pad) {
  const [x, z, u, v] = bounds(p)
  for (let i = Math.floor((x - pad) / tile); i <= Math.floor((u + pad) / tile); i++)
    for (let j = Math.floor((z - pad) / tile); j <= Math.floor((v + pad) / tile); j++) {
      const key = i * 10000 + j
      if (!streetPlans.has(key))
        streetPlans.set(key, { diamonds: [], rails: [], parcels: [], lines: [], grass: [] })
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

// Punta Cuchillo. Basin edges and fill colours inferred at ten-metre
// resolution from the shipped 2024 Sentinel scene. The port outline comes
// from OSM, as do the substation, works, power corridor and grass boundaries.
const inferredParcels = [
  [
    'red',
    [
      -9740, -1200, -9610, -1360, -9550, -1400, -9280, -1200, -9250, -1100, -9300, -800, -9460, -710,
      -9710, -740, -9780, -810, -9770, -1000, -9740, -1200,
    ],
  ],
  [
    'red',
    [
      -9930, -1190, -9890, -1240, -9820, -1230, -9750, -1140, -9780, -1040, -9910, -1110, -9930,
      -1190,
    ],
  ],
  ['dark', [-9620, -1300, -9550, -1370, -9410, -1270, -9480, -1170, -9620, -1170, -9620, -1300]],
  ['orange', [-9470, -1170, -9390, -1245, -9315, -1190, -9285, -1100, -9340, -1070, -9470, -1170]],
  ['mud', [-9520, -1450, -9430, -1540, -9270, -1410, -9350, -1320, -9520, -1450]],
  ['mud', [-9300, -1610, -9140, -1450, -9054, -1531, -9222, -1694, -9300, -1610]],
  ['darkMud', [-8980, -1600, -9160, -1760, -9207, -1710, -9037, -1546, -8980, -1600]],
  // Caronoco helipad. Keep the surveyed pad clear of generated vegetation.
  ['earth', [-1086, -2830, -1076, -2824, -1082, -2814, -1092, -2820, -1086, -2830]],
  // Open southern lot beside Calle 02, behind the low kerb at Los Saltos.
  ['earth', [1225, -258, 1272, -273, 1280, -237, 1240, -221, 1225, -258]],
  ['cream', [-9140, -1750, -9000, -1890, -8830, -1720, -8980, -1570, -9140, -1750]],
  ['sand', [-9020, -1925, -8820, -2100, -8580, -1870, -8800, -1780, -9020, -1925]],
]
const parcelTints = {
  red: '#b74e30da',
  dark: '#953b23ab',
  orange: '#db7751aa',
  mud: '#614e34aa',
  darkMud: '#716849df',
  cream: '#ac9a62',
  sand: '#d4af65',
  earth: '#a2805ab5',
  substation: '#aa9980',
  pier: '#a5927c',
}
for (const [kind, p] of [...serviceParcels, ...inferredParcels])
  registerPlan(p, 'parcels', { kind, p }, 8)
for (const route of powerRoutes)
  for (let k = 2; k < route.length; k += 2) {
    const p = route.slice(k - 2, k + 2)
    if (hyp(p[2] - p[0], p[3] - p[1]) > 6) registerPlan(p, 'lines', p, 7)
  }
for (const i of grassIndices) {
  const p = city.areas[i][1]
  registerPlan(p, 'grass', p, 2)
}

function serviceGround(c, parcel) {
  const { kind, p } = parcel
  c.save()
  c.beginPath()
  path(c, p)
  c.fillStyle = parcelTints[kind]
  c.fill()
  if (kind === 'earth') {
    c.clip()
    c.globalAlpha = 0.4
    c.strokeStyle = '#8e6546'
    c.lineWidth = 4
    c.setLineDash([26, 4, 2, 4])
    c.stroke()
  } else if (kind === 'substation' || kind === 'pier') {
    c.clip()
    const [x, z, u, v] = bounds(p)
    const pier = kind === 'pier'
    c.fillStyle = pier ? '#865239' : '#635f5a'
    c.translate((u + x) / 2, (z + v) / 2)
    c.rotate(-0.785398)
    const span = hyp(u - x, v - z)
    for (let h = -span; h < span; h += pier ? 6 : 13) {
      c.fillRect(-span, h, 2 * span, pier ? 1.6 : 2.4)
      c.fillStyle = '#bdb6a6'
      c.fillRect(-span, h - 0.9, 2 * span, 0.7)
      c.fillStyle = '#655c55'
      for (let k = -span; k < span; k += 18) c.fillRect(k, h - 2, 6, 4)
    }
  } else {
    c.lineJoin = 'round'
    c.lineWidth = 7
    c.strokeStyle = '#754532'
    c.stroke()
    c.lineWidth = 5
    c.strokeStyle = '#cc9364'
    c.stroke()
  }
  c.restore()
}

function transmissionSpan(batch, p, ox, oz, span, street) {
  const [x, z, u, v] = p
  if (x < ox || x >= ox + span || z < oz || z >= oz + span) return
  const length = hyp(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const at = (s, h, d) => [x - ox + s * dx - d * dz, h, z - oz + s * dz + d * dx]
  const wire = (a, b, r, col) => {
    const edge = ([x, y, z]) => [x, y + r, z]
    batch.quad(a, b, edge(b), edge(a), col)
  }
  const steel = 0x5b605b
  const rd = roadAt(x, z)
  if (rd.d > rd.w / 2 + 2 && !blocked(x, z, 1.4)) {
    if (street) {
      for (const sign of [-1, 1]) {
        batch.quad(
          at(0, 0, sign * 2.2),
          at(0, 0, sign * 2.53),
          at(0, 22, sign * 0.68),
          at(0, 22, sign * 0.36),
          steel
        )
        batch.quad(
          at(sign * 2.2, 0, 0),
          at(sign * 2.53, 0, 0),
          at(sign * 0.68, 22, 0),
          at(sign * 0.36, 22, 0),
          steel
        )
        for (let i = 0; i < 6; i++)
          wire(
            at(0, i * 3.5, sign * (2.2 - i * 0.3)),
            at(0, (i + 1) * 3.5, -sign * (1.9 - i * 0.3)),
            0.19,
            steel
          )
      }
    } else batch.pole(x - ox, 0, z - oz, 0.42, 22, steel)
    for (const y of [17, 21]) {
      wire(at(0, y, -4.1), at(0, y, 4.1), 0.32, steel)
      for (const side of [-1, 1]) wire(at(0, y - 1.35, 0), at(0, y, 4.1 * side), 0.23, steel)
    }
  }
  if (!street) return
  for (const d of [-4, 0, 4]) {
    const y = d ? 17 : 22
    let a = at(0, y, d)
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      const b = at(length * t, y - Math.min(14, length * 0.095) * t * (1 - t), d)
      wire(a, b, 0.064, 0x363737)
      a = b
    }
  }
}

// Perpendicular parking in the commercial centre. Leave the crossing
// streets and pedestrian approaches clear and share the existing vehicle pool.
const palmarAngle = atan2(48.5, 102)
const palmarCos = cos(palmarAngle),
  palmarSin = sin(palmarAngle)
function palmarApron(x, z) {
  if (x < 1365 || x > 1482 || z < -2130 || z > -2051) return false
  const s = (x - 1372.4) * palmarCos + (z + 2115) * palmarSin
  const d = (z + 2115) * palmarCos - (x - 1372.4) * palmarSin
  return s > 4 && s < 109 && Math.abs(d) < 11.1
}
function palmarParking() {
  const bays = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      if ((i * 7 + side) % 5 === 0) continue
      const s = 10 + i * 3.16
      const x = 1372.4 + s * palmarCos - side * 7.27 * palmarSin
      const z = -2115 + s * palmarSin + side * 7.27 * palmarCos
      const road = roadAt(x, z)
      if (blocked(x, z, 2.5) || road.d < road.w / 2 + 2.72) continue
      bays.push({
        x,
        z,
        angle: palmarAngle + (i % 3 ? 0 : Math.PI),
        color: paintColors[(i + side + 9) % paintColors.length],
      })
    }
  }
  return bays
}

function streetClearance(x, z, tree = true) {
  if (tree) {
    // Keep the Calle 04 pickup and its car camera clear of generated trees.
    if (x > 1496 && x < 1527 && z > -210 && z < -180) return true
    for (const p of olderAprons)
      if (Math.abs(x - p[0]) < 118 && Math.abs(z - p[1]) < 118 && inside(x, z, p)) return true
  }
  if (palmarApron(x, z)) return true

  if (bahiaAccess(x, z)) return true
  if (z > 5751 && z < 5845 && Math.abs(x + 7003 - Math.max(0, z - 5780) * 0.4) < 7.2) return true
  const plans = streetPlans.get(streetKey(x, z))
  if (!plans) return false
  for (const parcel of plans.parcels)
    if (parcel.kind !== 'reeds' && inside(x, z, parcel.p)) return true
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
  if (streetFixtureNear(x, z, r)) return true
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
    c.save()
    c.clip()
    c.translate(f.x, f.z)
    c.rotate(0.35)
    c.fillStyle = '#dfbd9ada'
    for (let i = -28; i < 34; i += 2.3) {
      c.fillRect(-34, i, 68, 0.076)
      c.fillRect(i, -32, 0.08, 68)
    }
    c.restore()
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
    if (i === 4) {
      if (street && f.id === 134888038)
        batch.quad(
          stop(i, 4.68),
          stop(i + 0.022, 4.68),
          stop(i + 0.022, 6.26, 6.71),
          stop(i, 6.26, 6.71),
          steel
        )
      continue
    }
    batch.quad(stop(i, 0), stop(i + 1, 0), stop(i + 1, 0.38), stop(i, 0.38), wall)
    if (!street) continue
    for (const h of [0.43, 1.34, 2.9, 4.64]) {
      batch.quad(stop(i, h), stop(i + 1, h), stop(i + 1, h + 0.056), stop(i, h + 0.056), steel)
    }
    if (f.id === 134888038) {
      // Return the top of the backstop toward the pitch. The diagonal grid
      // is deliberately coarser than chain link to limit aliasing at speed.
      batch.quad(
        stop(i, 4.68),
        stop(i + 0.022, 4.68),
        stop(i + 0.022, 6.26, 6.71),
        stop(i, 6.26, 6.71),
        steel
      )
      batch.quad(
        stop(i, 6.22, 6.71),
        stop(i + 1, 6.22, 6.71),
        stop(i + 1, 6.29, 6.71),
        stop(i, 6.29, 6.71),
        steel
      )
      for (let k = -8; k < 6; k++) {
        const a = Math.max(0, k / 6),
          b = Math.min(1, k / 6 + 1.61)
        if (b <= a) continue
        for (const flip of [-1, 1]) {
          const wire = (t, shift) =>
            stop(i + (flip > 0 ? t : 1 - t), 0.4 + (t - k / 6) * 2.56 + shift)
          batch.quad(wire(a, 0), wire(b, 0), wire(b, 0.015), wire(a, 0.015), steel)
        }
      }
    }
    for (let k = 1; k < 8; k++) {
      const t = i + k / 8
      batch.quad(stop(t, 0.38), stop(t + 0.007, 0.38), stop(t + 0.007, 4.68), stop(t, 4.68), steel)
    }
  }
  // Angled covered stand along the third-base line at Los Criollitos.
  if (f.id === 134888038) {
    for (const [u, v] of [
      [-29, 64],
      [6, 78],
    ]) {
      const [x, , z] = point(u, v, 0)
      batch.pole(x, 0, z, 0.14, 16.8, 0x666966)
      for (let i = -2; i <= 2; i++)
        for (const y of [15.9, 16.6])
          prism(batch, x + i * 0.58, z, 0.44, 0.3, y, y + 0.43, 0x504f4b, steel, 0)
    }
    const stand = (s, t, y) => point(-16.5 - (s + t) * 0.707, 6.5 + (s - t) * 0.707, y)
    const angle = atan2(f.dz - f.dx, f.dx + f.dz)
    for (let i = 0; i < 7; i++) {
      const [x, , z] = stand(0, i - 3, 0)
      prism(batch, x, z, 18, 1, 0, 0.55 + i * 0.45, 0x9e805f, 0xe1d4bd, angle)
    }
    for (const end of [-1, 1]) {
      const face = (t, h) => stand(end * 9.1, t, h)
      batch.quad(face(-3.6, 0), face(3.6, 0), face(3.6, 0.94), face(-3.6, 0.94), 0xc98043)
      batch.quad(face(-3.3, 1.45), face(3.1, 4.29), face(3.1, 4.39), face(-3.3, 1.55), steel)
      for (let i = -3; i <= 3; i++) {
        const y = 2.78 + 0.45 * i
        batch.quad(
          face(i, y - 1),
          face(i + 0.069, y - 1),
          face(i + 0.069, y + 0.12),
          face(i, y + 0.12),
          steel
        )
      }
      for (let k = 0; k < 5; k++) {
        const t = -4 + k * 1.6,
          h = 6.3 - k * 0.2
        batch.quad(
          face(t, h),
          face(t + 0.78, h - 0.58),
          face(t + 0.87, h - 0.58),
          face(t + 0.09, h),
          steel
        )
        batch.quad(
          face(t + 0.78, h - 0.58),
          face(t + 1.6, h - 0.2),
          face(t + 1.69, h - 0.2),
          face(t + 0.87, h - 0.58),
          steel
        )
      }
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

function paintStreetscape(c, data, ox, oz, span, solid, signs, leaves) {
  const street = span === tile
  renderFixtures(solid, ox, oz, span, street)
  if (street) roadsideHardware(solid, data[0], ox, oz)
  const tracks = new Set(),
    infrastructure = new Set(),
    cables = new Set(),
    fields = new Set()
  for (let i = ox; i < ox + span; i += tile)
    for (let j = oz; j < oz + span; j += tile) {
      const walls = vergeWalls.get(streetKey(i, j))
      if (walls)
        for (const wall of walls)
          if (wall.a >= i && wall.a < i + tile && wall.b >= j && wall.b < j + tile)
            paintVerge(solid, wall, ox, oz, street, leaves)
      const plans = streetPlans.get(streetKey(i, j))
      if (!plans) continue
      for (const parcel of plans.parcels) infrastructure.add(parcel)
      for (const p of plans.lines) cables.add(p)
      for (const p of plans.rails) tracks.add(p)
      for (const f of plans.diamonds) fields.add(f)
    }
  c.save()
  if (street) {
    paintMargins(c, leaves, data[0], ox, oz)
    if (ox < 2020 && ox + tile > 0 && oz < 2000 && oz + tile > 970)
      residentialPavement(c, data[0], ox, oz)
    avenueFixtures(solid, ox, oz, signs, leaves)
    olderRoads(c, solid, leaves, ox, oz)
    streetBalconies(solid, ox, oz)
    roadDrainage(c, ox, oz)
  }
  paintBoulevards(c, data[0], ox, oz, span, leaves, signs)
  for (const parcel of infrastructure) {
    if (parcel.kind !== 'reeds') serviceGround(c, parcel)
    else {
      // Preserve exact inlets and islands under the coarser vegetation mask.
      c.save()
      c.beginPath()
      for (const water of data[3]) for (const ring of water) path(c, ring)
      c.clip('evenodd')
      c.beginPath()
      path(c, parcel.p)
      c.lineJoin = 'round'
      c.strokeStyle = '#334d378a'
      c.lineWidth = 27
      c.stroke()
      c.lineWidth = 11
      c.strokeStyle = '#334b3796'
      c.stroke()
      c.fillStyle = '#1b3f1ef5'
      c.fill()
      c.clip()
      const [x, z, u, v] = bounds(parcel.p)
      c.fillStyle = '#3d532799'
      for (let j = Math.ceil(Math.max(z, oz - 20) / 19); j <= Math.min(v, oz + span + 20) / 19; j++)
        for (
          let i = Math.ceil(Math.max(x, ox - 20) / 23);
          i <= Math.min(u, ox + span + 20) / 23;
          i++
        ) {
          const n = (Math.imul(i, 8723197) ^ Math.imul(j, 137471)) >>> 0
          c.beginPath()
          c.ellipse(
            i * 23 + (n % 27),
            j * 19 + ((n >>> 13) % 23),
            4 + (n % 15),
            2 + (n % 9),
            (n % 19) * 0.17,
            0,
            TAU
          )
          c.fill()
        }
      c.restore()
    }
  }
  if (ox < -9590 && ox + span > -10035 && oz < -1220 && oz + span > -1590) {
    // Bauxilum wharf. Link the surveyed pier to the bank with approximate
    // conveyor trestles. They are part of the wharf, not drivable bridges.
    for (const [x, z, u, v] of [
      [-9894, -1393, -9800, -1300],
      [-9770, -1559, -9678, -1462],
    ]) {
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(u, v)
      c.strokeStyle = '#644438'
      c.lineWidth = 8
      c.stroke()
      c.strokeStyle = '#d5ac74'
      c.lineWidth = 3
      c.stroke()
      if (x >= ox && x < ox + span && z >= oz && z < oz + span) {
        prism(solid, x - ox, z - oz, 16, 23, 0, 9, 0x8b5934, 0xba622b, -0.78)
        prism(solid, x - ox, z - oz, 11, 16, 9, 16, 0x804426, 0xd4985a, -0.78)
      }
    }
  }
  // Asphalt pad and landing mark at the Caronoco helipad (OSM 1447796905).
  if (ox < -1075 && ox + span > -1092 && oz < -2810 && oz + span > -2834) {
    c.save()
    c.translate(-1084, -2822)
    c.rotate(0.53)
    c.fillStyle = '#615f57'
    c.fillRect(-6, -6, 12, 12)
    c.fillStyle = '#fff1cc'
    c.fillRect(-2, -3, 0.74, 6)
    c.fillRect(1.26, -3, 0.74, 6)
    c.fillRect(-2, -0.37, 4, 0.74)
    c.restore()
  }
  for (const p of cables) transmissionSpan(solid, p, ox, oz, span, street)
  if (ox < -6970 && ox + span > -7050 && oz < 5850 && oz + span > 5740) {
    bahiaGround(c)
    if (ox <= -7026 && ox + span > -7026 && oz <= 5774 && oz + span > 5774)
      bahiaFronts(solid, signs, ox, oz, street, leaves)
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

// Dry shoulders and driveway aprons observed along this subset of roads.
// Kept out of the navigation grid. Each outline stays inside the gap between
// surveyed carriageway edges and buildings.
const olderAprons = [
  [-3406, 1994, -3422, 1948, -3418, 1947, -3402, 1993, -3406, 1994],
  [77, 428, 167, 396, 171, 409, 80, 441, 77, 428],
  [1251, -267, 1277, -275, 1280, -263, 1255, -254, 1251, -267],
  [1405, -2084, 1385, -2094, 1387, -2099, 1407, -2089, 1405, -2084],
  [638, 233, 703, 211, 706, 218, 641, 240, 638, 233],
]

// Fronts along the mixed-use streets of Unare, Los Saltos and Arivana.
// Endpoints follow mapped building edges. Heights and modules are estimates
// from the street photos. Add only projecting upper floors and awnings here,
// leaving the existing footprints, doors and navigation model untouched.
const streetBays = [
  // x, z, x2, z2, style, storeys above ground, bays
  [-3442, 1977.5, -3430, 1974, 'guanipa', 1, 3],
  [-3430, 1974, -3431.5, 1968, 'guanipa', 1, 2],
  [-3428.5, 1967, -3431, 1958.5, 'guanipa', 1, 2],
  [-3435.7, 1950.1, -3440.1, 1937.9, 'guanipa', 1, 3],
  [-3421.74, 1940.3, -3414.67, 1960.07, 'guanipa', 1, 4],
  [-2288, 2063.3, -2288.2, 2033.1, 'guarapiche', 1, 5],
  [-2289.6, 2012.8, -2290, 1998.3, 'guarapiche', 1, 3],
  [1542.7, -386.8, 1553.3, -390.2, 'saltos', 1, 2],
  [1554.2, -387.4, 1564, -390.5, 'saltos', 1, 2],
  [1558.4, -407.5, 1538.1, -401, 'saltos', 1, 4],
  [1576.1, -367.1, 1555.2, -360.9, 'saltos', 1, 3],
  [1607.9, -406.9, 1618.9, -410.8, 'saltos', 1, 2],
  [1209.8, -276.4, 1264.9, -292, 'melia', 6, 9],
  [1264.9, -292, 1248.5, -349.2, 'melia', 6, 8],
  [667.7, 236.3, 648.3, 243, 'arivana', 4, 4],
  [690.1, 228.5, 670.8, 235.2, 'arivana', 4, 4],
  [712.6, 220.7, 693.3, 227.4, 'arivana', 4, 4],
]
const streetElevations = new Map()
for (const run of streetBays) {
  const [x, z, u, v, style] = run
  const id = streetKey(x, z)
  if (!streetElevations.has(id)) streetElevations.set(id, [])
  streetElevations.get(id).push(run)
  if (style === 'guanipa' || style === 'saltos') {
    const length = hyp(u - x, v - z)
    const a = (x + u) / 2 + (v - z) / length,
      b = (z + v) / 2 - (u - x) / length
    const block = cell(a, b)[1].find((part) => inside(a, b, part[2]))
    if (block) block[0] = Math.max(block[0], style === 'guanipa' ? 7.24 : 6.8)
  }
}
function streetBalconies(batch, ox, oz) {
  const runs = streetElevations.get(streetKey(ox, oz))
  if (!runs) return
  for (const [x, z, u, v, style, floors, count] of runs) {
    const length = hyp(u - x, v - z),
      dx = (u - x) / length,
      dz = (v - z) / length,
      angle = atan2(dz, dx)
    const point = (s, y, d) => [x - ox + s * dx - d * dz, y, z - oz + s * dz + d * dx]
    const surface = (a, b, low, high, depth, col) =>
      batch.quad(
        point(a, low, depth),
        point(b, low, depth),
        point(b, high, depth),
        point(a, high, depth),
        col
      )
    const box = (s, y, d, w, h, t, col) => {
      const [i, , j] = point(s, y, d)
      prism(batch, i, j, w, t, y, y + h, col, col, angle)
    }
    const guanipa = style === 'guanipa',
      arivana = style === 'arivana',
      saltos = style === 'saltos',
      melia = style === 'melia'
    const stucco = arivana ? 0x884936 : melia ? 0xc7ad84 : saltos ? 0xf0dfc3 : 0xeadcba
    const rail = guanipa ? 0x478584 : arivana ? 0x653a27 : 0xa79781
    const pitch = arivana ? 3.67 : melia ? 3.12 : 3.27
    const bottom = arivana ? 3.61 : melia ? 3.15 : saltos ? 3.42 : 3.9
    const height = bottom + floors * pitch
    surface(0, length, bottom, height, 0.21, stucco)
    box(length / 2, height - 0.14, 0.42, length + 0.22, 0.29, 1.14, stucco)
    const w = length / count
    for (let i = 0; i < count; i++) {
      const a = i * w,
        b = a + w,
        m = (a + b) / 2
      const balcony = guanipa || ((melia || arivana) && i % 3 === 1)
      if (saltos || balcony)
        box(
          a + 0.12,
          bottom - 0.19,
          0.64,
          0.27,
          height - bottom + (saltos ? 0.74 : 0.33),
          1.64,
          stucco
        )
      if (style === 'guarapiche' || guanipa) {
        const col = [0xa55736, 0x336b73, 0x8d6b3f][i % 3]
        batch.quad(
          point(a, 3.12, 0.2),
          point(b - 0.14, 3.12, 0.2),
          point(b - 0.14, 2.73, 1.87),
          point(a, 2.73, 1.87),
          col
        )
        surface(a, b - 0.14, 2.48, 2.73, 1.87, col)
      }
      for (let j = 0; j < floors; j++) {
        const base = bottom + j * pitch
        const sill = base + (balcony ? 0.2 : 0.9)
        const dark = melia ? 0x403933 : arivana ? 0x392e27 : 0x374849
        surface(a + w * 0.22, b - w * 0.22, sill, base + 2.42, 0.25, dark)
        surface(m - 0.043, m + 0.043, sill, base + 2.44, 0.29, 0xb6ac9d)
        if (!balcony) {
          box(m, sill - 0.12, 0.39, w * 0.62, 0.13, 0.47, rail)
          if (arivana && (i + j) % 3 !== 0) {
            box(b - 0.48, sill + 0.03, 0.51, 0.83, 0.62, 0.59, 0xb8aca0)
            surface(b - 0.76, b - 0.32, sill + 0.17, sill + 0.54, 0.82, 0x5a534c)
          }
          continue
        }
        const d = arivana ? 1.36 : 1.14
        box(m, base - 0.14, d / 2, w, 0.18, d + 0.19, stucco)
        surface(a, b, base + 0.04, base + 0.17, d, rail)
        surface(a, b, base + 0.93, base + 1.03, d, rail)
        if (guanipa)
          for (let s = a + 0.2; s < b; s += 0.31)
            surface(s, s + 0.053, base + 0.17, base + 0.97, d, rail)
        else surface(a + 0.18, b - 0.17, base + 0.17, base + 0.75, d, rail)
      }
    }
  }
}

function olderRoads(c, batch, leaves, ox, oz) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  c.fillStyle = '#a38363ad'
  for (const p of olderAprons) {
    if (Math.abs(p[0] - ox) > tile + 115 || Math.abs(p[1] - oz) > tile + 115) continue
    c.beginPath()
    path(c, p)
    c.fill()
  }
  // A row of light poles accompanies the opposite side of Paseo Caroní.
  if (owns(664, 213)) {
    for (let i = 0; i < 4; i++) {
      const x = 646 + i * 38 - ox,
        z = 215 - i * 14 - oz
      batch.pole(x, 0, z, 0.096, 8.3, 0x656d67)
      for (const side of [-1, 1]) {
        const at = (s, y) => [x + s * 0.34 * side, y, z + s * 0.94 * side]
        batch.quad(at(0, 8.1), at(1.44, 9.41), at(1.44, 9.55), at(0, 8.24), 0x585f57)
        batch.quad(at(1.44, 9.41), at(2.8, 9.68), at(2.8, 9.81), at(1.44, 9.55), 0x454d4b)
      }
    }
  }
  // A transformer and secondary lines follow the stores on Guanipa.
  if (owns(-3408, 1975)) {
    const at = (s, y, v = 0) => [
      -3408 - ox - 0.33 * s + 0.944 * v,
      y,
      1975 - oz - 0.944 * s - 0.33 * v,
    ]
    for (const s of [0, 29, 58]) {
      const [x, , z] = at(s, 0)
      batch.pole(x, 0, z, 0.147, 9.21, 0x675544)
      for (const y of [7.91, 8.76])
        batch.quad(
          at(s, y, -1.36),
          at(s, y, 1.36),
          at(s, y + 0.09, 1.36),
          at(s, y + 0.09, -1.36),
          0x575047
        )
      for (const v of [-1, -0.42, 0.42, 1]) {
        const [u, , w] = at(s, 0, v)
        batch.pole(u, 8.84, w, 0.06, 0.21, 0x514527)
        if (s === 58) continue
        for (let n = 0; n < 4; n++) {
          const t = n * 0.25,
            a = s + 29 * t,
            b = a + 7.25
          const h = 9.04 - 3.32 * t * (1 - t),
            k = 9.04 - 3.32 * (t + 0.25) * (0.75 - t)
          batch.quad(at(a, h, v), at(b, k, v), at(b, k + 0.044, v), at(a, h + 0.044, v), 0x282727)
        }
      }
    }
    for (const v of [-0.56, 0.56]) {
      const [x, , z] = at(0, 0, v)
      batch.pole(x, 6.3, z, 0.27, 1.06, 0x858e94)
      batch.pole(x, 7.36, z, 0.31, 0.1, 0x494f51)
    }
  }
  // The distribution line crosses both carriageways near the shops.
  if (owns(-2261, 2054)) {
    for (const [x, z, h] of [
      [-2261, 2054, 8.7],
      [-2286, 2055, 7.8],
    ]) {
      batch.pole(x - ox, 0, z - oz, 0.115, h, 0x726250)
      prism(batch, x - ox, z - oz, 0.09, 2.3, h - 0.56, h - 0.46, 0x564335, 0x625b49, 0.03)
    }
    for (const v of [-0.95, 0, 0.95]) {
      const point = (t, y) => [
        -2261 - ox - 25 * t,
        y + 8.24 - 0.9 * t - 3.1 * t * (1 - t),
        2054 - oz + t + v,
      ]
      for (let t = 0; t < 1; t += 0.25)
        batch.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.041), point(t, 0.041), 0x332c27)
    }
    for (let i = 0; i < 2; i++) {
      prism(batch, -2262.7 - ox, 2051 - oz + i * 0.94, 0.56, 0.67, 0.06, 0.87, 0x354739, 0x4d674d, 0)
      prism(batch, -2262.7 - ox, 2051 - oz + i * 0.94, 0.63, 0.7, 0.86, 0.95, 0x36533c, 0x749062, 0)
    }
  }
  // Courtyard light and fence at the sports ground on Churum Merú.
  if (owns(-688, 507)) {
    batch.pole(-688 - ox, 0, 507 - oz, 0.15, 8.9, 0x85847d)
    prism(batch, -688 - ox, 507 - oz, 1.23, 0.61, 8.37, 9.14, 0x636760, 0x99988d, -0.36)
    prism(batch, -688.13 - ox, 506.7 - oz, 1.13, 0.04, 8.51, 9.01, 0xebe3c5, 0xbeb9ac, -0.36)
  }
  // Chilemex. The divider on Estados Unidos is partly overgrown.
  // Keep the edge of the carriageway and its cross streets clear.
  if (owns(627, -1220) && leaves) {
    const line = [
      [627, -1220],
      [629, -1216],
      [633, -1212],
      [637, -1208],
      [641, -1204],
      [646, -1200],
      [650, -1196],
      [655, -1192],
      [659, -1188],
      [663, -1184],
      [668, -1180],
    ]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      for (let j = 0; j < 5; j++) {
        const a = x + ((u - x) * j) / 5,
          b = z + ((v - z) * j) / 5
        weedClump(leaves, a - ox, b - oz, 0.76 + 0.34 * sin(i * 13 + j))
        weedClump(leaves, a - ox + 0.32, b - oz - 0.51, 0.52 + 0.18 * cos(i * 7 + j))
      }
    }
    plant(leaves, 641 - ox, -1204 - oz, 6.7, false, 0.42, 0xa19d8b)
  }
  // Roadside information panel and service lines along Las Américas.
  if (owns(710, -805)) {
    const x = 710 - ox,
      z = -805 - oz
    batch.pole(x, 0, z, 0.053, 2.38, 0x55565a)
    prism(batch, x, z, 0.68, 0.1, 1.61, 2.58, 0x1e485b, 0x787664, 0.71)
    for (const [y, tint] of [
      [1.69, 0x4e947f],
      [2.3, 0xe8e5dd],
      [2.41, 0xe8e5dd],
    ])
      prism(batch, x + 0.051, z - 0.06, 0.57, 0.06, y, y + 0.072, tint, tint, 0.71)
    for (const [x, z] of [
      [734, -808],
      [705, -775],
    ]) {
      batch.pole(x - ox, 0, z - oz, 0.081, 7.5, 0x6c6759)
      prism(batch, x - ox, z - oz, 1.58, 0.11, 7.23, 7.35, 0x615a50, 0x665b45, 0.71)
    }
    for (const s of [-0.59, 0.59]) {
      const point = (t, h) => [
        734 - ox - 29 * t + s * 0.76,
        7.31 + h - 3 * t * (1 - t),
        -808 - oz + 33 * t + s * 0.65,
      ]
      for (let i = 0; i < 4; i++) {
        const t = i / 4
        batch.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.037), point(t, 0.037), 0x4c4237)
      }
    }
  }
  if (!leaves) return
  for (const [x, z, h] of [
    [-2273.7, 2054, 11],
    [-2274.2, 2037, 9.5],
    [-2275.1, 2015, 11],
    [-2276, 1980, 8.4],
    [-1107, 2768, 10.5],
    [-1123, 2778.7, 12.3],
    [-1145.2, 2791.4, 11.1],
    [13.4, 1415.8, 10.8],
    [13.2, 1425.8, 9.8],
    [12.9, 1441.8, 9.2],
    [1552, -365.5, 11.2],
    [1560, -367.8, 10.8],
    [1578, -374.5, 9.1],
    [727, -825.7, 11.4],
    [719.1, -817, 11.6],
    [696, -791, 9.7],
    [624, -1226, 7.8],
  ]) {
    if (!owns(x, z)) continue
    const road = roadAt(x, z)
    if (road.d < road.w / 2 + 0.35 || blocked(x, z, 0.12)) continue
    plant(leaves, x - ox, z - oz, h, false, x * 0.017, 0xb2c4a8)
    c.beginPath()
    c.ellipse(x + 3, z - 2.5, h * 0.49, h * 0.33, -0.69, 0, TAU)
    c.fillStyle = '#191c2d72'
    c.fill()
  }
}

// A shallow runnel leaves a dark rim on the asphalt. Static colour from
// the existing sky and vegetation palette keeps these isolated wet patches
// inexpensive, without a reflection pass on every street tile.
function roadDrainage(c, ox, oz) {
  const patch = (x, z, angle, w, l) => {
    if (x < ox - l || x >= ox + tile + l || z < oz - l || z >= oz + tile + l) return
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.scale(w, l)
    c.beginPath()
    for (let k = 0; k < 38; k++) {
      const a = (TAU * k) / 38
      const r = 0.94 + 0.063 * sin(12 * a) + 0.12 * cos(7 * a)
      if (k === 0) c.moveTo(r, 0)
      else c.lineTo(cos(a) * r, sin(a) * r)
    }
    c.closePath()
    c.strokeStyle = '#31291ca8'
    c.lineWidth = 0.12
    c.stroke()
    c.fillStyle = '#4b5c68'
    c.fill()
    c.clip()
    c.fillStyle = '#87a3ba'
    c.fillRect(-0.47, -1.12, 1.62, 2.24)
    c.fillStyle = '#5b6a58'
    for (let i = 0; i < 18; i++) c.fillRect(-0.62, i * 0.12 - 1.1, 0.38 + 0.3 * sin(i * 3), 0.15)
    c.fillStyle = '#e3edf066'
    for (let k = 0; k < 18; k++)
      c.fillRect(0.21 + 0.31 * sin(k * 3), 0.79 * cos(k), 0.12 + (k % 3) * 0.054, 0.024)
    c.restore()
  }
  patch(-3415.35, 1973.6, -0.335, 0.71, 4.77)
  patch(-3423.2, 1951.1, -0.335, 0.51, 3.7)
  patch(-2264.45, 2051, -0.031, 0.47, 4.8)
  patch(18.08, 1416, -0.03, 1.09, 6.03)
  patch(17.93, 1427, -0.03, 0.62, 3.21)
  patch(-8834.7, 4560.6, -0.782, 1.27, 4.73)
  patch(-8832.8, 4563.7, 0.782, 0.64, 2.91)
}

// The wide graded verges in the western corridor are especially visible at
// driver height. Use short strips in the existing tile texture and sparse
// tapered geometry. The many smaller grass polygons are OSM medians.
function weedClump(leaves, x, z, h, width = h * 1.24) {
  // Reuse the leafy upper portion of the existing tree sheet for low scrub
  // rather than adding a new alpha texture or another draw per tile.
  if (!leaves) return
  const spin = x * 0.63 + z * 0.72
  const tint = h > 1.4 ? 0xacb692 : 0xefe09b
  for (const a of [spin, spin + Math.PI / 2]) {
    const dx = cos(a) * width,
      dz = sin(a) * width
    uvQuad(
      leaves,
      [x - dx, -0.08, z - dz],
      [x + dx, -0.08, z + dz],
      [x + dx, h, z + dz],
      [x - dx, h, z - dz],
      tint,
      0.004,
      0.586,
      0.492,
      0.407
    )
  }
}
function paintMargins(c, leaves, roads, ox, oz) {
  const grass = streetPlans.get(streetKey(ox, oz))?.grass
  for (const [name, width, bridge, p, direction] of roads) {
    const motorway = name === 'Autopista Guayana'
    const south = name === 'Avenida Atlántico'
    const industrial = ox < -6600 && oz > 1800 && width === 7
    if (
      !name ||
      bridge ||
      width < 7 ||
      width > 15 ||
      (!motorway && !south && !industrial && !(direction && grass?.length))
    )
      continue
    const radius = width / 2
    const step = motorway ? 3.4 : industrial ? 4 : 5.4
    for (let i = 2; i < p.length; i += 2) {
      const a = p[i - 2],
        b = p[i - 1],
        len = hyp(p[i] - a, p[i + 1] - b)
      if (len < 4) continue
      const dx = (p[i] - a) / len,
        dz = (p[i + 1] - b) / len
      // Clip by station before sampling very long motorway segments.
      const mid = (ox + tile / 2 - a) * dx + (oz + tile / 2 - b) * dz
      const from = Math.max(1, Math.floor((mid - 131) / step) * step + 1)
      for (let s = from; s < len - 1 && s < mid + 131; s += step) {
        for (const side of [-1, 1]) {
          const shift = side * (radius + 1.41)
          const x = a + s * dx - shift * dz,
            z = b + s * dz + shift * dx
          if (x < ox - 5 || x >= ox + tile + 5 || z < oz - 5 || z >= oz + tile + 5) continue
          if (!motorway && !south && !industrial && !grass.some((r) => inside(x, z, r))) continue
          const rd = roadAt(x, z, roads)
          if (rd.d < rd.w / 2 + 0.95 || clearApproach(x, z)) continue
          const seed =
            (Math.imul(Math.round(x * 64), 391567) ^ Math.imul(Math.round(z * 64), 18375871)) >>> 0
          const dry = seed % 5 < 2
          const base = motorway ? radius - 0.04 : radius + 0.32
          const width = south ? 2.3 : industrial ? 2 : 2.68
          const start = Math.max(0, s - step / 2),
            stop = Math.min(s + step / 2, len)
          c.beginPath()
          for (const [k, q] of [
            [start, base],
            [start, base + width],
            [stop, base + width],
            [stop, base],
          ]) {
            const u = a + k * dx - side * q * dz,
              v = b + k * dz + side * q * dx
            if (k === start && q === base) c.moveTo(u, v)
            else c.lineTo(u, v)
          }
          c.fillStyle = industrial
            ? dry
              ? '#7757387c'
              : '#a37b4f9f'
            : dry
              ? '#8e9338b0'
              : '#647733b4'
          c.fill()
          if (x < ox || x >= ox + tile || z < oz || z >= oz + tile) continue
          const h = (motorway ? 0.55 : 0.31) * (0.7 + (seed % 130) * 0.01)
          if (
            industrial ||
            south ||
            name === 'Avenida Estados Unidos' ||
            name === 'Avenida Guarapiche'
          ) {
            const t = side * (radius + 0.7)
            const px = a + dx * s - dz * t,
              pz = b + dz * s + dx * t
            c.beginPath()
            c.ellipse(
              px,
              pz,
              1.21 + (seed % 13) * 0.09,
              0.24 + (seed % 9) * 0.062,
              atan2(dz, dx),
              0,
              TAU
            )
            c.fillStyle = industrial ? '#9062398f' : '#55582776'
            c.fill()
            for (let k = industrial ? 1 : 0; k < (industrial ? 3 : 4); k++) {
              const jitter = ((seed >>> (k * 6)) % 8) * 0.08
              weedClump(
                leaves,
                px - ox + (k - 1.5) * dx - dz * side * jitter,
                pz - oz + (k - 1.5) * dz + dx * side * jitter,
                0.17 + h * jitter * (industrial || name === 'Avenida Estados Unidos' ? 2.6 : 1.3)
              )
            }
          }
          if (motorway && direction && side === direction) {
            const tx = x - 3.6 * side * dz,
              tz = z + 3.6 * side * dx
            if (!blocked(tx, tz) && roadAt(tx, tz).d > radius + 1.2)
              weedClump(leaves, tx - ox, tz - oz, 2.6 + (seed % 23) * 0.1)
          }
          if ((south || name === 'Avenida Guarapiche') && side === -direction) {
            const t = side * (radius + 0.34)
            c.beginPath()
            c.moveTo(a + start * dx - t * dz, b + start * dz + t * dx)
            c.lineTo(a + stop * dx - t * dz, b + stop * dz + t * dx)
            c.strokeStyle = dry ? '#c99749' : '#e7c667'
            c.lineWidth = 0.32
            c.stroke()
          }
          weedClump(leaves, x - ox, z - oz, h)
          if (motorway || industrial)
            weedClump(leaves, x - ox + dx * 1.1 - dz * 0.41, z - oz + dz * 1.1 + dx * 0.41, h * 0.69)
        }
      }
    }
  }
}

// OSM assigns one footprint to the unfinished Hotel Meliá. The street
// photograph shows at least six exposed floor bands on the corner.
const meliaSite = city.blocks.find((b) => b[2][0] === 1232.4 && b[2][1] === -305.3)
if (meliaSite) meliaSite[0] = 22

// Street photographs show boundary hardware along the two southern reaches
// of Atlántico and a span of hanging lights across Carrera El Palmar.
// The fixtures and their dimensions are approximations, without ad artwork.
function avenueFixtures(batch, ox, oz, signs, leaves) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  const grey = 0x7d8380

  // Carrera El Palmar. LA PERLA faces the angle parking. Match the sign
  // to the mapped wall: the same base and soffit stay visible from both ends.
  if (owns(1419.7, -2076)) {
    const at = (s, y, d) => [
      1414.3 - ox - 0.906 * s + 0.423 * d,
      y,
      -2079.34 - oz - 0.423 * s - 0.906 * d,
    ]
    batch.quad(
      at(1, 2.98, 0.08),
      at(19.7, 2.98, 0.08),
      at(19.7, 6.07, 0.08),
      at(1, 6.07, 0.08),
      0x232323
    )
    batch.quad(
      at(1, 2.98, 0.08),
      at(19.7, 2.98, 0.08),
      at(19.7, 2.98, 1.31),
      at(1, 2.98, 1.31),
      0x302e2a
    )
    if (signs && typeof palmarSign === 'number')
      signFace(
        signs,
        palmarSign,
        at(1.28, 3.26, 0.14),
        at(19.4, 3.26, 0.14),
        at(19.4, 5.84, 0.14),
        at(1.28, 5.84, 0.14)
      )
  }
  // The west end of Urimán II carries stacked outdoor display faces.
  // Reuse neutral shop lettering from our own sign sheet.
  if (owns(156.1, 417.4)) {
    const panel = (s, y, d) => [
      156.1 - ox + 0.326 * s - 0.946 * d,
      y,
      417.4 - oz + 0.946 * s + 0.326 * d,
    ]
    batch.quad(
      panel(0.1, 7, 0.31),
      panel(12, 7, 0.31),
      panel(12, 41, 0.31),
      panel(0.1, 41, 0.31),
      0xeee5d1
    )
    for (let i = 0; i < 3; i++) {
      const low = i * 10.7 + 8
      const tint = [0x45769b, 0xb55d37, 0xb6a051][i]
      batch.quad(
        panel(0.45, low, 0.36),
        panel(11.66, low, 0.36),
        panel(11.66, low + 1, 0.36),
        panel(0.45, low + 1, 0.36),
        tint
      )
      const image = (s, y) => panel(s, low + y, 0.37)
      batch.quad(image(1.38, 1.6), image(7.6, 1.6), image(5.85, 6.68), image(1.38, 5.01), 0x9aa5a1)
      batch.quad(image(7, 3.4), image(10.6, 1.6), image(10.6, 6), image(7, 6.9), tint)
      if (signs)
        uvQuad(
          signs,
          image(0.45, 7.3),
          image(11.66, 7.3),
          image(11.66, 9.82),
          image(0.45, 9.82),
          0xffffff,
          i / 8 + 0.001,
          1 - 1 / signRows + 0.001,
          0.123,
          1 / signRows - 0.002
        )
    }
  }
  // The open verge in Los Saltos has a narrow driveway and two portable
  // cones. Place the cones on the apron, outside the carriageway.
  if (owns(1269, -273)) {
    for (const u of [0, 3]) {
      const x = 1269 - ox + 0.951 * u,
        z = -273 - oz - 0.305 * u
      prism(batch, x, z, 0.52, 0.52, 0, 0.07, 0x332f2b, 0x332f2b, -0.311)
      for (let i = 0; i < 6; i++) {
        const at = (k, h) => [
          x + (0.23 - h * 0.24) * sin((k * TAU) / 6),
          h,
          z + (0.23 - h * 0.24) * cos((k * TAU) / 6),
        ]
        for (const [a, b, col] of [
          [0.06, 0.39, 0xf66c27],
          [0.39, 0.48, 0xffffff],
          [0.48, 0.75, 0xf66c27],
        ])
          batch.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), col)
      }
    }
    const x = 1279 - ox,
      z = -272 - oz
    batch.pole(x, 0, z, 0.069, 2.1, 0x646057)
    prism(batch, x, z, 0.08, 0.86, 1.55, 2.66, 0xe1decf, 0x6b675f, -0.311)
    if (leaves) {
      for (let k = 0; k < 4; k++) {
        const a = x + 9 + k * 2.96,
          b = z - k * 0.87
        batch.pole(a, 0, b, 0.17, 6.4, 0x725746)
        weedClump(leaves, a, b, 9 + (k % 3), 2.37)
      }
    }
  }
  // An open steel upper floor behind the turquoise metal rail at Guanipa.
  if (owns(-3407, 1977)) {
    const at = (s, y, d) => [-3407 - ox - 0.332 * s + 0.943 * d, y, 1977 - oz - 0.943 * s - 0.332 * d]
    for (const d of [0, 6.14]) {
      for (let s = 0; s <= 16; s += 4) {
        const [x, , z] = at(s, 0, d)
        batch.pole(x, 0, z, 0.13, 6.78, 0x403634)
      }
      for (const y of [3.2, 5.78, 6.69])
        batch.quad(at(0, y, d), at(16, y, d), at(16, y + 0.23, d), at(0, y + 0.23, d), 0x804b33)
    }
    for (const y of [3.35, 6.81])
      batch.quad(
        at(-0.41, y, -0.57),
        at(16.4, y, -0.57),
        at(16.4, y, 6.78),
        at(-0.41, y, 6.78),
        0x524c45
      )
    for (let s = 1; s < 16; s += 1.78)
      batch.quad(at(s, 6.7, -0.41), at(s, 6.7, 6.53), at(s, 6.51, 6.53), at(s, 6.51, -0.41), 0x362d29)
  }

  if (owns(-78, 2161)) {
    const at = (u, v, h) => [-78 - ox - 0.864 * u - 0.503 * v, h, 2161 - oz + 0.503 * u - 0.864 * v]
    for (const [v, half] of [
      [-5.3, 9],
      [8.5, 5],
    ]) {
      for (let u = -half; u <= half; u += 2) {
        const [x, , z] = at(u, v, 0)
        batch.pole(x, 0, z, 0.096, 0.76, grey)
      }
      for (const [h, col] of [
        [0.42, grey],
        [0.53, 0xa2a59b],
        [0.64, 0xc2c5b9],
      ])
        batch.quad(
          at(-half, v, h),
          at(half, v, h),
          at(half, v, h + 0.11),
          at(-half, v, h + 0.11),
          col
        )
    }
  }
  if (owns(-1146, 2773)) {
    const at = (u, v, h) => [-1146 - ox - 0.86 * u - 0.51 * v, h, 2773 - oz + 0.51 * u - 0.86 * v]
    for (const [u, v, w, h] of [
      [0, 0, 7.2, 4],
      [-5, 5.6, 2.4, 4.5],
    ]) {
      for (const side of [-1, 1]) {
        const [x, , z] = at(u, v + w * 0.3 * side, 0)
        batch.pole(x, 0, z, 0.087, h + 1.4, grey)
      }
      batch.quad(
        at(u + 0.1, v - w / 2, 1.4),
        at(u + 0.1, v + w / 2, 1.4),
        at(u + 0.1, v + w / 2, 1.4 + h),
        at(u + 0.1, v - w / 2, 1.4 + h),
        0x675f56
      )
      batch.quad(
        at(u, v - w / 2, 1.5),
        at(u, v + w / 2, 1.5),
        at(u, v + w / 2, 1.32 + h),
        at(u, v - w / 2, 1.32 + h),
        0xe4e0d6
      )
    }
  }
  if (owns(1428, -2088)) {
    for (const u of [73, 22]) {
      const at = (v, h) => [
        1372.4 - ox + u * palmarCos - (v + 2.23) * palmarSin,
        h,
        -2115 - oz + u * palmarSin + (v + 2.23) * palmarCos,
      ]
      const cable = (a, b, h, t, col, r = 0.018) =>
        batch.quad(at(a, h - r), at(b, t - r), at(b, t + r), at(a, h + r), col)
      for (const side of [-1, 1]) {
        cable(0, side * 12, 7, 7.48, 0x48352a)
        cable(0, side * 12, 5.84, 6.23, 0x48352a)
        for (let n = 0; n < 9; n++) {
          const v = 1 + n * 0.35,
            w = v + 0.35
          const h = sin(n * Math.PI * 0.25) * 0.39,
            t = sin((n + 1) * Math.PI * 0.25) * 0.39
          for (const flip of [-1, 1])
            cable(v * side, w * side, 5.84 + h * flip, 5.84 + t * flip, 0x60492e, 0.023)
        }
        for (let n = 2; n < 20; n++) {
          const v = side * n * 0.59
          cable(
            v - 0.028,
            v + 0.028,
            5.8 + n * 0.019,
            5.8 + n * 0.019,
            n % 2 ? 0xffdc6e : 0x934732,
            0.056
          )
        }
      }
      for (let n = 0; n < 24; n++) {
        const a = (n * TAU) / 24,
          b = ((n + 1) * TAU) / 24
        const point = (t, r) => at(r * sin(t), 5.83 + r * cos(t))
        batch.quad(point(a, 0.96), point(b, 0.96), point(b, 0.85), point(a, 0.85), 0x89382b)
        if (n % 3 === 0)
          batch.quad(
            point(a, 0.91),
            point(a + 0.054, 0.91),
            point(a + 0.054, 0.06),
            point(a, 0.06),
            0x71432b
          )
      }
    }
  }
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
      lastMedian,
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
            hyp(mx - cx, mz - cz) > width * 0.5 + 0.65 &&
            !inLane(mx, mz, 0.45) &&
            !blocked(mx, mz) &&
            !clearApproach(mx, mz)
          ) {
            if (owns(mx, mz)) {
              median(mx, mz, dx, dz)
              if (
                lastMedian &&
                name === 'Autopista Guayana' &&
                mx < -7000 &&
                hyp(mx - lastMedian[0], mz - lastMedian[1]) < 54
              ) {
                const [px, pz] = lastMedian
                for (const y of [6.44, 6.97]) {
                  const point = (t) => [
                    px - ox + (mx - px) * t,
                    y - 3.16 * t * (1 - t),
                    pz - oz + (mz - pz) * t,
                  ]
                  for (let t = 0; t < 1; t += 0.25) rod(point(t), point(t + 0.25), 0.023, cable)
                }
              }
            }
            lastMedian = [mx, mz]
          }
        }
        if (downtown || width > 9 || palmarApron(cx, cz)) {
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
function warehouseEdge(solid, at, panel, len, h, seed, street, survey) {
  const siding = [0xc4b59b, 0xbbc0bc, 0xc5bfb1, 0x9d9584][seed % 4]
  cladding(
    solid,
    at,
    0,
    len,
    0,
    h,
    0,
    survey?.wall ?? siding,
    survey?.material === 'metal' ? 4 : 9,
    len / 4
  )
  if (!street || len < 2) return
  const steel = [0x243e65, 0x335282, 0x535d5b, 0x70695e, 0x38546c][seed % 5]
  panel(0, len, 0, h * 0.26, 0.02, 0x94816b)
  panel(0, len, h - 0.26, h + 0.16, 0.08, steel)
  if (len < 6 || h < 3.3) return
  panel(0.36, len - 0.36, h * 0.72, h * 0.86, 0.035, 0x464e54)
  for (let s = 0.21; s < len - 0.21; s += 3.6) panel(s, s + 0.13, 0, h, 0.06, steel)
  const door = Math.min(h * 0.86, 4.7)
  for (let centre = 4.6; centre < len - 3; centre += 23) {
    panel(centre - 2.91, centre + 2.91, 0, door + 0.12, 0.08, steel)
    cladding(solid, at, centre - 2.74, centre + 2.74, 0, door, 0.1, steel, 18, 2)
  }
}

// Short wall runs inferred from the street photographs. Each pair follows
// one side of a road. Breaks leave space for driveways and service access.
const vergeRuns = [
  // OSM way 156339040 along Carrera Roma. The open rail and parking
  // apron are visible in the street photographs of Residencias La Churuata.
  [359, 1128, 396, 1143, 0x837c6b, 1.16],
  [396, 1143, 425, 1150, 0x837c6b, 1.16],
  [425, 1150, 465, 1155, 0x837c6b, 1.16],
  [465, 1155, 595, 1159, 0x837c6b, 1.16],
  [595, 1159, 730, 1165, 0x837c6b, 1.16],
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
  [-695.4, 474, -665.4, 556, 0xd5cac1, 2],
  [612, -1215, 638, -1181, 0xc2b296, 2.5],
  [638, -1181, 704, -1124, 0xc2b296, 2.5],
  [1240, -282, 1268, -291, 0xd8d0bd, 2.15],
  [636, 237.2, 715, 209.6, 0x974f35, 1.16],
  [728, -827, 671, -763, 0x9d8264, 1.16],
  [1500, -362, 1644, -411, 0xead9b8, 2.45],
  [1511, -351, 1647, -397, 0xa7795e, 1.3],
]
// The side sign points away from the road and into the factory yard.
for (const [x, z, u, v, side] of yardFrontages) {
  // The glazed street frontage of C.C. Suata is visible from Neverí.
  // Omit the two estimated masonry walls in front of the shopping centre.
  if ((x === -4156.1 && z === 1678.1) || (x === -4220.5 && z === 1641.6)) continue
  vergeRuns.push([x, z, u, v, 0xb2a38c, 3.2, side])
}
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
      if (blocked(px, pz, 0.3) || streetClearance(px, pz, false)) clear = false
      else if (!yard) {
        const rd = roadAt(px, pz)
        if (rd.d < rd.w / 2 + 1.74) clear = false
      }
    }
    if (!clear) continue
    const wall = {
      a,
      b,
      dx,
      dz,
      color,
      height,
      yard,
      gate: yard && (s === 16 || (s === 6 && length < 21)),
      vent: yard && s === 21,
    }
    for (let i = Math.floor((a - 7) / tile); i <= Math.floor((a + 7) / tile); i++)
      for (let j = Math.floor((b - 7) / tile); j <= Math.floor((b + 7) / tile); j++) {
        const key = i * 10000 + j
        if (!vergeWalls.has(key)) vergeWalls.set(key, [])
        vergeWalls.get(key).push(wall)
      }
  }
}

function paintVerge(batch, wall, ox, oz, street, leaves) {
  const { a, b, dx, dz, color, height, yard, gate } = wall
  const x = a - ox,
    z = b - oz
  const angle = atan2(dz, dx)
  const h = height <= 1.3 ? 0.54 : height
  prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.21, 0, h, gate ? 0xc3b9a4 : color, 0xd1c3ac, angle)
  if (!street) return
  const at = (s, y, offset = 0) => [x + s * dx - offset * dz, y, z + s * dz + offset * dx]
  const strip = (s, u, y, top, offset, tint) =>
    batch.quad(at(s, y, offset), at(u, y, offset), at(u, top, offset), at(s, top, offset), tint)

  if (yard) {
    const f = -yard * 0.122
    const sign = gate ? 0xc8c4b9 : 0x695b42
    // Continuous tilted sheet roof with an open truss bay above the enclosure.
    batch.quad(
      at(0, 3.84, 0.3 * yard),
      at(5, 3.84, 0.3 * yard),
      at(5, 4.55, 5.4 * yard),
      at(0, 4.55, 5.4 * yard),
      0x6c6659
    )
    strip(0, 5, 3.75, 3.87, 0.3 * yard, 0x574c43)
    strip(0, 5, 3.15, 3.26, 0.21 * yard, 0x4c443a)
    for (const k of [0, 2.5]) {
      strip(k, k + 0.057, 3.15, 3.84, 0.27 * yard, 0x434036)
      batch.quad(
        at(k, 3.17, 0.3 * yard),
        at(k + 1.16, 3.8, 0.3 * yard),
        at(k + 1.25, 3.8, 0.3 * yard),
        at(k + 0.09, 3.17, 0.3 * yard),
        0x42382c
      )
    }
    if (gate) {
      for (const s of [0, 5])
        prism(batch, x + s * dx, z + s * dz, 0.36, 0.41, 0, 3.78, 0x796757, 0xb09d8a, angle)
      for (const s of [1.16, 2.45, 3.84]) strip(s, s + 0.04, 0, 3.2, f, 0x61584b)
      for (const y of [0.25, 1.89, 3.02]) strip(0, 5, y, y + 0.06, f, 0x82634b)
      strip(2.45, 2.55, 0, 3.23, f * 1.17, 0x504439)
      return
    }
    strip(0, 0.24, 0, 3.25, f, 0x85755e)
    strip(0, 5, 0.02, 0.35, f, 0x5f5645)
    strip(0, 5, 2.94, 3.19, f, 0x928268)
    for (let j = wall.vent ? 2 : 0; j < 5; j += 2) {
      const a = 0.3 + 0.91 * j
      strip(a, a + 0.617, 0.27, 0.42 + sin(j * 5) * 0.1, f * 1.42, 0x70644f)
      strip(a + 0.22, a + 0.34, 2.41 + 0.22 * sin(j * 3), 3.08, f * 1.47, 0x9e8c72)
      strip(a + 0.32, a + 0.36, 2.02 + 0.32 * sin(j * 5), 2.88, f * 1.45, 0x957f66)
    }
    for (const s of [2.25, 3.97]) {
      strip(s, s + 0.025, 0.31, 2.98, f * 1.2, sign)
      strip(s + 0.028, s + 0.17, 2.55 + (s % 1) * 0.4, 3.03, f * 1.2, 0x7e7159)
      strip(s + 0.3, s + 1.01, 0.31, 0.32 + (s % 1) * 0.26, f * 1.2, 0x837863)
    }
    if (wall.vent) {
      strip(0.52, 2.06, 1.71, 2.9, f * 1.2, 0x292825)
      strip(1.29, 1.34, 1.7, 2.91, f * 1.3, 0x776e61)
      for (const y of [1.98, 2.26, 2.54]) strip(0.54, 2.06, y, y + 0.035, f * 1.3, 0x615e56)
      strip(0.4, 2.16, 2.86, 2.99, f * 1.5, 0x504733)
      prism(
        batch,
        x + dx * 0.38 - dz * f * 3,
        z + dz * 0.38 + dx * f * 3,
        0.96,
        0.52,
        0,
        0.71,
        0x91806b,
        0x5f5647,
        angle
      )
      const [u, , v] = at(0.2, 0, f * 3)
      batch.pole(u, 0, v, 0.1, 7.2, 0x574e40)
      for (let i = 0; i < 5; i += 2) {
        const [a, , b] = at(1.5 + i * 0.68, 0, -yard * (2.41 + i * 0.15))
        prism(
          batch,
          a,
          b,
          0.61,
          0.23,
          0,
          i === 1 ? 0.065 : 0.15,
          0x8d7859,
          0xb8a079,
          angle - 0.05 * i
        )
        weedClump(leaves, a + 0.14, b, 0.24 + i * 0.027)
      }
    }
    const [u, , v] = at(3.21, 0, -yard * 0.89)
    weedClump(leaves, u, v, 0.57)
    weedClump(leaves, u + dx * 0.48, v + dz * 0.48, 0.38)
    return
  }
  if (color === 0xd5cac1) {
    const brick = 0x944f35
    prism(batch, x, z, 0.42, 0.42, 0, 2.46, brick, 0xb98662, angle)
    for (const side of [-1, 1]) {
      strip(0.16, 4.88, 0.03, 0.61, side * 0.146, brick)
      strip(2.38, 2.55, 0.32, 2.08, side * 0.147, brick)
      for (const k of [0, 2.48]) {
        for (let i = 0; i < 6; i++) {
          const arch = (t) => at(k + 0.16 + 2.18 * t, 1.96 - 0.43 * sin(t * Math.PI), side * 0.15)
          batch.quad(
            arch(i / 6),
            arch((i + 1) / 6),
            at(k + 0.16 + (2.18 * (i + 1)) / 6, 2, side * 0.15),
            at(k + 0.16 + (2.18 * i) / 6, 2, side * 0.15),
            brick
          )
        }
      }
    }
  }
  if (color === 0xead9b8) {
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.24, 0.49, 0.59, 0xdbbf8e, 0xe3d6b8, angle)
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.27, 1.86, 1.98, 0xdabf8f, 0xefe0bb, angle)
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.31, 2.4, 2.52, 0xebd8ac, 0xffebc4, angle)
  }
  if (color === 0x44958d) {
    for (const side of [-1, 1]) {
      for (let s = 0; s < 4.91; s += 0.39) strip(s, s + 0.074, 0.4, 2.28, side * 0.126, 0x2f746a)
      strip(0, 5, 2.26, 2.36, side * 0.145, 0x356057)
    }
  }

  prism(batch, x, z, 0.3, 0.33, 0, height + 0.25, 0xaa9a87, 0xd5c9ac, angle)
  if (height > 1.3) {
    for (const side of [-1, 1]) {
      const base = color === 0xf2ead3
      const patina = color === 0xc2b296 || color === 0x908277
      if (patina) {
        strip(0.1, 5, height - 0.23, height, side * 0.128, 0x8e7a63)
        for (const k of [0.15, 0.31, 0.7, 2.94, 4.5])
          strip(k, k + 0.101, height - 0.23 - (k % 1), height - 0.22, side * 0.129, 0xa2937e)
        if (color === 0xc2b296 && side === -1) {
          // Traces of faded wall paint. No party lettering or brand artwork.
          strip(0.17, 4.92, 0.38, 2.01, -0.132, 0xd2c7a8)
          strip(0.49, 4.23, 1.49, 1.6, -0.141, 0x966648)
          strip(1.15, 4.79, 0.68, 0.78, -0.141, 0xab8167)
          for (let j = 0; j < 6; j++) {
            const s = 0.33 + j * 0.75,
              h = 0.27 + 0.27 * sin(35 * j)
            strip(s, s + 0.12, 1.89 - h, 2.09, -0.152, 0x97876c)
            const mark = (k, h) => at(s + 0.28 + 0.28 * cos(k), 1.13 + h + 0.24 * sin(k), -0.147)
            for (let k = 0; k < 6; k++) {
              const a = (k * TAU) / 6,
                b = a + TAU / 6
              batch.quad(mark(a, 0), mark(b, 0), mark(b, 0.052), mark(a, 0.052), 0xb17a5a)
            }
          }
        }
        strip(0.2, 1.9, 0.51, 1.05, side * 0.137, 0xd7c5a9)
        strip(0.52, 1.62, 0.63, 0.72, side * 0.147, 0xae8a6a)
        const [u, , v] = at(2.79, 0, side * 1.1)
        weedClump(leaves, u, v, 0.8)
      }
      strip(0, 5, 0.03, base ? 0.95 : 0.4, side * 0.119, base ? 0xb87952 : 0x806b58)
    }
    return
  }
  if (color === 0xa7795e) {
    for (let s = 0.1; s < 4.9; s += 0.42)
      for (const y of [0.96, 1.39]) {
        const pt = (k) =>
          at(s + 0.2 * cos((k * Math.PI) / 2), y + 0.2 * sin((k * Math.PI) / 2), -0.035)
        for (let j = 0; j < 4; j++)
          batch.quad(
            pt(j),
            pt(j + 1),
            at(
              s + 0.24 * cos(((j + 1) * Math.PI) / 2),
              y + 0.24 * sin(((j + 1) * Math.PI) / 2),
              -0.035
            ),
            at(s + 0.24 * cos((j * Math.PI) / 2), y + 0.24 * sin((j * Math.PI) / 2), -0.035),
            0xccc4ab
          )
      }
  }
  if (color === 0x974f35) {
    prism(batch, x, z, 0.7, 0.51, 0.42, 1.89, 0xe4d9c4, 0xf9efe3, angle)
    batch.quad(
      at(-0.35, 1.86, -0.26),
      at(0.35, 1.86, -0.26),
      at(0.09, 2.22, -0.26),
      at(-0.09, 2.22, -0.26),
      0xeee4ce
    )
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
  [1.94, 10.42, 2.78, 1.9, 2.02, 0x888379],
]
function bahiaAccess(x, z) {
  return z > 5756 && z < 5790 && x > -7042 && x < -7008
}
function bahiaBarrier(x, z, r) {
  const u = (x + 7026) * bahiaCos - (z - 5774) * bahiaSin
  const v = (x + 7026) * bahiaSin + (z - 5774) * bahiaCos
  return bahiaLots.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + r && Math.abs(v - b) < d / 2 + r)
}
function bahiaFronts(solid, signs, ox, oz, street, leaves) {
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
  box(5.31, -1.14, 2.6, 0.22, 3.32, 4.24, 0xe9c887)
  if (signs)
    signFace(
      signs,
      bahiaSign,
      at(6.56, -1.28, 3.41),
      at(4.17, -1.28, 3.41),
      at(4.17, -1.28, 4.19),
      at(6.56, -1.28, 4.19)
    )
  for (const u of [-3.82, 3.96]) {
    const [x, , z] = at(u, 0.93, 0)
    weedClump(leaves, x, z, 0.44)
    weedClump(leaves, x - 0.33, z + 0.51, 0.28)
  }
  for (const u of [-3.75, 3.97]) {
    box(u, 6.7, 0.18, 7.6, 0, 1.98, 0x746656)
    for (let v = 3.06; v < 10.36; v += 2.1) box(u, v, 0.27, 0.24, 0, 2.25, 0x8b7b63)
  }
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
  for (const v of [11.19, 13.99]) {
    const [x, , z] = at(-1.9, v, 0)
    weedClump(leaves, x, z, 2.18)
  }
  for (const [u, v] of [
    [-3.81, -3.41],
    [-3.74, 10.2],
  ]) {
    box(u, v, 0.19, 0.19, 0, 8.27, 0x806a54)
    box(u, v, 2.06, 0.14, 7.77, 7.9, 0x6e5642)
    for (const s of [-0.83, 0, 0.83]) box(u + s, v, 0.078, 0.08, 7.89, 8.08, iron)
  }
  for (const u of [-3.4, 2.82]) {
    box(u, 9, 0.16, 0.16, 0, 6.21, 0x815f44)
    box(u, 9, 1.76, 0.1, 5.92, 6.07, iron)
  }
  // Galvanized lean-to and the narrow through passage behind the shops.
  box(1.94, 10.42, 3.27, 2.83, 2.03, 2.14, 0x595754)
  front(1.53, 9.43, 1.78, 0.04, 1.89, 0x3d3933)
  for (let s = 2.45; s < 3.26; s += 0.13) front(s, 9.42, 0.064, 0.02, 1.99, 0xafad9f)
  for (let s = 0.14; s < 2.53; s += 0.8) box(s, 9.16, 0.072, 0.08, 0, 2.09, 0x74604f)
  for (const v of [-3.41, 9]) {
    for (const y of [5.49, 5.86]) {
      const point = (t, h) =>
        at(
          -3.81 + t * (v < 0 ? 12 : 6.63),
          v + t * (v < 0 ? 2.15 : 0),
          y - 0.44 * t - 0.93 * t * (1 - t) + h
        )
      for (let t = 0; t < 1; t += 0.25)
        solid.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.034), point(t, 0.034), iron)
    }
  }
  box(8.19, -1.26, 0.09, 0.1, 3.33, 5.48, 0x483e33)
  front(-4.63, -2.78, 0.63, 1.78, 0.41, 0xcaa47b)
  for (let i = 0; i < 3; i++) front(-4.63, -2.82, 0.47, 1.86 + i * 0.12, 0.037, 0x934435)
  for (let i = 0; i < 7; i++) front(-7.25 + i * 0.39, -2.56, 0.04, 0.04, 3.12, 0x524b43)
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

// Paint narrow jointed pavement along the mapped residential roads.
// Rendering uses the existing ground canvas, clipped at tile boundaries.
function residentialPavement(c, roads, ox, oz) {
  c.save()
  for (const [name, w, , p] of roads) {
    if (
      ![
        'Carrera Roma',
        'Carrera Pekín',
        'Carrera India',
        'Carrera Seúl',
        'Calle Malasia',
        'Calle China',
        'Calle Ceilán',
        'Carrera Formosa',
        'Calle Tokio',
        'Calle Indonesia',
      ].includes(name)
    )
      continue
    for (let i = 2; i < p.length; i += 2) {
      let dx = p[i] - p[i - 2],
        dz = p[i + 1] - p[i - 1],
        length = hyp(dx, dz)
      if (length < 2) continue
      c.save()
      c.translate(p[i - 2], p[i - 1])
      c.rotate(atan2(dz, dx))
      for (const side of [-1, 1]) {
        const edge = side * (w * 0.5 + 0.22)
        // Test each slab centre against intersecting and turning lanes.
        for (let j = 0; j < length; j += 2.12) {
          const size = Math.min(2.12, length - j)
          const x = p[i - 2] + ((j + size * 0.5) * dx - (edge + side * 0.76) * dz) / length
          const z = p[i - 1] + ((j + size * 0.5) * dz + (edge + side * 0.76) * dx) / length
          if (x < ox - 2 || x > ox + tile + 2 || z < oz - 2 || z > oz + tile + 2) continue
          const nearest = roadAt(x, z, roads)
          if (nearest.d < nearest.w * 0.5 + 0.72) continue
          c.fillStyle = '#bcb1a1'
          c.fillRect(j, edge, size, side * 1.53)
          c.fillStyle = '#8d857b'
          c.fillRect(j, edge, size, side * 0.12)
          c.fillRect(j, edge, 0.073, side * 1.53)
        }
      }
      c.restore()
    }
  }
  c.restore()
}
