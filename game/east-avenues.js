// Matched named OSM outlines, with site evidence and limits in docs/east-avenues.md.
const eastAvenueModels = new Map([
  [24206, { name: 'C.C. Anto', edge: 2, kind: 'anto', colors: ['#1b4464', '#fffcf2'] }],
  [24156, { name: 'Club Portugués', edge: 26, kind: 'sala', colors: ['#165848', '#fff8da'] }],
  [24811, { name: 'Casa Bote', edge: 2, kind: 'bote', colors: ['#095465', '#ffedca'] }],
  [9, { name: 'Macagua III', edge: 3, kind: 'central', colors: ['#224357', '#ffffff'] }],
  [24443, { name: 'CNP Guayana', edge: 5, kind: 'cnp', colors: ['#e2eff0', '#005e97'] }],
])
function eastAvenueFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces,
    { kind, edge } = model
  const main = i === edge,
    mid = len / 2,
    ivory = 0xfff5dc,
    glass = 0x23414b,
    steel = 0x384959
  const slab = (a, b, y, d, c, t = 0.2) => {
    solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), shadedRoof(c))
    solid.quad(at(a, y + t), at(b, y + t), at(b, y + t, d), at(a, y + t, d), c)
    panel(a, b, y, y + t, d, c)
    for (const x of [a, b]) solid.quad(at(x, y), at(x, y, d), at(x, y + t, d), at(x, y + t), c)
  }
  const label = (y, w, d) => {
    if (!main || !street) return
    const l = mid - (side * w) / 2,
      r = mid + (side * w) / 2,
      z = w * 0.104
    signFace(signs, model.sign, at(l, y - z, d), at(r, y - z, d), at(r, y + z, d), at(l, y + z, d))
  }
  if (kind === 'bote') {
    // Low gunwale, open sides and a supported sun roof over the dining deck.
    panel(0, len, 0, 0.51, 0, 0x144655)
    panel(0, len, 0.51, 0.68, 0, 0xc39062)
    slab(0, len, h - 0.39, 0.34, ivory, 0.39)
    panel(0, len, 0.94, 1.04, 0.04, ivory)
    const bays = Math.ceil(len / 3.5)
    for (let j = 0; j <= bays; j++) {
      const x = 0.1 + (j * (len - 0.2)) / bays
      panel(x - 0.08, x + 0.08, 0.65, h - 0.39, 0, ivory)
      if (street && j < bays)
        panel(x + 0.15, x + (len - 0.2) / bays - 0.15, 0.69, 0.75, 0.02, 0x968064)
    }
    if (main) panel(mid - 2.55, mid + 2.55, h - 1.08, h - 0.2, 0.28, 0x144655)
    label(h - 0.64, 4.6, 0.37)
    return
  }
  if (kind === 'central') {
    // Two generating units share one long, low hall.
    panel(0, len, 0, h, 0, 0xd6d4cc)
    panel(0, len, 0, 1.25, 0.035, 0x8c9493)
    panel(0, len, h - 0.42, h, 0.05, steel)
    const n = len > 40 ? 14 : 4
    panel(0.4, len - 0.4, h - 2.32, h - 0.94, 0.06, glass)
    for (let j = 1; j < n; j++) {
      const x = (len * j) / n
      panel(x - 0.19, x + 0.19, 0, h - 0.42, 0.16, ivory)
    }
    if (main) {
      for (const x of [len * 0.25, len * 0.75]) {
        panel(x - 3.1, x + 3.1, 0, 5.24, 0.19, steel)
        panel(x - 2.8, x + 2.8, 0, 4.99, 0.21, 0x79939a)
        if (street)
          for (let y = 0.48; y < 5; y += 0.48) panel(x - 2.8, x + 2.8, y, y + 0.045, 0.23, steel)
        slab(x - 3.3, x + 3.3, 5.25, 0.9, 0xe4a22c)
      }
      label(4.07, 10, 0.22)
    }
    return
  }
  if (kind === 'sala') {
    // Preserve the recessed entry and the many separate returns on this plan.
    panel(0, len, 0, h, 0, 0xe1ccb0)
    panel(0, len, h - 0.68, h, 0.08, 0xa35038)
    panel(0, len, 0, 0.64, 0.04, 0x915741)
    if (len < 7) return
    const bays = Math.max(1, Math.floor(len / 4))
    for (let j = 0; j < bays; j++) {
      const x = ((j + 0.5) * len) / bays,
        a = x - 1.32,
        b = x + 1.32
      panel(a, b, main ? 0 : 1.12, 3.5, 0.05, glass)
      solid.tri(at(a, 3.5, 0.05), at(x, 4.28, 0.05), at(b, 3.5, 0.05), glass)
      if (street) panel(x - 0.06, x + 0.06, 0, 4.2, 0.08, ivory)
      panel(a, b, 6.53, 7.9, 0.06, 0x45605a)
    }
    if (main) {
      slab(0.16, len - 0.16, 4.55, 2.18, 0xab5334, 0.43)
      for (let j = 0; j <= bays; j++) {
        const x = 0.47 + (j * (len - 0.94)) / bays
        panel(x - 0.22, x + 0.22, 0, 4.55, 1.97, ivory)
      }
      panel(mid - 5, mid + 5, 5.33, 8.1, 0.11, ivory)
      label(6.74, 9, 0.15)
    }
    return
  }
  if (kind === 'cnp') {
    panel(0, len, 0, h, 0, 0xe8decb)
    const floors = Math.max(2, Math.round(h / 3.55))
    for (let j = 1; j < floors; j++) {
      const y = (h * j) / floors
      panel(0.58, len - 0.58, y + 0.69, y + 2.24, 0.05, glass)
      for (let x = 2.5; x < len - 0.7; x += 2.5)
        panel(x - 0.1, x + 0.1, y + 0.69, y + 2.24, 0.08, ivory)
    }
    if (main) {
      panel(mid - 3.4, mid + 3.4, 0, h, 0.15, 0x056ba0)
      panel(mid - 1.75, mid + 1.75, 0, 2.98, 0.21, 0x704533)
      panel(mid - 0.06, mid + 0.06, 0, 2.98, 0.24, ivory)
      slab(mid - 3.7, mid + 3.7, 3.15, 1.5, ivory)
      label(4.85, 6, 0.21)
    }
    return
  }
  panel(0, len, 0, h, 0, 0xe6d5b3)
  panel(0, len, h - 0.31, h, 0.06, ivory)
  if (main || i === 3) {
    panel(0.42, len - 0.42, 3.68, h - 0.64, 0.08, 0x285261)
    for (let x = 1; x < len - 0.5; x += 3.28) panel(x - 0.095, x + 0.095, 3.68, h - 0.64, 0.12, ivory)
    slab(0.08, len - 0.08, 3.25, 1.65, ivory)
    if (main) {
      panel(mid - 7, mid + 7, 3.64, h - 0.48, 0.18, 0x31744e)
      label(5.7, 11.9, 0.21)
    }
    if (!tenants?.length) panel(0.3, len - 0.3, 0.2, 3.2, 0.06, glass)
    if (street)
      for (let x = 0.5; x < len - 0.3; x += 3.28) panel(x - 0.07, x + 0.07, 0, 3.25, 1.58, ivory)
  }
  if (tenants?.length && street)
    arcadeFront({ surfaces, at, panel, side, len, bays: tenants, base: 3.21, seed: i })
}
