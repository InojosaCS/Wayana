let lastAngle = 0,
  lastPrompt = '',
  drag,
  timeout,
  elapsed = 0,
  last = 0,
  lastMap = 0,
  lastHUD = 0,
  fps = 60
function notice(s) {
  clearTimeout(timeout)
  $('toast').textContent = tr(s)
  $('toast').className = 'show'
  timeout = setTimeout(() => ($('toast').className = ''), 3000)
}
function render() {
  trafficPost.active = protest(g)
  updateMapUI()
  cityHud.render()
  album.render()
  const votes = shares(g)[0]
  $('stat').innerHTML =
    `<button onclick="story()">${icon('Budget', 22)} ${money(g.money, true)}</button><button onclick="politics()">${icon('Approval', 21)} ${votes}%</button>`
  const active = g.started && !g.done
  $('stat').hidden = $('mission').hidden = !active
  $('mission').innerHTML = active
    ? `<button onclick="story()">${portrait(1)}<span><small>${safeCount(g)}/4 ${tr('stable')} · F</small>${tr('City budget')}</span></button>`
    : ''
  $('controls').innerHTML = '<button onclick="help()"><kbd>H</kbd> Controls</button>'
  translate($('controls'))
  updateHud()
}
function help() {
  const instructions = [
    'W / S to move or reverse. A / D to steer. Hold Shift to run. Drag to look around.',
    'E to enter or leave your car. Space brakes. R brings your car to a nearby road.',
    'Press M or tap Map and Street to switch views. Search for a place or tap the map to set a waypoint. V changes the street camera.',
    'Drag to pan. Right-drag to rotate or tilt. Q and E rotate the aerial view. G saves a photo. F3 shows rendering statistics.',
    'B or F opens the budget. P opens the campaign. I shows the four issues.',
    'J toggles music. L switches languages.',
    'Municipal patrols warn you after a second above 70 km/h. Stay at or below 50 km/h for two seconds to clear the warning.',
    'When driving, press V to switch between chase and hood views.',
    'C sounds the horn. Hold Space in a bend to slide.',
  ]
  modal(
    help,
    tr('Free roam') + ' · ' + Math.round(fps) + ' FPS',
    'Street controls',
    `<button class="choice" onclick="toggleView();popup.close()"><kbd>V</kbd> Switch camera</button>
    <button class="choice" onclick="relocate(target().x,target().z);popup.close()"><kbd>R</kbd> Call car</button>
    <button class="choice" onclick="popup.close();showIssues()"><kbd>I</kbd> Issues</button>
    <button class="choice" data-act="story"><kbd>B</kbd> City budget</button>
    <button class="choice" onclick="politics()"><kbd>P</kbd> Campaign</button>
    <details><summary>${lang === 'es' ? 'Cómo moverte y manejar' : 'Walking and driving'}</summary>
    ${instructions.map((text) => `<p>${tr(text)}</p>`).join('')}</details>`
  )
}
function toggleView() {
  if (driving) hoodView = !hoodView
  else eyeLevel = !eyeLevel
  viewPitch = 0
  viewYaw = 0
  savePosition()
  resize()
}
function updateHud() {
  let p = target()
  at = nearest(p.x, p.z)
  let r = roadAt(p.x, p.z, cell(p.x, p.z)[0], 0, true)
  road = r.d < 65 ? r.name : sites[at][3]
  $('street').textContent = road
  let d = waypoint()
  dist = hyp(p.x - d[1], p.z - d[2])
  let close = hyp(player.x - car.x, player.z - car.z) < 6,
    txt = driving ? 'Exit car' : close ? 'Drive car' : 'Call car'
  let html = `${driving ? '<b>' + Math.round(Math.abs(speed) * 3.6) + ' km/h' + (typeof patrolPrompt === 'function' ? patrolPrompt() : '') + '</b>' : ''}<button onclick="${driving || close ? 'drive()' : 'relocate(player.x,player.z)'}"><kbd>${driving || close ? 'E' : 'R'}</kbd>${tr(txt)}</button>`
  if (!driving && g.started && !g.done && !g.visited && distanceToStop() <= 135)
    html += `<button class="meet" onclick="politics()"><kbd>P</kbd>${tr('Meet residents')}</button>`
  const pedal = tr(driving ? 'Brake' : 'Run'),
    fifth = document.querySelector('[data-move=ShiftLeft]')
  if (fifth && fifth.textContent !== pedal) fifth.textContent = pedal
  const horn = document.querySelector('#touch [data-horn]')
  if (horn) horn.hidden = !driving
  if (lastPrompt !== html) {
    $('context').innerHTML = html
    lastPrompt = html
  }
  let badge = $('waypoint')
  badge.textContent = (d[0] || tr('Car')) + ' · ' + metric(dist)
  badge.hidden = dist < 16
  $('radar').title =
    destination === -3
      ? tr('City map')
      : sites[at][3] + ' · ' + (d[0] || tr('Car')) + ' ' + metric(dist)
}
// Running has no use behind the wheel, so the fifth touch button brakes.
function touchKey(button) {
  const key = button.dataset.move
  return key === 'ShiftLeft' && driving ? 'Space' : key
}
function resetStreet() {
  Object.assign(player, { x: -65, z: -24, a: 1.23 })
  Object.assign(car, { x: -61, z: -27.95, a: -1.915 })
  destination = 0
  customPoint = null
  driving = false
  stop()
  savePosition()
}
function savePosition() {
  if (globalThis.shortStory) return
  try {
    localStorage.setItem(
      'pzo.pos',
      JSON.stringify({
        car,
        player,
        driving,
        destination,
        customPoint,
        eyeLevel,
        bounded: true,
        perimeter: 2,
      })
    )
  } catch {}
}
function restorePosition(pos) {
  if (!pos) return
  const valid = (x, z) => Number.isFinite(x) && Number.isFinite(z) && inPlayArea(x, z)
  const validActor = (actor) => actor && valid(actor.x, actor.z) && Number.isFinite(actor.a)
  // Slot 10 used to point to Plaza Bolívar across the river. Discard
  // that waypoint without moving a player who is still in Puerto Ordaz.
  const id = pos.destination === 10 && pos.perimeter !== 2 ? -3 : pos.destination
  const point = id === -2 ? pos.customPoint : sites[id]
  // Old site 13 was Matanzas. A saved numeric ID can now point at a
  // different place, even if the corresponding new site is inside bounds.
  if (
    !validActor(pos.car) ||
    !validActor(pos.player) ||
    !Number.isInteger(id) ||
    (id === 13 && !pos.bounded) ||
    (![-3, -1].includes(id) && (!Array.isArray(point) || !valid(point[1], point[2])))
  ) {
    resetStreet()
    return
  }
  for (const actor of [player, car]) {
    const { x, z, a } = actor === car ? pos.car : pos.player
    if (obstructed(x, z, actor === car ? 1 : 0.27)) {
      const road = arrivalRoad(x, z)
      if (!road || !valid(road.x, road.z)) {
        resetStreet()
        return
      }
      Object.assign(actor, { x: road.x, z: road.z, a: road.a })
    } else Object.assign(actor, { x, z, a })
  }
  eyeLevel = pos.eyeLevel === true
  driving = pos.driving === true
  customPoint = id === -2 ? point : null
  destination = id
}
try {
  restorePosition(JSON.parse(localStorage.getItem('pzo.pos')))
} catch {}
setInterval(savePosition, 4000)
addEventListener('pagehide', savePosition)
{
  const c = $('world')
  c.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY]
    c.setPointerCapture(e.pointerId)
  }
  c.onpointermove = (e) => {
    if (!drag) return
    let dx = e.clientX - drag[0],
      dy = e.clientY - drag[1]
    drag = [e.clientX, e.clientY]
    if (!driving && eyeLevel) {
      player.a += dx * 0.0045
      viewPitch = clamp(viewPitch - dy * 0.0038, -0.86, 1.12)
    } else {
      viewYaw -= dx * 0.006
      viewPitch = clamp(viewPitch - dy * 0.003, -0.42, 0.46)
    }
  }
  c.onpointerup = c.onpointercancel = () => (drag = null)
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target === $('search')) return
  const k = e.code
  if (k === 'KeyL' && !e.repeat) return changeLanguage()
  if (popup.open) {
    if (k === 'KeyH' && !e.repeat && refreshDialog === help) popup.close()
    return
  }
  if (mayor.active) {
    if (k === 'Escape') mayor.back()
    if (k === 'KeyM') mayor.leave()
    return
  }
  if (full && cityHud.handleKey(e)) return
  if (full && k === 'Space' && e.target instanceof HTMLButtonElement && !(driving && moving)) return
  if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (k === 'KeyG') {
    savePhoto()
    return
  }
  if (k === 'F3') {
    e.preventDefault()
    $('perf').hidden = !$('perf').hidden
    refreshMap()
    return
  }
  if (k === 'KeyI') return full && issueView ? showMap(false) : showIssues()
  // M opens the map from a mission too, so the same key has to lead back to it.
  if (k === 'KeyM' && full && nightShift.status().interrupted)
    return nightShift.start(null, 'continue')
  if (k === 'KeyM' || (full && k === 'Escape')) return showMap(!full)
  if (full) {
    if (k === 'KeyF') return story()
    if (k === 'KeyB') return office()
    if (k === 'KeyP') return politics()
    if (k === 'Enter' && e.target === document.body && !$('mapDetail').hidden) {
      e.preventDefault()
      moveSim()
      return
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'].includes(k))
      keys[k] = true
    if (inFlight() && (k === 'KeyQ' || k === 'KeyE')) setHeading(k === 'KeyQ' ? -0.3 : 0.3)
    if (k === 'Equal' || k === 'NumpadAdd') mapZoom(1.5)
    if (k === 'Minus' || k === 'NumpadSubtract') mapZoom(1 / 1.5)
    if (k.startsWith('Arrow'))
      panMap(
        95 * ((k === 'ArrowRight') - (k === 'ArrowLeft')),
        95 * ((k === 'ArrowDown') - (k === 'ArrowUp'))
      )
    return
  }
  keys[k] = true
  const actions = {
    KeyE: drive,
    KeyH: help,
    KeyR: () => relocate(target().x, target().z),
    KeyF: story,
    KeyB: office,
    KeyP: politics,
    KeyV: toggleView,
    Escape: settings,
  }
  actions[k]?.()
})
addEventListener('keyup', (e) => (keys[e.code] = false))
addEventListener('blur', stop)
roundPad($('movePad'))
document.querySelector('#touch [data-horn]').innerHTML = icon('horn', 25)
document.querySelectorAll('[data-move]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[touchKey(b)] = true
  }
  b.onpointercancel = b.onpointerup = () => {
    keys[b.dataset.move] = false
    if (b.dataset.move === 'ShiftLeft') keys.Space = false
  }
})
function resize() {
  if (scene3d) scene3d.resize()
  if (mayor.active) return mayor.fit()
  if (full && issueView) fitIssues()
  else if (full) return limitMap()
  refreshMap()
}
addEventListener('resize', resize)
function driveStep(dt) {
  elapsed += dt
  tick(dt)
  traffic.step(dt)
  if (driving) streetLife.step(elapsed)
}
// One displayed frame of driving or walking, in steps short enough to collide.
function advance(dt) {
  const steps = Math.ceil(dt / 0.014)
  for (let i = 0; i < steps; i++) driveStep(dt / steps)
  album.step(dt)
  if (driving) carAudio.drive(dt, { speed, throttle, braking: keys.Space, slip, loose: offRoad })
}
// Halve 120 Hz and faster displays to save battery. A 90 Hz phone delivers a
// frame every 11.1 ms, so the limit has to sit below that or it drops to 45.
const FRAME_FLOOR = 0.0095
function frame(ms) {
  requestAnimationFrame(frame)
  let raw = (ms - last) * 0.001,
    dt = Math.min(0.06, raw)
  if (raw < FRAME_FLOOR) return
  last = ms
  // Streets and missions both adapt their quality to this average. Building the
  // map says nothing about the street, so every visit starts afresh.
  if (full) fps = 60
  else if (raw < 0.5) fps += 0.04 * (1 / raw - fps)
  if (popup.open || document.hidden || raceStartedAt !== null) return
  if (globalThis.shortStory) return globalThis.shortStory.frame(Math.min(raw, 0.2), ms)
  if (mayor.active) return mayor.frame(Math.min(raw, 0.25), ms)
  if (full) return walkOnMap(dt)
  mirrorPads()
  advance(dt)
  if (typeof updatePatrol === 'function') updatePatrol(dt)
  let p = target()
  if (ms - lastHUD > 160) {
    updateHud()
    lastHUD = ms
  }
  if (
    ms - lastMap > 85 &&
    (moving || Math.abs(target().a - lastAngle) > 0.001 || ms - lastMap > 650)
  ) {
    lastAngle = target().a
    drawRadar($('mini'), p.x, p.z, driving ? 0.63 : 1.5)
    lastMap = ms
  }
  if (scene3d) {
    scene3d.draw(dt, ms)
    if (!$('perf').hidden && ms === lastHUD) drawStats(scene3d.metrics(), Math.round(fps) + ' FPS')
  }
}
if (typeof createWorld === 'function')
  try {
    scene3d = createWorld()
  } catch (e) {
    console.error(e)
  }
