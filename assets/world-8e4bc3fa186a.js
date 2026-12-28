// All four cases are open together. Deltas are percentage points in the
// order used by the controls, the preview and the election summary.
const sectors = ['Healthcare', 'Transport', 'Economy', 'Public services']
const sectorIcons = ['Healthcare', 'Transit', 'Jobs', 'Power']
const issueSites = [4, 8, 2, 6]
const safetyLine = 50
const challenges = [
  { title: 'Lights out', funds: 12, start: [30, 32, 33, 27] },
  { title: 'Market slowdown', funds: 11, start: [29, 34, 25, 29] },
  { title: 'Transport strike', funds: 10, start: [30, 26, 33, 31] },
]
const cityCases = [
  {
    title: 'No night shift',
    place: 'Hospital Uyapar',
    message: 'A line of patients waits outside emergency care. Who will see them tonight?',
    plans: [
      {
        name: 'Pay for extra shifts',
        cost: 2,
        change: [19, 0, 2, 0],
        support: 3,
        report: 'The emergency room stays open overnight.',
      },
      {
        name: 'Reopen the surgical ward',
        cost: 4,
        change: [28, 0, 4, 0],
        support: 9,
        report: 'Local nurses return and the surgical backlog starts to clear.',
      },
    ],
  },
  {
    title: 'Stranded commuters',
    place: 'Terminal de pasajeros',
    message:
      'Drivers are protesting a shortage of spare parts. The last bus leaves before the factory shift ends.',
    plans: [
      {
        name: 'Reschedule the last buses',
        cost: 2,
        change: [0, 18, 4, 0],
        support: 3,
        report: 'Shift workers catch the last bus home.',
      },
      {
        name: 'Repair the bus fleet',
        cost: 4,
        change: [0, 27, 8, 0],
        support: 7,
        report: 'Mechanics get paid and three more routes reopen.',
      },
    ],
  },
  {
    title: 'Shutters down',
    place: 'Mercado de Unare',
    message: 'Vendors cannot cover the rent. Empty stalls mean fewer customers for the whole market.',
    plans: [
      {
        name: 'Cut rent and pool deliveries',
        cost: 2,
        change: [0, 3, 14, 0],
        support: 3,
        report: 'Vendors share a truck and keep their stalls.',
      },
      {
        name: 'Renovate the market',
        cost: 4,
        change: [0, 0, 22, 5],
        support: 8,
        report: 'New stalls open with running water and reliable power.',
      },
    ],
  },
  {
    title: 'No power, no water',
    place: 'Los Olivos',
    message: 'A transformer failed. The pumps stopped and families are carrying water upstairs.',
    plans: [
      {
        name: 'Rent generators for the pumps',
        cost: 2,
        change: [3, 0, 0, 19],
        support: 3,
        report: 'Water is flowing again, including at the clinic.',
      },
      {
        name: 'Rebuild the substation',
        cost: 4,
        change: [7, 0, 0, 28],
        support: 8,
        report: 'The pumps and vaccine refrigerators have backup power.',
      },
    ],
  },
]
const campaignPlans = [
  {
    name: 'Hold a public assembly',
    cost: 0,
    reach: 6,
    risk: 0,
    report: 'Residents put their demands on the record.',
  },
  {
    name: 'Run a local radio campaign',
    cost: 1,
    reach: 12,
    risk: 0,
    report: 'Your plan reaches voters across the city.',
  },
  {
    name: 'Take the contractor’s money',
    cost: -2,
    reach: 15,
    risk: 25,
    report: 'The donation leaked. Both rivals demand an audit.',
  },
]

;
const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n))
const weakest = (state) => state.s.indexOf(Math.min(...state.s))
const stableCity = (state) => state.s.every((value) => value >= safetyLine)
const wins = (state) => stableCity(state) && elected(state)
const safeCount = (state) => state.s.filter((value) => value >= safetyLine).length
const initial = (stage = 0) => {
  const state = {
    stage,
    plans: [-1, -1, -1, -1],
    campaign: -1,
    visited: false,
    started: false,
    done: false,
    log: [],
  }
  return tally(state)
}

// The selected plans are the sole ledger. Recomputing from that ledger also
// makes replacing a proposal and restoring a save exact, including refunds.
function tally(state) {
  const challenge = challenges[state.stage]
  state.s = challenge.start.slice()
  state.money = challenge.funds
  state.support = 49
  for (const [i, j] of state.plans.entries()) {
    if (j < 0) continue
    const plan = cityCases[i].plans[j]
    state.money -= plan.cost
    state.support += plan.support
    state.s = state.s.map((v, k) => clamp(v + plan.change[k]))
  }
  // Completing the night shift improves health once per term.
  if (state.uyapar === true) state.s[0] = clamp(state.s[0] + 10)
  if (state.feria === true) state.s[2] = clamp(state.s[2] + 10)
  const campaign = campaignPlans[state.campaign]
  state.money -= campaign?.cost || 0
  state.pol = {
    reach: (campaign?.reach || 0) + (state.visited ? 6 : 0),
    risk: campaign?.risk || 0,
    mariela: 0,
    rafael: 0,
  }
  return state
}
function validReceipt(entry) {
  if (!entry || !Number.isInteger(entry.category) || !Number.isInteger(entry.index)) return false
  const { category, index, change, shift, risk, price, money } = entry
  return (
    category >= 0 &&
    category <= 5 &&
    (category === 5 ? index === 0 : index >= -1 && index <= (category === 4 ? 2 : 1)) &&
    Array.isArray(change) &&
    change.length === 4 &&
    [...change, shift, risk, price, money].every(Number.isSafeInteger)
  )
}
function restoreMandate(raw) {
  if (
    !raw ||
    !Number.isInteger(raw.stage) ||
    !challenges[raw.stage] ||
    !Array.isArray(raw.plans) ||
    raw.plans.length !== 4 ||
    !raw.plans.every((v) => [-1, 0, 1].includes(v)) ||
    ![-1, 0, 1, 2].includes(raw.campaign) ||
    ![raw.visited, raw.done].every((v) => typeof v === 'boolean') ||
    !Array.isArray(raw.log) ||
    raw.log.length > 40 ||
    !raw.log.every(validReceipt)
  )
    return initial()
  // Reopen automatic time-outs with their original plans. Keep a deliberate
  // vote final. Old saves used a positive deadline to mean "started".
  if (raw.started === undefined) {
    if (!Number.isSafeInteger(raw.deadline) || raw.deadline < 0 || typeof raw.expired !== 'boolean')
      return initial()
    raw.started = raw.deadline > 0 || raw.done
    if (raw.expired) raw.done = false
    delete raw.deadline
    delete raw.expired
  }
  if (typeof raw.started !== 'boolean' || (raw.done && !raw.started)) return initial()
  const state = tally(raw)
  return state.money < 0 ? initial() : state
}
// Prior worker and HTTP builds expect [power,water,health,transit,jobs,approval].
// The utilities programme covers both power and water throughout this term.
function ballot(state) {
  const [health, transport, economy, utilities] = state.s
  const [h, t, e, u] = state.plans.map((n) => n + 1)
  return {
    s: [utilities, utilities, health, transport, economy, state.support],
    pol: { ...state.pol },
    built: [u, u, h, t, e],
  }
}

function previewPlan(state, category, index) {
  const electoral = category === 4,
    visit = category === 5
  const choices = electoral ? campaignPlans : cityCases[category]?.plans
  if (
    !Number.isInteger(category) ||
    !Number.isInteger(index) ||
    state.done ||
    (visit ? state.visited || index !== 0 : !choices || (index !== -1 && !choices[index]))
  )
    return null
  const current = electoral ? state.campaign : state.plans[category]
  if (!visit && current === index) return null
  const next = { ...state, plans: state.plans.slice() }
  if (visit) next.visited = true
  else if (electoral) next.campaign = index
  else next.plans[category] = index
  tally(next)
  const before = shares(state),
    after = shares(next)
  return {
    next,
    price: state.money - next.money,
    affordable: next.money >= 0,
    change: next.s.map((v, i) => v - state.s[i]),
    votes: after,
    shift: after[0] - before[0],
    risk: next.pol.risk - state.pol.risk,
  }
}
// An election has four services, two proposals each and two low-risk
// campaign choices. Compare their final budgets, including mission awards.
// A free visit can break a tie if no change to the plans alone suffices.
function nextCityPlan(state, visit = false) {
  if (!state.started || state.done || wins(state)) return null
  const current = [...state.plans, state.campaign]
  let goal = []
  let changes = Infinity
  for (let mask = 0; mask < 2 ** state.plans.length; mask++) {
    const plans = state.plans.map((_, i) => (mask >> i) & 1)
    for (const campaign of [-1, 0, 1]) {
      const choices = [...plans, campaign]
      const edits = choices.reduce((n, id, i) => n + (id !== current[i]), 0)
      if (edits > changes) continue
      const candidate = tally({ ...state, plans, campaign, visited: state.visited || visit })
      if (candidate.money < 0 || !wins(candidate)) continue
      if (edits < changes) goal = []
      changes = edits
      goal.push(choices)
    }
  }
  if (!goal.length) return visit || state.visited ? null : nextCityPlan(state, true)
  if (!changes) return { category: 5, index: 0, target: 4, preview: previewPlan(state, 5, 0) }
  // Only show moves that reduce the remaining edits. This also prevents
  // suggesting a swap that the next hint would undo.
  const options = []
  for (const choices of goal) {
    for (const [category, index] of choices.entries()) {
      if (
        current[category] === index ||
        options.some((p) => p.category === category && p.index === index)
      )
        continue
      const preview = previewPlan(state, category, index)
      if (preview?.affordable) options.push({ category, index, preview })
    }
  }
  const pending = state.s
    .map((_, i) => i)
    .filter((i) => state.s[i] < safetyLine)
    .sort((a, b) => state.s[a] - state.s[b])
  // First look for an affordable direct repair. Another service can
  // sometimes help if the area is already funded.
  for (const target of pending) {
    const upgrade =
      options.find((p) => p.category === target && p.preview.next.s[target] >= safetyLine) ||
      options.find((p) => p.preview.next.s[target] >= safetyLine) ||
      options.find((p) => p.category === target && p.preview.change[target] > 0) ||
      options.find((p) => p.preview.change[target] > 0)
    if (upgrade) return { ...upgrade, target }
  }
  // When money is locked into another plan, expose a cheaper substitute.
  const keepsServices = (p) =>
    state.s.every((n, i) => n < safetyLine || p.preview.next.s[i] >= safetyLine)
  const swap =
    options.find((p) => p.preview.price < 0 && keepsServices(p)) ||
    options.find((p) => p.preview.price < 0)
  const votes =
    options.find((p) => wins(p.preview.next)) ||
    options.find((p) => p.preview.shift > 0 && keepsServices(p))
  const step = pending.length ? swap : votes || swap
  return { ...(step || options[0]), target: pending[0] ?? 4 }
}

function commitPlan(state, category, index) {
  if (!state.started || state.done) return false
  const preview = previewPlan(state, category, index)
  if (!preview?.affordable) return false
  const { next, price, change, shift, risk } = preview
  const entry = { category, index, price, change, shift, risk, money: next.money }
  next.log = [entry, ...state.log.slice(0, 39)]
  Object.assign(state, next)
  return true
}

;
const icons = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16" stroke-width="2.6"/>',
  hall: '<path fill="#79c8fa" d="M3 9h18L12 3Z"/><path d="M5 9v10m5-10v10m4-10v10m5-10v10"/><path fill="#fff" d="M2 19h20v3H2z"/><path d="M12 3V1h4"/>',
  star: '<path fill="#ffcc32" d="m12 1 3.3 6.9L23 9l-5.6 5.4 1.4 7.6-6.8-3.6L5.2 22l1.4-7.6L1 9l7.7-1.1Z"/>',
  ballot:
    '<path fill="#bda8ff" d="M2 13h20v9H2zM2 13l3-5h14l3 5"/><path fill="white" d="M6 11V2h12v9"/><path d="m9 6 2 2 4-4M8 17h8"/>',
  homes: '<path fill="#7ce1b3" d="m3 10 9-8 9 8v11H3z"/><path d="M1 11 12 1l11 10M9 21v-8h6v8"/>',
  race: '<path d="M4 22V3"/><path fill="white" d="M4 4c6-5 11 3 17-1v11c-6 4-11-4-17 1Z"/><path fill="currentColor" stroke="none" d="M4 4q3-2 6-1v5.5q3 0 5 1V4q4 1 6-1v5.5q-3 2-6 1V15l-5-1V8.5q-3-1-6 1Z"/>',
  chevron: '<path d="m9 5 7 7-7 7" stroke-width="2.7"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h.7M3 12h.7M3 19h.7" stroke-width="2.8"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m5 12 2-4 5-1 4 5h4m-8-4-2 6 5 3 1 5m-6-8-2 5-4 2"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17m8-14v17"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  alert:
    '<path d="M9.6 4a2.8 2.8 0 0 1 4.8 0l8 14a2 2 0 0 1-2 3H3.6a2 2 0 0 1-2-3z" fill="#ffce50"/><path d="M12 9v4m0 4h.01"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  location: '<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>',
  Power:
    '<path fill="#ffca28" d="M14 1 3 14h8l-1 9 11-14h-8Z"/><path stroke="#fff6a6" stroke-width="1.3" d="M11 8 8 12"/>',
  Water:
    '<path fill="#33baff" d="M12 1C10 5 4 11 4 15a8 8 0 0 0 16 0c0-4-6-10-8-14Z"/><path stroke="white" d="M8 14q-1 3 2 4"/>',
  Healthcare:
    '<path fill="#ff6363" d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z"/><path stroke="#ffd6cf" d="M10 5v4"/>',
  Transit:
    '<rect x="3" y="2" width="18" height="19" rx="4" fill="#b097fc"/><path d="M6 21v1m12-1v1M6 17h1m10 0h1"/><rect x="6" y="6" width="12" height="7" rx="1" fill="#edfbff" stroke-width="1.5"/>',
  Jobs: '<path d="M8 7V5q0-2 2-2h4q2 0 2 2v2" fill="none"/><rect x="1.5" y="7" width="21" height="14" rx="3" fill="#42d398"/><path d="M2 11q10 5 20 0" fill="none"/><path fill="#ffcf32" d="M10 12h4v4h-4z"/>',
  Budget:
    '<g fill="#ffb323"><path d="M2 8v9c0 4 14 4 14 0V8"/><path d="M2 12c0 4 14 4 14 0" fill="none"/><ellipse cx="9" cy="8" rx="7" ry="3.5" fill="#ffdf57"/><circle cx="16" cy="15" r="6.7" fill="#ffda40"/><path d="M16 12v6" stroke="#b57508"/></g>',
  Population:
    '<circle cx="6" cy="9" r="3.5" fill="#99ddff"/><path d="M1 19v-2a5 5 0 0 1 11 0v2Z" fill="#62b1fc"/><path d="M7 21v-3a7.5 6 0 0 1 15 0v3Z" fill="#4ea6fc"/><circle cx="14.5" cy="7.5" r="4.6" fill="#86d8ff"/>',
  Approval:
    '<path d="M12 22C-9 9 5-3 12 6 19-3 33 9 12 22Z" fill="#ff5b68"/><path d="M5 10q0-3 3-3" stroke="#ffd4d4" fill="none"/>',
  sound:
    '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  settings:
    '<path d="M10 2h4l.7 2.7 2 .9 2.6-1.1 2.2 3.4-2 2.2v3.7l2 2.2-2.2 3.4-2.6-1-2 .9L14 22h-4l-.7-2.7-2-.9-2.6 1-2.2-3.4 2-2.2v-3.7l-2-2.2 2.2-3.4 2.6 1.1 2-.9Z"/><circle cx="12" cy="12" r="3.5"/>',
  goal: '<path fill="#ffc43a" d="M2 5h20q0 8-10 8T2 5Z"/><path fill="#ffda39" d="M6 3h12q0 13-6 13T6 3Z"/><path d="M12 16v4m-5 1h10"/><path d="M9 6v3" stroke="#ffffce"/>',
  book: '<rect x="4" y="4" width="16" height="18" rx="2" fill="#69b5fc"/><path fill="#fff" d="M7 7h10v12H7z" stroke="none"/><path d="M9 11h6m-6 4h4" stroke-width="1.5"/><rect x="8" y="2" width="8" height="5" rx="2" fill="#ffcc35"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  reset:
    '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  chart: '<path d="M4 19v-5m7 5V5m7 14v-9" stroke-width="4"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  flag: '<rect x="1" y="4" width="22" height="16" fill="#ffce23" stroke="none"/><path d="M1 12h22" stroke="#10479a" stroke-width="5.5"/><path d="M1 17.4h22" stroke="#ed3744" stroke-width="5.3"/><path d="M6 13.6Q12 8 18 13.6" stroke="white" stroke-dasharray=".15 1.65" stroke-width="1.1"/><rect x="1" y="4" width="22" height="16" rx="1" stroke-width="1.3"/>',
}
const icon = (key, size = 24) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`

;
const $ = (id) => document.getElementById(id),
  TAU = Math.PI * 2,
  hyp = Math.hypot,
  { sin, cos, atan2 } = Math
const sites = [
  ['Plaza del Hierro', -68, -23, 'Alta Vista'],
  ['Orinokia Mall', -1350, 437, 'Alta Vista'],
  ['Mercado de Unare', -3112, 2207, 'Unare'],
  ['CTE Cachamay', 3685, -1850, 'Cachamay'],
  ['Hospital Uyapar', -645, 1260, 'Alta Vista Sur'],
  ['Aeropuerto PZO', -3259, 1058, 'Unare'],
  ['Plaza Los Olivos', 1733, 1441, 'Los Olivos'],
  ['Parque Cachamay', 3650, -1470, 'Cachamay'],
  ['Terminal de pasajeros', -1890, 887, 'Unare'],
  ['Puente Caroní', 4280, -2695, 'Caroní'],
  ['El Guamo', -5737, 2346, 'district'],
  ['Plaza Monumental CVG', -805, 352, 'Alta Vista'],
  ['Salto La Llovizna', 5640, -1540, 'La Llovizna'],
  ['C.C. La Churuata', 762, 1090, 'Villa Asia'],
  ['Colegio Loyola Gumilla', 2028, -423, 'Los Saltos'],
  ['C.C. Costa América', 772, -970, 'Chilemex'],
  ['UCAB Guayana', 2033, -117, 'Los Saltos'],
  ['Centro Ítalo Venezolano', 2273, 1546, 'Los Olivos'],
]
const grid = new Map(),
  tile = 160
function bounds(p) {
  let a = 1e6,
    b = a,
    c = -a,
    d = c
  for (let j = 0; j < p.length; j += 2) {
    a = Math.min(a, p[j])
    b = Math.min(b, p[j + 1])
    c = Math.max(c, p[j])
    d = Math.max(d, p[j + 1])
  }
  return [a, b, c, d]
}
function index(item, p, kind, pad = 0) {
  const [a, b, c, d] = bounds(p)
  item.b = [a, b, c, d]
  for (let x = Math.floor((a - pad) / tile); x <= Math.floor((c + pad) / tile); x++)
    for (let y = Math.floor((b - pad) / tile); y <= Math.floor((d + pad) / tile); y++) {
      let k = x * 10000 + y
      if (!grid.has(k)) grid.set(k, [[], [], [], []])
      grid.get(k)[kind].push(item)
    }
}
// Index local pickup lanes for driving and parking without feeding them
// to the city traffic generator. The campus batch paints the pavement.
for (const lane of [
  [-728.133, -373.662, -708.371, -380.765, -667.449, -266.894],
  [-681.315, -305.478, -654.965, -314.948],
])
  index(['', 6.4, 0, lane], lane, 0, 8)
city.roads.forEach((r) => index(r, r[3], 0, r[1] / 2 + 5))
// The automatic footprint layer classified the aluminum Christmas tree as a
// house. The Ferrominera grandstand also has open space under its roof.
// Keep source indices stable but use each object's custom collider.
const treeFootprint = city.blocks.find((b) => b[2][0] === 531.7 && b[2][1] === -273.3)
// Open paths at the CVG monument and the metal tree have no building roof.
// Keep these records in the source inventory and out of the solid-wall grid.
const openPlazaObjects = new Set([treeFootprint, city.blocks[48], city.blocks[49], city.blocks[50]])
// Set back the mapped front of the Calle B outbuilding to the curb.
// Apply before indexing so the rendered facade and collisions stay aligned.
const calleBFront = city.blocks.find((b) => b[2][0] === 1421.4 && b[2][1] === -241.8)
if (calleBFront) {
  calleBFront[2] = [
    1424.1, -242.6, 1429.8, -244.4, 1430.4, -239.6, 1428.4, -237.9, 1425.8, -237.3, 1424.1, -242.6,
  ]
}
city.blocks.forEach((b) => {
  if (openPlazaObjects.has(b) || b === city.blocks[0]) b.b = bounds(b[2])
  else index(b, b[2], 1, 1)
})
city.areas.forEach((a) => index(a, a[1], 2))
city.water.forEach((w) => index(w, w[0], 3))
function cell(x, z) {
  return grid.get(Math.floor(x / tile) * 10000 + Math.floor(z / tile)) || [[], [], [], []]
}
function near(x, z, r) {
  if (r > 3400) return [city.roads, city.blocks, city.areas, city.water]
  let sets = [new Set(), new Set(), new Set(), new Set()]
  for (let i = Math.floor((x - r) / tile); i <= Math.floor((x + r) / tile); i++)
    for (let j = Math.floor((z - r) / tile); j <= Math.floor((z + r) / tile); j++) {
      let data = grid.get(i * 10000 + j)
      if (data) data.forEach((list, k) => list.forEach((a) => sets[k].add(a)))
    }
  return sets.map((s) => Array.from(s))
}
function inside(x, z, p) {
  let hit = false
  for (let j = 0, k = p.length - 2; j < p.length; k = j, j += 2) {
    if (
      p[j + 1] > z != p[k + 1] > z &&
      x < ((p[k] - p[j]) * (z - p[j + 1])) / (p[k + 1] - p[j + 1]) + p[j]
    )
      hit = !hit
  }
  return hit
}
function touches(x, z, b, r = 0) {
  return x >= b[0] - r && z >= b[1] - r && x <= b[2] + r && z <= b[3] + r
}
// The campaign covers a subset of the survey. Keep city.bounds and the
// collision grid intact so older comparison cameras can still be rendered.
// Rings are oriented with the playable side to the left in (east, south).
// The western shoulder retains the shops and clubs around Curagua. The
// south edge follows the north side of Santa Rosa and Mini Fincas.
// Keep the two bridge viewpoints and La Llovizna on this side of the
// Caroní. Neither bridge extends the campaign onto the San Félix bank.
const playPerimeter = [
  -4460, -800, -2770, -2110, -2140, -3430, -370, -5050, 1120, -5400, 2150, -4890, 2460, -3430, 3320,
  -3030, 4610, -3110, 5170, -2770, 7060, -2620, 7330, -980, 6740, -280, 4150, 1520, 2700, 2860, 1100,
  3710, -935, 3760, -2640, 3680, -3550, 3680, -3970, 3910, -4950, 3910, -6340, 3100, -6270, 2190,
  -5590, 1720, -5300, 1430, -4630, 300,
]
const playBounds = bounds(playPerimeter)
function inPlayArea(x, z) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    touches(x, z, playBounds) &&
    inside(x, z, playPerimeter)
  )
}

// A continuous push against the edge should emit only one occasional toast.
let nextEdgeNotice = 0
function stepBlocked(x, z, radius) {
  if (inPlayArea(x, z)) return obstructed(x, z, radius)
  const now = Date.now()
  if (now >= nextEdgeNotice) {
    nextEdgeNotice = now + 3500
    notice('Edge of the playable area')
  }
  return true
}

function roadAt(x, z, roads = cell(x, z)[0], min = 0, requireName = false) {
  let best = { d: Infinity, w: 0, name: '' }
  for (let [name, w, bridge, p, direction] of roads) {
    if (w < min || (requireName && !name)) continue
    for (let j = 2; j < p.length; j += 2) {
      let u = p[j - 2],
        v = p[j - 1],
        dx = p[j] - u,
        dz = p[j + 1] - v,
        t = clamp(((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      u += dx * t
      v += dz * t
      let d = (u - x) ** 2 + (v - z) ** 2
      if (d < best.d)
        best = {
          d,
          w,
          name,
          x: u,
          z: v,
          a: atan2(dx, -dz) + (direction === -1 ? Math.PI : 0),
          bridge,
        }
    }
  }
  best.d = Math.sqrt(best.d)
  return best
}
// Use the two mapped spans directly. Heights are a visual estimate from
// the riverbank, shared by rendering, movement and the trailing camera.
const caroniDecks = city.roads
  .filter(([name, , bridge]) => bridge && name === 'Puente Caroní')
  .map(([, , , [x, z, u, v]]) => {
    const len = hyp(u - x, v - z)
    return { x: (x + u) / 2, z: (z + v) / 2, len, dx: (u - x) / len, dz: (v - z) / len }
  })
function deckProfile(t, len) {
  const k = clamp((len / 2 - Math.abs(t)) / 150, 0, 1)
  return 0.055 + 9.25 * k * k * (3 - 2 * k)
}
function bridgeRise(x, z, onFoot = false) {
  if (x < 4204 || x > 4290 || z < -3216 || z > -2684) return 0
  for (const span of caroniDecks) {
    const u = x - span.x,
      v = z - span.z
    const lateral = Math.abs(u * span.dz - v * span.dx)
    if (lateral > 7.4) continue
    const t = u * span.dx + v * span.dz
    if (Math.abs(t) <= span.len / 2 + 0.001)
      return deckProfile(t, span.len) + (onFoot && lateral > 5.22 ? 0.17 : 0)
  }
  return 0
}
// Local +Z points toward the rear axle. Use the change in road height
// between the two axles for the vehicle and its contact shadow.
function bridgePitch(x, z, yaw) {
  const dx = sin(yaw),
    dz = cos(yaw)
  return Math.atan((bridgeRise(x - dx, z - dz) - bridgeRise(x + dx, z + dz)) / 2)
}
function roadHeight(x, z) {
  return bridgeRise(x, z) || loyolaRise(x, z)
}
// A covered courtyard inside the mapped roof. Keep vehicles outside.
function iberoPassage(x, z, r) {
  if (r > 0.65) return false
  const a = x + 602,
    b = z + 268.1
  const u = Math.abs(a * cos(0.345) - b * sin(0.345)),
    v = a * sin(0.345) + b * cos(0.345)
  if (Math.abs(u - 5) < 0.625 + r && Math.abs(v + 17) < 3.4 + r) return false
  return (u < 2.78 - r && v > -25.9 + r) || (u < 7.98 - r && v < -7.2 - r && v > -25.9 + r)
}
function blocked(x, z, r = 0) {
  let [a, b, , w] = cell(x, z)
  if (x < city.bounds[0] || z < city.bounds[1] || x > city.bounds[2] || z > city.bounds[3])
    return true
  if (
    w.some(
      (w) => touches(x, z, w.b) && inside(x, z, w[0]) && !w.slice(1).some((p) => inside(x, z, p))
    )
  ) {
    let rd = roadAt(x, z, a)
    if (rd.d > rd.w * 0.6) return true
  }
  return b.some(
    (b) =>
      touches(x, z, b.b, r) &&
      !(b === city.blocks[25652] && iberoPassage(x, z, r)) &&
      (inside(x, z, b[2]) ||
        (r &&
          (inside(x + r, z, b[2]) ||
            inside(x - r, z, b[2]) ||
            inside(x, z + r, b[2]) ||
            inside(x, z - r, b[2]))))
  )
}
// Intersect the shoulder camera arm with the mapped walls. Query at most
// four grid cells. A continuous distance avoids steps as the player turns.
// The extra length catches shop canopies extending past the footprint.
function walkingRadius(p, sx, sz) {
  const reach = 5.12,
    gallery = 2.88,
    span = reach + gallery
  const x = p.x,
    z = p.z,
    endX = x - sx * span,
    endZ = z - sz * span
  const left = Math.min(x, endX),
    right = Math.max(x, endX)
  const top = Math.min(z, endZ),
    bottom = Math.max(z, endZ)
  let radius = reach
  for (let i = Math.floor(left / tile); i <= Math.floor(right / tile); i++) {
    for (let j = Math.floor(top / tile); j <= Math.floor(bottom / tile); j++) {
      const entry = grid.get(i * 10000 + j)
      if (!entry) continue
      for (const block of entry[1]) {
        const bounds = block.b
        if (bounds[0] > right || bounds[2] < left || bounds[1] > bottom || bounds[3] < top) continue
        const site = facadeSites.get(block)
        const clearance =
          site === 38 || site === 39 ? gallery : site && shopArcades.has(site) ? 1.62 : 1.1
        const ring = block[2]
        for (let k = 2; k < ring.length; k += 2) {
          const ax = ring[k - 2] - x,
            az = ring[k - 1] - z
          const dx = ring[k] - ring[k - 2],
            dz = ring[k + 1] - ring[k - 1]
          const det = sz * dx - sx * dz
          if (Math.abs(det) < 1e-8) continue
          const distance = (ax * dz - az * dx) / det
          if (distance < 0 || distance >= radius + clearance) continue
          const along = (az * sx - ax * sz) / det
          if (along >= 0 && along <= 1) radius = Math.max(0.55, distance - clearance)
        }
      }
    }
  }
  return radius
}
const player = { x: -65, z: -24, a: 1.23 },
  car = { x: -61, z: -27.95, a: 1.23 },
  keys = {}
let hoodView = false
let eyeLevel = false,
  viewPitch = 0
let driving = false,
  speed = 0,
  walkTime = 0,
  viewYaw = 0,
  destination = 0,
  road = '',
  at = 0,
  dist = 0,
  moving = false,
  scene3d = null,
  full = false,
  zoomLevel = 0.062,
  centerX = -900,
  centerZ = -900
let customPoint = null
function waypoint() {
  if (destination === -3) return [null, target().x, target().z]
  if (destination === -2 && customPoint) return customPoint
  return destination === -1 ? [null, car.x, car.z] : sites[destination] || sites[0]
}
const target = () => (driving ? car : player)
function nearest(x, z) {
  let id = 0,
    min = Infinity
  sites.forEach((s, i) => {
    let d = hyp(x - s[1], z - s[2])
    if (d < min) {
      min = d
      id = i
    }
  })
  return id
}
function stop() {
  speed = 0
  moving = false
  for (let k in keys) delete keys[k]
}
function drive() {
  hoodView = false
  if (driving) {
    for (let a of [car.a - 1.57, car.a + 1.57, car.a + 3.14, car.a]) {
      let x = car.x + sin(a) * 2.6,
        z = car.z - cos(a) * 2.6
      if (inPlayArea(x, z) && !obstructed(x, z, 0.25)) {
        Object.assign(player, { x, z, a: car.a })
        driving = false
        break
      }
    }
  } else if (hyp(player.x - car.x, player.z - car.z) < 6) driving = true
  else {
    destination = -1
    notice('Your car is marked on the map. Press R to call it.')
  }
  stop()
  viewYaw = 0
  updateHud()
}
// The same area policy applies to both the requested location and a
// snapped parking position. Survey checks can pass the full map instead.
function arrivalRoad(x, z, allowed = inPlayArea) {
  if (!allowed(x, z)) return null
  // The UCAB campus drives are mapped as 4.8 m service roads. Rejecting
  // them would leave a visitor at the perimeter, up to 300 m from the courts.
  const minWidth =
    touches(x, z, grounds.ucab.bounds, 4) &&
    (inside(x, z, grounds.ucab.outline) || hyp(x - 1911, z - 93) <= 4)
      ? 4.8
      : 5.4
  const roads = near(x, z, 1250)[0]
  const r = roadAt(x, z, roads, minWidth)
  if (!isFinite(r.d) || r.d > 1250) return null
  if (allowed(r.x, r.z) && !obstructed(r.x, r.z, 1)) return r
  // For a gate or a building crossing a road, walk out along the road in both directions.
  for (let offset = 3; offset < 90; offset += 3) {
    for (const sign of [-1, 1]) {
      const probe = roadAt(
        r.x + offset * sign * sin(r.a),
        r.z - offset * sign * cos(r.a),
        roads,
        minWidth
      )
      if (probe.d < 5 && allowed(probe.x, probe.z) && !obstructed(probe.x, probe.z, 1)) return probe
    }
  }
  // At the boundary a closer road can be on the other side of the
  // industrial estate. Find the next legal approach in the same query.
  if (!allowed(r.x, r.z)) {
    let closest = null
    for (const segment of roads) {
      if (segment[1] < minWidth) continue
      const candidate = roadAt(x, z, [segment])
      if (
        candidate.d <= 1250 &&
        (!closest || candidate.d < closest.d) &&
        allowed(candidate.x, candidate.z) &&
        !obstructed(candidate.x, candidate.z, 1)
      )
        closest = candidate
    }
    return closest
  }
  return null
}
function relocate(x, z, arrive = false) {
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  let r = arrivalRoad(x, z)
  if (!r) return notice('No road nearby')
  if (!arrive && r.d > 5) {
    // Off-road recovery when called from a park or the riverbank.
    let found = false
    for (let a = 0; a < TAU; a += 0.4) {
      let u = x + 3.2 * sin(a),
        v = z + 3.2 * cos(a)
      if (inPlayArea(u, v) && !obstructed(u, v, 1)) {
        r.x = u
        r.z = v
        r.a = player.a
        found = true
        break
      }
    }
    if (!found) return notice('Move to an open spot to call your car.')
  }
  Object.assign(car, { x: r.x, z: r.z, a: r.a })
  if (arrive) {
    Object.assign(player, car)
    driving = true
    showMap(false)
  }
  stop()
  viewYaw = 0
  updateHud()
}
function obstructed(x, z, radius) {
  return (
    blocked(x, z, radius) ||
    loyolaBarrier(x, z, radius) ||
    navidadBarrier(x, z, radius) ||
    villaBarrier(x, z, radius) ||
    recreationBarrier(x, z, radius) ||
    facilitiesBarrier(x, z, radius) ||
    campusBarrier(x, z, radius) ||
    streetBarrier(x, z, radius) ||
    groundsBlock(x, z, radius) ||
    parkedAt(x, z, radius)
  )
}
function tick(dt) {
  const p = target(),
    k = keys,
    forward = Number(!!(k.KeyW || k.ArrowUp)) - Number(!!(k.KeyS || k.ArrowDown)),
    steer = Number(!!(k.KeyD || k.ArrowRight)) - Number(!!(k.KeyA || k.ArrowLeft))
  let dirt = false
  if (driving) {
    let r = roadAt(p.x, p.z)
    dirt = r.d > r.w * 0.6 || r.w < 4
    speed += dt * forward * (forward * speed < 0 ? 22 : 10)
    speed =
      Math.sign(speed) *
      Math.max(
        0,
        Math.abs(speed) -
          dt * (k.Space ? 32 : dirt && Math.abs(speed) > 21 ? 14 : forward ? 0.35 : 3.6)
      )
    speed = clamp(speed, -9, 39)
    p.a +=
      (steer * dt * Math.sign(speed) * Math.min(Math.abs(speed) * 0.38, 1.95)) /
      (1 + Math.abs(speed) * 0.038)
  } else {
    p.a += steer * dt * 2.45
    speed = forward * (k.ShiftLeft || k.ShiftRight ? 7.6 : 3.6)
  }
  moving = !!speed
  if (moving) {
    let dx = sin(p.a) * speed * dt,
      dz = -cos(p.a) * speed * dt,
      r = driving ? 0.99 : 0.27
    if (!stepBlocked(p.x + dx, p.z + dz, r)) {
      p.x += dx
      p.z += dz
      walkTime += Math.abs(speed) * dt
    } else if (!driving && !stepBlocked(p.x + dx, p.z, r)) p.x += dx
    else if (!driving && !stepBlocked(p.x, p.z + dz, r)) p.z += dz
    else if (driving && parkedAt(p.x + dx, p.z + dz, r)) {
      // Glance along parked cars, or rebound gently on a square hit.
      if (typeof elapsed !== 'undefined') streetLife.impact(elapsed, 0.18)
      if (Math.abs(dx) > Math.abs(dz) * 0.25 && !stepBlocked(p.x + dx, p.z, r)) p.x += dx
      else if (Math.abs(dz) > Math.abs(dx) * 0.25 && !stepBlocked(p.x, p.z + dz, r)) p.z += dz
      else speed = -Math.sign(speed) * clamp(Math.abs(speed) * 0.3, 1.7, 4)
    } else speed = 0
  }
  if ((forward || steer) && !drag) viewYaw *= Math.exp(-dt * 6)
}
function path(c, p) {
  c.moveTo(p[0], p[1])
  for (let j = 2; j < p.length; j += 2) c.lineTo(p[j], p[j + 1])
}
function paint(c, items, s, real = false) {
  let [roads, blocks, areas, water] = items
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (let [k, p] of real
    ? [...areas].sort((a, b) => Number(a[0] === 3) - Number(b[0] === 3))
    : areas) {
    if (!real && s < 0.3 && k > 2) continue
    c.fillStyle = (
      real
        ? ['', '#709149', '#568545', '#656569', '#a49f89', '#b1ac91']
        : ['', '#b0e1b6', '#87cda9', '#dfe2e6', '#e1e1de', '#f1efeb']
    )[k]
    c.beginPath()
    path(c, p)
    c.fill()
  }
  if (real) {
    pave(c)
    commercialPaving(c, blocks)
  }
  c.fillStyle = real ? '#218aa0' : '#8ecdfb'
  for (let w of water) {
    c.beginPath()
    for (let p of w) path(c, p)
    c.fill('evenodd')
  }
  if (!real && s > 0.24) {
    c.fillStyle = '#c9c5bf'
    c.beginPath()
    for (let b of blocks) path(c, b[2])
    c.fill('evenodd')
  }
  for (let pass = real ? 0 : 1; pass < 2; pass++) {
    for (let [n, w, b, p] of roads) {
      if (real && b && n === 'Puente Caroní') continue
      if (!real && ((s < 0.045 && w < 7) || (s < 0.14 && w < 5) || (s < 0.35 && w < 4))) continue

      c.beginPath()
      path(c, p)
      if (pass === 0) {
        c.strokeStyle = n === 'Autopista Guayana' && !b ? '#8d8b53' : '#b9b4a3'
        c.lineWidth = w + 2.9
      }
      if (pass === 1) {
        c.strokeStyle = real
          ? w < 4
            ? '#ded1b6'
            : '#484949'
          : w >= 9
            ? '#ffce76'
            : w >= 7
              ? '#fff'
              : '#fbfbfb'
        c.lineWidth = Math.max(w, (w >= 9 ? 2.4 : 1) / s)
      }

      c.stroke()
    }
  }
  c.setLineDash([])
}
const metric = (d) => (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m')
function drawRadar(canvas, x, z, s) {
  let c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  c.resetTransform()
  c.fillStyle = '#edf0ec'
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w / 2, h / 2)
  c.rotate(-target().a)
  c.scale(s, s)
  c.translate(-x, -z)
  paint(c, near(x, z, hyp(w, h) / 2 / s), s)
  // Show the same boundary on the street radar, behind the waypoint.
  c.beginPath()
  path(c, playPerimeter)
  c.closePath()
  c.lineWidth = 1.5 / s
  c.strokeStyle = '#193b60aa'
  c.stroke()
  const [, gx, gz] = waypoint()
  if (destination !== -3) {
    c.strokeStyle = '#3172cf'
    c.lineWidth = 2.8 / s
    c.setLineDash([7 / s, 6 / s])
    c.beginPath()
    c.moveTo(target().x, target().z)
    c.lineTo(gx, gz)
    c.stroke()
    c.setLineDash([])
    c.fillStyle = '#e04544'
    c.strokeStyle = '#fff'
    c.lineWidth = 2 / s
    c.beginPath()
    c.arc(gx, gz, 7 / s, 0, TAU)
    c.fill()
    c.stroke()
  }
  if (!driving) {
    c.save()
    c.translate(car.x, car.z)
    c.rotate(car.a)
    c.fillStyle = '#ffb42c'
    c.strokeStyle = '#142431'
    c.lineWidth = 1.5 / s
    c.fillRect(-5 / s, -9 / s, 10 / s, 18 / s)
    c.strokeRect(-5 / s, -9 / s, 10 / s, 18 / s)
    c.restore()
  }
  let p = target()
  c.translate(p.x, p.z)
  c.rotate(p.a)
  c.scale(1 / s, 1 / s)
  c.beginPath()
  path(c, [0, -15, 11, 12, 0, 7, -11, 12, 0, -15])
  c.fillStyle = '#216df3'
  c.strokeStyle = '#fff'
  c.lineWidth = 2
  c.fill()
  c.stroke()
  c.restore()
}

// Test every overlapping carriageway, including wider roads whose center
// line is farther away. Narrow footpaths do not consume a vehicle lane.
function inLane(x, z, pad = 0, source = null, segment = -1) {
  for (const [, w, bridge, p] of cell(x, z)[0]) {
    if (w < 4 || bridge) continue
    const r = w / 2 + pad
    for (let i = 2; i < p.length; i += 2) {
      if (p === source && i === segment) continue
      const u = p[i - 2],
        v = p[i - 1],
        dx = p[i] - u,
        dz = p[i + 1] - v
      const t = clamp(((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      if ((x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < r * r) return true
    }
  }
  return false
}
function curbSpans(p, i, edge, lo, hi) {
  const x = p[i - 2],
    z = p[i - 1],
    len = hyp(p[i] - x, p[i + 1] - z)
  const dx = (p[i] - x) / len,
    dz = (p[i + 1] - z) / len
  const spans = []
  let start
  for (let t = lo; t <= hi; t = Math.min(hi, t + 1)) {
    const clear = !inLane(x + t * dx - edge * dz, z + t * dz + edge * dx, 0.85, p, i)
    if (clear && start === undefined) start = t
    if (!clear || t === hi) {
      const end = clear ? t : t - 1
      if (start !== undefined && end - start > 1) spans.push([start, end])
      start = undefined
    }
    if (t === hi) break
  }
  return spans
}

;
// © OpenStreetMap contributors. ODbL 1.0. See tools/streetscape.py and MAP-LICENSE.md.
const ballFields = [
  [134888038,309,1688,310,1588,[242.0,1629.2,272.3,1597.6,292.0,1586.9,312.0,1586.4,323.9,1587.8,341.3,1595.8,357.0,1606.9,379.3,1628.2,318.2,1697.6,310.6,1699.4,303.5,1697.3,296.4,1690.6,242.0,1629.2]],
  [138185593,2438,1579,2423,1661,[2382.1,1611.4,2441.5,1567.8,2481.2,1639.6,2464.9,1654.3,2441.2,1666.2,2420.7,1664.4,2382.1,1611.4]],
  [156338132,600,1330,593,1240,[539.6,1236.5,537.2,1261.7,529.8,1284.0,604.6,1341.3,640.4,1293.8,646.1,1281.8,649.3,1265.0,652.0,1242.7,539.6,1236.5]],
  [158102003,-5988,2605,-6043,2533,[-6015.4,2508.4,-5978.1,2538.4,-5977.5,2613.5,-5985.8,2618.2,-6063.8,2618.8,-6093.4,2581.8,-6015.4,2508.4]],
  [158136505,-4398,3433,-4327,3498,[-4398.4,3418.0,-4403.3,3418.9,-4406.1,3421.3,-4409.1,3426.6,-4410.0,3430.9,-4410.5,3437.9,-4416.5,3437.9,-4416.1,3447.4,-4411.6,3513.2,-4411.2,3518.7,-4411.0,3521.2,-4398.9,3521.3,-4386.0,3520.4,-4372.2,3517.8,-4363.1,3515.8,-4351.2,3512.5,-4340.2,3508.6,-4331.5,3505.3,-4323.2,3501.5,-4312.5,3496.5,-4306.6,3492.9,-4299.1,3487.0,-4293.8,3482.1,-4289.2,3476.6,-4285.1,3470.5,-4282.5,3465.1,-4280.3,3459.5,-4282.9,3430.2,-4283.1,3428.2,-4341.5,3423.6,-4388.2,3419.1,-4398.4,3418.0]],
  [524801107,-2183,1906,-2125,1856,[-2196.1,1840.7,-2148.8,1839.8,-2145.2,1840.3,-2139.3,1843.6,-2132.9,1847.9,-2127.1,1853.3,-2122.2,1858.2,-2119.7,1864.4,-2118.5,1870.4,-2116.3,1916.6,-2184.6,1917.0,-2194.3,1906.4,-2196.1,1840.7]],
  [524933186,-2820,1867,-2806,1803,[-2854.7,1818.4,-2830.0,1872.6,-2828.2,1874.9,-2826.3,1876.3,-2823.1,1877.2,-2820.2,1877.1,-2817.5,1875.5,-2770.1,1840.8,-2779.3,1825.9,-2784.9,1817.0,-2789.6,1811.0,-2793.5,1806.5,-2797.8,1804.0,-2802.9,1802.1,-2808.7,1800.4,-2815.9,1800.4,-2821.6,1801.1,-2828.8,1803.3,-2836.8,1807.5,-2854.7,1818.4]],
  [529254110,-5940,2437,-5937,2508,[-5936.6,2425.2,-5884.0,2471.2,-5916.0,2509.9,-5954.7,2519.9,-5994.6,2487.2,-5946.0,2425.8,-5936.6,2425.2]],
  [532585606,-9348,5818,-9347,5892,[-9342.8,5807.3,-9337.8,5813.2,-9289.7,5869.6,-9291.9,5873.4,-9295.6,5877.5,-9302.8,5883.3,-9309.2,5886.6,-9317.3,5890.4,-9325.6,5893.4,-9334.2,5895.6,-9342.9,5896.6,-9352.0,5896.8,-9361.2,5896.0,-9369.8,5894.1,-9379.2,5890.7,-9387.2,5886.6,-9395.8,5880.7,-9403.5,5874.4,-9408.5,5868.5,-9412.5,5863.7,-9356.8,5812.5,-9350.2,5806.4,-9342.8,5807.3]],
  [630765570,3498,-1658,3497,-1593,[3494.1,-1668.7,3500.6,-1669.3,3546.4,-1622.3,3520.4,-1596.8,3506.8,-1590.0,3491.7,-1589.7,3476.0,-1596.2,3449.7,-1623.8,3494.1,-1668.7]],
  [639944721,4019,-2200,4032,-2270,[3968.7,-2256.2,4012.4,-2191.8,4016.8,-2189.8,4022.2,-2190.8,4088.3,-2231.4,4076.0,-2248.8,4061.0,-2261.8,4042.8,-2270.8,4019.4,-2274.9,3999.5,-2272.3,3983.9,-2266.4,3968.7,-2256.2]],
  [639944727,4109,-2398,4081,-2332,[4040.5,-2387.2,4045.4,-2368.0,4052.7,-2352.6,4061.7,-2337.0,4081.5,-2327.6,4100.9,-2328.1,4122.5,-2332.6,4139.1,-2337.6,4117.9,-2405.4,4114.8,-2407.9,4110.8,-2408.9,4040.5,-2387.2]],
  [842061177,2608,1494,2650,1541,[2599.0,1485.2,2600.2,1557.4,2641.6,1558.3,2673.8,1522.5,2673.8,1484.0,2599.0,1485.2]],
  [881451232,1081,2103,1080,2006,[1015.1,2042.5,1080.7,2114.8,1144.9,2047.3,1108.7,2016.9,1081.1,2002.4,1051.6,2007.6,1032.6,2023.5,1015.1,2042.5]],
  [1457165111,1443,-2667,1501,-2672,[1430.6,-2667.0,1487.2,-2616.7,1499.6,-2636.7,1503.3,-2646.5,1504.9,-2653.3,1507.3,-2669.5,1507.6,-2679.2,1507.0,-2686.9,1504.9,-2693.3,1501.5,-2699.6,1490.3,-2715.3,1476.8,-2726.2,1452.3,-2699.8,1430.6,-2667.0]],
]
const railWays = [
  [-1031.5,-3327.3,-1137.0,-3339.3,-1223.0,-3347.8,-1297.8,-3349.5,-1428.4,-3348.3,-1576.1,-3342.3,-1732.1,-3329.4,-1896.7,-3310.6,-1947.5,-3298.5,-1998.1,-3282.9,-2048.0,-3261.0,-2255.2,-3152.0,-2521.4,-3003.8,-2548.7,-2990.7,-2576.9,-2978.8,-2620.8,-2962.5,-2648.5,-2954.7,-2698.5,-2944.1,-2723.5,-2940.8,-2771.8,-2936.5,-2858.3,-2932.5,-3400.1,-2917.2,-3470.4,-2913.7,-3542.2,-2907.9,-3575.0,-2903.1,-3642.4,-2886.0,-3693.8,-2867.0,-3746.7,-2842.4,-3802.8,-2808.1,-3819.4,-2796.9,-3851.9,-2768.3,-3891.5,-2730.2,-4022.4,-2574.6,-4291.4,-2260.6,-4441.6,-2087.7,-4592.3,-1909.9,-4641.5,-1834.4,-4657.7,-1807.1,-4674.8,-1776.2,-4689.5,-1741.2,-4702.0,-1701.6,-4712.5,-1662.0,-4721.6,-1617.4,-4724.5,-1580.7,-4724.9,-1537.6,-4723.6,-1496.6,-4720.7,-1458.1,-4708.5,-1411.5,-4700.8,-1333.8,-4688.2,-1234.9,-4671.2,-1129.9,-4622.0,-775.6,-4615.3,-733.6,-4609.5,-678.0,-4608.1,-641.9,-4609.0,-603.9,-4613.0,-563.5,-4626.2,-498.3,-4634.0,-471.9,-4646.8,-437.2,-4658.2,-409.3,-4681.3,-361.7,-4703.3,-325.3,-4732.5,-286.1,-4779.5,-232.9,-4841.8,-172.4,-5033.7,24.1,-5240.1,232.2,-5599.9,598.2,-5807.4,806.9,-6259.1,1267.9],
  [1614.7,-4490.0,1554.5,-4443.4,1492.5,-4399.3,1450.8,-4367.7,1397.9,-4339.9,1257.8,-4274.9,1106.9,-4207.2,887.3,-4106.1,692.6,-4017.8,612.5,-3976.4,566.7,-3947.1,528.6,-3918.6,466.5,-3860.2,252.3,-3619.5,208.9,-3568.1,140.6,-3498.9,101.9,-3467.5,52.6,-3430.8,14.4,-3404.7,-27.8,-3380.3,-115.5,-3340.5,-169.6,-3320.0,-202.1,-3308.5,-256.7,-3294.7,-322.1,-3282.7,-383.2,-3275.3,-427.2,-3273.0,-466.8,-3273.3,-529.2,-3275.3,-683.1,-3291.8,-823.8,-3308.2,-924.8,-3316.4],
  [-10810.0,5869.0,-10544.2,5598.0,-10486.2,5539.9,-10051.8,5096.3,-9180.1,4221.6],
  [-6349.0,1354.9,-6441.4,1450.8,-6539.2,1546.8,-6704.1,1715.4,-7073.8,2088.1,-7182.5,2196.1,-7453.4,2472.5,-7597.0,2617.4],
  [-8942.3,3981.5,-8366.4,3394.3,-7882.2,2908.8,-7597.0,2617.4],
  [-9180.1,4221.6,-8942.3,3981.5],
  [-9509.4,1389.6,-9256.4,1124.3,-9036.3,874.6,-8743.7,562.7,-8216.5,44.4,-7996.1,-186.9,-7718.1,-471.1,-7486.7,-706.2,-7390.5,-802.7,-7308.6,-876.1,-7263.9,-911.9,-7219.1,-944.0,-7172.4,-972.7,-7134.3,-993.3,-7098.3,-1011.2,-7048.9,-1031.9,-7005.6,-1048.2,-6921.1,-1076.9,-6872.7,-1086.9,-6769.8,-1106.3,-6601.4,-1128.6,-6111.9,-1188.8,-5595.9,-1251.1],
  [-5595.9,-1251.1,-5435.2,-1264.2,-5179.7,-1275.6,-5070.1,-1272.4,-4982.7,-1260.1,-4922.5,-1242.1,-4884.5,-1225.3,-4854.1,-1208.5,-4826.6,-1189.1,-4805.5,-1171.6,-4778.4,-1146.4,-4753.9,-1120.9,-4733.5,-1097.4,-4712.3,-1068.2,-4690.8,-1035.3,-4674.4,-1005.4,-4660.6,-976.5,-4648.8,-941.1,-4639.9,-904.6],
  [-4592.3,-1909.9,-4786.5,-1674.4,-4917.6,-1522.1,-4980.2,-1461.5,-5054.4,-1407.5,-5122.8,-1366.5,-5159.5,-1348.8,-5224.2,-1321.1,-5247.4,-1312.8,-5275.9,-1304.1,-5305.1,-1296.8,-5384.9,-1283.0,-5595.9,-1251.1],
  [-9509.4,1389.6,-9600.1,1483.0],
  [-9600.1,1483.0,-9776.5,1665.5,-10601.7,2494.5,-10649.4,2540.7,-10679.5,2576.8,-10714.1,2627.6,-10735.6,2667.8,-10743.3,2692.4,-10748.9,2718.3,-10752.9,2744.0,-10754.2,2779.0,-10751.3,2820.4,-10692.9,3231.7,-10686.6,3293.1,-10688.4,3339.2,-10699.3,3407.3,-10711.7,3443.4,-10810.0,3707.0],
  [-5249.5,-356.5,-5195.6,-362.5,-5115.2,-362.4,-4846.3,-353.6,-4798.4,-357.7,-4768.6,-365.5,-4739.2,-379.4,-4713.1,-396.2,-4691.7,-417.0,-4673.9,-439.6,-4658.6,-472.6,-4645.4,-514.1,-4633.9,-568.3,-4623.3,-646.4,-4623.0,-687.0,-4634.0,-778.6,-4639.2,-828.8],
  [-4615.3,-733.6,-4628.5,-788.5,-4639.2,-828.8,-4645.0,-864.5,-4654.5,-915.0,-4666.9,-954.3,-4683.4,-994.8,-4709.4,-1037.7,-4737.2,-1076.4,-4767.9,-1112.2,-4796.9,-1142.2,-4834.1,-1177.4,-4869.6,-1201.5,-4919.2,-1225.5,-4965.3,-1240.2,-5022.0,-1251.4,-5068.1,-1255.5,-5141.4,-1254.9,-5204.7,-1252.5,-5434.5,-1234.3,-5575.1,-1218.8,-5696.2,-1201.6,-5847.7,-1174.8,-6005.0,-1154.9,-6089.2,-1146.9,-6166.4,-1143.6,-6214.2,-1140.3,-6261.6,-1135.8,-6309.3,-1128.9,-6380.9,-1114.0,-6517.8,-1081.8,-6572.7,-1063.7],
  [-6517.6,-1071.9,-6354.5,-1108.5,-6315.7,-1116.2,-6278.1,-1121.1,-6205.0,-1124.6,-5998.8,-1126.8,-5864.5,-1132.5,-5812.5,-1137.2,-5689.7,-1156.3,-5640.7,-1169.6,-5583.3,-1191.9,-5529.5,-1205.2,-5484.1,-1214.5,-5388.6,-1228.2,-5257.5,-1244.9,-5162.1,-1254.1],
  [-5854.8,-273.9,-5532.4,-315.4,-5299.9,-344.3,-5287.6,-346.9,-5262.0,-354.0,-5249.5,-356.5],
  [-5863.1,-279.5,-5249.5,-356.5],
  [-1656.4,-3335.6,-1570.6,-3346.4,-1436.9,-3359.6,-1300.9,-3367.3,-896.3,-3403.4,-842.5,-3412.1,-783.4,-3427.6,-736.1,-3445.3,-669.4,-3479.3,-553.5,-3559.1,-331.1,-3714.6,-191.9,-3818.4,-31.8,-3932.6,142.0,-4059.2,195.1,-4093.2,232.8,-4114.3,272.1,-4132.5,337.4,-4151.9,466.3,-4183.5,548.2,-4201.0,594.2,-4209.4,640.0,-4215.2,683.8,-4222.4,819.2,-4251.2,1019.7,-4303.4,1042.5,-4308.3,1085.7,-4313.8,1169.7,-4318.0],
  [-1275.0,-3369.6,-1116.0,-3396.3,-1023.0,-3407.7,-912.3,-3432.6,-830.7,-3447.3,-773.7,-3464.5,-717.5,-3490.9,-684.6,-3511.2,89.8,-4071.7,131.9,-4099.9,180.1,-4126.1,207.0,-4137.6,258.5,-4156.4,304.7,-4168.7,350.5,-4177.6,470.4,-4193.3],
  [-1091.3,-3399.1,-1056.3,-3405.7,-1022.1,-3413.4,-991.9,-3422.8,-863.8,-3475.0,-770.6,-3516.4,-748.7,-3529.1,-737.6,-3537.3,-728.6,-3546.4,-710.8,-3567.8,-683.6,-3611.0,-673.5,-3648.1,-671.4,-3672.7,-672.3,-3705.0,-675.0,-3722.4,-685.7,-3764.3,-690.0,-3789.2,-691.1,-3808.8,-687.5,-3849.2,-683.2,-3867.4,-677.2,-3884.1,-667.6,-3903.3,-636.0,-3953.0,-421.7,-4216.0,-376.2,-4265.8,-354.2,-4284.3,-331.4,-4298.1,-302.0,-4308.8,-268.8,-4315.1,-210.5,-4323.0,-137.3,-4335.0,-95.7,-4345.4,-63.5,-4357.8,-34.4,-4376.8,-11.3,-4400.1,4.9,-4424.2,33.9,-4490.0],
  [-1233.9,-3376.9,-1143.4,-3386.1,-981.0,-3400.7,-895.0,-3410.1,-849.8,-3416.1,-811.6,-3425.2,-761.2,-3440.9,-715.8,-3462.1,-660.5,-3493.4,-106.0,-3888.1,95.7,-4033.2,142.7,-4065.8,188.0,-4095.3,224.7,-4116.1,272.7,-4137.4,347.7,-4160.2,557.8,-4217.6,752.0,-4264.7,1034.3,-4336.3,1083.9,-4346.5,1147.0,-4362.5,1235.0,-4383.2,1443.0,-4436.3],
  [428.0,-4187.7,465.1,-4196.1,840.0,-4300.6,856.3,-4303.8,891.0,-4308.3,977.1,-4328.1,1002.6,-4333.0,1046.4,-4338.8],
  [258.5,-4156.4,281.0,-4165.4,330.2,-4190.1,441.6,-4234.4,482.9,-4247.5,801.6,-4327.7,819.7,-4331.3,853.5,-4334.4,872.4,-4337.6,953.0,-4356.2],
  [-971.4,-3419.7,-883.9,-3444.8,-865.2,-3449.4,-830.1,-3455.7,-811.6,-3460.8,-793.2,-3466.7,-762.8,-3479.4,-734.1,-3494.7,-680.8,-3530.9,-624.1,-3566.7,-587.0,-3587.3,-514.3,-3642.0,-491.8,-3662.3,-447.9,-3704.3,-419.5,-3739.6,-358.6,-3828.2,-331.3,-3870.8,-306.5,-3907.1,-292.5,-3922.6,-277.2,-3934.4,-197.9,-3988.0,-156.8,-4017.9,-125.6,-4042.3,-116.1,-4047.8,-100.3,-4055.2,-86.0,-4059.3,-70.5,-4061.4,-33.4,-4060.5,-17.9,-4060.9,-2.1,-4063.0,16.5,-4066.6,58.7,-4079.0,89.6,-4090.2,156.1,-4117.6,198.5,-4134.0],
  [-1156.4,-3389.2,-877.7,-3416.6,-829.6,-3427.0,-781.7,-3440.9,-748.4,-3453.5,-703.3,-3476.1,-656.3,-3504.0,-519.9,-3600.7,-458.9,-3641.9,35.5,-3994.1,131.8,-4064.5,177.3,-4093.6,215.4,-4115.5,250.9,-4133.0,298.5,-4150.3,428.0,-4187.7],
  [408.7,-4185.1,299.0,-4154.8,263.2,-4142.4,221.2,-4123.9,180.5,-4101.5,127.7,-4066.5,-462.0,-3644.6,-519.9,-3600.7],
  [-1028.5,-3401.6,-924.0,-3418.6,-852.4,-3432.2,-811.5,-3441.1,-779.9,-3451.4,-740.4,-3468.1,-696.7,-3491.8,-658.7,-3516.4,-630.7,-3536.3,-425.2,-3684.5,-8.2,-3982.3,113.6,-4071.5,165.4,-4107.3,202.7,-4129.1,243.7,-4147.6,273.3,-4159.0,304.7,-4168.7],
  [-1023.0,-3407.7,-985.7,-3413.5,-877.5,-3432.6,-817.1,-3444.7,-771.8,-3458.8,-726.7,-3479.9,-699.8,-3495.7,-395.7,-3711.3,133.3,-4092.3,170.9,-4117.6,186.0,-4126.6,210.7,-4139.0],
  [156.1,-4117.6,127.7,-4102.6,104.8,-4087.8,-369.4,-3745.6,-381.3,-3735.8,-408.2,-3711.4],
  [281.0,-4165.4,317.2,-4179.8,341.0,-4187.9,371.6,-4196.0,425.1,-4207.9,1121.1,-4382.0,1132.7,-4383.8,1145.7,-4384.4,1159.8,-4383.8,1194.2,-4379.9,1204.1,-4379.6,1214.5,-4379.8,1235.0,-4383.2],
  [441.6,-4234.4,833.1,-4330.1,853.5,-4334.4],
  [317.2,-4179.8,353.3,-4193.4,418.8,-4212.1,1020.2,-4361.1,1032.2,-4363.1],
  [381.1,-4210.4,408.5,-4218.6,938.7,-4349.3,953.6,-4352.7,969.2,-4355.1,1064.6,-4367.6],
  [548.2,-4201.0,983.4,-4305.7,1023.5,-4314.4,1056.8,-4320.0,1097.6,-4324.3,1217.8,-4329.7],
  [596.2,-4212.6,658.6,-4222.2,716.4,-4233.3,823.5,-4256.7,1018.8,-4306.2],
  [-514.3,-3642.0,-431.6,-3702.3,-403.8,-3724.5,-357.7,-3769.4,-289.0,-3820.8,-207.9,-3878.7,-60.9,-3985.6,81.5,-4084.8,97.7,-4093.6],
  [-406.5,-3758.5,-394.2,-3772.6,-384.6,-3782.3,-364.9,-3799.0,-342.4,-3816.6,-133.1,-3964.5,-33.7,-4036.7,-14.4,-4047.5,58.7,-4079.0],
  [-358.6,-3828.2,-339.1,-3851.6,-321.9,-3867.6,-117.7,-4016.9,-92.6,-4033.7,-78.5,-4040.8,-64.2,-4046.1,16.5,-4066.6],
  [625.7,-4217.1,665.7,-4225.3,1017.2,-4309.6],
  [330.2,-4190.1,372.3,-4203.7,976.5,-4354.3,993.8,-4358.1],
  [1083.9,-4346.5,1063.1,-4339.2,1020.8,-4322.1,993.5,-4313.7,669.5,-4233.8,650.1,-4229.4,628.4,-4225.7,574.1,-4220.3,557.8,-4217.6],
  [-916.1,-3435.5,-882.5,-3442.5,-831.4,-3451.4,-805.7,-3458.2,-777.4,-3468.9,-740.4,-3485.5,-696.6,-3511.7,-608.5,-3575.4],
  [-431.6,-3702.3,-417.3,-3715.8,-355.8,-3783.7,-344.6,-3794.4,-257.0,-3858.9,-240.7,-3870.0],
  [-34.0,-4053.8,-64.3,-4048.3,-79.1,-4044.3,-89.7,-4040.1,-101.5,-4034.1,-316.4,-3883.2,-333.1,-3868.1],
  [-17.9,-4060.9,-74.3,-4052.5,-91.1,-4047.6,-106.8,-4040.4,-127.8,-4026.7,-303.8,-3902.8,-320.3,-3887.0],
  [587.2,-4221.6,643.0,-4232.3,1036.8,-4331.3,1063.1,-4339.2],
  [-268.8,-4315.1,-210.8,-4332.0,-187.8,-4336.8,-114.6,-4349.8,-82.8,-4359.9,-59.6,-4373.2,-37.5,-4389.8,-21.5,-4406.9,-9.1,-4422.6,25.1,-4490.0],
  [-210.8,-4332.0,-190.5,-4338.6,-169.3,-4344.1,-122.5,-4352.8,-93.4,-4361.1,-69.4,-4372.7,-43.8,-4391.0,-25.2,-4410.1,-10.7,-4429.1,13.4,-4472.5,24.2,-4490.0],
  [-10629.9,2612.2,-10570.1,2592.2,-10548.8,2583.9,-10520.9,2568.6,-10498.5,2551.1,-10266.3,2321.9],
  [-10629.9,2612.2,-10576.0,2585.9,-10541.4,2563.8,-10515.9,2544.4,-10490.5,2519.6,-10219.1,2244.0,-9847.5,1868.4,-9815.9,1840.2,-9780.2,1811.2,-9758.5,1792.3,-9697.4,1733.4],
  [-10587.1,2591.3,-10570.8,2585.6,-10550.3,2577.3,-10527.7,2563.1,-10503.7,2545.6,-10287.3,2330.7,-10242.3,2279.4,-9758.5,1792.3],
  [-10487.2,2540.0,-10469.5,2518.5,-10368.7,2417.1,-10288.2,2338.8,-10228.5,2276.0,-10140.1,2186.4,-10019.7,2067.0,-9876.1,1919.5,-9842.2,1887.4,-9830.3,1872.9,-9805.4,1839.8],
  [-10738.8,2908.5,-10744.3,2847.5,-10747.8,2783.0,-10745.6,2750.5,-10738.6,2720.8,-10729.3,2697.2,-10717.6,2677.4,-10703.2,2658.9,-10682.3,2640.7,-10659.0,2624.4,-10629.9,2612.2],
  [-10810.0,3745.0,-10693.9,3427.8,-10686.8,3402.8,-10681.5,3373.7,-10678.5,3347.4,-10677.1,3321.5,-10677.4,3291.8,-10681.1,3259.3,-10713.3,3043.8,-10727.1,2965.7,-10738.0,2914.3],
  [-10810.0,3754.6,-10754.4,3607.6,-10727.0,3527.4,-10689.2,3431.2,-10681.4,3402.1,-10677.2,3379.9,-10674.7,3358.5,-10672.3,3316.3,-10672.9,3293.0,-10675.1,3266.6,-10677.8,3251.6,-10686.4,3223.9],
  [-229.8,-3863.1,-238.6,-3855.9,-298.3,-3800.0,-318.2,-3782.5],
  [-315.4,-3827.7,-291.8,-3843.1,-233.1,-3884.7],
  [-364.9,-3799.0,-346.8,-3810.7,-315.4,-3827.7,-279.9,-3844.8,-257.0,-3858.9],
  [-242.3,-4322.8,-223.1,-4326.7,-205.3,-4329.0,-127.4,-4341.8,-110.5,-4345.6,-91.9,-4351.5,-72.1,-4359.8,-56.6,-4368.3,-43.1,-4378.6,-21.0,-4397.9,-10.5,-4411.0,17.8,-4465.1,27.5,-4490.0],
]
const yardFrontages = [
  [-4580.6,2120.6,-4591.5,2091.0,-1],
  [-4593.7,2084.9,-4604.6,2055.3,-1],
  [-4566.5,2115.4,-4577.4,2085.8,1],
  [-4579.6,2079.7,-4590.5,2050.2,1],
  [-4611.7,2035.9,-4622.3,2006.2,-1],
  [-4624.5,2000.1,-4635.2,1970.4,-1],
  [-4637.4,1964.3,-4648.0,1934.7,-1],
  [-4650.2,1928.6,-4660.8,1898.9,-1],
  [-4663.0,1892.8,-4673.6,1863.1,-1],
  [-4675.8,1857.0,-4686.5,1827.4,-1],
  [-4597.6,2030.8,-4608.2,2001.1,1],
  [-4623.2,1959.3,-4633.9,1929.6,1],
  [-4636.1,1923.5,-4646.7,1893.8,1],
  [-4648.9,1887.7,-4659.5,1858.1,1],
  [-4661.7,1851.9,-4672.3,1822.3,1],
  [-4444.0,1719.7,-4433.2,1749.3,-1],
  [-4431.0,1755.4,-4420.3,1785.0,-1],
  [-4418.1,1791.2,-4407.3,1820.8,-1],
  [-4405.1,1826.9,-4394.4,1856.5,-1],
  [-4458.1,1724.8,-4447.3,1754.4,1],
  [-4445.1,1760.5,-4434.4,1790.2,1],
  [-4432.2,1796.3,-4421.4,1825.9,1],
  [-4419.2,1832.0,-4408.5,1861.6,1],
  [-4379.3,1898.2,-4368.9,1927.9,-1],
  [-4366.7,1934.0,-4356.3,1963.8,-1],
  [-4354.1,1969.9,-4343.6,1999.6,-1],
  [-4393.5,1903.2,-4383.0,1932.9,1],
  [-4380.9,1939.0,-4370.4,1968.7,1],
  [-4368.2,1974.9,-4357.8,2004.6,1],
  [-4063.3,1934.4,-4074.2,1904.9,-1],
  [-4076.5,1898.8,-4087.4,1869.2,-1],
  [-4089.6,1863.1,-4100.5,1833.6,-1],
  [-4049.3,1929.3,-4060.2,1899.7,1],
  [-4062.4,1893.6,-4073.3,1864.0,1],
  [-4075.6,1858.0,-4086.4,1828.4,1],
  [-4118.1,1785.6,-4128.6,1755.9,-1],
  [-4130.7,1749.8,-4141.2,1720.1,-1],
  [-4156.1,1678.1,-4166.6,1648.4,-1],
  [-4103.9,1780.6,-4114.4,1750.9,1],
  [-4116.6,1744.8,-4127.1,1715.1,1],
  [-4129.3,1709.0,-4139.8,1679.3,1],
  [-4141.9,1673.1,-4152.4,1643.4,1],
  [-4060.2,1594.4,-4049.5,1624.0,1],
  [-4047.3,1630.1,-4036.6,1659.8,1],
  [-4034.4,1665.9,-4023.8,1695.5,1],
  [-4021.6,1701.6,-4010.9,1731.3,1],
  [-4008.7,1737.4,-3998.0,1767.0,1],
  [-3995.8,1773.2,-3985.2,1802.8,1],
  [-3983.0,1808.9,-3972.3,1838.5,1],
  [-3970.1,1844.7,-3959.4,1874.3,1],
  [-4618.7,1966.6,-4589.0,1956.0,-1],
  [-4582.9,1953.8,-4553.2,1943.2,-1],
  [-4547.1,1941.0,-4517.5,1930.3,-1],
  [-4511.3,1928.2,-4481.7,1917.5,-1],
  [-4475.6,1915.3,-4445.9,1904.7,-1],
  [-4439.8,1902.5,-4410.1,1891.9,-1],
  [-4368.2,1876.9,-4338.6,1866.3,-1],
  [-4332.5,1864.1,-4302.8,1853.4,-1],
  [-4296.7,1851.2,-4267.0,1840.6,-1],
  [-4260.9,1838.4,-4231.3,1827.8,-1],
  [-4225.2,1825.6,-4195.5,1815.0,-1],
  [-4189.4,1812.8,-4159.7,1802.2,-1],
  [-4153.6,1800.0,-4124.0,1789.3,-1],
  [-4613.6,1980.7,-4583.9,1970.1,1],
  [-4577.8,1967.9,-4548.2,1957.3,1],
  [-4542.1,1955.1,-4512.4,1944.5,1],
  [-4506.3,1942.3,-4476.6,1931.6,1],
  [-4470.5,1929.5,-4440.9,1918.8,1],
  [-4434.7,1916.6,-4405.1,1906.0,1],
  [-4363.2,1891.0,-4333.5,1880.4,1],
  [-4327.4,1878.2,-4297.8,1867.6,1],
  [-4291.6,1865.4,-4262.0,1854.7,1],
  [-4255.9,1852.5,-4226.2,1841.9,1],
  [-4184.3,1826.9,-4154.7,1816.3,1],
  [-4856.7,1867.9,-4826.8,1858.1,1],
  [-4805.9,1850.9,-4776.3,1839.9,1],
  [-4770.2,1837.7,-4740.7,1826.7,1],
  [-4734.6,1824.4,-4705.1,1813.5,1],
  [-4663.4,1798.0,-4633.8,1787.0,1],
  [-4606.1,1776.8,-4576.5,1766.1,1],
  [-4570.3,1763.9,-4540.7,1753.2,1],
  [-4534.6,1751.0,-4505.0,1740.4,1],
  [-4498.8,1738.2,-4469.2,1727.5,1],
  [-4427.3,1712.4,-4397.7,1701.7,1],
  [-4391.6,1699.5,-4362.0,1688.8,1],
  [-4355.8,1686.6,-4326.2,1676.0,1],
  [-4220.5,1641.6,-4189.4,1636.2,1],
  [-4155.9,1628.6,-4126.4,1617.6,1],
  [-4120.3,1615.3,-4090.8,1604.3,1],
  [-3552.0,1729.1,-3563.1,1699.6,-1],
  [-3565.4,1693.6,-3576.6,1664.1,-1],
  [-3578.9,1658.0,-3590.0,1628.6,-1],
  [-3537.9,1723.8,-3549.1,1694.3,1],
  [-3551.4,1688.3,-3562.5,1658.8,1],
  [-3564.8,1652.7,-3576.0,1623.3,1],
  [-3600.9,1599.3,-3611.4,1569.6,-1],
  [-3613.5,1563.5,-3624.0,1533.8,-1],
  [-3626.2,1527.7,-3636.7,1498.0,-1],
  [-3638.9,1491.8,-3649.4,1462.1,-1],
  [-3586.7,1594.3,-3597.2,1564.6,1],
  [-3599.4,1558.5,-3609.9,1528.8,1],
  [-3612.1,1522.7,-3622.6,1493.0,1],
  [-3624.7,1486.8,-3635.2,1457.1,1],
  [-3922.6,1545.0,-3911.9,1574.6,-1],
  [-3909.6,1580.7,-3898.9,1610.4,-1],
  [-3896.7,1616.5,-3886.0,1646.1,-1],
  [-3883.8,1652.2,-3873.1,1681.8,-1],
  [-3857.9,1723.7,-3847.2,1753.3,-1],
  [-3845.0,1759.4,-3834.2,1789.0,-1],
  [-3832.0,1795.1,-3821.3,1824.7,-1],
  [-3936.7,1550.1,-3926.0,1579.7,1],
  [-3923.8,1585.8,-3913.0,1615.5,1],
  [-3910.8,1621.6,-3900.1,1651.2,1],
  [-3897.9,1657.3,-3887.2,1686.9,1],
  [-3884.9,1693.0,-3874.2,1722.7,1],
  [-3872.0,1728.8,-3861.3,1758.4,1],
  [-3859.1,1764.5,-3848.4,1794.1,1],
  [-3846.1,1800.2,-3835.4,1829.8,1],
  [-3596.7,1615.4,-3626.4,1626.0,-1],
  [-3632.5,1628.2,-3662.2,1638.8,-1],
  [-3668.3,1641.0,-3697.9,1651.7,-1],
  [-3704.1,1653.9,-3733.7,1664.5,-1],
  [-3739.8,1666.7,-3769.5,1677.3,-1],
  [-3775.6,1679.5,-3805.2,1690.1,-1],
  [-3811.4,1692.3,-3841.0,1703.0,-1],
  [-3601.8,1601.3,-3631.5,1611.9,1],
  [-3673.3,1626.9,-3703.0,1637.6,1],
  [-3709.1,1639.7,-3738.8,1650.4,1],
  [-3780.7,1665.4,-3810.3,1676.0,1],
  [-3816.4,1678.2,-3846.1,1688.8,1],
  [-3585.4,1411.2,-3574.8,1440.9,-1],
  [-3572.6,1447.0,-3562.0,1476.7,-1],
  [-3559.8,1482.8,-3549.2,1512.5,-1],
  [-3547.0,1518.6,-3536.4,1548.2,-1],
  [-3534.2,1554.4,-3523.6,1584.0,-1],
  [-3521.4,1590.1,-3510.8,1619.8,-1],
  [-3508.6,1625.9,-3498.0,1655.6,-1],
  [-3599.5,1416.3,-3588.9,1446.0,1],
  [-3586.7,1452.1,-3576.1,1481.7,1],
  [-3573.9,1487.9,-3563.3,1517.5,1],
  [-3561.1,1523.6,-3550.5,1553.3,1],
  [-3548.3,1559.4,-3537.7,1589.1,1],
  [-3535.5,1595.2,-3524.9,1624.9,1],
  [-3522.7,1631.0,-3512.1,1660.6,1],
  [-3509.9,1666.8,-3499.3,1696.4,1],
  [-8524.4,4701.6,-8546.7,4723.8,1],
  [-8551.3,4728.4,-8573.6,4750.6,1],
  [-8578.2,4755.2,-8600.5,4777.4,1],
  [-8637.3,4814.2,-8659.5,4836.6,1],
  [-8664.0,4841.2,-8686.2,4863.6,1],
  [-8690.7,4868.3,-8712.9,4890.7,1],
  [-8717.4,4895.3,-8739.6,4917.7,1],
  [-8744.1,4922.3,-8766.3,4944.7,1],
  [-8770.8,4949.4,-8793.0,4971.8,1],
  [-8850.9,5030.5,-8873.1,5052.9,1],
  [-8877.6,5057.5,-8899.8,5079.9,1],
  [-8904.3,5084.6,-8926.5,5107.0,1],
  [-8931.0,5111.6,-8953.2,5134.0,1],
  [-8957.7,5138.6,-8979.9,5161.0,1],
  [-8984.4,5165.7,-9006.6,5188.1,1],
  [-9011.1,5192.7,-9033.3,5215.1,1],
  [-9037.8,5219.7,-9060.0,5242.1,1],
  [-9064.6,5246.8,-9086.7,5269.2,1],
  [-9091.3,5273.8,-9113.4,5296.2,1],
  [-9118.0,5300.8,-9140.1,5323.3,1],
  [-9144.7,5327.9,-9166.8,5350.3,1],
  [-9180.0,5363.8,-9201.9,5386.5,1],
  [-9255.7,5441.2,-9277.9,5463.5,1],
  [-9282.5,5468.1,-9304.7,5490.5,1],
  [-9309.3,5495.1,-9331.5,5517.4,1],
  [-9336.1,5522.1,-9358.3,5544.4,1],
  [-9362.9,5549.0,-9385.1,5571.3,1],
  [-9389.6,5576.0,-9411.9,5598.3,1],
  [-9416.4,5602.9,-9438.6,5625.2,1],
  [-9443.2,5629.9,-9465.4,5652.2,1],
  [-9470.0,5656.8,-9492.2,5679.2,1],
  [-9506.2,5693.3,-9528.4,5715.7,1],
  [-9532.9,5720.3,-9555.1,5742.7,1],
  [-9559.6,5747.3,-9581.8,5769.7,1],
  [-9586.4,5774.3,-9608.5,5796.7,1],
  [-9613.1,5801.4,-9635.2,5823.8,1],
  [-9639.8,5828.4,-9661.9,5850.8,1],
  [-9666.5,5855.4,-9688.7,5877.8,1],
  [-9719.9,5909.5,-9742.1,5931.9,1],
  [-9746.7,5936.5,-9768.8,5958.9,1],
  [-9773.4,5963.5,-9795.5,5985.9,1],
  [-9800.1,5990.5,-9822.2,6012.9,1],
  [-9826.8,6017.6,-9849.0,6040.0,1],
  [-9853.5,6044.6,-9875.7,6067.0,1],
  [-9880.2,6071.6,-9902.4,6094.0,1],
  [-9907.0,6098.6,-9929.1,6121.0,1],
  [-9933.7,6125.6,-9955.8,6148.0,1],
  [-9960.4,6152.7,-9982.5,6175.1,1],
  [-9987.1,6179.7,-10009.3,6202.1,1],
  [-10013.8,6206.7,-10036.0,6229.1,1],
  [-10040.5,6233.7,-10062.7,6256.1,1],
  [-10120.7,6314.8,-10142.8,6337.2,1],
  [-10147.4,6341.8,-10169.6,6364.2,1],
  [-10174.1,6368.8,-10196.3,6391.2,1],
  [-10200.8,6395.9,-10223.0,6418.3,1],
  [-10227.6,6422.9,-10249.7,6445.3,1],
  [-10254.3,6449.9,-10276.4,6472.3,1],
  [-10281.0,6476.9,-10303.1,6499.3,1],
  [-5927.7,2102.9,-5955.2,2118.2,1],
  [-6185.8,2311.5,-6200.5,2339.4,1],
  [-6293.4,2480.2,-6314.6,2503.5,1],
  [-6527.2,2720.4,-6549.0,2743.1,1],
  [-6553.5,2747.8,-6575.3,2770.5,1],
  [-6596.2,2792.0,-6618.6,2814.2,1],
  [-6737.0,2919.8,-6762.0,2939.1,1],
  [-6885.3,3043.3,-6907.7,3065.4,1],
  [-6933.9,3091.6,-6956.0,3114.1,1],
  [-6960.6,3118.7,-6982.6,3141.2,1],
  [-6987.2,3145.8,-7009.3,3168.3,1],
  [-7013.8,3172.9,-7035.9,3195.4,1],
  [-7131.5,3291.2,-7153.6,3313.7,1],
  [-7158.1,3318.3,-7180.2,3340.8,1],
  [-7184.8,3345.4,-7206.8,3367.9,1],
  [-7211.4,3372.5,-7233.5,3395.0,1],
  [-7238.0,3399.7,-7260.1,3422.1,1],
  [-7286.8,3449.2,-7309.1,3471.5,1],
  [-7313.7,3476.1,-7335.9,3498.4,1],
  [-7340.5,3503.0,-7362.8,3525.3,1],
  [-3265.0,1649.2,-3294.6,1659.7,1],
  [-3545.7,1749.5,-3575.3,1760.3,1],
  [-3581.4,1762.5,-3611.0,1773.3,1],
  [-3617.1,1775.6,-3646.6,1786.4,1],
  [-3652.8,1788.6,-3682.3,1799.4,1],
  [-3704.4,1807.4,-3734.0,1818.0,1],
  [-3740.2,1820.2,-3769.8,1830.8,1],
  [-3775.9,1833.0,-3805.6,1843.6,1],
  [-3847.5,1858.6,-3877.2,1869.2,1],
  [-3883.3,1871.3,-3912.9,1881.9,1],
  [-3954.8,1896.9,-3984.5,1907.5,1],
  [-3990.6,1909.7,-4020.3,1920.3,1],
  [-4062.2,1935.3,-4091.9,1945.9,1],
  [-4098.0,1948.1,-4127.6,1958.7,1],
  [-4133.8,1960.9,-4163.4,1971.5,1],
  [-4169.5,1973.7,-4199.2,1984.3,1],
  [-4241.1,1999.2,-4270.8,2009.8,1],
  [-4276.9,2012.0,-4306.6,2022.6,1],
  [-4347.9,2037.4,-4377.5,2048.1,1],
  [-4383.6,2050.4,-4413.2,2061.1,1],
  [-4419.4,2063.3,-4449.0,2074.0,1],
  [-4455.1,2076.2,-4484.7,2086.9,1],
  [-4490.8,2089.1,-4520.5,2099.8,1],
  [-4526.6,2102.0,-4556.2,2112.8,1],
  [-4581.6,2121.9,-4611.2,2132.4,1],
  [-4617.4,2134.6,-4647.0,2145.2,1],
  [-4653.2,2147.4,-4682.8,2157.9,1],
  [-4689.0,2160.1,-4718.6,2170.7,1],
  [-4724.8,2172.9,-4754.4,2183.4,1],
  [-4760.6,2185.6,-4790.2,2196.2,1],
  [-4796.4,2198.4,-4826.0,2208.9,1],
  [-4832.1,2211.1,-4861.8,2221.7,1],
  [-4867.9,2223.9,-4897.6,2234.4,1],
  [-3933.6,1863.0,-3944.3,1833.3,1],
  [-3946.5,1827.2,-3957.2,1797.6,1],
  [-3959.4,1791.5,-3970.1,1761.8,1],
  [-3972.3,1755.7,-3982.9,1726.1,1],
  [-3985.2,1720.0,-3995.8,1690.3,1],
  [-3998.0,1684.2,-4008.7,1654.6,1],
  [-4010.9,1648.5,-4021.6,1618.8,1],
  [-4950.1,2183.5,-4960.6,2153.8,1],
  [-4962.8,2147.7,-4973.3,2118.0,1],
  [-6105.1,2066.4,-6134.5,2055.3,-1],
  [-6140.6,2053.0,-6170.1,2041.9,-1],
  [-6176.2,2039.6,-6205.7,2028.5,-1],
  [-6211.7,2026.2,-6241.2,2015.1,-1],
  [-6247.3,2012.8,-6276.8,2001.7,-1],
  [-6282.9,1999.4,-6312.3,1988.3,-1],
  [-6318.4,1986.0,-6347.9,1974.9,-1],
  [-6389.5,1959.2,-6419.0,1948.1,-1],
  [-6099.8,2052.4,-6129.3,2041.3,1],
  [-6170.9,2025.6,-6200.4,2014.5,1],
  [-6313.1,1972.0,-6342.6,1960.9,1],
  [-6348.7,1958.6,-6378.2,1947.5,1],
  [-6384.2,1945.2,-6413.7,1934.1,1],
  [-6524.4,1963.7,-6547.5,1985.2,-1],
  [-6534.6,1952.7,-6557.7,1974.2,1],
  [-6627.4,2062.1,-6648.9,2085.2,-1],
  [-6653.3,2089.9,-6674.8,2113.0,-1],
  [-6679.2,2117.8,-6700.6,2140.8,-1],
  [-6664.3,2079.7,-6685.7,2102.8,1],
  [-6690.2,2107.5,-6711.6,2130.6,1],
  [-6719.3,2160.5,-6741.4,2182.9,-1],
  [-6772.6,2214.6,-6794.7,2237.1,-1],
  [-6799.3,2241.7,-6821.4,2264.1,-1],
  [-6730.0,2149.9,-6752.1,2172.4,1],
  [-6783.3,2204.1,-6805.4,2226.5,1],
  [-6810.0,2231.2,-6832.1,2253.6,1],
  [-6836.6,2258.2,-6858.7,2280.7,1],
  [-6936.8,2380.4,-6959.1,2402.7,-1],
  [-6963.7,2407.3,-6986.0,2429.5,-1],
  [-6990.6,2434.1,-7012.8,2456.4,-1],
  [-7017.4,2461.0,-7039.7,2483.3,-1],
  [-7044.3,2487.9,-7066.6,2510.1,-1],
  [-7071.2,2514.7,-7093.5,2537.0,-1],
  [-6947.4,2369.8,-6969.7,2392.1,1],
  [-6974.3,2396.7,-6996.6,2418.9,1],
  [-7001.2,2423.5,-7023.5,2445.8,1],
  [-7028.0,2450.4,-7050.3,2472.6,1],
  [-7054.9,2477.2,-7077.2,2499.5,1],
  [-7081.8,2504.1,-7104.1,2526.4,1],
  [-7159.1,2658.0,-7163.3,2689.2,1],
  [-7156.5,2745.5,-7161.2,2776.6,-1],
  [-7165.7,2705.7,-7170.4,2736.8,1],
  [-7171.3,2743.3,-7176.0,2774.4,1],
  [-7180.3,2803.1,-7184.7,2834.3,1],
  [-7185.6,2840.7,-7190.0,2871.9,1],
  [-7177.6,2913.1,-7177.2,2944.6,-1],
  [-7192.6,2913.3,-7192.2,2944.8,1],
  [-7191.0,3006.2,-7190.3,3037.7,1],
  [-7146.0,3228.9,-7123.9,3251.4,1],
  [-7099.2,3258.2,-7121.5,3236.0,-1],
  [-7088.6,3247.5,-7110.9,3225.3,1],
  [-7157.4,3140.1,-7159.7,3108.7,1],
  [-7161.6,3077.3,-7162.7,3045.9,1],
  [-7163.4,3021.0,-7163.8,2989.5,1],
  [-7167.3,2801.0,-7162.7,2769.8,-1],
  [-7158.0,2840.8,-7153.4,2809.6,1],
  [-7152.5,2803.2,-7147.9,2772.0,1],
  [-7147.0,2765.6,-7142.4,2734.4,1],
  [-7141.5,2728.0,-7136.9,2696.8,1],
  [-7135.9,2690.4,-7131.4,2659.2,1],
  [-7104.3,2544.9,-7082.1,2522.7,-1],
  [-7077.5,2518.1,-7055.2,2495.8,-1],
  [-7050.6,2491.2,-7028.3,2468.9,-1],
  [-7023.7,2464.3,-7001.5,2442.0,-1],
  [-7093.7,2555.5,-7071.5,2533.3,1],
  [-7066.9,2528.7,-7044.6,2506.4,1],
  [-7040.0,2501.8,-7017.7,2479.5,1],
  [-7013.1,2474.9,-6990.8,2452.7,1],
  [-6983.0,2423.5,-6960.8,2401.1,-1],
  [-6956.3,2396.5,-6934.1,2374.1,-1],
  [-6822.6,2261.5,-6800.4,2239.1,-1],
  [-6795.8,2234.5,-6773.7,2212.1,-1],
  [-6742.3,2180.5,-6720.2,2158.1,-1],
  [-6972.3,2434.1,-6950.2,2411.7,1],
  [-6945.6,2407.1,-6923.4,2384.7,1],
  [-6865.4,2326.1,-6843.2,2303.7,1],
  [-6838.6,2299.1,-6816.5,2276.7,1],
  [-6811.9,2272.1,-6789.7,2249.7,1],
  [-6785.2,2245.1,-6763.0,2222.7,1],
  [-6731.7,2191.1,-6709.5,2168.7,1],
  [-6697.2,2134.7,-6675.4,2111.9,-1],
  [-6670.9,2107.2,-6649.2,2084.5,-1],
  [-6644.7,2079.8,-6622.9,2057.0,-1],
  [-6686.4,2145.1,-6664.6,2122.3,1],
  [-6660.1,2117.6,-6638.3,2094.8,1],
  [-6633.9,2090.1,-6612.1,2067.4,1],
  [-6586.6,2019.7,-6563.8,1998.0,-1],
  [-6559.0,1993.5,-6536.2,1971.9,-1],
  [-6576.3,2030.6,-6553.4,2008.9,1],
  [-6548.7,2004.4,-6525.9,1982.7,1],
  [-6433.3,1941.1,-6403.8,1952.2,-1],
  [-6362.2,1967.8,-6332.7,1978.9,-1],
  [-6326.6,1981.2,-6297.1,1992.3,-1],
  [-6291.0,1994.5,-6261.5,2005.6,-1],
  [-6255.4,2007.9,-6226.0,2019.0,-1],
  [-6219.9,2021.2,-6190.4,2032.3,-1],
  [-6184.3,2034.6,-6154.8,2045.7,-1],
  [-6438.6,1955.2,-6409.1,1966.3,1],
  [-6367.5,1981.9,-6338.0,1993.0,1],
  [-6331.9,1995.2,-6302.4,2006.3,1],
  [-6296.3,2008.6,-6266.8,2019.7,1],
  [-6260.7,2021.9,-6231.2,2033.0,1],
  [-6225.1,2035.3,-6195.6,2046.4,1],
  [-6189.6,2048.6,-6160.1,2059.7,1],
  [-6666.5,2650.6,-6644.3,2628.3,1],
  [-6639.7,2623.7,-6617.5,2601.4,1],
  [-6612.9,2596.8,-6590.7,2574.5,1],
  [-6534.9,2518.5,-6512.8,2496.0,1],
  [-6508.2,2491.4,-6486.1,2469.0,1],
  [-6481.6,2464.4,-6459.4,2441.9,1],
  [-6428.2,2410.3,-6406.0,2387.9,1],
  [-6401.5,2383.2,-6379.4,2360.8,1],
  [-6291.5,2262.2,-6279.1,2233.2,1],
  [-6276.6,2227.2,-6264.2,2198.2,1],
  [-6261.7,2192.3,-6249.3,2163.3,1],
  [-6280.3,2173.3,-6292.7,2202.3,1],
  [-6295.3,2208.3,-6307.6,2237.2,1],
  [-6331.9,2280.2,-6354.4,2302.3,1],
  [-6359.0,2306.9,-6381.5,2328.9,1],
  [-6386.1,2333.5,-6408.6,2355.5,1],
  [-6467.2,2414.2,-6489.2,2436.7,1],
  [-6493.8,2441.3,-6515.9,2463.8,1],
  [-6520.4,2468.4,-6542.5,2490.9,1],
  [-6547.0,2495.5,-6569.1,2518.0,1],
  [-6573.7,2522.7,-6595.7,2545.1,1],
  [-6600.3,2549.8,-6622.3,2572.3,1],
  [-6626.9,2576.9,-6649.0,2599.4,1],
  [-6534.5,1837.2,-6556.6,1859.6,-1],
  [-6561.1,1864.3,-6583.2,1886.8,-1],
  [-6587.8,1891.4,-6609.8,1913.9,-1],
  [-6614.4,1918.5,-6636.5,1941.0,-1],
  [-6641.0,1945.6,-6663.1,1968.1,-1],
  [-6545.2,1826.7,-6567.3,1849.1,1],
  [-6571.8,1853.8,-6593.9,1876.2,1],
  [-6598.5,1880.9,-6620.5,1903.3,1],
  [-6625.1,1908.0,-6647.2,1930.4,1],
  [-6651.7,1935.1,-6673.8,1957.5,1],
  [-6718.3,2023.8,-6741.2,2045.6,-1],
  [-6745.9,2050.0,-6768.7,2071.8,-1],
  [-6773.4,2076.3,-6796.2,2098.0,-1],
  [-6800.9,2102.5,-6823.7,2124.2,-1],
  [-6728.7,2013.0,-6751.5,2034.7,1],
  [-6756.2,2039.2,-6779.0,2060.9,1],
  [-6783.7,2065.4,-6806.5,2087.1,1],
  [-6811.2,2091.6,-6834.0,2113.3,1],
  [-6878.2,2180.0,-6899.7,2203.1,-1],
  [-6904.1,2207.8,-6925.6,2230.9,-1],
  [-6863.3,2142.0,-6884.8,2165.0,1],
  [-6889.2,2169.8,-6910.7,2192.8,1],
  [-6915.1,2197.6,-6936.6,2220.6,1],
  [-6958.7,2266.1,-6980.8,2288.6,-1],
  [-7011.9,2320.4,-7034.0,2342.9,-1],
  [-7038.5,2347.5,-7060.6,2370.0,-1],
  [-7065.1,2374.6,-7087.2,2397.1,-1],
  [-6969.5,2255.6,-6991.5,2278.1,1],
  [-7022.6,2309.9,-7044.7,2332.4,1],
  [-7049.2,2337.0,-7071.3,2359.5,1],
  [-7075.8,2364.1,-7097.9,2386.6,1],
  [-7115.3,2425.7,-7137.7,2447.8,-1],
  [-7142.3,2452.4,-7164.7,2474.6,-1],
  [-7169.3,2479.2,-7191.7,2501.3,-1],
  [-7125.9,2415.0,-7148.2,2437.2,1],
  [-7152.9,2441.8,-7175.2,2463.9,1],
  [-7179.8,2468.5,-7202.2,2490.7,1],
  [-7224.5,2554.0,-7229.1,2585.2,-1],
  [-7235.5,2629.2,-7240.1,2660.4,-1],
  [-7241.1,2666.8,-7245.6,2698.0,-1],
  [-7246.6,2704.4,-7251.1,2735.5,-1],
  [-7252.1,2742.0,-7256.7,2773.1,-1],
  [-7257.6,2779.6,-7262.2,2810.7,-1],
  [-7263.1,2817.2,-7267.7,2848.3,-1],
  [-7239.3,2551.8,-7243.9,2583.0,1],
  [-7250.4,2627.0,-7254.9,2658.2,1],
  [-7255.9,2664.6,-7260.5,2695.8,1],
  [-7261.4,2702.2,-7266.0,2733.4,1],
  [-7266.9,2739.8,-7271.5,2771.0,1],
  [-7272.5,2777.4,-7277.0,2808.6,1],
  [-7278.0,2815.0,-7282.6,2846.2,1],
  [-7273.5,2919.2,-7273.0,2950.7,-1],
  [-7288.5,2919.4,-7288.0,2950.9,1],
  [-6227.2,826.8,-6249.3,849.3,-1],
  [-6253.8,853.9,-6275.9,876.4,-1],
  [-6280.4,881.1,-6302.5,903.6,-1],
  [-6333.6,935.4,-6355.6,957.9,-1],
  [-6360.2,962.5,-6382.2,985.0,-1],
  [-6386.8,989.7,-6408.8,1012.2,-1],
  [-6413.4,1016.8,-6435.4,1039.3,-1],
  [-6440.0,1044.0,-6462.0,1066.5,-1],
  [-6238.0,816.3,-6260.0,838.8,1],
  [-6264.5,843.4,-6286.6,865.9,1],
  [-6317.7,897.7,-6339.8,920.2,1],
  [-6344.3,924.9,-6366.4,947.4,1],
  [-6370.9,952.0,-6392.9,974.5,1],
  [-6424.1,1006.3,-6446.1,1028.8,1],
  [-6450.7,1033.5,-6472.7,1056.0,1],
  [-6475.4,1080.3,-6497.2,1103.0,-1],
  [-6501.7,1107.7,-6523.5,1130.5,-1],
  [-6528.0,1135.2,-6549.8,1157.9,-1],
  [-6580.6,1190.0,-6602.4,1212.8,-1],
  [-6606.9,1217.5,-6628.7,1240.2,-1],
  [-6633.1,1244.9,-6654.9,1267.7,-1],
  [-6486.2,1069.9,-6508.0,1092.7,1],
  [-6512.5,1097.3,-6534.3,1120.1,1],
  [-6565.1,1152.2,-6586.9,1175.0,1],
  [-6591.4,1179.7,-6613.2,1202.4,1],
  [-6617.7,1207.1,-6639.5,1229.8,1],
  [-6670.3,1262.0,-6692.1,1284.7,1],
  [-6742.6,1358.1,-6764.8,1380.5,-1],
  [-7532.0,2143.3,-7554.0,2165.8,1],
  [-7579.2,2190.5,-7603.0,2211.2,1],
  [-6174.2,877.1,-6196.6,855.0,-1],
  [-6201.2,850.4,-6223.6,828.3,-1],
  [-6163.6,866.4,-6186.0,844.3,1],
  [-6237.9,813.7,-6259.5,790.8,-1],
  [-6227.0,803.4,-6248.6,780.5,1],
  [-6283.9,743.5,-6306.3,721.4,1],
  [-6350.1,699.3,-6372.9,677.6,-1],
  [-6377.6,673.2,-6400.5,651.5,-1],
  [-6339.8,688.5,-6362.6,666.8,1],
  [-6367.3,662.3,-6390.1,640.6,1],
  [-6394.9,636.1,-6417.7,614.4,1],
  [-6493.4,562.1,-6515.9,540.1,-1],
  [-6520.5,535.5,-6543.0,513.5,-1],
  [-6455.8,578.0,-6478.3,556.0,1],
  [-6482.9,551.4,-6505.4,529.4,1],
  [-6510.0,524.8,-6532.5,502.8,1],
  [-6597.4,459.4,-6619.6,437.0,-1],
  [-6624.2,432.4,-6646.4,410.1,-1],
  [-6677.8,378.5,-6700.0,356.2,-1],
  [-6704.6,351.6,-6726.8,329.3,-1],
  [-6731.4,324.7,-6753.6,302.3,-1],
  [-6758.2,297.7,-6780.4,275.4,-1],
  [-6785.0,270.8,-6807.2,248.4,-1],
  [-6838.5,216.9,-6860.8,194.6,-1],
  [-6865.3,189.9,-6887.6,167.6,-1],
  [-6892.1,163.0,-6914.4,140.7,-1],
  [-6945.7,109.1,-6968.0,86.8,-1],
  [-6972.5,82.2,-6994.8,59.9,-1],
  [-6999.3,55.2,-7021.6,32.9,-1],
  [-7026.1,28.3,-7048.3,6.0,-1],
  [-6559.9,475.7,-6582.1,453.4,1],
  [-6586.7,448.8,-6608.9,426.5,1],
  [-6613.5,421.8,-6635.7,399.5,1],
  [-6667.1,368.0,-6689.3,345.6,1],
  [-6693.9,341.0,-6716.1,318.7,1],
  [-6720.7,314.1,-6742.9,291.7,1],
  [-6747.5,287.1,-6769.7,264.8,1],
  [-6774.3,260.2,-6796.5,237.9,1],
  [-6801.1,233.3,-6823.3,210.9,1],
  [-6827.9,206.3,-6850.1,184.0,1],
  [-6854.7,179.4,-6876.9,157.0,1],
  [-6881.5,152.4,-6903.7,130.1,1],
  [-6935.1,98.5,-6957.3,76.2,1],
  [-6961.9,71.6,-6984.1,49.3,1],
  [-6988.7,44.7,-7010.9,22.3,1],
  [-7015.5,17.7,-7037.7,-4.6,1],
  [-7042.3,-9.2,-7064.5,-31.6,1],
  [-7078.2,-76.2,-7056.0,-98.6,-1],
  [-7051.5,-103.2,-7029.3,-125.6,-1],
  [-6998.0,-157.2,-6975.9,-179.6,-1],
  [-7067.5,-65.6,-7045.4,-88.0,1],
  [-7040.8,-92.6,-7018.7,-115.0,1],
  [-7014.1,-119.7,-6991.9,-142.0,1],
  [-6987.4,-146.7,-6965.2,-169.1,1],
  [-7415.4,3522.7,-7437.9,3500.7,1],
  [-7442.5,3496.1,-7465.0,3474.1,1],
  [-7469.7,3469.5,-7492.2,3447.5,1],
  [-7496.8,3442.9,-7519.4,3420.9,1],
  [-7524.0,3416.4,-7546.5,3394.3,1],
  [-7551.2,3389.8,-7573.7,3367.7,1],
  [-7588.9,3352.8,-7611.3,3330.6,1],
  [-7615.9,3326.1,-7638.3,3303.9,1],
  [-7642.9,3299.4,-7665.4,3277.2,1],
  [-7670.0,3272.7,-7692.4,3250.5,1],
  [-9030.4,4147.7,-9007.9,4169.8,1],
  [-9003.3,4174.3,-8980.8,4196.4,1],
  [-8976.2,4200.9,-8953.7,4223.0,1],
  [-8949.1,4227.6,-8926.6,4249.6,1],
  [-8921.9,4254.2,-8899.5,4276.2,1],
  [-8894.8,4280.8,-8872.3,4302.9,1],
  [-8867.7,4307.4,-8845.2,4329.5,1],
  [-8840.6,4334.0,-8818.1,4356.1,1],
  [-8785.3,4388.4,-8762.9,4410.6,1],
  [-8758.3,4415.1,-8736.0,4437.3,1],
  [-8731.3,4441.9,-8709.0,4464.1,1],
  [-8704.4,4468.7,-8682.0,4490.9,1],
  [-8677.4,4495.4,-8655.0,4517.6,1],
  [-8650.4,4522.2,-8628.1,4544.4,1],
  [-8623.5,4549.0,-8601.1,4571.2,1],
  [-8596.5,4575.7,-8574.1,4597.9,1],
  [-8569.5,4602.5,-8547.1,4624.7,1],
  [-8542.5,4629.3,-8520.2,4651.4,1],
  [-9740.9,4921.3,-9718.7,4943.6,-1],
  [-9714.1,4948.2,-9691.9,4970.5,-1],
  [-9660.5,5002.1,-9638.3,5024.4,-1],
  [-9633.7,5029.0,-9611.5,5051.3,-1],
  [-9606.9,5055.9,-9584.7,5078.3,-1],
  [-9580.1,5082.9,-9557.9,5105.2,-1],
  [-9751.6,4931.9,-9729.3,4954.2,1],
  [-9724.8,4958.8,-9702.5,4981.1,1],
  [-9698.0,4985.7,-9675.7,5008.1,1],
  [-9671.1,5012.7,-9648.9,5035.0,1],
  [-9644.3,5039.6,-9622.1,5061.9,1],
  [-9617.5,5066.5,-9595.3,5088.9,1],
  [-9590.7,5093.5,-9568.5,5115.8,1],
  [-9503.8,5159.4,-9481.4,5181.4,-1],
  [-9476.7,5186.0,-9454.2,5208.1,-1],
  [-9449.6,5212.6,-9427.1,5234.7,-1],
  [-9422.5,5239.2,-9400.0,5261.3,-1],
  [-9395.4,5265.9,-9372.9,5287.9,-1],
  [-9514.3,5170.1,-9491.9,5192.1,1],
  [-9487.2,5196.7,-9464.8,5218.8,1],
  [-9433.0,5249.9,-9410.5,5272.0,1],
  [-9405.9,5276.6,-9383.4,5298.6,1],
  [-9317.4,5342.3,-9294.6,5364.0,-1],
  [-9289.9,5368.4,-9267.0,5390.1,-1],
  [-9262.3,5394.6,-9239.5,5416.3,-1],
  [-9327.7,5353.1,-9304.9,5374.8,1],
  [-9300.2,5379.3,-9277.3,5401.0,1],
  [-9272.6,5405.5,-9249.8,5427.2,1],
  [-9325.6,4495.8,-9303.2,4518.0,-1],
  [-9298.6,4522.5,-9276.2,4544.7,-1],
  [-9271.6,4549.3,-9249.2,4571.4,-1],
  [-9244.6,4576.0,-9222.2,4598.1,-1],
  [-9217.6,4602.7,-9195.2,4624.9,-1],
  [-9190.6,4629.4,-9168.2,4651.6,-1],
  [-9163.6,4656.2,-9141.2,4678.3,-1],
  [-9109.5,4709.6,-9087.2,4731.8,-1],
  [-9336.2,4506.5,-9313.8,4528.6,1],
  [-9309.2,4533.2,-9286.8,4555.3,1],
  [-9255.1,4586.6,-9232.8,4608.8,1],
  [-9228.1,4613.4,-9205.7,4635.5,1],
  [-9201.1,4640.1,-9178.7,4662.3,1],
  [-9174.1,4666.8,-9151.7,4689.0,1],
  [-9120.1,4720.3,-9097.7,4742.5,1],
  [-9056.7,4761.9,-9034.3,4783.9,-1],
  [-9002.5,4815.1,-8980.0,4837.2,-1],
  [-8975.4,4841.8,-8952.9,4863.8,-1],
  [-8921.2,4895.0,-8898.7,4917.1,-1],
  [-8894.1,4921.6,-8871.6,4943.7,-1],
  [-8867.0,4948.3,-8844.5,4970.4,-1],
  [-8839.9,4974.9,-8817.4,4997.0,-1],
  [-9067.2,4772.6,-9044.8,4794.6,1],
  [-9040.1,4799.2,-9017.7,4821.3,1],
  [-9013.0,4825.8,-8990.6,4847.9,1],
  [-8985.9,4852.5,-8963.4,4874.5,1],
  [-8931.7,4905.7,-8909.2,4927.8,1],
  [-8904.6,4932.3,-8882.1,4954.4,1],
  [-8877.5,4959.0,-8855.0,4981.1,1],
  [-8850.4,4985.6,-8827.9,5007.7,1],
  [-9830.5,5421.2,-9808.4,5398.8,-1],
  [-9803.8,5394.2,-9781.6,5371.8,-1],
  [-9777.1,5367.2,-9754.9,5344.8,-1],
  [-9750.3,5340.2,-9728.2,5317.8,-1],
  [-9723.6,5313.2,-9701.5,5290.8,-1],
  [-9670.2,5259.1,-9648.0,5236.7,-1],
  [-9643.4,5232.1,-9621.3,5209.7,-1],
  [-9616.7,5205.1,-9594.6,5182.7,-1],
  [-9590.0,5178.1,-9567.8,5155.7,-1],
  [-9536.5,5124.1,-9514.4,5101.7,-1],
  [-9509.8,5097.0,-9487.7,5074.6,-1],
  [-9483.1,5070.0,-9460.9,5047.6,-1],
  [-9456.4,5043.0,-9434.2,5020.6,-1],
  [-9402.9,4989.0,-9380.8,4966.6,-1],
  [-9376.2,4962.0,-9354.0,4939.6,-1],
  [-9819.8,5431.8,-9797.7,5409.4,1],
  [-9793.1,5404.8,-9771.0,5382.4,1],
  [-9739.7,5350.7,-9717.5,5328.3,1],
  [-9712.9,5323.7,-9690.8,5301.3,1],
  [-9686.2,5296.7,-9664.1,5274.3,1],
  [-9659.5,5269.7,-9637.3,5247.3,1],
  [-9632.8,5242.7,-9610.6,5220.3,1],
  [-9606.0,5215.7,-9583.9,5193.3,1],
  [-9579.3,5188.6,-9557.2,5166.2,1],
  [-9525.9,5134.6,-9503.7,5112.2,1],
  [-9499.2,5107.6,-9477.0,5085.2,1],
  [-9472.4,5080.6,-9450.3,5058.2,1],
  [-9445.7,5053.6,-9423.6,5031.2,1],
  [-9419.0,5026.5,-9396.8,5004.1,1],
  [-9365.5,4972.5,-9343.4,4950.1,1],
  [-9326.5,4911.7,-9304.5,4889.2,-1],
  [-9299.9,4884.6,-9277.9,4862.1,-1],
  [-9273.3,4857.5,-9251.2,4835.0,-1],
  [-9246.7,4830.4,-9224.6,4807.9,-1],
  [-9220.1,4803.2,-9198.0,4780.8,-1],
  [-9315.8,4922.2,-9293.8,4899.8,1],
  [-9289.2,4895.1,-9267.2,4872.6,1],
  [-9236.0,4840.9,-9213.9,4818.4,1],
  [-9209.4,4813.8,-9187.3,4791.3,1],
  [-9161.5,4743.6,-9139.3,4721.3,-1],
  [-9107.9,4689.7,-9085.7,4667.4,-1],
  [-9081.1,4662.8,-9058.9,4640.4,-1],
  [-9054.4,4635.8,-9032.2,4613.4,-1],
  [-9027.6,4608.8,-9005.4,4586.5,-1],
  [-9000.8,4581.9,-8978.6,4559.5,-1],
  [-8974.0,4554.9,-8951.8,4532.6,-1],
  [-8947.2,4528.0,-8925.0,4505.6,-1],
  [-8893.7,4474.0,-8871.5,4451.7,-1],
  [-8866.9,4447.1,-8844.7,4424.7,-1],
  [-8840.1,4420.1,-8817.9,4397.8,-1],
  [-9150.8,4754.2,-9128.6,4731.9,1],
  [-9097.3,4700.3,-9075.1,4677.9,1],
  [-9070.5,4673.3,-9048.3,4651.0,1],
  [-9043.7,4646.4,-9021.5,4624.0,1],
  [-9016.9,4619.4,-8994.7,4597.1,1],
  [-8990.1,4592.4,-8967.9,4570.1,1],
  [-8963.4,4565.5,-8941.2,4543.1,1],
  [-8936.6,4538.5,-8914.4,4516.2,1],
  [-8883.0,4484.6,-8860.8,4462.3,1],
  [-8856.2,4457.7,-8834.0,4435.3,1],
  [-8829.5,4430.7,-8807.3,4408.3,1],
  [-9874.3,5426.1,-9896.2,5403.5,-1],
  [-9900.8,5398.8,-9922.7,5376.2,-1],
  [-9863.6,5415.7,-9885.5,5393.1,1],
  [-9890.0,5388.4,-9911.9,5365.8,1],
  [-9953.4,5344.6,-9975.6,5322.3,-1],
  [-10007.0,5290.8,-10029.3,5268.5,-1],
  [-10033.9,5263.9,-10056.1,5241.6,-1],
  [-9942.7,5334.0,-9965.0,5311.7,1],
  [-9969.6,5307.1,-9991.8,5284.8,1],
  [-9996.4,5280.2,-10018.7,5257.9,1],
  [-10023.3,5253.3,-10045.5,5231.0,1],
  [-10058.6,5184.0,-10036.5,5161.6,-1],
  [-10031.9,5157.0,-10009.8,5134.6,-1],
  [-10005.2,5130.0,-9983.1,5107.5,-1],
  [-9978.5,5102.9,-9956.4,5080.5,-1],
  [-9951.8,5075.9,-9929.7,5053.5,-1],
  [-9925.1,5048.8,-9903.0,5026.4,-1],
  [-9898.4,5021.8,-9876.3,4999.4,-1],
  [-9871.7,4994.8,-9849.6,4972.3,-1],
  [-9845.0,4967.7,-9822.9,4945.3,-1],
  [-10047.9,5194.6,-10025.8,5172.2,1],
  [-10021.2,5167.5,-9999.1,5145.1,1],
  [-9994.5,5140.5,-9972.4,5118.1,1],
  [-9967.8,5113.5,-9945.7,5091.0,1],
  [-9941.1,5086.4,-9919.0,5064.0,1],
  [-9887.7,5032.3,-9865.6,5009.9,1],
  [-9861.0,5005.3,-9838.9,4982.9,1],
  [-9834.3,4978.3,-9812.2,4955.9,1],
  [-9893.7,5041.0,-9871.3,5063.1,-1],
  [-9866.7,5067.7,-9844.3,5089.8,-1],
  [-9839.6,5094.4,-9817.2,5116.5,-1],
  [-9812.6,5121.1,-9790.2,5143.2,-1],
  [-9785.5,5147.7,-9763.1,5169.9,-1],
  [-9758.5,5174.4,-9736.1,5196.6,-1],
  [-9731.4,5201.1,-9709.0,5223.2,-1],
  [-9704.4,5227.8,-9682.0,5249.9,-1],
  [-9904.3,5051.7,-9881.8,5073.8,1],
  [-9877.2,5078.4,-9854.8,5100.5,1],
  [-9850.2,5105.0,-9827.7,5127.2,1],
  [-9823.1,5131.7,-9800.7,5153.9,1],
  [-9796.1,5158.4,-9773.6,5180.5,1],
  [-9769.0,5185.1,-9746.6,5207.2,1],
  [-9742.0,5211.8,-9719.5,5233.9,1],
  [-9714.9,5238.5,-9692.5,5260.6,1],
  [-9568.6,5526.8,-9546.4,5504.5,-1],
  [-9541.8,5499.9,-9519.6,5477.5,-1],
  [-9515.0,5472.9,-9492.8,5450.6,-1],
  [-9488.2,5445.9,-9466.0,5423.6,-1],
  [-9461.5,5419.0,-9439.3,5396.6,-1],
  [-9434.7,5392.0,-9412.5,5369.7,-1],
  [-9407.9,5365.1,-9385.7,5342.7,-1],
  [-9557.9,5537.4,-9535.7,5515.0,1],
  [-9531.2,5510.4,-9509.0,5488.1,1],
  [-9504.4,5483.5,-9482.2,5461.1,1],
  [-9477.6,5456.5,-9455.4,5434.2,1],
  [-9450.8,5429.6,-9428.6,5407.2,1],
  [-9424.0,5402.6,-9401.9,5380.2,1],
  [-9397.3,5375.6,-9375.1,5353.3,1],
  [-9350.8,5307.5,-9328.7,5285.1,-1],
  [-9324.1,5280.5,-9302.0,5258.0,-1],
  [-9297.5,5253.4,-9275.3,5231.0,-1],
  [-9270.8,5226.3,-9248.7,5203.9,-1],
  [-9244.1,5199.3,-9222.0,5176.9,-1],
  [-9340.1,5318.1,-9318.0,5295.6,1],
  [-9313.5,5291.0,-9291.3,5268.6,1],
  [-9286.8,5263.9,-9264.7,5241.5,1],
  [-9260.1,5236.9,-9238.0,5214.4,1],
  [-9233.4,5209.8,-9211.3,5187.4,1],
  [-9206.7,5182.8,-9184.6,5160.3,1],
  [-9169.1,5123.1,-9147.0,5100.6,-1],
  [-9142.5,5096.0,-9120.4,5073.5,-1],
  [-9115.9,5068.8,-9093.8,5046.3,-1],
  [-9062.7,5014.5,-9040.7,4992.0,-1],
  [-9036.1,4987.4,-9014.1,4964.9,-1],
  [-9009.5,4960.2,-8987.5,4937.7,-1],
  [-8982.9,4933.1,-8960.9,4910.6,-1],
  [-9158.3,5133.6,-9136.3,5111.1,1],
  [-9131.8,5106.5,-9109.7,5084.0,1],
  [-9105.2,5079.3,-9083.1,5056.8,1],
  [-9078.6,5052.2,-9056.5,5029.7,1],
  [-9052.0,5025.0,-9030.0,5002.5,1],
  [-9025.4,4997.9,-9003.4,4975.4,1],
  [-8998.8,4970.7,-8976.8,4948.2,1],
  [-8972.2,4943.6,-8950.2,4921.1,1],
  [-8932.6,4881.7,-8910.3,4859.4,-1],
  [-8905.8,4854.8,-8883.5,4832.5,-1],
  [-8879.0,4827.9,-8856.7,4805.5,-1],
  [-8852.1,4800.9,-8829.9,4778.6,-1],
  [-8825.3,4774.0,-8803.1,4751.7,-1],
  [-8798.5,4747.1,-8776.3,4724.7,-1],
  [-8921.9,4892.3,-8899.7,4870.0,1],
  [-8895.1,4865.4,-8872.9,4843.1,1],
  [-8868.3,4838.4,-8846.1,4816.1,1],
  [-8841.5,4811.5,-8819.3,4789.2,1],
  [-8814.7,4784.6,-8792.5,4762.3,1],
  [-8787.9,4757.6,-8765.7,4735.3,1],
  [-9581.3,5537.6,-9603.9,5515.7,-1],
  [-9608.6,5511.2,-9631.3,5489.3,-1],
  [-9635.9,5484.8,-9658.6,5462.9,-1],
  [-9663.3,5458.4,-9685.9,5436.5,-1],
  [-9690.6,5432.0,-9713.2,5410.1,-1],
  [-9717.9,5405.6,-9740.6,5383.7,-1],
  [-9570.9,5526.9,-9593.5,5505.0,1],
  [-9598.2,5500.4,-9620.8,5478.6,1],
  [-9625.5,5474.0,-9648.2,5452.1,1],
  [-9680.2,5421.2,-9702.8,5399.3,1],
  [-9707.5,5394.8,-9730.1,5372.9,1],
  [-9660.6,5438.0,-9638.6,5415.4,-1],
  [-9634.1,5410.8,-9612.2,5388.2,-1],
  [-9607.6,5383.5,-9585.7,5360.9,-1],
  [-9581.1,5356.3,-9559.2,5333.7,-1],
  [-9554.7,5329.0,-9532.7,5306.4,-1],
  [-9528.2,5301.8,-9506.2,5279.2,-1],
  [-9501.7,5274.5,-9479.7,5251.9,-1],
  [-9649.8,5448.5,-9627.9,5425.9,1],
  [-9623.4,5421.2,-9601.4,5398.6,1],
  [-9596.9,5394.0,-9574.9,5371.4,1],
  [-9570.4,5366.7,-9548.4,5344.1,1],
  [-9543.9,5339.5,-9521.9,5316.9,1],
  [-9517.4,5312.2,-9495.5,5289.7,1],
  [-9490.9,5285.0,-9469.0,5262.4,1],
  [-8740.2,4658.9,-8762.5,4636.7,-1],
  [-8767.2,4632.1,-8789.5,4609.9,-1],
  [-8821.1,4578.6,-8843.5,4556.4,-1],
  [-8848.1,4551.8,-8870.4,4529.7,-1],
  [-8875.1,4525.1,-8897.4,4502.9,-1],
  [-8929.0,4471.6,-8951.4,4449.4,-1],
  [-8956.0,4444.8,-8978.4,4422.6,-1],
  [-8983.0,4418.0,-9005.3,4395.9,-1],
  [-8729.6,4648.2,-8752.0,4626.1,1],
  [-8756.6,4621.5,-8779.0,4599.3,1],
  [-8783.6,4594.7,-8805.9,4572.5,1],
  [-8810.5,4568.0,-8832.9,4545.8,1],
  [-8837.5,4541.2,-8859.9,4519.0,1],
  [-8864.5,4514.4,-8886.9,4492.2,1],
  [-8918.5,4460.9,-8940.8,4438.7,1],
  [-8945.4,4434.1,-8967.8,4412.0,1],
  [-8972.4,4407.4,-8994.8,4385.2,1],
  [-9038.0,4363.5,-9060.5,4341.5,-1],
  [-9065.1,4336.9,-9087.6,4314.9,-1],
  [-9092.2,4310.3,-9114.7,4288.2,-1],
  [-9027.5,4352.8,-9049.9,4330.8,1],
  [-9054.6,4326.2,-9077.1,4304.2,1],
  [-9081.7,4299.6,-9104.2,4277.5,1],
  [-9151.5,4286.8,-9173.9,4309.0,-1],
  [-9178.5,4313.5,-9200.8,4335.7,-1],
  [-9162.1,4276.1,-9184.4,4298.3,1],
  [-9189.0,4302.9,-9211.4,4325.1,1],
  [-9231.0,4366.0,-9252.8,4388.7,-1],
  [-9257.3,4393.4,-9279.1,4416.1,-1],
  [-9283.6,4420.8,-9305.4,4443.6,-1],
  [-9241.8,4355.6,-9263.7,4378.3,1],
  [-9268.2,4383.0,-9290.0,4405.8,1],
  [-9294.5,4410.4,-9316.3,4433.2,1],
  [-9246.2,4853.9,-9223.8,4875.9,-1],
  [-9219.1,4880.5,-9196.7,4902.6,-1],
  [-9192.0,4907.1,-9169.6,4929.2,-1],
  [-9164.9,4933.8,-9142.5,4955.9,-1],
  [-9137.8,4960.4,-9115.4,4982.5,-1],
  [-9110.7,4987.1,-9088.3,5009.2,-1],
  [-9256.7,4864.6,-9234.3,4886.6,1],
  [-9229.6,4891.2,-9207.2,4913.3,1],
  [-9202.5,4917.8,-9180.1,4939.9,1],
  [-9175.5,4944.5,-9153.0,4966.6,1],
  [-9148.4,4971.1,-9125.9,4993.2,1],
  [-9121.3,4997.8,-9098.8,5019.9,1],
  [-9385.1,4994.4,-9362.7,5016.5,-1],
  [-9358.1,5021.1,-9335.7,5043.2,-1],
  [-9331.1,5047.8,-9308.6,5069.9,-1],
  [-9304.0,5074.5,-9281.6,5096.6,-1],
  [-9277.0,5101.2,-9254.6,5123.3,-1],
  [-9249.9,5127.9,-9227.5,5150.0,-1],
  [-9395.7,5005.1,-9373.3,5027.2,1],
  [-9368.6,5031.8,-9346.2,5053.9,1],
  [-9341.6,5058.5,-9319.2,5080.6,1],
  [-9314.6,5085.2,-9292.1,5107.3,1],
  [-9287.5,5111.9,-9265.1,5134.0,1],
  [-9260.5,5138.6,-9238.1,5160.7,1],
  [-9691.6,4968.7,-9669.5,4946.3,-1],
  [-9664.9,4941.7,-9642.8,4919.3,-1],
  [-9638.2,4914.6,-9616.1,4892.2,-1],
  [-9611.6,4887.6,-9589.4,4865.1,-1],
  [-9584.9,4860.5,-9562.7,4838.1,-1],
  [-9558.2,4833.5,-9536.1,4811.0,-1],
  [-9531.5,4806.4,-9509.4,4784.0,-1],
  [-9504.8,4779.4,-9482.7,4756.9,-1],
  [-9478.1,4752.3,-9456.0,4729.9,-1],
  [-9451.4,4725.3,-9429.3,4702.8,-1],
  [-9424.7,4698.2,-9402.6,4675.8,-1],
  [-9398.1,4671.2,-9375.9,4648.7,-1],
  [-9371.4,4644.1,-9349.2,4621.7,-1],
  [-9344.7,4617.1,-9322.6,4594.6,-1],
  [-9318.0,4590.0,-9295.9,4567.6,-1],
  [-9680.9,4979.3,-9658.8,4956.8,1],
  [-9654.3,4952.2,-9632.1,4929.8,1],
  [-9627.6,4925.2,-9605.4,4902.7,1],
  [-9600.9,4898.1,-9578.8,4875.7,1],
  [-9547.5,4844.0,-9525.4,4821.6,1],
  [-9520.8,4817.0,-9498.7,4794.5,1],
  [-9467.4,4762.8,-9445.3,4740.4,1],
  [-9440.8,4735.8,-9418.6,4713.4,1],
  [-9414.1,4708.7,-9391.9,4686.3,1],
  [-9387.4,4681.7,-9365.3,4659.3,1],
  [-9360.7,4654.6,-9338.6,4632.2,1],
  [-9334.0,4627.6,-9311.9,4605.2,1],
  [-9307.3,4600.5,-9285.2,4578.1,1],
  [-9471.8,4769.4,-9449.5,4791.6,-1],
  [-9444.9,4796.2,-9422.5,4818.4,-1],
  [-9417.9,4823.0,-9395.6,4845.2,-1],
  [-9391.0,4849.8,-9368.6,4872.0,-1],
  [-9364.0,4876.6,-9341.7,4898.8,-1],
  [-9482.4,4780.1,-9460.1,4802.3,1],
  [-9455.4,4806.8,-9433.1,4829.0,1],
  [-9428.5,4833.6,-9406.1,4855.8,1],
  [-9401.5,4860.4,-9379.2,4882.6,1],
  [-9374.6,4887.2,-9352.2,4909.4,1],
  [-9025.5,4790.3,-9003.1,4768.2,-1],
  [-8998.5,4763.6,-8976.1,4741.5,-1],
  [-8971.4,4736.9,-8949.0,4714.7,-1],
  [-8944.4,4710.2,-8922.0,4688.0,-1],
  [-8917.4,4683.4,-8895.0,4661.3,-1],
  [-8890.4,4656.7,-8868.0,4634.6,-1],
  [-8863.4,4630.0,-8841.0,4607.8,-1],
  [-9014.9,4801.0,-8992.5,4778.9,1],
  [-8987.9,4774.3,-8965.5,4752.1,1],
  [-8960.9,4747.6,-8938.5,4725.4,1],
  [-8933.9,4720.8,-8911.5,4698.7,1],
  [-8906.9,4694.1,-8884.5,4672.0,1],
  [-8879.8,4667.4,-8857.5,4645.2,1],
  [-8852.8,4640.7,-8830.4,4618.5,1],
  [-10085.9,5371.0,-10064.3,5348.1,-1],
  [-10059.9,5343.3,-10038.3,5320.4,-1],
  [-10033.8,5315.6,-10012.3,5292.7,-1],
  [-10075.0,5381.3,-10053.4,5358.3,1],
  [-10048.9,5353.6,-10027.4,5330.6,1],
  [-10022.9,5325.9,-10001.3,5303.0,1],
  [-7410.4,291.5,-7388.0,313.6,-1],
  [-7383.4,318.2,-7361.0,340.3,-1],
  [-7356.4,344.9,-7334.0,367.0,-1],
  [-7302.3,398.3,-7279.9,420.5,-1],
  [-7275.3,425.0,-7252.9,447.2,-1],
  [-7140.1,558.6,-7117.7,580.7,-1],
  [-7113.1,585.3,-7090.7,607.4,-1],
  [-7086.1,612.0,-7063.7,634.1,-1],
  [-7059.0,638.7,-7036.6,660.8,-1],
  [-7005.0,692.1,-6982.6,714.3,-1],
  [-6977.9,718.8,-6955.5,741.0,-1],
  [-6950.9,745.5,-6928.5,767.7,-1],
  [-6923.9,772.2,-6901.5,794.4,-1],
  [-6896.8,799.0,-6874.4,821.1,-1],
  [-6869.8,825.7,-6847.4,847.8,-1],
  [-6842.8,852.4,-6820.4,874.5,-1],
  [-7393.9,328.9,-7371.5,351.0,1],
  [-7366.9,355.6,-7344.5,377.7,1],
  [-7339.9,382.3,-7317.5,404.4,1],
  [-7285.8,435.7,-7263.4,457.8,1],
  [-7231.8,489.1,-7209.3,511.3,1],
  [-7204.7,515.8,-7182.3,538.0,1],
  [-7177.7,542.5,-7155.3,564.7,1],
  [-7123.6,596.0,-7101.2,618.1,1],
  [-7096.6,622.7,-7074.2,644.8,1],
  [-7069.6,649.4,-7047.2,671.5,1],
  [-7042.5,676.1,-7020.1,698.2,1],
  [-6988.5,729.5,-6966.1,751.6,1],
  [-6961.5,756.2,-6939.0,778.3,1],
  [-6934.4,782.9,-6912.0,805.1,1],
  [-6907.4,809.6,-6885.0,831.8,1],
  [-6880.4,836.3,-6858.0,858.5,1],
  [-6797.1,897.4,-6774.5,919.4,-1],
  [-6769.9,923.9,-6747.3,945.9,-1],
  [-6742.6,950.4,-6720.1,972.4,-1],
  [-6715.4,976.9,-6692.8,998.9,-1],
  [-6688.2,1003.4,-6665.6,1025.4,-1],
  [-6660.9,1029.9,-6638.4,1051.9,-1],
  [-6633.7,1056.4,-6611.1,1078.4,-1],
  [-6606.5,1082.9,-6583.9,1104.9,-1],
  [-6579.2,1109.4,-6556.7,1131.4,-1],
  [-6807.6,908.2,-6785.0,930.1,1],
  [-6753.1,961.1,-6730.5,983.1,1],
  [-6725.9,987.6,-6703.3,1009.6,1],
  [-6698.6,1014.1,-6676.1,1036.1,1],
  [-6671.4,1040.6,-6648.8,1062.6,1],
  [-6644.2,1067.1,-6621.6,1089.1,1],
  [-6616.9,1093.6,-6594.3,1115.6,1],
  [-6589.7,1120.1,-6567.1,1142.1,1],
  [-6775.2,-24.2,-6797.2,-1.7,-1],
  [-6801.7,3.0,-6823.7,25.6,-1],
  [-6828.3,30.2,-6850.2,52.8,-1],
  [-6854.8,57.4,-6876.8,80.0,-1],
  [-6881.3,84.6,-6903.3,107.2,-1],
  [-6934.3,139.1,-6956.3,161.6,-1],
  [-6960.9,166.3,-6982.9,188.8,-1],
  [-6987.4,193.5,-7009.4,216.0,-1],
  [-7013.9,220.7,-7035.9,243.3,-1],
  [-7040.4,247.9,-7062.4,270.5,-1],
  [-7067.0,275.1,-7088.9,297.7,-1],
  [-7120.0,329.6,-7142.0,352.1,-1],
  [-7146.5,356.8,-7168.5,379.3,-1],
  [-6839.0,19.7,-6861.0,42.3,1],
  [-6865.5,47.0,-6887.5,69.5,1],
  [-6892.0,74.2,-6914.0,96.7,1],
  [-6945.1,128.6,-6967.1,151.1,1],
  [-6971.6,155.8,-6993.6,178.4,1],
  [-6998.1,183.0,-7020.1,205.6,1],
  [-7024.7,210.2,-7046.6,232.8,1],
  [-7051.2,237.4,-7073.2,260.0,1],
  [-7077.7,264.7,-7099.7,287.2,1],
  [-7104.2,291.9,-7126.2,314.4,1],
  [-7157.3,346.3,-7179.3,368.9,1],
  [-7183.8,373.5,-7205.8,396.1,1],
  [-7210.3,400.7,-7232.3,423.3,1],
  [-7254.8,468.0,-7276.7,490.7,-1],
  [-7333.9,550.1,-7355.7,572.8,-1],
  [-7360.2,577.5,-7382.1,600.2,-1],
  [-7386.6,604.9,-7408.4,627.6,-1],
  [-7412.9,632.3,-7434.7,655.0,-1],
  [-7265.6,457.6,-7287.5,480.3,1],
  [-7292.0,485.0,-7313.8,507.7,1],
  [-7318.3,512.4,-7340.2,535.1,1],
  [-7344.7,539.7,-7366.5,562.4,1],
  [-7371.0,567.1,-7392.9,589.8,1],
  [-7397.4,594.5,-7419.2,617.2,1],
  [-7423.7,621.9,-7445.6,644.6,1],
  [-4008.9,1574.4,-3979.3,1563.8,1],
  [-3973.2,1561.6,-3943.5,1550.9,1],
  [-3835.0,1499.2,-3805.3,1488.6,1],
  [-3799.2,1486.4,-3769.6,1475.7,1],
  [-3763.5,1473.5,-3733.8,1462.9,1],
  [-3691.9,1447.9,-3662.3,1437.2,1],
  [-3525.9,1401.5,-3494.9,1406.9,1],
  [-3488.5,1408.0,-3457.4,1413.4,1],
  [-3451.0,1414.6,-3420.0,1420.0,1],
  [-3413.6,1421.1,-3382.6,1426.5,1],
  [-3309.1,1426.6,-3279.4,1416.3,1],
]
const unareApartments = [
  [25542,12,16767935],
  [25543,12,16767935],
  [25544,12,16767935],
  [25545,30,16767935],
  [25546,30,16767935],
  [25547,30,16772287],
  [25548,30,16772287],
  [25549,30,12578815],
  [25550,30,12578815],
  [25551,30,12578815],
  [25552,30,16760767],
  [25553,30,16760767],
  [25554,30,16760767],
  [25555,30,14548927],
  [25556,30,14548927],
  [25557,30,14548927],
  [25558,12,16760767],
  [25564,12,14548927],
  [25565,12,14548927],
  [25566,12,14548927],
  [25567,12,12578815],
  [25568,12,14548927],
  [25569,12,14548927],
  [25570,12,16760767],
  [25571,12,12578815],
  [25572,12,12578815],
  [25573,12,12578815],
  [25574,12,16772287],
  [25575,12,16772287],
  [25580,12,16772287],
  [25581,12,16760767],
  [25583,12,16760767],
  [25584,12,16760767],
  [25585,12,16760767],
]
const unmarkedIndices = [63, 69, 83, 123, 125, 129, 165, 323, 336, 337, 340, 382, 384, 386, 389, 390, 402, 416, 493, 494, 495, 498, 503, 514, 515, 516, 529, 563, 624, 626, 631, 633, 641, 646, 687, 688, 692, 698, 705, 711, 949, 950, 982, 1173, 1177, 1178, 1191, 1192, 1193, 1194, 1195, 1196, 1198, 1199, 1200, 1201, 1202, 1203, 1206, 1207, 1208, 1209, 1247, 1259, 1260, 1322, 1340, 1343, 1344, 1354, 1355, 1370, 1378, 1438, 1439, 1440, 1448, 1449, 1450, 1451, 1453, 1454, 1462, 1476, 1600, 1601, 1652, 1654, 1920, 1929, 2483, 2485, 6032, 6033, 6048, 6638, 6709, 6768, 6775, 6777, 6783, 7104, 7137, 7347, 7348, 7352, 7641, 7642, 8343, 8351, 8365, 8415, 8416, 8550]
const grassIndices = [1512, 1552, 1556, 1558, 1559, 1561, 1574, 1584, 1592, 1593, 1598, 1602, 1603, 1604, 1605, 1608, 1609, 1611, 1612, 1629, 1635, 1636, 1639, 1640, 1641, 1644, 1645, 1646, 1647, 1648, 1649, 1650, 1652, 1655, 1656, 1657, 1661, 1671, 1678, 1679, 1680, 1683, 1685, 1686, 1687, 1688, 1694, 1696, 1697, 1702, 1703, 1704, 1705, 1710, 1711, 1712, 1713, 1714, 1715, 1716, 1717, 1719, 1720, 1722, 1724, 1728, 1731, 1733, 1734, 1735, 1736, 1738, 1740, 1743, 1745, 1746, 1747, 1750, 1751, 1754, 1755, 1756, 1759, 1762, 1763, 1765, 1766, 1767, 1769, 1770, 1771, 1772, 1774, 1775, 1777, 1778, 1779, 1780, 1788, 1790, 1791, 1792, 1793, 1794, 1809, 1812, 1813, 1814, 1815, 1816, 1817, 1820, 1821, 1822, 1825, 1826, 1828, 1830, 1832, 1835, 1838, 1839, 1843, 1844, 1845, 1846, 1847, 1849, 1850, 1852, 1853, 1854, 1855, 1857, 1859, 1860, 1861, 1864, 1865, 1866, 1867, 1868, 1872, 1876, 1877, 1879, 1880, 1881, 1883, 1884, 1885, 1886, 1887, 1889, 1892, 1893, 1894, 1895, 1896, 1897, 1898, 1899, 1900, 1901, 1902, 1903, 1904, 1905, 1906, 1907, 1908, 1909, 1910, 1911, 1912, 1913, 1914, 1915, 1916, 1917, 1918, 1919, 1921, 1922, 1923, 1924, 1925, 1926, 1927, 1928, 1929, 1930, 1932, 1933, 1934, 1935, 1936, 1938, 1939, 1940, 1941, 1942, 1943, 1944, 1947, 1948, 1949, 1950, 1951, 1952, 1953, 1954, 1955, 1957, 1958, 1959, 1960, 1961, 1963, 1964, 1965, 1966, 1967, 1969, 1970, 1972, 1973, 1974, 1975, 1976, 1977, 1980, 1982, 1984, 1985, 1987, 1988, 1989, 1990, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2019, 2020, 2021, 2022, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040, 2041, 2042, 2043, 2044, 2046, 2048, 2049, 2050, 2051, 2052, 2053, 2054, 2056, 2058, 2059, 2060, 2061, 2062, 2063, 2064, 2066, 2067, 2068, 2069, 2070, 2071, 2072, 2074, 2075, 2076, 2079, 2080, 2082, 2083, 2084, 2085, 2087, 2088, 2089, 2090, 2091, 2092, 2093, 2094, 2095, 2096, 2097, 2098, 2099, 2100, 2101, 2102, 2103, 2104, 2105, 2106, 2107, 2108, 2109, 2110, 2111, 2112, 2113, 2114, 2115, 2116, 2118, 2119, 2120, 2121, 2122, 2123, 2124, 2125, 2126, 2127, 2128, 2129, 2130, 2131, 2132, 2134, 2135, 2136, 2137, 2139, 2140, 2141, 2142, 2143, 2144, 2145, 2146, 2147, 2148, 2152, 2153, 2154]
// Shoreline vegetation contains modified Copernicus Sentinel data 2024.
const serviceParcels = [
  ["substation",[-8540.6,4787.1,-8475.2,4851.9,-8411.2,4786.0,-8476.4,4721.0,-8540.6,4787.1]],
  ["substation",[-9580.2,2746.7,-9583.3,2754.5,-9580.0,2762.3,-9546.4,2795.1,-9534.3,2802.7,-9522.5,2804.7,-9514.5,2801.1,-9433.3,2716.9,-9430.9,2710.2,-9432.4,2704.3,-9478.2,2659.1,-9483.7,2656.6,-9491.0,2658.9,-9580.2,2746.7]],
  ["substation",[-9337.9,2727.4,-9327.4,2716.9,-9309.0,2735.1,-9228.6,2654.7,-9277.4,2606.4,-9337.6,2667.8,-9350.8,2655.5,-9374.3,2678.6,-9375.7,2686.7,-9374.2,2694.1,-9337.9,2727.4]],
  ["substation",[-7726.7,639.1,-7663.3,703.0,-7554.7,597.4,-7564.1,587.8,-7558.8,582.2,-7479.8,508.2,-7563.5,422.0,-7612.8,469.2,-7620.3,483.1,-7624.8,499.8,-7623.7,518.0,-7618.3,531.2,-7726.7,639.1]],
  ["substation",[-9975.2,2741.3,-9924.0,2789.9,-9845.3,2708.2,-9896.5,2659.5,-9975.2,2741.3]],
  ["earth",[851.5,55.9,986.0,9.0,933.0,-140.9,798.5,-93.9,851.5,55.9]],
  ["earth",[238.3,21.6,251.1,18.8,260.9,21.8,387.2,-24.1,389.7,-31.6,346.0,-162.2,337.2,-164.1,178.7,-109.4,225.6,23.3,237.0,18.6,238.3,21.6]],
  ["substation",[-3365.0,1820.4,-3263.3,1784.0,-3286.6,1717.2,-3388.5,1753.9,-3365.0,1820.4]],
  ["substation",[-2518.6,3488.3,-2577.5,3514.6,-2541.0,3597.4,-2482.3,3571.5,-2518.6,3488.3]],
  ["substation",[-2797.6,4896.1,-2833.8,5020.6,-2737.1,5049.1,-2682.2,4866.7,-2801.7,4833.8,-2817.9,4890.3,-2797.6,4896.1]],
  ["earth",[-5691.3,4781.2,-5612.6,4679.8,-5678.1,4628.3,-5757.6,4731.1,-5691.3,4781.2]],
  ["earth",[-5584.0,4876.1,-5748.6,4750.0,-5899.1,4946.7,-5884.2,4991.6,-5856.7,5017.5,-5827.6,4982.7,-5724.5,5057.6,-5584.0,4876.1]],
  ["substation",[-5942.2,3565.4,-5873.9,3635.4,-5810.5,3581.0,-5814.8,3576.3,-5803.9,3566.1,-5869.5,3501.1,-5942.2,3565.4]],
  ["earth",[-6155.0,3987.1,-6345.3,4132.6,-6268.8,4235.1,-6185.2,4298.0,-6048.0,4124.0,-6057.0,4114.6,-6155.0,3987.1]],
  ["earth",[-5909.3,4164.8,-5940.7,4208.1,-5868.7,4263.0,-5836.0,4220.4,-5909.3,4164.8]],
  ["earth",[-5836.0,4220.4,-5708.1,4053.5,-5649.7,4098.5,-5615.4,4088.8,-5626.5,4053.5,-5637.0,3995.5,-5634.3,3930.3,-5619.3,3793.8,-5618.3,3757.7,-5621.6,3729.9,-5626.1,3708.9,-5633.5,3689.1,-5649.8,3654.6,-5671.5,3627.3,-5689.0,3609.5,-5869.6,3752.4,-5749.1,3930.7,-5733.9,3950.1,-5733.0,3953.9,-5735.3,3959.5,-5890.6,4079.0,-5868.2,4108.0,-5909.3,4164.8,-5836.0,4220.4]],
  ["earth",[-6312.2,4665.1,-6272.5,4765.4,-6178.8,4770.5,-6138.8,4727.9,-6135.3,4721.6,-6134.1,4710.6,-6136.3,4705.5,-6244.2,4608.9,-6312.2,4665.1]],
  ["earth",[-313.5,-343.2,-292.5,-286.4,-227.6,-310.0,-227.5,-315.8,-246.5,-366.1,-313.5,-343.2]],
  ["earth",[-3964.3,3984.8,-4007.5,4056.0,-4042.5,4134.2,-4048.9,4156.5,-4057.9,4216.7,-3986.8,4214.2,-3982.2,4211.5,-3926.6,4075.7,-3906.9,4040.5,-3881.9,4001.6,-3871.6,3988.8,-3964.3,3984.8]],
  ["earth",[-7994.9,4790.3,-8070.8,4866.6,-7990.5,4950.4,-7913.5,4872.9,-7994.9,4790.3]],
  ["earth",[-7139.3,4251.2,-7210.5,4179.8,-7241.4,4211.2,-7170.9,4283.5,-7139.3,4251.2]],
  ["earth",[-7941.1,5044.6,-8005.5,4983.5,-8061.9,5040.7,-8065.3,5057.2,-8061.8,5070.6,-8013.1,5118.9,-7941.1,5044.6]],
  ["earth",[-8521.9,5577.8,-8438.8,5492.5,-8521.4,5410.1,-8607.1,5493.3,-8521.9,5577.8]],
  ["substation",[-52.6,-3868.0,-90.1,-3831.5,-46.8,-3787.7,-9.4,-3824.2,-52.6,-3868.0]],
  ["substation",[-1237.3,-3625.2,-1410.2,-3574.5,-1381.5,-3477.7,-1208.6,-3528.3,-1237.3,-3625.2]],
  ["substation",[219.0,983.6,242.9,1018.5,268.0,1001.6,278.6,1017.1,474.1,885.2,439.6,834.7,219.0,983.6]],
  ["substation",[-9974.4,2682.6,-9961.7,2669.8,-9986.6,2645.4,-9999.3,2658.3,-9974.4,2682.6]],
  ["substation",[-10751.9,2538.8,-10714.6,2499.2,-10880.1,2332.3,-10895.0,2349.2,-10954.8,2291.7,-10959.5,2295.9,-10979.2,2276.8,-10993.4,2290.6,-10950.5,2334.0,-10881.9,2408.8,-10794.1,2494.8,-10751.9,2538.8]],
  ["substation",[-5209.0,-232.8,-5204.3,-194.8,-5158.1,-200.5,-5162.7,-238.4,-5209.0,-232.8]],
  ["substation",[-9737.9,1076.3,-9824.7,989.1,-9859.3,1023.0,-9776.9,1105.9,-9772.6,1101.7,-9768.3,1106.0,-9737.9,1076.3]],
  ["substation",[-10236.5,897.7,-10197.6,860.0,-10220.7,836.4,-10259.6,874.2,-10236.5,897.7]],
  ["substation",[-8888.4,2906.9,-8794.2,2811.5,-8798.8,2805.5,-8734.4,2741.3,-8737.1,2734.4,-8795.0,2678.4,-8863.5,2745.4,-8856.5,2753.2,-8951.6,2848.8,-8888.4,2906.9]],
  ["earth",[-8148.0,5380.6,-7960.7,5563.2,-7791.7,5373.5,-7966.6,5203.3,-8148.0,5380.6]],
  ["pier",[-9893.0,-1386.8,-9887.9,-1391.8,-9902.1,-1404.5,-9798.2,-1504.6,-9758.3,-1545.7,-9762.8,-1552.8,-9753.6,-1561.6,-9769.1,-1578.8,-9968.0,-1383.0,-10026.4,-1318.3,-10004.2,-1295.1,-9988.4,-1311.9,-9991.5,-1314.6,-9911.3,-1398.5,-9906.7,-1394.2,-9903.7,-1396.8,-9893.0,-1386.8]],
  ["earth",[-6425.8,4008.1,-6316.5,3918.0,-6392.4,3820.9,-6434.5,3779.1,-6547.9,3688.1,-6618.9,3615.0,-6806.9,3799.0,-6828.4,3829.2,-6783.4,3870.4,-6696.5,3944.6,-6601.4,4037.3,-6578.7,4063.2,-6549.2,4091.4,-6530.3,4098.7,-6512.1,4094.4,-6488.6,4084.1,-6465.7,4043.9,-6454.5,4029.0,-6425.8,4008.1]],
  ["substation",[1229.7,-2857.8,1187.7,-2772.7,1242.2,-2746.1,1284.2,-2831.2,1229.7,-2857.8]],
  ["earth",[-4960.0,2148.2,-4945.0,2192.2,-4890.3,2173.8,-4905.4,2129.8,-4960.0,2148.2]],
  ["earth",[-873.1,2401.7,-762.3,2560.4,-635.2,2480.3,-745.0,2330.3,-873.1,2401.7]],
  ["earth",[-2794.0,2342.4,-2802.2,2350.7,-2763.4,2483.0,-2611.5,2438.5,-2608.6,2417.0,-2676.4,2349.4,-2702.4,2340.0,-2718.0,2339.7,-2776.5,2345.9,-2794.0,2342.4]],
  ["earth",[-7380.0,4518.4,-7455.3,4442.4,-7518.6,4505.3,-7432.6,4588.6,-7379.0,4537.2,-7389.3,4527.2,-7380.0,4518.4]],
  ["earth",[-8035.9,5247.4,-7986.0,5195.2,-8094.1,5086.9,-8147.7,5138.9,-8035.9,5247.4]],
  ["earth",[-8275.8,4843.7,-8098.2,5025.0,-8093.3,5026.8,-8079.2,5024.6,-8023.2,4967.7,-8104.1,4886.7,-8082.2,4864.9,-8138.2,4811.6,-8150.0,4823.4,-8204.0,4770.3,-8275.8,4843.7]],
  ["earth",[-5711.6,5041.0,-5578.1,5148.8,-5454.3,4975.1,-5584.0,4876.1,-5711.6,5041.0]],
  ["earth",[-5851.1,3455.7,-5787.9,3520.8,-5677.7,3409.6,-5737.4,3349.0,-5851.1,3455.7]],
  ["earth",[-8147.7,5138.9,-8098.7,5091.3,-8209.7,4975.1,-8261.2,5028.4,-8147.7,5138.9]],
  ["earth",[1247.9,-351.2,1194.8,-336.1,1212.3,-275.3,1265.4,-290.4,1247.9,-351.2]],
  ["earth",[302.9,-2026.9,390.5,-2038.7,404.6,-2129.2,395.1,-2141.9,384.3,-2151.9,364.0,-2153.4,353.5,-2148.8,324.3,-2130.5,311.4,-2131.3,306.9,-2107.5,303.6,-2074.7,302.9,-2026.9]],
  ["earth",[-8047.4,6262.3,-8117.1,6191.6,-8045.3,6122.2,-8100.9,6069.7,-7978.2,5952.0,-8104.6,5825.7,-8339.4,6074.2,-8129.9,6336.2,-8047.4,6262.3]],
  ["earth",[-8055.2,6112.2,-7926.5,5990.1,-7971.0,5945.5,-8100.9,6069.7,-8055.2,6112.2]],
  ["earth",[-1564.2,2641.9,-1530.1,2731.5,-1482.9,2904.0,-1369.2,2871.3,-1420.0,2716.1,-1498.8,2499.1,-1614.2,2535.9,-1579.1,2635.5,-1569.1,2637.3,-1564.2,2641.9]],
  ["earth",[-998.2,2678.8,-1083.6,2542.0,-1162.7,2577.8,-1157.9,2588.8,-1156.4,2604.9,-1159.9,2635.9,-1154.3,2648.9,-1134.5,2672.0,-1123.2,2691.9,-1147.7,2707.1,-1120.2,2755.1,-998.2,2678.8]],
  ["earth",[1193.3,1163.9,1268.0,1037.6,1143.8,977.5,1098.9,1067.2,1117.2,1079.3,1170.0,1129.9,1193.3,1163.9]],
  ["earth",[-7988.3,4989.6,-7936.2,5041.7,-7891.2,4997.3,-7943.4,4945.2,-7988.3,4989.6]],
  ["earth",[-5360.9,3421.0,-5112.6,3752.1,-4809.5,3554.0,-5026.7,3213.6,-5360.9,3421.0]],
  ["earth",[-2757.9,2952.2,-2736.6,3019.2,-2729.9,3025.0,-2687.6,3011.6,-2709.4,2938.8,-2757.9,2952.2]],
  ["earth",[1621.2,-1333.6,1691.4,-1415.8,1676.8,-1430.9,1652.4,-1477.5,1613.4,-1433.9,1613.3,-1408.2,1609.4,-1396.7,1604.0,-1386.5,1585.5,-1363.8,1621.2,-1333.6]],
  ["earth",[-232.3,5089.1,-199.9,5102.2,-76.3,5052.6,-150.8,4915.0,-173.8,4925.6,-283.3,5044.5,-232.3,5089.1]],
  ["earth",[-353.9,5235.6,-321.8,5269.8,-247.2,5176.3,-235.4,5128.4,-222.8,5110.8,-199.9,5102.2,-232.3,5089.1,-353.9,5235.6]],
  ["earth",[-6186.6,4792.7,-6257.9,4781.9,-6198.3,4939.8,-6180.7,4969.8,-6166.0,4986.3,-6064.2,5069.5,-6051.7,5071.3,-6043.2,5066.8,-5965.4,4959.6,-6174.5,4798.3,-6186.6,4792.7]],
  ["earth",[-6568.8,4365.5,-6372.1,4562.3,-6347.1,4592.7,-6307.3,4661.0,-6244.2,4608.9,-6544.9,4343.6,-6568.8,4365.5]],
  ["earth",[-5653.4,4806.3,-5571.6,4863.2,-5506.2,4775.7,-5554.6,4738.9,-5557.4,4734.7,-5552.7,4725.9,-5612.6,4679.8,-5689.4,4778.8,-5653.4,4806.3]],
  ["earth",[-1930.8,-2705.0,-1878.0,-2776.0,-2082.5,-2777.1,-2095.8,-2705.5,-1930.8,-2705.0]],
  ["earth",[-1763.3,3159.2,-1732.4,3247.2,-1727.3,3252.3,-1722.4,3254.7,-1715.8,3253.8,-1652.3,3227.5,-1685.3,3150.8,-1763.3,3159.2]],
  ["earth",[-6455.1,3710.6,-6218.5,3516.3,-6247.6,3477.2,-6205.8,3442.0,-6307.4,3335.6,-6446.9,3445.3,-6588.6,3569.3,-6587.9,3590.2,-6533.8,3646.3,-6510.2,3667.4,-6455.1,3710.6]],
  ["earth",[298.0,2805.0,404.4,2931.5,400.4,2913.5,405.7,2894.7,564.3,2727.2,555.0,2720.7,298.0,2805.0]],
  ["earth",[-205.8,-2124.0,-220.8,-2063.5,-199.1,-2056.0,-193.9,-2063.8,-170.3,-2086.6,-205.8,-2124.0]],
  ["earth",[-7638.4,5475.0,-7527.6,5363.6,-7558.7,5335.6,-7526.7,5299.0,-7361.1,4979.9,-7412.9,4929.3,-7445.5,4957.8,-7501.0,5015.7,-7504.6,5013.0,-7726.5,5268.4,-7719.4,5275.8,-7778.1,5341.9,-7638.4,5475.0]],
  ["earth",[-6780.9,4869.9,-6861.3,4861.7,-6957.9,4860.0,-6975.3,4912.2,-7018.4,4898.5,-7088.7,4929.6,-7165.2,4941.2,-7161.3,4978.0,-7084.4,4966.8,-7036.0,4976.7,-6863.4,5034.0,-6869.4,5062.4,-6767.9,5087.8,-6763.0,5064.0,-6699.8,5080.2,-6653.5,4900.4,-6780.9,4869.9]],
  ["earth",[-2950.4,2636.4,-2761.3,2583.3,-2779.3,2524.5,-2963.9,2580.7,-2950.4,2636.4]],
  ["earth",[-5966.8,2380.7,-5887.2,2443.3,-5842.2,2383.0,-5772.6,2279.3,-5799.9,2264.9,-5824.8,2258.3,-5847.4,2257.9,-5875.8,2263.3,-5897.2,2271.4,-5915.9,2284.7,-5930.1,2298.8,-5942.7,2317.4,-5954.1,2338.2,-5961.4,2358.2,-5966.8,2380.7]],
  ["earth",[904.2,1952.1,942.3,1988.8,956.8,1973.9,979.8,1994.1,933.8,2053.7,959.2,2064.0,1060.5,1942.1,977.5,1875.8,920.2,1937.2,904.2,1952.1]],
  ["earth",[-151.6,173.0,-108.6,157.6,-105.1,154.0,-103.8,147.1,-153.2,15.0,-155.9,11.2,-160.2,10.2,-205.8,27.3,-208.8,32.8,-161.8,164.5,-158.6,171.1,-151.6,173.0]],
  ["earth",[-258.9,-110.7,-213.5,9.9,-209.1,10.7,-169.7,-3.7,-165.6,-7.4,-208.1,-124.1,-210.0,-127.4,-213.5,-128.4,-257.4,-112.6,-258.9,-110.7]],
  ["earth",[-63.1,229.5,-41.3,289.3,-38.9,291.5,-34.8,291.5,24.3,270.3,1.1,206.5,-63.1,229.5]],
  ["earth",[-6.0,-230.3,-22.6,-275.6,-144.3,-231.2,-125.7,-180.7,-8.7,-223.2,-6.1,-226.1,-6.0,-230.3]],
  ["earth",[-956.7,-296.2,-923.2,-305.1,-910.5,-312.5,-882.0,-336.2,-878.9,-340.0,-876.5,-347.9,-878.9,-358.6,-897.0,-390.0,-915.7,-414.7,-930.3,-458.9,-982.3,-423.5,-1009.3,-409.9,-965.6,-296.7,-956.7,-296.2]],
  ["earth",[-747.8,413.8,-798.8,427.9,-821.0,430.7,-831.9,434.1,-859.1,447.1,-864.2,446.3,-867.9,436.3,-872.7,433.1,-880.4,434.1,-894.7,440.4,-858.5,543.4,-869.8,547.4,-864.1,563.4,-838.3,568.5,-721.6,605.6,-709.6,608.6,-696.7,608.1,-690.2,604.7,-686.7,600.5,-683.7,592.4,-683.7,585.0,-737.7,435.9,-740.3,436.7,-747.8,413.8]],
  ["earth",[-1481.4,902.5,-1469.6,937.5,-1424.4,907.3,-1422.9,904.2,-1430.2,883.9,-1481.4,902.5]],
  ["earth",[-1544.9,638.4,-1505.7,751.5,-1467.3,737.7,-1508.3,625.2,-1544.9,638.4]],
  ["reeds",[3750,640,3774,716,3826,729,3840,766,4044,762,4056,790,4045,842,4072,850,4113,833,4143,880,4165,872,4210,806,4210,763,4158,761,4138,729,4138,638,4157,648,4174,712,4208,743,4209,691,4187,690,4149,621,4127,610,4116,666,4031,691,3990,761,3904,746,3899,721,3847,700,3822,720,3774,676,3770,623,3757,620,3750,640]],
  ["reeds",[3323,-250,3365,-278,3395,-278,3415,-215,3401,-151,3472,-170,3584,-10,3590,-39,3399,-289,3348,-280,3323,-250]],
  ["reeds",[3517,-180,3514,-220,3546,-234,3573,-190,3621,-166,3648,-130,3731,-143,3797,-100,3836,-96,3851,-41,3886,-75,3922,-74,3885,-92,3857,-140,3863,-112,3841,-100,3749,-142,3740,-176,3758,-196,3740,-193,3784,-202,3760,-218,3707,-190,3642,-190,3615,-202,3599,-239,3572,-230,3548,-250,3565,-229,3536,-262,3560,-283,3549,-339,3511,-339,3487,-290,3464,-294,3441,-329,3450,-273,3481,-259,3517,-180]],
  ["reeds",[3699,-800,3723,-860,3755,-845,3731,-801,3789,-801,3830,-853,3812,-867,3810,-908,3832,-930,3882,-920,3897,-932,3901,-899,3938,-930,3991,-914,3990,-892,3932,-838,3891,-829,3871,-681,3897,-734,3899,-796,3916,-803,3952,-720,3998,-730,4087,-680,4090,-696,4003,-751,4041,-793,4113,-788,4153,-720,4171,-750,4209,-761,4210,-805,4190,-793,4185,-760,4153,-756,4116,-827,4095,-828,4097,-848,4124,-856,4146,-830,4170,-868,4188,-852,4209,-889,4173,-890,4143,-864,4089,-870,4076,-887,4210,-966,4209,-1039,4131,-1006,4111,-1016,4049,-1002,3967,-1029,3900,-1024,3878,-1050,3840,-1060,3860,-1083,3859,-1139,3822,-1162,3840,-1242,4021,-1374,4039,-1429,3991,-1389,3982,-1360,3951,-1359,3926,-1324,3821,-1259,3806,-1194,3780,-1187,3789,-1140,3768,-1142,3771,-1041,3801,-1082,3840,-1041,3901,-1014,3930,-944,3822,-960,3794,-974,3779,-1009,3761,-1009,3765,-960,3806,-952,3806,-940,3731,-899,3710,-868,3691,-869,3699,-800]],
  ["reeds",[3283,-3690,3283,-3620,3322,-3650,3386,-3656,3391,-3631,3411,-3591,3430,-3568,3431,-3537,3370,-3543,3420,-3518,3479,-3543,3484,-3598,3510,-3627,3444,-3663,3429,-3724,3479,-3779,3454,-3784,3437,-3810,3341,-3819,3321,-3809,3312,-3738,3283,-3690]],
  ["reeds",[3402,-3512,3401,-3481,3481,-3371,3533,-3340,3591,-3271,3693,-3240,3729,-3240,3692,-3251,3763,-3245,3710,-3249,3763,-3230,3787,-3248,3816,-3210,3835,-3231,3848,-3254,3827,-3274,3811,-3340,3891,-3444,3844,-3450,3900,-3455,3877,-3485,3900,-3470,3889,-3496,3900,-3565,3893,-3568,3802,-3510,3750,-3527,3708,-3459,3685,-3449,3627,-3490,3522,-3500,3483,-3532,3430,-3510,3471,-3474,3499,-3419,3548,-3429,3563,-3408,3541,-3399,3542,-3381,3566,-3362,3555,-3392,3589,-3390,3600,-3421,3606,-3369,3655,-3373,3672,-3346,3660,-3303,3696,-3293,3710,-3281,3684,-3260,3506,-3380,3480,-3437,3466,-3430,3402,-3512]],
  ["reeds",[3838,-3212,3946,-3187,3922,-3168,3932,-3164,3861,-3179,3883,-3150,3997,-3160,4032,-3190,4065,-3195,4133,-3172,4160,-3183,4157,-3227,4134,-3237,4127,-3270,4030,-3237,3945,-3164,3969,-3204,3999,-3217,4011,-3225,3970,-3242,3943,-3290,3877,-3235,3855,-3242,3838,-3212]],
  ["reeds",[2750,1837,2809,1839,2942,1740,3042,1700,3237,1670,3305,1635,3437,1650,3562,1530,3597,1530,3642,1500,3687,1500,3772,1460,3887,1450,3922,1430,3947,1440,3982,1400,4069,1379,4130,1326,4108,1320,3938,1390,3539,1504,3489,1576,3427,1590,3390,1620,3339,1623,3303,1580,3278,1610,3248,1600,3158,1650,2994,1650,2863,1724,2842,1774,2782,1823,2754,1831,2740,1793,2750,1837]],
  ["reeds",[3250,-4288,3372,-4280,3410,-4242,3413,-4200,3491,-4232,3386,-4369,3366,-4304,3282,-4316,3250,-4288]],
  ["reeds",[3400,-4384,3553,-4192,3572,-4210,3415,-4410,3400,-4384]],
  ["reeds",[3530,-4170,3461,-4169,3485,-4085,3458,-4060,3381,-4059,3370,-4047,3381,-4011,3402,-4050,3467,-4050,3489,-4031,3520,-4063,3515,-4108,3579,-4110,3530,-4170]],
  ["reeds",[3563,-4174,3622,-4110,3662,-4110,3683,-4051,3725,-4082,3587,-4203,3563,-4174]],
  ["reeds",[3665,-4041,3640,-3987,3636,-3894,3521,-3849,3527,-3815,3607,-3845,3675,-3842,3675,-3859,3717,-3853,3741,-3830,3780,-3856,3769,-3894,3807,-3891,3822,-3914,3752,-3971,3728,-3970,3720,-3995,3665,-4041]],
  ["reeds",[3858,-3913,3883,-3911,3900,-3927,3897,-3949,3745,-4081,3713,-4029,3858,-3913]],
  ["reeds",[3931,-4000,3949,-4029,3907,-4014,3895,-4024,3898,-4046,3939,-4069,3897,-4090,3870,-4088,3873,-4068,3860,-4069,3849,-4109,3804,-4135,3752,-4095,3869,-3996,3931,-4000]],
  ["reeds",[3599,-4274,3566,-4312,3543,-4375,3475,-4414,3436,-4415,3589,-4214,3739,-4102,3776,-4161,3599,-4274]],
  ["reeds",[2359,-2410,2380,-2392,2371,-2337,2402,-2296,2439,-2311,2501,-2409,2538,-2410,2585,-2380,2648,-2380,2651,-2421,2762,-2432,2798,-2416,2808,-2450,2857,-2450,2925,-2495,2957,-2480,2985,-2525,3017,-2520,3092,-2560,3112,-2538,3091,-2511,3183,-2470,3219,-2471,3220,-2518,3272,-2560,3326,-2556,3331,-2526,3300,-2517,3311,-2501,3368,-2520,3397,-2500,3399,-2519,3370,-2528,3370,-2547,3418,-2570,3445,-2535,3441,-2486,3391,-2459,3382,-2420,3325,-2415,3322,-2452,3303,-2450,3292,-2410,3235,-2365,3167,-2400,3116,-2400,3104,-2383,3046,-2405,3069,-2439,3003,-2440,2956,-2384,2858,-2360,2824,-2364,2802,-2404,2791,-2361,2810,-2347,2802,-2255,2855,-2292,2871,-2251,2936,-2226,2970,-2178,2967,-2141,2920,-2137,2940,-2110,2931,-2061,3011,-2124,3050,-2088,3047,-2031,3030,-2016,3076,-1976,3036,-1943,3044,-1920,3099,-1911,3100,-1943,3070,-2002,3075,-2049,3122,-2080,3166,-2076,3221,-1991,3342,-1961,3351,-1931,3379,-1921,3380,-1948,3345,-1996,3369,-2043,3419,-2031,3406,-2044,3427,-2070,3384,-2080,3409,-2159,3239,-2178,3224,-2239,3240,-2252,3247,-2305,3298,-2356,3354,-2363,3370,-2402,3386,-2392,3427,-2429,3549,-2471,3556,-2527,3500,-2553,3504,-2586,3530,-2605,3509,-2626,3517,-2660,3391,-2659,3375,-2648,3370,-2578,3317,-2630,3281,-2630,3268,-2608,3251,-2615,3254,-2646,3280,-2663,3267,-2690,3195,-2675,3127,-2700,3033,-2700,2933,-2690,2875,-2665,2767,-2690,2613,-2690,2571,-2669,2581,-2610,2562,-2600,2528,-2630,2499,-2689,2463,-2690,2440,-2647,2445,-2605,2535,-2584,2548,-2565,2520,-2543,2551,-2510,2507,-2480,2477,-2500,2443,-2500,2445,-2487,2330,-2500,2320,-2484,2355,-2460,2359,-2410]],
  ["reeds",[3242,-778,3180,-794,3203,-772,3237,-771,3199,-782,3247,-771,3268,-755,3269,-721,3230,-649,3240,-537,3261,-491,3385,-428,3449,-361,3450,-387,3429,-409,3340,-467,3352,-499,3325,-501,3276,-550,3290,-590,3349,-571,3298,-602,3329,-621,3329,-659,3306,-624,3271,-649,3264,-609,3242,-615,3262,-695,3290,-704,3283,-738,3319,-741,3319,-769,3307,-780,3303,-780,3298,-778,3288,-778,3278,-795,3261,-789,3252,-778,3242,-778]],
  ["reeds",[3290,-4007,3321,-3881,3343,-3870,3399,-3871,3404,-3906,3440,-3923,3439,-3939,3403,-3950,3396,-3924,3356,-3919,3349,-3969,3307,-4010,3290,-4007]],
  ["reeds",[3093,-4239,3179,-4171,3161,-4161,3253,-4040,3273,-4080,3319,-4061,3334,-4106,3360,-4123,3340,-4153,3360,-4183,3347,-4230,3317,-4162,3302,-4158,3279,-4179,3194,-4204,3149,-4246,3149,-4269,3133,-4270,3093,-4239]],
  ["reeds",[3194,87,3220,207,3349,279,3291,218,3294,154,3330,144,3329,131,3264,136,3210,68,3212,38,3194,87]],
  ["reeds",[1798,-2996,1831,-2891,1895,-2870,1920,-2891,1920,-2926,1943,-2928,1961,-2910,1977,-2920,1969,-2939,1915,-2965,1950,-3003,1929,-3119,1895,-3108,1940,-3053,1901,-3029,1873,-2980,1849,-2990,1860,-3077,1847,-3090,1798,-2996]],
  ["reeds",[880,-3883,899,-3887,903,-3858,881,-3849,880,-3824,936,-3773,934,-3748,870,-3687,890,-3669,881,-3611,912,-3609,920,-3582,1027,-3478,1044,-3402,1114,-3419,1146,-3406,1160,-3358,1150,-3323,1187,-3316,1190,-3273,1243,-3213,1263,-3164,1252,-3130,1267,-3110,1314,-3131,1311,-3091,1327,-3107,1370,-3106,1419,-3051,1470,-3147,1410,-3178,1398,-3210,1457,-3220,1473,-3240,1496,-3236,1542,-3180,1571,-3101,1608,-3101,1650,-3155,1564,-3194,1549,-3229,1464,-3264,1459,-3299,1436,-3299,1399,-3409,1360,-3472,1373,-3500,1413,-3470,1456,-3466,1471,-3361,1507,-3360,1529,-3381,1520,-3430,1538,-3442,1600,-3398,1571,-3379,1571,-3361,1623,-3340,1686,-3346,1686,-3324,1640,-3297,1650,-3272,1630,-3247,1630,-3213,1641,-3201,1673,-3190,1744,-3200,1770,-3222,1809,-3191,1820,-3257,1739,-3379,1684,-3404,1472,-3620,1410,-3648,1389,-3689,1288,-3740,1286,-3791,1340,-3773,1330,-3847,1323,-3821,1319,-3889,1288,-3858,1250,-3912,1260,-3933,1264,-3956,1304,-3971,1339,-4083,1397,-4070,1439,-4101,1347,-4098,1370,-4153,1472,-4240,1490,-4242,1521,-4201,1539,-4201,1578,-4314,1609,-4321,1622,-4342,1598,-4329,1624,-4347,1679,-4374,1654,-4360,1680,-4363,1688,-4410,1719,-4411,1732,-4432,1687,-4423,1626,-4354,1567,-4330,1527,-4249,1505,-4290,1470,-4290,1385,-4232,1302,-4205,1058,-4050,988,-4025,875,-3948,880,-3883]],
  ["reeds",[1206,3306,1203,3400,1270,3257,1302,3230,1337,3240,1399,3209,1439,3179,1438,3158,1393,3200,1281,3211,1240,3242,1206,3306]],
  ["reeds",[1440,3137,1450,3103,1429,3041,1408,3030,1399,3001,1340,2967,1350,2893,1320,2868,1320,2812,1350,2728,1409,2719,1457,2660,1499,2649,1509,2630,1361,2681,1312,2770,1293,2894,1300,3038,1348,3130,1341,3148,1440,3137]],
  ["reeds",[1553,2570,1739,2479,1810,2385,1766,2381,1746,2436,1709,2465,1684,2441,1645,2503,1601,2491,1553,2570]],
  ["reeds",[419,5845,433,5860,508,5850,556,5874,583,5910,787,5910,849,5869,860,5773,813,5870,728,5900,602,5900,574,5893,545,5850,419,5845]],
  ["reeds",[-1811,5625,-1757,5660,-1723,5660,-1641,5629,-1640,5613,-1693,5560,-1735,5554,-1753,5543,-1751,5521,-1767,5520,-1811,5625]],
  ["reeds",[-4070,5677,-3961,5679,-3890,5607,-3921,5541,-3930,5562,-3917,5586,-3944,5631,-4067,5632,-4070,5677]],
  ["reeds",[-4631,-4107,-4634,-4058,-4495,-4006,-4390,-3923,-4335,-3800,-4125,-3790,-4070,-3845,-4060,-3907,-4122,-3974,-4101,-4009,-4198,-4000,-4243,-4022,-4251,-4089,-4279,-4095,-4280,-4132,-4335,-4230,-4376,-4234,-4515,-4146,-4631,-4107]],
  ["reeds",[-4579,-4229,-4679,-4161,-4535,-4212,-4311,-4349,-4349,-4359,-4472,-4260,-4579,-4229]],
  ["reeds",[-4680,6337,-4630,6361,-4619,6340,-4647,6330,-4621,6327,-4626,6314,-4611,6346,-4618,6370,-4548,6367,-4470,6387,-4471,6351,-4501,6311,-4542,6300,-4551,6261,-4583,6230,-4669,6241,-4654,6317,-4680,6337]],
  ["reeds",[-7139,-3799,-7240,-3723,-7108,-3750,-6833,-3770,-6750,-3787,-6777,-3800,-6808,-3780,-6836,-3794,-6863,-3860,-6899,-3859,-6919,-3849,-6926,-3819,-6985,-3805,-7010,-3822,-7011,-3849,-7037,-3850,-7084,-3804,-7139,-3799]],
  ["reeds",[-7673,-3610,-7548,-3640,-7270,-3717,-7337,-3720,-7412,-3690,-7448,-3690,-7477,-3710,-7502,-3690,-7599,-3669,-7633,-3620,-7656,-3624,-7661,-3649,-7689,-3649,-7673,-3610]],
  ["reeds",[-8108,-3450,-8110,-3423,-8095,-3410,-7871,-3549,-7913,-3560,-7949,-3549,-8004,-3484,-8077,-3480,-8108,-3450]],
  ["reeds",[-8197,-3220,-8130,-3335,-8143,-3410,-8179,-3409,-8160,-3342,-8220,-3297,-8210,-3262,-8226,-3240,-8197,-3220]],
  ["reeds",[-9717,-1540,-9710,-1530,-9645,-1582,-9438,-1785,-9368,-1882,-9429,-1849,-9485,-1772,-9519,-1759,-9545,-1702,-9579,-1699,-9615,-1642,-9659,-1629,-9679,-1609,-9682,-1575,-9717,-1540]],
  ["reeds",[-10543,-2120,-10478,-2225,-10441,-2251,-10418,-2335,-10381,-2361,-10343,-2420,-10312,-2405,-10309,-2361,-10281,-2371,-10268,-2445,-10191,-2531,-10070,-2753,-10090,-2822,-10078,-2875,-10048,-2892,-10030,-2862,-10049,-2821,-10021,-2831,-9998,-2895,-9941,-2971,-9920,-3043,-9920,-3137,-9971,-3136,-9968,-3175,-9935,-3235,-9912,-3225,-9899,-3181,-9861,-3201,-9860,-3247,-9885,-3285,-9868,-3300,-9821,-3301,-9788,-3425,-9680,-3633,-9660,-3717,-9706,-3744,-9715,-3775,-9676,-3886,-9661,-3891,-9628,-3965,-9608,-3972,-9583,-3950,-9550,-3983,-9551,-3999,-9567,-4000,-9615,-3975,-9631,-4000,-9590,-4063,-9571,-4149,-9585,-4150,-9967,-3268,-10040,-3072,-10022,-3045,-10066,-3001,-10152,-2765,-10252,-2595,-10610,-2137,-10599,-2120,-10543,-2120]],
  ["reeds",[-10322,-765,-10369,-680,-10171,-951,-10151,-1009,-10234,-914,-10299,-869,-10320,-827,-10322,-765]],
]
const powerRoutes = [
  [-10810.0,3781.9,-10713.1,3685.9,-10616.1,3589.9,-10519.2,3493.9,-10422.3,3397.9,-10325.3,3301.9,-10228.4,3205.9,-10131.5,3109.9,-10034.5,3013.9,-9937.6,2917.9,-9840.7,2821.9,-9743.8,2725.9],
  [-2694.1,4953.5,-2603.1,4981.8,-2512.1,5010.2,-2421.0,5038.6,-2348.4,4968.9,-2275.7,4899.2,-2203.1,4829.6,-2118.3,4743.4,-2033.5,4657.2],
  [-2538.1,3526.1,-2558.7,3483.3,-2504.3,3465.1,-2462.3,3591.2,-2409.9,3719.9,-2357.6,3848.5,-2305.2,3977.1,-2252.9,4105.7,-2200.5,4234.4],
  [-2381.5,5046.1,-2285.6,4956.6,-2189.6,4867.1,-2093.6,4777.6,-1997.7,4688.1,-1901.7,4598.6,-1805.7,4509.2,-1721.6,4454.1,-1637.5,4399.0,-1553.5,4344.0,-1437.8,4385.7,-1322.0,4427.5,-1206.3,4469.2,-1090.2,4513.0,-974.0,4556.8,-858.9,4505.2,-743.9,4453.6,-651.3,4355.2,-558.7,4256.8,-466.1,4158.5,-373.5,4060.1,-280.9,3961.7,-188.3,3863.4,-95.7,3765.0,-3.2,3666.6,89.4,3568.2,182.0,3469.9,261.4,3361.7,340.8,3253.6,420.3,3145.5,499.7,3037.4,579.1,2929.3,648.0,2837.1,716.8,2744.8,785.7,2652.6,854.5,2560.4,923.4,2468.2,996.1,2409.3,1068.9,2350.4,1141.6,2291.4,1211.3,2213.8,1280.9,2136.2,1350.6,2058.5,1424.2,2003.0,1497.9,1947.5,1609.7,1880.5,1721.5,1813.5,1833.3,1746.6,1945.1,1679.6,2048.4,1619.5,2151.7,1559.4,2234.0,1500.5,2316.2,1441.7,2398.8,1389.0,2481.4,1336.2,2564.0,1283.5,2690.7,1296.2,2817.4,1308.9,2941.7,1323.2,3066.1,1337.6,3190.4,1351.9,3314.7,1366.3,3412.8,1283.5,3510.9,1200.8,3600.0,1201.1,3689.0,1201.4,3808.8,1189.6,3928.5,1177.8,3993.1,1138.1,4057.7,1098.3,4074.2,1019.7,4090.6,941.1,4150.3,859.1,4210.0,777.0],
  [-10810.0,6162.6,-10786.9,6195.0,-10712.7,6271.2,-10638.5,6347.5,-10564.3,6423.7,-10490.1,6500.0],
  [-5963.9,6500.0,-5878.2,6425.9,-5792.6,6351.8,-5706.9,6277.7,-5621.3,6203.6,-5536.9,6128.7,-5452.5,6053.8,-5368.2,5979.0,-5283.8,5904.1,-5199.4,5829.2,-5110.2,5751.5,-5020.9,5673.8,-4931.6,5596.1,-4842.4,5518.5,-4753.1,5440.8,-4666.3,5364.2,-4579.5,5287.5,-4492.7,5210.9,-4405.9,5134.3,-4319.1,5057.7,-4246.4,5065.6,-4173.6,5073.5,-4037.6,5083.5,-3901.6,5093.4,-3765.5,5103.3,-3629.5,5113.3,-3493.5,5123.2,-3370.6,5133.2,-3247.8,5143.2,-3125.0,5153.2,-3002.2,5163.2,-2879.4,5173.2,-2756.6,5183.2,-2633.7,5193.2,-2536.3,5198.6,-2438.8,5204.0,-2341.4,5209.4,-2215.6,5219.4,-2089.8,5229.5,-1964.0,5239.6,-1838.2,5249.6,-1712.4,5259.7,-1586.6,5269.8,-1460.8,5279.8,-1335.0,5289.9,-1209.2,5300.0,-1083.4,5310.0,-944.0,5320.7,-804.6,5331.4,-665.2,5342.1,-525.8,5352.7,-386.4,5363.4,-247.0,5374.1,-107.6,5384.8,31.8,5395.4,171.1,5406.1,310.5,5416.8,449.9,5427.5,589.3,5438.1,724.1,5445.0,858.8,5451.9,993.5,5458.8,1128.3,5465.6,1263.0,5472.5,1397.7,5479.4,1532.5,5486.3,1667.2,5493.1,1802.0,5500.0,1936.7,5506.9,2060.7,5517.7,2184.7,5528.6,2295.5,5470.9,2406.3,5413.2,2517.1,5355.5,2627.9,5297.8,2738.8,5240.1,2844.3,5182.2,2949.9,5124.4,3055.5,5066.5,3161.1,5008.7,3274.7,4948.2,3388.4,4887.7,3502.1,4827.2,3615.8,4766.8,3729.5,4706.3,3843.1,4645.8,3919.1,4594.8,3995.0,4543.9,4102.5,4468.7,4210.0,4393.6],
  [-2772.1,4924.8,-2730.1,4937.6,-2694.1,4953.5],
  [-2548.9,3553.0,-2539.1,3574.5,-2510.2,3620.3],
  [-1341.8,2121.0,-1267.8,2065.3,-1193.7,2009.7,-1117.8,1955.9,-1041.8,1902.2,-929.0,1823.9,-816.2,1745.6,-703.5,1667.3,-590.7,1589.0,-477.9,1510.7,-365.1,1432.4,-252.3,1354.1,-139.6,1275.8,-26.8,1197.6,86.0,1119.3,198.8,1041.0,283.6,959.6],
  [-4513.8,4034.0,-4452.3,3919.3,-4443.0,3832.9,-4433.6,3746.5,-4453.9,3678.2,-4474.1,3609.9,-4538.7,3538.2],
  [-4536.1,4021.5,-4468.7,3908.1,-4465.6,3813.4,-4466.8,3729.4,-4496.6,3624.2,-4526.4,3518.9],
  [-4526.4,3518.9,-4560.7,3424.9,-4595.0,3330.9,-4629.2,3236.9,-4657.9,3163.8,-4686.6,3090.8,-4712.6,3012.4,-4738.6,2934.0,-4866.4,2980.4,-4994.2,3026.7,-5121.9,3073.0,-5224.3,3151.7,-5326.7,3230.4,-5429.0,3309.1,-5531.4,3387.8,-5633.7,3466.5,-5736.1,3545.2,-5838.5,3623.9],
  [-4538.7,3538.2,-4580.4,3424.6,-4622.1,3311.1,-4663.7,3197.5,-4705.4,3084.0,-4747.0,2970.5,-4865.5,3015.7,-4984.0,3061.0,-5102.5,3106.3,-5205.0,3188.4,-5307.5,3270.5,-5410.0,3352.7,-5512.5,3434.8,-5615.0,3516.9,-5695.6,3579.0,-5776.3,3641.2,-5844.6,3568.9],
  [-5838.5,3623.9,-5896.3,3670.7,-5954.1,3717.5,-6044.2,3787.6,-6134.4,3857.8,-6224.6,3928.0,-6314.8,3998.2,-6405.0,4068.4,-6480.9,4125.1,-6556.9,4181.7,-6632.9,4238.4,-6708.4,4162.5,-6783.9,4086.6,-6859.4,4010.8,-6935.0,3934.9,-7023.2,3847.8,-7111.5,3760.7,-7199.7,3673.6,-7287.9,3586.5,-7376.2,3499.4,-7472.0,3596.4,-7567.9,3693.4,-7663.7,3790.5,-7759.6,3887.5,-7855.4,3984.5,-7951.2,4081.6,-8034.3,4162.9,-8117.3,4244.3,-8200.4,4325.6,-8295.5,4421.8,-8390.6,4518.1,-8485.7,4614.3,-8580.8,4710.5,-8675.9,4806.8,-8771.1,4903.0,-8866.2,4999.2,-8961.3,5095.5,-9056.4,5191.7,-9151.5,5287.9,-9246.6,5384.2,-9341.7,5480.4,-9438.1,5569.6,-9533.9,5669.0,-9629.7,5768.4,-9695.6,5863.1,-9785.7,5954.1,-9875.7,6045.1,-9965.7,6136.1,-10055.8,6227.0,-10145.8,6318.0,-10235.8,6409.0,-10325.9,6500.0],
  [-4956.3,2290.1,-4970.7,2228.7,-5016.5,2103.9,-5062.3,1979.1,-5157.0,1944.4,-5290.0,1984.7,-5423.0,2025.1,-5555.9,2065.4,-5669.0,2073.6,-5782.1,2081.9,-5899.2,2012.9,-5885.5,1954.7,-6014.8,1911.9,-6144.1,1869.0,-6273.4,1826.1,-6402.7,1783.2,-6532.0,1740.3,-6548.1,1631.2],
  [-2740.3,4965.8,-2780.8,4954.0,-2819.2,4949.4],
  [-4536.1,4021.5,-4620.3,4122.9,-4704.5,4224.3,-4766.1,4305.8,-4827.7,4387.3,-4889.3,4468.9,-4898.0,4562.0,-4906.8,4655.1,-4860.2,4753.9,-4813.6,4852.7,-4767.1,4951.5,-4631.6,4961.5,-4496.1,4971.5,-4360.6,4981.5,-4225.2,4991.6,-4089.7,5001.6,-3954.2,5011.6,-3818.8,5021.6,-3683.3,5031.6,-3547.8,5041.7,-3424.5,5018.1,-3301.2,4994.5,-3177.9,4970.9,-3054.6,4947.3,-2931.3,4923.8,-2808.1,4900.2],
  [-4513.8,4034.0,-4603.5,4132.0,-4693.2,4230.1,-4744.9,4298.8,-4796.5,4367.5,-4867.8,4469.2,-4879.0,4560.2,-4890.2,4651.1,-4853.0,4723.9,-4805.3,4829.7,-4757.6,4935.5,-4643.4,4942.4,-4529.1,4949.3,-4414.8,4956.2,-4300.5,4963.1,-4172.8,4972.7,-4045.1,4982.3,-3917.4,4991.9,-3789.7,5001.5,-3673.1,5011.8,-3556.5,5022.2,-3422.1,4995.8,-3287.6,4969.3,-3153.2,4942.9,-3018.8,4916.5,-2919.8,4844.7,-2820.8,4772.8,-2747.3,4798.2,-2673.9,4823.5,-2614.4,4870.2,-2517.9,4939.6,-2421.5,5009.1,-2356.6,4938.8,-2291.8,4868.5,-2227.0,4798.2,-2146.6,4714.1,-2066.2,4630.0,-2097.5,4565.7,-2128.9,4501.4,-2179.9,4390.0,-2230.9,4278.5,-2200.5,4234.4],
  [-9588.8,1345.7,-9501.5,1257.1,-9414.2,1168.5,-9327.0,1079.8,-9239.7,991.2,-9152.4,902.6,-9065.1,814.0,-8975.8,721.7,-8886.4,629.4,-8797.0,537.1,-8707.7,444.8,-8618.3,352.5,-8528.9,260.2,-8439.5,167.9,-8339.3,171.2,-8239.0,174.5,-8138.7,177.7,-8061.8,253.9,-7984.8,330.0,-7907.9,406.2,-7842.9,466.9,-7778.0,527.6],
  [-9466.5,-38.2,-9380.9,46.4,-9295.3,130.9,-9209.7,215.5,-9124.1,300.0,-9038.5,384.6,-8952.9,469.1,-8867.3,553.6,-8780.5,465.7,-8693.7,377.8,-8607.0,289.8,-8520.2,201.9,-8433.5,113.9,-8330.9,113.9,-8228.2,113.9,-8125.6,113.9,-8034.9,201.4,-7944.2,288.9,-7853.5,376.4],
  [-7598.6,434.2,-7676.0,360.6,-7753.4,286.9,-7656.7,200.4,-7560.1,113.8,-7463.5,27.2,-7364.2,-65.9,-7265.0,-158.9,-7165.7,-252.0,-7066.4,-345.1,-6967.2,-438.1,-6867.9,-531.2,-6768.6,-624.3,-6669.3,-717.3,-6570.1,-810.4,-6470.8,-903.5,-6371.5,-996.5,-6272.2,-1089.6],
  [-7603.7,605.2,-7672.6,533.2,-7741.5,461.2],
  [-51.9,-3817.7,-98.3,-3768.2,-181.3,-3708.6,-211.1,-3623.4,-297.1,-3594.9],
  [-10810.0,3899.2,-10719.4,3808.8,-10628.7,3718.4,-10538.1,3628.0,-10447.4,3537.6,-10356.8,3447.2,-10266.1,3356.8,-10167.9,3260.5,-10069.7,3164.3,-9971.5,3068.0,-9873.3,2971.7,-9775.1,2875.5,-9682.7,2787.2,-9590.2,2698.9],
  [-10810.0,3847.8,-10717.5,3755.4,-10625.0,3663.0,-10532.6,3570.6,-10440.1,3478.2,-10347.6,3385.9,-10255.1,3293.5,-10162.6,3201.1,-10070.2,3108.7,-9977.7,3016.3,-9885.2,2923.9,-9792.7,2831.5,-9700.2,2739.1,-9607.8,2646.7,-9515.3,2554.4,-9422.8,2462.0,-9326.3,2363.5,-9229.8,2265.1,-9136.3,2172.5,-9042.9,2079.8,-8949.4,1987.2,-8855.9,1894.5,-8762.4,1801.9,-8669.0,1709.2,-8575.5,1616.5,-8482.0,1523.9,-8388.5,1431.2,-8295.1,1338.6,-8201.6,1245.9,-8108.1,1153.3,-8014.7,1060.6,-7921.2,968.0,-7827.7,875.3],
  [-10810.0,3648.8,-10712.9,3552.7],
  [-9350.0,2691.9,-9418.4,2620.0],
  [-10810.0,3675.9,-10738.3,3605.2,-10666.7,3534.6,-10595.0,3463.9,-10571.1,3404.9,-10508.0,3342.6,-10444.9,3280.2,-10363.6,3206.8,-10282.3,3133.5,-10370.2,3046.9,-10458.2,2960.4,-10546.1,2873.8,-10634.1,2787.3,-10722.0,2700.7,-10810.0,2614.2],
  [-10441.3,3328.3,-10345.6,3231.8,-10249.9,3135.3,-10154.2,3038.8,-10058.6,2942.4,-9962.9,2845.9,-9867.2,2749.4],
  [-10441.3,3328.3,-10523.1,3391.5,-10604.9,3454.6,-10658.9,3503.7,-10712.9,3552.7],
  [-10712.9,3552.7,-10662.0,3499.8,-10611.2,3446.9,-10526.2,3387.6,-10441.3,3328.3],
  [-9550.7,2725.8,-9590.2,2698.9],
  [-9590.2,2698.9,-9558.6,2733.7],
  [-8820.0,2744.1,-8849.2,2713.6,-8884.8,2745.2,-8864.0,2765.5],
  [-8896.2,2755.0,-8878.0,2779.5],
  [-8870.4,2771.9,-8896.2,2755.0],
  [-9898.9,2681.5,-9871.2,2708.5,-9859.9,2729.4],
  [-9801.2,1064.3,-9834.3,1097.2],
  [-9834.3,1097.2,-9910.2,1079.9,-9986.1,1062.6,-10059.0,989.4,-10132.0,916.3,-10204.9,843.1,-10225.4,863.5],
  [-9834.3,1097.2,-9827.4,1041.4,-9817.5,1030.1],
  [-927.0,-3801.4,-811.8,-3748.0,-696.7,-3694.7,-581.6,-3641.4,-461.3,-3576.7,-356.8,-3601.9,-252.4,-3627.1,-147.9,-3652.4,-42.5,-3647.2,62.8,-3642.1,168.1,-3637.0,266.2,-3604.8,364.3,-3572.5,473.7,-3532.8,583.1,-3493.1,692.6,-3453.4,800.2,-3394.0,907.8,-3334.7,1015.4,-3275.3,1048.7,-3198.9,1082.0,-3122.4,1144.1,-3031.2,1206.2,-2939.9,1268.3,-2848.6,1244.6,-2795.4],
  [-297.1,-3594.9,-376.9,-3577.0,-456.7,-3559.2,-579.2,-3617.8,-701.8,-3676.5,-824.4,-3735.1,-946.9,-3793.8,-1060.3,-3742.2,-1173.6,-3690.6,-1287.0,-3639.1],
  [-297.1,-3594.9,-202.5,-3613.6,-173.4,-3702.2,-109.2,-3756.7,-45.0,-3811.2],
  [-1307.4,-3618.5,-1340.2,-3704.8,-1237.8,-3735.7,-1135.5,-3766.6,-1033.2,-3797.5,-930.9,-3828.3,-820.4,-3786.8,-709.8,-3745.3,-612.6,-3698.6,-515.4,-3651.9,-418.2,-3605.1,-282.9,-3638.3,-147.5,-3671.5,-31.2,-3676.8,85.1,-3682.0,201.4,-3687.3,317.7,-3692.6,434.0,-3697.9,538.8,-3630.7,643.6,-3563.6,748.4,-3496.4,853.2,-3429.3,961.0,-3363.9,1068.9,-3298.6,1180.6,-3281.3,1292.2,-3264.1,1403.9,-3246.9,1515.5,-3229.6,1627.2,-3212.4,1735.9,-3162.8,1844.7,-3113.2,1951.8,-3028.5,2058.9,-2943.8,2166.1,-2859.1,2273.2,-2774.3,2380.3,-2689.6,2487.4,-2604.9,2612.7,-2606.5,2737.9,-2608.2,2863.1,-2609.8,2988.3,-2611.4,3113.5,-2613.1,3220.7,-2616.3,3327.9,-2619.4,3435.1,-2622.6,3536.9,-2553.2,3638.6,-2483.9,3740.3,-2414.6,3842.0,-2345.2,3943.7,-2275.9,4076.9,-2309.0,4210.0,-2342.1],
  [-1329.8,-3521.4,-1356.7,-3607.4,-1406.4,-3686.0],
  [-1310.9,-3526.5,-1319.9,-3555.9],
  [-1321.3,-3609.9,-1367.7,-3692.9,-1362.3,-3712.6,-1263.2,-3741.6,-1164.1,-3770.7,-1065.0,-3799.8,-991.2,-3823.9,-917.3,-3848.0],
  [-1301.8,-3529.4,-1314.0,-3571.1,-1321.3,-3609.9],
  [-1321.3,-3609.9,-1304.5,-3574.0,-1291.4,-3533.1],
  [-1272.5,-3538.7,-1284.6,-3580.1,-1307.4,-3618.5],
  [-1307.4,-3618.5,-1282.3,-3536.3],
  [-1253.6,-3545.1,-1287.0,-3639.1],
  [-1287.0,-3639.1,-1276.4,-3582.6,-1262.8,-3541.3],
  [-5942.7,-1424.7,-5841.6,-1519.4,-5740.6,-1614.1,-5639.6,-1708.8,-5538.5,-1803.5,-5437.5,-1898.1,-5336.4,-1992.8,-5235.4,-2087.5,-5134.4,-2182.2,-5033.3,-2276.9,-4932.3,-2371.6,-4831.3,-2466.2,-4730.2,-2560.9,-4629.2,-2655.6,-4528.2,-2750.3,-4427.1,-2845.0,-4326.1,-2939.7,-4225.1,-3034.3,-4124.0,-3129.0,-4023.0,-3223.7,-3922.0,-3318.4,-3786.6,-3322.3,-3651.2,-3326.2,-3515.8,-3330.1,-3380.5,-3334.0,-3245.1,-3337.9,-3109.7,-3341.9,-2974.4,-3345.8,-2839.0,-3349.7,-2703.6,-3353.6,-2568.2,-3357.5,-2441.7,-3395.6,-2315.1,-3433.6,-2188.5,-3471.7,-2062.0,-3509.8,-1935.4,-3547.8,-1808.9,-3585.9,-1682.3,-3623.9,-1555.7,-3662.0,-1429.2,-3700.1,-1371.5,-3722.1,-1259.3,-3756.6,-1147.1,-3791.2,-1034.9,-3825.7,-922.6,-3860.2,-792.5,-3897.9,-662.3,-3935.6,-549.3,-3961.3,-436.3,-3987.0,-323.4,-4012.6,-210.4,-4038.3,-97.4,-4063.9,-7.6,-4086.4,82.3,-4108.8,182.7,-4048.9,302.1,-3987.1,421.5,-3925.2,540.9,-3863.3,652.6,-3930.2,764.2,-3997.0,864.1,-4049.6,964.0,-4102.3,1063.9,-4154.9,1128.1,-4186.5,1192.4,-4218.0,1292.6,-4244.1,1373.5,-4276.1,1455.5,-4314.3,1537.5,-4352.4,1612.0,-4400.9],
  [-1406.4,-3686.0,-1347.3,-3612.6,-1319.2,-3523.7],
  [-7741.5,461.2,-7799.7,403.4,-7857.9,345.5,-7774.7,268.5,-7691.5,191.4,-7608.4,114.4,-7525.2,37.3,-7445.6,-39.6,-7366.0,-116.5,-7286.4,-193.4,-7200.2,-272.9,-7113.9,-352.5,-7038.8,-424.7,-6963.8,-496.9,-6863.3,-587.6,-6762.9,-678.3,-6676.6,-761.2,-6590.4,-844.1,-6504.2,-927.0,-6417.9,-1009.9,-6331.7,-1092.8,-6267.6,-1149.5,-6203.5,-1206.2,-6098.9,-1293.8,-5988.2,-1358.5,-5899.8,-1440.8,-5811.5,-1523.1,-5723.1,-1605.3,-5634.8,-1687.6,-5546.4,-1769.9,-5458.0,-1852.1,-5361.8,-1942.6,-5265.6,-2033.1,-5169.5,-2123.5,-5073.3,-2214.0,-4977.1,-2304.5,-4880.9,-2394.9,-4784.7,-2485.4,-4688.5,-2575.9,-4592.3,-2666.3,-4496.1,-2756.8,-4399.9,-2847.2,-4303.7,-2937.7,-4207.5,-3028.2,-4111.3,-3118.6,-4015.1,-3209.1,-3918.9,-3299.6,-3815.4,-3303.0,-3711.8,-3306.5,-3608.2,-3310.0,-3478.4,-3313.2,-3348.6,-3316.5,-3218.8,-3319.8,-3089.0,-3323.0,-2959.2,-3326.3,-2829.4,-3329.5,-2699.6,-3332.8,-2569.8,-3336.0,-2440.4,-3375.4,-2311.0,-3414.8,-2181.6,-3454.2,-2052.2,-3493.6,-1922.8,-3533.0,-1793.4,-3572.4,-1664.0,-3611.8,-1535.2,-3648.9,-1406.4,-3686.0],
  [-7741.5,461.2,-7661.9,530.1,-7596.9,597.6],
  [-7618.3,619.2,-7696.7,538.2,-7775.1,457.3,-7853.5,376.4],
  [-7853.5,376.4,-7765.6,459.5,-7677.8,542.7,-7610.9,612.7],
  [-7661.1,659.2,-7713.4,608.4,-7778.0,527.6],
  [-7778.0,527.6,-7716.2,589.7,-7654.4,651.8],
  [-1262.6,-3573.1,-1338.5,-3550.2],
  [-1334.6,-3537.2,-1258.1,-3559.2],
  [-2819.2,4949.4,-2933.7,4984.3,-3048.2,5019.2,-3162.7,5054.1,-3277.1,5089.1,-3416.2,5085.0,-3555.2,5080.9,-3682.2,5070.3,-3809.2,5059.7,-3936.1,5049.1,-4063.1,5038.5,-4190.0,5027.9,-4317.0,5017.3,-4414.7,5104.1,-4512.3,5190.8,-4612.9,5278.1,-4713.5,5365.4,-4814.1,5452.7,-4914.7,5539.9,-5015.3,5627.2,-5115.9,5714.5,-5216.5,5801.8,-5317.1,5889.0,-5417.7,5976.3,-5518.3,6063.6,-5618.9,6150.9,-5719.5,6238.2,-5820.1,6325.4,-5920.7,6412.7,-6021.3,6500.0],
  [-10428.9,6500.0,-10511.9,6416.6,-10595.0,6333.2,-10678.1,6249.7,-10761.1,6166.3,-10810.0,6092.2],
  [-2819.2,4949.4,-2743.4,4975.0],
  [-2789.1,4982.7,-2747.1,4995.2,-2704.0,5001.0],
  [-2795.4,5002.0,-2753.2,5014.1,-2710.8,5021.6],
  [-2531.9,5090.2,-2621.3,5055.9,-2710.8,5021.6],
  [-2704.0,5001.0,-2786.2,4972.8],
  [-2726.7,4917.1,-2767.7,4905.5,-2808.1,4900.2],
  [-2808.1,4900.2,-2771.4,4914.9,-2729.9,4926.7],
  [-2531.9,5090.2,-2492.5,5086.0,-2424.8,5069.9,-2381.5,5046.1],
  [-2381.5,5046.1,-2426.3,5059.8,-2494.8,5075.6,-2531.9,5090.2],
  [-2694.1,4953.5,-2733.2,4946.9,-2774.3,4934.4],
  [-2704.0,5001.0,-2585.8,5035.9,-2467.5,5070.9,-2349.2,5105.9,-2230.9,5140.9,-2112.6,5175.9,-2033.4,5187.3,-1954.1,5198.8,-1835.2,5207.7,-1716.2,5216.7,-1597.3,5225.7,-1478.4,5234.6,-1363.7,5244.5,-1249.0,5254.4,-1134.4,5264.3,-1019.7,5274.2,-885.5,5283.8,-751.2,5293.3,-616.9,5302.9,-482.7,5312.4,-348.4,5322.0,-214.1,5331.5,-91.8,5341.7,30.6,5351.8,153.0,5361.9,275.3,5372.1,397.7,5382.2,520.0,5392.4,658.4,5402.1,796.8,5411.8,896.6,5415.2,996.4,5418.6,1096.2,5422.0,1216.5,5428.9,1336.8,5435.9,1457.1,5442.8,1577.4,5449.7,1697.7,5456.6,1818.0,5463.6,1938.3,5470.5,2053.3,5479.0,2168.3,5487.5,2245.5,5447.2,2322.7,5406.9,2443.9,5339.9,2565.0,5272.9,2686.2,5205.8,2796.0,5148.1,2905.8,5090.3,3015.6,5032.6,3125.4,4974.8,3230.4,4918.4,3335.5,4861.9,3440.5,4805.4,3545.6,4748.9,3631.8,4699.2,3718.0,4649.5,3804.1,4599.7,3905.6,4527.7,4007.1,4455.7,4108.5,4383.6,4210.0,4311.6],
  [-2710.8,5021.6,-2792.0,4992.3],
  [-2033.5,4657.2,-1966.9,4597.0,-1900.3,4536.8,-1803.3,4452.4,-1706.3,4368.1,-1609.2,4283.8,-1483.5,4329.9,-1357.7,4376.1,-1231.9,4422.2,-1106.1,4468.4,-980.4,4514.5,-936.0,4425.9,-891.7,4337.3,-847.4,4248.8,-791.0,4140.2,-734.7,4031.7,-678.4,3923.2,-622.0,3814.6,-565.7,3706.1,-509.4,3597.6,-454.9,3489.5,-400.4,3381.4,-477.1,3278.2,-553.8,3175.0,-630.5,3071.8,-707.2,2968.6,-783.9,2865.4,-860.7,2762.2,-937.4,2659.0,-1014.1,2555.8,-1090.8,2452.6,-1167.5,2349.4,-1244.2,2246.2,-1293.0,2183.6,-1341.8,2121.0],
  [-2510.2,3620.3,-2453.5,3743.3,-2396.7,3866.3,-2340.0,3989.3,-2283.2,4112.4,-2226.5,4235.4],
  [-2510.2,3620.3,-2535.8,3548.7],
  [-2771.0,5009.0,-2736.1,4892.8],
  [-2736.1,4892.8,-2783.0,4878.3],
  [-2749.0,4888.8,-2783.7,5005.3],
  [-2786.6,4887.8,-2739.3,4903.6],
  [333.6,934.1,316.0,945.8,283.6,959.6],
  [283.6,959.6,308.2,934.8,326.3,922.6],
  [-2226.5,4235.4,-2178.2,4340.8,-2130.0,4446.3,-2081.7,4551.7,-2033.5,4657.2],
  [-7564.7,464.4,-7598.6,434.2,-7683.4,520.3,-7768.3,606.5,-7853.1,692.6,-7937.9,778.8,-8022.7,865.0,-8106.8,781.4,-8190.8,697.9,-8274.9,614.4,-8340.6,680.9],
  [-7659.0,607.2,-7610.8,656.1,-7683.1,729.2,-7755.4,802.2,-7827.7,875.3],
  [-7827.7,875.3,-7750.9,801.4,-7674.0,727.5,-7597.2,653.7,-7652.3,599.6],
  [-9743.8,2725.9,-9653.7,2636.3,-9563.7,2546.7,-9473.6,2457.1,-9383.6,2367.5,-9293.6,2277.9,-9203.5,2188.2,-9113.5,2098.6,-9023.5,2009.0,-8936.5,2094.9,-8849.5,2180.8,-8762.5,2266.7,-8675.5,2352.6,-8588.5,2438.5,-8671.0,2525.5,-8753.5,2612.6,-8835.9,2699.7,-8804.5,2730.2],
  [-9988.2,2663.6,-9906.9,2743.8],
  [-9900.1,2736.5,-9981.2,2656.9],
  [-10810.0,2583.7,-10755.9,2635.8,-10701.8,2688.0],
  [-10701.8,2688.0,-10755.9,2631.4,-10810.0,2574.8],
  [-10810.0,3589.2,-10719.0,3497.5,-10628.0,3405.8,-10536.9,3314.0,-10445.9,3222.3,-10536.9,3130.5,-10628.0,3038.7,-10719.0,2946.8,-10810.0,2855.0],
  [-10810.0,3618.7,-10722.8,3532.0,-10635.5,3445.4,-10548.3,3358.7,-10461.0,3272.1,-10373.8,3185.5,-10286.6,3098.8,-10369.6,3016.7,-10452.7,2934.5,-10535.7,2852.3,-10618.8,2770.1,-10701.8,2688.0],
  [-3340.2,1781.7,-3349.7,1754.6,-3364.8,1725.9],
  [-3364.8,1725.9,-3359.2,1757.6,-3349.1,1785.0],
  [-2200.5,4234.4,-2081.4,4239.6,-1962.2,4244.9,-1843.1,4250.2,-1723.9,4255.5,-1604.8,4260.7,-1479.3,4302.5,-1359.5,4347.5,-1239.8,4392.4,-1120.0,4437.4,-1000.3,4482.4,-939.4,4367.5,-878.6,4252.7,-817.7,4137.8,-756.9,4022.9,-696.0,3908.1,-635.2,3793.2,-577.3,3687.0,-519.4,3580.7,-470.5,3483.4,-421.5,3386.0,-475.8,3315.0,-530.1,3243.9,-604.3,3143.6,-678.6,3043.4,-752.9,2943.1,-827.1,2842.9,-901.4,2742.6,-975.6,2642.3,-1057.5,2534.0,-1139.3,2425.7,-1221.1,2317.3,-1303.0,2209.0,-1384.8,2100.7,-1476.7,2050.8,-1568.6,2001.0,-1660.5,1951.2,-1747.2,1914.9,-1833.8,1878.6,-1920.5,1842.3,-1943.6,1756.3,-1966.8,1670.2,-1973.7,1543.5,-1980.7,1416.7,-2054.4,1345.0,-2128.2,1273.3,-2230.3,1311.4,-2332.5,1349.5,-2434.6,1387.6,-2536.8,1425.7,-2665.8,1472.0,-2794.9,1518.2,-2923.9,1564.5,-3053.0,1610.8,-3182.0,1657.0,-3273.4,1691.5,-3364.8,1725.9],
  [-5196.2,-224.4,-5168.4,-227.9,-5125.4,-223.1],
  [-5125.4,-223.1,-5166.7,-208.8,-5193.8,-205.5],
  [-5963.3,-1292.1,-6052.3,-1286.1,-6141.6,-1273.8,-6203.8,-1244.0],
  [-5963.3,-1292.1,-5834.1,-1310.0,-5704.9,-1328.0,-5575.6,-1345.9,-5446.4,-1363.8,-5317.2,-1381.8,-5258.1,-1343.9,-5199.0,-1306.1,-5185.0,-1182.4,-5171.0,-1058.7,-5157.0,-935.0,-5146.7,-861.4,-5136.4,-787.7,-5134.2,-674.8,-5132.0,-561.9,-5129.8,-448.9,-5127.6,-336.0,-5125.4,-223.1],
  [-6203.8,-1244.0,-6139.7,-1264.2,-6050.5,-1275.6,-5963.3,-1292.1],
  [-7586.9,425.1,-7665.6,346.4,-7744.2,267.7,-7680.0,209.4,-7615.8,151.0,-7518.8,59.2,-7421.7,-32.6,-7324.7,-124.4,-7227.6,-216.2,-7130.6,-308.0,-7033.5,-399.7,-6936.5,-491.5,-6839.4,-583.3,-6744.7,-671.7,-6649.9,-760.1,-6555.1,-848.4,-6460.3,-936.8,-6365.6,-1025.2,-6270.8,-1113.5,-6176.0,-1201.9,-6081.3,-1290.2,-6012.0,-1357.5,-5942.7,-1424.7],
  [-9588.8,1345.7,-9670.6,1262.9,-9752.4,1180.0,-9834.3,1097.2],
  [-9336.1,2720.8,-9365.2,2694.5,-9440.7,2709.6,-9466.4,2695.2,-9491.9,2669.0],
  [-9418.4,2620.0,-9489.8,2552.9,-9584.1,2647.2,-9678.4,2741.5,-9772.7,2835.9,-9867.0,2930.2,-9961.3,3024.5,-10055.6,3118.8,-10149.9,3213.1,-10244.2,3307.5,-10338.5,3401.8,-10432.8,3496.1,-10527.1,3590.4,-10621.4,3684.7,-10715.7,3779.1,-10810.0,3873.4],
  [-9418.4,2620.0,-9341.3,2683.8],
  [-9592.1,2360.4,-9557.6,2419.9],
  [-9557.6,2419.9,-9600.6,2369.1],
  [-9557.6,2419.9,-9475.2,2337.0,-9392.7,2254.2,-9310.3,2171.4,-9227.9,2088.5,-9163.1,2019.9,-9098.3,1951.2,-9185.3,1863.5,-9272.3,1775.8,-9359.3,1688.1,-9446.4,1600.4,-9533.4,1512.7,-9620.4,1425.0,-9588.8,1345.7],
  [-9859.9,2729.4,-9784.3,2652.0,-9708.7,2574.6,-9633.2,2497.2,-9557.6,2419.9],
  [-9913.9,2695.7,-9885.1,2723.4,-9867.2,2749.4],
  [-9859.9,2729.4,-9905.7,2688.9],
  [-9867.2,2749.4,-9920.5,2702.8],
  [-9867.2,2749.4,-9795.9,2679.6,-9724.7,2609.8,-9630.1,2513.8,-9535.4,2417.7,-9440.7,2321.7,-9346.1,2225.6,-9251.4,2129.6,-9156.7,2033.5,-9062.1,1937.5,-8967.4,1841.4,-8872.7,1745.4,-8778.0,1649.4,-8683.4,1553.3,-8588.7,1457.3,-8494.0,1361.2,-8399.4,1265.2,-8304.7,1169.1,-8210.0,1073.1,-8115.4,977.0,-8030.6,892.1,-7945.9,807.1,-7861.1,722.2,-7776.4,637.2,-7691.7,552.2,-7609.3,460.9,-7582.0,487.7],
  [-5838.5,3623.9,-5868.6,3594.6],
  [862.7,-3493.6,927.1,-3585.2,991.5,-3676.8,1056.0,-3768.4,1116.3,-3863.8,1176.7,-3959.3,1237.0,-4054.7,1297.4,-4150.2,1357.7,-4245.7,1463.6,-4327.1,1569.4,-4408.6,1675.3,-4490.0],
]

;
// Tile-local scenery. Draw grounds into the existing canvases and batch
// static objects with the adjoining buildings. Nothing runs per frame.
const unmarkedWays = new Set(unmarkedIndices.map((i) => city.roads[i][3]))
// Two well-used local streets have no center-line paint in the reference
// photographs. OSM records their widths but not the state of the markings.
for (const [name, , , p] of city.roads) {
  if (name === 'Calle 02' && p[0] > 1170 && p[0] < 1630 && p[1] > -428 && p[1] < -233)
    unmarkedWays.add(p)
  if (name === 'Calle 01' && p[0] < -8500 && p[1] > 3800 && p[1] < 5200) unmarkedWays.add(p)
}
const streetPlans = new Map()
function streetKey(x, z) {
  return Math.floor(x / tile) * 10000 + Math.floor(z / tile)
}
function registerPlan(p, kind, part, pad) {
  const [x, z, u, v] = bounds(p)
  for (let i = Math.floor((x - pad) / tile); i <= Math.floor((u + pad) / tile); i++)
    for (let j = Math.floor((z - pad) / tile); j <= Math.floor((v + pad) / tile); j++) {
      const key = i * 10000 + j
      if (!streetPlans.has(key))
        streetPlans.set(key, { diamonds: [], rails: [], parcels: [], lines: [], grass: [] })
      streetPlans.get(key)[kind].push(part)
    }
}
for (const [id, x, z, u, v, p] of ballFields) {
  const length = hyp(u - x, v - z)
  registerPlan(p, 'diamonds', { id, x, z, p, length, dx: (u - x) / length, dz: (v - z) / length }, 20)
}
for (const p of railWays) {
  for (let j = 2; j < p.length; j += 2) {
    const track = p.slice(j - 2, j + 2)
    registerPlan(track, 'rails', track, 4)
  }
}

// Punta Cuchillo. Basin edges and fill colours inferred at ten-metre
// resolution from the shipped 2024 Sentinel scene. The port outline comes
// from OSM, as do the substation, works, power corridor and grass boundaries.
const inferredParcels = [
  [
    'red',
    [
      -9740, -1200, -9610, -1360, -9550, -1400, -9280, -1200, -9250, -1100, -9300, -800, -9460, -710,
      -9710, -740, -9780, -810, -9770, -1000, -9740, -1200,
    ],
  ],
  [
    'red',
    [
      -9930, -1190, -9890, -1240, -9820, -1230, -9750, -1140, -9780, -1040, -9910, -1110, -9930,
      -1190,
    ],
  ],
  ['dark', [-9620, -1300, -9550, -1370, -9410, -1270, -9480, -1170, -9620, -1170, -9620, -1300]],
  ['orange', [-9470, -1170, -9390, -1245, -9315, -1190, -9285, -1100, -9340, -1070, -9470, -1170]],
  ['mud', [-9520, -1450, -9430, -1540, -9270, -1410, -9350, -1320, -9520, -1450]],
  ['mud', [-9300, -1610, -9140, -1450, -9054, -1531, -9222, -1694, -9300, -1610]],
  ['darkMud', [-8980, -1600, -9160, -1760, -9207, -1710, -9037, -1546, -8980, -1600]],
  // Caronoco helipad. Keep the surveyed pad clear of generated vegetation.
  ['earth', [-1086, -2830, -1076, -2824, -1082, -2814, -1092, -2820, -1086, -2830]],
  // Open southern lot beside Calle 02, behind the low kerb at Los Saltos.
  ['earth', [1225, -258, 1272, -273, 1280, -237, 1240, -221, 1225, -258]],
  ['cream', [-9140, -1750, -9000, -1890, -8830, -1720, -8980, -1570, -9140, -1750]],
  ['sand', [-9020, -1925, -8820, -2100, -8580, -1870, -8800, -1780, -9020, -1925]],
]
const parcelTints = {
  red: '#b74e30da',
  dark: '#953b23ab',
  orange: '#db7751aa',
  mud: '#614e34aa',
  darkMud: '#716849df',
  cream: '#ac9a62',
  sand: '#d4af65',
  earth: '#a2805ab5',
  substation: '#aa9980',
  pier: '#a5927c',
}
for (const [kind, p] of [...serviceParcels, ...inferredParcels])
  registerPlan(p, 'parcels', { kind, p }, 8)
for (const route of powerRoutes)
  for (let k = 2; k < route.length; k += 2) {
    const p = route.slice(k - 2, k + 2)
    if (hyp(p[2] - p[0], p[3] - p[1]) > 6) registerPlan(p, 'lines', p, 7)
  }
for (const i of grassIndices) {
  const p = city.areas[i][1]
  registerPlan(p, 'grass', p, 2)
}

function serviceGround(c, parcel) {
  const { kind, p } = parcel
  c.save()
  c.beginPath()
  path(c, p)
  c.fillStyle = parcelTints[kind]
  c.fill()
  if (kind === 'earth') {
    c.clip()
    c.globalAlpha = 0.4
    c.strokeStyle = '#8e6546'
    c.lineWidth = 4
    c.setLineDash([26, 4, 2, 4])
    c.stroke()
  } else if (kind === 'substation' || kind === 'pier') {
    c.clip()
    const [x, z, u, v] = bounds(p)
    const pier = kind === 'pier'
    c.fillStyle = pier ? '#865239' : '#635f5a'
    c.translate((u + x) / 2, (z + v) / 2)
    c.rotate(-0.785398)
    const span = hyp(u - x, v - z)
    for (let h = -span; h < span; h += pier ? 6 : 13) {
      c.fillRect(-span, h, 2 * span, pier ? 1.6 : 2.4)
      c.fillStyle = '#bdb6a6'
      c.fillRect(-span, h - 0.9, 2 * span, 0.7)
      c.fillStyle = '#655c55'
      for (let k = -span; k < span; k += 18) c.fillRect(k, h - 2, 6, 4)
    }
  } else {
    c.lineJoin = 'round'
    c.lineWidth = 7
    c.strokeStyle = '#754532'
    c.stroke()
    c.lineWidth = 5
    c.strokeStyle = '#cc9364'
    c.stroke()
  }
  c.restore()
}

function transmissionSpan(batch, p, ox, oz, span, street) {
  const [x, z, u, v] = p
  if (x < ox || x >= ox + span || z < oz || z >= oz + span) return
  const length = hyp(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const at = (s, h, d) => [x - ox + s * dx - d * dz, h, z - oz + s * dz + d * dx]
  const wire = (a, b, r, col) => {
    const edge = ([x, y, z]) => [x, y + r, z]
    batch.quad(a, b, edge(b), edge(a), col)
  }
  const steel = 0x5b605b
  const rd = roadAt(x, z)
  if (rd.d > rd.w / 2 + 2 && !blocked(x, z, 1.4)) {
    if (street) {
      for (const sign of [-1, 1]) {
        batch.quad(
          at(0, 0, sign * 2.2),
          at(0, 0, sign * 2.53),
          at(0, 22, sign * 0.68),
          at(0, 22, sign * 0.36),
          steel
        )
        batch.quad(
          at(sign * 2.2, 0, 0),
          at(sign * 2.53, 0, 0),
          at(sign * 0.68, 22, 0),
          at(sign * 0.36, 22, 0),
          steel
        )
        for (let i = 0; i < 6; i++)
          wire(
            at(0, i * 3.5, sign * (2.2 - i * 0.3)),
            at(0, (i + 1) * 3.5, -sign * (1.9 - i * 0.3)),
            0.19,
            steel
          )
      }
    } else batch.pole(x - ox, 0, z - oz, 0.42, 22, steel)
    for (const y of [17, 21]) {
      wire(at(0, y, -4.1), at(0, y, 4.1), 0.32, steel)
      for (const side of [-1, 1]) wire(at(0, y - 1.35, 0), at(0, y, 4.1 * side), 0.23, steel)
    }
  }
  if (!street) return
  for (const d of [-4, 0, 4]) {
    const y = d ? 17 : 22
    let a = at(0, y, d)
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      const b = at(length * t, y - Math.min(14, length * 0.095) * t * (1 - t), d)
      wire(a, b, 0.064, 0x363737)
      a = b
    }
  }
}

// Perpendicular parking in the commercial centre. Leave the crossing
// streets and pedestrian approaches clear and share the existing vehicle pool.
const palmarAngle = atan2(48.5, 102)
const palmarCos = cos(palmarAngle),
  palmarSin = sin(palmarAngle)
function palmarApron(x, z) {
  if (x < 1365 || x > 1482 || z < -2130 || z > -2051) return false
  const s = (x - 1372.4) * palmarCos + (z + 2115) * palmarSin
  const d = (z + 2115) * palmarCos - (x - 1372.4) * palmarSin
  return s > 4 && s < 109 && Math.abs(d) < 11.1
}
function palmarParking() {
  const bays = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      if ((i * 7 + side) % 5 === 0) continue
      const s = 10 + i * 3.16
      const x = 1372.4 + s * palmarCos - side * 7.27 * palmarSin
      const z = -2115 + s * palmarSin + side * 7.27 * palmarCos
      const road = roadAt(x, z)
      if (blocked(x, z, 2.5) || road.d < road.w / 2 + 2.72) continue
      bays.push({
        x,
        z,
        angle: palmarAngle + (i % 3 ? 0 : Math.PI),
        color: paintColors[(i + side + 9) % paintColors.length],
      })
    }
  }
  return bays
}

function streetClearance(x, z, tree = true) {
  if (tree) {
    // Keep the Calle 04 pickup and its car camera clear of generated trees.
    if (x > 1496 && x < 1527 && z > -210 && z < -180) return true
    for (const p of olderAprons)
      if (Math.abs(x - p[0]) < 118 && Math.abs(z - p[1]) < 118 && inside(x, z, p)) return true
  }
  if (palmarApron(x, z)) return true

  if (bahiaAccess(x, z)) return true
  if (z > 5751 && z < 5845 && Math.abs(x + 7003 - Math.max(0, z - 5780) * 0.4) < 7.2) return true
  const plans = streetPlans.get(streetKey(x, z))
  if (!plans) return false
  for (const parcel of plans.parcels)
    if (parcel.kind !== 'reeds' && inside(x, z, parcel.p)) return true
  for (const f of plans.diamonds)
    if (inside(x, z, f.p) || (x - f.x) ** 2 + (z - f.z) ** 2 < 540) return true
  for (const segment of plans.rails) {
    const [a, b, u, v] = segment
    const dx = u - a,
      dz = v - b
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1)
    if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < 12) return true
  }
  return false
}

function streetBarrier(x, z, r = 0) {
  if (bahiaAccess(x, z) && bahiaBarrier(x, z, r)) return true
  const walls = vergeWalls.get(streetKey(x, z))
  if (walls)
    for (const wall of walls) {
      const dx = x - wall.a,
        dz = z - wall.b
      const t = dx * wall.dx + dz * wall.dz
      if (t >= -r && t <= 5 + r && Math.abs(dx * wall.dz - dz * wall.dx) < r + 0.17) return true
    }
  const plans = streetPlans.get(streetKey(x, z))
  if (!plans) return false
  for (const f of plans.diamonds) {
    const u = (z - f.z) * f.dx - (x - f.x) * f.dz
    const v = (x - f.x) * f.dx + (z - f.z) * f.dz
    if (v < -2.8 && Math.abs(hyp(u, v) - 8) < 0.21 + r) return true
    if (f.id === 134888038 && Math.abs(u + v + 10) < 4.9 + r && Math.abs(u - v + 23) < 13 + r)
      return true
  }
  return false
}

// Interpolate density between grid centres. Handing the same tree field to
// both sides of each boundary avoids conspicuous square gaps from high above.
const canopyWeights = new Map()
function canopyWeight(i, j) {
  const key = i * 10000 + j
  const known = canopyWeights.get(key)
  if (known !== undefined) return known
  const item = grid.get(key)
  if (!item) return 0.76
  const lots = item[1].length
  let density = lots > 30 ? 0.14 : lots > 10 ? 0.3 : lots ? 0.47 : 0.82
  if (item[2].some(([kind]) => kind === 4)) density = Math.min(density, 0.18)
  canopyWeights.set(key, density)
  return density
}
function streetCanopy(x, z) {
  const u = x / tile - 0.5,
    v = z / tile - 0.5
  const i = Math.floor(u),
    j = Math.floor(v)
  const s = u - i,
    t = v - j
  const north = canopyWeight(i, j) * (1 - s) + canopyWeight(i + 1, j) * s
  const south = canopyWeight(i, j + 1) * (1 - s) + canopyWeight(i + 1, j + 1) * s
  // Leave the open industrial basins west of the city visible.
  const works = clamp((-x - 6200) / 1700, 0, 1) * clamp((2300 - z) / 1500, 0, 1)
  return (north * (1 - t) + south * t) * (1 - 0.82 * works)
}

function paintDiamond(c, f) {
  const dirt = '#ba7851'
  c.save()
  if (f.id === 134888038) {
    c.fillStyle = '#ad8460'
    c.beginPath()
    c.ellipse(f.x, f.z + 8, 26, 22, 0, 0, TAU)
    c.fill()
    c.save()
    c.clip()
    c.translate(f.x, f.z)
    c.rotate(0.35)
    c.fillStyle = '#dfbd9ada'
    for (let i = -28; i < 34; i += 2.3) {
      c.fillRect(-34, i, 68, 0.076)
      c.fillRect(i, -32, 0.08, 68)
    }
    c.restore()
  }
  c.beginPath()
  path(c, f.p)
  c.clip()
  c.fillStyle = '#678441'
  c.fill()
  c.transform(-f.dz, f.dx, f.dx, f.dz, f.x, f.z)
  const stride = clamp(f.length * 0.235, 16, 27) / Math.SQRT2
  c.fillStyle = dirt
  c.beginPath()
  c.arc(0, 0, stride * 2.49, 0.65, Math.PI - 0.65)
  c.lineTo(-6, -4)
  c.lineTo(6, -4)
  c.fill()
  c.fillStyle = '#71924f'
  c.beginPath()
  c.moveTo(0, 3)
  c.lineTo(stride - 3, stride)
  c.lineTo(0, 2 * stride - 3)
  c.lineTo(3 - stride, stride)
  c.fill()
  c.fillStyle = dirt
  c.beginPath()
  c.arc(0, stride, 2.6, 0, TAU)
  c.fill()
  c.strokeStyle = '#f8efe0'
  c.lineWidth = 0.17
  c.beginPath()
  c.moveTo(-85, 85)
  c.lineTo(0, 0)
  c.lineTo(85, 85)
  c.stroke()
  c.fillStyle = '#fff0cf'
  for (const [u, v] of [
    [0, 0],
    [stride, stride],
    [-stride, stride],
    [0, 2 * stride],
  ])
    c.fillRect(u - 0.27, v - 0.27, 0.54, 0.54)
  c.restore()
}

function diamondStructure(batch, f, ox, oz, street) {
  const steel = 0x585f59,
    wall = 0xb48450
  const point = (u, v, y) => [f.x - ox - u * f.dz + v * f.dx, y, f.z - oz + u * f.dx + v * f.dz]
  const stop = (i, h, r = 8) => point(r * sin(i * 0.3), -r * cos(i * 0.3), h)
  for (let i = -4; i <= 4; i++) {
    const [x, , z] = stop(i, 0)
    batch.pole(x, 0, z, 0.076, 4.7, steel)
    if (i === 4) {
      if (street && f.id === 134888038)
        batch.quad(
          stop(i, 4.68),
          stop(i + 0.022, 4.68),
          stop(i + 0.022, 6.26, 6.71),
          stop(i, 6.26, 6.71),
          steel
        )
      continue
    }
    batch.quad(stop(i, 0), stop(i + 1, 0), stop(i + 1, 0.38), stop(i, 0.38), wall)
    if (!street) continue
    for (const h of [0.43, 1.34, 2.9, 4.64]) {
      batch.quad(stop(i, h), stop(i + 1, h), stop(i + 1, h + 0.056), stop(i, h + 0.056), steel)
    }
    if (f.id === 134888038) {
      // Return the top of the backstop toward the pitch. The diagonal grid
      // is deliberately coarser than chain link to limit aliasing at speed.
      batch.quad(
        stop(i, 4.68),
        stop(i + 0.022, 4.68),
        stop(i + 0.022, 6.26, 6.71),
        stop(i, 6.26, 6.71),
        steel
      )
      batch.quad(
        stop(i, 6.22, 6.71),
        stop(i + 1, 6.22, 6.71),
        stop(i + 1, 6.29, 6.71),
        stop(i, 6.29, 6.71),
        steel
      )
      for (let k = -8; k < 6; k++) {
        const a = Math.max(0, k / 6),
          b = Math.min(1, k / 6 + 1.61)
        if (b <= a) continue
        for (const flip of [-1, 1]) {
          const wire = (t, shift) =>
            stop(i + (flip > 0 ? t : 1 - t), 0.4 + (t - k / 6) * 2.56 + shift)
          batch.quad(wire(a, 0), wire(b, 0), wire(b, 0.015), wire(a, 0.015), steel)
        }
      }
    }
    for (let k = 1; k < 8; k++) {
      const t = i + k / 8
      batch.quad(stop(t, 0.38), stop(t + 0.007, 0.38), stop(t + 0.007, 4.68), stop(t, 4.68), steel)
    }
  }
  // Angled covered stand along the third-base line at Los Criollitos.
  if (f.id === 134888038) {
    for (const [u, v] of [
      [-29, 64],
      [6, 78],
    ]) {
      const [x, , z] = point(u, v, 0)
      batch.pole(x, 0, z, 0.14, 16.8, 0x666966)
      for (let i = -2; i <= 2; i++)
        for (const y of [15.9, 16.6])
          prism(batch, x + i * 0.58, z, 0.44, 0.3, y, y + 0.43, 0x504f4b, steel, 0)
    }
    const stand = (s, t, y) => point(-16.5 - (s + t) * 0.707, 6.5 + (s - t) * 0.707, y)
    const angle = atan2(f.dz - f.dx, f.dx + f.dz)
    for (let i = 0; i < 7; i++) {
      const [x, , z] = stand(0, i - 3, 0)
      prism(batch, x, z, 18, 1, 0, 0.55 + i * 0.45, 0x9e805f, 0xe1d4bd, angle)
    }
    for (const end of [-1, 1]) {
      const face = (t, h) => stand(end * 9.1, t, h)
      batch.quad(face(-3.6, 0), face(3.6, 0), face(3.6, 0.94), face(-3.6, 0.94), 0xc98043)
      batch.quad(face(-3.3, 1.45), face(3.1, 4.29), face(3.1, 4.39), face(-3.3, 1.55), steel)
      for (let i = -3; i <= 3; i++) {
        const y = 2.78 + 0.45 * i
        batch.quad(
          face(i, y - 1),
          face(i + 0.069, y - 1),
          face(i + 0.069, y + 0.12),
          face(i, y + 0.12),
          steel
        )
      }
      for (let k = 0; k < 5; k++) {
        const t = -4 + k * 1.6,
          h = 6.3 - k * 0.2
        batch.quad(
          face(t, h),
          face(t + 0.78, h - 0.58),
          face(t + 0.87, h - 0.58),
          face(t + 0.09, h),
          steel
        )
        batch.quad(
          face(t + 0.78, h - 0.58),
          face(t + 1.6, h - 0.2),
          face(t + 1.69, h - 0.2),
          face(t + 0.87, h - 0.58),
          steel
        )
      }
    }
    for (const u of [-8.5, 0, 8.5]) {
      const [x, , z] = stand(u, 2.4, 0)
      batch.pole(x, 0, z, 0.13, 5.83, steel)
    }
    batch.quad(
      stand(-10, -4, 6.6),
      stand(10, -4, 6.6),
      stand(10, 4, 5.6),
      stand(-10, 4, 5.6),
      0x34594f
    )
    if (street)
      for (let u = -10; u <= 10; u += 2)
        batch.quad(stand(u, -4, 6.6), stand(u, 4, 5.6), stand(u, 4, 5.38), stand(u, -4, 6.38), steel)
  }
  for (const side of [-1, 1]) {
    const [x, , z] = point(side * f.length * 0.37, f.length * 0.4, 0)
    batch.pole(x, 0, z, 0.16, 15.4, 0x929694)
    prism(batch, x, z, 2.25, 0.5, 14.3, 15.45, 0xedecdc, steel, atan2(f.dx, -f.dz))
  }
}

function paintStreetscape(c, data, ox, oz, span, solid, signs, leaves) {
  const street = span === tile
  if (street) roadsideHardware(solid, data[0], ox, oz)
  const tracks = new Set(),
    infrastructure = new Set(),
    cables = new Set(),
    fields = new Set()
  for (let i = ox; i < ox + span; i += tile)
    for (let j = oz; j < oz + span; j += tile) {
      const walls = vergeWalls.get(streetKey(i, j))
      if (walls)
        for (const wall of walls)
          if (wall.a >= i && wall.a < i + tile && wall.b >= j && wall.b < j + tile)
            paintVerge(solid, wall, ox, oz, street, leaves)
      const plans = streetPlans.get(streetKey(i, j))
      if (!plans) continue
      for (const parcel of plans.parcels) infrastructure.add(parcel)
      for (const p of plans.lines) cables.add(p)
      for (const p of plans.rails) tracks.add(p)
      for (const f of plans.diamonds) fields.add(f)
    }
  c.save()
  if (street) {
    paintMargins(c, leaves, data[0], ox, oz)
    if (ox < 2020 && ox + tile > 0 && oz < 2000 && oz + tile > 970)
      residentialPavement(c, data[0], ox, oz)
    avenueFixtures(solid, ox, oz, signs, leaves)
    olderRoads(c, solid, leaves, ox, oz)
    streetBalconies(solid, ox, oz)
    roadDrainage(c, ox, oz)
  }
  paintBoulevards(c, data[0], ox, oz, span, leaves, signs)
  for (const parcel of infrastructure) {
    if (parcel.kind !== 'reeds') serviceGround(c, parcel)
    else {
      // Preserve exact inlets and islands under the coarser vegetation mask.
      c.save()
      c.beginPath()
      for (const water of data[3]) for (const ring of water) path(c, ring)
      c.clip('evenodd')
      c.beginPath()
      path(c, parcel.p)
      c.lineJoin = 'round'
      c.strokeStyle = '#334d378a'
      c.lineWidth = 27
      c.stroke()
      c.lineWidth = 11
      c.strokeStyle = '#334b3796'
      c.stroke()
      c.fillStyle = '#1b3f1ef5'
      c.fill()
      c.clip()
      const [x, z, u, v] = bounds(parcel.p)
      c.fillStyle = '#3d532799'
      for (let j = Math.ceil(Math.max(z, oz - 20) / 19); j <= Math.min(v, oz + span + 20) / 19; j++)
        for (
          let i = Math.ceil(Math.max(x, ox - 20) / 23);
          i <= Math.min(u, ox + span + 20) / 23;
          i++
        ) {
          const n = (Math.imul(i, 8723197) ^ Math.imul(j, 137471)) >>> 0
          c.beginPath()
          c.ellipse(
            i * 23 + (n % 27),
            j * 19 + ((n >>> 13) % 23),
            4 + (n % 15),
            2 + (n % 9),
            (n % 19) * 0.17,
            0,
            TAU
          )
          c.fill()
        }
      c.restore()
    }
  }
  if (ox < -9590 && ox + span > -10035 && oz < -1220 && oz + span > -1590) {
    // Bauxilum wharf. Link the surveyed pier to the bank with approximate
    // conveyor trestles. They are part of the wharf, not drivable bridges.
    for (const [x, z, u, v] of [
      [-9894, -1393, -9800, -1300],
      [-9770, -1559, -9678, -1462],
    ]) {
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(u, v)
      c.strokeStyle = '#644438'
      c.lineWidth = 8
      c.stroke()
      c.strokeStyle = '#d5ac74'
      c.lineWidth = 3
      c.stroke()
      if (x >= ox && x < ox + span && z >= oz && z < oz + span) {
        prism(solid, x - ox, z - oz, 16, 23, 0, 9, 0x8b5934, 0xba622b, -0.78)
        prism(solid, x - ox, z - oz, 11, 16, 9, 16, 0x804426, 0xd4985a, -0.78)
      }
    }
  }
  // Asphalt pad and landing mark at the Caronoco helipad (OSM 1447796905).
  if (ox < -1075 && ox + span > -1092 && oz < -2810 && oz + span > -2834) {
    c.save()
    c.translate(-1084, -2822)
    c.rotate(0.53)
    c.fillStyle = '#615f57'
    c.fillRect(-6, -6, 12, 12)
    c.fillStyle = '#fff1cc'
    c.fillRect(-2, -3, 0.74, 6)
    c.fillRect(1.26, -3, 0.74, 6)
    c.fillRect(-2, -0.37, 4, 0.74)
    c.restore()
  }
  for (const p of cables) transmissionSpan(solid, p, ox, oz, span, street)
  if (ox < -6970 && ox + span > -7050 && oz < 5850 && oz + span > 5740) {
    bahiaGround(c)
    if (ox <= -7026 && ox + span > -7026 && oz <= 5774 && oz + span > 5774)
      bahiaFronts(solid, signs, ox, oz, street, leaves)
  }
  if (tracks.size) {
    c.beginPath()
    for (const track of tracks) path(c, track)
    c.lineCap = 'butt'
    for (const [width, color, dash] of [
      [4.5, '#806653'],
      [2.35, '#483931', [0.29, 0.43]],
      [1.67, '#c5ae9b'],
      [1.31, '#5f4940'],
    ]) {
      c.setLineDash(dash || [])
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
  }
  for (const f of fields) {
    paintDiamond(c, f)
    if (f.x >= ox && f.x < ox + span && f.z >= oz && f.z < oz + span)
      diamondStructure(solid, f, ox, oz, street)
  }
  c.restore()
}

// Dry shoulders and driveway aprons observed along this subset of roads.
// Kept out of the navigation grid. Each outline stays inside the gap between
// surveyed carriageway edges and buildings.
const olderAprons = [
  [-3406, 1994, -3422, 1948, -3418, 1947, -3402, 1993, -3406, 1994],
  [77, 428, 167, 396, 171, 409, 80, 441, 77, 428],
  [1251, -267, 1277, -275, 1280, -263, 1255, -254, 1251, -267],
  [1405, -2084, 1385, -2094, 1387, -2099, 1407, -2089, 1405, -2084],
  [638, 233, 703, 211, 706, 218, 641, 240, 638, 233],
]

// Fronts along the mixed-use streets of Unare, Los Saltos and Arivana.
// Endpoints follow mapped building edges. Heights and modules are estimates
// from the street photos. Add only projecting upper floors and awnings here,
// leaving the existing footprints, doors and navigation model untouched.
const streetBays = [
  // x, z, x2, z2, style, storeys above ground, bays
  [-3442, 1977.5, -3430, 1974, 'guanipa', 1, 3],
  [-3430, 1974, -3431.5, 1968, 'guanipa', 1, 2],
  [-3428.5, 1967, -3431, 1958.5, 'guanipa', 1, 2],
  [-3435.7, 1950.1, -3440.1, 1937.9, 'guanipa', 1, 3],
  [-3421.74, 1940.3, -3414.67, 1960.07, 'guanipa', 1, 4],
  [-2288, 2063.3, -2288.2, 2033.1, 'guarapiche', 1, 5],
  [-2289.6, 2012.8, -2290, 1998.3, 'guarapiche', 1, 3],
  [1542.7, -386.8, 1553.3, -390.2, 'saltos', 1, 2],
  [1554.2, -387.4, 1564, -390.5, 'saltos', 1, 2],
  [1558.4, -407.5, 1538.1, -401, 'saltos', 1, 4],
  [1576.1, -367.1, 1555.2, -360.9, 'saltos', 1, 3],
  [1607.9, -406.9, 1618.9, -410.8, 'saltos', 1, 2],
  [1209.8, -276.4, 1264.9, -292, 'melia', 6, 9],
  [1264.9, -292, 1248.5, -349.2, 'melia', 6, 8],
  [667.7, 236.3, 648.3, 243, 'arivana', 4, 4],
  [690.1, 228.5, 670.8, 235.2, 'arivana', 4, 4],
  [712.6, 220.7, 693.3, 227.4, 'arivana', 4, 4],
]
const streetElevations = new Map()
for (const run of streetBays) {
  const [x, z, u, v, style] = run
  const id = streetKey(x, z)
  if (!streetElevations.has(id)) streetElevations.set(id, [])
  streetElevations.get(id).push(run)
  if (style === 'guanipa' || style === 'saltos') {
    const length = hyp(u - x, v - z)
    const a = (x + u) / 2 + (v - z) / length,
      b = (z + v) / 2 - (u - x) / length
    const block = cell(a, b)[1].find((part) => inside(a, b, part[2]))
    if (block) block[0] = Math.max(block[0], style === 'guanipa' ? 7.24 : 6.8)
  }
}
function streetBalconies(batch, ox, oz) {
  const runs = streetElevations.get(streetKey(ox, oz))
  if (!runs) return
  for (const [x, z, u, v, style, floors, count] of runs) {
    const length = hyp(u - x, v - z),
      dx = (u - x) / length,
      dz = (v - z) / length,
      angle = atan2(dz, dx)
    const point = (s, y, d) => [x - ox + s * dx - d * dz, y, z - oz + s * dz + d * dx]
    const surface = (a, b, low, high, depth, col) =>
      batch.quad(
        point(a, low, depth),
        point(b, low, depth),
        point(b, high, depth),
        point(a, high, depth),
        col
      )
    const box = (s, y, d, w, h, t, col) => {
      const [i, , j] = point(s, y, d)
      prism(batch, i, j, w, t, y, y + h, col, col, angle)
    }
    const guanipa = style === 'guanipa',
      arivana = style === 'arivana',
      saltos = style === 'saltos',
      melia = style === 'melia'
    const stucco = arivana ? 0x884936 : melia ? 0xc7ad84 : saltos ? 0xf0dfc3 : 0xeadcba
    const rail = guanipa ? 0x478584 : arivana ? 0x653a27 : 0xa79781
    const pitch = arivana ? 3.67 : melia ? 3.12 : 3.27
    const bottom = arivana ? 3.61 : melia ? 3.15 : saltos ? 3.42 : 3.9
    const height = bottom + floors * pitch
    surface(0, length, bottom, height, 0.21, stucco)
    box(length / 2, height - 0.14, 0.42, length + 0.22, 0.29, 1.14, stucco)
    const w = length / count
    for (let i = 0; i < count; i++) {
      const a = i * w,
        b = a + w,
        m = (a + b) / 2
      const balcony = guanipa || ((melia || arivana) && i % 3 === 1)
      if (saltos || balcony)
        box(
          a + 0.12,
          bottom - 0.19,
          0.64,
          0.27,
          height - bottom + (saltos ? 0.74 : 0.33),
          1.64,
          stucco
        )
      if (style === 'guarapiche' || guanipa) {
        const col = [0xa55736, 0x336b73, 0x8d6b3f][i % 3]
        batch.quad(
          point(a, 3.12, 0.2),
          point(b - 0.14, 3.12, 0.2),
          point(b - 0.14, 2.73, 1.87),
          point(a, 2.73, 1.87),
          col
        )
        surface(a, b - 0.14, 2.48, 2.73, 1.87, col)
      }
      for (let j = 0; j < floors; j++) {
        const base = bottom + j * pitch
        const sill = base + (balcony ? 0.2 : 0.9)
        const dark = melia ? 0x403933 : arivana ? 0x392e27 : 0x374849
        surface(a + w * 0.22, b - w * 0.22, sill, base + 2.42, 0.25, dark)
        surface(m - 0.043, m + 0.043, sill, base + 2.44, 0.29, 0xb6ac9d)
        if (!balcony) {
          box(m, sill - 0.12, 0.39, w * 0.62, 0.13, 0.47, rail)
          if (arivana && (i + j) % 3 !== 0) {
            box(b - 0.48, sill + 0.03, 0.51, 0.83, 0.62, 0.59, 0xb8aca0)
            surface(b - 0.76, b - 0.32, sill + 0.17, sill + 0.54, 0.82, 0x5a534c)
          }
          continue
        }
        const d = arivana ? 1.36 : 1.14
        box(m, base - 0.14, d / 2, w, 0.18, d + 0.19, stucco)
        surface(a, b, base + 0.04, base + 0.17, d, rail)
        surface(a, b, base + 0.93, base + 1.03, d, rail)
        if (guanipa)
          for (let s = a + 0.2; s < b; s += 0.31)
            surface(s, s + 0.053, base + 0.17, base + 0.97, d, rail)
        else surface(a + 0.18, b - 0.17, base + 0.17, base + 0.75, d, rail)
      }
    }
  }
}

function olderRoads(c, batch, leaves, ox, oz) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  c.fillStyle = '#a38363ad'
  for (const p of olderAprons) {
    if (Math.abs(p[0] - ox) > tile + 115 || Math.abs(p[1] - oz) > tile + 115) continue
    c.beginPath()
    path(c, p)
    c.fill()
  }
  // A row of light poles accompanies the opposite side of Paseo Caroní.
  if (owns(664, 213)) {
    for (let i = 0; i < 4; i++) {
      const x = 646 + i * 38 - ox,
        z = 215 - i * 14 - oz
      batch.pole(x, 0, z, 0.096, 8.3, 0x656d67)
      for (const side of [-1, 1]) {
        const at = (s, y) => [x + s * 0.34 * side, y, z + s * 0.94 * side]
        batch.quad(at(0, 8.1), at(1.44, 9.41), at(1.44, 9.55), at(0, 8.24), 0x585f57)
        batch.quad(at(1.44, 9.41), at(2.8, 9.68), at(2.8, 9.81), at(1.44, 9.55), 0x454d4b)
      }
    }
  }
  // A transformer and secondary lines follow the stores on Guanipa.
  if (owns(-3408, 1975)) {
    const at = (s, y, v = 0) => [
      -3408 - ox - 0.33 * s + 0.944 * v,
      y,
      1975 - oz - 0.944 * s - 0.33 * v,
    ]
    for (const s of [0, 29, 58]) {
      const [x, , z] = at(s, 0)
      batch.pole(x, 0, z, 0.147, 9.21, 0x675544)
      for (const y of [7.91, 8.76])
        batch.quad(
          at(s, y, -1.36),
          at(s, y, 1.36),
          at(s, y + 0.09, 1.36),
          at(s, y + 0.09, -1.36),
          0x575047
        )
      for (const v of [-1, -0.42, 0.42, 1]) {
        const [u, , w] = at(s, 0, v)
        batch.pole(u, 8.84, w, 0.06, 0.21, 0x514527)
        if (s === 58) continue
        for (let n = 0; n < 4; n++) {
          const t = n * 0.25,
            a = s + 29 * t,
            b = a + 7.25
          const h = 9.04 - 3.32 * t * (1 - t),
            k = 9.04 - 3.32 * (t + 0.25) * (0.75 - t)
          batch.quad(at(a, h, v), at(b, k, v), at(b, k + 0.044, v), at(a, h + 0.044, v), 0x282727)
        }
      }
    }
    for (const v of [-0.56, 0.56]) {
      const [x, , z] = at(0, 0, v)
      batch.pole(x, 6.3, z, 0.27, 1.06, 0x858e94)
      batch.pole(x, 7.36, z, 0.31, 0.1, 0x494f51)
    }
  }
  // The distribution line crosses both carriageways near the shops.
  if (owns(-2261, 2054)) {
    for (const [x, z, h] of [
      [-2261, 2054, 8.7],
      [-2286, 2055, 7.8],
    ]) {
      batch.pole(x - ox, 0, z - oz, 0.115, h, 0x726250)
      prism(batch, x - ox, z - oz, 0.09, 2.3, h - 0.56, h - 0.46, 0x564335, 0x625b49, 0.03)
    }
    for (const v of [-0.95, 0, 0.95]) {
      const point = (t, y) => [
        -2261 - ox - 25 * t,
        y + 8.24 - 0.9 * t - 3.1 * t * (1 - t),
        2054 - oz + t + v,
      ]
      for (let t = 0; t < 1; t += 0.25)
        batch.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.041), point(t, 0.041), 0x332c27)
    }
    for (let i = 0; i < 2; i++) {
      prism(batch, -2262.7 - ox, 2051 - oz + i * 0.94, 0.56, 0.67, 0.06, 0.87, 0x354739, 0x4d674d, 0)
      prism(batch, -2262.7 - ox, 2051 - oz + i * 0.94, 0.63, 0.7, 0.86, 0.95, 0x36533c, 0x749062, 0)
    }
  }
  // Courtyard light and fence at the sports ground on Churum Merú.
  if (owns(-688, 507)) {
    batch.pole(-688 - ox, 0, 507 - oz, 0.15, 8.9, 0x85847d)
    prism(batch, -688 - ox, 507 - oz, 1.23, 0.61, 8.37, 9.14, 0x636760, 0x99988d, -0.36)
    prism(batch, -688.13 - ox, 506.7 - oz, 1.13, 0.04, 8.51, 9.01, 0xebe3c5, 0xbeb9ac, -0.36)
  }
  // Chilemex. The divider on Estados Unidos is partly overgrown.
  // Keep the edge of the carriageway and its cross streets clear.
  if (owns(627, -1220) && leaves) {
    const line = [
      [627, -1220],
      [629, -1216],
      [633, -1212],
      [637, -1208],
      [641, -1204],
      [646, -1200],
      [650, -1196],
      [655, -1192],
      [659, -1188],
      [663, -1184],
      [668, -1180],
    ]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      for (let j = 0; j < 5; j++) {
        const a = x + ((u - x) * j) / 5,
          b = z + ((v - z) * j) / 5
        weedClump(leaves, a - ox, b - oz, 0.76 + 0.34 * sin(i * 13 + j))
        weedClump(leaves, a - ox + 0.32, b - oz - 0.51, 0.52 + 0.18 * cos(i * 7 + j))
      }
    }
    plant(leaves, 641 - ox, -1204 - oz, 6.7, false, 0.42, 0xa19d8b)
  }
  // Roadside information panel and service lines along Las Américas.
  if (owns(710, -805)) {
    const x = 710 - ox,
      z = -805 - oz
    batch.pole(x, 0, z, 0.053, 2.38, 0x55565a)
    prism(batch, x, z, 0.68, 0.1, 1.61, 2.58, 0x1e485b, 0x787664, 0.71)
    for (const [y, tint] of [
      [1.69, 0x4e947f],
      [2.3, 0xe8e5dd],
      [2.41, 0xe8e5dd],
    ])
      prism(batch, x + 0.051, z - 0.06, 0.57, 0.06, y, y + 0.072, tint, tint, 0.71)
    for (const [x, z] of [
      [734, -808],
      [705, -775],
    ]) {
      batch.pole(x - ox, 0, z - oz, 0.081, 7.5, 0x6c6759)
      prism(batch, x - ox, z - oz, 1.58, 0.11, 7.23, 7.35, 0x615a50, 0x665b45, 0.71)
    }
    for (const s of [-0.59, 0.59]) {
      const point = (t, h) => [
        734 - ox - 29 * t + s * 0.76,
        7.31 + h - 3 * t * (1 - t),
        -808 - oz + 33 * t + s * 0.65,
      ]
      for (let i = 0; i < 4; i++) {
        const t = i / 4
        batch.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.037), point(t, 0.037), 0x4c4237)
      }
    }
  }
  if (!leaves) return
  for (const [x, z, h] of [
    [-2273.7, 2054, 11],
    [-2274.2, 2037, 9.5],
    [-2275.1, 2015, 11],
    [-2276, 1980, 8.4],
    [-1107, 2768, 10.5],
    [-1123, 2778.7, 12.3],
    [-1145.2, 2791.4, 11.1],
    [13.4, 1415.8, 10.8],
    [13.2, 1425.8, 9.8],
    [12.9, 1441.8, 9.2],
    [1552, -365.5, 11.2],
    [1560, -367.8, 10.8],
    [1578, -374.5, 9.1],
    [727, -825.7, 11.4],
    [719.1, -817, 11.6],
    [696, -791, 9.7],
    [624, -1226, 7.8],
  ]) {
    if (!owns(x, z)) continue
    const road = roadAt(x, z)
    if (road.d < road.w / 2 + 0.35 || blocked(x, z, 0.12)) continue
    plant(leaves, x - ox, z - oz, h, false, x * 0.017, 0xb2c4a8)
    c.beginPath()
    c.ellipse(x + 3, z - 2.5, h * 0.49, h * 0.33, -0.69, 0, TAU)
    c.fillStyle = '#191c2d72'
    c.fill()
  }
}

// A shallow runnel leaves a dark rim on the asphalt. Static colour from
// the existing sky and vegetation palette keeps these isolated wet patches
// inexpensive, without a reflection pass on every street tile.
function roadDrainage(c, ox, oz) {
  const patch = (x, z, angle, w, l) => {
    if (x < ox - l || x >= ox + tile + l || z < oz - l || z >= oz + tile + l) return
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.scale(w, l)
    c.beginPath()
    for (let k = 0; k < 38; k++) {
      const a = (TAU * k) / 38
      const r = 0.94 + 0.063 * sin(12 * a) + 0.12 * cos(7 * a)
      if (k === 0) c.moveTo(r, 0)
      else c.lineTo(cos(a) * r, sin(a) * r)
    }
    c.closePath()
    c.strokeStyle = '#31291ca8'
    c.lineWidth = 0.12
    c.stroke()
    c.fillStyle = '#4b5c68'
    c.fill()
    c.clip()
    c.fillStyle = '#87a3ba'
    c.fillRect(-0.47, -1.12, 1.62, 2.24)
    c.fillStyle = '#5b6a58'
    for (let i = 0; i < 18; i++) c.fillRect(-0.62, i * 0.12 - 1.1, 0.38 + 0.3 * sin(i * 3), 0.15)
    c.fillStyle = '#e3edf066'
    for (let k = 0; k < 18; k++)
      c.fillRect(0.21 + 0.31 * sin(k * 3), 0.79 * cos(k), 0.12 + (k % 3) * 0.054, 0.024)
    c.restore()
  }
  patch(-3415.35, 1973.6, -0.335, 0.71, 4.77)
  patch(-3423.2, 1951.1, -0.335, 0.51, 3.7)
  patch(-2264.45, 2051, -0.031, 0.47, 4.8)
  patch(18.08, 1416, -0.03, 1.09, 6.03)
  patch(17.93, 1427, -0.03, 0.62, 3.21)
  patch(-8834.7, 4560.6, -0.782, 1.27, 4.73)
  patch(-8832.8, 4563.7, 0.782, 0.64, 2.91)
}

// The wide graded verges in the western corridor are especially visible at
// driver height. Use short strips in the existing tile texture and sparse
// tapered geometry. The many smaller grass polygons are OSM medians.
function weedClump(leaves, x, z, h, width = h * 1.24) {
  // Reuse the leafy upper portion of the existing tree sheet for low scrub
  // rather than adding a new alpha texture or another draw per tile.
  if (!leaves) return
  const spin = x * 0.63 + z * 0.72
  const tint = h > 1.4 ? 0xacb692 : 0xefe09b
  for (const a of [spin, spin + Math.PI / 2]) {
    const dx = cos(a) * width,
      dz = sin(a) * width
    uvQuad(
      leaves,
      [x - dx, -0.08, z - dz],
      [x + dx, -0.08, z + dz],
      [x + dx, h, z + dz],
      [x - dx, h, z - dz],
      tint,
      0.004,
      0.586,
      0.492,
      0.407
    )
  }
}
function paintMargins(c, leaves, roads, ox, oz) {
  const grass = streetPlans.get(streetKey(ox, oz))?.grass
  for (const [name, width, bridge, p, direction] of roads) {
    const motorway = name === 'Autopista Guayana'
    const south = name === 'Avenida Atlántico'
    const industrial = ox < -6600 && oz > 1800 && width === 7
    if (
      !name ||
      bridge ||
      width < 7 ||
      width > 15 ||
      (!motorway && !south && !industrial && !(direction && grass?.length))
    )
      continue
    const radius = width / 2
    const step = motorway ? 3.4 : industrial ? 4 : 5.4
    for (let i = 2; i < p.length; i += 2) {
      const a = p[i - 2],
        b = p[i - 1],
        len = hyp(p[i] - a, p[i + 1] - b)
      if (len < 4) continue
      const dx = (p[i] - a) / len,
        dz = (p[i + 1] - b) / len
      // Clip by station before sampling very long motorway segments.
      const mid = (ox + tile / 2 - a) * dx + (oz + tile / 2 - b) * dz
      const from = Math.max(1, Math.floor((mid - 131) / step) * step + 1)
      for (let s = from; s < len - 1 && s < mid + 131; s += step) {
        for (const side of [-1, 1]) {
          const shift = side * (radius + 1.41)
          const x = a + s * dx - shift * dz,
            z = b + s * dz + shift * dx
          if (x < ox - 5 || x >= ox + tile + 5 || z < oz - 5 || z >= oz + tile + 5) continue
          if (!motorway && !south && !industrial && !grass.some((r) => inside(x, z, r))) continue
          const rd = roadAt(x, z, roads)
          if (rd.d < rd.w / 2 + 0.95 || clearApproach(x, z)) continue
          const seed =
            (Math.imul(Math.round(x * 64), 391567) ^ Math.imul(Math.round(z * 64), 18375871)) >>> 0
          const dry = seed % 5 < 2
          const base = motorway ? radius - 0.04 : radius + 0.32
          const width = south ? 2.3 : industrial ? 2 : 2.68
          const start = Math.max(0, s - step / 2),
            stop = Math.min(s + step / 2, len)
          c.beginPath()
          for (const [k, q] of [
            [start, base],
            [start, base + width],
            [stop, base + width],
            [stop, base],
          ]) {
            const u = a + k * dx - side * q * dz,
              v = b + k * dz + side * q * dx
            if (k === start && q === base) c.moveTo(u, v)
            else c.lineTo(u, v)
          }
          c.fillStyle = industrial
            ? dry
              ? '#7757387c'
              : '#a37b4f9f'
            : dry
              ? '#8e9338b0'
              : '#647733b4'
          c.fill()
          if (x < ox || x >= ox + tile || z < oz || z >= oz + tile) continue
          const h = (motorway ? 0.55 : 0.31) * (0.7 + (seed % 130) * 0.01)
          if (
            industrial ||
            south ||
            name === 'Avenida Estados Unidos' ||
            name === 'Avenida Guarapiche'
          ) {
            const t = side * (radius + 0.7)
            const px = a + dx * s - dz * t,
              pz = b + dz * s + dx * t
            c.beginPath()
            c.ellipse(
              px,
              pz,
              1.21 + (seed % 13) * 0.09,
              0.24 + (seed % 9) * 0.062,
              atan2(dz, dx),
              0,
              TAU
            )
            c.fillStyle = industrial ? '#9062398f' : '#55582776'
            c.fill()
            for (let k = industrial ? 1 : 0; k < (industrial ? 3 : 4); k++) {
              const jitter = ((seed >>> (k * 6)) % 8) * 0.08
              weedClump(
                leaves,
                px - ox + (k - 1.5) * dx - dz * side * jitter,
                pz - oz + (k - 1.5) * dz + dx * side * jitter,
                0.17 + h * jitter * (industrial || name === 'Avenida Estados Unidos' ? 2.6 : 1.3)
              )
            }
          }
          if (motorway && direction && side === direction) {
            const tx = x - 3.6 * side * dz,
              tz = z + 3.6 * side * dx
            if (!blocked(tx, tz) && roadAt(tx, tz).d > radius + 1.2)
              weedClump(leaves, tx - ox, tz - oz, 2.6 + (seed % 23) * 0.1)
          }
          if ((south || name === 'Avenida Guarapiche') && side === -direction) {
            const t = side * (radius + 0.34)
            c.beginPath()
            c.moveTo(a + start * dx - t * dz, b + start * dz + t * dx)
            c.lineTo(a + stop * dx - t * dz, b + stop * dz + t * dx)
            c.strokeStyle = dry ? '#c99749' : '#e7c667'
            c.lineWidth = 0.32
            c.stroke()
          }
          weedClump(leaves, x - ox, z - oz, h)
          if (motorway || industrial)
            weedClump(leaves, x - ox + dx * 1.1 - dz * 0.41, z - oz + dz * 1.1 + dx * 0.41, h * 0.69)
        }
      }
    }
  }
}

// OSM assigns one footprint to the unfinished Hotel Meliá. The street
// photograph shows at least six exposed floor bands on the corner.
const meliaSite = city.blocks.find((b) => b[2][0] === 1232.4 && b[2][1] === -305.3)
if (meliaSite) meliaSite[0] = 22

// Street photographs show boundary hardware along the two southern reaches
// of Atlántico and a span of hanging lights across Carrera El Palmar.
// The fixtures and their dimensions are approximations, without ad artwork.
function avenueFixtures(batch, ox, oz, signs, leaves) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  const grey = 0x7d8380

  // Carrera El Palmar. LA PERLA faces the angle parking. Match the sign
  // to the mapped wall: the same base and soffit stay visible from both ends.
  if (owns(1419.7, -2076)) {
    const at = (s, y, d) => [
      1414.3 - ox - 0.906 * s + 0.423 * d,
      y,
      -2079.34 - oz - 0.423 * s - 0.906 * d,
    ]
    batch.quad(
      at(1, 2.98, 0.08),
      at(19.7, 2.98, 0.08),
      at(19.7, 6.07, 0.08),
      at(1, 6.07, 0.08),
      0x232323
    )
    batch.quad(
      at(1, 2.98, 0.08),
      at(19.7, 2.98, 0.08),
      at(19.7, 2.98, 1.31),
      at(1, 2.98, 1.31),
      0x302e2a
    )
    if (signs && typeof palmarSign === 'number')
      signFace(
        signs,
        palmarSign,
        at(1.28, 3.26, 0.14),
        at(19.4, 3.26, 0.14),
        at(19.4, 5.84, 0.14),
        at(1.28, 5.84, 0.14)
      )
  }
  // The west end of Urimán II carries stacked outdoor display faces.
  // Reuse neutral shop lettering from our own sign sheet.
  if (owns(156.1, 417.4)) {
    const panel = (s, y, d) => [
      156.1 - ox + 0.326 * s - 0.946 * d,
      y,
      417.4 - oz + 0.946 * s + 0.326 * d,
    ]
    batch.quad(
      panel(0.1, 7, 0.31),
      panel(12, 7, 0.31),
      panel(12, 41, 0.31),
      panel(0.1, 41, 0.31),
      0xeee5d1
    )
    for (let i = 0; i < 3; i++) {
      const low = i * 10.7 + 8
      const tint = [0x45769b, 0xb55d37, 0xb6a051][i]
      batch.quad(
        panel(0.45, low, 0.36),
        panel(11.66, low, 0.36),
        panel(11.66, low + 1, 0.36),
        panel(0.45, low + 1, 0.36),
        tint
      )
      const image = (s, y) => panel(s, low + y, 0.37)
      batch.quad(image(1.38, 1.6), image(7.6, 1.6), image(5.85, 6.68), image(1.38, 5.01), 0x9aa5a1)
      batch.quad(image(7, 3.4), image(10.6, 1.6), image(10.6, 6), image(7, 6.9), tint)
      if (signs)
        uvQuad(
          signs,
          image(0.45, 7.3),
          image(11.66, 7.3),
          image(11.66, 9.82),
          image(0.45, 9.82),
          0xffffff,
          i / 8 + 0.001,
          1 - 1 / signRows + 0.001,
          0.123,
          1 / signRows - 0.002
        )
    }
  }
  // The open verge in Los Saltos has a narrow driveway and two portable
  // cones. Place the cones on the apron, outside the carriageway.
  if (owns(1269, -273)) {
    for (const u of [0, 3]) {
      const x = 1269 - ox + 0.951 * u,
        z = -273 - oz - 0.305 * u
      prism(batch, x, z, 0.52, 0.52, 0, 0.07, 0x332f2b, 0x332f2b, -0.311)
      for (let i = 0; i < 6; i++) {
        const at = (k, h) => [
          x + (0.23 - h * 0.24) * sin((k * TAU) / 6),
          h,
          z + (0.23 - h * 0.24) * cos((k * TAU) / 6),
        ]
        for (const [a, b, col] of [
          [0.06, 0.39, 0xf66c27],
          [0.39, 0.48, 0xffffff],
          [0.48, 0.75, 0xf66c27],
        ])
          batch.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), col)
      }
    }
    const x = 1279 - ox,
      z = -272 - oz
    batch.pole(x, 0, z, 0.069, 2.1, 0x646057)
    prism(batch, x, z, 0.08, 0.86, 1.55, 2.66, 0xe1decf, 0x6b675f, -0.311)
    if (leaves) {
      for (let k = 0; k < 4; k++) {
        const a = x + 9 + k * 2.96,
          b = z - k * 0.87
        batch.pole(a, 0, b, 0.17, 6.4, 0x725746)
        weedClump(leaves, a, b, 9 + (k % 3), 2.37)
      }
    }
  }
  // An open steel upper floor behind the turquoise metal rail at Guanipa.
  if (owns(-3407, 1977)) {
    const at = (s, y, d) => [-3407 - ox - 0.332 * s + 0.943 * d, y, 1977 - oz - 0.943 * s - 0.332 * d]
    for (const d of [0, 6.14]) {
      for (let s = 0; s <= 16; s += 4) {
        const [x, , z] = at(s, 0, d)
        batch.pole(x, 0, z, 0.13, 6.78, 0x403634)
      }
      for (const y of [3.2, 5.78, 6.69])
        batch.quad(at(0, y, d), at(16, y, d), at(16, y + 0.23, d), at(0, y + 0.23, d), 0x804b33)
    }
    for (const y of [3.35, 6.81])
      batch.quad(
        at(-0.41, y, -0.57),
        at(16.4, y, -0.57),
        at(16.4, y, 6.78),
        at(-0.41, y, 6.78),
        0x524c45
      )
    for (let s = 1; s < 16; s += 1.78)
      batch.quad(at(s, 6.7, -0.41), at(s, 6.7, 6.53), at(s, 6.51, 6.53), at(s, 6.51, -0.41), 0x362d29)
  }

  if (owns(-78, 2161)) {
    const at = (u, v, h) => [-78 - ox - 0.864 * u - 0.503 * v, h, 2161 - oz + 0.503 * u - 0.864 * v]
    for (const [v, half] of [
      [-5.3, 9],
      [8.5, 5],
    ]) {
      for (let u = -half; u <= half; u += 2) {
        const [x, , z] = at(u, v, 0)
        batch.pole(x, 0, z, 0.096, 0.76, grey)
      }
      for (const [h, col] of [
        [0.42, grey],
        [0.53, 0xa2a59b],
        [0.64, 0xc2c5b9],
      ])
        batch.quad(
          at(-half, v, h),
          at(half, v, h),
          at(half, v, h + 0.11),
          at(-half, v, h + 0.11),
          col
        )
    }
  }
  if (owns(-1146, 2773)) {
    const at = (u, v, h) => [-1146 - ox - 0.86 * u - 0.51 * v, h, 2773 - oz + 0.51 * u - 0.86 * v]
    for (const [u, v, w, h] of [
      [0, 0, 7.2, 4],
      [-5, 5.6, 2.4, 4.5],
    ]) {
      for (const side of [-1, 1]) {
        const [x, , z] = at(u, v + w * 0.3 * side, 0)
        batch.pole(x, 0, z, 0.087, h + 1.4, grey)
      }
      batch.quad(
        at(u + 0.1, v - w / 2, 1.4),
        at(u + 0.1, v + w / 2, 1.4),
        at(u + 0.1, v + w / 2, 1.4 + h),
        at(u + 0.1, v - w / 2, 1.4 + h),
        0x675f56
      )
      batch.quad(
        at(u, v - w / 2, 1.5),
        at(u, v + w / 2, 1.5),
        at(u, v + w / 2, 1.32 + h),
        at(u, v - w / 2, 1.32 + h),
        0xe4e0d6
      )
    }
  }
  if (owns(1428, -2088)) {
    for (const u of [73, 22]) {
      const at = (v, h) => [
        1372.4 - ox + u * palmarCos - (v + 2.23) * palmarSin,
        h,
        -2115 - oz + u * palmarSin + (v + 2.23) * palmarCos,
      ]
      const cable = (a, b, h, t, col, r = 0.018) =>
        batch.quad(at(a, h - r), at(b, t - r), at(b, t + r), at(a, h + r), col)
      for (const side of [-1, 1]) {
        cable(0, side * 12, 7, 7.48, 0x48352a)
        cable(0, side * 12, 5.84, 6.23, 0x48352a)
        for (let n = 0; n < 9; n++) {
          const v = 1 + n * 0.35,
            w = v + 0.35
          const h = sin(n * Math.PI * 0.25) * 0.39,
            t = sin((n + 1) * Math.PI * 0.25) * 0.39
          for (const flip of [-1, 1])
            cable(v * side, w * side, 5.84 + h * flip, 5.84 + t * flip, 0x60492e, 0.023)
        }
        for (let n = 2; n < 20; n++) {
          const v = side * n * 0.59
          cable(
            v - 0.028,
            v + 0.028,
            5.8 + n * 0.019,
            5.8 + n * 0.019,
            n % 2 ? 0xffdc6e : 0x934732,
            0.056
          )
        }
      }
      for (let n = 0; n < 24; n++) {
        const a = (n * TAU) / 24,
          b = ((n + 1) * TAU) / 24
        const point = (t, r) => at(r * sin(t), 5.83 + r * cos(t))
        batch.quad(point(a, 0.96), point(b, 0.96), point(b, 0.85), point(a, 0.85), 0x89382b)
        if (n % 3 === 0)
          batch.quad(
            point(a, 0.91),
            point(a + 0.054, 0.91),
            point(a + 0.054, 0.06),
            point(a, 0.06),
            0x71432b
          )
      }
    }
  }
}

// Street-height fixtures use station distances along each way. The same
// coordinate owns both ends of a span even if it crosses a 160 m tile seam.
function roadsideHardware(batch, roads, ox, oz) {
  const owns = (x, z) => x >= ox && x < ox + tile && z >= oz && z < oz + tile
  const steel = 0x777a77
  const cable = 0x302d2e
  function rod(a, b, w, color) {
    batch.quad(
      [a[0], a[1] - w, a[2]],
      [b[0], b[1] - w, b[2]],
      [b[0], b[1] + w, b[2]],
      [a[0], a[1] + w, a[2]],
      color
    )
  }
  function lines(a, b) {
    for (const shift of [-1.14, 0, 1.14]) {
      const h = shift ? 8.87 : 7.73
      const ax = a.x - ox - a.dz * shift,
        az = a.z - oz + a.dx * shift
      const dx = b.x - ox - b.dz * shift - ax,
        dz = b.z - oz + b.dx * shift - az
      const sag = Math.min(1.1, (dx * dx + dz * dz) * 0.00047)
      let last = [ax, h, az]
      for (let k = 1; k <= 4; k++) {
        const t = k / 4
        const next = [ax + dx * t, h - 4 * sag * t * (1 - t), az + dz * t]
        rod(last, next, shift ? 0.019 : 0.03, cable)
        last = next
      }
    }
  }
  function pole({ x, z, dx, dz }, transformer) {
    x -= ox
    z -= oz
    batch.pole(x, 0, z, 0.132, 9.14, 0x897969)
    const at = (s, y) => [x - s * dz, y, z + s * dx]
    rod(at(-1.42, 8.6), at(1.42, 8.6), 0.087, 0x574c39)
    for (const side of [-1, 1]) {
      rod(at(0, 7.95), at(side * 0.81, 8.58), 0.032, steel)
      batch.pole(x - side * dz * 1.14, 8.6, z + side * dx * 1.14, 0.065, 0.28, cable)
    }
    if (transformer) {
      batch.pole(x + dx * 0.36, 6.2, z + dz * 0.36, 0.27, 0.91, 0x99a1a2)
      batch.pole(x + dx * 0.36, 7.09, z + dz * 0.36, 0.3, 0.083, steel)
    }
  }
  function median(x, z, dx, dz) {
    x -= ox
    z -= oz
    batch.pole(x, 0, z, 0.107, 8.3, steel)
    const at = (s, y) => [x - s * dz, y, z + s * dx]
    for (const side of [-1, 1]) {
      rod(at(0, 8.22), at(side * 0.37, 8.92), 0.085, steel)
      rod(at(side * 0.37, 8.92), at(side * 1.22, 9.53), 0.058, steel)
      rod(at(side * 1.22, 9.53), at(side * 3.4, 9.9), 0.058, steel)
      rod(at(side * 2.95, 9.85), at(side * 3.9, 9.9), 0.095, 0x555952)
      rod(at(side * 3, 9.75), at(side * 3.84, 9.8), 0.043, 0xffebbe)
    }
  }
  for (const [name, width, bridge, p, direction] of roads) {
    if (!name || bridge || width < 6.5 || width >= 18) continue
    const step = width >= 12 ? 48 : 38
    let next = step / 2,
      previous,
      lastMedian,
      station = 0
    for (let i = 2; i < p.length; i += 2) {
      const u = p[i - 2],
        v = p[i - 1]
      const length = hyp(p[i] - u, p[i + 1] - v)
      if (!length) continue
      const dx = (p[i] - u) / length,
        dz = (p[i + 1] - v) / length
      for (; next < length; next += step, station++) {
        const cx = u + next * dx,
          cz = v + next * dz
        if (cx < ox - 62 || cx > ox + tile + 62 || cz < oz - 62 || cz > oz + tile + 62) {
          previous = null
          continue
        }
        const downtown = cx > -1510 && cx < 1320 && cz > -1080 && cz < 1100
        if (direction && width >= 8 && dz * direction > 0) {
          const offset = width + 4
          const x = cx + offset * dz * direction,
            z = cz - offset * dx * direction
          const other = roadAt(x, z, cell(x, z)[0], 7)
          const mx = (cx + other.x) / 2,
            mz = (cz + other.z) / 2
          if (
            other.name === name &&
            other.d < 8 &&
            hyp(mx - cx, mz - cz) > width * 0.5 + 0.65 &&
            !inLane(mx, mz, 0.45) &&
            !blocked(mx, mz) &&
            !clearApproach(mx, mz)
          ) {
            if (owns(mx, mz)) {
              median(mx, mz, dx, dz)
              if (
                lastMedian &&
                name === 'Autopista Guayana' &&
                mx < -7000 &&
                hyp(mx - lastMedian[0], mz - lastMedian[1]) < 54
              ) {
                const [px, pz] = lastMedian
                for (const y of [6.44, 6.97]) {
                  const point = (t) => [
                    px - ox + (mx - px) * t,
                    y - 3.16 * t * (1 - t),
                    pz - oz + (mz - pz) * t,
                  ]
                  for (let t = 0; t < 1; t += 0.25) rod(point(t), point(t + 0.25), 0.023, cable)
                }
              }
            }
            lastMedian = [mx, mz]
          }
        }
        if (downtown || width > 9 || palmarApron(cx, cz)) {
          previous = null
          continue
        }
        const offset = (width / 2 + 2.5) * (direction || 1)
        const x = cx - dz * offset,
          z = cz + dx * offset
        const nearRoad = roadAt(x, z)
        if (
          nearRoad.d < nearRoad.w * 0.5 + 0.32 ||
          blocked(x, z) ||
          clearApproach(x, z) ||
          outdoorField(x, z)
        ) {
          previous = null
          continue
        }
        const current = { x, z, dx, dz }
        if (owns(x, z)) {
          pole(current, station % 4 === 0)
          if (previous) lines(previous, current)
        }
        previous = current
      }
      next -= length
    }
  }
}

// The Unare residential slabs are painted concrete, not office towers.
// Match each footprint to the largest mapped building part at import.
const unareColours = new Map()
for (const [index, height, colour] of unareApartments) {
  const block = city.blocks[index]
  block[0] = height
  unareColours.set(block, colour)
}
function unareEdge(panel, len, h, tint, levels, street) {
  panel(0, len, 0, h, 0, tint)
  if (len < 2.5) return
  panel(0, len, h - 0.3, h + 0.23, 0.07, 0x97928d)
  if (!street || len < 5) return
  const bays = Math.max(1, Math.floor(len / 3.9))
  const w = len / bays
  for (let i = 0; i < levels; i++) {
    const y = i * 3
    panel(0, len, y, y + 0.17, 0.09, 0xc3b7ae)
    for (let j = 0; j < bays; j++) {
      const x = j * w + w / 2
      panel(x - 1.06, x + 1.06, y + 0.9, y + 2.4, 0.035, 0x343e46)
      panel(x - 0.05, x + 0.05, y + 0.9, y + 2.4, 0.06, 0xaca69d)
      panel(x - 1.14, x + 1.14, y + 0.85, y + 0.98, 0.135, 0xe8e5d7)
    }
  }
  for (let j = 1; j < bays; j += 2) panel(j * w - 0.2, j * w + 0.2, 0, h, 0.14, 0x9c9691)
}

// Industrial parcels have high masonry bases, clerestory windows and
// sheet-metal loading doors. Reuse the building's opaque batch.
function warehouseEdge(solid, at, panel, len, h, seed, street, survey) {
  const siding = [0xc4b59b, 0xbbc0bc, 0xc5bfb1, 0x9d9584][seed % 4]
  cladding(
    solid,
    at,
    0,
    len,
    0,
    h,
    0,
    survey?.wall ?? siding,
    survey?.material === 'metal' ? 4 : 9,
    len / 4
  )
  if (!street || len < 2) return
  const steel = [0x243e65, 0x335282, 0x535d5b, 0x70695e, 0x38546c][seed % 5]
  panel(0, len, 0, h * 0.26, 0.02, 0x94816b)
  panel(0, len, h - 0.26, h + 0.16, 0.08, steel)
  if (len < 6 || h < 3.3) return
  panel(0.36, len - 0.36, h * 0.72, h * 0.86, 0.035, 0x464e54)
  for (let s = 0.21; s < len - 0.21; s += 3.6) panel(s, s + 0.13, 0, h, 0.06, steel)
  const door = Math.min(h * 0.86, 4.7)
  for (let centre = 4.6; centre < len - 3; centre += 23) {
    panel(centre - 2.91, centre + 2.91, 0, door + 0.12, 0.08, steel)
    cladding(solid, at, centre - 2.74, centre + 2.74, 0, door, 0.1, steel, 18, 2)
  }
}

// Short wall runs inferred from the street photographs. Each pair follows
// one side of a road. Breaks leave space for driveways and service access.
const vergeRuns = [
  // OSM way 156339040 along Carrera Roma. The open rail and parking
  // apron are visible in the street photographs of Residencias La Churuata.
  [359, 1128, 396, 1143, 0x837c6b, 1.16],
  [396, 1143, 425, 1150, 0x837c6b, 1.16],
  [425, 1150, 465, 1155, 0x837c6b, 1.16],
  [465, 1155, 595, 1159, 0x837c6b, 1.16],
  [595, 1159, 730, 1165, 0x837c6b, 1.16],
  [-3366.2, 2137.1, -3377.5, 2106.2, 0xf2ead3, 2.35],
  [-3365.6, 2135.9, -3381.3, 2141.4, 0xf2ead3, 2.35],
  [-3401, 1995, -3433, 1907, 0x44958d, 2.3],
  [-2895, 1944, -3028, 2004, 0xa3745d, 2.2],
  [-2889, 1961, -3024, 2022, 0x796f5a, 1.1],
  [-2261, 2081, -2264, 1965, 0xd4c6a9, 2],
  [-2134, 2549, -2179, 2499, 0x908277, 2.1],
  [-2182, 2495, -2214, 2443, 0x9e8877, 2],
  [14, 1390, 16, 1454, 0x9e7556, 1],
  [-714, 481, -684, 562, 0x948268, 1.1],
  [-695.4, 474, -665.4, 556, 0xd5cac1, 2],
  [612, -1215, 638, -1181, 0xc2b296, 2.5],
  [638, -1181, 704, -1124, 0xc2b296, 2.5],
  [1240, -282, 1268, -291, 0xd8d0bd, 2.15],
  [636, 237.2, 715, 209.6, 0x974f35, 1.16],
  [728, -827, 671, -763, 0x9d8264, 1.16],
  [1500, -362, 1644, -411, 0xead9b8, 2.45],
  [1511, -351, 1647, -397, 0xa7795e, 1.3],
]
// The side sign points away from the road and into the factory yard.
for (const [x, z, u, v, side] of yardFrontages) {
  // The glazed street frontage of C.C. Suata is visible from Neverí.
  // Omit the two estimated masonry walls in front of the shopping centre.
  if ((x === -4156.1 && z === 1678.1) || (x === -4220.5 && z === 1641.6)) continue
  vergeRuns.push([x, z, u, v, 0xb2a38c, 3.2, side])
}
const vergeWalls = new Map()
for (const [x, z, u, v, color, height, yard = 0] of vergeRuns) {
  const length = hyp(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  for (let s = 1; s < length - 3; s += 5) {
    if (!yard && s % 25 === 21) continue
    const a = x + s * dx,
      b = z + s * dz
    let clear = true
    // Road setbacks for factory yards have already been checked at build time.
    for (let i = 0; i <= 5 && clear; i += yard ? 2.5 : 1) {
      const px = a + i * dx,
        pz = b + i * dz
      if (blocked(px, pz, 0.3) || streetClearance(px, pz, false)) clear = false
      else if (!yard) {
        const rd = roadAt(px, pz)
        if (rd.d < rd.w / 2 + 1.74) clear = false
      }
    }
    if (!clear) continue
    const wall = {
      a,
      b,
      dx,
      dz,
      color,
      height,
      yard,
      gate: yard && (s === 16 || (s === 6 && length < 21)),
      vent: yard && s === 21,
    }
    for (let i = Math.floor((a - 7) / tile); i <= Math.floor((a + 7) / tile); i++)
      for (let j = Math.floor((b - 7) / tile); j <= Math.floor((b + 7) / tile); j++) {
        const key = i * 10000 + j
        if (!vergeWalls.has(key)) vergeWalls.set(key, [])
        vergeWalls.get(key).push(wall)
      }
  }
}

function paintVerge(batch, wall, ox, oz, street, leaves) {
  const { a, b, dx, dz, color, height, yard, gate } = wall
  const x = a - ox,
    z = b - oz
  const angle = atan2(dz, dx)
  const h = height <= 1.3 ? 0.54 : height
  prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.21, 0, h, gate ? 0xc3b9a4 : color, 0xd1c3ac, angle)
  if (!street) return
  const at = (s, y, offset = 0) => [x + s * dx - offset * dz, y, z + s * dz + offset * dx]
  const strip = (s, u, y, top, offset, tint) =>
    batch.quad(at(s, y, offset), at(u, y, offset), at(u, top, offset), at(s, top, offset), tint)

  if (yard) {
    const f = -yard * 0.122
    const sign = gate ? 0xc8c4b9 : 0x695b42
    // Continuous tilted sheet roof with an open truss bay above the enclosure.
    batch.quad(
      at(0, 3.84, 0.3 * yard),
      at(5, 3.84, 0.3 * yard),
      at(5, 4.55, 5.4 * yard),
      at(0, 4.55, 5.4 * yard),
      0x6c6659
    )
    strip(0, 5, 3.75, 3.87, 0.3 * yard, 0x574c43)
    strip(0, 5, 3.15, 3.26, 0.21 * yard, 0x4c443a)
    for (const k of [0, 2.5]) {
      strip(k, k + 0.057, 3.15, 3.84, 0.27 * yard, 0x434036)
      batch.quad(
        at(k, 3.17, 0.3 * yard),
        at(k + 1.16, 3.8, 0.3 * yard),
        at(k + 1.25, 3.8, 0.3 * yard),
        at(k + 0.09, 3.17, 0.3 * yard),
        0x42382c
      )
    }
    if (gate) {
      for (const s of [0, 5])
        prism(batch, x + s * dx, z + s * dz, 0.36, 0.41, 0, 3.78, 0x796757, 0xb09d8a, angle)
      for (const s of [1.16, 2.45, 3.84]) strip(s, s + 0.04, 0, 3.2, f, 0x61584b)
      for (const y of [0.25, 1.89, 3.02]) strip(0, 5, y, y + 0.06, f, 0x82634b)
      strip(2.45, 2.55, 0, 3.23, f * 1.17, 0x504439)
      return
    }
    strip(0, 0.24, 0, 3.25, f, 0x85755e)
    strip(0, 5, 0.02, 0.35, f, 0x5f5645)
    strip(0, 5, 2.94, 3.19, f, 0x928268)
    for (let j = wall.vent ? 2 : 0; j < 5; j += 2) {
      const a = 0.3 + 0.91 * j
      strip(a, a + 0.617, 0.27, 0.42 + sin(j * 5) * 0.1, f * 1.42, 0x70644f)
      strip(a + 0.22, a + 0.34, 2.41 + 0.22 * sin(j * 3), 3.08, f * 1.47, 0x9e8c72)
      strip(a + 0.32, a + 0.36, 2.02 + 0.32 * sin(j * 5), 2.88, f * 1.45, 0x957f66)
    }
    for (const s of [2.25, 3.97]) {
      strip(s, s + 0.025, 0.31, 2.98, f * 1.2, sign)
      strip(s + 0.028, s + 0.17, 2.55 + (s % 1) * 0.4, 3.03, f * 1.2, 0x7e7159)
      strip(s + 0.3, s + 1.01, 0.31, 0.32 + (s % 1) * 0.26, f * 1.2, 0x837863)
    }
    if (wall.vent) {
      strip(0.52, 2.06, 1.71, 2.9, f * 1.2, 0x292825)
      strip(1.29, 1.34, 1.7, 2.91, f * 1.3, 0x776e61)
      for (const y of [1.98, 2.26, 2.54]) strip(0.54, 2.06, y, y + 0.035, f * 1.3, 0x615e56)
      strip(0.4, 2.16, 2.86, 2.99, f * 1.5, 0x504733)
      prism(
        batch,
        x + dx * 0.38 - dz * f * 3,
        z + dz * 0.38 + dx * f * 3,
        0.96,
        0.52,
        0,
        0.71,
        0x91806b,
        0x5f5647,
        angle
      )
      const [u, , v] = at(0.2, 0, f * 3)
      batch.pole(u, 0, v, 0.1, 7.2, 0x574e40)
      for (let i = 0; i < 5; i += 2) {
        const [a, , b] = at(1.5 + i * 0.68, 0, -yard * (2.41 + i * 0.15))
        prism(
          batch,
          a,
          b,
          0.61,
          0.23,
          0,
          i === 1 ? 0.065 : 0.15,
          0x8d7859,
          0xb8a079,
          angle - 0.05 * i
        )
        weedClump(leaves, a + 0.14, b, 0.24 + i * 0.027)
      }
    }
    const [u, , v] = at(3.21, 0, -yard * 0.89)
    weedClump(leaves, u, v, 0.57)
    weedClump(leaves, u + dx * 0.48, v + dz * 0.48, 0.38)
    return
  }
  if (color === 0xd5cac1) {
    const brick = 0x944f35
    prism(batch, x, z, 0.42, 0.42, 0, 2.46, brick, 0xb98662, angle)
    for (const side of [-1, 1]) {
      strip(0.16, 4.88, 0.03, 0.61, side * 0.146, brick)
      strip(2.38, 2.55, 0.32, 2.08, side * 0.147, brick)
      for (const k of [0, 2.48]) {
        for (let i = 0; i < 6; i++) {
          const arch = (t) => at(k + 0.16 + 2.18 * t, 1.96 - 0.43 * sin(t * Math.PI), side * 0.15)
          batch.quad(
            arch(i / 6),
            arch((i + 1) / 6),
            at(k + 0.16 + (2.18 * (i + 1)) / 6, 2, side * 0.15),
            at(k + 0.16 + (2.18 * i) / 6, 2, side * 0.15),
            brick
          )
        }
      }
    }
  }
  if (color === 0xead9b8) {
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.24, 0.49, 0.59, 0xdbbf8e, 0xe3d6b8, angle)
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.27, 1.86, 1.98, 0xdabf8f, 0xefe0bb, angle)
    prism(batch, x + dx * 2.5, z + dz * 2.5, 5, 0.31, 2.4, 2.52, 0xebd8ac, 0xffebc4, angle)
  }
  if (color === 0x44958d) {
    for (const side of [-1, 1]) {
      for (let s = 0; s < 4.91; s += 0.39) strip(s, s + 0.074, 0.4, 2.28, side * 0.126, 0x2f746a)
      strip(0, 5, 2.26, 2.36, side * 0.145, 0x356057)
    }
  }

  prism(batch, x, z, 0.3, 0.33, 0, height + 0.25, 0xaa9a87, 0xd5c9ac, angle)
  if (height > 1.3) {
    for (const side of [-1, 1]) {
      const base = color === 0xf2ead3
      const patina = color === 0xc2b296 || color === 0x908277
      if (patina) {
        strip(0.1, 5, height - 0.23, height, side * 0.128, 0x8e7a63)
        for (const k of [0.15, 0.31, 0.7, 2.94, 4.5])
          strip(k, k + 0.101, height - 0.23 - (k % 1), height - 0.22, side * 0.129, 0xa2937e)
        if (color === 0xc2b296 && side === -1) {
          // Traces of faded wall paint. No party lettering or brand artwork.
          strip(0.17, 4.92, 0.38, 2.01, -0.132, 0xd2c7a8)
          strip(0.49, 4.23, 1.49, 1.6, -0.141, 0x966648)
          strip(1.15, 4.79, 0.68, 0.78, -0.141, 0xab8167)
          for (let j = 0; j < 6; j++) {
            const s = 0.33 + j * 0.75,
              h = 0.27 + 0.27 * sin(35 * j)
            strip(s, s + 0.12, 1.89 - h, 2.09, -0.152, 0x97876c)
            const mark = (k, h) => at(s + 0.28 + 0.28 * cos(k), 1.13 + h + 0.24 * sin(k), -0.147)
            for (let k = 0; k < 6; k++) {
              const a = (k * TAU) / 6,
                b = a + TAU / 6
              batch.quad(mark(a, 0), mark(b, 0), mark(b, 0.052), mark(a, 0.052), 0xb17a5a)
            }
          }
        }
        strip(0.2, 1.9, 0.51, 1.05, side * 0.137, 0xd7c5a9)
        strip(0.52, 1.62, 0.63, 0.72, side * 0.147, 0xae8a6a)
        const [u, , v] = at(2.79, 0, side * 1.1)
        weedClump(leaves, u, v, 0.8)
      }
      strip(0, 5, 0.03, base ? 0.95 : 0.4, side * 0.119, base ? 0xb87952 : 0x806b58)
    }
    return
  }
  if (color === 0xa7795e) {
    for (let s = 0.1; s < 4.9; s += 0.42)
      for (const y of [0.96, 1.39]) {
        const pt = (k) =>
          at(s + 0.2 * cos((k * Math.PI) / 2), y + 0.2 * sin((k * Math.PI) / 2), -0.035)
        for (let j = 0; j < 4; j++)
          batch.quad(
            pt(j),
            pt(j + 1),
            at(
              s + 0.24 * cos(((j + 1) * Math.PI) / 2),
              y + 0.24 * sin(((j + 1) * Math.PI) / 2),
              -0.035
            ),
            at(s + 0.24 * cos((j * Math.PI) / 2), y + 0.24 * sin((j * Math.PI) / 2), -0.035),
            0xccc4ab
          )
      }
  }
  if (color === 0x974f35) {
    prism(batch, x, z, 0.7, 0.51, 0.42, 1.89, 0xe4d9c4, 0xf9efe3, angle)
    batch.quad(
      at(-0.35, 1.86, -0.26),
      at(0.35, 1.86, -0.26),
      at(0.09, 2.22, -0.26),
      at(-0.09, 2.22, -0.26),
      0xeee4ce
    )
  }
  const frame = 0x444942
  for (let i = 0; i <= 5; i += 0.31)
    batch.quad(at(i, h), at(i + 0.027, h), at(i + 0.027, 1.9), at(i, 1.9), frame)
  batch.quad(at(0, 1.88), at(5, 1.88), at(5, 1.94), at(0, 1.94), frame)
}

// Villa Bahía. The two street fronts and dirt access are inferred from
// Wilmer Osario’s CC0 photograph and the space between detected houses.
// The exact lot, dimensions and position of the junction are uncertain.
const bahiaCos = cos(0.365),
  bahiaSin = sin(0.365)
const bahiaLots = [
  [8, 2.8, 7.8, 5.6, 4.14, 0xae7a50],
  [-8, 1, 7.9, 7, 6.84, 0x907b6d],
  [-6.2, 7.2, 4.25, 5.4, 2.74, 0x917661],
  [6.4, 7, 4.8, 2.8, 2.96, 0x99816a],
  [1.94, 10.42, 2.78, 1.9, 2.02, 0x888379],
]
function bahiaAccess(x, z) {
  return z > 5756 && z < 5790 && x > -7042 && x < -7008
}
function bahiaBarrier(x, z, r) {
  const u = (x + 7026) * bahiaCos - (z - 5774) * bahiaSin
  const v = (x + 7026) * bahiaSin + (z - 5774) * bahiaCos
  return bahiaLots.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + r && Math.abs(v - b) < d / 2 + r)
}
function bahiaFronts(solid, signs, ox, oz, street, leaves) {
  const at = (u, v, y) => [
    -7026 - ox + u * bahiaCos + v * bahiaSin,
    y,
    5774 - oz - u * bahiaSin + v * bahiaCos,
  ]
  const box = (u, v, w, d, low, high, col, roof) => {
    const [x, , z] = at(u, v, 0)
    prism(solid, x, z, w, d, low, high, col, roof, -0.365)
  }
  const iron = 0x453a32,
    cement = 0xb39e88
  for (const [u, v, w, d, h, tint] of bahiaLots) box(u, v, w, d, 0, h, tint, 0xa1937e)
  if (!street) return
  // Recessed shutters behind the apron's concrete posts.
  function front(u, v, w, y, h, col) {
    solid.quad(
      at(u + w / 2, v, y),
      at(u - w / 2, v, y),
      at(u - w / 2, v, y + h),
      at(u + w / 2, v, y + h),
      col
    )
  }
  for (const u of [6.2, 9.88]) {
    front(u, -0.023, 3.31, 0.03, 3.04, iron)
    for (let y = 0.12; y < 3; y += 0.148) front(u, -0.048, 3.24, y, 0.04, 0x79706a)
  }
  for (const u of [4.27, 8, 11.73]) box(u, -0.16, 0.3, 0.42, 0, 3.37, 0xc79c77)
  box(8, -0.55, 8.04, 1.32, 3.08, 3.35, iron)
  box(5.31, -1.14, 2.6, 0.22, 3.32, 4.24, 0xe9c887)
  if (signs)
    signFace(
      signs,
      bahiaSign,
      at(6.56, -1.28, 3.41),
      at(4.17, -1.28, 3.41),
      at(4.17, -1.28, 4.19),
      at(6.56, -1.28, 4.19)
    )
  for (const u of [-3.82, 3.96]) {
    const [x, , z] = at(u, 0.93, 0)
    weedClump(leaves, x, z, 0.44)
    weedClump(leaves, x - 0.33, z + 0.51, 0.28)
  }
  for (const u of [-3.75, 3.97]) {
    box(u, 6.7, 0.18, 7.6, 0, 1.98, 0x746656)
    for (let v = 3.06; v < 10.36; v += 2.1) box(u, v, 0.27, 0.24, 0, 2.25, 0x8b7b63)
  }
  // Unfinished second floor and exposed reinforcement.
  for (const u of [-11.74, -8.12, -4.23]) {
    box(u, -2.59, 0.26, 0.27, 0, 7.05, cement)
    box(u, -2.61, 0.053, 0.053, 7.05, 7.65, iron)
  }
  for (const u of [-9.87, -6.17]) {
    front(u, -2.54, 1.46, 4.32, 1.37, iron)
    for (let t = -0.58; t < 0.7; t += 0.27) front(u + t, -2.59, 0.04, 4.32, 1.37, cement)
  }
  for (const h of [3.27, 6.76]) box(-8, -2.65, 8, 0.44, h, h + 0.26, cement)
  front(-6.04, -2.55, 2.65, 0, 3.2, 0x68615b)
  for (const v of [-1.82, 1, 3.99]) box(-4.01, v, 0.16, 0.28, 0, 7.02, cement)
  for (const v of [11.19, 13.99]) {
    const [x, , z] = at(-1.9, v, 0)
    weedClump(leaves, x, z, 2.18)
  }
  for (const [u, v] of [
    [-3.81, -3.41],
    [-3.74, 10.2],
  ]) {
    box(u, v, 0.19, 0.19, 0, 8.27, 0x806a54)
    box(u, v, 2.06, 0.14, 7.77, 7.9, 0x6e5642)
    for (const s of [-0.83, 0, 0.83]) box(u + s, v, 0.078, 0.08, 7.89, 8.08, iron)
  }
  for (const u of [-3.4, 2.82]) {
    box(u, 9, 0.16, 0.16, 0, 6.21, 0x815f44)
    box(u, 9, 1.76, 0.1, 5.92, 6.07, iron)
  }
  // Galvanized lean-to and the narrow through passage behind the shops.
  box(1.94, 10.42, 3.27, 2.83, 2.03, 2.14, 0x595754)
  front(1.53, 9.43, 1.78, 0.04, 1.89, 0x3d3933)
  for (let s = 2.45; s < 3.26; s += 0.13) front(s, 9.42, 0.064, 0.02, 1.99, 0xafad9f)
  for (let s = 0.14; s < 2.53; s += 0.8) box(s, 9.16, 0.072, 0.08, 0, 2.09, 0x74604f)
  for (const v of [-3.41, 9]) {
    for (const y of [5.49, 5.86]) {
      const point = (t, h) =>
        at(
          -3.81 + t * (v < 0 ? 12 : 6.63),
          v + t * (v < 0 ? 2.15 : 0),
          y - 0.44 * t - 0.93 * t * (1 - t) + h
        )
      for (let t = 0; t < 1; t += 0.25)
        solid.quad(point(t, 0), point(t + 0.25, 0), point(t + 0.25, 0.034), point(t, 0.034), iron)
    }
  }
  box(8.19, -1.26, 0.09, 0.1, 3.33, 5.48, 0x483e33)
  front(-4.63, -2.78, 0.63, 1.78, 0.41, 0xcaa47b)
  for (let i = 0; i < 3; i++) front(-4.63, -2.82, 0.47, 1.86 + i * 0.12, 0.037, 0x934435)
  for (let i = 0; i < 7; i++) front(-7.25 + i * 0.39, -2.56, 0.04, 0.04, 3.12, 0x524b43)
  for (const s of [-0.83, 0, 0.83]) {
    let prev = at(-3.81 + s, -3.41, 8)
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      const next = at(-3.81 + s + t * 0.07, -3.41 + 13.61 * t, 8 - 1.7 * t * (1 - t))
      const raised = ([x, y, z]) => [x, y + 0.045, z]
      solid.quad(prev, next, raised(next), raised(prev), iron)
      prev = next
    }
  }
}

const bahiaPath = [-7004, 5756, -7002, 5783, -6995, 5800, -6989, 5817, -6979, 5839]
function bahiaGround(c) {
  c.save()
  c.translate(-7026, 5774)
  c.rotate(-0.365)
  c.fillStyle = '#a57b55'
  c.fillRect(-12.5, -5.87, 25, 15.76)
  c.fillStyle = '#6146349a'
  for (const [u, v, w, d, h] of bahiaLots)
    c.fillRect(u - w / 2 + h * 0.25, v - d / 2 - h * 0.47, w, d)
  c.restore()
  c.beginPath()
  path(c, [-7029, 5767, -7026, 5774, -7024, 5781, -7030, 5787])
  c.lineWidth = 7.3
  c.strokeStyle = '#bc8b5d'
  c.stroke()
  c.beginPath()
  path(c, bahiaPath)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [width, color] of [
    [11, '#96734484'],
    [8, '#bb885a'],
    [5.4, '#c99265'],
  ]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.strokeStyle = '#b98052c7'
  c.setLineDash([0.23, 0.38, 1.1, 0.47])
  c.lineWidth = 0.62
  c.stroke()
  c.setLineDash([])
}

// Paint narrow jointed pavement along the mapped residential roads.
// Rendering uses the existing ground canvas, clipped at tile boundaries.
function residentialPavement(c, roads, ox, oz) {
  c.save()
  for (const [name, w, , p] of roads) {
    if (
      ![
        'Carrera Roma',
        'Carrera Pekín',
        'Carrera India',
        'Carrera Seúl',
        'Calle Malasia',
        'Calle China',
        'Calle Ceilán',
        'Carrera Formosa',
        'Calle Tokio',
        'Calle Indonesia',
      ].includes(name)
    )
      continue
    for (let i = 2; i < p.length; i += 2) {
      let dx = p[i] - p[i - 2],
        dz = p[i + 1] - p[i - 1],
        length = hyp(dx, dz)
      if (length < 2) continue
      c.save()
      c.translate(p[i - 2], p[i - 1])
      c.rotate(atan2(dz, dx))
      for (const side of [-1, 1]) {
        const edge = side * (w * 0.5 + 0.22)
        // Test each slab centre against intersecting and turning lanes.
        for (let j = 0; j < length; j += 2.12) {
          const size = Math.min(2.12, length - j)
          const x = p[i - 2] + ((j + size * 0.5) * dx - (edge + side * 0.76) * dz) / length
          const z = p[i - 1] + ((j + size * 0.5) * dz + (edge + side * 0.76) * dx) / length
          if (x < ox - 2 || x > ox + tile + 2 || z < oz - 2 || z > oz + tile + 2) continue
          const nearest = roadAt(x, z, roads)
          if (nearest.d < nearest.w * 0.5 + 0.72) continue
          c.fillStyle = '#bcb1a1'
          c.fillRect(j, edge, size, side * 1.53)
          c.fillStyle = '#8d857b'
          c.fillRect(j, edge, size, side * 0.12)
          c.fillRect(j, edge, 0.073, side * 1.53)
        }
      }
      c.restore()
    }
  }
  c.restore()
}

;
// © OpenStreetMap contributors. ODbL 1.0. See tools/grounds.py and MAP-LICENSE.md.
const grounds={"loyola":{"id":756056827,"outline":[1872.6,-168.9,1860.8,-347.9,1898.2,-560.7,2211.1,-671.6,2254.2,-571.8,2120.6,-519.4,2221.6,-310.8,2016.2,-295.6,2030.0,-191.1,1872.6,-168.9],"runs":[[1872.6,-168.9,1860.8,-347.9,1862.8,-359.2],[1866.0,-377.5,1898.2,-560.7,2211.1,-671.6,2254.2,-571.8,2120.6,-519.4,2176.6,-403.7],[2187.1,-382.0,2221.6,-310.8,2179.4,-307.7],[2170.6,-307.0,2107.4,-302.4],[2068.2,-299.5,2016.2,-295.6,2030.0,-191.1,1872.6,-168.9]],"features":[[729965855,"track","running",[1909.0,-186.1,1892.0,-196.1,1877.7,-318.0,1885.3,-338.0,1943.2,-345.7,1959.8,-330.2,1964.7,-293.8,1966.6,-273.8,1975.0,-212.8,1967.5,-194.9,1909.0,-186.1]],[789059396,"pitch","soccer",[1896.1,-214.2,1964.5,-222.1,1955.0,-322.3,1885.9,-314.1,1896.1,-214.2]],[918014839,"pitch","multi",[2070.6,-344.2,2118.6,-343.2,2117.9,-311.8,2070.0,-312.8,2070.6,-344.2]]]},"ucab":{"id":756054751,"outline":[1819.4,-80.3,1872.6,-168.9,2030.0,-191.1,2016.2,-295.6,2221.6,-310.8,2242.7,-312.4,2244.3,-195.5,2165.5,-75.0,2009.4,55.8,1879.9,104.7,1819.4,-80.3],"runs":[[1819.8,-81.0,1872.1,-168.1],[2222.6,-310.9,2242.7,-312.4,2244.3,-195.5,2210.9,-144.3],[2189.3,-111.3,2165.5,-75.0,2124.1,-40.3],[1996.4,60.7,1916.8,90.7],[1905.8,94.9,1879.9,104.7,1825.1,-63.0]],"features":[[729965856,"pitch","soccer",[2102.2,-198.2,2046.2,-190.4,2033.4,-281.3,2089.4,-289.1,2102.2,-198.2]],[729965857,"pitch","soccer",[2189.5,-273.8,2190.3,-244.2,2239.2,-245.4,2238.4,-275.1,2189.5,-273.8]],[729965864,"pitch","",[2129.1,-253.9,2126.6,-272.3,2137.5,-273.6,2139.7,-255.1,2129.1,-253.9]],[756106174,"steps","",[1971.6,-48.0,1977.7,-50.1]],[756106183,"steps","",[2034.6,-68.2,2037.6,-65.4]],[756107288,"steps","",[1929.4,-28.4,1936.7,-7.9]],[756107289,"steps","",[1936.7,-7.9,1940.3,-8.7]],[756107294,"steps","",[1959.2,-32.3,1960.6,-28.7,1958.2,-27.8,1956.7,-31.6]],[756239787,"steps","",[2048.0,-55.5,2051.5,-52.4]],[756239791,"steps","",[2088.4,-82.1,2089.1,-89.2]],[756239792,"steps","",[2121.7,-102.6,2123.1,-96.6]],[789054543,"handrail","",[1959.2,1.0,1960.2,3.5,1959.0,4.0,1959.7,5.6,1960.1,5.4,1965.0,3.5]],[789059371,"steps","",[2117.6,-110.7,2116.5,-114.9]],[789059375,"steps","",[2124.5,-162.2,2134.0,-162.4]],[789059377,"fence","",[2137.5,-273.6,2126.6,-272.3,2129.1,-253.9,2139.7,-255.1,2137.5,-273.6]],[789059384,"steps","",[1919.2,-121.8,1926.0,-124.5]],[789059386,"steps","",[2078.4,-83.8,2075.3,-84.4]],[789131320,"handrail","",[1969.7,-71.6,1967.3,-77.9,1968.0,-80.1,1969.8,-80.9,1972.1,-81.1,1973.8,-80.2,1976.1,-76.8,1975.5,-76.1,1973.0,-77.8,1972.4,-79.4,1968.2,-78.0,1968.8,-76.4,1970.4,-71.8]],[789131321,"handrail","",[1967.2,-70.7,1964.9,-77.4,1966.5,-81.4,1970.5,-83.1,1973.4,-83.0,1975.5,-81.5,1977.1,-78.4,1977.6,-79.1]],[789131322,"handrail","",[1972.2,-72.4,1970.6,-77.0,1971.6,-77.3,1974.5,-75.1,1973.9,-74.4]],[918014837,"pitch","soccer",[2216.2,-241.9,2216.5,-216.0,2233.7,-216.2,2233.3,-242.2,2216.2,-241.9]]]},"orinokia":{"id":20009350,"outline":[-1708.7,315.9,-1613.9,578.5,-1601.8,573.9,-1594.0,570.9,-1587.1,568.4,-1584.7,574.0,-1584.1,575.0,-1583.2,576.0,-1582.0,576.7,-1580.9,577.1,-1579.6,577.2,-1578.1,577.0,-1576.8,576.7,-1507.6,552.4,-1504.7,551.6,-1501.5,551.1,-1494.5,550.0,-1476.7,545.8,-1473.6,545.0,-1468.5,543.1,-1418.9,525.1,-1409.7,521.6,-1405.9,519.9,-1402.3,517.4,-1397.0,513.7,-1395.4,512.9,-1393.3,511.9,-1342.0,494.0,-1333.2,490.9,-1302.3,480.1,-1299.3,479.4,-1296.3,479.1,-1291.9,478.7,-1290.0,478.4,-1287.9,477.7,-1244.8,462.0,-1227.0,455.4,-1220.4,452.6,-1207.8,446.9,-1190.7,440.1,-1178.1,435.0,-1161.6,428.7,-1120.2,413.7,-1105.8,408.1,-1099.7,405.5,-1092.7,401.7,-1085.0,396.6,-1075.9,389.8,-1088.9,352.0,-1031.2,332.5,-1020.6,361.7,-1019.3,362.9,-1017.8,363.5,-1015.7,364.0,-1010.9,364.1,-1007.8,363.8,-1005.8,363.4,-1004.1,362.7,-1002.5,361.8,-984.8,348.1,-976.9,340.4,-975.8,338.9,-974.8,336.7,-972.2,331.3,-971.3,329.7,-970.6,328.7,-954.0,311.7,-951.6,309.4,-950.5,307.9,-949.6,306.3,-948.9,304.1,-948.8,303.0,-948.8,301.8,-948.8,301.0,-949.2,299.7,-949.6,298.8,-950.1,297.9,-950.7,297.1,-949.9,294.1,-947.8,286.1,-946.8,282.0,-942.6,280.8,-816.2,233.5,-814.5,232.6,-813.2,231.6,-812.2,230.1,-811.4,228.4,-810.7,226.5,-810.6,224.8,-810.8,222.9,-811.3,220.7,-811.9,218.5,-813.7,214.1,-831.1,167.2,-832.8,162.7,-856.6,98.8,-859.3,90.4,-860.6,86.5,-877.4,34.7,-878.1,33.1,-879.2,31.6,-880.6,30.2,-882.4,28.8,-884.8,27.9,-886.8,27.3,-889.8,27.0,-891.3,27.1,-893.1,27.5,-894.6,27.9,-906.6,32.5,-920.8,38.3,-928.8,42.1,-931.5,44.0,-936.1,47.3,-939.1,49.5,-941.4,50.9,-943.2,51.7,-944.7,52.2,-971.6,62.7,-1022.3,82.6,-1030.6,86.4,-1038.4,91.2,-1041.8,93.9,-1050.8,101.2,-1055.1,104.7,-1069.8,120.4,-1076.7,129.4,-1083.3,139.6,-1075.7,149.2,-1088.7,170.6,-1091.0,175.4,-1092.5,179.5,-1092.7,181.7,-1093.0,184.0,-1099.5,184.1,-1103.8,185.8,-1108.5,187.6,-1136.8,222.4,-1144.1,231.8,-1151.7,240.2,-1155.9,244.4,-1165.5,253.6,-1170.4,258.0,-1177.3,263.6,-1184.4,269.1,-1194.1,275.3,-1204.9,282.5,-1216.5,289.4,-1224.2,293.3,-1232.1,297.1,-1244.3,301.8,-1262.1,308.0,-1279.5,313.9,-1281.6,314.6,-1282.8,315.5,-1283.4,316.3,-1284.0,317.2,-1284.4,318.3,-1284.6,319.6,-1284.5,320.9,-1284.3,321.9,-1283.9,322.9,-1283.4,324.0,-1282.8,325.1,-1286.1,326.3,-1291.4,328.2,-1296.1,329.9,-1300.4,331.4,-1303.9,332.7,-1305.4,329.8,-1306.4,328.4,-1308.1,326.6,-1310.4,325.1,-1312.3,324.3,-1314.4,323.7,-1317.1,323.5,-1318.7,323.6,-1321.0,323.9,-1331.4,326.6,-1338.2,328.8,-1347.2,332.3,-1359.9,337.1,-1367.5,334.3,-1399.8,343.7,-1406.7,345.2,-1416.7,346.9,-1422.8,347.6,-1431.0,348.3,-1439.6,348.3,-1455.2,347.9,-1468.4,346.5,-1498.3,342.9,-1533.1,338.4,-1558.5,335.8,-1587.2,333.2,-1626.2,328.3,-1669.6,322.5,-1670.8,321.0,-1672.3,319.2,-1689.2,317.0,-1691.0,320.3,-1693.4,324.7,-1704.9,317.4,-1708.7,315.9],"runs":[[-1708.3,317.2,-1613.9,578.5,-1605.7,575.4],[-1589.7,569.3,-1587.1,568.4,-1584.7,574.0,-1584.1,575.0,-1583.2,576.0,-1582.0,576.7,-1580.9,577.1,-1579.6,577.2,-1578.1,577.0,-1576.8,576.7,-1507.6,552.4,-1504.7,551.6,-1501.5,551.1,-1494.5,550.0,-1476.7,545.8,-1473.6,545.0,-1468.5,543.1,-1418.9,525.1,-1409.7,521.6,-1405.9,519.9,-1402.3,517.4,-1397.0,513.7,-1395.4,512.9,-1393.3,511.9,-1344.6,494.9],[-1339.4,493.1,-1333.2,490.9,-1302.3,480.1,-1299.3,479.4,-1296.3,479.1,-1291.9,478.7,-1290.0,478.4,-1287.9,477.7,-1244.8,462.0,-1227.0,455.4,-1220.4,452.6,-1207.8,446.9,-1190.7,440.1,-1178.1,435.0,-1161.6,428.7,-1120.2,413.7,-1105.8,408.1,-1099.7,405.5,-1092.7,401.7,-1085.0,396.6,-1075.9,389.8,-1087.3,356.6],[-1030.8,333.7,-1020.6,361.7,-1019.3,362.9,-1017.8,363.5,-1015.7,364.0,-1010.9,364.1,-1007.8,363.8,-1006.5,363.6],[-975.4,338.0,-974.8,336.7,-972.2,331.3,-971.3,329.7,-970.6,328.7,-969.5,327.6],[-965.3,323.3,-954.0,311.7,-952.9,310.7],[-922.1,273.1,-881.3,257.8],[-815.6,233.2,-814.5,232.6,-813.2,231.6,-812.2,230.1,-811.4,228.4,-810.7,226.5,-810.6,224.8,-810.8,222.9,-811.3,220.7,-811.9,218.5,-813.7,214.1,-829.6,171.1],[-834.2,158.8,-856.6,98.8,-858.0,94.4],[-860.6,86.4,-877.4,34.7,-878.1,33.1,-879.2,31.6,-880.6,30.2,-882.4,28.8,-883.3,28.5],[-1079.7,144.2,-1075.7,149.2,-1088.7,170.6,-1091.0,175.4,-1092.5,179.5,-1092.7,181.7,-1093.0,184.0,-1099.5,184.1,-1099.9,184.3],[-1166.0,254.1,-1170.4,258.0,-1177.3,263.6,-1182.7,267.8],[-1201.5,280.3,-1204.9,282.5,-1206.6,283.5],[-1347.2,332.3,-1359.9,337.1,-1363.5,335.8],[-1410.1,345.8,-1416.7,346.9,-1422.8,347.6,-1431.0,348.3,-1439.6,348.3,-1455.2,347.9,-1468.4,346.5,-1498.3,342.9,-1533.1,338.4,-1558.5,335.8,-1587.2,333.2,-1626.2,328.3,-1663.4,323.3],[-1693.0,324.0,-1693.4,324.7,-1698.1,321.8]],"features":[[1461954540,"steps","",[-1344.4,487.6,-1342.0,494.0]]]},"italo":{"id":469671124,"outline":[2386.3,1403.9,2021.1,1637.5,2158.9,1932.4,2026.1,2038.7,2125.1,2208.2,2266.9,2146.0,2339.2,2056.2,2456.5,2055.3,2468.9,1985.1,2473.3,1951.0,2523.9,1929.8,2570.7,1909.2,2605.4,1883.9,2608.7,1880.5,2617.6,1875.3,2386.3,1403.9],"runs":[[2617.6,1875.3,2532.7,1702.3],[2524.9,1686.3,2386.3,1403.9,2251.1,1490.4],[2232.6,1502.2,2213.7,1514.3],[2141.2,1560.7,2121.3,1573.5],[2114.2,1578.0,2109.4,1581.1],[2096.5,1589.3,2048.6,1619.9],[2041.5,1624.5,2021.1,1637.5,2031.1,1659.0],[2055.1,1710.4,2158.9,1932.4]],"features":[[136558155,"pitch","tennis",[2516.1,1782.7,2496.1,1783.0,2495.4,1743.4,2515.4,1743.0,2516.1,1782.7]],[136558158,"pitch","tennis",[2515.4,1743.0,2495.4,1743.4,2495.5,1701.1,2516.0,1701.4,2515.4,1743.0]],[136558159,"pitch","tennis",[2461.0,1810.3,2459.7,1770.4,2438.7,1771.1,2440.1,1811.0,2461.0,1810.3]],[138185593,"pitch","baseball",[2382.1,1611.4,2441.5,1567.8,2481.2,1639.6,2464.9,1654.3,2441.2,1666.2,2420.7,1664.4,2382.1,1611.4]],[138190920,"swimming_pool","",[2194.3,1617.8,2193.4,1625.7,2188.1,1631.6,2190.4,1636.6,2194.9,1632.5,2194.3,1629.5,2208.2,1621.6,2194.3,1617.8]],[138190922,"swimming_pool","",[2225.9,1636.9,2231.8,1646.8,2254.6,1635.4,2248.1,1625.1,2225.9,1636.9]],[138190923,"swimming_pool","swimming",[2215.5,1721.4,2227.7,1770.4,2248.9,1765.1,2236.8,1716.1,2215.5,1721.4]],[138190924,"swimming_pool","",[2213.2,1601.9,2193.1,1614.9,2223.0,1623.1,2242.6,1609.8,2213.2,1601.9]],[138190938,"swimming_pool","",[2316.9,2060.4,2321.4,2054.3,2320.2,2049.3,2313.3,2044.0,2306.3,2043.7,2304.5,2040.5,2305.1,2036.1,2301.9,2034.1,2296.2,2036.4,2295.1,2041.4,2298.6,2043.5,2302.1,2043.7,2302.7,2046.9,2296.8,2047.2,2295.3,2048.7,2294.2,2051.4,2296.5,2054.3,2302.1,2054.3,2303.3,2050.5,2308.6,2055.2,2313.7,2054.9,2311.6,2059.6,2314.2,2061.6,2316.9,2060.4]],[842061181,"pitch","tennis",[2489.7,1744.0,2470.0,1744.2,2469.5,1703.7,2489.4,1703.6,2489.7,1744.0]],[842061182,"pitch","tennis",[2491.6,1785.5,2472.0,1785.7,2471.5,1745.1,2491.4,1745.0,2491.6,1785.5]],[842061183,"pitch","tennis",[2466.9,1764.0,2447.2,1764.2,2446.7,1723.6,2466.6,1723.5,2466.9,1764.0]],[842061184,"pitch","soccer",[2397.3,1672.6,2446.9,1686.8,2419.8,1780.5,2370.2,1766.4,2397.3,1672.6]],[842061185,"pitch","soccer",[2313.7,1642.1,2392.8,1665.7,2359.2,1776.6,2280.2,1753.0,2313.7,1642.1]],[842061186,"pitch","basketball",[2128.8,1767.4,2141.2,1783.1,2164.3,1765.2,2151.9,1749.5,2128.8,1767.4]],[842061187,"pitch","basketball",[2135.9,1790.2,2148.2,1805.9,2171.3,1788.0,2159.0,1772.4,2135.9,1790.2]],[842061188,"pitch","basketball",[2179.4,1803.0,2198.9,1798.6,2192.4,1770.2,2172.9,1774.6,2179.4,1803.0]],[842061189,"pitch","basketball",[2171.7,1772.6,2191.2,1768.3,2185.0,1739.9,2165.4,1744.1,2171.7,1772.6]],[842061190,"pitch","soccer",[2097.8,2009.3,2138.7,2022.2,2118.9,2084.2,2078.0,2071.3,2097.8,2009.3]],[842061319,"pitch","tennis",[2331.3,1487.9,2319.9,1525.5,2338.9,1531.1,2350.2,1493.5,2331.3,1487.9]],[842061320,"pitch","tennis",[2345.5,1512.7,2334.1,1550.3,2353.1,1555.9,2364.5,1518.3,2345.5,1512.7]],[842061321,"pitch","tennis",[2367.9,1501.8,2356.6,1539.4,2375.5,1545.1,2386.9,1507.5,2367.9,1501.8]],[842061322,"pitch","tennis",[2320.0,1524.7,2308.6,1562.3,2327.6,1567.9,2338.9,1530.3,2320.0,1524.7]],[1387205928,"swimming_pool","",[2157.8,1670.0,2187.6,1651.5,2192.4,1660.4,2161.2,1677.5,2157.8,1670.0]]]},"costa":{"id":881956676,"outline":[710.5,-1018.7,741.4,-985.4,698.8,-940.9,730.0,-914.6,720.2,-903.6,760.0,-867.2,835.3,-951.9,841.3,-961.3,843.9,-971.2,845.7,-982.3,844.3,-990.2,839.8,-998.6,827.0,-1010.7,761.4,-1070.9,710.5,-1018.7],"runs":[[710.5,-1018.7,741.4,-985.4,699.2,-941.4],[708.8,-932.5,730.0,-914.6,720.2,-903.6,760.0,-867.2,777.0,-886.4],[782.6,-892.6,835.3,-951.9,841.3,-961.3,843.9,-971.2,845.7,-982.3,844.3,-990.2,839.8,-998.6,838.3,-1000.0],[797.1,-1038.1,761.4,-1070.9,755.4,-1064.7],[724.6,-1033.1,710.5,-1018.7]],"features":[]},"cachamay":{"id":158105610,"outline":[3995.2,-2056.8,4083.8,-1890.8,4093.9,-1871.7,3950.9,-1763.1,3933.7,-1752.2,3837.5,-1690.9,3650.7,-1587.6,3551.6,-1551.1,3483.5,-1572.6,3438.6,-1633.5,3377.4,-1703.3,3372.4,-1727.0,3384.7,-1750.7,3483.2,-1837.1,3452.6,-1873.8,3592.1,-2132.0,3680.1,-2133.2,3680.0,-2122.8,3725.0,-2120.4,3724.4,-2084.4,3774.3,-2112.5,3824.3,-2128.3,3923.0,-2060.0,3926.1,-2059.9,3995.2,-2056.8],"runs":[[3995.2,-2056.8,4083.8,-1890.8,4092.3,-1874.8],[4060.2,-1846.1,4031.2,-1824.1],[3868.3,-1710.6,3837.5,-1690.9,3682.2,-1605.0],[3669.5,-1598.0,3653.1,-1588.9],[3642.2,-1584.5,3551.6,-1551.1,3505.1,-1565.8],[3499.2,-1567.6,3483.5,-1572.6,3456.8,-1608.7],[3442.9,-1627.6,3438.6,-1633.5,3377.4,-1703.3,3372.8,-1725.2],[3373.4,-1728.9,3384.7,-1750.7,3474.0,-1829.0],[3480.3,-1834.6,3483.2,-1837.1,3467.8,-1855.6],[3462.3,-1862.1,3452.6,-1873.8,3592.1,-2132.0,3595.3,-2132.1],[3646.7,-2132.8,3680.1,-2133.2,3680.0,-2122.8,3725.0,-2120.4,3724.4,-2084.4,3774.3,-2112.5,3824.3,-2128.3,3923.0,-2060.0,3926.1,-2059.9,3995.2,-2056.8]],"features":[[610763505,"pitch","soccer",[3678.8,-1894.7,3750.6,-1895.6,3754.7,-1884.9,3754.4,-1798.6,3751.9,-1788.9,3680.1,-1788.0,3677.6,-1798.1,3676.7,-1884.1,3678.8,-1894.7]],[630765570,"pitch","baseball",[3494.1,-1668.7,3500.6,-1669.3,3546.4,-1622.3,3520.4,-1596.8,3506.8,-1590.0,3491.7,-1589.7,3476.0,-1596.2,3449.7,-1623.8,3494.1,-1668.7]],[630765573,"pitch","",[3418.3,-1701.3,3418.9,-1664.6,3471.4,-1665.5,3470.7,-1702.2,3418.3,-1701.3]],[630765575,"pitch","basketball",[3470.0,-1776.3,3430.3,-1737.4,3460.4,-1707.2,3500.1,-1746.0,3470.0,-1776.3]],[665914665,"pitch","soccer",[3563.6,-1689.6,3564.1,-1599.2,3622.9,-1599.5,3622.3,-1689.9,3563.6,-1689.6]],[665914666,"helipad","",[3592.5,-2007.9,3614.1,-2027.4,3633.4,-2006.4,3611.7,-1986.9,3592.5,-2007.9]]]}}

;
// Tile-indexed public grounds. Both cameras paint the same mapped paths.
// Only the fence profiles, lighting, markings and road wear are inferred.
const groundsGrid = new Map()
function groundsAt(x, z) {
  return groundsGrid.get(Math.floor(x / tile) * 10000 + Math.floor(z / tile))
}
function registerGrounds() {
  function add(data, edge, kind) {
    const [l, t, r, b] = bounds(edge)
    for (let i = Math.floor((l - 3) / tile); i <= Math.floor((r + 3) / tile); i++)
      for (let j = Math.floor((t - 3) / tile); j <= Math.floor((b + 3) / tile); j++) {
        const key = i * 10000 + j
        if (!groundsGrid.has(key)) groundsGrid.set(key, { features: [], rails: [], water: [] })
        groundsGrid.get(key)[kind].push(data)
      }
  }
  // Connect the inferred gate jambs to the ends of the mapped parcel.
  grounds.loyola.runs.push([1866, -377.5, 1871, -379.4], [1862.8, -359.2, 1871, -360.18])
  for (const site of Object.values(grounds)) {
    for (const p of site.runs) add(['', 0.3, 0, p], p, 'rails')
    for (const feature of site.features) {
      const [, kind, , p] = feature
      add(feature, p, 'features')
      if (kind === 'swimming_pool') add(p, p, 'water')
    }
    site.bounds = bounds(site.outline)
  }
}
registerGrounds()
function groundsBlock(x, z, r) {
  const cell = groundsAt(x, z)
  if (!cell) return false
  return (
    cell.water.some((p) => inside(x, z, p)) ||
    (cell.rails.length > 0 && roadAt(x, z, cell.rails).d < r + 0.14)
  )
}
function isPlayingSurface(x, z) {
  return groundsAt(x, z)?.features.some(
    ([, kind, , p]) =>
      ['pitch', 'swimming_pool', 'track', 'helipad'].includes(kind) && inside(x, z, p)
  )
}
function paintGrounds(c, ox, oz, size) {
  paintLoyola(c, ox, oz, size)
  c.save()
  c.lineCap = 'butt'
  c.lineJoin = 'round'
  for (const site of Object.values(grounds)) {
    if (!touches(ox + size / 2, oz + size / 2, site.bounds, size / 2 + 3)) continue
    for (const [id, kind, sport, p] of site.features) {
      // The stadium has its own raised field and athletics track.
      if (id === 610763505 || kind === 'handrail' || kind === 'fence') continue
      c.beginPath()
      path(c, p)
      if (kind === 'steps') {
        c.setLineDash([0.18, 0.26])
        c.lineWidth = 2.1
        c.strokeStyle = '#928878'
        c.stroke()
        c.setLineDash([])
        continue
      }
      const pool = kind === 'swimming_pool',
        helipad = kind === 'helipad',
        track = kind === 'track'
      c.fillStyle = pool
        ? '#1fb6cc'
        : helipad
          ? '#777674'
          : track
            ? '#b76441'
            : sport === 'tennis'
              ? '#388c88'
              : sport === 'basketball'
                ? '#be764c'
                : '#529738'
      c.fill()
      c.strokeStyle = pool ? '#f6efda' : '#f1edcc'
      c.lineWidth = pool ? 1.1 : track ? 0.6 : 0.32
      c.stroke()
      if (p.length !== 10) continue
      // Affine frame in the court's measured long and short axes.
      let u = p[2] - p[0],
        v = p[3] - p[1],
        a = p[6] - p[0],
        b = p[7] - p[1]
      if (hyp(u, v) > hyp(a, b)) [u, v, a, b] = [a, b, u, v]
      const w = hyp(u, v),
        h = hyp(a, b)
      if (w < 2 || h < 2) continue
      c.save()
      c.transform(u / w, v / w, a / h, b / h, p[0], p[1])
      c.translate(w / 2, h / 2)
      c.beginPath()
      if (pool) {
        if (sport === 'swimming') {
          c.strokeStyle = '#185784'
          for (let i = -4; i <= 4; i++) {
            c.moveTo((i * w) / 10, -h / 2 + 1)
            c.lineTo((i * w) / 10, h / 2 - 1)
          }
        }
      } else if (helipad) {
        c.lineWidth = 0.85
        c.arc(0, 0, w * 0.41, 0, TAU)
        c.fillStyle = '#fcf2cb'
        c.font = 'bold 12px Arial'
        c.textAlign = 'center'
        c.fillText('H', 0, 4)
      } else {
        const tennis = sport === 'tennis'
        c.lineWidth = 0.2
        c.moveTo(-w / 2, 0)
        c.lineTo(w / 2, 0)
        if (tennis) {
          c.rect(-w * 0.38, -h * 0.49, w * 0.76, h * 0.98)
          c.rect(-w * 0.38, -h * 0.27, w * 0.76, h * 0.54)
          c.moveTo(0, -h * 0.27)
          c.lineTo(0, h * 0.27)
        } else {
          c.moveTo(w * 0.13, 0)
          c.arc(0, 0, w * 0.13, 0, TAU)
          for (const side of [-1, 1]) c.rect(-w * 0.27, side * h * 0.5, w * 0.54, -side * h * 0.16)
        }
      }
      c.stroke()
      c.restore()
    }
  }
  c.restore()
}

// Seed surface repairs from the road geometry, including across tile seams.
// This is cosmetic and does not change traction or the player's route.
function paintRepairs(c, x, z, roads) {
  if (
    !Object.values(grounds).some((site) =>
      touches(x + tile / 2, z + tile / 2, site.bounds, tile / 2 + 65)
    )
  )
    return
  c.save()
  for (const [, width, bridge, p] of roads) {
    if (bridge || width < 5) continue
    let seed = Math.round(p[0] * 17 + p[1] * 71)
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    for (let i = 2; i < p.length; i += 2) {
      const u = p[i - 2],
        v = p[i - 1],
        dx = p[i] - u,
        dz = p[i + 1] - v,
        len = hyp(dx, dz)
      if (len < 5) continue
      c.save()
      c.translate(u, v)
      c.rotate(atan2(dz, dx))
      for (const side of [-1, 1]) {
        c.fillStyle = '#d7ae48cc'
        const spans = curbSpans(p, i, (side * width) / 2, 0, len)
        for (const [a, b] of spans) c.fillRect(a, (side * width) / 2 - 0.11, b - a, 0.22)
        for (let j = random() * 7; j < len; j += 4 + random() * 9) {
          c.fillStyle = '#a19c81'
          const size = random() * 1.8
          if (spans.some(([a, b]) => j >= a && j + size <= b))
            c.fillRect(j, (side * width) / 2 - 0.13, size, 0.26)
        }
      }
      for (let j = 4 + random() * 21; j < len - 2; j += 18 + random() * 23) {
        const lane = (random() - 0.5) * width * 0.6
        c.fillStyle = '#292a2c7a'
        c.fillRect(j, lane - 0.68, 1.3 + random() * 2.3, 1.36)
        c.lineWidth = 0.09
        c.strokeStyle = '#202530b8'
        c.beginPath()
        c.moveTo(j, lane)
        for (let k = 1; k <= 6; k++) c.lineTo(j - k * 0.36, lane + k * 0.12 + random() * 0.43)
        c.stroke()
      }
      c.restore()
    }
  }
  c.restore()
}
function perimeterMaterial(T, texture) {
  // A repeat spans three metres. Alpha testing gives an open railing at
  // street scale without tessellating thousands of vertical pickets.
  const map = texture(384, 256, (c) => {
    c.fillStyle = '#d6cbb7'
    c.fillRect(0, 186, 384, 70)
    c.fillStyle = '#8d8677'
    c.fillRect(0, 240, 384, 16)
    c.fillStyle = '#ede4d0'
    c.fillRect(0, 181, 384, 6)
    for (let i = 1; i < 21; i++) {
      c.fillStyle = '#263434'
      c.fillRect(i * 18, 10, 5, 175)
      c.fillStyle = '#516263'
      c.fillRect(i * 18, 10, 1, 175)
    }
    c.fillStyle = '#263434'
    for (const y of [18, 158]) c.fillRect(0, y, 384, 6)
    c.fillRect(0, 0, 12, 192)
    c.fillStyle = '#82735b7a'
    for (let i = 0; i < 115; i++)
      c.fillRect((i * 29) % 384, 190 + ((i * i) % 57), 2 + (i % 8), 1 + (i % 5))
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshLambertMaterial({ map, alphaTest: 0.45, side: T.DoubleSide, vertexColors: true })
}
function buildPerimeter(site, fence, mesh) {
  function rail(p, height, metal) {
    for (let j = 2; j < p.length; j += 2) {
      const x = p[j - 2],
        z = p[j - 1],
        u = p[j],
        v = p[j + 1],
        length = hyp(u - x, v - z)
      if (length < 0.1) continue
      fence.quad(
        [x, 0, z],
        [u, 0, v],
        [u, height, v],
        [x, height, z],
        metal,
        Math.max(1, Math.round(length / 3))
      )
      if (height > 2) {
        const angle = atan2(v - z, u - x)
        prism(mesh, (x + u) / 2, (z + v) / 2, length, 0.23, 0.51, 0.59, 0xaca38d, 0xe9deca, angle)
        for (let k = 0; k < length; k += 12)
          prism(
            mesh,
            x + ((u - x) * k) / length,
            z + ((v - z) * k) / length,
            0.24,
            0.24,
            0,
            height + 0.08,
            0xcbbfa6
          )
      }
    }
  }
  for (const p of site.runs)
    rail(
      p,
      site === grounds.orinokia ? 1.5 : site === grounds.costa ? 1.9 : 2.27,
      site === grounds.loyola ? 0xcbdcc4 : 0xffffff
    )
  for (const [, kind, , p] of site.features) {
    if (kind === 'fence') rail(p, 3, 0xffffff)
    if (kind === 'handrail') rail(p, 1.08, 0xd2d7e0)
  }
  fence.finish()
  mesh.finish()
}

;
const el = (id) => document.getElementById(id)
const key = 'pzo.budget.1'
let g = initial(),
  sound = false,
  storage = true
try {
  g = restoreMandate(JSON.parse(localStorage.getItem(key)))
  sound = localStorage.getItem('ordaz.sound') === 'on'
} catch {
  storage = false
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(g))
    localStorage.setItem('ordaz.sound', sound ? 'on' : 'off')
  } catch {
    storage = false
  }
}
let ac
function chime(notes = [530]) {
  if (!sound || !window.AudioContext) return
  ac = ac || new AudioContext()
  notes.forEach((freq, i) => {
    let tone = ac.createOscillator(),
      vol = ac.createGain(),
      t = ac.currentTime + i * 0.09
    tone.frequency.value = freq
    vol.gain.setValueAtTime(0.055, t)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.23)
    tone.connect(vol)
    vol.connect(ac.destination)
    tone.start(t)
    tone.stop(t + 0.24)
  })
}
const portrait = (i) => `<div aria-hidden="true" class="portrait p${i}"></div>`
const popup = el('popup')
const primary = (text, action, disabled = false) =>
  `<button class="primary wide" data-act="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`
// Rebuild the active view for a locale change without replaying its action.
let refreshDialog
function modal(rebuild, kicker, title, body, avatar = -1) {
  refreshDialog = rebuild || (() => modal(null, kicker, title, body, avatar))
  stop()
  const tools =
    rebuild === settings
      ? `<div class="languages" role="group" aria-label="${lang === 'es' ? 'Idioma' : 'Language'}" aria-keyshortcuts="L">${languageLabel()}${typeof musicButton === 'function' ? musicButton() : ''}</div>`
      : ''
  const meta = kicker || tools ? `<div class="dialogMeta"><small>${kicker}</small>${tools}</div>` : ''
  popup.innerHTML = `<article><div class="intro">${avatar < 0 ? '' : portrait(avatar)}<div class="dialogTitle">${meta}<h2 id="heading">${title}</h2></div><button data-act="close" aria-label="Close">${icon('close')}</button></div>${body}</article>`
  translate(popup)
  if (!popup.open) popup.showModal()
  popup.scrollTop = 0
}
const money = (cost, absolute = false) =>
  !absolute && cost === 0 ? tr('Free') : (cost < 0 ? '+' : '') + '$' + Math.abs(cost) + 'M'
function story() {
  if (g.done) return results()
  if (!g.started) return mandateIntro()
  showDecision(budgetTab)
}
const office = story,
  stats = story
function goals() {
  modal(
    goals,
    'Mayor of Puerto Ordaz',
    'How to play',
    `<p>Keep every bar at 50% or more.</p><p>Water and electricity share one public services bar.</p>
    <p>Get more votes than both rivals. A tie loses.</p><p>Soto campaigns on health and transport. León promises jobs and reliable power.</p>
    <p>You choose when to vote.</p>` + primary(g.done ? 'See results' : 'City budget', 'story')
  )
}
function settings() {
  modal(
    settings,
    'Mayor’s office',
    'Settings',
    `<button class="choice" data-act="audio">Sound effects · ${sound ? 'On' : 'Off'}</button>
    <button class="choice" data-act="goals">How to play</button>
    <button class="choice" data-act="help">Controls</button>
    <button class="choice" data-act="about">Map & credits</button>
    <button class="choice" data-act="restart">Restart game</button>
    <p class="hint">${storage ? 'Progress saves automatically in this browser.' : 'Storage unavailable. Keep this tab open to play.'}</p>`
  )
}
function newTerm(next = false) {
  const stage = next && g.done && wins(g) ? (g.stage + 1) % challenges.length : g.stage
  g = initial(stage)
  budgetTab = weakest(g)
  save()
  render()
  mandateIntro()
}
function decisionLog() {
  modal(
    decisionLog,
    'Mayor’s office',
    'Decision log',
    (g.log
      .map(
        (entry) => `<div class="entry"><strong>${planName(entry)}<b>${money(entry.price)}</b></strong>
    <small>${planReport(entry)}</small><div class="effects">${effects(entry)}</div><small>${tr('Remaining')} ${money(entry.money, true)}</small></div>`
      )
      .join('') || '<p>Your first decision and its outcome will appear here.</p>') +
      primary(g.done ? 'Back to results' : 'Back to budget', 'story')
  )
}
function act(action) {
  switch (action) {
    case 'begin':
      if (g.done || g.started) return story()
      beginMandate(g)
      save()
      render()
      return story()
    case 'close':
      return popup.close()
    case 'story':
      return story()
    case 'goals':
      return goals()
    case 'settings':
      return settings()
    case 'help':
      return help()
    case 'log':
      return decisionLog()
    case 'progress':
      return results()
    case 'election':
      return electionPrompt()
    case 'count':
      if (!finishMandate(g)) return
      save()
      render()
      return results()
    case 'next':
      return newTerm(true)
    case 'retry':
      return newTerm()
    case 'restart':
      return modal(
        null,
        'New campaign',
        'Restart your term?',
        '<p>This replaces your current campaign and decision history.</p>' +
          primary('Restart challenge', 'retry') +
          primary('Keep playing', 'close')
      )
    case 'audio':
      sound = !sound
      save()
      if (sound) chime([440, 660])
      return settings()
    case 'about':
      return modal(
        null,
        'Ciudad Guayana · Venezuela',
        'About Puerto Ordaz',
        '<p>Roads, riverbanks, parks and building footprints are based on <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>, ODbL 1.0, via Geofabrik. The terrain is flat. Building heights, architecture and street details are stylized. The people, politics and finances are fictional.</p><p>Microsoft Global ML Building Footprints · CDLA-Permissive-2.0</p><p>Wguayana · Wikimedia Commons · Poly Haven · CC0</p><p>Three.js · Nunito · AI-illustrated portraits</p>'
      )
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]')
  if (btn) {
    if (btn.dataset.act !== 'audio') chime()
    act(btn.dataset.act)
  } else if (e.target === popup) popup.close()
})

;
// Shared by the browser worker, the optional local HTTP backend, and the
// live campaign poll. Only numbers cross the scenario boundary.
function electionVotes(s, p) {
  const you = Math.max(12, 18 + s[5] * 0.48 + p.reach * 0.8 - p.risk * 0.63)
  const left = Math.max(18, 40 + (100 - (s[1] + s[2] + s[3]) / 3) * 0.25 + p.mariela)
  const right = Math.max(18, 41 + (100 - (s[0] + s[4]) / 2) * 0.25 + p.rafael)
  const total = you + left + right
  const u = Math.round((you * 100) / total),
    m = Math.round((left * 100) / total)
  return [u, m, 100 - u - m]
}

function evaluateMandate({ s, pol, built }) {
  // These are counterfactuals. Neither infrastructure damage nor poll shifts
  // from one branch leak into another branch or the player's saved city.
  const limit = (v) => Math.max(0, Math.min(100, v))
  function outcome(services, politics) {
    const votes = electionVotes(services, politics)
    const floor = Math.min(...services.slice(0, 5))
    return {
      floor,
      weak: services.indexOf(floor),
      stable: floor >= 50,
      votes,
      reelected: votes[0] > Math.max(votes[1], votes[2]),
    }
  }
  const grid = s.slice()
  grid[0] = limit(grid[0] - Math.max(4, 14 - built[0] * 4))
  if (grid[0] < 50) grid[1] = limit(grid[1] - 8)
  if (grid[1] < 40) grid[2] = limit(grid[2] - 5)
  grid[5] = limit(grid[5] - (grid[0] < 50 ? 8 : 2))
  const strike = s.slice()
  strike[3] = limit(strike[3] - Math.max(5, 15 - built[3] * 5))
  if (strike[3] < 50) strike[4] = limit(strike[4] - 8)
  strike[5] = limit(strike[5] - (strike[3] < 50 ? 7 : 2))
  const audit = s.slice()
  audit[5] = limit(audit[5] - Math.ceil(pol.risk / 5))
  return [
    outcome(s, pol),
    outcome(grid, pol),
    outcome(strike, pol),
    outcome(audit, { ...pol, risk: limit(pol.risk + Math.floor(pol.risk * 0.33)) }),
  ]
}

if (typeof module !== 'undefined' && module.exports)
  module.exports = { evaluateMandate, electionVotes }

;
// Public pressure stays at the bus terminal until the restored schedule
// serves shift workers. A field visit is always optional and can happen once.
const campaignSite = () => issueSites[1]
const protest = (state) => !state.done && state.started && state.s[1] < safetyLine
function shares(state) {
  const { s, pol } = ballot(state)
  return electionVotes(s, pol)
}
function elected(state) {
  const [you, soto, leon] = shares(state)
  return you > Math.max(soto, leon)
}
function poll(state) {
  const votes = shares(state)
  return `<div class="poll">${['You', 'Soto', 'León'].map((name, i) => `<div><strong>${tr(name)} <b>${votes[i]}%</b></strong><i><span style="width:${votes[i]}%"></span></i></div>`).join('')}</div>`
}
function distanceToStop() {
  const [, x, z] = sites[campaignSite(g)]
  return hyp(target().x - x, target().z - z)
}
function tour() {
  if (!g.started || g.done || g.visited) return
  if (distanceToStop() > 135) return visitIssue(1)
  if (driving) {
    popup.close()
    notice('Press E to step out and meet residents.')
    return
  }
  purchase(5, 0)
}
function politics() {
  if (g.done) return results()
  if (!g.started) return mandateIntro()
  showDecision(4)
}

;
// CC0 tracks by Abstraction. See radio/README.md for the original recordings.
const soundtrack = (() => {
  const tracks = Array.from(document.querySelectorAll('.radioTrack'))
  let track = tracks[0],
    queue = []
  for (const item of tracks) {
    item.volume = 0.24
    item.addEventListener('ended', () => {
      if (item === track) next()
    })
  }
  function next() {
    if (!queue.length) {
      queue = tracks.slice()
      for (let n = queue.length - 1; n > 0; n--) {
        const j = Math.floor(Math.random() * (n + 1))
        ;[queue[j], queue[n]] = [queue[n], queue[j]]
      }
      if (queue[0] === track) queue.push(queue.shift())
    }
    track.pause()
    track = queue.shift()
    track.currentTime = 0
    start()
  }
  // The first online play should not transfer a full radio track on a
  // map tap. The portable edition already includes all four tracks.
  let enabled = !track?.hasAttribute?.('data-opt-in'),
    fault = false
  try {
    const saved = localStorage.getItem('pzo.music')
    if (saved) enabled = saved === 'on'
  } catch {}
  function refresh() {
    for (const button of document.querySelectorAll('[data-soundtrack]')) {
      button.setAttribute('aria-pressed', String(enabled))
      const es = document.documentElement.lang === 'es'
      button.title =
        (fault
          ? es
            ? 'Audio no disponible'
            : 'Audio unavailable'
          : enabled
            ? es
              ? 'Silenciar música'
              : 'Mute music'
            : es
              ? 'Activar música'
              : 'Play music') + ' (J)'
      button.setAttribute('aria-label', button.title)
    }
  }
  function unavailable() {
    fault = true
    enabled = false
    refresh()
  }
  function start() {
    if (!enabled || document.hidden || fault || !track.paused) return
    track.play().catch((error) => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') unavailable()
    })
  }
  function toggle() {
    if (fault) return
    enabled = !enabled
    try {
      localStorage.setItem('pzo.music', enabled ? 'on' : 'off')
    } catch {}
    if (enabled) start()
    else track.pause()
    refresh()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) track.pause()
    else if (enabled) start()
  })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('[data-soundtrack]')) start()
    },
    { passive: true }
  )
  document.addEventListener('keydown', (e) => {
    if (
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.matches('input,textarea,[contenteditable]')
    )
      return
    if (e.code === 'KeyJ') toggle()
    else if (e.code === 'KeyN') next()
    else start()
  })
  return {
    next,
    toggle,
    get enabled() {
      return enabled
    },
  }
})()
function musicButton() {
  const title =
    (lang === 'es'
      ? soundtrack.enabled
        ? 'Silenciar música'
        : 'Activar música'
      : soundtrack.enabled
        ? 'Mute music'
        : 'Play music') + ' (J)'
  return `<button class="soundSwitch" type="button" data-soundtrack aria-keyshortcuts="J" title="${title}" aria-label="${title}" aria-pressed="${soundtrack.enabled}" onclick="soundtrack.toggle()"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="soundOn" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="soundOff" d="m17 9 5 6m0-6-5 6"/></svg></button>`
}

;
let lang = globalThis.document?.documentElement?.lang === 'en' ? 'en' : 'es'
try {
  const saved = localStorage.getItem('pzo.language')
  if (saved === 'en' || saved === 'es') lang = saved
} catch {}
const spanish = new Map()
function pair(a, b) {
  spanish.set(a, b)
}
pair('J toggles music. L switches languages.', 'J activa o silencia la música. L cambia el idioma.')
pair(
  'Municipal patrols warn you after a second above 70 km/h. Stay at or below 50 km/h for two seconds to clear the warning.',
  'Las patrullas municipales te avisan si superas los 70 km/h durante un segundo. Mantén 50 km/h o menos por dos segundos para quitar el aviso.'
)
pair('Drive Alta Vista', 'Recorrer Alta Vista')
pair('Carrera Guri · V — Camera', 'Carrera Guri · V — Cámara')
pair(
  'When driving, press V to switch between chase and hood views.',
  'Al conducir, pulsa V para alternar entre la vista trasera y la del capó.'
)
const dictionary = `Mayoral race|Elección municipal
Election watch|Panorama electoral
Street protest|Protesta vecinal
A private offer|Una oferta privada
Campaign trail|Gira electoral
Corruption investigation|Investigación por corrupción
On the record|Declaración pública
Step out to campaign|Bájate para hacer campaña
Press E to step out and meet residents.|Pulsa E para bajarte y hablar con los vecinos.
Meet residents here|Hablar con los vecinos aquí
Meet residents|Hablar con vecinos
Mark on map|Marcar en mapa
You|Tú
Campaign reach|Alcance electoral
Campaign stop|Punto de campaña
Campaign|Campaña
Canvassed|Visita realizada
Protest in progress|Protesta en curso
Protest|Protesta
Political decision pending|Decisión política pendiente
Corruption|Corrupción
Reach|Alcance
W / S to move or reverse. A / D to steer. Hold Shift to run. Drag to look around.|W / S para avanzar o retroceder. A / D para girar. Mantén Shift para correr. Arrastra para mirar alrededor.
E to enter or leave your car. Space brakes. R brings your car to a nearby road.|E para subir o bajar del carro. Espacio frena. R trae tu carro.
Meet residents on foot within 135 m of a campaign stop. Use P for your next stop and the yellow waypoint. The dashed line shows direction, not a driving route.|Habla con vecinos a pie a menos de 135 m de un punto de campaña. Usa P para ver el próximo destino. La línea amarilla indica la dirección en línea recta.
Press M or tap Map and Street to switch views. Search for a place or tap the map to set a waypoint. V changes the street camera.|Pulsa M o usa Mapa y Calle para cambiar de vista. Busca un lugar o toca el mapa para marcar un destino. V cambia la cámara de calle.
Map|Mapa
Street|Calle
Switch views|Cambiar de vista
Search Puerto Ordaz|Buscar en Puerto Ordaz
Search for a street or place|Buscar una calle o un lugar
No places found|No se encontraron lugares
Zoom in|Acercar
Zoom out|Alejar
On foot|A pie
Rotate view|Girar vista
Drag to pan. Right-drag to rotate or tilt. Q and E rotate the aerial view. G saves a photo. F3 shows rendering statistics.|Arrastra para mover el mapa. Arrastra con el botón derecho para girar o inclinar la vista. Q y E giran la vista aérea. G guarda una foto. F3 muestra datos de rendimiento.
You are here|Estás aquí
Marked location|Ubicación marcada
Remove waypoint|Quitar destino
Waypoint|Destino
Neighborhood|Sector
Building|Edificio
Landmark|Punto de interés
Map location|Ubicación en el mapa
Switch camera|Cambiar cámara
Call car|Llamar al carro
Street controls|Controles
Free roam|Exploración
Your first decision and its outcome will appear here.|Aquí aparecerá tu primera decisión y su resultado.
This replaces your current campaign and decision history.|Se reemplazarán tu campaña actual y el historial de decisiones.
Progress saves automatically in this browser.|El progreso se guarda automáticamente en este navegador.
Storage unavailable. Keep this tab open to play.|No se puede guardar. Mantén esta pestaña abierta.
Roads, riverbanks, parks and building footprints are based on|Las vías, riberas, parques y edificios se basan en
, ODbL 1.0, via Geofabrik. The terrain is flat. Building heights, architecture and street details are stylized. The people, politics and finances are fictional.|, ODbL 1.0, vía Geofabrik. El terreno es plano. Las alturas, la arquitectura y los detalles son aproximados. Los personajes, la política y las finanzas son ficticios.
AI-illustrated portraits|retratos creados con IA
About Puerto Ordaz|Acerca de Puerto Ordaz
Sound effects|Efectos de sonido
Off|No
On|Sí
How to play|Cómo jugar
Map & credits|Mapa y créditos
Restart game|Reiniciar partida
Restart your term?|¿Reiniciar tu gestión?
New campaign|Nueva campaña
Keep playing|Seguir jugando
Settings|Configuración
Controls|Controles
Issues|Problemas
City services|Servicios
Parks|Parques
Squares|Plazas
Sports|Deporte
Shopping|Comercios
Culture|Cultura
Skyline|Torres
City life|Vida urbana
View on map|Ver en el mapa
City map|Mapa de la ciudad
Street map|Mapa vial
City hall|Alcaldía
Politics|Política
Drive car|Manejar
Exit car|Bajar
Car|Carro
Run|Correr
Fast travel|Viaje rápido
Close ×|Cerrar ×
Close|Cerrar
Locate me|Mi posición
Review|Revisar
No road nearby|No hay vías cercanas
Your car is marked on the map. Press R to call it.|El carro está marcado en el mapa. Pulsa R para llamarlo.
Move to an open spot to call your car.|Busca un lugar despejado para llamar al carro.
Power|Electricidad
Water|Agua
Healthcare|Salud
Transit|Transporte
Jobs|Empleo
Approval|Aprobación
Population|Población
Budget|Presupuesto
City accounts|Cuentas municipales
Term goals|Metas de gestión
Your mandate|Tu mandato
Your results|Tus resultados
Mayor’s office|Alcaldía
Public works|Obras públicas
Project funded|Obra financiada
Return to map|Regresar
Term complete|Gestión terminada
Insufficient funds|Fondos insuficientes
Fund project|Financiar obra
Election results|Resultados electorales
Election day|Día de elecciones
Election|Elección
You won reelection!|¡Ganaste la reelección!
A new mayor takes office|Se juramenta un nuevo alcalde
See election results|Ver resultados electorales
See results|Ver resultados
Start a new term|Iniciar otra gestión
Results|Resultados
Review decisions|Revisar decisiones
Decision log|Historial
Free|Sin costo
City engineer|Ingeniera municipal
Bus driver|Chofer de autobús
Physician|Médica
Move here|Mover aquí
Drag your sim or pick a place|Arrastra a tu personaje o elige un lugar
Camera|Cámara
Drive|En carro
Find me|Ubicarme
Drag to move your sim. Click to center.|Arrastra para mover a tu personaje. Pulsa para centrar.
Moved here|Te moviste aquí
Pick a point closer to land or a street|Elige un punto más cerca de tierra o de una calle
Enable WebGL and reload to explore the city.|Activa WebGL y vuelve a cargar la página para explorar la ciudad.
Vote share|Tus votos
Finish your term|Termina tu gestión
Get more votes than both rivals. A tie loses.|Supera a ambos rivales en votos. Un empate es una derrota.
Explore first|Explorar primero
Stable|Estable
In crisis|En crisis
Reelected|Reelecto
Lost|Derrota
You earned another term|Ganaste otro mandato
The city holds. You lost the vote.|La ciudad resiste. Perdiste la elección.
Reelected in a city in crisis|Reelecto con la ciudad en crisis
A new mayor inherits a crisis|El nuevo alcalde hereda una crisis
Election night|Noche electoral
votes cast|votaciones completadas
Lowest service|Servicio más débil
What could change the result?|¿Qué podría cambiar el resultado?
Three alternate endings use your actual budget decisions and campaign record. They do not change your result.|Estos tres finales alternativos usan tus decisiones de presupuesto y de campaña. Tu resultado se mantiene.
Another blackout|Otro apagón
A transit strike|Un paro de transporte
A public audit|Una auditoría pública
Play|Jugar
Mayor|Alcalde
Transport|Transporte
Economy|Economía
Public services|Servicios públicos
Lights out|Apagón
Market slowdown|Mercado en crisis
Transport strike|Paro de transporte
No night shift|Sin guardia nocturna
A line of patients waits outside emergency care. Who will see them tonight?|Hay una cola frente a urgencias. ¿Quién atenderá a los pacientes esta noche?
Pay for extra shifts|Pagar guardias extra
The emergency room stays open overnight.|Urgencias sigue abierta toda la noche.
Reopen the surgical ward|Reabrir los quirófanos
Local nurses return and the surgical backlog starts to clear.|Vuelven las enfermeras y se retoman las cirugías pendientes.
Stranded commuters|Pasajeros varados
Drivers are protesting a shortage of spare parts. The last bus leaves before the factory shift ends.|Los choferes protestan por la falta de repuestos. El último bus sale antes de que termine el turno de fábrica.
Reschedule the last buses|Retrasar las últimas salidas
Shift workers catch the last bus home.|Los trabajadores alcanzan el último bus a casa.
Repair the bus fleet|Reparar la flota de autobuses
Mechanics get paid and three more routes reopen.|Los mecánicos cobran y se recuperan tres rutas.
Shutters down|Puestos cerrados
Vendors cannot cover the rent. Empty stalls mean fewer customers for the whole market.|Los vendedores no pueden pagar el alquiler. Cada puesto vacío le quita clientes al mercado.
Cut rent and pool deliveries|Bajar alquileres y compartir fletes
Vendors share a truck and keep their stalls.|Los vendedores comparten un camión y conservan sus puestos.
Renovate the market|Renovar el mercado
New stalls open with running water and reliable power.|Abren puestos con agua y electricidad estable.
No power, no water|Sin luz ni agua
A transformer failed. The pumps stopped and families are carrying water upstairs.|Falló un transformador. Se pararon las bombas y las familias suben agua en tobos.
Rent generators for the pumps|Alquilar plantas para las bombas
Water is flowing again, including at the clinic.|Vuelve el agua a los hogares y al ambulatorio.
Rebuild the substation|Reconstruir la subestación
The pumps and vaccine refrigerators have backup power.|Las bombas y las neveras de vacunas tienen energía de respaldo.
Hold a public assembly|Convocar una asamblea
Residents put their demands on the record.|Los vecinos dejan constancia de sus reclamos.
Run a local radio campaign|Hacer campaña en la radio
Your plan reaches voters across the city.|Tu propuesta llega a toda la ciudad.
Take the contractor’s money|Aceptar dinero del contratista
The donation leaked. Both rivals demand an audit.|Se filtró el aporte. Ambos rivales exigen una auditoría.
Show city issues|Ver problemas de la ciudad
Outside the playable area|Fuera de la zona de juego
Edge of the playable area|Límite de la zona de juego
City budget|Presupuesto municipal
Open|Abrir
of votes|de votos
stable|estables
Available|Disponible
After|Saldo
Votes|Votos
No change|Sin cambios
Your plan|Tu plan
Selected|Elegido
Remove plan|Retirar plan
Change plan|Cambiar plan
The new price includes the refund of the previous plan.|El precio incluye el reembolso del plan anterior.
You can change plans until election time.|Puedes cambiar de plan hasta las elecciones.
One plan per area. Changing plans refunds the old one.|Un plan por área. Si lo cambias, recuperas el costo anterior.
Set aside|Reservado
Available funds|Fondos disponibles
Over budget|Falta dinero
Lead|Ventaja
Vote now|Votar ya
Call election|Ir a elecciones
Back to budget|Volver al presupuesto
Back to results|Volver a resultados
Budget plan|Plan de gobierno
Protest at the terminal|Protesta en el terminal
Meet voters|Hablar con vecinos
Visit complete|Visita realizada
Residents join your campaign.|Los vecinos se unen a tu campaña.
The funds return to your budget.|El dinero vuelve al presupuesto.
Plan withdrawn|Plan retirado
Campaign withdrawn|Campaña retirada
Plan updated|Plan actualizado
At risk|En riesgo
Keep every bar at 50% or more.|Sube las cuatro barras al 50% o más.
Each bar needs at least 50%.|Cada barra necesita al menos 50%.
Raise every bar to 50% and beat both rivals.|Lleva las cuatro barras al 50% y supera a ambos rivales.
You lead the race.|Vas ganando.
You need more votes than either rival.|Debes superar en votos a ambos rivales.
Choose one plan per area. You can change it before the election.|Elige un plan por área. Puedes cambiarlo antes de las elecciones.
The vote is final. Your budget and the polls will be locked.|La votación es definitiva. Ya no podrás cambiar tu presupuesto ni hacer campaña.
Call the election now?|¿Celebrar las elecciones?
Keep planning|Seguir planificando
Try again|Reintentar
Next challenge|Siguiente reto
Play again|Volver a jugar
Restart challenge|Reiniciar reto
Challenge|Reto
Net price after refund|Precio con reembolso
Completed|Completado
Review plans|Ver planes
The polls are tied or a rival is ahead. Campaign to win more votes.|Hay un empate o te gana un rival. Haz campaña para conseguir más votos.
Water and power|Agua y luz
Your rivals|Tus rivales
Soto campaigns on health and transport. León promises jobs and reliable power.|Soto defiende la salud y el transporte. León promete empleo y electricidad estable.
The contractor offers cash in return for a contract. Corruption costs votes.|El contratista ofrece dinero a cambio de una obra. La corrupción te resta votos.
Visit the terminal on foot to win extra votes once.|Visita el terminal a pie para ganar votos una sola vez.
Walk at the terminal|Ir al terminal a pie
Election forecast|Pronóstico electoral
Count the votes|Contar los votos
First place|Primer lugar
Behind or tied|Empate o desventaja
The city is stable.|La ciudad está estable.
Stable areas|Áreas estables
Vote to finish|Vota para terminar
Plans funded|Planes financiados
Reelection|Reelección
Vote lead|Ventaja electoral
Tied|Empate
You need a higher vote share than both rivals.|Necesitas más votos que ambos rivales.
B or F opens the budget. P opens the campaign. I shows the four issues.|B o F abre el presupuesto. P abre la campaña. I muestra los cuatro problemas.
Start with any service. The cost and final values appear on each plan.|Empieza por cualquier área. Cada plan muestra su costo y los valores finales.
Remaining|Saldo
All challenges complete|Completaste todos los retos
Your budget is locked.|Tu presupuesto está cerrado.
Your decisions|Tus decisiones
Plans|Planes
Withdraw|Retirar
Service target|Meta por área
Estimated vote|Voto estimado
Vote share after this choice|Votos tras elegir
Water and electricity share one public services bar.|Agua y electricidad comparten la barra de servicios públicos.
Choose an area|Elige un área
See on map|Ver en el mapa
Campaign to win more votes|Haz campaña para ganar votos
Both goals reached|Lograste ambas metas
At least 50% in every area|Al menos 50% en cada área
Select an area to change its plan.|Elige un área para cambiar su plan.
No campaign|Sin campaña
New term|Nuevo mandato
This replaces your current plan.|Esto reemplaza tu plan actual.
Spend|Gastar
Change|Cambio
Elections|Elecciones
You choose when to vote.|Tú decides cuándo votar.
Choose plans|Elegir planes
Before|Antes
Now|Ahora
View results|Ver resultados
Mayor of Puerto Ordaz|Alcalde de Puerto Ordaz`
dictionary.split('\n').forEach((line) => pair(...line.split('|')))
function tr(txt) {
  if (lang !== 'es' || !txt) return txt
  const s = txt.trim()
  if (spanish.has(s)) return txt.replace(s, spanish.get(s))
  if (/\s+·\s+/.test(s))
    return txt
      .split(/(\s*·\s*)/)
      .map((v, i) => (i % 2 ? v : tr(v)))
      .join('')
  return txt
    .replace('Last ', 'Últimos ')
    .replace(' on foot', ' a pie')
    .replace(' available', ' disponibles')
}
function translate(root) {
  if (lang !== 'es') return
  let walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode())
    if (n.nodeValue.trim()) n.nodeValue = tr(n.nodeValue)
  root.querySelectorAll('[aria-label]').forEach((b) => (b.ariaLabel = tr(b.ariaLabel)))
}
function languageLabel() {
  const globe = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/></svg>`
  return (
    globe +
    ['es', 'en']
      .map((code) => {
        const name = code === 'es' ? 'Español' : 'English'
        return `<button class="languageSwitch" type="button" onclick="changeLanguage('${code}')" lang="${code}" aria-label="${name}" title="${name} (L)" aria-pressed="${code === lang}">${code.toUpperCase()}</button>`
      })
      .join('')
  )
}
function changeLanguage(next = lang === 'es' ? 'en' : 'es') {
  if (next === lang) return
  const refocus = $('lang').contains(document.activeElement)
  lang = next
  try {
    localStorage.setItem('pzo.language', lang)
  } catch {}
  applyLanguage()
  if (refocus) $('lang').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
  lastPrompt = ''
  render()
  if (!$('mapDetail').hidden) renderPoint(waypoint(), destination)
  if (!matches.hidden) showMatches()
  if (popup.open) {
    const scroll = popup.scrollTop
    const expanded = Array.from(popup.querySelectorAll('details'), (detail) => detail.open)
    refreshDialog()
    popup.querySelectorAll('details').forEach((detail, i) => {
      detail.open = !!expanded[i]
    })
    popup.scrollTop = scroll
    popup.querySelector('.languageSwitch[aria-pressed=true]')?.focus({ preventScroll: true })
  }
}
const fixedLabels = []
for (let id of ['radar', 'touch', 'atlas', 'views', 'mapToolsPanel']) {
  const nodes = document.createTreeWalker($(id), NodeFilter.SHOW_TEXT)
  for (let node = nodes.nextNode(); node; node = nodes.nextNode())
    if (node.nodeValue.trim() && node.parentElement.id !== 'tourLink')
      fixedLabels.push([node, node.nodeValue])
}
function applyLanguage() {
  document.documentElement.lang = lang
  const tour = $('tourLink')
  if (tour) {
    tour.textContent = lang === 'es' ? 'Guía de Puerto Ordaz ↗' : 'Puerto Ordaz guide ↗'
    tour.href = tour.dataset.root + (lang === 'es' ? 'guia/' : 'en/guide/')
  }
  $('lang').innerHTML = languageLabel() + (typeof musicButton === 'function' ? musicButton() : '')
  $('lang').ariaLabel = lang === 'es' ? 'Idioma' : 'Language'
  $('lang').title = lang === 'es' ? 'Cambiar a inglés (L)' : 'Switch to Spanish (L)'
  for (let [node, label] of fixedLabels) node.nodeValue = tr(label)
  $('hud').querySelector('.gear').ariaLabel = tr('Settings')
}
applyLanguage()

;
// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.
const landmarks=[
["+58 Pizzas Coffee",1301,1597,"food"],
["100% Banco",-414,333,"civic"],
["20 Express EF",-5121,3940,"shop"],
["201 Market Express",17,-1416,"shop"],
["286 Automotríz",1998,-2334,"shop"],
["286 Bodegón",1219,-2639,"shop"],
["5 de Julio",7556,-7007,"district"],
["7 O'clock",-966,213,"shop"],
["A.C.U.E. Colegio Nazaret",599,-2081,"school"],
["ALDIA Ferremarket",-5390,4184,"shop"],
["ASTROM Librería & Café",-952,221,"shop"],
["AZARA",1683,-2376,"building"],
["Abasto La Concordia, F.P.",5323,-5892,"shop"],
["Abasto La Matica de Unare, C.A.",-3712,2255,"market"],
["Abastos La Española",156,-1247,"market"],
["Abras 24",7480,-8253,"shop"],
["Abuelo",1483,1130,"culture"],
["Acapulco",-1449,463,"shop"],
["Acapulco",1404,-2227,"shop"],
["Acapulco",2057,-5427,"district"],
["Activain Boutique",-674,289,"shop"],
["Activo",-769,5,"civic"],
["AdTrendShop",-275,141,"shop"],
["Adidas",-1054,218,"shop"],
["Administración Los Ríos, C.A.",2040,-2032,"building"],
["Aerocav",-4592,1827,"building"],
["Aerolineas Estelar",-3239,1023,"shop"],
["Aeropostal",129,289,"shop"],
["Aeropuerto Internacional Manuel Carlos Piar",-3259,1058,"airport"],
["Aeropuerto de Macagua",7314,1795,"airport"],
["After Five, C.A.",152,93,"shop"],
["Agamont",1287,-693,"school"],
["Agencia de Loterías Mariale",2851,-1876,"shop"],
["Agencia de Viajes VENEWORLD, C.A.",-4614,3709,"building"],
["Agro & Pets",1335,1526,"shop"],
["Agro & Pets",1341,-1082,"shop"],
["Agroalimentos Pariaguán AL",-2384,1031,"shop"],
["Agromaskotas Melendez",7658,-6151,"shop"],
["Agropecuaria Puerto Ordaz",1959,-2130,"shop"],
["Agropet Machico, C.A.",-3240,3246,"shop"],
["Agua Bendita Express",-6465,4522,"shop"],
["Agua Mediterránea",-4886,3957,"shop"],
["Ahumaditos",-1759,3385,"food"],
["Akahai",772,-2133,"food"],
["Al Toque Fast Food",8449,-5258,"food"],
["Alas de Socorro, Iglesia Bautista",5408,-5897,"civic"],
["Albahaca Café & Bistro",1506,-2078,"food"],
["Albatros Airlines",-3223,1016,"shop"],
["Alcabala Nº 1",7067,-1441,"building"],
["Alcasa",-8950,2529,"building"],
["Aldea Universitaria Doña Bárbara",5916,-5096,"school"],
["Alejandra's",796,1637,"shop"],
["Alelí",2282,1574,"food"],
["Alimentos AR Rosales",-2742,1358,"market"],
["Alimentos El Primo",-2263,1714,"shop"],
["Almacenes San Antonio",7456,-8111,"shop"],
["Almacén",4271,-7169,"building"],
["Almacén",4627,-7241,"building"],
["Alojamiento Turístico Merú, C.A.",1233,1781,"hotel"],
["Alquimsur, C.A.",-9019,4729,"shop"],
["Alta Vista",-188,93,"district"],
["Alta Vista Sur",225,644,"district"],
["Altavista Beer Company",-513,-2,"food"],
["Altos del Atlántico",-369,2079,"district"],
["Altos del Caroní",-1942,3561,"district"],
["Alza Tus Ojos",-4576,3702,"shop"],
["Alza Tus Ojos",-1140,292,"shop"],
["Ambo's Spa Center",-5090,2051,"health"],
["Ambulatorio José Tomás",-4445,2743,"health"],
["Ambulatorio de Manoa",7832,-6537,"health"],
["Ambulatorio de Rotary \"Roberto de Santis\"",-4591,3085,"health"],
["Anfiteatrillo del Ecomuseo",6658,-1129,"civic"],
["Anfiteatro Miranda",7500,-7871,"civic"],
["Anfiteatro de la UCAB",1990,-40,"civic"],
["Anfiteatro del Orinokia",-1583,388,"civic"],
["Anfiteatro del Ítalo",2168,1627,"civic"],
["Angostura",4647,-5464,"district"],
["Angosturita I (La Antena)",4120,-5781,"district"],
["Angosturita II",3360,-5193,"district"],
["Animal's Center",1941,-2098,"shop"],
["Animaladas Shop",-4654,3712,"shop"],
["Antiguo Cine",1080,-2266,"culture"],
["Antiguo Duncan",-4865,2286,"building"],
["Antiguo Instituto Pedriátrico de Unare",-3775,2517,"building"],
["Antiguo Koma",-3474,1458,"building"],
["Antojito's Cakes",1363,-1054,"shop"],
["Antojito's Cakes",7739,-5786,"shop"],
["Antonio José de Sucre",5294,-5784,"district"],
["Anyi's Bakery",-5598,4385,"shop"],
["Apamate Café",210,-2204,"food"],
["ApartaHotel Lalomar",6451,-6703,"hotel"],
["Apartahotel Lumirosa, C.A.",-2541,1491,"hotel"],
["Aquality",-5248,4112,"shop"],
["Aquam, C.A.",-3322,2614,"shop"],
["Aquarius",2132,1294,"food"],
["Arbolito de navidad",-4990,4151,"culture"],
["Arbolito de navidad",-4766,3846,"culture"],
["Arepera Ave Fénix",7295,-5451,"food"],
["Arge II",-4600,3710,"shop"],
["Arivana",952,229,"district"],
["Arte Salón by Yolanda Dominguez",-1115,322,"shop"],
["Arturo's",-5589,4451,"food"],
["Arturo's",-983,245,"food"],
["Arturo's Express",-1270,399,"food"],
["Arándanos Market",-2963,1278,"shop"],
["Asentamiento Bicentenario",-1987,-4261,"district"],
["Asentamiento La Danta",-3538,-3130,"district"],
["Asentamiento Piacoa",-2531,-3174,"district"],
["Asociación Cooperativa de Transporte de Carga \"Tepuy\"",-9650,3833,"building"],
["Atlantis Bienes Raíces, C.A.",-2893,2001,"building"],
["Atlántico Center",1382,-1214,"market"],
["Auditorio de Edelca",389,81,"civic"],
["Auditorio de la UCAB \"Constanza Verolini\"",2033,-96,"civic"],
["Auditorio de la UNEXPO",85,1753,"civic"],
["Auditorio del Loyola",2048,-497,"civic"],
["Aupa Burger",5948,-4873,"food"],
["Auto Accesorios Guayana, C.A.",-5237,4089,"shop"],
["Auto Accesorios Hernández, C.A.",-3887,2086,"shop"],
["Auto Adornos Picker, C.A.",6365,-6155,"shop"],
["Auto Repuestos Car's",-3889,2079,"shop"],
["Auto Repuestos Vito, C.A.",-3775,2284,"shop"],
["Auto Repuestos Yanito",-2277,1659,"shop"],
["Autoaccesorios y Repuestos Raymond, C.A.",-34,165,"shop"],
["Autobox",-1712,870,"shop"],
["Automercado Asia-Venz, C.A.",1940,-2195,"market"],
["Automercado Atlántico",-4570,3695,"market"],
["Automercado Atlántico III",-7667,4682,"market"],
["Automercado Ciudad Alta Vista, C.A.",-710,270,"market"],
["Automercado Nuevo Pekín, C.A.",1139,-2245,"market"],
["Automotores Cachamay, C.A.",-1508,939,"shop"],
["Automóviles New Cars",-2844,1481,"shop"],
["Autopartes Gil I, C.A.",-3797,1896,"shop"],
["Autorepuestos Ángulo, C.A.",-3796,2736,"shop"],
["Autoservicios y Accesorios Atlántico",-5167,4007,"shop"],
["Avior Airlines",-3209,1010,"shop"],
["Avior Airlines",-1104,325,"shop"],
["Avon",-437,159,"shop"],
["BABA Market",6194,-6144,"shop"],
["BANFANB",-620,145,"civic"],
["BBQ Grill",-5473,4275,"food"],
["BFC",221,-160,"civic"],
["BROKERS Bienes Raíces",146,287,"building"],
["Bancaribe",-1109,298,"civic"],
["Bancaribe",1877,-2107,"civic"],
["Banco Caroní",1598,-1621,"civic"],
["Banco Caroní",2172,-2214,"civic"],
["Banco Caroní",5897,-5883,"civic"],
["Banco Central de Venezuela",1089,-2015,"building"],
["Banco Nacional de Crédito",-791,13,"civic"],
["Banco Nacional de Crédito",255,-171,"civic"],
["Banco Occidental de Descuento",-8628,3135,"civic"],
["Banco de Venezuela",-9500,503,"civic"],
["Banco de Venezuela",-3064,1373,"civic"],
["Banco de Venezuela",-1475,470,"civic"],
["Banco de Venezuela",-1081,332,"civic"],
["Banco de Venezuela",-392,53,"civic"],
["Banco de Venezuela",-305,188,"civic"],
["Banco de Venezuela",425,-5172,"civic"],
["Banco de Venezuela",1414,-2262,"civic"],
["Banco de Venezuela",1478,1777,"civic"],
["Banco de Venezuela",1672,-2045,"civic"],
["Banco de Venezuela",7173,-7896,"civic"],
["Banco de Venezuela",7212,-8140,"civic"],
["Banesco",-5104,2035,"civic"],
["Banesco",-1389,400,"civic"],
["Banesco",-1050,322,"civic"],
["Banesco",-360,51,"civic"],
["Banesco",-350,386,"civic"],
["Banesco",1370,-2061,"civic"],
["Banesco",1681,-2463,"civic"],
["Banesco",1982,-82,"civic"],
["Banesco",7346,-8040,"civic"],
["Banesco",8370,-4753,"civic"],
["Banplus",-343,45,"civic"],
["Bar Restaurant Gran Fung, C.A.",1930,-2094,"food"],
["Barbería",-4912,4024,"shop"],
["Barbería 26",-2804,1923,"shop"],
["Barrio 13 de Abril",8317,-5747,"district"],
["Barrio Adentro \"Los Hijos De Chavez\"",3428,-5342,"health"],
["Barrio Andrés Eloy Blanco",6141,-6228,"district"],
["Barrio Brisas de Macagua",7539,-3318,"district"],
["Barrio Ciudad Tablita",4763,-5092,"district"],
["Barrio Clorindo Manuel Parellys",5706,-6242,"district"],
["Barrio Colina de La Bahía",-6603,5815,"district"],
["Barrio El Centro",7370,-7587,"district"],
["Barrio El Edén",6208,-7316,"district"],
["Barrio El Hueco",7423,-6838,"district"],
["Barrio El Mangal",5915,-6272,"district"],
["Barrio El Manguito",8222,-8276,"district"],
["Barrio El Rinconcito",7899,-6237,"district"],
["Barrio Fuerzas Unidas",8453,-6808,"district"],
["Barrio Guayana",4417,-4256,"district"],
["Barrio La Bendición de Dios",8315,-5930,"district"],
["Barrio La Bombita",5763,-5387,"district"],
["Barrio La Chalana",3581,-2588,"district"],
["Barrio La Constitución",6011,-7246,"district"],
["Barrio La Cooperativa",5719,-5113,"district"],
["Barrio La Españolita",2816,-2068,"district"],
["Barrio La Esperanza",938,3270,"district"],
["Barrio La Fe",4270,-4851,"district"],
["Barrio La Grúa",7666,-8506,"district"],
["Barrio La Lucha",6669,-5629,"district"],
["Barrio La Rinconada",7856,-6972,"district"],
["Barrio Las Monas",6472,-7207,"district"],
["Barrio Las Palmitas",8092,-8592,"district"],
["Barrio Libertador",5474,-4901,"district"],
["Barrio Los Cerritos",3449,-2268,"district"],
["Barrio Los Monos",2255,-2610,"district"],
["Barrio Los Oleandros (La Curva)",3208,-1870,"district"],
["Barrio Los Patriotas",7409,-7162,"district"],
["Barrio Los Siete Bares",2306,-2346,"district"],
["Barrio Misionero de La Revolución",7965,-7174,"district"],
["Barrio Monte Ceniza",7680,-3377,"district"],
["Barrio Monte Cristo",7843,-3513,"district"],
["Barrio Negra Hortensia",7773,-8317,"district"],
["Barrio Nueva Esperanza",4860,-5335,"district"],
["Barrio Paraíso",7231,-4163,"district"],
["Barrio Rafael Urdaneta",8627,-7443,"district"],
["Barrio Río de Guayana",8599,-8142,"district"],
["Barrio Unidos con El Comandante",8470,-6527,"district"],
["Barrio Vida Cristiana",-6723,6343,"district"],
["Barrio Villa Loefling",-6454,6287,"district"],
["Barrio Villa Milagro",8677,-5478,"district"],
["Barrio Villa Real",-6371,5567,"district"],
["Barrio Villa Sonrisa",-696,1501,"district"],
["Base De Misiones ¨Alto Caripe¨",3932,-4922,"building"],
["Bastón 1",474,-371,"culture"],
["Bastón 2",468,-388,"culture"],
["Bastón 3",457,-424,"culture"],
["Bastón 4",454,-451,"culture"],
["Bastón de Navidad 1",506,-282,"culture"],
["Bastón de Navidad 2",499,-300,"culture"],
["Bastón de Navidad 3",491,-334,"culture"],
["Beirut",1336,-1409,"food"],
["Bellas Salón",282,-2214,"shop"],
["Ben Sherman",-1449,400,"shop"],
["Benito La Bodega",-8343,5017,"shop"],
["Berlin Suministros",-3790,3310,"shop"],
["Bet & Wind",5358,-4894,"shop"],
["Biblioteca Central de la UCAB",2025,-86,"school"],
["Biblioteca Especializada de la CVG",321,45,"school"],
["Biblioteca de la UNEXPO",51,1814,"school"],
["Biblos Copias",-2923,2011,"shop"],
["Bicentenario",-3239,1037,"civic"],
["Bicentenario",-2216,1241,"civic"],
["Bicentenario",-1266,534,"civic"],
["Bicentenario",-1074,306,"civic"],
["Bicentenario",239,-166,"civic"],
["Bicentenario",1712,-2277,"civic"],
["Bicentenario",7230,-8155,"civic"],
["BiciCaroní",1716,-2152,"shop"],
["BioEstética Salud",-3239,3187,"health"],
["Biobella",720,-876,"shop"],
["BiosOrganic",-1060,309,"shop"],
["Black Store",-416,199,"shop"],
["Blindados de Oriente",-4315,1996,"building"],
["Blindajes Guayana",2038,-2427,"shop"],
["Bloque 03-01",-3233,2773,"building"],
["Bloque 03-02",-3249,2815,"building"],
["Bloque 03-03",-3257,2852,"building"],
["Bloque 03-07",-3893,3087,"building"],
["Bloque 03-08",-3875,3064,"building"],
["Bloque 03-09",-3907,3004,"building"],
["Bloque 03-10",-3882,2989,"building"],
["Bloque 03-11",-3867,3014,"building"],
["Bloque 04-01",-3145,2789,"building"],
["Bloque 04-02",-3167,2809,"building"],
["Bloque 04-03",-3141,2831,"building"],
["Bloque 04-04",-3161,2868,"building"],
["Bloque 04-05",-3171,2910,"building"],
["Bloque 09-01",-3889,3186,"building"],
["Bloque 09-02",-3891,3207,"building"],
["Bloque 09-03",-3873,3244,"building"],
["Bloque 09-04",-3895,3265,"building"],
["Bloque 09-05",-3875,3150,"building"],
["Bloque 09-06",-3899,3133,"building"],
["Bloque 1",-4106,2445,"building"],
["Bloque 10",-3754,2310,"building"],
["Bloque 11",-3631,2349,"building"],
["Bloque 12",-3878,3307,"building"],
["Bloque 12",-3672,2280,"building"],
["Bloque 13",-3860,3340,"building"],
["Bloque 13",-3516,2301,"building"],
["Bloque 14",-3883,3361,"building"],
["Bloque 14",-3556,2261,"building"],
["Bloque 15",-3929,3366,"building"],
["Bloque 15",-3528,2224,"building"],
["Bloque 16",-3974,3378,"building"],
["Bloque 16",-3371,2239,"building"],
["Bloque 17",-3932,3314,"building"],
["Bloque 17",-3405,2191,"building"],
["Bloque 18",-4018,3324,"building"],
["Bloque 18",-3296,2213,"building"],
["Bloque 19",-4065,3331,"building"],
["Bloque 19",-3309,2156,"building"],
["Bloque 2",-4065,2396,"building"],
["Bloque 20",-4052,3393,"building"],
["Bloque 20",-3254,2132,"building"],
["Bloque 21",-3209,2200,"building"],
["Bloque 22",-3173,2121,"building"],
["Bloque 23",-3118,2170,"building"],
["Bloque 24",-4187,3417,"building"],
["Bloque 24",-3098,2105,"building"],
["Bloque 25",-4164,3431,"building"],
["Bloque 25",-2727,2010,"building"],
["Bloque 26",-4179,3387,"building"],
["Bloque 26",-2763,1940,"building"],
["Bloque 27",-4166,3365,"building"],
["Bloque 27",-2681,1976,"building"],
["Bloque 28",-4186,3349,"building"],
["Bloque 28",-2630,1936,"building"],
["Bloque 29",-2613,1893,"building"],
["Bloque 3",-4020,2406,"building"],
["Bloque 30",-2564,1927,"building"],
["Bloque 31",-2526,1875,"building"],
["Bloque 32",-2435,1866,"building"],
["Bloque 33",-2377,1925,"building"],
["Bloque 34",-2310,1878,"building"],
["Bloque 4",-4019,2464,"building"],
["Bloque 5",-3938,2397,"building"],
["Bloque 6",-3857,2423,"building"],
["Bloque 7",-3854,2360,"building"],
["Bloque 8",-3803,2389,"building"],
["Bloque 9",-3744,2370,"building"],
["Bloque La Esperanza",1790,-800,"building"],
["Bodega Descanso",7354,-3853,"shop"],
["Bodegón Centro Atlántico",-5384,4177,"shop"],
["Bodegón Cristal, C.A.",-28,163,"shop"],
["Bodegón D' Carlo, C.A.",1537,-1265,"shop"],
["Bodegón Delicateses El Palacio",-10002,6307,"shop"],
["Bodegón El Prado",-3231,3244,"shop"],
["Bodegón El Rincón de Pacheco",-6455,4531,"shop"],
["Bodegón El Tiamo",-5574,4394,"shop"],
["Bodegón La Estrella JM",-4841,2273,"shop"],
["Bodegón La Estrella JM",-3008,1357,"shop"],
["Bodegón Loma Linda Express",-6674,3601,"shop"],
["Bodegón Los Cuates",-5140,3965,"shop"],
["Bodegón María Clara",6101,-4771,"shop"],
["Bodegón New York",-7921,4929,"shop"],
["Bodegón New York",-549,262,"shop"],
["Bodegón RIN 18",-5776,4369,"shop"],
["Bodegón Villa del Sur II, C.A.",-1581,2202,"shop"],
["Bodegón de Baco, C.A.",-1541,2348,"shop"],
["Bodegón de Licores El Patrón",-6929,5755,"shop"],
["Bodegón de Nacho, C.A.",-2347,1580,"shop"],
["Bodegón y Licorería Unare",-2269,1688,"shop"],
["Bolivia",7350,-8178,"culture"],
["Bomberos de Caroní",1621,-1508,"building"],
["Bombillería.com, C.A.",3003,-1745,"shop"],
["Bonsai Sushi",-1530,391,"food"],
["Botiquería",-5568,4400,"health"],
["Botiquería El Dorado",8288,-4679,"health"],
["Boulevar de la Comida",1525,-2470,"building"],
["Bridgestone",4627,-4041,"shop"],
["Bridgestone Firestone",-1654,981,"shop"],
["Brigada Ciclistica P.E.B",7268,-8170,"civic"],
["Brisas del Lago Restaurant",2591,1886,"food"],
["Budget",1364,-1161,"building"],
["Buhoneros de La Esperanza",7611,-8222,"shop"],
["Bulldog American Fast Food",415,167,"food"],
["Bululú Gourmet",32,240,"food"],
["Bunker Burger & Grill",-3787,3315,"food"],
["Burger Shack",-551,538,"food"],
["C.B.C. Alta Vista Sur",2,797,"school"],
["C.B.C. Ramón Isidro Montes",6206,-5098,"school"],
["C.C. 323",-7749,4537,"market"],
["C.C. ADMA",-5709,4567,"market"],
["C.C. ALKA",5367,-4906,"market"],
["C.C. Almary",5478,-5027,"market"],
["C.C. Alpes",1021,-2168,"market"],
["C.C. Alta Vista Gourmet",-564,535,"market"],
["C.C. Ana Mar",-2343,1467,"market"],
["C.C. Anita",1585,-2035,"market"],
["C.C. Anto",1710,-2290,"market"],
["C.C. Astur",-8890,4539,"market"],
["C.C. Atlántico",-2225,1907,"market"],
["C.C. BMW",-5303,1855,"market"],
["C.C. Babilonia",53,225,"market"],
["C.C. Biblo´s Center",-2885,2025,"market"],
["C.C. Bolívar",1501,-2314,"market"],
["C.C. Burganvillas",856,2019,"market"],
["C.C. Cachamay",2558,-1208,"market"],
["C.C. Caracas",2203,-2137,"market"],
["C.C. Caroní",1167,-2231,"market"],
["C.C. Caroní Plaza",66,302,"market"],
["C.C. Caujaro Plaza",-6080,3128,"market"],
["C.C. Checar",-5469,2924,"market"],
["C.C. Chilemex",551,-1209,"market"],
["C.C. Ciudad Alta Vista I",-336,157,"market"],
["C.C. Ciudad Alta Vista II",-625,261,"market"],
["C.C. Compostela",1046,-2218,"market"],
["C.C. Costa América",772,-970,"market"],
["C.C. Costa Atlántica",-2631,3204,"market"],
["C.C. Costa Granada",255,-2216,"market"],
["C.C. Costa Mediterránea",795,1622,"market"],
["C.C. Costa del Sol",-3778,3316,"market"],
["C.C. Cristal",-53,185,"market"],
["C.C. Dalla Costa",5572,-5166,"market"],
["C.C. Dilosa",-2525,1353,"market"],
["C.C. Doña Delia",1926,-2075,"market"],
["C.C. El Dorado",8302,-4669,"market"],
["C.C. El Paseo",-2573,1350,"market"],
["C.C. El Tiamo",-5590,4418,"market"],
["C.C. Falcón",1436,-2113,"market"],
["C.C. Gigia",1323,1646,"market"],
["C.C. Gran Sabana",-9811,6101,"market"],
["C.C. Gran Sabana",-6042,2891,"market"],
["C.C. Guayana",1969,-1925,"market"],
["C.C. Guayana Mall",-5105,2065,"market"],
["C.C. Hegled",1754,-2351,"market"],
["C.C. Ikabarú",5555,-5066,"market"],
["C.C. Juanchi",-9375,5087,"market"],
["C.C. Junter",-8762,4669,"market"],
["C.C. La Arboleda",-8028,4301,"market"],
["C.C. La Cariñosa",6250,-6253,"market"],
["C.C. La Churuata",762,1090,"market"],
["C.C. La Gaviota",2109,-2010,"market"],
["C.C. Las Américas",7443,-8150,"market"],
["C.C. Las Cúpulas",-1931,2776,"market"],
["C.C. Las Palmas",-4298,1726,"market"],
["C.C. Las Pulgas",7390,-8156,"market"],
["C.C. Las Terrazas",-5409,4225,"market"],
["C.C. Las Tinajas",-9980,6275,"market"],
["C.C. Los Olivos",1750,1239,"market"],
["C.C. Los Pinos",-6660,2041,"market"],
["C.C. Luannca",-9064,4459,"market"],
["C.C. Macagua",-8977,4522,"market"],
["C.C. Mamy",1,-135,"market"],
["C.C. Marrone",-9798,6083,"market"],
["C.C. Marsa",-5439,2896,"market"],
["C.C. María Luisa",1233,-2631,"market"],
["C.C. Minas",1385,-2057,"market"],
["C.C. Moripa",1856,-2081,"market"],
["C.C. Naraya",136,276,"market"],
["C.C. Negro Felipe",2183,-2213,"market"],
["C.C. Neverí",-4879,1914,"market"],
["C.C. Osgon",-3373,1838,"market"],
["C.C. Parque Caroní I",1304,1605,"market"],
["C.C. Parque Caroní III",1476,1773,"market"],
["C.C. Parque del Centro",1074,-1976,"market"],
["C.C. Plaza Aeropuerto",-3078,1390,"market"],
["C.C. Plaza Atlántico Mall",-4612,3690,"market"],
["C.C. Plaza Las Palmeras",-5685,4705,"market"],
["C.C. Portofino",1394,-1280,"market"],
["C.C. Promotora Ordaz",-3974,1592,"market"],
["C.C. Querecure",-3241,1590,"market"],
["C.C. Roraima",-2404,1157,"market"],
["C.C. Río Caura",-3248,3235,"market"],
["C.C. Río Orinoco",5449,-5148,"market"],
["C.C. Río Plaza",-2234,2271,"market"],
["C.C. Saba",1383,-2198,"market"],
["C.C. San Antonio",-3788,1895,"market"],
["C.C. San Carlos",-2689,3090,"market"],
["C.C. San Miguel I",-5000,1958,"market"],
["C.C. San Pablo",-3247,2999,"market"],
["C.C. San Vicente",1072,-2113,"market"],
["C.C. Santo Tomé de Los Olivos",1300,819,"market"],
["C.C. Savino",2929,-1857,"market"],
["C.C. Suata",-4183,1687,"market"],
["C.C. Tirado",-2839,1592,"market"],
["C.C. Tocoma",96,-120,"market"],
["C.C. Topacio",1585,-2093,"market"],
["C.C. Torre Loreto",1261,-1282,"market"],
["C.C. Torrealba",8386,-4760,"market"],
["C.C. Trébol I",1309,-2066,"market"],
["C.C. Trébol II",1253,-2100,"market"],
["C.C. Trébol III",1309,-2163,"market"],
["C.C. Venezuela",1708,-1355,"market"],
["C.C. Villa Alianza",1099,-846,"market"],
["C.C. Villa Betania",-9044,5337,"market"],
["C.C. Vitto A",2039,-2032,"market"],
["C.C. Wualid",-3754,1942,"market"],
["C.C. Zabaleta",1847,-1971,"market"],
["C.C. Zulia",-104,-98,"market"],
["C.C. Ártica",1408,-2262,"market"],
["C.C. Ávila",2095,-1951,"market"],
["C.C.A. Hosanna",-8317,5467,"civic"],
["C.C.P. Caura",-2704,2558,"civic"],
["C.C.P. N.° 18 Unare (Brigada ciclista)",-3721,2399,"civic"],
["C.C.P. Unare",-3240,1356,"civic"],
["C.C.Vittorio",-3156,1589,"market"],
["C.E.I. Brigada Sergio",2111,-1596,"school"],
["C.E.I. Creación UD-145",6689,-4093,"school"],
["C.E.I. El Turpial",-530,-1488,"school"],
["C.E.I. Fundelli",-2092,2134,"school"],
["C.E.I. Garza Real",7415,-3639,"school"],
["C.E.I. Libertadores de América",860,1074,"school"],
["C.E.I. Ávila",310,1146,"school"],
["C.F. Luis Beltrán Prieto Figueroa",536,1546,"school"],
["CAI Caroní",7335,-5740,"school"],
["CANTV Alta Vista",0,332,"building"],
["CANTV Caura",-2769,2664,"building"],
["CANTV El Roble",6253,-6089,"building"],
["CANTV Puerto Ordaz",1508,-1668,"building"],
["CCP Los Olivos",1209,1372,"civic"],
["CDI de Los Olivos",1124,1324,"health"],
["CDI de Uchire",-2548,1735,"health"],
["CECAL San Buenaventura",6413,-6354,"school"],
["CIB Estética Spa",-415,160,"shop"],
["CIB Rosa Bela Spa",-5102,2150,"shop"],
["CICPC de Ciudad Guayana",4979,-5453,"civic"],
["CLC - San Félix",5489,-5072,"shop"],
["CLOVER",422,-2072,"shop"],
["CLOVER",2120,-2183,"shop"],
["CLX Samsung",-1037,205,"shop"],
["CMDNNA",5559,-5062,"building"],
["CMPNNA Caroní",5568,-5056,"building"],
["CNE - Junta Electoral del Municipio Caroní",6285,-6728,"building"],
["COBARCA",2046,-2031,"shop"],
["COOPI",664,344,"building"],
["CORPOELEC",-3717,1791,"building"],
["CORPOELEC",419,85,"building"],
["CORPOELEC",1695,-1363,"building"],
["CORPOELEC",5459,-4996,"building"],
["CORPOELEC",7296,-8110,"building"],
["CTE Cachamay",3715,-1857,"park"],
["CVG GOSH",841,1304,"building"],
["CVG Internacional",-386,396,"building"],
["Cadenza Burger",7150,-5753,"food"],
["Cafetín Don Andrés",6986,-5684,"food"],
["Cafetín Wells, F.P.",3081,-1767,"food"],
["Cafetín del Ecomuseo",6606,-1032,"food"],
["Café D' Marco",-1313,389,"shop"],
["Caja Mágica",503,-470,"culture"],
["California",7481,-7971,"food"],
["Calzados Coruña",1174,-2237,"shop"],
["Calzados Torres",-2470,1946,"shop"],
["Cambalache",-5600,-3529,"district"],
["Camel 8",759,-920,"food"],
["Campo A-1 de Ferrominera",1198,-2471,"district"],
["Campo A-2 de Ferrominera",536,-2602,"district"],
["Campo B de Ferrominera",908,-1696,"district"],
["Campo Rojo",3962,-3706,"district"],
["Canaima Pets I",1263,858,"shop"],
["Canaima Plaza",-2896,1219,"market"],
["Canaima Suites",-464,-2757,"building"],
["Canguros",7465,-7988,"building"],
["Capilla San José",5240,-6579,"civic"],
["Capilla San Juan Bautista",5280,-5868,"civic"],
["Capilla Virgen de Fátima",2427,1407,"civic"],
["Capilla Virgen del Valle",7707,-4225,"civic"],
["Capilla del Loyola",1971,-446,"civic"],
["Capitania de Guayana",993,-5081,"building"],
["Carbowell, C.A.",-9277,5013,"building"],
["Carnes",-1060,289,"food"],
["Carnes Caripe",-3793,2707,"shop"],
["Carnicería & Charcutería Los Amigos 2021",-8019,4268,"shop"],
["Carnicería Alta Vista",118,231,"shop"],
["Caronoco",-1403,-2699,"district"],
["Caroní",-6466,2605,"civic"],
["Caroní",-4685,3715,"civic"],
["Caroní",-3245,1040,"civic"],
["Caroní",-2571,1377,"civic"],
["Caroní",-1380,397,"civic"],
["Caroní",-615,210,"civic"],
["Caroní",-351,173,"civic"],
["Caroní",825,1270,"civic"],
["Caroní",1251,860,"civic"],
["Caroní",2277,1508,"civic"],
["Carpintería Hermanos Maneiro, C.A.",5839,-6673,"shop"],
["Carpo Manillas, C.A.",2410,-1723,"shop"],
["Carreta & Leña FB, C.A.",-5485,4297,"food"],
["Carúpano Motors, C.A.",-3771,2539,"shop"],
["Casa Alimentaria \"La Orquidia\"",3607,-5402,"food"],
["Casa Bote Gastrobar",3930,-2740,"food"],
["Casa Comunal de Unare I",-2179,1485,"building"],
["Casa Diesel Import, S.A.",-2523,1360,"shop"],
["Casa Ducale",-829,-384,"shop"],
["Casa Limpia",1469,-1224,"shop"],
["Casa Verdi",1934,-2064,"shop"],
["Casa de La Mujer",7793,-7785,"building"],
["Casa de la Cultura \"Hector Guillermo Villalobos\"",1817,1417,"building"],
["Casa de maquinas \"Macagua I\" Und. 1-4 (4x60 Mw.) Und. 5-6 (2x70 Mw.) 380 MW",7175,-568,"building"],
["Casa de maquinas \"Macagua II\" Und. 7-18 (12x198 Mw.) 2376 Mw.CORPOELEC",6857,-961,"building"],
["Casa del Educador - Federación Venezolana de Maestros",5527,-6700,"building"],
["Casa del Estudiante",1977,-73,"school"],
["Casa del Músico",7861,-7839,"building"],
["Caseta Policial",1564,1012,"civic"],
["Casio",-1443,434,"shop"],
["Casio POZ",-603,226,"shop"],
["Castelo Bar & Lounge",2592,1441,"food"],
["Castillito",2577,-2129,"district"],
["Castillo Dejanh",1079,2197,"culture"],
["Cauchera",-1608,2083,"shop"],
["Cauchera Las Cuatro \"L\"",-1625,2035,"shop"],
["Cauchos Maxxis",4703,-5972,"shop"],
["Cauchos Porrua, C.A.",2490,-1764,"shop"],
["Cavenpro, C.A.",-2696,1333,"shop"],
["Cell Shop Guayana",-580,269,"shop"],
["Cell Shop Guayana",-377,160,"shop"],
["Central Cooperativa Guayanesa (CECOGUAY)",4795,-5555,"shop"],
["Central Santo Tomé I",2003,-1984,"market"],
["Central Santo Tomé II",-3838,1953,"market"],
["Central Santo Tomé III",1300,821,"market"],
["Centro Automotriz Los Samanes, C.A.",-1562,672,"shop"],
["Centro Automotríz Pirelli",3109,-1766,"shop"],
["Centro Clínico Familia",1619,-1574,"health"],
["Centro Clínico San Andrés",-7742,4544,"health"],
["Centro Clínico de la Mujer",1768,-1424,"health"],
["Centro Comercial 321",-8776,4436,"market"],
["Centro Cristiano Renuevo",-3016,2114,"civic"],
["Centro Cívico",981,-2286,"building"],
["Centro Cívico",1085,-2208,"district"],
["Centro El Samán",-2460,1311,"building"],
["Centro Empesarial La Virreina",-4384,1809,"market"],
["Centro Empresarial Cuatro",1845,-2181,"building"],
["Centro Empresarial El Cubo",-7127,2866,"building"],
["Centro Empresarial El Triunfo",-3017,1533,"market"],
["Centro Empresarial Guayana 321",-9596,5472,"market"],
["Centro Empresarial Karma",5469,-4997,"building"],
["Centro Empresarial La Orquídea V&M",-8018,4276,"market"],
["Centro Empresarial Lala",-6206,2267,"building"],
["Centro Empresarial Macagua I",-2506,1177,"market"],
["Centro Empresarial Margot",-2338,1423,"market"],
["Centro Empresarial Rama",-2938,1439,"market"],
["Centro Empresarial Rocas del Orinoco",-8053,4322,"market"],
["Centro Empresarial San Venezzio",-5053,2213,"market"],
["Centro Empresarial Tartaglione",-2668,1396,"market"],
["Centro Estético Rejuvenecer",583,-810,"health"],
["Centro Hípico Angostura",1678,-2321,"food"],
["Centro Industrial Río Arauca",-9522,4963,"market"],
["Centro Kyra",-167,286,"building"],
["Centro Market Express",673,2181,"shop"],
["Centro Market II",-2684,3199,"market"],
["Centro Misionero La Mano de Dios",-4379,2442,"civic"],
["Centro Médico Carabobo",-3094,1388,"health"],
["Centro Médico Torre CASA",-595,385,"health"],
["Centro Oftalmológico Unare",-3506,2367,"health"],
["Centro Quirurgico Niño Jesús",1299,-1674,"health"],
["Centro Quirúrgico Linda Vallee",1723,-1356,"health"],
["Centro Unare I",-3712,1774,"market"],
["Centro Unare II",-4617,2102,"market"],
["Centro Universal",1819,-2183,"market"],
["Centro VAS Puerto Ordaz",-1573,668,"shop"],
["Centro de Apuestas El Turco, C.A.",-3835,2309,"shop"],
["Centro de Puerto Ordaz",1490,-2191,"district"],
["Centro de Rehabilitación Dr. Carlos Fragachan",-2537,3020,"health"],
["Centro de San Félix",7347,-7915,"district"],
["Centro de atención Digitel",-1119,311,"building"],
["Centro de atención Movilnet",-1150,304,"building"],
["Centro Óptico Canaima",-676,311,"shop"],
["Century 21 Bienes Raices 360",1301,-2053,"building"],
["Century 21 Concorde",1088,-868,"building"],
["Century 21 Guayana Plaza",788,1631,"building"],
["Century 21 Plaza Aeropuerto",1086,-1996,"building"],
["Cercanía Market",-2222,2260,"shop"],
["Cercas Cuyuni",-7142,2933,"shop"],
["Cerrajería El Gremio, C.A.",-3691,2392,"shop"],
["Cerrajería Guayana",1554,-2044,"shop"],
["Cerrajería Inversiones Salto Ángel, C.A.",2080,-1959,"shop"],
["Cerrajería Servillaves",-3268,2367,"shop"],
["Cervecería El Catatumbo, C.A.",6296,-6212,"shop"],
["Cervecería Fragelico",4541,-5860,"shop"],
["Charcutería Mauceri, C.A",5036,-4553,"shop"],
["Chevrolet - Souki de Guayana, C.A.",-4633,1841,"shop"],
["Chevrolet - Super Autos Puerto Ordaz, C.A.",1169,-1378,"shop"],
["Chevrolet - Super Autos Tepuy, C.A.",-976,511,"shop"],
["Chevrolet - Super Camiones Puerto Ordaz, C.A.",-6463,2576,"shop"],
["Chicha La Nasa",-3158,2256,"food"],
["Chichas Doña Elba",1415,1445,"food"],
["Chichas La Negrita",-3838,3359,"food"],
["Chido Pizzas",-638,270,"food"],
["Chilemex",722,-1099,"district"],
["Chip-a-Cookie",-1469,442,"shop"],
["Chiquito's Pastelería",1723,-2299,"food"],
["Chuchelado Rolls",765,-999,"food"],
["Churrasquería Villa Real",-6515,5589,"food"],
["Churromania",-4636,3722,"shop"],
["Churromania",-1304,386,"shop"],
["Churromania",-641,224,"shop"],
["Cibus",-2659,3227,"shop"],
["Cibus Carnes",-2682,3209,"shop"],
["Cindusur, S.A.",-3179,1602,"building"],
["Cines Unidos",-1568,433,"civic"],
["Cinnabon",-1462,439,"food"],
["Cinnarolls Café",-1251,345,"shop"],
["Circus Burger",-1737,3396,"food"],
["Cisne Negro",2043,-104,"culture"],
["Ciudad Mineros",786,-2121,"park"],
["Ciudad Traki Alta Vista",-778,27,"market"],
["Civeta Café",792,-941,"food"],
["Claudia Concha Propiedades",1714,-1367,"building"],
["Clinique",-1360,424,"shop"],
["Club Campestre Las Paquitas",1567,2179,"food"],
["Club Nautico Caroní",3964,-2475,"park"],
["Club Social y Deportivo CVG",-5916,2494,"park"],
["Club de Fútbol Los Olivos",1624,1415,"park"],
["Clínica AVANZA",532,-1207,"health"],
["Clínica Chilemex",626,-869,"health"],
["Clínica Humana",7057,-7272,"health"],
["Clínica ICEA Guayana",-2383,2975,"health"],
["Clínica La Esperanza",-568,373,"health"],
["Clínica Nevery",7260,-7877,"health"],
["Clínica Oftalmológica Santa Fe",-625,142,"health"],
["Clínica Palua",5009,-7010,"health"],
["Clínica Popular Santa Rita",6107,-6111,"health"],
["Clínica Puerto Ordaz",1741,-1468,"health"],
["Clínica Quirúrgica Razetti",-498,93,"health"],
["Clínica Venezuela",-3819,2125,"health"],
["Clínica Virgen del Carmen",8385,-4766,"health"],
["Cocos 286",740,-936,"food"],
["Coinserma, C.A.",2506,-1677,"building"],
["Coldwell Banker",176,120,"building"],
["Coldwell Banker",1686,-2380,"building"],
["Colegio Bolivariano",493,1058,"school"],
["Colegio Nacional de Periodistas",1603,1983,"building"],
["Colegio Nuestra Señora de Fátima",7663,-6697,"school"],
["Colegio Universitario Monseñor de Talavera",-283,-29,"school"],
["Colegio de Abogados",1817,1804,"building"],
["Colegio de Ingenieros de Venezuela",1682,-1588,"building"],
["Colegio de Médicos",1776,1830,"building"],
["Colinas de La 46",7865,-3597,"district"],
["Colinas de Pinto Salinas",8300,-6706,"district"],
["Colombia",7331,-8162,"culture"],
["Colosal Mini Market",-5114,2075,"shop"],
["Comedor Popular",-3526,1685,"building"],
["Comercial Arichuna, S.A.",2831,-1904,"shop"],
["Comercial Assalone",2046,-1946,"shop"],
["Comercial Banvenez Castillito 77, C.A.",2078,-2092,"shop"],
["Comercial Fino, C.A.",5474,-5172,"market"],
["Comercial La Fiesta, S.R.L.",-2909,1500,"shop"],
["Comercial Lucky Unare, C.A.",-3582,2209,"market"],
["Comercial Niko, C.A.",5164,-4216,"shop"],
["Comercial Pugarita F.P.",1576,-1237,"shop"],
["Comercial y Técnica del Aluminio, C.A.",-9753,3735,"building"],
["Cometa",1434,1434,"food"],
["Comité internacional de la Cruz Roja",1200,-1707,"building"],
["Complejo Industrial Unare II",-4069,1727,"market"],
["Complejo Residencial Las Islas",-5288,2130,"district"],
["Compu Mall",-1205,375,"shop"],
["CompuAuto Antonio",7355,-7309,"shop"],
["Comunidad Cristiana La Casa del Rey",-2546,1264,"civic"],
["Comunidad Indígena Niaravaca",7087,-7000,"district"],
["Concha Acústica",7209,-8314,"civic"],
["Conecta 286, C.A.",-64,210,"shop"],
["Confecciones Yustin, C.A.",5563,-5153,"shop"],
["Confilandia",-4585,3693,"shop"],
["Confisur, C.A.",-9297,5420,"building"],
["Confitería Guayana",760,-926,"shop"],
["Confitería Guayana",786,-941,"shop"],
["Confluencia de Los Rios Caroni y Orinoco",1311,-5858,"culture"],
["Conga's",-1288,405,"food"],
["Congregación Cristiana \"La Nueva Jerusalén\"",5716,-3892,"civic"],
["Conina, C.A.",-9423,5206,"building"],
["Conjunto Residencial Altos de Granada",-271,-1764,"building"],
["Conjunto Residencial Las Coralinas",-968,3542,"building"],
["Conjunto Residencial Suramérica",-289,-1617,"building"],
["Conomania",-1462,424,"food"],
["Conomania",-597,225,"food"],
["Consulado General de Chile en Puerto Ordaz",-1269,569,"building"],
["Consulado General del Perú",534,431,"building"],
["Consulado de Colombia en Puerto Ordaz",-543,862,"building"],
["Consultorio Popular",-5854,-3390,"health"],
["Consultorio Popular",-2404,2378,"health"],
["Consultorio Popular",-2183,1513,"health"],
["Consultorio Popular",-2143,2115,"health"],
["Consultorio Popular",-1961,1893,"health"],
["Consultorio Popular",-1659,1739,"health"],
["Consultorio Popular",835,3280,"health"],
["Consultorio Popular",3472,-2382,"health"],
["Consultorio Popular",3834,-4564,"health"],
["Consultorio Popular",5643,-4427,"health"],
["Consultorio Popular",7344,-3438,"health"],
["Consultorio Popular \"La Lucha\"",6677,-5534,"health"],
["Contraloría Municipal de Caroní",-181,299,"building"],
["Conviasa",-3256,1032,"shop"],
["Cookies and Print",2021,-69,"shop"],
["Cooper Burger",-5488,4263,"food"],
["Copy Box",-1065,325,"shop"],
["Corcores Market",1249,-1251,"shop"],
["Corpo Alimentos del Sur",-3439,1807,"shop"],
["Corpobrica",-9905,5470,"building"],
["Corporación Constructor Ferrehierros, C.A.",-3772,2522,"shop"],
["Corporación IMGC",1282,-1330,"building"],
["Corporación La Catellana",-3774,2561,"shop"],
["Corporación Unare II, C.A.",-2990,2065,"shop"],
["Corporación Venezolana de Guayana",360,-225,"building"],
["Corporación de Empresas Morgado",-402,339,"building"],
["Correo del Caroní",1786,-1341,"building"],
["Cosporación Jupiter, C.A.",-7108,2500,"building"],
["Crazy Pets",-1451,436,"shop"],
["Cristalería Caura, C.A.",-2389,1299,"shop"],
["Cristalería Pitalum",-5161,3991,"building"],
["Cristalería Viexca",-2796,1465,"building"],
["Crowe",1250,-1296,"building"],
["Cruz Roja Caroní",-4105,3241,"health"],
["Crystal Palace",-243,-1739,"building"],
["Cubo Negro",2126,-134,"food"],
["Cumbres de Venezuela",-1310,1925,"district"],
["Curagua",-5392,2866,"district"],
["Cámara Inmobiliaria del Estado Bolívar",282,-194,"building"],
["Cámara de la Construcción del Estado Bolívar",-516,37,"building"],
["D'Fiestas, C.A.",1542,-1271,"shop"],
["D'angelos Café",-523,249,"food"],
["D'gustos Express",563,-1716,"market"],
["DELSUR",-9899,1354,"civic"],
["DELSUR",-9514,516,"civic"],
["DELSUR",-4996,2241,"civic"],
["DELSUR",-3086,1381,"civic"],
["DELSUR",-1002,218,"civic"],
["DELSUR",-304,123,"civic"],
["DELSUR",-67,-115,"civic"],
["DELSUR",775,1074,"civic"],
["DELSUR",1289,851,"civic"],
["DELSUR",1418,-2519,"civic"],
["DELSUR",1572,-2295,"civic"],
["DELSUR",2005,-1950,"civic"],
["DELSUR",5556,-5141,"civic"],
["DGCIM",-1575,-2843,"civic"],
["DISTACA",1869,-2278,"shop"],
["DK Zabaleta",1907,-1866,"building"],
["Da Giovanna",-2677,3237,"food"],
["Da Giovanna",-1096,278,"food"],
["Da Giovanna",-638,248,"food"],
["Da Giovanna",-424,229,"food"],
["Da Giulio",1704,-2254,"food"],
["Daka",-976,160,"shop"],
["Daka",-806,135,"shop"],
["Dakota Burger",-2758,1079,"food"],
["Dalery Burger",807,1077,"food"],
["Dandy Import, C.A.",1920,-2086,"shop"],
["Daniel's",-3831,2253,"food"],
["Deco Fruta",1818,-2106,"shop"],
["Del Tesoro",-127,-130,"civic"],
["Del Tesoro",-70,-148,"civic"],
["Deli Café Gourmet Guayana",-6103,3148,"shop"],
["Deli Express",819,1620,"market"],
["Deli Express",1340,-1413,"market"],
["Deli Plaza Minimarket",-5595,4381,"shop"],
["Deli's Bakery Café & Bistro",795,-979,"food"],
["Deli's Market Xpress",216,-2220,"shop"],
["Deli's Market Xpress",1871,1376,"shop"],
["Delicias D' Gloria",1981,-1351,"food"],
["Departamento de Ingeniería de la CVG",120,-52,"building"],
["Depresión del Caronoco",-1649,-706,"district"],
["Desayunos",7258,-8178,"food"],
["Desplumadora Nani",-3812,2818,"shop"],
["Diario Primicia",-3021,1543,"building"],
["Diesel",-1037,253,"shop"],
["Diesel Parts Caroní, C.A.",-3457,1691,"shop"],
["Digitel",-4633,3758,"shop"],
["Digitel",-1433,427,"shop"],
["Digitel",-1134,341,"shop"],
["Digitel",-1104,305,"shop"],
["Digitel",-651,253,"shop"],
["Digitel",-398,194,"shop"],
["Digitel",1315,1629,"shop"],
["Digitel",7449,-8085,"shop"],
["Digitel",7526,-8052,"shop"],
["Diquesa",2434,-1728,"market"],
["Dirección Municipal de las Comunas",5544,-5117,"building"],
["Distribuidora Aula 21, C.A.",753,1137,"shop"],
["Distribuidora Dice, C.A.",2525,-1975,"shop"],
["Distribuidora Dice, C.A.",2571,-1938,"shop"],
["Distribuidora El Gocho, C.A.",2064,-2080,"shop"],
["Distribuidora El Soberano, C.A.",-3822,2278,"market"],
["Distribuidora GeneralFot, C.A.",761,1138,"shop"],
["Distribuidora Mi Casa",-2465,1818,"shop"],
["Distribuidora Nuevo Mundo",764,1043,"shop"],
["Distribuidora Orinokia Pzo",1297,1595,"shop"],
["Distribuidora Ozono Salud",2989,-1746,"building"],
["Distribuidora RONALCA",-2996,1391,"shop"],
["Distribuidora VYR 2014, C.A.",-3771,2485,"shop"],
["Distribuidora Z.Pavan",2113,-2029,"shop"],
["Distribuidora de Pollo El Gran Líder",-2652,1314,"shop"],
["Distribuidora de Repuestos JK",4770,-4327,"shop"],
["Distribuidora de Repuestos NAM, C.A.",2712,-1898,"shop"],
["Distribuidores La Fe",-2324,1649,"market"],
["Disumatel, C.A.",2084,-2256,"shop"],
["Doggui Burger",-2618,2185,"food"],
["Domino's",-943,195,"food"],
["Don Pancito",1753,1213,"food"],
["Donde Jin Jin Comida Rápida",-488,439,"food"],
["Donde Los Millares",-3345,2125,"shop"],
["Donde Mayuya",-2481,1956,"shop"],
["Dorsay",7429,-8034,"shop"],
["Dos+Dos Market",-639,555,"market"],
["Doña Bárbara",5902,-4871,"district"],
["Dr. Parabrisas",-3045,1539,"shop"],
["Dra. Malú Marcano",1764,-1476,"health"],
["Dra. Negda A. Gil T.",643,-908,"health"],
["Droguería Lala",-6317,2174,"health"],
["Dulce Vista",-238,98,"food"],
["Duroven",-2978,1347,"shop"],
["E.B. Auyantepuy",-2196,1778,"school"],
["E.B. Jardín Levante",-383,1022,"school"],
["E.B. Julia Rodríguez Viña",-5308,2934,"school"],
["E.B. La Rinconada",7881,-7093,"school"],
["E.B. Luis Beltrán Prieto Figueroa",-9596,6211,"school"],
["E.B. Puerto Ordaz III",872,1521,"school"],
["E.B. Rafael Urdaneta",-4523,2743,"school"],
["E.B. Unare II",-4003,3221,"school"],
["E.B.E. Caura",-2925,3057,"school"],
["E.B.E. Las Malvinas",7657,-4273,"school"],
["E.B.N. Andrés Bello",5367,-4395,"school"],
["E.B.N. Guayana",199,-2037,"school"],
["E.B.N. José Tomás Machado",6820,-6734,"school"],
["E.B.N. José Ángel Ruiz",6445,-6850,"school"],
["E.B.N. Juan Vicente Cardozo",7455,-5780,"school"],
["E.B.N. Libertador Bolívar",5889,-4725,"school"],
["E.B.N. Lucila Palacios",6359,-3965,"school"],
["E.B.N. Luis Tovar",7117,-3833,"school"],
["E.B.N. Manoa",4703,-3812,"school"],
["E.B.N. Mercedes Prospert",5597,-5687,"school"],
["E.B.N. Miguel José Sáenz",5648,-7475,"school"],
["E.B.N. Nuevo Mundo",4732,-4559,"school"],
["E.B.N. Puerto Ayacucho",4044,-3676,"school"],
["E.B.N. Puerto Ordaz",319,-1794,"school"],
["E.B.N. Roraima",2179,-2601,"school"],
["E.B.N. Rómulo Gallegos",-1843,1243,"school"],
["E.B.N. Tumeremo",2088,-1691,"school"],
["E.B.N. Villa Colombia",1713,-1273,"school"],
["E.B.N. Yocoima",2026,1167,"school"],
["E.G. Electronics, C.A.",-2861,2003,"shop"],
["E.M. Dr. Raúl Leoni",3500,-2180,"school"],
["E.M. La Esperanza",921,3179,"school"],
["E.T.C. Andrés Bello",-3199,2426,"school"],
["E.T.I. Dr. Raúl Leoni Otero",5996,-5641,"school"],
["E.T.I. Fe y Alegría \"Simón Rodríguez\"",-3180,2008,"school"],
["E.T.I. Óscar Luis Perfetti",2189,-1631,"school"],
["E.T.I.R Cecilio Acosta",7735,-6455,"school"],
["E/S Alta Vista",-766,198,"civic"],
["E/S Antonio de Berrío",7318,-6427,"civic"],
["E/S Atlántico I",-2639,3106,"civic"],
["E/S Atlántico II",-2532,3158,"civic"],
["E/S Borges",4490,-5828,"civic"],
["E/S Cachamay",2482,-2080,"civic"],
["E/S Canarias",-10049,6333,"civic"],
["E/S Caroní II",6121,-7225,"civic"],
["E/S Caura",-691,403,"civic"],
["E/S Centurión",5630,-5310,"civic"],
["E/S Kavanayén",6929,-4385,"civic"],
["E/S La Piña",-5219,1867,"civic"],
["E/S Las Américas",277,-509,"civic"],
["E/S Oricar",1811,-2326,"civic"],
["E/S Paseo Caroní",-1640,1032,"civic"],
["E/S Paseo Caroní II",-6257,3119,"civic"],
["E/S Puerto Ordaz",1404,-1121,"civic"],
["E/S Roraima",-7617,2326,"civic"],
["E/S Rosa Bella",-5125,2295,"civic"],
["E/S Salto Ángel",-7507,2424,"civic"],
["E/S San Rafael",8473,-7302,"civic"],
["E/S Santa Inés",5991,-6457,"civic"],
["E/S Santa María",6822,-7881,"civic"],
["E/S Unare",-3059,2056,"civic"],
["E/S Ventuari",-4448,3507,"civic"],
["E/S Villa América",-1055,360,"civic"],
["E/S Virgen del Valle",1275,1563,"civic"],
["EASYmarket",-5132,2270,"shop"],
["EMBolsa Express",-91,-143,"shop"],
["EPK",-1167,358,"shop"],
["EXOTIK",-4624,3737,"shop"],
["EXOTIK",-1086,238,"shop"],
["Ecomuseo del Caroní",6604,-1019,"culture"],
["Ecuador",7357,-8184,"culture"],
["Edificio 01",-1336,3774,"building"],
["Edificio 02",-1305,3773,"building"],
["Edificio 03",-1273,3786,"building"],
["Edificio 04",-1261,3815,"building"],
["Edificio 04",1362,460,"building"],
["Edificio 06",1482,376,"building"],
["Edificio 07",1407,401,"building"],
["Edificio 1",-5391,4184,"building"],
["Edificio 2",-5444,4252,"building"],
["Edificio Almaguán",1429,-2611,"building"],
["Edificio Aloha",1507,-2261,"building"],
["Edificio Altamira",-477,90,"building"],
["Edificio Amaral",1145,-1848,"building"],
["Edificio Amazonas",1342,-1403,"building"],
["Edificio Angosturita",5060,-5399,"building"],
["Edificio Araguaney",439,167,"building"],
["Edificio Araguaney",1817,-2040,"building"],
["Edificio Armonía",1501,-2029,"building"],
["Edificio Aro",-99,292,"building"],
["Edificio Atlántico",1821,-1901,"building"],
["Edificio Banco Unión",1937,-2347,"building"],
["Edificio Banvenez",1675,-2052,"building"],
["Edificio Batalla",1956,-2109,"building"],
["Edificio Beg",1502,-2135,"building"],
["Edificio Bercema",1404,-2125,"building"],
["Edificio Bicentenario",6188,-6152,"building"],
["Edificio Bucaré",414,182,"building"],
["Edificio Budapest",1566,-1642,"building"],
["Edificio Camino Real",-379,618,"building"],
["Edificio Carmine",1535,-2392,"building"],
["Edificio Caro-Roce",1438,-1514,"building"],
["Edificio Carúpano",1837,-2154,"building"],
["Edificio Centro Los Ríos",1458,-2363,"building"],
["Edificio Chacaíto",1502,1795,"building"],
["Edificio Contini",2043,-2424,"building"],
["Edificio Coronado Plaza",1411,-2482,"building"],
["Edificio Cuyuní",1436,-2034,"building"],
["Edificio Delsur",1574,-2290,"building"],
["Edificio Despoth 15",1938,-2095,"building"],
["Edificio Diana",2287,-2097,"market"],
["Edificio Dimeca",1531,-2313,"building"],
["Edificio Don Regalón",-293,-63,"building"],
["Edificio Edén",1554,-2111,"market"],
["Edificio Efra",1857,-2234,"building"],
["Edificio El Aljibe",-357,-1577,"building"],
["Edificio El Araguaney",-1100,-85,"building"],
["Edificio El Mirador",1347,1527,"market"],
["Edificio El Pilar",1493,-2008,"building"],
["Edificio El Tulipán",-1104,-122,"building"],
["Edificio El Yagual",-2,481,"building"],
["Edificio Eli Alti",48,-202,"building"],
["Edificio Elsa",1559,-1553,"building"],
["Edificio Esege",882,1993,"market"],
["Edificio Evcon",-7206,3161,"building"],
["Edificio Friulli",2097,-1996,"building"],
["Edificio Gaina I",1731,-2363,"building"],
["Edificio Gaina II",1709,-2374,"building"],
["Edificio Galicia",1545,-2354,"building"],
["Edificio General de Seguros",1285,-1356,"building"],
["Edificio Georgina",2010,-2168,"building"],
["Edificio Gina",1783,-1921,"building"],
["Edificio GoodYear",1814,-2106,"building"],
["Edificio Guri",-3498,1585,"building"],
["Edificio I- CVG Alcasa",-8539,3053,"building"],
["Edificio II- CVG Alcasa",-8642,3150,"building"],
["Edificio IPECA",-3386,1799,"market"],
["Edificio Imgeve",1448,-2342,"building"],
["Edificio Jafer",1393,-2080,"building"],
["Edificio K-S",-4536,2161,"market"],
["Edificio La Francia",1425,-2063,"building"],
["Edificio La Meseta",1433,-2321,"building"],
["Edificio La Surtidora",2108,-2181,"building"],
["Edificio Las Garzas",-526,671,"building"],
["Edificio Latimer",5896,-5883,"building"],
["Edificio León",2085,-2135,"building"],
["Edificio Lisboa",1888,-1967,"building"],
["Edificio Los Bancos",-234,254,"building"],
["Edificio Los Galias",-2416,1248,"building"],
["Edificio Maggiolo",1447,-2053,"building"],
["Edificio Majo",-711,159,"building"],
["Edificio Manantial",-582,691,"building"],
["Edificio Mara",1645,-2136,"building"],
["Edificio Marfil",1648,-2407,"building"],
["Edificio Marjo III",-8690,4525,"market"],
["Edificio Mayupa",1433,-1163,"building"],
["Edificio Mediterráneo",-105,232,"building"],
["Edificio Mefri",1469,-2247,"building"],
["Edificio Metropolitano",-365,35,"building"],
["Edificio Mimu",138,208,"building"],
["Edificio Monagas",2061,-2202,"building"],
["Edificio Monterrey",-349,294,"building"],
["Edificio Monvilsa",1929,-2171,"building"],
["Edificio Morimar",1456,-2157,"building"],
["Edificio Nazareth",1511,-1252,"building"],
["Edificio Oasis",-451,644,"building"],
["Edificio Ofimeca",1496,-2233,"building"],
["Edificio Ori",-4492,1980,"market"],
["Edificio Oricagua",1473,-2503,"building"],
["Edificio Padovan",1959,-2001,"building"],
["Edificio Palbor",1470,-2019,"building"],
["Edificio Paris",1532,-1274,"building"],
["Edificio Parupa",1870,-2290,"building"],
["Edificio Piarde",1394,-2229,"building"],
["Edificio Principal",650,-894,"health"],
["Edificio Provincial",26,164,"building"],
["Edificio RG",-657,481,"building"],
["Edificio RG",1041,-1915,"building"],
["Edificio Riviera",1423,-2516,"building"],
["Edificio Río Chico",287,381,"building"],
["Edificio Río Grande",362,355,"building"],
["Edificio Sada",1778,-2272,"building"],
["Edificio Salros",1785,-2007,"building"],
["Edificio San Antonio",1360,-1425,"building"],
["Edificio San Miguel",1903,-2184,"building"],
["Edificio Seguros Caracas",1927,-2199,"building"],
["Edificio Siciliano",1467,-2097,"market"],
["Edificio Silfrani",1522,-2366,"building"],
["Edificio Star",1774,-2244,"building"],
["Edificio Talium",107,157,"building"],
["Edificio Tamanaco",1478,-2038,"building"],
["Edificio Tamanaco",6422,-6193,"building"],
["Edificio Tamanaco I",-341,33,"building"],
["Edificio Tamanaco II",-412,58,"building"],
["Edificio Teorruth",1616,-2079,"building"],
["Edificio Tibidabo",116,218,"building"],
["Edificio Tiuna",1679,-2227,"building"],
["Edificio Tony",1889,-2039,"market"],
["Edificio Trinidad",1669,-2396,"building"],
["Edificio Tucán",1722,-2149,"building"],
["Edificio Turpial",1478,-2274,"building"],
["Edificio Unilord",2666,-1987,"building"],
["Edificio Urimare",1567,-2342,"building"],
["Edificio Urimán I",89,449,"building"],
["Edificio Urimán II",172,419,"building"],
["Edificio Uyapar",1894,-2281,"building"],
["Edificio Weru",1667,-2298,"building"],
["Edificio Yocoima",1686,-2473,"building"],
["Edificio Yuma",1511,-1997,"building"],
["Edificio de Postgrado",230,1924,"school"],
["Edna's Café",1072,-880,"food"],
["Eiffel Jabones",-3135,1513,"building"],
["Eisen Bar",-6800,2585,"food"],
["El Ancla del Buen Sabor",1348,-1187,"food"],
["El Baratón",-3274,2280,"shop"],
["El Bigote del Abuelo",1382,-1459,"food"],
["El Bilouche",-4906,2213,"shop"],
["El Bodegón D' Dumith",1556,-2524,"shop"],
["El Bodegón D' Ibagué",-3733,2556,"shop"],
["El Bodegón D' John",1078,-849,"shop"],
["El Bodegón de Italia, C.A.",-6023,2859,"shop"],
["El Bodegón de Juancho",-7984,4231,"shop"],
["El Bodegón de Julio",-2925,2074,"shop"],
["El Bodegón de Leiva, C.A.",-5522,2497,"shop"],
["El Bodegón de Luis",1547,-1275,"shop"],
["El Bodegón de Miguel",-3121,2224,"shop"],
["El Bodegón de Sebastián",-3260,2276,"shop"],
["El Bodegón del Veguero",7680,-6096,"shop"],
["El Budare Café",-5298,1852,"food"],
["El Caimito",-6722,3311,"district"],
["El Candil Restaurant-Bar",1242,-1504,"food"],
["El Castillo",-817,34,"shop"],
["El Castillo",7336,-8101,"shop"],
["El Churrasco, C.A.",1461,-2155,"food"],
["El Coloso",-3655,2242,"shop"],
["El Fogón de la Familia, C.A.",5608,-6774,"food"],
["El Gran Escape",2452,-1728,"shop"],
["El Gran Paseo",116,308,"shop"],
["El Gran Pollo en Brasas La Llovizna",1450,-1185,"food"],
["El Granjero 171",-2233,1856,"shop"],
["El Guamo",-5737,2346,"district"],
["El Huacal Verdurería",1463,971,"shop"],
["El Llanito",-7477,6375,"district"],
["El Mata Rayo",1465,-2141,"food"],
["El Mayorista",6,-161,"market"],
["El Men",2565,-1827,"shop"],
["El Mereyal",610,5194,"district"],
["El Mirador Grill & Restaurant",2257,1739,"food"],
["El Mundo de La Batería",-2983,1456,"shop"],
["El Pez",1831,1411,"culture"],
["El Pozo de la Felicidad",560,-343,"culture"],
["El Punto Express",-521,16,"shop"],
["El Rayo Mini Lunch",1480,-2131,"food"],
["El Repuesto Universal, C.A.",1807,-2166,"shop"],
["El Rincón de Estilista",-400,204,"shop"],
["El Roble Express",6369,-6246,"food"],
["El Roble Sur",6061,-6310,"district"],
["El Sabor Covero",7006,-5700,"food"],
["El Sazonar Restaurant, C.A.",-2634,1531,"food"],
["El Secreter",2068,-42,"shop"],
["El Tekeñazo",1752,-2341,"food"],
["El Texas",7530,-8155,"food"],
["El Tiamo",-6006,4339,"district"],
["El Trigal",-5380,4172,"food"],
["El Triunfo",-2485,1344,"shop"],
["El Vaquiano",254,1392,"shop"],
["Electrónica Guayana",7368,-8011,"shop"],
["Electrónica IMV",3084,-1766,"shop"],
["Eli Beauty",-2996,1354,"shop"],
["Embajador Hotel",2030,-2198,"hotel"],
["Embolsa",-3548,2202,"shop"],
["Empanadas El Maracucho",-3770,2301,"food"],
["Entrada Supermercado ARA",1369,1654,"market"],
["Equipos Dimaica, C.A.",1833,-1968,"shop"],
["Escapes Castillito, S.R.L.",2632,-1994,"shop"],
["Escuela Antonio de Berrio",7716,-8022,"school"],
["Escuela Armando Reverón",-5701,-3381,"school"],
["Escuela Básica Antonio José Ricaurte",6304,-4478,"school"],
["Escuela Básica Creación UD-146",7055,-3499,"school"],
["Escuela Municipal Simón Rodríguez",3859,-5367,"school"],
["Escuela de Comunicación Social",1940,-41,"school"],
["Escuela de Ingeniería Civil",1966,19,"school"],
["Escuela de Ingeniería Industrial",1916,-104,"school"],
["Escultura de Bosque Verde",10,4488,"culture"],
["Escultura de La Paz",-1823,695,"culture"],
["Estadio Cachamay",3714,-1843,"park"],
["Estadio La Ceiba",6994,-5274,"park"],
["Estatua de Andrés Bello",2133,-220,"culture"],
["Estatua de Manuel Piar",-2534,304,"culture"],
["Estrela",2177,1001,"food"],
["Etapa 2 de Villa Upata",-8198,6458,"district"],
["Etapa 3 de Villa Upata",-8352,6319,"district"],
["Eureka Shop",458,33,"shop"],
["EuroMak",1826,-2045,"shop"],
["Eurofarma",63,206,"health"],
["Exin",-4574,3681,"shop"],
["Exito Minimarket",-2403,1431,"market"],
["Express Mart",-8055,4307,"shop"],
["Express Mart",-5615,4415,"shop"],
["Express Mart",-3769,3305,"shop"],
["Express Mart",284,-2205,"shop"],
["Express Mart Canaima",4455,-5827,"shop"],
["Express Mary, CA.",273,-2222,"food"],
["Exterior",-5301,1875,"civic"],
["Exterior",1618,-2075,"civic"],
["F-1 Sport Bar",-3243,1433,"food"],
["FCR Import",-5252,4116,"shop"],
["FIAmerida",-2346,1468,"shop"],
["FONTUR San Félix",6598,-4429,"building"],
["Fairuz",-5518,4242,"food"],
["Falini, C.A.",-4877,1889,"shop"],
["FarMart",761,-930,"health"],
["Farina",-2687,1362,"building"],
["Farma Economía",1398,-2120,"health"],
["Farma PZO",-401,67,"health"],
["Farmacia 323",-7748,4556,"health"],
["Farmacia Caracas",-2311,1761,"health"],
["Farmacia Carúpano, C.A.",2566,-1962,"health"],
["Farmacia Castillito",2224,-2134,"health"],
["Farmacia Chica Linda",7652,-7987,"health"],
["Farmacia El Centro",7410,-7945,"health"],
["Farmacia Farma 286",-3782,2601,"health"],
["Farmacia Galeana II",773,1093,"health"],
["Farmacia Galeana II",1320,1634,"health"],
["Farmacia La Arboleda",-8029,4310,"health"],
["Farmacia La Churuata",841,1221,"health"],
["Farmacia Lala",-6189,2263,"health"],
["Farmacia Lala",-6011,2870,"health"],
["Farmacia Las Tinajas, C.A.",-10013,6295,"health"],
["Farmacia Los Olivos",1711,1307,"health"],
["Farmacia Manantial",7569,-8139,"health"],
["Farmacia Nazareth, S.R.L.",-3772,2479,"health"],
["Farmacia Puerto Ordaz",1942,-2113,"health"],
["Farmacia Páez",7554,-8158,"health"],
["Farmacia SAAS",-2618,3215,"health"],
["Farmacia SAAS",-2449,1336,"health"],
["Farmacia SAAS",-736,260,"health"],
["Farmacia SAAS",-525,345,"health"],
["Farmacia Vida Salud",6412,-6202,"health"],
["Farmahorro",-6114,3162,"health"],
["Farmahorro",-699,241,"health"],
["Farmahorro",-330,194,"health"],
["Farmahorro",1379,-2088,"health"],
["Farmahorro",6341,-6160,"health"],
["Farmahumana",-1012,451,"health"],
["Farmalivio",-2904,2065,"health"],
["Farmaluna",-3718,2670,"health"],
["Farmapatria",-2692,2620,"health"],
["Farmatodo",-4388,3621,"health"],
["Farmatodo",-1424,403,"health"],
["Farmatodo",-1118,345,"health"],
["Farmatodo",-475,496,"health"],
["Farmatodo",436,-2147,"health"],
["Farmatodo",1364,703,"health"],
["Farmatur",-4667,3701,"health"],
["Farmavida",-5376,4165,"health"],
["Feminin",-306,275,"shop"],
["Feria Las Peonías",-4951,3742,"shop"],
["Feria Siempre Fresco",100,1172,"shop"],
["Feria de Hortalizas",-7719,4554,"shop"],
["Feria de Hortalizas",-2414,1816,"shop"],
["Feria de Hortalizas Centurión",5275,-5356,"shop"],
["Feria de Hortalizas El Buen Vivir",137,1637,"shop"],
["Feria de Hortalizas El Paso Andino",-3315,2721,"shop"],
["Feria de Hortalizas La Andinita",-6185,3210,"shop"],
["Feria de Hortalizas Yireh",-3561,2226,"shop"],
["Feria de las Hortalizas de El Roble",6586,-6408,"shop"],
["Ferre-Agro Perza",2396,-1720,"shop"],
["FerreBloquera Unare",-1546,2295,"shop"],
["FerreOrdaz",-4888,1892,"shop"],
["FerreXpress",-2804,1598,"shop"],
["Ferrehogar El Futuro 2012, C.A.",-2259,1726,"shop"],
["Ferrehogar El Turquito",7469,-8241,"shop"],
["Ferremateriales Churum Merú, S.R.L.",-3352,2125,"shop"],
["Ferreofertas Center, C.A.",2062,-2268,"shop"],
["Ferretería Babaji",-5637,2579,"shop"],
["Ferretería Concorde, C.A.",-3846,2212,"shop"],
["Ferretería El Magnate",-3799,2746,"shop"],
["Ferretería El Samán",-2449,1310,"shop"],
["Ferretería Hierros Unare",-3742,2647,"shop"],
["Ferretería Los Morochos",7450,-8353,"shop"],
["Ferretería Principal",-293,-86,"shop"],
["Ferretería San Judas Tadeo",-3883,2094,"shop"],
["Ferretería San Simón, C.A.",-3789,2666,"shop"],
["Ferretería y Materiales El Gran Cacique, C.A.",-3786,2641,"shop"],
["Ferretería y Materiales Halabi, C.A.",2071,-2263,"shop"],
["Ferretotal",-1699,480,"shop"],
["Fiat Autorinoco, C.A.",-2450,1138,"shop"],
["Filtros del Sur",-4869,1886,"shop"],
["Fiscalía Municipal del Ministerio Público",5503,-5091,"building"],
["Fit & Fit Store",231,-2244,"shop"],
["Fitness Center",966,1114,"building"],
["Floristería E'mina, C.A.",1504,-2126,"shop"],
["Fluye Burger",1420,1720,"food"],
["Food Factory Truck",746,-890,"food"],
["Ford - Automotríz Yocoima, C.A.",-3885,1851,"shop"],
["Foto Luciano",1167,-2240,"shop"],
["Fragoloso",-1523,477,"food"],
["Francisco de Miranda",7494,-7885,"culture"],
["Francisco de Miranda",8375,-4238,"district"],
["Fresco Merengadas",779,-2142,"food"],
["Freshco",212,-2210,"shop"],
["Frigorificos Mundo Mar, C.A.",1967,-2075,"shop"],
["Frigorífico El Salomón",-3425,2295,"shop"],
["Friosa",-4192,1884,"building"],
["Fronteras de Guaiparo",3886,-5126,"district"],
["Fuente",-2835,1939,"culture"],
["Fuente",5568,-5024,"culture"],
["Fuente de Soda",5965,-2026,"food"],
["Fuente de Soda",7813,-5137,"food"],
["Fuentes Jiménez y Asociados, S.C.",1579,-2173,"building"],
["Fuerza Armada Nacional",7116,-8098,"civic"],
["Full Pizza",-4615,3722,"food"],
["Full Pizza",-621,278,"food"],
["Fuller",-1437,402,"shop"],
["Fullmark",-1539,441,"shop"],
["Fundación Academia Deportiva Lala",1007,2783,"school"],
["Fundación BADAN",28,228,"building"],
["Fundación La Barraca",6131,-6682,"civic"],
["Fundación La Salle",5130,-5663,"school"],
["Fundación Lala",-6201,2262,"building"],
["Funeraria La Esperanza",1654,-2416,"shop"],
["G&O Salon",-687,264,"shop"],
["GMA Inmobiliaria",1249,-2626,"building"],
["GROUTEX Productos, C.A.",-8865,4765,"building"],
["GX Audio, C.A.",1486,1806,"shop"],
["Gala",-589,204,"shop"],
["Galerías Las Trinitarias",1432,-2170,"market"],
["Galette",-608,370,"food"],
["Galpón De Transito De La Policia Nacional",4040,-4838,"building"],
["Gameshop",-1473,421,"shop"],
["Gamma Color Guayana",2575,-1956,"shop"],
["Gellatos & Dolci J&M, C.A.",2254,1711,"food"],
["Gigantes Fast Food",-5499,4254,"food"],
["Gina",-1424,456,"market"],
["Gina",1776,-1925,"market"],
["Global Import Vzla",1425,-2167,"shop"],
["GlobalMobilia, C.A.",-8021,4280,"building"],
["Globos Domicilios Puerto Ordaz",-565,261,"shop"],
["Gloss",3066,-1769,"shop"],
["Gobernación",7274,-8163,"building"],
["Golden Gate",-229,161,"food"],
["Gomor Distribuidora",1083,-858,"shop"],
["GoodYear",2058,-1859,"shop"],
["GoodYear - Servi Cauchos Correa",2752,-1947,"shop"],
["GoodYear - Servicauchos Santo Tomé",1796,-2114,"shop"],
["Goodyear - Servi-Partes Moniven, C.A.",5426,-4959,"shop"],
["Graciel",1991,-73,"food"],
["Gradas Sport Bar",2300,1581,"food"],
["Graficshop",1024,-2147,"building"],
["Gran Café 2000",-388,132,"food"],
["Gran Feria de Villa Colombia",1816,-1345,"shop"],
["Gran Furama",1319,-1389,"food"],
["Gran Market, C.A.",-3418,2336,"shop"],
["Gran Salón del Italo",2273,1546,"building"],
["Grandes Inversiones",31,214,"building"],
["GranosManía",238,-2239,"shop"],
["Greka",-4559,3681,"shop"],
["Grupo 17",-2649,797,"building"],
["Grupo Escolar San Félix",7899,-7912,"school"],
["Grupo Lanoli (Cauchos)",-2353,1302,"shop"],
["Grupo Lanoli (Pollos)",-2377,1311,"shop"],
["Grupo Médico Moreno de Mendoza",6775,-5613,"health"],
["Grupo Santa María",-3786,3331,"food"],
["Guaiparito",5238,-5220,"district"],
["Guaiparo",4664,-4741,"district"],
["Guardia Nacional",-3448,2300,"civic"],
["Guardia Nacional de Ventuari",-4185,3322,"civic"],
["Guayana Realty",1268,-1323,"building"],
["Guayana Repuestos 2020, C.A.",-2279,1652,"shop"],
["Guess",-1325,399,"shop"],
["Génesis",1569,-1313,"shop"],
["Génesis",7329,-8110,"shop"],
["Génesis",7466,-8121,"shop"],
["H&B Potabilizadora",-661,505,"shop"],
["Habibi",-38,583,"food"],
["Hamburguesas y perros",7284,-8028,"food"],
["Hasu Sushi",-386,-67,"food"],
["Heladería Bariloche",-310,157,"food"],
["Heladería EFE",-5597,4393,"food"],
["Heladería EFE",-1314,366,"food"],
["Heladería EFE",-977,231,"food"],
["Heladería EFE",-604,256,"food"],
["Heladería EFE",753,1083,"food"],
["Heladería EFE",785,-2126,"food"],
["Helados Cali - Dianca",5530,-5126,"shop"],
["Helados Cali, C.A.",-6922,2578,"building"],
["Helados Doña Maura",6987,-5725,"food"],
["Helati",-445,222,"food"],
["Helitac",-594,368,"health"],
["Helitac",1727,-1482,"health"],
["Hemisferios",-1267,548,"building"],
["Herramientas Ordaz, C.A.",2562,-1915,"shop"],
["Hidrobolívar",-2953,2025,"building"],
["Hidrobolívar",-390,363,"building"],
["Hidrobolívar",6239,-6269,"building"],
["Hidromáticos La Llovizna",6358,-4214,"shop"],
["Hielos La Cascada, C.A.",-8063,4314,"shop"],
["Hipermercado Ahorre Más, C.A.",-3815,2293,"market"],
["Hipermercado Biblos Center Unare, C.A.",-2930,2043,"market"],
["Hipermercado El Roble",6305,-6122,"market"],
["Hipermercado Santo Feliz",5993,-5959,"market"],
["Hobby 2000",-304,133,"shop"],
["Hoganova",1798,-2045,"shop"],
["Hollywood Burger",5906,-4926,"food"],
["Home D'Class",426,-2105,"shop"],
["Homenaje al Periodista",3245,-1705,"culture"],
["Honey",-4619,3728,"shop"],
["Honey",-585,251,"shop"],
["Honey Plus",1061,-1948,"shop"],
["Hospifarma",-5127,2043,"health"],
["Hospifarma",1559,-1975,"health"],
["Hospital Militar de Puerto Ordaz \"Dr. Manuel Siverio Castillo\"",1423,-2804,"health"],
["Hospital Pediátrico Menca de Leoni",4346,-5243,"health"],
["Hospital de Clínicas CECIAMB",-3255,3194,"health"],
["Hospital de Clínicas Caroní",857,1247,"health"],
["Hospital de Ferrominera \"Dr. Américo Babó\"",1321,-2730,"health"],
["Hotel 286",1292,-349,"hotel"],
["Hotel Doral Inn",-3113,1444,"hotel"],
["Hotel Dos Ríos",1287,-1502,"hotel"],
["Hotel El Clavel",-6742,1847,"hotel"],
["Hotel El Gusto",-9465,4827,"hotel"],
["Hotel El Manantial",-8824,5135,"hotel"],
["Hotel El Reposo",3905,-5173,"hotel"],
["Hotel El Águila",7162,-7883,"hotel"],
["Hotel Fenicia",2695,-1966,"hotel"],
["Hotel La Guayana",1694,-2253,"hotel"],
["Hotel La Habana Cuba",1671,-2231,"hotel"],
["Hotel Los Primos",7355,-7907,"hotel"],
["Hotel Milenium",-6524,2038,"hotel"],
["Hotel Mucuchíes",6405,-6116,"hotel"],
["Hotel Olé",1903,-2139,"hotel"],
["Hotel Orinokia Deluxe",2170,-2344,"hotel"],
["Hotel Plaza Merú",-798,113,"hotel"],
["Hotel Rasil",934,-2203,"hotel"],
["Hotel Tepuy",1516,-2067,"hotel"],
["Hotel Venetur Orinoco",4586,-2186,"hotel"],
["Hotel Yolly",7299,-8025,"hotel"],
["Huan Cheng",-284,30,"food"],
["Hyundai - Motores El Roble, C.A.",6732,-6351,"shop"],
["I.U.P. Santiago Mariño",-2416,1246,"school"],
["I.U.P. Santiago Mariño",2063,-2207,"school"],
["I.U.T. Antonio José de Sucre",-4523,1879,"school"],
["I.U.T. Antonio José de Sucre",2104,-2186,"school"],
["I.U.T. Pedro Emilio Coll",1911,-2019,"school"],
["IGVSB",242,68,"building"],
["IMAYA",-104,-87,"shop"],
["INCE - C.F. Diego de Ordaz",6859,-6232,"school"],
["INCE - C.F. José Leonardo Chirinos",6705,-6023,"school"],
["INCE - C.F. Simón Bolívar",6823,-5878,"school"],
["INNOVA Center",-1438,459,"shop"],
["INSAI San Félix",6208,-6073,"building"],
["INTTT",7639,-8044,"building"],
["INVERSIONES LA CARIDAD, CA / UD-335 / SUCURSAL 2",-10082,6115,"building"],
["IPASME",7734,-6250,"building"],
["ISAKI Sushi Bar",287,-2217,"food"],
["ITSERVIS",-73,-126,"shop"],
["ITSERVIS",57,1259,"shop"],
["ITT Corporation, C.A.",-9224,4727,"building"],
["IUTIRLA Puerto Ordaz",185,-2250,"school"],
["IUTIRLA San Félix",5601,-5232,"school"],
["IVECO",5848,-5808,"shop"],
["IVSS",1041,-1914,"building"],
["IVSS Ambulatorio Dr. Renato Valera Aguirre",1196,1296,"health"],
["IVSS Centro Médico Dr. Roberto Lozano Villegas",6420,-4457,"health"],
["IVSS Hospital Dr. Raúl Leoni de Guaiparo",4368,-5149,"health"],
["IVSS Hospital Uyapar",-667,1267,"health"],
["Iberia, C.A.",2073,-2130,"shop"],
["Iberoseguros",-1598,690,"building"],
["Ice Cream Factory",-619,241,"food"],
["Ideal",-2249,1862,"food"],
["Iglesia \"Casa De Dios Puerta Del Cielo\"",3503,-5117,"civic"],
["Iglesia \"Pozo De Jacob\"",3468,-5290,"civic"],
["Iglesia Amor y Paz IV",3382,-5279,"civic"],
["Iglesia Apostólica Congregación Cristiana Misionera",-2798,3003,"civic"],
["Iglesia Bíblica Libertad",-7713,4494,"civic"],
["Iglesia Casa Del Espíritu Santo",4071,-4891,"civic"],
["Iglesia Cristiana \"Alas de Liberación\"",-5178,4018,"civic"],
["Iglesia Cristiana Casa de Dios",-4949,1940,"civic"],
["Iglesia Cristo Está a la Puerta",6051,-6686,"civic"],
["Iglesia Evangélica Bautista \"El Rapto\"",5371,-4552,"civic"],
["Iglesia Fuente de Vida",-3392,2817,"civic"],
["Iglesia María Auxiliadora",5865,-4783,"civic"],
["Iglesia Misionera de Jesucristo: Fe, Poder y Sanidad",5303,-5368,"civic"],
["Iglesia Misión Internacional Sinaí",4923,-5265,"civic"],
["Iglesia Pentecostal Amor y Paz",3935,-5022,"civic"],
["Iglesia San Charbel",-251,-1898,"civic"],
["Iglesia de Jesucristo de los Santos de los Últimos Días",-2633,2592,"civic"],
["Iglesia de Jesucristo de los Santos de los Últimos Días",8256,-7387,"civic"],
["Iglesia ¨Fuego En El Altar¨",3862,-4985,"civic"],
["Il Pastelo",5524,-5098,"food"],
["Ilumecca",-2811,1599,"shop"],
["Import Shop Venezuela",-635,304,"shop"],
["Importadora Ramos, C.A.",4551,-5866,"shop"],
["Indalo Asesores",-5000,1954,"building"],
["Industria Pastelera La Pradera, C.A.",-7769,4531,"food"],
["Industrias del Trigo",-6872,1970,"shop"],
["Infocentro",4722,-3783,"school"],
["Inmobiliaria Auyantepuy",-4999,1941,"building"],
["Inmobiliaria Negocios Globales, C.A.",-404,330,"building"],
["Inmobipiña",-276,-11,"building"],
["Inspiration Pzo",-376,133,"shop"],
["Instituto Cardiovascular de Guayana",-3276,3189,"health"],
["Instituto Categórico San Marcos",5443,-4987,"school"],
["Instituto Clínico Infantil e Integral",6658,-6327,"health"],
["Instituto Clínico Unare",-3578,2397,"health"],
["Instituto Nacional de Transporte Terrestre (INTT)",4628,-5578,"building"],
["Invasión \"Villa Venezuela\"",355,-2121,"district"],
["Invasión Villas del Caroní",-2133,2343,"district"],
["Inversiones Arte Café",-415,184,"food"],
["Inversiones Bululu",-4161,3317,"food"],
["Inversiones Castro",162,105,"building"],
["Inversiones Don Román",-2299,1842,"shop"],
["Inversiones El Panino",-5504,4282,"food"],
["Inversiones El Verdugo 2018",-459,98,"shop"],
["Inversiones Elvysmar R&E",-3839,3348,"shop"],
["Inversiones La Gran Familia, C.A.",-3096,2277,"market"],
["Inversiones Los Maracuchos",6388,-6192,"food"],
["Inversiones Mc Hierros, C.A.",-3732,2589,"shop"],
["Inversiones Merca Rápido, C.A.",1397,-1143,"shop"],
["Inversiones Panita Wil Blanco, F.P.",-3077,2053,"food"],
["Inversiones Selma Star",-2267,1673,"shop"],
["Inversiones Tepuy",-3845,3297,"shop"],
["Inversiones Tío Santos Pollos F.P.",-4798,3840,"shop"],
["Inversiones y Repuestos MLA, C.A.",-7688,4692,"shop"],
["Iron Steel de Guayana, C.A.",-6815,2808,"building"],
["Itservis Los Olivos",2116,1312,"shop"],
["JColor",1382,-1274,"shop"],
["JJ Suministros, C.A.",-7387,3345,"shop"],
["JJ Suministros, C.A.",-2245,1381,"shop"],
["JL Camejo Asesores de Seguros",-397,343,"building"],
["JUMP",-1331,373,"shop"],
["Jai Alai",1333,-1405,"food"],
["Jardines del Orinoco",6264,-6237,"building"],
["Jc Style Shop",-645,154,"shop"],
["Jc Style Shop",-595,265,"shop"],
["Jean Franco Carnicería",-7835,4842,"shop"],
["Jean Franco Carnicería",-3230,2590,"shop"],
["Juancho's Grill",-8068,4319,"food"],
["Junta Parroquial de Unare",-3323,2315,"building"],
["Junta Parroquial de Universidad",799,913,"building"],
["KEOPS",-3052,1401,"shop"],
["Kai Pool & Bar",-5158,2179,"food"],
["Kakao",246,-2235,"food"],
["Kakao",779,1621,"food"],
["Kampai",1973,-58,"food"],
["Kanaima Express",681,1258,"shop"],
["Karol's Cosmetics",-3663,2245,"shop"],
["Kia Motors",-3799,1828,"shop"],
["Kika's",7540,-8179,"shop"],
["Kiki's PC, C.A.",5463,-5031,"shop"],
["King Kebab",-1759,3391,"food"],
["Kioto",-1391,451,"shop"],
["Kiwi",1539,-1268,"shop"],
["Klandestino Restobar",-328,301,"food"],
["Kninos&Felinos",270,-2174,"shop"],
["Kodak Express",-1477,444,"shop"],
["Komakai Sushi Lounge",1237,-1322,"food"],
["Kopas Restaurant, C.A.",2057,-1951,"food"],
["Kopella",-614,221,"shop"],
["Kosaki",-518,221,"food"],
["Krosty Burger",38,203,"food"],
["Krön",-1489,397,"shop"],
["L'Studios",1152,-1848,"shop"],
["L'Suite",-2680,3220,"shop"],
["L'ancora",-1279,402,"food"],
["LOLA Hands Spa",-1132,319,"shop"],
["La Boca",3174,-6169,"district"],
["La Bodega",-144,197,"food"],
["La Bodega de Trino",1562,1066,"shop"],
["La Boutique del Mar",1533,-2399,"food"],
["La Boutique del Paladar",-7972,4222,"shop"],
["La Cabaña Steak House",-423,480,"food"],
["La Cabaña Steak House Grill",-5494,4258,"food"],
["La Cantina Café",1256,-1305,"food"],
["La Caribeña Bodegón",-145,314,"market"],
["La Caribeña Bodegón",431,-2042,"market"],
["La Casa Hotel Boutique",800,-1099,"hotel"],
["La Casa de Chocolate",504,-330,"food"],
["La Casa de La Caña",-7405,3627,"shop"],
["La Casa de La Caña",-5604,4400,"shop"],
["La Casa de La Caña",-3787,2244,"shop"],
["La Casa de La Caña",757,-1015,"shop"],
["La Casa de La Caña",1472,1768,"shop"],
["La Casa del Pollo",-3200,3094,"shop"],
["La Casa del Repuesto Castillito, C.A.",2922,-1841,"shop"],
["La Casa del Tren Delantero y Rodamientos",1972,-1915,"shop"],
["La Casona de La Carne",6470,-6598,"food"],
["La Cornisa",1494,-682,"district"],
["La Cosecha",465,61,"shop"],
["La Cosecha",785,1609,"shop"],
["La Cruz del Papa",926,-132,"culture"],
["La Despensa de Petra",1892,-1176,"shop"],
["La Esperancita",1750,2088,"district"],
["La Esperanza",7966,-8376,"district"],
["La Esquina de Luis Miguel, C.A.",6602,-3988,"shop"],
["La Excelencia, Panadería y Pastelería, C.A.",-2288,1601,"food"],
["La Feria de Las Alarmas",2587,-1952,"shop"],
["La Fiesta de Las Hortalizas",-9442,5538,"shop"],
["La Fiesta de las Carnes",-2900,1510,"shop"],
["La Fuerte, C.A.",2455,-2020,"shop"],
["La Gran Avenida",-3854,2189,"food"],
["La Granola",-469,101,"shop"],
["La Hojaldrina",-3220,3239,"food"],
["La Iglesia de Jesucristo de los Santos de los Últimos Días",-6315,3177,"civic"],
["La Iglesia de Jesucristo de los Santos de los Últimos Días",1274,-1778,"civic"],
["La Iglesia de Jesucristo de los Santos de los Últimos Días",1401,1794,"civic"],
["La Iglesia de Jesucristo de los Santos de los Últimos Días",5700,-6658,"civic"],
["La Izabella",-5629,2569,"shop"],
["La Izabella",765,-924,"shop"],
["La Laguna",3731,-4517,"district"],
["La Laja",5698,-7496,"district"],
["La Llovizna (La 45)",6423,-3997,"district"],
["La Maloca",2135,-247,"food"],
["La Marquesa Deli",1531,-1259,"food"],
["La Nueva Venezuela",-3734,2627,"shop"],
["La Paletería",-1287,556,"food"],
["La Paletería",-1043,273,"food"],
["La Paletería",-393,172,"food"],
["La Paletería",776,-950,"food"],
["La Parada Market",1419,-2111,"shop"],
["La Paz es la Sabiduría",808,-954,"culture"],
["La Pequeña Beirut",-492,451,"food"],
["La Piazza",-382,331,"food"],
["La Playita Restaurant",2284,2063,"food"],
["La Porcelana",-2343,1017,"shop"],
["La Porteña",7346,-8122,"market"],
["La Posada Turística de Anita, C.A.",-6809,1919,"hotel"],
["La Posada de Chiquito Tasca",1542,-2349,"food"],
["La Posada de Daniel",-4139,3159,"hotel"],
["La Querencia",532,474,"district"],
["La Quinta Resto Bar",-7722,3992,"food"],
["La Receta, C.A.",-4744,2141,"shop"],
["La Scala Restaurant",-3205,1431,"food"],
["La Taberna Tex-Mex",-5528,4250,"food"],
["La Tarjeta, C.A.",2082,-2126,"shop"],
["La Tienda del Pintor",-3844,2088,"shop"],
["La Tienda del Pintor",1242,-1286,"shop"],
["La Tienda del Pintor",5464,-5154,"shop"],
["La Tóxica Burger",2016,-1211,"food"],
["La Unidad",8489,-7747,"district"],
["La Villa de Don Polo, C.A.",1534,-1262,"shop"],
["La Viuda",5193,-3683,"district"],
["Lacourt Inmuebles, C.A.",805,1628,"building"],
["Lagar's Restobar",808,-975,"food"],
["Las Malvinas",7622,-4109,"district"],
["Las Parcelas del Roble",6022,-6964,"district"],
["Las Peonías",-5013,3454,"district"],
["Las Terrazas Deli",-5438,4244,"food"],
["Las Villas Delicateses",1329,1650,"food"],
["Laser Airlines",-3231,1020,"shop"],
["Ledezma Asesores",463,52,"building"],
["Letras de \"Ciudad Guayana\"",7774,-5267,"culture"],
["Letras de \"UDO\"",6523,-4682,"culture"],
["Leña & Carbón",-2678,3228,"food"],
["Leña & Carbón",113,-189,"food"],
["Libras Grill",-4604,3737,"food"],
["Librería DISPACA Centro",1470,-2105,"shop"],
["Librería Guarapiche Centro, C.A.",1073,-864,"shop"],
["Librería La Estrella",7507,-8191,"shop"],
["Librería La Estrella",7522,-8144,"shop"],
["Librería Miskya",749,1118,"shop"],
["Librería Sant Jordi",-4671,3726,"shop"],
["Librería y Papelería Casa Hundi, C.A.",-2265,1703,"shop"],
["Librería y Papelería Don Papeles",765,1625,"shop"],
["Librería y Papelería El Compás",-3736,2576,"shop"],
["Librería y Papelería Guarapiche",-2314,1527,"shop"],
["Librería y Papelería Tricolor, C.A.",1328,-2164,"shop"],
["Librerías Latina",-1401,403,"shop"],
["Librerías Latina",-83,-123,"shop"],
["Librerías Latina",771,-913,"shop"],
["Librerías Latina",1440,-2121,"shop"],
["Librerías Paulinas",1857,-2074,"shop"],
["Liceo E.T.C. Bicentenario",5961,-5347,"school"],
["Liceo Los Olivos",1258,964,"school"],
["Liceo Nacional Fronteras de Guaiparo",3690,-5441,"school"],
["Liceo Nacional José Gabriel Machado",7219,-5953,"school"],
["Liceo Unare III",-2049,1864,"school"],
["Licofes, S.R.L.",2518,-1697,"shop"],
["Licoreria Delicateses Caujaro",-5938,3185,"shop"],
["Licorería Cruz María, C.A.",2061,-1968,"shop"],
["Licorería El Cruce, C.A.",5362,-4916,"shop"],
["Licorería El Roble, F.P.",6148,-6738,"shop"],
["Licorería La Cuebita",7478,-7943,"shop"],
["Licorería La Gran Señora",1167,-798,"shop"],
["Licorería La Jarra",-4766,2530,"shop"],
["Licorería La Margariteña, F.P.",7102,-5524,"shop"],
["Licorería La Mina, C.A.",7658,-5383,"shop"],
["Licorería La Piña",-4998,1972,"shop"],
["Licorería Los Leiva, C.A.",7089,-5989,"shop"],
["Licorería Los Olivos, S.R.L.",1746,1216,"shop"],
["Licorería Ney Park",-3713,2439,"shop"],
["Licorería Plaza Miranda",7526,-7825,"shop"],
["Licorería Trébol, C.A",2643,-1990,"shop"],
["Licorería Unión, F.P.",5458,-5144,"shop"],
["Licorería y Festejos Calipso",2872,-1866,"shop"],
["Licorey 28, C.A.",1965,-2137,"shop"],
["Linch Express",-1726,3390,"shop"],
["Linch Foodtruck",-1730,3393,"food"],
["Liquor Sport",-8026,4276,"shop"],
["Lloyd Sudamericano, C.A.",1488,-2211,"building"],
["Locatel",-289,172,"health"],
["Locomotora de Ferrominera",7882,-5154,"culture"],
["Loft 200",-471,-2986,"building"],
["Loft 202",590,-1498,"building"],
["Loja Carote",2418,-2034,"shop"],
["Loja Carotes 2",2242,-2178,"shop"],
["Loma Linda Country Club",-6331,3711,"district"],
["Lomas de Santa Rosa",-3380,3983,"district"],
["Lomito Express",-2533,1362,"shop"],
["Lonchería La Revancha",4952,-4555,"food"],
["Lonchería Monyca",1843,1356,"food"],
["Los Alacranes",8621,-5872,"district"],
["Los Arenales",4510,-3684,"district"],
["Los Enchufados Fast Food",350,-1402,"food"],
["Los Mangos",1057,653,"district"],
["Los Olivos",1745,1229,"district"],
["Los Peregrinos",1658,-1786,"district"],
["Los Rosales",-3447,3436,"district"],
["Los Sabanales",5430,-4356,"district"],
["Los Saltos",1514,-162,"district"],
["Los Símbolos",5502,-6585,"district"],
["Loterias",665,3074,"shop"],
["Louvre Pâtisserie",223,-2235,"food"],
["Lubricantes & Accesorios Florida",-2589,1558,"shop"],
["Lusitanos Sport Bar",771,-2140,"food"],
["Luu Studio",1104,-842,"shop"],
["Luxury",-551,241,"shop"],
["M&L Group",1391,-1267,"building"],
["M&R Inversiones y Desarrollos",1621,-2152,"building"],
["MARSAL",-6894,1991,"shop"],
["MERCAPAN, S.A.",-7081,2671,"building"],
["MKG Suministros, C.A",-318,265,"shop"],
["MOBY",-1409,453,"shop"],
["MP Inmuebles",1114,-835,"building"],
["MSM",1411,-2276,"shop"],
["Macagua",7862,166,"district"],
["Macizzo Market",-3779,3306,"market"],
["Macizzo Market",-1748,3362,"shop"],
["Macquia",-2892,2014,"shop"],
["Macroliquores, C.A.",-4446,1969,"building"],
["Mademoiselle",-640,293,"shop"],
["Maderama",1153,-2246,"shop"],
["Mail Boxes Etc.",-306,261,"shop"],
["Malteadas La Original",-612,242,"food"],
["Manda Pan",8416,-7402,"food"],
["Mandala Gastro Bar",448,10,"food"],
["Mandy Motor's, C.A.",2887,-1869,"shop"],
["Manoa",7300,-5909,"district"],
["Manos Criollas",942,1728,"food"],
["Manuel Cedeño",4763,-6139,"district"],
["Mara Inn Hotel",-3223,1442,"hotel"],
["Marco Tulio He. 4:12",-1147,317,"shop"],
["Marco Tulio He. 4:12",767,-951,"shop"],
["Mario Bros",-1745,3377,"food"],
["Maritza Suites",-134,-1991,"building"],
["Maritza Suites III",-332,-1631,"building"],
["Market VIP AltaVista",-127,-100,"market"],
["Marquetería Sala de Arte",-355,302,"shop"],
["Marvel Market",80,-115,"shop"],
["Mary Bohórquez",-506,56,"health"],
["María Jardín",-1453,2323,"district"],
["Masfrio Guayana",-3818,2858,"shop"],
["Massa Mercado",-7818,4827,"market"],
["Materiales Caroní, C.A.",5604,-5436,"shop"],
["Materiales El Primo, C.A.",-3734,2613,"shop"],
["Materiales Gran Sabana, C.A.",-9808,6081,"shop"],
["Materiales Ikabarú",-7920,4175,"shop"],
["Materiales La Esquina Caliente",-3733,2449,"shop"],
["Materiales Mochima",-3232,1603,"shop"],
["Materiales Puerto Ordaz",-3121,1568,"shop"],
["Materiales Tapiordaz, C.A.",2058,-2068,"shop"],
["Materiales de Construcción La Mina, C.A.",-3743,2668,"shop"],
["Maute Steak House",-1542,2339,"food"],
["Maute Steak House",-1541,2334,"food"],
["Mawida's",1923,-68,"food"],
["Max Krusty",-1750,3404,"food"],
["Maxi Donas",-994,233,"food"],
["Maxi Donas",1250,847,"food"],
["Maxiconsumo",-6081,3123,"shop"],
["Mañana Company",-570,281,"shop"],
["Mc Churry",-5509,4247,"food"],
["McDonald's",-7072,3956,"food"],
["McDonald's",-3955,1953,"food"],
["McDonald's",-1254,366,"food"],
["McDonald's",-472,340,"food"],
["McDonald's Helados",-4630,3745,"food"],
["McDonald's Helados",-1479,410,"food"],
["McDonald's Helados",-777,30,"food"],
["Medicatura",3056,-1326,"health"],
["Medición y Tecnología, C.A. (MEDYTEC)",-8802,4633,"building"],
["Megamercado El Progreso, C.A.",5564,-4667,"market"],
["Mercadito de Buhoneros",1351,-2243,"market"],
["Mercado Campesino de La 45",6069,-4520,"market"],
["Mercado Municipal de San Félix",7439,-8467,"market"],
["Mercado de Puerto Ordaz",1485,-2461,"market"],
["Mercado de Unare",-3018,2274,"market"],
["Mercal",5815,-5764,"shop"],
["Mercal",6859,-7890,"shop"],
["Mercantil",-5012,2202,"civic"],
["Mercantil",-1188,330,"civic"],
["Mercantil",1127,-2084,"civic"],
["Mercantil",1476,-2506,"civic"],
["Mercantil",7653,-7909,"civic"],
["Mercatino Bodegón",1312,1615,"shop"],
["Merka Ofertas",-2939,2017,"shop"],
["Merkacenter",-75,284,"shop"],
["Merú-Q, C.A.",-6956,2349,"shop"],
["Mexicanito",-1296,405,"food"],
["Mezquita Addawa",7172,-7120,"civic"],
["Mezquita Al Julafá Arrachidín",5905,-5408,"civic"],
["Mezquita de Yarayara",-5224,4641,"civic"],
["Miami Import PZO",-560,227,"shop"],
["Millán",-6033,2878,"building"],
["Minerven",-2516,1260,"building"],
["Mini Cake Gift",-1029,266,"shop"],
["Mini Fincas",14,4350,"district"],
["Mini Market Bodegon RYGYN",-6026,3243,"market"],
["Mini Market Laladera",-6032,3248,"market"],
["Mini Market Machico",-3254,3248,"shop"],
["Mini Market RRondón",-5375,4534,"shop"],
["Mini-Lunch El Pilón",1270,-2244,"food"],
["MiniMarket Puerto Ordaz 2070, C.A.",1768,1150,"shop"],
["Minimarket Don Andrés",2014,-76,"shop"],
["Minimarket Express El Patrón",353,762,"shop"],
["Ministerio Alas de Liberación",-5006,4110,"civic"],
["Ministerio Cristiano RenovaSión",1187,-2221,"civic"],
["Ministerio Público",1378,-2059,"building"],
["Mitsubishi Roraima Motors, C.A.",-2389,1190,"shop"],
["Molino de la Navidad",502,-494,"culture"],
["Monumento a Carbonorca",258,320,"culture"],
["Monumento a la Familia",1106,13,"culture"],
["Monumento al Mariscal Antonio José de Sucre",253,1837,"culture"],
["Monumento de ALCASA",7944,-5171,"culture"],
["Monumento de ALUNASA",7894,-5201,"culture"],
["Monumento de BAUXIVEN",7967,-5169,"culture"],
["Monumento de Carbonorca",7955,-5269,"culture"],
["Monumento de EDELCA",7155,-1582,"culture"],
["Monumento de Edelca",2700,1134,"culture"],
["Monumento de Ferrominera",7929,-5249,"culture"],
["Monumento de Las Grapas",-186,271,"culture"],
["Monumento de MINERVEN",7928,-5277,"culture"],
["Monumento de Rotary",1114,-1296,"culture"],
["Monumento de TECMIN",7947,-5192,"culture"],
["Monumento de VENALUM",7911,-5178,"culture"],
["Monumento de la Primera Piedra",7814,-5219,"culture"],
["Monumento de las Empresas",-833,337,"culture"],
["Moreno de Mendoza",6289,-5665,"district"],
["Motel Los Cedros",-7245,2449,"hotel"],
["Motel Los Pinos",-7121,2326,"hotel"],
["Motel Los Robles",-10085,6374,"hotel"],
["Motel Matanzas",-6326,772,"hotel"],
["Movilnet",-4610,3745,"shop"],
["Movilnet",-1240,342,"shop"],
["Movilnet",-590,235,"shop"],
["Movilnet",-255,152,"shop"],
["Movilnet",-47,170,"shop"],
["Movilnet",7406,-8051,"shop"],
["Movilnet",7542,-8037,"shop"],
["Movistar",-4581,3688,"shop"],
["Movistar",-1504,396,"shop"],
["Movistar",-1323,369,"shop"],
["Movistar",-1122,328,"shop"],
["Movistar",-782,10,"shop"],
["Movistar",-653,284,"shop"],
["Movistar",-430,199,"shop"],
["Movistar",-336,172,"shop"],
["Movistar",-290,129,"shop"],
["Movistar",-238,133,"shop"],
["Movistar",-119,-75,"shop"],
["Movistar",11,-144,"shop"],
["Movistar",208,-157,"shop"],
["Movistar",560,-1217,"shop"],
["Movistar",7327,-7995,"shop"],
["Movistar",7389,-8072,"shop"],
["Mozzarella Gourmet",-1767,3382,"food"],
["Mr. Danna Bakery Express",-5590,4384,"shop"],
["Mr. Pirata Burger",1224,-2232,"food"],
["Mr. Sugar",-1032,276,"shop"],
["Mueblería El Sol",7609,-8083,"shop"],
["Muebles San Cristóbal, C.A.",-3348,1655,"shop"],
["MultiCarnes RV, C.A.",1440,-2035,"shop"],
["Multiplásticos Guayana, C.A.",-3660,2418,"shop"],
["Multiservicio y Repuestos Profesional, C.A.",2556,-1974,"shop"],
["Multiservicios Andry Hernández",-6008,3223,"shop"],
["Multiservicios Antonio Andrade, C.A.",2835,-1892,"shop"],
["Multiservicios Austral Express, C.A.",5808,-4997,"shop"],
["Multiservicios Burbuja",1971,-2152,"shop"],
["Multiservicios El Socio Rondón, C.A.",6352,-6143,"shop"],
["Multiservicios Leko, C.A.",5162,-5025,"shop"],
["Multiservicios Roraima, C.A.",2004,-2064,"building"],
["Multisevicios La Huella",-7520,5722,"shop"],
["Mundo Correa, C.A.",-3771,2532,"shop"],
["Mundo Electric II, C.A.",3051,-1796,"shop"],
["Mundo Sonrisa",-512,1150,"building"],
["Municipio Escolar Caroní 001",6191,-5663,"building"],
["Mural Calle Ciega",2392,1252,"culture"],
["Mural de la Cámara de Empresarios de Caroní",887,-983,"culture"],
["Musiguayana",-350,192,"shop"],
["Módulo Administración UNEG Atlántico",-694,2662,"school"],
["Módulo Cubo Rojo",-4409,1736,"health"],
["Módulo Informática UNEG Atl{antico",-607,2598,"school"],
["Módulo Policial de Villa Asia",325,1443,"civic"],
["Módulo de Cambalache",-5734,-3436,"health"],
["Módulo de El Roble",6529,-6350,"health"],
["Módulo de La 45",6777,-4165,"health"],
["NY&Co",-1339,406,"shop"],
["Nacional de Crédito",-3005,1536,"civic"],
["Nacional de Crédito",-806,-395,"civic"],
["Nacional de Crédito",1387,-1246,"civic"],
["Naiot",1351,-2150,"shop"],
["Nana's",-1258,346,"food"],
["Nana's Express",-954,209,"food"],
["Nanologic",-4817,2267,"shop"],
["Narkys Tiapa Realtors",104,213,"building"],
["Narutal H2O",-3881,2098,"shop"],
["Naturalia",1714,-1468,"shop"],
["Naturista Oro Verde",-3570,2209,"shop"],
["Neumáticos Castillito, C.A.",2623,-1998,"shop"],
["Neumáticos Kavac, C.A.",4498,-5853,"shop"],
["Nexcell",-542,261,"shop"],
["NexxusPOS",1233,-1271,"shop"],
["Nintenshop Center",-4618,3748,"shop"],
["Nisi Librería y Papelería",1324,1652,"shop"],
["Nissan - Palmera Motors, C.A.",-1581,983,"shop"],
["Norte Aeropuerto",-3617,-147,"district"],
["Notaría Pública Tercera de San Félix",6427,-6183,"building"],
["Nueva Aurora",-1334,2378,"district"],
["Nueva Prensa de Guayana",-665,490,"building"],
["Nuevo Hogar",-393,161,"shop"],
["Nur Palace Restaurante",748,-1011,"food"],
["Náutica Cobarca",2088,-2001,"shop"],
["O'clock Bar",-3208,1420,"food"],
["OSKAY Mini Market",119,1305,"shop"],
["Occidental de Descuento",-8429,2662,"civic"],
["Occidental de Descuento",-4597,2115,"civic"],
["Occidental de Descuento",-1084,298,"civic"],
["Occidental de Descuento",309,-183,"civic"],
["Occidental de Descuento",1931,-2343,"civic"],
["Occidental de Descuento",7586,-7939,"civic"],
["Ofimuebles",-3411,1676,"shop"],
["Ofrenda a los Niños",2347,1017,"culture"],
["Oleoindustrial Guayana, C.A.",-7685,2796,"building"],
["Oporto's",-576,532,"food"],
["OptiCabuka",-689,293,"shop"],
["OptiCabuka",-408,171,"shop"],
["OptiVisual",1278,878,"shop"],
["Optiglass",-1476,398,"shop"],
["Optivista",-781,3,"shop"],
["Oriental de Salud Integral Bolívar, C.A.",1932,-2069,"health"],
["Orion Computer I",-449,95,"shop"],
["Ouro Cars",-7528,2788,"building"],
["Outdoors",-1488,486,"shop"],
["Ovejero",-959,223,"shop"],
["Ovejita",-1091,312,"shop"],
["Ovejita",-365,182,"shop"],
["PDVSA Petrourica",-2232,1178,"building"],
["PIN Roses",-1060,259,"shop"],
["PREMED",-332,41,"health"],
["Pablopapeles",-320,168,"shop"],
["Palacio de Justicia",653,-11,"civic"],
["Palestina Import, C.A.",117,185,"shop"],
["Palua",4826,-7018,"district"],
["Panadería Ada",-3782,2469,"food"],
["Panadería Artesanal",280,1398,"food"],
["Panadería Brasil",7767,-7831,"food"],
["Panadería Carmel",84,239,"food"],
["Panadería D&D, C.A.",7167,-5902,"food"],
["Panadería Hidalgo, S.A.",5268,-6248,"food"],
["Panadería La Esmeralda",-6002,2864,"food"],
["Panadería La Flor del Trigo, C.A.",-3054,2075,"food"],
["Panadería La Revancha, S.A.",4864,-4435,"food"],
["Panadería Las Villas II",773,1112,"food"],
["Panadería Los Sabanales, C.A.",5630,-4633,"food"],
["Panadería Lusitano's Café, C.A.",6685,-5579,"food"],
["Panadería Mediterráneo",-126,236,"food"],
["Panadería Pan de Oro",1314,766,"food"],
["Panadería Salto Ángel",53,-166,"food"],
["Panadería Santa María",239,260,"food"],
["Panadería Suprema",-2308,1815,"food"],
["Panadería Universal Bakery, C.A.",-3622,2408,"food"],
["Panadería Villa Alianza",1097,-860,"food"],
["Panadería Vírgen de Fátima",8296,-4670,"food"],
["Panadería y Pastelería Mundo Pan",-3703,2436,"food"],
["Pandock de Guayana, C.A.",1985,-2064,"building"],
["Panificadora Oro Pan",-338,43,"food"],
["Panka Express",-2866,1459,"shop"],
["Papa Brava",7651,-8067,"food"],
["Papa John's",-5580,4390,"food"],
["Papa John's",-3788,3322,"food"],
["Papa John's",-1526,417,"food"],
["Papa John's",-557,526,"food"],
["Papa John's",442,-3,"food"],
["Papalí",803,1234,"food"],
["Papelería Blagni, C.A.",6423,-6207,"shop"],
["Paperstina",-3239,3231,"shop"],
["Parada Inteligente",-4592,3719,"shop"],
["Parada Inteligente",-1515,437,"shop"],
["Parada Inteligente",-1101,285,"shop"],
["Parada Inteligente",-705,292,"shop"],
["Parada Inteligente",-319,148,"shop"],
["Paraitepuy",-7122,4429,"district"],
["Parcelamiento Altamira",1334,-3082,"district"],
["Parcelamiento Campo C",-718,-2204,"district"],
["Parcelamiento Dr. Otto Ribero Suárez",686,-460,"district"],
["Parcelamiento Industrial Piacoa",-3002,-3745,"district"],
["Parcelamiento Juan Pablo II",918,-109,"district"],
["Parcelamiento Karuay",-2995,1871,"district"],
["Parcelamiento La Ceiba",7146,-4932,"district"],
["Parcelamiento La Grulla",967,-3702,"district"],
["Parcelamiento La Hermandad",2523,-2189,"district"],
["Parcelamiento La Piña",-4792,2012,"district"],
["Parcelamiento Polideportivo",3875,-2182,"district"],
["Parcelamiento Rosas del Paraíso",8273,-6144,"district"],
["Parcelamiento Salto Para",-644,1987,"district"],
["Parcelamiento Salto Ángel",-1005,1370,"district"],
["Parcelamiento Terrazas de El Rinconcito",8210,-6501,"district"],
["Parmalat - Distribuidora La Llovizna",-7426,2928,"building"],
["Parque Bicentenario (Los Mangos)",6138,-5981,"park"],
["Parque Cachamay",3141,-1082,"park"],
["Parque Cachamay",3627,-1429,"park"],
["Parque Comercial Amazonia",-2986,1315,"market"],
["Parque Deportivo Recreativo \"Curagua\"",-5385,2823,"park"],
["Parque El Araguaney",6865,-5746,"park"],
["Parque El Campito",2324,1293,"park"],
["Parque Habitania",-895,502,"building"],
["Parque Jardín Los Granados",-393,-1537,"building"],
["Parque La Arboelda",-4214,3296,"park"],
["Parque La Floresta",447,-2947,"park"],
["Parque La Fundación",7861,-5154,"park"],
["Parque La Llovizna",6147,-1930,"park"],
["Parque Las Garcitas",-4216,3761,"park"],
["Parque Los Aceites",973,-2505,"park"],
["Parque Los Mangos",1072,675,"park"],
["Parque Peatonal Las Américas",1577,-1866,"park"],
["Parque Residencial Florida Palace",1341,-1741,"building"],
["Parque San Miguel",2199,939,"park"],
["Parque del Sector B",-4921,4061,"park"],
["Parroquia Catedral San Juan Pablo II",869,-72,"civic"],
["Parroquia Corpus Christi",-9618,6448,"civic"],
["Parroquia Don Bosco",6677,-3582,"civic"],
["Parroquia Jesús Nazareno",208,-1462,"civic"],
["Parroquia Jesús Resucitado",4708,-4629,"civic"],
["Parroquia La Santa Cruz",8286,-7651,"civic"],
["Parroquia Nuestra Señora de Coromoto",1793,1315,"civic"],
["Parroquia Nuestra Señora de Fátima",1069,-2329,"civic"],
["Parroquia Nuestra Señora de Guadalupe",414,1437,"civic"],
["Parroquia Nuestra Señora de la Salud",-7372,4604,"civic"],
["Parroquia Nuestra Señora del Valle",2374,-1595,"civic"],
["Parroquia Sagrada Familia",-4260,2385,"civic"],
["Parroquia San Buenaventura",6444,-6379,"civic"],
["Parroquia San Francisco de Asís",8645,-6129,"civic"],
["Parroquia San Onofre",-896,3988,"civic"],
["Parroquia San Pedro y San Pablo",-5698,2134,"civic"],
["Parroquia Santa Rosa Mística",-5908,4122,"civic"],
["Parroquia Santa Teresa de Jesús",-429,1083,"civic"],
["Parroquia Santuario La Inmaculada Concepción",7371,-8245,"civic"],
["Parroquia Santísima Trinidad",-2241,2000,"civic"],
["Party Fiesta",1257,840,"shop"],
["Pasaje Ramírez",7540,-7907,"market"],
["Pasapalos Express",-5612,4409,"shop"],
["Paseo Rotario",1169,-1878,"park"],
["Paseo Rotario",1285,-1822,"park"],
["Pecunia Market",1328,1539,"shop"],
["Pedro Castro Inmobiliaria",763,1101,"building"],
["Perfumería Las Villas",-939,216,"shop"],
["Perfumería Las Villas",-229,119,"shop"],
["Perfumería Virgen Nuestra Señora del Coromoto, C.A.",-3299,2111,"shop"],
["Perfumes Factory",-535,217,"shop"],
["Perfumes Factory",-420,210,"shop"],
["Perfumes Factory",1331,-2145,"shop"],
["Perni Lucho",-1298,399,"food"],
["Persa Pet Shop",1771,1263,"shop"],
["Perú",7338,-8166,"culture"],
["Pescadería El Choloncito",2339,-1693,"shop"],
["Peugeot Puerto Ordaz",-6491,2764,"shop"],
["Picasso's Bakery Express, C.A.",-2640,3221,"food"],
["Picoteo Express, C.A.",5057,-5395,"shop"],
["Piedra Fundacional",1026,-2291,"culture"],
["Piedras de Hierro",-41,34,"culture"],
["Pin Bowl Guayana",-1499,382,"park"],
["Pintatodo",-2981,1461,"shop"],
["Pinto Salinas",8505,-6810,"district"],
["Pinturas Flamuko",-2565,1268,"shop"],
["Pinturas del Pueblo Castillito, C.A.",2724,-1887,"shop"],
["Pixel Printing",-3022,1491,"shop"],
["Pizza Plaza",-353,148,"food"],
["Pizzas Timo's",-5533,4258,"food"],
["Pizzería Bella Napoli",2210,1591,"food"],
["Pizzería Don Francesco, C.A.",6845,-5632,"food"],
["Piña Balloons",772,1123,"shop"],
["Placa Conmemorativa",6659,-1108,"culture"],
["Placacentro Masisa",-4510,1803,"shop"],
["Planet Cable",1141,-1850,"building"],
["Planet Cable",5386,-6864,"building"],
["Planeta Sport",-1153,331,"shop"],
["Plastic Empaques, C.A.",-66,177,"shop"],
["Playa Blanca de Ordaz",-3888,5299,"district"],
["Plaza",4921,-5894,"park"],
["Plaza",5359,-6727,"park"],
["Plaza",5390,-5660,"park"],
["Plaza",5423,-6343,"park"],
["Plaza",5597,-4869,"park"],
["Plaza",6608,-3740,"park"],
["Plaza",7219,-6306,"park"],
["Plaza",7307,-3412,"park"],
["Plaza",7409,-5553,"park"],
["Plaza",7430,-5657,"park"],
["Plaza",7473,-5399,"park"],
["Plaza",7568,-5546,"park"],
["Plaza",7588,-5399,"park"],
["Plaza",7788,-5686,"park"],
["Plaza Alta Vista Sur",-113,788,"park"],
["Plaza Bolívar",7332,-8189,"park"],
["Plaza Carusso",-3265,3090,"park"],
["Plaza Chipia",1575,969,"park"],
["Plaza Covero",7057,-5676,"park"],
["Plaza El Abuelo",1478,1132,"park"],
["Plaza El Eucalipto",-925,433,"park"],
["Plaza El Pentágono",-8,-483,"park"],
["Plaza Ezequiel Zamora",6735,-7851,"park"],
["Plaza Ghandi",344,1405,"park"],
["Plaza Guillermo Gil",-4658,2601,"park"],
["Plaza Homenaje a la Mujer",5976,-4045,"park"],
["Plaza Jardín Levante",-360,927,"park"],
["Plaza La Ceiba",297,-1125,"park"],
["Plaza La Ceiba",1854,-164,"culture"],
["Plaza La Querencia",492,467,"park"],
["Plaza Las Golondrinas",1606,-2265,"park"],
["Plaza Los Delfines",-2375,2099,"park"],
["Plaza Los Duendes",1318,1233,"park"],
["Plaza Los Helechos",1134,201,"park"],
["Plaza Los Motilones",7384,-6165,"park"],
["Plaza Los Olivos",1794,1435,"park"],
["Plaza Mi Jardín",-132,963,"park"],
["Plaza Miranda",7491,-7866,"park"],
["Plaza Monumental CVG",-845,340,"park"],
["Plaza Negra Matea",-4033,2231,"park"],
["Plaza Nelson Mandela",980,1782,"park"],
["Plaza Starlin Rivas",-3632,2499,"park"],
["Plaza Villa Alianza",1137,-917,"park"],
["Plaza Villa Latina",2354,1028,"park"],
["Plaza de Los Faroles",-53,998,"park"],
["Plaza de Los Tubos",-189,239,"park"],
["Plaza del Hierro",-50,54,"park"],
["Policlínica Guayana",1504,-1253,"health"],
["Polideportidvo de SIDOR",-2767,1828,"park"],
["Polideportivo Venalum",-3694,2917,"park"],
["Polideportivo de El Gallo",8800,-7298,"park"],
["Polideportivo de Ferrominera",1411,-1900,"park"],
["Pollo Sabroso",-571,545,"food"],
["Pollos Machico",-3267,3250,"shop"],
["Pollos RYS, C.A.",-3865,2171,"food"],
["Pomodoro",-2114,2694,"food"],
["Ponme Guapo",-5701,2603,"shop"],
["Portofino Plaza Hotel",1384,-1295,"hotel"],
["Posada Alta Vista",117,917,"hotel"],
["Posada Boutique Venezuela",718,-2224,"hotel"],
["Posada El Edén",-3958,2984,"hotel"],
["Posada Logde Domus 369",4867,-4271,"hotel"],
["Posada Orinokia",-6499,2515,"hotel"],
["Posada Tu Quinta Canaan",-7860,4935,"hotel"],
["Posada Turística Churum Merú",1168,-1476,"hotel"],
["Posada Turística Kaori",517,-1986,"hotel"],
["Posada Villa Felicidad",-7386,3836,"hotel"],
["Posada Virgen del Valle",-5360,4809,"hotel"],
["Positano",-1253,393,"food"],
["Preescolar Humboldt",539,1195,"school"],
["Pretty Nails",1308,1613,"shop"],
["Prima Hierro",-9664,5529,"shop"],
["Primera Iglesia Evanglélica Bautista de Puerto Ordaz",1569,-1415,"civic"],
["Princelandia's",-2967,1266,"shop"],
["Print Express Guayana, C.A.",811,1619,"shop"],
["Pro Natural",-54,-132,"shop"],
["Profamilia",-3647,1587,"shop"],
["Prolim",1658,1307,"shop"],
["Prolim Agua",1653,1305,"shop"],
["Prosciutto",-2953,1301,"food"],
["Prosein",-3997,1598,"shop"],
["Prosein",1767,-2219,"shop"],
["Proselim Caroní",-3751,1879,"shop"],
["Protección Civil",4458,-5469,"building"],
["Protección Civil Caroní",5496,-5064,"building"],
["Provecar",1973,-2252,"shop"],
["Provincial",-6019,2878,"civic"],
["Provincial",-1155,355,"civic"],
["Provincial",17,159,"civic"],
["Provincial",1230,-2272,"civic"],
["Provincial",6453,-6228,"civic"],
["Provincial",7307,-62,"civic"],
["Punta Brava",1522,-2059,"food"],
["Punta Vista",4598,-2406,"district"],
["Puro Trigo",1911,-2076,"food"],
["Quality Cleaners",-4564,3686,"shop"],
["Quality Cleaners",273,-2182,"shop"],
["Quality Cleaners",1285,861,"shop"],
["Que Autos",-3303,1636,"shop"],
["Quick-Press",1814,-2100,"shop"],
["Quincallería Chen, C.A.",-360,280,"shop"],
["Quiznos",440,-7,"food"],
["RB9",780,-2124,"food"],
["RE-RECA",6475,-6239,"shop"],
["RE/MAX Laniber",53,302,"building"],
["REFINCA",-4307,1709,"shop"],
["RacingMazda Venezuela, C.A.",5718,-5713,"shop"],
["Rancho Grill",2185,1023,"food"],
["Rapidfot",-1024,284,"shop"],
["Recarga de Agua",-5733,4400,"shop"],
["Recarga de Agua",167,1350,"shop"],
["Recarga de Agua",1463,1294,"food"],
["Recargas de agua",-3743,2394,"shop"],
["Recordland",-1103,316,"shop"],
["Recordland",-322,137,"shop"],
["Rectificadora Guayana II, C.A.",3204,-1754,"shop"],
["Rectorado de la UNEG",1291,-1349,"school"],
["Redoma Chilemex",888,-980,"park"],
["Redoma Dalla Costa (Los Arenales)",4576,-4000,"park"],
["Redoma La Piña (Bauxilum)",-5078,1868,"park"],
["Redoma de Manoa (SUTISS)",7539,-6459,"park"],
["Redoma de Otilio (Salvador Allende)",5392,-6244,"park"],
["Redoma del Periodista",3307,-1670,"park"],
["Refrigeración IVO, C.A.",2954,-1764,"building"],
["Refrihogar, C.A.",-136,215,"shop"],
["Regalos Mariú",1080,-875,"shop"],
["Registro Civil Municipal Caroní",5575,-5056,"building"],
["Registro Civil Parroquia Dalla Costa",6610,-4423,"building"],
["Republic Coffee",-1131,329,"food"],
["Repuestos INAROCA",2812,-1911,"shop"],
["Repuestos ISA Motor's, C.A.",-3242,3004,"shop"],
["Repuestos Los Camaritas, C.A.",-2947,1648,"shop"],
["Repuestos Super Cuatro, C.A.",2536,-1966,"shop"],
["Repuestos y Accesorios Quegorilla, C.A.",-3724,2670,"shop"],
["Repuestos y Servicios El Condecito, S.R.L.",2703,-1901,"shop"],
["Repuestos y Suministros Virgen 830, C.A.",-2945,1655,"shop"],
["Reserman, C.A.",2511,-1682,"building"],
["Residencia y Posadas NORCA, C.A.",-4207,3138,"hotel"],
["Residencias 208",-71,-1984,"building"],
["Residencias 208-01A",-40,-1986,"building"],
["Residencias 303",486,40,"building"],
["Residencias Altolar",-333,-1900,"building"],
["Residencias Altrium Plaza",-271,-1534,"building"],
["Residencias Angostura",3,-417,"building"],
["Residencias Arivana",853,172,"building"],
["Residencias Arivana Plaza",1052,101,"building"],
["Residencias Arivana Suites",781,197,"building"],
["Residencias Atlantis",-1027,3544,"building"],
["Residencias Braga Park",-1464,861,"building"],
["Residencias Cachamay",1846,-1478,"building"],
["Residencias Caronoco",-521,-2939,"building"],
["Residencias Caroní",1861,-1577,"building"],
["Residencias Casa Blanca",328,-1005,"building"],
["Residencias Covenor",976,127,"building"],
["Residencias Don Andrés",1898,-2144,"building"],
["Residencias El Encanto",1934,-1474,"building"],
["Residencias Eliana Marina",1762,-2178,"building"],
["Residencias Flamingo",904,155,"building"],
["Residencias Fountain Blue Park",-296,-1726,"building"],
["Residencias Granada Plaza",-388,-1604,"building"],
["Residencias Granada Suites",-385,-1804,"building"],
["Residencias Grand Palms",-216,-339,"building"],
["Residencias Kamila Suites",683,240,"building"],
["Residencias King's",1943,-1425,"building"],
["Residencias La Esmeralda",-276,-1563,"building"],
["Residencias La Mansión",1301,-316,"building"],
["Residencias La Tahona",-2182,3711,"building"],
["Residencias Las Azucenas",-1100,4157,"building"],
["Residencias Los Girasoles",-277,-1674,"building"],
["Residencias Los Samanes Plaza",-1357,843,"building"],
["Residencias Moitaco",1870,-1418,"building"],
["Residencias Monte Carmel",201,152,"building"],
["Residencias Monte Cristo",-1072,3565,"building"],
["Residencias Parque Caroní I",1294,1611,"building"],
["Residencias Parque Caroní II",1332,1703,"building"],
["Residencias Parque Caroní III",1487,1767,"building"],
["Residencias Porto Bello Suites",-312,-1924,"building"],
["Residencias Porto Fino",-285,-1955,"building"],
["Residencias Puerto Ordaz Suites",43,-434,"building"],
["Residencias San Charbel",-348,-1674,"building"],
["Residencias San Ignacio",2067,-2626,"building"],
["Residencias Valaire",-318,-1566,"building"],
["Residencias Valentina Suites",-234,-2010,"building"],
["Residencias Victoria Suites",355,-731,"building"],
["Residencias Villa Verde",-1394,870,"building"],
["Residencias Vista Al Río",1459,1881,"building"],
["Residencias Vista Real",193,-525,"building"],
["Restaurant 2",3651,-1488,"food"],
["Restaurant Arepazo Guayanés",1947,-2118,"food"],
["Restaurant Cachamay",3347,-1166,"food"],
["Restaurant Café \"La Traviata\"",655,-904,"food"],
["Restaurant El Sabor Guayanés",-7761,4006,"food"],
["Restaurant La Encrucijada Grill",2428,1566,"food"],
["Restaurant Pizzería Manzanas Rojas, C.A.",-5493,4291,"food"],
["Restaurant Pollo Portu's, C.A.",-3831,2242,"food"],
["Restaurante Baby Lonchs Mi Cariño Rodríguez F.P.",3174,-1744,"food"],
["Restaurante La Romanina",1845,-2244,"food"],
["Reste Express",1520,1792,"shop"],
["Retoucherie de Manuela",-1081,313,"shop"],
["Retoucherie de Manuela",-98,191,"shop"],
["Retoucherie de Manuela",1279,847,"shop"],
["Revolution Sistems",1323,-2076,"shop"],
["Reycer Plaza",-4592,3701,"shop"],
["Riberas del Caroní",-7889,5905,"district"],
["Ribs Burger",-2946,1322,"food"],
["RicArepa Restaurante",1429,-2126,"food"],
["Ridoh",1894,-2265,"shop"],
["Rincón del Corral",775,1058,"shop"],
["Roals Food",120,-182,"food"],
["Rodamientos DOYMA, C.A.",-4982,1934,"shop"],
["Rondy's Donut's",-4647,3730,"shop"],
["Roraima Inn Express",1739,-2024,"hotel"],
["Rosa Bela Hotel & Convention Center",-5090,2138,"hotel"],
["Rose Bar",189,81,"food"],
["Roumouz",713,-873,"shop"],
["Rueda Auto Guayana",-1541,2310,"shop"],
["Rueda Chicago",-125,-203,"culture"],
["Ruinas de las Misiones del Caroní",4962,4184,"culture"],
["Russian Shop",-7951,4707,"shop"],
["Rutaca Airlines",-3247,1028,"shop"],
["Rutaca Airlines",-1118,332,"shop"],
["Río Aro",-2077,2709,"district"],
["Río Caura",-3181,2985,"district"],
["Río Negro",-1804,3289,"district"],
["Río Sipapo",-2495,4822,"district"],
["Río Suapure",-4142,4596,"district"],
["Río Supermarket",-212,-186,"market"],
["SAIME",-5128,2089,"building"],
["SAIME",5534,-5124,"building"],
["SAIME San Félix",5494,-5069,"building"],
["SAREN",-978,206,"building"],
["SELEGNA",1099,-833,"shop"],
["SENIAT",-151,280,"building"],
["SIMOZA Amortiguadores & Suspenciones",2521,-1817,"shop"],
["SRI de Los Olivos",1149,1350,"health"],
["SURGRES",-5646,4486,"shop"],
["SUTISS",7653,-6413,"building"],
["Sabor Latino",807,1081,"food"],
["Sala de Arte Sidor",-102,302,"culture"],
["Salad House",-1262,396,"food"],
["Salsamanía",806,1089,"food"],
["Salto Ángel I",-1481,1744,"district"],
["Salto Ángel II",-1551,1525,"district"],
["Salón del Reino de los Testigos de Jehová",-3171,2609,"civic"],
["San Rafael",7988,-7343,"district"],
["Santa Rosa",-4874,5360,"district"],
["Santos",1283,-1235,"food"],
["Savoye",1283,-346,"food"],
["Scooby Doo Burger",6753,-4232,"food"],
["Sector 1 de Caujaro",-5927,3280,"district"],
["Sector 1 de Yara Yara",-5411,4754,"district"],
["Sector 2 de Caujaro",-6089,3346,"district"],
["Sector 2 de Yara Yara",-5191,4460,"district"],
["Sector A de Sur Aeropuerto",-1756,4216,"district"],
["Sector A de Terrazas del Caroní",-1747,3736,"district"],
["Sector Alberto Fernández",5713,-6880,"district"],
["Sector Alianza Vecinal",8566,-5260,"district"],
["Sector Alta Florida",-3618,3813,"district"],
["Sector B de Sur Aeropuerto",-2212,3896,"district"],
["Sector B de Terrazas del Caroní",-1798,3940,"district"],
["Sector C de Sur Aeropuerto",-2486,3456,"district"],
["Sector C de Terrazas del Caroní",-1113,3834,"district"],
["Sector Campo Marino",4612,-7200,"district"],
["Sector Carta de Jamaica",5491,-5957,"district"],
["Sector Chile",578,-1063,"district"],
["Sector El Cardonal",-6367,-3423,"district"],
["Sector El Milagro",-3473,3924,"district"],
["Sector El Pedregal",-3813,4108,"district"],
["Sector Francisco Avendaño",8771,-5824,"district"],
["Sector Guarauno",-3302,3663,"district"],
["Sector Hijos de la UD-104",5496,-5505,"district"],
["Sector La Fundación",8334,-5084,"district"],
["Sector La Hoyada",-62,3007,"district"],
["Sector La Pila",4971,-4943,"district"],
["Sector Las Esmeraldas",-3272,3921,"district"],
["Sector Los Mangos",5134,-7162,"district"],
["Sector Los Salmos",817,3785,"district"],
["Sector Mujeres Vencedoras",7993,-8043,"district"],
["Sector México",888,-1207,"district"],
["Sector Paramaconí",6351,-6443,"district"],
["Sector Primero Dios",-3457,4055,"district"],
["Sector Ruiz Pineda",-3391,3815,"district"],
["Sector Villa Caroní",-3217,3848,"district"],
["Sector Villa de Dios",8363,-7919,"district"],
["Sector Vista al Lago",428,4263,"district"],
["Sede Regional de Movistar",298,-182,"building"],
["Sede de Hidrobolívar",-8916,4740,"building"],
["Sede de la CVG",374,-231,"building"],
["Sede del Banco Caroní",1589,-1614,"building"],
["Sede regional de CORPOELEC",1492,-1603,"building"],
["Seguros Altamira",-382,339,"building"],
["Seguros Caracas",-1105,339,"building"],
["Seguros Caroní",-73,180,"building"],
["Seguros Guayana",131,-455,"building"],
["SerfiRed, C.A.",-1658,1013,"shop"],
["Servi Escape, C.A.",-3732,2471,"shop"],
["Servi Frío",-3563,2207,"shop"],
["Servi-Cauchos S.I.R., C.A.",1950,-1901,"shop"],
["Servicauchos Olympia, C.A.",-4422,3503,"shop"],
["Servicentro Duncan",-2887,1490,"shop"],
["Servicontrol Guayana, C.A.",-3054,1395,"shop"],
["Servirepuestos Rodó, C.A.",-2643,2854,"shop"],
["Serví Frenos M.R.G, C.A.",6050,-6065,"shop"],
["Sesa Café",2458,1717,"food"],
["Seven's",-1338,419,"market"],
["Señor Grill",117,-183,"food"],
["Shawarmas El Tiamo",-5504,4250,"food"],
["Shia Valentina Market",-8359,5027,"shop"],
["Shopping Caffe Restaurant",1823,-2113,"food"],
["Shopping China",1258,-2189,"shop"],
["Showcolate",-1025,254,"shop"],
["Simón Bolívar",7330,-8187,"culture"],
["Simón Rodríguez",7115,-3816,"district"],
["Sitio Arqueológico La Laja",5345,-7562,"culture"],
["Sitio Arqueológico Los Mangos",5465,-7048,"culture"],
["Soldado",481,-355,"culture"],
["Soldado 2",463,-408,"culture"],
["Soldado 3",453,-439,"culture"],
["Soldado de Navidad 1",510,-274,"culture"],
["Soldado de Navidad 2",503,-291,"culture"],
["Soldado de Navidad 3",497,-313,"culture"],
["Soldado de Navidad 4",483,-348,"culture"],
["Soldamos Todo",3062,-1778,"building"],
["Solo Hardware",1597,-2030,"shop"],
["Solutelka",1708,-1375,"shop"],
["Sorry Distribuidora",-7767,4035,"shop"],
["Sosa & Martínez Estudio Jurídico",-503,64,"building"],
["Spa Médico Chilemex",707,-977,"health"],
["Sparkles",-3964,1584,"shop"],
["Splash",103,-198,"food"],
["Splash Atlantic",-5481,4268,"food"],
["Spy Services",-123,187,"shop"],
["Stetic Bliss",574,-821,"health"],
["Stilos JY",-676,245,"shop"],
["Studio Creativo Sail Guerrero",22,-114,"shop"],
["Sublime Beauty",-444,184,"shop"],
["Subway",-4649,3743,"food"],
["Subway",-654,299,"food"],
["Subway",-308,297,"food"],
["Subway",1075,-1976,"food"],
["Sucré et Salé",773,-995,"shop"],
["Suerte & Plata",2047,-1949,"shop"],
["Suitcauchos, C.A.",2372,-1718,"shop"],
["Sumao, C.A.",6029,-6428,"shop"],
["Suministros de Limpieza HR",-3733,2455,"shop"],
["Super Autos Orinokia",-2756,1332,"shop"],
["Super Bodegón Express",-5451,4260,"market"],
["Super Calzados Biblo's",-2878,2040,"shop"],
["Super Croches",-2348,1462,"shop"],
["Super Escapes Guayana",1538,1853,"shop"],
["Super Express",1078,-1369,"shop"],
["Super LED",-4303,1726,"shop"],
["Super Market Alta Vista",148,-165,"market"],
["Super Tinte, C.A.",2058,-2050,"shop"],
["SuperCable",129,305,"building"],
["Superbodegón Éxito Dky, C.A.",1627,-1289,"shop"],
["Supercauchos Av. Atlántico, C.A.",-2603,3211,"shop"],
["Superintendencia de Administración Tributaria del Municipio Caroní",-4585,3707,"building"],
["Superintendencia de Administración Tributaria del Municipio Caroní",7393,-8201,"building"],
["Supermarket 24•7",-665,403,"shop"],
["Supermercado ARA",1355,1690,"market"],
["Supermercado El Centro",7426,-7927,"market"],
["Supermercado El Famoso",7450,-8136,"market"],
["Supermercado El Famoso",7505,-8134,"market"],
["Supermercado Guayana, C.A.",-2296,1576,"market"],
["Supermercado La Fuente",226,264,"market"],
["Supermercado Maxitosa",1507,1840,"market"],
["Supermercado Salomo",7555,-8309,"market"],
["Supermercado Santa María",755,1066,"market"],
["Suplidores Magna, C.A.",1571,-1647,"shop"],
["Suplidores de Maquinarias y Repuestos, C.A.",1927,-2161,"shop"],
["Sweet Lis Pzo",1617,-1280,"shop"],
["Swing Sport Bar",2222,1993,"food"],
["Símbolo Masónico",7834,-7734,"culture"],
["TAMOI",-4030,1832,"building"],
["TARBAY",-1462,399,"shop"],
["TMACA Trucks, C.A.",-6892,2281,"building"],
["TOFIRCA",-3894,1812,"shop"],
["TOM, C.A.",-4398,2020,"building"],
["TP-Link Guayana",-384,190,"shop"],
["TU-Market Hnos. Caldera",-5255,4120,"shop"],
["TV Zamora",-3490,1836,"building"],
["Taller Neil",-3870,2733,"shop"],
["Tati Guayana, C.A.",-6055,3098,"market"],
["Teatro Cachamay",2939,-862,"civic"],
["Teatro Guayana",377,-232,"civic"],
["Teatro de Piedras",5906,-2090,"civic"],
["Tecnofuego Sur",1932,-2163,"shop"],
["Tecnotransporte, C.A.",-8904,4402,"building"],
["Tejidos Almar",7349,-8083,"shop"],
["Telas Guayana",1051,-2209,"shop"],
["Telecom",-2478,1818,"shop"],
["Ten Percent Dalla Costa",4773,-4331,"building"],
["Tennis",-1007,250,"shop"],
["Terminal de Macagua",8575,875,"civic"],
["Terminal de Pasajeros de Puerto Ordaz",-1864,863,"civic"],
["Terminal de Pasajeros de San Félix \"Monseñor Zabaleta\"",7254,-6985,"civic"],
["Terrazas del Aluminio",-1299,4060,"district"],
["Terrazas del Caroní",-1431,3828,"district"],
["The 10 Barber Shop",-3760,2300,"shop"],
["The Rock Inn Hotel",-7673,2363,"hotel"],
["Tienda de Abarrotes MCR",-4312,2524,"shop"],
["Tiendas A1",1482,1800,"shop"],
["Tiendas Montana",-7197,3168,"shop"],
["Tiendas Montana",-3388,1667,"shop"],
["Tierras Blancas",5830,-3438,"district"],
["Tigasco",-2731,1243,"shop"],
["Tiki Bar",-801,-432,"food"],
["Timanel House",2120,1310,"hotel"],
["Timberland",-1332,402,"shop"],
["Tintorería Atlantic Clean",-5404,4203,"shop"],
["Todo Limpio Guayana",-2889,1993,"shop"],
["Todo Moto Joel, C.A.",3090,-1765,"shop"],
["Todo P.O.P.",-662,313,"shop"],
["TodoToyota",2896,-1866,"shop"],
["Todocumentos",-3734,2522,"shop"],
["Tomasa Restaurant",-1050,460,"food"],
["Tony",-1073,271,"food"],
["Top Clean",749,1111,"shop"],
["Torino Deli",791,1591,"shop"],
["Tornillos Julio",-2453,1324,"shop"],
["Toro Muerto",351,3090,"district"],
["Torre 1",-5430,3674,"building"],
["Torre 1",-230,-566,"building"],
["Torre 1",405,1110,"building"],
["Torre 1A",-337,-141,"building"],
["Torre 1A",242,-350,"building"],
["Torre 1B",-396,-116,"building"],
["Torre 1B",215,-340,"building"],
["Torre 1C",188,-331,"building"],
["Torre 1D",162,-322,"building"],
["Torre 2",-5444,3628,"building"],
["Torre 2",-228,-650,"building"],
["Torre 2",464,1112,"building"],
["Torre 2",626,-854,"health"],
["Torre 2",1472,-1305,"building"],
["Torre 2",1760,-1475,"health"],
["Torre 2A",-524,-73,"building"],
["Torre 2A",122,-307,"building"],
["Torre 2B",-461,-92,"building"],
["Torre 2B",92,-296,"building"],
["Torre 2C",61,-285,"building"],
["Torre 2D",31,-275,"building"],
["Torre 3",-5487,3544,"building"],
["Torre 3",-176,-679,"building"],
["Torre 3",415,1050,"building"],
["Torre 3",586,-820,"health"],
["Torre 3",1408,-1376,"building"],
["Torre 4",-5514,3504,"building"],
["Torre 4",470,1011,"building"],
["Torre 5",532,1013,"building"],
["Torre 6",558,1058,"building"],
["Torre 7",577,1102,"building"],
["Torre 8",639,1105,"building"],
["Torre 9",682,1058,"building"],
["Torre A",-8395,4816,"building"],
["Torre A",-1227,548,"building"],
["Torre A",-780,-132,"building"],
["Torre A",-649,145,"building"],
["Torre A",-622,-42,"building"],
["Torre A",-531,-228,"building"],
["Torre A",-367,-301,"building"],
["Torre A",-187,397,"building"],
["Torre A",-141,-366,"building"],
["Torre A",-78,-388,"building"],
["Torre A",381,181,"building"],
["Torre A",396,1208,"building"],
["Torre A",603,1199,"building"],
["Torre A",732,1677,"building"],
["Torre A",842,1110,"building"],
["Torre A",1018,1276,"building"],
["Torre A",1461,525,"building"],
["Torre A",1571,392,"building"],
["Torre A",1574,-2174,"building"],
["Torre A",8482,-7432,"building"],
["Torre Angi",1611,-1575,"building"],
["Torre Apamate",281,229,"building"],
["Torre B",-8387,4841,"building"],
["Torre B",-1204,614,"building"],
["Torre B",-806,-123,"building"],
["Torre B",-685,-19,"building"],
["Torre B",-603,129,"building"],
["Torre B",-573,-222,"building"],
["Torre B",-410,-271,"building"],
["Torre B",-172,-355,"building"],
["Torre B",-142,383,"building"],
["Torre B",-109,-377,"building"],
["Torre B",348,1172,"building"],
["Torre B",364,207,"building"],
["Torre B",663,1202,"building"],
["Torre B",712,1700,"building"],
["Torre B",899,1123,"building"],
["Torre B",994,1308,"building"],
["Torre B",1482,497,"building"],
["Torre B",1596,446,"building"],
["Torre B",1616,-2153,"building"],
["Torre B",8450,-7431,"building"],
["Torre Belear",-678,148,"building"],
["Torre Bell",-1268,562,"building"],
["Torre C",-8411,4852,"building"],
["Torre C",-624,142,"building"],
["Torre C",-463,-266,"building"],
["Torre C",231,257,"building"],
["Torre C",277,1125,"building"],
["Torre C",690,1723,"building"],
["Torre C",724,1203,"building"],
["Torre C",970,1340,"building"],
["Torre C",1503,468,"building"],
["Torre C",8452,-7397,"building"],
["Torre CEM",-395,335,"building"],
["Torre Caura",175,107,"market"],
["Torre Colón",-317,282,"building"],
["Torre Continental",228,-179,"building"],
["Torre Corporativa CVG",383,32,"building"],
["Torre D",234,1088,"building"],
["Torre D",250,229,"building"],
["Torre Edelca",410,96,"building"],
["Torre El Alférez",-373,379,"building"],
["Torre Empresarial Atlantis",-496,60,"building"],
["Torre Empresarial Camcaroní",722,-869,"building"],
["Torre Guayana",69,-180,"building"],
["Torre Inca",-4827,2272,"market"],
["Torre La Seguridad",181,-162,"building"],
["Torre Latina",148,-150,"building"],
["Torre Lloyd",1483,-2209,"building"],
["Torre Loma Linda",-5007,2238,"building"],
["Torre Loreto I",1262,-1255,"building"],
["Torre Loreto II",1254,-1310,"building"],
["Torre Maxys",280,68,"building"],
["Torre Movistar",300,-193,"building"],
["Torre Nekuima",-120,199,"building"],
["Torre Norte",1781,1187,"building"],
["Torre Royal",1687,-2384,"building"],
["Torre Samán",299,209,"building"],
["Torre Sur",1831,1226,"building"],
["Torre de Alcasa",-8726,3190,"culture"],
["Torres C y D",924,1079,"building"],
["ToyoHyundai 21, C.A.",2734,-1939,"shop"],
["ToyoMacho, C.A.",6523,-6157,"shop"],
["Toyofertas",2651,-1982,"shop"],
["Toyomilla 2",1952,-2123,"shop"],
["Toyota - Automóviles Regio, C.A.",5678,-5300,"shop"],
["Toyota - Toyo Gil Puerto Ordaz, C.A.",-4928,2048,"shop"],
["Tracker GPS",2005,-2318,"shop"],
["Traki Distribuidora",-6697,2347,"building"],
["Transporte Matancero, C.A.",-9951,5429,"building"],
["Tren de Ferrominera",-1792,732,"culture"],
["Tren de Ferrominera",-26,-18,"culture"],
["Triple Fashion",-581,53,"shop"],
["Triple Fashion",2398,-1162,"shop"],
["Troll tallado en madera",475,-432,"culture"],
["Tropi-Sabor El Encanto",6397,-6183,"food"],
["Trío Market",-5225,2837,"shop"],
["Tu Cosmético",-3782,2268,"shop"],
["Tu Ferre Hogar",797,1606,"shop"],
["Tu Parada Dulce",806,1094,"shop"],
["Tu Punto Parrillero, C.A.",-3797,2694,"shop"],
["Tu Tienda, C.A.",-3722,2444,"shop"],
["TuTecho.com",1090,-847,"building"],
["Tubos de colores",-6,169,"culture"],
["Turpial Airlines",-3215,1013,"shop"],
["U.E. Alejandro Otero",8419,-5378,"school"],
["U.E. Alta Vista Sur",184,713,"school"],
["U.E. Colegio Combinado Gonzalo Méndez I",323,-1691,"school"],
["U.E. Colegio Cristóbal Mendoza",869,1651,"school"],
["U.E. Colegio Don Bosco",621,1055,"school"],
["U.E. Colegio General Ezequiel Zamora",7320,-5835,"school"],
["U.E. Colegio Integral Guayana II",-2883,3429,"school"],
["U.E. Colegio Integral La Villa Educativa",813,1840,"school"],
["U.E. Colegio Internacional Miguel Otero Silva",449,1311,"school"],
["U.E. Colegio Jesús Obrero",-2566,2957,"school"],
["U.E. Colegio Juan Vicente González",6560,-3816,"school"],
["U.E. Colegio Loefling",469,1496,"school"],
["U.E. Colegio Los Próceres",1257,1121,"school"],
["U.E. Colegio Loyola Gumilla",2028,-423,"school"],
["U.E. Colegio Mariano Picón Salas",-1945,2364,"school"],
["U.E. Colegio Marie Salomea Curie",-8065,4900,"school"],
["U.E. Colegio Martín Lutero",-3336,2827,"school"],
["U.E. Colegio Metropolitano",1105,-1858,"school"],
["U.E. Colegio Monte Carmelo",-7195,4064,"school"],
["U.E. Colegio Nuestra Señora de Coromoto",6344,-5292,"school"],
["U.E. Colegio Orinoco",-4123,2273,"school"],
["U.E. Colegio Privado Lino Valle",6879,-6410,"school"],
["U.E. Colegio Privado Santo Tomé de Guayana",7374,-3777,"school"],
["U.E. Colegio San Agustín",-7865,4407,"school"],
["U.E. Colegio San Pablo",1762,-1295,"school"],
["U.E. Colegio San Pedro",-3208,3037,"school"],
["U.E. Colegio Santa Mónica",-7425,4824,"school"],
["U.E. Colegio Santísima Trinidad",-2284,1586,"school"],
["U.E. Colegio Violeta Parra",-8253,5721,"school"],
["U.E. Cristo Rey",-2115,1495,"school"],
["U.E. Diego de Ordaz I",502,-2648,"school"],
["U.E. Diego de Ordaz II",1219,-1989,"school"],
["U.E. Especial Manuel Piar",-4266,2541,"school"],
["U.E. Fe y Alegría \"Jesús Rafael Soto\"",-3661,2041,"school"],
["U.E. Fe y Alegría \"La Consolación\"",-3439,2102,"school"],
["U.E. Fe y Alegría \"Puerto Ordaz\"",2621,-1389,"school"],
["U.E. Fe y Alegría \"Virgen Niña\"",-4179,2542,"school"],
["U.E. Fe y Alegría Caroní",7204,-3922,"school"],
["U.E. Inmaculada Concepción",-6133,2342,"school"],
["U.E. Instituto Combinado Gonzalo Méndez II",719,388,"school"],
["U.E. José María Vargas",-5733,-3354,"school"],
["U.E. Madre María de San José",-5815,2449,"school"],
["U.E. Marie Pape Carpentier",-6796,3611,"school"],
["U.E. Nuestra Señora de Lourdes",-2127,2798,"school"],
["U.E. Nuestra Señora del Carmen",-4417,5300,"school"],
["U.E. Nuestra Señora del Rosario",6121,-6124,"school"],
["U.E. Palua",5262,-7066,"school"],
["U.E. Pedro Briceño Méndez",4965,-4444,"school"],
["U.E. Privada Santiago Mariño I",6259,-5260,"school"],
["U.E.B. Dr. Wenceslao Monserratte",3175,-1637,"school"],
["U.E.C.P. Internacional Río Caura",-3611,3175,"school"],
["U.E.N. Bachiller Felipe Hernández",5401,-6486,"school"],
["U.E.N. Consuelo Navas Tovar",8322,-4398,"school"],
["U.E.N. José Félix Ribas",7538,-8407,"school"],
["U.E.N. José Luis Guzmán",8241,-8240,"school"],
["U.E.N. Luis Beltrán Prieto Figueroa",-8912,6482,"school"],
["U.E.N. Manuel Piar",6377,-6498,"school"],
["U.E.N. Miguel Marmión",6369,-5915,"school"],
["U.E.N. Rafael Pineda",5503,-4102,"school"],
["U.E.N. Simón Bolívar",-7163,6088,"school"],
["UCAB Guayana",2033,-117,"school"],
["UGMA Puerto Ordaz",1116,-2199,"school"],
["UNEFA",-2879,2472,"school"],
["UNEG Atlántico",-648,2651,"school"],
["UNEG Centro de Investigación y Postgrado",572,-929,"school"],
["UNEG Villa Asia",746,1498,"school"],
["UNEXPO",-10,1832,"school"],
["Ubica Ven",-2821,1601,"building"],
["Ulsan Motors, C.A.",1642,-2250,"shop"],
["Unare I",-2368,1871,"district"],
["Unare II",-3377,2221,"district"],
["Unare III",-4247,2462,"district"],
["Unidad Clínica Ambulatoria ANFE",1033,-2048,"health"],
["Unidad Educativa Canaima",3747,-4563,"school"],
["Unidad de Cirugía Santa Isabel",1212,-1103,"health"],
["Unidad de Postgrado de la UCAB",2027,-375,"school"],
["Unifemme",543,-1213,"health"],
["Unihome",-253,15,"shop"],
["Unilord",2655,-1973,"shop"],
["Unimarket",-5561,4406,"market"],
["Universidad Bicentenaria de Aragua (UBA)",4867,-5489,"school"],
["Universidad de Oriente",6516,-4658,"school"],
["Unlock Guayana",-3179,2867,"shop"],
["Urbanización Cachamay",2456,-1010,"district"],
["Urbanización Camino Real",-6749,4067,"district"],
["Urbanización Caronoco Bay",-621,-2873,"district"],
["Urbanización Cerro Rondón",2206,-2264,"district"],
["Urbanización Mendoza",2628,-1205,"district"],
["Urbanización Orinoco",2878,-1601,"district"],
["Urbanización Orinokia Garden",-2092,-2801,"district"],
["Urbanización Sierra Imataca",1913,-2529,"district"],
["Urbanización Simón Bolívar",6931,-6685,"district"],
["Urbanización UV-1",6114,-5324,"district"],
["Urbanización UV-2",6589,-5452,"district"],
["Urbanización UV-3",6422,-5799,"district"],
["Urbanización Villa Adonay",-5939,5383,"district"],
["Urbanización Villa Appso",-5166,2496,"district"],
["Urbanización Yuruaní",-2426,2140,"district"],
["Urbavia Tu Mercado, C.A.",5068,-4586,"market"],
["Urgencias Veterinarias El Rancho",2,699,"building"],
["Urológico Puerto Ordaz",-3393,2330,"health"],
["VICTGourmet",-1760,3366,"food"],
["Valeo Sport",-1372,390,"shop"],
["Valig",-646,309,"shop"],
["Vany Café",-4619,3688,"food"],
["Vany Café",-712,323,"food"],
["Variedades N&M",-5273,4118,"shop"],
["Variedades y Licores La Facilidad",-2729,1971,"shop"],
["Vecchio",242,-2204,"food"],
["Vecchio",1987,-65,"food"],
["Vencar's 21",-3899,2057,"shop"],
["Vencraft Venezuela, C.A.",-4613,2117,"building"],
["Venequip Caterpillar",-6058,2022,"shop"],
["Venetur",4610,-2164,"shop"],
["Venezolano de Crédito",-550,113,"civic"],
["Venezuela",7344,-8172,"culture"],
["Venezuela Sabe Bien",1972,-67,"food"],
["Venezuela Sabe Bien",2221,1599,"food"],
["Vensatel",48,243,"shop"],
["Venta de hortalizas",-5183,4011,"shop"],
["Ventilaire, C.A.",2548,-1892,"building"],
["Ventuari",-4191,3215,"district"],
["Via's",1452,-2320,"food"],
["Vice-Consulado de España",1434,-2328,"building"],
["Victoria's Secret",-1346,381,"shop"],
["Vigo's Plaza",-682,135,"market"],
["Villa Africana",979,1886,"district"],
["Villa Alianza",1140,-773,"district"],
["Villa Antillana",77,-1021,"district"],
["Villa Arianne",-2198,3666,"building"],
["Villa Asia",413,1473,"district"],
["Villa Aurora",-1374,2278,"district"],
["Villa Bahía",-6739,6157,"district"],
["Villa Betania",-8455,5427,"district"],
["Villa Brasil",262,-1565,"district"],
["Villa Central",1934,-1613,"district"],
["Villa Colombia",1905,-1087,"district"],
["Villa Ensueño",-2824,3784,"district"],
["Villa Granada",-163,-1963,"district"],
["Villa Ikabarú",-7709,4310,"district"],
["Villa Merú",-1573,2305,"district"],
["Villa Olímpica",6826,-4652,"district"],
["Villa Pavo Real",-6030,5735,"district"],
["Villa Robert",-1007,1639,"district"],
["Villa Roberto",-1325,1228,"district"],
["Villa Yennysha",-6635,4588,"district"],
["Vip+Vip",-740,188,"shop"],
["Vivero",-4436,3602,"shop"],
["Vivero Alta Vista",-637,402,"shop"],
["Vivero El Edén de Brito",-7003,3913,"shop"],
["Vivero El Jardín de Leo",-5147,3974,"shop"],
["Vivero Jardín Guayana, C.A.",-574,964,"shop"],
["Vivero Los Olivos",1378,1581,"shop"],
["Voulez Vous Café",-1211,361,"food"],
["Víveres El Total, C.A.",3013,-1734,"market"],
["Víveres Ordaz",2542,-1880,"shop"],
["WorldShop",-608,293,"shop"],
["WorldShop",-358,164,"shop"],
["WorldShop",46,200,"shop"],
["Wrangler",-63,-130,"shop"],
["Ybrahim Repuestos, C.A.",-2285,1636,"shop"],
["Yogen Früz",-1409,435,"food"],
["Yuppon Guayana",5,-105,"shop"],
["ZOCO Semillas",-5089,2076,"shop"],
["ZOCO Semillas",1075,-870,"shop"],
["ZOOM Multiservicios",-2633,1313,"building"],
["Zapatería Kristy",1449,-2116,"shop"],
["Zapatería Pie de Ángel, C.A.",-281,151,"shop"],
["Zapatería Ramírez",1495,-2130,"shop"],
["Zhongtai",-1300,393,"food"],
["Zona Industrial 321",-9324,4954,"district"],
["Zona Industrial Los Pinos",-6918,2547,"district"],
["Zona Industrial Matanzas",-7626,934,"district"],
["Zona Rental del Ítalo",2368,1476,"civic"],
["Zona de Hortalizas",-3042,2319,"building"],
["Zona de Pescadería",-2996,2291,"building"],
["Zona de Tiendas",-3013,2236,"building"],
["arcoing, C.A.",-5400,4197,"shop"],
["ceOca",6418,-6189,"school"],
["dbGroup",760,-1029,"shop"],
["servicios medicos alcaldia",6976,-8058,"health"],
["Ángel",1368,-1256,"culture"],
["Árbol Metálico",97,-465,"culture"],
["Árbol Metálico",99,-461,"culture"],
["Árbol Metálico",108,-438,"culture"],
["Árbol Metálico",111,-434,"culture"],
["Árbol Metálico",114,-439,"culture"],
["Árbol Navideño del Ítalo",2270,1680,"culture"],
["Árbol de Navidad",-1815,676,"culture"],
["Árbol de aluminio giratorio",526,-271,"culture"],
["Ávila Burger",787,-978,"food"],
["Óptica Atlántico",-4653,3717,"shop"],
["Óptica Caroní",-1224,340,"shop"],
["Óptica Caroní",-271,123,"shop"],
["Óptica Martblanc, C.A.",-3263,3187,"shop"],
["Óptica Profesional",1919,-2072,"shop"],
["Óptica VIP",-636,252,"shop"],
["Óptica Vicent",-1412,404,"shop"],
["Óptica Vincent",1756,-2349,"shop"],
]

;
// © OpenStreetMap contributors. ODbL 1.0. See MAP-LICENSE.md.
const region={
rivers:[
[[-46847,-13023,-46709,-13106,-46792,-13188,-46709,-13327,-46516,-13327,-46241,-13520,-46158,-13465,-46021,-13493,-45966,-13437,-45773,-13520,-45718,-13714,-45580,-13824,-45635,-13935,-45607,-14156,-45415,-14267,-45360,-14599,-45305,-14654,-45057,-14681,-44919,-14875,-44836,-14847,-44754,-15262,-44451,-15539,-44396,-15649,-44175,-15732,-44175,-15981,-43983,-16230,-43735,-16340,-43569,-16285,-43542,-16340,-43432,-16368,-43019,-16396,-42964,-16340,-42881,-16396,-42716,-16368,-42550,-16396,-42385,-16313,-42220,-16340,-42165,-16285,-42055,-16368,-42000,-16368,-41917,-16257,-41614,-16257,-41311,-16368,-41229,-16202,-41063,-16147,-41063,-15622,-41036,-15594,-40898,-15704,-40650,-15622,-40512,-15677,-40485,-15815,-40320,-15760,-40209,-15843,-40099,-15843,-39989,-15760,-39989,-15704,-39824,-15732,-39631,-15622,-39411,-15704,-39301,-15815,-39053,-15704,-38943,-15760,-38888,-15732,-38943,-15649,-38888,-15511,-39053,-15400,-39025,-15290,-38888,-15124,-38860,-15152,-38915,-15207,-38860,-15290,-38777,-15124,-38750,-15152,-38585,-15096,-38530,-15124,-38640,-15234,-38557,-15262,-38777,-15345,-38750,-15539,-38695,-15511,-38667,-15539,-38722,-15566,-38750,-15649,-38557,-15760,-38612,-15843,-38502,-15898,-38585,-15953,-38282,-16202,-38227,-16175,-38254,-16064,-38034,-16092,-38006,-16064,-38144,-15926,-38089,-15843,-38006,-15953,-37841,-15870,-37896,-15787,-37813,-15732,-37813,-15677,-37951,-15539,-37869,-15456,-37896,-15539,-37813,-15594,-37703,-15539,-37703,-15483,-37566,-15511,-37538,-15566,-37400,-15428,-37318,-15566,-37318,-15677,-37455,-15732,-37400,-15815,-37263,-15787,-37208,-15760,-37235,-15704,-37208,-15677,-37125,-15732,-37042,-15677,-37180,-15566,-37180,-15373,-36905,-15234,-36684,-15290,-36629,-15234,-36739,-15179,-36739,-15124,-36464,-15317,-36436,-15373,-36354,-15317,-36602,-15041,-36464,-15041,-36409,-15096,-36354,-15041,-36299,-15096,-36133,-15041,-35996,-15096,-35831,-15041,-35858,-15013,-35831,-14903,-35610,-15041,-35583,-14958,-35610,-14903,-35968,-14626,-36106,-14764,-36299,-14709,-36271,-14626,-36409,-14599,-36326,-14516,-36409,-14488,-36436,-14405,-36547,-14433,-36629,-14516,-36739,-14433,-37015,-14405,-37042,-14322,-36987,-14239,-37042,-14156,-37125,-14129,-37180,-14156,-37125,-14239,-37180,-14433,-37290,-14460,-37318,-14433,-37263,-14377,-37180,-14377,-37208,-14211,-37318,-14267,-37373,-14405,-37511,-14377,-37676,-14460,-37566,-14211,-37593,-14129,-37676,-14156,-37703,-14239,-37841,-14239,-37869,-14267,-37869,-14184,-37951,-14239,-37896,-14184,-37951,-14129,-38061,-14184,-38144,-14129,-38199,-14184,-38116,-14239,-38392,-14184,-38337,-14101,-38392,-13963,-38337,-13907,-38337,-14046,-38254,-14129,-38171,-14046,-38199,-13990,-38116,-13963,-38116,-14073,-38034,-13990,-37869,-14018,-37924,-13907,-37786,-13852,-37813,-13797,-38061,-13880,-38254,-13852,-38364,-13686,-38474,-13769,-38530,-13741,-38474,-13548,-38585,-13548,-38612,-13631,-38695,-13603,-38832,-13797,-38970,-13741,-39108,-13880,-39025,-14018,-38915,-13935,-38888,-13963,-38915,-14018,-38970,-13990,-38998,-14018,-38888,-14129,-38998,-14156,-39273,-13880,-39218,-13769,-39246,-13741,-39328,-13797,-39383,-13769,-39356,-13714,-39383,-13686,-39659,-13714,-39769,-13686,-39824,-13576,-39907,-13548,-39962,-13382,-40072,-13244,-40320,-13299,-40568,-13520,-40623,-13658,-40705,-13686,-40760,-13769,-40705,-13880,-40815,-14184,-40981,-14211,-41366,-14433,-41669,-14294,-41779,-14184,-41917,-14239,-41945,-14129,-42110,-13990,-42192,-13963,-42303,-13686,-42275,-13631,-42523,-13299,-42495,-13271,-42716,-12940,-42771,-12663,-43101,-12553,-43349,-12359,-43542,-12414,-43707,-12553,-43817,-12525,-43983,-12608,-43983,-12691,-44148,-12829,-44120,-13161,-43872,-13299,-43900,-13520,-44065,-13714,-44506,-13465,-44616,-13465,-44726,-13299,-44699,-13216,-44754,-13161,-44919,-13188,-45607,-12967,-45800,-12746,-45855,-12774,-45910,-12746,-45828,-12553,-45910,-12442,-45938,-12470,-46076,-12387,-46076,-12331,-46186,-12221,-46434,-12221,-46489,-12304,-46626,-12276,-46819,-12442,-46764,-12580,-46929,-12663,-46847,-12718,-47012,-12774,-46847,-13023]],
[[29739,-26927,29824,-26998,30188,-27120,30791,-27197,31044,-27176,31436,-27070,31777,-26908,31845,-26840,31845,-26763,31805,-26721,31696,-26704,30829,-26603,30682,-26613,30415,-26763,30299,-26791,30146,-26807,29789,-26772,29723,-26847,29739,-26927]],
[[30400,-21404,30502,-21427,30547,-21306,30664,-21270,30622,-21199,30466,-21207,30400,-21404]],
[[35088,-23449,35291,-23622,35379,-23601,35470,-23640,35502,-23550,35353,-23340,35149,-23355,35088,-23449]],
[[48342,-31425,48756,-31483,49858,-32130,49909,-32124,49897,-32048,48746,-31349,48593,-31343,48342,-31425]],
[[48002,-31771,48246,-31893,48367,-32019,48403,-32199,48326,-32260,48323,-32300,48390,-32450,48820,-32563,49016,-32561,48976,-32423,48748,-32348,48717,-32309,48551,-31942,48176,-31755,48002,-31771]],
[[24356,-20356,24863,-20535,24878,-20747,24962,-20795,25132,-20658,25166,-20540,25122,-20543,25145,-20430,25114,-20230,24957,-20007,24899,-20117,24863,-20094,24769,-19873,24546,-19865,24405,-20023,24332,-20196,24356,-20356]],
[[32223,-22758,32301,-22732,32523,-22753,32400,-22674,32460,-22558,32416,-22503,32382,-22348,32353,-22341,32298,-22564,32335,-22595,32280,-22635,32160,-22621,32121,-22682,32223,-22758]],
[[22704,-22051,22983,-22336,23386,-22615,23812,-22851,23545,-22588,22778,-21985,22715,-21992,22704,-22051]],
[[30952,-21682,31192,-21587,31226,-21684,31271,-21608,31564,-21650,31467,-21561,31415,-21335,31347,-21241,31043,-21251,30957,-21406,30853,-21304,30745,-21385,30717,-21511,30952,-21682]],
[[29061,-26915,29177,-27049,29335,-27098,29413,-27094,29456,-27044,29453,-26988,29214,-26596,29054,-26606,29009,-26669,29061,-26915]],
[[21809,-17821,21940,-17955,22123,-17991,22183,-18054,22486,-18096,22617,-18191,23140,-18325,23234,-18430,23216,-18655,23349,-18726,23367,-18834,23284,-18952,23286,-19005,23393,-18994,23519,-19062,23542,-19178,23694,-19110,23618,-19036,23571,-18776,23493,-18745,23454,-18679,23451,-18501,23365,-18490,23176,-18191,22910,-18023,22706,-17960,22450,-17810,22204,-17737,22175,-17655,22233,-17585,22340,-17590,22389,-17548,22512,-17595,22606,-17590,22661,-17511,22795,-17456,22729,-17430,22583,-17508,22426,-17487,22382,-17427,22251,-17519,22183,-17522,22162,-17424,22065,-17448,22094,-17566,21976,-17642,21830,-17619,21833,-17690,21786,-17732,21809,-17821]],
[[43193,-27734,43300,-27818,43478,-27797,43802,-27923,44003,-27887,44199,-27779,44388,-27734,44707,-27719,44887,-27755,44960,-27737,45125,-27524,45125,-27422,45052,-27412,45028,-27312,44971,-27251,44887,-27320,44822,-27317,44806,-27430,44670,-27454,44573,-27417,44500,-27335,44443,-27388,44343,-27307,44226,-27286,44071,-27503,43941,-27488,43915,-27627,43972,-27703,43946,-27792,43481,-27682,43407,-27619,43342,-27448,43182,-27230,43133,-27299,43112,-27561,43193,-27734]],
[[36131,-24020,36151,-24070,36274,-24149,36437,-24089,36530,-23987,36518,-23856,36295,-23829,36184,-23872,36084,-23935,36079,-24004,36131,-24020]],
[[47911,-32409,47960,-32458,48815,-32719,48860,-32701,48839,-32653,48739,-32602,48239,-32448,47910,-32290,47911,-32409]],
[[32955,-22873,33009,-22881,33038,-22658,32905,-22677,32955,-22873]],
[[31694,-26543,31934,-26631,32053,-26623,32130,-26550,32131,-26427,32105,-26358,32051,-26338,31889,-26502,31713,-26511,31694,-26543]],
[[48443,-32874,48506,-32946,48737,-33057,48898,-33040,48929,-32974,48897,-32869,48574,-32695,48489,-32715,48443,-32874]],
[[14654,-17983,14780,-18124,14891,-18169,14687,-17941,14652,-17940,14654,-17983]],
[[22333,-21650,22518,-21871,22696,-22001,22652,-21914,22333,-21650]],
[[12588,-12607,12674,-12639,12886,-12568,12961,-12471,12980,-12340,13053,-12290,13105,-12180,13008,-12098,12935,-12114,12914,-12198,12781,-12253,12538,-12214,12525,-12329,12397,-12303,12371,-12411,12588,-12607]],
[[13105,-13395,13314,-13487,13482,-13468,13484,-13400,13382,-13398,13312,-13303,13304,-13222,13178,-13211,13056,-13077,13142,-13056,13197,-12978,13273,-12964,13293,-12883,13191,-12883,13071,-12996,12988,-12949,12940,-13048,13105,-13395]],
[[14071,-18144,14282,-18180,14489,-18153,14124,-18071,14043,-18104,14071,-18144]],
[[28790,-11203,28908,-11228,28991,-11299,29032,-11228,28908,-11063,28790,-11203]],
[[33158,-23010,33273,-23084,33390,-23201,33427,-23142,33540,-23129,33468,-23063,33519,-23012,33505,-22973,33439,-22962,33504,-22916,33578,-22944,33512,-22870,33375,-22824,33429,-22702,33373,-22731,33321,-22839,33158,-23010]],
[[26153,-18337,26064,-18567,26267,-18717,26569,-18788,26971,-18994,27274,-19060,27803,-19388,28257,-19370,28186,-19241,27846,-19187,27903,-19069,28583,-19318,28721,-19525,28834,-19506,28924,-19755,28876,-19898,28815,-19872,28796,-20102,28825,-20384,28933,-20327,28961,-20224,29056,-20248,29151,-20370,29070,-20468,29122,-20534,29084,-20642,29160,-20679,29217,-20618,29203,-20708,29311,-20792,29363,-20750,29382,-20584,29321,-20496,29132,-20478,29278,-20398,29226,-20374,29231,-20248,29467,-20304,29874,-20224,30077,-20266,30101,-20213,30049,-20172,29916,-20152,29869,-20107,29860,-20013,29968,-19980,29954,-19905,30025,-19802,30143,-19811,30172,-19759,30295,-19764,30328,-19830,30366,-19802,30569,-19802,30834,-19680,31046,-19656,31287,-19703,31387,-19792,31528,-19844,31377,-19647,31103,-19551,31027,-19440,30957,-19511,30848,-19496,30833,-19537,30484,-19628,30342,-19607,30214,-19520,29992,-19529,30025,-19323,29916,-19304,29940,-19426,29770,-19388,29770,-19281,29864,-19158,29718,-19196,29599,-19105,29694,-18924,29567,-18881,29543,-19027,29321,-18927,29296,-18872,29343,-18755,29141,-18603,28959,-18629,28800,-18706,28749,-18670,28631,-18689,28768,-18783,28536,-18828,28489,-18759,28342,-18802,28323,-18886,28517,-18989,28758,-18952,28669,-19140,28749,-19177,28796,-19379,28754,-19276,28540,-19227,28299,-19006,28040,-18886,28092,-18750,28219,-18706,28182,-18572,28026,-18581,27803,-18792,27851,-18872,27689,-18898,27501,-18853,27756,-18703,27841,-18377,27605,-18182,27397,-18248,27000,-18041,27368,-18063,26986,-17924,26990,-17717,26872,-17924,26721,-17905,26640,-18135,26461,-18084,26281,-18147,26092,-18037,26040,-18117,26026,-18243,26153,-18337]],
[[29006,-11298,29053,-11359,29044,-11464,29132,-11484,29145,-11305,29205,-11187,29093,-11249,29021,-11243,29006,-11298]],
[[57161,-25201,57205,-25221,57245,-25334,57221,-25377,57285,-25361,57285,-25138,57247,-25017,57159,-25066,57161,-25201]],
[[15030,-15314,15098,-15446,15257,-15523,15387,-15663,15599,-15707,15562,-15655,15365,-15598,15259,-15413,15235,-15339,15259,-15295,15206,-15221,15128,-15242,15110,-15286,15065,-15281,15030,-15314]],
[[14666,-14852,14735,-14918,14914,-14899,15026,-14698,15204,-14588,15102,-14442,14957,-14534,14955,-14706,14914,-14790,14853,-14814,14769,-14784,14666,-14852]],
[[14641,-12886,14687,-12937,14781,-12964,14786,-12887,14736,-12880,14783,-12874,14774,-12790,14664,-12742,14628,-12797,14641,-12886]],
[[33378,38246,33414,38183,33384,38139,33417,38130,33488,38289,33563,38284,33533,38378,33388,38336,33378,38246]],
[[-20914,-676,-20890,-734,-20892,-666,-20822,-537,-20753,-504,-20800,-431,-20736,-358,-20658,-351,-20645,-394,-20576,-420,-20512,-354,-20544,-273,-20520,-189,-20602,-83,-20618,46,-20586,179,-20457,285,-20395,438,-20477,348,-20474,288,-20615,169,-20626,138,-20642,-51,-20545,-189,-20572,-267,-20540,-358,-20574,-401,-20634,-387,-20657,-330,-20763,-361,-20826,-440,-20789,-492,-20836,-522,-20914,-676]],
[[-20084,-68,-19882,-38,-19818,-127,-19806,-27,-19861,94,-19943,133,-20084,-68]],
[[-21274,-637,-21223,-719,-21081,-556,-21197,-546,-21255,-574,-21274,-637]],
[[-19532,273,-19487,150,-19319,156,-19209,112,-19148,43,-19171,-28,-19127,-46,-19045,-207,-18961,-170,-18868,-181,-18856,-149,-19032,29,-18994,198,-18938,200,-18812,302,-18688,316,-18695,349,-18830,346,-18880,455,-19047,578,-19143,740,-19279,691,-19376,501,-19448,504,-19483,467,-19532,273]],
[[-21741,-1931,-21588,-1754,-21504,-1490,-21444,-1486,-21453,-1459,-21313,-1392,-21157,-1225,-21102,-1132,-21261,-1301,-21529,-1459,-21619,-1725,-21741,-1931]],
[[-28517,-5829,-28397,-5830,-28241,-5750,-28142,-5827,-28074,-5813,-27816,-5623,-27733,-5500,-27724,-5720,-27685,-5743,-27071,-5683,-26615,-5496,-26575,-5608,-26446,-5714,-26076,-5715,-25827,-5654,-25742,-5428,-25569,-5389,-25278,-5540,-24822,-5520,-24733,-5492,-24669,-5412,-24494,-5425,-24168,-5239,-24086,-5143,-24082,-5030,-24028,-5008,-24095,-5024,-24103,-4988,-24040,-4911,-23939,-4911,-23914,-4856,-23943,-4814,-24314,-4816,-24398,-4912,-24537,-5232,-24712,-5439,-24810,-5488,-24906,-5495,-24993,-5453,-25242,-5472,-25517,-5352,-25713,-5356,-25817,-5432,-25795,-5496,-25838,-5583,-26011,-5540,-26090,-5483,-26413,-5547,-26455,-5461,-26360,-5436,-26373,-5408,-26812,-5315,-27021,-5200,-27263,-5171,-27342,-5206,-27317,-5264,-27130,-5289,-26974,-5399,-27164,-5348,-27262,-5387,-27416,-5279,-27475,-5283,-27539,-5418,-27665,-5322,-27747,-5332,-28024,-5498,-28261,-5534,-28422,-5708,-28450,-5792,-28517,-5829]],
[[-25949,-5121,-25924,-5154,-25845,-5120,-25623,-5126,-25195,-4965,-25122,-5093,-25130,-5157,-24945,-5160,-24852,-5119,-24874,-5075,-24811,-5003,-24666,-4964,-24589,-4853,-24625,-4792,-24623,-4857,-24686,-4880,-24898,-4793,-24955,-4827,-25030,-4810,-25273,-4863,-25361,-4909,-25621,-4916,-25664,-5019,-25949,-5121]],
[[-22936,-3990,-22839,-4086,-22919,-4207,-22868,-4273,-22812,-4239,-22799,-4086,-22690,-4120,-22698,-3919,-22638,-3806,-22758,-3851,-22802,-3914,-22906,-3936,-22936,-3990]],
[[-23256,-4223,-23174,-4298,-23012,-4282,-23127,-4066,-23165,-4060,-23239,-4126,-23256,-4223]],
[[-22456,-3610,-22392,-3659,-22422,-3754,-22377,-3772,-22360,-3658,-22297,-3642,-22277,-3558,-22344,-3489,-22456,-3610]],
[[-15744,-152,-15531,-296,-15351,-329,-15297,-406,-15126,-342,-15238,-235,-15415,-201,-15670,-78,-15722,-89,-15744,-152]],
[[-12920,-1902,-12625,-2249,-12517,-2439,-12399,-2517,-12363,-2638,-12230,-2773,-11956,-3191,-11884,-3226,-11880,-3276,-11597,-3560,-11542,-3489,-11678,-3314,-11826,-3202,-11949,-2917,-12015,-2860,-12079,-2727,-12196,-2654,-12304,-2496,-12451,-2380,-12777,-1994,-12909,-1870,-12920,-1902]],
[[-16022,-1583,-15974,-1673,-15986,-1915,-15949,-2089,-15898,-2158,-15780,-2125,-15736,-2210,-15664,-2204,-15662,-2161,-15536,-2128,-15517,-2068,-15404,-2032,-15366,-2109,-15301,-2078,-15151,-2219,-15131,-2169,-15191,-2132,-15200,-2052,-15038,-1957,-14984,-1980,-15008,-2032,-14969,-2029,-14825,-1891,-14900,-1845,-14867,-1813,-14997,-1853,-15149,-1822,-15127,-1796,-15187,-1740,-15149,-1592,-15114,-1587,-15078,-1651,-15050,-1640,-15111,-1531,-15243,-1543,-15218,-1427,-15125,-1382,-15051,-1445,-15070,-1519,-15001,-1561,-14839,-1510,-14821,-1438,-14834,-1371,-14922,-1356,-14963,-1355,-14957,-1408,-15009,-1418,-15025,-1323,-15086,-1299,-14980,-1212,-15055,-1186,-15003,-1169,-15083,-1116,-15058,-1031,-15108,-1030,-15166,-928,-15158,-853,-15222,-739,-15324,-851,-15325,-898,-15251,-987,-15319,-1066,-15499,-1057,-15638,-1252,-15785,-1140,-15870,-1175,-15858,-1210,-15999,-1471,-16022,-1583]],
[[-17445,687,-17404,568,-17312,488,-17371,397,-17347,380,-17226,362,-17034,404,-16976,472,-16897,421,-16844,430,-16759,362,-16897,555,-17257,613,-17349,683,-17445,687]],
[[-18370,578,-18027,738,-17762,810,-17534,710,-17724,851,-17791,832,-17828,867,-18168,738,-18370,578]],
[[-11436,-5132,-11288,-5285,-11121,-5377,-11167,-5488,-11041,-5607,-11029,-5751,-10804,-5773,-10861,-5726,-10836,-5711,-10877,-5599,-10844,-5460,-11029,-5219,-11170,-5154,-11382,-5134,-11418,-5077,-11436,-5132]],
[[-12121,-4661,-12059,-4729,-12051,-4791,-11974,-4854,-11867,-4849,-11838,-4814,-11900,-4795,-11970,-4670,-12082,-4641,-12121,-4661]],
[[-11593,-3563,-11364,-3759,-11282,-3789,-11542,-3489,-11593,-3563]],
[[-9990,-9029,-9960,-9368,-9794,-9448,-9789,-9408,-9867,-9343,-9838,-9250,-9869,-9062,-9925,-9082,-9929,-9030,-9990,-9029]],
[[-8588,-10667,-8403,-10806,-8474,-10842,-8543,-11098,-8419,-11138,-8534,-11168,-8549,-11266,-8508,-11237,-8525,-11201,-8396,-11157,-8322,-11181,-8293,-11155,-8220,-11202,-8308,-11225,-8300,-11245,-8144,-11207,-8055,-11248,-7974,-11251,-7968,-11278,-7961,-11233,-7899,-11198,-7956,-11217,-8027,-11172,-7971,-11161,-8035,-11140,-7982,-11076,-7889,-11070,-8002,-11064,-8031,-10929,-7934,-11029,-7895,-11009,-7789,-11099,-7762,-11095,-7757,-11064,-7686,-11085,-7651,-11059,-7766,-10994,-7748,-10969,-7821,-10909,-7858,-10920,-7924,-10848,-8002,-10823,-8000,-10869,-8123,-10869,-8069,-10794,-8021,-10832,-8038,-10793,-8168,-10744,-8158,-10713,-8247,-10642,-8264,-10702,-8201,-10765,-8279,-10860,-8316,-10839,-8254,-10786,-8258,-10760,-8271,-10794,-8313,-10774,-8330,-10839,-8376,-10812,-8324,-10869,-8349,-10982,-8376,-10946,-8354,-10896,-8440,-10930,-8423,-10888,-8453,-10860,-8413,-10847,-8386,-10732,-8465,-10701,-8475,-10664,-8445,-10653,-8472,-10604,-8554,-10606,-8588,-10667]],
[[-4897,-13798,-4779,-13872,-4671,-13893,-4451,-14088,-4400,-14157,-4434,-14198,-4333,-14211,-4346,-14270,-4450,-14257,-4353,-14339,-4316,-14343,-4300,-14240,-4109,-14229,-4064,-14165,-3970,-14159,-3943,-14128,-3929,-14158,-3906,-14130,-3870,-14148,-3887,-14096,-3855,-14056,-3774,-14115,-3757,-14076,-3721,-14080,-3807,-14037,-3817,-13975,-3903,-13948,-3858,-14027,-3916,-14074,-4017,-14018,-4060,-13959,-4012,-13913,-4221,-13760,-4345,-13559,-4405,-13566,-4435,-13634,-4583,-13668,-4755,-13645,-4781,-13603,-4835,-13688,-4762,-13722,-4812,-13782,-4840,-13714,-4893,-13751,-4897,-13798]],
[[-4340,-13503,-4301,-13478,-4135,-13514,-3953,-13491,-3930,-13524,-3983,-13533,-3901,-13565,-3920,-13617,-3969,-13583,-3969,-13705,-3936,-13650,-3911,-13686,-3871,-13676,-3904,-13722,-3968,-13734,-3935,-13787,-4059,-13752,-3988,-13808,-3908,-13815,-3915,-13897,-3861,-13816,-3821,-13826,-3784,-13782,-3726,-13799,-3670,-13687,-3706,-13676,-3685,-13636,-3776,-13643,-3796,-13596,-3750,-13569,-3796,-13577,-3838,-13505,-3905,-13491,-3891,-13457,-4039,-13345,-4169,-13318,-4240,-13346,-4340,-13503]],
[[-8134,-12641,-7872,-12759,-7928,-12961,-7841,-13039,-7794,-13017,-7899,-12914,-7847,-12810,-7855,-12718,-8114,-12600,-8134,-12641]],
[[-9734,-11011,-9681,-11090,-9582,-11126,-9418,-11331,-9341,-11377,-9281,-11352,-9253,-11417,-9188,-11406,-9297,-11494,-9256,-11570,-9315,-11631,-9327,-11708,-9220,-12000,-9104,-12050,-9093,-12100,-9132,-12146,-9084,-12113,-9073,-12076,-8965,-12139,-8850,-12139,-8761,-12292,-8693,-12334,-8680,-12381,-8585,-12406,-8560,-12471,-8455,-12518,-8421,-12482,-8351,-12508,-8374,-12611,-8453,-12654,-8516,-12644,-8530,-12698,-8490,-12805,-8518,-12894,-8486,-12990,-8423,-12919,-8355,-12939,-8338,-12993,-8214,-12776,-8251,-12706,-8191,-12700,-8212,-12600,-8144,-12631,-8114,-12600,-8278,-12473,-8076,-12470,-8047,-12260,-8128,-12250,-8129,-12292,-8189,-12325,-8202,-12272,-8166,-12255,-8184,-12221,-8151,-12169,-8186,-12173,-8211,-12087,-8339,-11978,-8350,-11931,-8567,-11871,-8533,-11698,-8582,-11675,-8555,-11704,-8599,-11718,-8754,-11482,-8807,-11551,-8851,-11555,-8969,-11463,-9157,-11227,-9307,-11173,-9266,-11060,-9138,-11134,-9148,-11059,-9194,-11039,-9125,-11015,-9121,-10851,-9230,-10829,-9354,-10752,-9420,-10754,-9424,-10726,-9410,-10700,-9246,-10730,-9210,-10671,-9358,-10692,-9474,-10501,-9528,-10511,-9584,-10619,-9591,-10777,-9567,-10828,-9694,-10864,-9681,-10935,-9734,-11011]],
[[-9205,-10684,-9117,-10653,-9171,-10706,-9009,-10743,-9007,-10805,-9121,-10851,-9125,-11015,-9033,-11048,-8951,-11162,-8827,-11156,-8863,-11104,-8723,-11163,-8757,-11035,-8686,-11058,-8666,-11104,-8543,-11098,-8474,-10842,-8532,-10781,-8616,-10781,-8621,-10848,-8757,-10766,-8872,-10797,-8912,-10733,-8901,-10647,-8770,-10577,-8852,-10549,-8788,-10543,-8796,-10519,-9040,-10561,-9037,-10585,-9067,-10561,-9075,-10602,-9111,-10594,-9130,-10644,-9205,-10684]],
[[-740,-12261,-697,-12291,-562,-12184,-509,-12115,-520,-12007,-604,-12003,-683,-12045,-666,-12126,-737,-12160,-740,-12261]],
[[1497,-12245,1582,-12272,1648,-12358,1706,-12342,1631,-12177,1512,-12175,1497,-12245]],
[[1056,-12088,1071,-12156,1189,-12155,1382,-12044,1393,-11941,1367,-11914,1315,-11930,1231,-12058,1100,-12013,1056,-12088]],
[[-231,-11206,-40,-11377,122,-11387,1,-11187,55,-11131,51,-11049,-74,-10903,-198,-10991,-190,-11120,-231,-11206]],
[[105,-10744,182,-10807,315,-10760,340,-10816,310,-10907,247,-10931,166,-10890,120,-10968,264,-11038,261,-11090,306,-11146,409,-11156,426,-11065,340,-10864,346,-10725,298,-10595,179,-10600,105,-10744]],
[[520,-10592,727,-10661,866,-10595,910,-10533,792,-10414,677,-10372,568,-10450,520,-10592]],
[[2978,-10292,3172,-10350,3261,-10321,3294,-10259,3203,-10206,3109,-10311,3135,-10180,3058,-10107,2991,-10160,2978,-10292]],
[[4198,-11130,4216,-11237,4320,-11340,4464,-11321,4523,-11356,4489,-11427,4562,-11424,4627,-11366,4591,-11275,4676,-11200,4663,-11087,4565,-10966,4262,-11059,4198,-11130]],
[[3862,-11317,3964,-11408,3997,-11502,3969,-11561,4000,-11598,4080,-11588,4213,-11455,4158,-11320,4057,-11212,3940,-11221,3883,-11254,3862,-11317]],
[[3708,-11044,3749,-11109,3832,-11118,3863,-11027,3840,-10931,3769,-10911,3724,-10935,3708,-11044]],
[[2323,-11894,2464,-12103,2543,-12144,2621,-12245,2753,-12275,2939,-12245,3018,-12217,3123,-12104,3096,-12071,3022,-12071,3034,-11989,2800,-11801,2555,-11710,2508,-11662,2422,-11708,2323,-11894]],
[[2435,-10797,2553,-10781,2632,-10846,2604,-10975,2518,-11044,2510,-11096,2533,-11130,2628,-11136,2707,-10822,2771,-10720,2689,-10610,2597,-10593,2460,-10669,2435,-10797]],
[[1895,-10440,1944,-10487,2030,-10462,2114,-10497,2190,-10467,2215,-10374,2291,-10365,2321,-10395,2339,-10346,2268,-10266,2138,-10337,1968,-10289,1898,-10365,1895,-10440]],
[[2458,-10273,2509,-10386,2564,-10418,2612,-10350,2546,-10221,2491,-10225,2458,-10273]],
[[-4265,-10408,-4012,-10507,-3799,-10526,-3870,-10478,-4089,-10441,-4191,-10379,-4265,-10408]],
[[-2855,-9550,-2656,-9546,-2528,-9284,-2831,-9288,-2680,-9368,-2799,-9407,-2790,-9468,-2855,-9550]],
[[-2496,-9649,-2437,-9712,-2366,-9645,-2268,-9619,-2223,-9672,-2212,-9619,-2135,-9639,-2127,-9499,-2029,-9400,-2143,-9385,-2300,-9496,-2376,-9638,-2421,-9650,-2479,-9598,-2496,-9649]],
[[-1958,-9511,-1509,-9171,-1382,-9145,-1214,-9198,-1079,-9193,-1277,-9103,-1430,-9079,-1617,-9165,-1837,-9353,-1958,-9511]],
[[8758,-15333,8964,-15815,9079,-15980,9212,-16097,8758,-15333]],
[[9128,-15601,9315,-15937,9549,-16107,9373,-15910,9151,-15578,9128,-15601]],
[[8637,-14059,8670,-14369,8653,-14644,8660,-14688,8723,-14704,8742,-14795,8765,-14701,8745,-14327,8678,-13960,8637,-14059]],
[[8647,-14938,8678,-15014,8790,-15105,9150,-15221,9111,-15167,8910,-15126,8796,-15046,8743,-14831,8680,-14846,8647,-14938]],
[[7486,-11891,7532,-12050,7598,-12113,7608,-12217,7672,-12294,7671,-12357,7982,-13038,8048,-13092,8356,-13572,8705,-13828,8713,-13762,8598,-13691,8365,-13443,8180,-13115,8067,-12997,8070,-12895,7971,-12693,7863,-12571,7688,-12193,7611,-12126,7655,-12106,7584,-11839,7581,-11960,7486,-11891]],
[[6934,-13155,6965,-13154,6990,-13247,7123,-13279,7197,-13229,7122,-13423,7271,-13548,7371,-13386,7498,-13292,7414,-13225,7309,-13041,7251,-13047,7142,-13149,6958,-13117,6934,-13155]],
[[7988,-13546,8054,-13722,8113,-13741,8087,-13698,8120,-13629,8100,-13462,8064,-13396,7988,-13546]],
[[6650,-13646,6691,-13698,6828,-13712,6975,-13785,7105,-13770,7199,-13811,7223,-13920,7281,-13920,7338,-13860,7357,-13905,7487,-13948,7536,-14007,7661,-14026,7752,-14120,7961,-14197,8029,-14272,7991,-14456,8113,-14800,8317,-15222,8455,-15763,8784,-16196,9011,-16363,9185,-16560,9203,-16537,9112,-16431,8826,-16206,8499,-15767,8339,-15175,8155,-14807,8089,-14553,8020,-14431,8075,-14226,8165,-14135,8243,-14347,8417,-14447,8362,-14231,8303,-14145,8281,-13982,8117,-13856,8113,-13800,8098,-13786,8134,-13997,8108,-14164,8072,-14189,7963,-14164,7924,-14106,7791,-14077,7719,-13982,7410,-13870,7361,-13812,7316,-13803,7273,-13841,7242,-13777,7098,-13730,6962,-13756,6845,-13682,6716,-13660,6655,-13587,6650,-13646]],
[[5239,-13890,5266,-13928,5389,-13953,5468,-14019,5457,-14061,5516,-14090,5528,-14184,5444,-14274,5495,-14349,5519,-14331,5482,-14308,5527,-14312,5496,-14402,5529,-14425,5570,-14343,5546,-14301,5568,-14316,5602,-14270,5539,-14163,5598,-14130,5611,-14078,5677,-14183,5756,-14190,5813,-14258,5763,-14341,5783,-14366,5951,-14333,5885,-14170,5803,-14085,5735,-14092,5698,-14029,5714,-13994,5806,-13987,5875,-13902,5872,-13845,5924,-13867,5875,-13792,5956,-13740,6167,-13783,6126,-14036,6206,-14088,6212,-14128,6192,-14199,6144,-14212,6168,-14274,6244,-14231,6277,-14150,6303,-14164,6292,-14236,6725,-14050,6959,-14024,6969,-13963,6824,-13876,6816,-13831,6732,-13774,6647,-13780,6549,-13720,6393,-13692,6428,-13811,6369,-13776,6310,-13827,6317,-13702,6127,-13675,6178,-13639,6154,-13582,6243,-13526,6153,-13502,6164,-13457,6145,-13528,6062,-13510,6042,-13418,6067,-13391,6152,-13423,6242,-13398,6334,-13411,6345,-13461,6521,-13429,6761,-13473,6785,-13510,6729,-13588,6743,-13619,6938,-13657,7005,-13539,6870,-13475,6817,-13532,6830,-13476,6732,-13397,6508,-13369,6504,-13327,6415,-13308,6415,-13333,6369,-13331,6384,-13308,6273,-13205,6187,-13207,6170,-13170,6201,-13166,6206,-13124,6112,-13177,6085,-13123,6153,-13071,6072,-13119,5999,-13080,5991,-13015,6024,-12988,6036,-13014,6168,-13006,6244,-12945,6143,-12817,6064,-12771,6035,-12653,6057,-12695,6150,-12693,6192,-12831,6289,-12850,6268,-12990,6420,-13160,6500,-13184,6645,-13137,6874,-13149,6891,-13120,6803,-12998,7010,-13100,7039,-13064,7002,-13034,6998,-12971,6926,-12942,6997,-12908,7114,-12956,7126,-12921,7208,-12915,7234,-12883,7153,-12823,7142,-12775,7329,-12790,7403,-12844,7468,-12832,7534,-12871,7507,-12764,7416,-12666,7423,-12632,7448,-12669,7473,-12627,7455,-12583,7389,-12564,7250,-12362,7322,-12257,7297,-12221,7338,-12207,7346,-12127,7168,-11971,7264,-11872,7119,-11782,7077,-11693,6997,-11666,7021,-11648,6983,-11590,6890,-11616,6793,-11520,6744,-11520,6658,-11413,6626,-11441,6639,-11487,6571,-11450,6546,-11470,6511,-11428,6593,-11394,6532,-11364,6354,-11450,6340,-11489,6317,-11441,6346,-11376,6273,-11362,6290,-11344,6255,-11337,6282,-11310,6231,-11307,6186,-11382,6266,-11402,6228,-11439,6268,-11446,6274,-11491,6226,-11583,6151,-11625,6135,-11519,6074,-11488,6053,-11512,6082,-11569,6028,-11538,6012,-11475,6050,-11448,5967,-11470,5978,-11551,5891,-11485,5861,-11503,5796,-11412,5888,-11330,6093,-11360,6062,-11438,6171,-11426,6125,-11284,5941,-11272,5993,-11226,5922,-11143,5872,-11138,5820,-11227,5719,-11299,5674,-11259,5718,-11216,5674,-11233,5671,-11152,5624,-11157,5562,-11261,5517,-11207,5492,-11222,5408,-11495,5506,-11529,5512,-11597,5436,-11809,5371,-11843,5357,-11964,5293,-12004,5398,-12066,5430,-12032,5494,-12047,5518,-12137,5637,-12150,5618,-12190,5491,-12199,5442,-12247,5443,-12406,5576,-12434,5605,-12503,5523,-12661,5670,-12703,5719,-12761,5579,-12869,5596,-12907,5705,-12929,5724,-12860,5760,-12891,5819,-12876,5909,-12944,5935,-12918,5916,-12881,6046,-12819,6175,-12927,6117,-12957,5996,-12920,5935,-13047,5880,-13063,5928,-13079,5760,-13229,5772,-13298,5690,-13334,5640,-13295,5599,-13313,5544,-13390,5557,-13423,5651,-13369,5598,-13469,5550,-13716,5487,-13777,5406,-13707,5448,-13643,5295,-13673,5239,-13890]],
[[8925,-13324,9077,-13664,9128,-14267,9226,-14534,9349,-14712,9671,-15051,9905,-15229,10114,-15474,10138,-15456,9986,-15259,9534,-14882,9263,-14540,9173,-14336,9142,-13909,9070,-13567,8925,-13324]],
[[-8071,-13350,-7958,-13377,-7941,-13469,-8011,-13481,-8027,-13540,-7995,-13638,-7947,-13664,-7860,-13600,-7903,-13424,-7813,-13316,-7758,-13299,-7731,-13361,-7647,-13367,-7637,-13336,-7509,-13401,-7419,-13517,-7517,-13553,-7490,-13590,-7516,-13812,-7440,-13861,-7403,-13986,-7354,-14014,-7239,-13981,-7170,-14032,-7038,-14010,-6960,-14098,-6765,-14209,-6746,-14254,-6688,-14261,-6764,-14374,-6760,-14442,-6680,-14366,-6632,-14464,-6516,-14542,-6464,-14499,-6411,-14507,-6473,-14477,-6458,-14429,-6570,-14349,-6524,-14234,-6345,-14253,-6398,-14220,-6426,-14143,-6448,-14168,-6480,-14121,-6489,-14012,-6556,-13990,-6512,-13992,-6522,-13959,-6599,-13978,-6578,-13905,-6537,-13889,-6615,-13791,-6681,-13772,-6630,-13690,-6530,-13576,-6402,-13621,-6407,-13543,-6359,-13475,-6224,-13473,-6167,-13531,-6148,-13503,-6134,-13564,-6193,-13633,-6178,-13670,-6123,-13651,-6083,-13505,-6141,-13390,-6125,-13329,-6090,-13376,-5930,-13445,-5877,-13434,-5827,-13480,-5743,-13487,-5716,-13445,-5759,-13463,-5845,-13427,-5763,-13382,-5719,-13428,-5789,-13340,-5922,-13236,-5980,-13105,-5959,-13087,-6018,-13045,-6152,-13045,-6202,-13097,-6261,-13087,-6266,-13041,-6342,-13029,-6356,-12992,-6428,-13022,-6444,-13002,-6445,-13041,-6534,-13042,-6539,-13018,-6464,-12969,-6123,-13015,-6015,-12975,-5996,-13001,-5794,-12979,-5742,-12943,-5963,-12950,-6130,-12879,-6156,-12740,-6112,-12643,-6166,-12702,-6251,-12684,-6402,-12537,-6503,-12380,-6488,-12363,-6224,-12518,-6182,-12570,-6043,-12554,-5996,-12581,-5952,-12527,-6155,-12312,-6221,-12302,-6335,-12214,-6397,-12226,-6442,-12119,-6526,-12109,-6692,-12214,-6750,-12176,-6901,-12181,-6961,-12273,-7010,-12281,-7147,-12168,-7263,-12160,-7303,-12199,-7324,-12123,-7275,-12061,-7204,-12084,-7274,-11852,-7296,-11855,-7308,-11903,-7269,-11915,-7247,-12004,-7278,-12040,-7302,-12021,-7314,-12092,-7352,-12089,-7391,-11963,-7397,-12004,-7475,-12034,-7548,-11979,-7528,-12100,-7645,-12215,-7621,-12280,-7662,-12411,-7627,-12464,-7675,-12519,-7592,-12623,-7497,-12652,-7479,-12721,-7410,-12741,-7420,-12806,-7371,-12906,-7477,-12831,-7568,-12829,-7702,-12976,-7841,-13039,-7818,-13122,-7895,-13300,-7969,-13310,-7995,-13256,-8039,-13258,-8071,-13350],[-6162,-13204,-6158,-13107,-5993,-13094,-5968,-13158,-6005,-13213,-5976,-13238,-6045,-13283,-5916,-13246,-5916,-13338,-5875,-13386,-5949,-13408,-6085,-13363,-6100,-13324,-6056,-13294,-6096,-13290,-6082,-13248,-6162,-13204],[-6691,-13155,-6561,-13153,-6437,-13096,-6361,-13106,-6352,-13161,-6272,-13201,-6216,-13163,-6174,-13232,-6213,-13292,-6372,-13280,-6388,-13305,-6203,-13365,-6209,-13438,-6384,-13449,-6493,-13312,-6688,-13226,-6691,-13155],[-6877,-13311,-6842,-13281,-6724,-13304,-6706,-13400,-6607,-13424,-6619,-13475,-6656,-13479,-6591,-13596,-6608,-13648,-6666,-13682,-6705,-13657,-6764,-13665,-6849,-13580,-6841,-13524,-6761,-13563,-6788,-13510,-6720,-13557,-6693,-13508,-6737,-13497,-6743,-13457,-6805,-13474,-6772,-13362,-6824,-13373,-6877,-13311]],
[[-1420,-13154,-1414,-13302,-1365,-13312,-937,-13048,-841,-13158,-858,-13201,-778,-13171,-751,-13229,-840,-13316,-939,-13300,-980,-13387,-969,-13640,-1060,-13673,-1056,-13706,-986,-13691,-940,-13632,-890,-13653,-565,-13590,-472,-13663,-516,-13725,-619,-13761,-652,-13858,-380,-13938,-360,-13889,-305,-13889,-335,-13851,-263,-13842,-319,-13785,-288,-13793,-267,-13749,-83,-13947,-42,-13913,-87,-13916,-220,-13742,-315,-13724,-325,-13658,-274,-13517,-243,-13493,-187,-13515,-104,-13454,-136,-13266,-196,-13183,-153,-13184,-156,-13146,-209,-13153,-228,-13120,-218,-13052,-156,-13043,-55,-13180,87,-13175,120,-13296,87,-13328,116,-13370,211,-13379,242,-13347,310,-13488,401,-13409,432,-13417,435,-13494,475,-13486,441,-13377,464,-13305,548,-13421,631,-13473,623,-13550,564,-13560,598,-13644,551,-13676,545,-13767,464,-13836,481,-13942,423,-13940,370,-13972,360,-14005,375,-13977,469,-13974,488,-13955,495,-13902,479,-13836,561,-13780,566,-13691,622,-13653,594,-13580,637,-13562,650,-13447,804,-13451,777,-13383,798,-13364,764,-13344,736,-13391,601,-13394,642,-13376,580,-13319,583,-13170,551,-13152,579,-13103,648,-13076,630,-13123,689,-13130,687,-13095,755,-13120,723,-13076,756,-13025,732,-13001,841,-13032,858,-13010,856,-12978,760,-12944,807,-12928,906,-12956,975,-13106,1053,-13151,1118,-13128,1250,-12993,1384,-13042,1497,-13146,1471,-13065,1432,-13070,1383,-13012,1415,-12872,1381,-12759,1434,-12770,1535,-12677,1713,-12696,1665,-12588,1601,-12543,1603,-12444,1563,-12473,1575,-12416,1536,-12427,1512,-12505,1468,-12440,1210,-12293,1158,-12289,1149,-12329,1237,-12372,1160,-12402,1038,-12372,949,-12293,800,-12291,769,-12242,1075,-11928,1036,-11869,892,-11819,932,-11674,896,-11458,1112,-11389,1285,-11467,1410,-11394,1534,-11518,1637,-11521,1653,-11457,1574,-11304,1617,-11182,1598,-11135,1561,-11122,1576,-11230,1547,-11313,1629,-11454,1607,-11499,1514,-11473,1422,-11359,1290,-11415,1070,-11350,882,-11408,838,-11521,890,-11652,856,-11823,897,-11875,1031,-11915,871,-12106,806,-12133,692,-12097,488,-11863,274,-11747,23,-11715,-67,-11739,-144,-11795,-351,-12103,-328,-12318,-434,-12368,-472,-12462,-755,-12486,-1030,-12592,-1159,-12682,-1179,-12737,-1248,-12760,-1250,-12807,-1359,-12866,-1350,-12991,-1417,-13031,-1425,-13095,-1380,-13124,-1420,-13154],[-394,-12725,-385,-12652,-327,-12652,-282,-12574,-129,-12465,18,-12529,7,-12628,55,-12629,53,-12530,181,-12616,284,-12624,309,-12755,253,-12716,196,-12738,115,-12889,99,-13049,133,-13128,229,-13166,296,-13271,282,-13304,232,-13299,121,-13168,-56,-13117,-72,-13023,8,-12989,-4,-12876,46,-12802,-13,-12782,-115,-12843,-129,-12897,-91,-12964,-188,-12929,-236,-13007,-322,-12866,-306,-12774,-260,-12730,-282,-12701,-354,-12782,-394,-12725]],
[[-10132,-10005,-10076,-10054,-10090,-10219,-9975,-10349,-9916,-10286,-9876,-10295,-9868,-10245,-9924,-10242,-9905,-10197,-9767,-10174,-9634,-10224,-9501,-9993,-9405,-9954,-9360,-9892,-9335,-9952,-9275,-9980,-9295,-10079,-9365,-9994,-9377,-10057,-9282,-10198,-9197,-10062,-9095,-10043,-9132,-10025,-9226,-10064,-9235,-10029,-9194,-10022,-9257,-9998,-9248,-9962,-8976,-9990,-8968,-10027,-9056,-10003,-9001,-10036,-9049,-10088,-8941,-10178,-8894,-10159,-8989,-10089,-8979,-10046,-8761,-10035,-8733,-9953,-8783,-9872,-9052,-9699,-9171,-9706,-9190,-9745,-9278,-9736,-9301,-9764,-9386,-9703,-9369,-9631,-9429,-9692,-9597,-9595,-9628,-9612,-9577,-9657,-9448,-9692,-9470,-9790,-9396,-9737,-9343,-9782,-9423,-9923,-9590,-9913,-9645,-9870,-9663,-9767,-9718,-9800,-9777,-9741,-9832,-9787,-9913,-9773,-9918,-9744,-9960,-9863,-10009,-9870,-10065,-9965,-10132,-10005]],
[[50020,34594,50215,34510,50338,34556,50389,34612,50394,34655,50338,34708,50312,34896,50396,35159,50503,35172,50376,35242,50359,35299,50549,35413,50369,35351,50304,35440,50304,35505,50090,35527,50068,35446,50122,35432,50142,35294,50042,35267,50136,35246,50207,35320,50214,35115,50272,35192,50305,35166,50293,35015,50195,34899,50282,34646,50259,34605,50183,34586,50020,34594]],
[[40249,19591,40314,19483,40434,19564,40516,19686,40316,19756,40249,19591]],
[[40301,19779,40602,19692,40542,20154,40478,20114,40411,19871,40298,19814,40301,19779]],
[[40153,20618,40215,20539,40228,20414,40317,20324,40347,20237,40577,20201,40749,20286,40862,20258,40947,20305,40953,20374,40755,20435,40692,20516,40689,20564,40774,20681,40868,20683,40915,20737,40863,20819,40735,20909,40596,20863,40655,20752,40651,20581,40489,20460,40366,20475,40250,20644,40172,20651,40153,20618]],
[[38952,20708,39021,20361,39158,20425,39348,20241,39627,20102,39686,20138,39654,20205,39468,20344,39347,20372,39340,20415,39806,20462,39893,20542,39900,20591,39855,20695,39588,20791,39409,20931,39404,20973,39574,21067,39371,21172,39335,21307,39266,21134,39039,21176,38976,21133,39040,21035,39074,20866,38952,20708]],
[[41083,19404,41464,18812,41581,18697,41885,18542,41914,18606,41898,18679,41813,18758,42009,18703,42120,18892,42316,19014,42233,19095,42142,19123,42140,19310,42276,19284,42298,19164,42344,19112,42498,19117,42727,18947,42764,19031,42859,18962,42899,18981,42900,19078,42950,19129,42911,19303,43056,19228,43197,19336,43185,19371,43038,19342,42879,19544,42779,19564,42705,19537,42496,19621,42487,19686,42582,19701,42742,19599,43005,19642,43116,19581,43310,19579,43353,19608,43374,19776,43467,19861,43472,19909,43262,19978,43162,19948,42967,20019,42834,19957,42737,20049,42591,20017,42426,20057,42352,20123,42264,20378,42119,20533,42148,20617,42421,20695,42730,20627,42825,20645,42854,20685,42841,20731,42718,20716,42363,20904,42349,20973,42434,21011,42448,21085,42406,21183,42408,21308,42347,21341,42256,21248,42250,21091,42184,20951,42086,20844,41997,20889,41991,20957,41914,20947,41765,21027,41751,20994,41779,20940,41945,20856,42062,20723,42057,20524,42210,20301,42132,20239,42110,20091,42019,20004,41880,19965,41875,19894,41830,19874,41757,19932,41808,20005,41788,20051,41856,20123,41791,20199,41668,20215,41592,20158,41482,20208,41350,20100,41185,20126,41173,20105,41328,19996,41303,19929,41374,19641,41335,19619,41147,19687,41083,19404]],
[[-42076,-12453,-41852,-12484,-41636,-12676,-41511,-12698,-41400,-12600,-41508,-12399,-41467,-12342,-41319,-12270,-41230,-12322,-41160,-12316,-41146,-12359,-41125,-12335,-40887,-12366,-40833,-12341,-40788,-12345,-40807,-12383,-40755,-12403,-40690,-12386,-40714,-12309,-40841,-12311,-40873,-12219,-40916,-12228,-40958,-12347,-41004,-12318,-41004,-12272,-41163,-12226,-41156,-12146,-41109,-12195,-41124,-12161,-41092,-12120,-40974,-12158,-40967,-12135,-41062,-12039,-41166,-12059,-41209,-11999,-41316,-12067,-41361,-11950,-41369,-11766,-41291,-11698,-41118,-11665,-41027,-11786,-40939,-11764,-40867,-11820,-40791,-11808,-40827,-11768,-40823,-11682,-40865,-11664,-40953,-11490,-41053,-11378,-40840,-11381,-40788,-11306,-40850,-11275,-40846,-11235,-40936,-11185,-41072,-11174,-41202,-11241,-41376,-11155,-41472,-11355,-41557,-11403,-41587,-11557,-41497,-11850,-41380,-11852,-41364,-12059,-41473,-12150,-41466,-12218,-41416,-12272,-41577,-12381,-41756,-12325,-41760,-12386,-42076,-12453]],
[[12453,-3640,12620,-3704,12747,-3812,13180,-4031,13234,-3991,13334,-4013,13507,-3957,13566,-4137,13731,-4116,13861,-3934,13940,-3910,13986,-3927,14049,-4052,14289,-4058,14617,-4216,14630,-4250,14562,-4336,14568,-4372,14711,-4509,14763,-4664,14941,-4737,14980,-4802,14922,-4887,14934,-4964,14869,-5013,14866,-5137,14956,-5328,15098,-5323,15061,-5292,14972,-5311,14946,-5274,14877,-5097,15005,-4804,14969,-4725,14878,-4687,14592,-4363,14667,-4250,14630,-4194,14318,-4049,14059,-4034,14011,-3925,13930,-3891,13859,-3909,13732,-4093,13592,-4127,13545,-4073,13543,-3965,13501,-3929,13087,-3967,12621,-3675,12481,-3641,12521,-3567,12791,-3488,12934,-3529,12978,-3443,13111,-3450,13169,-3427,13206,-3323,13428,-3181,13488,-3036,13540,-3011,13682,-2799,13667,-2678,13513,-2448,13498,-2304,13266,-2124,13257,-2071,13292,-2032,13275,-1996,13233,-1969,13132,-1947,13109,-1920,13110,-1628,13300,-1566,13545,-1551,13572,-1503,13531,-1372,13577,-1294,13785,-1219,13879,-1245,13974,-1518,14123,-1506,14381,-1295,14414,-1013,14599,-786,14787,-731,14835,-630,15074,-393,15371,-423,15429,-377,15464,-268,15547,-376,15628,-385,15802,-291,15804,-180,15857,-140,16018,-330,16066,-342,16151,-270,16144,-177,16183,-93,16099,206,16222,399,16369,328,16415,344,16346,544,16477,521,16709,570,16818,531,16956,513,17238,589,17494,705,17590,711,17648,801,17755,827,17617,1074,17812,1201,18095,1046,18161,1234,18150,1315,18301,1414,18470,1235,18584,1276,18616,1372,18804,1258,18874,1341,18980,1353,19024,1446,19088,1298,19131,1289,19299,1389,19387,1478,19516,1511,19587,1593,19519,1770,19532,1880,19501,2023,19542,2100,19723,2186,19933,2184,19721,2200,19534,2112,19484,2025,19511,1539,19384,1494,19128,1299,19098,1301,19066,1440,19026,1461,18973,1432,18961,1359,18863,1356,18802,1281,18597,1387,18556,1307,18469,1254,18387,1330,18363,1406,18302,1437,18140,1321,18090,1067,17804,1226,17586,1077,17583,1037,17728,857,17629,821,17525,732,17013,547,16923,637,16875,645,16827,637,16781,580,16448,538,16332,562,16313,510,16367,368,16181,428,16162,397,16178,336,16079,203,16167,-82,16124,-187,16132,-273,16042,-329,15914,-145,15808,-85,15764,-136,15794,-270,15622,-366,15541,-338,15462,-243,15377,-399,15264,-411,15117,-368,14977,-390,14932,-445,14936,-508,14857,-564,14780,-709,14616,-747,14419,-965,14356,-1301,14119,-1487,13989,-1501,13882,-1225,13797,-1205,13579,-1252,13527,-1303,13502,-1362,13553,-1481,13541,-1537,13265,-1549,13087,-1612,13102,-1954,13175,-2061,13490,-2333,13506,-2471,13659,-2790,13566,-2940,13462,-2997,13398,-3173,13135,-3323,13088,-3417,12947,-3426,12899,-3491,12789,-3469,12505,-3551,12453,-3640]],
[[29639,32368,29751,32251,30028,32234,30146,32152,30340,32114,30427,32063,30420,32001,30475,32027,30504,31994,30478,31938,30523,31870,30511,31804,30395,31712,30479,31705,30638,31832,30829,31842,31018,31717,31056,31593,31203,31524,31273,31588,31510,31539,31565,31468,31503,31353,31559,31351,31562,31313,31524,31261,31447,31259,31393,31188,31448,31329,31377,31318,31356,31224,31230,31078,31226,31026,31288,31019,31292,30930,31394,31076,31439,31069,31473,31160,31589,31183,31704,31118,31919,31148,31960,31059,32080,31094,32493,30951,32466,30819,32276,30810,32263,30742,32318,30648,32387,30623,32258,30405,32289,30280,32323,30266,32296,30359,32316,30425,32405,30527,32503,30530,32474,30309,32583,30332,32540,30379,32549,30487,32732,30631,32753,30733,32631,30829,32589,30998,32500,31029,32388,31132,32296,31357,32050,31313,31917,31491,31794,31550,31643,31505,31448,31668,31240,31658,31115,31738,31184,31954,31271,31983,31308,32043,31343,32208,31195,32135,31195,32063,31125,32037,31004,31849,30953,31846,30888,31858,30870,31935,30806,31964,30783,31933,30733,31956,30626,31922,30674,31994,30549,32055,30589,32159,30635,32161,30571,32199,30603,32384,30565,32391,30516,32293,30416,32236,30142,32323,30122,32462,30083,32473,30024,32382,29676,32401,29639,32368]],
[[1467,9910,1537,9777,1634,9917,1718,9889,1971,9940,1924,9977,1745,9973,1739,10131,1667,10136,1603,10099,1519,10108,1467,9910]],
[[7406,29136,7412,28999,7493,28888,7480,28824,7580,28765,7640,28826,7668,28935,7625,29056,7530,29177,7406,29136]],
[[49547,-28232,49632,-28334,49819,-28309,49930,-28365,50010,-28345,50025,-28443,50108,-28529,50180,-28543,50556,-28490,50583,-28399,50426,-28292,50365,-28338,50288,-28326,50248,-28280,50248,-28121,50097,-28046,50065,-27930,50125,-27945,50291,-27884,50350,-27812,50350,-27676,50236,-27729,50213,-27785,50028,-27760,49897,-27692,49775,-27751,49681,-27968,49554,-28071,49547,-28232]],
[[16360,-15206,16457,-15283,16429,-15362,16446,-15492,16533,-15645,16620,-15714,16693,-15912,16589,-16342,16615,-16520,17145,-16509,17294,-16248,17936,-16195,18104,-16242,18286,-16384,18587,-16549,18809,-16623,18999,-16594,19089,-16491,19024,-16409,19062,-16291,19359,-16010,19535,-15932,19717,-16052,19823,-16064,19982,-16013,20044,-16096,20384,-16245,20390,-16301,20359,-16339,20268,-16334,20185,-16254,19930,-16162,19836,-16164,19803,-16233,19589,-16229,19465,-16376,19382,-16666,19405,-16726,19677,-16738,19673,-16502,19703,-16438,19801,-16492,19810,-16563,19723,-16733,19674,-17103,19770,-17188,19827,-17309,19964,-17388,20157,-17406,20653,-17314,20889,-17418,20877,-17198,20778,-16978,20700,-16970,20648,-16913,20676,-16839,20813,-16757,20886,-16755,21036,-16871,21155,-17107,21192,-17311,21315,-17314,21530,-17571,21564,-17545,21634,-17559,21677,-17631,21577,-17792,21587,-17877,21642,-17949,21849,-18046,22117,-18113,22617,-18191,22486,-18096,22183,-18054,22123,-17991,21940,-17955,21809,-17821,21786,-17732,21833,-17690,21830,-17619,21619,-17514,21518,-17541,21495,-17505,21522,-17444,21205,-17190,21122,-16919,21014,-16759,20998,-16614,21025,-16556,21126,-16531,21309,-16622,21434,-16760,21578,-16816,21670,-16906,21675,-16757,21425,-16596,21631,-16628,21834,-16598,21902,-16689,21838,-16735,21854,-16777,21926,-16789,22131,-16610,22327,-16606,22430,-16577,22540,-16473,22754,-16467,22920,-16393,22987,-16406,23145,-16538,23178,-16850,23221,-16875,23206,-16617,23317,-16574,23330,-16465,23274,-16389,23210,-16370,23095,-16401,23052,-16326,23082,-16221,23129,-16214,23235,-16295,23221,-16108,23186,-16057,23011,-16149,22971,-16101,22896,-16106,22792,-16207,22780,-16355,22678,-16413,22584,-16413,22345,-16345,22100,-16220,21957,-16181,21841,-16197,21679,-16037,21667,-15977,21725,-15924,21965,-15974,22135,-15944,22322,-15983,22430,-15951,22329,-15837,22340,-15797,22572,-15548,22609,-15436,22805,-15243,22610,-15329,22262,-15726,22197,-15731,22163,-15699,22187,-15554,22141,-15542,22063,-15584,21973,-15350,21867,-15321,21768,-15370,21645,-15317,21517,-15328,21429,-15251,21349,-15060,21274,-14992,21210,-14994,21185,-15063,21145,-15044,21100,-14659,20965,-14597,20943,-14556,21022,-14514,21201,-14549,21260,-14527,21279,-14273,21480,-14216,21448,-14181,21263,-14151,21250,-14091,21420,-14062,21638,-13928,21709,-13919,21730,-13859,21579,-13760,21702,-13556,21655,-13534,21587,-13563,21545,-13636,21471,-13626,21401,-13276,21326,-13346,21303,-13437,21336,-13541,21309,-13673,21247,-13690,21163,-13656,21139,-13719,20874,-13806,20595,-13996,20377,-13994,20289,-13944,20271,-13847,20444,-13845,20586,-13802,20671,-13741,20621,-13657,20528,-13643,20385,-13737,20279,-13710,20128,-13748,19999,-13694,19938,-13726,19930,-13841,19853,-13921,19661,-14005,19663,-13949,19605,-13937,19548,-13858,19517,-13903,19535,-14049,19499,-14125,19268,-14206,19218,-14172,19263,-14099,19170,-14099,19093,-14180,18885,-14197,18837,-14257,18678,-14313,18559,-14271,18559,-14220,18510,-14210,18433,-14389,18342,-14450,18151,-14296,18139,-14048,18104,-13955,18045,-13925,17753,-14184,17626,-14252,17560,-14434,17600,-14554,17664,-14610,17670,-14711,17562,-14785,17442,-14810,17245,-14948,16881,-14923,16735,-14755,16487,-14583,16358,-14690,16300,-14889,16360,-15206]],
[[-13951,2238,-13632,2029,-13590,1964,-13502,2075,-13364,2069,-13321,2033,-13286,1892,-13209,1980,-13076,1995,-13037,2179,-13119,2246,-13118,2289,-13212,2248,-13321,2261,-13433,2324,-13542,2309,-13716,2367,-13916,2316,-13951,2238]],
[[-38619,46633,-38425,46621,-38265,46527,-38225,46479,-38295,46409,-38301,46353,-38239,46278,-38187,46252,-38047,46298,-37886,46216,-37859,46102,-37711,46060,-37695,45984,-37743,45940,-37855,45976,-37896,45956,-37886,45914,-37944,45890,-38113,45931,-38210,45903,-38219,45844,-38120,45844,-38071,45809,-38045,45724,-37827,45834,-37626,45666,-37484,45710,-37383,45660,-37312,45666,-37306,45621,-37384,45629,-37455,45538,-37637,45601,-37659,45473,-37700,45426,-37914,45353,-37836,45236,-37890,45135,-37961,45097,-37907,44977,-37841,44955,-37767,44751,-37734,44736,-37655,44816,-37584,44834,-37538,44728,-37476,44727,-37232,44869,-37344,44751,-37342,44629,-37562,44458,-37443,44364,-37465,44166,-37511,44093,-37493,44054,-37312,44054,-37207,43982,-37141,44067,-37084,44068,-36983,43972,-36863,43953,-36929,43911,-37047,43903,-37001,43794,-36735,43789,-36624,43672,-36402,43562,-35619,43677,-35205,43840,-35003,43876,-34781,43875,-34230,43773,-33799,43613,-33465,43303,-33265,43079,-33252,43011,-32855,42975,-32644,43042,-32651,43071,-32636,43098,-32640,43057,-31091,43551,-30929,43666,-30874,43921,-30893,43987,-30824,44005,-30637,44177,-30382,44324,-29909,44420,-29834,44486,-29453,44645,-29237,44711,-29004,44711,-28897,44745,-28817,44822,-28593,44893,-28125,44950,-28072,45032,-28086,45063,-28181,45048,-28434,45103,-28425,45141,-28269,45196,-28140,45189,-28080,45105,-27918,45214,-27835,45123,-27749,45199,-27734,45159,-27766,45120,-27709,45087,-27764,45082,-27825,45013,-27561,44992,-27537,45034,-27487,45013,-27410,45059,-27316,45046,-27098,45182,-26979,45148,-26863,45159,-26777,45245,-26632,45232,-26535,45272,-26451,45224,-26332,45219,-26237,45268,-26133,45256,-25889,45356,-25648,45349,-25568,45413,-25532,45533,-25497,45525,-25546,45371,-25427,45402,-25078,45325,-24945,45365,-24824,45455,-24652,45498,-24391,45505,-24091,45571,-23918,45511,-23776,45573,-23701,45540,-23588,45592,-23440,45560,-23308,45573,-22877,45826,-22659,45804,-22512,45748,-22487,45777,-22358,45765,-22215,45809,-22194,45906,-22131,45939,-21794,45952,-21644,45885,-21548,45905,-21560,45973,-21417,46051,-21327,45971,-21226,46046,-21065,46036,-21017,46104,-20859,45973,-20721,46043,-20553,46009,-20527,46057,-20389,46023,-20371,46066,-20282,46083,-20235,46060,-20180,46084,-20181,46040,-20123,46040,-20034,46112,-19934,46120,-19883,46085,-19856,46132,-19876,46169,-20124,46112,-20248,46121,-20269,46160,-20419,46136,-20438,46172,-20400,46237,-20449,46291,-20541,46179,-20653,46123,-20886,46238,-21072,46268,-20999,46358,-20850,46369,-20940,46464,-20789,46498,-20775,46548,-20832,46594,-20763,46618,-20696,46578,-20620,46642,-20567,46556,-20435,46585,-20484,46638,-20464,46722,-20491,46813,-20427,46844,-20224,46817,-20265,46886,-20366,46878,-20406,46932,-20518,46966,-20457,47023,-20654,47151,-20551,47224,-20596,47302,-20475,47339,-20361,47316,-20381,47368,-20313,47378,-20386,47436,-20284,47475,-20326,47535,-20225,47482,-20196,47506,-20089,47484,-20110,47588,-20068,47625,-19895,47585,-19869,47452,-19828,47547,-19751,47572,-19647,47448,-19649,47561,-19694,47610,-19579,47653,-19735,47694,-19792,47610,-19856,47735,-19876,47650,-19983,47716,-20034,47695,-20086,47717,-20247,47622,-20295,47770,-20344,47809,-20384,47766,-20414,47597,-20537,47669,-20627,47636,-20631,47451,-20749,47360,-20799,47448,-20907,47489,-20691,47698,-20657,47876,-20746,47884,-20814,47843,-20981,47981,-21089,47991,-21073,47908,-21177,47865,-21018,47798,-20945,47694,-21000,47618,-21100,47609,-21219,47537,-21109,47479,-21081,47311,-21180,47124,-21284,47070,-21110,46930,-21251,46775,-21479,46765,-21547,46807,-21609,46768,-21559,46603,-21654,46545,-21613,46471,-21524,46459,-21493,46382,-21582,46375,-21601,46274,-21692,46228,-21722,46173,-21796,46184,-21811,46203,-21744,46228,-21776,46272,-21749,46321,-21840,46382,-21904,46351,-22002,46426,-22026,46204,-22083,46220,-22110,46331,-22217,46378,-22400,46328,-22496,46179,-22523,46314,-22613,46386,-22762,46359,-22698,46265,-22760,46204,-22844,46250,-22836,46296,-22881,46345,-22912,46295,-22965,46309,-22933,46164,-23031,46296,-23128,46243,-23150,46319,-23217,46321,-23217,46369,-23325,46353,-23426,46437,-23539,46317,-23458,46304,-23454,46228,-23380,46245,-23445,46136,-23345,46089,-23287,45966,-23362,46022,-23485,45943,-23514,45980,-23476,46144,-23578,46215,-23767,46203,-23679,46085,-23753,46052,-23749,45973,-23864,46152,-23890,46111,-23970,46114,-24012,46077,-24016,46048,-23958,46018,-24025,45978,-24093,46004,-24054,46050,-24068,46085,-24138,46118,-24205,46099,-24206,46157,-24111,46204,-24100,46306,-24029,46388,-24259,46400,-24315,46466,-24259,46546,-24208,46551,-24167,46641,-24029,46667,-23926,46762,-23816,46742,-23827,46840,-23693,46902,-23867,46916,-23850,46952,-23737,47016,-23464,47046,-23753,47093,-23900,47078,-23951,47120,-23931,47223,-24027,47225,-24104,47280,-24121,47243,-24010,47015,-24048,46858,-24248,46803,-24393,46645,-24458,46674,-24427,46778,-24463,46834,-24557,46829,-24508,46794,-24536,46724,-24618,46788,-24592,46835,-24626,46900,-24751,46909,-24702,46806,-24748,46681,-24636,46632,-24572,46537,-24593,46483,-24498,46429,-24497,46377,-24437,46315,-24605,46233,-24642,46302,-24735,46236,-24800,46304,-24868,46266,-24878,46202,-24987,46169,-25025,46104,-25058,46123,-25005,46168,-25012,46204,-25031,46233,-25096,46225,-25127,46322,-25247,46307,-25334,46251,-25358,46191,-25327,46167,-25322,46022,-25354,45985,-25283,45956,-25265,45904,-25366,45878,-25472,45972,-25503,45952,-25459,45729,-25494,45562,-25528,45573,-25496,45776,-25529,45925,-25587,45909,-25667,45940,-25709,45909,-25674,45823,-25764,45801,-25793,45884,-25733,45991,-25868,46101,-25847,46162,-25684,46196,-25643,46325,-25771,46338,-25940,46295,-26124,46440,-26116,46470,-25959,46531,-25696,46524,-25794,46729,-25785,46804,-25875,46859,-25856,47029,-25930,47080,-25944,47240,-25869,47311,-26096,47347,-26106,47314,-26203,47320,-26324,47245,-26433,47274,-26433,47220,-26480,47212,-26504,47245,-26452,47295,-26459,47404,-26586,47424,-26475,47483,-26288,47376,-26335,47560,-26209,47542,-26225,47599,-26195,47641,-26081,47689,-26098,47751,-25995,47776,-26004,47728,-25962,47746,-25945,47687,-25900,47687,-25860,47728,-25862,47842,-25803,47772,-25711,47807,-25755,47896,-25528,47992,-25582,48090,-25865,48076,-25865,48042,-25942,48060,-25613,48277,-25510,48269,-25616,48140,-25460,48113,-25392,48183,-25328,48143,-25425,48094,-25373,48008,-25215,48031,-25201,47975,-25232,47940,-25186,47845,-25013,47672,-24974,47793,-24858,47795,-24906,47807,-24902,47867,-25004,47906,-24991,47959,-24914,47961,-24910,47927,-24869,47945,-24883,47911,-24850,47902,-24828,47973,-24705,47894,-24662,47904,-24669,47961,-24504,47991,-24369,47905,-24413,48006,-24373,48051,-24428,48107,-24496,48056,-24598,48054,-24687,48132,-24804,48151,-24800,48257,-24755,48200,-24702,48226,-24773,48370,-24860,48378,-24760,48413,-24571,48336,-24523,48407,-24544,48447,-24390,48523,-24463,48615,-24402,48641,-24306,48622,-24288,48657,-24351,48695,-24334,48726,-24403,48753,-24399,48784,-24349,48786,-24398,48817,-24544,48785,-24791,48808,-24814,48846,-24754,48904,-24729,48999,-24791,49074,-24855,49027,-25094,49016,-25043,49170,-25117,49184,-25196,49149,-25244,49180,-25272,49225,-25252,49268,-25307,49283,-25356,49413,-25295,49452,-25196,49424,-25193,49510,-25363,49496,-25374,49576,-25451,49620,-25476,49584,-25433,49523,-25427,49414,-25456,49370,-25427,49323,-25481,49228,-25444,49149,-25550,49175,-25498,49271,-25538,49351,-25587,49365,-25589,49318,-25632,49344,-25666,49260,-25596,49123,-25530,49096,-25521,49042,-25795,48928,-25550,48874,-25512,48794,-25549,48732,-25438,48677,-25442,48567,-25513,48561,-25575,48603,-25900,48585,-25873,48629,-25771,48647,-25693,48730,-25863,48810,-25952,48772,-25981,48819,-26061,48801,-26065,48843,-26022,48876,-26051,48898,-25977,48897,-25966,48934,-25996,48990,-26070,49011,-26002,49056,-25892,49004,-25755,49118,-25746,49177,-25894,49229,-25944,49181,-26058,49229,-25928,49253,-25889,49299,-26004,49289,-26167,49337,-26240,49293,-26276,49334,-25885,49483,-25795,49459,-25747,49377,-25714,49447,-25667,49412,-25653,49636,-25771,49616,-25914,49717,-25876,49751,-25851,49684,-25704,49701,-25812,49807,-25898,49803,-25993,49740,-26172,49880,-26179,49816,-26024,49727,-25965,49625,-26009,49580,-26160,49645,-26214,49620,-26290,49671,-26306,49722,-26274,49783,-26326,49801,-26313,49830,-26362,49883,-26460,49845,-26527,49904,-26466,50018,-26502,50033,-26612,49979,-26552,49927,-26587,49892,-26525,49832,-26564,49839,-26568,49807,-26512,49736,-26523,49700,-26571,49770,-26619,49731,-26701,49737,-26726,49786,-26697,49798,-26709,49858,-26737,49864,-26753,49818,-26817,49807,-26833,49671,-26882,49696,-26991,49646,-27014,49666,-27047,49530,-27132,49529,-27082,49576,-27104,49636,-27166,49621,-27200,49650,-27267,49592,-27318,49609,-27330,49693,-27196,49875,-27276,49928,-27035,50032,-27137,50117,-27236,50083,-27251,50043,-27272,50078,-27349,50089,-27464,50050,-27492,50005,-27616,50008,-27563,50049,-27574,50100,-27700,50110,-27697,50171,-27748,50131,-27972,50108,-27988,50150,-27933,50193,-28017,50260,-28046,50431,-28202,50431,-28174,50365,-28223,50218,-28191,50149,-28238,50111,-28303,50124,-28347,50191,-28429,50160,-28430,50273,-28362,50320,-28436,50431,-29037,50431,-29083,50259,-29076,50141,-29044,49996,-28972,49920,-28965,49860,-29164,49890,-29127,49799,-29175,49709,-29149,49551,-29407,49633,-29516,49624,-29628,49827,-29634,49787,-29746,49749,-29827,49729,-29871,49758,-29886,49846,-29796,49922,-29913,49968,-29836,50061,-29825,50158,-29731,50168,-29673,50119,-29523,50082,-29466,50125,-29496,50186,-29553,50174,-29840,50281,-29870,50324,-29851,50431,-30694,50431,-30686,50356,-30736,50258,-30786,50230,-30888,50235,-30919,50192,-31017,50284,-31157,50267,-31150,50097,-31096,50037,-31141,49959,-31183,49956,-31145,49894,-31166,49820,-31212,49796,-31176,49711,-31269,49637,-31354,49807,-31335,49970,-31390,50021,-31239,50117,-31287,50169,-31280,50264,-31331,50336,-31291,50431,-31600,50431,-31652,50358,-31751,50316,-31800,50226,-31847,50277,-31795,50431,-32291,50412,-32364,50342,-32340,50236,-32427,50173,-32410,50076,-32485,50005,-32391,49887,-32598,49834,-32585,49942,-32842,49929,-32886,49955,-32744,50120,-32924,50235,-33019,50227,-33001,50355,-32868,50333,-32643,50405,-32393,50404,-32348,50431,-35920,50431,-35980,50348,-35990,50248,-36069,50223,-36072,50157,-36163,50104,-35802,50070,-35750,50133,-35664,50157,-35619,50240,-35383,50220,-35332,50152,-35376,50069,-35449,50053,-35388,49950,-35424,49897,-35416,49806,-35271,49868,-35112,49761,-34973,49837,-34943,49942,-34805,50027,-34619,49992,-34769,49876,-34887,49851,-34945,49769,-34942,49675,-35140,49645,-35107,49554,-35177,49463,-35168,49365,-35273,49196,-35220,49169,-35079,49225,-34927,49233,-34908,49208,-34938,49184,-34784,49162,-34741,49130,-34817,49012,-34863,48999,-34855,48938,-34932,48885,-34996,48770,-35193,48674,-35278,48768,-35144,48910,-35193,48952,-35124,48992,-35169,48995,-35077,49021,-35040,49117,-35216,49086,-35311,49023,-35362,49037,-35569,48908,-35560,48966,-35376,49140,-35394,49172,-35467,49129,-35548,49147,-35555,49179,-35745,49142,-35731,49165,-35816,49168,-35888,49218,-35939,48958,-36025,48871,-36122,48900,-36199,48867,-36393,48884,-36370,48975,-36499,48923,-36581,48933,-36608,48968,-36552,49040,-36576,49096,-36475,49086,-36393,49185,-36193,49251,-35935,49478,-36005,49521,-36037,49466,-36258,49428,-36311,49457,-36302,49512,-36473,49564,-36475,49616,-36498,49472,-36563,49407,-36515,49364,-36555,49332,-36682,49382,-36760,49377,-36856,49463,-37090,49532,-37080,49371,-37189,49356,-37222,49301,-37309,49351,-37404,49326,-37500,49428,-37545,49303,-37515,49215,-37223,49109,-37086,49132,-37019,49045,-37122,48913,-37174,48753,-37271,48666,-37390,48614,-37478,48713,-37491,48661,-37685,48671,-37528,48631,-37348,48481,-37298,48566,-37218,48587,-37104,48690,-36913,48676,-36883,48598,-36988,48526,-36954,48426,-37001,48364,-36872,48376,-36804,48226,-36944,48108,-37016,48122,-37035,48088,-37144,48064,-37127,48006,-36974,48015,-36913,47938,-36766,47986,-36724,47896,-36804,47793,-37028,47765,-37112,47723,-37277,47723,-37366,47619,-37432,47646,-37461,47582,-37606,47698,-37665,47706,-37675,47672,-37618,47675,-37635,47577,-37679,47526,-37792,47497,-37817,47442,-37701,47391,-37376,47469,-37280,47439,-37242,47484,-37156,47503,-37060,47476,-36916,47354,-36856,47350,-36790,47401,-36625,47374,-36761,47266,-36820,47190,-36818,47133,-36901,47074,-36965,47093,-37125,47032,-37081,47189,-37147,47202,-37223,47139,-37255,47203,-37362,47215,-37452,47061,-37555,47045,-37689,47082,-37729,46961,-37830,47046,-37869,47024,-37860,46981,-37989,46995,-37937,46896,-37980,46772,-38628,46728,-38619,46633],[-26379,46913,-26318,47028,-26134,47131,-26025,47041,-26055,46951,-25882,46733,-25956,46667,-26206,46607,-26260,46668,-26140,46799,-26313,46940,-26379,46913],[-26671,46178,-26621,46235,-26524,46265,-26397,46253,-26268,46332,-26246,46301,-26133,46288,-26081,46219,-26171,46173,-26196,46260,-26314,46247,-26311,46147,-26639,46065,-26671,46178],[-30166,47846,-30098,47881,-30045,47972,-29922,48037,-29972,48097,-29896,48104,-29811,48168,-29708,48144,-29573,48185,-29536,48244,-29628,48317,-29623,48468,-29443,48460,-29361,48342,-29249,48312,-29217,48388,-29287,48437,-29281,48534,-29190,48617,-29172,48716,-29218,48755,-29179,48804,-29024,48794,-28892,48853,-28796,48732,-28882,48623,-28790,48582,-28628,48611,-28584,48558,-28750,48495,-28537,48401,-28504,48355,-28446,48396,-28375,48358,-28237,48465,-28073,48383,-27963,48414,-27910,48375,-27948,48249,-27903,48177,-28040,48078,-28009,47988,-28052,48003,-28096,47971,-28094,47919,-28138,47884,-28124,47836,-28072,47828,-28088,47769,-28200,47762,-28316,47700,-28431,47733,-28532,47708,-28610,47751,-28553,47817,-28475,47837,-28506,47892,-28476,47994,-28541,47975,-28644,48030,-28738,48001,-28762,48045,-28792,47999,-28912,47990,-28972,48052,-29050,48027,-29045,47951,-29091,47895,-29161,47890,-29126,47838,-29256,47722,-29303,47739,-29288,47861,-29368,47817,-29468,47818,-29509,47924,-29625,47997,-29628,48037,-29751,47944,-29723,47862,-29752,47824,-29846,47857,-29878,47735,-29927,47702,-29970,47706,-29959,47804,-30166,47846],[-28849,45854,-28798,46043,-28823,46173,-28726,46235,-28734,46286,-28648,46391,-28681,46419,-28554,46446,-28526,46536,-28401,46596,-28293,46546,-28293,46494,-28120,46515,-28167,46401,-28234,46373,-28150,46304,-28188,46305,-28256,46217,-28318,46239,-28426,46190,-28461,46228,-28535,46223,-28532,46123,-28587,46034,-28437,45948,-28491,45947,-28637,45817,-28771,45750,-28826,45779,-28849,45854],[-28385,48834,-28262,48958,-28175,48952,-28137,48900,-28158,48832,-28270,48768,-28217,48709,-28261,48660,-28211,48572,-28234,48494,-28344,48550,-28302,48658,-28378,48717,-28341,48821,-28385,48834],[-28912,45340,-28842,45388,-28869,45517,-28776,45559,-28648,45535,-28555,45578,-28427,45517,-28167,45517,-28192,45464,-28412,45396,-28507,45452,-28750,45382,-28864,45306,-28912,45340],[-29933,46006,-29860,46089,-29809,46084,-29670,46170,-29469,46182,-29359,46171,-29326,46112,-29236,46130,-29209,46082,-29022,46088,-28971,45975,-29108,45949,-29197,46048,-29366,46088,-29746,45937,-29819,45940,-29933,46006],[-31590,49227,-31513,49279,-31516,49408,-31454,49424,-31293,49394,-31155,49240,-31177,49204,-31271,49219,-31371,49179,-31508,49219,-31581,49182,-31590,49227],[-31600,48850,-31337,48944,-31245,49035,-31230,48993,-31265,48962,-31238,48896,-31344,48793,-31523,48735,-31600,48850],[-33135,48841,-32993,48918,-32875,48906,-32833,49019,-32681,49143,-32592,49144,-32544,49100,-32572,49049,-32552,48979,-32625,48993,-32690,48949,-32768,48796,-32769,48703,-32877,48783,-32992,48787,-33037,48748,-33135,48841]],
[[-24300,48435,-24252,48318,-24187,48272,-24232,48361,-24148,48384,-24242,48418,-24149,48493,-24189,48526,-24158,48705,-24082,48728,-24145,48811,-24088,49028,-24259,49024,-24271,48970,-24205,48933,-24179,48837,-24201,48655,-24263,48640,-24300,48435]],
[[-9162,14073,-9042,14037,-8972,13921,-8936,13982,-8879,13954,-8837,13811,-8900,13790,-8931,13669,-8869,13369,-8856,12938,-8842,12888,-8763,12849,-8718,12658,-8567,12356,-8455,12242,-8262,12191,-7998,12181,-8025,12067,-7974,11731,-8018,11503,-7950,11372,-7937,11118,-7873,11005,-7605,10788,-7590,10714,-7628,10532,-7571,10400,-7381,10248,-7312,10244,-7291,10126,-7207,10070,-6855,10048,-6873,9984,-6760,9789,-6913,9757,-7037,9666,-7167,9439,-7204,9281,-7192,9098,-7122,8937,-6993,8945,-6895,8837,-6933,8769,-7019,8752,-6994,8587,-6912,8518,-6815,8313,-6553,8182,-6228,8098,-6083,8110,-6153,8226,-6042,8214,-5963,8256,-5877,8226,-5836,8267,-5866,8146,-5770,8073,-5735,7949,-5792,7932,-5811,7896,-5786,7932,-5705,7946,-5496,7828,-5461,7850,-5456,7915,-5414,7896,-5341,7566,-5456,7226,-5467,7025,-5372,6984,-5282,6786,-5012,6651,-4828,6507,-4807,6603,-4691,6605,-4737,6684,-4731,6810,-4609,6552,-4631,6449,-4473,6404,-4617,6372,-4611,6346,-4626,6314,-4629,6373,-4727,6317,-4735,6295,-4697,6330,-4654,6317,-4676,6184,-4618,6057,-4403,5928,-4204,6021,-4087,5879,-4067,5632,-3944,5631,-3909,5453,-3783,5413,-3716,5459,-3675,5419,-3619,5458,-3376,5441,-3173,5374,-3108,5320,-3076,5390,-2963,5390,-2837,5447,-2604,5393,-2428,5434,-2329,5374,-2322,5481,-2079,5546,-2003,5604,-1852,5587,-1805,5615,-1749,5516,-1753,5543,-1694,5558,-1478,5763,-1402,5738,-815,5763,-702,5671,-489,5665,-356,5713,-360,5773,-66,5793,22,5742,306,5755,313,5792,395,5831,676,5903,771,5891,835,5835,853,5765,759,5706,1123,5487,1145,5414,1259,5389,1817,5435,1845,5568,2062,5603,2247,5782,2234,5833,2059,5943,2078,6065,1892,6162,1874,6308,1775,6449,1665,6516,1653,6696,1748,6795,1586,6777,1495,6854,1581,6945,1636,7126,1523,6986,1461,6991,1422,7036,1303,6997,1222,7085,1129,7054,1089,7073,1048,7193,818,7385,783,7353,792,7161,747,7053,595,7042,520,7137,426,7188,341,7159,273,7481,227,7276,138,7260,81,7299,26,7409,106,7561,2,7655,9,7810,89,7974,18,7983,-46,7919,-120,7928,-182,7976,-199,8091,-240,8062,-217,7896,-249,7852,-312,7848,-342,7782,-259,7730,-252,7549,-273,7492,-340,7558,-388,7539,-316,7315,-398,7195,-415,7070,-373,7025,-433,6925,-722,6765,-816,6791,-871,6712,-876,6778,-1367,6826,-1801,7026,-1830,7099,-1698,7378,-1784,7409,-1825,7522,-1979,7634,-2090,7835,-2338,7972,-2340,8108,-2476,8121,-2547,8231,-2661,8214,-2783,8269,-2814,8317,-2807,8431,-2865,8542,-2865,8659,-2786,8754,-2908,8891,-2922,9162,-3010,9245,-3008,9389,-3082,9410,-3324,9365,-3305,9442,-3410,9620,-3605,9677,-3698,9795,-3739,9914,-3711,10157,-3668,10206,-3581,10162,-3518,10192,-3663,10261,-3614,10361,-3728,10248,-3857,10197,-3796,10134,-3811,10057,-3860,10024,-3814,9855,-3904,9690,-3873,9600,-3888,9462,-3952,9450,-4103,9507,-4049,9416,-4106,9379,-4324,9519,-4272,9597,-4416,9702,-4573,9926,-4504,10052,-4484,10173,-4665,10197,-4729,10165,-4755,10189,-4723,10277,-4517,10321,-4345,10476,-4354,10570,-4449,10677,-4471,10891,-4436,10915,-4346,10863,-4162,10665,-3931,10510,-3867,10596,-3976,10648,-3964,10823,-3737,10831,-3770,10925,-3939,10955,-4085,11078,-4294,11183,-4168,11232,-4094,11328,-3956,11326,-3896,11510,-4101,11606,-4076,11700,-3967,11786,-3931,11920,-4034,11991,-4060,11913,-4032,11845,-4120,11835,-4175,11901,-4172,11971,-4086,12010,-4071,12052,-4471,12314,-4639,12334,-4584,12452,-4662,12489,-4765,12679,-4747,12709,-4532,12748,-4402,12731,-4058,12790,-3973,12819,-3899,12908,-3802,12958,-3860,13013,-3866,13180,-3901,13226,-3987,13303,-4182,13334,-4187,13434,-4267,13504,-4272,13645,-4341,13691,-4330,13739,-4241,13793,-4259,13834,-4211,13886,-4181,14018,-4223,13891,-4290,13849,-4258,13795,-4338,13749,-4364,13692,-4302,13646,-4329,13592,-4285,13543,-4302,13513,-4460,13777,-4589,13810,-4659,13764,-4723,13655,-4919,13580,-5283,13697,-5319,13750,-5263,13802,-5279,13834,-5233,13818,-5225,13973,-5404,14127,-5479,14299,-5692,14449,-5703,14398,-5726,14386,-5732,14446,-5975,14388,-6206,14423,-6193,14491,-6091,14503,-6055,14551,-5967,14557,-5862,14620,-6088,14803,-6485,14840,-6594,14965,-6621,15089,-6578,15182,-6672,15247,-6728,15222,-6713,15272,-6795,15294,-6887,15288,-6950,15241,-6986,15257,-6928,15284,-7198,15272,-7494,14952,-7103,14795,-6965,14680,-6770,14623,-6754,14556,-6851,14525,-6919,14546,-6928,14619,-7083,14759,-7389,14862,-7415,14905,-7517,14926,-7569,14973,-7578,14931,-7604,14935,-7584,14911,-7607,14932,-7615,14890,-7642,14895,-7621,14871,-7644,14892,-7641,14862,-7680,14853,-7627,14804,-7788,14646,-7766,14550,-7875,14562,-7854,14469,-7940,14402,-8018,14407,-8069,14474,-8067,14564,-8019,14644,-8288,14724,-8544,14685,-8634,14550,-8731,14518,-8604,14218,-8416,14182,-8149,14281,-8075,14149,-8091,14114,-8136,14113,-8192,14239,-8404,14166,-8554,14193,-8482,14166,-8436,14048,-8438,13971,-8499,13948,-8749,14524,-8792,14538,-8826,14506,-8850,14560,-9023,14615,-9048,14509,-9003,14334,-8953,14292,-8895,14295,-8924,14247,-8902,14179,-9079,14186,-9101,14112,-9162,14073],[-1781,6652,-1709,6688,-1473,6594,-1228,6580,-1448,6518,-1538,6558,-1643,6453,-1767,6478,-1781,6652],[-4200,7778,-4152,7804,-4099,7992,-3939,7889,-3879,7805,-3745,7736,-3735,7690,-3843,7604,-4200,7778],[-5403,11293,-5350,11425,-5365,11486,-5249,11643,-5148,11673,-5131,11776,-5086,11756,-5046,11806,-5027,11776,-4875,11764,-4828,11654,-4989,11545,-4938,11460,-5025,11307,-5021,11220,-5187,11110,-5365,11168,-5403,11293],[-6203,13554,-6136,13638,-5993,13549,-5955,13445,-5804,13345,-5845,13305,-5841,13253,-5701,13161,-5953,13140,-5977,13258,-6186,13420,-6203,13554],[-7300,13594,-7275,13786,-6975,13746,-6707,13467,-6684,13401,-6611,13377,-6667,13288,-6589,13193,-6622,13160,-6806,13153,-6999,13186,-7218,13386,-7300,13594]],
[[-7194,15422,-7074,15319,-7133,15451,-7030,15520,-6986,15477,-7038,15383,-7023,15355,-6974,15319,-6918,15353,-6935,15511,-7067,15541,-6988,15621,-7040,15651,-7099,15766,-7124,15916,-7194,15422]],
[[-8939,14739,-8873,14649,-8748,14591,-8683,14602,-8566,14749,-8598,14818,-8715,14828,-8889,14796,-8939,14739]],
[[-6946,16050,-6852,16014,-6837,15950,-6806,16010,-6688,15945,-6552,15995,-6691,16046,-6806,16030,-6905,16077,-6946,16050]],
[[20608,26675,20729,26614,20882,26641,21152,26583,21124,26667,21176,26714,21395,26665,21413,26700,21320,26767,21225,26768,21206,26824,21105,26743,21088,26830,21030,26845,21059,26746,21001,26715,20788,26744,20716,26819,20634,26805,20608,26675]],
[[1845,50430,1962,50363,2054,50354,2137,50247,2096,50131,2043,50124,1994,50174,1917,50136,1911,50030,1968,49929,1954,49833,1819,49837,1712,49712,1567,49702,1489,49770,1175,49786,1036,49865,900,49832,777,49954,786,49775,743,49777,760,49738,930,49735,1047,49636,1182,49627,1181,49566,1081,49507,1060,49439,1137,49441,1235,49386,1374,49476,1409,49328,1467,49307,1549,49373,1611,49252,1743,49355,1805,49344,1792,49239,1857,49146,1798,49120,1706,49162,1611,49154,1562,49059,1576,48996,1675,49030,1785,48912,1836,48930,1859,48856,1793,48718,1698,48722,1623,48653,1529,48708,1456,48658,1498,48527,1446,48387,1593,48424,1599,48491,1664,48525,1743,48474,1845,48484,1844,48347,1752,48293,1849,48232,1846,48177,1707,48087,1873,48037,1994,47932,2065,47826,2035,47684,2128,47664,2322,47532,2351,47430,2433,47336,2432,47454,2304,47683,2196,47766,2282,47793,2168,47894,2252,47944,2266,47996,2190,48011,2153,48094,2184,48145,2008,48338,2038,48386,2183,48301,2341,48300,2390,48356,2166,48410,2149,48474,2082,48494,2130,48606,2085,48661,2100,48734,2057,48819,2121,48799,2121,48701,2165,48633,2224,48705,2276,48657,2326,48683,2398,48632,2445,48669,2374,48784,2472,48879,2474,48960,2426,49082,2300,49040,2333,49110,2319,49175,2365,49196,2437,49147,2716,49135,2696,49229,2632,49272,2653,49319,2720,49319,2778,49258,3116,49237,3184,49185,3146,49149,3050,49187,3061,49101,2936,49038,2963,48948,2888,48844,2946,48848,2960,48746,3012,48677,2985,48608,3006,48563,3120,48636,3208,48827,3305,48935,3336,48920,3322,48811,3370,48724,3247,48574,3156,48389,3158,48229,3194,48224,3202,48301,3282,48385,3344,48371,3466,48608,3508,48494,3419,48424,3535,48237,3501,48213,3505,48065,3629,48256,3744,48173,3802,48052,3876,48146,3815,48179,3868,48208,3573,48487,3601,48495,3585,48531,3610,48522,3593,48584,3655,48599,3635,48644,3586,48646,3616,48651,3589,48704,3624,48884,3659,48911,3711,48887,3821,48668,3880,48883,3933,48925,3892,48995,3966,49125,3626,49241,3672,49327,3723,49345,3702,49477,3746,49527,3875,49567,4025,49524,4032,49384,4085,49294,4003,49122,4126,49071,4147,48976,4215,48967,4320,48818,4503,48776,4389,48656,4398,48504,4361,48449,4412,48418,4617,48542,4631,48405,4687,48355,4623,48252,4657,48204,4615,48181,4641,48171,4626,48106,4504,48054,4401,48065,4420,48022,4478,48042,4655,47952,4755,47835,4748,47771,4560,47619,4710,47697,4779,47687,4858,47572,4924,47543,5021,47322,5052,47351,4977,47477,4963,47583,4914,47618,4884,47866,4771,47995,4740,48165,4796,48204,5212,48248,5373,48161,5414,48170,5306,48315,5112,48260,4978,48325,4955,48355,5029,48459,4985,48510,5005,48526,4894,48533,4876,48566,4915,48583,4927,48689,4999,48776,5082,48789,5138,48758,5162,48866,5222,48894,5271,48824,5382,48847,5367,48826,5465,48811,5526,48744,5589,48765,5550,48790,5579,48835,5478,48973,5435,49191,5342,49260,5345,49290,5596,49259,5593,49019,5742,48942,5893,48934,5761,49069,5731,49155,5740,49284,5811,49342,5776,49429,5665,49408,5450,49512,5409,49587,5448,49659,5727,49622,6097,49648,6231,49473,6439,49569,6539,49556,6652,49309,6601,49173,6441,49003,6525,48966,6544,48888,6436,48868,6504,48800,6600,48799,6716,48906,6677,48990,6707,49077,6802,49149,6883,49125,6918,49035,6894,48940,6837,48893,6879,48800,6857,48412,7022,48671,7091,48718,7160,48990,7296,49024,7403,48954,7471,48857,7544,48632,7591,48606,7628,48638,7584,48778,7602,48865,7778,48940,7626,49028,7621,49072,7506,49136,7475,49200,7540,49280,7764,49278,7605,49558,7641,49591,7832,49563,7798,49638,7890,49722,7824,49876,7677,49930,7658,50065,7733,50192,7735,50282,7688,50349,7714,50377,7611,50382,7560,50431,6820,50431,6724,50324,6799,50278,6873,50310,6990,50206,7119,50331,7180,50307,7163,50230,7093,50198,7089,50130,7260,50057,7308,49969,7290,49908,7141,49814,7134,49779,7244,49659,7186,49625,7019,49686,6983,49787,6862,49797,6799,49838,6786,49987,6640,50071,6643,50291,6590,50367,6591,50431,3177,50431,3178,50349,3262,50276,3279,50207,3410,50123,3326,50042,3168,50091,3127,50042,3194,49915,3012,49888,2906,50090,2954,50211,3011,50249,2895,50431,1845,50430],[6859,49504,7053,49517,7231,49401,7254,49362,7231,49210,7130,49239,7085,49349,6954,49335,6859,49504],[5814,50096,5917,50297,6124,50085,6041,50017,5925,50007,5814,50096],[4928,50367,5261,50420,5542,50353,5702,50236,5765,50086,5660,49999,5559,50053,5536,50159,5333,50087,5226,50139,5157,50101,5171,50200,5109,50300,4952,50302,4928,50367],[4184,49581,4315,49564,4442,49312,4353,49277,4254,49314,4184,49581],[2553,49800,2636,49882,2769,49801,2856,49843,2917,49822,2919,49793,2852,49779,2924,49764,3039,49651,3042,49528,2926,49511,2798,49594,2627,49628,2553,49800]],
[[8153,50417,8080,50267,7872,50113,7951,50008,8047,50015,8095,50080,8168,49984,8188,50050,8331,50210,8380,50425,8153,50417]],
[[8877,50425,8879,50315,8932,50276,8967,50153,8863,50142,8816,50062,8716,49991,8306,49966,8348,49843,8435,49795,8303,49791,8266,49671,8098,49500,8400,49445,8556,49237,8640,49299,8671,49215,8776,49131,8980,49045,8898,48890,8637,48813,8838,48743,9029,48785,9123,48765,9143,48908,9202,48990,9234,48972,9252,48811,9148,48756,9125,48675,9051,48639,9003,48524,8763,48315,8521,48332,8596,48234,8595,48160,8947,48247,9024,48345,9233,48473,9329,48410,9354,48333,9349,48196,9255,48125,9306,48112,9408,47969,9610,47922,9558,48018,9603,48079,9493,48259,9533,48347,9742,48469,9647,48553,9835,48547,9877,48412,10121,48169,10021,48441,10040,48507,10191,48504,10098,48567,10126,48633,10036,48706,10044,48849,9946,48770,9885,48768,9749,48846,9693,48959,9852,49102,9795,49178,9806,49337,9741,49384,9915,49483,9927,49540,9769,49628,9717,49715,9403,49715,9394,49816,9287,49815,9281,49868,9419,49949,9451,50028,9498,49930,9688,49929,9687,49867,9771,49876,9783,49726,9879,49728,9960,49646,10012,49713,10137,49686,10202,49582,10298,49525,10269,49462,10302,49410,10477,49258,10410,49524,10317,49639,10333,49679,10456,49723,10727,49633,10969,49741,10801,49729,10618,49772,10590,49790,10617,49833,10555,49816,10394,49855,10374,49927,10255,49835,10155,49817,10093,49902,9921,49995,9911,50050,9825,50055,9780,50123,9697,50096,9650,50119,9662,50162,9587,50215,9630,50312,9607,50383,9648,50431,8877,50425]],
[[-55430,50419,-55374,50244,-55445,50080,-55434,49908,-55305,49740,-55243,49309,-55047,49060,-55004,48955,-55037,48897,-55213,48799,-55322,48626,-55698,48267,-55682,48172,-55614,48073,-55624,47853,-55560,47771,-55549,47694,-55700,47389,-55667,46855,-55749,46724,-55743,46600,-55682,46493,-55426,46326,-55301,46127,-54947,45963,-54867,45885,-54784,45862,-54592,45926,-54490,45863,-54232,45940,-54182,45928,-54158,45873,-54207,45609,-54050,45364,-54060,45145,-53920,44988,-53953,44808,-53930,44730,-53732,44683,-53455,44558,-53223,44527,-52806,44089,-52507,44069,-52359,44013,-51696,44090,-51430,43956,-51138,43874,-50742,43832,-49643,43575,-48734,43418,-48444,43346,-48165,43231,-47941,43210,-47703,43109,-47169,42958,-46645,42867,-46459,42881,-46109,42808,-45643,42605,-45415,42618,-44966,42485,-44597,42444,-44306,42526,-43741,42369,-43411,42361,-43228,42107,-43229,41827,-43297,41455,-43275,41287,-43208,41217,-42807,41349,-42733,41332,-42558,41189,-42315,41262,-42043,41252,-41864,41290,-41461,41213,-41226,41081,-41042,41059,-40968,41159,-41006,41274,-40985,41435,-40884,41564,-40657,41661,-40556,41743,-40458,41854,-40427,42012,-40252,42149,-40156,42140,-39971,42045,-39730,42146,-39558,42157,-39055,42041,-38254,41992,-38073,42149,-37967,42195,-37738,42095,-37645,42116,-37462,42246,-37070,42246,-36832,42299,-36440,42311,-36270,42429,-35979,42504,-35758,42801,-35676,42840,-34517,42954,-34280,43018,-34130,42963,-33973,42666,-33760,42603,-33696,42312,-33835,42040,-33795,41617,-33755,41546,-33652,41505,-33601,41442,-33515,41562,-33547,41634,-33554,41871,-33665,42092,-33500,42268,-33478,42402,-33523,42371,-33631,42536,-33603,42579,-33931,43032,-34033,43095,-34051,43177,-34431,43309,-34473,43244,-34400,43166,-34410,43136,-34611,43269,-34712,43415,-34572,43478,-34572,43577,-34641,43591,-34697,43552,-34755,43360,-34721,43205,-34678,43154,-34624,43225,-34590,43143,-34488,43071,-34798,43055,-35527,42912,-36328,42844,-36387,42798,-36451,42662,-36468,42586,-36423,42433,-36494,42384,-37116,42312,-37310,42406,-37522,42304,-37674,42158,-37764,42151,-37876,42234,-37972,42251,-38066,42226,-38248,42071,-38339,42041,-39026,42082,-39239,42161,-39569,42223,-39744,42213,-39944,42100,-40176,42208,-40290,42204,-40477,42059,-40543,41818,-40665,41714,-40920,41587,-40981,41513,-41069,41382,-41035,41141,-41093,41103,-41293,41163,-41448,41256,-41725,41302,-41841,41359,-42001,41302,-42312,41305,-42531,41230,-42601,41250,-42715,41381,-42818,41396,-43011,41356,-43205,41269,-43244,41331,-43257,41483,-43152,42102,-43330,42372,-43386,42403,-43681,42412,-44340,42568,-44606,42491,-44913,42521,-45419,42659,-45656,42651,-46014,42816,-46421,42924,-46611,42910,-47093,42987,-47697,43142,-48425,43408,-49244,43531,-49794,43668,-50240,43736,-50836,43912,-51072,43908,-51410,44002,-51711,44138,-52103,44060,-52335,44052,-52834,44181,-53217,44573,-53473,44619,-53693,44748,-53888,44772,-53849,45008,-54018,45198,-53997,45370,-54139,45661,-54109,45840,-54149,45960,-54217,45986,-54394,45937,-54615,46051,-54771,45944,-54835,45948,-55275,46225,-55434,46419,-55589,46494,-55671,46581,-55681,46669,-55611,46845,-55654,47325,-55463,47691,-55557,47870,-55581,48299,-55270,48614,-55186,48757,-54973,48875,-54948,48930,-54997,49065,-55227,49365,-55249,49703,-55359,49963,-55337,50257,-55398,50431,-55430,50419],[-36415,42596,-36365,42747,-36304,42791,-35811,42826,-36025,42566,-36297,42528,-36380,42477,-36415,42596]],
[[-38903,33971,-38787,33869,-38703,33885,-38617,33826,-38284,33766,-38177,33808,-38042,33739,-37867,33707,-37810,33633,-37835,33492,-37905,33359,-37903,33340,-37826,33487,-37791,33689,-37307,34054,-36998,34125,-36948,34091,-36836,34108,-36560,34264,-36440,34262,-36417,34204,-36461,34113,-36279,34168,-36177,34127,-36076,34205,-36076,34319,-36046,34334,-36003,34230,-35866,34218,-35790,34068,-35774,34157,-35728,34163,-35647,34072,-35527,34039,-35365,34090,-35248,34048,-35226,34076,-35272,34108,-35119,34138,-35086,34108,-35006,34113,-35012,34145,-34908,34157,-34794,34285,-34743,34194,-34780,34166,-34733,34158,-34799,34114,-34710,34116,-34591,34197,-34577,34082,-34423,34132,-34360,34100,-34389,33985,-34738,33793,-34636,33720,-34618,33632,-34550,33627,-34525,33583,-34671,33438,-34670,33384,-34527,33311,-34497,33340,-34422,33334,-34412,33258,-34477,33208,-34548,33212,-34594,33146,-34735,33122,-34733,33165,-34782,33171,-34899,33094,-34938,32983,-34905,32851,-34982,32862,-35148,32799,-35256,32810,-35312,32722,-35285,32666,-35327,32640,-35396,32690,-35461,32685,-35482,32503,-35432,32415,-35460,32353,-35550,32334,-35653,32251,-35713,32344,-35761,32262,-35835,32265,-35839,32331,-35877,32342,-35890,32262,-35957,32249,-35898,32198,-35769,31876,-35857,31797,-35970,31776,-35964,31718,-35866,31497,-35820,31505,-35794,31562,-35758,31531,-35708,31574,-35679,31547,-35643,31586,-35599,31572,-35614,31439,-35696,31364,-35592,31297,-35548,31303,-35448,31455,-35373,31428,-35333,31345,-35264,31296,-35332,31203,-35332,31127,-35202,31169,-34956,31154,-34953,31102,-34916,31098,-34967,31062,-35114,31066,-35093,30995,-35154,30935,-35007,30829,-34908,30898,-34924,30867,-34862,30724,-34806,30758,-34721,31008,-34490,31022,-34499,31108,-34701,31177,-34627,31246,-34536,31213,-34510,31137,-34388,31040,-34427,30980,-34340,30839,-34448,30760,-34383,30695,-34409,30634,-34534,30532,-34358,30555,-34288,30526,-34258,30413,-34335,30329,-34315,30300,-34219,30321,-34083,30415,-33978,30382,-33930,30424,-33933,30332,-33976,30332,-34111,30144,-33833,29925,-33713,29969,-33501,29910,-33478,29981,-33504,30238,-33432,30238,-33370,30164,-33298,30296,-33118,30424,-32882,30359,-32824,30298,-32817,30186,-32613,29761,-32434,29774,-32277,29658,-32236,29505,-32292,29392,-32245,29308,-32041,29232,-31990,29259,-31933,29214,-31929,29082,-32013,29014,-32178,28982,-32288,28809,-32335,28786,-32694,28883,-32991,29073,-33122,29037,-33284,29103,-33318,29054,-33293,28872,-33173,28826,-33201,28782,-33250,28787,-33265,28737,-33260,28679,-33215,28659,-33234,28588,-33191,28536,-33214,28289,-33077,28105,-32940,28115,-32901,28044,-32830,28031,-32851,27892,-32817,27858,-32754,27880,-32715,27803,-32770,27779,-32828,27815,-32860,27782,-32908,27822,-33108,27857,-33163,27810,-33197,27886,-33179,27635,-33160,27613,-33140,27638,-33126,27531,-33172,27524,-33111,27114,-32995,26434,-32959,26384,-33143,25448,-33146,25187,-33057,24733,-32997,24708,-32916,24578,-32959,24561,-32846,24445,-32574,24308,-31660,23986,-31414,23931,-31450,23915,-30819,23695,-30725,23692,-31171,23856,-31091,23840,-31104,23889,-30980,24064,-30682,24079,-30601,24032,-30381,24024,-30250,23977,-30033,23823,-29755,23729,-29566,23569,-29483,23580,-29268,23480,-29166,23377,-29197,23343,-29339,23347,-29373,23315,-29239,23241,-29200,23172,-29129,23151,-28991,23022,-29122,23020,-29368,23101,-29486,23064,-29354,23014,-29317,22926,-29266,22894,-29005,22775,-29117,22855,-29041,22870,-28922,22814,-28888,22728,-27917,22418,-27814,22492,-27650,22504,-27455,22390,-27359,22496,-27315,22485,-27237,22536,-26984,22512,-26926,22401,-26876,22391,-26864,22432,-26777,22343,-26803,22313,-26764,22219,-26821,22196,-26826,22101,-26664,21835,-26166,21576,-26086,21710,-25927,21717,-25850,21764,-25643,21727,-25366,21582,-25298,21317,-24736,21536,-24117,22100,-23999,22276,-23977,22629,-23894,22961,-23695,22872,-23586,22877,-23541,22925,-23486,22879,-23471,22774,-23408,22733,-23284,22721,-23208,22627,-23158,22313,-22956,22239,-22840,22078,-22848,21988,-22770,21954,-22676,21985,-22634,21931,-22601,21942,-22577,21831,-22485,21827,-22378,21643,-22382,21501,-22194,21412,-22257,21371,-22236,21303,-22402,21298,-22453,21200,-22537,21177,-22557,21013,-22394,20903,-22363,20923,-22410,21053,-22280,21048,-22111,21131,-22029,21058,-22150,20923,-22152,20812,-21929,20768,-21928,20845,-21892,20865,-21743,20689,-21499,20650,-21456,20461,-21324,20365,-21226,20204,-21171,20188,-21047,20054,-20699,19889,-20595,19749,-20523,19570,-20310,19426,-20205,19404,-20070,19247,-19685,19081,-19493,19071,-19386,18928,-19323,19001,-19348,19021,-19320,19077,-19252,19065,-19197,19108,-19204,19203,-19135,19173,-19131,19129,-19177,19095,-19130,19058,-19198,19029,-19239,18829,-19136,18677,-19124,18521,-19062,18442,-18677,18225,-18488,18193,-18489,18083,-18370,18062,-18313,17900,-18108,17810,-18080,17735,-17816,17802,-18010,17741,-18041,17701,-17978,17660,-17883,17674,-17284,17374,-17150,17180,-17088,16941,-17011,16864,-16897,16869,-16818,16669,-16662,16717,-16555,16655,-16202,16783,-15872,16737,-15856,16672,-15932,16574,-15896,16522,-15820,16544,-15635,16412,-15355,16333,-15192,16316,-15163,16352,-15201,16408,-15148,16433,-15079,16366,-15166,16319,-15073,16156,-14590,16078,-14399,15955,-14233,15981,-14207,16009,-14240,16062,-14223,16095,-14165,16082,-14103,16019,-14199,16002,-14172,15892,-13633,15731,-13405,15769,-13194,15660,-13024,15817,-12820,15792,-12672,15845,-12617,15901,-12650,15929,-12615,15994,-12572,16018,-12509,15955,-12450,15973,-12328,15876,-12270,15886,-12263,15849,-12369,15766,-12449,15779,-12585,15729,-12629,15618,-12611,15376,-12468,15059,-12320,15044,-12283,14999,-12367,14942,-12374,14903,-12263,14874,-12315,14786,-12270,14647,-11994,14662,-11999,14626,-11959,14616,-11831,14445,-11827,14266,-11635,13937,-11656,13871,-11733,13804,-11887,13750,-11994,13658,-12212,13572,-12303,13474,-12448,13422,-12485,13330,-12472,13254,-12606,13120,-12608,13039,-12535,12981,-12459,12973,-12207,13088,-11955,13040,-11850,13060,-11491,13265,-11330,13244,-10996,13346,-10953,13623,-10905,13704,-10780,13720,-10709,13652,-10732,13844,-10629,14196,-9996,15021,-9812,15164,-9355,15192,-9136,15165,-9012,15195,-8849,15104,-8507,15007,-8668,14999,-7861,14737,-7710,14860,-7748,14881,-7696,14859,-7260,15323,-7161,16272,-7209,16260,-7172,16336,-7211,16358,-7176,16398,-7381,16383,-7356,16439,-7554,16473,-7747,16370,-7883,16380,-7851,16463,-7777,16519,-7652,16545,-7616,16852,-7495,16829,-7395,16844,-7388,16871,-7593,17237,-7590,17432,-7869,17626,-7957,17653,-8036,17585,-8109,17673,-8063,17710,-7953,17717,-7880,17660,-7849,17752,-7738,17779,-7702,17913,-7527,18009,-7389,18025,-7175,17989,-7171,17930,-7105,17893,-6846,17924,-6842,17986,-6776,18042,-6808,18126,-6783,18188,-6684,18219,-6611,18301,-6336,18443,-6421,18526,-6187,18711,-5861,18750,-5762,18715,-5759,18632,-5655,18719,-5584,18705,-5555,18642,-5532,18697,-5438,18705,-5732,18783,-5638,18811,-5679,18844,-5653,18874,-5908,18815,-5928,18845,-6003,18834,-5789,18961,-5536,18996,-5569,19045,-5681,19063,-5741,19044,-5873,19083,-5977,19051,-5967,19084,-5862,19125,-5819,19270,-5862,19314,-6045,19325,-6186,19014,-6296,18921,-6497,18889,-6906,18946,-6935,18761,-7089,18748,-7213,18578,-7338,18525,-7374,18459,-7458,18469,-7546,18600,-7494,18727,-7430,18751,-7388,18914,-7327,18931,-7276,18885,-7197,18970,-6931,18974,-7025,19027,-7019,19110,-7059,19148,-6996,19212,-6944,19360,-6848,19437,-6830,19566,-6551,19564,-6403,19447,-6302,19583,-6164,19531,-6054,19573,-5886,19407,-5872,19343,-5696,19310,-5649,19259,-5575,19364,-5321,19524,-5128,19405,-5089,19260,-5131,19180,-5024,19106,-5019,19155,-4921,19260,-4780,19227,-4656,19296,-4775,19356,-4912,19500,-4871,19618,-4856,19563,-4795,19524,-4753,19620,-4520,19684,-4478,19567,-4523,19484,-4472,19405,-4548,19280,-4459,19215,-4515,19165,-4315,19079,-4255,19097,-4246,19012,-4183,18970,-4195,18900,-3710,18681,-3856,18831,-3973,18879,-4019,19002,-4133,19092,-4118,19327,-4067,19347,-3981,19281,-3926,19282,-3926,19375,-4064,19438,-4246,19383,-4313,19406,-4274,19509,-4206,19543,-4188,19629,-4280,19629,-4289,19675,-4134,19731,-4103,19773,-4220,19865,-4001,19902,-3994,19929,-3948,19904,-3999,19845,-3982,19820,-3906,19867,-3847,19857,-3907,19977,-3867,20038,-3838,19976,-3813,19994,-3782,19956,-3709,19956,-3649,20054,-3685,20125,-3546,20152,-3460,20283,-3257,20275,-3222,20201,-3060,20150,-3056,20222,-3128,20241,-3307,20421,-3388,20367,-3503,20394,-3514,20471,-3703,20605,-3725,20559,-3619,20417,-3768,20271,-3820,20166,-3972,20177,-4029,20127,-4131,20277,-4105,20399,-4161,20451,-4226,20425,-4211,20349,-4250,20305,-4197,20274,-4249,20127,-4208,20034,-4310,20125,-4311,19985,-4362,19961,-4408,20008,-4397,19926,-4439,19921,-4459,19865,-4531,19888,-4613,19849,-4694,19893,-4795,19807,-4786,20117,-4884,20020,-4961,19857,-5027,19866,-5078,19792,-5141,19781,-5170,19881,-5225,19851,-5271,19882,-5258,19948,-5166,19958,-5100,20057,-5001,20062,-5002,20115,-4897,20175,-4951,20245,-5006,20198,-5132,20221,-5181,20165,-5272,20146,-5296,20210,-5191,20327,-5283,20360,-5349,20345,-5383,20392,-5288,20466,-5237,20428,-5179,20459,-5126,20444,-5127,20530,-5066,20550,-5038,20510,-4877,20459,-4789,20364,-4712,20370,-4671,20426,-4738,20431,-4764,20467,-4670,20505,-4607,20580,-4642,20602,-4704,20565,-4768,20625,-4757,20541,-4832,20561,-4947,20789,-4906,20845,-4907,20937,-5033,20987,-5009,21001,-5171,21035,-5259,20942,-5133,20885,-5134,20790,-5097,20763,-5116,20706,-5204,20675,-5309,20721,-5361,20830,-5460,20672,-5460,20764,-5578,20786,-5633,20755,-5637,20670,-5698,20626,-5686,20580,-5790,20606,-5908,20542,-5993,20592,-6043,20568,-6130,20601,-6126,20629,-6028,20654,-5852,20628,-5811,20678,-5875,20817,-5966,20809,-6061,20919,-6065,20988,-5995,21020,-5876,20927,-5767,21016,-5637,20912,-5589,21023,-5401,21099,-5465,21186,-5589,21156,-5763,21228,-5761,21426,-5679,21485,-5945,21761,-6026,22063,-5995,22060,-5923,21772,-5857,21697,-5786,21754,-5785,21637,-5697,21555,-5565,21576,-5474,21532,-5452,21504,-5507,21467,-5438,21387,-5171,21447,-5182,21347,-5090,21339,-5117,21260,-5042,21234,-5063,21182,-5154,21128,-5099,21107,-5142,21053,-4986,21017,-4999,21070,-4841,21019,-4880,21110,-4957,21161,-4887,21170,-4796,21289,-4933,21355,-4978,21411,-4966,21471,-5049,21511,-4993,21653,-5037,21688,-5022,21749,-5078,21738,-5102,21773,-5070,21809,-4994,21792,-4987,21949,-4748,21920,-4663,21948,-4637,21999,-4563,21983,-4509,21930,-4467,21937,-4376,21817,-4327,21822,-4199,21722,-4139,21753,-4139,21813,-3985,21823,-3911,21774,-3979,21712,-3885,21562,-3884,21436,-3948,21356,-3955,21284,-4049,21238,-3974,21220,-3925,21117,-3863,21332,-3796,21313,-3750,21398,-3809,21669,-3809,21880,-3601,22008,-3525,21996,-3486,22052,-3357,22016,-3259,22066,-3168,22006,-3093,22003,-2984,22083,-2957,22240,-3060,22115,-3258,22117,-3377,22074,-3541,22130,-3510,22272,-3709,21993,-3797,21992,-3811,22077,-3848,22041,-3886,22056,-3915,21999,-3995,22046,-4135,22032,-4203,22066,-4123,22184,-4120,22245,-4192,22243,-4340,22417,-4352,22292,-4400,22274,-4368,22221,-4393,22174,-4461,22140,-4495,22172,-4560,22151,-4558,22216,-4501,22260,-4521,22496,-4573,22447,-4647,22454,-4691,22385,-4657,22293,-4710,22090,-4881,22084,-5072,22170,-5131,22109,-5179,22106,-5258,22137,-5212,22272,-5246,22353,-5159,22510,-5190,22564,-5116,22590,-5023,22572,-4986,22663,-4822,22693,-4681,22804,-4613,22780,-4582,22720,-4588,22596,-4518,22537,-4485,22565,-4418,22516,-4374,22523,-4346,22777,-4252,22897,-4117,22928,-4149,23041,-4262,23055,-4302,23015,-4349,23048,-4428,23007,-4486,23030,-4520,23131,-4306,23261,-4099,23239,-4064,23317,-3990,23341,-3996,23384,-4138,23400,-4068,23569,-3869,23648,-3864,23794,-3815,23876,-3884,23938,-3910,24081,-3878,24123,-3723,24110,-3563,23968,-3574,23687,-3524,23644,-3568,23590,-3574,23509,-3513,23530,-3452,23505,-3385,23676,-3384,23731,-3469,23875,-3483,24094,-3366,23996,-3308,23814,-3229,23771,-3230,23684,-3270,23629,-3222,23564,-3223,23505,-3182,23511,-3098,23636,-3023,23663,-2979,23751,-2915,23779,-2859,23551,-2882,23403,-2846,23329,-2781,23366,-2809,23497,-2779,23508,-2768,23600,-2836,23683,-2578,23867,-2478,24026,-2389,23954,-2230,23937,-2047,23947,-1943,24038,-1858,24053,-1807,24013,-1768,24054,-1811,24120,-2033,24071,-2198,24107,-2351,24092,-2486,24145,-2676,23953,-2716,23982,-2782,23919,-2932,23919,-2985,23835,-3032,23866,-3135,24067,-3249,24134,-3246,24190,-3309,24277,-3228,24387,-3167,24406,-2981,24343,-2900,24351,-2870,24384,-2875,24520,-2757,24589,-2642,24477,-2575,24504,-2546,24599,-2399,24558,-2328,24571,-2289,24608,-2394,24640,-2376,24697,-2215,24743,-2155,24802,-2062,24777,-2042,24812,-1947,24833,-1899,24907,-2016,24889,-2288,25059,-2489,24963,-2513,24877,-2609,24912,-2641,24840,-2698,24945,-2807,24929,-2918,24995,-3002,25216,-2977,25301,-2730,25466,-2590,25479,-2576,25572,-2587,25607,-2683,25631,-2721,25754,-2707,25850,-2752,25889,-2756,25963,-2838,25987,-2870,26033,-2854,26161,-2945,26125,-3029,25896,-3148,25878,-3039,25780,-3145,25582,-3222,25611,-3407,25459,-3460,25295,-3458,25150,-3566,24975,-3613,25045,-3699,24987,-3778,25019,-3637,25254,-3767,25256,-3743,25303,-3764,25340,-3901,25383,-3836,25486,-3986,25498,-4001,25691,-3941,25980,-3986,25979,-4021,25887,-4090,25847,-4257,25885,-4223,25973,-4015,26042,-3943,26178,-4176,26111,-4314,26195,-4464,26068,-4733,26120,-4792,26170,-4779,26250,-4834,26405,-4675,26689,-4639,26890,-4516,27002,-4588,27188,-4535,27288,-4286,27206,-4165,27019,-4195,26876,-4175,26762,-4035,26586,-3923,26527,-3892,26545,-3871,26771,-3753,26783,-3723,26814,-3765,26883,-3752,26969,-3812,27019,-3953,27026,-3968,27070,-3676,27119,-3514,27082,-3326,27149,-3330,27179,-3592,27151,-3783,27187,-3854,27264,-3845,27389,-3956,27237,-3997,27270,-3987,27319,-4065,27350,-4157,27277,-4201,27298,-4269,27430,-4286,27616,-4213,27737,-4045,27842,-4111,27890,-4132,27960,-4337,27855,-4442,27861,-4461,27958,-4423,28062,-4501,28121,-4555,28264,-4487,28415,-4580,28440,-4651,28512,-4820,28800,-4982,28816,-5095,28781,-5103,28731,-5202,28720,-5264,28783,-5335,28762,-5466,28945,-5509,29076,-5515,29327,-5642,29458,-5680,29439,-5588,29302,-5667,29141,-5656,28952,-5580,28861,-5584,28794,-5623,28773,-5667,28822,-5708,28810,-5745,28728,-5723,28652,-5766,28621,-5861,28740,-5875,28936,-5943,28898,-6006,28914,-6025,28877,-5942,28770,-5932,28649,-6035,28598,-6070,28616,-6067,28708,-6126,28789,-6107,28960,-6221,28998,-6290,28913,-6458,29115,-6514,29138,-6681,29380,-6356,29554,-6220,29408,-6035,29408,-6036,29497,-5946,29663,-5935,29760,-6122,30061,-6321,30111,-6340,30056,-6160,29979,-6121,29931,-6208,29959,-6356,29941,-6606,29797,-6718,29814,-6564,29632,-6560,29584,-6756,29519,-6808,29568,-6949,29562,-6784,29470,-6774,29366,-6675,29200,-6820,29178,-6874,29206,-6940,29094,-7100,29014,-6970,29032,-6868,29127,-6740,29056,-6728,29108,-6652,29098,-6522,28998,-6507,28935,-6433,28875,-6485,28863,-6454,28792,-6515,28727,-6581,28680,-6713,28679,-6699,28655,-6588,28613,-6345,28765,-6292,28741,-6259,28648,-6293,28573,-6208,28493,-6218,28423,-6267,28401,-6249,28370,-6086,28338,-5958,28427,-5920,28427,-5918,28374,-5853,28416,-5768,28281,-5818,28206,-5976,28117,-6028,28050,-6134,28049,-6051,28030,-5979,27962,-5993,27800,-5863,27912,-5861,28053,-5646,28182,-5571,28195,-5465,28154,-5446,28058,-5361,28147,-5262,28051,-5071,28140,-5041,28087,-4987,28097,-4970,28059,-5022,28029,-4999,27965,-5092,28014,-5123,27947,-5046,27904,-5029,27814,-5227,27712,-5269,27650,-5413,27668,-5558,27599,-5645,27680,-5813,27594,-5943,27633,-5941,27428,-5774,27489,-5662,27380,-5666,27217,-5773,26925,-5875,26927,-5973,26810,-6018,26895,-6023,27110,-6117,27079,-6309,27161,-6465,27105,-6445,27034,-6255,26946,-6213,26818,-6260,26734,-6122,26499,-6269,26441,-6302,26370,-6268,26227,-6402,25946,-6207,25778,-6086,25803,-6050,25779,-6035,25687,-6076,25686,-6038,25640,-6081,25572,-6045,25526,-5935,25496,-5855,25536,-5798,25516,-5810,25549,-5671,25463,-5727,25472,-5707,25439,-5776,25310,-5766,25229,-5796,25245,-5866,25181,-5785,25111,-5811,25079,-5790,25036,-5708,24974,-5698,24917,-5781,24836,-5732,24695,-5650,24700,-5530,24647,-5487,24681,-5379,24677,-5372,24567,-5320,24536,-5268,24421,-5241,24271,-5192,24260,-5035,24352,-4976,24334,-4915,24419,-4847,24317,-4881,24304,-4894,24234,-4970,24252,-5046,24169,-5094,24173,-5139,24230,-5184,24211,-5321,24004,-5352,23979,-5372,24000,-5352,23804,-5438,23708,-5554,23769,-5583,23856,-5521,23935,-5406,23986,-5391,24060,-5418,24083,-5500,24005,-5632,23966,-5755,23848,-5879,23800,-5917,23832,-6017,23770,-6070,23841,-6045,23890,-6143,23937,-6147,24057,-6228,24103,-6219,24160,-6268,24193,-6228,24383,-6148,24490,-5822,24481,-5760,24553,-5772,24616,-5888,24675,-5937,24639,-6056,24659,-6077,24751,-6010,24841,-6091,24902,-6157,24886,-6253,24736,-6292,24718,-6274,24772,-6332,24844,-6244,24924,-6366,25011,-6372,25089,-6325,25164,-6455,25289,-6708,25322,-6680,25136,-6546,24840,-6575,24799,-6556,24742,-6525,24739,-6491,24494,-6425,24428,-6480,24436,-6441,24230,-6464,24108,-6388,24127,-6413,24068,-6463,24052,-6438,24011,-6346,24036,-6362,23959,-6398,23945,-6360,23921,-6284,24017,-6298,23904,-6170,23811,-6083,23635,-6091,23450,-6063,23444,-6191,23231,-6146,23206,-6198,23155,-6172,22987,-6151,22962,-6112,23031,-5970,22943,-5870,22925,-5745,22988,-5774,23068,-5747,23110,-5631,22969,-5628,22881,-5589,22842,-5634,22789,-5766,22787,-5876,22886,-5978,22794,-5905,22681,-5918,22642,-5848,22649,-5794,22581,-5834,22480,-5765,22478,-5738,22428,-5810,22403,-5783,22314,-5908,22348,-5937,22325,-5924,22239,-5995,22230,-6009,22155,-6042,22163,-6107,22515,-6096,22734,-6211,23022,-6341,22811,-6414,22835,-6470,22750,-6531,22771,-6531,22655,-6614,22596,-6657,22499,-6712,22480,-6731,22408,-6846,22288,-6969,22291,-6926,22137,-6948,22071,-6902,22047,-6757,22152,-6660,22099,-6442,22116,-6403,22176,-6378,22163,-6405,22019,-6490,21926,-6629,21910,-6676,21940,-6875,21853,-6863,21776,-6694,21714,-6670,21591,-6562,21522,-6631,21318,-6704,21288,-6796,21337,-6724,21202,-6741,21040,-6766,21012,-6802,21076,-6827,21037,-6866,21043,-6876,20968,-6932,20949,-7007,20998,-7066,20885,-7048,20804,-7176,20788,-7160,20706,-7328,20697,-7410,20597,-7471,20587,-7493,20666,-7432,20733,-7466,20773,-7436,20834,-7538,20899,-7493,20955,-7489,21049,-7571,21023,-7627,21052,-7713,21015,-7735,21042,-7599,21092,-7442,21206,-7446,21259,-7570,21282,-7648,21243,-7722,21312,-7806,21207,-7836,21239,-7840,21391,-7931,21388,-7964,21333,-7987,21357,-7823,21503,-7631,21456,-7686,21518,-7605,21679,-7668,21692,-7737,21637,-7787,21673,-7940,21615,-7944,21700,-7902,21769,-7931,21825,-7884,21901,-8052,22015,-8091,21959,-8011,21907,-8007,21853,-8147,21630,-8346,21643,-8499,21770,-8511,21879,-8617,22015,-8742,22090,-8654,22192,-8697,22277,-8665,22353,-8687,22356,-8803,22080,-8730,21847,-8846,21813,-8719,21796,-8659,21832,-8577,21682,-8207,21497,-8131,21258,-8064,21169,-8172,21077,-8028,21086,-8096,20937,-7957,20813,-8092,20723,-7875,20675,-7938,20599,-8047,20595,-8090,20504,-8054,20460,-8054,20365,-8121,20313,-8183,20323,-8257,20252,-8182,20136,-8116,20098,-7919,20080,-7974,19985,-8135,19936,-8200,19865,-8273,19955,-8285,20086,-8422,20221,-8371,20296,-8252,20369,-8339,20442,-8302,20536,-8375,20517,-8509,20381,-8550,20517,-8687,20551,-8620,20706,-8781,20668,-8915,20791,-9069,20856,-9043,20899,-9087,20937,-9085,21040,-9143,21088,-9123,21207,-9184,21260,-9185,21408,-9243,21481,-9220,21542,-9262,21568,-9356,21526,-9355,21603,-9288,21669,-9359,21686,-9339,21772,-9386,21864,-9490,21909,-9458,21777,-9496,21707,-9448,21615,-9519,21540,-9576,21568,-9638,21332,-9412,21377,-9334,21282,-9274,21062,-9310,21019,-9302,20932,-9513,20908,-9574,20848,-9409,20783,-9333,20823,-9178,20708,-9101,20692,-9092,20549,-9049,20481,-9103,20434,-9108,20350,-9079,20325,-8920,20367,-8726,20299,-8658,20150,-8758,20098,-8752,20018,-8597,20009,-8589,19945,-8488,19813,-8525,19789,-8620,19827,-8733,19927,-8818,19894,-8883,19909,-8714,19740,-8820,19723,-8712,19715,-8755,19659,-8813,19649,-8943,19716,-9003,19654,-8957,19578,-8861,19530,-8816,19410,-8732,19388,-8721,19355,-8768,19271,-8887,19269,-8875,19096,-8987,19083,-9095,18973,-9100,18910,-9177,18919,-9298,19052,-9348,19035,-9391,18953,-9501,18998,-9580,18929,-9685,19056,-9735,18949,-9900,18978,-9943,18924,-10017,18947,-10141,18916,-10126,18878,-10039,18875,-9943,18793,-10101,18647,-9985,18566,-9996,18468,-9839,18483,-9757,18676,-9586,18691,-9603,18601,-9684,18497,-9809,18466,-9608,18341,-9675,18273,-9618,18214,-9605,18047,-9565,18018,-9390,18023,-9412,17953,-9365,17895,-9414,17892,-9401,17823,-9466,17769,-9572,17843,-9691,17750,-9788,17800,-9731,17913,-9750,17952,-9953,17934,-10054,18050,-10122,17987,-10183,17999,-10244,18054,-10246,18197,-10309,18175,-10411,18198,-10510,18157,-10527,18092,-10488,17975,-10360,17894,-10284,17763,-10126,17741,-10087,17648,-10085,17589,-10134,17586,-10153,17543,-10054,17376,-10052,17316,-10136,17321,-10152,17236,-10205,17242,-10248,17202,-10280,17227,-10309,17180,-10497,17245,-10584,17219,-10612,17171,-10594,17229,-10629,17314,-10815,17371,-10811,17432,-10714,17562,-10900,17549,-10935,17468,-11005,17450,-11063,17491,-11194,17416,-11318,17442,-11293,17502,-11349,17621,-11455,17568,-11586,17641,-11736,17616,-11856,17664,-11868,17760,-11963,17835,-11985,17896,-11933,17999,-11811,18103,-11759,18107,-11821,18225,-11725,18354,-11799,18397,-11833,18463,-11748,18644,-11819,18740,-11963,18826,-11965,19025,-12106,19077,-12174,19190,-12092,19339,-12095,19412,-12138,19457,-11850,19609,-12002,19710,-12141,19871,-12033,20101,-11875,20189,-11876,20286,-12006,20439,-12133,20887,-12110,21028,-12000,21108,-12061,21241,-12025,21409,-12066,21499,-12016,21530,-11863,21468,-11699,21450,-11667,21413,-11651,21463,-11526,21456,-11457,21393,-11354,21405,-11261,21290,-11196,21461,-11115,21481,-11065,21397,-10965,21346,-10951,21396,-11114,21589,-11036,21652,-10972,21869,-11002,21881,-11083,21815,-11190,21872,-11218,21822,-11211,21618,-11299,21527,-11399,21499,-11437,21591,-11373,21704,-11529,21907,-11587,21900,-11515,21783,-11555,21633,-11611,21631,-11633,21698,-11722,21649,-11808,21741,-11861,21700,-11974,21739,-11916,21950,-11672,21958,-11621,21999,-11583,21977,-11566,22012,-11650,22069,-11835,22014,-11943,22030,-12048,22089,-12091,22210,-11950,22541,-11778,22677,-11646,22841,-11513,22883,-11388,22833,-11339,22745,-11299,22777,-11231,22750,-11277,22903,-11311,22915,-11279,22987,-11178,23101,-10982,23227,-10884,23326,-10893,23359,-11173,23259,-11248,23199,-11367,23213,-11454,23104,-11665,22994,-11723,23017,-11715,23080,-11861,23126,-11797,22981,-11822,22866,-11915,22771,-11931,22660,-12014,22614,-12057,22512,-12113,22493,-12165,22349,-12233,22269,-12233,22139,-12297,22081,-12353,22084,-12339,22031,-12397,21983,-12399,21767,-12234,21970,-12123,21992,-12070,21958,-12044,21883,-12109,21691,-12199,21598,-12349,21581,-12372,21503,-12345,21382,-12420,21265,-12508,21319,-12518,21391,-12617,21365,-12672,21268,-12761,21261,-12794,21225,-12750,21146,-12557,21237,-12436,21142,-12532,20907,-12564,20893,-12531,20821,-12569,20725,-12848,20557,-12826,20484,-12656,20435,-12715,20384,-12882,20409,-13063,20251,-13193,20268,-13251,20241,-13427,20030,-13515,20052,-13550,19983,-13531,19917,-13676,19852,-13627,19800,-13691,19723,-13756,19755,-13705,19834,-14048,19861,-13932,20059,-14186,19967,-13897,20322,-13874,20440,-13768,20647,-14049,20862,-14053,20916,-13981,20939,-13995,20998,-14049,21001,-14127,21175,-14244,21262,-14381,21446,-14365,21602,-14172,21821,-14308,21911,-14233,21936,-14233,22037,-14108,22085,-14019,22099,-13947,22008,-13903,22048,-13863,22036,-13863,22090,-13757,22223,-13577,22100,-13699,22345,-13504,22581,-13410,22572,-13236,22658,-13089,22629,-12988,22802,-12950,22781,-12901,22605,-12831,22836,-12955,22919,-12847,23074,-12812,23261,-12727,23300,-12561,23266,-12507,23352,-12649,23570,-12677,23394,-12837,23320,-13017,23031,-13162,22910,-13302,23128,-13321,23036,-13254,22872,-13270,22817,-13530,22794,-13708,22697,-13769,22991,-13796,22800,-13856,22818,-13881,22776,-13804,22617,-13897,22519,-14071,22599,-14096,22500,-13972,22456,-13900,22367,-13894,22285,-14226,22206,-14407,22103,-14553,22064,-14821,22177,-14914,22342,-14908,22682,-14964,22725,-14988,22844,-14883,23146,-14762,23297,-14818,23305,-14909,23252,-14943,23277,-15043,23134,-15140,23090,-15131,23049,-15056,23041,-15041,22986,-15139,22902,-15170,22925,-15179,23091,-15282,23137,-15314,23318,-15428,23328,-15420,23237,-15470,23163,-15642,23104,-15626,23188,-15654,23201,-15751,23081,-15736,22980,-15925,22895,-15775,22852,-15739,22742,-15632,22808,-15568,22792,-15593,22715,-15519,22606,-15608,22545,-15620,22352,-15578,22253,-15607,22190,-15789,22009,-15921,21929,-16144,21950,-16332,21913,-16489,21819,-16450,22229,-16508,22299,-16515,22385,-16648,22484,-16673,22842,-16861,22886,-16969,23020,-17371,22854,-17408,22855,-17479,22958,-17527,22957,-17591,22403,-17741,22269,-17801,22379,-17796,22484,-17883,22483,-17948,22643,-18073,22710,-18080,22922,-18039,23029,-17686,23145,-17712,23308,-17765,23340,-17749,23429,-17816,23481,-17809,23556,-17897,23606,-18017,23749,-18177,23656,-18241,23693,-18449,23688,-18578,23609,-18596,23625,-18375,23811,-18302,23950,-18069,23987,-18053,24233,-17936,24530,-17784,24511,-17683,24570,-17415,24565,-17219,24696,-16990,24736,-16884,24713,-16655,24525,-16572,24325,-16546,24091,-16477,23996,-16441,24141,-16450,24304,-16549,24739,-16528,24781,-16365,24796,-16254,24880,-16012,24780,-15827,24777,-15764,24716,-15692,24800,-15514,24833,-15414,24769,-15320,24873,-15306,24934,-15338,24996,-15266,24996,-14977,25117,-14847,24957,-14766,24914,-14700,25074,-14482,25181,-14384,25078,-14425,24976,-14535,24987,-14570,24923,-14637,24892,-14485,24769,-14349,24474,-14338,24427,-14423,24312,-14435,24215,-14294,24221,-14266,24122,-14207,24067,-14217,23821,-14184,23806,-14027,24081,-14153,24288,-14128,24366,-13766,24499,-13815,24552,-14035,24507,-14161,24567,-14216,24695,-14136,24812,-14126,24888,-14084,24918,-13961,24907,-13911,24845,-13889,24916,-13780,24949,-13730,25053,-13735,25358,-13599,25482,-13548,25657,-13400,25770,-13263,25855,-13154,25855,-12909,25722,-12807,25826,-12818,25915,-12865,25941,-12795,26033,-12894,26094,-12918,26168,-12897,26202,-12795,26190,-12755,26257,-12650,26313,-12679,26358,-12600,26512,-12494,26546,-12424,26661,-12476,26715,-12487,26804,-12400,26983,-12367,27143,-12196,27254,-12228,27452,-12159,27752,-12004,27634,-11862,27183,-11727,26935,-11794,26607,-11938,26501,-11995,26341,-12012,25919,-11894,25927,-11805,25860,-11776,25920,-11888,26149,-11841,26246,-11727,26301,-11693,26450,-11525,26370,-11398,26251,-11290,26219,-11410,26374,-11370,26477,-11515,26467,-11639,26560,-11619,26686,-11506,26715,-11568,26770,-11535,26927,-11419,27008,-11290,26988,-11158,26910,-11092,26733,-10994,26743,-11051,26786,-11060,26847,-10977,26858,-10980,26960,-11074,26976,-11224,27124,-11334,27168,-11362,27229,-11504,27156,-11618,27210,-11629,27322,-11600,27367,-11682,27393,-11700,27433,-11505,27440,-11490,27507,-11415,27585,-11446,27662,-11678,27652,-11710,27742,-11639,27828,-11584,27839,-11456,27750,-11360,27772,-11219,27714,-11364,27885,-11246,28352,-11049,28447,-10896,28419,-10716,28306,-10659,28217,-10679,27876,-10540,27796,-10575,28082,-10468,28101,-10559,28265,-10491,28425,-10653,28448,-10748,28555,-10741,28612,-10638,28663,-10515,28606,-10262,28599,-10118,28502,-10045,28575,-9959,28478,-9885,28495,-9746,28444,-9730,28502,-9768,28550,-10071,28689,-10069,28816,-9953,28905,-9773,28924,-9505,28815,-9660,29055,-9949,29019,-10121,29039,-10244,28926,-10397,29066,-10313,29198,-10202,29227,-10217,29299,-10158,29429,-10071,29402,-10016,29428,-10042,29559,-9972,29651,-9881,29632,-9796,29663,-9526,29470,-9505,29524,-9641,29722,-9441,29786,-9427,29907,-9395,29933,-9313,29930,-9218,29869,-9186,29887,-9233,30091,-9107,30445,-9161,30433,-9271,30261,-9330,30039,-9393,30002,-9477,30027,-9591,30422,-9533,30629,-9596,30880,-9393,31061,-9216,31089,-9161,31363,-9178,31450,-9026,31425,-9092,31520,-9072,31615,-8992,31589,-8902,31645,-8908,31684,-8995,31658,-9055,31743,-9170,31709,-9187,31767,-9146,31847,-9293,31845,-9241,31666,-9280,31548,-9354,31468,-9331,31287,-9437,31236,-9540,31308,-9707,31177,-9736,31203,-9710,31283,-9787,31390,-9783,31497,-9836,31526,-9849,31424,-9921,31407,-9945,31352,-9869,31254,-9898,31028,-10107,30880,-10405,30982,-10434,30930,-10496,31000,-10577,30972,-10679,31004,-10593,30936,-10315,30888,-10188,30781,-10068,30760,-10019,30713,-10034,30565,-10068,30556,-10088,30635,-10129,30613,-10107,30474,-10157,30356,-10153,30094,-10284,29972,-10350,29734,-10498,29606,-10673,29534,-10784,29602,-10873,29742,-10859,29801,-10798,29844,-10842,29979,-10983,30080,-10980,29932,-11014,29906,-11379,30131,-11121,29809,-11175,29518,-11128,29464,-11184,29422,-11160,29362,-11217,29346,-11299,29216,-11403,29143,-11440,28958,-11493,28902,-11552,29104,-11529,29185,-11592,29183,-11741,29268,-11604,28997,-11693,28943,-11651,28822,-11668,28746,-11729,28713,-11792,28763,-11831,28708,-11917,28675,-12079,28731,-12006,28632,-12088,28587,-12199,28453,-12127,28389,-12089,28295,-12078,27991,-12110,27890,-12145,27868,-12219,27923,-12249,28086,-12331,28165,-12331,28243,-12394,28357,-12308,28439,-12380,28498,-12380,28620,-12423,28641,-12494,28455,-12493,28345,-12567,28364,-12586,28341,-12568,28205,-12620,28114,-12631,27960,-12822,27969,-12788,27916,-12824,27849,-12926,27822,-13025,27852,-13174,27675,-13237,27706,-13314,27684,-13108,27266,-13155,27246,-13296,27298,-13406,27394,-13477,27310,-13374,27260,-13270,27114,-13241,27059,-13254,26983,-13314,26920,-13502,26888,-13636,27001,-13666,27095,-13717,27094,-13717,27015,-13777,26981,-13660,26929,-13657,26819,-13575,26725,-13559,26578,-13677,26603,-13794,26526,-13932,26507,-13969,26304,-14185,26120,-14226,26134,-14232,26208,-14125,26387,-14191,26425,-14208,26364,-14376,26264,-14408,26099,-14551,26065,-14572,26146,-14612,26143,-14600,26037,-14643,25988,-14752,25980,-14818,26032,-14970,26057,-15037,25930,-15165,25919,-15428,25965,-15522,25838,-15609,25811,-15710,25839,-15849,26003,-16050,25800,-16331,25839,-16492,25916,-16570,25877,-16555,26157,-16673,26196,-16723,26150,-16799,26148,-16813,25983,-16968,25955,-17021,25889,-17097,25932,-17235,25887,-17330,25899,-17407,25835,-17461,25837,-17528,25899,-17554,25986,-17540,26315,-17325,26520,-17124,26605,-17010,26742,-16844,26789,-16712,26886,-16457,26988,-16213,26880,-16218,27029,-15973,27161,-15885,27146,-15866,27030,-15698,27057,-15609,27112,-15547,27070,-15518,27237,-15440,27328,-15301,27379,-15180,27352,-15148,27433,-15001,27492,-14931,27593,-14793,27605,-14764,27679,-14443,27933,-14368,27951,-14248,27865,-14046,27847,-14249,27973,-14269,28030,-14205,28065,-14179,28163,-13965,28465,-13854,28522,-13811,28477,-13697,28909,-13527,28825,-13662,29038,-13619,29089,-13642,29291,-13587,29360,-13479,29325,-13463,29489,-13600,29615,-13650,29731,-13557,29886,-13474,29938,-13403,30224,-13305,30413,-13325,30452,-13414,30328,-13492,30328,-13547,30101,-13647,29971,-13738,29934,-13782,29718,-13741,29556,-13639,29480,-13629,29395,-13739,29370,-13878,29404,-13774,29248,-13832,29134,-13898,29165,-13930,29139,-13871,29067,-13866,28954,-14056,28799,-14129,28622,-14120,28518,-14209,28388,-14291,28395,-14347,28336,-14506,28286,-14664,28353,-14878,28338,-14949,28388,-15059,28402,-15077,28366,-14974,28267,-14626,28242,-14611,28209,-14656,28121,-14727,28081,-14833,28107,-14874,28024,-14841,27954,-14979,27967,-15083,27842,-15314,27801,-15381,27824,-15414,27781,-15461,27911,-15455,28001,-15526,28041,-15538,28122,-15397,28296,-15219,28367,-15343,28378,-15445,28435,-15659,28101,-15620,27880,-15629,27680,-15864,27574,-15934,27610,-15978,27565,-16487,27511,-16578,27662,-16587,27823,-16639,27947,-16556,28060,-16340,28194,-16179,28617,-16226,28696,-16215,28778,-16246,28792,-16339,28605,-16337,28493,-16442,28303,-16480,28269,-16535,28282,-16537,28231,-16634,28191,-16813,27980,-16907,27985,-16915,27918,-16821,27830,-16827,27683,-16746,27525,-16749,27406,-16806,27376,-16870,27447,-16972,27447,-17047,27502,-17100,27469,-17124,27357,-17175,27333,-17206,27489,-17239,27498,-17344,27386,-17446,27387,-17403,27191,-17615,27092,-17696,27127,-17746,27060,-17791,27225,-17792,27364,-17756,27407,-17788,27511,-17716,27443,-17542,27470,-17530,27540,-17443,27651,-17508,27697,-17565,27842,-17504,27876,-17456,27991,-17232,28084,-17467,28200,-17452,28241,-17395,28251,-17380,28313,-17473,28460,-17466,28774,-17498,28826,-17460,28933,-17520,29078,-17467,29217,-17529,29292,-17550,29443,-17652,29508,-17638,29654,-17022,29808,-16874,29791,-16702,29703,-16713,29782,-16644,29820,-16819,29900,-16811,30028,-16611,30133,-16429,30150,-16383,30189,-16256,30171,-16334,30285,-16395,30313,-16412,30468,-16450,30502,-16509,30483,-16569,30384,-16743,30469,-16645,30542,-16632,30625,-16693,30736,-16680,30819,-16621,30881,-16706,30821,-16772,30635,-16823,30610,-16884,30631,-16922,30555,-17009,30591,-17023,30657,-16944,30758,-16961,30879,-17169,31066,-17231,31280,-17370,31276,-17340,31426,-17260,31583,-17120,31557,-16996,31427,-16921,31422,-16938,31560,-17022,31625,-17052,31726,-17106,31754,-17096,31804,-17041,31823,-17075,31887,-17016,31922,-16966,32068,-16808,31990,-16402,31624,-16324,31695,-16467,31782,-16563,31783,-16684,31906,-16703,31974,-16493,32004,-16337,32096,-16175,32112,-16062,32218,-16456,32135,-16527,32152,-16606,32108,-16662,32143,-16734,32000,-16948,32141,-17046,32069,-17108,32067,-17250,32128,-17477,32533,-17455,32597,-17388,32638,-17324,32616,-17228,32641,-17074,32567,-17122,32695,-17104,32732,-17037,32722,-17002,32654,-16942,32626,-16967,32806,-17054,32877,-17141,33049,-17060,33101,-16902,33056,-16887,33093,-16976,33150,-16864,33134,-16839,33161,-16918,33222,-16835,33227,-16825,33261,-16991,33447,-16913,33509,-16818,33759,-16674,33755,-16749,33864,-16644,33906,-16639,34014,-16548,34019,-16540,34111,-16425,34231,-16293,34246,-16338,34321,-16325,34361,-16220,34360,-16167,34419,-16066,34397,-16122,34522,-16115,34566,-16040,34612,-16077,34701,-16002,34860,-16021,34915,-16216,34847,-16243,34799,-16359,34805,-16426,34672,-16515,34625,-16528,34528,-16586,34500,-16623,34528,-16545,34880,-16628,34983,-16568,35038,-16639,35089,-16607,35159,-16706,35211,-16685,35306,-16635,35334,-16658,35388,-16619,35472,-16763,35474,-16765,35596,-16812,35667,-16755,35743,-16784,35805,-16724,35916,-16788,36073,-16738,36226,-16627,36279,-16634,36359,-16436,36443,-16531,36507,-16671,36532,-16696,36410,-16806,36267,-16894,36212,-17049,35884,-17099,35560,-17003,35451,-17186,35471,-16992,35249,-17026,35120,-16986,34865,-17094,34555,-17107,34403,-17149,34339,-17235,34316,-17283,34392,-17352,34416,-17437,34582,-17464,34528,-17452,34354,-17521,34320,-17618,34355,-17584,34313,-17617,34200,-17329,34186,-17345,34003,-17445,33788,-17439,33677,-17537,33551,-17633,33549,-17606,33432,-17700,33374,-17678,33286,-17708,33249,-17831,33298,-17761,33104,-17770,32963,-17868,32942,-18077,33025,-18112,32985,-18172,32996,-18236,32955,-17962,32864,-17878,32757,-17959,32529,-18062,32427,-18086,32213,-18319,32159,-18420,32078,-18261,31800,-18258,31703,-18306,31644,-18536,31631,-18645,31730,-18609,31876,-18464,32069,-18635,32001,-18705,31928,-18947,31887,-19025,31917,-19119,32040,-19115,32212,-19065,32347,-18979,32464,-18896,32474,-18878,32599,-18822,32651,-18716,32935,-18869,32917,-18921,32871,-18931,32774,-19034,32700,-19180,32784,-19147,32642,-19284,32440,-19372,32485,-19527,32691,-19533,32756,-19449,32913,-19366,32987,-19341,33125,-19353,33309,-19425,33392,-19477,33402,-19529,33334,-19575,33365,-19418,33498,-19527,33650,-19500,33870,-19436,33910,-19320,33875,-19413,34058,-19475,34365,-19295,34486,-19060,34495,-19106,34565,-19346,34576,-19420,34613,-19512,34835,-19468,34985,-19664,35020,-19608,34777,-19466,34445,-19525,34366,-19733,34354,-19826,34292,-19714,34218,-19739,34099,-19803,34052,-19827,33980,-19790,33838,-19849,33837,-20183,34019,-20222,34122,-20171,34227,-20270,34121,-20352,34119,-20496,34234,-20508,34320,-20565,34234,-20699,34207,-20896,34322,-20895,34255,-20831,34164,-20842,34044,-20896,33976,-20999,34004,-21161,34125,-21380,34110,-21746,34156,-21825,34101,-21990,34114,-21912,34067,-21689,34042,-21607,33976,-21583,34033,-21481,34014,-21451,33941,-21406,34004,-21354,34001,-21287,33961,-21315,33889,-21209,33921,-21155,33862,-21056,33853,-20947,33751,-20953,33656,-21278,33647,-21459,33523,-21565,33564,-21607,33505,-21702,33476,-21692,33430,-21463,33451,-21193,33558,-21072,33511,-21041,33402,-20956,33447,-20896,33421,-20842,33442,-20760,33359,-20738,33465,-20661,33532,-20609,33542,-20537,33498,-20332,33578,-20311,33541,-20255,33537,-20161,33396,-20162,33274,-20061,33098,-20193,33155,-20237,33119,-20146,33048,-20061,32904,-20054,32841,-20165,32676,-20088,32631,-20012,32649,-19954,32619,-19897,32399,-19927,32349,-19989,32337,-20172,32401,-20267,32502,-20207,32588,-20220,32622,-20388,32576,-20494,32584,-20545,32524,-20749,32558,-20760,32532,-20631,32373,-20707,32162,-20869,32105,-20885,32023,-20942,31996,-21187,32131,-21328,31826,-21408,31852,-21503,32012,-21573,31994,-21528,31924,-21525,31827,-21634,31666,-21795,31581,-21796,31505,-21666,31515,-21342,31658,-21267,31579,-21233,31720,-21195,31738,-21146,31635,-21061,31633,-20966,31803,-20926,31708,-20762,31715,-20673,31614,-20591,31631,-20499,31597,-20495,31716,-20451,31792,-20364,31821,-20282,31787,-20213,31681,-20268,31510,-20094,31297,-20054,31041,-20169,30850,-20301,30777,-20218,30555,-20247,30466,-20053,30429,-20047,30547,-19964,30679,-19843,30725,-19703,30708,-19523,30566,-19538,30463,-19611,30393,-19541,30343,-19536,30283,-19473,30213,-19392,30207,-19400,30353,-19316,30394,-19187,30377,-19160,30289,-19093,30251,-19157,30092,-19271,30002,-19252,29922,-19177,29959,-19154,29903,-19065,29959,-18857,29874,-18849,29818,-18992,29821,-19041,29784,-19037,29744,-18832,29580,-18771,29582,-18722,29649,-18630,29631,-18563,29499,-18696,29309,-18946,29491,-19018,29500,-19059,29433,-18976,29365,-18945,29291,-19018,29281,-19053,29153,-19166,29098,-19169,28961,-19311,28851,-19444,28965,-19507,28962,-19568,28886,-19663,28894,-19662,28992,-19786,29033,-19857,29168,-19971,29216,-20011,29320,-20145,29376,-20193,29474,-20250,29448,-20353,29479,-20524,29724,-20494,29817,-20429,29863,-20379,30098,-20296,30194,-20320,30287,-20295,30422,-20333,30440,-20501,30314,-20550,30217,-20624,30222,-20679,30185,-20717,30220,-20810,30223,-20806,30164,-20852,30095,-21028,30074,-21091,30143,-21248,30190,-21224,30275,-21107,30254,-21097,30336,-21224,30453,-21253,30574,-21438,30826,-21469,30810,-21479,30651,-21597,30605,-21568,30583,-21599,30365,-21526,30163,-21606,30081,-21763,30056,-21877,30111,-21966,30079,-22084,30122,-22183,30063,-22325,30132,-22391,30240,-22484,30150,-22631,30083,-22757,30072,-22889,29930,-22587,29890,-22562,29803,-22470,29803,-22433,29736,-22314,29694,-22191,29517,-22112,29636,-22019,29389,-21913,29265,-21897,29298,-21962,29472,-22031,29536,-22003,29618,-21932,29530,-21739,29492,-21585,29414,-21533,29288,-21620,29237,-21627,29189,-21379,29018,-21371,28964,-21489,28874,-21608,28857,-21765,28990,-21900,29243,-21920,29201,-21877,29107,-21899,28907,-21881,28827,-21590,28511,-21618,28450,-21811,28373,-21726,28329,-21736,28262,-21694,28239,-21587,28297,-21492,28271,-21367,28094,-21358,28012,-21506,27990,-21577,27945,-21739,27977,-21898,27800,-21883,27657,-21986,27733,-21917,27868,-21992,27988,-22154,27980,-22093,27663,-22195,27574,-22188,27490,-22330,27598,-22374,27556,-22348,27405,-22453,27335,-22650,27350,-22843,27302,-22894,27181,-22707,27060,-22748,26967,-22705,26884,-22785,26817,-23003,26847,-23067,26903,-23169,27136,-23241,27433,-23369,27497,-23480,27403,-23543,27488,-23485,27547,-23398,27549,-23340,27666,-23212,27705,-23158,28018,-23290,27754,-23356,27766,-23421,27720,-23597,27697,-23599,27652,-23730,27595,-23802,27677,-23744,27814,-23776,27910,-23861,27776,-23982,27724,-24248,27964,-24428,27975,-24396,28186,-24474,28154,-24565,28046,-24801,28038,-25003,28095,-24864,28237,-25112,28257,-25080,28278,-25103,28303,-25195,28324,-25124,28477,-25036,28527,-24940,28521,-24888,28579,-24993,28678,-24880,28684,-24773,28792,-24545,28841,-24329,28739,-24332,28806,-24557,28904,-24662,29024,-24580,29045,-24432,29003,-24281,28859,-24216,28937,-24208,29018,-24123,29044,-24029,29133,-24145,29179,-24247,29166,-24312,29197,-24419,29169,-24484,29206,-24492,29294,-24408,29323,-24431,29381,-24407,29407,-24426,29492,-24514,29533,-24492,29593,-24521,29684,-24488,29709,-24582,29762,-24587,29864,-24662,29855,-24696,29922,-24707,29891,-24750,29903,-24720,29956,-24762,29971,-24712,30037,-24586,30074,-24728,30144,-24759,30274,-24802,30306,-24872,30298,-24899,30190,-25004,30105,-25041,30003,-24964,29911,-24896,29901,-24878,29855,-24841,29881,-24757,29835,-24648,29719,-24704,29706,-24686,29665,-24809,29530,-24797,29508,-24818,29517,-24824,29709,-24870,29806,-24952,29733,-24981,29441,-25039,29360,-25085,29362,-25147,29430,-25096,29553,-25178,29661,-25260,29531,-25399,29646,-25407,29584,-25349,29558,-25361,29482,-25506,29559,-25515,29624,-25622,29574,-25659,29598,-25658,29764,-25614,29834,-25797,29891,-25856,30074,-25610,30055,-25447,29991,-25360,30082,-25517,30104,-25555,30152,-25575,30272,-25472,30438,-25713,30453,-25753,30505,-25676,30520,-25669,30600,-25368,30697,-25401,30741,-25560,30732,-25533,30840,-25561,30939,-25499,31062,-25562,31187,-25535,31546,-25681,31525,-25793,31421,-25929,31481,-26024,31578,-25993,31317,-26012,31139,-26214,30904,-26411,30839,-26499,30922,-26637,30961,-26681,30869,-26809,30825,-26787,30632,-27017,30279,-27103,30241,-27380,30305,-27321,30463,-27324,30611,-27383,30659,-27369,30778,-27287,30820,-27257,30928,-27121,31018,-27099,31080,-27024,30959,-26920,30955,-26807,31075,-26774,31161,-26790,31258,-26727,31269,-26660,31206,-26579,31361,-26505,31379,-26713,31557,-26569,31666,-26597,31852,-26496,31989,-26614,31999,-26562,32062,-26512,32069,-26503,32114,-26721,32288,-26714,32338,-26644,32387,-26706,32470,-26677,32527,-26563,32549,-26528,32485,-26551,32403,-26401,32512,-26330,32492,-26254,32535,-26166,32527,-26083,32414,-25988,32425,-25887,32346,-25902,32208,-25817,32104,-25791,32220,-25729,32281,-25579,32254,-25504,32205,-25521,32361,-25470,32423,-25193,32331,-25119,32263,-25085,32325,-25020,32352,-25032,32406,-25225,32447,-25515,32597,-25584,32705,-25712,32799,-25719,32912,-25872,32968,-25918,33050,-26324,33045,-26551,33101,-26896,32985,-27049,33056,-27164,32871,-27205,32973,-27163,33071,-27170,33165,-27020,33448,-27091,33463,-27279,33203,-27539,33350,-27555,33265,-27615,33223,-27499,33120,-27495,33071,-27544,33038,-27685,33040,-27768,33196,-27803,33205,-27807,32952,-27845,32906,-27942,32928,-27947,33001,-28000,33057,-28047,32950,-28146,32935,-28310,32574,-28493,32532,-28464,32382,-28306,32437,-28235,32351,-28341,32303,-28454,32349,-28546,32268,-28604,32289,-28692,32226,-28831,32191,-28800,32086,-28699,32102,-28624,32055,-28619,31972,-28731,31906,-28824,31895,-28843,31927,-28796,31978,-28835,31998,-28908,31825,-28859,31717,-28956,31705,-29016,31743,-29058,31655,-29207,31569,-29131,31472,-29184,31348,-29309,31399,-29299,31536,-29352,31561,-29439,31502,-29446,31398,-29531,31355,-29596,31367,-29750,31252,-29787,31477,-29919,31391,-29969,31476,-30032,31498,-30196,31397,-30340,31365,-30345,31421,-30193,31445,-30076,31578,-30011,31590,-29885,31708,-29678,31825,-29763,31839,-29803,31886,-29799,32010,-29903,32006,-30054,32064,-29820,32170,-30002,32217,-30096,32281,-30127,32255,-30099,32197,-30138,32186,-30174,32240,-30287,32247,-30392,32301,-30291,32410,-30480,32479,-30406,32572,-30243,32614,-30131,32555,-30087,32464,-30174,32400,-30085,32354,-29983,32508,-29991,32641,-29956,32806,-29900,32859,-29897,32976,-29842,32951,-29769,32716,-29733,32728,-29697,32843,-29761,32983,-29737,33110,-29680,33146,-29581,33135,-29409,33036,-29376,33098,-29306,33112,-29282,33153,-29253,33307,-29381,33352,-29434,33327,-29453,33376,-29400,33418,-29483,33446,-29317,33496,-29168,33472,-29206,33547,-29119,33634,-28905,33603,-28710,33669,-28697,33707,-28849,33772,-28843,33848,-28771,33853,-28572,33695,-28494,33670,-28426,33733,-28497,33803,-28473,33910,-28412,33937,-28305,33898,-28213,33911,-28009,33858,-27936,33713,-27874,33718,-27877,33976,-27990,33980,-28106,34038,-28160,34076,-28153,34123,-27969,34205,-27662,34168,-27511,34098,-27499,34209,-27578,34250,-27485,34302,-27456,34384,-27387,34434,-27344,34601,-27182,34611,-27048,34680,-27085,34745,-27214,34749,-27277,34794,-27495,34835,-27656,34776,-27780,34683,-28028,34710,-27966,34617,-27972,34563,-28196,34491,-28266,34380,-28343,34430,-28574,34454,-28523,34639,-28574,34742,-28754,34710,-28908,34628,-29052,34688,-29116,34680,-29145,34789,-29227,34834,-29279,34815,-29318,34871,-29316,34904,-29233,34934,-29165,34942,-29142,34907,-29081,34970,-29080,35069,-29003,35131,-29100,35140,-29022,35263,-28835,35275,-28645,35216,-28683,35334,-28263,35621,-28208,35771,-28142,35756,-27940,35595,-27941,35503,-27826,35457,-27786,35620,-27617,35630,-27460,35694,-27292,35503,-27268,35620,-27324,35751,-27275,35803,-27148,35815,-27108,35630,-27069,35611,-27021,35655,-26970,35605,-26878,35674,-26777,35639,-26737,35691,-26630,35706,-26644,35784,-26597,35823,-26567,35720,-26405,35841,-26328,35797,-26315,35903,-26254,35920,-26077,35847,-25968,35738,-26014,35538,-26116,35420,-26061,35200,-26027,35248,-26044,35406,-25962,35506,-25856,35843,-25785,35877,-25642,35822,-25590,35849,-25617,35912,-25434,35904,-25130,35680,-25012,35492,-25049,35643,-25005,35726,-25158,35776,-25193,35844,-25121,35882,-25020,35850,-24911,36009,-24776,36086,-25004,36138,-25205,35986,-25400,35964,-25582,36066,-25733,36060,-25842,36205,-25912,36133,-25991,36140,-26081,36084,-26257,36137,-26485,36043,-26578,36256,-26566,36490,-26645,36455,-26750,36484,-26995,36824,-26638,37003,-26642,37029,-26860,36924,-26912,36971,-26963,36966,-27105,36831,-27210,36793,-27175,36686,-27035,36626,-26973,36452,-27113,36283,-27403,36099,-27489,36075,-27513,36220,-27552,36256,-27694,35959,-27799,35914,-27956,35931,-28119,36074,-28097,36163,-28151,36226,-28240,36163,-28312,35968,-28408,35986,-28521,35955,-28548,35864,-28676,35829,-28829,35833,-28781,35867,-28786,35981,-28752,36055,-28773,36090,-29017,35923,-29179,36008,-29409,36001,-29597,36144,-29784,36180,-29919,36151,-29957,36112,-30153,36165,-30155,36213,-30003,36327,-29973,36468,-30202,36390,-30327,36406,-30542,36490,-30586,36570,-30576,36667,-30728,36680,-30456,36779,-30558,36854,-30660,36817,-30750,36835,-30757,36907,-30490,36969,-30435,37043,-30302,37117,-30243,37216,-29934,37221,-29851,37106,-29794,37280,-29518,37334,-29627,37495,-29488,37564,-29263,37405,-29237,37423,-29323,37585,-29462,37676,-29629,37715,-29738,37797,-29799,37998,-29708,38009,-29540,38112,-29796,38101,-29722,38149,-29868,38200,-29985,38316,-30108,38335,-30268,38449,-30365,38385,-30420,38425,-30559,38164,-30675,38119,-30703,38007,-30789,37922,-30863,37870,-30947,37916,-30936,38002,-30807,38197,-30886,38469,-30900,38662,-30945,38746,-30932,38865,-30760,39003,-30638,38884,-30705,39050,-30600,39214,-30409,39313,-30246,39267,-30207,39347,-30075,39316,-30027,39354,-30014,39426,-30157,39634,-30164,39731,-30108,39809,-30221,39872,-30249,40056,-30324,40150,-30314,40303,-30205,40426,-30232,40580,-30139,40788,-30235,40857,-30276,40965,-30409,41000,-30452,41111,-30433,41174,-30368,41222,-30215,41203,-30167,41226,-30158,41274,-30234,41384,-30323,41266,-30419,41247,-30456,41272,-30498,41446,-30617,41503,-30619,41704,-30570,41795,-30649,41731,-30650,41956,-30737,42045,-30821,42227,-30797,42350,-30723,42376,-30702,42451,-30554,42438,-30611,42506,-30678,42504,-30735,42392,-30809,42369,-30831,42299,-30835,42411,-30767,42615,-30782,42711,-30697,42717,-30634,42780,-30742,42830,-30807,42710,-30957,42860,-31080,42871,-31216,43236,-31302,43342,-31884,43178,-31935,43144,-31956,43036,-32046,43055,-32064,43095,-32090,43062,-32162,43084,-32607,42938,-32588,42919,-32607,42926,-32641,43030,-32651,42993,-32661,43024,-32674,42995,-32694,43014,-32687,42981,-32697,43012,-32729,42978,-32749,42996,-32743,42964,-32753,42995,-32766,42966,-32785,42985,-32779,42952,-32809,42977,-32736,42775,-32750,42798,-32827,42745,-32842,42591,-32804,42569,-32855,42524,-32786,42358,-32742,42335,-32740,42274,-32874,42097,-33220,41818,-33331,41828,-33353,41777,-33464,41714,-33510,41568,-33601,41442,-33555,41207,-33592,41127,-33538,41048,-33608,40792,-33842,40419,-33897,40382,-33811,40535,-33841,40579,-33979,40483,-34127,40508,-34184,40468,-34228,40354,-34167,40301,-34169,40175,-34018,40266,-34026,40316,-34082,40347,-34068,40368,-33961,40338,-33924,40219,-33916,39842,-33785,39541,-33896,39707,-33965,39546,-33779,39441,-33705,39349,-33436,39212,-33483,39029,-33778,39177,-33927,39173,-33989,39231,-34134,39124,-34250,39132,-34261,39007,-34203,38944,-34140,38946,-34157,38864,-34222,38794,-34269,38793,-34271,38739,-34236,38733,-34284,38708,-34233,38718,-34190,38629,-34255,38653,-34239,38591,-34279,38547,-34298,38584,-34325,38559,-34300,38401,-34360,38399,-34440,38318,-34417,38224,-34480,38264,-34582,38158,-34557,38083,-34607,38058,-34623,37900,-34675,37833,-34758,37789,-34847,37793,-34893,37752,-34925,37787,-34963,37773,-34996,37856,-35238,38030,-35032,37821,-35042,37708,-35107,37641,-34956,37597,-34835,37682,-34600,37561,-34654,37429,-34746,37329,-34715,37253,-34784,37185,-34866,37193,-34930,37315,-35120,37317,-35209,37297,-34983,37303,-34946,37246,-34954,37156,-34837,37070,-34678,37043,-34587,36886,-34462,36869,-34366,36926,-34294,36881,-34306,36852,-34346,36890,-34383,36875,-34328,36776,-34380,36669,-34344,36655,-34357,36631,-34685,36579,-34765,36525,-34734,36432,-34560,36381,-34565,36310,-34471,36318,-34516,36277,-34455,36192,-34574,36161,-34602,36237,-35036,36096,-35129,36179,-35071,35917,-35324,35735,-35419,35612,-35551,35538,-35579,35498,-35530,35448,-35565,35408,-35734,35343,-36037,35348,-36024,35191,-35802,35116,-35786,35083,-35882,35012,-35897,34851,-36031,34785,-36043,34365,-36076,34379,-36088,34764,-36234,34739,-36292,34679,-36353,34818,-36336,34715,-36433,34646,-36425,34598,-36475,34554,-36781,34468,-36973,34317,-37518,34083,-37563,34040,-37557,33992,-37660,33992,-37694,33867,-37816,33723,-38028,33759,-38176,33827,-38301,33785,-38493,33843,-38622,33841,-38710,33904,-38776,33875,-38857,33964,-38903,33971],[-5309,27191,-5303,27502,-5241,27587,-4968,27666,-4884,27647,-4885,27519,-4994,27456,-4926,27267,-4856,27238,-4945,27031,-5018,27038,-5131,27156,-5184,27090,-5245,27084,-5309,27191],[-5386,23581,-5368,23677,-5240,23740,-5131,23918,-4922,23878,-4895,23846,-4955,23796,-4992,23692,-5165,23709,-5129,23598,-5154,23513,-5080,23402,-5202,23243,-5302,23217,-5375,23254,-5383,23343,-5232,23501,-5292,23582,-5386,23581],[-6607,19824,-6421,19903,-6247,19855,-6309,19708,-6458,19735,-6607,19824],[-11772,15958,-11665,15947,-11552,15870,-11479,15748,-11507,15668,-11568,15660,-11683,15739,-11772,15958],[-15540,22251,-15500,22306,-15271,22342,-15148,22322,-15045,22046,-15077,21907,-15163,21838,-15207,21851,-15229,22107,-15383,21962,-15455,21987,-15486,22052,-15445,22127,-15540,22251],[-17646,30351,-17617,30442,-17535,30476,-17274,30447,-17220,30577,-17294,30702,-17266,30726,-17182,30690,-17104,30530,-17171,30360,-17290,30406,-17408,30326,-17426,30247,-17579,30176,-17631,30204,-17646,30351],[-18982,28543,-18933,28707,-18813,28834,-18815,29097,-18760,29038,-18652,29003,-18634,29150,-18600,29157,-18361,28837,-18299,28524,-18376,28518,-18502,28696,-18615,28748,-18696,28615,-18724,28406,-18807,28258,-18888,28234,-18957,28290,-18982,28543],[-20419,26986,-20381,27106,-20203,27159,-20078,27269,-19851,27379,-19959,27499,-20038,27710,-20208,27953,-20214,28123,-20181,28177,-20123,28182,-19895,28082,-19823,28001,-19839,27848,-19962,27658,-19923,27590,-19845,27596,-19744,27689,-19717,27560,-19653,27520,-19628,27688,-19458,27830,-19266,27684,-19277,27554,-19341,27481,-19479,27438,-19602,27457,-19636,27374,-19524,27230,-19449,27008,-19148,27062,-18956,26966,-18902,26778,-18749,26587,-18770,26480,-18876,26331,-18948,26367,-19096,26339,-19209,26500,-19506,26492,-19494,26673,-19525,26712,-19692,26699,-19796,26652,-19986,26662,-20192,26818,-20372,26862,-20419,26986],[-20103,31503,-20052,31603,-19929,31688,-19850,31865,-19688,31913,-19515,31727,-19513,31633,-19595,31471,-19739,31384,-19837,31252,-19824,31076,-19940,31106,-19907,31245,-20087,31387,-20103,31503],[-20797,29194,-20678,29398,-20490,29417,-20434,29307,-20330,29223,-20300,29235,-20304,29020,-20543,28984,-20643,28917,-20693,28921,-20784,29011,-20797,29194],[-24562,27314,-24431,27423,-24137,27434,-24032,27468,-23887,27390,-23809,27465,-23556,27318,-23384,27323,-23335,27225,-23255,27174,-23252,27092,-23292,26950,-23375,26972,-23418,26919,-23516,26956,-23570,27035,-23503,27143,-23545,27242,-23660,27094,-23846,27069,-23880,27121,-23957,27070,-24098,27045,-24158,27151,-24350,27170,-24409,27206,-24399,27334,-24460,27315,-24457,27284,-24562,27314],[-25704,23479,-25505,23671,-25309,23746,-25206,23728,-25163,23690,-25127,23553,-25011,23477,-24859,23268,-24800,23030,-24817,22969,-24942,22890,-24910,22853,-24943,22838,-25012,22934,-25028,23040,-25152,23033,-25248,23094,-25319,23023,-25437,23043,-25494,23123,-25667,23184,-25695,23224,-25655,23295,-25683,23307,-25704,23479],[-25897,28891,-25809,29262,-25589,29323,-25554,29376,-25423,29260,-25426,29214,-25321,29097,-25291,29009,-25203,29054,-25135,28991,-25169,28935,-25227,28915,-25290,28942,-25343,28890,-25302,28797,-25325,28695,-25487,28664,-25569,28712,-25666,28671,-25614,28758,-25664,28802,-25649,28846,-25687,28908,-25797,28733,-25859,28730,-25897,28891],[-25854,28468,-25826,28497,-25622,28477,-25527,28396,-25538,28319,-25579,28289,-25779,28344,-25854,28468],[-25828,32550,-25791,32647,-25663,32659,-25568,32561,-25555,32479,-25648,32429,-25733,32483,-25799,32479,-25828,32550],[-27185,29246,-27142,29329,-27084,29355,-26982,29273,-26878,29302,-26911,29399,-26889,29512,-26956,29577,-26936,29651,-26806,29630,-26767,29705,-26663,29773,-26535,29722,-26429,29798,-26424,29773,-26282,29759,-26250,29877,-26353,29883,-26412,29935,-26326,30007,-26213,30003,-26247,29895,-26217,29872,-26089,29949,-25998,29939,-25958,29788,-25888,29743,-25871,29652,-25803,29574,-25869,29368,-26046,29286,-26059,28957,-26107,28913,-26174,28987,-26245,28999,-26325,29122,-26423,29063,-26479,29084,-26516,29175,-26468,29272,-26522,29354,-26601,29346,-26695,29196,-26696,29093,-26786,29024,-26840,29017,-26912,29063,-27010,29191,-27128,29199,-27185,29246],[-27301,30033,-27254,30096,-27117,30170,-26971,30165,-26935,30130,-26990,30100,-26975,30051,-27150,30028,-27105,29962,-27136,29911,-27227,29933,-27301,30033],[-27473,31744,-27380,31859,-27450,31952,-27450,32087,-27298,32064,-27192,31938,-27171,31840,-27290,31838,-27334,31747,-27396,31711,-27452,31707,-27473,31744],[-28472,24672,-28416,24741,-28289,24704,-28188,24727,-28126,24702,-28147,24650,-28102,24592,-27852,24629,-27770,24590,-27848,24543,-27865,24462,-27998,24452,-28117,24353,-28164,24430,-28256,24447,-28441,24647,-28432,24672,-28472,24672],[-30417,24961,-30331,25017,-30294,25107,-30219,25140,-30135,25051,-30181,24903,-29780,24815,-29544,24558,-29551,24489,-29510,24421,-29180,24335,-29065,24257,-28874,24245,-28793,24414,-28739,24403,-28744,24369,-28652,24314,-28484,24347,-27978,24269,-27923,23995,-27820,23873,-28276,23882,-28416,23700,-28509,23726,-28567,23703,-28740,23742,-28772,23783,-28961,23793,-29663,24290,-29712,24292,-29713,24370,-29668,24423,-29863,24356,-30227,24523,-30268,24687,-30342,24745,-30324,24773,-30417,24961],[-28637,31581,-28571,31707,-28520,31723,-28449,31677,-28418,31705,-28315,31680,-28262,31622,-28428,31579,-28447,31534,-28381,31460,-28508,31414,-28621,31491,-28637,31581],[-28980,31415,-28933,31449,-28965,31540,-28755,31517,-28707,31400,-28775,31329,-28736,31268,-28741,31177,-28794,31188,-28849,31261,-28904,31257,-28980,31415],[-30773,37676,-30643,37756,-30657,37798,-30612,37843,-30420,37887,-30313,37980,-30235,37971,-30179,37716,-30260,37655,-30370,37662,-30395,37633,-30362,37598,-30414,37590,-30418,37558,-30499,37581,-30453,37611,-30505,37656,-30543,37609,-30646,37594,-30555,37671,-30637,37721,-30680,37668,-30773,37676],[-31448,42221,-31433,42523,-31307,42734,-31232,42785,-31096,42749,-31074,42534,-31104,42177,-31187,42175,-31258,42249,-31333,42215,-31448,42221],[-31395,38273,-31324,38358,-31225,38356,-31182,38391,-31138,38213,-31083,38194,-31147,38182,-31246,38011,-31395,38273],[-31570,42123,-31524,42085,-31457,42107,-31283,41983,-31185,41984,-31169,41927,-31101,41884,-31094,41779,-31171,41685,-31163,41450,-31112,41252,-31185,41259,-31276,41326,-31346,41467,-31354,41578,-31490,41774,-31570,42123],[-31527,40849,-31521,41130,-31396,41290,-31297,41135,-31154,41064,-31114,40990,-31093,40814,-31141,40611,-31324,40431,-31291,40359,-31333,40274,-31433,40396,-31416,40576,-31450,40722,-31527,40849],[-31958,35629,-31847,35681,-31900,35805,-31795,35874,-31738,35836,-31700,35725,-31619,35710,-31626,35653,-31795,35614,-31819,35570,-31876,35566,-31958,35629],[-32511,37996,-32466,38029,-32478,38077,-32369,38125,-32341,38208,-32204,38204,-32155,38331,-32194,38441,-32134,38501,-32090,38489,-32102,38247,-31895,38112,-31943,37922,-32009,37868,-32129,37860,-32259,37969,-32485,37950,-32511,37996],[-32595,40370,-32419,40679,-32343,40709,-32102,40549,-32052,40456,-32056,40295,-31923,40230,-31896,40169,-31916,40150,-32067,40275,-32082,40446,-32135,40523,-32135,40261,-32015,40136,-32084,40035,-32181,40010,-32218,40131,-32414,40295,-32400,40435,-32260,40594,-32346,40634,-32439,40570,-32496,40431,-32538,40428,-32573,40350,-32595,40370],[-32813,36303,-32285,36517,-32002,36605,-32158,36459,-32245,36443,-32256,36349,-32469,36272,-32494,36226,-32571,36249,-32608,36302,-32740,36277,-32813,36303],[-33089,25555,-32944,26395,-32758,26489,-32747,26451,-32928,26235,-32945,26096,-32883,26067,-32814,26152,-32717,26169,-32612,26134,-32521,26014,-32373,26034,-32327,25926,-32374,25698,-32418,25669,-32532,25740,-32532,25953,-32649,25839,-32684,25664,-32742,25572,-32960,25467,-32969,25410,-32906,25386,-32916,25348,-32987,25371,-32973,25467,-33089,25555],[-32743,38677,-32681,38709,-32523,38693,-32450,38550,-32537,38503,-32527,38383,-32705,38217,-32683,38364,-32583,38475,-32743,38677],[-33062,37146,-33012,37136,-32958,37200,-32881,37383,-32829,37427,-32869,37487,-32844,37525,-32789,37531,-32585,37365,-32697,37129,-32761,37090,-33007,37002,-33032,37021,-33018,37097,-33062,37146],[-33065,39242,-32959,39413,-32745,39498,-32750,39251,-32805,39120,-32771,38991,-32861,38979,-32896,39072,-33060,39193,-33065,39242],[-33384,40634,-33239,41123,-33292,41433,-33088,41458,-33018,41388,-32905,41137,-33009,40522,-33244,40418,-33231,40300,-33384,40634],[-34401,33858,-34236,34048,-34125,34093,-33994,34116,-33881,34022,-33707,34054,-33659,34027,-33705,33946,-33665,33901,-33680,33863,-33747,33839,-33888,33851,-33913,33918,-34031,33836,-34177,33918,-34203,33843,-34338,33769,-34404,33777,-34401,33858],[-35048,35037,-34749,35246,-34636,35508,-34490,35564,-34135,35455,-34195,35307,-34370,35196,-34458,35059,-34522,35023,-34890,34952,-35048,35037]],
[[-7432,25814,-7384,25779,-7358,25692,-7280,25669,-7300,25546,-7346,25484,-7231,25514,-7178,25356,-7067,25353,-6842,25253,-6788,25192,-7047,25263,-7251,25059,-7191,25074,-7051,25026,-6981,25141,-6798,25031,-6657,25028,-6757,25390,-6723,25540,-6752,25548,-6884,25424,-7082,25476,-7167,25595,-7166,25652,-7081,25736,-7083,25838,-7202,26059,-7198,26168,-7318,25990,-7257,25888,-7274,25820,-7432,25814]],
[[-25418,21181,-25216,21219,-24973,21196,-24775,21387,-24635,21461,-24679,21489,-24758,21465,-25362,21230,-25418,21181]],
[[-26592,21691,-26562,21595,-26506,21615,-26569,21388,-26506,21251,-26516,21128,-26408,21083,-26401,21342,-26227,21310,-26157,21362,-26129,21500,-26554,21722,-26592,21691]],
[[-31944,22795,-31888,22798,-31835,22726,-31736,22856,-31658,22745,-31361,22902,-31191,22905,-31083,22857,-30922,22888,-30786,22801,-30819,22690,-30740,22691,-30732,22654,-30587,22661,-30569,22624,-30491,22633,-30509,22596,-30470,22575,-30476,22533,-30359,22577,-30294,22518,-30407,22412,-30563,22383,-30664,22302,-30906,22205,-31088,22057,-31018,22030,-30824,22139,-30762,21992,-30796,21839,-30669,21988,-30516,21872,-30398,21885,-30394,21920,-30462,21977,-30415,21998,-30423,22073,-30365,22081,-30416,22160,-30384,22221,-30318,22245,-30324,22315,-30228,22387,-30045,22330,-29664,22370,-29376,22198,-29068,22172,-29053,22129,-29117,22110,-29110,22082,-29066,22056,-29067,22010,-28962,21961,-28940,21840,-28958,21671,-28931,21575,-29029,21489,-28959,21417,-29015,21384,-29050,21247,-29020,21095,-28890,21216,-28896,21299,-28854,21375,-28668,21327,-28646,21348,-28734,21523,-28734,21606,-28666,21653,-28591,21652,-28571,21698,-28709,21802,-28712,21854,-28496,21925,-28482,21956,-28534,21993,-28501,22001,-28484,22106,-28220,22113,-28222,22014,-28263,21989,-28217,21828,-28347,21735,-28363,21681,-28420,21684,-28341,21529,-28346,21477,-28406,21469,-28441,21400,-28615,21357,-28658,21259,-28644,21134,-28743,21102,-28729,21043,-28789,21021,-28730,21013,-28750,20949,-28856,20897,-28875,20759,-29074,20595,-29017,20343,-29086,20247,-29058,20200,-28937,20196,-28881,20126,-28685,20071,-28491,20074,-28434,20014,-28438,19946,-28397,19942,-28408,20098,-28541,20088,-28648,20120,-28818,20260,-28901,20289,-28917,20398,-28806,20534,-28722,20547,-28760,20613,-28705,20731,-28488,20884,-28499,20926,-28447,20980,-28477,21165,-28201,21238,-28201,21494,-28064,21591,-28103,21681,-28058,21774,-28012,21791,-28042,21816,-27960,21821,-27946,21849,-27880,21828,-27936,22010,-27909,22150,-27973,22155,-27970,22193,-27824,22206,-27788,22245,-27739,22220,-27788,22169,-27688,22208,-27582,22192,-27598,22214,-28030,22368,-28028,22344,-28111,22377,-28128,22348,-28248,22329,-28240,22366,-28113,22397,-29101,22757,-29163,22740,-29025,22650,-29035,22554,-29189,22614,-29265,22429,-29353,22390,-29443,22385,-29604,22456,-29823,22640,-30106,22614,-30468,22851,-30566,22964,-30599,23059,-30589,23105,-30435,23205,-30266,23259,-30186,23224,-30066,23244,-30092,23310,-30197,23348,-30378,23263,-30745,23204,-30831,23152,-31372,23172,-31690,22939,-31905,22864,-31944,22795]],
[[-28956,22743,-28070,22405,-28016,22419,-28956,22743]],
[[-32396,23377,-32346,23256,-32211,23301,-32078,23284,-31988,23365,-31885,23389,-31656,23393,-31514,23333,-31494,23404,-31408,23442,-31294,23408,-31096,23456,-31065,23498,-31083,23611,-31009,23671,-30853,23684,-31499,23909,-31518,23860,-31705,23855,-31819,23753,-31931,23724,-32063,23643,-32157,23504,-32333,23450,-32396,23377]],
[[-38066,23923,-37689,23761,-37572,23630,-37362,23697,-37161,23677,-36990,23593,-36998,23441,-37177,23363,-36998,23296,-37014,23217,-37128,23191,-37203,23076,-37362,23166,-37387,23146,-37389,22981,-37307,22945,-37292,22859,-37183,22727,-37159,22594,-37113,22551,-37034,22613,-36852,22651,-36891,22728,-36689,22761,-36617,22846,-36730,22910,-36865,23159,-36879,23228,-36816,23238,-36871,23257,-36887,23386,-36846,23518,-36763,23570,-36626,23587,-36525,23723,-36435,23740,-36339,23816,-36183,23828,-36094,23782,-36080,23715,-36015,23676,-35981,23705,-35979,23913,-35836,24024,-35801,24034,-35690,23957,-35622,24033,-35546,24052,-35481,24182,-35301,24162,-35129,24251,-35058,24247,-35094,24088,-35199,24042,-35153,24008,-35137,23935,-35212,23937,-35269,23876,-35630,23753,-35355,23685,-35316,23655,-35297,23558,-35157,23608,-35201,23550,-35183,23485,-35326,23449,-35292,23330,-35323,23266,-35286,23237,-35167,23313,-35124,23227,-35292,23074,-35387,23050,-35459,22961,-35301,22990,-35296,22898,-35340,22847,-35323,22765,-35439,22637,-35389,22584,-35433,22421,-35512,22339,-35575,22347,-35605,22314,-35542,22202,-35689,21911,-35580,21673,-35613,21605,-35554,21577,-35578,21402,-35528,21298,-35536,21364,-35495,21440,-35434,21480,-35376,21428,-35340,21656,-35485,21890,-35496,22049,-35405,22103,-35387,22254,-35310,22263,-35259,22337,-35121,22409,-35075,22401,-35015,22458,-35315,22412,-35244,22706,-35174,22730,-35161,22812,-35085,22848,-35119,22890,-35168,22873,-35156,22970,-35117,23024,-35041,23043,-35073,23067,-34981,23114,-34748,23098,-34659,23142,-34521,23127,-34833,23252,-34558,23411,-34732,23397,-34796,23432,-34704,23533,-34689,23609,-34565,23700,-34574,23780,-34778,23754,-34785,23662,-34851,23718,-34895,23659,-34942,23695,-34887,23716,-34891,23749,-34785,23765,-34588,23900,-34531,23888,-34402,23976,-34138,23961,-34057,23988,-33941,23915,-33822,23991,-33911,24072,-33875,24129,-33760,24169,-33807,24257,-33719,24254,-33700,24293,-33741,24316,-33669,24320,-33683,24346,-33471,24328,-33603,24281,-33594,24163,-33543,24107,-33473,24113,-33451,24212,-33348,24233,-33309,24224,-33309,24190,-33241,24208,-33152,24328,-32939,24341,-32823,24304,-32853,24392,-33030,24598,-33164,24625,-33084,24700,-33206,25243,-33289,25213,-33223,25154,-33327,25127,-33625,25165,-33820,25140,-33764,25100,-33751,25017,-33814,24842,-33786,24710,-34018,24511,-34003,24446,-34160,24439,-34232,24303,-34322,24235,-34735,24105,-34835,24130,-34930,24333,-34964,24503,-35103,24485,-35023,24391,-35056,24407,-35116,24362,-35148,24401,-35201,24342,-35362,24327,-35395,24356,-35306,24512,-35421,24487,-35492,24552,-35584,24489,-35600,24371,-35567,24337,-35664,24317,-35668,24235,-35728,24192,-35861,24198,-35968,24106,-36026,24198,-35991,24253,-36127,24259,-36429,24012,-36493,23898,-36748,23725,-36752,23882,-36795,23857,-36880,24064,-36905,23953,-36871,23942,-36878,23871,-36894,23821,-36944,23809,-37278,23841,-37370,23923,-37752,23913,-37970,24001,-38066,23923]],
[[-33257,42001,-33149,41995,-32944,42151,-32916,42684,-33093,42699,-33109,42670,-33109,42701,-33191,42707,-33257,42001]],
[[-34936,27634,-34071,26417,-34122,26497,-34110,26540,-34063,26512,-34069,26455,-34028,26422,-33977,26445,-34017,26489,-33963,26540,-33928,26482,-33959,26441,-33864,26346,-33779,26381,-33571,26248,-33510,26346,-33302,26451,-33216,26420,-33205,26452,-33097,26374,-33047,26450,-33011,26421,-33191,27551,-33290,27585,-33279,27619,-33319,27662,-33287,27700,-33297,27655,-33201,27648,-33223,27903,-33349,27916,-33443,27882,-33569,27977,-33796,28002,-33928,28116,-34112,28066,-34213,28082,-34317,27952,-34088,27843,-34137,27689,-34279,27763,-34431,27738,-34666,27796,-34754,27858,-34887,27759,-34936,27634]],
[[-33422,25555,-33213,25441,-33177,25280,-33139,25576,-33246,25529,-33313,25601,-33422,25555]],
[[-36212,26552,-36095,26500,-36076,26549,-36017,26503,-35640,26521,-35613,26456,-35670,26221,-35658,26052,-35489,26414,-35251,26586,-35137,26593,-35087,26487,-34995,26502,-34922,26454,-34933,26503,-34880,26555,-34839,26442,-34871,26405,-34864,26343,-34890,26363,-35074,25975,-35188,25862,-35145,25819,-34841,26086,-34740,26240,-34656,26256,-34607,26241,-34596,26200,-34502,26178,-34506,26049,-34478,26032,-34418,26136,-34255,26193,-34251,26280,-34133,26372,-34083,26373,-34947,27596,-34983,27629,-35055,27603,-35064,27661,-35172,27691,-35221,27630,-35176,27521,-35234,27524,-35229,27592,-35266,27610,-35301,27573,-35263,27506,-35317,27530,-35427,27484,-35334,27407,-35363,27235,-35440,27158,-35578,27160,-35645,27251,-35652,27323,-35668,27258,-35696,27276,-35740,27199,-35797,27172,-36006,27325,-35857,27148,-35743,27142,-35696,27199,-35609,27131,-35609,27086,-35681,27075,-35681,26946,-35593,27006,-35447,26947,-35278,27014,-35193,26926,-35199,26872,-35143,26850,-35310,26861,-35306,26788,-35428,26707,-35795,26630,-35974,26540,-36083,26571,-36212,26552]],
[[-35638,30805,-35513,30676,-35564,30660,-35576,30582,-35525,30638,-35509,30593,-35319,30573,-35255,30592,-35252,30627,-35142,30575,-34971,30605,-35075,30692,-35174,30703,-35174,30743,-35063,30817,-35197,30917,-35288,30834,-35368,30850,-35441,30921,-35456,30827,-35549,30841,-35638,30805]],
[[-36180,31383,-36125,31333,-35928,31511,-36002,31667,-36094,31579,-36177,31563,-36122,31499,-36180,31383]],
[[-36526,35339,-36449,35274,-36526,35220,-36443,35175,-36421,35104,-36416,35193,-36119,35235,-36140,35380,-36189,35353,-36406,35404,-36526,35339]],
[[-41334,50431,-41484,49955,-41659,49557,-41704,49349,-41816,49149,-41802,48960,-41653,48873,-41535,48944,-41148,48958,-41007,49041,-40878,48980,-40860,48936,-40909,48824,-40900,48469,-40817,48394,-40713,47970,-40605,47845,-40392,47822,-40282,47712,-40230,47535,-40017,47294,-39955,46965,-39755,46665,-39671,46373,-39459,46156,-39364,45964,-39366,45783,-39487,45718,-40058,45770,-40199,45717,-40213,45660,-40150,45456,-40329,45068,-40456,44904,-40455,44485,-40599,44084,-40592,43955,-40724,43898,-40740,43838,-40710,43774,-40834,43708,-40851,43636,-40985,43525,-40962,43365,-40866,43264,-40989,43203,-41006,43108,-40880,43013,-40832,42853,-40892,42697,-40963,42287,-40785,42130,-40493,42014,-40467,42070,-40690,42126,-40842,42207,-40928,42301,-40902,42479,-40787,42798,-40867,43077,-40792,43173,-40804,43299,-40906,43500,-40826,43588,-40489,43711,-40415,43819,-40328,43871,-40327,43946,-40395,44103,-40480,44202,-40397,44468,-40404,44919,-40295,45045,-40160,45347,-40034,45448,-40162,45696,-40042,45733,-39597,45673,-39448,45686,-39321,45784,-39317,45963,-39430,46191,-39632,46409,-39730,46711,-39924,46989,-39981,47355,-40179,47532,-40227,47691,-40314,47820,-40417,47889,-40569,47871,-40673,47972,-40772,48452,-40856,48566,-40850,48780,-40780,48914,-40830,49033,-40910,49089,-41045,49068,-41214,49132,-41438,49005,-41685,48941,-41779,49013,-41771,49175,-41659,49356,-41325,50374,-41267,50429,-41210,50379,-41213,50431,-41334,50431]],
[[-44824,37910,-44581,37912,-44522,37960,-44635,38025,-44824,37910]],
[[-51546,46697,-51359,46579,-51302,46595,-51245,46692,-51272,46729,-51457,46756,-51527,46737,-51546,46697]],
[[-41410,36914,-41204,36718,-41109,36798,-41233,36932,-41410,36914]],
[[-42632,37247,-42607,37194,-42544,37208,-42493,37257,-42474,37355,-42573,37337,-42632,37247]],
[[-46008,38452,-45912,38416,-45518,38690,-45436,38705,-45349,38671,-45293,38755,-45375,38895,-45330,38983,-45481,39070,-45553,38950,-45713,38915,-45689,38800,-45801,38610,-45876,38560,-45969,38569,-46008,38452]],
[[-53088,38431,-52998,38375,-52834,38514,-52940,38606,-53088,38431]],
[[-34949,43319,-34879,43136,-34796,43119,-34765,43203,-34881,43257,-34896,43396,-34929,43387,-34949,43319]],
[[-43063,44725,-42930,44718,-42854,44764,-42851,44812,-42911,44850,-43063,44725]],
[[-44735,45493,-44676,45396,-44713,45273,-44604,45248,-44555,45515,-44710,45526,-44735,45493]],
[[-40331,37554,-40306,37496,-40177,37407,-40079,37408,-40062,37532,-40151,37562,-40170,37676,-40230,37668,-40331,37554]],
[[-38601,40405,-38415,40286,-38333,40456,-38570,40432,-38601,40405]],
[[-33141,22614,-33099,22604,-32862,22717,-32849,22786,-32976,22868,-33141,22614]],
[[-31990,21990,-31880,21870,-31916,21739,-31848,21612,-31764,21659,-31670,21544,-31690,21680,-31527,21655,-31643,21715,-31928,22010,-31974,22022,-31990,21990]],
[[-40804,-454,-40684,-556,-40420,-539,-40385,-582,-40251,-541,-40202,-432,-40031,-349,-39960,-128,-39972,46,-40069,76,-40129,56,-40152,-82,-40444,-20,-40581,-50,-40611,-140,-40515,-197,-40516,-227,-40588,-253,-40673,-364,-40781,-376,-40804,-454]],
[[-49192,-3032,-48076,-3704,-47558,-4063,-46258,-5141,-45996,-5486,-45206,-6288,-44813,-6851,-44300,-7835,-43871,-8530,-43566,-8921,-43252,-9241,-42804,-9498,-42433,-9619,-42210,-9734,-41910,-9818,-41549,-9838,-41453,-9874,-41005,-9843,-40927,-9792,-40671,-9729,-40437,-9591,-40266,-9557,-40056,-9398,-39905,-9177,-39581,-8886,-39495,-8737,-39427,-8698,-39176,-8268,-39166,-8183,-39052,-7971,-39056,-7905,-39007,-7847,-38807,-7160,-38312,-6106,-37850,-4824,-37546,-4398,-36766,-3842,-36472,-3717,-35574,-3559,-34966,-3355,-34602,-3327,-33833,-3497,-32580,-3928,-31857,-4314,-30205,-4823,-29771,-4846,-29232,-4939,-28454,-4926,-28311,-4982,-27960,-4937,-27580,-4973,-27243,-4948,-27049,-4981,-26752,-4963,-26381,-4853,-25497,-4718,-24876,-4524,-24138,-4174,-23850,-3996,-23604,-3776,-23218,-3516,-23073,-3487,-23073,-3397,-22861,-3231,-22825,-3140,-22654,-2967,-22526,-2750,-22353,-2579,-22293,-2398,-22112,-2191,-22073,-2021,-21773,-1442,-21496,-661,-21362,-483,-21208,-116,-20870,260,-19730,951,-19646,974,-19501,1271,-19443,1306,-18833,1409,-18610,1361,-18379,1388,-17903,1355,-17202,1234,-16542,1041,-15739,641,-14322,-260,-13664,-631,-13089,-1040,-12772,-1386,-12418,-1667,-12132,-1751,-11843,-1694,-11564,-1699,-10999,-1832,-10677,-2067,-10443,-2344,-9554,-1686,-9984,-1272,-10000,-1203,-10133,-1125,-10172,-950,-10348,-697,-10447,-631,-10500,-521,-10525,-269,-10711,-151,-10830,92,-11039,219,-11435,561,-11608,649,-11772,876,-11755,929,-11840,961,-11872,883,-11995,927,-11989,1120,-11895,1331,-12029,1201,-12113,1175,-12066,985,-12102,921,-12208,945,-12199,1000,-12240,1047,-12667,1178,-12699,1127,-13075,1301,-13052,1348,-13204,1439,-13380,1495,-13469,1618,-13485,1764,-13586,1892,-13677,1944,-13956,2001,-14083,2176,-14259,2254,-14406,2446,-14923,2749,-15089,2769,-15323,2885,-15581,2920,-15831,3057,-16053,2942,-16301,2909,-16414,2942,-16506,3018,-16569,3249,-16773,3486,-17034,3582,-17666,3694,-17704,3755,-17757,3764,-17831,3725,-18403,3654,-18998,3321,-19367,3269,-20050,2925,-20636,2868,-21138,2586,-21184,2632,-21315,2592,-21314,2743,-21368,2926,-21433,3020,-21603,3139,-21909,3232,-22321,3248,-22740,3184,-23964,2774,-24418,2720,-25421,2487,-25987,2304,-26071,2228,-26187,2019,-27054,1506,-27785,968,-28161,794,-28460,707,-29026,638,-30509,711,-30906,690,-31477,901,-32186,910,-32770,786,-33095,775,-33393,713,-34465,228,-34746,168,-35434,128,-35755,161,-35994,239,-36400,520,-36686,575,-36918,565,-37454,357,-38033,213,-38313,185,-38719,222,-39196,24,-39557,-219,-39929,-527,-40939,-1171,-41291,-1150,-41522,-1204,-41989,-1391,-42100,-1478,-42170,-1586,-42234,-1568,-42250,-1398,-42309,-1308,-42522,-1180,-42885,-1143,-43151,-1190,-43336,-1174,-43764,-1220,-44536,-1368,-45070,-1597,-45656,-1907,-45856,-1927,-46196,-1517,-46444,-1368,-46859,-1225,-47159,-1212,-48866,-1412,-49192,-3032],[-23211,2336,-23172,2419,-22729,2783,-22566,2877,-22353,2941,-22055,2957,-21801,2906,-21642,2805,-21548,2638,-21547,2511,-21608,2458,-22014,2316,-22752,2134,-23114,2150,-23191,2196,-23211,2336],[-25540,-535,-25529,294,-25388,668,-25042,1243,-24698,1468,-24477,1529,-24331,1523,-23864,1359,-23517,1299,-22251,1328,-22151,1295,-22160,1216,-22310,995,-22771,441,-22990,255,-23377,33,-24886,-473,-25357,-570,-25497,-573,-25540,-535],[-25871,-2760,-25712,-2508,-25373,-2257,-24966,-2099,-24603,-2005,-23834,-1633,-23682,-1612,-23929,-2095,-24068,-2262,-24245,-2383,-25150,-2761,-25766,-2853,-25856,-2833,-25871,-2760],[-24624,2248,-24503,2345,-24454,2463,-24348,2555,-24253,2588,-24184,2568,-24149,2418,-24198,2301,-24496,2151,-24608,2180,-24624,2248],[-34931,-500,-34862,-419,-34709,-328,-34466,-271,-34048,-327,-33965,-375,-33897,-482,-33416,-399,-33231,-284,-33027,-77,-32593,483,-32497,544,-32352,573,-31833,543,-30834,175,-30097,107,-29477,99,-28187,311,-27747,478,-27325,691,-26668,1211,-26286,1462,-25854,1597,-25241,1709,-24974,1713,-25443,1286,-25971,602,-26183,415,-27801,-115,-28801,-697,-29503,-1011,-29950,-1126,-30535,-1201,-30715,-1156,-30892,-1014,-31006,-975,-31409,-1041,-33121,-932,-34153,-716,-34765,-640,-34906,-583,-34931,-500],[-28194,-1022,-27969,-543,-27819,-412,-26358,30,-26227,17,-26196,-287,-26229,-550,-26371,-870,-26610,-1109,-27021,-1313,-27452,-1586,-27747,-1689,-27927,-1692,-28014,-1652,-28111,-1522,-28182,-1311,-28194,-1022],[-37389,-263,-36999,152,-36764,268,-36600,294,-36415,229,-36187,52,-35874,-111,-35372,-281,-35430,-352,-35621,-396,-36336,-299,-37267,-368,-37374,-320,-37389,-263],[-39141,-341,-38903,-52,-38699,21,-38544,37,-38131,-4,-37600,77,-37553,57,-37585,-4,-37925,-195,-38356,-352,-38982,-426,-39135,-399,-39141,-341],[-44723,-4842,-44618,-4770,-44043,-4691,-43140,-4373,-42022,-4303,-40840,-4021,-39818,-3846,-39582,-3747,-39075,-3230,-38706,-2979,-38214,-2809,-37763,-2806,-37876,-3053,-38273,-3089,-38551,-3237,-38538,-3268,-38472,-3274,-38187,-3187,-38008,-3193,-38224,-3577,-38421,-4063,-38824,-4805,-39281,-6122,-39604,-6718,-40240,-8159,-40318,-8228,-40514,-8273,-41159,-8256,-41285,-8284,-41269,-8316,-40967,-8369,-40398,-8381,-40176,-8340,-39784,-8102,-39752,-8113,-39785,-8219,-40026,-8474,-40532,-8759,-40703,-8821,-41346,-8865,-42129,-8732,-42357,-8612,-43136,-7921,-43633,-7299,-43764,-6632,-44623,-5373,-44723,-4842]],
[[52187,-33042,52579,-33220,53113,-33949,53311,-34326,53703,-35446,53878,-36806,54001,-37496,54310,-38420,54491,-38816,54792,-39224,54811,-39416,54881,-39610,55050,-39564,55139,-39581,55609,-39984,56179,-40375,56767,-40880,57285,-41467,57285,-39935,56519,-39438,56049,-38973,55837,-38523,55670,-37566,55656,-37104,55695,-36517,55840,-36450,55921,-36337,55804,-36153,55811,-36096,55851,-36085,56366,-36546,57160,-37454,57213,-37565,57238,-37898,57285,-38012,57285,-36559,56951,-36277,56646,-35931,56024,-34952,56442,-35070,57285,-35051,57285,-30937,56898,-30841,56287,-30975,55337,-31459,54923,-31712,54737,-31760,54602,-31882,54438,-31848,54217,-31905,54004,-31696,53688,-31626,53240,-31586,52469,-31611,52452,-31653,52483,-31727,52456,-31742,52187,-33042]],
[[-10443,-2344,-10155,-2759,-8770,-6158,-8275,-7158,-8171,-7444,-7956,-7798,-7871,-8017,-7596,-8515,-7561,-8649,-7349,-8969,-7163,-9376,-6970,-9594,-6944,-9711,-6740,-9981,-6483,-10645,-6237,-11165,-6024,-11449,-5815,-11816,-5488,-12153,-5230,-12355,-4812,-12601,-4029,-12829,-3544,-12886,-3112,-12874,-2626,-12790,-2247,-12653,-1636,-12185,-1558,-12060,-1517,-11800,-1346,-11602,-884,-11272,-550,-10981,-247,-10621,222,-10172,583,-10010,1751,-9997,2044,-10026,3186,-9877,4664,-10001,5321,-10125,5491,-10174,5648,-10277,6168,-10373,6447,-10510,8056,-11873,9993,-10243,9361,-9822,8969,-9706,8183,-9375,7731,-9032,7577,-8761,7394,-8605,7378,-8537,7210,-8434,7138,-8284,6934,-8088,6807,-8024,6504,-7705,6269,-7698,5895,-7608,5554,-7628,4938,-7393,4714,-7378,4655,-7326,4513,-7342,3879,-7069,3474,-6837,3445,-6735,3265,-6627,2730,-6448,2396,-6398,2182,-6238,2078,-6092,1982,-6029,759,-5409,806,-5265,760,-5192,682,-5222,526,-5400,201,-5268,-131,-5026,-409,-4945,-781,-4916,-1214,-4988,-1422,-4948,-1604,-5018,-1887,-4971,-2190,-4854,-2642,-4789,-3312,-4571,-3540,-4615,-3774,-4488,-4264,-4364,-4650,-4165,-4911,-4195,-5306,-3986,-6009,-3990,-6277,-3888,-6580,-3866,-6758,-3782,-7214,-3730,-7842,-3549,-8120,-3390,-8179,-3245,-8301,-3142,-8376,-2955,-8579,-2667,-8822,-2425,-8942,-2390,-9436,-1787,-9554,-1686,-10443,-2344],[3735,-8621,3889,-8481,4182,-8501,4597,-8388,4737,-8399,5036,-8598,5355,-9041,5085,-8984,4789,-8981,4539,-8894,4352,-8952,4098,-8797,3798,-8762,3741,-8696,3735,-8621],[-6080,-5872,-6018,-5839,-5641,-5821,-5205,-5890,-4775,-5912,-4392,-5884,-4073,-5922,-3663,-5855,-2878,-5932,-2049,-5921,-1741,-5963,-1032,-6207,-757,-6351,-523,-6506,133,-7063,808,-7455,1087,-7575,1472,-7671,1924,-7878,2840,-8156,3032,-8294,3082,-8413,2991,-8474,2832,-8436,2668,-8228,2445,-8111,2401,-8124,2408,-8198,2353,-8231,1840,-8187,1248,-8274,452,-8670,171,-8665,-82,-8757,-467,-8727,-1533,-8475,-1791,-8386,-2214,-7957,-2716,-7641,-3937,-7236,-4319,-7025,-4850,-6629,-5827,-6202,-5987,-6045,-6080,-5872],[-5649,-7563,-5608,-7515,-5519,-7534,-4246,-8214,-3355,-8755,-2532,-9002,-1956,-8985,-1467,-9016,-825,-9212,-773,-9253,-1016,-9368,-1154,-9523,-1358,-9677,-1410,-9762,-2111,-9970,-2401,-9938,-2720,-9810,-3319,-9645,-3918,-9362,-4678,-8792,-5057,-8424,-5496,-7914,-5590,-7764,-5649,-7563],[-5634,-8736,-5602,-8732,-5461,-8884,-5041,-9208,-4625,-9592,-3804,-10002,-3544,-10080,-3150,-10030,-2215,-10257,-2793,-10510,-3650,-10762,-4158,-10840,-4482,-10790,-4944,-10493,-5221,-10162,-5516,-9335,-5634,-8736],[-3938,-7930,-3651,-7867,-3423,-7894,-2265,-8551,-2233,-8606,-2497,-8654,-2741,-8654,-3210,-8515,-3407,-8426,-3654,-8250,-3938,-7930]],
[[-57285,-4175,-56874,-4751,-56397,-5314,-55526,-5946,-54575,-6278,-54042,-6363,-53527,-6351,-53179,-6281,-52892,-6110,-52712,-5868,-52649,-5624,-52756,-4972,-52749,-4834,-52551,-4367,-52270,-3960,-51758,-3473,-51190,-3039,-50626,-2660,-50232,-2484,-50079,-2473,-49931,-2508,-49192,-3032,-48866,-1412,-49022,-1391,-49077,-1300,-49253,-1221,-49299,-1219,-49406,-1298,-49500,-1193,-49671,-1172,-49701,-1076,-49782,-1075,-49826,-1012,-49892,-990,-49925,-881,-50020,-772,-50132,-718,-50211,-535,-50428,-204,-50832,29,-51134,118,-51843,226,-52973,164,-53110,127,-53303,336,-53469,383,-53621,365,-53724,293,-53742,354,-53688,539,-53674,809,-53777,1062,-54151,1499,-54400,1668,-54671,1792,-55108,1937,-55381,1972,-56321,1971,-57094,1909,-57285,1927,-57285,-1408,-57192,-1650,-57018,-2605,-56756,-3055,-56464,-3350,-56209,-3552,-55983,-3659,-55767,-3711,-55442,-3929,-55118,-4095,-54549,-4171,-53949,-4137,-53499,-3930,-53332,-3797,-52817,-3219,-52517,-2657,-52228,-2431,-51729,-2188,-51309,-2055,-50797,-2012,-50618,-2039,-50531,-2097,-50571,-2178,-52127,-3363,-52677,-3907,-52930,-4338,-53066,-4766,-53043,-5104,-52928,-5475,-52933,-5683,-53143,-5924,-53391,-6048,-53875,-6101,-54424,-6024,-54999,-5835,-55611,-5511,-55958,-5258,-56195,-5029,-56585,-4591,-57285,-3670,-57285,-4175]],
[[13573,-14558,13658,-14546,13695,-14495,13775,-14518,13853,-14491,13892,-14376,13846,-14362,13808,-14276,13911,-14170,14099,-14495,14134,-14499,14178,-14358,14135,-14169,14205,-14134,14202,-14056,14274,-14030,14372,-14059,14450,-14015,14440,-13944,14331,-13877,14348,-13849,14422,-13891,14413,-13801,14363,-13744,14550,-13694,14569,-13613,14642,-13701,14676,-13681,14651,-13593,14577,-13558,14513,-13422,14598,-13432,14651,-13516,14683,-13521,14720,-13419,14785,-13379,14797,-13308,14939,-13280,14940,-13216,14855,-13143,14938,-13126,14993,-13018,15028,-13019,15044,-13111,15087,-13124,15113,-13027,15235,-13029,15283,-12933,15378,-12897,15429,-12737,15582,-12772,15771,-12336,15778,-12233,15681,-12261,15652,-12239,15739,-12179,15674,-12111,15681,-12011,15618,-11875,15662,-11806,15638,-11695,15761,-11343,15697,-11238,15544,-11102,15791,-10752,15863,-10607,15861,-10532,15764,-10381,15606,-10292,15651,-10228,15488,-10176,15496,-10009,15426,-9885,15201,-9811,15306,-9745,15301,-9534,15213,-9432,15229,-9386,15349,-9357,15291,-9078,15587,-8956,15612,-8877,15559,-8825,15391,-8807,15241,-8726,15226,-8459,15170,-8282,15114,-8228,15123,-8166,15073,-8119,14843,-8043,14842,-7925,14753,-7685,14846,-7373,15109,-7322,15150,-7194,15332,-7120,15357,-7051,15571,-6821,15731,-6724,15761,-6681,15740,-6624,15651,-6598,15659,-6523,15435,-6241,15399,-6108,15430,-5938,15373,-5843,15395,-5760,15353,-5630,15191,-5550,15010,-5550,15178,-5371,15159,-5322,15105,-5304,15161,-5367,14992,-5519,14986,-5566,15181,-5569,15341,-5646,15356,-5851,15413,-5954,15383,-6092,15414,-6226,15582,-6487,15639,-6525,15632,-6609,15731,-6639,15744,-6673,15588,-6776,15305,-7096,15224,-7125,15131,-7187,15083,-7314,14829,-7363,14734,-7697,14820,-7925,14827,-8067,15093,-8148,15103,-8247,15219,-8512,15241,-8752,15377,-8822,15591,-8868,15581,-8934,15268,-9077,15333,-9347,15228,-9361,15194,-9434,15278,-9526,15287,-9744,15174,-9807,15215,-9860,15394,-9887,15471,-9983,15476,-10193,15608,-10232,15581,-10282,15627,-10353,15738,-10390,15840,-10533,15801,-10690,15527,-11110,15742,-11338,15619,-11709,15643,-11809,15590,-11871,15666,-12029,15660,-12139,15706,-12174,15638,-12211,15628,-12256,15674,-12282,15764,-12267,15572,-12746,15398,-12720,15364,-12877,15270,-12921,15226,-13007,15102,-13007,15074,-13096,15047,-13004,14968,-13008,14927,-13107,14836,-13129,14918,-13258,14770,-13299,14768,-13356,14695,-13420,14673,-13500,14613,-13420,14491,-13412,14552,-13554,14633,-13609,14658,-13684,14572,-13592,14531,-13680,14399,-13695,14340,-13736,14406,-13873,14339,-13828,14323,-13889,14424,-13953,14432,-14008,14358,-14039,14277,-14011,14179,-14031,14196,-14120,14121,-14158,14162,-14353,14120,-14464,13910,-14151,13792,-14258,13854,-14397,13795,-14493,13683,-14471,13637,-14530,13559,-14524,13573,-14558]],
[[8056,-11873,8936,-12796,9374,-13379,10849,-16096,11656,-17448,12622,-18640,13120,-19126,13415,-19532,13789,-19776,14147,-19896,14642,-19871,15060,-19765,15627,-19786,15914,-19891,16450,-20180,16723,-20444,17188,-21258,17561,-21814,17791,-22069,18214,-22400,18388,-22744,18838,-23237,19327,-23943,19778,-24326,20040,-24400,20158,-24519,20956,-24968,21712,-25232,21965,-25257,22340,-25239,22690,-25163,23001,-25018,23171,-24755,23180,-24641,23295,-24565,23525,-24602,23655,-24577,23771,-24644,24017,-24618,24166,-24669,24336,-24672,24495,-24791,24736,-24869,25734,-25402,26191,-25760,26571,-25974,27106,-26504,27659,-26956,27973,-27104,28668,-27605,29463,-27906,30378,-28046,31240,-27997,31700,-27913,32092,-27767,32274,-27629,32644,-27218,32728,-26999,32713,-26905,32877,-26873,32963,-26618,34046,-26285,34793,-25967,35032,-25897,35437,-25890,35747,-25953,36161,-26177,36675,-26528,37840,-27551,38220,-27990,38968,-28515,39311,-28683,39617,-28758,39920,-28610,40217,-28658,40255,-28827,40535,-29150,40687,-29448,40939,-29823,41017,-30024,41549,-30407,42391,-30888,42751,-31213,43250,-31556,44139,-32383,44657,-32921,44897,-33102,45613,-33839,45890,-34038,46495,-34667,46736,-34797,46861,-34934,47803,-35253,48050,-35301,48762,-35276,49037,-35152,49305,-34909,49491,-34507,49614,-34125,49654,-33552,49687,-33506,49847,-33519,49932,-33475,50169,-33496,50244,-33389,50264,-33223,50696,-33108,51773,-33013,52187,-33042,52456,-31742,52341,-31551,52173,-31474,52047,-31465,52023,-31295,51963,-31187,51692,-31000,51537,-30765,51423,-30736,51565,-30571,51659,-30364,51680,-30178,51584,-29709,51241,-29262,51037,-29091,50760,-28939,50571,-28866,49706,-28671,49571,-28619,49461,-28525,48809,-28416,48244,-28480,47432,-28651,47151,-28721,46956,-28817,46745,-28804,46453,-28724,46437,-28621,46310,-28503,46070,-28387,45570,-28315,45283,-28367,45093,-28227,44830,-28152,44238,-28206,43787,-28393,43650,-28330,43405,-28306,42580,-27696,42152,-27492,41778,-27232,41624,-27174,41532,-27094,41561,-27036,41539,-27014,41468,-27067,41293,-26981,41190,-26851,41008,-26721,40677,-26544,40128,-26181,40038,-26082,39898,-26054,39685,-25725,39384,-25367,39056,-25142,38485,-24920,38247,-24908,38110,-24815,37945,-24760,37555,-24756,37203,-24680,37127,-24631,37056,-24498,37003,-24462,36852,-24466,36715,-24426,36569,-24477,36130,-24341,35960,-24332,35909,-24277,35720,-24258,35643,-24202,35512,-24173,35433,-24096,35099,-23999,34977,-23903,34873,-23906,34581,-23796,34490,-23820,34341,-23734,34094,-23720,33960,-23644,33788,-23607,33673,-23446,33543,-23389,33414,-23210,33287,-23213,33131,-23164,32945,-23055,32697,-23028,32613,-22967,32592,-22900,32519,-22927,32373,-22860,32204,-22905,31815,-22716,31707,-22613,31421,-22459,31219,-22250,30969,-22102,30744,-22030,30364,-22023,29834,-22104,29664,-22020,29404,-22156,29288,-22290,29120,-22387,28853,-22469,28541,-22366,28409,-22218,28220,-22169,27999,-22043,27330,-22010,26706,-22158,26057,-22399,25688,-22612,25318,-22694,25218,-22795,25105,-22791,24989,-22680,24754,-22576,24602,-22429,24558,-22288,24642,-22194,24687,-22063,24632,-21784,24365,-21296,23983,-20758,23437,-20234,23147,-20093,23027,-19812,22831,-19577,22727,-19391,21952,-18611,21228,-18126,20334,-17710,19873,-17591,19280,-17548,18994,-17570,18479,-17403,17274,-17292,16898,-17106,16761,-17085,16561,-17119,16420,-17038,16147,-16973,15717,-16938,15066,-16676,15017,-16588,14777,-16385,14518,-16356,14541,-16049,14506,-15757,14442,-15573,14261,-15278,13901,-14856,13438,-14444,13423,-14216,13359,-14067,13159,-13849,12967,-13740,12873,-13632,12755,-13308,12465,-12993,12204,-12605,11918,-12257,11772,-11749,11464,-11498,11204,-11390,11148,-11245,11058,-11163,11039,-11013,10706,-10515,9993,-10243,8056,-11873],[50132,-29349,50548,-29364,50851,-29467,51049,-29714,51125,-29986,50663,-29829,50132,-29349],[44522,-30880,44604,-30848,45798,-30757,46916,-30541,47564,-30602,48106,-30714,48580,-30908,50199,-31847,50231,-31911,49422,-32787,48971,-33220,48872,-33386,48859,-33624,48773,-33732,48648,-33784,48349,-33823,47662,-33738,47369,-33651,46897,-33397,46157,-32809,45758,-32369,44652,-31270,44563,-31085,44522,-30880],[27144,-25602,27179,-25553,27269,-25523,27605,-25504,28558,-25580,29220,-25562,30453,-25314,32266,-25205,32499,-25207,32835,-25275,33079,-25269,33291,-25342,33352,-25417,33099,-25816,32238,-26944,31922,-27108,31530,-27247,31022,-27375,30429,-27446,29926,-27435,29460,-27372,28793,-27165,28407,-27000,27886,-26596,27413,-26108,27206,-25791,27144,-25602],[21468,-21379,21606,-21293,21871,-21287,22044,-21338,22436,-21562,23124,-22096,23566,-22565,24130,-23071,24151,-23125,23880,-23008,23635,-22820,22813,-22338,22336,-21970,21566,-21531,21482,-21449,21468,-21379],[22187,-22797,22247,-22699,22326,-22651,22517,-22689,22688,-22862,22959,-23029,23037,-23135,23029,-23237,22963,-23269,22709,-23265,22654,-23489,22558,-23496,22465,-23416,22209,-22990,22187,-22797],[13380,-18004,13578,-17893,13961,-17805,14452,-17769,14613,-17814,15066,-18248,15635,-18892,15715,-19046,15645,-19065,15303,-19007,14760,-18818,13774,-18321,13439,-18115,13380,-18004]],
],
}

;
// © OpenStreetMap contributors, ODbL. Coordinates in metres east and south.
const highlights = [
["Parque La Llovizna", 6147, -1930, "park", "Parks"],
["Salto La Llovizna", 5646, -1544, "park", "Parks"],
["Parque Cachamay", 3627, -1429, "park", "Parks"],
["Parque Loefling", 2976, 205, "park", "Parks"],
["Ecomuseo del Caroní", 6604, -1019, "culture", "Parks"],
["Teatro de Piedras", 5906, -2090, "culture", "Parks"],
["Parque Peatonal Las Américas", 1577, -1866, "park", "Parks"],
["Paseo Rotario", 1169, -1878, "park", "Parks"],
["Parque La Floresta", 447, -2947, "park", "Parks"],
["Parque Las Garcitas", -4216, 3761, "park", "Parks"],
["Parque Los Aceites", 973, -2505, "park", "Parks"],
["Parque Los Mangos", 1072, 675, "park", "Parks"],
["Parque Deportivo Recreativo \"Curagua\"", -5385, 2823, "park", "Parks"],
["Plaza del Hierro", -50, 54, "park", "Squares"],
["Plaza Monumental CVG", -845, 340, "park", "Squares"],
["Centro Cívico", 981, -2286, "building", "Squares"],
["Plaza Los Olivos", 1794, 1435, "park", "Squares"],
["Plaza Alta Vista Sur", -113, 788, "park", "Squares"],
["Plaza Ghandi", 344, 1405, "park", "Squares"],
["Plaza Nelson Mandela", 980, 1782, "park", "Squares"],
["Plaza Villa Alianza", 1137, -917, "park", "Squares"],
["Tren de Ferrominera", -26, -18, "culture", "Squares"],
["Monumento a la Familia", 1106, 13, "culture", "Squares"],
["Monumento de Edelca", 2700, 1134, "culture", "Squares"],
["Monumento de Las Grapas", -186, 271, "culture", "Squares"],
["Redoma Chilemex", 888, -980, "park", "Squares"],
["Redoma La Piña (Bauxilum)", -5078, 1868, "park", "Squares"],
["Redoma del Periodista", 3307, -1670, "park", "Squares"],
["CTE Cachamay", 3714, -1843, "park", "Sports"],
["Centro Ítalo Venezolano", 2273, 1546, "park", "Sports"],
["Polideportivo de Ferrominera", 1411, -1900, "park", "Sports"],
["Polideportivo Venalum", -3694, 2917, "park", "Sports"],
["Polideportivo de SIDOR", -2767, 1828, "park", "Sports"],
["Club Social y Deportivo CVG", -5916, 2494, "park", "Sports"],
["Club Náutico Caroní", 3964, -2475, "park", "Sports"],
["Club Caronoco", -1582, -2174, "park", "Sports"],
["Club de Fútbol Los Olivos", 1624, 1415, "park", "Sports"],
["Orinokia Mall", -1350, 437, "market", "Shopping"],
["C.C. Ciudad Alta Vista I", -336, 157, "market", "Shopping"],
["C.C. Ciudad Alta Vista II", -625, 261, "market", "Shopping"],
["C.C. Costa América", 772, -970, "market", "Shopping"],
["Ciudad Traki Alta Vista", -778, 27, "market", "Shopping"],
["C.C. Plaza Atlántico Mall", -4612, 3690, "market", "Shopping"],
["C.C. La Churuata", 762, 1090, "market", "Shopping"],
["C.C. Mamy", 1, -135, "market", "Shopping"],
["C.C. Naraya", 136, 276, "market", "Shopping"],
["C.C. Babilonia", 53, 225, "market", "Shopping"],
["C.C. Caroní", 1167, -2231, "market", "Shopping"],
["C.C. Compostela", 1046, -2218, "market", "Shopping"],
["C.C. Torre Loreto", 1261, -1282, "market", "Shopping"],
["C.C. Guayana Mall", -5105, 2065, "market", "Shopping"],
["C.C. Chilemex", 551, -1209, "market", "Shopping"],
["C.C. Las Cúpulas", -1931, 2776, "market", "Shopping"],
["C.C. Los Olivos", 1750, 1239, "market", "Shopping"],
["Central Santo Tomé III", 1300, 821, "market", "Shopping"],
["Mercado de Unare", -3018, 2274, "market", "Shopping"],
["Mercado de Puerto Ordaz", 1485, -2461, "market", "Shopping"],
["Lagar's Restobar", 808, -975, "food", "Shopping"],
["Civeta Café", 792, -941, "food", "Shopping"],
["Altavista Beer Company", -513, -2, "food", "Shopping"],
["Cines Unidos", -1568, 433, "civic", "Shopping"],
["Colegio Loyola Gumilla", 2028, -423, "school", "Culture"],
["UCAB Guayana", 2033, -117, "school", "Culture"],
["UNEXPO", -10, 1832, "school", "Culture"],
["UNEG Atlántico", -648, 2651, "school", "Culture"],
["UNEG Villa Asia", 746, 1498, "school", "Culture"],
["UNEFA", -2879, 2472, "school", "Culture"],
["U.E. Colegio Loefling", 469, 1496, "school", "Culture"],
["Teatro Cachamay", 2939, -862, "civic", "Culture"],
["Teatro Guayana", 377, -232, "civic", "Culture"],
["Parroquia Catedral San Juan Pablo II", 869, -72, "civic", "Culture"],
["Parroquia Nuestra Señora de Coromoto", 1793, 1315, "civic", "Culture"],
["Iglesia San Charbel", -251, -1898, "civic", "Culture"],
["Parroquia San Pedro y San Pablo", -5698, 2134, "civic", "Culture"],
["Biblioteca Central de la UCAB", 2025, -86, "school", "Culture"],
["Hotel Plaza Merú", -798, 113, "hotel", "Skyline"],
["Hotel Venetur Orinoco", 4586, -2186, "hotel", "Skyline"],
["Hotel Rasil", 934, -2203, "hotel", "Skyline"],
["Hotel Embajador", 2030, -2198, "hotel", "Skyline"],
["Torre Caura", 175, 107, "market", "Skyline"],
["Torre Edelca", 410, 96, "building", "Skyline"],
["Torre Corporativa CVG", 383, 32, "building", "Skyline"],
["Torre Bell", -1268, 562, "building", "Skyline"],
["Torre Colón", -317, 282, "building", "Skyline"],
["Torre Movistar", 300, -193, "building", "Skyline"],
["Torre El Alférez", -373, 379, "building", "Skyline"],
["Torre Angi", 1611, -1575, "building", "Skyline"],
["Torre Empresarial Atlantis", -496, 60, "building", "Skyline"],
["Torre Latina", 148, -150, "building", "Skyline"],
["Aeropuerto Internacional Manuel Carlos Piar", -3259, 1058, "airport", "City life"],
["Terminal de Pasajeros de Puerto Ordaz", -1864, 863, "civic", "City life"],
["Puente Caroní", 4262, -2951, "road", "City life"],
["Puente Angosturita", 1906, -4773, "road", "City life"],
["Hospital Uyapar", -645, 1260, "health", "City life"],
["Hospital de Ferrominera", 1321, -2730, "health", "City life"],
["Clínica Puerto Ordaz", 1741, -1468, "health", "City life"],
["Clínica Chilemex", 626, -869, "health", "City life"],
["Palacio de Justicia", 653, -11, "civic", "City life"],
["Sede de la CVG", 374, -231, "building", "City life"],
["Bomberos de Caroní", 1621, -1508, "building", "City life"]
]

;
// Generated public viewpoints. Hand-tuned poses take precedence.
const viewpoints = {
"Parque La Llovizna":[6101.7,-1884.7,6147,-1930],
"Salto La Llovizna":[5694,-1563.9,5646,-1544],
"Parque Cachamay":[3597.4,-1441.2,3627,-1429],
"Parque Loefling":[3022,169.7,2976,205],
"Ecomuseo del Caroní":[6609.2,-1058.7,6604,-1019],
"Teatro de Piedras":[5888.2,-2092.3,5906,-2090],
"Parque Peatonal Las Américas":[1561.4,-1857,1577,-1866],
"Paseo Rotario":[1153.4,-1869,1169,-1878],
"Parque La Floresta":[456,-2931.4,447,-2947],
"Parque Las Garcitas":[-4216,3779,-4216,3761],
"Parque Los Aceites":[973,-2487,973,-2505],
"Parque Los Mangos":[1117.3,720.3,1072,675],
"Parque Deportivo Recreativo \"Curagua\"":[-5350.9,2867.4,-5385,2823],
"Plaza del Hierro":[3.5,47,-50,54],
"Plaza Monumental CVG":[-791.4,317.8,-845,340],
"Centro Cívico":[987,-2240.4,981,-2286],
"Plaza Los Olivos":[1812,1466.2,1794,1435],
"Plaza Alta Vista Sur":[-115.3,805.8,-113,788],
"Plaza Ghandi":[322.8,1383.8,344,1405],
"Plaza Nelson Mandela":[945.4,1762,980,1782],
"Plaza Villa Alianza":[1112.6,-885.3,1137,-917],
"Tren de Ferrominera":[-10.4,-9,-26,-18],
"Monumento a la Familia":[1095,-6.1,1106,13],
"Monumento de Edelca":[2676,1175.6,2700,1134],
"Monumento de Las Grapas":[-198.7,283.7,-186,271],
"Redoma Chilemex":[888,-998,888,-980],
"Redoma La Piña (Bauxilum)":[-5022,1883,-5078,1868],
"Redoma del Periodista":[3285.1,-1641.4,3307,-1670],
"CTE Cachamay":[3714,-1825,3714,-1843],
"Centro Ítalo Venezolano":[2234.4,1535.6,2273,1546],
"Polideportivo de Ferrominera":[1394.2,-1859.3,1411,-1900],
"Polideportivo Venalum":[-3694,2935,-3694,2917],
"Polideportivo de SIDOR":[-2782,1772,-2767,1828],
"Club Social y Deportivo CVG":[-5975.1,2469.5,-5916,2494],
"Club Náutico Caroní":[3955,-2490.6,3964,-2475],
"Club Caronoco":[-1625.6,-2179.7,-1582,-2174],
"Club de Fútbol Los Olivos":[1673.6,1421.5,1624,1415],
"Orinokia Mall":[-1268.3,315.8,-1266,298],
"C.C. Ciudad Alta Vista I":[-345.1,87.6,-336,157],
"C.C. Ciudad Alta Vista II":[-595.9,331.2,-625,261],
"C.C. Costa América":[748.2,-966.9,772,-970],
"Ciudad Traki Alta Vista":[-824,-8.3,-778,27],
"C.C. Plaza Atlántico Mall":[-4607.3,3654.3,-4612,3690],
"C.C. La Churuata":[722.3,1084.8,762,1090],
"C.C. Mamy":[-32.3,-109.4,1,-135],
"C.C. Naraya":[195.5,268.2,136,276],
"C.C. Babilonia":[82.2,263.1,53,225],
"C.C. Caroní":[1157.7,-2196.2,1167,-2231],
"C.C. Compostela":[1071.5,-2192.5,1046,-2218],
"C.C. Torre Loreto":[1273.7,-1294.7,1261,-1282],
"C.C. Guayana Mall":[-5037.4,2083.1,-5105,2065],
"C.C. Chilemex":[551,-1243,551,-1209],
"C.C. Las Cúpulas":[-1888.5,2758.4,-1931,2776],
"C.C. Los Olivos":[1794,1239,1750,1239],
"Central Santo Tomé III":[1253.8,801.9,1300,821],
"Mercado de Unare":[-3018,2292,-3018,2274],
"Mercado de Puerto Ordaz":[1482.7,-2443.2,1485,-2461],
"Lagar's Restobar":[835.7,-959,808,-975],
"Civeta Café":[818,-941,792,-941],
"Altavista Beer Company":[-496,-31.4,-513,-2],
"Cines Unidos":[-1606.6,422.6,-1568,433],
"Colegio Loyola Gumilla":[2023.3,-405.6,2028,-423],
"UCAB Guayana":[2048.6,-126,2033,-117],
"UNEXPO":[7.4,1836.7,-10,1832],
"UNEG Atlántico":[-719.5,2631.8,-648,2651],
"UNEG Villa Asia":[728.6,1502.7,746,1498],
"UNEFA":[-2881.3,2454.2,-2879,2472],
"U.E. Colegio Loefling":[492,1456.2,469,1496],
"Teatro Cachamay":[2939,-836,2939,-862],
"Teatro Guayana":[323.5,-239,377,-232],
"Parroquia Catedral San Juan Pablo II":[849.9,-118.2,869,-72],
"Parroquia Nuestra Señora de Coromoto":[1793,1283,1793,1315],
"Iglesia San Charbel":[-265,-1873.8,-251,-1898],
"Parroquia San Pedro y San Pablo":[-5683.7,2145,-5698,2134],
"Biblioteca Central de la UCAB":[2067,-86,2025,-86],
"Hotel Plaza Merú":[-836.1,142.2,-798,113],
"Hotel Venetur Orinoco":[4571.7,-2197,4586,-2186],
"Hotel Rasil":[968.6,-2183,934,-2203],
"Hotel Embajador":[2015,-2224,2030,-2198],
"Torre Caura":[224.6,113.5,175,107],
"Torre Edelca":[359.2,135,410,96],
"Torre Corporativa CVG":[363.1,80,383,32],
"Torre Bell":[-1329.5,553.9,-1268,562],
"Torre Colón":[-363,246.7,-317,282],
"Torre Movistar":[317.1,-256.8,300,-193],
"Torre El Alférez":[-312,404.3,-373,379],
"Torre Angi":[1556.9,-1589.5,1611,-1575],
"Torre Empresarial Atlantis":[-542.2,79.1,-496,60],
"Torre Latina":[154.5,-100.4,148,-150],
"Aeropuerto Internacional Manuel Carlos Piar":[-3250,1088,-3259,1058],
"Terminal de Pasajeros de Puerto Ordaz":[-1868.7,880.4,-1864,863],
"Puente Caroní":[4238,-2951,4262,-2951],
"Puente Angosturita":[1899.1,-4756.4,1906,-4773],
"Hospital Uyapar":[-673.6,1238.1,-645,1260],
"Hospital de Ferrominera":[1351.4,-2690.3,1321,-2730],
"Clínica Puerto Ordaz":[1722.7,-1444.2,1741,-1468],
"Clínica Chilemex":[615.6,-789.7,626,-869],
"Palacio de Justicia":[680,35.8,653,-11],
"Sede de la CVG":[332.7,-262.7,374,-231],
"Bomberos de Caroní":[1594,-1500.8,1621,-1508]
}

;
// © OpenStreetMap contributors. See MAP-LICENSE.md. Signed, one-based way numbers.
const oneWay=[1,2,3,4,5,6,7,8,9,10,11,12,20,21,24,26,27,28,29,45,48,49,50,51,52,53,55,63,64,65,66,67,68,69,70,72,73,74,75,77,78,79,80,81,82,83,84,85,86,87,92,96,97,103,104,125,131,148,164,166,231,232,245,247,250,253,254,256,263,264,265,273,275,276,277,278,279,280,281,282,285,286,288,289,290,291,292,293,294,296,297,298,299,300,301,302,303,304,305,306,317,323,326,327,328,329,330,331,332,333,334,335,336,339,341,342,345,346,347,348,349,350,357,370,379,404,486,489,519,522,524,567,569,570,572,574,575,577,581,582,584,588,589,591,592,593,594,595,596,597,598,599,600,601,602,603,604,610,614,618,629,630,645,683,684,691,692,707,708,711,718,719,720,722,723,729,732,734,735,736,737,740,743,745,746,747,762,765,782,783,785,787,799,801,804,812,822,823,824,825,827,866,876,881,885,886,887,888,892,893,895,896,899,900,901,903,904,906,907,909,910,911,944,945,946,947,952,953,954,955,956,958,959,960,963,964,965,966,967,968,970,971,972,973,974,975,976,979,980,981,982,983,984,985,986,987,989,990,991,992,993,994,995,996,997,999,1000,1001,1002,1004,1005,1006,1010,1011,1013,1014,1015,1016,1017,1019,1020,1021,1022,1023,1024,1026,1028,1029,1031,1032,1033,1034,1035,1036,1037,1038,1039,1040,1041,1042,1043,1044,1046,1047,1048,1049,1051,1053,1054,1056,1057,1058,1059,1060,1061,1062,1063,1064,1098,1099,1100,1101,1103,1104,1106,1107,1111,1112,1113,1114,1115,1116,1117,1118,1119,1120,1123,1127,1128,1129,1130,1131,1133,1135,1136,1137,1140,1146,1149,1150,1151,1152,1155,1156,1157,1158,1159,1160,1169,1170,1176,1177,1178,1179,1188,1189,1190,1191,1237,1238,1239,1240,1241,1242,1244,1245,1246,1247,1248,1250,1251,1252,1253,1254,1255,1256,1257,1258,1259,1262,1269,1271,1318,1319,1320,1321,1324,1325,1326,1327,1328,1329,1330,1331,1332,1333,1370,1372,1385,1420,1421,1424,1425,1426,1427,1430,1437,1438,1446,1448,1464,1465,1471,1472,1473,1474,1476,1519,1523,1548,1549,1585,1587,1588,1589,1590,1593,1598,1599,1600,1602,1609,1610,1612,1613,1614,1616,1621,1623,1624,1625,1626,1628,1631,1632,1633,1634,1635,1636,1637,1638,1639,1640,1641,1642,1643,1644,1647,1649,1651,1652,1653,1655,1662,1663,1665,1666,1667,1668,1669,1670,1673,1674,1677,1678,1699,1706,1707,1708,1709,1710,1711,1716,1729,1730,1732,1930,1934,1941,1942,1943,1945,1946,1959,1968,1970,1971,1972,1973,1974,2069,2115,2116,2119,2120,2121,2125,2126,2135,2136,2137,2138,2140,2141,2143,2152,2160,2161,2162,2166,2167,2171,2172,2176,2177,2179,2180,2181,2182,2183,2184,2186,2187,2188,2189,2190,2191,2196,2197,2237,2238,2243,2244,2256,2257,2258,2262,2263,2265,2266,2267,2268,2269,2270,2272,2285,2286,2287,2288,2289,2291,2292,2293,2294,2297,2298,2300,2301,2302,2303,2305,2306,2308,2309,2316,2317,2318,2319,2328,2329,2330,2331,2332,2334,2335,2336,2337,2338,2339,2340,2341,2342,2343,2344,2345,2346,2347,2348,2349,2350,2351,2356,2357,2362,2363,2367,2372,2373,2380,2381,2394,2395,2396,2397,2398,2399,2400,2401,2402,2403,2404,2405,2406,2407,2408,2409,2410,2411,2413,2414,2415,2422,2424,2425,2427,2428,2429,2430,2444,2445,2447,2450,2460,2461,2462,2463,2464,2465,2466,2467,2468,2469,2470,2471,2472,2473,2474,2475,2476,2477,2478,2479,2480,2481,2482,2483,2484,2485,2486,2487,2488,2489,2490,2491,2492,2493,2494,2495,2496,2497,2498,2499,2500,2501,2502,2503,2506,2507,2508,2513,2514,2515,2516,2518,2519,2520,2521,2522,2523,2524,2525,2526,2527,2528,2529,2530,2531,2532,2533,2534,2535,2536,2537,2538,2547,2548,2549,2550,2551,2552,2553,2554,2555,2556,2557,2558,2559,2560,2561,2562,2563,2564,2565,2566,2567,2568,2569,2570,2571,2572,2573,2574,2575,2576,2577,2578,2583,2584,2591,2592,2595,2596,2600,2601,2603,2605,2606,2611,2616,2617,2620,2621,2626,2627,2631,2632,2633,2634,2697,2698,2709,2710,2711,2712,2713,2714,2715,2716,2717,2718,2719,2720,2721,2722,2723,2724,2725,2727,2739,2773,2774,2775,2790,2791,2802,2808,2809,2810,2811,2814,2816,2908,2909,2911,2912,2913,2914,2915,2920,2921,2922,2923,2961,2963,3020,3021,3060,3061,3062,3064,3065,3066,3068,3069,3070,3071,3072,3073,3074,3075,3077,3078,3079,3080,3081,3082,3083,3086,3087,3088,3090,3091,3092,3093,3100,3114,3123,3124,3134,3137,3178,3179,3180,3184,3185,3186,3187,3188,3189,3190,3191,3192,3193,3194,3195,3196,3197,3198,3199,3200,3201,3202,3203,3204,3205,3206,3207,3208,3209,3210,3211,3212,3213,3214,3215,3216,3217,3218,3219,3220,3221,3222,3223,3224,3225,3226,3227,3228,3229,3232,3233,3234,3235,3236,3237,3238,3249,3264,3278,3279,3281,3289,3290,3291,3292,3296,3297,3402,3404,3406,3407,3408,3410,3412,3413,3414,3442,3443,3501,3502,3503,3504,3505,3506,3507,3508,3509,3510,3511,3512,3513,3514,3515,3516,3517,3518,3519,3520,3521,3522,3553,3554,3555,3556,3557,3558,3559,3560,3565,3566,3567,3568,3570,3578,3579,3580,3615,3616,3621,3622,3623,3624,3625,3626,3627,3628,3629,3630,3631,3632,3633,3634,3635,3636,3637,3638,3639,3641,3642,3643,3644,3645,3646,3647,3648,3649,3651,3652,3653,3654,3655,3656,3657,3658,3659,3660,3661,3662,3663,3664,3665,3666,3667,3669,3670,3672,3673,3674,3675,3676,3677,3678,3679,3690,3691,3694,3695,3703,3704,3705,3706,3707,3708,3709,3710,3711,3712,3713,3714,3715,3716,3717,3718,3719,3720,3721,3722,3723,3724,3725,3726,3727,3728,3729,3730,3731,3732,3733,3734,3740,3741,3743,3744,3753,3754,3757,3758,3759,3760,3761,3762,3763,3764,3783,3784,3810,3828,3848,3849,3852,3853,3899,3920,3922,3988,3992,3994,3995,4062,4102,4103,4104,4105,4106,4107,4108,4109,4110,4111,4112,4113,4114,4115,4116,4117,4118,4119,4120,4121,4122,4123,4124,4125,4126,4127,4128,4129,4130,4131,4132,4138,4145,4146,4206,4207,4225,4226,4249,4250,4252,4253,4257,4258,4260,4261,4262,4263,4264,4265,4266,4267,4268,4269,4313,4314,4315,4317,4318,4320,4321,4323,4324,4325,4326,4327,4328,4329,4330,4331,4332,4333,4334,4335,4337,4338,4340,4341,4342,4343,4344,4345,4346,4374,4572,4573,4574,4575,4576,4579,4580,4581,4582,4583,4584,4585,4587,4588,4616,4617,4929,4930,4931,4935,4936,4953,4954,4955,4956,4957,5003,5004,5013,5014,5015,5016,5017,5018,5019,5020,5021,5022,5106,5107,5110,5111,5113,5114,5115,5122,5123,5124,5125,5126,5127,5129,5130,5131,5158,5159,5161,5163,5164,5165,5167,5169,5170,5171,5279,5326,5327,5328,5329,5330,5331,5336,5337,5348,5399,5408,5409,5412,5413,5414,5415,5416,5417,5418,5420,5440,5441,5442,5443,5444,5445,5446,5447,5448,5449,5450,5451,5452,5453,5454,5455,5456,5457,5458,5459,5462,5463,5464,5465,5466,5467,5468,5469,5470,5471,5472,5473,5474,5475,5476,5478,5479,5480,5481,5483,5484,5485,5486,5487,5488,5489,5490,5492,5494,5495,5498,5499,5501,5502,5503,5505,5506,5507,5508,5509,5510,5511,5512,5513,5514,5515,5516,5517,5518,5520,5521,5522,5523,5524,5525,5526,5527,5528,5530,5531,5533,5534,5535,5536,5537,5538,5539,5540,5542,5543,5544,5545,5546,5548,5549,5550,5552,5553,5555,5556,5557,5558,5559,5560,5561,5562,5563,5564,5565,5566,5567,5568,5569,5570,5571,5572,5573,5574,5575,5576,5577,5580,5582,5583,5584,5586,5587,5588,5589,5590,5591,5592,5593,5594,5595,5596,5597,5598,5599,5600,5601,5603,5604,5605,5606,5607,5610,5611,5615,5616,5617,5619,5623,5624,5625,5626,5637,5638,5639,5640,5643,5644,5645,5646,5647,5648,5649,5650,5651,5652,5653,5654,5724,5725,5726,5727,5728,5729,5730,5731,5732,5733,5734,5819,5820,5828,5830,5833,5834,5839,5840,5841,5842,5845,5846,5847,5848,5849,5850,5851,5852,5853,5854,5855,5856,5857,5858,5859,5860,5861,5862,5863,5865,5868,5890,5891,5897,5922,5945,5946,5947,5948,5973,5974,5991,6020,6033,6034,6036,6038,6042,6051,6052,6053,6060,6063,6065,6066,6069,6070,6071,6073,6074,6075,6121,6122,6124,6125,6126,6127,6128,6129,6136,6200,6201,6202,6209,6210,6251,6252,6256,6257,6258,6259,6265,6266,6281,6282,6330,6331,6332,6333,6334,6335,6336,6372,6373,6380,6381,6386,6427,6428,6431,6443,6446,6609,6611,6642,6686,6694,6695,6696,6698,6700,6701,6742,6744,6749,6751,6754,6821,6828,6856,6859,6860,6868,6901,6902,6909,6918,6934,7066,7070,7091,7167,7243,7246,7247,7259,7264,7271,7273,7282,7283,7284,7285,7292,7294,7295,7297,7302,7321,7322,7323,7324,7325,7326,7327,7328,7329,7330,7331,7332,7333,7334,7335,7336,7337,7338,7344,7346,7356,7357,7358,7359,7360,7361,7362,7363,7364,7365,7367,7368,7370,7371,7372,7373,7374,7375,7376,7377,7378,7379,7380,7381,7382,7383,7384,7385,7386,7387,7388,7389,7390,7391,7393,7394,7395,7396,7397,7398,7399,7400,7401,7402,7403,7404,7405,7406,7407,7408,7409,7411,7412,7413,7414,7415,7416,7417,7419,7421,7423,7424,7425,7429,7430,7431,7432,7433,7434,7435,7436,7437,7438,7439,7440,7441,7442,7443,7444,7445,7446,7447,7448,7449,7450,7452,7453,7454,7455,7456,7457,7458,7459,7460,7461,7462,7463,7464,7465,7466,7467,7468,7469,7470,7471,7472,7473,7474,7475,7476,7477,7478,7479,7480,7481,7482,7483,7484,7485,7486,7487,7488,7489,7490,7491,7492,7493,7494,7495,7496,7497,7498,7499,7500,7501,7502,7503,7504,7505,7506,7507,7508,7509,7510,7511,7512,7513,7514,7515,7516,7517,7518,7519,7520,7521,7522,7523,7524,7525,7526,7527,7528,7529,7640,7641,7642,7643,7645,7646,7647,7651,7655,7656,7707,7708,7709,7710,7788,7789,7810,7811,7813,7815,7816,7818,7819,7851,7874,7875,7876,7877,7878,7879,7880,7881,7922,7932,7934,7935,7936,7958,8004,8015,8016,8017,8018,8019,8020,8088,8090,8125,8126,8127,8128,8132,8140,8144,8167,8179,8189,8190,8207,8208,8209,8210,8224,8225,8227,8228,8229,8230,8274,8275,8286,8287,8288,8289,8302,8304,8305,8373,8415,8416,8417,8422,8423,8424,8425,8426,8427,8439,8441,8455,8481,8489,8490,8521,8616,8617,8619,8711,8712,8717,8718,8721,8723,8725,8779,8780,8809,8817,8818,8819,8820,8828,8832,8833,8835,8836,8842,8843,8846,8847,8849,8850,8851,8852,8853,8854,8937,8943,8974,8975,8976,8982,9000,9002,9003,9004,9005,9006,9007,9009,9032,9033,9051,9052,9055,9056,9057,9058,9059,9060,9061,9062,9065,9066,9067,9068,9069,9080,9086,9094,9097,9098,9100,9102,9103,9104,9105,9106,9127,9128,9130,9131,9139,9140,9141,9142,9143,9144,9145,9159,9160,9185,9191,9192,9193,9194,9195,9199,9201,9202,9203,9204,9307,9308,9309,9310,9318,9319,9322,9326,9327,9328,9329,9331,9332,9333,9334,9335,9336,9337,9338,9339,9340,9341,9342,9343,9344,9345,9346,9347,9348,9349,9350,9351,9352,9353,9354,9355,9356,9357,9358,9359,9361,9363,9364,9366,9367,9370,9371,9373,9374,9375,9376,9377,9378,9379,9380,9382,9384,9385,9386,9387,9390,9391,9392,9394,9395,9396,9397,9398,9400,9401,9402,9403,9404,9405,9406,9409,9410,9411,9418,9421,9422,9430,9431,9432,9433];
const signals=[[8508.4,-8433.7],[8498.3,-8418.6],[2146.9,-2196.2],[1786.9,-2374.9],[2009.7,-2274.1],[2150.9,-2204.8],[1790.6,-2383.2],[1576.9,-1942.4],[1627.7,-2048.5],[1986.2,-1873.7],[1395.8,-2161.0],[1249.2,-2234.4],[1241.3,-2238.6],[1244.0,-1852.9],[1423.7,-2576.7],[1144.6,-2046.0],[1408.7,-2572.3],[1413.5,-2581.7],[1139.6,-2035.6],[1699.5,-1416.9],[1234.4,-1834.6],[2005.9,-2266.7],[2341.2,-1355.5],[2340.9,-1369.1],[1414.7,-1079.1],[1390.7,-1072.2],[1401.1,-1063.6],[1709.7,-1409.6],[1719.6,-1419.9],[1709.9,-1428.8],[2361.1,-1354.0],[2361.6,-1368.7],[1638.1,-2043.8],[1635.5,-2037.9],[1478.3,-1739.6],[1470.7,-1724.5],[1168.5,-1274.0],[1486.4,-1717.6],[1493.6,-1731.7],[1796.3,-2370.2],[1799.9,-2378.7],[1979.1,-1859.9],[230.5,-3098.9],[239.6,-3094.4],[1419.1,-2567.2],[601.7,-1271.9],[482.7,-2008.3],[507.5,-2167.7],[507.8,-2178.1],[603.7,-1264.0],[611.3,-1270.6],[-3941.6,1900.3],[-4812.0,2592.9],[-3253.8,1653.7],[-4929.8,2266.5],[-4823.0,2597.7],[-4945.3,2259.9],[-4819.8,2607.0],[-4941.7,2270.4],[-8463.7,4672.1],[1166.2,-1298.8],[1155.2,-1286.2],[1179.9,-1288.4],[-1334.2,2889.7],[-6048.4,5090.7],[-7001.2,3968.5],[-6055.5,5099.8],[-6046.4,5106.6],[-3248.2,1669.1],[-2585.5,3136.6],[-3751.5,2433.5],[-1958.9,340.2],[-2590.0,3122.1],[-2573.7,3133.0],[-2578.3,3118.4],[1563.2,317.3],[-61.0,471.2],[1572.7,322.5],[1565.2,332.4],[1556.1,327.0],[319.6,1924.1],[335.0,1930.1],[328.3,1918.9],[326.7,1935.1],[1073.5,1060.6],[1003.8,1203.9],[1084.5,1066.9],[993.5,1198.5],[1301.0,1519.7],[1841.0,-375.9],[1854.9,-373.0],[7833.9,-7698.5],[1413.9,525.9],[822.0,1020.5],[1420.8,532.8],[1187.4,857.9],[816.5,1182.2],[1198.1,864.8],[729.7,1629.5],[720.0,1621.4],[-2395.9,1360.6],[-2407.2,1350.0],[-1800.0,2957.7],[-2270.6,1964.1],[-2282.7,1964.3],[-1814.4,2959.2],[-1812.9,2974.6],[-1798.8,2973.4],[-2407.2,1365.1],[-3185.2,3274.7],[-3182.8,3289.0],[-3796.8,2300.4],[-2408.9,898.3],[-4068.3,1517.7],[-4077.8,1508.8],[-3936.7,1913.8],[-4045.4,1485.7],[-3930.5,1896.5],[-3925.2,1909.9],[-4076.3,1520.8],[-3785.3,2293.3],[-3763.5,2437.8],[-7388.3,3583.9],[-7376.5,3572.1],[-8473.5,4662.2],[-6999.1,3947.5],[-6989.9,3956.9],[-7010.2,3959.1],[-3160.8,-1427.8],[-3171.0,-1419.1],[1152.9,-2041.9],[-3164.0,-1438.9],[-3174.9,-1431.6],[-1667.4,1102.3],[-4123.6,3448.9],[-4120.2,3463.7],[-1672.5,1090.5],[-5757.6,4731.1],[226.2,368.2],[-647.8,636.5],[-4462.3,3563.0],[-4933.7,2255.5],[-4473.7,3567.2],[-1337.9,2880.2],[8507.3,-8408.1],[7793.1,-7745.6],[7875.5,-7726.3],[7834.5,-7775.7],[-7387.4,3561.3],[-8485.4,4674.1],[-7399.2,3573.1],[1514.5,1887.7],[1522.7,1902.7],[235.2,-3083.8],[225.9,-3087.9],[-8475.5,4683.8],[8518.5,-8421.8],[-2285.7,1824.4],[-2273.8,1824.1],[-6039.2,5097.3],[-8088.2,5067.4],[-8098.0,5057.6],[-479.1,210.1],[-1652.2,1092.7],[-1656.9,1080.8],[-1624.5,1744.6],[-1327.1,2875.8],[-1324.4,2885.4],[-1611.5,1743.9],[-939.2,2679.7],[-943.4,2671.0],[-945.8,2684.4],[-950.3,2674.5],[-2429.7,929.1],[-2420.1,925.7],[-2429.3,919.4],[-3809.1,3383.3],[-3806.8,3397.4],[-3821.9,3385.6],[-3819.6,3399.5],[-4808.6,2602.4],[-4468.6,3581.3],[-4457.1,3577.1],[-5773.2,4731.9],[-5763.5,4738.7],[-5767.3,4724.3],[-6622.7,3589.2],[-6612.0,3579.4],[-6631.7,3580.0],[-8086.6,5046.0],[-8076.7,5055.8],[4917.1,-5107.9],[4920.6,-5116.2],[4911.4,-5119.7],[4907.9,-5111.4],[5302.0,-4874.3],[5291.3,-4883.5],[5292.4,-4863.6],[5281.8,-4872.8],[5013.9,-4553.7],[5003.9,-4562.5],[5583.9,-5273.7],[5571.7,-5279.0],[5588.9,-5285.5],[5576.5,-5290.7],[6366.4,-6202.9],[6355.2,-6196.5],[6357.4,-6211.5],[6345.9,-6205.4],[7055.8,-7132.5],[7042.0,-7122.8],[7045.9,-7147.3],[7032.1,-7137.9],[6028.6,-6518.2],[6015.4,-6511.3],[6011.0,-6534.6],[5998.0,-6527.9],[6377.5,-6701.2],[6369.8,-6697.2],[6366.9,-6720.7],[6359.2,-6716.7],[7927.0,-5450.4],[7931.4,-5437.6],[7949.5,-5443.7],[7945.1,-5456.7],[7761.2,-5933.2],[7777.0,-5938.3],[7774.6,-5948.9],[7757.3,-5944.0],[5612.1,-4689.8],[5926.2,-4648.2],[6443.9,-4545.4],[6387.2,-4538.3],[6085.8,-4598.3],[6307.1,-4573.2],[6955.3,-4451.0],[6906.3,-4439.9],[6893.4,-4441.6],[7814.7,-4515.4],[7399.9,-4423.3],[1625.2,-2043.3],[1148.2,-2031.4],[1595.8,-1948.3],[201.9,301.0],[-85.4,404.1],[-371.4,506.7],[-657.6,609.4],[-35.5,-363.5],[-322.8,-259.9],[-610.6,-155.8],[246.0,-464.5],[-586.7,-87.0],[-301.7,-192.1],[-14.7,-295.7],[275.6,-397.5],[353.8,-179.1],[65.2,-75.6],[-222.0,27.5],[-508.1,130.1],[410.0,-22.3],[122.0,81.0],[-165.2,184.1],[-451.2,286.7],[-872.2,17.9],[-897.0,-52.6],[-794.3,232.8],[-737.4,389.4],[-347.1,573.8],[1404.1,-1087.7],[1852.9,-364.1],[1839.0,-366.5]];
const busStops=[[-5287.1,2378.3],[-5592.8,2557.8],[-9602.7,5789.8],[-9572.2,5808.9],[-6094.9,3109.1],[-6150.1,3045.5],[156.8,150.1],[153.8,141.6],[164.2,169.5],[113.1,-92.8],[65.5,-98.3],[16.5,-394.0],[193.3,-457.7],[138.2,-438.2],[-145.3,-336.8],[-249.6,-296.7],[-186.4,152.5],[-204.5,99.8],[-246.9,-13.6],[-157.0,239.0],[-112.2,502.9],[-197.2,535.4],[-58.9,499.1],[268.2,369.2],[-277.7,566.6],[-320.2,247.5],[-790.8,275.6],[-839.7,244.6],[-821.8,188.5],[-690.1,554.0],[-596.1,646.3],[-81.5,-32.5],[89.3,-36.5],[-1343.1,504.4],[-1362.7,552.3],[-1724.8,897.5],[-1763.0,888.6],[-1604.2,1041.1],[-1729.9,1152.0],[178.5,2039.1],[-883.9,2660.2],[-762.8,354.1],[-775.8,411.1],[25.6,-69.0],[120.1,893.9],[-2362.1,1355.8],[-2442.8,1386.2],[-2398.2,1405.3],[-2543.1,931.3],[-4192.6,1527.3],[-3279.1,1106.9],[-3277.6,1335.6],[-4473.1,1669.3],[-2377.5,1329.6],[-3210.4,1661.9],[-2869.1,1938.7],[-3153.4,2228.8],[-3080.7,2204.5],[-3741.7,2458.9],[-3773.3,2455.2],[-3797.7,2319.6],[-3894.1,1978.6],[-3991.6,1941.3],[-3998.2,1909.9],[-4885.5,2228.5],[-5021.1,2276.1],[-5006.8,2304.9],[-4875.7,2256.7],[-5157.9,1854.7],[-3293.4,1657.8],[-2499.6,1017.3],[-2293.6,1817.1],[-2292.4,1948.0],[-2265.4,1955.3],[-1723.3,2973.4],[-2943.2,1568.8],[-3004.2,1556.4],[-3475.2,1760.1],[-3512.4,1734.6],[-3961.7,3286.4],[-4141.4,3313.1],[-3809.0,3334.9],[-4135.5,3439.0],[-4148.1,3478.1],[-4559.7,3590.8],[-4698.8,3670.8],[-4791.4,3673.6],[-5267.7,4059.4],[-5248.7,4083.3],[-5397.6,4230.7],[-5378.1,4251.6],[-5530.9,4453.5],[-5543.6,4421.1],[-5765.2,4755.2],[-5770.4,4710.0],[-5158.3,3930.6],[-3819.6,3064.4],[-3851.3,3111.8],[-7060.8,4039.0],[-8016.9,4962.9],[-7990.4,4981.1],[-6552.0,3530.6],[-5570.6,2579.9],[-5278.8,2406.7],[-116.0,76.1],[-603.4,575.2],[-270.8,-79.0],[1292.7,1542.0],[1067.8,1301.8],[302.6,1860.8],[209.2,1765.7],[74.8,821.2],[379.5,1153.5],[742.5,1181.9],[690.4,1456.3],[669.8,1596.9],[956.4,1757.7],[1127.6,1630.4],[1340.9,1507.1],[1554.4,1381.6],[1721.2,1252.1],[2016.7,1029.2],[1555.5,1015.9],[1224.7,890.1],[1334.7,944.0],[1562.4,687.1],[1930.9,754.0],[1213.3,1206.0],[854.7,1013.4],[505.1,880.7],[947.9,1313.4],[675.4,2211.6],[754.2,-858.2],[932.7,-977.1],[953.4,-1067.3],[1238.9,-1350.1],[1210.7,-1361.5],[1416.7,-1637.7],[1450.0,-1621.5],[1165.5,-1895.3],[1077.0,-1935.7],[1155.0,-1864.9],[1174.7,-2068.2],[1151.6,-2078.0],[1182.5,-2145.1],[1210.0,-2131.3],[1217.8,-2213.2],[1378.0,-2530.5],[1403.1,-2518.0],[445.5,-224.2],[429.5,-1803.0],[404.4,-1905.3],[387.4,-1968.1],[492.6,-2134.5],[1097.6,-2253.9],[1028.4,-2114.1],[1529.4,-1688.5],[1641.2,-1362.0],[1868.6,-1389.0],[1869.0,-1360.8],[2022.6,-1384.0],[2021.2,-1358.4],[1255.2,1195.8],[1910.8,-45.8],[1433.7,532.3],[1568.4,343.8],[1653.2,-1478.6],[1681.6,-1481.5],[1548.9,-1708.5],[1558.6,-1835.5],[1531.1,-1853.1],[3266.2,-1740.6],[3200.3,-1665.1],[3431.7,-1552.4],[3463.9,-1589.3],[1325.0,1498.3],[1343.4,1004.8],[-1776.5,3097.8],[-1801.6,3120.4],[-1464.8,3815.3],[-1489.7,3826.6],[-1132.8,4031.9],[-1135.0,4002.0],[-2376.7,1398.0],[-2059.3,2601.7],[-2047.8,2640.4],[-1711.7,3292.2],[444.4,3136.0],[-4445.0,3583.1],[-4840.6,2624.4],[-6575.9,3510.1],[-6850.0,3783.4],[-6856.9,3834.2],[-4972.7,3803.1],[-4989.8,3780.2],[-6867.3,3070.9],[-6893.0,3050.3],[-7523.2,4509.6],[-7549.0,4490.5],[-6930.9,5699.6],[-6922.7,5726.9],[-6128.3,5178.0],[-6106.3,5199.2],[-6774.3,5637.6],[-6759.7,5662.2],[-7356.7,5870.0],[-7346.5,5894.6],[-7133.4,5781.5],[-7124.2,5807.3],[-2519.7,1062.4],[-3788.0,3111.5],[-9293.4,5529.7],[1554.5,303.2],[1254.6,76.0],[1253.2,110.6],[944.5,122.4],[656.0,119.9],[87.1,327.2],[-7380.7,5863.3],[-7578.7,5579.7],[-7964.2,5198.8],[-4420.1,3539.7],[-3754.9,2673.2],[-3786.0,2694.2],[-3216.8,2086.1],[-3572.1,2216.9],[-5028.9,2295.3],[-3958.9,1913.2],[-3499.0,1750.5],[-2363.2,1339.9],[-5285.4,2393.8],[-6163.1,3056.5],[-6079.2,3089.8],[7892.7,-7776.3],[4620.2,-5187.2],[4574.8,-3961.3],[5329.7,-4859.3],[5357.2,-4927.4],[5336.5,-4946.6],[5242.3,-4899.8],[5226.3,-4827.3],[5254.7,-4808.9],[4173.8,-3711.7],[4217.4,-3702.9],[5420.3,-4999.8],[5717.6,-5649.8],[5602.0,-5369.4],[5550.8,-5184.9],[5488.6,-5145.4],[7168.2,-6902.3],[7213.1,-6932.7],[7460.3,-6403.6],[6400.4,-6176.0],[6388.3,-6157.3],[6312.4,-6264.2],[6296.3,-6238.1],[6399.5,-6216.8],[6403.8,-6245.2],[6260.1,-6169.3],[6284.7,-6145.8],[6095.2,-6076.6],[6108.8,-6046.6],[-1737.7,908.8],[-1453.7,561.2],[6974.5,-7252.1],[-4366.6,2041.9],[-4333.3,2061.9],[-4589.5,2150.7],[-4583.2,2121.9],[-3373.9,2137.2],[4624.3,-5886.8],[4679.7,-5892.4],[4666.3,-5880.5],[5951.1,-6490.3],[5965.0,-6501.1],[6423.3,-6736.8],[6437.4,-6747.6],[7106.4,-7177.8],[7118.9,-7189.9],[4148.9,-5135.2],[4152.0,-5153.2],[4199.5,-3666.1],[4195.8,-3683.2],[7324.4,-4407.7],[6452.3,-4514.7],[5706.3,-4703.4],[6112.5,-4626.4],[6551.4,-4531.4],[6803.2,-4480.9],[7321.7,-4440.6],[7889.8,-4574.3],[8096.6,-4591.4],[5062.6,-4641.0],[5106.2,-4645.2],[222.5,4394.3],[6590.7,-4402.0],[-6561.3,5582.7],[-7564.0,5554.7],[-3845.9,3272.2],[-3765.9,2283.4],[-3072.1,2024.8],[-2683.1,1851.6],[-2505.9,1818.7],[-1529.4,1026.6],[-379.5,598.6],[182.1,395.3],[-2189.5,1259.9],[-7083.1,4018.3],[-254.8,31.8],[-128.9,177.4],[-488.7,306.2],[-7985.5,4933.5],[-7968.8,4952.1],[-4104.3,3433.4],[-3840.5,3330.6],[-2440.0,1350.8],[-2422.8,1331.6],[-458.0,522.0],[-313.5,471.6],[-7711.0,6086.2],[-7443.9,5898.6],[-7397.6,5917.3],[-7873.0,6310.9],[-7905.1,6306.0],[-7745.7,6080.6],[-751.8,4193.1],[-746.2,4176.4],[-2323.6,1614.0],[-2301.7,1606.7],[-2261.7,1811.8],[-2284.9,2247.4],[-2256.8,2226.7],[-2201.9,2509.6],[-1734.9,3300.3],[-8314.3,4810.9],[-10081.2,6276.9],[-10036.0,6280.0],[-9874.0,6069.8],[-9842.9,6082.8],[-9304.0,5489.2],[-9080.1,5258.8],[-9042.0,5276.7],[-8783.1,4961.1],[-8784.9,5019.5],[-8255.8,4916.6],[736.5,1643.5],[240.1,387.5],[303.0,560.4],[393.9,734.9],[748.0,1616.3],[352.2,1942.0],[905.8,2344.5],[1154.5,2207.8],[1493.7,1879.9],[7866.8,-7826.7],[667.0,3064.3],[651.6,3049.6],[634.6,2788.8],[633.5,3091.7],[-3786.8,2278.1],[421.9,2094.0],[881.4,2367.8],[-1362.0,2841.1],[-1328.1,2832.5],[1721.2,-2400.4],[-2589.7,2977.8],[-3236.3,3139.4],[3079.1,-1156.8],[3071.5,-1169.7]];
const crossings=[[1574.1,298.6],[3059.7,-596.4],[1567.9,355.8],[-3212.8,1048.5],[-3267.8,1069.2],[-3261.3,1084.3],[-3210.1,1063.5],[4130.1,-5116.4],[5791.1,-5764.4],[5778.4,-5769.7],[5760.5,-5691.1],[5748.0,-5696.5],[6350.2,-6733.2],[6358.6,-6736.0],[6384.0,-6691.8],[7022.4,-7205.6],[6339.1,-6211.8],[6336.8,-6200.5],[6343.6,-6189.9],[6363.3,-6188.9],[6372.6,-6197.0],[6375.9,-6208.4],[6369.9,-6218.1],[6349.2,-6219.3],[6882.7,-6377.9],[6882.4,-6391.2],[7207.1,-6931.3],[7198.8,-6925.0],[7183.5,-6913.5],[7173.3,-6905.5],[5581.2,-5302.1],[5593.6,-5297.0],[5594.5,-5269.1],[5599.6,-5280.9],[5576.7,-5255.8],[5564.4,-5260.9],[5562.8,-5282.8],[5567.3,-5294.6],[6136.4,-5179.4],[6132.0,-5192.2],[6331.5,-6209.1],[6379.1,-6203.4],[5939.3,-6463.9],[6382.9,-6691.3],[6375.2,-6687.2],[6129.7,-6432.6],[6994.9,-7175.0],[4163.8,-5170.2],[4176.9,-5165.8],[4136.8,-5115.2],[6878.2,-4461.4],[6391.9,-2223.0],[5548.7,-2115.4],[5946.0,-2279.5],[91.3,4278.7],[6711.2,-3445.8],[6723.2,-3443.4],[6727.3,-3465.7],[6715.3,-3468.0],[6709.0,-3462.8],[-1943.5,3130.2],[-1795.4,3115.5],[-2014.9,3146.0],[-1712.0,3328.2],[1598.9,1019.4],[1602.6,1017.3],[1521.6,950.2],[6407.3,-4534.0],[6410.6,-4548.5],[6411.5,-4552.1],[6875.2,-4444.1],[1974.3,-20.9],[2013.6,-30.2],[2039.6,-53.3],[2119.5,-106.9],[2068.4,-93.8],[1891.9,-75.3],[2045.0,-58.4],[1952.5,-77.2],[1932.6,-127.2],[2084.6,-94.9],[1283.0,-722.9],[522.9,-2616.9],[317.8,-1618.3],[-524.1,1011.0],[-506.9,1025.8],[-522.8,1015.7],[-517.2,998.7],[206.6,-548.0],[105.8,-429.7],[164.0,-450.3],[186.9,-541.4],[1588.5,317.5],[1577.2,325.2],[1570.5,335.8],[-1321.9,2873.3],[-1341.8,2869.1],[-1342.5,2893.2],[-943.7,2688.6],[-936.4,2685.5],[-765.5,312.0],[-448.1,295.5],[-462.1,290.6],[-454.0,277.8],[-438.6,282.2],[-518.2,133.7],[-495.7,125.7],[-514.0,113.7],[49.5,-69.9],[367.0,-183.8],[438.6,-372.2],[456.6,-367.0],[448.2,-389.2],[500.4,-244.8],[-208.9,22.8],[-219.2,35.2],[-233.7,31.7],[-225.3,18.4],[77.3,-79.9],[281.8,-316.0],[298.1,-334.7],[317.2,-328.7],[305.7,-313.3],[341.5,-174.7],[356.4,-172.0],[350.0,-189.7],[216.5,371.7],[-69.7,474.3],[-53.9,468.7],[-375.3,496.4],[-363.9,504.0],[-357.7,577.6],[-343.8,583.0],[396.2,-17.3],[-94.3,407.3],[-149.6,178.5],[232.7,365.9],[229.4,377.2],[-56.7,483.5],[-381.6,510.3],[-366.3,496.5],[-340.9,571.6],[-98.5,395.6],[-89.0,394.2],[-77.0,401.1],[422.3,-26.7],[412.9,-14.1],[446.6,127.1],[456.0,106.2],[-168.1,175.9],[-176.8,188.3],[-162.6,191.3],[199.0,293.0],[193.6,304.0],[209.8,298.4],[208.4,287.5],[188.9,219.5],[108.6,85.9],[125.0,89.3],[-1001.5,311.3],[-985.7,316.5],[-1359.3,446.3],[-807.0,237.3],[-782.4,228.5],[-797.1,225.0],[-791.4,240.6],[-727.5,385.8],[-750.1,394.0],[-733.7,399.7],[-1353.0,463.7],[-1347.6,478.6]];

;
// The map, the response board and street navigation use the same four anchors.
let issueView = false
function updateIssues() {
  const ready = g.started && !g.done
  const heading = g.done ? 'Your results' : ready ? 'City budget' : 'Elections'
  const action = g.done ? 'Review' : ready ? 'Open' : 'Play'
  const summary = ready
    ? safeCount(g) + '/4 ' + tr('stable') + ' · ' + shares(g)[0] + '% ' + tr('of votes')
    : g.done
      ? tr('Election night')
      : 'Puerto Ordaz'
  const focus = ready ? nextCityPlan(g)?.target : !g.done ? weakest(g) : null
  const html = `${portrait(ready ? 1 : 0)}<span><small>${summary}</small>${tr(heading)}</span><b>${tr(action)}</b>`
  $('issueDesk').innerHTML = html
  $('mapPins').innerHTML = cityCases
    .map(({ place }, i) => {
      const hot = focus === i,
        ok = g.s[i] >= safetyLine
      return `<button class="issuePin ${hot ? 'urgent' : ''}" ${hot ? 'aria-current="step"' : ''} onclick="issue(${i})" aria-label="${place} · ${tr(sectors[i])} ${g.s[i]}%"><span>${icon(sectorIcons[i], 24)}<b class="${ok ? 'good' : ''}">${ok ? '✓' : hot ? '★' : '!'}</b></span><strong>${tr(sectors[i])} ${g.s[i]}%</strong></button>`
    })
    .join('')
}
function issue(i) {
  if (g.done) return results()
  budgetTab = i
  if (!g.started) return mandateIntro()
  showDecision(i)
}
function visitIssue(i) {
  popup.close()
  if (!full) showMap(true)
  pin(issueSites[i])
}
// Use the long screen axis for the route from Unare to Los Olivos.
// Fit the four ground anchors through the real perspective projection.
// Only this explicit overview can zoom further out on a narrow phone.
let issueScale = Infinity
function issueBearing() {
  return inFlight() && innerHeight > innerWidth * 1.18 ? -1.39 : 0
}
function fitIssues() {
  const top = Math.min(innerHeight * 0.29, innerWidth < 690 ? 165 : 125),
    bottom = Math.min(innerHeight * 0.24, innerHeight < 540 ? 75 : 130)
  const pad = innerWidth < 690 ? 51 : 104
  const points = issueSites.map((i) => sites[i].slice(1, 3))
  azimuth = issueBearing()
  inclination = 34
  const c = cos(azimuth),
    s = sin(azimuth)
  const [l, t, r, b] = bounds(points.flatMap(([x, z]) => [x * c - z * s, x * s + z * c]))
  const side = (l + r) / 2,
    depth = (t + b) / 2
  centerX = side * c + depth * s
  centerZ = depth * c - side * s
  let low = 0.01,
    high = 1.5
  for (let step = 0; step < 14; step++) {
    zoomLevel = (low + high) / 2
    if (
      points.every(([x, z]) => {
        const [u, v] = projectMap(x, z)
        return u >= pad && u <= innerWidth - pad && v >= top && v <= innerHeight - bottom
      })
    )
      low = zoomLevel
    else high = zoomLevel
  }
  zoomLevel = issueScale = low
}
function showIssues() {
  if (!full) showMap(true)
  closeSearch()
  issueView = true
  $('mapDetail').hidden = true
  $('issueDesk').hidden = false
  fitIssues()
  refreshMap()
}
