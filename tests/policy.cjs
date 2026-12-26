const assert = require('node:assert/strict')
const { gameServer } = require('../tools/server.cjs')
const { advise } = require('../tools/advisor.cjs')
const fs = require('node:fs')
const { policyStart, policyMonth, policyForecast } = require('node:vm').runInNewContext(
  fs.readFileSync('game/policy.js', 'utf8') + '\n;({policyStart,policyMonth,policyForecast})'
)
const city = policyStart()
const base = policyForecast(city)
function choose(i, v) {
  const s = policyStart()
  s.choices[i] = v
  return policyForecast(s)
}
assert(choose(0, 2).net > base.net && choose(0, 2).next[3] < base.next[3])
assert(choose(0, 0).net < base.net && choose(0, 0).next[3] > base.next[3])
assert(choose(1, 2).next[0] > base.next[0] && choose(1, 2).net === base.net - 3)
assert(choose(2, 2).next[1] > base.next[1] && choose(2, 2).net === base.net - 2)
assert(choose(3, 1).net === base.net + 3 && choose(3, 1).next[2] < base.next[2])
assert(choose(4, 1).net === base.net + 6 && choose(4, 1).next[2] < base.next[2])
for (let tax = 0; tax < 3; tax++)
  for (let h = 0; h < 3; h++)
    for (let b = 0; b < 3; b++)
      for (let bet = 0; bet < 2; bet++)
        for (let crime = 0; crime < 2; crime++) {
          const s = policyStart()
          s.choices = [tax, h, b, bet, crime]
          for (let i = 0; i < 20; i++) {
            const f = policyForecast(s),
              cash = s.cash
            policyMonth(s)
            assert.deepEqual(s.scores, f.next)
            assert.equal(s.cash, cash + f.net)
            assert(s.scores.every((n) => n >= 0 && n <= 100))
          }
          assert(!s.won)
        }
const s = policyStart()
for (let i = 0; i < 20; i++) {
  s.choices = [i < 10 ? 2 : 1, 2, 2, 0, 0]
  policyMonth(s)
}
assert(s.won)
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
    const snapshot = { ...city, lang: 'es', next: base.next, net: base.net, name: 'private' }
    assert.equal((await call(snapshot, 'https://example.com')).status, 403)
    assert.equal((await call({ ...snapshot, choices: [7] })).status, 422)
    assert.equal((await (await call(snapshot)).json()).text, 'respuesta simulada')
    console.log(
      '108 policy combinations, balanced term, forecasts, local advisor request and mocked response verified.'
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
