// A round pad for touch and mouse. It feeds the same analogue input as the
// keyboard, and its knob follows the arrow keys so both always agree.
const roundPads = new Set()
// A phone has no T, M or Space, so hints must not name them.
const touchUI = matchMedia('(pointer: coarse)').matches
const hotkey = (key, label) => (touchUI ? label : key + ' · ' + label)
function roundPad(el, { steerOnly = false, input = stick } = {}) {
  el.classList.add('roundPad')
  el.setAttribute('role', 'img')
  el.setAttribute(
    'aria-label',
    lang === 'es' ? 'Control circular. También con las flechas.' : 'Round pad. Arrow keys work too.'
  )
  el.innerHTML = '<i></i>'
  let pointer = null
  function aim(e) {
    const box = el.getBoundingClientRect(),
      reach = box.width * 0.36
    let x = (e.clientX - box.left - box.width / 2) / reach,
      y = steerOnly ? 0 : (box.top + box.height / 2 - e.clientY) / reach
    const far = Math.max(1, hyp(x, y))
    x /= far
    y /= far
    // A small centre and narrow cross keep a resting thumb from drifting.
    // Full throttle stays available while the thumb leans into a turn.
    const curve = (v, dead, gain) =>
      Math.sign(v) * Math.min(1, Math.max(0, (Math.abs(v) - dead) / (1 - dead)) * gain)
    input.x = curve(x, 0.14, 1.1)
    input.y = curve(y, 0.2, 1.7)
    show(x, y)
  }
  function show(x, y) {
    el.style.setProperty('--x', x.toFixed(3))
    el.style.setProperty('--y', (-y).toFixed(3))
  }
  function release(e) {
    if (e.pointerId !== pointer) return
    pointer = null
    input.x = input.y = 0
    el.classList.remove('held')
    show(0, 0)
  }
  el.onpointerdown = (e) => {
    if (pointer !== null) return
    e.preventDefault()
    pointer = e.pointerId
    el.setPointerCapture(pointer)
    el.classList.add('held')
    aim(e)
  }
  el.onpointermove = (e) => {
    if (e.pointerId === pointer) aim(e)
  }
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = release
  const pad = {
    el,
    // Mirror the keys while no finger is on the pad.
    mirror(x, y) {
      if (pointer !== null) return
      const far = Math.max(1, hyp(x, y))
      show(x / far, y / far)
    },
  }
  roundPads.add(pad)
  return pad
}
function mirrorPads() {
  const on = (...codes) => Number(codes.some((code) => keys[code]))
  const x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
    y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')
  for (const pad of roundPads) {
    if (!pad.el.isConnected) roundPads.delete(pad)
    else pad.mirror(x, y)
  }
}
