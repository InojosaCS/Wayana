// Map navigation. Keep the city's monthly ledger separate from the timed election.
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
    if (e.target.closest('#servicesMap,#toMap,#toStreet')) showTools(false)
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

  function render() {
    const state = mayor.governmentState()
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
      ['star', t('Barrios', 'Districts'), stars + '/' + petitions.length],
    ]
    const report = t('Ver datos de la ciudad', 'View city stats')
    $('mapStats').title = report
    $('mapStats').ariaLabel =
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
        .join('') + icon('chevron', 16)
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
      g.done
        ? shares(g)[0] + '%'
        : g.deadline
          ? money(g.money, true) + ' · ' + shares(g)[0] + '%'
          : '5:00'
    )
    const { completed, total, paused } = nightShift.status()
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
  return { render, handleKey }
})()
