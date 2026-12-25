const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm')
const events = {},
  storage = new Map([['pzo.music', 'off']])
const track = {
  addEventListener(name, fn) {
    this[name] = fn
  },
  paused: true,
  play() {
    this.paused = false
    return Promise.resolve()
  },
  pause() {
    this.paused = true
  },
}
const playlist = [track, { ...track }, { ...track }, { ...track }]
const document = {
  hidden: false,
  documentElement: { lang: 'es' },
  querySelectorAll: (selector) => (selector === '.radioTrack' ? playlist : []),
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
events.keydown({ target, code: 'KeyJ' })
for (let i = 0; i < 16; i++) {
  const playing = playlist.filter((t) => !t.paused)
  assert.equal(playing.length, 1)
  playing[0].ended()
  assert(playing[0].paused)
}
console.log('CC0 radio shuffle, saved preference and tab suspension verified.')
