// The car is synthesised, so it adds no download and never loops audibly.
// A small four-cylinder fires twice per turn. That pitch and its half order
// carry the engine; filtered noise supplies the road, the tyres and the bumps.
const gearbox = {
  // Top speed of each gear in m/s. The needle drops on every change up.
  tops: [9, 16, 24, 32, 43],
  idle: 820,
  redline: 5600,
  // Hysteresis keeps the box from hunting between two gears.
  shift(gear, pace) {
    const { tops } = gearbox
    if (gear < tops.length - 1 && pace > tops[gear] * 0.94) return gear + 1
    if (gear > 0 && pace < tops[gear - 1] * 0.72) return gear - 1
    return gear
  },
  revs(gear, pace) {
    const { tops, idle, redline } = gearbox
    return Math.max(idle, Math.min(redline, (pace / tops[gear]) * redline))
  },
}
const carAudio = (() => {
  let parts,
    gear = 0,
    rpm = gearbox.idle,
    honking = false
  function noise(ctx) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      low = low * 0.97 + white * 0.03
      data[i] = low * 5 + white * 0.25
    }
    return buffer
  }
  function build(ctx) {
    const out = ctx.createGain()
    out.gain.value = 0
    out.connect(ctx.destination)
    const gain = (to, value = 0) => {
      const node = ctx.createGain()
      node.gain.value = value
      node.connect(to)
      return node
    }
    const filter = (to, type, frequency, Q = 0.7) => {
      const node = ctx.createBiquadFilter()
      Object.assign(node, { type })
      node.frequency.value = frequency
      node.Q.value = Q
      node.connect(to)
      return node
    }
    const tone = (to, type, frequency) => {
      const node = ctx.createOscillator()
      node.type = type
      node.frequency.value = frequency
      node.connect(to)
      node.start()
      return node
    }
    const grain = noise(ctx)
    const hiss = (to) => {
      const node = ctx.createBufferSource()
      node.buffer = grain
      node.loop = true
      node.connect(to)
      node.start(0, Math.random())
      return node
    }
    const engine = gain(out),
      muffler = filter(engine, 'lowpass', 300, 1.1)
    const fire = tone(gain(muffler, 0.5), 'sawtooth', 28),
      half = tone(gain(muffler, 0.42), 'triangle', 14),
      twin = tone(gain(muffler, 0.22), 'square', 28.3)
    hiss(gain(muffler, 0.16))
    const road = gain(out),
      surface = filter(road, 'lowpass', 500)
    hiss(surface)
    const tyres = gain(out)
    hiss(filter(tyres, 'bandpass', 1150, 9))
    hiss(filter(tyres, 'bandpass', 1720, 12))
    const horn = gain(out),
      bell = filter(horn, 'lowpass', 2100)
    tone(bell, 'sawtooth', 404)
    tone(bell, 'square', 508)
    return {
      ctx,
      out,
      engine,
      muffler,
      fire,
      half,
      twin,
      road,
      surface,
      tyres,
      horn,
      grain,
      filter,
      gain,
    }
  }
  function ready() {
    const ctx = audioContext()
    if (!ctx || ctx.state !== 'running') return null
    return (parts ??= build(ctx))
  }
  // Called once per driven frame. The output fades by itself a moment after
  // the calls stop, so menus, the map and a hidden tab need no extra wiring.
  function drive(dt, { speed, throttle, braking, slip, loose }) {
    const p = ready()
    if (!p) return
    const now = p.ctx.currentTime,
      pace = Math.abs(speed)
    const to = (param, value, lag = 0.05) => param.setTargetAtTime(value, now, lag)
    p.out.gain.cancelScheduledValues(now)
    to(p.out.gain, 1, 0.04)
    p.out.gain.setTargetAtTime(0, now + 0.3, 0.08)
    gear = gearbox.shift(gear, pace)
    const load = Math.abs(throttle)
    // A standing start slips the clutch, so the engine answers the pedal at once.
    const launch = gearbox.idle + (pace < 5 ? load * 1500 : 0)
    const aim = Math.max(gearbox.revs(gear, pace), launch)
    rpm += (aim - rpm) * (1 - Math.exp(-dt * 11))
    const pitch = rpm / 30
    to(p.fire.frequency, pitch)
    to(p.half.frequency, pitch / 2)
    to(p.twin.frequency, pitch * 1.011)
    to(p.muffler.frequency, 190 + rpm * 0.1 + load * 620)
    to(p.engine.gain, 0.085 + load * 0.075)
    const rush = (pace / 39) ** 1.5
    to(p.road.gain, rush * (loose ? 0.24 : 0.12) + (loose && pace > 1 ? 0.03 : 0))
    to(p.surface.frequency, loose ? 420 : 500 + pace * 26)
    const skid = Math.max(Math.abs(slip) * 2.6, braking && pace > 7 ? 0.65 : 0)
    to(p.tyres.gain, loose ? 0 : Math.min(1, skid) * 0.34, 0.035)
    to(p.horn.gain, honking ? 0.075 : 0, 0.012)
  }
  function thud(strength) {
    const p = ready()
    if (!p) return
    const now = p.ctx.currentTime,
      hit = p.ctx.createBufferSource(),
      body = p.gain(p.ctx.destination)
    hit.buffer = p.grain
    hit.playbackRate.value = 0.7
    hit.connect(p.filter(body, 'lowpass', 260 + 500 * strength))
    body.gain.setValueAtTime(Math.min(0.8, 0.25 + strength), now)
    body.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    hit.start(now, Math.random())
    hit.stop(now + 0.36)
    hit.onended = () => body.disconnect()
  }
  function honk(on) {
    if (honking === on) return
    honking = on
    if (on) streetLife.honk(elapsed)
  }
  // Registered before any mission takes over the keyboard.
  if (typeof document !== 'undefined') {
    const busy = () =>
      !driving ||
      full ||
      popup.open ||
      mayor.active ||
      (globalThis.shortStory && !nightShift.status().rolling)
    for (const type of ['keydown', 'keyup'])
      addEventListener(
        type,
        (e) => {
          if (e.code !== 'KeyC' || e.metaKey || e.ctrlKey || e.altKey) return
          honk(type === 'keydown' && !busy())
        },
        true
      )
    addEventListener('blur', () => honk(false))
    document.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-horn]')) honk(true)
    })
    for (const type of ['pointerup', 'pointercancel'])
      document.addEventListener(type, () => honk(false))
  }
  return { drive, thud }
})()
function hornButton() {
  const label = lang === 'es' ? 'Corneta' : 'Horn'
  return `<button type="button" class="horn" data-horn aria-label="${label}" title="${label} (C)">${icon('horn', 27)}</button>`
}
if (typeof module === 'object') module.exports = { gearbox }
