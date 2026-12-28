// Exterior attributes matched offline. Share the same record across all blocks
// with this finish. Missing observations stay separate from district estimates.
const surveyedFacades = new WeakMap()
for (const [use, wall, roof, material, compound, gaps] of facadeSurvey) {
  const record = { use, wall, roof, material, compound }
  let id = 0
  for (const gap of gaps) {
    id += gap
    surveyedFacades.set(city.blocks[id], record)
  }
}

// Named parcels intersected offline with the OSM apartment footprints.
// Only the synthetic heights in tools/export.py are eligible for replacement.
// Keep measured heights and prior raster estimates. See docs/housing-survey.md.
const estateFaces = new WeakMap()
for (const [first, last, scheme, floors, preserve] of [
  [89, 112, 'aro', 4, [89, 101, 104, 105, 109, 110]],
  [
    114,
    145,
    'aro',
    4,
    [117, 118, 119, 120, 124, 125, 127, 128, 130, 131, 132, 136, 137, 139, 140, 144],
  ],
  [227, 235, 'caura', 4, [229, 233]],
  [249, 271, 'ventuari', 4, [257, 258]],
  [404, 447, 'curagua', 3, [416, 423]],
  [478, 486, 'sabana', 3, []],
  [498, 507, 'sabana', 3, []],
  [24341, 24348, 'brasil', 3, [24342, 24343]],
  [24351, 24351, 'brasil', 3, []],
  [25515, 25516, 'tumeremo', 0, []],
]) {
  for (let id = first; id <= last; id++) {
    const block = city.blocks[id]
    const observed = surveyedFacades.get(block)
    if (observed?.use !== 'apartments' || observed.material || observed.wall != null) continue
    estateFaces.set(block, scheme)
    if (floors && !preserve.includes(id) && block[0] >= 6 && block[0] <= 27 && block[0] % 3 === 0)
      block[0] = 3 * floors
  }
}

// Two housing complexes cross or sit inside larger neighbourhoods. Test
// against their own boundaries before assigning the nearest place’s finish.
// OSM ways 900411405 and 922165690, rounded to local metres.
const countryClubLot = [
  918, 2414, 881, 2377, 861, 2358, 836, 2338, 796, 2309, 759, 2287, 720, 2269, 647, 2241, 611, 2230,
  558, 2216, 532, 2206, 512, 2196, 490, 2182, 470, 2165, 450, 2143, 438, 2129, 410, 2089, 369, 2031,
  343, 1991, 320, 1955, 233, 2007, 131, 2065, 81, 2101, 68, 2129, 58, 2146, 23, 2173, 6, 2187, 6,
  2266, 104, 2310, 189, 2342, 234, 2361, 326, 2426, 406, 2497, 441, 2540, 448, 2538, 480, 2572, 511,
  2583, 528, 2590, 590, 2616, 642, 2653, 750, 2554, 764, 2549, 777, 2556, 828, 2500,
]
const villaLatinaLot = [
  2221, 994, 2314, 1141, 2359, 1228, 2368, 1283, 2370, 1289, 2383, 1333, 2390, 1355, 2455, 1281, 2507,
  1203, 2524, 1168, 2533, 1125, 2532, 1083, 2518, 1007, 2504, 979, 2489, 958, 2469, 940, 2355, 866,
  2343, 862, 2270, 954, 2258, 969,
]
const countryClubBounds = bounds(countryClubLot)
const villaLatinaBounds = bounds(villaLatinaLot)
const localHomes = {
  'Unare I': 'unare',
  'Unare II': 'unare',
  'Unare III': 'unare',
  'Sector A de Sur Aeropuerto': 'sur',
  'Sector B de Sur Aeropuerto': 'sur',
  'Sector C de Sur Aeropuerto': 'sur',
  'Río Caura': 'caura',
  'Río Aro': 'aro',
  'Río Negro': 'negro',
  Ventuari: 'ventuari',
  Curagua: 'curagua',
  'Sector 1 de Caujaro': 'caujaro',
  'Sector 2 de Caujaro': 'caujaro',
  'Villa Africana': 'africana',
  'Villa Granada': 'granada',
  'Villa Brasil': 'brasil',
  'Campo A-1 de Ferrominera': 'campoA',
  'Campo A-2 de Ferrominera': 'campoA',
}
function homeDistrict(block, survey, x, z, place) {
  if (survey?.use === 'apartments' || block[0] > 9.5) return null
  if (survey?.compound) return survey.compound === 'nautica' ? 'nautica' : null
  if (touches(x, z, countryClubBounds) && inside(x, z, countryClubLot)) return 'country'
  if (touches(x, z, villaLatinaBounds) && inside(x, z, villaLatinaLot)) return 'latina'
  return localHomes[place] ?? null
}

// The individual houses face internal streets, even when an avenue is
// closer to the rear wall. Check each edge, including joined roof polygons.
function villaLatinaFrontage(block) {
  const p = block[2]
  let edge = -1,
    score = Infinity
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dz = p[i + 3] - p[i + 1],
      len = hyp(dx, dz)
    if (len < 3.7 || len > 47) continue
    const x = p[i] + dx * 0.5,
      z = p[i + 1] + dz * 0.5
    const road = roadAt(x, z, villaLatinaRoads)
    if (road.d > 25 || road.d < road.w * 0.5 + 0.15) continue
    const u = road.x - x,
      v = road.z - z
    const skew = Math.abs(u * dx + v * dz) / (road.d * len)
    if (skew > 0.65 || inside(x + (u / road.d) * 0.17, z + (v / road.d) * 0.17, p)) continue
    if ([0.14, 0.41, 0.68].some((t) => blocked(x + u * t, z + v * t))) continue
    const rank = road.d + 9 * skew - 0.13 * Math.min(len, 13)
    if (rank < score) {
      score = rank
      edge = i / 2
    }
  }
  residentialEdges.set(block, edge)
  return edge
}

