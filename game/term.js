// One deadline for the entire term, preserved across reload and tab sleep.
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
  state.expired = true
  state.missed = 0
  // A confirmed vote remains binding even if the report was left open.
  while (!state.done) {
    if (state.choice < 0) {
      const service = state.q === 15 ? weakest(state) : stories[state.q][0]
      finishPolitics(state)
      apply(
        state,
        'Missed vote',
        0,
        delta(service, -5, -2),
        'The council ran out of time. The problem got worse.'
      )
      state.missed++
      state.choice = 3
    }
    advance(state)
  }
  return true
}
function serviceStrip() {
  return `<div class="serviceStrip">${sectors.map((s, i) => `<div class="${g.s[i] < 45 ? 'low' : ''}"><small>${tr(s)}</small><b>${g.s[i]}%</b></div>`).join('')}</div>`
}
function clockBar() {
  if (!g.deadline || g.done) return ''
  return `<div class="termBar"><b>${g.q + 1} / 16</b><span>${tr('Vote share')} ${shares(g)[0]}%</span><strong data-clock>${clockText(secondsLeft(g, Date.now()))}</strong></div>`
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
  if (!document.hidden) checkDeadline()
})
let ticker
function checkDeadline() {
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
  const pending = g.q > 0 || g.choice >= 0 || g.work >= 0
  modal(
    mandateIntro,
    'Puerto Ordaz · 05:00',
    pending ? 'Finish your term' : 'Five minutes to fix the city',
    `<p>${pending ? tr(stories[g.q][2]) : tr('Unare has gone dark. The water pumps have stopped. In five minutes, Puerto Ordaz goes to the polls.')}</p>
 <div class="termGoals"><div>${icon('Power', 22)}<span>${tr('Keep all five services at 45% or higher.')}</span></div>
 <div>${icon('Approval', 22)}<span>${tr('Get more votes than both rivals. A tie loses.')}</span></div></div>
 <p class="hint">${tr('16 rounds. Answer the public, then decide what to fund. The clock keeps running if you leave. Missed votes hurt services.')}</p>` +
      primary('Start · 5:00', 'begin') +
      `<button class="explore" data-act="close">${tr('Explore first')}</button>`,
    1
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
  return `<div class="verdict"><div class="${stable ? 'pass' : 'fail'}"><small>${tr('City services')}</small><b>${tr(stable ? 'Stable' : 'In crisis')}</b></div><div class="${reelected ? 'pass' : 'fail'}"><small>${tr('Election')}</small><b>${tr(reelected ? 'Reelected' : 'Lost')}</b></div></div>`
}
function results() {
  clearInterval(ticker)
  const healthy = stableCity(g),
    won = elected(g),
    i = weakest(g)
  const title = healthy
    ? won
      ? 'You earned another term'
      : 'The city holds. You lost the vote.'
    : won
      ? 'Reelected in a city in crisis'
      : 'A new mayor inherits a crisis'
  const count = 16 - (g.missed || 0)
  modal(
    results,
    g.expired ? 'Time’s up' : 'Election night',
    title,
    verdictCard(healthy, won) +
      `<p>${count} / 16 ${tr('votes cast')} · ${tr('Lowest service')} — ${tr(sectors[i])} ${g.s[i]}% / 45%</p>` +
      poll(g) +
      `<details class="outlook"><summary>${tr('What could change the result?')}</summary><p class="hint">${tr('Three alternate endings use your actual budget decisions and campaign record. They do not change your result.')}</p><div id="branches">…</div></details>` +
      primary('Start a new term', 'new') +
      `<button class="explore" data-act="log">${tr('Review decisions')}</button>`
  )
  const box = $('branches')
  const { reach, risk, mariela, rafael } = initPol(g)
  scenarioRun({ s: g.s.slice(), pol: { reach, risk, mariela, rafael }, built: g.built.slice() }).then(
    (rows) => {
      if (!box.isConnected) return
      box.innerHTML = rows
        .slice(1)
        .map(
          ({ stable, reelected, weak, floor, votes }, j) =>
            `<section><b>${tr(['Another blackout', 'A transit strike', 'A public audit'][j])}</b><p>${tr(sectors[weak])} ${floor}% · ${tr(stable ? 'Stable' : 'In crisis')}<br>${tr('Vote share')} ${votes[0]}% · ${tr(reelected ? 'Reelected' : 'Lost')}</p></section>`
        )
        .join('')
    }
  )
}
