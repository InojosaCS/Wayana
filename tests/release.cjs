// Test the actual portable artifact, including inline script order and media.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const html = fs.readFileSync('Puerto-Ordaz.html', 'utf8')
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
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length, expected.length)
// The first map frame can run between two inline scripts on a cold load.
assert.equal(expected.at(-1)[1], 'play.js')
assert(expected.some(([, path]) => path === 'pique.js'))
for (const [i, match] of scripts.entries()) {
  const name = expected[i][1]
  const content = fs.readFileSync('game/' + name, 'utf8')
  assert.equal(match[1].trim(), content.replaceAll('</script', '<\\/script').trim(), name)
}
// Classic scripts share a realm but have separate declaration passes.
// In particular a block function can leak a var into the next script.
const globals = vm.createContext({})
for (const [i, [, code]] of scripts.entries()) {
  const path = expected[i][1]
  if (path === 'engine.js') break
  if (
    [
      'map.js',
      'infill.js',
      'district-data.js',
      'district.js',
      'outskirts.js',
      'rooflines.js',
      'neighbourhoods.js',
      'villa-roads.js',
      'villa-latina.js',
    ].includes(path)
  )
    vm.runInContext(code, globals, { filename: path })
}
vm.runInContext(fs.readFileSync('game/engine.js', 'utf8'), globals, { filename: 'engine.js' })
new vm.Script(scripts.map((m) => m[1]).join('\n;\n'))
const images = [...html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)]
assert.equal(images.length, 1 + [...source.matchAll(/<img\b/g)].length)
assert(html.includes('Community Data License Agreement'))
for (const [, base64] of images) {
  const bytes = Buffer.from(base64, 'base64')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
}
assert(html.includes('data:font/woff2;base64,'))
for (let i = 0; i < 18; i++)
  assert(
    html.includes(
      'data:audio/mpeg;base64,' + fs.readFileSync('game/reactions/' + i + '.mp3').toString('base64')
    )
  )
for (const file of ['103', '62', '73', '53'])
  assert(
    html.includes(
      'data:audio/mpeg;base64,' + fs.readFileSync('game/radio/' + file + '.mp3').toString('base64')
    )
  )
assert(html.includes('© OpenStreetMap contributors'))
assert(html.includes('Google Open Buildings v1 &amp; v3'))
assert(html.includes('Contains modified Copernicus Sentinel data 2024'))
console.log(
  'Verified the offline HTML,',
  scripts.length,
  'inline scripts and',
  images.length,
  'WebP assets.'
)
