const CACHE_NAME = "datum-shell-v22";
const APP_SHELL = [...new Set([
  "./",
  "./index.html",
  "./weather.html",
  "./world.html",
  "./calendar.html",
  "./workspace.html",
  "./travel.html",
  "./travel.html?embed=1",
  "./travel/js/app.js",
  "./travel/js/dynamicList.js",
  "./travel/js/help.js",
  "./travel/js/sections/budget.js",
  "./travel/js/sections/destinations.js",
  "./travel/js/sections/documents.js",
  "./travel/js/sections/hotels.js",
  "./travel/js/sections/itinerary.js",
  "./travel/js/sections/weather.js",
  "./travel/js/weather-sync.js",
  "./travel/js/sections/map.js",
  "./travel/js/sections/notes.js",
  "./travel/js/sections/overview.js",
  "./travel/js/sections/packing.js",
  "./travel/js/sections/pdfExport.js",
  "./travel/js/sections/transportation.js",
  "./travel/js/storage.js",
  "./travel/js/utils.js",
  "./travel/css/styles.css",
  "./main.css",
  "./js/network.js",
  "./js/data-freshness.js",
  "./js/weather.js",
  "./main.js",
  "./js/state.js",
  "./js/core.js",
  "./js/pwa.js",
  "./js/preferences.js",
  "./js/data-diagnostics.js",
  "./js/city-watchlist.js",
  "./js/finance-news.js",
  "./js/dashboard-customizer.js",
  "./js/calendar.js",
  "./js/productivity.js",
  "./js/command-center.js",
  "./js/meeting-planner.js",
  "./js/event-countdown.js",
  "./js/world-briefing.js",
  "./js/travel-planner.js",
  "./js/backup-manager.js",
  "./js/travel-embed.js",
  "./manifest.webmanifest",
  "./assets/datum-icon.svg"
])];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("datum-shell-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request).then(cached => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
