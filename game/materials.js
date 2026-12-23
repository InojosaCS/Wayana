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

function streetFurniture(d, x, z, dx, dz, seed) {
  const steel = 0x485962,
    angle = atan2(dz, dx)
  const slab = (u, v, w, depth, y, h, col) =>
    prism(d, x + dx * u - dz * v, z + dz * u + dx * v, w, depth, y, y + h, col, col, angle)
  slab(0, -1.7, 0.36, 0.72, 6.05, 0.16, steel)
  slab(0, -1.69, 0.28, 0.63, 6.02, 0.035, 0xffefc8)
  // Weather shelters, bench slats and a blue stop marker are merged into
  // the same opaque buffer as the neighbouring lamp posts.
  if (seed % 5 === 0) {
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
