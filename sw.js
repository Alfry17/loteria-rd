const CACHE = 'loteria-rd-v3.9', V = '3.9';
const ARCHIVOS = ['./', './manifest.webmanifest', './icono-192.png', './icono-512.png'];
// Se instala solo si la página que baja ya es la de esta versión (si no, lo intenta la próxima vez)
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(ARCHIVOS.map(async a => {
      const r = await fetch(new Request(a, { cache: 'reload' })); if (!r.ok) throw new Error(a);
      if (a === './') { if (!(await r.clone().text()).includes('manifest.webmanifest?v=' + V + '"')) throw new Error('otra version'); await c.put('./index.html', r.clone()); }
      await c.put(a, r);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // los datos de Google van directo
  const base = new URL('./', location.href).pathname, corto = u.pathname.slice(base.length);
  // La app abre desde el telefono, sin esperar internet; lo nuevo entra cuando cambia la version
  if (u.pathname.startsWith(base) && /^(?:index\.html|manifest\.webmanifest|icono-(?:192|512)\.png)?$/.test(corto)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (!r.ok) return r;                       // no guardar paginas de error
    const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
