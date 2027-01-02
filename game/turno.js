// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let previous,
    listeners,
    errand,
    returnFocus,
    handoff = 0,
    waiting = 0
  const t = (es, en) => (lang === 'es' ? es : en)
  let spawn = { x: -14.7, z: -295.7, a: -1.921 }
  let stage = 0,
    mode,
    root,
    checkpoint,
    gps,
    wide,
    lastGuide,
    initialDistance,
    launchPath,
    strayed,
    lost = false,
    fading = 0,
    talk = null,
    bumpsBefore = 0,
    gained = 0,
    interrupted = false
  function halt() {
    held.clear()
    stop()
  }
  const held = new Set()
  const generator = [highlights.find(([name]) => name === 'Ciudad Traki Alta Vista'), sites[1]]
  const { start: firstFare, quick, clients, fares } = yummyRoute
  const jobs = {
    date: { spawn: firstFare, route: quick },
    school: { spawn: { x: -1397, z: 336.7, a: 1.357 }, route: [sites[14]] },
    power: { spawn, route: generator },
  }
  let jobId = 'power',
    destinations = generator,
    stops = generator.map((d) => d[0]),
    exam
  const client = () => Math.floor(stage / 2)
  const pickup = () => stage % 2 === 0
  const wallet = () => fares.slice(0, client()).reduce((a, b) => a + b, 0)
  const isRide = () => !errand && jobId === 'date'
  const stamped = () => {
    try {
      return JSON.parse(localStorage.getItem('wayana.trips.1')) || {}
    } catch {
      return {}
    }
  }
  const bestKey = (id) => id + 'Stars'
  const starsOf = (id, saved = stamped()) => Math.min(3, Math.max(0, saved[bestKey(id)] | 0))
  const earned = () => {
    if (jobId === 'power') return 1 + Number(seconds <= par) + Number(perfect)
    if (jobId === 'school') return exam.score === 10 ? 3 : exam.score >= 8 ? 2 : 1
    return rideStars(bumped())
  }
  const bumped = () => streetLife.bumps - bumpsBefore
  // Each new star also pays the city, so driving and governing share one score.
  function keep() {
    const stars = earned()
    const saved = stamped()
    const fresh = Math.max(0, stars - starsOf(jobId, saved))
    try {
      localStorage.setItem(
        'wayana.trips.1',
        JSON.stringify({
          ...saved,
          [jobId]: true,
          [bestKey(jobId)]: Math.max(stars, starsOf(jobId, saved)),
        })
      )
    } catch {}
    if (fresh) gained = mayor.reward(fresh)
  }
  const starRow = (n) => '★'.repeat(n) + '☆'.repeat(3 - n)
  const prize = () =>
    gained
      ? '<div class="fareGoal">' +
        t('La alcaldía recibe', 'City hall receives') +
        ' <b>+$' +
        gained +
        'M · ♥ +' +
        gained / 2 +
        '</b></div>'
      : ''
  function select(id) {
    jobId = id
    spawn = jobs[id].spawn
    destinations = jobs[id].route
    stops = destinations.map((d) => d[0])
    stage = seconds = 0
    bumpsBefore = streetLife.bumps
    gained = 0
    exam = null
    running = perfect = false
    Object.assign(car, spawn)
    mode = 'intro'
    halt()
    show()
  }
  function menu() {
    const done = stamped()
    const item = (id, symbol, title, desc) =>
      button(
        icon(symbol, 29) +
          '<span><b>' +
          (done[id] ? '<i class="best">' + starRow(Math.max(1, starsOf(id, done))) + '</i>' : '') +
          title +
          '</b>' +
          desc +
          '</span>' +
          icon('chevron', 16),
        'pick-' + id
      )
    panel(
      t('¿Pa’ dónde vamos?', 'Where to?'),
      '<div class="jobCards missions">' +
        item(
          'date',
          'Approval',
          t('Tres carreritas y una cita', 'Three fares and a date'),
          t('3 viajes para ver a Clara', '3 fares to meet Clara')
        ) +
        item(
          'school',
          'book',
          t('¡Por fin bachiller!', 'Graduation day'),
          t('Acierta 7 de 10 en el Loyola', 'Score 7/10 at Loyola · Spanish quiz')
        ) +
        item(
          'power',
          'Power',
          t('¡Prende la final!', 'Power the final!'),
          t('Lleva la planta a Orinokia', 'Deliver the generator to Orinokia')
        ) +
        '</div>',
      checkpoint ? button(t('Continuar · ', 'Resume · ') + checkpoint.label, 'continue') : ''
    )
  }
  function rideAction() {
    const name = clients[client()]
    if (pickup()) return t('Busca a ', 'Pick up ') + name
    return (client() === fares.length ? t('Lleva a ', 'Take ') : t('Deja a ', 'Drop off ')) + name
  }
  function rideProgress() {
    return (
      '<span class="fareTrack" aria-label="' +
      client() +
      ' / 3">' +
      fares
        .map(
          (fare, i) =>
            '<span class="' +
            (i < client() ? 'paid' : i === client() ? 'current' : '') +
            '">' +
            (i < client() ? '✓ ' : '') +
            '$' +
            fare +
            '</span>'
        )
        .join('') +
      '</span><b>$' +
      wallet() +
      ' / $15</b>'
    )
  }
  // Preserve the stop ID and the position of the car throughout boarding.
  // The payout is derived from the completed pair, so replaying an input,
  // pausing or resuming cannot award a second fare.
  function board() {
    halt()
    mode = 'handoff'
    handoff = 0
    root.className = 'handoff'
    root.innerHTML =
      backButton() +
      '<div class="rideCue" role="status">' +
      (pickup() ? t('Sube ', 'Boarding · ') : t('Baja ', 'Leaving · ')) +
      clients[client()] +
      '</div>'
  }
  function completeStop() {
    const id = client()
    const boarded = pickup()
    if (stage === destinations.length - 1) {
      mode = 'end'
      chime([392, 494, 587, 784])
      show()
      return
    }
    stage++
    chime(boarded ? [523, 659] : [659, 784, 1047])

    go(boarded ? 0 : fares[id])
  }
  function farePair() {
    const i = client() * 2
    return (
      '<div class="ridePair"><strong>' +
      stops[i] +
      '</strong>' +
      icon('chevron', 20) +
      '<strong>' +
      stops[i + 1] +
      '</strong></div>'
    )
  }
  // Point down the first stretch once per fare. Only the GPS follows later turns.
  function routeCue(payment = 0) {
    if (!isRide() || !pickup() || gps.arrived(car)) return
    launchPath = gps.route(car).points
    const date = client() === fares.length
    const prompt = date ? t('¡Ahora a la cita!', 'Time for your date!') : rideAction()
    const symbol = date ? 'Approval' : 'search'
    const earned = payment ? '<b>✓ +$' + payment + '</b>' : ''
    root.insertAdjacentHTML(
      'beforeend',
      '<div role="status" class="rideCue success">' +
        icon(symbol, 23) +
        '<strong>' +
        prompt +
        '</strong>' +
        earned +
        '</div>'
    )
  }
  function dismissCue() {
    launchPath = null
    root.querySelector('.rideCue.success')?.remove()
  }
  // Missing a stop at speed is easy. Say so once it is behind the car. Back on
  // the route, the road arrows confirm it for a few seconds.
  function watchDetour(route, since) {
    const was = lost
    lost = !gps.arrived(car) && strayed(route, Math.abs(speed), since)
    if (lost) launchPath = null
    else if (was) {
      launchPath = route.points
      fading = 6
    } else if (fading > 0 && (fading -= since) <= 0) launchPath = null
    const cue = $('detour')
    if (cue.hidden === !lost) return
    cue.hidden = !lost
    if (lost) root.querySelector('.rideCue.success')?.remove()
  }
  function chat(since) {
    const line = talk?.(since, {
      progress: root.querySelector('progress').value,
      pace: Math.abs(speed),
      bumps: streetLife.bumps,
    })
    if (!line) return
    const bubble = $('rideTalk')
    bubble.hidden = false
    bubble.innerHTML = '<b>' + clients[client()] + '</b>' + t(...line)
    for (const a of bubble.getAnimations()) a.cancel()
    bubble.animate(
      [
        { opacity: 0, transform: 'translateY(-8px)' },
        { opacity: 1, transform: 'none', offset: 0.06 },
        { opacity: 1, transform: 'none', offset: 0.93 },
        { opacity: 0, transform: 'none' },
      ],
      { duration: 4200 }
    ).onfinish = () => (bubble.hidden = true)
  }
  function quiz() {
    const q = exam.questions[exam.index]
    const answered = exam.choice !== null,
      ok = exam.choice === q.answer
    panel(
      q.subject,
      '<b>' +
        t('Aciertos', 'Correct') +
        ' · ' +
        exam.score +
        '/10　' +
        t('Meta', 'Goal') +
        ' 7</b><p lang="es">' +
        q.text +
        '</p><div class="jobCards" lang="es">' +
        q.options
          .map((o, i) =>
            answered
              ? '<div class="answer ' +
                (o === q.answer ? 'right' : o === exam.choice ? 'miss' : '') +
                '">' +
                (o === q.answer ? '✓ ' : o === exam.choice ? '✗ ' : '') +
                o +
                '</div>'
              : button(o, 'answer' + i)
          )
          .join('') +
        '</div>' +
        (answered ? '<p><b>' + (ok ? '¡Bien!' : 'Repaso') + '</b> · ' + q.why + '</p>' : ''),
      answered
        ? button(exam.index === 9 ? t('Ver nota', 'Results') : t('Siguiente →', 'Next →'), 'next')
        : ''
    )
  }
  function roadTips() {
    return (
      '<p class="how">' +
      t(
        'Sigue el GPS. Al llegar, toca el botón' + (touchUI ? '.' : ' o pulsa T.'),
        'Follow the GPS. Tap the button' + (touchUI ? ' on arrival.' : ' or press T on arrival.')
      ) +
      '</p>'
    )
  }
  const other = () => button(t('Misiones', 'Missions'), 'menu')
  function jobIntro() {
    if (jobId === 'date')
      return panel(
        t('Tres carreritas y una cita', 'Three fares and a date'),
        '<div class="call"><div class="portrait p3"></div><p><b>Clara · Los Saltos</b><br>' +
          t('«¿Vamos por helados a Costa América?»', '“Ice cream at Costa América?”') +
          '</p></div><div class="fareGoal">Yummy Rides <b>3 ' +
          t('viajes', 'rides') +
          ' → $15</b></div>',
        button(t('Empezar', 'Start'), 'drive')
      )
    return panel(
      t('¡Por fin bachiller!', 'Graduation day'),
      '<p>' +
        t(
          'Maneja al Loyola y acierta 7 de 10. Puedes repetir el examen allí mismo.',
          'Drive to Loyola and score 7/10 on the Spanish quiz. You can retry at the school.'
        ) +
        '</p>' +
        roadTips(),
      button(t('Ir al Loyola', 'To Loyola'), 'drive')
    )
  }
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
  function awardPower() {
    if (mode !== 'end' || jobId !== 'power' || g.done || g.uyapar) return false
    g.uyapar = true
    tally(g)
    save()
    return true
  }
  function finish() {
    if (mode === 'handoff') completeStop()
    if (!errand && !['menu', 'intro'].includes(mode))
      checkpoint = ['drive', 'pause', 'ignition', 'quiz', 'failed'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            jobId,
            label: stops[stage],
            exam,
            position: { ...car },
            seconds,
            running,
            spin,
            bumps: bumped(),
          }
        : null
    interrupted = !!checkpoint && !errand && !['menu', 'intro'].includes(mode)
    halt()
    listeners.abort()
    gps = null
    scene3d.clearRiders()
    root.remove()
    document.body.classList.remove('short')
    Object.assign(car, previous.car)
    ;({ driving, hoodView, viewPitch, viewYaw } = previous)
    globalThis.shortStory = null
    if (awardPower()) notice(t('Primeros auxilios · Salud +10', 'First aid · Health +10'))
    else save()
    showMap(true)
    if (previous.issues) showIssues()
    render()
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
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
      '<a class="tripFeedback" target="_blank" rel="noopener noreferrer" href="https://github.com/InojosaCS/wayana/issues/new?title=' +
      encodeURIComponent(title) +
      '&amp;body=' +
      encodeURIComponent(body) +
      '">' +
      t('Opinar sobre la beta · GitHub público ↗', 'Beta feedback · Public GitHub ↗') +
      '</a>'
    )
  }
  function backButton() {
    const intro = mode === 'intro'
    const label = intro ? t('Misiones', 'Missions') : t('Mapa', 'Map')
    return (
      '<button class="missionBack" data-turno="' +
      (intro ? 'menu' : 'map') +
      '" aria-label="' +
      t('Volver a ', 'Back to ') +
      label +
      '">' +
      icon('chevron', 21) +
      '<span>' +
      label +
      '</span></button>'
    )
  }
  function panel(title, body, actions) {
    root.scrollTop = 0
    root.className = 'brief'
    root.innerHTML =
      backButton() +
      '<div class="tools">' +
      button(lang === 'es' ? 'EN' : 'ES', 'lang') +
      soundButton() +
      musicButton() +
      '<button class="skipSong" onclick="soundtrack.next()" aria-label="' +
      t('Siguiente canción', 'Next track') +
      '" title="' +
      t('Siguiente canción', 'Next track') +
      ' (N)">⏭</button>' +
      '</div><article><div class="tricolor"></div><small>PUERTO ORDAZ / ' +
      (mode === 'menu'
        ? t('3 MISIONES', '3 MISSIONS')
        : mode === 'quiz'
          ? 'LOYOLA · ' + (exam.index + 1) + '/10'
          : mode === 'intro'
            ? { power: 'ALTA VISTA', school: 'LOYOLA', date: 'YUMMY RIDES' }[jobId]
            : mode === 'end'
              ? timeText()
              : stops[stage]) +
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
    launchPath = null
    const job = errand
      ? t('Busca materiales', 'Pick up supplies')
      : stage
        ? t('Lleva la planta', 'Deliver the generator')
        : t('Recoge la planta', 'Pick up the generator')
    if (mode === 'menu') return menu()
    if (mode === 'quiz') return quiz()
    if (mode === 'failed')
      return panel(
        exam.score + '/10',
        '<p>' +
          t(
            'Te faltaron ' + (7 - exam.score) + ' para graduarte. ¡Vamos otra vez!',
            'You needed ' + (7 - exam.score) + ' more to graduate. Try again!'
          ) +
          '</p>',
        button(t('Repetir examen', 'Retry exam'), 'retry') + other()
      )
    if (mode === 'end') {
      keep()
      if (jobId === 'date')
        return panel(
          t('¡Cita con Clara!', 'Date with Clara!'),
          '<div class="stars">' +
            starRow(earned()) +
            '</div><div class="call"><div class="portrait p3"></div><p>' +
            t(
              '«Tú invitas hoy. ¡La próxima me toca a mí!»',
              '“Your treat today. Next time’s on me!”'
            ) +
            '</p></div>' +
            (bumped() > 1
              ? '<p>' +
                t(
                  'Chocaste ' + bumped() + ' veces. Sin choques son ★★★.',
                  bumped() + ' bumps. A clean drive earns ★★★.'
                ) +
                '</p>'
              : '') +
            prize(),
          other() + button(t('Repetir', 'Replay'), 'replay')
        )
      if (jobId === 'school')
        return panel(
          t('¡Te graduaste!', 'You graduated!'),
          '<div class="diploma">★ WAYANA ★<h2>Bachiller de la República</h2>Colegio Loyola Gumilla<br><b>' +
            exam.score +
            '/10 · ' +
            starRow(earned()) +
            '</b><br><small>Recuerdo del juego · Sin validez oficial</small></div>' +
            prize(),
          other() + button(t('Otro examen', 'New quiz'), 'retry')
        )
    }
    if (mode === 'intro' && jobId !== 'power') return jobIntro()
    if (mode === 'intro')
      return panel(
        t('¡Prende la final!', 'Power the final!'),
        '<div class="call"><div class="portrait p1"></div><p><b>' +
          t('Dani · Orinokia', 'Dani · Orinokia') +
          '</b><br>' +
          t(
            '«¡Se fue la luz en los penales! Trae la planta de Traki a Orinokia.»',
            '“Blackout during penalties! Bring the generator from Traki to Orinokia.”'
          ) +
          '</p></div>' +
          guide(),
        button(t('Ir a Traki →', 'Go to Traki →'), 'drive')
      )
    if (mode === 'ignition') {
      panel(
        t('¡Dale arranque!', 'Fire it up!'),
        '<p>' +
          t('Enciende en la zona verde para ganar ★.', 'Start it in the green zone for a ★.') +
          '</p>' +
          '<div style="position:relative;height:34px;background:linear-gradient(to right,#e59738 33.33%,#078468 33.33% 66.67%,#e59738 66.67%);border-radius:10px"><span id="startNeedle" style="position:absolute;top:-4px;bottom:-4px;width:6px;transform:translateX(-50%);border-radius:4px"></span></div><p id="startCue" style="text-align:center;font-weight:1000"></p>',
        button(hotkey('T', t('Encender', 'Start')), 'collect')
      )
      meter()
      return
    }
    if (mode === 'end') {
      return panel(
        t('¡Gooool de Guayana!', 'Guayana scores!'),
        '<div style="background:#123052;border-radius:14px;color:#ffd44a;text-align:center;padding:12px;font-size:28px;font-weight:1000">' +
          starRow(earned()) +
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
          '</div>' +
          prize(),
        button(
          t('Mapa', 'Map') + (!g.done && !g.uyapar ? t(' · Salud +10', ' · Health +10') : ''),
          'map'
        ) +
          button(t('Repetir', 'Replay'), 'replay') +
          other()
      )
    }
    root.scrollTop = 0
    root.className = isRide() ? 'trip yummy' : 'trip'
    root.innerHTML =
      backButton() +
      '<aside><small style="font-size:0.9em">' +
      (errand
        ? 'Paseo Las Américas'
        : isRide()
          ? stops[stage]
          : stage + 1 + ' / ' + stops.length + '　' + stops[stage]) +
      '</small>' +
      (errand || jobId === 'power'
        ? job
        : jobId === 'date'
          ? rideAction()
          : t('Presenta el examen', 'Take the exam')) +
      (errand
        ? ''
        : '<div id="runTime" style="font-size:13px;font-variant-numeric:tabular-nums;color:#88f9ca"></div>') +
      '<progress max="1"></progress><div id="meters"></div><div id="direction"></div><p id="rideTalk" role="status" hidden></p></aside><div class="tools">' +
      soundButton() +
      button(t('Pausa', 'Pause'), 'pause') +
      '</div><button id="routeBox" data-turno="zoom"><canvas width="420" height="320"></canvas><span></span></button><div id="pedals">' +
      hornButton() +
      button(t('Freno', 'Brake'), 'brake') +
      '<div id="drivePad"></div></div><div id="tip"></div><div id="detour" class="rideCue" role="status" hidden>' +
      icon('uturn', 26) +
      '<strong>' +
      t('Da la vuelta', 'Turn around') +
      '</strong></div><button id="collect" data-turno="collect" hidden></button>'
    roundPad($('drivePad'))
    if (isRide()) {
      $('runTime').innerHTML = rideProgress()
      root.querySelector('#routeBox').insertAdjacentHTML('afterbegin', farePair())
    }
    sizeGPS()
    lastGuide = -Infinity
    updateGuide()
  }
  function sizeGPS() {
    const box = $('routeBox')
    box.classList.toggle('wide', wide)
    if (!isRide()) return
    if (wide) box.querySelector('canvas').after($('direction'))
    else root.querySelector('aside').append($('direction'))
  }
  function guide() {
    if (isRide()) return farePair() + '<p class="how">' + rideAction() + ' · ' + stops[stage] + '</p>'
    if (jobId !== 'power')
      return (
        '<p>' +
        stops[stage] +
        ' · ' +
        (jobId === 'date' ? rideAction() : t('Acierta 7 de 10', 'Get 7 out of 10')) +
        '</p>' +
        roadTips()
      )
    return (
      roadTips() +
      '<p class="how">★ ' +
      t('Extra si llegas en 90 s', 'Bonus for arriving within 90s') +
      '</p>'
    )
  }
  function updateGuide(since = 0) {
    if (!errand && !isRide())
      $('runTime').textContent =
        jobId === 'school'
          ? t('Meta · 7/10', 'Goal · 7/10')
          : timeText() + (seconds <= par ? '　★ ≤ 1:30' : '　' + t('¡Sigue!', 'Keep going!'))
    const ready = gps.arrived(car)
    const collect = $('collect')
    collect.hidden = !ready
    if (ready && launchPath) dismissCue()
    if (ready) {
      const label = [
        t('recoger la planta', 'pick up the generator'),
        t('instalar la planta', 'install the generator'),
      ][stage]
      collect.textContent = errand
        ? hotkey('T', t('Recoger materiales', 'Pick up supplies'))
        : jobId === 'date'
          ? hotkey('T', pickup() ? t('Subir', 'Pick up') : t('Bajar', 'Drop off'))
          : jobId === 'school'
            ? hotkey('T', t('Presentar examen', 'Start exam'))
            : hotkey('T', label)
      $('tip').hidden = true
    } else
      $('tip').hidden = isRide()
        ? running || stage > 0
        : running && speed >= 0 && !(speed === 0 && held.has('gas'))
    const route = gps.route(car)
    const { length, turn, points, ahead } = route
    watchDetour(route, since)
    $('direction').hidden = isRide() && !wide && !ready
    gps.draw(root.querySelector('canvas'), car, points, wide)
    root.querySelector('#routeBox span').textContent = wide
      ? t('− Volver al GPS', '− Back to GPS')
      : t('+ Ver ruta', '+ View route')
    $('meters').textContent =
      (ready ? 0 : Math.ceil(length)) + ' m  ·  ' + Math.round(Math.abs(speed) * 3.6) + ' km/h'
    root.querySelector('progress').value = 1 - length / initialDistance
    $('direction').textContent = ready
      ? t('⚑ Llegaste', '⚑ Arrived') + (touchUI ? '' : t(' · Pulsa T', ' · Press T'))
      : length < 25
        ? t('⚑ Llegando', '⚑ Arriving')
        : Math.abs(turn) > 2.3
          ? t('↶ Da la vuelta', '↶ Turn around')
          : Math.abs(turn) < 0.35
            ? t('↑ Sigue recto', '↑ Straight ahead')
            : turn > 0
              ? t('↱ Gira a la derecha', '↱ Turn right')
              : t('↰ Gira a la izquierda', '↰ Turn left')
    if (isRide() && ready)
      $('direction').textContent =
        Math.abs(speed) < 1.2 ? t('✓ Llegaste', '✓ Arrived') : t('Frena para parar', 'Brake to stop')
    else if (ahead && !ready) $('direction').textContent += t(' en ', ' in ') + ahead + ' m'
    $('tip').textContent =
      speed < 0
        ? t('↓ Reversa', '↓ Reverse')
        : !speed && held.has('gas')
          ? t('↓ Retrocede y gira', '↓ Reverse and steer')
          : touchUI
            ? t('Empuja el círculo para manejar', 'Push the circle to drive')
            : t('↑ Acelera · ← → Gira', '↑ Gas · ← → Steer')
  }
  function setupGPS() {
    waiting = 0
    gps = missionGPS(errand ? ['Paseo Las Américas', -827, 2] : destinations[stage])
    initialDistance = Math.max(1, gps.route(car).length)
    wide = false
    strayed = detourWatch()
    lost = false
    fading = 0
    talk = isRide() && !pickup() ? rideTalk(client(), streetLife.bumps) : null
  }
  function go(payment = 0) {
    mode = 'drive'
    halt()
    setupGPS()
    show()
    routeCue(payment)
  }
  function pause() {
    mode = 'pause'
    halt()
    if (errand)
      return panel(
        t('Materiales para la ciudad', 'City supplies'),
        '<p>' +
          t('Sigue el GPS hasta la zona amarilla.', 'Follow the GPS to the yellow zone.') +
          '</p>',
        button(t('Seguir', 'Resume'), 'resume') +
          button(t('Volver a la alcaldía', 'Back to city hall'), 'map')
      )
    panel(
      t('En pausa', 'Paused'),
      guide() +
        (touchUI
          ? ''
          : '<p class="how">' +
            t(
              '↑ Acelera · ↓ Reversa · ← → Gira · Espacio frena · C corneta · M mapa',
              '↑ Gas · ↓ Reverse · ← → Steer · Space brakes · C horn · M map'
            ) +
            '</p>'),
      button(t('Seguir', 'Resume'), 'resume') + button(t('Reiniciar', 'Restart'), 'again')
    )
  }
  function action(id) {
    if (id === 'menu' || id === 'replay') awardPower()
    if (id === 'menu') {
      mode = 'menu'
      return show()
    }
    if (id?.startsWith('pick-')) return select(id.slice(5))
    if (id === 'retry') {
      gained = 0
      exam = schoolQuiz()
      mode = 'quiz'
      return show()
    }
    if (mode === 'quiz' && id?.startsWith('answer') && exam.choice === null) {
      const q = exam.questions[exam.index]
      exam.choice = q.options[Number(id.slice(6))]
      if (exam.choice === q.answer) {
        exam.score++
        chime([523, 659])
      }
      return show()
    }
    if (mode === 'quiz' && id === 'next' && exam.choice !== null) {
      if (exam.index === 9) {
        mode = exam.score >= 7 ? 'end' : 'failed'
        if (mode === 'end') chime([392, 494, 587, 784])
      } else {
        exam.index++
        exam.choice = null
      }
      return show()
    }
    if (id === 'lang') {
      changeLanguage()
      return mode === 'pause' ? pause() : show()
    }
    if (id === 'collect' && mode === 'drive' && gps.arrived(car)) {
      if (errand) {
        mode = 'delivered'
        return finish()
      }
      if (isRide()) return board()
      chime([494, 660])
      if (jobId === 'school') {
        halt()
        exam = schoolQuiz()
        mode = 'quiz'
        return show()
      }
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
      dismissCue()
      wide = !wide
      sizeGPS()
      updateGuide()
      return
    }
    if (id === 'map') return finish()
    if (id === 'continue' && checkpoint) {
      select(checkpoint.jobId)
      ;({ stage, mode, exam } = checkpoint)
      ;({ seconds, running, spin } = checkpoint)
      bumpsBefore = streetLife.bumps - checkpoint.bumps
      Object.assign(car, checkpoint.position)
      checkpoint = null
      if (mode === 'drive') setupGPS()
      show()
      return
    }
    if (id === 'again' || id === 'replay') {
      checkpoint = null
      bumpsBefore = streetLife.bumps
      gained = 0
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
    if (id === 'drive' && mode === 'intro') {
      checkpoint = null
      go()
    }
  }
  function start(run = null, direct = 'menu') {
    if (globalThis.shortStory || popup.open || raceStartedAt !== null) return
    returnFocus = document.activeElement
    errand = run
    spawn = jobs.power.spawn
    jobId = 'power'
    destinations = generator
    stops = generator.map((d) => d[0])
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
    root.onanimationend = (e) => {
      if (e.target.matches('.rideCue.success')) dismissCue()
    }
    root.onclick = (e) => action(e.target.closest('[data-turno]')?.dataset.turno)
    root.onpointerdown = (e) => {
      const key = e.target.dataset.turno
      if (key === 'brake') {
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
            else if (mode === 'intro') action('menu')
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
    if (direct === 'continue' && checkpoint) return action('continue')
    if (jobs[direct]) return select(direct)
    mode = 'menu'
    show()
  }
  function frame(dt, ms) {
    if (mode === 'ignition') {
      spin += dt * 2.5
      meter()
    }
    if (mode === 'handoff') {
      handoff += dt
      if (handoff >= 2.6) completeStop()
    }
    if (mode === 'drive') {
      if (!errand) {
        if (held.has('gas') || held.has('reverse') || stick.y) running = true
        if (running) seconds += dt
      }
      keys.KeyW = held.has('gas')
      keys.KeyS = held.has('reverse')
      keys.KeyA = held.has('left')
      keys.KeyD = held.has('right')
      keys.Space = held.has('brake')
      mirrorPads()
      advance(dt)
      if (isRide()) {
        // Stopping beside the passenger is enough, even a car length short of the
        // marked zone. T or a tap works too.
        const [, x, z, reach] = destinations[stage]
        const beside = hyp(car.x - x, car.z - z) < reach + 10
        waiting = beside && Math.abs(speed) < 1.2 ? waiting + dt : 0
        if (waiting > 0.55) board()
      }
      if (mode === 'drive' && ms - lastGuide > 110) {
        const since = Math.min(0.5, (ms - lastGuide) / 1000)
        updateGuide(since)
        chat(since)
        lastGuide = ms
      }
    }
    const atDoor = mode === 'handoff'
    const rider =
      isRide() && (mode === 'drive' || atDoor)
        ? {
            id: client(),
            points: atDoor ? null : launchPath,
            pickup: pickup(),
            progress: atDoor ? handoff / 2.6 : null,
            x: destinations[stage][1],
            z: destinations[stage][2],
          }
        : null
    scene3d.draw(
      dt,
      ms,
      errand || mode === 'menu' || atDoor || mode === 'end' ? null : destinations[stage],
      mode === 'menu' ? 'menu' : jobId === 'power' && (mode === 'end' || mode === 'ignition'),
      rider,
      isRide() && mode !== 'menu'
    )
  }
  function status() {
    const stamps = stamped()
    const ids = Object.keys(jobs)
    return {
      total: ids.length,
      completed: ids.filter((id) => stamps[id] === true).length,
      paused: !!checkpoint,
      interrupted,
      rolling: mode === 'drive',
    }
  }
  // Walking off on the street ends the detour to the map.
  const leave = () => (interrupted = false)
  return { start, frame, status, leave }
})()
