// Map navigation. Keep the city's monthly ledger separate from the election budget.
const cityHud = (() => {
  const toggleButton = $('cityToggle')
  const menu = $('cityMenu')
  const options = $('mapOptions')
  const tools = $('mapToolsPanel')
  const toolsOpen = () => options.getAttribute('aria-expanded') === 'true'
  function showTools(open) {
    if (open === toolsOpen()) return
    options.setAttribute('aria-expanded', String(open))
    options.innerHTML = icon(open ? 'close' : 'menu', 22)
    refreshMap()
  }
  options.onclick = () => showTools(!toolsOpen())
  tools.addEventListener('click', (e) => {
    if (e.target.closest('#servicesMap')) showTools(false)
  })
  const t = (es, en) => (lang === 'es' ? es : en)
  const items = [...menu.querySelectorAll('button')]

  function toggle(open) {
    if (menu.hidden === !open) return
    menu.hidden = !open
    toggleButton.setAttribute('aria-expanded', String(open))
    refreshMap()
  }
  toggleButton.onclick = () => toggle(menu.hidden)
  const closeOutside = (event) => {
    // Dismissing a menu with a map tap must not also place a waypoint.
    if (event.target === mapCanvas && (!menu.hidden || toolsOpen())) tap = null
    if (!$('cityActions').contains(event.target)) toggle(false)
    if (!options.contains(event.target) && !tools.contains(event.target)) showTools(false)
  }
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
  menu.onclick = (event) => {
    const view = event.target.closest('button')?.dataset.office
    if (!view) return
    toggle(false)
    toggleButton.focus({ preventScroll: true })
    if (view === 'election') story()
    else mayor.start(view)
  }
  $('mapStats').onclick = () => mayor.start('stats')
  $('nightShift').onclick = () =>
    nightShift.start(null, nightShift.status().paused ? 'continue' : 'menu')
  $('allMissions').onclick = () => nightShift.start()

  function handleKey(e) {
    if (e.code === 'Escape' && !menu.hidden) {
      toggle(false)
      toggleButton.focus()
      return true
    }
    if (e.code === 'Escape' && toolsOpen()) {
      showTools(false)
      options.focus()
      return true
    }
    if (e.code === 'Escape' && !$('mapDetail').hidden) {
      clearPoint()
      return true
    }
    if (e.code === 'Escape' && issueView) {
      centerMap()
      return true
    }
    if (['KeyM', 'KeyI', 'KeyF', 'KeyB', 'KeyP'].includes(e.code)) {
      toggle(false)
      showTools(false)
    }
    if (!$('cityActions').contains(e.target) || !['ArrowDown', 'ArrowUp'].includes(e.code))
      return false
    e.preventDefault()
    toggle(true)
    const next = e.code === 'ArrowDown' ? 1 : -1
    const index = items.indexOf(e.target)
    items[((index < 0 && next < 0 ? 0 : index) + next + items.length) % items.length].focus()
    return true
  }

  // Real-world quote, kept out of the game's cash, budgets and simulated calendar.
  const rateKey = 'wayana.bcv.usd'
  const dayVE = (now = Date.now()) => new Date(now - 4 * 3600000).toISOString().slice(0, 10)
  let quote = null,
    pending = false,
    lastCheck = 0
  const validQuote = (q) =>
    q?.day === dayVE() &&
    Number.isFinite(q.rate) &&
    q.rate > 0 &&
    q.rate < 1e7 &&
    /^\d{4}-\d\d-\d\d$/.test(q.date) &&
    q.date <= q.day &&
    Date.parse(q.day) - Date.parse(q.date) < 7 * 86400000 &&
    new Date(q.date).toISOString().slice(0, 10) === q.date

  function renderRate() {
    const row = $('mapStats').querySelector('.bcvStat')
    const info = $('wBCV')
    if (!row) return
    const locale = t('es-VE', 'en-US')
    const amount = (digits) =>
      quote
        ? quote.rate.toLocaleString(locale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: digits,
          })
        : '—'
    const date = quote
      ? new Date(quote.date).toLocaleDateString(locale, {
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        })
      : ''
    const detail = quote
      ? t('Fecha valor', 'Effective') + ' · ' + date
      : pending
        ? '…'
        : t('No disponible', 'Unavailable')
    const text = 'BCV · 1 USD = Bs. ' + amount(4) + ' · ' + detail
    row.querySelector('b').textContent = amount(2)
    row.title = text
    $('mapStats').ariaLabel = $('mapStats').dataset.summary + ' · ' + text
    if (info) {
      info.innerHTML =
        icon('banknote', 24) +
        '<span>BCV · USD<small>' +
        detail +
        '</small></span><strong>Bs. ' +
        amount(4) +
        '</strong>'
      info.title = text + ' · DolarAPI'
    }
  }
  async function refreshRate() {
    if (pending || document.hidden) return
    const day = dayVE()
    if (!validQuote(quote)) quote = null
    if (day === dayVE(lastCheck) && Date.now() - lastCheck < (quote ? 3600000 : 60000)) return
    lastCheck = Date.now()
    pending = true
    renderRate()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    try {
      // "oficial" reports the rate in force, even if the next one was published early.
      const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
      })
      if (!res.ok) return
      const data = await res.json()
      const q = { day, date: data.fechaActualizacion?.split('T')[0], rate: data.promedio }
      if (data.fuente !== 'oficial' || data.moneda !== 'USD' || !validQuote(q)) return
      quote = q
      localStorage.setItem(rateKey, JSON.stringify(q))
    } catch {
      // The map also works offline. Never substitute a simulated rate.
    } finally {
      clearTimeout(timeout)
      pending = false
      renderRate()
    }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(rateKey))
    if (validQuote(cached)) quote = cached
  } catch {}
  document.addEventListener('visibilitychange', refreshRate)
  window.addEventListener('online', () => {
    lastCheck = 0
    refreshRate()
  })
  setInterval(refreshRate, 60000)

  // Invite the first tap once on the starting map. Never replay on HUD redraw.
  let firstMap = !location.hash
  const dismissCue = () => {
    $('nightShift').classList.remove('missionCue')
    document.removeEventListener('pointerdown', dismissCue)
    document.removeEventListener('keydown', dismissCue)
    document.removeEventListener('wheel', dismissCue)
  }
  function invite() {
    $('nightShift').classList.add('missionCue')
    document.addEventListener('pointerdown', dismissCue)
    document.addEventListener('keydown', dismissCue)
    document.addEventListener('wheel', dismissCue, { passive: true })
    setTimeout(dismissCue, 5150)
    // Three ways to play share this screen. Name them once, for newcomers only.
    if (!album.count())
      setTimeout(
        () =>
          full &&
          !popup.open &&
          !mayor.active &&
          notice(t('Maneja, gobierna o llena el álbum', 'Drive, govern or fill the album')),
        900
      )
  }

  function render() {
    const state = mayor.governmentState()
    showProsperity(state)
    options.title = options.ariaLabel = t('Opciones del mapa', 'Map options')
    const format = (n) => n.toLocaleString(t('es-VE', 'en-US'), { maximumFractionDigits: 1 })
    const amount = Math.abs(state.cash)
    const cash =
      (state.cash < 0 ? '−' : '') +
      '$' +
      (amount >= 1000 ? format(amount / 1000) + t(' mil M', 'B') : format(amount) + 'M')
    const stars = activeDistricts(state)
    const stats = [
      ['Budget', t('Fondos', 'Funds'), cash],
      ['Approval', t('Apoyo', 'Approval'), format(state.metrics.approval) + '%'],
      ['homes', t('Barrios', 'Districts'), stars + '/' + petitions.length],
    ]
    const report = t('Ver datos de la ciudad', 'View city stats')
    $('mapStats').title = report
    $('mapStats').dataset.summary =
      report + ' · ' + stats.map(([, name, value]) => name + ' ' + value).join(' · ')
    $('mapStats').innerHTML =
      stats
        .map(
          ([symbol, name, value]) =>
            '<span>' +
            icon(symbol, 25) +
            '<span><small>' +
            name +
            '</small><b>' +
            value +
            '</b></span></span>'
        )
        .join('') +
      '<span class="bcvStat">' +
      icon('banknote', 25) +
      '<span><small>BCV <em>· USD</em></small><b></b></span></span>' +
      icon('chevron', 16)
    renderRate()
    refreshRate()
    $('mapStats').classList.toggle('inDebt', state.cash < 0)

    toggleButton.innerHTML = icon('hall', 28) + t('Alcaldía', 'City hall') + icon('down', 20)
    const item = (symbol, label, detail = '') =>
      icon(symbol, 23) +
      '<span>' +
      label +
      '</span>' +
      (detail ? '<small>' + detail + '</small>' : icon('chevron', 15))
    $('mayorOpen').innerHTML = item('Budget', t('Presupuesto', 'Budget'))
    const risk = state.slips?.some((count) => count === 1)
    $('districtOpen').innerHTML = item(
      'Population',
      t('Barrios', 'Districts'),
      risk ? t('En riesgo', 'At risk') : ''
    )
    $('buildOpen').innerHTML = item('homes', t('Construir', 'Build'))
    $('buildOpen').title = t('Ciudad independiente', 'Separate city')
    $('nextVote').innerHTML = item(
      'ballot',
      g.done ? t('Resultados', 'Results') : t('Elecciones', 'Election'),
      g.done ? shares(g)[0] + '%' : g.started ? money(g.money, true) + ' · ' + shares(g)[0] + '%' : ''
    )
    const { completed, total, paused } = nightShift.status()
    if (firstMap && !completed && !paused) invite()
    firstMap = false
    const label = paused
      ? t('Continuar misión', 'Resume mission')
      : completed === total
        ? t('Volver a jugar', 'Play again')
        : t('Elegir misión', 'Choose mission')
    const progress =
      completed && !paused
        ? '<small>' + completed + '/' + total + t(' completadas', ' complete') + '</small>'
        : ''
    $('nightShift').innerHTML =
      icon('race', 27) + '<span>' + progress + label + '</span>' + icon('chevron', 17)
    $('allMissions').hidden = !paused
    $('allMissions').title = $('allMissions').ariaLabel = t(
      'Ver todas las misiones',
      'View all missions'
    )
    $('allMissions').innerHTML = icon('list', 22)
  }
  return { render, handleKey, renderRate }
})()
