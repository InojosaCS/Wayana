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
let raised = true,
  redraw = 0,
  hitLabels = [],
  searchIndex,
  highlight = -1
const mapPointers = new Map()
const mapLabels = {
  views: 'Switch views',
  locate: 'Locate me',
  tilt: 'Change map layer',
  orbit: 'Rotate view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  search: 'Search for a street or place',
  satellite: 'See this area in Google Maps',
  servicesMap: 'Show all five city issues',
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
    if (!full) return
    const flight = inFlight()
    $('big').classList.toggle('flight', flight)
    for (const [i, button] of [...$('flybar').children].entries()) {
      const p = tours3D[i]
      if (!p) continue
      button.setAttribute('aria-pressed', flight && hyp(centerX - p.x, centerZ - p.z) < 2)
    }
    $('imageryCredit').hidden = !flight
    $('orbit').hidden = !flight
    $('tilt').hidden = !scene3d?.aerial
    $('tilt').textContent = flight ? '2D' : '3D'
    $('flat').hidden = true
    if (flight) {
      drawStats(scene3d.aerial.render(), '3D')
      aerialOverlay()
    } else {
      drawAtlas()
      $('perf').textContent = '2D'
    }
    positionSim()
    const latitude = (8.296 - centerZ / 110595).toFixed(6),
      longitude = (-62.73 + centerX / 110163).toFixed(6)
    const zoom = clamp(Math.round(Math.log2(154800 * zoomLevel)), 11, 21)
    $('satellite').href =
      'https://www.google.com/maps/@?api=1&map_action=map&center=' +
      latitude +
      '%2C' +
      longitude +
      '&zoom=' +
      zoom +
      '&basemap=satellite'
    const scale = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
      .filter((d) => d * zoomLevel <= 110)
      .pop()
    $('ruler').textContent = metric(scale).replace('.0 km', ' km')
    $('ruler').style.width = scale * zoomLevel + 'px'
  })
}
function showMap(value) {
  if (!value) {
    overhead = false
    $('flat').hidden = !!scene3d
  }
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
    if (mapLayer) {
      mapLayer.canvas.width = 0
      mapLayer = null
    }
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
function toggleBuildings() {
  aerialMode = !aerialMode
  if (!aerialMode) scene3d?.aerial?.release()
  $('tilt').setAttribute('aria-pressed', aerialMode)
  refreshMap()
}
function limitMap() {
  const [x0, z0, x1, z1] = city.bounds
  centerX = clamp(centerX, x0, x1)
  centerZ = clamp(centerZ, z0, z1)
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
  if (zoomLevel >= 0.26) azimuth = atan2(sin(azimuth), cos(azimuth))
  zoomLevel = clamp(
    zoomLevel * k,
    Math.min((innerWidth - 100) / 19500, (innerHeight - 130) / 15700, 0.06),
    inFlight() ? 4.5 : 9
  )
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
  const selected = districtSelection(point)
  normalMap()
  closeSearch()
  if (id === -2) customPoint = point
  destination = id
  if (focus) {
    centerX = x
    centerZ = z
    zoomLevel = kind === 'district' ? 0.42 : Math.max(zoomLevel, 1.18)
    if (inFlight() && Object.hasOwn(viewpoints, name)) {
      const [u, v] = approaches[name]
      azimuth = atan2(u - x, v - z) + 0.29
      inclination = 54
      zoomLevel = clamp(Math.min(innerWidth, innerHeight) / 305, 1.24, 2.6)
    }
    if (inFlight() && selected && !Object.hasOwn(viewpoints, name)) {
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
    if (tour) {
      centerX = tour.x
      centerZ = tour.z
      azimuth = tour.yaw
      inclination = tour.tilt
      zoomLevel = tour.scale * Math.min(1.3, innerWidth / 650, innerHeight / 635)
    }
  }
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
  refreshMap()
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
  if (!touches(x, z, city.bounds)) return
  if (zoomLevel < 0.18) return markPoint([tr('Marked location'), x, z], -2, false)
  const b =
    (inFlight() && zoomLevel >= 0.65 && districtPick(x, z)) ||
    cell(x, z)[1].find((b) => touches(x, z, b.b) && inside(x, z, b[2]))
  if (b) {
    const site = districtModels.get(b)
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
    'el italo': 'centro italo venezolano',
    'centro comercial costa america': 'cc costa america',
    lagars: "lagar's",
    'universidad catolica andres bello': 'ucab guayana',
  }
  const key = foldName(query)
  const q = Object.hasOwn(aliases, key) ? aliases[key] : key
  if (!q) return sites.map((p, i) => [p, i])
  if (!searchIndex) {
    const entries = sites
      .map((p, i) => [p, i])
      .concat(
        highlights.map((p) => [p, -2]),
        [...districtModels]
          .filter(([, m]) => m.name)
          .map(([block, m]) => [districtPoint(block, m), -2]),
        landmarks.map((p) => [p, -2])
      )
    for (const [name, w, , coords] of city.roads)
      if (name && w >= 4) {
        const i = 2 * Math.floor(coords.length / 4)
        entries.push([
          [name, (coords[i - 2] + coords[i]) / 2, (coords[i - 1] + coords[i + 1]) / 2, 'road'],
          -2,
        ])
      }
    searchIndex = entries.map(([p, id]) => [p, id, foldName(p[0])])
  }
  const found = [],
    seen = new Set()
  for (const [p, id, key] of searchIndex) {
    const pos = key.indexOf(q)
    if (pos < 0 || !touches(p[1], p[2], city.bounds)) continue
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
  matches.hidden = false
  matches.replaceChildren()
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
    btn.onclick = () => markPoint(p, id)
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
  if (!matches.hidden && !$('finder').contains(e.target)) {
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
  const source =
    full && !inFlight() ? mapCanvas : !full && (overhead || !scene3d) ? $('flat') : scene3d.capture()
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const c = canvas.getContext('2d')
  c.drawImage(source, 0, 0)
  const credit =
    '© OpenStreetMap contributors' +
    (full && inFlight()
      ? '   ·   Contains modified Copernicus Sentinel data 2024 · Google Open Buildings v1 · Sentinel-2 2017–26'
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
  const tag = full ? (inFlight() ? 'aerial' : 'map') : 'street'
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

// Explore by neighbourhood landmark while keeping the campaign destination
// unchanged until a specific place is selected.
function browseCity() {
  closeSearch()
  modal('Puerto Ordaz', '100 places', '<div class="groups"></div><div class="placeList"></div>')
  const groups = popup.querySelector('.groups'),
    list = popup.querySelector('.placeList')
  const sections = new Set(highlights.map((p) => p[4]))
  function select(group) {
    for (const button of groups.children)
      button.setAttribute('aria-pressed', button.dataset.group === group)
    list.replaceChildren()
    const chosen = highlights.filter((p) => p[4] === group)
    const distance = ([, x, z]) => hyp(x - target().x, z - target().z)
    for (const point of chosen.sort((a, b) => distance(a) - distance(b))) {
      const row = document.createElement('button')
      row.innerHTML = icon('location', 20) + '<span></span><small></small>'
      row.querySelector('span').textContent = point[0]
      row.querySelector('small').textContent = metric(distance(point))
      row.title = tr('View on map')
      row.onclick = () => {
        popup.close()
        markPoint(point)
      }
      list.appendChild(row)
    }
    list.scrollTop = 0
  }
  for (const group of sections) {
    const button = document.createElement('button')
    button.dataset.group = group
    button.textContent = tr(group)
    button.onclick = () => select(group)
    groups.appendChild(button)
  }
  select('Shopping')
}
