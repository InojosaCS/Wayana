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
  // Sway increases towards the crown so the trunks stay planted.
  const breeze = { value: 0 }
  // Leaves between the camera and its subject thin out below this distance.
  const veil = { value: 1 }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Cull low-saturation highlights left on the outer edges of the canopy cards.
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.uniforms.veil = veil
    if (!still)
      shader.vertexShader =
        'uniform float breeze;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec2 rooted=(modelMatrix*vec4(position,1.)).xz;
          float gust=.6+.4*sin(breeze*.43+rooted.x*.021);
          transformed.xz+=uv.y*uv.y*gust*.13*
            vec2(sin(breeze*1.35+rooted.x*.11+rooted.y*.07),cos(breeze*1.07+rooted.y*.13));`
        )
    shader.fragmentShader =
      'uniform float veil;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   float nearby=1./gl_FragCoord.w;
   if(nearby<veil && fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(.45*veil,veil,nearby))discard;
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
  return { wall, foliage, shops, letters, breeze, veil }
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
  [moreAvenueModels, moreAvenueFace],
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
  batch.trunks?.push([x, z, h])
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
    !block.plinth &&
    !outer &&
    !campus &&
    !district &&
    !site &&
    !unare &&
    !front &&
    !retail &&
    !commercial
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
    if (block.plinth) {
      panel(0, len, 0, h - 0.09, 0, 0xc6bdb0)
      panel(0, len, h - 0.09, h, 0.018, 0xe6ded1)
      continue
    }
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
