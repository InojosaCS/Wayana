// A single wall-clock deadline survives suspended tabs, reload and free roam.
const TERM_SECONDS = 300
function beginMandate(state, now) {
  if (!state.done && !state.deadline) state.deadline = now + TERM_SECONDS * 1000
}
function secondsLeft(state, now) {
  return state.done
    ? 0
    : state.deadline
      ? clamp(Math.ceil((state.deadline - now) / 1000), 0, TERM_SECONDS)
      : TERM_SECONDS
}
function clockText(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function settleDeadline(state, now) {
  if (state.done || !state.deadline || now < state.deadline) return false
  // The forecast already reflects unfunded services. Never apply a hidden
  // missed-decision penalty, or buy an unconfirmed plan at time-out.
  state.expired = true
  state.done = true
  return true
}
function serviceStrip(interactive = false) {
  const tag = interactive ? 'button' : 'div'
  return `<div class="serviceStrip">${sectors
    .map((name, i) => {
      const n = g.s[i],
        ok = n >= safetyLine
      const attrs = interactive ? `aria-pressed="${budgetTab === i}" onclick="issue(${i})"` : ''
      const chosen = cityCases[i].plans[g.plans[i]]
      return `<${tag} class="serviceCell ${ok ? 'safe' : 'urgent'}" ${attrs}>
      <strong>${icon(sectorIcons[i], 18)}<span>${tr(name)}</span><b>${ok ? '✓ ' : ''}${n}%</b></strong>
      <span class="budgetMeter"><i style="width:${n}%"></i></span>
      ${!interactive && chosen ? `<small>${money(chosen.cost)}</small>` : ''}
    </${tag}>`
    })
    .join('')}</div>`
}
function clockBar() {
  return `<div class="termBar">
      <b>${icon('Budget', 20)} ${money(g.money, true)}</b>
      <span>${tr('Vote share')} ${shares(g)[0]}%</span>
      ${g.done ? `<span>${tr('Results')}</span>` : `<strong data-clock>${clockText(secondsLeft(g, Date.now()))}</strong>`}
    </div>`
}
function refreshDeadline() {
  const remaining = secondsLeft(g, Date.now())
  $('termClock').hidden = !g.deadline || g.done || popup.open
  for (const node of document.querySelectorAll('[data-clock]')) {
    const label = clockText(remaining)
    if (node.textContent !== label) node.textContent = label
    node.classList.toggle('urgentClock', remaining <= 45)
  }
}
popup.addEventListener('close', refreshDeadline)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !globalThis.shortStory) checkDeadline()
})
let ticker
let raceStartedAt = null
function checkDeadline() {
  if (raceStartedAt !== null || globalThis.mayorOpenNow) return false
  if (!settleDeadline(g, Date.now())) return false
  save()
  render()
  results()
  return true
}
function resumeTerm() {
  clearInterval(ticker)
  if (checkDeadline()) return
  refreshDeadline()
  if (g.deadline && !g.done)
    ticker = setInterval(() => {
      if (!checkDeadline()) refreshDeadline()
    }, 250)
}
function mandateIntro() {
  if (g.done || g.deadline) return story()
  modal(
    mandateIntro,
    `Puerto Ordaz · ${tr('Challenge')} ${g.stage + 1}/${challenges.length}`,
    lang === 'es' ? 'Elecciones' : 'Election',
    `<div class="termGoals"><div>${icon('chart', 21)} <span>Keep every bar at 50% or more.</span></div>
     <div>${icon('goal', 21)} <span>Get more votes than both rivals. A tie loses.</span></div></div>
     <p class="hint">The clock keeps running on the map.</p>` +
      primary('Start · 5:00', 'begin') +
      '<button class="explore" data-act="close">Explore first</button>'
  )
}
function electionPrompt() {
  if (g.done || !g.deadline) return story()
  modal(
    electionPrompt,
    'Election forecast',
    'Call the election now?',
    verdictCard(stableCity(g), elected(g)) +
      serviceStrip() +
      poll(g) +
      '<p>The vote is final. Your budget and the polls will be locked.</p>' +
      primary('Count the votes', 'count') +
      primary('Keep planning', 'story')
  )
}

