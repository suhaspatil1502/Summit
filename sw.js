// Only static, same-origin assets for this project belong in the offline cache.
const scope = self.registration.scope
const prefix = "summit-static:" + scope + ":"
const cacheName = prefix + "2.2.0"
const index = new URL("index.html", scope).href
const files = [
  "index.html",
  "globals.css?v=7",
  "access.css?v=6",
  "summit.js?v=6",
  "cinema.js?v=3",
  "impact.js?v=1",
  "DMSans_400Regular.woff",
  "DMSans_700Bold.woff",
  "Manrope_700Bold.woff",
  "dusk.webp",
  "night-peak.webp",
  "night-valley.webp",
  "favicon.svg",
  "manifest.webmanifest",
  "icon-32.png",
  "icon-64.png",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable.png",
].map((file) => new URL(file, scope).href)

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.addAll(files.map((url) => new Request(url, { cache: "reload" })))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith(prefix) && k !== cacheName).map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener("fetch", (event) => {
  const req = event.request
  if (req.method !== "GET" || !req.url.startsWith(scope)) return
  const url = new URL(req.url)
  const home = req.mode === "navigate" && [scope, index].includes(url.origin + url.pathname)
  if (!home && !files.includes(req.url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      if (home) {
        try {
          const result = await fetch(req)
          if (result.ok) return result
        } catch {}
        return (await cache.match(index)) || Response.error()
      }
      return (await cache.match(req)) || fetch(req)
    })(),
  )
})
