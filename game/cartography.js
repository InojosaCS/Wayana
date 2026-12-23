// Cache geographic paths in metres. Panning and zooming only change the canvas transform.
const geometry = new WeakMap()
function shape(p) {
  let outline = geometry.get(p)
  if (!outline) {
    outline = new Path2D()
    path(outline, p)
    geometry.set(p, outline)
  }
  return outline
}
function drawRoads(c, roads, s) {
  // Paint each class as joined casings followed by the road surfaces.
  const layers = [[], [], [], [], [], []]
  const minWidth = s < 0.032 ? 8 : s < 0.063 ? 7 : s < 0.18 ? 5 : s < 0.48 ? 4 : 0
  for (const r of roads) {
    const [, w, bridge] = r
    if (w < minWidth) continue
    layers[w >= 18 ? 0 : w < 4 ? 1 : bridge ? 5 : w >= 9 ? 4 : w >= 7 ? 3 : 2].push(r)
  }
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (let i = 0; i < layers.length; i++) {
    if (!layers[i].length) continue
    if (i === 1) c.setLineDash([3.5, 2.4])
    for (let pass = i === 0 || i === 1 || (s < 0.09 && i < 4) ? 1 : 0; pass < 2; pass++) {
      for (const [, w, , p] of layers[i]) {
        const major = w >= 9 && w < 18
        const width =
          i === 0
            ? Math.max(1.4, w * s)
            : i === 1
              ? Math.max(1, 1.3 * s)
              : Math.max(w * s, major ? (s < 0.1 ? 2.4 : 5) : w >= 7 ? (s < 0.15 ? 1.15 : 3.6) : 2)
        c.lineWidth =
          (width + (pass ? 0 : i === 5 ? (s < 0.12 ? 1.2 : 3.6) : s > 0.45 ? 2.2 : 1.4)) / s
        c.strokeStyle = pass
          ? i === 0
            ? '#cccfd6'
            : major
              ? '#ffda86'
              : '#fff'
          : i === 5
            ? '#aab2b5'
            : major
              ? '#d9b468'
              : '#d0d5d7'
        c.stroke(shape(p))
      }
    }
    if (i === 1) c.setLineDash([])
  }
}
function drawBlocks(c, blocks, s) {
  if (s < 0.115) return
  if (s < 0.4) {
    c.fillStyle = '#d9d6cf'
    for (const [, , p] of blocks) c.fill(shape(p))
    return
  }
  const lift = raised ? Math.min(0.43, 0.45 * (s - 0.36)) : 0
  blocks.sort((a, b) => a.b[3] - b.b[3])
  // Short shadows cast to the southeast. Keep each base on the collision footprint.
  c.fillStyle = '#4b526126'
  for (const [h, , p] of blocks) {
    const offset = Math.min(h, 50) * lift
    c.save()
    c.translate(offset * 0.38 + 0.8, offset * 0.3 + 1)
    c.fill(shape(p))
    c.restore()
  }
  for (const [height, shop, p] of blocks) {
    const rise = height * lift,
      dx = -0.23 * rise,
      dz = -rise
    if (rise * s > 1) {
      // Exterior wall faces join corresponding edges at ground level and roof level.
      c.fillStyle = '#b6b2a9'
      c.fill(shape(p))
      for (let i = 2; i < p.length; i += 2) {
        const x = p[i - 2],
          y = p[i - 1],
          u = p[i],
          v = p[i + 1]
        c.fillStyle = Math.abs(v - y) > Math.abs(u - x) ? '#a4a7a7' : '#c4c1b9'
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(u, v)
        c.lineTo(u + dx, v + dz)
        c.lineTo(x + dx, y + dz)
        c.fill()
        if (rise * s > 12 && height > 10 && s > 0.9) {
          c.strokeStyle = '#636b762e'
          c.lineWidth = 0.85 / s
          c.beginPath()
          const floors = Math.round(height / 3.4)
          for (let j = 1; j < floors; j++) {
            c.moveTo(x + (dx * j) / floors, y + (dz * j) / floors)
            c.lineTo(u + (dx * j) / floors, v + (dz * j) / floors)
          }
          c.stroke()
        }
      }
    }
    c.save()
    c.translate(dx, dz)
    const roof = shape(p)
    c.fillStyle = shop ? '#f0ddbb' : height > 11 ? '#eeeae3' : '#e0dcd5'
    c.fill(roof)
    c.lineWidth = 1 / s
    c.strokeStyle = shop ? '#c5b296' : '#b8b6b0'
    c.stroke(roof)
    if (s > 1.7) {
      c.clip(roof)
      c.translate(0.5, 0.6)
      c.strokeStyle = '#ffffffc4'
      c.lineWidth = 1.3 / s
      c.stroke(roof)
    }
    c.restore()
  }
}
// Surroundings give the rivers continuous banks beyond the playable area.
// These paths are only prepared if the viewport crosses the edge of the street grid.
let outerMap
function surroundings(c, s) {
  if (!outerMap) {
    outerMap = []
    for (const [layer, fill] of [
      [region.greens, '#d7ead4'],
      [region.urban, '#e9e9e6'],
      [region.rivers, '#9fd5fd'],
    ]) {
      const patches = layer.map((rings) => {
        const area = new Path2D()
        for (const p of rings) path(area, p)
        return area
      })
      outerMap.push({ patches, fill })
    }
    for (const major of [0, 1]) {
      const lines = new Path2D()
      for (const [key, p] of region.roads) if (key === major) path(lines, p)
      outerMap.push({ lines, major })
    }
  }
  const [l, t, r, b] = city.bounds
  c.save()
  c.beginPath()
  c.rect(-120000, -120000, 240000, 240000)
  c.rect(l, t, r - l, b - t)
  c.clip('evenodd')
  c.fillStyle = '#ecf0e7'
  c.fillRect(-120000, -120000, 240000, 240000)
  for (const { patches, fill, lines, major } of outerMap) {
    if (patches) {
      c.fillStyle = fill
      for (const area of patches) c.fill(area, 'evenodd')
    } else if (major || s > 0.024) {
      c.strokeStyle = major ? '#ffe2a3' : '#fff'
      c.lineWidth = Math.max(major ? 10 : 6, (major ? 2.2 : 1) / s)
      c.stroke(lines)
    }
  }
  c.restore()
}

