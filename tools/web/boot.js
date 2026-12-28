;(() => {
  const start = document.getElementById('startup')
  const meter = start.querySelector('progress')
  const status = start.querySelector('[role=status]')
  const es = document.documentElement.lang === 'es'
  const language = es ? 'es' : 'en'
  // An explicit language link also overrides the last in-game choice.
  const alternate = start.querySelector('a[hreflang]')
  alternate.hash = location.hash
  alternate.addEventListener('click', (event) => {
    try {
      localStorage.setItem('pzo.language', event.currentTarget.hreflang)
    } catch {}
  })
  let failed = false
  function failure() {
    if (failed || !start.isConnected) return
    failed = true
    start.dataset.failed = 'true'
    status.textContent = es ? 'Se interrumpió la carga.' : 'Download interrupted.'
  }
  // MP3s stay entirely optional. A missing track must never block the map.
  addEventListener(
    'error',
    (e) => {
      if (e.target === window || ['SCRIPT', 'IMG'].includes(e.target.tagName)) failure()
    },
    true
  )
  document.addEventListener(
    'load',
    (e) => {
      if (!failed && ['SCRIPT', 'IMG'].includes(e.target.tagName)) {
        meter.value++
        if (meter.value === meter.max)
          status.textContent = es ? 'Dibujando la ciudad…' : 'Drawing the city…'
      }
    },
    true
  )
  addEventListener(
    'load',
    () => {
      if (!failed) {
        // Keep the same description available to players in the map menu.
        const info = document.querySelector('#gameInfo details')
        info.lang = language
        info.append(start.querySelector('h1'), start.querySelector('p'), alternate)
        start.remove()
      }
    },
    { once: true }
  )
})()
