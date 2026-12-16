// Central: abre mesmo sem internet.
// Só cuida da própria Central (a página, os ícones e a lista lida do GitHub).
// As outras páginas do site passam direto, como se este arquivo não existisse.
// - a página: com internet vem sempre a versão nova (espera até 4 s); sem internet, a guardada.
// - a lista de páginas do GitHub: a nova quando dá; sem internet, a última que chegou.
const CACHE = 'central-v1';
const ARQUIVOS = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png'];
const API = 'https://api.github.com/users/LuisGabriel102/repos';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('central-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function redePrimeiro(req, chave, espera) {
  return caches.open(CACHE).then(c => new Promise(ok => {
    let feito = false;
    const guardada = () => c.match(chave).then(r => r || fetch(req));
    const t = espera ? setTimeout(() => { if (!feito) { feito = true; ok(guardada()); } }, espera) : null;
    fetch(req).then(r => {
      if (r && r.ok) c.put(chave, r.clone());
      if (!feito) { feito = true; clearTimeout(t); ok(r && r.ok ? r : guardada()); }
    }).catch(() => { if (!feito) { feito = true; clearTimeout(t); ok(guardada()); } });
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const daqui = u.origin === self.location.origin;
  if (daqui && (u.pathname === '/' || u.pathname === '/index.html')) { e.respondWith(redePrimeiro(req, '/', 4000)); return; }
  if (daqui && ARQUIVOS.includes(u.pathname)) { e.respondWith(caches.match(u.pathname).then(r => r || fetch(req))); return; }
  if (u.href.startsWith(API)) { e.respondWith(redePrimeiro(req, API, 0)); return; }
  // qualquer outra coisa (as outras páginas do site): passa direto
});
