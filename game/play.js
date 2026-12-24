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
  updateMapUI()
  $('stat').innerHTML =
    `<button onclick="stats()">${dateName(g.q)}</button><button onclick="stats()">${icon('Budget', 23)} $${g.money}M</button><button onclick="goals()">${icon('Approval', 22)} ${g.s[5]}%</button>`
  $('mission').innerHTML =
    `<button onclick="story()">${portrait(stories[g.q][1])}<span><small>${g.done ? 'Election' : g.choice >= 0 ? 'Mayor’s office' : 'Council vote　·　F'}</small>${g.done ? 'Your results' : g.choice >= 0 ? 'Quarterly report' : stories[g.q][2]}</span></button>`
  if (!g.deadline && !g.done)
    $('mission').innerHTML =
      `<button onclick="story()">${portrait(1)}<span><small>05:00 · F</small>${tr('Five minutes to fix the city')}</span></button>`
  $('controls').innerHTML =
    `<button onclick="showIssues()"><kbd>I</kbd> Issues</button><button onclick="office()"><kbd>B</kbd> City hall</button><button onclick="politics()"><kbd>P</kbd> Politics${!g.done && g.choice < 0 && initPol(g).act !== g.q ? '<i class="dot"></i>' : ''}</button><button onclick="toggleView()"><kbd>V</kbd> Camera</button><button onclick="help()"><kbd>H</kbd> Controls</button>`
  $('mission').innerHTML +=
    g.deadline && !g.done && g.choice < 0
      ? `<button class="field" onclick="politics()">${protest(g) ? 'Protest' : initPol(g).visit === g.q ? 'Canvassed' : 'Campaign'} · ${sites[tours[g.q]][0]}</button>`
      : ''
  for (let id of ['mission', 'stat', 'controls']) translate($(id))
  updateHud()
}
function office() {
  modal(
    office,
    'Mayor’s office · $' + g.money + 'M',
    'City hall',
    `<p>One optional project per quarter before the vote. Each costs $4M.</p>${sectors.map((s, i) => `<button class="choice" data-act="project${i}"><strong>${s} · ${works[i][0]} <b>${g.s[i]}%</b></strong></button>`).join('')}` +
      primary('Council vote', 'story') +
      primary('Your mandate', 'goals') +
      primary('Decision log', 'log'),
    0
  )
}
function help() {
  modal(
    help,
    'Free roam · ' + Math.round(fps) + ' FPS',
    'Street controls',
    `<p>W / S to move or reverse. A / D to steer. Hold Shift to run. Drag to look around.</p><p>E to enter or leave your car. Space brakes. R brings your car to a nearby road.</p><p>Meet residents on foot within 135 m of a campaign stop. Use P for your next stop and the yellow waypoint. The dashed line shows direction, not a driving route.</p><p>Press M or tap Map and Street to switch views. Search for a place or tap the map to set a waypoint. V changes the street camera.</p><p>Drag to pan. Right-drag to rotate or tilt. Q and E rotate the aerial view. G saves a photo. F3 shows rendering statistics.</p><p>B opens City Hall. P opens politics. F answers the council call. I shows all five city issues.</p><p>When driving, press V to switch between chase and hood views.</p><button class="choice" onclick="toggleView();popup.close()">Switch camera</button><button class="choice" onclick="relocate(target().x,target().z);popup.close()">Call car</button>`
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
  let html = `${driving ? '<b>' + Math.round(Math.abs(speed) * 3.6) + ' km/h</b>' : ''}<button onclick="${driving || close ? 'drive()' : 'relocate(player.x,player.z)'}"><kbd>${driving || close ? 'E' : 'R'}</kbd>${tr(txt)}</button>`
  if (!driving && distanceToStop() <= 135 && initPol(g).visit !== g.q && g.choice < 0)
    html += `<button class="meet" onclick="politics()"><kbd>P</kbd>${tr('Meet residents')}</button>`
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
function resetStreet() {
  Object.assign(player, { x: -65, z: -24, a: 1.23 })
  Object.assign(car, { x: -61, z: -27.95, a: 1.23 })
  destination = 0
  customPoint = null
  driving = false
  stop()
  savePosition()
}
function savePosition() {
  try {
    localStorage.setItem(
      'pzo.pos',
      JSON.stringify({ car, player, driving, destination, customPoint, eyeLevel })
    )
  } catch {}
}
try {
  let pos = JSON.parse(localStorage.getItem('pzo.pos'))
  if (pos) {
    Object.assign(car, pos.car)
    Object.assign(player, pos.player)
    // A saved position from an older map can be inside a newly added
    // footprint. Move only the obstructed actor, preserving the campaign.
    for (const actor of [player, car]) {
      if (obstructed(actor.x, actor.z, actor === car ? 1 : 0.27)) {
        const road = arrivalRoad(actor.x, actor.z)
        if (road) Object.assign(actor, { x: road.x, z: road.z, a: road.a })
      }
    }
    eyeLevel = pos.eyeLevel === true
    driving = pos.driving
    customPoint = pos.customPoint || null
    destination = pos.destination === -2 && !customPoint ? 0 : pos.destination
  }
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
  if (popup.open) return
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
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(k)) keys[k] = true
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
document.querySelectorAll('[data-move]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[b.dataset.move] = true
  }
  b.onpointercancel = b.onpointerup = () => (keys[b.dataset.move] = false)
})
function resize() {
  if (scene3d) scene3d.resize()
  if (full && issueView) fitIssues()
  refreshMap()
}
addEventListener('resize', resize)
function frame(ms) {
  requestAnimationFrame(frame)
  let raw = (ms - last) * 0.001,
    dt = Math.min(0.06, raw)
  if (dt < 0.012) return
  last = ms
  if (popup.open || document.hidden) return
  if (full) return walkOnMap(dt)
  elapsed += dt
  fps += 0.04 * (1 / Math.max(0.001, raw) - fps)
  let sub = Math.ceil(dt / 0.014)
  for (let i = 0; i < sub; i++) tick(dt / sub)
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
$('startup').remove()
requestAnimationFrame(frame)
if (scene3d?.aerial) {
  showMap(true)
  function openLandmark() {
    if (location.hash === '#loyola') flyTo(tours3D.findIndex((p) => p.short === 'Loyola'))
    const point = landmarkLinks.get(location.hash) ?? secondaryViews.get(location.hash)
    if (point) {
      if (!full) showMap(true)
      markPoint(point)
    }
  }
  openLandmark()
  addEventListener('hashchange', openLandmark)
} else {
  $('unavailable').hidden = false
  $('unavailable').textContent = tr('Enable WebGL and reload to explore the city.')
}
resumeTerm()

// Only the packaged loopback preview has an offline worker. Opening the HTML
// directly needs neither an HTTP server nor service-worker support.
if (
  location.origin === 'http://127.0.0.1:7325' &&
  $('terrain').getAttribute('src').startsWith('data:') &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker.register('/preview-worker.js').catch(() => {}) // Storage can be disabled independently of WebGL.
}
