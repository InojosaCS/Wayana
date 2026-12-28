// Each entry uses a named footprint and one or more specific wall indices.
// Photo angles, neighbouring buildings and estimated dimensions are in docs/north-avenues.md.
const northAvenueModels = new Map([
  [24185, { name: 'Banco Caroní', edge: 1, type: 'bank', colors: ['#29262d', '#f5f4ef'] }],
  [24391, { name: "Residencias King's", edge: 2, type: 'kings' }],
  [24456, { name: 'Acapulco', edge: 1, type: 'piarde', colors: ['#edece1', '#9f4231'] }],
  [24898, { name: 'C.C. Saba', edge: 3, type: 'saba', colors: ['#242122', '#efece4'] }],
  [24203, { name: 'DELSUR', edge: 3, type: 'riviera', height: 31, colors: ['#f0a830', '#402c28'] }],
  [
    24567,
    { name: 'Funeraria La Esperanza', edge: 3, type: 'marfil', colors: ['#2d6458', '#fff3d7'] },
  ],
  [24584, { name: 'Edificio Gaina II', edge: 7, type: 'gaina', height: 12.4 }],
  [24594, { name: 'Edificio Gaina I', edge: 1, type: 'gaina', height: 12.4 }],
])

function northAvenueFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces
  const { type, edge, sign } = model
  const main = i === edge,
    dark = 0x293238,
    cream = 0xefe8d8,
    mid = len / 2
  const band = (b, t, d, c) => panel(0, len, b, t, d, c)
  // Thin returns behind the projecting slab, column or balcony.
  const box = (l, r, b, t, d, c) => {
    panel(l, r, b, t, d, c)
    if (!street) return
    for (const x of [l, r]) solid.quad(at(x, b), at(x, b, d), at(x, t, d), at(x, t), c)
    for (const y of [b, t])
      solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), y === t ? c : shadedRoof(c))
  }
  const label = (w, y, f) => {
    if (!street) return
    const a = mid - (w * side) / 2,
      b = mid + (w * side) / 2,
      k = w * 0.099
    signFace(signs, sign, at(a, y - k, f), at(b, y - k, f), at(b, y + k, f), at(a, y + k, f))
  }
  const grille = (a, b, y, top, f, color, pitch) => {
    if (!street) return
    for (let x = a; x < b - 0.055; x += pitch) panel(x, x + 0.055, y, top, f, color)
  }
  const lobby = (top, frame) => {
    if (!street) return
    for (let j = 0; j < 5; j++) {
      const a = (j * len) / 5,
        b = a + len / 5
      panel(a + 0.12, b - 0.12, 0.15, top, 0.064, j === 2 ? 0x27404a : 0x49616b)
      panel(a, a + 0.13, 0, top, 0.09, frame)
      panel(a + 0.13, b - 0.12, top * 0.71, top * 0.71 + 0.061, 0.092, frame)
      panel((a + b) / 2, (a + b) / 2 + 0.06, 0.14, top, 0.096, frame)
      if (j !== 2) panel(a + 0.12, b - 0.12, 0.12, 0.68, 0.11, frame)
    }
    panel(mid - 0.22, mid - 0.16, 0.85, 1.34, 0.11, cream)
    panel(mid + 0.16, mid + 0.22, 0.85, 1.34, 0.11, cream)
  }
  if (type === 'bank') {
    band(0, h, 0, 0x777674)
    if (!main) {
      if (street) box(mid - 1.1, mid + 1.1, 0, h, 0.23, 0x565352)
      return
    }
    band(0, 4, 0.04, dark)
    lobby(3.65, 0xb0aeae)
    band(3.7, 5.4, 0.08, 0xb8baba)
    band(5.4, h - 1.8, 0.035, 0x7794a5)
    for (let j = 0; j < 5; j++) {
      const x = (j * len) / 5,
        w = len / 5
      panel(x + 0.18, x + w - 0.18, 5.4, h - 1.8, 0.065, [0xa6bac0, 0x8dabad, 0x789ba5][j % 3])
      box(x, x + 0.29, 5.25, h - 1.65, 0.31, 0x44464a)
      grille(x + 1.2, x + w, 5.4, h - 1.8, 0.11, dark, w / 4)
    }
    if (street)
      for (let j = 1; j < 10; j++) {
        const y = 5.4 + ((h - 7.2) * j) / 10
        band(y, y + 0.06, 0.13, 0x51595f)
      }
    box(0, len, h - 1.92, h, 0.4, 0x29262d)
    label(9, h - 0.94, 0.44)
    box(mid - 4, mid + 4, 3.45, 4.84, 0.65, 0x29262d)
    label(6.7, 4.14, 0.7)
    return
  }
  if (type === 'marfil' || type === 'saba') {
    const funeral = type === 'marfil',
      wall = funeral ? 0xc7aa75 : 0xbf674b
    band(0, h, 0, wall)
    if (!main && !(type === 'saba' && i === 4)) return
    const base = h * 0.51
    band(0.1, base, 0.04, funeral ? 0xeff1eb : 0x3a3333)
    band(base + 0.52, h - 0.41, 0.05, dark)
    if (funeral) {
      lobby(base - 0.26, cream)
      grille(0.25, mid - 2, 0.15, base - 0.28, 0.15, 0xdedbd4, 0.25)
      grille(mid + 2, len - 0.2, 0.15, base - 0.28, 0.15, 0xdedbd4, 0.25)
      for (let j = 0; j < 4; j++) panel(1 + (j * len) / 4, 1.38 + (j * len) / 4, base, h, 0.09, wall)
      box(mid - 5, mid + 5, base - 0.25, base + 0.15, 1.24, 0x296859)
      label(8.3, base + 1.1, 0.23)
    } else {
      for (let j = 0; j < 6; j++) panel((j * len) / 6, (j * len) / 6 + 1, base, h, 0.1, wall)
      box(0, len, base - 0.97, base + 0.5, 0.33, 0x211f1d)
      band(h - 0.4, h, 0.12, 0xaaa59b)
      lobby(base - 0.98, 0x524949)
      for (let j = 0; j < 6; j++) {
        const x = (j * len) / 6
        grille(x + 1.06, ((j + 1) * len) / 6 - 0.1, base + 0.52, h - 0.41, 0.11, 0x80716d, 0.38)
      }
      if (main) label(6.75, base - 0.23, 0.37)
    }
    return
  }
  if (type === 'gaina') {
    const ochre = 0xc8a477
    band(0, h, 0, 0x984b40)
    if (len < 9) return
    for (let j = 0; j < 2; j++) {
      const y = h * (0.43 + 0.236 * j)
      band(y, y + 0.136 * h, 0.05, 0x56555a)
      grille(0.12, len, y, y + 0.136 * h, 0.1, 0xc9c3ad, 0.59)
    }
    if (i !== 1 && i !== 7) {
      for (let j = 0; j < 4; j++) panel((j * len) / 4, (j * len) / 4 + 0.89, 3.85, h, 0.14, ochre)
      return
    }
    for (const [a, b] of [
      [0, 0.1],
      [0.22, 0.403],
      [0.46, 0.55],
      [0.69, 0.89],
      [0.95, 1],
    ])
      box(a * len, b * len, h * 0.35, h - 0.2, 0.38, ochre)
    band(1, 3.3, 0.055, dark)
    grille(0.12, len, 1, 3.3, 0.1, 0x514b47, 0.34)
    box(0, len, 3.1, 3.29, 1.12, 0x285340)
    if (main) label(4.8, 3.87, 0.12)
    return
  }
  const kings = type === 'kings',
    piarde = type === 'piarde',
    riviera = type === 'riviera'
  const wall = kings ? 0xede6d6 : piarde ? 0xc5a05d : 0xc0ac8d
  band(0, h, 0, wall)
  if (len < 5) return
  const floors = kings ? 10 : piarde ? 6 : 9,
    b = 3.75,
    dy = (h - b) / floors
  const bays = kings && main ? 6 : Math.max(1, Math.round(len / 5))
  const step = len / bays
  band(0.12, b - 0.55, 0.035, dark)
  box(0, len, b - 0.55, b - 0.26, 0.51, cream)
  lobby(b - 0.59, 0x937f67)
  if (main && !kings) {
    box(mid - 3.67, mid + 3.67, 2.03, 3.56, 0.53, riviera ? 0xc14f3e : cream)
    label(7, 2.78, 0.58)
  }
  for (let j = 0; j < floors; j++) {
    const y = b + j * dy
    if (riviera) band(y, y + 0.115, 0.065, 0xd8c8b2)
    if (kings && !main && len > 8)
      box(mid - step * 0.44, mid + step * 0.44, y, y + 0.14, 0.32, 0x928f7a)
    for (let k = 0; k < bays; k++) {
      const l = step * (k + 0.17),
        r = step * (k + 0.78)
      const vent = piarde && j > 3 && k % 2 === 0
      panel(
        l,
        r,
        y + 0.24 * dy,
        y + 0.76 * dy,
        0.076,
        vent ? 0xc9795a : [0x405158, 0x727575, 0x69635d, 0x4e5b64][(j + 3 * k) % 4]
      )
      if (!street) continue
      panel((l + r) / 2, (l + r) / 2 + 0.07, y + 0.24 * dy, y + 0.76 * dy, 0.11, cream)
      if (vent)
        for (let row = 1; row < 6; row++)
          panel(l, r, y + dy * (0.24 + 0.08 * row), y + dy * (0.24 + 0.08 * row) + 0.07, 0.118, wall)
      if ((k + 3 * j) % 5 === 0) box(r - 0.67, r, y + 0.18 * dy, y + 0.18 * dy + 0.45, 0.32, 0xa6a298)
    }
    if (riviera && (i === 0 || i === 3)) {
      const x = i === 0 ? 0.75 * len : mid
      box(x - 2.06, x + 2.06, y, y + 0.18, 0.83, 0x928779)
      panel(x - 2, x + 2, y + 0.97, y + 1.05, 0.84, dark)
      grille(x - 2, x + 2, y + 0.15, y + 1, 0.83, dark, 0.21)
    }
  }
  if (kings) {
    for (let j = 0; j < bays; j++) box(j * step, j * step + 0.42, b - 0.4, h, 0.21, 0x78836a)
    if (main) box(mid - 4.6, mid + 4.6, b - 0.45, b, 0.95, 0x475547)
  } else if (piarde) {
    box(0, len, h - dy * 1.85, h - dy * 1.85 + 0.49, 0.46, wall)
    if (main) {
      // Distinctive tilted roof dish seen over the Upata corner.
      const dish = (t) => at(mid + 2.15 * Math.cos(t), h + 3.38 + Math.sin(t), -3 + 1.8 * Math.sin(t))
      panel(mid - 0.17, mid + 0.17, h, h + 2.55, -3, 0x54565a)
      for (let j = 0; j < 10; j++)
        solid.tri(
          at(mid, h + 2.5, -3),
          dish((j * Math.PI) / 5),
          dish(((j + 1) * Math.PI) / 5),
          j % 2 ? 0xbebcb7 : 0x949799
        )
    }
  } else if (i === 0 || i === 2) {
    box(mid - 1.59, mid + 1.59, b, h - 0.39, 0.14, 0x675a4d)
    grille(mid - 1.55, mid + 1.55, b, h - 0.39, 0.19, 0xb9a487, 0.23)
    if (street)
      for (let y = b; y < h - 0.5; y += 0.32) panel(mid - 1.55, mid + 1.55, y, y + 0.08, 0.21, wall)
  }
  band(h - 0.23, h, 0.26, kings ? 0x707a66 : wall)
}
