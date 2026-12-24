// Run with node tests/simulation.cjs, no browser or external dependencies needed.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict')
const src = [
  'campaign',
  'engine',
  'scenario',
  'politics',
  'map',
  'infill',
  'district-data',
  'district',
  'outskirts',
  'rooflines',
  'streets',
  'streetscape-data',
  'streetscape',
  'grounds-data',
  'grounds',
  'loyola',
  'italo',
  'navidad',
  'recreation',
  'parking',
  'facilities',
]
  .map((file) => fs.readFileSync('game/' + file + '.js', 'utf8'))
  .join('\n')
vm.runInNewContext(src + '\n(' + tests.toString() + ')()', { console, assert })
function tests() {
  let seed = 27,
    winCount = 0,
    audits = 0
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let run = 0; run < 5000; run++) {
    const state = initial()
    for (let q = 0; q < 16; q++) {
      assert.equal(state.q, q)
      let p = initPol(state)
      if (incident(state) === 'audit') audits++
      if (run === 0) respond(state, incident(state) === 'deal' ? 1 : 0)
      if (run > 1) {
        if (random() < 0.68) respond(state, Math.floor(random() * 3))
        if (random() < 0.35) invest(state, Math.floor(random() * 5))
      }
      const available = options(state)
        .map((x, j) => j)
        .filter((i) => options(state)[i][1] <= state.money)
      assert(available.length > 0)
      let i =
        run === 0
          ? available[0]
          : run === 1
            ? available.at(-1)
            : available[Math.floor(random() * available.length)]
      assert(decide(state, i))
      assert(!decide(state, i))
      assert(!respond(state, 0))
      assert(!invest(state, 0))
      advance(state)
      assert(state.money >= 0)
      assert(state.s.every((v) => Number.isInteger(v) && v >= 0 && v <= 100))
      assert(shares(state).reduce((v, j) => v + j) === 100)
    }
    assert(state.done)
    if (run === 0) assert(wins(state), 'Targeted play must be winnable')
    if (run === 1) assert(!wins(state))
    if (wins(state)) winCount++
  }
  assert(audits > 0)
  console.log('Simulated 5000 elections. Wins:', winCount, 'Audit events:', audits)
  for (let [n, x, z] of sites) {
    let r = roadAt(x, z, near(x, z, 900)[0], 5.4)
    assert(Number.isFinite(r.d) && !blocked(r.x, r.z, 1), n)
  }
  assert(!blocked(player.x, player.z))
  assert(!blocked(car.x, car.z))
  assert.equal(roadAt(player.x, player.z).name, 'Calle Cuchivero')
  assert(city.roads.length > 9000 && city.blocks.length > 20000)
  console.log('Checked the spawn and all', sites.length, 'travel destinations.')
}
