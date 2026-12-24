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
  function mast(height) {
    const x = w / 2
    const edge = (y, sign = 1) => at(x + sign * 0.56 * (1 - y / height), t + y)
    for (const sign of [-1, 1]) {
      const p = edge(0, sign)
      mesh.quad(p, [p[0] + 0.07, p[1], p[2] - 0.09], at(x + 0.05, t + height), edge(height), 0x69605d)
    }
    for (let j = 0; j < 8; j++) {
      const y = (height * j) / 8
      mesh.quad(edge(y), edge(y, -1), edge(y + 0.103, -1), edge(y + 0.103), 0xab694e)
    }
  }
  if (w < 1.2 || h < 1.1) {
    field(id === 134 ? 0x716865 : ivory)
    return
  }
  function condenser(x, y) {
    panel(x - 0.38, x + 0.38, y - 0.19, y + 0.19, 0xd9d1c6, 0.22)
    panel(x - 0.27, x + 0.036, y - 0.15, y + 0.15, 0x6b6c67, 0.245)
  }
  switch (id) {
    case 79: {
      // Caura
      if (!b || b < 8) {
        field(0xebe7df)
        if (w >= 4)
          lights(0.06, 0.94, b + 0.28 * h, b + 0.69 * h, Math.ceil(w / 1.34), 0.08, 0x3f4b4d)
        if (b > 0) shelf(b, 0.23, 0.64, 0xe7e3dc)
        break
      }
      const umber = 0x8c735e
      field(umber)
      if (n === 1) {
        if (w > 5) lights(0.08, 0.92, b + h * 0.2, b + h * 0.65, Math.ceil(w / 1.08), 0.043, 0x504540)
        cap(0x6f5849)
      } else if (w < 6 || n > 11) {
        tiers(0.28, 0.47, 1, 0.28, 0.08, 0x383437)
      } else {
        const bays = w >= 10 ? 2 : 1
        for (let i = 0; i < bays; i++) {
          const x = (i + 0.5) / bays
          tiers(x - 0.323 / bays, x + 0.323 / bays, 4, 0.41, 0.074, 0x413d3b)
          if (street) for (let j = i; j < n; j += 2) condenser(w * x + 0.86, b + (j + 0.15) * step)
        }
        core(0.076, 0.147, 0x8e7560, 0.43)
        cap(0x6d5c4f)
      }
      break
    }
    case 80: {
      // Edelca. Dark office ribbons and densely fluted concrete ends.
      const wall = 0x8a7b6e
      if (n === 1 && b > 12) {
        field(0xaaa493)
        if (w > 20)
          lights(0.08, 0.92, b + h * 0.18, b + h * 0.54, Math.round(w / 1.58), 0.053, 0x43484b)
      } else if (n > 3 && w >= 28) {
        field(0x4c504f)
        tiers(0, 1, Math.round(w / 1.22), 0.43, 0.052, 0x1d2937)
        const bays = Math.round(w / 7.26)
        for (let j = 0; j <= bays; j++) core(j / bays, 0.47 / w, 0xaaa79a, 0.72)
      } else if (n > 3) {
        field(0x68594c, 4, Math.ceil(w / 4.5))
        if (street) for (let j = 0.21; j < w; j += 0.54) pier(j, 0.118, b, t, wall, 0.13)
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
        cobalt = 0x182744
      if (!b) {
        field(white)
        lights(0, 1, b + 0.14 * h, t - 0.16 * h, Math.ceil(w / 1.54), 0.07, cobalt)
        cap(white)
      } else if (w < 5 || (w > 15 && w < 16.2)) {
        // Keep the curved glazing continuous. Random office panes made
        // this narrow cylinder look checkered when viewed across the avenue.
        field(cobalt)
        if (street) for (let x = 0.08; x < w; x += 1.32) panel(x, x + 0.037, b, t, 0x324260, 0.025)
        if (w < 4.78 && n === 14) {
          ribbon(t - 1.1, t, white, 0.09)
          ribbon(t - 1.25, t - 1.09, 0x647486, 0.1)
        } else if (w > 15.8) {
          core(0.19, 0.38, white, 0.29)
          core(0.914, 0.17, white, 0.29)
        }
      } else if (w > 20 && w < 23) {
        field(white)
        lights(0.14, 0.86, b, t - 0.25, 11, 0.09, cobalt)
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
      const terracotta = 0x9b6c54,
        cream = 0xe0c8a5
      if (b < 8 || n === 1) {
        field(0xe8e0d5)
        if (w > 6) {
          tiers(0.045, 0.955, Math.round(w / 1.54), 0.54, 0.064, 0x414449)
          const bays = Math.ceil(w / 6.35)
          for (let j = 0; j <= bays; j++) core(j / bays, 0.37 / w, ivory, 0.36)
        }
      } else if (w > 15 && w < 18) {
        field(terracotta)
        ribbon(t - 4.18, t, 0x835747, 0.045)
        tiers(0.37, 0.63, 2, 0.38, 0.084, 0x3d3032)
      } else if (!axial && w > 5.8) {
        field(cream)
        tiers(0.42, 0.58, 2, 0.66, 0.08, 0x342b2c)
      } else if (w >= 9) {
        field(terracotta)
        tiers(0.015, 0.985, Math.ceil(w / 1.31), 0.5, 0.065, 0x403a39)
        balcony(0xb79783, 0.47)
        if (street) for (let i = 0; i < n; i += 2) condenser(w * 0.21, b + (i + 0.14) * step)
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
        const p = (u, y) => at(w * u, y, 1.84 - 6.9 * (u - 0.5) ** 2)
        for (const u of [0.05, 0.575]) {
          const v = u === 0.05 ? 0.425 : 0.95
          mesh.quad(p(u, 9), p(v, 10.55), p(v, t), p(u, t), 0xaaa8a6)
        }
        tiers(0.435, 0.565, 2, 0.66, 1.87, 0x233952)
        for (let i = 1; i < n; i++) {
          const y = b + i * step
          for (const x of [0, w]) pier(x, 3.19, y, y + 0.27, 0xe3e3e4, 1.76)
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
      const brick = 0xad5a43
      field(brick)
      if (w > 35) {
        tiers(0.009, 0.991, Math.ceil(w / 1.6), 0.49, 0.05, shade)
        for (let x = 8; x < w; x += 13.3) pier(x, 0.54, b, t, brick, 0.15)
      } else if (n === 7) {
        const cols = Math.ceil(w / 1.07)
        tiers(0.035, 0.965, cols, 0.44, 0.085, 0x304245)
        if (w > 14) {
          for (let i = 0; i < n; i++) shelf(b + i * step + 0.53, 0.18, 0.24, 0x90492e)
          for (const x of [0.045, 0.955]) core(x, 0.09, brick, 0.33)
        }
      } else if (b > 30 && w > 8.9 && end[0] > start[0]) {
        mast(15)
        // Angular braces at the base of the communications tower.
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
              panel(x + 0.14, w - 0.14, 4.32, 8.56, 0x826f63, 1.26)
              panel(x + 0.13, w - 0.13, 3.93, 4.35, ivory, 1.27)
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
      const olive = 0x7b8269
      if (!b) {
        field(olive)
        if (w > 3) tiers(0.05, 0.95, Math.ceil(w / 1.55), 0.56)
      } else if (n > 11) {
        if (w > 4) {
          field(0x75816d)
          if (axial && end[0] > start[0]) {
            mast(12)
            for (const x of [0.3, w - 0.3]) panel(x, x + 0.13, t, t + 11, 0x82796f)
          }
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
        field(0x6586a3, 3, Math.ceil(w / 1.51), 6)
        if (street) {
          ribbon(b, b + 3.12, 0x2c3034, 0.12, 3, Math.ceil(w / 1.7))
          for (let x = 0.4; x < w; x += 4.84) pier(x, 0.38, b, b + 3.2, ivory, 0.38)
          shelf(b + 3.12, 0.16, 0.58, 0x363b3d)
        }
      } else if (w < 3 && n >= 7) {
        field(0x668aa9, 3, Math.ceil(w / 0.93), 13)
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
        field(0xc4c1bd)
        tiers(0.035, 0.966, Math.ceil(w / 1.62), 0.57, 0.056, 0x34485e)
        cap(ivory)
      } else if (n > 1) {
        field(0x385677, 3, Math.ceil(w / 1.6), n)
        for (let i = 0; i < n; i++) {
          const y = b + step * i
          ribbon(y, y + step * 0.36, 0xe3dcd6, 0.57)
          shelf(y, 0.22, 0.86, 0xb8afa6)
          ribbon(y + step * 0.39, y + step * 0.43, 0x92989d, 0.49)
        }
        for (const x of [0.055, 0.945]) core(x, 0.11, 0xf0ece6, 0.85)
        cap(0xede9e3, 0.86)
      } else crown(0xded7cf)
      break
    }
    case 106: {
      // Provincial. Diagonal entrance bay between faceted wings.
      const mirror = 0x7599a9,
        granite = 0x9b8d81
      field(mirror, 3, Math.round(w / 1.37), 10)
      ribbon(t - step * 0.43, t, 0x96a2a2, 0.03, 4, Math.ceil(w / 1.6))
      for (const x of [0, 1]) core(x, 0.61 / w, granite, 0.24)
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
      const teal = 0x64aba2
      if (!b || n === 1) {
        field(teal)
        if (w > 5) ribbon(b + 0.35 * h, b + 0.59 * h, 0x303739, 0.06, 3, Math.round(w / 0.36))
        cap(0x58867b)
      } else {
        field(0xefe9dd)
        const bays = w > 21 ? 3 : 1
        if (w < 6) break
        for (let j = 0; j < bays; j++) {
          const u = (j + 0.5) / bays,
            r = 0.31 / bays
          panel(w * (u - r), w * (u + r), b, t, teal, 0.057)
          for (const side of [-1, 1]) {
            const x = u + (side * 0.127) / bays
            tiers(x - 0.107 / bays, x + 0.107 / bays, 2, 0.59, 0.124, 0x3e4b4d)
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
      const rose = id === 108 ? 0xc69f93 : 0xbd998c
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
            tiers(0.21, 0.79, 2, 0.49, 0.076, 0x48464a)
            if (street) for (let j = 1; j < n; j += 2) condenser(w * 0.71, b + step * (j + 0.13))
          }
        }
      } else if (w > 8) {
        field(rose)
        tiers(0.29, 0.36, 1, 0.29)
        ribbon(t - 1.58, t, 0x423b39, 0.05)
        cap(0x766051, 0.87)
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
        core(0.5, 0.084, 0xe2d9be, 0.42)
        for (const x of [0.047, 0.953]) core(x, 0.087, 0xa29e82, 0.46)
        balcony(0xd4c9ab, 0.38)
      } else if (w > 7) {
        field(0xbeaf98, 1, 4)
        if (street)
          for (let i = 0; i < n; i++) condenser(w * (i % 3 ? 0.14 : 0.86), b + (i + 0.13) * step)
      } else field(0xa39c7e)
      break
    }
    case 120: {
      // Arivana Plaza. Rounded white stair drums interrupt the brick wings.
      const brick = 0xad624d
      if (w < 5.19 && n === 9) {
        field(0xf1f1eb)
        tiers(0.32, 0.68, 1, 0.47)
      } else if (b > 0) {
        field(brick)
        lights(0.04, 0.96, b + 0.42 * h, t - 0.39, Math.ceil(w / 2.9), 0.09, shade)
        cap(0x593f34, 0.53)
      } else if (w > 5.85 && w < 6.2) {
        field(0xdabda3)
        tiers(0.05, 0.95, 4, 0.64, 0.045, 0x3b3232)
        balcony(ivory, 0.42)
      } else if (w > 8) {
        field(brick, 2, Math.round(w / 3))
        for (let i = 1; i < n; i += 2) ribbon(b + i * step - 0.33, b + i * step + 0.67, ivory, 0.28)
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
        break
      }
      field(0xc7bdaa)
      if (w > 12) {
        tiers(0.06, 0.94, 6, 0.39, 0.049, 0x5e5753)
        core(0.5, 0.09, 0xa59a83)
      } else if (w > 9) {
        tiers(0.19, 0.81, 5, 0.57, 0.09, 0x372f33)
        balcony(0xb9a992)
      } else tiers(0.68, 0.8, 1, 0.45)
      for (let i = 1; i < n; i++) ribbon(b + step * i, b + step * i + 0.16, ivory, 0.16)
      break
    }
    case 122: {
      // Arivana Suites. Ochre stair cores and pale cross walls.
      field(0xe1cfaa)
      if (w < 6 || !axial) break
      tiers(0.025, 0.975, Math.round(w / 1.2), 0.53, 0.055, 0x495561)
      for (const x of [0.04, 0.25, 0.75, 0.96]) core(x, 0.038, ivory)
      core(0.5, 0.144, 0xcdb18a, 0.71)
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
        if (street && n === 2 && axial && at(0, b, 1)[2] > start[2]) {
          for (let j = 0.3; j < w; j += 0.24) panel(j, j + 0.04, b, b + 1.94, 0xa1a9a0, 0.56)
          panel(0, w, b + 1.93, b + 2, 0x788476, 0.56)
        }
        ribbon(b, b + 0.79, green, 0.16)
      } else if (w > 13.6 && w < 14.6) {
        field(green)
        tiers(0.025, 0.975, 15, 0.5, 0.058, 0x425354)
        core(0.5, 0.13, 0x515948, 0.47)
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
          mast(15.4)
          if (!street) break
          for (let i = 0; i < 8; i++) {
            const y = t + i * 1.8,
              dir = i % 2 ? 1 : -1,
              x = w / 2
            mesh.quad(
              at(x + 0.52 * dir, y),
              at(x + 0.52 * dir, y + 0.12),
              at(x - 0.52 * dir, y + 1.92),
              at(x - 0.52 * dir, y + 1.8),
              0x77706d
            )
          }
          for (let i = 0; i < 8; i++) {
            const p = (k) =>
              at(w / 2 + 0.56 + 0.53 * cos((k * TAU) / 8), t + 10.1 + 0.53 * sin((k * TAU) / 8))
            mesh.tri(at(w / 2 + 0.56, t + 10.1, 0.16), p(i), p(i + 1), 0xb8b7b1)
          }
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
        field(0xc5bfb2, 1, Math.ceil(w / 3.7))
        if (n === 1 && axial && end[0] > start[0]) mast(10)
      } else if (w > 9 || w < 3.2) {
        field(0xd6d3c8)
        if (w > 9) for (const x of [0.17, 0.74]) tiers(x, x + 0.09, 1, 0.71)
      } else if (w > 6.39 && w < 6.8) {
        field(0xdbd4c6)
        tiers(0.35, 0.62, 2, 0.65, 0.05, shade)
      } else {
        field(0x464447)
        tiers(0.03, 0.97, 3, 0.61, 0.075, 0x242429)
        balcony(0xc8c4ba, 0.62)
      }
      break
    }
    case 127: {
      // Tibidabo
      field(0xd5c6a6)
      if (!b) {
        if (w > 6) tiers(0.05, 0.95, Math.ceil(w / 1.54), 0.51)
        cap(ivory)
      } else if (n === 1) cap(0xbab199)
      else if (w > 7) {
        tiers(0.5, 0.626, 1, 0.36)
        core(0.097, 0.195, 0xcabb99)
      } else if (w > 3.6) {
        tiers(0.07, 0.94, 3, 0.53)
        if (w > 4.8) balcony(0xd4c9b0)
      }
      break
    }
    case 128: {
      // Mimu. Double rows of glazing beneath the beige office tower.
      if (!b) {
        field(0xe3dfd0)
        if (w < 5) break
        ribbon(b, b + step, 0x734939)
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
        field(0xe8dfc5)
        tiers(0.42, 0.59, 2, 0.29)
      } else if (n === 9) {
        field(0xb7a58d)
        tiers(0.33, 0.6, 2, 0.38)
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
        for (const x of [0.27, 0.83]) core(x, 0.069, 0xc2afa4, 0.63)
        core(0.546, 0.071, 0xd9ccbe, 0.57)
      } else {
        crown(0xd5c4b0)
        if (w > 8) lights(0.14, 0.86, b + 0.44 * h, t - 0.47, 4, 0.055, 0x544f4c)
      }
      break
    }
    // Three related residential blocks. The double stack of enclosed balconies
    // occupies the 3.7 m bays parallel to Avenida Guayana.
    case 109: // Urimán II
    case 130:
    case 131:
    case 132: {
      const finish = id === 109 ? 0xa59b89 : [0x99958d, 0x81867c, 0x91857e][id - 130]
      if (b > 0) {
        field(finish)
        if (id === 130 && w > 2.87 && h <= 2.65) {
          ribbon(b, t - 0.23, 0x51535a, 0.054, 3, Math.ceil(w / 0.87))
          cap(0xd2c8b9, 1.23)
        } else {
          if (w > 4.38 && h < 5.2)
            ribbon(b + 0.17 * h, t - 0.18 * h, glass, 0.075, 3, Math.ceil(w / 1.54), 1)
          if (h > 2.65) cap(0xe7ded0, 0.78)
        }
      } else if (w >= 3.58 && w < 3.86 && axial) {
        field(0xc8bbb0)
        tiers(0.025, 0.975, 5, 0.57, 0.11, 0x5e6165)
        if (street)
          for (let j = 3; j < n; j += 4) {
            const y = b + step * j
            panel(0.12, 0.84, y + 0.21, y + 0.67, 0xbfb9ac, 0.52)
            panel(0.17, 0.53, y + 0.26, y + 0.62, 0x5d5b59, 0.54)
          }
        balcony(id === 131 ? 0xd2caac : 0xc5b7a6, 0.48)
        if (id === 130 && street) {
          for (const x of [0.035, 0.965]) core(x, 0.048, 0xb6aa9c, 0.52)
          for (let i = 0; i < n; i++) {
            const y = b + i * step
            ribbon(y + 0.78, y + 0.91, 0x75675c, 0.51)
          }
          cap(0xb4a693, 1.02)
        }
      } else if (w > 9) {
        field(finish)
        for (const x of [0.21, 0.71]) {
          tiers(x, x + 0.105, 1, 0.68)
          core(x - 0.024, 0.039, ivory, 0.13)
        }
      } else {
        field(finish)
        if (w >= 2.81 && w < 3.18 && axial) tiers(0.21, 0.54, 1, 0.72)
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
          panel(0, w, 0.02, 0.46, 0xe6decf, 1.37)
          panel(0, w, 2.13, 2.27, 0xedece5, 1.37)
          if (street)
            for (let x = 0.1; x < w; x += 0.29) panel(x, x + 0.073, 0.41, 2.21, 0xe8e7df, 1.38)
          for (let x = 0; x < w; x += 4.13) panel(x, x + 0.19, 0, 2.43, 0xe0d9ce, 1.39)
        }
      } else if (w >= 5 && n > 1) {
        field(0xb79981)
        tiers(0.01, 0.99, Math.ceil(w / 1.7), 0.48, 0.061, 0x433f42)
        balcony(0xae8b78, 0.39)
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
          mast(9.1)
          panel(w * 0.17, w * 0.17 + 0.096, t, t + 8.13, 0x724e49)
        }
      }
      break
    }
    case 134: {
      // Parque Habitania. Two related towers, 21 and 25 storeys.
      if (b > 0 || n < 4) {
        crown(0xaca296)
      } else if (w >= 13) {
        field(0x243344, 3, Math.round(w / 1.27), n)
        if (w < 13.6) panel(0, w, b, t, 0x303f50, 0.16, 3, Math.round(w / 1.27), n)
        for (const x of [0.04, 0.96]) core(x, 0.078, 0xc2a181)
        for (let i = 2; i < n; i += 4) shelf(b + step * i, 0.38, 0.73, 0x8e8179)
        cap(0x766c63, 0.92)
      } else if (w >= 9) {
        field(0xca8566)
        // The strip of wider bays always faces the stairwell.
        const insideRight = nextWidth < 3
        const x = insideRight ? 0.73 : 0.04
        core(x + 0.115, 0.31, 0xd3b88e, 0.08)
        tiers(x, x + 0.23, 2, 0.49, 0.14, 0x2c2729)
        for (const u of insideRight ? [0.25, 0.43] : [0.55, 0.74]) tiers(u, u + 0.069, 1, 0.47)
      } else if (w > 5) {
        field(0xd5bea0)
        for (const x of [0.21, 0.73]) tiers(x, x + 0.076, 1, 0.45)
        // A rounded shaft projects from the centre of the longer façades.
        // Exclude coincident trim panels with tiny returns in the extract.
        if (nextWidth > 1 && w > 7.5) {
          const shaft = (j, y, r = 1.38) =>
            at(w / 2 + r * cos((j * Math.PI) / 6), y, 1.25 + r * sin((j * Math.PI) / 6))
          for (let j = 0; j < 6; j++) {
            mesh.quad(shaft(j, b), shaft(j + 1, b), shaft(j + 1, t), shaft(j, t), 0x767675)
            if (street)
              for (let i = 2; i < n; i += 3) {
                const y = b + i * step
                mesh.quad(
                  shaft(j, y, 1.41),
                  shaft(j + 1, y, 1.41),
                  shaft(j + 1, y + 0.12, 1.41),
                  shaft(j, y + 0.12, 1.41),
                  0x393734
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
      const brick = 0xa45243
      if (w < 3.2) {
        field(brick)
      } else if (w >= 4.53 && axial && (w < 5.08 || w > 6.35)) {
        field(0xcdbca9)
        for (let i = 0; i < n; i++) {
          const y = b + step * i
          if (i < n - 4) {
            lights(0.11, 0.89, y + 0.49, y + step - 0.49, 4)
          } else {
            lights(0.026, 0.974, y + 0.17, y + step - 0.22, 5, 0.07, shade)
            shelf(y, 0.53, 0.82, 0xded3bf)
          }
        }
        core(0.5, 0.039, 0xe6dcc9, 0.77)
        cap(0xe5dbc9, 1.08)
      } else {
        field(brick)
        tiers(0.277, 0.728, 2, 0.65)
        if (!axial && w > 5.3) balcony(0xa86755, 0.29)
      }
      break
    }
    case 136: {
      // Braga Park. Paired brick testeros with punched openings.
      if (b > 0) {
        crown(0x9e5c42)
        break
      }
      field(0xc17452)
      if (axial) {
        if (w > 5.15 && w < 7) tiers(0.36, 0.58, 1, 0.46)
      } else if (w > 8) {
        tiers(0.12, 0.86, 4, 0.53, 0.052, 0x35282b)
        balcony(0x8d4632, 0.48)
        core(0.97, 0.08, 0xa5553b)
      } else if (w > 3.5) tiers(0.38, 0.58, 1, 0.51)
      cap(0xcbd1cb, 0.4)
      break
    }
  }
}
