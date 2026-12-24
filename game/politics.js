// Public pressure stays at the bus terminal until the restored schedule
// serves shift workers. A field visit is always optional and can happen once.
const campaignSite = () => issueSites[1]
const protest = (state) => !state.done && !!state.deadline && state.s[1] < safetyLine
function shares(state) {
  const { s, pol } = ballot(state)
  return electionVotes(s, pol)
}
function elected(state) {
  const [you, soto, leon] = shares(state)
  return you > Math.max(soto, leon)
}
function poll(state) {
  const votes = shares(state)
  return `<div class="poll">${['You', 'Mariela Soto', 'Rafael León'].map((name, i) => `<div><strong>${tr(name)} <b>${votes[i]}%</b></strong><i><span style="width:${votes[i]}%"></span></i></div>`).join('')}</div>`
}
function distanceToStop() {
  const [, x, z] = sites[campaignSite(g)]
  return hyp(target().x - x, target().z - z)
}
function tour() {
  if (checkDeadline() || !g.deadline || g.done || g.visited) return
  if (distanceToStop() > 135) return visitIssue(1)
  if (driving) {
    popup.close()
    notice('Press E to step out and meet residents.')
    return
  }
  purchase(5, 0)
}
function politics() {
  if (checkDeadline()) return
  if (g.done) return results()
  if (!g.deadline) return mandateIntro()
  showDecision(4)
}
