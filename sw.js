// Offline zuerst: Alles kommt sofort aus dem Zwischenspeicher, auch bei schlechtem Netz auf dem Schiff.
// Eine neue VERSION lädt im Hintergrund alles frisch und gilt beim nächsten Öffnen.
// Bei jeder Lieferung VERSION erhöhen. Neue Dateien in DATEIEN eintragen.
const VERSION = 'sabine-0.19.0';
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/spiele.css', 'css/edel.css', 'fonts/lora-latin.woff', 'js/nachschlagen.js', 'js/spiele-motor.js', 'js/spiele.js', 'js/klassiker.js', 'daten/unregelmaessige-verben.txt', 'fonts/fonts.css', 'fonts/baloo2-latin-1.woff2', 'fonts/baloo2-latin-ext-0.woff2', 'fonts/nunito-latin-3.woff2', 'fonts/nunito-latin-ext-2.woff2',
  'js/speicher.js', 'js/ui.js', 'js/karteikasten.js', 'js/sprechen.js', 'js/sicherung.js', 'js/training.js',
  'js/reise.js', 'js/karte.js', 'js/lesen.js', 'js/pakete.js', 'js/reisen.js', 'js/lektion.js', 'js/korrektur.js', 'js/situation.js', 'js/weiterbauen.js', 'js/grammatik.js', 'js/woerter.js', 'js/mehr.js', 'js/start.js',
  'daten/ziele.json', 'daten/lesen.json', 'daten/grundwortschatz.json', 'daten/basis.json', 'daten/videos.json', 'daten/lektionen.json', 'daten/laender-info.json', 'daten/lexikon.json', 'daten/situationen.json', 'daten/rechtschreibung.json', 'daten/wortschatz.json', 'daten/grammatik.json', 'daten/welt.json', 'daten/flughaefen.json', 'daten/vorab.json',
  'bilder/pass-deckel.webp', 'bilder/start.webp', 'bilder/z01.webp', 'bilder/z02.webp', 'bilder/z03.webp', 'bilder/z04.webp', 'bilder/z05.webp', 'bilder/z06.webp', 'bilder/z07.webp', 'bilder/z08.webp', 'bilder/z09.webp', 'bilder/z10.webp', 'bilder/z11.webp', 'bilder/z12.webp', 'bilder/z13.webp', 'bilder/z14.webp', 'bilder/z15.webp', 'bilder/z16.webp', 'bilder/z17.webp', 'bilder/z18.webp', 'bilder/z19.webp', 'bilder/z20.webp', 'bilder/l-pyramide.webp', 'bilder/l-kabine.webp', 'bilder/w-hoeflich.webp', 'bilder/w-unterwegs.webp', 'bilder/w-wetter.webp', 'bilder/w-zeit.webp', 'bilder/w-verben.webp', 'bilder/w-strand.webp', 'bilder/w-kleidung.webp', 'bilder/w-essen2.webp', 'bilder/l-jetlag.webp', 'bilder/w-gefuehle.webp', 'bilder/w-b2reise.webp', 'bilder/w-natur.webp', 'bilder/l-venedig.webp', 'bilder/l-tee.webp', 'bilder/l-trinkgeld.webp', 'bilder/l-griechenland.webp', 'bilder/g-gleich.webp', 'bilder/g-praesens.webp', 'bilder/g-vergangenheit.webp', 'bilder/g-thereis.webp', 'bilder/g-modal.webp', 'bilder/g-vergleich.webp', 'bilder/g-fragen.webp', 'bilder/g-usedto.webp', 'bilder/g-praepositionen.webp', 'bilder/g-bedingung.webp', 'bilder/g-mengen.webp', 'bilder/g-artikel.webp', 'bilder/g-gerund.webp', 'bilder/g-relativ.webp', 'bilder/g-phrasal.webp', 'bilder/g-vermutung.webp', 'bilder/l-handeln.webp',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const da = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('index.html'));
    if (da) return da;
    const netz = await fetch(req);
    if (netz.ok) e.waitUntil(cache.put(req, netz.clone()));
    return netz;
  })());
});
