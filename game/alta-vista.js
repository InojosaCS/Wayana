// Calle Cuchivero and Calle Caura share this grid orientation. Local u
// points east along Caura and v points south along Churum Merú.
const avAngle = -0.3445
const commercialDistrict = (x, z) => x > -930 && x < 520 && z > -370 && z < 575
const mallI = 'C.C. Ciudad Alta Vista I',
  mallII = 'C.C. Ciudad Alta Vista II'

// The fascia uses plain lettering and a limited palette. There are no
// copied brand graphics or external fonts in the atlas.
function fascia(name, kind) {
  const styles = [
    [/Ciudad Alta Vista/, '#6d352c', '#fff5dc', '#d9a36a'],
    [/Mamy|El Mayorista/, '#ffc635', '#242d39', '#fff8ce'],
    [/Banesco|Venezolano de Crédito|Locatel|SUBWAY/i, '#006548', '#f7ffed', '#97c642'],
    [/Traki|Banco de Venezuela|Farmatodo|SAAS|Digitel/i, '#fff7e8', '#be2839', '#0977a1'],
    [/Movistar|Movilnet|Opti|Óptica|Marv.el|BNC|BANFANB|DELSUR/i, '#0c537b', '#f6fffd', '#23bcc5'],
    [/Torre |Clínica|Hotel|C\.C\.|mer[uú]/i, '#153647', '#f8f8e9', '#dcb66e'],
    [/Pizza|Huan Cheng|Caroní|Market|Farmahorro|Farma PZO|Bodegón/i, '#a52920', '#fff5d4', '#f4b23b'],
    [/Panadería|café|coffee|Bariloche|Bar|Dulce/i, '#53261d', '#ffedc6', '#ec9f45'],
    [/Mobile|cell|Computer|Digital|Tecn|Electro/i, '#162332', '#f8ffff', '#ff613d'],
  ]
  return (
    styles.find(([pattern]) => pattern.test(name))?.slice(1) ||
    [
      ['#e99332', '#2b1810', '#ffdba7'],
      ['#177067', '#effffb', '#abe1ce'],
      ['#a12739', '#fff9ef', '#ffca64'],
      ['#263441', '#fffaf0', '#84bfc1'],
    ][kind]
  )
}
function paintFascia(c, x, y, name, kind) {
  if (name === 'Residencias Los Samanes Plaza') {
    c.fillStyle = '#eee3bf'
    c.fillRect(x, y, 256, 64)
    c.fillStyle = '#563c30'
    c.font = 'bold 31px Georgia'
    c.fillText('LOS SAMANES', x + 128, y + 19, 232)
    c.font = 'bold 24px Georgia'
    c.fillText('P L A Z A', x + 128, y + 47, 176)
    return
  }
  const [bg, fg, accent] = fascia(name, kind)
  c.fillStyle = bg
  c.fillRect(x, y, 256, 64)
  c.fillStyle = accent
  c.fillRect(x + 1, y + 55, 254, 5)
  c.fillRect(x + 1, y + 3, 254, 2)
  c.fillStyle = fg
  const label = name.replace(/,? C\.A\.$/, '').replace(/^C\.C\. Ciudad Alta Vista/, 'Alta Vista')
  c.font = /caf[eé]|[Pp]anader|[Pp]izza/i.test(name) ? 'bold italic 37px Georgia' : '900 37px Arial'
  c.fillText(label.length > 19 ? label : label.toLocaleUpperCase('es'), x + 128, y + 31, 232)
}

// Assign a mapped tenant just once, to the nearest outdoor retail bay.
// The input is a point inside the parcel. The exact door is inferred.
// Never cycle tenants when
// a footprint has more potential windows than recorded businesses.
function assignBays(block, tenants) {
  const points = block[2],
    slots = [],
    bays = new Map()
  for (let i = 0; i < points.length - 2; i += 2) {
    const x = points[i],
      z = points[i + 1],
      dx = points[i + 2] - x,
      dz = points[i + 3] - z
    const length = hyp(dx, dz)
    if (length < 6) continue
    const count = Math.min(18, Math.max(1, Math.round(length / 11)))
    const row = new Array(count).fill(null)
    bays.set(i / 2, row)
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count
      slots.push({ x: x + t * dx, z: z + t * dz, j, row })
    }
  }
  const used = new Set()
  const candidates = []
  for (const id of tenants) {
    const [name, , x, z] = shopNames[id]
    if (name === namedFronts.get(block)?.name || name.length > 28) continue
    for (const slot of slots) candidates.push({ name, id, slot, dist: hyp(slot.x - x, slot.z - z) })
  }
  candidates.sort((a, b) => a.dist - b.dist)
  for (const { name, id, slot } of candidates) {
    if (used.has(name) || slot.row[slot.j] !== null) continue
    slot.row[slot.j] = id
    used.add(name)
  }
  return bays
}
const tenantBays = new WeakMap()
function signFace(batch, id, a, b, c, d) {
  const [x, y, size] = signSlot(id)
  const height = signRows * 64
  uvQuad(
    batch,
    a,
    b,
    c,
    d,
    0xffffff,
    (x + 1) / 2048,
    1 - (y + size * 64 - 1) / height,
    (256 * size - 2) / 2048,
    (64 * size - 2) / height
  )
}

