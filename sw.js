/* Offline cache scoped to this GitHub Pages project. */
const PREFIX = "meat-eor-remastered-";
const CACHE = PREFIX + "anime-snappy-paopao-20261205-28";
const FILES = ["./settings.js", "./paopao-visit.js", "./paopao-visit-art.json", "./paopao-visit-face-squish.webp", "./paopao-visit-incoming-punch.webp", "./paopao-visit-silly-tongue-squint.webp", "./index.html", "./habitat.js", "./practice.js", "./paopao-splats.webp", "./blob-fountain.webp", "./blob-sleep-prone.webp", "./blob-bounce.webp", "./scavenger-blobs.webp", "./scavenger-creatures.webp", "./scavenger-walk.webp", "./scavenger-cry.webp", "./scavenger-chew.webp", "./scavenger-digest.webp", "./cleanup-trucks.webp", "./approved-sprites.webp", "./rocket-upgrades.webp", "./explosion-effects.webp", "./BOMB_dragon-studio-cinematic-boom-405463.mp3", "./EXPLODE_freesound_community-explosion-sfx-43814.mp3", "./UFO_universfield-cinematic-impact-boom-03-294435.mp3"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(async cache => { await cache.addAll(FILES); try { await cache.add("./world-launcher.webp"); } catch { /* Optional until the new atlas is installed. */ } }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
async function serveAsset(request, url) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(url);
  if (!cached) return fetch(request);
  const range = request.headers.get("Range");
  if (!range) return cached;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const data = await cached.arrayBuffer();
  const size = data.byteLength;
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[1] && match[2] ? Math.min(Number(match[2]), size-1) : size-1;
  if (start >= size || start > end) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
  return new Response(data.slice(start,end+1),{status:206,headers:{"Content-Type":cached.headers.get("Content-Type")||"audio/mpeg","Content-Range":"bytes "+start+"-"+end+"/"+size,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
}
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith((async()=>{try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put("./index.html",response.clone());}return response;}catch{const cache=await caches.open(CACHE);return (await cache.match("./index.html"))||Response.error();}})());
    return;
  }
  if (["./approved-sprites.webp","./world-launcher.webp","./rocket-upgrades.webp","./explosion-effects.webp"].some(file=>url.href===new URL(file,scope).href)) {
    event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(request);if(response.ok){await cache.put(request,response.clone());return response;}return (await cache.match(request))||response;}catch{return (await cache.match(request))||Response.error();}})());return;
  }
  if (!FILES.some(file => new URL(file, scope).href === url.href)) return;
  event.respondWith(serveAsset(request,url.href));
});
