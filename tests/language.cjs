const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  vm = require('node:vm')
const src = ['campaign', 'engine', 'politics', 'i18n']
  .map((n) => fs.readFileSync('game/' + n + '.js', 'utf8'))
  .join('\n')
  .split(/const fixedLabels\s*=/)[0]
vm.runInNewContext(src + '\n(' + verify.toString() + ')()', { assert, console })
function verify() {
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
    'Decide',
    'Search for a street or place',
    'Zoom in',
    'Zoom out',
    'Locate me',
    'Change map layer',
    'Rotate view',
    'On foot',
    'Show all five city issues',
    'Fast travel',
    'Remove waypoint',
    'Satellite ↗',
    'See this area in Google Maps',
  ])
    check(key)
  for (let [, n, desc] of works) {
    check(n)
    check(desc)
  }
  console.log(count, 'bilingual labels and narratives verified.')
}