// Offload the alternate outcomes. The HTTP service is enabled only in the
// local server's document. Portable and Pages builds have no API dependency.
async function scenarioRun(input) {
  if (document.documentElement.dataset.scenarios === 'local') {
    try {
      const response = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(2000),
      })
      if (response.ok) return await response.json()
    } catch {}
  }
  let worker, url, timer
  try {
    const code = [
      electionVotes,
      evaluateMandate,
      'self.onmessage=e=>postMessage(evaluateMandate(e.data))',
    ].join('\n')
    url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    worker = new Worker(url)
    return await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 2000)
      worker.onmessage = (e) => resolve(e.data)
      worker.onerror = reject
      worker.postMessage(input)
    })
  } catch {
    return evaluateMandate(input)
  } finally {
    clearTimeout(timer)
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
  }
}

function verdictCard(stable, reelected) {
  return `<div class="verdict"><div class="${stable ? 'pass' : 'fail'}"><small>${tr('Stable areas')}</small><b>${safeCount(g)}/${sectors.length}</b></div><div class="${reelected ? 'pass' : 'fail'}"><small>${tr('Election')}</small><b>${tr(reelected ? 'Reelected' : 'Lost')}</b></div></div>`
}
function results() {
  clearInterval(ticker)
  const healthy = stableCity(g),
    won = elected(g)
  const title = healthy
    ? won
      ? 'You earned another term'
      : 'The city holds. You lost the vote.'
    : won
      ? 'Reelected in a city in crisis'
      : 'A new mayor inherits a crisis'
  const last = g.stage === challenges.length - 1
  const success = healthy && won
  const next = success && !last ? challenges[g.stage + 1] : null
  const planned = g.plans.filter((index) => index >= 0).length
  const low = weakest(g)
  const tip = !healthy
    ? tr(sectors[low]) + ' ' + g.s[low] + '% → ' + safetyLine + '%'
    : !won
      ? tr('You need more votes than either rival.')
      : ''
  modal(
    results,
    g.expired ? 'Time’s up' : 'Election night',
    title,
    verdictCard(healthy, won) +
      poll(g) +
      `<details class="resultServices"><summary>${tr('City services')} · ${planned}/${sectors.length} ${lang === 'es' ? 'con plan' : 'planned'}</summary>${serviceStrip()}</details>` +
      (tip ? '<p class="hint">' + tip + '</p>' : '') +
      (success && last ? '<p class="gain">All challenges complete</p>' : '') +
      (next
        ? primary(tr('Next challenge') + ' · ' + money(next.funds), 'next')
        : primary(success ? 'Play again' : 'Try again', success ? 'next' : 'retry')) +
      '<button class="explore" data-act="log">Review decisions</button>' +
      '<details class="outlook"><summary>What could change the result?</summary><p class="hint">Three alternate endings use your actual budget decisions and campaign record. They do not change your result.</p><div id="branches">…</div></details>'
  )
  const box = $('branches')
  scenarioRun(ballot(g)).then((rows) => {
    if (!box.isConnected) return
    box.innerHTML = rows
      .slice(1)
      .map(
        ({ stable, reelected, weak, floor, votes }, j) =>
          `<section><b>${tr(['Another blackout', 'A transit strike', 'A public audit'][j])}</b>
        <p>${tr(sectors[[3, 3, 0, 1, 2][weak]])} ${floor}% · ${tr(stable ? 'Stable' : 'In crisis')}<br>
        ${tr('Vote share')} ${votes[0]}% · ${tr(reelected ? 'Reelected' : 'Lost')}</p></section>`
      )
      .join('')
  })
}
