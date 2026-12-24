// Loyola Gumilla. Use interior sample points so the footprint selection
// survives a reordering of the OSM extract. Keep the source polygons for physics.
const loyolaWings = new Set()
for (const [x, z] of [
  [2047, -497],
  [1978, -500],
  [2014, -555],
  [2015, -529],
  [2014, -500],
  [2034, -471],
  [2065, -448],
  [2100, -412],
  [2040, -389],
]) {
  const wing = cell(x, z)[1].find((b) => inside(x, z, b[2]))
  if (wing) loyolaWings.add(wing)
}
function loyolaPaving(x, z) {
  return (
    (x > 1920 && x < 2072 && z > -493 && z < -380) || (x > 1850 && x < 1962 && z > -384 && z < -354)
  )
}
// Chapel terrace axes follow the 45° alignment of the teaching wings.
const courtAxis = Math.SQRT1_2,
  terraceRun = 0.785
function terraceEdge(r) {
  if (r < -3.6) return 30.3 + Math.max(-10.4, (r + 3.6) * 0.6)
  if (r < 2) return 30.3 - (r + 3.6) * (4.64 / 5.6)
  return 25.66 + (r - 2) * 0.11
}
function loyolaRise(x, z) {
  if (x < 1940 || x > 2039 || z < -470 || z > -401) return 0
  if (x >= 2030 && x <= 2038.5 && z >= -445 && z <= -430.5)
    return clamp((x - 2030) / 4.2, 0, 1) * 1.19
  const r = (x - z - 2417) * courtAxis,
    f = (x + z - 1525) * courtAxis
  if (r >= 28.74 && r <= 31.87 && f >= 12 && f <= 24)
    return 0.21 + clamp((r - 29) / 0.52, 0, 5) * 0.17
  if (r < -28 || r > 23 || f < 10) return 0
  return clamp(1 + (terraceEdge(r) - f) / (7 * terraceRun), 0, 1) * 1.19
}
function loyolaBarrier(x, z, r) {
  if (x < 1850 || x > 2048 || z < -451 || z > -350) return false
  if ((x - 1863.9) ** 2 + (z + 367.2) ** 2 < (r + 0.09) ** 2) return true
  if (Math.abs(x - 1871) < 0.56 + r) {
    const d = z + 368.4
    return (
      Math.abs(d) < 1.63 + r ||
      Math.abs(d + 8.22) < 0.33 + r ||
      Math.abs(d - 8.22) < 0.33 + r ||
      Math.abs(d + 10.45) < 0.55 + r
    )
  }
  const lateral = (x - z - 2417) * courtAxis,
    depth = (x + z - 1525) * courtAxis
  if (
    Math.abs(depth - 74.32) < 0.31 + r &&
    (Math.abs(lateral - 8.1) < 0.27 + r || Math.abs(lateral - 20.6) < 0.27 + r)
  )
    return true
  if (Math.abs(x - 2035) < 0.24 + r && Math.abs(z + 426.9) < 3.2 + r) return true
  return (
    (Math.abs(lateral + 29.1) < 2.25 + r && Math.abs(depth - 15.8) < 0.72 + r) ||
    (Math.abs(lateral - 31) < 2 + r && Math.abs(depth - 69) < 2 + r)
  )
}

function loyolaMaterials(T, texture) {
  // Concrete, perforated screens, pavers and steel windows share a mip chain.
  const map = texture(1024, 1024, (c) => {
    let seed = 5219
    const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#dddcd9'
    c.fillRect(0, 0, 1024, 1024)
    for (let col = 0; col < 21; col++)
      for (let row = 0; row < 14; row++) {
        const x = col * 24 + 5,
          y = row * 36 + 5
        c.fillStyle = '#d4d1ca'
        c.fillRect(x, y, 23, 35)
        c.fillStyle = '#68635f'
        c.fillRect(x + 4, y + 3, 15, 28)
        c.fillStyle = rng() < 0.72 ? '#303134' : '#414246'
        c.fillRect(x + 4, y + 3, 12, 25)
        c.fillStyle = '#918c80'
        c.fillRect(x + 8, y + 24, 6, 12)
      }
    function veil(x, y, w, h, from, to) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      g.addColorStop(0, from)
      g.addColorStop(1, to)
      c.fillStyle = g
      c.fillRect(x, y, w, h)
    }
    veil(0, 0, 512, 276, '#0c1824ad', '#19213a14')
    veil(0, 436, 512, 76, '#2a170300', '#201b1c66')
    c.fillStyle = '#d5d6d3'
    c.fillRect(512, 0, 512, 512)
    for (let i = 0; i < 530; i++) {
      c.fillStyle = 'rgba(49,42,35,' + rng() * 0.16 + ')'
      c.fillRect(512 + 512 * rng(), 0, rng() * 4, 260 * rng() ** 3)
    }
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#72685e38'
      c.fillRect(512 + i * 64, 0, 1.6, 512)
      if (!(i % 2)) c.fillRect(512, i * 64, 512, 2)
    }
    veil(512, 0, 512, 84, '#28242755', '#22242600')
    veil(512, 402, 512, 110, '#22242600', '#2124236a')
    c.fillStyle = '#c2bdb9'
    c.fillRect(0, 512, 512, 512)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = 'rgba(46,45,54,' + (0.01 + rng() * 0.065) + ')'
        c.fillRect(i * 128, 512 + j * 128, 126, 126)
      }
    for (let i = 0; i < 370; i++) {
      c.fillStyle = rng() > 0.5 ? '#171b2a1d' : '#f4ead51c'
      c.beginPath()
      c.ellipse(rng() * 512, 512 + rng() * 512, rng() * 18, rng() * 9, rng() * 3, 0, TAU)
      c.fill()
    }
    // The concrete on the steps is pitted at the leading edge. Bake the
    // chips and patch repairs into the same square of the school atlas.
    c.save()
    c.beginPath()
    c.rect(0, 512, 512, 512)
    c.clip()
    for (let i = 0; i < 130; i++) {
      const x = 512 * rng(),
        y = 512 + 512 * rng(),
        r = 11 + rng() * 72
      const stain = c.createRadialGradient(x, y, 0, x, y, r)
      stain.addColorStop(0, i % 3 ? '#342c3332' : '#ffe8b73c')
      stain.addColorStop(1, '#9d887700')
      c.fillStyle = stain
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 2 ? '#e8dfce65' : '#554f4b54'
      c.fillRect(512 * rng(), 512 + 512 * rng(), 0.8 + rng() * 4, 1 + rng() * 3)
    }
    c.restore()
    c.fillStyle = '#702c1d'
    c.fillRect(512, 512, 512, 512)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = rng() < 0.24 ? '#2f3333' : rng() < 0.5 ? '#635951' : '#726f66'
        c.fillRect(516 + i * 42, 518 + j * 168, 35, 151)
      }
    veil(512, 512, 512, 475, '#030f18a8', '#32405208')
    // Multi-scale aggregate, cast lines and rain streaks, baked once.
    for (const n of [26, 96, 1024]) {
      const tile = document.createElement('canvas')
      tile.width = tile.height = n
      const g = tile.getContext('2d'),
        img = g.createImageData(n, n)
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = rng() < 0.5 ? 0 : 255
        const slab = i / 4 / n > n / 2 && (i / 4) % n < n / 2
        img.data[i + 3] = Math.floor(rng() * (slab ? (n === 1024 ? 49 : 14) : 28))
      }
      g.putImageData(img, 0, 0)
      c.drawImage(tile, 0, 0, 1024, 1024)
    }
    // Reserve one strip for the seven chapel treads. The back of the tread
    // receives less light. Keep the leading edge and chips in the same atlas.
    c.save()
    c.beginPath()
    c.rect(0, 512, 512, 83)
    c.clip()
    veil(0, 512, 512, 83, '#fff3d52b', '#19172036')
    veil(0, 550, 512, 45, '#30242a00', '#12131dcc')
    for (let i = 0; i < 280; i++) {
      c.fillStyle = i % 2 ? '#f7efd241' : '#332d3652'
      c.fillRect(rng() * 512, 516 + rng() ** 2 * 64, rng() * 4, rng() * 2.6)
    }
    c.restore()
  })
  const stone = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  stone.userData.skylight = true
  return stone
}

