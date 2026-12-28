// Small public works in the existing park batches. Reference angles and
// reasons for the dimensions are recorded in docs/plaza-art.md.
function plazaArtBarrier(x, z, r = 0) {
  if (x > 2036 && x < 2050 && z > -111 && z < -97) return hyp(x - 2042.9, z + 104.2) < 4.46 + r
  if (x < 1019 || x > 1034 || z < -2299 || z > -2283) return false
  const a = x - 1026.1,
    b = z + 2291.1
  return Math.abs(0.44 * a - 0.898 * b) < 3.95 + r && Math.abs(0.898 * a + 0.44 * b) < 1.07 + r
}
function buildPlazaArt({ site }) {
  {
    // OSM 8522500372. Grey marble platform, dark rock, polished panel
    // carrying the silver plaque, then a narrow freestanding metal blade.
    const { box, d, face } = site('Piedra Fundacional', 1026.1, -2291.1, 1.115, 12)
    box(0, 0, 8.35, 2.54, 0, 0.12, 0x817e73, 0xa8a99f)
    box(0, 0, 7.9, 2.14, 0.12, 0.59, 0x8e8a86, 0xc4bbb0)
    for (let i = 1; i < 8; i++) box(i * 0.985 - 3.95, 0, 0.015, 2.14, 0.591, 0.595, 0xa0978c)
    box(0.2, 0, 2.92, 0.28, 0.59, 1.87, 0x222728, 0x59665f)
    face(0.2, 0.144, 2.92, 1.2, 1.216, 0x69726a)
    face(0.2, 0.15, 0.6, 1.24, 1.84, 0xb2afb0)
    face(0.2, 0.155, 0.53, 1.28, 1.8, 0x989899)
    // Hint at the engraved lines without inventing an inscription.
    for (let k = 0; k < 10; k++)
      face(
        0.2,
        0.16,
        k === 0 ? 0.23 : 0.435 - 0.045 * (k % 3),
        1.72 - 0.038 * k,
        1.731 - 0.038 * k,
        0xc6c8c3
      )
    box(2.86, 0, 0.77, 0.27, 0.59, 3.73, 0x77796f, 0xe0dfcb)
    face(2.86, 0.14, 0.76, 2.15, 3.72, 0xaaa890)
    const rim = [
      [-0.73, -0.11],
      [-0.53, -0.42],
      [0.15, -0.55],
      [0.61, -0.41],
      [0.67, 0.025],
      [0.47, 0.45],
      [-0.13, 0.55],
      [-0.64, 0.38],
    ]
    const tone = [0x544839, 0x463a32, 0x382e25, 0x554a3a, 0x64584b]
    const at = (i, k) => {
      const [x, z] = rim[i % 8],
        scale = [1, 1.07, 0.91, 0.48][k]
      return [
        -2.45 + x * scale + 0.03 * k,
        [0.54, 1.03, 1.62 + x * 0.36, 2.02 + x * 0.38][k] + 0.044 * sin((i % 8) * 4 + k),
        z * scale,
      ]
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 3; j++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, j + 1),
          e = at(i, j + 1)
        d.tri(a, b, c, tone[(i + 2 * j) % 5])
        d.tri(c, e, a, tone[(i + 3 * j + 1) % 5])
      }
      d.tri(at(i + 1, 3), at(i, 3), [-2.24, 2.23, 0], tone[(i + 1) % 5])
    }
  }
  {
    // OSM 8526137410. The curved tapered support is continuous with the
    // folded dark sheet. Its bright inlay curves up towards the upper tip.
    const { d, band, bar, flow } = site('Cisne Negro', 2042.9, -104.2, 2.22, 13)
    const pt = (i, r, y) => [sin((i * TAU) / 28) * r, y, cos((i * TAU) / 28) * r]
    for (let i = 0; i < 28; i++) {
      flow.tri([0, 0.115, 0], pt(i, 4.46, 0.115), pt(i + 1, 4.46, 0.115), 0x82977a)
      d.quad(
        pt(i, 4.46, 0.115),
        pt(i + 1, 4.46, 0.115),
        pt(i + 1, 4.76, 0.1),
        pt(i, 4.76, 0.1),
        0x8c9060
      )
    }
    band(0, 0, 0.31, 0, 0.31, 1.18, 0x987e60, 10)
    band(0, 0, 0.46, 1.18, 0.46, 1.36, 0x967458, 12)
    band(0, 0, 0.46, 1.36, 0, 1.36, 0xbca483, 12)
    band(0, 0, 0.16, 1.36, 0.16, 1.46, 0x594538, 8)
    // y, left edge, centre fold, right edge
    const profile = [
      [1.45, -0.06, 0, 0.075],
      [1.87, 0.08, 0.13, 0.19],
      [2.38, 0.17, 0.23, 0.32],
      [2.82, 0.16, 0.28, 0.38],
      [3.07, 0.035, 0.21, 0.39],
      [3.3, -0.24, 0.075, 0.42],
      [3.44, -0.39, 0.03, 0.43],
      [3.57, -0.19, 0.07, 0.45],
      [3.71, -0.09, 0.15, 0.49],
      [3.85, -0.24, 0.15, 0.54],
      [4.02, 0.24, 0.34, 0.61],
      [4.25, 0.49, 0.58, 0.75],
      [4.31, 0.56, 0.7, 0.85],
    ]
    const vertex = (j, k) => [profile[j][k], profile[j][0], k === 2 ? 0.078 : -0.047]
    for (let j = 1; j < profile.length; j++)
      for (let k = 1; k <= 2; k++)
        d.quad(
          vertex(j - 1, k),
          vertex(j - 1, k + 1),
          vertex(j, k + 1),
          vertex(j, k),
          k === 1 ? 0x262833 : 0x101522
        )
    const arc = [
      [0.02, 3.5],
      [0.32, 3.84],
      [0.52, 4.06],
      [0.63, 4.09],
      [0.69, 4.035],
      [0.69, 3.98],
    ]
    for (let i = 1; i < arc.length; i++)
      for (const z of [0.091, -0.054]) bar([...arc[i - 1], z], [...arc[i], z], 0.017, 0xe2bf69)
  }
}
