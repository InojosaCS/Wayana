function streetKey(x, z) {
  return Math.floor(x / tile) * 10000 + Math.floor(z / tile)
}
// Both cameras, decoration clearance and collision tests share these points.
// Keep objects by tile. Visiting a block never scans the citywide inventory.
const fixturesByTile = new Map()
const fixtureClearance = new Map()
const mappedTrees = []
function registerFixture(x, z, r = 0, kind = 'tree', angle = 0) {
  if (kind !== 'tree') {
    const key = streetKey(x, z)
    if (!fixturesByTile.has(key)) fixturesByTile.set(key, [])
    fixturesByTile.get(key).push([x, z, kind, angle])
  }
  const range = r + 4
  const point = [x, z, r, kind]
  for (let i = Math.floor((x - range) / tile); i <= Math.floor((x + range) / tile); i++)
    for (let j = Math.floor((z - range) / tile); j <= Math.floor((z + range) / tile); j++) {
      const key = i * 10000 + j
      if (!fixtureClearance.has(key)) fixtureClearance.set(key, [])
      fixtureClearance.get(key).push(point)
    }
}
for (const [x, z] of surveyedRoots) {
  // These are mapped trunk locations. Species and heights were not recorded.
  mappedTrees.push([x, z, 7.5 + 2.5 * (1 + sin(x * 31 + z * 13))])
  registerFixture(x, z, 0.15)
}
for (const [x, z, mrad, width, lift] of surveyedGates) {
  const a = mrad / 1000
  for (const s of [-1, 1]) {
    const u = x + (s * cos(a) * width) / 100,
      v = z + (s * sin(a) * width) / 100
    registerFixture(u, v, 0.24, lift ? (s === 1 ? 'lift' : 'receiver') : 'hinge', a)
  }
}
for (const [x, z, mrad] of surveyedSeats) registerFixture(x, z, 0.35, 'seat', mrad / 1000)

function streetFixtureNear(x, z, r, green = false) {
  const list = fixtureClearance.get(streetKey(x, z))
  if (!list) return false
  for (const [u, v, w, kind] of list) {
    if (kind === 'tree' && !green) continue
    if ((u - x) ** 2 + (v - z) ** 2 < (w + r) ** 2) return true
  }
  return false
}
function renderFixtures(batch, ox, oz, size, street) {
  for (let i = ox; i < ox + size; i += tile)
    for (let j = oz; j < oz + size; j += tile) {
      const group = fixturesByTile.get(streetKey(i, j))
      if (!group) continue
      for (const [x, z, kind, a] of group) {
        const box = (offset, along, w, d, lo, hi, col) => {
          const u = x - ox + offset * cos(a) + along * sin(a)
          const v = z - oz + offset * sin(a) - along * cos(a)
          prism(batch, u, v, w, d, lo, hi, col, col, a)
        }
        if (kind === 'seat') {
          box(0, 0, 0.53, 1.78, 0.42, 0.5, 0x995936)
          if (street) {
            for (const l of [-0.64, 0.64]) box(0, l, 0.49, 0.16, 0, 0.42, 0xbfb7a5)
            for (const h of [0.56, 0.76]) box(0.23, 0, 0.07, 1.78, h, h + 0.135, 0xb4784b)
          }
          continue
        }
        if (kind === 'hinge') {
          const tone = sin(x + z) > 0 ? 0x194e4d : 0x434e56
          box(0, 0, 0.4, 0.42, 0, 2.46, 0xdfcaa6)
          box(0, 0, 0.48, 0.5, 2.44, 2.57, 0x98492e)
          // Sliding or swinging gates are depicted open, parallel to the lane.
          box(0, 1.18, 0.088, 2, 0.12, 0.84, tone)
          box(0, 1.18, 0.088, 2, 1.92, 2.05, tone)
          if (street)
            for (let k = 0; k < 9; k++) box(0, 0.23 + k * 0.24, 0.052, 0.05, 0.84, 1.92, tone)
        } else {
          box(0, 0, 0.33, 0.39, 0, 1.1, 0xeaa137)
          box(0, 0, 0.35, 0.4, 1.1, 1.2, 0x424246)
          if (kind === 'lift')
            for (let k = 0; k < 7; k++)
              box(0, 0, 0.105, 0.115, 1.2 + 0.48 * k, 1.68 + 0.48 * k, k % 2 ? 0xd84e38 : 0xfff6dd)
        }
      }
    }
}
