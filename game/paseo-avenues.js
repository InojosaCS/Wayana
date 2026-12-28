// The IDs stay tied to their own building even when two businesses share a name.
// See docs/avenidas.md for street frames, view directions and estimated dimensions.
const paseoAvenueModels = new Map([
  [567, { name: 'Delsur', type: 'bank', edge: 5, colors: ['#b6212c', '#fff8df'], height: 16.4 }],
  [
    24772,
    {
      name: 'Panadería Suprema',
      type: 'bread',
      edge: 2,
      colors: ['#055a99', '#fffdf0'],
      height: 7.4,
    },
  ],
  [
    24228,
    { name: 'Río Plaza', type: 'court', edge: 3, colors: ['#fdf8ee', '#336331'], height: 8.15 },
  ],
  [24771, { name: 'TV Zamora', type: 'studio', edge: 2, height: 9.8 }],
  [25606, { name: 'Biblos Center', type: 'depot', edge: 0, colors: ['#e8e0cf', '#a13934'] }],
  [25543, { name: 'Bloque 33', type: 'tower', edge: 0, colour: 0xe3b47a, height: 29.5 }],
  [25545, { name: 'Bloque 34', type: 'tower', edge: 0, colour: 0xcf7350, height: 29.5 }],
  [25549, { name: 'Bloque 24 · Unare', type: 'tower', edge: 0, colour: 0x639992, height: 29.5 }],
  [25571, { name: 'Bloque 19 · Unare', type: 'tower', edge: 0, colour: 0xbf635c, height: 29.5 }],
])
function paseoAvenueFace(model, { solid, signs }, at, panel, side, len, h, i, street) {
  const { type, edge, sign } = model
  const main = i === edge
  const dark = 0x253140,
    shadow = 0x475468,
    milk = 0xf5edd4
  const slab = (a, b, y, t, f, c) => {
    for (const g of [y, y + t])
      solid.quad(at(a, g), at(b, g), at(b, g, f), at(a, g, f), g === y ? shadedRoof(c) : c)
    for (const x of [a, b]) solid.quad(at(x, y), at(x, y, f), at(x, y + t, f), at(x, y + t), c)
    panel(a, b, y, y + t, f, c)
  }
  const lettering = (x, y, w, t, f) => {
    if (!street) return
    const l = x - (w * side) / 2,
      r = x + (w * side) / 2
    signFace(signs, sign, at(l, y, f), at(r, y, f), at(r, y + t, f), at(l, y + t, f))
  }
  const panes = (a, b, y, t, n, colour, f) => {
    panel(a, b, y, t, f, colour)
    if (!street) return
    for (let j = 0; j < n; j++) {
      const x = a + ((b - a) * j) / n
      panel(x, x + 0.055, y, t, f + 0.025, 0x9dadaf)
      panel(x + 0.06, x + (b - a) / n - 0.02, t - 0.25, t - 0.12, f + 0.018, 0x628395)
    }
  }
  if (type === 'tower') {
    // Keep the mapped staircase returns and emphasize the painted end walls.
    const core = len < 2.6,
      end = len >= 8 && len < 14
    panel(0, len, 0, h, 0, core || end ? model.colour : 0xf1e4c7)
    if (core) return
    if (end) panel(0, 0.49, 0, h, 0.05, milk)
    if (len > 20) for (let x = 0; x < len - 2; x += 8) panel(x, x + 1.9, 0, h, 0.024, model.colour)
    const n = end ? 1 : Math.max(1, Math.floor(len / 2.9))
    for (let k = 0; k < 10; k++) {
      const y = (k * h) / 10 + 0.79
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) * len) / n,
          w = end ? 0.48 : Math.min((len / n) * 0.34, 1.11)
        panel(x - w, x + w, y, y + 1.22, 0.047, (j + k + i) % 4 ? shadow : 0x6c888b)
        if (!street) continue
        panel(x - 0.035, x + 0.035, y, y + 1.22, 0.067, milk)
        panel(x - w, x + w, y + 0.79, y + 0.85, 0.067, milk)
        if (!end && (j + k * 3 + i) % 4 === 0)
          slab(x - w, x - w + 0.71, y - 0.38, 0.39, 0.41, 0xd7d7ce)
      }
    }
    return
  }
  if (type === 'bank') {
    // Four rows of recessed ribbon windows divided by plain concrete spines.
    panel(0, len, 0, h, 0, 0xd5c5a7)
    if (len < 6) return
    const n = main ? 4 : len > 20 ? 3 : 2
    for (let j = 0; j < n; j++) {
      const w = len / n,
        x = w * j
      const rise = main && (j === 1 || j === 2) ? 1.38 : 0
      slab(x + 0.03, x + w - 0.03, 0, h + rise, main ? 0.34 : 0.13, j % 2 ? 0xd4c6ac : 0xe3d7ba)
      for (let k = 0; k < 4; k++) {
        const y = 4.46 + k * 2.91
        const a = x + w * 0.09,
          b = x + w * 0.91
        // Clipped corners follow the photograph instead of a generic curtain wall.
        panel(a, b, y + 0.1, y + 1.32, 0.377, dark)
        panel(a + 0.12, b - 0.12, y, y + 1.43, 0.377, dark)
        if (street)
          for (let m = 1; m <= 3; m++)
            panel(a + ((b - a) * m) / 4, a + ((b - a) * m) / 4 + 0.04, y, y + 1.41, 0.39, shadow)
      }
    }
    if (!main) return
    slab(0, len, 3.04, 1.32, 1.27, 0xa79b81)
    panes(len * 0.16, len * 0.65, 0.09, 2.99, 6, 0x21353b, 0.38)
    panel(len * 0.68, len - 0.6, 3.16, 4.23, 1.31, 0x288151)
    panel(len * 0.12, len * 0.6, 3.1, 4.29, 1.31, 0xac3232)
    lettering(len * 0.36, 3.12, len * 0.31, 1.12, 1.35)
    return
  }
  if (type === 'bread') {
    const beige = 0xe4d3ac,
      toast = 0xb88b62
    panel(0, len, 0, h, 0, beige)
    for (const y of [0, 3, 5.99, 7.18]) panel(0, len, y, y + (y === 0 ? 0.68 : 0.22), 0.05, toast)
    if (i !== 1 && !main) return
    // Two sides meet at the bakery's corner door on Guarapiche and Paragua.
    const east = i === 1
    const a = east ? 0.5 : 2.04,
      b = east ? len - 2.04 : len - 0.5
    panel(a, b, 0.76, 2.86, 0.067, 0xc2c5a3)
    if (street) {
      for (let x = a; x < b - 0.02; x += 0.28) panel(x, x + 0.017, 0.77, 2.86, 0.087, milk)
      for (let y = 0.78; y < 2.86; y += 0.26) panel(a, b, y, y + 0.021, 0.088, milk)
    }
    const door = east ? len - 1.96 : 0.11
    panes(door, door + 1.85, 0.08, 2.93, 2, dark, 0.095)
    const count = east ? 3 : 7
    for (let j = 0; j < count; j++) {
      const x = (j * len) / count,
        w = len / count
      panel(x + 0.17, x + w - 0.22, 4.32, 5.84, 0.06, 0x635847)
      if (street)
        for (let u = x + 0.26; u < x + w - 0.22; u += 0.135)
          panel(u, u + 0.03, 4.32, 5.84, 0.1, 0xcfc0a2)
    }
    slab(0, len, 2.99, 0.25, 0.72, toast)
    const l = east ? len - 8.9 : 0,
      r = east ? len : 10.5
    slab(l, r, 3.23, 1.01, 0.69, 0x075797)
    lettering((l + r) / 2, 3.24, r - l - 0.27, 0.97, 0.72)
    return
  }
  if (type === 'court') {
    panel(0, len, 0, h, 0, 0xaf583e)
    if (i > 3) return
    const l = i === 3 ? 1.4 : 0.1,
      r = len - (i === 2 ? 3 : 0.1)
    for (const y of [0.13, 4.14]) panes(l, r, y, y + 3.58, Math.ceil((r - l) / 2.82), 0x527484, 0.12)
    slab(0, len, 3.79, 0.32, 0.97, 0xf8f0dc)
    slab(0, len, h - 0.3, 0.35, 1.12, 0xe5e1d7)
    panel(0, len, 5.04, 5.13, 0.97, milk)
    for (let x = 0.13; x < len; x += 1.61) panel(x, x + 0.062, 4.08, 5.1, 0.97, milk)
    if (main) lettering(len / 2, 5.95, 6.13, 1.24, 0.21)
    // Exterior stair climbing to the balcony in the inside corner of the L.
    if (i === 2 && street)
      for (let k = 0; k < 18; k++)
        slab(len - 9 + k * 0.32, len - 8.66 + k * 0.32, k * 0.218, 0.23, 1.44, 0xd6d5cd)
    return
  }
  if (type === 'studio') {
    panel(0, len, 0, h, 0, 0x475f64)
    panel(0, len, 0, 1.13, 0.09, 0xb67444)
    for (let k = 0; k < 3; k++)
      panes(
        0,
        len,
        1.18 + 2.58 * k,
        3.71 + 2.58 * k,
        Math.round(len / 2.1),
        [0x365766, 0x727e7e, 0x317295][k],
        0.052
      )
    slab(0, len, h - 0.74, 0.79, 0.47, 0xdfe0d6)
    if (i === 1) slab(0, len, 4.71, 0.65, 0.36, 0xd0cec3)
    if (i === 2 && street) {
      for (let k = 0; k < 2; k++) panel(0.6 + k * 0.4, 0.69 + k * 0.4, h, h + 3.05, 0.1, 0x564e44)
    }
    return
  }
  // Avenida 02, the long service elevation of the Biblos complex.
  panel(0, len, 0, h, 0, 0xd5c6a7)
  panel(0, len, 0, 2.7, 0.04, 0x9d3833)
  if (!main) return
  for (let x = 0; x < len - 5.8; x += 6) {
    panel(x, x + 0.3, 0, h, 0.14, 0x80634c)
    panel(x + 0.36, x + 5.83, h - 2.64, h - 1.09, 0.065, 0x8c9486)
    if (street)
      for (let j = 1; j < 8; j++)
        panel(x + j * 0.72, x + j * 0.72 + 0.076, h - 2.65, h - 1.04, 0.1, dark)
  }
  for (const x of [1.4, 14.2]) slab(x, x + 8.5, 0, 4.93, 0.17, 0xb5a993)
  lettering(10.6, 5.19, 10, 1.58, 0.24)
}
