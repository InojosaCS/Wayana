// npm run build:web -- /path/to/staging && npm run test:web -- /path/to/staging
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = process.argv[2]
const base = 'https://inojosacs.github.io/wayana/'
const get = (name) => fs.readFileSync(path.join(root, name), 'utf8')
const local = (url) => {
  assert(url.startsWith(base), url)
  const name = url.slice(base.length).split('#')[0]
  return name + (name.endsWith('/') || !name ? 'index.html' : '')
}
const urls = [...get('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const expected = ['', 'en/', 'guia/', 'en/guide/'].map((p) => base + p)
assert.deepEqual(urls.sort(), expected.sort())
const guideLinks = new Set()
const titles = new Set()
const js = []
for (const url of urls) {
  const html = get(local(url))
  const en = url.startsWith(base + 'en/')
  const guide = /guia|guide/.test(url)
  const lang = en ? 'en' : 'es'
  const title = html.match(/<title>(.*?)<\/title>/)[1]
  titles.add(title)
  assert(html.includes('<html lang="' + lang + '">'))
  assert(html.includes('<link rel="canonical" href="' + url + '">'))
  assert.match(title, /Wayana/)
  assert.match(title, /Puerto Ordaz/)
  assert.match(title, /Ciudad Guayana/)
  assert(html.includes('<meta property="og:site_name" content="Wayana">'))
  assert(html.includes('<meta property="og:url" content="' + url + '">'))
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1)
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
  assert.equal(schema.url, url)
  assert.equal(schema.inLanguage, lang)
  assert.equal(schema['@type'], guide ? 'WebPage' : 'VideoGame')
  assert(fs.existsSync(path.join(root, local(schema.image))))
  for (const [language, place] of [
    ['es', guide ? 'guia/' : ''],
    ['x-default', guide ? 'guia/' : ''],
    ['en', guide ? 'en/guide/' : 'en/'],
  ])
    assert(
      html.includes('hreflang="' + language + '" href="' + base + place + '"'),
      language + ' on ' + url
    )
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = new URL(href, url)
    if (target.origin !== new URL(base).origin) continue
    const name = local(target.href)
    assert(fs.existsSync(path.join(root, name)), name)
    if (guide && target.hash && !target.href.startsWith(url)) {
      assert.equal(target.href.split('#')[0], base + (en ? 'en/' : ''))
      guideLinks.add(target.hash)
    }
  }
  assert.equal(html.includes('function countWayanaPlayers'), !guide)
  assert.equal(html.includes('countapi.mileshilliard.com/api/v1/hit/'), !guide)
  if (guide) {
    assert(!html.includes('<script defer'))
    continue
  }
  assert.match(title, en ? /online game/ : /Juego online/)
  assert(html.includes('id="tourLink"'))
  assert.equal((html.match(/<audio .*?preload="none"/g) || []).length, 22)
  assert.equal((html.match(/class="radioTrack" data-opt-in/g) || []).length, 4)
  assert(!html.includes('base64,'))
  const chunks = [...html.matchAll(/<script defer src="([^"]+)"/g)].map((m) =>
    local(new URL(m[1], url).href)
  )
  assert.equal(chunks.length, 6)
  if (!js.length) js.push(...chunks)
  else assert.deepEqual(js, chunks)
}
assert.equal(titles.size, 4)
assert(guideLinks.size >= 102)
for (const stop of [
  '#villa-latina',
  '#plaza-villa-latina',
  '#villa-viseo',
  '#mural-leiria',
  '#suprema',
  '#saba',
  '#macagua-iii',
  '#camcaroni',
  '#piedra-fundacional',
  '#cisne-negro',
  '#san-antonio',
  '#la-rubiera',
  '#el-guamo-03',
])
  assert(guideLinks.has(stop), stop)
const context = vm.createContext({ atob })
const original = vm.createContext({})
const readCity = (c) => vm.runInContext('JSON.stringify(city)', c)
for (const [i, id] of ['map', 'infill'].entries()) {
  vm.runInContext(fs.readFileSync('game/' + id + '.js', 'utf8'), original)
  // The remainder of the buildings chunk appends the other unchanged layers.
  const code = get(js[i + 1])
  vm.runInContext(i ? code.split('\n;\n')[0] : code, context)
  assert(readCity(original) === readCity(context), id + ' must reconstruct all rows exactly')
}
new vm.Script(js.map(get).join('\n;\n'))
new vm.Script(get('sw.js'))
console.log(
  'Verified four canonical pages, translated links, sitemap, packaged files and exact road, roof and water geometry.'
)
