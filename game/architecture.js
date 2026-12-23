// World and building coordinates use metres. One texture atlas per surface type keeps
// the number of GPU submissions proportional to visible tiles, independent of shop count.
function streetMaterials(T, texture) {
  const load = (id) => {
    const source = $(id)
    const map = new T.Texture(source)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const ready = () => {
      map.needsUpdate = true
      refreshMap()
    }
    if (source.complete) ready()
    else source.addEventListener('load', ready, { once: true })
    return map
  }
  const wall = new T.MeshLambertMaterial({
    map: load('facades'),
    vertexColors: true,
    side: T.DoubleSide,
  })
  // UVs carry the quadrant in the integer part of u / 128. Sample the
  // derivatives before wrapping so that tile seams don't choose coarse mip levels.
  wall.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
   float style=floor(vMapUv.x/128.);
   vec2 materialUV=vec2(mod(style,2.),1.-floor(style*.5));
   vec2 tc=materialUV*.5+.004+fract(vMapUv)*.492;
   #if __VERSION__ >= 300
     diffuseColor*=textureGrad(map,tc,dFdx(vMapUv)*.492,dFdy(vMapUv)*.492);
   #else
     diffuseColor*=texture2D(map,tc);
   #endif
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
   diffuseColor*=vec4(leaf.rgb*vec3(.83,1.,.82),leaf.a);
  `
    )
  }
  const shops = new T.MeshBasicMaterial({ map: load('shops'), side: T.DoubleSide })
  const signs = texture(2048, 2048, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    shopNames.forEach(([name, kind], i) => {
      const x = (i % 4) * 512,
        y = Math.floor(i / 4) * 64
      c.fillStyle = ['#efb73a', '#066e65', '#ab2728', '#193956'][kind]
      c.fillRect(x, y, 512, 64)
      c.fillStyle = kind ? '#fffaf0' : '#3c231a'
      c.font = 'bold 38px Arial'
      c.fillText(name.toLocaleUpperCase('es'), x + 256, y + 34, 465)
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
]
const retailByBlock = new Map()
function indexShops() {
  const main = landmarks.filter((p) => ['food', 'shop', 'market', 'health', 'civic'].includes(p[3]))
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
    if (shopNames.length >= 128) break
    if (!retailByBlock.has(block)) retailByBlock.set(block, [])
    retailByBlock.get(block).push(shopNames.length)
    shopNames.push([name, kind])
  }
}
indexShops()

function uvQuad(batch, a, b, c, d, color, u, v, w, h) {
  batch.tri(a, b, c, color, [u, v], [u + w, v], [u + w, v + h])
  batch.tri(a, c, d, color, [u, v], [u + w, v + h], [u, v + h])
}
function plant(batch, x, z, h, palm = false, angle = 0) {
  const width = h * (palm ? 0.39 : 0.59)
  for (const a of [angle, angle + Math.PI / 2]) {
    const dx = cos(a) * width,
      dz = sin(a) * width
    uvQuad(
      batch,
      [x - dx, -0.12, z - dz],
      [x + dx, -0.12, z + dz],
      [x + dx, h, z + dz],
      [x - dx, h, z - dz],
      palm ? 0xe3edcb : 0xd6dfca,
      palm ? 0.504 : 0.004,
      0.015,
      0.492,
      0.979
    )
  }
}
function outdoorField(x, z) {
  return (
    hyp((x - 3714) / 116, (z + 1843) / 156) < 1 ||
    (x > 1870 && x < 2160 && z > -352 && z < -173) ||
    hyp(x - 1971, z + 446) < 26
  )
}
function signatureBuilding(block) {
  const [l, t, r, b] = block.b,
    x = (l + r) / 2,
    z = (t + b) / 2
  return (
    hyp((x - 3714) / 115, (z + 1843) / 150) < 1 ||
    hyp(x - 1971, z + 446) < 9 ||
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
const roofCache = new WeakMap()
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
  const h = school ? 8.7 : mall ? 21 : orinokia ? 14 : height
  const seed = Math.abs(Math.round(mx * 113 + mz * 73))
  const style = school
    ? 2
    : commercial || retailByBlock.has(block)
      ? 3
      : h > 20 && seed % 3 === 0
        ? 1
        : seed % 2
          ? 0
          : 2
  const tint = [0xf3e5d6, 0xe1ebee, 0xf8f5e8, 0xf5e1bf, 0xe1d8cb][seed % 5]
  const roof =
    h <= 7 && !commercial
      ? [0xb86d4b, 0x995638, 0xc47e59, 0x988e80][seed % 4]
      : [0xbbb4a8, 0xcac8c1, 0xada99f, 0xd6c8bc][seed % 4]
  const ring = []
  for (let i = 0; i < p.length - 2; i += 2) ring.push(new THREE.Vector2(p[i] - ox, p[i + 1] - oz))
  if (!roofCache.has(block)) roofCache.set(block, THREE.ShapeUtils.triangulateShape(ring.slice(), []))
  const pitched =
    height <= 6.5 && !commercial && !school && ring.length === 4 && r - l < 29 && b - t < 29
  if (pitched) {
    const peak = [mx - ox, h + Math.min(2, (r - l) * 0.14), mz - oz]
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 4]
      solid.tri([p.x, h, p.y], [q.x, h, q.y], peak, roof)
    })
  }
  if (!pitched)
    for (const face of roofCache.get(block)) {
      const [a, b, c] = face.map((k) => [ring[k].x, h, ring[k].y])
      solid.tri(a, b, c, roof)
    }
  const retail = retailByBlock.get(block)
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
    const storefront = street && len >= 6 && h >= 3.3 && (retail || commercial) && !school
    const base = storefront ? Math.min(4.4, h - 0.12) : 0
    const bays = Math.max(0.24, Math.round(len / 3.65) * 0.25)
    const floors = Math.max(1, Math.round((h - base) / 3.2))
    if (h - base > 0.2)
      uvQuad(
        walls,
        at(0, base),
        at(len, base),
        at(len, h),
        at(0, h),
        tint,
        128 * style + 0.01,
        0.005,
        bays - 0.02,
        floors / 3 - 0.01
      )
    if (storefront) {
      const count = Math.min(12, Math.max(1, Math.round(len / 14)))
      for (let j = 0; j < count; j++) {
        const start = (len * j) / count,
          end = (len * (j + 1)) / count
        const id = retail?.[(i + j) % retail.length] ?? (seed + i * 3 + j) % 4,
          kind = shopNames[id][1]
        // Orient lettering toward the outside regardless of polygon winding.
        const [u, v] = side > 0 ? [start, end] : [end, start]
        const corners = (y0, y1, d) => [at(u, y0, d), at(v, y0, d), at(v, y1, d), at(u, y1, d)]
        uvQuad(shops, ...corners(0, base, 0.025), 0xffffff, 0.006, 0.754 - kind * 0.25, 0.988, 0.241)
        uvQuad(
          signs,
          ...corners(base * 0.73, base * 0.998, 0.058),
          0xffffff,
          (id % 4) / 4 + 0.001,
          1 - (Math.floor(id / 4) + 1) / 32 + 0.001,
          0.248,
          1 / 32 - 0.002
        )
        solid.quad(
          at(u, base * 0.73, 0.06),
          at(v, base * 0.73, 0.06),
          at(v, base * 0.7, 1.05),
          at(u, base * 0.7, 1.05),
          0x9eacac
        )
        panel(start, start + 0.2, 0, base, 0.09, 0xd3cbbb)
      }
    }
    if (len < 3) continue
    if (street || h > 11) {
      panel(0, len, h - 0.33, h + 0.24, 0.05, 0xd6d1c4)
      if (!storefront) panel(0, len, 0, 0.55, 0.055, 0x797369)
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
    const count = Math.min(22, Math.ceil(((r - l) * (b - t)) / 600))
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
    if (h > 30) solid.pole(x + 1, h + 2, z, 0.12, 6, 0x63676d)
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
  batch.quad(...points, roof)
  points.forEach((p, i) => {
    const q = points[(i + 1) % 4]
    batch.quad([p[0], base, p[2]], [q[0], base, q[2]], q, p, wall)
  })
}
