// The map owns the city state. Each mission temporarily takes over street controls.
globalThis.shortStory = null
const nightShift = (() => {
  let started, previous, listeners, errand
  const t = (es, en) => (lang === 'es' ? es : en)
  let spawn = { x: -14.7, z: -295.7, a: -1.921 }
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
  const generator = [highlights.find(([name]) => name === 'Ciudad Traki Alta Vista'), sites[1]]
  const rides = [
    ['Gran Feria · Villa Colombia', 1816, -1345, 95],
    ['C.C. Chilemex', 551, -1209, 110],
    sites[0],
    sites[16],
    ['Los Saltos · Calle 04', 1500.2, -198.1, 32],
    ['C.C. Costa América', 772, -970, 102],
  ]
  const quick = [rides[0], ['Monumento de Rotary', 1114, -1296, 95], sites[14], ...rides.slice(3)]
  const jobs = {
    date: { spawn: { x: 1931.2, z: -1102, a: 0.013 }, route: quick },
    school: { spawn: { x: -1397, z: 336.7, a: 1.357 }, route: [sites[14]] },
    power: { spawn, route: generator },
  }
  let jobId = 'power',
    destinations = generator,
    stops = generator.map((d) => d[0]),
    exam
  const wallet = () => [0, 0, 4, 9, 15, 15][stage]
  const stamped = () => {
    try {
      return JSON.parse(localStorage.getItem('wayana.trips.1')) || {}
    } catch {
      return {}
    }
  }
  const keep = () => {
    try {
      localStorage.setItem('wayana.trips.1', JSON.stringify({ ...stamped(), [jobId]: true }))
    } catch {}
  }
  function select(id, extended = false) {
    jobId = id
    spawn = jobs[id].spawn
    destinations = extended ? rides : jobs[id].route
    stops = destinations.map((d) => d[0])
    stage = seconds = 0
    exam = null
    running = perfect = false
    Object.assign(car, spawn)
    mode = 'intro'
    halt()
    show()
  }
  function menu() {
    const done = stamped()
    const item = (id, title, desc) =>
      button('<b>' + (done[id] ? '✓ ' : '') + title + ' →</b><span>' + desc + '</span>', 'pick-' + id)
    panel(
      t('¿Pa’ dónde vamos?', 'Where to?'),
      '<div class="jobCards">' +
        item(
          'date',
          t('Tres carreritas y una cita', 'Three fares and a date'),
          t(
            'Villa Colombia → Los Saltos → Costa América · Yummy',
            'Villa Colombia → Los Saltos → Costa América · Yummy'
          )
        ) +
        item(
          'school',
          t('¡Por fin bachiller!', 'Graduation day'),
          t('Orinokia → Loyola Gumilla · 10 preguntas', 'Orinokia → Loyola Gumilla · 10 questions')
        ) +
        item(
          'power',
          t('¡Prende la final!', 'Power the final!'),
          t('Traki → Orinokia · Carrera contra el reloj', 'Traki → Orinokia · Beat the clock')
        ) +
        '</div>',
      checkpoint ? button(t('Continuar · ', 'Resume · ') + checkpoint.label, 'continue') : ''
    )
  }
  const rideAction = () =>
    [
      t('Recoge a Mari', 'Pick up Mari'),
      t('Cobra $4 · Sube Leo', 'Collect $4 · Pick up Leo'),
      t('Cobra $5 · Sube Ana', 'Collect $5 · Pick up Ana'),
      t('Cobra $6', 'Collect $6'),
      t('Busca a Vale', 'Pick up Vale'),
      t('Invita a Vale · $15', 'Take Vale out · $15'),
    ][stage]
  function passenger() {
    const chats = [
      [
        'Mari',
        0,
        t('Estoy en la feria, con dos bolsas de mango.', 'I’m at the fair with two bags of mangoes.'),
      ],
      [
        'Mari',
        0,
        t(
          'Déjame en Chilemex. ¡Cuidado con los mangos!',
          'Drop me at Chilemex. Watch those mangoes!'
        ),
      ],
      [
        'Leo',
        2,
        t(
          '¿Me dejas en la Plaza del Hierro? Voy a ensayar.',
          'Plaza del Hierro, please. I have rehearsal.'
        ),
      ],
      [
        'Ana',
        3,
        t('A la UCAB, porfa. Hoy defiendo la tesis.', 'UCAB, please. My thesis defense is today.'),
      ],
      [
        'Vale',
        1,
        t(
          '¿Ya vienes? Estoy en el portón de la calle 04.',
          'Are you close? I’m at the gate on Calle 04.'
        ),
      ],
      [
        'Vale',
        1,
        t(
          '¿Tres carreras por mí? Hoy el postre va por mi cuenta.',
          'Three fares for me? Dessert’s on me.'
        ),
      ],
    ]
    if (destinations === quick) {
      chats[1][2] = t(
        'Me bajo en el Monumento de Rotary. ¡Mosca con los mangos!',
        'Drop me by the Rotary monument. Watch those mangoes!'
      )
      chats[2][2] = t(
        '¿Me dejas en el Loyola? Tengo ensayo en el auditorio.',
        'Loyola, please. I have rehearsal at the auditorium.'
      )
    }
    const [name, p, text] = chats[stage]
    return (
      '<div class="rideChat">' + portrait(p) + '<span><b>' + name + '</b> · ' + text + '</span></div>'
    )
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
        '↑ Acelera · ↓ Reversa · ← → Gira. Sigue el GPS morado o toma tu ruta. Pulsa T al llegar.',
        '↑ Gas · ↓ Reverse · ← → Steer. Follow the purple GPS or take any route. Press T on arrival.'
      ) +
      '</p>'
    )
  }
  const other = () => button(t('Misiones', 'Missions'), 'menu')
  function jobIntro() {
    if (jobId === 'date')
      return panel(
        t('Tres carreritas y una cita', 'Three fares and a date'),
        '<div class="call"><div class="portrait p1"></div><p><b>Vale · Los Saltos</b><br>' +
          t(
            '«¿Sí vamos a Costa América? Yo ya estoy lista, pues 😏»',
            '“Are we still going to Costa América? I’m ready 😏”'
          ) +
          '</p></div><p>' +
          t(
            'Sales de tu casa en Villa Colombia con $0. Busca a Mari en la feria. Haz tres carreras de Yummy y cobra $15 para la cita. Luego pasa por Vale en Los Saltos.',
            'Leave home in Villa Colombia with $0. Pick up Mari at the fair. Collect $15 from three Yummy fares, then pick up Vale in Los Saltos.'
          ) +
          '</p>' +
          roadTips(),
        button(t('Vía Loyola · 5,8 km', 'Via Loyola · 5.8 km'), 'drive') +
          button(t('Vía Plaza del Hierro · 9,3 km', 'Via Plaza del Hierro · 9.3 km'), 'longTrip') +
          other()
      )
    return panel(
      t('¡Por fin bachiller!', 'Graduation day'),
      '<p>' +
        t(
          'Sales de Orinokia. Maneja al Colegio Loyola Gumilla y acierta al menos 7 de 10 preguntas de bachillerato. Si te quedas corto, repites el examen sin volver a manejar.',
          'Drive from Orinokia to Colegio Loyola Gumilla. Answer at least 7 of 10 questions in Spanish. You can retry the exam without driving again.'
        ) +
        '</p>' +
        roadTips(),
      button(t('Ir al Loyola', 'To Loyola'), 'drive') + other()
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
  function finish() {
    if (!errand && !['menu', 'intro'].includes(mode))
      checkpoint = ['drive', 'pause', 'ignition', 'quiz', 'failed'].includes(mode)
        ? {
            mode: mode === 'pause' ? 'drive' : mode,
            stage,
            jobId,
            extended: destinations === rides,
            label: stops[stage],
            exam,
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
    if (jobId === 'power' && mode === 'end' && !g.done && !g.uyapar) {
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
      (mode === 'menu'
        ? t('3 MISIONES', '3 MISSIONS')
        : mode === 'quiz'
          ? 'LOYOLA · ' + (exam.index + 1) + '/10'
          : mode === 'intro'
            ? { power: 'ALTA VISTA', school: 'ORINOKIA', date: 'VILLA COLOMBIA' }[jobId]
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
          t('¡Llegamos, Vale!', 'Date night!'),
          '<div class="call"><div class="portrait p1"></div><p>' +
            t(
              '«¡Por fin! Tú pagas las hamburguesas, yo invito los helados.»',
              '“Finally! Burgers are on you, ice cream is on me.”'
            ) +
            '</p></div><p>✓ 3/3 Yummy · $4 + $5 + $6 = $15</p><p>✓ Los Saltos → Costa América · −$15</p>',
          other() + button(t('Repetir', 'Replay'), 'replay')
        )
      if (jobId === 'school')
        return panel(
          t('¡Te graduaste!', 'You graduated!'),
          '<div class="diploma">★ WAYANA ★<h2>Bachiller de la República</h2>Colegio Loyola Gumilla<br><b>' +
            exam.score +
            '/10</b><br><small>Recuerdo del juego · Sin validez oficial</small></div>',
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
            '«¡Chamo, nos quedamos sin luz en los penales! Trae la planta de Traki para la pantalla y el puesto de primeros auxilios.»',
            '“Blackout during penalties! Get the generator from Traki for the big screen and first aid tent.”'
          ) +
          '</p></div>' +
          guide(),
        button(t('Ir a Traki →', 'Go to Traki →'), 'drive') + other()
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
        ) +
          button(t('Repetir', 'Replay'), 'replay') +
          other()
      )
    }
    root.scrollTop = 0
    root.className = 'trip'
    root.innerHTML =
      '<aside><small style="font-size:0.9em">' +
      (errand ? 'Paseo Las Américas' : stage + 1 + ' / ' + stops.length + '　' + stops[stage]) +
      '</small><br>' +
      (errand || jobId === 'power'
        ? job
        : jobId === 'date'
          ? rideAction()
          : t('Presenta el examen', 'Take the exam')) +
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
    if (!errand && jobId === 'date') root.insertAdjacentHTML('beforeend', passenger())
    root.querySelector('#routeBox').classList.toggle('wide', wide)
    lastGuide = -Infinity
    updateGuide()
  }
  function guide() {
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
        jobId === 'date'
          ? 'Yummy · ' + Math.max(0, Math.min(3, stage - 1)) + '/3　$' + wallet() + ' / $15'
          : jobId === 'school'
            ? t('Meta · 7/10', 'Goal · 7/10')
            : timeText() + (seconds <= par ? '　★ ≤ 1:30' : '　' + t('¡Sigue!', 'Keep going!'))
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
        : jobId === 'date'
          ? 'T · ' + rideAction()
          : jobId === 'school'
            ? t('T · Presentar examen', 'T · Start exam')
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
    if (id === 'menu') {
      if (mode === 'end' && jobId === 'power' && !g.done && !g.uyapar) {
        g.uyapar = true
        tally(g)
        save()
      }
      mode = 'menu'
      return show()
    }
    if (id?.startsWith('pick-')) return select(id.slice(5))
    if (id === 'retry') {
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
      chime([494, 660])
      if (jobId !== 'power') {
        halt()
        if (jobId === 'school') {
          exam = schoolQuiz()
          mode = 'quiz'
        } else if (stage === rides.length - 1) {
          mode = 'end'
          chime([392, 494, 587, 784])
        } else {
          stage++
          setupGPS()
        }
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
      wide = !wide
      root.querySelector('#routeBox').classList.toggle('wide', wide)
      updateGuide()
      return
    }
    if (id === 'map') return finish()
    if (id === 'continue' && checkpoint) {
      select(checkpoint.jobId, checkpoint.extended)
      ;({ stage, mode, exam } = checkpoint)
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
    if (id === 'longTrip' || (id === 'drive' && jobId === 'date')) {
      destinations = id === 'longTrip' ? rides : quick
      stops = destinations.map((d) => d[0])
      id = 'drive'
    }
    if (id === 'drive' && mode === 'intro') {
      checkpoint = null
      go()
    }
  }
  function start(run = null, direct = 'menu') {
    if (globalThis.shortStory || popup.open || raceStartedAt !== null || checkDeadline()) return
    errand = run
    spawn = jobs.power.spawn
    jobId = 'power'
    destinations = generator
    stops = generator.map((d) => d[0])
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
    if (jobs[direct]) return select(direct)
    mode = 'menu'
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
    scene3d.draw(
      dt,
      ms,
      errand || mode === 'menu' ? null : destinations[stage],
      mode === 'menu' ? 'menu' : jobId === 'power' && (mode === 'end' || mode === 'ignition')
    )
  }
  return { start, frame }
})()
