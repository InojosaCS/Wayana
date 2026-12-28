const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const source = fs.readFileSync('tools/web/players.js', 'utf8')
const newBrowser = () => new Map()
const visits = []
let sequence = Promise.resolve()
const locks = {
  request(_, action) {
    return (sequence = sequence.then(action))
  },
}
function visit(data, path = '/wayana/', options = {}) {
  const listeners = new Map()
  const context = {
    location: new URL(path, 'https://inojosacs.github.io'),
    navigator: { locks, ...options.privacy },
    document: {
      hidden: false,
      getElementById: (id) => (id === 'startup' ? options.interrupted : id === 'cityToggle'),
      querySelector: () => null,
    },
    localStorage: {
      getItem: (key) => data.get(key),
      setItem: (key, value) => {
        if (options.storageError) throw new Error('storage denied')
        data.set(key, value)
      },
      removeItem: (key) => data.delete(key),
    },
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type) => listeners.delete(type),
    AbortSignal,
    async fetch(url, init) {
      visits.push([url, init])
      if (options.failure === 'network') throw new Error('No network')
      return {
        ok: options.failure !== 'http',
        json: async () => ({ value: options.failure === 'invalid' ? null : '1' }),
      }
    },
  }
  vm.runInNewContext(source, context)
  listeners.get('load')()
  return (name, event) => listeners.get(name)?.({ isTrusted: true, ...event })
}
async function run() {
  const data = newBrowser()
  await visit(data, '/wayana/', { interrupted: true })('pointerdown')
  const es = visit(data)
  const en = visit(data, '/wayana/en/')
  await es('pointerdown', { isTrusted: false })
  await en('keydown', { repeat: true })
  assert.equal(visits.length, 0)
  await Promise.all([es('pointerdown'), en('keydown')])
  await es('keydown')
  await visit(data, '/wayana/index.html')('pointerdown')
  assert.deepEqual([...data.entries()], [['wayana.playerCount.v1', '1']])
  assert.equal(visits.length, 1)
  const [url, init] = visits[0]
  assert.match(url, /\/hit\/wayana_1509459566_players_v1$/)
  assert.equal(init.method, 'POST')
  assert.equal(init.credentials, 'omit')
  assert.equal(init.referrerPolicy, 'no-referrer')
  assert.equal(init.body, undefined)
  for (const path of ['/wayana/guia/', '/wayana/en/guide/', 'http://localhost:7330/wayana/', '/']) {
    await visit(newBrowser(), path)('pointerdown')
  }
  for (const privacy of [{ globalPrivacyControl: true }, { doNotTrack: '1' }, { webdriver: true }]) {
    await visit(newBrowser(), '/wayana/', { privacy })('pointerdown')
  }
  await visit(newBrowser(), '/wayana/', { storageError: true, privacy: { locks: null } })('keydown')
  assert.equal(visits.length, 1)
  const second = newBrowser()
  await visit(second, '/wayana/en/', { privacy: { locks: null } })('keydown')
  assert.equal(visits.length, 2)
  for (const failure of ['invalid', 'network', 'http']) {
    const retry = newBrowser()
    const before = visits.length
    await visit(retry, '/wayana/', { failure })('pointerdown')
    assert.equal(retry.size, 0)
    await visit(retry)('keydown')
    assert.equal(visits.length, before + 2)
    assert.equal(retry.size, 1)
  }
  console.log(
    'Browser deduplication, language changes, concurrent tabs, privacy preferences and recovery verified with mock requests.'
  )
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
