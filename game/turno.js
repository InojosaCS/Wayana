// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let started, previous, listeners, errand
  const t = (es, en) => (lang === 'es' ? es : en)
  const spawn = { x: -14.7, z: -295.7, a: -1.921 }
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
  const held = new Set()
  const destinations = [highlights.find(([name]) => name === 'Ciudad Traki Alta Vista'), sites[1]]
  const stops = destinations.map(([name]) => name)
  const par = 90
  let seconds = 0,
    running = false,
    spin = 0,
    perfect = false
  const timeText = () =>
    Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
  const inGreen = () => Math.abs(Math.sin(spin)) <= 0.34
  function meter() {
    const needle = $('startNeedle')
    needle.style.left = 50 + Math.sin(spin) * 49 + '%'
    needle.style.background = inGreen() ? '#fff' : '#10253e'
    $('startCue').textContent = inGreen()
      ? t('¡AHORA!', 'NOW!')
      : t('Espera el centro…', 'Wait for the middle…')
  }
  function button(label, id) {
    return '<button data-turno="' + id + '">' + label + '</button>'
  }
  function finish() {
    if (!errand && mode !== 'intro')
      checkpoint = ['drive', 'pause', 'ignition'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            position: { ...car },
            seconds,
            running,
            spin,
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
      notice(t('Primeros auxilios · Salud +10', 'First aid · Health +10'))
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
        ? '1–2 MIN'
        : mode === 'end'
          ? '2 / 2'
          : stage + 1 + ' / 2　' + stops[stage]) +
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
    const job = errand
      ? t('Busca materiales', 'Pick up supplies')
      : stage
        ? t('Lleva la planta', 'Deliver the generator')
        : t('Recoge la planta', 'Pick up the generator')
    if (mode === 'intro' && checkpoint)
      return panel(
        t('Continuar misión', 'Resume mission'),
        '<p>' + stops[checkpoint.stage] + ' · ' + timeText() + '</p>' + guide(),
        button(t('Seguir', 'Resume'), 'continue') + button(t('Reiniciar', 'Restart'), 'again')
      )
    if (mode === 'intro')
      return panel(
        t('¡Prende la final!', 'Power the final!'),
        '<div class="call"><div class="portrait p1"></div><p><b>' +
          t('Dani · Orinokia', 'Dani · Orinokia') +
          '</b><br>' +
          t(
            '«¡Chamo, nos quedamos sin luz en los penales! Trae la planta de Traki para la pantalla y el puesto de primeros auxilios.»',
            '“Blackout during penalties! Get the generator from Traki for the big screen and first aid tent.”'
          ) +
          '</p></div>' +
          guide(),
        button(t('Ir a Traki →', 'Go to Traki →'), 'drive')
      )
    if (mode === 'ignition') {
      panel(
        t('¡Dale arranque!', 'Fire it up!'),
        '<p>' +
          t(
            'Pulsa T o toca el botón cuando la raya cruce el centro verde. ¡Un arranque preciso vale una estrella!',
            'Press T or tap the button as the line crosses the green center. A perfect start earns a star!'
          ) +
          '</p>' +
          '<div style="position:relative;height:34px;background:linear-gradient(to right,#e59738 33.33%,#078468 33.33% 66.67%,#e59738 66.67%);border-radius:10px"><span id="startNeedle" style="position:absolute;top:-4px;bottom:-4px;width:6px;transform:translateX(-50%);border-radius:4px"></span></div><p id="startCue" style="text-align:center;font-weight:1000"></p>',
        button(t('T · Encender', 'T · Start'), 'collect')
      )
      meter()
      return
    }
    if (mode === 'end') {
      const stars = 1 + Number(seconds <= par) + Number(perfect)
      return panel(
        t('¡Gooool de Guayana!', 'Guayana scores!'),
        '<div style="background:#123052;border-radius:14px;color:#ffd44a;text-align:center;padding:12px;font-size:28px;font-weight:1000">' +
          '★'.repeat(stars) +
          '☆'.repeat(3 - stars) +
          '　' +
          timeText() +
          '</div><p>' +
          t(
            'Volvió la luz en Orinokia justo para el último penal. ¡El puesto de primeros auxilios también está activo!',
            'Lights came back at Orinokia for the final penalty. The first aid tent is back up too!'
          ) +
          '</p>' +
          '<div>✓ ' +
          t('Planta entregada', 'Generator delivered') +
          '</div><div>' +
          (seconds <= par ? '✓ ' : '○ ') +
          t('Llegar en 90 segundos', 'Arrive in 90 seconds') +
          '</div><div>' +
          (perfect ? '✓ ' : '○ ') +
          t('Arranque en verde', 'Green start') +
          '</div>',
        button(
          t('Mapa', 'Map') + (!g.done && !g.uyapar ? t(' · Salud +10', ' · Health +10') : ''),
          'map'
        ) + button(t('Repetir', 'Replay'), 'replay')
      )
    }
    root.scrollTop = 0
    root.className = 'trip'
    root.innerHTML =
      '<aside><small style="font-size:0.9em">' +
      (errand ? 'Paseo Las Américas' : stage + 1 + ' / 2　' + stops[stage]) +
      '</small><br>' +
      job +
      (errand
        ? ''
        : '<div id="runTime" style="font-size:13px;font-variant-numeric:tabular-nums;color:#88f9ca"></div>') +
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
      '<li><b>Ciudad Traki</b> · ' +
      t('Pulsa T para recoger la planta.', 'Press T to collect the generator.') +
      '</li><li><b>Orinokia Mall</b> · ' +
      t(
        'Pulsa T para instalarla. Cuando la raya pase por el verde, pulsa T otra vez.',
        'Press T to install it. Press T again when the line crosses green.'
      ) +
      '</li>' +
      '</ol><p class="how">' +
      t(
        'Sigue el GPS morado o toma tu ruta hasta el círculo amarillo. ↑ acelera · ↓ retrocede · ← → gira. ★ Extra si llegas en 90 s.',
        'Follow the purple GPS or take any route to the yellow circle. ↑ gas · ↓ reverse · ← → steer. ★ Bonus if you arrive in 90s.'
      ) +
      '</p>'
    )
  }
  function updateGuide() {
    if (!errand)
      $('runTime').textContent =
        timeText() + (seconds <= par ? '　★ ≤ 1:30' : '　' + t('¡Sigue!', 'Keep going!'))
    const ready = gps.arrived(car)
    const collect = $('collect')
    collect.hidden = !ready
    if (ready) {
      const label = [
        t('recoger la planta', 'pick up the generator'),
        t('instalar la planta', 'install the generator'),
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
    gps = missionGPS(errand ? ['Paseo Las Américas', -827, 2] : destinations[stage])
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
      if (errand) {
        mode = 'delivered'
        return finish()
      }
      chime([494, 660])
      if (!stage) {
        stage++
        setupGPS()
        show()
      } else {
        halt()
        mode = 'ignition'
        spin = -Math.PI / 2
        show()
      }
      return
    }
    if (id === 'collect' && mode === 'ignition') {
      perfect = inGreen()
      mode = 'end'
      chime([392, 494, 587, 784])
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
      ;({ seconds, running, spin } = checkpoint)
      Object.assign(car, checkpoint.position)
      checkpoint = null
      if (mode === 'drive') setupGPS()
      show()
      return
    }
    if (id === 'again' || id === 'replay') {
      checkpoint = null
      stage = 0
      seconds = 0
      running = false
      perfect = false
      mode = 'intro'
      Object.assign(car, spawn)
      halt()
      if (id === 'replay') return go()
      show()
    }
    if (id === 'pause') pause()
    if (id === 'resume') {
      mode = 'drive'
      show()
    }
    if (id === 'drive' && mode === 'intro') go()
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
    seconds = 0
    running = false
    perfect = false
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
    if (mode === 'ignition') {
      spin += dt * 2.5
      meter()
    }
    if (mode === 'drive') {
      if (!errand) {
        if (held.has('gas') || held.has('reverse')) running = true
        if (running) seconds += dt
      }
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
    scene3d.draw(dt, ms, errand ? null : destinations[stage], mode === 'end' || mode === 'ignition')
  }
  return { start, frame }
})()
