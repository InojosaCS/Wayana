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
  if ($('nightShift')) {
    const es = lang === 'es'
    if ($('mayorOpen'))
      $('mayorOpen').innerHTML =
        '<small>' + (es ? 'GOBERNAR' : 'GOVERN') + '</small>' + (es ? 'Alcaldía' : 'Mayor')
    $('nightShift').innerHTML =
      '<small>ALTA VISTA · GPS</small>' +
      (g.uyapar ? '✓ ' : '') +
      '<span class="missionPrefix">' +
      (es ? 'Misión' : 'Mission') +
      ' · </span>' +
      (es ? '¡Prende la final!' : 'Power the final!') +
      ' →'
    $('nextVote').innerHTML =
      '<span><small>WAYANA · ' +
      (es ? 'ALCALDÍA' : 'CITY HALL') +
      '</small>' +
      (g.done ? tr('Your results') : es ? 'Elecciones' : 'Election') +
      '</span>'
  } else $('nextVote').innerHTML = html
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
// Use the long screen axis for the route from Unare to Los Olivos.
// Fit the four ground anchors through the real perspective projection.
// Only this explicit overview can zoom further out on a narrow phone.
let issueScale = Infinity
function issueBearing() {
  return inFlight() && innerHeight > innerWidth * 1.18 ? -1.39 : 0
}
function fitIssues() {
  const top = Math.min(innerHeight * 0.29, innerWidth < 690 ? 165 : 125),
    bottom = Math.min(innerHeight * 0.24, innerHeight < 540 ? 75 : 130)
  const pad = innerWidth < 690 ? 51 : 104
  const points = issueSites.map((i) => sites[i].slice(1, 3))
  azimuth = issueBearing()
  inclination = 34
  const c = cos(azimuth),
    s = sin(azimuth)
  const [l, t, r, b] = bounds(points.flatMap(([x, z]) => [x * c - z * s, x * s + z * c]))
  const side = (l + r) / 2,
    depth = (t + b) / 2
  centerX = side * c + depth * s
  centerZ = depth * c - side * s
  let low = 0.01,
    high = 1.5
  for (let step = 0; step < 14; step++) {
    zoomLevel = (low + high) / 2
    if (
      points.every(([x, z]) => {
        const [u, v] = projectMap(x, z)
        return u >= pad && u <= innerWidth - pad && v >= top && v <= innerHeight - bottom
      })
    )
      low = zoomLevel
    else high = zoomLevel
  }
  zoomLevel = issueScale = low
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