function arcadeFront({ surfaces, at, panel, side, len, bays, base, name, seed }) {
  const { solid, shops, signs } = surfaces
  const mall = name === mallI || name === mallII
  const depth = mall ? 2.55 : 1.24
  const count = bays.length
  const ledge = (a, b, y0, y1, d0, d1, color) =>
    solid.quad(at(a, y0, d0), at(b, y0, d0), at(b, y1, d1), at(a, y1, d1), color)
  const corners = (l, r, lo, hi, f) => {
    const [a, b] = side > 0 ? [l, r] : [r, l]
    return [at(a, lo, f), at(b, lo, f), at(b, hi, f), at(a, hi, f)]
  }
  // The sidewalk has a dark strip at the back, under the whole arcade.
  ledge(0, len, 0.067, 0.065, 0.01, depth + 0.77, 0xaaa293)
  ledge(0, len, 0.075, 0.073, 0, depth * 0.83, 0x706858)
  panel(0, len, 0.06, 0.32, 0.077, 0x585659)
  for (let j = 0; j < count; j++) {
    const id = bays[j],
      a = (j * len) / count,
      b = ((j + 1) * len) / count,
      w = b - a
    const row = (seed + j * 3) % 4
    const trim = mall ? 0xc78d6f : [0xc7b69e, 0xdfd3ba, 0xe7dbbc, 0x566873][row]
    const accent = id === null ? trim : parseInt(fascia(...shopNames[id])[0].slice(1), 16)
    const top = base * 0.73
    const local = (j + seed) % 5 !== 1
    uvQuad(
      shops,
      ...corners(a + 0.13, b - 0.13, 0.25, top, 0.054),
      0xffffff,
      local ? 0.503 : 0.003,
      0.754 - row * 0.25,
      0.494,
      0.241
    )
    // A real projection rather than a painted band. The sign faces the
    // road while the doors sit in shade behind the posts.
    panel(a, b, top, base, 0.105, 0x36383a)
    ledge(a, b, top, top - 0.11, 0.09, depth, 0x73685d)
    panel(a, b, top - 0.23, top - 0.07, depth, accent)
    panel(a, a + 0.33, 0.15, base, 0.22, trim)
    ledge(a, b, 0.25, 0.25, 0.07, 0.41, 0xd7c8b3)
    for (let k = a + 2.3; k < b - 0.12; k += 2.32) panel(k, k + 0.074, 0.25, top, 0.105, 0x293342)
    if (mall) {
      panel(a, a + 0.42, 0, top, depth - 0.12, 0xc1aa8e)
      solid.quad(
        at(a, 0, 0.22),
        at(a, 0, depth - 0.12),
        at(a, top, depth - 0.12),
        at(a, top, 0.22),
        0x846050
      )
      for (const y of [0.26, 0.65]) panel(a, a + 0.42, y, y + 0.18, depth - 0.095, 0xeabc39)
    }
    if (id === null) continue
    const width = Math.min(w - 0.45, (base - top) * 6.35),
      center = (a + b) / 2
    signFace(
      signs,
      id,
      ...corners(center - width / 2, center + width / 2, top - 0.06, base + 0.055, depth + 0.024)
    )
    panel(a, b, top - 0.08, base, depth, accent)
    ledge(a, b, base, base, 0.09, depth, trim)
    if (w >= 8 && j % 3 === 0) {
      // A projecting blade is readable from an approaching vehicle.
      const atBlade = (d, y, f) => at(a + 0.51 + d, y, f + depth)
      const forward = [
        atBlade(0.06, 2.92, 0.04),
        atBlade(0.06, 2.92, 2.42),
        atBlade(0.06, 3.63, 2.42),
        atBlade(0.06, 3.63, 0.04),
      ]
      const reverse = [
        atBlade(-0.06, 2.92, 2.42),
        atBlade(-0.06, 2.92, 0.04),
        atBlade(-0.06, 3.63, 0.04),
        atBlade(-0.06, 3.63, 2.42),
      ]
      for (const face of [forward, reverse]) {
        if (side > 0) signFace(signs, id, face[1], face[0], face[3], face[2])
        else signFace(signs, id, ...face)
      }
    }
  }
}

