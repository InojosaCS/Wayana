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
