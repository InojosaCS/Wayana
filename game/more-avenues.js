// Footprints and facade edges from the existing map. Each height override
// uses the number of visible floors, including the commercial base.
// See docs/more-avenues.md for photographs, camera angles and limitations.
const moreAvenueModels = new Map([
  [
    24219,
    {
      name: 'Torre Empresarial Camcaroní',
      edge: 1,
      type: 'camara',
      height: 27.8,
      colors: ['#4f2c27', '#f2dfc6'],
    },
  ],
  [24583, { name: 'Edificio San Antonio', edge: 3, type: 'antonio', colors: ['#5d423a', '#fff8df'] }],
  [24195, { name: 'Residencias Eliana Marina', edge: 2, type: 'eliana', height: 30.6 }],
  [24196, { name: 'Hotel Olé', edge: 1, type: 'ole', height: 34.6, colors: ['#fffbef', '#95352e'] }],
  [24939, { name: 'Bancaribe', edge: 2, type: 'bank', colors: ['#132f54', '#ffffff'] }],
  [24450, { name: 'Edificio La Meseta', edge: 1, type: 'meseta', height: 22.2 }],
  [24905, { name: 'Edificio Dimeca', edge: 2, type: 'dimeca' }],
  [24395, { name: 'Residencias Cachamay', edge: 16, type: 'cachamay' }],
  [24184, { name: 'Residencias La Mansión', edge: 1, type: 'mansion', height: 23.8 }],
  [24170, { name: 'Residencias Parque Caroní II', edge: 0, type: 'egipto', height: 24.5 }],
  [24173, { name: 'Residencias Parque Caroní III', edge: 3, type: 'italia' }],
  [24850, { name: 'Banco de Venezuela', edge: 3, type: 'venezuela' }],
  [24171, { name: 'Residencias Vista Al Río', edge: 2, type: 'vista', height: 16.5 }],
])
function moreAvenueFace(model, { solid, signs }, at, panel, side, len, h, i, street, tenants) {
  const { edge, sign, type } = model
  const main = i === edge,
    mid = len * 0.5,
    ivory = 0xf2ebdc,
    dark = 0x303841,
    glass = 0x375463
  const band = (y, t, d, c) => panel(0, len, y, t, d, c)
  // All rails and fins stay in the same tile batches. Omit narrow return
  // faces, grille bars, window dividers and lettering on the aerial map.
  const trim = (l, r, b, t, d, c) => {
    panel(l, r, b, t, d, c)
    if (!street) return
    for (const a of [l, r]) solid.quad(at(a, b), at(a, b, d), at(a, t, d), at(a, t), shadedRoof(c))
    for (const y of [b, t])
      solid.quad(at(l, y), at(r, y), at(r, y, d), at(l, y, d), y === b ? shadedRoof(c) : c)
  }
  const plate = (x, y, w, d, id = sign) => {
    if (!street || id < 0) return
    const a = x - (side * w) / 2,
      b = x + (side * w) / 2,
      t = w * 0.094
    signFace(signs, id, at(a, y - t, d), at(b, y - t, d), at(b, y + t, d), at(a, y + t, d))
  }
  const pane = (l, r, b, t, d = 0.1, c = glass, n = 2) => {
    panel(l, r, b, t, d, c)
    if (!street) return
    for (let k = 1; k < n; k++) {
      const x = l + ((r - l) * k) / n
      panel(x - 0.029, x + 0.029, b, t, d + 0.018, 0xa6afb0)
    }
    panel(l, r, b, b + 0.065, d + 0.026, ivory)
  }
  const balcony = (a, b, y, colour = ivory) => {
    trim(a, b, y, y + 0.15, 0.76, colour)
    if (!street) return
    for (const yy of [y + 0.44, y + 0.76, y + 1.08]) panel(a, b, yy, yy + 0.047, 0.75, colour)
    for (let x = a; x < b - 0.04; x += 0.93) panel(x, x + 0.043, y, y + 1.11, 0.74, colour)
  }
  const shops = (top, shade) => {
    band(0.08, top, 0.036, dark)
    const n = Math.max(2, Math.round(len / 4)),
      w = len / n
    for (let j = 0; j < n; j++) {
      const a = j * w
      pane(a + 0.14, a + w - 0.14, 0.22, top - 0.65, 0.062, j % 2 ? 0x405762 : 0x364753, 3)
      panel(a, a + 0.12, 0, top, 0.109, shade)
    }
    trim(0, len, top - 0.84, top, 0.31, shade)
    if (street && tenants && type !== 'venezuela')
      tenants.forEach((id, k) => {
        if (id != null && shopNames[id][0] !== model.name)
          plate(
            (len * (k + 0.5)) / tenants.length,
            top - 0.42,
            Math.min(4, (len * 0.81) / tenants.length),
            0.35,
            id
          )
      })
  }
  if (type === 'bank' || type === 'venezuela') {
    const bdv = type === 'venezuela'
    band(0, h, 0, bdv ? 0xb7ae9b : 0xc4c3bb)
    if (!main) {
      if (!bdv && len > 13) panel(1, len - 1, h * 0.6, h - 0.65, 0.075, 0x515659)
      return
    }
    if (bdv) {
      shops(h, 0xbfb19c)
      const left = mid - len * 0.29 * side,
        right = mid + len * 0.159 * side
      panel(mid, mid + side * mid, h - 1.25, h - 0.24, 0.37, 0xa42730)
      plate(right, h - 0.75, 5.25, 0.42)
      plate(
        left,
        h - 0.75,
        5.1,
        0.42,
        shopNames.findIndex(([name]) => name === 'La Casa de La Caña')
      )
    } else {
      shops(3.27, 0x253850)
      plate(mid, 2.85, 5.34, 0.36)
      for (let j = 0; j < 5; j++) {
        const a = (j * len) / 5
        pane(a + 0.46, a + len / 5 - 0.39, 4.02, h - 0.63, 0.085, 0x595c65, 9)
      }
    }
    return
  }
  if (type === 'cachamay') {
    // The six paired chamfers are actual 3 m edges. Keep their seams
    // continuous across the fold and leave the central stair spine blank.
    band(0, h, 0, 0xd6cbaf)
    const bay = [3, 4, 8, 9, 13, 14, 18, 19, 23, 24, 28, 29].includes(i)
    if (!bay && len < 8) return
    const step = (h - 2.9) / 10
    for (let f = 0; f < 10; f++) {
      const y = 2.9 + step * f
      if (bay) {
        band(y, y + step * 0.36, 0.075, 0xb68d6a)
        pane(
          0,
          len,
          y + step * 0.36,
          y + step - 0.13,
          0.082,
          [0x574a46, 0x765d51, 0x514f51, 0x423e3e][(f + Math.floor(i / 5)) % 4],
          4
        )
        if (street) band(y + step * 0.54, y + step * 0.54 + 0.065, 0.11, 0x554239)
      } else
        pane(
          0.2 * len,
          0.8 * len,
          y + 0.3 * step,
          y + 0.71 * step,
          0.06,
          0x606764,
          Math.ceil(len / 2.5)
        )
    }
    return
  }
  const palette = {
    camara: [0xad6246, 7],
    antonio: [0xd9ae83, 5],
    eliana: [0xe7e0ca, 8],
    ole: [0xd89948, 10],
    meseta: [0xefe8d9, 5],
    dimeca: [0xb6b7a6, 4],
    mansion: [0xe8e6dc, 6],
    egipto: [0xe9e5df, 7],
    italia: [0xefe9dd, 7],
    vista: [0xf3e8d6, 4],
  }
  const [wall, rows] = palette[type]
  const base = type === 'meseta' ? 6.9 : type === 'eliana' ? 6 : 3.68
  const step = (h - base) / rows
  band(0, h, 0, wall)
  if (['mansion', 'vista', 'egipto'].includes(type) && main) {
    pane(mid - 2.6, mid + 2.6, 0.08, 2.65, 0.112, dark, 4)
    trim(mid - 3, mid + 3, 2.57, 2.88, 0.74, wall)
  }
  if (type === 'camara') {
    if (i === 0 || i === 1 || i === 3) shops(base, 0x73453b)
    if (main) plate(mid, base - 0.39, 4.35, 0.38)
    for (let f = 0; f < rows; f++) {
      const y = base + f * step
      if (main || i === 0) {
        if (!f) {
          for (let k = 0; k < 8; k++)
            pane(
              len * (0.13 + k * 0.094),
              len * (0.19 + k * 0.094),
              y + 0.59,
              y + step - 0.52,
              0.11,
              dark,
              1
            )
          trim(0, len, y, y + 0.28, 0.54, 0x78493a)
        } else {
          pane(0.16 * len, 0.84 * len, y + 0.04, y + step - 0.08, 0.12, 0x254549, 8)
          panel(0.16 * len, 0.84 * len, y + 0.44 * step, y + 0.79 * step, 0.15, 0x438584)
          if (street)
            for (let k = 1; k < 8; k++) {
              const x = len * (0.16 + k * 0.085)
              panel(x - 0.043, x + 0.043, y, y + step, 0.16, 0x212e31)
            }
          trim(0.15 * len, 0.85 * len, y, y + 0.17, 0.28, 0x503833)
        }
      } else {
        pane(1, len - 1, y + 0.32, y + 0.73 * step, 0.09, 0x545453, 8)
        trim(0, len, y, y + 0.6, 0.87, 0xba7452)
      }
    }
    if (main || i === 0) {
      trim(0, len, h - 0.6, h, 0.46, 0x794636)
      for (const x of [0.134, 0.84]) trim(x * len, (x + 0.026) * len, base + step, h, 0.42, 0x874734)
    }
  } else if (type === 'ole') {
    if (main || i === 2) {
      pane(0.13 * len, 0.87 * len, 0.23, 2.54, 0.05, dark, 9)
      trim(0, len, 2.36, base, 0.31, 0xb49177)
      plate(mid, 3.01, 6.25, 0.37)
    }
    const narrow = i === 2 || i === 0
    for (let j = 0; j < rows; j++) {
      const y = base + (j + 0.36) * step
      pane(
        (narrow ? 0.306 : 0.1) * len,
        (narrow ? 0.694 : 0.9) * len,
        y,
        y + step * 0.32,
        0.072,
        0x5c5254,
        10
      )
      if (narrow) panel(0.8 * len, 0.826 * len, y, y + 0.5, 0.082, dark)
    }
    for (const x of narrow ? [0.238, 0.708] : [0.12, 0.36, 0.67, 0.82])
      trim(x * len, (x + 0.062) * len, base, h, 0.56, ivory)
    if (narrow)
      for (const x of [0.035, 0.79])
        trim(x * len, (x + 0.175) * len, h - 3.53, h - 0.48, 0.45, 0xc78949)
  } else if (type === 'eliana') {
    band(0, 3.5, 0.028, 0x995745)
    if (len < 10) return
    shops(3.32, 0x925443)
    for (let j = 0; j < 5; j++)
      pane((len * (j + 0.12)) / 5, (len * (j + 0.88)) / 5, 3.81, 5.46, 0.062, 0x5c5e60, 8)
    trim(0, len, 5.74, 6, 0.46, ivory)
    for (let j = 0; j < rows; j++) {
      const y = base + j * step
      for (const x of [0.04, 0.27, 0.55, 0.78]) {
        const l = x * len,
          r = l + len * 0.145
        panel(l, r, y, y + step, 0.055, 0xb5a46b)
        pane(
          l,
          r,
          y + 0.72,
          y + step - 0.18,
          0.1,
          [0x4a5463, 0x7a6669, 0x596477][(j + Math.floor(x * 10)) % 3],
          4
        )
        if (street && (j + Math.floor(10 * x)) % 3 === 0)
          trim(l + 0.17, l + 1, y + 0.58, y + 1.12, 0.33, 0xaaa797)
      }
      for (const x of [0.21, 0.45, 0.49, 0.71, 0.94])
        pane(len * x, len * (x + 0.031), y + 0.4, y + step - 0.68, 0.09, dark)
    }
    for (const a of [0, 0.78]) trim(a * len, (a + 0.22) * len, h - 1.45, h, 0.96, 0xcab996)
  } else if (type === 'meseta' || type === 'dimeca') {
    const hotel = type === 'meseta',
      yellow = 0xd9af68
    if (main || i === 0 || i === 2) shops(3.45, hotel ? yellow : 0x9f9d8d)
    if (hotel) {
      band(3.46, 4.36, 0.045, yellow)
      band(5.96, base, 0.065, yellow)
      if (main) pane(1, len - 1, 4.4, 5.96, 0.1, glass, 12)
    }
    for (let j = 0; j < rows; j++) {
      const y = base + j * step
      if (main && hotel) {
        pane(0.12 * len, 0.88 * len, y + 0.34, y + step - 0.23, 0.075, dark, 7)
        trim(0, len, y, y + 0.96, 0.89, yellow)
        if (street) {
          panel(0, len, y + 1.14, y + 1.21, 0.9, ivory)
          for (let x = 0.12; x < len - 0.1; x += 0.6)
            panel(x, x + 0.05, y + 0.94, y + 1.17, 0.9, ivory)
        }
        trim(mid - 0.32, mid + 0.32, y, y + step, 0.51, ivory)
      } else if (!hotel && i === 3) {
        for (const a of [0.12, 0.55])
          pane(len * a, len * (a + 0.26), y + 0.97, y + 2.04, 0.086, 0x4e5351, 4)
        if (street) panel(len * 0.12, len * 0.38, y + 1.47, y + 1.54, 0.119, 0x717060)
      } else {
        for (const x of [0.19, 0.41, 0.58, 0.81])
          pane(len * x, len * (x + 0.067), y + 0.61, y + step - 0.67)
        if (!hotel && main) trim(mid - 0.12 * len, mid + 0.12 * len, y, y + 1.02, 0.51, wall)
      }
    }
    if (hotel && !main)
      for (const x of [0.26, 0.7]) panel(x * len, (x + 0.051) * len, base, h, 0.043, yellow)
    if (!hotel) trim(0.29 * len, len, h - 0.24, h, 0.52, 0x56574f)
  } else if (type === 'antonio' || type === 'mansion') {
    const villa = type === 'mansion'
    if (main && !villa) shops(base, 0x634232)
    if (main && !villa) trim(mid - 0.07 * len, mid + 0.07 * len, base, h - 0.6, 0.21, 0xa15d45)
    for (let j = 0; j < rows; j++) {
      const y = base + j * step
      if (main || i === (villa ? 3 : 1)) {
        if (!villa) {
          band(y, y + 0.057, 0.075, ivory)
          for (const x of [0.465, 0.512])
            pane(len * x, len * (x + 0.024), y + 0.73, y + step - 0.4, 0.24, dark)
        }
        for (const a of [0.045, 0.82])
          pane(a * len, (a + 0.12) * len, y + 0.57, y + step - 0.63, 0.11, 0x567275)
        for (const a of [0.23, 0.58]) {
          const l = len * a,
            r = l + 0.19 * len
          pane(l, r, y + 0.14, y + step - 0.16, 0.11, 0x3d4244, 4)
          if (villa) trim(l, r, y, y + 0.33, 0.4, ivory)
          else balcony(l, r, y)
        }
      } else {
        if (!villa) band(y, y + step, 0.04, 0xba7156)
        for (const a of [0.21, 0.56]) pane(a * len, (a + 0.17) * len, y + 0.62, y + step - 0.65)
      }
    }
    if (main) trim(0.04 * len, 0.96 * len, h - 0.27, h, 0.86, villa ? wall : 0x9c5d45)
    if (villa && main) {
      const dish = (t) =>
        at(len * 0.83 + 1.76 * Math.cos(t), h + 2.7 + 1.57 * Math.sin(t), -2.8 + 0.82 * Math.sin(t))
      panel(len * 0.83 - 0.09, len * 0.83 + 0.09, h, h + 2.9, -3.32, 0x515158)
      for (let j = 0; j < 12; j++)
        solid.tri(
          at(len * 0.83, h + 2.7, -3.46),
          dish((j * Math.PI) / 6),
          dish(((j + 1) * Math.PI) / 6),
          j % 2 ? 0x9c9f9f : 0xbdbdb8
        )
    }
  } else {
    const third = type === 'italia',
      vista = type === 'vista',
      accent = third ? 0xc58569 : 0xd7b597
    if (main || i === (edge + 2) % 4) {
      const strips = third ? [0.19, 0.73] : vista ? [0.08, 0.78] : [0.15, 0.43, 0.73]
      for (const a of strips) panel(a * len, (a + 0.095) * len, base, h, 0.057, accent)
      for (let j = 0; j < rows; j++) {
        const y = base + j * step
        if (third) {
          for (const a of [0.19, 0.74]) pane(a * len, (a + 0.063) * len, y + 0.71, y + step - 0.71)
          pane(
            0.345 * len,
            0.655 * len,
            y + 0.6,
            y + step - 0.1,
            0.14,
            j % 3 ? 0x394554 : 0x666771,
            6
          )
          trim(0.337 * len, 0.663 * len, y, y + 0.81, 0.64, 0xdac6a6)
        } else if (vista) {
          pane(0.42 * len, 0.58 * len, y + 0.15, y + step - 0.31)
          trim(0.41 * len, 0.59 * len, y, y + 0.85, 0.61, accent)
          for (const a of [0.09, 0.775])
            pane(a * len, (a + 0.127) * len, y + 0.56, y + step - 0.29, 0.13, 0x364461, 3)
        } else if (j >= rows - 2) {
          pane(0.054 * len, 0.946 * len, y + 0.21, y + step - 0.51, 0.092, glass, 25)
          trim(0.036 * len, 0.96 * len, y + step - 0.46, y + step, 0.22, accent)
        } else {
          for (const a of [0.055, 0.22, 0.38, 0.58, 0.75, 0.86])
            pane(a * len, (a + 0.073) * len, y + 0.76, y + step - 0.62)
        }
      }
    } else {
      for (let j = 0; j < rows; j++) {
        const y = base + j * step
        for (const a of [0.15, 0.34, 0.55, 0.74])
          pane(a * len, (a + 0.104) * len, y + 0.57, y + step - 0.53, 0.086, 0x485460)
      }
      if (vista)
        for (const x of [0.02, 0.874]) panel(x * len, (x + 0.107) * len, base, h - 0.52, 0.06, accent)
    }
  }
}
