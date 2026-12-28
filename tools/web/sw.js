// Retire only this scope's previous page cache. Keep all saved game data.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const prefix = 'wayana-' + self.registration.scope + '-'
      const old = (await caches.keys()).filter((key) => key.startsWith(prefix))
      await Promise.all(old.map((key) => caches.delete(key)))
      await self.registration.unregister()
    })()
  )
})
