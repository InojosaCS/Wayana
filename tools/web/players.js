// Count one participating browser across both languages. No client ID or event data.
addEventListener(
  'load',
  function countWayanaPlayers() {
    // The preceding boot listener removes the startup screen only on success.
    if (document.getElementById('startup') || !document.getElementById('cityToggle')) return
    if (
      location.origin !== 'https://inojosacs.github.io' ||
      !/^\/wayana\/(?:en\/)?(?:index\.html)?$/.test(location.pathname) ||
      navigator.globalPrivacyControl ||
      navigator.doNotTrack === '1' ||
      navigator.webdriver
    )
      return
    const info = document.querySelector('#gameInfo details')
    if (info) {
      const note = document.createElement('p')
      note.textContent =
        info.lang === 'es'
          ? 'Al jugar, este navegador se cuenta una vez. CountAPI recibe tu IP de conexión. El juego no envía un identificador personal.'
          : 'On first play, this browser counts once. CountAPI sees your connection IP. The game sends no personal identifier.'
      info.append(note)
    }
    const key = 'wayana.playerCount.v1'
    async function record() {
      // Reserve before sending, including on browsers without Web Locks.
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
      try {
        const response = await fetch(
          'https://countapi.mileshilliard.com/api/v1/hit/wayana_1509459566_players_v1',
          {
            method: 'POST',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            redirect: 'error',
            cache: 'no-store',
            keepalive: true,
            signal: AbortSignal.timeout(6000),
          }
        )
        if (response.ok && Number((await response.json()).value) > 0) return
      } catch {}
      // Leave retries for a later visit. The counter never blocks the game.
      localStorage.removeItem(key)
    }
    async function play(event) {
      if (!event.isTrusted || document.hidden || event.repeat || event.metaKey || event.ctrlKey)
        return
      removeEventListener('pointerdown', play, true)
      removeEventListener('keydown', play, true)
      try {
        if (navigator.locks) await navigator.locks.request(key, record)
        else await record()
      } catch {} // Storage disabled or unavailable.
    }
    addEventListener('pointerdown', play, true)
    addEventListener('keydown', play, true)
  },
  { once: true }
)
