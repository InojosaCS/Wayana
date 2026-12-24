// Interpret massing and masonry from the photo index in docs/references.csv.
// Broad colour fields and piers work in both cameras. Recesses, posts and
// shop lettering are only drawn near the walking camera.
const elevations = {
  'Torre Caura': [0x947461, 0x334651, 0xb49c86, 'radio'],
  'Torre Movistar': [0xad593a, 0x282b40, 0x854429, 'radio'],
  'Torre Edelca': [0x624f43, 0x283f4d, 0x958a7b, 'fins'],
  'Torre Bell': [0xf3f5f2, 0x143c76, 0xe6ebed, 'glass'],
  'Torre Latina': [0xd7b995, 0x564d48, 0xf8e6cd, 'balcony'],
  'Torre El Alférez': [0xa47b60, 0x463f40, 0xf4dcac, 'balcony'],
  'Torre Empresarial Atlantis': [0xbca992, 0x256b7c, 0xf8e4cc, 'glass'],
  'C.C. Naraya': [0xbeb39e, 0x313034, 0xe6d8c2, 'bands'],
  'C.C. Babilonia': [0xa4ada6, 0x33758b, 0xb8bab0, 'glass'],
  'C.C. Ciudad Alta Vista I': [0xbd694a, 0x253847, 0xe3bca9, 'bands'],
  'C.C. Ciudad Alta Vista II': [0xb8684a, 0x293946, 0xfff1df, 'arches'],
  'Ciudad Traki Alta Vista': [0xe4dfd2, 0x225168, 0xffffff, 'portal'],
  'Biblioteca Central de la UCAB': [0xc27458, 0x467f9e, 0xe1d4bf, 'portal'],
}
const namedFronts = new Map()
for (const [name, x, z] of highlights) {
  const block = cell(x, z)[1].find((b) => inside(x, z, b[2]))
  if (!block || namedFronts.has(block) || /Cines Unidos|Civeta|Lagar|Costa América/.test(name))
    continue
  namedFronts.set(block, { name, scheme: elevations[name] })
}
function facadeDetail(scheme, panel, len, h, street) {
  const [clay, glass, trim, kind] = scheme
  const base = Math.min(4.4, h - 0.4)
  if (len < 2 || h < 5) return
  panel(0, len, base, h, 0.18, clay)
  if (kind === 'portal' || kind === 'glass') {
    const bays = kind === 'portal' ? 1 : Math.ceil(len / 8)
    for (let i = 0; i < bays; i++) {
      const w = len / bays,
        l = w * (i + 0.2),
        r = w * (i + 0.8)
      panel(l, r, base, h - 0.8, 0.24, glass)
      panel(l - 0.32, l, base, h, 0.31, trim)
      panel(r, r + 0.32, base, h, 0.31, trim)
      for (let y = base + 2; y < h - 1; y += 2.8) panel(l, r, y, y + 0.12, 0.26, 0x7e9ba6)
      if (street)
        for (let x = l + 1.8; x < r; x += 1.8) panel(x, x + 0.06, base, h - 0.8, 0.27, 0x20344c)
    }
  } else if (kind === 'arches') {
    panel(0, len, 7.3, 12.6, 0.24, trim)
    panel(0, len, 14.8, h - 2.4, 0.22, 0x29394a)
    panel(0, len, h - 2.4, h, 0.52, trim)
    const bays = Math.ceil(len / 5)
    for (let j = 0; j < bays; j++) {
      const w = len / bays,
        l = j * w + 0.42,
        r = l + w - 0.84
      panel(l, r, 8.2, 11.1, 0.27, glass)
      // The rounded tops are only a few screen pixels from the air.
      if (street)
        for (let i = 0; i < 5; i++) {
          const step = (r - l) / 5
          panel(
            l + i * step,
            l + (i + 1) * step,
            11.1,
            11.1 + 0.5 * Math.sqrt(1 - ((i - 2) / 2.5) ** 2),
            0.27,
            glass
          )
        }
      panel(l - 0.4, l - 0.12, 14.7, h - 2.4, 0.32, trim)
    }
  } else {
    const n = Math.max(1, Math.round((h - base) / 3.6))
    for (let j = 0; j < n; j++) {
      const y = base + ((h - base) * (j + 0.18)) / n
      panel(0.34, len - 0.34, y, y + ((h - base) * 0.48) / n, 0.21, glass)
      if (kind === 'balcony') panel(0, len, y - 0.45, y, 0.55, trim)
    }
    const spacing = kind === 'fins' ? 1.65 : kind === 'radio' ? 7.5 : 6
    for (let x = 0.1; x < len - 0.5; x += spacing) {
      const w = kind === 'radio' ? 3.8 : kind === 'balcony' ? 1.45 : 0.3
      panel(x, Math.min(x + w, len), base, h, 0.38, kind === 'radio' ? clay : trim)
      if (street && kind !== 'fins')
        for (let k = x + w + 1; k < Math.min(len, x + spacing); k += 1.25)
          panel(k, k + 0.067, base, h, 0.24, 0x534d4b)
    }
  }
  panel(0, len, h - 0.42, h + 0.18, 0.61, trim)
}
function rooftopMast(solid, x, z, h) {
  const steel = 0x6a716d
  for (const side of [-1, 1]) {
    solid.pole(x + side * 1.1, h, z, 0.16, 14, steel)
    for (let i = 0; i < 4; i++) {
      const y = h + 3.5 + i * 3.1
      solid.quad(
        [x - side, y - 2, z],
        [x - side, y - 1.7, z],
        [x + side, y, z],
        [x + side, y - 0.3, z],
        steel
      )
    }
  }
  solid.pole(x, h, z, 0.19, 20, 0xc65c3d)
  for (let i = 0; i < 3; i++) {
    const y = h + 6 + i * 4
    solid.pole(x, y, z, 0.21, 1.8, 0xf4f1e3)
    const u = x + (i % 2 ? 1.54 : -1.54)
    for (let j = 0; j < 12; j++) {
      const dish = (a) => [u + 1.02 * sin(a), y + 1.02 * cos(a), z + 0.48]
      solid.tri([u, y, z], dish((j * TAU) / 12), dish(((j + 1) * TAU) / 12), 0xfff5e1)
    }
  }
}
