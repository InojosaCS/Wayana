const initial = () => ({
  money: 12,
  q: 0,
  s: [32, 43, 56, 38, 48, 42],
  pop: 624500,
  work: -1,
  choice: -1,
  log: [],
  built: [0, 0, 0, 0, 0],
  done: false,
})
const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n))
const dateName = (q) => 'Year ' + (Math.floor(q / 4) + 1) + ' · Q' + ((q % 4) + 1)
const levels = (g) => g.s.slice(0, 5)
const stableCity = (g) => Math.min(...levels(g)) >= 45
const wins = (g) => stableCity(g) && elected(g)
const income = (g) => 3 + Math.floor(g.s[4] / 30)
const weakest = (g) => g.s.indexOf(Math.min(...levels(g)))
const delta = (i, n, a = 0) => [0, 1, 2, 3, 4].map((j) => (j === i ? n : 0)).concat(a)
function options(g) {
  const choices = stories[g.q].slice(4).map((o) => o.slice())
  if (g.q === 15) choices[0][2] = delta(weakest(g), 17, 3)
  if (g.q === 3 && g.s[0] < 50)
    choices[2].splice(
      2,
      2,
      [0, 0, -7, 0, 0, -5],
      'A second blackout spoils the doses. Families have to rebook.'
    )
  if (g.q === 5 && g.s[1] >= 60) {
    choices[0][1] -= 2
    choices[0][0] += ' · early repairs discount'
  }
  if (g.q === 8 && g.s[3] >= 60) {
    choices[0][1] -= 2
    choices[0][0] += ' · transit discount'
  }
  if (g.q === 14 && g.s[0] >= 65) {
    choices[0][1] -= 2
    choices[0][0] += ' · grid discount'
  }
  return choices
}
function apply(g, name, price, d, report) {
  const prev = g.s
  g.money -= price
  g.s = prev.map((n, i) => clamp(n + d[i]))
  g.log.unshift({ q: g.q, name, price, d: g.s.map((n, i) => n - prev[i]), report })
}
function invest(g, i) {
  if (g.work >= 0 || g.done || g.choice >= 0 || g.money < 4 || g.s[i] >= 100) return false
  apply(
    g,
    works[i][1],
    4,
    delta(i, 10, 1),
    works[i][0] + ' crews complete phase ' + ++g.built[i] + '.'
  )
  g.work = i
  return true
}
function decide(g, i) {
  const choice = options(g)[i]
  if (g.done || g.choice >= 0 || g.money < choice[1]) return false
  finishPolitics(g)
  apply(g, ...choice)
  g.choice = i
  return true
}
function forecast(g) {
  let d = [0, 0, 0, 0, 0, 0],
    notes = []
  if (g.q === 0 && g.choice === 1) {
    d[0] -= 10
    notes.push('Generator rentals expire. Power −10.')
  }
  if (g.q === 15) return [0, d, 'Your term ends after this vote.', 0]
  if (g.q % 4 === 3) {
    for (let i = 0; i < 5; i++) d[i] -= 5
    notes.push('Annual wear reduces each service by 5.')
  }
  if (g.s[0] + d[0] < 40) {
    d[1] -= 2
    notes.push('Unreliable power slows pumps. Water −2.')
  }
  if (g.s[1] + d[1] < 40) {
    d[2] -= 2
    notes.push('Water shortages strain clinics. Healthcare −2.')
  }
  let low = levels(g).filter((v, i) => v + d[i] < 45).length
  d[5] = low ? -low : 1
  notes.push(
    low
      ? 'Approval falls by ' + low + ' for services below 45%.'
      : 'Every service meets basic needs. Approval +1.'
  )
  let move = Math.round((levels(g).reduce((a, b) => a + b) / 5 - 50) * 4) * 10
  return [income(g), d, notes.join(' '), move]
}
function advance(g) {
  if (g.done || g.choice < 0) return
  if (g.q === 15) {
    g.done = true
    return
  }
  const [fund, d, note, move] = forecast(g)
  g.pop += move
  apply(g, 'Quarterly report', -fund, d, note + ' Population ' + (move >= 0 ? '+' : '') + move + '.')
  g.q++
  g.choice = -1
  g.work = -1
}
