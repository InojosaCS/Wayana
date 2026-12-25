// Campus walls share the block's roof, culling, draw batches and collision grid.
// Fit the glazing into structural bays in metres. A perspective change must
// never create extra floors or apply shop signs to a classroom.
const campusWalls = new Map()
function schoolPalette(wall, trim, roof, levels = 0, fins = false) {
  return { wall, trim, roof, levels, fins }
}
const schoolFinishes = [
  schoolPalette(0xf5eddb, 0x337488, 0xb8674a),
  schoolPalette(0xf3dbab, 0xa55137, 0xd2c6aa),
  schoolPalette(0xe2e7d9, 0x3f8061, 0xaebdc2),
  schoolPalette(0xf3f0da, 0x4d6a98, 0xad5542),
]
const university = schoolPalette(0xb16a4c, 0xf0e3cc, 0xd6c7b3, 0, true)
const ucab = schoolPalette(0xba6b50, 0xe2d9ca, 0xe3dfd2, 4)
const firstModule = schoolPalette(0xbd7354, 0xede1cc, 0x74928b, 2)
const mendez = schoolPalette(0xd7e4ee, 0x366695, 0xe0dacc, 2)
const proceres = schoolPalette(0xe3dfc9, 0xae4c38, 0xb65741, 3)
for (const [id, higher, ...indices] of educationParcels) {
  const palette = higher ? university : schoolFinishes[id % schoolFinishes.length]
  for (const i of indices) {
    const b = city.blocks[i]
    // Keep hand-authored landmarks and named facades. A parcel match
    // describes use, it doesn't identify the architecture of every outbuilding.
    if (
      signatureBuilding(b) ||
      facadeSites.has(b) ||
      namedFronts.has(b) ||
      districtModels.get(b)?.name
    )
      continue
    campusWalls.set(b, palette)
  }
}
for (const [finish, ids, height] of [
  [ucab, [24102, 24103, 24104, 24105], 15.4],
  [firstModule, [24118, 24119, 24120], 7.6],
  [schoolPalette(0xb3654b, 0xded7c5, 0x77948b, 3), [24116], 11.8],
  [schoolPalette(0xd4dfd4, 0x597575, 0x819d90, 1), [24117, 24131, 24134]],
  [mendez, [33698, 26214, 27727, 55983]],
  [schoolPalette(0xe9c197, 0x995035, 0xb65e3b, 1), [33808]],
  [schoolPalette(0xdbe0dc, 0x16745a, 0xaca999, 2), [25652]],
]) {
  for (const i of ids) {
    const block = city.blocks[i]
    if (height) block[0] = height
    campusWalls.set(block, finish)
  }
}

// Split the broad Los Próceres detection around an open, paved courtyard.
// Append after all imported layers to preserve the stable indices above.
function classroomWing(height, ring, finish) {
  const b = [height, 0, [...ring, ring[0], ring[1]]]
  city.blocks.push(b)
  index(b, b[2], 1, 1)
  campusWalls.set(b, finish)
  return b
}
const proceresWings = [
  classroomWing(10.5, [1257, 1078, 1294, 1097, 1287, 1111, 1250, 1092], proceres),
  classroomWing(
    4.3,
    [1250, 1093, 1262, 1099, 1241, 1139, 1229, 1133],
    schoolPalette(0xe8e7d6, 0x788962, 0xacac96, 1)
  ),
  classroomWing(
    7.3,
    [1268, 1054, 1288, 1064, 1280, 1079, 1260, 1069],
    schoolPalette(0xe6dfc7, 0xa84d3b, 0x974a3c, 2)
  ),
  classroomWing(
    6.6,
    [1211, 1159, 1223, 1142, 1252, 1157, 1243, 1177],
    schoolPalette(0xefece3, 0x879a69, 0xbf6850, 2)
  ),
]

