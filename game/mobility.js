// Select a valid point before mutating the actor, camera or save. A rooftop
// click can be resolved to a nearby pavement. Deep water stays off limits.
function walkArrival(point, preset = true) {
  const [name, x, z] = point
  if (!inPlayArea(x, z)) return null
  const pose = preset && Object.hasOwn(approaches, name) ? approaches[name] : null
  const free = (u, v) => inPlayArea(u, v) && !obstructed(u, v, 0.42)
  if (pose && free(pose[0], pose[1])) {
    const [u, v, a, b] = pose
    const heading = atan2(a - u, v - b)
    const lead = walkingLead.get(name)
    if (lead) {
      const x = u + lead * sin(heading),
        z = v - lead * cos(heading)
      if (free(x, z)) return { x, z, a: heading }
    }
    return { x: u, z: v, a: heading }
  }
  const building = preset && districtSelection(point)
  if (building) {
    const arrival = districtArrival(building, x, z)
    if (arrival && inPlayArea(arrival.x, arrival.z)) return arrival
  }
  const heading = target().a
  if (free(x, z)) return { x, z, a: heading }
  for (const radius of [1.5, 3, 5, 8, 12, 17, 23, 30, 40, 55, 70, 90, 120, 145]) {
    let best = null,
      score = Infinity
    for (let k = 0; k < 24; k++) {
      const angle = (k * TAU) / 24,
        u = x + radius * sin(angle),
        v = z + radius * cos(angle)
      if (!free(u, v)) continue
      const r = roadAt(u, v)
      const d = Math.abs(r.d - r.w / 2 - 1.6)
      if (!best || d < score) {
        score = d
        best = { x: u, z: v, a: atan2(x - u, v - z) }
      }
    }
    if (best) return best
  }
  return null
}

function moveSim(point = waypoint(), enterStreet = false, preserveVehicle = false) {
  const [name, x, z] = point
  if (!inPlayArea(x, z)) {
    notice('Outside the playable area')
    return false
  }
  const stayDriving = driving && preserveVehicle
  const landing = stayDriving ? arrivalRoad(x, z) : walkArrival(point)
  if (!landing || (stayDriving && hyp(landing.x - x, landing.z - z) > 150)) {
    notice('Pick a point closer to land or a street')
    return false
  }
  stop()
  if (!stayDriving) {
    const parking = arrivalRoad(landing.x, landing.z)
    if (parking && hyp(parking.x - landing.x, parking.z - landing.z) > 3.3)
      Object.assign(car, { x: parking.x, z: parking.z, a: parking.a })
    else if (hyp(car.x - landing.x, car.z - landing.z) < 3.3) {
      const offset = arrivalRoad(landing.x + sin(car.a) * 7, landing.z - cos(car.a) * 7)
      if (offset) Object.assign(car, { x: offset.x, z: offset.z, a: offset.a })
    }
  }
  driving = stayDriving
  Object.assign(target(), { x: landing.x, z: landing.z, a: landing.a })
  viewYaw = 0
  const building = districtSelection(point)
  viewPitch =
    landmarkPitch.get(name) ??
    (building
      ? clamp(building[0] * 0.006, 0.06, 0.235)
      : /Loyola/.test(name)
        ? 0.14
        : /Torre|Hotel|CVG/.test(name)
          ? 0.128
          : 0.035)
  clearPoint()
  normalMap()
  closeSearch()
  updateHud()
  savePosition()
  if (enterStreet) showMap(false)
  else {
    const [u, v] = projectMap(landing.x, landing.z)
    if (u < 55 || v < 180 || u > innerWidth - 90 || v > innerHeight - 109) {
      centerX = landing.x
      centerZ = landing.z
    }
    refreshMap()
  }
  notice(name || tr('Moved here'))
  return true
}

