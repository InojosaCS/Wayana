function newsAfter(t, index, choice) {
  const news = [
    [
      t(
        'Ana llegó a casa con el último bus. Quedan puestos para el turno de cierre.',
        'Ana caught the last bus home. The closing shift can ride too.'
      ),
      t(
        'Ana llegó en taxi. Tres compañeros siguen esperando en la acera.',
        'Ana got a cab. Three coworkers are still waiting outside.'
      ),
    ],
    [
      t(
        'La planta arrancó. Los puestos de pescado siguen abiertos.',
        'The generator kicked in. The fish stalls stayed open.'
      ),
      t(
        'Bajaron las santamarías. Se perdió la venta de la tarde.',
        'Shutters came down. Vendors lost the afternoon trade.'
      ),
    ],
    [
      t(
        'Uyapar abrió otro consultorio y la cola salió del pasillo.',
        'Uyapar opened another exam room and cleared the corridor.'
      ),
      t(
        'Atendieron a todos. Las ambulancias cruzaron media ciudad.',
        'Everyone got care. Ambulances crossed half the city.'
      ),
    ],
    [
      t(
        'Campo B estrenó cancha con una caimanera bajo las luces.',
        'Campo B opened the court with a pickup game under the lights.'
      ),
      t(
        'Se llenaron las gradas. Faltó vigilancia en la salida.',
        'The stands filled up. The exits were understaffed.'
      ),
    ],
    [
      t(
        'Ahora se espera el bus bajo techo, hasta con palo de agua.',
        'Riders can wait under cover in the heaviest rain.'
      ),
      t(
        'Volvieron los buses. Ahora toca caminar tres cuadras más.',
        'Buses are running. Riders walk three extra blocks.'
      ),
    ],
    [
      t(
        'El nuevo consultorio atendió a sus primeras familias.',
        'The new clinic welcomed its first families.'
      ),
      t(
        'Se despejó la avenida. Los vecinos extrañan la sombra.',
        'The avenue cleared. Neighbors miss the trees.'
      ),
    ],
    [
      t(
        'Ya no hay que esquivar huecos en Paseo Caroní.',
        'Drivers can stop dodging potholes on Paseo Caroní.'
      ),
      t(
        'Entró dinero. Los conductores protestaron por el cobro.',
        'Money came in. Drivers protested the toll.'
      ),
    ],
    [
      t(
        'Las familias vuelven a usar la parada de noche.',
        'Families are using the stop at night again.'
      ),
      t(
        'La parada cierra antes. Los mesoneros volvieron a pie.',
        'The stop closes earlier. Restaurant workers walked home.'
      ),
    ],
    [
      t(
        'La plaza se llenó. Hay cola en la avenida.',
        'The plaza filled up. Traffic backed up outside.'
      ),
      t(
        'Arrancó el concierto sin cerrar la avenida.',
        'The show started with the avenue still open.'
      ),
    ],
    [
      t(
        '¡Todo el mundo pa’ su casa! No quedó nadie en la parada.',
        'Everyone got home. The last stop is empty.'
      ),
      t(
        'El pasaje cubrió los gastos. Algunos se fueron caminando.',
        'Fares covered the cost. Some walked home.'
      ),
    ],
  ]
  return news[index][choice - 1]
}
// Requests rotate every two months. Each side has a guaranteed, visible consequence.
const councilRequests = (t) => [
  [
    t(
      'Ana sale tarde de Orinokia. El último bus ya pasó.',
      'Ana missed the last bus after her shift at Orinokia.'
    ),
    [t('Ruta nocturna', 'Night bus'), -4, 1, 10],
    [t('Compartir taxis', 'Share taxis'), 0, 1, 5, 2, -3],
  ],
  [
    t('Se fue la luz en el mercado de Unare.', 'The power is out at Unare market.'),
    [t('Alquilar planta', 'Rent generator'), -3, 0, 8],
    [t('Cerrar temprano', 'Close early'), 2, 3, -5],
  ],
  [
    t('Urgencias de Uyapar está llena.', 'Uyapar ER is full.'),
    [t('Guardia extra', 'Extra shift'), -5, 0, 12],
    [t('Desviar ambulancias', 'Divert ambulances'), 0, 0, 6, 1, -5],
  ],
  [
    t('Los chamos de Campo B piden una cancha.', 'Campo B kids ask for a court.'),
    [t('Recuperar cancha', 'Restore court'), -4, 2, 10],
    [t('Torneo con patrocinio', 'Sponsored tournament'), 3, 3, 4, 2, -5],
  ],
  [
    t('El aguacero inundó las paradas de Unare.', 'A downpour flooded the bus stops in Unare.'),
    [t('Techar paradas', 'Build shelters'), -4, 1, 12],
    [t('Mover la ruta', 'Move route'), 0, 1, 5, 3, -4],
  ],
  [
    t('¿Qué hacemos con el terreno de Alta Vista?', 'What should Alta Vista do with a vacant lot?'),
    [t('Ambulatorio', 'Clinic'), -6, 0, 14],
    [t('Estacionamiento', 'Parking lot'), 5, 1, 5, 3, -6],
  ],
  [
    t('Hay huecos en el Paseo Caroní.', 'Potholes on Paseo Caroní are slowing traffic.'),
    [t('Repavimentar', 'Repave'), -5, 1, 13],
    [t('Cobrar peaje', 'Charge toll'), 6, 3, -7],
  ],
  [
    t('Las paradas de Los Olivos están oscuras.', 'Los Olivos bus stops are dark.'),
    [t('Instalar luces', 'Add lights'), -4, 2, 12],
    [t('Recortar horario', 'Shorten hours'), 2, 2, 4, 1, -6],
  ],
  [
    t('La feria necesita espacio en la Plaza del Hierro.', 'The Plaza del Hierro fair needs space.'),
    [t('Cerrar una vía', 'Close a street'), 0, 3, 9, 1, -6],
    [t('Alquilar tarima', 'Rent a stage'), -5, 3, 10],
  ],
  [
    t(
      'Última noche de feria. ¿Cómo vuelve la gente?',
      'Last night of the fair. How will people get home?'
    ),
    [t('Buses gratis', 'Free buses'), -6, 1, 9, 3, 5],
    [t('Cobrar pasaje', 'Collect fares'), 4, 1, 5, 3, -3],
  ],
]
// Fictional game rules. All monetary units are millions of game dollars.
const policyStart = () => ({
  choices: [1, 1, 1, 0, 0],
  month: 1,
  cash: 22,
  scores: [46, 42, 72, 63],
  streak: 0,
  won: false,
  project: -1,
  resolved: 0,
  trust: 0,
})
// Services converge on local targets. Approval follows the services people
// actually receive, including this month's change, rather than the budget alone.
const skipMetric = (month) => [1, 0, 0, 2, 1, 3, 1, 2, 3, 2][Math.floor((month - 1) / 2) % 10]
function policyForecast({
  choices,
  month,
  cash,
  scores,
  answered,
  won,
  streak = 0,
  trust = 0,
  staffing = [],
}) {
  const [tax, health, bus, bet, crime] = choices
  const event = Math.floor((month - 1) / 4) % 5
  const grant = streak > 0 && streak % 3 === 0 ? 3 : 0
  const loss = Math.min(7, Math.max(0, Math.ceil((60 - scores[3]) / 2)))
  const revenue = grant - loss + [9, 13, 18][tax] + bet * 3 + crime * 5 + Math.floor(scores[3] / 30)
  const overtime = health === 2 && bus === 2 ? 2 : 0
  const costs = overtime + 6 + health * 3 + bus * 2 + (crime ? 0 : 1) + (event === 3 ? 2 : 0)
  const net = revenue - costs
  const debt = cash + net < 0 ? 2 : 0
  // When a cut is reversed, the first month goes to restoring shifts.
  const recovering = [health, bus].map((level, i) => staffing[i] === true && level === 2)
  const clampScore = (n) => Math.max(0, Math.min(100, n))
  function approach(target, i) {
    const gap = target - scores[i]
    return clampScore(
      scores[i] +
        Math.sign(gap) * Math.min(recovering[i] && gap > 0 ? 1 : 8, Math.ceil(Math.abs(gap) / 4)) -
        debt
    )
  }
  const missed = !won && month % 2 === 0 && answered !== Math.floor((month - 1) / 2)
  const targets = [
    27 + health * 31 - bet * 7 - (event === 1 ? 12 : 0),
    23 + bus * 34 - (event === 2 ? 13 : 0),
    76 - bet * 25 - crime * 51,
  ]
  const next = targets.map(approach)
  const penalty = skipMetric(month)
  if (missed && penalty !== 3) next[penalty] = clampScore(next[penalty] - 10)
  const parts = [
    31,
    Math.round(next[0] * 0.22),
    Math.round(next[1] * 0.32),
    Math.round(next[2] * 0.23),
    -[0, 17, 40][tax],
    -bet * 5 - crime * 12,
    event === 4 ? 5 : 0,
    trust,
  ]
  const target = clampScore(parts.reduce((a, b) => a + b, 0))
  next.push(clampScore(approach(target, 3) - (missed && penalty === 3 ? 10 : 0)))
  return {
    recovering,
    overtime,
    loss,
    grant,
    revenue,
    costs,
    net,
    event,
    next,
    missed,
    parts,
    target,
    targets,
    debt,
    delta: next.map((n, i) => n - scores[i]),
  }
}
function policyMonth(s) {
  const f = policyForecast(s)
  const budgets = s.choices.slice(1, 3)
  s.staffing = budgets.map(
    (level, i) => level < 2 && (s.funded?.[i] === 2 || s.staffing?.[i] === true)
  )
  s.funded = budgets
  s.cash += f.net
  s.scores = f.next
  s.month++
  s.streak = s.cash >= 0 && s.scores.every((x) => x >= 65) ? s.streak + 1 : 0
  if (s.streak >= 3 && s.resolved >= 6 && !s.won) {
    s.won = true
    s.finished = s.month - 1
  }
}
function cityCouncil(host, t, action, onWin) {
  const key = 'wayana.council.1'
  let s = policyStart(),
    seconds = 0,
    pace = 1
  try {
    const a = JSON.parse(localStorage.getItem(key))
    if (
      a?.choices?.length === 5 &&
      a.choices.every((v, i) => Number.isInteger(v) && v >= 0 && v < (i < 3 ? 3 : 2)) &&
      a.scores?.length === 4 &&
      a.scores.every((n) => Number.isInteger(n) && n >= 0 && n <= 100) &&
      [a.cash, a.month, a.streak, a.project].every(Number.isSafeInteger)
    )
      s = a
  } catch {}
  if (!Array.isArray(s.staffing)) s.staffing = []
  if (!Number.isSafeInteger(s.resolved)) s.resolved = 0
  if (![1, 2].includes(s.answer) || !Number.isSafeInteger(s.answered)) s.answered = -1
  if (!Number.isInteger(s.trust) || Math.abs(s.trust) > 30) s.trust = 0
  const trustAfter = (cash) =>
    Math.min(
      12,
      Math.max(
        -20,
        s.trust +
          (cash < 0 ? [3, 2, 4, 5, 3, 5, 4, 3, 2, 4] : [-2, -6, -2, -4, -3, -6, -7, -3, 3, -2])[
            period() % 10
          ]
      )
    )
  function saveCouncil() {
    try {
      localStorage.setItem(key, JSON.stringify(s))
    } catch {}
  }
  const sign = (n) => (n > 0 ? '+' + n : String(n))
  const money = (n) => (n < 0 ? '−' : '') + '$' + Math.abs(n) + 'M'
  const labels = () => [
    t('Salud', 'Health'),
    t('Movilidad', 'Mobility'),
    t('Seguridad', 'Safety'),
    t('Apoyo', 'Approval'),
  ]
  const local = document.documentElement.dataset.scenarios === 'local'
  let currentLang,
    request = 0,
    motion = 0
  const period = () => Math.floor((s.month - 1) / 2)
  const requestNow = () => {
    const i = period() % 10
    const item = councilRequests(t)[i]
    if (s.month > 20)
      item[0] = [
        t(
          'El turno de madrugada del hospital pide transporte.',
          'The hospital night shift needs a ride.'
        ),
        t('El festival gastronómico necesita electricidad.', 'The food festival needs electricity.'),
        t('Llegan pacientes de San Félix a Uyapar.', 'Patients from San Félix arrive at Uyapar.'),
        t('Los Olivos quiere organizar una liga.', 'Los Olivos wants to start a league.'),
        t('Hay que proteger a quienes esperan en Alta Vista.', 'Riders need cover at Alta Vista.'),
        t('Unare tiene un lote libre junto al mercado.', 'A lot opened by Unare market.'),
        t('El tráfico desgastó la avenida Guayana.', 'Traffic wore down Avenida Guayana.'),
        t('El último bus de Campo B pasa a oscuras.', 'The last Campo B bus runs in the dark.'),
        t('Hay un concierto en Alta Vista.', 'Alta Vista is hosting a concert.'),
        t('La final de fútbol termina tarde.', 'The football final ends late.'),
      ][i]
    return item
  }
  function effect([name, cash, i, v, j, w]) {
    return [
      cash ? (cash > 0 ? '+' : '') + money(cash) : null,
      labels()[i] + ' ' + sign(clamped(i, v) - s.scores[i]),
      j != null ? labels()[j] + ' ' + sign(clamped(j, w) - s.scores[j]) : null,
      t('Confianza ', 'Trust ') + sign(trustAfter(cash) - s.trust),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  function clamped(i, v) {
    return Math.min(100, Math.max(0, s.scores[i] + v))
  }
  function respond(option) {
    if (s.answered === period()) return
    const [, cash, i, v, j, w] = requestNow()[option]
    if (cash < 0 && s.cash + cash < 0) return
    s.answered = period()
    s.resolved++
    s.answer = option
    s.receipt = effect(requestNow()[option])
    s.trust = trustAfter(cash)
    s.cash += cash
    s.scores[i] = clamped(i, v)
    if (j != null) s.scores[j] = clamped(j, w)
    $('cCoach').hidden = true
  }
  function showRequest() {
    if (s.won) {
      $('cProject').innerHTML =
        '<b>' +
        t('¡Ganaste! ', 'You won! ') +
        s.resolved +
        t(' casos resueltos en ', ' cases solved in ') +
        (s.finished || s.month - 1) +
        t(' meses.', ' months.') +
        '</b>' +
        (s.answered >= 0 && s.answered < 10
          ? '<span>' + newsAfter(t, s.answered, s.answer) + '</span>'
          : '') +
        action('seeFair', t('Ver feria', 'Visit fair')) +
        action('resetGov', t('Otra partida', 'Play again'))
      return
    }
    const [question, a, b] = requestNow()
    const done = s.answered === period()
    const project = $('cProject')
    project.innerHTML =
      '<b>' +
      (done && s.month <= 20 ? newsAfter(t, period(), s.answer) : question) +
      '</b><small>' +
      (done
        ? '✓ ' + requestNow()[s.answer][0]
        : t('Confianza ', 'Trust ') +
          sign(s.trust) +
          t(' al apoyo · Hasta mes ', ' to approval · By month ') +
          (period() * 2 + 2) +
          t(' · Ignorar −10 ', ' · Skip −10 ') +
          labels()[skipMetric(s.month)]) +
      '</small>'
    project.insertAdjacentHTML('afterbegin', portrait(period() % 4))
    if (done) {
      const el = document.createElement('span')
      el.textContent = s.receipt
      project.append(el)
      const trial = { ...s }
      let cause = ''
      let broken = 0
      while (!trial.won && Math.floor((trial.month - 1) / 2) === period()) {
        const before = trial.streak
        policyMonth(trial)
        if (before && !trial.streak) {
          broken = trial.month - 1
          const gaps = labels().flatMap((name, i) =>
            trial.scores[i] < 65 ? [name + ' ' + trial.scores[i]] : []
          )
          if (trial.cash < 0) gaps.push(money(trial.cash))
          cause = gaps.join(', ')
        }
      }
      const delay = trial.month - s.month
      const button =
        (trial.won ? t('Cerrar mandato', 'Finish term') : t('Ir al caso', 'Next case')) +
        ' · +' +
        delay +
        (delay === 1 ? t(' mes', ' mo') : t(' meses', ' mo')) +
        t(' · Caja ', ' · Cash ') +
        money(trial.cash) +
        t(' · Racha ', ' · Streak ') +
        trial.streak
      if (broken) {
        const warning = document.createElement('small')
        warning.textContent =
          t('⚠ Perderías la racha en el mes ', '⚠ Streak would break in month ') +
          broken +
          ' · ' +
          cause
        project.append(warning)
      }
      if (!trial.won && policyForecast(trial).event !== policyForecast(s).event) {
        const upcoming = document.createElement('small')
        upcoming.textContent =
          t('Próximo · ', 'Coming up · ') +
          [
            t('Fin de feria', 'Fair ends'),
            t('Uyapar −12 salud', 'Uyapar −12 health'),
            t('Lluvia −13 movilidad', 'Rain −13 mobility'),
            t('Obras −$2M al mes', 'Works −$2M a month'),
            t('Feria +5 apoyo', 'Fair +5 approval'),
          ][policyForecast(trial).event]
        project.append(upcoming)
      }
      project.insertAdjacentHTML('beforeend', action('nextGov', button))
    } else
      for (const [i, item] of [a, b].entries()) {
        const btn = document.createElement('button')
        btn.dataset.city = i ? 'altGov' : 'fundGov'
        btn.innerHTML = item[0] + '<small>' + effect(item) + '</small>'
        btn.disabled = item[1] < 0 && s.cash + item[1] < 0
        if (i && [1, 3, 4, 7, 9].includes(period() % 10))
          project.insertBefore(btn, project.querySelector('button'))
        else project.append(btn)
      }
    if (!done && policyForecast(s).missed)
      project.insertAdjacentHTML(
        'beforeend',
        action('skipGov', t('Dejar pasar · −10 ', 'Skip · −10 ') + labels()[skipMetric(s.month)])
      )
  }
  function tip(f) {
    const [tax, health, bus, bet, crime] = s.choices
    if (f.missed)
      return (
        t('Incluye −10 si no respondes · ', 'Includes −10 if skipped · ') +
        labels()[skipMetric(s.month)]
      )
    if (f.loss >= 3 && tax === 2)
      return t(
        'Estás perdiendo ingresos. Prueba bajar impuestos.',
        'You are losing revenue. Try lowering taxes.'
      )
    if (s.cash + f.net < 0)
      return f.net <= 0
        ? t(
            'Si cierras en deuda −2 a todo. Sube ingresos o recorta gastos.',
            'Closing in debt costs 2 each. Raise revenue or cut costs.'
          )
        : t(
            'Si cierras en deuda −2 a todo. Ya estás recuperando fondos.',
            'Closing in debt costs 2 each. Cash is recovering.'
          )
    const declining = f.delta.findIndex((n, i) => n < 0 && i < 3)
    if (declining >= 0 && f.next.every((n) => n >= 65))
      return (
        labels()[declining] +
        t(' vuelve a su nivel estable de ', ' returns toward ') +
        f.targets[declining]
      )
    const suggestions = [
      health < 2
        ? t(
            'Mejora la salud con más fondos para Uyapar.',
            'Raise hospital funding to improve health.'
          )
        : null,
      bus < 2
        ? t(
            'Prueba $4M en transporte y mira la movilidad.',
            'Try $4M for transit and watch mobility.'
          )
        : null,
      crime
        ? t('Combate el crimen para recuperar seguridad.', 'Fight crime to recover safety.')
        : bet
          ? t('Prohíbe las apuestas para recuperar seguridad.', 'Ban betting to recover safety.')
          : null,
      tax > 0 ? t('Bajar impuestos ayuda al apoyo.', 'Cutting taxes helps approval.') : null,
    ]
    const urgent = [0, 1, 2, 3]
      .filter((i) => suggestions[i] && f.next[i] < 65)
      .sort((a, b) => f.next[a] - f.next[b])[0]
    if (urgent !== undefined) return suggestions[urgent]
    if (f.net < 0)
      return (
        t('Este mes gastarás ', 'This month you spend ') +
        money(-f.net) +
        t(' de tus reservas.', ' from reserves.')
      )
    return s.streak
      ? t('Mantén el equilibrio.', 'Keep the balance.')
      : t('Punto más débil · ', 'Lowest score · ') +
          labels()[f.next.indexOf(Math.min(...f.next))] +
          ' → ' +
          Math.min(...f.next)
  }

  function build() {
    currentLang = lang
    const items = [
      [
        t('Impuestos', 'Taxes'),
        ['6%', '10%', '15%'],
        t('Recaudación ↑ · Apoyo ↓', 'Revenue ↑ · Approval ↓'),
      ],
      [
        t('Hospital Uyapar', 'Uyapar hospital'),
        ['$0M', '$3M', '$6M'],
        t('Más presupuesto mejora la salud', 'More funding improves health'),
      ],
      [
        t('Transporte público', 'Public transit'),
        ['$0M', '$2M', '$4M'],
        t('Más buses en el mapa · Apoyo ↑', 'More buses on map · Approval ↑'),
      ],
      [
        t('Casinos y apuestas', 'Casinos and betting'),
        [t('Prohibir', 'Ban'), t('Permitir', 'License')],
        t('+$3M · Salud y seguridad ↓', '+$3M · Health and safety ↓'),
      ],
      [
        t('Crimen organizado', 'Organized crime'),
        [t('Combatir', 'Fight'), t('Tolerar', 'Tolerate')],
        t('+$6M · Seguridad y apoyo ↓', '+$6M · Safety and approval ↓'),
      ],
    ]
    host.innerHTML =
      '<header><b>WAYANA　/　' +
      t('Alcaldía', 'City hall') +
      '</b>' +
      action('buildMode', t('Otro modo · Construir', 'Build mode ↗')) +
      action('govMap', t('Mapa ↗', 'Map ↗')) +
      '</header>' +
      '<aside><div class="cTicker"><strong id="cMonth"></strong>' +
      action('monthGov', t('+1 mes', '+1 mo')) +
      action('pauseGov', 'Ⅱ') +
      action('fastGov', '1×') +
      action('langGov', lang === 'es' ? 'EN' : 'ES') +
      '</div><progress max="15" id="cClock"></progress><div id="cMoney"></div><div id="cBalance"></div><div id="cReact" hidden aria-live="polite"></div>' +
      items
        .map(
          ([name, options, hint], i) =>
            '<section><div><b>' +
            name +
            '</b><small>' +
            hint +
            '</small></div><div>' +
            options.map((v, j) => action('policy' + i + j, v)).join('') +
            '</div></section>'
        )
        .join('') +
      '<footer>' +
      action('coach', t('¿Por qué? · IA', 'Why? · AI')) +
      action('resetGov', t('Reiniciar', 'Restart')) +
      '</footer><div id="cCoach" hidden></div></aside>' +
      '<article><strong id="cGoal"></strong><div id="cStats"></div><div id="cProject"></div><small id="cTip"></small><details ' +
      (innerWidth >= 950 && innerHeight >= 710 ? 'open' : '') +
      '><summary id="cBreakdown"></summary><div id="cFormula"></div><p id="cHeadline"></p><small id="cGrant"></small></details></article>'
    draw()
  }
  let gauges = []
  function draw() {
    globalThis.transitLevel = s.choices[2]
    const f = policyForecast(s)
    const hints = host.querySelectorAll('aside section small')
    const targetLabel = t('Tendencia ', 'Tends to ')
    hints[0].textContent =
      t('Impuesto ', 'Tax ') +
      money([9, 13, 18][s.choices[0]]) +
      t(' · Apoyo ', ' · Approval ') +
      sign(f.parts[4])
    hints[0].textContent += f.loss
      ? t(' · Recaudación −', ' · Collection −') +
        money(f.loss) +
        t(' por apoyo <60', ' from approval <60')
      : t(' · Apoyo <60 reduce ingresos', ' · Approval <60 cuts income')
    hints[1].textContent =
      targetLabel +
      f.targets[0] +
      (f.event === 1 ? t(' · −12', ' · −12') : '') +
      (s.choices[3] ? t(' · Apuestas −7', ' · Betting −7') : '')
    hints[2].textContent =
      targetLabel +
      f.targets[1] +
      (f.event === 2
        ? ' · −13'
        : t(' · Buses ', ' · Buses ') +
          [t('sin servicio', 'off'), t('normales', 'regular'), t('extra', 'extra')][s.choices[2]])
    for (let i = 0; i < 2; i++) {
      if (f.recovering[i])
        hints[i + 1].textContent = t(
          'Rearmando turnos · Máx. +1 este mes',
          'Restaffing · Max +1 this month'
        )
      else if (s.funded?.[i] === 2 && s.choices[i + 1] < 2)
        hints[i + 1].textContent += t(' · Reponer toma 1 mes', ' · Restore in 1 month')
    }
    const through = t(' hasta mes ', ' through month ') + Math.ceil(s.month / 4) * 4
    if (f.event === 1) hints[1].textContent += t(' · Demanda', ' · Surge') + through
    if (f.event === 2) hints[2].textContent += t(' · Lluvia', ' · Rain') + through
    if (!f.overtime) {
      const row = s.choices[2] === 2 ? 1 : 2
      hints[row].textContent += t(
        ' · Ambos al máximo cuestan $2M extra/mes',
        ' · Max both costs $2M extra/mo'
      )
    }
    hints[4].textContent =
      (s.choices[4] ? t('Activo · ', 'Active · ') : t('Si toleras · ', 'If tolerated · ')) +
      t('+$5M y ahorras $1M · Seguridad → ', '+$5M and save $1M · Safety → ') +
      (25 - 25 * s.choices[3])
    hints[3].textContent = s.choices[3]
      ? t('+$3M/mes incluido · Salud −7 · Seguridad −25', '+$3M/mo included · Health −7 · Safety −25')
      : t('Si permites +$3M · Salud −7 · Seguridad −25', 'If licensed +$3M · Health −7 · Safety −25')
    $('cMonth').textContent = t('Mes ', 'Month ') + s.month + ' · ' + t('Alta Vista', 'Alta Vista')
    $('cMoney').innerHTML =
      '<b>' +
      t('Caja ', 'Cash ') +
      money(s.cash) +
      '</b><strong class="' +
      (f.net < 0 ? 'down' : 'up') +
      '">' +
      (f.net >= 0 ? '+' : '') +
      money(f.net) +
      t(' este mes', ' this month') +
      '</strong>'
    $('cBalance').textContent =
      t('Ingresos ', 'Income ') +
      money(f.revenue - f.grant) +
      (f.grant ? t(' + bono único $3M', ' + $3M one-time grant') : '') +
      t('  −  Gastos ', '  −  Costs ') +
      money(f.costs) +
      (f.overtime ? t(' ($2M extra por ambos al máximo)', ' ($2M extra for maxing both)') : '') +
      (f.event === 3 ? t(' (obras $2M)', ' ($2M repairs)') : '') +
      '  →  ' +
      t('Caja ', 'Cash ') +
      money(s.cash + f.net)
    $('cStats').innerHTML = labels()
      .map(
        (name, i) =>
          '<div class="' +
          (s.scores[i] < 65 ? 'low' : 'ok') +
          '">' +
          name +
          '<b>' +
          s.scores[i] +
          ' <span class="' +
          (f.delta[i] < 0 ? 'down' : 'up') +
          '">' +
          sign(f.delta[i]) +
          '</span></b><progress max="100" value="' +
          s.scores[i] +
          '"></progress><small>' +
          t('Cierre ', 'Close ') +
          f.next[i] +
          (f.missed && i === skipMetric(s.month) ? t(' si pasas', ' if skipped') : '') +
          '</small></div>'
      )
      .join('')
    gauges = Array.from($('cStats').querySelectorAll('progress'), (bar, i) => ({
      bar,
      from: s.scores[i],
      change: f.delta[i],
    }))
    const names = [
      t('Base', 'Base'),
      t('Salud', 'Health'),
      t('Movilidad', 'Transit'),
      t('Seguridad', 'Safety'),
      t('Impuestos', 'Tax'),
      t('Riesgo', 'Risk'),
      t('Feria', 'Fair'),
      t('Confianza', 'Trust'),
    ]
    $('cFormula').innerHTML =
      '<b>' +
      t('Apoyo tiende a', 'Approval tends to') +
      ' ' +
      f.target +
      ' </b>' +
      f.parts
        .map((v, i) =>
          v || i === 4
            ? '<span class="' +
              (v < 0 ? 'down' : 'up') +
              '">' +
              names[i] +
              ' ' +
              (i ? sign(v) : v) +
              '</span>'
            : ''
        )
        .join(' ')
    const goals = [
      [t('Casos', 'Cases'), s.resolved, 6],
      [t('Racha', 'Streak'), s.streak, 3],
    ]
    $('cGoal').innerHTML = s.won
      ? t('✓ ¡Puerto Ordaz se arregló! · Juego libre', '✓ Puerto Ordaz is thriving! · Free play')
      : goals
          .map(
            ([label, n, min]) =>
              '<span class="' +
              (n >= min ? 'up' : '') +
              '">' +
              (n >= min ? '✓ ' : '') +
              label +
              ' ' +
              n +
              (n >= min ? '' : '/' + min) +
              '</span>'
          )
          .join('　') +
        '<small>' +
        t(
          'Al cierre necesitas 6 casos y una racha activa de 3 meses con todo ≥65 y caja ≥0.',
          'Finish a month with 6 cases solved and an active 3-month streak. All scores ≥65, cash ≥0.'
        ) +
        '</small>'
    if (!s.won && s.streak >= 3 && s.resolved >= 6)
      $('cGoal').lastChild.textContent =
        s.cash + f.net >= 0 && Math.min(...f.next) >= 65
          ? t('¡Listo! Cierra el mes para ganar.', 'Ready! Close the month to win.')
          : t('Protege la racha antes del cierre.', 'Protect your streak before closing.')
    $('cBreakdown').textContent = t('Cómo se calcula el apoyo · ', 'Approval formula · ') + f.target
    $('cGrant').innerHTML = ''
    if (!s.won)
      $('cGrant').insertAdjacentHTML(
        'beforeend',
        '<small class="award">' +
          (f.grant
            ? t('Bono de racha +$3M en este cierre', 'Streak grant +$3M at this close')
            : t('Bono +$3M tras ', 'Bonus +$3M after ') +
              (3 - (s.streak % 3)) +
              t(
                ' cierres válidos más. Se cobra al mes siguiente.',
                ' more qualifying closes. Paid the following month.'
              )) +
          '</small>'
      )
    $('cHeadline').textContent =
      t('Hasta mes ', 'Through month ') +
      Math.ceil(s.month / 4) * 4 +
      ' · ' +
      [
        s.choices[2] === 2
          ? t('Alta Vista estrena más rutas de autobús.', 'Alta Vista gets more buses.')
          : t('Alta Vista pide más rutas de autobús.', 'Alta Vista wants more buses.'),
        t(
          'Aumentan las consultas en Uyapar. Salud bajo presión.',
          'Uyapar sees more patients. Health under pressure.'
        ),
        t('Lluvia en Unare. Los autobuses se retrasan.', 'Rain in Unare slows buses.'),
        t(
          'Reparaciones en Paseo Caroní. Gastos +$2M al mes.',
          'Paseo Caroní repairs cost $2M more per month.'
        ),
        t('Feria en la Plaza del Hierro. Sube el apoyo.', 'Plaza del Hierro fair boosts approval.'),
      ][f.event]
    $('cTip').textContent = t('Al cierre (±) · ', 'At close (±) · ') + tip(f)
    showRequest()
    for (const b of host.querySelectorAll('[data-city^="policy"]')) {
      const id = b.dataset.city
      b.setAttribute('aria-pressed', s.choices[+id[6]] === +id[7])
    }
    const step = host.querySelector('[data-city=monthGov]')
    step.textContent = f.missed ? t('Ver caso', 'View case') : t('+1 mes', '+1 mo')
    step.classList.toggle('alert', f.missed)
    host.querySelector('[data-city=pauseGov]').textContent = pace ? 'Ⅱ' : '▶'
    host.querySelector('[data-city=fastGov]').textContent = (pace || 1) + '×'
    $('cClock').value = seconds
  }
  function explain() {
    const box = $('cCoach'),
      f = policyForecast(s)
    const alt = { ...s, choices: [...s.choices] }
    alt.choices[0] = s.choices[0] === 2 ? 1 : s.choices[0] + 1
    const other = policyForecast(alt)
    const summary =
      t('Mes ', 'Month ') +
      s.month +
      t(' · Compara impuestos al ', ' · Compare tax at ') +
      [6, 10, 15][alt.choices[0]] +
      '%' +
      t('. Saldo mensual ', '. Monthly balance ') +
      money(f.net) +
      ' → ' +
      money(other.net) +
      t('. Apoyo ', '. Approval ') +
      f.next[3] +
      ' → ' +
      other.next[3] +
      '. '
    box.hidden = false
    box.innerHTML =
      t(
        'Apoyo = 31 + 22% de salud + 32% de movilidad + 23% de seguridad − impuestos − riesgos + feria + confianza. Cada aporte se redondea. El apoyo avanza ¼ de la distancia por mes, hasta 8 puntos. ',
        'Approval = 31 + 22% health + 32% mobility + 23% safety − tax − risk + fair + trust. Round each term. Approval moves ¼ of the gap per month, up to 8 points. '
      ) +
      summary +
      action('hideCoach', '×') +
      '<p></p>' +
      (local
        ? action('askAI', t('Explicar con Ollama', 'Explain with Ollama'))
        : '<a target="_blank" rel="noopener" href="https://github.com/InojosaCS/Wayana/blob/main/docs/ollama.md">' +
          t('Tutorial de IA local ↗', 'Local AI tutorial ↗') +
          '</a>')
    box.scrollIntoView({ block: 'nearest' })
    box.querySelector('p').textContent = t(
      'Cambia solo una variable y compara el resultado.',
      'Change just one variable and compare the result.'
    )
  }
  async function ask() {
    const output = $('cCoach').querySelector('p'),
      id = ++request
    const f = policyForecast(s)
    output.textContent = t('Consultando Ollama…', 'Asking Ollama…')
    const snapshot = {
      choices: s.choices,
      scores: s.scores,
      next: f.next,
      net: f.net,
      month: s.month,
      lang,
    }
    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
        signal: AbortSignal.timeout(60000),
      })
      if (!res.ok) throw Error()
      const answer = await res.json()
      if (id === request)
        output.textContent = 'Ollama · ' + t('Mes ', 'Month ') + snapshot.month + ' · ' + answer.text
    } catch {
      if (id === request)
        output.textContent = t(
          'Sin conexión. Abre Ollama y ejecuta ollama pull qwen2.5:1.5b.',
          'Offline. Open Ollama and run ollama pull qwen2.5:1.5b.'
        )
    }
  }
  function feedback(old, f) {
    const changes = []
    const balance = f.net - old.net
    if (balance) changes.push((balance > 0 ? '+' : '') + money(balance) + t('/mes', '/mo'))
    f.next.forEach((n, i) => {
      if (n !== old.next[i]) changes.push(labels()[i] + ' ' + old.next[i] + ' → ' + n)
    })
    if (!changes.length && f.target !== old.target)
      changes.push(t('Apoyo a largo plazo ', 'Long-run approval ') + old.target + ' → ' + f.target)
    const note = $('cReact')
    note.textContent =
      t('Nuevo cierre · ', 'New forecast · ') +
      (changes.join(' · ') || t('Sin cambio este mes', 'Unchanged this month'))
    note.hidden = false
    note.getAnimations().forEach((a) => a.cancel())
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      note.animate(
        [
          { opacity: 0.35, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        220
      )
  }
  function act(id) {
    const impact = id.startsWith('policy') || id === 'fundGov' || id === 'altGov'
    const old = impact ? policyForecast(s) : null
    if (id.startsWith('policy')) {
      s.choices[+id[6]] = +id[7]
      $('cCoach').hidden = true
    } else if (id === 'fundGov' || id === 'altGov') {
      respond(id === 'fundGov' ? 1 : 2)
    } else if (id === 'langGov') {
      changeLanguage()
      build()
    } else if (id === 'pauseGov') pace = pace ? 0 : 1
    else if (id === 'monthGov') {
      if (policyForecast(s).missed) {
        const card = $('cProject')
        card.scrollIntoView({ block: 'nearest' })
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          card.animate([{ outline: '3px solid #ffcf44' }, { outline: '3px solid transparent' }], 850)
        return true
      }
      seconds = 0
      return advanceMonth()
    } else if (id === 'skipGov' && policyForecast(s).missed) {
      seconds = 0
      return advanceMonth()
    } else if (id === 'nextGov') {
      seconds = 0
      const from = period()
      let broken = 0
      while (!s.won && period() === from) {
        const prior = s.streak
        advanceMonth()
        if (prior && !s.streak) broken = s.month - 1
      }
      if (broken && broken !== s.month - 1)
        $('cReact').textContent += t(' · Racha perdida en mes ', ' · Streak broke in month ') + broken
      return true
    } else if (id === 'fastGov') pace = pace === 3 ? 1 : 3
    else if (id === 'coach') explain()
    else if (id === 'askAI' && local) {
      explain()
      ask()
    } else if (id === 'hideCoach') $('cCoach').hidden = true
    else if (id === 'resetGov') {
      $('cCoach').hidden = false
      $('cCoach').innerHTML =
        t('¿Reiniciar solo el gobierno?', 'Reset only city hall?') +
        action('confirmGov', t('Sí', 'Yes')) +
        action('hideCoach', t('No', 'No'))
      $('cCoach').scrollIntoView({ block: 'nearest' })
    } else if (id === 'confirmGov') {
      s = policyStart()
      seconds = 0
      pace = 1
      build()
    } else return false
    draw()
    if (impact) feedback(old, policyForecast(s))
    saveCouncil()
    return true
  }
  function advanceMonth() {
    $('cReact').hidden = true
    const before = s.won,
      streak = s.streak,
      snapshot = policyForecast(s)
    policyMonth(s)
    draw()
    const low = labels().flatMap((name, i) => (s.scores[i] < 65 ? [name + ' ' + s.scores[i]] : []))
    if (s.cash < 0) low.push(money(s.cash))
    const note = $('cReact')
    const missed = snapshot.missed
      ? t('Caso sin resolver −10 ', 'Missed case −10 ') + labels()[skipMetric(s.month - 1)] + ' · '
      : ''
    note.textContent =
      t('Mes cerrado ', 'Closed month ') +
      (s.month - 1) +
      ' · ' +
      missed +
      (low.length
        ? (streak
            ? t('Racha perdida · ', 'Streak lost · ')
            : t('Para la racha falta · ', 'Below target · ')) + low.join(', ')
        : t('✓ Mes válido · Racha ', '✓ Qualifying month · Streak ') +
          s.streak +
          (s.streak % 3 === 0
            ? t(' · +$3M el próximo mes', ' · +$3M next month')
            : t(' · Cada 3 meses +$3M', ' · Every 3 months +$3M')))
    note.hidden = false
    saveCouncil()
    if (!before && s.won) onWin()
  }
  function tick(dt) {
    if (currentLang !== lang) build()
    if (!pace) return
    motion += dt
    if (motion >= 0.1) {
      globalThis.cityFlowTime = (globalThis.cityFlowTime || 0) + motion
      motion = 0
      for (const { bar, from, change } of gauges) bar.value = from + (change * seconds) / 15
      refreshMap()
    }
    seconds += dt * pace
    if (seconds >= 15) {
      seconds -= 15
      advanceMonth()
    }
    $('cClock').value = seconds
  }
  build()
  return { tick, act, won: () => s.won }
}
