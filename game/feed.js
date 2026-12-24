// One gesture commits one response. The next card is derived from the save,
// so closing the dialog or refreshing mid-round cannot skip a council vote.
function swipeChoice(dx, dy) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 55) return -1
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return dx < 0 ? 0 : 2
  return -dy > Math.abs(dx) * 1.2 ? 1 : -1
}
function showDecision() {
  const p = initPol(g)
  const political = p.act !== g.q
  const [, avatar, crisis, message] = stories[g.q]
  const [title, prompt] = political ? debatePrompt(g) : [crisis, briefing(message)]
  const choices = political ? responses(g) : options(g)
  // Vary placement between incidents so a single repeated swipe cannot
  // automatically buy the most expensive viable option every time.
  const offset = (g.q + (political ? 0 : Math.floor(g.q / 3))) % 3
  const order = [offset, (offset + 1) % 3, (offset + 2) % 3]
  const previous = g.log[0]?.name === 'Quarterly report' ? g.log[1] : g.log[0]
  const status = political
    ? `<span>${tr('Corruption')} ${p.risk}%</span><span>${tr('Reach')} ${p.reach}%</span>`
    : `<span>${tr('Approval')} ${g.s[5]}%</span>`
  function action([label, price, d, r, h], i) {
    const changes = political
      ? [
          [d, 'Approval'],
          [r, 'Corruption'],
          [h, 'Reach'],
        ]
      : d.map((n, j) => [n, sectors[j] || 'Approval'])
    const effect = changes
      .filter(([n]) => n)
      .map(
        ([n, key]) =>
          `<span class="${n > 0 !== (key === 'Corruption') ? 'benefit' : 'cost'}">${tr(key)} ${n > 0 ? '+' : ''}${n}</span>`
      )
      .join(' ')
    return `<button class="answer" data-act="${political ? 'answer' : 'vote'}${i}" ${price > g.money ? 'disabled' : ''}><i aria-hidden="true">${['←', '↑', '→'][order.indexOf(i)]}</i><span><strong>${tr(label)}</strong><small>${effect}</small></span><b>${tr(money(price))}</b></button>`
  }
  modal(
    showDecision,
    political ? 'Campaign' : advisors[avatar],
    title,
    `<section class="decision">
     <p class="question">${tr(prompt)}</p>
     <div class="balance"><b>${icon('Budget', 20)} $${g.money}M</b>${status}</div>
     ${political ? '' : serviceStrip()}
     <small class="gesture">${tr('Swipe or tap a choice')}</small>
     ${order.map((i) => action(choices[i], i)).join('')}
     </section>
     ${previous ? `<p class="feedback" role="status">${tr(previous.report)}</p>` : ''}
     <nav class="more"><button onclick="politics()">${tr('Politics')}</button><button onclick="office()">${tr('Public works')}</button><button data-act="log">${tr('Decision log')}</button></nav>`,
    political ? 0 : avatar
  )
  const card = popup.querySelector('.decision')
  attachSwipe(card)
  card.querySelector('.answer:enabled')?.focus({ preventScroll: true })
}
function attachSwipe(card) {
  let start
  const buttons = [...card.querySelectorAll('.answer')]
  function highlight(index) {
    buttons.forEach((button, i) => button.classList.toggle('aim', i === index))
  }
  card.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    start = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  card.onpointermove = (e) => {
    if (start?.id !== e.pointerId) return
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    // Preserve the original tap target until this is clearly a drag.
    if (hyp(dx, dy) > 12) card.setPointerCapture(e.pointerId)
    highlight(swipeChoice(dx, dy))
  }
  card.onpointercancel = () => {
    start = null
    highlight(-1)
  }
  card.onpointerup = (e) => {
    if (start?.id !== e.pointerId) return
    const choice = swipeChoice(e.clientX - start.x, e.clientY - start.y)
    start = null
    highlight(-1)
    if (choice >= 0 && card.isConnected && popup.open) buttons[choice].click()
  }
}
document.addEventListener('keydown', (e) => {
  if (!popup.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
  const index = ['ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(e.key)
  const i = index < 0 && /^[123]$/.test(e.key) ? Number(e.key) - 1 : index
  const btn = popup.querySelectorAll('.decision .answer')[i]
  if (btn) {
    e.preventDefault()
    btn.click()
  }
})
