const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  vm = require('node:vm')
const src = ['campaign', 'engine', 'scenario', 'politics', 'i18n']
  .map((n) => fs.readFileSync('game/' + n + '.js', 'utf8'))
  .join('\n')
  .split(/const fixedLabels\s*=/)[0]
vm.runInNewContext(src + '\n(' + verify.toString() + ')()', { assert, console, vm })
function verify() {
  assert.equal(lang, 'es', 'Spanish starts a fresh game')
  for (const locale of ['en', 'es']) {
    lang = locale
    const buttons = languageLabel().split('<button').slice(1)
    assert.equal(buttons.length, 2)
    for (const [i, code] of ['es', 'en'].entries()) {
      assert(buttons[i].includes('lang="' + code + '"'))
      assert(buttons[i].includes('aria-pressed="' + (code === locale) + '"'))
    }
  }
  // Exercise the same handler in every view. Keep these stubs narrow so
  // calling gameplay actions during a language change fails the test.
  const storage = new Map(),
    updates = []
  const popup = { open: false, scrollTop: 37, querySelector: () => null }
  const nodes = { lang: { contains: () => false }, mapDetail: { hidden: true } }
  const matches = { hidden: true }
  const view = {
    assert,
    popup,
    matches,
    document: {},
    $: (id) => nodes[id],
    lastPrompt: 'Switch views',
    localStorage: { setItem: (key, value) => storage.set(key, value) },
    applyLanguage() {
      updates.push('labels')
    },
    render() {
      updates.push('scene')
    },
    destination: 'Loyola',
    waypoint: () => 61,
    renderPoint: (point, name) => updates.push([point, name]),
    showMatches: () => updates.push('results'),
    checkDeadline: () => false,
    refreshDialog: () => {
      updates.push('card')
      popup.scrollTop = 0
    },
  }
  const change = vm.runInNewContext(
    '(' + changeLanguage.toString() + ')',
    Object.assign(view, { lang: 'es' })
  )
  for (const driving of [false, true]) {
    view.driving = driving
    change()
    assert.deepEqual(updates.splice(0), ['labels', 'scene'])
    assert.equal(view.driving, driving)
    assert.equal(storage.get('pzo.language'), driving ? 'es' : 'en')
  }
  nodes.mapDetail.hidden = matches.hidden = false
  change('en')
  assert.deepEqual(updates.splice(0), ['labels', 'scene', [61, 'Loyola'], 'results'])
  change('en')
  assert.deepEqual(updates, [])
  nodes.mapDetail.hidden = matches.hidden = true
  popup.open = true
  change('es')
  assert.deepEqual(updates.splice(0), ['labels', 'scene', 'card'])
  assert.equal(popup.scrollTop, 37)
  // An expired vote cannot be reopened by the language switch.
  view.checkDeadline = () => true
  view.localStorage.setItem = () => {
    throw Error('storage unavailable')
  }
  change('en')
  assert.deepEqual(updates, ['labels', 'scene'])
  assert.equal(view.lang, 'en')
  const g = initial()
  let count = 0
  function check(text) {
    lang = 'en'
    assert.equal(tr(text), text)
    lang = 'es'
    const value = tr(text)
    assert(value && value !== text, 'Missing translation ' + text)
    count++
  }
  stories.forEach((story, i) => {
    g.q = i
    check(story[2])
    check(story[3])
    check(topics[i])
    check(dateName(i))
    for (let [n, , , result] of options(g)) {
      check(n)
      check(result)
    }
    for (let [n, , , , , , , result] of responses(g)) {
      check(n)
      check(result)
    }
  })
  initPol(g).risk = 65
  for (let [n, , , , , , , result] of responses(g)) {
    check(n)
    check(result)
  }
  for (const key of [
    'Map',
    'Street',
    'Switch views',
    'Issues',
    'Search Puerto Ordaz',
    'Drive Alta Vista',
    'Decision needed',
    'Five minutes to fix the city',
    'Start · 5:00',
    'Get more votes than both rivals. A tie loses.',
    'Keep all five services at 45% or higher.',
    'Time’s up',
    'You earned another term',
    'The city holds. You lost the vote.',
    'Reelected in a city in crisis',
    'A new mayor inherits a crisis',
    'What could change the result?',
    'Another blackout',
    'A transit strike',
    'A public audit',
    'Decide',
    'Search for a street or place',
    'Zoom in',
    'Zoom out',
    'Locate me',
    'Rotate view',
    'On foot',
    'Show all five city issues',
    'Fast travel',
    'Remove waypoint',
  ])
    check(key)
  for (let [, n, desc] of works) {
    check(n)
    check(desc)
  }
  assert.match(languageLabel(), /English/)
  lang = 'en'
  assert.match(languageLabel(), /Español/)
  console.log(count, 'bilingual labels and narratives verified.')
}
