// Tile-indexed public grounds. Both cameras paint the same mapped paths.
// Only the fence profiles, lighting, markings and road wear are inferred.
const groundsGrid = new Map()
function groundsAt(x, z) {
  return groundsGrid.get(Math.floor(x / tile) * 10000 + Math.floor(z / tile))
}
function registerGrounds() {
  function add(data, edge, kind) {
    const [l, t, r, b] = bounds(edge)
    for (let i = Math.floor((l - 3) / tile); i <= Math.floor((r + 3) / tile); i++)
      for (let j = Math.floor((t - 3) / tile); j <= Math.floor((b + 3) / tile); j++) {
        const key = i * 10000 + j
        if (!groundsGrid.has(key)) groundsGrid.set(key, { features: [], rails: [], water: [] })
        groundsGrid.get(key)[kind].push(data)
      }
  }
  // Connect the inferred gate jambs to the ends of the mapped parcel.
  grounds.loyola.runs.push([1866, -377.5, 1871, -379.4], [1862.8, -359.2, 1871, -360.18])
  // End the rail at each guard booth. A straight rail on the parcel line
  // would otherwise cover the west window and leave the east side open.
  for (const run of grounds.italo.runs) {
    if (run[0] === 2232.6 && run[1] === 1502.2) run.splice(0, 2, 2229.8, 1506.3, 2228.6, 1504.8)
    if (run.at(-2) === 2251.1 && run.at(-1) === 1490.4) run.push(2249.5, 1495.3)
  }
  for (const site of Object.values(grounds)) {
    for (const p of site.runs) add(['', 0.3, 0, p], p, 'rails')
    for (const feature of site.features) {
      const [, kind, , p] = feature
      add(feature, p, 'features')
      if (kind === 'swimming_pool') add(p, p, 'water')
    }
    site.bounds = bounds(site.outline)
  }
}
registerGrounds()
function groundsBlock(x, z, r) {
  const cell = groundsAt(x, z)
  if (!cell) return false
  return (
    italoBarrier(x, z, r) ||
    cell.water.some((p) => inside(x, z, p)) ||
    (cell.rails.length > 0 && roadAt(x, z, cell.rails).d < r + 0.14)
  )
}
function isPlayingSurface(x, z) {
  return groundsAt(x, z)?.features.some(
    ([, kind, , p]) =>
      ['pitch', 'swimming_pool', 'track', 'helipad'].includes(kind) && inside(x, z, p)
  )
}
function paintGrounds(c, ox, oz, size) {
  paintLoyola(c, ox, oz, size)
  c.save()
  c.lineCap = 'butt'
  c.lineJoin = 'round'
  for (const site of Object.values(grounds)) {
    if (!touches(ox + size / 2, oz + size / 2, site.bounds, size / 2 + 3)) continue
    for (const [id, kind, sport, p] of site.features) {
      // The stadium has its own raised field and athletics track.
      if (id === 610763505 || kind === 'handrail' || kind === 'fence') continue
      c.beginPath()
      path(c, p)
      if (kind === 'steps') {
        c.setLineDash([0.18, 0.26])
        c.lineWidth = 2.1
        c.strokeStyle = '#928878'
        c.stroke()
        c.setLineDash([])
        continue
      }
      const pool = kind === 'swimming_pool',
        helipad = kind === 'helipad',
        track = kind === 'track'
      c.fillStyle = pool
        ? '#1fb6cc'
        : helipad
          ? '#777674'
          : track
            ? '#b76441'
            : sport === 'tennis'
              ? '#388c88'
              : sport === 'basketball'
                ? '#be764c'
                : '#529738'
      c.fill()
      c.strokeStyle = pool ? '#f6efda' : '#f1edcc'
      c.lineWidth = pool ? 1.1 : track ? 0.6 : 0.32
      c.stroke()
      if (p.length !== 10) continue
      // Affine frame in the court's measured long and short axes.
      let u = p[2] - p[0],
        v = p[3] - p[1],
        a = p[6] - p[0],
        b = p[7] - p[1]
      if (hyp(u, v) > hyp(a, b)) [u, v, a, b] = [a, b, u, v]
      const w = hyp(u, v),
        h = hyp(a, b)
      if (w < 2 || h < 2) continue
      c.save()
      c.transform(u / w, v / w, a / h, b / h, p[0], p[1])
      c.translate(w / 2, h / 2)
      c.beginPath()
      if (pool) {
        if (sport === 'swimming') {
          c.strokeStyle = '#185784'
          for (let i = -4; i <= 4; i++) {
            c.moveTo((i * w) / 10, -h / 2 + 1)
            c.lineTo((i * w) / 10, h / 2 - 1)
          }
        }
      } else if (helipad) {
        c.lineWidth = 0.85
        c.arc(0, 0, w * 0.41, 0, TAU)
        c.fillStyle = '#fcf2cb'
        c.font = 'bold 12px Arial'
        c.textAlign = 'center'
        c.fillText('H', 0, 4)
      } else {
        const tennis = sport === 'tennis'
        c.lineWidth = 0.2
        c.moveTo(-w / 2, 0)
        c.lineTo(w / 2, 0)
        if (tennis) {
          c.rect(-w * 0.38, -h * 0.49, w * 0.76, h * 0.98)
          c.rect(-w * 0.38, -h * 0.27, w * 0.76, h * 0.54)
          c.moveTo(0, -h * 0.27)
          c.lineTo(0, h * 0.27)
        } else {
          c.moveTo(w * 0.13, 0)
          c.arc(0, 0, w * 0.13, 0, TAU)
          for (const side of [-1, 1]) c.rect(-w * 0.27, side * h * 0.5, w * 0.54, -side * h * 0.16)
        }
      }
      c.stroke()
      c.restore()
    }
  }
  c.restore()
}

