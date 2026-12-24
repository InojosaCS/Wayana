// One map for service decisions, campaign stops and street navigation.
const issueSites = [2, 7, 4, 10, 13]
let issueView = false
function hotIssue(i) {
  return !g.done && g.choice < 0 && i === (g.q === 15 ? weakest(g) : stories[g.q][0])
}
function updateIssues() {
  const current = g.done ? 'Your results' : g.choice >= 0 ? 'Quarterly report' : stories[g.q][2]
  const next = $('nextVote')
  const decision = !g.done && g.choice < 0
  next.innerHTML = `${portrait(stories[g.q][1])}<span><small>${tr(decision ? 'Decision needed' : dateName(g.q))}</small>${tr(current)}</span><b>${tr(decision ? 'Decide' : 'Review')}</b>`
  if (!g.deadline && !g.done)
    next.innerHTML = `${portrait(1)}<span><small>${tr('Puerto Ordaz · 05:00')}</small>${tr('Five minutes to fix the city')}</span><b>${tr('Play')}</b>`
  $('mapStats').innerHTML = [
    ['Budget', '$' + g.money + 'M'],
    ['Population', g.pop.toLocaleString(lang === 'es' ? 'es-VE' : 'en-US')],
    ['Approval', g.s[5] + '%'],
  ]
    .map(
      ([name, value]) =>
        `<span>${icon(name, 24)}<strong><small>${tr(name)}</small>${value}</strong></span>`
    )
    .join('')
  $('mapPins').innerHTML = sectors
    .map((s, i) => {
      const hot = hotIssue(i),
        good = g.s[i] >= 45
      return `<button class="issuePin ${hot ? 'urgent' : ''}" onclick="issue(${i})" aria-label="${works[i][0]} · ${tr(s)} ${g.s[i]}%"><span>${icon(s, 24)}${hot ? '<b>!</b>' : good ? '<b class="good">✓</b>' : ''}</span><strong>${works[i][0]}</strong></button>`
    })
    .join('')
  $('issueDesk').innerHTML =
    `${portrait(stories[g.q][1])}<span><small>${tr(dateName(g.q))} · $${g.money}M</small>${tr(g.done ? 'Your results' : g.choice >= 0 ? 'Quarterly report' : stories[g.q][2])}</span><b>${tr('Review')}</b>`
}
function issue(i) {
  const s = sectors[i],
    site = issueSites[i],
    place = works[i][0]
  modal(
    () => issue(i),
    place + ' · ' + s + ' ' + g.s[i] + '%',
    hotIssue(i) ? stories[g.q][2] : works[i][1],
    `<p>${works[i][2]}</p><div class="meter"><i style="width:${g.s[i]}%;background:${colors[i]}"></i></div>
 ${hotIssue(i) ? primary('Council vote', 'story') : ''}
 <button class="choice" data-act="project${i}">${tr('Public works')} · $4M</button>
 <button class="choice" onclick="popup.close();moveSim(sites[${site}])">${tr('Move here')} · ${place}</button>
 <button class="choice" onclick="popup.close();pin(${site})">${tr('Street map')} · ${sites[site][0]}</button>`,
    i === 2 ? 3 : i > 2 ? 2 : 1
  )
}
function fitIssues() {
  const top = innerWidth < 690 ? 165 : 125,
    bottom = innerHeight < 540 ? 75 : 130
  const [x0, z0, x1, z1] = bounds(issueSites.flatMap((i) => sites[i].slice(1, 3)))
  zoomLevel = Math.max(
    0.01,
    Math.min((innerWidth - 118) / (x1 - x0), (innerHeight - top - bottom) / (z1 - z0))
  )
  // The issue fit uses a north-up rectangle. Keep all five pins visible on
  // large displays even when the previous landmark camera faced west.
  if (inFlight()) zoomLevel = Math.min(zoomLevel * 0.9, VERTICAL_ZOOM)
  centerX = (x1 + x0) / 2
  centerZ = (z1 + z0) / 2 + (bottom - top) / 2 / zoomLevel
}
function showIssues() {
  if (!full) showMap(true)
  closeSearch()
  issueView = true
  $('mapDetail').hidden = true
  $('issueDesk').hidden = false
  fitIssues()
  refreshMap()
}
