const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm')
const events = {},
  storage = new Map([['pzo.music', 'off']])
const track = {
  paused: true,
  play() {
    this.paused = false
    return Promise.resolve()
  },
  pause() {
    this.paused = true
  },
}
const document = {
  hidden: false,
  documentElement: { lang: 'es' },
  getElementById(id) {
    assert.equal(id, 'altaMusic')
    return track
  },
  querySelectorAll: () => [],
  addEventListener: (key, fn) => (events[key] = fn),
}
vm.runInNewContext(fs.readFileSync('game/soundtrack.js', 'utf8'), {
  document,
  localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
})
const target = { closest: () => null, matches: () => false }
events.pointerdown({ target })
assert(track.paused)
events.keydown({ target, code: 'KeyJ' })
assert(!track.paused)
document.hidden = true
events.visibilitychange()
assert(track.paused)
document.hidden = false
events.visibilitychange()
assert(!track.paused)
events.keydown({ target, code: 'KeyJ' })
assert(track.paused)
assert.equal(storage.get('pzo.music'), 'off')
assert(fs.statSync('game/alta-vista.mp3').size > 1000000)
console.log('Alta Vista soundtrack toggle, saved preference and tab suspension verified.')
