const cacheName = 'riftdrive-03327d2e4e22'
const files = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'badge.svg',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'fonts/barlow.woff2',
  'fonts/dm.woff2',
  'ship.svg',
  'carrier.svg',
  'render.js',
  'fleet.js',
  'vista.js',
  'campaign.js',
  'escape.js',
  'combat.js',
  'builds.js',
  'exp/app.js',
  'exp/art.js',
  'exp/audio.js',
  'exp/content.js',
  'exp/expedition.js',
  'exp/flight.js',
  'exp/ore.js',
  'exp/pilot.js',
  'exp/storage.js',
  'exp/ui.js',
  'exp/world.js',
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
