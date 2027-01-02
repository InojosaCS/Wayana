// Map coordinates and game positions both use metres east and south of the same origin.
const projectMap = (x, z) =>
  inFlight()
    ? flightProject(x, z)
    : [innerWidth / 2 + (x - centerX) * zoomLevel, innerHeight / 2 + (z - centerZ) * zoomLevel]
const unprojectMap = (u, v) =>
  inFlight()
    ? flightPick(u, v)
    : [centerX + (u - innerWidth / 2) / zoomLevel, centerZ + (v - innerHeight / 2) / zoomLevel]
const mapCanvas = $('big'),
  search = $('search'),
  matches = $('matches')
let redraw = 0,
  hitLabels = [],
  searchIndex,
  highlight = -1
const mapPointers = new Map()
const mapLabels = {
  views: 'Switch views',
  locate: 'Locate me',
  orbit: 'Rotate view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  search: 'Search for a street or place',
  servicesMap: 'Show city issues',
  big: 'City map',
}
for (const node of document.querySelectorAll('[data-symbol]'))
  node.innerHTML = icon(node.dataset.symbol, 21)
function updateMapUI() {
  for (const [id, text] of Object.entries(mapLabels)) $(id).title = $(id).ariaLabel = tr(text)
  search.placeholder = tr('Search Puerto Ordaz')
  updateIssues()
  refreshMap()
}
function refreshMap() {
  if (!full || redraw) return
  redraw = requestAnimationFrame(() => {
    redraw = 0
    if (!full || raceStartedAt !== null) return
    const flight = inFlight()
    $('big').classList.toggle('flight', flight)
    $('imageryCredit').hidden = !flight
    if (!flight) return
    const drawn = scene3d.aerial.render()
    drawStats(drawn, '3D')
    if (drawn) rehearsal.resume()
    aerialOverlay()
    positionSim()
    positionRacePin()
    const scale = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
      .filter((d) => d * zoomLevel <= 110)
      .pop()
    $('ruler').textContent = metric(scale).replace('.0 km', ' km')
    $('ruler').style.width = scale * zoomLevel + 'px'
  })
}
function showMap(value) {
  if (full === value) {
    if (value) centerMap()
    return
  }
  stop()
  drag = null
  mapPointers.clear()
  closeSearch()
  full = value
  scene3d?.resize()
  $('atlas').hidden = !value
  $('hud').hidden = value
  $('toStreet').setAttribute('aria-pressed', !value)
  $('toMap').setAttribute('aria-pressed', value)
  if (value) {
    centerMap()
    const [name, x, z] = waypoint()
    if (name && hyp(target().x - x, target().z - z) > 16) markPoint(waypoint(), destination, false)
  } else {
    issueView = false
    $('imageryCredit').hidden = true
    scene3d?.aerial?.release()
    updateHud()
    savePosition()
  }
}
function normalMap() {
  issueView = false
  $('issueDesk').hidden = true
}
function centerMap() {
  normalMap()
  closeSearch()
  $('mapDetail').hidden = true
  centerX = target().x
  centerZ = target().z
  zoomLevel = inFlight() ? clamp(innerWidth / 890, 1.05, 1.68) : driving ? 0.87 : 1.38
  refreshMap()
}
// Constrain the visible ground, not just the crosshair. Project a small
// octagon inside the viewport through the same lens used for picking.
// The remaining strip gives context beyond a road or river at the edge.
const mapInset = [
  [0.11, 0.5],
  [0.89, 0.5],
  [0.5, 0.12],
  [0.5, 0.88],
  [0.24, 0.24],
  [0.76, 0.24],
  [0.24, 0.76],
  [0.76, 0.76],
]
function edgeCorrection(x, z) {
  let best = Infinity,
    dx = 0,
    dz = 0
  const p = playPerimeter
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j],
      az = p[j + 1],
      u = p[i] - ax,
      v = p[i + 1] - az
    const t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v), 0, 1)
    const a = ax + t * u - x,
      b = az + t * v - z,
      d = a * a + b * b
    if (d < best) {
      best = d
      dx = a
      dz = b
    }
  }
  return [dx, dz]
}
function limitMap() {
  zoomLevel = Math.max(zoomLevel, minimumMapScale())
  const lens = inFlight() ? flightLens() : null
  const probes = mapInset.map(([u, v]) => {
    const [x, z] = lens
      ? flightPick(u * innerWidth, v * innerHeight, lens)
      : unprojectMap(u * innerWidth, v * innerHeight)
    return [x - centerX, z - centerZ]
  })
  // Translation preserves the projected offsets. Resolve the largest
  // violation first, then the other side of a corner. Only runs on input.
  for (let pass = 0; pass < 24; pass++) {
    let dx = 0,
      dz = 0
    for (const [u, v] of probes) {
      const x = centerX + u,
        z = centerZ + v
      if (inPlayArea(x, z)) continue
      const [a, b] = edgeCorrection(x, z)
      if (a * a + b * b > dx * dx + dz * dz) {
        dx = a
        dz = b
      }
    }
    if (dx * dx + dz * dz < 0.0001) break
    centerX += dx
    centerZ += dz
  }
  refreshMap()
}
function panMap(dx, dy) {
  const [x, z] = unprojectMap(innerWidth / 2 + dx, innerHeight / 2 + dy)
  centerX = x
  centerZ = z
  limitMap()
}
function mapZoom(k, u = innerWidth / 2, v = innerHeight / 2) {
  const [x, z] = unprojectMap(u, v)
  const scale = clamp(zoomLevel * k, minimumMapScale(), inFlight() ? 4.5 : 9)
  if (scale === zoomLevel) return
  if (zoomLevel >= minimumMapScale() + 0.185) azimuth = atan2(sin(azimuth), cos(azimuth))
  zoomLevel = scale
  const [newX, newZ] = unprojectMap(u, v)
  centerX += x - newX
  centerZ += z - newZ
  limitMap()
}
function pin(i) {
  markPoint(sites[i], i)
}
function markPoint(point, id = -2, focus = true) {
  const [name, x, z, kind] = point
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  const selected = districtSelection(point)
  normalMap()
  closeSearch()
  if (id === -2) customPoint = point
  destination = id
  if (focus) {
    centerX = x
    centerZ = z
    zoomLevel = Math.max(zoomLevel, 1.18)
    if (kind === 'district') {
      zoomLevel = Math.max(innerWidth / 1800, innerHeight / 1050)
      azimuth = 0
      inclination = 40
    }
    if (inFlight() && Object.hasOwn(approaches, name)) {
      const [u, v] = approaches[name]
      azimuth = atan2(u - x, v - z) + 0.29
      inclination = 54
      const framing = landmarkFraming.get(name)
      zoomLevel = clamp(Math.min(innerWidth, innerHeight) / (framing?.[2] ?? 305), 1.24, 4.4)
      if (framing) {
        centerX = framing[0]
        centerZ = framing[1]
        azimuth = framing[3]
        inclination = framing[4]
      }
    }
    if (inFlight() && selected && !Object.hasOwn(approaches, name)) {
      const [l, t, r, b] = selected.b
      const mx = (l + r) * 0.5,
        mz = (t + b) * 0.5
      azimuth = atan2(x - mx, z - mz) + 0.19
      inclination = 53
      const shift = aerialHeight(selected[0]) * 0.52
      centerX = mx - shift * sin(azimuth)
      centerZ = mz - shift * cos(azimuth)
      zoomLevel = clamp(
        Math.min(innerWidth, innerHeight) / (105 + shift * 2 + Math.max(r - l, b - t)),
        1.4,
        4.3
      )
    }
    const tour = inFlight() && tours3D.find((p) => p.site === id || p.name === name)
    if (tour && !landmarkFraming.has(name)) {
      centerX = tour.x
      centerZ = tour.z
      azimuth = tour.yaw
      inclination = tour.tilt
      zoomLevel = tour.scale * Math.min(1.3, innerWidth / 650, innerHeight / 635)
    }
  }
  renderPoint(point, id, selected)
  if (focus && kind === 'district') limitMap()
  else refreshMap()
}
function renderPoint(point, id, selected = districtSelection(point)) {
  const [name, x, z] = point
  const details = $('mapDetail')
  details.hidden = false
  details.innerHTML = `<span data-symbol="location">${icon('location', 26)}</span><div><small></small><strong></strong></div><button id="moveHere" onclick="moveSim()">${tr('Move here')}</button><button id="foot" onclick="visitOnFoot()">${tr('On foot')}</button><button id="travel" onclick="travelToPoint()">${tr('Drive')}</button><button class="dismiss" onclick="clearPoint()" aria-label="${tr('Remove waypoint')}">${icon('close', 19)}</button>`
  details.querySelector('strong').textContent = name
  details.querySelector('div').onclick = () => markPoint(point, id)
  details.querySelector('div').title = tr('Map location')
  details.querySelector('small').textContent =
    (selected ? tr('Building') + ' · ≈' + Math.round(selected[0]) + ' m' : tr('Waypoint')) +
    ' · ' +
    metric(hyp(target().x - x, target().z - z))
}
function clearPoint() {
  customPoint = null
  destination = -3
  $('mapDetail').hidden = true
  refreshMap()
}
function driveAltaVista() {
  clearPoint()
  stop()
  const route = city.roads.find(([name, , , p]) => name === 'Carrera Guri' && p[1] > 360 && p[3] < 0)
  const [x, z, u, v] = route[3]
  const a = atan2(u - x, z - v)
  Object.assign(car, {
    x: x + ((351 - z) * (u - x)) / (v - z) + 1.68 * cos(a),
    z: 351 + 1.68 * sin(a),
    a,
  })
  viewYaw = 0
  viewPitch = 0.055
  driving = true
  hoodView = false
  showMap(false)
  notice('Carrera Guri · V — Camera')
}
function travelToPoint() {
  const [name, x, z] = waypoint()
  if (name === 'Alta Vista' || name === 'Carrera Guri') return driveAltaVista()
  if (name?.includes('Loyola') && Object.hasOwn(approaches, name)) {
    stop()
    Object.assign(car, { x: 1856.6, z: -363.6, a: Math.PI / 2 })
    Object.assign(player, car)
    driving = true
    hoodView = false
    viewYaw = -0.06
    viewPitch = 0.06
    showMap(false)
    return
  }
  relocate(x, z, true)
  if (full) return
  const left = hyp(x - car.x, z - car.z)
  notice(name + (left > 135 ? ' · Last ' + metric(left) + ' on foot' : ''))
}
function inspectMap(u, v) {
  for (const [x0, z0, x1, z1, point, id] of hitLabels) {
    if (u >= x0 && v >= z0 && u <= x1 && v <= z1) return markPoint(point, id)
  }
  const [x, z] = unprojectMap(u, v)
  if (!inPlayArea(x, z)) return notice('Outside the playable area')
  if (zoomLevel < 0.18) return markPoint([tr('Marked location'), x, z], -2, false)
  const b =
    (inFlight() && zoomLevel >= 0.65 && districtPick(x, z)) ||
    cell(x, z)[1].find((b) => touches(x, z, b.b) && inside(x, z, b[2]))
  if (b) {
    const site = districtModels.get(b)
    const campus = campusDestinations.get(b)
    if (campus) return markPoint(campus)
    if (site?.name) return markPoint(districtPoint(b, site), -2, false)
    const named = landmarks.find(([, px, pz]) => touches(px, pz, b.b) && inside(px, pz, b[2]))
    if (named) return markPoint(named)
    if (site) return markPoint(districtPoint(b, site), -2, false)
  }
  const r = roadAt(x, z, cell(x, z)[0], 0, true)
  markPoint([r.d < 85 ? r.name : tr('Marked location'), x, z], -2, false)
}