resize()
render()
if (!$('startup').hasAttribute('data-web')) $('startup').remove()
requestAnimationFrame(frame)
if (scene3d?.aerial) {
  if (!location.hash || location.hash === '#turno') {
    resetStreet()
    destination = -3
  }
  showMap(true)
  function openLandmark() {
    if (location.hash === '#loyola') flyTo(tours3D.findIndex((p) => p.short === 'Loyola'))
    const point = landmarkLinks.get(location.hash) ?? secondaryViews.get(location.hash)
    if (point) {
      if (!full) showMap(true)
      markPoint(point)
    }
  }
  mayor.attach()
  openLandmark()
  if (['#turno', '#cita', '#bachillerato', '#planta'].includes(location.hash))
    nightShift.start(
      null,
      { '#cita': 'date', '#bachillerato': 'school', '#planta': 'power' }[location.hash]
    )
  else if (location.hash === '#alcaldia') mayor.start('budget')
  addEventListener('hashchange', openLandmark)
} else {
  $('unavailable').hidden = false
  $('unavailable').textContent = tr('Enable WebGL and reload to explore the city.')
}

// Only the packaged loopback preview has an offline worker. Opening the HTML
// directly needs neither an HTTP server nor service-worker support.
if (
  location.origin === 'http://127.0.0.1:7325' &&
  $('terrain').getAttribute('src').startsWith('data:') &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker.register('/preview-worker.js').catch(() => {}) // Storage can be disabled independently of WebGL.
}