// Villa Latina in Los Olivos, separate from the similarly named towers.
// The tiled porch and two-car gate are neighbourhood references. Doors,
// metalwork, planters and upper windows vary by footprint. No house numbers.
function villaLatinaHouse(solid, at, panel, len, h, style, street, ox, oz, leaves) {
  const { paint, tile, variant } = style
  const iron = [0x434640, 0x684937, 0xe5dfd2, 0x353f43][(variant >>> 13) % 4]
  const wood = [0x70422e, 0x5b3b2a, 0x8b5640][variant % 3]
  const stone = [0xcaa684, 0xbb9074, 0xc6b395][(variant >>> 8) % 3]
  const trim = 0xfff5e5
  const upper = h >= 5.35
  const floor = upper ? Math.min(3.3, h * 0.5) : h
  const cap = Math.min(2.42, floor - 0.33)
  const span = (a, b, y, k, d, f, tint) =>
    solid.quad(at(a, y, d), at(b, y, d), at(b, k, f), at(a, k, f), tint)
  const shade = (a, b, y, depth, drop) => {
    uvQuad(
      solid,
      at(a, y + drop),
      at(b, y + drop),
      at(b, y, depth),
      at(a, y, depth),
      tile,
      -1280.01,
      0.01,
      -(b - a) * 4.5,
      Math.max(1.5, depth * 3.8)
    )
    panel(a, b, y - 0.13, y, depth, wood)
    if (street) span(a, b, y - 0.13, y - 0.13, 0, depth, 0x9d7a5a)
  }
  const post = (x, d, y) => {
    panel(x - 0.105, x + 0.105, 0, y, d, trim)
    for (const u of [x - 0.105, x + 0.105])
      solid.quad(at(u, 0, 0.02), at(u, 0, d), at(u, y, d), at(u, y, 0.02), 0xd0bca2)
    panel(x - 0.124, x + 0.124, 0, 0.41, d + 0.018, stone)
    panel(x - 0.138, x + 0.138, y - 0.17, y, d + 0.014, trim)
  }
  cladding(solid, at, 0, len, 0, h, 0, paint, 9, len / 3, upper ? 2 : 1)
  // Divide wide joined footprints into bays using the local mapped lot widths.
  const n = Math.max(1, Math.round(len / 10.9))
  const w = len / n
  for (let j = 0; j < n; j++) {
    const start = j * w,
      end = start + w
    const left = ((variant >>> 8) + j) % 2 === 0
    const gate = Math.min(w * 0.57, w - 1.74, 5.38)
    const l = left ? start + 0.22 : end - 0.22 - gate,
      r = l + gate
    const a = left ? r + 0.25 : start + 0.22,
      b = left ? end - 0.22 : l - 0.25
    const door = left ? a : b - 0.99
    const u = left ? a + 1.17 : a,
      v = left ? b : b - 1.17
    const narrow = v - u < 0.81
    const mid = (l + r) / 2
    const court = ((variant >>> 5) + j) % 4 === 1 && w > 7
    const eaves = ((variant >>> 9) + j) % 3 !== 1
    const tone = court ? 0xdcb48a : trim
    cladding(solid, at, l, r, 0.025, cap, 0.057, iron, variant % 3 === 1 ? 18 : 20, 2)
    cladding(solid, at, door, door + 0.99, 0.05, cap - 0.09, 0.061, wood, 4, 1)
    if (court) {
      panel(a - 0.07, b + 0.07, 0, cap + 0.2, 0.032, stone)
      if (!narrow)
        cladding(solid, at, u, v, 1.21, cap - 0.16, 0.07, paint, 19, Math.ceil((v - u) * 3), 5)
    } else if (!narrow)
      cladding(
        solid,
        at,
        u,
        v,
        0.89,
        cap - 0.24,
        0.06,
        iron,
        15,
        Math.max(1, Math.round((v - u) / 2))
      )
    if (upper) {
      cladding(
        solid,
        at,
        start + 0.22,
        end - 0.22,
        floor,
        h,
        0.032,
        paint,
        16,
        Math.max(2, Math.round(w / 3.7)),
        1,
        (variant + j) % 31
      )
      panel(start, end, floor - 0.16, floor, 0.16, trim)
    }
    if (upper || eaves) {
      const peak = upper ? 0.23 : 0.31
      shade(start, end, h - peak + 0.05, 0.44, peak)
    }
    if (!street) continue
    let pad = 7.5
    // The small projection and paving must finish before either side of a bend.
    for (const t of [start + 0.12, l, mid, r, end - 0.12]) {
      const [x, , z] = at(t, 0)
      const road = roadAt(x + ox, z + oz, undefined, 4)
      pad = Math.min(pad, road.d - road.w * 0.5 - 0.26)
    }
    const depth = Math.max(0.15, Math.min(pad - 0.08, 1.72 + (variant % 5) * 0.19))
    const top = cap + 0.18
    if (pad > 0.24) {
      span(l - 0.13, r + 0.13, 0.082, 0.07, 0, pad, 0xc79773)
      span(door, door + 0.99, 0.075, 0.066, 0, pad, 0xb87b58)
      for (const t of [l - 0.13, r - 0.02]) span(t, t + 0.15, 0.095, 0.084, 0, pad, 0x8e5340)
      for (let z = 0.75; z < pad - 0.04; z += 0.81) span(l, r, 0.091, 0.091, z, z + 0.024, 0xe4c4a6)
    }
    // Rolling or paired steel door and a separate wooden pedestrian entrance.
    panel(mid - 0.04, mid + 0.04, 0.04, cap, 0.081, iron)
    panel(door + 0.77, door + 0.82, 0.94, 1.22, 0.1, 0xdcc59b)
    panel(door - 0.05, door + 1.04, cap - 0.1, cap, 0.15, wood)
    if (!narrow && !court) {
      panel(u - 0.04, v + 0.04, 0.77, 0.9, 0.146, trim)
      panel(u - 0.04, v + 0.04, 0, 0.37, 0.05, stone)
    }
    const rise = Math.min(0.56, depth * 0.24)
    if (eaves) shade(start + 0.02, end - 0.02, top, depth, rise)
    else {
      shade(l - 0.17, r + 0.17, top, depth, rise)
      shade(a - 0.07, b + 0.07, top + 0.13, Math.min(depth, 0.79), Math.min(0.26, rise))
    }
    if (!upper && h > 3.85) {
      const t = (start + end) / 2
      const band = Math.min(w * 0.32, 3.5)
      const y = top + rise + 0.14
      if (y < h - 0.69)
        cladding(
          solid,
          at,
          t - band,
          t + band,
          y,
          y + 0.34,
          0.041,
          tone,
          19,
          Math.ceil(band * 5.6),
          2
        )
    }
    const pier = Math.min(depth - 0.045, 0.54)
    if (depth > 0.33) {
      for (const x of [l - 0.045, r + 0.045, left ? end - 0.17 : start + 0.17])
        post(x, pier, top - 0.12)
      const t = left ? end - 0.17 : start + 0.17
      panel(t - 0.073, t + 0.073, 1.59, 1.87, pier + 0.04, iron)
      panel(t - 0.048, t + 0.048, 1.65, 1.8, pier + 0.06, 0xffdd9c)
    }
    if (depth > 0.92) {
      for (const x of [l - 0.045, r + 0.045]) {
        panel(x - 0.074, x + 0.074, 0, top - 0.12, depth - 0.1, wood)
        panel(x - 0.092, x + 0.092, 0, 0.42, depth - 0.075, stone)
      }
      for (let t = l + 0.16; t < r - 0.13; t += 0.73)
        panel(t - 0.045, t + 0.045, top - 0.2, top - 0.1, depth - 0.034, wood)
      if (!narrow) {
        const t = left ? v - 0.43 : u + 0.43
        const d = depth - 0.08
        panel(t - 0.29, t + 0.29, 0.035, 0.42, d, 0xb86a44)
        panel(t - 0.33, t + 0.33, 0.38, 0.48, d + 0.025, 0xd58155)
        for (const x of [t - 0.29, t + 0.29])
          solid.quad(
            at(x, 0.035, d - 0.52),
            at(x, 0.035, d),
            at(x, 0.42, d),
            at(x, 0.42, d - 0.52),
            0x914932
          )
        const [x, , z] = at(t, 0, d - 0.23)
        weedClump(leaves, x, z, 1.06, 0.47)
      }
    }
    // Paired iron patio chairs under a deep eave and terracotta pots.
    // Based on the porch photographs in docs/villa-latina-homes.md.
    if (!economicalHomes && depth > 1.25 && v - u > 1.94 && !court && eaves) {
      const d = depth * 0.51
      const dir = left ? 1 : -1
      for (const i of [0, 1]) {
        const x = (left ? u : v) + dir * (0.35 + i * 0.67)
        for (const sign of [-1, 1]) {
          const t = x + sign * 0.236
          for (const z of [d - 0.22, d + 0.22]) {
            span(t - 0.019, t + 0.019, 0.07, z < d ? 0.88 : 0.55, z, z, trim)
          }
          span(t - 0.025, t + 0.025, 0.545, 0.545, d - 0.23, d + 0.23, trim)
        }
        span(x - 0.246, x + 0.246, 0.391, 0.391, d - 0.235, d + 0.235, 0xced4c6)
        span(x - 0.25, x + 0.25, 0.38, 0.445, d + 0.235, d + 0.235, trim)
        for (let j = -2; j <= 2; j++)
          span(x + j * 0.076 - 0.013, x + j * 0.076 + 0.013, 0.49, 0.84, d - 0.226, d - 0.25, trim)
        span(x - 0.25, x + 0.25, 0.81, 0.89, d - 0.242, d - 0.242, trim)
      }
    }
    if (!economicalHomes && depth > 1.15 && !narrow) {
      const bars = Math.min(10, Math.ceil((v - u) * 4))
      const low = court ? 1.21 : 0.89
      for (let i = 0; i <= bars; i++) {
        const x = u + ((v - u) * i) / bars
        panel(x - 0.015, x + 0.015, low, cap - 0.2, 0.104, trim)
      }
      for (const y of [low, low + 0.51, cap - 0.21]) panel(u, v, y, y + 0.036, 0.115, trim)
      if (!court && v - u > 1.2)
        cladding(solid, at, u, v, 0.145, 0.71, 0.064, 0xb86e51, 13, Math.round(v - u), 1)
    }
    if (upper) {
      const y = floor + 0.75
      span(l, r, floor, floor, 0, 0.4, 0xbeac96)
      panel(l, r, y, y + 0.056, 0.39, iron)
      if (court && leaves) {
        panel(mid - 0.63, mid + 0.63, floor, floor + 0.33, 0.41, 0xb56346)
        for (let k = 0; k < 3; k++)
          panel(
            mid - 0.6 + 0.38 * k,
            mid - 0.3 + 0.38 * k,
            floor + 0.33,
            floor + 0.56 + (k % 2) * 0.1,
            0.3,
            0x6f8e48
          )
      }
      for (let k = 0; k <= 7; k++) {
        const t = l + (k * gate) / 7
        panel(t - 0.023, t + 0.023, floor, y, 0.39, iron)
      }
    }
  }
}

