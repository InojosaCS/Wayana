// The loopback launcher tags complete, self-contained builds. Never substitute
// cached content for an HTTP response from a running development server.
const key = 'puerto-ordaz-preview-v1'
const home = new URL('/', self.location.origin).href
async function update(response) {
  if (response.ok && response.headers.get('X-Puerto-Ordaz') === 'packed') {
    const copy = response.clone()
    const cache = await caches.open(key)
    await cache.put(home, copy)
  }
}
self.addEventListener('install', (event) => {
  event.waitUntil(
    fetch(home, { cache: 'no-store' })
      .then(update)
      .then(() => self.skipWaiting())
  )
})
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.mode !== 'navigate' || request.method !== 'GET' || request.url !== home) return
  const live = fetch(request)
  event.waitUntil(live.then(update).catch(() => {}))
  event.respondWith(live.catch(async () => (await caches.open(key)).match(home)))
})
