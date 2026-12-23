// Run the browser worker against an in-memory network and cache. The
// original issue was a blank page when the local server stopped.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const origin = 'http://127.0.0.1:7325'
const listeners = new Map(),
  entries = new Map()
const self = {
  location: { origin },
  clients: { claim() {} },
  skipWaiting() {},
  addEventListener: (name, fn) => listeners.set(name, fn),
}
const caches = {
  open: async () => ({
    put: (url, value) => entries.set(url, value),
    match: (url) => entries.get(url)?.clone(),
  }),
}
function packed(text) {
  return new Response(text, { headers: { 'X-Puerto-Ordaz': 'packed' } })
}
let network = () => packed('one')
vm.runInNewContext(fs.readFileSync('tools/preview-worker.js', 'utf8'), {
  self,
  URL,
  caches,
  fetch: async () => network(),
})
async function run(name, path = '/') {
  const request = { method: 'GET', mode: 'navigate', url: origin + path }
  let background, response
  listeners.get(name)({
    request,
    waitUntil: (job) => (background = job),
    respondWith: (job) => (response = job),
  })
  await background
  if (response) return (await response).text()
}
async function verify() {
  await run('install')
  await run('activate')
  const offline = () => {
    throw new TypeError('Connection refused')
  }
  network = offline
  assert.equal(await run('fetch'), 'one')
  assert.equal(await run('fetch', '/unrelated'), undefined)
  network = () => packed('two')
  assert.equal(await run('fetch'), 'two')
  network = () => new Response('dev')
  assert.equal(await run('fetch'), 'dev')
  network = offline
  assert.equal(await run('fetch'), 'two')
  assert.equal(entries.size, 1)
  console.log('Offline preview, build upgrades and route isolation verified.')
}
verify().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