// Place points choose a family of finishes, never an individual address.
// Cache by footprint so streaming either camera uses exactly the same family.
const housingDistricts = landmarks.filter((p) => p[3] === 'district')
const localFinishes = new WeakMap()
const wallPaint = {
  granada: [0xf0ddbd, 0xe6c98c, 0xf4e5ce, 0xe6d49d, 0xe8bf74, 0xf1e3d6],
  latina: [0xf8f5ed, 0xeae4da, 0xf6edda, 0xeee5d2, 0xe9dece, 0xf7f0e9],
  unare: [0xe3cba8, 0xebb799, 0xb3cebe, 0xe3d7a8, 0xa8c4ce, 0xc2bbab],
  ventuari: [0xe8dece, 0xf6ebda, 0xc9ab8b, 0xe6d4aa, 0xe6ccb4, 0xefe5d9],
  country: [0xfffaef, 0xf7f1df, 0xf9f8f4, 0xf4f2e6, 0xf7f3e9, 0xf6eed7],
  saltos: [0xffedbd, 0xf6e3b6, 0xfff4d9, 0xeecf99, 0xf6e9d0, 0xffedc9],
  colombia: [0xebba89, 0xdb917e, 0x9ec6b4, 0xf3d5a1, 0x91bdc9, 0xe7e1ce],
  campo: [0xb45c3f, 0xbd6a4f, 0xd07d61, 0xf2e8d6, 0xf0dbbe, 0xe9e2d6],
  garden: [0xf1ede2, 0xeee9dd, 0xe9d4b7, 0xdedfd9, 0xf8f6ed, 0xd1c2af],
  clay: [0xc68461, 0xc88f6d, 0xddd1b7, 0xc69772, 0xe7d6af, 0xf2e6d2],
  arc: [0xf7f2df, 0xf2e6d5, 0xefece6, 0xdac3a4, 0xf2e8d3, 0xeee5d7],
  row: [0xeacb93, 0xe1b274, 0xd0a16a, 0xe8c17f, 0xeac179, 0xd7aa67],
  mixed: [0xe9c594, 0xdba088, 0xbad0bc, 0xf0ebde, 0xdcd4b8, 0xa4c8c6],
  coastal: [0xe4ddcb, 0xebe3cd, 0xd9c9ae, 0xefe9dc, 0xbad2c8, 0xcdd3d8],
}
function housingFinish(block, x, z, seed) {
  let style = localFinishes.get(block)
  if (style) return style
  const survey = surveyedFacades.get(block)
  let place = '',
    best = Infinity
  for (const [name, u, v] of housingDistricts) {
    const dd = (x - u) ** 2 + (z - v) ** 2
    if (dd < best) {
      best = dd
      place = name
    }
  }
  // OSM way 694563590 is the plaza service building.
  const service = block === city.blocks[24091]
  if (service) residentialEdges.set(block, -1)
  const local = service ? null : homeDistrict(block, survey, x, z, place)
  const estate = estateFaces.get(block)
  const [west, north, east, south] = block.b
  if (local === 'latina' && east - west < 44 && south - north < 44 && block[0] >= 3)
    villaLatinaFrontage(block)
  const compound = survey?.compound
  let family = 'coastal'
  if (compound === 'guayana') family = 'row'
  else if (place === 'Campo B de Ferrominera') family = 'campo'
  else if (compound === 'rio' || place === 'Río Aro') family = 'clay'
  else if (compound === 'nautica' || place === 'Curagua' || place === 'Río Negro') family = 'arc'
  else if (
    compound === 'olivos' ||
    /Chilemex|Los Olivos|Los Saltos|Villa Alianza|Sector Chile|Sector México|Los Mangos|La Cornisa/.test(
      place
    )
  )
    family = 'garden'
  else if (x < -1650) family = 'mixed'
  const variant = (seed * 2654435761) >>> 0
  const palette = (variant >>> 9) % 6
  const terrace = family === 'campo' && block[0] >= 5.4 && variant % 3 !== 2
  // Keep compound finishes and measured colours ahead of neighbourhood defaults.
  const saltos = !compound && place === 'Los Saltos'
  const colombia = !compound && place === 'Villa Colombia'
  const colours = wallPaint[local] ?? wallPaint[saltos ? 'saltos' : colombia ? 'colombia' : family]
  const paint =
    survey?.wall ?? colours[terrace ? palette % 3 : family === 'campo' ? 3 + (palette % 3) : palette]
  const brick = survey?.material
    ? survey.material === 'brick'
    : terrace || (family === 'clay' && palette < 4)
  const porchTile =
    local === 'latina' ||
    local === 'granada' ||
    local === 'country' ||
    local === 'ventuari' ||
    (local === 'aro' && !brick)
  let modern =
    family === 'garden' ||
    family === 'campo' ||
    (!colombia && family === 'coastal' && variant % 5 === 1)
  if (local) modern = local === 'africana' && variant % 3 === 1
  else if (saltos) modern = variant % 5 === 4
  const arch = family === 'arc' && compound !== 'nautica' && (variant >>> 6) % 3 !== 1
  let tiled = !modern && family !== 'clay' && (family === 'arc' || variant % 5 < 2)
  if (porchTile || compound === 'nautica') tiled = true
  else if (local === 'unare') tiled = variant % 7 === 0
  else if (saltos) tiled = !modern
  else if (colombia) tiled = variant % 5 === 0
  let metal = [0x484c49, 0x55473d, 0xdbd6c8, 0x384045, 0x77635a, 0x58726c][(variant >>> 17) % 6]
  if (local === 'ventuari' || (local === 'granada' && variant % 2 === 0)) metal = 0xece5d9
  else if (saltos) metal = [0x373b38, 0x5c4131, 0x353d42, 0x674a39][(variant >>> 17) % 4]
  else if (family === 'arc' || family === 'row') metal = 0xe2dfd2
  const tile =
    local === 'country' ? 0xe4b23f : [0xac543c, 0xa85a3f, 0xbb7051, 0xc18064][(variant >>> 8) % 4]
  style = {
    place,
    service,
    estate,
    entry: estate ? estateEntry(block, estate) : null,
    local,
    saltos,
    colombia,
    terrace,
    paint,
    brick,
    modern,
    arch,
    tiled,
    metal,
    tile,
    family,
    variant,
  }
  if (block[0] >= 3 && block[0] <= 9.5 && survey?.use !== 'apartments' && !estate) {
    const profile = residentialType(block, x, z, style)
    if (profile) {
      style.profile = profile
      // Recorded finishes and brickwork take priority. The tall houses
      // keep their existing height even when the local reference has a terrace.
      if (survey?.wall == null && !brick)
        style.paint = residentialTypes[profile][3 + ((variant >>> 9) % 3)]
      style.modern = ['antillana', 'alianza', 'caroni', 'arboleda'].includes(profile)
      style.tiled =
        !style.modern &&
        (['mangos', 'rubiera', 'africana', 'granada', 'jardines', 'terrazas'].includes(profile) ||
          (profile === 'olivos' ? variant % 3 !== 0 : tiled))
      if (east - west < 44 && south - north < 44) secondaryHouseFront(block, x, z)
    }
  }
  localFinishes.set(block, style)
  return style
}

// Shared UV convention for the solid batch. Each 256-unit band selects
// one material in the district shader. Margins keep edge pixels in the band.
function cladding(solid, at, l, r, base, cap, d, tint, slot, panes = 1, rows = 1, phase = 0) {
  uvQuad(
    solid,
    at(l, base, d),
    at(r, base, d),
    at(r, cap, d),
    at(l, cap, d),
    tint,
    -slot * 256 - 0.006 - phase,
    0.006,
    -Math.min(254 - phase, panes) + 0.012,
    rows - 0.012
  )
}

