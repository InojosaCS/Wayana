// Derive bays once per mapped parking polygon. Use the longest edge as its axis,
// so adjacent tiles and both cameras agree about the orientation of each row.
// Index a small exclusion zone for each arrival once. The hot paths
// (new tiles and parking generation) visit a single bucket.
const entrances = new Map()
function entranceBucket(x, z) {
  return Math.floor(x / 64) * 10000 + Math.floor(z / 64)
}
function indexEntrances() {
  for (const pose of Object.values(approaches)) {
    const [x, z] = pose
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const key = entranceBucket(x + 64 * i, z + 64 * j)
        if (!entrances.has(key)) entrances.set(key, [])
        entrances.get(key).push(pose)
      }
  }
}
// Reuse the local arrival buckets to keep the pavement-to-facade sight
// lines clear. Avoid scanning every landmark for each new tree.
function acrossEntrance(x, z) {
  if (!entrances.size) indexEntrances()
  const candidates = entrances.get(entranceBucket(x, z))
  if (!candidates) return false
  for (const [u, v, a, b] of candidates) {
    const dx = a - u,
      dz = b - v,
      l = dx * dx + dz * dz
    const t = ((x - u) * dx + (z - v) * dz) / l
    if (t >= 0 && t <= 1 && (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < 49) return true
  }
  return false
}
function nearEntrance(x, z, radius) {
  if (!entrances.size) indexEntrances()
  return entrances
    .get(entranceBucket(x, z))
    ?.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < radius ** 2)
}
const parkingLots = new WeakMap()
const paintColors = [0xd8d8d4, 0x92969b, 0xf3f2e9, 0x406187, 0xefefee, 0xbb4341, 0x546064, 0xbea587]
function parkingBays(area) {
  if (parkingLots.has(area)) return parkingLots.get(area)
  const [, p] = area
  const [l, t, r, b] = area.b
  const bays = []
  parkingLots.set(area, bays)
  // Airfield aprons share the same source category as parking lots.
  if ((r - l) * (b - t) > 180000) return bays
  let longest = 0,
    c = 0,
    s = 0
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2],
      dz = p[i + 1] - p[i - 1],
      d = hyp(dx, dz)
    if (d > longest) {
      longest = d
      c = dx / d
      s = dz / d
    }
  }
  if (longest < 4) return bays
  let u0 = Infinity,
    v0 = Infinity,
    u1 = -Infinity,
    v1 = -Infinity
  for (let i = 0; i < p.length; i += 2) {
    const u = c * p[i] + s * p[i + 1],
      v = c * p[i + 1] - s * p[i]
    u0 = Math.min(u0, u)
    v0 = Math.min(v0, v)
    u1 = Math.max(u1, u)
    v1 = Math.max(v1, v)
  }
  const rows = Math.max(1, Math.floor((v1 - v0) / 7.5))
  const angle = atan2(s, c)
  let seed = Math.round(l * 117 + t * 73)
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let row = 0; row < rows; row++) {
    const v = v0 + ((row + 0.5) * (v1 - v0)) / rows
    for (let u = u0 + 1.8; u < u1 - 1.35; u += 3.25) {
      if (rand() > 0.57) continue
      const x = c * u - s * v,
        z = s * u + c * v
      if (
        !inside(x, z, p) ||
        !inside(x - s * 2.35, z + c * 2.35, p) ||
        !inside(x + s * 2.35, z - c * 2.35, p)
      )
        continue
      if (blocked(x, z, 2) || outdoorField(x, z)) continue
      const rd = roadAt(x, z)
      if (rd.d < rd.w / 2 + 2.55) continue
      // Leave the hotel's porte-cochère and the market aisle open.
      if (Math.abs(x - 4574) < 19 && Math.abs(z + 2176) < 18) continue
      if (Math.abs(x + 3018) < 7 && Math.abs(z - 2274) < 17) continue
      // The plaza and the flag court are paved but pedestrian only.
      if (hyp(x + 844, z - 338) < 57 || hyp(x - 357, z + 276) < 37) continue
      if (nearEntrance(x, z, 5)) continue
      bays.push({
        x,
        z,
        angle: angle + (rand() < 0.5 ? Math.PI : 0),
        color: paintColors[Math.floor(rand() * paintColors.length)],
      })
    }
  }
  return bays
}
// Two angled rows beside the Loyola chapel, visible in the school's panorama.
const chapelBays = []
for (const r of [-47.5, -30.5])
  for (let i = 0; i < 11; i++) {
    if (i === 4 || i === 7 || (!i && r > -40)) continue
    const f = 16.5 + i * 3,
      x = 1971 + (f + r) * courtAxis,
      z = -446 + (f - r) * courtAxis
    if (!blocked(x, z, 1.5) && roadAt(x, z).d > 4.8 && !loyolaBarrier(x, z, 2.1))
      chapelBays.push({
        x,
        z,
        chapel: true,
        angle: r < -40 ? 0.785 : -2.357,
        color: paintColors[(i * 5 + Math.round(-r)) % paintColors.length],
      })
  }
