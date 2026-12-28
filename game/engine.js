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