function houseWall(solid, at, len, h, style, edge, street) {
  if (style.service) {
    cladding(solid, at, 0, len, 0, h, 0, 0xe6ddc6, 9, len / 3)
    if (len > 3.8)
      cladding(solid, at, 0.35, len - 0.35, 1.86, 2.51, 0.035, 0xbd9472, 19, Math.round(len * 2), 3)
    return
  }
  const { paint, brick, variant } = style
  const floors = Math.max(1, Math.round(h / 3.6))
  // Keep the blank party walls, occasional ventilation panel or smaller
  // side windows seen behind the garden wall. Avoid repeated shop textures.
  const blank = len < 3.4 || ((variant >>> 4) + edge) % 4 === 0
  const slot = blank ? (brick ? 13 : 9) : brick ? 2 : 16
  const width = blank ? 3 : street ? 4.8 : 4.5
  cladding(
    solid,
    at,
    0,
    len,
    0,
    h,
    0,
    paint,
    slot,
    Math.max(1, Math.round(len / width)),
    floors,
    ((variant >>> 8) + edge) % 47
  )
  if (street && style.local === 'latina' && len > 3.2) {
    cladding(solid, at, 0, len, 0, 0.32, 0.028, 0xcda886, 9, len / 3)
    cladding(solid, at, 0, len, h - 0.14, h, 0.047, style.tile, 5, len * 4, 1)
    // Side-yard reference from the 2014 Villa Latina gallery. Keep the
    // grilles shallow so the narrow returns keep their original clearance.
    if (!economicalHomes && len > 5 && h > 2.85 && !blank) {
      const center = len * 0.5
      const face = (a, b, y, k, f, col) =>
        solid.quad(at(a, y, f), at(b, y, f), at(b, k, f), at(a, k, f), col)
      face(center - 0.91, center + 0.91, 0.95, 2.18, 0.035, 0x3c535a)
      for (let j = -5; j <= 5; j++)
        face(center + j * 0.18 - 0.014, center + j * 0.18 + 0.014, 0.9, 2.22, 0.083, 0x202e2e)
      for (const y of [0.9, 1.46, 2.17])
        face(center - 0.94, center + 0.94, y, y + 0.052, 0.093, 0x263638)
      if ((edge + variant) % 3 === 0) {
        face(center + 1.18, center + 2.05, 1.96, 2.55, 0.18, 0xc8c8b6)
        for (let k = 0; k < 5; k++)
          face(center + 1.25, center + 1.97, 2 + k * 0.096, 2.044 + k * 0.096, 0.188, 0x636d6b)
        for (const x of [center + 1.18, center + 2.05])
          solid.quad(at(x, 1.96, 0), at(x, 1.96, 0.18), at(x, 2.55, 0.18), at(x, 2.55, 0), 0x737873)
      }
    }
  }
  if (street && style.saltos && blank && len > 4 && h <= 9.5) {
    // Return the trim around blank side walls visible from the street.
    cladding(solid, at, 0, len, 0, 0.38, 0.025, 0xb49472, 9, len / 3)
    cladding(solid, at, 0, len, h - 0.16, h, 0.04, 0xfff4dd, 9, len / 3)
  }
}

