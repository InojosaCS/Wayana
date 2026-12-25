// Alta Vista, an instrumental generated for Wayana. The offline build embeds the recording.
const soundtrack = (() => {
  const track = document.getElementById('altaMusic')
  track.volume = 0.32
  let enabled = true,
    fault = false
  try {
    enabled = localStorage.getItem('pzo.music') !== 'off'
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
    else start()
  })
  return {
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
  return `<button class="soundSwitch" type="button" data-soundtrack aria-keyshortcuts="J" title="${title}" aria-label="${title}" aria-pressed="${soundtrack.enabled}" onclick="soundtrack.toggle()"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="soundOn" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="soundOff" d="m17 9 5 6m0-6-5 6"/></svg></button>`
}
