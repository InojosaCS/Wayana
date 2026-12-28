// Local references and coverage are in docs/residential-facades.md. These
// are house types, not surveys of individual owners' front doors.
// Approximate bay width, maximum vehicle opening, trim, and wall paints.
const residentialTypes = {
  rubiera: [9, 3.4, 0x245cab, 0xf2f5f0, 0xecf0eb, 0xe0e6e9],
  arboleda: [8, 3.6, 0x719eb2, 0xe4dfd6, 0xe3e4e0, 0xdedbd0],
  mangos: [14, 4.6, 0xab6244, 0xf4e2c4, 0xd6be9c, 0xe8d6be],
  olivos: [13, 5.45, 0x928472, 0xf4f2e3, 0xd6d5cc, 0xf3e6d4],
  antillana: [14, 5.4, 0x888681, 0xf6f2e8, 0xdad1c4, 0xe0dfdb],
  alianza: [11, 4.9, 0xbda485, 0xe7debb, 0xb4ae94, 0xf2e8ce],
  granada: [12, 4.7, 0x857a71, 0xf3deb0, 0xf4eacb, 0xe5d3be],
  jardines: [12, 4.6, 0xefece0, 0xf3ede3, 0xf2efea, 0xe2dac7],
  africana: [15, 5.6, 0xede7d7, 0xf7f3e9, 0xebe9dc, 0xd8ceb9],
  brasil: [10, 4.1, 0xf3f2e9, 0xdddcd8, 0xeee2d0, 0xf2eeea],
  terrazas: [10, 4.3, 0xa46447, 0xf2e1d9, 0xf0cec3, 0xffedd6],
  guamo: [8.5, 3.6, 0xa78e70, 0xefd699, 0xd5c6b1, 0xb2cac7],
  unare: [8, 3.4, 0x798780, 0xe4d8bd, 0xb9cc94, 0xbeced4],
  castillito: [8.5, 3.5, 0x93775b, 0xdec285, 0xf0deb2, 0xe89c77],
  ferrominera: [13, 5.3, 0x8d5941, 0xe6dcc0, 0xefd7b5, 0xd6dccb],
  patio: [10, 4.2, 0x557f91, 0xb5d9d7, 0xe1d5aa, 0xe6c097],
  caroni: [9.5, 4.1, 0x76746c, 0xeee6d2, 0xe8c999, 0xd4d5ca],
}
// Check the named compounds before using the nearest district label.
// Short rings in the same local coordinates as the rest of the city.
const housingParcels = [
  // 157001257 Urbanización Doña Lamia II
  ['mangos', [1225, 660, 1282, 698, 1414, 526, 1370, 497, 1289, 600, 1248, 642, 1225, 660]],
  // 157001262 Urbanización Doña Lamia I
  [
    'mangos',
    [1173, 697, 1259, 731, 1191, 853, 1078, 792, 1104, 745, 1117, 732, 1135, 719, 1173, 697],
  ],
  // 881470187 Complejo Residencial de Los Mangos
  [
    'mangos',
    [
      1225, 410, 1300, 438, 1323, 449, 1346, 468, 1363, 481, 1411, 517, 1472, 429, 1526, 354, 1480,
      314, 1453, 301, 1436, 297, 1402, 297, 1376, 302, 1313, 315, 1287, 328, 1272, 339, 1254, 354,
      1236, 378, 1225, 410,
    ],
  ],
  // 881621362 Urbanización La Arboleda
  ['arboleda', [2020, 648, 2007, 649, 1999, 656, 1953, 725, 2174, 884, 2232, 797, 2020, 648]],
  // 887012801 Townhouses de Los Olivos
  [
    'olivos',
    [
      1895, 852, 1939, 831, 1936, 819, 1938, 785, 1939, 730, 1916, 724, 1881, 714, 1797, 689, 1773,
      686, 1743, 686, 1704, 687, 1666, 691, 1605, 697, 1565, 703, 1566, 718, 1566, 749, 1628, 749,
      1713, 750, 1755, 749, 1794, 757, 1824, 769, 1850, 787, 1869, 808, 1895, 852,
    ],
  ],
  // 888639333 Conjunto Antillana Hills
  [
    'antillana',
    [
      417, -830, 428, -819, 438, -796, 403, -783, 426, -724, 509, -753, 545, -791, 552, -810, 537,
      -824, 531, -818, 464, -879, 417, -830,
    ],
  ],
  // 893352322 Conjunto La Abadía
  ['granada', [63, -2565, 82, -2490, 157, -2454, 136, -2568, 63, -2565]],
  // 896528670 Conjunto La Rubiera I
  [
    'rubiera',
    [-1620, 2662, -1599, 2718, -1579, 2777, -1531, 2765, -1549, 2706, -1574, 2645, -1620, 2662],
  ],
  // 896528672 Conjunto La Rubiera II
  [
    'rubiera',
    [-1627, 2739, -1608, 2732, -1599, 2718, -1579, 2777, -1755, 2830, -1770, 2781, -1627, 2739],
  ],
  // 896528673 Conjunto La Rubiera III
  ['rubiera', [-1777, 2767, -1780, 2714, -1635, 2672, -1617, 2718, -1621, 2723, -1777, 2767]],
].map(([key, ring]) => ({ key, ring, box: bounds(ring) }))
function residentialType(block, x, z, style) {
  const { place, local } = style
  if (
    style.service ||
    style.saltos ||
    style.colombia ||
    style.terrace ||
    montevideoHomes.has(block) ||
    ['latina', 'country', 'nautica'].includes(local) ||
    ['Chilemex', 'Villa Asia', 'Campo B de Ferrominera'].includes(place)
  )
    return null
  for (const p of housingParcels) if (touches(x, z, p.box) && inside(x, z, p.ring)) return p.key
  if (local === 'granada' || local === 'brasil' || local === 'africana' || local === 'unare')
    return local
  if (local === 'campoA') return 'ferrominera'
  if (local === 'sur') return 'brasil'
  if (local === 'aro' || local === 'negro' || local === 'ventuari' || local === 'curagua')
    return 'jardines'
  if (local === 'caujaro' || local === 'caura') return 'guamo'
  if (/Los Mangos|La Esperancita|Peonías/.test(place)) return 'mangos'
  if (/Los Olivos|La Cornisa|Sector Chile|Sector México/.test(place)) return 'olivos'
  if (/Antillana|Caronoco Bay|Alta Vista/.test(place)) return 'antillana'
  if (/Villa Alianza|Cumbres|Villa Merú/.test(place)) return 'alianza'
  if (/Terrazas|Salto Ángel|Cachamay|Villa Appso|Orinokia Garden/.test(place)) return 'terrazas'
  if (
    /Orinoco|Cerro Rondón|Castillito|Mendoza|Centro|Cívico|Sierra Imataca|Villa Central|Peregrinos/.test(
      place
    )
  )
    return 'castillito'
  if (/Guamo|Caujaro|Islas|Karuay|Aeropuerto|Yuruaní/.test(place)) return 'guamo'
  if (/Toro Muerto|Barrio |Vista al Lago|Mini Fincas|Invasión|Hoyada|Villa Robert/.test(place))
    return 'patio'
  return 'caroni'
}

