// Check the published files and classic script ordering.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const html = fs.readFileSync('dist/index.html', 'utf8')
const source = fs.readFileSync('game/index.html', 'utf8')
for (const removed of [
  'id="mapLang"',
  'id="flat"',
  'id="tilt"',
  'id="satellite"',
  'id="flybar"',
  'id="directory"',
  'toggleBuildings()',
  'basemap=satellite',
])
  assert(!html.includes(removed), removed)
assert(!html.includes('id="termClock"'))
assert.match(
  source,
  /<nav id="views"[^>]*>[\s\S]*id="toStreet"[\s\S]*id="toMap"[\s\S]*<\/nav>\s*<div id="mapToolsPanel">/
)
assert(!html.includes('Compare views'))
assert(!html.includes('Measure drive'))
assert(!html.includes("$('mapLang')"))
const expected = [...source.matchAll(/<script src="([^"]+)"><\/script>/g)]
assert.equal(expected.at(-1)[1], 'play.js')
assert(expected.some(([, name]) => name === 'pique.js'))
const order = expected.map(([, name]) => name)
for (const [i, j] of [
  ['residential-roads', 'streets'],
  ['streetside-data', 'streetside'],
  ['streetside', 'streetscape'],
  ['more-avenues', 'architecture'],
  ['residential-facades', 'housing'],
]) {
  assert(order.includes(i + '.js') && order.indexOf(i + '.js') < order.indexOf(j + '.js'), i)
}
const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, name]) =>
  fs.readFileSync('dist/' + name, 'utf8')
)
const context = vm.createContext({ atob })
for (const part of scripts.slice(1, 3)) vm.runInContext(part, context)
assert.equal(vm.runInContext('city.blocks.length', context), 77859)
new vm.Script(scripts.join('\n;\n'))
assert(!html.includes('serviceWorker'))
assert(!html.includes('base64,'))
const files = fs.readdirSync('dist/assets')
const current = (file) => html.includes(file)
const images = files.filter((name) => name.endsWith('.webp') && current(name))
assert(images.length >= 13)
for (const image of images) {
  const bytes = fs.readFileSync('dist/assets/' + image)
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
}
for (const [dir, letters] of [
  ['reactions', 18],
  ['radio', 4],
]) {
  const tracks = [...source.matchAll(/src="(radio|reactions)\/([0-9]+\.mp3)"/g)]
    .filter(([, category]) => category === dir)
    .map(([, , name]) => name)
  assert.equal(tracks.length, letters)
  for (const file of tracks) {
    const audio = fs.readFileSync('game/' + dir + '/' + file)
    assert(
      files.some(
        (name) =>
          name.startsWith(file.slice(0, -4) + '-') &&
          name.endsWith('.mp3') &&
          current(name) &&
          fs.readFileSync('dist/assets/' + name).equals(audio)
      ),
      file
    )
  }
}
assert(fs.readFileSync('dist/licenses.txt', 'utf8').includes('Community Data License Agreement'))
assert(html.includes('© OpenStreetMap contributors'))
assert(html.includes('Google Open Buildings v1 &amp; v3'))
assert(html.includes('Contains modified Copernicus Sentinel data 2024'))
console.log("Verified the online game's media, map inventory, attribution and script order.")
