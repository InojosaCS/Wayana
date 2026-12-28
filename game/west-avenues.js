// Street elevations only. The roof, walkable perimeter and signs still use the
// common meshes. The references and mapping checks are in docs/west-avenues.md.
const westAvenueModels = new Map([
  [24472, { name: 'C.C. Suata', edge: 0 }],
  [563, { name: 'C.C. Guayana Mall', edge: 1, colors: ['#ebeee9', '#1b627d'] }],
  [154, { name: 'Da Giovanna', edge: 1, colors: ['#ee8855', '#341c27'] }],
  [400, { name: 'CECIAMB', edge: 0, colors: ['#e5e5df', '#1b2636'] }],
])
function westAvenueFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces
  const front = i === model.edge,
    mid = len / 2
  const cream = 0xe2e1d9,
    steel = 0x505b64
  const label = (x, y, w, d, id = model.sign) => {
    if (!street) return
    const l = x - (side * w) / 2,
      r = x + (side * w) / 2,
      t = w * 0.104
    signFace(signs, id, at(l, y - t, d), at(r, y - t, d), at(r, y + t, d), at(l, y + t, d))
  }
  const box = (l, r, a, b, d, c) => {
    panel(l, r, a, b, d, c)
    for (const x of [l, r]) solid.quad(at(x, a), at(x, b), at(x, b, d), at(x, a, d), shadedRoof(c))
    for (const y of [a, b])
      solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), y === b ? c : shadedRoof(c))
  }
  const occupants = (y, d) => {
    if (!street || !tenants) return
    const bay = len / tenants.length
    tenants.forEach((id, j) => {
      if (id != null && id !== model.sign) label(bay * (j + 0.5), y, Math.min(4.2, bay * 0.72), d, id)
    })
  }
  if (model.name === 'C.C. Suata') {
    suataFront(surfaces, at, panel, side, len, h, i, street)
    // The office screen next to the glazed atrium faces Neverí. On the
    // perpendicular edge the sales photos show a second, angled entry.
    if (i === 5) {
      for (let j = 0; j < 11; j++) {
        const y = 0.34 + j * 0.61
        panel(1.08, 6.6, y, y + 0.59, 0.159, j % 2 ? 0xc5cdd2 : 0x27343d)
        if (j % 2) panel(2 + j * 0.2, 3.4 + j * 0.2, y, y + 0.59, 0.18, 0x74808b)
      }
    }
    if (!front || !street) return
    const apex = at(0, 5.74, 0.04),
      frame = 0xc0d4d0
    // Local axes bisect the two existing walls. One metre across the
    // face is split equally along the wall and its outward normal.
    const corner = (x, y, f = 1.7) => at((x - f) * Math.SQRT1_2, y, (x + f) * Math.SQRT1_2)
    const l = corner(-2.04, 0.06),
      r = corner(2.04, 0.06)
    solid.tri(l, r, apex, 0x467574)
    solid.tri(l, at(0, 0.06, -2.9), apex, 0x396368)
    solid.tri(r, at(2.9, 0.06, 0.04), apex, 0x608483)
    const top = at(-0.054, 5.76, 0.083)
    for (const x of [-2.04, 2.04]) {
      solid.tri(corner(x, 0.06, 1.76), corner(x * 0.948, 0.06, 1.76), top, frame)
    }
    solid.quad(
      corner(-1.18, 0.09, 1.79),
      corner(1.18, 0.09, 1.79),
      corner(1.18, 2.58, 1.01),
      corner(-1.18, 2.58, 1.01),
      0x152c36
    )
    for (const x of [-1, 0, 1]) {
      solid.quad(
        corner(x - 0.03, 0.1, 1.83),
        corner(x + 0.03, 0.1, 1.83),
        corner(x + 0.03, 2.45, 1.07),
        corner(x - 0.03, 2.45, 1.07),
        frame
      )
    }
    solid.quad(
      corner(-1.19, 2.42, 1.12),
      corner(1.19, 2.42, 1.12),
      corner(1.19, 2.61, 1.07),
      corner(-1.19, 2.61, 1.07),
      steel
    )
    return
  }
  if (model.name === 'C.C. Guayana Mall') {
    // Grey metal cassettes over two continuous shop windows. The entrance
    // projects between green corner posts on the Norte-Sur parking court.
    const silver = 0xadb2b5,
      emerald = 0x23955a,
      lemon = 0xf6c740
    cladding(solid, at, 0, len, 0, h, 0, 0x56717d, 3, Math.ceil(len / 1.9), 2)
    for (const [lo, hi] of [
      [0, 0.37],
      [h * 0.38, h * 0.49],
      [h * 0.76, h],
    ]) {
      panel(0, len, lo, hi, 0.19, silver)
      panel(0, len, lo, lo + 0.095, 0.2, steel)
      if (street)
        for (let j = 1.65; j < len - 0.04; j += 1.65) panel(j, j + 0.027, lo, hi, 0.21, steel)
    }
    panel(0, len, h - 0.62, h - 0.42, 0.23, steel)
    for (const x of [0, len - 1.35]) box(x, x + 1.35, 0, h + 0.12, 0.48, emerald)
    if (front) {
      for (const x of [mid - 6, mid + 4.8]) box(x, x + 1.2, 0, h + 1, 1.95, lemon)
      box(mid - 4.85, mid + 4.85, h * 0.52, h + 0.93, 1.86, cream)
      box(mid - 4.85, mid + 4.85, 2.95, 3.24, 2.4, silver)
      label(mid, h * 0.82, 9.1, 1.9)
      for (const x of [mid - 2.8, mid, mid + 2.8]) panel(x - 0.06, x + 0.06, 0, 3, 0.32, cream)
    }
    occupants(h * 0.44, 0.25)
    return
  }
  if (model.name === 'CECIAMB') {
    // Mixed widths of punched windows. Keep the two upper rows within
    // the existing hospital envelope in both camera modes.
    panel(0, len, 0, h, 0, cream)
    const n = Math.round(len / 5.6),
      w = len / n
    for (let j = 0; j < n; j++) {
      for (let row = 0; row < 2; row++) {
        const x = (j + 0.5) * w,
          hw = w * ((j + row * 2) % 4 === 0 ? 0.098 : 0.34)
        const y = h * (0.415 + row * 0.29)
        cladding(solid, at, x - hw, x + hw, y, y + h * 0.17, 0.045, 0x344057, 3, hw > 1 ? 2 : 1)
        panel(x - hw - 0.09, x + hw + 0.09, y - 0.08, y, 0.11, 0xb3b5b4)
      }
    }
    box(0, len, 2.57, 3.13, 0.8, 0xd0d1cb)
    if (!front) return
    for (let y = 2.62; y < 3.13; y += 0.115) panel(0, len, y, y + 0.03, 0.84, steel)
    cladding(solid, at, mid - 4, mid + 4, 0.06, 2.6, 0.11, 0x163448, 3, 5)
    for (const x of [mid - 4.3, mid + 3.96]) box(x, x + 0.34, 0, 2.66, 0.78, cream)
    box(mid - 4.6, mid + 4.6, 3.12, 3.32, 3.05, steel)
    for (const x of [mid - 4.6, mid + 4.6])
      solid.tri(at(x, 3.32, 3.05), at(x, 3.32), at(x, 4.14), 0xa3a09a)
    solid.quad(
      at(mid - 4.6, 3.32, 3.05),
      at(mid + 4.6, 3.32, 3.05),
      at(mid + 4.6, 4.14),
      at(mid - 4.6, 4.14),
      0xb5b1a7
    )
    label(mid - side * 8, h - 0.68, 5.95, 0.09)
    if (street && tenants) {
      // Office signs belong on the solid side wings outside the drop-off.
      tenants.forEach((id, j) => {
        if (id != null) label(mid + (j < tenants.length / 2 ? -12 : 12), 1.96, 4, 0.12, id)
      })
    }
    return
  }
  // The pizzeria occupies the inside elbow, with the display and counter
  // visible from the courtyard. Keep each of the other tenants in its bay.
  panel(0, len, 0, h, 0, cream)
  cladding(solid, at, 0, len, h * 0.53, h * 0.83, 0.035, 0x345168, 3, Math.ceil(len / 2.4))
  if (i !== 0 && !front && !tenants?.some((id) => id != null && id !== model.sign)) return
  // Nearest-wall assignment puts Da Giovanna on the back wall. The sales
  // photograph shows the covered corner beside Cibus on the inside arcade.
  const width = Math.min(10.4, len * 0.29)
  if (street && tenants) {
    const bays = tenants.slice()
    const shift = front ? width : 0
    if (front) {
      bays.splice(1, 1)
    }
    arcadeFront({
      surfaces,
      at: (x, y, d) => at(x + shift, y, d),
      panel: (l, r, ...rest) => panel(l + shift, r + shift, ...rest),
      side,
      len: len - shift,
      bays,
      base: 3.32,
      seed: i,
    })
  }
  if (!front) return
  box(0, width, 0, h - 0.25, 0.25, 0x184389)
  box(0, width, h - 0.48, h - 0.18, 3.65, cream)
  box(0, 0.52, 0, h - 0.46, 3.52, cream)
  cladding(solid, at, 0.56, width - 0.32, 0.18, 3.06, 0.34, 0x1d4451, 3, 5)
  panel(0.56, width - 0.32, 0.21, 0.78, 0.39, 0x1a9346)
  panel(0.56, width - 0.32, 2.76, 3.06, 0.39, 0x1a9346)
  for (let y = 0.94; y < 2.8; y += 0.22) panel(0.56, width - 0.32, y, y + 0.036, 0.43, 0x9babad)
  const x = width * 0.5
  panel(x - 0.77, x + 0.77, 0.12, 3.08, 0.46, cream)
  panel(x - 0.65, x + 0.65, 0.15, 2.8, 0.48, 0x182932)
  for (const q of [width * 0.265, width * 0.75]) label(q, 1.72, 2.5, 0.51)
  panel(0.56, width - 0.32, 3.58, 5.63, 0.39, 0x3e9449)
  label(x, 4.6, width * 0.74, 0.44)
  box(0.56, width - 0.32, 5.77, 7.26, 3.42, 0xe6bb45)
  panel(0.56, width - 0.32, 6.98, 7.25, 3.46, 0x388644)
  label(x, 6.41, 5.4, 3.51)
}
