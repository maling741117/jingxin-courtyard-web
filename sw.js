const CACHE_PREFIX = "jingxin-courtyard-";
const CACHE_NAME = `${CACHE_PREFIX}release-122`;

const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/resource-loader.js",
  "/index.js",
  "/index.audio.worklet.js",
  "/index.audio.position.worklet.js",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
];

const PACK_CHUNKS = ["/chunks/index.pck.000", "/chunks/index.pck.001", "/chunks/index.pck.002", "/chunks/index.pck.003", "/chunks/index.pck.004", "/chunks/index.pck.005", "/chunks/index.pck.006", "/chunks/index.pck.007"];
const WASM_CHUNKS = ["/chunks/index.wasm.000", "/chunks/index.wasm.001", "/chunks/index.wasm.002", "/chunks/index.wasm.003", "/chunks/index.wasm.004", "/chunks/index.wasm.005", "/chunks/index.wasm.006", "/chunks/index.wasm.007", "/chunks/index.wasm.008", "/chunks/index.wasm.009", "/chunks/index.wasm.010", "/chunks/index.wasm.011", "/chunks/index.wasm.012"];
const GAME_ASSETS = [...PACK_CHUNKS, ...WASM_CHUNKS];

async function cacheResponse(request, response) {
  if (!response || response.status !== 200 || response.type === "opaque") {
    return response;
  }
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
  return response;
}

async function warmGameCache() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(GAME_ASSETS);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "CACHE_GAME_ASSETS") {
    event.waitUntil(warmGameCache());
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await cacheResponse(request, await fetch(request));
        } catch {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match("/index.html")) || Response.error();
        }
      })()
    );
    return;
  }

  const immutable = url.pathname.startsWith("/index.pck.") || url.pathname.startsWith("/index.wasm.");
  if (immutable) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        return (
          (await cache.match(request, { ignoreSearch: true })) ||
          cacheResponse(request, await fetch(request))
        );
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        return await cacheResponse(request, await fetch(request));
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    })()
  );
});
