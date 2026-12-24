// The map, the response board and street navigation use the same four anchors.
let issueView = false
function hotIssue(i) {
  return !g.done && g.s[i] < safetyLine
}
function updateIssues() {
  const ready = g.deadline && !g.done
  const heading = g.done ? 'Your results' : ready ? 'City budget' : 'Five minutes to fix the city'
  const action = g.done ? 'Review' : ready ? 'Open' : 'Play'
  const summary = ready
    ? safeCount(g) + '/4 ' + tr('stable') + ' · ' + shares(g)[0] + '% ' + tr('of votes')
    : g.done
      ? tr('Election night')
      : 'Puerto Ordaz · 5:00'
  const html = `${portrait(ready ? 1 : 0)}<span><small>${summary}</small>${tr(heading)}</span><b>${tr(action)}</b>`
  $('nextVote').innerHTML = html
  $('issueDesk').innerHTML = html
  $('mapStats').innerHTML =
    `<span>${icon('Budget', 22)}<strong><small>${tr('Budget')}</small>${money(g.money, true)}</strong></span><span>${icon('Approval', 21)}<strong><small>${tr('Vote share')}</small>${shares(g)[0]}%</strong></span>`
  $('mapPins').innerHTML = cityCases
    .map(({ place }, i) => {
      const hot = hotIssue(i),
        ok = g.s[i] >= safetyLine
      return `<button class="issuePin ${hot ? 'urgent' : ''}" onclick="issue(${i})" aria-label="${place} · ${tr(sectors[i])} ${g.s[i]}%"><span>${icon(sectorIcons[i], 24)}<b class="${ok ? 'good' : ''}">${ok ? '✓' : '!'}</b></span><strong>${tr(sectors[i])} ${g.s[i]}%</strong></button>`
    })
    .join('')
}
function issue(i) {
  if (checkDeadline()) return
  if (g.done) return results()
  budgetTab = i
  if (!g.deadline) return mandateIntro()
  showDecision(i)
}
function visitIssue(i) {
  popup.close()
  if (!full) showMap(true)
  pin(issueSites[i])
}
function fitIssues() {
  const top = innerWidth < 690 ? 165 : 125,
    bottom = innerHeight < 540 ? 75 : 130
  const [x0, z0, x1, z1] = bounds(issueSites.flatMap((i) => sites[i].slice(1, 3)))
  zoomLevel = Math.max(
    0.01,
    Math.min((innerWidth - 118) / (x1 - x0), (innerHeight - top - bottom) / (z1 - z0))
  )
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
