const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const { evaluateMandate } = require('../game/scenario.js')
const { gameServer } = require('../tools/server.cjs')
const script = ['campaign', 'engine', 'scenario', 'politics', 'term', 'feed']
  .map((f) => fs.readFileSync('game/' + f + '.js', 'utf8'))
  .join('\n')
const events = { addEventListener() {} }
const browser = vm.createContext({
  popup: { ...events, open: true },
  document: events,
  hyp: Math.hypot,
  assert,
  console,
})
vm.runInContext(script + '\n;(' + testTerm.toString() + ')()', browser)

function testTerm() {
  const s = initial()
  assert(!finishMandate(s))
  assert(!commitPlan(s, 0, 0))
  beginMandate(s)
  assert(commitPlan(s, 0, 1))
  beginMandate(s)
  assert(commitPlan(s, 0, 0))
  assert.equal(s.money, 10)
  assert(commitPlan(s, 0, -1))
  assert.equal(s.money, 12)
  assert(commitPlan(s, 3, 0))
  const resumed = restoreMandate(JSON.parse(JSON.stringify(s)))
  assert(resumed.started && !resumed.done)
  assert(!('deadline' in resumed))
  const broken = JSON.parse(JSON.stringify(s))
  broken.log[0].change[0] = 'invalid'
  assert.deepEqual(restoreMandate(broken), initial())
  // v0.34 stored real-time deadlines. Return automatic losses to play and
  // retain plans, awards, votes and cash, including after an offline break.
  const legacy = ({ deadline, done, expired }) => {
    const raw = JSON.parse(JSON.stringify(s))
    delete raw.started
    return restoreMandate({ ...raw, deadline, done, expired })
  }
  const past = legacy({ deadline: 1, done: false, expired: false })
  assert.deepEqual(past, resumed)
  const timedOut = legacy({ deadline: 1, done: true, expired: true })
  assert.deepEqual(timedOut, resumed)
  assert(commitPlan(timedOut, 1, 1))
  assert.equal(timedOut.money, 6)
  const final = ballot(resumed)
  assert(finishMandate(resumed))
  assert(resumed.done && !wins(resumed))
  assert.equal(resumed.log.length, 4)
  assert.equal(resumed.money, 10)
  assert.deepEqual(ballot(resumed), final)
  assert(!finishMandate(resumed))
  assert(!commitPlan(resumed, 1, 1))
  const voted = legacy({ deadline: 1, done: true, expired: false })
  assert.deepEqual(voted, resumed)
  assert(!commitPlan(voted, 1, 1))
  for (const healthy of [false, true])
    for (const success of [false, true]) {
      const state = initial()
      state.s = [healthy ? 50 : 49, 60, 60, 60]
      state.support = success ? 90 : 10
      state.pol.reach = success ? 80 : 0
      const original = JSON.stringify(state)
      const rows = evaluateMandate(ballot(state))
      assert.equal(rows.length, 4)
      assert.equal(rows[0].stable, healthy)
      assert.equal(rows[0].reelected, success)
      assert.equal(wins(state), healthy && success)
      assert.equal(original, JSON.stringify(state))
      for (const { votes } of rows)
        assert.equal(
          votes.reduce((a, b) => a + b),
          100
        )
    }
  console.log(
    'Untimed plans, legacy timeout recovery, explicit votes, refunds and four outcomes verified.'
  )
}

// Every reachable election budget, including both optional mission rewards.
// A suggestion is a preview. Following it must always be affordable, even
// when the balance is zero, and eventually stop rather than cycle.
vm.runInContext('(' + testPlanHints.toString() + ')()', browser)
function testPlanHints() {
  const unopened = initial()
  assert.equal(nextCityPlan(unopened), null)
  beginMandate(unopened)
  finishMandate(unopened)
  assert.equal(nextCityPlan(unopened), null)
  let checked = 0,
    empty = 0,
    longest = 0
  for (let stage = 0; stage < challenges.length; stage++) {
    for (let flags = 0; flags < 8; flags++) {
      const start = {
        ...initial(stage),
        started: true,
        visited: Boolean(flags & 1),
        uyapar: Boolean(flags & 2),
        feria: Boolean(flags & 4),
      }
      for (let campaign = -1; campaign < campaignPlans.length; campaign++) {
        for (let mask = 0; mask < 3 ** sectors.length; mask++) {
          const plans = start.plans.map((_, i) => (Math.floor(mask / 3 ** i) % 3) - 1)
          const city = tally({ ...start, campaign, plans })
          if (city.money < 0) continue
          checked++
          const before = JSON.stringify(city)
          const hint = nextCityPlan(city)
          assert.equal(JSON.stringify(city), before)
          if (wins(city)) {
            assert.equal(hint, null)
            continue
          }
          const { target, preview } = hint
          if (stableCity(city)) assert.equal(target, 4)
          else {
            assert(city.s[target] < safetyLine)
            assert(preview.change[target] > 0 || preview.price < 0)
            if (city.money === 0) {
              empty++
              assert(preview.price < 0)
            }
          }
          let step = hint,
            count = 0
          while (step) {
            assert(++count <= 6, 'At most four plans, one campaign and one visit')
            assert(step.preview.affordable)
            assert(
              !(step.category === 4 && step.index === 2),
              'Never suggest taking the contractor’s money'
            )
            assert(commitPlan(city, step.category, step.index))
            assert.equal(city.money, step.preview.next.money)
            assert.deepEqual(city.s, step.preview.next.s)
            step = nextCityPlan(city)
          }
          assert(wins(city))
          longest = Math.max(longest, count)
        }
      }
    }
  }
  assert(empty > 0)
  console.log(
    checked,
    'budgets including',
    empty,
    'zero-balance repairs reached both goals in at most',
    longest,
    'actions.'
  )
}

// Test exactly the functions packaged into the worker against the server,
// including an audit, a strike, an outage and the unmodified election.
const input = {
  s: [53, 55, 52, 51, 54, 81],
  built: [0, 1, 0, 1, 1],
  pol: { reach: 32, risk: 30, mariela: 1, rafael: 3 },
}
const expected = evaluateMandate(input)
const worker = vm.runInContext('[electionVotes,evaluateMandate].join("\\n")', browser)
const result = vm.runInNewContext(worker + '\nevaluateMandate(input)', { input })
assert.deepEqual(JSON.parse(JSON.stringify(result)), expected)
assert.equal(result[0].stable, true)
assert.equal(result[1].stable, false)
assert.equal(result[2].stable, false)
assert(result[3].votes[0] < result[0].votes[0])

async function request(body, type = 'application/json') {
  const server = gameServer('')
  const req = {
    method: 'POST',
    url: '/api/scenarios',
    headers: { 'content-type': type },
    async *[Symbol.asyncIterator]() {
      yield Buffer.from(body)
    },
  }
  try {
    return await new Promise((resolve) => {
      const res = {
        setHeader() {},
        writeHead(status) {
          this.status = status
        },
        end(payload) {
          resolve([this.status, payload])
        },
      }
      server.emit('request', req, res)
    })
  } finally {
    server.close()
  }
}
async function verify() {
  const [status, body] = await request(JSON.stringify(input))
  assert.equal(status, 200)
  assert.deepEqual(JSON.parse(body), expected)
  for (const [bad, code] of [
    ['{}', 422],
    ['{', 400],
    ['x'.repeat(2049), 413],
  ])
    assert.equal((await request(bad))[0], code)
  assert.equal((await request('{}', 'text/plain'))[0], 415)
  console.log('HTTP and worker scenario parity verified.')
}
verify().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
