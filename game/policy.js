// Fictional game rules. All monetary units are millions of game dollars.
const policyStart = () => ({
  choices: [1, 1, 1, 0, 0],
  month: 1,
  cash: 22,
  scores: [46, 42, 72, 63],
  streak: 0,
  won: false,
  project: -1,
})
function policyForecast({ choices, month, cash, scores }) {
  const [tax, health, bus, bet, crime] = choices
  const event = Math.floor((month - 1) / 4) % 5
  const revenue = [9, 13, 18][tax] + bet * 3 + crime * 5 + Math.floor(scores[3] / 30)
  const costs = 6 + health * 3 + bus * 2 + (crime ? 0 : 1) + (event === 3 ? 2 : 0)
  const net = revenue - costs
  const debt = cash + net < 0 ? 2 : 0
  const targets = [
    27 + health * 31 - bet * 7 - (event === 1 ? 12 : 0),
    23 + bus * 34 - (event === 2 ? 13 : 0),
    86 - bet * 25 - crime * 51,
    61 - tax * 20 + bus * 13 + health * 5 - crime * 15 - bet * 5 + (event === 4 ? 5 : 0),
  ]
  const delta = scores.map(
    (n, i) => Math.max(-7, Math.min(7, Math.round((targets[i] - n) / 4))) - debt
  )
  const next = scores.map((n, i) => Math.max(0, Math.min(100, n + delta[i])))
  return { revenue, costs, net, event, next, delta: next.map((n, i) => n - scores[i]) }
}
function policyMonth(s) {
  const f = policyForecast(s)
  s.cash += f.net
  s.scores = f.next
  s.month++
  s.streak = s.cash >= 0 && s.scores.every((x) => x >= 65) ? s.streak + 1 : 0
  if (s.streak >= 3 && s.month >= 21) s.won = true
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
  const projects = () => [
    [t('Ruta nocturna a Orinokia', 'Orinokia night bus'), 1, 4],
    [t('Guardia extra en Uyapar', 'Extra Uyapar shift'), 0, 5],
    [t('Iluminar paradas en Unare', 'Light stops in Unare'), 2, 4],
    [t('Desvío por Los Olivos', 'Los Olivos detour'), 1, 3],
    [t('Concierto en la plaza', 'Plaza concert'), 3, 6],
  ]
  function tip(f) {
    const [tax, health, bus, bet, crime] = s.choices
    if (s.cash + f.net < 0)
      return f.net <= 0
        ? t(
            'Deuda −2 a todo. Sube ingresos o recorta gastos.',
            'Debt costs 2 points each. Raise revenue or cut costs.'
          )
        : t(
            'Deuda −2 a todo. Ya estás recuperando fondos.',
            'Debt costs 2 points each. Cash is recovering.'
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
        t('Con este déficit tu caja alcanza para ', 'Cash at this deficit lasts ') +
        Math.floor(s.cash / -f.net) +
        t(' meses.', ' months.')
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
      '</div><progress max="15" id="cClock"></progress><div id="cMoney"></div><div id="cBalance"></div>' +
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
      '<article><strong id="cGoal"></strong><div id="cStats"></div><p id="cHeadline"></p><small id="cTip"></small><div id="cProject"></div></article>'
    draw()
  }
  function draw() {
    globalThis.transitLevel = s.choices[2]
    const f = policyForecast(s)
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
      '/' +
      t('mes', 'mo') +
      '</strong>'
    $('cBalance').textContent =
      t('Ingresos ', 'Income ') +
      money(f.revenue) +
      t('  −  Gastos ', '  −  Costs ') +
      money(f.costs) +
      '  →  ' +
      t('Caja ', 'Cash ') +
      money(s.cash + f.net)
    $('cStats').innerHTML = labels()
      .map(
        (name, i) =>
          '<div>' +
          name +
          '<b>' +
          s.scores[i] +
          ' <span class="' +
          (f.delta[i] < 0 ? 'down' : 'up') +
          '">' +
          sign(f.delta[i]) +
          '</span></b><progress max="100" value="' +
          s.scores[i] +
          '"></progress></div>'
      )
      .join('')
    $('cGoal').textContent = s.won
      ? t('✓ ¡Puerto Ordaz se arregló! · Juego libre', '✓ Puerto Ordaz is thriving! · Free play')
      : t(
          'Al cierre del mes 20 o posterior, los últimos 3 meses deben tener todo ≥65 y caja ≥0',
          'At the end of month 20 or later, the last 3 months must have all scores ≥65 and cash ≥0'
        ) +
        ' · ' +
        Math.min(3, s.streak) +
        '/3'
    $('cHeadline').textContent = [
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
    $('cTip').textContent = t('Proyección mensual (±) · ', 'Monthly forecast (±) · ') + tip(f)
    const [name, metric, cost] = projects()[f.event]
    const funded = s.project === Math.floor((s.month - 1) / 4)
    $('cProject').innerHTML =
      '<span>' +
      name +
      '<small>' +
      (funded
        ? t('✓ Financiado', '✓ Funded')
        : labels()[metric] + ' +' + Math.min(10, 100 - s.scores[metric]) + t(' ahora', ' now')) +
      '</small></span>' +
      (funded ? '' : action('fundGov', t('Pagar ', 'Pay ') + money(cost)))
    if (!funded)
      $('cProject').querySelector('button').disabled = s.cash < cost || s.scores[metric] >= 100
    for (const b of host.querySelectorAll('[data-city^="policy"]')) {
      const id = b.dataset.city
      b.setAttribute('aria-pressed', s.choices[+id[6]] === +id[7])
    }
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
  function act(id) {
    if (id.startsWith('policy')) {
      s.choices[+id[6]] = +id[7]
      $('cCoach').hidden = true
    } else if (id === 'fundGov') {
      const [, metric, cost] = projects()[policyForecast(s).event]
      const period = Math.floor((s.month - 1) / 4)
      if (s.project !== period && s.cash >= cost && s.scores[metric] < 100) {
        s.cash -= cost
        s.project = period
        s.scores[metric] = Math.min(100, s.scores[metric] + 10)
        $('cCoach').hidden = true
      }
    } else if (id === 'langGov') {
      changeLanguage()
      build()
    } else if (id === 'pauseGov') pace = pace ? 0 : 1
    else if (id === 'monthGov') {
      seconds = 0
      return advanceMonth()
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
    saveCouncil()
    return true
  }
  function advanceMonth() {
    const before = s.won
    policyMonth(s)
    draw()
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