function teachingFace(profile, solid, at, len, bottom, top, street) {
  const { wall, trim, fins } = profile
  const height = top - bottom
  const panel = (a, b, y, t, f, col) =>
    solid.quad(at(a, y, f), at(b, y, f), at(b, t, f), at(a, t, f), col)
  if (street && (profile === university || profile === ucab || profile === firstModule))
    uvQuad(
      solid,
      at(0, bottom),
      at(len, bottom),
      at(len, top),
      at(0, top),
      wall,
      -3328.01,
      0.01,
      -len / 3.2,
      height / 3.4
    )
  else panel(0, len, bottom, top, 0, wall)
  if (len < 2.7 || height < 2.1) return
  const floors = profile.levels || clamp(Math.round(height / 3.6), 1, 7)
  const rise = height / floors
  const aisle = profile === ucab || profile === firstModule
  const bays = clamp(Math.round(len / (fins ? 2 : 4.7)), 1, 28)
  const width = (len - 0.8) / bays
  const depth = aisle ? 0.96 : 0.42
  for (let row = 0; row < floors; row++) {
    const base = bottom + row * rise
    const sill = base + rise * (row === 0 && aisle ? 0.045 : profile === proceres ? 0.42 : 0.32)
    const lintel = base + rise * 0.84
    // Dark transoms stay legible on the small aerial model.
    panel(0.39, len - 0.39, sill, lintel, 0.035, aisle ? 0x28373d : 0x3c525c)
    panel(0, len, base + rise * 0.9, base + rise, 0.07, trim)
    if (!street) continue
    solid.quad(at(0, lintel), at(len, lintel), at(len, lintel, depth), at(0, lintel, depth), 0x887d70)
    panel(0, len, lintel, lintel + 0.14, depth, trim)
    if (aisle && row > 0) {
      panel(0, len, base, base + rise * 0.265, depth, wall)
      panel(0, len, base + rise * 0.265, base + rise * 0.29, depth, 0xeee0ca)
      panel(0, len, base - 0.14, base, depth, 0x745046)
    }
    for (let i = 0; i < bays; i++) {
      const a = 0.4 + width * i,
        b = a + width
      const door = row === 0 && i === Math.floor(bays / 2) && len > 7
      const glass = door ? base + 0.04 : sill + 0.07
      const x = a + 0.11,
        u = b - 0.08,
        t = lintel - 0.17
      // The district glass shader resolves the frame, blinds and open panes.
      // Author a different stable UV phase for each bay instead of extra mullion geometry.
      uvQuad(
        solid,
        at(x, glass, 0.055),
        at(u, glass, 0.055),
        at(u, t, 0.055),
        at(x, t, 0.055),
        door ? 0x243238 : aisle ? 0x39434b : 0x425464,
        -768.01 - i * 3,
        row + 0.01,
        fins ? -0.98 : -1.98,
        0.98
      )
      if (!aisle) panel(a, b, lintel - 0.39, lintel - 0.33, 0.09, 0x9aaca9)
      if (profile === ucab && row > 0) {
        panel(a, b, base + rise * 0.32, base + rise * 0.35, depth, 0x423b33)
        panel(a, b, base + rise * 0.79, base + rise * 0.84, depth, 0x755849)
      }
    }
  }
  if (!street) return
  for (let i = 0; i <= bays; i++) {
    const x = 0.4 + i * width
    const w = fins ? 0.095 : 0.145
    const d = fins ? 0.77 : aisle ? depth + 0.05 : 0.2
    panel(x - w, x + w, bottom, top, d, fins ? 0xcb774d : aisle ? wall : 0xf4e9d4)
    for (const s of [-w, w])
      solid.quad(
        at(x + s, bottom),
        at(x + s, top),
        at(x + s, top, d),
        at(x + s, bottom, d),
        fins ? 0x864731 : 0x9d8876
      )
  }
  panel(0, len, bottom, bottom + 0.17, 0.12, 0x857566)
}

