const assert = require('node:assert/strict')
const { gameServer } = require('../tools/server.cjs')
const { advise } = require('../tools/advisor.cjs')
const fs = require('node:fs')
const { policyStart, policyMonth, policyForecast } = require('node:vm').runInNewContext(
  fs.readFileSync('game/policy.js', 'utf8') + '\n;({policyStart,policyMonth,policyForecast})'
)
const city = policyStart(),
  base = policyForecast(city)
function forecast(settings) {
  return policyForecast({ ...city, settings: { ...city.settings, ...settings } })
}
for (const [key, metric, positive] of [
  ['health', 'life', true],
  ['education', 'literacy', true],
  ['police', 'robbery', false],
  ['fire', 'response', false],
  ['transit', 'commute', false],
  ['roads', 'roads', true],
  ['water', 'water', true],
  ['power', 'blackouts', false],
  ['fuel', 'fuel', true],
  ['crime', 'murder', true],
  ['tax', 'approval', false],
  ['border', 'demand', true],
]) {
  const test = forecast({
    [key]:
      key === 'tax'
        ? 20
        : key === 'border'
          ? 1
          : ['water', 'power', 'fuel', 'crime'].includes(key)
            ? 100
            : 10,
  })
  assert(
    positive ? test.next[metric] > base.next[metric] : test.next[metric] < base.next[metric],
    key
  )
  if (!['tax', 'border', 'crime'].includes(key)) assert(test.net < base.net, key)
}
assert(forecast({ fuel: 100 }).next.commute > base.next.commute)
assert(forecast({ bets: 1 }).next.robbery > base.next.robbery)
assert(forecast({ crime: 100 }).net > base.net)
assert(forecast({ border: 1 }).next.tourists > base.next.tourists)
assert(
  forecast({ border: 1, police: 10 }).next.demand > forecast({ border: 1, police: 0 }).next.demand
)
assert.equal(base.next.demand, 0)
assert(forecast({ tax: 20 }).net > base.net)
assert.equal(forecast({ health: 0 }).next.approval < base.next.approval, true)
const city2 = policyStart()
Object.assign(city2.settings, {
  health: 4,
  education: 5,
  police: 8,
  transit: 9,
  tax: 11,
  roads: 5,
  power: 90,
  border: 1,
  bets: 1,
})
for (let i = 0; i < 18; i++) policyMonth(city2)
assert(!city2.won, 'The former three-star budget must not win')
for (const [bets, border, tax, power, water, education, transit] of [
  [0, 0, 13, 85, 90, 5, 8],
  [0, 1, 13, 85, 85, 6, 9],
  [1, 0, 11, 85, 75, 3, 9],
  [1, 1, 12, 90, 90, 6, 9],
]) {
  const election = policyStart()
  Object.assign(election.settings, {
    bets,
    border,
    tax,
    power,
    water,
    education,
    transit,
    fire: 7,
    police: 8,
  })
  for (let i = 0; i < 20 && !election.won; i++) policyMonth(election)
  assert(election.won)
}
const neglected = policyStart()
Object.assign(neglected, { medals: 7, suspended: 7, slips: [2, 2, 2, 0, 0, 0], streak: 2 })
neglected.metrics.approval = 90
neglected.petition = 3
policyMonth(neglected)
assert(!neglected.won && neglected.streak === 0)

// A forced tax cut must not convert a loss into an election win.
const deficit = policyStart()
Object.assign(deficit, { medals: 63, cash: 300, streak: 2 })
deficit.metrics.approval = 100
deficit.settings.tax = 4
deficit.settings.police = 10
policyMonth(deficit)
assert(!deficit.balanced && !deficit.won && deficit.streak === 0)
const power = policyStart()
power.settings.power = 100
policyMonth(power)
assert.equal(power.medals, 1)
power.settings.power = 0
policyMonth(power)
assert.equal(power.slips[0], 1)
assert.equal(power.suspended, 0)
policyMonth(power)
assert.equal(power.suspended, 1)
assert.equal(power.medals, 1)
power.settings.power = 100
for (let j = 0; j < 4; j++) policyMonth(power)
assert.equal(power.suspended, 0)
const quiz = require('node:vm').runInNewContext(
  fs.readFileSync('game/bachillerato.js', 'utf8') + ';schoolQuiz'
)
for (let i = 0; i < 100; i++) {
  const { questions } = quiz()
  assert.equal(new Set(questions.map((q) => q.text)).size, 10)
  for (const q of questions) {
    assert.equal(new Set(q.options).size, 3)
    assert(q.options.includes(q.answer) && q.why)
  }
}
let seed = 43
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
for (let n = 0; n < 1000; n++) {
  const s = policyStart()
  for (const k in s.settings)
    s.settings[k] =
      k === 'tax'
        ? 4 + Math.floor(rand() * 17)
        : ['border', 'bets'].includes(k)
          ? Number(rand() > 0.5)
          : ['power', 'water', 'fuel', 'crime'].includes(k)
            ? 5 * Math.floor(rand() * 21)
            : Math.floor(rand() * 11)
  for (let j = 0; j < 24; j++) {
    const f = policyForecast(s)
    policyMonth(s)
    assert.deepEqual(s.metrics, f.next)
    assert.equal(s.cash, f.balance)
    assert(Object.values(s.metrics).every((x) => Number.isFinite(x) && x >= 0))
    assert(s.metrics.approval <= 100 && s.metrics.literacy <= 100 && s.metrics.economy <= 100)
  }
}
async function test() {
  const server = gameServer('', (input) =>
    advise(input, async (url, opts) => {
      assert.equal(url, 'http://127.0.0.1:11434/api/chat')
      const payload = JSON.parse(opts.body)
      assert.equal(payload.stream, false)
      assert(!opts.body.includes('private'))
      return { ok: true, json: async () => ({ message: { content: 'respuesta simulada' } }) }
    })
  )
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  try {
    const origin = 'http://127.0.0.1:' + server.address().port
    const call = (input, from = origin) =>
      fetch(origin + '/api/advisor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: from },
        body: JSON.stringify(input),
      })
    const snapshot = {
      ...city,
      scores: city.metrics,
      lang: 'es',
      next: base.next,
      net: base.net,
      name: 'private',
    }
    assert.equal((await call(snapshot, 'https://example.com')).status, 403)
    assert.equal((await call({ ...snapshot, settings: { police: 90 } })).status, 422)
    assert.equal((await (await call(snapshot)).json()).text, 'respuesta simulada')
    console.log(
      '1,000 two-year city simulations, balanced term, forecasts, local advisor request and mocked response verified.'
    )
  } finally {
    server.close()
    server.closeAllConnections()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
