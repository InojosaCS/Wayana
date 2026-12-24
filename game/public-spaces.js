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
  // A small, tileable foam map. Turbulence is baked once on the CPU. Only the
  // V offset moves each frame, with the mesh UVs encoding local flow speed.
  const rapids = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  rapids.map = texture(128, 128, (c) => {
    const pixels = c.createImageData(128, 128)
    const values = new Float32Array(128 * 128)
    for (let n = 0; n < values.length; n++)
      values[n] = 0.5 + 0.5 * sin(n * 57.37 + 17 * sin(n * 0.21))
    function octave(u, v, n) {
      const x = Math.floor(u),
        y = Math.floor(v)
      const p = (a, b) => values[(a & (n - 1)) + 128 * (b & (n - 1))]
      const blend = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t)
      return blend(
        blend(p(x, y), p(x + 1, y), u - x),
        blend(p(x, y + 1), p(x + 1, y + 1), u - x),
        v - y
      )
    }
    for (let i = 0; i < values.length; i++) {
      const x = (i % 128) / 128,
        y = (i >> 7) / 128
      const a = octave(8 * x, 8 * y, 8),
        u = x + a * 0.086
      const b =
        0.23 * a +
        0.32 * octave(16 * u, 16 * y, 16) +
        0.25 * octave(32 * u, 32 * y, 32) +
        0.2 * values[i]
      const v = 104 + 201 * b
      pixels.data.set([v, v + 6, v + 10, 255], i * 4)
    }
    c.putImageData(pixels, 0, 0)
  })
  rapids.map.wrapS = rapids.map.wrapT = T.RepeatWrapping
  // U above 64 marks a Cachamay outflow strip. Its fractional coordinate
  // runs across the current. The blue vertex channel carries foam density.
  // Use the same animated noise as the upstream sheet, including mipmaps.
  rapids.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      if(vMapUv.x>64.) {
        float depth = vColor.b;
        vec3 sampleFoam = sampledDiffuseColor.rgb;
        float turbulent=smoothstep(.48,.75,sampleFoam.r*.58+depth*.76);
        vec3 river=vec3(.066,.115,.162);
        diffuseColor.rgb=sampleFoam*mix(river,vec3(1.12),turbulent);
      }`
    )
  }
  // Poured concrete and weathered stone share one coarse grain pattern.
  // Stretch V on concrete to suggest mineral streaks down the formwork.
  const grain = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  grain.map = texture(256, 256, (c) => {
    const pixels = c.createImageData(256, 256)
    let seed = 3071
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    const field = new Float32Array(256 * 256)
    for (let n = 4; n <= 256; n *= 2) {
      const values = Float32Array.from({ length: n * n }, () => rand() - 0.5)
      const at = (x, y) => values[(x & (n - 1)) + n * (y & (n - 1))]
      for (let y = 0; y < 256; y++) {
        const v = (y * n) / 256,
          j = Math.floor(v),
          t = v - j
        for (let x = 0; x < 256; x++) {
          const u = (x * n) / 256,
            i = Math.floor(u),
            s = u - i
          const p = (1 - s) * at(i, j) + s * at(i + 1, j),
            q = (1 - s) * at(i, j + 1) + s * at(i + 1, j + 1)
          field[y * 256 + x] += (1 - t) * p + t * q
        }
      }
    }
    for (let i = 0; i < field.length; i++) {
      const lum = 199 + 43 * field[i]
      pixels.data.set([lum + 3, lum, lum - 3, 255], i * 4)
    }
    c.putImageData(pixels, 0, 0)
  })
  grain.map.wrapS = grain.map.wrapT = T.RepeatWrapping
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
      stoneSurface = id === 2 || id === 70 ? batch(g, grain) : null,
      paint = batch(g, signs),
      trees = batch(g, foliage),
      flow = batch(g, id === 0 || id === 2 ? rapids : water),
      spray = batch(g, mist)
    jobs.push(() => {
      d.finish()
      stoneSurface?.finish()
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
    function label(
      text,
      x,
      y,
      z,
      w,
      h,
      bg,
      fg = '#fff',
      font = 'bold',
      glow = false,
      vertical = false
    ) {
      const i = labels.push({ text, bg, fg, font, glow }) - 1
      if (i >= 64) throw Error('Frontage atlas full')
      const corners = [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ]
      if (vertical) corners.push(corners.shift())
      uvQuad(
        paint,
        ...corners,
        0xffffff,
        (i % 2) * 0.5 + 0.002,
        1 - (1 + Math.floor(i / 2)) / 32 + 0.001,
        0.496,
        0.02925
      )
    }
    function tree(x, z, h, palm = false) {
      plant(trees, x, z, h, palm, sin(x * 7 + z) * 0.6)
    }
    // Short shrubs use the crown of the existing broadleaf texture.
    // The clipping plane is the soil, so no short upright trunks show.
    function scrub(x, z, h, tint = 0x9da974) {
      for (const angle of [sin(x * 3.6 + z), sin(x * 3.6 + z) + Math.PI / 2]) {
        const dx = h * cos(angle) * 0.89,
          dz = h * sin(angle) * 0.89
        uvQuad(
          trees,
          [x - dx, -0.07, z - dz],
          [x + dx, -0.07, z + dz],
          [x + dx, h, z + dz],
          [x - dx, h, z - dz],
          tint,
          0.004,
          0.422,
          0.492,
          0.572
        )
      }
    }
    return { d, stoneSurface, flow, spray, box, flat, face, windows, band, bar, label, tree, scrub }
  }
  function finish() {
    signs.map = texture(1024, 2048, (c) => {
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
    const { d, stoneSurface, flow, spray, tree, scrub } = site(id, x, z, yaw, 128)
    const wide = id === 0
    const noise = (i) => 0.5 + 0.5 * sin(i * 37.61 + sin(i * 4.3) * 11)
    // Rounded shelves, with irregular profiles shared by the cap and skirts.
    function rock(x, z, r, h, seed) {
      const point = (k, t) => {
        const a = (k * TAU) / 7 + 0.24 * seed
        const size = t * r * (0.86 + 0.28 * noise(seed + (k % 7)))
        return [
          x + cos(a) * size,
          h * (t > 0.8 ? -0.16 : 0.68 + 0.28 * noise((k % 7) + seed * 3)),
          z + sin(a) * size * 0.74,
        ]
      }
      for (let k = 0; k < 7; k++) {
        const p = point(k, 0.7),
          q = point(k + 1, 0.7)
        if (wide) {
          d.quad(point(k, 1), point(k + 1, 1), q, p, [0x292a2b, 0x373532, 0x423c33][(k + seed) % 3])
          d.tri(p, q, [x, h, z], [0x414145, 0x4f4d4a, 0x383635][(k + seed) % 3])
        } else {
          const a = point(k, 1),
            b = point(k + 1, 1),
            peak = [x, h, z]
          const uv = ([u, y, v]) => [u * 0.38, y * 0.43 + v * 0.23]
          const tint = [0x393639, 0x423e3c, 0x413e3e][(k + seed) % 3]
          stoneSurface.tri(a, b, q, tint, uv(a), uv(b), uv(q))
          stoneSurface.tri(a, q, p, tint, uv(a), uv(q), uv(p))
          stoneSurface.tri(p, q, peak, 0x646267, uv(p), uv(q), uv(peak))
        }
      }
    }
    const depth = wide ? 50 : 29
    const width = span * 0.57
    uvQuad(
      flow,
      [-width, 0.102, 0],
      [width, 0.102, 0],
      [width * 0.66, 0.102, depth],
      [-width * 0.66, 0.102, depth],
      wide ? 0x617789 : 0x455c70,
      0,
      0,
      3,
      9
    )
    const broken = (f) =>
      !wide && ((f > 0.257 && f < 0.31) || (f > 0.531 && f < 0.635) || (f > 0.738 && f < 0.82))
    // Adjacent strips share positions exactly. The smaller Cachamay drop
    // breaks into channels separated by dark, sloping outcrops.
    const count = 120
    function section(j, k) {
      const f = j / count,
        t = k / 8,
        u = (f - 0.5) * span
      const lip = rise * (1 + (wide ? 0.029 : 0.068) * sin(f * 32) + 0.033 * noise(j))
      const run = rise * (wide ? 0.91 : 2.26) * (1 + 0.23 * sin(f * 24) + 0.2 * noise(j))
      const start = 1.73 * sin(14 * f) + 0.92 * sin(38 * f)
      return [
        u + 0.18 * sin(2 * k + j * 0.35),
        lip * (1 - t * t) + 0.42 * noise(k * 82 + j) - 0.18 * t,
        start + run * t,
      ]
    }
    for (let i = 0; i < count; i++) {
      const f = i / count,
        u = (f - 0.5) * span
      const [, , base] = section(i, 8)
      if (broken(f) || i < 3 || i > 116) {
        rock(u, 1, 2.3, rise * (0.89 + 0.1 * noise(i)), i)
        rock(u, 4.3, 2.7, rise * (0.64 + 0.21 * noise(i * 3)), i + 2)
        rock(u, 7.4, 2.65, rise * (0.26 + 0.19 * noise(i * 9)), i + 3)
        if (i % 5 === 0) tree(u, 2, 5.8)
        if (!wide) {
          rock(
            u + sin(i * 7) * 2.83,
            6.33 + noise(i * 41) * 3.42,
            1.3 + noise(i * 7) * 1.4,
            1.03 + noise(i) * 1.51,
            i + 3
          )
          rock(
            u + sin(i * 31) * 2.83,
            3.9 + noise(i * 4) * 1.42,
            0.88 + noise(i) * 1.4,
            3.11 + noise(i * 7) * 1.42,
            i + 5
          )
        }
        continue
      }
      for (let k = 0; k < 8; k++) {
        const v = (t) => 0.071 * t + 0.009 * t * t
        const tint = k < 2 ? 0xe0e8e6 : k === 2 || k > 6 ? 0xffffff : wide ? 0xc3cfd7 : 0xf5f1e9
        uvQuad(
          flow,
          section(i, k),
          section(i + 1, k),
          section(i + 1, k + 1),
          section(i, k + 1),
          tint,
          i * 0.098,
          v(k),
          0.098,
          v(k + 1) - v(k)
        )
      }
      if (!wide) {
        // Continue each strip from the actual toe, even where a boulder
        // cuts the surface. A curved, broken leading edge meets the river.
        const vertex = (j, k) => {
          const [x, , z] = section(j, 8)
          const t = k / 6
          return [
            x + 0.24 * sin(j * 0.4 + k * 0.8),
            0.13 + 0.14 * (1 - t) * noise(j + k),
            (z - 1.35) * (1 - t) + t * (17.7 + 0.42 * sin(j * 0.51)),
          ]
        }
        for (let k = 0; k < 6; k++) {
          const tint = [0xffffff, 0xfdfdec, 0xf2f2c8, 0xf0f0a2, 0xe3e37a, 0xe0e02f][k]
          const a = vertex(i, k),
            b = vertex(i + 1, k),
            c = vertex(i + 1, k + 1),
            d = vertex(i, k + 1)
          const uv = ([x, , z]) => [70 + x * 0.097, z * 0.32]
          flow.tri(a, b, c, tint, uv(a), uv(b), uv(c))
          flow.tri(a, c, d, tint, uv(a), uv(c), uv(d))
        }
      }
      const radius = 1.34 + 1.17 * noise(i * 41)
      if (i % 3 === 0) {
        const h = rise * (wide ? 0.3 : 0.14) * (1 + 0.61 * noise(i * 31))
        const z = base + 1.4
        spray.quad(
          [u - radius, -h, z],
          [u + radius, -h, z],
          [u + radius, 1.6 * h, z],
          [u - radius, 1.6 * h, z],
          0xf7fcfd
        )
      }
      // Lay the same feathered spray over the water below each run.
      // This hides hard polygon edges without another material or pass.
      if (!wide && i % 2 === 0) {
        const x = u + sin(i) * 0.72
        for (let j = 0; j < 2; j++) {
          const z = base + 0.85 + j * 1.37,
            y = 0.137 + 0.019 * noise(i + j)
          const r = radius * (0.68 + 0.37 * noise(i + j * 17))
          spray.quad(
            [x - r, y, z - 1.6],
            [x + r, y, z - 1.6],
            [x + r, y, z + 1.6],
            [x - r, y, z + 1.6],
            0xffffff
          )
        }
      }
      if (wide)
        for (let k = 0; k < 4; k++) {
          const z = base + noise(i + k * 37) * (wide ? 5.2 : 1.8)
          const h = 0.114 + 0.073 * noise(5 * i + k)
          uvQuad(
            flow,
            [u - radius, 0.11, z],
            [u + radius, 0.11, z],
            [u + 0.54, h, z + 0.75],
            [u - 0.51, h, z + 0.75],
            k % 2 ? 0xe4edec : 0xffffff,
            f * 8,
            k * 0.11,
            0.37,
            0.24
          )
        }
    }
    // Glints and foam follow the direction of the current below the lip.
    for (let i = 0; i < 420; i++) {
      const u = (noise(i) - 0.5) * width * 1.33,
        z = 11 + noise(i * 7 + 6) * (depth - 11)
      const radius = 0.16 + noise(i * 0.47) * (wide ? 1.47 : 0.62)
      flow.tri(
        [u - radius, 0.132, z],
        [u + radius, 0.132, z],
        [u, 0.177, z + 0.18 * noise(i * 8)],
        i % 4 ? 0xadc0c7 : 0xfafdfb,
        [0, 0],
        [0.41, 0.1],
        [0.21, 0.37]
      )
    }
    for (let j = 0; j < 65; j++) {
      if (wide) {
        const z = 21 + noise(j) * 23
        rock(
          -7 - (44 - z) * 0.4 - noise(j * 8.36) * 12,
          z,
          0.58 + noise(j * 4) * 2.22,
          0.22 + noise(j * 4.56) * 0.86,
          j
        )
      } else if (j % 4 === 0)
        rock(
          6 + noise(j) * 6,
          9 + noise(j * 3.71) * 4,
          0.7 + noise(j * 3) * 1.17,
          0.37 + noise(j * 2.8),
          j
        )
    }
    for (let i = 0; i < 39; i++) {
      const u = span * (i / 38 - 0.5)
      rock(u, -4, 5, rise * (0.82 + noise(i) * 0.15), i)
      tree(u, -9 - noise(i) * 12, rise + 2 + noise(i * 4) * (wide ? 7 : 3))
      if (i % 2 === 0) tree(u, -26 - noise(i) * 9, rise + 5 + noise(i * 6) * (wide ? 7 : 4))
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 14; i++) {
        const u = s * (span * 0.492 + noise(i) * 6),
          z = i * 1.72 - 7
        rock(u, z, 4, 2 + noise(i) * 4, i)
        tree(u, z, 9 + 9 * noise(i * 3))
      }
    if (wide) {
      for (let i = 0; i < 69; i++) {
        const x = -9 + noise(i * 42) * 26,
          z = 18 + noise(i * 0.77) * 25
        flow.tri(
          [x - 0.81, 0.178, z],
          [x + 0.82, 0.178, z],
          [x, 0.22, z + 0.32],
          0xfaf9ed,
          [0, 0],
          [0.3, 0.5],
          [0.1, 0.3]
        )
      }
      for (let i = 0; i < 31; i++)
        rock(
          -6 - noise(i) * 11,
          24 + noise(i * 6) * 9,
          0.41 + noise(i * 2) * 0.94,
          0.23 + noise(i * 1.34) * 0.73,
          i
        )
      for (let i = 0; i < 18; i++)
        rock(
          24 + noise(i) * 11,
          3 + noise(i * 0.67) * 6,
          1.5 + noise(i * 2) * 3,
          rise * (0.42 + noise(i) * 0.54),
          i
        )
    } else {
      for (let i = 0; i < 27; i++)
        rock(
          4 + noise(i) * 8,
          3 + noise(i * 6) * 5,
          0.86 + noise(i * 2) * 0.72,
          1.32 + noise(i * 2) * 1.69,
          i
        )
      for (let k = -7; k < 8; k++) tree(k * 0.94, 28.6 + sin(k * 2.14), 1.02 + noise(k) * 0.82)
      for (let i = 0; i < 18; i++)
        rock(
          1 + noise(i * 7) * 9,
          10 + noise(i) * 4,
          0.53 + noise(9 * i) * 0.58,
          0.38 + noise(i * 12) * 0.91,
          i
        )
      for (const u of [-6, -5.6, 4, 5, 5.6]) tree(u, 29.92, 2.51 + noise(u) * 0.34)
      tree(-11.61, 21.82, 12.9)
      for (let i = 0; i < 16; i++) {
        const x = 4.83 + noise(i * 29) * 3.73,
          z = 4.12 + noise(i * 2.45) * 7.32
        scrub(x, z, 1.14 + noise(i * 0.3) * 1.43)
      }
      for (let i = 0; i < 26; i++) {
        const x = sin(i * 5.48) * 7.8
        scrub(x, 26.4 + noise(i) * 2.01, 1.44 + 1.41 * noise(i * 14), 0x87946a)
      }
      // Exposed seams of granite divide the main chute into smaller runs.
      for (let i = 0; i < 32; i++) {
        const x = -7.9 + noise(i * 0.72) * 2.32 + sin(i * 0.59)
        const z = 2.34 + 7.97 * noise(i * 3.63)
        rock(
          x,
          z,
          0.96 + 0.54 * noise(i * 29),
          Math.max(0.44, 5 - z * 0.43) + 0.57 * noise(i * 5.89),
          i
        )
      }
      for (let i = 0; i < 39; i++)
        rock(
          5.63 + noise(i * 3) * 4.23,
          10.4 + noise(i) * 2.91,
          0.44 + noise(i * 4) * 0.67,
          0.48 + noise(i * 8) * 1.51,
          i
        )
    }
  }
  falls(0, 5646, -1544, 1.966, 97, 9.4)
  falls(2, 3627, -1429, -1.96, 71, 4.9)
  {
    const { tree, scrub, bar, d, box, label, face } = site(3, 2998, 186, 2.16)
    // The disused enclosures retain an angled mesh roof and a low wall.
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.8
      d.pole(x, 0, 0, 0.057, 3.48, 0x526752)
      bar([x, 3.46, 0], [x, 4.25, 0.68], 0.045, 0x83765f)
      bar([x, 3.46, 0], [x, 4.25, -6], 0.056, 0x75604e)
      d.pole(x, 0, -6, 0.069, 4.25, 0x6d634e)
      tree(x, -8, 11 + 4 * cos(i * 6.8))
      scrub(x, 1.3 + sin(i * 7), 1.34 + 0.64 * sin(i), 0x7a8766)
      scrub(x, 5, 1 + cos(i * 5) * 0.53, 0xb0a56a)
      for (let j = 0; j < 9; j++) {
        bar([x + j * 0.31, 0.45, 0], [x + j * 0.31, 3.46, 0], 0.012, 0x546558)
        bar([x + j * 0.31, 3.46, 0], [x + j * 0.31, 4.25, -6], 0.011, 0x746b5a)
      }
    }
    box(0, 0, 68, 0.4, 0.02, 0.52, 0x675a4c)
    for (let j = 0; j < 4; j++)
      box(0, 0.21 * j, 67, 0.044, 3.41 + 0.26 * j, 3.46 + 0.26 * j, 0xa39884)
    for (let j = 1; j < 12; j++) face(0, 0.016, 68, j * 0.29, j * 0.29 + 0.019, 0x696956)
    for (const x of [-11, -8, 9, 13]) tree(x, 7, 17)
    for (let i = 0; i < 114; i++) {
      const x = 11.4 * sin(i * 6.71),
        z = 1 + 10.34 * (0.5 + 0.5 * cos(i * 3.7))
      const h = 0.22 + (0.44 + 0.27 * sin(i * 5.41)) * (Math.abs(x) < 2.5 ? 0.85 : 1.8)
      scrub(x, z, h, [0x8b824a, 0xa69a6f, 0x868467, 0x938759, 0x505830][i % 5])
    }
    for (const s of [-1, 1]) {
      scrub(s * 5.25, 11.86, 3.71, 0x64734a)
      scrub(s * 3.96, 13.19, 1.05, 0x697651)
    }
    for (let i = 0; i < 858; i++) {
      const x = 12 * sin(i * 36.835 + 3 * cos(i)),
        z = 2 + 11 * (0.5 + 0.5 * cos(i * 9.63)),
        h = 0.35 + 0.22 * (1 + cos(i * 4.73))
      for (let k = -1; k <= 1; k++) {
        const u = x + 0.068 * sin(i * 7 + k * 39)
        d.tri(
          [u - 0.017, 0, z],
          [u + 0.017, 0, z],
          [u + 0.23 * sin(i * 4.9 + k * 77), h + 0.13 * cos(i * 3.36 + k * 7), z + 0.06],
          [0xcdbe82, 0x91895c, 0xdec994][(i + k + 3) % 3]
        )
      }
    }
    for (let i = 0; i < 27; i++)
      scrub(12 * cos(i * 23.526), 4.6 + sin(i * 3.21) * 4.3, 0.54 + sin(i * 0.68) * 0.16)
    box(0, 0.07, 2.16, 0.12, 2.02, 3.43, 0xe8e6d5)
    label('¡PELIGRO!', 0, 3.15, 0.143, 1.9, 0.37, null, '#992722')
    label('NO PASE', 0, 2.73, 0.143, 1.55, 0.34, null, '#382f25')
    label('EL MURO DE PIEDRA', 0, 2.33, 0.143, 1.97, 0.29, null, '#382f25')
  }

  {
    const { d, box, flat, tree, band, bar } = site(13, -50, 54, -2.69, 56)
    flat(0, 0, 45, 40, 0.075, 0xc89c7f)
    for (let i = -12; i <= 12; i++) flat(i * 1.75, 0, 0.042, 40, 0.081, 0xa48066)
    for (let i = -10; i <= 10; i++) flat(0, i * 1.75, 45, 0.046, 0.082, 0xa48066)
    for (const x of [-15, 15])
      for (let k = -2; k <= 2; k++) {
        const z = k * 7.4
        box(x, z, 5.3, 4.8, 0.08, 0.47, 0x96745b, 0x608148)
        tree(x, z, 11.6 + 1.3 * k, k % 3 === 0)
        for (let j = 0; j < 3; j++) box(x * 0.764, z + 0.16 * j, 2.43, 0.14, 0.42, 0.55, 0x95573a)
        for (const s of [-1, 1]) box(x * 0.764 + s, z + 0.14, 0.085, 0.57, 0.08, 0.43, 0x363132)
      }
    // Crossed strings of open, painted parasols above the rear promenade.
    for (let i = 0; i < 3; i++) {
      const z = -8 - i * 3.6
      bar([-15, 4.08, z], [15, 4.08, z], 0.027, 0x5c5158)
      for (let j = -7; j <= 7; j++) {
        const x = j * 1.8 + 0.3 * cos(i + j),
          h = 4 + 0.1 * sin(i * 7 + j * 4)
        const tint = [0x5cb539, 0x1b9ed5, 0xe86837, 0xb82665, 0xfabd39][(j + i * 3 + 10) % 5]
        band(x, z, 0.77, h, 0.68, h - 0.21, tint, 8)
        band(x, z, 0.68, h - 0.21, 0, h - 0.42, tint, 8)
        d.pole(x, h - 0.4, z, 0.012, 0.53, 0x524c45)
      }
    }
    box(0, 6, 13, 11, 0.09, 0.36, 0x938b79, 0x59733f)
    box(0, 6, 10.6, 9, 0.35, 0.48, 0x504b4c, 0x2d505a)
    const rock = (x, z, y, r, i) => {
      const c = [0x504841, 0x837462, 0x5c534d, 0x6b6255][i % 4]
      band(x, z, r, y, r * 0.76, y + r * 0.61, c, 6)
      band(x, z, r * 0.76, y + r * 0.61, 0, y + r * 0.82, 0x826e59, 6)
    }
    for (let j = 0; j < 51; j++) {
      const a = j * 2.48,
        r = 2.5 * Math.sqrt(j / 51)
      rock(
        r * sin(a),
        7 + r * 0.77 * cos(a),
        0.46 + (2.5 - r) * 0.37,
        0.28 + 0.18 * (1 + cos(j * 2.79)),
        j
      )
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 43; j++) {
        const x = s * (5.72 + 0.21 * sin(j * 7)),
          z = 1.11 + j * 0.239
        band(x, z, 0.25, 0.37, 0, 0.74, 0.5 + sin(j) > 0 ? 0x4a6b33 : 0x638535, 6)
        band(x, z, 0.13, 0.65, 0, 0.79, j % 2 ? 0xc32c66 : 0xab3343, 5)
      }
    const star = (x, y, z, r) => {
      const point = (i) => [
        x + r * (i % 2 ? 0.43 : 1) * sin((i * TAU) / 10),
        y + r * (i % 2 ? 0.43 : 1) * cos((i * TAU) / 10),
        z,
      ]
      for (let i = 0; i < 10; i++)
        for (const s of [-1, 1])
          d.tri(
            point(i),
            point(i + 1),
            [x, y, z + s * 0.34 * r],
            [0xb3bfca, 0xe6ebf2, 0x8c9ba6, 0xcad5dd][i % 4]
          )
      d.pole(x, 0.42, z, 0.038, y - 0.49, 0xa8b2ba)
    }
    star(0, 3.21, 7, 1.94)
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7
      star(3.73 * sin(a), 2.81 + 0.88 * cos(3 * a), 6.7 + 2.47 * cos(a), 0.41)
    }
    for (let i = 0; i < 8; i++) tree(-12 + i * 3.42, -16, 11 + 3 * sin(i), i % 2 === 0)
  }
  {
    const { d, box, band, tree, flat, label, bar } = site(14, -844, 338, 0.345, 89)
    // Two concentric walks enclose eight basins per side. Keep the northern
    // edge straight where the main path meets the car park.
    const arc = (r, j, h) => [r * sin((j * TAU) / 72), h, r * cos((j * TAU) / 72)]
    for (let j = -20; j < 20; j++) {
      const strip = (r, R, h, c) =>
        d.quad(arc(r, j, h), arc(r, j + 1, h), arc(R, j + 1, h), arc(R, j, h), c)
      strip(16, 54, 0.115, 0x689532)
      strip(15, 27, 0.136, 0xd6c0aa)
      strip(53, 56, 0.138, 0xcfc6ae)
      if (j % 2 === 0) bar(arc(17, j, 0.142), arc(27, j, 0.142), 0.033, 0x897562)
    }
    for (const x of [-1, 1]) {
      flat(29 * x, -7.5, 48, 8, 0.111, 0x639031)
      flat(x * 29, -12, 48, 3, 0.119, 0xc3baa6)
      for (let j = 0; j < 5; j++) tree(x * (10 + j * 8.7), -9, 7, true)
      for (let k = 0; k < 8; k++) {
        const a = 0.402 + k * 0.163,
          u = x * 34 * sin(a),
          v = 34 * cos(a)
        band(u, v, 2.52, 0.13, 2.52, 0.58, 0x9b9485, 16)
        band(u, v, 2.52, 0.58, 2.19, 0.58, 0xe1d3c0, 16)
        band(u, v, 2.19, 0.55, 0, 0.55, 0x88c9da, 16)
        d.pole(u, 0.54, v, 0.077, 0.26, 0x5f7392)
        for (const r of [42, 50]) tree(x * r * sin(a), r * cos(a), r === 42 ? 5.8 : 8.4, true)
        d.pole(u * 0.841, 0.14, v * 0.841, 0.067, 4.7, 0x535354)
      }
      for (let i = 0; i < 7; i++) tree(x * 12.8, 20 + 5.42 * i, 9.64 + (i % 2), true)
      for (const a of [0.86, 1.49]) {
        const u = x * 21 * sin(a),
          v = 21 * cos(a)
        box(u, v, 8.04, 6, 0.14, 0.41, 0x756443, 0x64772b, -a * x)
        for (let j = -2; j <= 2; j++) tree(u + j, v, 1.47)
      }
      for (let i = 0; i < 5; i++) {
        const a = x * (1.06 + i * 0.057)
        box(21 * sin(a), 21 * cos(a), 1.18, 5.3, 0.14, 0.41, 0xb38d77, 0xd8927c, -a)
        box(23 * sin(a), 23 * cos(a), 1.21, 1.05, 0.41, 0.96, 0xb47b63, 0xd89f84, -a)
      }
      for (let j = 0; j < 4; j++) {
        const a = x * (0.38 + j * 0.45)
        box(10 * sin(a), 10 * cos(a), 0.58, 0.54, 1, 7.91, 0xe0ddcf)
      }
    }
    flat(0, 37, 24, 43, 0.171, 0xd5cfbd)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) flat(s * 8.55, 25 + 12 * j, 6.43, 10, 0.184, 0x578b38)
    for (let j = 0; j < 18; j++) flat(0, 18 + j * 2.27, 10.5, 0.11, 0.189, 0xb4ab97)
    for (let j = 0; j < 4; j++)
      band(0, 0, 17 - j * 0.5, 0.14 + j * 0.223, 16.5 - j * 0.5, 0.36 + j * 0.223, 0xc8bcaa, 48)
    band(0, 0, 15, 1.03, 0, 1.03, 0xddd1bc, 48)
    for (const r of [4.3, 11.5, 14.7]) band(0, 0, r, 1.05, r - 0.39, 1.05, 0x575355, 48)
    band(0, 0, 4.1, 1.08, 0, 1.08, 0x267d90)
    box(0, 0, 2.68, 2.68, 1, 10, 0xe1d9c1)
    box(0, 0, 3.63, 3.63, 9.76, 10.16, 0xb99f6b)
    band(0, 0, 0.89, 10.12, 0.49, 12.93, 0x6a4931, 8)
    for (let k = 0; k < 7; k++) {
      const a = (k * TAU) / 7
      bar([0, 11.3, 0], [sin(a) * 1.04, 13.44 + 0.58 * sin(3 * a), cos(a) * 1.04], 0.17, 0x92563c)
    }
    band(0, 0, 0.64, 12.8, 0, 14.42, 0xcd903f, 8)
    label('C V G', 0, 6, 1.36, 2.4, 1.28, '#ede2ca', '#635649')
  }
  {
    const { band, tree, bar, d, box } = site(26, -5078, 1868, 1.31, 62)
    const red = 0xbd3030,
      offWhite = 0xede5da
    const p = (k, y, r) => [r * cos((k * TAU) / 96), y, r * sin((k * TAU) / 96)]
    for (let i = 0; i < 96; i++) {
      const c = i % 2 ? red : offWhite
      d.quad(p(i, 0.01, 45), p(i + 1, 0.01, 45), p(i + 1, 0.16, 45), p(i, 0.16, 45), 0xe2a63c)
      d.quad(p(i, 0.16, 45), p(i + 1, 0.16, 45), p(i + 1, 0.16, 44.34), p(i, 0.16, 44.34), 0xe7be57)
      for (const y of [0.43, 0.97]) bar(p(i, y, 45), p(i + 1, y, 45), 0.093, c)
      if (!(i % 2)) bar(p(i, 0, 45), p(i, 0.78, 45), 0.074, red)
      if (!(i % 4)) {
        const x = p(i, 0, 23)[0],
          z = p(i, 0, 23)[2]
        tree(x, z, 1.84)
        box(x, z, 2.81, 0.37, 0.22, 0.42, c, c, (i * TAU) / 96)
      }
      if (!(i % 8)) {
        bar(p(i, 0, 7.3), p(i, 10, 7.3), 0.055, 0x373a36)
        bar(p(i, 10, 7.3), p(i, 14, 1.94), 0.061, 0x514e4a)
        bar(p(i, 10, 7.3), p(i + 8, 10, 7.3), 0.06, 0x403f3d)
        bar(p(i, 14, 1.94), p(i + 8, 14, 1.94), 0.049, 0x403f3d)
        bar(p(i, 14, 1.94), [0, 14.68, 0], 0.037, 0x403f3d)
      }
      if (!(i % 2)) bar(p(i, 3.71, 16), [0, 14.4, 0], 0.017, 0x454039)
    }
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.24
      tree(31 * sin(a), 31 * cos(a), 1.62 + sin(i * 4.8) * 0.33)
      box(34 * sin(a), 34 * cos(a), 2.42, 0.42, 0.27, 0.55, offWhite, red, -a)
    }
    band(0, 0, 11, 0.13, 0, 0.13, 0x647744, 36)
    band(0, 0, 11, 0.08, 11, 0.36, offWhite, 36)
    const star = (i) => [
      sin((i * TAU) / 10) * (i % 2 ? 0.51 : 1.32),
      15.7 + cos((i * TAU) / 10) * (i % 2 ? 0.51 : 1.32),
      0,
    ]
    for (let i = 0; i < 10; i++)
      for (const s of [-1, 1])
        d.tri(star(i), star(i + 1), [0, 15.7, 0.37 * s], i % 2 ? 0xaeb0b4 : 0xfaf3dc)
    for (const x of [-30, 28]) tree(x, 26, 16)
    for (let i = 0; i < 11; i++) tree(i * 5 - 25, -24, 6.6 + 2.12 * sin(i))
  }
}
