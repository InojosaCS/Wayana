// One set of buffers per site for both the walking and aerial cameras.
// Local +z points out from the front elevation. The only new texture used by
// signs is one atlas shared by all sites. All lettering is drawn at startup.
function landmarkTools({ T, campus, batch, solid, districts, texture, foliage }) {
  const labels = [],
    jobs = []
  const signs = new T.MeshBasicMaterial({ side: T.DoubleSide, alphaTest: 0.47, vertexColors: true })
  const water = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  water.map = texture(128, 128, (c) => {
    c.fillStyle = '#cddde3'
    c.fillRect(0, 0, 128, 128)
    for (let n = 0; n < 680; n++) {
      c.fillStyle = ['#fcfffe', '#ffffff', '#a2bbc3', '#eff3ee'][n % 4]
      const y = (n * 23.34) % 128
      for (const dy of [y, y - 128]) c.fillRect(64 + 63 * sin(n * 8.1), dy, 1 + (n % 3), 3 + (n % 13))
    }
  })
  water.map.wrapS = water.map.wrapT = T.RepeatWrapping
  // Two transparent batches for windblown spray, one per waterfall.
  const mist = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
  mist.forceSinglePass = true
  mist.map = texture(128, 128, (c) => {
    const rand = (n) => 0.5 + 0.5 * sin(n * 57 + 8 * sin(n))
    for (let i = 0; i < 155; i++) {
      const x = 64 + (rand(i) - 0.5) * 87,
        y = 64 + (rand(i * 1.9) - 0.5) * 72
      const radius = 10 + rand(i * 0.13) * 12
      const g = c.createRadialGradient(x, y, 0, x, y, radius)
      g.addColorStop(0, 'rgba(234,242,248,.18)')
      g.addColorStop(1, 'rgba(239,248,255,0)')
      c.fillStyle = g
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
  })
  function site(id, x, z, yaw = 0, radius = 64) {
    const g = campus(x, z)
    g.name = landmarkLinks.get('#pzo-' + id)[0]
    g.rotation.y = yaw
    g.userData.siteRadius = radius
    districts.push(g)
    const d = batch(g, solid),
      paint = batch(g, signs),
      trees = batch(g, foliage),
      flow = batch(g, water),
      spray = batch(g, mist)
    jobs.push(() => {
      d.finish()
      for (const mesh of [paint.finish(), trees.finish()]) if (mesh) mesh.userData.closeDetail = true
      spray.finish()
      const plume = flow.finish()
      if (plume) plume.userData.cascade = true
    })
    function box(x, z, w, l, b, t, c, roof = c, a = 0) {
      prism(d, x, z, w, l, b, t, c, roof, a)
    }
    function flat(x, z, w, l, y, c) {
      d.quad(
        [x - w / 2, y, z - l / 2],
        [x + w / 2, y, z - l / 2],
        [x + w / 2, y, z + l / 2],
        [x - w / 2, y, z + l / 2],
        c
      )
    }
    function face(x, z, w, b, t, c) {
      d.quad([x - w / 2, b, z], [x + w / 2, b, z], [x + w / 2, t, z], [x - w / 2, t, z], c)
    }
    function windows(x, z, w, b, t, c, cols, rows) {
      uvQuad(
        d,
        [x - w / 2, b, z],
        [x + w / 2, b, z],
        [x + w / 2, t, z],
        [x - w / 2, t, z],
        c,
        -768.01,
        0.003,
        -cols + 0.02,
        rows - 0.006
      )
    }
    function band(x, z, r, b, R, t, c, n = 20) {
      const p = (i, h, a) => [x + sin((i * TAU) / n) * a, h, z + cos((i * TAU) / n) * a]
      for (let i = 0; i < n; i++) {
        if (!R) d.tri(p(i, b, r), p(i + 1, b, r), [x, t, z], c)
        else d.quad(p(i, b, r), p(i + 1, b, r), p(i + 1, t, R), p(i, t, R), c)
      }
    }
    function bar(a, b, r, c) {
      const [x, y, z] = a,
        [u, v, w] = b
      const l = hyp(u - x, w - z)
      const dx = l ? ((w - z) * r) / l : r,
        dz = l ? ((x - u) * r) / l : 0
      d.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [u + dx, v, w + dz], [u - dx, v, w - dz], c)
      d.quad([x, y - r, z - r], [x, y + r, z + r], [u, v + r, w + r], [u, v - r, w - r], c)
    }
    function label(text, x, y, z, w, h, bg, fg = '#fff', font = 'bold', glow = false) {
      const i = labels.push({ text, bg, fg, font, glow }) - 1
      if (i >= 32) throw Error('Frontage atlas full')
      uvQuad(
        paint,
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
        0xffffff,
        (i % 2) * 0.5 + 0.002,
        1 - (1 + Math.floor(i / 2)) / 16 + 0.002,
        0.496,
        0.0585
      )
    }
    function tree(x, z, h, palm = false) {
      plant(trees, x, z, h, palm, sin(x * 7 + z) * 0.6)
    }
    return { d, flow, spray, box, flat, face, windows, band, bar, label, tree }
  }
  function finish() {
    signs.map = texture(1024, 1024, (c) => {
      labels.forEach(({ text, bg, fg, font, glow }, i) => {
        c.save()
        c.translate(512 * (i % 2), 64 * Math.floor(i / 2))
        c.beginPath()
        c.rect(2, 2, 508, 60)
        c.clip()
        if (bg) {
          c.fillStyle = bg
          c.fillRect(0, 0, 512, 64)
        }
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = font + ' 45px Arial'
        c.translate(256, 0)
        c.scale(Math.min(3, 468 / c.measureText(text).width), 1)
        c.translate(-256, 0)
        if (glow) {
          c.shadowColor = 'white'
          c.shadowBlur = 9
          c.strokeStyle = '#fff'
          c.lineWidth = 4
          c.strokeText(text, 256, 34, 488)
        }
        c.fillStyle = fg
        c.fillText(text, 256, 34, 488)
        c.restore()
      })
    })
    jobs.forEach((fn) => fn())
  }
  return { site, finish }
}

