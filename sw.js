/* HMH Contraincendios — funcionamiento sin conexión.
   Cada vez que publiques cambios en index.html, subí también este archivo
   cambiando el número de VERSION (v1 → v2 → v3...). */
const VERSION = 'hmh-v21';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './mapas.json', './mapa-pa-2.jpeg', './rutas-pb-azotea.json', './base-planta-baja-1.webp', './base-azotea-1.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(ARCHIVOS.map(a => c.add(a).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return; // videos, formulario y Buzón van directo a internet
  if (req.mode === 'navigate') {
    // Primero intenta la versión más nueva; sin señal, usa la guardada.
    // Cada página se guarda con su propio nombre (antes el editor de mapas se guardaba como si fuera la app).
    const url = new URL(req.url); url.search = '';
    const esApp = /\/(index\.html)?$/.test(url.pathname);
    const clave = esApp ? './index.html' : url.href;
    e.respondWith(fetch(new Request(req.url, {cache: 'no-cache'}))
      .then(r => { if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(clave, copia)); } return r; })
      .catch(() => caches.match(clave).then(r => r || caches.match('./'))));
    return;
  }
  const datos = ['mapas.json', 'rutas-pb-azotea.json'].find(n => new URL(req.url).pathname.endsWith('/' + n));
  if (datos) {
    // Los mapas se editan seguido: primero la versión más nueva; sin señal, la guardada.
    e.respondWith(fetch(new Request(req.url, {cache: 'no-cache'}))
      .then(r => { const copia = r.clone(); caches.open(VERSION).then(c => c.put('./' + datos, copia)); return r; })
      .catch(() => caches.match('./' + datos)));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