// The auditorium has a fan-shaped concrete shell. Its high corner, curved
// skirt and the direction of the seams are fitted to the archival aerial.
// Keep its bearing slab on the mapped walls and vary only the roof above it.
function auditoriumShell(shell, surface) {
  const skirt = (t) => [
    89.5 + 20 * t - 34.8 * t * t + 4.5 * sin(Math.PI * t),
    -63.6 + 28 * t + 3.6 * t * t,
  ]
  const fan = (t, r, lift = 0) => {
    const [x, z] = skirt(t)
    return [
      61.1 + (x - 61.1) * r,
      8.82 + 6.5 * (1 - r) ** 2 + 0.6 * r * (1 - t) + lift,
      -64.5 + (z + 64.5) * r,
    ]
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10,
      b = (i + 1) / 10
    shell.tri(fan(a, 0), fan(b, 0.25), fan(a, 0.25), 0x838d8a)
    for (let j = 1; j < 4; j++) {
      const n = j / 4,
        m = (j + 1) / 4
      shell.quad(fan(a, n), fan(b, n), fan(b, m), fan(a, m), i % 2 ? 0x848e8a : 0x798581)
      shell.quad(fan(a, n), fan(a, n, 0.13), fan(a, m, 0.13), fan(a, m), 0xd3d2c9)
    }
    surface(1, fan(a, 1, -0.55), fan(b, 1, -0.55), fan(b, 1), fan(a, 1), 0xe0e0db)
    // Close the soffit back to the flat slab at the two unsupported ends.
    if (i === 0 || i === 9) {
      const t = i === 0 ? 0 : 1
      for (let j = 0; j < 4; j++) {
        const n = j / 4,
          m = (j + 1) / 4,
          base = (r) => {
            const [x, , z] = fan(t, r)
            return [x, 8.4, z]
          }
        surface(1, base(n), base(m), fan(t, m), fan(t, n), 0x859e89)
      }
    }
  }
}

// Raised strips, recesses and light wells break up the broad teaching
// wings. These fine roof features are only submitted by the aerial pass.
function loyolaRoofscape(roof) {
  function strip(x, z, len, w, angle, bays) {
    const panel = (along, across, width, depth, base, top, wall, tint) =>
      prism(
        roof,
        x + along * cos(angle) - across * sin(angle),
        z + along * sin(angle) + across * cos(angle),
        width,
        depth,
        base,
        top,
        wall,
        tint,
        angle
      )
    panel(0, 0, len, w, 8.39, 9.74, 0x535962, 0xd6d6d0)
    for (const s of [-1, 1]) {
      panel(0, s * (w / 2 - 0.14), len, 0.28, 9.73, 9.98, 0x818387, 0xe8e5d8)
      panel(0, s * (w / 2 + 1.14), len, 2.28, 8.47, 8.49, 0x565e64, 0x616565)
      for (let i = 0; i <= bays; i++) {
        panel((i / bays - 0.5) * len, s * (w / 2 + 1.6), 0.42, 3.2, 8.48, 9.1, 0xacaaa1, 0xd8d8d2)
      }
    }
    panel(0, 0, 8.1, w * 0.77, 9.73, 9.81, 0x777774, 0x48555a)
    for (const a of [-3.2, 0, 3.2]) panel(a, 0, 0.21, w * 0.78, 9.81, 9.97, 0x929389, 0xbfb9ae)
    for (const s of [-1, 1]) {
      const p = s * len * 0.33
      panel(p, 0, 4.8, 2.2, 9.74, 10.42, 0x62666b, 0xa6a9a9)
      panel(p, 0, 4.4, 1.8, 10.42, 10.48, 0x919498, 0x495b60)
    }
  }
  strip(42, -84, 88, 15, Math.PI / 2, 12)
  strip(121, 17, 88, 16, Math.PI / 4, 12)
  strip(75, 52, 66, 13, -Math.PI / 4, 9)
}

