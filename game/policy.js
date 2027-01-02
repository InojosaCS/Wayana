// A fictional monthly model. Monetary values use millions of game dollars.
// Forecasting is pure: every preview and the actual close use this function.
const citySettings = {
  health: [0, 10, 4],
  education: [0, 10, 4],
  police: [0, 10, 4],
  fire: [0, 10, 3],
  transit: [0, 10, 4],
  roads: [0, 10, 3],
  power: [0, 100, 40],
  water: [0, 100, 50],
  fuel: [0, 100, 30],
  tax: [4, 20, 10],
  crime: [0, 100, 0],
  bets: [0, 1, 0],
  border: [0, 1, 0],
}
function policyStart() {
  return {
    month: 1,
    cash: 27,
    streak: 0,
    won: false,
    medals: 0,
    readings: [],
    settings: Object.fromEntries(Object.entries(citySettings).map(([k, v]) => [k, v[2]])),
    metrics: {
      approval: 55,
      economy: 55,
      tourists: 3200,
      roads: 48,
      commute: 41,
      life: 73.2,
      literacy: 91.3,
      robbery: 58,
      murder: 3.8,
      blackouts: 12,
      response: 17,
      water: 76,
      fuel: 71,
      demand: 0,
    },
  }
}
// Each neighbourhood gets three months, then the next unsolved request takes over.
const petitions = [
  [
    'Villa Colombia',
    'blackouts',
    'power',
    8,
    -1,
    '¡Otra vez se fue la luz!',
    'Another blackout!',
    'Ya podemos abrir la panadería de noche.',
    'Our bakery can stay open after dark.',
  ],
  [
    'Unare',
    'commute',
    'transit',
    35,
    -1,
    'Se nos va el día en la parada.',
    'We spend all day at the bus stop.',
    '¡Llegamos a tiempo al turno!',
    'We made it to work on time!',
  ],
  [
    'Alta Vista',
    'robbery',
    'police',
    46,
    -1,
    'Nos robaron al salir del cine.',
    'We got robbed outside the movies.',
    'La gente volvió a la plaza.',
    'The square is busy again.',
  ],
  [
    'Los Saltos',
    'literacy',
    'education',
    94,
    1,
    'Faltan cupos en la escuela.',
    'We need more school places.',
    '¡Abrimos el club de lectura!',
    'Our reading club is open!',
  ],
  [
    'San Félix',
    'water',
    'water',
    85,
    1,
    'El tanque está seco.',
    'The water tank is empty.',
    '¡Volvió el agua!',
    'The taps are running again!',
  ],
  [
    'Chilemex',
    'response',
    'fire',
    14,
    -1,
    'Los bomberos tardan demasiado.',
    'Fire engines take too long.',
    'El mercado se salvó del incendio.',
    'The market survived the fire.',
  ],
]
// Three closes in a row below 30% approval end in a recall vote.
const RECALL = { floor: 30, months: 3 }
function civicRequest(s) {
  const round = Math.floor((s.month - 1) / 3)
  return s.petition ?? round % petitions.length
}
function honors(s) {
  return petitions.filter((_, i) => s.medals & (1 << i)).length
}
function activeDistricts(s) {
  return honors({ medals: s.medals & ~s.suspended })
}
function policyForecast(state) {
  const { settings: p, metrics: m, cash } = state
  const cap = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
  const round = (x, d = 1) => Math.round(x * d) / d
  const next = {}
  const move = (k, target, lo = 0, hi = 100, rate = 0.32, unit = 1) => {
    const a = m[k],
      b = cap(target, lo, hi)
    const change = (b - a) * rate
    return (next[k] = round(
      a + Math.sign(change) * Math.min(Math.abs(b - a), Math.max(1 / unit, Math.abs(change))),
      unit
    ))
  }
  const subsidies = round((p.power + p.water + p.fuel) * 0.05, 10)
  const services = p.health + p.education + p.police + p.fire + p.transit + p.roads
  const grantBonus = activeDistricts(state)
  const grants = 10 + grantBonus
  const taxes = round(p.tax * (1.45 + m.economy * 0.019), 10)
  const visitors = round(m.tourists / 2300, 10)
  const income = round(grants + taxes + visitors + p.bets * 3 + p.crime * 0.05, 10)
  const costs = round(5 + services + subsidies + m.demand / 500, 10)
  const net = round(income - costs, 10)
  const balance = round(cash + net, 10)
  const debt = balance < 0 ? Math.min(15, 3 - balance * 0.12) : 0
  const traffic = m.demand / 200 + m.tourists / 2400
  const roads = move('roads', 32 + 7 * p.roads - traffic - p.fuel * 0.045 - debt)
  const water = move('water', 46 + p.water * 0.53 - debt)
  const fuel = move('fuel', 50 + p.fuel * 0.48 - debt)
  const blackouts = move(
    'blackouts',
    19 - p.power * 0.18 + traffic * 0.25 + debt * 0.6,
    0,
    40,
    0.42,
    10
  )
  const response = move(
    'response',
    23 - 1.6 * p.fire + (55 - roads) * 0.09 + traffic * 0.18 + debt * 0.3,
    3,
    45,
    0.45,
    10
  )
  const commute = move(
    'commute',
    60 - 2.6 * p.transit - 0.24 * roads + p.fuel * 0.08 + traffic * 1.3,
    10,
    100,
    0.45,
    10
  )
  const literacy = move(
    'literacy',
    86 + 1.55 * p.education - 0.075 * blackouts - debt * 0.12,
    40,
    100,
    0.13,
    10
  )
  const robbery = move(
    'robbery',
    89 -
      6.1 * p.police +
      p.crime * 0.53 +
      p.bets * 8 -
      (literacy - 90) * 1.6 -
      (m.economy - 50) * 0.32 +
      debt,
    2,
    220,
    0.4,
    10
  )
  const murder = move(
    'murder',
    1.7 + 0.043 * robbery + p.crime * 0.032 - 0.17 * p.police,
    0.1,
    20,
    0.28,
    10
  )
  const life = move(
    'life',
    70 +
      p.health * 1.17 +
      water * 0.052 -
      response * 0.16 -
      murder * 0.25 -
      blackouts * 0.12 -
      debt * 0.25,
    48,
    88,
    0.15,
    10
  )
  const safety = cap(112 - robbery * 0.65 - murder * 4)
  const health = cap((life - 55) * 3.4)
  const mobility = cap(123 - commute * 1.5)
  const quality = cap(
    0.23 * safety +
      0.19 * health +
      0.18 * roads +
      0.12 * water +
      0.13 * mobility +
      0.15 * (100 - blackouts * 4)
  )
  const demand = move(
    'demand',
    p.border ? Math.max(0, quality - 38) * 18 : 0,
    0,
    1200,
    p.border ? 0.48 : 1
  )
  const tourists = move(
    'tourists',
    Math.max(0, quality - 30) ** 1.5 * (p.border ? 32 : 19) + p.bets * 500,
    0,
    32000,
    0.38
  )
  const economy = move(
    'economy',
    23 +
      0.21 * roads +
      0.15 * fuel +
      0.2 * safety +
      (literacy - 85) * 1.4 +
      tourists / 780 +
      demand * 0.012 +
      p.bets * 3 -
      (p.tax - 10) * 2.2 -
      blackouts * 0.59 -
      p.crime * 0.14 -
      debt
  )
  const parts = [
    health * 0.17,
    (literacy - 70) * 0.32,
    safety * 0.19,
    mobility * 0.15,
    water * 0.08,
    fuel * 0.06,
    economy * 0.25,
    19 - blackouts * 0.5,
    -p.tax * 1.5,
    -p.crime * 0.1,
    -debt,
  ].map((n) => round(n, 10))
  const target = cap(
    round(
      parts.reduce((a, b) => a + b, 0),
      10
    )
  )
  move('approval', target, 0, 100, 0.45, 10)
  const [, metric, , goal, sign] = petitions[civicRequest(state)]
  const missed =
    honors(state) < petitions.length && state.turns === 1 && (next[metric] - goal) * sign < 0
  if (missed) next.approval = Math.max(0, round(next.approval - 2, 10))
  return {
    missed,
    next,
    net,
    balance,
    income,
    costs,
    services,
    subsidies,
    taxes,
    visitors,
    parts,
    target,
    quality,
    health,
    mobility,
    safety,
  }
}
function policyMonth(s) {
  const f = policyForecast(s)
  const i = civicRequest(s),
    [, k, , goal, sign] = petitions[i]
  s.lastMiss = f.missed ? i : null
  s.lastMedal = null
  if (!(s.medals & (1 << i)) && (f.next[k] - goal) * sign >= 0) {
    s.medals |= 1 << i
    s.lastMedal = i
  }
  if (s.lastMedal !== null || (s.turns ?? 3) === 1) {
    s.petition = (i + 1) % petitions.length
    for (let n = 0; n < petitions.length && s.medals & (1 << s.petition); n++)
      s.petition = (s.petition + 1) % petitions.length
    if (Number.isInteger(s.priority) && !(s.medals & (1 << s.priority))) s.petition = s.priority
    delete s.priority
    s.turns = 3
  } else {
    s.petition = i
    s.turns = (s.turns ?? 3) - 1
  }
  // A short interruption is forgiven. A second missed close suspends funding.
  s.suspended = 0
  s.slips = petitions.map(([, key, , target, direction], j) => {
    if (!(s.medals & (1 << j)) || (f.next[key] - target) * direction >= 0) return 0
    const months = (s.slips?.[j] || 0) + 1
    if (months >= 2) s.suspended |= 1 << j
    return months
  })
  s.balanced = f.net >= 0 && f.balance >= 0
  // Immutable history keeps trial closes independent from the saved game.
  s.readings = [...(s.readings || []).slice(-5), petitions.map(([, k]) => s.metrics[k])]
  s.metrics = f.next
  s.cash = f.balance
  s.month++
  s.unrest = s.metrics.approval < RECALL.floor ? (s.unrest || 0) + 1 : 0
  s.streak =
    s.cash >= 0 && f.net >= 0 && s.metrics.approval >= 70 && activeDistricts(s) >= 5
      ? s.streak + 1
      : 0
  if (s.streak >= 3) s.won = true
}
// The map weathers or brightens with the economy and the public mood.
function showProsperity({ metrics }) {
  const level = (metrics.economy + metrics.approval) / 2
  if (globalThis.cityProsperity === level) return
  globalThis.cityProsperity = level
  // The map only repaints on request. Without this the city kept last month's
  // look until somebody moved the camera.
  if (full) refreshMap()
}
// The city votes the mayor out, then offers one way back: a caretaker budget,
// what is left in the till and just enough goodwill to start again.
function recallMandate(s) {
  s.settings = policyStart().settings
  s.cash = Math.min(s.cash, 15)
  s.metrics.approval = 42
  s.unrest = s.streak = 0
  s.slips = petitions.map(() => 0)
}
// Hold every other slider fixed. Check solvency for the whole request
// window, even if a higher setting would earn the star in the first month.
function districtOffer(state, index) {
  if (!petitions[index]) return null
  const [, metric, key, target, sign] = petitions[index]
  const current = state.settings[key]
  const [, max] = citySettings[key]
  const step = max === 100 ? 5 : 1
  const months =
    state.medals & (1 << index) ? 1 : index === civicRequest(state) ? (state.turns ?? 3) : 3
  const meets = (value) => (value - target) * sign >= 0
  if (current >= max || meets(state.metrics[metric])) return null

  function simulate(amount) {
    const trial = { ...state, settings: { ...state.settings, [key]: amount } }
    return Array.from({ length: months }, () => {
      policyMonth(trial)
      return { value: trial.metrics[metric], cash: trial.cash, slips: trial.slips }
    })
  }
  const baseline = simulate(current)
  if (baseline.some((m) => meets(m.value))) return null
  const protectedStars = state.medals & ~state.suspended
  const unsafe = (m, j) =>
    m.cash < 0 || m.slips.some((n, i) => protectedStars & (1 << i) && n > baseline[j].slips[i])
  let partial = null
  // The cheapest successful setting wins. Otherwise keep the strongest
  // affordable improvement over both today and the unchanged projection.
  for (let amount = (Math.floor(current / step) + 1) * step; amount <= max; amount += step) {
    const trial = simulate(amount)
    if (trial.some(unsafe)) continue
    const first = trial.findIndex((m) => meets(m.value))
    const reaches = first >= 0
    const horizon = reaches ? first + 1 : months
    const metricValue = trial[horizon - 1].value
    if (
      !reaches &&
      ((metricValue - baseline[horizon - 1].value) * sign <= 0 ||
        (metricValue - (partial?.metricValue ?? state.metrics[metric])) * sign <= 0)
    )
      continue
    const balance = trial[0].cash
    const net = Math.round((balance - state.cash) * 10) / 10
    const offer = { key, amount, horizon, metricValue, net, balance, reaches }
    if (reaches) return offer
    partial = offer
  }
  return partial
}

