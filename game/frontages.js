// Edge anchors come from the mapped perimeter. Local +Z points to the sidewalk.
// Each frontage shares the same tile material and lettering sheet as the parks.
function buildFrontages({ site }) {
  // Compressor housings and weathered drain pipes on commercial blocks.
  // These are part of the host building mesh, including the screened fan.
  function condenser(box, x, y, z, c = 0xbab6a9) {
    box(x, z, 1.04, 0.54, y, y + 0.63, c)
    box(x - 0.1, z + 0.29, 0.71, 0.058, y + 0.064, y + 0.56, 0x434a4f)
    for (let j = 0; j < 5; j++)
      box(x - 0.1, z + 0.325, 0.74, 0.046, y + 0.098 + j * 0.1, y + 0.137 + j * 0.1, c)
    box(x + 0.36, z + 0.06, 0.061, 0.06, y - 0.45, y, 0x656461)
  }
  // Slot 9 retains the actual height of each parapet for vertical rain trails.
  function weathered(d, x, z, w, b, t, c, bays) {
    uvQuad(
      d,
      [x - w / 2, b, z],
      [x + w / 2, b, z],
      [x + w / 2, t, z],
      [x - w / 2, t, z],
      c,
      -2304.01,
      0.002,
      -bays + 0.02,
      0.996
    )
  }
  function lintel(box, x, z, w, y, tint) {
    box(x, z, w, 0.39, y, y + 0.19, tint)
    box(x, z - 0.08, w, 0.23, y - 0.079, y, 0x544e4c)
  }
  // Sloping parapet beside the Alta Vista I parking entrance.
  {
    const { d, bar, box, tree, scrub, surface } = site(38, -356, 111, -2.8)
    surface.floor('pavers', -16, 6.28, 82, 4.3, 0.07, 18, 1.1, 0xcbc5b7)
    // A continuous paling fence in front of the sloping brick retaining wall.
    const top = (u) => Math.min(4.42, Math.max(0.25, 1.49 - u * 0.065))
    const sand = 0xd7be94
    for (let i = -12; i < 6; i++) {
      const x = i * 4.16
      box(x, 5.4, 0.11, 0.12, 0.04, 2.63, sand)
      for (let k = 1; k < 24; k++)
        bar([x + (k * 4.16) / 24, 0.28, 5.4], [x + (k * 4.16) / 24, 2.61, 5.4], 0.024, sand)
      for (const h of [0.28, 2.51]) bar([x, h, 5.4], [x + 4.16, h, 5.4], 0.037, sand)
    }
    box(-10, 3.08, 6.4, 1.41, 8.18, 8.62, 0x915d4b)
    box(-10, 3.38, 5.37, 0.16, 8.6, 11, 0xf4f2e7)
    box(-11.96, 3.51, 0.84, 0.03, 8.92, 10.63, 0x40746b)
    for (let i = 0; i < 4; i++)
      box(-9.4, 3.5, 2.72 - i * 0.26, 0.035, 9.22 + i * 0.37, 9.29 + i * 0.37, 0x60777d)
    // Stair landing interrupts the continuous brick parking deck.
    box(-32.2, 2.18, 5.2, 4.61, 4.52, 10.45, 0xb37562)
    box(-32.2, 2.06, 5.16, 4.4, 10.45, 13.92, 0x535052)
    box(-32.2, 2.05, 5.49, 4.68, 13.92, 14.13, 0xb7afa4)
    for (const u of [-34.7, -32.2, -29.7]) box(u, 4.34, 0.1, 0.11, 10, 14.08, 0xddd6c2)
    for (const x of [-28, -19, -10]) {
      d.pole(x, 0, 6.12, 0.062, 10.03, 0x8b8580)
      bar([x, 10, 6.12], [x + 1.14, 10.33, 6.12], 0.055, 0x928c80)
      box(x + 1.26, 6.12, 0.48, 0.21, 10.21, 10.36, 0x574e47)
    }
    for (let j = -12; j < 6; j++) {
      const x = j * 4.16
      const end = x + 4.16
      d.quad([x, 0, 3.3], [end, 0, 3.3], [end, top(end), 3.3], [x, top(x), 3.3], 0xc98973)
      for (const h of [0, 0.37, 0.7])
        bar(
          [x, top(x) + h, 3.31],
          [end, top(end) + h, 3.31],
          h ? 0.038 : 0.105,
          h ? 0x514d4a : 0xbdafa4
        )
      d.pole(x, 0, 3.32, 0.044, top(x) + 0.74, 0x574e46)
      for (let u = 0; u < 4; u++) scrub(x + u, 4.15, 0.47 + 0.2 * sin(x * u), 0x9ca353)
      if (j % 2 === 0) {
        box(x, 6.27, 2.7, 1.46, 0, 0.31, 0xa29587)
        tree(x, 6.24, 4.71 + 0.32 * cos(x))
      }
      box(x, 8.14, 4.15, 0.29, 0, 0.18, j % 2 ? 0xcbad67 : 0x9e9585)
    }
  }
  {
    const { box, scrub, tree, bar } = site(39, -625, 319, 0.344, 103)
    // Dark service gallery and the white roof over the open parking floor.
    box(0, 1.1, 119, 2.86, 3.57, 3.85, 0x726b65)
    for (let j = -7; j <= 7; j++) {
      const x = j * 7.42
      box(x, 1.72, 0.37, 0.52, 0, 3.61, 0xae9e91)
      for (const h of [3.19, 3.32]) bar([x - 3.71, h, 1.78], [x + 3.71, h, 1.78], 0.055, 0x59554d)
      if (j % 3 === 0) tree(x, 3.6, 6.99 + 1.45 * cos(j))
      if (Math.abs(j) > 1 && j % 4 !== 1) tree(x + 2.8, 15.9, 6.1 + 1.34 * sin(j))
      for (let k = 0; k < 4; k++) scrub(x + k * 1.76, 17, 0.81 + 0.3 * sin(j + k))
    }
  }
  {
    const { box, scrub, flat, bar, d, face } = site(45, 178, 289, 1.05)
    // Naraya's low walls wrap the chamfer before the two uphill façades.
    for (const [x, z, tx, tz] of [
      [-0.87, 0.73, -0.754, -0.657],
      [3.56, 0.68, 0.655, -0.756],
    ]) {
      const side = Math.sign(tx)
      const edge = (u, h, v) => [x + tx * u - side * tz * v, h, z + tz * u + side * tx * v]
      const run = 28
      const span = (b, t, depth, c) =>
        d.quad(edge(0, b, depth), edge(run, b, depth), edge(run, t, depth), edge(0, t, depth), c)
      span(3.15, 9.4, 0.13, 0x27282b)
      for (const [bottom, top] of [
        [3.15, 4.33],
        [5.78, 6.86],
        [7.95, 9.39],
      ]) {
        span(bottom, top, 0.48, 0xafada4)
        d.quad(
          edge(0, bottom, 0.48),
          edge(run, bottom, 0.48),
          edge(run, bottom, -4),
          edge(0, bottom, -4),
          0x76716b
        )
        d.quad(
          edge(0, top, 0.48),
          edge(run, top, 0.48),
          edge(run, top, -4),
          edge(0, top, -4),
          0xb4afa7
        )
        for (const u of [0, run])
          d.quad(
            edge(u, bottom, 0.48),
            edge(u, top, 0.48),
            edge(u, top, -4),
            edge(u, bottom, -4),
            0xa39e95
          )
      }
      for (const y of [6.9, 7.15, 9.42]) bar(edge(0, y, 0.53), edge(run, y, 0.53), 0.044, 0x676460)
      for (let i = 0; i <= 6; i++) {
        const u = (i * run) / 6
        bar(edge(u, 0.03, 0.56), edge(u, 9.39, 0.56), 0.126, 0xb7b4ab)
        for (let j = 1; j < 4 && i < 6; j++) {
          const q = u + (j * run) / 24
          bar(edge(q, 4.34, 0.18), edge(q, 5.78, 0.18), 0.035, 0x5c5d5c)
        }
      }
    }
    box(1.32, 0.52, 5.02, 1.23, 3.15, 9.39, 0xb2b0a5)
    for (const [b, t] of [
      [4.33, 5.78],
      [6.86, 7.95],
    ])
      face(1.32, 1.16, 4.84, b, t, 0x242c32)
    for (const x of [-1.17, 3.81]) box(x, 0.96, 0.39, 0.83, 0.08, 9.39, 0xbab7aa)
    for (const x of [-9.55, 12.44]) {
      d.pole(x, 0.08, 3.93, 0.081, 7.25, 0xcca654)
      box(x, 3.94, 0.83, 0.17, 4.24, 7.27, 0x9f3634)
      for (let j = 0; j < 5; j++) face(x, 4.04, 0.52, 4.94 + j * 0.32, 5.02 + j * 0.32, 0xe7d7c8)
    }
    flat(-4.3, 2.83, 23, 5.05, 0.097, 0x988e80)
    for (let j = 0; j < 8; j++) {
      const x = 4.7 - j * 2.44
      box(x, 4.44, 2.38, 0.29, 0, 0.19, j % 3 ? 0xc3a05d : 0x8f8178)
      if (j > 2) scrub(x, 3.06, 0.7 + 0.3 * cos(j))
    }
    for (const x of [-3, 1, 5]) {
      box(x, 4.2, 0.21, 0.24, 0, 1.2, 0xcc8732)
      box(x, 4.2, 0.22, 0.25, 0.83, 1.01, 0xdad1bf)
    }
    for (const x of [-11, -6, -1]) box(x, 2.71, 4.88, 0.43, 0.05, 0.56, 0x9d907b)
  }
  // Tamanaco I and II share a profile but differ at sidewalk level.
  {
    const { box, surface, bar, d } = site(108, -336.45, 45.05, 0.348, 44)
    for (const x of [-7.41, 6.89]) {
      surface.wall('shutter', x, 1.19, 4.3, 0.12, 2.61, 2.65, 1.34, 0xbdb7b3)
      box(x, 1.18, 4.51, 0.54, 2.63, 2.96, 0x746962)
      for (let i = -7; i <= 7; i++)
        bar([x + i * 0.29, 0.09, 1.27], [x + i * 0.29, 2.62, 1.27], 0.017, 0x403f42)
    }
    for (let j = 0; j < 5; j++) {
      const x = j * 4.48 - 8.96
      condenser(box, x, 6.11, 0.78)
      d.pole(x, 0.05, 1.07, 0.047, 8.85, 0xaaa79b)
    }
  }
  {
    const { box, bar, d, tree, scrub } = site(124, -407.1, 70.55, 0.348, 47)
    const sand = 0xe3d3b8
    for (const s of [-1, 1]) {
      const x = s * 6.37
      box(x, 3.17, 8.39, 0.36, 0, 0.49, 0xb38a73)
      for (let j = -4; j <= 4; j++) box(x + j, 3.12, 0.099, 0.14, 0.49, 2.77, sand)
      for (let k = -23; k <= 23; k++)
        bar([x + k * 0.18, 0.48, 3.17], [x + k * 0.18, 2.61, 3.17], 0.024, sand)
      for (const h of [1.78, 2.49]) bar([x - 4.17, h, 3.17], [x + 4.17, h, 3.17], 0.046, sand)
      for (let k = 0; k < 8; k++) scrub(x - 3.5 + k, 2.35, 1.77 + 0.42 * sin(k * 6.8), 0x82914c)
    }
    tree(6.5, 2.61, 8.94, true)
    d.pole(-9.72, 0, 3.73, 0.08, 7.16, 0x898178)
    const arc = (t) => [-8.17 - 1.55 * cos(t), 7.14 + 1.59 * sin(t), 3.73]
    for (let i = 0; i < 8; i++) bar(arc(i * 0.2), arc((i + 1) * 0.2), 0.061, 0x938d80)
    box(-7.91, 3.73, 0.76, 0.27, 8.64, 8.81, 0x56585d)
  }
  {
    const { tree, scrub, flat, d, box } = site(132, -377, 627, 0.345, 47)
    flat(-1, 3.42, 35.5, 3.11, 0.089, 0x898884)
    for (let i = -3; i < 3; i++) flat(3 + 6 * i, 3.42, 0.09, 2.75, 0.102, 0xe5d3b1)
    for (const s of [-1, 1]) {
      tree(16 * s, 2.27, 9.44 + s * 1.29)
      d.pole(16 * s, 0, 4.8, 0.091, 8.89, 0x837c70)
      box(16 * s, 5.31, 0.21, 1.26, 8.86, 8.98, 0x74716f)
      for (let j = 0; j < 6; j++) scrub((6 + j) * s, 1.7, 0.9 + 0.29 * sin(j * 8))
    }
  }
  // Planting strips along the two office complexes.
  for (const [id, x, z, yaw, run, depth] of [
    [100, 279.7, 88, 0.345, 11, 2],
    [80, 429, 107, 1.23, 5, 10.45],
  ]) {
    const { tree, scrub, box } = site(id, x, z, yaw, 64)
    for (let k = -run; k <= run; k++) {
      if (Math.abs(k) < 2) continue
      const u = 3.21 * k
      box(u, depth, 3.12, 1.17, 0, 0.38, 0xafa28a)
      if (k % 2 === 0) tree(u, depth, 7.46 + sin(k * 3.77) * 2.39)
      for (let i = -1; i <= 1; i++) scrub(u + i, depth, 1.78 + cos(i * k) * 0.51, 0x7e924e)
    }
  }
  // Babilonia's external gallery runs across the glass podium.
  {
    const { box, bar, windows, tree, d, surface, scrub } = site(46, 61.95, 253.45, 0.334)
    for (let j = 0; j < 3; j++) {
      const y = 10.89 + 3.43 * j
      box(0, 0.55, 49, 2.01, y, y + 0.38, 0xafa99e)
      windows(0, 0.92, 47, y + 0.42, y + 2.97, 0x535353, 26, 1)
      box(0, 1.44, 49, 0.6, y + 3.08, y + 3.46, 0xbdb4a2)
      for (let u = -6; u <= 6; u++) {
        const x = u * 4
        box(x, 1.23, 0.57, 0.82, y + 0.26, y + 3.2, 0x9c968b)
        bar([x, y + 2.27, 1.48], [x + 1.1, y + 3.08, 1.48], 0.11, 0xc2b8a9)
      }
      for (let k = 0; k < 3; k++)
        bar([-24, y + 0.86 + k * 0.15, 1.79], [24, y + 0.86 + k * 0.15, 1.79], 0.04, 0x68615b)
    }
    box(0, 1.7, 40, 3.8, 3.3, 3.78, 0xb7a697)
    for (let j = -3; j <= 3; j++) d.pole(j * 6, 0, 4, 0.29, 3.54, 0xd5c8b2)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.8
      if (i % 2) condenser(box, x, 12.48, 1.87)
      for (let j = 0; j < 3; j++) {
        const y = 11.2 + j * 3.43
        box(x, 1.92, 0.13, 1.07, y - 0.24, y + 0.15, 0x443b32)
        box(x, 1.99, 0.12, 0.13, y, y + 2.79, 0x897865)
      }
      box(x, 5.17, 4.72, 0.81, 0.04, 0.41, 0xa2988b)
      for (let k = -1; k <= 1; k++) tree(x + 1.34 * k, 5.18, 1.47 + 0.36 * sin(k + i))
    }
    // Guard booth and planted stone plinth next to the access.
    for (const x of [12.6, 17.8]) box(x, 4.81, 0.76, 3.55, 0, 3.78, 0xd0c4b4)
    box(15.2, 5.38, 6, 0.47, 0, 1.19, 0xcfc5af)
    windows(15.2, 5.65, 4.52, 1.16, 3.52, 0x323a3f, 4, 1)
    box(15.2, 4.63, 7.44, 4.73, 3.49, 4.63, 0xb6ab9a)
    surface.wall('concrete', 15.2, 7.01, 7.43, 3.51, 4.63, 3.7, 0.6, 0xb8ad9d)
    box(14.44, 7.7, 8.8, 1.33, 0, 0.43, 0xa89881)
    surface.wall('rubble', 14.44, 8.38, 8.79, 0.06, 0.42, 3.6, 0.28)
    for (let k = 0; k < 15; k++) scrub(10.67 + k * 0.53, 7.7, 1.03 + sin(k * 9.2) * 0.23, 0x95a05c)
    for (let j = 0; j < 3; j++) {
      const y = 10.89 + 3.43 * j
      box(0, 1.71, 49, 1.07, y, y + 0.17, 0x726656)
      for (let k = -5; k <= 5; k++) {
        const x = 4 * k
        box(x, 2, 1.74, 1.04, y, y + 0.24, 0xc9baa8)
        bar([x - 0.82, y, 2.33], [x, y - 0.61, 1.88], 0.081, 0x594d47)
        bar([x + 0.82, y, 2.33], [x, y - 0.61, 1.88], 0.081, 0x594d47)
      }
    }
    tree(10.26, 8.17, 25.7, true)
  }
  const paper = 0xf1eadc,
    steel = 0x697579,
    ink = 0x242831,
    stone = 0xb6aba0
  function railing({ d, bar }, z, w, h, color, gap = 0) {
    for (let i = -w; i <= w; i += 0.22) if (Math.abs(i) > gap) d.pole(i, 0, z, 0.024, h, color)
    for (const side of [-1, 1])
      for (const y of [0.25, h - 0.11]) bar([side * gap, y, z], [side * w, y, z], 0.044, color)
  }
  // The emergency canopy sits on the short southeast return of Clínica Chilemex.
  {
    const { box, windows, flat, label, tree, surface, scrub, d } = site(96, 614, -839, -0.746, 58)
    const sand = 0xe8c9aa
    flat(0, 6, 24, 14, 0.072, 0xbcb6ac)
    box(0, 0.4, 20, 1.5, 0, 8, sand)
    windows(0.13, 1.24, 4, 0.05, 3.4, ink, 3, 1)
    for (let j = 0; j < 18; j++)
      box(1, 5.33, 8.21, 0.04, 3.41 + j * 0.114, 3.425 + j * 0.114, 0xad7959)
    windows(-4, 1.23, 8, 0.4, 3.4, 0x49605b, 5, 1)
    box(1, 2.99, 8.2, 4.66, 3.4, 5.48, 0xcaa282)
    box(-2.64, 4.74, 0.61, 0.78, 0, 3.44, sand)
    surface.wall('ceramic', -2.64, 5.15, 0.62, 0.06, 3.41, 0.48, 2.3, 0xffe3c9)
    for (const x of [-2.41, 0, 2.41]) {
      box(x, 1.34, 0.24, 0.22, 0, 3.45, 0xcb9872)
      box(x, 1.34, 2.36, 0.23, 2.62, 2.79, sand)
    }
    box(7.86, 1.88, 5.52, 3.87, 8.62, 8.87, 0x4f6843)
    for (let j = 0; j < 13; j++) box(5.2 + j * 0.447, 2.52, 0.053, 2.95, 8.45, 8.62, 0x96af70)
    box(-4.43, 5.49, 4.34, 1.01, 0, 0.51, 0xe6d8ba)
    for (let i = 0; i < 10; i++) scrub(-6.48 + i * 0.43, 5.54, 0.86 + 0.08 * cos(i), 0xbec674)
    box(4, 5, 1.5, 1.65, 0, 3.6, sand)
    for (const [x, z, w, b, t] of [
      [1, 5.331, 8.2, 3.41, 5.48],
      [4, 5.84, 1.51, 0, 3.64],
      [0, 1.21, 20, 3.42, 7.99],
    ]) {
      surface.wall('ceramic', x, z, w, b, t, w / 2.1, (t - b) / 1.64, 0xeec9aa)
    }
    surface.floor('pavers', 0, 6, 20, 10, 0.075, 5, 2.5)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++)
        scrub(s * (4.66 + i * 0.46), 5.47, 0.92 + 0.35 * cos(32 * i), 0xc4d280)
      d.pole(s * 3, 0, 8.9, 0.03, 1.3, 0x565653)
      box(s * 3, 8.9, 0.55, 0.063, 1.14, 1.49, 0xf2d536)
      box(s * 3, 8.9, 0.58, 0.42, 0, 0.083, 0x202327)
    }
    for (let k = 0; k < 10; k++) box(1, 5.36 - k * 0.32, 8, 0.06, 3.31, 3.41, 0xb57c60)
    label('EMERGENCIA', 1, 6.99, 2.24, 5.32, 0.77, null, '#a92730')
    label('CLÍNICA CHILEMEX', 1, 9.42, 0.44, 6.3, 0.92, '#ddbda3', '#406557')
    box(-5, 4.6, 6, 0.66, 0, 0.57, stone)
    for (let i = -7; i <= -4; i++) tree(i, 4.7, 2.55, true)
    tree(7, 5, 4.4, true)
    flat(0, 9, 19, 0.26, 0.081, 0xe8b641)
    // Open end of the ambulance bay, with a green steel return behind it.
    for (let i = 0; i < 3; i++) {
      box(7.42, 1.99, 4.47, 1.61, 2.24 + i * 2.21, 2.47 + i * 2.21, 0x598456)
      windows(7.42, 1.37, 4.25, 2.46 + i * 2.21, 4.36 + i * 2.21, 0x314236, 4, 1)
    }
    for (let x of [5.28, 7.44, 9.56]) box(x, 2.69, 0.25, 0.32, 0.03, 8.91, 0x96ac67)
    for (let i = -5; i <= 5; i++) flat(i, 10, 0.12, 2, 0.083, 0xf9e2aa)
  }
  {
    const { box, label, flat, windows, scrub, face } = site(94, 1335.3, -2703.3, 0.91)
    box(0, 0.15, 24, 1.25, 0, 6, 0xe7e9e6)
    label('Hospital Dr. Américo Babó', 0.75, 4.92, 0.84, 17.4, 1.86, '#efeee8', '#872031')
    label('FMO', -9.6, 4.92, 0.85, 2.65, 1.88, '#efeee8', '#872031')
    box(0, 0.7, 24, 0.37, 3.86, 4, 0x872031)
    for (let i = -3; i <= 3; i++) {
      windows(i * 3.4, 0.82, 1.78, 1.16, 3.33, 0x929997, 2, 1)
      box(i * 3.4, 0.83, 1.94, 0.29, 1.05, 1.15, paper)
      flat(i * 3.4, 6, 0.16, 5, 0.065, 0xf3bc51)
      box(i * 3.4, 0.858, 0.066, 0.04, 1.14, 3.44, paper)
      face(i * 3.4, 0.866, 1.82, 2.98, 3.06, 0xbec5bf)
      for (const side of [-1, 1]) box(i * 3.4 + side * 0.91, 0.83, 0.061, 0.12, 1.07, 3.48, 0xdfddd8)
      if (i % 2 === 0) {
        flat(i * 3.4, 2.47, 1.32, 1, 0.085, 0x665343)
        scrub(i * 3.4, 2.5, 0.97, 0x98b478)
      }
    }
    flat(0, 2.15, 24, 2.6, 0.079, stone)
    box(0, 3.5, 24, 0.2, 0.02, 0.13, 0xf2bf34)
  }
  {
    const { box, face, label, flat, windows, scrub } = site(113, -90.5, 310.8, -0.344, 36)
    box(-1, 0.8, 20, 1.25, 0, 7.9, 0x75b52a)
    flat(0, 3, 22, 4, 0.095, stone)
    for (let j = 0; j < 22; j++) box(3.6 + j * 0.128, 1.81, 0.055, 0.36, 0.48, 6.48, paper)
    for (let i = 0; i < 24; i++)
      scrub(1 + i * 0.31, 6.21, 0.54 + 0.16 * cos(i * 14), i % 2 === 0 ? 0xe379aa : 0x9f708b)
    box(0, 1.88, 22, 0.79, 7.01, 7.55, 0xb4aca1)
    for (const x of [-9, -4.8, -1, 6]) windows(x, 1.51, 3.26, 5.36, 7.35, 0x373940, 1, 1)
    for (const x of [-9, -4, -0.75]) {
      box(x, 1.47, 2.86, 0.17, 0.02, 3.1, paper)
      windows(x, 1.6, 2.61, 0.12, 2.98, 0x344753, 2, 1)
    }
    box(2.3, 1.54, 2.26, 0.19, 0, 3.11, 0xb55137)
    for (const x of [1.58, 2.3, 3.02]) windows(x, 1.66, 0.55, 1.1, 2.86, 0x332c2b, 1, 3)
    face(6.6, 1.57, 4.6, 0.15, 7.9, 0x696e6b)
    for (let j = 0; j < 19; j++) box(4.36 + j * 0.25, 1.65, 0.114, 0.35, 0.12, 7.96, paper)
    label('Sala de Arte', -3.14, 3.8, 1.61, 4.44, 0.82, null)
    label('Sidor', 0.08, 3.8, 1.61, 1.9, 0.82, null, '#b62e37')
    box(-1, 1.4, 21, 0.88, 7.77, 8.52, 0xc6c0b8)
  }
  {
    const { box, face, label, windows, flat, d, surface } = site(56, 1519.85, -2471.65, -2.03, 48)
    box(0, -0.63, 42, 2, 0.08, 6.34, 0xdbc899)
    face(0, 0.42, 42, 3.38, 6.32, 0x351f21)
    for (let i = -65; i <= 65; i++) box(i * 0.31, 0.46, 0.054, 0.23, 3.37, 6.4, 0x9e5341)
    for (let i = 0; i <= 10; i++) box(0, 0.46, 41, 0.18, 3.39 + i * 0.284, 3.46 + i * 0.284, 0x954737)
    box(0, 0.48, 41, 0.65, 6.28, 6.48, 0x686d69)
    flat(0, 5, 35, 11, 0.091, 0xbca587)
    for (let i = -4; i <= 4; i++) flat(i * 3, 5, 0.12, 10, 0.094, 0xeab238)
    box(0, 0.42, 7, 0.58, 0.05, 3.86, 0x853337)
    // Rolled blue shutter and the rust band above the worn threshold.
    surface.wall('shutter', 0, 0.94, 5.52, 0.22, 2.95, 1, 1, 0x81a8d1)
    for (let i = 0; i < 17; i++) {
      const x = -2.57 + i * 0.321
      face(x, 0.961, 0.331, 0.18, 0.47 + 0.09 * sin(i * 2.72), i % 3 ? 0x6c4231 : 0x57362a)
      face(x, 0.977, 0.31, 0.27, 0.33, 0x97705a)
    }
    for (let i = -8; i <= 8; i++)
      for (const y of [3.83, 4.89]) face(i * 0.338, 0.763, 0.14, y, y + 0.041, 0xa63237)
    for (const x of [-2.92, 2.92])
      for (let i = 0; i < 4; i++) face(x, 0.765, 0.06, 3.98 + i * 0.24, 4.1 + i * 0.24, 0xaa383a)
    for (let i = 0; i < 10; i++) {
      const f = i / 10
      box(2.96 + 2 * f, 2.28, 2.59, 0.19, 3.51 + f * 0.21, 3.57 + f * 0.21, 0x595654, 0x716e67, -0.39)
    }
    surface.floor('pavement', 1, 5, 16, 9, 0.08, 4, 3, 0xc5aea2)
    for (const x of [-4.11, -3.64]) d.pole(x, 0, 3.51, 0.022, 1.41, 0x953236)
    box(-3.87, 3.5, 0.81, 0.043, 0.39, 1.57, 0x9f3431)
    label(['SI', 'HAY', 'POLLO'], -3.87, 1, 3.537, 0.75, 1.11, '#f0ef1b', '#312122', '900')
    label('PESCADERÍA', 0, 4.36, 0.73, 6, 1.21, '#d6d3bf', '#4a5359')
    surface.wall('concrete', -5.51, 0.78, 4.08, 0.11, 3.34, 1.81, 1.46, 0xd3c5af)
    face(-5.18, 0.8, 1.07, 1.83, 2.49, ink)
    for (let j = 0; j < 8; j++) face(-5.62 + 0.12 * j, 0.82, 0.036, 1.84, 2.48, 0x625748)
    box(0, 1.51, 6.19, 1.48, 0.15, 0.24, 0x886447)
    for (const x of [-3.12, 3.12]) box(x, 1.22, 0.28, 1.94, 0.06, 0.44, 0xb68a66)
    box(8, 2.4, 8, 4.5, 0, 3.62, 0x335072)
    windows(8, 4.72, 4.39, 0.1, 2.6, 0x1e3441, 7, 1)
    box(8, 3.31, 8.4, 6.4, 3.27, 3.49, 0x555553)
    for (const x of [4, 12]) d.pole(x, 0, 6.2, 0.074, 3.35, ink)
  }
  {
    const { box, flat, label, d, face, bar } = site(58, 781.5, -950.8, Math.PI - 0.493, 25)
    // Reclaimed wood in staggered courses. A single backboard closes
    // the joints. Only the exposed faces need individual colours.
    const wood = [0x5d3525, 0x8b5335, 0x7f4328, 0x995133, 0x874227, 0x573b30, 0xb68050, 0xc79a69]
    box(0, 0.35, 9.6, 0.16, 0.06, 4.12, 0x33221c)
    for (let j = 0; j < 31; j++) {
      const y = 0.13 * j + 0.09
      let n = 0
      for (let x = -4.8; x < 4.79; n++) {
        const k = sin(n * 5.81 + j * 3.42)
        const w = Math.min(4.8 - x, 0.46 + 0.24 * k + 0.16 * cos(j * 2 + n * 0.87))
        const z = 0.457 + 0.012 * k
        face(
          x + w / 2,
          z,
          w - 0.005,
          y,
          y + 0.126,
          wood[Math.abs(Math.floor(137 * sin(j * 28 + n * 11.1))) % 8]
        )
        if ((n + j) % 2 === 0) face(x + w * 0.4, z + 0.003, w * 0.64, y + 0.04, y + 0.045, 0x724329)
        x += w
      }
    }
    label('C I V E T A', -0.25, 2.93, 0.59, 3.96, 1.35, null, '#c09771', '900', true)
    // Pendant bulbs terminate just below the slatted ceiling.
    for (const x of [-2.18, 1.75, 3.22]) {
      const y = 3.27 + 0.12 * sin(x * 2)
      d.pole(x, y, 1.72, 0.008, 3.97 - y, ink)
      d.pole(x, y - 0.06, 1.72, 0.031, 0.069, 0x493320)
      d.pole(x, y - 0.16, 1.72, 0.048, 0.104, 0xfff0b6)
    }
    // Shelving, frames, slatted canopy and table settings.
    for (let n = 0; n < 18; n++) box(-3.6 + n * 0.41, 1.26, 0.24, 2.12, 3.91, 4.04, 0xcea477)
    for (let j = 0; j < 8; j++) box(2.85, 1.43 + j * 0.158, 1.69, 0.1, 3.59, 3.68, 0xa97846)
    for (const x of [-0.54, 1.02, 2.33]) box(x, 0.54, 0.09, 0.16, 0.1, 2.26, 0x48332b)
    for (const y of [0.91, 2.26]) box(0.93, 0.56, 2.99, 0.21, y, y + 0.082, 0x593529)
    for (let n = 0; n < 9; n++) {
      const x = -0.38 + n * 0.15
      box(x, 0.61, 0.072, 0.097, 1.48, 1.71 + cos(n) * 0.067, [0x60362b, 0x513a29, 0x38412f][n % 3])
      face(x, 0.665, 0.064, 1.57, 1.64, 0xeece96)
    }
    bar([-0.6, 1.46, 0.68], [1.07, 1.46, 0.68], 0.027, ink)
    for (let i = -3; i <= 3; i += 2) {
      box(i, 2, 1.34, 0.79, 0.84, 0.92, 0xb27948)
      for (let j = 0; j < 5; j++)
        flat(i, 1.69 + j * 0.154, 1.29, 0.146, 0.928, [0xac734a, 0xda9956, 0xc48548][j % 3])
      for (const side of [-1, 1]) {
        const u = i + 0.38 * side
        d.pole(u, 0.93, 2, 0.127, 0.015, 0xeee1cb)
        d.pole(u, 0.946, 2, 0.1, 0.012, 0xc2ae9d)
        d.pole(u, 0.93, 1.74, 0.041, 0.117, 0xb48454)
        d.pole(u, 1.047, 1.74, 0.042, 0.022, 0xeee4d3)
        flat(u + 0.17 * side, 2, 0.021, 0.227, 0.937, 0xe1d6cc)
      }
      box(i - 0.29, 1.78, 0.143, 0.041, 0.929, 1.16, 0x392d27)
      face(i - 0.29, 1.805, 0.095, 1.025, 1.12, 0xf3ead3)
      face(i - 0.29, 1.812, 0.067, 1.039, 1.11, 0x221f24)
      const x = i + 0.17
      d.pole(x, 0.929, 1.7, 0.049, 0.208, 0x996348)
      box(i, 1.72, 0.14, 0.09, 0.929, 1.12, 0xc9ad91)
      box(i, 1.72, 0.1, 0.061, 1.12, 1.16, 0xf4f0e6)
      for (const x of [-0.58, 0.58])
        for (const z of [-0.32, 0.32]) d.pole(i + x, 0, 2 + z, 0.031, 0.85, ink)
      for (const x of [-0.95, 0.95]) {
        box(i + x, 2, 0.5, 0.55, 0.49, 0.55, ink)
        box(i + x, 2, 0.485, 0.526, 0.55, 0.61, 0x672b23)
        for (const y of [0.79, 0.94, 1.09]) box(i + x * 1.2, 2, 0.04, 0.55, y, y + 0.08, ink)
        for (const z of [-0.23, 0.23]) d.pole(i + x * 1.2, 0, 2 + z, 0.031, 1.16, ink)
      }
    }
    flat(0, 1, 9, 1, 0.096, stone)
  }
  // Coromoto in Los Olivos. Pale masonry around a separate open belfry.
  {
    const a = site(71, 1783, 1303.3, 2.64, 61)
    const { box, flat, d, bar, band, face, windows, tree } = a
    const ochre = 0xd8b476,
      brick = 0xaa7850
    flat(0, 5, 36, 11, 0.101, 0x7b883d)
    flat(0, 5, 6, 11, 0.109, stone)
    box(0, 0.62, 22, 3, 0, 8.2, ochre)
    for (const x of [-9, -6, 6, 9]) windows(x, 2.22, 1.45, 0.68, 6.73, 0x3c4245, 2, 4)
    for (const x of [-10.6, -7.6, -4.5, 4.5, 7.6, 10.6]) box(x, 2.33, 0.38, 0.57, 0, 8, paper)
    for (const y of [7.56, 8.12]) box(0, 2.05, 23, 1.55, y, y + 0.24, paper)
    for (const [r, y, H, c] of [
      [4.7, 0, 7.75, ochre],
      [5.1, 7.6, 8.03, paper],
      [4.84, 8.03, 8.4, ochre],
      [5.05, 8.4, 8.56, paper],
    ])
      band(0, 1, r, y, r, H, c, 28)
    face(0, 5.79, 3.5, 0, 4.75, 0x674231)
    for (let j = -8; j < 8; j++) {
      const y = (i) => 4.75 + Math.sqrt(64 - i * i) * 0.19
      d.quad(
        [j * 0.22, 4.72, 5.8],
        [j * 0.22 + 0.22, 4.72, 5.8],
        [j * 0.22 + 0.22, y(j + 1), 5.8],
        [j * 0.22, y(j), 5.8],
        ink
      )
      bar([j * 0.22, y(j), 5.83], [j * 0.22 + 0.22, y(j + 1), 5.83], 0.072, paper)
    }
    for (const y of [0, 6.4, 13, 19.6]) {
      box(15, 2, 5.15, 5.15, y, y + 0.33, paper)
      box(15, 2, 4.72, 4.72, y + 0.33, y + 6.4, brick)
      for (const sign of [-1, 1]) {
        box(15, 2 + 2.37 * sign, 1.63, 0.07, y + 0.37, y + 5.69, 0x524b42)
        box(15 + 2.36 * sign, 2, 0.07, 1.72, y + 0.37, y + 5.69, 0x524b42)
        for (const r of [-1, 1]) {
          box(15 + r * 2.32, 2 + sign * 2.32, 0.38, 0.38, y, y + 6.42, paper)
          box(15 + r * 0.91, 2 + sign * 2.38, 0.17, 0.15, y + 0.37, y + 5.7, paper)
        }
      }
    }
    for (const r of [-1, 1])
      for (const q of [-1, 1]) box(15 + 2.25 * r, 2 + 2.25 * q, 0.38, 0.38, 26, 28.83, paper)
    box(15, 2, 5.6, 5.6, 25.89, 26.38, paper)
    box(15, 2, 5.8, 5.8, 28.8, 29.15, paper)
    band(15, 2, 3.1, 29.15, 0, 30.5, stone, 8)
    d.pole(15, 30.4, 2, 0.08, 2, ink)
    box(15, 2, 1.24, 0.13, 31.68, 31.83, ink)
    // Ventilated bell screens and stone sills.
    for (const h of [0, 6.4, 13, 19.6]) {
      a.surface.wall('brick', 15, 4.37, 4.57, h + 0.39, h + 6.37, 2.5, 4, 0xb4ab99)
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 18; j++)
          box(15, 2 + sign * 2.48, 1.4, 0.18, h + 0.62 + j * 0.28, h + 0.71 + j * 0.28, 0x998771)
        box(15 + sign * 2.15, 2, 0.23, 5, h + 0.31, h + 6.4, paper)
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) a.scrub(side * (3 + i * 1.93), 8.24, 0.84 + sin(i) * 0.37)
      for (let k = 0; k < 4; k++)
        box(side * (0.11 + 0.43 * k), 5.83, 0.052, 0.15, 0.13, 4.72, 0x442821)
    }
    railing(a, 9.42, 19, 2.5, 0xdbd9d1, 2.3)
    tree(-16, 3, 13)
    tree(21, 4, 12)
  }

  // Place communication masts on the highest *mapped part* of each building.
  // Each lattice is part of its site's static batch and costs no draw per bar.
  function mast(a, x, z, y, h, w = 1.2) {
    const { bar, d } = a
    for (const i of [-1, 1]) {
      const u = x + (i * w) / 2
      bar([u, y, z], [x + i * w * 0.26, y + h, z], 0.066, steel)
      for (let j = 0; j < 7; j++) {
        const v = y + (j * h) / 7
        bar(
          [x + i * w * (0.5 - j * 0.034), v, z],
          [x - i * w * (0.5 - (j + 1) * 0.034), v + h / 7, z],
          0.043,
          stone
        )
      }
      if (h > 7) {
        const m = y + h * 0.67
        for (let j = 0; j < 12; j++) {
          const at = (k) => [
            u + 1.2 * i + 0.85 * cos((k * TAU) / 12),
            m + 0.85 * sin((k * TAU) / 12),
            z + 0.16,
          ]
          d.tri([u + 1.2 * i, m, z], at(j), at(j + 1), paper)
        }
        bar([u, m, z], [u + 1.2 * i, m, z], 0.061, steel)
      }
    }
    d.pole(x, y + h - 0.1, z, 0.053, 2.1, ink)
  }
  {
    const { d, box, face, windows, bar, tree } = site(83, -324, 264, -2.799)
    // The retail plinth projects past the upper floors. Split the dark return
    // at the entrance and span the glass doors with a stepped slab.
    box(0, 1, 37, 4, 0, 6.95, 0x192c36)
    windows(0, 3.12, 36.9, 0.19, 6.79, 0x182f43, 24, 3)
    for (const x of [-17, -8, 1, 9, 17]) box(x, 3.14, 0.39, 0.41, 0, 6.95, 0x848b88)
    box(4, 4.14, 11, 2.62, 5.72, 7.33, 0xbab7ac)
    face(4, 5.47, 10.93, 5.64, 5.84, 0x333531)
    for (const x of [-1.3, 9.3]) box(x, 5.18, 0.51, 0.49, 0, 5.76, 0xb3b5b3)
    for (const x of [0.1, 2, 3.9, 5.8, 7.7]) {
      box(x, 3.47, 0.12, 0.41, 0, 3.87, 0xb8bfc0)
      bar([x + 0.6, 1.05, 3.21], [x + 0.6, 1.67, 3.21], 0.04, 0xd1cebf)
    }
    lintel(box, 4, 3.49, 10.3, 3.83, 0xd6d3c8)
    // Continuous blue arc between the two concrete blades. Only the
    // bearings change across the bays, so reflections turn with the wall.
    const arc = (i, y) => {
      const a = (i / 12 - 0.5) * 1.81
      return [4.1 + 12.4 * sin(a), y, -12.84 + 12.4 * cos(a)]
    }
    for (let i = 0; i < 12; i++) {
      uvQuad(
        d,
        arc(i, 7),
        arc(i + 1, 7),
        arc(i + 1, 36.41),
        arc(i, 36.41),
        i === 7 ? 0x123046 : 0x12618b,
        -768.01,
        0.01,
        -0.98,
        10.98
      )
      d.quad(arc(i, 36.41), arc(i + 1, 36.41), arc(i + 1, 38.95), arc(i, 38.95), 0xc2bfaf)
      d.tri(arc(i, 38.95), arc(i + 1, 38.95), [4.1, 38.95, -12.84], 0xbeb9ae)
      if (i > 0 && i < 12) bar(arc(i, 7), arc(i, 36.41), 0.042, 0x385465)
    }
    box(-5.9, -4.63, 3.28, 3.96, 7, 38.14, 0xbfbcb1)
    box(14.26, -3.93, 2.29, 4.37, 7, 37, 0xbdb9ad)
    box(-10, -6.83, 6.64, 5.57, 7, 38.84, 0x234f67)
    windows(-10, -3.99, 6.56, 7, 38.72, 0x155782, 5, 11)
    face(-11.71, -3.92, 0.93, 7, 34.11, 0x18354c)
    box(-13.47, -4.69, 1.17, 1.73, 7, 35.25, 0xc3bdae)
    // Paired circular openings in the raised parapet.
    for (const i of [2, 3, 9, 10]) {
      const [x, y, z] = arc(i, 37.64),
        a = (i / 12 - 0.5) * 1.81
      const edge = (j) => [
        x + 0.56 * cos((j * TAU) / 14) * cos(a),
        y + 0.56 * sin((j * TAU) / 14),
        z + 0.045 - 0.56 * cos((j * TAU) / 14) * sin(a),
      ]
      for (let j = 0; j < 14; j++) d.tri([x, y, z + 0.045], edge(j), edge(j + 1), 0x235675)
    }
    windows(4.1, -0.34, 8.01, 37.09, 38.02, 0x334c5c, 9, 1)
    tree(-18, 6, 8)
    tree(17, 5, 6)
  }
  {
    const a = site(84, 295, -190, -1.22, 78)
    for (const s of [-1, 1]) {
      const depth = s < 0 ? 5.6 : 17
      for (let k = 0; k < 4; k++) {
        const h = 23.51 + k * 3.73
        a.box(7.5 * s, depth, 7.26, 3.35, h, h + 0.51, 0x8f473c)
        a.box(7.5 * s, depth + 1.5, 7.2, 0.52, h + 0.41, h + 1.29, 0xa45a44)
        a.windows(7.5 * s, depth + 0.42, 6.68, h + 1.36, h + 3.07, 0x3c3439, 5, 1)
      }
      a.box(4.03 * s, 5.18, 0.44, 1, 48, 53.81, 0xb97758)
    }
    a.surface.wall('brick', 2.41, 6.1, 24.64, 38, 45.34, 14, 5, 0xe4beab)
    a.surface.wall('brick', 0.01, 5.14, 9.65, 45.35, 53.8, 7, 6, 0xc6a797)
    mast(a, 0, 0, 53.8, 14, 2.1)
    for (let j = -3; j <= 3; j++) a.d.pole(j, 53.7, j % 3, 0.13, 4.83 + (j % 2) * 2.45, 0xcdbfb3)
    for (const x of [-3, 2.8]) {
      mast(a, x, 0.9, 53.8, 9, 1.25)
      a.d.pole(x, 53.8, 2, 0.12, 3.8, paper)
    }
    // Lettering wraps the upper cube, including the face seen from the west.
    a.label(
      'movistar',
      -0.18,
      52.14,
      5.34,
      8.6,
      1.67,
      null,
      '#f3f5dc',
      'bold',
      false,
      false,
      0,
      -5.18
    )
    for (const x of [-3.4, -1.1, 0.88, 3.1]) {
      a.d.pole(x, 53.75, 3.05, 0.088, 6.4, steel)
      a.box(x, 3.05, 0.52, 0.42, 55.25, 58.65, 0xd2c9b7)
      a.box(x, 3.1, 0.59, 0.45, 56.2, 56.32, 0x5e6362)
    }
  }
  {
    const a = site(88, 159, -143, 0.34, 105)
    mast(a, 0, 0, 60, 8, 0.75)
    // Twin yellow supports and slack overhead cables along the frontage.
    for (const x of [-16, 6]) {
      a.d.pole(x, 0, 82, 0.136, 16, 0x997239)
      a.box(x, 82, 0.29, 2.14, 15.34, 15.53, 0x674d35)
    }
    for (const dz of [-0.88, 0.88]) {
      const cable = (u) => [u, 15.6 - 1.26 * (1 - ((u + 5) / 11) ** 2), 82 + dz]
      for (let i = -16; i < 6; i += 2) a.bar(cable(i), cable(i + 2), 0.023, 0x363335)
    }
    // External split units sit below alternate balcony windows.
    for (const x of [-6.05, 5.29])
      for (let j = 0; j < 17; j += 2) condenser(a.box, x, 7.52 + j * 2.61, 5.55)
    a.box(-4.8, 2.7, 6.1, 4, 57.23, 59.4, 0xd9cfc0)
    a.box(-4.8, 2.7, 6.6, 4.41, 59.36, 59.65, 0x514e52)
    for (let k = -2; k <= 2; k++) {
      a.box(k * 2, 1.21, 1.62, 1.94, 58.7, 60.17, 0x8b776a)
      a.d.pole(k * 2, 60.08, 1.2, 0.054, k ? 2.16 : 4.94, paper)
    }
    for (let s of [-1, 1]) {
      a.d.pole(13 * s, 0, 23, 0.15, 13, steel)
      for (let j = 0; j < 9; j++) a.scrub(s * (2 + j * 1.4), 21, 0.91 + 0.33 * cos(j))
    }
    a.box(-4, 1, 4.6, 4.2, 56.4, 60.9, stone)
    for (let i = 0; i < 4; i++) a.tree(i * 6 - 8, 21, 6 + (i % 2) * 3, i === 2)
  }
  {
    const a = site(98, 364, -226, -2.793, 105)
    mast(a, 0, 0, 29, 11, 1.6)
    a.band(0, 52, 11.6, 0.15, 11.6, 0.79, paper, 32)
    a.band(0, 52, 11.6, 0.79, 10.8, 0.81, stone, 32)
    a.band(0, 52, 10.8, 0.8, 0, 0.79, 0x407fa3, 32)
    const { box, d, flat, face } = a
    a.surface.floor('pavers', 0, 42, 49, 35, 0.105, 14, 11, 0xb27262)
    for (let i = -2; i <= 2; i++) {
      a.d.pole(i * 3, 0.81, 52, 0.081, 0.52, 0x92c2cd)
      a.band(i * 3, 52, 0.25, 1.23, 0.09, 1.95 - 0.21 * Math.abs(i), 0xcceaf3, 8)
    }
    a.tree(8, 44, 13.3)
    a.tree(27, 36, 11)
    flat(0, 42, 49, 35, 0.103, 0x9a5e4f)
    flat(0, 42, 26, 14, 0.106, 0x507ea5)
    flat(0, 41.1, 24, 12, 0.108, 0x889897)
    for (let i = 0; i < 7; i++) {
      const z = 26 + i * 4.2
      d.pole(-28, 0, z, 0.069, 15, 0xc0c0b7)
      box(-28, z, 1, 1, 0.1, 0.55, paper)
      for (let k = 0; k < 3; k++)
        face(
          -26.4,
          z + 0.019 * k,
          3.1,
          14.2 - k * 0.58,
          14.78 - k * 0.58,
          i % 2 ? 0xeae8df : [0xe3bf45, 0x385caa, 0xa53d3c][k]
        )
    }
  }
  {
    const a = site(51, 547.25, -1222.1, 2.91)
    const { box, tree, label, flat } = a
    box(-6, 1.12, 4.5, 3.2, 0, 15.48, 0x9d5843)
    box(-6, 1.12, 4.81, 3.56, 15.48, 15.77, steel)
    label('CHILEMEX', -6, 9.1, 2.76, 1.38, 9, null, '#eae2d9', 'bold', false, true)
    a.surface.wall('brick', -6, 2.732, 4.48, 0.12, 15.44, 3, 12, 0xd1bdb4)
    for (let k = 0; k < 13; k++) {
      const x = -8 + k * 2
      a.scrub(x, 6.3, 0.88 + 0.38 * sin(k), 0x9daa62)
      a.scrub(x + 0.59, 5.63, 0.94 + 0.39 * cos(k), 0x8b9866)
    }
    for (const h of [3.45, 6.92, 10.46]) {
      box(4.42, 0.5, 15.9, 0.35, h - 0.62, h + 0.15, 0x909687)
      for (let x = -2.51; x < 12; x += 1.24) a.face(x, 0.69, 0.023, h - 0.61, h + 0.12, 0x49514b)
    }
    for (const [left, right] of [
      [-14, -8.3],
      [-3.2, 5.4],
      [10.5, 21.1],
    ]) {
      const mid = (left + right) / 2
      box(mid, 3.08, right - left, 0.31, 0.03, 0.4, 0x8e8577)
      for (const y of [0.46, 1.94]) box(mid, 3.08, right - left, 0.074, y, y + 0.09, 0x364843)
      for (let u = left; u <= right; u += 0.22) a.face(u, 3.11, 0.044, 0.46, 2.21, 0x263734)
    }
    for (const x of [-8.49, 2.4, 12.83]) {
      a.d.pole(x, 0, 5, 0.06, 5.1, 0x685c57)
      for (const s of [-1, 1]) {
        a.bar([x, 4.61, 5], [x + 0.78 * s, 5.64, 5], 0.036, 0x565857)
        box(x + 0.85 * s, 5, 0.62, 0.21, 5.57, 5.72, 0x524f4d)
      }
    }
    // Rosettes of pointed leaves between the palms and the street.
    for (const x of [-5.61, 0.43, 3.04, 8.18, 9.52, 14.07]) {
      for (let i = 0; i < 28; i++) {
        const angle = i * 2.4,
          l = 0.41 + 0.023 * i
        const base = [x, 0.11, 7.01]
        const tip = [x + cos(angle) * l, 1.41 - i * 0.029, 7.01 + sin(angle) * l]
        const edge = (s) => [
          x + cos(angle) * l * 0.41 + 0.098 * s * sin(angle),
          0.37,
          7.01 + sin(angle) * l * 0.41 - 0.098 * s * cos(angle),
        ]
        a.d.tri(base, edge(1), tip, 0x6e7e3e)
        a.d.tri(base, tip, edge(-1), 0x939952)
      }
    }
    flat(5, 4.2, 30, 5.4, 0.087, 0x687039)
    for (const x of [3, 11, 16]) tree(x, 3.8, x === 3 ? 7.4 : 6.5, true)
    for (let j = -5; j <= 7; j++) tree(j * 2, 6.6, 1.25 + (j % 3) * 0.23, true)
  }
  {
    const { box, face, label, windows, flat, tree } = site(86, 1613.6, -1561.25, -0.17, 67)
    box(0, 1, 33, 7, 0, 9.34, 0x969795)
    box(-11.8, 2.7, 8, 4.6, 7, 13.63, 0xaaaba8)
    for (const y of [4.64, 8.89, 13.52])
      box(y > 10 ? -11.8 : 0, 2.6, y > 10 ? 9 : 34, 5.2, y, y + 0.3, ink)
    for (const x of [-11, -3, 5, 13]) {
      windows(x, 4.56, 6.6, 5.1, 8.49, 0x383737, 5, 1)
      windows(x, 4.57, 6.6, 0.39, 3.72, 0x564e49, 6, 1)
    }
    box(-8, 4.8, 4.76, 1.3, 0, 10.4, steel)
    label('CENTRO', -8, 4.1, 5.48, 4, 0.93, null)
    label('COMERCIAL', -8, 3.13, 5.48, 4, 0.82, null)
    label('ANGI', -8, 2.19, 5.48, 4, 0.97, null)
    for (let i = 0; i < 5; i++) {
      const x = i * 1.4 + 1
      face(x, 5.24, 1.12, 4.4, 10.77, 0xab6d56)
      box(x + 0.59, 5.18, 0.1, 0.48, 4.4, 10.77, stone)
    }
    flat(0, 8, 35, 8, 0.084, 0xa09993)
    // Enclosed office and shaded roof terrace at the corner.
    box(-11.8, 2.7, 8.1, 4.64, 13.81, 15.62, 0x393838)
    box(-11.8, 2.7, 8.69, 5.11, 15.61, 15.83, 0xe0ded4)
    box(-15.94, -3.6, 1.54, 14.45, 3.53, 3.87, 0xd4d1ca)
    for (const z of [-8.42, -5.43, -2.44]) {
      box(-15.91, z, 0.21, 2.22, 0.88, 2.58, 0x423f40)
      box(-16, z, 0.14, 0.08, 0.88, 2.58, 0x948a82)
    }
    windows(-11.75, 5.06, 6.7, 10.38, 12.45, 0x534e4b, 5, 1)
    box(-0.4, 6.44, 6.8, 3.96, 3.64, 3.91, 0xdbd4cb)
    box(-0.4, 8.35, 6.87, 0.15, 3.55, 3.68, 0x554943)
    for (let i = 0; i < 10; i++) box(-0.24 + i * 0.87, 5.42, 0.18, 0.77, 3.94, 11.1, 0x96513a)
    tree(17, 7, 11)
  }
  {
    const { d, box, face, label, windows, flat, scrub, tree } = site(114, -5073, 2151.35, 0.354, 86)
    // Two shallow folded wings frame the deeper central portal.
    for (let j = -1; j <= 1; j++) {
      const x = j * 14,
        z = j ? 3.35 : 5.1,
        top = j ? 35 : 37.1
      box(x, z / 2, 14, z, 0, top, 0x899297)
      windows(x, z + 0.067, 10.72, 0.72, top - 3.08, 0x0b3136, 6, 10)
      for (const s of [-1, 1]) {
        const u = x + s * 5.72
        box(u, z, 2.45, 3.51, 0, top, 0x829397)
        uvQuad(
          d,
          [u - 1.23, 0.12, z + 1.78],
          [u + 1.23, 0.12, z + 1.78],
          [u + 1.23, top, z + 1.78],
          [u - 1.23, top, z + 1.78],
          j ? 0x8b9597 : 0xb0bbbe,
          -2560.01,
          0,
          -0.98,
          1
        )
        box(u, z + 2.11, 0.56, 0.51, 0.08, 0.32, 0x5399b3)
        if (j === 0) box(u + s * 1.15, z + 0.18, 0.18, 3.4, 0.15, top, 0x535f63)
      }
      face(x, z + 1.796, 14, top - 3.27, top, 0x939b9f)
      box(x, z + 0.24, 14, 3.19, top - 0.17, top + 0.08, 0xbccbcf)
      for (let i = -4; i <= 4; i++) face(x + i * 1.55, z + 1.808, 0.03, top - 3.24, top, 0x606c73)
    }
    flat(0, 8, 46, 12, 0.09, 0x6e6b63)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.66
      lintel(box, x, 5.22, 4.6, 3.19, 0x586162)
      box(x, 5.23, 0.72, 1.43, 0.03, 3.28, 0xb3b7b1)
      if (i) {
        box(x, 7.42, 4.21, 2.43, 0, 0.59, 0x686c63)
        for (let k = 0; k < 4; k++) scrub(x - 1.6 + k, 7.48, 1.37 + 0.24 * cos(k))
        if (i % 2) tree(x, 7.55, 5.58, true)
      }
    }
    label('ROSA  ✽  BELA', 0, 35.4, 6.95, 12, 1.91, null, '#e8f3ed')
  }

  {
    const { box, label, windows, face, flat, d, bar } = site(140, 1920.5, -2066.05, -0.524)
    box(0, 1, 39, 2, 0.04, 4.38, 0x77746b)
    box(-9.7, 1.5, 13.4, 3.85, 4.35, 19.3, 0x977c52)
    for (let i = 0; i < 6; i++) {
      const y = 4.51 + i * 2.44,
        z = 3.86 + i * 0.46
      const q = (x, v, r) => [x, v, r]
      uvQuad(
        d,
        q(-16.3, y, z),
        q(-4.7, y, z),
        q(-4.7, y + 2.44, z + 0.46),
        q(-16.3, y + 2.44, z + 0.46),
        i % 2 ? 0x896645 : 0x9d7d52,
        -768.01,
        0.01,
        -5.98,
        1.98
      )
      for (const x of [-16.3, -4.7])
        d.quad(q(x, y, 3.42), q(x, y, z), q(x, y + 2.44, z + 0.46), q(x, y + 2.44, 3.42), 0x67573d)
      for (let j = 0; j < 7; j++)
        bar([-16.3 + j * 1.91, y, z + 0.02], [-16.3 + j * 1.91, y + 2.44, z + 0.48], 0.027, 0xbdb098)
      bar([-16.3, y, z + 0.024], [-4.7, y, z + 0.024], 0.033, 0x4e453d)
    }
    // Landings and stringers tie each flight back to the frame.
    for (const x of [12.35, 17.65]) box(x, 4.22, 0.33, 0.36, 4.16, 17.89, 0x645e53)
    for (let i = 0; i <= 4; i++) {
      const h = 6.94 + i * 2.68,
        x = i % 2 ? 13 : 17,
        end = i % 2 ? 17 : 13
      box(x, 2.89, 2.27, 5.61, h, h + 0.28, 0x777162)
      for (const y of [h + 0.81, h + 1.22]) bar([x - 1.13, y, 5.61], [x + 1.13, y, 5.61], 0.043, ink)
      for (const u of [-1, 0, 1]) bar([x + u, h + 0.27, 5.61], [x + u, h + 1.23, 5.61], 0.046, ink)
      if (i === 4) break
      for (const z of [3.27, 5.12]) bar([x, h + 0.02, z], [end, h + 2.7, z], 0.169, 0x756f5c)
      for (const y of [0.72, 1.22]) bar([x, h + y, 5.11], [end, h + 2.68 + y, 5.11], 0.047, ink)
      for (let j = 0; j < 12; j++) {
        const u = x + ((end - x) * j) / 12,
          y = h + (j * 2.68) / 12
        box(u, 4.18, 0.451, 1.91, y - 0.064, y + 0.216, 0x746e67)
        if (j % 2 === 0) bar([u, y + 0.14, 5.11], [u, y + 1.24, 5.11], 0.039, ink)
      }
    }
    // The light triangle folds back into the bronze skin at its base.
    d.tri([-4.71, 19.16, 6.67], [1.57, 19.16, 6.67], [-1.52, 4.49, 3.88], 0xd7cec0)
    for (const x of [-4.7, 1.56]) {
      d.quad([x, 19.16, 6.64], [x, 19.16, 1.08], [-1.52, 4.49, 1.08], [-1.52, 4.49, 3.87], 0x806348)
      bar([x, 19.17, 6.67], [-1.52, 4.49, 3.9], 0.05, 0xb29268)
    }
    box(7.3, 0.54, 11.48, 1.91, 4.41, 19.11, 0x8d7758)
    windows(7.3, 1.54, 11.45, 4.41, 19, 0xaf9161, 6, 9)
    for (const x of [1.72, 8.51, 10.07]) {
      box(x, 1.89, 1.04, 0.96, 13.82, 13.95, 0x463422)
      face(x, 1.57, 1.02, 13.97, 14.43, 0x3f3325)
    }
    label('C.C.', -1.55, 16.81, 6.43, 1.84, 0.89, null, '#284263')
    label('D O Ñ A', -1.55, 15.83, 6.21, 3.94, 0.95, null, '#284263')
    label('DELIA', -1.55, 12.04, 5.38, 0.84, 5.72, null, '#284263', 'bold', false, 'stacked', 0.189)
    flat(-10.5, 4.72, 11.6, 4, 19.15, stone)
    windows(-9.7, 3.52, 13.37, 4.54, 19.16, 0x8b724b, 9, 5)
    box(10, 1.5, 8, 3, 4.47, 17.8, 0x847050)
    windows(10, 3.08, 7.98, 4.62, 17.75, 0x967d59, 6, 5)
    for (let i = -3; i <= 3; i++) {
      const x = i * 5.5
      windows(x, 2.14, 5.17, 0.18, 3.66, 0x1a3548, 3, 1)
      box(x, 2.94, 5.46, 1.92, 2.6, 2.9, i > 0 ? 0x3172bc : 0x485d7a)
      face(x, 4.01, 5.47, 2.27, 2.72, 0x365181)
      box(x - 2.7, 2, 0.21, 0.35, 0, 4.4, paper)
    }
    box(0, 3, 34, 2.73, 3.19, 4.39, 0x716a56)
    for (let i = 0; i < 4; i++)
      bar([-16.99, 4.43 + i * 0.21, 4.36], [16.99, 4.43 + i * 0.21, 4.36], 0.032, 0x352f29)
    for (let i = -5; i <= 5; i++) d.pole(i * 3.27, 4.39, 4.36, 0.039, 0.76, 0x433931)
    label('C.C.  DOÑA  DELIA', 2.28, 3.73, 4.43, 12, 1.12, null)
    for (const x of [-12.37, -9.12, -6]) {
      face(x, 4.42, 2.88, 3.27, 4.26, 0xcbbfa9)
      for (const h of [3.69, 3.95]) face(x, 4.45, 2.31, h, h + 0.13, h > 3.79 ? 0x425675 : 0xa26455)
    }
    for (const x of [7, 12, 17]) {
      box(x, 4.12, 4.97, 2.4, 2.78, 3.11, 0x14548b)
      face(x, 5.37, 4.97, 2.36, 2.97, 0x1e5987)
      face(x, 5.39, 4.91, 2.36, 2.42, 0x7cb4da)
    }
    d.pole(-13.7, 0.01, 7.1, 0.113, 14.87, steel)
    for (const h of [10.61, 12.54]) {
      bar([-14.8, h, 7.1], [-12.6, h, 7.1], 0.081, steel)
      for (const x of [-14.6, -12.8]) bar([x - 9, h + 0.27, 9], [x + 31, h + 0.22, 4.4], 0.022, ink)
    }
    flat(0, 3, 42, 6, 0.082, 0xbeb3a1)
  }
  {
    const a = site(142, -5999.5, 2848.5, 2.36)
    const { box, bar, band, d, windows, tree, flat } = a
    const sand = 0xc7af90
    band(0, 0.28, 3.68, 0, 3.68, 10.4, sand)
    band(0, 0.28, 3.79, 10.4, 3.79, 10.78, stone)
    for (let i = 0; i < 5; i++) {
      const r = (j) => 2.65 * cos(j * 0.312),
        y = (j) => 10.78 + 2.4 * sin(j * 0.312)
      band(0, 0.24, r(i), y(i), r(i + 1), y(i + 1), 0xb5c2c5, 14)
    }
    windows(0, 4.04, 3.58, 6.3, 8.82, ink, 3, 1)
    box(0, 5.1, 10.2, 6, 4.21, 4.53, sand)
    windows(0, 4.04, 6.72, 0.2, 3.69, 0x434849, 4, 1)
    for (const s of [-1, 1]) {
      box(s * 4.74, 7.81, 0.54, 0.48, 0, 4.28, stone)
      tree(s * 13, 5, 9, true)
      for (let x = 2; x < 21; x += 6) box(s * x, 11, 0.65, 0.66, 0, 2.72, sand)
    }
    a.surface.floor('pavers', 0, 8.98, 41, 5.6, 0.109, 11, 2, 0xab9e8b)
    for (let k = -10; k <= 10; k++) {
      const x = k * 1.9
      if (Math.abs(k) > 3 && k % 2) a.scrub(x, 10.23, 1.79 + 0.47 * cos(k), 0xa0ac83)
      {
        const y = 5.37 - Math.abs(k) * 0.103
        if (Math.abs(k) < 6) box(x * 0.49, 6.22, 0.93, 4.11, y - 0.41, y, 0x907357)
      }
    }
    railing(a, 11, 22, 2.43, ink, 2)
    for (const s of [-1, 1]) {
      box(12 * s, 11, 19.78, 0.31, 0.05, 0.64, 0x9b8975)
      box(12 * s, 11, 19.78, 0.39, 0.63, 0.74, 0xc4aa88)
      for (let k = 1; k < 8; k++) {
        const x = s * (k * 2.67 + 1.37)
        bar([x, 0.8, 11], [x, 2.56, 11], 0.074, 0x3c3e39)
        bar([x, 2.41, 11], [x + s * 1.99, 0.7, 11], 0.032, 0x505149)
      }
    }
    box(0, 11, 43, 0.52, 0.08, 0.52, stone)
    flat(0, 6, 46, 15, 0.097, 0xadaba4)
    for (const s of [-1, 1]) bar([0, 5.1, 8.14], [s * 5.24, 4.31, 8.14], 0.13, stone)
  }
  {
    const { box, windows, label, d } = site(143, 1514.9, -2257.1, 1.123)
    box(0, 1.32, 3.38, 2.5, 0.03, 15.26, 0x9aab86)
    windows(0.2, 2.62, 0.35, 1.6, 13.7, 0x436475, 1, 5)
    for (const s of [-1, 1]) {
      for (let j = 1; j <= 3; j++) {
        const y = j * 3.33
        box(6.6 * s, 1.46, 8.9, 3.41, y - 0.13, y + 0.93, 0xabaa8c)
        box(6.6 * s, 1.46, 9, 3.46, y - 0.23, y, steel)
        box(6.6 * s, 3.1, 9, 0.15, y + 1.03, y + 1.1, ink)
      }
      box(6.6 * s, 1, 9.3, 3.5, 13.18, 13.7, ink)
    }
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 3; k++) {
        for (let j = 0; j < 9; j++)
          box(6.6 * side - 4 + j, 3.19, 0.047, 0.08, 3.33 * k + 0.93, 3.33 * k + 1.39, steel)
        lintel(box, 6.6 * side, 3.19, 9, k * 3.33 + 1.36, 0x686457)
        if (k !== 2) condenser(box, side * 2.87, 3.33 * k + 0.94, 0.8)
      }
      box(6.61 * side, 1.06, 9.32, 2.89, 2.91, 3.05, 0x5a584d)
    }
    for (const s of [-1, 1]) {
      windows(s * 6.4, 1.27, 8.63, 0.25, 2.44, 0x283d45, 7, 1)
      box(s * 6.4, 2.1, 8.61, 1.93, 2.92, 3.18, 0x6d7972)
      box(s * 6.4, 2.92, 8.61, 0.29, 2.59, 2.96, 0x456c77)
      for (const j of [2.4, 6.3, 10.58]) box(s * j, 2.68, 0.26, 0.33, 0.05, 2.62, 0xbdb591)
      for (let i = 0; i < 3; i++) condenser(box, 1.26 * s, 4.21 + 3.34 * i, 2.83)
    }
    d.pole(0, 15.2, 1, 0.043, 2.4, steel)
    label('ALOHA', -6.5, 2.63, 3.17, 6, 0.81, '#294970')
  }
  {
    const { box, face, windows, tree, d, bar } = site(144, 1148.55, -1854.65, 2.71)
    // Amaral has two deep window recesses between massive concrete blades.
    for (const x of [-5.06, 5.06]) {
      box(x, 1.67, 7.71, 1.92, 5.13, 15.84, 0x514641)
      for (let j = 0; j < 3; j++) {
        const y = 5.31 + j * 3.46
        windows(x, 2.67, 6.82, y + 0.16, y + 2.76, 0x5e5852, 6, 1)
        weathered(d, x, 2.83, 7.09, y + 2.74, y + 3.47, 0xb6a694, 7)
        for (let k = -7; k <= 7; k++) face(x + k * 0.46, 2.89, 0.049, y, y + 1.12, 0xb4a998)
        face(x, 2.9, 7.11, y + 1.09, y + 1.17, 0x817669)
      }
    }
    box(0, 2.6, 2.55, 1.8, 5.23, 16.27, 0xe1d9c7)
    box(0, 2.42, 27.15, 1.89, 15.74, 16.38, 0xd7cdbb)
    for (const x of [-10, 10]) bar([x, 3.8, 2.82], [x, 16.36, 2.82], 0.19, 0x9c9583)
    box(0, -3, 19, 12, 18.85, 19.44, 0x6c4636)
    box(0, -5, 6.88, 6, 19.44, 22.65, 0xc3ac90)
    box(0, -5, 8, 7, 22.62, 22.98, 0x684d3f)
    windows(0, -1.87, 5.72, 20.28, 21.73, ink, 5, 1)
    box(0, 1.17, 31, 2.67, 3.95, 4.88, paper)
    for (const x of [-14, -9, -5, -0.5, 5, 9, 14]) box(x, 2.05, 0.4, 0.4, 0, 4.3, paper)
    for (const x of [-13, -6, -0.45, 6, 13]) box(x, 1.09, 1.27, 2.13, 5, 16.7, paper)
    box(0, 0.57, 27, 1.85, 15.81, 18.8, 0xddd4c5)
    windows(0, 1.67, 25, 16.52, 18.11, 0x525358, 15, 1)
    for (const x of [-9, 9]) {
      box(x, 2.44, 1.59, 0.49, 5, 15.58, 0x3f3a39)
      for (let h = 6; h <= 14; h += 3.53) {
        lintel(box, x, 2.79, 1.8, h, 0xd2bfae)
        condenser(box, x + 0.35, h + 0.22, 2.82)
      }
    }
    for (let k = -2; k <= 2; k++) {
      windows(k * 5.45, 2.3, 4.81, 0.18, 3.16, 0x3b393b, 3, 1)
      box(k * 5.45, 2.58, 4.97, 0.74, 3.24, 3.64, 0x716458)
    }
    tree(12, 5, 12)
  }
  {
    const { box, face, d, bar } = site(145, 1659.3, -2044.7, -0.72)
    for (let k = 0; k < 6; k++) {
      const x = -3 + 3.46 * k
      box(x, 0.61, 3.49, 0.54, 2.36, 2.83, k === 2 || k === 3 ? 0x972b2c : 0xa9a49b)
      face(x, 0.91, 3.4, 0.13, 2.34, 0x283a39)
      box(x - 1.63, 0.93, 0.1, 0.18, 0.11, 2.82, 0x86877a)
    }
    d.pole(-1.47, 0, 4.35, 0.095, 8.91, steel)
    bar([-1.47, 8.76, 4.35], [-1.47, 9.41, 5.46], 0.093, steel)
    box(-1.47, 5.87, 0.39, 0.88, 9.27, 9.46, 0x958d7c)
  }
  {
    const { box, windows, face, bar } = site(146, 1573.85, -1650.85, 2.31)
    for (const s of [-1, 1]) {
      box(7 * s, 1.36, 10, 2.54, 0.03, 18.9, 0xc5a57c)
      box(7 * s, 1.09, 11, 4.57, 18.92, 19.73, ink)
      for (let j = 1; j < 6; j++) {
        const y = 3.07 * j
        windows(6.1 * s, 2.77, 6.17, y + 0.2, y + 2.39, 0x4d5558, 4, 1)
        if ((j + s) % 3 !== 0) condenser(box, 8.57 * s, y + 0.36, 3.04)
        lintel(box, 6.12 * s, 2.82, 6.7, y + 2.35, 0x7a7164)
        for (let i = 0; i < 4; i++)
          face((5.23 + 0.93 * i) * s, 2.79, 0.039, y + 0.2, y + 2.37, 0x7e734f)
        face(10.62 * s, 2.79, 1.17, y + 0.4, y + 2.31, 0x47484e)
        box(4 * s, 2.72, 0.78, 0.54, y, y + 3.09, 0xa19879)
      }
      box(6 * s, 2.4, 12, 1.7, 2.3, 3.29, paper)
    }
    // Security grille and open stair between Budapest’s apartment wings.
    for (const s of [-1, 1]) {
      windows(7 * s, 3.32, 9.6, 0.17, 2.27, 0x434741, 8, 1)
      for (let i = 0; i < 36; i++) {
        const u = (2.34 + i * 0.267) * s
        bar([u, 0.08, 3.51], [u, 2.4, 3.51], 0.021, 0xaca88e)
      }
      for (const y of [0.22, 0.88, 2.22]) box(7 * s, 3.53, 9.42, 0.1, y, y + 0.052, 0xded8c4)
      box(7 * s, 3.55, 9.74, 0.7, 2.27, 2.49, 0xdfd9c0)
      box(2.22 * s, 3.63, 0.28, 0.57, 0, 17.11, 0xd3c5b2)
    }
    for (let j = 0; j < 5; j++) {
      const y = 1.48 + 3.1 * j
      for (let i = 0; i < 10; i++)
        box(-1.6 + i * 0.35, 3.46, 0.35, 0.83, y + i * 0.116, y + 0.17 + i * 0.116, 0xcbbca9)
      for (const r of [0.4, 0.73])
        bar([-1.8, y + r, 3.92], [1.87, y + 1.2 + r, 3.92], 0.042, 0x69615d)
    }
    box(0, 1.21, 4.28, 3.6, 0, 17.3, stone)
    windows(0, 3.13, 3.23, 0.14, 16.98, 0x575553, 2, 6)
    for (let j = 1; j < 6; j++) {
      box(0, 2.91, 5, 1.5, j * 3.1, j * 3.1 + 0.22, stone)
      bar([-2.3, j * 3.1 + 0.66, 3.63], [2.3, j * 3.1 + 1.41, 3.63], 0.08, paper)
    }
  }
  {
    const { box, label, windows, tree } = site(147, 1406.2, -2472, -0.449)
    box(0, 1.52, 27.4, 3.2, 0.04, 29.32, 0xe3dfda)
    for (let i = 0; i < 9; i++) {
      const y = i * 3.22
      windows(0, 3.16, 20.7, y + 0.46, y + 2.65, 0x49505a, 15, 1)
      box(0, 3.29, 21, 0.52, y + 0.12, y + 0.45, stone)
    }
    for (const x of [-4.19, 4.19]) box(x, 3.2, 1.98, 1.9, 0, 32.9, 0xa76955)
    box(0, 3.32, 9.9, 1.66, 31.8, 32.9, 0xa76955)
    for (let k = 1; k < 9; k++) {
      const y = k * 3.22
      lintel(box, 0, 3.7, 6.43, y, 0xb5a99f)
      box(0, 3.83, 6.4, 0.11, y + 0.94, y + 1.04, 0x373639)
      for (let i = -6; i <= 6; i++) box(i * 0.52, 3.87, 0.036, 0.065, y + 0.13, y + 0.95, 0x443d39)
      if (k % 3) condenser(box, -6.18, y + 0.61, 3.02)
    }
    label('Coronado Plaza', 0, 30.39, 4.14, 6.35, 2.72, '#e7e1d8', '#514446')
    tree(-9, 9, 12.7)
    tree(9, 8, 11.5)
  }
  {
    const { box, windows, label, d } = site(151, 1521.25, -1283.45, -2.328)
    for (let j = -2; j <= 2; j++) {
      box(j * 6, 1.14, 5.95, 2.54, 2.46, 3.52, j === 2 ? 0xb5a14b : 0x842d35)
      for (let i = 0; i < 4; i++)
        box(j * 6 + 2.04, 1.18, 0.65, 0.82, 4.42 + 3 * i, 4.98 + 3 * i, steel)
      for (let y = 4.1; y < 15; y += 3.01) {
        box(j * 6 - 2.9, 0.78, 0.88, 1.42, y - 0.81, y + 2.39, 0xbcb6ac)
        windows(j * 6, 1.51, 3.05, y, y + 1.51, 0x6b7376, 3, 1)
      }
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 6
      windows(x, 2.21, 5.7, 0.17, 2.39, 0x252e34, 4, 1)
      box(x, 2.84, 5.91, 1.31, 2.33, 2.46, 0x722734)
      for (let k = 0; k < 4; k++) {
        const y = 3.66 + 3 * k
        if ((k + j) % 2) condenser(box, x + 1.86, y + 0.26, 1.77)
        if (j === 1 || j === -1) {
          box(x, 2.04, 4.19, 1.75, y, y + 0.24, stone)
          box(x, 2.98, 4.17, 0.083, y + 0.94, y + 1.06, ink)
          for (let i = -7; i <= 7; i++)
            box(x + i * 0.28, 2.95, 0.054, 0.065, y + 0.21, y + 1.06, steel)
        }
      }
    }
    weathered(d, 0, 1.5, 30.5, 14.86, 15.82, 0xbfb7ab, 17)
    for (const x of [-12, 0, 12]) {
      for (let k = 0; k < 4; k++) {
        const y = 3.58 + 3.01 * k
        weathered(d, x, 1.67, 5.18, y, y + 0.61, 0xb49273, 3)
        if (k % 2 === 0) condenser(box, x - 1.44, y + 0.54, 1.8)
      }
    }
    label('Edificio París', -3, 3, 2.46, 7.25, 0.93, null, '#f0e5bd')
  }
  {
    const a = site(156, 1300, 1607, 2.095)
    const { box, flat, bar, windows, tree } = a
    box(0, 4.79, 43, 9.78, 0, 5.64, 0xc9b599)
    windows(0, 9.71, 40, 2.12, 4.7, 0x494744, 28, 1)
    for (const x of [-18, -10, 0, 10, 18]) box(x, 9.72, 1.1, 0.39, 0.1, 5.66, 0xe6ddc5)
    for (let i = 0; i < 14; i++) {
      const p = (j) => [3.24 * cos((j * Math.PI) / 14), 21.78 + 3 * sin((j * Math.PI) / 14), 1]
      bar(p(i), p(i + 1), 0.58, 0xbf9f70)
    }
    for (let i = -3; i <= 3; i++) box(i * 6, 1.58, 2, 2.96, 5.6, 21.94, 0xe5dccb)
    for (let k = 0; k < 5; k++) {
      const y = 6 + k * 3.14
      for (const x of [-14.8, -8.87, 8.87, 14.8]) {
        box(x, 2.24, 3.71, 2.38, y - 0.24, y + 0.52, 0xb3a59b)
        a.band(x, 2.66, 1.77, y, 1.77, y + 0.71, 0xcfb49e, 12)
        a.band(x, 2.66, 1.78, y + 0.76, 1.78, y + 0.83, 0x56514e, 12)
        if (k % 2 === 0) condenser(box, x - 1.22, y + 0.85, 1.93)
      }
    }
    for (const s of [-1, 1]) {
      const x = 17.47 * s
      box(x, 9.96, 6.15, 0.38, 0.14, 5.37, 0xa99078)
      windows(x, 10.36, 2.29, 1.78, 4.06, 0x4c5355, 2, 1)
    }
    railing(a, 12, 22, 2.54, 0xc8c9bb, 2.16)
    flat(0, 11, 45, 4, 0.08, stone)
    for (const s of [-1, 1]) tree(17 * s, 11.33, 4, true)
  }

  {
    const { box, windows, face, tree, d, bar } = site(149, 1278.9, -1348.4, -0.705)
    box(0, 1.14, 6, 2.8, 4.6, 20.46, 0x824831)
    for (let i = -11; i <= 11; i++)
      box(0.262 * i, 2.57, 0.098, 0.19, 4.65, 20.48, i % 4 ? 0xd99569 : 0xb7794e)
    lintel(box, 0, 2.56, 37.8, 4.47, 0x564f43)
    for (const x of [-11.23, -3.15, 3.15, 11.23]) {
      box(x, 2.38, 0.46, 1.28, 0.11, 20.94, 0x696444)
      weathered(d, x, 3.035, 0.45, 4.45, 20.94, 0x888161, 1)
    }
    for (const s of [-1, 1]) {
      for (const x of [7.3 * s, 15.2 * s]) {
        box(x, 0.94, 7.69, 2, 4.42, 20.63, 0xaba883)
        for (let j = 0; j < 4; j++) {
          const y = 6.05 + j * 3.83
          const tint = j === 2 ? 0xb3a998 : j === 0 && x > 0 ? 0x643742 : 0x302c37
          weathered(d, x, 1.97, 7.68, y - 1.56, y, 0xbcb998, 4)
          windows(x, 2, 6.98, y, y + 1.96, tint, j === 2 ? 6 : 2, 1)
          for (const yy of [y, y + 1.95]) {
            face(x, 2.06, 7.13, yy, yy + 0.075, 0xc5bfa9)
            face(x, 2.07, 7.13, yy - 0.04, yy, 0x393633)
          }
          for (const u of [-3.52, 0, 3.52]) box(x + u, 2.05, 0.082, 0.109, y, y + 2, 0xcbc8b6)
          for (const h of [-0.77, -0.61]) box(x, 2.01, 0.11, 0.047, y + h, y + h + 0.092, 0x524e47)
          if (j === 3) lintel(box, x, 2.23, 7.49, y + 2.01, 0x4a4236)
        }
        weathered(d, x, 2, 7.68, 19.62, 20.62, 0x9d997d, 4)
        box(x, 1.2, 0.97, 0.97, 0.1, 4.6, stone)
        windows(x, 0.71, 6.59, 0.39, 3.79, 0x242c2e, 3, 1)
      }
    }
    // The mast and palm sit to the left of the ventilation screen.
    d.pole(-9.2, 0, 6.3, 0.19, 23, 0x998d75)
    for (const y of [2.4, 5, 11.5, 17.7]) bar([-9.2, y, 6.3], [-9.2, y + 0.12, 6.3], 0.23, steel)
    tree(-2.6, 4.82, 4.32, true)
  }
  {
    const { box, d, windows, tree, flat } = site(153, 1680.7, -2461.5, -0.443)
    for (let j = 0; j < 4; j++) {
      const y = 4 + j * 3.78
      box(0, 1, 43, 1.9, y + 2.8, y + 3.37, stone)
      for (let i = 0; i < 7; i++) box(i * 5.5 - 16, 1.13, 0.36, 1.9, y, y + 3.78, 0xd7d3bd)
      for (let i = 0; i < 4; i++) box(i * 9 - 14, 1.06, 1.03, 1.35, y + 0.29, y + 0.9, 0x7d7972)
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 6.3 + 1
      box(x, 2.52, 6.18, 1.32, 0.15, 3.11, 0x969892)
      for (let j = 0; j < 9; j++) box(x, 3.24, 6, 0.04, 0.31 + j * 0.32, 0.35 + j * 0.32, 0x5c605e)
      for (let j = 0; j < 4; j++) {
        const y = 4.29 + j * 3.78
        box(x, 2.11, 6.32, 1.27, y + 0.08, y + 0.33, 0x9a9184)
        condenser(box, x + (j % 2 ? 0.82 : -0.44), y + 0.36, 2.38)
      }
    }
    box(-18, 1, 6, 2.42, 0, 20.39, 0xbebbb1)
    for (let i = 0; i < 22; i++) {
      const y = 4.23 + i * 0.73
      weathered(d, -18, 2.23, 5.98, y, y + 0.69, 0xd0cebc, 8)
    }
    for (let j = 0; j < 4; j++) {
      const y = 4.13 + j * 3.78
      weathered(d, 2.12, 1.99, 34.1, y, y + 1.47, 0xb7a088, 6)
      windows(2.12, 1.24, 34.1, y + 1.48, y + 3.03, 0x647369, 24, 1)
      lintel(box, 2.12, 2.16, 34.2, y + 3.08, 0xc3c9bc)
    }
    for (let j = 0; j < 7; j++) box(-15 + j * 5.68, 2.12, 0.3, 0.87, 4.29, 20.39, 0xc2b9a4)
    box(10, 3.49, 14, 2.67, 3.46, 3.77, 0x2e6046)
    box(10, 4.73, 14, 0.24, 3.09, 3.79, 0x256956)
    windows(10, 3.32, 13.5, 0.1, 3.46, 0x233830, 8, 1)
    for (const x of [4, 16]) d.pole(x, 0, 3.87, 0.068, 3.46, 0x296647)
    tree(19, 2, 6)
    flat(0, 3, 46, 6, 0.062, stone)
  }
  {
    const { box, d, face, bar, scrub, label, windows, tree } = site(159, 1681.18, -2372.9, -0.451)
    box(0, -6, 11, 10, 25.5, 28.6, 0xcab17b)
    box(0.5, 1.5, 16, 3.5, 0.03, 6.51, 0xb59c63)
    windows(0, 3.31, 13.7, 3.35, 6.14, 0x2a3439, 11, 1)
    for (let j = -2; j <= 2; j++) {
      box(3.2 * j, 3.38, 3.11, 0.2, 0.08, 3.21, 0x898576)
      for (let i = 0; i < 12; i++) box(3.2 * j, 3.56, 3, 0.12, i * 0.225, i * 0.225 + 0.048, 0x66635c)
    }
    for (let j = 0; j < 5; j++) {
      const y = 7.76 + j * 3.45
      windows(0, 0.99, 14.28, y, y + 2.53, 0x332f2d, 12, 1)
      lintel(box, 0, 1.26, 15.67, y - 0.15, 0x9c8154)
      for (let i = -4; i <= 4; i++) box(i * 1.73, 1.17, 0.17, 0.39, y - 0.01, y + 2.56, 0xb6a071)
      if (j % 2 === 1) condenser(box, -5.57, y, 1.68)
    }
    // Exposed yellow corner spine and a dark, finned return along the side.
    box(-6.92, -1.07, 2.49, 5.54, 5.84, 26.36, 0xb79e61)
    box(7, 0, 1.8, 3.3, 5.84, 25.64, 0xc4ad75)
    for (let j = 0; j < 5; j++) {
      const y = 7.76 + j * 3.45
      uvQuad(
        d,
        [-8.13, y, -23.9],
        [-8.13, y, -3.79],
        [-8.13, y + 2.54, -3.79],
        [-8.13, y + 2.54, -23.9],
        0x19232c,
        -768.01,
        0.01,
        -11.98,
        0.98
      )
      box(-7.93, -13.74, 1.26, 20.36, y - 0.82, y, 0xb29b64)
      for (let i = 0; i <= 12; i++)
        box(-8.45, -23.83 + i * 1.67, 0.79, 0.137, y - 0.07, y + 2.64, 0x73684b)
    }
    windows(0.25, 1.08, 10.68, 24.15, 25.12, 0x585349, 7, 1)
    tree(-17, 4.41, 11.35)
    label('TORRE ROYAL', 4, 7.31, 1.75, 5.36, 0.84, '#456056')
    // Front planter, grated alley gate and roadside panel.
    box(-10.26, 4.24, 6.35, 0.46, 0.06, 0.46, 0xbc9142)
    for (let i = 0; i < 12; i++) scrub(-13.15 + i * 0.53, 3.98, 0.85 + 0.28 * sin(i), 0x738344)
    for (let i = 0; i < 19; i++) box(-7.3 + i * 0.179, 3.73, 0.058, 0.089, 0.05, 2.74, 0xc0bdb0)
    for (const y of [0.38, 2.51]) bar([-7.32, y, 3.73], [-4, y, 3.73], 0.041, 0xaea998)
    d.pole(5.52, 0, 6.09, 0.108, 6.81, 0xada99c)
    box(5.52, 6.09, 3.84, 0.22, 5.44, 6.77, 0x638b78)
    label('FUNERARIA', 5.52, 6.38, 6.24, 3.68, 0.64, null, '#edf1e3')
    label('24 HORAS', 5.52, 5.82, 6.24, 3.43, 0.63, null, '#edd2bc')
    for (const x of [4.68, 6.36]) {
      bar([x, 6.75, 6.11], [x, 7.13, 6.34], 0.04, steel)
      box(x, 6.34, 0.56, 0.17, 7.05, 7.42, 0x424a49)
      face(x, 6.44, 0.44, 7.13, 7.36, 0xb2b6aa)
    }
    box(3, 2, 9, 4, 0.4, 3.8, 0xb2aa87)
    windows(3, 4.12, 8.81, 0.17, 2.74, 0x566365, 5, 1)
  }
}
