// CC0 tracks by Abstraction. See radio/README.md for the original recordings.
const soundtrack = (() => {
  const tracks = Array.from(document.querySelectorAll('.radioTrack'))
  let track = tracks[0],
    queue = []
  for (const item of tracks) {
    item.volume = 0.24
    item.addEventListener('ended', () => {
      if (item === track) next()
    })
  }
  function next() {
    if (!queue.length) {
      queue = tracks.slice()
      for (let n = queue.length - 1; n > 0; n--) {
        const j = Math.floor(Math.random() * (n + 1))
        ;[queue[j], queue[n]] = [queue[n], queue[j]]
      }
      if (queue[0] === track) queue.push(queue.shift())
    }
    track.pause()
    track = queue.shift()
    track.currentTime = 0
    start()
  }
  // The first online play should not transfer a full radio track on a
  // map tap. The portable edition already includes all four tracks.
  let enabled = !track?.hasAttribute?.('data-opt-in'),
    fault = false
  try {
    const saved = localStorage.getItem('pzo.music')
    if (saved) enabled = saved === 'on'
  } catch {}
  function refresh() {
    for (const button of document.querySelectorAll('[data-soundtrack]')) {
      button.setAttribute('aria-pressed', String(enabled))
      const es = document.documentElement.lang === 'es'
      button.title =
        (fault
          ? es
            ? 'Audio no disponible'
            : 'Audio unavailable'
          : enabled
            ? es
              ? 'Silenciar música'
              : 'Mute music'
            : es
              ? 'Activar música'
              : 'Play music') + ' (J)'
      button.setAttribute('aria-label', button.title)
    }
  }
  function unavailable() {
    fault = true
    enabled = false
    refresh()
  }
  function start() {
    if (!enabled || document.hidden || fault || !track.paused) return
    track.play().catch((error) => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') unavailable()
    })
  }
  function toggle() {
    if (fault) return
    enabled = !enabled
    try {
      localStorage.setItem('pzo.music', enabled ? 'on' : 'off')
    } catch {}
    if (enabled) start()
    else track.pause()
    refresh()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) track.pause()
    else if (enabled) start()
  })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('[data-soundtrack]')) start()
    },
    { passive: true }
  )
  document.addEventListener('keydown', (e) => {
    if (
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.matches('input,textarea,[contenteditable]')
    )
      return
    if (e.code === 'KeyJ') toggle()
    else if (e.code === 'KeyN') next()
    else start()
  })
  return {
    next,
    toggle,
    get enabled() {
      return enabled
    },
  }
})()
function musicButton() {
  const title =
    (lang === 'es'
      ? soundtrack.enabled
        ? 'Silenciar música'
        : 'Activar música'
      : soundtrack.enabled
        ? 'Mute music'
        : 'Play music') + ' (J)'
  return `<button class="soundSwitch" type="button" data-soundtrack aria-keyshortcuts="J" title="${title}" aria-label="${title}" aria-pressed="${soundtrack.enabled}" onclick="soundtrack.toggle()"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13M9 9l11-2"/><circle cx="6.5" cy="18" r="2.7" fill="currentColor"/><circle cx="17.5" cy="16" r="2.7" fill="currentColor"/><path class="soundOff" d="M3 3l18 18"/></svg></button>`
}
