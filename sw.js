// Guarda os arquivos do app no aparelho para ele abrir sem internet.
// Ao mudar qualquer arquivo do app, aumente o número da VERSAO.
const PREFIXO = 'meus-treinos-';
const VERSAO = PREFIXO + '11';
const ARQUIVOS = ['./', 'index.html', 'estilo.css', 'app.js', 'biblioteca.js', 'plano.js', 'evolucao.js', 'manifest.webmanifest', 'marca-180.png', 'marca-192.png', 'marca-512.png', 'anilha.webp', 'halter.webp', 'kettlebell.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith(PREFIXO) && n !== VERSAO).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(guardado => guardado || fetch(e.request)));
});
