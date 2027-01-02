// Locations approximate reported stretches. See docs/road-wear.md.
const streetLife = (() => {
  const holes = [
    // Game placements on the actual driving line. These are fictional.
    ['Paseo Las Américas', -99, -265, 0],
    ['Paseo Las Américas', -508, -116, 0],
    ['Carrera Churum Merú', -779, 276, 0],
    ['Avenida Paseo Caroní', -839, 578, 0],
    ['Carrera Querecure', -3087, 2062, 1],
    ['Carrera Querecure', -3268, 1610, -1],
    ['Avenida Principal de Unare', -3818, 3312, 1],
    ['Avenida Principal de Unare', -3780, 2350, -1],
    ['Carrera Roma', 203, 984, 1],
    ['Paseo Rotario', 1174, -1865, -1],
  ].map(([name, x, z, side]) => {
    const r = roadAt(
      x,
      z,
      city.roads.filter((r) => r[0] === name)
    )
    return { x: r.x + side * 1.15 * cos(r.a), z: r.z + side * 1.15 * sin(r.a), name }
  })
  function paintHoles(c, x, z) {
    for (const h of holes) {
      if (!touches(h.x, h.z, [x, z, x + tile, z + tile], 2)) continue
      c.save()
      c.translate(h.x, h.z)
      c.rotate(h.x)
      c.scale(1.48, 1.3)
      for (const [r, color] of [
        [1.05, '#b8a58b'],
        [0.85, '#17181c'],
        [0.62, '#312e2b'],
      ]) {
        c.beginPath()
        for (let i = 0; i < 13; i++) {
          const a = (TAU * i) / 13,
            s = r * (0.87 + 0.14 * sin(h.z + i * 43))
          c.lineTo(cos(a) * s, sin(a) * s * 0.77)
        }
        c.closePath()
        c.fillStyle = color
        c.fill()
      }
      c.restore()
    }
  }
  const phrases = [
    '¡Epa!',
    '¡Cuidao, chamo!',
    '¿Tas loco?',
    '¡Mosca!',
    '¡Ay, chamo!',
    '¿En serio?',
    '¡Epa, vale!',
    '¿Pa’ dónde vas?',
    '¡Frena, pana!',
    '¡Ay, Dios mío!',
    '¡Señor, por favor!',
    '¡Tenga cuidado!',
    '¡Qué fue, pues!',
    '¿No me viste?',
    '¡Ay, vale!',
    '¡Qué susto!',
    '¡Suave ahí!',
    '¡Mira, chico!',
  ]
  let queue = [],
    previous = -1,
    hide,
    playing
  // The voice stays at the encounter while the car pulls away.
  function voiceLevel(x, z) {
    const meters = Math.hypot(car.x - x, car.z - z)
    return 0.68 / Math.sqrt(1 + (Math.max(0, meters - 3) / 13) ** 2)
  }
  function shout(x, z) {
    if (!queue.length) {
      queue = phrases.map((_, i) => i)
      for (let i = queue.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1))
        ;[queue[i], queue[j]] = [queue[j], queue[i]]
      }
      if (queue.at(-1) === previous) queue.unshift(queue.pop())
    }
    const index = (previous = queue.pop())
    const caption = $('streetCall')
    caption.hidden = false
    caption.textContent = phrases[index]
    clearTimeout(hide)
    hide = setTimeout(() => (caption.hidden = true), 1500)
    playing?.pause()
    playing = sound ? $('voice' + index) : null
    if (playing) {
      playing.currentTime = 0
      const clip = playing
      function follow() {
        if (clip !== playing || clip.paused || clip.ended) return
        clip.volume = voiceLevel(x, z)
        requestAnimationFrame(follow)
      }
      clip.volume = voiceLevel(x, z)
      clip
        .play()
        .then(follow)
        .catch(() => {})
    }
  }
  let bumpTimer,
    lastHit = -10,
    lastCall = -10,
    lastHole = -10,
    intensity = 0,
    bumps = 0,
    lastHonk = -9
  function impact(time, scale, keep = 0.78) {
    bumps++
    lastHit = time
    intensity = scale * Math.min(1, Math.abs(speed) / 12)
    speed *= keep
  }
  function bump(time) {
    const age = time - lastHit
    return age >= 0 && age < 0.44 ? intensity * sin(age * 32) * Math.exp(-age * 7) : 0
  }
  // Distance to the car's longitudinal axis, with rounded ends.
  function contact(x, z) {
    const dx = x - car.x,
      dz = z - car.z
    const across = dx * cos(car.a) + dz * sin(car.a),
      along = dx * sin(car.a) - dz * cos(car.a)
    return across * across + Math.max(0, Math.abs(along) - 1.22) ** 2 < 1.24 ** 2
  }
  let ways = [],
    cx = Infinity,
    cz = Infinity,
    lastSample = -10
  function step(time) {
    if (Math.abs(speed) < 0.35 || time - lastSample < 0.021) return
    lastSample = time
    if (time - lastHole > 1.2 && holes.some((h) => (h.x - car.x) ** 2 + (h.z - car.z) ** 2 < 3.1)) {
      lastHole = time
      lastHit = time
      intensity = 0.23 * Math.min(1, Math.abs(speed) / 9)
      speed *= 0.91
      if (typeof carAudio !== 'undefined') carAudio.thud(0.16)
      if (typeof document !== 'undefined') {
        const tag = $('roadBump')
        if (tag) {
          tag.hidden = false
          tag.textContent = lang === 'es' ? '¡Hueco!' : 'Pothole!'
          clearTimeout(bumpTimer)
          bumpTimer = setTimeout(() => (tag.hidden = true), 950)
        }
      }
    }
    if (hyp(car.x - cx, car.z - cz) > 10) {
      cx = car.x
      cz = car.z
      ways = localWays(car, near(cx, cz, 30)[0], 23)
    }
    const pedestrian = (x, z) => {
      if (time - lastCall > 2.4 && contact(x, z) && !blocked(x, z) && !groundsBlock(x, z, 0.25)) {
        lastCall = time
        bumps++
        shout(x, z)
      }
    }
    for (const way of ways)
      for (const sign of [-1, 1]) {
        if (time - lastCall > 2.4) sampleFlow(way, time, true, sign, pedestrian)
      }
  }
  // Whoever is closest to the bonnet answers the horn.
  function honk(time) {
    if (time - lastHonk < 0.9) return
    const nose = { x: car.x + sin(car.a) * 7, z: car.z - cos(car.a) * 7 }
    const who = traffic.walkerNear(nose.x, nose.z, 15)
    if (!who) return
    lastHonk = time
    shout(who.x, who.z)
  }
  return {
    step,
    contact,
    bump,
    paintHoles,
    holes,
    impact,
    honk,
    // Crashes and pedestrians so far. Missions compare two readings.
    get bumps() {
      return bumps
    },
  }
})()