function landmarkFront({ name, at, side, len, h, panel, solid, signs, id, primary }) {
  const fasciaAt = (center, width, y, height, depth) => {
    const l = center - (side * width) / 2,
      r = center + (side * width) / 2
    signFace(
      signs,
      id,
      at(l, y, depth),
      at(r, y, depth),
      at(r, y + height, depth),
      at(l, y + height, depth)
    )
  }
  if (name === 'C.C. Mamy') {
    panel(0, len, 3.62, h, 0.25, 0x433f3e)
    const n = Math.max(2, Math.round(len / 6))
    for (let j = 0; j < n; j++) {
      const a = (j * len) / n,
        b = ((j + 1) * len) / n
      panel(a, a + 0.56, 3.6, h, 1.4, 0xeeb62d)
      for (const y of [3.8, 7.45]) {
        panel(a + 0.67, b - 0.21, y, y + 2.95, 0.35, 0x32485a)
        panel(a + 1, b - 0.19, y + 2.7, y + 2.98, 0.46, 0xf3e6c7)
      }
    }
    for (const y of [3.65, 7.33, 11]) {
      const end = len * 0.53
      for (const [a, b, rise] of [
        [0, end, 0],
        [end, len, -2.7],
      ]) {
        const slope = (l, r, f, c) =>
          solid.quad(
            at(a, y + l, f),
            at(b, y + l + rise, f),
            at(b, y + r + rise, f),
            at(a, y + r, f),
            c
          )
        solid.quad(
          at(a, y, 0.26),
          at(b, y + rise, 0.26),
          at(b, y + rise, 2.5),
          at(a, y, 2.5),
          0xb1aaa0
        )
        slope(-0.26, 0.08, 2.5, 0xffc541)
        slope(-0.33, -0.24, 2.52, 0xfff5dc)
        for (const t of [0.35, 0.71, 1.05]) slope(t, t + 0.065, 2.49, 0x25282c)
        for (let k = a; k < b; k += 2.6) {
          const level = y + (rise * (k - a)) / (b - a)
          panel(k, k + 0.07, level, level + 1.08, 2.48, 0x242629)
        }
      }
    }
    if (primary || len > 32) fasciaAt(len * 0.29, Math.min(10, len * 0.46), 7.53, 2.18, 2.56)
  } else if (name === mallI || name === mallII) {
    const red = name === mallI ? 0xa44732 : 0x94472e
    for (const y of [4.45, 7.1, h - 2.4]) {
      panel(0, len, y - 0.27, y + 0.07, 0.77, 0xffe9cc)
      solid.quad(at(0, y, 0.18), at(len, y, 0.18), at(len, y, 0.76), at(0, y, 0.76), 0xb49982)
    }
    if (len > 21) {
      const w = Math.min(len * 0.72, 24)
      const c = len * 0.5
      panel(c - w / 2 - 0.82, c + w / 2 + 0.82, 4.36, 8.38, 0.85, red)
      fasciaAt(c, w, 4.66, 3.47, 0.93)
    }
  } else if (name === 'Ciudad Traki Alta Vista' && len > 15) {
    for (const k of [0.12, 0.88]) {
      panel(len * k - 1.42, len * k + 1.42, 0, h + 1.1, 1.56, 0xf9f6ef)
      panel(len * k - 0.81, len * k + 0.81, 2.8, h + 0.74, 1.6, 0x3d829d)
    }
    panel(0, len, 6.65, 6.94, 0.77, 0xe3383e)
    panel(0, len, 6.21, 6.53, 0.77, 0x1f6399)
    fasciaAt(len * 0.5, Math.min(len * 0.61, 32), 8.55, 6.23, 1.2)
  }
}

