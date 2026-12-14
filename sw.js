// Service worker: guarda o app no aparelho para funcionar sem internet.
// Ao alterar qualquer arquivo do app, aumente a versão abaixo.
const VERSAO = 'autoscan-v5';
const ARQUIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/anatomia.css',
  'css/estilo.css',
  'js/achados-visuais.js',
  'js/app.js',
  'js/base-conhecimento.js',
  'js/busca.js',
  'js/figura-carro.js',
  'js/figura-moto.js',
  'js/figura.js',
  'js/diagnostico.js',
  'js/dtc.js',
  'js/icones.js',
  'js/memoria.js',
  'js/obd.js',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/icon-maskable.svg',
  'icons/icon.svg',
  'icons/logo-horizontal.svg',
  'icons/simbolo.svg',
  'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-700-normal.woff2',
  'fonts/barlow-latin-400-normal.woff2',
  'fonts/barlow-latin-500-normal.woff2',
  'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-latin-700-normal.woff2',
  'fonts/ibm-plex-mono-latin-500-normal.woff2',
  'fonts/ibm-plex-mono-latin-600-normal.woff2',
  'fonts/orbitron-latin-900-normal.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Rede primeiro (pega atualizações quando há internet), cache quando offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(resp => {
        const copia = resp.clone();
        caches.open(VERSAO).then(c => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
