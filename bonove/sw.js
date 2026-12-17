/* Работа без интернет. Сменете версията при всяка промяна. Offline copy: bump V on every release. */
const V = 'nvs-bonove-1'; // не започва с bonove-, за да не се пречка на старото копие
const FILES = ['./', 'rules.js', 'parse.js', 'pack.js', 'app.js', 'manifest.webmanifest', 'icon.png', 'fonts/sofia-sans-cyrillic-wght-normal.woff2', 'fonts/sofia-sans-latin-wght-normal.woff2', 'ocr/tesseract.min.js', 'ocr/worker.min.js', 'ocr/tesseract-core-simd-lstm.wasm.js', 'ocr/bul.js', 'ocr/jsQR.js'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nvs-bonove-') && n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