// Defer normalizing several thousand names until someone uses search.
function foldName(s) {
  return s
    .normalize('NFD')
    .replace(/[’‘]/g, "'")
    .replace(/[\u0300-\u036f.]/g, '')
    .toLowerCase()
    .trim()
}
function findPlaces(query) {
  const aliases = {
    sprint: 'pique',
    ucab: 'ucab guayana',
    ibero: 'colegio iberoamericano',
    'ibero americano': 'colegio iberoamericano',
    'entrada ucab': 'entrada de la ucab guayana',
    'modulos ucab': 'modulos de la ucab',
    'ucab padel': 'padel ucab',
    'colegio ibero americano': 'colegio iberoamericano',
    'los proseres': 'colegio los proceres',
    'torres loefling': 'residencias loefling plaza',
    'loefling plaza': 'residencias loefling plaza',
    'loflin towers': 'residencias loefling plaza',
    'colegio gonzalo mendez': 'gonzalo mendez ii',
    'torre loefling': 'residencias loefling plaza',
    'torres loflin': 'residencias loefling plaza',
    'torre loflin': 'residencias loefling plaza',
    loflin: 'residencias loefling plaza',
    'gonzalo mendez': 'gonzalo mendez ii',
    loyola: 'colegio loyola gumilla',
    'plaza de los tubos': 'monumento de las grapas',
    'plaza benvenuto barsanti': 'monumento de las grapas',
    villalatina: 'villa latina',
    'urb villa latina': 'villa latina',
    'urbanizacion villa latina': 'villa latina',
    'villa latina los olivos': 'villa latina',
    'plaza navidad': 'plaza de la navidad',
    'plaza la navidad': 'plaza de la navidad',
    'parque la navidad': 'plaza de la navidad',
    'parque de la navidad': 'plaza de la navidad',
    'el italo': 'centro italo venezolano',
    'piscina del italo': 'piscinas del italo',
    'club italo': 'centro italo venezolano',
    'colegio loyola gumila': 'colegio loyola gumilla',
    'estadio cachamay': 'cte cachamay',
    'centro comercial costa america': 'cc costa america',
    lagars: "lagar's",
    'universidad catolica andres bello': 'ucab guayana',
  }
  const key = foldName(query)
  const q = Object.hasOwn(aliases, key) ? aliases[key] : key
  if (!q) return []
  if (!searchIndex) {
    const entries = sites
      .map((p, i) => [p, i])
      .concat(
        [...extraDestinations.values()].map((p) => [p, -2]),
        highlights.map((p) => [p, -2]),
        [...secondaryViews.values()].map((p) => [p, -2]),
        [...districtModels]
          .filter(([, m]) => m.name)
          .map(([block, m]) => [districtPoint(block, m), -2]),
        landmarks.map((p) => [p, -2])
      )
    entries.push([['Pique · Avenida Loefling', 2515.9, 1256.3, 'race'], -2])
    for (const [name, w, , coords] of city.roads)
      if (name && w >= 4) {
        const i = 2 * Math.floor(coords.length / 4)
        entries.push([
          [name, (coords[i - 2] + coords[i]) / 2, (coords[i - 1] + coords[i + 1]) / 2, 'road'],
          -2,
        ])
      }
    searchIndex = entries
      .filter(([[, x, z]]) => inPlayArea(x, z))
      .map(([p, id]) => [p, id, foldName(p[0])])
  }
  const found = [],
    seen = new Set()
  for (const [p, id, key] of searchIndex) {
    const pos = key.indexOf(q)
    if (pos < 0) continue
    const distance = hyp(p[1] - target().x, p[2] - target().z)
    found.push([
      p,
      id,
      (key === q ? -2 : pos === 0 ? -1 : 0) +
        (id >= 0
          ? -0.5
          : Object.hasOwn(viewpoints, p[0])
            ? -0.28
            : districtSelection(p)
              ? -0.14
              : 0) +
        key.length * 0.001 +
        distance * 0.000001,
      key,
      distance,
    ])
  }
  const result = []
  for (const row of found.sort((a, b) => a[2] - b[2])) {
    const [p, id, , key] = row
    if (seen.has(key)) continue
    if (id >= 0 || p[3] === 'road') seen.add(key)
    if (result.some(([o, , , k]) => key === k && hyp(o[1] - p[1], o[2] - p[2]) < 150)) continue
    result.push(row)
    if (result.length === 12) break
  }
  return result
}
function closeSearch() {
  search.blur()
  search.value = ''
  matches.hidden = true
  matches.replaceChildren()
  highlight = -1
}
function showMatches() {
  highlight = -1
  matches.replaceChildren()
  matches.hidden = !search.value.trim()
  if (matches.hidden) return
  for (const [p, id, , , distance] of findPlaces(search.value)) {
    const [name, , , kind] = p,
      btn = document.createElement('button')
    btn.innerHTML = icon('location', 20) + '<span></span><small></small>'
    btn.querySelector('span').textContent = name
    btn.querySelector('small').textContent =
      id >= 0
        ? kind
        : metric(distance) +
          ' · ' +
          tr(
            kind === 'district'
              ? 'Neighborhood'
              : kind === 'road'
                ? 'Street'
                : kind === 'building'
                  ? 'Building'
                  : 'Landmark'
          )
    btn.onclick = () => {
      if (p[3] === 'race') {
        closeSearch()
        $('racePin').click()
      } else markPoint(p, id)
    }
    matches.appendChild(btn)
  }
  if (!matches.children.length) matches.textContent = tr('No places found')
  matches.scrollTop = 0
}
search.oninput = search.onfocus = showMatches
search.onkeydown = (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearch()
    return
  }
  let nodes = matches.children
  if (e.key === 'Enter') {
    e.preventDefault()
    nodes[Math.max(0, highlight)]?.click()
    return
  }
  if (!nodes.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
  e.preventDefault()
  nodes[highlight]?.classList.remove('highlight')
  highlight = (highlight + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length
  nodes[highlight].classList.add('highlight')
  nodes[highlight].scrollIntoView({ block: 'nearest' })
}
document.addEventListener('pointerdown', (e) => {
  if ((!matches.hidden || document.activeElement === search) && !$('finder').contains(e.target)) {
    tap = null
    closeSearch()
  }
})
let tap
function pointerPair() {
  const [[x, y], [u, v] = [x, y]] = [...mapPointers.values()]
  return [(x + u) / 2, (y + v) / 2, hyp(u - x, v - y)]
}
mapCanvas.oncontextmenu = (e) => e.preventDefault()
mapCanvas.onpointerdown = (e) => {
  if (e.altKey && e.button === 0) {
    moveSim(['', ...unprojectMap(e.clientX, e.clientY)], false, true)
    return
  }
  if (e.button !== 0 && !(inFlight() && e.button === 2)) return
  mapCanvas.setPointerCapture(e.pointerId)
  mapPointers.set(e.pointerId, [e.clientX, e.clientY])
  tap = e.button === 0 && mapPointers.size === 1 ? [e.clientX, e.clientY] : null
}
mapCanvas.onpointermove = (e) => {
  if (!mapPointers.has(e.pointerId)) return
  if (tap && hyp(e.clientX - tap[0], e.clientY - tap[1]) < 4) return
  tap = null
  const [x, y, d] = pointerPair()
  mapPointers.set(e.pointerId, [e.clientX, e.clientY])
  const [u, v, r] = pointerPair()
  if (inFlight() && (e.buttons === 2 || e.shiftKey)) {
    setHeading((u - x) * 0.006, (v - y) * 0.24)
    return
  }
  const [wx, wz] = unprojectMap(x, y),
    [nx, nz] = unprojectMap(u, v)
  centerX += wx - nx
  centerZ += wz - nz
  limitMap()
  if (d > 2 && r > 2) mapZoom(r / d, u, v)
}
mapCanvas.onpointerup = (e) => {
  if (!mapPointers.delete(e.pointerId)) return
  if (tap) inspectMap(e.clientX, e.clientY)
  tap = null
}
mapCanvas.onpointercancel = mapCanvas.onlostpointercapture = (e) => {
  if (mapPointers.delete(e.pointerId)) tap = null
}
mapCanvas.onwheel = (e) => {
  e.preventDefault()
  mapZoom(
    Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1) * (e.ctrlKey ? 0.01 : 0.0025), -1, 1)),
    e.clientX,
    e.clientY
  )
}

// Encode only on request. Reading the WebGL canvas in the render turn avoids
// keeping a full-resolution drawing buffer alive during normal gameplay.
function savePhoto() {
  if (!scene3d) return
  const source = scene3d.capture()
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const c = canvas.getContext('2d')
  c.drawImage(source, 0, 0)
  const credit =
    '© OpenStreetMap contributors' +
    (full && inFlight()
      ? '   ·   Contains modified Copernicus Sentinel data 2024 · Google Open Buildings v1 & v3 · Sentinel-2 2017–26'
      : '')
  const size = Math.max(11, Math.round(canvas.width / 115))
  c.font = size + 'px Arial'
  c.fillStyle = '#0c2033af'
  c.fillRect(
    0,
    canvas.height - size * 2,
    Math.min(canvas.width, c.measureText(credit).width + 24),
    size * 2
  )
  c.fillStyle = '#fff'
  c.fillText(credit, 10, canvas.height - size * 0.6, canvas.width - 20)
  const tag = full ? 'aerial' : 'street'
  canvas.toBlob(
    (blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'puerto-ordaz-' + tag + '.jpg'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    },
    'image/jpeg',
    0.93
  )
}
