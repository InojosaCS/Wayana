const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const source = fs.readFileSync('game/soundtrack.js', 'utf8')
const events = {}
const storage = new Map([['pzo.music', 'off']])
let audio
class FakeAudio {
  constructor() {
    audio = this
    this.state = 'suspended'
    this.count = 0
  }
  createGain() {
    return { gain: {}, connect() {} }
  }
  createBuffer(channels, n, rate) {
    assert.equal(channels, 1)
    this.pcm = new Float32Array(n)
    assert.equal(n / rate, 80)
    return { getChannelData: () => this.pcm }
  }
  createBufferSource() {
    return {
      connect() {},
      start() {
        assert(this.loop)
        audio.count++
      },
    }
  }
  async resume() {
    this.state = 'running'
  }
  async suspend() {
    this.state = 'suspended'
  }
}
const document = {
  hidden: false,
  documentElement: { lang: 'es' },
  querySelectorAll: () => [],
  addEventListener: (key, handler) => (events[key] = handler),
}
const env = {
  AudioContext: FakeAudio,
  Math,
  Float32Array,
  Map,
  performance,
  document,
  setTimeout: (fn) => fn(),
  localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
}
vm.runInNewContext(source, env)
const gesture = { target: { closest: () => null, matches: () => false } }
events.pointerdown(gesture)
assert(!audio)
events.keydown({ ...gesture, code: 'KeyJ' })
assert.equal(storage.get('pzo.music'), 'on')
assert.equal(audio.count, 1)
assert.equal(audio.state, 'running')
document.hidden = true
events.visibilitychange()
assert.equal(audio.state, 'suspended')
document.hidden = false
events.visibilitychange()
assert.equal(audio.state, 'running')
events.pointerdown(gesture)
assert.equal(audio.count, 1)
events.keydown({ ...gesture, code: 'KeyJ' })
assert.equal(audio.state, 'suspended')
assert.equal(storage.get('pzo.music'), 'off')
let peak = 0,
  min = 1
for (let i = 0; i < audio.pcm.length; i += 24000) {
  let sum = 0
  for (const v of audio.pcm.subarray(i, i + 24000)) {
    peak = Math.max(peak, Math.abs(v))
    sum += v * v
  }
  min = Math.min(min, Math.sqrt(sum / 24000))
}
assert(peak < 1 && min > 0.01)
assert(Math.abs(audio.pcm[0] - audio.pcm.at(-1)) < 0.09)
console.log('80 s loop, peak', peak.toFixed(3), 'quietest second RMS', min.toFixed(3))
