const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict')
const source = [
  'campaign',
  'engine',
  'map',
  'infill',
  'district-data',
  'district',
  'outskirts',
  'rooflines',
  'neighbourhoods',
  'villa-roads',
  'villa-latina',
  'residential-roads',
  'streets',
  'streetscape-data',
  'streetside-data',
  'streetside',
  'streetscape',
  'grounds-data',
  'grounds',
  'loyola',
  'italo',
  'navidad',
  'villa-plaza',
  'plaza-art',
  'recreation',
  'parking',
  'facilities',
  'places',
  'guide',
  'arrivals',
  'corridors',
  'landmark-models',
  'city-views',
  'facades',
  'towers',
  'profiles',
  'frontages',
  'public-spaces',
  'buildings',
  'elevations',
  'alta-vista',
  'north-avenues',
  'east-avenues',
  'west-avenues',
  'more-avenues',
  'paseo-avenues',
  'architecture',
  'education-data',
  'education',
  'campuses',
  'height-data',
  'height-corrections',
  'facade-data',
  'residential-facades',
  'housing',
  'saltos',
  'region',
  'issues',
  'aerial',
  'atlas',
  'mobility',
  'cartography',
]
  .map((file) => fs.readFileSync('game/' + file + '.js', 'utf8'))
  .join('\n')
