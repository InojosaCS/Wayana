const assert = require('node:assert/strict')
const { gameServer } = require('../tools/server.cjs')
const { advise } = require('../tools/advisor.cjs')
const fs = require('node:fs')
const api =
  'policyStart,policyMonth,policyForecast,policyPath,districtOffer,loadGovernment,' +
  'recallMandate,cityEvents,neighbourMessage,petitions'
const world = { lang: 'es', localStorage: { getItem: () => storedCity } }
const game = require('node:vm').runInNewContext(
  ['policy', 'city-events'].map((f) => fs.readFileSync(`game/${f}.js`, 'utf8')).join('\n') +
    `\n;({${api}})`,
  world
)
const { policyStart, policyMonth, policyForecast, policyPath, districtOffer, loadGovernment } = game
let storedCity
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
// Three unpopular closes in a row bring the recall. One good month clears it,
// and the caretaker budget climbs back without help.
{
  const ruined = policyStart()
  Object.assign(ruined.settings, { tax: 20, crime: 100, health: 0, police: 0, power: 0, transit: 0 })
  const counts = []
  while ((ruined.unrest || 0) < 3 && counts.length < 24) {
    policyMonth(ruined)
    counts.push(ruined.unrest)
  }
  assert.deepEqual(counts.slice(-4), [0, 1, 2, 3])
  const stars = ruined.medals
  game.recallMandate(ruined)
  assert.equal(ruined.medals, stars, 'earned districts stay')
  assert.equal(ruined.unrest, 0)
  for (let i = 0; i < 12; i++) {
    policyMonth(ruined)
    assert(ruined.unrest === 0 && ruined.cash >= 0, 'month ' + i)
  }
  assert(ruined.metrics.approval > 50)
  const calm = policyStart()
  for (let i = 0; i < 24; i++) policyMonth(calm)
  assert.equal(calm.unrest, 0, 'leaving the opening budget alone is safe')
}
// Events and messages: complete in both languages, and only known metrics.
{
  const spanish = game.cityEvents()
  world.lang = 'en'
  const english = game.cityEvents()
  world.lang = 'es'
  const known = Object.keys(policyStart().metrics)
  assert(spanish.length >= 14)
  spanish.forEach(([title, story, ...options], i) => {
    assert(title !== english[i][0] && story !== english[i][1], title)
    assert.equal(options.length, 2)
    for (const [name, cash, metric, change, side, impact] of options) {
      assert(name && Number.isFinite(cash) && known.includes(metric) && change, name)
      if (side) assert(known.includes(side) && side !== metric && impact, name)
    }
  })
  const heard = new Set()
  for (let month = 1; month <= 24; month++) {
    const message = game.neighbourMessage({ ...policyStart(), month })
    assert(message.text && message.place === game.petitions[message.from][0])
    heard.add(message.text)
  }
  assert(heard.size >= 12, 'two years without hearing the same few lines')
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
// The first affordable proposal must agree with the real monthly close.
{
  const s = policyStart()
  const original = JSON.stringify(s)
  const offer = districtOffer(s, 0)
  assert.equal(JSON.stringify(s), original)
  assert.equal(offer.key, 'power')
  assert.equal(offer.amount, 70)
  assert.equal(offer.horizon, 3)
  assert(offer.reaches)
  s.settings.power = offer.amount
  assert.equal(districtOffer(s, 0), null, 'Already on track')
  assert.equal(policyForecast(s).net, offer.net)
  assert.equal(policyForecast(s).balance, offer.balance)
  for (let j = 0; j < offer.horizon; j++) policyMonth(s)
  assert.equal(s.metrics.blackouts, offer.metricValue)
  assert.equal(s.lastMedal, 0)
  const urgent = { ...policyStart(), medals: 1, slips: [1, 0, 0, 0, 0, 0] }
  assert.equal(districtOffer(urgent, 0).horizon, 1)
  const partial = districtOffer({ ...policyStart(), petition: 3, turns: 1 }, 3)
  assert(!partial.reaches && partial.horizon === 1 && partial.metricValue > 91.3)
  const lean = policyStart()
  lean.settings.tax = 4
  lean.cash = 16
  assert.equal(districtOffer(lean, 0), null, 'An early win would leave the city in debt')
}

// Twelve real closes match the full preview, including shifts in grants.
// Loaded city histories survive bad optional data and never mutate in a preview.
{
  const city = policyStart()
  const old = { ...city }
  delete old.readings
  storedCity = JSON.stringify(old)
  assert.equal(loadGovernment().readings.length, 0)
  const source = JSON.stringify(city)
  for (const [key, n] of Object.entries({
    power: 85,
    water: 100,
    transit: 8,
    tax: 4,
    bets: 1,
    border: 1,
    health: 0,
    education: 10,
    police: 9,
    fire: 8,
    roads: 6,
    crime: 40,
    fuel: 55,
  })) {
    const copied = JSON.parse(source)
    copied.settings[key] = n
    const path = policyPath(city, copied.settings)
    assert.equal(path.length, 13)
    for (const [month, row] of path.entries()) {
      if (month) policyMonth(copied)
      assert.equal(row.cash, copied.cash)
      for (const k of Object.keys(copied.metrics)) assert.equal(row[k], copied.metrics[k])
      assert.equal(copied.readings.length, Math.min(6, month))
      if (month) assert.equal(copied.readings.at(-1)[0], path[month - 1].blackouts)
    }
    assert.equal(JSON.stringify(city), source)
    storedCity = JSON.stringify(copied)
    assert.equal(JSON.stringify(loadGovernment()), storedCity)
    storedCity = JSON.stringify({ ...copied, readings: [['<svg>']] })
    assert.equal(loadGovernment().month, 13)
    assert.equal(loadGovernment().readings.length, 0)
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