function buildLoyola(T, root, batch, solid, texture, foliage) {
  const stone = loyolaMaterials(T, texture)
  const shell = batch(root, solid),
    detail = batch(root, stone)
  const light = 0xd4d4cd,
    grey = 0x878b92,
    dark = 0x252127
  const surface = (tile, a, b, c, d, tint = 0xffffff) =>
    uvQuad(
      detail,
      a,
      b,
      c,
      d,
      tint,
      (tile % 2) * 0.5 + 0.006,
      (tile < 2 ? 0.5 : 0) + 0.006,
      0.488,
      tile === 2 ? 0.404 : 0.488
    )
  function wall(a, b, y, h, tile, tint) {
    surface(tile, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], tint)
  }
  const court = (r, f, y) => [(f + r) * courtAxis, y, (f - r) * courtAxis]
  const box = (r, f, w, d, y, h, color, roof = color) =>
    prism(shell, (f + r) * courtAxis, (f - r) * courtAxis, w, d, y, h, color, roof, -Math.PI / 4)
  // The chapel is a low bowl. Its eaves peak at the buttresses. The cross
  // belongs to a detached bell wall at the end of the covered walk.
  const step = TAU / 16,
    edge = 20.32,
    half = edge * Math.tan(step / 2)
  for (let j = -8; j < 8; j++) {
    const a = Math.PI / 4 - step * j
    const face = (u, h, v = 0) => [
      (edge + v) * cos(a) + u * sin(a),
      h,
      (edge + v) * sin(a) - u * cos(a),
    ]
    const arc = (u, h, r) => [r * cos(a - step * u), h, r * sin(a - step * u)]
    const panel = (l, r, b, t, tile, color, dist = 0) =>
      surface(tile, face(l, b, dist), face(r, b, dist), face(r, t, dist), face(l, t, dist), color)
    const entrance = j >= -2 && j <= 0
    const shade = entrance ? 6.08 - 0.22 * j : 5.95
    panel(-half, half, entrance ? 4.42 : 0, shade, 0, 0xdddcd3)
    panel(-half, half, shade, 9.54, 0, 0x8c929c)
    // The louvres sit in front of the shaded clerestory.
    panel(-half + 0.28, half - 0.28, 8.75, 9.16, 0, 0x83848b, 0.032)
    for (let k = 0; k < 4; k++) {
      const h = 8.89 + k * 0.124
      panel(-half + 0.26, half - 0.26, h, h + 0.037, 1, 0x9b9da2, 0.071)
    }
    if (entrance) {
      for (const side of [-1, 1]) {
        panel(side * 2.37, side * half, 1.16, 4.43, 0, 0xf2eee5)
        shell.quad(
          face(side * 2.37, 1.16),
          face(side * 2.37, 1.16, -0.78),
          face(side * 2.37, 4.46, -0.78),
          face(side * 2.37, 4.46),
          0x665c54
        )
        for (let i = 0; i < 6; i++) {
          const u = side * (1.62 + i * 0.12)
          shell.quad(
            face(u, 1.19, 0.42),
            face(u + 0.073, 1.19, 0.42),
            face(u + 0.073, 3.97, 0.42),
            face(u, 3.97, 0.42),
            0x281e1a
          )
        }
      }
      shell.quad(
        face(-2.39, 1.1, -0.76),
        face(2.39, 1.1, -0.76),
        face(2.39, 4.52, -0.76),
        face(-2.39, 4.52, -0.76),
        0x110f11
      )
      panel(-2.55, 2.55, 3.93, 4.75, 1, light, 0.12)
      shell.quad(
        face(-2.55, 3.93, 0.12),
        face(2.55, 3.93, 0.12),
        face(2.55, 3.93, -0.8),
        face(-2.55, 3.93, -0.8),
        dark
      )
    } else panel(-half, half, 3.63, 4.31, 1, light, 0.05)
    const x = face(-half, 0)
    // Splayed fins and the short struts below the folded eaves.
    for (const side of [-1, 1]) {
      shell.quad(
        face(-half + side * 0.43, 0, 0.69),
        face(-half + side * 0.18, 9.86, 0.86),
        face(-half + side * 0.14, 10.46, 1.85),
        face(-half + side * 0.43, 0, 0.14),
        0x82868b
      )
    }
    surface(
      1,
      face(-half - 0.42, 0, 0.83),
      face(-half + 0.42, 0, 0.83),
      face(-half + 0.18, 9.7, 0.84),
      face(-half - 0.18, 9.7, 0.84),
      0xcccdd1
    )
    prism(shell, x[0], x[2], 1.44, 0.47, 0, 10.36, 0xbac0c3, light, a + step * 0.5)
    panel(-half, half, 9.48, 10.21, 3, 0xaba9a6)
    panel(-half, half, 9.12, 9.52, 1, grey, 0.05)
    for (const s of [-0.5, 0.5]) {
      const p = arc(s, 10.94, 22.51),
        q = arc(0, 10.61, 22.42),
        m = arc(s, 10.56, 22.51),
        n = arc(0, 10.23, 22.42)
      shell.quad(m, n, q, p, 0xb8bcbb)
      shell.quad(m, n, arc(0, 9.92, 20.2), arc(s, 10.02, 20.68), 0x55565a)
      shell.quad(p, q, arc(0, 7.68, 5.1), arc(s, 7.68, 5.1), j % 2 ? 0xbcc5ca : 0xc1c8cd)
      // Thin continuous bead at the edge of each folded panel.
      shell.quad(
        arc(s, 10.95, 22.51),
        arc(0, 10.62, 22.42),
        arc(0, 10.36, 20.1),
        arc(s, 10.64, 20.1),
        0x969d9e
      )
      shell.quad(
        p,
        arc(s + 0.004, 10.94, 22.51),
        arc(s + 0.004, 7.68, 5.1),
        arc(s, 7.68, 5.1),
        0x9a9da3
      )
      shell.quad(
        arc(s, 10.69, 18.7),
        arc(0, 10.43, 18.7),
        arc(0, 10.43, 18.6),
        arc(s, 10.69, 18.6),
        0xadadab
      )
      shell.tri(arc(0, 7.68, 5.1), arc(s, 7.68, 5.1), [0, 7.25, 0], 0x818581)
      shell.tri(m, arc(s, 9.24, 20.85), arc(s, 10.35, 20.7), 0x646666)
    }
  }
  for (const r of [-46.9, -30.1]) {
    box(r, 8.8, 0.2, 12.4, 0, 0.13, 0xcea138)
  }
  box(-28.08, 32.5, 0.17, 34, 0, 0.15, 0xe5b131)
  box(-29.1, 15.8, 4.5, 1.44, 0, 14.76, 0x838584)
  surface(
    1,
    court(-31.36, 16.54, 3),
    court(-26.84, 16.54, 3),
    court(-26.84, 16.54, 14.77),
    court(-31.36, 16.54, 14.77),
    0x9599a3
  )
  box(-29.1, 16.57, 3.95, 0.1, 11.37, 11.96, 0x414045)
  box(-29.1, 16.76, 0.13, 0.2, 6.3, 13.48, 0xd74122)
  for (const h of [6.64, 9.17, 12.04]) box(-29.1, 16.56, 4.5, 0.04, h, h + 0.065, 0x4c4846)
  box(-29.1, 15.8, 4.75, 1.58, 14.71, 14.88, 0x747275)
  for (const side of [-1, 1]) {
    box(-29.1 + side * 2.25, 15.77, 0.21, 1.63, 0, 14.8, 0x777576)
    box(-29.1 + side * 1.4, 16.12, 0.54, 1.64, 0, 3.85, 0x504d49)
  }
  box(-29.1, 16.76, 3.34, 0.22, 11.75, 11.88, 0xd74122)
  for (let u = -28; u < 23; u += 8.5)
    for (let f = 10; f < 18.5; f += 8.5) {
      surface(
        2,
        court(u, f, 1.19),
        court(u + 8.5, f, 1.19),
        court(u + 8.5, f + 8.5, 1.19),
        court(u, f + 8.5, 1.19),
        0xfff8ed
      )
    }
  const joints = [-28, -20.93, -12, -3.6, 2, 9, 16, 23]
  for (let k = 1; k < joints.length; k++) {
    const l = joints[k - 1],
      r = joints[k]
    const point = (u, i, h) => court(u, terraceEdge(u) + i * terraceRun, h)
    surface(
      2,
      court(l, 18.5, 1.19),
      court(r, 18.5, 1.19),
      point(r, 0, 1.19),
      point(l, 0, 1.19),
      0xfff8ed
    )
    for (let i = 0; i < 7; i++) {
      const h = 1.19 - (i + 1) * 0.17
      // Mirror alternate strips to break up the repetition of the aggregate.
      uvQuad(
        detail,
        point(l, i, h),
        point(r, i, h),
        point(r, i + 1, h),
        point(l, i + 1, h),
        i % 3 ? 0xfffdf6 : 0xf0eeee,
        i % 2 ? 0.488 : 0.008,
        0.424,
        i % 2 ? -0.48 : 0.48,
        0.069
      )
      surface(
        1,
        point(l, i, h),
        point(r, i, h),
        point(r, i, h + 0.17),
        point(l, i, h + 0.17),
        0x706b6b
      )
      shell.quad(
        point(l, i, h + 0.17),
        point(r, i, h + 0.17),
        point(r, i + 0.06, h + 0.17),
        point(l, i + 0.06, h + 0.17),
        0x978d84
      )
    }
  }
  for (const r of [-28, 23]) box(r, 18.5, 0.1, 17, 0, 1.19, grey)
  function canopy(x, z, u, v, rise = 0, end = rise) {
    const len = hyp(u - x, v - z),
      angle = atan2(v - z, u - x)
    const n = Math.ceil(len / 3.9)
    const loc = (i, d, h) => [
      x + ((u - x) * i) / n - sin(angle) * d,
      h + rise + ((end - rise) * i) / n,
      z + ((v - z) * i) / n + cos(angle) * d,
    ]
    for (let i = 0; i < n; i++) {
      const [a, y, b] = loc(i, 0, 3.05)
      prism(shell, a, b, 0.28, 0.31, 0, y, 0xb7b2a8, light, angle)
      if (z > 0 && z < 36) {
        prism(shell, a, b, 0.33, 0.36, 0, 0.3, 0x68665b, grey, angle)
        prism(shell, a, b, 0.34, 3.33, y - 0.16, y, 0x918e84, grey, angle)
        for (const side of [-1, 1]) {
          const lip = side * 1.86
          shell.quad(
            loc(i, lip, 3.05),
            loc(i + 1, lip, 3.05),
            loc(i + 1, lip, 3.11),
            loc(i, lip, 3.11),
            0x746f6a
          )
        }
      }
      surface(
        1,
        loc(i, -1.85, 3.22),
        loc(i + 1, -1.85, 3.22),
        loc(i + 1, 1.85, 3.22),
        loc(i, 1.85, 3.22),
        i % 3 ? 0xe0e0da : 0xc1c0bb
      )
      shell.quad(
        loc(i, -1.85, 3.05),
        loc(i + 1, -1.85, 3.05),
        loc(i + 1, 1.85, 3.05),
        loc(i, 1.85, 3.05),
        0x626260
      )
      for (const d of [-1.85, 1.85])
        shell.quad(
          loc(i, d, 3.05),
          loc(i + 1, d, 3.05),
          loc(i + 1, d, 3.22),
          loc(i, d, 3.22),
          0xc5c6c2
        )
    }
  }
  canopy(-14, 38, -1, 25, 1.19)
  canopy(4, -21, 4, -35)
  canopy(4, -35, 47, -34)
  canopy(47, -34, 78, -2)
  // Covered gallery at the court. Segment the bend and keep its sloping
  // approach continuous with the raised chapel walk.
  canopy(27, -9, 46, 9, 1.53, 1.49)
  canopy(46, 9, 59, 18, 1.49, 0)
  canopy(59, 18, 67, 33)
  // Separate stair flight on the side opposite the broad chapel steps.
  for (let i = 0; i < 7; i++) {
    const x = 59.3 + i * 0.6,
      h = (i + 1) * 0.17
    prism(shell, x, 8.25, 0.604, 14.5, 0, h, 0x524e4d, 0x928b82)
    prism(shell, x - 0.26, 8.25, 0.085, 14.5, h, h + 0.012, 0x393732)
  }
  prism(shell, 65.35, 8.25, 4.3, 14.5, 0, 1.19, 0x494744, 0x97938e)
  for (let i = 0; i < 8; i++) {
    const x = 37 + i * 3.6
    prism(shell, x, 0.4, 3.5, 0.56, 0, 0.52, 0x5a5d56, 0x8b8980)
    prism(shell, x, 0.36, 3.38, 0.41, 0.52, 0.61, 0x404b38)
  }
  // Rain-stained paving. The slab joints, worn patches and court markings
  // are fixed to the terrace coordinates used by the collision surface.
  for (let i = -6; i < 9; i++)
    for (let j = 5; j < 14; j++) {
      const r = i * 5,
        f = j * 5
      // Run the lower paving under the tread corners rather than clipping
      // a whole five metre slab where the diagonal crosses a joint.
      const shaded = f >= 70 || (r >= 25 && r <= 30 && f < 70)
      const tint = shaded
        ? 0x87878f
        : [0xd6d3dc, 0xded9da, 0xbcbac1, 0xb7b2b6, 0xdbd6d6][Math.abs(19 * i + 17 * j) % 5]
      surface(
        2,
        court(r, f, 0.032),
        court(r + 4.97, f, 0.032),
        court(r + 4.97, f + 4.97, 0.032),
        court(r, f + 4.97, 0.032),
        tint
      )
    }
  for (let k = 0; k < 60; k++) {
    // Worn centre circle lies in the open, on the chapel side of the walk.
    const p = (a, r) => court(15.2 + cos(a) * r, 44.8 + sin(a) * r, 0.051)
    const a = (k * TAU) / 60,
      b = ((k + 1) * TAU) / 60
    if (k % 13)
      shell.quad(p(a, 5.38), p(b, 5.38), p(b, 5.55), p(a, 5.55), k % 5 ? 0xf6e7cf : 0xcf785c)
  }
  for (let i = -4; i <= 4; i++) {
    const pos = (l, t) => court(15.2 + l, 44.8 + t, 0.053)
    const r = i * 0.5
    shell.quad(
      pos(r, -0.33),
      pos(r + 0.48, -0.33),
      pos(r + 0.48, 0.33),
      pos(r, 0.33),
      i < 0 ? 0x9e5352 : 0x596477
    )
  }
  canopy(67, 33, 77, 23)
  canopy(30, -37, 30, -125)
  // Shallow stepped apron under the north end of the walk.
  for (let j = 0; j < 6; j++) box(29 + j * 0.52, 18, 0.55, 12, 0, 0.21 + j * 0.17, 0x575554, 0x8c8c86)
  canopy(123, 22, 123, 103)
  // Sports pavilion.
  for (let i = 0; i < 10; i++) {
    const z = 103 + i * 3.2
    for (const s of [-1, 1]) {
      shell.pole(123 + s * 24, 0, z, 0.25, 8, 0x67685c)
      shell.quad(
        [123, 11, z],
        [123 + s * 25, 8, z],
        [123 + s * 25, 8, z + 3.24],
        [123, 11, z + 3.24],
        i % 2 ? 0xa9bcbd : 0xbecdc9
      )
    }
  }

  // A shallow line of pennants hangs in the shade behind the covered path.
  const pennants = [0xada84a, 0x963f32, 0x296378, 0x57805c]
  for (let i = 0; i < 33; i++) {
    const x = 68.8,
      z = 1 + i * 0.54,
      y = 6.82 - 0.48 * sin((Math.PI * i) / 32)
    shell.tri([x, y, z], [x, y, z + 0.51], [x - 0.15, y - 0.61, z + 0.24], pennants[i % 4])
  }
  // Low screen behind the gallery, composed of pale panels and a dark cap.
  prism(shell, 64, 19.1, 0.34, 6.4, 0.45, 2.64, 0xb4ae9e, 0x524c49)
  prism(shell, 64, 19.1, 0.65, 6.7, 2.64, 2.83, 0x544f49, 0x8e8a80)
  for (const z of [16.1, 19.1, 22.1]) prism(shell, 64, z, 0.5, 0.25, 0, 2.68, 0x59564d)

  // Two-storey return and screen facing the common court.
  for (const r of [29, 33]) {
    surface(0, court(r, 67, 0), court(r, 71, 0), court(r, 71, 7.75), court(r, 67, 7.75), 0xbebbb3)
    box(r, 67, 0.32, 0.35, 0, 8, 0x7d756f)
  }
  surface(0, court(29, 67, 0), court(33, 67, 0), court(33, 67, 7.75), court(29, 67, 7.75), 0xb2b5b1)
  box(31, 69, 4.2, 4.2, 7.75, 8.12, 0x989996)
  // The anniversary banner hangs from the projecting gallery. Its two
  // end piers stand clear of the red doors and the perforated brick screen.
  box(14.35, 76.3, 12.8, 4.78, 3.24, 3.6, 0x494444, 0x918985)
  for (const r of [8.1, 20.6]) {
    box(r, 74.32, 0.46, 0.54, 0, 3.25, 0x9e9d98)
    box(r, 74.32, 0.54, 0.62, 0, 0.19, 0x615c5a)
  }
  for (let i = 0; i < 3; i++) {
    const l = 7.95 + i * 4.27
    surface(
      1,
      court(l, 73.9, 3.55),
      court(l + 4.28, 73.9, 3.55),
      court(l + 4.28, 73.9, 5.38),
      court(l, 73.9, 5.38),
      0xbcc1cf
    )
  }
  box(14.35, 73.96, 12.8, 0.22, 5.34, 5.42, 0x772f1d)
  for (const r of [1.5, 15.9, 26.5]) {
    box(r, 76.3, 0.53, 0.26, 7.79, 8.28, 0x292e36)
    box(r, 76.13, 0.39, 0.12, 7.86, 8.17, 0x89989d)
  }
  for (const r of [1, 2.2, 3.4]) box(r, 79, 1, 1, 8.45, 9.12, 0x888c8c)
  box(23.5, 77.5, 1.03, 0.21, 1.84, 2.94, 0x18356a)
  box(23.53, 77.35, 0.34, 0.04, 2.11, 2.58, 0xb5b9be)
  for (const wing of loyolaWings) {
    const p = wing[2],
      outline = []
    for (let i = 0; i < p.length - 2; i += 2) outline.push(new T.Vector2(p[i] - 1971, p[i + 1] + 446))
    const auditorium = inside(2047, -497, p)
    const roof = outline.map((pt) => [pt.x, 8.45, pt.y])
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(outline, []))
      shell.tri(roof[a], roof[b], roof[c], auditorium ? 0x475d5c : 0xdeddd4)
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length]
      const length = a.distanceTo(b),
        angle = atan2(b.y - a.y, b.x - a.x)
      const x = (a.x + b.x) * 0.5,
        z = (a.y + b.y) * 0.5
      const s = Math.ceil(length / 6.8)
      for (let j = 0; j < s; j++) {
        const u = [a.x + ((b.x - a.x) * j) / s, a.y + ((b.y - a.y) * j) / s],
          v = [a.x + ((b.x - a.x) * (j + 1)) / s, a.y + ((b.y - a.y) * (j + 1)) / s]
        const doors = length > 12 && j === Math.floor(s * 0.5) - (length > 75 ? 1 : 0)
        wall(u, v, 0, 3.5, doors ? 3 : 0, doors ? 0xe7e4e3 : 0xabaeb4)
        wall(u, v, 3.5, 5.43, 1, 0xceced0)
        wall(u, v, 5.43, 7.75, auditorium ? 1 : 3, auditorium ? 0x638079 : 0xf5ede4)
        if (length > 6) prism(shell, u[0], u[1], 0.32, 0.64, 0, 7.96, 0xb3b3ae, light, angle)
        // Recessed classroom doors, metal window bars and the apron handrail.
        if (length > 22 && a.y > -44 && a.x < 110) {
          const loc = (s, y, d) => [
            u[0] + (v[0] - u[0]) * s - sin(angle) * d,
            y,
            u[1] + (v[1] - u[1]) * s + cos(angle) * d,
          ]
          const side = inside(
            1971 + (u[0] + v[0]) / 2 - sin(angle),
            -446 + (u[1] + v[1]) / 2 + cos(angle),
            p
          )
            ? -1
            : 1
          const trim = (s, t, y, h, d, color) =>
            shell.quad(
              loc(s, y, d * side),
              loc(t, y, d * side),
              loc(t, h, d * side),
              loc(s, h, d * side),
              color
            )
          trim(0, 1, 7.04, 7.52, 0.04, 0x3b3534)
          // Deep sunshade over the lower gallery. The return is rendered
          // from both sides, including its shaded soffit.
          shell.quad(
            loc(0, 3.6, 0),
            loc(1, 3.6, 0),
            loc(1, 3.6, 2.3 * side),
            loc(0, 3.6, 2.3 * side),
            0x514d4b
          )
          trim(0, 1, 3.6, 3.84, 2.3, 0x968e83)
          trim(0, 1, 3.84, 3.91, 2.3, 0xb9b5b5)
          for (const offset of [0.11, 0.77]) {
            trim(offset, offset + 0.024, 3.88, 5.38, 0.075, 0x938f8d)
            trim(offset + 0.027, offset + 0.038, 4.9, 5.38, 0.075, 0x706f71)
          }
          trim(0, 1, 5.37, 5.44, 0.46, 0x903123)
          trim(0, 1, 7.25, 7.62, 0.065, 0x443c36)
          for (const s of [0.25, 0.5, 0.75]) trim(s, s + 0.018, 5.44, 7.53, 0.05, 0x783120)
          if (doors) {
            for (const s of [0, 0.25, 0.5, 0.75, 0.98]) trim(s, s + 0.024, 0, 3.3, 0.06, 0x883521)
            trim(0, 1, 1.1, 1.21, 0.07, 0x822b1b)
            trim(0, 1, 2.62, 3.28, 0.08, 0x413631)
          } else if (j % 3 === 0) trim(0.27, 0.47, 1.45, 2.46, 0.08, 0x32435b)
        }
      }
      prism(shell, x, z, length, 2.28, 7.64, 8.46, 0x87898a, 0xc2c1bf, angle)
      if (length > 15) {
        for (const sign of [-1, 1]) {
          const dx = sin(angle) * sign * 1.16,
            dz = -cos(angle) * sign * 1.16
          for (let k = 0; k < s; k++) {
            const at = (u) => [a.x + ((b.x - a.x) * u) / s + dx, a.y + ((b.y - a.y) * u) / s + dz]
            wall(at(k), at(k + 1), 7.64, 8.46, 1, 0xabb0b6)
          }
        }
      }
      if (length > 10) prism(shell, x, z, length, 3.55, 3.36, 3.75, 0x979898, 0xc4c5bf, angle)
    }
    if (auditorium) auditoriumShell(shell, surface)
    else if (inside(1978, -500, p)) {
      const [l, t, r, b] = wing.b,
        x = (l + r) / 2 - 1971,
        z = (t + b) / 2 + 446
      if (inside(x + 1971, z - 446, p)) {
        prism(shell, x, z, 4, 2.7, 8.45, 9.08, 0x8c8a84, 0x676b69)
        prism(shell, x, z, 3.4, 2.05, 9.08, 9.17, 0xc3c4c1)
        for (const sign of [-1, 1]) {
          const a = x + sign * 6
          prism(shell, a, z, 3.3, 2, 8.45, 8.92, 0x959899, 0xc0c5c3)
          prism(shell, a, z, 2.88, 1.58, 8.92, 8.99, 0x5c6b74, 0x667380)
        }
      }
    }
  }
  shell.finish()
  detail.finish()
  const roof = batch(root, solid)
  loyolaRoofscape(roof)
  const ridges = roof.finish()
  if (ridges) {
    ridges.visible = false
    ridges.userData.aerialOnly = true
  }
  buildLoyolaGate(T, root, batch, solid, texture, stone)
  const trees = batch(root, foliage)
  for (const [x, z, h, angle] of loyolaTrees())
    plant(trees, x - 1971, z + 446, h, false, angle + 0.37, angle % 2 > 0.8 ? 0x88938f : 0xa7ac9d)
  for (let i = 0; i < 10; i++) {
    const z = 76.26 + i * 0.3,
      x = -101.28 + cos(i) * 0.23,
      h = 1.28 + sin(i * 1.76) * 0.36
    for (const a of [0, 1.57]) {
      const u = sin(a) * 0.44,
        v = cos(a) * 0.44
      uvQuad(
        trees,
        [x - u, 0.03, z - v],
        [x + u, 0.03, z + v],
        [x + u, h, z + v],
        [x - u, h, z - v],
        i % 3 ? 0xc47773 : 0xb39a71,
        0.033,
        0.23,
        0.424,
        0.747
      )
    }
  }
  for (const [x, z, h] of [
    [-97, 78, 11.8],
    [17, -21, 5.3],
    [19, -20, 3.6],
    [38, 3, 5.6],
  ]) {
    plant(trees, x, z, h, true, 0.93)
  }
  const crown = trees.finish()
  // Street foliage uses crossed cards. Hide their edges when looking down.
  if (crown) crown.userData.streetTrees = true
}

