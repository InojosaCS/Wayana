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
      points.push({ x, z, d, angle: Math.atan2(dz, -dx) })
      d += Math.hypot(dx, dz)
      x = p[i]
      z = p[i + 1]
    }
  }
  return {
    length: d,
    // Follow the surveyed polyline exactly. Only smooth the viewing direction.
    pose(meters, offset = 0) {
      const s = Math.max(0, Math.min(d, meters))
      let section = points[0]
      for (const next of points) {
        if (next.d > s) break
        section = next
      }
      const yaw = -Math.PI / 2 - this.heading(s)
      return {
        x: section.x - Math.cos(section.angle) * (s - section.d) + Math.cos(yaw) * offset,
        z: section.z + Math.sin(section.angle) * (s - section.d) + Math.sin(yaw) * offset,
        a: yaw,
      }
    },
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
    best = Number(localStorage.getItem('pzo.loefling.2')) || 0
  } catch {}
  function resizeRace() {
    const ratio = Math.min(devicePixelRatio, 1920 / innerWidth, 1200 / innerHeight)
    w = canvas.width = Math.round(innerWidth * ratio)
    h = canvas.height = Math.round(innerHeight * ratio)
  }
  const rivalDistance = (t) => Math.max(0, t - 2.65) * 47
  function draw() {
    const gap = rivalDistance(time) - distance
    scene3d.sprint(route, distance, lane * 0.62, rivalDistance(time), boost, padLane)
    c.clearRect(0, 0, w, h)
    const wash = c.createLinearGradient(0, 0, 0, h)
    wash.addColorStop(0, '#0d1028ad')
    wash.addColorStop(0.32, '#ff973308')
    wash.addColorStop(0.75, '#f8494205')
    wash.addColorStop(1, '#12092785')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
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
    // Offsets follow the type size, which grows with the display density.
    const edge = unit * 0.8,
      meter = unit * 2.75
    c.textAlign = 'left'
    c.fillStyle = 'white'
    c.font = '900 ' + unit + 'px Nunito, sans-serif'
    c.fillText(Math.round(speed * 3.6) + ' km/h', edge, unit * 1.3)
    c.font = 'bold ' + unit * 0.77 + 'px Arial'
    c.fillText(
      Math.max(0, Math.ceil(route.length - distance)) +
        ' m   /   ' +
        (gap > 0 ? '2' : '1') +
        'º   /   ' +
        Math.max(0, time).toFixed(2) +
        ' s',
      edge,
      unit * 2.3
    )
    c.fillStyle = '#35324c'
    c.fillRect(edge, meter, w * 0.31, unit * 0.24)
    c.fillStyle = '#3cffff'
    c.fillRect(edge, meter, w * 0.31 * charge, unit * 0.24)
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
      // Keep the passing lane clear when both cars are side by side.
      const gap = Math.abs(rivalDistance(time) - distance)
      if (gap < 12) lane = Math.min(lane, -0.6 + Math.max(0, gap - 5) * 0.76)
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
          localStorage.setItem('pzo.loefling.2', String(best))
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
    grid.querySelector('h2').textContent = title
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
    if (!scene3d?.sprint) return
    if (!root.hidden || popup.open) return
    stop()
    raceStartedAt = Date.now()
    root.hidden = false
    scene3d.aerial.release()
    phase = 'grid'
    resetRace()
    resizeRace()
    // Warm adjacent street tiles while the driver reads the controls.
    let warm = 20
    function preview() {
      draw()
      if (--warm > 0) frameID = requestAnimationFrame(preview)
    }
    preview()
    menu(
      'LOEFLING',
      (route.length / 1000).toFixed(2) +
        ' km · ' +
        text(
          'Aceleras automáticamente. Gira con A/D, las flechas o el control circular. Recoge flechas celestes y usa espacio para el nitro.',
          'Auto throttle. Steer with A/D, the arrow keys or the round pad. Collect cyan arrows and press Space for nitro.'
        )
    )
  }
  function start() {
    if (phase === 'run') return
    cancelAnimationFrame(frameID)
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
    raceStartedAt = null
    canvas.width = 1
    scene3d.endSprint()
    if (location.hash === '#pique')
      history.replaceState(null, '', location.pathname + location.search)
    refreshMap()
  }
  $('racePin').onclick = openRace
  $('goRace').onclick = start
  $('leaveRace').onclick = leave
  // The pad steers the same three-position wheel as the keys.
  roundPad($('racePad'), {
    steerOnly: true,
    input: {
      set x(v) {
        for (const side of [-1, 1]) {
          if (v * side > 0.18) held.add(side)
          else held.delete(side)
        }
      },
      set y(_) {},
    },
  })
  for (const b of keysPanel.querySelectorAll('button')) {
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
        if (phase === 'run') racePadKeys()
      },
      true
    )
  function racePadKeys() {
    for (const pad of roundPads)
      if (pad.el.id === 'racePad') pad.mirror(Number(held.has(1)) - Number(held.has(-1)), 0)
  }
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
