// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let started, previous, listeners, errand
  const t = (es, en) => (lang === 'es' ? es : en)
  const spawn = { x: -14.7, z: -295.7, a: -1.94 }
  let stage = 0,
    mode,
    root,
    checkpoint,
    gps,
    wide,
    lastGuide,
    initialDistance
  function halt() {
    held.clear()
    stop()
  }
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
    if (!errand && mode !== 'intro')
      checkpoint = ['drive', 'pause', 'choice', 'report'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            position: { ...car },
            results: [...results],
          }
        : null
    halt()
    listeners.abort()
    gps = null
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
    if (errand) {
      const done = errand
      errand = null
      done(mode === 'delivered')
    }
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
    const job = errand ? [t('Busca materiales', 'Pick up supplies')] : jobs()[stage]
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
          results.map((n, i) => '<div>✓ ' + jobs()[i][3 + n][1] + '</div>').join(''),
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
      (errand ? 'Paseo Las Américas' : stage + 1 + ' / 3　' + stops[stage]) +
      '</small><br>' +
      job[0] +
      '<progress max="1"></progress><div id="meters"></div><div id="direction"></div></aside><div class="tools">' +
      button('← ' + t('Mapa', 'Map'), 'map') +
      button(t('Pausa', 'Pause'), 'pause') +
      '</div><button id="routeBox" data-turno="zoom"><canvas width="420" height="320"></canvas><span></span></button><div id="pedals">' +
      button('◀', 'left') +
      button('▼', 'reverse') +
      button(t('Freno', 'Brake'), 'brake') +
      button('▲', 'gas') +
      button('▶', 'right') +
      '</div><div id="tip"></div><button id="collect" data-turno="collect" hidden></button>'
    root.querySelector('#routeBox').classList.toggle('wide', wide)
    lastGuide = -Infinity
    updateGuide()
  }
  function guide() {
    return (
      '<ol class="itinerary">' +
      stops.map((stop, i) => '<li><b>' + stop + '</b><br>' + jobs()[i][0] + '</li>').join('') +
      '</ol><p class="how">' +
      t(
        'Maneja por donde quieras. Sigue el GPS morado hasta la zona amarilla, pulsa T y elige una opción. ↑ acelera · ↓ frena y retrocede · ← → gira. M vuelve al mapa.',
        'Take any route. Follow the purple GPS to the yellow zone, press T and choose an option. ↑ accelerates · ↓ brakes and reverses · ← → steer. M opens the map.'
      ) +
      '</p>'
    )
  }
  function updateGuide() {
    const ready = gps.arrived(car)
    const collect = $('collect')
    collect.hidden = !ready
    if (ready) {
      const label = [
        t('recoger la planta', 'pick up the generator'),
        t('recoger al personal', 'pick up the crew'),
        t('entregar la planta', 'deliver the generator'),
      ][stage]
      collect.textContent = errand
        ? t('Presiona T para recoger materiales', 'Press T to pick up supplies')
        : t('Presiona T para ', 'Press T to ') + label
      $('tip').hidden = true
    } else $('tip').hidden = false
    const { length, turn, points, ahead } = gps.route(car)
    gps.draw(root.querySelector('canvas'), car, points, wide)
    root.querySelector('#routeBox span').textContent = wide
      ? t('− Volver al GPS', '− Back to GPS')
      : t('+ Ver ruta', '+ View route')
    $('meters').textContent =
      (ready ? 0 : Math.ceil(length)) + ' m  ·  ' + Math.round(Math.abs(speed) * 3.6) + ' km/h'
    root.querySelector('progress').value = 1 - length / initialDistance
    $('direction').textContent = ready
      ? t('⚑ Llegaste · Pulsa T', '⚑ Arrived · Press T')
      : length < 25
        ? t('⚑ Llegando', '⚑ Arriving')
        : Math.abs(turn) > 2.3
          ? t('↶ Da la vuelta despacio', '↶ Turn around slowly')
          : Math.abs(turn) < 0.35
            ? t('↑ Sigue recto', '↑ Straight ahead')
            : turn > 0
              ? t('↱ Gira a la derecha', '↱ Turn right')
              : t('↰ Gira a la izquierda', '↰ Turn left')
    if (ahead) $('direction').textContent += t(' en ', ' in ') + ahead + ' m'
    $('tip').textContent =
      speed < 0
        ? t('↓ Reversa', '↓ Reverse')
        : !speed && held.has('gas')
          ? t('↓ Retrocede y gira', '↓ Reverse and steer')
          : t('↑ Acelera · ↓ Reversa · ← → Gira', '↑ Gas · ↓ Reverse · ← → Steer')
  }
  function setupGPS() {
    gps = missionGPS(errand ? ['Paseo Las Américas', -827, 2] : sites[[2, 8, 4][stage]])
    initialDistance = Math.max(1, gps.route(car).length)
    wide = false
  }
  function go() {
    mode = 'drive'
    halt()
    setupGPS()
    show()
  }
  function pause() {
    mode = 'pause'
    halt()
    if (errand)
      return panel(
        t('Materiales para la ciudad', 'City supplies'),
        '<p>' +
          t(
            'Sigue el GPS y pulsa T en la zona amarilla.',
            'Follow the GPS and press T in the yellow zone.'
          ) +
          '</p>',
        button(t('Seguir', 'Resume'), 'resume') +
          button(t('Volver a la alcaldía', 'Back to city hall'), 'map')
      )
    panel(
      t('En pausa', 'Paused'),
      guide() +
        '<p class="how">' +
        t(
          'W / ↑ acelera · S / ↓ retrocede · A / D gira · Espacio frena. M vuelve al mapa y guarda tu avance en esta partida.',
          'W / ↑ accelerates · S / ↓ reverses · A / D steers · Space brakes. M returns to the map and keeps your place this session.'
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
    if (id === 'collect' && mode === 'drive' && gps.arrived(car)) {
      halt()
      if (errand) {
        mode = 'delivered'
        return finish()
      }
      mode = 'choice'
      show()
      return
    }
    if (id === 'zoom') {
      wide = !wide
      root.querySelector('#routeBox').classList.toggle('wide', wide)
      updateGuide()
      return
    }
    if (id === 'map') return finish()
    if (id === 'continue' && checkpoint) {
      ;({ stage, mode } = checkpoint)
      results.splice(0, results.length, ...checkpoint.results)
      Object.assign(car, checkpoint.position)
      checkpoint = null
      if (mode === 'drive') setupGPS()
      show()
      return
    }
    if (id === 'again') {
      checkpoint = null
      stage = 0
      results.length = 0
      mode = 'intro'
      Object.assign(car, spawn)
      halt()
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
  function start(run = null) {
    if (globalThis.shortStory || popup.open || raceStartedAt !== null || checkDeadline()) return
    errand = run
    started = Date.now()
    clearInterval(ticker)
    previous = { car: { ...car }, driving, hoodView, viewPitch, viewYaw, issues: issueView }
    globalThis.shortStory = nightShift
    listeners = new AbortController()
    stage = 0
    results.length = 0
    showMap(false)
    stop()
    driving = true
    hoodView = false
    viewPitch = viewYaw = 0
    Object.assign(car, spawn)
    document.body.classList.add('short')
    root = document.createElement('div')
    root.id = 'turno'
    document.body.append(root)
    root.onclick = (e) => action(e.target.closest('[data-turno]')?.dataset.turno)
    root.onpointerdown = (e) => {
      const key = e.target.dataset.turno
      if (['left', 'right', 'gas', 'reverse', 'brake'].includes(key)) {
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
          if (e.code === 'KeyT' && name === 'keydown' && !e.repeat) return action('collect')
          const key = {
            Space: 'brake',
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
    window.addEventListener('blur', halt, { signal: listeners.signal })
    if (errand) return go()
    mode = 'intro'
    show()
  }
  function frame(dt, ms) {
    if (mode === 'drive') {
      keys.KeyW = held.has('gas')
      keys.KeyS = held.has('reverse')
      keys.KeyA = held.has('left')
      keys.KeyD = held.has('right')
      keys.Space = held.has('brake')
      const sub = Math.ceil(dt / 0.014)
      for (let i = 0; i < sub; i++) {
        driveStep(dt / sub)
      }
      if (mode === 'drive' && ms - lastGuide > 110) {
        lastGuide = ms
        updateGuide()
      }
    }
    scene3d.draw(dt, ms)
  }
  return { start, frame }
})()