function neighbourhoodFront(solid, at, panel, len, h, style, street, ox, oz, leaves) {
  if (style.local === 'latina')
    return villaLatinaHouse(solid, at, panel, len, h, style, street, ox, oz, leaves)
  if (style.profile) return localHouseFront(solid, at, panel, len, h, style, street, ox, oz, leaves)
  if (style.saltos && len >= 7.6 && h >= 3)
    return saltosFront(solid, at, len, h, style, street, ox, oz, leaves)
  const { paint, brick, modern, arch, tiled, metal, tile, family, variant, saltos, colombia } = style
  const courses = brick ? 13 : 9
  const upper = h >= 5.4
  const height = upper ? Math.min(3.35, h / 2) : h
  const lintel = Math.min(height - 0.25, 2.51)
  const left = (variant & 2) === 0
  const { local } = style
  const lowWall = local === 'campoA' || local === 'ventuari' || local === 'country'
  const porch =
    local === 'africana' ||
    local === 'brasil' ||
    local === 'caujaro' ||
    local === 'curagua' ||
    local === 'granada'
  const gated = family !== 'row' && local !== 'country'
  const wide =
    local === 'campoA' ||
    local === 'negro' ||
    local === 'caura' ||
    local === 'africana' ||
    local === 'caujaro'
  let garageWidth = variant % 3 ? 3.42 : 4.5
  if (saltos) garageWidth = 5.85
  else if (wide) garageWidth = 5.52
  else if (porch || local === 'sur') garageWidth = 4.64
  else if (colombia) garageWidth = 3.05
  else if (modern) garageWidth = 5.05
  const opening = gated ? Math.min(len * (saltos ? 0.61 : 0.53), garageWidth) : 1.24
  const l = left ? 0.3 : len - opening - 0.3,
    r = l + opening
  const a = left ? r + 0.26 : 0.23,
    b = left ? len - 0.23 : l - 0.26
  const olivos = !local && style.place === 'Los Olivos' && len >= 8 && variant % 4 !== 2
  const chilemex = style.place === 'Chilemex' && len >= 8 && variant % 5 !== 1
  const alianza = style.place === 'Villa Alianza'
  const privateWall =
    (saltos && variant % 3 !== 0) ||
    olivos ||
    chilemex ||
    (modern && !style.terrace && (variant >>> 7) % 3 !== 1)
  const row = family === 'row'
  let base = family === 'mixed' && variant % 3 === 0 ? 0xac674d : 0xaaa08d
  if (local === 'country') base = 0xe4b23f
  else if (local === 'ventuari') base = 0xa28668
  else if (colombia && !brick)
    base = [0x826354, 0x994e3f, 0x426861, 0xae7945, 0x47687b, 0x767762][(variant >>> 9) % 6]
  else if (brick) base = 0x965c43
  else if (modern) base = 0xc6bcaf
  const accent = tiled ? tile : modern ? 0xf4f0e8 : paint
  const glass = family === 'arc' || row ? 0xe9e4d8 : metal
  cladding(solid, at, 0, len, 0, height, 0, paint, courses, len / 3)
  let gateSlot = variant % 3 === 0 ? 4 : 20
  if (local === 'caura' || saltos) gateSlot = 18
  else if (local === 'unare' || lowWall || colombia || (alianza && variant % 3)) gateSlot = 20
  else if (row || modern) gateSlot = 18
  cladding(solid, at, l, r, 0.02, lintel, 0.052, row ? 0xe8e2d6 : metal, gateSlot, gated ? 2 : 1)
  const entry = gated && b - a > 4.65
  const door = left ? a : b - 1.07
  const u = entry && left ? a + 1.3 : a,
    v = entry && !left ? b - 1.3 : b
  if (entry) cladding(solid, at, door, door + 1.07, 0.03, lintel - 0.12, 0.05, metal, 18)
  const lights = Math.max(1, Math.round((v - u) / 3.25))
  if (chilemex && v - u > 2.25) {
    // Recessed glazing beside a solid stair core and a tall, white portal.
    const near = left ? u : v - (v - u) * 0.45
    cladding(solid, at, near, near + (v - u) * 0.45, 0.38, height, 0.032, 0x426377, 3, 3, 2)
    if (entry) cladding(solid, at, door, door + 1.07, 0.06, lintel, 0.075, 0x834e34, 4)
  } else if (local === 'nautica') {
    // A short lattice of fired clay blocks beside the tiled entrance.
    cladding(solid, at, u, v, 0.63, lintel - 0.16, 0.049, 0xb65f43, 19, Math.ceil((v - u) * 2.3), 5)
  } else if (!privateWall) {
    cladding(solid, at, u, v, 0.87, lintel - 0.13, 0.04, glass, 15, lights)
  } else if (!saltos && !olivos && (variant & 4) !== 0) {
    cladding(solid, at, u, v, 1.83, 2.27, 0.035, paint, 19, Math.ceil((v - u) * 2.8), 2)
  }
  if (style.terrace && len > 5.6) {
    campoTerrace(solid, at, panel, len, height, h, style, street)
  } else if (upper && chilemex && v - u > 2.25) {
    const near = left ? u : v - (v - u) * 0.45
    cladding(solid, at, 0, len, height, h, 0, paint, 9, len / 3)
    cladding(solid, at, near, near + (v - u) * 0.45, height, h - 0.56, 0.032, 0x547789, 3, 3, 2)
    panel(l - 0.23, r + 0.23, height, h, 0.21, paint)
    panel(l, r, height + 0.62, h - 0.63, 0.24, 0x253843)
    panel(l, r, height + 0.62, height + 0.75, 0.36, 0xc9c4b8)
  } else if (upper && olivos) {
    cladding(solid, at, 0, len, height, h, 0, paint, 9, len / 3)
    cladding(solid, at, l, r, height, h, 0.05, paint, 16, 2)
    if (b - a > 4.4)
      cladding(
        solid,
        at,
        a,
        b,
        height + 0.2,
        h - 0.2,
        0.05,
        paint,
        16,
        Math.max(1, Math.floor((b - a) / 4))
      )
  } else if (upper) {
    cladding(
      solid,
      at,
      0,
      len,
      height,
      h,
      0,
      paint,
      arch ? 17 : brick ? 2 : 16,
      Math.max(1, Math.round(len / (arch ? 6.75 : modern ? 4.35 : 3.75))),
      Math.max(1, Math.round((h - height) / 3.2)),
      variant % 47
    )
  }
  if (!street) return
  const line = (u, v, y0, y1, d0, d1, colour) =>
    solid.quad(at(u, y0, d0), at(v, y0, d0), at(v, y1, d1), at(u, y1, d1), colour)
  // Garage, pedestrian gate, curb apron and column shadows have separate
  // depths. Stop the apron short of the nearest carriageway.
  const [cx, , cz] = at((l + r) * 0.5, 0)
  const road = roadAt(cx + ox, cz + oz)
  let pad = Math.min(8.8, road.d - road.w * 0.5 - 0.29)
  if (saltos || porch || local === 'negro') {
    for (const t of [l - 0.21, r + 0.21, left ? a + 1.07 : b - 1.07]) {
      const [x, , z] = at(t, 0)
      const near = roadAt(x + ox, z + oz)
      pad = Math.min(pad, near.d - near.w * 0.5 - 0.29)
    }
  }
  if (pad > 0.5) {
    const sand = saltos
      ? 0xd1bda3
      : family === 'arc' || brick || local === 'granada' || local === 'caura'
        ? 0xb68069
        : 0xbcb4a7
    line(l - 0.21, r + 0.21, 0.086, 0.078, 0, pad, sand)
    if (saltos) {
      // Contrasting paver borders end with the driveway at the kerb.
      for (const t of [l - 0.21, r + 0.02]) line(t, t + 0.19, 0.1, 0.092, 0, pad, 0x986848)
      if (entry) line(door, door + 1.07, 0.086, 0.078, 0, pad, sand)
    }
    if (pad > 1.6) line(a, b, 0.058, 0.058, 0, 0.84, 0xb7b0a3)
  }
  if (!colombia) panel(u - 0.14, v + 0.14, 0, brick ? 0.22 : privateWall ? 0.31 : 0.62, 0.028, base)
  if (saltos) {
    // Capped masonry piers frame the two leaves of the metal portón.
    const trim = 0xfff4dd
    const piers = [l - 0.07, r + 0.07, left ? len - 0.18 : 0.18]
    for (const t of piers) {
      panel(t - 0.16, t + 0.16, 0, lintel, 0.32, trim)
      for (const k of [t - 0.16, t + 0.16])
        solid.quad(at(k, 0), at(k, 0, 0.32), at(k, lintel, 0.32), at(k, lintel), 0xc6ad86)
      panel(t - 0.21, t + 0.21, lintel - 0.14, lintel + 0.06, 0.38, trim)
      panel(t - 0.19, t + 0.19, 0, 0.38, 0.36, 0xb49472)
    }
    panel((l + r) / 2 - 0.04, (l + r) / 2 + 0.04, 0.02, lintel, 0.1, 0x292727)
    if (privateWall) {
      const t = (u + v) / 2
      panel(t - 0.12, t + 0.12, 1.44, 1.89, 0.09, metal)
      panel(t - 0.08, t + 0.08, 1.53, 1.8, 0.11, 0xffdf9f)
    }
  } else if (colombia) {
    // Painted dado, a ventilated transom and welded horizontal window guards.
    panel(0, len, 0, 0.62, 0.022, base)
    for (const y of [1.22, 1.72, 2.15]) panel(u, v, y, y + 0.04, 0.088, metal)
    if (height > 3.13)
      cladding(
        solid,
        at,
        l,
        r,
        lintel + 0.24,
        lintel + 0.58,
        0.032,
        paint,
        19,
        Math.ceil(opening * 3),
        2
      )
  }
  if (local === 'unare' && height > 3.12) {
    // A ventilated band under the eaves and a two-leaf steel gate.
    cladding(
      solid,
      at,
      0.14,
      len - 0.14,
      height - 0.45,
      height - 0.14,
      0.03,
      paint,
      19,
      Math.ceil(len * 2.7),
      2
    )
    panel((l + r) * 0.5 - 0.033, (l + r) * 0.5 + 0.033, 0, lintel, 0.09, metal)
  }
  if (olivos) {
    line(a, b, height + 0.07, height - 0.08, 0, 0.31, tile)
    panel(a, b, height - 0.16, height - 0.08, 0.31, tile)
    for (const t of [a + 0.36, b - 0.36]) {
      panel(t - 0.088, t + 0.088, height - 0.69, height - 0.38, 0.13, 0x363c3e)
      panel(t - 0.045, t + 0.045, height - 0.6, height - 0.47, 0.14, 0xffe3b3)
    }
  }
  if (alianza && v - u > 4.6) {
    const width = Math.min(2.65, (v - u) * 0.3),
      start = left ? v - width : u
    cladding(solid, at, start, start + width, 0, height, 0.17, 0xa8775d, 13, width / 3)
    panel(start, start + width, height - 0.16, height + 0.04, 0.25, 0xe8dac6)
  }
  if (entry) {
    panel(door + 0.8, door + 0.87, 0.89, 1.17, 0.097, 0xc4b69d)
    panel(door - 0.13, door + 1.18, lintel - 0.13, lintel - 0.04, 0.17, 0x655e53)
  }
  if (!privateWall) panel(u - 0.05, v + 0.05, 0.8, 0.9, 0.14, 0xe6d9c7)
  for (const t of [l, r])
    panel(t - 0.122, t + 0.122, 0, lintel + 0.18, 0.13, modern ? 0xe6e2d9 : paint)
  panel(l - 0.1, r + 0.1, lintel, lintel + 0.12, 0.14, 0x70685d)
  if (!privateWall && lights > 1)
    for (let k = 1; k < lights; k++) {
      const t = u + ((v - u) * k) / lights
      panel(t - 0.088, t + 0.088, 0.62, lintel, 0.108, paint)
    }
  const gallery =
    upper &&
    (local === 'granada' ||
      local === 'sur' ||
      (family === 'mixed' && local !== 'ventuari' && variant % 3 !== 0))
  const d = porch
    ? Math.max(0.35, Math.min(pad - 0.15, 1.45))
    : saltos
      ? 1.04
      : gallery
        ? 0.87
        : modern
          ? 0.41
          : tiled
            ? 0.76
            : 0.49
  const y = gallery ? height : lintel + 0.14
  const from = modern && !saltos ? l - 0.24 : 0,
    to = modern && !saltos ? r + 0.24 : len
  if (tiled && !gallery) {
    uvQuad(
      solid,
      at(from, y + 0.31),
      at(to, y + 0.31),
      at(to, y, d),
      at(from, y, d),
      tile,
      -1280.01,
      0,
      -(to - from) * 4.3,
      3
    )
  } else line(from, to, y, y, 0, d, accent)
  panel(from, to, y - 0.12, y, d, accent)
  line(from, to, y - 0.12, y - 0.12, 0, d, 0x8d7f6a)
  if (porch && d > 0.8 && len >= 6.45) {
    // Porch posts at the edges of the opening, set back from the road.
    const trim = local === 'granada' ? 0xffeace : local === 'africana' ? 0xe1d6c6 : paint
    for (const t of [l, r]) {
      panel(t - 0.097, t + 0.097, 0, y - 0.12, d - 0.07, trim)
      solid.quad(
        at(t + 0.097, 0, d - 0.27),
        at(t + 0.097, 0, d - 0.07),
        at(t + 0.097, y - 0.12, d - 0.07),
        at(t + 0.097, y - 0.12, d - 0.27),
        base
      )
      if (local === 'granada' || local === 'curagua')
        panel(t - 0.14, t + 0.14, 0, 0.4, d - 0.03, base)
    }
  }
  if (modern || upper) {
    const rim = tiled ? tile : 0xf7f5ed
    panel(0, len, h - 0.16, h + 0.09, 0.29, rim)
    line(0, len, h - 0.16, h - 0.16, 0, 0.29, 0x8c837a)
    line(0, len, h + 0.09, h + 0.09, 0, 0.29, rim)
  }
  if (upper && modern && !style.terrace && !saltos && !chilemex && (olivos || variant % 3 === 1)) {
    const shade = (h - height) * 0.81 + height
    for (let j = 0; j < 2; j++) {
      const span = olivos ? opening : len
      const x = (olivos ? l : 0) + span * (j * 0.5 + (olivos ? 0.083 : 0.04)),
        w = span * (olivos ? 0.337 : 0.42)
      line(x, x + w, shade, shade - 0.36, 0, 0.78, 0x426354)
      panel(x, x + w, shade - 0.5, shade - 0.36, 0.78, 0x314c42)
    }
  }
  if (pad > 2 && v - u > 1.4) {
    // Check both ends of the planted strip at intersecting streets.
    let depth = Math.min(pad - 0.38, 3.2)
    for (const t of [u, v]) {
      const [x, , z] = at(t, 0)
      const nearest = roadAt(x + ox, z + oz)
      depth = Math.min(depth, nearest.d - nearest.w * 0.5 - 0.46)
    }
    if (depth > 1.1) {
      const fence =
        lowWall || brick || arch || chilemex || alianza || (!privateWall && variant % 4 === 0)
      if (fence) {
        const y = brick ? 0.86 : lowWall ? 0.63 : 0.45
        const railTop = y + (lowWall ? 0.94 : chilemex ? 1.29 : alianza ? 0.93 : 0.48)
        const iron = chilemex ? 0xeeeae2 : alianza ? 0x394e59 : metal
        cladding(
          solid,
          at,
          u,
          v,
          0,
          y,
          depth,
          lowWall ? base : brick ? 0x995c40 : paint,
          courses,
          (v - u) / 2
        )
        line(u, v, y, y, depth - 0.18, depth, 0xd9cab1)
        panel(u, v, railTop, railTop + 0.06, depth, iron)
        for (const t of [u, v]) {
          solid.quad(at(t, 0), at(t, 0, depth), at(t, y, depth), at(t, y), base)
          panel(t - 0.075, t + 0.075, 0, railTop + 0.13, depth + 0.02, paint)
        }
        const rails = Math.min(lowWall ? 9 : 20, Math.ceil((v - u) / 0.23))
        for (let j = 1; j < rails; j++) {
          const x = u + ((v - u) * j) / rails
          panel(x - 0.026, x + 0.026, y, railTop + 0.01, depth, iron)
        }
      }
      const n = Math.min(5, Math.ceil((v - u) / 1.52))
      for (let j = 0; j < n; j++) {
        const [x, , z] = at(u + ((v - u) * (j + 0.5)) / n, 0, Math.min(depth * 0.61, 1.43))
        weedClump(leaves, x, z, 0.66 + ((variant + j * 3) % 7) * 0.095, 1.12)
      }
      if (leaves && depth > 2.1 && v - u > 3.6 && (saltos || modern || variant % 5 === 1)) {
        const [x, , z] = at(left ? v - 1.05 : u + 1.05, 0, depth - 0.14)
        plant(
          leaves,
          x,
          z,
          4.83 + (variant % 9) * 0.23,
          chilemex || variant % 3 !== 0,
          variant * 0.01
        )
      }
    }
  }
  if (gallery) {
    panel(0, len, y + 0.79, y + 0.88, d, metal)
    panel(0, len, y, y + 0.24, d, paint)
    for (let t = 0.12; t < len; t += 1.54) panel(t, t + 0.064, y + 0.2, y + 0.84, d, metal)
  }
}

