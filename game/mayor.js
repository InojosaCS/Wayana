// Open land beside mapped streets. Distances and service radii are in metres.
const mayorAreas = [
  [
    'Alta Vista',
    [
      [-450, -356],
      [-26, -236],
      [-434, -4],
      [-194, -36],
      [-250, -252],
      [-418, -180],
      [-298, -396],
      [-130, -300],
      [-338, -220],
      [-114, -212],
      [-50, -316],
      [-314, -316],
    ],
  ],
  [
    'Unare',
    [
      [-3192, 1956],
      [-2776, 1796],
      [-2824, 2124],
      [-3040, 1732],
      [-2968, 1940],
      [-3152, 1812],
      [-2912, 1788],
      [-3072, 2004],
      [-2864, 1900],
    ],
  ],
  [
    'Los Olivos',
    [
      [1562, 1402],
      [1874, 1218],
      [1794, 1450],
      [1858, 1330],
      [1666, 1386],
    ],
  ],
  [
    'Uyapar',
    [
      [-783, 1200],
      [-431, 1016],
      [-615, 880],
      [-663, 1056],
      [-599, 976],
      [-703, 1144],
      [-719, 1272],
    ],
  ],
]
const lots = mayorAreas.flatMap(([, points], district) =>
  points.map(([x, z]) => ({ x, z, district }))
)
const zoningPrices = [3, 3, 5, 4, 3, 2]
function zoning(zones) {
  const grid = mayorAreas.map(() => 2)
  const demand = mayorAreas.map(() => 0)
  const available = zones.map((z, i) => {
    const d = lots[i].district
    if (z === 3) grid[d] += 6
    if (z >= 0 && z < 3) demand[d]++
    return true
  })
  const remaining = grid.slice()
  let homes = 0,
    jobs = 60,
    shops = 0,
    served = 0
  const reaches = (i, type, range) =>
    zones.some(
      (z, j) => type === z && Math.hypot(lots[i].x - lots[j].x, lots[i].z - lots[j].z) <= range
    )
  const details = zones.map((z, i) => {
    const d = lots[i].district
    const linked = reaches(i, 4, 220),
      green = reaches(i, 5, 160),
      smog = reaches(i, 2, 110)
    if (z >= 0 && z < 3) available[i] = remaining[d]-- > 0
    const beds =
      z === 0 && available[i] ? 100 + (linked ? 60 : 0) + (green ? 40 : 0) - (smog ? 30 : 0) : 0
    const work = available[i] && (z === 1 || z === 2) ? (z === 1 ? 90 : 180) + (linked ? 40 : 0) : 0
    homes += beds
    jobs += work
    if (z === 1 && work) shops++
    if (beds && linked) served++
    return { linked, green, smog, beds, work, power: available[i] }
  })
  return { grid, demand, details, homes, jobs, served, shops, limit: Math.min(homes, jobs * 2) }
}
const mayor = (() => {
  const t = (es, en) => (lang === 'es' ? es : en)
  const names = () => [
    t('Vivienda', 'Homes'),
    t('Comercio', 'Shops'),
    t('Industria', 'Industry'),
    t('Energía', 'Power'),
    t('Bus', 'Bus'),
    t('Parque', 'Park'),
  ]
  const colors = ['#52cf8b', '#58b7ff', '#ffbc57', '#f8e35d', '#ab98ff', '#97da58']
  const symbols = [
    'M3 11L12 3L21 11V21H15V14H9V21H3Z',
    'M3 10L5 4H19L21 10Q19 15 16 11Q12 15 8 11Q5 15 3 10 M5 14V21H19V14 M10 21V16H14V21',
    'M2 21V10L9 6V11L16 7V12H21V21Z M17 10V3H20V10 M6 16H8M12 16H14',
    'M14 2L4 14H11L10 22L20 9H13Z',
    'M5 18V5Q5 3 12 3T19 5V18ZM5 12H19M8 15H9M15 15H16M7 18V21M17 18V21',
    'M12 2L5 11H8L3 17H21L16 11H19ZM12 17V22',
  ]
  const svg = (i) =>
    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    symbols[i] +
    '"/></svg>'
  const key = 'wayana.mayor.1'
  function fresh() {
    return {
      zones: lots.map(() => -1),
      cash: 20,
      pop: 0,
      month: 1,
      area: 0,
      won: false,
      trip: false,
      tax: 1,
    }
  }
  let council,
    governing = true
  let state = fresh()
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (
      data?.zones?.length === lots.length &&
      data.zones.every((z) => Number.isInteger(z) && z >= -1 && z <= 5) &&
      [data.cash, data.pop, data.month, data.area].every((v) => Number.isFinite(v) && v >= 0) &&
      mayorAreas[data.area]
    )
      state = data
  } catch {}
  if (![0, 1, 2].includes(state.tax)) state.tax = 1
  let stats = zoning(state.zones),
    root,
    selected = 0,
    choice = -1,
    pace = 1,
    monthTime = 0,
    old,
    freeCamera = false,
    lastLang,
    lastSave = 0
  let models = [],
    history = [],
    lastLevel = -1,
    toastUntil = 0
  function storeCity() {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {}
  }
  function income() {
    return (
      1 +
      Math.floor(
        (state.pop / 180 +
          stats.shops +
          state.zones.filter((z, i) => z === 2 && stats.details[i].power).length) *
          [0.65, 1, 1.5][state.tax]
      )
    )
  }
  function attach() {
    if (!scene3d?.aerial) return
    const zoneList = [...state.zones, state.won || council?.won() ? -2 : -1]
    zoneList.forEach((type, i) => {
      const level = type >= 0 && stats.details[i].linked && stats.details[i].power ? 1 : 0
      const model = models[i]
      if (model && model.type === type && model.level === level) return
      if (model) {
        model.street.removeFromParent()
        model.air.removeFromParent()
        for (const m of model.street.children) {
          m.geometry.dispose()
          m.material.dispose()
          m.dispose()
        }
        models[i] = null
      }
      if (type === -1) return
      const { x, z } = lots[i] || { x: -55, z: 42 }
      const street = districtModel(THREE, type, level)
      street.position.set(x, 0, z)
      const air = street.clone()
      scene3d.scene.add(street)
      scene3d.aerial.scene.add(air)
      models[i] = { street, air, type, level }
    })
  }
  // The unpowered variants use the low-rise models in districtModel.
  const roofHeights = [13, 7, 12]
  const outageIcon =
    '<svg aria-hidden="true" viewBox="0 0 28 24"><path fill="#ffdb56" d="M10 1 1 14h7l-1 9L19 9h-8l3-8Z"/><path stroke="white" stroke-linecap="round" stroke-width="3.6" d="M24 5v9m0 5v.1"/></svg>'
  function fit() {
    if (!root) return
    if (governing) {
      centerX = -182
      centerZ = -177
      azimuth = -0.13
      inclination = 40
      zoomLevel = Math.max(0.7, innerWidth / 950)
      return refreshMap()
    }
    const points = lots.filter((l) => l.district === state.area)
    const xs = points.map((l) => l.x),
      zs = points.map((l) => l.z)
    const x = (Math.min(...xs) + Math.max(...xs)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2
    inclination = 32
    azimuth = -0.13
    freeCamera = false
    const side = innerHeight <= 550 && innerWidth >= 550
    const left = side ? Math.min(326, innerWidth * 0.56) : 0
    const outage = stats.demand[state.area] > stats.grid[state.area]
    const top = (side ? 30 : $('mTop').getBoundingClientRect().bottom + 33) + (outage ? 18 : 0)
    const bottom = side ? innerHeight - 35 : $('mBottom').getBoundingClientRect().top - 35
    const middle = (top + bottom) / 2
    let lo = 0.03,
      hi = 3
    for (let k = 0; k < 14; k++) {
      zoomLevel = (lo + hi) / 2
      centerX = x
      centerZ = z
      const [u, v] = flightPick((innerWidth + left) / 2, middle)
      centerX += x - u
      centerZ += z - v
      const ok = points.every((l) => {
        const [a, b] = projectMap(l.x, l.z)
        return a > left + 30 && a < innerWidth - 33 && b > top && b < bottom
      })
      if (ok) lo = zoomLevel
      else hi = zoomLevel
    }
    zoomLevel = lo
    pins()
    refreshMap()
  }
  function pins() {
    if (governing) return
    $('mLots').innerHTML = lots
      .map(({ x, z, district }, i) => {
        if (district !== state.area) return ''
        const type = state.zones[i],
          info = stats.details[i]
        const [a, b] = info.power ? projectMap(x, z) : flightProject(x, z, roofHeights[type])
        const boost =
          type < 0 &&
          (selected === 4 || selected === 5) &&
          lots.some(
            (l, j) =>
              state.zones[j] === 0 &&
              stats.details[j].power &&
              !(selected === 4 ? stats.details[j].linked : stats.details[j].green) &&
              Math.hypot(x - l.x, z - l.z) <= (selected === 4 ? 220 : 160)
          )
        const preview =
          choice >= 0 &&
          Math.hypot(x - lots[choice].x, z - lots[choice].z) <= (selected === 4 ? 220 : 160) &&
          (selected === 4 || selected === 5) &&
          type === 0
        return (
          '<button data-lot="' +
          i +
          '" aria-label="' +
          (type < 0 ? t('Terreno libre', 'Open lot') : names()[type]) +
          ' ' +
          (i + 1) +
          (info.power ? '' : t(' sin luz', ' without power')) +
          '" class="lot ' +
          (type < 0 ? 'free' : 'built') +
          (info.power ? '' : ' outage') +
          (i === choice ? ' selected' : '') +
          (preview ? ' served' : '') +
          (boost ? ' boost' : '') +
          '" style="left:' +
          a +
          'px;top:' +
          b +
          'px;--lot:' +
          (colors[type] || colors[selected]) +
          '">' +
          (type < 0 ? (boost ? '★' : '+') : !info.power ? outageIcon : svg(type)) +
          '</button>'
        )
      })
      .join('')
    const ctx = $('mLines').getContext('2d')
    ctx.canvas.width = innerWidth
    ctx.canvas.height = innerHeight
    if (choice >= 0 && state.zones[choice] === -1 && [2, 4, 5].includes(selected)) {
      const r = selected === 4 ? 220 : selected === 2 ? 110 : 160
      const { x, z } = lots[choice]
      ctx.beginPath()
      for (let i = 0; i <= 96; i++) {
        const a = (i * Math.PI) / 48
        ctx.lineTo(...projectMap(x + Math.cos(a) * r, z + Math.sin(a) * r))
      }
      ctx.fillStyle = colors[selected] + '38'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.setLineDash([6, 5])
      ctx.strokeStyle = colors[selected]
      ctx.stroke()
    }
  }
  const action = (id, label, cls = '') =>
    '<button data-city="' + id + '" class="' + cls + '">' + label + '</button>'
  function advice() {
    const a = state.area
    if (state.zones.every((v, i) => v !== -1 || lots[i].district !== a)) {
      if (stats.demand[a] > stats.grid[a])
        return [3, t('Retira un edificio y coloca energía.', 'Remove a building and add power.')]
      return [0, t('Sector lleno. Elige otro arriba.', 'District full. Choose another above.')]
    }
    if (stats.demand[a] > stats.grid[a])
      return [3, t('Toca + para dar luz.', 'Tap + to restore power.')]
    if (!state.zones.includes(0))
      return [0, t('Construye viviendas. Toca un + en el mapa.', 'Build homes. Tap a + on the map.')]
    if (stats.demand[a] === stats.grid[a])
      return [3, t('Instala energía para sumar 6 conexiones.', 'Add solar for 6 more connections.')]
    if (!stats.shops)
      return [
        1,
        t('Abre un comercio para crear empleos. Toca un +.', 'Open a shop to create jobs. Tap a +.'),
      ]
    if (stats.jobs * 2 < stats.homes)
      return [
        stats.shops ? 2 : 1,
        t('Para llenar las viviendas faltan ', 'To fill homes add ') +
          (Math.ceil(stats.homes / 2) - stats.jobs) +
          t(' empleos.', ' jobs.'),
      ]
    if (!stats.served && state.zones.includes(1))
      return [4, t('Pon una parada cerca de las viviendas.', 'Place a bus stop near homes.')]
    if (!state.zones.includes(5) && stats.served)
      return [
        5,
        t('Un parque cerca de las casas atrae familias.', 'Parks near homes attract more families.'),
      ]
    if (stats.limit >= 1000 && !state.won)
      return [
        0,
        t(
          '¡Hay espacio para mil! Acelera con 3× o sigue construyendo.',
          'Room for 1,000! Use 3× or keep building.'
        ),
      ]
    return [0, t('Agrega viviendas cerca del bus o el parque.', 'Add homes near a bus or park.')]
  }
  function preview(i) {
    const z = state.zones.slice(),
      prior = z[i]
    z[i] = prior < 0 ? selected : -1
    return {
      result: zoning(z),
      blocked: prior < 0 && selected < 3 && stats.demand[state.area] >= stats.grid[state.area],
      price: prior < 0 ? zoningPrices[selected] : -zoningPrices[prior],
      prior,
    }
  }
  function describe() {
    const [kind, hint] = advice()
    if (choice < 0) {
      const descriptions = [
        t('Viviendas para 100 vecinos.', 'Homes for 100 residents.'),
        t('90 empleos y más ingresos.', '90 jobs and extra income.'),
        t('180 empleos. Aléjala de las casas.', '180 jobs. Keep away from homes.'),
        t('Energía para 6 edificios.', 'Power for 6 buildings.'),
        t('Conecta casas y empleos a 220 m.', 'Links homes and jobs within 220 m.'),
        t('40 vecinos más por vivienda a 160 m.', '40 more residents per home within 160 m.'),
      ]
      return (
        '<b>' +
        ([4, 5].includes(selected) ? t('★ beneficia viviendas · ', '★ helps homes · ') : '') +
        (selected === kind ? hint : descriptions[selected]) +
        '</b>' +
        (selected !== kind ? action('type' + kind, '→ ' + names()[kind]) : '')
      )
    }
    const { result, price, prior, blocked } = preview(choice)
    const cancel = action('cancel', '×')
    if (blocked)
      return (
        '<b>' +
        t('Red llena', 'Grid full') +
        '</b>' +
        cancel +
        action('type3', t('Energía', 'Power'), 'confirm')
      )
    if (!stats.details[choice].power) {
      const room = lots.some((l, i) => l.district === state.area && state.zones[i] < 0)
      return (
        '<span class="outageLabel"><b>' +
        t('Sin luz', 'No power') +
        '</b><small>' +
        names()[prior] +
        '</small></span>' +
        cancel +
        action('build', t('Retirar', 'Remove') + ' +$' + -price, 'refund') +
        (room
          ? action('type3', svg(3) + t('Energía', 'Power') + ' $' + zoningPrices[3], 'confirm')
          : '')
      )
    }
    const building = prior < 0
    const buildingType = building ? selected : prior
    const change = (n, label) => (n ? (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + label : '')
    const capacity = result.limit - stats.limit
    const jobs = result.jobs - stats.jobs
    const power =
      result.grid[state.area] -
      stats.grid[state.area] -
      (result.demand[state.area] - stats.demand[state.area])
    const impact = [
      change(capacity, t('de capacidad', 'capacity')),
      change(jobs, t('empleos', 'jobs')),
      change(power, t('de luz', 'power')),
    ].filter(Boolean)
    if (!capacity && result.homes > stats.homes && result.limit === result.jobs * 2)
      impact.unshift(t('Faltan empleos', 'More jobs needed'))
    if (!impact.length) impact.push(t('Sin efecto inmediato', 'No immediate effect'))
    const money = state.cash - price
    return (
      '<span><b>' +
      impact.join(' · ') +
      '</b><small>' +
      names()[buildingType] +
      ' · $' +
      state.cash +
      ' → $' +
      money +
      '</small></span>' +
      cancel +
      (money >= 0
        ? action('build', building ? t('Construir', 'Build') : t('Retirar', 'Remove'), 'confirm')
        : '<b>' + t('Falta dinero', 'Need funds') + '</b>')
    )
  }
  function ui() {
    lastLang = lang
    $('mTabs').innerHTML = mayorAreas
      .map(([name], i) => action('area' + i, name, state.area === i ? 'on' : ''))
      .join('')
    $('mTools').innerHTML = names()
      .map(
        (name, i) =>
          '<button data-city="type' +
          i +
          '" style="--lot:' +
          colors[i] +
          '" aria-pressed="' +
          (selected === i) +
          '">' +
          svg(i) +
          '<b>' +
          name +
          '</b><small>$' +
          zoningPrices[i] +
          '</small></button>'
      )
      .join('')
    if (stats.demand[state.area] > stats.grid[state.area]) $('mNews').hidden = true
    $('mHint').innerHTML = describe()
    $('mOther').innerHTML =
      action('undo', t('↶ Deshacer', '↶ Undo')) +
      action('speed', pace === 0 ? '▶' : pace + '×') +
      action(
        'trip',
        state.trip ? t('✓ Materiales', '✓ Supplies') : t('Manejar · +$5', 'Drive · +$5')
      ) +
      action('budget', t('Impuestos', 'Taxes')) +
      action('extra', t('Más', 'More'))
    $('mOther').firstChild.disabled = !history.length
    $('mOther').children[2].disabled = state.trip
    $('mTabs').insertAdjacentHTML('afterbegin', action('govern', t('Gobierno', 'Govern')))
    $('mGoal').textContent = state.won
      ? t('Ciudad libre', 'Free play')
      : t('Meta · 1.000 vecinos', 'Goal · 1,000 residents')
    $('fairExit').innerHTML = icon('chevron', 18) + t('Mapa', 'Map')
    $('fairExit').ariaLabel = t('Volver al mapa', 'Back to map')
    meters()
    if (freeCamera) {
      pins()
      refreshMap()
    } else fit()
  }
  function meters() {
    $('mCount').textContent = Math.floor(state.pop).toLocaleString(lang === 'es' ? 'es-VE' : 'en-US')
    $('mBar').value = state.pop
    $('mCash').textContent = '$' + state.cash
    $('mIncome').textContent = '+$' + income() + '/' + t('mes', 'mo')
    const used = stats.demand[state.area],
      supply = stats.grid[state.area]
    $('mInfo').classList.toggle('powerAlert', used >= supply)
    $('mInfo').textContent =
      t('Capacidad ', 'Capacity ') +
      stats.limit +
      (used > supply
        ? ' · ' + (used - supply) + t(' sin luz', ' without power')
        : used === supply
          ? ' · ' + t('Luz ', 'Power ') + used + '/' + supply
          : '')
    $('mMonth').textContent = t('Mes ', 'Month ') + state.month
  }
  function tell(s) {
    $('mNews').hidden = false
    $('mNews').textContent = s
    toastUntil = performance.now() + 2400
  }
  function update() {
    stats = zoning(state.zones)
    choice = -1
    attach()
    storeCity()
    ui()
  }
  function panel(title, body, actions) {
    $('mModal').hidden = false
    $('mModal').innerHTML =
      '<article>' +
      action('close', '← ' + t('Volver', 'Back'), 'buildBack') +
      '<h2>' +
      title +
      '</h2><p>' +
      body +
      '</p><footer>' +
      actions +
      '</footer></article>'
  }
  function act(id) {
    if (id === 'govMap' || id === 'newsMap') return leave()
    if (id === 'sheetBack') return back()
    if (id === 'driveNow') {
      leave()
      return nightShift.start()
    }
    if (id === 'buildMode' || id === 'govern') {
      council.act('closeGov')
      governing = id === 'govern'
      root.classList.toggle('gov', governing)
      freeCamera = false
      return ui()
    }
    if (governing && council.act(id)) return
    if (id === 'budget')
      return panel(
        t('Impuestos', 'Taxes'),
        t(
          'Elige la tasa municipal. Menos impuestos atraen vecinos más rápido. Con una tasa alta aumenta la recaudación.',
          'Lower taxes attract residents faster. Higher taxes raise more money.'
        ) +
          '<br><br>' +
          t('Ingreso mensual', 'Monthly revenue') +
          ' · $' +
          income(),
        [6, 10, 15]
          .map((n, i) =>
            action(
              'tax' + i,
              n +
                '% · ' +
                [t('Crecer', 'Grow'), t('Equilibrio', 'Balanced'), t('Recaudar', 'Earn')][i],
              state.tax === i ? 'confirm' : ''
            )
          )
          .join('') + action('close', t('Volver', 'Back'))
      )
    if (id.startsWith('tax')) {
      state.tax = +id.slice(3)
      act('close')
      storeCity()
      meters()
      return
    }
    if (id === 'zoomIn' || id === 'zoomOut') {
      zoom(id === 'zoomIn' ? 1.4 : 1 / 1.4, innerWidth / 2, innerHeight / 2)
      return
    }
    if (id === 'center') return fit()
    if (id === 'leave') return leave()
    if (id === 'close') {
      $('mModal').hidden = true
      return
    }
    if (id === 'extra')
      return panel(
        t('Alcaldía', 'City hall'),
        stats.jobs +
          t(' empleos × 2 · ', ' jobs × 2 · ') +
          stats.homes +
          t(' plazas · ', ' beds · ') +
          t('Luz ', 'Power ') +
          stats.demand[state.area] +
          '/' +
          stats.grid[state.area] +
          '<br>' +
          t('Crecimiento mensual máximo ', 'Max monthly growth ') +
          Math.ceil(15 * [4.8, 3.4, 2.3][state.tax]) +
          '<br><br>' +
          t(
            'Cada empleo sostiene a dos personas. Las casas crecen junto al bus y los parques. Toca un edificio para retirarlo y recuperar su costo.',
            'Each job supports two people. Homes grow near buses and parks. Tap a building to remove it for a full refund.'
          ),
        action('close', t('Seguir', 'Continue'), 'confirm') +
          action('lang', lang === 'es' ? 'English' : 'Español') +
          musicButton() +
          action('election', t('Elecciones', 'Election')) +
          (state.won ? action('festival', t('Ver feria', 'View fair')) : '') +
          action('reset', t('Nueva ciudad', 'New city'))
      )
    if (id === 'lang') {
      changeLanguage()
      ui()
      return act('extra')
    }
    if (id === 'reset')
      return panel(
        t('¿Empezar de cero?', 'Start over?'),
        t('Esto borra solo las obras de tu alcaldía.', 'This clears only your city builds.'),
        action('close', t('Cancelar', 'Cancel')) +
          action('restart', t('Reiniciar', 'Restart'), 'confirm')
      )
    if (id === 'restart') {
      freeCamera = false
      state = fresh()
      history = []
      monthTime = 0
      pace = 1
      act('close')
      return update()
    }
    if (id === 'election') {
      leave()
      return story()
    }
    if (id === 'festival' || id === 'seeFair') {
      leave()
      centerX = -55
      centerZ = 42
      zoomLevel = clamp(innerWidth / 102, 2, 6)
      inclination = 44
      azimuth = -0.25
      refreshMap()
      return
    }
    if (id === 'trip' && !state.trip) {
      leave()
      return nightShift.start((ok) => {
        if (ok) {
          state.trip = true
          state.cash += 5
          storeCity()
        }
        start()
        if (ok) tell(t('Materiales entregados · +$5', 'Supplies delivered · +$5'))
      })
    }
    if (id === 'speed') {
      pace = pace === 1 ? 3 : pace === 3 ? 0 : 1
    }
    if (id === 'undo' && history.length) {
      const { slot, prior, price } = history.at(-1)
      if (state.cash + price < 0) return tell(t('Espera al próximo cobro.', 'Wait for more income.'))
      history.pop()
      state.cash += price
      state.zones[slot] = prior
      freeCamera = false
      state.area = lots[slot].district
      return update()
    }
    if (id.startsWith('area')) {
      freeCamera = false
      state.area = +id.slice(4)
      choice = -1
      selected = advice()[0]
    }
    if (id.startsWith('type')) {
      selected = +id.slice(4)
      if (state.zones[choice] >= 0) choice = -1
    }
    if (id === 'cancel') choice = -1
    if (id === 'build' && choice >= 0) {
      const { prior, price, result, blocked } = preview(choice)
      if (state.cash < price || blocked) return
      const jobsDelta = result.jobs - stats.jobs
      const delta = result.limit - stats.limit
      state.zones[choice] = prior < 0 ? selected : -1
      state.cash -= price
      history.push({ slot: choice, prior, price })
      const kind = prior < 0 ? selected : prior
      const lostPower = prior === 3 && result.demand[state.area] > result.grid[state.area]
      if (lostPower) selected = 3
      update()
      if (lostPower) return
      tell(
        names()[kind] +
          ' · ' +
          (jobsDelta
            ? (jobsDelta > 0 ? '+' : '') + jobsDelta + t(' empleos', ' jobs')
            : delta
              ? (delta > 0 ? '+' : '') + delta + t(' de capacidad', ' capacity')
              : prior >= 0
                ? t('Reembolso +$', 'Refund +$') + -price
                : [
                    t('Viviendas listas', 'Homes ready'),
                    t('Locales abiertos', 'Stores open'),
                    t('Taller abierto', 'Workshop open'),
                    t('Red ampliada', 'Power expanded'),
                    t('Ruta abierta', 'Route opened'),
                    t('Parque abierto', 'Park opened'),
                  ][kind])
      )
      return
    }
    ui()
  }
  function zoom(factor, x, y) {
    const [a, b] = flightPick(x, y)
    zoomLevel = clamp(zoomLevel * factor, 0.32, 4)
    const [u, v] = flightPick(x, y)
    centerX += a - u
    centerZ += b - v
    freeCamera = true
    pins()
    refreshMap()
  }
  // Enter the selected panel directly, preserving the current mode after a supply run.
  let government, returnFocus
  function governmentState() {
    if (council) return council.state()
    return (government ??= loadGovernment())
  }
  function start(view) {
    if (root || globalThis.shortStory || popup.open || raceStartedAt !== null || !scene3d?.aerial)
      return
    returnFocus = document.activeElement
    if (view) governing = view !== 'build'
    globalThis.mayorOpenNow = true
    if (!full) showMap(true)
    old = { centerX, centerZ, azimuth, inclination, zoomLevel, issueView }
    normalMap()
    stop()
    closeSearch()
    document.body.classList.add('buildingCity')
    root = document.createElement('section')
    root.id = 'mayor'
    document.body.append(root)
    root.innerHTML =
      '<canvas id="mLines"></canvas><div id="mLots"></div><div id="mTop"><div id="mStatus"><button id="fairExit" data-city="leave"></button><div><small id="mGoal"></small><b id="mCount"></b><progress id="mBar" max="1000"></progress></div><div><small id="mMonth"></small><b id="mCash"></b> <span id="mIncome"></span></div></div><div id="mTabs"></div></div><div id="mZoom"><button data-city="zoomIn">+</button><button data-city="center">◎</button><button data-city="zoomOut">−</button></div><div id="mNews" hidden></div><section id="mBottom"><div id="mHint"></div><div id="mTools"></div><div id="mInfo"></div><div id="mOther"></div></section><div id="mModal" hidden></div>'
    freeCamera = false
    root.insertAdjacentHTML('beforeend', '<div id="council"></div>')
    root.classList.toggle('gov', governing)
    council = cityCouncil(
      $('council'),
      t,
      action,
      () => {
        attach()
        refreshMap()
      },
      governmentState(),
      view === 'stats' ? 3 : 0
    )
    if (view === 'districtGov') council.act(view)
    let dragStart
    root.onwheel = (e) => {
      if (!$('mModal').hidden || e.target.closest('#council')) return
      e.preventDefault()
      zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY)
    }
    root.onpointerdown = (e) => {
      if (e.target !== root) return
      dragStart = [e.clientX, e.clientY]
      root.setPointerCapture(e.pointerId)
    }
    root.onlostpointercapture = () => (dragStart = null)
    root.onpointermove = (e) => {
      if (!dragStart || !root.hasPointerCapture(e.pointerId)) return
      const [x, z] = flightPick(...dragStart)
      dragStart = [e.clientX, e.clientY]
      const [a, b] = flightPick(...dragStart)
      centerX += x - a
      centerZ += z - b
      freeCamera = true
      pins()
      refreshMap()
    }
    root.onclick = (e) => {
      const lot = e.target.closest('[data-lot]')
      if (lot) {
        choice = +lot.dataset.lot
        return ui()
      }
      const id = e.target.closest('[data-city]')?.dataset.city
      if (id) act(id)
    }
    choice = -1
    selected = advice()[0]
    attach()
    ui()
  }
  function back() {
    if (governing && !$('wSheet').hidden) {
      const close = $('wSheet').querySelector('[data-city=closeGov]')
      if (close) close.click()
      else leave()
      return
    }
    if (!$('mModal').hidden) return act('close')
    leave()
  }
  function leave() {
    if (!root) return
    root.remove()
    root = null
    globalThis.mayorOpenNow = false
    document.body.classList.remove('buildingCity')
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    ;({ centerX, centerZ, azimuth, inclination, zoomLevel, issueView } = old)
    if (issueView) showIssues()
    storeCity()
    save()
    render()
    refreshMap()
  }
  function frame(dt, ms) {
    if (!$('mModal').hidden || document.hidden) return
    if (governing) return council.tick(dt)
    if (lastLang !== lang) ui()
    if (ms > toastUntil) $('mNews').hidden = true
    if (!pace || !$('mModal').hidden || document.hidden) return
    const prev = Math.floor(state.pop)
    const target = stats.limit
    state.pop += clamp(target - state.pop, -dt * pace * 7, dt * pace * [4.8, 3.4, 2.3][state.tax])
    monthTime += dt * pace
    if (monthTime >= 15) {
      state.month++
      monthTime -= 15
      state.cash += income()
      if (choice >= 0) $('mHint').innerHTML = describe()
      meters()
    }
    if (prev !== Math.floor(state.pop)) {
      meters()
      const step = Math.floor(state.pop / 250)
      if (step > 0 && step < 4 && step > lastLevel)
        tell(
          [
            null,
            t('250 vecinos · La plaza vuelve a tener vida', '250 residents · The plaza comes alive'),
            t('500 vecinos · ¡Ya vamos por la mitad!', '500 residents · Halfway there!'),
            t('750 vecinos · La feria está cerca', '750 residents · Almost time for the fair'),
          ][step]
        )
      lastLevel = step
    }
    if (ms - lastSave > 2500) {
      lastSave = ms
      storeCity()
    }
    if (state.pop >= 1000 && !state.won) {
      state.won = true
      if (!g.done) {
        g.feria = true
        tally(g)
        save()
      }
      attach()
      storeCity()
      ui()
      panel(
        t('¡Mil vecinos!', '1,000 residents!'),
        t(
          '«¿Venezuela se arregló?» «Bueno, ¡la plaza está full!» Abriste la feria de Plaza del Hierro.',
          'You opened the Plaza del Hierro night market.'
        ) +
          ' ' +
          (g.done ? '' : t('Economía +10.', 'Economy +10.')),
        action('festival', t('Ver la feria', 'See the fair'), 'confirm') +
          action('close', t('Seguir construyendo', 'Keep building'))
      )
    }
  }
  addEventListener('pagehide', storeCity)
  // Mission stars reach the same treasury and approval the map header shows.
  function reward(stars) {
    const s = governmentState()
    s.cash = Math.round((s.cash + 2 * stars) * 10) / 10
    s.metrics.approval = Math.min(100, Math.round((s.metrics.approval + stars) * 10) / 10)
    try {
      localStorage.setItem(governmentKey, JSON.stringify(s))
    } catch {}
    return 2 * stars
  }
  return {
    start,
    governmentState,
    reward,
    back,
    leave,
    fit,
    frame,
    attach,
    get active() {
      return !!root
    },
  }
})()