// Each tower has one continuous balcony elevation facing Av. Atlántico.
// The return wall steps around a central service core on the opposite side.
const loeflingTowers = new Set([city.blocks[25539], city.blocks[25540]])
function loeflingFace(solid, at, panel, len, h, street, back) {
  const brick = 0xaa5b47
  const cap = 0xd6b094
  const rise = h / 16
  if (street)
    uvQuad(solid, at(0, 0), at(len, 0), at(len, h), at(0, h), brick, -3328.02, 0, -len / 3.4, 16)
  else panel(0, len, 0, h, 0, brick)
  if (len < 5) return
  panel(0, len, h - 0.45, h + 0.22, 0.07, cap)
  if (len < 15) {
    panel(0, len * 0.37, 0, h, 0.045, 0xa14f39)
    panel(len * 0.37, len * 0.43, 0, h, 0.08, 0xe6b394)
    return
  }
  for (let row = 0; row < 16; row++) {
    const y = row * rise
    if (back) {
      for (const x of [0.18, 0.51, 0.74]) {
        panel(x * len, (x + 0.13) * len, y + rise * 0.43, y + rise * 0.81, 0.08, 0x494846)
      }
      continue
    }
    for (const f of len > 24 ? [0.07, 0.57] : [0.122]) {
      const left = len * f,
        right = left + len * (len > 24 ? 0.36 : 0.746)
      uvQuad(
        solid,
        at(left, y + 0.12, 0.1),
        at(right, y + 0.12, 0.1),
        at(right, y + rise * 0.94, 0.1),
        at(left, y + rise * 0.94, 0.1),
        0x314351,
        -768.01,
        row + 0.01,
        -6.98,
        0.98
      )
      const out = 1.42
      solid.quad(
        at(left, y + 0.1),
        at(right, y + 0.1),
        at(right, y + 0.1, out),
        at(left, y + 0.1, out),
        0x896358
      )
      panel(left, right, y, y + 0.21, out, cap)
      panel(left, right, y + 0.21, y + 0.96, out - 0.06, 0x35414a)
      if (!street) continue
      panel(left, right, y + 0.95, y + 1.03, out, 0xb5a395)
      for (let k = 0; k <= 8; k++) {
        const x = left + ((right - left) * k) / 8
        panel(x - 0.04, x + 0.04, y + 0.18, y + 1, out, 0x202932)
        if (k % 2 === 0) panel(x - 0.09, x + 0.09, y + 0.18, y + rise, 0.22, 0xc1ab9d)
      }
      if (row % 4 === 1) panel(left + 1, left + 3.2, y + 1.32, y + rise * 0.91, 0.17, 0x87989c)
    }
  }
}

const campusDestinations = new Map()
for (const [id, blocks] of [
  ['ucab-modulos', [24102, 24103, 24104, 24105, 24118, 24119, 24120]],
  ['ucab-patio', [24116]],
  ['gonzalo-mendez', [33698, 33808]],
  ['gonzalo-mendez-i', [26214, 27727, 55983]],
  ['iberoamericano', [25652]],
  ['torres-loefling', [25539, 25540]],
])
  for (const i of blocks) campusDestinations.set(city.blocks[i], secondaryViews.get('#' + id))
for (const wing of proceresWings) campusDestinations.set(wing, secondaryViews.get('#los-proceres'))

// Leave the sports courts and reconstructed public forecourts free of
// randomly placed vegetation. The schools place their own palms here.
function campusGround(x, z) {
  if (x > -830 && x < -620 && z > -458 && z < -238) {
    const a = x + 602,
      b = z + 268.1,
      u = a * cos(0.345) - b * sin(0.345),
      v = a * sin(0.345) + b * cos(0.345)
    if ((u > -191 && u < -37 && v > -122 && v < -45) || (u > -72 && u < -22 && v > -197 && v < -121))
      return true
  }
  if (x < -660 || x > 2230 || z < -1755 || z > 1185) return false
  return (
    (x > 1210 && x < 1308 && z > 1076 && z < 1156) ||
    (x > 652 && x < 777 && z > 345 && z < 432) ||
    (x > 1960 && x < 2009 && z > -65 && z < -28) ||
    (x > 1991 && x < 2120 && z > -97 && z < 22 && Math.abs(z + 0.88 * (x - 1991)) < 16) ||
    (x > 1792 && x < 1846 && z > -96 && z < -52) ||
    (x > -643 && x < -561 && z > -284 && z < -224) ||
    (x > 300 && x < 341 && z > -1714 && z < -1674)
  )
}