function buildPublicSpaces({ site }) {
  // A sheet over a lip follows a parabolic cross section. V follows the
  // arc length, so flowing foam accelerates toward the plunge pool.
  function falls(id, x, z, yaw, span, rise) {
    const { d, flow, spray, tree, flat } = site(id, x, z, yaw, 128)
    const noise = (i) => 0.5 + 0.5 * sin(i * 37.61 + sin(i * 4.3) * 11)
    function rock(x, z, size, h, seed) {
      const p = (i, f) => [
        x + cos((i * TAU) / 7) * size * f,
        h * (1 - f * 0.68 + 0.11 * sin(seed + i * 4)),
        z + sin((i * TAU) / 7) * size * f * 0.75,
      ]
      for (let i = 0; i < 7; i++) {
        const a = p(i, 1),
          b = p(i + 1, 1),
          c = p(i, 0.54),
          e = p(i + 1, 0.54)
        d.quad([a[0], -0.3, a[2]], [b[0], -0.3, b[2]], b, a, 0x332e29)
        d.quad(a, b, e, c, [0x423832, 0x625950, 0x50463c][(i + seed) % 3])
        d.tri(c, e, [x, h, z], 0x5a4c40)
      }
    }
    const isWide = id === 0
    flat(0, -6, span + 17, 38, 0.068, 0x305059)
    // A dark, broken lip and downstream shoals give the rapids a scale.
    if (!isWide) {
      // The landing is on a mapped bank. Extend the shallow pool to the
      // boulders and keep the path behind the camera dry.
      flat(0, 13, 48, 26, 0.094, 0x304b58)
      for (let j = 0; j < 92; j++)
        flat(
          41 * (noise(j) - 0.5),
          12 + noise(j * 7) * 13,
          noise(j * 12) * 1.93,
          0.061,
          0.098,
          0x738f9a
        )
    }
    for (let i = 0; i < 23; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const u = side * (6 + noise(4 * i) * 14)
      rock(
        u,
        (isWide ? 28 : 16) + noise(i) * 7,
        1.3 + noise(i + 1) * 1.6,
        0.28 + noise(i + 0.6) * 0.85,
        i
      )
    }
    for (let j = 0; j < 31; j++) {
      const x = (j / 31 - 0.5) * span,
        z = (isWide ? 11 : 9) + 4 * noise(j)
      const h = rise * (0.18 + 0.74 * noise(7 * j)),
        r = 3 + 3 * noise(j * 4)
      spray.quad([x - r, -h * 0.56, z], [x + r, -h * 0.56, z], [x + r, h, z], [x - r, h, z], 0xeef8ff)
      spray.quad(
        [x - r, 0.16, z - r],
        [x + r, 0.16, z - r],
        [x + r, 0.16, z + r],
        [x - r, 0.16, z + r],
        0xdbe7ec
      )
    }
    for (let i = 0; i < 90; i++) {
      const u = (i / 90 - 0.5) * span,
        l = span / 90
      const h = rise * (0.97 + 0.055 * sin(i * 0.16) + 0.04 * noise(i)),
        start = 2.3 * sin(i * 0.23) + noise(i) * 0.91
      rock(u, start, l * 1.63, h * 1.09, i)
      if ((!isWide && (i % 27 < 6 || i > 81)) || i < 3 || i > 86) {
        rock(u, start + 1, l * 2, h * 1.26, i)
        continue
      }
      const drop = (k, j) => [
        u + (j - 0.28) * l * (1 + k * 0.032) + 0.24 * sin(i + k),
        h * (1 - (k / 6) ** 2) + 0.18 + 0.21 * sin(k * 5 + i),
        start + k * h * ((isWide ? 0.11 : 0.26) + 0.077 * noise(i * 0.33)),
      ]
      if (i % 4 === 0) rock(u, 3.19 + noise(i * 0.13) * 5, l * 1.45, h * (isWide ? 0.48 : 0.81), i)
      for (let k = 0; k < 6; k++) {
        const v = (t) => ((t * 0.048 + t * t * 0.012) * h) / 6 + noise(i)
        uvQuad(
          flow,
          drop(k, 0),
          drop(k, 1.32),
          drop(k + 1, 1.32),
          drop(k + 1, 0),
          k < 2
            ? 0x84999d
            : [0xf4f7fc, 0xa2adb7, 0xb9c8cd, 0xffffff, 0xe7e9eb, 0x889aad][
                Math.floor(noise(i * 0.7) * 5.99)
              ],
          noise(i),
          v(k),
          0.14,
          v(k + 1) - v(k)
        )
      }
      for (let j = 0; j < 5; j++) {
        const r = noise(i * 5 + j),
          z = start + h * ((isWide ? 0.91 : 1.6) + r * 0.89)
        flat(
          u,
          z,
          l * (1.4 + r),
          0.23 + noise(j) * 0.42,
          0.13 + j * 0.012,
          j % 2 ? 0xe1ece9 : 0x96b9c2
        )
        flow.tri(
          [u - l, 0.1, z],
          [u + l, 0.1, z],
          [u, 0.23 + noise(i + j) * 0.47, z - 0.7],
          0xdce7e5,
          [0, 0],
          [0.45, 0],
          [0.24, 0.4]
        )
      }
    }
    for (let j = 0; j < 91; j++) {
      const x = (noise(j * 0.72) - 0.5) * (isWide ? 63 : 35)
      const z = (isWide ? 19 : 13) + noise(j * 0.81) * (isWide ? 20 : 12)
      flat(
        x,
        z,
        0.26 + noise(j * 1.86) * 3.14,
        0.036 + (j % 3) * 0.04,
        0.162 + j * 0.0003,
        j % 4 === 0 ? 0xdee5dd : 0x74949e
      )
      if (isWide && x < -9) rock(x, z, 1.14 + noise(j) * 2, 0.43 + noise(j * 17) * 1.41, j)
    }
    for (let i = 0; i < 37; i++) {
      const u = span * (i / 36 - 0.5)
      rock(u, -9, 5, rise * (1 + noise(i) * 0.6), i)
      tree(u, -11 - noise(i) * 7, rise + 4 + 6 * noise(i * 7))
      if (i % 5 === 0) rock(u, 8 + noise(i) * 8, 2.84, 1.53, i)
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 19; i++) {
        const u = side * (span * 0.49 + noise(i) * 9),
          z = i * 1.85 - 9
        rock(u, z, 4, 2 + noise(i) * 4, i)
        tree(u, z, 9 + 9 * noise(i * 3))
      }
  }
  falls(0, 5646, -1544, 1.966, 97, 8.2)
  falls(2, 3627, -1429, -1.96, 71, 4.6)
  {
    const { tree, bar, d, box, label } = site(3, 2998, 186, 2.16)
    // Loefling's overgrown wire enclosures.
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.8
      d.pole(x, 0, 0, 0.055, 3.48, 0x746d51)
      bar([x, 3.46, 0], [x, 4.25, 0.68], 0.045, 0x827564)
      tree(x, -6, 10 + 4 * cos(i * 6.8))
      tree(x, 1.3 + sin(i * 7), 1.8 + 0.6 * sin(i))
      tree(x, 6, 1 + cos(i * 5) * 0.5)
      for (let j = 0; j < 4; j++) {
        bar([x + j * 0.7, 0.12, 0], [x + (j + 1) * 0.7, 3.46, 0], 0.012, 0x787969)
        bar([x + j * 0.7, 3.46, 0], [x + (j + 1) * 0.7, 0.12, 0], 0.012, 0x787969)
      }
    }
    for (let j = 0; j < 3; j++)
      box(0, 0.31 * j, 67.2, 0.043, 3.41 + 0.36 * j, 3.46 + 0.36 * j, 0x8e8a7e)
    for (const x of [-12, -8, 9, 13]) tree(x, 7, 17)
    for (let i = -12; i <= 12; i++) {
      box(i * 2.8, 0, 0.09, 0.093, 0, 3.55, 0x907f65)
      for (let j = 1; j < 11; j++) box(i * 2.8, 0, 2.8, 0.034, j * 0.28, j * 0.28 + 0.024, 0x997f67)
    }
    label('PARQUE LOEFLING', 0, 2.8, 0.1, 4, 0.88, '#dad7c9', '#422d1c')
  }
  {
    const { d, box, face, label, flat, windows } = site(4, 6607.5, -1037.35, 2.929)
    flat(0, 10, 53, 23, 0.075, 0xab9780)
    for (let i = -7; i <= 7; i++) flat(i * 3, 10, 0.065, 23, 0.081, 0x766759)
    box(0, 1.27, 38, 2.5, 0, 10.5, 0x963931)
    box(0, 2.4, 16, 1.4, 0, 4.3, 0x342f31)
    windows(0, 3.12, 14, 0, 3.9, 0x253135, 9, 2)
    box(0, 3.26, 17, 3.12, 4.05, 4.29, 0x827568)
    face(0, 2.56, 4.2, 4.25, 10.6, 0x221e1b)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) box(s * (2.5 + i * 3.46), 2.57, 0.065, 0.08, 4.33, 10.5, 0xae6755)
      box(s * 2.14, 2.64, 0.85, 0.3, 4.3, 10, 0xe3ded1)
      box(s * 12, 3.82, 14, 0.33, 0, 0.91, 0xb3a389)
    }
    box(0, 8.8, 39, 0.49, 0, 1.04, 0xb7aa99)
    label('ECOMUSEO   DEL   CARONÍ', 3, 0.61, 9.08, 15, 1, null, '#554838', '500')
  }

  {
    const { d, box, flat, tree, band } = site(13, -50, 54, -2.69, 56)
    flat(0, 0, 45, 40, 0.075, 0xc89c7f)
    for (const s of [-1, 1]) {
      box(s * 5, 9, 4.85, 2.72, 0.1, 0.36, 0x814333, 0x6a813e)
      for (let j = -8; j < 8; j++)
        box(
          s * 5 + j * 0.27,
          9 + sin(j) * 0.78,
          0.27,
          0.31,
          0.36,
          0.6,
          [0x7f3648, 0x924997, 0x658328][(j + 9) % 3]
        )
    }
    for (let i = -12; i <= 12; i++) flat(i * 1.75, 0, 0.048, 40, 0.081, 0xa48066)
    for (const x of [-15, 15])
      for (let k = -2; k <= 2; k++) {
        const z = k * 7.4
        box(x, z, 5.3, 4.8, 0.08, 0.37, 0x8a634e, 0x608148)
        tree(x, z, 10.6 + 1.3 * k, k % 2 === 0)
        for (let j = 0; j < 3; j++) box(x * 0.764, z + 0.16 * j, 2.43, 0.14, 0.36, 0.53, 0x95573a)
        for (const s of [-1, 1]) box(x * 0.764 + s, z + 0.14, 0.085, 0.57, 0.08, 0.43, 0x363132)
      }
    band(0, -3, 7, 0.1, 6, 0.45, 0xbfa386, 32)
    band(0, -3, 6, 0.45, 0, 0.45, 0x98785c, 32)
    const star = (x, z, r) => {
      box(x, z, 2 * r, 1.29 * r, 0.09, 0.34, 0x846957, 0x674837)
      for (let i = 0; i < 15; i++) {
        const h = 0.44 + 0.13 * cos(i * 2.96)
        band(
          x + r * 0.67 * cos(i * 2),
          z + r * 0.4 * sin(i * 2),
          r * 0.21,
          0.29,
          0,
          h + 0.37,
          0x857259,
          6
        )
      }
      for (const s of [-1, 1]) d.pole(x + s * r * 0.54, 0.3, z, 0.042, r, 0x9c9da0)
      const point = (i) => [
        x + r * (i % 2 ? 0.43 : 1) * sin((i * Math.PI) / 5),
        r * 1.06 + 0.5 + r * (i % 2 ? 0.43 : 1) * cos((i * Math.PI) / 5),
        z,
      ]
      for (let i = 0; i < 10; i++) {
        const a = point(i),
          b = point(i + 1)
        for (const s of [-1, 1])
          d.tri(
            a,
            b,
            [x, r * 1.06 + 0.5, z + s * 0.34 * r],
            [0xb3bfca, 0xe6ebf2, 0x8c9ba6, 0xcad5dd][i % 4]
          )
      }
    }
    star(0, 9, 2.85)
    for (let j = 0; j < 6; j++) star(9 * cos((j * TAU) / 6), -4 + 6 * sin((j * TAU) / 6), 1.2)
  }
  {
    const { d, box, band, tree, flat, label } = site(14, -844, 338, 0.345, 85)
    flat(0, 37, 12, 53, 0.119, 0xdbc8b8)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 8; j++) tree(s * 9.8, 20 + j * 5.33, 9.6 + (j % 2), true)
      for (let j = 0; j < 4; j++) {
        flat(s * 8.8, 25 + j * 11, 6, 10, 0.142, 0x578b38)
        flat(s * 4.5, 25 + j * 11, 3.9, 0.13, 0.153, 0x90725c)
      }
      for (let i = 0; i < 3; i++) {
        const a = 0.43 + i * 0.57
        for (const j of [-1, 1]) {
          box(s * (22 * sin(a) + j * 2.3), 22 * cos(a), 0.74, 5.3, 0, 0.63, 0x4b6216)
          box(s * 22 * sin(a), 22 * cos(a) + j * 2.5, 4.97, 0.66, 0, 0.63, 0x4b7428)
        }
        d.pole(s * 10 * sin(a), 1, 10 * cos(a), 0.16, 5.5, 0xa8a6a2)
      }
    }
    for (let j = 0; j < 4; j++)
      band(0, 0, 17 - j * 0.49, 0.1 + j * 0.23, 16.6 - j * 0.49, 0.35 + j * 0.23, 0xc8bcaa, 48)
    for (let i = 0; i < 10; i++) flat(0, i * 4.9 + 18, 14, 0.18, 0.085, 0x928a77)
    band(0, 0, 17, 0.1, 15, 1.02, 0xb69d87, 48)
    band(0, 0, 15, 1.02, 0, 1.02, 0xddd1bc, 48)
    for (const r of [4.3, 11.5, 14.7]) band(0, 0, r, 1.04, r - 0.51, 1.04, 0x575355, 48)
    band(0, 0, 4.1, 1.08, 0, 1.08, 0x267d90)
    box(0, 0, 2.68, 2.68, 1, 10, 0xe1d9c1)
    box(0, 0, 3.63, 3.63, 9.76, 10.16, 0xb99f6b)
    box(0, 0, 1.6, 1.6, 10.16, 13.4, 0x92563c)
    band(0, 0, 1.56, 13.4, 0, 14.83, 0xcd903f, 8)
    label('C V G', 0, 6, 1.36, 2.4, 1.28, '#ede2ca', '#635649')
    for (const s of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const angle = 0.32 + j * 0.159,
          x = s * 34 * sin(angle),
          z = 34 * cos(angle)
        band(x, z, 2.35, 0.08, 2.19, 0.33, 0xc0b29b, 12)
        band(x, z, 2.18, 0.34, 0, 0.34, 0x83c8e1, 12)
        tree(s * 41 * sin(angle), 41 * cos(angle), 6 + (j % 3), true)
        d.pole(x * 1.12, 0.11, z * 1.12, 0.062, 4.8, 0x695e59)
      }
      for (let i = 0; i < 3; i++) {
        const a = s * (0.3 + i * 0.45)
        box(20 * cos(a) * s, 20 * sin(a), 6.34, 7.8, 0, 0.37, 0xccb093, 0xf0d8bc, a)
        for (let j = -1; j <= 1; j++)
          box(
            (20 + j * 1.66) * cos(a) * s,
            (20 + j * 1.66) * sin(a),
            0.92,
            6.7,
            0.37,
            0.82,
            0x995047,
            0xbd7d5c,
            a
          )
      }
    }
  }
  {
    const { band, tree, bar, d } = site(26, -5078, 1868, 1.31)
    for (let i = 0; i < 48; i++) {
      const p = (k, y, r) => [r * cos((k * TAU) / 48), y, r * sin((k * TAU) / 48)]
      for (const r of [16, 19]) {
        d.quad(
          p(i, 0.18, r),
          p(i + 1, 0.18, r),
          p(i + 1, 0.65, r),
          p(i, 0.65, r),
          i % 2 ? 0xb73329 : 0xf1e6d7
        )
        if (i % 4 === 0) tree(p(i, 0, 14)[0], p(i, 0, 14)[2], 2.8)
      }
      if (i % 4 === 0) {
        bar(p(i, 0, 9), p(i, 9, 9), 0.076, 0x373a36)
        bar(p(i, 9, 9), [0, 14.6, 0], 0.085, 0x656565)
        bar(p(i, 9, 9), p(i + 4, 9, 9), 0.07, 0x403f3d)
        bar(p(i, 2, 16), [0, 14.6, 0], 0.041, 0x727167)
      }
    }
    band(0, 0, 11, 0.13, 0, 0.13, 0x94a26d, 36)
    d.pole(0, 14.5, 0, 0.22, 1.78, 0xbe9226)
  }
}
