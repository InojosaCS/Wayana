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