// Joined and narrow lots occasionally miss the centre-based road match.
// Only add an entrance if there is a clear approach from the wall itself.
function secondaryHouseFront(block, x, z) {
  if (residentialEdge(block, x, z) >= 0) return
  const p = block[2]
  let score = Infinity
  for (let j = 0; j < p.length - 2; j += 2) {
    const dx = p[j + 2] - p[j],
      dz = p[j + 3] - p[j + 1],
      w = hyp(dx, dz)
    if (w < 3.65 || w > 42) continue
    const u = p[j] + dx * 0.5,
      v = p[j + 1] + dz * 0.5
    const r = roadAt(u, v, cell(u, v)[0], 3.4)
    if (r.d > 23 || r.bridge || r.d < r.w * 0.5 + 0.3) continue
    const a = r.x - u,
      b = r.z - v,
      skew = Math.abs(a * dx + b * dz) / (r.d * w),
      rank = r.d + skew * 8 - 0.15 * Math.min(w, 11)
    if (skew > 0.63 || rank >= score || inside(u + (a / r.d) * 0.13, v + (b / r.d) * 0.13, p))
      continue
    if (
      blocked(u + a * 0.18, v + b * 0.18) ||
      blocked(u + a * 0.46, v + b * 0.46) ||
      blocked(u + a * 0.72, v + b * 0.72)
    )
      continue
    score = rank
    residentialEdges.set(block, j / 2)
  }
}

// Read these hints once. Colours, openings and roof materials are the
// same on all devices. Skip small metalwork and garden geometry on slow
// links or older hardware. The page never requests a second asset set.
const economicalHomes = (() => {
  const device = globalThis.navigator
  const connection = device?.connection
  return !!(
    connection?.saveData ||
    /2g$/.test(connection?.effectiveType) ||
    device?.deviceMemory <= 2 ||
    device?.hardwareConcurrency <= 2
  )
})()

