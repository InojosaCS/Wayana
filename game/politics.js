// Political consequences are fictional. Each quarter offers one public response and one field visit.
const tours = [0, 2, 8, 4, 13, 7, 11, 3, 6, 2, 1, 5, 4, 6, 8, 0]
const topics = [
  'Families from Unare have brought their spoiled groceries to Plaza del Hierro. They want a timetable for the power cuts.',
  'A supplier offers to pay for your campaign posters if you give his cousin the water contract without competing bids.',
  'Transit organizer Mariela Soto is live on the radio. She says the fare hike will eat up a week of wages for factory workers.',
  'Hospital staff are holding empty coolers outside the emergency room. A radio crew is asking why insulin deliveries are late.',
  'Business candidate Rafael León wants a hiring deal with the steelworks. His list of trainees has no public applications.',
  'Neighbors are blocking the park entrance over cloudy tap water. They want to see the lab results.',
  'A grid subcontractor has sent the same invoice twice. The finance director wants you to sign both before the grant expires.',
  'Soto has booked a rally outside the stadium. She is asking supporters to wear the colors of their local bus line.',
  'A neighborhood council has reserved every chair at the clinic meeting. Residents want a doctor on the late shift.',
  'Market vendors say the best stalls go to friends of the licensing office. A clerk is offering you a share of the fees.',
  'León is outside the mall with a petition for lower business taxes. He says your permits take longer than the construction.',
  'Drivers have parked across the terminal road. They want the potholes fixed before another axle breaks.',
  'A lighting contractor offers a campaign van if you quietly accept half as many lamps as the city ordered.',
  'Soto challenges you to a live debate on childcare and hospital shifts. Nurses have sent questions to the station.',
  'Mechanics want access to the new workshop. León promises to turn it over to a single operator if he wins.',
  'It’s the last evening of the campaign. Both rivals are broadcasting from Alta Vista while volunteers wait for instructions.',
]
const kinds = [
  'march',
  'deal',
  'debate',
  'march',
  'deal',
  'march',
  'deal',
  'debate',
  'march',
  'deal',
  'debate',
  'march',
  'deal',
  'debate',
  'march',
  'debate',
]
function initPol(s) {
  if (!s.pol)
    s.pol = {
      risk: 8,
      reach: 0,
      mariela: 0,
      rafael: 0,
      act: -1,
      visit: -1,
      headline: '',
      protests: 0,
      scandals: 0,
    }
  return s.pol
}
function incident(s) {
  return initPol(s).risk >= 50 ? 'audit' : kinds[s.q]
}
function protest(s) {
  return (
    !s.done &&
    s.choice < 0 &&
    initPol(s).act !== s.q &&
    (incident(s) === 'march' || Math.min(...levels(s)) < 30)
  )
}
function shares(s) {
  let p = initPol(s),
    a = s.s
  let you = Math.max(12, 18 + a[5] * 0.48 + p.reach * 0.8 - p.risk * 0.63)
  let left = Math.max(18, 40 + (100 - (a[1] + a[2] + a[3]) / 3) * 0.25 + p.mariela)
  let right = Math.max(18, 41 + (100 - (a[0] + a[4]) / 2) * 0.25 + p.rafael)
  let sum = you + left + right,
    u = Math.round((you * 100) / sum),
    m = Math.round((left * 100) / sum)
  return [u, m, 100 - u - m]
}
function elected(s) {
  const [u, m, r] = shares(s)
  return u > m && u > r
}
function poll(s) {
  let a = shares(s),
    p = initPol(s)
  return `<div class="poll">${['You', 'Mariela Soto', 'Rafael León'].map((n, i) => `<div><strong>${n} <b>${a[i]}%</b></strong><i><span style="width:${a[i]}%"></span></i></div>`).join('')}</div><div class="effects"><span class="loss">Corruption ${p.risk}%</span><span class="gain">Campaign reach ${p.reach}%</span></div>`
}
// name, cost, approval, corruption, reach, Soto, León, result
function responses(s) {
  return {
    march: [
      [
        'Meet the organizers',
        0,
        3,
        -2,
        3,
        -2,
        1,
        'The march disperses after an open meeting. Soto calls it a start.',
      ],
      [
        'Fund an emergency response',
        2,
        6,
        0,
        5,
        -3,
        -2,
        'Relief crews arrive. The organizers call off the blockade.',
      ],
      [
        'Leave the plaza to your rivals',
        0,
        -4,
        0,
        0,
        5,
        1,
        'Soto takes the microphone. Families carry their signs to the council.',
      ],
    ],
    deal: [
      [
        'Open the bidding records',
        1,
        3,
        -14,
        2,
        0,
        -3,
        'The comptroller publishes prices and supplier names.',
      ],
      [
        'Refuse the offer',
        0,
        1,
        -4,
        0,
        0,
        0,
        'You turn down the deal. The council keeps the existing process.',
      ],
      [
        'Accept the kickback',
        0,
        -3,
        28,
        15,
        2,
        4,
        'A contractor funds your advertising. A copy of the agreement reaches the opposition.',
      ],
    ],
    audit: [
      [
        'Cooperate and repay the city',
        3,
        -4,
        -38,
        -4,
        2,
        2,
        'The audit records the repayment. Your campaign loses a sponsor.',
      ],
      [
        'Publish the files and resign from procurement',
        0,
        -8,
        -26,
        -5,
        4,
        3,
        'An independent board takes over contracts. The press prints the invoices.',
      ],
      [
        'Deny the allegations',
        0,
        -13,
        7,
        0,
        6,
        7,
        'A second set of invoices leaks. Both rivals demand an inquiry.',
      ],
    ],
    debate: [
      [
        'Debate both rivals on local radio',
        0,
        s.s[5] >= 50 ? 3 : -2,
        0,
        5,
        -2,
        -2,
        'Listeners hear all three platforms and judge your record.',
      ],
      [
        'Run a neighborhood campaign',
        1,
        2,
        0,
        9,
        0,
        -1,
        'Volunteers take your platform door to door.',
      ],
      [
        'Let the service report speak',
        0,
        1,
        -3,
        1,
        2,
        2,
        'Soto and León split the airtime while you publish the accounts.',
      ],
    ],
  }[incident(s)]
}
function respond(s, i) {
  let p = initPol(s)
  if (s.done || s.choice >= 0 || p.act === s.q) return false
  const [name, c, a, r, h, m, l, result] = responses(s)[i]
  if (c > s.money) return false
  if (protest(s)) p.protests++
  if (incident(s) === 'audit') p.scandals++
  p.act = s.q
  p.risk = clamp(p.risk + r)
  p.reach = clamp(p.reach + h)
  p.mariela += m
  p.rafael += l
  p.headline = result
  apply(s, name, c, delta(-1, 0, a), result)
  return true
}
function finishPolitics(s) {
  let p = initPol(s)
  if (p.act !== s.q) {
    let penalty = protest(s) ? 5 : incident(s) === 'audit' ? 9 : 1
    if (protest(s)) p.protests++
    if (incident(s) === 'audit') p.scandals++
    p.mariela += 2
    p.rafael += 2
    p.act = s.q
    p.headline =
      penalty === 5
        ? 'Residents marched while your rivals addressed the crowd.'
        : penalty === 9
          ? 'An unanswered audit dominates the news.'
          : 'Your opponents had the airwaves to themselves.'
    p.headline += ' Approval −' + penalty + '.'
    apply(s, 'No public response', 0, delta(-1, 0, -penalty), p.headline)
  }
}
function distanceToStop() {
  const [n, x, z] = sites[tours[g.q]]
  return hyp(target().x - x, target().z - z)
}
function tour() {
  const p = initPol(g),
    place = sites[tours[g.q]]
  if (g.choice >= 0 || g.done || p.visit === g.q) return
  if (distanceToStop() > 135) {
    destination = tours[g.q]
    popup.close()
    showMap(true)
    pin(destination)
    return
  }
  if (driving) {
    popup.close()
    notice('Press E to step out and meet residents.')
    return
  }
  p.visit = g.q
  p.reach = clamp(p.reach + 5)
  p.risk = clamp(p.risk - 2)
  apply(
    g,
    'Canvassed at ' + place[0],
    0,
    delta(-1, 0, 2),
    'Volunteers collect signatures and recruit poll watchers. Campaign reach +5. Corruption −2.'
  )
  save()
  render()
  chime([330, 440, 660])
  politics()
}
function politics() {
  let p = initPol(g),
    closed = g.done || g.choice >= 0,
    s = sites[tours[g.q]],
    nearby = distanceToStop() <= 135
  let title = {
    march: 'Street protest',
    deal: 'A private offer',
    debate: 'Campaign trail',
    audit: 'Corruption investigation',
  }[incident(g)]
  let msg =
    incident(g) === 'audit'
      ? 'The comptroller has linked city contracts to your campaign. Soto and León have called a joint press conference.'
      : topics[g.q]
  const val = (n, label) => (n ? ' ' + label + ' ' + (n > 0 ? '+' : '') + n : '')
  modal(
    dateName(g.q) + ' · Mayoral race',
    closed ? 'Election watch' : p.act === g.q ? 'On the record' : title,
    poll(g) +
      (closed || p.act === g.q
        ? `<p>${p.headline}</p>`
        : `<p>${msg}</p>${responses(g)
            .map(
              ([n, c, a, r, h], i) =>
                `<button class="choice" ${c > g.money ? 'disabled' : ''} onclick="if(respond(g,${i})){save();render();politics()}"><strong>${n} <b>${money(c)}</b></strong><small>${val(a, 'Approval')} ${val(r, ' · Corruption')} ${val(h, ' · Reach')}</small></button>`
            )
            .join('')}`) +
      (!closed
        ? `<h3>Campaign stop · ${s[0]}</h3>${p.visit === g.q ? '<p>Visit complete. Reach +5, approval +2, corruption −2.</p>' : `<button class="primary wide" onclick="tour()">${nearby ? (driving ? 'Step out to campaign' : 'Meet residents here') : 'Mark on map · ' + metric(distanceToStop())}</button>`}`
        : '') +
      `<p class="hint">Soto gains when water, healthcare or transit fail. León campaigns on jobs and power. Corruption at 50% triggers an audit next quarter. Win the most votes and meet your service and approval targets.</p>` +
      primary(g.done ? 'Results' : 'Council desk', 'story')
  )
}
