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
  'neighbourhoods',
  'villa-roads',
  'villa-latina',
  'residential-roads',
  'streets',
  'streetscape-data',
  'streetside-data',
  'streetside',
  'streetscape',
  'grounds-data',
  'grounds',
  'loyola',
  'italo',
  'navidad',
  'villa-plaza',
  'plaza-art',
  'recreation',
  'campuses',
  'parking',
  'facilities',
]
  .map((file) => fs.readFileSync('game/' + file + '.js', 'utf8'))
  .join('\n')
vm.runInNewContext(src + '\n(' + tests.toString() + ')()', { console, assert })
function tests() {
  const outcomes = new Set()
  let count = 0,
    edges = 0
  for (let stage = 0; stage < challenges.length; stage++) {
    let reachable = false
    for (let mask = 0; mask < 3 ** 4; mask++)
      for (let campaign = -1; campaign < 3; campaign++)
        for (let visited of [false, true]) {
          const state = initial(stage)
          state.plans = state.plans.map((_, i) => (Math.floor(mask / 3 ** i) % 3) - 1)
          Object.assign(state, { campaign, visited, started: true })
          tally(state)
          if (state.money < 0) continue
          count++
          assert.equal(
            shares(state).reduce((a, b) => a + b),
            100
          )
          const forecast = evaluateMandate(ballot(state))[0]
          assert.equal(forecast.stable, stableCity(state))
          assert.equal(forecast.reelected, elected(state))
          outcomes.add([forecast.stable, forecast.reelected].join('/'))
          if (!visited && campaign !== 2 && wins(state)) reachable = true
          const snapshot = JSON.stringify(state)
          for (let category = 0; category <= 5; category++)
            for (let index = -1; index <= 2; index++) {
              const preview = previewPlan(state, category, index)
              const copy = JSON.parse(snapshot)
              const ok = commitPlan(copy, category, index)
              assert.equal(ok, !!preview?.affordable)
              if (!ok) {
                assert.equal(JSON.stringify(copy), snapshot)
                continue
              }
              edges++
              assert(copy.money >= 0)
              assert.equal(copy.money, state.money - preview.price)
              assert.deepEqual(
                copy.s,
                state.s.map((v, i) => v + preview.change[i])
              )
              assert.equal(shares(copy)[0], shares(state)[0] + preview.shift)
              assert.equal(copy.pol.risk, state.pol.risk + preview.risk)
              assert.equal(copy.log.length, 1)
              assert(!commitPlan(copy, category, index), 'No repeat charges')
              assert.equal(
                JSON.stringify(restoreMandate(JSON.parse(JSON.stringify(copy)))),
                JSON.stringify(copy)
              )
            }
          assert.equal(JSON.stringify(state), snapshot, 'Preview must never spend money')
        }
    assert(reachable, 'Every challenge must be winnable from the map without contractor money')
  }
  assert.equal(outcomes.size, 4)
  console.log(
    'Verified',
    count,
    'affordable budgets and',
    edges,
    'possible changes across three terms.'
  )
  issueSites.forEach((i) => assert(inPlayArea(...sites[i].slice(1, 3))))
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
