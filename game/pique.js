// Westbound carriageway. Chain the shared OSM endpoints in travel order.
function loeflingRoute(roads) {
  const points = []
  let x = 2515.9,
    z = 1256.3,
    d = 0
  for (;;) {
    const link = roads.find(
      ([name, , , p]) => name === 'Avenida Loefling' && p[0] === x && p[1] === z
    )
    if (!link) break
    if (points.length > 100) throw Error('Loop in Loefling route')
    const p = link[3]
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - x,
        dz = p[i + 1] - z
      points.push({ d, angle: Math.atan2(dz, -dx) })
      d += Math.hypot(dx, dz)
      x = p[i]
      z = p[i + 1]
    }
  }
  return {
    length: d,
    heading(s) {
      let a = points[0].angle
      for (let i = 1; i < points.length; i++) {
        const t = Math.max(0, Math.min(1, (s - points[i].d + 45) / 90))
        if (!t) break
        a += (points[i].angle - points[i - 1].angle) * t
      }
      return a
    },
  }
}
function positionRacePin() {
  const pin = $('racePin'),
    [x, y] = projectMap(2515.9, 1256.3)
  pin.hidden = issueView || x < 55 || x > innerWidth - 68 || y < 135 || y > innerHeight - 84
  pin.style.left = x + 'px'
  pin.style.top = y + 'px'
  pin.textContent = lang === 'es' ? '🏁 Pique' : '🏁 Sprint'
}
;(() => {
  const root = $('pique'),
    canvas = root.querySelector('canvas'),
    c = canvas.getContext('2d'),
    grid = $('gridRace'),
    keysPanel = $('raceKeys')
  const route = loeflingRoute(city.roads),
    held = new Set()
  const text = (es, en) => (lang === 'es' ? es : en)
  let w,
    h,
    sky,
    frameID,
    last,
    time,
    speed,
    distance,
    lane,
    charge,
    boost,
    phase,
    best = 0
  try {
    best = Number(localStorage.getItem('pzo.loefling.1')) || 0
  } catch {}
  function gradient(ctx, y, end, ...colors) {
    const g = ctx.createLinearGradient(0, y, 0, end)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function resizeRace() {
    const ratio = Math.min(devicePixelRatio, 1920 / innerWidth, 1200 / innerHeight)
    w = canvas.width = Math.round(innerWidth * ratio)
    h = canvas.height = Math.round(innerHeight * ratio)
    sky = document.createElement('canvas')
    sky.width = w
    sky.height = h
    const b = sky.getContext('2d')
    b.fillStyle = gradient(b, 0, h * 0.49, '#15133e', '#6041a2', '#ff667f', '#ffbf72', '#56245c')
    b.fillRect(0, 0, w, h)
    b.fillStyle = '#fff5b2'
    b.shadowColor = '#ff9253'
    b.shadowBlur = 55
    b.beginPath()
    b.arc(w * 0.67, h * 0.322, Math.min(h * 0.091, w * 0.15), 0, Math.PI * 2)
    b.fill()
    b.shadowBlur = 0
    let seed = 323
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 140; i++) {
      b.fillStyle = '#fff9'
      b.fillRect(rnd() * w, rnd() * h * 0.22, 1.6, 1.6)
    }
    for (let i = 0; i < 60; i++) {
      b.fillStyle = '#ffd7bb25'
      b.fillRect(rnd() * w, h * (0.2 + rnd() * 0.19), rnd() * w * 0.28, 1 + rnd() * 3)
    }
    for (const color of ['#793d76', '#392758', '#211c41']) {
      for (let x = 0; x < w; ) {
        const width = h * (0.019 + rnd() * 0.055),
          y = h * (0.425 - rnd() ** 3 * 0.135)
        b.fillStyle = color
        b.fillRect(x, y, width, h * 0.5 - y)
        b.fillRect(x + width * 0.2, y - 6, width * 0.55, 8)
        for (let i = x + 3; i < x + width - 3; i += 6)
          for (let j = y + 5; j < h * 0.46; j += 7)
            if (rnd() < 0.34) {
              b.fillStyle = rnd() < 0.6 ? '#ffcb8688' : '#82deff88'
              b.fillRect(i, j, 3, 3)
            }
        x += width + rnd() * 3
      }
    }
  }
  function poly(color, ...p) {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
    c.closePath()
    c.fill()
  }
  function car(x, y, size, rival) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    const paint = rival ? '#fc456a' : '#ffb422',
      shade = rival ? '#9a1348' : '#d44c16'
    c.fillStyle = '#0c0718cc'
    c.beginPath()
    c.ellipse(0, 0, 116, 13, 0, 0, Math.PI * 2)
    c.fill()
    for (const side of [-1, 1]) {
      c.fillStyle = '#060917'
      c.fillRect(side * 79 - 16, -37, 32, 40)
    }
    poly(
      gradient(c, -85, -6, '#fff8bf', paint, shade, '#6b2031'),
      -99,
      -44,
      -95,
      -57,
      -73,
      -62,
      -53,
      -85,
      -34,
      -89,
      34,
      -89,
      53,
      -85,
      73,
      -62,
      95,
      -57,
      99,
      -44,
      94,
      -13,
      65,
      -7,
      -65,
      -7,
      -94,
      -13
    )
    poly(
      gradient(c, -86, -55, '#925990', '#141735', '#070a1b'),
      -66,
      -62,
      -49,
      -82,
      -32,
      -85,
      32,
      -85,
      49,
      -82,
      66,
      -62
    )
    poly('#e8a5ab88', -51, -79, 43, -82, 52, -74, -58, -71)
    poly('#17112b', -92, -47, -71, -51, 71, -51, 92, -47, 84, -29, -84, -29)
    poly('#141020', -94, -21, -51, -24, -37, -20, 37, -20, 51, -24, 94, -21, 75, -6, -75, -6)
    c.fillStyle = '#111326'
    c.fillRect(-84, -59, 168, 5)
    c.fillRect(-69, -56, 6, 6)
    c.fillRect(63, -56, 6, 6)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.shadowColor = '#ff123e'
      c.shadowBlur = 14
      poly('#ff1744', 16, -42, 90, -47, 85, -35, 33, -35)
      poly('#ffedce', 24, -41, 88, -45, 84, -42, 34, -39)
      c.shadowBlur = 0
      c.fillStyle = '#bcb5c3'
      c.fillRect(56, -17, 19, 8)
      c.fillStyle = '#101022'
      c.fillRect(58, -16, 15, 6)
      if (boost && !rival) poly('#70faff', 57, -13, 74, -13, 69, 25 + Math.sin(time * 60) * 14)
      c.restore()
    }
    c.fillStyle = '#f2e7cc'
    c.fillRect(-16, -32, 32, 12)
    c.fillStyle = '#17122a'
    c.font = 'bold 9px Arial'
    c.textAlign = 'center'
    c.fillText(rival ? 'BOL' : 'PZO', 0, -23)
    c.restore()
  }
  function palm(x, y, k, side) {
    c.save()
    c.translate(x, y)
    c.scale(k * side, k)
    poly('#181331', 0, 0, 5, -96, 8, -97, 7, 0)
    for (let i = -3; i <= 3; i++) {
      c.save()
      c.translate(6, -95)
      c.rotate(i * 0.68)
      c.fillStyle = '#14102c'
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(-8, -37, 15, -51)
      c.quadraticCurveTo(3, -35, 6, -14)
      c.fill()
      c.restore()
    }
    c.restore()
  }
  const rivalDistance = (t) => Math.max(0, t - 2.65) * 47
  function draw() {
    c.drawImage(sky, 0, 0)
    const horizon = h * 0.44,
      scale = Math.min(w * 0.84, h * 1.7),
      f = scale * (boost ? 0.68 : 0.78),
      eye = ((h * 0.79 - horizon) * 6) / f
    c.fillStyle = '#17152d'
    c.fillRect(0, horizon, w, h)
    const heading = route.heading(distance)
    const point = (d) => {
      const k = f / (d + 6)
      return {
        x: w / 2 + (Math.sin(route.heading(distance + d * 0.56) - heading) * d - lane) * k,
        y: horizon + eye * k,
        k,
      }
    }
    let prev = point(400)
    const gap = rivalDistance(time) - distance
    for (let i = 119; i >= 0; i--) {
      const d = i * 3,
        cur = point(d),
        { x, y, k } = cur,
        n = Math.floor((distance + d) / 3)
      const strip = (a, b, color) =>
        poly(
          color,
          x + a * k,
          y + 1,
          x + b * k,
          y + 1,
          prev.x + b * prev.k,
          prev.y,
          prev.x + a * prev.k,
          prev.y
        )
      strip(-6, 6, n % 2 ? '#28243c' : '#29253d')
      strip(-1.1, 1.1, '#ec638216')
      for (const side of [-1, 1]) {
        strip(5.2 * side, 6 * side, n % 2 ? '#ed4768' : '#f7d5bd')
        strip(4.96 * side, 5.04 * side, '#ffe8ba')
        if (n % 3 === 0) strip(1.69 * side, 1.78 * side, '#efe0cf')
      }
      if (i > 0) {
        const z = n * 3 - distance,
          { x: u, y: v, k: q } = point(z)
        for (const side of [-1, 1]) {
          const edge = u + side * q * 6
          if (n % 6 === 0) palm(u + side * q * 10, v, q * 0.104, side)
          c.fillStyle = side === 1 ? '#37edfa' : '#ff417d'
          c.fillRect(edge - q * 0.06, v - q * 1.2, q * 0.12, q * 1.2)
          if (n % 8 === 0) {
            c.fillStyle = '#141427'
            c.fillRect(edge, v - 6 * q, q * 0.08, q * 6)
            c.fillRect(edge - (side === 1 ? q * 1.7 : 0), v - 6 * q, 1.8 * q, q * 0.1)
            c.shadowBlur = 16
            c.shadowColor = side === 1 ? 'cyan' : '#ff4268'
            c.fillStyle = '#fff4dd'
            c.fillRect(edge - q * side * 1.5, v - q * 5.98, q * 0.55, q * 0.09)
            c.shadowBlur = 0
          }
        }
        if (n % 26 === 15) {
          const a = padLane(n)
          poly(
            '#10f3ff',
            u + (a - 1) * q,
            v,
            u + a * q,
            v - q * 0.4,
            u + (a + 1) * q,
            v,
            u + a * q,
            v - q * 0.15
          )
        }
      }
      if (distance + d <= route.length && distance + d + 3 > route.length) {
        for (let j = -10; j < 10; j++) strip(j * 0.5, j * 0.5 + 0.5, j % 2 ? 'white' : 'black')
        c.fillStyle = '#fcff55'
        c.fillRect(x - 6 * k, y - 5 * k, 12 * k, k)
        c.fillStyle = '#121226'
        c.font = '900 ' + k * 0.82 + 'px Arial'
        c.textAlign = 'center'
        c.fillText('LOEFLING', x, y - 4.2 * k)
      }
      if (gap >= d && gap < d + 3) {
        const r = point(gap)
        car(r.x + 2 * r.k, r.y, r.k * 0.011, true)
      }
      prev = cur
    }
    car(w / 2, h * 0.79, scale * 0.00164, false)
    if (phase !== 'run') return
    if (boost) {
      c.strokeStyle = '#81fbff77'
      c.lineWidth = 2
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4,
          r = 0.37 + ((time * 1.3 + i * 0.23) % 0.43)
        c.beginPath()
        c.moveTo(w * (0.5 + r * Math.cos(a)), h * (0.5 + r * Math.sin(a)))
        c.lineTo(w * (0.5 + (r + 0.13) * Math.cos(a)), h * (0.5 + (r + 0.13) * Math.sin(a)))
        c.stroke()
      }
    }
    const unit = Math.max(13, Math.min(w / 30, h / 27))
    c.textAlign = 'left'
    c.fillStyle = 'white'
    c.font = '900 ' + unit + 'px Nunito, sans-serif'
    c.fillText(Math.round(speed * 3.6) + ' km/h', 20, 42)
    c.font = 'bold ' + unit * 0.77 + 'px Arial'
    c.fillText(
      Math.ceil(route.length - distance) +
        ' m   /   ' +
        (gap > 0 ? '2' : '1') +
        'º   /   ' +
        Math.max(0, time).toFixed(2) +
        ' s',
      20,
      70
    )
    c.fillStyle = '#35324c'
    c.fillRect(20, 83, w * 0.31, 7)
    c.fillStyle = '#3cffff'
    c.fillRect(20, 83, w * 0.31 * charge, 7)
    c.fillStyle = '#fcff55'
    c.fillRect(0, 0, (w * distance) / route.length, 5)
    if (time < 0.7) {
      c.textAlign = 'center'
      c.font = 'italic 1000 ' + unit * 4 + 'px Nunito,sans-serif'
      c.fillText(time < 0 ? Math.ceil(-time) : text('¡YA!', 'GO!'), w / 2, h * 0.42)
    }
  }
  function padLane(n) {
    return [-3, 0, 3, 0][Math.floor(n / 26) % 4]
  }
  function tickRace(now) {
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    time += dt
    if (time >= 0) {
      boost = held.has(2) && charge > 0
      const steer = Number(held.has(1)) - Number(held.has(-1))
      lane = clamp(lane + steer * dt * 6.8, -4.8, 4.8)
      const curb = Math.abs(lane) > 4.1
      speed = clamp(
        speed + dt * (curb ? -24 : boost ? 17 : 9),
        0,
        curb ? 30 : boost ? 67 : Math.max(46, speed - 10 * dt)
      )
      if (boost) charge = Math.max(0, charge - dt * 0.18)
      const before = distance
      distance += speed * dt
      lane -= speed * (route.heading(distance) - route.heading(before)) * 0.14
      const n = Math.floor(before / 3) + 1
      if (n % 26 === 15 && before < n * 3 && distance >= n * 3 && Math.abs(lane - padLane(n)) < 1.25)
        charge = Math.min(1, charge + 0.38)
    }
    draw()
    if (distance >= route.length) {
      phase = 'finish'
      if (!best || time < best) {
        best = time
        try {
          localStorage.setItem('pzo.loefling.1', String(best))
        } catch {}
      }
      menu(
        rivalDistance(time) < route.length ? text('¡GANASTE!', 'VICTORY') : text('SEGUNDO', 'SECOND'),
        time.toFixed(2) + ' s'
      )
    } else frameID = requestAnimationFrame(tickRace)
  }
  function menu(title, detail) {
    keysPanel.hidden = true
    grid.hidden = false
    grid.querySelector('h1').textContent = title
    grid.querySelector('p').textContent =
      detail + (best ? ' · ' + text('Récord ', 'Best ') + best.toFixed(2) + ' s' : '')
    $('goRace').textContent =
      phase === 'finish' ? text('Revancha', 'Retry') : text('Iniciar pique', 'Start sprint')
  }
  function resetRace() {
    time = -3
    distance = speed = 0
    lane = -2
    charge = 0.66
    boost = false
    held.clear()
  }
  function openRace() {
    if (!root.hidden || popup.open || checkDeadline()) return
    stop()
    raceStartedAt = Date.now()
    root.hidden = false
    phase = 'grid'
    resetRace()
    resizeRace()
    draw()
    menu(
      'LOEFLING',
      (route.length / 1000).toFixed(2) +
        ' km · ' +
        text(
          'Aceleras automáticamente. Gira con A/D o ◀ ▶. Recoge flechas celestes y usa espacio para el nitro.',
          'Auto throttle. Steer with A/D or ◀ ▶. Collect cyan arrows and press Space for nitro.'
        )
    )
  }
  function start() {
    if (phase === 'run') return
    resetRace()
    phase = 'run'
    grid.hidden = true
    keysPanel.hidden = false
    last = performance.now()
    frameID = requestAnimationFrame(tickRace)
  }
  function leave() {
    cancelAnimationFrame(frameID)
    held.clear()
    root.hidden = true
    phase = ''
    if (g.deadline && !g.done) {
      g.deadline += Math.max(0, Date.now() - raceStartedAt)
      save()
    }
    raceStartedAt = null
    canvas.width = 1
    sky = null
    if (location.hash === '#pique')
      history.replaceState(null, '', location.pathname + location.search)
    resumeTerm()
    refreshMap()
  }
  $('racePin').onclick = openRace
  $('goRace').onclick = start
  $('leaveRace').onclick = leave
  for (const b of keysPanel.children) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      held.add(+b.dataset.turn)
    }
    b.onlostpointercapture = b.onpointercancel = b.onpointerup = () => held.delete(+b.dataset.turn)
  }
  for (const event of ['keydown', 'keyup'])
    addEventListener(
      event,
      (e) => {
        if (root.hidden) return
        e.stopImmediatePropagation()
        e.preventDefault()
        const code = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, Space: 2 }[e.code]
        if (event === 'keyup') held.delete(code)
        else if (e.code === 'Escape') leave()
        else if (e.code === 'Enter' && !e.repeat) start()
        else if (code) held.add(code)
      },
      true
    )
  addEventListener('blur', () => held.clear())
  addEventListener('resize', () => {
    if (!root.hidden) {
      resizeRace()
      draw()
    }
  })
  function link() {
    if (location.hash === '#pique') openRace()
  }
  addEventListener('hashchange', link)
  // Restore the city and the election clock before following a direct link.
  addEventListener('DOMContentLoaded', link, { once: true })
})()
