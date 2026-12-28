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
      [-399, 662.5, 11.6],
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
for (const grove of [...frontageTrees.values(), mappedTrees])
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