// One buffered base layer. Labels and clickable pins stay live as the camera moves.
let mapLayer = null
function drawAtlas() {
  const W = innerWidth,
    H = innerHeight,
    s = zoomLevel
  const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4900000 / W / H))
  const w = Math.round(W * ratio),
    h = Math.round(H * ratio)
  if (mapCanvas.width !== w || mapCanvas.height !== h) {
    mapCanvas.width = w
    mapCanvas.height = h
  }
  const c = mapCanvas.getContext('2d', { alpha: true })
  const pad = Math.round(Math.min(180, Math.min(w, h) * 0.22))
  const bufW = w + 2 * pad,
    bufH = h + 2 * pad
  const dx = () => Math.round(((centerX - mapLayer.x) * s * w) / W)
  const dz = () => Math.round(((centerZ - mapLayer.z) * s * h) / H)
  if (
    !mapLayer ||
    mapLayer.s !== s ||
    mapLayer.raised !== raised ||
    mapLayer.w !== w ||
    mapLayer.h !== h ||
    mapLayer.W !== W ||
    mapLayer.H !== H ||
    Math.abs(dx()) > pad ||
    Math.abs(dz()) > pad
  ) {
    const canvas = mapLayer?.canvas || document.createElement('canvas')
    if (canvas.width !== bufW || canvas.height !== bufH) {
      canvas.width = bufW
      canvas.height = bufH
    }
    const base = canvas.getContext('2d', { alpha: true })
    base.setTransform(w / W, 0, 0, h / H, 0, 0)
    const roads = baseMap(base, (bufW * W) / w, (bufH * H) / h, s)
    mapLayer = { canvas, s, w, h, W, H, x: centerX, z: centerZ, raised, roads }
  }
  c.resetTransform()
  c.drawImage(mapLayer.canvas, pad + dx(), pad + dz(), w, h, 0, 0, w, h)
  c.setTransform(w / W, 0, 0, h / H, 0, 0)
  drawLabels(c, mapLayer.roads, W, H, s)
}
function baseMap(c, W, H, s) {
  c.fillStyle = '#f3f3ef'
  c.fillRect(0, 0, W, H)
  const rx = W / (2 * s) + 48,
    rz = H / (2 * s) + 48
  function visible(o) {
    const b = o.b
    return b[0] < centerX + rx && b[1] < centerZ + rz && b[2] > centerX - rx && b[3] > centerZ - rz
  }
  const [allRoads, allBlocks, allAreas, water] = near(centerX, centerZ, Math.max(rx, rz))
  const areas = allAreas.filter(visible).sort((a, b) => b[0] - a[0])
  const roads = allRoads.filter(visible)
  c.save()
  c.translate(W / 2, H / 2)
  c.scale(s, s)
  c.translate(-centerX, -centerZ)
  for (const [k, p] of areas) {
    if (s < 0.12 && k === 3) continue
    c.fillStyle = ['', '#b9e3bc', '#8fceac', '#e4e7ea', '#e5e5ea', '#f0efeb'][k]
    c.fill(shape(p))
  }
  c.fillStyle = '#9fd5fd'
  for (const item of water)
    if (visible(item)) {
      c.beginPath()
      for (const p of item) path(c, p)
      c.fill('evenodd')
    }
  const [left, top, right, bottom] = city.bounds
  if (centerX - rx < left || centerX + rx > right || centerZ - rz < top || centerZ + rz > bottom) {
    surroundings(c, s)
    c.beginPath()
    c.rect(left, top, right - left, bottom - top)
    c.clip()
  }
  drawRoads(c, roads, s)
  if (s >= 0.115) drawBlocks(c, allBlocks.filter(visible), s)
  c.restore()
  return roads.filter((r) => r[0] && r[1] >= 5).sort((a, b) => b[1] - a[1])
}