function localHouseFront(solid, at, panel, len, h, style, street, ox, oz, leaves) {
  const { profile: k, variant: s, paint, metal, brick, tile, tiled } = style
  const [lot, opening, trim] = residentialTypes[k]
  const n = Math.max(1, Math.round(len / lot)),
    w = len / n
  const upper = h >= 5.4,
    base = upper ? Math.min(3.4, h * 0.5) : h
  const y = Math.min(2.61, base - 0.24)
  const white = 0xf3eee2,
    coal = 0x363c3c
  const urban = k === 'unare' || k === 'castillito' || k === 'guamo'
  const frame = k === 'antillana' || k === 'alianza' || k === 'caroni'
  const iron = k === 'jardines' || k === 'arboleda' || k === 'rubiera' ? white : metal
  const shade = (a, b, lo, hi, d, f, c) =>
    solid.quad(at(a, lo, d), at(b, lo, d), at(b, hi, f), at(a, hi, f), c)
  const jamb = (a, lo, hi, d, c) => {
    solid.quad(at(a, lo), at(a, lo, d), at(a, hi, d), at(a, hi), c)
  }
  cladding(solid, at, 0, len, 0, h, 0, paint, brick ? 13 : 9, len / 3, upper ? 2 : 1)
  for (let j = 0; j < n; j++) {
    const seed = (s + j * 1543) >>> 0,
      start = j * w,
      end = start + w
    const left = (seed & 1) === 1,
      small = w < 5.8
    const gate = Math.min(w * 0.52, opening, w - 1.61)
    const l = left ? start + 0.19 : end - 0.19 - gate,
      r = l + gate
    const a = left ? r + 0.24 : start + 0.17,
      b = left ? end - 0.17 : l - 0.24
    const door = left ? a : b - 0.94,
      u = left ? a + 1.12 : a,
      v = left ? b : b - 1.12
    const glass = v - u > 0.68
    const privateGate = frame || (k === 'olivos' && seed % 3 !== 1) || (urban && seed & 4)
    const open = k === 'rubiera' || k === 'arboleda' || (k === 'africana' && seed % 4 === 0)
    const wall = k === 'mangos' ? 0xac654c : k === 'arboleda' ? trim : paint
    const width = small || !glass ? 1 : Math.max(1, Math.round((v - u) / 2.6))
    const arches = k === 'jardines' || (k === 'olivos' && seed % 3 === 1)
    // A separate small door keeps a legible entrance on narrow veredas.
    cladding(
      solid,
      at,
      l,
      r,
      0.035,
      y - 0.16,
      0.055,
      open ? 0x394444 : iron,
      privateGate ? 18 : open ? 4 : 20,
      small ? 1 : 2
    )
    cladding(solid, at, door, door + 0.94, 0.05, y - 0.24, 0.067, k === 'mangos' ? 0x805644 : iron, 4)
    if (glass) {
      if (k === 'rubiera')
        cladding(solid, at, u, v, 0.54, y - 0.24, 0.052, 0xe1e6de, 19, Math.ceil((v - u) * 2.1), 5)
      else if (privateGate && seed % 3 === 1)
        cladding(solid, at, u, v, 1.53, y - 0.17, 0.047, trim, 19, Math.ceil((v - u) * 3), 3)
      else cladding(solid, at, u, v, 0.85, y - 0.24, 0.047, 0x617276, 15, width)
    }
    if (upper) {
      const balcony = k === 'brasil' || k === 'granada' || (k === 'terrazas' && seed % 2 === 0)
      const top = k === 'arboleda' ? trim : paint
      if (frame || k === 'arboleda') {
        panel(start + 0.07, end - 0.07, base, h, 0.15, top)
        cladding(solid, at, l, r, base + 0.43, h - 0.42, 0.185, 0x304956, 3, 3)
        if (glass) cladding(solid, at, u, v, base + 0.55, h - 0.51, 0.19, coal, 15, width)
      } else
        cladding(
          solid,
          at,
          start + 0.1,
          end - 0.1,
          base,
          h,
          0.025,
          paint,
          arches ? 17 : brick ? 2 : 16,
          Math.max(1, Math.round(w / 4)),
          1,
          seed % 47
        )
      if (street && balcony && !economicalHomes) {
        panel(start, end, base, base + 0.29, 0.82, k === 'granada' ? trim : white)
        shade(start, end, base, base, 0, 0.82, 0x8c7a68)
        panel(start, end, base + 0.98, base + 1.05, 0.82, iron)
        const bars = Math.min(13, Math.ceil(w / 0.67))
        for (let p = 0; p <= bars; p++) {
          const x = start + 0.06 + ((w - 0.12) * p) / bars
          panel(x - 0.032, x + 0.032, base + 0.27, base + 1, 0.82, k === 'brasil' ? white : iron)
        }
      }
    }
    if (!street) continue
    if (economicalHomes) {
      const cap = y + 0.05
      panel(start, end, cap - 0.16, cap, 0.36, tiled ? tile : trim)
      shade(start, end, cap + 0.14, cap, 0, 0.36, tiled ? tile : white)
      panel(l - 0.073, l + 0.073, 0, cap - 0.15, 0.155, trim)
      panel(r - 0.073, r + 0.073, 0, cap - 0.15, 0.155, trim)
      continue
    }
    // The most restrictive curb across the opening bounds the entire apron.
    let pad = 5.65
    for (const t of [start + 0.1, (l + r) / 2, end - 0.1]) {
      const [px, , pz] = at(t, 0),
        road = roadAt(px + ox, pz + oz)
      pad = Math.min(pad, road.d - road.w * 0.5 - 0.34)
    }
    const depth = Math.max(0.17, Math.min(pad - 0.12, urban ? 0.59 : frame ? 0.86 : 1.39))
    const tone = k === 'mangos' || k === 'brasil' || k === 'olivos' ? 0xb57f5e : 0xb9b6a8
    if (pad > 0.38) {
      shade(l - 0.13, r + 0.13, 0.084, 0.073, 0, pad, tone)
      shade(door - 0.1, door + 1.04, 0.084, 0.073, 0, pad, 0xd0ba9f)
      if (pad > 1.35 && !urban)
        for (const t of [l, r - 0.12]) shade(t, t + 0.12, 0.093, 0.085, 0, pad, white)
    }
    if (!small) panel((l + r) / 2 - 0.033, (l + r) / 2 + 0.033, 0, y - 0.16, 0.09, coal)
    if (privateGate) panel(l, r, 0.27, 0.35, 0.104, trim)
    panel(door + 0.73, door + 0.79, 0.9, 1.2, 0.118, 0xc9b48c)
    panel(door - 0.045, door + 0.99, y - 0.24, y - 0.14, 0.175, coal)
    if (glass) {
      cladding(
        solid,
        at,
        u - 0.06,
        v + 0.06,
        0.02,
        0.65,
        0.054,
        k === 'patio' ? trim : wall,
        k === 'mangos' ? 13 : 9,
        (v - u) / 2
      )
      panel(u - 0.055, v + 0.055, 0.75, 0.86, 0.14, white)
      if (urban || k === 'brasil')
        for (const yy of [1.2, 1.8]) panel(u, v, yy, yy + 0.042, 0.106, metal)
      if (arches && v - u > 1.45) {
        const m = (u + v) / 2
        for (const x of [u, v])
          solid.tri(at(x, y - 0.52, 0.11), at(x, y - 0.22, 0.11), at(m, y - 0.22, 0.11), paint)
      }
    }
    // Contrasting base courses and a protected air slot vary across
    // mixed-use streets even where the imported roof colour is identical.
    if (urban && seed % 3 !== 0) {
      panel(start, l - 0.07, 0, 0.56, 0.08, trim)
      panel(r + 0.07, end, 0, 0.56, 0.08, trim)
      panel(door, door + 0.94, 0, 0.56, 0.1, iron)
    }
    if (urban && base > 3.02)
      cladding(
        solid,
        at,
        start + 0.11,
        end - 0.11,
        base - 0.43,
        base - 0.1,
        0.041,
        paint,
        19,
        Math.ceil(w * 3),
        2
      )
    const pillar = frame || k === 'rubiera' || k === 'granada' || k === 'arboleda'
    if (pillar) {
      const span = Math.min(
        0.31 + Math.max(0, v - u) * 0.17,
        k === 'antillana' ? 1.32 : k === 'rubiera' ? 0.85 : 0.66
      )
      const a = left ? end - span : start,
        b = left ? end : start + span
      cladding(solid, at, a, b, 0, h, 0.265, trim, frame || k === 'granada' ? 13 : 9, 1, h / 3)
      jamb(left ? a : b, 0, h, 0.264, 0x887e70)
    }
    // Sloped terracotta or sheet eaves, flat porch slabs and individual posts.
    const cap = y + 0.03,
      edge = frame ? l - 0.17 : start,
      stop = frame ? r + 0.17 : end
    if (tiled)
      uvQuad(
        solid,
        at(edge, cap + 0.3),
        at(stop, cap + 0.3),
        at(stop, cap, depth),
        at(edge, cap, depth),
        tile,
        -1280.01,
        0,
        -(stop - edge) * 4.1,
        3
      )
    else shade(edge, stop, cap + (urban ? 0.17 : 0), cap, 0, depth, urban ? 0x989b93 : white)
    panel(edge, stop, cap - 0.135, cap, depth, tiled ? 0x83553e : trim)
    shade(edge, stop, cap - 0.135, cap - 0.135, 0, depth, 0x908679)
    for (const t of [l, r]) {
      const col = k === 'mangos' ? 0xb87150 : k === 'patio' ? trim : white
      const d = depth > 0.77 && !urban ? depth - 0.038 : 0.146
      panel(t - 0.088, t + 0.088, 0, cap - 0.126, d, col)
      jamb(t === l ? t + 0.088 : t - 0.088, 0, cap - 0.126, d, 0xa9a090)
    }
    if (frame && upper) {
      // Shade and side returns of the cantilevered room.
      panel(start + 0.06, end - 0.06, base - 0.14, base + 0.09, 0.32, white)
      shade(start + 0.06, end - 0.06, base - 0.14, base - 0.14, 0, 0.32, 0x887c71)
      for (const t of [start + 0.07, end - 0.07]) jamb(t, base, h, 0.15, trim)
      panel(start, end, h - 0.12, h + 0.04, 0.22, white)
    }
    if (k === 'rubiera' && glass) {
      panel(u - 0.06, v + 0.06, 0.47, 0.57, 0.19, white)
      panel(u - 0.06, v + 0.06, y - 0.26, y - 0.17, 0.19, white)
    }
    if (k === 'africana' || k === 'mangos' || k === 'jardines' || k === 'granada') {
      // Fascia boards and exposed tail ends below the tiled roof.
      const rafters = Math.min(8, Math.round(w / 1.1))
      for (let t = 0; t < rafters; t++) {
        const x = start + (w * (t + 0.5)) / rafters
        panel(x - 0.046, x + 0.046, cap - 0.2, cap - 0.062, depth + 0.025, 0x624336)
      }
    }
    if (tiled) {
      panel(start, end, h - 0.16, h, 0.22, tile)
      shade(start, end, h, h, 0, 0.22, tile)
    }
    if (k === 'olivos' || k === 'mangos' || k === 'alianza') {
      const x = door + 0.47
      panel(x - 0.109, x + 0.109, y - 0.04, y + 0.23, 0.24, coal)
      panel(x - 0.068, x + 0.068, y + 0.013, y + 0.18, 0.256, 0xffdda1)
    }
    if (glass && pad > 1.6 && v - u > 1.25) {
      const d = Math.min(pad - 0.16, 2.6)
      if (k === 'ferrominera' || k === 'patio' || k === 'jardines' || k === 'rubiera') {
        panel(u, v, 0, 0.53, d, k === 'patio' ? trim : paint)
        shade(u, v, 0.53, 0.53, d - 0.19, d, white)
        panel(u, v, 1.28, 1.34, d, iron)
        const bars = Math.min(9, Math.ceil((v - u) / 0.31))
        for (let m = 0; m <= bars; m++) {
          const t = u + ((v - u) * m) / bars
          panel(t - 0.027, t + 0.027, 0.53, 1.29, d, iron)
        }
      } else if (!urban) panel(u, v, 0.04, 0.3, d, k === 'mangos' ? 0x995740 : white)
      if (leaves) {
        const count = Math.min(4, Math.ceil((v - u) / 1.48))
        for (let m = 0; m < count; m++) {
          const [x, , z] = at(u + ((v - u) * (m + 0.5)) / count, 0, d * 0.74)
          weedClump(leaves, x, z, 0.61 + ((seed + m) % 4) * 0.113, 1.07)
        }
        if (!urban && d > 2 && v - u > 3.3 && seed % 5 === 0) {
          const [x, , z] = at((u + v) * 0.5, 0, d - 0.31)
          plant(leaves, x, z, 4.3 + (seed % 7) * 0.24, true, seed * 0.011)
        }
      }
    }
  }
}
