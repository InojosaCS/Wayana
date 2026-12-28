// Scope every key to this project, even on a shared GitHub Pages origin.
// Populate from the HTTP cache only. Never pay for the first download twice.
const prefix = 'wayana-' + self.registration.scope + '-'
const version = prefix + 'VERSION'
const local = (path) => new URL(path, self.registration.scope).href
const files = new Set(/* STATIC */ [].map(local))
const pages = new Set(['./', './en/', './guia/', './en/guide/'].map(local))

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cachesHere = (await caches.keys()).filter((k) => k.startsWith(prefix))
      // Keep one previous release for open tabs and interrupted updates.
      for (const old of cachesHere.filter((k) => k !== version).slice(0, -1)) await caches.delete(old)
      await self.clients.claim()
    })()
  )
})
self.addEventListener('message', (event) => {
  if (event.data !== 'warm' || !event.source?.url) return
  const page = new URL(event.source.url)
  page.search = page.hash = ''
  if (!pages.has(page.href)) return
  event.waitUntil(
    (async () => {
      const storage = await caches.open(version)
      await Promise.all(
        [...files, page.href].map(async (url) => {
          try {
            if (await storage.match(url)) return
            const response = await fetch(url, { mode: 'same-origin', cache: 'only-if-cached' })
            if (response.status === 200) await storage.put(url, response)
          } catch {}
        })
      )
    })()
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const page = new URL(request.url)
  page.search = page.hash = ''
  const navigation = request.mode === 'navigate' && pages.has(page.href)
  if (!navigation && !files.has(request.url)) return
  const key = navigation ? page.href : request.url
  event.respondWith(
    (async () => {
      const storage = await caches.open(version).catch(() => null)
      if (!storage) return fetch(request)
      if (!navigation) {
        const saved = await storage.match(key)
        if (saved) return saved
      }
      try {
        const response = await fetch(request)
        if (response.status === 200) {
          const copy = response.clone()
          event.waitUntil(storage.put(key, copy).catch(() => {}))
          return response
        }
        return (await storage.match(key)) || response
      } catch (error) {
        const cached = await storage.match(key)
        if (cached) return cached
        throw error
      }
    })()
  )
})