// Future closes use the real model on a copy. No news choices are assumed.
function policyPath(state, settings = state.settings) {
  const trial = { ...state, settings }
  const months = []
  for (let n = 0; n <= 12; n++) {
    if (n) policyMonth(trial)
    months.push({ ...trial.metrics, cash: trial.cash })
  }
  return months
}

// Solid segments are recorded readings. Short dashed segments are projections.
// The annual report instead compares two budgets on the same vertical scale.
function cityPlot(series, { history = null, baseline = [], large = false, lower = false } = {}) {
  const w = large ? 348 : 74,
    h = large ? 66 : 29
  const all = [...series, ...baseline]
  const min = Math.min(...all),
    max = Math.max(...all)
  const range = Math.max(max - min, 1)
  const x = (i) => Math.round(5 + (i * (w - 10)) / (series.length - 1))
  const y = (n) => Math.round(h / 2 - ((n - (min + max) / 2) / range) * (h - 12))
  const point = (values, i) => x(i) + ',' + y(values[i])
  const line = (values, start, end, cls) =>
    '<polyline class="' +
    cls +
    '" points="' +
    values
      .slice(start, end + 1)
      .map((n, i) => point(values, i + start))
      .join(' ') +
    '"/>'
  const dot = (i, cls) =>
    '<circle class="' + cls + '" r="3.5" cx="' + x(i) + '" cy="' + y(series[i]) + '"/>'
  const delta = history ? series[history] - series[0] : series.at(-1) - series[0]
  const tone = !delta ? 'steady' : (lower ? delta < 0 : delta > 0) ? 'improves' : 'declines'
  let body = ''
  if (large) {
    for (const i of [0, 3, 6, 9, 12])
      body += '<path class="plotGrid" d="M' + x(i) + ' 3v' + (h - 6) + '"/>'
    body +=
      '<polygon class="plotFill" points="5,' +
      h +
      ' ' +
      series.map((n, i) => point(series, i)).join(' ') +
      ' ' +
      x(12) +
      ',' +
      h +
      '"/>'
    if (baseline.length) body += line(baseline, 0, 12, 'plotPrior')
  }
  if (history) body += line(series, 0, history, '')
  body += line(series, history ?? 0, series.length - 1, history == null ? '' : 'plotFuture')
  body += dot(history ?? 0, 'plotNow') + dot(series.length - 1, 'plotEnd')
  return (
    '<svg class="cityPlot ' +
    tone +
    '" aria-hidden="true" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    body +
    '</svg>'
  )
}