// A small vector key for public places. Symbols and type remain screen-sized at any zoom.
const placeStyles = {
  park: ['#269768', 'M0 -6 -5 1 -3 1 -6 4 -1 4 -1 6 1 6 1 4 6 4 3 1 5 1Z'],
  market: ['#307cbf', 'M-5 -2H5L6 5H-6ZM-3 -3V-4A3 3 0 0 1 3 -4V-3H1V-4A1 1 0 0 0 -1 -4V-3Z'],
  health: ['#d24b55', 'M-2 -6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z'],
  hotel: ['#9855ae', 'M-6 -5H-4V0H-2V-3H3Q6 -3 6 0V5H4V3H-4V5H-6Z'],
  school: ['#7961ae', 'M-7 -2 0 -6 7 -2 0 2ZM-4 1 0 3 4 1V4L0 6 -4 4Z'],
  culture: ['#895bbe', 'M-6 -2 0 -6 6 -2ZM-5 -1H-3V3H-5ZM-1 -1H1V3H-1ZM3 -1H5V3H3ZM-6 4H6V6H-6Z'],
  food: ['#db7622', 'M-5 -6H-4V-2H-3V-6H-2V-2H-1V-6H0V-1L-2 1V6H-4V1L-5 -1ZM5 -6V6H3V1H1Q1 -4 5 -6Z'],
  building: ['#66788b', 'M-5 5V-3H-1V-6H4V5H1V2H-1V5ZM-3 -1V0H-2V-1ZM1 -3V-2H2V-3ZM1 -1V0H2V-1Z'],
  civic: ['#557c9d', 'M-6 -2 0 -6 6 -2ZM-5 -1H-3V3H-5ZM-1 -1H1V3H-1ZM3 -1H5V3H3ZM-6 4H6V6H-6Z'],
  airport: ['#427bb8', 'M-1 -5Q0 -8 1 -5L1 -2 7 1V3L1 1V4L3 5V6L0 5 -3 6V5L-1 4V1L-7 3V1L-1 -2Z'],
}
placeStyles.shop = placeStyles.market
const placeOrder = [
  'airport',
  'park',
  'health',
  'market',
  'hotel',
  'culture',
  'school',
  'food',
  'civic',
  'building',
  'shop',
]
const sortedPlaces = landmarks
  .filter((p) => p[3] !== 'district')
  .sort((a, b) => placeOrder.indexOf(a[3]) - placeOrder.indexOf(b[3]))
