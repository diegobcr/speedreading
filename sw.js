// Guarda o app no aparelho para abrir sem internet.
// Com internet, busca sempre a versão publicada; a cópia guardada só entra se a rede
// falhar ou passar de 2,5 s. Por isso não há número de versão para atualizar aqui.
const CACHE = 'speedreading-v1', ESPERA = 2500;
const ARQUIVOS = ['./', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png']
  .map((a) => new URL(a, registration.scope).href);
const PAGINA = ARQUIVOS[0];

// 'no-store': sem isso, um pedido travado numa rede ruim segura os seguintes no cache do navegador
const buscar = (url) => fetch(new Request(url, { cache: 'no-store' }));

addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })));
    await skipWaiting();
  })());
});

addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // outros projetos dividem o mesmo endereço github.io: só apaga caches deste app
    for (const k of await caches.keys()) if (k.startsWith('speedreading-') && k !== CACHE) await caches.delete(k);
    await clients.claim();
  })());
});

addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  u.search = u.hash = '';
  const url = u.href === PAGINA + 'index.html' ? PAGINA : u.href;
  if (!ARQUIVOS.includes(url)) return;

  const rede = buscar(url).then(async (r) => {
    if (!r.ok) throw new Error(r.status);
    await (await caches.open(CACHE)).put(url, r.clone());
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith((async () => {
    const guardada = await (await caches.open(CACHE)).match(url);
    if (!guardada) return rede.catch(() => fetch(e.request));
    const demora = new Promise((ok) => setTimeout(() => ok(guardada), ESPERA));
    return Promise.race([rede.catch(() => guardada), demora]);
  })());
});
