const CACHE_PREFIX = "jingxin-courtyard-";
const CACHE_NAME = `${CACHE_PREFIX}release-123`;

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

const PACK_CHUNKS = ["/chunks/index.pck.000", "/chunks/index.pck.001", "/chunks/index.pck.002", "/chunks/index.pck.003", "/chunks/index.pck.004", "/chunks/index.pck.005", "/chunks/index.pck.006", "/chunks/index.pck.007", "/chunks/index.pck.008", "/chunks/index.pck.009", "/chunks/index.pck.010", "/chunks/index.pck.011", "/chunks/index.pck.012", "/chunks/index.pck.013", "/chunks/index.pck.014", "/chunks/index.pck.015", "/chunks/index.pck.016", "/chunks/index.pck.017", "/chunks/index.pck.018", "/chunks/index.pck.019", "/chunks/index.pck.020", "/chunks/index.pck.021", "/chunks/index.pck.022", "/chunks/index.pck.023", "/chunks/index.pck.024", "/chunks/index.pck.025", "/chunks/index.pck.026", "/chunks/index.pck.027", "/chunks/index.pck.028", "/chunks/index.pck.029", "/chunks/index.pck.030", "/chunks/index.pck.031", "/chunks/index.pck.032", "/chunks/index.pck.033", "/chunks/index.pck.034", "/chunks/index.pck.035", "/chunks/index.pck.036", "/chunks/index.pck.037", "/chunks/index.pck.038", "/chunks/index.pck.039", "/chunks/index.pck.040", "/chunks/index.pck.041", "/chunks/index.pck.042", "/chunks/index.pck.043", "/chunks/index.pck.044", "/chunks/index.pck.045", "/chunks/index.pck.046", "/chunks/index.pck.047", "/chunks/index.pck.048", "/chunks/index.pck.049", "/chunks/index.pck.050", "/chunks/index.pck.051", "/chunks/index.pck.052", "/chunks/index.pck.053", "/chunks/index.pck.054", "/chunks/index.pck.055", "/chunks/index.pck.056", "/chunks/index.pck.057", "/chunks/index.pck.058", "/chunks/index.pck.059", "/chunks/index.pck.060", "/chunks/index.pck.061", "/chunks/index.pck.062", "/chunks/index.pck.063", "/chunks/index.pck.064", "/chunks/index.pck.065", "/chunks/index.pck.066", "/chunks/index.pck.067", "/chunks/index.pck.068", "/chunks/index.pck.069", "/chunks/index.pck.070", "/chunks/index.pck.071", "/chunks/index.pck.072", "/chunks/index.pck.073", "/chunks/index.pck.074", "/chunks/index.pck.075"];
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
