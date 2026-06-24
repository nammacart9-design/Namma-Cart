// Minimal service worker for mobile PWA install support
const CACHE_NAME = "nammacart-cache-v1";

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(clients.claim());
});

self.addEventListener("fetch", (e) => {
  // Let browser fetch normally. This handles standard PWA requirements
  // without introducing obsolete stale caching for database endpoints.
  e.respondWith(fetch(e.request));
});