function buildLoyolaGate(T, root, batch, solid, texture, stone) {
  const shell = batch(root, solid),
    finish = batch(root, stone)
  const z = 77.6
  const box = (x, d, w, l, y, h, color) => prism(shell, x, z + d, w, l, y, h, color)
  const face = (x, d, y) => [x, y, z + d]
  const tile = (left, right, y, h, x = -100.57) =>
    uvQuad(
      finish,
      face(x, left, y),
      face(x, right, y),
      face(x, right, h),
      face(x, left, h),
      0xffffff,
      0.506,
      0.506,
      0.488,
      0.488
    )
  for (const [d, w, top] of [
    [0, 3.26, 3.97],
    [-8.22, 0.66, 3.97],
    [8.22, 0.66, 3.97],
    [-10.45, 1.1, 3.97],
    [-9.22, 1.38, 3.97],
  ]) {
    const y = d === -9.22 ? 2.49 : 0
    box(-100, d, 1.12, w, y, top, 0xb0afab)
    tile(d - w / 2, d + w / 2, y, top)
  }
  box(-100, 0, 1.23, 22, 3.97, 4.66, 0xb9b9b3)
  tile(-11, 11, 3.97, 4.66, -100.63)
  // The narrow pole by the outbound kerb leans away from the inbound lane.
  for (const sign of [-1, 1]) {
    shell.quad(
      face(-107.1, 1.17, 0),
      face(-107.1 + sign * 0.09, 1.24, 0),
      face(-107.1 + sign * 0.09, 2.29, 6.6),
      face(-107.1, 2.22, 6.6),
      0x46483f
    )
  }
  // Folded steel leaves leave a clear lane on each side of the pier.
  for (const d of [-9.8, -7.86, -1.74, 1.74, 7.86]) {
    const span = d < -9 ? 1.35 : 3.38,
      h = d < -9 ? 2.43 : 3.86
    for (const y of [0.14, h * 0.35, h * 0.56, h])
      box(-100 + span / 2, d, span, 0.09, y - 0.08, y, 0x913e2a)
    if (d < 0 && d > -9) {
      shell.quad(
        face(-100, d, 0.19),
        face(-100 + span, d, 0.19),
        face(-100 + span, d, h * 0.76),
        face(-100, d, h * 0.76),
        0x8f321e
      )
    }
    for (let i = 0; i < 16; i++) {
      const x = -100 + (span * i) / 15
      shell.quad(
        face(x, d, 0.14),
        face(x + 0.064, d, 0.14),
        face(x + 0.064, d, h),
        face(x, d, h),
        0x923c2a
      )
    }
  }
  for (const d of [-8.33, -1.64, 1.64, 8.33]) {
    box(-106, d, 0.12 + 12, 0.18, 0, 0.14, 0xe5b435)
    prism(shell, -64, z + d + 1.91, 72, 0.19, 0, 0.14, 0xd9aa39, 0xffda53, 0.053)
  }
  for (const side of [-1, 1]) {
    box(-91.8, 4.87 * side, 20.6, 0.095, 0.022, 0.027, 0xecece4)
    prism(shell, -55.7, z + side * 4.87 + 1.45, 51.66, 0.093, 0.022, 0.027, 0xc8c6ba, 0xeaeae4, 0.056)
  }
  const sign = texture(1024, 256, (c) => {
    c.fillStyle = '#d1cec5'
    c.fillRect(0, 0, 1024, 64)
    c.fillStyle = '#233349'
    c.font = '900 45px Arial'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.shadowColor = '#172235a8'
    c.shadowBlur = 4
    c.shadowOffsetX = -3
    c.shadowOffsetY = 5
    ;['COLEGIO', 'LOYOLA', 'GUMILLA'].forEach((word, i) => {
      Array.from(word).forEach((char, j) => c.fillText(char, 30 + i * 348 + j * 43, 32))
    })
    c.shadowColor = 'transparent'
    // Dapple on the west end of the lintel, baked once with its lettering.
    c.fillStyle = '#0f182c28'
    for (let i = 0; i < 105; i++) {
      c.beginPath()
      c.ellipse(40 + 201 * sin(i * 72), 31 + 42 * cos(i * 7), 16, 7, i, 0, TAU)
      c.fill()
    }
    c.fillStyle = '#e0e1dd'
    c.fillRect(205, 78, 816, 171)
    c.fillStyle = '#243348'
    c.font = 'bold 76px Georgia'
    c.fillText('LOYOLA', 613, 186)
    c.font = 'italic 26px Georgia'
    c.fillText('ORGULLOSOS DE SER', 613, 126)
    for (const s of [-1, 1]) {
      const cx = 613 + s * 310
      c.fillStyle = '#34496a'
      c.font = 'italic 99px Georgia'
      c.fillText('50', cx, 156)
    }
    c.fillStyle = '#8f231c'
    c.fillRect(262, 93, 700, 5)
    c.translate(98, 76)
    c.fillStyle = '#f3f1e9'
    c.fillRect(-93, 0, 186, 176)
    c.fillStyle = '#525253'
    c.beginPath()
    c.moveTo(-78, 12)
    c.lineTo(-78, 93)
    c.quadraticCurveTo(-78, 137, -8, 169)
    c.lineTo(8, 169)
    c.lineTo(-62, 30)
    c.fill()
    c.strokeStyle = '#232d40'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(-62, 9)
    c.lineTo(62, 9)
    c.lineTo(62, 89)
    c.quadraticCurveTo(62, 119, 0, 157)
    c.quadraticCurveTo(-62, 119, -62, 89)
    c.closePath()
    c.stroke()
    c.clip()
    c.fillStyle = '#b92728'
    for (let i = -61; i < 62; i += 20) c.fillRect(i, 30, 10, 140)
    c.fillStyle = '#1b2737'
    c.font = 'bold 20px Arial'
    c.fillText('LOYOLA', 0, 19)
    c.translate(0, 88)
    c.rotate(Math.PI / 4)
    c.fillStyle = '#eeeeea'
    c.fillRect(-34, -34, 68, 68)
    c.strokeRect(-34, -34, 68, 68)
    c.rotate(-Math.PI / 4)
    c.fillStyle = '#23303b'
    c.font = 'bold 21px Georgia'
    c.fillText('IHS', 0, 0)
  })
  const enamel = batch(root, new T.MeshBasicMaterial({ map: sign, side: T.DoubleSide }))
  const plate = (x, left, right, y, h, u, v, w, t) =>
    uvQuad(
      enamel,
      face(x, left, y),
      face(x, right, y),
      face(x, right, h),
      face(x, left, h),
      0xffffff,
      u,
      v,
      w,
      t
    )
  plate(-100.66, -6.55, 6.55, 3.98, 4.65, 0.002, 0.754, 0.996, 0.242)
  plate(-100.65, -0.88, 0.88, 2.04, 3.96, 0.006, 0.02, 0.18, 0.68)
  // Classroom inscription on the southwest-facing return of the east wing.
  const banner = (r, h) => [(73.83 + r) * courtAxis, h, (73.83 - r) * courtAxis]
  uvQuad(
    enamel,
    banner(18.5, 3.78),
    banner(10.75, 3.78),
    banner(10.75, 5.34),
    banner(18.5, 5.34),
    0xffffff,
    0.202,
    0.033,
    0.79,
    0.65
  )
  shell.finish()
  finish.finish()
  enamel.finish()
}

