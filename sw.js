const cacheName = 'riftdrive-e9df138d205b'
const files = [
  './',
  'index.html',
  'app.js',
  'game.js',
  'builds.js',
  'demo.js',
  'progress.js',
  'trials.js',
  'campaign.js',
  'base.js',
  'combat.js',
  'escape.js',
  'mining.js',
  'dock.js',
  'fleet.js',
  'carrier.svg',
  'render.js',
  'vista.js',
  'style.css',
  'manifest.webmanifest',
  'ship.svg',
  'station.svg',
  'badge.svg',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/barlow.woff2',
  'fonts/dm.woff2',
]
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await Promise.all(
        files.map(async (file) => {
          const response = await fetch(file + '?v=' + cacheName, { cache: 'reload' })
          if (!response.ok) throw new Error(file)
          await cache.put(file, response)
        }),
      )
      await self.skipWaiting()
    })(),
  )
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const name of await caches.keys())
        if (name.startsWith('riftdrive-') && name !== cacheName) await caches.delete(name)
    })(),
  )
self.onfetch = (e) => {
  const req = e.request
  if (req.method === 'GET' && req.url.startsWith(self.registration.scope))
    e.respondWith(
      (async () => {
        const cache = await caches.open(cacheName)
        return (await cache.match(req, { ignoreSearch: true })) || fetch(req)
      })(),
    )
}
