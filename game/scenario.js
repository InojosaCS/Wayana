// Shared by the browser worker, the optional local HTTP backend, and the
// live campaign poll. Only numbers cross the scenario boundary.
function electionVotes(s, p) {
  const you = Math.max(12, 18 + s[5] * 0.48 + p.reach * 0.8 - p.risk * 0.63)
  const left = Math.max(18, 40 + (100 - (s[1] + s[2] + s[3]) / 3) * 0.25 + p.mariela)
  const right = Math.max(18, 41 + (100 - (s[0] + s[4]) / 2) * 0.25 + p.rafael)
  const total = you + left + right
  const u = Math.round((you * 100) / total),
    m = Math.round((left * 100) / total)
  return [u, m, 100 - u - m]
}

function evaluateMandate({ s, pol, built }) {
  // These are counterfactuals. Neither infrastructure damage nor poll shifts
  // from one branch leak into another branch or the player's saved city.
  const limit = (v) => Math.max(0, Math.min(100, v))
  function outcome(services, politics) {
    const votes = electionVotes(services, politics)
    const floor = Math.min(...services.slice(0, 5))
    return {
      floor,
      weak: services.indexOf(floor),
      stable: floor >= 50,
      votes,
      reelected: votes[0] > Math.max(votes[1], votes[2]),
    }
  }
  const grid = s.slice()
  grid[0] = limit(grid[0] - Math.max(4, 14 - built[0] * 4))
  if (grid[0] < 50) grid[1] = limit(grid[1] - 8)
  if (grid[1] < 40) grid[2] = limit(grid[2] - 5)
  grid[5] = limit(grid[5] - (grid[0] < 50 ? 8 : 2))
  const strike = s.slice()
  strike[3] = limit(strike[3] - Math.max(5, 15 - built[3] * 5))
  if (strike[3] < 50) strike[4] = limit(strike[4] - 8)
  strike[5] = limit(strike[5] - (strike[3] < 50 ? 7 : 2))
  const audit = s.slice()
  audit[5] = limit(audit[5] - Math.ceil(pol.risk / 5))
  return [
    outcome(s, pol),
    outcome(grid, pol),
    outcome(strike, pol),
    outcome(audit, { ...pol, risk: limit(pol.risk + Math.floor(pol.risk * 0.33)) }),
  ]
}

if (typeof module !== 'undefined' && module.exports)
  module.exports = { evaluateMandate, electionVotes }
