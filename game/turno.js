// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let started, previous, listeners
  const t = (es, en) => (lang === 'es' ? es : en)
  const paths = turnoRoute.map((points) => {
    let length = 0
    const nodes = points.map(([x, z], i) => {
      if (i) length += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
      return { x, z, d: length }
    })
    function at(d) {
      d = clamp(d, 0, length)
      const j = nodes.findIndex((p, i) => i && p.d >= d)
      const a = nodes[j - 1],
        b = nodes[j],
        f = (d - a.d) / (b.d - a.d)
      return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]
    }
    return {
      length,
      nodes,
      pose(d, lane) {
        const [x, z] = at(d),
          [u, v] = at(d - 10),
          [r, s] = at(d + 16)
        const a = Math.atan2(r - u, v - s)
        return { x: x + lane * Math.cos(a), z: z + lane * Math.sin(a), a }
      },
    }
  })
  let stage = 0,
    d = 0,
    lane = 0,
    count = 0,
    gate,
    mode,
    boost = 0,
    root,
    ring
  let checkpoint, navigation
  const held = new Set(),
    results = []
  const stops = ['Mercado de Unare', 'Terminal de Pasajeros', 'Hospital Uyapar']
  function jobs() {
    return [
      [
        t('Busca una planta eléctrica', 'Pick up a generator'),
        t('¡Hay dos plantas!', 'Two generators!'),
        t(
          'Una va al hospital. ¿A dónde mandamos la otra?',
          'One goes to the hospital. Where should we send the other?'
        ),
        [
          t('Al mercado', 'The market'),
          t('Los puestos vuelven a abrir.', 'The market stalls reopen.'),
        ],
        [
          t('A la escuela', 'The school'),
          t('La escuela recupera la luz.', 'The school lights come back on.'),
        ],
      ],
      [
        t('Busca al personal de guardia', 'Pick up the night crew'),
        t('¡Arrancan los buses!', 'The buses are running!'),
        t(
          'Un bus lleva al personal al Uyapar. ¿A quién recoge el segundo?',
          'One bus takes the staff to Uyapar. Who gets the second bus?'
        ),
        [
          t('A los pacientes', 'Patients'),
          t('Los pacientes llegan a sus citas.', 'Patients make their appointments.'),
        ],
        [
          t('A las familias', 'Families'),
          t('Las familias pueden visitar a los pacientes.', 'Families can visit their loved ones.'),
        ],
      ],
      [
        t('Lleva la planta al hospital', 'Deliver the generator'),
        t('¡Volvió la luz!', 'Power is back!'),
        t(
          'Emergencias ya tiene luz y personal. ¿Qué abrimos también?',
          'The ER has power and staff. What else should we open?'
        ),
        [
          t('La farmacia', 'The pharmacy'),
          t('La farmacia abre toda la noche.', 'The pharmacy stays open all night.'),
        ],
        [
          t('El laboratorio', 'The lab'),
          t('El laboratorio vuelve a hacer exámenes.', 'The lab starts running tests again.'),
        ],
      ],
    ]
  }
  function button(label, id) {
    return '<button data-turno="' + id + '">' + label + '</button>'
  }
  function finish() {
    if (mode !== 'intro')
      checkpoint = ['drive', 'pause', 'choice', 'report'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            d,
            lane,
            count,
            gate,
            results: [...results],
          }
        : null
    held.clear()
    listeners.abort()
    scene3d.scene.remove(ring)
    ring.geometry.dispose()
    ring.material.dispose()
    root.remove()
    document.body.classList.remove('short')
    Object.assign(car, previous.car)
    ;({ driving, hoodView, viewPitch, viewYaw } = previous)
    globalThis.shortStory = null
    if (g.deadline && !g.done) g.deadline += Date.now() - started
    if (mode === 'end' && !g.done && !g.uyapar) {
      g.uyapar = true
      tally(g)
      notice(t('Uyapar en servicio · Salud +10', 'Uyapar is open · Health +10'))
    }
    save()
    showMap(true)
    if (previous.issues) showIssues()
    render()
    resumeTerm()
  }
  function feedback() {
    const title = 'Wayana beta · ' + stops[stage]
    const body = t(
      '¿Dónde te quedaste? ¿Qué esperabas que pasara?',
      'Where did you get stuck? What did you expect to happen?'
    )
    return (
      '<a class="tripFeedback" target="_blank" rel="noopener noreferrer" href="https://github.com/InojosaCS/Wayana/issues/new?title=' +
      encodeURIComponent(title) +
      '&amp;body=' +
      encodeURIComponent(body) +
      '">' +
      t('Opinar sobre la beta · GitHub público ↗', 'Beta feedback · Public GitHub ↗') +
      '</a>'
    )
  }
  function panel(title, body, actions) {
    root.scrollTop = 0
    root.className = 'brief'
    root.innerHTML =
      '<div class="tools">' +
      button(lang === 'es' ? 'EN' : 'ES', 'lang') +
      musicButton() +
      '<button class="skipSong" onclick="soundtrack.next()" aria-label="' +
      t('Siguiente canción', 'Next track') +
      '" title="' +
      t('Siguiente canción', 'Next track') +
      ' (N)">⏭</button>' +
      button(t('Mapa', 'Map'), 'map') +
      '</div><article><div class="tricolor"></div><small>PUERTO ORDAZ / ' +
      (mode === 'intro'
        ? '5–8 MIN'
        : mode === 'end'
          ? '3 / 3'
          : stage + 1 + ' / 3　' + stops[stage]) +
      '</small><h1>' +
      title +
      '</h1>' +
      body +
      '<footer>' +
      actions +
      '</footer>' +
      (mode === 'pause' || mode === 'end' ? feedback() : '') +
      '</article>'
  }
  function show() {
    const job = jobs()[stage]
    if (mode === 'intro' && checkpoint)
      return panel(
        t('Continuar misión', 'Resume mission'),
        '<p>' + stops[checkpoint.stage] + ' · ' + jobs()[checkpoint.stage][0] + '</p>' + guide(),
        button(t('Seguir', 'Resume'), 'continue') + button(t('Reiniciar', 'Restart'), 'again')
      )
    if (mode === 'intro')
      return panel(
        t('Turno de noche', 'Night shift'),
        '<div class="call"><div class="portrait p1"></div><p><b>' +
          t('Mamá · Turno de noche', 'Mamá · Night shift') +
          '</b><br>' +
          t(
            '«Se fue la luz en el Uyapar y estamos varados en el terminal. ¿Nos ayudas?»',
            '“Uyapar lost power and we’re stuck at the bus station. Can you help?”'
          ) +
          '</p></div>' +
          guide(),
        button(t('Ir al mercado →', 'Go to the market →'), 'drive')
      )
    if (mode === 'choice')
      return panel(job[1], '<p>' + job[2] + '</p>', button(job[3][0], '0') + button(job[4][0], '1'))
    if (mode === 'report')
      return panel(
        t('¡Listo!', 'Done!'),
        '<p>' +
          jobs()[stage][3 + results[stage]][1] +
          '</p><p>' +
          t('Siguiente parada', 'Next stop') +
          ' · ' +
          stops[stage + 1] +
          '</p>',
        button(t('Continuar →', 'Continue →'), 'next')
      )
    if (mode === 'end')
      return panel(
        '¡Venezuela se arregló!',
        '<p>' +
          t(
            'Mamá dice «Bueno, por lo menos el Uyapar. ¡Ya estamos de guardia!»',
            'Mamá says “Well, Uyapar did, anyway. We’re on duty!”'
          ) +
          '</p>' +
          results.map((n, i) => '<div>✓ ' + jobs()[i][3 + n][1] + '</div>').join('') +
          '<p>★ ' +
          count +
          ' / 27　' +
          t('Aros dorados', 'Golden rings') +
          '</p>',
        button(
          t('Volver al mapa', 'Return to map') +
            (!g.done && !g.uyapar ? t(' · Salud +10', ' · Health +10') : ''),
          'map'
        )
      )
    root.scrollTop = 0
    root.className = 'trip'
    root.innerHTML =
      '<aside><small>' +
      (stage + 1) +
      ' / 3　' +
      stops[stage] +
      '</small><br>' +
      job[0] +
      '<progress max="1"></progress><div id="meters"></div><div id="direction"></div></aside><div class="tools">' +
      button('← ' + t('Mapa', 'Map'), 'map') +
      button(t('Pausa', 'Pause'), 'pause') +
      '</div><div id="routeBox"><svg viewBox="0 0 180 115" aria-hidden="true"></svg><span></span></div><div id="pedals">' +
      button('◀', 'left') +
      button(t('Reversa', 'Reverse'), 'reverse') +
      button(t('Acelerar', 'Boost'), 'gas') +
      button('▶', 'right') +
      '</div><div id="tip"></div>'
    navigation = buildRoute(paths[stage])
    updateGuide()
  }
  function guide() {
    return (
      '<ol class="itinerary">' +
      stops.map((stop, i) => '<li><b>' + stop + '</b><br>' + jobs()[i][0] + '</li>').join('') +
      '</ol><p class="how">' +
      t(
        'El carro avanza y gira solo. Elige una opción en cada parada. Al final, vuelve al mapa para terminar.',
        'The car drives and turns automatically. Pick one option at each stop. Return to the map at the end to finish.'
      ) +
      '</p>'
    )
  }
  function buildRoute(path) {
    const xs = path.nodes.map((n) => n.x),
      zs = path.nodes.map((n) => n.z)
    const x = Math.min(...xs),
      z = Math.min(...zs),
      w = Math.max(...xs) - x,
      h = Math.max(...zs) - z
    const scale = Math.min(152 / Math.max(1, w), 87 / Math.max(1, h))
    const project = (u, v) => [90 + (u - x - w / 2) * scale, 57 + (v - z - h / 2) * scale]
    const points = path.nodes.map((n) => project(n.x, n.z))
    const [tx, ty] = points[points.length - 1]
    const svg = root.querySelector('#routeBox svg')
    svg.innerHTML =
      '<g fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><polyline points="' +
      points.join(' ') +
      '" stroke="#ffcd35"/><polyline id="covered" stroke="#67809b"/></g><circle cx="' +
      tx +
      '" cy="' +
      ty +
      '" r="7" fill="#ffcd35" stroke="#152f46" stroke-width="2"/><circle id="here" r="5" fill="#20baff" stroke="white" stroke-width="2.5"/>'
    root.querySelector('#routeBox span').innerHTML =
      '<b style="color:#20baff">●</b> ' +
      t('Tú', 'You') +
      '   <b style="color:#ffcd35">●</b> ' +
      t('Destino', 'Goal')
    const covered = $('covered'),
      here = $('here')
    return () => {
      const [a, b] = project(car.x, car.z)
      here.setAttribute('cx', a)
      here.setAttribute('cy', b)
      const next = path.nodes.findIndex((n) => n.d > d)
      covered.setAttribute(
        'points',
        points.slice(0, next < 0 ? points.length : next).join(' ') + ' ' + a + ',' + b
      )
    }
  }
  function updateGuide() {
    const path = paths[stage],
      left = Math.ceil(path.length - d)
    navigation()
    $('meters').textContent =
      left.toLocaleString(lang === 'es' ? 'es-VE' : 'en-US') +
      ' m  ·  ' +
      Math.round(Math.abs(speed) * 3.6) +
      ' km/h  ·  ★ ' +
      count +
      '/27'
    root.querySelector('progress').value = d / path.length
    const a = path.pose(d + 5, 0).a,
      b = path.pose(d + 105, 0).a
    const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    $('direction').textContent = held.has('reverse')
      ? t('↓ Reversa · Suelta para seguir', '↓ Reverse · Release to continue')
      : left < 120
        ? t('⚑ Llegando · Elige una opción', '⚑ Arriving · Pick one option')
        : Math.abs(turn) < 0.38
          ? t('↑ Sigue recto', '↑ Straight ahead')
          : turn > 0
            ? t('↱ Próximo giro a la derecha', '↱ Right turn ahead')
            : t('↰ Próximo giro a la izquierda', '↰ Left turn ahead')
    $('tip').textContent = boost
      ? t('★ ¡Turbo!', '★ Boost!')
      : t('Ruta automática · ◀ ▶ para los aros opcionales', 'Auto drive · ◀ ▶ for optional rings')
  }
  function gatePose() {
    ring.visible = gate <= 9
    const pos = paths[stage].pose(
      (paths[stage].length * gate) / 10,
      gate % 3 === 0 ? 0 : gate % 3 === 1 ? -1.65 : 1.65
    )
    ring.position.set(pos.x, 1.65, pos.z)
    ring.rotation.y = -pos.a
  }
  function go() {
    mode = 'drive'
    gate = 1
    lane = d = boost = speed = 0
    held.clear()
    gatePose()
    show()
  }
  function pause() {
    mode = 'pause'
    held.clear()
    panel(
      t('En pausa', 'Paused'),
      guide() +
        '<p class="how">' +
        t(
          'W / ↑ acelera · S / ↓ retrocede · A / D cambia de carril. M vuelve al mapa y guarda tu avance en esta partida.',
          'W / ↑ boosts · S / ↓ reverses · A / D changes lanes. M returns to the map and keeps your place this session.'
        ) +
        '</p>',
      button(t('Seguir', 'Resume'), 'resume') + button(t('Reiniciar', 'Restart'), 'again')
    )
  }
  function action(id) {
    if (id === 'lang') {
      changeLanguage()
      return mode === 'pause' ? pause() : show()
    }
    if (id === 'map') return finish()
    if (id === 'continue' && checkpoint) {
      ;({ stage, d, lane, count, gate, mode } = checkpoint)
      results.splice(0, results.length, ...checkpoint.results)
      checkpoint = null
      boost = speed = 0
      Object.assign(car, paths[stage].pose(d, lane))
      gatePose()
      show()
      return
    }
    if (id === 'again') {
      checkpoint = null
      stage = count = 0
      results.length = 0
      mode = 'intro'
      Object.assign(car, paths[0].pose(0, 0))
      ring.visible = false
      show()
    }
    if (id === 'pause') pause()
    if (id === 'resume') {
      mode = 'drive'
      show()
    }
    if (id === 'drive' && mode === 'intro') go()
    if (id === 'next' && mode === 'report') {
      stage++
      go()
    }
    if (mode === 'choice' && (id === '0' || id === '1')) {
      results.push(+id)
      mode = stage === 2 ? 'end' : 'report'
      show()
    }
  }
  function start() {
    if (globalThis.shortStory || popup.open || raceStartedAt !== null || checkDeadline()) return
    started = Date.now()
    clearInterval(ticker)
    previous = { car: { ...car }, driving, hoodView, viewPitch, viewYaw, issues: issueView }
    globalThis.shortStory = nightShift
    listeners = new AbortController()
    stage = count = 0
    results.length = 0
    showMap(false)
    stop()
    driving = true
    hoodView = false
    viewPitch = viewYaw = 0
    Object.assign(car, paths[0].pose(0, 0))
    document.body.classList.add('short')
    root = document.createElement('div')
    root.id = 'turno'
    document.body.append(root)
    ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.13, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xffbf13 })
    )
    ring.visible = false
    scene3d.scene.add(ring)
    root.onclick = (e) => action(e.target.dataset.turno)
    root.onpointerdown = (e) => {
      const key = e.target.dataset.turno
      if (['left', 'right', 'gas', 'reverse'].includes(key)) {
        e.target.setPointerCapture(e.pointerId)
        held.add(key)
        e.target.onlostpointercapture = () => held.delete(key)
      }
    }
    for (const name of ['keydown', 'keyup'])
      window.addEventListener(
        name,
        (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'KeyJ' || e.code === 'KeyN') return
          e.stopImmediatePropagation()
          if (e.code === 'KeyM' && name === 'keydown' && !e.repeat) {
            e.preventDefault()
            finish()
            return
          }
          const key = {
            KeyS: 'reverse',
            ArrowDown: 'reverse',
            KeyW: 'gas',
            ArrowUp: 'gas',
            KeyA: 'left',
            ArrowLeft: 'left',
            KeyD: 'right',
            ArrowRight: 'right',
          }[e.code]
          if (name === 'keyup') {
            held.delete(key)
            return
          }
          if (e.code === 'Escape' && !e.repeat) {
            if (mode === 'drive') pause()
            else if (mode === 'pause') action('resume')
            else finish()
          }
          if (key && mode === 'drive') {
            held.add(key)
            e.preventDefault()
          }
        },
        { capture: true, signal: listeners.signal }
      )
    window.addEventListener('blur', () => held.clear(), { signal: listeners.signal })
    mode = 'intro'
    show()
  }
  function frame(dt, ms) {
    if (mode === 'drive') {
      const path = paths[stage]
      const steer = Number(held.has('right')) - Number(held.has('left'))
      lane = clamp(lane + steer * dt * 4, -1.9, 1.9)
      boost = Math.max(0, boost - dt)
      // Cruise by default. Reversing stays on this leg and never resets earned rings.
      const reverse = held.has('reverse')
      const targetSpeed = reverse ? -12 : boost ? 41 : held.has('gas') ? 38 : 32
      speed += clamp(targetSpeed - speed, -dt * 65, dt * 21)
      d = clamp(d + speed * dt, 0, path.length)
      if (d === 0 && speed < 0) speed = 0
      Object.assign(car, path.pose(d, lane))
      if (gate <= 9 && d >= (path.length * gate) / 10) {
        if (Math.abs(lane - (gate % 3 === 0 ? 0 : gate % 3 === 1 ? -1.65 : 1.65)) < 1.26) {
          count++
          boost = 2
        }
        gate++
        gatePose()
      }
      updateGuide()
      if (d >= path.length) {
        mode = 'choice'
        held.clear()
        speed = 0
        show()
      }
    }
    scene3d.draw(dt, ms)
  }
  return { start, frame }
})()