const governmentKey = 'wayana.government.2'
function loadGovernment() {
  const initial = policyStart()
  try {
    const a = JSON.parse(localStorage.getItem(governmentKey))
    if (
      a &&
      Number.isSafeInteger(a.month) &&
      a.month > 0 &&
      Number.isSafeInteger(a.streak) &&
      Number.isFinite(a.cash) &&
      [a.petition, a.priority, a.lastMiss, a.lastMedal].every(
        (index) =>
          index == null || (Number.isInteger(index) && index >= 0 && index < petitions.length)
      ) &&
      (a.bulletin == null || (Number.isInteger(a.bulletin) && a.bulletin >= -1)) &&
      (a.unrest == null || (Number.isInteger(a.unrest) && a.unrest >= 0)) &&
      (a.turns == null || [1, 2, 3].includes(a.turns)) &&
      Number.isFinite(a.metrics?.approval) &&
      Object.entries(citySettings).every(
        ([k, [lo, hi]]) =>
          Number.isInteger(a.settings[k]) && a.settings[k] >= lo && a.settings[k] <= hi
      ) &&
      Object.keys(initial.metrics).every((k) => Number.isFinite(a.metrics[k]))
    ) {
      if (!Number.isInteger(a.medals)) {
        a.medals = 0
        a.streak = 0
        a.petition = 0
      }
      if (
        !Array.isArray(a.readings) ||
        a.readings.length > Math.min(a.month - 1, 6) ||
        !a.readings.every(
          (row) =>
            Array.isArray(row) &&
            row.length === petitions.length &&
            row.every((n) => Number.isFinite(n) && n >= 0 && n <= 220)
        )
      )
        a.readings = []
      return a
    }
  } catch {}
  return initial
}
function cityCouncil(host, t, action, onWin, s, initialTab = 0) {
  const opening = policyStart().metrics
  let tab = initialTab,
    pace = 0,
    seconds = 0,
    motion = 0,
    language,
    drawer = '',
    request = 0
  const saveCity = () => {
    try {
      localStorage.setItem(governmentKey, JSON.stringify(s))
    } catch {}
  }
  const groups = [
    ['health', 'education', 'police', 'fire'],
    ['transit', 'roads', 'power', 'water', 'fuel'],
    ['tax', 'crime', 'bets', 'border'],
  ]
  const links = {
    health: 'life',
    education: 'literacy',
    police: 'robbery',
    fire: 'response',
    transit: 'commute',
    roads: 'roads',
    power: 'blackouts',
    water: 'water',
    fuel: 'fuel',
    tax: 'approval',
    crime: 'murder',
    bets: 'economy',
    border: 'demand',
  }
  const lower = ['response', 'robbery', 'murder', 'commute', 'blackouts']
  const strings = () => ({
    health: t('Salud', 'Health'),
    education: t('Educación', 'Education'),
    police: t('Policía', 'Police'),
    fire: t('Bomberos', 'Fire service'),
    transit: t('Transporte público', 'Public transit'),
    roads: t('Vialidad', 'Roads'),
    power: t('Electricidad', 'Electricity'),
    water: t('Agua', 'Water'),
    fuel: t('Gasolina', 'Gasoline'),
    tax: t('Impuestos', 'Taxes'),
    crime: t('Tolerar crimen organizado', 'Tolerate organized crime'),
    bets: t('Permitir apuestas', 'Allow betting'),
    border: t('Abrir fronteras', 'Open borders'),
  })
  const metrics = () => ({
    approval: t('Apoyo', 'Approval'),
    economy: t('Economía', 'Economy'),
    tourists: t('Turistas al mes', 'Tourists / mo'),
    demand: t('Nuevos residentes al mes', 'New residents / mo'),
    roads: t('Estado vial', 'Road condition'),
    commute: t('Trayecto medio', 'Commute'),
    life: t('Esperanza de vida', 'Life expectancy'),
    literacy: t('Alfabetización', 'Literacy'),
    robbery: t('Robos', 'Robberies'),
    murder: t('Homicidios', 'Homicides'),
    response: t('Respuesta al fuego', 'Fire response'),
    blackouts: t('Apagones', 'Outages'),
    water: t('Agua continua', 'Reliable water'),
    fuel: t('Gasolina asequible', 'Affordable fuel'),
  })
  const format = (n) =>
    n.toLocaleString(lang === 'es' ? 'es-VE' : 'en-US', { maximumFractionDigits: 1 })
  const money = (n) => (n < 0 ? '−' : '') + '$' + format(Math.abs(n)) + 'M'
  const signed = (n) => (n > 0 ? '+' : '') + money(n)
  function value(k, n) {
    const unit = {
      response: ' min',
      commute: ' min',
      life: t(' años', ' yr'),
      blackouts: t(' h/mes', ' h/mo'),
      literacy: '%',
      water: '%',
      fuel: '%',
      approval: '%',
      economy: '/100',
      roads: '/100',
    }
    return format(n) + (unit[k] || '')
  }
  const comparison = (k, f) => {
    const a = s.metrics[k],
      b = f.next[k],
      good = b > a !== lower.includes(k)
    if (a === b) return value(k, a)
    return (
      '<span>' +
      value(k, a) +
      '</span> → <b class="' +
      (a === b ? '' : good ? 'better' : 'worse') +
      '">' +
      value(k, b) +
      '</b>'
    )
  }
  const svg = (path) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>'
  const art = {
    health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    education: 'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7',
    police: 'M12 2l9 4v5q0 7-9 11-9-4-9-11V6z M8 12l3 3 5-6',
    fire: 'M10 2q2 6-4 10-5 9 6 10 11-1 7-13l-3 4Q17 5 10 2z M12 22q-5-3 0-8 5 6 0 8',
    transit: 'M5 18V6q0-3 7-3t7 3v12H5z M5 12h14M8 15h1m6 0h1M7 18v3m10-3v3',
    roads: 'M3 21L8 3m13 18L16 3M12 4v3m0 4v3m0 4v3',
    power: 'M14 2L4 14h7l-1 8 10-12h-7z',
    water: 'M12 2Q8 9 6 12a7 7 0 1 0 12 0z',
    fuel: 'M3 21h13M5 21V4h9v17M5 10h9m0 3h2q2 0 2 3t3 0V8l-4-4',
    tax: 'M4 20L20 4M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    crime: 'M12 3L2 21h20z M12 10v4m0 3v.5',
    bets: 'M3 3h18v18H3zM7 7h.1M17 7h.1M7 17h.1M17 17h.1M12 12h.1',
    border: 'M2 8h19l-4-4M22 16H3l4 4',
  }
  let selectedPolicy = '',
    lastPath,
    currentOffer = null
  const metricName = (key) => (key === 'cash' ? t('Caja', 'Cash') : metrics()[key])
  const reading = (key, n) => (key === 'cash' ? money(n) : value(key, n))
  const budgetMetric = () => links[selectedPolicy] || 'cash'
  function refreshYear() {
    const metric = budgetMetric()
    const series = lastPath.map((row) => row[metric])
    const year = $('wYear')
    const end = reading(metric, series.at(-1))
    const label = (metric === 'cash' ? t('Caja · ', 'Cash · ') : '') + t('12 meses', '12 months')
    year.setAttribute(
      'aria-label',
      t('Proyección', 'Forecast') + ' · ' + label + ' · ' + metricName(metric) + ' ' + end
    )
    year.innerHTML =
      cityPlot(series, { lower: lower.includes(metric) }) +
      '<span>' +
      label +
      '<b>' +
      end +
      '</b></span>' +
      icon('chevron', 16)
  }
  function annualReport() {
    const before = previous && policyPath(s, previous)
    const focus = budgetMetric()
    const indicators = [...new Set([focus, 'cash', 'approval', petitions[civicRequest(s)][1]])].slice(
      0,
      3
    )
    const legend = before
      ? '<div class="plotLegend"><span>' +
        t('Presupuesto actual', 'Current budget') +
        '</span><span>' +
        t('Anterior', 'Previous') +
        '</span></div>'
      : ''
    return (
      '<div class="yearReport">' +
      legend +
      indicators
        .map((key) => {
          const series = lastPath.map((m) => m[key])
          const baseline = before ? before.map((m) => m[key]) : []
          const now = reading(key, series[0]),
            later = reading(key, series.at(-1))
          const debt = key === 'cash' ? series.findIndex((n, i) => i > 0 && n < 0) : -1
          const note =
            debt > 0
              ? '<small class="debtNotice">' +
                t('Deuda en ', 'Debt in ') +
                t('mes ', 'month ') +
                debt +
                '</small>'
              : ''
          const prior =
            baseline.length && baseline.at(-1) !== series.at(-1)
              ? '<small>' + t('Antes', 'Before') + ' ' + reading(key, baseline.at(-1)) + '</small>'
              : ''
          return (
            '<section data-metric="' +
            key +
            '"><div class="plotHeading"><b>' +
            metricName(key) +
            '</b><span>' +
            now +
            ' → <strong>' +
            later +
            '</strong></span></div>' +
            cityPlot(series, { baseline, large: true, lower: lower.includes(key) }) +
            '<div class="plotDates"><small>' +
            t('Hoy', 'Today') +
            '</small>' +
            note +
            prior +
            '<small>' +
            t('+12 meses', '+12 mo') +
            '</small></div></section>'
          )
        })
        .join('') +
      '<small>' +
      t('Mismo presupuesto, sin nuevas decisiones.', 'Same budget, no new decisions.') +
      '</small></div>'
    )
  }
  function districtTrend(i, compact = false) {
    const [, key, , , direction] = petitions[i]
    const past = (s.readings || []).map((row) => row[i])
    const values = past.concat(lastPath.slice(0, 4).map((row) => row[key]))
    const change = past.length ? s.metrics[key] - past[0] : values.at(-1) - values[0]
    const directionLabel = change === 0 ? '–' : change > 0 ? '↑' : '↓'
    const result = !change ? 'steady' : change * direction > 0 ? 'improves' : 'declines'
    const alt =
      (past.length ? t('Últimos meses', 'Recent months') : t('Proyección', 'Forecast')) +
      ' · ' +
      (change * direction > 0
        ? t('Mejora', 'Improving')
        : !change
          ? t('Sin cambio', 'Steady')
          : t('Empeora', 'Worsening')) +
      ' · ' +
      reading(key, values[0]) +
      ' → ' +
      reading(key, values[past.length || 3])
    return (
      '<span class="districtTrend ' +
      result +
      '" title="' +
      alt +
      '" role="img" aria-label="' +
      alt +
      '">' +
      cityPlot(values, { history: past.length, lower: direction < 0 }) +
      (compact ? '' : '<b aria-hidden="true">' + directionLabel + '</b>') +
      '</span>'
    )
  }
  function districtList() {
    return (
      '<div class="districtOverview"><div class="districtMoney">★ ' +
      activeDistricts(s) +
      '/6 <span>' +
      signed(activeDistricts(s)) +
      t('/mes', '/mo') +
      '</span></div>' +
      '<div class="plotLegend"><span>' +
      t('Historial', 'History') +
      '</span><span>' +
      t('Proyección', 'Forecast') +
      '</span></div></div>' +
      '<div class="districtList">' +
      petitions
        .map(([name, metric, key, goal, sign], i) => {
          const earned = !!(s.medals & (1 << i))
          const priority = i === guidanceDistrict()
          const next = s.priority === i
          const tag = earned
            ? s.slips?.[i]
              ? t('Recuperar', 'Restore')
              : '★'
            : i === civicRequest(s)
              ? t('Ahora', 'Now')
              : next
                ? '✓ ' + t('Siguiente', 'Next')
                : ''
          const task =
            earned || i === civicRequest(s)
              ? t('Ver presupuesto', 'View budget')
              : t('Elegir siguiente', 'Choose next')
          return (
            '<button data-city="neighbour' +
            i +
            '" title="' +
            task +
            '" class="districtLink' +
            (priority ? ' urgent' : '') +
            (next ? ' chosenNext' : '') +
            '">' +
            '<i>' +
            svg(art[key]) +
            '</i><span class="districtName"><strong>' +
            name +
            '</strong>' +
            (tag ? ' <em>' + tag + '</em>' : '') +
            '<small>' +
            metrics()[metric] +
            ' ' +
            format(s.metrics[metric]) +
            ' · ' +
            (sign > 0 ? '≥' : '≤') +
            value(metric, goal) +
            '</small></span>' +
            districtTrend(i) +
            '<span class="srOnly">' +
            task +
            '</span>' +
            icon('chevron', 16) +
            '</button>'
          )
        })
        .join('') +
      '</div>' +
      '<details class="districtHelp"><summary>' +
      t('Cómo ganar estrellas', 'How to earn stars') +
      '</summary><p>' +
      t(
        'Toca un barrio para ponerlo en la fila. Cumple su meta para ganar $1M al mes. Dos fallos seguidos pausan el aporte hasta que te recuperes.',
        'Tap a district to queue it. Reach its goal for $1M a month. Two missed closes pause the grant until service recovers.'
      ) +
      '</p></details>'
    )
  }

  function rows() {
    const labels = strings(),
      out = metrics()
    if (tab === 3)
      return (
        '<div id="wBCV"></div><div class="wTable">' +
        Object.keys(out)
          .map((k) => '<div><span>' + out[k] + '</span><output id="out-' + k + '"></output></div>')
          .join('') +
        '</div><small>' +
        t(
          'Robos y homicidios por cada 100.000 habitantes al mes. Datos simulados.',
          'Robberies and homicides per 100,000 residents per month. Simulated data.'
        ) +
        '</small>'
      )
    return groups[tab]
      .map((k) => {
        const [min, max] = citySettings[k],
          toggle = max === 1
        return (
          '<div class="wRow' +
          (toggle ? ' isToggle' : '') +
          '"><label for="p-' +
          k +
          '"><i>' +
          svg(art[k]) +
          '</i>' +
          labels[k] +
          '</label>' +
          (toggle
            ? '<input type="checkbox" role="switch" ' + (s.settings[k] ? 'checked' : '')
            : '<strong id="val-' +
              k +
              '"></strong><input type="range" min="' +
              min +
              '" max="' +
              max +
              '" step="' +
              (max === 100 ? 5 : 1) +
              '" value="' +
              s.settings[k] +
              '"') +
          ' id="p-' +
          k +
          '" aria-describedby="out-' +
          k +
          '" data-budget="' +
          k +
          '"></div>'
        )
      })
      .join('')
  }
  function forecasts() {
    if (tab === 3) return ''
    const out = metrics()
    return groups[tab]
      .map(
        (k) =>
          `<div class="wEffect"><span>${out[links[k]]} · ${t('+1 mes', '+1 mo')}</span><output id="out-${k}"></output></div>`
      )
      .join('')
  }
  function build() {
    const focused = host.contains(document.activeElement) ? document.activeElement.dataset.city : null
    language = lang
    selectedPolicy = ''
    host.innerHTML =
      '<div class="wBar">' +
      action('govMap', icon('chevron', 18) + t('Mapa', 'Map')) +
      '<strong>' +
      t('Presupuesto', 'Budget') +
      '<span> / ' +
      (visiting === null ? 'Alta Vista' : petitions[visiting][0]) +
      '</span></strong>' +
      action('driveNow', icon('race', 17) + t('Misiones', 'Missions')) +
      action('moreGov', '•••') +
      '</div>' +
      '<div class="wPanel"><div class="wLedger"><div class="wFinance"><div><small id="wMonth"></small><strong id="wCash"></strong></div><div>' +
      (pace ? action('pauseGov', 'Ⅱ ' + pace + '×') : '') +
      action('monthGov', t('+1 mes', '+1 mo') + icon('chevron', 14)) +
      '</div></div>' +
      '<progress max="15" id="wClock" ' +
      (pace ? '' : 'hidden') +
      '></progress></div><div class="wControls">' +
      '<div class="wTabs">' +
      [
        t('Servicios', 'Services'),
        t('Subsidios', 'Utilities'),
        t('Leyes', 'Laws'),
        t('Datos', 'Stats'),
      ]
        .map((v, i) => action('section' + i, v, i === tab ? 'chosen' : ''))
        .join('') +
      '</div>' +
      '<div id="wBalance"></div><div class="wReach"><div class="wForecast"><div class="wLegend"><b>' +
      (tab === 3
        ? t('Hoy → Próximo mes', 'Today → Next month')
        : t('Toca un control', 'Select a control')) +
      '</b></div>' +
      forecasts() +
      '</div><button id="wYear" data-city="yearGov"></button></div><div class="wScroll">' +
      rows() +
      '</div>' +
      '<div class="wFoot">' +
      action('undoGov', t('↶ Deshacer', '↶ Undo')) +
      action('whyGov', t('¿Cómo funciona?', 'How it works')) +
      '</div></div></div>' +
      '<div id="wPin" hidden></div><section class="wPulse"><div id="wGoal"><div id="wStats"></div>' +
      action('districtGov', '') +
      '<details id="wTarget"><summary></summary><div></div></details></div>' +
      '<button id="wAlert" data-city="protectGov" hidden></button><button data-city="requestGov" id="wRequest"></button></section><button id="wVoice" hidden></button><div id="wSheet" hidden></div>'
    host
      .querySelector('[data-city=moreGov]')
      .setAttribute('aria-label', t('Más opciones', 'More options'))
    host.querySelector('[data-city=govMap]').ariaLabel = t('Volver al mapa', 'Back to map')
    host.querySelector('[data-city=monthGov]').ariaLabel = t('Avanzar un mes', 'Advance one month')
    host.querySelector('[data-city=pauseGov]')?.setAttribute('aria-label', t('Pausar', 'Pause'))
    host
      .querySelectorAll('.wTabs button')
      .forEach((button, i) => button.setAttribute('aria-pressed', String(i === tab)))
    if (tab === 3) cityHud.renderRate()
    if (focused) host.querySelector('[data-city="' + focused + '"]')?.focus({ preventScroll: true })
    function previewRow(input) {
      const effect = $('out-' + input.dataset.budget).parentElement
      if (effect.classList.contains('preview')) return
      host.querySelector('.wRow.current')?.classList.remove('current')
      input.closest('.wRow').classList.add('current')
      selectedPolicy = input.dataset.budget
      refreshYear()
      host.querySelector('.wEffect.preview')?.classList.remove('preview')
      effect.classList.add('preview')
    }
    host.querySelector('.wScroll').addEventListener('focusin', (e) => {
      if (e.target.dataset.budget) previewRow(e.target)
    })
    host.oninput = (e) => {
      const k = e.target.dataset.budget
      if (!k) return
      previewRow(e.target)
      if (drag !== k) {
        previous = { ...s.settings }
        drag = k
      }
      s.settings[k] = e.target.type === 'checkbox' ? Number(e.target.checked) : +e.target.value
      draw()
      saveCity()
    }
    host.onchange = () => {
      drag = ''
    }
    draw()
  }
  let previous = null,
    drag = ''
  function outlook(state) {
    const preview = { ...state }
    let horizon = 0
    do {
      policyMonth(preview)
      horizon++
    } while (horizon < (state.turns ?? 3) && preview.lastMedal == null)
    return { preview, horizon, ready: preview.lastMedal != null }
  }
  function choose(state, [, cash, k, delta, side, impact]) {
    if (side) choose(state, ['', 0, side, impact])
    state.cash = Math.round((state.cash + cash) * 10) / 10
    state.metrics[k] = Math.max(
      k === 'commute' ? 10 : k === 'response' ? 3 : k === 'robbery' ? 2 : 0,
      Math.min(k === 'tourists' ? 32000 : 100, Math.round((state.metrics[k] + delta) * 10) / 10)
    )
  }
  let reveal = false,
    atRisk = []
  // Try only the relevant slider. Related budgets and future news can change this result.
  function remedy(state) {
    const [, metric, key] = petitions[civicRequest(state)]
    const [, max] = citySettings[key]
    let prediction
    for (let n = state.settings[key]; n <= max; n += max === 100 ? 5 : 1) {
      prediction = outlook({ ...state, settings: { ...state.settings, [key]: n } })
      if (prediction.ready) return ''
    }
    return (
      strings()[key] +
      t(' al máximo → ', ' at max → ') +
      value(metric, prediction.preview.metrics[metric]) +
      t(' · No basta por sí solo', ' · Not enough on its own')
    )
  }
  function optionPreview(option) {
    const trial = { ...s, metrics: { ...s.metrics } }
    choose(trial, option)
    const { preview, horizon, ready } = outlook(trial)
    const [place, k, , goal, sign] = petitions[civicRequest(s)]
    const projected = { ...trial }
    policyMonth(projected)
    const details =
      honors(s) === 6
        ? ''
        : '<div class="timing"><b>' +
          place +
          ' · ' +
          metrics()[k] +
          ' ' +
          (sign === 1 ? '≥' : '≤') +
          value(k, goal) +
          '</b>' +
          '<span>' +
          t('Ahora', 'Now') +
          '<strong>' +
          value(k, trial.metrics[k]) +
          '</strong></span>' +
          '<span>' +
          t('Al cierre', 'At close') +
          '<strong>' +
          value(k, projected.metrics[k]) +
          (projected.lastMedal === civicRequest(s) ? ' ★' : '') +
          '</strong></span>' +
          (horizon > 1
            ? '<span>' +
              t('En ', 'In ') +
              horizon +
              t(' meses', ' mo') +
              '<strong>' +
              value(k, preview.metrics[k]) +
              (ready ? ' ★' : '') +
              '</strong></span>'
            : '') +
          '</div>' +
          (ready ? '' : remedy(trial))
    return {
      details,
      line:
        '<div class="wConsequence">' +
        t('Caja ', 'Cash ') +
        money(trial.cash) +
        (s.bulletin === -1 && !reveal
          ? ''
          : t(' · Próximo apoyo ', ' · Next approval ') + format(projected.metrics.approval) + '%') +
        t(' · Al cierre ★ ', ' · At close ★ ') +
        activeDistricts(projected) +
        '/6' +
        '</div>',
    }
  }
  const anchors = [
    [1905, -1087],
    [-3112, 2207],
    [-68, -23],
    [1514, -162],
    [6330, -5190],
    [772, -970],
  ]
  let visiting = null
  function visit(i) {
    visiting = i
    const [x, z] = anchors[i]
    host.querySelector('.wBar strong span').textContent = ' / ' + petitions[i][0]
    const small = innerWidth <= 760 && innerHeight > innerWidth
    const gap = host.querySelector('.wPulse').getBoundingClientRect().top
    const top = small ? host.querySelector('.wLedger').getBoundingClientRect().bottom : 70
    const [u, v] = flightPick(
      small ? innerWidth / 2 : host.querySelector('.wPanel').getBoundingClientRect().left / 2,
      (gap + top) / 2
    )
    centerX += x - u
    centerZ += z - v
    refreshMap()
    marker()
  }
  function marker() {
    const pin = $('wPin')
    if (visiting === null || !pin) return
    const [x, y] = flightProject(...anchors[visiting])
    const gap = host.querySelector('.wPulse').getBoundingClientRect().top
    const top = host.querySelector('.wLedger').getBoundingClientRect().bottom
    pin.hidden = y < Math.max(94, top + 30) || y > gap || x < 70 || x > innerWidth - 70
    if (pin.hidden) return
    const awarded = s.medals & ~s.suspended & (1 << visiting)
    const [place, k] = petitions[visiting]
    pin.style.left = x + 'px'
    pin.style.top = y + 'px'
    pin.classList.toggle('earned', !!awarded)
    const v = (awarded ? '★ ' : '') + place + ' · ' + metrics()[k] + ' ' + value(k, s.metrics[k])
    if (pin.textContent !== v) pin.textContent = v
  }
  function urgentDistrict() {
    const urgent = petitions.findIndex((_, j) => s.slips?.[j] === 1)
    return urgent === -1 ? petitions.findIndex((_, j) => s.slips?.[j] > 0) : urgent
  }
  function guidanceDistrict() {
    const urgent = urgentDistrict()
    if (urgent >= 0 && lastPath && s.slips[urgent] > 0) {
      const [, k, , goal, sign] = petitions[urgent]
      if ((lastPath[1][k] - goal) * sign < 0) return urgent
    }
    if (honors(s) === petitions.length) return -1
    return civicRequest(s)
  }

  function guidanceCard() {
    const index = guidanceDistrict()
    const today = petitions[index]
    const key = today?.[2]
    const row = key ? $('p-' + key)?.closest('.wRow') : null
    host.querySelectorAll('.wTabs button').forEach((button, i) => {
      button.classList.toggle('pointsHere', !!key && !!groups[i]?.includes(key))
    })
    host.querySelectorAll('.wRow.activePetition').forEach((el) => {
      if (el !== row) {
        el.classList.remove('activePetition')
        el.querySelector('.wPlan')?.remove()
      }
    })
    currentOffer = null
    if (!row) return
    row.classList.add('activePetition')
    let plan = row.querySelector('.wPlan')
    if (!plan) {
      plan = document.createElement('div')
      plan.className = 'wPlan'
      row.append(plan)
    }
    const [name, metric, , goal, sign] = today
    const horizon = s.medals & (1 << index) ? 1 : (s.turns ?? 3)
    const inTime = lastPath.findIndex(
      (m, n) => n > 0 && n <= horizon && (m[metric] - goal) * sign >= 0
    )
    const months = (n) => n + t(n === 1 ? ' mes' : ' meses', ' mo')
    const dial = (n) => (citySettings[key][1] === 100 ? n + '%' : money(n))
    if (inTime > 0) {
      plan.innerHTML =
        '<b>✓ ' +
        name +
        '</b><span>★ ' +
        value(metric, lastPath[inTime][metric]) +
        ' · ' +
        months(inTime) +
        '</span>'
      return
    }
    currentOffer = districtOffer(s, index)
    if (!currentOffer) {
      const cash = lastPath.slice(1, horizon + 1).some((m) => m.cash < 0)
      plan.innerHTML =
        '<b>' +
        name +
        '</b><span>' +
        (cash
          ? t('Revisa la caja', 'Check cash')
          : t('Meta ', 'Goal ') + (sign > 0 ? '≥' : '≤') + value(metric, goal)) +
        '</span>'
      return
    }
    const { amount, reaches, metricValue, net, horizon: by } = currentOffer
    const outcome = (reaches ? '★ ' : '') + value(metric, metricValue) + ' · ' + months(by)
    const hint = t('Usar ', 'Set ') + dial(amount)
    plan.innerHTML =
      '<div><b>' +
      name +
      ' · ' +
      outcome +
      '</b><small>' +
      t('Saldo mensual ', 'Monthly net ') +
      signed(net) +
      '</small></div>' +
      action('offerGov', hint)
    plan
      .querySelector('button')
      .setAttribute('aria-label', strings()[key] + ' · ' + hint + ' · ' + outcome)
  }

  function draw() {
    lastPath = policyPath(s)
    refreshYear()
    const f = policyForecast(s)
    $('wClock').value = seconds
    $('wMonth').textContent = t('Mes ', 'Month ') + s.month
    $('wCash').innerHTML =
      money(s.cash) +
      ' <span class="' +
      (f.net < 0 ? 'minus' : 'plus') +
      '">' +
      signed(f.net) +
      t('/mes', '/mo') +
      '</span>'
    $('wBalance').textContent =
      t('Ingresos ', 'Income ') +
      money(f.income) +
      t('  −  Gastos ', '  −  Costs ') +
      money(f.costs) +
      t('  ·  Cierre ', '  ·  Close ') +
      money(f.balance)
    $('wBalance').hidden = tab !== 3 && f.balance >= 0
    const count = activeDistricts(s),
      i = civicRequest(s),
      [place, k, , goal, sign] = petitions[i]
    const projected = { ...s }
    policyMonth(projected)
    const change = (now, next) => (now === next ? String(now) : now + ' → ' + next)
    $('wStats').innerHTML =
      icon('Approval', 20) + '<output>' + comparison('approval', f) + '</output>'
    $('wStats').title = metrics().approval
    $('wStats').querySelector('output').ariaLabel = metrics().approval + ' ' + $('wStats').textContent
    const districts = host.querySelector('[data-city=districtGov]')
    districts.textContent = '★ ' + change(count, activeDistricts(projected)) + '/6'
    districts.title = t('Barrios activos', 'Active districts')
    districts.ariaLabel = districts.title + ' ' + districts.textContent
    const target = $('wTarget')
    target.querySelector('summary').textContent = s.won
      ? t('✓ Ganaste', '✓ You won')
      : t('Reelección ', 'Re-election ') + change(s.streak, projected.streak) + '/3'
    const status = (ok, label) =>
      '<span class="' + (ok ? 'wOk' : 'wNeed') + '">' + (ok ? '✓ ' : '○ ') + label + '</span>'
    target.querySelector('div').innerHTML =
      t('3 meses seguidos', '3 months in a row') +
      '<br>' +
      status(f.next.approval >= 70, t('Apoyo ≥70%', 'Approval ≥70%')) +
      ' · ' +
      status(f.net >= 0 && f.balance >= 0, t('Sin deuda ni déficit', 'No debt or deficit')) +
      ' · ' +
      status(activeDistricts(projected) >= 5, t('5 barrios', '5 districts'))
    const done = honors(s) === petitions.length
    const reward = s.lastMedal != null ? petitions[s.lastMedal] : null
    const req = $('wRequest')
    const risk = urgentDistrict()
    const alerts = $('wAlert')
    alerts.hidden = risk < 0 && !s.unrest
    alerts.dataset.city = s.unrest ? 'whyGov' : 'protectGov'
    if (s.unrest)
      alerts.textContent =
        t('Recogen firmas para revocarte · ', 'Signatures for your recall · ') +
        s.unrest +
        '/' +
        RECALL.months +
        t(' · Apoyo ≥30%', ' · Approval ≥30%')
    else if (risk >= 0) {
      const [district, metric, , n, dir] = petitions[risk]
      alerts.textContent =
        district +
        ' · ' +
        (projected.slips[risk] === 0
          ? t('★ a salvo al cierre', '★ safe at close')
          : s.slips[risk] === 1
            ? t('Pierdes ★ al cierre', 'Lose ★ at close')
            : t('Recupera ★', 'Restore ★')) +
        ' · ' +
        metrics()[metric] +
        ' ' +
        (dir > 0 ? '≥' : '≤') +
        value(metric, n) +
        ' →'
    }
    const { preview, horizon, ready } = outlook(s)
    const missed = s.lastMiss != null ? petitions[s.lastMiss] : null
    const update = missed
      ? missed[0] +
        ' · ' +
        value(missed[1], s.metrics[missed[1]]) +
        t(' · Plazo vencido · −2 de apoyo', ' · Missed · −2 approval')
      : reward
        ? '★ ' + reward[0] + t(' · +$1M/mes', ' · +$1M/mo')
        : ''
    const months = (n) => n + t(n === 1 ? ' mes' : ' meses', ' mo')
    req.innerHTML =
      (update ? '<b class="wUpdate">' + update + '</b>' : '') +
      (done
        ? t('Ver datos de la ciudad →', 'View city stats →')
        : portrait(i % 4) +
          '<span><b>' +
          place +
          ' · ' +
          months(s.turns ?? 3) +
          '</b><br>' +
          metrics()[k] +
          ' ' +
          format(s.metrics[k]) +
          ' · ' +
          (sign > 0 ? '≥' : '≤') +
          value(k, goal) +
          (ready ? ' ✓' : '') +
          '</span>' +
          (s.readings?.length ? districtTrend(i, true) : '') +
          icon('chevron', 17))
    req.title = done
      ? t('Datos', 'Stats')
      : strings()[petitions[i][2]] +
        ' · ' +
        t('Proyección ', 'Forecast ') +
        value(k, preview.metrics[k])
    req.classList.toggle('ready', !done && ready)
    marker()
    guidanceCard()
    for (const k of tab === 3 ? Object.keys(s.metrics) : groups[tab]) {
      $('out-' + k).innerHTML = comparison(tab === 3 ? k : links[k], f)
      if (tab === 3 || citySettings[k][1] === 1) continue
      const [min, max] = citySettings[k],
        v = s.settings[k]
      const label = max === 10 ? money(v) : v + '%'
      $('val-' + k).textContent = label
      $('p-' + k).setAttribute('aria-valuetext', label)
      $('p-' + k).style.setProperty('--pct', ((v - min) / (max - min)) * 100 + '%')
    }
    for (const [index, [district, , key, limit, dir]] of petitions.entries()) {
      const row = $('p-' + key)?.closest('.wRow')
      if (!row || !(s.medals & (1 << index))) continue
      let hint = row.querySelector('.wRisk')
      if (!hint) {
        hint = document.createElement('div')
        hint.className = 'wRisk'
        row.append(hint)
      }
      const misses = projected.slips[index]
      hint.classList.toggle('unsafe', misses > 0)
      const status =
        misses === 0
          ? s.suspended & (1 << index)
            ? t('Recuperas ★', 'Regain ★')
            : t('Mantienes ★', 'Keep ★')
          : misses === 1
            ? t('★ en riesgo · 1 mes de margen', '★ at risk · 1 month left')
            : misses === 2
              ? t('Pierdes ★ al cerrar', 'Lose ★ at close')
              : t('★ en pausa', '★ paused')
      hint.hidden = misses === 0 && !(s.suspended & (1 << index))
      hint.textContent =
        district + ' · ' + status + ' · ' + (dir > 0 ? '≥' : '≤') + value(petitions[index][1], limit)
    }
    host.querySelector('[data-city=undoGov]').disabled = !previous
    globalThis.transitLevel = s.settings.transit === 0 ? 0 : s.settings.transit < 6 ? 1 : 2
    showProsperity(s)
  }
  function show(mode) {
    drawer = mode
    const panel = $('wSheet')
    panel.hidden = !mode
    if (!mode) {
      panel.replaceChildren()
      return
    }
    const f = policyForecast(s)
    let title = '',
      body = ''
    if (mode === 'warning') {
      title = t('Vas a perder una estrella', 'A star is about to lapse')
      const next = { ...s }
      policyMonth(next)
      body =
        '<p>' +
        t(
          'Segundo mes sin cumplir la meta. Si cierras así, pierdes la estrella y su aporte hasta que el servicio se recupere.',
          'Second month below target. If you close now, the star and its grant pause until service recovers.'
        ) +
        '</p>' +
        atRisk
          .map((i) => {
            const [place, metric, , goal, sign] = petitions[i]
            return action(
              'neighbour' + i,
              place +
                ' · ' +
                metrics()[metric] +
                ' ' +
                value(metric, next.metrics[metric]) +
                ' · ' +
                t('Meta ', 'Goal ') +
                (sign === 1 ? '≥' : '≤') +
                value(metric, goal) +
                '<br>' +
                t('Ajustar presupuesto →', 'Adjust budget →')
            )
          })
          .join('') +
        (!s.extension && s.cash >= 4
          ? action(
              'extendGov',
              t(
                'Usar reserva · $4M por un mes de gracia (una sola vez)',
                'Use reserves · $4M for one extra month (once per term)'
              )
            )
          : '') +
        action(
          'acceptGov',
          t('Cerrar igual · ', 'Close anyway · ') +
            '★ ' +
            activeDistricts(s) +
            ' → ' +
            activeDistricts(next)
        )
    } else if (mode === 'districts') {
      title = t('Barrios de Guayana', 'Guayana districts')
      body = districtList()
    } else if (mode === 'year') {
      title = t('Proyección · 12 meses', '12-month forecast')
      body = annualReport()
    } else if (mode === 'news') {
      const [headline, story, ...options] = bulletin()
      title = headline
      const previews = options.map(optionPreview)
      const same = previews[0].details === previews[1].details && previews[0].details
      body =
        '<div class="wStory"><small>' +
        t('EN VIVO · MES ', 'LIVE · MONTH ') +
        s.month +
        '</small><h3>' +
        story +
        '</h3>' +
        t('Caja ', 'Cash ') +
        money(s.cash) +
        '　' +
        t('Apoyo ', 'Approval ') +
        format(s.metrics.approval) +
        '%</div>' +
        action(
          'forecastGov',
          reveal ? t('Ocultar proyección', 'Hide forecast') : t('Ver proyección', 'View forecast')
        ) +
        options
          .map(([name, cost, k, delta, side, impact], i) =>
            action(
              'vote' + i,
              name +
                '<br><small>' +
                signed(cost) +
                ' · ' +
                metrics()[k] +
                ' ' +
                (delta > 0 ? '+' : '') +
                value(k, delta) +
                (side
                  ? '<br>' + metrics()[side] + ' ' + (impact > 0 ? '+' : '') + value(side, impact)
                  : '') +
                '</small>' +
                (reveal ? previews[i].line + (same ? '' : previews[i].details) : '')
            )
          )
          .join('') +
        (same && reveal
          ? '<div class="sharedOutlook">' +
            t('Con ambas opciones', 'With either choice') +
            same +
            '</div>'
          : '')
    } else if (mode === 'recall') {
      const yes = Math.round(100 - s.metrics.approval * 0.9)
      title = t('¡Te revocaron!', 'You were recalled!')
      body =
        '<div class="wStory"><small>' +
        t('REFERENDO REVOCATORIO · MES ', 'RECALL VOTE · MONTH ') +
        s.month +
        '</small><h3>' +
        t(
          'Tres meses con menos de 30% de apoyo. Puerto Ordaz hizo la cola y votó.',
          'Three months below 30% approval. Puerto Ordaz queued up and voted.'
        ) +
        '</h3><div class="wBallot" style="--yes:' +
        yes +
        '%"><b>' +
        t('Que se vaya', 'Out') +
        ' ' +
        yes +
        '%</b><b>' +
        (100 - yes) +
        '%</b></div></div>' +
        action('returnGov', t('Volver con otro presupuesto', 'Return with a new budget'), 'confirm') +
        action('confirmGov', t('Empezar otra gestión', 'Start a new term'))
    } else if (mode === 'victory') {
      title = t('¡Puerto Ordaz te reeligió!', 'Puerto Ordaz re-elected you!')
      const bestKey = governmentKey + '.best'
      let record
      try {
        record = Math.min(s.month - 1, Number(localStorage.getItem(bestKey)) || Infinity)
        localStorage.setItem(bestKey, String(record))
      } catch {}
      body =
        '<div class="wHeadline"><small>' +
        t('RESULTADOS AL CIERRE DEL MES ', 'RESULTS AT THE END OF MONTH ') +
        (s.month - 1) +
        '</small><h2>' +
        t('¡Guayana se arregló!', 'Guayana bounces back!') +
        '</h2>' +
        petitions
          .flatMap(([name, metric, , goal, sign, , , es, en], i) =>
            s.medals & (1 << i)
              ? [
                  '<p><b>' +
                    name +
                    '</b> · ' +
                    metrics()[metric] +
                    ' ' +
                    value(metric, opening[metric]) +
                    ' → ' +
                    value(metric, s.metrics[metric]) +
                    '<br>' +
                    (s.slips?.[i]
                      ? (s.slips[i] === 1
                          ? t(
                              '★ Activa · Se pierde si fallas el próximo mes',
                              '★ Active · Expires on another miss next month'
                            )
                          : t('☆ En pausa', '☆ Paused')) +
                        t(' · Meta ', ' · Goal ') +
                        (sign > 0 ? '≥' : '≤') +
                        value(metric, goal)
                      : t(es, en)) +
                    '</p>',
                ]
              : []
          )
          .join('') +
        '</div>' +
        '<h2>' +
        format(s.metrics.approval) +
        '% · ' +
        money(s.cash) +
        '</h2><p>' +
        t(
          'Tres meses de apoyo sin déficit. Barrios activos',
          'Three months of support with a balanced budget. Active districts'
        ) +
        ' · ' +
        activeDistricts(s) +
        '/6</p>' +
        petitions
          .map(([place], i) => (s.medals & ~s.suspended & (1 << i) ? '★ ' : '○ ') + place)
          .join(' · ') +
        '<p>' +
        (record
          ? t('Récord personal · ', 'Personal best · ') + record + t(' meses', ' months')
          : '') +
        '</p>' +
        action('closeGov', t('Seguir gobernando', 'Keep governing')) +
        action('resetGov', t('Intentar otro mandato', 'Try another term'))
    } else if (mode === 'more') {
      title = t('Alcaldía', 'City hall')
      body =
        action(
          'autoGov',
          pace
            ? t('Pausar meses automáticos', 'Pause automatic months')
            : t('Meses automáticos · 15 s', 'Automatic months · 15 s')
        ) +
        action('fastGov', t('Meses rápidos · 5 s', 'Fast months · 5 s')) +
        action('langGov', lang === 'es' ? 'English' : 'Español') +
        action('buildMode', t('Modo aparte · Construir', 'Separate mode · Build')) +
        action('resetGov', t('Reiniciar gobierno', 'Restart term'))
    } else if (mode === 'reset') {
      title = t('¿Reiniciar el gobierno?', 'Restart city hall?')
      body =
        '<p>' +
        t('Se borrará esta partida de gobierno.', 'This city hall save will be cleared.') +
        '</p>' +
        action('confirmGov', t('Reiniciar', 'Restart'))
    } else {
      title = t('Cómo cambia la ciudad', 'How the city changes')
      const parts = [
        t('Salud', 'Health'),
        t('Educación', 'Education'),
        t('Seguridad', 'Safety'),
        t('Movilidad', 'Mobility'),
        t('Agua', 'Water'),
        t('Gasolina', 'Fuel'),
        t('Economía', 'Economy'),
        t('Electricidad', 'Power'),
        t('Impuestos', 'Taxes'),
        t('Crimen', 'Crime'),
        t('Deuda', 'Debt'),
      ]
      body =
        '<p>' +
        t(
          'Mantén cinco estrellas vecinales activas. Cada barrio aporta $1M mensual, hasta $6M. Dos cierres sin mantener la meta suspenden la estrella y el aporte hasta recuperarla. Si se vence una petición, pierdes dos puntos de apoyo y la petición volverá. Para ganar, mantén 70% de apoyo, ingresos iguales o superiores a gastos y caja sin deuda tres meses seguidos.',
          'Keep five district stars active. Each district adds $1M a month, up to $6M. Two missed closes suspend its star and grant until service recovers. Missed requests cost two approval points and return later. Keep approval at 70% or higher with no monthly loss and no debt for three consecutive months.'
        ) +
        '</p>' +
        '<p>' +
        t(
          'Ajusta el gasto. Toca +1 mes para aplicar la proyección. En ••• puedes activar meses automáticos.',
          'Adjust spending and tap +1 mo to apply the forecast. Use ••• to enable automatic months.'
        ) +
        '</p><b>' +
        t('Apoyo a largo plazo', 'Long-term approval') +
        ' · ' +
        format(f.target) +
        '%</b><div class="wParts">' +
        parts
          .map(
            (name, i) =>
              '<span>' +
              name +
              ' <b>' +
              (f.parts[i] > 0 ? '+' : '') +
              format(f.parts[i]) +
              '</b></span>'
          )
          .join('') +
        '</div><p>' +
        t(
          'El apoyo recorre el 45% de la diferencia cada mes. Mejor salud, calles y seguridad atraen visitantes. Abrir fronteras aumenta la demanda de vivienda y la presión sobre el transporte.',
          'Approval moves 45% toward the target each month. Better health, roads and safety attract visitors. Open borders raise demand for housing and transit.'
        ) +
        '</p><p>' +
        t(
          'Subvencionar gasolina ayuda al bolsillo, pero suma tráfico. La deuda deteriora los servicios. El gasto en subsidios es de ',
          'Fuel subsidies improve affordability but increase traffic. Debt weakens services. Total subsidies cost '
        ) +
        money(f.subsidies) +
        t(' al mes.', ' per month.') +
        '</p><small>' +
        t(
          'Simulación ficticia. Las cifras no son datos reales de Puerto Ordaz.',
          'Fictional model. These figures are not real Puerto Ordaz statistics.'
        ) +
        '</small><p id="wAdvice"></p>' +
        (document.documentElement.dataset.scenarios === 'local'
          ? action('tutorGov', t('Consultar a Ollama', 'Ask Ollama'))
          : '<a href="https://github.com/InojosaCS/wayana/blob/main/docs/alcaldia.md" target="_blank" rel="noopener">' +
            t('Ver las fórmulas ↗', 'See formulas ↗') +
            '</a>')
    }
    panel.dataset.view = mode
    panel.innerHTML =
      '<div role="dialog" aria-modal="true" aria-labelledby="sheetHeading"><div class="wLegend">' +
      (mode === 'news'
        ? action('newsMap', icon('chevron', 17) + t('Mapa', 'Map'))
        : mode === 'recall'
          ? ''
          : action('closeGov', icon('chevron', 17) + t('Volver', 'Back'))) +
      '<b id="sheetHeading">' +
      title +
      '</b></div>' +
      body +
      '</div>'
  }
  async function tutor() {
    const node = $('wAdvice'),
      id = ++request
    node.textContent = t('Consultando…', 'Asking…')
    const f = policyForecast(s)
    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          month: s.month,
          net: f.net,
          settings: s.settings,
          scores: s.metrics,
          next: f.next,
        }),
        signal: AbortSignal.timeout(60000),
      })
      if (!response.ok) throw Error()
      const data = await response.json()
      if (id === request) node.textContent = data.text
    } catch {
      node.textContent = t(
        'Abre Ollama y descarga qwen2.5:1.5b.',
        'Open Ollama and download qwen2.5:1.5b.'
      )
    }
  }
  function debate() {
    const critical = urgentDistrict()
    const [name, metric, , target, sign] = petitions[critical >= 0 ? critical : civicRequest(s)]
    const service =
      activeDistricts(s) === 6
        ? ['roads', 1, 15]
        : [metric, sign, Math.max(1, Math.ceil((target - s.metrics[metric]) * sign) + 4)]
    const [k, direction, size] = service
    return [
      t('Último debate · Plaza del Hierro', 'Final debate · Plaza del Hierro'),
      activeDistricts(s) === 6
        ? t(
            'Los seis barrios te apoyan. ¿Contratas una cuadrilla para arreglar las vías o cierras calles para una jornada vecinal?',
            'All six districts back you. Hire a crew for street repairs or close roads for volunteers?'
          )
        : name +
          t(
            ' pide una solución antes de votar. ¿Pagas una cuadrilla o apoyas la jornada vecinal con desvíos de tráfico?',
            ' wants action before voting. Hire a crew or redirect traffic for a volunteer drive?'
          ),
      [t('Contratar una cuadrilla', 'Hire a crew'), -12, k, direction * size, 'approval', 2],
      [
        t('Organizar una jornada vecinal', 'Organize volunteers'),
        -2,
        k,
        direction * Math.ceil(size / 2),
        'commute' === k ? 'roads' : 'commute',
        k === 'commute' ? -6 : 3,
      ],
    ]
  }
  function bulletin() {
    const events = cityEvents()
    return s.bulletin === -1 ? debate() : events[s.bulletin % events.length]
  }
  // One neighbour writes after each close. Tapping the message opens the budget
  // that caused it.
  function deliver() {
    const note = $('wVoice')
    const { from, place, pleased, text } = neighbourMessage(s)
    note.dataset.city = 'voice' + from
    note.className = pleased ? 'pleased' : ''
    note.innerHTML = portrait(from % 4) + '<span><b>' + place + '</b>' + text + '</span>'
    const pulse = host.querySelector('.wPulse').getBoundingClientRect()
    note.style.left = pulse.left + 'px'
    note.style.bottom = innerHeight - pulse.top + 12 + 'px'
    note.hidden = false
    note.getAnimations().forEach((a) => a.cancel())
    note.animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none', offset: 0.05 },
        { opacity: 1, transform: 'none', offset: 0.94 },
        { opacity: 0, transform: 'none' },
      ],
      { duration: 6500 }
    ).onfinish = () => (note.hidden = true)
  }
  function closeMonth(confirmed = false) {
    if (!confirmed && !s.won && s.slips?.includes(1)) {
      const next = { ...s }
      policyMonth(next)
      atRisk = petitions.flatMap((_, i) => (next.slips[i] === 2 ? [i] : []))
      if (atRisk.length) {
        seconds = 0
        draw()
        chime([440, 330])
        return show('warning')
      }
    }
    const before = s.won
    policyMonth(s)
    seconds = 0
    previous = null
    drag = ''
    draw()
    saveCity()
    if (s.unrest >= RECALL.months) {
      chime([330, 262, 196])
      return show('recall')
    }
    deliver()
    // A bad month for electricity shows in the whole city for a moment.
    if (s.metrics.blackouts >= 15) scene3d.aerial.outage()
    if (s.lastMedal != null) {
      visit(s.lastMedal)
      $('wRequest').animate([{ background: '#ffce35' }, { background: '#afffd6' }], {
        duration: 1150,
      })
    }
    if (!before && s.won) {
      chime([523, 659, 784])
      show('victory')
    } else if (!s.won && ((s.streak === 2 && !s.debated) || s.month % 4 === 3)) {
      reveal = false
      s.bulletin = s.streak === 2 && !s.debated ? -1 : Math.floor(s.month / 4) % cityEvents().length
      saveCity()
      chime([392, 523])
      show('news')
    } else if (s.lastMedal != null) chime([494, 659])
  }
  function openDistrict(i, stats = false) {
    const key = petitions[i][2]
    tab = stats ? 3 : groups.findIndex((g) => g.includes(key))
    build()
    const el = $('p-' + key)
    if (!el) return
    visit(i)
    el.focus({ preventScroll: true })
    el.closest('.wRow').scrollIntoView({ block: 'nearest' })
  }
  function act(id) {
    if (drawer === 'warning' && (id === 'acceptGov' || id === 'extendGov')) {
      if (id === 'extendGov' && !s.extension && s.cash >= 4) {
        s.extension = true
        s.cash = Math.round((s.cash - 4) * 10) / 10
        for (const i of atRisk) s.slips[i] = 0
      }
      show('')
      closeMonth(true)
      return true
    }
    if (drawer === 'recall' && id !== 'confirmGov') {
      if (id !== 'returnGov') return true
      recallMandate(s)
      previous = null
      tab = 0
      drawer = ''
      saveCity()
      build()
      return true
    }
    if (id.startsWith('voice')) {
      if (!drawer) openDistrict(+id.slice(5))
      return true
    }
    if (drawer === 'news') {
      if (id === 'forecastGov') {
        reveal = !reveal
        show('news')
        return true
      }
      if (!/^vote[01]$/.test(id)) return true
      const event = bulletin()
      if (s.bulletin === -1) s.debated = true
      choose(s, event[2 + Number(id.slice(-1))])
      delete s.bulletin
      saveCity()
      show('')
      draw()
      chime([440, 660])
      return true
    }
    if (id === 'yearGov') {
      show('year')
      host.querySelector('[data-city=closeGov]').focus({ preventScroll: true })
      return true
    }
    if (id === 'offerGov') {
      if (!currentOffer) return true
      const { key, amount } = currentOffer
      const input = $('p-' + key)
      previous = { ...s.settings }
      drag = ''
      input.value = amount
      s.settings[key] = amount
      input.focus({ preventScroll: true })
      draw()
      saveCity()
      chime([523, 659])
      return true
    }
    if (id === 'districtGov') {
      show('districts')
      return true
    }
    if (id.startsWith('neighbour') && drawer === 'warning') {
      pace = 0
    }
    if (id.startsWith('neighbour')) {
      const j = +id.slice(9)
      if (!(s.medals & (1 << j)) && j !== civicRequest(s)) {
        s.priority = j
        saveCity()
        show('districts')
        host.querySelector('[data-city="neighbour' + j + '"]').focus()
        return true
      }
      show('')
    }
    if (id === 'requestGov' || id === 'protectGov' || id.startsWith('neighbour')) {
      const i = id.startsWith('neighbour')
        ? +id.slice(9)
        : id === 'protectGov'
          ? urgentDistrict()
          : civicRequest(s)
      if (i < 0) return true
      openDistrict(i, id === 'requestGov' && honors(s) === petitions.length)
    } else if (id.startsWith('section')) {
      tab = +id.slice(7)
      drag = ''
      build()
    } else if (id === 'pauseGov' || id === 'autoGov' || id === 'fastGov') {
      pace = id === 'fastGov' ? 3 : id === 'autoGov' && !pace ? 1 : 0
      seconds = 0
      drawer = ''
      build()
    } else if (id === 'monthGov') closeMonth()
    else if (id === 'undoGov' && previous) {
      const row = selectedPolicy
      s.settings = previous
      previous = null
      drag = ''
      saveCity()
      build()
      const control = $('p-' + row)
      if (control) {
        control.focus({ preventScroll: true })
        control.closest('.wRow').scrollIntoView({ block: 'nearest' })
      }
    } else if (id === 'whyGov') show('why')
    else if (id === 'moreGov') show('more')
    else if (id === 'closeGov') {
      const year = drawer === 'year'
      show('')
      if (year) $('wYear').focus({ preventScroll: true })
    } else if (id === 'resetGov') show('reset')
    else if (id === 'tutorGov') tutor()
    else if (id === 'confirmGov') {
      visiting = null
      centerX = -182
      centerZ = -177
      refreshMap()
      s = policyStart()
      tab = 0
      pace = 0
      seconds = 0
      previous = null
      drag = ''
      drawer = ''
      saveCity()
      build()
    } else if (id === 'langGov') {
      changeLanguage()
      drawer = ''
      build()
    } else return false
    return true
  }
  function tick(dt) {
    if (language !== lang) {
      build()
      if (drawer) show(drawer)
    }
    if (visiting != null) marker()
    if (drawer || !pace) return
    motion += dt
    seconds += dt * pace
    if (motion >= 0.1) {
      globalThis.cityFlowTime = (globalThis.cityFlowTime || 0) + motion
      motion = 0
      refreshMap()
    }
    if (seconds >= 15) closeMonth()
    $('wClock').value = seconds
  }
  build()
  if (s.unrest >= RECALL.months) show('recall')
  else if (s.bulletin != null) show('news')
  return { act, tick, state: () => s, won: () => false }
}
