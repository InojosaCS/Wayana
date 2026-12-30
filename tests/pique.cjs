const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict')
const ctx = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (obj, k) => obj[k] || (() => {}) }
)
const nodes = {}
const node = (id) =>
  (nodes[id] ??= {
    hidden: true,
    children: [],
    querySelector: node,
    querySelectorAll: () => [],
    getContext: () => ctx,
  })
let raf,
  now = 10
const events = {}
const state = { started: true, done: false }
const globals = {
  $: node,
  document: { createElement: node },
  performance: { now: () => now },
  Date: { now: () => now },
  devicePixelRatio: 1,
  innerWidth: 1200,
  innerHeight: 720,
  lang: 'es',
  popup: { open: false },
  raceStartedAt: null,
  scene3d: { aerial: { release() {} }, sprint() {}, endSprint() {} },
  roundPad() {},
  roundPads: new Set(),
  stop() {},
  save() {},
  refreshMap() {},
  g: state,
  location: { hash: '' },
  requestAnimationFrame: (f) => (raf = f),
  cancelAnimationFrame() {},
  addEventListener: (n, f) => (events[n] = f),
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
}
vm.createContext(globals)
for (const file of ['map', 'pique'])
  vm.runInContext(fs.readFileSync('game/' + file + '.js', 'utf8'), globals)
const length = vm.runInContext('loeflingRoute(city.roads).length', globals)
const course = vm.runInContext('loeflingRoute(city.roads)', globals)
assert.equal(course.pose(0).x, 2515.9)
assert(Math.abs(course.pose(length).z - 2414.2) < 0.001)
assert(Math.abs(course.pose(length).x - 948.9) < 0.001)
assert(length > 1900 && length < 2100)
for (const nitro of [false, true]) {
  const before = JSON.stringify(state)
  node('racePin').onclick()
  node('goRace').onclick()
  for (let i = 0; i < 1100 && node('gridRace').hidden; i++) {
    now += 50
    if (nitro && i === 168)
      events.keydown({ code: 'Space', stopImmediatePropagation() {}, preventDefault() {} })
    raf(now)
  }
  console.log(length, node('h2').textContent, node('p').textContent)
  assert.equal(node('h2').textContent, nitro ? '¡GANASTE!' : 'SEGUNDO')
  node('leaveRace').onclick()
  assert.equal(JSON.stringify(state), before)
}
