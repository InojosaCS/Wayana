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
// On the plan cards, pair each service icon with its actual before and after
// values. Accessible labels and the decision log retain the full names.
function offerEffects(preview) {
  const pair = (symbol, label, a, b, bad = false) => {
    if (a === b) return ''
    const text = tr(label) + ' ' + a + '% → ' + b + '%'
    return `<span class="${b > a !== bad ? 'gain' : 'loss'}" role="img" title="${text}" aria-label="${text}">${icon(symbol, 16)}<span>${a}</span> → ${b}%</span>`
  }
  return (
    preview.next.s.map((n, i) => pair(sectorIcons[i], sectors[i], g.s[i], n)).join('') +
    pair('alert', 'Corruption', g.pol.risk, preview.next.pol.risk, true) +
    pair('Approval', 'Votes', preview.votes[0] - preview.shift, preview.votes[0])
  )
}
function planButton(category, index, label, step) {
  const preview = previewPlan(g, category, index)
  if (!preview) return ''
  const { price, next, affordable } = preview
  const cost = price > 0 ? '−' + money(price) : money(price)
  const click = category === 5 ? 'tour()' : `purchase(${category},${index})`
  const suggested = step?.category === category && step.index === index
  const tag = lang === 'es' ? 'Sugerido' : 'Suggested'
  const badge = suggested ? `<small class="offerTag">${icon('star', 15)} ${tag}</small>` : ''
  return `<button class="offer ${index === -1 ? 'refund' : ''}${suggested ? ' suggestedPlan' : ''}" onclick="${click}" ${affordable ? '' : 'disabled'}>
    <strong>${tr(label)} <b>${cost}</b></strong>
    ${badge}
    <span class="effects offerPreview">${offerEffects(preview)}</span>
    ${affordable ? '' : `<small class="after short">${tr('Over budget')} ${money(Math.abs(next.money), true)}</small>`}
  </button>`
}
function casePlans(category, step) {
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
      <details class="changePlan" ${step?.category === category ? 'open' : ''}><summary>${lang === 'es' ? 'Cambiar plan' : 'Change plan'}</summary><small>${tr('Net price after refund')}</small>`
  }
  html +=
    '<div class="offers">' +
    plans.map((plan, i) => planButton(category, i, plan.name, step)).join('') +
    (current >= 0 ? planButton(category, -1, 'Remove plan', step) : '') +
    '</div>'
  if (current >= 0) html += '</details>'
  if (political) {
    html += `<div class="fieldVisit"><strong>${tr(protest(g) ? 'Protest at the terminal' : 'Campaign stop')}</strong>`
    if (g.visited) html += `<small>${tr('Visit complete')}</small>`
    else if (distanceToStop() <= 135 && !driving)
      html += planButton(5, 0, 'Meet residents here', step)
    else
      html += `<small>${tr('Visit the terminal on foot to win extra votes once.')}</small>
      <button class="markCase ${step?.category === 5 ? 'suggestedPlan' : ''}" onclick="tour()">${icon('location', 17)} ${tr(distanceToStop() <= 135 ? 'Step out to campaign' : 'Mark on map')} · ${metric(distanceToStop())}</button>`
    html += '</div>'
  }
  return html + '</section>'
}
function budgetFeedback(step) {
  if (!step)
    return wins(g)
      ? `<div role="status" class="receipt"><button class="nextArea" data-act="progress">${tr('Both goals reached')} →</button></div>`
      : ''
  const { category, target, preview } = step
  const tab = Math.min(category, 4)
  const name = tr(sectors[tab] || 'Campaign')
  const problem = tr(sectors[target] || 'Campaign')
  const saving = preview.price < 0 && target !== tab
  // In a shortfall the goal and the cheaper plan may live on different tabs.
  // Navigation never purchases a plan or overwrites the player's choice.
  if (tab === budgetTab)
    return saving
      ? `<div class="receipt" role="status">${icon('Budget', 18)} ${money(preview.price)} ${lang === 'es' ? 'para' : 'for'} ${problem}</div>`
      : ''
  const label = saving ? `${money(preview.price)} ${lang === 'es' ? 'para' : 'for'} ${problem}` : name
  const value = saving ? name : money(preview.price)
  return `<div role="status" class="receipt"><button class="nextArea" onclick="showDecision(${tab})">${icon(saving ? 'Budget' : sectorIcons[tab] || 'Approval', 19)}<span>${label}</span><b>${value}</b>${icon('chevron', 15)}</button></div>`
}
function showDecision(index) {
  if (!g.started) return mandateIntro()
  if (g.done) return results()
  const step = nextCityPlan(g)
  index ??= step ? Math.min(step.category, 4) : weakest(g)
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
       ${serviceStrip(step?.target)}
       <button class="campaignTab" ${step?.target === 4 ? 'aria-current="step"' : ''} aria-pressed="${index === 4}" onclick="politics()">
         <span>${icon('Approval', 18)} ${tr('Campaign')}</span>
         <span class="${lead ? 'gain' : 'loss'}">${tr('You')} ${votes[0]}%</span><span>Soto ${votes[1]}%</span><span>León ${votes[2]}%</span>
       </button>
       ${casePlans(index, step)}
       ${budgetFeedback(step)}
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
