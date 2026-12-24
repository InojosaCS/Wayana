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
  76: 18,
  77: 34,
  78: 31,
  89: 9.75,
  90: 5.6,
  93: 18,
  95: 24,
}
const shopArcades = new Set([38, 39, 41, 43, 44, 45, 46, 47, 49, 54, 100, 101, 105, 108])

// Work in metres along one existing footprint edge. Glazing, brick and louvres
// use the same UV convention and shader as the rest of the district. Recesses
// and overhangs go in the tile's existing buffer, with no per-window objects.
function drawElevation(id, mesh, at, width, base, top, levels, street) {
  const h = top - base
  const chalk = 0xe4dfd4,
    shadow = 0x24303a,
    pewter = 0x889096,
    concrete = 0xb4a99b,
    steel = 0x666a6e
  const panel = (l, r, b, t, c, f = 0, material = 0, n = 1, m = 1) => {
    if (r <= l || b >= t) return
    const q = [at(l, b, f), at(r, b, f), at(r, t, f), at(l, t, f)]
    if (!material) mesh.quad(...q, c)
    else uvQuad(mesh, ...q, c, -256 * material - 0.01, 0.002, -Math.min(n, 254) + 0.02, m - 0.004)
  }
  const field = (color, material = 0, count = Math.round(width / 3.4), rows = levels) =>
    panel(0, width, base, top, color, 0, material, Math.max(count, 1), Math.max(rows, 1))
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
  if (width < 1.25 || h < 0.9) {
    field(id === 38 || id === 39 ? 0xa3634c : concrete)
    return
  }
  switch (id) {
    case 38: {
      // Facing brick, long open parking decks, inset stair cores.
      if (base >= 13) {
        field(0xd9d5cf, 4)
        break
      }
      field(0xb06952, 2, Math.ceil(width / 3))
      const count = Math.max(1, Math.round(h / 4.5))
      for (let i = 0; i < count; i++) {
        const step = h / count,
          y = base + i * step
        ribbon(y + step * 0.34, y + step * 0.9, 0x232026, 0.086)
        if (street) ribbon(y + step * 0.34, y + step * 0.39, steel, 0.22)
        shelf(y + 0.09, 0.16, 0.33, 0xbc8066)
      }
      ribs(10, 0.48, 0xa3634c, 0.4)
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
      bands(0xbdbab0, 0x27282e, Math.max(1, Math.round(h / 4)), 0.4)
      ribs(8, 0.28, 0xd3cdbf, 0.45)
      edges(0.51, chalk, 0.49)
      break
    case 46:
      if (base >= 10) {
        field(0x938475, 4)
        ribs(5, 0.34, concrete)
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
    case 79: // Caura's separate stepped volumes share a chocolate brown skin.
      if (top <= 11) {
        bands(0xd2cfc4, 0x34414a, Math.ceil(h / 4.6))
        break
      }
      field(0x846754, 1, Math.ceil(width / 3.1))
      if (width > 7) {
        edges(0.74, 0x705140, 0.46)
        middle(0.33, 0x58463a, 0.27)
      }
      cap(0x665042)
      break
    case 80:
      glass(0x263337)
      ribs(width > 13 ? 5.8 : 2, 0.58, 0x837367, 0.66)
      edges(0.78, 0x6e5e55, 0.72)
      if (top > 34) ribbon(top - 2.8, top, 0xada79b, 0.78)
      break
    case 82: {
      // Bell: full-height cobalt glazing cut by white asymmetric fins.
      glass(0x163570, Math.max(1, Math.round(h / 1.7)))
      edges(Math.min(1.64, width * 0.14), 0xf6f4ed, 0.46)
      if (width > 9) {
        pier(width * 0.31, width * 0.092, base, top, chalk, 0.52)
        pier(width * 0.66, width * 0.19, base, top, 0xf4f1ea, 0.61)
        panel(0.64 * width, 0.66 * width, base, top, 0x24437c, 0.64)
      }
      cap(chalk, 0.6)
      break
    }
    case 85:
      if (top < 13) {
        bands(chalk, shadow, 2)
        break
      }
      if (width < 5) {
        field(0x9c7360)
        break
      }
      field(0xb58a70, 1, Math.ceil(width / 3.3))
      edges(width * 0.18, 0xe1c6a0, 0.64)
      middle(width * 0.18, 0xdec59d, 0.43)
      if (top >= 59) ribbon(top - 4, top, 0x805941, 0.78)
      break
    case 87:
      if (top <= 11) {
        bands(0xe5dfce, 0x367683, 2, 0.71)
        break
      }
      field(0xe3dfd5)
      panel(width * 0.37, width * 0.63, base, top, 0x2a3e5b, 0.07, 3, 2, levels)
      if (width > 8)
        for (let i = 1; i < levels; i++) {
          const y = base + (i * h) / levels
          for (const x of [0, width]) pier(x, 4, y, y + 0.23, chalk, 1.18)
          panel(width * 0.34, width * 0.66, y, y + 0.47, 0xb0ada7, 0.28)
        }
      edges(0.48, 0xfaf6ec, 0.51)
      break

    case 100: // Maxys
      bands(0xb46a58, 0x3d4d51, Math.max(1, Math.round(h / 4.1)), 0.38, 0.18)
      edges(1.18, 0xbd7365, 0.38)
      if (width > 20) middle(2.2, 0xa6584e, 0.41)
      break
    case 101: // Nekuima
      field(0xe2ded1, 1, Math.ceil(width / 2.87))
      edges(0.46, 0xc9bfb1, 0.41)
      cap(chalk)
      if (top <= 6) ribbon(top - 1.4, top, 0x9a4037, 0.28)
      break
    case 102: // Guayana
      field(0x9c927c, 1)
      if (width < 4) middle(width * 0.52, 0xbbad94, 0.22)
      else {
        ribs(4.7, 0.5, 0xc2b496, 0.42)
        edges(0.43, 0xd2c4aa, 0.44)
      }
      if (top > 41) ribbon(top - 1.2, top, 0x544b43, 0.52)
      break
    case 104: // Belear
      if (top <= 11.1) {
        glass(0x627e98, 6)
        cap(concrete)
        break
      }
      bands(0xaaa39b, 0x313642, levels, 0.52, 0.45)
      middle(Math.min(width * 0.2, 3.7), 0x657e9c, 0.62)
      edges(0.45, chalk, 0.57)
      break
    case 105: // CEM
      bands(0xd6cdc3, 0x42617b, levels, 0.61)
      edges(0.93, 0xe3dacf, 0.65)
      middle(0.21, 0x787474, 0.31)
      break
    case 106: // Provincial
      glass(0x82a2a8, 9)
      edges(0.36, 0xa69785, 0.35)
      if (width < 6) middle(0.41, 0x343d3f, 0.48)
      break
    case 107: // Altamira
      if (top <= 10) {
        glass(0x316d69, 4)
        break
      }
      field(0xf4e5cc, 1)
      if (width > 6) {
        middle(width * 0.17, 0x38867d, 0.25)
        for (const k of [0.24, 0.76]) pier(width * k, 0.74, base, top, 0xfbedd6, 0.26)
      }
      edges(0.74, chalk, 0.28)
      break
    case 108: // Tamanaco
      field(0xe6d9c4, 1)
      middle(width * 0.24, 0xb99181, 0.19)
      edges(0.43, 0xf0e4d0, 0.26)
      if (top <= 9) midrise(0xe8dcd0, 0x373b45, 7, 2)
      break
    case 109: // Urimán
      if (width < 3.4) field(0xd3c8b7)
      else bands(0xbba592, 0x343538, levels, 0.51)
      edges(0.23, 0xe0d6c5, 0.35)
      break
    case 110: // Araguaney
      field(0xcfbe9d, 1, Math.round(width / 2.6))
      if (width >= 6) ribs(4, 0.36, 0xe9dabc, 0.55)
      cap(0x695844)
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
        pier(i * w, 0.09, base, top, concrete, 0.29)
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
