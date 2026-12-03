/* Scoped offline cache for Meat-eor Blaster Remastered. */
const PREFIX = "meat-eor-remastered-";
const CACHE = PREFIX + "baseline-v1";
const FILES = ["./index.html", "./BOMB_dragon-studio-cinematic-boom-405463.mp3", "./EXPLODE_freesound_community-explosion-sfx-43814.mp3", "./UFO_universfield-cinematic-impact-boom-03-294435.mp3"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match("./index.html"))));
    return;
  }
  if (!FILES.some(file => new URL(file, scope).href === url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || fetch(request)));
});
