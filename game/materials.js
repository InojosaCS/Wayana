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
// One film-like curve for the street and map. It runs inside each material, so
// there is no extra pass. Pale walls keep their detail in full sun instead of
// clipping to white and shaded areas retain a little sky colour.
function gradeColours(T, renderer) {
  const chunk = T.ShaderChunk
  const neutral = 'vec3 CustomToneMapping( vec3 color ) { return color; }'
  if (!chunk?.tonemapping_pars_fragment?.includes(neutral)) return
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(
    neutral,
    `vec3 CustomToneMapping( vec3 color ) {
      color=max(color*toneMappingExposure,vec3(0.));
      float light=dot(color,vec3(.2126,.7152,.0722));
      color=max(mix(vec3(light),color,1.06),vec3(0.));
      color+=vec3(.0025,.0042,.0078)*(1.-smoothstep(0.,.16,light));
      color*=mix(vec3(1.),vec3(1.045,1.004,.94),smoothstep(.12,.75,light));
      vec3 rolled=.52+.48*(1.-exp(-(color-.52)/.48));
      return mix(color,rolled,step(.52,color));
    }`
  )
  renderer.toneMapping = T.CustomToneMapping
  renderer.toneMappingExposure = 1.08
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
    streetFixtureNear(x, z, 3, true) ||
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
