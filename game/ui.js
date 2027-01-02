const el = (id) => document.getElementById(id)
const key = 'pzo.budget.1'
// The older 'ordaz.sound' stored "off" for everyone who never chose, so it
// cannot tell a preference from the default.
const soundKey = 'wayana.sound'
let g = initial(),
  sound = true,
  storage = true
try {
  g = restoreMandate(JSON.parse(localStorage.getItem(key)))
  sound = localStorage.getItem(soundKey) !== 'off'
} catch {
  storage = false
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(g))
  } catch {
    storage = false
  }
}
function toggleSound() {
  sound = !sound
  try {
    localStorage.setItem(soundKey, sound ? 'on' : 'off')
  } catch {}
  if (sound) chime([440, 660])
  else ac?.suspend()
  for (const button of document.querySelectorAll('[data-sound]')) labelSound(button)
}
function soundLabel() {
  if (lang === 'es') return sound ? 'Silenciar sonido' : 'Activar sonido'
  return sound ? 'Mute sound' : 'Turn on sound'
}
function labelSound(button) {
  button.setAttribute('aria-pressed', String(sound))
  button.title = soundLabel()
  button.setAttribute('aria-label', button.title)
}
const soundButton = () =>
  `<button class="soundSwitch" type="button" data-sound title="${soundLabel()}" aria-label="${soundLabel()}" aria-pressed="${sound}" onclick="toggleSound()"><span class="soundOn">${icon('sound', 19)}</span><span class="soundOff">${icon('mute', 19)}</span></button>`
let ac
// Effects share one context. Browsers start it suspended until a gesture.
function audioContext() {
  if (!sound || !window.AudioContext) return null
  ac = ac || new AudioContext()
  if (ac.state !== 'running') ac.resume()
  return ac
}
for (const type of ['pointerup', 'keydown'])
  document.addEventListener(type, audioContext, { capture: true, passive: true })
function chime(notes = [530]) {
  if (!audioContext()) return
  notes.forEach((freq, i) => {
    let tone = ac.createOscillator(),
      vol = ac.createGain(),
      t = ac.currentTime + i * 0.09
    tone.frequency.value = freq
    vol.gain.setValueAtTime(0.055, t)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.23)
    tone.connect(vol)
    vol.connect(ac.destination)
    tone.start(t)
    tone.stop(t + 0.24)
  })
}
const portrait = (i) => `<div aria-hidden="true" class="portrait p${i}"></div>`
const popup = el('popup')
const primary = (text, action, disabled = false) =>
  `<button class="primary wide" data-act="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`
// Rebuild the active view for a locale change without replaying its action.
let refreshDialog
function modal(rebuild, kicker, title, body, avatar = -1) {
  refreshDialog = rebuild || (() => modal(null, kicker, title, body, avatar))
  stop()
  const tools =
    rebuild === settings
      ? `<div class="languages" role="group" aria-label="${lang === 'es' ? 'Idioma' : 'Language'}" aria-keyshortcuts="L">${languageLabel()}${soundButton()}${typeof musicButton === 'function' ? musicButton() : ''}</div>`
      : ''
  const meta = kicker || tools ? `<div class="dialogMeta"><small>${kicker}</small>${tools}</div>` : ''
  popup.innerHTML = `<article><div class="intro">${avatar < 0 ? '' : portrait(avatar)}<div class="dialogTitle">${meta}<h2 id="heading">${title}</h2></div><button data-act="close" aria-label="Close">${icon('close')}</button></div>${body}</article>`
  translate(popup)
  if (!popup.open) popup.showModal()
  popup.scrollTop = 0
}
const money = (cost, absolute = false) =>
  !absolute && cost === 0 ? tr('Free') : (cost < 0 ? '+' : '') + '$' + Math.abs(cost) + 'M'
function story() {
  if (g.done) return results()
  if (!g.started) return mandateIntro()
  showDecision(budgetTab)
}
const office = story,
  stats = story
function goals() {
  modal(
    goals,
    'Mayor of Puerto Ordaz',
    'How to play',
    `<p>Keep every bar at 50% or more.</p><p>Water and electricity share one public services bar.</p>
    <p>Get more votes than both rivals. A tie loses.</p><p>Soto campaigns on health and transport. León promises jobs and reliable power.</p>
    <p>You choose when to vote.</p>` + primary(g.done ? 'See results' : 'City budget', 'story')
  )
}
function settings() {
  modal(
    settings,
    'Mayor’s office',
    'Settings',
    `<button class="choice" data-act="goals">How to play</button>
    <button class="choice" data-act="help">Controls</button>
    <button class="choice" data-act="about">Map & credits</button>
    <button class="choice" data-act="restart">Restart game</button>
    <p class="hint">${storage ? 'Progress saves automatically in this browser.' : 'Storage unavailable. Keep this tab open to play.'}</p>`
  )
}
function newTerm(next = false) {
  const stage = next && g.done && wins(g) ? (g.stage + 1) % challenges.length : g.stage
  g = initial(stage)
  budgetTab = weakest(g)
  save()
  render()
  mandateIntro()
}
function decisionLog() {
  modal(
    decisionLog,
    'Mayor’s office',
    'Decision log',
    (g.log
      .map(
        (entry) => `<div class="entry"><strong>${planName(entry)}<b>${money(entry.price)}</b></strong>
    <small>${planReport(entry)}</small><div class="effects">${effects(entry)}</div><small>${tr('Remaining')} ${money(entry.money, true)}</small></div>`
      )
      .join('') || '<p>Your first decision and its outcome will appear here.</p>') +
      primary(g.done ? 'Back to results' : 'Back to budget', 'story')
  )
}
function act(action) {
  switch (action) {
    case 'begin':
      if (g.done || g.started) return story()
      beginMandate(g)
      save()
      render()
      return story()
    case 'close':
      return popup.close()
    case 'story':
      return story()
    case 'goals':
      return goals()
    case 'settings':
      return settings()
    case 'help':
      return help()
    case 'log':
      return decisionLog()
    case 'progress':
      return results()
    case 'election':
      return electionPrompt()
    case 'count':
      if (!finishMandate(g)) return
      save()
      render()
      return results()
    case 'next':
      return newTerm(true)
    case 'retry':
      return newTerm()
    case 'restart':
      return modal(
        null,
        'New campaign',
        'Restart your term?',
        '<p>This replaces your current campaign and decision history.</p>' +
          primary('Restart challenge', 'retry') +
          primary('Keep playing', 'close')
      )
    case 'about':
      return modal(
        null,
        'Ciudad Guayana · Venezuela',
        'About Puerto Ordaz',
        '<p>Roads, riverbanks, parks and building footprints are based on <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>, ODbL 1.0, via Geofabrik. The terrain is flat. Building heights, architecture and street details are stylized. The people, politics and finances are fictional.</p><p>Microsoft Global ML Building Footprints · CDLA-Permissive-2.0</p><p>Wguayana · Wikimedia Commons · Poly Haven · CC0</p><p>Three.js · Nunito · AI-illustrated portraits</p>'
      )
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]')
  if (btn) {
    chime()
    act(btn.dataset.act)
  } else if (e.target === popup) popup.close()
})
