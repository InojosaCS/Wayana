// This panel is a ledger, not a queue. Each row keeps a stable position;
// switching services, reopening the panel or changing language spends nothing.
let budgetTab
function planName(entry) {
  if (entry.category === 5) return tr('Meet voters')
  if (entry.index < 0) return tr(entry.category === 4 ? 'Campaign withdrawn' : 'Plan withdrawn')
  const plan =
    entry.category === 4 ? campaignPlans[entry.index] : cityCases[entry.category].plans[entry.index]
  return tr(plan.name)
}
function planReport(entry) {
  if (entry.category === 5) return tr('Residents join your campaign.')
  if (entry.index < 0) return tr('Plan withdrawn')
  const plan =
    entry.category === 4 ? campaignPlans[entry.index] : cityCases[entry.category].plans[entry.index]
  return tr(plan.report)
}
function effects({ change, shift, risk, next, votes }) {
  const chip = (text, n, dest, bad = false) => {
    const delta = n > 0 ? '+' + n : n
    return `<span class="${n === 0 ? '' : n > 0 !== bad ? 'gain' : 'loss'}">${tr(text)} ${delta}${dest == null ? '' : ' → ' + dest + '%'}</span>`
  }
  return (
    change.map((n, i) => (n ? chip(sectors[i], n, next?.s[i]) : '')).join('') +
    (risk ? chip('Corruption', risk, next?.pol.risk, true) : '') +
    (shift ? chip('Votes', shift, votes?.[0]) : '')
  )
}
function purchase(category, index) {
  if (!g.started || g.done) return
  if (category === 5 && (driving || distanceToStop() > 135)) return
  if (!commitPlan(g, category, index)) return
  save()
  render()
  chime(wins(g) ? [490, 650, 780] : [430, 590])
  showDecision(category === 5 ? 4 : category)
}
function planButton(category, index, label) {
  const preview = previewPlan(g, category, index)
  if (!preview) return ''
  const { price, next, affordable } = preview
  const cost = price > 0 ? '−' + money(price) : money(price)
  const click = category === 5 ? 'tour()' : `purchase(${category},${index})`
  return `<button class="offer ${index === -1 ? 'refund' : ''}" onclick="${click}" ${affordable ? '' : 'disabled'}>
    <strong>${tr(label)} <b>${cost}</b></strong>
    <span class="effects">${effects(preview)}</span>
    ${affordable ? '' : `<small class="after short">${tr('Over budget')} ${money(Math.abs(next.money), true)}</small>`}
  </button>`
}
function casePlans(category) {
  const political = category === 4
  const plans = political ? campaignPlans : cityCases[category].plans
  const current = political ? g.campaign : g.plans[category]
  const heading = political ? tr('Campaign') : tr(cityCases[category].title)
  const place = political ? tr('Mayoral race') : cityCases[category].place
  const story = political
    ? `<h3>${heading}</h3>`
    : `<details><summary>${heading}</summary><p>${tr(cityCases[category].message)}</p></details>
      <button class="markCase" onclick="visitIssue(${category})">${icon('location', 16)} ${place}</button>`
  let html = `<section class="caseDetail"><div class="caseName">${story}</div>`
  if (political)
    html +=
      '<p>' +
      tr('The contractor offers cash in return for a contract. Corruption costs votes.') +
      '</p>'
  if (current >= 0) {
    const chosen = plans[current]
    const recent = g.log[0]
    const shift = recent?.category === category && recent.index === current ? recent.shift : 0
    const votes = shift
      ? `<small class="${shift > 0 ? 'gain' : 'loss'}">${tr('Votes')} ${shift > 0 ? '+' : ''}${shift}</small>`
      : ''
    html += `<div class="chosen" role="status">${icon('check', 18)}<span>${tr(chosen.name)}</span>${votes}<b>${money(chosen.cost)}</b></div>
      <details class="changePlan"><summary>${lang === 'es' ? 'Cambiar plan' : 'Change plan'}</summary><small>${tr('Net price after refund')}</small>`
  }
  html +=
    '<div class="offers">' +
    plans.map((plan, i) => planButton(category, i, plan.name)).join('') +
    (current >= 0 ? planButton(category, -1, 'Remove plan') : '') +
    '</div>'
  if (current >= 0) html += '</details>'
  if (political) {
    html += `<div class="fieldVisit"><strong>${tr(protest(g) ? 'Protest at the terminal' : 'Campaign stop')}</strong>`
    if (g.visited) html += `<small>${tr('Visit complete')}</small>`
    else if (distanceToStop() <= 135 && !driving) html += planButton(5, 0, 'Meet residents here')
    else
      html += `<small>${tr('Visit the terminal on foot to win extra votes once.')}</small>
      <button class="markCase" onclick="tour()">${icon('location', 17)} ${tr(distanceToStop() <= 135 ? 'Step out to campaign' : 'Mark on map')} · ${metric(distanceToStop())}</button>`
    html += '</div>'
  }
  return html + '</section>'
}
function budgetFeedback() {
  if (!g.log.length) return ''
  const next = weakest(g)
  const hint = !stableCity(g)
    ? `<button class="nextArea" onclick="issue(${next})">${tr('At risk')} · ${tr(sectors[next])} ${g.s[next]}% →</button>`
    : !elected(g)
      ? `<button class="nextArea" onclick="politics()">${tr('Campaign to win more votes')} →</button>`
      : `<button class="nextArea" data-act="progress">${tr('Both goals reached')} →</button>`
  return `<div role="status" class="receipt">${hint}</div>`
}
function showDecision(index = weakest(g)) {
  if (!g.started) return mandateIntro()
  if (g.done) return results()
  budgetTab = index
  const votes = shares(g)
  const lead = elected(g)
  const ready = wins(g)
  modal(
    () => showDecision(index),
    '',
    `${tr('City budget')}<span class="electionFunds">${icon('Budget', 21)} ${money(g.money, true)}</span>`,
    `<div class="budgetBoard">
       <div class="goalLine"><span>${tr('At least 50% in every area')}</span><b class="${stableCity(g) ? 'gain' : 'loss'}">${safeCount(g)} / 4</b></div>
       ${serviceStrip()}
       <button class="campaignTab" aria-pressed="${index === 4}" onclick="politics()">
         <span>${icon('Approval', 18)} ${tr('Campaign')}</span>
         <span class="${lead ? 'gain' : 'loss'}">${tr('You')} ${votes[0]}%</span><span>Soto ${votes[1]}%</span><span>León ${votes[2]}%</span>
       </button>
       ${casePlans(index)}
       ${budgetFeedback()}
       <div class="boardActions"><button data-act="goals">${tr('How to play')}</button>
       <button data-act="log">${tr('Decision log')}</button>
       <button class="${ready ? 'ready' : ''}" data-act="progress">${ready ? icon('check', 16) : ''}${tr('Results')}</button></div>
     </div>`
  )
}
// Number keys select an area only. Confirmation remains an explicit click
// or keyboard activation on the plan itself, including on touch devices.
document.addEventListener('keydown', (e) => {
  if (
    !popup.open ||
    e.repeat ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    !popup.querySelector('.budgetBoard')
  )
    return
  if (/^[1-4]$/.test(e.key)) showDecision(Number(e.key) - 1)
  if (e.code === 'KeyP') politics()
})