// Public OSM ways 1461881029 and 1467685076. Preserve each surveyed wing
// and its roof. The narrower services core interrupts the long window runs.
function residentialTower(id, solid, at, len, low, top, levels, street) {
  const plaza = id === 25759
  const cream = plaza ? 0xe5dac1 : 0xf1e6d1
  const salmon = plaza ? 0xd98d76 : 0xc6a48e
  const pier = plaza ? 0xc4bca7 : 0xe1d1bb
  const face = (a, b, base, cap, d, tint) =>
    solid.quad(at(a, base, d), at(b, base, d), at(b, cap, d), at(a, cap, d), tint)
  if (top - low < 2.25 || len < 2.3 || !levels) {
    face(0, len, low, top, 0, len < 2.3 ? pier : cream)
    return
  }
  const lobby = low < 0.1
  const floorHeight = (top - low) / levels
  const start = lobby ? low + floorHeight : low
  const n = levels - (lobby ? 1 : 0)
  if (lobby) {
    cladding(solid, at, 0, len, low, start, 0, 0x355368, 3, Math.ceil(len / 1.65))
    face(0, len, start - 0.36, start, 0.24, cream)
  }
  if (n < 1) return
  const bays = Math.max(1, Math.round(len / (plaza ? 4.45 : 3.4)))
  const width = len / bays
  face(0, len, start, top, 0, plaza ? salmon : cream)
  for (let i = 0; i < bays; i++) {
    const x = width * i,
      service = plaza ? bays > 2 && i === Math.floor(bays / 2) : i % 5 === 0 && bays > 2
    const a = x + width * (service ? 0.18 : 0.055),
      b = x + width * (service ? 0.82 : 0.945)
    if (service) face(x, x + width, start, top, 0.07, pier)
    cladding(
      solid,
      at,
      a,
      b,
      start,
      top,
      0.105,
      service ? cream : plaza ? salmon : cream,
      14,
      service ? 1 : 2,
      n,
      (i * 5) % 67
    )
    if (!street) continue
    for (let k = 0; k < n; k++) {
      const y = start + (k + 0.28) * floorHeight
      const d = plaza ? 0.46 : 0.26
      face(a, b, y - 0.13, y + 0.05, d, cream)
      solid.quad(at(a, y, 0.09), at(b, y, 0.09), at(b, y, d), at(a, y, d), 0x938c7d)
    }
    if (plaza) face(x, x + 0.14, start, top, 0.165, cream)
  }
  face(0, len, top - 0.23, top, 0.13, cream)
}

// Compare edge directions because tile origins differ between cameras.
// Keep one eligible entrance on the long face nearest a mapped road.
function estateWidth(estate) {
  if (estate === 'sabana' || estate === 'aro') return 14
  return estate === 'tumeremo' ? 9 : 18
}
function estateEntry(block, estate) {
  const p = block[2],
    width = estateWidth(estate)
  let best = Infinity,
    vector = null
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dz = p[i + 3] - p[i + 1]
    if (hyp(dx, dz) < width) continue
    const road = roadAt(p[i] + dx * 0.5, p[i + 1] + dz * 0.5)
    if (road.d < best) {
      best = road.d
      vector = [dx, dz]
    }
  }
  return vector
}