// Sign centres are art placements on the verge. Source tenants and their
// coordinates remain separate from the boards used to make them legible.
const directories = [
  [-6, -69, ['C.C. Mamy', 'El Mayorista', 'Yuppon Guayana']],
  [-260, 49, [mallI, 'Dulce Vista', 'Óptica Caroní']],
  [-358, 66, ['Banesco']],
  [-400, 81, ['Banco de Venezuela']],
  [-560, 156, [mallII, 'Digitel', 'Full Pizza']],
  [-679, 182, ["Vigo's Plaza"]],
  [-694, 362, [mallII, 'Farmacia SAAS', 'Movistar']],
  [-408, 264, [mallI, 'Locatel', 'Banco de Venezuela']],
  [-808, 222, ['Hotel Plaza Merú']],
  [-795, 80, ['Ciudad Traki Alta Vista']],
]
function streetDirectories(d, signs, ox, oz) {
  for (const [cx, cz, labels] of directories) {
    const x = cx - ox,
      z = cz - oz
    if (x < 0 || z < 0 || x >= tile || z >= tile) continue
    const angle = cx === -795 ? avAngle + Math.PI / 2 : avAngle
    const dx = cos(angle),
      dz = sin(angle)
    const width = labels.length === 1 ? 5.1 : 6.8
    const top = labels.length === 1 ? 6.9 : 10.25
    const at = (u, y, f) => [x + dz * u + dx * f, y, z - dx * u + dz * f]
    for (const side of [-1, 1]) {
      const [a, , b] = at(side * width * 0.38, 0, 0)
      d.pole(a, 0, b, 0.13, top, 0x464955)
      d.pole(a, 0, b, 0.22, 0.47, 0xe3ae30)
    }
    prism(
      d,
      x,
      z,
      0.42,
      width + 0.24,
      top - 2.09 * labels.length,
      top + 0.14,
      0x292d35,
      0x626674,
      angle
    )
    for (const [j, label] of labels.entries()) {
      const id = shopNames.findIndex(([n]) => n === label)
      if (id < 0) continue
      const y = top - j * 2.09
      for (const side of [-1, 1]) {
        const w = width * side * 0.5,
          f = side * 0.235
        signFace(signs, id, at(-w, y - 1.99, f), at(w, y - 1.99, f), at(w, y, f), at(-w, y, f))
      }
    }
  }
}

function commercialPaving(c, blocks) {
  c.save()
  for (const b of blocks) {
    if (!(b[1] || retailByBlock.has(b)) || !commercialDistrict(b.b[0], b.b[1])) continue
    c.beginPath()
    path(c, b[2])
    c.strokeStyle = '#a7a197'
    c.lineWidth = 9
    c.stroke()
    c.strokeStyle = '#c1baa9'
    c.lineWidth = 7.8
    c.stroke()
    c.strokeStyle = '#30303577'
    c.lineWidth = 4.9
    c.stroke()
  }
  c.restore()
}

// Fine-grained tyre tracks, curb paint and the long-lane arrows on the
// commercial avenues are baked into the ground texture during tile creation.
function paintAvenues(c, roads, ox, oz) {
  c.save()
  for (const [name, w, , points, oneWay] of roads) {
    if (!oneWay || w < 9 || points.length !== 4) continue
    const [x, z, u, v] = points,
      L = hyp(u - x, v - z)
    if (L < 160 || !commercialDistrict((x + u) / 2, (z + v) / 2)) continue
    c.save()
    c.translate(x, z)
    c.rotate(atan2(v - z, u - x))
    c.fillStyle = '#171e297d'
    c.fillRect(0, -w * 0.5, L, 0.31)
    c.fillRect(0, w * 0.5 - 0.31, L, 0.31)
    c.fillStyle = '#d0a438'
    for (const side of [-1, 1])
      for (const [a, b] of curbSpans(points, 2, (side * w) / 2, 0, L))
        c.fillRect(a, (side * w) / 2 + (side < 0 ? -0.23 : 0), b - a, 0.24)
    const lanes = w >= 13 ? 4 : 2
    for (let j = 0; j < lanes; j++) {
      const m = w * ((j + 0.5) / lanes - 0.5)
      c.fillStyle = '#12182737'
      for (const wheel of [-0.8, 0.8]) c.fillRect(0, m + wheel - 0.21, L, 0.42)
      c.fillStyle = '#eee9cdbe'
      for (let t = 58; t < L; t += 114) {
        const px = x + (t * (u - x)) / L,
          pz = z + (t * (v - z)) / L
        if (px < ox - 15 || px > ox + tile + 15 || pz < oz - 15 || pz > oz + tile + 15) continue
        c.fillRect(t + (oneWay > 0 ? -2 : -1), m - 0.16, 3, 0.32)
        c.beginPath()
        c.moveTo(t + 0.65 * oneWay, m - 0.84)
        c.lineTo(t + 2.6 * oneWay, m)
        c.lineTo(t + 0.65 * oneWay, m + 0.84)
        c.fill()
      }
    }
    c.restore()
  }
  c.restore()
}
