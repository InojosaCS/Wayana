// Only counting the votes ends a term. Racing, missions and city management
// can take as long as the player wants.
let raceStartedAt = null
function beginMandate(state) {
  if (!state.done) state.started = true
}
function finishMandate(state) {
  if (!state.started || state.done) return false
  state.done = true
  return true
}
function serviceStrip(target) {
  return `<div class="serviceStrip">${sectors
    .map((name, i) => {
      const n = g.s[i],
        ok = n >= safetyLine
      const focus = i === target
      return `<button class="serviceCell ${ok ? 'safe' : 'urgent'}${focus ? ' nextService' : ''}" aria-pressed="${budgetTab === i}" ${focus ? 'aria-current="step"' : ''} onclick="issue(${i})">
      ${focus ? '<i class="planStar">' + icon('star', 16) + '</i>' : ''}
      <strong>${icon(sectorIcons[i], 18)}<span>${tr(name)}</span><b>${ok ? '✓ ' : ''}${n}%</b></strong>
      <span class="budgetMeter"><i style="width:${n}%"></i></span>
    </button>`
    })
    .join('')}</div>`
}
function mandateIntro() {
  if (g.done || g.started) return story()
  modal(
    mandateIntro,
    `Puerto Ordaz · ${tr('Challenge')} ${g.stage + 1}/${challenges.length}`,
    'Elections',
    `<div class="termGoals"><div>${icon('chart', 21)} <span>Keep every bar at 50% or more.</span></div>
     <div>${icon('goal', 21)} <span>Get more votes than both rivals. A tie loses.</span></div></div>
     <p class="hint">You choose when to vote.</p>` +
      primary('Choose plans', 'begin') +
      '<button class="explore" data-act="close">Explore first</button>'
  )
}
function electionPrompt() {
  if (g.done || !g.started) return story()
  modal(
    electionPrompt,
    'Election forecast',
    'Call the election now?',
    `<p class="forecastSummary">${tr('Stable areas')} ${safeCount(g)}/${sectors.length} · ${voteMargin(g)}</p>` +
      poll(g) +
      '<p>The vote is final. Your budget and the polls will be locked.</p>' +
      primary('Count the votes', 'count') +
      primary('Keep planning', 'story')
  )
}
function voteMargin(state) {
  const [you, ...rivals] = shares(state)
  const lead = you - Math.max(...rivals)
  if (!lead) return lang === 'es' ? 'Empate' : 'Tied'
  const amount = Math.abs(lead)
  const unit = amount === 1 ? ' pt' : ' pts'
  if (lang === 'es') return amount + unit + (lead > 0 ? ' de ventaja' : ' detrás')
  return amount + unit + (lead > 0 ? ' ahead' : ' behind')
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

// Compare like-for-like service levels with this challenge's opening state.
// The muted part of the bar is the opening level. The extension is the gain.
function serviceReport(state) {
  const opening = challenges[state.stage].start
  const rows = sectors.map((name, i) => {
    const before = opening[i],
      now = state.s[i],
      diff = now - before
    const delta = diff > 0 ? '+' + diff : diff === 0 ? '—' : String(diff)
    const change =
      diff === 0
        ? tr('No change')
        : delta + (lang === 'es' ? ' puntos porcentuales' : ' percentage points')
    return `<div class="progressRow">
      <div class="progressTitle">${icon(sectorIcons[i], 22)}<strong>${tr(name)}</strong>
      <span>${before}% <span aria-hidden="true">→</span> <b>${now}%</b></span>
      <span class="difference ${diff > 0 ? 'gain' : diff < 0 ? 'loss' : ''}" aria-label="${change}" title="${change}">${delta}</span></div>
      <span class="progressTrack" aria-hidden="true"><i style="width:${Math.min(before, now)}%"></i><i class="${diff < 0 ? 'decrease' : 'increase'}" style="width:${Math.abs(diff)}%"></i></span>
    </div>`
  })
  return `<section class="serviceReport" aria-label="${tr('City services')}">
    <div class="reportKey"><span>${tr('Before')}</span><span>${tr('Now')}</span></div>
    ${rows.join('')}</section>`
}
function results() {
  const last = g.stage === challenges.length - 1
  const success = wins(g)
  const completed = g.done && success && last
  const summary = g.done ? tr(elected(g) ? 'Reelected' : 'Lost') : tr('Estimated vote')
  const label = lang === 'es' ? 'Votar' : 'Vote'
  const actions = g.done
    ? primary(
        !success ? 'Try again' : last ? 'Play again' : 'Next challenge',
        success ? 'next' : 'retry'
      ) +
      '<button class="explore" data-act="log">Review decisions</button>' +
      '<details class="outlook"><summary>What could change the result?</summary><div id="branches">…</div></details>'
    : `<div class="reportActions"><button data-act="story" class="primary">Back to budget</button><button data-act="election">${icon('ballot', 20)} ${label}</button></div>`
  modal(
    results,
    '',
    'Results',
    serviceReport(g) +
      `<div class="voteLine">${icon('ballot', 20)}<span>${summary} <b>${shares(g)[0]}%</b></span><span>${voteMargin(g)}</span></div>` +
      (completed ? '<p class="gain">All challenges complete</p>' : '') +
      actions
  )
  const outlook = popup.querySelector('.outlook')
  if (!outlook) return
  const box = $('branches')
  const input = ballot(g)
  outlook.addEventListener(
    'toggle',
    async () => {
      const rows = await scenarioRun(input)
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
    },
    { once: true }
  )
}