// Long, narrow galleries in Ventuari, the paired projecting windows of Río Aro,
// and the rusty central bay of Gran Sabana. Each vertical strip reuses one UV
// stack for every floor. Parapets and balconies stay in the same opaque batch.
function estateFace(solid, at, panel, len, h, levels, style, street) {
  const { estate, variant } = style
  const sabana = estate === 'sabana'
  const ventuari = estate === 'ventuari'
  const aro = estate === 'aro'
  const tower = estate === 'tumeremo'
  const walls = sabana
    ? 0xe1d7c5
    : ventuari
      ? 0xab5048
      : aro
        ? [0xb6c5ce, 0xe2d3c0, 0xccc9b4][variant % 3]
        : tower
          ? 0xc3bcb2
          : style.paint
  const trim = sabana
    ? variant % 2
      ? 0xb45d4c
      : 0xb36d4f
    : ventuari
      ? 0xe6bc81
      : aro
        ? 0xe8dec2
        : tower
          ? 0xb6aba2
          : 0xe6dbc5
  const dark = 0x77695c
  const gallery = ventuari || estate === 'curagua' || estate === 'caura' || estate === 'brasil'
  const width = estateWidth(estate)
  const skin = (a, b, d, colour, slot, panes) =>
    cladding(solid, at, a, b, 0, h, d, colour, slot, panes, levels, (variant >>> 6) % 37)
  if (len < width) {
    skin(0, len, 0, walls, 12, Math.max(1, len / 4))
    if (len >= 5.6 && !ventuari && !tower) skin(len * 0.35, len * 0.65, 0.031, walls, 16, 1)
    return
  }
  const start = at(0, 0),
    end = at(len, 0)
  const entrance =
    street &&
    style.entry &&
    Math.abs(end[0] - start[0] - style.entry[0]) < 0.01 &&
    Math.abs(end[2] - start[2] - style.entry[1]) < 0.01
  const repeat = Math.max(1, Math.round(len / (tower ? 12 : aro || sabana ? 21 : 34)))
  const unit = len / repeat
  const shelf = (l, r, y, d, tint) => {
    panel(l, r, y - 0.13, y + 0.05, d, tint)
    solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), dark)
  }
  for (let j = 0; j < repeat; j++) {
    const a = j * unit,
      b = a + unit
    const l = a + unit * (ventuari ? 0.24 : 0.34),
      r = b - unit * (ventuari ? 0.24 : 0.34)
    const bays = Math.max(1, Math.round((l - a) / 3.5))
    skin(a, l, 0, walls, 16, bays)
    skin(r, b, 0, walls, 16, bays)
    const depth = street ? (aro ? 0.38 : sabana ? 0.26 : 0.12) : 0.04
    skin(l, r, depth, trim, 14, Math.max(2, Math.round((r - l) / 3.6)))
    for (const x of [l, r]) solid.quad(at(x, 0), at(x, 0, depth), at(x, h, depth), at(x, h), dark)
    if (aro || tower) {
      const middle = (l + r) / 2
      cladding(
        solid,
        at,
        middle - 0.53,
        middle + 0.53,
        0,
        h,
        depth + 0.035,
        0xd9d4bc,
        19,
        3,
        levels * 8
      )
    }
    if (!street) continue
    shelf(l - 0.13, r + 0.13, h - 0.08, depth + 0.29, trim)
    if (entrance) {
      const mid = (l + r) / 2,
        cap = Math.min(2.38, h / levels - 0.24)
      const x = gallery ? mid - (r - l) / 8 : mid
      cladding(solid, at, x - 0.94, x + 0.94, 0, cap, depth + 0.07, 0x656561, 15, 2)
      panel(x - 0.04, x + 0.04, 0, cap, depth + 0.1, trim)
      shelf(x - 1.27, x + 1.27, cap + 0.1, 0.84, sabana ? 0x8d4d32 : trim)
    }
    if (gallery) {
      // Continuous walkways with metal guards. The posts are shared by all levels.
      for (let t = l; t <= r + 0.01; t += (r - l) / 4)
        panel(t - 0.065, t + 0.065, 0, h, 0.53, 0xefe6d2)
      for (let k = 1; k < levels; k++) {
        const y = (h * k) / levels
        shelf(l, r, y, 0.52, trim)
        panel(l, r, y + 0.83, y + 0.91, 0.55, 0xece4d7)
      }
    } else if (sabana) {
      for (let k = 1; k < levels; k++) shelf(l, r, (h * k) / levels - 0.05, depth + 0.34, 0x894632)
    }
  }
  panel(0, len, h - 0.17, h + 0.04, 0.075, sabana ? 0x625954 : walls)
}

// Barred four-storey walk-ups and the taller slab blocks have different
// rhythms even where the source inventory only records an apartment use.
function walkUpFace(solid, at, panel, len, h, levels, style, compound, street) {
  if (style.estate) return estateFace(solid, at, panel, len, h, levels, style, street)
  const brick = compound === 'rio' || style.brick
  const slab = compound === 'ventuari' || levels >= 6
  const walls = brick ? 0xad6e51 : slab ? 0xe0dac6 : style.paint
  if (len < 2.35) {
    panel(0, len, 0, h, 0, walls)
    return
  }
  const count = Math.max(1, Math.round(len / (slab ? 4.8 : 3.8)))
  const width = len / count
  const main = len >= 11
  const cream = 0xe9e1d1
  const stripe = compound === 'ventuari' ? 0xbf846e : slab ? 0xb8bca8 : 0xd5c4a7
  cladding(solid, at, 0, len, 0, h, 0, walls, brick ? 13 : 9, len / 3, levels)
  if (!main) {
    cladding(solid, at, len * 0.4, len * 0.6, 0, h, 0.024, cream, 16, 1, levels)
    return
  }
  const floor = h / levels
  const core = Math.floor(count / 2)
  for (let j = 0; j < count; j++) {
    const l = j * width,
      r = l + width
    if (j === core) {
      cladding(solid, at, l, r, 0, h, 0.09, slab ? stripe : cream, 16, 1, levels)
      if (street) {
        const mid = (l + r) / 2,
          cap = Math.min(2.44, floor * 0.85)
        cladding(solid, at, mid - 1, mid + 1, 0, cap, 0.14, 0x354743, 3, 2)
        panel(l, r, cap, cap + 0.2, 0.83, cream)
        solid.quad(at(l, cap), at(r, cap), at(r, cap, 0.83), at(l, cap, 0.83), 0x9b9283)
      }
    } else {
      const band = slab ? stripe : walls
      cladding(
        solid,
        at,
        l + 0.13,
        r - 0.13,
        0,
        h,
        0.038,
        band,
        slab ? 14 : brick ? 2 : 16,
        slab ? 2 : 1,
        levels,
        (j * 7) % 57
      )
      if (street && j % 2 === 0) {
        panel(l, l + 0.18, 0, h, 0.18, cream)
        for (let k = 1; k < levels; k++) {
          const y = k * floor
          panel(l, r, y - 0.1, y + 0.15, 0.46, cream)
          solid.quad(at(l, y), at(r, y), at(r, y, 0.46), at(l, y, 0.46), 0x8a8070)
          if (!slab) panel(l, r, y + 0.67, y + 0.76, 0.46, 0x363d3a)
        }
      }
    }
  }
  panel(0, len, h - 0.28, h + 0.09, 0.145, cream)
}

// The two street wings at Neverí and Suata meet at a glazed, framed
// corner. Keep the service side quieter and retain the existing roof.
function suataFront(surfaces, at, panel, side, len, h, i, street) {
  const { solid, signs } = surfaces
  const corner = i === 5 || i === 0
  const office = i === 5 || i === 2
  const cap = office ? h + 2.05 : h
  const cream = 0xd8dbd6,
    coal = 0x34444c
  const panes = Math.ceil(len / 1.52)
  cladding(solid, at, 0, len, 0, cap, 0, corner ? 0x508592 : 0x3e6370, 3, panes, office ? 3 : 2)
  panel(0, len, 0, 0.41, 0.045, coal)
  panel(0, len, cap - 1.36, cap, 0.12, office ? 0x8a9091 : cream)
  if (!office) {
    for (let j = 0; j < len - 1; j += 6.55) {
      panel(j, Math.min(len, j + 3.27), cap - 1.36, cap - 0.68, 0.15, coal)
      panel(j + 1, Math.min(len, j + 5.25), cap - 0.67, cap, 0.15, 0x7a858e)
    }
  }
  const strip = (a, b, y, d, tint) => solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), tint)
  if (office) {
    panel(0, len, h - 0.04, cap, -3.2, coal)
    for (const t of [0, len])
      solid.quad(
        at(t, h - 0.04, 0.35),
        at(t, h - 0.04, -3.2),
        at(t, cap, -3.2),
        at(t, cap, 0.35),
        0x777f85
      )
    strip(0, len, cap, -3.2, 0xa2a4a2)
    strip(0, len, cap, 0.39, 0x969b9d)
  }
  if (!street) return
  for (let x = 0; x < len - 0.1; x += len / panes) panel(x, x + 0.074, 0, cap - 1.36, 0.093, 0xb2c6c7)
  panel(0, len, 3.45, 3.61, 0.22, coal)
  strip(0, len, 3.61, 0.27, 0x858988)
  if (office) {
    for (const x of [0, len - 1.06]) panel(x, x + 1.06, 0, cap, 0.39, 0x8c9091)
    panel(0, len, cap - 1.36, cap, 0.39, 0x969b9d)
    strip(0, len, cap - 1.36, 0.39, coal)
  }
  if (i !== 0) return
  const id = retailByBlock.get(city.blocks[24472])?.[0]
  const mid = len * 0.47
  strip(0, len, 0.047, 2.56, 0xc8bba6)
  for (const [u, v] of [
    [0, mid - 4.1],
    [mid + 4.1, len],
  ]) {
    panel(u, v, 0, 0.22, 2.23, 0x777872)
    panel(u, v, 1, 1.075, 2.23, coal)
    for (let t = u; t < v; t += 0.38) panel(t, t + 0.048, 0.22, 1.04, 2.23, coal)
  }
  for (const t of [5.36, 14.6, len - 9]) {
    const [x, , z] = at(t, 0, 1.77)
    weedClump(surfaces.leaves, x, z, 0.96, 1.4)
    if (surfaces.leaves) plant(surfaces.leaves, x, z, 5.5 + 0.57 * cos(t), true, t)
  }
  if (id !== undefined) {
    const a = mid - 3.25 * side,
      b = mid + 3.25 * side
    signFace(signs, id, at(a, 4.1, 0.26), at(b, 4.1, 0.26), at(b, 5.45, 0.26), at(a, 5.45, 0.26))
  }
  strip(mid - 4, mid + 4, 3.26, 1.5, coal)
  panel(mid - 4, mid + 4, 3.25, 3.49, 1.5, coal)
  for (const a of [mid - 3.8, mid + 3.8]) panel(a, a + 0.13, 0, 3.3, 1.38, coal)
}