const prominentPlaces = sortedPlaces.filter(
  ([name, , , kind]) =>
    (kind === 'park' && name.startsWith('Plaza')) || name === 'Torre Caura' || kind === 'airport'
)
const districts = landmarks.filter((p) => p[3] === 'district')
const siteKinds = [
  'park',
  'market',
  'market',
  'park',
  'health',
  'airport',
  'park',
  'park',
  'civic',
  'civic',
  'park',
  'culture',
  'park',
  'building',
  'school',
]
function drawLabels(c, roads, W, H, s) {
  hitLabels = []
  const boxes = [],
    names = new Set()
  const reserve = (x, y, w, h) => boxes.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2])
  function fits(x, y, w, h) {
    const l = x - w / 2,
      t = y - h / 2,
      r = x + w / 2,
      b = y + h / 2
    if (l < 5 || t < 4 || r > W - 5 || b > H - 4) return false
    if (boxes.some((a) => a[2] > l && a[3] > t && a[0] < r && a[1] < b)) return false
    boxes.push([l, t, r, b])
    return true
  }
  function type(text, x, y, ink, stroke = 3.4, halo = '#fffffff2') {
    c.strokeStyle = halo
    c.lineWidth = stroke
    c.strokeText(text, x, y)
    c.fillStyle = ink
    c.fillText(text, x, y)
  }
  function disk(x, y, r, color, line = '#fff', width = 2) {
    c.fillStyle = color
    c.strokeStyle = line
    c.lineWidth = width
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fill()
    c.stroke()
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  for (const id of [
    'finder',
    'views',
    'servicesMap',
    'mapActions',
    'mapDetail',
    'issueDesk',
    'satellite',
    'ruler',
    'credit',
  ]) {
    const el = $(id)
    if (el.hidden) continue
    const { left, top, width, height } = el.getBoundingClientRect()
    reserve(left + width / 2, top + height / 2, width + 12, height + 10)
  }
  const p = target(),
    [px, py] = projectMap(p.x, p.z)
  reserve(px, py, 42, 42)
  const [gx, gz] = projectMap(...waypoint().slice(1, 3))
  const mark = destination !== -3 && hyp(gx - px, gz - py) > 27 && !issueSites.includes(destination)
  if (mark) reserve(gx, gz - 16, 32, 45)
  positionIssues(c, reserve, px, py, W, H, s)

  // River, city and district hierarchy.
  if (s < 0.32) {
    c.font = 'italic 600 14px Arial'
    for (const [name, x, z, rot] of [
      ['Río Orinoco', -4100, -5360, -0.23],
      ['Río Caroní', 5400, 650, -0.86],
    ]) {
      const [u, v] = projectMap(x, z)
      if (fits(u, v, 96, 24)) {
        c.save()
        c.translate(u, v)
        c.rotate(rot)
        type(name, 0, 0, '#2474aa', 3, '#cfeeff')
        c.restore()
      }
    }
    if (s < 0.115) {
      const [u, v] = projectMap(-840, -1940)
      c.font = 'bold 19px Arial'
      if (fits(u, v, 138, 29)) type('Puerto Ordaz', u, v, '#344759', 4)
    }
  }
  function district([name, x, z]) {
    const [u, v] = projectMap(x, z)
    if (u < 0 || v < 0 || u > W || v > H || names.has(name)) return
    const text = name.toLocaleUpperCase('es')
    c.font = 'bold ' + (s < 0.2 ? 11 : 13) + 'px Arial'
    const w = c.measureText(text).width + 32
    if (fits(u, v, w, 34)) {
      names.add(name)
      type(text, u, v, '#667787', 3.5)
      hitLabels.push([...boxes.at(-1), [name, x, z, 'district'], -2])
    }
  }
  if (s < 0.77)
    for (const p of districts) {
      if (s < 0.022 && !['Palua', 'Cambalache', 'Curagua'].includes(p[0])) continue
      if (
        s < 0.13 &&
        ![
          'Alta Vista',
          'Los Olivos',
          'Villa Brasil',
          'Cambalache',
          'Unare III',
          'Castillito',
          'Guaiparo',
          'Villa Asia',
          'Macagua',
          'Manoa',
          'Curagua',
          'Palua',
          'El Guamo',
        ].includes(p[0])
      )
        continue
      district(p)
    }
  function place(point, id = -2) {
    const [name, x, z, kind] = point
    if (names.has(name) || name.length > 52) return
    const [u, v] = projectMap(x, z)
    if (u < 10 || v < 10 || u > W - 10 || v > H - 10) return
    const style = placeStyles[kind] || placeStyles.building,
      ink = style[0]
    const size = id >= 0 || kind === 'park' ? 14 : 13
    c.font = '600 ' + size + 'px Arial'
    const label = name.replace(/^Centro Comercial /, 'C.C. ').replace(/,? C\.A\.$/, '')
    let lines = [label]
    if (c.measureText(label).width > 135) {
      const i = label.indexOf(' ', Math.floor(label.length * 0.36))
      if (i > 0) lines = [label.slice(0, i), label.slice(i + 1)]
    }
    const width = Math.max(...lines.map((l) => c.measureText(l).width)),
      height = lines.length * (size + 2)
    for (const side of [1, -1, 0]) {
      const tx = u + side * (width / 2 + 14),
        ty = side ? v : v + 15 + height / 2
      if (
        !fits(
          side ? u + side * (width / 2 + 2) : u,
          side ? v : v + height / 2 + 2,
          width + (side ? 40 : 12),
          side ? Math.max(height, 20) + 11 : height + 32
        )
      )
        continue
      names.add(name)
      hitLabels.push([...boxes.at(-1), point, id])
      disk(u, v, 10, ink, '#fff', 1.7)
      style[2] ??= new Path2D(style[1])
      c.save()
      c.translate(u, v)
      c.fillStyle = 'white'
      c.fill(style[2], 'evenodd')
      c.restore()
      lines.forEach((line, i) =>
        type(line, tx, ty + (i - (lines.length - 1) / 2) * (size + 2), ink, 3.8)
      )
      return
    }
  }
  if (s > 0.06)
    sites.forEach(([name, x, z], id) => {
      if (
        (issueSites.includes(id) && s < 0.4) ||
        id === 0 ||
        id === 13 ||
        (s < 0.16 && ![1, 3, 5, 12].includes(id))
      )
        return
      place([name, x, z, siteKinds[id]], id)
    })
  if (s > 0.13) for (const item of prominentPlaces) place(item)
  streetNames(c, roads, W, H, s, names, fits, type)
  if (s > 0.12)
    for (const item of sortedPlaces) {
      if (
        (s < 0.25 && item[3] !== 'park') ||
        (s < 0.45 && ['building', 'shop', 'civic', 'food'].includes(item[3]))
      )
        continue
      place(item)
    }
  if (mark) {
    c.save()
    c.translate(gx, gz)
    c.fillStyle = '#de4543'
    c.strokeStyle = 'white'
    c.lineWidth = 1.8
    const pin = new Path2D('M0 0Q-13 -14 -13 -22A13 13 0 1 1 13 -22Q13 -14 0 0Z')
    c.fill(pin)
    c.stroke(pin)
    disk(0, -22, 4, 'white')
    c.restore()
    hitLabels.unshift([gx - 15, gz - 37, gx + 15, gz + 2, waypoint(), destination])
  }
  if (!driving && hyp(car.x - p.x, car.z - p.z) * s > 44) {
    const [u, v] = projectMap(car.x, car.z)
    disk(u, v, 10, '#456485')
    c.fillStyle = '#fff'
    c.font = 'bold 13px Arial'
    c.fillText('P', u, v + 1)
  }
  c.save()
  c.translate(px, py)
  c.rotate(p.a)
  const glow = c.createRadialGradient(0, 0, 3, 0, 0, 52)
  glow.addColorStop(0, '#237afb99')
  glow.addColorStop(1, '#237afb00')
  c.fillStyle = glow
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, 52, -2.25, -0.89)
  c.fill()
  disk(0, 0, 18, '#3180fb28', '#237afb60', 1)
  c.shadowBlur = 5
  c.shadowColor = '#16416880'
  disk(0, 0, 9.4, '#2679f4', '#fff', 3)
  c.restore()
}