function paintLoyola(c, ox, oz, size) {
  if (!touches(ox + size / 2, oz + size / 2, [1858, -498, 2060, -348], size / 2)) return
  c.save()
  c.translate(1971, -446)
  c.fillStyle = '#718049'
  c.fillRect(-112, 59, 94, 39)
  c.fillStyle = '#738340'
  c.fillRect(-37, -42, 46, 72)
  c.fillRect(-76, -24, 35, 97)
  c.fillStyle = '#a39a8a'
  c.fillRect(-4, -41, 50, 39)
  c.save()
  c.rotate(-Math.PI / 4)
  c.fillStyle = '#857e78'
  c.fillRect(-27, -12, 83, 88)
  for (let i = -24; i < 55; i += 4)
    for (let j = -12; j < 76; j += 4) {
      c.fillStyle = 'rgba(35,38,49,' + (0.12 + 0.09 * sin(i * 29 + j * 4)) + ')'
      c.fillRect(i, j, 3.88, 3.88)
    }
  c.lineWidth = 0.12
  c.strokeStyle = '#f3e8db88'
  c.beginPath()
  c.arc(23, 51, 5.2, 0, TAU)
  c.stroke()
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#eceae183' : '#ce391c95'
    c.fillRect(23 + cos((i * TAU) / 8) * 5.2, 51 + sin((i * TAU) / 8) * 5.2, 0.44, 0.57)
  }
  // Broad stains on the slabs, authored in court coordinates to survive tile seams.
  for (let i = 0; i < 580; i++) {
    const x = 8 + 28 * sin(71 * i + 0.3),
      y = 51 + 18 * cos(i * 11)
    c.fillStyle = i % 2 ? '#433c3518' : '#faead021'
    c.beginPath()
    c.ellipse(x, y, 0.5 + 0.45 * sin(i), 0.39 + 0.36 * cos(i * 13), i, 0, TAU)
    c.fill()
  }
  c.fillStyle = '#544f4a'
  c.fillRect(-50, 15, 22, 35)
  c.fillStyle = '#eee1cd'
  for (let k = 0; k <= 11; k++) for (const row of [-50, -33]) c.fillRect(row, 15 + k * 3, 5, 0.105)
  c.fillStyle = '#f4ba35'
  c.fillRect(-28.18, 15, 0.18, 35)
  c.fillStyle = '#2225335c'
  c.fillRect(24, 19, 4, 56)
  c.fillRect(-27, 73, 83, 3)
  c.fillRect(42, 17, 10, 58)
  c.fillStyle = '#24232869'
  c.fillRect(24, 18, 4.1, 49)
  c.fillRect(-26, 73, 75, 2)
  // Occlusion along the colonnade. Fades smoothly into the open court.
  const fade = c.createLinearGradient(0, 68, 0, 76)
  fade.addColorStop(0, '#19233100')
  fade.addColorStop(1, '#141b2b8a')
  c.fillStyle = fade
  c.fillRect(-25, 68, 78, 8)
  c.fillStyle = '#17172469'
  c.fillRect(-29, 15, 18, 3)
  c.restore()
  // Loop around the chapel and ease into the two parking rows.
  c.beginPath()
  c.moveTo(-3, -37)
  c.bezierCurveTo(-52, -38, -54, 14, -29, 28)
  c.lineTo(-8, 48)
  for (const [width, colour] of [
    [10, '#d4c6a3'],
    [9.35, '#686461'],
  ]) {
    c.strokeStyle = colour
    c.lineWidth = width
    c.stroke()
  }
  for (const d of [-4.87, 4.87]) {
    c.lineWidth = 6.58
    c.strokeStyle = '#807a78'
    c.beginPath()
    c.moveTo(-112, 77.6 + d)
    c.lineTo(-100, 77.6 + d)
    c.lineTo(-26, 81.4 + d)
    c.lineTo(-13, 81.4 + d)
    c.stroke()
  }
  for (let i = 0; i < 23; i++) {
    const x = -101 + i * 3.7,
      y = 77.6 + (x + 100) * 0.053 + sin(i * 7) * 11
    c.fillStyle = '#172b3b70'
    c.beginPath()
    c.ellipse(x, y, 4 + cos(i), 6 + sin(i), 0.68, 0, TAU)
    c.fill()
    c.fillStyle = '#14222a38'
    for (let k = 0; k < 65; k++) c.fillRect(x + sin(k * 5 + i) * 5, y + cos(k * 1.7) * 5, 0.78, 0.47)
  }
  // The median is only a few texels wide in the distant ground tiles.
  c.fillStyle = '#719040'
  c.fillRect(-112, 76.04, 12, 3.12)
  // Yellow flower heads and wind-blown leaves along the median.
  for (let i = 0; i < 190; i++) {
    const x = -112 + 11 * Math.abs(sin(i * 12.16)),
      z = 77.6 + 1.42 * cos(31 * i)
    c.fillStyle = i % 4 === 0 ? '#d9b437' : '#536725'
    c.fillRect(x, z, 0.072, 0.074)
    c.fillStyle = i % 3 ? '#6e5336' : '#d7a666'
    c.fillRect(x, 75.73 + 0.15 * sin(22 * i), 0.067, 0.06)
  }
  // Shadows across the entrance, including the tree beside the median.
  c.fillStyle = '#111c317d'
  for (let i = 0; i < 96; i++) {
    c.beginPath()
    c.ellipse(-110 + 2 * sin(i * 31), 74 + cos(i * 7) * 3, 0.3 + sin(i) * 0.21, 0.24, i, 0, TAU)
    c.fill()
  }
  c.fillStyle = '#21263870'
  c.beginPath()
  c.moveTo(-111, 68)
  c.lineTo(-109, 72)
  c.lineTo(-106, 76)
  c.lineTo(-105, 76)
  c.lineTo(-108, 72)
  c.closePath()
  c.fill()
  for (let i = 0; i < 440; i++) {
    c.fillStyle = i % 2 ? '#4328194a' : '#bc914479'
    c.fillRect(-112 + ((i * 3.245) % 28), (i % 4 < 2 ? 69.55 : 75.55) + sin(i) * 0.24, 0.13, 0.12)
  }
  c.restore()
}

