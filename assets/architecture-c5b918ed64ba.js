// All photos are local. Build each GPU atlas once, allowing image decode to
// complete after the first frame when the network or device is slow.
function onSurface(id, draw) {
  const img = $(id)
  if (img.complete && img.naturalWidth) draw(img)
  else img.addEventListener('load', () => draw(img), { once: true })
}
function surfaceImage(T, id) {
  const map = new T.Texture($(id))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  onSurface(id, () => {
    map.needsUpdate = true
    refreshMap()
  })
  return map
}
function surfaceAtlas(texture, base, patches) {
  const wall = base === 'facades'
  const map = texture(2048, 2048, (c) => {
    c.fillStyle = '#c4b5a1'
    c.fillRect(0, 0, 2048, 2048)
  })
  const ctx = map.image.getContext('2d')
  function update() {
    map.needsUpdate = true
    refreshMap()
  }
  onSurface(base, (img) => {
    ctx.drawImage(img, 0, 0, wall ? 2048 : 1024, wall ? 1024 : 2048)
    update()
  })
  patches.forEach(([id, x, y, w, h], i) => {
    onSurface(id, (img) => {
      // Source rectangles in a 500 x 375 reference frame. Keep specular
      // highlights and local construction details without projecting the sky.
      const sx = img.naturalWidth / 500,
        sy = img.naturalHeight / 375
      ctx.drawImage(
        img,
        x * sx,
        y * sy,
        w * sx,
        h * sy,
        wall ? (i % 2) * 1024 : 1024,
        wall ? 1024 + Math.floor(i / 2) * 512 : i * 512,
        1024,
        512
      )
      update()
    })
  })
  return map
}
const facadeSamples = [
  ['towers', 155, 116, 110, 116],
  ['towers', 358, 112, 74, 120],
  ['brick', 381, 168, 112, 47],
  ['towers', 137, 121, 44, 105],
]
const shopSamples = [
  ['doors', 209, 134, 198, 111],
  ['gallery', 265, 173, 185, 74],
  ['music', 392, 219, 105, 105],
  ['doors', 235, 142, 129, 95],
]

function streetFurniture(d, x, z, dx, dz, seed, shelter) {
  const steel = 0x485962,
    angle = atan2(dz, dx)
  const slab = (u, v, w, depth, y, h, col) =>
    prism(d, x + dx * u - dz * v, z + dz * u + dx * v, w, depth, y, y + h, col, col, angle)
  slab(0, -1.7, 0.36, 0.72, 6.05, 0.16, steel)
  slab(0, -1.69, 0.28, 0.63, 6.02, 0.035, 0xffefc8)
  // Weather shelters, bench slats and a blue stop marker are merged into
  // the same opaque buffer as the neighbouring lamp posts.
  if (shelter) {
    for (const u of [1, 5]) {
      slab(u, 1.85, 0.12, 0.16, 0, 2.72, steel)
      slab(u, 1.36, 0.14, 0.82, 0, 0.44, steel)
    }
    for (let i = 0; i < 4; i++) slab(3, 0.98 + i * 0.18, 4.28, 0.158, 0.42, 0.11, 0xb5875c)
    slab(3, 1.76, 4.28, 0.1, 0.67, 0.32, 0xbf9366)
    slab(3, 1, 4.95, 2.18, 2.62, 0.15, 0x13778a)
    slab(3, -0.09, 4.95, 0.06, 2.52, 0.13, 0xfac946)
    slab(0, -0.13, 0.68, 0.07, 2.2, 0.95, 0x135696)
    slab(0, -0.18, 0.43, 0.06, 2.48, 0.45, 0xf2f1e3)
    slab(0, -0.22, 0.33, 0.04, 2.64, 0.19, 0x135696)
  } else if (seed % 4 === 1) {
    d.pole(x + dx, 0, z + dz, 0.26, 0.82, 0x246b61)
    d.pole(x + dx, 0.82, z + dz, 0.29, 0.06, 0x354943)
  }
}

// Hardscape and sight lines around public entrances. Local +z faces the
// street and +x follows the façade. Draw the approach under road markings.
const forecourts = [
  // x, z, yaw, width, depth, walkway width
  [2015, -100, -2.25, 39, 46, 16],
  [2265, 1573.2, -0.264, 46, 55, 14],
  [-1347.8, 433.85, 0.344, 71, 38, 27],
  [799, -964.4, 0.072, 49, 23, 47],
  [781.5, -950.8, Math.PI - 0.493, 38, 14, 12],
  [3610, -1843, -Math.PI / 2, 72, 85, 26],
  [-810, 232, 0.346, 12, 49, 7],
]
function clearApproach(x, z) {
  if (
    hyp(x + 844, z - 338) < 70 ||
    hyp(x + 5078, z - 1868) < 32 ||
    hyp(x + 52, z - 53) < 14 ||
    navidadGround(x, z) ||
    villaGround(x, z) ||
    recreationGround(x, z) ||
    nearEntrance(x, z, 11) ||
    acrossEntrance(x, z)
  )
    return true
  for (const [u, v, yaw, w, d] of forecourts) {
    if (Math.abs(x - u) + Math.abs(z - v) > 150) continue
    const depth = (x - u) * sin(yaw) + (z - v) * cos(yaw)
    if (depth >= 0 && depth < d && Math.abs((x - u) * cos(yaw) - (z - v) * sin(yaw)) < w * 0.5)
      return true
  }
  return false
}
function pave(c) {
  for (const [x, z, yaw, w, d, path] of forecourts) {
    const apron = Math.min(d, 11)
    c.save()
    c.translate(x, z)
    c.rotate(-yaw)
    c.fillStyle = '#bcae96'
    c.fillRect(-w * 0.5, 0, w, apron)
    c.fillRect(-path * 0.5, apron, path, d - apron)
    c.fillStyle = '#72594e88'
    for (let j = 0; j < d; j += 2.2) {
      const span = j < apron ? w : path
      c.fillRect(-span * 0.5, j, span, 0.082)
      for (const side of [-1, 1]) c.fillRect(side * (span * 0.5 - 0.51), j, 0.32, 2.2)
    }
    for (let j = -Math.floor(w / 4); j <= Math.floor(w / 4); j++)
      c.fillRect(j * 2, 0, 0.069, Math.abs(j * 2) < path * 0.5 ? d : apron)
    c.restore()
  }
}

// OSM nodes are assigned to one tile. Use the nearest carriageway tangent
// for orientation and keep the pole out of moving traffic.
function addStreetDetails(solid, lanes, ox, oz, roads) {
  for (const points of [busStops, signals, crossings]) {
    for (const [x, z] of points) {
      if (x < ox || x >= ox + tile || z < oz || z >= oz + tile) continue
      const r = roadAt(x, z, roads, 5)
      if (r.d > 19 || r.w > 17) continue
      const dx = sin(r.a),
        dz = -cos(r.a)
      const side = points !== busStops || (z - r.z) * dx - (x - r.x) * dz >= 0 ? 1 : -1
      const local = (t, edge, y) => [
        r.x - ox + side * (t * dx - edge * dz),
        y,
        r.z - oz + side * (t * dz + edge * dx),
      ]
      if (points === crossings) {
        for (let e = -r.w / 2 + 0.4; e < r.w / 2 - 0.4; e += 0.91)
          lanes.quad(
            local(-1.6, e, 0.021),
            local(-1.6, e + 0.42, 0.021),
            local(1.6, e + 0.42, 0.021),
            local(1.6, e, 0.021),
            0xece9d7
          )
        continue
      }
      const edge = r.w * 0.5 + 0.85
      const [u, , v] = local(0, edge, 0)
      // Don't put a generated signal in either Loyola access lane.
      if (Math.abs(ox + u - 1860) < 6 && Math.abs(oz + v + 368.4) < 9) continue
      if (blocked(ox + u, oz + v, 0.2) || inLane(ox + u, oz + v, 0.35)) continue
      if (
        points === busStops &&
        [1, 2, 3, 4, 5].some((t) => {
          const [a, , b] = local(t, edge, 0)
          return inLane(ox + a, oz + b, 0.65)
        })
      )
        continue
      solid.pole(u, 0, v, 0.105, points === busStops ? 6.2 : 5.52, 0x455259)
      if (points === busStops) {
        streetFurniture(solid, u, v, dx * side, dz * side, 0, true)
        continue
      }
      const angle = atan2(dz, dx)
      const block = (t, e, w, d, y, h, col) => {
        const [a, , b] = local(t, e, y)
        prism(solid, a, b, w, d, y, y + h, col, col, angle)
      }
      block(0, edge - 1.65, 0.13, 3.5, 5.34, 0.14, 0x46515a)
      block(0, edge - 3.1, 0.39, 0.63, 4.16, 1.36, 0x202629)
      for (let j = 0; j < 3; j++) {
        block(-0.215, edge - 3.1, 0.055, 0.31, 4.26 + j * 0.4, 0.3, [0x37c594, 0x735222, 0x77251d][j])
        block(-0.27, edge - 3.1, 0.19, 0.39, 4.56 + j * 0.4, 0.04, 0x2a3035)
      }
    }
  }
}

// Bake a periodic density field once, shared by the sky and glazed façades.
// The mip chain limits shimmer at the horizon. A full chain occupies 85 KiB.
function cloudDensity(T) {
  const size = 256
  const field = new Float32Array(size * size)
  let state = 17104
  for (let n = 4, amplitude = 0.52; n <= 128; n *= 2, amplitude *= 0.64) {
    const lattice = new Float32Array(n * n)
    for (let i = 0; i < lattice.length; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      lattice[i] = (state / 4294967296 - 0.5) * amplitude
    }
    const smooth = (r) => r * r * (3 - 2 * r)
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        row = Math.floor(v),
        a = row * n,
        b = ((row + 1) % n) * n
      const fy = smooth(v - row)
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          l = Math.floor(u),
          r = (l + 1) % n
        const fx = smooth(u - l)
        const low = lattice[a + l] * (1 - fx) + lattice[a + r] * fx
        const high = lattice[b + l] * (1 - fx) + lattice[b + r] * fx
        field[y * size + x] += low * (1 - fy) + high * fy
      }
    }
  }
  const data = Uint8Array.from(field, (v) => Math.max(0, Math.min(255, 128 + v * 255)))
  const texture = new T.DataTexture(data, size, size, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// Eight columns of windows over four storeys, painted once in a repeating
// sheet. Continuous UVs let the GPU pick mip levels normally while driving.
// The dark border around each bay doubles as a gutter in the mip chain.
function apartmentWindows(T, texture) {
  const sheet = texture(512, 256, (c) => {
    let seed = 2948
    const pick = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    function rect(x, y, w, h, colour) {
      c.fillStyle = colour
      c.fillRect(x, y, w, h)
    }
    for (let unit = 0; unit < 32; unit++) {
      c.save()
      c.translate((unit % 8) * 64, (unit >> 3) * 64)
      const dusk = ['#23242b', '#36454c', '#57575a', '#292529'][unit % 4]
      rect(0, 0, 64, 64, '#202329')
      rect(2, 2, 60, 60, dusk)
      const shade = c.createLinearGradient(0, 0, 0, 64)
      shade.addColorStop(0, 'rgba(8,10,15,.9)')
      shade.addColorStop(0.44, 'rgba(20,22,25,.16)')
      shade.addColorStop(1, 'rgba(41,32,25,.6)')
      if (unit % 3 === 0) {
        // Split curtain, different amount pulled to either side.
        const opening = 12 + pick() * 19
        for (let x = 3; x < 61; x++) {
          if (x > opening && x < opening + 13) continue
          const value = 102 + Math.round(76 * (0.5 + 0.5 * cos(x * 1.22)))
          rect(x, 4, 1, 55, 'rgb(' + value + ',' + (value - 8) + ',' + (value - 15) + ')')
        }
      } else if (unit % 3 === 1) {
        const stop = 14 + pick() * 42
        for (let y = 4; y < stop; y += 3) {
          rect(3, y, 58, 2.7, '#817b71')
          rect(3, y, 58, 1.6, unit % 2 ? '#d3cdbc' : '#acb0ad')
        }
        rect(3, stop, 58, 1.8, '#e9e4d6')
      } else {
        const x = pick() * 24 + 14
        rect(x, 17, 11, 23, '#76868c')
        rect(x + 5, 17, 1, 23, dusk)
        rect(x - 6, 34, 28, 21, '#202027')
        rect(4, 44, 56, 15, '#181c20')
      }
      rect(2, 2, 60, 60, shade)
      const frame = unit % 4 === 1 ? '#b7b4aa' : '#777879'
      rect(31, 2, 2, 60, frame)
      rect(2, 2, 1.6, 60, frame)
      rect(60, 2, 1.6, 60, frame)
      rect(1, 60, 62, 2, frame)
      if (unit % 2 === 0) rect(2, 15, 60, 1.5, frame)
      if (unit % 5 === 0) {
        rect(34, 17, 26, 42, '#10131bcc')
        rect(33, 15, 28, 2, frame)
      }
      c.restore()
    }
  })
  sheet.wrapS = sheet.wrapT = T.RepeatWrapping
  return sheet
}

function skyLighting(shader, density) {
  shader.uniforms.density = { value: density }
  shader.fragmentShader =
    `
    uniform sampler2D density;
    float cloudCover(vec3 ray) {
      vec2 uv=ray.xz*.162/max(.12,ray.y+.105);
      float field=texture2D(density,uv).r;
      field+=.35*(texture2D(density,uv*3.43+.31).r-.5);
      return smoothstep(.508,.661,field)*smoothstep(.01,.18,ray.y);
    }
  ` + shader.fragmentShader
}

;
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

;
// The OSM polygons still drive collisions and picking. Select them by interior
// points so a new extract can change block ordering without moving the model.
const italoWings = new Set()
for (const [x, z] of [
  [2273, 1546],
  [2214, 1591],
  [2255, 1722],
  [2298, 1555],
  [2239, 1557],
  [2213, 1653],
  [2196, 1641],
]) {
  const wing = cell(x, z)[1].find((b) => inside(x, z, b[2]))
  if (wing) italoWings.add(wing)
}

function italoPaving(x, z) {
  return x > 2143 && x < 2323 && z > 1480 && z < 1796
}

function buildItalo({ site }) {
  const cream = 0xf7ebcd,
    steel = 0x425455,
    terracotta = 0xb65436,
    chalk = 0xf6f4e9
  // Gran Salón faces the inner red plaza. Its longitudinal axis differs
  // from both pool decks and the road entrance.
  {
    const { d, box, flat, face, windows, bar, label, tree, scrub, surface } = site(
      29,
      2265,
      1573.2,
      -0.264,
      84
    )
    const copper = 0xa17750
    flat(3, 15, 74, 32, 0.087, 0xaf4029)
    for (let x = -33; x <= 40; x += 4) flat(x, 15, 0.023, 32, 0.091, 0x813a30)
    for (let z = 1; z < 31; z += 4) flat(3, z, 74, 0.023, 0.091, 0x813a30)
    flat(0, 1.5, 42, 5, 0.098, 0x793226)
    // The cantilever shelters the lobby and casts a deep band of shade
    // across the inner edge of the red plaza.
    surface.floor('concrete', 3, 19.8, 74, 22, 0.105, 11, 4, 0xd3513b)
    surface.floor('concrete', 0, 4.3, 48, 8.6, 0.107, 8, 2, 0x843429)
    surface.floor('concrete', -15, 19.8, 3.2, 22, 0.125, 1, 4, 0x9d3b30)
    for (const sign of [-1, 1]) {
      const x = sign * 10
      box(x, 7.79, 6.3, 1.18, 0.1, 0.46, 0x845d44, 0xb09778)
      for (let i = -2; i <= 2; i++) scrub(x + 1.1 * i, 7.74, 1 + 0.16 * cos(i))
    }
    // Recessed lobby, side terraces and three strips of dark glass.
    box(0.6, -30, 38.7, 54, 0, 8.4, 0x83634c)
    box(-29, -9, 20.8, 16, 0, 4.2, 0xb9906d, cream)
    windows(-29, -0.97, 19, 0.7, 3.5, 0x473a2f, 14, 1)
    box(27.7, -30, 15, 40, 0, 1.09, 0xb3957a, 0xd2b498)
    for (let j = 0; j <= 5; j++) d.pole(20.3 + j * 2.9, 1.08, -10.2, 0.045, 0.87, steel)
    bar([20.3, 1.92, -10.2], [34.8, 1.92, -10.2], 0.06, steel)
    flat(29.2, -1, 18.5, 17, 0.12, 0xb9a287)
    for (const side of [-1, 1]) {
      const x = 0.6 + 19.4 * side
      for (const y of [0.6, 3.48, 6.2]) {
        d.quad([x, y, 0], [x, y, -56], [x, y + 1.9, -56], [x, y + 1.9, 0], 0x2b3540)
        box(x, -28, 0.24, 56, y + 1.9, y + 2.66, cream)
      }
      for (let z = -54; z <= 0; z += 2.25) {
        const f = x + side * 0.046
        d.quad([f, 0.5, z], [f, 0.5, z + 0.085], [f, 8.11, z + 0.085], [f, 8.11, z], 0x948063)
      }
    }
    box(-11, 0.5, 15.5, 6.8, 2.7, 7.35, 0xc79d72)
    surface.wall('concrete', -11, 3.94, 15.5, 2.7, 7.35, 5, 2, 0xd8b38d)
    for (const x of [-15, -14.3, -11, -7, -6.3]) face(x, 3.99, 0.11, 2.72, 7.33, 0x856948)
    // Deep reveals, tinted sidelights and the paired entrance portals.
    face(0.4, 1.08, 4.96, 0.21, 4.08, 0x402d21)
    for (const x of [5.1, 8.1, 11.1]) {
      face(x, -2.83, 2.92, 2.12, 4.12, 0x2e2829)
      for (const dx of [-1.36, 0, 1.36]) face(x + dx, -2.77, 0.066, 2.12, 4.12, 0x987b57)
      for (const dx of [-0.13, 0.13]) face(x + dx, -2.74, 0.038, 2.68, 3.22, 0xe4d8bd)
    }
    for (const x of [-16, -12, -8]) d.pole(x, 7.33, 1.13, 0.79, 1.14, 0x956b46)
    for (const x of [-15, -7, 15, 18]) d.pole(x, 0, 1.2, 0.62, 8.45, copper)
    box(-1.3, -0.3, 3.4, 5.5, 0, 8.4, 0xe0c8a0)
    box(17.9, -0.95, 4.1, 4.2, 0, 8.4, copper)
    windows(8, -2.96, 15, 0, 8, 0x2b211d, 9, 2)
    for (let i = 0; i < 12; i++) box(8, 3 - i * 0.49, 13, 0.5, 0, 0.2 + i * 0.18, 0xb2977b, 0xe8d2b6)
    box(13.8, 0.55, 0.42, 5.8, 0.2, 2.2, cream)
    bar([13.8, 1, 3.36], [13.8, 3.3, -2.3], 0.07, steel)
    // Balcony and deep, panelled soffit under the cantilever.
    box(7, 1.9, 16, 5.7, 4.12, 5.36, 0xe5c4a6)
    d.quad([-1, 4.12, 4.75], [15, 4.12, 4.75], [15, 5.36, 5], [-1, 5.36, 5], cream)
    for (let x = -0.94; x < 15; x += 0.51) {
      d.quad(
        [x, 4.12, 4.76],
        [x + 0.028, 4.12, 4.76],
        [x + 0.028, 5.36, 5.01],
        [x, 5.36, 5.01],
        0xba9771
      )
    }
    flat(7, 1.9, 16, 5.7, 4.12, 0x402d24)
    face(7, 5.01, 16, 5.36, 6.15, 0x352c24)
    for (const h of [5.4, 5.62, 6.13]) face(7, 5.04, 16, h, h + 0.061, cream)
    for (let j = -1; j <= 15; j += 2) face(j, 5.05, 0.072, 5.36, 6.17, cream)
    box(6, 1.4, 6.2, 2.7, 6.22, 8.41, 0xc59d72)
    for (const x of [1.1, 12.4]) {
      face(x, 2.84, 4.09, 6.14, 8.29, 0x261b18)
      for (const off of [-1.2, 0.12, 1.34]) face(x + off, 2.92, 0.062, 6.14, 8.29, 0x714c32)
    }
    // Pendant lights beneath the deep upper soffit.
    for (let x = -18; x < 19; x += 5) {
      flat(x, 4.05, 0.39, 0.39, 8.31, 0xe4cea7)
      flat(x, 4.05, 0.26, 0.26, 8.29, 0xf1edcf)
    }
    for (let j = 0; j < 12; j++) flat(1 + j, 3, 0.1, 0.1, 4.09, 0xfff4ac)
    label('Gran Salón', 6, 7.15, 2.8, 4.31, 0.62, null, '#563b27')
    // A splayed cornice with closely spaced concrete sunbreaks on all sides.
    flat(0, -27, 47, 65, 8.35, 0x613a23)
    box(0, -27, 48, 66, 10.56, 13.65, 0x392d23, 0xc0ab91)
    for (const sign of [-1, 1]) {
      for (const axial of [true, false]) {
        const span = axial ? 24 : 33,
          depth = axial ? 33 : 24
        const p = (x, y, r = 0) =>
          axial ? [x, y, sign * (depth + r) - 27] : [sign * (depth + r), y, x - 27]
        d.quad(
          p(-span + 0.5, 8.35, -0.5),
          p(span - 0.5, 8.35, -0.5),
          p(span, 10.56),
          p(-span, 10.56),
          cream
        )
        for (let j = -span + 0.15; j < span; j += 0.85) {
          d.quad(
            p(j, 8.35, -0.491),
            p(j + 0.038, 8.35, -0.491),
            p(j + 0.038, 10.56, 0.01),
            p(j, 10.56, 0.01),
            0xc5a788
          )
          d.quad(
            p(j, 10.56, 0.01),
            p(j, 10.56, 0.54),
            p(j, 13.65, 0.54),
            p(j, 13.65, 0.01),
            axial ? 0x806548 : 0x503a2a
          )
          d.quad(
            p(j, 10.56, 0.54),
            p(j + 0.135, 10.56, 0.54),
            p(j + 0.135, 13.65, 0.54),
            p(j, 13.65, 0.54),
            axial ? 0xa48d70 : 0x6a543f
          )
        }
      }
    }
    box(0, -27, 49.1, 67.1, 13.64, 13.86, 0x80664e, 0xdbc9a8)
    for (const side of [-1, 1]) {
      for (const z of [-59.6, 5.94]) {
        const x = side * 24.21
        box(x, z, 0.65, 0.55, 10.49, 13.71, 0x907459)
        for (let j = 0; j < 3; j++)
          box(x + 0.46 * side, z, 0.38, 0.36, 10.83 + j * 1.16, 11.09 + j * 1.16, 0x373330)
      }
    }
    for (let j = -1; j <= 1; j++) box(j * 10, -34, 7, 16, 13.86, 14.55, 0xa69783, 0xe1d3be)
    for (let j = -18; j <= 19; j += 3) {
      if (j === 3 || j === 6) continue
      d.pole(j, 0, 11.3, 0.058, 1.02, steel)
      box(j + 1.5, 11.3, 3, 0.17, 0.94, 1.11, 0x704635)
      face(j + 1.5, 11.3, 3, 0.12, 0.22, steel)
    }
    // Italian, Venezuelan and club flags at the west end of the plaza.
    for (let i = 0; i < 3; i++) {
      const x = -17 + 3 * i,
        z = 17.1 - 1.9 * i
      d.pole(x, 0, z, 0.055, 8.6, 0xb3b3a0)
      const flag = (u, v) => [
        x - 1.12 * u - 0.42 * v,
        8.34 - 4.62 * v - 0.54 * u * u,
        z + 1.14 * u + 0.21 * sin(8 * u + i) * v,
      ]
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 3; k++) {
          const a = j / 6,
            b = (j + 1) / 6,
            c = k / 3,
            dn = (k + 1) / 3
          const col =
            i === 0
              ? [0x148355, chalk, 0xbe3732][j >> 1]
              : i === 1
                ? [0xe9b731, 0x20408a, 0xc92629][k]
                : chalk
          d.quad(flag(a, c), flag(b, c), flag(b, dn), flag(a, dn), col)
        }
    }
    // Small shield beneath the gallery. The colours identify the club
    // without reproducing an official crest.
    for (const [i, c] of [0x0e683d, cream, 0xab322a].entries()) {
      const x = -1.76 + i * 0.62
      face(x, 2.48, 0.62, 1.64, 2.96, c)
      d.tri([x - 0.31, 1.64, 2.48], [x + 0.31, 1.64, 2.48], [-1.14, 1.1, 2.48], c)
    }
    for (const x of [-13, 8, 16]) {
      d.pole(x, 0, 10.5, 0.075, 3.3, steel)
      bar([x - 0.5, 3.3, 10.5], [x + 0.5, 3.3, 10.5], 0.052, steel)
      for (const s of [-0.51, 0.51]) {
        d.pole(x + s, 3.25, 10.5, 0.223, 0.34, 0xf7efda)
        d.pole(x + s, 3.2, 10.5, 0.134, 0.057, steel)
      }
    }
    for (const x of [-23, -9, 15, 17]) tree(x, 4.1, x === 17 ? 7.3 : 5.5, true)
    for (let i = -6; i <= 6; i++) scrub(-18 + i * 2.1, 9.4, 1.45 + 0.36 * cos(i))
    for (let i = -5; i <= 5; i++) tree(-32, 8 + i * 3, 5.5 + sin(i) * 2)
    box(-45, 30, 24, 14, 0, 3.7, 0xc18e62, terracotta)
    windows(-45, 37.02, 22, 0.7, 3.4, 0x263336, 12, 1)
  }

  // Calle de Los Clubes. Keep the mapped drive-through clear.
  {
    const { box, face, windows, label, tree, flat, surface, scrub } = site(29, 2236, 1504, -2.63, 37)
    box(0, 0, 22, 5.5, 4.52, 5.76, 0xd2bb94, cream)
    flat(0, 0, 22, 5.5, 4.52, 0x8b674b)
    for (const x of [-9.6, 9.6]) {
      box(x, 0, 2.4, 4, 0, 4.52, cream)
      windows(x, 2.03, 2.2, 1.13, 2.72, 0x284252, 3, 1)
      box(x, 2.08, 2.52, 0.32, 0.99, 1.13, 0x80624a)
      box(x, 2.29, 2.88, 0.67, 2.72, 2.88, 0x765034)
      for (const s of [-1, 1]) face(x + s * 0.48, 2.07, 0.056, 1.11, 2.71, 0xd4d1c3)
      const side = Math.sign(x),
        u = x + side * 6.32
      box(u, 1.86, 10.25, 0.45, 0, 0.38, 0x866b54)
      surface.wall('grill', u, 1.88, 10.25, 0.37, 2.82, 4, 1)
      for (let j = -2; j <= 2; j++) {
        box(u + j * 2.5, 1.87, 0.18, 0.32, 0.36, 2.94, 0x665e53)
        scrub(u + j * 2.45, 2.86, 0.98 + 0.12 * sin(j))
      }
      for (let i = 0; i < 4; i++) tree(x * 1.6 + 3.5 * i * Math.sign(x), -0.1, 8 + sin(i) * 2, true)
    }
    for (let j = -1; j <= 1; j++)
      face(j * 7.3, 2.79, 7.3, 4.53, 4.71, [0x1e7250, chalk, 0xb33330][j + 1])
    label('CENTRO ÍTALO VENEZOLANO DE GUAYANA', 0, 5.15, 2.81, 17, 0.98, null, '#362f25')
  }

  function parasol({ d, flat, bar, box }, x, z, striped = false) {
    d.pole(x, 0.08, z, 0.038, 2.63, steel)
    const segments = striped ? 24 : 12
    const color = striped ? [0x1d2a3f, chalk] : [0xe9af3c, 0xd69b2e]
    for (let k = 0; k < 8; k++) {
      const shade = (a) => [
        x + 0.5 + 1.55 * cos((a * TAU) / 8),
        0.104,
        z - 0.34 + 1.32 * sin((a * TAU) / 8),
      ]
      d.tri(shade(k), shade(k + 1), [x + 0.5, 0.104, z - 0.34], 0xab8965)
    }
    function rim(i) {
      return [x + 1.59 * cos((i * TAU) / segments), 2.05, z + 1.59 * sin((i * TAU) / segments)]
    }
    for (let j = 0; j < segments; j++) {
      const a = rim(j),
        b = rim(j + 1)
      if (striped) {
        const lower = (p) => [p[0], 1.86, p[2]]
        const bend = (p) => [x + 0.81 * (p[0] - x), 2.32, z + 0.81 * (p[2] - z)]
        d.tri(bend(a), bend(b), [x, 2.74, z], color[j % 2])
        d.quad(a, b, bend(b), bend(a), color[j % 2])
        d.quad(a, b, lower(b), lower(a), color[j % 2])
      } else d.tri(a, b, [x, 2.66, z], color[j % 2])
    }

    for (let i = 0; i < 10; i++) {
      const p = (k) => [x + 0.58 * cos((k * TAU) / 10), 0.79, z + 0.58 * sin((k * TAU) / 10)]
      d.tri([x, 0.79, z], p(i), p(i + 1), striped ? 0x7c6655 : cream)
    }
    if (striped) d.pole(x, 0.11, z, 0.23, 0.62, cream)
    for (const i of [-1, 1]) {
      const c = x + i * 1.15
      flat(c, z, 0.55, 0.61, 0.5, 0x34496c)
      for (const side of [-0.3, 0.3]) {
        bar([c - i * 0.23, 0.1, z + side], [c + i * 0.34, 1.04, z + side], 0.036, chalk)
        bar([c + i * 0.19, 0.1, z + side], [c - i * 0.24, 0.54, z + side], 0.036, chalk)
      }
      d.quad(
        [c + i * 0.22, 0.5, z - 0.3],
        [c + i * 0.22, 0.5, z + 0.3],
        [c + i * 0.34, 1, z + 0.3],
        [c + i * 0.34, 1, z - 0.3],
        striped ? 0x302426 : 0x3b4a68
      )
    }
  }

  // Olympic pool, 50.5 × 21.9 m. The deck uses the bearing of OSM 138190923.
  // Looking south from the shallow end puts El Mirador on the left.
  {
    const deck = site(29, 2232.2, 1743.2, 0.244, 64)
    const { d, box, flat, flow, bar, tree, surface } = deck
    const blue = 0x347495
    flat(1, 0, 45, 76, 0.08, 0xd9be99)
    for (let x = -20; x <= 20; x += 5) flat(x, 0, 0.1, 76, 0.092, 0xb58361)
    for (let z = -36; z <= 36; z += 6) flat(1, z, 45, 0.11, 0.093, 0xb58361)
    flat(0, 0, 22.64, 51.2, 0.11, chalk)
    flow.quad(
      [-10.95, 0.13, -25.24],
      [10.95, 0.13, -25.24],
      [10.95, 0.13, 25.24],
      [-10.95, 0.13, 25.24],
      0x49bce7,
      3,
      8
    )
    for (let j = -4; j <= 4; j++) {
      const x = j * 2.4
      flat(x, 0, 0.15, 47, 0.152, 0x3282a1)
      for (const s of [-1, 1]) {
        flat(x, 23.46 * s, 1.4, 0.18, 0.153, 0x3282a1)
        box(x, s * 25.67, 0.55, 0.7, 0.1, 0.69, blue, chalk)
      }
    }
    // Eight stepped rows and three radial aisles along the west touchline.
    for (let i = 0; i < 8; i++) {
      const x = -14.3 - i * 0.88,
        h = 0.47 + i * 0.36
      box(x, 1, 0.89, 47, 0, h, 0x803927, 0xcc8050)
      flat(x + 0.36, 1, 0.13, 47, h + 0.01, 0xe7cfa8)
      for (const z of [-15, -1, 13]) {
        const f = x + 0.457
        flat(x, z, 0.89, 1.55, h + 0.018, 0xc5b8a7)
        d.quad(
          [f, h, z - 0.78],
          [f, h, z + 0.78],
          [f, h - 0.36, z + 0.78],
          [f, h - 0.36, z - 0.78],
          0x978f82
        )
      }
      const t = x + 0.45
      d.quad([t, h, 24.5], [t, h, -22.5], [t, h - 0.063, -22.5], [t, h - 0.063, 24.5], 0xf2d5a7)
    }
    // Steel handrail at the upper deck and stair access.
    surface(
      'fence',
      [
        [-21.1, 3, -22.5],
        [-21.1, 3, 24.5],
        [-21.1, 4.16, 24.5],
        [-21.1, 4.16, -22.5],
      ],
      19,
      1
    )
    for (const y of [3.1, 4.19]) bar([-21.1, y, -22.5], [-21.1, y, 24.5], 0.05, steel)
    for (let z = -22; z < 25; z += 3.5) d.pole(-21.1, 3, z, 0.039, 1.24, steel)
    for (const z of [-15, -1, 13]) bar([-14, 0.87, z - 0.61], [-20.94, 3.67, z - 0.61], 0.044, steel)
    // Removable metal platform at the west edge of the lanes.
    box(-8.6, 8.8, 5.55, 1.47, 0.136, 0.31, steel, 0xb2aba0)
    for (const z of [8.12, 9.48]) {
      for (const x of [-11.2, -8.5, -5.9]) d.pole(x, 0.28, z, 0.025, 0.98, steel)
      bar([-11.2, 1.24, z], [-5.9, 1.24, z], 0.029, steel)
      bar([-11.2, 0.68, z], [-5.9, 0.68, z], 0.026, steel)
    }
    for (const z of [-21, -2, 22]) {
      d.pole(-21, 0.15, z, 0.073, 5.54, 0x4a5742)
      d.pole(-21, 5.65, z, 0.21, 0.38, chalk)
    }
    // Retaining wall and open gallery on the opposite terrace.
    box(23.65, -8.5, 12.7, 29, 0.04, 3.27, 0xedd997, 0xe8caa4)
    box(28, -18, 15, 20, 0, 3.25, 0xe0c783)
    box(25, -9, 9, 23, 3.26, 6.5, 0x62432b)
    for (let i = -20; i <= -2; i += 3) {
      d.quad(
        [20.45, 3.6, i],
        [20.45, 3.6, i + 2.82],
        [20.45, 6.44, i + 2.82],
        [20.45, 6.44, i],
        0x213440
      )
      d.quad(
        [17.25, 0.61, i],
        [17.25, 0.61, i + 1.62],
        [17.25, 2.27, i + 1.62],
        [17.25, 2.27, i],
        0xa47542
      )
    }
    for (let i = -22; i < 6; i += 3.4) {
      d.pole(17.5, 3.26, i, 0.043, 1.06, blue)
      d.pole(19.5, 3.27, i, 0.19, 3.54, 0x9f7b40)
    }
    for (const h of [3.58, 3.91, 4.29]) bar([17.48, h, -23], [17.48, h, 6], 0.043, blue)
    const left = [24, 9, -18],
      right = [24, 9, -2]
    for (const s of [-1, 1]) {
      const x = 24 + s * 6.5,
        z = -10 + s * 14
      d.quad([x, 6.58, -24], [x, 6.58, 4], right, left, terracotta)
      d.tri([17.5, 6.58, z], [30.5, 6.58, z], s === 1 ? right : left, 0xcd6e3a)
    }
    box(0, -37.4, 41, 0.68, 0, 0.41, 0x446022, 0x78954b)
    for (const x of [-2.6, 2.6]) box(x, -37.48, 0.29, 0.57, 0.41, 2.28, 0x738e95, 0xd0d1c1)
    bar([-2.6, 2.1, -37.45], [2.6, 2.1, -37.45], 0.11, 0xa7b0b3)
    for (const x of [-12, -5.6, 5.6, 12]) parasol(deck, x, -31.8)
    for (const z of [-21, -15, -3, 4, 11, 18]) parasol(deck, 14.8, z)
    for (const z of [-22, 21]) parasol(deck, -12.5, z)
    for (const x of [-7.4, 7.4]) {
      d.pole(x, 0.1, -34, 0.058, 4.3, 0x285b42)
      d.pole(x, 4.32, -34, 0.172, 0.21, chalk)
    }
    for (const z of [-4, 14]) {
      d.pole(12.32, 0.11, z, 0.074, 3.85, 0x293c32)
      box(12.32, z, 0.36, 0.36, 3.96, 4.18, cream)
    }
    for (const x of [-25, 29]) {
      for (const z of [-29, 32]) {
        d.pole(x, 0, z, 0.099, 14, steel)
        box(x, z, 1.8, 0.3, 13.4, 14.4, steel)
        for (const u of [-0.6, 0, 0.6]) box(x + u, z, 0.5, 0.42, 13.58, 14.18, chalk)
      }
    }
    // Blue steel stair cage and double spiral beside the bleachers.
    // Leave the flume clear of the 20.9 m outer bleacher wall.
    const tower = -29
    for (const x of [tower - 2.25, tower + 2.25])
      for (const z of [5, 9.5]) d.pole(x, 0, z, 0.114, 13.8, blue)
    box(tower, 7.25, 5.2, 5.1, 13.7, 13.89, 0x7c3f32, terracotta)
    for (let i = 0; i < 5; i++) {
      const h = i * 2.57
      box(tower, 7.25, 4.7, 4.7, h, h + 0.16, blue)
      const z1 = i % 2 ? 9.46 : 5,
        z2 = 14.46 - z1
      for (const x of [tower + 2.25, tower - 2.25]) bar([x, h, z1], [x, h + 2.57, z2], 0.065, blue)
      d.quad(
        [tower - 1.25, h, z1],
        [tower + 1.25, h, z1],
        [tower + 1.25, h + 2.57, z2],
        [tower - 1.25, h + 2.57, z2],
        0x94a6ad
      )
      bar([tower + 2.22, h + 1.14, z1], [tower + 2.22, h + 1.14, z2], 0.043, blue)
      bar([tower - 2.25, h, 5], [tower + 2.25, h + 2.57, 5], 0.066, blue)
      for (let j = 1; j < 6; j++) {
        const z = 5 + j * 0.75
        bar([tower + 2.25, h, z], [tower + 2.25, h + 1.13, z], 0.031, blue)
      }
      bar([tower - 2.25, h + 1.12, 5], [tower + 2.25, h + 1.12, 5], 0.05, steel)
      for (let j = 0; j < 10; j++) {
        const z = z1 + ((z2 - z1) * j) / 10
        flat(tower, z, 2.32, 0.45, h + 0.25 + j * 0.257, 0xd4cbc1)
      }
    }
    box(tower, 7.25, 4.75, 4.75, 12.69, 12.85, steel)
    surface(
      'fence',
      [
        [tower + 2.33, 0, 5],
        [tower + 2.33, 0, 9.5],
        [tower + 2.33, 13.68, 9.5],
        [tower + 2.33, 13.68, 5],
      ],
      2,
      5
    )
    surface.wall('fence', tower, 4.91, 4.62, 0.18, 13.68, 2, 5)
    for (let j = 0; j < 5; j++) {
      const y = j * 2.57
      bar([tower + 2.35, y, 4.96], [tower + 2.35, y + 2.56, 9.54], 0.075, 0x487488)
      bar([tower + 2.35, y + 2.56, 4.96], [tower + 2.35, y, 9.54], 0.075, 0x487488)
    }
    for (const [height, r] of [
      [12.75, 6.9],
      [10.3, 5.25],
    ]) {
      box(tower, 10.2, 1.32, 1.85, height - 0.13, height, 0x72abc2)
      const lip = (i, offset = 0, y = 0) => [
        tower + (r + offset) * sin(i * 0.175),
        height - ((height - 0.88) * i) / 84 + y,
        16.22 - (r + offset) * cos(i * 0.175),
      ]
      for (let i = 0; i < 84; i++) {
        d.quad(lip(i, -0.66), lip(i, 0.66), lip(i + 1, 0.66), lip(i + 1, -0.66), 0x539fbc)
        for (const s of [-0.66, 0.66])
          d.quad(lip(i, s), lip(i + 1, s), lip(i + 1, s, 0.71), lip(i, s, 0.71), 0x97cce2)
        if (i % 14 === 3) {
          const [x, y, z] = lip(i)
          d.pole(x, 0, z, 0.115, y, blue)
        }
      }
    }
    flat(tower + 3.6, 20, 7, 7, 0.15, chalk)
    flat(tower + 3.6, 20, 6.5, 6.5, 0.17, 0x39b3d6)
    for (let i = -4; i <= 4; i++) {
      tree(i * 6, 40, 10 + sin(i * 3.8) * 3)
      tree(-37, i * 7, 8 + cos(i) * 3, i % 3 === 0)
    }
  }

  // Family terrace. Preserve the two irregular basins on the ground map.
  // The rectangular basin, fountain jets and promenade are in the foreground.
  {
    const deck = site(29, 2240.25, 1636, 0.471, 102)
    const { d, flow, bar, tree, flat, box, windows, scrub, surface } = deck
    flat(-5, 0, 49, 24, 0.08, 0xd2b58b)
    flat(0, 0, 26.8, 12.8, 0.09, chalk)
    flow.quad(
      [-13.2, 0.11, -5.7],
      [-12.4, 0.11, 5.8],
      [13.1, 0.11, 6],
      [11.9, 0.11, -6.2],
      0x48c7d7,
      3,
      2
    )
    for (const x of [-10, -5, 0, 5, 10]) parasol(deck, x, 8.9, true)
    box(1, -5.5, 20, 1.65, 0.02, 0.89, 0x25618a, 0x36adc2)
    surface.wall('basin', 1, -4.62, 20, 0.12, 0.94, 9, 1, 0x83b6f1)
    box(1, -4.65, 20, 0.16, 0.9, 0.99, 0xcae2dc)
    for (let j = -8; j <= 10; j += 2) {
      const x = j - 0.53
      bar([x, 1.39, -6.21], [x, 1.99, -6.21], 0.035, chalk)
      bar([x, 1.97, -6.21], [x + 1.04, 1.97, -6.21], 0.038, chalk)
      bar([x + 1.04, 1.97, -6.21], [x + 1.04, 1.39, -6.21], 0.035, chalk)
    }
    // Parallel canopy over the loungers between the two pools.
    box(-1, -10.8, 24, 3, 2.97, 3.13, 0xbbb395)
    for (let j = -13; j <= 11; j += 4) {
      d.pole(j, 0.08, -11.21, 0.081, 2.91, 0xede2cb)
      scrub(j, -9.14, 0.94)
    }
    box(1, -6.26, 20, 0.18, 0.89, 1.55, 0xa6ab79)
    for (let j = -8; j <= 10; j += 2) {
      d.pole(j, 1.47, -6.25, 0.029, 0.63, chalk)
      const h = 1.76 + 0.22 * cos(j)
      flow.quad(
        [j - 0.12, 0.88, -5.24],
        [j + 0.12, 0.88, -5.24],
        [j + 0.04, h, -5.24],
        [j - 0.04, h, -5.24],
        0xf0ffff
      )
    }
    bar([-8, 2.08, -6.25], [10, 2.08, -6.25], 0.039, chalk)
    box(-9.6, -5, 2.9, 2.3, 0, 2.02, 0x2a7394, 0x84c9cd)
    surface.wall('basin', -9.6, -3.81, 2.92, 0.19, 2.01, 2, 1)
    for (const x of [-14, -12.8, -10.9, -9.5]) {
      tree(x, -8.67, 5.71 + sin(x), true)
      scrub(x, -7.21, 2.08)
    }
    for (const [x, z, h] of [
      [-9.6, -3.5, 2],
      [-11.9, -2.7, 1.1],
    ]) {
      box(x, z, 1, 4, h, h + 0.1, 0x9ac0aa, chalk)
      for (const s of [-0.5, 0.5]) {
        for (const k of [-1.6, 0.14]) d.pole(x + s, h, z + k, 0.024, 1, chalk)
        bar([x + s, h + 1, z - 1.6], [x + s, h + 1, z + 0.14], 0.029, chalk)
      }
    }
    for (const x of [-18, 18]) {
      box(x, 0, 4, 26, 3.19, 3.4, cream)
      for (let i = -12; i <= 12; i += 4.8) d.pole(x, 0, i, 0.11, 3.24, chalk)
      for (let i = -12; i <= 12; i += 8) tree(x - Math.sign(x) * 2.66, i, 6 + sin(i) * 2, true)
    }
    for (let i = -3; i <= 3; i++) tree(22, 4 * i, 8 + sin(i) * 1.6, i % 2 === 0)
    for (let i = -1; i <= 3; i++) tree(6 * i, -15, 7 + cos(i) * 2, true)
    // Pavilions along the western edge of the deck.
    for (const [x, z, w, l] of [
      [-32, 3, 25, 17],
      [-40.5, -16, 23, 10],
    ]) {
      box(x, z, w, l, 0, 5.9, 0x926347)
      const f = x + w / 2 + 0.02
      for (const h of [0.4, 3.1])
        d.quad(
          [f, h, z - l / 2],
          [f, h, z + l / 2],
          [f, h + 1.99, z + l / 2],
          [f, h + 1.99, z - l / 2],
          0x263b47
        )
      windows(x, z + l / 2 + 0.02, w - 0.4, 2.9, 5.6, 0x223237, 14, 1)
      box(x, z, w + 1.6, l + 1.6, 2.4, 2.78, cream)
      const point = (i, j) => [x + i * (w / 2 + 1), 6, z + j * (l / 2 + 1)]
      for (const s of [-1, 1]) {
        d.quad(point(-1, s), point(1, s), [x + 5, 9, z], [x - 5, 9, z], terracotta)
        d.tri(point(s, 1), point(s, -1), [x + s * 5, 9, z], 0xcd7643)
      }
      box(x, z, w + 2, l + 2, 5.8, 6, 0x543123)
      for (let k = -6; k <= 6; k += 3) d.pole(x + w / 2 + 0.36, 2.78, z + k, 0.093, 3.21, 0x473425)
    }
    // The amphitheatre steps arc around the west side of the open stage.
    box(-60, -40, 8, 14, 0, 0.46, 0x8e887b, 0xe9ddc7)
    for (let i = 0; i < 7; i++) {
      const p = (a, r, y) => [-60 - (10 + i + r) * cos(a), y, -40 + (10 + i + r) * sin(a)]
      const h = 0.39 * (i + 1)
      for (let j = -5; j < 5; j++) {
        const a = j * 0.21,
          b = a + 0.21
        d.quad(p(a, 0, h), p(b, 0, h), p(b, 1, h), p(a, 1, h), 0xa1a197)
        d.quad(p(a, 0, h - 0.39), p(b, 0, h - 0.39), p(b, 0, h), p(a, 0, h), 0x666f6d)
      }
    }
    for (let j = 0; j < 9; j++) tree(-79, -49 + j * 3, 9 + sin(j) * 2)
    for (const x of [-26, -19, -12, -5]) parasol(deck, x, -16, true)
  }
}

;
// Parque La Navidad, between Carrera Macagua and Av. Las Américas.
// The two sculptures are 224 m apart. Keep independent bounds so an arrival at
// the mill doesn't force the aluminum tree or promenade into the street pass.
const navidadSoldiers = [
  [510.1, -274.4],
  [502.9, -291],
  [496.6, -312.9],
  [483.2, -348],
  [480.7, -354.6],
  [462.7, -408],
  [452.6, -439.3],
]
const navidadCanes = [
  [506.2, -282],
  [499.5, -300.1],
  [490.8, -334.3],
  [474.4, -370.7],
  [468.4, -387.7],
  [456.7, -424.2],
  [453.9, -451],
]

function navidadGround(x, z) {
  if (x < 441 || x > 573 || z < -521 || z > -246) return false
  if (z < -459) return x > 460 && x < 555
  return (
    hyp(x - 526, z + 271) < 27 ||
    Math.abs(x - (510 + 0.35 * (z + 274))) < 5 ||
    hyp(x - 484, z + 375) < 11 ||
    hyp(x - 559, z + 343) < 6
  )
}

function navidadBarrier(x, z, r) {
  if (x < 441 || x > 573 || z < -529 || z > -246) return false
  if (z < -460) {
    if (hyp(x - 502, z + 494) < 4.44 + r) return true
    // Both fence runs lie on x + z = -13. Leave the 13 m gate clear.
    return (
      Math.abs(x + z + 13) < Math.SQRT2 * (r + 0.056) &&
      ((x >= 463 && x <= 493) || (x >= 506 && x <= 514))
    )
  }
  if (
    hyp(x - 526, z + 271) < 6.6 + r ||
    hyp(x - 484, z + 375) < 4.4 + r ||
    hyp(x - 559, z + 343) < 1.6 + r
  )
    return true
  for (const [a, b] of navidadSoldiers) if (hyp(x - a, z - b) < 0.66 + r) return true
  for (const [a, b] of navidadCanes) if (hyp(x - a, z - b) < 0.36 + r) return true
  return false
}

function buildNavidad({ site }) {
  const ivory = 0xf8e9c6,
    beam = 0x573427,
    iron = 0x272837
  // Molino de la Navidad, OSM way 676670495. North-facing lattice sails,
  // six corrugated faces and a timber entrance on the opposite elevation.
  {
    const { band, box, d, face, bar, tree, surface, scrub } = site(111, 502, -494, 0, 57)
    // The red earth around the foundation stops before the concrete path.
    const dirt = (j, inner) => {
      const a = (TAU * j) / 49,
        r = (inner ? 6.2 : 11.3) + sin(a * 5 + 0.6) * 0.93 + 0.45 * sin(13 * a)
      return [r * sin(a), inner ? 0.055 : 0.045, r * cos(a)]
    }
    for (let j = 0; j < 49; j++) {
      d.quad(
        dirt(j, true),
        dirt(j + 1, true),
        dirt(j + 1, false),
        dirt(j, false),
        j % 3 ? 0xb39763 : 0xbca06a
      )
      d.tri(dirt(j, true), dirt(j + 1, true), [0, 0.063, 0], 0xc19b69)
      const patched = (n, outer) => {
        const [x, y, z] = dirt(n, !outer)
        return [x, y + 0.014, z]
      }
      surface(
        'soil',
        [patched(j, false), patched(j + 1, false), patched(j + 1, true), patched(j, true)],
        0.34,
        1.3,
        j % 3 ? 0xf8e7d3 : 0xf3e2c6
      )
      if (j % 6 === 0) {
        const [x, , z] = dirt(j, false)
        if (Math.abs(x) > 2.65) scrub(x, z, 0.27 + 0.13 * sin(x), 0xada35e)
      }
    }
    box(0, 8.56, 2.5, 6.68, 0.036, 0.08, 0xc9b899)
    surface.floor('pavement', 0, 8.56, 2.5, 6.68, 0.094, 1, 3)
    surface.floor('soil', 0, 0, 11.53, 11.53, 0.085, 3, 3)
    for (const s of [-1, 1]) {
      bar([s * 1.29, 0.145, 5.27], [s * 1.29, 0.11, 11.84], 0.047, 0xc3aa90)
      for (let i = 0; i < 5; i++) {
        const x = s * (6.38 + 1.32 * i),
          z = 7.61 + 1.12 * sin(i * 6.73)
        surface.wall('grass', x, z, 0.79, 0.035, 0.42 + 0.17 * cos(i), 1, 1, 0xcfc388)
      }
    }
    const mesh = 0x466453
    // Leave access gaps on both pedestrian approaches.
    function fence(x, z, u, v, n) {
      const point = (i, h) => [x + ((u - x) * i) / n, h, z + ((v - z) * i) / n]
      for (let h of [0.24, 1.73]) bar(point(0, h), point(n, h), 0.024, mesh)
      for (let i = 0; i <= n; i++) {
        const p = point(i, 0)
        d.pole(p[0], 0, p[2], 0.044, 1.91, mesh)
        if (i % 3 === 0 && i < n) bar(point(i, 1.73), point(i + 1, 0.24), 0.028, mesh)
        if (i < n)
          surface(
            'fence',
            [point(i, 0.24), point(i + 1, 0.24), point(i + 1, 1.73), point(i, 1.73)],
            2.6,
            1.4,
            0x9eac8d
          )
      }
    }
    fence(-39, 18, -9, -12, 13)
    fence(4, -25, 12, -33, 3)
    box(0, 0, 10.5, 10.5, 0, 0.14, 0x287449, 0x459963)
    band(0, 0, 4.65, 0.14, 4.65, 0.26, beam, 6)
    band(0, 0, 4.68, 2.86, 5.27, 3.05, 0x492128, 6)
    band(0, 0, 5.27, 3.04, 5.27, 3.36, 0x832726, 6)
    for (let side = 0; side < 6; side++) {
      const a = (side * TAU) / 6,
        b = ((side + 1) * TAU) / 6
      // u follows a single face. Trim and windows share the taper.
      function panel(u, v, y, h, color, offset = 0, tile) {
        function point(t, l) {
          const r = (l < 3.05 ? 4.65 : 5.27 - 0.118 * (l - 3.32)) + offset
          return [r * (sin(a) * (1 - t) + sin(b) * t), l, r * (cos(a) * (1 - t) + cos(b) * t)]
        }
        const q = [point(u, y), point(v, y), point(v, h), point(u, h)]
        if (tile) surface(tile, q, 2.25, 3.39, color)
        else d.quad(...q, color)
      }
      panel(0, 1, 0.26, 3, 0xfff3d8)
      panel(0, 1, 2.7, 3, 0xc5af95, 0.014)
      const atDoor = side === 0 || side === 5
      for (const s of [0.25, 0.75]) {
        if (atDoor && (side === 0 ? s < 0.5 : s > 0.5)) continue
        panel(s - 0.09, s + 0.09, 1.19, 2.36, beam, 0.026)
        panel(s - 0.074, s + 0.074, 1.25, 2.3, atDoor ? 0x975830 : 0x292738, 0.038)
        for (const dx of [-0.04, 0, 0.04])
          panel(s + dx - 0.004, s + dx + 0.004, 1.24, 2.32, atDoor ? beam : 0x684848, 0.05)
      }
      if (atDoor) {
        for (const h of [0.23, 1.05, 2.29]) panel(0, 1, h, h + 0.14, beam, 0.056)
        panel(0.0, 0.036, 0.2, 3, beam, 0.06)
        panel(0.964, 1, 0.2, 3, beam, 0.06)
        const tx = side === 0 ? 1 : -1
        for (const h of [0.39, 1.03])
          bar([tx * 1.5, h, 3.88], [tx * 4.04, 1.42 - h, 2.39], 0.065, beam)
      }

      panel(0, 1, 3.3, 14.7, 0xa73428)
      panel(0, 1, 3.3, 14.6, side % 2 ? 0xf7dadd : 0xf8e6de, 0.017, 'brickRed')
      for (let h = 4.05; h < 14; h += 0.9) panel(0.02, 0.98, h, h + 0.017, 0x753029, 0.031)
      panel(0, 1, 14.05, 14.7, 0x681f24, 0.035)
      panel(-0.016, 0.023, 3.27, 14.55, ivory, 0.062)
      panel(0.022, 0.03, 3.3, 14.53, 0x70291f, 0.063)
      for (let i = 0; i < 3; i++) {
        const y = [5.36, 9.39, 12.5][i]
        for (let j = 0; j < 3 - i; j++) {
          const s = 0.5 + (j - (2 - i) / 2) * 0.265,
            w = 0.066 + i * 0.007
          panel(s - w - 0.012, s + w + 0.012, y, y + 1.09, ivory, 0.052)
          panel(s - w, s + w, y + 0.055, y + 1.035, 0x24202a, 0.068)
          panel(s - w, s + w, y + 0.06, y + 0.16, 0x403139, 0.079)
          panel(s - w - 0.014, s + w + 0.014, y - 0.035, y + 0.049, 0xd1b295, 0.11)
          panel(s - w - 0.01, s + w + 0.01, y - 0.11, y - 0.036, 0x6c2721, 0.09)
          panel(s - w + 0.008, s + w - 0.008, y + 0.95, y + 1.02, 0x4f3835, 0.089)
        }
      }
    }
    box(0, 4.21, 3.28, 0.94, 0.14, 2.82, beam)
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * 0.184
      face(x, 4.71, 0.179, 0.21, 2.63, [0x824525, 0x915632, 0x7a452a, 0x8b5033][i % 4])
    }
    for (const side of [-1, 1]) {
      face(side * 0.09, 4.725, 0.08, 1.28, 1.51, iron)
      for (let i = 0; i < 7; i++) {
        const x = side * (0.118 + i * 0.181)
        face(x, 4.719, 0.007, 0.29, 2.54, 0x552d1f)
        face(x + 0.013, 4.717, 0.014, 0.27, 2.54, 0xae6334)
      }
      box(side * 0.09, 4.79, 0.053, 0.103, 1.28, 1.51, 0x372219)
      box(side * 1.51, 4.73, 0.18, 0.12, 0.14, 2.67, 0x4d261a)
      box(side * 1.61, 4.63, 0.14, 0.27, 0.14, 0.41, 0x805137)
      box(side * 0.82, 4.73, 1.63, 0.23, 2.67, 2.74, 0x936238)
      for (const y of [0.45, 2.37]) face(side * 1.3, 4.72, 0.32, y, y + 0.085, ivory)
    }
    // The cap has flat front and rear faces above the corners of the body.
    // Offset the octagon half a face so the folded trim sits on the slope.
    for (let i = 0; i < 8; i++) {
      function corner(j, r, h) {
        const a = ((j + 0.5) * TAU) / 8
        return [r * sin(a), h, r * cos(a)]
      }
      const eave = (r, b, R, t, col) =>
        d.quad(corner(i, r, b), corner(i + 1, r, b), corner(i + 1, R, t), corner(i, R, t), col)
      eave(3.4, 14.32, 4.85, 14.4, 0x221e26)
      eave(4.85, 14.4, 4.66, 15.62, 0x30303a)
      eave(4.66, 15.62, 2.45, 18.15, i % 2 ? 0x393846 : 0x3e3c46)
      eave(4.89, 14.35, 4.91, 14.46, 0x2b2630)
      eave(4.72, 15.58, 4.71, 15.63, 0x50484b)
      for (let j = 1; j < 4; j++) {
        const t = j * 0.25
        const p = (r, h) => corner(i, r, h).map((a, k) => a * (1 - t) + corner(i + 1, r, h)[k] * t)
        bar(p(4.701, 15.61), p(2.48, 18.16), 0.015, 0x514f56)
      }
      d.tri(corner(i, 2.45, 18.15), corner(i + 1, 2.45, 18.15), [0, 18.16, 0], iron)
      bar(corner(i, 4.66, 15.62), corner(i, 2.45, 18.15), 0.035, 0x24242b)
    }
    const folded = [
      [-0.9, 17.24, 3.29],
      [-0.34, 16.29, 4.09],
      [0.31, 17.24, 3.29],
      [0.9, 16.29, 4.09],
    ]
    for (let k = 1; k < folded.length; k++) bar(folded[k - 1], folded[k], 0.116, ivory)
    for (const s of [-1, 1]) {
      box(s * 2.21, 3.69, 0.55, 0.28, 14.12, 14.46, iron)
      face(s * 2.21, 3.84, 0.43, 14.18, 14.34, ivory)
    }
    // Keep the sails open from both sides, including the wire stays. Flat
    // lattice strips share one mesh and avoid individual shadow casters.
    box(0, -4.84, 0.68, 1.8, 14.79, 15.5, iron)
    box(0, -5.91, 1.7, 0.48, 14.3, 16, 0x171e2a)
    for (const x of [-0.71, 0.71])
      for (const h of [14.49, 15.8]) box(x, -6.17, 0.097, 0.1, h, h + 0.1, 0x5d6976)
    const rotor = (a, r, w) => [r * sin(a) + w * cos(a), 15.15 + r * cos(a) - w * sin(a), -5.85]
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.098,
        c = [0x1458a7, 0xfff9ed, 0xfc3e49, 0xffc433][i]
      function strip(r, R, w, W) {
        d.quad(rotor(a, r, w), rotor(a, r, W), rotor(a, R, W), rotor(a, R, w), c)
      }
      bar(rotor(a, 0.62, 0), rotor(a, 11.12, 0), 0.108, c)
      for (const edge of [-0.71, 0.71]) {
        const A = rotor(a, 0.8, edge),
          B = rotor(a, 11.13, edge)
        d.quad(A, B, [B[0], B[1], -5.66], [A[0], A[1], -5.66], c)
      }
      for (let j = 0; j <= 3; j++) {
        const w = (j - 1.5) * 0.442
        strip(0.77, 11.15, w - 0.054, w + 0.054)
      }
      for (let j = 0; j < 5; j++) {
        const h = 0.87 + 2.52 * j
        bar(rotor(a, h, -0.72), rotor(a, h, 0.72), 0.044, c)
      }
      for (let n = 0; n <= 35; n++) {
        const r = 0.8 + n * 0.294
        strip(r - 0.04, r + 0.04, -0.7, 0.7)
      }
      bar(rotor(a, 3.87, 0.66), rotor(a + TAU / 4, 3.87, -0.66), 0.024, iron)
    }
    for (const [x, z, h] of [
      [20, -3, 5.4],
      [16, 7, 6],
      [-17, 3, 5],
      [-11, 16, 4.6],
      [12, 25, 5.7],
      [20, 20, 7.1],
    ])
      tree(x, z, h)
  }
  // Alejandro Otero's aluminum tree (676670474). Ten rings of suspended
  // vanes leave gaps through to the wire diagonals and central shaft.
  {
    const { box, band, bar, d, tree, surface, scrub } = site(111, 526, -271, 0, 84)
    const steel = [0x798f9a, 0xf7eaca, 0xcbcbcb, 0xe8dfd9, 0x97afbd, 0xecebe9]
    box(0, 0, 4.2, 4.2, 0, 0.12, 0xb2a790)
    surface.floor('pavement', 0, 0, 4.21, 4.21, 0.138, 1.5, 1.5)
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14
      const x = 10 * sin(a),
        z = 10 * cos(a)
      if (z < 4) scrub(x, z, 1.25 + 0.32 * cos(a * 4), 0x6b864f)
    }
    band(0, 0, 0.64, 0.12, 0.34, 0.69, 0xc8c6c1, 10)
    band(0, 0, 0.34, 0.69, 0.17, 19.9, steel[0], 10)
    for (let j = 0; j < 10; j++) {
      const y = 1.78 + j * 1.77,
        r = 7.17 - j * 0.741,
        n = Math.max(1, Math.round(r * 0.67))
      const axis = (a, h) => [sin(a) * r, h, cos(a) * r]
      for (let side = 0; side < 8; side++) {
        const a = (side * TAU) / 8,
          b = ((side + 1) * TAU) / 8
        const A = axis(a, y),
          B = axis(b, y)
        bar(A, B, 0.069, 0xe1ded6)
        bar(axis(a, y + 1.74), axis(b, y + 1.74), 0.048, 0x9a9ba2)
        bar(A, [0, y, 0], 0.038, steel[0])
        d.quad(A, axis(b, y + 1.69), axis(b, y + 1.74), axis(a, y + 0.05), steel[2])
        bar(A, axis(a, y + 1.77), 0.031, steel[0])
        d.quad(B, axis(a, y + 1.69), axis(a, y + 1.74), axis(b, y + 0.05), steel[1])
        const step = (r * sin(TAU / 16)) / n
        for (let k = 0; k < n; k++) {
          // Alternating sheet angles pick up the sun on different faces.
          const t = (k + 0.5) / n,
            x = A[0] * (1 - t) + B[0] * t,
            z = A[2] * (1 - t) + B[2] * t
          const angle = (a + b) / 2 + 0.96 * sin(side * 11 + k * 4 + j * 2.8)
          const u = step * cos(angle) * 0.82,
            v = -step * sin(angle) * 0.82
          function point(f, h) {
            return [x + f * u, y + h, z + f * v]
          }
          d.quad(
            point(-0.88, 0.18),
            point(1, 0.18),
            point(1, 1.68),
            point(-0.88, 1.68),
            steel[(k + side + j) % 6]
          )
          d.quad(point(-1, 0.18), point(-0.88, 0.18), point(-0.88, 1.68), point(-1, 1.68), 0xffefdb)
          const polished = (f, h) => [
            x + f * u - (0.021 * v) / step,
            y + h,
            z + f * v + (0.021 * u) / step,
          ]
          surface(
            'aluminum',
            [polished(-0.87, 0.18), polished(1, 0.18), polished(1, 1.68), polished(-0.87, 1.68)],
            1,
            1,
            steel[(k + side + j * 2) % 6]
          )
          bar(point(-0.83, 0.17), point(-0.83, 1.69), 0.018, 0xabaeb3)
        }
      }
    }
    // A folded five-point star, turned towards Carrera Macagua.
    function star(i) {
      const a = (i * TAU) / 10,
        w = i % 2 ? 0.49 : 1.09
      return [0.37 * w * sin(a), 20.59 + w * cos(a), 0.93 * w * sin(a)]
    }
    for (let j = 0; j < 10; j++) {
      d.tri(star(j), star(j + 1), [-0.21, 20.59, 0.085], j % 2 ? steel[0] : steel[1])
      d.tri(star(j), star(j + 1), [0.21, 20.59, -0.085], j % 2 ? steel[1] : steel[0])
      bar(star(j), star(j + 1), 0.033, 0xfff1c1)
    }
    // Painted light standard and white pickets at the ceremonial side.
    d.pole(-5, 0, 8, 0.073, 4.5, 0xab352c)
    band(-5, 8, 0.17, 4.23, 0.3, 4.51, 0xfff3d2, 7)
    band(-5, 8, 0.39, 4.51, 0, 4.73, 0xa83829, 7)
    for (let i = 0; i < 19; i++) {
      const x = -10.3 + i * 0.24,
        z = -2.25 + i * 0.19
      d.quad(
        [x - 0.09, 0, z - 0.075],
        [x + 0.09, 0, z + 0.075],
        [x + 0.09, 0.73, z + 0.075],
        [x - 0.09, 0.73, z - 0.075],
        ivory
      )
      d.tri([x - 0.09, 0.73, z - 0.075], [x + 0.09, 0.73, z + 0.075], [x, 0.9, z], ivory)
    }
    for (const y of [0.22, 0.59]) bar([-10.3, y, -2.25], [-5.98, y, 1.17], 0.038, ivory)
    for (const [x, z, h] of [
      [14, -11, 10],
      [12, 7, 6.6],
      [18, 1, 9],
      [2, -13, 6],
      [-14, -11, 7.5],
      [-4, 13, 5],
      [23, -9, 8],
    ])
      tree(x, z, h)
    // El Pozo de la Felicidad, on the eastern spur of the footpath.
    band(33, -72, 1.57, 0, 1.57, 1.05, 0xa36144, 12)
    band(33, -72, 1.72, 1.05, 1.1, 1.13, ivory, 12)
    band(33, -72, 1.15, 0.91, 0, 0.91, 0x215568, 12)
    for (let i = 0; i < 12; i++) {
      const point = (j, y) => [33 + 1.584 * sin((j * TAU) / 12), y, -72 + 1.584 * cos((j * TAU) / 12)]
      surface('brick', [point(i, 0), point(i + 1, 0), point(i + 1, 1.05), point(i, 1.05)], 0.43, 0.5)
    }
    for (const s of [-1, 1]) {
      box(33 + s * 1.36, -72, 0.19, 0.19, 1, 2.74, beam)
      d.quad(
        [33, 3.67, -73.56],
        [33 + s * 1.68, 2.56, -73.56],
        [33 + s * 1.68, 2.56, -70.44],
        [33, 3.67, -70.44],
        0x99362c
      )
    }
    bar([31.6, 2.1, -72], [34.4, 2.1, -72], 0.08, beam)
    d.pole(33, 1.03, -72, 0.017, 1.08, iron)
  }
  // The OSM footways are already in the road mesh. Place artwork at the
  // surveyed nodes, keeping the promenade and gates walkable.
  {
    const { box, d, band, bar, tree } = site(111, 490, -380, 0, 123)
    const red = 0xc33126,
      gold = 0xe9b742,
      navy = 0x17314f
    for (const [u, v] of navidadSoldiers) {
      const x = u - 490,
        z = v + 380
      band(x, z, 0.69, 0, 0.61, 0.28, 0x7a7767, 8)
      band(x, z, 0.61, 0.28, 0, 0.28, ivory, 8)
      for (const s of [-1, 1]) {
        const a = x + 0.067 * s,
          b = z + 0.186 * s
        d.pole(a, 0.3, b, 0.145, 1.16, ivory)
        d.pole(a, 0.29, b, 0.15, 0.61, iron)
        box(a - 0.07, b + 0.02, 0.42, 0.245, 0.28, 0.44, iron, iron, -0.35)
        d.pole(x + 0.154 * s, 1.39, z + 0.422 * s, 0.115, 0.87, red)
        d.pole(x + 0.154 * s, 1.37, z + 0.422 * s, 0.115, 0.18, ivory)
      }
      band(x, z, 0.36, 1.35, 0.418, 2.28, red, 8)
      band(x, z, 0.42, 2.28, 0.28, 2.38, gold, 8)
      band(x, z, 0.391, 1.51, 0.395, 1.62, iron, 8)
      d.pole(x, 2.36, z, 0.326, 0.62, 0xd99f6a)
      band(x, z, 0.37, 2.94, 0.42, 3.65, navy, 8)
      band(x, z, 0.42, 3.65, 0, 3.68, navy, 8)
      band(x, z, 0.397, 2.95, 0.396, 3.04, gold, 8)
      band(x, z, 0.429, 3.54, 0.432, 3.6, gold, 8)
      for (const s of [-1, 1]) {
        box(x - 0.294 + 0.04 * s, z + 0.107 + 0.107 * s, 0.049, 0.053, 2.66, 2.74, iron)
        bar(
          [x - 0.36 + 0.071 * s, 1.76, z + 0.13 + 0.196 * s],
          [x - 0.38 - 0.071 * s, 2.23, z + 0.14 - 0.196 * s],
          0.044,
          ivory
        )
      }
    }
    for (const [u, v] of navidadCanes) {
      const x = u - 490,
        z = v + 380
      for (let n = 0; n < 10; n++) d.pole(x, n * 0.28, z, 0.14, 0.28, n % 2 ? ivory : red)
      function hook(n) {
        const a = (n * TAU) / 20,
          offset = 0.48 * (1 - cos(a))
        return [x + offset * 0.34, 2.8 + 0.48 * sin(a), z + offset * 0.94]
      }
      for (let n = 0; n < 10; n++) bar(hook(n), hook(n + 1), 0.14, n % 4 < 2 ? red : ivory)
    }

    // Roundabout and small lookout along the western bend.
    band(-6, 5, 4.75, 0.06, 4.75, 0.36, red, 16)
    band(-6, 5, 4.75, 0.36, 0, 0.36, 0xc59259, 16)
    band(-6, 5, 0.49, 0.36, 0.54, 4.8, red, 8)
    for (let i = 0; i < 16; i++) {
      const onRing = (j, y, r) => [-6 + sin((j * TAU) / 16) * r, y, 5 + cos((j * TAU) / 16) * r]
      d.tri(onRing(i, 3.51, 4.97), onRing(i + 1, 3.51, 4.97), [-6, 5.22, 5], i % 2 ? ivory : red)
      d.quad(
        onRing(i, 3.51, 4.97),
        onRing(i + 1, 3.51, 4.97),
        onRing(i + 1, 3.19, 4.97),
        onRing(i, 3.19, 4.97),
        gold
      )
      if (i % 2 === 0) {
        const [x, , z] = onRing(i, 0.36, 3.75)
        d.pole(x, 0.36, z, 0.049, 3.51, gold)
        box(x, z, 0.93, 0.38, 0.98, 1.26, i % 4 ? navy : red, ivory, (i * TAU) / -16)
      }
    }
    for (const x of [-16.5, -12.5]) for (const z of [-15, -11]) d.pole(x, 0, z, 0.16, 6, beam)
    box(-14.5, -13, 4.57, 4.57, 3.28, 3.52, beam)
    band(-14.5, -13, 4.14, 5.75, 0, 7.44, 0xa23b23, 4)
    for (let k = 0; k < 4; k++) {
      const corner = (i, y) => [
        -14.5 + 2 * (i % 4 < 2 ? 1 : -1),
        y,
        -13 + 2 * (i % 4 === 0 || i % 4 === 3 ? 1 : -1),
      ]
      for (const h of [3.92, 4.43]) bar(corner(k, h), corner(k + 1, h), 0.059, beam)
      bar(corner(k, 0), corner(k + 1, 3.29), 0.09, beam)
    }

    // The sand play areas sit on opposite sides of the mill's approach.
    for (const [x, z, r] of [
      [-11, -85, 8.1],
      [47, -102, 8.8],
      [-25, -62, 4.5],
    ]) {
      band(x, z, r, 0.061, 0, 0.061, 0xe1b883, 12)
      band(x, z, r + 0.17, 0.068, r, 0.071, 0xb36940, 12)
      const h = r > 5 ? 3.44 : 2.15
      d.quad(
        [x - 0.53, 0.08, z + h],
        [x + 0.53, 0.08, z + h],
        [x + 0.53, h, z],
        [x - 0.53, h, z],
        0xb4b5ad
      )
      for (const s of [-0.54, 0.54]) {
        bar([x + s, 0.08, z + h], [x + s, h, z], 0.094, red)
        bar([x + s, h + 0.58, z], [x + s, 0, z - h / 2], 0.063, red)
        d.pole(x + s, 0.08, z, 0.073, h + 0.53, red)
      }
      for (let i = 1; i < 9; i++)
        bar(
          [x - 0.55, (i * h) / 9, z - (h - (i * h) / 9) * 0.5],
          [x + 0.55, (i * h) / 9, z - (h - (i * h) / 9) * 0.5],
          0.043,
          iron
        )
      if (r > 5) {
        const frame = (side, end) => [x + 3 + side * 1.6, end ? 0 : 2.71, z + end * 1.4]
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) bar(frame(s, t), frame(s, 0), 0.054, red)
          for (const dx of [-0.25, 0.25]) d.pole(x + 3 + s * 0.72 + dx, 0.62, z, 0.017, 2.1, iron)
          box(x + 3 + s * 0.72, z, 0.56, 0.32, 0.54, 0.62, navy)
        }
        bar(frame(-1, 0), frame(1, 0), 0.066, red)
      }
    }
    // Short red lamps and paired floodlights follow the playground path.
    for (const [x, z] of [
      [-15, -78],
      [-15, -38],
      [6, -51],
      [-23, -72],
      [22, -12],
      [29, 23],
      [-2, 14],
      [18, 68],
      [28, 90],
    ]) {
      d.pole(x, 0, z, 0.19, 0.48, 0xaaa495)
      d.pole(x, 0.48, z, 0.05, 3.1, red)
      band(x, z, 0.19, 3.51, 0.32, 3.76, ivory, 7)
      band(x, z, 0.38, 3.76, 0, 3.96, red, 7)
      box(x + 1.41, z, 0.64, 1.84, 0.37, 0.49, 0x984d37)
      box(x + 1.14, z, 0.11, 1.84, 0.49, 0.91, 0x984d37)
      for (const j of [-0.68, 0.68]) d.pole(x + 1.41, 0, z + j, 0.055, 0.37, iron)
    }
    for (const [x, z] of [
      [-26, -82],
      [31, -87],
      [19, -45],
      [-13, 31],
      [51, 77],
    ]) {
      d.pole(x, 0, z, 0.09, 8.65, 0x4b4e4a)
      bar([x - 0.7, 8.62, z], [x + 0.7, 8.62, z], 0.04, iron)
      for (const j of [-0.41, 0.41]) box(x + j, z, 0.62, 0.39, 8.61, 9.02, iron)
    }
    for (const [x, z, h] of [
      [-22, -112, 5],
      [-6, -73, 5.8],
      [20, -66, 6],
      [5, -22, 7],
      [18, 3, 9],
      [7, 19, 6],
      [31, 57, 4.5],
      [29, 64, 4],
      [60, 59, 9],
    ])
      tree(x, z, h)
  }
}

;
// Villa Latina, Los Olivos. Survey points from OpenStreetMap, ODbL 1.0.
// Materials and positions of the artworks are mapped. Shapes, colours, the gate
// frame and the mural composition are local interpretations for Wayana.
const villaShade = [
  [2351.6, 1022.1],
  [2388.1, 1057.9],
  [2369.8, 1032.3],
  [2383.5, 1038.7],
  [2331.1, 1006.9],
  [2328.8, 996.8],
  [2336.8, 999.1],
  [2333.3, 1017],
  [2317.2, 996.2],
  [2317.3, 986.5],
  [2309.6, 992.5],
  [2310.4, 983.6],
  [2465.4, 1233],
  [2389.3, 1267.2],
  [2388.7, 1256.3],
  [2386.3, 1272.6],
  [2376.4, 1281.7],
  [2396.7, 1311],
  [2374.3, 1290.3],
  [2376, 1274],
]
const villaBenches = [
  [2376, 1050.7, -0.6],
  [2357.2, 1038.6, 0.77],
  [2358.5, 1034.4, -0.92],
  [2351.8, 1024.8, 0.12],
  [2352.3, 1027.9, 3.24],
]
// Two OSM sign points coincide with the surveyed centreline. Put the posts
// on the verge so both cars and pedestrians can pass the junctions.
const villaSigns = [
  [2287.1, 997.3, -2.16, 'MIRANDELA'],
  [2321.4, 943.5, -0.72, 'MAFRA'],
  [2378.9, 1033.6, 2.93, 'VISEO'],
  [2426.2, 1216.4, -1.16, 'LEIRIA'],
]
function villaGround(x, z) {
  if (x < 2240 || x > 2500 || z < 901 || z > 1330) return false
  return (
    hyp(x - 2261, z - 982) < 13 ||
    hyp(x - 2390, z - 1193) < 6 ||
    hyp(x - 2391, z - 1252) < 19 ||
    (x > 2298 && x < 2400 && z > 974 && z < 1080 && Math.abs(z - 1017 - (x - 2347) * 0.82) < 26) ||
    villaSigns.some(([a, b]) => hyp(a - x, b - z) < 2.5)
  )
}
function villaBarrier(x, z, r) {
  if (x < 2240 || x > 2500 || z < 901 || z > 1330) return false
  if (x < 2272) {
    const u = (x - 2260.9) * -0.775 + (z - 982.5) * 0.632
    const v = (x - 2260.9) * -0.632 - (z - 982.5) * 0.775
    return Math.abs(Math.abs(u) - 3.5) < 0.42 + r && Math.abs(v) < 0.72 + r
  }
  if (z > 1241 && x < 2408) {
    const u = (x - 2391.7) * -0.25 - (z - 1251.7) * 0.968
    const v = (x - 2391.7) * 0.968 - (z - 1251.7) * 0.25
    if (Math.abs(u) < 4.5 + r && Math.abs(v) < 0.16 + r) return true
    if (hyp(x - 2385.9, z - 1265.8) < 1.12 + r) return true
  }
  if (x >= 2335 && x < 2388 && z > 1000 && z < 1055) {
    if (hyp(x - 2346.8, z - 1016.8) < 1.04 + r || hyp(x - 2382.3, z - 1046.6) < 1.06 + r) return true
    if (Math.abs(x - 2375.2) < 2.05 + r && Math.abs(z - 1039.5) < 0.61 + r) return true
    if (Math.abs(x - 2367.2) < 1.86 + r && Math.abs(z - 1029.5) < 0.15 + r) return true
    if (Math.abs(x - 2360) < 1.16 + r && Math.abs(z - 1022.2) < 0.1 + r) return true
    for (const [a, b, v] of villaBenches) {
      if (
        Math.abs((x - a) * cos(v) + (z - b) * sin(v)) < 0.92 + r &&
        Math.abs((z - b) * cos(v) - (x - a) * sin(v)) < 0.32 + r
      )
        return true
    }
  }
  return villaShade.some(([a, b]) => hyp(a - x, b - z) < 0.14 + r)
}
function buildVillaPlaza({ site }) {
  const clay = 0xb75738,
    sand = 0xf4e6c7,
    leaf = 0x196653,
    iron = 0x30444a,
    yellow = 0xffbc36,
    sea = 0x157890
  // Node 8237038502. Keep the lift arm raised for the playable entrance.
  {
    const { box, d, label, bar, scrub } = site('Villa Latina', 2260.9, 982.5, -2.458, 20)
    for (const side of [-1, 1]) {
      const u = side * 3.5
      box(u, 0, 0.72, 1.32, 0, 4.22, sand)
      box(u, 0, 0.84, 1.47, 0, 0.88, 0xac6a43)
      for (const y of [0.95, 3.78, 4.07]) box(u, 0, 0.85, 1.5, y, y + 0.11, clay)
      box(u, 0.71, 0.24, 0.14, 2.51, 2.97, iron)
      box(u, 0.79, 0.16, 0.08, 2.59, 2.92, 0xffdf91)
      for (let i = 0; i < 5; i++) scrub(side * (3.9 + i * 0.38), 1.04, 0.59 + 0.09 * i)
    }
    box(0, 0, 8.15, 1.54, 4.19, 5.12, leaf)
    box(0, 0, 8.36, 1.65, 4.1, 4.22, sand)
    label('VILLA LATINA', 0, 4.66, 0.785, 5.95, 0.78, null, '#ffefcc')
    for (const side of [-1, 1]) {
      const edge = [-4.41, 5.11, side * 1.14],
        end = [4.41, 5.11, side * 1.14]
      d.quad(edge, end, [4.41, 5.73, 0], [-4.41, 5.73, 0], clay)
      for (let i = -21; i <= 21; i++)
        bar([i * 0.205, 5.75, 0], [i * 0.205, 5.13, side * 1.14], 0.038, 0xe58951)
    }
    box(3.11, 0.94, 0.38, 0.4, 0, 1.18, yellow)
    for (let i = 0; i < 7; i++)
      bar(
        [3.06 - i * 0.051, 1.08 + i * 0.48, 0.94],
        [3.009 - i * 0.051, 1.56 + i * 0.48, 0.94],
        0.056,
        i % 2 ? 0xf6efdd : 0xd84331
      )
  }
  for (const [x, z, yaw, street] of villaSigns) {
    const { box, d, label } = site('Villa Latina · ' + street, x, z, yaw, 8)
    d.pole(0, 0, 0, 0.05, 2.69, iron)
    box(0, 0, 1.98, 0.08, 2.19, 2.65, sand)
    label(street, 0, 2.42, 0.055, 1.92, 0.405, '#156256')
  }
  {
    const { box, tree, scrub, d, bar, band } = site('Plaza Villa Latina', 2350, 1020, 0, 73)
    for (const [i, [x, z]] of villaShade.slice(0, 12).entries())
      tree(x - 2350, z - 1020, 6.6 + ((i * 7) % 5))
    // Recessed planting beds along the major axis of way 694590954.
    const garden = (u, v) => [-6.2 + 0.76 * u - 0.65 * v, -11.98 + 0.65 * u + 0.76 * v]
    for (const j of [-1, 0, 1]) {
      const [x, z] = garden(0, 1.46 * j)
      box(x, z, 7.99, 1.08, 0, 0.24, clay, 0x843e28, 0.708)
      box(x, z, 7.74, 0.9, 0.23, 0.26, 0x674631, 0x674631, 0.708)
      for (let k = -5; k <= 5; k++)
        scrub(...garden(k * 0.7, 1.46 * j), 0.74 + (k % 2) * 0.19, j === 1 ? 0xa0c556 : 0x639848)
    }
    for (const [a, b, v] of villaBenches) {
      const x = a - 2350,
        z = b - 1020
      const at = (u, w) => [x + u * cos(v) - w * sin(v), z + u * sin(v) + w * cos(v)]
      for (const u of [-0.69, 0.69]) {
        box(...at(u, 0), 0.17, 0.57, 0, 0.44, 0xbcb6aa, 0xd3cdbf, v)
        box(...at(u, -0.24), 0.06, 0.07, 0.43, 1, iron, iron, v)
      }
      for (const r of [-1, 0, 1])
        box(...at(0, r * 0.18), 1.88, 0.15, 0.44, 0.51, 0x91502c, 0xc5844b, v)
      for (const y of [0.65, 0.86])
        box(...at(0, -0.25), 1.88, 0.08, y, y + 0.145, 0xb67441, 0xc5844b, v)
    }
    // Interpretations of the wooden Ofrenda a los Niños and the concrete sculpture.
    const base = (x, z) => {
      band(x, z, 1.02, 0, 1.02, 0.46, 0xac9882)
      band(x, z, 1.02, 0.46, 0, 0.47, sand)
      band(x, z, 1.95, 0.042, 1.04, 0.043, 0xd7b587)
    }
    base(-3.2, -3.2)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const pt = (k) => [
          -3.2 + sign * (0.41 + sin(k * 0.7) * 0.29),
          0.5 + k * 0.31,
          -3.2 + sign * 0.23 * cos(k * 0.7),
        ]
        bar(pt(i), pt(i + 1), 0.17, i % 2 ? 0x9a522f : 0xbb7540)
      }
      band(-3.2 + sign * 0.62, -3.2, 0.14, 3.51, 0.32, 3.8, 0xb26741, 8)
      band(-3.2 + sign * 0.62, -3.2, 0.32, 3.8, 0, 4.21, 0x904727, 8)
    }
    base(32.3, 26.6)
    for (let i = 0; i < 9; i++)
      box(32.3, 26.6, 1.69, 0.42, 0.47 + i * 0.31, 0.78 + i * 0.31, 0xdecfb6, sand, 0.37 * i)
    // The three mapped play pieces stand between Viseo and the service hut.
    for (const u of [-1.08, 1.08]) d.pole(10 + u, 0, 2.2, 0.075, 2.25, sea)
    bar([8.9, 2.24, 2.2], [11.1, 2.24, 2.2], 0.062, yellow)
    for (const x of [16, 18.4]) box(x, 9.5, 0.18, 0.18, 0, 0.41, sea)
    box(17.2, 9.5, 3.7, 0.24, 0.41, 0.55, yellow)
    for (const z of [18.98, 20.02]) {
      for (const u of [24.0, 24.76]) d.pole(u, 0, z, 0.063, 2.24, sea)
      bar([23.5, 0.1, z], [24, 2.17, z], 0.052, sea)
      bar([24.75, 1.67, z], [27.22, 0.26, z], 0.11, clay)
    }
    for (let i = 1; i <= 6; i++)
      bar([23.5 + i * 0.055, i * 0.249, 18.98], [23.5 + i * 0.055, i * 0.249, 20.02], 0.046, yellow)
    box(24.36, 19.5, 0.92, 1.02, 1.38, 1.49, leaf)
    d.quad([24.75, 1.52, 20], [27.23, 0.14, 20], [27.23, 0.14, 19], [24.75, 1.52, 19], yellow)
    for (const z of [18.89, 20.11]) bar([23.7, 2.2, z], [25, 2.2, z], 0.06, sea)
  }
  {
    const { box, label } = site('Huerto de Villa Latina', 2347.1, 1006.4, 2.43, 12)
    for (const x of [-1.14, 1.14]) box(x, 0, 0.1, 0.14, 0, 1.73, 0x774834)
    box(0, 0, 2.86, 0.12, 1, 1.8, 0x75442b)
    label('HUERTO', 0, 1.39, 0.068, 2.58, 0.55, '#287451')
  }
  {
    const { box, label } = site('Plaza Villa Latina', 2364, 1043, 2.44, 14)
    box(0, 2.13, 3.65, 0.18, 1.72, 2.62, sand)
    label('PLAZA VILLA LATINA', 0, 2.19, 2.25, 3.51, 0.65, '#135c53')
  }
  // A painted garden wall at the actual dead end. Original Guayana sunrise.
  {
    const { box, d, band, scrub } = site('Mural Calle Ciega', 2391.7, 1251.7, 1.824, 21)
    box(0, 0, 9, 0.25, 0, 3.03, 0x257b93)
    box(0, 0, 9.18, 0.34, 3.03, 3.15, sand)
    for (let i = 0; i < 20; i++) {
      const p = (j) => [-1.9 + 0.83 * cos((j * TAU) / 20), 1.98 + 0.83 * sin((j * TAU) / 20), 0.136]
      d.tri([-1.9, 1.98, 0.136], p(i), p(i + 1), yellow)
    }
    for (let i = 0; i < 28; i++) {
      const x = (i / 28 - 0.5) * 8.92,
        w = 8.92 / 28
      const y = (j) => 1.24 + 0.44 * sin(j * 0.41) + (j >= 15 && j < 23 ? 0.69 : 0)
      d.quad(
        [x, 0.13, 0.14],
        [x + w, 0.13, 0.14],
        [x + w, y(i + 1), 0.14],
        [x, y(i), 0.14],
        i > 14 && i < 23 ? 0x97423c : leaf
      )
      for (let k = 0; k < 3; k++) {
        const h = (j) => 0.3 + 0.13 * sin(j * 0.48 + k) + 0.23 * k
        d.quad(
          [x, h(i) - 0.22, 0.152],
          [x + w, h(i + 1) - 0.22, 0.152],
          [x + w, h(i + 1), 0.152],
          [x, h(i), 0.152],
          [0x164c69, 0x2fa2a0, 0xcfe5d5][k]
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.7 + i * 0.91,
        y = 2.3 + 0.24 * sin(i * 2)
      for (const side of [-1, 1])
        d.tri([x, y, 0.155], [x + side * 0.43, y + 0.2, 0.155], [x, y - 0.12, 0.155], sand)
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++) scrub(side * (4.2 + k * 0.43), 0.38, 1.5 - k * 0.15)
  }
  {
    const { tree, band } = site('Jardines de Leiria', 2410, 1270, 0, 83)
    for (const [x, z] of villaShade.slice(12)) tree(x - 2410, z - 1270, 7 + sin(x) * 2)
    band(-24.1, -4.2, 1.1, 0, 1.1, 2.08, 0x536f74)
    band(-24.1, -4.2, 1.15, 2.08, 0, 2.32, 0x355960)
  }
}

;
// Large recreation grounds. Local coordinates follow the court or stage
// axes. Geometry and tree clearance are shared between the two cameras.
function recreationGround(x, z) {
  if (x > 1364 && x < 1515 && z > -1996 && z < -1846) return true
  if (x < -3592 && x > -3788 && z > 2836 && z < 3096) return true
  if (x > 3804 && x < 3909 && z > -2613 && z < -2563) return true
  // Leave the pool deck, launching ramp and the access lane open.
  if (x > 4026 && x < 4096 && z > -2504 && z < -2444) return true
  if (x > 3755 && x < 3830 && z > -2663 && z < -2587) return true
  if (x > 3800 && x < 3930 && z > -2629 && z < -2609) return true
  if (x > 3852 && x < 3956 && z > -2696 && z < -2635) return true
  if (x > 3865 && x < 3976 && z > -2730 && z < -2651) return true
  if (x > 3805 && x < 3904 && z > -2562 && z < -2523) return true
  return (
    (x - 460) ** 2 + (z - 1490) ** 2 < 28 ** 2 ||
    (x - 5910) ** 2 + (z + 2075) ** 2 < 36 ** 2 ||
    (x + 190) ** 2 + (z - 239) ** 2 < 19 ** 2
  )
}
function recreationBarrier(x, z, r) {
  if (x > 4204 && x < 4290 && z > -3216 && z < -2684) {
    for (const span of caroniDecks) {
      const u = x - span.x,
        v = z - span.z
      const edge = Math.abs(u * span.dz - v * span.dx)
      if (
        Math.abs(u * span.dx + v * span.dz) < span.len / 2 + 0.001 &&
        Math.abs(edge - 6.91) < 0.18 + r
      )
        return true
    }
  }
  if (x > 420 && x < 492 && z > 1450 && z < 1530) {
    const u = (x - 460) * 0.8 + (z - 1490) * 0.6,
      v = (z - 1490) * 0.8 - (x - 460) * 0.6
    return (
      (Math.abs(u) < 16 + r && Math.abs(v + 12) < 0.25 + r) ||
      (Math.abs(u + 16) < 0.31 + r && Math.abs(v) < 12 + r)
    )
  }
  if (x > 3870 && x < 3940 && z > -2695 && z < -2637) {
    const u = (x - 3899) * 0.99748 + (z + 2684) * 0.07094
    const v = (z + 2684) * 0.99748 - (x - 3899) * 0.07094
    // The central breezeway connects the approach to the pontoons.
    if (Math.abs(u - 7) < 27 + r && Math.abs(u) > 4 - r && Math.abs(v - 30) < 9.5 + r) return true
    if (Math.abs(u - 14) < 7 + r && Math.abs(v - 16) < 5 + r) return true
  }
  if (x > 5870 && x < 5950 && z > -2106 && z < -2040) {
    const u = Math.abs(0.94765 * (x - 5909) - 0.3193 * (z + 2081))
    const v = 0.3193 * (x - 5909) + 0.94765 * (z + 2081)
    if (u < 11 + r && v > -9 - r && v < 8 + r) return true
    if (Math.abs(u - 12.8) < 0.58 + r && Math.abs(v) < 8 + r) return true
    if (u > 12.3 - r && u < 16.21 + r && Math.abs(v - 8.3) < 0.51 + r) return true
    if (u > 0.68 && u < 21.3 + r && v > 13.3 - r && v < 32.4 + r) return true
  }
  if (x > -206 && x < -174 && z > 223 && z < 255) return hyp(x + 190, z - 239) < 4.7 + r
  if (x < -3610 && x > -3660 && z > 3060 && z < 3095) {
    if (hyp(x + 3629.72, z - 3089) < 1.43 + r) return true
    if (Math.abs(x + 3638) < 8 && z > 3066 && z < 3075) return true
  }
  return false
}

function buildRecreation({ site }) {
  const steel = 0x69707b,
    blue = 0x223c78,
    chalk = 0xfaf0d7
  function lamps({ d, box }, x, z, h) {
    d.pole(x, 0, z, 0.16, h, steel)
    box(x, z, 3.6, 0.23, h - 0.3, h + 1.5, steel)
    for (let i = -2; i <= 2; i++)
      for (const y of [h, h + 0.78]) box(x + i * 0.68, z, 0.56, 0.47, y, y + 0.51, chalk)
  }
  // Follow the inside and outside edges of a curved stand independently.
  // Each section spans one pair of surveyed cross-sections, including bends.
  function grandstand({ d, bar, surface }, points, overhang = 0) {
    function rail(i, t, h) {
      const [x, z, u, v] = points[i]
      // Ferrominera’s high leading edge opens the sightline under the roof.
      const lift = overhang * (1 - t) * Math.max(0, Math.min(1, (h - 6.6) / 0.93))
      return [x + (u - x) * t, h + lift, z + (v - z) * t]
    }
    for (let i = 0; i < points.length; i++) {
      const p = (t, h) => rail(i, t, h)
      bar(p(0.011, 0), p(0.011, 8.1), 0.094, steel)
      bar(p(0.985, 0), p(0.985, 8.57), 0.14, blue)
      bar(p(0, 8.08), p(1, 8.55), 0.108, blue)
      bar(p(0.025, 2.63), p(0.99, 6.54), 0.14, steel)
      if (i === 0 || i === points.length - 1) continue
      bar(p(0.53, 0), p(0.53, 4.94), 0.113, blue)
    }
    for (let i = 1; i < points.length; i++) {
      const p = (t, h) => rail(i - 1, t, h),
        q = (t, h) => rail(i, t, h)
      const span = (t, h, T, H, c) => d.quad(p(t, h), q(t, h), q(T, H), p(T, H), c)
      span(0, 8.13, 1, 8.63, 0x8797aa)
      if (overhang) {
        // Evenly spaced cross members reveal the depth of the cantilever.
        for (let k = 1; k < 3; k++) {
          const beam = (t, h) => {
            const a = p(t, h),
              b = q(t, h)
            return a.map((val, i) => val + ((b[i] - val) * k) / 3)
          }
          bar(beam(0, 8.06), beam(1, 8.56), 0.041, 0x44525d)
        }
        // Aluminium stringers and the open back of the upper concourse.
        for (let j = 1; j < 12; j++) {
          const t = j / 12
          bar(p(t, 8.12 + t * 0.5), q(t, 8.12 + t * 0.5), 0.035, 0x52616e)
        }
        for (const y of [7.64, 8.09]) bar(p(0.983, y), q(0.983, y), 0.03, steel)
        for (let j = 1; j < 10; j++) {
          const a = p(0.014, 0),
            b = q(0.014, 0)
          const strand = (h) => [a[0] + ((b[0] - a[0]) * j) / 10, h, a[2] + ((b[2] - a[2]) * j) / 10]
          bar(strand(0.13), strand(8 + overhang), 0.008, 0x535d65)
        }
      }
      span(0, 7.94, 0, 8.13, blue)
      if (!overhang)
        surface(
          'fence',
          [p(0.008, 0.23), q(0.008, 0.23), q(0.008, 7.93), p(0.008, 7.93)],
          3.7,
          4.1,
          0xceced7
        )
      for (let j = 0; j < 4; j++) {
        const t = j * 0.25
        bar(p(t, 7.56 + t * 0.5), p(t + 0.25, 8.12 + t * 0.5), 0.055, steel)
        bar(p(t, 7.56 + t * 0.5), p(t + 0.25, 7.69 + t * 0.5), 0.071, blue)
        bar(p(t, 7.56 + t * 0.5), p(t, 8.09 + t * 0.5), 0.042, steel)
      }
      span(1, 8.35, 1, 8.63, blue)
      for (let j = 0; j < 4; j++) bar(p(j / 4, 8 + j * 0.125), q(j / 4, 8 + j * 0.125), 0.052, steel)
      for (let j = 0; j < 11; j++) {
        const t = 0.098 + j * 0.08,
          h = 2.96 + j * 0.31
        span(t, h, t + 0.079, h, 0xc7c3b1)
        span(t, h, t, h - 0.21, 0xb7b3aa)
        span(t - 0.002, h - 0.21, t - 0.002, h - 0.249, 0x605b54)
        span(t - 0.001, h, t - 0.001, h - 0.028, 0xdfd8c9)
      }
      for (const y of [6.29, 6.74, 7.19]) bar(p(0.983, y), q(0.983, y), 0.034, steel)
      span(0.018, 2.59, 0.018, 2.81, 0xd25d38)
      span(0.018, 2.17, 0.018, 2.59, blue)
      span(0.75, 0.17, 0.75, 2.54, 0x1b3040)
      // Bench, backrest and individual bays under the bleachers.
      span(0.5, 0.51, 0.62, 0.51, 0x8b9798)
      span(0.5, 0.41, 0.5, 0.51, 0x5976a0)
      span(0.62, 0.51, 0.64, 0.98, 0x334c70)
      bar(q(0.49, 0), q(0.49, 2.58), 0.091, 0x366396)
      bar(q(0.75, 0), q(0.75, 2.58), 0.105, 0x5b89ae)
      bar(q(0.087, 2.83), q(0.97, 6.22), 0.073, chalk)
      for (const t of [0.19, 0.49, 0.79]) {
        const bulb = p(t, 7.84 + t * 0.47)
        d.pole(bulb[0], bulb[1], bulb[2], 0.145, 0.13, chalk)
      }
      if (i % 4 === 0) {
        bar(p(0.072, 3.77), p(0.91, 6.97), 0.036, steel)
        bar(p(0.072, 3.77), p(0.072, 2.84), 0.03, steel)
        bar(p(0.91, 6.97), p(0.91, 6.2), 0.03, steel)
      }
      for (const t of [0.11, 0.27, 0.43, 0.59, 0.75, 0.91]) {
        const a = p(0.013, 0),
          b = q(0.013, 0)
        const x = a[0] * (1 - t) + b[0] * t,
          z = a[2] * (1 - t) + b[2] * t
        bar([x, 0, z], [x, 8.07 + overhang, z], 0.014, 0x878a89)
      }
      for (const y of [0.8, 1.51, 2.12, 3.33, 4.43, 5.53, 6.63, 7.61])
        bar(p(0, y), q(0, y), 0.021, steel)
    }
  }
  // Ferrominera. Ways 115670737 and 115670738 describe a common boundary.
  {
    const stand = site(30, 1390, -1900, 0, 140),
      { d, bar, box } = stand
    const rim = [
      [21.2, -47.6, 12.7, -53.2],
      [-2.4, -10.9, -11, -16.2],
      [-4.2, -6.2, -13.6, -8.9],
      [-4.8, -1.5, -14.2, -2.1],
      [-3.6, 2.9, -13, 4.9],
      [-0.3, 7.3, -9.8, 11.7],
      [4.7, 10.8, -4.2, 17.6],
      [46.4, 27.5, 42.8, 36],
    ]
    const divided = []
    for (let i = 0; i < rim.length - 1; i++) {
      const n = i === 0 || i === rim.length - 2 ? 6 : 1
      for (let k = 0; k < n; k++)
        divided.push(rim[i].map((a, j) => a + ((rim[i + 1][j] - a) * k) / n))
    }
    grandstand(stand, [...divided, rim.at(-1)], 2.67)
    // Paint the scored section and the batters’ boxes flanking home plate.
    for (const side of [-1, 1]) {
      const line = (dx, dz) => [12 + dx * 0.88 - dz * 0.47, 0.119, -8 + dx * 0.47 + dz * 0.88]
      const inner = side * 0.54,
        outer = side * 1.6
      for (const x of [inner, outer]) bar(line(x, -0.82), line(x, 0.82), 0.036, chalk)
      for (const z of [-0.82, 0.82]) bar(line(inner, z), line(outer, z), 0.035, chalk)
    }
    const ground = (x, z) => [x, 0.093, z]
    stand.surface(
      'soil',
      [ground(-3, -5), ground(26, -51), ground(73, 2), ground(40, 24)],
      24.2,
      28.4,
      0xf4b6ac
    )
    for (let i = 0; i < 46; i++) {
      const x = 21 + 8 * sin(8.31 * i),
        z = -8 + 6 * cos(i * 3.71)
      const p = (dx, dz) => [x + dx, 0.103, z + dz]
      d.tri(p(-0.73, -0.05), p(0.6, 0.12), p(-0.21, 0.18), i % 2 ? 0x98583b : 0xbb7951)
    }
    const line = [
      ...rim,
      [105.6, 51.6],
      [116.2, 26.9],
      [122, 3.1],
      [120.5, -23.2],
      [110.5, -44.3],
      [94.2, -63],
      [74.2, -78.9],
      [48.7, -91.5],
      rim[0],
    ]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      d.tri([x, 0.077, z], [u, 0.077, v], [13, 0.077, -8], 0xad704a)
      if (i > rim.length) {
        d.quad([x, 0, z], [u, 0, v], [u, 2.57, v], [x, 2.57, z], blue)
        bar([x, 2.58, z], [u, 2.58, v], 0.068, 0xd8954c)
      }
    }
    for (const [x, z] of [
      [100, 48],
      [48, -89],
    ])
      bar([12, 0.108, -8], [x, 0.108, z], 0.067, chalk)
    for (const [x, z] of [
      [12, -8],
      [27, -1],
      [34, -16],
      [19, -23],
    ])
      box(x, z, 0.56, 0.56, 0.08, 0.147, chalk, chalk, 0.43)
    for (const [x, z] of [
      [6, -49],
      [41, 38],
      [65, -87],
      [121, -17],
    ])
      lamps(stand, x, z, 19)
  }
  // Venalum. The blue supports and white service rooms face the forecourt.
  {
    const stand = site(31, -3637, 3066, 0, 114),
      { d, box, tree } = stand
    const rim = [
      [-31, -32, -38, -27],
      [-26, -25, -33, -20],
      [-21, -18, -28, -13],
      [-16, -11, -23, -6],
      [-11, -4, -18, 1],
      [-7, 0, -12, 7],
      [-2, 1, -3, 10],
      [4, 0, 7, 8],
      [10, -3.8, 15, 3.2],
      [17, -8, 22, -1],
      [24, -12, 29, -5],
    ]
    grandstand(stand, rim)
    const outfield = [
      [52, -29],
      [33, -60],
      [24, -70],
      [13, -74],
      [-13, -69],
      [-38, -47],
    ]
    const boundary = [...rim, ...outfield, rim[0]]
    for (let i = 1; i < boundary.length; i++) {
      const [x, z] = boundary[i - 1],
        [u, v] = boundary[i]
      d.tri([x, 0.056, z], [u, 0.056, v], [0, 0.056, -15], 0xb68455)
      if (i >= rim.length) continue
      const [, , a, b] = boundary[i - 1],
        [, , c, e] = boundary[i]
      function panel(t, T, y, h, col) {
        const p = (k, Y) => [a + (c - a) * k, Y, b + (e - b) * k]
        d.quad(p(t, y), p(T, y), p(T, h), p(t, h), col)
      }
      panel(0, 1, 0, 0.73, blue)
      panel(0, 1, 0.73, 0.81, 0xd16232)
      panel(0, 1, 0.81, 2.55, 0xf1f0e8)
      panel(0, 1, 2.55, 3.79, 0x9cabb8)
      panel(0, 1, 3.79, 3.91, blue)
      for (let k = 0; k < 9; k++) panel(k / 9, k / 9 + 0.018, 2.55, 3.79, 0x737c85)
      box(a, b, 0.32, 0.32, 0, 8.66, blue)
      if (i < 6 || i > 7) box((a + c) * 0.5, (b + e) * 0.5, 0.92, 1.08, 0.91, 1.8, 0x423f46)
    }
    for (const x of [-2, 3]) box(x, 9.8, 1.46, 1, 0, 2.25, blue)
    for (let k = 0; k < 4; k++) box(0.5, 10.9 - k * 0.4, 4, 0.46, 0, 0.15 * (k + 1), blue)
    for (const s of [-1, 1]) {
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0, 0.37, blue)
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0.37, 0.47, 0xd05e34)
      box(s * 6.6 + 0.5, 11, 8.1, 1.33, 0.47, 0.82, chalk, 0x5a742f)
      tree(s * 7.4, 10.7, 5.6, true)
    }
    for (const [x, z] of [
      [13, 15],
      [-3, 16],
      [-21, 10],
      [19, 8],
    ])
      tree(x, z, 7.7, true)
    for (const [x, z] of [
      [-18, -10],
      [11, -10],
      [31, -49],
      [-31, -58],
    ])
      lamps(stand, x, z, 15)
    box(0, 15, 27, 8, 0, 0.056, 0xcfb292)
    stand.surface.floor('pavement', 0, 15, 27, 8, 0.086, 8, 3, 0xd9c6ab)
    stand.surface.floor('soil', 3, 21, 22, 5, 0.079, 6.44, 1.8, 0xc7ba98)
    for (let i = 0; i < 15; i++)
      stand.scrub(-11.51 + i * 1.32, 17.09 + 0.23 * sin(i), 1.04 + 0.14 * sin(i), 0x66673b)
    for (const x of [-9.85, 14.82]) {
      stand.d.pole(x, 0, -0.57, 0.11, 15.38, steel)
      for (let j = 0; j < 4; j++) box(x, 0.04, 0.91, 0.31, 13.72 + j * 0.35, 13.85 + j * 0.35, steel)
    }
    const sign = site(31, -3629.72, 3089, -0.64, 20)
    sign.box(0, 0, 2.76, 0.08, 0.74, 3.38, steel)
    for (const s of [-1, 1]) sign.d.pole(s * 0.99, 0, 0, 0.033, 0.87, steel)
    sign.face(0, 0.047, 2.72, 0.77, 3.35, 0xfff7e8)
    sign.face(0, 0.052, 2.72, 2.57, 3.35, 0xcd773b)
    sign.label('BIENVENIDOS', 0, 2.82, 0.057, 1.49, 0.28, null, '#241d31')
    sign.label('POLIDEPORTIVO CVG VENALUM', 0, 2.34, 0.058, 2.62, 0.258, null, '#282339')
    sign.label('NORMAS GENERALES', 0, 1.73, 0.058, 1.55, 0.18, null, '#b85a32')
    for (const x of [-0.24, 0.07, 0.24]) {
      sign.d.tri([x - 0.09, 3.28, 0.06], [x + 0.11, 3.29, 0.06], [x + 0.025, 3.14, 0.06], chalk)
    }
    for (const y of [1.59, 1.86, 2.08]) sign.face(0, 0.054, 2.72, y, y + 0.023, 0xb56330)
    for (let i = 0; i < 10; i++)
      sign.face(-0.61, 0.055, 1.19 + sin(i) * 0.12, 0.91 + i * 0.056, 0.926 + i * 0.056, 0x797472)
    for (const x of [-1, 0, 1]) sign.face(x * 0.86, 0.056, 0.66, 1.98, 2.03, 0xb25c37)
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        b = ((i + 1) * TAU) / 10
      sign.d.tri(
        [0.83, 1.16, 0.06],
        [0.83 + 0.285 * cos(a), 1.16 + 0.28 * sin(a), 0.06],
        [0.83 + 0.285 * cos(b), 1.16 + 0.28 * sin(b), 0.06],
        i % 3 ? blue : 0xe98534
      )
    }
    for (let i = 0; i < 13; i++) {
      const x = -2.5 + sin(i) * 0.54,
        z = 2.69 - i * 0.43
      sign.surface.wall('grass', x, z, 1.07, 0, 0.61 + 0.15 * cos(i), 1, 1, 0xded0a3)
      if (i % 4 === 0) sign.scrub(x, z, 0.72, 0xa28f49)
    }
    for (let i = 0; i < 10; i++) sign.scrub(-2.31, i * 0.49 - 2.96, 0.81 + 0.14 * sin(i), 0x656440)
    for (let i = 0; i < 8; i++) {
      const x = -1.15 + 0.31 * i
      sign.surface.wall('grass', x, 0.09, 0.42, 0, 0.24 + 0.13 * sin(i), 1, 1, 0xd9ce9e)
    }
    for (const x of [-1.31, 1.31])
      for (const y of [0.85, 3.29]) sign.face(x, 0.059, 0.028, y, y + 0.028, 0x393536)
    for (let j = 0; j < 4; j++)
      for (const x of [-0.88, 0.01, 0.91])
        sign.face(x, 0.057, 0.61 - 0.062 * sin(j), 1.902 + j * 0.028, 1.913 + j * 0.028, 0x7a7367)
    sign.face(0, 0.056, 2.41, 2.18, 2.21, 0xcf8c44)
    // Original pictogram of the ball and a pair of running shoes.
    for (let i = 0; i < 16; i++) {
      const pt = (k) => [
        0.16 + 0.182 * sin((k * TAU) / 16),
        1.25 + 0.182 * cos((k * TAU) / 16),
        0.063,
      ]
      sign.d.tri(pt(i), pt(i + 1), [0.16, 1.25, 0.063], 0xe9e4dc)
      sign.bar(pt(i), pt(i + 1), 0.009, 0x634738)
    }
    for (const s of [-1, 1]) {
      sign.face(0.16 + s * 0.071, 0.068, 0.031, 1.232, 1.294, 0x3c3839)
      sign.bar([0.16 + s * 0.055, 1.11, 0.068], [0.16 + s * 0.128, 0.97, 0.068], 0.014, 0x7c6448)
      sign.face(0.16 + s * 0.154, 0.07, 0.115, 0.94, 0.987, 0x935337)
      sign.face(0.16 + s * 0.153, 0.073, 0.117, 0.935, 0.948, 0x302424)
      const stitch = (i) => [0.16 + s * (0.103 + i * i * 0.0034), 1.25 + i * 0.026, 0.073]
      for (let i = -4; i < 4; i++) sign.bar(stitch(i), stitch(i + 1), 0.005, 0x9a4c30)
      sign.bar([0.16 + s * 0.149, 1.17, 0.072], [0.16 + s * 0.24, 1.267, 0.072], 0.013, 0x593531)
      sign.face(0.16 + s * 0.244, 0.073, 0.061, 1.248, 1.31, 0x694636)
      sign.bar([0.16, 1.158, 0.069], [0.16 + s * 0.052, 1.185, 0.069], 0.007, 0x4f3a27)
    }
    sign.d.quad(
      [0.041, 1.423, 0.074],
      [0.343, 1.392, 0.074],
      [0.324, 1.486, 0.074],
      [0.114, 1.513, 0.074],
      0xb34d32
    )
    sign.bar([-0.078, 1.445, 0.077], [0.334, 1.394, 0.077], 0.016, 0x874130)
    sign.face(0.13, 0.081, 0.098, 1.445, 1.463, 0xffead1)
    for (let i = 0; i < 14; i++) {
      const angle = (i * TAU) / 14,
        x = 0.827 + 0.275 * cos(angle),
        y = 1.166 + 0.275 * sin(angle)
      sign.face(x, 0.083, 0.036, y - 0.018, y + 0.018, chalk)
    }
  }
  // Football pitch and red perimeter track, on the long axis of OSM 138185604.
  {
    const { flat, d, bar, band } = site(31, -3688, 2926, -0.2, 110)
    for (const s of [-1, 1]) {
      band(0, 40 * s, 45, 0.061, 37, 0.061, 0xb36742, 32)
      flat(41 * s, 0, 8, 80, 0.061, 0xb36742)
      flat(34 * s, 0, 0.18, 104, 0.089, chalk)
      for (const w of [8, 19.5]) {
        flat(0, (51 - w * 0.74) * s, w * 2, 0.16, 0.089, chalk)
        for (const side of [-1, 1]) flat(w * side, (51 - w * 0.37) * s, 0.16, w * 0.74, 0.089, chalk)
      }
      for (const side of [-1, 1]) d.pole(3.65 * side, 0, 51 * s, 0.073, 2.49, chalk)
      bar([-3.65, 2.49, 51 * s], [3.65, 2.49, 51 * s], 0.073, chalk)
    }
    for (let i = 0; i < 12; i++)
      flat(0, (i - 5.5) * 8.54, 68, 8.54, 0.077, i % 2 ? 0x649350 : 0x6b9c52)
    for (const z of [0, -51, 51]) flat(0, z, 68, 0.18, 0.09, chalk)
    band(0, 0, 9.1, 0.09, 8.91, 0.09, chalk, 24)
  }
  // Loefling's covered court. The rear mural is an original panorama inspired
  // by the landscape and birds on the school's wall.
  {
    const { d, box, bar, face, flat, band, tree, surface } = site(67, 460, 1490, -0.6435, 50)
    const bronze = 0x927759
    flat(0, 0, 32, 24, 0.066, 0x863f36)
    surface.floor('polished', 0, 0, 28, 16, 0.078, 4, 7.3, 0x428571)
    const stripe = (x, z, w, l) => surface.floor('polished', x, z, w, l, 0.092, 1, 1, chalk)
    const arc = (i, r) => [r * sin((i * TAU) / 32), 0.089, r * cos((i * TAU) / 32)]
    for (let i = 0; i < 32; i++)
      surface(
        'polished',
        [arc(i, 3.12), arc(i + 1, 3.12), arc(i + 1, 3.045), arc(i, 3.045)],
        1,
        1,
        chalk
      )
    stripe(0, 0, 0.082, 16)
    for (const s of [-1, 1]) {
      stripe(s * 14, 0, 0.088, 16)
      stripe(0, s * 8, 28, 0.09)
      d.quad([0, 8.25, -12], [16 * s, 5.85, -12], [16 * s, 5.85, 12], [0, 8.25, 12], 0x9b9284)
      for (let k = 1; k < 10; k++) {
        const x = k * 1.62 * s,
          y = 8.23 - k * 0.243
        box(x, 0, 0.095, 24, y - 0.13, y, 0xc7ad89)
      }
      for (const z of [-12, -6, 0, 6, 12]) {
        bar([0, 8.09, z], [16 * s, 5.68, z], 0.145, bronze)
        box(s * 15.9, z, 0.245, 0.258, 0, 5.75, bronze)
        box(s * 4.17, z, 0.4, 0.29, 7.19, 7.39, 0x29232b)
        box(s * 4.17, z, 0.33, 0.26, 7.14, 7.21, 0xcdff99)
        surface.wall('lamp', s * 4.17, z + 0.136, 0.34, 7.06, 7.34, 1, 1, 0x5df05c)
      }
    }
    box(-16, 0, 0.27, 24, 0, 5.69, 0x7c906b)
    for (const s of [-1, 1]) {
      stripe(11 * s, 0, 0.096, 5.65)
      for (const z of [-2.84, 2.84]) stripe(s * 12.5, z, 3, 0.088)
      for (let k = 0; k < 112; k++) {
        const z = 11.88 - k * 0.212
        d.quad(
          [s * 1.2, 8.035, z],
          [s * 12.4, 6.34, z],
          [s * 12.4, 6.34, z + 0.051],
          [s * 1.2, 8.035, z + 0.051],
          0x847d69
        )
      }
    }
    // Folded roof seams, bracing and the rear safety net.
    surface.wall('fence', 0, -11.94, 31.6, 2.59, 5.84, 13, 2.4, 0xb2b6c4)
    for (let i = -5; i <= 5; i++) bar([i * 3, 2.59, -11.91], [i * 3, 5.81, -11.91], 0.023, bronze)
    for (let i = -2; i <= 2; i++) {
      const z = i * 5.98
      for (const s of [-1, 1]) {
        bar([15.79 * s, 4.42, z], [13.47 * s, 5.97, z], 0.067, bronze)
        bar([15.79 * s, 5.31, z], [12.92 * s, 6.12, z], 0.049, bronze)
        bar([0, 7.69, z], [7 * s, 6.68, z], 0.051, 0xad9468)
      }
    }
    surface(
      'grill',
      [
        [-14.82, 0.18, -5.22],
        [-14.82, 0.18, -1.96],
        [-14.82, 2.19, -1.96],
        [-14.82, 2.19, -5.22],
      ],
      2.6,
      1.8,
      0xdddad6
    )
    // Small goal frames beneath the wall-mounted hoops.
    for (const z of [-5.25, -1.95]) d.pole(-14.8, 0.05, z, 0.062, 2.16, chalk)
    bar([-14.8, 2.21, -5.25], [-14.8, 2.21, -1.95], 0.061, chalk)
    box(-16, 2, 1, 7, 1, 4.47, 0x9c7548)
    for (const x of [-15.8, -14.7]) bar([x, 3.54, -7], [x, 3.54, -3], 0.053, chalk)
    for (const z of [-10, -7, -4]) {
      box(-15.8, z, 0.16, 2.6, 2.31, 2.87, 0x4b3725)
      for (let k = 0; k < 11; k++)
        box(-15.67, z - 1.15 + k * 0.235, 0.055, 0.054, 2.31, 2.87, 0xc4a169)
    }
    box(-5, -20, 18, 9, 0, 5.3, 0xefbe72)
    for (const s of [-1, 1]) {
      d.tri([-5, 7, -15.5], [-5 + s * 9, 5.3, -15.5], [-5, 5.3, -15.5], 0xefbe72)
      d.quad(
        [-5, 7, -15.55],
        [-5 + s * 9, 5.3, -15.55],
        [-5 + s * 9, 5.3, -24.5],
        [-5, 7, -24.5],
        0xbc643f
      )
      face(-5 + s * 4, -15.47, 1.58, 2.6, 4.78, 0x754e31)
    }
    box(0, -12, 32, 0.24, 0, 2.53, 0x7f9899)
    for (let i = -40; i <= 40; i++) {
      const x = i * 0.4
      const h = 8.25 - Math.abs(x) * 0.15
      d.quad(
        [x - 0.017, 2.5, -12],
        [x + 0.017, 2.5, -12],
        [x + 0.017, h, -12],
        [x - 0.017, h, -12],
        steel
      )
      if (i % 10 === 0) d.pole(x, 2.5, -12, 0.049, h - 2.5, steel)
    }
    for (let i = 0; i < 24; i++) {
      const x = -16 + (i * 4) / 3
      face(
        x + 0.666,
        -11.86,
        1.34,
        0.03,
        2.48,
        [0x7f998d, 0xc5a360, 0x739299, 0x78988d][Math.floor(i / 6)]
      )
      const h = (k) => 1.24 + 0.45 * sin(1.64 * k) + 0.32 * sin(k + 0.54)
      d.quad(
        [x, 0.01, -11.84],
        [x + 4 / 3, 0.01, -11.84],
        [x + 4 / 3, h(i + 1), -11.84],
        [x, h(i), -11.84],
        0x435b3e
      )
      if (i % 3 === 0) {
        const y = 1.91 + 0.24 * sin(i)
        bar([x, 0.12, -11.79], [x + 0.25, y, -11.79], 0.036, 0x503c26)
        for (let k = -2; k <= 2; k++)
          d.tri(
            [x + 0.25, y, -11.75],
            [x + 0.12 + k * 0.42, y + 0.34 - 0.14 * Math.abs(k), -11.75],
            [x + 0.06 + k * 0.56, y + 0.29 - 0.32 * Math.abs(k), -11.75],
            0x244831
          )
      }
    }
    for (const [x, y, c] of [
      [-6, 1.9, 0xca643f],
      [4, 1.1, 0xabe3cf],
      [10, 1.98, 0xe4bf56],
    ]) {
      d.tri([x, y, -11.73], [x + 0.55, y - 0.21, -11.73], [x - 0.72, y - 0.65, -11.73], c)
      d.tri(
        [x - 0.5, y - 0.53, -11.71],
        [x + 0.36, y - 0.32, -11.71],
        [x - 0.91, y - 1.14, -11.71],
        0x304553
      )
      d.tri([x + 0.31, y, -11.69], [x + 0.74, y - 0.11, -11.69], [x + 0.21, y - 0.35, -11.69], c)
    }
    for (let i = 0; i < 4; i++) {
      const x = -11.34 + i * 7.53
      d.pole(x, 0, -10.28, 0.061, 3.89, 0x29232b)
      box(x, -10.29, 0.31, 0.23, 0.05, 1.05, 0x412827)
      bar([x, 2.42, -10.26], [x, 3.62, -11.91], 0.051, 0x514b43)
      bar([x, 3.05, -10.26], [x, 3.05, -11.91], 0.051, 0x514b43)
      box(x, -10.26, 1.88, 0.09, 2.91, 4.07, 0x3b302a)
      face(x, -10.19, 1.75, 2.96, 4, 0xe5d4c0)
      face(x, -10.17, 0.63, 3.07, 3.54, 0x392a27)
      face(x, -10.15, 0.56, 3.12, 3.49, 0xe2c7a8)
      band(x, -9.91, 0.26, 3.04, 0.23, 3.08, 0xa83028, 12)
      for (let k = 0; k < 8; k++) {
        const u = cos((k * TAU) / 8),
          v = sin((k * TAU) / 8)
        bar(
          [x + 0.23 * u, 3.04, -9.91 + 0.23 * v],
          [x + 0.13 * u, 2.69, -9.91 + 0.13 * v],
          0.012,
          chalk
        )
      }
    }
    for (const x of [-12, -8, -5, -2, 2, 5, 9, 13]) {
      const y = 0.43 + sin(x * 3.8) * 0.077
      for (let j = 0; j < 10; j++) {
        const a = (TAU * j) / 10
        const u = 1.49 * cos(a),
          v = 0.18 * sin(a)
        d.tri(
          [x, 0.21, -11.712],
          [x + u, y + v, -11.712],
          [x + u + 0.63, y + v - 0.05, -11.712],
          j % 2 ? 0x719a94 : 0x5999ac
        )
      }
    }
    for (const x of [-10, 5, 11, 17]) tree(x, -17, 7)
  }
  // Looking upriver from the marina, the paired Puente Caroní decks
  // cross the full inlet. Each carriageway is one static batch.
  for (const span of caroniDecks) {
    const { len, x, z, dx, dz } = span
    const { d, bar, box } = site('Puente Caroní', x, z, atan2(dx, dz), len / 2 + 9)
    const point = (u, t, y = 0) => [u, deckProfile(t, len) + y, t]
    const segments = 64
    for (let i = 0; i < segments; i++) {
      const a = len * (i / segments - 0.5),
        b = a + len / segments
      function strip(u, y, v, h, c) {
        d.quad(point(u, a, y), point(u, b, y), point(v, b, h), point(v, a, h), c)
      }
      strip(-5.22, 0, 5.22, 0, 0x4d4e54)
      strip(-6.98, -1.34, 6.98, -1.34, 0x555559)
      const stop = a + (b - a) * 0.46
      d.quad(
        point(-0.076, a, 0.014),
        point(-0.076, stop, 0.014),
        point(0.076, stop, 0.014),
        point(0.076, a, 0.014),
        chalk
      )
      for (const s of [-1, 1]) {
        strip(4.64 * s, 0.016, 4.79 * s, 0.016, 0xf8d88e)
        strip(5.22 * s, 0, 5.22 * s, 0.17, 0x938980)
        strip(5.22 * s, 0.17, 6.98 * s, 0.17, 0xb2aea2)
        strip(6.98 * s, 0.17, 6.98 * s, -1.34, 0x9b9589)
        for (const y of [0.61, 1.17])
          bar(point(6.91 * s, a, y), point(6.91 * s, b, y), 0.058, 0x696566)
        for (const t of [a, (a + b) / 2])
          bar(point(6.91 * s, t, 0.14), point(6.91 * s, t, 1.21), 0.068, 0x878379)
      }
      const h = deckProfile(a, len)
      if (i % 8 === 0 && h > 2) {
        for (const s of [-1, 1]) {
          d.pole(s * 3.83, -0.24, a, 1.02, h - 1.52, 0x938a7e)
          box(s * 3.83, a, 3.47, 4.48, -0.23, 0.37, 0x766c61)
        }
        box(0, a, 12.86, 2.51, h - 2.31, h - 1.24, 0xa2998a)
      }
      if (i % 6 === 2) {
        d.pole(-6.63, h + 0.1, a, 0.089, 8.3, steel)
        bar(point(-6.63, a, 8.35), point(-4.11, a, 8.81), 0.08, steel)
        box(-4.11, a, 1.16, 0.39, h + 8.67, h + 8.89, 0xbeb7a6)
      }
    }
  }
  // Club Náutico. The long axis of the floating docks is perpendicular
  // to the bank, with a second finger serving Casa Bote across the inlet.
  {
    const { d, box, bar, tree, surface, flat } = site(34, 3899, -2684, -0.071, 179)
    box(0, 5, 46, 12, 0, 0.38, 0x93775a, 0xb8b29e)
    for (let i = 0; i < 15; i++) box(0, -1 - i * 3, 3.12, 2.97, 0, 0.43, 0x836749, 0xbfaa88)
    box(0, -41, 17, 1.36, 0.01, 0.46, 0x836749, 0xaf9e89)
    surface.floor('pavement', 0, 5.05, 46, 11.91, 0.39, 15, 4.17)
    for (let k = 0; k < 94; k++) {
      const z = -0.61 - k * 0.46
      flat(0, z, 3.09, 0.034, 0.447, 0x6a5a49)
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 14; k++) {
        const z = -0.49 - k * 3
        box(side * 1.5, z, 0.12, 2.46, 0.42, 0.48, k % 2 ? chalk : 0xe5a946)
      }
    }
    box(17.5, -50, 26.9, 1.65, 0, 0.43, 0x836749, 0xb8aa92, -0.76)
    for (let i = 0; i < 5; i++) {
      d.pole(8.6 + 4.75 * i, 0, -40.4 - 4.5 * i, 0.12, 1.13, steel)
      d.pole(7.4 + 4.75 * i, 0, -41.6 - 4.5 * i, 0.12, 1.13, steel)
    }
    for (const s of [-1, 1]) {
      for (let n = 0; n < 7; n++) {
        const z = -4 - n * 6
        d.pole(s * 1.69, -0.3, z, 0.13, 1.32, 0x554d43)
        d.pole(s * 1.69, 0.98, z, 0.14, 0.18, chalk)
        box(s * 6, z, 0.22, 1, 0, 0.17, 0x795445)
        if (n % 3 === s + 1) continue
        const hull = (x, t, h) => [s * x, h, z + t]
        for (const f of [-1, 1]) {
          d.quad(
            hull(2.8, f * 1.28, 0.77),
            hull(10, f * 1.25, 0.89),
            hull(9, f * 0.86, 0.02),
            hull(3, f * 1.1, 0.02),
            chalk
          )
          d.tri(hull(10, f * 1.25, 0.89), hull(12, 0, 1.22), hull(9, f * 0.86, 0.02), chalk)
          d.quad(
            hull(6, f * 0.94, 0.87),
            hull(9, f * 0.87, 0.87),
            hull(8, f * 0.78, 1.84),
            hull(6, f * 0.8, 1.84),
            0x253a49
          )
        }
        d.tri(hull(10, 1.25, 0.89), hull(12, 0, 1.22), hull(10, -1.25, 0.89), chalk)
        box(s * 6.4, z, 7.2, 2.47, 0.68, 0.91, chalk, 0xd7cdc0)
        box(s * 7, z, 2.68, 2, 1.83, 1.95, n % 3 === 1 ? blue : chalk)
        box(s * 2.74, z, 0.44, 0.59, 0.04, 1.12, 0x353942)
        bar(hull(8.1, 0, 1.84), hull(8, 0, 3.16), 0.031, steel)
        for (const side of [-1, 1]) {
          bar(
            hull(2.9, side * 1.17, 0.51),
            hull(9.87, side * 1.09, 0.63),
            0.079,
            n % 2 ? blue : 0x7c373b
          )
          bar(hull(3.15, side * 1.06, 0.91), hull(1.57, side * 1.66, 0.59), 0.025, 0xb09c79)
          bar(hull(6.18, side * 0.88, 1.87), hull(8.31, side * 0.81, 1.87), 0.049, chalk)
          bar(hull(7.15, side * 0.89, 0.91), hull(7.15, side * 0.84, 1.87), 0.042, chalk)
        }
      }
    }
    box(14, 16, 14, 10, 0, 4.7, 0xd5d0c0)
    box(6, 16, 32, 11, 4.68, 5.22, chalk)
    for (let i = 1; i <= 3; i++) box(6 + 4 * i, 21, 3.2, 0.2, 0.46, 3.93, 0x426474)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) d.pole(s * 15.5, 0, 1 + k * 2, 0.14, 4.3, chalk)
      box(s * 15.5, 5, 14, 10.84, 4.17, 4.49, chalk)
      for (const k of [-1, 1])
        d.quad(
          [s * 15.5, 6.21, -0.42],
          [s * 15.5, 6.21, 10.42],
          [s * 15.5 + k * 7, 4.49, 10.42],
          [s * 15.5 + k * 7, 4.49, -0.42],
          0xdacfb5
        )
      for (let k = 0; k < 8; k++) tree(s * (20 + k * 3), 10 + sin(k * 2.87) * 7, 7 + (k % 3), true)
    }
    for (const [x, z] of [
      [-29, -1],
      [-41, 9],
      [28, 12],
      [39, 7],
      [-20, 17],
      [16, 20],
      [38, 34],
    ])
      tree(x, z, 11)
    // The riverside clubhouse has a broad, stepped white roof. The
    // covered terrace projects towards the water on two rows of piers.
    box(7, 30, 54, 19, 4.44, 5.61, 0xd6ceb7, 0xf5f4ea)
    box(-12, 30, 16, 19, 0, 4.44, 0xd6ceb7)
    box(19, 30, 30, 19, 0, 4.44, 0xd6ceb7)
    surface.floor('pavement', 0, 31, 8, 21, 0.09, 2, 5)
    box(12, 29, 34, 15, 5.6, 6.07, 0xfffef3)
    box(-9, 22, 34, 17, 4.78, 5.36, 0xf9f6ec)
    for (const side of [-1, 1]) {
      box(8, 30 + side * 9.43, 54, 0.26, 5.6, 6.06, chalk)
      for (let k = 0; k < 9; k++) {
        const x = -17 + 6 * k
        if (Math.abs(x) < 6) continue
        box(x, 30 + side * 9.57, 5.13, 0.11, 0.6, 4.33, 0x375264)
        d.pole(x, 0, 13.91, 0.18, 5.1, chalk)
      }
    }
    box(4, 48, 72, 17, 0, 0.07, 0xb4a78e)
    box(-39, 61, 124, 11, 0, 0.095, 0xc7bca9)
    for (let i = 0; i < 9; i++) tree(-26 + i * 8, 53.3, 8 + sin(i) * 2, true)
    // Sheltered ramp, dry storage and landscaped access.
    d.quad([-138, 0.099, 34], [-83, 0.099, 75], [-106, 0.099, 82], [-139, 0.099, 59], 0xc3b49d)
    for (let i = 0; i < 11; i++) tree(-136.32 + i * 4.92, 83.1 + 2.53 * cos(i), 5.54 + sin(i), true)
    for (let i = 0; i < 6; i++) {
      const x = -140 + i * 4.14
      box(x, 46, 1.69, 5.89, 0.11, 0.46, 0xe1dbc6)
      bar([x, 0.51, 48.7], [x, 0.47, 43.8], 0.12, 0xe3d4be)
    }
    box(-121, 68, 33, 18, 0, 0.12, 0xc6bca6)
    d.quad([-135, 0.086, 35], [-135, 0.087, 57], [-84, 0.087, 71], [-118, 0.086, 35], 0xb5a897)
    for (let i = 0; i < 10; i++) flat(-134.5 + i * 3.14, 70.11, 0.1, 4.56, 0.14, chalk)
    box(-110, 80.77, 46, 5.02, 0.02, 0.076, 0xbab1a3)
    // The approach and ramp share the same alignment as the dry parking.
    box(-120, 46, 32, 24, 0, 0.077, 0xbcae9c)
    box(-102, 76, 48, 9, 0, 0.076, 0xb3a78a)
    for (const i of [-1, 1]) {
      box(-120 + i * 15.03, 49, 0.18, 27, 0.1, 0.57, 0xc0af9b)
      box(i * 22.59, 3.02, 0.31, 15.35, 0, 0.52, 0xbbab94)
    }
    for (let i = 0; i < 4; i++) {
      const x = 7.86 + i * 3.4
      box(x, 23.52, 2.46, 3.59, 0.09, 0.45, 0xd1c5b0)
      box(x, 23.52, 2.46, 3.59, 3.25, 3.46, 0xbaa689)
      for (const s of [-1, 1]) d.pole(x + s, 0.41, 24.65, 0.084, 2.89, 0x796850)
    }
    for (const z of [71.55, 120.2]) {
      box(-26, z, 93, 5.04, 0.02, 0.086, 0xc3b897)
      for (let k = 0; k < 13; k++) tree(-66 + k * 7.01, z + 2.78, 5.27 + 1.48 * sin(k * 5.21), true)
    }
    // The dry dock fans out towards the river. Use the same three
    // eaves for the slab, the pitched roof and the exposed metal truss.
    const shed = [
      [-141, 32],
      [-137, 82],
      [-80, 71],
    ]
    for (let j = 0; j < 3; j++) {
      const [x, z] = shed[j],
        [u, v] = shed[(j + 1) % 3]
      const a = [x, 5.7, z],
        b = [u, 5.7, v]
      d.tri(a, b, [-120, 6.95, 66], [0xeeeae2, 0xd9d5cd, 0xe3dfd9][j])
      bar(a, b, 0.25, chalk)
      for (let k = 0; k < 10; k++) {
        const sx = x + ((u - x) * k) / 10,
          sz = z + ((v - z) * k) / 10
        d.pole(sx, 0.03, sz, 0.15, 5.7, steel)
        bar([sx, 5.73, sz], [-120, 6.99, 66], 0.073, 0xe9e7df)
      }
    }
    box(-118, 82, 31, 11, 0, 0.081, 0x9e927d)
    for (const x of [-126, -118, -110]) box(x, 52, 5, 26, 0, 0.12, 0xc6bca6)
    for (const x of [-126, -118, -110])
      for (let i = 0; i < 3; i++) {
        const z = 47 + i * 6,
          paint = [steel, chalk, 0x872515, 0x637880][(i + Math.abs(x) / 2) % 4]
        box(x, z, 1.86, 4.34, 0.27, 0.91, paint)
        box(x, z - 0.09, 1.57, 2.51, 0.88, 1.49, 0x263b49, paint)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) box(x + 0.86 * a, z + b * 1.39, 0.24, 0.62, 0.13, 0.56, 0x26272b)
      }
    box(-26, 96, 95, 39, 0, 0.063, 0xb7c9af)
    for (const side of [-1, 1]) {
      const z = 96 + side * 18.5
      surface.wall('fence', -26, z, 92.5, 0.14, 3.67, 36.1, 3.8)
      for (let i = 0; i < 11; i++) d.pole(-72.25 + i * 9.25, 0.08, z, 0.059, 3.6, 0x41575d)
    }
    // A pair of open-sided parking shelters behind the tennis courts.
    for (const z of [134, 151]) {
      box(-32, z, 63, 10, 0, 0.07, 0xb1a18c)
      for (let i = 0; i < 11; i++)
        for (const s of [-1, 1]) d.pole(-62 + i * 6, 0, z + s * 3.7, 0.087, 3.11, steel)
      box(-32, z, 63, 8.44, 3.04, 3.29, 0xe9e9e0)
      for (let i = 0; i < 10; i++) {
        const x = -59 + i * 6
        if (i % 4 === 0) continue
        const color = [0xe4e6e0, 0x4f555f, 0xd1b49b, 0x852727][(i + z) % 4]
        box(x, z, 2.1, 5.31, 0.22, 0.99, color)
        box(x, z, 1.92, 3.4, 0.99, 1.57, 0x36404c, color)
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -63 + i * 18.5
      box(x, 96, 14, 31, 0.064, 0.09, 0xa4bfaa)
      for (const s of [-1, 1]) {
        box(x + s * 5.5, 96, 0.102, 24, 0.093, 0.12, chalk)
        box(x, 96 + s * 12, 11, 0.11, 0.093, 0.12, chalk)
        box(x, 96 + s * 6, 11, 0.09, 0.093, 0.115, chalk)
        d.pole(x + 6 * s, 0.1, 96, 0.046, 1.13, steel)
        d.pole(x + 9 * s, 0.1, 96 + 18 * s, 0.055, 3.3, steel)
      }
      for (let y = 0.19; y < 1.18; y += 0.16)
        bar([x - 6, y, 96], [x + 6, y, 96], 0.026, y > 1 ? chalk : steel)
    }
  }
  {
    const { flat, box, d, tree, surface } = site(34, 4061, -2474, 0.55, 63)
    flat(0, 0, 57, 29, 0.069, 0xe5d9b7)
    flat(0, 0, 49.5, 20, 0.074, 0x26acb6)
    surface.floor('basin', 0, 0, 49.43, 19.91, 0.079, 13, 6, 0x92fcff)
    for (let i = -3; i <= 3; i++) flat(0, i * 2.5, 49.5, 0.11, 0.088, 0x236d91)
    for (let k = -4; k <= 4; k++)
      for (const s of [-1, 1]) {
        box(k * 5.33, s * 12, 1.31, 2.13, 0.09, 0.41, chalk)
        if (k % 2 === 0) {
          d.pole(k * 5.33, 0.08, s * 13, 0.06, 2.67, steel)
          for (let j = 0; j < 10; j++) {
            const tip = (a) => [
              k * 5.33 + 1.78 * sin((a * TAU) / 10),
              2.33,
              s * 13 + 1.78 * cos((a * TAU) / 10),
            ]
            d.tri(tip(j), tip(j + 1), [k * 5.33, 2.83, s * 13], j % 2 ? 0x26a4ad : chalk)
          }
        }
      }
    for (let i = 0; i < 8; i++) tree(i * 7.8 - 27, 16, 8, true)
  }
  // Teatro de Piedra. An open granite stage, stepped seating and paired
  // banks of lamps. The centre aisle stays at ground level for walking.
  {
    const { box, d, flat, tree, bar, surface, scrub } = site(5, 5909, -2081, 0.325, 70)
    box(0, 0, 22, 16, 0.04, 0.82, 0x584942, 0xa58d75)
    flat(0, 0, 0.055, 16, 0.837, 0x473c33)
    flat(0, 0, 22, 0.056, 0.84, 0x473c33)
    surface.floor('pavement', 0, 0, 21.96, 15.97, 0.83, 4, 3, 0xb8b5af)
    for (let i = 0; i < 4; i++) {
      const y = 0.128 + 0.169 * i,
        z = 8.86 - 0.213 * i
      box(0, z, 21.96, 0.242, 0.01, y, 0x5f584f, 0x887d6d)
      surface.wall('rubble', 0, z + 0.138, 21.96, 0.02, y, 5, 0.17, 0xabafa0)
    }
    function granite(x, z, w, angle) {
      const c = cos(angle),
        s = sin(angle)
      box(
        x - c * w * 0.5 + s * 0.51,
        z - s * w * 0.5 - c * 0.51,
        w,
        1,
        0,
        4.47,
        0x554c40,
        0x95816a,
        angle
      )
      // Split the exposed cap from the coursed granite. The atlas
      // keeps individual stones legible without geometry for every joint.
      const point = (u, h, t = 0) => [x - c * u + s * t, h, z - s * u - c * t]
      for (const t of [-0.016, 1.035]) {
        surface(
          'rubble',
          [point(w, 0.04, t), point(0, 0.04, t), point(0, 4.39, t), point(w, 4.39, t)],
          w * 0.314,
          1.83
        )
      }
      for (const u of [-0.015, w + 0.016]) {
        surface(
          'rubble',
          [point(u, 0.03, 0), point(u, 0.03, 1.02), point(u, 4.39, 1.02), point(u, 4.39, 0)],
          0.32,
          1.83
        )
      }
      surface(
        'pavement',
        [point(0, 4.488), point(w, 4.488), point(w, 4.488, 1.02), point(0, 4.488, 1.02)],
        w * 0.46,
        0.5,
        0xafa292
      )
      bar(point(0, 4.42), point(w, 4.42), 0.073, 0x8d8171)
    }
    granite(12.34, -8, 24.68, 0)
    for (const s of [-1, 1]) {
      granite(12.3 * s, 8 * s, 16, (s * Math.PI) / 2)
      granite(s > 0 ? 16.21 : -12.3, 8.8, 3.91, 0)
      for (let k = 0; k < 6; k++)
        box(s * 11.61, 8.74 - k * 0.34, 1.19, 0.35, 0.04, 0.14 * k + 0.13, 0x6a5e51, 0xaf9e91)
      for (let k = 0; k < 3; k++) {
        const x = s * 14,
          z = 4 - k * 4.4
        d.pole(x, 0, z, 0.106, 8.94, chalk)
        for (let j = 0; j < 4; j++)
          box(x + 0.22 * s, z, 0.36, 0.31, 7.2 + j * 0.53, 7.52 + j * 0.53, chalk)
      }
      for (let k = 0; k < 14; k++) {
        const z = 14 + k * 1.36,
          h = 0.32 + k * 0.32
        box(11 * s, z, 20.6, 1.37, 0, h, 0x786d60, 0x9b8a74)
        flat(11 * s, z - 0.12, 20.6, 0.73, h + 0.016, 0x789350)
        surface.floor('rubble', 11 * s, z + 0.485, 20.6, 0.36, h + 0.024, 8.1, 0.16)
        surface.floor('soil', 11 * s, z - 0.17, 20.6, 0.935, h + 0.021, 5.1, 0.27, 0x99cc73)
        for (let j = 0; j < 4; j++)
          surface.wall(
            'grass',
            s * (2.96 + j * 5.04),
            z - 0.07,
            5.61,
            h + 0.025,
            h + 0.25 + 0.054 * sin(k * 83 + j * 17),
            7.25,
            1,
            0x92b659
          )
      }
    }
    flat(0, 11.1, 39, 5.44, 0.058, 0x736554)
    surface.floor('pavers', 0, 11.38, 39, 4.52, 0.072, 12, 2, 0xafa896)
    for (let j = 0; j < 17; j++) {
      scrub(-22 + j * 2.75, -10.11, 0.97 + 0.33 * sin(j * 2.7), 0x6d7f48)
      if (j % 2 === 0) tree(-37 + j * 4.6, -48 - (j % 4) * 2, 11.51 + sin(j) * 2.41)
    }
    for (let k = 0; k < 15; k++)
      tree(-29 + k * 4.13, -23 - 10 * sin(k * 4.76), 6.35 + 2.3 * cos(k * 3), true)
    for (let k = 0; k < 8; k++) tree(-33 + k * 8, -42, 11 + 2 * cos(k * 5))
  }
  // Benvenuto Barsanti (Plaza de Los Tubos). The OSM artwork point is at
  // the south approach. Centre the cup fountain on the circular terrace.
  {
    const { d, bar, band, tree, flat, box, surface, scrub } = site(24, -190, 239, 0.344, 53)
    const green = 0x487761,
      stone = 0xc2bcad,
      sky = 0xa8d1cc
    band(0, 0, 23, 0.056, 17, 0.095, 0x73924e, 52)
    band(0, 0, 17, 0.1, 0, 0.1, 0x968e83, 52)
    surface.floor('pavers', 0, 0, 23.98, 23.98, 0.116, 10.7, 11.67, 0xbab7ad)
    for (let i = 0; i < 120; i++) {
      const a = (TAU * i) / 120
      const p = (h) => [4.626 * sin(a), h, 4.626 * cos(a)]
      bar(p(0.11), p(0.487), 0.019, 0x142e27)
    }
    band(0, 0, 4.61, 0.1, 4.61, 0.49, 0x264939, 40)
    band(0, 0, 4.74, 0.49, 4.74, 0.61, stone, 40)
    band(0, 0, 4.74, 0.61, 4.02, 0.61, 0xd9d2bf, 40)
    band(0, 0, 4.02, 0.61, 4.02, 0.81, stone, 40)
    band(0, 0, 4.02, 0.81, 2.98, 0.81, 0x667a3d, 40)
    band(0, 0, 3, 0.81, 3, 1.22, 0x164881, 32)
    band(0, 0, 3, 1.22, 2.92, 1.22, 0x4977ac, 32)
    band(0, 0, 2.93, 1.16, 2.28, 1.16, 0x244051, 32)
    band(0, 0, 2.28, 1.16, 2.28, 1.56, 0x83919e, 32)
    band(0, 0, 2.28, 1.56, 0, 1.56, steel, 32)
    for (let i = 0; i < 44; i++) {
      const a = (i * TAU) / 44,
        x = sin(a) * 2.28,
        z = cos(a) * 2.28
      d.pole(x, 1.16, z, 0.032, 0.24, 0x526473)
      box(x, z, 0.061, 0.061, 1.41, 1.47, 0x18273e)
      const u = 2.312 * sin(a),
        v = 2.312 * cos(a)
      bar([u, 1.18, v], [u, 1.386, v], 0.026, 0x4a6f85)
      for (const h of [1.382, 1.485]) bar([x, h, z], [u, h, v], 0.018, 0xcacccd)
    }
    // Rolled metal cups with inset rims and a ring of up-lights.
    function rolledBand(x, z, r, b, h, c, n) {
      const p = (j, y) => [
        x + (r + 0.007) * sin((j * TAU) / n),
        y,
        z + (r + 0.007) * cos((j * TAU) / n),
      ]
      for (let j = 0; j < n; j++)
        surface(
          'aluminum',
          [p(j, b), p(j + 1, b), p(j + 1, h), p(j, h)],
          2 / n,
          1,
          c,
          0.26 + (j * 2) / n
        )
    }
    function cup(x, z, r, h, c) {
      band(x, z, r * 0.36, 1.5, r * 0.36, h - 0.66, c, 14)
      band(x, z, r * 0.36, h - 0.66, r, h - 0.54, 0x435566, 18)
      band(x, z, r, h - 0.54, r, h, c, 20)
      band(x, z, r, h, 0, h, 0x444e59, 20)
      band(x, z, r + 0.009, h - 0.03, r + 0.009, h + 0.015, 0xcfd6d5, 20)
      band(x, z, r + 0.009, h - 0.56, r + 0.009, h - 0.535, 0x344559, 20)
      rolledBand(x, z, r, h - 0.53, h - 0.03, c, 20)
      rolledBand(x, z, r * 0.36, 1.53, h - 0.66, c, 14)
    }
    cup(0, 0, 0.81, 4.94, 0xc0cedb)
    for (let i = 0; i < 7; i++) {
      const a = -0.22 + (i * TAU) / 7,
        x = sin(a) * 1.57,
        z = cos(a) * 1.57
      cup(
        x,
        z,
        0.54,
        3.34 - i * 0.18 + (i > 3 ? 1.13 : 0),
        [0xb4c1d6, sky, 0x276097, 0x3c7a85, 0x7da698, blue, green][i]
      )
      const point = (r, h) => [r * sin(a), h, r * cos(a)]
      bar(point(0.65, 5.03), point(1, 5.03), 0.04, steel)
      bar(point(1, 5.03), point(1.1, 4.9), 0.042, steel)
      bar(point(1.1, 4.91), point(1.1, 1.58), 0.04, steel)
      const x0 = 2.71 * sin(a),
        z0 = 2.71 * cos(a)
      box(x0, z0, 0.39, 0.19, 1.24, 1.44, 0x23232b, 0x39495b, -a)
      const lens = (w, v, h) => [x0 + w * cos(a) + v * sin(a), h, z0 - w * sin(a) + v * cos(a)]
      d.quad(
        lens(-0.18, -0.094, 1.24),
        lens(0.18, -0.094, 1.24),
        lens(0.18, 0.037, 1.466),
        lens(-0.18, 0.037, 1.466),
        0x3487c9
      )
      for (let j = 0; j < 6; j++) {
        const b = a + (j * TAU) / 42
        d.pole(2.93 * sin(b), 1.12, 2.93 * cos(b), 0.029, 0.149, 0x205692)
      }
      for (const t of [-1, 1]) d.pole(x0 + 0.14 * t, 1.12, z0, 0.018, 0.17, 0x2e3341)
      bar(point(0.71, 4.84), point(0.71, 5.06), 0.04, steel)
      bar(point(1.1, 3.52), point(1.53, 3.24), 0.052, steel)
    }
    for (let i = 0; i < 19; i++) {
      const a = (i * TAU) / 19,
        x = sin(a),
        z = cos(a)
      tree(x * 15.2, z * 15.2, 9.37 + sin(i) * 2.67, true)
      for (let j = -1; j <= 1; j++)
        scrub(
          x * 16.32 + z * j * 1.41,
          z * 16.32 - x * j * 1.41,
          1.11 + 0.36 * cos(i * 2.31 + j),
          0x67774f
        )
      if (i % 5 === 0) continue
      box(x * 12, z * 12, 3.89, 0.67, 0.1, 0.65, green, stone, -a)
      box(x * 12.23, z * 12.23, 3.89, 0.16, 0.64, 1.09, sky, stone, -a)
      const p = (t, h) => [x * 16 + z * t, h, z * 16 - x * t]
      const c = [blue, steel, stone][i % 3]
      bar(p(-1.3, 0.1), p(-1.3, 1.36), 0.087, c)
      bar(p(1.3, 0.1), p(1.3, 1.36), 0.087, c)
      bar(p(-1.3, 1.36), p(1.3, 1.36), 0.087, c)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      tree(21 * sin(a), 21 * cos(a), 10.5, true)
      const x = 9 * sin(a + 0.27),
        z = 9 * cos(a + 0.27)
      d.pole(x, 0, z, 0.067, 4.47, steel)
      for (const side of [-1, 1]) {
        bar([x, 4.29, z], [x + side * 0.73, 5.42, z], 0.057, steel)
        bar([x + side * 0.73, 5.42, z], [x + side * 1.67, 5.67, z], 0.069, steel)
      }
    }
    // Blue radial expansion strips in the paving.
    for (let k = 0; k < 4; k++) {
      const a = (k * TAU) / 4
      bar(
        [4.78 * sin(a), 0.132, 4.78 * cos(a)],
        [11.88 * sin(a), 0.132, 11.88 * cos(a)],
        0.017,
        0x4479ab
      )
    }
    flat(0, 23, 4.31, 13, 0.08, 0xa6988a)
    for (let i = 0; i < 11; i++) flat(0, 17 + i * 0.38, 4.31, 0.071, 0.09, 0xeee0c9)
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16
      bar(
        [4.86 * sin(a), 0.122, 4.86 * cos(a)],
        [10.83 * sin(a), 0.122, 10.83 * cos(a)],
        0.023,
        0xac9c8d
      )
    }
  }
}

;
// Local coordinates, measured from OSM outlines. The long axis of Cachamay runs north–south.
const tours3D = [
  {
    short: 'Alta Vista',
    name: 'Plaza Monumental CVG',
    x: -838,
    z: 234,
    scale: 1.38,
    yaw: -0.27,
    tilt: 60,
    site: 11,
  },
  {
    short: 'Cachamay',
    name: 'CTE Cachamay',
    x: 3714,
    z: -1843,
    scale: 1.65,
    yaw: -0.78,
    tilt: 45,
    site: 3,
  },
  {
    short: 'Loyola',
    name: 'Colegio Loyola Gumilla',
    x: 2025,
    z: -444,
    scale: 2.82,
    yaw: 0.085,
    tilt: 43,
    site: 14,
  },
  {
    short: 'Orinokia',
    name: 'Orinokia Mall',
    x: -1275,
    z: 347,
    scale: 1.26,
    yaw: -0.16,
    tilt: 54,
    site: 1,
  },
  {
    short: 'Costa América',
    name: 'C.C. Costa América',
    x: 786,
    z: -961,
    scale: 2.56,
    yaw: 1.32,
    tilt: 52,
    site: 15,
  },
  {
    short: 'UCAB',
    name: 'UCAB Guayana',
    x: 2045,
    z: -95,
    scale: 2.1,
    yaw: -0.88,
    tilt: 49,
    site: 16,
  },
  {
    short: 'El Ítalo',
    name: 'Centro Ítalo Venezolano',
    x: 2262,
    z: 1642,
    scale: 1.44,
    yaw: -0.37,
    tilt: 53,
    site: 17,
  },
  {
    short: 'Caroní',
    name: 'Salto La Llovizna',
    x: 4700,
    z: -2020,
    scale: 0.22,
    yaw: -0.32,
    tilt: 50,
    site: 12,
  },
]
// Public approaches chosen separately from the route planner's car drop-offs.
const approaches = {
  ...viewpoints,
  'Torre Caura': [146, 175, 175, 107],
  'Plaza Monumental CVG': [-797, 265, -794, 113],
  'Hotel Plaza Merú': [-797, 265, -794, 113],
  'CTE Cachamay': [3513, -1839, 3714, -1843],
  'Estadio Cachamay': [3513, -1839, 3714, -1843],
  'Colegio Loyola Gumilla': [2003, -399, 1965, -440],
  'U.E. Colegio Loyola Gumilla': [2003, -399, 1965, -440],
  'Capilla del Loyola': [2003, -399, 1965, -440],
  'Entrada del Loyola': [1857, -373.2, 1871, -370.6],
  'Patio del Loyola': [1978, -419, 2038, -420],
  'Orinokia Mall': [-1325, 469, -1351, 432],
  'C.C. Costa América': [820, -947, 794, -961],
  "Lagar's Restobar": [803, -950, 798, -966],
  'Civeta Café': [807, -957, 788, -947],
  'UCAB Guayana': [1989, -129, 2020, -91],
  'Piscinas del Ítalo': [2244, 1731, 2214, 1753],
  'Centro Ítalo Venezolano': [2294, 1605, 2268.8, 1573.8],
  'Plaza del Hierro': [-66, -39, 0, -105],
}
function visitOnFoot() {
  return moveSim(waypoint(), true)
}
function createLandmarkModels(T, parent, batch, solid, texture, board, shops, foliage) {
  function campus(x, z) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    parent.add(group)
    return group
  }
  function ground(root, x, z, width, depth, paint, y = 0.12) {
    const canvas = texture(512, 768, (c) => {
      c.scale(512 / width, 768 / depth)
      c.translate(width / 2, depth / 2)
      paint(c)
    })
    const plane = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.MeshBasicMaterial({ map: canvas })
    )
    plane.position.set(x, y, z)
    plane.rotation.x = -Math.PI / 2
    root.add(plane)
  }
  function pitch(c) {
    c.fillStyle = '#3b6235'
    c.fillRect(-42, -60, 84, 120)
    for (let i = -54; i < 54; i += 12) {
      c.fillStyle = '#436f3e'
      c.fillRect(-34, i, 68, 6)
    }
    c.lineWidth = 0.38
    c.strokeStyle = '#fffef2'
    c.strokeRect(-34, -52.5, 68, 105)
    c.strokeRect(-34, 0, 68, 0.05)
    c.beginPath()
    c.arc(0, 0, 9.15, 0, TAU)
    c.stroke()
    for (const k of [-1, 1]) {
      c.strokeRect(-20.15, 52.5 * k, 40.3, -16.5 * k)
      c.strokeRect(-9.15, 52.5 * k, 18.3, -5.5 * k)
      c.strokeRect(-3.66, 52.5 * k, 7.32, 2 * k)
      c.beginPath()
      c.arc(0, 41.5 * k, 0.45, 0, TAU)
      c.fillStyle = 'white'
      c.fill()
    }
  }
  function stage(d, point, segments = 88) {
    return (a, b, color) => {
      for (let i = 0; i < segments; i++) {
        const u = (TAU * i) / segments,
          v = (TAU * (i + 1)) / segments
        d.quad(
          point(u, ...a),
          point(v, ...a),
          point(v, ...b),
          point(u, ...b),
          typeof color === 'function' ? color(i, u) : color
        )
      }
    }
  }
  const bowl = campus(3714, -1843)
  bowl.rotation.y = 0.026
  const d = batch(bowl, solid)
  // A stadium plan has two straights joined by semicircles.
  const point = (a, r, y) => [sin(a) * r, y, cos(a) * r + Math.tanh(cos(a) * 9) * 41]
  const band = stage(d, point, 112)
  band([0, 0.04], [89, 0.04], 0x3c623a)
  band([38, 0.08], [48, 0.08], 0x9c4838)
  band([48, 0.1], [59, 0.1], 0x8d483d)
  for (let i = 0; i < 9; i++) band([38 + i * 1.15, 0.11], [38.12 + i * 1.15, 0.11], 0xffe7c7)
  ground(bowl, 0, 0, 72, 114, pitch, 0.15)
  // Seats and risers share the stadium batch. Narrow radial steps interrupt the lower flag.
  for (let i = 0; i < 24; i++) {
    const a = 56 + i * 1.76,
      h = 2 + i * 0.9
    const onAisle = (j) => (j + 3) % 5 === 0
    band([a, h], [a + 1.76, h + 0.81], (j) => {
      if (i === 10 || i === 11) return 0x484848
      if (i < 10 && j >= 21 && j <= 34) return [0xb53238, 0x234d93, 0xdaa72c][Math.floor(i * 0.299)]
      if (i < 10 && j >= 52 && j <= 55) return j % 2 === 0 ? 0x276344 : 0x3d5d8e
      if (i > 19 && j % 7 === 4) return 0x404040
      return onAisle(j) ? 0xcaa359 : i < 10 ? 0xb3afa8 : 0x828383
    })
    band([a + 1.76, h + 0.81], [a + 1.76, h + 0.9], 0x6c635b)
  }
  // Blocks of green seats spell ESTADO on the north turn.
  const letters = [
    [7, 4, 7, 4, 7],
    [7, 4, 7, 1, 7],
    [7, 2, 2, 2, 2],
    [2, 5, 7, 5, 5],
    [6, 5, 5, 5, 6],
    [7, 5, 5, 5, 7],
  ]
  const seat = (x, y) => point(((50 - x * 0.61) * TAU) / 112, 70 - y * 1.95, 9.84 - y * 0.998)
  for (const [k, rows] of letters.entries()) {
    for (const [row, bits] of rows.entries()) {
      for (let i = 0; i < 3; i++) {
        if (!(bits & (4 >> i))) continue
        const x = k * 4 + i
        d.quad(seat(x, row), seat(x + 1, row), seat(x + 1, row + 1), seat(x, row + 1), 0x115344)
      }
    }
  }
  band([97, 0], [101, 24], 0x454448)
  band([101, 10], [102, 18], 0x233645)
  band([102, 18], [102, 19], 0xb88835)
  // Open concourse under the fabric scallops. Horizontal slabs, railings and
  // diagonal struts share the stand mesh, including its dark ground contact.
  for (let y = 2; y < 24; y += 5) {
    band([101.85, y], [104.9, y + 0.24], 0x847e73)
    band([104.9, y + 0.24], [104.9, y + 0.63], 0x676364)
    band([104.3, y + 1.49], [104.3, y + 1.62], 0x827b76)
  }
  band([99, 0.16], [108, 0.16], 0x45413e)
  for (let i = 0; i < 112; i++) {
    const a = (i * TAU) / 112,
      b = ((i + 1) * TAU) / 112
    const [x, , z] = point(a, 103, 0)
    d.pole(x, 0, z, 0.64, 26, 0x41475a)
    for (const y of [2.6, 12.6]) {
      const start = point(a, 104, y),
        end = point(b, 104, y + 9.4)
      d.quad(start, end, point(b, 104, y + 9.93), point(a, 104, y + 0.53), 0x777978)
    }
    // Paired panels form the fabric vaults around the two ends and the east stand.
    // The west roof is a separate straight run between the two stair drums.
    if (sin((a + b) * 0.5) < -0.937) continue
    const rib = (angle, t, outer) => {
      // Ease the inner vault down below the open stair landings at each end.
      const step = clamp((-sin(angle) - 0.73) / 0.12, 0, 1)
      return point(
        angle,
        outer ? 109 : 77,
        (outer ? 25 : 29) + sin(t * Math.PI) * (3.1 - step * 2.54)
      )
    }
    const vault = (t, outer) => rib(a + (b - a) * t, ((i % 2) + t) * 0.5, outer)
    for (let j = 0; j < 3; j++) {
      const u = j / 3,
        v = (j + 1) / 3
      const gray = [0xb4c0cd, 0xcdced1, 0xd3d6de, 0xd9dde2, 0xc4c9d1, 0xaebac8][(i % 2) * 3 + j]
      d.quad(vault(u, true), vault(v, true), vault(v, false), vault(u, false), gray)
      d.quad(
        vault(u, false),
        vault(v, false),
        point(a + (b - a) * v, 77, 28),
        point(a + (b - a) * u, 77, 28),
        0x909ba3
      )
    }
    d.quad(
      point(a, 76.7, 28),
      point(b, 76.7, 28),
      point(b, 76.7, 27.36),
      point(a, 76.7, 27.36),
      0x495665
    )
  }
  for (const x of [-72, 72])
    for (const z of [-127, 127]) {
      d.pole(x, 0, z, 0.75, 46, 0xcbd1d4)
      prism(d, x, z, 12, 2.5, 44, 49, 0x9caaad, 0xe3e3df)
      for (let i = 0; i < 7; i++)
        prism(d, x - 5 + i * 1.6, z - Math.sign(z) * 1.45, 1.28, 0.35, 44.6, 48.7, 0xfff8df)
    }
  for (const z of [-52.5, 52.5]) {
    for (const x of [-3.66, 3.66]) d.pole(x, 0.1, z, 0.12, 2.54, 0xfefdf7)
    prism(d, 0, z, 7.6, 0.2, 2.52, 2.74, 0xfefdf7)
  }
  // Recessed entry bays, glass gates and a covered concourse at the west stand.
  for (let j = -5; j <= 5; j++) {
    const z = j * 7
    prism(d, -102, z, 7, 6.8, 0.1, 7.7, 0x253944, 0xa4adad)
    prism(d, -105.6, z, 0.18, 5.2, 0.2, 5.5, 0x386075)
    for (let i = -2; i <= 2; i++) prism(d, -105.83, z + 1.2 * i, 0.1, 0.13, 0, 5.65, 0xb8c1c2)
    prism(d, -106, z, 0.3, 6, 5.6, 6.3, j % 2 ? 0xedc851 : 0x298297)
    prism(d, -110, z, 12, 7.05, 7.3, 7.8, 0x8b9798, 0xeae6da)
    d.pole(-114.6, 0, z + 3.3, 0.26, 7.5, 0xc9ceca)
    for (let k = -1; k <= 1; k++) d.pole(-118, 0, z + 1.8 * k, 0.18, 1.05, 0xf8d457)
  }
  prism(d, -120, 0, 36, 80, 0.024, 0.09, 0xbdb9b0)
  d.finish()
  board(bowl, 'CTE CACHAMAY', 0, 14, 145, 0, 42, 5.7, '#124568')

  const loyola = campus(1971, -446)
  loyola.name = 'Loyola'
  buildLoyola(T, loyola, batch, solid, texture, foliage)

  const meru = campus(-798, 113)
  meru.rotation.y = 0.345
  const glass = batch(meru, solid)
  // The crown drops in stages around two curved wings. Continuous vertical
  // strips give the facade a changing reflection without individual rooms.
  prism(glass, 0, 0, 48, 49, 0, 10.6, 0x735343)
  for (const side of [-1, 1]) {
    for (let k = -21; k < 21; k += 3.5) {
      glass.quad(
        [k, 4, side * 24.6],
        [k + 2.8, 4, side * 24.6],
        [k + 2.8, 9, side * 24.6],
        [k, 9, side * 24.6],
        0x183347
      )
      glass.quad(
        [side * 24.1, 4, k],
        [side * 24.1, 4, k + 2.8],
        [side * 24.1, 9, k + 2.8],
        [side * 24.1, 9, k],
        0x17353e
      )
    }
    for (const y of [3.9, 9.5, 10.36]) prism(glass, 0, 0, 49, 50, y, y + 0.21, 0xc4b197)
    const at = (i, y, dr = 0) => {
      const a = (i * Math.PI) / 24
      return [side * (2 + sin(a) * (16 + dr)), y, cos(a) * (21 + dr)]
    }
    for (let i = 0; i < 24; i++) {
      const h = 39 + Math.floor(i / 4) * 4.4
      const strip = (l, r, b, t, f, col) =>
        glass.quad(at(l, b, f), at(r, b, f), at(r, t, f), at(l, t, f), col)
      strip(
        i,
        i + 1,
        10.6,
        h,
        0,
        [0x516e77, 0x67858e, 0x768f95, 0x425966, 0x34566b][(i * 7 + 5 + side) % 5]
      )
      strip(i, i + 0.042, 10.6, h, 0.035, 0x243b57)
      strip(i, i + 1, h - 0.42, h + 0.27, 0.09, 0xbdc9d0)
      const inner = (n, y) => [0, y, at(n, y)[2]]
      glass.quad(at(i, h), at(i + 1, h), inner(i + 1, h), inner(i, h), 0x78868d)
      if (i % 4 === 0 && i)
        glass.quad(at(i, h - 4.4), at(i, h), inner(i, h), inner(i, h - 4.4), 0xc4c7c7)
      for (let y = 13; y < h - 1; y += 3.29) {
        if ((Math.round(y * 11) + i * 7) % 6 === 1)
          strip(i + 0.04, i + 0.54, y + 0.09, y + 1.94, 0.031, 0x636f71)
        strip(i, i + 1, y, y + 0.07, 0.04, 0x25415b)
        if ((Math.round(y * 9) + i * 17) % 15 === 1) {
          strip(i + 0.17, i + 0.85, y + 0.35, y + 1.34, 0.15, 0x152536)
          strip(i + 0.17, i + 0.85, y + 1.34, y + 1.52, 0.25, 0xb4d3de)
        }
      }
    }
  }
  prism(glass, 0, 0, 4.01, 42.1, 10.6, 39, 0x193253)
  prism(glass, 0, -12, 5, 18, 39, 62, 0x1f3955)
  prism(glass, 0, -12, 20, 15, 62, 62.52, 0x9fa8af)
  prism(glass, 0, 27.8, 21, 8, 4.5, 5, 0x9da6a1, 0xc5c5c0)
  for (const x of [-9, 9]) glass.pole(x, 0, 30, 0.27, 4.5, 0xa9acb2)
  glass.finish()
  board(meru, 'Hotel Plaza Merú', 0, 6.23, 31.82, 0, 16, 2.45, '#184d42', '#e5f8c0')
  board(meru, 'Hotel Plaza Merú', 0, 63.15, -3.97, 0, 18, 2.3, '#164c4a', '#aff592')
  // Each entrance uses local coordinates relative to its mapped frontage.
  // Batch construction detail once and share geometry with the atlas scene.
  const districts = []
  // Covered walkway connecting the two shopping centres over Carrera Guri.
  const link = campus(-480, 211)
  link.rotation.y = -avAngle
  districts.push(link)
  const span = batch(link, solid)
  // Carrera Guri looking north (Commons files 181106939 and 181106942).
  // The direction panel sits on the east verge before the walkway.
  span.pole(7.71, 0, 88, 0.112, 7.8, 0x4e5660)
  prism(span, 5.82, 88, 4.26, 0.13, 7.51, 7.66, 0x47555a)
  board(link, 'PUENTE CARONÍ', 4.95, 7.04, 88.21, 0, 5.5, 1.04, '#086954')
  board(link, '↑  AV. LAS AMÉRICAS', 4.95, 6.01, 88.21, 0, 5.5, 1.04, '#086954')
  for (const z of [23, 71, 119]) {
    span.pole(-7.8, 0, z, 0.103, 9, 0x89989c)
    for (const s of [-1, 1]) {
      const x = -7.8 + 2.9 * s
      span.quad([-7.8, 8.78, z], [x, 9.54, z], [x, 9.68, z], [-7.8, 8.94, z], 0x9ca5a2)
      prism(span, x, z, 1, 0.38, 9.47, 9.69, 0x505762)
    }
  }
  prism(span, 0, 0, 53, 6, 5.97, 6.57, 0xd1c2aa)
  span.quad([-26.5, 5.97, -3], [26.5, 5.97, -3], [26.5, 5.97, 3], [-26.5, 5.97, 3], 0x7d7166)
  for (const side of [-1, 1]) {
    const z = side * 2.85
    const beam = (x0, x1, y0, y1, w, c) =>
      span.quad([x0, y0, z], [x1, y1, z], [x1, y1 + w, z], [x0, y0 + w, z], c)
    beam(-26.5, 26.5, 6.57, 6.57, 0.87, 0xa65539)
    beam(-26.5, 26.5, 7.52, 7.52, 0.14, 0xe3d8c1)
    beam(-26.5, 26.5, 9.67, 9.67, 0.26, 0xf6d0a7)
    for (let x = -25; x <= 25; x += 5) {
      beam(x, x + 0.22, 6.57, 6.57, 3.1, 0x775643)
      if (x < 25) beam(x, x + 5, 7.62, 9.6, 0.12, 0x7a5b48)
    }
    span.quad(
      [-26.5, 9.84, side * 3.39],
      [26.5, 9.84, side * 3.39],
      [26.5, 10.67, 0],
      [-26.5, 10.67, 0],
      0xab4b30
    )
    prism(span, side * 16, 0, 1.2, 5.7, 0, 6, 0xc5b9a3)
  }
  span.finish()
  board(link, 'CIUDAD ALTA VISTA', 0, 6.87, 3.04, 0, 13, 1.45, '#8e412e', '#fff5d7')
  // Reuse the same photographed glass door bays used along the streets.
  function windows(root, count, width, height, z) {
    const parts = batch(root, shops)
    const panes = batch(root, solid)
    for (let i = 0; i < count; i++) {
      const l = (i - count / 2) * width,
        r = l + width
      const middle = Math.abs(i - (count - 1) / 2)
      const mullion = 0x819296
      for (let j = 0; j < 4; j++)
        prism(panes, l + (width * j) / 4, z + 0.04, 0.065, 0.08, 0.03, height, mullion)
      prism(panes, (l + r) / 2, z + 0.075, width, 0.06, height * 0.76, height * 0.76 + 0.07, mullion)
      if (middle > 0.5) {
        const tint = [0x2a4d52, 0x356070, 0x284455][i % 3]
        prism(panes, (l + r) / 2, z - 0.02, width, 0.04, 0, height, tint)
        for (let j = 0; j < 4; j++) {
          const x = l + (j * width) / 4
          panes.quad(
            [x, height * 0.42, 0.01 + z],
            [x + width / 4, height * 0.5, z + 0.01],
            [x + width / 4, height, z + 0.01],
            [x, height, z + 0.01],
            i % 2 ? 0x477487 : 0x496c75
          )
        }
        prism(panes, (l + r) / 2, z + 0.05, width, 0.025, 1.06, 1.14, 0xe4e0ce)
        continue
      }
      uvQuad(
        parts,
        [l, 0.1, z],
        [r, 0.1, z],
        [r, height, z],
        [l, height, z],
        i % 2 ? 0xcee0e2 : 0xffffff,
        i % 2 ? 0.996 : 0.504,
        0.755,
        i % 2 ? -0.492 : 0.492,
        0.24
      )
    }
    panes.finish()
    parts.finish()
  }
  const white = 0xf1e6cc,
    steel = 0x344548,
    cedar = 0xa25d36,
    glassBlue = 0x21637e
  function frontage(x, z, yaw) {
    const root = campus(x, z)
    districts.push(root)
    root.rotation.y = yaw
    const mesh = batch(root, solid)
    const slab = (x, z, w, d, base, h, col) => prism(mesh, x, z, w, d, base, base + h, col)
    function arcade(span, depth, height, colour = steel, openCenter = false) {
      slab(0, depth / 2, span, depth, height, 0.22, colour)
      slab(0, depth, span, 0.21, height - 0.27, 0.4, colour)
      for (let j = -2; j <= 2; j++) {
        if (!j && openCenter) continue
        const x = (j * (span - 1)) / 4
        for (const v of [-0.18, 0.18]) mesh.pole(x + v, 0, depth - 0.44, 0.088, height, colour)
        slab(x, depth / 2, 0.18, depth, height - 0.22, 0.24, colour)
      }
    }
    function planter(x, z) {
      const pot = stage(mesh, (a, r, y) => [x + sin(a) * r, y, z + cos(a) * r], 14)
      pot([0.36, 0], [0.5, 0.64], 0xb6744e)
      pot([0.5, 0.64], [0, 0.64], 0x4f3b31)
      for (let i = 0; i < 28; i++) {
        const a = i * 2.4,
          r = 0.6 + (i % 7) * 0.05,
          h = 1.1 + (i % 3) * 0.28
        mesh.tri(
          [x, 0.62, z],
          [x + sin(a) * r, h, z + cos(a) * r],
          [x + sin(a + 0.35) * r * 0.6, 1.1, z + cos(a + 0.35) * r * 0.6],
          [0x405f25, 0x718832, 0x366c37][i % 3]
        )
      }
    }
    return { root, mesh, slab, arcade, planter }
  }
  function terrace(x, z, yaw, label, accent, bg) {
    const { root, mesh, slab, arcade, planter } = frontage(x, z, yaw)
    slab(0, 2, 35, 4, 0, 0.085, 0xba9b81)
    for (let i = -17; i <= 17; i++) slab(i, 2, 0.018, 4, 0.085, 0.01, 0x876851)
    arcade(34, 2.5, 3.34, steel, true)
    for (let j = -17; j < 17; j++) slab(j + 0.5, 1.17, 0.62, 2.7, 3.56, 0.09, cedar)
    for (let j = -16; j <= 16; j++) slab(j, 0.64, 0.12, 0.13, 4.45, 4.6, cedar)
    slab(0, 0.71, 16, 0.25, 5.37, 2.81, steel)
    board(root, label, 0, 6.77, 0.86, 0, 15.86, 2.62, bg, '#fff2d6')
    for (const u of [-13, -8, 8, 13]) {
      const parasol = stage(mesh, (a, r, y) => [u + sin(a) * r, y, 3.8 + cos(a) * r], 16)
      mesh.pole(u, 0.08, 3.8, 0.04, 2.78, steel)
      parasol([0, 2.99], [1.67, 2.42], (k) => (k % 4 < 2 ? accent : white))
      parasol([1.67, 2.42], [1.67, 2.29], (k) => (k % 4 < 2 ? accent : white))
      parasol([0, 0.88], [0.61, 0.88], cedar)
      parasol([0.61, 0.88], [0.61, 0.8], steel)
      for (const side of [-1, 1]) {
        slab(u + side * 0.83, 3.8, 0.44, 0.47, 0.48, 0.08, cedar)
        slab(u + side * 1.05, 3.8, 0.06, 0.47, 0.54, 0.44, cedar)
        for (const i of [-0.17, 0.17])
          for (const j of [-0.2, 0.2])
            slab(u + side * 0.83 + i, 3.8 + j, 0.044, 0.044, 0.08, 0.4, steel)
      }
    }
    for (const u of [-16.75, -3.7, 3.7, 16.75]) planter(u, 2.87)
    mesh.finish()
  }
  terrace(799, -964.4, 0.072, 'Lagar’s   RESTOBAR', 0x942b24, '#4c211d')
  terrace(781.5, -950.8, Math.PI - 0.493, 'Civeta   CAFÉ', 0x157467, '#173a35')
  {
    const { root, slab, mesh, planter } = frontage(816, -964, 1.3)
    slab(0, 0, 2, 0.62, 0, 7.3, steel)
    for (const u of [-2.8, 2.8]) slab(u, 0, 0.22, 0.4, 0, 7.4, cedar)
    board(root, 'Costa América', 0, 6, 0.34, 0, 6.55, 1.7, '#174354', '#fff6d9')
    board(root, 'LAGAR’S   ·   CIVETA', 0, 4.68, 0.34, 0, 5.39, 0.72, '#ab5a31')
    planter(-2.8, 0.56)
    planter(2.8, 0.56)
    mesh.finish()
  }
  {
    const { root, mesh, slab, arcade, planter } = frontage(-1347.8, 433.85, 0.344)
    arcade(42, 8, 7.25, white)
    windows(root, 6, 6, 4.46, 1.03)
    for (let i = -19; i <= 19; i++) {
      slab(i, 4, 0.14, 8, 7.45, 0.3, 0x667374)
      if (i % 2 === 0) slab(i, 8, 0.11, 0.16, 5.75, 1.5, steel)
      slab(i, 1, 0.09, 0.12, 0.08, 5.63, steel)
    }
    for (let i = -2; i <= 2; i++) slab(i * 7.5, 0.82, 7.44, 0.23, 0.05, 5.62, glassBlue)
    slab(0, 8, 40, 0.25, 5.7, 0.15, steel)
    for (const x of [-11, -5, 5, 11]) slab(x, 7.8, 0.34, 0.54, 7.33, 2.48, steel)

    board(root, 'Orinokia   MALL', 0, 5.21, 8.2, 0, 8, 1.21, '#155a47')
    for (const u of [-18, -11, 11, 18]) planter(u, 8.7)
    // Freestanding white pylons and curved coloured fins at the mall.
    for (const u of [-34, -28.4]) {
      slab(u, 17, 0.96, 1.26, 0, 19.1, white)
      slab(u, 17.7, 0.45, 0.14, 0, 18.44, 0xead9b9)
    }
    for (const [i, col] of [0x0a865d, 0xffb31d, 0xcd3925, 0x167db3].entries()) {
      function arc(t, y) {
        return [
          -35.3 + t * 8,
          10 + i * 1.63 + y + sin(t * 2.6 + i * 0.24) * 1.48,
          17.92 + sin(t * 3.14) * 1.4,
        ]
      }
      for (let j = 0; j < 16; j++) {
        const a = j / 16,
          b = (j + 1) / 16
        mesh.quad(arc(a, 0), arc(b, 0), arc(b, 1.22), arc(a, 1.22), col)
      }
    }
    mesh.finish()
  }
  {
    const { root, mesh, slab, arcade, planter } = frontage(2015, -100, -2.25)
    arcade(31, 3.75, 3.96, 0x80716a, true)
    windows(root, 5, 5.76, 3.86, 1.08)
    slab(-9, 3.72, 11, 0.63, 4, 1.26, 0x145d80)
    board(root, 'UCAB     GUAYANA', -9, 4.64, 4.05, 0, 10.86, 1.2, '#115579')
    for (let i = -2; i <= 2; i++) {
      slab(i * 5.8, 0.8, 5.7, 0.29, 0.12, 4.18, glassBlue)
      slab(i * 5.8, 1, 0.13, 0.13, 0.12, 4.18, white)
    }
    for (let i = -6; i <= 6; i++) slab(i * 2.5, 1.88, 0.24, 3.76, 4.15, 0.19, 0x665d5e)
    for (const u of [-14, -5.4, 5.4, 14]) planter(u, 7.7)
    for (const side of [-1, 1]) {
      slab(side * 22, 6, 12, 0.56, 0, 0.8, white)
      for (let i = 0; i < 26; i++) slab(side * (16 + i * 0.46), 6, 0.051, 0.051, 0.8, 1.12, steel)
    }
    mesh.finish()
  }
  const rails = perimeterMaterial(T, texture)
  for (const site of Object.values(grounds)) {
    const fences = campus(0, 0)
    fences.userData.perimeter = true
    buildPerimeter(site, batch(fences, rails), batch(fences, solid))
    districts.push(fences)
  }
  addLandmarkDetails({ T, campus, solid, batch, stage, board, bowl, districts })
  const builders = landmarkTools({ T, campus, batch, solid, districts, texture, foliage })
  buildPublicSpaces(builders)
  buildNavidad(builders)
  buildVillaPlaza(builders)
  buildRecreation(builders)
  buildFrontages(builders)
  buildFacilities(builders)
  buildCampuses(builders)
  buildCityEntrances(builders)
  builders.finish()
  return [bowl, loyola, meru, ...districts]
}

// Proportions from public exterior views, tied to the same OSM frame as
// the fields. Structural detailing is illustrative. See docs/grounds.md.
function addLandmarkDetails({ T, campus, solid, batch, stage, board, bowl, districts }) {
  function landmark(x, z, yaw = 0) {
    const group = campus(x, z)
    group.rotation.y = yaw
    districts.push(group)
    return [group, batch(group, solid)]
  }
  const chalk = 0xf4f1e6,
    metal = 0x586571
  const west = batch(bowl, solid)
  // West grandstand, yellow stair drums and scalloped canopy.
  for (const end of [-1, 1]) {
    const drum = (a, r, y) => [-91 + r * cos(a), y, end * 74 + r * sin(a)]
    const wrap = stage(west, drum, 36)
    for (let i = 0; i < 5; i++) {
      wrap([18, i * 6], [18, i * 6 + 5.32], 0xd49a21)
      wrap([17.78, i * 6 + 5.3], [17.78, (i + 1) * 6], 0x534333)
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * TAU) / 36,
        b = ((i + 1) * TAU) / 36
      const top = (t) => 33.36 - 3.18 * cos(t)
      west.quad(drum(a, 18, 30), drum(b, 18, 30), drum(b, 18, top(b)), drum(a, 18, top(a)), 0xdaa024)
      west.tri(drum(a, 18, 29.86), drum(b, 18, 29.86), [-91, 29.86, end * 74], 0x48454a)
      west.quad(
        drum(a, 18, top(a)),
        drum(b, 18, top(b)),
        drum(b, 18, top(b) + 0.32),
        drum(a, 18, top(a) + 0.32),
        metal
      )
      // Rails follow the curved inside edge. A few light beams span the open top.
      for (const y of [30.4, 31.7, 33.1, 34.5]) {
        if (y > top(a)) continue
        west.quad(
          drum(a, 17.68, y),
          drum(b, 17.68, y),
          drum(b, 17.68, y + 0.28),
          drum(a, 17.68, y + 0.28),
          0xdce0de
        )
      }
      if (i < 18 && i % 3 === 1) {
        const len = 35 * sin(a)
        prism(west, -91 + 17.5 * cos(a), end * 74, 0.4, len, top(a) - 0.26, top(a) + 0.08, 0xb6bfbe)
      }
      if (i % 2 === 0) west.pole(...drum(a, 17.9, 30), 0.17, top(a) - 29, 0xc2c2bb)
    }
  }
  // Switchback landings disappear into the two stair drums.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const y = j * 5
      const r = (k, h, x) => [x, y + h, sign * (44 + k)]
      west.quad(r(0, 0, -110), r(16, 5, -110), r(16, 5, -99), r(0, 0, -99), 0x837f73)
      for (const h of [0, 1.25])
        west.quad(
          r(0, h, -110),
          r(16, 5 + h, -110),
          r(16, 5.24 + h, -110),
          r(0, 0.24 + h, -110),
          0xb4ac96
        )
    }
  }
  for (let bay = -4; bay <= 4; bay++) {
    const z = bay * 10
    prism(west, -106, z, 4, 9.95, 8, 24, 0x354956)
    for (let level = 0; level < 3; level++) {
      const h = 8 + level * 5
      prism(west, -109, z, 4, 10, h, h + 0.54, 0x969d9b, chalk)
      for (let j = -4; j <= 4; j += 2) prism(west, -110, z + j, 0.1, 0.1, h + 0.54, h + 1.7, metal)
      prism(west, -110, z, 0.12, 10, h + 1.7, h + 1.8, chalk)
    }
    west.pole(-111, 0, z - 5, 0.31, 25.8, chalk)
    for (let i = 0; i < 10; i++) {
      const roof = (x, t) => [x, 25.8 + 2.9 * sin((Math.PI * t) / 10), z - 5 + t]
      west.quad(
        roof(-113, i),
        roof(-78, i),
        roof(-78, i + 1),
        roof(-113, i + 1),
        [0x9caec3, 0xc2cddc, 0xd6d6d9, 0xc2cddc, 0x9caec3][Math.floor(i / 2)]
      )
      west.quad(
        roof(-113, i),
        roof(-113, i + 1),
        [-113, 25, z - 4 + i],
        [-113, 25, z - 5 + i],
        0xdfdfda
      )
    }
  }
  prism(west, -111.28, 0, 4, 12, 0, 29, 0x2d5668)
  for (const z of [-6, 6]) prism(west, -113, z, 1.3, 1.6, 0, 29.5, chalk)
  for (let j = 0; j <= 6; j++) prism(west, -113.36, 0, 0.24, 12, 4 * j, 4 * j + 0.22, metal)
  for (let j = 0; j < 10; j++)
    prism(west, -123 - j * 0.64, 0, 0.65, 78, 0, 1.56 - j * 0.15, 0x9d9284, 0xe1d6be)
  west.finish()
  board(bowl, 'C T E    C A C H A M A Y', -114, 21, 0, -Math.PI / 2, 41, 3.75, '#1b4254')
  // Red brick and blue glazing on the diagonal UCAB library elevation.
  const [library, wall] = landmark(2011, -96, 0.66)
  prism(wall, 0, 0, 28.4, 1.1, 0, 20.6, 0x953f2b)
  for (const side of [-1, 1]) {
    prism(wall, side * 14, -0.58, 1.08, 2.7, 0, 21.6, 0xd1c7ac)
    prism(wall, side * 9, -0.95, 5.7, 1.25, 0.3, 20.7, 0x517f9d)
    for (let i = -2; i <= 2; i++)
      prism(wall, side * 9 + i * 1.39, -1.6, 0.055, 0.075, 0.3, 20.7, metal)
    for (let i = 0; i < 13; i++)
      prism(wall, side * 9, -1.6, 5.7, 0.085, 0.3 + i * 1.67, 0.36 + i * 1.67, metal)
  }
  prism(wall, 0, 0, 29, 2.8, 20.6, 21.65, 0xcfc6b4)
  wall.finish()
  board(library, 'BIBLIOTECA    •    UCAB', 9, 3.2, -1.74, Math.PI, 5.6, 0.82, '#823f31')
  // Service frontage along Avenida Las Américas.
  const [retail, walk] = landmark(826, -978, 1.17)
  for (let i = 0; i < 6; i++) {
    prism(walk, 0, -1, 19, 9, 0.23 * i, 0.23 * i + 0.18, 0xc5a88d)
    prism(walk, 0, 3.7 + i * 0.32, 19, 0.34, 0, 1.29 - 0.21 * i, 0x987e6e, 0xcdb49c)
  }
  for (const u of [-8, -4, 4, 8]) {
    walk.pole(u, 1.2, 3.5, 0.09, 2.98, metal)
    prism(walk, u, 3.5, 2.7, 1.27, 4.14, 4.35, 0x773e31)
    for (let j = -3; j <= 3; j++) prism(walk, u + j * 0.37, 3.5, 0.12, 1.37, 4.32, 4.44, 0xb98458)
  }
  walk.finish()
  board(retail, 'COSTA AMÉRICA', 0, 3.2, 3.8, 0, 8, 1.5, '#163b43')
  // Parking lot light crowns and taxi rank outside Orinokia.
  const [mall, lot] = landmark(-1350, 437, 0.34)
  for (const u of [-52, 17, 55, 104]) {
    lot.pole(u, 0, 27, 0.14, 16, metal)
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      prism(lot, u + cos(a), 27 + sin(a), 1, 0.55, 15.42, 15.72, metal, chalk, a)
    }
  }
  for (const u of [6, 17]) lot.pole(u, 0, 11, 0.13, 3.35, metal)
  prism(lot, 11.5, 11, 12.3, 2.45, 3.3, 3.56, 0x9da09c, chalk)
  prism(lot, 11.5, 11, 10, 0.58, 0.39, 0.52, 0xaa9977)
  board(mall, 'TAXI    •    ORINOKIA', 11.5, 3.3, 12.3, 0, 6.45, 0.93, '#ffc530', '#183044')
  lot.finish()
}

;
// Map and street cameras share the same landmarks. The numeric key is a
// stable share URL, independent of translations and search ranking.
// key, block (when the site owns a facade), eye x/z, aim x/z, walking pitch.
const extraDestinations = new Map([
  [113, ['Sala de Arte Sidor', -102, 302, 'building']],
  [114, ['Rosa Bela Hotel & Convention Center', -5090, 2138, 'building']],
  [140, ['C.C. Doña Delia', 1926, -2075, 'building']],
  [142, ['C.C. Gran Sabana', -6042, 2891, 'building']],
  [143, ['Edificio Aloha', 1507, -2261, 'building']],
  [144, ['Edificio Amaral', 1145, -1848, 'building']],
  [145, ['Edificio Banvenez', 1675, -2052, 'building']],
  [146, ['Edificio Budapest', 1566, -1642, 'building']],
  [147, ['Edificio Coronado Plaza', 1411, -2482, 'building']],
  [149, ['Edificio General de Seguros', 1285, -1356, 'building']],
  [151, ['Edificio Paris', 1532, -1274, 'building']],
  [153, ['Edificio Yocoima', 1686, -2473, 'building']],
  [156, ['Residencias Parque Caroní I', 1294, 1611, 'building']],
  [159, ['Torre Royal', 1687, -2384, 'building']],

  [111, ['Plaza de la Navidad', 502, -494, 'park']],
])
const streetViews = [
  [0, 0, 5694, -1564, 5646, -1544, 0.077], // Parque La Llovizna
  [2, 0, 3597, -1441, 3627, -1429, 0.051], // Parque Cachamay
  [3, 0, 3014, 176, 2998, 186, 0.031], // Parque Loefling
  [4, 24068, 6619.37, -1069.57, 6609.23, -1040.15, 0.095], // Ecomuseo del Caroní
  [13, 0, -58, 31, -54, 47, 0.045], // Plaza del Hierro
  [14, 0, -824, 391, -844, 338, 0.02], // Plaza Monumental CVG
  [15, 24964, 945.92, -2251.81, 974.44, -2258.61, 0.068], // Centro Cívico
  [26, 0, -5017, 1885, -5078, 1868, 0.078], // Redoma La Piña (Bauxilum)
  [28, 0, 3513, -1839, 3714, -1843, 0.05], // CTE Cachamay
  [29, 0, 2294, 1605, 2268.8, 1573.8, 0.221], // Centro Ítalo Venezolano
  [37, 0, -1331, 481, -1346, 437, 0.114], // Orinokia Mall
  [38, 25407, -369, 81, -331, 106, 0.113], // C.C. Ciudad Alta Vista I
  [39, 25408, -581, 355, -648, 318, 0.11], // C.C. Ciudad Alta Vista II
  [40, 0, 800, -953, 799, -963, 0.282], // C.C. Costa América
  [41, 25429, -825, -12, -793, 9, 0.216], // Ciudad Traki Alta Vista
  [42, 320, -4607, 3654, -4614, 3674, 0.13], // C.C. Plaza Atlántico Mall
  [43, 24230, 727, 1082, 743, 1087, 0.136], // C.C. La Churuata
  [44, 31, -41, -118, -17, -128, 0.179], // C.C. Mamy
  [45, 25614, 202, 302, 169, 282, 0.153], // C.C. Naraya
  [46, 25624, 91, 266, 70, 252, 0.318], // C.C. Babilonia
  [47, 24212, 1138, -2191, 1162, -2222, 0.233], // C.C. Caroní
  [49, 25519, 1303, -1298, 1274, -1306, 0.269], // C.C. Torre Loreto
  [54, 24180, 1249, 793, 1271, 815, 0.061], // Central Santo Tomé III
  [55, 0, -3019, 2289, -3016, 2274, 0.026], // Mercado de Unare
  [62, 0, 2003, -108, 2011, -96, 0.38], // UCAB Guayana
  [63, 24760, 20.4, 1803, 13.24, 1753.98, 0.14], // UNEXPO
  [70, 24, 794, -108, 869, -72, 0.069], // Parroquia Catedral San Juan Pablo II
  [75, 0, -700, 130, -798, 113, 0.196], // Hotel Plaza Merú
  [76, 25102, 4562.38, -2187.69, 4576.48, -2167.09, 0.089], // Hotel Venetur Orinoco
  [77, 24641, 975.89, -2184.54, 953.14, -2196.1, 0.11], // Hotel Rasil
  [78, 24198, 2059.83, -2248.06, 2034.54, -2204.72, 0.258], // Hotel Embajador
  [79, 25702, 158, 200, 174, 109, 0.225], // Torre Caura
  [80, 25680, 499, 157, 412, 107, 0.208], // Torre Edelca
  [82, 25752, -1334, 499, -1268, 561, 0.254], // Torre Bell
  [85, 25729, -271, 340, -374, 378, 0.252], // Torre El Alférez
  [87, 25439, -547, 96, -496, 60, 0.283], // Torre Empresarial Atlantis
  [89, 71, -3250, 1088, -3259, 1059, 0.075], // Aeropuerto Internacional Manuel Carlos Piar
  [90, 55, -1900, 904, -1875, 863, 0.05], // Terminal de Pasajeros de Puerto Ordaz
  [93, 57, -675.61, 1224.79, -670.56, 1241.37, 0.151], // Hospital Uyapar
  [95, 24913, 1711.1, -1430.72, 1749.5, -1469.87, 0.13], // Clínica Puerto Ordaz
  [100, 27, 256, 155, 279, 68, 0.251], // Torre Maxys
  [101, 25630, -169, 250, -120, 201, 0.242], // Torre Nekuima
  [102, 25488, 28, -120, 79, -181, 0.284], // Torre Guayana
  [104, 25422, -663, 196, -679, 151, 0.325], // Torre Belear
  [105, 25728, -438, 279, -402, 342, 0.177], // Torre CEM
  [106, 25625, 49, 114, 26, 163, 0.148], // Edificio Provincial
  [107, 25440, -488, 157, -476, 90, 0.246], // Edificio Altamira
  [108, 25441, -322, 93, -341, 33, 0.223], // Edificio Tamanaco I
  [109, 43, 142, 339, 171, 418, 0.257], // Edificio Urimán II
  [110, 28, 432, 232, 438, 167, 0.271], // Edificio Araguaney
  [111, 0, 501, -517, 502, -494, 0.27], // Plaza de la Navidad
  [5, 0, 5918.9, -2051.62, 5909, -2081, 0.03], // Teatro de Piedras
  [24, 0, -185.58, 251.32, -190, 239, 0.056], // Monumento de Las Grapas
  [30, 0, 1422, -1915, 1390, -1894, 0.054], // Polideportivo de Ferrominera
  [31, 0, -3631.9, 3094.1, -3631.08, 3088.3, 0.076], // Polideportivo Venalum
  [34, 0, 3898, -2663, 3902, -2717, 0.018], // Club Náutico Caroní
  [51, 24221, 543, -1262, 546, -1222, 0.146], // C.C. Chilemex
  [56, 24588, 1509, -2481, 1520, -2472, 0.085], // Mercado de Puerto Ordaz
  [58, 24334, 783.7, -955.2, 781.5, -950.8, 0.071], // Civeta Café
  [61, 0, 2003, -399, 1965, -440, 0.1], // Colegio Loyola Gumilla
  [67, 0, 456, 1497, 462, 1482, 0.089], // U.E. Colegio Loefling
  [71, 24492, 1815, 1250, 1778, 1299, 0.191], // Parroquia Nuestra Señora de Coromoto
  [83, 25727, -387, 231, -320, 282, 0.225], // Torre Colón
  [84, 25460, 246, -225, 295, -190, 0.38], // Torre Movistar
  [86, 24169, 1555, -1503, 1611, -1575, 0.209], // Torre Angi
  [88, 25458, 185, -34, 148, -150, 0.221], // Torre Latina
  [94, 24224, 1348, -2686, 1335.3, -2703, 0.081], // Hospital de Ferrominera
  [96, 24808, 604, -829, 614, -839, 0.182], // Clínica Chilemex
  [98, 25703, 349, -314, 372, -231, 0.153], // Sede de la CVG
  [113, 32, -94, 326, -90.5, 310.8, 0.121], // Sala de Arte Sidor
  [114, 564, -5047, 2189, -5073, 2151, 0.378], // Rosa Bela Hotel & Convention Center
  [120, 23, 1052, 3, 1052, 101, 0.189], // Residencias Arivana Plaza
  [121, 29, 206, 218, 201, 152, 0.278], // Residencias Monte Carmel
  [122, 45, 751, 119, 780, 198, 0.178], // Residencias Arivana Suites
  [123, 25421, -695, 219, -711, 159, 0.195], // Edificio Majo
  [124, 25443, -430, 125, -412, 58, 0.23], // Edificio Tamanaco II
  [125, 25459, 160, -243, 237, -179, 0.264], // Torre Continental
  [126, 25499, -68, -487, 3, -417, 0.286], // Residencias Angostura
  [127, 25620, 87, 269, 116, 218, 0.296], // Edificio Tibidabo
  [128, 25621, 186, 249, 138, 209, 0.252], // Edificio Mimu
  [129, 25629, -135, 285, -105, 232, 0.231], // Edificio Mediterráneo
  [130, 25631, -33, 416, -3, 481, 0.233], // Edificio El Yagual
  [131, 25634, 22, 392, 89, 448, 0.255], // Edificio Urimán I
  [132, 25639, -386, 700, -379, 618, 0.248], // Edificio Camino Real
  [133, 25726, -414, 289, -349, 294, 0.311], // Edificio Monterrey
  [134, 25756, -778, 547, -895, 502, 0.247], // Parque Habitania
  [135, 25760, -1371, 903, -1395, 868, 0.39], // Residencias Villa Verde
  [136, 25761, -1404, 911, -1464, 861, 0.235], // Residencias Braga Park
  [140, 24193, 1902, -2048, 1920, -2067, 0.272], // C.C. Doña Delia
  [142, 477, -5963, 2810, -6001, 2848, 0.061], // C.C. Gran Sabana
  [143, 24899, 1549, -2250, 1507, -2261, 0.135], // Edificio Aloha
  [144, 24387, 1161, -1886, 1148.5, -1854.65, 0.241], // Edificio Amaral
  [145, 24954, 1643, -2026, 1675, -2052, 0.109], // Edificio Banvenez
  [146, 24586, 1602, -1674, 1566, -1642, 0.171], // Edificio Budapest
  [147, 24393, 1383, -2420, 1406, -2472, 0.23], // Edificio Coronado Plaza
  [149, 24300, 1245, -1343, 1279, -1348, 0.291], // Edificio General de Seguros
  [151, 24186, 1491, -1302, 1521, -1283, 0.176], // Edificio Paris
  [153, 24457, 1680, -2411, 1686, -2473, 0.132], // Edificio Yocoima
  [156, 24172, 1343, 1582, 1294, 1611, 0.162], // Residencias Parque Caroní I
  [159, 24202, 1652, -2355, 1687, -2384, 0.285], // Torre Royal
]
// A photo marks the camera, not the character. Step forward on the same
// sightline at tight entrances, leaving the original photo poses unchanged.
// Values are metres of walkable frontage before the kerb, gate or stairs.
const walkingLead = new Map()
const frontageSpace = new Map([
  [5, 18.3], // level aisle in front of the theatre seating
  [34, 5.6], // out from under the canopy, facing the pier
  [39, 5.15],
  [44, 4.9],
  [46, 4.6],
  [58, 1.9],
  [83, 6],
  [84, 3.49],
  [96, 4.1],
  [102, 1.94],
  [108, 2.24],
  [127, 4.1],
  [132, 4.58],
  [140, 4.33],
  [147, 5.47],
  [156, 0.61],
])
// Additional walkable views share the search and deep-link coordinates.
// Keep these separate from the 100 primary landmark comparison cameras.
const secondaryViews = new Map([
  ['#el-guamo', sites[10]],
  ['#unare-1', ['Zona Industrial Unare I', -2591, 1226, 'district']],
  ['#unare-2', ['Zona Industrial Unare II', -3464, 1553, 'district']],
  ['#unare-3', ['Zona Industrial Unare III', -4481, 1898, 'district']],
  ['#puente-caroni', sites.find(([name]) => name === 'Puente Caroní')],
  ['#loyola-patio', ['Patio del Loyola', 2004, -437, 'school']],
  ['#loyola-entrada', ['Entrada del Loyola', 1871, -368.4, 'school']],
  ['#italo-piscinas', ['Piscinas del Ítalo', 2232, 1743, 'park']],
])
const landmarkLinks = new Map()
const landmarkPitch = new Map()
// Cameras use the visitor's approach. A search hit, a map pick and a shared
// link all lead to the same point, even for campuses with several gates.
const campusViews = [
  ['ucab-entrada', 'Entrada de la UCAB Guayana', 1799, -63, 1822, -72, 0.088],
  ['ucab-sur', 'Acceso sur de la UCAB', 1921, 118, 1911, 93, 0.062],
  ['ucab-modulos', 'Módulos de la UCAB', 2054, -87, 2067, -65, 0.212],
  ['ucab-patio', 'Anfiteatro de la UCAB', 1994, -28, 1982, -56, 0.112],
  ['ucab-padel', 'Pádel UCAB', 2149, -242, 2140, -264, 0.043],
  ['los-proceres', 'Colegio Los Próceres', 1265, 1133, 1270, 1103, 0.079],
  ['iberoamericano', 'Colegio Iberoamericano', -597, -244, -600, -262, 0.117],
  ['gonzalo-mendez', 'Gonzalo Méndez II', 672, 353, 679, 369, 0.086],
  ['gonzalo-mendez-i', 'Gonzalo Méndez I', 325, -1672, 317, -1699, 0.054],
  ['torres-loefling', 'Residencias Loefling Plaza', 1475, 430, 1585, 420, 0.216, 'residential'],
]
for (const [id, name, x, z, tx, tz, pitch, kind] of [
  ...campusViews.map((row) => (row.length === 7 ? [...row, 'school'] : row)),
  ['loma-linda', 'Torre Loma Linda', -4959, 2219, -4996, 2233, 0.184, 'building'],
  ['rio-plaza', 'C.C. Río Plaza', -2263, 2272, -2249, 2275, 0.15, 'market'],
  ['suprema', 'Panadería Suprema', -2281, 1844, -2301.8, 1819.8, 0.081, 'shop'],
  ['tv-zamora', 'TV Zamora', -3461, 1853, -3485, 1840, 0.14, 'building'],
  ['biblos', 'Biblos Center · Avenida 02', -2958, 1980, -2954, 2010, 0.11, 'shop'],
  ['bloques-guarapiche', 'Guarapiche · Bloques 33 y 34', -2273.5, 1954, -2309, 1915, 0.201],
  ['unare-24', 'Unare · Bloque 24', -3031, 2012, -3098, 2105, 0.162],
  ['unare-19', 'Unare · Bloque 19', -3315, 2120, -3309, 2156, 0.332],
  ['banco-caroni', 'Sede del Banco Caroní', 1624.63, -1645.21, 1603.85, -1626.45, 0.315, 'building'],
  ['kings', "Residencias King's", 1990.1, -1424.6, 1954.1, -1421.8, 0.344, 'building'],
  ['gaina', 'Edificio Gaina I', 1741.51, -2406.94, 1738.1, -2378.35, 0.142, 'building'],
  ['marfil', 'Funeraria La Esperanza', 1666.1, -2439.64, 1657.6, -2422.65, 0.059, 'shop'],
  ['riviera', 'Edificio Riviera', 1442.7, -2564.4, 1430.4, -2530.4, 0.313, 'building'],
  ['piarde', 'Edificio Piarde', 1414.79, -2193.46, 1407.1, -2222.95, 0.292, 'building'],
  ['saba', 'C.C. Saba', 1359.15, -2178.68, 1376.45, -2189.2, 0.201, 'market'],
  [
    'upata-guasipati',
    'Carrera Upata · Calle Guasipati',
    1388.05,
    -2158.05,
    1376.45,
    -2189.2,
    0.124,
    'market',
  ],
  ['anto', 'C.C. Anto', 1765.7, -2262.9, 1725.3, -2282.8, 0.06, 'building'],
  ['portugues', 'Salón del Club Portugués', 2519.2, 1343.9, 2511.6, 1365.9, 0.13, 'building'],
  ['macagua-iii', 'Macagua III', 5522.7, -834.2, 5527.1, -801, 0.08, 'building'],
  ['cnp-guayana', 'CNP Guayana', 1634, 1947.9, 1620.7, 1971.3, 0.283, 'building'],
  ['casa-bote', 'Casa Bote', 3944.5, -2703.3, 3930.8, -2737.4, 0, 'building'],
  ['guayana-mall', 'C.C. Guayana Mall', -5034, 2064, -5065, 2051, 0.08, 'market'],
  ['ceciamb', 'CECIAMB', -3255, 3162, -3258, 3179, 0.11, 'civic'],
  ['da-giovanna', 'Da Giovanna · Costa Atlántica', -2668, 3211, -2664, 3221, 0.16, 'market'],
  ['villa-latina', 'Villa Latina', 2252.5, 972.1, 2260.9, 982.5, 0.129, 'residential'],
  ['villa-mirandela', 'Villa Latina · Carrera Mirandela', 2351.3, 1116.7, 2382, 1149.2, 0.07],
  ['villa-mafra', 'Villa Latina · Calle Mafra', 2314.75, 959.6, 2324.6, 945.9, 0.061],
  ['villa-viseo', 'Villa Latina · Calle Viseo', 2398.3, 1054.1, 2405.3, 1087.8, 0.05],
  ['villa-leiria', 'Villa Latina · Carrera Leiria', 2428.7, 1203.8, 2432, 1212, 0.11],
  ['plaza-villa-latina', 'Plaza Villa Latina', 2380.3, 1030.7, 2367.2, 1031.4, 0.018, 'park'],
  ['huerto-villa-latina', 'Huerto de Villa Latina', 2351.4, 1003.3, 2343.8, 1008, 0.015, 'park'],
  ['ofrenda', 'Ofrenda a los Niños', 2354.8, 1014.3, 2346.8, 1016.8, 0.06, 'culture'],
  ['mural-leiria', 'Mural Calle Ciega', 2400.7, 1245.4, 2391.7, 1251.7, 0.015, 'culture'],
  ['gran-feria', 'Gran Feria de Villa Colombia', 1816.8, -1383.6, 1816.55, -1364.6, 0.085, 'shop'],
  ['hotel-286', 'Hotel 286', 1282.7, -377.6, 1288.6, -359.5, 0.126, 'hotel'],
  ['mara-inn', 'Mara Inn Hotel', -3237.6, 1394.2, -3227, 1423.3, 0.135, 'hotel'],
  ['doral-inn', 'Hotel Doral Inn', -3127.4, 1416.9, -3121.75, 1432.9, 0.098, 'hotel'],
  ['roraima-inn', 'Roraima Inn Express', 1715.65, -1979.15, 1730.4, -2007.55, 0.159, 'hotel'],
  ['yocoima', 'Ford - Automotríz Yocoima, C.A.', -3869.3, 1891.1, -3877.8, 1867.6, 0.068, 'shop'],
  [
    'toyo-gil',
    'Toyota - Toyo Gil Puerto Ordaz, C.A.',
    -5006.7,
    2070.7,
    -4984.25,
    2062.25,
    0.075,
    'shop',
  ],
  ['montevideo', 'Campo B · Calle Montevideo', 546, -1795, 547, -1813, 0.095],
  ['montevideo-sur', 'Campo B · Montevideo sur', 546, -1795, 542, -1776, 0.095],
  ['orinokia-oeste', 'Orinokia · Acceso oeste', -1720, 300, -1575, 345, 0.035, 'market'],
  [
    'ibero-futbol',
    'Campo de fútbol del Iberoamericano',
    -697.048,
    -301.949,
    -743.676,
    -307.508,
    0.04,
    'school',
  ],
  [
    'ibero-canchas',
    'Canchas de baloncesto del Iberoamericano',
    -710.811,
    -390.513,
    -696.798,
    -413.614,
    0.045,
    'school',
  ],
  [
    'ibero-recogida',
    'Recogida escolar del Iberoamericano',
    -690.005,
    -311.919,
    -691.123,
    -332.77,
    0.035,
    'school',
  ],
  [
    'ibero-patio',
    'Patio del Colegio Iberoamericano',
    -606.74,
    -281.27,
    -612.15,
    -296.33,
    0.045,
    'school',
  ],
  ['campo-b', 'Campo B · Carrera Colombia', 940.2, -1599.2, 951.8, -1604.1, 0.081],
  ['chilemex', 'Chilemex · Avenida Estados Unidos', 716.7, -1143.5, 726, -1153.5, 0.056],
  ['villa-alianza', 'Villa Alianza · Calle Filadelfia', 1218, -783.7, 1206.9, -771.9, 0.05],
  ['los-olivos', 'Los Olivos · Carrera España', 1780, 1379.2, 1766.3, 1387, 0.056],
  ['suata', 'C.C. Suata', -4162, 1625, -4190, 1660, 0.087, 'market'],
  ['samanes-plaza', 'Residencias Los Samanes Plaza', -1332, 877, -1357, 843, 0.346, 'building'],
  ['residencias-303', 'Residencias 303', 438.3, 57.1, 486, 40, 0.328, 'building'],
  ['curagua', 'Curagua · Avenida Principal', -5429.6, 2941, -5425.5, 2946, 0.083],
  ['calle-unare', 'Unare · Avenida 04', -3948, 2680, -3972, 2666, 0.049],
  ['churuata', 'La Churuata · Carrera Roma', 445, 1164, 458, 1114, 0.29],
  ['villa-asia', 'Villa Asia · Carrera Pekín', 548, 1392, 511, 1364, 0.056],
  ['kamarata', 'Kamarata · Carrera Formosa', 622, 1239.9, 648, 1200, 0.29],
  ['atlantico', 'Residencias Atlántico · Calle Mediterráneo', 727, 1774, 698, 1721, 0.25],
  ['karuay', 'Residencias Karuay · Fachada sur', 882, 1160, 904, 1094, 0.245],
  ['villa-granada', 'Villa Granada · Calle Bonaire', -242, -1973, -252, -1978, 0.065],
  ['villa-africana', 'Villa Africana · Calle Nigeria', 958.4, 1877, 950.9, 1870.2, 0.06],
  ['ventuari', 'Ventuari · Bloques', -3897, 3108, -3891, 3088, 0.185],
  ['gran-sabana', 'Gran Sabana · Residencias', -6134, 2814, -6144, 2834, 0.115],
  ['guarapiche', 'Bloques de la avenida Guarapiche', -2180.1, 2527.3, -2188.3, 2533.8, 0.115],
  ['campo-a', 'Campo A · Carrera Escuque', 550, -2610, 560, -2600, 0.066],
  [
    'centro-puerto-ordaz',
    'Centro de Puerto Ordaz · Carrera Upata',
    1447.6,
    -2136.8,
    1442.1,
    -2125.4,
    0.117,
    'market',
  ],
  ['el-trebol', 'Centro · Calle Guasipati', 1339, -2049.6, 1329.9, -2053.8, 0.12, 'market'],
  [
    'zabaleta',
    'Avenida Monseñor Zabaleta · Comercios',
    1836.5,
    -1948,
    1840.3,
    -1956.2,
    0.114,
    'market',
  ],
  ['castillito', 'Castillito · Avenida Principal', 2634.6, -1968.4, 2638.4, -1977.8, 0.058, 'shop'],
  ['negro-felipe', 'Castillito · Negro Felipe', 2173.8, -2193.3, 2177.3, -2200.6, 0.115, 'market'],
]) {
  // Use the same map pin as search, even where the camera aims past
  // the entrance towards the upper storeys or a campus courtyard.
  const entry = kind === 'building' && [...districtModels].find(([, model]) => model.name === name)
  const point = entry
    ? districtPoint(...entry)
    : (sites.find((p) => p[0] === name) ??
      highlights.find((p) => p[0] === name) ??
      landmarks.find((p) => p[0] === name) ?? [name, tx, tz, kind ?? 'residential'])
  secondaryViews.set('#' + id, point)
  approaches[name] = [x, z, tx, tz]
  landmarkPitch.set(name, pitch)
}
// The long-form names also appear as original OSM school points.
for (const [name, short] of [
  ['U.E. Colegio Los Próceres', 'Colegio Los Próceres'],
  ['U.E. Colegio Combinado Gonzalo Méndez I', 'Gonzalo Méndez I'],
  ['U.E. Instituto Combinado Gonzalo Méndez II', 'Gonzalo Méndez II'],
]) {
  approaches[name] = approaches[short]
  landmarkPitch.set(name, landmarkPitch.get(short))
}
const facadeSites = new Map()
for (const [key, index, x, z, tx, tz, pitch] of streetViews) {
  const block = city.blocks[index]
  // Stop 0 frames the falls. Index 0 in the guide is the separate park entrance.
  const point =
    extraDestinations.get(key) ??
    (key < 100 ? highlights[key === 0 ? 1 : key] : districtPoint(block, districtModels.get(block)))
  landmarkLinks.set('#pzo-' + key, point)
  landmarkPitch.set(point[0], pitch)
  if (frontageSpace.has(key)) walkingLead.set(point[0], frontageSpace.get(key))
  approaches[point[0]] = [x, z, tx, tz]
  if (index) facadeSites.set(block, key)
}
approaches['Aeropuerto PZO'] = approaches['Aeropuerto Internacional Manuel Carlos Piar']
approaches['Terminal de pasajeros'] = approaches['Terminal de Pasajeros de Puerto Ordaz']
// Exceptions where the area centroid or the district tour misses the entrance.
// Center x/z, short-axis extent in metres, azimuth, and camera inclination.
const landmarkFraming = new Map([
  ['Villa Latina', [2376, 1090, 375, -0.49, 43]],
  ['Plaza Villa Latina', [2350, 1023, 97, 2.56, 47]],
  ['Mural Calle Ciega', [2396, 1251, 53, 1.84, 39]],
  ['Puente Caroní', [4247, -2949, 326, -1.08, 61]],
  ['Club Náutico Caroní', [3897, -2607, 265, -1.91, 58]],

  ['Plaza de la Navidad', [498, -392, 285, 0.08, 44]],
  ['Salto La Llovizna', [5646, -1544, 178, 1.966, 54]],
  ['Parque Cachamay', [3627, -1429, 160, -1.96, 51]],
  ['Plaza Monumental CVG', [-844, 345, 148, 0.345, 36]],
  ['Plaza del Hierro', [-50, 54, 142, -2.69, 45]],
  ['Aeropuerto PZO', [-3259, 1058, 192, 0.446, 52]],
  ['C.C. Costa América', [799, -963, 141, 0.072, 53]],
  ['CTE Cachamay', [3714, -1843, 296, -1.05, 56]],
  ['UCAB Guayana', [2031, -90, 348, -2.45, 48]],
  ['Módulos de la UCAB', [2065, -61, 175, -2.56, 51]],
  ['Anfiteatro de la UCAB', [1981, -49, 104, 0.45, 46]],
  ['Entrada de la UCAB Guayana', [1830, -72, 122, -1.22, 49]],
  ['Pádel UCAB', [2140, -262, 99, 0.44, 48]],
  ['Residencias Loefling Plaza', [1582, 422, 183, -1.26, 52]],
  ['Colegio Los Próceres', [1257, 1121, 185, -0.52, 51]],
  ['Colegio Iberoamericano', [-609, -283, 160, 0.42, 49]],
  ['Gonzalo Méndez II', [718, 391, 166, -2.79, 54]],
  ['Centro Ítalo Venezolano', [2248, 1639, 350, 0.2, 49]],
  ['Terminal de pasajeros', [-1878, 864, 163, -0.39, 54]],
])

landmarkFraming.set(
  'Aeropuerto Internacional Manuel Carlos Piar',
  landmarkFraming.get('Aeropuerto PZO')
)
landmarkFraming.set(
  'Terminal de Pasajeros de Puerto Ordaz',
  landmarkFraming.get('Terminal de pasajeros')
)
approaches["Lagar's Restobar"] = approaches['C.C. Costa América']

;
// Street profile heights are estimates from storey counts in the review photos.
// District buildings use their individual mapped volumes instead.
const siteHeights = {
  4: 10,
  15: 8.1,
  42: 9.7,
  43: 9.2,
  47: 8.7,
  49: 18,
  54: 9,
  63: 15.8,
  76: 9,
  77: 34,
  78: 31,
  89: 9.75,
  90: 5.6,
  93: 18,
  95: 24,
  51: 14.4,
  71: 9,
  86: 41,
  94: 6.8,
  96: 39,
  114: 37,
  140: 19,
  142: 8.9,
  143: 13.5,
  144: 19.8,
  145: 11,
  146: 18.8,
  147: 29,
  149: 20,
  151: 15.5,
  153: 19.5,
  156: 22,
  159: 25.6,
}
const shopArcades = new Set([38, 39, 41, 43, 44, 45, 46, 47, 49, 54, 100, 101, 105, 108])

// Work in metres along one existing footprint edge. Glazing, brick and louvres
// use the same UV convention and shader as the rest of the district. Recesses
// and overhangs go in the tile's existing buffer, with no per-window objects.
const residentialGlazing = new Set([
  79, 85, 86, 88, 101, 107, 108, 109, 110, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131,
  132, 133, 134, 135, 136, 143, 144, 146, 147, 151, 153, 156,
])
function drawElevation(id, mesh, at, width, base, top, levels, street, nextWidth) {
  const h = top - base
  const chalk = 0xe4dfd4,
    shadow = 0x24303a,
    pewter = 0x889096,
    concrete = 0xb4a99b,
    steel = 0x666a6e
  const apartment = street && residentialGlazing.has(id)
  const panel = (l, r, b, t, c, f = 0, material = 0, n = 1, m = 1) => {
    if (r <= l || b >= t) return
    const q = [at(l, b, f), at(r, b, f), at(r, t, f), at(l, t, f)]
    if (apartment && b >= 3.5 && (material === 3 || material === 8)) {
      // Integer offsets preserve the pane pitch and vary the room across
      // floors even when individual window rows are emitted separately.
      const row = Math.floor(b / 3) % 4
      const col = (Math.round(l + width * 2) + row * 3 + id) % 8
      uvQuad(mesh, ...q, c, -2816.01 - col, row + 0.002, -Math.min(n, 246) + 0.02, m - 0.004)
    } else if (!material) mesh.quad(...q, c)
    else uvQuad(mesh, ...q, c, -256 * material - 0.01, 0.002, -Math.min(n, 254) + 0.02, m - 0.004)
  }
  const field = (color, material = 0, count = Math.round(width / 3.4), rows = levels) =>
    panel(
      0,
      width,
      base,
      top,
      color,
      0,
      street && material === 0 && h > 5 ? 12 : material,
      Math.max(count, 1),
      Math.max(rows, 1)
    )
  const ribbon = (b, t, color, depth = 0.08, mat = 0, n = 1, m = 1) =>
    panel(0, width, Math.max(b, base), Math.min(t, top), color, depth, mat, n, m)
  const shelf = (y, thickness, depth, color) => {
    if (y < base || y + thickness > top + 0.01) return
    ribbon(y, y + thickness, color, depth)
    if (!street) return
    for (const k of [y, y + thickness])
      mesh.quad(at(0, k), at(width, k), at(width, k, depth), at(0, k, depth), k === y ? steel : chalk)
  }
  const pier = (x, w, b, t, c, depth = 0.18) => {
    const l = Math.max(x - w / 2, 0),
      r = Math.min(x + w / 2, width)
    if (l >= r || b >= t) return
    panel(l, r, b, t, c, depth)
    if (street && depth > 0.15)
      for (const u of [l, r]) mesh.quad(at(u, b), at(u, b, depth), at(u, t, depth), at(u, t), c)
  }
  const ribs = (pitch, w, c, d = 0.25, offset = 0) => {
    if (width < w) return
    const n = Math.max(1, Math.round(width / pitch))
    for (let j = 0; j <= n; j++) pier(((j + offset) * width) / n, w, base, top, c, d)
  }
  const glass = (color, n = levels) => field(color, 3, Math.round(width / 1.64), n)
  const bands = (color, windows, stories, ratio = 0.47, lip = 0.36) => {
    field(color)
    for (let i = 0; i < stories; i++) {
      const step = h / stories,
        y = base + i * step
      ribbon(y + 0.17 * step, y + (0.17 + ratio) * step, windows, 0.068, 3, Math.ceil(width / 1.56))
      shelf(y + 0.09 * step, 0.08 * step, lip, color)
    }
  }
  const edges = (w, c, d) => {
    pier(0, 2 * w, base, top, c, d)
    pier(width, 2 * w, base, top, c, d)
  }
  const middle = (w, c, d) => pier(width / 2, w, base, top, c, d)
  const cap = (c, depth = 0.32) => shelf(top - 0.33, 0.33, depth, c)
  const midrise = (c, g, p, count) => {
    bands(c, g, count, 0.53)
    ribs(p, 0.34, c)
    cap(chalk)
  }
  if (skylineTowers.has(id)) {
    drawTower(id, {
      mesh,
      at,
      width,
      base,
      top,
      levels,
      street,
      nextWidth,
      panel,
      field,
      ribbon,
      shelf,
      pier,
      cap,
    })
    return
  }
  if (width < 1.25 || h < 0.9) {
    field(id === 38 || id === 39 ? 0xa3634c : concrete)
    return
  }
  if (easternProfiles.has(id)) {
    drawProfile(id, {
      mesh,
      at,
      width,
      base,
      top,
      street,
      panel,
      field,
      ribbon,
      shelf,
      pier,
      ribs,
      bands,
      glass,
      edges,
      middle,
      cap,
    })
    return
  }
  switch (id) {
    case 38: {
      // Facing brick, long open parking decks, inset stair cores.
      if (base >= 13) {
        field(0xd9d5cf, 4)
        break
      }
      field(0xba765e, 13, Math.ceil(width / 3))
      const count = Math.max(1, Math.round(h / 4.5))
      for (let i = 0; i < count; i++) {
        const step = h / count,
          y = base + i * step
        ribbon(y + step * 0.34, y + step * 0.9, 0x232026, 0.086)
        if (street) {
          ribbon(y + step * 0.34, y + step * 0.39, steel, 0.22)
          for (let v = 0; v < 3; v++)
            ribbon(y + step * 0.41 + v * 0.15, y + step * 0.41 + v * 0.15 + 0.043, 0x594f4d, 0.23)
        }
        shelf(y + 0.09, 0.16, 0.33, 0xbc8066)
      }
      ribs(6, 0.45, 0xb77860, 0.4)
      cap(concrete)
      break
    }
    case 39: {
      // The arcade is built into the long, white middle storey.
      if (base >= 15) {
        field(0xdedcd7, 4)
        break
      }
      field(0xae6045)
      if (base > 1) {
        const mid = base + 0.46 * h
        ribbon(base, mid, chalk)
        const count = Math.ceil(width / 3.32)
        for (let i = 0; i < count; i++) {
          const u = ((i + 0.5) * width) / count,
            r = (width / count) * 0.418,
            y = mid - h * 0.16
          panel(u - r, u + r, base + 0.65, y, shadow, 0.13)
          for (let j = 0; j < 6; j++) {
            const p = (k) =>
              at(u + r * cos((k * Math.PI) / 6), y + 0.57 * sin((k * Math.PI) / 6), 0.13)
            mesh.tri(at(u, y, 0.13), p(j), p(j + 1), shadow)
          }
        }
        shelf(mid, 0.18, 0.55, concrete)
        shelf(base + 0.38, 0.24, 0.6, 0x928575)
        if (street) {
          ribbon(mid + 0.98, top - 0.41, 0x201f24, 0.19)
          for (let u = 2; u < width; u += 8) pier(u, 0.27, mid + 0.89, top, 0xcac4b9, 0.38)
        }
        ribbon(mid + 0.9, top - 0.24, 0x2a2324)
        ribs(12, 0.3, chalk, 0.26)
      }
      cap(chalk)
      break
    }
    case 41: // Traki's tall ivory portals surrounding dark recessed walls.
      field(0xe8e4d8, 4, Math.ceil(width / 12))
      if (h > 14) {
        const n = Math.ceil(width / 36)
        for (let k = 0; k < n; k++) {
          const x = ((k + 0.5) * width) / n,
            w = (width / n) * 0.21
          panel(x - w, x + w, base, top - 0.4, 0x37576a, 0.1, 3, Math.ceil(w), Math.ceil(h / 2.3))
          for (const s of [-1, 1]) pier(x + s * w, 1.65, base, top, 0xfff9ef, 1.35)
          panel(x - w, x + w, top - 2.3, top, chalk, 1.35)
        }
      }
      break
    case 44: // Mamy's exposed gallery with yellow uprights and stacked railings.
      glass(0x384451, 3)
      for (let i = 0; i < 3; i++) {
        const y = base + (i * h) / 3
        shelf(y + 0.12, 0.3, 1.48, 0xfff2dc)
        if (street)
          for (let j = 0; j < 4; j++) ribbon(y + 0.59 + j * 0.21, y + 0.66 + j * 0.21, 0xada69d, 1.46)
      }
      ribs(7, 0.31, 0xe1b53f, 1.32)
      cap(0x215179, 1.45)
      break
    case 45:
      bands(0xaaa99f, 0x232228, Math.max(1, Math.round(h / 4)), 0.4)
      if (street) {
        const floors = Math.max(1, Math.round(h / 4))
        for (let i = 0; i < floors; i++) {
          const y = base + (i * h) / floors
          shelf(y + 0.19, 0.16, 0.6, 0x767674)
          ribbon(y + 0.46, y + 0.54, 0x656565, 0.44)
          for (let x = 1.54; x < width; x += 3.3)
            pier(x, 0.08, y, y + (h / floors) * 0.39, 0x838078, 0.36)
        }
      }
      ribs(8, 0.28, 0xd3cdbf, 0.45)
      edges(0.51, chalk, 0.49)
      break
    case 46:
      if (base >= 10) {
        bands(0x9d958a, 0x343738, 3, 0.61)
        for (let j = 0; j < 3; j++) {
          const y = base + (j * h) / 3
          shelf(y + 0.11, 0.41, 1.57, 0xa49a8b)
          if (street)
            for (let n = 0; n < 3; n++) ribbon(y + 0.62 + n * 0.19, y + 0.69 + n * 0.19, steel, 1.62)
        }
        ribs(5, 0.62, concrete, 1.25)
        break
      }
      glass(0x487a90, 5)
      shelf(base + 3.24, 0.62, 1.35, concrete)
      edges(0.53, concrete, 0.62)
      cap(chalk)
      break
    case 70: // Incomplete cathedral shell, exposed concrete and vertical rods.
      field(0x58483f)
      ribbon(base, base + 2.8, 0x221d1e)
      ribbon(base + 3, top, 0x958679, 0.055, 4, Math.ceil(width / 5))
      ribs(4, 0.47, concrete, 0.43)
      shelf(base + 2.9, 0.36, 0.61, concrete)
      break
    case 4:
      field(0x9c4239, 4, Math.ceil(width / 12))
      cap(concrete)
      break
    case 15:
      midrise(0xd2b88d, 0x484444, 6.2, 2)
      break
    case 42: {
      field(0xe5be78)
      const n = Math.ceil(width / 9),
        w = width / n
      for (let i = 0; i < n; i++) {
        const x = w * (i + 0.5),
          r = w * 0.39
        panel(x - r, x + r, base, top - 3.9, 0xeee2d5, 0.11)
        for (let j = 0; j < 12; j++) {
          const arch = (k) =>
            at(x + r * cos((k * Math.PI) / 12), top - 3.91 + 2.87 * sin((k * Math.PI) / 12), 0.11)
          mesh.tri(at(x, top - 3.91, 0.11), arch(j), arch(j + 1), 0xeee2d5)
        }
        for (const y of [top - 6.4, top - 3.82]) {
          const n = y === top - 6.4 ? 2 : 1,
            p = r / (1 + n * 0.43)
          for (let k = 0; k < n; k++) {
            const u = x + (k - (n - 1) / 2) * 2 * p
            pier(u, 2 * p, y - 0.76, y + 0.08, 0x298871, 0.75)
            pier(u, p * 1.44, y, y + 0.21, 0x33806d, 0.75)
            mesh.tri(
              at(u - 0.64 * p, y + 0.2, 0.75),
              at(u + 0.64 * p, y + 0.2, 0.75),
              at(u, y + 1.04, 0.75),
              0x339575
            )
            mesh.quad(
              at(u - p, y - 0.76, 0.11),
              at(u - p, y - 0.76, 0.75),
              at(u + p, y - 0.76, 0.75),
              at(u + p, y - 0.76, 0.11),
              0x215544
            )
          }
        }
        pier(i * w, 0.13, base, top, 0xa19482, 0.29)
        if (street) {
          for (let a = 0; a < 9; a++) {
            const u = i * w + 0.14 + a * 0.033
            panel(u, u + 0.031, top - 0.68 - 0.46 * cos(a * 9), top, 0xb39766, 0.03)
          }
          for (const y of [top - 4.34, top - 0.27])
            panel(i * w, i * w + w, y, y + 0.037, 0x65533c, 0.38)
          for (const y of [1.41, 4.81, 7.97]) pier(i * w, 0.24, y, y + 0.08, 0x6c665b, 0.35)
        }
        pier(x, 0.19, top - 1.38, top - 1.22, shadow, 0.42)
      }
      cap(steel)
      break
    }
    case 43: // Corrugated grilles over the open shop gallery.
      field(0xbcb0a2, 4, Math.ceil(width / 3.4))
      ribbon(base, base + 3.2, shadow)
      ribbon(top - 4.5, top - 2.4, 0x394153, 0.12, 3, Math.ceil(width / 1.7))
      if (street)
        for (let u = 0.12; u < width; u += 0.36)
          panel(u, u + 0.026, top - 4.5, top - 2.4, chalk, 0.17)
      shelf(base + 3.2, 0.24, 2, concrete)
      break
    case 47:
      midrise(0xc3967c, 0x495961, 6, 2)
      shelf(base + 3.2, 0.56, 1.3, 0xa26045)
      break
    case 49:
      glass(0x454d52, 6)
      if (width > 11) {
        edges(width * 0.17, 0xd9c7a6, 0.47)
        middle(0.32, 0x967561, 0.35)
      } else if (width < 5) field(0xd7c5a9)
      cap(0xd9c9b3)
      break
    case 54:
      field(0xe0d9c4)
      ribbon(base, base + 3.6, 0x25343b, 0.12, 3, Math.ceil(width / 1.7))
      ribbon(base + 3.6, top - 1.7, 0x394249, 0.19, 3, Math.ceil(width / 1.4))
      shelf(top - 1.7, 1.7, 1.05, chalk)
      break
    case 63:
      glass(0x463d38, 4)
      ribs(1.12, 0.24, 0x9d4737, 0.4)
      for (let i = 1; i <= 4; i++) shelf(base + ((h - 0.36) * i) / 4, 0.34, 0.59, 0xbebcb0)
      edges(0.74, concrete, 0.66)
      break
    case 76:
      field(0xf0ece1, 1, Math.round(width / 3.2), 5)
      ribs(4, 0.35, chalk, 0.33)
      cap(chalk)
      break
    case 77:
      field(0xf2f0e7, 1, Math.ceil(width / 3.25), 9)
      ribbon(base, base + 4.8, 0x564c40, 0.16, 3, Math.ceil(width / 1.45), 2)
      shelf(base + 4.8, 0.6, 0.85, chalk)
      cap(chalk)
      break
    case 78:
      glass(0x195b77, 13)
      for (const [x, w, c] of [
        [0.16, 0.26, 0x9e3e43],
        [0.4, 0.16, 0xeab577],
        [0.72, 0.23, 0xa5444c],
        [0.92, 0.13, 0xd7a066],
      ]) {
        panel((x - w / 2) * width, (x + w / 2) * width, base + 3, top - 0.62, c, 0.22, 4, 2, 12)
      }
      cap(0x955852)
      break
    case 89:
      glass(0x272b34, 5)
      ribbon(top - 3.2, top, 0xd5a750, 0.16)
      break
    case 90:
      field(0x504c44)
      ribs(5, 0.42, concrete, 0.42)
      break
    case 93:
      bands(0xb8a078, 0x49515a, 5, 0.66, 0.24)
      ribs(1.76, 0.12, 0xe5dcc9, 0.51)
      cap(concrete)
      break
    case 95:
      bands(0xaca9a4, 0x252934, 7, 0.51, 0.35)
      cap(0xc1bcb7)
      break
    default:
      field(concrete, 1)
  }
}

// Two older commercial corridors east of Alta Vista. Work in the outward
// edge frame of the mapped shell. Preserve the existing tenant assignment
// and keep all the geometry in the tile's shared batches.
function cascoShops(x, z, surfaces, at, panel, side, len, h, base, tenants, seed) {
  if (x < 1090 || x > 3010 || z < -2510 || z > -1770 || h > 15.5) return false
  const taller = x >= 2050
  if (taller && z < -2320) return false
  const { solid, signs, shops } = surfaces
  const count = tenants?.length ?? Math.min(12, Math.max(1, Math.round(len / (taller ? 8 : 10))))
  const width = len / count
  const soffit = base * 0.72
  const stucco = [0xf4e9ce, 0xe4e0ca, 0xe5dbcb, 0xffefc7][seed % 4]
  const rail = taller ? 0x374643 : 0x7a5040
  const depth = taller ? 0.63 : 1.08
  const ledge = (y, d, col) => solid.quad(at(0, y), at(len, y), at(len, y, d), at(0, y, d), col)
  panel(0, len, 0, base, 0, stucco)
  panel(0, len, 0, 0.76, 0.035, taller ? 0x389592 : 0xa57e66)
  ledge(soffit, depth, 0x776e64)
  ledge(base, depth, stucco)
  panel(0, len, soffit, base, depth, stucco)
  for (let j = 0; j < count; j++) {
    const id = tenants?.[j]
    const a = j * width,
      b = a + width
    const [u, v] = side > 0 ? [a, b] : [b, a]
    const face = (y, top, d, pad) => [
      at(u + side * pad, y, d),
      at(v - side * pad, y, d),
      at(v - side * pad, top, d),
      at(u + side * pad, top, d),
    ]
    // Paired roller doors on workshops. Occupied storefronts retain their
    // glass and signs. Unassigned bays never get an invented business.
    const closed = id == null && (taller || (j + seed) % 3 !== 0)
    if (closed) {
      const shutter = taller ? 0x34383c : [0x596467, 0x8e9187, 0x6e6963][(seed + j) % 3]
      panel(a + 0.24, b - 0.24, 0.12, soffit - 0.07, 0.05, shutter)
      for (let k = 1; k < 8; k++)
        panel(
          a + 0.24,
          b - 0.24,
          (k * soffit) / 8,
          (k * soffit) / 8 + 0.042,
          0.083,
          shadedRoof(shutter)
        )
      if (width > 6) panel(a + width / 2 - 0.12, a + width / 2 + 0.12, 0, soffit, 0.12, stucco)
    } else {
      uvQuad(
        shops,
        ...face(0.16, soffit, 0.07, 0.23),
        0xe8e6df,
        0.503,
        0.754 - ((seed + j) % 4) * 0.25,
        0.494,
        0.241
      )
      for (let k = 1; k < 4; k++)
        panel(a + (k * width) / 4, a + (k * width) / 4 + 0.075, 0.12, soffit, 0.12, 0x313b42)
    }
    if (id != null)
      signFace(
        signs,
        id,
        ...face(soffit + 0.03, base - 0.04, depth + 0.025, Math.max(0.08, (width - 6.8) / 2))
      )
    panel(a, a + 0.21, 0, soffit, 0.16, stucco)
  }
  panel(0, len, soffit - 0.12, soffit, depth, taller ? 0x278b88 : rail)
  if (!taller && h - base > 2.25) {
    // Continuous walkway, handrail and thin steel uprights above shops.
    panel(0, len, base, base + 0.18, depth, 0xb79d80)
    for (const y of [0.43, 0.94]) panel(0, len, base + y, base + y + 0.067, depth, rail)
    const uprights = Math.min(38, Math.ceil(len / 1.3))
    for (let i = 0; i <= uprights; i++) {
      const a = ((len - 0.075) * i) / uprights
      panel(a, a + 0.075, base + 0.18, base + 0.96, depth, rail)
    }
  }
  return true
}

;
// Reference photos are catalogued by building in docs/streets.csv and docs/references.csv.
// The district extract already separates podiums, wings and rooftop volumes.
// Draw each face in its own metre frame. Storeys come from the source part,
// so a camera switch changes the height exaggeration but never the row count.
const skylineTowers = new Set([
  79, 80, 82, 85, 87, 100, 101, 102, 104, 105, 106, 107, 108, 109, 110, 120, 121, 122, 123, 124, 125,
  126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136,
])
function drawTower(
  id,
  {
    mesh,
    at,
    width: w,
    base: b,
    top: t,
    levels: n,
    street,
    nextWidth,
    panel,
    field,
    ribbon,
    shelf,
    pier,
    cap,
  }
) {
  const ivory = 0xeae4d6,
    glass = 0x425667,
    shade = 0x242329
  const h = t - b,
    step = h / n
  const start = at(0, b),
    end = at(w, b)
  const axial = Math.abs(end[0] - start[0]) > Math.abs(end[2] - start[2])
  // Recessed windows and lintels use the district shader's tiled glass.
  function lights(l, r, y0, y1, cols, depth = 0.048, color = glass) {
    panel(l * w, r * w, y0, y1, color, depth, 3, cols)
  }
  function tiers(l = 0, r = 1, cols = 3, ratio = 0.5, depth = 0.048, color = glass) {
    if (!street && n > 4) {
      panel(l * w, r * w, b, t, color, depth, 3, cols, n)
      return
    }
    for (let i = 0; i < n; i++) {
      const y = b + (i + 0.24) * step
      lights(l, r, y, y + ratio * step, cols, depth, color)
    }
  }
  function core(x, width, color, d = 0.29) {
    pier(x * w, width * w, b, t, color, d)
  }
  function balcony(c, depth = 0.46) {
    if (!street) return
    for (let i = 0; i < n; i++) {
      const y = b + step * i
      ribbon(y, y + step * 0.23, c, depth)
      shelf(y, 0.14, depth + 0.035, c)
    }
  }
  function crown(c) {
    field(c)
    cap(ivory, 0.48)
  }
  // The highest utility room carries a flat truss inside this same mesh.
  function mast(height, dishes = 0, spread = 0.56) {
    const x = w / 2
    const edge = (y, sign = 1) => at(x + sign * spread * (1 - y / height), t + y)
    for (const sign of [-1, 1]) {
      const p = edge(0, sign)
      mesh.quad(p, [p[0] + 0.07, p[1], p[2] - 0.09], at(x + 0.05, t + height), edge(height), 0x69605d)
    }
    for (let j = 0; j < 8; j++) {
      const y = (height * j) / 8
      mesh.quad(edge(y), edge(y, -1), edge(y + 0.103, -1), edge(y + 0.103), 0xab694e)
      if (street) {
        const side = j % 2 ? 1 : -1
        mesh.quad(
          edge(y, side),
          edge(y + 0.11, side),
          edge(y + height / 8, -side),
          edge(y + height / 8 - 0.12, -side),
          0x665d58
        )
      }
    }
    for (let i = 0; street && i < dishes; i++) {
      const u = x + (i % 2 ? 1 : -1) * 0.73,
        y = t + height * (0.24 + (0.63 * i) / dishes)
      const rim = (k) => at(u + 0.54 * cos((k * TAU) / 7), y + 0.54 * sin((k * TAU) / 7), 0.21)
      for (let k = 0; k < 7; k++)
        mesh.tri(at(u, y, -0.13), rim(k), rim(k + 1), i % 3 ? 0xc5c0b4 : 0x7e7770)
    }
  }
  // Light bars are flat at street scale. Their caps and jambs stand
  // proud of the surface, retaining depth from oblique approaches.
  function grille(x0, x1, y0, y1, depth, c = ivory, spacing = 0.24) {
    if (!street) return
    for (const y of [y0, y1 - 0.069]) panel(x0, x1, y, y + 0.069, c, depth)
    for (let x = x0 + 0.04; x < x1 - 0.03; x += spacing) panel(x, x + 0.043, y0, y1, c, depth + 0.03)
  }
  function service(x, width = 0.8) {
    panel(x - width / 2, x + width / 2, b, t, 0x403b37, 0.081)
    for (const side of [-1, 1]) {
      const u = x + (side * width) / 2
      panel(u - 0.052, u + 0.052, b, t, 0xc2b9aa, 0.122)
    }
    if (!street) return
    for (let i = 0; i < n; i++) {
      const y = b + i * step
      panel(x - width / 2, x + width / 2, y, y + 0.34, 0xaba28e, 0.16)
      if (i % 3 === 1) condenser(x, y + 0.63)
    }
  }
  if (w < 1.2 || h < 1.1) {
    field(id === 134 ? 0x716865 : ivory)
    return
  }
  function condenser(x, y) {
    panel(x - 0.33, x + 0.47, y - 0.32, y + 0.095, 0x5b5047, 0.202)
    panel(x - 0.38, x + 0.38, y - 0.215, y + 0.19, 0xd9d1c6, 0.26)
    panel(x - 0.27, x + 0.036, y - 0.15, y + 0.15, 0x60625f, 0.285)
  }
  switch (id) {
    case 79: {
      // Caura
      if (!b || b < 8) {
        field(0xebe7df)
        if (w >= 4)
          lights(0.06, 0.94, b + 0.28 * h, b + 0.69 * h, Math.ceil(w / 1.34), 0.08, 0x3f4b4d)
        if (b > 0) shelf(b, 0.23, 0.64, 0xe7e3dc)
        else if (street && w > 9) {
          for (let x = 0.3; x < w; x += 4.8) pier(x, 0.47, 0, 3.36, 0xc9c5bb, 0.77)
          ribbon(3.12, 3.5, 0x77746e, 0.68)
          grille(0.53, Math.min(w - 0.42, 6.15), 0.02, 2.75, 0.27, 0x676d70, 0.18)
        }
        break
      }
      const umber = 0x685d58
      field(umber, 13, Math.max(1, Math.ceil(w / 3.4)), n)
      if (n === 1) {
        if (w > 5) lights(0.08, 0.92, b + h * 0.2, b + h * 0.65, Math.ceil(w / 1.08), 0.043, 0x504540)
        cap(0x6f5849)
        if (t > 48 && w > 11 && !axial) mast(10.7, 4)
      } else if (w < 6 || n > 11) {
        tiers(0.28, 0.47, 1, 0.28, 0.08, 0x383437)
        if (street && w > 3) for (let j = 1; j < n; j += 3) condenser(w * 0.55, b + (j + 0.25) * step)
      } else {
        const bays = w >= 10 ? 2 : 1
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) / bays
          tiers(x - 0.281 / bays, x + 0.281 / bays, 3, 0.43, 0.074, 0x414347)
          if (street)
            for (let k = 0; k < n; k++) {
              const y = b + (k + 0.19) * step
              panel(w * (x - 0.295 / bays), w * (x + 0.295 / bays), y, y + 0.1, 0xaca092, 0.19)
            }
          if (street) for (let j = i; j < n; j += 2) condenser(w * x + 0.86, b + (j + 0.15) * step)
        }
        core(0.076, 0.147, 0x8e7560, 0.43)
        cap(0x6d5c4f)
      }
      break
    }
    case 80: {
      // Edelca. Dark office ribbons and densely fluted concrete ends.
      const wall = 0x686461
      if (n === 1 && b > 12) {
        field(0x988f81)
        if (w > 12 && axial && end[0] > start[0]) {
          mast(11.4, 2, 0.99)
          for (const x of [1.25, w - 1.5]) panel(x, x + 0.135, t, t + 8.96, 0x5c5a5b)
          grille(0, w, t, t + 0.91, 0.16, 0x555451, 0.7)
        }
        if (w > 20)
          lights(0.08, 0.92, b + h * 0.18, b + h * 0.54, Math.round(w / 1.58), 0.053, 0x43484b)
      } else if (n > 3 && w >= 28) {
        field(0x404441)
        tiers(0, 1, Math.round(w / 1.22), 0.54, 0.052, 0x232e3c)
        if (street)
          for (let i = 0; i < n; i++) ribbon(b + i * step, b + i * step + 0.125, 0x787c7e, 0.15)
        const bays = Math.round(w / 7.26)
        for (let j = 0; j <= bays; j++) {
          core(j / bays, 0.47 / w, 0xaaa79a, 0.72)
          if (street && j > 0 && j < bays) {
            const u = (j * w) / bays
            panel(u - 0.21, u + 0.21, b + 0.06, t - 0.06, 0x989488, 0.737, 9, 1)
            panel(u + 0.17, u + 0.21, b + 0.06, t - 0.06, 0x5a5550, 0.75)
          }
        }
      } else if (n > 3) {
        field(0x524d49, 4, Math.ceil(w / 4.5))
        if (street) {
          for (let j = 0.21; j < w; j += 0.54) pier(j, 0.125, b, t, wall, 0.13)
          if (w > 8) {
            panel(0.15, w * 0.42, t - 3.39, t - 1.16, 0x686d66, 0.19, 8, Math.round(w * 0.54))
            panel(0.12, w * 0.42, t - 1.16, t - 0.84, 0x878478, 0.23)
          }
        }
        for (const x of [0, 1]) core(x, 0.42 / w, 0xa59c8b)
      } else {
        field(0x978677, 4, Math.ceil(w / 8))
        if (w > 8) lights(0.07, 0.93, b + 0.16 * h, b + 0.72 * h, Math.ceil(w / 1.4), 0.06, 0x253238)
        cap(0xa69587)
      }
      break
    }
    case 82: {
      // Bell. The faceted nose of the curtain wall faces north.
      const white = 0xf7f7f4,
        cobalt = 0x1a2843
      if (!b) {
        field(white)
        lights(0, 1, b + 0.14 * h, t - 0.16 * h, Math.ceil(w / 1.54), 0.07, cobalt)
        if (w > 23 && w < 25) {
          panel(0, w * 0.72, b, t, 0xdedfd8, 0.18)
          for (let x = 0.24; x < w * 0.72; x += 1.37) panel(x, x + 0.043, b, t, 0xb4b6b2, 0.22)
        }
        cap(white)
      } else if (w < 5 || (w > 15 && w < 16.2)) {
        // Keep the curved glazing continuous. Random office panes made
        // this narrow cylinder look checkered when viewed across the avenue.
        field(cobalt)
        if (street) for (let x = 0.08; x < w; x += 1.32) panel(x, x + 0.037, b, t, 0x324260, 0.025)
        if (w < 4.78 && n === 14) {
          ribbon(t - 2.12, t, white, 0.09)
          ribbon(t - 2.25, t - 2.11, 0x647486, 0.1)
        } else if (w > 15.8) {
          core(0.19, 0.38, white, 0.29)
          core(0.914, 0.17, white, 0.29)
        }
      } else if (w > 20 && w < 23) {
        field(white)
        lights(0.14, 0.86, b, t - 0.25, 11, 0.09, cobalt)
        if (street && n === 15)
          for (const x of [w * 0.2, w * 0.76]) panel(x, x + 0.072, t, t + 4.48, 0x686769)
        if (n === 14) for (const x of [0.296, 0.704]) core(x, 0.06, white, 0.22)
      } else if (w > 25) {
        field(white)
        for (const x of [0.065, 0.338, 0.592, 0.84]) lights(x, x + 0.11, b, t, 3, 0.06, cobalt)
        for (let j = 1; j < 3; j++) shelf(b + (j * h) / 3, 0.45, 0.3, white)
        for (const x of [0.22, 0.51, 0.78]) core(x, 0.027, 0xd8dce2, 0.4)
      } else field(white)
      break
    }
    case 85: {
      // El Alférez. Slim paired slots on the short face, balconies on the long face.
      const terracotta = 0x976e61,
        cream = 0xe0c8a5
      if (b < 8 || n === 1) {
        field(0xe8e0d5)
        if (w > 6) {
          tiers(0.045, 0.955, Math.round(w / 1.54), 0.54, 0.064, 0x414449)
          const bays = Math.ceil(w / 6.35)
          for (let j = 0; j <= bays; j++) core(j / bays, 0.37 / w, ivory, 0.36)
        }
      } else if (w > 15 && w < 18) {
        field(0x805447)
        ribbon(t - 4.18, t, 0x835747, 0.045)
        tiers(0.37, 0.63, 2, 0.38, 0.084, 0x3d3032)
        if (street) {
          for (const x of [0.21, 0.78]) {
            panel(w * x, w * x + 0.17, t, t + 8, 0x766962)
            for (const j of [1, 2]) {
              const y = t - step * j + 0.92
              panel(w * x - 0.92, w * x + 0.92, y, y + 0.9, 0x413737, 0.12, 8, 2)
              condenser(w * x - 0.63, y - 0.32)
            }
          }
        }
      } else if (!axial && w > 5.8) {
        field(cream)
        service(0.5 * w, 1.06)
      } else if (w >= 9) {
        field(terracotta)
        tiers(0.015, 0.985, Math.ceil(w / 1.31), 0.5, 0.065, 0x403a39)
        balcony(0xb79783, 0.47)
        if (street)
          for (let i = 0; i < n; i += 2) {
            const y = b + i * step
            panel(0.04 * w, 0.33 * w, y + 0.65, y + 2.48, 0xc0b5a4, 0.27, 8, 4)
            for (const x of [0.17, 0.77]) {
              panel(w * x - 0.55, w * x + 0.64, y + 0.71, y + 1.17, 0x463934, 0.56)
              panel(w * x - 0.54, w * x + 0.54, y + 0.77, y + 1.37, 0xe2d9cb, 0.6)
              panel(w * x - 0.34, w * x + 0.08, y + 0.83, y + 1.29, 0x797470, 0.64)
            }
          }
      } else {
        field(terracotta)
        if (w > 5) tiers(0.32, 0.68, 2, 0.37)
      }
      break
    }
    case 87: {
      // Atlantis. White tiled wings and a grey, bowed central shield.
      if (n < 4) {
        field(ivory)
        if (n > 1) {
          tiers(0, 1, Math.ceil(w / 1.44), 0.58, 0.08, 0x315779)
          shelf(b + 0.18, 0.21, 0.58, 0x6f6b68)
        }
      } else if (w > 14) {
        field(0xe6e4df, 4, 1, n)
        // Chamfer the top and bottom of each spandrel and cut the
        // tile joints to its outline, leaving a continuous white reveal.
        for (const side of [-1, 1]) {
          const point = (u, y, offset = 0) => {
            const f = 0.5 + side * (0.075 + 0.247 * u)
            const lip = 1.84 - 6.9 * (0.075 ** 2 * (1 - u) + 0.322 ** 2 * u)
            return at(w * f, y, lip + offset)
          }
          const sill = (u) => 9.9 + u * 1.87
          const lintel = (u) => t + 0.44 - u * 2.56
          mesh.quad(
            point(0, sill(0)),
            point(1, sill(1)),
            point(1, lintel(1)),
            point(0, lintel(0)),
            0xb6b3b1
          )
          if (street) {
            for (let k = 1; k < 5; k++) {
              const u = k / 5
              mesh.quad(
                point(u, sill(u), 0.035),
                point(u + 0.01, sill(u), 0.035),
                point(u + 0.01, lintel(u), 0.035),
                point(u, lintel(u), 0.035),
                0x7e7e7b
              )
            }
            for (let y = 10.58; y < lintel(0); y += 1.06) {
              const u = Math.min(1, (y - sill(0)) / 1.87, (lintel(0) - y) / 2.56)
              mesh.quad(
                point(0, y, 0.037),
                point(u, y, 0.037),
                point(u, y + 0.032, 0.037),
                point(0, y + 0.032, 0.037),
                0x82817f
              )
            }
          }
        }
        panel(0.424 * w, 0.576 * w, 10.41, t + 0.47, 0xe6e7ef, 1.85)
        tiers(0.435, 0.565, 2, 0.66, 1.89, 0x172642)
        for (let i = 1; i < n; i++) {
          const y = b + i * step
          if (i >= 3)
            for (const x of [0, w]) {
              pier(x, 3.56, y, y + 0.56, 0xc3c5c9, 1.76)
              panel(
                x === 0 ? 0.03 : w - 1.73,
                x === 0 ? 1.73 : w - 0.03,
                y - 0.095,
                y,
                0x343640,
                1.75
              )
            }
          panel(w * 0.425, w * 0.575, y, y + 0.45, 0xb6b4b0, 1.89)
        }
      } else if (w > 7) {
        field(0xe8e7e2)
        tiers(0.16, 0.81, 4, 0.62, 0.14, 0x2c3e52)
        core(0.94, 0.12, 0xaaaba8)
      } else field(0x2b465f, 3, 4, n)
      break
    }
    case 100: {
      // Maxys. The taller solid stair volumes flank the recessed floors.
      const brick = 0x9a5b4b
      field(brick, 13, Math.ceil(w / 3.2), Math.max(n, 1))
      if (w > 35) {
        tiers(0.009, 0.991, Math.ceil(w / 1.6), 0.49, 0.05, shade)
        for (let x = 8; x < w; x += 13.3) pier(x, 0.54, b, t, brick, 0.15)
        if (street && b === 0 && axial) {
          // Recessed shop fronts under the long podium, separated by piers.
          for (let i = 0; i + 5.72 < w; i += 5.84) {
            panel(i + 0.26, i + 5.64, 0.12, 2.72, 0x23343a, 0.19, 8, 4)
            panel(i + 0.26, i + 5.64, 2.72, 3.14, i % 3 < 1 ? 0x4b514d : 0x70473b, 0.25)
            pier(i + 0.12, 0.38, 0.02, 3.17, brick, 0.36)
          }
          shelf(3.15, 0.31, 1.44, 0x74594f)
        }
      } else if (n === 7) {
        const cols = Math.ceil(w / 1.07)
        tiers(0.035, 0.965, cols, 0.396, 0.085, 0x303332)
        if (street && axial && w > 18) {
          for (let j = 0; j < n; j++) {
            const y = b + j * step
            for (let k = j % 2; k < cols; k += 5) {
              const x = 0.055 * w + (0.88 * w * k) / cols
              panel(x, x + 0.82, y + 0.71, y + 1.84, 0x85817a, 0.156)
              mesh.quad(
                at(x, y + 1.84, 0.18),
                at(x + 0.8, y + 1.84, 0.18),
                at(x + 0.8, y + 1.65, 0.57),
                at(x, y + 1.65, 0.57),
                0xbdb6a8
              )
            }
          }
        }
        if (street && w > 14)
          for (let x = 1.34; x < w; x += 1.18) panel(x, x + 0.062, b, t, 0x895748, 0.099)
        if (w > 14) {
          for (let i = 0; i < n; i++) shelf(b + i * step + 0.53, 0.18, 0.24, 0x90492e)
          for (const x of [0.045, 0.955]) core(x, 0.09, brick, 0.33)
        }
      } else if (b > 30 && w > 8.9 && end[0] > start[0]) {
        mast(17, 2, 1.27)
        // Angular braces at the base of the communications tower.
        if (street)
          for (const side of [-1, 1]) {
            const p = (y, u = 0) => at(w * 0.5 + side * (4.05 - y * 0.578) + u, t + y)
            for (let j = 1; j <= 6; j++) {
              mesh.quad(
                p(j),
                p(j, 0.097),
                at(w * 0.5 + side * 0.39, t + j + 0.53),
                at(w * 0.5 + side * 0.39, t + j + 0.44),
                0x874e42
              )
              mesh.quad(
                p(j),
                p(j, 0.097),
                at(w * 0.5 + side * 0.36, t + j - 0.44),
                at(w * 0.5 + side * 0.36, t + j - 0.53),
                0x874e42
              )
            }
          }
        for (const x of [0.07, 0.93]) {
          mesh.quad(
            at(w * x, t),
            at(w * x + 0.17, t),
            at(w * 0.5 + 0.09, t + 6.5),
            at(w * 0.5 - 0.08, t + 6.5),
            0x824632
          )
        }
      }
      break
    }
    case 101: {
      // Nekuima
      if (!b) {
        field(0x88362b)
        if (n === 2) {
          lights(0.035, 0.965, b + step * 1.22, t - step * 0.23, Math.ceil(w / 1.34), 0.052, 0x454a52)
          shelf(t - 0.32, 0.32, 0.42, 0x87342c)
          if (street && w > 8) {
            shelf(b + step + 0.01, 0.47, 1.15, 0x8c332c)
            ribbon(b + step * 1.25, b + step * 1.29, ivory, 0.24)
            for (let x = 0.18; x < w; x += 3.1) panel(x, x + 0.13, b + step, t - 0.33, ivory, 0.21)
            // The large corner sign interrupts the window band.
            if (w > 28 && !axial && end[2] > start[2]) {
              const x = w - 3.62
              panel(x, w, 3.37, 9.2, 0x313c52, 1.24)
              panel(x + 0.14, w - 0.14, 4.32, 8.56, 0x535b72, 1.26)
              // Neutral gym billboard with a dumbbell pictogram.
              panel(x + 0.57, w - 0.57, 6.29, 6.5, 0xf1ddab, 1.295)
              for (let j = 0; j < 3; j++)
                for (const side of [-1, 1]) {
                  const u = x + 1.81 + side * (0.69 + 0.229 * j)
                  panel(u - 0.093, u + 0.093, 5.5 + 0.2 * j, 7.27 - 0.2 * j, 0xf2e2be, 1.31)
                }
              for (let j = 0; j < 2; j++)
                panel(x + 0.5, w - 0.5, 7.78 + 0.25 * j, 7.88 + 0.25 * j, 0xcab599, 1.28)
              panel(x + 0.13, w - 0.13, 3.93, 4.35, ivory, 1.27)
              for (let j = 0; j < 4; j++) {
                const u = x - 1.96 * j
                panel(u, w - 1.96 * j, 2.51, 3.36, j % 2 ? 0x344766 : 0x908a7a, 1.23)
              }
            }
          }
        }
      } else if (w < 4.75 || n === 1) {
        field(0xdbd3bd)
      } else {
        const cols = Math.max(1, Math.round(w / 2.71))
        field(0xcec5b2)
        for (let j = 0; j < cols; j++) {
          const x = (j + 0.5) / cols
          tiers(x - 0.26 / cols, x + 0.26 / cols, 2, 0.43, 0.06, 0x403d3b)
          if (street) {
            if (j > 0 && !(j % 2)) core(j / cols, 0.021, 0xc8bcaa, 0.24)
            for (let i = j % 2; i < n; i += 2) condenser(x * w, b + (i + 0.13) * step)
          }
        }
        core(0.045, 0.076, 0xded7c2, 0.43)
        core(0.955, 0.076, 0xded7c2, 0.43)
      }
      break
    }
    case 102: {
      // Guayana. The sawtooth faces of each core are in the extract.
      const olive = 0x778772
      if (!b) {
        field(olive)
        if (w > 3) tiers(0.05, 0.95, Math.ceil(w / 1.55), 0.56)
      } else if (n > 11) {
        if (w > 4) {
          field(0x75816d)
          if (axial && end[0] < start[0]) {
            mast(12)
            for (const x of [0.3, w - 0.3]) panel(x, x + 0.13, t, t + 11, 0x82796f)
          }
        } else if (w > 3.25 && w < 3.45 && axial && end[0] > start[0]) {
          // Glass stairwell projects beyond the setback of the upper core.
          field(olive)
          pier(1.45, 2.81, b, t - 0.35, 0x879887, 3.62)
          panel(0.13, 2.77, b, t - 0.52, 0x98acad, 3.69, 8, 3, n)
          for (const x of [0.07, 0.98, 1.87, 2.76]) panel(x, x + 0.081, b, t - 0.38, 0xd9d9ba, 3.74)
          if (street)
            for (let i = 0; i < n; i++)
              panel(0.07, 2.84, b + i * step, b + i * step + 0.098, 0xd9d7b6, 3.73)
          mesh.quad(
            at(0.045, t - 0.35),
            at(2.855, t - 0.35),
            at(2.855, t - 0.35, 3.67),
            at(0.045, t - 0.35, 3.67),
            0x9d9b88
          )
        } else if (w > 2.1) {
          field(0x7e8a71)
          panel(0.03, w * 0.58, b, t, 0xc5af91, 0.053)
          tiers(0.065, 0.525, 2, 0.4, 0.11, 0x3a4547)
        } else {
          // Translucent stair shaft with continuous pale mullions.
          field(0x809092)
          for (const x of [0, 1]) core(x, 0.12, 0xcccebf, 0.086)
          if (street)
            for (let j = 1; j < n; j++) ribbon(b + j * step, b + j * step + 0.14, 0xb9bfb4, 0.063)
        }
      } else if (w > 5.7) {
        field(0x727c63)
        tiers(0.086, 0.92, 4, 0.42, 0.06, shade)
        balcony(0xb8a282, 0.36)
        core(0.97, 0.09, 0xd2c3a2, 0.44)
        if (n > 8) {
          // Open concrete pergola at the setback of each wing.
          panel(0, w, t - 0.47, t, 0xdac7a8, 0.48)
          if (street) panel(0.03, w - 0.48, t - 2.81, t - 0.49, 0x373732, 0.402)
        }
      } else if (w > 3 && w < 3.45) {
        field(0x484a3d)
        tiers(0.13, 0.87, 3, 0.63, 0.075, shade)
        core(0.05, 0.12, 0xc3ad8b, 0.36)
        core(0.95, 0.12, 0xc3ad8b, 0.36)
        if (street)
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            panel(0, w, y + 0.04, y + 0.74, 0xc8b495, 0.45)
          }
      } else {
        field(olive)
        if (w > 4.1) core(0.5, 0.11, 0xd2c39d, 0.27)
      }
      if (b > 30) cap(0xa8987d)
      break
    }
    case 104: {
      // Belear. Continuous mirror wall below the striped office floors.
      if (!b) {
        field(0x78a3c4, 3, Math.ceil(w / 1.51), 6)
        if (street) {
          for (let x = 1.43; x < w; x += 1.43) panel(x - 0.022, x + 0.022, 3.36, t, 0x47515c, 0.18)
          for (let y = 3.49; y < t; y += 1.83) ribbon(y, y + 0.046, 0x4b5764, 0.18)
          panel(w * 0.49, w * 0.55, t * 0.76, t * 0.81, 0x294657, 0.29)
        }
        if (street) {
          ribbon(b, b + 3.12, 0x2c3034, 0.12, 3, Math.ceil(w / 1.7))
          for (let x = 0.4; x < w; x += 4.84) pier(x, 0.38, b, b + 3.2, ivory, 0.38)
          shelf(b + 3.12, 0.16, 0.58, 0x363b3d)
        }
      } else if (w < 3 && n >= 7) {
        field(0x6490be, 3, Math.ceil(w / 0.93), 13)
        for (let x = 0.27; x < w; x += 0.61) panel(x, x + 0.055, b, t, 0x405876, 0.13)
        if (w > 2.48) for (const x of [0.04, 0.96]) core(x, 0.06, 0x3a5066, 0.083)
      } else if (n > 1) {
        field(0xbcb3a4, 4)
        if (w < 9) tiers(0, 1, Math.round(w / 0.91), 0.46, 0.046, 0x34363c)
        else tiers(0.36, 0.59, Math.ceil(w / 3), 0.43)
        cap(0x918474)
      } else field(0x978d82)
      break
    }
    case 105: {
      // CEM. Projecting white slab edges over blue office glazing.
      if (!b) {
        field(0xd3d2d0)
        tiers(0.035, 0.966, Math.ceil(w / 1.62), 0.57, 0.056, 0x34485e)
        if (street && w > 16) {
          for (let j = 0; j < n; j++) {
            const y = b + step * j
            shelf(y + 0.22, 0.24, 1.07, 0xe3dfda)
            ribbon(y + 0.48, y + 0.71, 0x938d88, 0.81)
            if (j === 0) grille(0.33, w - 0.33, 0.68, 2.74, 1.15, 0x9b9b94, 0.21)
          }
          for (let u = 0.17; u < w; u += 4.05) pier(u, 0.32, b, t, 0xf1ede7, 0.53)
        }
        cap(ivory)
      } else if (n > 1) {
        field(0x31435b, 3, Math.ceil(w / 1.6), n)
        if (axial) ribbon(t - 2 * step, t, 0x6696b5, 0.09, 3, Math.ceil(w / 1.6), 2)
        for (let i = 0; i < n; i++) {
          const y = b + step * i
          ribbon(y, y + step * 0.36, 0xe3e1e2, 0.57)
          shelf(y, 0.22, 0.86, 0xb8afa6)
          ribbon(y + step * 0.39, y + step * 0.43, 0x92989d, 0.49)
          if (street) {
            mesh.quad(
              at(1.57, y, 0.05),
              at(w - 1.57, y, 0.05),
              at(w - 1.57, y + 0.52, 1.14),
              at(1.57, y + 0.52, 1.14),
              0x8d8991
            )
            panel(1.57, w - 1.57, y + 0.52, y + 1.19, 0xd2d0cd, 1.14)
            panel(1.57, w - 1.57, y + 1.14, y + 1.26, 0xf9f6f4, 1.18)
          }
        }
        for (const x of [0.055, 0.945]) core(x, 0.11, 0xf0ece6, 0.85)
        cap(0xede9e3, 0.86)
      } else crown(0xded7cf)
      break
    }
    case 106: {
      // Provincial. Diagonal entrance bay between faceted wings.
      const mirror = 0x7c9ba8,
        granite = 0x9b8d81
      field(mirror, 3, Math.round(w / 1.37), 10)
      ribbon(t - step * 0.43, t, 0x96a2a2, 0.03, 4, Math.ceil(w / 1.6))
      for (const x of [0, 1]) core(x, 0.61 / w, granite, 0.24)
      if (street) {
        for (let x = 1.32; x < w; x += 1.32) panel(x, x + 0.039, b, t - 0.27, 0x586266, 0.095)
        for (let i = 1; i < 9; i++) ribbon(b + 2.24 * i, b + 2.24 * i + 0.064, 0x535b5e, 0.098)
      }
      if (w > 12.6 && w < 14) {
        for (const x of [0.12, 0.57, 0.94]) core(x, 0.034, granite, 0.29)
        lights(0, 1, b, b + step * 1.52, 9, 0.104, 0x29363e)
        if (street) {
          for (let i = 0; i < 8; i++) {
            const y = 0.18 * i,
              d = 5.41 - i * 0.39
            panel(0.3, w - 0.3, y, y + 0.18, 0x897064, d)
            mesh.quad(
              at(0.3, y + 0.18, d),
              at(w - 0.3, y + 0.18, d),
              at(w - 0.3, y + 0.18, d - 0.42),
              at(0.3, y + 0.18, d - 0.42),
              0xcead91
            )
          }
          for (const u of [0.35, w / 2, w - 0.35]) {
            for (let j = 0; j <= 2; j++)
              panel(u - 0.049, u + 0.049, 1.45 - j * 0.61, 2.47 - j * 0.61, 0xb7b2a7, 2.65 + 1.19 * j)
            mesh.quad(
              at(u - 0.05, 2.48, 2.65),
              at(u + 0.05, 2.48, 2.65),
              at(u + 0.05, 1.21, 5.16),
              at(u - 0.05, 1.21, 5.16),
              0xcfcac2
            )
          }
          panel(0, w, b, b + 1.45, granite, 2.28)
          mesh.quad(at(0, 1.45), at(w, 1.45), at(w, 1.45, 2.32), at(0, 1.45, 2.32), 0xd1b99c)
          for (const x of [1.8, w - 1.8]) {
            panel(x - 0.51, x + 0.51, b, b + 3.22, 0x988875, 3.32)
            panel(x - 0.44, x + 0.44, b + 2.55, b + 2.71, 0x355a7f, 3.36)
          }
          shelf(b + 5.8, 0.16, 2.45, 0x535557)
          for (let j = 0.2; j < w; j += 0.68)
            mesh.quad(at(j, 5.61), at(j, 5.78), at(j, 5.78, 2.43), at(j, 5.61, 2.43), 0x555759)
        }
      } else if (street && w > 8.4 && w < 8.6 && axial) {
        // Narrow open bay beside the stair, with a diagonal lattice screen.
        const l = w * 0.12,
          r = w * 0.7
        panel(l, r, b, t, 0x2a3037, 0.13, 8, 4, 6)
        for (const u of [l, r]) pier(u, 0.59, b, t, 0x826f62, 0.5)
        for (let j = 0; j < 4; j++) {
          const x = l + 0.24 + j * 1.08
          for (let k = 0; k < 11; k++) {
            const y = b + 0.11 + k * 1.76
            for (const side of [-1, 1]) {
              const u = side < 0 ? x + 1.08 : x
              mesh.quad(
                at(u, y, 0.61),
                at(u + 0.052, y, 0.61),
                at(u + side * 1.08 + 0.052, y + 1.77, 0.61),
                at(u + side * 1.08, y + 1.77, 0.61),
                0x928883
              )
            }
          }
        }
        ribbon(t - 0.89, t, 0x596271, 0.54)
      } else if (w > 7.76 && w < 8.04) {
        lights(0.29, 0.96, b, t - 0.8, 4, 0.046, 0x485569)
        for (const x of [0.28, 0.91]) core(x, 0.063, 0x72665d, 0.56)
        if (street)
          for (let i = 0; i < 10; i++) {
            const y = b + i * step * 0.565
            mesh.quad(
              at(w * 0.32, y, 0.22),
              at(w * 0.32, y + 0.105, 0.22),
              at(w * 0.88, y + 1.83, 0.22),
              at(w * 0.88, y + 1.72, 0.22),
              0x494748
            )
          }
      }
      break
    }
    case 107: {
      // Altamira
      const teal = 0x77aca8
      if (!b || n === 1) {
        field(teal)
        if (w > 5) ribbon(b + 0.35 * h, b + 0.59 * h, 0x303739, 0.06, 3, Math.round(w / 0.36))
        cap(0x58867b)
        if (!b && w > 50 && axial && end[0] > start[0] && street) {
          for (const [l, r] of [
            [0, 16],
            [22, 41],
          ]) {
            panel(l, r, 0, 0.55, 0xb2a58e, 2.91)
            grille(l, r, 0.49, 2.54, 2.99, 0xdad7c5, 0.19)
            for (let u = l; u < r; u += 2.65) panel(u, u + 0.125, 0.06, 2.67, 0xa69982, 3.07)
          }
        }
      } else {
        field(0xefe9dd)
        const bays = w > 21 ? 3 : 1
        if (w < 6) break
        for (let j = 0; j < bays; j++) {
          const u = (j + 0.5) / bays,
            r = 0.31 / bays
          panel(w * (u - r), w * (u + r), b, t, 0x8d9d97, 0.057)
          for (const side of [-1, 1]) core(u + side * r, 0.058 / bays, teal, 0.34)
          if (street)
            for (let i = 0; i < n; i++) {
              const y = b + i * step
              panel(w * (u - r), w * (u + r), y, y + 0.42, 0x9f9b95, 0.183)
            }
          for (const side of [-1, 1]) {
            const x = u + (side * 0.127) / bays
            tiers(x - 0.107 / bays, x + 0.107 / bays, 2, 0.66, 0.124, 0x3e4b4d)
            if (street) for (let k = j % 2; k < n; k += 3) condenser(w * x, b + (k + 0.16) * step)
          }
        }
        for (let j = 1; j < bays; j++) core(j / bays, 0.057, teal, 0.24)
        ribbon(t - 0.74, t, teal, 0.22)
      }
      break
    }
    case 108: // Tamanaco I
    case 124: {
      // Tamanaco II
      // Identical 3.2 m bays alternate enclosed balconies and recessed
      // service windows. The side facing the car park is much plainer.
      const rose = id === 108 ? 0xd0b2a9 : 0xc7a29a
      if (!b) {
        field(0xd8c9bc)
        const bays = Math.round(w / 5.48)
        for (let j = 0; j < bays; j++) {
          const l = (j + 0.055) / bays,
            r = (j + 0.945) / bays
          for (let i = 0; i < 3; i++)
            lights(
              l,
              r,
              b + step * (i + 0.14),
              b + step * (i + 0.72),
              5,
              0.052,
              i === 1 ? 0x444347 : 0x646260
            )
        }
        shelf(step, 0.35, 0.77, 0x8c7771)
        ribbon(t - 0.49, t, 0xb79085, 0.17)
        if (street && axial && end[0] > start[0] && id === 108) {
          // Recessed bank doors and the raised cream fascia of Tamanaco I.
          ribbon(0, 2.86, 0x313638, 0.72, 8, 14)
          shelf(2.94, 0.36, 1.53, 0xb3ac9d)
          panel(0.04 * w, 0.42 * w, 2.65, 3.57, 0x2d3f63, 1.62)
          for (const x of [0.12, 0.27, 0.54, 0.71, 0.92])
            pier(w * x, 0.29, 0.04, 2.95, 0xb7afa3, 1.43)
          for (let i = 0; i < 4; i++) {
            const x = w * (0.06 + i * 0.089)
            panel(x, x + 1.26, 2.98, 3.17, 0x9da5be, 1.64)
          }
          ribbon(5.01, 6.54, 0xd2c7bf, 0.52)
          shelf(8.85, 0.13, 0.71, 0x7b7175)
        }
        if (id === 124 && axial && end[0] > start[0] && street) {
          // Low concrete base and open metal fence flanking the driveway.
          for (const [l, r] of [
            [0, w * 0.42],
            [w * 0.62, w],
          ]) {
            panel(l, r, 0, 0.46, 0xa09078, 1.63)
            grille(l, r, 0.45, 2.27, 1.63, 0xd5ceb8, 0.19)
            for (let j = l; j < r; j += 2.53) pier(j, 0.105, 0, 2.34, 0xdad5bc, 1.67)
          }
        }
        if (axial) {
          grille(0, w, t, t + 0.74, 0.14, 0x736861, 0.23)
          if (street)
            for (let j = 0; j <= bays; j++) pier((w * j) / bays, 0.33, b, t - 0.46, 0xded3ca, 0.35)
        }
      } else if (n > 8) {
        field(0xe8ddd1)
        tiers(0.39, 0.61, 1, 0.36)
        if (axial && end[0] > start[0]) mast(id === 108 ? 9.1 : 4.5)
        cap(0xb69e8d)
      } else if (w < 4) {
        field(rose)
        if (w > 2.88) {
          const gallery = nextWidth < 2 && w >= 3.11
          if (gallery) {
            tiers(0.044, 0.956, 3, 0.55, 0.055, 0x585452)
            if (street) {
              for (let j = 0; j < n; j++) {
                const y = b + j * step
                ribbon(y, y + 0.75, j % 3 ? rose : 0xdecfc3, 0.26)
              }
              for (const x of [0, 1]) core(x, 0.095, ivory, 0.29)
            }
            ribbon(t - 1.67, t, 0x45403e, 0.34)
            cap(0x564d47, 0.87)
          } else {
            tiers(0.25, 0.74, 2, 0.61, 0.076, 0x48464a)
            if (street)
              for (let j = 0; j < n; j++) {
                const y = b + j * step
                panel(w * 0.21, w * 0.78, y + 0.26, y + 0.5, ivory, 0.144)
              }
            if (street) for (let j = 1; j < n; j += 2) condenser(w * 0.71, b + step * (j + 0.13))
          }
        }
      } else if (w > 8) {
        field(rose)
        tiers(0.29, 0.36, 1, 0.29)
        ribbon(t - 1.22, t, 0x514643, 0.05)
        cap(0x766051, 0.87)
        if (street) {
          panel(0, w, t + 1.24, t + 1.42, 0x665453, 0.64)
          for (let j = 0; j < 5; j++)
            panel(
              0.044 + ((w - 0.15) * j) / 4,
              0.105 + ((w - 0.15) * j) / 4,
              t,
              t + 1.24,
              0xc9b39f,
              0.47
            )
          mesh.quad(
            at(0, t + 1.42, -2.44),
            at(w, t + 1.42, -2.44),
            at(w, t + 1.42, 0.64),
            at(0, t + 1.42, 0.64),
            0x837866
          )
        }
      } else {
        field(id === 108 ? 0xe1d5bf : rose)
        tiers(0.16, 0.43, 2, 0.39)
        tiers(0.62, 0.82, 1, 0.33)
        core(0.053, 0.084, 0xd4b7a8, 0.21)
      }
      break
    }
    case 110: {
      // Araguaney. Balconies face the broad sides, service windows the ends.
      if (b > 0) {
        field(0xccc2a4)
        if (w > 6) ribbon(b + 0.12 * h, t - 0.11 * h, 0x3a3939, 0.041, 3, Math.ceil(w / 1.24))
        cap(0x695844, 0.74)
      } else if (w > 12) {
        field(0xccc2a4)
        tiers(0.05, 0.94, 9, 0.55, 0.055, 0x565351)
        service(0.5 * w, 1.25)
        if (street) {
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            for (const u of [0.075, 0.59]) {
              panel(
                w * u,
                w * (u + 0.31),
                y + 0.26 * step,
                y + 0.75 * step,
                i % 3 ? 0x676157 : 0x473c30,
                0.15,
                8,
                5
              )
              panel(w * u, w * (u + 0.31), y + step * 0.72, y + step * 0.75, 0xdbd8c3, 0.25)
            }
          }
          // Deep service slots at each corner of the paired galleries.
          for (const x of [0.07, 0.93]) {
            const u = w * x
            panel(u - 0.32, u + 0.32, 0, t, 0x53493f, 0.56)
            for (let j = 0; j < n; j++) {
              const y = b + step * j
              panel(u - 0.41, u + 0.41, y, y + 0.43, 0xd8ccab, 0.6)
              if (j % 3 === 1) {
                panel(u - 0.39, u + 0.39, y + 0.49, y + 0.96, 0xb3aaa1, 0.65)
                panel(u - 0.31, u - 0.02, y + 0.55, y + 0.88, 0x695d53, 0.67)
              }
            }
          }
        }
        for (const x of [0.047, 0.953]) core(x, 0.087, 0xa29e82, 0.46)
        balcony(0xd4c9ab, 0.38)
        if (street)
          for (const j of [5, 8, 10]) {
            const y = b + step * j + step * 0.78,
              x = j === 5 ? w * 0.11 : w * 0.64
            mesh.quad(
              at(x, y, 0.18),
              at(x + 2.8, y, 0.18),
              at(x + 2.8, y - 0.46, 1.12),
              at(x, y - 0.46, 1.12),
              0x295c46
            )
            panel(x, x + 2.8, y - 0.88, y - 0.42, 0x25574a, 1.11)
          }
      } else if (w > 7) {
        field(0xc2b89f)
        tiers(0.17, 0.29, 1, 0.37, 0.073, 0x4a4540)
        tiers(0.62, 0.74, 1, 0.37, 0.073, 0x4a4540)
        if (street)
          for (let i = 0; i < n; i++) {
            condenser(w * (i % 3 ? 0.14 : 0.86), b + (i + 0.13) * step)
            const y = b + i * step
            for (const u of [0.04, 0.86]) {
              const a = u * w
              panel(a, a + 0.94, y + 0.94, y + 2.24, 0x4c443d, 0.21, 8, 2)
              panel(a - 0.06, a + 1, y + 0.68, y + 0.93, 0xe2d7b9, 0.28)
            }
          }
      } else field(0xa39c7e)
      break
    }
    case 120: {
      // Arivana Plaza. Rounded white stair drums interrupt the brick wings.
      const brick = 0xa55c49
      if (w > 16 && !b) {
        // The wider plan section is the white stair drum behind its
        // three front facets. Brick belts stop at the reveal.
        field(0xe6e4de)
        for (const u of [0.13, 0.78]) tiers(u, u + 0.079, 1, 0.55, 0.09, 0x35363c)
      } else if (w < 5.19 && n === 9) {
        field(0xecece9)
        if (Math.abs((end[2] - start[2]) / w) < 0.17) {
          panel(0.09 * w, 0.91 * w, b, t, 0x959ca1, 0.11)
          for (let j = 0; j < 9; j++)
            panel(w * (0.145 + j * 0.088), w * (0.161 + j * 0.088), b, t, 0x525b62, 0.14)
        } else {
          tiers(0.23, 0.72, 2, 0.46, 0.08, 0x35363c)
          if (street)
            for (let i = 1; i < n; i++) ribbon(b + i * step, b + i * step + 0.126, 0xc0c2c3, 0.17)
        }
      } else if (b > 0) {
        field(brick)
        lights(0.04, 0.96, b + 0.42 * h, t - 0.39, Math.ceil(w / 2.9), 0.09, shade)
        cap(0x593f34, 0.53)
      } else if (w > 5.85 && w < 6.2) {
        field(0xb69374)
        tiers(0.03, 0.97, 4, 0.7, 0.045, 0x362c2a)
        balcony(0xe2c6a6, 0.47)
        if (street)
          for (let k = 1; k < n; k++) {
            const y = b + k * step
            panel(0.15, w - 0.15, y - 0.33, y + 0.07, 0x552f24, 0.41)
            panel(0.07, w - 0.07, y + 0.68, y + 0.87, 0xe6d2b5, 0.46)
            panel(2.26, 2.85, y + 0.74, y + 2.59, 0x9e705a, 0.22)
          }
      } else if (w > 8) {
        field(brick, 2, Math.round(w / 3))
        for (let i = 1; i < n; i += 2)
          ribbon(b + i * step - 0.33, b + i * step + 0.67, 0xe5c7ab, 0.28)
        if (w < 10 && street) {
          panel(0.28, 0.85, b, t + 0.87, 0xe0d4c3, 0.46)
          panel(w - 0.85, w - 0.28, b, t + 0.87, 0xe0d4c3, 0.46)
        }
        for (const x of [0.075, 0.925]) core(x, 0.15, brick)
      } else {
        field(brick)
        tiers(0.31, 0.69, 1)
      }
      break
    }
    case 121: {
      // Monte Carmel. The middle bay has the broad recessed balconies.
      if (b > 0) {
        crown(0xb8ad97)
        if (w > 9) lights(0.07, 0.93, b + 0.21 * h, t - 0.45, Math.round(w / 1.8), 0.15, 0x423b3a)
        break
      }
      field(0xc7bdaa)
      if (w > 12) {
        tiers(0.06, 0.94, 6, 0.39, 0.049, 0x5e5753)
        core(0.5, 0.09, 0xa59a83)
      } else if (w > 9) {
        tiers(0.19, 0.81, 5, 0.57, 0.09, 0x372f33)
        balcony(0xb9a992)
        for (const side of [0.087, 0.91]) {
          tiers(side - 0.037, side + 0.037, 1, 0.44, 0.08, 0x4f4c4b)
          if (street)
            for (let j = 0; j < n; j++) {
              const x = w * side,
                y = b + j * step + 0.61
              panel(x - 0.57, x + 0.61, y, y + 0.48, 0x514945, 0.51)
              panel(x - 0.54, x + 0.51, y + 0.09, y + 0.61, 0xd1cdc0, 0.56)
              panel(x - 0.39, x + 0.04, y + 0.17, y + 0.52, 0x666461, 0.61)
            }
        }
      } else {
        tiers(0.67, 0.797, 1, 0.4, 0.056, 0x4e4845)
        if (street) for (let j = 1; j < n; j += 2) condenser(0.73 * w, b + step * (j + 0.147))
      }
      for (let i = 1; i < n; i++) ribbon(b + step * i, b + step * i + 0.16, ivory, 0.16)
      break
    }
    case 122: {
      // Arivana Suites. Ochre stair cores and pale cross walls.
      field(0xe1cfaa)
      if (w < 6 || !axial) break
      if (n > 1) {
        for (const x of [0.127, 0.33, 0.665, 0.878]) {
          tiers(x - 0.084, x + 0.084, 3, 0.55, 0.08, 0x302e30)
          if (street) panel((x + 0.012) * w, (x + 0.021) * w, b, t, 0xb5a989, 0.105)
        }
        for (const x of [0.04, 0.25, 0.75, 0.96]) core(x, 0.038, 0xe2d0b0)
        for (const x of [0.25, 0.75]) {
          panel(w * (x - 0.046), w * (x + 0.046), b, t - 2.44, 0x706859, 0.35)
          if (street)
            for (let j = 0; j < 8; j++) {
              const u = w * (x - 0.042 + 0.011 * j)
              panel(u, u + 0.089, b, t - 2.44, 0xb3a896, 0.41)
            }
        }
        if (street)
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            for (const x of [0.048, 0.585]) {
              panel(w * x, w * (x + 0.36), y + 0.26, y + 0.57, 0xcfbb93, 0.81)
              panel(w * x, w * (x + 0.36), y + 0.58, y + 0.71, 0xa78c68, 0.78)
            }
          }
      } else {
        lights(0.11, 0.89, b + 0.21 * h, t - 0.44, 13, 0.105, 0x545460)
        // Medallions crown the three upright entrance bays.
        if (street && w > 10) {
          const rim = (k, r, d) =>
            at(0.5 * w + r * cos((k * TAU) / 10), t - 1.16 + r * sin((k * TAU) / 10), d)
          for (let i = 0; i < 10; i++) {
            mesh.quad(
              rim(i, 0.48, 0.8),
              rim(i + 1, 0.48, 0.8),
              rim(i + 1, 0.37, 0.81),
              rim(i, 0.37, 0.81),
              0x8d7145
            )
          }
        }
      }
      core(0.5, 0.144, 0xbda37d, 0.71)
      cap(ivory)
      break
    }
    case 123: {
      // Majo. Paired olive galleries over a continuous two-level plinth.
      const green = 0x8b9f83
      if (n === 1 || w < 3) {
        field(0xe6e3cd)
        break
      }
      if (n === 2 || (n === 3 && w > 14.5)) {
        field(0xe6e3cd)
        tiers(0.02, 0.98, Math.round(w / 1.4), 0.47)
        if (street && n === 3 && axial && at(0, b, 1)[2] > start[2]) {
          // The bars and sliding gates stand in front of the darker storefronts.
          ribbon(0.03, 2.68, 0x343536, 1.26, 8, Math.ceil(w / 1.8))
          grille(0.13, w - 0.13, 0.09, 2.61, 1.71, 0xb2af9d, 0.22)
          for (let j = 0.15; j < w; j += 4.21) {
            pier(j, 0.16, 0.05, 2.68, 0xd5cfc4, 1.78)
            const end = Math.min(j + 4.19, w)
            mesh.quad(
              at(j, 0.13, 1.82),
              at(j, 0.21, 1.82),
              at(end, 2.54, 1.82),
              at(end, 2.46, 1.82),
              0x797b73
            )
          }
          ribbon(2.7, 3.46, 0x8e9b81, 1.26)
          shelf(3.49, 0.24, 1.83, 0xb5b3a5)
          ribbon(5.26, 7.85, 0xd1cdb9, 0.39)
          shelf(t - 0.23, 0.22, 0.84, 0x535149)
        }
        ribbon(b, b + 0.79, green, 0.16)
      } else if (w > 13.6 && w < 14.6) {
        field(green)
        tiers(0.025, 0.975, 15, 0.5, 0.058, 0x425354)
        core(0.5, 0.184, 0x535b4c, 0.47)
        if (street) {
          for (const u of [0.05, 0.615])
            for (let x = w * u; x < w * (u + 0.334); x += 0.56)
              panel(x, x + 0.056, b, t, 0x899b8a, 0.11)
          grille(w * 0.62, w * 0.91, b + 0.48, b + 2.54, 0.15, 0x9d9e8e, 0.21)
          ribbon(t - 0.49, t, 0x373c38, 0.51)
        }
        balcony(green, 0.39)
        cap(ivory, 0.83)
      } else if (w > 12 && w < 13) {
        field(0xe6e3cd)
        tiers(0.43, 0.51, 1, 0.34)
        for (const x of [0.04, 0.96]) core(x, 0.085, green)
      } else field(0xd7d7c1, 1, Math.round(w / 3))
      break
    }
    case 125: {
      // Continental is the grey building beside Movistar. The two
      // antenna arrays overlap in the reference photo taken from the west.
      const wall = 0xb1a79f,
        dark = 0x39383c
      if (b === 0) {
        field(wall)
        tiers(0.035, 0.965, Math.ceil(w / 1.78), 0.41, 0.07, 0x3e4247)
        shelf(t - 0.43, 0.42, 0.54, dark)
        if (street) for (let x = 2.4; x < w; x += 5.3) pier(x, 0.65, b, t, 0x9f968d, 0.31)
      } else if (n === 1) {
        field(0x999088)
        cap(0x73675d)
        if (axial && end[0] > start[0]) {
          mast(17.8, 2, 1.12)
          panel(0.43, 0.59, t, t + 10.65, 0x727475)
          panel(0.29, 0.79, t + 7.48, t + 9.89, 0x8a8887)
        }
      } else if (w > 12) {
        field(wall)
        if (!street) {
          panel(0.4 * w, 0.61 * w, b, t, dark, 0.064)
          for (const x of [0.21, 0.79]) tiers(x - 0.075, x + 0.075, 2)
          break
        }
        // The service opening steps from one side to the other on
        // successive floors. Paired air conditioners sit under the sills.
        for (let i = 0; i < n; i++) {
          const y = b + i * step,
            k = i % 2 ? 0.38 : 0.52
          panel((k - 0.02) * w, (k + 0.184) * w, y, y + step, dark, 0.064)
          panel((k - 0.02) * w, (k + 0.184) * w, y, y + step * 0.19, 0x928d84, 0.16)
          for (const x of [0.21, 0.79]) {
            lights(x - 0.075, x + 0.075, y + step * 0.34, y + step * 0.8, 2, 0.062, 0x48484c)
            condenser(w * x - 0.62, y + step * 0.24)
            condenser(w * x + 0.62, y + step * 0.24)
          }
          if (i % 2 === 0) shelf(y, 0.17 * step, 0.26, 0x4e494b)
        }
        cap(0x615b59)
      } else {
        field(wall)
        for (let i = 0; i < n; i += 2) ribbon(b + i * step, b + (i + 0.17) * step, 0x4e494b, 0.061)
      }
      break
    }
    case 126: {
      // Residencias Angostura
      if (b > 0) {
        field(0xcccbd0)
        if (w > 5) lights(0.39, 0.63, b + h * 0.36, b + h * 0.74, 2)
        if (n === 1 && axial && end[0] < start[0]) {
          mast(10, 2)
          for (const x of [0.25, w - 0.3]) panel(x, x + 0.16, t, t + 8, 0x978677)
        }
      } else if (w > 9 || w < 3.2) {
        field(0xdad8d9)
        if (w > 9) for (const x of [0.17, 0.74]) service((x + 0.045) * w, 0.12 * w)
      } else if (w > 6.39 && w < 6.8) {
        field(0xd9d7d4)
        service(0.5 * w, 1.24)
      } else {
        field(0x514e52)
        tiers(0.03, 0.97, 3, 0.62, 0.075, 0x3e3b45)
        balcony(0xd0cccd, 0.62)
        if (street && w > 4.96)
          for (let i = 1; i < n; i += 3) condenser(0.72 * w, b + step * (i + 0.34))
      }
      break
    }
    case 127: {
      // Tibidabo
      field(0xe0d5bd)
      if (!b) {
        if (w > 6) tiers(0.05, 0.95, Math.ceil(w / 1.54), 0.51)
        cap(ivory)
      } else if (n === 1) cap(0xbab199)
      else if (w > 7) {
        service(w * 0.41, 1.25)
        if (street)
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            panel(w * 0.32, w * 0.53, y + 0.28, y + 0.82, i % 4 ? 0xb6a583 : 0x7a694e, 0.18)
          }
        core(0.097, 0.195, 0xcabb99)
      } else if (w > 3.6) {
        tiers(0.144, 0.86, 3, 0.51, 0.076, 0x51515a)
        if (w > 4.8) {
          balcony(0xe4d9c3, 0.63)
          if (street)
            for (let i = 0; i < n; i++) {
              const y = b + i * step
              ribbon(y + 0.84, y + 0.91, 0x756f64, 0.68)
            }
        } else if (street) for (let i = 0; i < n; i += 2) condenser(w * 0.68, b + step * (i + 0.13))
      }
      break
    }
    case 128: {
      // Mimu. Double rows of glazing beneath the beige office tower.
      if (!b) {
        field(0xedece4)
        if (w < 5) break
        ribbon(b, b + step, 0x614638)
        if (street && w > 18 && w < 19) {
          shelf(b + step, 0.26, 1.11, 0xb9af96)
          panel(0.62 * w, 0.915 * w, b + step, t - 0.47, 0xe6ebe6, 0.28)
          panel(0.63 * w, 0.905 * w, b + 4.07, t - 0.97, 0x2a4779, 0.31)
          mesh.tri(
            at(0.786 * w, b + 4.35, 0.36),
            at(0.887 * w, b + 4.35, 0.36),
            at(0.838 * w, t - 1.55, 0.36),
            0xd45e49
          )
          mesh.tri(
            at(0.742 * w, b + 4.35, 0.37),
            at(0.837 * w, b + 4.35, 0.37),
            at(0.794 * w, t - 2.72, 0.37),
            0x458393
          )
          for (let j = 0; j < 3; j++)
            panel(0.65 * w, 0.779 * w, b + 5.1 + 0.35 * j, b + 5.25 + 0.35 * j, 0xf4dc82, 0.34)
        }
        if (street && w > 20) {
          lights(0.03, 0.97, b + 0.1, b + step * 0.84, Math.round(w / 1.65), 0.16)
          for (const [i, c] of [0xe8b830, 0x2b597d, 0xac362c].entries()) {
            panel(w * 0.325, w * 0.663, b + step + i * 0.18, b + step + (i + 1) * 0.18, c, 0.19)
          }
        }
        for (let i = 1; i <= 2; i++)
          lights(0.03, 0.97, b + step * (i + 0.16), b + step * (i + 0.78), Math.ceil(w / 1.28))
        for (let j = 0; j < w; j += 5.6) pier(j, 0.32, b, b + step, ivory, 0.32)
        cap(ivory)
      } else if (w > 11 && axial) {
        field(0xebeadf)
        for (const x of [0.42, 0.524]) tiers(x, x + 0.072, 1, 0.34, 0.08, 0x3a4147)
      } else if (n === 9) {
        field(0xc6baaa)
        tiers(0.32, 0.54, 2, 0.31, 0.08, 0x424142)
        if (axial && end[0] > start[0]) mast(6.9)
      } else {
        field(0xd5c6a2, 1, Math.round(w / 3.2))
        if (n === 1) cap(0x574e48, 0.56)
      }
      break
    }
    case 129: {
      // Mediterráneo. Brick red shops beneath a pale apartment tower.
      if (!b) {
        field(0xad493a)
        lights(0, 1, b, b + step * 0.83, Math.round(w / 2.26), 0.035, shade)
        lights(0.11, 0.89, b + step * 1.27, t - step * 0.29, Math.round(w / 1.45))
        shelf(b + step, 0.27, 1, 0xc3b6a4)
        if (street) {
          const bays = Math.round(w / 6.63)
          for (let j = 0; j < bays; j++) {
            const l = (w * j) / bays,
              r = (w * (j + 1)) / bays
            panel(l + 0.07, r - 0.07, b + 2.42, b + 3.2, [0x324f6e, 0xe0e1cb, 0x7c362c][j % 3], 1.08)
            pier(l, 0.22, b, b + 2.65, 0x5d3e30, 0.36)
            panel(l + 0.8, r - 0.8, b + 2.76, b + 2.9, 0xf0dec0, 1.1)
            for (const u of [l + 0.29, r - 0.29]) {
              panel(u, u + 0.104, 0.08, 2.57, 0xb1aea1, 0.96)
              panel(u, u + 0.104, 0.1, 0.68, 0x315b7a, 0.99)
            }
            if (j % 3 === 2)
              mesh.quad(
                at(l, 2.46, 1.04),
                at(r, 2.46, 1.04),
                at(r, 2.23, 1.84),
                at(l, 2.23, 1.84),
                0xced1c4
              )
          }
        }
        cap(0xa13d32)
      } else if (n > 1) {
        field(0xcbbdb3)
        for (const x of [0.065, 0.203, 0.348, 0.47, 0.62, 0.75, 0.918]) {
          tiers(x - 0.038, x + 0.038, 2, 0.43, 0.063, 0x514a48)
          if (street)
            for (let j = Math.floor(x * 10) % 3; j < n; j += 3)
              condenser(x * w, b + step * (j + 0.126))
        }
        for (const x of [0.27, 0.83]) {
          core(x, 0.061, 0xc2afa4, 0.63)
          service((x - 0.044) * w, 0.57)
        }
        core(0.546, 0.071, 0xd9ccbe, 0.57)
        if (street)
          for (const x of [0.075, 0.625]) {
            const u = x * w
            panel(u - 0.55, u + 0.55, b, t, 0x6a574b, 0.24)
            for (let i = 0; i < n; i++) {
              const y = b + i * step
              panel(u - 0.55, u + 0.55, y + 0.05, y + 0.73, 0xb69f8c, 0.31)
              panel(u - 0.47, u + 0.47, y + 1.32, y + 2.37, 0x3c3532, 0.34, 8, 2)
              panel(u - 0.04, u + 0.76, y + 0.71, y + 1.2, 0xeee1d3, 0.43)
              panel(u + 0.11, u + 0.43, y + 0.77, y + 1.14, 0x6b6056, 0.46)
            }
          }
      } else {
        crown(0xd5c4b0)
        if (w > 8) {
          lights(0.14, 0.86, b + 0.44 * h, t - 0.47, 4, 0.055, 0x544f4c)
          panel(0.15 * w, 0.84 * w, t + 1.2, t + 1.56, ivory)
          for (const x of [0.15, 0.82]) panel(x * w, x * w + 0.18, t, t + 1.3, ivory)
        }
      }
      break
    }
    // Four related residential blocks. The double stack of enclosed balconies
    // occupies the 3.7 m bays parallel to Avenida Guayana.
    case 109: // Urimán II
    case 130:
    case 131:
    case 132: {
      const finish = id === 109 ? 0xaba69e : [0x999493, 0x858a81, 0x958d8b][id - 130]
      if (b > 0) {
        field(finish)
        if (w > 2.87 && h <= 2.65) {
          ribbon(b, t - 0.23, 0x51535a, 0.054, 3, Math.ceil(w / 0.87))
          cap(0xd2c8b9, 1.23)
        } else {
          if (w > 4.38 && h < 5.2)
            ribbon(b + 0.17 * h, t - 0.18 * h, glass, 0.075, 3, Math.ceil(w / 1.54), 1)
          if (h > 2.65) cap(0xe7ded0, 0.78)
        }
      } else if (w >= 3.58 && w < 3.86 && axial) {
        field(0x605851)
        if (!street) tiers(0.025, 0.975, 5, 0.58, 0.11, 0x484a51)
        else {
          // Angled parapet returns, alternating screens and service boxes.
          const finish = id === 131 ? 0xd2caac : 0xb9a796
          const ledge = (y) => [
            at(0, y, 0.05),
            at(0.35, y, 0.83),
            at(w - 0.35, y, 0.83),
            at(w, y, 0.05),
          ]
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            const sill = ledge(y),
              rail = ledge(y + 0.94)
            mesh.quad(...sill, 0x483b33)
            for (let j = 0; j < 3; j++) mesh.quad(sill[j], sill[j + 1], rail[j + 1], rail[j], finish)
            panel(0.35, w - 0.35, y + 0.91, y + 1.01, 0x6d5d50, 0.88)
            if (i % 4 === 1)
              panel(0.08, w - 0.08, y + 0.91, y + 2.58, i % 3 ? 0xa1988e : 0x776962, 0.3, 4, 1)
            else panel(0.08, w - 0.08, y + 0.91, y + 2.65, i % 3 ? 0x474449 : 0x30343b, 0.28, 8, 5)
            if (i % 4 === 3) {
              panel(0.4, 1.27, y + 0.27, y + 0.86, 0xd9d1be, 0.89)
              panel(0.51, 0.87, y + 0.35, y + 0.78, 0x5d5b59, 0.92)
            }
          }
          cap(0xb4a693, 1.02)
        }
      } else if (w > 9) {
        field(finish)
        for (const x of [0.21, 0.71]) {
          service(w * (x + 0.053), w * 0.108)
          core(x - 0.024, 0.039, 0xbdb7af, 0.13)
        }
      } else {
        field(finish)
        if (w >= 2.81 && w < 3.18 && axial) service(w * 0.43, 0.95)
        else if (w > 1.56 && w < 2.1 && axial) {
          tiers(0.04, 0.96, 2, 0.57, 0.07, 0x48474b)
          if (street) for (let i = 1; i < n; i += 2) condenser(0.52 * w, b + step * (i + 0.135))
        } else if (street && axial) {
          for (let i = 1; i < n; i += 2) ribbon(b + step * i, b + step * i + 0.055, 0x817970, 0.035)
        }
      }
      if (id === 130 && !b && w >= 3.96 && w < 4.1 && axial && at(0, b, 1)[2] < start[2]) {
        // A pair of low walls flank the central barred entrance.
        for (const side of [-1, 1]) {
          const lo = side === 1 ? w : -12,
            hi = side === 1 ? w + 12 : 0
          panel(lo, hi, 0, 2.14, 0xc9c3b4, 2.98)
          panel(lo, hi, 2.14, 2.3, 0x918b7f, 3.04)
          for (let x = lo; x <= hi; x += 1.5) panel(x - 0.08, x + 0.08, 0, 2.36, 0x867d73, 3.09)
        }
        if (street) for (let x = 0.11; x < w; x += 0.23) panel(x, x + 0.069, 0, 2.06, 0x544e45, 3.04)
      }
      break
    }
    case 133: {
      // Monterrey. Broad shaded glazing and a narrow service shaft.
      if (!b) {
        field(0xb89d80)
        if (w > 5) tiers(0.025, 0.975, Math.ceil(w / 1.75), 0.5)
        if (w > 32 && w < 35) {
          if (street)
            for (const x of [5.7, 15.2]) {
              const y = 3.21
              panel(x - 3.8, x + 3.8, 0.03, y, 0xa97c67, 0.61)
              const tip = at(x, y + 2.3, 0.55)
              mesh.tri(at(x - 4.2, y, 1.04), at(x + 4.2, y, 1.04), tip, 0xe6dbca)
            }
          panel(0, w, 0.02, 0.46, 0xe6decf, 1.37)
          panel(0, w, 2.13, 2.27, 0xedece5, 1.37)
          if (street)
            for (let x = 0.1; x < w; x += 0.29) panel(x, x + 0.073, 0.41, 2.21, 0xe8e7df, 1.38)
          for (let x = 0; x < w; x += 4.13) panel(x, x + 0.19, 0, 2.43, 0xe0d9ce, 1.39)
        }
      } else if (w >= 5 && n > 1) {
        field(0xb29b87)
        tiers(0.01, 0.99, Math.ceil(w / 1.7), 0.51, 0.061, 0x595057)
        if (street && w > 5 && w < 7)
          for (let j = 2; j < n; j += 3) {
            panel(0.25, w - 0.25, b + j * step + 0.74, b + j * step + 2.27, 0x817b79, 0.14, 4)
          }
        balcony(0xae8b78, 0.39)
        if (street && w > 8.5) {
          for (let j = 0; j < n; j++) {
            const y = b + j * step
            for (const r of [0.19, 0.78]) {
              if ((j + Math.round(r * 3)) % 3 === 1) condenser(r * w, y + 0.96)
              panel(w * (r - 0.14), w * (r + 0.14), y + 0.49, y + 0.61, 0x503f38, 0.47)
            }
          }
        }
        if (w > 14 || (w > 8.5 && w < 9)) {
          const scale = w > 14 ? 1 : 2.25
          core(0.51, 0.18 * scale, 0xb7a18f, 0.58)
          tiers(0.51 - 0.078 * scale, 0.51 - 0.018 * scale, 1, 0.28, 0.63, 0x433339)
          tiers(0.51 + 0.018 * scale, 0.51 + 0.078 * scale, 1, 0.29, 0.63, 0x433339)
        }
      } else {
        field(0xbca086)
        if (w > 2 && n > 1) tiers(0.29, 0.72, 1, 0.35)
        if (n === 1 && axial && end[0] > start[0]) {
          mast(14.5, 0, 0.86)
          panel(w * 0.17, w * 0.17 + 0.096, t, t + 8.13, 0x724e49)
        }
      }
      break
    }
    case 134: {
      // Parque Habitania. Two related towers, 21 and 25 storeys.
      if (b > 0 || n < 4) {
        crown(0xaca296)
        if (street && w > 7.6 && w < 7.8 && axial && end[0] > start[0] && h > 2.8) {
          panel(w * 0.5, w * 0.5 + 0.113, t, t + 9.1, 0x665952, 0.07)
          panel(w * 0.5 - 0.1, w * 0.5 + 0.23, t, t + 1.65, 0x978c81, 0.13)
        }
      } else if (w >= 13) {
        field(0x243344, 3, Math.round(w / 1.27), n)
        if (w < 13.6) panel(0, w, b, t, 0x303f50, 0.16, 3, Math.round(w / 1.27), n)
        for (const x of [0.04, 0.96]) core(x, 0.078, 0xc2a181)
        for (let i = 2; i < n; i += 4) shelf(b + step * i, 0.38, 0.73, 0x8e8179)
        cap(0x766c63, 0.92)
      } else if (w >= 9) {
        field(0xb77e6c)
        // The strip of wider bays always faces the stairwell.
        const insideRight = nextWidth < 3
        const x = insideRight ? 0.73 : 0.04
        core(x + 0.115, 0.31, 0xd3b88e, 0.08)
        tiers(x, x + 0.23, 2, 0.49, 0.14, 0x2c2729)
        for (const u of insideRight ? [0.25, 0.43] : [0.55, 0.74])
          tiers(u, u + 0.069, 1, 0.47, 0.069, 0x373536)
        if (street)
          for (let i = 0; i < n; i += 4) {
            const y = b + step * i
            panel(x * w, (x + 0.23) * w, y, y + 0.38, 0x756057, 0.35)
          }
      } else if (w > 5) {
        field(0xd5bea0)
        for (const x of [0.21, 0.73]) tiers(x, x + 0.076, 1, 0.45)
        // A rounded shaft projects from the centre of the longer façades.
        // Exclude coincident trim panels with tiny returns in the extract.
        if (nextWidth > 1 && w > 7.5) {
          const shaft = (j, y, r = 1.8) =>
            at(w / 2 + r * cos((j * Math.PI) / 6), y, 1.45 + r * sin((j * Math.PI) / 6))
          for (let j = 0; j < 6; j++) {
            mesh.quad(shaft(j, b), shaft(j + 1, b), shaft(j + 1, t), shaft(j, t), 0x68717f)
            if (street)
              for (let i = 2; i < n; i += 3) {
                const y = b + i * step
                mesh.quad(
                  shaft(j, y, 1.84),
                  shaft(j + 1, y, 1.84),
                  shaft(j + 1, y + 0.21, 1.84),
                  shaft(j, y + 0.21, 1.84),
                  0x2b3139
                )
              }
          }
        }
      } else {
        field(0x606870, 4)
        for (let i = 1; i < n; i += 2) ribbon(b + i * step, b + i * step + 0.165, 0x433f3b)
      }
      break
    }
    case 135: {
      // Villa Verde. Cream terraces step out above the brick pilasters.
      const brick = 0x975948
      if (w < 3.2) {
        field(brick)
      } else if ((w >= 4.53 && w < 5.08) || (w > 6.35 && axial)) {
        field(0xcdbca9)
        for (let i = 0; i < n; i++) {
          const y = b + step * i
          if (i < n - 4) {
            lights(0.11, 0.89, y + 0.49, y + step - 0.49, w > 6 ? 4 : 2, 0.058, 0x343346)
            if (street) {
              panel(w * 0.12, w * 0.89, y + 0.46, y + 0.57, 0x5b4c42, 0.148)
              panel(w * 0.12, w * 0.89, y + step - 0.54, y + step - 0.44, 0x705c4e, 0.148)
            }
          } else {
            lights(0.026, 0.974, y + 0.17, y + step - 0.22, 5, 0.07, shade)
            // Rounded intersecting slab edges, following the plan's
            // three facets rather than a stack of rectangular canopies.
            const lip = (j, level) => at((w * j) / 4, level, 0.72 + 0.25 * sin((j * Math.PI) / 4))
            for (let j = 0; j < 4; j++) {
              mesh.quad(lip(j, y), lip(j + 1, y), lip(j + 1, y + 0.56), lip(j, y + 0.56), 0xc7c2b4)
              if (street)
                mesh.quad(
                  at((w * j) / 4, y),
                  at((w * (j + 1)) / 4, y),
                  lip(j + 1, y),
                  lip(j, y),
                  0x776e63
                )
            }
          }
        }
        if (w > 6) core(0.972, 0.046, 0xe6dcc9, 0.99)
        cap(0xe5dbc9, 1.08)
      } else {
        field(brick)
        tiers(0.3, 0.692, 2, 0.67, 0.051, 0x373847)
        if (!axial && w > 5.3) balcony(0xa86755, 0.29)
      }
      break
    }
    case 136: {
      // Braga Park. Paired brick testeros with punched openings.
      if (b > 0) {
        crown(0xa96d55)
        break
      }
      field(0xaa7968)
      if (axial) {
        if (w > 5.15 && w < 7) tiers(0.36, 0.58, 1, 0.42, 0.063, 0x352d2d)
        if (street && w > 17 && end[0] > start[0]) {
          panel(0.42, w - 0.42, 0.02, 3.62, 0x987362, 3.27)
          ribbon(3.57, 3.76, 0xc3ae95, 3.36)
          grille(0.42, w - 0.42, 3.71, 4.87, 3.34, 0x55565a, 0.3)
          for (let x = 0.57; x < w; x += 4.36) panel(x, x + 0.19, 0, 4.88, 0x957564, 3.37)
        }
      } else if (w > 8) {
        tiers(0.12, 0.86, 4, 0.53, 0.052, 0x35282b)
        balcony(0x755646, 0.48)
        if (street) {
          for (const u of [0.15, 0.81]) core(u, 0.09, 0x97624e, 0.54)
          for (let j = 0; j < n; j++) {
            const y = b + j * step
            panel(w * 0.2, w * 0.76, y + 0.28, y + 1.03, 0x786e64, 0.65)
            panel(w * 0.2, w * 0.76, y + 0.98, y + 1.1, 0x362f2e, 0.68)
          }
        }
        core(0.97, 0.08, 0xa5553b)
      } else if (w > 3.5) tiers(0.38, 0.58, 1, 0.51)
      cap(0xcbd1cb, 0.4)
      break
    }
  }
}

// Ground-level details read across the avenue. Frame axes follow the measured
// lot edge. The offset is positive toward the pavement. Positions use map metres.
const towerAprons = new Map([
  [100, [221.5, 108, 0.941, -0.337]],
  [110, [436.8, 181.9, 0.941, -0.337]],
  [120, [1082.1, 79.3, -0.944, 0.329]],
  [122, [815.7, 177.1, -0.934, 0.356]],
  [129, [-124, 253.4, 0.941, -0.337]],
  [136, [-1465, 884.2, 0.945, -0.326]],
])
function towerBlock(id) {
  const view = streetViews.find(([key]) => key === id)
  return view && city.blocks[view[1]]
}
function drawTowerApron(id, ox, oz, solid, leaves, signs) {
  const [x, z, dx, dz] = towerAprons.get(id)
  const angle = atan2(dz, dx)
  const at = (u, v, y) => [x - ox + dx * u - dz * v, y, z - oz + dz * u + dx * v]
  const box = (u, v, w, d, low, high, c, roof = c) => {
    const [a, , b] = at(u, v, 0)
    prism(solid, a, b, w, d, low, high, c, roof, angle)
  }
  const screen = (a, b, v, low, high, c) =>
    solid.quad(at(a, v, low), at(b, v, low), at(b, v, high), at(a, v, high), c)
  const rod = (u, v, r, h, c) => {
    const [a, , b] = at(u, v, 0)
    solid.pole(a, 0, b, r, h, c)
  }
  const hedge = (a, b, v, h) => {
    // Crop the foliage atlas at the crown to make short, dense shrubs.
    for (let u = a; u <= b; u += h * 1.12) {
      const k = h * (1 + 0.11 * sin(u * 37))
      const point = (s, y) => at(u + s * k * 0.71, v + s * 0.32 * cos(u), y * k)
      uvQuad(
        leaves,
        point(-1, 0),
        point(1, 0),
        point(1, 1),
        point(-1, 1),
        0xa99e7a,
        0.004,
        0.29,
        0.492,
        0.692
      )
    }
  }
  const lamp = (u, v, h) => {
    rod(u, v, 0.086, h, 0x696661)
    const point = (i, side) => at(u + side * 0.068, v + 2.92 * (1 - cos(i)), h + 2.1 * sin(i))
    for (let i = 0; i < 6; i++) {
      const a = i * 0.24,
        b = a + 0.24
      solid.quad(point(a, -1), point(a, 1), point(b, 1), point(b, -1), 0x64645f)
    }
    box(u, v + 2.66, 0.36, 0.92, h + 1.91, h + 2.16, 0x7c7368, 0xaba49d)
  }
  if (id === 100) {
    // Low metal shelter and the landscaped edge of the parking lot.
    for (const u of [25, 30, 35]) {
      rod(u, 2.96, 0.063, 3.45, 0x534c44)
      rod(u, 5.85, 0.064, 3.37, 0x534c44)
    }
    box(30, 4.4, 11.8, 3.63, 3.33, 3.52, 0x4d5347, 0x969d85)
    box(29.6, 4.12, 7.9, 0.72, 0, 1.13, 0x3e6952, 0x847e67)
    for (let u = 24.4; u < 36; u += 0.58) screen(u, u + 0.082, 6.24, 3.31, 3.55, 0x959987)
    for (const [a, b] of [
      [36, 42],
      [64, 90],
      [94, 110],
    ]) {
      box((a + b) * 0.5, 4.44, b - a, 1.36, 0, 0.42, 0x947666, 0xcead8b)
      hedge(a + 0.37, b, 4.35, 2.81)
      hedge(a + 1.1, b, 4.82, 1.96)
    }
  } else if (id === 110) {
    // The perimeter wall turns along the service drive. The gap at the
    // lobby and the driveway between the two residential slabs stay clear.
    box(10.4, 2.52, 7.57, 0.37, 0, 2.91, 0x847d71, 0xb3b19c)
    box(10.4, 2.54, 7.69, 0.45, 2.91, 3.12, 0xc3bdae)
    screen(6.63, 14.16, 2.73, 0.22, 1.04, 0x778788)
    screen(6.63, 14.16, 2.73, 2.39, 2.69, 0x645b51)
    for (let u = 6.66; u <= 14.2; u += 0.31) screen(u, u + 0.04, 2.56, 3.12, 3.92, 0x6d6557)
    screen(6.63, 14.16, 2.55, 3.84, 3.94, 0x6d6557)
    hedge(7.2, 13.2, 3.13, 0.83)
  } else if (id === 120 || id === 122) {
    // Low brick piers at Plaza, deep ochre panels at Suites. Both rows
    // stop short of the entrance and follow the arc of Paseo Caroní.
    const plaza = id === 120
    const finish = plaza ? 0x944835 : 0xaf8654,
      v = plaza ? 6.08 : 7.72
    for (const [a, b] of plaza
      ? [
          [-0.41, 22.5],
          [39.4, 70],
        ]
      : [
          [0, 32],
          [47, 82],
        ]) {
      const n = Math.round((b - a) / 5.2),
        step = (b - a) / n
      box((a + b) * 0.5, v, b - a, 0.29, 0, 2.08, plaza ? 0xe5dad0 : 0xdfcfab)
      box((a + b) * 0.5, v, b - a, 0.51, 2.08, 2.28, finish)
      for (let i = 0; i <= n; i++) {
        const u = a + step * i
        box(u, v, plaza ? 0.63 : 0.46, 0.58, 0, 2.44, finish, 0xddd2bd)
        if (plaza && i < n) {
          screen(u + 0.48, u + step - 0.48, v + 0.18, 0.38, 1.88, 0x514a46)
          for (let p = u + 0.58; p < u + step - 0.5; p += 0.26)
            screen(p, p + 0.041, v + 0.2, 0.38, 1.88, 0x998577)
        }
      }
    }
    if (plaza) {
      hedge(2, 20, 6.68, 2.24)
      hedge(42, 52, 6.68, 1.32)
      for (const [s, v] of [
        [9, 27],
        [14, 26],
        [19, 25],
      ])
        hedge(s, s, v, 2.61)
      lamp(52, 8.56, 8.46)
    } else {
      // Pale name panel set between entrance piers.
      box(53.4, v, 12.1, 0.67, 0, 3.46, 0xd3bf96)
      screen(48.29, 58.55, v + 0.36, 1.08, 3.11, 0xe9e1d7)
      const label = districtModels.get(towerBlock(id))?.sign
      if (signs && label !== undefined)
        signFace(
          signs,
          label,
          at(49.03, v + 0.39, 1.67),
          at(57.8, v + 0.39, 1.67),
          at(57.8, v + 0.39, 2.48),
          at(49.03, v + 0.39, 2.48)
        )
      lamp(45.71, 9.12, 10.6)
    }
  } else if (id === 129) {
    // Carrera Nekuima. A pair of amber-painted cantilevers and dark
    // visors. The visible indications are static parts of the street set.
    const amber = 0xc18c35
    // Follow both measured kerbs. At the bend a quarter ring joins
    // the two concrete footpaths without cutting across the lane.
    const paving = 0xc3a789
    box(10.18, 5.77, 29.2, 2.46, 0, 0.11, paving)
    box(10.18, 4.55, 29.2, 0.17, 0.1, 0.18, 0xd09c44)
    box(-5.55, 17.18, 4.41, 18.63, 0, 0.11, paving)
    box(-7.77, 17.18, 0.16, 18.63, 0.1, 0.18, 0xd09c44)
    const arc = (j, r, y) =>
      at(-4.42 - r * sin((j * Math.PI) / 16), 7.87 - r * cos((j * Math.PI) / 16), y)
    for (let i = 0; i < 8; i++) {
      solid.tri(arc(i, 0, 0.11), arc(i, 3.33, 0.11), arc(i + 1, 3.33, 0.11), paving)
      solid.quad(
        arc(i, 3.44, 0.18),
        arc(i + 1, 3.44, 0.18),
        arc(i + 1, 3.26, 0.18),
        arc(i, 3.26, 0.18),
        0xd09c44
      )
      solid.quad(
        arc(i, 3.44, 0.18),
        arc(i + 1, 3.44, 0.18),
        arc(i + 1, 3.44, 0),
        arc(i, 3.44, 0),
        0xaa7936
      )
    }
    box(-3.86, 7.45, 1.12, 0.87, 0, 0.11, paving)
    for (let v = 8.02; v < 26.4; v += 1.94) box(-5.53, v, 4.18, 0.029, 0.11, 0.124, 0x886e5d)
    const u = -5.82,
      v = 17.33
    rod(u, v, 0.13, 6.36, amber)
    rod(u + 0.7, v, 0.069, 6.36, amber)
    for (const y of [1.3, 5.27, 6.24]) box(u + 0.35, v, 0.74, 0.14, y, y + 0.123, amber)
    box(u - 4.24, v, 8.6, 0.21, 5.61, 5.83, amber)
    for (const x of [u - 7.98, u - 3.96]) {
      box(x, v, 0.55, 0.41, 4.39, 5.74, 0x232426)
      for (let i = 0; i < 3; i++) {
        const y = 4.48 + i * 0.42
        screen(x - 0.157, x + 0.157, v + 0.24, y, y + 0.285, [0x458c66, 0x564437, 0x6a392a][i])
        box(x, v + 0.29, 0.43, 0.36, y + 0.289, y + 0.35, 0x2a2826)
      }
    }
    // The bakery is a surveyed retail tenant of the Mediterráneo podium.
    const tenant = retailByBlock.get(towerBlock(id))?.[0]
    if (signs && tenant !== undefined)
      signFace(
        signs,
        tenant,
        at(14.72, 1.26, 2.46),
        at(21.1, 1.26, 2.46),
        at(21.1, 1.26, 3.25),
        at(14.72, 1.26, 3.25)
      )
    box(5.98, 12.23, 6.4, 1.71, 0, 0.52, 0x9f8060, 0x705a43)
    hedge(3.3, 8.61, 12.12, 1.57)
    hedge(3.6, 8.16, 12.44, 1.26)
  } else if (id === 136) {
    // Construction photograph. Galvanised posts and mesh with a dark
    // windscreen, service gates and a clear driveway in the middle.
    for (const [a, b] of [
      [-1, 16],
      [20, 29.6],
    ]) {
      screen(a, b, 7.75, 0, 0.46, 0x888579)
      for (const y of [0.43, 1.84, 2.43]) screen(a, b, 7.76, y, y + 0.083, 0x888e8a)
      for (let u = a; u < b; u += 3.4) rod(u, 7.72, 0.074, 2.57, 0x8a928d)
      for (let u = a + 0.09; u < b - 0.89; u += 0.74) {
        for (const sign of [-1, 1]) {
          const p = sign === 1 ? u : u + 0.81
          solid.quad(
            at(p, 7.7, 0.43),
            at(p + 0.035, 7.7, 0.43),
            at(p + 0.035 + sign * 0.81, 7.7, 2.39),
            at(p + sign * 0.81, 7.7, 2.39),
            0x7a8482
          )
        }
      }
    }
    for (let j = 0; j < 7; j++) {
      const s = 8 + j,
        z = 7.85 + 0.09 * cos(j * 3)
      solid.quad(
        at(s, z, 0.36),
        at(s + 1, z, 0.36),
        at(s + 1, z, 2.17 + 0.12 * sin(j + 1)),
        at(s, z, 2.17 + 0.12 * sin(j)),
        j % 2 ? 0x26383c : 0x30454c
      )
    }
    // Unfinished concrete apron beside Calle 02 and the lateral
    // wall seen behind the mesh. Leave the service opening unobstructed.
    box(29.7, -6.22, 13.8, 29.1, 0, 0.067, 0x9a856c, 0xa7997d)
    box(31.22, -12.14, 0.37, 15.8, 0, 2.3, 0x8a7264)
    box(31.22, -12.14, 0.49, 15.86, 2.3, 2.42, 0xb49980)
    for (let v = -19.9; v < -4.4; v += 2.7) {
      rod(31.22, v, 0.071, 3.25, 0x5f6462)
      box(31.22, v + 1.34, 0.078, 2.68, 3.16, 3.23, 0x646965)
    }
    for (let k = 0; k < 7; k++) {
      const s = 22 + k,
        v = 7.91 + 0.08 * cos(k * 2.9)
      solid.quad(
        at(s, v, 0.38),
        at(s + 1, v, 0.38),
        at(s + 1, v, 2.34),
        at(s, v, 2.34),
        k % 3 ? 0x263938 : 0x32494a
      )
    }
    lamp(15.69, 8.61, 8.3)
    hedge(0.52, 5.33, 8.12, 0.8)
    hedge(10.14, 14, 8.04, 0.76)
  }
}

// Keep attached signs and canopies with the footprint that owns them.
function drawTowerFront(id, ox, oz, solid, leaves, signs) {
  if (towerAprons.has(id)) drawTowerApron(id, ox, oz, solid, leaves, signs)
  const board = towerBoards.get(id)
  if (board && signs) {
    const [x, z, u, v, y, h] = board
    const sign = districtModels.get(towerBlock(id))?.sign
    if (sign !== undefined) {
      const a = x - ox,
        b = z - oz,
        l = u - ox,
        r = v - oz
      signFace(signs, sign, [a, y, b], [l, y, r], [l, y + h, r], [a, y + h, b])
    }
  }
  if (id === 134) {
    // Paths and lamp row at the edge of the palm gardens.
    const pt = (s, d, y = 0.079) => [
      -865.5 - 0.327 * s + 0.945 * d - ox,
      y,
      547 - 0.945 * s - 0.327 * d - oz,
    ]
    solid.quad(pt(0, 3.3), pt(96, 3.3), pt(96, 5.74), pt(0, 5.74), 0xbfa28c)
    for (let s = 0; s < 96; s += 2.4)
      solid.quad(
        pt(s, 3.3, 0.092),
        pt(s + 0.04, 3.3, 0.092),
        pt(s + 0.04, 5.74, 0.092),
        pt(s, 5.74, 0.092),
        0x827467
      )
    for (let s = 6; s < 96; s += 17) {
      const [x, , z] = pt(s, 6.4)
      solid.pole(x, 0, z, 0.093, 3.82, 0xbab5aa)
      solid.pole(x, 3.82, z, 0.24, 0.28, 0xf2e7d0)
      solid.pole(x, 4.1, z, 0.32, 0.088, 0x45443c)
    }
  }
  if (id === 106) {
    // Stone plaza around the steps in front of Provincial.
    const pt = (x, z, y = 0.095) => [
      22.3 - ox + 0.896 * x + 0.444 * z,
      y,
      155.5 - oz + 0.444 * x - 0.896 * z,
    ]
    const slab = (a, b, u, v, c, y) =>
      solid.quad(pt(a, b, y), pt(u, b, y), pt(u, v, y), pt(a, v, y), c)
    // Granite retaining walls along the staircase and the small kiosk
    // with a hipped top. All three sit clear of the pedestrian access.
    const wall = (l, r, d, e, y, h, color, top) => {
      const v = [pt(l, d, y), pt(r, d, y), pt(r, e, y), pt(l, e, y)]
      const q = v.map(([x, , z]) => [x, h, z])
      for (let k = 0; k < 4; k++) solid.quad(v[k], v[(k + 1) % 4], q[(k + 1) % 4], q[k], color)
      solid.quad(...q, top)
    }
    for (const [a, b] of [
      [-2.1, 2.81],
      [10.27, 15.3],
    ]) {
      wall(a, b, 4.16, 5.8, 0.07, 2.04, 0x817166, 0xc1b7aa)
      for (let u = a + 0.15; u < b; u += 1.78) {
        const [x, , z] = pt(u, 5.43)
        solid.pole(x, 2.04, z, 0.04, 1.04, 0x625f55)
      }
      solid.quad(pt(a, 5.43, 3.02), pt(b, 5.43, 3.02), pt(b, 5.43, 3.11), pt(a, 5.43, 3.11), 0x615a56)
    }
    wall(1.26, 3.25, 5.3, 7.51, 0.08, 3.86, 0x9e9483, 0x827869)
    wall(1.21, 3.3, 7.51, 7.64, 3.11, 3.31, 0x315886, 0x95a2b5)
    const rim = [
      pt(1.24, 5.27, 3.86),
      pt(3.27, 5.27, 3.86),
      pt(3.27, 7.54, 3.86),
      pt(1.24, 7.54, 3.86),
    ]
    for (let k = 0; k < 4; k++) solid.tri(rim[k], rim[(k + 1) % 4], pt(2.24, 6.4, 4.49), 0x89867c)
    slab(-4.25, 1.72, 17.5, 13.75, 0xc9b398, 0.126)
    slab(-4.25, 13.6, 17.5, 13.84, 0xdbc39b, 0.173)
    for (let x = -3.67; x < 17.5; x += 1.36) slab(x, 1.72, x + 0.035, 13.58, 0xac937f, 0.139)
    for (let z = 2; z <= 13.56; z += 1.24) slab(-4.24, z, 17.49, z + 0.028, 0xac937f, 0.139)
  }
}
// End points in map metres, sill height and sign height. Use the names
// already in the district atlas, with no extra image loads.
const towerBoards = new Map([
  [104, [-676.8, 168.52, -668.8, 165.64, 3.64, 0.71]],
  [105, [-413.65, 342.65, -410.81, 350.55, 29.65, 1.46]],
  [108, [-339.6, 46.83, -332.9, 44.4, 5.7, 0.64]],
  [123, [-719.6, 183.93, -713.2, 181.65, 2.73, 0.78]],
  [128, [145.1, 224.88, 149.57, 223.34, 4.15, 0.73]],
  [129, [-118.2, 252.71, -112.64, 250.72, 2.36, 0.87]],
  [133, [-365.62, 289.45, -362.96, 296.83, 2.4, 0.84]],
])
// [x,z,height] in metres. Negative height indicates a palm.
const frontageTrees = new Map([
  [
    38,
    [
      [-344, 86.9, 2.1],
      [-352.9, 93.3, 1.6],
      [-353.3, 102.2, 2.3],
    ],
  ],
  [
    75,
    [
      [-742.7, 143.1, 5.6],
      [-744.5, 135.1, 6.4],
      [-734.1, 128.3, 5.1],
      [-731.1, 121, 4.3],
      [-730.8, 115.5, 5.4],
    ],
  ],
  [
    79,
    [
      [155, 113, 10],
      [162, 115, 7],
      [176, 152, 9],
      [206, 104, 6],
      [165.6, 163.2, 8],
      [156.1, 159.1, 4.7],
      [186.6, 166, 5.9],
    ],
  ],
  [
    80,
    [
      [399, 127, 7],
      [426, 128, 9],
      [387, 98, 8],
      [437, 113, 9],
      [436, 107, 6],
      [442, 107, 11],
      [476.4, 151.1, 2.6],
      [458.8, 138.6, 4.7],
      [476.1, 139.6, 3.2],
      [479, 135.3, 2.4],
    ],
  ],
  [
    82,
    [
      [-1280, 524, -8],
      [-1291, 529, 4],
      [-1301, 544, -7],
      [-1303, 549, -8],
      [-1290, 506, -10.2],
      [-1319.8, 536.7, -6.8],
    ],
  ],
  [83, [[-373, 263.2, 4.4]]],
  [84, [[263, -214.2, 2.2]]],
  [
    85,
    [
      [-339, 389, 7],
      [-344, 378, 5],
      [-351, 357, 9],
      [-354, 348, 6],
      [-299.5, 369.2, 3.7],
      [-308.5, 352.7, 4.6],
    ],
  ],
  [
    86,
    [
      [1580.4, -1514.6, 12.4],
      [1569.1, -1552.2, 8.3],
    ],
  ],
  [
    87,
    [
      [-517, 55, -7],
      [-486, 73, -8],
      [-482, 75, 3.8],
    ],
  ],
  [
    88,
    [
      [181.2, -83, 11.2],
      [175.8, -73.3, 5.3],
    ],
  ],
  [96, [[616.9, -835.6, -4.5]]],
  [
    100,
    [
      [256, 100, 6],
      [260, 99, 3],
      [264, 97, 4],
      [280, 92, 4],
      [283, 90, 3],
      [295, 86, 4],
      [277.1, 125.5, 6.3],
      [274.9, 115.3, 5.6],
      [264.7, 122.2, 3.3],
      [283.8, 123.1, 4.3],
    ],
  ],
  [
    101,
    [
      [-149, 204, 7],
      [-145, 211, 3.1],
      [-144, 215, 2.6],
      [-162.3, 215.9, 5.8],
    ],
  ],
  [
    102,
    [
      [44, -162, 10],
      [71, -195, 13],
      [81, -199, 7],
      [80, -171, 8],
      [31.1, -150.7, 7.1],
      [40.6, -159.4, 16.1],
      [41.2, -151.2, 5.8],
      [57.6, -132.8, 7.2],
      [61.6, -126.3, 9.5],
    ],
  ],
  [
    104,
    [
      [-678, 181, 13],
      [-679, 172, 4],
      [-666, 166, 3],
      [-700.7, 178.9, 13.4],
    ],
  ],
  [
    105,
    [
      [-410, 304, 5],
      [-414, 348, 3],
    ],
  ],
  [
    106,
    [
      [49, 161, -8],
      [20, 144, -7],
      [26.8, 129, -7.2],
    ],
  ],
  [
    107,
    [
      [-496, 114, 10],
      [-488, 115, 12],
      [-482, 83, 6],
      [-472, 110, 11],
      [-466, 105, -10],
      [-458, 105, 5],
      [-474.9, 126.5, 7.3],
      [-485.4, 128.9, 4.9],
    ],
  ],
  [
    108,
    [
      [-343, 60, 11],
      [-344, 51, 3],
      [-339.1, 77.3, 15.7],
    ],
  ],
  [
    109,
    [
      [159, 406, 10],
      [156, 414, 14],
      [152, 403, 11],
      [151.3, 372.9, 6.9],
    ],
  ],
  [
    110,
    [
      [425, 158, 7],
      [450, 190, 6.6],
      [436.2, 197.2, 6.2],
      [442.3, 200, 3.9],
    ],
  ],
  [
    120,
    [
      [1080, 75, 3.3],
      [1072, 78, 3.8],
      [1067, 81, 3.2],
      [1043, 89, 6],
      [1035, 92, 6],
      [1023, 97, 5],
      [1069.7, 50.1, 4.9],
      [1060.7, 40.9, 4.9],
      [1051.5, 39.2, 3.8],
      [1036.8, 43.2, 5.8],
    ],
  ],
  [
    121,
    [
      [192, 169, 9],
      [194, 163, 7],
      [209, 164, 8],
      [213, 159, 9],
      [185.6, 185.5, 7.9],
      [193.6, 184.9, 7],
      [205.3, 185.2, 5.2],
    ],
  ],
  [
    122,
    [
      [804, 174, 9],
      [797, 180, 5],
      [768, 192, 7],
      [761, 195, 7],
      [747, 200, 6],
      [770.5, 137.6, 5.5],
      [758.2, 158, 5.8],
      [750.4, 160.8, 6.5],
      [742.8, 150.8, 10],
    ],
  ],
  [
    123,
    [
      [-722, 187, 3.7],
      [-684.5, 186.4, 12.8],
    ],
  ],
  [
    124,
    [
      [-433, 52, 11],
      [-427, 69, 11],
      [-425, 77, 9],
      [-408, 83, -10],
      [-433, 92.1, 11.2],
      [-428, 89.4, 11.8],
      [-420.2, 105.1, -7.4],
      [-403.9, 99.1, 6.6],
    ],
  ],
  [
    125,
    [
      [251, -212, 4],
      [242, -209, 4],
      [192, -231.2, 4.8],
      [181.6, -231.5, 2.3],
    ],
  ],
  [
    126,
    [
      [15, -434, 14],
      [-2, -440, 13],
      [4, -429, 11],
      [-18, -424, 14],
      [-16, -411, 12],
      [-37.8, -477, 8.7],
      [-38.6, -472.7, 8.7],
      [-41.5, -465.5, 7.3],
      [-48.2, -464.5, 8.9],
      [-51.8, -456.7, 9.8],
    ],
  ],
  [
    127,
    [
      [102, 228, 8],
      [117, 212, 7],
      [116, 236, 9],
      [125, 237, 8],
      [100.3, 256.6, 4.9],
      [109.8, 253.5, 6.3],
    ],
  ],
  [
    128,
    [
      [139, 231, 8],
      [150, 189, 7],
      [166.2, 245.6, 3.4],
      [177.5, 218, 4.7],
    ],
  ],
  [
    129,
    [
      [-93, 250, 9],
      [-101, 269.9, 7.7],
    ],
  ],
  [
    130,
    [
      [6, 463, -11],
      [-2, 463, -10],
      [-16, 470, -13],
      [-18, 479, -13],
      [-8.9, 445.4, -6],
      [-25.9, 451.3, -5.9],
    ],
  ],
  [
    131,
    [
      [88, 434, 8],
      [82, 433, 7],
      [73, 444, 9],
      [72, 450, 8],
      [56.4, 401, 4.4],
      [42.4, 416, 4.4],
    ],
  ],
  [
    132,
    [
      [-396, 614, 10],
      [-380, 609, -8],
      [-372, 628, -9],
      [-399.1, 666, 11.6],
      [-365.7, 652.7, -10],
    ],
  ],
  [133, [[-366, 278, 6]]],
  [
    134,
    [
      [-865, 547, -9.1],
      [-868, 538, -8.9],
      [-871, 530, -9.7],
      [-874, 521, -9.15],
      [-877, 512, -10.2],
      [-880, 504, -8.9],
      [-895, 455, -9.8],
      [-885, 488, 12],
      [-892, 470, 14],
      [-898, 449, 10],
    ],
  ],
  [
    135,
    [
      [-1376, 880, -9.2],
      [-1371.6, 877.8, -8.6],
    ],
  ],
  [
    136,
    [
      [-1448, 885, 2.1],
      [-1473, 864, 2.8],
      [-1453, 860, 2],
    ],
  ],
  [144, [[1167.6, -1861.9, 7.8]]],
  [145, [[1671.8, -2035.1, 3.5]]],
  [
    147,
    [
      [1386.7, -2453.5, 7.1],
      [1400.2, -2448.3, 6.2],
    ],
  ],
  [149, [[1270.4, -1345.7, 2.7]]],
  [153, [[1693.2, -2432.1, 3.9]]],
  [159, [[1659.8, -2375.3, 5.9]]],
])
// A tree can be across the road from its landmark. Index by roots so it
// stays visible when the footprint tile streams out. Include neighbouring
// cells for shadows, but only the cell containing the trunk emits geometry.
const treeCells = new Map()
for (const grove of frontageTrees.values())
  for (const tree of grove) {
    const [x, z] = tree,
      key = Math.floor(x / tile) * 10000 + Math.floor(z / tile)
    if (!treeCells.has(key)) treeCells.set(key, [])
    treeCells.get(key).push(tree)
  }
function eachFrontageTree(ox, oz, size, visit) {
  const pad = 28
  for (let i = Math.floor((ox - pad) / tile); i <= Math.floor((ox + size + pad) / tile); i++)
    for (let j = Math.floor((oz - pad) / tile); j <= Math.floor((oz + size + pad) / tile); j++) {
      const grove = treeCells.get(i * 10000 + j)
      if (!grove) continue
      for (const [x, z, h] of grove)
        if (x >= ox - pad && x < ox + size + pad && z >= oz - pad && z < oz + size + pad)
          visit(x, z, Math.abs(h), h < 0)
    }
}
function drawFrontageTrees(c, leaves, ox, oz) {
  eachFrontageTree(ox, oz, tile, (x, z, h, palm) => {
    if (x >= ox && x < ox + tile && z >= oz && z < oz + tile)
      plant(leaves, x - ox, z - oz, h, palm, Math.abs(sin(x + z)) * Math.PI)
    const sx = x + 0.36 * h,
      sz = z - 0.32 * h
    c.moveTo(sx, sz)
    c.ellipse(sx, sz, h * (palm ? 0.276 : 0.398), h * (palm ? 0.19 : 0.31), -0.77, 0, TAU)
    c.moveTo(x, z)
    c.lineTo(x + 0.21, z + 0.17)
    c.lineTo(sx + 0.21, sz + 0.17)
    c.lineTo(sx, sz)
  })
}

;
// Proportions refer to each mapped wall, including setbacks on multi-part towers.
// Repeat UV windows along the whole run. Only the near mesh gets sunshades.
const easternProfiles = new Set([
  51, 56, 58, 71, 83, 84, 86, 88, 94, 96, 98, 113, 114, 140, 142, 143, 144, 145, 146, 147, 149, 151,
  153, 156, 159,
])
function drawProfile(
  id,
  {
    mesh,
    at,
    width: w,
    base: b,
    top: t,
    street,
    panel,
    field,
    ribbon,
    shelf,
    pier,
    ribs,
    bands,
    glass,
    edges,
    middle,
    cap,
  }
) {
  const ivory = 0xeee8da,
    dark = 0x323841,
    cream = 0xdfd2b3,
    stone = 0xb9b3a9,
    red = 0x994734,
    blue = 0x427698,
    h = t - b
  const count = Math.max(1, Math.round(h / 3.22))
  function strip(x, width, c, depth = 0.22) {
    pier(w * x, Math.min(w, width * w), b, t, c, depth)
  }
  function level(c, n, g = dark, ratio = 0.47) {
    bands(c, g, n, ratio, 0.29)
    cap(c)
  }
  function podium(c, roof = ivory, y = 3.25) {
    if (b > 0 || h < y) return
    ribbon(0, y, c, 0.26, 3, Math.ceil(w / 1.7))
    shelf(y, 0.36, 0.84, roof)
    const n = Math.round(w / 5)
    if (n) for (let i = 0; i <= n; i++) pier((w * i) / n, 0.49, 0, y, roof, 0.41)
  }
  function balconies(start, end, c, n = count) {
    if (w < (id === 88 ? 3.6 : 4)) return
    let x = w * start,
      X = w * end
    for (let j = 0; j < n; j++) {
      const low = b + (j * h) / n,
        high = low + h / n
      panel(x, X, low, high - 0.3, dark, 0.13, 3, Math.max(1, Math.round((X - x) / 2)))
      panel(x, X, low, low + 0.78, c, 0.96)
      panel(x, X, low + 0.9, low + 0.99, stone, 0.97)
      if (!street) continue
      mesh.quad(at(x, low), at(X, low), at(X, low, 0.96), at(x, low, 0.96), stone)
      for (const u of [x, X])
        mesh.quad(at(u, low), at(u, low, 0.96), at(u, low + 0.78, 0.96), at(u, low + 0.78), c)
    }
  }
  switch (id) {
    case 51: // Chilemex, angled brick wings and blue strip windows
      field(0xb36a54, 13, Math.ceil(w / 3.4), 4)
      for (let i = 0; i < 4; i++) {
        const y = b + (i * h) / 4
        const bays = Math.max(1, Math.round(w / 4.91))
        for (let j = 0; j < bays; j++) {
          const x = (w * (j + 0.5)) / bays
          panel(
            x - (0.24 * w) / bays,
            x + (0.24 * w) / bays,
            y + (0.09 * h) / 4,
            y + (0.72 * h) / 4,
            0x28444f,
            0.09,
            3,
            2
          )
        }
        shelf(y + (0.74 * h) / 4, (0.25 * h) / 4, 0.46, 0x7e8c81)
      }
      edges(0.71, 0x995841, 0.24)
      break
    case 56:
      field(0xd7b985, 4)
      ribbon(t * 0.6, t, 0x954737, 0.08, 13, Math.ceil(w / 2))
      break
    case 58:
      field(0x6e4836, 2)
      break
    case 71:
      field(0xd1b781, 4)
      ribs(3.4, 0.42, ivory, 0.47)
      shelf(t - 0.82, 0.31, 0.65, ivory)
      break
    case 83:
      glass(b < 1 && t < 10 ? 0x283541 : 0x216492, Math.max(2, count))
      if (w > 6) edges(0.31, ivory, 0.34)
      if (w > 14) {
        strip(0.32, 0.042, ivory)
        strip(0.76, 0.035, stone)
      }
      cap(ivory)
      break
    case 84:
      if (b > 45) {
        field(0x925542, 13)
        shelf(t - 0.27, 0.25, 0.26, 0xab6c50)
        break
      }
      level(0x925748, Math.max(1, Math.round(h / 3.8)), 0x271d22, 0.44)
      if (w > 8) {
        strip(0.28, 0.38, 0x995038, 0.46)
        strip(0.93, 0.09, red, 0.54)
      }
      break
    case 86: {
      if (b === 0) {
        field(0x9e9994)
        ribbon(0, 3.5, 0xb5a690)
        ribbon(5.3, t - 1.2, 0x524d49, 0.08, 3, Math.round(w / 1.28))
        shelf(3.65, 0.27, 0.68, 0x817774)
        shelf(t - 0.31, 0.31, 0.23, 0x58534f)
        break
      }
      // Pink terracotta parapets sit in front of recessed, glazed loggias.
      const main = t > 40,
        cream = main ? 0xd5cdc1 : 0xa69f9b,
        bays = main ? 9 : 8
      field(main ? 0xaca098 : 0x91827e)
      strip(0.087, 0.174, cream, 0.85)
      strip(0.88, 0.24, cream, 0.86)
      // Vents in the short returns on either side of the lift.
      if (street && !main)
        for (let j = 0; j < bays; j++) {
          const y = b + ((j + 0.29) * h) / bays
          panel(0.78 * w, 0.91 * w, y, y + 0.99, 0x48423f, 0.91, 3, 2)
        }
      strip(0.59, 0.105, cream, 0.82)
      balconies(0.174, 0.538, main ? 0x9b5344 : 0x825143, bays)
      const pitch = h / bays
      for (let j = 0; j < bays; j++) {
        const y = b + (j + 0.31) * pitch
        panel(0.65 * w, 0.75 * w, y, y + pitch * 0.39, 0x423c3a, 0.16, 3, 1)
        if (!street) continue
        panel(0.247 * w, 0.438 * w, y - 0.24, y + 0.08, 0x383839, 1.01, 3, 2)
        if (j % 3 !== 1) {
          const x = w * (j % 2 ? 0.29 : 0.46)
          panel(x - 0.49, x + 0.49, y - 0.01, y + 0.59, 0xbabab4, 1.04)
          panel(x - 0.38, x + 0.12, y + 0.06, y + 0.51, 0x534e4a, 1.06)
        }
      }
      ribbon(t - 1.86, t, 0xb1715a, 1.03)
      if (street && main)
        for (let x = 0.36; x < w; x += 0.41) panel(x - 0.04, x + 0.04, t - 1.87, t, 0x823b31, 1.12)
      shelf(t - 0.21, 0.21, 1.15, 0x6b443c)
      break
    }
    case 88: {
      // Latina has two narrow projections flanking a recessed stairwell.
      if (t < 10 || h < 6) {
        field(0xc4b19d)
        ribbon(b + 0.34 * h, b + 0.72 * h, 0x554b44, 0.06, 3, Math.ceil(w / 2))
        break
      }
      const stair = w > 7.2 && w < 7.7
      const bay = w > 3.7 && w < 4.15
      const stories = Math.round(h / 2.62)
      field(stair ? 0xb77654 : bay ? 0x938071 : 0xc1af95)
      if (bay) {
        balconies(0.04, 0.96, 0x998573, stories)
        break
      }
      const step = h / stories
      for (let i = 0; i < stories; i++) {
        const y = b + i * step
        if (stair) {
          panel(w * 0.28, w * 0.72, y + 0.51 * step, y + 0.71 * step, 0x483531, 0.13, 3, 2)
          ribbon(y + 0.18, y + 0.36, 0x865339, 0.25)
        } else {
          const n = Math.max(1, Math.round(w / 4))
          for (let j = 0; j < n; j++) {
            const x = (w * (j + 0.5)) / n
            panel(
              x - (w * 0.24) / n,
              x + (w * 0.24) / n,
              y + step * 0.22,
              y + step * 0.71,
              0x5a4f46,
              0.06,
              3,
              2
            )
          }
        }
      }
      if (w > 1) edges(0.16, 0xd6c2a9, 0.23)
      cap(0x8e7866)
      break
    }
    case 94:
      field(0xe7e9e6, 4)
      ribbon(0, 0.6, 0xb7b2ac)
      ribbon(1, 3.25, 0x848689, 0.13, 3, Math.ceil(w / 2))
      ribs(3.75, 0.95, ivory, 0.25)
      shelf(t - 0.36, 0.31, 0.57, 0xb42d39)
      break
    case 96:
      level(0xd3b092, 11, 0x325461)
      strip(0.25, 0.14, cream)
      strip(0.88, 0.16, cream)
      break
    case 98:
      level(0xd09a68, count, dark, 0.31)
      break
    case 113:
      field(0x96918a, 4)
      ribs(1, 0.31, 0xb3ada1, 0.46)
      ribbon(b, b + Math.min(h, 6.5), 0x6fa038, 0.54)
      break
    case 114:
      glass(0x1c434c, 11)
      for (let i = 0; i <= Math.ceil(w / 6); i++)
        pier((w * i) / Math.ceil(w / 6), 0.88, b, t, 0xacb9bf, 1.2)
      edges(2.3, 0xa6aeb3, 1)
      ribbon(t - 3.2, t, 0x909a9e, 0.8)
      cap(0xc1c4c4, 1.15)
      podium(0x485158, stone, 4.3)
      break
    case 140:
      glass(0x98805c, 5)
      edges(0.36, cream, 0.48)
      podium(dark, 0xaaa694, 4)
      if (w > 12 && w < 36) {
        mesh.tri(at(w * 0.28, t, 0.67), at(w * 0.65, t, 0.67), at(w * 0.47, 6, 0.67), ivory)
        for (let i = 0; i < 4; i++)
          panel(0.46 * w, 0.48 * w, t - 1.4 - i * 1.1, t - 0.9 - i * 1.1, dark, 0.69)
      }
      break
    case 142:
      field(0xb39f80, 4)
      ribbon(3.85, 6.84, 0x3b3c41, 0.08, 3, Math.ceil(w / 3))
      ribs(3.4, 1.9, 0xb5a080)
      cap(stone)
      break
    case 143:
      level(0xdedcbd, 4)
      balconies(0.01, 0.38, 0xafa48c, 4)
      balconies(0.6, 0.99, 0xafa48c, 4)
      middle(w * 0.16, 0xa1a67e, 0.73)
      strip(0.5, 0.034, blue, 0.78)
      podium(dark, ivory)
      break
    case 144:
      level(0xddd3bd, 6, 0x575653)
      for (const x of [0.25, 0.72]) {
        strip(x, 0.11, 0x645f5f)
        for (let i = 0; i < 4; i++)
          panel(w * (x - 0.04), w * (x + 0.04), 5 + i * 3.3, 7 + i * 3.3, 0x33373b, 0.32, 3, 3)
      }
      podium(dark, ivory, 4)
      shelf(t - 0.53, 0.5, 1.22, 0x5c4335)
      break
    case 145:
      field(0x334747, 8, Math.ceil(w / 1.67), 5)
      ribs(6.8, 0.65, 0xd2ccbc, 0.48)
      for (let i = 1; i <= 2; i++) ribbon((i * h) / 3 - 0.34, (i * h) / 3 + 0.33, 0x41494b, 0.24)
      edges(0.49, stone, 0.16)
      cap(0xdcd7c4)
      break
    case 146:
      level(0xb79974, 6, 0x696569, 0.54)
      for (const x of [0.08, 0.39, 0.62, 0.93]) strip(x, 0.077, 0xe1d7c6)
      balconies(0.36, 0.62, 0xadaaa3, 6)
      podium(0x463e3f, 0x8c8983)
      break
    case 147:
      level(0xdcdad1, 9, 0x353c49, 0.6)
      edges(w * 0.24, ivory, 0.4)
      strip(0.38, 0.08, 0x9e5542, 0.64)
      strip(0.66, 0.08, 0x9e5542, 0.64)
      ribbon(t - 0.54, t, red, 0.65)
      break
    case 149:
      level(0xb8b09f, 5, 0x463d42, 0.4)
      ribs(8, 0.71, stone, 0.36)
      strip(0.46, 0.15, 0xa56848, 0.65)
      if (street) for (let i = -3; i < 4; i++) strip(0.46 + i * 0.02, 0.005, 0xc19872, 0.7)
      podium(dark, stone, 3.7)
      break
    case 151:
      level(0xc1ab87, 5, 0x5b5350, 0.39)
      balconies(0.22, 0.39, 0x928b79, 5)
      balconies(0.65, 0.82, 0x928b79, 5)
      for (const x of [0.09, 0.47, 0.9]) strip(x, 0.073, ivory, 0.41)
      podium(0x57433c, 0x7c382d)
      break
    case 153:
      level(0xc7c1a7, 5, 0x524e43, 0.61)
      ribs(5.8, 0.4, 0x8d8878, 0.49)
      edges(2, 0xe9dfc3, 0.55)
      podium(dark, 0xa5a290)
      break
    case 156:
      level(0xe2d7c9, 7, 0x768087, 0.45)
      for (const x of [0.15, 0.38, 0.62, 0.85]) balconies(x - 0.074, x + 0.074, 0xb49b80, 7)
      podium(0x867668, cream, 4.6)
      break
    case 159:
      level(0xb2a474, 7, 0x32383c, 0.61)
      edges(0.78, 0xdac489, 0.45)
      if (w > 10) strip(0.71, 0.17, 0xceba8b, 0.52)
      ribs(2.62, 0.15, 0xa89570, 0.24)
      podium(0x3c4544, 0xaa935f, 4.2)
      break
  }
}

// Use the mapped base rectangle for collision and the commercial podium.
// The upper floors occupy two offset wings in its local coordinate system.
function drawAngi(block, ox, oz, mesh, street, h) {
  const p = block[2],
    x = p[4] - ox,
    z = p[5] - oz
  const w = hyp(p[6] - p[4], p[7] - p[5]),
    depth = hyp(p[2] - p[4], p[3] - p[5])
  const dx = (p[6] - p[4]) / w,
    dz = (p[7] - p[5]) / w
  const at = (u, v, y) => [x + dx * u - dz * v, y, z + dz * u + dx * v]
  const scale = (y) => (street ? y : aerialHeight(y))
  function wing(left, right, back, front, base, top) {
    const corners = [
      [left, front],
      [right, front],
      [right, back],
      [left, back],
    ]
    mesh.quad(...corners.map(([u, v]) => at(u, v, top)), 0x978a80)
    for (let i = 0; i < 4; i++) {
      const [u, v] = corners[i],
        [a, b] = corners[(i + 1) % 4]
      const length = hyp(a - u, b - v),
        l = (a - u) / length,
        r = (b - v) / length
      const edge = (d, y, f = 0) => at(u + l * d - r * f, v + r * d + l * f, y)
      drawElevation(86, mesh, edge, length, base, top, base ? 9 : 3, street)
    }
  }
  const base = scale(9.34)
  wing(0, w, -depth, 0, 0, base)
  wing(0.3, 14.2, -depth + 0.29, -9.8, base, scale(38.64))
  wing(9.3, w - 0.3, -17.6, -0.6, base, h)
  for (const [u, v, y] of [
    [7, -18, scale(38.64)],
    [18, -9, h],
  ]) {
    const [a, , b] = at(u, v, 0)
    prism(mesh, a, b, 10.6, 9.9, y, y + 1.74, 0x393334, 0x625a53, atan2(dz, dx))
  }
}

;
// Edge anchors come from the mapped perimeter. Local +Z points to the sidewalk.
// Each frontage shares the same tile material and lettering sheet as the parks.
function buildFrontages({ site }) {
  // Compressor housings and weathered drain pipes on commercial blocks.
  // These are part of the host building mesh, including the screened fan.
  function condenser(box, x, y, z, c = 0xbab6a9) {
    box(x, z, 1.04, 0.54, y, y + 0.63, c)
    box(x - 0.1, z + 0.29, 0.71, 0.058, y + 0.064, y + 0.56, 0x434a4f)
    for (let j = 0; j < 5; j++)
      box(x - 0.1, z + 0.325, 0.74, 0.046, y + 0.098 + j * 0.1, y + 0.137 + j * 0.1, c)
    box(x + 0.36, z + 0.06, 0.061, 0.06, y - 0.45, y, 0x656461)
  }
  // Slot 9 retains the actual height of each parapet for vertical rain trails.
  function weathered(d, x, z, w, b, t, c, bays) {
    uvQuad(
      d,
      [x - w / 2, b, z],
      [x + w / 2, b, z],
      [x + w / 2, t, z],
      [x - w / 2, t, z],
      c,
      -2304.01,
      0.002,
      -bays + 0.02,
      0.996
    )
  }
  function lintel(box, x, z, w, y, tint) {
    box(x, z, w, 0.39, y, y + 0.19, tint)
    box(x, z - 0.08, w, 0.23, y - 0.079, y, 0x544e4c)
  }
  // Sloping parapet beside the Alta Vista I parking entrance.
  {
    const { d, bar, box, tree, scrub, surface } = site(38, -356, 111, -2.8)
    surface.floor('pavers', -16, 6.28, 82, 4.3, 0.07, 18, 1.1, 0xcbc5b7)
    // A continuous paling fence in front of the sloping brick retaining wall.
    const top = (u) => Math.min(4.42, Math.max(0.25, 1.49 - u * 0.065))
    const sand = 0xd7be94
    for (let i = -12; i < 6; i++) {
      const x = i * 4.16
      box(x, 5.4, 0.11, 0.12, 0.04, 2.63, sand)
      for (let k = 1; k < 24; k++)
        bar([x + (k * 4.16) / 24, 0.28, 5.4], [x + (k * 4.16) / 24, 2.61, 5.4], 0.024, sand)
      for (const h of [0.28, 2.51]) bar([x, h, 5.4], [x + 4.16, h, 5.4], 0.037, sand)
    }
    box(-10, 3.08, 6.4, 1.41, 8.18, 8.62, 0x915d4b)
    box(-10, 3.38, 5.37, 0.16, 8.6, 11, 0xf4f2e7)
    box(-11.96, 3.51, 0.84, 0.03, 8.92, 10.63, 0x40746b)
    for (let i = 0; i < 4; i++)
      box(-9.4, 3.5, 2.72 - i * 0.26, 0.035, 9.22 + i * 0.37, 9.29 + i * 0.37, 0x60777d)
    // Stair landing interrupts the continuous brick parking deck.
    box(-32.2, 2.18, 5.2, 4.61, 4.52, 10.45, 0xb37562)
    box(-32.2, 2.06, 5.16, 4.4, 10.45, 13.92, 0x535052)
    box(-32.2, 2.05, 5.49, 4.68, 13.92, 14.13, 0xb7afa4)
    for (const u of [-34.7, -32.2, -29.7]) box(u, 4.34, 0.1, 0.11, 10, 14.08, 0xddd6c2)
    for (const x of [-28, -19, -10]) {
      d.pole(x, 0, 6.12, 0.062, 10.03, 0x8b8580)
      bar([x, 10, 6.12], [x + 1.14, 10.33, 6.12], 0.055, 0x928c80)
      box(x + 1.26, 6.12, 0.48, 0.21, 10.21, 10.36, 0x574e47)
    }
    for (let j = -12; j < 6; j++) {
      const x = j * 4.16
      const end = x + 4.16
      d.quad([x, 0, 3.3], [end, 0, 3.3], [end, top(end), 3.3], [x, top(x), 3.3], 0xc98973)
      for (const h of [0, 0.37, 0.7])
        bar(
          [x, top(x) + h, 3.31],
          [end, top(end) + h, 3.31],
          h ? 0.038 : 0.105,
          h ? 0x514d4a : 0xbdafa4
        )
      d.pole(x, 0, 3.32, 0.044, top(x) + 0.74, 0x574e46)
      for (let u = 0; u < 4; u++) scrub(x + u, 4.15, 0.47 + 0.2 * sin(x * u), 0x9ca353)
      if (j % 2 === 0) {
        box(x, 6.27, 2.7, 1.46, 0, 0.31, 0xa29587)
        tree(x, 6.24, 4.71 + 0.32 * cos(x))
      }
      box(x, 8.14, 4.15, 0.29, 0, 0.18, j % 2 ? 0xcbad67 : 0x9e9585)
    }
  }
  {
    const { box, scrub, tree, bar } = site(39, -625, 319, 0.344, 103)
    // Dark service gallery and the white roof over the open parking floor.
    box(0, 1.1, 119, 2.86, 3.57, 3.85, 0x726b65)
    for (let j = -7; j <= 7; j++) {
      const x = j * 7.42
      box(x, 1.72, 0.37, 0.52, 0, 3.61, 0xae9e91)
      for (const h of [3.19, 3.32]) bar([x - 3.71, h, 1.78], [x + 3.71, h, 1.78], 0.055, 0x59554d)
      if (j % 3 === 0) tree(x, 3.6, 6.99 + 1.45 * cos(j))
      if (Math.abs(j) > 1 && j % 4 !== 1) tree(x + 2.8, 15.9, 6.1 + 1.34 * sin(j))
      for (let k = 0; k < 4; k++) scrub(x + k * 1.76, 17, 0.81 + 0.3 * sin(j + k))
    }
  }
  {
    const { box, scrub, flat, bar, d, face } = site(45, 178, 289, 1.05)
    // Naraya's low walls wrap the chamfer before the two uphill façades.
    for (const [x, z, tx, tz] of [
      [-0.87, 0.73, -0.754, -0.657],
      [3.56, 0.68, 0.655, -0.756],
    ]) {
      const side = Math.sign(tx)
      const edge = (u, h, v) => [x + tx * u - side * tz * v, h, z + tz * u + side * tx * v]
      const run = 28
      const span = (b, t, depth, c) =>
        d.quad(edge(0, b, depth), edge(run, b, depth), edge(run, t, depth), edge(0, t, depth), c)
      span(3.15, 9.4, 0.13, 0x27282b)
      for (const [bottom, top] of [
        [3.15, 4.33],
        [5.78, 6.86],
        [7.95, 9.39],
      ]) {
        span(bottom, top, 0.48, 0xafada4)
        d.quad(
          edge(0, bottom, 0.48),
          edge(run, bottom, 0.48),
          edge(run, bottom, -4),
          edge(0, bottom, -4),
          0x76716b
        )
        d.quad(
          edge(0, top, 0.48),
          edge(run, top, 0.48),
          edge(run, top, -4),
          edge(0, top, -4),
          0xb4afa7
        )
        for (const u of [0, run])
          d.quad(
            edge(u, bottom, 0.48),
            edge(u, top, 0.48),
            edge(u, top, -4),
            edge(u, bottom, -4),
            0xa39e95
          )
      }
      for (const y of [6.9, 7.15, 9.42]) bar(edge(0, y, 0.53), edge(run, y, 0.53), 0.044, 0x676460)
      for (let i = 0; i <= 6; i++) {
        const u = (i * run) / 6
        bar(edge(u, 0.03, 0.56), edge(u, 9.39, 0.56), 0.126, 0xb7b4ab)
        for (let j = 1; j < 4 && i < 6; j++) {
          const q = u + (j * run) / 24
          bar(edge(q, 4.34, 0.18), edge(q, 5.78, 0.18), 0.035, 0x5c5d5c)
        }
      }
    }
    box(1.32, 0.52, 5.02, 1.23, 3.15, 9.39, 0xb2b0a5)
    for (const [b, t] of [
      [4.33, 5.78],
      [6.86, 7.95],
    ])
      face(1.32, 1.16, 4.84, b, t, 0x242c32)
    for (const x of [-1.17, 3.81]) box(x, 0.96, 0.39, 0.83, 0.08, 9.39, 0xbab7aa)
    for (const x of [-9.55, 12.44]) {
      d.pole(x, 0.08, 3.93, 0.081, 7.25, 0xcca654)
      box(x, 3.94, 0.83, 0.17, 4.24, 7.27, 0x9f3634)
      for (let j = 0; j < 5; j++) face(x, 4.04, 0.52, 4.94 + j * 0.32, 5.02 + j * 0.32, 0xe7d7c8)
    }
    flat(-4.3, 2.83, 23, 5.05, 0.097, 0x988e80)
    for (let j = 0; j < 8; j++) {
      const x = 4.7 - j * 2.44
      box(x, 4.44, 2.38, 0.29, 0, 0.19, j % 3 ? 0xc3a05d : 0x8f8178)
      if (j > 2) scrub(x, 3.06, 0.7 + 0.3 * cos(j))
    }
    for (const x of [-3, 1, 5]) {
      box(x, 4.2, 0.21, 0.24, 0, 1.2, 0xcc8732)
      box(x, 4.2, 0.22, 0.25, 0.83, 1.01, 0xdad1bf)
    }
    for (const x of [-11, -6, -1]) box(x, 2.71, 4.88, 0.43, 0.05, 0.56, 0x9d907b)
  }
  // Tamanaco I and II share a profile but differ at sidewalk level.
  {
    const { box, surface, bar, d } = site(108, -336.45, 45.05, 0.348, 44)
    for (const x of [-7.41, 6.89]) {
      surface.wall('shutter', x, 1.19, 4.3, 0.12, 2.61, 2.65, 1.34, 0xbdb7b3)
      box(x, 1.18, 4.51, 0.54, 2.63, 2.96, 0x746962)
      for (let i = -7; i <= 7; i++)
        bar([x + i * 0.29, 0.09, 1.27], [x + i * 0.29, 2.62, 1.27], 0.017, 0x403f42)
    }
    for (let j = 0; j < 5; j++) {
      const x = j * 4.48 - 8.96
      condenser(box, x, 6.11, 0.78)
      d.pole(x, 0.05, 1.07, 0.047, 8.85, 0xaaa79b)
    }
  }
  {
    const { box, bar, d, tree, scrub } = site(124, -407.1, 70.55, 0.348, 47)
    const sand = 0xe3d3b8
    for (const s of [-1, 1]) {
      const x = s * 6.37
      box(x, 3.17, 8.39, 0.36, 0, 0.49, 0xb38a73)
      for (let j = -4; j <= 4; j++) box(x + j, 3.12, 0.099, 0.14, 0.49, 2.77, sand)
      for (let k = -23; k <= 23; k++)
        bar([x + k * 0.18, 0.48, 3.17], [x + k * 0.18, 2.61, 3.17], 0.024, sand)
      for (const h of [1.78, 2.49]) bar([x - 4.17, h, 3.17], [x + 4.17, h, 3.17], 0.046, sand)
      for (let k = 0; k < 8; k++) scrub(x - 3.5 + k, 2.35, 1.77 + 0.42 * sin(k * 6.8), 0x82914c)
    }
    tree(6.5, 2.61, 8.94, true)
    d.pole(-9.72, 0, 3.73, 0.08, 7.16, 0x898178)
    const arc = (t) => [-8.17 - 1.55 * cos(t), 7.14 + 1.59 * sin(t), 3.73]
    for (let i = 0; i < 8; i++) bar(arc(i * 0.2), arc((i + 1) * 0.2), 0.061, 0x938d80)
    box(-7.91, 3.73, 0.76, 0.27, 8.64, 8.81, 0x56585d)
  }
  {
    const { tree, scrub, flat, d, box } = site(132, -377, 627, 0.345, 47)
    flat(-1, 3.42, 35.5, 3.11, 0.089, 0x898884)
    for (let i = -3; i < 3; i++) flat(3 + 6 * i, 3.42, 0.09, 2.75, 0.102, 0xe5d3b1)
    for (const s of [-1, 1]) {
      tree(16 * s, 2.27, 9.44 + s * 1.29)
      d.pole(16 * s, 0, 4.8, 0.091, 8.89, 0x837c70)
      box(16 * s, 5.31, 0.21, 1.26, 8.86, 8.98, 0x74716f)
      for (let j = 0; j < 6; j++) scrub((6 + j) * s, 1.7, 0.9 + 0.29 * sin(j * 8))
    }
  }
  // Planting strips along the two office complexes.
  for (const [id, x, z, yaw, run, depth] of [
    [100, 279.7, 88, 0.345, 11, 2],
    [80, 429, 107, 1.23, 5, 10.45],
  ]) {
    const { tree, scrub, box } = site(id, x, z, yaw, 64)
    for (let k = -run; k <= run; k++) {
      if (Math.abs(k) < 2) continue
      const u = 3.21 * k
      box(u, depth, 3.12, 1.17, 0, 0.38, 0xafa28a)
      if (k % 2 === 0) tree(u, depth, 7.46 + sin(k * 3.77) * 2.39)
      for (let i = -1; i <= 1; i++) scrub(u + i, depth, 1.78 + cos(i * k) * 0.51, 0x7e924e)
    }
  }
  // Babilonia's external gallery runs across the glass podium.
  {
    const { box, bar, windows, tree, d, surface, scrub } = site(46, 61.95, 253.45, 0.334)
    for (let j = 0; j < 3; j++) {
      const y = 10.89 + 3.43 * j
      box(0, 0.55, 49, 2.01, y, y + 0.38, 0xafa99e)
      windows(0, 0.92, 47, y + 0.42, y + 2.97, 0x535353, 26, 1)
      box(0, 1.44, 49, 0.6, y + 3.08, y + 3.46, 0xbdb4a2)
      for (let u = -6; u <= 6; u++) {
        const x = u * 4
        box(x, 1.23, 0.57, 0.82, y + 0.26, y + 3.2, 0x9c968b)
        bar([x, y + 2.27, 1.48], [x + 1.1, y + 3.08, 1.48], 0.11, 0xc2b8a9)
      }
      for (let k = 0; k < 3; k++)
        bar([-24, y + 0.86 + k * 0.15, 1.79], [24, y + 0.86 + k * 0.15, 1.79], 0.04, 0x68615b)
    }
    box(0, 1.7, 40, 3.8, 3.3, 3.78, 0xb7a697)
    for (let j = -3; j <= 3; j++) d.pole(j * 6, 0, 4, 0.29, 3.54, 0xd5c8b2)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.8
      if (i % 2) condenser(box, x, 12.48, 1.87)
      for (let j = 0; j < 3; j++) {
        const y = 11.2 + j * 3.43
        box(x, 1.92, 0.13, 1.07, y - 0.24, y + 0.15, 0x443b32)
        box(x, 1.99, 0.12, 0.13, y, y + 2.79, 0x897865)
      }
      box(x, 5.17, 4.72, 0.81, 0.04, 0.41, 0xa2988b)
      for (let k = -1; k <= 1; k++) tree(x + 1.34 * k, 5.18, 1.47 + 0.36 * sin(k + i))
    }
    // Guard booth and planted stone plinth next to the access.
    for (const x of [12.6, 17.8]) box(x, 4.81, 0.76, 3.55, 0, 3.78, 0xd0c4b4)
    box(15.2, 5.38, 6, 0.47, 0, 1.19, 0xcfc5af)
    windows(15.2, 5.65, 4.52, 1.16, 3.52, 0x323a3f, 4, 1)
    box(15.2, 4.63, 7.44, 4.73, 3.49, 4.63, 0xb6ab9a)
    surface.wall('concrete', 15.2, 7.01, 7.43, 3.51, 4.63, 3.7, 0.6, 0xb8ad9d)
    box(14.44, 7.7, 8.8, 1.33, 0, 0.43, 0xa89881)
    surface.wall('rubble', 14.44, 8.38, 8.79, 0.06, 0.42, 3.6, 0.28)
    for (let k = 0; k < 15; k++) scrub(10.67 + k * 0.53, 7.7, 1.03 + sin(k * 9.2) * 0.23, 0x95a05c)
    for (let j = 0; j < 3; j++) {
      const y = 10.89 + 3.43 * j
      box(0, 1.71, 49, 1.07, y, y + 0.17, 0x726656)
      for (let k = -5; k <= 5; k++) {
        const x = 4 * k
        box(x, 2, 1.74, 1.04, y, y + 0.24, 0xc9baa8)
        bar([x - 0.82, y, 2.33], [x, y - 0.61, 1.88], 0.081, 0x594d47)
        bar([x + 0.82, y, 2.33], [x, y - 0.61, 1.88], 0.081, 0x594d47)
      }
    }
    tree(10.26, 8.17, 25.7, true)
  }
  const paper = 0xf1eadc,
    steel = 0x697579,
    ink = 0x242831,
    stone = 0xb6aba0
  function railing({ d, bar }, z, w, h, color, gap = 0) {
    for (let i = -w; i <= w; i += 0.22) if (Math.abs(i) > gap) d.pole(i, 0, z, 0.024, h, color)
    for (const side of [-1, 1])
      for (const y of [0.25, h - 0.11]) bar([side * gap, y, z], [side * w, y, z], 0.044, color)
  }
  // The emergency canopy sits on the short southeast return of Clínica Chilemex.
  {
    const { box, windows, flat, label, tree, surface, scrub, d } = site(96, 614, -839, -0.746, 58)
    const sand = 0xe8c9aa
    flat(0, 6, 24, 14, 0.072, 0xbcb6ac)
    box(0, 0.4, 20, 1.5, 0, 8, sand)
    windows(0.13, 1.24, 4, 0.05, 3.4, ink, 3, 1)
    for (let j = 0; j < 18; j++)
      box(1, 5.33, 8.21, 0.04, 3.41 + j * 0.114, 3.425 + j * 0.114, 0xad7959)
    windows(-4, 1.23, 8, 0.4, 3.4, 0x49605b, 5, 1)
    box(1, 2.99, 8.2, 4.66, 3.4, 5.48, 0xcaa282)
    box(-2.64, 4.74, 0.61, 0.78, 0, 3.44, sand)
    surface.wall('ceramic', -2.64, 5.15, 0.62, 0.06, 3.41, 0.48, 2.3, 0xffe3c9)
    for (const x of [-2.41, 0, 2.41]) {
      box(x, 1.34, 0.24, 0.22, 0, 3.45, 0xcb9872)
      box(x, 1.34, 2.36, 0.23, 2.62, 2.79, sand)
    }
    box(7.86, 1.88, 5.52, 3.87, 8.62, 8.87, 0x4f6843)
    for (let j = 0; j < 13; j++) box(5.2 + j * 0.447, 2.52, 0.053, 2.95, 8.45, 8.62, 0x96af70)
    box(-4.43, 5.49, 4.34, 1.01, 0, 0.51, 0xe6d8ba)
    for (let i = 0; i < 10; i++) scrub(-6.48 + i * 0.43, 5.54, 0.86 + 0.08 * cos(i), 0xbec674)
    box(4, 5, 1.5, 1.65, 0, 3.6, sand)
    for (const [x, z, w, b, t] of [
      [1, 5.331, 8.2, 3.41, 5.48],
      [4, 5.84, 1.51, 0, 3.64],
      [0, 1.21, 20, 3.42, 7.99],
    ]) {
      surface.wall('ceramic', x, z, w, b, t, w / 2.1, (t - b) / 1.64, 0xeec9aa)
    }
    surface.floor('pavers', 0, 6, 20, 10, 0.075, 5, 2.5)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++)
        scrub(s * (4.66 + i * 0.46), 5.47, 0.92 + 0.35 * cos(32 * i), 0xc4d280)
      d.pole(s * 3, 0, 8.9, 0.03, 1.3, 0x565653)
      box(s * 3, 8.9, 0.55, 0.063, 1.14, 1.49, 0xf2d536)
      box(s * 3, 8.9, 0.58, 0.42, 0, 0.083, 0x202327)
    }
    for (let k = 0; k < 10; k++) box(1, 5.36 - k * 0.32, 8, 0.06, 3.31, 3.41, 0xb57c60)
    label('EMERGENCIA', 1, 6.99, 2.24, 5.32, 0.77, null, '#a92730')
    label('CLÍNICA CHILEMEX', 1, 9.42, 0.44, 6.3, 0.92, '#ddbda3', '#406557')
    box(-5, 4.6, 6, 0.66, 0, 0.57, stone)
    for (let i = -7; i <= -4; i++) tree(i, 4.7, 2.55, true)
    tree(7, 5, 4.4, true)
    flat(0, 9, 19, 0.26, 0.081, 0xe8b641)
    // Open end of the ambulance bay, with a green steel return behind it.
    for (let i = 0; i < 3; i++) {
      box(7.42, 1.99, 4.47, 1.61, 2.24 + i * 2.21, 2.47 + i * 2.21, 0x598456)
      windows(7.42, 1.37, 4.25, 2.46 + i * 2.21, 4.36 + i * 2.21, 0x314236, 4, 1)
    }
    for (let x of [5.28, 7.44, 9.56]) box(x, 2.69, 0.25, 0.32, 0.03, 8.91, 0x96ac67)
    for (let i = -5; i <= 5; i++) flat(i, 10, 0.12, 2, 0.083, 0xf9e2aa)
  }
  {
    const { box, label, flat, windows, scrub, face } = site(94, 1335.3, -2703.3, 0.91)
    box(0, 0.15, 24, 1.25, 0, 6, 0xe7e9e6)
    label('Hospital Dr. Américo Babó', 0.75, 4.92, 0.84, 17.4, 1.86, '#efeee8', '#872031')
    label('FMO', -9.6, 4.92, 0.85, 2.65, 1.88, '#efeee8', '#872031')
    box(0, 0.7, 24, 0.37, 3.86, 4, 0x872031)
    for (let i = -3; i <= 3; i++) {
      windows(i * 3.4, 0.82, 1.78, 1.16, 3.33, 0x929997, 2, 1)
      box(i * 3.4, 0.83, 1.94, 0.29, 1.05, 1.15, paper)
      flat(i * 3.4, 6, 0.16, 5, 0.065, 0xf3bc51)
      box(i * 3.4, 0.858, 0.066, 0.04, 1.14, 3.44, paper)
      face(i * 3.4, 0.866, 1.82, 2.98, 3.06, 0xbec5bf)
      for (const side of [-1, 1]) box(i * 3.4 + side * 0.91, 0.83, 0.061, 0.12, 1.07, 3.48, 0xdfddd8)
      if (i % 2 === 0) {
        flat(i * 3.4, 2.47, 1.32, 1, 0.085, 0x665343)
        scrub(i * 3.4, 2.5, 0.97, 0x98b478)
      }
    }
    flat(0, 2.15, 24, 2.6, 0.079, stone)
    box(0, 3.5, 24, 0.2, 0.02, 0.13, 0xf2bf34)
  }
  {
    const { box, face, label, flat, windows, scrub } = site(113, -90.5, 310.8, -0.344, 36)
    box(-1, 0.8, 20, 1.25, 0, 7.9, 0x75b52a)
    flat(0, 3, 22, 4, 0.095, stone)
    for (let j = 0; j < 22; j++) box(3.6 + j * 0.128, 1.81, 0.055, 0.36, 0.48, 6.48, paper)
    for (let i = 0; i < 24; i++)
      scrub(1 + i * 0.31, 6.21, 0.54 + 0.16 * cos(i * 14), i % 2 === 0 ? 0xe379aa : 0x9f708b)
    box(0, 1.88, 22, 0.79, 7.01, 7.55, 0xb4aca1)
    for (const x of [-9, -4.8, -1, 6]) windows(x, 1.51, 3.26, 5.36, 7.35, 0x373940, 1, 1)
    for (const x of [-9, -4, -0.75]) {
      box(x, 1.47, 2.86, 0.17, 0.02, 3.1, paper)
      windows(x, 1.6, 2.61, 0.12, 2.98, 0x344753, 2, 1)
    }
    box(2.3, 1.54, 2.26, 0.19, 0, 3.11, 0xb55137)
    for (const x of [1.58, 2.3, 3.02]) windows(x, 1.66, 0.55, 1.1, 2.86, 0x332c2b, 1, 3)
    face(6.6, 1.57, 4.6, 0.15, 7.9, 0x696e6b)
    for (let j = 0; j < 19; j++) box(4.36 + j * 0.25, 1.65, 0.114, 0.35, 0.12, 7.96, paper)
    label('Sala de Arte', -3.14, 3.8, 1.61, 4.44, 0.82, null)
    label('Sidor', 0.08, 3.8, 1.61, 1.9, 0.82, null, '#b62e37')
    box(-1, 1.4, 21, 0.88, 7.77, 8.52, 0xc6c0b8)
  }
  {
    const { box, face, label, windows, flat, d, surface } = site(56, 1519.85, -2471.65, -2.03, 48)
    box(0, -0.63, 42, 2, 0.08, 6.34, 0xdbc899)
    face(0, 0.42, 42, 3.38, 6.32, 0x351f21)
    for (let i = -65; i <= 65; i++) box(i * 0.31, 0.46, 0.054, 0.23, 3.37, 6.4, 0x9e5341)
    for (let i = 0; i <= 10; i++) box(0, 0.46, 41, 0.18, 3.39 + i * 0.284, 3.46 + i * 0.284, 0x954737)
    box(0, 0.48, 41, 0.65, 6.28, 6.48, 0x686d69)
    flat(0, 5, 35, 11, 0.091, 0xbca587)
    for (let i = -4; i <= 4; i++) flat(i * 3, 5, 0.12, 10, 0.094, 0xeab238)
    box(0, 0.42, 7, 0.58, 0.05, 3.86, 0x853337)
    // Rolled blue shutter and the rust band above the worn threshold.
    surface.wall('shutter', 0, 0.94, 5.52, 0.22, 2.95, 1, 1, 0x81a8d1)
    for (let i = 0; i < 17; i++) {
      const x = -2.57 + i * 0.321
      face(x, 0.961, 0.331, 0.18, 0.47 + 0.09 * sin(i * 2.72), i % 3 ? 0x6c4231 : 0x57362a)
      face(x, 0.977, 0.31, 0.27, 0.33, 0x97705a)
    }
    for (let i = -8; i <= 8; i++)
      for (const y of [3.83, 4.89]) face(i * 0.338, 0.763, 0.14, y, y + 0.041, 0xa63237)
    for (const x of [-2.92, 2.92])
      for (let i = 0; i < 4; i++) face(x, 0.765, 0.06, 3.98 + i * 0.24, 4.1 + i * 0.24, 0xaa383a)
    for (let i = 0; i < 10; i++) {
      const f = i / 10
      box(2.96 + 2 * f, 2.28, 2.59, 0.19, 3.51 + f * 0.21, 3.57 + f * 0.21, 0x595654, 0x716e67, -0.39)
    }
    surface.floor('pavement', 1, 5, 16, 9, 0.08, 4, 3, 0xc5aea2)
    for (const x of [-4.11, -3.64]) d.pole(x, 0, 3.51, 0.022, 1.41, 0x953236)
    box(-3.87, 3.5, 0.81, 0.043, 0.39, 1.57, 0x9f3431)
    label(['SI', 'HAY', 'POLLO'], -3.87, 1, 3.537, 0.75, 1.11, '#f0ef1b', '#312122', '900')
    label('PESCADERÍA', 0, 4.36, 0.73, 6, 1.21, '#d6d3bf', '#4a5359')
    surface.wall('concrete', -5.51, 0.78, 4.08, 0.11, 3.34, 1.81, 1.46, 0xd3c5af)
    face(-5.18, 0.8, 1.07, 1.83, 2.49, ink)
    for (let j = 0; j < 8; j++) face(-5.62 + 0.12 * j, 0.82, 0.036, 1.84, 2.48, 0x625748)
    box(0, 1.51, 6.19, 1.48, 0.15, 0.24, 0x886447)
    for (const x of [-3.12, 3.12]) box(x, 1.22, 0.28, 1.94, 0.06, 0.44, 0xb68a66)
    box(8, 2.4, 8, 4.5, 0, 3.62, 0x335072)
    windows(8, 4.72, 4.39, 0.1, 2.6, 0x1e3441, 7, 1)
    box(8, 3.31, 8.4, 6.4, 3.27, 3.49, 0x555553)
    for (const x of [4, 12]) d.pole(x, 0, 6.2, 0.074, 3.35, ink)
  }
  {
    const { box, flat, label, d, face, bar } = site(58, 781.5, -950.8, Math.PI - 0.493, 25)
    // Reclaimed wood in staggered courses. A single backboard closes
    // the joints. Only the exposed faces need individual colours.
    const wood = [0x5d3525, 0x8b5335, 0x7f4328, 0x995133, 0x874227, 0x573b30, 0xb68050, 0xc79a69]
    box(0, 0.35, 9.6, 0.16, 0.06, 4.12, 0x33221c)
    for (let j = 0; j < 31; j++) {
      const y = 0.13 * j + 0.09
      let n = 0
      for (let x = -4.8; x < 4.79; n++) {
        const k = sin(n * 5.81 + j * 3.42)
        const w = Math.min(4.8 - x, 0.46 + 0.24 * k + 0.16 * cos(j * 2 + n * 0.87))
        const z = 0.457 + 0.012 * k
        face(
          x + w / 2,
          z,
          w - 0.005,
          y,
          y + 0.126,
          wood[Math.abs(Math.floor(137 * sin(j * 28 + n * 11.1))) % 8]
        )
        if ((n + j) % 2 === 0) face(x + w * 0.4, z + 0.003, w * 0.64, y + 0.04, y + 0.045, 0x724329)
        x += w
      }
    }
    label('C I V E T A', -0.25, 2.93, 0.59, 3.96, 1.35, null, '#c09771', '900', true)
    // Pendant bulbs terminate just below the slatted ceiling.
    for (const x of [-2.18, 1.75, 3.22]) {
      const y = 3.27 + 0.12 * sin(x * 2)
      d.pole(x, y, 1.72, 0.008, 3.97 - y, ink)
      d.pole(x, y - 0.06, 1.72, 0.031, 0.069, 0x493320)
      d.pole(x, y - 0.16, 1.72, 0.048, 0.104, 0xfff0b6)
    }
    // Shelving, frames, slatted canopy and table settings.
    for (let n = 0; n < 18; n++) box(-3.6 + n * 0.41, 1.26, 0.24, 2.12, 3.91, 4.04, 0xcea477)
    for (let j = 0; j < 8; j++) box(2.85, 1.43 + j * 0.158, 1.69, 0.1, 3.59, 3.68, 0xa97846)
    for (const x of [-0.54, 1.02, 2.33]) box(x, 0.54, 0.09, 0.16, 0.1, 2.26, 0x48332b)
    for (const y of [0.91, 2.26]) box(0.93, 0.56, 2.99, 0.21, y, y + 0.082, 0x593529)
    for (let n = 0; n < 9; n++) {
      const x = -0.38 + n * 0.15
      box(x, 0.61, 0.072, 0.097, 1.48, 1.71 + cos(n) * 0.067, [0x60362b, 0x513a29, 0x38412f][n % 3])
      face(x, 0.665, 0.064, 1.57, 1.64, 0xeece96)
    }
    bar([-0.6, 1.46, 0.68], [1.07, 1.46, 0.68], 0.027, ink)
    for (let i = -3; i <= 3; i += 2) {
      box(i, 2, 1.34, 0.79, 0.84, 0.92, 0xb27948)
      for (let j = 0; j < 5; j++)
        flat(i, 1.69 + j * 0.154, 1.29, 0.146, 0.928, [0xac734a, 0xda9956, 0xc48548][j % 3])
      for (const side of [-1, 1]) {
        const u = i + 0.38 * side
        d.pole(u, 0.93, 2, 0.127, 0.015, 0xeee1cb)
        d.pole(u, 0.946, 2, 0.1, 0.012, 0xc2ae9d)
        d.pole(u, 0.93, 1.74, 0.041, 0.117, 0xb48454)
        d.pole(u, 1.047, 1.74, 0.042, 0.022, 0xeee4d3)
        flat(u + 0.17 * side, 2, 0.021, 0.227, 0.937, 0xe1d6cc)
      }
      box(i - 0.29, 1.78, 0.143, 0.041, 0.929, 1.16, 0x392d27)
      face(i - 0.29, 1.805, 0.095, 1.025, 1.12, 0xf3ead3)
      face(i - 0.29, 1.812, 0.067, 1.039, 1.11, 0x221f24)
      const x = i + 0.17
      d.pole(x, 0.929, 1.7, 0.049, 0.208, 0x996348)
      box(i, 1.72, 0.14, 0.09, 0.929, 1.12, 0xc9ad91)
      box(i, 1.72, 0.1, 0.061, 1.12, 1.16, 0xf4f0e6)
      for (const x of [-0.58, 0.58])
        for (const z of [-0.32, 0.32]) d.pole(i + x, 0, 2 + z, 0.031, 0.85, ink)
      for (const x of [-0.95, 0.95]) {
        box(i + x, 2, 0.5, 0.55, 0.49, 0.55, ink)
        box(i + x, 2, 0.485, 0.526, 0.55, 0.61, 0x672b23)
        for (const y of [0.79, 0.94, 1.09]) box(i + x * 1.2, 2, 0.04, 0.55, y, y + 0.08, ink)
        for (const z of [-0.23, 0.23]) d.pole(i + x * 1.2, 0, 2 + z, 0.031, 1.16, ink)
      }
    }
    flat(0, 1, 9, 1, 0.096, stone)
  }
  // Coromoto in Los Olivos. Pale masonry around a separate open belfry.
  {
    const a = site(71, 1783, 1303.3, 2.64, 61)
    const { box, flat, d, bar, band, face, windows, tree } = a
    const ochre = 0xd8b476,
      brick = 0xaa7850
    flat(0, 5, 36, 11, 0.101, 0x7b883d)
    flat(0, 5, 6, 11, 0.109, stone)
    box(0, 0.62, 22, 3, 0, 8.2, ochre)
    for (const x of [-9, -6, 6, 9]) windows(x, 2.22, 1.45, 0.68, 6.73, 0x3c4245, 2, 4)
    for (const x of [-10.6, -7.6, -4.5, 4.5, 7.6, 10.6]) box(x, 2.33, 0.38, 0.57, 0, 8, paper)
    for (const y of [7.56, 8.12]) box(0, 2.05, 23, 1.55, y, y + 0.24, paper)
    for (const [r, y, H, c] of [
      [4.7, 0, 7.75, ochre],
      [5.1, 7.6, 8.03, paper],
      [4.84, 8.03, 8.4, ochre],
      [5.05, 8.4, 8.56, paper],
    ])
      band(0, 1, r, y, r, H, c, 28)
    face(0, 5.79, 3.5, 0, 4.75, 0x674231)
    for (let j = -8; j < 8; j++) {
      const y = (i) => 4.75 + Math.sqrt(64 - i * i) * 0.19
      d.quad(
        [j * 0.22, 4.72, 5.8],
        [j * 0.22 + 0.22, 4.72, 5.8],
        [j * 0.22 + 0.22, y(j + 1), 5.8],
        [j * 0.22, y(j), 5.8],
        ink
      )
      bar([j * 0.22, y(j), 5.83], [j * 0.22 + 0.22, y(j + 1), 5.83], 0.072, paper)
    }
    for (const y of [0, 6.4, 13, 19.6]) {
      box(15, 2, 5.15, 5.15, y, y + 0.33, paper)
      box(15, 2, 4.72, 4.72, y + 0.33, y + 6.4, brick)
      for (const sign of [-1, 1]) {
        box(15, 2 + 2.37 * sign, 1.63, 0.07, y + 0.37, y + 5.69, 0x524b42)
        box(15 + 2.36 * sign, 2, 0.07, 1.72, y + 0.37, y + 5.69, 0x524b42)
        for (const r of [-1, 1]) {
          box(15 + r * 2.32, 2 + sign * 2.32, 0.38, 0.38, y, y + 6.42, paper)
          box(15 + r * 0.91, 2 + sign * 2.38, 0.17, 0.15, y + 0.37, y + 5.7, paper)
        }
      }
    }
    for (const r of [-1, 1])
      for (const q of [-1, 1]) box(15 + 2.25 * r, 2 + 2.25 * q, 0.38, 0.38, 26, 28.83, paper)
    box(15, 2, 5.6, 5.6, 25.89, 26.38, paper)
    box(15, 2, 5.8, 5.8, 28.8, 29.15, paper)
    band(15, 2, 3.1, 29.15, 0, 30.5, stone, 8)
    d.pole(15, 30.4, 2, 0.08, 2, ink)
    box(15, 2, 1.24, 0.13, 31.68, 31.83, ink)
    // Ventilated bell screens and stone sills.
    for (const h of [0, 6.4, 13, 19.6]) {
      a.surface.wall('brick', 15, 4.37, 4.57, h + 0.39, h + 6.37, 2.5, 4, 0xb4ab99)
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 18; j++)
          box(15, 2 + sign * 2.48, 1.4, 0.18, h + 0.62 + j * 0.28, h + 0.71 + j * 0.28, 0x998771)
        box(15 + sign * 2.15, 2, 0.23, 5, h + 0.31, h + 6.4, paper)
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) a.scrub(side * (3 + i * 1.93), 8.24, 0.84 + sin(i) * 0.37)
      for (let k = 0; k < 4; k++)
        box(side * (0.11 + 0.43 * k), 5.83, 0.052, 0.15, 0.13, 4.72, 0x442821)
    }
    railing(a, 9.42, 19, 2.5, 0xdbd9d1, 2.3)
    tree(-16, 3, 13)
    tree(21, 4, 12)
  }

  // Place communication masts on the highest *mapped part* of each building.
  // Each lattice is part of its site's static batch and costs no draw per bar.
  function mast(a, x, z, y, h, w = 1.2) {
    const { bar, d } = a
    for (const i of [-1, 1]) {
      const u = x + (i * w) / 2
      bar([u, y, z], [x + i * w * 0.26, y + h, z], 0.066, steel)
      for (let j = 0; j < 7; j++) {
        const v = y + (j * h) / 7
        bar(
          [x + i * w * (0.5 - j * 0.034), v, z],
          [x - i * w * (0.5 - (j + 1) * 0.034), v + h / 7, z],
          0.043,
          stone
        )
      }
      if (h > 7) {
        const m = y + h * 0.67
        for (let j = 0; j < 12; j++) {
          const at = (k) => [
            u + 1.2 * i + 0.85 * cos((k * TAU) / 12),
            m + 0.85 * sin((k * TAU) / 12),
            z + 0.16,
          ]
          d.tri([u + 1.2 * i, m, z], at(j), at(j + 1), paper)
        }
        bar([u, m, z], [u + 1.2 * i, m, z], 0.061, steel)
      }
    }
    d.pole(x, y + h - 0.1, z, 0.053, 2.1, ink)
  }
  {
    const { d, box, face, windows, bar, tree } = site(83, -324, 264, -2.799)
    // The retail plinth projects past the upper floors. Split the dark return
    // at the entrance and span the glass doors with a stepped slab.
    box(0, 1, 37, 4, 0, 6.95, 0x192c36)
    windows(0, 3.12, 36.9, 0.19, 6.79, 0x182f43, 24, 3)
    for (const x of [-17, -8, 1, 9, 17]) box(x, 3.14, 0.39, 0.41, 0, 6.95, 0x848b88)
    box(4, 4.14, 11, 2.62, 5.72, 7.33, 0xbab7ac)
    face(4, 5.47, 10.93, 5.64, 5.84, 0x333531)
    for (const x of [-1.3, 9.3]) box(x, 5.18, 0.51, 0.49, 0, 5.76, 0xb3b5b3)
    for (const x of [0.1, 2, 3.9, 5.8, 7.7]) {
      box(x, 3.47, 0.12, 0.41, 0, 3.87, 0xb8bfc0)
      bar([x + 0.6, 1.05, 3.21], [x + 0.6, 1.67, 3.21], 0.04, 0xd1cebf)
    }
    lintel(box, 4, 3.49, 10.3, 3.83, 0xd6d3c8)
    // Continuous blue arc between the two concrete blades. Only the
    // bearings change across the bays, so reflections turn with the wall.
    const arc = (i, y) => {
      const a = (i / 12 - 0.5) * 1.81
      return [4.1 + 12.4 * sin(a), y, -12.84 + 12.4 * cos(a)]
    }
    for (let i = 0; i < 12; i++) {
      uvQuad(
        d,
        arc(i, 7),
        arc(i + 1, 7),
        arc(i + 1, 36.41),
        arc(i, 36.41),
        i === 7 ? 0x123046 : 0x12618b,
        -768.01,
        0.01,
        -0.98,
        10.98
      )
      d.quad(arc(i, 36.41), arc(i + 1, 36.41), arc(i + 1, 38.95), arc(i, 38.95), 0xc2bfaf)
      d.tri(arc(i, 38.95), arc(i + 1, 38.95), [4.1, 38.95, -12.84], 0xbeb9ae)
      if (i > 0 && i < 12) bar(arc(i, 7), arc(i, 36.41), 0.042, 0x385465)
    }
    box(-5.9, -4.63, 3.28, 3.96, 7, 38.14, 0xbfbcb1)
    box(14.26, -3.93, 2.29, 4.37, 7, 37, 0xbdb9ad)
    box(-10, -6.83, 6.64, 5.57, 7, 38.84, 0x234f67)
    windows(-10, -3.99, 6.56, 7, 38.72, 0x155782, 5, 11)
    face(-11.71, -3.92, 0.93, 7, 34.11, 0x18354c)
    box(-13.47, -4.69, 1.17, 1.73, 7, 35.25, 0xc3bdae)
    // Paired circular openings in the raised parapet.
    for (const i of [2, 3, 9, 10]) {
      const [x, y, z] = arc(i, 37.64),
        a = (i / 12 - 0.5) * 1.81
      const edge = (j) => [
        x + 0.56 * cos((j * TAU) / 14) * cos(a),
        y + 0.56 * sin((j * TAU) / 14),
        z + 0.045 - 0.56 * cos((j * TAU) / 14) * sin(a),
      ]
      for (let j = 0; j < 14; j++) d.tri([x, y, z + 0.045], edge(j), edge(j + 1), 0x235675)
    }
    windows(4.1, -0.34, 8.01, 37.09, 38.02, 0x334c5c, 9, 1)
    tree(-18, 6, 8)
    tree(17, 5, 6)
  }
  {
    const a = site(84, 295, -190, -1.22, 78)
    for (const s of [-1, 1]) {
      const depth = s < 0 ? 5.6 : 17
      for (let k = 0; k < 4; k++) {
        const h = 23.51 + k * 3.73
        a.box(7.5 * s, depth, 7.26, 3.35, h, h + 0.51, 0x8f473c)
        a.box(7.5 * s, depth + 1.5, 7.2, 0.52, h + 0.41, h + 1.29, 0xa45a44)
        a.windows(7.5 * s, depth + 0.42, 6.68, h + 1.36, h + 3.07, 0x3c3439, 5, 1)
      }
      a.box(4.03 * s, 5.18, 0.44, 1, 48, 53.81, 0xb97758)
    }
    a.surface.wall('brick', 2.41, 6.1, 24.64, 38, 45.34, 14, 5, 0xe4beab)
    a.surface.wall('brick', 0.01, 5.14, 9.65, 45.35, 53.8, 7, 6, 0xc6a797)
    mast(a, 0, 0, 53.8, 14, 2.1)
    for (let j = -3; j <= 3; j++) a.d.pole(j, 53.7, j % 3, 0.13, 4.83 + (j % 2) * 2.45, 0xcdbfb3)
    for (const x of [-3, 2.8]) {
      mast(a, x, 0.9, 53.8, 9, 1.25)
      a.d.pole(x, 53.8, 2, 0.12, 3.8, paper)
    }
    // Lettering wraps the upper cube, including the face seen from the west.
    a.label(
      'movistar',
      -0.18,
      52.14,
      5.34,
      8.6,
      1.67,
      null,
      '#f3f5dc',
      'bold',
      false,
      false,
      0,
      -5.18
    )
    for (const x of [-3.4, -1.1, 0.88, 3.1]) {
      a.d.pole(x, 53.75, 3.05, 0.088, 6.4, steel)
      a.box(x, 3.05, 0.52, 0.42, 55.25, 58.65, 0xd2c9b7)
      a.box(x, 3.1, 0.59, 0.45, 56.2, 56.32, 0x5e6362)
    }
  }
  {
    const a = site(88, 159, -143, 0.34, 105)
    mast(a, 0, 0, 60, 8, 0.75)
    // Twin yellow supports and slack overhead cables along the frontage.
    for (const x of [-16, 6]) {
      a.d.pole(x, 0, 82, 0.136, 16, 0x997239)
      a.box(x, 82, 0.29, 2.14, 15.34, 15.53, 0x674d35)
    }
    for (const dz of [-0.88, 0.88]) {
      const cable = (u) => [u, 15.6 - 1.26 * (1 - ((u + 5) / 11) ** 2), 82 + dz]
      for (let i = -16; i < 6; i += 2) a.bar(cable(i), cable(i + 2), 0.023, 0x363335)
    }
    // External split units sit below alternate balcony windows.
    for (const x of [-6.05, 5.29])
      for (let j = 0; j < 17; j += 2) condenser(a.box, x, 7.52 + j * 2.61, 5.55)
    a.box(-4.8, 2.7, 6.1, 4, 57.23, 59.4, 0xd9cfc0)
    a.box(-4.8, 2.7, 6.6, 4.41, 59.36, 59.65, 0x514e52)
    for (let k = -2; k <= 2; k++) {
      a.box(k * 2, 1.21, 1.62, 1.94, 58.7, 60.17, 0x8b776a)
      a.d.pole(k * 2, 60.08, 1.2, 0.054, k ? 2.16 : 4.94, paper)
    }
    for (let s of [-1, 1]) {
      a.d.pole(13 * s, 0, 23, 0.15, 13, steel)
      for (let j = 0; j < 9; j++) a.scrub(s * (2 + j * 1.4), 21, 0.91 + 0.33 * cos(j))
    }
    a.box(-4, 1, 4.6, 4.2, 56.4, 60.9, stone)
    for (let i = 0; i < 4; i++) a.tree(i * 6 - 8, 21, 6 + (i % 2) * 3, i === 2)
  }
  {
    const a = site(98, 364, -226, -2.793, 105)
    mast(a, 0, 0, 29, 11, 1.6)
    a.band(0, 52, 11.6, 0.15, 11.6, 0.79, paper, 32)
    a.band(0, 52, 11.6, 0.79, 10.8, 0.81, stone, 32)
    a.band(0, 52, 10.8, 0.8, 0, 0.79, 0x407fa3, 32)
    const { box, d, flat, face } = a
    a.surface.floor('pavers', 0, 42, 49, 35, 0.105, 14, 11, 0xb27262)
    for (let i = -2; i <= 2; i++) {
      a.d.pole(i * 3, 0.81, 52, 0.081, 0.52, 0x92c2cd)
      a.band(i * 3, 52, 0.25, 1.23, 0.09, 1.95 - 0.21 * Math.abs(i), 0xcceaf3, 8)
    }
    a.tree(8, 44, 13.3)
    a.tree(27, 36, 11)
    flat(0, 42, 49, 35, 0.103, 0x9a5e4f)
    flat(0, 42, 26, 14, 0.106, 0x507ea5)
    flat(0, 41.1, 24, 12, 0.108, 0x889897)
    for (let i = 0; i < 7; i++) {
      const z = 26 + i * 4.2
      d.pole(-28, 0, z, 0.069, 15, 0xc0c0b7)
      box(-28, z, 1, 1, 0.1, 0.55, paper)
      for (let k = 0; k < 3; k++)
        face(
          -26.4,
          z + 0.019 * k,
          3.1,
          14.2 - k * 0.58,
          14.78 - k * 0.58,
          i % 2 ? 0xeae8df : [0xe3bf45, 0x385caa, 0xa53d3c][k]
        )
    }
  }
  {
    const a = site(51, 547.25, -1222.1, 2.91)
    const { box, tree, label, flat } = a
    box(-6, 1.12, 4.5, 3.2, 0, 15.48, 0x9d5843)
    box(-6, 1.12, 4.81, 3.56, 15.48, 15.77, steel)
    label('CHILEMEX', -6, 9.1, 2.76, 1.38, 9, null, '#eae2d9', 'bold', false, true)
    a.surface.wall('brick', -6, 2.732, 4.48, 0.12, 15.44, 3, 12, 0xd1bdb4)
    for (let k = 0; k < 13; k++) {
      const x = -8 + k * 2
      a.scrub(x, 6.3, 0.88 + 0.38 * sin(k), 0x9daa62)
      a.scrub(x + 0.59, 5.63, 0.94 + 0.39 * cos(k), 0x8b9866)
    }
    for (const h of [3.45, 6.92, 10.46]) {
      box(4.42, 0.5, 15.9, 0.35, h - 0.62, h + 0.15, 0x909687)
      for (let x = -2.51; x < 12; x += 1.24) a.face(x, 0.69, 0.023, h - 0.61, h + 0.12, 0x49514b)
    }
    for (const [left, right] of [
      [-14, -8.3],
      [-3.2, 5.4],
      [10.5, 21.1],
    ]) {
      const mid = (left + right) / 2
      box(mid, 3.08, right - left, 0.31, 0.03, 0.4, 0x8e8577)
      for (const y of [0.46, 1.94]) box(mid, 3.08, right - left, 0.074, y, y + 0.09, 0x364843)
      for (let u = left; u <= right; u += 0.22) a.face(u, 3.11, 0.044, 0.46, 2.21, 0x263734)
    }
    for (const x of [-8.49, 2.4, 12.83]) {
      a.d.pole(x, 0, 5, 0.06, 5.1, 0x685c57)
      for (const s of [-1, 1]) {
        a.bar([x, 4.61, 5], [x + 0.78 * s, 5.64, 5], 0.036, 0x565857)
        box(x + 0.85 * s, 5, 0.62, 0.21, 5.57, 5.72, 0x524f4d)
      }
    }
    // Rosettes of pointed leaves between the palms and the street.
    for (const x of [-5.61, 0.43, 3.04, 8.18, 9.52, 14.07]) {
      for (let i = 0; i < 28; i++) {
        const angle = i * 2.4,
          l = 0.41 + 0.023 * i
        const base = [x, 0.11, 7.01]
        const tip = [x + cos(angle) * l, 1.41 - i * 0.029, 7.01 + sin(angle) * l]
        const edge = (s) => [
          x + cos(angle) * l * 0.41 + 0.098 * s * sin(angle),
          0.37,
          7.01 + sin(angle) * l * 0.41 - 0.098 * s * cos(angle),
        ]
        a.d.tri(base, edge(1), tip, 0x6e7e3e)
        a.d.tri(base, tip, edge(-1), 0x939952)
      }
    }
    flat(5, 4.2, 30, 5.4, 0.087, 0x687039)
    for (const x of [3, 11, 16]) tree(x, 3.8, x === 3 ? 7.4 : 6.5, true)
    for (let j = -5; j <= 7; j++) tree(j * 2, 6.6, 1.25 + (j % 3) * 0.23, true)
  }
  {
    const { box, face, label, windows, flat, tree } = site(86, 1613.6, -1561.25, -0.17, 67)
    box(0, 1, 33, 7, 0, 9.34, 0x969795)
    box(-11.8, 2.7, 8, 4.6, 7, 13.63, 0xaaaba8)
    for (const y of [4.64, 8.89, 13.52])
      box(y > 10 ? -11.8 : 0, 2.6, y > 10 ? 9 : 34, 5.2, y, y + 0.3, ink)
    for (const x of [-11, -3, 5, 13]) {
      windows(x, 4.56, 6.6, 5.1, 8.49, 0x383737, 5, 1)
      windows(x, 4.57, 6.6, 0.39, 3.72, 0x564e49, 6, 1)
    }
    box(-8, 4.8, 4.76, 1.3, 0, 10.4, steel)
    label('CENTRO', -8, 4.1, 5.48, 4, 0.93, null)
    label('COMERCIAL', -8, 3.13, 5.48, 4, 0.82, null)
    label('ANGI', -8, 2.19, 5.48, 4, 0.97, null)
    for (let i = 0; i < 5; i++) {
      const x = i * 1.4 + 1
      face(x, 5.24, 1.12, 4.4, 10.77, 0xab6d56)
      box(x + 0.59, 5.18, 0.1, 0.48, 4.4, 10.77, stone)
    }
    flat(0, 8, 35, 8, 0.084, 0xa09993)
    // Enclosed office and shaded roof terrace at the corner.
    box(-11.8, 2.7, 8.1, 4.64, 13.81, 15.62, 0x393838)
    box(-11.8, 2.7, 8.69, 5.11, 15.61, 15.83, 0xe0ded4)
    box(-15.94, -3.6, 1.54, 14.45, 3.53, 3.87, 0xd4d1ca)
    for (const z of [-8.42, -5.43, -2.44]) {
      box(-15.91, z, 0.21, 2.22, 0.88, 2.58, 0x423f40)
      box(-16, z, 0.14, 0.08, 0.88, 2.58, 0x948a82)
    }
    windows(-11.75, 5.06, 6.7, 10.38, 12.45, 0x534e4b, 5, 1)
    box(-0.4, 6.44, 6.8, 3.96, 3.64, 3.91, 0xdbd4cb)
    box(-0.4, 8.35, 6.87, 0.15, 3.55, 3.68, 0x554943)
    for (let i = 0; i < 10; i++) box(-0.24 + i * 0.87, 5.42, 0.18, 0.77, 3.94, 11.1, 0x96513a)
    tree(17, 7, 11)
  }
  {
    const { d, box, face, label, windows, flat, scrub, tree } = site(114, -5073, 2151.35, 0.354, 86)
    // Two shallow folded wings frame the deeper central portal.
    for (let j = -1; j <= 1; j++) {
      const x = j * 14,
        z = j ? 3.35 : 5.1,
        top = j ? 35 : 37.1
      box(x, z / 2, 14, z, 0, top, 0x899297)
      windows(x, z + 0.067, 10.72, 0.72, top - 3.08, 0x0b3136, 6, 10)
      for (const s of [-1, 1]) {
        const u = x + s * 5.72
        box(u, z, 2.45, 3.51, 0, top, 0x829397)
        uvQuad(
          d,
          [u - 1.23, 0.12, z + 1.78],
          [u + 1.23, 0.12, z + 1.78],
          [u + 1.23, top, z + 1.78],
          [u - 1.23, top, z + 1.78],
          j ? 0x8b9597 : 0xb0bbbe,
          -2560.01,
          0,
          -0.98,
          1
        )
        box(u, z + 2.11, 0.56, 0.51, 0.08, 0.32, 0x5399b3)
        if (j === 0) box(u + s * 1.15, z + 0.18, 0.18, 3.4, 0.15, top, 0x535f63)
      }
      face(x, z + 1.796, 14, top - 3.27, top, 0x939b9f)
      box(x, z + 0.24, 14, 3.19, top - 0.17, top + 0.08, 0xbccbcf)
      for (let i = -4; i <= 4; i++) face(x + i * 1.55, z + 1.808, 0.03, top - 3.24, top, 0x606c73)
    }
    flat(0, 8, 46, 12, 0.09, 0x6e6b63)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.66
      lintel(box, x, 5.22, 4.6, 3.19, 0x586162)
      box(x, 5.23, 0.72, 1.43, 0.03, 3.28, 0xb3b7b1)
      if (i) {
        box(x, 7.42, 4.21, 2.43, 0, 0.59, 0x686c63)
        for (let k = 0; k < 4; k++) scrub(x - 1.6 + k, 7.48, 1.37 + 0.24 * cos(k))
        if (i % 2) tree(x, 7.55, 5.58, true)
      }
    }
    label('ROSA  ✽  BELA', 0, 35.4, 6.95, 12, 1.91, null, '#e8f3ed')
  }

  {
    const { box, label, windows, face, flat, d, bar } = site(140, 1920.5, -2066.05, -0.524)
    box(0, 1, 39, 2, 0.04, 4.38, 0x77746b)
    box(-9.7, 1.5, 13.4, 3.85, 4.35, 19.3, 0x977c52)
    for (let i = 0; i < 6; i++) {
      const y = 4.51 + i * 2.44,
        z = 3.86 + i * 0.46
      const q = (x, v, r) => [x, v, r]
      uvQuad(
        d,
        q(-16.3, y, z),
        q(-4.7, y, z),
        q(-4.7, y + 2.44, z + 0.46),
        q(-16.3, y + 2.44, z + 0.46),
        i % 2 ? 0x896645 : 0x9d7d52,
        -768.01,
        0.01,
        -5.98,
        1.98
      )
      for (const x of [-16.3, -4.7])
        d.quad(q(x, y, 3.42), q(x, y, z), q(x, y + 2.44, z + 0.46), q(x, y + 2.44, 3.42), 0x67573d)
      for (let j = 0; j < 7; j++)
        bar([-16.3 + j * 1.91, y, z + 0.02], [-16.3 + j * 1.91, y + 2.44, z + 0.48], 0.027, 0xbdb098)
      bar([-16.3, y, z + 0.024], [-4.7, y, z + 0.024], 0.033, 0x4e453d)
    }
    // Landings and stringers tie each flight back to the frame.
    for (const x of [12.35, 17.65]) box(x, 4.22, 0.33, 0.36, 4.16, 17.89, 0x645e53)
    for (let i = 0; i <= 4; i++) {
      const h = 6.94 + i * 2.68,
        x = i % 2 ? 13 : 17,
        end = i % 2 ? 17 : 13
      box(x, 2.89, 2.27, 5.61, h, h + 0.28, 0x777162)
      for (const y of [h + 0.81, h + 1.22]) bar([x - 1.13, y, 5.61], [x + 1.13, y, 5.61], 0.043, ink)
      for (const u of [-1, 0, 1]) bar([x + u, h + 0.27, 5.61], [x + u, h + 1.23, 5.61], 0.046, ink)
      if (i === 4) break
      for (const z of [3.27, 5.12]) bar([x, h + 0.02, z], [end, h + 2.7, z], 0.169, 0x756f5c)
      for (const y of [0.72, 1.22]) bar([x, h + y, 5.11], [end, h + 2.68 + y, 5.11], 0.047, ink)
      for (let j = 0; j < 12; j++) {
        const u = x + ((end - x) * j) / 12,
          y = h + (j * 2.68) / 12
        box(u, 4.18, 0.451, 1.91, y - 0.064, y + 0.216, 0x746e67)
        if (j % 2 === 0) bar([u, y + 0.14, 5.11], [u, y + 1.24, 5.11], 0.039, ink)
      }
    }
    // The light triangle folds back into the bronze skin at its base.
    d.tri([-4.71, 19.16, 6.67], [1.57, 19.16, 6.67], [-1.52, 4.49, 3.88], 0xd7cec0)
    for (const x of [-4.7, 1.56]) {
      d.quad([x, 19.16, 6.64], [x, 19.16, 1.08], [-1.52, 4.49, 1.08], [-1.52, 4.49, 3.87], 0x806348)
      bar([x, 19.17, 6.67], [-1.52, 4.49, 3.9], 0.05, 0xb29268)
    }
    box(7.3, 0.54, 11.48, 1.91, 4.41, 19.11, 0x8d7758)
    windows(7.3, 1.54, 11.45, 4.41, 19, 0xaf9161, 6, 9)
    for (const x of [1.72, 8.51, 10.07]) {
      box(x, 1.89, 1.04, 0.96, 13.82, 13.95, 0x463422)
      face(x, 1.57, 1.02, 13.97, 14.43, 0x3f3325)
    }
    label('C.C.', -1.55, 16.81, 6.43, 1.84, 0.89, null, '#284263')
    label('D O Ñ A', -1.55, 15.83, 6.21, 3.94, 0.95, null, '#284263')
    label('DELIA', -1.55, 12.04, 5.38, 0.84, 5.72, null, '#284263', 'bold', false, 'stacked', 0.189)
    flat(-10.5, 4.72, 11.6, 4, 19.15, stone)
    windows(-9.7, 3.52, 13.37, 4.54, 19.16, 0x8b724b, 9, 5)
    box(10, 1.5, 8, 3, 4.47, 17.8, 0x847050)
    windows(10, 3.08, 7.98, 4.62, 17.75, 0x967d59, 6, 5)
    for (let i = -3; i <= 3; i++) {
      const x = i * 5.5
      windows(x, 2.14, 5.17, 0.18, 3.66, 0x1a3548, 3, 1)
      box(x, 2.94, 5.46, 1.92, 2.6, 2.9, i > 0 ? 0x3172bc : 0x485d7a)
      face(x, 4.01, 5.47, 2.27, 2.72, 0x365181)
      box(x - 2.7, 2, 0.21, 0.35, 0, 4.4, paper)
    }
    box(0, 3, 34, 2.73, 3.19, 4.39, 0x716a56)
    for (let i = 0; i < 4; i++)
      bar([-16.99, 4.43 + i * 0.21, 4.36], [16.99, 4.43 + i * 0.21, 4.36], 0.032, 0x352f29)
    for (let i = -5; i <= 5; i++) d.pole(i * 3.27, 4.39, 4.36, 0.039, 0.76, 0x433931)
    label('C.C.  DOÑA  DELIA', 2.28, 3.73, 4.43, 12, 1.12, null)
    for (const x of [-12.37, -9.12, -6]) {
      face(x, 4.42, 2.88, 3.27, 4.26, 0xcbbfa9)
      for (const h of [3.69, 3.95]) face(x, 4.45, 2.31, h, h + 0.13, h > 3.79 ? 0x425675 : 0xa26455)
    }
    for (const x of [7, 12, 17]) {
      box(x, 4.12, 4.97, 2.4, 2.78, 3.11, 0x14548b)
      face(x, 5.37, 4.97, 2.36, 2.97, 0x1e5987)
      face(x, 5.39, 4.91, 2.36, 2.42, 0x7cb4da)
    }
    d.pole(-13.7, 0.01, 7.1, 0.113, 14.87, steel)
    for (const h of [10.61, 12.54]) {
      bar([-14.8, h, 7.1], [-12.6, h, 7.1], 0.081, steel)
      for (const x of [-14.6, -12.8]) bar([x - 9, h + 0.27, 9], [x + 31, h + 0.22, 4.4], 0.022, ink)
    }
    flat(0, 3, 42, 6, 0.082, 0xbeb3a1)
  }
  {
    const a = site(142, -5999.5, 2848.5, 2.36)
    const { box, bar, band, d, windows, tree, flat } = a
    const sand = 0xc7af90
    band(0, 0.28, 3.68, 0, 3.68, 10.4, sand)
    band(0, 0.28, 3.79, 10.4, 3.79, 10.78, stone)
    for (let i = 0; i < 5; i++) {
      const r = (j) => 2.65 * cos(j * 0.312),
        y = (j) => 10.78 + 2.4 * sin(j * 0.312)
      band(0, 0.24, r(i), y(i), r(i + 1), y(i + 1), 0xb5c2c5, 14)
    }
    windows(0, 4.04, 3.58, 6.3, 8.82, ink, 3, 1)
    box(0, 5.1, 10.2, 6, 4.21, 4.53, sand)
    windows(0, 4.04, 6.72, 0.2, 3.69, 0x434849, 4, 1)
    for (const s of [-1, 1]) {
      box(s * 4.74, 7.81, 0.54, 0.48, 0, 4.28, stone)
      tree(s * 13, 5, 9, true)
      for (let x = 2; x < 21; x += 6) box(s * x, 11, 0.65, 0.66, 0, 2.72, sand)
    }
    a.surface.floor('pavers', 0, 8.98, 41, 5.6, 0.109, 11, 2, 0xab9e8b)
    for (let k = -10; k <= 10; k++) {
      const x = k * 1.9
      if (Math.abs(k) > 3 && k % 2) a.scrub(x, 10.23, 1.79 + 0.47 * cos(k), 0xa0ac83)
      {
        const y = 5.37 - Math.abs(k) * 0.103
        if (Math.abs(k) < 6) box(x * 0.49, 6.22, 0.93, 4.11, y - 0.41, y, 0x907357)
      }
    }
    railing(a, 11, 22, 2.43, ink, 2)
    for (const s of [-1, 1]) {
      box(12 * s, 11, 19.78, 0.31, 0.05, 0.64, 0x9b8975)
      box(12 * s, 11, 19.78, 0.39, 0.63, 0.74, 0xc4aa88)
      for (let k = 1; k < 8; k++) {
        const x = s * (k * 2.67 + 1.37)
        bar([x, 0.8, 11], [x, 2.56, 11], 0.074, 0x3c3e39)
        bar([x, 2.41, 11], [x + s * 1.99, 0.7, 11], 0.032, 0x505149)
      }
    }
    box(0, 11, 43, 0.52, 0.08, 0.52, stone)
    flat(0, 6, 46, 15, 0.097, 0xadaba4)
    for (const s of [-1, 1]) bar([0, 5.1, 8.14], [s * 5.24, 4.31, 8.14], 0.13, stone)
  }
  {
    const { box, windows, label, d } = site(143, 1514.9, -2257.1, 1.123)
    box(0, 1.32, 3.38, 2.5, 0.03, 15.26, 0x9aab86)
    windows(0.2, 2.62, 0.35, 1.6, 13.7, 0x436475, 1, 5)
    for (const s of [-1, 1]) {
      for (let j = 1; j <= 3; j++) {
        const y = j * 3.33
        box(6.6 * s, 1.46, 8.9, 3.41, y - 0.13, y + 0.93, 0xabaa8c)
        box(6.6 * s, 1.46, 9, 3.46, y - 0.23, y, steel)
        box(6.6 * s, 3.1, 9, 0.15, y + 1.03, y + 1.1, ink)
      }
      box(6.6 * s, 1, 9.3, 3.5, 13.18, 13.7, ink)
    }
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 3; k++) {
        for (let j = 0; j < 9; j++)
          box(6.6 * side - 4 + j, 3.19, 0.047, 0.08, 3.33 * k + 0.93, 3.33 * k + 1.39, steel)
        lintel(box, 6.6 * side, 3.19, 9, k * 3.33 + 1.36, 0x686457)
        if (k !== 2) condenser(box, side * 2.87, 3.33 * k + 0.94, 0.8)
      }
      box(6.61 * side, 1.06, 9.32, 2.89, 2.91, 3.05, 0x5a584d)
    }
    for (const s of [-1, 1]) {
      windows(s * 6.4, 1.27, 8.63, 0.25, 2.44, 0x283d45, 7, 1)
      box(s * 6.4, 2.1, 8.61, 1.93, 2.92, 3.18, 0x6d7972)
      box(s * 6.4, 2.92, 8.61, 0.29, 2.59, 2.96, 0x456c77)
      for (const j of [2.4, 6.3, 10.58]) box(s * j, 2.68, 0.26, 0.33, 0.05, 2.62, 0xbdb591)
      for (let i = 0; i < 3; i++) condenser(box, 1.26 * s, 4.21 + 3.34 * i, 2.83)
    }
    d.pole(0, 15.2, 1, 0.043, 2.4, steel)
    label('ALOHA', -6.5, 2.63, 3.17, 6, 0.81, '#294970')
  }
  {
    const { box, face, windows, tree, d, bar } = site(144, 1148.55, -1854.65, 2.71)
    // Amaral has two deep window recesses between massive concrete blades.
    for (const x of [-5.06, 5.06]) {
      box(x, 1.67, 7.71, 1.92, 5.13, 15.84, 0x514641)
      for (let j = 0; j < 3; j++) {
        const y = 5.31 + j * 3.46
        windows(x, 2.67, 6.82, y + 0.16, y + 2.76, 0x5e5852, 6, 1)
        weathered(d, x, 2.83, 7.09, y + 2.74, y + 3.47, 0xb6a694, 7)
        for (let k = -7; k <= 7; k++) face(x + k * 0.46, 2.89, 0.049, y, y + 1.12, 0xb4a998)
        face(x, 2.9, 7.11, y + 1.09, y + 1.17, 0x817669)
      }
    }
    box(0, 2.6, 2.55, 1.8, 5.23, 16.27, 0xe1d9c7)
    box(0, 2.42, 27.15, 1.89, 15.74, 16.38, 0xd7cdbb)
    for (const x of [-10, 10]) bar([x, 3.8, 2.82], [x, 16.36, 2.82], 0.19, 0x9c9583)
    box(0, -3, 19, 12, 18.85, 19.44, 0x6c4636)
    box(0, -5, 6.88, 6, 19.44, 22.65, 0xc3ac90)
    box(0, -5, 8, 7, 22.62, 22.98, 0x684d3f)
    windows(0, -1.87, 5.72, 20.28, 21.73, ink, 5, 1)
    box(0, 1.17, 31, 2.67, 3.95, 4.88, paper)
    for (const x of [-14, -9, -5, -0.5, 5, 9, 14]) box(x, 2.05, 0.4, 0.4, 0, 4.3, paper)
    for (const x of [-13, -6, -0.45, 6, 13]) box(x, 1.09, 1.27, 2.13, 5, 16.7, paper)
    box(0, 0.57, 27, 1.85, 15.81, 18.8, 0xddd4c5)
    windows(0, 1.67, 25, 16.52, 18.11, 0x525358, 15, 1)
    for (const x of [-9, 9]) {
      box(x, 2.44, 1.59, 0.49, 5, 15.58, 0x3f3a39)
      for (let h = 6; h <= 14; h += 3.53) {
        lintel(box, x, 2.79, 1.8, h, 0xd2bfae)
        condenser(box, x + 0.35, h + 0.22, 2.82)
      }
    }
    for (let k = -2; k <= 2; k++) {
      windows(k * 5.45, 2.3, 4.81, 0.18, 3.16, 0x3b393b, 3, 1)
      box(k * 5.45, 2.58, 4.97, 0.74, 3.24, 3.64, 0x716458)
    }
    tree(12, 5, 12)
  }
  {
    const { box, face, d, bar } = site(145, 1659.3, -2044.7, -0.72)
    for (let k = 0; k < 6; k++) {
      const x = -3 + 3.46 * k
      box(x, 0.61, 3.49, 0.54, 2.36, 2.83, k === 2 || k === 3 ? 0x972b2c : 0xa9a49b)
      face(x, 0.91, 3.4, 0.13, 2.34, 0x283a39)
      box(x - 1.63, 0.93, 0.1, 0.18, 0.11, 2.82, 0x86877a)
    }
    d.pole(-1.47, 0, 4.35, 0.095, 8.91, steel)
    bar([-1.47, 8.76, 4.35], [-1.47, 9.41, 5.46], 0.093, steel)
    box(-1.47, 5.87, 0.39, 0.88, 9.27, 9.46, 0x958d7c)
  }
  {
    const { box, windows, face, bar } = site(146, 1573.85, -1650.85, 2.31)
    for (const s of [-1, 1]) {
      box(7 * s, 1.36, 10, 2.54, 0.03, 18.9, 0xc5a57c)
      box(7 * s, 1.09, 11, 4.57, 18.92, 19.73, ink)
      for (let j = 1; j < 6; j++) {
        const y = 3.07 * j
        windows(6.1 * s, 2.77, 6.17, y + 0.2, y + 2.39, 0x4d5558, 4, 1)
        if ((j + s) % 3 !== 0) condenser(box, 8.57 * s, y + 0.36, 3.04)
        lintel(box, 6.12 * s, 2.82, 6.7, y + 2.35, 0x7a7164)
        for (let i = 0; i < 4; i++)
          face((5.23 + 0.93 * i) * s, 2.79, 0.039, y + 0.2, y + 2.37, 0x7e734f)
        face(10.62 * s, 2.79, 1.17, y + 0.4, y + 2.31, 0x47484e)
        box(4 * s, 2.72, 0.78, 0.54, y, y + 3.09, 0xa19879)
      }
      box(6 * s, 2.4, 12, 1.7, 2.3, 3.29, paper)
    }
    // Security grille and open stair between Budapest’s apartment wings.
    for (const s of [-1, 1]) {
      windows(7 * s, 3.32, 9.6, 0.17, 2.27, 0x434741, 8, 1)
      for (let i = 0; i < 36; i++) {
        const u = (2.34 + i * 0.267) * s
        bar([u, 0.08, 3.51], [u, 2.4, 3.51], 0.021, 0xaca88e)
      }
      for (const y of [0.22, 0.88, 2.22]) box(7 * s, 3.53, 9.42, 0.1, y, y + 0.052, 0xded8c4)
      box(7 * s, 3.55, 9.74, 0.7, 2.27, 2.49, 0xdfd9c0)
      box(2.22 * s, 3.63, 0.28, 0.57, 0, 17.11, 0xd3c5b2)
    }
    for (let j = 0; j < 5; j++) {
      const y = 1.48 + 3.1 * j
      for (let i = 0; i < 10; i++)
        box(-1.6 + i * 0.35, 3.46, 0.35, 0.83, y + i * 0.116, y + 0.17 + i * 0.116, 0xcbbca9)
      for (const r of [0.4, 0.73])
        bar([-1.8, y + r, 3.92], [1.87, y + 1.2 + r, 3.92], 0.042, 0x69615d)
    }
    box(0, 1.21, 4.28, 3.6, 0, 17.3, stone)
    windows(0, 3.13, 3.23, 0.14, 16.98, 0x575553, 2, 6)
    for (let j = 1; j < 6; j++) {
      box(0, 2.91, 5, 1.5, j * 3.1, j * 3.1 + 0.22, stone)
      bar([-2.3, j * 3.1 + 0.66, 3.63], [2.3, j * 3.1 + 1.41, 3.63], 0.08, paper)
    }
  }
  {
    const { box, label, windows, tree } = site(147, 1406.2, -2472, -0.449)
    box(0, 1.52, 27.4, 3.2, 0.04, 29.32, 0xe3dfda)
    for (let i = 0; i < 9; i++) {
      const y = i * 3.22
      windows(0, 3.16, 20.7, y + 0.46, y + 2.65, 0x49505a, 15, 1)
      box(0, 3.29, 21, 0.52, y + 0.12, y + 0.45, stone)
    }
    for (const x of [-4.19, 4.19]) box(x, 3.2, 1.98, 1.9, 0, 32.9, 0xa76955)
    box(0, 3.32, 9.9, 1.66, 31.8, 32.9, 0xa76955)
    for (let k = 1; k < 9; k++) {
      const y = k * 3.22
      lintel(box, 0, 3.7, 6.43, y, 0xb5a99f)
      box(0, 3.83, 6.4, 0.11, y + 0.94, y + 1.04, 0x373639)
      for (let i = -6; i <= 6; i++) box(i * 0.52, 3.87, 0.036, 0.065, y + 0.13, y + 0.95, 0x443d39)
      if (k % 3) condenser(box, -6.18, y + 0.61, 3.02)
    }
    label('Coronado Plaza', 0, 30.39, 4.14, 6.35, 2.72, '#e7e1d8', '#514446')
    tree(-9, 9, 12.7)
    tree(9, 8, 11.5)
  }
  {
    const { box, windows, label, d } = site(151, 1521.25, -1283.45, -2.328)
    for (let j = -2; j <= 2; j++) {
      box(j * 6, 1.14, 5.95, 2.54, 2.46, 3.52, j === 2 ? 0xb5a14b : 0x842d35)
      for (let i = 0; i < 4; i++)
        box(j * 6 + 2.04, 1.18, 0.65, 0.82, 4.42 + 3 * i, 4.98 + 3 * i, steel)
      for (let y = 4.1; y < 15; y += 3.01) {
        box(j * 6 - 2.9, 0.78, 0.88, 1.42, y - 0.81, y + 2.39, 0xbcb6ac)
        windows(j * 6, 1.51, 3.05, y, y + 1.51, 0x6b7376, 3, 1)
      }
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 6
      windows(x, 2.21, 5.7, 0.17, 2.39, 0x252e34, 4, 1)
      box(x, 2.84, 5.91, 1.31, 2.33, 2.46, 0x722734)
      for (let k = 0; k < 4; k++) {
        const y = 3.66 + 3 * k
        if ((k + j) % 2) condenser(box, x + 1.86, y + 0.26, 1.77)
        if (j === 1 || j === -1) {
          box(x, 2.04, 4.19, 1.75, y, y + 0.24, stone)
          box(x, 2.98, 4.17, 0.083, y + 0.94, y + 1.06, ink)
          for (let i = -7; i <= 7; i++)
            box(x + i * 0.28, 2.95, 0.054, 0.065, y + 0.21, y + 1.06, steel)
        }
      }
    }
    weathered(d, 0, 1.5, 30.5, 14.86, 15.82, 0xbfb7ab, 17)
    for (const x of [-12, 0, 12]) {
      for (let k = 0; k < 4; k++) {
        const y = 3.58 + 3.01 * k
        weathered(d, x, 1.67, 5.18, y, y + 0.61, 0xb49273, 3)
        if (k % 2 === 0) condenser(box, x - 1.44, y + 0.54, 1.8)
      }
    }
    label('Edificio París', -3, 3, 2.46, 7.25, 0.93, null, '#f0e5bd')
  }
  {
    const a = site(156, 1300, 1607, 2.095)
    const { box, flat, bar, windows, tree } = a
    box(0, 4.79, 43, 9.78, 0, 5.64, 0xc9b599)
    windows(0, 9.71, 40, 2.12, 4.7, 0x494744, 28, 1)
    for (const x of [-18, -10, 0, 10, 18]) box(x, 9.72, 1.1, 0.39, 0.1, 5.66, 0xe6ddc5)
    for (let i = 0; i < 14; i++) {
      const p = (j) => [3.24 * cos((j * Math.PI) / 14), 21.78 + 3 * sin((j * Math.PI) / 14), 1]
      bar(p(i), p(i + 1), 0.58, 0xbf9f70)
    }
    for (let i = -3; i <= 3; i++) box(i * 6, 1.58, 2, 2.96, 5.6, 21.94, 0xe5dccb)
    for (let k = 0; k < 5; k++) {
      const y = 6 + k * 3.14
      for (const x of [-14.8, -8.87, 8.87, 14.8]) {
        box(x, 2.24, 3.71, 2.38, y - 0.24, y + 0.52, 0xb3a59b)
        a.band(x, 2.66, 1.77, y, 1.77, y + 0.71, 0xcfb49e, 12)
        a.band(x, 2.66, 1.78, y + 0.76, 1.78, y + 0.83, 0x56514e, 12)
        if (k % 2 === 0) condenser(box, x - 1.22, y + 0.85, 1.93)
      }
    }
    for (const s of [-1, 1]) {
      const x = 17.47 * s
      box(x, 9.96, 6.15, 0.38, 0.14, 5.37, 0xa99078)
      windows(x, 10.36, 2.29, 1.78, 4.06, 0x4c5355, 2, 1)
    }
    railing(a, 12, 22, 2.54, 0xc8c9bb, 2.16)
    flat(0, 11, 45, 4, 0.08, stone)
    for (const s of [-1, 1]) tree(17 * s, 11.33, 4, true)
  }

  {
    const { box, windows, face, tree, d, bar } = site(149, 1278.9, -1348.4, -0.705)
    box(0, 1.14, 6, 2.8, 4.6, 20.46, 0x824831)
    for (let i = -11; i <= 11; i++)
      box(0.262 * i, 2.57, 0.098, 0.19, 4.65, 20.48, i % 4 ? 0xd99569 : 0xb7794e)
    lintel(box, 0, 2.56, 37.8, 4.47, 0x564f43)
    for (const x of [-11.23, -3.15, 3.15, 11.23]) {
      box(x, 2.38, 0.46, 1.28, 0.11, 20.94, 0x696444)
      weathered(d, x, 3.035, 0.45, 4.45, 20.94, 0x888161, 1)
    }
    for (const s of [-1, 1]) {
      for (const x of [7.3 * s, 15.2 * s]) {
        box(x, 0.94, 7.69, 2, 4.42, 20.63, 0xaba883)
        for (let j = 0; j < 4; j++) {
          const y = 6.05 + j * 3.83
          const tint = j === 2 ? 0xb3a998 : j === 0 && x > 0 ? 0x643742 : 0x302c37
          weathered(d, x, 1.97, 7.68, y - 1.56, y, 0xbcb998, 4)
          windows(x, 2, 6.98, y, y + 1.96, tint, j === 2 ? 6 : 2, 1)
          for (const yy of [y, y + 1.95]) {
            face(x, 2.06, 7.13, yy, yy + 0.075, 0xc5bfa9)
            face(x, 2.07, 7.13, yy - 0.04, yy, 0x393633)
          }
          for (const u of [-3.52, 0, 3.52]) box(x + u, 2.05, 0.082, 0.109, y, y + 2, 0xcbc8b6)
          for (const h of [-0.77, -0.61]) box(x, 2.01, 0.11, 0.047, y + h, y + h + 0.092, 0x524e47)
          if (j === 3) lintel(box, x, 2.23, 7.49, y + 2.01, 0x4a4236)
        }
        weathered(d, x, 2, 7.68, 19.62, 20.62, 0x9d997d, 4)
        box(x, 1.2, 0.97, 0.97, 0.1, 4.6, stone)
        windows(x, 0.71, 6.59, 0.39, 3.79, 0x242c2e, 3, 1)
      }
    }
    // The mast and palm sit to the left of the ventilation screen.
    d.pole(-9.2, 0, 6.3, 0.19, 23, 0x998d75)
    for (const y of [2.4, 5, 11.5, 17.7]) bar([-9.2, y, 6.3], [-9.2, y + 0.12, 6.3], 0.23, steel)
    tree(-2.6, 4.82, 4.32, true)
  }
  {
    const { box, d, windows, tree, flat } = site(153, 1680.7, -2461.5, -0.443)
    for (let j = 0; j < 4; j++) {
      const y = 4 + j * 3.78
      box(0, 1, 43, 1.9, y + 2.8, y + 3.37, stone)
      for (let i = 0; i < 7; i++) box(i * 5.5 - 16, 1.13, 0.36, 1.9, y, y + 3.78, 0xd7d3bd)
      for (let i = 0; i < 4; i++) box(i * 9 - 14, 1.06, 1.03, 1.35, y + 0.29, y + 0.9, 0x7d7972)
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 6.3 + 1
      box(x, 2.52, 6.18, 1.32, 0.15, 3.11, 0x969892)
      for (let j = 0; j < 9; j++) box(x, 3.24, 6, 0.04, 0.31 + j * 0.32, 0.35 + j * 0.32, 0x5c605e)
      for (let j = 0; j < 4; j++) {
        const y = 4.29 + j * 3.78
        box(x, 2.11, 6.32, 1.27, y + 0.08, y + 0.33, 0x9a9184)
        condenser(box, x + (j % 2 ? 0.82 : -0.44), y + 0.36, 2.38)
      }
    }
    box(-18, 1, 6, 2.42, 0, 20.39, 0xbebbb1)
    for (let i = 0; i < 22; i++) {
      const y = 4.23 + i * 0.73
      weathered(d, -18, 2.23, 5.98, y, y + 0.69, 0xd0cebc, 8)
    }
    for (let j = 0; j < 4; j++) {
      const y = 4.13 + j * 3.78
      weathered(d, 2.12, 1.99, 34.1, y, y + 1.47, 0xb7a088, 6)
      windows(2.12, 1.24, 34.1, y + 1.48, y + 3.03, 0x647369, 24, 1)
      lintel(box, 2.12, 2.16, 34.2, y + 3.08, 0xc3c9bc)
    }
    for (let j = 0; j < 7; j++) box(-15 + j * 5.68, 2.12, 0.3, 0.87, 4.29, 20.39, 0xc2b9a4)
    box(10, 3.49, 14, 2.67, 3.46, 3.77, 0x2e6046)
    box(10, 4.73, 14, 0.24, 3.09, 3.79, 0x256956)
    windows(10, 3.32, 13.5, 0.1, 3.46, 0x233830, 8, 1)
    for (const x of [4, 16]) d.pole(x, 0, 3.87, 0.068, 3.46, 0x296647)
    tree(19, 2, 6)
    flat(0, 3, 46, 6, 0.062, stone)
  }
  {
    const { box, d, face, bar, scrub, label, windows, tree } = site(159, 1681.18, -2372.9, -0.451)
    box(0, -6, 11, 10, 25.5, 28.6, 0xcab17b)
    box(0.5, 1.5, 16, 3.5, 0.03, 6.51, 0xb59c63)
    windows(0, 3.31, 13.7, 3.35, 6.14, 0x2a3439, 11, 1)
    for (let j = -2; j <= 2; j++) {
      box(3.2 * j, 3.38, 3.11, 0.2, 0.08, 3.21, 0x898576)
      for (let i = 0; i < 12; i++) box(3.2 * j, 3.56, 3, 0.12, i * 0.225, i * 0.225 + 0.048, 0x66635c)
    }
    for (let j = 0; j < 5; j++) {
      const y = 7.76 + j * 3.45
      windows(0, 0.99, 14.28, y, y + 2.53, 0x332f2d, 12, 1)
      lintel(box, 0, 1.26, 15.67, y - 0.15, 0x9c8154)
      for (let i = -4; i <= 4; i++) box(i * 1.73, 1.17, 0.17, 0.39, y - 0.01, y + 2.56, 0xb6a071)
      if (j % 2 === 1) condenser(box, -5.57, y, 1.68)
    }
    // Exposed yellow corner spine and a dark, finned return along the side.
    box(-6.92, -1.07, 2.49, 5.54, 5.84, 26.36, 0xb79e61)
    box(7, 0, 1.8, 3.3, 5.84, 25.64, 0xc4ad75)
    for (let j = 0; j < 5; j++) {
      const y = 7.76 + j * 3.45
      uvQuad(
        d,
        [-8.13, y, -23.9],
        [-8.13, y, -3.79],
        [-8.13, y + 2.54, -3.79],
        [-8.13, y + 2.54, -23.9],
        0x19232c,
        -768.01,
        0.01,
        -11.98,
        0.98
      )
      box(-7.93, -13.74, 1.26, 20.36, y - 0.82, y, 0xb29b64)
      for (let i = 0; i <= 12; i++)
        box(-8.45, -23.83 + i * 1.67, 0.79, 0.137, y - 0.07, y + 2.64, 0x73684b)
    }
    windows(0.25, 1.08, 10.68, 24.15, 25.12, 0x585349, 7, 1)
    tree(-17, 4.41, 11.35)
    label('TORRE ROYAL', 4, 7.31, 1.75, 5.36, 0.84, '#456056')
    // Front planter, grated alley gate and roadside panel.
    box(-10.26, 4.24, 6.35, 0.46, 0.06, 0.46, 0xbc9142)
    for (let i = 0; i < 12; i++) scrub(-13.15 + i * 0.53, 3.98, 0.85 + 0.28 * sin(i), 0x738344)
    for (let i = 0; i < 19; i++) box(-7.3 + i * 0.179, 3.73, 0.058, 0.089, 0.05, 2.74, 0xc0bdb0)
    for (const y of [0.38, 2.51]) bar([-7.32, y, 3.73], [-4, y, 3.73], 0.041, 0xaea998)
    d.pole(5.52, 0, 6.09, 0.108, 6.81, 0xada99c)
    box(5.52, 6.09, 3.84, 0.22, 5.44, 6.77, 0x638b78)
    label('FUNERARIA', 5.52, 6.38, 6.24, 3.68, 0.64, null, '#edf1e3')
    label('24 HORAS', 5.52, 5.82, 6.24, 3.43, 0.63, null, '#edd2bc')
    for (const x of [4.68, 6.36]) {
      bar([x, 6.75, 6.11], [x, 7.13, 6.34], 0.04, steel)
      box(x, 6.34, 0.56, 0.17, 7.05, 7.42, 0x424a49)
      face(x, 6.44, 0.44, 7.13, 7.36, 0xb2b6aa)
    }
    box(3, 2, 9, 4, 0.4, 3.8, 0xb2aa87)
    windows(3, 4.12, 8.81, 0.17, 2.74, 0x566365, 5, 1)
  }
}

;
// Local finishing materials for the park and street models. The sixteen
// repeatable patterns occupy one 512 px canvas. Use independent UV scale
// per quad so that a long fence costs two triangles, even at street level.
function siteFinishes(T, texture) {
  const slots = new Map(
    [
      'brickRed',
      'aluminum',
      'pavement',
      'rubble',
      'soil',
      'pavers',
      'shutter',
      'ceramic',
      'fence',
      'concrete',
      'cladding',
      'basin',
      'grass',
      'blooms',
      'grill',
      'brick',
    ].map((name, i) => [name, i])
  )
  const material = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.46,
  })
  material.map = texture(512, 512, (c) => {
    let state = 432135
    const r = () => ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    const rect = (x, y, w, h, col) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    const line = (x, y, X, Y, width, col) => {
      c.strokeStyle = col
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    function tile(name, base, draw) {
      const k = slots.get(name)
      c.save()
      c.translate((k % 4) * 128, Math.floor(k / 4) * 128)
      c.beginPath()
      c.rect(0, 0, 128, 128)
      c.clip()
      if (base) rect(0, 0, 128, 128, base)
      draw()
      c.restore()
    }
    function grit(n, dx, dy) {
      for (let i = 0; i < n; i++)
        rect(
          r() * 128,
          r() * 128,
          0.7 + r() * dx,
          0.7 + r() * dy,
          i % 2 ? 'rgba(254,248,230,.21)' : 'rgba(45,34,28,.16)'
        )
    }
    // Painted ribbed steel cladding on the mill.
    tile('brickRed', '#bc4d37', () => {
      for (let j = 0; j < 16; j++) {
        rect(j * 8, 0, 2, 128, j % 3 ? '#8f392d' : '#832f28')
        rect(j * 8 + 2, 0, 1.3, 128, '#d67752')
        rect(j * 8 + 6, 0, 0.7, 128, '#a24032')
      }
      grit(190, 1.05, 9)
      for (let i = 0; i < 4; i++) {
        rect(0, i * 32, 128, 1.3, 'rgba(43,25,22,.56)')
        rect(0, i * 32 + 1, 128, 0.84, 'rgba(233,197,155,.38)')
        for (let j = 0; j < 8; j++) rect(j * 16 + 1.8, i * 32 + 3, 1.5, 1.5, '#783529')
      }
    })
    tile('aluminum', null, () => {
      const g = c.createLinearGradient(0, 0, 128, 1)
      for (const [u, col] of [
        [0, '#7e848b'],
        [0.06, '#e8e7e5'],
        [0.12, '#fff'],
        [0.4, '#d6d1cb'],
        [0.43, '#b1aba3'],
        [0.61, '#737b82'],
        [0.71, '#aab8c3'],
        [0.96, '#e1ded8'],
        [1, '#686b70'],
      ])
        g.addColorStop(u, col)
      rect(0, 0, 128, 128, g)
      grit(290, 0.3, 16)
      rect(0, 125, 128, 3, '#727777')
    })
    tile('pavement', '#cdbba2', () => {
      grit(990, 2.7, 1.34)
      for (const x of [0, 64]) {
        rect(x, 0, 1.14, 128, '#817566')
        rect(0, x, 128, 1.14, '#95897c')
      }
      for (const [u, v] of [
        [64, 15],
        [0, 116],
        [97, 64],
        [29, 0],
      ]) {
        let x = u,
          y = v
        for (let k = 0; k < 5; k++) {
          const a = x + 5 * r(),
            b = y + 4 * r() - 1.9
          line(x, y, a, b, 0.54, '#9c9283')
          x = a
          y = b
        }
      }
    })
    tile('rubble', '#6c6760', () => {
      for (let y = 0; y < 128; y += 8) {
        for (let x = 0; x < 128; ) {
          const w = 6 + 11 * r()
          c.beginPath()
          c.moveTo(x + 0.3, y + 2.1)
          c.lineTo(x + 1.1, y + 0.1)
          c.lineTo(x + w * 0.72, y + 0.3)
          c.lineTo(x + w - 0.72, y + 2.2)
          c.lineTo(x + w - 0.34, y + 6.9)
          c.lineTo(x + w * 0.22, y + 7.8)
          c.lineTo(x + 0.42, y + 5.4)
          c.closePath()
          c.fillStyle = ['#afa48e', '#776e61', '#8a7d69', '#827e75', '#66594d', '#b9b29f', '#706b64'][
            Math.floor(r() * 7)
          ]
          c.fill()
          line(x + 1, y + 1, x + w * 0.66, y + 1, 0.83, '#baa996')
          x += w
        }
      }
      grit(1140, 1.7, 1.5)
    })
    tile('soil', '#b5996d', () => {
      grit(1720, 3.5, 3)
      for (let j = 0; j < 240; j++) {
        const x = 128 * r(),
          y = 128 * r()
        line(x, y, x + 3 * r(), y + 2 * r(), 1, j % 2 ? '#bbae73' : '#8a7b46')
      }
    })
    tile('pavers', '#c6baa6', () => {
      for (let y = 0; y < 128; y += 8) {
        for (let x = -(y % 16); x < 128; x += 16) {
          rect(x, y, 15.18, 7.11, ['#bcae9d', '#ac9f8b', '#bba995', '#afa394'][Math.floor(4 * r())])
          line(x, y, x + 16, y, 0.83, '#8b8073')
          line(x, y, x, y + 8, 0.94, '#8a7969')
        }
      }
      grit(740, 1.2, 1.2)
    })
    tile('shutter', '#b5ada2', () => {
      for (let i = 0; i < 24; i++) {
        const y = (i * 128) / 24
        rect(0, y, 128, 1.21, '#817863')
        rect(0, y + 1.38, 128, 1.11, '#e5dacf')
      }
      grit(270, 0.8, 7)
      rect(56, 122, 16, 3, '#413c36')
    })
    tile('ceramic', '#958878', () => {
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++)
          rect(
            i * 16,
            j * 16,
            15.6,
            15.6,
            ['#a5998b', '#a1998b', '#aca092', '#a99c92'][Math.floor(r() * 4)]
          )
      grit(480, 2, 1)
    })
    tile('fence', null, () => {
      for (let i = -128; i < 256; i += 16)
        for (const s of [-1, 1]) line(i, 0, i + s * 128, 128, 1.11, '#686c66')
    })
    tile('concrete', '#ece8df', () => {
      c.globalAlpha = 0.42
      for (let j = 0; j < 55; j++) {
        const x = 128 * r(),
          y = 128 * r()
        rect(x, y, 2 * r(), 4 + 16 * r(), 'rgba(111,89,75,.24)')
        rect(x, y, 5 * r(), 5 * r(), 'rgba(212,209,193,.69)')
      }
      for (let i = 0; i < 3; i++) {
        const x = 128 * r(),
          y = 128 * r()
        for (let j = 0; j < 42; j++)
          rect(
            x + 12 * r(),
            y + 24 * r(),
            1 + 5 * r(),
            1 + 7 * r(),
            j % 4 ? 'rgba(174,155,137,.127)' : 'rgba(194,180,161,.098)'
          )
      }
      grit(1320, 1.93, 2.78)
    })
    tile('cladding', '#f5f4f0', () => {
      for (let j = 0; j < 4; j++) {
        rect(j * 32, 0, 0.96, 128, '#9a8782')
        rect(0, j * 32, 128, 0.96, '#867b74')
        rect(j * 32 + 1.4, 0, 0.91, 128, '#fff')
      }
      grit(240, 1, 2)
    })
    tile('basin', '#439596', () => {
      for (let i = 0; i < 16; i++) {
        rect(i * 8, 0, 0.48, 128, '#1c6462')
        rect(0, i * 8, 128, 0.64, '#79b5b4')
      }
      for (let k = 0; k < 48; k++) {
        const x = 128 * r(),
          y = 128 * r()
        line(x, y, x + 11 * r(), y + 2 * r(), 0.89, 'rgba(216,253,238,.68)')
      }
    })
    tile('grass', null, () => {
      for (let j = 0; j < 560; j++) {
        const x = 12 + 104 * r(),
          y = 117 - 91 * r() * (1 - Math.abs(x - 64) / 112)
        c.beginPath()
        c.moveTo(64 + (x - 64) * 0.72, 128)
        c.quadraticCurveTo(x, y + 22, x + (r() - 0.5) * 32, y)
        c.lineWidth = 0.76 + 1.32 * r()
        c.strokeStyle = ['#cfbd84', '#a4ad6a', '#817949', '#808053', '#4d5130', '#bfba89'][
          Math.floor(r() * 6)
        ]
        c.stroke()
      }
    })
    tile('blooms', null, () => {
      for (let i = 0; i < 420; i++) {
        const x = 16 + 96 * r(),
          y = 29 + 68 * r() + 0.6 * Math.abs(x - 64)
        line(x, y, x - 3 + 6 * r(), y + 31, 2.42, i % 3 ? '#67803c' : '#436528')
        if (i % 3 === 0) {
          c.fillStyle = ['#de5c4d', '#e3a2b8', '#c93c54', '#f3b2c0'][Math.floor(r() * 4)]
          c.beginPath()
          c.arc(x, y, 2.23 + 3 * r(), 0, TAU)
          c.fill()
        }
      }
    })
    tile('grill', null, () => {
      for (let i = 0; i < 128; i += 10.67) {
        rect(i, 0, 1.4, 128, '#817560')
        rect(0, i, 128, 1.6, '#756659')
      }
    })
    tile('brick', '#b37e55', () => {
      for (let j = 0; j < 16; j++)
        for (let k = -1; k < 8; k++)
          rect(
            k * 16 + 8 * (j % 2),
            j * 8,
            15,
            7,
            ['#a45032', '#99432b', '#ae5536', '#a54f37'][Math.floor(4 * r())]
          )
      grit(860, 1.61, 1.63)
    })
  })
  // Keep coated concrete and the lights over the counters in the existing
  // finish batch. The second atlas bank reuses the concrete grain.
  slots.set('polished', 16 + slots.get('concrete'))
  slots.set('lamp', 32 + slots.get('concrete'))
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      float tileId=floor(vMapUv.x/64.);
      float cell = mod(tileId,16.);
      vec2 index = vec2(mod(cell,4.),3.-floor(cell*.25));
      vec2 uv = index*.25+vec2(.0039)+fract(vMapUv)*.2422;
      #if __VERSION__ >= 300
        diffuseColor *= textureGrad(map,uv,dFdx(vMapUv)*.2422,dFdy(vMapUv)*.2422);
      #else
        diffuseColor *= texture2D(map,uv);
      #endif
    `
      )
      .replace(
        '#include <opaque_fragment>',
        `
      if(tileId>=32.){
        vec2 d=fract(vMapUv)-.5;
        float glow=max(0.,1.-length(d)*1.99);
        if(glow<=0.) discard;
        outgoingLight=vColor.rgb*(.85+8.*glow*glow);
      }else if(tileId>=16.){
        // Broad reflected light under open-sided roofs. Use the reflected
        // viewing angle and the concrete grain to break up the highlight.
        float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
        float grain=clamp(diffuseColor.g/max(.01,vColor.g),0.,1.);
        float side=abs(mod(vMapUv.x,64.)-2.);
        float beam=1.-smoothstep(.0,1.1,side+.32*(grain-.74));
        float back=smoothstep(.1,1.,vMapUv.y/7.3);
        float gleam=pow(grazing,3.)*(.16+1.16*beam*back)*grain;
        if(vColor.r>.85)outgoingLight+=.55*diffuseColor.rgb;
        outgoingLight+=diffuseColor.rgb*(.53+.37*back)+vec3(.76,.88,1.)*gleam;
      }
      #include <opaque_fragment>`
      )
  }
  return { material, slots }
}
// One set of buffers per site for both the walking and aerial cameras.
// Local +z points out from the front elevation. The only new texture used by
// signs is one atlas shared by all sites. All lettering is drawn at startup.
function landmarkTools({ T, campus, batch, solid, districts, texture, foliage }) {
  const finishes = siteFinishes(T, texture)
  const labels = [],
    jobs = []
  // Pack the short signs into one-row cells and give close, tall lettering
  // a larger share of the same texture. Fit 44 rows per column without increasing texture memory.
  const rowsPerColumn = 44
  const nextRow = [0, 0]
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
  // U above 64 marks an outflow strip. Its fractional coordinate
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
        float turbulent=smoothstep(.47,.82,sampleFoam.r*.59+depth*.73);
        vec3 river=vec3(.071,.101,.147);
        diffuseColor.rgb=sampleFoam*mix(river,vec3(1.19,1.17,1.1),turbulent);
      } else {
        // A cross current breaks up the primary foam without a second
        // animated map. The same scale works for the curtain and pool.
        float ripple=texture2D(map,vMapUv.yx * vec2(.87,2.48)).r;
        float glint=smoothstep(.74,.91,ripple)*smoothstep(.48,.72,sampledDiffuseColor.r)*smoothstep(.1,.5,vColor.g);
        diffuseColor.rgb=diffuseColor.rgb*(.78+.43*ripple)+vec3(.41,.38,.34)*glint;
        // The darker pool uses a second, fine ripple scale. Only this
        // surface receives the broken band of sunlight below the spray.
        if(vColor.b<.32){
          float wave=texture2D(map,vMapUv*vec2(5.2,3.7)).r;
          float beam=1.-smoothstep(.05,.53,abs(vMapUv.x-1.71));
          float spark=smoothstep(.65,.92,wave*.71+ripple*.29);
          if(vColor.b<.18)spark*=.27;
          diffuseColor.rgb+=vec3(1.,.93,.85)*(.041*beam+spark*(.11+.87*beam));
        }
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
    g.name = typeof id === 'string' ? id : landmarkLinks.get('#pzo-' + id)[0]
    g.rotation.y = yaw
    g.userData.siteRadius = radius
    districts.push(g)
    const d = batch(g, solid),
      stoneSurface = id === 0 || id === 2 || id === 70 ? batch(g, grain) : null,
      paint = batch(g, signs),
      trees = batch(g, foliage),
      flow = batch(g, id === 0 || id === 2 ? rapids : water),
      spray = batch(g, mist)
    let surfaceBatch
    jobs.push(() => {
      const detail = surfaceBatch?.finish()
      if (detail) {
        // Surface veneers share the solid shell underneath. Casting both
        // adds depth noise and submits every finish to the shadow pass.
        detail.castShadow = false
        detail.receiveShadow = true
        detail.userData.closeDetail = true
      }
      d.finish()
      stoneSurface?.finish()
      for (const mesh of [paint.finish(), trees.finish()]) if (mesh) mesh.userData.closeDetail = true
      spray.finish()
      const plume = flow.finish()
      if (plume) plume.userData.cascade = true
    })
    function surface(tile, points, u = 1, v = 1, color = 0xffffff, offset = 0) {
      if (!surfaceBatch) surfaceBatch = batch(g, finishes.material)
      const slot = finishes.slots.get(tile)
      if (slot === undefined || u + offset > 62 || offset < 0 || u <= 0 || v <= 0)
        throw Error('Invalid park surface: ' + tile)
      uvQuad(surfaceBatch, ...points, color, 64 * slot + offset + 0.002, 0.002, u - 0.004, v - 0.004)
    }
    surface.floor = (key, x, z, w, l, h, ...uv) =>
      surface(
        key,
        [
          [x - w / 2, h, z + l / 2],
          [x + w / 2, h, z + l / 2],
          [x + w / 2, h, z - l / 2],
          [x - w / 2, h, z - l / 2],
        ],
        ...uv
      )
    surface.wall = (key, x, z, w, b, t, ...uv) =>
      surface(
        key,
        [
          [x - w / 2, b, z],
          [x + w / 2, b, z],
          [x + w / 2, t, z],
          [x - w / 2, t, z],
        ],
        ...uv
      )
    function box(x, z, w, l, b, t, c, roof = c, a = 0) {
      prism(d, x, z, w, l, b, t, c, roof, a)
    }
    function flat(x, z, w, l, y, c) {
      d.quad(
        [x - w / 2, y, z + l / 2],
        [x + w / 2, y, z + l / 2],
        [x + w / 2, y, z - l / 2],
        [x - w / 2, y, z - l / 2],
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
      vertical = false,
      slope = 0,
      sideWallX = null
    ) {
      const rows = glow && w / h < 4 ? 3 : 1
      const column = nextRow[1] < nextRow[0] ? 1 : 0
      const row = nextRow[column]
      nextRow[column] += rows
      if (nextRow[column] > rowsPerColumn) throw Error('Frontage atlas full')
      labels.push({ text, bg, fg, font, glow, column, row, rows, stacked: vertical === 'stacked' })
      const corners = [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ]
      // Some signs are mounted on a sloping parapet. Tilt the physical
      // corners before changing glyph direction so both share the same plane.
      if (slope) for (const p of corners) p[2] += (p[1] - y) * slope
      if (vertical) corners.push(corners.shift())
      const panel = (vertices) =>
        uvQuad(
          paint,
          ...vertices,
          0xffffff,
          column * 0.5 + 0.002,
          1 - (row + rows) / rowsPerColumn + 0.001,
          0.496,
          rows / rowsPerColumn - 0.002
        )
      panel(corners)
      // Use the same atlas coordinates on the adjoining face of a corner sign.
      if (sideWallX !== null) panel(corners.map(([u, y]) => [sideWallX, y, u - x]))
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
    return {
      d,
      trees,
      surface,
      stoneSurface,
      flow,
      spray,
      box,
      flat,
      face,
      windows,
      band,
      bar,
      label,
      tree,
      scrub,
    }
  }
  function finish() {
    signs.map = texture(1024, 2048, (c) => {
      labels.forEach(({ text, bg, fg, font, glow, column, row, rows, stacked }) => {
        c.save()
        c.scale(1, 32 / rowsPerColumn)
        c.translate(512 * column, 64 * row)
        c.scale(1, rows)
        c.beginPath()
        c.rect(2, 2, 508, 60)
        c.clip()
        if (bg) {
          c.fillStyle = bg
          c.fillRect(0, 0, 512, 64)
        }
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const bar = text === 'Lagar’s',
          cafe = text === 'C I V E T A'
        c.font = font + (bar ? ' 49px Georgia' : ' 45px Arial')
        if (Array.isArray(text)) {
          c.font = font + ' ' + Math.floor(55 / text.length) + 'px Arial'
          c.fillStyle = fg
          c.translate(256, 0)
          c.scale(7, 1)
          text.forEach((line, i) => c.fillText(line, 0, 3 + ((i + 0.5) * 59) / text.length, 63))
          c.restore()
          return
        }
        if (stacked) {
          // Vertical UVs run from the foot to the top of a sign. Put the
          // first glyph at the right edge and keep each letter upright.
          c.fillStyle = fg
          const pitch = 480 / text.length
          for (let i = 0; i < text.length; i++) {
            c.save()
            c.translate(496 - (i + 0.5) * pitch, 32)
            c.rotate(Math.PI / 2)
            c.scale(1, 1.38)
            c.fillText(text[i], 0, 2, 52)
            c.restore()
          }
          c.restore()
          return
        }
        c.translate(256, 0)
        c.scale(Math.min(3, 468 / c.measureText(text).width), 1)
        c.translate(-256, 0)
        const baseline = bar ? 29 : 34
        if (glow) {
          c.shadowColor = bar ? '#cec4ff' : '#fff3cb'
          c.shadowBlur = (bar ? 8 : 4) * rows
          c.strokeStyle = bar ? '#f0eaff' : '#f9e0bb'
          c.lineWidth = bar ? 1.4 : 1.1
          c.strokeText(text, 256, baseline + 1, 488)
          if (bar) c.strokeText(text, 256, baseline + 1, 488)
          c.shadowBlur = 0
        }
        c.fillStyle = fg
        if (cafe || (bar && glow)) {
          const paint = c.createLinearGradient(0, 9, 0, 52)
          const stops = cafe
            ? ['#b58e70', '#f2dcbc', '#896555', '#dcc1a2']
            : ['#0e0b16', '#3f2531', '#100e1b', '#352139']
          stops.forEach((color, i) => paint.addColorStop(i / 3, color))
          c.fillStyle = paint
        }
        if (text === 'AEROPUERTO INTERNACIONAL' || text === 'MANUEL CARLOS PIAR') {
          c.shadowColor = '#653e23'
          c.shadowBlur = 2
          c.shadowOffsetX = 3
          c.shadowOffsetY = 5
        }
        c.fillText(text, 256, baseline, 488)
        if (cafe) {
          c.globalCompositeOperation = 'source-atop'
          c.shadowBlur = 3
          c.fillStyle = '#fff'
          for (let x = 42; x < 476; x += 8)
            for (let y = 20; y <= 49; y += 9) {
              c.beginPath()
              c.arc(x, y, 1.8, 0, TAU)
              c.fill()
            }
        }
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
    const { d, trees, stoneSurface, flow, spray, tree, scrub } = site(id, x, z, yaw, 128)
    const wide = id === 0
    const noise = (i) => 0.5 + 0.5 * sin(i * 37.61 + sin(i * 4.3) * 11)
    // Rounded shelves, with irregular profiles shared by the cap and skirts.
    function rock(x, z, r, h, seed) {
      if (!wide) {
        // Basalt shelves taper into the pool. Keep the exposed stone
        // aligned with the shorter drop at Cachamay.
        h *= rise / 4.19
        r *= z > 1 ? 0.82 : 1
        if (x < 0 && x > -10 && z > 1) {
          r *= 0.76
          h *= 0.84
        }
      }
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
        const a = point(k, 1),
          b = point(k + 1, 1),
          peak = [x, h, z]
        const uv = ([u, y, v]) => [u * 0.38, y * 0.43 + v * 0.23]
        const tint = [0x393639, 0x423e3c, 0x413e3e][(k + seed) % 3]
        stoneSurface.tri(a, b, q, tint, uv(a), uv(b), uv(q))
        stoneSurface.tri(a, q, p, tint, uv(a), uv(q), uv(p))
        stoneSurface.tri(p, q, peak, wide ? 0x48434a : 0x565459, uv(p), uv(q), uv(peak))
      }
    }
    const depth = wide ? 50 : 29
    const width = span * 0.57
    const shelf = wide ? rise : 4.19
    uvQuad(
      flow,
      [-width, 0.102, 0],
      [width, 0.102, 0],
      [width * 0.66, 0.102, depth],
      [-width * 0.66, 0.102, depth],
      wide ? 0x617789 : 0x4a566e,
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
      const lip = rise * (1 + (wide ? 0.029 : 0.049) * sin(f * 32) + 0.033 * noise(j))
      const run = rise * (wide ? 0.91 : 2.65) * (1 + 0.18 * sin(f * 24) + 0.15 * noise(j))
      const start = 1.73 * sin(14 * f) + 0.92 * sin(38 * f)
      return [
        u + 0.18 * sin(2 * k + j * 0.35),
        lip * (1 - t * t) + (wide ? 0.42 : 0.23) * noise(k * 82 + j) - 0.18 * t,
        start + run * t,
      ]
    }
    for (let i = 0; i < count; i++) {
      const f = i / count,
        u = (f - 0.5) * span
      const [, , base] = section(i, 8)
      if (broken(f) || i < 3 || i > 116) {
        rock(u, 1, 2.3, shelf * (0.89 + 0.1 * noise(i)), i)
        rock(u, 4.3, 2.7, shelf * (0.64 + 0.21 * noise(i * 3)), i + 2)
        rock(u, 7.4, 2.65, shelf * (0.26 + 0.19 * noise(i * 9)), i + 3)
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
        const tint = wide
          ? [0xfbf9ed, 0xfdfbf5, 0xfffdf7, 0xc4c9cd, 0x92969f, 0x828b9b, 0x848998, 0x9e9ca2][k]
          : k < 2
            ? 0xe0e8e6
            : k === 2 || k > 6
              ? 0xffffff
              : 0xf5f1e9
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
      {
        // Continue each strip from the actual toe, even where a boulder
        // cuts the surface. A curved, broken leading edge meets the river.
        const vertex = (j, k) => {
          const [x, , z] = section(j, 8)
          const t = k / 6
          return [
            x + 0.24 * sin(j * 0.4 + k * 0.8),
            0.13 + 0.14 * (1 - t) * noise(j + k),
            (z - 1.35) * (1 - t) +
              t * ((wide ? 21.9 : 14.3) + 1.7 * sin(j * 0.23) + 0.77 * sin(j * 1.14)),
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
      const radius = 1.66 + 1.91 * noise(i * 41)
      if (i % (wide ? 3 : 4) === 0) {
        const h = rise * (wide ? 0.25 : 0.14) * (1 + 0.61 * noise(i * 31))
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
      if (i % 2 === 0) {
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
      rock(u, -4, 5, shelf * (0.82 + noise(i) * 0.15), i)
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
      // The dark, exposed left bank forms a wedge in front of the drop.
      for (let i = 0; i < 88; i++) {
        const z = 21 + noise(i * 1.7) * 24
        const edge = -3 - (z - 22) * 0.45
        rock(
          edge - noise(i * 8 + 5) * 10,
          z,
          1 + noise(i * 4.4) * 1.27,
          0.27 + noise(i * 3.29) * 1.24,
          i
        )
      }
      for (let i = 0; i < 7; i++)
        rock(
          19.2 + noise(i * 6) * 8,
          20 + noise(i) * 4,
          1.44 + noise(i) * 1.63,
          0.29 + noise(i * 4) * 1.15,
          i
        )
      for (let i = 0; i < 18; i++)
        rock(
          -28 - noise(i * 4) * 11,
          4 + noise(i * 3) * 6,
          2 + noise(i * 9) * 4,
          3.2 + noise(i * 5) * 4,
          i
        )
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
      tree(-11.3, 24.48, 13.2)
      tree(-11.26, 23.8, 11.9)
      // Overhanging branches on the near bank. The trunk stays outside
      // the central cascade, with the crown leaning out over the pool.
      for (const [u, v, h] of [
        [-5.8, 25.1, 6.23],
        [-3.46, 26.17, 6.66],
      ]) {
        uvQuad(
          trees,
          [u - 2, h + 0.48, v],
          [u + 6.6, h, v + 0.7],
          [u + 6.6, h + 4.72, v - 0.26],
          [u - 2, h + 5, v - 1],
          0x778865,
          0.005,
          0.99,
          0.49,
          -0.596
        )
      }
      for (let j = 0; j < 19; j++) {
        const u = (noise(j) - 0.5) * 8.7
        scrub(u, 27.1 + noise(j * 6), 2.54 + noise(j * 4) * 0.71, 0x576b3e)
      }
      for (let i = 0; i < 36; i++) {
        const t = i / 35,
          x = 3.15 + t * 7.12
        rock(x, 6 + sin(t * 7) * 2, 1.28 + noise(i * 2) * 1.91, 1.74 + noise(i * 3) * 1.01, i)
      }
      for (let i = 0; i < 19; i++) {
        const x = -9.25 + noise(i * 0.67) * 6
        rock(x, 2.82 + noise(i) * 2.6, 1.21 + noise(i) * 1.11, 1.8 + noise(i * 4) * 1.03, i)
      }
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
          0.73 + 0.47 * noise(i * 29),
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
  falls(0, 5646, -1544, 1.966, 97, 8.14)
  falls(2, 3627, -1429, -1.96, 71, 2.84)
  {
    const { tree, scrub, bar, d, box, label, face, surface } = site(3, 2998, 186, 2.16)
    // The disused enclosures retain an angled mesh roof and a low wall.
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.8
      d.pole(x, 0, 0, 0.057, 3.48, 0x526752)
      bar([x, 3.46, 0], [x, 4.25, 0.68], 0.045, 0x83765f)
      bar([x, 3.46, 0], [x, 4.25, -6], 0.056, 0x75604e)
      d.pole(x, 0, -6, 0.069, 4.25, 0x6d634e)
      tree(x, -8, 13 + 4 * cos(i * 6.8))
      scrub(x, -7.8, 4.62 + 1.8 * sin(i), 0x788772)
      const roof = (u, v) => [u, 3.46 + v * 0.79, -6 * v]
      surface('fence', [roof(x, 0), roof(x + 2.8, 0), roof(x + 2.8, 1), roof(x, 1)], 2, 3, 0x92877a)
      surface.wall('grill', x + 1.4, 0.028, 2.8, 0.51, 3.43, 2, 2, 0x83916e)
      bar([x, 3.5, 0.04], [x, 4.27, 0.7], 0.033, 0xcbc0ac)
      scrub(x, 1.3 + sin(i * 7), 1.34 + 0.64 * sin(i), 0x7a8766)
      scrub(x, 5, 1 + cos(i * 5) * 0.53, 0xb0a56a)
      for (let j = 0; j < 9; j++) {
        bar([x + j * 0.31, 0.45, 0], [x + j * 0.31, 3.46, 0], 0.012, 0x546558)
        bar([x + j * 0.31, 3.46, 0], [x + j * 0.31, 4.25, -6], 0.011, 0x746b5a)
      }
    }
    surface.floor('soil', 0, 4.6, 36, 19, 0.061, 9.4, 4.2, 0xbabe90)
    surface.wall('rubble', 0, 0.216, 68, 0.062, 0.52, 24, 0.33, 0x9ba48c)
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
    // Crossed cutouts keep dry grass thin and irregular from both approaches.
    for (let i = 0; i < 331; i++) {
      const x = 12 * sin(i * 36.835 + 3 * cos(i)),
        z = 1.4 + 13 * (0.5 + 0.5 * cos(i * 9.63)),
        h = 0.38 + 0.28 * (1 + cos(i * 4.73)),
        w = 0.64 + 0.33 * cos(i * 3.71)
      for (const angle of [i, i + 1.57]) {
        const tip = (t, y) => [x + t * w * cos(angle), y, z + t * w * sin(angle)]
        surface(
          'grass',
          [tip(-1, 0.055), tip(1, 0.055), tip(1, h), tip(-1, h)],
          1,
          1,
          [0xe4edbe, 0xa8b298, 0xe9d7c7][i % 3]
        )
      }
    }
    for (let i = -10; i <= 10; i++) {
      const x = i * 1.16
      if (Math.abs(x) > 4) scrub(x, 9.12 + cos(i), 1.96 + 1.14 * sin(i * 6.72), 0x5f754b)
    }
    for (let i = 0; i < 27; i++)
      scrub(12 * cos(i * 23.526), 4.6 + sin(i * 3.21) * 4.3, 0.54 + sin(i * 0.68) * 0.16)
    box(0, 0.07, 2.16, 0.12, 2.02, 3.43, 0xe8e6d5)
    surface.wall('concrete', 0, 0.136, 2.16, 2.02, 3.43, 1, 1, 0xddd8ce)
    for (const x of [-1.025, 1.025])
      for (const h of [2.09, 3.36]) {
        face(x, 0.142, 0.057, h - 0.04, h + 0.024, 0x926759)
        face(x, 0.145, 0.028, h - 0.015, h + 0.015, 0x3a3534)
      }
    label('¡PELIGRO!', 0, 3.15, 0.143, 1.9, 0.37, null, '#992722')
    label('NO PASE', 0, 2.73, 0.143, 1.55, 0.34, null, '#382f25')
    label('EL MURO DE PIEDRA', 0, 2.33, 0.143, 1.97, 0.29, null, '#382f25')
  }

  {
    const { d, box, flat, tree, band, bar, surface, scrub } = site(13, -50, 54, -2.69, 56)
    flat(0, 0, 45, 40, 0.075, 0xc89c7f)
    surface.floor('pavers', 0, 0, 44.9, 39.9, 0.088, 16, 18, 0xe5c6ae)
    tree(5.45, 13.34, 19.9)
    box(5.5, 13.2, 4.7, 2.45, 0.07, 0.32, 0xa8a396, 0x6e8c43)
    for (let i = -10; i <= 10; i++) {
      scrub(i * 1.07, -0.74, 1.04 + 0.1 * sin(i), 0x819249)
      if (Math.abs(i) < 7)
        surface.wall(
          'blooms',
          i * 0.94,
          11.19 + 0.22 * cos(i),
          1.12,
          0.24,
          0.79 + 0.15 * sin(i),
          1,
          1
        )
    }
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
    surface.wall('ceramic', 0, 10.531, 10.6, 0.364, 0.48, 4, 0.08, 0x79768b)
    surface.floor('basin', 0, 6, 10.6, 9, 0.501, 3, 3, 0x796fa7)
    for (const s of [-1, 1]) {
      box(5.36 * s, 6, 0.29, 9.43, 0.32, 0.6, 0x474048, 0x787378)
      for (let i = 0; i < 13; i++)
        surface.wall('blooms', s * 5.64, 1 + i * 0.78, 0.86, 0.43, 0.91, 1, 1)
      for (let i = -6; i <= 6; i++) box(i * 0.773, 6 + s * 4.419, 0.611, 0.057, 0.51, 0.538, 0x956ee6)
    }
    const rock = (x, z, y, r, i) => {
      const c = [0x504841, 0x837462, 0x5c534d, 0x6b6255][i % 4]
      const p = (k, t) => {
        const a = i + (k * TAU) / 6,
          size = r * (1 + 0.18 * cos(2 * a)) * (1 - 0.25 * t)
        return [x + size * cos(a), y + t * r * (0.76 + 0.27 * sin(a + i)), z + size * sin(a)]
      }
      for (let k = 0; k < 6; k++) {
        surface('concrete', [p(k, 0), p(k + 1, 0), p(k + 1, 1), p(k, 1)], 1, 1, c)
        d.tri(p(k, 1), p(k + 1, 1), [x, y + 0.92 * r, z], [0x8c8068, 0x70675c, 0xa08b74][(k + i) % 3])
      }
    }
    for (let j = 0; j < 51; j++) {
      const a = j * 2.48,
        r = 2.5 * Math.sqrt(j / 51)
      rock(
        r * sin(a),
        7 + r * 0.77 * cos(a),
        0.46 + (2.5 - r) * 0.37,
        0.37 + 0.22 * (1 + cos(j * 2.79)),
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
            [0x93a5ba, 0xe6ebf2, 0x637f99, 0xb2c5d7][i % 4]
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
    const { d, box, band, tree, flat, label, bar, surface, scrub } = site(14, -844, 338, 0.345, 89)
    // Two ranks of angled parking separated by a planted aisle.
    flat(0, -23.66, 87.4, 20.11, 0.123, 0x7b7d77)
    flat(0, -23.7, 87.3, 2.61, 0.139, 0xafad9c)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const x = s * (5.96 + i * 2.61)
        for (const z of [-30, -21.1, -16.02]) {
          bar([x, 0.151, z - 2.23], [x + s * 0.53, 0.151, z + 2.25], 0.066, 0xeee8d2)
          if (i % 3 === 0) box(x + 1.13 * s, z - 1.88, 1.4, 0.16, 0.15, 0.29, 0xccc2a0)
        }
      }
      for (let i = 0; i < 9; i++) {
        const x = s * (5 + i * 4.16)
        tree(x, -26.1, 4.71 + sin(i) * 0.96, true)
        if (i === 8) tree(x, -16.3, 6.38 + cos(i))
        scrub(x, -23.52, 1.19, 0x6b824d)
      }
    }
    flat(0, -23.83, 9, 19, 0.158, 0xc4bca7)
    surface.floor('pavement', 0, -23.83, 9, 19, 0.171, 2, 4, 0xeae6e0)
    // Two concentric walks enclose eight basins per side. Keep the northern
    // edge straight where the main path meets the car park.
    const arc = (r, j, h) => [r * sin((j * TAU) / 72), h, r * cos((j * TAU) / 72)]
    for (let j = -20; j < 20; j++) {
      const strip = (r, R, h, c) =>
        d.quad(arc(r, j, h), arc(r, j + 1, h), arc(R, j + 1, h), arc(R, j, h), c)
      strip(16, 54, 0.115, 0x61882c)
      strip(27, 27.44, 0.155, 0x4f5641)
      strip(52.48, 52.91, 0.14, 0x435537)
      if (Math.abs(j) > 4) {
        const [u, , v] = arc(46.1, j, 0.15)
        tree(u, v, 3.7 + 1.03 * cos(j), true)
        scrub(u, v, 1.07, 0x839959)
      }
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
        band(u, v, 2.68, 0.12, 2.68, 0.56, 0x233f37, 20)
        band(u, v, 2.68, 0.57, 2.41, 0.57, 0x315351, 20)
        band(u, v, 2.52, 0.58, 2.19, 0.58, 0xe1d3c0, 16)
        band(u, v, 2.19, 0.55, 0, 0.55, 0xbaeaf3, 16)
        d.pole(u, 0.54, v, 0.077, 0.26, 0x5f7392)
        for (const r of [42, 50]) tree(x * r * sin(a), r * cos(a), r === 42 ? 6.32 : 8.4, true)
        d.pole(u * 0.841, 0.14, v * 0.841, 0.067, 4.7, 0x535354)
      }
      for (let i = 0; i < 7; i++) tree(x * 12.8, 20 + 5.42 * i, 10.47 + (i % 2), true)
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
        box(10 * sin(a), 10 * cos(a), 0.63, 0.66, 1, 8.3, 0x555960)
        box(10 * sin(a), 10 * cos(a), 0.91, 0.87, 8.3, 8.47, 0x373643)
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
    band(0, 0, 4.1, 1.08, 0, 1.08, 0x234881)
    band(0, 0, 4.59, 1.07, 4.59, 1.65, 0x212b4e, 32)
    band(0, 0, 4.59, 1.65, 3.95, 1.65, 0x23293c, 32)
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const x = s * 8.63,
          z = 25 + k * 12
        surface.floor('soil', x, z, 6.32, 9.91, 0.198, 1.8, 2.3, 0x80c657)
      }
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
    const { band, tree, bar, d, box, scrub, surface } = site(26, -5078, 1868, 1.31, 62)
    const red = 0xbd3030,
      offWhite = 0xede5da
    const p = (k, y, r) => [r * cos((k * TAU) / 96), y, r * sin((k * TAU) / 96)]
    for (let i = 0; i < 96; i++) {
      const c = i % 2 ? red : offWhite
      d.quad(p(i, 0.01, 45), p(i + 1, 0.01, 45), p(i + 1, 0.16, 45), p(i, 0.16, 45), 0xe2a63c)
      d.quad(p(i, 0.16, 45), p(i + 1, 0.16, 45), p(i + 1, 0.16, 44.34), p(i, 0.16, 44.34), 0xe7be57)
      for (const y of [0.43, 0.97]) {
        bar(p(i, y, 45), p(i + 1, y, 45), 0.088, c)
        for (let k = 1; k <= 3; k += 2) {
          const a = i + k * 0.2,
            b = a + 0.2,
            paint = i % 2 ? offWhite : red
          d.quad(
            p(a, y - 0.087, 45.092),
            p(b, y - 0.087, 45.092),
            p(b, y + 0.087, 45.092),
            p(a, y + 0.087, 45.092),
            paint
          )
          d.quad(
            p(a, y + 0.087, 45.092),
            p(b, y + 0.087, 45.092),
            p(b, y + 0.087, 44.96),
            p(a, y + 0.087, 44.96),
            paint
          )
        }
      }
      if (!(i % 2)) bar(p(i, 0, 45), p(i, 0.78, 45), 0.074, red)
      if (!(i % 4)) {
        const [x, , z] = p(i, 0, 36)
        scrub(x, z, 1.26 + 0.21 * sin(i * 3), 0x626c40)
      }
      if (!(i % 12)) {
        const [x, , z] = p(i, 0, 31.6)
        d.pole(x, 0.04, z, 0.049, 3.41, red)
        for (const sign of [-1, 1]) {
          bar([x, 3.1, z], [x + sign * 0.79, 3.47, z], 0.032, red)
          band(x + sign * 0.79, z, 0.37, 3.34, 0, 3.62, 0x837e75, 8)
        }
      }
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
      if (!(i % 2)) {
        bar(p(i, 3.71, 16), [0, 14.4, 0], 0.013, 0x5e584c)
        bar(p(i, 2.99, 18), p(i, 3.71, 16), 0.013, 0x6e685c)
      }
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
    tree(-15, 36, 8.64, true)
    tree(-21.83, 33.7, 15.3)
    for (let j = 0; j < 30; j++) {
      const x = -15 + 1.04 * j
      surface.wall(
        'grass',
        x,
        41.8 + 0.63 * sin(j),
        1.04,
        0.025,
        0.19 + sin(j * 0.47) * 0.06,
        1,
        1,
        0x93ae67
      )
    }
    for (let i = 0; i < 11; i++) tree(i * 5 - 25, -24, 6.6 + 2.12 * sin(i))
  }
}

;
// Public entrances and features that project beyond a mapped footprint.
// Local +z points toward the street. Heights are estimates in metres.
function buildCityEntrances({ site }) {
  const white = 0xf2eee4,
    stone = 0xc3b7a4,
    shadow = 0x272e37,
    metal = 0x666463
  {
    const { box, label, windows, d, face, surface, bar } = site(41, -790, 2.4, -2.803)
    box(0, 1, 22, 0.82, 6, 23, 0xe2ded3)
    windows(0, 1.42, 20, 6.14, 10, 0x82939a, 11, 2)
    surface.wall('cladding', 0, 1.46, 21.8, 10.12, 22.83, 6, 4, 0xe1dac4)
    // White portal and the red-on-white retail banner.
    for (const s of [-1, 1]) {
      const x = s * 10.24
      box(x, 1.38, 1.26, 2.63, 0, 23.41, 0xf3efde)
      bar([x, 17, 2.68], [x, 17.86, 3.8], 0.064, 0x52646b)
      box(x, 3.8, 1.22, 0.18, 17.72, 18.28, 0x46474b)
      face(x, 3.69, 1, 17.8, 18.23, 0xfff5db)
    }
    face(0, 1.48, 18.88, 10.29, 21.84, 0xf7f5ea)
    for (const y of [10.43, 21.6]) face(0, 1.5, 18.8, y, y + 0.19, 0x9d2935)
    for (let i = -4; i < 5; i++)
      face(i * 2.05, 1.52, 1.97, 10.59, 11.98, [0xbe7864, 0x92846e, 0xceae71, 0x657d8e][(i + 4) % 4])
    // Printed wrap on the side of the entrance, with faded colour panels
    // and the joints in the vinyl following the anchors at the parapet.
    for (const side of [-1, 1]) {
      const x = side * 17.83
      box(x, 1.08, 13.72, 1.92, 0, 22.24, 0xc8c4b6)
      surface.wall('concrete', x, 2.06, 13.7, 0.06, 22.18, 4, 3, 0xe0ded4)
      for (const s of [-1, 1]) {
        const mid = x + 4.79 * s
        face(mid, 2.1, 3.67, 2.41, 20.87, 0xe4e3db)
        face(mid, 2.14, 3.67, 18.44, 19.33, 0x993645)
        for (let j = 0; j < 6; j++) {
          const u = mid + ((j % 2) - 0.5) * 1.53,
            y = 3.15 + Math.floor(j / 2) * 4.76
          face(
            u,
            2.14,
            1.48,
            y,
            y + 4.33,
            [0x8fa19e, 0xb28462, 0xafa9a3, 0x9c6758, 0x6b7987, 0xbab5ae][j]
          )
          face(u, 2.17, 1.1, y + 0.84, y + 1.06, 0xd9dad2)
        }
      }
      for (const h of [2.39, 20.89]) bar([x - 6.61, h, 2.23], [x + 6.61, h, 2.23], 0.05, metal)
    }
    box(0, 1.3, 23, 2.8, 22.41, 23.33, 0xeee7dd)
    label('Traki', 0, 16.4, 1.53, 18, 6.7, null, '#a51f35', 'bold italic')
    for (const s of [-1, 1]) d.pole(s * 10.4, 0, 1.58, 0.08, 21.4, 0x777772)
  }
  {
    const { box, label, d, windows, face, bar } = site(43, 743.7, 1088, -1.535)
    // Deep soffit with inset downlights above the two retail counters.
    box(0, 1.12, 32, 2.61, 3.36, 4.93, 0x9b9189)
    box(0, 1.19, 31.94, 2.43, 3.27, 3.36, 0x564334)
    for (let i = -3; i <= 3; i++) {
      const x = i * 5 - 1.5
      box(x, 1.95, 0.61, 0.59, 0, 3.36, 0xd2c39e)
      box(x, 1.95, 0.65, 0.62, 0, 0.67, 0x855438)
      for (const z of [0.71, 1.94])
        for (const dx of [-1.42, 1.42]) box(x + dx, z, 0.128, 0.12, 3.24, 3.28, 0xfff7da)
    }
    face(-1.18, 2.46, 7.78, 3.43, 4.88, 0x783e37)
    face(-1.18, 2.48, 7.69, 3.48, 4.83, 0x95b6c7)
    label('Santa María', -0.78, 4.08, 2.53, 6.3, 0.94, null, '#96242b')
    label('SUPERMERCADO', -0.24, 4.61, 2.54, 3.67, 0.31, null, '#23283c')
    // Red and green enamel crest on the supermarket fascia.
    box(-4.42, 2.54, 0.58, 0.08, 3.68, 4.52, 0xe0e4db)
    for (let i = 0; i < 3; i++)
      face(-4.42, 2.595, 0.43, 3.74 + i * 0.21, 3.89 + i * 0.21, [0x316945, 0x39577b, 0xa8483b][i])
    for (let x = -10.52; x < 12; x += 1.73) {
      face(x, 2.45, 0.025, 3.38, 4.91, 0x695448)
      face(x, 2.46, 0.096, 4.14, 4.23, 0x483d36)
    }
    for (let k = 0; k < 2; k++) {
      const x = k ? 1.43 : -0.68
      windows(x, 2.08, 2.09, 0.06, 3.12, 0x242527, 2, 1)
      face(x + (k ? -0.87 : 0.87), 2.12, 0.045, 0.79, 1.47, 0xbaa790)
      face(x, 2.13, 2, 0.146, 0.31, 0x575856)
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 3.4
      face(x, 2.23, 3.31, 4.98, 6.97, [0x4a464b, 0x47404c, 0x384452][(i + 6) % 3])
      for (let j = 0; j < 5; j++) box(x - 1.7 + j * 0.68, 2.28, 0.061, 0.09, 4.93, 6.92, 0xc2c1b9)
      for (const y of [5.1, 5.82, 6.71]) bar([x - 1.7, y, 2.29], [x + 1.7, y, 2.29], 0.034, 0xadb0ab)
      box(x, 1.95, 3.32, 0.68, 6.96, 9.17, 0xbdbab4)
      if (i % 2 === 0) box(x, 2.09, 0.46, 0.52, 9.22, 9.57, shadow)
      box(x, 1.94, 0.16, 0.27, 3.21, 3.44, white)
    }
    windows(0.5, 1.72, 8.36, 0.11, 3.19, 0x282222, 4, 1)
    box(-4, 1.83, 3, 0.94, 0, 0.86, 0x8e5b3c)
    box(-4, 1.83, 3.3, 1.1, 0.86, 1.01, 0x473933)
    box(6, 2.07, 4.6, 0.88, 0, 1.24, 0xceb488)
    windows(6, 2.64, 4.33, 1.22, 2.6, shadow, 3, 1)
    box(5.86, 2.71, 5.1, 0.14, 2.44, 3.2, 0x852832)
    label('DELSUR', 6.78, 2.85, 2.8, 3.12, 0.67, '#bd7c28', '#37271c')
    d.quad([4.61, 2.39, 2.83], [5.05, 2.8, 2.83], [4.61, 3.2, 2.83], [4.18, 2.8, 2.83], 0x8d2930)
    face(4.61, 2.86, 0.4, 2.72, 2.85, 0xe4a82c)
    for (const x of [3.93, 7.97]) {
      box(x, 2.78, 0.16, 0.21, 0, 2.53, metal)
      box(x, 2.78, 0.17, 0.22, 1.37, 1.78, 0xd0c6ac)
    }
    for (let i = 0; i < 7; i++)
      face(-5.28 + i * 0.41, 2.39, 0.38, 1.13, 1.78, i % 2 ? 0x6c8b59 : 0xad8b44)
  }
  {
    const { box, d, label, windows, bar, face } = site(44, -17.6, -129, -1.22)
    box(0, 1.15, 17, 0.55, 4.33, 5.38, 0xf7e6cd)
    // Upper print-shop board and the office directory below it.
    box(9.94, 3.97, 10.1, 0.12, 8.61, 10.56, 0xe4ddd0)
    label('IMPRENTA DIGITAL', 8.26, 9.72, 4.05, 5.52, 0.69, null, '#213968')
    for (let j = 0; j < 4; j++) {
      const x = 11.6 + j * 0.91
      for (let k = 0; k < 5; k++)
        face(x, 4.05, 0.76 - k * 0.046, 8.86 + k * 0.28, 8.99 + k * 0.28, 0x30323b)
    }
    for (let j = 0; j < 3; j++) {
      const y = 3.42 * j
      box(0, 2.38, 30, 1.34, y + 3.11, y + 3.42, 0xe8dba9)
      if (j)
        for (let n = 0; n < 4; n++)
          bar([-15, y + n * 0.21 + 0.3, 3], [15, y + n * 0.21 + 0.3, 3], 0.048, metal)
      for (let n = -2; n <= 2; n++) {
        const x = n * 6
        windows(x, 1.63, 5.7, y + 0.2, y + 2.94, 0x233040, 3, 1)
        box(x - 2.98, 2.21, 0.32, 0.57, y, y + 3.24, 0xe8b437)
      }
    }
    box(-3, 1.35, 25, 5, 10.71, 11.27, 0x25354b)
    box(-3, 3.86, 25, 0.23, 11.2, 11.45, 0xe7b445)
    box(-6.03, 3.41, 12.2, 0.26, 3.52, 6.95, 0x264374)
    label('C. C.   M A M Y', -6.02, 6.54, 3.56, 11.93, 0.62, '#efe5c5', '#24436c')
    for (let i = 0; i < 7; i++) {
      const x = -11.22 + i * 1.73
      face(x, 3.57, 1.67, 3.61, 6.14, 0xddd9cc)
      face(x, 3.59, 1.59, 4.61, 6, 0x29477b)
      for (let j = 0; j < 4; j++)
        face(x, 3.61, 1.4 - ((i + j) % 3) * 0.23, 4.82 + j * 0.28, 4.925 + j * 0.28, 0x9cabc6)
      for (let j = 0; j < 4; j++)
        face(
          x - 0.58 + j * 0.38,
          3.59,
          0.35,
          3.9,
          4.52,
          [0x60789a, 0x513d49, 0x7b8bad, 0x5c4842][(i + j) % 4]
        )
      face(x, 3.63, 1.55, 3.65, 3.84, 0x7b3141)
    }
    for (let j = 0; j < 2; j++) {
      const y = j * 3.42
      bar([1, y + 4.53, 3.72], [12.4, y + 1.1, 3.72], 0.064, shadow)
      bar([1, y + 4.27, 3.72], [12.4, y + 0.84, 3.72], 0.044, shadow)
      bar([1, y + 3.42, 3.72], [12.4, y + 0.04, 3.72], 0.17, 0xd0a64c)
      for (let k = 0; k < 8; k++) {
        const a = 1 + k * 1.62,
          b = y + 3.4 - k * 0.48
        bar([a, b, 3.72], [a, b + 1.12, 3.72], 0.044, metal)
      }
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 5.9
      bar([x, 10.42, 2.66], [x, 10.76, 3.84], 0.089, 0x49515b)
      box(x, 3.44, 1.1, 0.09, 0.2, 0.32, 0xe8b535)
    }
    box(-4.44, 3.27, 16.42, 0.29, 10.02, 10.38, 0xfbc331)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 24; i++) {
        const x = 1.27 + i * 0.47,
          y = 3.42 * (j + 1) - i * 0.1425
        box(x, 2.89, 0.47, 1.56, y - 0.19, y, stone)
      }
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.45
      box(x, 4.17, 1.03, 0.32, 0.032, 0.18, 0xdda92c)
      for (const s of [-1, 1]) box(x + s * 0.29, 4.17, 0.17, 0.35, 0.028, 0.187, 0x35363a)
    }
  }
  {
    const { box, windows, d, tree, flat, face, bar } = site(47, 1166, -2232, -0.448)
    box(0, -1, 27, 23, 8, 24, 0xc9c8b9)
    box(0, -1, 27.8, 23.8, 23.87, 24.27, 0x85978c)
    // Ground level runs back behind the projection of the pavement kiosk.
    box(-7.23, 16.17, 16.4, 1.09, 5.15, 7.23, 0x5c7d8a)
    face(-7.23, 16.73, 16.1, 5.34, 7, 0x436779)
    for (let i = 0; i < 16; i++) face(-14.3 + i * 0.89, 16.75, 0.46, 5.76, 6.51, 0xbdc3b6)
    for (let j = 0; j < 4; j++) {
      const y = 10.1 + j * 3.18
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 4.27
        if ((i + j) % 3) continue
        box(x + 0.43, 11.06, 0.92, 0.59, y, y + 0.51, 0x9b9992)
        face(x + 0.43, 11.37, 0.7, y + 0.071, y + 0.44, 0x535553)
        for (const h of [0.14, 0.26, 0.38]) face(x + 0.43, 11.38, 0.7, y + h, y + h + 0.032, 0xb5b1a3)
      }
    }
    // Patchwork metal panels and individual sash windows, facing the kiosk.
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 4.27
      for (let j = 0; j < 6; j++) {
        const y = 8.27 + 2.52 * j
        face(x, 11.15, 2.34, y, y + 0.89, (i + j) % 4 ? 0xaf7660 : 0xc48a70)
        for (let k = -1; k <= 1; k++) {
          face(
            x + k * 0.71,
            11.17,
            0.673,
            y + 1,
            y + 2.41,
            [0x3a5054, 0x535856, 0x777569, 0x464449][(i + j * 3 + k + 4) % 4]
          )
          face(x + k * 0.71, 11.195, 0.68, y + 1.83, y + 1.89, 0xb1aa9c)
        }
      }
    }
    // Overhead lamp arm and amber signal case above the kiosk.
    bar([-15.5, 7.03, 22], [-7, 7.29, 22], 0.092, 0xb18d43)
    bar([-15.5, 6.25, 22], [-10, 7.18, 22], 0.056, 0x906d3d)
    box(-7.13, 22, 0.6, 0.5, 5.55, 7.39, 0xb38632)
    for (const y of [5.91, 6.46, 7]) box(-7.13, 22.31, 0.4, 0.35, y - 0.18, y + 0.18, 0x262a2b)
    for (let i = -2; i <= 2; i++) {
      d.pole(i * 5.1, 0, 16.39, 0.078, 6.01, 0x8c7356)
      box(i * 5.1, 16.39, 4.97, 0.094, 5.91, 6.08, 0xdfd7bd)
      box(i * 5.1, 10.54, 0.097, 0.086, 7.95, 24.43, 0x7c7465)
    }
    box(-7, 11.7, 12.64, 1.98, 6.09, 6.54, 0x7b8792)
    for (let i = 0; i < 3; i++) tree(-12 + i * 6, 17.72, 1.85)
    for (let i = -2; i <= 2; i++) {
      const x = i * 6
      box(x, 15.04, 5.95, 1.2, 2.7, 4.8, 0xac674d)
      windows(x, 15.71, 5.84, 4.83, 6.68, 0x385d69, 3, 1)
      box(x, 15.41, 6, 2.15, 6.72, 7, 0xd8d9cd)
    }
    tree(10, 22.8, 9.5, true)
    tree(15, 22.8, 11, true)
    tree(-10.3, 22, 8.5)
    for (let k = 0; k < 9; k++) {
      const cable = (i) => [-15.5 + 3.45 * i, 7.46 - 0.79 * sin((i * Math.PI) / 9), 22.03]
      bar(cable(k), cable(k + 1), 0.03, 0x29292a)
    }
    box(-7, 22.69, 5.1, 0.62, 2.5, 2.75, 0x853733)
    for (let i = 0; i < 6; i++) box(-7, 22.45, 4.18, 0.12, i * 0.14, 0.04 + i * 0.14, 0x6c6b69)
    flat(0, 17, 48, 10, 0.091, 0xb9a993)
    box(-7, 21, 4.2, 2.7, 0, 2.72, 0xa2a297)
    box(-7, 21, 4.8, 3.26, 2.72, 2.98, 0x8b3935)
    windows(-7, 22.37, 3.72, 0.78, 2.38, 0x48433a, 4, 1)
    for (const x of [-15.5, 15.5]) {
      d.pole(x, 0, 22, 0.19, 7, metal)
      box(x, 22, 0.34, 0.34, 6.97, 7.24, 0xc89137)
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 4.27
      box(x, 10.6, 2.17, 0.32, 8, 24, i % 2 ? 0xb9927d : 0xae846b)
      windows(x, 10.82, 2.17, 9, 23.7, 0x647371, 2, 6)
      for (let j = 0; j < 6; j++)
        box(x, 10.9, 2.25, 0.46, 10.41 + j * 2.45, 11.4 + j * 2.45, 0xb9795f)
    }
    for (const s of [-1, 1]) d.pole(s * 11, 0, 15, 0.21, 8.2, stone)
    box(0, -1, 28, 24, 24, 24.36, 0xa19279)
    for (const s of [-1, 1]) {
      const p = (x, h) => [13.57 * s, h, x]
      uvQuad(d, p(-11, 9), p(9, 9), p(9, 23), p(-11, 23), 0xdcb58a, -256.01, 0.01, -4.98, 4.98)
    }
  }
  {
    // Torre Loreto's projecting, faceted stair and stepped parking deck.
    const { box, d, windows, bar, band, scrub, face, surface } = site(49, 1276, -1308, 0.85)
    const limestone = 0xc6ae93
    surface.floor('pavers', 4, 5.5, 35, 11, 0.06, 10, 4, 0xcfcbc5)
    for (let j = 0; j < 3; j++) {
      const y = 4.57 + 3.53 * j
      for (let i = 0; i < 3; i++) box(3.2 + i * 7.6, 4.35, 7.47, 0.19, y, y + 0.19, 0xd6baa1)
    }
    for (let j = 0; j < 8; j++) scrub(-5.71 + j * 1.32, 6.11, 0.74 + 0.63 * cos(j * 5), 0xc0cb9c)
    box(-1.1, 9, 0.46, 0.46, 0, 1.24, 0x706e60)
    bar([-1.1, 10, 9], [-1.1, 11.55, 9], 0.053, stone)
    bar([-2.21, 10.5, 9], [0.01, 10.5, 9], 0.074, stone)
    // Set the stair behind a glazed entrance instead of a blank plinth.
    box(-6, 0.25, 12, 1.45, 0, 18, limestone)
    windows(-5.06, 1.04, 9.92, 0.11, 4.42, 0x253343, 8, 2)
    box(-4.68, 2.3, 11.36, 4.61, 3.74, 4.31, 0x6d6556)
    for (const x of [-9.9, -6.42, -2.85, 0.49]) d.pole(x, 0, 4.31, 0.17, 3.95, 0xbcb7ac)
    box(-6.06, 4.41, 7.8, 0.73, 3.72, 4.32, 0x847665)
    for (const y of [3.84, 4.18]) face(-6.06, 4.79, 7.75, y, y + 0.061, 0xd4cabc)
    for (let i = 0; i < 3; i++) {
      const x = 3.65 + 5.25 * i
      box(x, 4.43, 5.13, 0.21, 2.51, 3.58, [0x3b6683, 0xbca883, 0xd1a942][i])
      face(x, 4.56, 4.86, 3.36, 3.44, 0xe1c8a3)
      face(x, 4.56, 4.86, 2.63, 2.72, 0xb1a790)
      windows(x, 4.51, 4.32, 0.37, 2.42, 0x24313a, 4, 1)
    }
    windows(-5, 0.99, 9, 4.8, 17.9, 0x435167, 6, 6)
    box(-11.7, 0.87, 3.35, 3.1, 0.08, 20.4, limestone)
    for (let i = -2; i <= 2; i++) {
      const v = (u, y) => [-11.7 + 1.64 * sin(u * 0.63), y, 2.42 + 1.13 * cos(u * 0.63)]
      uvQuad(
        d,
        v(i - 0.5, 1.3),
        v(i + 0.5, 1.3),
        v(i + 0.5, 17.83),
        v(i - 0.5, 17.83),
        0x496788,
        -768.01,
        0.01,
        -0.98,
        7.98
      )
    }
    band(-11.7, 2.38, 1.63, 17.82, 1.63, 20.48, limestone)
    band(-11.7, 2.38, 1.64, 20.47, 0, 21.18, limestone)
    box(-11.7, 4, 0.7, 0.12, 19.14, 19.96, 0x433336)
    for (let i = 0; i < 3; i++) {
      const b = 3.56 + i * 3.5
      box(10.6, 0.75, 21, 2.41, b, b + 0.91, 0x9b806d)
      windows(10.6, 1.72, 20.8, b + 0.94, b + 3.45, 0x282e34, 11, 1)
    }
    for (let i = 0; i < 22; i++) box(8 - i * 0.29, 2.61, 0.3, 1.3, 0, 0.171 * (i + 1), 0xab9780)
    bar([8.1, 0.88, 3.3], [1.9, 4.51, 3.3], 0.08, metal)
    for (let j = 0; j < 3; j++) {
      const base = 3.34 + 3.53 * j
      box(11.2, 2.67, 21.44, 3.32, base, base + 1.23, 0xb7a58c)
      for (let k = -3; k < 4; k++) box(11.2 + 3 * k, 3.97, 0.21, 1.12, base, base + 3.54, stone)
      for (let k = 0; k < 3; k++)
        bar([0.5, base + 1.37 + k * 0.22, 4.25], [21.94, base + 1.37 + k * 0.22, 4.25], 0.042, metal)
    }
    d.pole(-1.1, 0, 9, 0.11, 10.2, stone)
    for (const x of [-2.4, 0.2]) {
      bar([-1.1, 9.42, 9], [x, 9.42, 9], 0.082, stone)
      d.pole(x, 8.75, 9, 0.25, 0.56, white)
    }
    for (let j = -2; j <= 2; j++) d.pole(j * 4.9 + 10.66, 0, 2.03, 0.14, 11.1, stone)
    for (const [x, y] of [
      [1.1, 4.58],
      [9, 8.11],
      [1.1, 11.64],
    ]) {
      box(x, 4.02, 1.86, 2.21, y - 0.36, y, 0xa29584)
      box(x + 0.78, 4.82, 0.26, 0.36, 0.04, y, 0xada08c)
      bar([x - 0.9, y + 1.09, 5.11], [x + 0.9, y + 1.09, 5.11], 0.055, metal)
      for (const u of [-0.89, 0.89]) bar([x + u, y, 5.11], [x + u, y + 1.09, 5.11], 0.043, metal)
    }
    for (let j = 0; j < 2; j++) {
      const y = 4.58 + j * 3.53,
        start = j ? 9 : 1.1,
        end = j ? 1.1 : 9
      bar([start, y, 4.59], [end, y + 3.53, 4.59], 0.22, 0x997d65)
      for (const h of [0.41, 0.74, 1.08])
        bar([start, y + h, 4.68], [end, y + h + 3.53, 4.68], 0.036, metal)
      for (let k = 0; k < 12; k++) {
        const x = start + ((end - start) * k) / 12,
          step = y + (3.53 * k) / 12
        box(x, 4.37, 0.72, 0.86, step - 0.17, step + 0.08, 0x988574)
        bar([x, step, 4.7], [x, step + 1.07, 4.7], 0.035, metal)
      }
    }
  }
  {
    const { d, box, tree, band, windows, flat, label } = site(54, 1272, 812, -2.055)
    flat(0, 9, 44, 17, 0.091, 0xb4a995)
    box(0, 2, 35, 8, 7.07, 8.62, 0xe2d9bf)
    box(0, 4, 35, 4.5, 3.35, 4.42, 0xd6c7a1)
    windows(0, 6.26, 19, 0.14, 3.37, 0x24303a, 9, 2)
    box(0, 7.3, 9, 3.5, 6.67, 7.4, 0x412c28)
    for (let j = -3; j <= 3; j++) box(j * 1.2, 8.5, 0.32, 0.21, 6.59, 6.71, 0xf1e6c6)
    box(0, 7, 35, 0.28, 0.04, 0.26, 0xffc543)
    windows(0, 6.12, 21, 4.41, 6.91, 0x433731, 10, 1)
    box(0, 6.62, 10.4, 0.42, 3.44, 6.19, 0x392921)
    // Shade for the vendor beside the market doors.
    d.pole(3.35, 0, 9.56, 0.042, 2.85, 0x645955)
    band(3.35, 9.56, 1.63, 2.39, 0.08, 2.93, 0xb73342, 10)
    band(3.35, 9.56, 1.63, 2.22, 1.63, 2.39, 0xe34856, 10)
    box(3.35, 9.54, 1.47, 0.88, 0.13, 0.89, 0x525553)
    box(3.35, 9.54, 1.55, 0.94, 0.89, 0.97, 0xb6aca0)
    for (let j = 0; j < 7; j++)
      d.pole(2.78 + j * 0.17, 0.97, 9.71, 0.064, 0.21, j % 2 ? 0xb74634 : 0xd9a655)
    label('SANTO TOMÉ', 0, 4.02, 6.88, 7.1, 0.88, '#5c3028', '#f2ddaa')
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) box(s * (3.12 + j * 2.93), 6.6, 0.3, 0.45, 0, 3.48, 0xe1d7c4)
      windows(s * 1.52, 6.64, 2.96, 0.16, 3.37, 0x263e42, 3, 2)
      box(s * 0.14, 6.76, 0.058, 0.08, 1.16, 1.83, 0xc9c8bd)
      label(
        s > 0 ? 'PANADERÍA' : 'OFERTAS',
        s * 7.7,
        2.9,
        6.94,
        3.06,
        0.54,
        s > 0 ? '#9a4818' : '#396645'
      )
      tree(s * 11.4, 9.4, 2.2)
    }
    for (let i = 0; i < 5; i++) flat(0, 8 + i * 1.26, 3.4, 0.44, 0.107, 0xede8d4)
    for (const side of [-1, 1]) {
      d.pole(side * 9, 0, 5.7, 0.6, 5.9, stone)
      tree(side * 10, 9, 10, true)
      tree(side * 14, 8, 8, true)
    }
    for (let j = -5; j <= 5; j++) {
      box(j * 0.86, 8.86, 0.058, 0.08, 4.47, 6.78, 0x342c2b)
      box(j * 0.86, 8.81, 0.14, 0.21, 6.52, 6.61, 0xffedc4)
      box(j * 0.86, 7.91, 0.13, 0.21, 6.52, 6.61, white)
    }
    flat(0, 12.7, 28, 1.55, 0.105, 0x9b9180)
    box(0, 13.6, 32, 0.21, 0.04, 0.15, 0xf2b732)
    band(12, 5, 2.37, 0, 2.37, 8.46, 0xf0e0bd)
    band(12, 5, 2.38, 8.47, 0, 8.47, 0xd9ccb6)
  }
  {
    const { box, bar, flat, d, label, face, surface } = site(55, -3018, 2274, 0)
    // Unare. A long double aisle under a sloping corrugated canopy. The
    // shutters and display cases share the same bay spacing as the trusses.
    flat(0, 0, 16, 32, 0.092, 0x6f6961)
    for (let i = -7; i <= 7; i++) flat(0, i * 2, 16, 0.036, 0.098, 0x544d46)
    for (let k = -5; k <= 5; k++) flat(k * 1.4, 0, 0.024, 32, 0.101, 0x5c504a)
    surface.floor('polished', 0, 0, 15.87, 31.96, 0.115, 4, 7.3, 0xc0b8ae)
    for (let j = 0; j < 6; j++) {
      const z = 11.83 - j * 4.63
      flat(-0.1, z, 1.32, 0.71, 0.123, 0x403736)
      flat(-0.1, z, 1.28, 0.66, 0.128, 0x6c6962)
      for (const s of [-1, 1]) flat(s * 0.5 - 0.1, z, 0.049, 0.24, 0.137, 0x352e2a)
      for (let i = -4; i <= 4; i++) {
        flat(-2.34 + i * 0.075, z, 0.037, 0.28, 0.131, 0x413b36)
        flat(
          0.22 * sin(i * 3.27 + j),
          z + 1.13 + 0.38 * cos(i * 3.2),
          0.023 + 0.014 * cos(i),
          0.056,
          0.13,
          0x493e3b
        )
      }
    }
    // One pitched plane over the passage, with a clerestory over the stalls.
    const roof = (x) => 4.91 - 0.115 * x
    for (const s of [-1, 1]) {
      d.quad(
        [0, roof(0), -15.5],
        [s * 7, roof(s * 7), -15.5],
        [s * 7, roof(s * 7), 15.5],
        [0, roof(0), 15.5],
        0x17524c
      )
      for (let j = 0; j < 64; j++) {
        const x = j * 0.11 * s,
          y = roof(x) - 0.048
        box(x, 0, 0.037, 31, y - 0.041, y + 0.014, 0x7b9d91)
      }
      for (let j = 0; j < 4; j++) {
        const x = j * 2 * s,
          y = roof(x) - 0.117
        box(x, 0, 0.13, 31, y - 0.19, y, 0x386273)
      }
      box(s * 5.06, 0, 1.81, 30, 0.13, 1.94, 0xc6f457)
      box(s * 5.06, 0, 1.85, 30, 0.11, 0.55, 0xe56c58)
      for (let i = -5; i <= 5; i++) {
        const z = i * 2.8
        const h = roof(4.11 * s)
        box(4.11 * s, z, 0.135, 0.131, 0, h - 0.12, 0x31627b)
        bar([s * 4.08, h - 0.19, z], [0, roof(0) - 0.19, z], 0.093, 0x355f75)
        bar([s * 4.08, h - 1.15, z], [s * 2.3, roof(2.3 * s) - 0.27, z], 0.053, metal)
        const y = roof(1.58 * s) - 0.36
        box(s * 1.58, z, 0.48, 0.22, y, y + 0.066, 0xffffee)
        surface.floor('lamp', s * 1.58, z, 0.61, 0.31, y - 0.012, 1, 1, 0xfffceb)
        box(s * 1.58, z, 0.54, 0.24, y + 0.061, y + 0.141, metal)
        if (s > 0) {
          const mesh = (dz, b) => [4.07, b, z + dz]
          surface(
            'grill',
            [mesh(-1.32, 3.15), mesh(1.32, 3.15), mesh(1.32, 4.16), mesh(-1.32, 4.16)],
            2.9,
            1.6,
            0x465c67
          )
          box(4.07, z, 0.053, 2.73, 3.12, 3.17, 0x495d68)
          bar([4.03, 3.13, z], [3.89, 1.84, z], 0.015, 0x232532)
          bar([3.89, 1.84, z], [3.61, 1.52, z + 0.16], 0.016, 0x232532)
        }
      }
    }
    for (let i = -5; i <= 5; i++) {
      const z = i * 2.8
      if (i % 3 !== 0) {
        box(-4.34, z, 0.42, 2.54, 0.12, 3.43, 0xb5b4a9)
        const shutter = (u, y) => [-4.11, y, z + u]
        surface(
          'shutter',
          [shutter(1.26, 0.17), shutter(-1.26, 0.17), shutter(-1.26, 3.32), shutter(1.26, 3.32)],
          1,
          1
        )
        box(-4.09, z, 0.063, 0.14, 0.17, 0.35, 0x413d39)
        box(-4.09, z, 0.044, 2.55, 0.13, 0.19, metal)
      } else {
        box(-4.35, z, 0.48, 2.54, 0.18, 3.51, 0x23313b)
        box(-3.91, z, 0.77, 2.38, 0.09, 1.13, 0x82614b, 0xd5b696)
      }
      box(-4.21, z, 0.45, 2.62, 3.31, 3.86, i % 2 ? 0xeeb35b : 0xac472b)
      if (i % 2) {
        // Blue plastic seat beside the shutter.
        box(-3.32, z - 0.76, 0.47, 0.47, 0.43, 0.49, 0x205668)
        box(-3.32, z - 0.98, 0.47, 0.056, 0.49, 0.89, 0x1b495c)
        for (const u of [-0.18, 0.18])
          for (const w of [-0.18, 0.18])
            bar(
              [-3.32 + u, 0.462, z - 0.76 + w],
              [-3.32 + 1.16 * u, 0.115, z - 0.76 + 1.16 * w],
              0.028,
              0x255f67
            )
      }
    }
    for (let k = 0; k < 6; k++) {
      const z = 8.63 - k * 3.95
      const x = 2.61
      box(x, z, 3.6, 1.51, 0.14, 0.6, 0x8c928b, 0x91aaa2)
      face(x, z + 0.773, 3.44, 0.23, 0.57, 0x5f786c)
      box(x, z - 0.45, 3.58, 0.59, 0.56, 1.74, 0x6d7f7a)
      surface.wall('aluminum', x, z + 0.78, 3.44, 0.23, 0.57, 1, 1, 0x96aeae)
      box(x, z + 0.31, 3.43, 0.76, 0.59, 0.72, 0xb2c0c0, 0xe0e4de)
      for (let i = -9; i <= 9; i++) {
        const u = x + i * 0.166
        if (k % 2 === 0) {
          // Catch on a bed of ice. Each fish has a dark back, belly and tail.
          const pt = (dx, b, w) => [u + dx, b, z + w]
          const h = 0.83 + 0.07 * sin(i * 6.98)
          const nose = pt(0.029, h, 0.64),
            tail = pt(-0.023, 0.89, 0.04),
            top = pt(0, h + 0.128, 0.31)
          for (const side of [-1, 1]) {
            const rib = pt(0.082 * side, h, 0.38)
            d.tri(nose, rib, top, i % 3 ? 0xc7e1e8 : 0x8eafb5)
            d.tri(tail, rib, top, 0x98adb6)
            d.tri(nose, rib, pt(0, 0.708, 0.31), 0xd0d9d8)
          }
          d.tri(tail, pt(0.078, 0.924, -0.094), pt(-0.078, 0.924, -0.094), 0x777f7c)
        } else
          box(
            u,
            z + 0.28,
            0.153,
            0.58,
            0.72,
            0.92 + 0.066 * sin(i * 3.82),
            i % 2 ? 0xb15e4d : 0xdb8b5a
          )
        if (i % 4 === 0) {
          box(u, z + 0.16, 0.095, 0.044, 1.32, 1.39, 0xffffff)
          box(u, z + 0.16, 0.027, 0.039, 1.38, 1.59, 0x404d4c)
          face(u, z + 0.195, 0.047, 1.31, 1.358, 0xffffef)
        }
      }
      for (let i = 0; i < 4; i++) {
        const u = x - 1.21 + i * 0.8
        box(u, z + 0.59, 0.052, 0.12, 0.72, 0.85, metal)
      }
      box(x, z + 0.24, 3.44, 0.063, 1.56, 1.602, 0xffffea)
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 0.61
        bar([u, 1.62, z + 0.44], [u, 1.41, z + 0.46], 0.011, 0x2c3633)
        box(u, z + 0.47, 0.081, 0.071, 1.32, 1.41, 0xf9ffff)
        surface.wall('lamp', u, z + 0.515, 0.135, 1.265, 1.427, 1, 1, 0xe6faff)
      }
      for (const w of [-1.75, -0.61, 0.61, 1.75])
        bar([x + w, 0.61, z + 0.74], [x + w, 1.62, z + 0.29], 0.042, metal)
      for (const offset of [-1, 0, 1]) {
        const u = x + offset * 1.16
        d.quad(
          [u - 0.34, 0.67, z + 0.74],
          [u - 0.27, 0.67, z + 0.74],
          [u + 0.31, 1.6, z + 0.29],
          [u + 0.24, 1.6, z + 0.29],
          0xc0cece
        )
      }
      box(x, z + 0.75, 3.59, 0.057, 0.58, 0.66, metal)
      box(x, z + 0.26, 3.59, 0.11, 1.61, 1.73, 0xb9b9b5)
      box(x, z, 3.61, 0.68, 1.71, 1.78, 0x526566)
    }
    box(0, -9.57, 8.04, 0.12, 3.15, 4.11, 0x386968)
    label('MERCADO DE UNARE', 0, 3.63, -9.48, 5.87, 0.64, null)
    box(0, 15.35, 9, 0.16, 4.26, 5.33, 0x304c48)
  }
  {
    // The library's curved blue bay is supported on a central ochre spine.
    const { d, box, face, surface } = site(62, 2011, -96, -2.482)
    box(0, 0.32, 29, 0.97, 0, 21, 0x923b2c)
    for (const s of [-1, 1]) {
      box(s * 9.3, 1.08, 8.69, 1.45, 0, 21.2, 0x61333c)
      surface.wall('brick', s * 9.3, 1.83, 8.69, 0, 21.2, 5.25, 16, 0x777ee8)
      surface.wall('brick', s * 4.29, 1.83, 1.44, 0, 21.2, 0.88, 16, 0x777ee8)
      for (let j = 1; j < 5; j++) {
        const y = j * 4.52
        box(s * 8.68, 1.852, 9.8, 0.032, y, y + 0.06, 0x764954)
      }
      box(s * 8.81, 1.97, 0.91, 0.33, 0.1, 21.3, 0x454853)
      for (let j = 0; j < 4; j++) {
        const y = 5 * j + 0.38
        face(s * 8.81, 2.15, 0.73, y, y + 3.87, 0xa9c8e5)
        box(s * 8.81, 2.14, 0.78, 0.34, y + 3.91, y + 4.11, shadow)
      }
      for (let i = 0; i < 4; i++) face(s * 12.8, 1.85, 1.09, i * 5 + 0.4, i * 5 + 3.2, 0xc8c9d5)
    }
    for (const s of [-1, 1]) {
      face(s * 12.8, 1.74, 1.1, 0.4, 20.4, 0x708596)
      box(s * 14, 1.55, 0.84, 1.35, 0, 21.5, stone)
    }
    const point = (i, y, r = 1) => [
      3.69 * r * sin((i * Math.PI) / 16),
      y,
      1.04 + 3 * r * cos((i * Math.PI) / 16),
    ]
    for (let j = 0; j < 4; j++) {
      const y = j * 5 + 0.2
      for (let i = -8; i < 8; i++) {
        const a = point(i, y),
          b = point(i + 1, y)
        uvQuad(
          d,
          a,
          b,
          point(i + 1, y + 4.4),
          point(i, y + 4.4),
          [0x4567b4, 0x6082c5, 0x4463ae, 0x486bb8][(i + 8) % 4],
          -1792.01,
          0.01,
          -0.98,
          1.98
        )
        const frame = (u, v) => point(u, v, 1.008)
        d.quad(
          frame(i, y),
          frame(i + 0.057, y),
          frame(i + 0.057, y + 4.4),
          frame(i, y + 4.4),
          0x1f2f45
        )
        for (const k of [1.96, 3.6])
          d.quad(
            frame(i, y + k),
            frame(i + 1, y + k),
            frame(i + 1, y + k + 0.042),
            frame(i, y + k + 0.042),
            0x222d40
          )
        d.quad(
          point(i, y + 4.4, 1.08),
          point(i + 1, y + 4.4, 1.08),
          point(i + 1, y + 4.94, 1.08),
          point(i, y + 4.94, 1.08),
          0x202431
        )
        d.tri(point(i, y + 4.4, 1.08), point(i + 1, y + 4.4, 1.08), [0, y + 4.4, 1], 0x29252d)
      }
    }
    for (let i = -8; i < 8; i++) {
      d.quad(
        point(i, 19.84, 1.26),
        point(i + 1, 19.84, 1.26),
        point(i + 1, 21.2, 1.28),
        point(i, 21.2, 1.28),
        0x394050
      )
      d.tri(point(i, 19.84, 1.26), point(i + 1, 19.84, 1.26), [0, 19.84, 1], 0x242632)
    }
    box(0, 4.32, 0.34, 0.51, 0, 21, 0x937444)
    face(0, 4.59, 0.19, 0.15, 21, 0xc3a264)
  }
  {
    const { d, box, bar, flat, face, stoneSurface, scrub, surface } = site(70, 869, -72, -2.38, 93)
    // Coarse cast panels with separate concrete lifts, form ties and
    // irregular drips beneath the top row of reinforcing bars.
    function formwork(x, z, w, h, angle, tint) {
      const point = (t, y) => [x + t * cos(angle), y, z + t * sin(angle)]
      const L = -w / 2,
        R = w / 2
      uvQuad(
        stoneSurface,
        point(L, 4.14),
        point(R, 4.14),
        point(R, h),
        point(L, h),
        tint,
        x * 0.21,
        z * 0.63,
        w * 0.25,
        (h - 4.14) * 0.107
      )
      for (let j = 0; j < 4; j++) {
        const y = 4.32 + (j * (h - 4.5)) / 4
        bar(point(L, y), point(R, y), 0.022, 0x776454)
        for (const t of [-w * 0.31, w * 0.31]) {
          const p = point(t, y + 0.28)
          d.pole(p[0], p[1], p[2], 0.055, 0.074, 0x594637)
        }
      }
      for (let j = 0; j < 11; j++) {
        const a = L + (w * (j + 0.5)) / 11
        const y = h - 0.25 - 0.81 * (1 + sin(x * 3 + j * 14.5))
        const u = point(a, h),
          v = point(a + 0.028, y)
        const offset = (p) => [p[0] - 0.014 * sin(angle), p[1], p[2] + 0.014 * cos(angle)]
        bar(offset(u), offset(v), 0.018 + 0.027 * (1 + sin(j + z)), j % 2 ? 0x937153 : 0x8b7766)
      }
    }
    const cement = 0xa89382,
      iron = 0x714831
    // Unfinished cathedral, block 24. A low open podium and twin shear
    // walls, with raw reinforcement extending above the poured concrete.
    flat(0, 0, 58, 55, 0.12, 0xa58d75)
    flat(0, 33, 60, 12, 0.104, 0xc3804c)
    surface.floor('soil', 0, 34, 59, 12.82, 0.154, 12.1, 3.7, 0xdea86e)
    surface.floor('brick', 0, 0, 55, 29, 4.14, 14, 9, 0x97938a)
    for (let j = 0; j < 94; j++) {
      const x = 31 * sin(j * 46.27),
        z = 38.25 + cos(j * 17.64) * 1.79
      surface.wall(
        'grass',
        x,
        z,
        1.17 + 0.42 * sin(j),
        0.06,
        0.46 + 0.28 * cos(j * 7.29),
        1,
        1,
        0xdbb474
      )
      if (j % 3 === 0)
        box(x, z, 0.39, 0.27, 0.064, 0.22 + 0.043 * sin(j * 7.31), 0x875738, 0xab7851, j * 0.43)
    }
    for (let j = 0; j < 15; j++) {
      const x = -26 + j * 3.6
      bar([x, 3.51, 25.26], [x + 0.03, 4.94 + 0.27 * sin(j), 25.42], 0.052, 0x5c4334)
      bar([x, 4.86, 25.41], [x + 2.19, 3.57, 25.42], 0.033, 0x5e422d)
    }
    box(0, -2, 57, 55, 3.49, 4.13, 0x99806b, 0xb0a091)
    box(0, 0, 55, 27, 0, 3.51, 0x3a3231)
    for (let i = -6; i <= 6; i++) {
      const x = i * 4.36
      for (const z of [-27, -19, 17.5, 24.8]) box(x, z, 0.65, 0.58, 0.06, 3.67, cement)
      box(x, 23, 0.63, 5, 0.15, 0.59, cement)
      if (i === 3 || i === 4) {
        box(x + 1.64, 23.51, 3.81, 1.98, 0.12, 3.5, 0xced0c5)
        surface.wall('concrete', x + 1.64, 24.52, 3.7, 0.13, 3.5, 1, 1, 0xfffbef)
      }
      if (i < 0) bar([x, 3.04, 24.98], [x + 2.18, 0.25, 23.72], 0.04, 0x61483a)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const z = 21 - i * 4.24,
          x = s * (15.6 - 0.19 * i),
          h = 12.92 - i * 0.51
        box(x, z, 1.54, 4.31, 4.12, h, i % 2 ? 0x978779 : 0x9f8c79)
        box(x, z + 2.01, 1.81, 0.25, 4.11, h + 0.04, 0x8c7666)
        formwork(x - 0.788 * s, z - 0.14, 3.94, h, -s * Math.PI * 0.5, i % 2 ? 0x695c4e : 0x7d7264)
        for (let k = 0; k < 6; k++)
          d.pole(x, h, z + 1.81 - k * 0.67, 0.048, 1.9 + 0.75 * sin(k * 37 + i), iron)
        if (i % 2 === 0) box(x + s * 0.82, z, 0.091, 4.11, 6.66, 6.78, 0x7d7169)
      }
      for (let i = s < 0 ? 1 : 0; i < (s < 0 ? 2 : 4); i++) {
        const x = s * (13 + i * 2.51),
          h = 11.4 + 0.54 * i
        box(x, 22, 2.58, 1.56, 4.13, h, cement)
        box(x - 1.23, 22.87, 0.14, 0.31, 4.13, h, 0x847563)
        formwork(x, 22.81, 2.51, h, 0, i % 2 ? 0xc5ac99 : 0xd7bea8)
        for (let j = 0; j < 6; j++)
          d.pole(x + 1.08 - j * 0.41, h, 22.23, 0.043, 2 + 0.74 * cos(j * 6.2 + i), iron)
      }
    }
    for (const [x, h, z] of [
      [-40, 31, -40],
      [-29, 39, -37],
      [-23, 31, -43],
      [-14, 27, -35],
      [-6, 33, -44],
    ]) {
      for (const s of [-1, 1]) d.pole(x + s * 0.48, 0, z, 0.073, h, metal)
      for (let j = 0; j < h - 1; j += 1.45)
        bar([x - 0.48, j, z], [x + 0.48, j + 1.45, z], 0.039, metal)
      for (const y of [h - 2, h - 4, h - 6]) {
        box(x, z, 1.38, 0.61, y, y + 0.41, metal)
        box(x - 0.42, z + 0.23, 0.33, 0.31, y - 0.59, y + 0.95, 0x706c67)
      }
      d.pole(x, h, z, 0.041, 1.94, metal)
    }
    for (let i = -12; i <= 12; i++) {
      const x = i * 2.66
      bar([x, 0, 38], [x, 2.48, 38], 0.047, metal)
      bar([x, 2.48, 38], [x, 2.77, 38.37], 0.042, metal)
      for (let j = 0; j < 6; j++)
        for (const s of [-1, 1])
          bar([x + 0.43 * j, 0.15, 38], [x + 0.43 * j + s * 1.94, 2.44, 38], 0.009, 0x714e37)
    }
    bar([-32, 2.41, 38], [32, 2.41, 38], 0.041, metal)
    for (let i = -7; i <= 7; i++) {
      const x = i * 3.83
      box(x, 24.9, 0.23, 0.1, 3.5, 4.33, 0x725343)
      bar([x, 4.13, 24.8], [x + 0.21, 5.09 + 0.29 * sin(i), 24.8], 0.032, iron)
    }
    for (const h of [5.9, 8.1, 10.2]) box(16.7, 22.8, 10, 0.18, h, h + 0.086, 0x897263)
    surface.wall('fence', 0, 38.08, 63.9, 0.07, 2.46, 21, 1.3, 0xd49e76)
    surface.wall('brick', 23, 35.27, 12, 0.1, 2.12, 3, 1, 0xc68372)
    for (let j = 0; j < 13; j++) d.pole(-10 + j * 1.52, 4.11, -2, 0.063, 2.49 + sin(j) * 1.61, iron)
    box(23, 35, 12, 0.49, 0, 2.12, 0xaa543c)
    face(22, 35.26, 9, 0.28, 0.33, 0xcf8167)
    uvQuad(
      stoneSurface,
      [-28.5, 3.51, 25.52],
      [28.5, 3.51, 25.52],
      [28.5, 4.13, 25.52],
      [-28.5, 4.13, 25.52],
      0xc8b295,
      0,
      0,
      11,
      0.42
    )
    for (let i = 0; i < 45; i++) {
      const x = 29.21 * sin(i * 7.43),
        z = 38.7 + 2.31 * cos(i * 2.17)
      scrub(x, z, 0.19 + 0.32 * (1 + cos(i * 28.21)), i % 3 === 0 ? 0x74663d : 0x977749)
    }
    for (let i = 0; i < 14; i++) {
      const x = -30.21 + i * 4.44
      box(x, 38, 0.17, 0.19, 0, 2.86, 0x6a4b34)
      bar([x, 2.71, 38], [x + 0.14, 3.19, 38.48], 0.048, iron)
    }
    bar([-30.21, 3.14, 38.42], [27.66, 3.14, 38.42], 0.018, iron)
    // Rust below the projecting bars and ties across the raw form joints.
    for (const side of [-1, 1]) {
      for (let j = side < 0 ? 7 : 0; j < (side < 0 ? 14 : 28); j++) {
        const x = side * (11.81 + j * 0.355)
        const h = 11.38 + 0.54 * Math.floor(j / 7)
        const y = h - 1.1 - 1.01 * sin(x * 52)
        face(x, 22.879, 0.054 + 0.037 * cos(x * 19.2), y, h, 0x746153)
        if (j % 3 === 0) bar([x, h, 22.69], [x + 0.24 * sin(j), h + 1.88, 22.69], 0.029, iron)
      }
      for (let y = 5.48; y < 10.8; y += 1.41) {
        face(side < 0 ? -15.5 : 16.9, 22.91, side < 0 ? 2.53 : 10.22, y, y + 0.045, 0x8f7160)
      }
      for (let j = 0; j < 10; j++) {
        const x = side * (16.46 - 0.19 * j),
          z = 20 - j * 4.27,
          h = 12.79 - j * 0.51
        bar([x, 5.3, z], [x, h, z], 0.053, 0x7f6451)
        bar([x, h, z], [x - 0.19 * side, h - 0.51, z - 4.27], 0.091, 0x695448)
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = -28.3 + i * 3.14
      d.tri(
        [x, 0.11, 39.84],
        [x + 1.79, 0.18, 32.41],
        [x + 4.71, 0.12, 38.55 + 1.71 * sin(i * 8.44)],
        i % 2 ? 0x9c734e : 0xbf885f
      )
    }
  }

  {
    // CTE: tiered stair drums, perimeter fascia and exposed stair flights.
    const { d, band, box, bar, tree } = site(28, 3714, -1843, 0.026, 215)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        band(-91, side * 74, 18.14, i * 6 + 0.04, 18.14, i * 6 + 1.03, 0xf3c243, 36)
        band(-91, side * 74, 18.24, i * 6 + 5.23, 18.24, i * 6 + 5.54, 0x955924, 36)
      }
      for (let i = 0; i < 6; i++) {
        const z = side * (43 + i * 2)
        box(-116.8, z, 12.9, 1.93, 0, 1.2 + i * 0.87, 0xb6a792, stone)
        d.pole(-128, 0, z, 0.075, 9.6, 0x65767e)
        d.quad(
          [-128, 9.6, z],
          [-127.3, 9.4, z + 2.7],
          [-127.3, 8, z + 2.7],
          [-128, 8.22, z],
          [0xdfad20, 0x245791, 0xa63832][i % 3]
        )
      }
      for (let j = 0; j < 14; j++) {
        const t = (j - 7) * 0.189
        const rim = (a, r, y) => [sin(a) * r, y, side * (41 + cos(a) * r)]
        d.quad(
          rim(t, 108, 17),
          rim(t + 0.19, 108, 17),
          rim(t + 0.19, 108, 25),
          rim(t, 108, 25),
          0x383337
        )
        bar(rim(t, 110, 18), rim(t + 0.19, 110, 18), 0.42, 0x815844)
        bar(rim(t, 110, 22), rim(t + 0.19, 110, 22), 0.42, 0x815844)
        bar(rim(t, 110, 0), rim(t, 110, 25), 0.46, 0x203049)
        for (const h of [5, 10, 15, 20]) {
          bar(rim(t, 110, h), rim(t + 0.19, 110, h), 0.32, 0x193252)
          bar(rim(t, 110, h), rim(t + 0.19, 110, h + 4.6), 0.17, 0x495265)
        }
      }
    }
    for (let k = -8; k <= 8; k++) tree(-157, k * 12.8, 11 + cos(k * 2), true)
  }
  buildItalo({ site })
  {
    const { box, d, bar, windows, flat, surface, scrub } = site(37, -1347.8, 433.85, 0.344)
    surface.floor('pavement', 0, 34.5, 67, 10.2, 0.043, 14, 3, 0xaaabb3)
    surface.floor('pavement', 0, 49.5, 21, 19.8, 0.043, 4, 4, 0xaaabb3)
    for (const side of [-1, 1])
      for (const v of [31.95, 34.6, 37.25, 47.5, 50.4, 53.3]) {
        flat(6.19 * side, v, 4.63, 1.87, 0.05, 0x534d4b)
        flat(6.19 * side, v, 3.94, 1.7, 0.053, 0x2b2929)
      }
    for (let i = -4; i <= 4; i++) {
      const z = 14.09 - 0.0075 * (i * 5.74) ** 2
      box(5.74 * i, z, 5.71, 1.07, 7.81, 8.15, 0x423a37, 0x625a57, -Math.atan(0.015 * i * 5.74))
      d.pole(5.74 * i, 0, z, 0.12, 8.18, 0x675d58)
    }
    // The parking aisle points straight at the glazed doors.
    for (const z of [38.5, 47.8]) {
      flat(0, z, 0.59, 1.9, 0.082, white)
      d.tri([-1.02, 0.082, z - 0.61], [0, 0.082, z - 2.12], [1.02, 0.082, z - 0.61], white)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) flat(s * 6.5, 31 + i * 1.64, 5, 0.069, 0.08, 0xe6d49e)
      for (let j = 0; j < 9; j++) scrub(s * (31 + j * 1.05), 16, 1 + 0.33 * cos(j), 0xa7bb76)
      const x = s * 21
      d.pole(x, 0, 32, 0.094, 19, 0xcdb894)
      for (let k = 0; k < 4; k++)
        box(x + cos(k * 1.57) * 0.45, 32 + sin(k * 1.57) * 0.45, 0.51, 0.74, 18.68, 18.95, 0x555456)
    }
    // Bay lines and wheel stops at the end of the approach aisle.
    for (let j = -8; j <= 8; j++) box(j * 3.18, 35, 0.089, 5.69, 0.057, 0.072, white)
    for (let j = -8; j <= 8; j++) box(j * 3.18, 30.83, 3.11, 0.69, 0, 0.18, 0xb39d78)
    // Bowed steel truss roof in front of the entrance atrium.
    const curve = (x, y, offset = 0) => [x, y, 14 - 0.0075 * x * x + offset]
    for (let i = -8; i < 8; i++) {
      const l = i * 3.7,
        r = l + 3.7
      d.quad(
        curve(l, 8.23),
        curve(r, 8.23),
        curve(r, 16.55),
        curve(l, 16.55),
        i % 2 ? 0x231f24 : 0x292529
      )
      d.quad(curve(l, 16.55), curve(r, 16.55), [r, 16.55, -9], [l, 16.55, -9], 0x66605c)
      d.quad(curve(l, 8.23), curve(r, 8.23), [r, 8.23, -1], [l, 8.23, -1], 0x282126)
      // Dark horizontal louvres, exposed tie rods and continuous coping.
      for (let k = 0; k < 23; k++) {
        const y = 8.32 + k * 0.347
        d.quad(
          curve(l, y, 0.122),
          curve(r, y, 0.122),
          curve(r, y + 0.063, 0.048),
          curve(l, y + 0.063, 0.048),
          k % 4 ? 0x484249 : 0x615b5a
        )
      }
      bar(curve(l, 8.15, 0.16), curve(l, 16.54, 0.16), 0.09, 0x797476)
      bar(curve(l, 14.98, 0.21), curve(r, 14.98, 0.21), 0.11, 0x75838b)
      bar(curve(l, 8.37, 0.25), curve(r, 8.37, 0.25), 0.13, 0x65717a)
      bar(curve(l, 16.57), curve(r, 16.57), 0.14, metal)
      if (i % 2 === 0) {
        box(l + 3.7, curve(l + 3.7, 0, -1)[2], 0.98, 1.02, 0, 4.06, 0xbcae95)
        bar(curve(l, 7.16, -1), curve(l + 3.7, 4.3, -1), 0.085, white)
        bar(curve(l + 7.4, 7.16, -1), curve(l + 3.7, 4.3, -1), 0.085, white)
        bar(curve(l + 3.7, 0, -1), curve(l + 3.7, 8.41, -1), 0.18, white)
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        bar([s * 22, 7.7, 11], [s * (19 + j * 2), 13.24, 10], 0.089, 0x736457)
      box(s * 30, 3, 7.2, 8.3, 0, 15.6, 0x854a36)
      windows(s * 30, 7.24, 4.46, 2, 13.7, 0x372933, 3, 5)
    }
  }
  {
    const { d, box, label, windows, face } = site(40, 799, -964.4, 0.072)
    box(0, 1.09, 10.21, 0.64, 3.42, 3.77, 0x302934)
    for (const s of [-1, 1]) box(4.62 * s, 1.14, 0.31, 0.57, 0.01, 3.54, 0x222628)
    face(0, 1.14, 7, 0.45, 3.36, 0x536256)
    box(0, 0.74, 14, 0.62, 3.72, 10.07, 0x36242f)
    windows(0, 1.09, 9.2, 0.16, 3.54, 0x192e2c, 5, 2)
    // A fan of violet light strikes the rough split-face stone at
    // each end of the sign. Encode it on the masonry at build time.
    const wash = [0x342e23, 0x463236, 0x572347, 0x8f386a, 0xbe398f, 0xf566cf, 0xffade9]
    for (let j = 0; j < 39; j++) {
      const y = 3.74 + 0.144 * j
      for (let k = -4; k <= 4; k++) {
        const x = k * 1.5 - 0.75
        const seam = 0.7 + 0.52 * sin(8 * k + j * 6.7)
        for (const [l, r] of [
          [0, seam * 0.55],
          [seam * 0.55, seam],
          [seam, seam * 0.5 + 0.75],
          [seam * 0.5 + 0.75, 1.5],
        ]) {
          const t = Math.abs(x + (l + r) / 2)
          const light = 5.65 - (3.8 * Math.abs(5.43 - t)) / (1 + j * 0.044) - j * 0.042
          const noise = sin(k * 49 + j * 13 + l * 62)
          const c = wash[clamp(Math.round(light + 1.67 * noise + 0.44 * sin(14 * j + 7 * r)), 0, 6)]
          d.quad(
            [x + l, y, 1.08],
            [x + r - 0.024, y, 1.08],
            [x + r - 0.024, y + 0.127, 1.14 + 0.046 * noise],
            [x + l, y + 0.127, 1.14 + 0.045 * cos(j * 11 + k)],
            c
          )
        }
      }
    }
    for (let j = 0; j < 5; j++) box(0, 1.4, 13.6, 0.14, 9.45 + j * 0.14, 9.53 + j * 0.14, 0x492737)
    box(0, 1.44, 9.8, 0.18, 3.61, 3.75, 0x24272a)
    box(0, 1.47, 9.64, 0.18, 3.51, 3.6, 0x30513c)
    face(0, 1.24, 6.34, 0.24, 3.37, 0x465848)
    for (const s of [-1, 1]) {
      box(s * 4.61, 1.47, 0.19, 0.41, 0.04, 3.72, 0x191e20)
      box(s * 4.95, 1.28, 0.27, 0.53, 3.4, 3.89, 0x29282a)
      face(s * 4.95, 1.552, 0.146, 3.67, 3.75, 0xffd8ff)
    }
    label('Lagar’s', 0, 7.12, 1.28, 10.88, 4.08, null, '#100d13', '900', true)
    label('Lagar’s', 0, 2.15, 1.26, 5.34, 1.78, null, '#dedcc7', 'bold italic')
    for (let i = -1; i < 2; i++) d.pole(5 + i * 0.7, 0, 1.5, 0.09, 2.4, metal)
  }

  {
    const { d, box, windows, tree } = site(75, -798, 113, 0.345, 90)
    // Street podium continues around both corners of the twin glass wings.
    box(0, 0, 54, 54, 0.04, 9, 0xd6d1c5)
    for (const s of [-1, 1]) {
      const p = (x, y) => [27.09 * s, y, x]
      uvQuad(d, p(-26, 2), p(26, 2), p(26, 8.31), p(-26, 8.31), 0x293446, -768.01, 0.01, -29.98, 1.98)
      for (let j = -6; j <= 6; j++) box(s * 27.24, j * 4.32, 0.38, 0.28, 0, 8.6, stone)
    }
    // The projecting deck on the hotel's eastern return faces the avenue.
    for (const s of [-1, 1]) {
      box(26.76, s * 10, 5.34, 21, 8.37, 8.67, 0x625a51)
      for (let j = 0; j < 6; j++) {
        const z = (2.28 + j * 3.82) * s
        box(28, z, 0.59, 0.48, 0.14, 8.39, 0x958675)
        tree(29.5, z, 5.2 + 0.94 * sin(j))
      }
      for (let k = 0; k < 3; k++)
        box(29, s * 10, 0.15, 20, 8.79 + 0.41 * k, 8.86 + 0.41 * k, 0x555356)
    }
    windows(0, 27.12, 52, 3.1, 8.35, 0x212435, 30, 2)
    box(0, 0, 54.4, 54.4, 8.49, 9.26, white)
    for (let i = -6; i <= 6; i++) d.pole(i * 4.32, 0.03, 27.34, 0.13, 8.62, white)
    for (const s of [-1, 1]) {
      box(s * 25, 2, 4.61, 40, 8.96, 10.7, 0xbcb6ac)
      tree(s * 19, 29, 12, true)
      for (let n = 0; n < 6; n++) tree(s * (7 + n * 2.3), 30.4, 3)
      for (let j = 0; j < 4; j++) box(s * 2.47, -14 - j * 1.32, 1.63, 1.1, 62.42, 63.61, metal)
    }
  }
  for (const [id, x, z, h] of [
    [79, 174, 123, 51],
    [80, 400, 120, 42],
    [85, -376, 370, 63],
    [100, 274, 70, 37],
    [102, 85, -177, 50.3],
  ]) {
    const { d, box } = site(id, x, z, 0, h + 32)
    box(0, 0, 5.3, 4.4, h - 1, h + 0.85, 0x928979)
    rooftopMast(d, 0, 0, h + 0.85)
    if (id === 80 || id === 85)
      for (const s of [-1, 1]) {
        d.pole(s * 2.8, h, 1, 0.074, 12.7 + s, metal)
        for (let j = 0; j < 4; j++) box(s * 2.8, 1, 0.33, 0.33, h + 2 + j * 2, h + 3 + j * 2, stone)
      }
  }
  {
    const { box, flat, d, tree, windows, label, surface, scrub } = site(89, -3259, 1058.4, 0.446, 103)
    // Ochre terminal, columns and long, white drop-off canopy.
    flat(0, 10, 118, 21, 0.064, 0x968c7f)
    box(0, -1, 75, 3, 0, 9.74, 0xcda654, 0xcac4ba)
    windows(0, 0.58, 75, 0.18, 6.36, 0x1f292e, 61, 4)
    for (let i = -3; i <= 3; i++) box(3 + i * 11, 0.71, 1.07, 0.54, 0, 6.62, 0xd4ad58)
    box(0, 1.1, 75, 1, 6.3, 9.89, 0xe5b955)
    box(-18, 7, 27, 16, 5.42, 7.82, 0xb5babc)
    d.pole(-26, 0, 13.94, 0.32, 5.45, white)
    surface.wall('cladding', -18, 15.025, 26.99, 5.43, 7.82, 5, 1.8, 0xd0d5db)
    for (let i = 0; i < 9; i++) box(-5.1 - 3.09 * i, 15.04, 0.044, 0.05, 5.42, 7.82, 0x969a91)
    // Short mullions sit below the fascia. Leave both lines of lettering clear.
    for (let i = -5; i <= 5; i++) {
      const x = 3 + i * 2.06
      box(x, 1.54, 0.042, 0.16, 6.21, 6.67, 0xcc9d44)
      scrub(x, 5.42, 0.75 + 0.27 * cos(i * 13.1), 0xb9ce69)
    }
    for (let i = 0; i < 28; i++) {
      scrub(-15.42 + 1.28 * i, 5.88, 1.94 + cos(i * 2.36) * 0.69, 0x98b45c)
      if (i % 4 === 0) scrub(-15.42 + 1.28 * i, 23, 0.38, 0x84a33a)
      if (i % 3 === 2) tree(-4 + i * 0.78, 4.91, 3.12 + sin(i) * 1.19, true)
    }
    box(-18.1, 7, 19, 16, 5.25, 5.45, 0x848687)
    for (const x of [-21.4, -16.6, -11.9, -6.28]) {
      d.pole(x, 0.18, 13.96, 0.39, 5.11, 0x999da1)
      d.pole(x, 0, 13.96, 0.42, 0.26, 0x616362)
    }
    for (let i = 0; i < 4; i++)
      box(-10.7, 13.95 - i * 0.34, 11, 0.35, 0.06, 0.145 + i * 0.13, 0x91897e)
    box(2.5, 6.18, 18.3, 0.38, 0.11, 0.69, 0xead394, white)
    label('AEROPUERTO INTERNACIONAL', 4, 8.86, 1.83, 19.6, 1.34, null, '#24262b')
    label('MANUEL CARLOS PIAR', 4, 7.48, 1.83, 15.6, 1.38, null, '#24262b')
    for (const x of [-12.1, 0.45, 10.52]) {
      flat(x, 11.6, 4.54, 1.93, 0.072, 0x3a3432)
      flat(x, 11.6, 3.86, 1.77, 0.075, 0x252326)
    }
    for (const x of [-4, 13, 21, 28, 41, -38, -46]) {
      box(x, 4, 6, 3, 0.06, 0.6, 0xd1bb8a, 0x63812c)
      tree(x, 4, 6.6, true)
      tree(x + 2, 4, 2.2)
      tree(x - 2, 4, 2)
    }
    box(0, 16, 111, 0.3, 0, 0.14, 0xe8b238)
    surface.floor('soil', -2, 22.56, 41, 3.4, 0.082, 9, 2, 0xb09677)
    surface.floor('grass', -2, 24.35, 41, 2.8, 0.086, 9, 1, 0x91a86a)
    for (let i = -10; i <= 10; i++) flat(i * 5.35, 18.7, 0.12, 4.8, 0.072, 0xe9c453)
  }
  {
    const { d, box, bar, flat, windows, tree, surface } = site(90, -1878, 864, -0.391)
    flat(0, 8, 63, 24, 0.014, 0x79716a)
    flat(0, 22, 74, 14, 0.063, 0x6c6664)
    flat(0, 32, 24, 11, 0.065, 0x77716e)
    // Grass verges follow the radius of the bus loop. Break the puddle
    // into a worn outer rim, damp gravel and shallow, muddy water.
    surface.floor('concrete', -2, 28, 26, 31, 0.078, 6, 8, 0x817872)
    const shoulder = (i) => 11.2 - 2.46 * sin(i * 0.24)
    for (let i = 0; i < 16; i++) {
      const z = 26 + i * 1.32
      for (const s of [-1, 1]) {
        const x = s * shoulder(i)
        if (i < 15)
          surface(
            'concrete',
            [
              [x, 0.098, z],
              [s * 23, 0.098, z],
              [s * 23, 0.098, z + 1.32],
              [s * shoulder(i + 1), 0.098, z + 1.32],
            ],
            3.7,
            1,
            0x6c8036
          )
        box(x, z, 0.28, 1.43, 0, 0.2, 0xaea595, 0xc5b985, s * 0.39 * cos(i * 0.24))
      }
      const x = sin(i * 2) * 4.42
      d.tri([x - 1, 0.085, z], [x, 0.085, z + 0.6], [x + 1, 0.085, z + 1.34], 0x413c31)
    }
    flat(-3, 26.21, 32, 11, 0.077, 0x726762)
    windows(-9, 6.78, 43, 0.12, 4.1, 0x2c323b, 19, 1)
    for (let k = -4; k < 3; k++) box(k * 5, 6.92, 0.36, 0.32, 0, 6.03, stone)
    tree(-22, 16, 8.4, true)
    tree(25, 21, 8.7)
    const rim = (j, scale, y) => {
      const a = (j * TAU) / 32,
        r = scale * (1 + 0.14 * sin(7 * a) + 0.085 * cos(11 * a))
      return [-2.54 + 2.31 * r * cos(a), y, 31 + 1.23 * r * sin(a)]
    }
    for (let j = 0; j < 32; j++) {
      d.quad(
        rim(j, 1.4, 0.082),
        rim(j + 1, 1.4, 0.082),
        rim(j + 1, 1, 0.114),
        rim(j, 1, 0.114),
        j % 3 ? 0x584c41 : 0x5c5048
      )
      d.quad(
        rim(j, 1, 0.114),
        rim(j + 1, 1, 0.114),
        rim(j + 1, 0.83, 0.087),
        rim(j, 0.83, 0.087),
        j % 5 ? 0x393330 : 0x474344
      )
      d.tri([-2.54, 0.087, 31], rim(j, 0.83, 0.087), rim(j + 1, 0.83, 0.087), 0x715744)
      if (j % 3 === 1) {
        const [x, , z] = rim(j, 1.27 + 0.16 * sin(j), 0)
        flat(x, z, 0.13, 0.078, 0.12, 0x888078)
      }
    }
    for (let i = 0; i < 12; i++)
      flat(
        -1.42 + sin(i * 6.7) * 0.46,
        30.87 + i * 0.044,
        0.28 + 0.21 * sin(i * 26),
        0.047,
        0.09,
        i % 2 ? 0x949295 : 0x747881
      )
    // Finish the inside of the canopy at the waiting platforms.
    for (let j = -3; j < 4; j++) {
      const x = j * 10
      box(x, 7.02, 9.98, 0.29, 4.22, 5.96, 0x342e29)
      box(x, 8.52, 9.98, 0.38, 5.76, 6.07, 0x5b5247)
      for (const u of [-2.2, 2.2]) box(x + u, 7.35, 1.7, 0.17, 5.28, 5.36, 0xede6d5)
    }
    for (const x of [-12.56, 11.86]) {
      d.pole(x, 0, 24, 0.074, 8.14, 0x7b7773)
      bar([x, 8.08, 24], [x, 8.91, 25.16], 0.061, 0x8a8c86)
      box(x, 25.56, 0.28, 0.86, 8.82, 8.99, 0x545150)
    }
    tree(-14.64, 23.17, 8.12, true)
    for (let i = -4; i <= 4; i++) flat(i * 6, 8, 0.09, 23, 0.017, 0x685f59)
    for (let i = -3; i <= 2; i++) flat(i * 10, 11, 0.13, 10, 0.019, 0xcbb56f)
    windows(-7, 1.2, 28, 0.22, 4.23, 0x33414c, 16, 2)
    for (let j = -4; j <= 4; j++) {
      const x = j * 10
      for (const s of [-1, 1]) {
        const a = x + s * 5
        d.quad([a, 6.45, 10], [x, 8.57, 10], [x, 8.57, -9], [a, 6.45, -9], 0x574336)
        bar([a, 6.45, 10], [x, 8.57, 10], 0.29, 0x856246)
        bar([a, 5.96, 10], [x, 8.12, 10], 0.24, 0x423a31)
        bar([a, 5.96, 10], [a, 5.96, -7], 0.23, stone)
        bar([a, 6.57, 10], [x, 8.65, 10], 0.081, 0xa3442c)
        for (let n = 1; n < 5; n++)
          bar([x + n * s, 8.37 - 0.42 * n, 9.81], [x + n * s, 5.7, 9.81], 0.052, metal)
        d.tri([a, 6, 9.88], [x, 8.42, 9.88], [x, 6, 9.88], 0x272624)
      }
      d.pole(x - 5, 0, 8.82, 0.28, 6.42, stone)
      box(x - 5, 8.74, 0.63, 0.66, 0, 1.16, 0x344e7a)
    }
  }
}

;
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

;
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

;
// Each entry uses a named footprint and one or more specific wall indices.
// Photo angles, neighbouring buildings and estimated dimensions are in docs/north-avenues.md.
const northAvenueModels = new Map([
  [24185, { name: 'Banco Caroní', edge: 1, type: 'bank', colors: ['#29262d', '#f5f4ef'] }],
  [24391, { name: "Residencias King's", edge: 2, type: 'kings' }],
  [24456, { name: 'Acapulco', edge: 1, type: 'piarde', colors: ['#edece1', '#9f4231'] }],
  [24898, { name: 'C.C. Saba', edge: 3, type: 'saba', colors: ['#242122', '#efece4'] }],
  [24203, { name: 'DELSUR', edge: 3, type: 'riviera', height: 31, colors: ['#f0a830', '#402c28'] }],
  [
    24567,
    { name: 'Funeraria La Esperanza', edge: 3, type: 'marfil', colors: ['#2d6458', '#fff3d7'] },
  ],
  [24584, { name: 'Edificio Gaina II', edge: 7, type: 'gaina', height: 12.4 }],
  [24594, { name: 'Edificio Gaina I', edge: 1, type: 'gaina', height: 12.4 }],
])

function northAvenueFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces
  const { type, edge, sign } = model
  const main = i === edge,
    dark = 0x293238,
    cream = 0xefe8d8,
    mid = len / 2
  const band = (b, t, d, c) => panel(0, len, b, t, d, c)
  // Thin returns behind the projecting slab, column or balcony.
  const box = (l, r, b, t, d, c) => {
    panel(l, r, b, t, d, c)
    if (!street) return
    for (const x of [l, r]) solid.quad(at(x, b), at(x, b, d), at(x, t, d), at(x, t), c)
    for (const y of [b, t])
      solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), y === t ? c : shadedRoof(c))
  }
  const label = (w, y, f) => {
    if (!street) return
    const a = mid - (w * side) / 2,
      b = mid + (w * side) / 2,
      k = w * 0.099
    signFace(signs, sign, at(a, y - k, f), at(b, y - k, f), at(b, y + k, f), at(a, y + k, f))
  }
  const grille = (a, b, y, top, f, color, pitch) => {
    if (!street) return
    for (let x = a; x < b - 0.055; x += pitch) panel(x, x + 0.055, y, top, f, color)
  }
  const lobby = (top, frame) => {
    if (!street) return
    for (let j = 0; j < 5; j++) {
      const a = (j * len) / 5,
        b = a + len / 5
      panel(a + 0.12, b - 0.12, 0.15, top, 0.064, j === 2 ? 0x27404a : 0x49616b)
      panel(a, a + 0.13, 0, top, 0.09, frame)
      panel(a + 0.13, b - 0.12, top * 0.71, top * 0.71 + 0.061, 0.092, frame)
      panel((a + b) / 2, (a + b) / 2 + 0.06, 0.14, top, 0.096, frame)
      if (j !== 2) panel(a + 0.12, b - 0.12, 0.12, 0.68, 0.11, frame)
    }
    panel(mid - 0.22, mid - 0.16, 0.85, 1.34, 0.11, cream)
    panel(mid + 0.16, mid + 0.22, 0.85, 1.34, 0.11, cream)
  }
  if (type === 'bank') {
    band(0, h, 0, 0x777674)
    if (!main) {
      if (street) box(mid - 1.1, mid + 1.1, 0, h, 0.23, 0x565352)
      return
    }
    band(0, 4, 0.04, dark)
    lobby(3.65, 0xb0aeae)
    band(3.7, 5.4, 0.08, 0xb8baba)
    band(5.4, h - 1.8, 0.035, 0x7794a5)
    for (let j = 0; j < 5; j++) {
      const x = (j * len) / 5,
        w = len / 5
      panel(x + 0.18, x + w - 0.18, 5.4, h - 1.8, 0.065, [0xa6bac0, 0x8dabad, 0x789ba5][j % 3])
      box(x, x + 0.29, 5.25, h - 1.65, 0.31, 0x44464a)
      grille(x + 1.2, x + w, 5.4, h - 1.8, 0.11, dark, w / 4)
    }
    if (street)
      for (let j = 1; j < 10; j++) {
        const y = 5.4 + ((h - 7.2) * j) / 10
        band(y, y + 0.06, 0.13, 0x51595f)
      }
    box(0, len, h - 1.92, h, 0.4, 0x29262d)
    label(9, h - 0.94, 0.44)
    box(mid - 4, mid + 4, 3.45, 4.84, 0.65, 0x29262d)
    label(6.7, 4.14, 0.7)
    return
  }
  if (type === 'marfil' || type === 'saba') {
    const funeral = type === 'marfil',
      wall = funeral ? 0xc7aa75 : 0xbf674b
    band(0, h, 0, wall)
    if (!main && !(type === 'saba' && i === 4)) return
    const base = h * 0.51
    band(0.1, base, 0.04, funeral ? 0xeff1eb : 0x3a3333)
    band(base + 0.52, h - 0.41, 0.05, dark)
    if (funeral) {
      lobby(base - 0.26, cream)
      grille(0.25, mid - 2, 0.15, base - 0.28, 0.15, 0xdedbd4, 0.25)
      grille(mid + 2, len - 0.2, 0.15, base - 0.28, 0.15, 0xdedbd4, 0.25)
      for (let j = 0; j < 4; j++) panel(1 + (j * len) / 4, 1.38 + (j * len) / 4, base, h, 0.09, wall)
      box(mid - 5, mid + 5, base - 0.25, base + 0.15, 1.24, 0x296859)
      label(8.3, base + 1.1, 0.23)
    } else {
      for (let j = 0; j < 6; j++) panel((j * len) / 6, (j * len) / 6 + 1, base, h, 0.1, wall)
      box(0, len, base - 0.97, base + 0.5, 0.33, 0x211f1d)
      band(h - 0.4, h, 0.12, 0xaaa59b)
      lobby(base - 0.98, 0x524949)
      for (let j = 0; j < 6; j++) {
        const x = (j * len) / 6
        grille(x + 1.06, ((j + 1) * len) / 6 - 0.1, base + 0.52, h - 0.41, 0.11, 0x80716d, 0.38)
      }
      if (main) label(6.75, base - 0.23, 0.37)
    }
    return
  }
  if (type === 'gaina') {
    const ochre = 0xc8a477
    band(0, h, 0, 0x984b40)
    if (len < 9) return
    for (let j = 0; j < 2; j++) {
      const y = h * (0.43 + 0.236 * j)
      band(y, y + 0.136 * h, 0.05, 0x56555a)
      grille(0.12, len, y, y + 0.136 * h, 0.1, 0xc9c3ad, 0.59)
    }
    if (i !== 1 && i !== 7) {
      for (let j = 0; j < 4; j++) panel((j * len) / 4, (j * len) / 4 + 0.89, 3.85, h, 0.14, ochre)
      return
    }
    for (const [a, b] of [
      [0, 0.1],
      [0.22, 0.403],
      [0.46, 0.55],
      [0.69, 0.89],
      [0.95, 1],
    ])
      box(a * len, b * len, h * 0.35, h - 0.2, 0.38, ochre)
    band(1, 3.3, 0.055, dark)
    grille(0.12, len, 1, 3.3, 0.1, 0x514b47, 0.34)
    box(0, len, 3.1, 3.29, 1.12, 0x285340)
    if (main) label(4.8, 3.87, 0.12)
    return
  }
  const kings = type === 'kings',
    piarde = type === 'piarde',
    riviera = type === 'riviera'
  const wall = kings ? 0xede6d6 : piarde ? 0xc5a05d : 0xc0ac8d
  band(0, h, 0, wall)
  if (len < 5) return
  const floors = kings ? 10 : piarde ? 6 : 9,
    b = 3.75,
    dy = (h - b) / floors
  const bays = kings && main ? 6 : Math.max(1, Math.round(len / 5))
  const step = len / bays
  band(0.12, b - 0.55, 0.035, dark)
  box(0, len, b - 0.55, b - 0.26, 0.51, cream)
  lobby(b - 0.59, 0x937f67)
  if (main && !kings) {
    box(mid - 3.67, mid + 3.67, 2.03, 3.56, 0.53, riviera ? 0xc14f3e : cream)
    label(7, 2.78, 0.58)
  }
  for (let j = 0; j < floors; j++) {
    const y = b + j * dy
    if (riviera) band(y, y + 0.115, 0.065, 0xd8c8b2)
    if (kings && !main && len > 8)
      box(mid - step * 0.44, mid + step * 0.44, y, y + 0.14, 0.32, 0x928f7a)
    for (let k = 0; k < bays; k++) {
      const l = step * (k + 0.17),
        r = step * (k + 0.78)
      const vent = piarde && j > 3 && k % 2 === 0
      panel(
        l,
        r,
        y + 0.24 * dy,
        y + 0.76 * dy,
        0.076,
        vent ? 0xc9795a : [0x405158, 0x727575, 0x69635d, 0x4e5b64][(j + 3 * k) % 4]
      )
      if (!street) continue
      panel((l + r) / 2, (l + r) / 2 + 0.07, y + 0.24 * dy, y + 0.76 * dy, 0.11, cream)
      if (vent)
        for (let row = 1; row < 6; row++)
          panel(l, r, y + dy * (0.24 + 0.08 * row), y + dy * (0.24 + 0.08 * row) + 0.07, 0.118, wall)
      if ((k + 3 * j) % 5 === 0) box(r - 0.67, r, y + 0.18 * dy, y + 0.18 * dy + 0.45, 0.32, 0xa6a298)
    }
    if (riviera && (i === 0 || i === 3)) {
      const x = i === 0 ? 0.75 * len : mid
      box(x - 2.06, x + 2.06, y, y + 0.18, 0.83, 0x928779)
      panel(x - 2, x + 2, y + 0.97, y + 1.05, 0.84, dark)
      grille(x - 2, x + 2, y + 0.15, y + 1, 0.83, dark, 0.21)
    }
  }
  if (kings) {
    for (let j = 0; j < bays; j++) box(j * step, j * step + 0.42, b - 0.4, h, 0.21, 0x78836a)
    if (main) box(mid - 4.6, mid + 4.6, b - 0.45, b, 0.95, 0x475547)
  } else if (piarde) {
    box(0, len, h - dy * 1.85, h - dy * 1.85 + 0.49, 0.46, wall)
    if (main) {
      // Distinctive tilted roof dish seen over the Upata corner.
      const dish = (t) => at(mid + 2.15 * Math.cos(t), h + 3.38 + Math.sin(t), -3 + 1.8 * Math.sin(t))
      panel(mid - 0.17, mid + 0.17, h, h + 2.55, -3, 0x54565a)
      for (let j = 0; j < 10; j++)
        solid.tri(
          at(mid, h + 2.5, -3),
          dish((j * Math.PI) / 5),
          dish(((j + 1) * Math.PI) / 5),
          j % 2 ? 0xbebcb7 : 0x949799
        )
    }
  } else if (i === 0 || i === 2) {
    box(mid - 1.59, mid + 1.59, b, h - 0.39, 0.14, 0x675a4d)
    grille(mid - 1.55, mid + 1.55, b, h - 0.39, 0.19, 0xb9a487, 0.23)
    if (street)
      for (let y = b; y < h - 0.5; y += 0.32) panel(mid - 1.55, mid + 1.55, y, y + 0.08, 0.21, wall)
  }
  band(h - 0.23, h, 0.26, kings ? 0x707a66 : wall)
}

;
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

;
// Street elevations only. The roof, walkable perimeter and signs still use the
// common meshes. The references and mapping checks are in docs/west-avenues.md.
const westAvenueModels = new Map([
  [24472, { name: 'C.C. Suata', edge: 0 }],
  [563, { name: 'C.C. Guayana Mall', edge: 1, colors: ['#ebeee9', '#1b627d'] }],
  [154, { name: 'Da Giovanna', edge: 1, colors: ['#ee8855', '#341c27'] }],
  [400, { name: 'CECIAMB', edge: 0, colors: ['#e5e5df', '#1b2636'] }],
])
function westAvenueFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces
  const front = i === model.edge,
    mid = len / 2
  const cream = 0xe2e1d9,
    steel = 0x505b64
  const label = (x, y, w, d, id = model.sign) => {
    if (!street) return
    const l = x - (side * w) / 2,
      r = x + (side * w) / 2,
      t = w * 0.104
    signFace(signs, id, at(l, y - t, d), at(r, y - t, d), at(r, y + t, d), at(l, y + t, d))
  }
  const box = (l, r, a, b, d, c) => {
    panel(l, r, a, b, d, c)
    for (const x of [l, r]) solid.quad(at(x, a), at(x, b), at(x, b, d), at(x, a, d), shadedRoof(c))
    for (const y of [a, b])
      solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), y === b ? c : shadedRoof(c))
  }
  const occupants = (y, d) => {
    if (!street || !tenants) return
    const bay = len / tenants.length
    tenants.forEach((id, j) => {
      if (id != null && id !== model.sign) label(bay * (j + 0.5), y, Math.min(4.2, bay * 0.72), d, id)
    })
  }
  if (model.name === 'C.C. Suata') {
    suataFront(surfaces, at, panel, side, len, h, i, street)
    // The office screen next to the glazed atrium faces Neverí. On the
    // perpendicular edge the sales photos show a second, angled entry.
    if (i === 5) {
      for (let j = 0; j < 11; j++) {
        const y = 0.34 + j * 0.61
        panel(1.08, 6.6, y, y + 0.59, 0.159, j % 2 ? 0xc5cdd2 : 0x27343d)
        if (j % 2) panel(2 + j * 0.2, 3.4 + j * 0.2, y, y + 0.59, 0.18, 0x74808b)
      }
    }
    if (!front || !street) return
    const apex = at(0, 5.74, 0.04),
      frame = 0xc0d4d0
    // Local axes bisect the two existing walls. One metre across the
    // face is split equally along the wall and its outward normal.
    const corner = (x, y, f = 1.7) => at((x - f) * Math.SQRT1_2, y, (x + f) * Math.SQRT1_2)
    const l = corner(-2.04, 0.06),
      r = corner(2.04, 0.06)
    solid.tri(l, r, apex, 0x467574)
    solid.tri(l, at(0, 0.06, -2.9), apex, 0x396368)
    solid.tri(r, at(2.9, 0.06, 0.04), apex, 0x608483)
    const top = at(-0.054, 5.76, 0.083)
    for (const x of [-2.04, 2.04]) {
      solid.tri(corner(x, 0.06, 1.76), corner(x * 0.948, 0.06, 1.76), top, frame)
    }
    solid.quad(
      corner(-1.18, 0.09, 1.79),
      corner(1.18, 0.09, 1.79),
      corner(1.18, 2.58, 1.01),
      corner(-1.18, 2.58, 1.01),
      0x152c36
    )
    for (const x of [-1, 0, 1]) {
      solid.quad(
        corner(x - 0.03, 0.1, 1.83),
        corner(x + 0.03, 0.1, 1.83),
        corner(x + 0.03, 2.45, 1.07),
        corner(x - 0.03, 2.45, 1.07),
        frame
      )
    }
    solid.quad(
      corner(-1.19, 2.42, 1.12),
      corner(1.19, 2.42, 1.12),
      corner(1.19, 2.61, 1.07),
      corner(-1.19, 2.61, 1.07),
      steel
    )
    return
  }
  if (model.name === 'C.C. Guayana Mall') {
    // Grey metal cassettes over two continuous shop windows. The entrance
    // projects between green corner posts on the Norte-Sur parking court.
    const silver = 0xadb2b5,
      emerald = 0x23955a,
      lemon = 0xf6c740
    cladding(solid, at, 0, len, 0, h, 0, 0x56717d, 3, Math.ceil(len / 1.9), 2)
    for (const [lo, hi] of [
      [0, 0.37],
      [h * 0.38, h * 0.49],
      [h * 0.76, h],
    ]) {
      panel(0, len, lo, hi, 0.19, silver)
      panel(0, len, lo, lo + 0.095, 0.2, steel)
      if (street)
        for (let j = 1.65; j < len - 0.04; j += 1.65) panel(j, j + 0.027, lo, hi, 0.21, steel)
    }
    panel(0, len, h - 0.62, h - 0.42, 0.23, steel)
    for (const x of [0, len - 1.35]) box(x, x + 1.35, 0, h + 0.12, 0.48, emerald)
    if (front) {
      for (const x of [mid - 6, mid + 4.8]) box(x, x + 1.2, 0, h + 1, 1.95, lemon)
      box(mid - 4.85, mid + 4.85, h * 0.52, h + 0.93, 1.86, cream)
      box(mid - 4.85, mid + 4.85, 2.95, 3.24, 2.4, silver)
      label(mid, h * 0.82, 9.1, 1.9)
      for (const x of [mid - 2.8, mid, mid + 2.8]) panel(x - 0.06, x + 0.06, 0, 3, 0.32, cream)
    }
    occupants(h * 0.44, 0.25)
    return
  }
  if (model.name === 'CECIAMB') {
    // Mixed widths of punched windows. Keep the two upper rows within
    // the existing hospital envelope in both camera modes.
    panel(0, len, 0, h, 0, cream)
    const n = Math.round(len / 5.6),
      w = len / n
    for (let j = 0; j < n; j++) {
      for (let row = 0; row < 2; row++) {
        const x = (j + 0.5) * w,
          hw = w * ((j + row * 2) % 4 === 0 ? 0.098 : 0.34)
        const y = h * (0.415 + row * 0.29)
        cladding(solid, at, x - hw, x + hw, y, y + h * 0.17, 0.045, 0x344057, 3, hw > 1 ? 2 : 1)
        panel(x - hw - 0.09, x + hw + 0.09, y - 0.08, y, 0.11, 0xb3b5b4)
      }
    }
    box(0, len, 2.57, 3.13, 0.8, 0xd0d1cb)
    if (!front) return
    for (let y = 2.62; y < 3.13; y += 0.115) panel(0, len, y, y + 0.03, 0.84, steel)
    cladding(solid, at, mid - 4, mid + 4, 0.06, 2.6, 0.11, 0x163448, 3, 5)
    for (const x of [mid - 4.3, mid + 3.96]) box(x, x + 0.34, 0, 2.66, 0.78, cream)
    box(mid - 4.6, mid + 4.6, 3.12, 3.32, 3.05, steel)
    for (const x of [mid - 4.6, mid + 4.6])
      solid.tri(at(x, 3.32, 3.05), at(x, 3.32), at(x, 4.14), 0xa3a09a)
    solid.quad(
      at(mid - 4.6, 3.32, 3.05),
      at(mid + 4.6, 3.32, 3.05),
      at(mid + 4.6, 4.14),
      at(mid - 4.6, 4.14),
      0xb5b1a7
    )
    label(mid - side * 8, h - 0.68, 5.95, 0.09)
    if (street && tenants) {
      // Office signs belong on the solid side wings outside the drop-off.
      tenants.forEach((id, j) => {
        if (id != null) label(mid + (j < tenants.length / 2 ? -12 : 12), 1.96, 4, 0.12, id)
      })
    }
    return
  }
  // The pizzeria occupies the inside elbow, with the display and counter
  // visible from the courtyard. Keep each of the other tenants in its bay.
  panel(0, len, 0, h, 0, cream)
  cladding(solid, at, 0, len, h * 0.53, h * 0.83, 0.035, 0x345168, 3, Math.ceil(len / 2.4))
  if (i !== 0 && !front && !tenants?.some((id) => id != null && id !== model.sign)) return
  // Nearest-wall assignment puts Da Giovanna on the back wall. The sales
  // photograph shows the covered corner beside Cibus on the inside arcade.
  const width = Math.min(10.4, len * 0.29)
  if (street && tenants) {
    const bays = tenants.slice()
    const shift = front ? width : 0
    if (front) {
      bays.splice(1, 1)
    }
    arcadeFront({
      surfaces,
      at: (x, y, d) => at(x + shift, y, d),
      panel: (l, r, ...rest) => panel(l + shift, r + shift, ...rest),
      side,
      len: len - shift,
      bays,
      base: 3.32,
      seed: i,
    })
  }
  if (!front) return
  box(0, width, 0, h - 0.25, 0.25, 0x184389)
  box(0, width, h - 0.48, h - 0.18, 3.65, cream)
  box(0, 0.52, 0, h - 0.46, 3.52, cream)
  cladding(solid, at, 0.56, width - 0.32, 0.18, 3.06, 0.34, 0x1d4451, 3, 5)
  panel(0.56, width - 0.32, 0.21, 0.78, 0.39, 0x1a9346)
  panel(0.56, width - 0.32, 2.76, 3.06, 0.39, 0x1a9346)
  for (let y = 0.94; y < 2.8; y += 0.22) panel(0.56, width - 0.32, y, y + 0.036, 0.43, 0x9babad)
  const x = width * 0.5
  panel(x - 0.77, x + 0.77, 0.12, 3.08, 0.46, cream)
  panel(x - 0.65, x + 0.65, 0.15, 2.8, 0.48, 0x182932)
  for (const q of [width * 0.265, width * 0.75]) label(q, 1.72, 2.5, 0.51)
  panel(0.56, width - 0.32, 3.58, 5.63, 0.39, 0x3e9449)
  label(x, 4.6, width * 0.74, 0.44)
  box(0.56, width - 0.32, 5.77, 7.26, 3.42, 0xe6bb45)
  panel(0.56, width - 0.32, 6.98, 7.25, 3.46, 0x388644)
  label(x, 6.41, 5.4, 3.51)
}

;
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

;
// World and building coordinates use metres. One texture atlas per surface type keeps
// the number of GPU submissions proportional to visible tiles, independent of shop count.
function streetMaterials(T, texture) {
  const load = (id) => surfaceImage(T, id)
  const wall = new T.MeshLambertMaterial({
    map: surfaceAtlas(texture, 'facades', facadeSamples),
    vertexColors: true,
    side: T.DoubleSide,
  })
  // UVs carry the atlas cell in the integer part of u / 128. Sample the
  // derivatives before wrapping so that tile seams don't choose coarse mip levels.
  wall.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float aboveStreet;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\naboveStreet=position.y;'
      )
    shader.fragmentShader =
      'varying float aboveStreet;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   float style=floor(vMapUv.x/128.);
   vec2 materialUV=vec2(mod(style,2.),3.-floor(style*.5));
   vec2 scale=vec2(.492,.246);
   vec2 tc=materialUV*vec2(.5,.25)+vec2(.004,.002)+fract(vMapUv)*scale;
   #if __VERSION__ >= 300
     diffuseColor*=textureGrad(map,tc,dFdx(vMapUv)*scale,dFdy(vMapUv)*scale);
   #else
     diffuseColor*=texture2D(map,tc);
   #endif
   // Accumulated dirt on the lower storey and occlusion at the sidewalk.
   diffuseColor.rgb*=.56+.44*smoothstep(-.14,1.45,aboveStreet);
   if(style<2.) {
     float value=dot(diffuseColor.rgb,vec3(.23,.63,.14));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(value),.37);
   }
  `
      )
  }
  const foliage = new T.MeshBasicMaterial({
    map: load('canopy'),
    alphaTest: 0.43,
    side: T.DoubleSide,
    vertexColors: true,
  })
  // Cull low-saturation highlights left on the outer edges of the canopy cards.
  foliage.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
   vec4 leaf=texture2D(map,vMapUv);
   if(min(leaf.r,min(leaf.g,leaf.b))>.29)discard;
   // Darken the interior of each canopy and keep highlights at the tips.
   float level=smoothstep(.18,.95,vMapUv.y);
   vec3 crown=mix(vec3(.46,.47,.51),vec3(.75,.91,.83),level);
   float green=dot(leaf.rgb,vec3(.26,.59,.15));
   diffuseColor*=vec4(mix(leaf.rgb,vec3(green),.15)*crown,leaf.a);
  `
    )
  }
  const shops = new T.MeshBasicMaterial({
    map: surfaceAtlas(texture, 'shops', shopSamples),
    side: T.DoubleSide,
  })
  const signs = texture(2048, signRows * 64, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    shopNames.forEach(([name, kind], i) => {
      const [x, y, size] = signSlot(i)
      c.save()
      c.translate(x, y)
      c.scale(size, size)
      const finish = signColours.get(name)
      if (finish) {
        c.fillStyle = finish[0]
        c.fillRect(0, 0, 256, 64)
        c.fillStyle = finish[1]
        c.font = '900 38px Arial'
        c.fillText(name.toLocaleUpperCase('es'), 128, 32, 227)
      } else paintFascia(c, 0, 0, name, kind)
      c.restore()
    })
  })
  const letters = new T.MeshBasicMaterial({ map: signs, side: T.DoubleSide })
  return { wall, foliage, shops, letters }
}
const shopNames = [
  ['Panadería', 0],
  ['Farmacia', 1],
  ['Abasto', 2],
  ['Centro comercial', 3],
  ['Lagar’s Restobar', 2],
  ['Civeta Café', 0],
  ['Costa América', 3],
  ['Orinokia Mall', 2],
]
const retailByBlock = new Map()
function indexShops() {
  for (const [block, front] of namedFronts) {
    front.id = shopNames.length
    shopNames.push([front.name, /Clínica|Hospital/.test(front.name) ? 1 : 3])
    const p = block[2]
    // Give the approach-facing side the name plate.
    const [x, z] = approaches[front.name]
    let best = Infinity
    for (let i = 0; i < p.length - 2; i += 2) {
      const w = hyp(p[i + 2] - p[i], p[i + 3] - p[i + 1])
      const d = hyp(x - (p[i] + p[i + 2]) * 0.5, z - (p[i + 1] + p[i + 3]) * 0.5)
      if (w > 7 && d - w * 0.24 < best) {
        best = d - w * 0.24
        front.edge = i / 2
      }
    }
  }
  const main = landmarks.filter(
    ([, x, z, type]) =>
      inPlayArea(x, z) && ['food', 'shop', 'market', 'health', 'civic'].includes(type)
  )
  main.sort((a, b) => hyp(a[1], a[2]) - hyp(b[1], b[2]))
  for (const [name, x, z, type] of main) {
    if (
      name.length > 27 ||
      /hospital|iglesia|colegio|teatro|auditorio|tribunal|monumento/i.test(name)
    )
      continue
    const block = cell(x, z)[1].find((b) => touches(x, z, b.b, 1) && inside(x, z, b[2]))
    if (!block) continue
    const kind =
      type === 'food'
        ? 0
        : type === 'health'
          ? 1
          : /market|mercado|bodeg|super|abasto/i.test(name)
            ? 2
            : 3
    if (!retailByBlock.has(block)) retailByBlock.set(block, [])
    retailByBlock.get(block).push(shopNames.length)
    shopNames.push([name, kind, x, z])
  }
  for (const [block, ids] of retailByBlock) {
    tenantBays.set(block, assignBays(block, ids))
  }
}
indexShops()
for (const [block, model] of districtModels) {
  if (!model.name || namedFronts.has(block)) continue
  const existing = shopNames.findIndex(([name]) => name === model.name)
  model.sign = existing >= 0 ? existing : shopNames.push([model.name, 3]) - 1
}
const bahiaSign = shopNames.push(['Ferretería', 0]) - 1
const palmarSign = shopNames.push(['La Perla', 0]) - 1
// Purpose-built fronts outside Alta Vista. Keep the same footprint, tenant
// labels and sign sheet as the map. Angles and entrances use individual
// edges of the ring, not the axis-aligned bounds. See docs/landmark-survey.md.
const signColours = new Map([
  ['Gran Feria', ['#176143', '#ffed96']],
  ['Hotel 286', ['#faf9ee', '#222d38']],
  ['Farmatodo', ['#f6fbff', '#175596']],
  ['Toyo Gil', ['#f8f8fa', '#c53139']],
])
const outerFronts = new Map()
for (const [id, edge, type, name, colour, other] of [
  [24306, 3, 'fruit', 'Gran Feria', 0x176143, 1],
  [376, 7, 'pharmacy', 'Farmatodo', 0x19559b, 0],
  [24263, 0, 'pharmacy', 'Farmatodo', 0x19559b, 1],
  [24265, 0, 'pharmacy', 'Farmatodo', 0x19559b, 1],
  [88, 7, 'mara', 'Hotel Mara Inn', 0xae6643],
  [24779, 5, 'doral', 'Hotel Doral Inn', 0xe5c293],
  [24941, 0, 'saltos', 'Hotel 286', 0xae593d],
  [24199, 2, 'lift', 'Roraima Inn Express', 0xedece7],
  [296, 0, 'motor', 'Toyo Gil', 0xc53139],
  [290, 2, 'motor', 'Automotriz Yocoima', 0x234675, 0],
  [307, 0, 'motor', 'Roraima Motors', 0xb81e2a],
  [24330, 14, 'motor', 'Super Autos Puerto Ordaz', 0x2064a7, 16],
  [24479, 0, 'motor', 'Souki de Guayana', 0x2064a7],
]) {
  const existing = shopNames.findIndex(([label]) => label === name)
  const sign = existing < 0 ? shopNames.push([name, 3]) - 1 : existing
  outerFronts.set(city.blocks[id], { edge, type, colour, sign, other })
}

// Each photographed building owns one footprint. Reuse the existing label
// atlas and local wall coordinates in the street and map cameras.
for (const [models, render] of [
  [northAvenueModels, northAvenueFace],
  [eastAvenueModels, eastAvenueFace],
  [westAvenueModels, westAvenueFace],
  [paseoAvenueModels, paseoAvenueFace],
]) {
  for (const [id, model] of models) {
    const block = city.blocks[id]
    if (!block || outerFronts.has(block)) throw Error('Duplicate or absent building ' + id)
    if (model.colors) signColours.set(model.name, model.colors)
    const existing = shopNames.findIndex(([label]) => label === model.name)
    const sign = existing < 0 ? shopNames.push([model.name, 3]) - 1 : existing
    outerFronts.set(block, { ...model, sign, render })
  }
}

// The loading fronts of small industrial sheds face the road. Avoid
// repeating roller doors along party walls, backs and narrow alleys.
const loadingEdges = new WeakMap()
function loadingEdge(block) {
  if (loadingEdges.has(block)) return loadingEdges.get(block)
  const p = block[2]
  let edge = -1,
    best = Infinity
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dz = p[i + 3] - p[i + 1],
      len = hyp(dx, dz)
    if (len < 7.7) continue
    const x = p[i] + dx / 2,
      z = p[i + 1] + dz / 2
    const rd = roadAt(x, z, undefined, 4)
    if (rd.d > 52 || rd.d <= rd.w * 0.45) continue
    const u = rd.x - x,
      v = rd.z - z
    if (inside(x + u * 0.03, z + v * 0.03, p) || blocked(x + u * 0.4, z + v * 0.4)) continue
    const skew = Math.abs(u * dx + v * dz) / len
    const rank = rd.d + skew - 0.2 * Math.min(len, 24)
    if (skew < rd.d * 0.65 && rank < best) {
      best = rank
      edge = i / 2
    }
  }
  loadingEdges.set(block, edge)
  return edge
}

// A low metal ridge joins midpoints of opposing short ends. Retain
// irregular outlines and documented finishes on their original flat mesh.
function shedRoof(ring, h, colour, emitRoof, solid) {
  const offset = ring[0].distanceTo(ring[1]) < ring[1].distanceTo(ring[2]) ? 1 : 0
  const [a, b, c, d] = ring.map((_, i) => ring[(i + offset) % 4])
  const span = a.distanceTo(d),
    run = a.distanceTo(b)
  if (
    span < 8 ||
    run < 16 ||
    span > 52 ||
    Math.abs(b.distanceTo(c) - span) > span * 0.08 ||
    Math.abs(c.distanceTo(d) - run) > run * 0.08
  )
    return false
  if (Math.abs((b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y)) < 0.97 * span * run)
    return false
  const at = (p, q, t, y) => [p.x + (q.x - p.x) * t, y, p.y + (q.y - p.y) * t]
  const lanes = Math.ceil(span / 26),
    rise = Math.min(1.83, (0.083 * span) / lanes)
  for (let j = 0; j < lanes; j++) {
    const mid = (j + 0.5) / lanes
    const u = at(a, d, mid, h + rise),
      v = at(b, c, mid, h + rise)
    const left = at(a, d, j / lanes, h),
      right = at(a, d, (j + 1) / lanes, h)
    const farLeft = at(b, c, j / lanes, h),
      farRight = at(b, c, (j + 1) / lanes, h)
    emitRoof(left, farLeft, v, colour)
    emitRoof(left, v, u, colour)
    const dark = shadedRoof(colour)
    emitRoof(u, v, farRight, dark)
    emitRoof(u, farRight, right, dark)
    solid.tri(left, u, right, 0xabb4af)
    solid.tri(farRight, v, farLeft, 0xa3a7a2)
  }
  return true
}
function outerFace(model, surfaces, at, panel, side, len, h, i, street, tenants) {
  const { solid, signs } = surfaces
  const { type, colour, edge, other, sign } = model
  const main = i === edge,
    front = main || i === other,
    mid = len * 0.5
  const cream = 0xfff7df,
    steel = 0x36414b,
    glass = 0x21495a
  const slab = (l, r, y, depth, tint, thickness = 0.22) => {
    solid.quad(at(l, y), at(r, y), at(r, y, depth), at(l, y, depth), shadedRoof(tint))
    solid.quad(
      at(l, y + thickness),
      at(r, y + thickness),
      at(r, y + thickness, depth),
      at(l, y + thickness, depth),
      tint
    )
    panel(l, r, y, y + thickness, depth, tint)
    for (const x of [l, r])
      solid.quad(at(x, y), at(x, y, depth), at(x, y + thickness, depth), at(x, y + thickness), tint)
  }
  const plate = (id, x, y, w, d, mount) => {
    if (!street) return
    const l = x - (side * w) / 2,
      r = x + (side * w) / 2,
      dh = w * 0.104
    for (const a of [l, r])
      solid.quad(
        at(a, y - dh, mount),
        at(a, y - dh, d),
        at(a, y + dh, d),
        at(a, y + dh, mount),
        steel
      )
    solid.quad(at(l, y - dh, mount), at(r, y - dh, mount), at(r, y - dh, d), at(l, y - dh, d), steel)
    signFace(signs, id, at(l, y - dh, d), at(r, y - dh, d), at(r, y + dh, d), at(l, y + dh, d))
  }
  const panes = (l, r, base, cap, n, depth = 0.08) => {
    panel(l, r, base, cap, depth, glass)
    if (!street) return
    const w = (r - l) / n
    for (let k = 0; k < n; k++) {
      const x = l + k * w
      panel(
        x + 0.05,
        x + w - 0.05,
        base + (cap - base) * 0.51,
        cap - 0.07,
        depth + 0.02,
        [0x406675, 0x57818b, 0x396078][(k + i) % 3]
      )
      panel(x, x + 0.066, base, cap, depth + 0.05, steel)
    }
    panel(l, r, base + (cap - base) * 0.51, base + (cap - base) * 0.51 + 0.07, depth + 0.05, steel)
  }
  if (type === 'motor' || type === 'pharmacy' || type === 'fruit') {
    const motor = type === 'motor',
      fruit = type === 'fruit'
    if (motor && !front) {
      warehouseEdge(solid, at, panel, len, h, 41, false)
      if (street && len >= 9) panel(0.4, len - 0.4, h * 0.67, h * 0.82, 0.035, 0x576275)
      return
    }
    panel(0, len, 0, h, 0, fruit ? 0xffe5b4 : 0xf4f4eb)
    panel(0, len, 0, 0.48, 0.03, steel)
    const top = motor ? h * 0.69 : 4.42
    panel(0, len, top, h - 0.26, 0.09, colour)
    if (!front) return
    const width = Math.min(len - 1.2, 44),
      a = mid - width * 0.5,
      b = mid + width * 0.5
    panes(a, b, 0.25, top - 0.5, Math.ceil(width / 2.4))
    slab(a, b, top - 0.46, motor ? 1.35 : 1.68, cream, 0.34)
    if (fruit) {
      // Small pitched awnings and two sloping produce counters flank
      // the entry. The driving mission uses the actual mapped stop.
      for (let j = 0; j < 14; j++) {
        const l = a + (width * j) / 14,
          r = a + (width * (j + 1)) / 14
        const stripe = j % 2 ? 0xffd561 : colour
        solid.quad(
          at(l, top - 0.52, 0.12),
          at(r, top - 0.52, 0.12),
          at(r, top - 1.05, 1.36),
          at(l, top - 1.05, 1.36),
          stripe
        )
        panel(l, r, top - 1.23, top - 1.05, 1.36, stripe)
      }
      if (street)
        for (const start of [a + 0.32, b - 5.92]) {
          panel(start, start + 5.6, 0.1, 0.72, 0.46, 0x995630)
          for (let k = 0; k < 6; k++) {
            const l = start + k * 0.93,
              r = l + 0.87
            solid.quad(
              at(l, 0.74, 0.48),
              at(r, 0.74, 0.48),
              at(r, 1.18, 0.12),
              at(l, 1.18, 0.12),
              [0x83a935, 0xffbd34, 0xdd492d][k % 3]
            )
          }
        }
    } else if (!motor) {
      solid.quad(at(0, h - 0.12), at(len, h - 0.12), at(len, top, 0.69), at(0, top, 0.69), colour)
      panel(0, len, top - 0.11, top + 0.1, 0.7, cream)
    }
    if (street) {
      for (const x of [a, mid - 1.65, mid + 1.45, b - 0.2]) panel(x, x + 0.2, 0, top, 0.23, cream)
      panel(mid - 1.37, mid + 1.37, 0.04, 2.9, 0.22, 0x172e32)
      panel(mid - 0.033, mid + 0.033, 0.04, 2.9, 0.24, cream)
    }
    plate(
      sign,
      mid,
      (h + top - 0.26) / 2,
      Math.min(10.5, width * 0.69, (h - top - 0.4) * 4.5),
      motor || fruit ? 0.17 : 0.69,
      0.09
    )
    return
  }
  const mara = type === 'mara',
    lift = type === 'lift',
    saltos = type === 'saltos'
  if (mara && street) cladding(solid, at, 0, len, 0, h, 0, 0xf3c5a7, 13, len / 3, h / 3)
  else panel(0, len, 0, h, 0, colour)
  panel(0, len, h - 0.27, h + 0.16, 0.08, cream)
  const floors = mara || lift ? 4 : saltos ? 3 : 2
  const step = (h - 3.8) / floors
  const count = Math.max(1, Math.round(len / (mara ? 4.8 : 4.25))),
    w = len / count
  for (let j = 0; j < floors; j++) {
    const y = 3.74 + j * step
    if (!street) {
      panel(0.25, len - 0.25, y + 0.34, y + step * 0.77, 0.052, glass)
      continue
    }
    if (lift) slab(0.1, len - 0.1, y, 0.6, cream)
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * w,
        r = Math.min(1.38, w * 0.32)
      if (main && j === 0 && !saltos && !lift && Math.abs(x - mid) < 5.08) continue
      if (main && (saltos || lift) && Math.abs(x - mid) < (saltos ? 6.4 : 2.8)) continue
      panel(x - r, x + r, y + 0.41, y + step * 0.77, 0.044, glass)
      panel(x - r, x + r, y + step * 0.63, y + step * 0.77, 0.064, 0x587d88)
      panel(x - 0.042, x + 0.042, y + 0.41, y + step * 0.77, 0.08, steel)
      if (mara) {
        // Four triangles describe the head of each round-arched light.
        const arch = (q) => at(x + Math.cos(q) * r, y + step * 0.77 + Math.sin(q) * 0.53, 0.05)
        for (let m = 0; m < 4; m++)
          solid.tri(
            at(x, y + step * 0.77, 0.05),
            arch((m * Math.PI) / 4),
            arch(((m + 1) * Math.PI) / 4),
            glass
          )
      }
      if (lift) {
        panel(x - r - 0.2, x + r + 0.2, y + 0.77, y + 0.89, 0.57, steel)
        for (const u of [x - r - 0.18, x + r + 0.12]) panel(u, u + 0.06, y, y + 0.86, 0.57, steel)
      } else panel(x - r - 0.09, x + r + 0.09, y + 0.31, y + 0.42, 0.12, mara ? 0xf4c594 : cream)
    }
  }
  panes(0.42, len - 0.42, 0.27, 3.31, Math.ceil(len / 2.7))
  if (street && tenants?.some((t) => t != null))
    arcadeFront({ surfaces, at, panel, side, len, bays: tenants, base: 3.32, seed: i })
  if (!main) return
  const half = Math.min(6.4, len * 0.37)
  if (lift) {
    panes(mid - 2.55, mid + 2.55, 3.4, h + 0.5, 4, 1.19)
    for (const x of [mid - 2.83, mid + 2.55]) {
      panel(x, x + 0.28, 0, h + 0.66, 1.32, cream)
      solid.quad(at(x, 0), at(x, h + 0.66), at(x, h + 0.66, 1.32), at(x, 0, 1.32), 0xa9a8a2)
    }
    slab(mid - 2.83, mid + 2.83, h + 0.5, 1.36, cream)
  }
  if (saltos) {
    panel(mid - half, mid + half, 3.44, h + 0.36, 0.37, 0xfaf9ee)
    for (const f of [-1, 1])
      for (let j = 0; j < 7; j++) {
        const x = mid + f * (half + 0.2 + j * 0.32)
        panel(x, x + 0.18, 0.2, h + 0.2, 0.49, 0x654433)
      }
  }
  panes(mid - 2.82, mid + 2.82, 0.025, 3.41, 4, 0.26)
  slab(mid - half, mid + half, 3.36, lift ? 2.84 : 2.22, cream, 0.49)
  if (street) {
    for (const u of [mid - half + 0.16, mid + half - 0.41]) {
      panel(u, u + 0.25, 0.02, 3.37, 0.33, cream)
      solid.quad(at(u, 0), at(u, 3.37), at(u, 3.37, 0.33), at(u, 0, 0.33), 0xa7957b)
    }
    panel(mid - 1.72, mid + 1.72, 0.05, 2.66, 0.39, 0x182d34)
    for (const u of [mid - 1.76, mid, mid + 1.72]) panel(u, u + 0.05, 0.03, 2.68, 0.44, cream)
    for (const u of [mid - 0.22, mid + 0.2]) panel(u, u + 0.044, 0.85, 1.43, 0.46, 0xe5c576)
    panel(mid - 1.76, mid + 1.76, 2.66, 2.75, 0.44, cream)
    panel(mid - 2.92, mid + 2.92, 0.04, 0.16, 0.48, 0xc4bdac)
    solid.quad(
      at(mid - 2.92, 0.16),
      at(mid + 2.92, 0.16),
      at(mid + 2.92, 0.16, 0.48),
      at(mid - 2.92, 0.16, 0.48),
      cream
    )
  }
  plate(
    sign,
    mid,
    saltos ? 7.64 : 5.02,
    lift ? 8.1 : Math.min(half * 1.45, 8.5),
    lift ? 1.41 : saltos ? 0.43 : 0.14,
    lift ? 1.19 : saltos ? 0.37 : 0
  )
}

// Preserve the resolution of the original large signs. Additional
// businesses share four smaller rectangles in each remaining atlas cell.
const largeSigns = 128
const signRows = largeSigns / 8 + Math.ceil((shopNames.length - largeSigns) / 32)
function signSlot(i) {
  if (i < largeSigns) return [(i % 8) * 256, Math.floor(i / 8) * 64, 1]
  const j = i - largeSigns
  return [(j % 16) * 128, (largeSigns / 8) * 64 + Math.floor(j / 16) * 32, 0.5]
}

function uvQuad(batch, a, b, c, d, color, u, v, w, h) {
  batch.tri(a, b, c, color, [u, v], [u + w, v], [u + w, v + h])
  batch.tri(a, c, d, color, [u, v], [u + w, v + h], [u, v + h])
}
function plant(batch, x, z, h, palm = false, angle = 0, tint = 0xd6dfca) {
  const width = h * (palm ? 0.398 : 0.54 + sin(angle * 19) * 0.105)
  if (palm) tint = 0xdce1cc
  else if (tint === 0xd6dfca)
    tint = [0xc3cebc, 0xaab7b6, 0xe4daa5, 0xc8d6c2, 0x9da78e][
      Math.floor(Math.abs(sin(angle * 427)) * 4.999)
    ]
  for (const a of [angle, angle + Math.PI / 2]) {
    const dx = cos(a) * width,
      dz = sin(a) * width
    uvQuad(
      batch,
      [x - dx, -0.12, z - dz],
      [x + dx, -0.12, z + dz],
      [x + dx, h, z + dz],
      [x - dx, h, z - dz],
      tint,
      palm ? 0.504 : 0.004,
      0.015,
      0.492,
      0.979
    )
  }
}
function outdoorField(x, z) {
  if (
    campusGround(x, z) ||
    facilitiesGround(x, z) ||
    streetClearance(x, z) ||
    isPlayingSurface(x, z) ||
    hyp((x - 2247) / 35, (z - 1743) / 34) < 1
  )
    return true
  return (
    hyp(x - 354, z + 285) < 28 ||
    hyp((x - 3714) / 116, (z + 1843) / 156) < 1 ||
    (x > 1870 && x < 2160 && z > -352 && z < -173) ||
    (Math.abs(x + 3018) < 9 && Math.abs(z - 2274) < 19) ||
    (Math.abs(x + 1878) < 39 && Math.abs(z - 864) < 15) ||
    (Math.abs(x + 5078) < 22 && Math.abs(z - 1868) < 22) ||
    (Math.abs(x + 50) < 22 && Math.abs(z - 54) < 22) ||
    (Math.abs(x + 3259) < 21 && Math.abs(z - 1065) < 12) ||
    (Math.abs(x - 5646) < 36 && Math.abs(z + 1544) < 47) ||
    (Math.abs(x - 3627) < 31 && Math.abs(z + 1429) < 37) ||
    italoPaving(x, z) ||
    loyolaPaving(x, z)
  )
}
function signatureBuilding(block) {
  const [l, t, r, b] = block.b,
    x = (l + r) / 2,
    z = (t + b) / 2
  return (
    hyp((x - 3714) / 115, (z + 1843) / 150) < 1 ||
    hyp(x - 1971, z + 446) < 9 ||
    openPlazaObjects.has(block) ||
    block === city.blocks[0] ||
    // The Caroní I podium and unfinished cathedral have custom geometry.
    block === city.blocks[24847] ||
    block === city.blocks[24778] ||
    block === city.blocks[24] ||
    italoWings.has(block) ||
    loyolaWings.has(block) ||
    hyp(x + 798, z - 113) < 9
  )
}
// Multiple grid cells may reference a footprint. Its bounds midpoint assigns a
// unique owning cell even if the source polygon's first vertex changes.
function ownsBlock(block, ox, oz, size) {
  const [l, t, r, b] = block.b,
    x = (l + r) / 2,
    z = (t + b) / 2
  return x >= ox && z >= oz && x < ox + size && z < oz + size
}
// Aerial vertical exaggeration makes the taller blocks readable on a
// phone. Footprints and collision coordinates stay at ground scale.
function aerialHeight(h) {
  return h + Math.max(0, h - 12) * 0.68
}
// One byte per 20 m cell from the bundled Copernicus scene. Use it only
// for broad cover and palette choices. Each pixel can include several roofs,
// gardens or roads, so explicit site and district materials take priority.
let landCover
function classifyCover(r, g, b) {
  if (g > r + 5 && g > b + 9) return 1
  if ((r > 78 && r > g * 1.18 && b < g * 0.8) || (r > g + 27 && r > b + 36)) return 2
  if (r + g + b > 470) return 3
  return 0
}
function sampleCover(image) {
  if (landCover) return
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1000
  const c = canvas.getContext('2d')
  c.drawImage(image, 0, 0, canvas.width, canvas.height)
  // Unbundled file:// development copies may deny pixel access.
  let rgb
  try {
    rgb = c.getImageData(0, 0, canvas.width, canvas.height).data
  } catch (error) {
    if (error.name === 'SecurityError') return
    throw error
  }
  landCover = new Uint8Array(canvas.width * canvas.height)
  for (let i = 0; i < rgb.length; i += 4)
    landCover[i / 4] = classifyCover(rgb[i], rgb[i + 1], rgb[i + 2])
}
function coverAt(x, z) {
  if (!landCover || x < -13000 || x >= 11000 || z < -11000 || z >= 9000) return 0
  return landCover[Math.floor((x + 13000) / 20) + Math.floor((z + 11000) / 20) * 1200]
}
const clayTile = [0xd26440, 0xc85b39, 0xdd8253, 0xf59972, 0xd85830, 0xce7453]
const lightRoof = [0xece1ce, 0xf5ede0, 0xe0d7c9, 0xc3c4bd, 0xd8d2c3, 0xb8bdc0]
const mixedRoof = [0xe97c52, 0xb45639, 0xf3e6d7, 0xe0946c, 0xddccb4, 0xb8ab9d]
// A facet opposite the sun loses one eighth of each sRGB channel.
function shadedRoof(rgb) {
  return rgb - ((rgb & 0xf8f8f8) >>> 3)
}
function localRoof(seed, cover) {
  const swatches = cover === 2 ? clayTile : cover === 3 ? lightRoof : mixedRoof
  // Select hue and age independently. Sequential survey points otherwise
  // alternate the same light and dark pair along entire streets.
  const bits = Math.imul(seed ^ (seed >>> 12), 0x45d9f3b) >>> 0
  const rgb = swatches[(bits >>> 16) % swatches.length]
  return (bits & 7) === 0 ? shadedRoof(rgb) : rgb
}
const roofCache = new WeakMap()
// The residential complexes appear in the source map as apartment footprints
// with stepped wings. Classify only their mapped towers. Existing landmarks,
// podiums and shopfronts always take precedence.
const guayanaApartments = new WeakMap()
for (const [name, ids, stucco, apron, angle] of [
  [
    'La Churuata',
    [24179, 25368, 24178, 25373, 25372, 25371, 25370, 25369, 25366],
    0xf0ebd9,
    0xd0a767,
    0.04,
  ],
  ['Karimán Parú', [25379, 25378, 25391, 25392], 0xe6decb, 0xbc9c5b, 0.04],
  ['Kamarata', [25386, 25385, 25390], 0xd8cdc1, 0xc18478, 0.04],
  ['Karuay', [25365, 25364, 25363], 0xbfb6ae, 0xc5b7ae, 0.04],
  ['Atlántico', [25399, 25400, 25398], 0xb2a383, 0x96876a, 0],
  ['Vista Hermosa', [25402, 25403, 25404], 0xbb8d80, 0xd3bfae, -0.51],
]) {
  for (const [index, id] of ids.entries()) {
    const block = city.blocks[id]
    if (!block || block[0] < 30 || block[1]) continue
    const old = name === 'La Churuata' && [2, 4, 5].includes(index)
    const rotated = id === 25366 || id === 25365
    const white = name === 'Kamarata' && index === 1
    const green = name === 'Karimán Parú' && index > 1
    guayanaApartments.set(block, {
      name,
      stucco: old ? 0xd9caab : white ? 0xefefee : stucco,
      apron: old ? 0xb79e74 : white ? 0xe2e4e4 : green ? 0x9aa775 : apron,
      angle: angle + (rotated ? Math.PI / 2 : 0),
    })
  }
}

// Commons 179158029–31, 179158035–37 show La Churuata's paired wings,
// recessed service core, ochre balcony aprons and narrow outer window stacks.
// See docs/streets.csv, Residencias Kamarata 01/04, Karimán Parú 08/15,
// Karuay 12, Atlántico 01/06 and Vista Hermosa 01/06. The colour order
// of individual wings and the arrangement of ground-floor bays are estimates.
// A stack is one quad for all floors, including its individual window units.
function apartmentFace(profile, solid, at, panel, len, h, floors, street, seed, along) {
  const { name, stucco, apron } = profile
  const churuata = name === 'La Churuata'
  const cap = h - Math.min(1.05, (h / floors) * 0.31)
  const lobby = Math.min(3.25, cap / floors)
  const levels = Math.max(1, floors - 1)
  const stack = (l, r, tint, offset = 0) => {
    const u = 14 * 256 + 1 + (seed % 11) * 9 + offset
    uvQuad(
      solid,
      at(l, lobby, 0.04),
      at(r, lobby, 0.04),
      at(r, cap, 0.04),
      at(l, cap, 0.04),
      tint,
      -u - 0.002,
      0.002,
      -0.996,
      levels - 0.004
    )
  }
  panel(0, len, 0, h, 0, stucco)
  if (len < 2.5) return
  panel(0, len, cap, h, 0.024, apron)
  // End elevations have large blank panels between thin service windows.
  if (!along && len > 11) {
    for (const f of [0.29, 0.71]) stack(len * f - 0.72, len * f + 0.72, stucco, Math.round(f * 10))
    return
  }
  if (name === 'Atlántico' && !along) return
  if (len < 4.3) return
  if (!along || len < 6.2) {
    stack(len * 0.14, len * 0.86, apron)
    if (street) panel(0.3, len - 0.3, 0, lobby, 0.04, 0x4e514d)
    return
  }
  const count = Math.max(1, Math.round(len / (churuata ? 13 : 10)))
  const width = len / count
  for (let k = 0; k < count; k++) {
    const start = k * width
    const bay = (l, r, tint, n) => stack(start + l * width, start + r * width, tint, k * 6 + n)
    if (name === 'Karuay') {
      for (let j = 0; j < 4; j++) bay(j * 0.25 + 0.012, (j + 1) * 0.25 - 0.012, apron, j)
    } else if (name === 'Atlántico') {
      bay(0.06, 0.49, apron, 0)
      const a = start + 0.51 * width,
        b = start + 0.89 * width
      panel(a, b, lobby, cap, 0.12, 0xe0d2b8)
      for (let j = 0; j < levels; j++) {
        const dy = (cap - lobby) / levels,
          y = lobby + j * dy
        panel(a + 0.17, b - 0.17, y + 0.18 * dy, y + 0.79 * dy, 0.14, 0x8c604a)
      }
    } else if (name === 'Kamarata' || name === 'Vista Hermosa') {
      bay(0.08, 0.43, apron, 0)
      bay(0.44, 0.81, apron, 1)
      bay(0.88, 0.98, apron, 2)
    } else if ((churuata || name === 'Karimán Parú') && width > 11) {
      bay(0.105, 0.221, apron, 0)
      bay(0.337, 0.495, apron, 1)
      bay(0.5, 0.603, stucco, 2)
      bay(0.608, 0.762, apron, 3)
      bay(0.853, 0.958, apron, 4)
    } else {
      bay(0.09, 0.255, apron, 0)
      bay(0.35, 0.65, apron, 1)
      bay(0.75, 0.917, apron, 2)
    }
    if (!street) continue
    const lo = start + width * 0.33,
      hi = start + width * 0.76
    uvQuad(
      solid,
      at(lo, 0.13, 0.054),
      at(hi, 0.13, 0.054),
      at(hi, lobby, 0.054),
      at(lo, lobby, 0.054),
      0x485353,
      -2048.01,
      0.01,
      -3.98,
      0.98
    )
    panel(lo, hi, 0.1, 0.36, 0.086, 0x817761)
    panel(lo, hi, lobby * 0.73, lobby * 0.73 + 0.09, 0.086, 0x9b9382)
    for (const col of [lo, hi]) panel(col - 0.085, col + 0.085, 0, lobby, 0.48, stucco)
    panel(start + 0.06 * width, start + 0.27 * width, 0.92, lobby - 0.45, 0.07, 0x485252)
    for (let q = 0.08; q < 0.27; q += 0.036)
      panel(start + q * width, start + q * width + 0.046, 0.92, lobby - 0.45, 0.12, 0x96948b)
    panel(lo, hi, lobby - 0.19, lobby + 0.03, 0.5, apron)
    solid.quad(at(lo, lobby, 0.5), at(hi, lobby, 0.5), at(hi, lobby), at(lo, lobby), stucco)
    // Full-height external buttress with a shaded return.
    const a = start + width * 0.26,
      b = a + width * 0.05
    panel(a, b, 0, cap, 0.21, stucco)
    for (const d of [a, b])
      solid.quad(at(d, 0), at(d, 0, 0.21), at(d, cap, 0.21), at(d, cap), 0xb2a68d)
  }
}

function apartmentRoof(profile, solid, x, z, h, street) {
  const { angle, apron, stucco } = profile
  const top = h + (street ? 2.4 : 2.8)
  prism(solid, x, z, 5.2, 6.2, h, top, apron, stucco, angle)
  prism(solid, x, z, 5.45, 6.43, top, top + 0.18, stucco, 0xc5bba6, angle)
  if (!street) return
  for (const s of [-1, 1]) {
    prism(
      solid,
      x - s * 3.11 * sin(angle),
      z + s * 3.11 * cos(angle),
      3.35,
      0.05,
      top - 0.7,
      top - 0.24,
      0x514f44,
      0x766f5c,
      angle
    )
  }
}

// Villa Asia, the Guri approach and adjoining residential streets. Use the
// nearest street to choose the actual gate side once per footprint, including
// diagonal lots. Do not turn every wall into a driveway or draw across a road.
const residentialEdges = new WeakMap()
function residentialEdge(block, x, z) {
  if (residentialEdges.has(block)) return residentialEdges.get(block)
  const p = block[2]
  let best = -1,
    nearest = Infinity
  const road = roadAt(x, z, cell(x, z)[0], 4)
  if (road.d < 51)
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i],
        dz = p[i + 3] - p[i + 1],
        len = hyp(dx, dz)
      if (len < 4.8 || len > 32) continue
      const a = (p[i] + p[i + 2]) * 0.5,
        b = (p[i + 1] + p[i + 3]) * 0.5
      const u = road.x - a,
        v = road.z - b,
        dist = hyp(u, v)
      if (dist < road.w * 0.5 || dist > 36 || Math.abs(dx * u + dz * v) > 0.8 * len * dist) continue
      if (inside(a + (u / dist) * 0.22, b + (v / dist) * 0.22, p)) continue
      const rank = dist + (Math.abs(dx * u + dz * v) / len) * 0.6 - len * 0.1
      if (rank < nearest) {
        nearest = rank
        best = i / 2
      }
    }
  residentialEdges.set(block, best)
  return best
}

function villaFront(solid, at, panel, len, h, seed, ox, oz) {
  const paint = [0xe0ceb0, 0xf1ebd7, 0xd8c4a3, 0xb7c7b6, 0xd7b092, 0xddd9cf][seed % 6]
  const metal = [0x48524d, 0x58544a, 0xbfbbab, 0x435056, 0x815b42][seed % 5]
  const gate = Math.min(len * 0.47, seed % 3 ? 3.35 : 5.25)
  const top = Math.min(h - 0.52, 2.43)
  const left = seed % 2 === 0
  const l = left ? 0.39 : len - gate - 0.39,
    r = l + gate
  const a = left ? r + 0.32 : 0.32,
    b = left ? len - 0.32 : l - 0.32
  const surface = (x, y, z, t, d, tint, kind, w, rows = 1) =>
    uvQuad(
      solid,
      at(x, z, d),
      at(y, z, d),
      at(y, t, d),
      at(x, t, d),
      tint,
      -kind * 256 - 0.004,
      0.004,
      -w + 0.008,
      rows - 0.008
    )
  // Pale rendered enclosure, garage and a separately barred front room.
  panel(0, len, 0, h, 0, paint)
  // Set back from the pavement by the measured frontage-to-kerb distance.
  const [cx, , cz] = at((l + r) * 0.5, 0)
  const road = roadAt(cx + ox, cz + oz)
  const setback = Math.min(9, road.d - road.w * 0.5 - 0.22)
  const pad = (u, v, f, g, y, tint) =>
    solid.quad(at(u, y, f), at(v, y, f), at(v, y, g), at(u, y, g), tint)
  if (setback > 0.45) {
    pad(l - 0.26, r + 0.26, 0.01, setback, 0.048, 0xb6aca0)
    for (const u of [l + gate * 0.2, r - gate * 0.2])
      pad(u - 0.17, u + 0.17, 0.04, setback, 0.052, 0x989187)
    pad(0, len, 0, Math.min(setback, 0.88), 0.06, 0xbfb5a4)
    if (setback > 2.3) {
      const d = setback - 1.5
      panel(a, b, 0, 0.62, d, paint)
      panel(a, b, 0.62, 0.7, d, 0x9e8872)
      for (const x of [a, b]) panel(x - 0.11, x + 0.11, 0, 1.75, d + 0.04, paint)
      panel(a, b, 1.48, 1.56, d, metal)
      for (let x = a + 0.2; x < b; x += 0.36) panel(x, x + 0.043, 0.7, 1.51, d, metal)
    }
  }
  panel(0, len, 0, 0.36, 0.022, 0x928975)
  panel(l - 0.09, r + 0.09, 0, top + 0.11, 0.05, 0x353c38)
  surface(l, r, 0.06, top, 0.078, metal, 4, gate * 0.55)
  panel((l + r) * 0.5 - 0.034, (l + r) * 0.5 + 0.034, 0.06, top, 0.108, 0x313934)
  for (const x of [l - 0.16, r + 0.16]) panel(x - 0.112, x + 0.112, 0, top + 0.26, 0.15, paint)
  const windowEnd = Math.min(b, a + 3.5)
  surface(a, windowEnd, 0.96, top - 0.14, 0.045, 0x536267, 8, 3)
  for (let d = a; d < windowEnd; d += 0.23) panel(d, d + 0.027, 0.93, top - 0.11, 0.11, metal)
  panel(a - 0.08, windowEnd + 0.08, 0.89, 0.99, 0.155, 0xaaa38e)
  if (b - windowEnd > 1.65) {
    const door = windowEnd + 0.38
    surface(door, door + 1.05, 0, top - 0.08, 0.075, metal, 4, 0.6)
    panel(door + 0.12, door + 0.18, 0.95, 1.22, 0.11, 0xc0b792)
  }
  if (h > 5.2) surface(0.08, len - 0.08, 3.21, h, 0.024, paint, 1, Math.round(len / 3.2))
  // Actual overhang and soffit read as a local clay tile or metal rain hood.
  const red = seed % 3 !== 0
  const cover = red ? 0xb56543 : 0xa8a899
  const from = seed % 4 ? 0 : l - 0.25,
    to = seed % 4 ? len : r + 0.25
  const y = top + 0.15,
    d = red ? 0.87 : 0.6
  uvQuad(
    solid,
    at(from, y + 0.31),
    at(to, y + 0.31),
    at(to, y, d),
    at(from, y, d),
    cover,
    -1280.01,
    0,
    -(to - from) * 5,
    3
  )
  panel(from, to, y - 0.12, y, d, cover)
  solid.quad(
    at(from, y - 0.12),
    at(to, y - 0.12),
    at(to, y - 0.12, d),
    at(from, y - 0.12, d),
    0x918476
  )
}

function buildBlock(block, ox, oz, surfaces, street = false) {
  if (signatureBuilding(block)) return
  const { walls, solid, shops, signs } = surfaces
  const [height, commercial, p] = block
  const [l, t, r, b] = block.b,
    mx = (l + r) * 0.5,
    mz = (t + b) * 0.5
  const school = mx > 1940 && mx < 2150 && mz > -600 && mz < -350
  const mall = hyp(mx + 623, mz - 261) < 16
  const orinokia = hyp(mx + 1266, mz - 298) < 18
  const front = namedFronts.get(block)
  const elevation =
    {
      'C.C. Ciudad Alta Vista I': 16,
      'Biblioteca Central de la UCAB': 21,
      'C.C. Naraya': 22,
      'C.C. Babilonia': 18,
      'Ciudad Traki Alta Vista': 18,
    }[front?.name] || height
  const district = districtModels.get(block)
  const campus = campusWalls.get(block)
  const site = facadeSites.get(block)
  const unare = unareColours.get(block)
  const survey = surveyedFacades.get(block)
  const outer = outerFronts.get(block)
  const warehouse =
    !outer &&
    (mx < -2140 || survey?.use === 'industrial') &&
    !front &&
    !site &&
    !district &&
    !retailByBlock.has(block) &&
    (survey?.use === 'industrial' ||
      cell(mx, mz)[2].some(([kind, ring]) => kind === 4 && inside(mx, mz, ring)))
  const h = montevideoHomes.has(block)
    ? 7.25
    : loeflingTowers.has(block)
      ? height
      : district
        ? street
          ? district.podium
          : aerialHeight(district.podium)
        : school
          ? 8.7
          : mall
            ? 21
            : orinokia
              ? 14
              : street
                ? (outer?.height ?? siteHeights[site] ?? elevation)
                : aerialHeight(outer?.height ?? siteHeights[site] ?? elevation)
  if (site === 86) return drawAngi(block, ox, oz, solid, street, h)
  const seed = Math.abs(Math.round(mx * 113 + mz * 73))
  const costa = mx > 737 && mx < 822 && mz > -1040 && mz < -900 && commercial
  const patio =
    costa && hyp(mx - 798, mz + 974) < 6 ? 4 : costa && hyp(mx - 778, mz + 945) < 6 ? 5 : 0
  const style =
    orinokia || costa || mall
      ? 6
      : h > 16
        ? [4, 5, 7, 5, 1][seed % 5]
        : school
          ? 2
          : commercial || retailByBlock.has(block)
            ? 3
            : h > 20 && seed % 3 === 0
              ? 1
              : seed % 2
                ? 0
                : 2
  const tint =
    style < 2
      ? [0xece7e2, 0xb5d0d4, 0xe2ede7, 0xe7d2bb, 0xd5dcce, 0xeac4ae, 0xfffbf7][seed % 7]
      : [0xf3e5d6, 0xe1ebee, 0xf8f5e8, 0xf5e1bf, 0xe1d8cb][seed % 5]
  const retail = retailByBlock.get(block)
  const plainHome =
    !outer && !campus && !district && !site && !unare && !front && !retail && !commercial
  const apartments = plainHome && guayanaApartments.get(block)
  const home =
    plainHome &&
    !warehouse &&
    !school &&
    !apartments &&
    !loeflingTowers.has(block) &&
    inPlayArea(mx, mz)
      ? housingFinish(block, mx, mz, seed)
      : null
  const walkUp = home && (survey?.use === 'apartments' || height > 9.5)
  const roof = campus
    ? campus.roof
    : unare
      ? 0x969696
      : (survey?.roof ??
        block.roofTint ??
        (home?.tiled && !walkUp
          ? home.tile
          : h <= 7 && !commercial && !warehouse
            ? localRoof(seed, coverAt(mx, mz))
            : lightRoof[seed % 6]))
  const ring = []
  for (let i = 0; i < p.length - 2; i += 2) ring.push(new THREE.Vector2(p[i] - ox, p[i + 1] - oz))
  if (district) drawDistrict(block, district, ox, oz, surfaces, street)
  if (!district && !roofCache.has(block))
    roofCache.set(block, THREE.ShapeUtils.triangulateShape(ring.slice(), []))
  const pitched =
    !montevideoHomes.has(block) &&
    !campus &&
    !walkUp &&
    !home?.modern &&
    height <= 6.5 &&
    !warehouse &&
    !commercial &&
    !school &&
    ring.length === 4 &&
    r - l < 29 &&
    b - t < 29
  const emitRoof = solid.roofTriangle ?? solid.tri
  const gable =
    warehouse &&
    mx < -2140 &&
    !campus &&
    !unare &&
    !survey?.roof &&
    ring.length === 4 &&
    height >= 4 &&
    height <= 14 &&
    shedRoof(ring, h, roof, emitRoof, solid)
  if (!district && pitched) {
    // A short ridge follows the long axis. Keep a single peak on skew
    // parcels where a ridge might extend outside the surveyed outline.
    const offset = ring[0].distanceTo(ring[1]) < ring[1].distanceTo(ring[2]) ? 1 : 0
    const [a, b, c, d] = ring.map((_, i) => ring[(i + offset) % 4])
    const span = Math.min(a.distanceTo(d), b.distanceTo(c))
    const rise = Math.min(1.65, span * 0.166)
    const ridge = (f) => [
      ((a.x + d.x) * (1 - f) + (b.x + c.x) * f) * 0.5,
      h + rise,
      ((a.y + d.y) * (1 - f) + (b.y + c.y) * f) * 0.5,
    ]
    const regular =
      Math.abs((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)) >
      0.87 * a.distanceTo(b) * a.distanceTo(d)
    const hip = Math.min(0.39, (0.48 * span) / Math.max(0.1, a.distanceTo(b)))
    const start = ridge(hip),
      end = ridge(1 - hip)
    const long =
      home &&
      regular &&
      inside(start[0] + ox, start[2] + oz, p) &&
      inside(end[0] + ox, end[2] + oz, p)
    const peak = [mx - ox, h + rise, mz - oz]
    const corners = long ? [start, end, end, start] : [peak, peak, peak, peak]
    const base = [a, b, c, d].map((v) => [v.x, h, v.y])
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4,
        u = base[j],
        v = base[next]
      const col = (v[0] - u[0]) * 0.75 + (v[2] - u[2]) * 0.67 < 0 ? roof : shadedRoof(roof)
      emitRoof(u, v, corners[next], col)
      if (corners[j] !== corners[next]) emitRoof(u, corners[next], corners[j], col)
    }
  }
  // Low corrugated annexes punctuate flat residential roofs. Keep them
  // within the outline and omit them entirely from the street scene.
  if (
    !district &&
    !pitched &&
    !campus &&
    !street &&
    !warehouse &&
    !site &&
    !commercial &&
    h <= 7 &&
    seed % 4 === 0 &&
    r - l >= 9 &&
    b - t >= 9 &&
    inside(mx, mz, p) &&
    inside(mx + 2, mz + 2, p) &&
    inside(mx - 2, mz - 2, p)
  ) {
    prism(solid, mx - ox, mz - oz, 3.18, 2.64, h, h + 0.56, 0x978f80, shadedRoof(roof))
  }
  if (!district && !pitched && !gable)
    for (const face of roofCache.get(block)) {
      const [a, b, c] = face.map((k) => [ring[k].x, h, ring[k].y])
      emitRoof(a, b, c, roof)
    }
  const gateEdge =
    home && !walkUp && height <= 9.5 && height >= 3 && r - l < 44 && b - t < 44
      ? residentialEdge(block, mx, mz)
      : -1
  const baysByEdge = tenantBays.get(block)
  const loading = warehouse && street && mx < -2140 && height >= 4 ? loadingEdge(block) : null
  const localMall = front?.name === mallI || front?.name === mallII
  const central = street && commercialDistrict(mx, mz)
  const widthOfFront = front?.name === 'C.C. Mamy' ? 3.65 : 4.4
  for (let i = 0; i < ring.length; i++) {
    let a = ring[i],
      b = ring[(i + 1) % ring.length]
    const len = a.distanceTo(b)
    if (len < 0.1) continue
    const ux = (b.x - a.x) / len,
      uz = (b.y - a.y) / len
    const side = inside(ox + (a.x + b.x) / 2 - uz * 0.18, oz + (a.y + b.y) / 2 + ux * 0.18, p)
      ? -1
      : 1
    const at = (d, y, f = 0) => [a.x + ux * d - uz * f * side, y, a.y + uz * d + ux * f * side]
    const panel = (from, to, y1, y2, f, col) =>
      solid.quad(at(from, y1, f), at(to, y1, f), at(to, y2, f), at(from, y2, f), col)
    if (campus) {
      // District meshes already supply their own eaves and roof planes.
      if (!district) teachingFace(campus, solid, at, len, 0, h, street)
      continue
    }
    if (outer) {
      const draw = outer.render ?? outerFace
      draw(outer, surfaces, at, panel, side, len, h, i, street, baysByEdge?.get(i))
      continue
    }
    if (loeflingTowers.has(block)) {
      loeflingFace(solid, at, panel, len, h, street, uz * side < 0)
      continue
    }
    if (apartments) {
      const along = Math.abs(ux * cos(apartments.angle) + uz * sin(apartments.angle)) > 0.76
      apartmentFace(
        apartments,
        solid,
        at,
        panel,
        len,
        h,
        Math.round(height / 3),
        street,
        seed + i,
        along
      )
      continue
    }
    if (walkUp) {
      walkUpFace(
        solid,
        at,
        panel,
        len,
        h,
        Math.max(1, Math.round(height / 3.1)),
        home,
        survey?.compound,
        street
      )
      continue
    }
    if (montevideoHomes.get(block) === i) {
      montevideoFront(solid, at, panel, len, h, street)
      continue
    }
    if (i === gateEdge) {
      if (street && home.place === 'Villa Asia' && len >= 6.6 && height >= 3.2 && height <= 8)
        villaFront(solid, at, panel, len, h, seed, ox, oz)
      else neighbourhoodFront(solid, at, panel, len, h, home, street, ox, oz, surfaces.leaves)
      continue
    }
    if (home) {
      houseWall(solid, at, len, h, home, i, street)
      continue
    }
    if (unare) {
      unareEdge(panel, len, h, unare, height / 3, street)
      continue
    }
    if (warehouse) {
      const blind = loading !== null && loading >= 0 && loading !== i
      warehouseEdge(solid, at, panel, len, h, seed, street && !blind, survey)
      if (blind && len > 4) {
        panel(0, len, 0, h * 0.26, 0.02, 0x94816b)
        panel(0.29, len - 0.29, h * 0.72, h * 0.86, 0.035, 0x535e61)
        panel(0, len, h - 0.18, h, 0.08, 0x374f69)
        for (let x = 0.35; x < len - 0.17; x += 5.8) panel(x, x + 0.14, 0, h, 0.065, 0x617684)
      }
      continue
    }
    const tenants = baysByEdge?.get(i)
    const storefront =
      street &&
      len >= 6 &&
      h >= 3.3 &&
      (commercial || (retail && (central || costa || tenants?.some((id) => id !== null)))) &&
      !school &&
      hyp(mx - 2273, mz - 1546) > 39 &&
      !orinokia &&
      (!mall || central)
    const base = storefront ? Math.min(widthOfFront, h - 0.12) : 0
    const bays = Math.max(0.24, Math.round(len / 3.65) * 0.25)
    const floors = Math.max(1, Math.round((h - base) / 3.2))
    if (site) {
      if (!district) drawElevation(site, solid, at, len, 0, h, floors, street)
      // Alta Vista I has a vehicle ramp along the north parking deck.
      // Keep the shop bays on the retail sides of this same footprint.
      const parkingRamp = site === 38 && ux * side < -0.8
      if (street && storefront && !parkingRamp && len > 7 && shopArcades.has(site)) {
        const bays = baysByEdge?.get(i) ?? new Array(Math.max(1, Math.round(len / 11))).fill(null)
        arcadeFront({
          surfaces,
          at,
          panel,
          side,
          len,
          bays,
          base: Math.min(base, 3.1),
          name: front?.name,
          seed: seed + i,
        })
      }
      continue
    }
    if (!district && h - base > 0.2) {
      // Vary the first window on neighbouring low-rise houses. Keep complete
      // floors and the original UV scale, including on angled side walls.
      const phase = plainHome && style < 3 ? ((seed + i * 3) % 4) * 0.25 : 0
      uvQuad(
        walls,
        at(0, base),
        at(len, base),
        at(len, h),
        at(0, h),
        survey?.wall ?? tint,
        128 * style + phase + 0.01,
        0.005,
        style === 6
          ? len / 12
          : style >= 4
            ? Math.max(1, Math.round(len / (style === 4 ? 19 : 11))) - 0.01
            : bays - 0.02,
        style === 6 ? (h - base) / 5 : floors / (style >= 4 ? 5 : 3) - 0.01
      )
    }
    if (
      storefront &&
      !district &&
      !central &&
      !costa &&
      !mall &&
      typeof cascoShops === 'function' &&
      cascoShops(mx, mz, surfaces, at, panel, side, len, h, base, tenants, seed + i)
    )
      continue
    if (storefront && (central || (!costa && tenants))) {
      const bays = baysByEdge?.get(i) ?? new Array(Math.max(1, Math.round(len / 12))).fill(null)
      arcadeFront({ surfaces, at, panel, side, len, bays, base, name: front?.name, seed: seed + i })
    } else if (storefront) {
      const count = Math.min(12, Math.max(1, Math.round(len / (costa ? 10 : 14))))
      for (let j = 0; j < count; j++) {
        const start = (len * j) / count,
          end = (len * (j + 1)) / count
        const id = costa ? patio || 6 : (seed + i * 3 + j) % 4,
          kind = shopNames[id][1]
        // Orient lettering toward the outside regardless of polygon winding.
        const [u, v] = side > 0 ? [start, end] : [end, start]
        const corners = (y0, y1, d) => [at(u, y0, d), at(v, y0, d), at(v, y1, d), at(u, y1, d)]
        const local = costa || (seed + j) % 4 !== 2
        const row = costa ? j % 2 : local ? (seed + i + j) % 4 : kind
        uvQuad(
          shops,
          ...corners(0, base * 0.79, 0.025),
          0xffffff,
          local ? 0.503 : 0.003,
          0.754 - row * 0.25,
          0.494,
          0.241
        )
        const accent = costa ? 0x323838 : [0x8c5424, 0x236653, 0x863333, 0x334854][kind]
        panel(start, end, base * 0.73, base, 0.035, accent)
        for (let t = start + 0.1; t < end - 0.1; t += 2.4)
          panel(t, t + 0.065, 0, base * 0.73, 0.075, 0x364348)
        if (!costa || (!patio && j === Math.floor(count / 2)))
          signFace(signs, id, ...corners(base * 0.73, base * 0.998, 0.058))
        solid.quad(
          at(u, base * 0.73, 0.06),
          at(v, base * 0.73, 0.06),
          at(v, base * 0.7, 1.05),
          at(u, base * 0.7, 1.05),
          accent
        )
        panel(start, end, base * 0.67, base * 0.71, 1.045, accent)
        panel(start, start + 0.2, 0, base, 0.09, 0xd3cbbb)
      }
    }
    if (len < 3) continue
    if (street && district && district.edge === i && !front && h >= 2.9) {
      if (district.index === 25759) samanesEntry(surfaces, at, panel, side, len, district.sign)
      else districtDoor({ model: district, at, panel, len, h, side, solid, signs, storefront })
    }
    if (district && !front && !mall && !orinokia) continue
    if (street || h > 11) {
      panel(0, len, h - 0.33, h + 0.24, 0.05, 0xd6d1c4)
      if (!storefront) panel(0, len, 0, 0.55, 0.055, 0x797369)
    }
    if (((mall && !street) || orinokia) && len > 7) {
      // Alta Vista's horizontal ribbon windows and white concrete floor plates.
      for (const y of mall ? [4.6, 10, 15.4] : [5.4]) {
        panel(0, len, y, y + 2, 0.14, 0x234457)
        panel(0, len, y - 0.6, y, 0.86, 0xefdec2)
        solid.quad(at(0, y, 0.13), at(len, y, 0.13), at(len, y, 0.86), at(0, y, 0.86), 0xf7ebd3)
        for (let k = 0; k < len - 0.14; k += 2.9) panel(k, k + 0.13, y, y + 2, 0.17, 0xdae1d5)
      }
    }
    if (central && front && len > 7) {
      landmarkFront({
        name: front.name,
        at,
        side,
        len,
        h,
        panel,
        solid,
        signs,
        id: front.id,
        primary: front.edge === i,
      })
    }
    if (front?.scheme) facadeDetail(front.scheme, panel, len, h, street)
    if (
      street &&
      front &&
      i === front.edge &&
      h > 5 &&
      !(
        central &&
        (localMall || front.name === 'Ciudad Traki Alta Vista' || front.name === 'C.C. Mamy')
      )
    ) {
      const id = front.id,
        w = Math.min(16, len - 0.6),
        y = Math.min(5.9, h - 1.1)
      const l = (len - w * side) / 2,
        r = (len + w * side) / 2
      signFace(
        signs,
        id,
        at(l, y - 0.95, 0.93),
        at(r, y - 0.95, 0.93),
        at(r, y + 0.95, 0.93),
        at(l, y + 0.95, 0.93)
      )
    }
    if (district || front?.scheme || (central && front?.name === 'C.C. Mamy')) continue
    if (!street && h > 19 && len > 5 && style !== 6) {
      const glass = style === 7 || (style === 1 && seed % 3 === 0)
      // Inset blue glazing, pale structural piers and the warm sunlit
      // balcony rims that remain visible at neighbourhood distance.
      if (glass) {
        panel(0.65, len - 0.65, 1.2, h - 0.7, 0.17, 0x1376a1)
        for (let j = 2.2; j < len - 0.7; j += 3.3) panel(j, j + 0.31, 1.2, h - 0.7, 0.21, 0x245771)
      }
      for (let y = h - 3.4; y > 2.2; y -= 3.6) {
        if (glass) {
          panel(0.65, len - 0.65, y, y + 0.32, 0.22, 0x78c7de)
          panel(0.65, len - 0.65, y - 0.31, y, 0.22, 0x16446b)
        } else {
          panel(0.12, len - 0.12, y - 1.25, y, 0.33, 0x465566)
          panel(0, len, y, y + 0.55, 0.38, 0xffecd3)
        }
      }
      for (const u of [0, len - 0.83]) panel(u, u + 0.83, 0, h + 0.21, 0.46, 0xfff7e8)
      if (!glass && len > 11) {
        const warm = [0xffe8c8, 0xfff9e9, 0xeaa37a, 0xf5d3aa][seed % 4]
        for (let k = 3; k < len - 1; k += 3.55) panel(k, k + 0.62, 1.6, h, 0.46, 0xfff8ef)
        const u = len * (seed % 2 ? 0.32 : 0.6)
        solid.quad(
          at(u, 0, 0.59),
          at(u, h + 0.86, 0.59),
          at(u, h + 0.86, 1.69),
          at(u, 0, 1.69),
          0xc2947e
        )
        panel(u, u + 1.79, 0, h + 0.86, 1.69, warm)
      }
      panel(0, len, h - 0.68, h + 0.51, 0.61, glass ? 0xf0e4c8 : 0xfaf3dd)
      solid.quad(
        at(0, h + 0.51, 0.61),
        at(len, h + 0.51, 0.61),
        at(len, h + 0.51, -0.64),
        at(0, h + 0.51, -0.64),
        0xfff0dc
      )
      panel(0, len, h, h + 0.51, -0.64, 0x776154)
    }
    if (street && h > 14 && len > 6 && style !== 6) {
      // Shade ledges and projecting balcony fronts give the street camera
      // real parallax. The aerial renderer uses only the painted elevations.
      for (let j = 1; j < floors; j++) {
        const y = base + (j * (h - base)) / floors
        const lip = style === 5 ? 0.97 : 0.36
        panel(0, len, y - 0.16, y + 0.05, lip, 0xddcdb6)
        solid.quad(at(0, y), at(len, y), at(len, y, lip), at(0, y, lip), 0x958578)
        if (style === 5) panel(0, len, y + 0.56, y + 0.64, lip, 0x535963)
      }
    }
    if (school || mall || (street && h > 12)) {
      const gap = mall ? 6 : school ? 3.7 : 9
      for (let j = 0; j < len - 0.3; j += gap) {
        const d = school ? 0.9 : 0.36
        panel(j, j + 0.26, base, h, d, school ? 0xc6b696 : 0xe2dfd1)
        solid.quad(at(j, base), at(j, h), at(j, h, d), at(j, base, d), 0x999489)
      }
      if (school || mall) {
        for (let y = 3.9; y < h; y += 4.2) {
          panel(0, len, y - 0.26, y + 0.27, 1.1, mall ? 0xb76042 : 0xdacdb7)
          solid.quad(at(0, y), at(len, y), at(len, y, 1.1), at(0, y, 1.1), 0xe2d9c7)
        }
      }
    }
  }
  if (district || site || gable || outer) return
  if (apartments) {
    if (inside(mx, mz, p)) apartmentRoof(apartments, solid, mx - ox, mz - oz, h, street)
    return
  }
  // Skylight strips and rooftop service runs follow the Alta Vista street grid.
  if (mall || orinokia || hyp(mx + 336, mz - 158) < 16) {
    const angle = -0.345
    for (let u = -340; u <= 340; u += 34)
      for (const v of [-28, 0, 28]) {
        const x = mx + u * cos(angle) - v * sin(angle),
          z = mz + u * sin(angle) + v * cos(angle)
        if (![-14, 0, 14].every((dx) => inside(x + dx * cos(angle), z + dx * sin(angle), p))) continue
        const top = v === 0 ? h + 2.7 : h + 0.96
        prism(solid, x - ox, z - oz, 31, 8, h, top, 0x897965, 0xe2ddd2, angle)
        prism(
          solid,
          x - ox,
          z - oz,
          28,
          6,
          top,
          top + 0.14,
          0xaababb,
          v === 0 ? 0x789498 : 0xb0aaa1,
          angle
        )
        for (let i = -10; i <= 10; i += 5) {
          prism(
            solid,
            x + i * cos(angle) - ox,
            z + i * sin(angle) - oz,
            0.32,
            6,
            top + 0.14,
            top + 0.23,
            0xebe5d9,
            0xebe5d9,
            angle
          )
        }
      }
  }
  if (h > 6 && r - l > 24 && b - t > 25) {
    const count = Math.min(street ? 5 : 18, Math.ceil(((r - l) * (b - t)) / 600))
    for (let i = 0; i < count; i++) {
      const x = l + 5 + ((seed + i * 37) % (r - l - 10)),
        z = t + 5 + ((seed * 13 + i * 63) % (b - t - 10))
      if (!inside(x, z, p)) continue
      prism(solid, x - ox, z - oz, 4, 2.9, h, h + 0.83, 0x93989a, 0xdcd9d0, 0.0)
      prism(solid, x - ox, z - oz, 2.9, 1.4, h + 0.82, h + 0.95, 0x71787c)
    }
  }
  if (h > 10 && r - l > 9 && b - t > 9 && inside(mx, mz, p)) {
    const x = mx - ox,
      z = mz - oz
    prism(solid, x, z, 5.4, 4, h, h + 2, 0xbdbbb1, 0xdad5ca)
    if (!street && h > 24 && r - l > 16 && b - t > 15) {
      const angle = atan2(p[3] - p[1], p[2] - p[0])
      prism(solid, x, z, 10.6, 8, h + 0.1, h + 3.17, 0xc7b398, 0x928379, angle)
      prism(solid, x, z, 8.8, 6, h + 3.17, h + 3.46, 0xffedd3, seed % 4 ? 0xffedd3 : 0xe17748, angle)
    }
    if (['radio', 'fins'].includes(front?.scheme?.[3])) rooftopMast(solid, x, z, h + 2)
    else if (h > 30) solid.pole(x + 1, h + 2, z, 0.12, 6, 0x63676d)
  }
}
function prism(batch, x, z, w, d, base, top, wall, roof = wall, angle = 0) {
  const points = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => [
    x + (cos(angle) * a * w) / 2 - (sin(angle) * b * d) / 2,
    top,
    z + (sin(angle) * a * w) / 2 + (cos(angle) * b * d) / 2,
  ])
  // Outward normals keep the light-space shadow bias outside the walls.
  batch.quad(points[3], points[2], points[1], points[0], roof)
  points.forEach((p, i) => {
    const q = points[(i + 1) % 4]
    batch.quad([q[0], base, q[2]], [p[0], base, p[2]], p, q, wall)
  })
}

// A single mesh owns each building. Index exceptional overhangs once so that
// the far side of a large footprint can request its owner independently.
function oversizedOwners(size, stride) {
  const owners = new Map()
  for (const {
    b: [l, t, r, b],
  } of city.blocks) {
    const i = Math.floor((l + r) / (2 * size)),
      j = Math.floor((t + b) / (2 * size))
    const x = i * size,
      z = j * size,
      k = i * stride + j
    if (Math.max(x - l, z - t, r - x - size, b - z - size) <= 150) continue
    const a = owners.get(k) ?? { i, j, l: x, t: z, r: x + size, b: z + size }
    a.l = Math.min(a.l, l)
    a.r = Math.max(a.r, r)
    a.t = Math.min(a.t, t)
    a.b = Math.max(a.b, b)
    owners.set(k, a)
  }
  return owners
}
function footprintDistance(p, a) {
  return hyp(Math.max(a.l - p.x, 0, p.x - a.r), Math.max(a.t - p.z, 0, p.z - a.b))
}

;
// © OpenStreetMap contributors · ODbL 1.0 · see MAP-LICENSE.md
// tools/education.py · OSM way, higher education flag, building indices
const educationParcels = [
[138150317,0,57053,63829,69379,69470],
[138184406,0,34658,43240,50709],
[138184628,0,34740,34871,35542,35579,35603,36224,48842],
[156339317,1,24748,24749,24750,24751,24752,24753,24754,24756,24757,24758,24759,24760,31829,32872,32884,33065,33070,62009,73563,75061],
[156339319,1,26727,27184,27628,27728,27757,27840,28190,28626,29011,31490,58025,67582,68589,69133,69320,71364,71520,71885],
[157001253,0,24816,32288,32444,55564,66189,73134,73190],
[158100874,1,24747,24755,25081,25082,25083,25084,40094,53532],
[158102421,0,38150],
[158136502,0,36476,37376,40483,47751,55869,59270,59626,63836,64253,67625,67639,68387,70187,72050,72931,73848,74353],
[524791438,0,27485,28980,56053,56073,56172,71780],
[524797919,0,26803,26982,27106,27114,27393,28051,28593,30462,31836,31883,32044,33340,33368,59811,60891,63456],
[524920494,0,34717,35392,35508,40778,44879],
[524957043,0,52566,67355],
[524957044,0,34155,34546,36380,36401,36436,36687,37233,37621,50235,51624,51729,53633,63451,63514,65394,66375,66389],
[524983936,1,34176,38273,51301,51803,52165,58451,64250,65641,71549],
[524983978,0,29544,29885,31386,31758,31979,31994,32009],
[525001392,0,34978,35829,35832,36629,36874,37159],
[525014178,0,41038,41391,41561,49515,56044,73530],
[525014180,0,37242,38979,45249,61547],
[525986846,0,35713,39348,40500,42521,48346],
[527109244,0,24609,34124,44792,58271,61986],
[527171774,0,39331,45213,56144,56752,57814,58042,60137,68889,68950,69540,69658,70177,70511,70522,70701,71228,71683,72006,72319,72471,73728],
[527301972,0,36182,36352,36967,38560,40267,40694,44985,49940,53054],
[527301976,0,34120,34229,52164],
[527301977,0,35604,43921,53708,56389,73469],
[527303011,0,35030,50562,63910],
[527303014,0,59040,74833],
[528890786,0,38176,43037,50314,50546,72788],
[528894664,0,34096],
[528894666,0,34193,34936,37839,37992,39134,42464,45375,48867,66501,70385,71125],
[529252849,0,48768],
[529254111,0,34750,35687,36856,39839,43300,47804,51165,52825,55682],
[681001877,0,20713,72199,73025],
[881621359,0,26320,26470,27779,28128,28133,28262,30300,31309,61940,71179,71543,74187],
[881731439,0,28443,31100,33724,33804],
[881731440,0,33694],
[881731444,0,31603,33695],
[881756406,0,24929,24930,24931,24932],
[881756413,0,24310,24927,26234,32089],
[881940953,0,26486,27279,27580,28227,31315,31372,68188,70565,70605,71042,72656],
[881940958,1,24213],
[881956665,0,26041,26584,26629,26632,27097,27535,27807,29204,29273,30447,32774,55559,56777,57317,58603,58982,61251,61847,62076,66055,67994,69002,69746,70197,71529,71839,71847,72474,72908,73046,73364,74271],
[881956669,0,25023,25024,32807,70681],
[881956672,0,25022],
[882334513,0,24815],
[882334514,0,26049,27195,28784,29475,30779,31112,61227,69296,69590,70120,70456],
[882334515,0,24226],
[882334516,0,24227],
[882334520,0,24229],
[882334521,0,25088,25089,25090,25091,25092,25093,25094,25095,25096,25097,25098,25099],
[882334523,0,24231],
[882334525,0,24817,69619,74193],
[882334528,0,24234],
[882334530,0,26275,26321,27457,27711,28239,28483,29071,29126,29597,31943,56547,59513,66000,72426,72934,73038,73239,73579,74524],
[886996050,0,24277],
[887363457,0,24301],
[887466429,0,24308],
[887676185,0,55573,55692,55876,55933,55951,56735,59239,66338,70685,71724,72739,73426,73954,74122,74436,74437,74438,74965,75034],
[887699756,0,26728,28976,31965],
[887870111,1,24339],
[887909910,0,24349],
[887909911,0,24350],
[887982432,1,24352],
[887992496,0,26230,26533,27384,29519,32836],
[888005100,0,55575,55631,55821,55912,56157,56166,56284,56308,56338,56441,56475,56501,56502,56637,56926,60953,60981,63953,74729],
[891375149,0,26125,27007,28015,30235,32535,61066,64554],
[895006693,0,24507],
[898005538,0,24574],
[899477035,0,24612],
[899660398,0,24617],
[902097799,0,24769],
[916014568,0,24865],
[916014569,0,24866],
[917605862,0,24889],
[918219437,1,24895],
[918682819,0,24907],
[919238132,1,24935],
[919238133,1,24936],
[921326928,0,25051],
[1454908915,0,25384],
[1458600573,0,25560],
[1458600574,0,25561],
[1458600575,0,25562],
[1458600576,0,25563],
[1460798186,0,25649],
[1460798187,0,25650],
[1460798188,0,25651],
[1467678567,1,25774],
]

;
// Campus walls share the block's roof, culling, draw batches and collision grid.
// Fit the glazing into structural bays in metres. A perspective change must
// never create extra floors or apply shop signs to a classroom.
const campusWalls = new Map()
function schoolPalette(wall, trim, roof, levels = 0, fins = false) {
  return { wall, trim, roof, levels, fins }
}
const schoolFinishes = [
  schoolPalette(0xf5eddb, 0x337488, 0xb8674a),
  schoolPalette(0xf3dbab, 0xa55137, 0xd2c6aa),
  schoolPalette(0xe2e7d9, 0x3f8061, 0xaebdc2),
  schoolPalette(0xf3f0da, 0x4d6a98, 0xad5542),
]
const university = schoolPalette(0xb16a4c, 0xf0e3cc, 0xd6c7b3, 0, true)
const ucab = schoolPalette(0xba6b50, 0xe2d9ca, 0xe3dfd2, 4)
const firstModule = schoolPalette(0xbd7354, 0xede1cc, 0x74928b, 2)
const mendez = schoolPalette(0xd7e4ee, 0x366695, 0xe0dacc, 2)
const proceres = schoolPalette(0xe3dfc9, 0xae4c38, 0xb65741, 3)
for (const [id, higher, ...indices] of educationParcels) {
  const palette = higher ? university : schoolFinishes[id % schoolFinishes.length]
  for (const i of indices) {
    const b = city.blocks[i]
    // Keep hand-authored landmarks and named facades. A parcel match
    // describes use, it doesn't identify the architecture of every outbuilding.
    if (
      signatureBuilding(b) ||
      facadeSites.has(b) ||
      namedFronts.has(b) ||
      districtModels.get(b)?.name
    )
      continue
    campusWalls.set(b, palette)
  }
}
for (const [finish, ids, height] of [
  [ucab, [24102, 24103, 24104, 24105], 15.4],
  [firstModule, [24118, 24119, 24120], 7.6],
  [schoolPalette(0xb3654b, 0xded7c5, 0x77948b, 3), [24116], 11.8],
  [schoolPalette(0xd4dfd4, 0x597575, 0x819d90, 1), [24117, 24131, 24134]],
  [mendez, [33698, 26214, 27727, 55983]],
  [schoolPalette(0xe9c197, 0x995035, 0xb65e3b, 1), [33808]],
  [schoolPalette(0xdbe0dc, 0x16745a, 0xaca999, 2), [25652]],
]) {
  for (const i of ids) {
    const block = city.blocks[i]
    if (height) block[0] = height
    campusWalls.set(block, finish)
  }
}

// The four wings now enter the grid with all other footprints. Keep their
// original block order so authored finishes and saved links remain stable.
for (const [i, finish] of [
  proceres,
  schoolPalette(0xe8e7d6, 0x788962, 0xacac96, 1),
  schoolPalette(0xe6dfc7, 0xa84d3b, 0x974a3c, 2),
  schoolPalette(0xefece3, 0x879a69, 0xbf6850, 2),
].entries()) {
  campusWalls.set(proceresWings[i], finish)
}

function teachingFace(profile, solid, at, len, bottom, top, street) {
  const { wall, trim, fins } = profile
  const height = top - bottom
  const panel = (a, b, y, t, f, col) =>
    solid.quad(at(a, y, f), at(b, y, f), at(b, t, f), at(a, t, f), col)
  if (street && (profile === university || profile === ucab || profile === firstModule))
    uvQuad(
      solid,
      at(0, bottom),
      at(len, bottom),
      at(len, top),
      at(0, top),
      wall,
      -3328.01,
      0.01,
      -len / 3.2,
      height / 3.4
    )
  else panel(0, len, bottom, top, 0, wall)
  if (len < 2.7 || height < 2.1) return
  const floors = profile.levels || clamp(Math.round(height / 3.6), 1, 7)
  const rise = height / floors
  const aisle = profile === ucab || profile === firstModule
  const bays = clamp(Math.round(len / (fins ? 2 : 4.7)), 1, 28)
  const width = (len - 0.8) / bays
  const depth = aisle ? 0.96 : 0.42
  for (let row = 0; row < floors; row++) {
    const base = bottom + row * rise
    const sill = base + rise * (row === 0 && aisle ? 0.045 : profile === proceres ? 0.42 : 0.32)
    const lintel = base + rise * 0.84
    // Dark transoms stay legible on the small aerial model.
    panel(0.39, len - 0.39, sill, lintel, 0.035, aisle ? 0x28373d : 0x3c525c)
    panel(0, len, base + rise * 0.9, base + rise, 0.07, trim)
    if (!street) continue
    solid.quad(at(0, lintel), at(len, lintel), at(len, lintel, depth), at(0, lintel, depth), 0x887d70)
    panel(0, len, lintel, lintel + 0.14, depth, trim)
    if (aisle && row > 0) {
      panel(0, len, base, base + rise * 0.265, depth, wall)
      panel(0, len, base + rise * 0.265, base + rise * 0.29, depth, 0xeee0ca)
      panel(0, len, base - 0.14, base, depth, 0x745046)
    }
    for (let i = 0; i < bays; i++) {
      const a = 0.4 + width * i,
        b = a + width
      const door = row === 0 && i === Math.floor(bays / 2) && len > 7
      const glass = door ? base + 0.04 : sill + 0.07
      const x = a + 0.11,
        u = b - 0.08,
        t = lintel - 0.17
      // The district glass shader resolves the frame, blinds and open panes.
      // Author a different stable UV phase for each bay instead of extra mullion geometry.
      uvQuad(
        solid,
        at(x, glass, 0.055),
        at(u, glass, 0.055),
        at(u, t, 0.055),
        at(x, t, 0.055),
        door ? 0x243238 : aisle ? 0x39434b : 0x425464,
        -768.01 - i * 3,
        row + 0.01,
        fins ? -0.98 : -1.98,
        0.98
      )
      if (!aisle) panel(a, b, lintel - 0.39, lintel - 0.33, 0.09, 0x9aaca9)
      if (profile === ucab && row > 0) {
        panel(a, b, base + rise * 0.32, base + rise * 0.35, depth, 0x423b33)
        panel(a, b, base + rise * 0.79, base + rise * 0.84, depth, 0x755849)
      }
    }
  }
  if (!street) return
  for (let i = 0; i <= bays; i++) {
    const x = 0.4 + i * width
    const w = fins ? 0.095 : 0.145
    const d = fins ? 0.77 : aisle ? depth + 0.05 : 0.2
    panel(x - w, x + w, bottom, top, d, fins ? 0xcb774d : aisle ? wall : 0xf4e9d4)
    for (const s of [-w, w])
      solid.quad(
        at(x + s, bottom),
        at(x + s, top),
        at(x + s, top, d),
        at(x + s, bottom, d),
        fins ? 0x864731 : 0x9d8876
      )
  }
  panel(0, len, bottom, bottom + 0.17, 0.12, 0x857566)
}

// Each tower has one continuous balcony elevation facing Av. Atlántico.
// The return wall steps around a central service core on the opposite side.
const loeflingTowers = new Set([city.blocks[25539], city.blocks[25540]])
function loeflingFace(solid, at, panel, len, h, street, back) {
  const brick = 0xaa5b47
  const cap = 0xd6b094
  const rise = h / 16
  if (street)
    uvQuad(solid, at(0, 0), at(len, 0), at(len, h), at(0, h), brick, -3328.02, 0, -len / 3.4, 16)
  else panel(0, len, 0, h, 0, brick)
  if (len < 5) return
  panel(0, len, h - 0.45, h + 0.22, 0.07, cap)
  if (len < 15) {
    panel(0, len * 0.37, 0, h, 0.045, 0xa14f39)
    panel(len * 0.37, len * 0.43, 0, h, 0.08, 0xe6b394)
    return
  }
  for (let row = 0; row < 16; row++) {
    const y = row * rise
    if (back) {
      for (const x of [0.18, 0.51, 0.74]) {
        panel(x * len, (x + 0.13) * len, y + rise * 0.43, y + rise * 0.81, 0.08, 0x494846)
      }
      continue
    }
    for (const f of len > 24 ? [0.07, 0.57] : [0.122]) {
      const left = len * f,
        right = left + len * (len > 24 ? 0.36 : 0.746)
      uvQuad(
        solid,
        at(left, y + 0.12, 0.1),
        at(right, y + 0.12, 0.1),
        at(right, y + rise * 0.94, 0.1),
        at(left, y + rise * 0.94, 0.1),
        0x314351,
        -768.01,
        row + 0.01,
        -6.98,
        0.98
      )
      const out = 1.42
      solid.quad(
        at(left, y + 0.1),
        at(right, y + 0.1),
        at(right, y + 0.1, out),
        at(left, y + 0.1, out),
        0x896358
      )
      panel(left, right, y, y + 0.21, out, cap)
      panel(left, right, y + 0.21, y + 0.96, out - 0.06, 0x35414a)
      if (!street) continue
      panel(left, right, y + 0.95, y + 1.03, out, 0xb5a395)
      for (let k = 0; k <= 8; k++) {
        const x = left + ((right - left) * k) / 8
        panel(x - 0.04, x + 0.04, y + 0.18, y + 1, out, 0x202932)
        if (k % 2 === 0) panel(x - 0.09, x + 0.09, y + 0.18, y + rise, 0.22, 0xc1ab9d)
      }
      if (row % 4 === 1) panel(left + 1, left + 3.2, y + 1.32, y + rise * 0.91, 0.17, 0x87989c)
    }
  }
}

const campusDestinations = new Map()
for (const [id, blocks] of [
  ['ucab-modulos', [24102, 24103, 24104, 24105, 24118, 24119, 24120]],
  ['ucab-patio', [24116]],
  ['gonzalo-mendez', [33698, 33808]],
  ['gonzalo-mendez-i', [26214, 27727, 55983]],
  ['iberoamericano', [25652]],
  ['torres-loefling', [25539, 25540]],
])
  for (const i of blocks) campusDestinations.set(city.blocks[i], secondaryViews.get('#' + id))
for (const wing of proceresWings) campusDestinations.set(wing, secondaryViews.get('#los-proceres'))

// Leave the sports courts and reconstructed public forecourts free of
// randomly placed vegetation. The schools place their own palms here.
function campusGround(x, z) {
  if (x > -830 && x < -620 && z > -458 && z < -238) {
    const a = x + 602,
      b = z + 268.1,
      u = a * cos(0.345) - b * sin(0.345),
      v = a * sin(0.345) + b * cos(0.345)
    if ((u > -191 && u < -37 && v > -122 && v < -45) || (u > -72 && u < -22 && v > -197 && v < -121))
      return true
  }
  if (x < -660 || x > 2230 || z < -1755 || z > 1185) return false
  return (
    (x > 1210 && x < 1308 && z > 1076 && z < 1156) ||
    (x > 652 && x < 777 && z > 345 && z < 432) ||
    (x > 1960 && x < 2009 && z > -65 && z < -28) ||
    (x > 1991 && x < 2120 && z > -97 && z < 22 && Math.abs(z + 0.88 * (x - 1991)) < 16) ||
    (x > 1792 && x < 1846 && z > -96 && z < -52) ||
    (x > -643 && x < -561 && z > -284 && z < -224) ||
    (x > 300 && x < 341 && z > -1714 && z < -1674)
  )
}

;
// Local +Z faces the visitor. Reuse the existing landmark materials and
// sign atlas. No campus adds a frame callback, network request or light.
function buildCampuses({ site }) {
  const cream = 0xf1e5ca,
    brick = 0xb9654a,
    steel = 0x344449,
    glass = 0x345266
  function canopy(s, x, z, w, depth, h, trim) {
    s.box(x, z, w, depth, h, h + 0.28, trim, cream)
    for (const side of [-1, 1]) {
      s.box(x + side * (w / 2 - 0.55), z + depth / 2 - 0.65, 0.33, 0.34, 0, h, cream)
      s.box(x + side * (w / 2 - 0.55), z + depth / 2 - 0.65, 0.43, 0.45, 0, 0.34, 0x918a76)
    }
    s.face(x, z + depth / 2 + 0.03, w, h - 0.09, h + 0.03, 0x716450)
  }
  function fence(s, x, z, w, c) {
    s.box(x, z, w, 0.21, 0, 0.48, c)
    for (const y of [0.6, 1.96]) s.face(x, z, w, y, y + 0.08, steel)
    const count = Math.ceil(w / 0.24)
    for (let i = 0; i <= count; i++) {
      const a = x + w * (i / count - 0.5)
      if (i % 14 === 0) s.box(a, z, 0.18, 0.18, 0, 2.18, c)
      else s.face(a, z + 0.02, 0.051, 0.46, 2.07, steel)
    }
  }
  function planter(s, x, z, tree) {
    s.box(x, z, 3.8, 1.6, 0, 0.38, brick, 0x554834)
    for (let i = -2; i <= 2; i++) s.scrub(x + 0.63 * i, z, 0.94 + 0.15 * cos(i))
    if (tree) s.tree(x, z, tree, true)
  }

  // UCAB. Two carriageways enter the western opening at different angles.
  // Keep both lanes clear and set the sentry booth on the traffic island.
  {
    const s = site('Acceso UCAB', 1822.5, -72.4, -1.21, 39)
    canopy(s, 0, 0, 19.3, 6.6, 4.85, cream)
    s.box(0, 3.29, 19.4, 0.24, 4.45, 5.34, 0xe4d7bc)
    s.label('UCAB    GUAYANA', 0, 4.91, 3.44, 10.4, 0.87, '#17455c')
    for (const x of [-7.8, -6.93, -6.06]) {
      s.face(x, 3.45, 0.8, 4.5, 5.3, x === -7.8 ? 0x168359 : x === -6.93 ? 0xe7b533 : 0x2684a4)
    }
    for (const side of [-1, 1]) {
      s.box(10.75 * side, -0.5, 3.2, 0.5, 0, 3.18, brick)
      planter(s, side * 12, 1.2, 7 + side)
      for (let j = 0; j < 4; j++) s.tree(side * 14, -7 - j * 8, 7 + (j % 3), j % 2 === 1)
    }
    s.box(0, -0.6, 2.2, 9, 0, 0.18, 0xe1af42, 0xb6ad99)
    s.box(0, -0.8, 1.9, 3.1, 0.18, 1.2, brick)
    s.box(0, -0.8, 1.86, 3.04, 1.2, 2.42, glass)
    s.box(0, -0.8, 2.7, 4.1, 2.42, 2.66, cream)
    for (const x of [-0.88, 0, 0.88]) s.face(x, 0.75, 0.09, 1.18, 2.46, steel)
    for (const x of [-1.42, 1.42]) {
      s.box(x, 2, 0.25, 0.34, 0, 0.98, 0xe9af3b)
      s.bar([x, 0.98, 2], [x * 1.4, 4.1, 2], 0.09, 0xe9e9dc)
      for (let i = 1; i < 6; i += 2)
        s.face(x * (1 + i / 15), 2.11, 0.16, 0.98 + i * 0.52, 1.23 + i * 0.52, 0xc64235)
    }
  }
  {
    const s = site('Acceso sur UCAB', 1911.3, 92.8, 0.36, 29)
    canopy(s, 0, 0, 11.4, 4, 3.45, 0xeee6d7)
    s.label('UCAB', 0, 3.51, 2.05, 3.3, 0.76, '#17627b')
    for (const x of [-6.8, 6.8]) planter(s, x, 1.8, 8)
    s.flat(0, 0, 9, 12, 0.083, 0xc8bbab)
    s.flat(0, 14.6, 4.3, 17.2, 0.072, 0xd4c2a5)
    for (let i = 0; i < 9; i++) s.flat(0, 6.2 + 2 * i, 4.26, 0.052, 0.083, 0x807363)
    for (const x of [-3.9, 3.9]) for (let i = 0; i < 5; i++) s.scrub(x, 6.2 + i * 1.55, 1.09)
    for (let i = 0; i < 5; i++) s.flat(0, 3.3 + i * 0.48, 9, 0.11, 0.1, 0x8f7866)
  }
  // Brick teaching wings step along the diagonal. Stair towers face the
  // internal access road. End walls are recessed between the long galleries.
  for (const [x, z] of [
    [2102, -88.4],
    [2066.5, -65.6],
    [2042.8, -33.1],
    [2005, -11.3],
  ]) {
    const s = site('Módulo UCAB', x, z, -2.415, 36)
    s.box(0, 0, 6.4, 3.1, 0, 16.35, brick, cream)
    s.face(0, 1.57, 4.95, 0.27, 15.39, glass)
    for (let i = -2; i <= 2; i++) s.face(i * 1.19, 1.61, 0.092, 0.18, 15.45, 0x202d32)
    for (let i = 1; i <= 8; i++) {
      s.face(0, 1.64, 4.98, i * 1.89, i * 1.89 + 0.13, 0x91a0a1)
      s.face(0, 1.66, 4.92, i * 1.89 - 0.34, i * 1.89, i % 2 ? 0x577484 : 0x324d60)
    }
    s.box(0, 0, 7.04, 3.8, 16.35, 16.66, cream)
    canopy(s, 0, 2.65, 7.15, 3.8, 3.14, cream)
    for (const dx of [-5.3, 5.3]) planter(s, dx, 2.7, 0)
  }
  {
    const s = site('Primer módulo UCAB', 1939.7, -47, -1.194, 97)
    // Repeated covered walk on the parking side, interrupted at classroom doors.
    for (let i = -8; i <= 8; i++) {
      const x = i * 6.7
      s.box(x, 9.68, 0.22, 0.23, 0, 3.06, 0xbfb39f)
      if (i % 3 === 1) s.tree(x + 1.7, 12.5, 7.7)
    }
    s.box(0, 8.43, 111, 3.9, 3.06, 3.31, 0xccbfa9, 0x769188)
    s.flat(0, 8.77, 111, 4.56, 0.066, 0xcdbfa8)
  }
  // The concrete shell above the stage flares towards the upper storey.
  // An elliptical section keeps the sightline open from the grass seating.
  {
    const s = site('Aula Magna y anfiteatro UCAB', 1978.2, -55.8, 0.35, 54)
    const edge = (i, y, r) => [6.3 + r * sin(i * 0.091), y, r * 0.54 * cos(i * 0.091) - 1]
    for (let i = -12; i < 12; i++) {
      const color = i % 2 ? 0xbeb9a9 : 0xc5c0b1
      const a = edge(i, 0, 6),
        b = edge(i + 1, 0, 6),
        u = edge(i, 12.6, 10.6),
        v = edge(i + 1, 12.6, 10.6)
      s.d.quad(a, b, v, u, color)
      for (let j = 1; j < 5; j++) {
        const y = j * 2.52,
          r = 6.025 + j * 0.92
        s.d.quad(
          edge(i, y, r),
          edge(i + 1, y, r),
          edge(i + 1, y + 0.043, r + 0.016),
          edge(i, y + 0.043, r + 0.016),
          0xa39a8b
        )
      }
      s.d.tri(u, v, [6.3, 12.6, -4], 0xe9e2d4)
      if ([2, 3, 4, 7, 8, 9, 14, 15, 16, 19, 20, 21].includes(i + 12))
        s.d.quad(
          edge(i, 9.1, 9.48),
          edge(i + 1, 9.1, 9.48),
          edge(i + 1, 10.6, 10.04),
          edge(i, 10.6, 10.04),
          steel
        )
    }
    s.flat(0, 5.2, 31, 9.2, 0.086, 0xb4a28a)
    s.box(4, 5.2, 16, 5.4, 0.08, 0.39, 0x9e8774, cream)
    for (const dx of [-9, -4, 14]) {
      s.box(dx, 5, 0.31, 0.32, 0, 3.7, cream)
      s.box(dx, 2.1, 0.26, 6.3, 3.47, 3.72, cream)
    }
    s.box(-6.5, 5, 5.4, 0.28, 3.45, 3.72, cream)
    for (let i = -8; i <= 8; i++) s.flat(i * 1.74, 9.06, 1.49, 1.6, 0.09, 0xd7cbb5)
    // Stepped amphitheatre around the central lawn, with an aisle each side.
    const point = (i, r, h) => [r * sin(i * 0.093), h, 5 + 0.77 * r * cos(i * 0.093)]
    for (let j = 0; j < 5; j++)
      for (let i = -13; i < 13; i++) {
        if (i === -9 || i === 8 || (i >= -1 && i <= 1)) continue
        const r = 14.3 + j * 0.98,
          h = 0.21 + j * 0.23
        s.d.quad(point(i, r, 0), point(i + 1, r, 0), point(i + 1, r, h), point(i, r, h), 0x96796a)
        s.d.quad(
          point(i, r, h),
          point(i + 1, r, h),
          point(i + 1, r + 0.96, h),
          point(i, r + 0.96, h),
          0xcbad94
        )
      }
    for (const x of [-11.5, 12.5]) s.tree(x, 8.8, 7.45, true)
    // Raised white UCAB letters laid into the grass, readable from the air.
    const glyphs = ['101101101101111', '111100100100111', '010101111101101', '110101110101110']
    glyphs.forEach((glyph, k) => {
      for (let i = 0; i < 15; i++)
        if (glyph[i] === '1')
          s.box(
            (k * 4 + (i % 3) - 7) * 0.72,
            11.4 + 0.58 * Math.floor(i / 3),
            0.736,
            0.59,
            0.07,
            0.16,
            cream
          )
    })
  }
  buildSportsCourts(site)
  buildSchools(site, canopy, fence, planter)
  iberoSports(site)
  for (const [x, z] of [
    [1571.4, 392.1],
    [1595.6, 445.7],
  ]) {
    const s = site('Residencias Loefling Plaza', x, z, -1.03, 63)
    for (const [y, w, l] of [
      [48.3, 36, 13],
      [51.64, 24, 10],
    ]) {
      s.box(0, 0, w, l, y - 0.43, y + 2.68, 0xa85a43, 0xd2b5a2)
      s.box(0, 0, w + 1.3, l + 1.4, y + 2.68, y + 3.04, 0xc79a7c, 0xf1d8bb)
      for (const side of [-1, 1]) s.face(0, side * (l / 2 + 0.05), w - 4, y + 0.51, y + 2.16, glass)
      for (let i = -w / 2 + 2; i < w / 2; i += 2.75)
        s.face(i, l / 2 + 0.1, 0.37, y + 0.48, y + 2.2, brick)
    }
    canopy(s, 0, 9.1, 8.8, 5.3, 3.36, brick)
    for (const dx of [-15, -7, 8, 16]) planter(s, dx, 11.5, 6 + sin(dx))
  }
}

const padelCenters = [
  [2133.14, -263.75],
  [2146.52, -265.46],
]
function buildSportsCourts(site) {
  const steel = 0x243941,
    white = 0xf1efe3
  const s = site('Pádel UCAB', 2133.14, -263.75, 0.127, 42)
  s.flat(6.75, 0, 29, 24.6, 0.073, 0xc0ab91)
  for (const x of [0, 13.49]) {
    s.flat(x, 0, 10, 20, 0.095, 0x25859c)
    for (const side of [-1, 1]) {
      s.flat(x, side * 6.95, 10, 0.09, 0.12, white)
      s.flat(x, side * 3.5, 0.082, 7, 0.12, white)
      for (const i of [-5, -2.5, 0, 2.5, 5]) s.box(x + i, side * 10, 0.105, 0.105, 0, 3.95, steel)
      for (const z of [-8, -6, -4, -2, 2, 4, 6, 8])
        s.box(x + side * 5, z, 0.11, 0.11, 0.08, Math.abs(z) > 5 ? 4 : 3.12, steel)
      for (const y of [0.21, 2.97, 3.96]) {
        s.face(x, side * 10, 10.15, y, y + 0.087, steel)
        for (const d of [-1, 1]) {
          s.bar([x + side * 5, y, d * (y > 3 ? 6 : 2)], [x + side * 5, y, d * 10], 0.05, steel)
        }
      }
      for (let i = 0; i <= 40; i++) s.face(x - 5 + i / 4, side * 10, 0.026, 3, 4, steel)
      for (const y of [3.25, 3.5, 3.75]) s.face(x, side * 10, 10, y, y + 0.025, steel)
      // Narrow diagonal highlights on clear panels leave the court visible.
      for (let i = -4; i < 5; i += 2.5)
        s.d.quad(
          [x + i, 0.25, side * 10],
          [x + i + 0.1, 0.25, side * 10],
          [x + i + 0.68, 2.98, side * 10],
          [x + i + 0.59, 2.98, side * 10],
          0x92babb
        )
      for (const z of [-6, 6]) {
        s.box(x + side * 5, z, 0.15, 0.15, 4, 6, steel)
        s.box(x + side * 5, z, 0.37, 1.23, 5.94, 6.26, 0xcdd4d2)
      }
      s.box(x + side * 5, 0, 0.12, 0.12, 0, 1.17, steel)
    }
    for (let i = 1; i <= 9; i++) s.face(x, 0, 10, i * 0.099, i * 0.099 + 0.028, steel)
    s.face(x, 0, 10, 0.97, 1.06, white)
  }
  s.box(6.75, 10, 3.1, 0.2, 0, 1.16, steel)
  s.label('PÁDEL', 6.75, 0.64, 10.12, 2.91, 0.73, '#1d5756')
  // Posts and open nets sit on the end lines of all three mapped pitches.
  for (const [, kind, sport, p] of grounds.ucab.features) {
    if (kind !== 'pitch' || sport !== 'soccer' || p.length !== 10) continue
    const span = hyp(p[2] - p[0], p[3] - p[1]),
      depth = hyp(p[6] - p[0], p[7] - p[1])
    const a = span < depth ? 0 : 2
    const pitch = site(
      'Fútbol UCAB',
      (p[0] + p[4]) / 2,
      (p[1] + p[5]) / 2,
      atan2(p[a + 1] - p[a + 3], p[a + 2] - p[a]),
      Math.max(span, depth) * 0.6
    )
    const w = Math.min(span, depth) > 40 ? 7.32 : 3.7,
      h = w > 5 ? 2.44 : 2
    for (const side of [-1, 1]) {
      const z = (side * Math.max(span, depth)) / 2
      for (const x of [-w / 2, w / 2]) pitch.box(x, z, 0.14, 0.14, 0, h, white)
      pitch.box(0, z, w + 0.14, 0.14, h, h + 0.14, white)
      for (let i = -8; i <= 8; i++)
        pitch.bar([(w * i) / 16, h, z], [(w * i) / 16, 0, z + side * 1.35], 0.019, 0xd8d5bb)
    }
  }
}

function buildSchools(site, canopy, fence, planter) {
  const cream = 0xf1e7cf,
    blue = 0x335a85,
    red = 0xb44635,
    metal = 0x2c3f49
  // Los Próceres, Los Olivos. Recessed entry and a low green gallery on
  // the right side of the forecourt, as seen from the parking spaces.
  {
    const s = site('Los Próceres', 1268.5, 1101.5, -0.476, 78)
    s.flat(6, 19.2, 29.2, 38.4, 0.069, 0x968f81)
    s.flat(6, 4, 29.4, 8, 0.08, 0xc6b9a2)
    for (let i = -2; i <= 5; i++) s.flat(i * 3.48, 21.2, 0.14, 7.8, 0.09, 0xf8d67c)
    for (const x of [-6.2, 5.68, 10.7, 15.7]) {
      s.box(x, 8, 4.85, 0.29, 0.09, 0.28, 0xeab141)
      planter(s, x, 5.1, x > 9 ? 6.1 : 3.9)
    }
    for (let i = -2; i <= 4; i++) s.box(i * 3.48, 17, 1.43, 0.2, 0.09, 0.21, 0xdca33d)
    canopy(s, 0, 3.1, 9.3, 5.8, 3.28, 0xb6c396)
    s.box(0, 6, 9.4, 0.35, 3.33, 4.15, 0xbaca9d)
    s.label('COLEGIO LOS PRÓCERES', 0, 3.77, 6.2, 8.95, 0.74, '#b6c697', '#243c4c')
    for (const x of [-3.2, -2.35, 2.35, 3.2]) s.box(x, 5.22, 0.42, 0.46, 0, 3.26, 0xe1bd72)
    s.face(0, 1.38, 6.6, 0.09, 3.18, 0x2e393a)
    for (let i = -3; i <= 3; i++) s.face(i, 1.41, 0.073, 0.12, 3.18, metal)
    for (let i = 0; i < 3; i++)
      s.box(0, 6.61 + i * 0.41, 6.1, 0.42, 0.08, 0.53 - 0.14 * i, 0xb9957a, 0xd2bf9f)
    for (const x of [-5.9, 6.3, 10.4, 14.5]) fence(s, x, 6.4, 3.82, 0x829977)
    s.box(18.1, 11, 4.25, 22, 3.03, 3.32, 0x9cad8b)
    for (let i = 1; i < 22; i += 4) s.box(16.1, i, 0.18, 0.18, 0, 3.03, cream)
    s.tree(13, 9.4, 8.4)
    for (const x of [-19, 16]) s.tree(x, 35, 8.5)
    fence(s, -13.2, 39, 16.8, cream)
    fence(s, 13.2, 39, 16.8, cream)
    for (const x of [-5.2, 5.2]) s.box(x, 39, 0.55, 0.55, 0, 3.1, red)
  }
  {
    // OSM 1460798189. Local z=0 follows the 58 m south wall. The roof
    // remains continuous over the two-storey assembly hall.
    const s = site('Colegio Iberoamericano', -602, -268.1, 0.345, 79)
    const green = 0x16745a,
      glass = 0x345266,
      white = 0xf5f2e7,
      sand = 0xd7b58b,
      tile = 0xd6ddd9
    s.flat(0, 8, 50, 15, 0.083, 0xc3b9a6)
    canopy(s, 0, 3.9, 13, 7, 3.4, green)
    s.box(0, 7.3, 13.04, 0.4, 3.09, 4.17, green)
    s.label('COLEGIO IBEROAMERICANO', 0, 3.65, 7.54, 12.2, 0.94, '#135a4b')
    s.flat(0, -14, 31, 32, 0.096, 0xb9aa95)
    for (let j = 0; j < 25; j++) s.flat(0, -j * 1.2, 30, 0.026, 0.106, 0x83786b)
    for (let j = -12; j <= 12; j++) s.flat(j * 1.2, -15, 0.024, 30, 0.107, 0x897e71)
    // A shaded entrance leads to the light well and galleries.
    for (const side of [-1, 1]) {
      fence(s, side * 15.6, 12.2, 19, cream)
      s.box(side * 6.1, 12.2, 0.65, 0.64, 0, 2.84, green)
      for (const k of [10, 18]) planter(s, side * k, 9, k === 10 ? 6.5 : 8)
      s.box(side * 15, 3, 19, 5.95, 3.13, 3.37, sand)
      for (const k of [7, 13, 19, 24]) s.box(side * k, 5.7, 0.31, 0.31, 0, 3.17, green)
      s.box(side * 2.93, -3.4, 0.26, 7.2, 0, 3.3, tile)
      s.box(side * 9, -7, 12.4, 0.3, 0, 6.6, tile)
      for (let i = 0; i < 10; i++) s.face(side * (3.04 + i * 0.27), 0.23, 0.076, 0, 3.18, white)
      for (const h of [0.28, 1.4, 3.06]) s.face(side * 4.25, 0.24, 2.68, h, h + 0.105, white)
      s.box(side * 15, -18.5, 0.28, 23, 0, 6.6, tile)
      s.box(side * 12.8, -18.5, 4.6, 23, 3.06, 3.32, white)
      s.box(side * 10.55, -18.5, 0.24, 23, 3.3, 4.31, sand)
      for (let k = 0; k < 5; k++) {
        const z = -7.2 - k * 5.6
        s.box(side * 10.55, z, 0.31, 0.31, 0, 6.45, green)
        if (k === 4) continue
        for (const y of [0, 3.3]) {
          s.box(side * 14.8, z - 2.8, 0.07, 5.36, y + 2.19, y + 2.88, glass)
          for (let j = 0; j < 6; j++)
            s.box(side * 14.74, z - 0.22 - j * 1.03, 0.08, 0.06, y + 2.18, y + 2.9, white)
          s.box(side * 14.77, z - 1, 0.1, 1.38, y + 0.09, y + 2.2, glass)
          for (let j = 0; j <= 6; j++)
            s.box(side * 14.66, z - 0.31 - j * 0.23, 0.09, 0.082, y + 0.09, y + 2.22, white)
          s.box(side * 14.63, z - 1, 0.08, 1.43, y + 1.13, y + 1.22, white)
        }
        for (let j = 0; j < 6; j++)
          s.box(side * 10.41, z - 0.64 - j * 0.9, 0.04, 0.026, 3.31, 4.28, 0xb69a79)
      }
      // The tiled planter rims double as benches at the book fair.
      for (const z of [-12, -20]) {
        s.box(side * 9.32, z, 1.55, 5.8, 0, 0.84, white, 0x574636)
        s.box(side * 8.31, z, 0.58, 5.8, 0.4, 0.54, cream)
        for (let j = -3; j <= 3; j++) s.scrub(side * 9.32, z + j * 0.78, 1.47 + 0.15 * cos(j))
      }
      for (let j = 0; j < 18; j++) {
        s.box(side * 10.75, -22.9 - j * 0.35, 2.8, 0.36, 0, 0.28 + j * 0.18, 0xa7b4a0, 0xc5cab5)
      }
      for (const x of [9.32, 12.18])
        s.bar([side * x, 1.16, -22.8], [side * x, 4.21, -28.87], 0.062, green)
    }
    s.box(0, -3.5, 6.05, 7.35, 3.15, 3.32, white)
    s.box(0, -30, 30, 0.28, 0, 6.58, tile)
    s.box(0, -27.97, 15.8, 3.9, 0.09, 0.78, 0x65513c, 0xab7352)
    s.box(0, -29.66, 15.7, 0.22, 0.78, 4.22, 0x1c366e)
    s.label('FERIA DEL LIBRO', 0, 3, -29.48, 8, 0.87, '#1c366e', '#ffe295')
    s.label('IBEROAMERICANO', 0, 1.99, -29.48, 6, 0.59, '#1c366e')
    for (let j = -6; j <= 6; j++) {
      s.windows(j * 2.16, -29.81, 2.01, 4.56, 5.89, glass, 2, 1)
      if (Math.abs(j) > 4) s.box(j * 1.07, -29.42, 0.8, 0.19, 0.8, 4.22, j % 2 ? 0xede3d5 : 0xe1d2bd)
    }
    // Book fair displays flank a clear central aisle.
    const covers = [0xc44736, 0xdba639, 0x208790, 0x365183, 0xbf6a8b, 0x60954d]
    for (const x of [-5, 5]) {
      s.box(x, -17, 1.25, 6.8, 0.1, 0.88, 0xded6b9, white)
      for (let j = 0; j < 17; j++) {
        for (const side of [-1, 1]) {
          const y = 0.91 + 0.036 * ((j + side + 3) % 4)
          const z = -20.1 + j * 0.39
          s.box(x + side * 0.31, z, 0.435, 0.314, 0.88, y, cream)
          s.flat(x + side * 0.31, z, 0.45, 0.32, y + 0.005, covers[(j * 5 + side + 6) % 6])
          s.flat(x + side * 0.31, z - 0.07, 0.31, 0.05, y + 0.01, white)
        }
      }
    }
    s.box(0, -18.45, 30, 23, 6.27, 6.4, white)
    for (let j = 0; j < 5; j++) {
      const z = -7.2 - j * 5.6
      s.box(0, z, 21, 0.19, 6.02, 6.27, green)
      for (const x of [-6, 0, 6]) s.flat(x, z - 1.5, 2.41, 0.32, 6.24, 0xfff6cb)
    }
  }
  {
    const s = site('Gonzalo Méndez I', 317.6, -1699, 0.64, 62)
    s.flat(0, 10, 26, 19.75, 0.064, 0xcabca3)
    canopy(s, 0, 3.3, 12.4, 5, 3.24, blue)
    s.label('GONZALO MÉNDEZ  I', 0, 3.36, 5.9, 9.38, 0.89, '#265179')
    for (const side of [-1, 1]) {
      planter(s, side * 8.4, 6.8, 6.7)
      fence(s, side * 10, 12, 10, cream)
    }
    s.box(-9, 17, 2.2, 2.2, 0, 0.39, 0xb49671)
    s.box(-9, 17, 0.93, 0.93, 0.39, 1.34, 0x785a47)
    s.band(-9, 17, 0.46, 1.34, 0.26, 2.03, 0x473b2f)
    s.band(-9, 17, 0.26, 2.03, 0, 2.38, 0x564334)
  }
  {
    const s = site('Gonzalo Méndez II', 679, 369.3, -2.737, 54)
    s.box(0, 1.14, 16, 3, 0, 5.65, 0xe4ac75)
    s.box(-4.7, 0.62, 4.8, 4.8, 0, 7.59, 0xe6a267)
    s.box(-4.7, 0.62, 5.4, 5.2, 7.59, 7.88, blue)
    s.face(-4.7, 3.05, 2.72, 5.89, 7.47, blue)
    for (let j = -3; j <= 3; j++) s.face(-4.7 + j * 0.37, 3.07, 0.055, 5.89, 7.47, cream)
    s.face(1.3, 2.7, 9.14, 0, 3.56, 0x66473d)
    s.box(1.3, 2.88, 10.58, 0.74, 3.68, 4.08, blue)
    s.box(1.4, 2.69, 10.6, 0.22, 4.36, 5.37, 0x984a3c)
    for (let i = -16; i <= 16; i++) s.face(1.3 + i * 0.277, 2.83, 0.067, 0.7, 3.6, cream)
    s.label('GONZALO MÉNDEZ  II', 2.92, 4.92, 2.86, 7.2, 0.81, '#994a3b', '#fff2c9')
    for (let i = 0; i < 5; i++)
      s.box(1.28, 3.04 + i * 0.42, 10, 0.44, 0, 0.77 - 0.15 * i, 0x8c5141, 0xc58265)
    for (const x of [-13, 12]) fence(s, x, 2, 9.4, 0xe2a56f)
    s.bar([1.22, 1.65, 2.99], [1.22, 0.98, 5.04], 0.044, blue)
    for (const z of [3, 4.95]) s.bar([1.22, 0, z], [1.22, z < 4 ? 1.65 : 0.98, z], 0.041, blue)
    for (let i = 0; i < 16; i++) {
      const p = (t) => [-1.46 + 0.32 * cos((t * TAU) / 16), 4.89 + 0.32 * sin((t * TAU) / 16), 2.89]
      s.d.tri(p(i), p(i + 1), [-1.46, 4.89, 2.89], 0xeebc60)
    }
    planter(s, 7.2, 5.1, 9.36)
    planter(s, -10.5, 3.6, 5.6)
  }
  // A pair of continuous barrel vaults. Share each rib between roof strips.
  {
    const s = site('Gimnasio Gonzalo Méndez', 746, 390, 0.52, 48)
    s.flat(0, 0, 36.3, 24.1, 0.09, 0x61879c)
    for (const x of [-8.85, 8.85]) {
      s.flat(x, 0, 15.2, 21.9, 0.11, 0x38748a)
      for (const z of [-10, 0, 10]) s.flat(x, z, 14, 0.075, 0.13, cream)
      for (const k of [-7, 7]) s.flat(x + k, 0, 0.08, 20, 0.13, cream)
      const arc = (i, z, r = 1) => [
        x + r * 8.85 * cos((i * Math.PI) / 18),
        4.45 + r * 4.5 * sin((i * Math.PI) / 18),
        z,
      ]
      for (let i = 0; i < 18; i++) {
        s.d.quad(
          arc(i, -12),
          arc(i + 1, -12),
          arc(i + 1, 12),
          arc(i, 12),
          i % 2 ? 0x507fa5 : 0x608bad
        )
        for (const z of [-12, 12]) {
          s.bar(arc(i, z), arc(i + 1, z), 0.128, cream)
          s.bar(arc(i, z, 0.84), arc(i + 1, z, 0.84), 0.09, metal)
          s.bar(arc(i, z, 0.84), arc(i + 1, z), 0.063, cream)
        }
      }
    }
    for (const x of [-17.65, 0, 17.65])
      for (let z = -12; z <= 12; z += 6) s.box(x, z, 0.29, 0.29, 0, 4.53, blue)
    s.box(0, 12.04, 35.9, 0.35, 0, 0.79, blue, cream)
  }
  {
    const s = site('Piscina Gonzalo Méndez', 722, 412, 0.52, 26)
    s.flat(0, 0, 13.5, 21.2, 0.092, cream)
    s.flat(0, 0, 10.2, 18.4, 0.121, 0x2fa7c4)
    for (let i = -2; i <= 2; i++) {
      s.flat(i * 2, 0, 0.12, 16.3, 0.126, 0x236685)
      for (const z of [-8, 8]) s.flat(i * 2, z, 0.96, 0.14, 0.13, 0x236685)
    }
    for (let i = -1; i <= 2; i++) s.flat(i * 2 - 1, 0, 0.08, 18.4, 0.139, 0xf4edc9)
    for (let j = 0; j < 3; j++) s.box(6.2 + j * 0.58, 0, 0.57, 16, 0, 0.3 * (j + 1), red, cream)
  }
}

// Rotate an offset back into the site's local frame. The entrance lanes and
// side openings remain traversable. Court glazing and pool water are solid.
function campusBarrier(x, z, r) {
  if (x > -830 && x < -620 && z > -458 && z < -238) {
    const [u, v] = frame(-602, -268.1, 0.345)
    if (
      r > 0.65 &&
      ((u < -65.3 + r && u > -191 - r && v > -121 - r && v < -46 + r) ||
        (u > -61 - r && u < -22 + r && v > -196 - r && v < -154 + r))
    )
      return true
    if (
      (Math.abs(v + 120) < r + 0.14 && u > -190 - r && u < -72 + r) ||
      (Math.abs(u + 190) < r + 0.13 && v > -120 - r && v < -48 + r) ||
      (Math.abs(u + 72) < r + 0.11 && v > -120 - r && v < -48 + r && Math.abs(v + 78) > 4 - r)
    )
      return true
  }
  if (x < -670 || x > 2170 || z < -1735 || z > 1170) return false
  function frame(cx, cz, yaw) {
    const a = x - cx,
      b = z - cz
    return [a * cos(yaw) - b * sin(yaw), a * sin(yaw) + b * cos(yaw)]
  }
  if (x > 2119 && z < -242 && z > -285) {
    for (const [cx, cz] of padelCenters) {
      const [u, v] = frame(cx, cz, 0.127),
        a = Math.abs(u),
        b = Math.abs(v)
      if (
        a < 5.13 + r &&
        b < 10.13 + r &&
        (b > 9.92 - r || b < 0.07 + r || (a > 4.91 - r && b > 1.9 - r))
      )
        return true
    }
  }
  if (x > 1800 && x < 1840 && z > -90 && z < -51) {
    const [u, v] = frame(1822.5, -72.4, -1.21)
    return Math.abs(u) < 1.1 + r && Math.abs(v + 0.6) < 4.5 + r
  }
  if (x > 700 && x < 747 && z > 390 && z < 438) {
    const [u, v] = frame(722, 412, 0.52)
    return Math.abs(u) < 5.1 + r && Math.abs(v) < 9.2 + r
  }
  if (x > 650 && x < 699 && z > 349 && z < 386) {
    const [u, v] = frame(679, 369.3, -2.737)
    return (
      (Math.abs(u) < 8 + r && v > -0.4 - r && v < 2.7 + r) ||
      (Math.abs(v - 2) < 0.11 + r && Math.abs(u) > 8 - r && Math.abs(u) < 17.7 + r)
    )
  }
  if (x > 291 && x < 354 && z > -1710 && z < -1665) {
    const [u, v] = frame(317.6, -1699, 0.64)
    return Math.abs(v - 12) < 0.11 + r && Math.abs(u) < 15 + r && Math.abs(u) > 5 - r
  }
  if (x > 1190 && x < 1328 && z > 1090) {
    const [u, v] = frame(1268.5, 1101.5, -0.476)
    return Math.abs(v - 39) < 0.11 + r && Math.abs(u) < 21.6 + r && Math.abs(u) > 4.8 - r
  }
  if (x < -550 && z > -290 && z < -210) {
    const [u, v] = frame(-602, -268.1, 0.345)
    return Math.abs(v - 12.2) < 0.11 + r && Math.abs(u) < 25.1 + r && Math.abs(u) > 6.1 - r
  }
  return false
}

// Coordinates in metres in the school's frame. Keep all three pitches and
// the pickup walk in one static batch, centred on the sports grounds.
function iberoSports(site) {
  const s = site('Deportes · Iberoamericano', -733.69, -327.03, 0.345, 135)
  const white = 0xfff9df,
    green = 0x11624f,
    steel = 0x42595a,
    yellow = 0xffc345
  const flat = (x, z, w, l, h, c) => s.flat(x + 104, z + 100, w, l, h, c)
  const box = (x, z, w, l, b, t, c) => s.box(x + 104, z + 100, w, l, b, t, c)
  const line = (x, z, u, v, h = 0.153, c = white, width = 0.14) =>
    s.bar([x + 104, h, z + 100], [u + 104, h, v + 100], width / 2, c)
  function arc(x, z, r, start = 0, end = Math.PI * 2, h = 0.155, c = white, w = 0.125) {
    const n = Math.ceil((end - start) * 5)
    for (let i = 0; i < n; i++) {
      const a = start + ((end - start) * i) / n,
        b = start + ((end - start) * (i + 1)) / n
      line(x + r * cos(a), z + r * sin(a), x + r * cos(b), z + r * sin(b), h, c, w)
    }
  }
  function markings(x, z, w, l) {
    for (const k of [-1, 1]) {
      flat(x + (k * w) / 2, z, 0.14, l, 0.15, white)
      flat(x, z + (k * l) / 2, w, 0.14, 0.15, white)
    }
    flat(x, z, 0.14, l, 0.15, white)
  }
  function goal(x, z, k, w, h) {
    for (const side of [-1, 1]) {
      box(x, z + (side * w) / 2, 0.13, 0.13, 0, h, white)
      box(x + k * 0.7, z + (side * w) / 2, 1.4, 0.09, 0.15, 0.23, white)
      s.bar(
        [104 + x, h, 100 + z + (side * w) / 2],
        [104 + x + k * 1.4, 0.17, 100 + z + (side * w) / 2],
        0.04,
        white
      )
    }
    box(x, z, 0.14, w + 0.14, h, h + 0.13, white)
    for (let i = 1; i < 12; i++) {
      const a = 100 + z + w * (i / 12 - 0.5)
      s.bar([104 + x, h, a], [104 + x + k * 1.4, 0.17, a], 0.013, white)
    }
    for (let i = 1; i < 6; i++)
      line(
        x + (k * 1.4 * i) / 6,
        z - w / 2,
        x + (k * 1.4 * i) / 6,
        z + w / 2,
        h - ((h - 0.17) * i) / 6,
        white,
        0.025
      )
  }
  // Long grass pitch, white perimeter wall and lattice floodlights.
  for (let i = 0; i < 18; i++)
    flat(-188.4 + (i + 0.5) * 6.4, -84, 6.4, 66.4, 0.12, i % 2 ? 0x76a34b : 0x689642)
  markings(-130.8, -84, 105, 63)
  arc(-130.8, -84, 9.15)
  flat(-130.8, -84, 0.46, 0.46, 0.16, white)
  for (const k of [-1, 1]) {
    const x = -130.8 + 52.5 * k
    goal(x, -84, k, 7.32, 2.44)
    for (const [depth, width] of [
      [16.5, 40.32],
      [5.5, 18.32],
    ]) {
      flat(x - depth * k, -84, 0.14, width, 0.15, white)
      for (const j of [-1, 1])
        flat(x - (k * depth) / 2, -84 + (j * width) / 2, depth, 0.14, 0.15, white)
    }
    const a = k === 1 ? Math.PI : 0
    arc(x - 11 * k, -84, 9.15, a - 0.92, a + 0.92)
    flat(x - 11 * k, -84, 0.35, 0.35, 0.15, white)
    for (const j of [-1, 1]) {
      const u = -130.8 + 47 * k,
        v = -84 + 34.6 * j
      for (const d of [-1, 1]) box(u + d * 0.39, v, 0.105, 0.14, 0, 15, steel)
      for (let i = 0; i < 15; i++)
        s.bar(
          [104 + u + 0.39 * (-1) ** i, i, 100 + v],
          [104 + u - 0.39 * (-1) ** i, i + 1, 100 + v],
          0.046,
          steel
        )
      box(u, v, 3.3, 0.36, 14, 15.7, steel)
      for (let i = -2; i <= 2; i++)
        for (const y of [14.15, 14.9]) box(u + i * 0.62, v, 0.48, 0.44, y, y + 0.57, white)
    }
  }
  box(-190, -84, 0.25, 71, 0, 2.1, 0xdddcca)
  box(-131, -120, 118, 0.28, 0, 1.97, 0xdddcca)
  for (const [z, l] of [
    [-101, 38],
    [-61, 26],
  ]) {
    box(-72, z, 0.22, l, 0, 0.56, green)
    box(-72, z, 0.1, l, 1.96, 2.04, steel)
    for (let i = 0; i <= l; i += 2) box(-72, z - l / 2 + i, 0.12, 0.12, 0.55, 2.05, steel)
  }
  // Two adjoining multi-use courts with futsal goals under the backboards.
  for (const z of [-164.7, -185]) {
    const x = z === -185 ? -39.8 : -39.4
    flat(x, z, 32, 20, 0.12, 0xb56645)
    flat(x, z, 28, 15, 0.13, 0x438e89)
    markings(x, z, 28, 15)
    arc(x, z, 1.8)
    for (const k of [-1, 1]) {
      const u = x + 14 * k
      flat(u - k * 2.9, z, 5.8, 4.9, 0.14, 0x28637a)
      for (const j of [-1, 1]) flat(u - k * 2.9, z + j * 2.45, 5.8, 0.12, 0.15, white)
      flat(u - k * 5.8, z, 0.12, 4.9, 0.15, white)
      arc(u - k * 5.8, z, 1.8)
      const a = k === 1 ? Math.PI : 0
      arc(u - k * 1.55, z, 6.75, a - 1.8, a + 1.8)
      goal(u, z, k, 3, 2)
      box(u + k * 1.55, z, 0.2, 0.2, 0, 3.6, green)
      box(u + k * 0.2, z, 2.8, 0.19, 3.41, 3.57, green)
      box(u - k * 1.2, z, 0.1, 1.8, 2.92, 4.01, white)
      box(u - k * 1.27, z, 0.06, 0.6, 3.06, 3.54, green)
      box(u - k * 1.31, z, 0.05, 0.49, 3.12, 3.48, white)
      arc(u - k * 1.54, z, 0.24, 0, Math.PI * 2, 3.05, 0xe34119, 0.053)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        s.bar(
          [104 + u - k * 1.54 + 0.23 * cos(a), 3.04, z + 100 + 0.23 * sin(a)],
          [104 + u - k * 1.54 + 0.14 * cos(a + 0.6), 2.69, z + 100 + 0.14 * sin(a + 0.6)],
          0.014,
          white
        )
      }
    }
    box(-59, z, 2.6, 9, 3, 3.2, green)
    for (const j of [-1, 1]) box(-60, z + j * 4, 0.15, 0.15, 0, 3, steel)
    box(-59.6, z, 0.53, 7, 0.18, 0.61, 0xe1d3b9)
    s.label(z === -185 ? 'CANCHA B' : 'CANCHA A', 45, 2.86, z + 104.56, 2.6, 0.6, '#145945')
  }
  // North parking aisle to Los Raudales, with a branch to the school drive.
  flat(-62, -81, 6.4, 122, 0.09, 0x676867)
  flat(-72, -142, 26, 6, 0.09, 0x676867)
  flat(-48, -62, 28, 6.4, 0.09, 0x676867)
  for (const z of [-126, -106, -84, -66, -34]) {
    flat(-62, z, 0.29, 3, 0.12, white)
    for (const k of [-1, 1]) line(-62, z + 1.52, -62 + k * 0.91, z + 0.3, 0.13, white, 0.29)
  }
  flat(-68.7, -101, 6.6, 110, 0.12, 0xd4c4a7)
  flat(-60, -154, 20, 4, 0.125, 0xd4c4a7)
  flat(-39, -28, 3, 43, 0.12, 0xd4c4a7)
  flat(-39, -1, 3, 9, 0.12, 0xd4c4a7)
  flat(-38, 2, 4, 3, 0.13, 0xd4c4a7)
  flat(-49, -48, 20, 3, 0.13, 0xd4c4a7)
  flat(-14.5, 2, 29, 3, 0.13, 0xd4c4a7)
  for (let i = 0; i < 26; i++) flat(-65.35, -129 + i * 3, 0.33, 3, 0.14, i % 2 ? white : yellow)
  for (const [x, z] of [
    [-62, -48],
    [-33, 2],
  ])
    for (let i = -3; i <= 3; i++) flat(x + i * 0.86, z, 0.46, 3, 0.16, white)
  for (let i = -3; i <= 3; i++) flat(-39, -7 + i * 0.78, 3, 0.4, 0.16, white)
  for (const z of [-112, -94, -65]) {
    box(-69, z, 5.8, 13, 3.25, 3.48, green)
    for (const k of [-1, 1]) {
      box(-71, z + k * 5.9, 0.2, 0.2, 0, 3.25, green)
      box(-66.6, z + k * 5.9, 0.2, 0.2, 0, 3.25, green)
      box(-70.8, z + k * 2.5, 0.54, 4, 0.12, 0.58, 0xf4dcac)
    }
  }
  for (const [z, text] of [
    [-118, 'RECOGIDA'],
    [-71, 'PRIMARIA'],
  ]) {
    box(-69, z, 5.8, 0.22, 2.63, 3.47, green)
    s.label(text, 35, 3.05, z + 99.86, 5.4, 0.76, '#145945')
    s.label(text, 35, 3.05, z + 100.14, 5.4, 0.76, '#145945')
  }
  for (let i = 0; i < 5; i++) {
    box(-45 - i * 3.2, -49.35, 0.17, 0.17, 0, 2.92, green)
    box(-45 - i * 3.2, -48, 3.22, 3.4, 2.92, 3.14, green)
  }
}

;
// Google Research Open Buildings Temporal v1 (2023) · ODbL 1.0 · MAP-LICENSE.md
// Generated by tools/city_heights.py, ordered by game block ID.
const heightCorrections = "9BNTMCLAbDYLVCYAUDSARGYAXATAYDWAWBWAVBQAUASDUAYBSAUDRBNIKCVAUvBuAsBZAXHyAkIYDUEhSVATOWPfDUCTKUVZCYzCRGS1CTAPFRQSATHTGYAYBZAaEaBXAagFNl6CUjoCMANAMAMj6FPn9LMGNBMAMANCLAMCMALAKDLZMSLALBMBNBLAMAMBNAVNjcjXtUYCTAWBYLagBNGZGKDTRNFNEQANmCZAdZMDYWoGMAUCNSJCRIWcXdWMRMRCSUxAkGOLhEVFbiCSWwCiRNXYVloBpJNDKIMHYGKENgBPIYIXSUMSDNCRALUNBPUZFNFKwBLZUBMBMHL2BMKLLL6DKAKBLALBLAKCKBK2QKBLJKDKAMBMDNAWIKALCLEKPKANGKHKCMBJHLNLBMIKAKAKDKFLAKFLAKEJSLBLGLGKHLINNXILBNGKAJCJHMFKALALBLLKEKAMAKEMHNDNBMONCLBMBMEMCKALELDKEYLMFLFNCLAMDKLLALBKDVDJDKFMEMGJCKAKCKGNAJLNIKKLCUBICLBKKKEHAMFLALAMBICLDMBKHMDJALCLDKALBJIMCLFKBJMLAKAJBKEJALAKJJALCNGIBKELCKUJDKANDKXNAKCKRKFJCLDKGMKNFMBJJNAJDKFJDLCKAKHIAMCMDKNNAMdNANEKCJGLDLANBKNMVINJIIEJCJlBJrBJFJMJyBJQJUQGHUI0BJJPKQKJXPJIBIAICJOJ5BHGPEICJdJFJMJNPFRNRLPNPHRPJOJPPHJXJbJQJUJpBJCJFIbPLJFJCPBJDRHJJJOIRJCPXPHJHJGJiBJKIWIOQTQAJIJBJJQRPfJWJCJIJHQNJUPPJhBJAQGPJJCVBItCIJRCJKJCQOJOPPHpBJTLCLALBLJMBLKMQPCNELDNEMIMEMYMLMBLJOOPONJMBNWLBLAMSNLNCOOLYMALHMTLOOALFNDQIONMGONNBLEPNLFNBMEQXLBOCNALONAMPLKLKLBLDNJLLLONGLELJMGLBLAMALPLALIMkCMGLBLMLPMBLERPMDLKNQPDLDNELCLPNCMHLGLALBQCMOLGQLNANBMENBMSLNLAPFLBPMMCMCRQMCNDMELANKNEMMMGLdPCQBLAMYMDLQQYPELILPMFOGMINPMCLJNPLwBPFMLMWQGLCODMtBLDMKLCNGMEMJMBNBLDOILQRILJMFPDNJMDLDMFNALCNgBLCMHNWLDMHMAOWMVLJQMODLANKMtCOONBMHLFMEODNBOJMrBPGLHNEMENRLLNGLDOKLBLNO5BLYLMOLLBNWNPNCPNNHPEOWLINENBLaLDRDMNLIMCOBLgBOVMgBNBQXLCOAMDLDLCLKLPMULILSOcMDPBLBPFLAMANsBLDLXMEOFNALGRCRDLBOBNNLCMBLUP_BL1BSEOALHLUMDMELeOHMKOAMCLPMENVL0BLELHLyBODOaPCLPX4BLINBMRRHNILGLPLILeLALVLOPLMDMHNGOdMGLQMxBMAQINgBLOLALILNP1BMULiBNkBMJLCQENCL6BOALKPCMJMNLNLALLMYTGOnBM3CNRRwBLKMkBOiDTEMJMqCOBLOLLLoBL2DM4BLhDLqBNAPZQuHMkBOuBQpGMvSKMNCXGRDbFOCLDLLMMQQMGMJLALMcYORXVKDLJMBLHfDPDaARIKdLMMGKFKXKBMCNGUbLKTEJMLGMLVDLfdoBKLUXJnBKgBLBMRNMJtBJPKILBKBJNJFNdMGMKMAKTMTLALMMVMaLALOLJMbNEKdKILJKmBNNMIKCNhBLSKBKGKCK7BMZJIMOLAMoBKWLELVLIKHMILJIBMJMXLVLBL9DJaQ3FQ3OJdJkDPqHPZRgFP1CIRJwBRdPwBJkBJoBJoCQYPlBJxFJsCPyBPiEPGPKMXLNLXMhCO2BLnBNIMIQRLBLYLCLSLFLAMEMYPHMEN9BLEMAMmBMWPOOjCRBLIMYMrCOEO9CL-BQ6CPbMbMPLNLKLYMZNsCMeOJNrBMTLgBLKOpBNeMENNMWQwCLEPhCNyBOQMgBMMLUMdQZL0CLCNZNtBSqDL8CM1CMVLkBMFMlBNAMyBLdLBNuBLaLMN4BLbLKP3BLpBM8BLWNFMGMKPGMiBMJLGMlBORNGLGL9BNuBL-BLGNOLKODNwBM7DMiBMSNSL4CPFNkCP1CMRL2BL3CNFLlBMxDLJLEO-ENYMwBLSMjGMPLDMgBNeRGL0CLaMCM1BLgBMOMgCOXOgCNqFLOLVMjBL3BLHLiCNNNXLLLuBMIMRMZNwCNnBRwEMCNmBLqCL-BO2BLhELPLRLEN-CMnBLaMLMXMaNAO0DLAQ8BMBOzCNWLOR7BL4BM5BMuCMWLUMENnBSULGNGMDSkBLYLyCL1BMIMhBMeLBMPMDObOnBLBM7BLaMNM9EM9BLsFNOLAMsCMiCLLMBLrCLeLVLAN_BLhCLCNgCRwBQ5BL0BLZMpHMIM4CLjELhBM2BMAMjBLRMPPTL_LN4CLhFMzBMWLDLkCNoGMeLJLrCMUL-DLaLXLYNpBN9BL7DMwCLlFLmBMlCMxGMiBMJO5DLyCLmCLwBLmBLoFLAL9BLoJL6CPxGPaMbNnCLoCM1IMCMYL6CLQOjBNnBLmGM3BLoKLSTmDPvNLsEL6SMgNN2JQukCUFQKXERDRBNKWPVSTBPELCQDXDTBMDUFMDLAMBQDPAQDLCLAMBLBNANNNARDRAMDLGLGOCMJQDVIKCRBMDYALBOBQILCLIQEQDWBNBSBOBKDQJMBLAOAMBRBMCPDODMBSBXBRAPASANBJBMDOCLCNALELBQOMBQDMAPALFOALFLBNAMAMBNROESDMDLANAQALJPHRENCLCMENBLBSEPBMBOBLAcCRASCOFPCMBOHOEPBNEWGOAVCLAOALARNSAQIPELCUANIMEMAMEOBQANCODLALANANBMCLARBLEMANDNALDNATAMGTELJLCMIOJPANDQDOASCMFSDLIOALALCQAUAMBOAMCMCMBPKNALCRJLDMBRCLIRCLALFMALCJBJCOEPFMAPBMEOBTDPCTINHQBMBSJQCLCOALBPJMANBLELAMENALAXGLEMIVCWIPAYANBLALAMAREMMLCNBLALAUBMFXBSCOAPEPCTBXALALBSELAOCQJMBNDMAPHNHQALJLALDMGPCMAODUBMDMCLBLAPDMBMGLBKHLKLCMBLCMBQANGLCPBVARALITCLFNDeCMAQBQCOBNAMAMEQBLELAMBLELDLAMDLHMBPCNAMAOALBQAUCMEMARDQBNELASFNCMIMDUDPELDMMMCOINAMALDMGOFMALANPNALKOCMCLBMALJPGMBLAMANAMCLANELALALBMAOINFNALCMCMMLBOBOJMHNALALCLAMBOANDMDPBLBMENATEMAMJMCLHLAPCLENCMJMCNEMJOFLHNAMANALFKCLAMOLHMEMDLCLDNBLAKBLBNBMBMAMOSFJBNANDNFMBXBLASFLALDRAMKOHLKMALBNBMALEMENDNHLEPALKLDNCLCOAMAMALEQGLBMARBLILBMFMBQCLDLCLBPDLGNCPBNAZALBLDLCOCNCLENDLBLCMANCOGQBRBMDLBSANALEKAMAOALGQKMENFLCNBMQMBMENHNELELLMAMFNHMCMCMCKMMCNGKBOCLJMGLAQDNFMHLDPBMLMBLCMAOAMIMBMELALBNDMILFPBPCLGLAMDLBLHTDRBMBUDLEMAMBNJNBNCLCMALANALANCMHUDLCLAMCNELDOFPBLBMBYAPNMAOARCKGNILAMASGJFLCMCLCMBLCOEJDLALFMCLBOSJGOCNBJAMBMCOFLEMHMFNDMDXAMBLEQIPANPLJLGLFMDNKMKMYOMRAPANBLELOKOLBQCMEMGNEMBMALGMHLJLHLAWCLBMANJNFLNLILHLDMSPCMDLALHLAOEMCMGKAMGPBLDNANDOLNBLOMFLBODPDPANMLANBJFMFMBLDLMLDPDMAQDNLMAPANEOQOQLGMBMDLGLEQBMBOCMBNKRBMCVGMBLELALEOMMGNGPANBMCLDMCLDLBJCPFUCOANBLBOALBLAMBKAKHLAQGLILALKLCLFJVOGMBMENMLKLEMENGMGLANANJMBMFLANFPJMDNWOCMALDLOPNLEMEMCODPLMBMLMALLMGMGODLANLNDMEMAMDMJPDNKLBLEPAODQALANBNELaNHLFLDRFPSMJMGLHMCLALAKHNDNBLBOANBPALEOENARHSDPAMBPAMFNBMAMBMBMGUANJNALALILBLAMILJNLMBLANELDMBMCMGLALFOALDLDLHLCLLLHMJNDMAMCLELIQDMEQELALIMANAMBMBQFJDLEMCLALAMAMgBMBLGNAMAMIMEOFLIKFLALRLIQBLBMIRERDNFMFMIMIMAOMLCMFLAJHLFMCMLLAOBLJSDLBPEMIMGMBLMLGLAMCNRNLLDNDNDMDMFMCOCMELGMBPBLCKCMDMEMFSQMALDLSLGMMLNLALQMDLCLCPCMANDMCLCPBJBMBMFLALALELALFNCRALBNGLDMDMALBLCLBNNMBLHOEMBOBPDMQMBOALCNDLFLDMANANCOAQQLDLCLAMFNBLCMBJDLARDLCNFMFNHLEMIMISKLANFLcRNUANAPCMKMBOJLGNEOCOILBMARBNLNAMCMALEMJMALCOHKCLALNOCOGLGMAODLHPDLINCNCMCPBOAPDLCNSMDLALHLEQHNCMLSILIPLOAMaMOLMMFTCLALCPALENILCQHLBNANANDMELJNPMOLLMASBLCNDLMNMNLLYLOMFMGLILHMLLELEOJMDLAPJMDIFPDLANEOCLONDMAMMNAaIJAPDQCNENPLTLCMEPdQEJDOWPDMUKELDMCLEOUMBLANDMBMJ2ALJLUMANBMGPALJLAMUMJLJPGMKLMMDQUMGRHMAQAKDNFJBMDQALCLCMQLDLALILELHRBMjBQCOHLIOJOBLDLCLMQAMENIOJMBPKQDMALKPALFLBOBPLNaLELVOLPFSFOAMEODMXLBLGJALELCLFOCMGLROGNALDLAQGLBMALBPALGQCLIMBQGMERBLBcEMXMRLJMFMNLDNSOcMEOFNTNGOKMGMCMILALEOGOfMBLGLCQALBNSMKMGNBNGLELAMFOPOEMDLANCMALnBQAMCMAMFLGMBQKSVMATaMKNCQBPALAMLLBMCMEMEPJNFMBLEMPODLFMGKALLLDLILJMFMFLrBMDLFLEMBOANHMBQWLXPJNILDPCMEMALPMELBMPQDOHOHMHOCNEMBLQMENHOQMFQJNALROBMELJOFODMCNBLEMANPNGONLJQGMZMLLCLANCLdNBTOMBLALGLASMNDPBOBLQMNLTMALANSMGRJOEJBMINGNFQJMGNALEONLSPCMKLBLFQBLmBLJLRNALFLKMELGLyBLJLCNBLHLJLSLBLENDLFMINTNKMIMAMALCMKLELXQDLHLDNHLCLARKLTMMXEMBMHLANCPGMBLENCNEPILLLELILELLNBOANELZMZNPLCMCLDMRNFMDMRLCMGLANBQCMKPYNGLLLEM0BMLLVLQLHOJMPLHNkBNBMqBMANPMFLALeMHLbNmBNHMGMALiBMBNVLHMRMAMERMLCMKMHLANVMOPcNRLNREMMLoBNGMOMGPSLpBMILIMDWHLGLCOOLEONOJMAMBLlBLIJNNALILKMOOJNAOlBPCLZLwBNJLMOCLLOFMANGN1BLFRLLCNIMALOP3BOBMEQXNEMAPcLELZMCLALLPKLAMARALkBLOMGLALENPOeWCOMPOPFLNMCMkBN8BOKMMNIOJLXLFKCMaRnBLEMILJOMLSOFMbLIMLLHNCMCLALLYFVHMHLIMBLVLONKPDLaMEMCLkBLGNGMFMBNDPCMYMZLpBOBNHOjBLXLGLCLBMCLDMJMLOOLoBNJMIOILDNaJiBOjCMPLDLGMFNGPlCLBOIMELBLgBPQOQMlCMoBLaMZOELVLHMVLELFLvBLANoBUCPCRAWBPEOEMBLDTGLIMAMAMAMBMBMQMAUOMFMEUAOQOGPVMbMPLuBNHMtBM0CLaMtELrBQyBNKQEOAXCYAUGNAcBYAVBWAXAVMuCNAVBTDiCJEMHNQUKuGKANGLGJJQERGnAJGQGTIRdPTQKSJSUQDfOJLRMREQSJRPoBTgBPWRFJWJrBRHQPRSPBJYVCPYJIJEJATKPFVAWaSGJHQJJGJLTXJKJIJNJIJVJQQIYERJJuBVEQFJQRURjBJCPOJ2BSFwPJbJHJMJOPUJHTBSIaAPdJJbBJEJORSJdQGPFMIMILDRGLALALBLJSHMANELAMGTEMBNDZFMAMJMBMALDOFLENAUFLETGPBLBNLQBLBNHMAMFNCNALEMAMGNJLBLCLLLENELFMESEOPMDLCNGMGLKMAMHOCLBNDNAMCPBNGLINCOALHMHMCOBNKMALAYFLINIOFMBMDMNNGRANANBLELDPFMDMALJNGLAMFMBLDNBLALCLAOBLCMGNEMANCLAOFQALATAQCSGNALKLENDONLTOALALGQBMAMBLALAPCMBRBQBOBLAUBLDNFLAcAMANDOEOALBMBMDLJNEREQDMMMALIVENBOALJMCLEPGLCLANOLKLALBPEOGMBLBMCLGLCLEMELGMHLDNPLBLCLTMAMDMBTQRAMGMELCMDLDQBMBLFMCLANKNGLDODTFPBLASALJMALAMALEQFLCMPLLMIPAMBNALBLDQEMCLBLDLALBMENBLCPCLAQAMCQDMBLALFLKMCLDLGQCMBLAMDPDLNLDPNMAMASDMAMKPFLEMBMHNFNARARBMAMHMHLEMJLCLAOAMALCTAQBLBMBNGOBUALCLAMQMSSMQCMDMAMCMINGLBLCNDLMMBMGMBNCLHLDPLLBLAMANAUGMBMDLUMDTBNAMCOBMHLCNCQBLBLDMFNFMBLBRFLAMPLELEOANALINBMALBSINELGMGNFMFLQLILBLDMAPELGMELKLBLMLHLGNESGLQNOMINBLMLNOALBNCLFMDNHeALDNBLBMANAMAPHNALVMELJRBMALBSDaKNHLBLDMGLELALFMBMATMLGLA1BMDMBMGMALELELDMALALENMMFMALCMCMONALDMELIMQLCQGNCQALNMKPCNBRFLCMAOALEMLLDMCLELANDPFMARFLEMKSILALNLALIRELPLJLALAMGLAMSdCZBLGMNNGLJLCLBLDMUMPLDMGNPLBNGLXLFLALFLENLMIMLQBLFLCMALBrFUBOTOJLCMEMCMGMGMALBOFXINPMANDLALFRLLDNAOAMFMBLHMMLLMHMGLCNKLCQAMFMALINKOKMDQHLDLGPJLFMALCMFQISALBLDNDLBMHMBPAMEjDOCNDMALFQDLKMEMBLKMENTQCLDPKOINBLDQBOFMFMPMBMDLDLaLILXMELJLHMALKLBLAOJMSMDQFLKOHLCMFPCMILMOJLDXHOIOOLALGMBLCREMQNGNJMRLDLCNLPCQKLGNHMFLCMMMCMGMALdQMLHMHLGMMMLMHOBQCMAMCLBMBLBNCNHMaLAMVLHPFLHMKMDMLSHLAPJLFSANPMGLFNKLEPJLQOAOINILAMJMSMLLKOBLDLCUCMYMCLIMEMTLLQDMLPIPBLALTLFLFNGMAPJLFLKNAMFLLSNLALdMCLOLYLMLWNBNKMANMNELAODQFLSQARZLGLFLBQAObLILHMaLAMHMELHQEMELFLJLBMCLZNILCMJMELROALHLPMMMOLBLGOUSZOGMHOALEPHLQNBLLQTLHOQMILGMALANCMDLmBLILCMCMNMJLAMULALQLJNEOAMPPSLDMAPGMKMNLRLARGOHLMLALBMQLjBLALGMrBNATKMBNBPOLQOWMGLYLHPRNpBMKLJMCNCLMMLLMOCLCNFobLEMMLZLFLHqBMRNKLJMXOBNDLKODLpBMANHLBNCLWROLpBLBQPMKMKLnBONbuBMDSCMBOZLDMPQYMjBLBMFRbLWQEMiCLKVKN5BQIPKRzCOoCLCNDavDLrBOJT"

;
// Decode once after all authoring layers. Each entry contains a zero-based
// gap from the preceding index and a height in half metres. Positions and
// collision polygons never change. See tools/city_heights.py for eligibility.
function applyHeightCorrections(data, blocks) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  let offset = 0,
    index = -1,
    count = 0
  while (offset < data.length) {
    let gap = 0,
      scale = 1,
      digit
    do {
      digit = alphabet.indexOf(data[offset++])
      if (digit < 0 || scale > blocks.length) throw Error('Invalid building index')
      gap += (digit & 31) * scale
      scale *= 32
    } while (digit >= 32)
    index += gap + 1
    const height = alphabet.indexOf(data[offset++]) / 2
    if (!blocks[index] || height < 3 || height > 31) throw Error('Invalid building height')
    blocks[index][0] = height
    count++
  }
  return count
}
const adjustedHeightCount = applyHeightCorrections(heightCorrections, city.blocks)
// Doral Inn on Calle Neverí has a lobby and two upper levels. Use a
// 3.9 m lobby and two 3.3 m floors in both cameras. See docs/landmark-survey.md.
city.blocks[24779][0] = 10.5

;
// tools/facade_survey.py · © OpenStreetMap contributors (ODbL)
const facadeSurvey = [["retail",null,null,null,null,[1,35,1,1,1,1,1,1,9,1,4,57,36,1,1,2,1,123,8,1,1,1,2,1,1,1,1,1,1,1,1,1,1,3,1,2,1,1,1,11,17,37,1,1,22,1,3,1,74,86,2,1,4,152,1,1,15,4,398,1,1,1,14995,7978,16,42,5,1,6,1,3,2,1,3,3,4,1,1,1,2,1,1,1,2,1,1,5,7,2,2,1,2,2,20,6,2,1,6,23,1,2,8,3,3,2,1,1,6,8,2,1,1,1,1,2,2,13,1,1,1,12,2,1,64,2,1,2,5,9,5,13,1,5,1,4,1,1,1,1,14,1,1,1,1,28,1,1,1,1,1,1,1,1,1,1,1,2,24,11,6,1,5,8,3,1,6,2,1,2,9,3,2,1,1,1,1,1,1,1,1,2,2,3,120,3,3,1,1,2,2,3,1,1,2,2,1,1,1,1,1,2,1,1,1,1,1,3,1,1,1,1,1,5,1,1,1,28,5,3,1,1,1,2,6,2,1,3,1,1,1,2,2,2,3,1,1,1,1,1,1,2,1,6,4,2,2,2,30,3,1,1,1,3,1,2,1,6,3,2,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,2,3,2,1,1,4,12,15,1,1,21,42,1,289,1,3,9,9,22,12,56,87,8,12,82,16,10,1,1,1,1,1,1,1,1,1,4,4,14,6,1,6,50240,1]],[null,14926281,14606046,null,null,[3]],["industrial",null,null,null,null,[7,282,21,264,23915,274,1,2,1,18,88,4,58,92,2,1,1,2,80,1,6,569,1,1,1,1,1,1,1,1,1,1,1,44,1,1,2]],["apartments",null,null,null,null,[14,1,8,5,1,3,11,1,1,1,1,42,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,9,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,61,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,25,1,1,1,1,53,3,72,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,14,2,15,1,1,1,1,1,1,1,1,12,1,1,1,1,1,1,1,1,1,12,1,1,1,1,1,1,1,5,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,11313,12252,42,1,1,1,1,1,3,1,1,3,1,1,2,6,3,1,7,17,2,1,2,11,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,19,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,5,6,1,1,2,10,1,1,1,1,2,2,1,1,1,1,12,1,1,1,1,1,1,1,3,6,2,28,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,8,2,37,1,2,3,1,1,4,1,1,1,1,1,1,1,1,1,5,1,3,1,33,41,1,1,1,1,1,1,1,1,1,1,1,5,6,3,3,1,1,1,3,2,3,5,1,2,4,18,194,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,5,3,48,2,2,4,4,1,1,1,3,1,1,1,1,1,1,1,1,1,1,1,16,6,2,2,5,71,342,3,5,1,6,1,4,1,1,6,1,3,1,1,17,3,1,1,1,7,1,1,1,3,2,1,15,22,1,1,1,1,1,1,1,1,1,6,2,3,1,1,1,1,11,1,16,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,2,2,1,1,6,1,2,1,1,1,1,1,1,1,1,5,1,2,1,1,22,1,12,1,9,1,5,1,1,1,1,1,1,1,1,1,1,1,1,5,1,11,1,1,5,3,1,9,2,1,22,3,41,1,1,3,2,19,1,1,1,1,1,1,1,1,10,1,1,2]],["house",null,null,null,null,[16,1,24056,2,6,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,36,1,1,1,3,2,1,1,1,1,1,1,1,1,1,1,1,112,231,2,118,181,1,45,9,113,23,132,1,2,1,1,1,4,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,2,1,3,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,6,3,1,1,1,2,1,1,1,1,1,2,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,4,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,475]],[null,15919025,14606046,"concrete",null,[27]],[null,15790320,6659177,"concrete",null,[30]],["retail",15130519,15455147,null,null,[31]],["retail",11188927,11188927,"glass",null,[34]],[null,13753824,11238212,"concrete",null,[35]],["apartments",null,null,null,"rio",[114,1,1,1,1,1,1]],["apartments",null,null,null,"ventuari",[249,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]],["commercial",null,null,null,null,[278,1,1,1,20,1,3,166,59,41,23555,2,29,41,3,7,91,12,83,11,3,159,1,1,4,5,4,8,5,1,2,5,24,2,147,2,93,35,27,12,4,6,88,69,3,1,499]],["apartments",null,null,null,"guayana",[311,1,1,1,2,1,1,1]],[null,null,null,null,"guayana",[315,54371]],["apartments",12374454,null,null,null,[11873]],["industrial",12357519,12357519,null,null,[24053,1,5,1,1,6,2,1,1]],[null,15308410,15308410,null,null,[24055,1,1,1,10,4,37556]],[null,12211667,12211667,null,null,[24066,51951]],["apartments",15905447,null,null,null,[24189]],["apartments",15921906,null,null,null,[24439]],["retail",null,null,null,"ventuari",[24615]],["retail",null,null,"concrete",null,[24626,793,12,2,13,3,1,126,1,1,24,1]],[null,14935011,null,null,null,[24913,1]],[null,16250871,16757884,"concrete",null,[25076]],[null,16742998,15395562,"concrete",null,[25077]],[null,16250871,16742998,"concrete",null,[25078]],[null,16250871,15395562,"concrete",null,[25079]],[null,16742998,15395562,"brick",null,[25080]],[null,10724259,null,"concrete",null,[25363,1,1]],[null,16753538,13948116,"concrete",null,[25366]],[null,15450739,13948116,"concrete",null,[25368,1,2,1]],[null,11652157,13948116,"concrete",null,[25400]],["retail",null,15455147,"concrete",null,[25409,35]],["retail",null,16444892,"concrete",null,[25410]],[null,null,13749163,"concrete",null,[25412]],[null,null,11752734,"metal",null,[25413,1]],[null,null,16444892,"metal",null,[25415]],["retail",null,null,"metal",null,[25416,1,1,37,10,1,1,1,1,1,1,1,1,1,1,1,1,118,86,1,33,1,1,1,2,1,1,1,7,7946,1,1,1,2]],[null,null,null,"concrete",null,[25430,2,6,14,2,10,14,1,12,1,1,1,85,3,4,1,1,1,1,8,1,1,1,3,1,98,7977,42342,1]],[null,16756615,null,"concrete",null,[25441]],["retail",null,14579547,"concrete",null,[25445,2]],[null,8542513,8542513,null,null,[25448]],[null,16108718,14579547,"concrete",null,[25453,363,1,1,1,1,1,2,1,1,1,1,1,1,6,1,1,1,1,1,8,1,1,1,1,1,1]],["retail",12231821,16445145,"concrete",null,[25456]],[null,6909565,null,"glass",null,[25457]],[null,13750737,13078143,"concrete",null,[25459]],[null,15559993,null,"brick",null,[25461,1]],[null,16770700,null,"concrete",null,[25496]],[null,14155686,null,"concrete",null,[25498]],[null,11776947,null,"concrete",null,[25499]],[null,15333335,null,"concrete",null,[25505]],[null,14016493,null,"concrete",null,[25517,1]],[null,null,5808474,null,null,[25541]],[null,16760767,9868950,"concrete",null,[25553]],[null,14548927,9868950,"concrete",null,[25555,11]],[null,null,null,"metal",null,[25591,1,1,1,2,1,71,1,36,8035]],["retail",11979739,9079434,"glass",null,[25622]],[null,14082986,14606046,"concrete",null,[25623]],[null,6732249,14606046,"glass",null,[25624]],[null,6732249,15110771,"glass",null,[25625]],["retail",6732249,9079434,"glass",null,[25627]],[null,8436332,14606046,"concrete",null,[25629]],[null,10800285,16108442,"concrete",null,[25634]],[null,15912601,14058612,"concrete",null,[25663]],[null,14737632,14737632,"concrete",null,[25673,1]],[null,14074294,14606046,"concrete",null,[25680]],[null,14926228,16108442,"concrete",null,[25683,1]],[null,16245943,16108442,"concrete",null,[25686]],[null,null,null,"brick",null,[25701]],[null,15790320,14606046,"concrete",null,[25702]],[null,15585202,9079434,"concrete",null,[25704]],[null,14079702,9079434,"concrete",null,[25707]],[null,14737632,14606046,"glass",null,[25709]],[null,14725762,9079434,"concrete",null,[25725]],[null,14594691,14606046,"concrete",null,[25726]],[null,4230857,6659177,"glass",null,[25727]],[null,13745313,14606046,"concrete",null,[25728]],[null,16445389,6659177,"concrete",null,[25729]],[null,14715491,9079434,"concrete",null,[25731]],[null,13754584,6659177,"concrete",null,[25732]],[null,15921906,14606046,"concrete",null,[25733]],["apartments",12105374,14606046,"concrete",null,[25757,1]],["apartments",13734515,14606046,"concrete",null,[25760]],[null,15263960,null,null,null,[25762]],[null,null,14386546,null,null,[25763]],["retail",null,14386546,null,null,[25764]],[null,13426362,14606046,"concrete",null,[25774]],["retail",14074812,14606046,"brick",null,[25775,1]],[null,14074812,14606046,"brick",null,[25777]],[null,14074812,16108442,"brick",null,[25779]],["apartments",14871498,null,null,null,[25789,1]],["house",14935011,null,null,null,[25791]],["apartments",15131336,null,null,null,[25792]],["apartments",15069412,null,null,null,[25793]],[null,8697179,null,"concrete",null,[25811,1,1,1,1]],[null,16108718,null,"concrete",null,[25822,8,1,1,1,1,7,1,1,1,1,1,1,8,1,1,1,1,1,1,1,1,1,1]],[null,null,15263976,"concrete",null,[25866]],[null,13750731,null,"concrete",null,[25867,1,1,1]],[null,null,null,null,"olivos",[26009,286,92,513,2652,600,2920,398,25705,423,112,835,81,565,38,1114,579,885,59,867,876,2177,359,81,65,1758,18,97,108,1193,99,156,269,860,258,3194,441,76,208]],[null,null,null,null,"nautica",[26133,41,1027,511,11,608,482,25,117,282,965,71,1963,355,223,241,416,24470,730,123,394,641,140,158,51,760,366,153,284,28,749,294,598,2288,91,42,729,186,106,790,237,50,60,215,74,395,147,143,755,150,137,933,40,1318,748,1184,1867,69,64,145,838,639]],[null,null,null,null,"rio",[26256,8,20,308,49,362,2046,1227,1895,37854,490,2554,484,706,1628,1511]],[null,null,null,null,"ventuari",[41805,2517,11100,6248,9650,337,632,168,788,834,14,142,526,138,189,204,29,171,146,28,42,1237,501]]]

;
// Exterior attributes matched offline. Share the same record across all blocks
// with this finish. Missing observations stay separate from district estimates.
const surveyedFacades = new WeakMap()
for (const [use, wall, roof, material, compound, gaps] of facadeSurvey) {
  const record = { use, wall, roof, material, compound }
  let id = 0
  for (const gap of gaps) {
    id += gap
    surveyedFacades.set(city.blocks[id], record)
  }
}

// Named parcels intersected offline with the OSM apartment footprints.
// Only the synthetic heights in tools/export.py are eligible for replacement.
// Keep measured heights and prior raster estimates. See docs/housing-survey.md.
const estateFaces = new WeakMap()
for (const [first, last, scheme, floors, preserve] of [
  [89, 112, 'aro', 4, [89, 101, 104, 105, 109, 110]],
  [
    114,
    145,
    'aro',
    4,
    [117, 118, 119, 120, 124, 125, 127, 128, 130, 131, 132, 136, 137, 139, 140, 144],
  ],
  [227, 235, 'caura', 4, [229, 233]],
  [249, 271, 'ventuari', 4, [257, 258]],
  [404, 447, 'curagua', 3, [416, 423]],
  [478, 486, 'sabana', 3, []],
  [498, 507, 'sabana', 3, []],
  [24341, 24348, 'brasil', 3, [24342, 24343]],
  [24351, 24351, 'brasil', 3, []],
  [25515, 25516, 'tumeremo', 0, []],
]) {
  for (let id = first; id <= last; id++) {
    const block = city.blocks[id]
    const observed = surveyedFacades.get(block)
    if (observed?.use !== 'apartments' || observed.material || observed.wall != null) continue
    estateFaces.set(block, scheme)
    if (floors && !preserve.includes(id) && block[0] >= 6 && block[0] <= 27 && block[0] % 3 === 0)
      block[0] = 3 * floors
  }
}

// Two housing complexes cross or sit inside larger neighbourhoods. Test
// against their own boundaries before assigning the nearest place’s finish.
// OSM ways 900411405 and 922165690, rounded to local metres.
const countryClubLot = [
  918, 2414, 881, 2377, 861, 2358, 836, 2338, 796, 2309, 759, 2287, 720, 2269, 647, 2241, 611, 2230,
  558, 2216, 532, 2206, 512, 2196, 490, 2182, 470, 2165, 450, 2143, 438, 2129, 410, 2089, 369, 2031,
  343, 1991, 320, 1955, 233, 2007, 131, 2065, 81, 2101, 68, 2129, 58, 2146, 23, 2173, 6, 2187, 6,
  2266, 104, 2310, 189, 2342, 234, 2361, 326, 2426, 406, 2497, 441, 2540, 448, 2538, 480, 2572, 511,
  2583, 528, 2590, 590, 2616, 642, 2653, 750, 2554, 764, 2549, 777, 2556, 828, 2500,
]
const villaLatinaLot = [
  2221, 994, 2314, 1141, 2359, 1228, 2368, 1283, 2370, 1289, 2383, 1333, 2390, 1355, 2455, 1281, 2507,
  1203, 2524, 1168, 2533, 1125, 2532, 1083, 2518, 1007, 2504, 979, 2489, 958, 2469, 940, 2355, 866,
  2343, 862, 2270, 954, 2258, 969,
]
const countryClubBounds = bounds(countryClubLot)
const villaLatinaBounds = bounds(villaLatinaLot)
const localHomes = {
  'Unare I': 'unare',
  'Unare II': 'unare',
  'Unare III': 'unare',
  'Sector A de Sur Aeropuerto': 'sur',
  'Sector B de Sur Aeropuerto': 'sur',
  'Sector C de Sur Aeropuerto': 'sur',
  'Río Caura': 'caura',
  'Río Aro': 'aro',
  'Río Negro': 'negro',
  Ventuari: 'ventuari',
  Curagua: 'curagua',
  'Sector 1 de Caujaro': 'caujaro',
  'Sector 2 de Caujaro': 'caujaro',
  'Villa Africana': 'africana',
  'Villa Granada': 'granada',
  'Villa Brasil': 'brasil',
  'Campo A-1 de Ferrominera': 'campoA',
  'Campo A-2 de Ferrominera': 'campoA',
}
function homeDistrict(block, survey, x, z, place) {
  if (survey?.use === 'apartments' || block[0] > 9.5) return null
  if (survey?.compound) return survey.compound === 'nautica' ? 'nautica' : null
  if (touches(x, z, countryClubBounds) && inside(x, z, countryClubLot)) return 'country'
  if (touches(x, z, villaLatinaBounds) && inside(x, z, villaLatinaLot)) return 'latina'
  return localHomes[place] ?? null
}

// The individual houses face internal streets, even when an avenue is
// closer to the rear wall. Check each edge, including joined roof polygons.
function villaLatinaFrontage(block) {
  const p = block[2]
  let edge = -1,
    score = Infinity
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dz = p[i + 3] - p[i + 1],
      len = hyp(dx, dz)
    if (len < 3.7 || len > 47) continue
    const x = p[i] + dx * 0.5,
      z = p[i + 1] + dz * 0.5
    const road = roadAt(x, z, villaLatinaRoads)
    if (road.d > 25 || road.d < road.w * 0.5 + 0.15) continue
    const u = road.x - x,
      v = road.z - z
    const skew = Math.abs(u * dx + v * dz) / (road.d * len)
    if (skew > 0.65 || inside(x + (u / road.d) * 0.17, z + (v / road.d) * 0.17, p)) continue
    if ([0.14, 0.41, 0.68].some((t) => blocked(x + u * t, z + v * t))) continue
    const rank = road.d + 9 * skew - 0.13 * Math.min(len, 13)
    if (rank < score) {
      score = rank
      edge = i / 2
    }
  }
  residentialEdges.set(block, edge)
  return edge
}

// Villa Latina in Los Olivos, separate from the similarly named towers.
// The tiled porch and two-car gate are neighbourhood references. Doors,
// metalwork, planters and upper windows vary by footprint. No house numbers.
function villaLatinaHouse(solid, at, panel, len, h, style, street, ox, oz, leaves) {
  const { paint, tile, variant } = style
  const iron = [0x434640, 0x684937, 0xe5dfd2, 0x353f43][(variant >>> 13) % 4]
  const wood = [0x70422e, 0x5b3b2a, 0x8b5640][variant % 3]
  const stone = [0xcaa684, 0xbb9074, 0xc6b395][(variant >>> 8) % 3]
  const trim = 0xfff5e5
  const upper = h >= 5.35
  const floor = upper ? Math.min(3.3, h * 0.5) : h
  const cap = Math.min(2.42, floor - 0.33)
  const span = (a, b, y, k, d, f, tint) =>
    solid.quad(at(a, y, d), at(b, y, d), at(b, k, f), at(a, k, f), tint)
  const shade = (a, b, y, depth, drop) => {
    uvQuad(
      solid,
      at(a, y + drop),
      at(b, y + drop),
      at(b, y, depth),
      at(a, y, depth),
      tile,
      -1280.01,
      0.01,
      -(b - a) * 4.5,
      Math.max(1.5, depth * 3.8)
    )
    panel(a, b, y - 0.13, y, depth, wood)
    if (street) span(a, b, y - 0.13, y - 0.13, 0, depth, 0x9d7a5a)
  }
  const post = (x, d, y) => {
    panel(x - 0.105, x + 0.105, 0, y, d, trim)
    for (const u of [x - 0.105, x + 0.105])
      solid.quad(at(u, 0, 0.02), at(u, 0, d), at(u, y, d), at(u, y, 0.02), 0xd0bca2)
    panel(x - 0.124, x + 0.124, 0, 0.41, d + 0.018, stone)
    panel(x - 0.138, x + 0.138, y - 0.17, y, d + 0.014, trim)
  }
  cladding(solid, at, 0, len, 0, h, 0, paint, 9, len / 3, upper ? 2 : 1)
  // Divide wide joined footprints into bays using the local mapped lot widths.
  const n = Math.max(1, Math.round(len / 10.9))
  const w = len / n
  for (let j = 0; j < n; j++) {
    const start = j * w,
      end = start + w
    const left = ((variant >>> 8) + j) % 2 === 0
    const gate = Math.min(w * 0.57, w - 1.74, 5.38)
    const l = left ? start + 0.22 : end - 0.22 - gate,
      r = l + gate
    const a = left ? r + 0.25 : start + 0.22,
      b = left ? end - 0.22 : l - 0.25
    const door = left ? a : b - 0.99
    const u = left ? a + 1.17 : a,
      v = left ? b : b - 1.17
    const narrow = v - u < 0.81
    const mid = (l + r) / 2
    const court = ((variant >>> 5) + j) % 4 === 1 && w > 7
    const eaves = ((variant >>> 9) + j) % 3 !== 1
    const tone = court ? 0xdcb48a : trim
    cladding(solid, at, l, r, 0.025, cap, 0.057, iron, variant % 3 === 1 ? 18 : 20, 2)
    cladding(solid, at, door, door + 0.99, 0.05, cap - 0.09, 0.061, wood, 4, 1)
    if (court) {
      panel(a - 0.07, b + 0.07, 0, cap + 0.2, 0.032, stone)
      if (!narrow)
        cladding(solid, at, u, v, 1.21, cap - 0.16, 0.07, paint, 19, Math.ceil((v - u) * 3), 5)
    } else if (!narrow)
      cladding(
        solid,
        at,
        u,
        v,
        0.89,
        cap - 0.24,
        0.06,
        iron,
        15,
        Math.max(1, Math.round((v - u) / 2))
      )
    if (upper) {
      cladding(
        solid,
        at,
        start + 0.22,
        end - 0.22,
        floor,
        h,
        0.032,
        paint,
        16,
        Math.max(2, Math.round(w / 3.7)),
        1,
        (variant + j) % 31
      )
      panel(start, end, floor - 0.16, floor, 0.16, trim)
    }
    if (upper || eaves) {
      const peak = upper ? 0.23 : 0.31
      shade(start, end, h - peak + 0.05, 0.44, peak)
    }
    if (!street) continue
    let pad = 7.5
    // The small projection and paving must finish before either side of a bend.
    for (const t of [start + 0.12, l, mid, r, end - 0.12]) {
      const [x, , z] = at(t, 0)
      const road = roadAt(x + ox, z + oz, undefined, 4)
      pad = Math.min(pad, road.d - road.w * 0.5 - 0.26)
    }
    const depth = Math.max(0.15, Math.min(pad - 0.08, 1.72 + (variant % 5) * 0.19))
    const top = cap + 0.18
    if (pad > 0.24) {
      span(l - 0.13, r + 0.13, 0.082, 0.07, 0, pad, 0xc79773)
      span(door, door + 0.99, 0.075, 0.066, 0, pad, 0xb87b58)
      for (const t of [l - 0.13, r - 0.02]) span(t, t + 0.15, 0.095, 0.084, 0, pad, 0x8e5340)
      for (let z = 0.75; z < pad - 0.04; z += 0.81) span(l, r, 0.091, 0.091, z, z + 0.024, 0xe4c4a6)
    }
    // Rolling or paired steel door and a separate wooden pedestrian entrance.
    panel(mid - 0.04, mid + 0.04, 0.04, cap, 0.081, iron)
    panel(door + 0.77, door + 0.82, 0.94, 1.22, 0.1, 0xdcc59b)
    panel(door - 0.05, door + 1.04, cap - 0.1, cap, 0.15, wood)
    if (!narrow && !court) {
      panel(u - 0.04, v + 0.04, 0.77, 0.9, 0.146, trim)
      panel(u - 0.04, v + 0.04, 0, 0.37, 0.05, stone)
    }
    const rise = Math.min(0.56, depth * 0.24)
    if (eaves) shade(start + 0.02, end - 0.02, top, depth, rise)
    else {
      shade(l - 0.17, r + 0.17, top, depth, rise)
      shade(a - 0.07, b + 0.07, top + 0.13, Math.min(depth, 0.79), Math.min(0.26, rise))
    }
    if (!upper && h > 3.85) {
      const t = (start + end) / 2
      const band = Math.min(w * 0.32, 3.5)
      const y = top + rise + 0.14
      if (y < h - 0.69)
        cladding(
          solid,
          at,
          t - band,
          t + band,
          y,
          y + 0.34,
          0.041,
          tone,
          19,
          Math.ceil(band * 5.6),
          2
        )
    }
    const pier = Math.min(depth - 0.045, 0.54)
    if (depth > 0.33) {
      for (const x of [l - 0.045, r + 0.045, left ? end - 0.17 : start + 0.17])
        post(x, pier, top - 0.12)
      const t = left ? end - 0.17 : start + 0.17
      panel(t - 0.073, t + 0.073, 1.59, 1.87, pier + 0.04, iron)
      panel(t - 0.048, t + 0.048, 1.65, 1.8, pier + 0.06, 0xffdd9c)
    }
    if (depth > 0.92) {
      for (const x of [l - 0.045, r + 0.045]) {
        panel(x - 0.074, x + 0.074, 0, top - 0.12, depth - 0.1, wood)
        panel(x - 0.092, x + 0.092, 0, 0.42, depth - 0.075, stone)
      }
      for (let t = l + 0.16; t < r - 0.13; t += 0.73)
        panel(t - 0.045, t + 0.045, top - 0.2, top - 0.1, depth - 0.034, wood)
      if (!narrow) {
        const t = left ? v - 0.43 : u + 0.43
        const d = depth - 0.08
        panel(t - 0.29, t + 0.29, 0.035, 0.42, d, 0xb86a44)
        panel(t - 0.33, t + 0.33, 0.38, 0.48, d + 0.025, 0xd58155)
        for (const x of [t - 0.29, t + 0.29])
          solid.quad(
            at(x, 0.035, d - 0.52),
            at(x, 0.035, d),
            at(x, 0.42, d),
            at(x, 0.42, d - 0.52),
            0x914932
          )
        const [x, , z] = at(t, 0, d - 0.23)
        weedClump(leaves, x, z, 1.06, 0.47)
      }
    }
    if (upper) {
      const y = floor + 0.75
      span(l, r, floor, floor, 0, 0.4, 0xbeac96)
      panel(l, r, y, y + 0.056, 0.39, iron)
      if (court && leaves) {
        panel(mid - 0.63, mid + 0.63, floor, floor + 0.33, 0.41, 0xb56346)
        for (let k = 0; k < 3; k++)
          panel(
            mid - 0.6 + 0.38 * k,
            mid - 0.3 + 0.38 * k,
            floor + 0.33,
            floor + 0.56 + (k % 2) * 0.1,
            0.3,
            0x6f8e48
          )
      }
      for (let k = 0; k <= 7; k++) {
        const t = l + (k * gate) / 7
        panel(t - 0.023, t + 0.023, floor, y, 0.39, iron)
      }
    }
  }
}

// Place points choose a family of finishes, never an individual address.
// Cache by footprint so streaming either camera uses exactly the same family.
const housingDistricts = landmarks.filter((p) => p[3] === 'district')
const localFinishes = new WeakMap()
const wallPaint = {
  granada: [0xf0ddbd, 0xe6c98c, 0xf4e5ce, 0xe6d49d, 0xe8bf74, 0xf1e3d6],
  latina: [0xf8f5ed, 0xeae4da, 0xf6edda, 0xeee5d2, 0xe9dece, 0xf7f0e9],
  unare: [0xe3cba8, 0xebb799, 0xb3cebe, 0xe3d7a8, 0xa8c4ce, 0xc2bbab],
  ventuari: [0xe8dece, 0xf6ebda, 0xc9ab8b, 0xe6d4aa, 0xe6ccb4, 0xefe5d9],
  country: [0xfffaef, 0xf7f1df, 0xf9f8f4, 0xf4f2e6, 0xf7f3e9, 0xf6eed7],
  saltos: [0xffedbd, 0xf6e3b6, 0xfff4d9, 0xeecf99, 0xf6e9d0, 0xffedc9],
  colombia: [0xebba89, 0xdb917e, 0x9ec6b4, 0xf3d5a1, 0x91bdc9, 0xe7e1ce],
  campo: [0xb45c3f, 0xbd6a4f, 0xd07d61, 0xf2e8d6, 0xf0dbbe, 0xe9e2d6],
  garden: [0xf1ede2, 0xeee9dd, 0xe9d4b7, 0xdedfd9, 0xf8f6ed, 0xd1c2af],
  clay: [0xc68461, 0xc88f6d, 0xddd1b7, 0xc69772, 0xe7d6af, 0xf2e6d2],
  arc: [0xf7f2df, 0xf2e6d5, 0xefece6, 0xdac3a4, 0xf2e8d3, 0xeee5d7],
  row: [0xeacb93, 0xe1b274, 0xd0a16a, 0xe8c17f, 0xeac179, 0xd7aa67],
  mixed: [0xe9c594, 0xdba088, 0xbad0bc, 0xf0ebde, 0xdcd4b8, 0xa4c8c6],
  coastal: [0xe4ddcb, 0xebe3cd, 0xd9c9ae, 0xefe9dc, 0xbad2c8, 0xcdd3d8],
}
function housingFinish(block, x, z, seed) {
  let style = localFinishes.get(block)
  if (style) return style
  const survey = surveyedFacades.get(block)
  let place = '',
    best = Infinity
  for (const [name, u, v] of housingDistricts) {
    const dd = (x - u) ** 2 + (z - v) ** 2
    if (dd < best) {
      best = dd
      place = name
    }
  }
  // OSM way 694563590 is the plaza service building.
  const service = block === city.blocks[24091]
  if (service) residentialEdges.set(block, -1)
  const local = service ? null : homeDistrict(block, survey, x, z, place)
  const estate = estateFaces.get(block)
  const [west, north, east, south] = block.b
  if (local === 'latina' && east - west < 44 && south - north < 44 && block[0] >= 3)
    villaLatinaFrontage(block)
  const compound = survey?.compound
  let family = 'coastal'
  if (compound === 'guayana') family = 'row'
  else if (place === 'Campo B de Ferrominera') family = 'campo'
  else if (compound === 'rio' || place === 'Río Aro') family = 'clay'
  else if (compound === 'nautica' || place === 'Curagua' || place === 'Río Negro') family = 'arc'
  else if (
    compound === 'olivos' ||
    /Chilemex|Los Olivos|Los Saltos|Villa Alianza|Sector Chile|Sector México|Los Mangos|La Cornisa/.test(
      place
    )
  )
    family = 'garden'
  else if (x < -1650) family = 'mixed'
  const variant = (seed * 2654435761) >>> 0
  const palette = (variant >>> 9) % 6
  const terrace = family === 'campo' && block[0] >= 5.4 && variant % 3 !== 2
  // Keep compound finishes and measured colours ahead of neighbourhood defaults.
  const saltos = !compound && place === 'Los Saltos'
  const colombia = !compound && place === 'Villa Colombia'
  const colours = wallPaint[local] ?? wallPaint[saltos ? 'saltos' : colombia ? 'colombia' : family]
  const paint =
    survey?.wall ?? colours[terrace ? palette % 3 : family === 'campo' ? 3 + (palette % 3) : palette]
  const brick = survey?.material
    ? survey.material === 'brick'
    : terrace || (family === 'clay' && palette < 4)
  const porchTile =
    local === 'latina' ||
    local === 'granada' ||
    local === 'country' ||
    local === 'ventuari' ||
    (local === 'aro' && !brick)
  let modern =
    family === 'garden' ||
    family === 'campo' ||
    (!colombia && family === 'coastal' && variant % 5 === 1)
  if (local) modern = local === 'africana' && variant % 3 === 1
  else if (saltos) modern = variant % 5 === 4
  const arch = family === 'arc' && compound !== 'nautica' && (variant >>> 6) % 3 !== 1
  let tiled = !modern && family !== 'clay' && (family === 'arc' || variant % 5 < 2)
  if (porchTile || compound === 'nautica') tiled = true
  else if (local === 'unare') tiled = variant % 7 === 0
  else if (saltos) tiled = !modern
  else if (colombia) tiled = variant % 5 === 0
  let metal = [0x484c49, 0x55473d, 0xdbd6c8, 0x384045, 0x77635a, 0x58726c][(variant >>> 17) % 6]
  if (local === 'ventuari' || (local === 'granada' && variant % 2 === 0)) metal = 0xece5d9
  else if (saltos) metal = [0x373b38, 0x5c4131, 0x353d42, 0x674a39][(variant >>> 17) % 4]
  else if (family === 'arc' || family === 'row') metal = 0xe2dfd2
  const tile =
    local === 'country' ? 0xe4b23f : [0xac543c, 0xa85a3f, 0xbb7051, 0xc18064][(variant >>> 8) % 4]
  style = {
    place,
    service,
    estate,
    entry: estate ? estateEntry(block, estate) : null,
    local,
    saltos,
    colombia,
    terrace,
    paint,
    brick,
    modern,
    arch,
    tiled,
    metal,
    tile,
    family,
    variant,
  }
  localFinishes.set(block, style)
  return style
}

// Shared UV convention for the solid batch. Each 256-unit band selects
// one material in the district shader. Margins keep edge pixels in the band.
function cladding(solid, at, l, r, base, cap, d, tint, slot, panes = 1, rows = 1, phase = 0) {
  uvQuad(
    solid,
    at(l, base, d),
    at(r, base, d),
    at(r, cap, d),
    at(l, cap, d),
    tint,
    -slot * 256 - 0.006 - phase,
    0.006,
    -Math.min(254 - phase, panes) + 0.012,
    rows - 0.012
  )
}

function houseWall(solid, at, len, h, style, edge, street) {
  if (style.service) {
    cladding(solid, at, 0, len, 0, h, 0, 0xe6ddc6, 9, len / 3)
    if (len > 3.8)
      cladding(solid, at, 0.35, len - 0.35, 1.86, 2.51, 0.035, 0xbd9472, 19, Math.round(len * 2), 3)
    return
  }
  const { paint, brick, variant } = style
  const floors = Math.max(1, Math.round(h / 3.6))
  // Keep the blank party walls, occasional ventilation panel or smaller
  // side windows seen behind the garden wall. Avoid repeated shop textures.
  const blank = len < 3.4 || ((variant >>> 4) + edge) % 4 === 0
  const slot = blank ? (brick ? 13 : 9) : brick ? 2 : 16
  const width = blank ? 3 : street ? 4.8 : 4.5
  cladding(
    solid,
    at,
    0,
    len,
    0,
    h,
    0,
    paint,
    slot,
    Math.max(1, Math.round(len / width)),
    floors,
    ((variant >>> 8) + edge) % 47
  )
  if (street && style.local === 'latina' && len > 3.2) {
    cladding(solid, at, 0, len, 0, 0.32, 0.028, 0xcda886, 9, len / 3)
    cladding(solid, at, 0, len, h - 0.14, h, 0.047, style.tile, 5, len * 4, 1)
  }
  if (street && style.saltos && blank && len > 4 && h <= 9.5) {
    // Return the trim around blank side walls visible from the street.
    cladding(solid, at, 0, len, 0, 0.38, 0.025, 0xb49472, 9, len / 3)
    cladding(solid, at, 0, len, h - 0.16, h, 0.04, 0xfff4dd, 9, len / 3)
  }
}

function neighbourhoodFront(solid, at, panel, len, h, style, street, ox, oz, leaves) {
  if (style.local === 'latina')
    return villaLatinaHouse(solid, at, panel, len, h, style, street, ox, oz, leaves)
  if (style.saltos && len >= 7.6 && h >= 3)
    return saltosFront(solid, at, len, h, style, street, ox, oz, leaves)
  const { paint, brick, modern, arch, tiled, metal, tile, family, variant, saltos, colombia } = style
  const courses = brick ? 13 : 9
  const upper = h >= 5.4
  const height = upper ? Math.min(3.35, h / 2) : h
  const lintel = Math.min(height - 0.25, 2.51)
  const left = (variant & 2) === 0
  const { local } = style
  const lowWall = local === 'campoA' || local === 'ventuari' || local === 'country'
  const porch =
    local === 'africana' ||
    local === 'brasil' ||
    local === 'caujaro' ||
    local === 'curagua' ||
    local === 'granada'
  const gated = family !== 'row' && local !== 'country'
  const wide =
    local === 'campoA' ||
    local === 'negro' ||
    local === 'caura' ||
    local === 'africana' ||
    local === 'caujaro'
  let garageWidth = variant % 3 ? 3.42 : 4.5
  if (saltos) garageWidth = 5.85
  else if (wide) garageWidth = 5.52
  else if (porch || local === 'sur') garageWidth = 4.64
  else if (colombia) garageWidth = 3.05
  else if (modern) garageWidth = 5.05
  const opening = gated ? Math.min(len * (saltos ? 0.61 : 0.53), garageWidth) : 1.24
  const l = left ? 0.3 : len - opening - 0.3,
    r = l + opening
  const a = left ? r + 0.26 : 0.23,
    b = left ? len - 0.23 : l - 0.26
  const olivos = !local && style.place === 'Los Olivos' && len >= 8 && variant % 4 !== 2
  const chilemex = style.place === 'Chilemex' && len >= 8 && variant % 5 !== 1
  const alianza = style.place === 'Villa Alianza'
  const privateWall =
    (saltos && variant % 3 !== 0) ||
    olivos ||
    chilemex ||
    (modern && !style.terrace && (variant >>> 7) % 3 !== 1)
  const row = family === 'row'
  let base = family === 'mixed' && variant % 3 === 0 ? 0xac674d : 0xaaa08d
  if (local === 'country') base = 0xe4b23f
  else if (local === 'ventuari') base = 0xa28668
  else if (colombia && !brick)
    base = [0x826354, 0x994e3f, 0x426861, 0xae7945, 0x47687b, 0x767762][(variant >>> 9) % 6]
  else if (brick) base = 0x965c43
  else if (modern) base = 0xc6bcaf
  const accent = tiled ? tile : modern ? 0xf4f0e8 : paint
  const glass = family === 'arc' || row ? 0xe9e4d8 : metal
  cladding(solid, at, 0, len, 0, height, 0, paint, courses, len / 3)
  let gateSlot = variant % 3 === 0 ? 4 : 20
  if (local === 'caura' || saltos) gateSlot = 18
  else if (local === 'unare' || lowWall || colombia || (alianza && variant % 3)) gateSlot = 20
  else if (row || modern) gateSlot = 18
  cladding(solid, at, l, r, 0.02, lintel, 0.052, row ? 0xe8e2d6 : metal, gateSlot, gated ? 2 : 1)
  const entry = gated && b - a > 4.65
  const door = left ? a : b - 1.07
  const u = entry && left ? a + 1.3 : a,
    v = entry && !left ? b - 1.3 : b
  if (entry) cladding(solid, at, door, door + 1.07, 0.03, lintel - 0.12, 0.05, metal, 18)
  const lights = Math.max(1, Math.round((v - u) / 3.25))
  if (chilemex && v - u > 2.25) {
    // Recessed glazing beside a solid stair core and a tall, white portal.
    const near = left ? u : v - (v - u) * 0.45
    cladding(solid, at, near, near + (v - u) * 0.45, 0.38, height, 0.032, 0x426377, 3, 3, 2)
    if (entry) cladding(solid, at, door, door + 1.07, 0.06, lintel, 0.075, 0x834e34, 4)
  } else if (local === 'nautica') {
    // A short lattice of fired clay blocks beside the tiled entrance.
    cladding(solid, at, u, v, 0.63, lintel - 0.16, 0.049, 0xb65f43, 19, Math.ceil((v - u) * 2.3), 5)
  } else if (!privateWall) {
    cladding(solid, at, u, v, 0.87, lintel - 0.13, 0.04, glass, 15, lights)
  } else if (!saltos && !olivos && (variant & 4) !== 0) {
    cladding(solid, at, u, v, 1.83, 2.27, 0.035, paint, 19, Math.ceil((v - u) * 2.8), 2)
  }
  if (style.terrace && len > 5.6) {
    campoTerrace(solid, at, panel, len, height, h, style, street)
  } else if (upper && chilemex && v - u > 2.25) {
    const near = left ? u : v - (v - u) * 0.45
    cladding(solid, at, 0, len, height, h, 0, paint, 9, len / 3)
    cladding(solid, at, near, near + (v - u) * 0.45, height, h - 0.56, 0.032, 0x547789, 3, 3, 2)
    panel(l - 0.23, r + 0.23, height, h, 0.21, paint)
    panel(l, r, height + 0.62, h - 0.63, 0.24, 0x253843)
    panel(l, r, height + 0.62, height + 0.75, 0.36, 0xc9c4b8)
  } else if (upper && olivos) {
    cladding(solid, at, 0, len, height, h, 0, paint, 9, len / 3)
    cladding(solid, at, l, r, height, h, 0.05, paint, 16, 2)
    if (b - a > 4.4)
      cladding(
        solid,
        at,
        a,
        b,
        height + 0.2,
        h - 0.2,
        0.05,
        paint,
        16,
        Math.max(1, Math.floor((b - a) / 4))
      )
  } else if (upper) {
    cladding(
      solid,
      at,
      0,
      len,
      height,
      h,
      0,
      paint,
      arch ? 17 : brick ? 2 : 16,
      Math.max(1, Math.round(len / (arch ? 6.75 : modern ? 4.35 : 3.75))),
      Math.max(1, Math.round((h - height) / 3.2)),
      variant % 47
    )
  }
  if (!street) return
  const line = (u, v, y0, y1, d0, d1, colour) =>
    solid.quad(at(u, y0, d0), at(v, y0, d0), at(v, y1, d1), at(u, y1, d1), colour)
  // Garage, pedestrian gate, curb apron and column shadows have separate
  // depths. Stop the apron short of the nearest carriageway.
  const [cx, , cz] = at((l + r) * 0.5, 0)
  const road = roadAt(cx + ox, cz + oz)
  let pad = Math.min(8.8, road.d - road.w * 0.5 - 0.29)
  if (saltos || porch || local === 'negro') {
    for (const t of [l - 0.21, r + 0.21, left ? a + 1.07 : b - 1.07]) {
      const [x, , z] = at(t, 0)
      const near = roadAt(x + ox, z + oz)
      pad = Math.min(pad, near.d - near.w * 0.5 - 0.29)
    }
  }
  if (pad > 0.5) {
    const sand = saltos
      ? 0xd1bda3
      : family === 'arc' || brick || local === 'granada' || local === 'caura'
        ? 0xb68069
        : 0xbcb4a7
    line(l - 0.21, r + 0.21, 0.086, 0.078, 0, pad, sand)
    if (saltos) {
      // Contrasting paver borders end with the driveway at the kerb.
      for (const t of [l - 0.21, r + 0.02]) line(t, t + 0.19, 0.1, 0.092, 0, pad, 0x986848)
      if (entry) line(door, door + 1.07, 0.086, 0.078, 0, pad, sand)
    }
    if (pad > 1.6) line(a, b, 0.058, 0.058, 0, 0.84, 0xb7b0a3)
  }
  if (!colombia) panel(u - 0.14, v + 0.14, 0, brick ? 0.22 : privateWall ? 0.31 : 0.62, 0.028, base)
  if (saltos) {
    // Capped masonry piers frame the two leaves of the metal portón.
    const trim = 0xfff4dd
    const piers = [l - 0.07, r + 0.07, left ? len - 0.18 : 0.18]
    for (const t of piers) {
      panel(t - 0.16, t + 0.16, 0, lintel, 0.32, trim)
      for (const k of [t - 0.16, t + 0.16])
        solid.quad(at(k, 0), at(k, 0, 0.32), at(k, lintel, 0.32), at(k, lintel), 0xc6ad86)
      panel(t - 0.21, t + 0.21, lintel - 0.14, lintel + 0.06, 0.38, trim)
      panel(t - 0.19, t + 0.19, 0, 0.38, 0.36, 0xb49472)
    }
    panel((l + r) / 2 - 0.04, (l + r) / 2 + 0.04, 0.02, lintel, 0.1, 0x292727)
    if (privateWall) {
      const t = (u + v) / 2
      panel(t - 0.12, t + 0.12, 1.44, 1.89, 0.09, metal)
      panel(t - 0.08, t + 0.08, 1.53, 1.8, 0.11, 0xffdf9f)
    }
  } else if (colombia) {
    // Painted dado, a ventilated transom and welded horizontal window guards.
    panel(0, len, 0, 0.62, 0.022, base)
    for (const y of [1.22, 1.72, 2.15]) panel(u, v, y, y + 0.04, 0.088, metal)
    if (height > 3.13)
      cladding(
        solid,
        at,
        l,
        r,
        lintel + 0.24,
        lintel + 0.58,
        0.032,
        paint,
        19,
        Math.ceil(opening * 3),
        2
      )
  }
  if (local === 'unare' && height > 3.12) {
    // A ventilated band under the eaves and a two-leaf steel gate.
    cladding(
      solid,
      at,
      0.14,
      len - 0.14,
      height - 0.45,
      height - 0.14,
      0.03,
      paint,
      19,
      Math.ceil(len * 2.7),
      2
    )
    panel((l + r) * 0.5 - 0.033, (l + r) * 0.5 + 0.033, 0, lintel, 0.09, metal)
  }
  if (olivos) {
    line(a, b, height + 0.07, height - 0.08, 0, 0.31, tile)
    panel(a, b, height - 0.16, height - 0.08, 0.31, tile)
    for (const t of [a + 0.36, b - 0.36]) {
      panel(t - 0.088, t + 0.088, height - 0.69, height - 0.38, 0.13, 0x363c3e)
      panel(t - 0.045, t + 0.045, height - 0.6, height - 0.47, 0.14, 0xffe3b3)
    }
  }
  if (alianza && v - u > 4.6) {
    const width = Math.min(2.65, (v - u) * 0.3),
      start = left ? v - width : u
    cladding(solid, at, start, start + width, 0, height, 0.17, 0xa8775d, 13, width / 3)
    panel(start, start + width, height - 0.16, height + 0.04, 0.25, 0xe8dac6)
  }
  if (entry) {
    panel(door + 0.8, door + 0.87, 0.89, 1.17, 0.097, 0xc4b69d)
    panel(door - 0.13, door + 1.18, lintel - 0.13, lintel - 0.04, 0.17, 0x655e53)
  }
  if (!privateWall) panel(u - 0.05, v + 0.05, 0.8, 0.9, 0.14, 0xe6d9c7)
  for (const t of [l, r])
    panel(t - 0.122, t + 0.122, 0, lintel + 0.18, 0.13, modern ? 0xe6e2d9 : paint)
  panel(l - 0.1, r + 0.1, lintel, lintel + 0.12, 0.14, 0x70685d)
  if (!privateWall && lights > 1)
    for (let k = 1; k < lights; k++) {
      const t = u + ((v - u) * k) / lights
      panel(t - 0.088, t + 0.088, 0.62, lintel, 0.108, paint)
    }
  const gallery =
    upper &&
    (local === 'granada' ||
      local === 'sur' ||
      (family === 'mixed' && local !== 'ventuari' && variant % 3 !== 0))
  const d = porch
    ? Math.max(0.35, Math.min(pad - 0.15, 1.45))
    : saltos
      ? 1.04
      : gallery
        ? 0.87
        : modern
          ? 0.41
          : tiled
            ? 0.76
            : 0.49
  const y = gallery ? height : lintel + 0.14
  const from = modern && !saltos ? l - 0.24 : 0,
    to = modern && !saltos ? r + 0.24 : len
  if (tiled && !gallery) {
    uvQuad(
      solid,
      at(from, y + 0.31),
      at(to, y + 0.31),
      at(to, y, d),
      at(from, y, d),
      tile,
      -1280.01,
      0,
      -(to - from) * 4.3,
      3
    )
  } else line(from, to, y, y, 0, d, accent)
  panel(from, to, y - 0.12, y, d, accent)
  line(from, to, y - 0.12, y - 0.12, 0, d, 0x8d7f6a)
  if (porch && d > 0.8 && len >= 6.45) {
    // Porch posts at the edges of the opening, set back from the road.
    const trim = local === 'granada' ? 0xffeace : local === 'africana' ? 0xe1d6c6 : paint
    for (const t of [l, r]) {
      panel(t - 0.097, t + 0.097, 0, y - 0.12, d - 0.07, trim)
      solid.quad(
        at(t + 0.097, 0, d - 0.27),
        at(t + 0.097, 0, d - 0.07),
        at(t + 0.097, y - 0.12, d - 0.07),
        at(t + 0.097, y - 0.12, d - 0.27),
        base
      )
      if (local === 'granada' || local === 'curagua')
        panel(t - 0.14, t + 0.14, 0, 0.4, d - 0.03, base)
    }
  }
  if (modern || upper) {
    const rim = tiled ? tile : 0xf7f5ed
    panel(0, len, h - 0.16, h + 0.09, 0.29, rim)
    line(0, len, h - 0.16, h - 0.16, 0, 0.29, 0x8c837a)
    line(0, len, h + 0.09, h + 0.09, 0, 0.29, rim)
  }
  if (upper && modern && !style.terrace && !saltos && !chilemex && (olivos || variant % 3 === 1)) {
    const shade = (h - height) * 0.81 + height
    for (let j = 0; j < 2; j++) {
      const span = olivos ? opening : len
      const x = (olivos ? l : 0) + span * (j * 0.5 + (olivos ? 0.083 : 0.04)),
        w = span * (olivos ? 0.337 : 0.42)
      line(x, x + w, shade, shade - 0.36, 0, 0.78, 0x426354)
      panel(x, x + w, shade - 0.5, shade - 0.36, 0.78, 0x314c42)
    }
  }
  if (pad > 2 && v - u > 1.4) {
    // Check both ends of the planted strip at intersecting streets.
    let depth = Math.min(pad - 0.38, 3.2)
    for (const t of [u, v]) {
      const [x, , z] = at(t, 0)
      const nearest = roadAt(x + ox, z + oz)
      depth = Math.min(depth, nearest.d - nearest.w * 0.5 - 0.46)
    }
    if (depth > 1.1) {
      const fence =
        lowWall || brick || arch || chilemex || alianza || (!privateWall && variant % 4 === 0)
      if (fence) {
        const y = brick ? 0.86 : lowWall ? 0.63 : 0.45
        const railTop = y + (lowWall ? 0.94 : chilemex ? 1.29 : alianza ? 0.93 : 0.48)
        const iron = chilemex ? 0xeeeae2 : alianza ? 0x394e59 : metal
        cladding(
          solid,
          at,
          u,
          v,
          0,
          y,
          depth,
          lowWall ? base : brick ? 0x995c40 : paint,
          courses,
          (v - u) / 2
        )
        line(u, v, y, y, depth - 0.18, depth, 0xd9cab1)
        panel(u, v, railTop, railTop + 0.06, depth, iron)
        for (const t of [u, v]) {
          solid.quad(at(t, 0), at(t, 0, depth), at(t, y, depth), at(t, y), base)
          panel(t - 0.075, t + 0.075, 0, railTop + 0.13, depth + 0.02, paint)
        }
        const rails = Math.min(lowWall ? 9 : 20, Math.ceil((v - u) / 0.23))
        for (let j = 1; j < rails; j++) {
          const x = u + ((v - u) * j) / rails
          panel(x - 0.026, x + 0.026, y, railTop + 0.01, depth, iron)
        }
      }
      const n = Math.min(5, Math.ceil((v - u) / 1.52))
      for (let j = 0; j < n; j++) {
        const [x, , z] = at(u + ((v - u) * (j + 0.5)) / n, 0, Math.min(depth * 0.61, 1.43))
        weedClump(leaves, x, z, 0.66 + ((variant + j * 3) % 7) * 0.095, 1.12)
      }
      if (leaves && depth > 2.1 && v - u > 3.6 && (saltos || modern || variant % 5 === 1)) {
        const [x, , z] = at(left ? v - 1.05 : u + 1.05, 0, depth - 0.14)
        plant(
          leaves,
          x,
          z,
          4.83 + (variant % 9) * 0.23,
          chilemex || variant % 3 !== 0,
          variant * 0.01
        )
      }
    }
  }
  if (gallery) {
    panel(0, len, y + 0.79, y + 0.88, d, metal)
    panel(0, len, y, y + 0.24, d, paint)
    for (let t = 0.12; t < len; t += 1.54) panel(t, t + 0.064, y + 0.2, y + 0.84, d, metal)
  }
}

// Public OSM ways 1461881029 and 1467685076. Preserve each surveyed wing
// and its roof. The narrower services core interrupts the long window runs.
function residentialTower(id, solid, at, len, low, top, levels, street) {
  const plaza = id === 25759
  const cream = plaza ? 0xe5dac1 : 0xf1e6d1
  const salmon = plaza ? 0xd98d76 : 0xc6a48e
  const pier = plaza ? 0xc4bca7 : 0xe1d1bb
  const face = (a, b, base, cap, d, tint) =>
    solid.quad(at(a, base, d), at(b, base, d), at(b, cap, d), at(a, cap, d), tint)
  if (top - low < 2.25 || len < 2.3 || !levels) {
    face(0, len, low, top, 0, len < 2.3 ? pier : cream)
    return
  }
  const lobby = low < 0.1
  const floorHeight = (top - low) / levels
  const start = lobby ? low + floorHeight : low
  const n = levels - (lobby ? 1 : 0)
  if (lobby) {
    cladding(solid, at, 0, len, low, start, 0, 0x355368, 3, Math.ceil(len / 1.65))
    face(0, len, start - 0.36, start, 0.24, cream)
  }
  if (n < 1) return
  const bays = Math.max(1, Math.round(len / (plaza ? 4.45 : 3.4)))
  const width = len / bays
  face(0, len, start, top, 0, plaza ? salmon : cream)
  for (let i = 0; i < bays; i++) {
    const x = width * i,
      service = plaza ? bays > 2 && i === Math.floor(bays / 2) : i % 5 === 0 && bays > 2
    const a = x + width * (service ? 0.18 : 0.055),
      b = x + width * (service ? 0.82 : 0.945)
    if (service) face(x, x + width, start, top, 0.07, pier)
    cladding(
      solid,
      at,
      a,
      b,
      start,
      top,
      0.105,
      service ? cream : plaza ? salmon : cream,
      14,
      service ? 1 : 2,
      n,
      (i * 5) % 67
    )
    if (!street) continue
    for (let k = 0; k < n; k++) {
      const y = start + (k + 0.28) * floorHeight
      const d = plaza ? 0.46 : 0.26
      face(a, b, y - 0.13, y + 0.05, d, cream)
      solid.quad(at(a, y, 0.09), at(b, y, 0.09), at(b, y, d), at(a, y, d), 0x938c7d)
    }
    if (plaza) face(x, x + 0.14, start, top, 0.165, cream)
  }
  face(0, len, top - 0.23, top, 0.13, cream)
}

// Compare edge directions because tile origins differ between cameras.
// Keep one eligible entrance on the long face nearest a mapped road.
function estateWidth(estate) {
  if (estate === 'sabana' || estate === 'aro') return 14
  return estate === 'tumeremo' ? 9 : 18
}
function estateEntry(block, estate) {
  const p = block[2],
    width = estateWidth(estate)
  let best = Infinity,
    vector = null
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dz = p[i + 3] - p[i + 1]
    if (hyp(dx, dz) < width) continue
    const road = roadAt(p[i] + dx * 0.5, p[i + 1] + dz * 0.5)
    if (road.d < best) {
      best = road.d
      vector = [dx, dz]
    }
  }
  return vector
}

// Long, narrow galleries in Ventuari, the paired projecting windows of Río Aro,
// and the rusty central bay of Gran Sabana. Each vertical strip reuses one UV
// stack for every floor. Parapets and balconies stay in the same opaque batch.
function estateFace(solid, at, panel, len, h, levels, style, street) {
  const { estate, variant } = style
  const sabana = estate === 'sabana'
  const ventuari = estate === 'ventuari'
  const aro = estate === 'aro'
  const tower = estate === 'tumeremo'
  const walls = sabana
    ? 0xe1d7c5
    : ventuari
      ? 0xab5048
      : aro
        ? [0xb6c5ce, 0xe2d3c0, 0xccc9b4][variant % 3]
        : tower
          ? 0xc3bcb2
          : style.paint
  const trim = sabana
    ? variant % 2
      ? 0xb45d4c
      : 0xb36d4f
    : ventuari
      ? 0xe6bc81
      : aro
        ? 0xe8dec2
        : tower
          ? 0xb6aba2
          : 0xe6dbc5
  const dark = 0x77695c
  const gallery = ventuari || estate === 'curagua' || estate === 'caura' || estate === 'brasil'
  const width = estateWidth(estate)
  const skin = (a, b, d, colour, slot, panes) =>
    cladding(solid, at, a, b, 0, h, d, colour, slot, panes, levels, (variant >>> 6) % 37)
  if (len < width) {
    skin(0, len, 0, walls, 12, Math.max(1, len / 4))
    if (len >= 5.6 && !ventuari && !tower) skin(len * 0.35, len * 0.65, 0.031, walls, 16, 1)
    return
  }
  const start = at(0, 0),
    end = at(len, 0)
  const entrance =
    street &&
    style.entry &&
    Math.abs(end[0] - start[0] - style.entry[0]) < 0.01 &&
    Math.abs(end[2] - start[2] - style.entry[1]) < 0.01
  const repeat = Math.max(1, Math.round(len / (tower ? 12 : aro || sabana ? 21 : 34)))
  const unit = len / repeat
  const shelf = (l, r, y, d, tint) => {
    panel(l, r, y - 0.13, y + 0.05, d, tint)
    solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), dark)
  }
  for (let j = 0; j < repeat; j++) {
    const a = j * unit,
      b = a + unit
    const l = a + unit * (ventuari ? 0.24 : 0.34),
      r = b - unit * (ventuari ? 0.24 : 0.34)
    const bays = Math.max(1, Math.round((l - a) / 3.5))
    skin(a, l, 0, walls, 16, bays)
    skin(r, b, 0, walls, 16, bays)
    const depth = street ? (aro ? 0.38 : sabana ? 0.26 : 0.12) : 0.04
    skin(l, r, depth, trim, 14, Math.max(2, Math.round((r - l) / 3.6)))
    for (const x of [l, r]) solid.quad(at(x, 0), at(x, 0, depth), at(x, h, depth), at(x, h), dark)
    if (aro || tower) {
      const middle = (l + r) / 2
      cladding(
        solid,
        at,
        middle - 0.53,
        middle + 0.53,
        0,
        h,
        depth + 0.035,
        0xd9d4bc,
        19,
        3,
        levels * 8
      )
    }
    if (!street) continue
    shelf(l - 0.13, r + 0.13, h - 0.08, depth + 0.29, trim)
    if (entrance) {
      const mid = (l + r) / 2,
        cap = Math.min(2.38, h / levels - 0.24)
      const x = gallery ? mid - (r - l) / 8 : mid
      cladding(solid, at, x - 0.94, x + 0.94, 0, cap, depth + 0.07, 0x656561, 15, 2)
      panel(x - 0.04, x + 0.04, 0, cap, depth + 0.1, trim)
      shelf(x - 1.27, x + 1.27, cap + 0.1, 0.84, sabana ? 0x8d4d32 : trim)
    }
    if (gallery) {
      // Continuous walkways with metal guards. The posts are shared by all levels.
      for (let t = l; t <= r + 0.01; t += (r - l) / 4)
        panel(t - 0.065, t + 0.065, 0, h, 0.53, 0xefe6d2)
      for (let k = 1; k < levels; k++) {
        const y = (h * k) / levels
        shelf(l, r, y, 0.52, trim)
        panel(l, r, y + 0.83, y + 0.91, 0.55, 0xece4d7)
      }
    } else if (sabana) {
      for (let k = 1; k < levels; k++) shelf(l, r, (h * k) / levels - 0.05, depth + 0.34, 0x894632)
    }
  }
  panel(0, len, h - 0.17, h + 0.04, 0.075, sabana ? 0x625954 : walls)
}

// Barred four-storey walk-ups and the taller slab blocks have different
// rhythms even where the source inventory only records an apartment use.
function walkUpFace(solid, at, panel, len, h, levels, style, compound, street) {
  if (style.estate) return estateFace(solid, at, panel, len, h, levels, style, street)
  const brick = compound === 'rio' || style.brick
  const slab = compound === 'ventuari' || levels >= 6
  const walls = brick ? 0xad6e51 : slab ? 0xe0dac6 : style.paint
  if (len < 2.35) {
    panel(0, len, 0, h, 0, walls)
    return
  }
  const count = Math.max(1, Math.round(len / (slab ? 4.8 : 3.8)))
  const width = len / count
  const main = len >= 11
  const cream = 0xe9e1d1
  const stripe = compound === 'ventuari' ? 0xbf846e : slab ? 0xb8bca8 : 0xd5c4a7
  cladding(solid, at, 0, len, 0, h, 0, walls, brick ? 13 : 9, len / 3, levels)
  if (!main) {
    cladding(solid, at, len * 0.4, len * 0.6, 0, h, 0.024, cream, 16, 1, levels)
    return
  }
  const floor = h / levels
  const core = Math.floor(count / 2)
  for (let j = 0; j < count; j++) {
    const l = j * width,
      r = l + width
    if (j === core) {
      cladding(solid, at, l, r, 0, h, 0.09, slab ? stripe : cream, 16, 1, levels)
      if (street) {
        const mid = (l + r) / 2,
          cap = Math.min(2.44, floor * 0.85)
        cladding(solid, at, mid - 1, mid + 1, 0, cap, 0.14, 0x354743, 3, 2)
        panel(l, r, cap, cap + 0.2, 0.83, cream)
        solid.quad(at(l, cap), at(r, cap), at(r, cap, 0.83), at(l, cap, 0.83), 0x9b9283)
      }
    } else {
      const band = slab ? stripe : walls
      cladding(
        solid,
        at,
        l + 0.13,
        r - 0.13,
        0,
        h,
        0.038,
        band,
        slab ? 14 : brick ? 2 : 16,
        slab ? 2 : 1,
        levels,
        (j * 7) % 57
      )
      if (street && j % 2 === 0) {
        panel(l, l + 0.18, 0, h, 0.18, cream)
        for (let k = 1; k < levels; k++) {
          const y = k * floor
          panel(l, r, y - 0.1, y + 0.15, 0.46, cream)
          solid.quad(at(l, y), at(r, y), at(r, y, 0.46), at(l, y, 0.46), 0x8a8070)
          if (!slab) panel(l, r, y + 0.67, y + 0.76, 0.46, 0x363d3a)
        }
      }
    }
  }
  panel(0, len, h - 0.28, h + 0.09, 0.145, cream)
}

// The two street wings at Neverí and Suata meet at a glazed, framed
// corner. Keep the service side quieter and retain the existing roof.
function suataFront(surfaces, at, panel, side, len, h, i, street) {
  const { solid, signs } = surfaces
  const corner = i === 5 || i === 0
  const office = i === 5 || i === 2
  const cap = office ? h + 2.05 : h
  const cream = 0xd8dbd6,
    coal = 0x34444c
  const panes = Math.ceil(len / 1.52)
  cladding(solid, at, 0, len, 0, cap, 0, corner ? 0x508592 : 0x3e6370, 3, panes, office ? 3 : 2)
  panel(0, len, 0, 0.41, 0.045, coal)
  panel(0, len, cap - 1.36, cap, 0.12, office ? 0x8a9091 : cream)
  if (!office) {
    for (let j = 0; j < len - 1; j += 6.55) {
      panel(j, Math.min(len, j + 3.27), cap - 1.36, cap - 0.68, 0.15, coal)
      panel(j + 1, Math.min(len, j + 5.25), cap - 0.67, cap, 0.15, 0x7a858e)
    }
  }
  const strip = (a, b, y, d, tint) => solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), tint)
  if (office) {
    panel(0, len, h - 0.04, cap, -3.2, coal)
    for (const t of [0, len])
      solid.quad(
        at(t, h - 0.04, 0.35),
        at(t, h - 0.04, -3.2),
        at(t, cap, -3.2),
        at(t, cap, 0.35),
        0x777f85
      )
    strip(0, len, cap, -3.2, 0xa2a4a2)
    strip(0, len, cap, 0.39, 0x969b9d)
  }
  if (!street) return
  for (let x = 0; x < len - 0.1; x += len / panes) panel(x, x + 0.074, 0, cap - 1.36, 0.093, 0xb2c6c7)
  panel(0, len, 3.45, 3.61, 0.22, coal)
  strip(0, len, 3.61, 0.27, 0x858988)
  if (office) {
    for (const x of [0, len - 1.06]) panel(x, x + 1.06, 0, cap, 0.39, 0x8c9091)
    panel(0, len, cap - 1.36, cap, 0.39, 0x969b9d)
    strip(0, len, cap - 1.36, 0.39, coal)
  }
  if (i !== 0) return
  const id = retailByBlock.get(city.blocks[24472])?.[0]
  const mid = len * 0.47
  strip(0, len, 0.047, 2.56, 0xc8bba6)
  for (const [u, v] of [
    [0, mid - 4.1],
    [mid + 4.1, len],
  ]) {
    panel(u, v, 0, 0.22, 2.23, 0x777872)
    panel(u, v, 1, 1.075, 2.23, coal)
    for (let t = u; t < v; t += 0.38) panel(t, t + 0.048, 0.22, 1.04, 2.23, coal)
  }
  for (const t of [5.36, 14.6, len - 9]) {
    const [x, , z] = at(t, 0, 1.77)
    weedClump(surfaces.leaves, x, z, 0.96, 1.4)
    if (surfaces.leaves) plant(surfaces.leaves, x, z, 5.5 + 0.57 * cos(t), true, t)
  }
  if (id !== undefined) {
    const a = mid - 3.25 * side,
      b = mid + 3.25 * side
    signFace(signs, id, at(a, 4.1, 0.26), at(b, 4.1, 0.26), at(b, 5.45, 0.26), at(a, 5.45, 0.26))
  }
  strip(mid - 4, mid + 4, 3.26, 1.5, coal)
  panel(mid - 4, mid + 4, 3.25, 3.49, 1.5, coal)
  for (const a of [mid - 3.8, mid + 3.8]) panel(a, a + 0.13, 0, 3.3, 1.38, coal)
}

// Brick gatehouse and separate sliding rails on the Paseo Caroní approach.
function samanesEntry({ solid, signs, leaves }, at, panel, side, len, sign) {
  const buff = 0xeee2ce,
    brick = 0xa35942
  const a = 0.24,
    b = 4.61,
    d = 4.19
  const lintel = (x1, x2, y, r, col) =>
    solid.quad(at(x1, y), at(x2, y), at(x2, y, r), at(x1, y, r), col)
  lintel(0, len, 0.064, d + 2.1, 0x938578)
  cladding(solid, at, a, b, 0, 2.81, d, brick, 13, 1.5)
  for (const x of [a, b]) {
    solid.quad(at(x, 0), at(x, 0, d), at(x, 2.8, d), at(x, 2.8), 0x8a513f)
    panel(x - 0.1, x + 0.1, 0, 2.84, d + 0.05, buff)
  }
  lintel(0, b + 0.43, 2.93, d + 0.33, buff)
  panel(0, b + 0.43, 2.74, 2.94, d + 0.33, buff)
  const l = (a + b) / 2 - 1.71 * side,
    r = (a + b) / 2 + 1.71 * side
  if (sign != null)
    signFace(
      signs,
      sign,
      at(l, 1.07, d + 0.1),
      at(r, 1.07, d + 0.1),
      at(r, 2.43, d + 0.1),
      at(l, 2.43, d + 0.1)
    )
  panel(b, len, 0.15, 0.39, d, buff)
  panel(b, len, 2.06, 2.16, d, buff)
  for (let x = b; x < len; x += 0.19) panel(x, x + 0.043, 0.39, 2.06, d, buff)
  for (const t of [a + 0.6, a + 1.61, a + 2.7, a + 3.65]) {
    const [x, , z] = at(t, 0.1, d + 0.59)
    weedClump(leaves, x, z, 1.04, 1.08)
  }
}

// Brick row homes in Campo B have a projecting concrete frame, an
// asymmetric pair of lights and a recessed terrace above the carport.
function campoTerrace(solid, at, panel, len, base, h, style, street) {
  const frame = 0xc2bfbc,
    count = Math.max(1, Math.round(len / 6.7))
  const width = len / count
  cladding(solid, at, 0, len, base, h, 0, style.paint, style.brick ? 13 : 9, len / 3)
  for (let j = 0; j < count; j++) {
    const a = j * width + 0.32,
      b = (j + 1) * width - 0.32
    const x = a + (b - a) * 0.51
    const d = street ? 0.58 : 0.08
    cladding(solid, at, a + 0.35, x - 0.19, base + (h - base) * 0.61, h - 0.53, 0.046, 0x345365, 3, 2)
    cladding(solid, at, x, b - 0.36, base + 0.52, h - 0.41, 0.046, 0x315365, 3, 2, 1, j * 2)
    panel(a, b, base, base + 0.28, d, frame)
    panel(a, b, h - 0.35, h, d, frame)
    panel(b - 0.29, b, base, h, d, frame)
    if (!street) continue
    for (const y of [base, h - 0.35, h])
      solid.quad(at(a, y), at(b, y), at(b, y, d), at(a, y, d), y === h ? frame : 0x89837c)
    for (const t of [b - 0.29, b])
      solid.quad(at(t, base), at(t, base, d), at(t, h, d), at(t, h), 0xa9a4a0)
    for (const y of [0.54, 0.72, 0.88]) panel(x, b - 0.28, base + y, base + y + 0.053, 0.18, frame)
    panel(a, b, h + 0.67, h + 0.72, d, frame)
    for (let i = 0; i <= 4; i++) {
      const t = a + ((b - a) * i) / 4
      panel(t - 0.024, t + 0.024, h, h + 0.68, d, frame)
    }
  }
}

// Calle Montevideo, Campo B. Two mapped frontages, with opposite
// each other near Avenida Estados Unidos.
const montevideoHomes = new Map([
  [city.blocks[26694], 1],
  [city.blocks[29583], 2],
])
function montevideoFront(solid, at, panel, len, h, street) {
  const units = len > 30 ? 3 : 1,
    w = len / units,
    cream = 0xfff1d9,
    iron = 0x26252b
  for (let i = 0; i < units; i++) {
    const l = i * w,
      r = l + w,
      m = l + w * 0.57
    panel(l, r, 0, h, 0, cream)
    cladding(solid, at, l, m, 0, h, 0.15, len > 21 ? 0xb96647 : 0xc5876a, 13, 2, 2)
    cladding(solid, at, m, r, h - 0.59, h, 0.15, 0xa9593a, 13, 2)
    panel(l, r, h - 0.16, h + 0.08, 0.21, cream)
    panel(l + 0.86, m - 0.8, 3.24, h - 1, 0.17, cream)
    for (const [a, b] of [
      [l + 1.42, m - 1.38],
      [m + 0.16, r - 0.32],
    ]) {
      panel(a, b, 3.63, h - 1.32, 0.23, 0x233849)
      if (street) {
        for (let x = a; x < b; x += 0.22) panel(x, x + 0.03, 3.63, h - 1.32, 0.25, iron)
        for (let y = 3.68; y < h - 1.34; y += 0.24) panel(a, b, y, y + 0.025, 0.26, iron)
      }
    }
    panel(m + 0.23, m + 1.61, 0, 2.52, 0.2, iron)
    panel(m + 0.33, m + 1.51, 0, 2.43, 0.22, cream)
    panel(m + 1.73, r - 0.1, 0, 2.55, 0.19, 0x46342a)
    const canopy = (a, b, y, d) => {
      solid.quad(at(a, y, 0.24), at(b, y, 0.24), at(b, y - 0.35, d), at(a, y - 0.35, d), 0x9e4930)
      panel(a, b, y - 0.48, y - 0.35, d, 0x713724)
      if (street)
        for (let x = a; x < b - 0.06; x += 0.19)
          solid.quad(
            at(x, y + 0.03, 0.24),
            at(x + 0.055, y + 0.03, 0.24),
            at(x + 0.055, y - 0.32, d),
            at(x, y - 0.32, d),
            0xcd764b
          )
    }
    canopy(m, r, h - 0.46, 1)
    canopy(m - 1.1, r, 3.09, 3.8)
    if (!street) continue
    // Paving spans the setback, ending just before the curb.
    const end = len > 21 ? 13 : 12.7
    for (const [a, b] of [
      [l + 0.32, l + 1.36],
      [m + 0.36, r - 0.1],
    ]) {
      for (let z = 0.1; z < end; z += 1.24) {
        const back = Math.min(z + 1.22, end)
        solid.quad(
          at(a, 0.038, z),
          at(b, 0.038, z),
          at(b, 0.038, back),
          at(a, 0.038, back),
          z < 4 ? 0x9d9486 : 0xd6cbb8
        )
      }
    }
    // Deep white piers, dark iron gates and a brick garden wall.
    const pier = (x, width, y, col) => {
      panel(x, x + width, 0, y, 4, col)
      for (const u of [x, x + width])
        solid.quad(at(u, 0, 3.65), at(u, 0, 4), at(u, y, 4), at(u, y, 3.65), col)
      panel(x - 0.04, x + width + 0.04, y, y + 0.13, 4.03, cream)
    }
    pier(l, 0.26, 2.75, cream)
    pier(m + 0.12, 0.3, 2.75, cream)
    if (i === units - 1) pier(r - 0.29, 0.29, 2.75, cream)
    for (let x = l + 0.3; x < r; x += 0.17) panel(x, x + 0.034, 0.05, 2.47, 3.88, iron)
    for (const y of [0.12, 0.37, 2.23, 2.45]) panel(l, r, y, y + 0.055, 3.9, iron)
    pier(l + 1.4, 2.04, 2.52, 0xb76d4d)
    panel(l + 1.58, l + 3.25, 0.83, 2.16, 4.02, cream)
    for (let j = 0; j < 7; j++) {
      const x = m - 0.45 + j * 0.13
      panel(x, x + 0.15, 0, 0.53 + Math.sin(j * 0.57) * 0.46, 3.92, j % 2 ? 0x467233 : 0x71933e)
    }
  }
}

;
// Los Saltos. Draw the house and its entrance in the frame of the actual
// road-facing edge. A local mirror keeps either garage layout possible.
function saltosFront(solid, edge, len, h, style, street, ox, oz, leaves) {
  const [x0, , z0] = edge(0, 0)
  if (ox + x0 === 1269 && oz + z0 === -346.5) return savoyeCounter(solid, edge, len, h, street)
  const { modern, paint, tile: clay, variant } = style
  const reverse = variant & 2
  const at = (u, y, d = 0) => edge(reverse ? len - u : u, y, d)
  const face = (a, b, bottom, top, d, tint) =>
    solid.quad(at(a, bottom, d), at(b, bottom, d), at(b, top, d), at(a, top, d), tint)
  const ledge = (a, b, back, front, y, tint) =>
    solid.quad(at(a, y, back), at(b, y, back), at(b, y, front), at(a, y, front), tint)
  const cheek = (x, base, top, back, front, tint) =>
    solid.quad(at(x, base, back), at(x, base, front), at(x, top, front), at(x, top, back), tint)
  const floor = h >= 5.4 ? Math.min(3.4, h * 0.51) : h
  const upper = h > floor
  const gate = Math.min(6.25, len * 0.51)
  const post = gate + 0.55
  const door = post + 0.34
  const room = door + 1.6
  const ivory = 0xfff9eb
  const light = variant % 4 === 1 || modern
  const trim = light ? ivory : 0xf1dfc1
  const iron = light ? 0xeceee8 : style.metal
  const stone = [0xb28c72, 0xc5b299, 0x968375, 0xd8bea0][(variant >>> 12) % 4]
  const wood = [0x875237, 0xa46842, 0x69402a][(variant >>> 7) % 3]
  const lintel = Math.min(2.52, floor - 0.35)
  const glass = modern ? 0x416477 : 0x334b57
  const cap = modern ? trim : clay
  const eaves = (a, b, y, d) => {
    const top = modern ? y : y + d * 0.32
    if (modern) ledge(a, b, 0, d, y, ivory)
    else
      uvQuad(
        solid,
        at(a, top),
        at(b, top),
        at(b, y, d),
        at(a, y, d),
        clay,
        -1280.01,
        0,
        -(b - a) * 4.2,
        d * 3.4
      )
    face(a, b, y - 0.145, y, d, cap)
    if (street) {
      ledge(a, b, 0, d, y - 0.145, modern ? 0xcec6b2 : 0x67483b)
      for (const x of [a, b])
        solid.quad(at(x, y - 0.145), at(x, top), at(x, y, d), at(x, y - 0.145, d), cap)
    }
  }

  // Broad portón, timber pedestrian door and a shaded room behind the garden.
  cladding(solid, at, 0, len, 0, h, 0, paint, 9, len / 4)
  cladding(solid, at, 0.32, post - 0.21, 0.03, lintel, 0.06, iron, modern ? 18 : 20, 2)
  cladding(solid, at, door, door + 1.15, 0.04, lintel, 0.07, wood, 18)
  const panes = Math.max(1, Math.ceil((len - room) / 4.7))
  cladding(solid, at, room, len - 0.28, 0.68, lintel, 0.058, glass, modern ? 3 : 15, panes)
  if (upper) {
    cladding(solid, at, 0.45, post - 0.27, floor + 0.22, h - 0.46, 0.052, glass, 3, 3)
    cladding(solid, at, post + 0.29, len - 0.24, floor, h, 0.05, paint, modern ? 16 : 17, panes)
    eaves(-0.15, len + 0.15, h - 0.27, modern ? 0.75 : 1.02)
  }
  // Project different rooflines over the entry and the carport.
  eaves(-0.12, post + 0.24, lintel + 0.22, modern ? 1.18 : 1.43)
  eaves(post + 0.24, len + 0.1, lintel + 0.29, 0.79)
  if (!street) return

  for (const x of [0.17, post, door + 1.35, len - 0.15]) {
    const size = x === post ? 0.24 : 0.16
    const y = x === post && modern && upper ? h - 0.18 : lintel + 0.12
    const colour = x === post ? stone : trim
    cladding(solid, at, x - size, x + size, 0, y, 0.34, colour, x === post ? 13 : 9, 1, y / 2.6)
    for (const t of [x - size, x + size]) cheek(t, 0, y, 0, 0.34, colour)
    face(x - size - 0.045, x + size + 0.045, y - 0.115, y + 0.04, 0.38, ivory)
    face(x - size - 0.02, x + size + 0.02, 0, 0.42, 0.37, stone)
  }
  face(door + 0.9, door + 0.955, 0.76, 1.59, 0.1, 0xcfa664)
  face(door + 1.24, door + 1.46, 1.43, 1.85, 0.365, 0x3b3732)
  face(door + 1.26, door + 1.44, 1.49, 1.79, 0.385, 0xffdf91)
  face(room - 0.08, len - 0.26, 0.57, 0.69, 0.16, trim)
  const centre = (post + 0.11) * 0.5
  face(centre - 0.034, centre + 0.034, 0, lintel, 0.094, 0x47453d)
  if (upper) {
    // A projecting gallery gives the front room depth even from a passing car.
    const a = 0.16,
      b = post + 0.08,
      d = 1.05
    ledge(a, b, 0, d, floor + 0.16, 0xd4c1a9)
    face(a, b, floor, floor + 0.16, d, trim)
    ledge(a, b, 0, d, floor, stone)
    for (const x of [a, b]) face(x - 0.09, x + 0.09, floor + 0.16, h - 0.33, d, trim)
    for (const t of [a, b]) {
      cheek(t, floor, floor + 0.16, 0, d, stone)
      cheek(t, floor + 1, floor + 1.07, 0, d, style.metal)
    }
    const count = modern ? 4 : 15
    if (modern) cladding(solid, at, a, b, floor + 0.2, floor + 0.95, d, 0x627b7c, 8, count)
    for (let j = 0; j <= count; j++) {
      const u = a + ((b - a) * j) / count
      face(u - 0.031, u + 0.031, floor + 0.16, floor + 1, d + 0.01, style.metal)
    }
    face(a - 0.04, b + 0.04, floor + 1, floor + 1.07, d + 0.025, style.metal)
    face(a, b, floor + 0.2, floor + 0.26, d + 0.025, style.metal)
  } else if (!modern) {
    const ridge = at(centre, h + 0.71)
    solid.tri(at(0, h), at(post, h), ridge, trim)
    for (const end of [0, post]) {
      solid.quad(
        at(end, h + 0.03, -0.9),
        at(end, h + 0.03, 0.43),
        at(centre, h + 0.74, 0.43),
        at(centre, h + 0.74, -0.9),
        clay
      )
      solid.quad(
        at(end, h - 0.1, 0.43),
        at(end, h + 0.03, 0.43),
        at(centre, h + 0.74, 0.43),
        at(centre, h + 0.61, 0.43),
        clay
      )
    }
    face(centre - 0.41, centre + 0.41, h + 0.02, h + 0.21, 0.04, wood)
  } else eaves(-0.08, len + 0.08, h, 0.53)

  // Limit each paved or planted strip using both ends and the middle.
  // A short setback at a corner needn't erase the entire front garden.
  function setback(a, b) {
    let depth = 11
    for (const u of [a, (a + b) * 0.5, b]) {
      const [x, , z] = at(u, 0)
      const road = roadAt(x + ox, z + oz, cell(x + ox, z + oz)[0], 4)
      depth = Math.min(depth, road.d - road.w / 2 - 0.44)
    }
    return depth
  }
  const pad = setback(0, room)
  if (pad > 0.5) {
    ledge(0, room, 0, pad, 0.071, modern ? 0xc9c7bd : 0xd4b99c)
    for (const p of [0, post - 0.12, room - 0.18]) ledge(p, p + 0.16, 0, pad, 0.089, stone)
    for (let k = 0.93; k < pad; k += 1.08) ledge(0, room, k - 0.047, k, 0.085, 0xa89782)
  }
  const depth = setback(room, len)
  if (depth < 0.96) return
  const width = len - room
  const bed = Math.min(4.7, depth - 0.2)
  ledge(room, len, 0, depth, 0.067, 0x728941)
  face(room, len, 0, 0.43, bed, stone)
  ledge(room, len, bed - 0.19, bed + 0.04, 0.44, trim)
  for (const x of [room, len]) cheek(x, 0, 0.43, 0, bed, stone)
  if (!leaves) return
  const plants = Math.min(8, Math.ceil(width / 1.3))
  const flowers = variant % 3 ? 0xfe528f : 0xffb93e
  for (let j = 0; j < plants; j++) {
    const t = room + (width * (j + 0.5)) / plants
    const [x, , z] = at(t, 0, bed - 0.37)
    const y = 0.94 + ((variant + j * 2) % 5) * 0.053
    weedClump(leaves, x, z, y + 0.14, 1.04)
    for (let i = 0; i < 5; i++) {
      const u = t + (i - 2) * 0.165,
        v = y - 0.085 * Math.abs(i - 2) + 0.05 * sin(i * 4 + j)
      solid.quad(
        at(u - 0.08, v, bed),
        at(u, v + 0.08, bed - 0.05),
        at(u + 0.08, v, bed),
        at(u, v - 0.08, bed + 0.07),
        flowers
      )
    }
  }
  if (width > 2 && depth > 2.65) {
    const [x, , z] = at(len - 0.95, 0, bed * 0.54)
    plant(leaves, x, z, 5.8 + (variant % 4) * 0.44, true, variant % 31)
  }
}

// Cache one measured width per station. The map and street views can
// stream neighbouring tiles containing exactly the same road segment.
const medianWidths = new WeakMap()
function medianGap(name, width, x, z, dx, dz, halfSpan) {
  const other = roadAt(x + dz * (width + 5), z - dx * (width + 5), undefined, 7)
  if (other.name !== name || other.bridge || dx * sin(other.a) - dz * cos(other.a) > -0.92) return 0
  const edge = width / 2
  const gap = (other.x - x) * dz - (other.z - z) * dx - edge - other.w / 2
  if (gap < 1.8 || gap > 14) return 0
  const middle = edge + gap / 2
  if (inLane(x + dz * middle, z - dx * middle, 0.62)) return 0
  for (const t of [-halfSpan, halfSpan]) {
    const u = x + dx * t,
      v = z + dz * t
    for (const d of [edge + 0.18, middle, edge + gap - 0.18]) {
      if (inLane(u + dz * d, v - dx * d, 0.04)) return 0
    }
  }
  return gap
}

// Follow the two actual one-way road centrelines. Keep the surveyed lanes
// intact. Only add a median where another carriageway runs the opposite way.
function paintBoulevards(c, roads, ox, oz, span, leaves, signs) {
  if (signs && ox <= 1269 && ox + span > 1269 && oz <= -346.5 && oz + span > -346.5) {
    const id = shopNames.findIndex(([name]) => name === 'Savoye')
    const at = (u, y) => [
      1269 - ox + (u - 0.92) / Math.sqrt(17),
      y,
      -346.5 - oz + (u * 4 + 0.23) / Math.sqrt(17),
    ]
    if (id >= 0) signFace(signs, id, at(2.42, 3.8), at(7.58, 3.8), at(7.58, 5.1), at(2.42, 5.1))
  }
  const street = span === tile
  const cx = ox + span / 2,
    cz = oz + span / 2
  const radius = span * Math.SQRT1_2 + 20
  for (const [name, width, bridge, p, dir] of roads) {
    if (!dir || bridge || width < 7 || width >= 18 || !/^(Avenida |Paseo )/.test(name)) continue
    const dry = /Atlántico|Guarapiche|Unare/.test(name)
    const canopy = /Loefling|Américas|Paseo Caroní/.test(name)
    const edge = width / 2
    let station = 0
    for (let i = 2; i < p.length; i += 2) {
      const length = hyp(p[i] - p[i - 2], p[i + 1] - p[i - 1])
      const offset = station
      station += length
      if (length < 3) continue
      const start = dir > 0 ? i - 2 : i
      const x = p[start],
        z = p[start + 1]
      const dx = (dir * (p[i] - p[i - 2])) / length,
        dz = (dir * (p[i + 1] - p[i - 1])) / length
      const centre = (cx - x) * dx + (cz - z) * dz
      const from = Math.max(0, centre - radius),
        to = Math.min(length, centre + radius)
      if (to <= from || Math.abs((cx - x) * dz - (cz - z) * dx) > radius) continue
      if (commercialDistrict(x + (dx * length) / 2, z + (dz * length) / 2)) continue
      c.save()
      c.translate(x, z)
      c.rotate(atan2(dz, dx))
      if (street && length > 15 && !unmarkedWays.has(p)) {
        // The outer lanes pick up dark wheel tracks. The centre dashes and
        // mapped pedestrian crossings still use the original geometry pass.
        const count = width >= 13 ? 4 : 2
        for (let lane = 0; lane < count; lane++) {
          const u = width * ((lane + 0.5) / count - 0.5)
          c.fillStyle = '#161a211e'
          for (const e of [-0.78, 0.78]) c.fillRect(2, u + e - 0.24, length - 4, 0.48)
          c.fillStyle = '#f4f1d5cb'
          for (let t = 39 - (offset % 95); t < to - 7; t += 95) {
            if (t < Math.max(8, from) || inLane(x + dx * t - dz * u, z + dz * t + dx * u, 0.35, p, i))
              continue
            c.fillRect(t - 2.2, u - 0.15, 3.05, 0.3)
            c.beginPath()
            c.moveTo(t + 2.3, u)
            c.lineTo(t + 0.55, u - 0.72)
            c.lineTo(t + 0.55, u + 0.72)
            c.fill()
          }
        }
      }
      // Only one of the paired ways owns planting. Sample in short spans,
      // leaving room at breaks for turns, cross streets and access lanes.
      if (Math.abs(dx) > Math.abs(dz) ? dx > 0 : dz > 0) {
        const step = 8
        if (!medianWidths.has(p)) medianWidths.set(p, [])
        const widths = (medianWidths.get(p)[i] ??= [])
        for (let a = Math.floor(from / step) * step; a < to; a += step) {
          const b = Math.min(a + step, length),
            t = (a + b) / 2
          if (b - a < 1) continue
          const u = x + dx * t,
            v = z + dz * t
          const gap = (widths[a / step] ??= medianGap(name, width, u, v, dx, dz, (b - a) / 2))
          if (!gap) continue
          const reach = edge + gap / 2
          const mx = u + dz * reach,
            mz = v - dx * reach
          c.fillStyle = dry ? '#96934f' : '#7d993e'
          c.fillRect(a, -edge - gap + 0.18, b - a + 0.06, gap - 0.36)
          c.fillStyle = street ? '#e2b04d' : '#edca70'
          const lip = street ? 0.29 : 0.47
          for (const transverse of [-edge - lip, -edge - gap]) c.fillRect(a, transverse, b - a, lip)
          if (
            !street ||
            !leaves ||
            mx < ox - 8 ||
            mx >= ox + span + 8 ||
            mz < oz - 8 ||
            mz >= oz + span + 8
          )
            continue
          const k = Math.floor((offset + t) / step)
          const tree = k % 3 === 1
          if (blocked(mx, mz, 0.8) || outdoorField(mx, mz) || clearApproach(mx, mz)) continue
          if (tree) {
            c.beginPath()
            c.ellipse(
              t + 3.2 * (dx - dz),
              -reach - 3.2 * (dx + dz),
              4.3,
              2.1,
              -0.72 - atan2(dz, dx),
              0,
              TAU
            )
            c.fillStyle = '#0c1d2955'
            c.fill()
          }
          if (mx < ox || mx >= ox + span || mz < oz || mz >= oz + span) continue
          if (tree) {
            const palm = gap < 4 || (!canopy && k % 2 === 1)
            plant(leaves, mx - ox, mz - oz, (palm ? 10.2 : 8.2) + sin(mx + mz), palm, 0.51 * k)
          } else {
            const tall = canopy ? 0.93 : dry ? 0.48 : 0.72
            weedClump(leaves, mx - ox, mz - oz, tall, 1.3)
          }
        }
      }
      c.restore()
    }
  }
}

// The mapped Savoye point sits inside the shopping block. Give its street
// annex a visible takeaway window and a sculpted cone on the Calle 15 side.
function savoyeCounter(solid, at, len, h, street) {
  const cream = 0xfff6df,
    berry = 0xb52a4b,
    mint = 0x318779
  const face = (a, b, base, cap, d, tint) =>
    solid.quad(at(a, base, d), at(b, base, d), at(b, cap, d), at(a, cap, d), tint)
  face(0, len, 0, h, 0, cream)
  face(0, len, 0, 0.48, 0.03, mint)
  cladding(solid, at, 0.48, 8.43, 0.6, 2.8, 0.047, 0x305050, 3, 5)
  cladding(solid, at, 8.95, len - 0.39, 0.18, 2.75, 0.05, 0x53868a, 3, 6)
  face(0, len, 3.54, h + 0.08, 0.05, mint)
  if (!street) return
  const n = 27
  for (let j = 0; j < n; j++) {
    const a = 0.17 + (j * (len - 0.34)) / n,
      b = a + (len - 0.34) / n,
      cloth = j % 2 ? cream : berry
    solid.quad(at(a, 3.54, 0.08), at(b, 3.54, 0.08), at(b, 2.81, 1.39), at(a, 2.81, 1.39), cloth)
    face(a, b, 2.59, 2.81, 1.39, cloth)
    solid.tri(at(a, 2.59, 1.39), at(b, 2.59, 1.39), at((a + b) / 2, 2.46, 1.39), cloth)
  }
  for (const t of [0.18, 8.63, len - 0.35]) face(t, t + 0.16, 0, 3.56, 0.125, mint)
  face(0.46, 8.44, 0.1, 0.95, 0.38, mint)
  face(0.36, 8.54, 0.95, 1.1, 0.58, cream)
  solid.quad(at(0.36, 1.1), at(8.54, 1.1), at(8.54, 1.1, 0.58), at(0.36, 1.1, 0.58), cream)
  for (let k = 0; k < 9; k++)
    face(
      0.62 + k * 0.86,
      1.37 + k * 0.86,
      1.11,
      1.32,
      0.22,
      [0xffbe54, 0xff859f, 0xf3efcf, 0x96563f, 0x99c88a][k % 5]
    )
  for (let k = 0; k < 2; k++) {
    const y = k === 0 ? 1.4 : 1.97
    face(2.1, 6.83, y, y + 0.065, 0.137, 0xf0c985)
  }
  // Faceted ice cream scoops share the shop's single static triangle batch.
  const scoop = (u, y, d, r, color) => {
    const point = (i, j) => {
      const lon = (TAU * i) / 9,
        lat = Math.PI * (j / 4 - 0.5)
      return at(u + r * cos(lon) * cos(lat), y + r * sin(lat), d + r * sin(lon) * cos(lat))
    }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 4; j++) {
        if (j !== 0) solid.tri(point(i, j), point(i + 1, j), point(i + 1, j + 1), color)
        if (j !== 3) solid.tri(point(i, j), point(i + 1, j + 1), point(i, j + 1), color)
      }
  }
  const top = (i) => at(1.47 + 0.51 * cos((TAU * i) / 9), 4.51, 0.67 + 0.48 * sin((TAU * i) / 9))
  for (let i = 0; i < 9; i++)
    solid.tri(top(i), top(i + 1), at(1.47, 3.23, 0.67), i % 2 ? 0xe39438 : 0xf6b957)
  scoop(1.17, 4.67, 0.65, 0.43, 0xff7299)
  scoop(1.79, 4.62, 0.7, 0.42, 0xffe5a6)
  scoop(1.48, 5.06, 0.63, 0.44, 0x70c9a8)
  scoop(1.48, 5.49, 0.64, 0.135, 0xdf2649)
  face(2.34, 7.66, 3.73, 5.17, 0.21, cream)
}

;
// Derive bays once per mapped parking polygon. Use the longest edge as its axis,
// so adjacent tiles and both cameras agree about the orientation of each row.
// Index a small exclusion zone for each arrival once. The hot paths
// (new tiles and parking generation) visit a single bucket.
const entrances = new Map()
function entranceBucket(x, z) {
  return Math.floor(x / 64) * 10000 + Math.floor(z / 64)
}
function indexEntrances() {
  for (const pose of Object.values(approaches)) {
    const [x, z] = pose
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const key = entranceBucket(x + 64 * i, z + 64 * j)
        if (!entrances.has(key)) entrances.set(key, [])
        entrances.get(key).push(pose)
      }
  }
}
// Reuse the local arrival buckets to keep the pavement-to-facade sight
// lines clear. Avoid scanning every landmark for each new tree.
function acrossEntrance(x, z) {
  if (!entrances.size) indexEntrances()
  const candidates = entrances.get(entranceBucket(x, z))
  if (!candidates) return false
  for (const [u, v, a, b] of candidates) {
    const dx = a - u,
      dz = b - v,
      l = dx * dx + dz * dz
    const t = ((x - u) * dx + (z - v) * dz) / l
    if (t >= 0 && t <= 1 && (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < 49) return true
  }
  return false
}
function nearEntrance(x, z, radius) {
  if (!entrances.size) indexEntrances()
  return entrances
    .get(entranceBucket(x, z))
    ?.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < radius ** 2)
}
const parkingLots = new WeakMap()
const paintColors = [0xd8d8d4, 0x92969b, 0xf3f2e9, 0x406187, 0xefefee, 0xbb4341, 0x546064, 0xbea587]
function parkingBays(area) {
  if (parkingLots.has(area)) return parkingLots.get(area)
  const [, p] = area
  const [l, t, r, b] = area.b
  const bays = []
  parkingLots.set(area, bays)
  // Airfield aprons share the same source category as parking lots.
  if ((r - l) * (b - t) > 180000) return bays
  let longest = 0,
    c = 0,
    s = 0
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2],
      dz = p[i + 1] - p[i - 1],
      d = hyp(dx, dz)
    if (d > longest) {
      longest = d
      c = dx / d
      s = dz / d
    }
  }
  if (longest < 4) return bays
  let u0 = Infinity,
    v0 = Infinity,
    u1 = -Infinity,
    v1 = -Infinity
  for (let i = 0; i < p.length; i += 2) {
    const u = c * p[i] + s * p[i + 1],
      v = c * p[i + 1] - s * p[i]
    u0 = Math.min(u0, u)
    v0 = Math.min(v0, v)
    u1 = Math.max(u1, u)
    v1 = Math.max(v1, v)
  }
  const rows = Math.max(1, Math.floor((v1 - v0) / 7.5))
  const angle = atan2(s, c)
  let seed = Math.round(l * 117 + t * 73)
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let row = 0; row < rows; row++) {
    const v = v0 + ((row + 0.5) * (v1 - v0)) / rows
    for (let u = u0 + 1.8; u < u1 - 1.35; u += 3.25) {
      if (rand() > 0.57) continue
      const x = c * u - s * v,
        z = s * u + c * v
      if (
        !inside(x, z, p) ||
        !inside(x - s * 2.35, z + c * 2.35, p) ||
        !inside(x + s * 2.35, z - c * 2.35, p)
      )
        continue
      if (blocked(x, z, 2) || outdoorField(x, z)) continue
      const rd = roadAt(x, z)
      if (rd.d < rd.w / 2 + 2.55) continue
      // Leave the hotel's porte-cochère and the market aisle open.
      if (Math.abs(x - 4574) < 19 && Math.abs(z + 2176) < 18) continue
      if (Math.abs(x + 3018) < 7 && Math.abs(z - 2274) < 17) continue
      // The plaza and the flag court are paved but pedestrian only.
      if (hyp(x + 844, z - 338) < 57 || hyp(x - 357, z + 276) < 37) continue
      if (nearEntrance(x, z, 5)) continue
      bays.push({
        x,
        z,
        angle: angle + (rand() < 0.5 ? Math.PI : 0),
        color: paintColors[Math.floor(rand() * paintColors.length)],
      })
    }
  }
  return bays
}
// Two angled rows beside the Loyola chapel, visible in the school's panorama.
const chapelBays = []
for (const r of [-47.5, -30.5])
  for (let i = 0; i < 11; i++) {
    if (i === 4 || i === 7 || (!i && r > -40)) continue
    const f = 16.5 + i * 3,
      x = 1971 + (f + r) * courtAxis,
      z = -446 + (f - r) * courtAxis
    if (!blocked(x, z, 1.5) && roadAt(x, z).d > 4.8 && !loyolaBarrier(x, z, 2.1))
      chapelBays.push({
        x,
        z,
        chapel: true,
        angle: r < -40 ? 0.785 : -2.357,
        color: paintColors[(i * 5 + Math.round(-r)) % paintColors.length],
      })
  }
// Fixed bays use the same meshes, collision extents and culling as the rest
// of the fleet. Leave the pedestrian approach between the two banks open.
// The municipal unit waits beside the terminal protesters, clear of
// both bus turning circles and the walking approach from the south.
const trafficPost = { active: false, x: -1883.3, z: 891.5, angle: -1.07 }
// A turnout beside Paseo Las Américas, behind the pedestrian path.
const altaPatrol = { x: -28.35, z: -300.5, angle: 0.92 }
const terminalBuses = [
  { x: -1877.2, z: 875.2, angle: -0.391 },
  { x: -1867.2, z: 877.1, angle: -0.391 },
]
const frontBays = [-30, -26.82, -23.64, -11.94, 12.36, 15.54, 18.72, 24.72, 27.9].map((u, i) => ({
  x: -1347.8 + u * cos(0.344) + 35 * sin(0.344),
  z: 433.85 - u * sin(0.344) + 35 * cos(0.344),
  angle: -0.344 + (i % 2) * Math.PI,
  color: paintColors[(i * 3) % paintColors.length],
}))
// At Orinokia the last bays turn toward the pedestrian aisle. Leave
// both cross streets open and the drop-off sight line clear.
for (const side of [-1, 1]) {
  for (const [i, depth] of [31.95, 34.6, 37.25, 47.5, 50.4, 53.3].entries()) {
    const u = side * (6.21 + 0.17 * cos(i * 13 + side))
    frontBays.push({
      x: -1347.8 + u * cos(0.344) + depth * sin(0.344),
      z: 433.85 - u * sin(0.344) + depth * cos(0.344),
      angle: Math.PI / 2 - 0.344 + 0.038 * sin(i * 7 + side),
      style: (side === -1 ? [1, 2, 0, 0, 1, 0] : [2, 0, 1, 1, 0, 0])[i],
      color: [0x34414b, 0xd9d9d4, 0x90989a, 0x37444d, 0x999891, 0xd7d5c9][
        (i + (side > 0 ? 2 : 0)) % 6
      ],
    })
  }
}
const palmarBays = palmarParking()
// Airport pickup lane, parallel to the curb and clear of the through road.
const airportBays = [-12.1, 0.45, 10.52].map((u, i) => ({
  x: -3259 + u * cos(0.446) + 11.6 * sin(0.446),
  z: 1058.4 - u * sin(0.446) + 11.6 * cos(0.446),
  angle: -Math.PI / 2 - 0.446,
  color: [0x25282a, 0x1b1c20, 0x989aa3][i],
  style: [1, 0, 0][i],
}))
// Parallel curbside bays near commercial frontages. These are estimated
// positions, checked against the road and building outlines in flight.cjs.
// [landmark, east, south, heading]. Keep them out of the lot generator so
// neither tile order nor occupancy changes a pedestrian's collision shape.
const curbBays = [
  [47, 1161.1, -2211.8, 1.512],
  [49, 1276.4, -1296.6, 0.725],
  [49, 1287, -1308.5, 0.725],
  [83, -355.3, 271.9, 1.224],
  [83, -360.5, 261.3, 1.226],
  [83, -345.5, 255.9, 1.226],
  [108, -327.7, 45.4, -1.916],
  [108, -348.4, 52.8, -1.916],
  [108, -322, 43.3, -1.916],
  [110, 442.7, 183.6, 1.25],
  [110, 443.6, 205.1, -1.921],
  [110, 428.6, 210.6, -1.921],
  [127, 99, 222.1, 2.791],
  [127, 102.8, 232.3, 2.791],
  [144, 1146.2, -1872.5, 2.036],
  [144, 1160.5, -1865.4, 2.036],
  [159, 1673.4, -2364.5, -1.133],
  [159, 1678.9, -2362, -1.133],
  [153, 1676.6, -2453, -1.073],
  [153, 1666.1, -2458.8, -1.073],
  [39, -618.3, 320.3, 1.229],
  [39, -612.6, 318.3, 1.229],
  [41, -810.8, 4.6, 1.22],
  [41, -795.8, -0.9, 1.22],
  [41, -784.6, -5, 1.22],
  [44, -24.2, -117.4, 2.802],
  [46, 69.4, 256.9, -1.915],
  [46, 58.1, 261, -1.915],
  [80, 483, 140.4, -1.919],
  [80, 479.6, 150.6, 1.228],
  [95, 1728.9, -1438.7, 2.313],
  [102, 40.6, -167.8, -0.348],
  [102, 32.1, -136.1, -0.349],
  [104, -684.5, 174.5, -1.913],
  [104, -675.1, 183, -1.915],
  [107, -491.7, 117.2, -1.915],
  [107, -497.4, 119.2, -1.915],
  [123, -696.3, 178.7, -1.913],
  [123, -711.3, 184, -1.913],
  [123, -717, 186.1, -1.913],
  [124, -408.8, 87.4, -1.915],
  [124, -403.1, 85.4, -1.915],
  [128, 165.3, 222.5, -1.915],
  [128, 150.3, 227.9, -1.915],
  [128, 144.6, 230, -1.915],
  [130, -21.1, 464, 1.226],
  [130, -6, 458.6, 1.226],
  [130, -0.3, 456.6, 1.226],
  [142, -5971.3, 2831, -0.792],
  [142, -5982.7, 2819.8, -0.792],
  [143, 1532.9, -2262.9, -2.698],
  [143, 1526, -2248.5, -2.698],
  [145, 1668.4, -2035.2, -1.123],
  [145, 1654, -2042.1, -1.123],
  [146, 1578.5, -1665.6, 2.084],
  [146, 1592.4, -1657.7, 2.084],
  [151, 1522, -1292.5, -2.42],
  [151, 1511.4, -1280.5, -2.42],
  [156, 1307.8, 1592.3, 2.591],
  [156, 1316.1, 1606, 2.591],
  // Angi's two banks of nose-in spaces leave the retail entrance clear.
  [86, 1597.9, -1552.8, -0.17],
  [86, 1600.9, -1552.6, 2.972],
  [86, 1604, -1552.4, -0.17],
  [86, 1607, -1552.1, -0.17],
  [86, 1613, -1551.7, 2.972],
  [86, 1616, -1551.5, -0.17],
  [86, 1619, -1551.3, -0.17],
  [86, 1622, -1551.1, 2.972],
  // Parallel bays along the service lanes outside the towers.
  [132, -392.8, 636.2, 1.226],
  [132, -387.2, 634.2, 1.226],
  [132, -381.5, 632.2, 1.226],
  [132, -364.6, 626.1, 1.226],
  [146, 1584.7, -1652.6, -0.739],
  [146, 1576.6, -1661.5, -0.739],
  [100, 269.8, 96, 1.226],
  [100, 286.7, 89.9, 1.226],
  [100, 292.4, 87.8, 1.226],
  [100, 298, 85.8, 1.226],
  [127, 108.8, 239.8, 1.229],
  [127, 120.1, 235.8, 1.229],
  [80, 437.6, 122.8, 0.341],
  [80, 439.6, 117.1, 0.341],
  [80, 441.6, 111.5, 0.341],
].map(([landmark, x, z, angle], i) => ({
  x,
  z,
  angle,
  landmark,
  curb: true,
  style: i % 5 === 2 ? 1 : 0,
  color: paintColors[(landmark + i * 3) % paintColors.length],
}))
// Bucket the full vehicle envelope with room for the player's radius.
// Checking for a collision should never scan every curb in the city.
const curbIndex = new Map()
for (const bay of curbBays) {
  for (let i = Math.floor((bay.x - 5) / 64); i <= Math.floor((bay.x + 5) / 64); i++)
    for (let j = Math.floor((bay.z - 5) / 64); j <= Math.floor((bay.z + 5) / 64); j++) {
      const key = i * 10000 + j
      if (!curbIndex.has(key)) curbIndex.set(key, [])
      curbIndex.get(key).push(bay)
    }
}
function curbOccupied(x, z, radius) {
  const local = curbIndex.get(entranceBucket(x, z))
  if (local) for (const bay of local) if (inBay(x, z, radius, bay, 1, 2.25)) return true
  return false
}
// Approximate the occupied rows behind the Carrera Roma fence. The
// mapped service lanes and building entrances must remain passable.
const romaBays = []
for (let j = 0; j < 31; j++) {
  const x = 396 + 3.12 * j,
    z = 1131.5 + 0.037 * (x - 395)
  const rd = roadAt(x, z)
  if (j % 5 === 2 || j % 7 === 1 || rd.d < rd.w * 0.5 + 2.65 || blocked(x, z, 2.4)) continue
  romaBays.push({ x, z, angle: 0.04 + (j % 2) * Math.PI, color: paintColors[j % 8], style: j % 3 })
}
const fixedBays = chapelBays.concat(frontBays, palmarBays, airportBays, curbBays, romaBays)
function parkedCars(areas, ox, oz, size) {
  const result = fixedBays.filter((b) => b.x >= ox && b.x < ox + size && b.z >= oz && b.z < oz + size)
  for (const area of areas) {
    if (area[0] !== 3) continue
    for (const bay of parkingBays(area)) {
      if (bay.x >= ox && bay.z >= oz && bay.x < ox + size && bay.z < oz + size) result.push(bay)
    }
  }
  return result
}
function inBay(x, z, radius, b, s, l) {
  const dx = x - b.x,
    dz = z - b.z,
    c = cos(b.angle),
    sn = sin(b.angle)
  return Math.abs(c * dx + sn * dz) < s + radius && Math.abs(c * dz - sn * dx) < l + radius
}
function parkedAt(x, z, radius) {
  if (
    Math.abs(x - trafficPost.x) < 5 &&
    Math.abs(z - trafficPost.z) < 5 &&
    trafficPost.active &&
    inBay(x, z, radius, trafficPost, 1, 2.58)
  )
    return true
  if (
    Math.abs(x - altaPatrol.x) < 5 &&
    Math.abs(z - altaPatrol.z) < 5 &&
    inBay(x, z, radius, altaPatrol, 1, 2.58)
  )
    return true
  if (curbOccupied(x, z, radius)) return true
  if (x > 390 && x < 497 && z > 1126 && z < 1141)
    for (const bay of romaBays) if (inBay(x, z, radius, bay, 1, 2.35)) return true
  if (Math.abs(x + 3254) < 18 && Math.abs(z - 1069) < 12)
    for (const bay of airportBays) if (inBay(x, z, radius, bay, 1, 2.25)) return true
  if (palmarApron(x, z))
    for (const bay of palmarBays) if (inBay(x, z, radius, bay, 1, 2.2)) return true
  if (Math.abs(x + 1872) < 15 && Math.abs(z - 876) < 10)
    for (const bus of terminalBuses) if (inBay(x, z, radius, bus, 1.29, 4.95)) return true
  if (Math.abs(x + 1336) < 35 && Math.abs(z - 468) < 24)
    for (const b of frontBays) if (inBay(x, z, radius, b, 1, b.style === 2 ? 2.52 : 2.2)) return true
  if (x > 1938 && x < 1994 && z > -423 && z < -372) {
    for (const b of chapelBays) {
      const u = x - b.x,
        v = z - b.z
      if (Math.abs(u + v) * courtAxis < 1 + radius && Math.abs(u - v) * courtAxis < 2.2 + radius)
        return true
    }
  }
  for (const area of cell(x, z)[2]) {
    if (area[0] !== 3 || !touches(x, z, area.b, radius)) continue
    for (const bay of parkingBays(area)) {
      if (Math.abs(x - bay.x) > 4 || Math.abs(z - bay.z) > 4) continue
      if (inBay(x, z, radius, bay, 1, 2.2)) return true
    }
  }
  return false
}

;
// Forecourts follow the street-facing edge of each mapped building. Use the
// same metre frame for mesh generation, vehicle parking and collision.
const facilityCourts = new Map()
const forecourtBuckets = new Map()
function indexForecourt(id, x, z, yaw, width, length, walls, bays = []) {
  const c = cos(yaw),
    s = sin(yaw)
  const court = { id, x, z, yaw, width, length, c, s, walls, bays: [] }
  facilityCourts.set(id, court)
  // A side wing can project beyond the cleared forecourt. Include its
  // entire frontage in the collision bounds without clearing more trees.
  court.wallReach = walls.reduce((reach, [u, , w]) => Math.max(reach, Math.abs(u) + w), width)
  const extent = Math.ceil(hyp(court.wallReach, length)) + 5
  for (let i = Math.floor((x - extent) / 64); i <= Math.floor((x + extent) / 64); i++) {
    for (let j = Math.floor((z - extent) / 64); j <= Math.floor((z + extent) / 64); j++) {
      const key = 10000 * i + j
      if (!forecourtBuckets.has(key)) forecourtBuckets.set(key, [])
      forecourtBuckets.get(key).push(court)
    }
  }
  for (const [u, v, angle, color] of bays) {
    const bay = { x: x + u * c + v * s, z: z + v * c - u * s, angle: angle - yaw, color }
    court.bays.push(bay)
    fixedBays.push(bay)
  }
}
// Wall rectangles are [centre x, centre z, half width, half depth].
// Parking angles are relative to the facade, as seen from above.
indexForecourt(4, 6607.5, -1037.35, 2.929, 19, 13, [
  [0, 1.49, 19, 1.51],
  [-11.2, 8.9, 7.8, 0.19],
  [13.5, 8.9, 5.5, 0.19],
  [-5, 6, 0.2, 2.7],
  [8, 6, 0.2, 2.7],
])
indexForecourt(
  15,
  979,
  -2258.8,
  -0.462,
  25,
  13,
  [
    [0, 0.58, 24.5, 0.59],
    [-18, 5.1, 4.1, 1.3],
  ],
  [
    [5.8, 7.9, 0.26, 0xd3d3d5],
    [9.4, 7.9, 0.26, 0x7c2b37],
    [13, 7.9, 0.26, 0x403d3e],
  ]
)
indexForecourt(
  63,
  12,
  1752,
  0,
  27,
  27,
  [
    [0, 1.03, 17.9, 1.1],
    [-3, 5.3, 12.6, 2.9],
    [20.7, -2.6, 2.75, 5],
  ],
  [
    [-15, 14, -1.48, 0xe2e4e4],
    [-8, 14, -1.48, 0x91352a],
    [17, 10, -1.48, 0xe9e8e0],
  ]
)
indexForecourt(
  76,
  4583,
  -2158,
  -2.626,
  29,
  30,
  [
    [0, 1.3, 26, 2],
    [-14, 8.5, 9, 5.31],
    [-5.03, 13.12, 0.48, 0.49],
    [6.1, 13.12, 0.48, 0.49],
  ],
  [
    [8.2, 13, 0.08, 0xc8c3bf],
    [18.1, 11.9, 1.53, 0xe3e4e8],
  ]
)
indexForecourt(
  77,
  944,
  -2199,
  1.113,
  23,
  23,
  [
    [0, 1.5, 18, 1.52],
    [0, 12, 6.95, 2.27],
  ],
  [
    [7.2, 18, 0.15, 0xe0e4e0],
    [10.3, 18, 0.15, 0xafaead],
    [-12, 18, -0.12, 0x45404c],
  ]
)
indexForecourt(
  78,
  2035.7,
  -2204.5,
  2.456,
  15,
  29,
  [
    [0, 0.57, 12.37, 0.74],
    [-10.3, 5.3, 1.45, 4.46],
    [-5, 5.3, 2, 0.77],
    [6, 5.3, 4, 0.77],
  ],
  [[4.5, 11.83, 0.09, 0xe5e6e5]]
)
indexForecourt(93, -663, 1249, -2.352, 22, 18, [
  [-5.21, 3.46, 5.8, 3.67],
  [10.38, 4.33, 1.9, 3.4],
])
indexForecourt(
  95,
  1760,
  -1475,
  -0.59,
  28,
  30,
  [
    [-5, 14.01, 19, 3.44],
    [-2, 19, 5.5, 2.45],
    [-29.92, 18.77, 7.28, 2.88],
    [-30.3, 22.06, 4.49, 1.32],
  ],
  [
    [9.3, 23, 0.06, 0x959aa1],
    [-14.02, 23, 0.065, 0x405466],
  ]
)
function facilitiesGround(x, z) {
  // The unfinished cathedral has an open fenced construction yard.
  if (Math.abs(x - 869) < 48 && Math.abs(z + 72) < 48) return true
  const courts = forecourtBuckets.get(entranceBucket(x, z))
  if (!courts) return false
  for (const f of courts) {
    const u = (x - f.x) * f.c - (z - f.z) * f.s,
      v = (x - f.x) * f.s + (z - f.z) * f.c
    if (Math.abs(u) < f.width && v > -1 && v < f.length) return true
    if (f.id === 95 && Math.abs(u) < 31 && v > 14 && v < 43.3) return true
  }
  return false
}
function facilitiesBarrier(x, z, r = 0) {
  const courts = forecourtBuckets.get(entranceBucket(x, z))
  if (!courts) return false
  for (const f of courts) {
    const u = (x - f.x) * f.c - (z - f.z) * f.s,
      v = (x - f.x) * f.s + (z - f.z) * f.c
    if (Math.abs(u) > f.wallReach + 4 || v < -10 || v > f.length + 4) continue
    for (const [a, b, w, l] of f.walls)
      if (Math.abs(u - a) < w + r && Math.abs(v - b) < l + r) return true
    for (const bay of f.bays) if (inBay(x, z, r, bay, 1, 2.2)) return true
  }
  return false
}
function buildFacilities({ site }) {
  const ivory = 0xf3f2ec,
    stone = 0xc9bbac,
    iron = 0x51525b,
    blueGlass = 0x465a63
  const entrance = (id) => {
    const { x, z, yaw } = facilityCourts.get(id)
    return site(id, x, z, yaw, id === 76 ? 73 : 64)
  }
  function flagpole({ d, bar }, x, z, h) {
    d.pole(x, 0, z, 0.05, h, 0xb8b4a6)
    d.pole(x, 0, z, 0.12, 0.75, iron)
    bar([x, h, z], [x + 0.02, h + 0.25, z], 0.11, 0xc3944d)
  }
  function stains({ d }, w, h, z, n, color) {
    for (let i = 0; i < n; i++) {
      const x = w * sin(i * 19.0076) * 0.49,
        dh = 0.035 + 0.22 * (1 + sin(i * 46.9)),
        dx = 0.015 + 0.037 * (1 + cos(i * 72))
      const top = h - 0.13 * (1 + cos(i * 11.32))
      d.quad(
        [x - dx, top, z],
        [x + dx, top, z],
        [x + dx * 0.49, top - 0.82 * dh, z],
        [x - 0.61 * dx, top - dh, z],
        color
      )
    }
  }
  // Ecomuseo. The diagonal grass seams in the apron meet at the walkway
  // through the break in the two low concrete walls.
  {
    const m = entrance(4)
    const { d, box, face, windows, flat, bar, label, band, surface } = m
    flat(0, 7, 37.5, 14, 0.045, 0xb8a588)
    surface.floor('concrete', 0, 7, 37.5, 14, 0.079, 7.8, 3.4, 0xcebda6)
    for (let i = -18; i <= 17; i++) {
      const x = i * 1.03
      if (x < -4 || x > 7)
        surface.wall(
          'grass',
          x,
          9.41 + 0.15 * sin(i),
          1.08,
          0.069,
          0.21 + 0.07 * cos(i * 4),
          1,
          1,
          0xb3ab8a
        )
      const u = x - 0.38
      d.tri([u, 0.092, 9.4], [u + 0.42, 0.092, 9.63], [u + 0.39, 0.092, 9.4], 0x978962)
    }
    for (let i = 0; i < 9; i++) {
      const x = -15 + i * 3.4
      bar([x - 2.7, 0.083, 8.57], [x + 2.6, 0.083, 13.89], 0.051, 0x7f8351)
    }
    box(0, 1.5, 38.2, 3, 0, 9.22, 0xbf4d40)
    box(0, 1.54, 38.2, 3.02, 9.21, 10.42, 0xc2bbab)
    box(0, -5.01, 20.3, 10.07, 10, 12.51, 0xb4b1a8)
    surface.wall('concrete', 0, 3.013, 38.18, 0.04, 9.21, 8.2, 2.26, 0xd04a45)
    surface.wall('concrete', 0, 3.057, 38.18, 9.225, 10.42, 7, 0.46, 0xc8c6c0)
    surface.wall('concrete', 0, 0.031, 20.3, 10.48, 12.51, 5.1, 0.61, 0xd3d0c7)
    surface.wall('concrete', 15, -10.762, 5.2, 10.38, 18, 1.4, 1.66, 0xcac8bf)
    for (let x = -18; x <= 18; x += 2.22) face(x, 3.022, 0.028, 0.05, 9.22, 0x9a594e)
    face(1.36, 0.04, 10.4, 10.42, 11.66, 0x635e50)
    stains(m, 37.5, 10.41, 3.061, 114, 0xa69e8f)
    box(15, -14, 5.2, 6.41, 0, 18, 0xb5b0a1)
    for (let i = 0; i < 3; i++) d.pole(12.91 + 2.1 * i, 18, -14, 0.045, 3.3, iron)
    for (let i = 0; i < 5; i++)
      box(15, -10.77, 5.2, 0.22, 10.3 + i * 1.28, 10.34 + i * 1.28, 0x807665)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.23
      face(x, 3.017, 0.038, 0, 9.21, 0x9c5546)
      face(x, 3.065, 0.04, 9.25, 10.41, 0x938978)
    }
    for (const y of [2.84, 5.49]) face(0, 3.02, 38.2, y, y + 0.044, 0x92463d)
    face(1.64, 3.051, 16.78, 0.04, 3.48, 0x222526)
    face(1.64, 3.059, 3.04, 3.36, 8.51, 0x191b20)
    windows(1.64, 3.083, 8.5, 0.09, 3.28, 0x22252d, 7, 1)
    box(1.64, 3.42, 17.07, 1.52, 3.48, 3.72, 0x8f8579)
    for (const s of [-1, 1]) {
      windows(1.64 + 6.99 * s, 3.09, 2.46, 0, 3.47, 0x4a5556, 13, 16)
      const x = 1.64 + 1.88 * s
      box(x, 3.31, 1.63, 0.15, 3.7, 9.84, ivory)
      face(x, 3.4, 1.45, 4.03, 4.15, 0xb6ac9e)
      // Two different exhibition banners hang from the roof truss.
      if (s === 1) {
        for (let k = -1; k <= 1; k++)
          for (let j = 0; j < 4; j++) {
            const y = 5.52 + j * 0.75 + k * 0.4,
              u = x + k * 0.422
            d.quad(
              [u - 0.256, y, 3.42],
              [u, y + 0.34, 3.42],
              [u + 0.256, y, 3.42],
              [u, y - 0.34, 3.42],
              [0x9b403a, 0x242c31, 0x806d5a, 0x5a7492][(k + j + 1) % 4]
            )
          }
      } else {
        face(x, 3.417, 1.52, 9.18, 9.83, 0xa1252c)
        for (let j = 0; j < 5; j++) {
          const u = x - 0.586 + 0.291 * j
          face(u, 3.42, 0.274, 7.61, 8.58, j % 2 ? 0x252731 : 0x686067)
          face(u, 3.421, 0.126, 7.79, 8.36, 0xd3b99b)
          face(u, 3.423, 0.267, 5.48, 6.87, [0xc29159, 0x989264, 0x96647b, 0x8e6138, 0xb2b843][j])
        }
      }
      for (const y of [4.38, 4.58, 4.77, 4.92]) face(x, 3.421, 1.14, y, y + 0.039, 0x686865)
      const pane = 1.64 + 4.04 * s
      surface.wall('grill', 1.64 + s * 6.98, 3.164, 2.48, 0.08, 3.37, 1.67, 1.76, 0x787878)
      box(pane, 3.181, 0.117, 0.14, 0.051, 3.46, 0x505052)
      box(1.64 + s * 1.61, 3.211, 0.088, 0.21, 0.063, 3.49, 0x303434)
      box(1.64 + s * 1.61, 3.347, 0.036, 0.06, 0.81, 1.76, iron)
      surface.wall(
        'concrete',
        s < 0 ? -11.2 : 13.5,
        9.118,
        s < 0 ? 15.6 : 11,
        0.081,
        1.28,
        3.4,
        0.32,
        0xd7cfc5
      )
      box(1.5 + s * 6.5, 5.92, 0.32, 5.74, 0, 1.03, stone)
      for (let j = 0; j < 3; j++)
        bar(
          [1.64 + s * (2.28 + j * 2), 9.94, 0.02],
          [1.64 + s * (2.28 + j * 2), 10.08, 3.92],
          0.043,
          iron
        )
    }
    for (let k = 0; k < 6; k++)
      bar([-4.65, 9.96 + k * 0.022, k * 0.76], [7.92, 9.96 + k * 0.022, k * 0.76], 0.034, iron)
    for (let k = 0; k < 5; k++) box(1.5, 7.93 + k * 0.39, 12.6, 0.4, 0.03, 0.43 - 0.07 * k, 0xb8b0a3)
    for (const x of [-11.2, 13.5]) box(x, 8.9, x < 0 ? 15.6 : 11, 0.4, 0.05, 1.29, 0xc0b8a9)
    label('ECOMUSEO  DEL  CARONÍ', -11.7, 0.78, 9.14, 12.5, 1.11, null, '#695f50', '500')
    for (let i = 0; i < 32; i++) {
      const p = (j) => [
        -4.84 + (0.15 + j * 0.019) * cos(j * 0.62),
        0.75 + (0.05 + j * 0.012) * sin(j * 0.62),
        9.135,
      ]
      bar(p(i), p(i + 1), 0.035, 0x706452)
    }
    for (let i = -2; i <= 2; i++) {
      const x = 1.56 + i * 2.49
      d.pole(x, 0.09, 10.71, 0.35, 0.47, 0xb7ac9b)
      band(x, 10.71, 0.362, 0.19, 0.364, 0.3, 0xb7ac9b, 12)
      face(x, 11.072, 0.35, 0.218, 0.37, 0x3e3831)
      band(x, 10.71, 0.362, 0.49, 0.374, 0.53, 0xaca696, 12)
      band(x, 10.71, 0.37, 0.54, 0, 0.59, stone, 12)
    }
  }
  // Centro Cívico. Keep the open gallery visible from below its
  // cantilevered upper floors. Most of the shutters in the reference are down.
  {
    const m = entrance(15)
    const { d, box, windows, flat, bar, label, face, surface } = m
    const plaster = 0xd7bf95,
      steel = 0x736e5e
    flat(-6.3, 16.4, 53.5, 32.74, 0.069, 0x857769)
    for (let i = -4; i < 3; i++) flat(-0.72 + i * 3.59, 8.56, 0.078, 4.89, 0.096, 0xc0ae8d)
    flat(-1.3, 3.48, 44, 6.96, 0.107, 0xb8ab97)
    surface.floor('concrete', -6.3, 16.4, 53.5, 32.74, 0.101, 5.8, 3.31, 0xa79682)
    surface.floor('pavers', -1.3, 3.48, 44, 6.96, 0.116, 13, 2, 0xd0c3b2)
    for (let i = -8; i < 8; i++) {
      const x = -9 + 0.56 * i,
        z = 8.7 + sin(i * 6.4) * 0.7
      d.quad(
        [x - 0.68, 0.113, z - 0.44],
        [x + 0.84, 0.113, z - 0.39],
        [x + 0.61, 0.113, z + 0.27],
        [x - 0.33, 0.113, z + 0.19 + cos(i) * 0.33],
        0x625441
      )
    }
    for (let i = -5; i <= 4; i++) flat(0.43 + 3.56 * i, 13.81, 0.121, 1.2, 0.128, 0xdac399)
    surface.wall('concrete', 0, 4.314, 50, 6.89, 7.38, 9, 0.22, 0xc5ad87)
    box(0, 1.89, 49, 4.77, 3.06, 3.48, 0x968061, 0xd1bd92)
    box(0, 4.08, 49, 0.31, 3.26, 3.74, 0xb2a483)
    box(0, 2, 50, 4.6, 6.87, 7.37, plaster)
    box(0, 0.52, 49, 1.25, 0, 3.05, 0x504737)
    windows(0, 0.68, 49, 3.48, 6.97, 0x2d3541, 22, 1)
    for (let i = 0; i < 10; i++) {
      const x = -20.7 + i * 4.6
      if (i !== 3 && i !== 8) {
        face(x, 1.16, 4.42, 0.12, 2.75, i % 3 === 0 ? 0xb9b6a3 : 0xa89887)
        surface.wall('shutter', x, 1.18, 4.29, 0.143, 2.72, 1, 1, i % 3 === 0 ? 0xe9e0d1 : 0xb8a796)
        box(x, 1.21, 4.33, 0.069, 0.14, 0.19, 0x615348)
      } else {
        windows(x, 1.17, 4.35, 0.16, 2.91, 0x363e3b, 4, 2)
      }
      surface.wall('grill', x, 0.916, 4.46, 3.78, 5.93, 1.75, 1.21, 0x938b78)
      for (const level of [2.91, 6.81]) {
        box(x, 2.76, 0.51, 0.32, level - 0.04, level, 0x332e22)
        box(x, 2.76, 0.31, 0.14, level - 0.067, level - 0.036, 0xbba87a)
      }
      face(x, 0.79, 4.52, 5.91, 6.89, [0x743a28, 0x304760, 0x43412a][i % 3])
      for (let k = 0; k < 17; k++) {
        const u = x - 2.13 + 0.267 * k
        bar([u, 3.54, 0.86], [u, 5.94, 0.86], 0.018, 0xa19478)
        if (i !== 1) bar([u, 3.61, 4.19], [u, 4.55, 4.19], 0.017, 0x61594a)
      }
      for (let k = 0; k < 7; k++) face(x, 0.88, 4.46, 3.78 + k * 0.325, 3.81 + k * 0.325, 0x7d7064)
      if (i !== 1) box(x, 4.19, 4.6, 0.09, 4.53, 4.6, steel)
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 4.6
      box(x, 3.89, 0.23, 0.31, 0.09, 6.88, plaster)
      box(x, 3.89, 0.27, 0.34, 0.09, 0.55, 0xb5a665)
      box(x, 1.18, 0.19, 0.26, 0.09, 3.08, 0xc3b064)
    }
    for (const x of [-15.57, 16.9]) {
      box(x, 1.94, 18.16, 4.5, 7.37, 10.79, 0xdac6a0)
      surface.wall('concrete', x, 4.205, 18.1, 7.38, 10.76, 4.9, 0.91, 0xdfc9aa)
      surface.wall('concrete', x, 4.351, 18.27, 10.46, 10.87, 6.22, 0.25, 0xa99373)
      for (const h of [7.79, 9.79, 10.38]) face(x, 4.24, 18.11, h, h + 0.023, 0x8a775b)
      for (const k of [-1, 1]) {
        const u = x + k * 7.06
        bar([u, 7.4, 4.24], [u, 10.47, 4.24], 0.034, 0x574f42)
      }
      for (let k = -1; k <= 1; k++) {
        const u = x + k * 5.49
        windows(u, 4.212, 4.77, 8.03, 10.04, 0x3a3530, 3, 1)
        if (k === 0)
          for (let j = -8; j <= 8; j++)
            bar([u + j * 0.28, 8.05, 4.28], [u + j * 0.28, 10.02, 4.28], 0.021, steel)
        box(u - 2.68, 4.2, 0.043, 0.05, 7.38, 10.78, 0x806f5e)
      }
      box(x, 4.24, 18.3, 0.19, 10.44, 10.85, 0xb1a07d)
    }
    for (let i = 0; i < 19; i++)
      box(-22 + i * 0.31, 5.3, 0.325, 2.21, 0, 0.183 * (i + 1), 0xa39277, 0xcdbb97)
    for (const z of [4.3, 6.29]) {
      bar([-22, 1.18, z], [-16.44, 4.54, z], 0.046, steel)
      for (let i = 0; i < 19; i++)
        bar([-22 + i * 0.31, 0.18 + i * 0.183, z], [-22 + i * 0.31, 1.18 + i * 0.183, z], 0.02, steel)
    }
    for (let i = 0; i < 18; i++) {
      const x = -21.98 + i * 0.31
      surface.wall('rubble', x, 6.437, 0.315, 0.02, 0.176 * (i + 1), 0.17, 0.094 * (i + 1), 0xc6b599)
    }
    for (const x of [-13.71, -4.44, 9.37, 18.61]) {
      d.pole(x, 0, 4.14, 0.042, 6.93, 0x736244)
      for (const y of [1.38, 4.96]) bar([x - 0.15, y, 4.168], [x + 0.13, y, 4.168], 0.038, iron)
      box(x, 4.21, 0.39, 0.11, 3.07, 3.47, 0x6c5743)
      box(x, 4.26, 0.32, 0.054, 3.15, 3.33, 0x564d44)
    }
    surface.wall('concrete', 4, 4.793, 12, 3.12, 4.51, 3, 0.57, 0xd5c6aa)
    box(-15.17, 5.31, 2.35, 2.21, 3.05, 3.47, plaster)
    box(4, 4.42, 12, 0.73, 3.1, 4.51, 0xbcb398)
    stains(m, 48, 7.36, 4.31, 56, 0xb29c7b)
    stains(m, 48, 3.68, 4.247, 44, 0x8a7d69)
    label('ARTESANÍAS', -16.1, 6.41, 0.91, 4.19, 0.78, null, '#dbc895', '500')
    label('CENTRO CÍVICO', 4, 3.86, 4.805, 8.26, 0.94, null, '#504836', '500')
  }
  // UNEXPO, Conjunto Vicerrectorado. Two screens of brick fins between
  // the open ground floor and the recessed upper gallery.
  {
    const m = entrance(63)
    const { d, box, windows, flat, tree, bar, label, face, surface } = m
    const concrete = 0xd0c8bc
    flat(-2, 10, 47, 20, 0.092, 0xa9a293)
    flat(-2, 17, 47, 6, 0.102, 0x80786a)
    surface.floor('soil', 0, 23.11, 47, 5.81, 0.061, 11.7, 1.31, 0xc0b288)
    surface.floor('concrete', -2, 17, 47, 5.87, 0.116, 4, 1.2, 0x857b72)
    flat(-2, 19.46, 47, 0.11, 0.128, 0xc29e53)
    box(0, 1.6, 36.1, 3.18, 4.36, 5.4, concrete)
    box(0, 1.48, 36.05, 3, 0, 4.36, 0x232628)
    windows(0, 3.01, 34.4, 0.09, 4.32, 0x2f3237, 18, 1)
    surface.wall('concrete', 0, 4.456, 36, 4.31, 5.36, 7, 0.38, 0xded9d1)
    surface.wall('concrete', 0, 4.129, 36.49, 15.49, 16.06, 8, 0.39, 0xaba8a1)
    for (let i = -3; i <= 3; i++) box(i * 5.83, 4.03, 0.5, 0.58, 0, 4.38, 0xb8ab9a)
    box(0, 3.64, 36, 1.6, 4.29, 5.37, concrete)
    for (let i = 0; i < 13; i++)
      box(-2, 4.16 + 0.351 * i, 29, 0.352, 0, 1.59 - 0.118 * i, 0x8d8377, 0xb4a893)
    for (const x of [-11.9, 5.11]) {
      for (let i = 0; i < 4; i++) d.pole(x, 0.48 + i * 0.38, 8.4 - 1.34 * i, 0.029, 1.09, iron)
      bar([x, 1.56, 8.4], [x, 2.71, 4.35], 0.039, iron)
    }
    for (const y of [5.42, 9.04]) {
      face(0, 1.41, 35.77, y, y + 3.62, 0x974f34)
      windows(0, 1.46, 35.4, y + 0.6, y + 3.57, 0x34393b, 34, 1)
      for (let k = -16; k <= 16; k++) {
        const x = k * 1.074
        box(x, 2.16, 0.224, 1.52, y, y + 3.62, 0xbc6640, 0xd79355)
        surface.wall('brick', x, 2.943, 0.228, y, y + 3.49, 0.16, 1.43, 0xf5b78a)
        for (const sign of [-1, 1]) {
          const p = (v, h) => [x + sign * 0.129, h, v]
          surface(
            'brick',
            [p(1.5, y), p(2.91, y), p(2.91, y + 3.52), p(1.5, y + 3.52)],
            0.62,
            1.47,
            0xad775c
          )
        }
      }
      box(0, 2.19, 36.07, 2.24, y + 3.45, y + 3.74, concrete)
    }
    windows(0, 1.55, 36, 12.81, 15.57, 0x505760, 31, 2)
    for (let k = -3; k <= 3; k++) box(k * 5.84, 2.48, 0.4, 2.29, 12.79, 16.1, concrete)
    box(0, 1.85, 36.52, 4.51, 15.43, 16.06, 0xa5a399)
    box(0, 3.05, 36.52, 0.48, 12.68, 13.18, 0xaba49a)
    for (let k = -49; k <= 49; k++) bar([k * 0.36, 13.18, 3.29], [k * 0.36, 13.97, 3.29], 0.016, iron)
    bar([-17.67, 13.97, 3.29], [17.67, 13.97, 3.29], 0.041, iron)
    box(20.7, -2.77, 5.5, 11.7, 0, 16.39, 0x959088)
    for (let j = 0; j < 4; j++)
      windows(20.7, 3.13, 4.9, 0.4 + j * 4.03, 3.58 + j * 4.03, 0x4a5357, 3, 1)
    for (const x of [18.2, 23.2]) box(x, 3.18, 0.26, 0.62, 0, 16.63, 0xc4b6aa)
    for (let k = 0; k < 4; k++) d.pole(19.16 + k, 16.35, -2.15, 0.043, 3.67 + sin(k * 4.2), iron)
    for (let k = -10; k <= 10; k++) d.pole(k * 1.51, 15.79, 3.84, 0.027, 0.964, iron)
    bar([-15.62, 16.06, 3.89], [15.62, 16.06, 3.89], 0.034, iron)
    for (let j = 0; j < 8; j++) {
      const x = 20.63 + 0.54 * (j % 2)
      bar([x, 16.43 + j * 0.42, -1.98], [41.8 - x, 16.85 + j * 0.42, -1.98], 0.029, iron)
    }
    for (const x of [19.42, 21.94])
      for (const y of [17.3, 18.42, 19.17]) box(x, -1.86, 0.126, 0.164, y, y + 0.41, 0xb9bbbe)
    for (let i = 0; i < 16; i++)
      m.scrub(-17.18 + 2.2 * i, 8.73, 0.31 + 0.18 * sin(i * 6.98), 0x708755)
    label(
      'CONJUNTO VICERRECTORADO PUERTO ORDAZ',
      0,
      16.38,
      4.06,
      31.7,
      1.55,
      null,
      '#285a77',
      'bold italic'
    )
    label('ADMINISTRATIVO', 0, 4.83, 4.473, 9.7, 1.05, null, '#315976', 'bold italic')
    flagpole(m, -7, 10.51, 17)
    tree(12, 10.7, 3.5, true)
    for (const x of [-26, 22, 27]) tree(x, 26, 13, x === 22)
    stains(m, 35, 16, 4.129, 90, 0x978e80)
  }
  // Venetur. Long repetitive room wing behind the entrance pavilion.
  // The frame of the two-storey glass corner continues around its return.
  {
    const m = entrance(76)
    const { d, tree, box, windows, bar, flat, face, surface } = m
    // The driveway light and the cable running above the planted island.
    d.pole(9.24, 0, 22.2, 0.062, 8.34, 0x524d45)
    d.pole(9.24, 8.24, 22.2, 0.19, 0.32, 0xe9b448)
    d.pole(9.24, 8.56, 22.2, 0.25, 0.091, 0x393839)
    for (let j = 0; j < 12; j++) {
      const point = (k) => [-21 + k * 2.52, 8.45 - 0.58 * sin((k * Math.PI) / 12), 22.2]
      bar(point(j), point(j + 1), 0.014, 0x504845)
    }
    d.pole(-21, 0, 22.2, 0.076, 8.65, 0x564d44)
    const marble = 0xf6f6f2,
      brick = 0xad6a4b
    box(-38, -28, 44, 14, 8.85, 23.58, marble)
    for (let j = 0; j < 4; j++) {
      const h = 9 + j * 3.47
      box(-38, -20.92, 44, 0.34, h, h + 0.2, brick)
      for (let i = 0; i < 12; i++) {
        const x = -58.15 + i * 3.5
        box(x, -20.79, 1.27, 0.4, h + 0.16, h + 3.47, brick)
        windows(x, -20.54, 1.26, h + 0.58, h + 2.93, 0x707f83, 1, 1)
      }
    }
    box(-38, -21, 44.4, 0.78, 22.92, 23.57, brick)
    flat(1, 16.6, 49, 33, 0.041, 0xcfc2ae)
    for (let k = 0; k < 11; k++) {
      const u = 10.4 + k * 1.2,
        v = 25.32 + sin(k) * 0.93
      m.scrub(u, v, 1.03 + sin(k * 42) * 0.45, k % 2 ? 0xcc7c51 : 0x817d56)
    }
    tree(8.89, 22.71, 6.53, true)
    for (const x of [7.78, 9.51, 10.61]) {
      m.scrub(x, 22.84, 1.74, 0x739c54)
      tree(x + 0.38, 22.14, 3.04, true)
    }
    for (let i = 0; i < 14; i++) {
      m.scrub(
        6.74 + i * 0.39,
        23.02 + sin(i) * 0.4,
        0.89 + 0.38 * cos(i),
        i % 2 ? 0xdf6880 : 0xd9af4b
      )
      m.scrub(
        -11.7 + i * 0.39,
        17.7 + sin(i) * 0.5,
        1.09 + 0.25 * cos(i),
        i % 2 ? 0xa7ce62 : 0xc4ce46
      )
    }
    m.band(8.43, 22.28, 1.66, 0.12, 1.69, 0.31, 0xefba3d)
    m.band(8.43, 22.28, 1.69, 0.31, 0, 0.51, 0x63813e)
    for (let k = 0; k < 8; k++)
      m.scrub(
        8.43 + 1.19 * sin(k * 0.78),
        22.28 + 1.21 * cos(k * 0.78),
        1.05,
        k % 2 ? 0xce5250 : 0xa88a41
      )
    for (let i = 0; i < 12; i++)
      m.scrub(-18 + i * 0.81, 18.3 + sin(i), 1.3 + 0.59 * cos(i * 2.91), 0x68824b)
    for (let j = -2; j < 4; j++) flat(j * 4.21, 13.32, 0.044, 26.2, 0.089, 0x92887c)
    for (let i = 0; i < 6; i++) flat(0, 3 + i * 4.25, 48, 0.047, 0.091, 0x938777)
    surface.floor('concrete', 1, 16.6, 49, 33, 0.086, 3.42, 2.8, 0xcdbfb0)
    surface.wall('concrete', 0, 3.294, 51.96, 0.09, 9.4, 8.7, 2.1, 0xfffdfa)
    for (let k = 0; k < 6; k++) {
      const x = 1.7 + k * 4
      box(x, 3.48, 0.28, 0.57, 0.11, 9.43, 0xf8f6ee)
      box(x, 4.06, 0.41, 0.39, 4.11, 4.51, 0xe7e7de)
    }
    box(10.83, 3.91, 25.28, 1.26, 4.11, 4.33, 0xe5e4e1)
    box(10.83, 3.85, 25.28, 1.18, 8.59, 8.97, 0xe2e0da)
    box(0, 1.23, 52, 4.1, 0, 9.42, marble)
    for (const x of [0, 4, 8, 12, 16, 20, 24]) {
      windows(x, 3.31, 0.99, 0.08, 3.24, blueGlass, 1, 1)
      windows(x, 3.31, 0.99, 5.38, 8.42, blueGlass, 1, 1)
    }
    box(-14, 8.43, 18, 10.62, 0, 9.23, marble)
    windows(-14, 13.78, 18, 0.2, 7.87, 0x455b60, 11, 3)
    uvQuad(
      d,
      [-4.97, 0.2, 13.75],
      [-4.97, 0.2, 3.23],
      [-4.97, 7.87, 3.23],
      [-4.97, 7.87, 13.75],
      0x4a6163,
      -768.01,
      0.01,
      -6.98,
      2.98
    )
    for (let j = 0; j < 4; j++) {
      const y = 5.26 + j * 0.64
      box(-14, 14.07, 18.93, 0.72, y, y + 0.09, 0xa2a5a2)
      box(-4.69, 8.31, 0.73, 11.79, y, y + 0.09, 0xa2a5a2)
    }
    for (let i = 0; i < 8; i++) {
      const x = -21.68 + i * 2.27
      box(x, 13.91, 0.083, 0.192, 0.12, 7.93, 0xb2b8ad)
    }
    for (const h of [3.12, 4.92, 7.62]) box(-14, 13.94, 17.96, 0.14, h, h + 0.12, 0x939e92)
    box(-9.4, 13.86, 4.22, 0.28, 0.1, 3.01, 0x172025)
    windows(-9.4, 14.02, 4.14, 0.11, 2.41, 0x36484b, 4, 1)
    box(-9.4, 14.26, 5.59, 1.23, 2.95, 3.11, 0xcdccbf)
    face(-9.4, 14.05, 0.07, 0.11, 2.94, ivory)
    for (let i = -1; i <= 1; i += 2) {
      box(-9.4 + i * 0.163, 14.132, 0.037, 0.052, 0.89, 1.46, 0xcbc7b4)
      const x = -9.4 + i * 2.92
      box(x, 14.06, 0.91, 0.07, 0.22, 2.11, iron)
      face(x, 14.11, 0.81, 0.28, 2.02, 0x173549)
      face(x, 14.115, 0.67, 1.81, 1.89, 0xe8ded2)
      face(x, 14.115, 0.52, 0.44, 0.49, 0x85afa2)
    }
    // White, panelled, flat porte-cochère with a visible underside.
    box(-2.61, 13.81, 18.12, 8.26, 4.29, 5.46, 0xeae9e3)
    flat(-2.59, 13.81, 18.02, 8.26, 4.286, 0xedeae0)
    surface.wall('concrete', -2.61, 17.951, 18.12, 4.31, 5.45, 4, 0.45, 0xfefefb)
    for (let j = 0; j < 4; j++) {
      const x = -8.06 + 3.72 * j
      box(x, 15.39, 0.31, 0.31, 4.211, 4.266, 0x696666)
      box(x, 15.39, 0.23, 0.23, 4.194, 4.212, 0xf6f5df)
    }
    for (let k = 0; k <= 10; k++) {
      const x = -11.53 + k * 1.78
      box(x, 13.8, 0.026, 8.19, 4.256, 4.29, 0x928d82)
      face(x, 17.958, 0.031, 4.31, 5.45, 0xb9b7af)
    }
    for (let k = 0; k < 5; k++) box(-2.59, 9.82 + k * 1.94, 18.04, 0.027, 4.25, 4.28, 0xa99d86)
    for (const x of [-5.03, 6.1]) {
      box(x, 13.12, 0.66, 0.71, 0.07, 4.33, marble)
      tree(x - 0.5, 13, 3.12, true)
    }
    for (const x of [-13, 3.91, 19.11]) {
      const z = x === 3.91 ? 14.55 : 19.59
      const r = x === 3.91 ? 2.38 : 5.25
      for (let k = 0; k < 15; k++) {
        const pt = (j, y) => [x + r * cos((j * TAU) / 15), y, z + 0.72 * r * sin((j * TAU) / 15)]
        d.tri(pt(k, 0.26), pt(k + 1, 0.26), [x, 0.47, z], 0x65813d)
        d.quad(pt(k, 0.082), pt(k + 1, 0.082), pt(k + 1, 0.27), pt(k, 0.27), 0xebad34)
        if (k % 2 === 0)
          tree(
            x + 0.68 * r * cos((k * TAU) / 15),
            z + 0.49 * r * sin((k * TAU) / 15),
            1.19 + 0.41 * sin(k * 2)
          )
      }
      tree(x, z, x === 3.91 ? 3.35 : 7.98, true)
      for (let j = 0; j < 8; j++) {
        const u = x + r * 0.8 * sin(j * 0.83),
          v = z + r * 0.52 * cos(j * 0.83)
        m.scrub(u, v, 0.81 + 0.31 * sin(j * 2.23), j % 2 ? 0xea727b : 0xc8cc48)
        surface.wall('blooms', u, v + 0.31, 0.96, 0.29, 0.96, 1, 1, j % 2 ? 0xff9e8f : 0xe8e084)
      }
    }
    for (let i = 0; i < 4; i++) tree(23, 12 + 3 * i, 10.5 + i * 0.69, true)
    for (let k = 0; k < 9; k++) bar([8 + k, 4.54, 4.07], [8 + k, 5.42, 4.07], 0.026, iron)
    box(12, 4.01, 9, 1.21, 4.21, 4.52, marble)
    box(12, 4.06, 8.16, 0.09, 5.4, 5.48, iron)
  }
  // Hotel Rasil. The pair of palms and low basin sit on a single island.
  {
    const m = entrance(77)
    const { box, d, windows, band, flat, tree, face, bar, surface } = m
    const cream = 0xfff1cf
    flat(0, 11.5, 44, 22.9, 0.1, 0x91877c)
    surface.floor('concrete', 0, 11.5, 44, 22.9, 0.119, 4.2, 2.3, 0x948c81)
    surface.floor('pavers', 0, 6.43, 35.7, 6, 0.141, 11, 1.8, 0xead9bc)
    box(0, 1, 36, 3, 3.8, 33.85, cream)
    surface.wall('concrete', 0, 2.519, 35.97, 4.87, 33.8, 5.11, 4.1, 0xfff2d9)
    for (const x of [-10.8, -9.2, 4.61, 6.19]) box(x, 2.75, 0.16, 0.53, 4.9, 33.8, 0xd5c5a3)
    for (const x of [-5.09, 1.1]) box(x, 2.84, 0.19, 0.69, 4.9, 33.8, 0xdfc59e)
    windows(-2, 2.57, 5.9, 4.63, 33.73, 0x526578, 4, 16)
    windows(-2, 2.64, 8, 0.22, 3.91, 0x2b302e, 5, 1)
    for (let i = 0; i < 8; i++) {
      const y = 6.4 + i * 3.42
      for (const x of [-16, -12, -8, 3, 8, 12, 16])
        windows(x, 2.58, 1.88, y, y + 1.36, 0x62696a, 2, 1)
      for (const x of [5.4, -10]) {
        box(x, 2.82, 1.62, 0.62, y - 0.99, y - 0.89, 0xb09e89)
        box(x, 2.59, 1.43, 0.19, y - 0.98, y + 1.87, 0x766d63)
        box(x, 2.94, 1.19, 0.57, y - 0.94, y - 0.14, 0xd4cdbe)
        box(x, 3.25, 0.63, 0.06, y - 0.82, y - 0.26, 0x928d80)
        for (let j = 0; j < 5; j++)
          face(x, 3.302, 0.6, y - 0.75 + 0.092 * j, y - 0.731 + 0.092 * j, 0x5b5654)
      }
    }
    box(0, 5, 35.8, 8, 3.61, 4.88, cream)
    flat(0, 5, 35.8, 8, 3.6, 0xcfc2a8)
    box(0, 9.13, 20, 2.73, 3.6, 4.87, cream)
    box(0, 10.48, 20.13, 0.15, 4.82, 4.98, 0xd8c7a5)
    for (const s of [-1, 1]) {
      box(s * 11.29, 1.68, 13.18, 2.14, 0, 3.62, 0x807260)
      windows(s * 10.67, 2.78, 10.2, 0.85, 3.53, 0x695749, 6, 1)
      for (const x of [1.9, 6.2, 13.8]) {
        box(s * x, 8.21, 0.41, 0.54, 0, 3.74, 0xbda885)
        box(s * x, 8.21, 0.64, 0.74, 0.18, 0.67, 0x776651)
      }
      tree(s * 4.27, 12, 11.04, true)
      d.pole(s * 4.27, 0.31, 12, 0.176, 6.18, 0x544336)
      for (let j = 0; j < 14; j++)
        band(s * 4.27, 12, 0.193, 0.71 + j * 0.34, 0.181, 0.779 + j * 0.34, 0x362a25, 8)
      for (let k = 0; k < 9; k++)
        surface.wall(
          'grass',
          s * (1.04 + 0.623 * k),
          10.52,
          0.95,
          4.98,
          5.26 + 0.07 * sin(k),
          1,
          1,
          0x6f814a
        )
      for (let j = 0; j < 7; j++) tree(s * (2.82 + j * 0.51), 12 + sin(j), 1.26)
      for (let j = 0; j < 5; j++) flat(s * (5.68 + j * 3.1), 18, 0.103, 5.2, 0.134, ivory)
      band(s * 4.51, 12, 2.48, 0.11, 2.45, 0.55, 0x976a46)
      band(s * 4.51, 12, 2.44, 0.55, 0, 0.55, 0x456824)
      for (let i = 0; i < 9; i++)
        bar([s * 6.1 + i * 0.12, 0.31, 13.15], [s * 6.1 + i * 0.12, 0.67, 13.15], 0.013, iron)
    }
    band(0, 12.4, 3.22, 0.12, 3.26, 0.44, 0x89633f, 24)
    band(0, 12.4, 3.21, 0.45, 0, 0.45, 0x327797, 24)
    for (let i = 0; i < 8; i++)
      bar([-9, 0.146, 16.6 + i * 0.5], [-6.21, 0.146, 17.21 + i * 0.5], 0.055, ivory)
    band(-8, 17, 0.37, 0.12, 0.47, 0.65, ivory, 10)
    tree(-8, 17, 2.22, true)
    for (let i = 0; i < 8; i++) m.scrub(-9.99 + 2.69 * i, 8.98, 0.83)
    for (let j = 0; j < 7; j++) flat(-10.34 + j * 0.36, 20.56, 0.079, 1.58, 0.151, ivory)
    for (let k = 0; k < 12; k++)
      bar(
        [1.9 * sin(0.52 * k), 0.46, 12.4 + 1.16 * cos(0.52 * k)],
        [1.78 * sin(0.52 * k), 0.71, 12.4 + 1.11 * cos(0.52 * k)],
        0.016,
        0xb3d4dd
      )
    tree(10.51, 23.11, 15.13, true)
    tree(-11.71, 20.56, 14.92, true)
  }
  // Embajador. Cladding joints, individually tilted vents and the
  // blue pedestrian stair roof are visible from opposite directions.
  {
    const { d, box, windows, face, bar, tree, label, flat, surface, scrub } = entrance(78)
    box(0, 0.45, 24.65, 1.76, 0.02, 34.6, 0x1d5b74)
    windows(0, 1.37, 24.57, 0.14, 34.57, 0x2b86a7, 19, 16)
    box(0, -7.8, 24.54, 16, 30.8, 34.6, 0x1c697c, 0xafa595)
    for (const [x, w, y, h, red] of [
      [-10.6, 3.44, 5.1, 32.04, true],
      [-4.86, 5.44, 6.82, 31.63, false],
      [2.78, 5.92, 3.22, 35.04, true],
      [9.11, 4.57, 6.82, 31.74, false],
      [12.03, 0.62, 4.48, 33.28, true],
    ]) {
      const depth = red ? 1.97 : 1.61
      box(x, 1.41, w, 2 * (depth - 1.41), y, h, red ? 0xbb4954 : 0xe0c49e)
      if (red)
        surface.wall(
          'cladding',
          x,
          depth + 0.012,
          w,
          y,
          h,
          Math.ceil(w / 1.31) * 0.25,
          5.75,
          0xe66166
        )
      else
        surface.wall('concrete', x, depth + 0.012, w, y, h, Math.ceil(w / 1.31) * 0.23, 2.7, 0xefd6b0)
      const cols = Math.ceil(w / 1.31)
      for (let i = 1; i < cols; i++)
        face(x - w / 2 + (w * i) / cols, depth + 0.035, 0.038, y, h, red ? 0x812634 : 0xd4b689)
      for (let i = 1; i < 23; i++) {
        const a = y + ((h - y) * i) / 23
        face(x, depth + 0.018, w, a, a + 0.035, red ? 0x843839 : 0xd8b584)
      }
    }
    for (let k = 0; k < 7; k++)
      for (const x of [1.03, 4.55]) {
        const y = 7.33 + k * 3.81
        face(x, 2.04, 1.11, y, y + 0.45, 0x4f2631)
        d.quad(
          [x - 0.56, y + 0.14, 2.33],
          [x + 0.56, y + 0.14, 2.33],
          [x + 0.56, y + 0.58, 2],
          [x - 0.56, y + 0.58, 2],
          0xb34349
        )
      }
    for (let j = -5; j <= 5; j++) d.pole(j * 1.66, 34.59, 0.67, 0.049, 1.94, iron)
    for (const s of [-1, 1]) bar([s * 8.51, 34.64, 1], [s * 9.4, 36.13, 1.12], 0.06, iron)
    box(0, 0.41, 18, 0.11, 35.33, 35.48, iron)
    label('embajador', 0, 36.26, 1.17, 17.4, 3.54, null, '#b3313b')
    for (let j = -1; j <= 1; j++) {
      const u = j * 8.56
      box(u, 1.11, 1.17, 0.28, 34.54, 34.73, iron)
      for (const k of [-1, 1]) bar([u + k * 0.4, 34.65, 1.11], [u, 35.29, 1.15], 0.032, iron)
    }
    box(0, 3.04, 12.56, 4.97, 3.09, 3.61, 0x283333)
    flat(0, 2.99, 12.56, 4.91, 3.076, 0x6f6258)
    for (const x of [-4.83, 4.83]) box(x, 4.92, 0.56, 0.47, 0, 3.09, stone)
    for (let i = -3; i < 6; i++) {
      if (i === 0 || i === 1) continue
      const x = i * 1.95
      box(x, 5.3, 1.87, 1.35, 0.05, 0.57, 0x504637)
      scrub(x, 5.38, 2.17, 0x607644)
      scrub(x + 0.76, 5.72, 2.02, 0x899f55)
    }
    for (let i = 0; i < 23; i++) {
      const z = 1.92 + i * 0.342,
        h = 4.26 - 0.177 * i
      box(-10.41, z, 2.28, 0.35, 0, h, stone)
      for (const s of [-1, 1]) d.pole(-10.41 + s * 1.13, h, z, 0.035, 1.04, iron)
    }
    for (let i = 0; i < 10; i++) {
      const p = (j, z) => [
        -10.41 + 1.41 * cos((j * Math.PI) / 10),
        6.49 + 0.97 * sin((j * Math.PI) / 10) - 0.51 * (z - 1.64),
        z,
      ]
      d.quad(p(i, 1.64), p(i + 1, 1.64), p(i + 1, 9.86), p(i, 9.86), 0x547897)
      bar(p(i, 9.9), p(i + 1, 9.9), 0.061, stone)
    }
    for (const side of [-1, 1]) {
      bar([-10.41 + side * 1.13, 5.32, 1.92], [-10.41 + side * 1.13, 1.36, 9.61], 0.055, iron)
      for (let j = 0; j < 4; j++) {
        const z = 1.91 + j * 2.54,
          h = 6.49 - 0.51 * (z - 1.64)
        bar([-10.41 + side * 1.29, h, z], [-10.41 + side * 1.15, h - 1.41, z], 0.037, iron)
      }
    }
    surface.floor('concrete', 0, 10, 25, 20, 0.09, 3.76, 2.62, 0x938c82)
    box(-5, 7, 0.13, 0.13, 0.08, 6.95, iron)
    for (const s of [-1, 1]) {
      box(-5 + s * 0.31, 7, 0.48, 0.36, 6.73, 7.04, iron)
      box(-5 + s * 0.31, 7.16, 0.41, 0.114, 6.82, 6.99, 0xe4dec3)
    }
    flat(0, 10, 25, 20, 0.047, 0x98897e)
    for (let k = -4; k <= 4; k++) flat(k * 2.89, 11.82, 0.08, 5.1, 0.095, 0xdbcaab)
    d.pole(7.93, 0.07, 7.1, 0.085, 4.04, ivory)
    for (let j = -1; j <= 1; j++) {
      bar([7.93, 3.38, 7.1], [7.93 + j * 0.62, 3.99, 7.1], 0.056, ivory)
      box(7.93 + j * 0.62, 7.1, 0.36, 0.36, 3.97, 4.26, ivory)
    }
  }
  // The exposed masonry annex next to the Embajador occupies footprint
  // 24778. Its long axis runs from the service entrance to the street.
  {
    const [x, z, u, v, p, q, r, t] = city.blocks[24778][2]
    const w = hyp(p - u, q - v),
      l = hyp(u - x, v - z)
    const { d, box, bar, surface, windows } = site(
      78,
      (x + p) / 2,
      (z + q) / 2,
      atan2(u - x, v - z),
      36
    )
    const brick = 0x9d5943,
      stone = 0xc7bdab
    const edge = l / 2,
      side = w / 2
    box(0, 0, w, l, 0, 3.9, stone)
    box(0, -0.23, w - 0.51, l - 0.84, 3.9, 8.2, brick)
    box(0, -0.18, w - 0.33, l - 0.48, 8.2, 11.73, brick, 0x876b5b)
    box(0.61, -0.7, 9.9, 13.26, 11.73, 13.81, brick, 0x6d6053)
    for (const y of [3.83, 8.02, 11.65]) box(0, 0, w + 0.33, l + 0.21, y, y + 0.21, 0x918477, stone)
    for (const s of [-1, 1]) {
      for (const level of [0, 4.1, 8.3]) {
        const point = (k, j, e = 0.01) => [s * (side + e), level + j, k]
        const wall = (u, v, b, h, e) => [
          point(u, b, e),
          point(v, b, e),
          point(v, h, e),
          point(u, h, e),
        ]
        if (level > 0)
          surface('brick', wall(-edge + 0.12, edge - 0.21, 0.06, 3.36, 0.016), 12, 1.6, 0xcd8d6e)
        else surface('concrete', wall(-edge, edge, 0.03, 3.78, 0.014), 7, 1.11, 0xe8e1d1)
        for (let j = 0; j < 7; j++) {
          const a = -edge + 5 * j
          if (level === 0) surface('shutter', wall(a + 0.18, a + 4.7, 0.14, 3.29, 0.036))
          else if (j === 4 && level > 7) {
            d.quad(...wall(a + 0.14, a + 4.81, 0.07, 3.24, 0.041), 0x302722)
            for (let k = 0; k < 16; k++)
              box(
                s * (side + 0.032),
                a + 0.46 + 0.239 * k,
                0.31,
                0.24,
                level + 0.18 * k,
                level + 0.18 + 0.18 * k,
                stone
              )
            bar(point(a + 0.3, 0.97, 0.31), point(a + 4.38, 3.31, 0.31), 0.039, iron)
          } else {
            uvQuad(
              d,
              ...wall(a + 0.43, a + 4.37, 0.81, 3.15, 0.041),
              0x3e3e3d,
              -768.01,
              0.003,
              -2.98,
              0.994
            )
            if (level < 7) d.quad(...wall(a + 0.08, a + 4.8, 0.071, 1.02, 0.094), 0xc8bcb1)
          }
          box(s * side, a, 0.245, 0.194, level + 0.05, level + 3.61, 0xab9f8e)
        }
      }
      box(s * side, 0, 0.78, l, 3.22, 3.49, 0x934437)
      for (const y of [4.05, 8.25]) {
        surface.wall('brick', 0, s * (edge + 0.038), w - 0.48, y, y + 3.38, 8, 1.35, 0xb9765f)
        windows(0, s * (edge + 0.059), w - 2.61, y + 0.8, y + 2.91, 0x49464a, 11, 1)
        for (const i of [-1, 0, 1]) box(i * w * 0.304, s * edge, 0.22, 0.27, y, y + 3.6, stone)
      }
      for (let i = -1; i <= 1; i++)
        surface.wall('shutter', i * 5.99, s * (edge + 0.043), 5.5, 0.19, 3.21, 1, 1)
      box(0, s * edge, w, 1.16, 3.21, 3.49, 0x953d2e)
    }
  }
  // Hospital Uyapar. The narrow vertical sun screens in front of the
  // wards continue behind the weathered drop-off canopy.
  {
    const m = entrance(93)
    const { d, box, windows, label, flat, face, tree, bar, surface } = m
    box(0, 3.99, 23.9, 6.64, 0, 17.92, 0xad9778)
    surface.wall('concrete', 0, 7.329, 23.84, 4.58, 17.9, 6, 3, 0xcab198)
    face(0, 7.34, 23.86, 0, 4.73, 0x7392a6)
    surface.wall('concrete', 0, 7.353, 23.86, 0.07, 4.61, 6, 1.24, 0x85a9c8)
    for (const s of [-1, 1]) {
      windows(s * 8.31, 7.37, 3.11, 1.68, 3.11, 0x324256, 4, 1)
      box(s * 8.31, 7.46, 3.13, 0.22, 1.58, 1.69, ivory)
      surface.wall('grill', s * 8.31, 7.43, 3.11, 1.68, 3.11, 1.6, 0.79, 0xa5a6a7)
    }
    box(0, 3.85, 24.2, 7.25, 17.91, 18.47, 0xb8ae9b)
    for (let i = 0; i < 4; i++) {
      const y = 4.61 + i * 3.29
      windows(0, 7.36, 23.8, y, y + 1.91, 0x45505b, 18, 1)
      box(0, 7.53, 24.06, 0.61, y - 0.18, y + 0.08, 0x938a7e)
      for (let k = -3; k <= 3; k++) {
        const x = k * 3.32 + 0.6
        if ((k + i) % 3 === 1) continue
        box(x, 7.62, 0.89, 0.61, y - 0.72, y - 0.16, 0xbcb5a8)
        for (let j = 0; j < 5; j++)
          face(x, 7.948, 0.76, y - 0.64 + j * 0.086, y - 0.6 + j * 0.086, 0x6f716c)
      }
    }
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.93
      box(x, 7.78, 0.085, 0.17, 4.26, 18.41, 0xe6e7de)
      bar([x, 7.2, 18.21], [x, 7.81, 18.21], 0.051, stone)
    }
    windows(-1.71, 7.38, 9.42, 0.15, 3.38, 0x242e39, 8, 1)
    for (let j = 0; j < 7; j++) {
      const x = 1.2 + 0.746 * j
      box(x, 8.034, 0.713, 0.39, 0.57, 0.65, 0x363c4a)
      box(x, 7.83, 0.714, 0.062, 0.64, 1.23, 0x334c5c)
      box(x, 8.031, 0.143, 0.277, 0.14, 0.59, iron)
    }
    box(4.27, 7.44, 2.19, 0.09, 1.56, 2.79, 0x3a5063)
    for (let k = 0; k < 4; k++) {
      const x = 3.55 + 0.46 * k
      face(x, 7.51, 0.391, 1.72, 2.56, ivory)
      for (let i = 0; i < 4; i++) face(x, 7.517, 0.287, 2.31 - i * 0.08, 2.329 - i * 0.08, 0x938475)
    }
    box(0, 8.91, 15.1, 7.01, 3.71, 5.54, 0xf1edeb)
    flat(0, 8.91, 15.03, 6.98, 3.7, 0xe1ddd5)
    box(0, 9.23, 15.11, 6.53, 0.05, 0.19, 0x827b6e)
    for (const x of [-5.19, -1.76, 1.76, 5.19]) {
      box(x, 11.41, 0.35, 0.42, 0.16, 3.75, 0xcfc9bd)
      box(x, 11.41, 0.46, 0.48, 0.17, 1.21, 0xa8a398)
      box(x, 9.1, 0.54, 1.05, 3.58, 3.71, ivory)
    }
    surface.wall('concrete', 0, 12.423, 15.02, 3.73, 5.53, 3.2, 0.651, 0xf6f3f1)
    surface.floor('ceramic', 0, 9.33, 15.06, 6.21, 0.204, 4, 1.3, 0xbfaea0)
    for (const side of [-1, 1]) {
      const pt = (z, y) => [7.569 * side, y, z]
      surface(
        'concrete',
        [pt(7.48, 3.74), pt(12.41, 3.74), pt(12.41, 5.54), pt(7.48, 5.54)],
        1.32,
        0.52
      )
      for (let j = 0; j < 11; j++) {
        const i = (j * 7) % 11,
          x = side * (0.31 + i * 0.654)
        const top = 5.5 - 0.27 * sin(j * 5.47),
          y = top - 0.33 - 0.11 * cos(j * 8.2)
        d.tri(
          [x - 0.083, top, 12.439],
          [x + 0.1, top - 0.05, 12.439],
          [x + 0.038, y, 12.439],
          0x987f73
        )
      }
      box(7.46 * side, 10.08, 0.09, 0.11, 3.53, 5.52, 0xb2a198)
    }
    label('H O S P I T A L   U Y A P A R', 0, 4.64, 12.45, 11.6, 1.06, null, '#352e2d', '500')
    stains(m, 15, 5.5, 12.43, 74, 0xad9d92)
    stains(m, 14.5, 4.19, 12.43, 37, 0xafa39d)
    for (const s of [-1, 1]) {
      tree(s * 9.01, 9.34, 4.41, true)
      for (let i = 0; i < 8; i++) tree(s * (8.54 + i * 0.63), 11.14 + sin(i) * 0.28, 1.06)
      box(s * 10.25, 10.63, 4.83, 0.93, 0.05, 0.3, 0x827556, 0x586937)
      for (let j = 0; j < 3; j++) {
        const x = s * (5.92 - 1.34 * j)
        d.pole(x, 0.13, 12.63, 0.075, 0.78, 0xeaaf2c)
      }
    }
    for (let i = -7; i <= 7; i++)
      box(i * 0.86, 14.39, 0.094, 3.13, 0.086, 0.092, 0xddb451, 0xddb451, 0.47)
    flat(0, 16.01, 19, 7.32, 0.083, 0x655f58)
    for (const x of [-10, 10]) tree(x, 14.02, 4.17, true)
  }
  // Clínica Puerto Ordaz. Match the radius of the main mapped drum. The
  // dark glazing is continuous behind the individual off-white spandrels.
  {
    const { box, d, windows, flat, bar, tree, band, surface, scrub } = entrance(95)
    const porcelain = 0xbebdbc
    const arc = (k, r, h) => [0.59 + r * sin(k * 0.115), h, -0.26 + r * cos(k * 0.115)]
    for (let i = -15; i < 15; i++) {
      const panel = (r, y, t, c) =>
        d.quad(arc(i, r, y), arc(i + 1, r, y), arc(i + 1, r, t), arc(i, r, t), c)
      panel(15.84, 2, 23.96, 0x343847)
      uvQuad(
        d,
        arc(i, 15.857, 2.15),
        arc(i + 1, 15.857, 2.15),
        arc(i + 1, 15.857, 23.96),
        arc(i, 15.857, 23.96),
        i % 4 === 2 ? 0x4a4e59 : 0x303444,
        -768.01,
        0.003,
        -1.98,
        6.994
      )
      for (let j = 0; j < 7; j++) {
        const y = 22.27 - 3.18 * j
        panel(16.04, y, y + 1.82, porcelain)
        panel(16.08, y - 0.15, y, 0x6b6c73)
        panel(16.07, y + 1.69, y + 1.8, 0x9f9fa4)
        const q = (k, h) => arc(k, 16.066, h)
        surface(
          'concrete',
          [q(i, y + 0.02), q(i + 1, y + 0.02), q(i + 1, y + 1.69), q(i, y + 1.69)],
          0.466,
          0.381,
          0xcfcecf
        )
        bar(arc(i, 16.08, y), arc(i, 16.08, y + 1.81), 0.014, 0x999792)
        bar(arc(i, 15.89, y - 1.39), arc(i, 15.89, y - 0.15), 0.027, 0x9d9d95)
      }
      panel(16.18, 24.09, 24.41, iron)
      d.quad(
        arc(i, 16.18, 24.39),
        arc(i + 1, 16.18, 24.39),
        arc(i + 1, 12.91, 24.4),
        arc(i, 12.91, 24.4),
        stone
      )
    }
    // Curved corner of the neighbouring clinical wing, tangential to
    // the long frontage, with brick piers and continuous horizontal glazing.
    const west = (k, r, h) => [-30.31 + r * sin(k * 0.073), h, 11.4 + r * cos(k * 0.073)]
    for (let i = -9; i < 9; i++) {
      const arcStrip = (r, b, h, c) =>
        d.quad(west(i, r, b), west(i + 1, r, b), west(i + 1, r, h), west(i, r, h), c)
      arcStrip(11.86, 0.11, 16.21, 0x292d37)
      for (let j = 0; j < 5; j++) {
        const h = 1.65 + j * 3.25
        arcStrip(12.1, h, h + 1.77, 0xc8beb1)
        arcStrip(12.12, h + 1.76, h + 1.83, 0x817569)
        bar(west(i, 11.95, h - 1.46), west(i, 11.95, h), 0.018, 0x6f6867)
      }
      d.quad(
        west(i, 12.1, 16.5),
        west(i + 1, 12.1, 16.5),
        west(i + 1, 4.3, 16.5),
        west(i, 4.3, 16.5),
        0xbdb1a2
      )
    }
    for (const x of [-36.94, -23.27]) {
      box(x, 18.52, 2.31, 6.82, 0.07, 16.91, 0xaf7359)
      surface.wall('brick', x, 21.951, 2.29, 0.07, 16.88, 1.37, 7, 0xc1886a)
      for (let j = 0; j < 5; j++)
        windows(x, 21.98, 1.27, 1.66 + 3.18 * j, 2.79 + 3.18 * j, 0x424049, 1, 1)
    }
    box(-6.89, 13.86, 36, 6.71, 0.04, 4.85, 0xbfbcb6)
    windows(-6.81, 17.25, 35.89, 0.18, 4.72, 0x30333c, 21, 2)
    box(-6.9, 17.34, 36, 0.54, 2.29, 3.13, 0xc8c9c0)
    box(-6.9, 17.34, 36, 0.63, 4.57, 5.43, 0xd9d9d0)
    box(-2, 17.7, 11.23, 5.7, 5.91, 7.28, 0xc3c0b9)
    flat(-2, 17.7, 11.23, 5.69, 5.9, 0x9e9488)
    box(-15, 18.64, 15, 2.84, 2.8, 3.41, 0x876849)
    for (let j = 0; j < 4; j++) d.pole(-21 + j * 4.45, 0, 19.57, 0.12, 2.84, 0x714a34)
    for (let j = 0; j < 13; j++) {
      const z = 17.61 + j * 0.32
      box(-2, z, 9.44, 0.34, 0.03, 2.46 - j * 0.18, 0x928b82, 0xb3b0a8)
    }
    for (const x of [-6.87, -2, 2.87]) {
      d.pole(x, 0.04, 19.28, 0.115, 5.98, iron)
      for (let k = 0; k < 5; k++) d.pole(x, 2.42 - k * 0.531, 17.74 + 0.93 * k, 0.035, 1.08, iron)
      bar([x, 3.48, 17.74], [x, 1.36, 21.46], 0.044, iron)
    }
    surface.wall('concrete', -2, 20.57, 11.2, 5.94, 7.28, 2.1, 0.41, 0xbcbab7)
    for (let j = 0; j < 5; j++) box(-6.51 + j * 2.29, 20.61, 0.035, 0.082, 5.97, 7.28, 0x7f7d7b)
    surface.floor('concrete', -4, 23, 48, 13.37, 0.078, 5.2, 2.9, 0xaaa096)
    surface.floor('concrete', -3.1, 36.41, 51, 13.5, 0.079, 3.4, 1.08, 0x666264)
    for (let j = 0; j < 6; j++) {
      const x = -2.23 + j * 1.03
      scrub(x, 27.82, 0.41 + 0.14 * cos(j), 0x729354)
      surface.wall('blooms', x, 27.97, 0.98, 0.11, 0.72, 1, 1)
    }
    for (let j = 0; j < 4; j++) {
      const x = 13.28 + j * 3.08,
        z = 25.1 + sin(j * 3.62) * 1.86
      tree(x, z, 6.7 + sin(j * 2.27) * 1.04)
      scrub(x, z, 1.24, 0x626b3e)
    }
    flat(-4, 23, 48, 13.37, 0.044, 0x897d74)
    flat(-3.1, 36.41, 51, 13.5, 0.044, 0x5b5650)
    flat(-3.1, 29.87, 51, 0.26, 0.082, 0xd9ac5b)
    for (let i = -4; i < 4; i++) flat(i * 6.18, 37.14, 2.35, 0.11, 0.084, ivory)
    for (let i = -7; i < 6; i++) if (i < -3 || i > 1) flat(i * 3.1 + 1.54, 23, 0.11, 5, 0.085, ivory)
    for (const x of [-15.39, 8.82]) {
      band(x, 28.67, 2.76, 0.1, 2.79, 0.38, 0xc6a762)
      band(x, 28.67, 2.79, 0.38, 0, 0.41, 0x71954a)
      tree(x, 28.67, 5.44, true)
      for (let i = 0; i < 7; i++) tree(x + 1.49 * sin(i * 0.9), 28.67 + 1.56 * cos(i * 0.9), 1.56)
    }
    d.pole(4.92, 0.09, 24.93, 0.092, 8.28, 0x51565d)
    bar([4.92, 6.97, 24.93], [4.92, 8.13, 22.93], 0.055, iron)
    bar([4.92, 8.31, 24.93], [4.92, 8.13, 9.49], 0.076, iron)
    bar([4.92, 8.28, 24.93], [1.19, 9.08, 24.93], 0.068, iron)
    bar([4.92, 6.97, 24.93], [2.48, 8.78, 24.93], 0.039, iron)
    for (const x of [1.34, 2.83]) {
      box(x, 24.96, 0.239, 0.28, 8.15, 8.93, 0x292627)
      for (let k = 0; k < 3; k++)
        box(x, 25.119, 0.12, 0.08, 8.23 + k * 0.217, 8.36 + k * 0.217, k === 2 ? 0xb4502e : 0x453c35)
    }
    for (let i = 0; i < 3; i++) {
      box(4.92, 9.99 + i * 4.13, 0.34, 1.11, 7.82, 8.32, 0x393439)
      box(4.72, 9.99 + i * 4.13, 0.09, 0.85, 7.89, 8.13, 0x966951)
    }
  }
}