// Use the actual movement, coordinate and input functions. Draw calls are deferred by RAF.
const elements = new Map()
function element(id) {
  if (!elements.has(id))
    elements.set(id, {
      classList: { toggle() {} },
      setAttribute(k, v) {
        this[k] = String(v)
      },
      replaceChildren() {},
      blur() {},
      querySelector() {
        return {}
      },
    })
  return elements.get(id)
}
const play = fs.readFileSync('game/play.js', 'utf8')
const positions = play.slice(
  play.indexOf('function resetStreet()'),
  play.indexOf('\ntry {\n  restorePosition')
)
vm.runInNewContext(source + '\n' + positions + '\n(' + verify.toString() + ')()', {
  assert,
  console,
  innerWidth: 1366,
  innerHeight: 768,
  document: { getElementById: element, querySelectorAll: () => [], addEventListener() {} },
  requestAnimationFrame: () => 1,
  notice() {},
  updateHud() {},
  localStorage: { setItem() {} },
  tr: (s) => s,
  icon: () => '',
  drag: null,
  nightShift: { leave() {} },
})
function verify() {
  const start = JSON.stringify([car, player])
  for (const inCar of [false, true]) {
    driving = inCar
    keys.KeyW = true
    showMap(true)
    assert.equal(full, true)
    assert.equal($('atlas').hidden, false)
    assert.equal($('toMap')['aria-pressed'], 'true')
    assert(!keys.KeyW)
    assert.deepEqual(projectMap(target().x, target().z), [innerWidth / 2, innerHeight / 2])
    let [x, z] = unprojectMap(352, 278)
    mapZoom(1.4, 352, 278)
    const [u, v] = projectMap(x, z)
    assert(hyp(u - 352, v - 278) < 1e-6)
    panMap(150, -40)
    showMap(false)
    assert.equal($('toStreet')['aria-pressed'], 'true')
    assert.equal(JSON.stringify([car, player]), start)
    assert.equal(driving, inCar)
  }
  const parked = { ...car }
  Object.assign(car, { x: -268, z: 44, a: 1.226 })
  showMap(true)
  matches.hidden = true
  keys.KeyW = true
  for (let frame = 0; frame < 20; frame++) walkOnMap(0.05)
  assert(car.x > -258 && speed > 14, 'Drive at map scale')
  keys.KeyW = false
  keys.Space = true
  for (let frame = 0; frame < 10; frame++) walkOnMap(0.05)
  assert.equal(speed, 0)
  showMap(false)
  Object.assign(car, parked)
  for (const aerial of [false, true]) {
    scene3d = aerial ? { aerial: { release() {} }, resize() {} } : null
    azimuth = Math.PI * 0.7
    inclination = 61
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [751, 854],
      [1366, 768],
      [1920, 1080],
      [3840, 2160],
    ]) {
      innerWidth = width
      innerHeight = height
      showIssues()
      assert.equal(issueSites.length, 4)
      assert.equal(issueSites.length, cityCases.length)
      for (const i of issueSites) {
        const [, x, z] = sites[i],
          [u, v] = projectMap(x, z)
        assert(u >= 48 && u <= width - 48 && v >= 70 && v <= height - 70, sites[i][0])
      }
    }

    showMap(false)
  }
  // Regress the portrait layout with the mayor near the health and
  // utilities pins. Check the drawn labels, not just map coordinates.
  for (const [width, height] of [
    [320, 640],
    [390, 844],
  ]) {
    innerWidth = width
    innerHeight = height
    scene3d = { aerial: { release() {} }, resize() {} }
    azimuth = 0
    inclination = 54
    showIssues()
    const pins = ($('mapPins').children = issueSites.map(() => ({
      style: {},
      classList: { toggle() {} },
    })))
    const [px, py] = projectMap(548, 1392)
    const ctx = { beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }
    positionIssues(ctx, () => {}, px, py, width, height, zoomLevel)
    const prior = []
    for (const pin of pins) {
      const u = parseFloat(pin.style.left),
        v = parseFloat(pin.style.top)
      assert(!pin.hidden && u >= 46 && u <= width - 46 && v >= 205 && v <= height - 188)
      assert(Math.abs(u - px) >= 80 || v <= py - 110 || v >= py + 57, 'Clear of the mayor')
      assert(
        prior.every(([x, y]) => Math.abs(u - x) >= 92 || Math.abs(v - y) > 71),
        'Separate labels'
      )
      prior.push([u, v])
    }
    showMap(false)
  }
  innerWidth = 1366
  innerHeight = 768
  showMap(true)
  driveAltaVista()
  assert(driving && !full && !hoodView)
  assert(!obstructed(car.x, car.z, 1))
  assert.equal(roadAt(car.x, car.z).name, 'Carrera Guri')
  const entry = roadAt(car.x, car.z)
  assert(entry.d > 1 && entry.d < 2)
  Object.assign(car, JSON.parse(start)[0])
  driving = false
  let releases = 0
  scene3d = {
    aerial: {
      release() {
        releases++
      },
    },
    resize() {},
  }
  for (const tour of tours3D) {
    showMap(true)
    flyTo(tours3D.indexOf(tour))
    assert.equal(waypoint()[0], tour.name)
    const [x, z] = unprojectMap(351, 275)
    mapZoom(1.2, 351, 275)
    const [u, v] = projectMap(x, z)
    assert(hyp(u - 351, v - 275) < 1e-6)
    showMap(false)
    assert.equal(JSON.stringify([car, player]), start)
  }
  assert.equal(releases, tours3D.length)
  showMap(true)
  assert(Number.isFinite(flightLens().heading))
  showMap(false)
  scene3d = null
  for (const name of [
    'Calle Cuchivero',
    'Torre Caura',
    'Plaza del Hierro',
    'Mercado de Unare',
    'Orinokia Mall',
  ]) {
    const [p, id] = findPlaces(name)[0]
    assert.equal(p[0], name)
    markPoint(p, id)
    assert.equal(waypoint()[0], name)
    assert.equal(JSON.stringify([car, player]), start)
  }
  for (const [query, name] of [
    ['lagars', "Lagar's Restobar"],
    ['Lagar’s', "Lagar's Restobar"],
    ['civeta', 'Civeta Café'],
    ['universidad catolica andres bello', 'UCAB Guayana'],
    ['parque la navidad', 'Plaza de la Navidad'],
    ['plaza navidad', 'Plaza de la Navidad'],
    ['el italo', 'Centro Ítalo Venezolano'],
    ['club italo', 'Centro Ítalo Venezolano'],
    ['piscinas del italo', 'Piscinas del Ítalo'],
    ['ucab', 'UCAB Guayana'],
    ['colegio loyola gumila', 'Colegio Loyola Gumilla'],
    ['entrada del loyola', 'Entrada del Loyola'],
    ['capilla del loyola', 'Capilla del Loyola'],
    ['patio del loyola', 'Patio del Loyola'],
    ['estadio cachamay', 'CTE Cachamay'],
    ['centro comercial costa america', 'C.C. Costa América'],
  ]) {
    assert.equal(findPlaces(query)[0][0][0], name)
    assert(Object.hasOwn(approaches, name))
  }
  // When a named POI and its building coexist, arrival should face the
  // visible entrance. A generic pin may be on the other side of the wall.
  for (const name of ['Torre Maxys', 'Torre Guayana', 'Residencias Grand Palms']) {
    const [point] = findPlaces(name)[0]
    assert.equal(districtSelection(point), city.blocks[point[4]])
    const pose = walkArrival(point)
    assert(hyp(point[1] - pose.x, point[2] - pose.z) > 5, name)
  }
  let entrances = 0
  for (const [block, m] of districtModels) {
    if (!m.name) continue
    const point = districtPoint(block, m)
    const pose = walkArrival(point)
    assert(pose && !obstructed(pose.x, pose.z, 0.42), m.name)
    if (!Object.hasOwn(approaches, m.name)) {
      assert(districtArrival(block, point[1], point[2]), m.name)
    }
    entrances++
  }
  assert.equal(entrances, 135)
  console.log(entrances, 'named buildings with walkable approaches')
  assert.equal(findPlaces('plaza bolivar').length, 0)
  assert.equal(findPlaces('san felix').length, 0)
  assert.equal(findPlaces('nosuchplace000').length, 0)
  assert.equal(findPlaces('   ').length, 0)
  clearPoint()
  assert.equal(waypoint()[1], target().x)
  assert(region.rivers.length > 100)
  assert(landmarks.length > 2800)
  // Keep the broad survey available to the original camera review. A
  // campaign arrival has the additional requirement of staying in bounds.
  let available = 0
  const survey = (x, z) => touches(x, z, city.bounds)
  for (const [name, x, z] of landmarks) {
    const r = arrivalRoad(x, z, survey)
    assert(r && Number.isFinite(r.x) && Number.isFinite(r.z) && !blocked(r.x, r.z, 1), name)
    if (!inPlayArea(x, z)) {
      assert.equal(arrivalRoad(x, z), null, name)
      continue
    }
    const drop = arrivalRoad(x, z)
    assert(drop && inPlayArea(drop.x, drop.z) && !obstructed(drop.x, drop.z, 1), name)
    available++
  }
  assert.equal(available, 2101)
  for (const [name, x, z] of sites) assert(inPlayArea(x, z), name)
  for (const [index, slot] of issueSites.entries())
    assert([sites[slot][0], sites[slot][3]].includes(cityCases[index].place))
  console.log(available, 'campaign search locations with reachable parking')
  showMap(true)
  markPoint(['Test', -65, -24])
  assert(moveSim() && full && !driving && !eyeLevel)
  const origin = { ...player }
  const beforeMove = JSON.stringify([player, car])
  assert(!moveSim(['', city.bounds[0] - 350, 100]))
  assert.equal(JSON.stringify([player, car]), beforeMove)
  matches.hidden = true
  keys.KeyW = true
  walkOnMap(0.05)
  assert(hyp(player.x - origin.x, player.z - origin.z) > 0.4)
  driving = true
  assert(moveSim(['', -61, -28], false, true))
  assert(full && driving && !obstructed(car.x, car.z, 1))
  eyeLevel = true
  assert(moveSim(['Hotel Plaza Merú', -798, 113], true))
  assert(!full && eyeLevel && !driving && !obstructed(player.x, player.z, 0.38))
  assert.equal(new Set(highlights.map((p) => p[0])).size, 100)
  showMap(true)
  for (const point of highlights) {
    const [name, x, z] = point
    assert.equal(findPlaces(name)[0][0][0], name)
    markPoint(point)
    assert(moveSim(), name)
    assert(full && !driving && !obstructed(player.x, player.z, 0.38), name)
    assert(hyp(player.x - x, player.z - z) < 205, name)
    assert(arrivalRoad(x, z), name)
  }
  for (const [hash, point] of secondaryViews) {
    assert.equal(findPlaces(point[0])[0][0], point, hash)
    assert(walkArrival(point), hash)
  }
  for (const query of [
    'Villa Latina',
    'villalatina',
    'Urbanización Villa Latina',
    'Urb. Villa Latina',
    'Villa Latina Los Olivos',
  ]) {
    assert.equal(findPlaces(query)[0][0], secondaryViews.get('#villa-latina'), query)
  }
  function checkRoute(radius, points) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i],
        n = Math.ceil(hyp(c - a, d - b) * 4)
      for (let j = 0; j <= n; j++) {
        const u = a + ((c - a) * j) / n,
          v = b + ((d - b) * j) / n
        const x = -602 + u * cos(0.345) + v * sin(0.345),
          z = -268.1 - u * sin(0.345) + v * cos(0.345)
        assert(!obstructed(x, z, radius), 'Ibero route ' + [u, v])
        if (radius > 0.65) assert(roadAt(x, z).d < 3.5, 'Pickup road ' + [u, v])
      }
    }
  }
  checkRoute(0.99, [
    [-90, -145],
    [-82, -142],
    [-68, -142],
    [-62, -136],
    [-62, -22],
  ])
  checkRoute(0.99, [
    [-62, -68],
    [-56, -62],
    [-39, -62],
    [-34, -57],
    [-34, -7],
    [-46, -7],
  ])
  checkRoute(0.42, [
    [-40, -165],
    [-51, -154],
    [-68, -154],
    [-68, -48],
    [-39, -48],
    [-39, 2],
    [0, 2],
    [0, -12],
  ])
  checkRoute(0.42, [
    [-68, -78],
    [-130, -78],
  ])
  const ibero = secondaryViews.get('#ibero-patio')
  const patio = walkArrival(ibero)
  assert.equal(patio.x, approaches[ibero[0]][0])
  assert(obstructed(patio.x, patio.z, 0.99))
  for (let t = -12; t < 25; t += 0.2) {
    assert(
      !obstructed(-602 - t * sin(0.345), -268.1 - t * cos(0.345), 0.42),
      'Ibero pedestrian aisle ' + t
    )
  }
  for (const [id, name, x, z, tx, tz, pitch] of campusViews) {
    const point = secondaryViews.get('#' + id)
    assert.equal(point[0], name)
    assert.equal(findPlaces(name)[0][0], point)
    showMap(true)
    markPoint(point)
    assert(moveSim(point, true), name)
    assert(!full && !driving && player.x === x && player.z === z, name)
    assert.equal(viewPitch, pitch)
    assert.equal(player.a, Math.atan2(tx - x, z - tz))
    assert(walkingRadius(player, sin(player.a), -cos(player.a)) > 2, name)
    showMap(true)
    markPoint(point)
    travelToPoint()
    assert(driving && !full && !obstructed(car.x, car.z, 1), name)
    if (id === 'ibero-recogida') assert(hyp(tx - car.x, tz - car.z) < 1)
    assert(hyp(tx - car.x, tz - car.z) < 90, name + ' parking')
  }
  for (const [alias, id] of [
    ['ibero', 'iberoamericano'],
    ['torre loflin', 'torres-loefling'],
    ['Los Proceres', 'los-proceres'],
    ['UCAB padel', 'ucab-padel'],
    ['Gonzalo Mendez', 'gonzalo-mendez'],
  ])
    assert.equal(findPlaces(alias)[0][0], secondaryViews.get('#' + id))
  showMap(true)
  for (const [hash, point] of landmarkLinks) {
    markPoint(point)
    assert(moveSim(), hash)
    const [x, z, u, v] = approaches[point[0]]
    const lead = walkingLead.get(point[0]) ?? 0
    assert.equal(player.x, x + sin(player.a) * lead, hash)
    assert.equal(player.z, z - cos(player.a) * lead, hash)
    assert(!obstructed(player.x, player.z, 0.42), hash)
    // Destination leads are measured along the existing photograph's
    // sightline. Keep the camera in open space at both ends of a slow pan.
    for (const angle of [player.a, player.a - 0.16, player.a + 0.16]) {
      const sx = sin(angle),
        sz = -cos(angle)
      const arm = walkingRadius(player, sx, sz)
      assert(Number.isFinite(arm) && arm >= 0.55 && arm <= 5.12, hash)
      for (let t = 0.2; t < arm; t += 0.2) {
        const u = player.x - t * sx,
          v = player.z - t * sz
        assert(
          !cell(u, v)[1].some((b) => touches(u, v, b.b) && inside(u, v, b[2])),
          hash + ' wall between player and camera'
        )
      }
    }
    const radius = walkingRadius(player, sin(player.a), -cos(player.a))
    assert(radius > 2 && radius <= 5.12, hash + ' lacks room behind the avatar')
    assert(
      !blocked(player.x - sin(player.a) * radius, player.z + cos(player.a) * radius),
      hash + ' camera obstructed'
    )
    if (lead) {
      const curb = roadAt(player.x, player.z)
      assert(curb.d > curb.w / 2 + 0.48, hash + ' in a traffic lane')
    }
    assert.equal(player.a, Math.atan2(u - x, z - v), hash)
    assert.equal(viewPitch, landmarkPitch.get(point[0]), hash)
    const parking = arrivalRoad(point[1], point[2])
    assert(parking && !obstructed(parking.x, parking.z, 1), hash)
  }
  console.log(
    landmarkLinks.size,
    'linked pedestrian arrivals, camera bearings and road placements verified'
  )
  console.log('100 destinations verified for search, landing, street access and return')
  const excluded = [
    ['Centro de San Félix', 7347, -7915],
    ['Plaza Bolívar', 7271, -8140],
    ['La Llovizna (La 45)', 6423, -3997],
    ['La Laja', 5698, -7496],
    ['Barrio La Cooperativa', 5719, -5113],
    ['Campo Rojo', 3962, -3706],
    ['Barrio Guayana', 4417, -4256],
    ['Matanzas', -8520, 1510],
    ['Cambalache', -5600, -3529],
    ['Santa Rosa', -4874, 5360],
    ['Lomas de Santa Rosa', -3380, 3983],
    ['El Llanito', -7477, 6375],
    ['Mini Fincas', 14, 4350],
  ]
  const retained = [
    'Zona Industrial Unare I',
    'Zona Industrial Unare II',
    'Zona Industrial Unare III',
    'Villa Asia',
    'C.C. La Churuata',
    'Alta Vista',
    'Unare I',
    'Unare II',
    'Unare III',
    'El Guamo',
    'Puente Angosturita',
    'Puente Caroní',
    'Parque La Llovizna',
    'CTE Cachamay',
  ]
  for (const name of retained)
    assert(
      findPlaces(name).some(([[n]]) => n === name),
      name
    )
  for (const point of excluded) {
    const [name, x, z] = point
    assert(!inPlayArea(x, z), name)
    assert(!findPlaces(name).some(([[n]]) => n === name), name)
    assert.equal(walkArrival(point), null)
    for (const vehicle of [true, false]) {
      driving = vehicle
      const state = () => JSON.stringify({ player, car, driving, destination, customPoint })
      const before = state()
      assert.equal(moveSim(point, false, true), false)
      relocate(x, z, true)
      markPoint(point)
      assert.equal(state(), before, name)
    }
    centerX = x
    centerZ = z
    limitMap()
    assert(inPlayArea(centerX, centerZ), name + ' camera clamp')
  }
  // Sample the actual perspective view, including the corners outside
  // the camera's inset. El Guamo should still show a strip of context.
  scene3d = { aerial: { release() {} }, resize() {} }
  for (const [w, h] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [1366, 768],
    [1474, 819],
    [3840, 2160],
  ]) {
    innerWidth = w
    innerHeight = h
    function playableSamples() {
      let count = 0
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 10; j++)
          if (inPlayArea(...unprojectMap(((i + 0.5) * w) / 10, ((j + 0.5) * h) / 10))) count++
      return count
    }
    showIssues()
    assert(playableSamples() >= 90, 'service overview at ' + w)
    markPoint(sites[10])
    assert(playableSamples() >= 80, 'El Guamo at ' + w)
    const [u, v] = projectMap(...sites[10].slice(1, 3))
    assert(Math.abs(u - w / 2) < w * 0.15 && Math.abs(v - h / 2) < h * 0.2)
    mapZoom(0.00001)
    assert(zoomLevel >= Math.max(w / 7600, h / 4200))
    const camera = [centerX, centerZ, zoomLevel]
    for (let step = 0; step < 12; step++) mapZoom(0.8, 0.1 * w, 0.9 * h)
    assert.deepEqual([centerX, centerZ, zoomLevel], camera)
    for (const [dx, dy] of [
      [-4, 0],
      [4, 0],
      [0, 2],
      [0, -2],
    ]) {
      panMap(dx * w, dy * h)
      assert(inPlayArea(centerX, centerZ))
      assert(playableSamples() >= 70, 'pan limit at ' + w)
    }
  }
  innerWidth = 1366
  innerHeight = 768

  const saved = { car: { ...car }, player: { ...player }, destination: 10, driving: true }
  restorePosition(saved)
  assert.equal(destination, -3, 'Retire the old Plaza Bolívar waypoint')
  assert.equal(car.x, saved.car.x)
  restorePosition({ ...saved, perimeter: 2 })
  assert.equal(waypoint()[0], 'El Guamo')
  restorePosition({ ...saved, car: { x: 7347, z: -7915, a: 1 } })
  assert.equal(destination, 0)
  assert.equal(driving, false)
  assert(inPlayArea(car.x, car.z) && inPlayArea(player.x, player.z))
  // Vía a Caruachi crosses the southern edge without a physical wall.
  // Reaching it on foot or at speed cannot bypass the map restriction.
  const edge = { x: -3500, z: 3679.95, a: Math.PI }
  assert(!obstructed(edge.x, 3681, 1))
  for (const mode of ['drive', 'walk', 'map']) {
    driving = mode === 'drive'
    Object.assign(target(), edge)
    stop()
    if (mode === 'map') {
      scene3d = null
      matches.hidden = true
      keys.KeyS = true
      walkOnMap(0.1)
    } else {
      keys.KeyW = true
      speed = driving ? 30 : 0
      tick(0.05)
    }
    assert.equal(target().z, edge.z, mode)
  }
  stop()

  // The visible boundary must agree with pointer selection after clipping a
  // ring that passes behind a tilted camera. Capture the actual 2D paths.
  for (const [x, z, yaw, tilt, zoom] of [
    [-65, -24, 0, 37, 0.045],
    [-3500, 3630, 2, 60, 2.8],
    [-3335, 1320, -1.1, 61, 1.4],
    [-5025, 1930, 0.65, 58, 3.2],
    [4200, -3200, Math.PI, 15, 0.25],
  ]) {
    centerX = x
    centerZ = z
    azimuth = yaw
    inclination = tilt
    zoomLevel = zoom
    const rings = []
    const c = {
      save() {},
      restore() {},
      rect() {},
      beginPath() {},
      closePath() {},
      stroke() {},
      fill() {
        assert.fail('Never shade playable blocks or the perimeter')
      },
      moveTo(a, b) {
        rings.push([a, b])
      },
      lineTo(a, b) {
        rings.at(-1).push(a, b)
      },
    }
    const lens = flightLens()
    playAreaOverlay(c, lens)
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 10; j++) {
        const u = ((i + 0.31) * innerWidth) / 15,
          v = ((j + 0.27) * innerHeight) / 10
        const [gx, gz] = flightPick(u, v, lens)
        assert.equal(rings.filter((p) => inside(u, v, p)).length % 2 === 1, inPlayArea(gx, gz))
      }
  }
  console.log(
    'Excluded neighborhoods, retained links, camera limits and 750 projected boundary picks verified'
  )
  console.log('Sim movement, view preference and invalid landings verified')
  console.log(
    'Walking and driving round trips, anchored zoom, issue pins, bilingual search and',
    landmarks.length,
    'arrival points verified.'
  )
}