// Brick gatehouse and separate sliding rails on the Paseo Caroní approach.
function samanesEntry({ solid, signs, leaves }, at, panel, side, len, sign) {
  const buff = 0xeee2ce,
    brick = 0xa35942
  const a = 0.24,
    b = 4.61,
    d = 4.19
  const lintel = (x1, x2, y, r, col) =>
    solid.quad(at(x1, y), at(x2, y), at(x2, y, r), at(x1, y, r), col)
  lintel(0, len, 0.064, d + 2.1, 0x938578)
  cladding(solid, at, a, b, 0, 2.81, d, brick, 13, 1.5)
  for (const x of [a, b]) {
    solid.quad(at(x, 0), at(x, 0, d), at(x, 2.8, d), at(x, 2.8), 0x8a513f)
    panel(x - 0.1, x + 0.1, 0, 2.84, d + 0.05, buff)
  }
  lintel(0, b + 0.43, 2.93, d + 0.33, buff)
  panel(0, b + 0.43, 2.74, 2.94, d + 0.33, buff)
  const l = (a + b) / 2 - 1.71 * side,
    r = (a + b) / 2 + 1.71 * side
  if (sign != null)
    signFace(
      signs,
      sign,
      at(l, 1.07, d + 0.1),
      at(r, 1.07, d + 0.1),
      at(r, 2.43, d + 0.1),
      at(l, 2.43, d + 0.1)
    )
  panel(b, len, 0.15, 0.39, d, buff)
  panel(b, len, 2.06, 2.16, d, buff)
  for (let x = b; x < len; x += 0.19) panel(x, x + 0.043, 0.39, 2.06, d, buff)
  for (const t of [a + 0.6, a + 1.61, a + 2.7, a + 3.65]) {
    const [x, , z] = at(t, 0.1, d + 0.59)
    weedClump(leaves, x, z, 1.04, 1.08)
  }
}

// Brick row homes in Campo B have a projecting concrete frame, an
// asymmetric pair of lights and a recessed terrace above the carport.
function campoTerrace(solid, at, panel, len, base, h, style, street) {
  const frame = 0xc2bfbc,
    count = Math.max(1, Math.round(len / 6.7))
  const width = len / count
  cladding(solid, at, 0, len, base, h, 0, style.paint, style.brick ? 13 : 9, len / 3)
  for (let j = 0; j < count; j++) {
    const a = j * width + 0.32,
      b = (j + 1) * width - 0.32
    const x = a + (b - a) * 0.51
    const d = street ? 0.58 : 0.08
    cladding(solid, at, a + 0.35, x - 0.19, base + (h - base) * 0.61, h - 0.53, 0.046, 0x345365, 3, 2)
    cladding(solid, at, x, b - 0.36, base + 0.52, h - 0.41, 0.046, 0x315365, 3, 2, 1, j * 2)
    panel(a, b, base, base + 0.28, d, frame)
    panel(a, b, h - 0.35, h, d, frame)
    panel(b - 0.29, b, base, h, d, frame)
    if (!street) continue
    for (const y of [base, h - 0.35, h])
      solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), y === h ? frame : 0x89837c)
    for (const t of [b - 0.29, b])
      solid.quad(at(t, base), at(t, base, d), at(t, h, d), at(t, h), 0xa9a4a0)
    for (const y of [0.54, 0.72, 0.88]) panel(x, b - 0.28, base + y, base + y + 0.053, 0.18, frame)
    panel(a, b, h + 0.67, h + 0.72, d, frame)
    for (let i = 0; i <= 4; i++) {
      const t = a + ((b - a) * i) / 4
      panel(t - 0.024, t + 0.024, h, h + 0.68, d, frame)
    }
  }
}

// Calle Montevideo, Campo B. Two mapped frontages, with opposite
// each other near Avenida Estados Unidos.
const montevideoHomes = new Map([
  [city.blocks[26694], 1],
  [city.blocks[29583], 2],
])
function montevideoFront(solid, at, panel, len, h, street) {
  const units = len > 30 ? 3 : 1,
    w = len / units,
    cream = 0xfff1d9,
    iron = 0x26252b
  for (let i = 0; i < units; i++) {
    const l = i * w,
      r = l + w,
      m = l + w * 0.57
    panel(l, r, 0, h, 0, cream)
    cladding(solid, at, l, m, 0, h, 0.15, len > 21 ? 0xb96647 : 0xc5876a, 13, 2, 2)
    cladding(solid, at, m, r, h - 0.59, h, 0.15, 0xa9593a, 13, 2)
    panel(l, r, h - 0.16, h + 0.08, 0.21, cream)
    panel(l + 0.86, m - 0.8, 3.24, h - 1, 0.17, cream)
    for (const [a, b] of [
      [l + 1.42, m - 1.38],
      [m + 0.16, r - 0.32],
    ]) {
      panel(a, b, 3.63, h - 1.32, 0.23, 0x233849)
      if (street) {
        for (let x = a; x < b; x += 0.22) panel(x, x + 0.03, 3.63, h - 1.32, 0.25, iron)
        for (let y = 3.68; y < h - 1.34; y += 0.24) panel(a, b, y, y + 0.025, 0.26, iron)
      }
    }
    panel(m + 0.23, m + 1.61, 0, 2.52, 0.2, iron)
    panel(m + 0.33, m + 1.51, 0, 2.43, 0.22, cream)
    panel(m + 1.73, r - 0.1, 0, 2.55, 0.19, 0x46342a)
    const canopy = (a, b, y, d) => {
      solid.quad(at(a, y, 0.24), at(b, y, 0.24), at(b, y - 0.35, d), at(a, y - 0.35, d), 0x9e4930)
      panel(a, b, y - 0.48, y - 0.35, d, 0x713724)
      if (street)
        for (let x = a; x < b - 0.06; x += 0.19)
          solid.quad(
            at(x, y + 0.03, 0.24),
            at(x + 0.055, y + 0.03, 0.24),
            at(x + 0.055, y - 0.32, d),
            at(x, y - 0.32, d),
            0xcd764b
          )
    }
    canopy(m, r, h - 0.46, 1)
    canopy(m - 1.1, r, 3.09, 3.8)
    if (!street) continue
    // Paving spans the setback, ending just before the curb.
    const end = len > 21 ? 13 : 12.7
    for (const [a, b] of [
      [l + 0.32, l + 1.36],
      [m + 0.36, r - 0.1],
    ]) {
      for (let z = 0.1; z < end; z += 1.24) {
        const back = Math.min(z + 1.22, end)
        solid.quad(
          at(a, 0.038, z),
          at(b, 0.038, z),
          at(b, 0.038, back),
          at(a, 0.038, back),
          z < 4 ? 0x9d9486 : 0xd6cbb8
        )
      }
    }
    // Deep white piers, dark iron gates and a brick garden wall.
    const pier = (x, width, y, col) => {
      panel(x, x + width, 0, y, 4, col)
      for (const u of [x, x + width])
        solid.quad(at(u, 0, 3.65), at(u, 0, 4), at(u, y, 4), at(u, y, 3.65), col)
      panel(x - 0.04, x + width + 0.04, y, y + 0.13, 4.03, cream)
    }
    pier(l, 0.26, 2.75, cream)
    pier(m + 0.12, 0.3, 2.75, cream)
    if (i === units - 1) pier(r - 0.29, 0.29, 2.75, cream)
    for (let x = l + 0.3; x < r; x += 0.17) panel(x, x + 0.034, 0.05, 2.47, 3.88, iron)
    for (const y of [0.12, 0.37, 2.23, 2.45]) panel(l, r, y, y + 0.055, 3.9, iron)
    pier(l + 1.4, 2.04, 2.52, 0xb76d4d)
    panel(l + 1.58, l + 3.25, 0.83, 2.16, 4.02, cream)
    for (let j = 0; j < 7; j++) {
      const x = m - 0.45 + j * 0.13
      panel(x, x + 0.15, 0, 0.53 + Math.sin(j * 0.57) * 0.46, 3.92, j % 2 ? 0x467233 : 0x71933e)
    }
  }
}