function streetNames(c, roads, W, H, s, names, fits, type) {
  if (s < 0.072) return
  const limit = s < 0.18 ? 9 : s < 0.5 ? 8 : 5
  for (const [name, width, , p] of roads) {
    if (
      !name ||
      names.has(name) ||
      width < limit ||
      name.length > 42 ||
      name.startsWith('Estacionamiento')
    )
      continue
    const label = name.replace(/^Avenida /, 'Av. ').replace(/^Carrera /, 'Cra. ')
    const size = s > 0.84 ? 12 : 11
    c.font = (width >= 9 ? '600 ' : '') + size + 'px Arial'
    const textWidth = c.measureText(label).width + 8
    let done = false
    // Try different positions on long straight segments. Join short aligned way segments.
    for (let j = 2; j < p.length && !done; j += 2) {
      const [x, y] = projectMap(p[j - 2], p[j - 1])
      let [u, v] = projectMap(p[j], p[j + 1])
      let len = hyp(u - x, v - y)
      if (!len) continue
      for (let k = j + 2; k < p.length && len < textWidth; k += 2) {
        const [a, b] = projectMap(p[k], p[k + 1])
        if (Math.abs((u - x) * (b - y) - (v - y) * (a - x)) > len * 4) break
        u = a
        v = b
        len = hyp(u - x, v - y)
      }
      if (len < textWidth) continue
      let angle = atan2(v - y, u - x)
      if (Math.abs(angle) > Math.PI / 2) angle += Math.PI
      const dw = Math.abs(cos(angle)),
        dh = Math.abs(sin(angle))
      const mid = clamp(
        ((W / 2 - x) * (u - x) + (H / 2 - y) * (v - y)) / (len * len),
        textWidth / 2 / len,
        1 - textWidth / 2 / len
      )
      for (const t of [mid, 0.5, 0.25, 0.75, 0.12, 0.88]) {
        if (len * Math.min(t, 1 - t) < textWidth / 2 - 0.01) continue
        const a = x + t * (u - x),
          b = y + t * (v - y)
        if (!fits(a, b, dw * textWidth + dh * 16 + 6, dh * textWidth + dw * 16 + 6)) continue
        c.save()
        c.translate(a, b)
        c.rotate(angle)
        type(label, 0, 0, width >= 9 ? '#785527' : '#56636e', 3, width >= 9 ? '#ffecbc' : '#ffffff')
        c.restore()
        names.add(name)
        done = true
        break
      }
    }
  }
}
function positionIssues(c, reserve, px, py, W, H, s) {
  const compact = s < 0.032 || H < 540
  const positions = []
  for (const [i, site] of issueSites.entries()) {
    const pin = $('mapPins').children[i]
    const [x, y] = projectMap(sites[site][1], sites[site][2])
    pin.hidden = x < 0 || y < 0 || x > W || y > H
    if (pin.hidden) continue
    pin.classList.toggle('smallPin', compact)
    // Offset labels from their anchors when the whole city fits on a phone.
    let u = clamp(x, 43, W - 43),
      v = clamp(y, 55, H - 30)
    if (hyp(u - px, v - py) < 46) v += 60
    if (W <= 1020 && u > W - 250 && v < 180) v = 180
    for (const [a, b] of positions) {
      if (Math.abs(u - a) < (compact ? 65 : 87) && Math.abs(v - b) < (compact ? 53 : 74))
        v = b + (v >= b ? 1 : -1) * (compact ? 57 : 78)
    }
    if (hyp(u - x, v - y) > 4) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.strokeStyle = '#36435099'
      c.lineWidth = 1.5
      c.stroke()
    }
    pin.style.left = u + 'px'
    pin.style.top = v + 'px'
    reserve(u, v - 16, compact ? 70 : 92, compact ? 62 : 86)
    positions.push([u, v])
  }
}