// Fixed bays use the same meshes, collision extents and culling as the rest
// of the fleet. Leave the pedestrian approach between the two banks open.
// The municipal unit waits beside the terminal protesters, clear of
// both bus turning circles and the walking approach from the south.
const trafficPost = { active: false, x: -1883.3, z: 891.5, angle: -1.07 }
// A turnout beside Paseo Las Américas, behind the pedestrian path.
const altaPatrol = { x: -28.35, z: -300.5, angle: 0.92 }
const terminalBuses = [
  { x: -1877.2, z: 875.2, angle: -0.391 },
  { x: -1867.2, z: 877.1, angle: -0.391 },
]
const frontBays = [-30, -26.82, -23.64, -11.94, 12.36, 15.54, 18.72, 24.72, 27.9].map((u, i) => ({
  x: -1347.8 + u * cos(0.344) + 35 * sin(0.344),
  z: 433.85 - u * sin(0.344) + 35 * cos(0.344),
  angle: -0.344 + (i % 2) * Math.PI,
  color: paintColors[(i * 3) % paintColors.length],
}))
// At Orinokia the last bays turn toward the pedestrian aisle. Leave
// both cross streets open and the drop-off sight line clear.
for (const side of [-1, 1]) {
  for (const [i, depth] of [31.95, 34.6, 37.25, 47.5, 50.4, 53.3].entries()) {
    const u = side * (6.21 + 0.17 * cos(i * 13 + side))
    frontBays.push({
      x: -1347.8 + u * cos(0.344) + depth * sin(0.344),
      z: 433.85 - u * sin(0.344) + depth * cos(0.344),
      angle: Math.PI / 2 - 0.344 + 0.038 * sin(i * 7 + side),
      style: (side === -1 ? [1, 2, 0, 0, 1, 0] : [2, 0, 1, 1, 0, 0])[i],
      color: [0x34414b, 0xd9d9d4, 0x90989a, 0x37444d, 0x999891, 0xd7d5c9][
        (i + (side > 0 ? 2 : 0)) % 6
      ],
    })
  }
}
const palmarBays = palmarParking()
// Airport pickup lane, parallel to the curb and clear of the through road.
const airportBays = [-12.1, 0.45, 10.52].map((u, i) => ({
  x: -3259 + u * cos(0.446) + 11.6 * sin(0.446),
  z: 1058.4 - u * sin(0.446) + 11.6 * cos(0.446),
  angle: -Math.PI / 2 - 0.446,
  color: [0x25282a, 0x1b1c20, 0x989aa3][i],
  style: [1, 0, 0][i],
}))
// Parallel curbside bays near commercial frontages. These are estimated
// positions, checked against the road and building outlines in flight.cjs.
// [landmark, east, south, heading]. Keep them out of the lot generator so
// neither tile order nor occupancy changes a pedestrian's collision shape.
const curbBays = [
  [47, 1161.1, -2211.8, 1.512],
  [49, 1276.4, -1296.6, 0.725],
  [49, 1287, -1308.5, 0.725],
  [83, -355.3, 271.9, 1.224],
  [83, -360.5, 261.3, 1.226],
  [83, -345.5, 255.9, 1.226],
  [108, -327.7, 45.4, -1.916],
  [108, -348.4, 52.8, -1.916],
  [108, -322, 43.3, -1.916],
  [110, 442.7, 183.6, 1.25],
  [110, 443.6, 205.1, -1.921],
  [110, 428.6, 210.6, -1.921],
  [127, 99, 222.1, 2.791],
  [127, 102.8, 232.3, 2.791],
  [144, 1146.2, -1872.5, 2.036],
  [144, 1160.5, -1865.4, 2.036],
  [159, 1673.4, -2364.5, -1.133],
  [159, 1678.9, -2362, -1.133],
  [153, 1676.6, -2453, -1.073],
  [153, 1666.1, -2458.8, -1.073],
  [39, -618.3, 320.3, 1.229],
  [39, -612.6, 318.3, 1.229],
  [41, -810.8, 4.6, 1.22],
  [41, -795.8, -0.9, 1.22],
  [41, -784.6, -5, 1.22],
  [44, -24.2, -117.4, 2.802],
  [46, 69.4, 256.9, -1.915],
  [46, 58.1, 261, -1.915],
  [80, 483, 140.4, -1.919],
  [80, 479.6, 150.6, 1.228],
  [95, 1728.9, -1438.7, 2.313],
  [102, 40.6, -167.8, -0.348],
  [102, 32.1, -136.1, -0.349],
  [104, -684.5, 174.5, -1.913],
  [104, -675.1, 183, -1.915],
  [107, -491.7, 117.2, -1.915],
  [107, -497.4, 119.2, -1.915],
  [123, -696.3, 178.7, -1.913],
  [123, -711.3, 184, -1.913],
  [123, -717, 186.1, -1.913],
  [124, -408.8, 87.4, -1.915],
  [124, -403.1, 85.4, -1.915],
  [128, 165.3, 222.5, -1.915],
  [128, 150.3, 227.9, -1.915],
  [128, 144.6, 230, -1.915],
  [130, -21.1, 464, 1.226],
  [130, -6, 458.6, 1.226],
  [130, -0.3, 456.6, 1.226],
  [142, -5971.3, 2831, -0.792],
  [142, -5982.7, 2819.8, -0.792],
  [143, 1532.9, -2262.9, -2.698],
  [143, 1526, -2248.5, -2.698],
  [145, 1668.4, -2035.2, -1.123],
  [145, 1654, -2042.1, -1.123],
  [146, 1578.5, -1665.6, 2.084],
  [146, 1592.4, -1657.7, 2.084],
  [151, 1522, -1292.5, -2.42],
  [151, 1511.4, -1280.5, -2.42],
  [156, 1307.8, 1592.3, 2.591],
  [156, 1316.1, 1606, 2.591],
  // Angi's two banks of nose-in spaces leave the retail entrance clear.
  [86, 1597.9, -1552.8, -0.17],
  [86, 1600.9, -1552.6, 2.972],
  [86, 1604, -1552.4, -0.17],
  [86, 1607, -1552.1, -0.17],
  [86, 1613, -1551.7, 2.972],
  [86, 1616, -1551.5, -0.17],
  [86, 1619, -1551.3, -0.17],
  [86, 1622, -1551.1, 2.972],
  // Parallel bays along the service lanes outside the towers.
  [132, -392.8, 636.2, 1.226],
  [132, -387.2, 634.2, 1.226],
  [132, -381.5, 632.2, 1.226],
  [132, -364.6, 626.1, 1.226],
  [146, 1584.7, -1652.6, -0.739],
  [146, 1576.6, -1661.5, -0.739],
  [100, 269.8, 96, 1.226],
  [100, 286.7, 89.9, 1.226],
  [100, 292.4, 87.8, 1.226],
  [100, 298, 85.8, 1.226],
  [127, 108.8, 239.8, 1.229],
  [127, 120.1, 235.8, 1.229],
  [80, 437.6, 122.8, 0.341],
  [80, 439.6, 117.1, 0.341],
  [80, 441.6, 111.5, 0.341],
].map(([landmark, x, z, angle], i) => ({
  x,
  z,
  angle,
  landmark,
  curb: true,
  style: i % 5 === 2 ? 1 : 0,
  color: paintColors[(landmark + i * 3) % paintColors.length],
}))
// Bucket the full vehicle envelope with room for the player's radius.
// Checking for a collision should never scan every curb in the city.
const curbIndex = new Map()
for (const bay of curbBays) {
  for (let i = Math.floor((bay.x - 5) / 64); i <= Math.floor((bay.x + 5) / 64); i++)
    for (let j = Math.floor((bay.z - 5) / 64); j <= Math.floor((bay.z + 5) / 64); j++) {
      const key = i * 10000 + j
      if (!curbIndex.has(key)) curbIndex.set(key, [])
      curbIndex.get(key).push(bay)
    }
}
function curbOccupied(x, z, radius) {
  const local = curbIndex.get(entranceBucket(x, z))
  if (local) for (const bay of local) if (inBay(x, z, radius, bay, 1, 2.25)) return true
  return false
}
// Approximate the occupied rows behind the Carrera Roma fence. The
// mapped service lanes and building entrances must remain passable.
const romaBays = []
for (let j = 0; j < 31; j++) {
  const x = 396 + 3.12 * j,
    z = 1131.5 + 0.037 * (x - 395)
  const rd = roadAt(x, z)
  if (j % 5 === 2 || j % 7 === 1 || rd.d < rd.w * 0.5 + 2.65 || blocked(x, z, 2.4)) continue
  romaBays.push({ x, z, angle: 0.04 + (j % 2) * Math.PI, color: paintColors[j % 8], style: j % 3 })
}
const fixedBays = chapelBays.concat(frontBays, palmarBays, airportBays, curbBays, romaBays)
function parkedCars(areas, ox, oz, size) {
  const result = fixedBays.filter((b) => b.x >= ox && b.x < ox + size && b.z >= oz && b.z < oz + size)
  for (const area of areas) {
    if (area[0] !== 3) continue
    for (const bay of parkingBays(area)) {
      if (bay.x >= ox && bay.z >= oz && bay.x < ox + size && bay.z < oz + size) result.push(bay)
    }
  }
  return result
}
function inBay(x, z, radius, b, s, l) {
  const dx = x - b.x,
    dz = z - b.z,
    c = cos(b.angle),
    sn = sin(b.angle)
  return Math.abs(c * dx + sn * dz) < s + radius && Math.abs(c * dz - sn * dx) < l + radius
}
function parkedAt(x, z, radius) {
  if (
    Math.abs(x - trafficPost.x) < 5 &&
    Math.abs(z - trafficPost.z) < 5 &&
    trafficPost.active &&
    inBay(x, z, radius, trafficPost, 1, 2.58)
  )
    return true
  if (
    Math.abs(x - altaPatrol.x) < 5 &&
    Math.abs(z - altaPatrol.z) < 5 &&
    inBay(x, z, radius, altaPatrol, 1, 2.58)
  )
    return true
  if (curbOccupied(x, z, radius)) return true
  if (x > 390 && x < 497 && z > 1126 && z < 1141)
    for (const bay of romaBays) if (inBay(x, z, radius, bay, 1, 2.35)) return true
  if (Math.abs(x + 3254) < 18 && Math.abs(z - 1069) < 12)
    for (const bay of airportBays) if (inBay(x, z, radius, bay, 1, 2.25)) return true
  if (palmarApron(x, z))
    for (const bay of palmarBays) if (inBay(x, z, radius, bay, 1, 2.2)) return true
  if (Math.abs(x + 1872) < 15 && Math.abs(z - 876) < 10)
    for (const bus of terminalBuses) if (inBay(x, z, radius, bus, 1.29, 4.95)) return true
  if (Math.abs(x + 1336) < 35 && Math.abs(z - 468) < 24)
    for (const b of frontBays) if (inBay(x, z, radius, b, 1, b.style === 2 ? 2.52 : 2.2)) return true
  if (x > 1938 && x < 1994 && z > -423 && z < -372) {
    for (const b of chapelBays) {
      const u = x - b.x,
        v = z - b.z
      if (Math.abs(u + v) * courtAxis < 1 + radius && Math.abs(u - v) * courtAxis < 2.2 + radius)
        return true
    }
  }
  for (const area of cell(x, z)[2]) {
    if (area[0] !== 3 || !touches(x, z, area.b, radius)) continue
    for (const bay of parkingBays(area)) {
      if (Math.abs(x - bay.x) > 4 || Math.abs(z - bay.z) > 4) continue
      if (inBay(x, z, radius, bay, 1, 2.2)) return true
    }
  }
  return false
}
