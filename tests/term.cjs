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
vm.runInContext(script + '\n;(' + testClock.toString() + ')()', browser)

function testClock() {
  assert.equal(swipeChoice(-80, 5), 0)
  assert.equal(swipeChoice(12, -100), 1)
  assert.equal(swipeChoice(88, 2), 2)
  for (const d of [
    [32, 20],
    [0, 85],
    [66, -66],
  ])
    assert.equal(swipeChoice(...d), -1)
  const commits = []
  const buttons = [0, 1, 2].map((i) => ({
    classList: { toggle() {} },
    click() {
      commits.push(i)
    },
  }))
  const card = { isConnected: true, querySelectorAll: () => buttons, setPointerCapture() {} }
  attachSwipe(card)
  const pointer = { pointerId: 12, isPrimary: true, button: 0, clientX: 100, clientY: 100 }
  for (const [x, y, cancel] of [
    [72, 120],
    [17, 102],
    [98, 10],
    [208, 100],
    [205, 108, true],
  ]) {
    card.onpointerdown(pointer)
    const end = { ...pointer, clientX: x, clientY: y }
    card.onpointermove(end)
    if (cancel) card.onpointercancel()
    card.onpointerup(end)
    card.onpointerup(end)
  }
  assert.deepEqual(commits, [0, 1, 2])
  const now = 987654321
  const s = initial()
  assert.equal(settleDeadline(s, now), false)
  beginMandate(s, now)
  beginMandate(s, now + 20000)
  assert.equal(clockText(secondsLeft(s, now)), '5:00')
  assert.equal(secondsLeft(s, now + 299999), 1)
  assert.equal(settleDeadline(s, now + 299999), false)
  const resumed = JSON.parse(JSON.stringify(s))
  assert(settleDeadline(resumed, now + 300000))
  assert.equal(resumed.missed, 16)
  assert(resumed.done && !wins(resumed))
  assert.equal(resumed.log.filter((e) => e.name === 'Missed vote').length, 16)
  const log = resumed.log.length
  assert(!settleDeadline(resumed, now + 400000))
  assert.equal(resumed.log.length, log)
  decide(s, 0)
  assert(settleDeadline(s, now + 300000))
  assert.equal(s.missed, 15)
  assert.equal(s.log.filter((e) => e.name === stories[0][4][0]).length, 1)
  for (const healthy of [false, true])
    for (const success of [false, true]) {
      const g = initial()
      g.s = [healthy ? 45 : 44, 60, 60, 60, 60, success ? 90 : 10]
      initPol(g).reach = success ? 80 : 0
      const original = JSON.stringify(g)
      const rows = evaluateMandate(g)
      assert.equal(rows.length, 4)
      assert.equal(rows[0].stable, healthy)
      assert.equal(rows[0].reelected, success)
      assert.equal(wins(g), healthy && success)
      assert.equal(original, JSON.stringify(g))
      for (const { votes } of rows)
        assert.equal(
          votes.reduce((a, b) => a + b),
          100
        )
    }
  console.log(
    'Five-minute deadline, restored saves, partial votes and four distinct outcomes verified.'
  )
}

// Test exactly the functions packaged into the worker against the server,
// including an audit, a strike, an outage and the unmodified election.
const input = {
  s: [53, 49, 46, 51, 48, 81],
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