// Portrait is made once from the same dressed mesh as the street character.
// The atlas keeps it legible at every zoom without a second WebGL context.
// Drawing borrows the main canvas, so the caller repaints the map afterwards.
function simPortrait(T, renderer, avatar) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-0.57, 0.57, 0.57, -0.57, 0.1, 12)
  scene.background = new T.Color(0xc0eaff)
  const light = new T.DirectionalLight(0xffeed6, 2.5)
  light.position.set(-1, 2, -2)
  const sitter = avatar.clone()
  sitter.visible = true
  sitter.position.set(0, 0, 0)
  sitter.rotation.set(0, 0, 0)
  scene.add(sitter, new T.HemisphereLight(0xffffff, 0xffeace, 2.25), light)
  cam.position.set(0.77, 1.75, -3)
  cam.lookAt(0, 1.32, 0)
  return {
    ready: () => renderer.compileAsync(scene, cam),
    draw() {
      renderer.setPixelRatio(1)
      renderer.setSize(144, 144, false)
      renderer.render(scene, cam)
      $('simFace').getContext('2d').drawImage(renderer.domElement, 0, 0, 144, 144)
      simPin.classList.add('drawn')
    },
  }
}
const simPin = $('simPin')
let simDrag = null
function positionSim() {
  if (simDrag) return
  const p = target()
  const [x, y] = projectMap(p.x, p.z)
  const clipped = x < 31 || y < 75 || x > innerWidth - 31 || y > innerHeight - 27
  simPin.classList.toggle('outside', clipped)
  simPin.classList.toggle('inCar', driving)
  const a = clipped
    ? atan2(x - innerWidth / 2, innerHeight / 2 - y)
    : p.a - (inFlight() ? flightLens().heading : 0)
  const sx = clipped ? clamp(x, 42, innerWidth - 102) : x
  const sy = clipped ? clamp(y, innerWidth < 690 ? 266 : 222, innerHeight - 146) : y
  simPin.style.transform = `translate3d(${sx}px,${sy}px,0)`
  simPin.style.setProperty('--bearing', a + 'rad')
  $('simTag').textContent = tr(driving ? 'Car' : clipped ? 'Find me' : 'You')
  simPin.title = simPin.ariaLabel = tr('Drag to move your sim. Click to center.')
}
simPin.onpointerdown = (e) => {
  if (e.button !== 0 || simDrag) return
  e.preventDefault()
  simPin.setPointerCapture(e.pointerId)
  simDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
}
simPin.onpointermove = (e) => {
  if (!simDrag || simDrag.id !== e.pointerId) return
  if (!simDrag.moved && hyp(e.clientX - simDrag.x, e.clientY - simDrag.y) < 5) return
  simDrag.moved = true
  simPin.classList.add('moving')
  simPin.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`
}
function cancelSimDrag() {
  simPin.classList.remove('moving')
  simDrag = null
  refreshMap()
}
simPin.onpointerup = (e) => {
  if (!simDrag || simDrag.id !== e.pointerId) return
  const moved = simDrag.moved
  cancelSimDrag()
  if (!moved) return centerMap()
  moveSim(['', ...unprojectMap(e.clientX, e.clientY)], false, true)
}
simPin.onpointercancel = simPin.onlostpointercapture = () => {
  if (simDrag) cancelSimDrag()
}
simPin.onclick = (e) => {
  if (e.detail === 0) centerMap()
}

// Keyboard walking is screen-relative even after orbiting. Only redraw when
// moving, and allow the map to follow once the player approaches an edge.
function walkOnMap(dt) {
  if (issueView || !matches.hidden || simDrag) return
  if (driving) {
    if (!moving && !keys.KeyW && !keys.KeyS) return
    // Travel faster at map scale, preserving the street collision step size.
    const duration = dt * 1.65
    const count = Math.ceil(duration / 0.014)
    for (let i = 0; i < count; i++) tick(duration / count)
    const [u, v] = projectMap(car.x, car.z)
    if (
      u < innerWidth * 0.22 ||
      u > innerWidth * 0.78 ||
      v < innerHeight * 0.3 ||
      v > innerHeight * 0.7
    ) {
      centerX = car.x
      centerZ = car.z
    }
    refreshMap()
    return
  }
  const dx = Number(!!keys.KeyD) - Number(!!keys.KeyA),
    dz = Number(!!keys.KeyS) - Number(!!keys.KeyW)
  if (!dx && !dz) return
  const a = atan2(dx, -dz) + (inFlight() ? flightLens().heading : 0)
  const speed = keys.ShiftLeft || keys.ShiftRight ? 36 : 11
  player.a = a
  const steps = Math.ceil((dt * speed) / 0.35)
  for (let i = 0; i < steps; i++) {
    const x = player.x + (sin(a) * dt * speed) / steps,
      z = player.z - (cos(a) * dt * speed) / steps
    if (!stepBlocked(x, z, 0.32)) {
      player.x = x
      player.z = z
    }
  }
  const [u, v] = projectMap(player.x, player.z)
  if (u < 65 || u > innerWidth - 91 || v < 175 || v > innerHeight - 105) {
    centerX = player.x
    centerZ = player.z
  }
  refreshMap()
}
