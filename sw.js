// Offline: zuerst aus dem Netz (damit Updates sofort da sind, Grenze 6 Sekunden), sonst aus dem Zwischenspeicher.
// Bei jeder Lieferung VERSION erhöhen. Neue Dateien in DATEIEN eintragen.
const VERSION = 'sabine-0.3.0';
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/speicher.js', 'js/ui.js', 'js/karteikasten.js', 'js/sprechen.js', 'js/sicherung.js', 'js/training.js',
  'js/reise.js', 'js/karte.js', 'js/zeigekarten.js', 'js/woerter.js', 'js/mehr.js', 'js/start.js',
  'daten/ziele.json', 'daten/probekarten.json', 'daten/zeigekarten.json', 'daten/welt.json', 'daten/flughaefen.json', 'daten/vorab.json',
  'bilder/pass-deckel.webp', 'bilder/start.webp', 'bilder/z01.webp', 'bilder/z02.webp', 'bilder/z03.webp', 'bilder/z04.webp', 'bilder/z05.webp', 'bilder/z06.webp', 'bilder/z07.webp', 'bilder/z08.webp', 'bilder/z09.webp', 'bilder/z10.webp', 'bilder/z11.webp', 'bilder/z12.webp',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const netz = await Promise.race([
        fetch(req),
        new Promise((_, nein) => setTimeout(() => nein(new Error('zu langsam')), 6000))
      ]);
      if (netz && netz.ok) cache.put(req, netz.clone());
      return netz;
    } catch (err) {
      const alt = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('index.html'));
      if (alt) return alt;
      throw err;
    }
  })());
});
