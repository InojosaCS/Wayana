// Edge anchors come from the mapped perimeter. Local +Z points to the sidewalk.
// Each frontage shares the same tile material and lettering sheet as the parks.
function buildFrontages({ site }) {
  // Babilonia's external gallery runs across the glass podium.
  {
    const { box, bar, windows, tree, d } = site(46, 61.95, 253.45, 0.334)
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
    tree(8, 7.9, 15.7, true)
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
    const { box, windows, flat, label, tree } = site(96, 614, -839, -0.746, 58)
    const sand = 0xc39a7b
    flat(0, 6, 24, 14, 0.072, 0xbcb6ac)
    box(0, 0.4, 20, 1.5, 0, 8, sand)
    windows(0.13, 1.24, 4, 0.05, 3.4, ink, 3, 1)
    for (let j = 0; j < 18; j++)
      box(1, 5.33, 8.21, 0.04, 3.41 + j * 0.114, 3.425 + j * 0.114, 0xad7959)
    windows(-4, 1.23, 8, 0.4, 3.4, 0x49605b, 5, 1)
    box(1, 2.99, 8.2, 4.66, 3.4, 5.48, 0xb68867)
    box(4, 5, 1.5, 1.65, 0, 3.6, sand)
    label('EMERGENCIA', 1, 7.33, 2.24, 6.9, 1.05, null, '#a92730')
    label('CLÍNICA CHILEMEX', 1, 9.62, 0.44, 8, 1.1, '#ddbda3', '#406557')
    box(-5, 4.6, 6, 0.66, 0, 0.57, stone)
    for (let i = -7; i <= -4; i++) tree(i, 4.7, 2.55, true)
    tree(7, 5, 4.4, true)
    flat(0, 9, 19, 0.26, 0.081, 0xe8b641)
    for (let i = -5; i <= 5; i++) flat(i, 10, 0.12, 2, 0.083, 0xf9e2aa)
  }
  {
    const { box, label, flat, windows } = site(94, 1335.3, -2703.3, 0.91)
    box(0, 0.15, 24, 1.25, 0, 6, 0xe7e9e6)
    label('Hospital Dr. Américo Babó', 0.75, 4.92, 0.84, 17.4, 1.86, '#efeee8', '#872031')
    label('FMO', -9.6, 4.92, 0.85, 2.65, 1.88, '#efeee8', '#872031')
    box(0, 0.7, 24, 0.37, 3.86, 4, 0x872031)
    for (let i = -3; i <= 3; i++) {
      windows(i * 3.4, 0.82, 1.78, 1.16, 3.33, 0x929997, 2, 1)
      box(i * 3.4, 0.83, 1.94, 0.29, 1.05, 1.15, paper)
      flat(i * 3.4, 6, 0.16, 5, 0.065, 0xf3bc51)
    }
    flat(0, 2.15, 24, 2.6, 0.079, stone)
    box(0, 3.5, 24, 0.2, 0.02, 0.13, 0xf2bf34)
  }
  {
    const { box, face, label, flat, windows } = site(113, -90.5, 310.8, -0.344, 36)
    box(-1, 0.8, 20, 1.25, 0, 7.9, 0x75b52a)
    flat(0, 3, 22, 4, 0.095, stone)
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
    const { box, face, label, windows, flat, d } = site(56, 1519.85, -2471.65, -2.03, 48)
    box(0, -0.63, 42, 2, 0.08, 6.34, 0xdbc899)
    face(0, 0.42, 42, 3.38, 6.32, 0x351f21)
    for (let i = -65; i <= 65; i++) box(i * 0.31, 0.46, 0.054, 0.23, 3.37, 6.4, 0x9e5341)
    for (let i = 0; i <= 10; i++) box(0, 0.46, 41, 0.18, 3.39 + i * 0.284, 3.46 + i * 0.284, 0x954737)
    box(0, 0.48, 41, 0.65, 6.28, 6.48, 0x686d69)
    flat(0, 5, 35, 11, 0.091, 0xbca587)
    for (let i = -4; i <= 4; i++) flat(i * 3, 5, 0.12, 10, 0.094, 0xeab238)
    box(0, 0.42, 7, 0.58, 0.05, 3.86, 0x853337)
    for (let i = 0; i < 26; i++) box(0, 0.71, 5.53, 0.08, i * 0.102, 0.08 + i * 0.102, 0x617485)
    label('PESCADERÍA', 0, 4.36, 0.73, 6, 1.21, '#e8e6d5', '#334655')
    box(8, 2.4, 8, 4.5, 0, 3.62, 0x335072)
    windows(8, 4.72, 4.39, 0.1, 2.6, 0x1e3441, 7, 1)
    box(8, 3.31, 8.4, 6.4, 3.27, 3.49, 0x555553)
    for (const x of [4, 12]) d.pole(x, 0, 6.2, 0.074, 3.35, ink)
  }
  {
    const { box, flat, label, d } = site(58, 781.5, -950.8, Math.PI - 0.493, 25)
    const wood = [0x704632, 0x784630, 0xb4875e, 0x9d5d3a, 0xa77a58, 0x493933, 0x94674d, 0xd6bc99]
    for (let j = 0; j < 22; j++) {
      for (let i = -7; i <= 7; i++)
        box(
          i * 0.64 + (j % 2) * 0.32,
          0.41,
          0.635,
          0.18,
          0.19 * j,
          0.19 * j + 0.186,
          wood[Math.floor(Math.abs(sin(i * 45 + j * 6.71)) * 7.99)]
        )
    }
    label('C I V E T A', 0, 3.02, 0.59, 5.5, 1.26, null, '#ffe399', '900', true)
    for (let i = -3; i <= 3; i += 2) {
      box(i, 2, 1.34, 0.79, 0.84, 0.92, 0xb27948)
      for (const x of [-0.58, 0.58])
        for (const z of [-0.32, 0.32]) d.pole(i + x, 0, 2 + z, 0.031, 0.85, ink)
      for (const x of [-0.95, 0.95]) {
        box(i + x, 2, 0.5, 0.55, 0.51, 0.6, ink)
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
    const { box, windows, tree } = site(83, -324, 264, -2.799)
    // Colón's dark shopfront and silver piers turn the corner below the tower.
    box(0, 2, 32, 6, 0, 6.95, 0x424b56)
    windows(0, 5.13, 31, 0.31, 6.62, 0x23445a, 18, 3)
    for (const x of [-13, -4, 4, 13]) box(x, 5.1, 1.16, 0.73, 0, 7, 0xc9c3b0)
    box(0, 5.26, 10, 3.7, 3.47, 3.75, 0xaab4b8)
    box(-2.5, -8, 19, 6, 6.21, 38, 0x26546e)
    windows(-2.5, -4.86, 18.96, 6.92, 37, 0x24638b, 10, 10)
    for (const x of [-12, 7]) box(x, -5.48, 2.27, 2.57, 6.2, 38.79, 0xbab6ab)
    box(-2.5, -5.44, 21.26, 2.49, 36.96, 38.79, 0xa8b1b7)
    tree(17, 5, 6)
  }
  {
    const a = site(84, 295, -190, -1.22, 78)
    mast(a, 0, 0, 53.8, 14, 2.1)
    for (let j = -3; j <= 3; j++) a.d.pole(j, 53.7, j % 3, 0.13, 4.83 + (j % 2) * 2.45, 0xcdbfb3)
    for (const x of [-3, 2.8]) {
      mast(a, x, 0.9, 53.8, 9, 1.25)
      a.d.pole(x, 53.8, 2, 0.12, 3.8, paper)
    }
    a.label('movistar', 0, 52.14, 5.34, 8.6, 1.67, null, '#f3f5dc')
  }
  {
    const a = site(88, 159, -143, 0.34, 83)
    mast(a, 0, 0, 60, 8, 0.75)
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
    tree(17, 7, 11)
  }
  {
    const { box, face, label, windows } = site(114, -5073, 2151.35, 0.354, 86)
    for (let j = -1; j <= 1; j++) {
      const x = j * 14
      box(x, 1.76, 14, 3.4, 0, 37, 0x8d959d)
      windows(x, 3.52, 10.72, 2, 34.14, 0x12323c, 9, 12)
      for (const s of [-1, 1]) box(x + 5.7 * s, 3.5, 0.97, 2.75, 0, 36.3, 0xb1bcbe)
      face(x, 4.91, 14, 33.71, 37.1, 0x8c9397)
    }
    label('ROSA  ✽  BELA', 0, 35.4, 4.95, 12, 1.91, null, '#e8f3ed')
  }

  {
    const { box, label, windows, face, flat, d, bar } = site(140, 1920.5, -2066.05, -0.524)
    box(0, 1, 39, 2, 0.04, 4.38, 0x77746b)
    box(-9.7, 1.5, 13.4, 3.85, 4.35, 19.3, 0x977c52)
    for (let i = 0; i < 6; i++) {
      const y = 4.51 + i * 2.44,
        z = 3.86 + i * 0.46
      const q = (x, v, r) => [x, v, r]
      d.quad(
        q(-16.3, y, z),
        q(-4.7, y, z),
        q(-4.7, y + 2.44, z + 0.46),
        q(-16.3, y + 2.44, z + 0.46),
        i % 2 ? 0x836c4c : 0x8e7453
      )
      for (const x of [-16.3, -4.7])
        d.quad(q(x, y, 3.42), q(x, y, z), q(x, y + 2.44, z + 0.46), q(x, y + 2.44, 3.42), 0x67573d)
      for (let j = 0; j < 7; j++)
        bar([-16.3 + j * 1.91, y, z + 0.02], [-16.3 + j * 1.91, y + 2.44, z + 0.48], 0.027, 0xbdb098)
      bar([-16.3, y, z + 0.024], [-4.7, y, z + 0.024], 0.033, 0x4e453d)
    }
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
    box(0, 3, 34, 2.73, 3.19, 4.39, 0x605f5a)
    label('C.C.  DOÑA  DELIA', 0, 3.73, 4.43, 12, 1.12, null)
    for (const x of [7, 12, 17]) {
      box(x, 4.12, 4.97, 2.4, 2.78, 3.11, 0x14548b)
      face(x, 5.37, 4.97, 2.36, 2.97, 0x1e5987)
      for (let j = 0; j < 6; j++) face(x + j * 0.71 - 1.87, 5.39, 0.24, 2.54, 2.67, 0xbac4cc)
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
    railing(a, 11, 22, 2.43, ink, 2)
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
    d.pole(0, 15.2, 1, 0.043, 2.4, steel)
    label('ALOHA', -6.5, 2.63, 1.37, 6, 0.94, '#294970')
  }
  {
    const { box, face, windows, tree } = site(144, 1148.55, -1854.65, 2.71)
    box(0, -3, 19, 12, 18.85, 19.44, 0x6c4636)
    box(0, -5, 6.88, 6, 19.44, 22.65, 0xc3ac90)
    box(0, -5, 8, 7, 22.62, 22.98, 0x684d3f)
    windows(0, -1.87, 5.72, 20.28, 21.73, ink, 5, 1)
    box(0, 1.17, 31, 2.67, 3.95, 4.88, paper)
    for (const x of [-14, -9, -5, -0.5, 5, 9, 14]) box(x, 2.05, 0.4, 0.4, 0, 4.3, paper)
    for (const x of [-13, -6, -0.45, 6, 13]) box(x, 1.09, 1.27, 2.13, 5, 16.7, paper)
    box(0, 0.57, 27, 1.85, 15.81, 18.8, 0xddd4c5)
    windows(0, 1.67, 25, 16.52, 18.11, 0x525358, 15, 1)
    tree(12, 5, 12)
  }
  {
    const { box, windows, face, bar } = site(146, 1573.85, -1650.85, 2.31)
    for (const s of [-1, 1]) {
      box(7 * s, 1.36, 10, 2.54, 0.03, 18.9, 0xc5a57c)
      box(7 * s, 1.09, 11, 4.57, 18.92, 19.73, ink)
      for (let j = 1; j < 6; j++) {
        const y = 3.07 * j
        windows(6.1 * s, 2.77, 6.17, y + 0.2, y + 2.39, 0x4d5558, 4, 1)
        face(10.62 * s, 2.79, 1.17, y + 0.4, y + 2.31, 0x47484e)
        box(4 * s, 2.72, 0.78, 0.54, y, y + 3.09, 0xa19879)
      }
      box(6 * s, 2.4, 12, 1.7, 2.3, 3.29, paper)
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
    label('Coronado Plaza', 0, 30.39, 4.14, 6.35, 2.72, '#e7e1d8', '#514446')
    tree(-9, 9, 12.7)
    tree(9, 8, 11.5)
  }
  {
    const { box, windows, label } = site(151, 1521.25, -1283.45, -2.328)
    for (let j = -2; j <= 2; j++) {
      box(j * 6, 1.14, 5.95, 2.54, 2.46, 3.52, j === 2 ? 0xb5a14b : 0x842d35)
      for (let i = 0; i < 4; i++)
        box(j * 6 + 2.04, 1.18, 0.65, 0.82, 4.42 + 3 * i, 4.98 + 3 * i, steel)
      for (let y = 4.1; y < 15; y += 3.01) {
        box(j * 6 - 2.9, 0.78, 0.88, 1.42, y - 0.81, y + 2.39, 0xbcb6ac)
        windows(j * 6, 1.51, 3.05, y, y + 1.51, 0x6b7376, 3, 1)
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
    railing(a, 12, 22, 2.54, 0xc8c9bb, 2.16)
    flat(0, 11, 45, 4, 0.08, stone)
    for (const s of [-1, 1]) tree(17 * s, 11.33, 4, true)
  }

  {
    const { box, windows, tree, d } = site(149, 1278.9, -1348.4, -0.705)
    box(0, 1.14, 6, 2.8, 4.6, 19.9, 0x95583b)
    // Rain streaks are baked into the same opaque mesh as the parapet.
    for (let j = 0; j < 63; j++) {
      const x = 15.2 * cos(j * 7.13)
      if (Math.abs(x) > 3.5)
        box(x, 2.08, 0.08, 0.055, 18.97 - 1.43 * Math.abs(sin(j * 5)), 20.18, 0x8c8978)
    }
    for (let i = -9; i <= 9; i++) box(0.31 * i, 2.57, 0.055, 0.15, 4.65, 19.84, 0xce8860)
    for (const s of [-1, 1]) {
      for (const x of [7.3, 15.2]) {
        box(x * s, 0.94, 7.69, 2, 4.42, 20.33, 0xb1ae99)
        for (let j = 0; j < 4; j++)
          windows(x * s, 1.99, 6.98, 6.22 + j * 3.83, 7.84 + j * 3.83, 0x484049, 4, 1)
        box(x * s, 1.2, 0.97, 0.97, 0.1, 4.6, stone)
      }
    }
    d.pole(-5, 0, 8, 0.22, 23, steel)
    tree(-2, 4, 4, true)
  }
  {
    const { box, d, windows, tree, flat } = site(153, 1680.7, -2461.5, -0.443)
    for (let j = 0; j < 4; j++) {
      const y = 4 + j * 3.78
      box(0, 1, 43, 1.9, y + 2.8, y + 3.37, stone)
      for (let i = 0; i < 7; i++) box(i * 5.5 - 16, 1.13, 0.36, 1.9, y, y + 3.78, 0xd7d3bd)
      for (let i = 0; i < 4; i++) box(i * 9 - 14, 1.06, 1.03, 1.35, y + 0.29, y + 0.9, 0x7d7972)
    }
    box(-18, 1, 6, 2.42, 0, 20.39, 0xddd7c7)
    box(10, 2, 14, 4, 3.46, 3.77, 0x2e6046)
    windows(10, 2.1, 13.5, 0.1, 3.46, 0x344e47, 8, 1)
    for (const x of [4, 16]) d.pole(x, 0, 3.87, 0.068, 3.46, 0x296647)
    tree(19, 2, 6)
    flat(0, 3, 46, 6, 0.062, stone)
  }
  {
    const { box, label, windows, tree } = site(159, 1681.18, -2372.9, -0.451)
    box(0, -6, 11, 10, 25.5, 28.6, 0xcab17b)
    box(0.5, 1.5, 16, 3.5, 0.03, 6.51, 0xb59c63)
    windows(0, 3.31, 13.7, 3.35, 6.14, 0x2a3439, 11, 1)
    for (let j = -2; j <= 2; j++) {
      box(3.2 * j, 3.38, 3.11, 0.2, 0.08, 3.21, 0x898576)
      for (let i = 0; i < 12; i++) box(3.2 * j, 3.56, 3, 0.12, i * 0.225, i * 0.225 + 0.048, 0x66635c)
    }
    label('TORRE ROYAL', 4.5, 7.34, 1.39, 6.2, 1.17, '#718b76')
    tree(-9, 4, 10.21)
    box(3, 2, 9, 4, 0.4, 3.8, 0xb2aa87)
    windows(3, 4.12, 8.81, 0.17, 2.74, 0x566365, 5, 1)
  }
}