const loyolaGrove = []
function loyolaTrees() {
  if (loyolaGrove.length) return loyolaGrove
  const put = (x, z, h, angle) => loyolaGrove.push([x + 1971, z - 446, h, angle])
  for (let i = 0; i < 12; i++) {
    const x = -94 + i * 7.4,
      offset = 0.053 * (x + 96)
    for (const z of [65, 89])
      put(
        x + cos(i * 3 + z) * 1.7,
        z + offset + (z === 65 ? -1.2 : 1.3),
        14.1 + sin(i * 7 + z) * 4.4,
        i + z
      )
    if (i % 2 === 1 && i > 2) put(x, 77.55 + offset, 10 + cos(i * 1.7) * 2, i * 0.3)
  }
  for (let i = 2; i < 19; i++) {
    const a = 1.92 + i * 0.15,
      r = 34 + sin(i * 8) * 3
    put(r * cos(a), r * sin(a), 15 + sin(i * 2.7) * 4, i)
  }
  for (const [x, z] of [
    [74, 19],
    [84, 20],
    [62, 4],
    [79, 22],
    [79, 18],
    [-18, 43],
    [-41, 32],
    [-45, 26],
    [-36, 45],
    [-12, 54],
    [-36, 60],
    [-26, 58],
    [13, -55],
    [-49, 47],
    [22, -40],
    [12, -28],
    [28, -26],
    [-23, 17],
    [-38, 10],
    [-52, 5],
    [35, -17],
    [37, -12],
    [45, -9],
    [52, 1],
    [30, -12],
  ]) {
    put(x, z, (x >= 72 ? 11.8 : x > 40 ? 9 : 16) + cos(x) * 3, z)
  }
  return loyolaGrove
}
