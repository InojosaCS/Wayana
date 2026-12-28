// Scope every key to this project, even on a shared GitHub Pages origin.
// Populate from the HTTP cache only. Never pay for the first download twice.
const prefix = 'wayana-' + self.registration.scope + '-'
const version = prefix + '0099cce2797c'
const local = (path) => new URL(path, self.registration.scope).href
const files = new Set(["assets/nunito-c7f6e7445922.woff2", "assets/people-2774cbc07211.webp", "assets/style-e8c4b12c284f.css", "assets/three-170c6789f432.js", "assets/map-7fc3370c1b6b.js", "assets/buildings-c2ebf05e0826.js", "assets/world-8e4bc3fa186a.js", "assets/architecture-c5b918ed64ba.js", "assets/game-7afd07d14d67.js", "assets/sky-8f90465b2620.webp", "assets/asphalt-7741fd48b023.webp", "assets/towers-4f4e04f5590b.webp", "assets/doors-56ed004dfcc9.webp", "assets/brick-25409800eec2.webp", "assets/music-4dd434f2e915.webp", "assets/gallery-4238632964bd.webp", "assets/regional-ead0c0c692c7.webp", "assets/terrain-e0a9d7bc0a84.webp", "assets/crowns-ab5c813ff4a1.webp", "assets/canopy-5670252de622.webp", "assets/facades-ec57993cba7d.webp", "assets/shops-f9afc9773d06.webp", "icon.svg", "assets/chilemex-cc8fb043f433.webp"].map(local))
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