// Seed surface repairs from the road geometry, including across tile seams.
// This is cosmetic and does not change traction or the player's route.
function paintRepairs(c, x, z, roads) {
  if (
    !Object.values(grounds).some((site) =>
      touches(x + tile / 2, z + tile / 2, site.bounds, tile / 2 + 65)
    )
  )
    return
  c.save()
  for (const [, width, bridge, p] of roads) {
    if (bridge || width < 5) continue
    let seed = Math.round(p[0] * 17 + p[1] * 71)
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    for (let i = 2; i < p.length; i += 2) {
      const u = p[i - 2],
        v = p[i - 1],
        dx = p[i] - u,
        dz = p[i + 1] - v,
        len = hyp(dx, dz)
      if (len < 5) continue
      c.save()
      c.translate(u, v)
      c.rotate(atan2(dz, dx))
      for (const side of [-1, 1]) {
        c.fillStyle = '#d7ae48cc'
        const spans = curbSpans(p, i, (side * width) / 2, 0, len)
        for (const [a, b] of spans) c.fillRect(a, (side * width) / 2 - 0.11, b - a, 0.22)
        for (let j = random() * 7; j < len; j += 4 + random() * 9) {
          c.fillStyle = '#a19c81'
          const size = random() * 1.8
          if (spans.some(([a, b]) => j >= a && j + size <= b))
            c.fillRect(j, (side * width) / 2 - 0.13, size, 0.26)
        }
      }
      for (let j = 4 + random() * 21; j < len - 2; j += 18 + random() * 23) {
        const lane = (random() - 0.5) * width * 0.6
        c.fillStyle = '#292a2c7a'
        c.fillRect(j, lane - 0.68, 1.3 + random() * 2.3, 1.36)
        c.lineWidth = 0.09
        c.strokeStyle = '#202530b8'
        c.beginPath()
        c.moveTo(j, lane)
        for (let k = 1; k <= 6; k++) c.lineTo(j - k * 0.36, lane + k * 0.12 + random() * 0.43)
        c.stroke()
      }
      c.restore()
    }
  }
  c.restore()
}
function perimeterMaterial(T, texture) {
  // A repeat spans three metres. Alpha testing gives an open railing at
  // street scale without tessellating thousands of vertical pickets.
  const map = texture(384, 256, (c) => {
    c.fillStyle = '#d6cbb7'
    c.fillRect(0, 186, 384, 70)
    c.fillStyle = '#8d8677'
    c.fillRect(0, 240, 384, 16)
    c.fillStyle = '#ede4d0'
    c.fillRect(0, 181, 384, 6)
    for (let i = 1; i < 21; i++) {
      c.fillStyle = '#263434'
      c.fillRect(i * 18, 10, 5, 175)
      c.fillStyle = '#516263'
      c.fillRect(i * 18, 10, 1, 175)
    }
    c.fillStyle = '#263434'
    for (const y of [18, 158]) c.fillRect(0, y, 384, 6)
    c.fillRect(0, 0, 12, 192)
    c.fillStyle = '#82735b7a'
    for (let i = 0; i < 115; i++)
      c.fillRect((i * 29) % 384, 190 + ((i * i) % 57), 2 + (i % 8), 1 + (i % 5))
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshLambertMaterial({ map, alphaTest: 0.45, side: T.DoubleSide, vertexColors: true })
}
function buildPerimeter(site, fence, mesh) {
  function rail(p, height, metal) {
    for (let j = 2; j < p.length; j += 2) {
      const x = p[j - 2],
        z = p[j - 1],
        u = p[j],
        v = p[j + 1],
        length = hyp(u - x, v - z)
      if (length < 0.1) continue
      fence.quad(
        [x, 0, z],
        [u, 0, v],
        [u, height, v],
        [x, height, z],
        metal,
        Math.max(1, Math.round(length / 3))
      )
      if (height > 2) {
        const angle = atan2(v - z, u - x)
        prism(mesh, (x + u) / 2, (z + v) / 2, length, 0.23, 0.51, 0.59, 0xaca38d, 0xe9deca, angle)
        for (let k = 0; k < length; k += 12)
          prism(
            mesh,
            x + ((u - x) * k) / length,
            z + ((v - z) * k) / length,
            0.24,
            0.24,
            0,
            height + 0.08,
            0xcbbfa6
          )
      }
    }
  }
  for (const p of site.runs)
    rail(
      p,
      site === grounds.orinokia ? 1.5 : site === grounds.costa ? 1.9 : 2.27,
      site === grounds.loyola ? 0xcbdcc4 : 0xffffff
    )
  for (const [, kind, , p] of site.features) {
    if (kind === 'fence') rail(p, 3, 0xffffff)
    if (kind === 'handrail') rail(p, 1.08, 0xd2d7e0)
  }
  fence.finish()
  mesh.finish()
}
