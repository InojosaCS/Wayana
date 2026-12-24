// Dos ríos. Original 64-bar instrumental in 6/8, with the bass in three.
// Render the notes in short slices after the first gesture. The audio thread
// then loops one PCM buffer, with no timing dependency on the render loop.
function* composeDosRios(samples, rate) {
  const bar = samples.length / 64
  let seed = 173
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  const notes = new Map()
  function string(note, voice) {
    const key = note + voice * 128
    if (notes.has(key)) return notes.get(key)
    const bass = voice === 0,
      harp = voice === 2
    const f = 440 * 2 ** ((note - 69) / 12)
    const tone = new Float32Array(Math.round(rate * (harp ? 1.13 : bass ? 0.57 : 0.34)))
    // Damped modes. A moving pluck point creates notches in the spectrum.
    const pluck = bass ? 0.26 : harp ? 0.21 : 0.31
    for (let n = 1; n <= (bass ? 5 : 9); n++) {
      const hz = n * f * (1 + 0.000043 * n * n)
      const gain = Math.sin(Math.PI * n * pluck) / Math.pow(n, harp ? 1.42 : 1.14)
      const angle = (2 * Math.PI * hz) / rate
      const decay = Math.exp((-(bass ? 6.2 : harp ? 3.9 : 12.5) * (1 + 0.081 * n * n)) / rate)
      const a = 2 * Math.cos(angle) * decay,
        b = decay * decay
      let prev = 0,
        cur = Math.sin(angle) * gain
      for (let i = 0; i < tone.length; i++) {
        tone[i] += cur
        const next = a * cur - b * prev
        prev = cur
        cur = next
      }
    }
    for (let i = 0; i < tone.length; i++) {
      const attack = Math.min(1, i / (rate * 0.004)),
        release = Math.min(1, (tone.length - i) / (rate * 0.026))
      tone[i] =
        tone[i] * attack * release + (random() - 0.5) * 0.046 * Math.max(0, 1 - i / (rate * 0.018))
    }
    notes.set(key, tone)
    return tone
  }
  const chords = {
    G: [31, 59, 62, 67, 57],
    D: [38, 57, 62, 66, 60],
    E: [40, 59, 64, 67, 59],
    C: [36, 60, 64, 67, 55],
    A: [33, 57, 60, 64, 55],
    B: [35, 59, 63, 66, 57],
    F: [30, 57, 62, 66, 57],
  }
  const verse = [
    [71, 74, 76, 0, 74, 71],
    [69, 0, 0, 66, 69, 0],
    [67, 71, 0, 76, 0, 74],
    [72, 0, 71, 67, 0, 0],
    [69, 72, 0, 76, 74, 72],
    [69, 0, 66, 0, 62, 66],
    [67, 0, 71, 74, 0, 0],
    [0, 0, 0, 0, 67, 69],
  ]
  const bridge = [
    [76, 0, 79, 0, 78, 76],
    [75, 0, 71, 0, 0, 75],
    [76, 0, 71, 67, 0, 64],
    [0, 0, 67, 72, 0, 71],
    [69, 0, 72, 0, 71, 69],
    [66, 69, 74, 0, 0, 72],
    [71, 67, 0, 62, 0, 0],
    [0, 0, 0, 0, 0, 0],
  ]
  const plan = [
    'GDECADGD',
    'GFECADGD',
    'EBECADGD',
    'GFECADGD',
    'EBECADGD',
    'GDECADGD',
    'EBECADGD',
    'GFECADGG',
  ]
  for (let i = 0; i < 64; i++) {
    const section = i >> 3,
      measure = i % 8
    const chord = chords[plan[section][measure]]
    const melody = (section === 2 || section === 4 || section === 6 ? bridge : verse)[measure]
    const light = section === 0 || section === 4
    const onset = (k) => Math.round((i + k / 6) * bar)
    function play(note, voice, k, gain, duration) {
      const tone = string(note, voice),
        start = onset(k)
      const count = Math.min(tone.length, Math.round((duration * bar) / 6))
      const level = gain * (0.93 + 0.12 * random())
      for (let j = 0; j < count; j++) {
        const index = (start + j) % samples.length
        samples[index] += tone[j] * level * Math.min(1, (count - j) / 200)
      }
    }
    for (let k = 0; k < 6; k++) {
      const mute = k === 2 || k === 5
      if (!k) play(chord[0], 0, 0, 0.183, 2.36)
      if (k === 4) play(chord[0] + (chord[0] > 35 ? -5 : 7), 0, k, 0.12, 1.66)
      if (k === 2 && !light && i % 2) play(chord[0] + 12, 0, k, 0.068, 1.2)
      if (!light || k === 0 || k === 3 || k === 5) {
        for (let j = 0; j < 4; j++) {
          const index = k % 2 ? 4 - j : j + 1
          play(
            chord[index],
            1,
            k + j * 0.026,
            mute ? 0.022 : k % 3 === 0 ? 0.052 : 0.031,
            mute ? 0.32 : 1.54
          )
        }
      }
      if (melody[k] && !(section === 4 && measure < 4)) {
        const pitch = melody[k]
        play(pitch, 2, k + 0.017, 0.159, 5.3)
        if ((section === 3 || section === 6) && k % 3 === 0) play(pitch - 12, 2, k + 0.048, 0.068, 4)
      } else if (section === 4 || (!light && k === 5 && measure % 2)) {
        play(chord[1 + ((k + i) % 4)] + 12, 2, k + 0.054, 0.046, 2.64)
      }
      // Grain clusters with different attacks on the forward and return strokes.
      if (i >= 4 && !(section === 4 && measure < 4)) {
        const start = onset(k + 0.021 * random()),
          length = Math.floor(rate * (mute ? 0.088 : 0.054))
        let previous = 0
        for (let j = 0; j < length; j++) {
          const u = j / length,
            noise = random() - 0.5
          samples[(start + j) % samples.length] +=
            (noise - previous) * Math.min(1, u * 12) * (1 - u) ** 2 * (mute ? 0.072 : 0.034)
          previous = noise
        }
      }
    }
    yield i
  }
}
const scoreLength = 80
const soundtrack = (() => {
  let enabled = true,
    ctx,
    gain,
    playing = false,
    building = false,
    fault = false
  try {
    enabled = localStorage.getItem('pzo.music') !== 'off'
  } catch {}
  function refresh() {
    for (const button of document.querySelectorAll('[data-soundtrack]')) {
      button.setAttribute('aria-pressed', String(enabled))
      const es = document.documentElement.lang === 'es'
      button.title =
        (fault
          ? es
            ? 'Audio no disponible'
            : 'Audio unavailable'
          : enabled
            ? es
              ? 'Silenciar música'
              : 'Mute music'
            : es
              ? 'Activar música'
              : 'Play music') + ' (J)'
      button.setAttribute('aria-label', button.title)
    }
  }
  function unavailable() {
    fault = true
    enabled = false
    refresh()
  }
  function start() {
    if (!enabled || document.hidden || fault) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        gain = ctx.createGain()
        gain.gain.value = 0.28
        gain.connect(ctx.destination)
      }
      if (ctx.state !== 'running') ctx.resume().catch(unavailable)
      if (playing || building) return
      building = true
      const rate = 24000,
        buffer = ctx.createBuffer(1, scoreLength * rate, rate)
      const score = composeDosRios(buffer.getChannelData(0), rate)
      function renderSlice() {
        try {
          const until = performance.now() + 3
          do {
            if (score.next().done) {
              const source = ctx.createBufferSource()
              source.buffer = buffer
              source.loop = true
              source.connect(gain)
              source.start()
              playing = true
              building = false
              return
            }
          } while (performance.now() < until)
          setTimeout(renderSlice, 12)
        } catch {
          unavailable()
        }
      }
      setTimeout(renderSlice, 0)
    } catch {
      unavailable()
    }
  }
  function toggle() {
    if (fault) return
    enabled = !enabled
    try {
      localStorage.setItem('pzo.music', enabled ? 'on' : 'off')
    } catch {}
    if (enabled) start()
    else if (ctx) ctx.suspend().catch(unavailable)
    refresh()
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) ctx.suspend().catch(unavailable)
    else if (enabled) start()
  })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('[data-soundtrack]')) start()
    },
    { passive: true }
  )
  document.addEventListener('keydown', (e) => {
    if (
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.matches('input,textarea,[contenteditable]')
    )
      return
    if (e.code === 'KeyJ') toggle()
    else start()
  })
  return {
    toggle,
    get enabled() {
      return enabled
    },
  }
})()
function musicButton() {
  const title =
    (lang === 'es'
      ? soundtrack.enabled
        ? 'Silenciar música'
        : 'Activar música'
      : soundtrack.enabled
        ? 'Mute music'
        : 'Play music') + ' (J)'
  return `<button class="soundSwitch" type="button" data-soundtrack aria-keyshortcuts="J" title="${title}" aria-label="${title}" aria-pressed="${soundtrack.enabled}" onclick="soundtrack.toggle()"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="soundOn" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="soundOff" d="m17 9 5 6m0-6-5 6"/></svg></button>`
}
