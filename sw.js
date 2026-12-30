const CACHE = 'loteria-rd-v5.0', V = '5.0';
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
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'loteria-rd-aviso').map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
// Tocar la notificación abre la app en el aviso
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => { const c = l[0]; if (c) { c.postMessage({ ver40: 1 }); return c.focus(); } return self.clients.openWindow('./#clave'); }));
});
// ===== Aviso con la app cerrada: el teléfono la despierta, ella busca el resultado, saca la cuenta y suena =====
const JAL41 = '055055 560651 570752 085358 590954 500055 515601 525702 530358 045459 651560 661661 671762 186863 641969 601065 611166 676212 681363 691464 257075 267671 777227 732878 742979 707520 762171 227772 237378 742479 853580 868136 828737 388388 898439 808530 813186 873282 833388 843489 954590 469691 929747 489398 499994 959040 919641 429297 939843 994494 050055 560106 570207 030858 045909 055000 010651 020752 035308 090454 106515 116616 171267 681318 196914 156010 111661 621217 136318 141964 752025 762126 272277 282378 292479 202570 217126 722722 237328 242974 853035 363186 873237 883338 893439 303580 368131 323782 333883 348439 404595 964146 974247 984348 994944 459040 414691 424792 434893 494494'.split(' '), HORA41 = { 'La Primera Día': 12, 'La Real': 12.9, 'Florida Día': 13.5, 'Loteka Día': 14, 'Gana Más': 14.5, 'NY Tarde': 14.6, 'La Primera Noche': 19, 'Loteka Noche': 19.9, 'Real Noche': 20, 'Leidsa': 20.9, 'Nacional': 21, 'Florida Noche': 21.8, 'NY Noche': 22.5 };
const hora41 = s => HORA41[s] || (/noche/i.test(s) || /^(?:quiniela )?(?:leidsa|loter[ií]a nacional|nacional)$/i.test(s.trim()) ? 20 : 13), hijos41 = n => JAL41[+n].match(/../g);
// La misma cuenta en la app y en Telegram. Sale X de mayor (1ª): de los que han salido el mismo día con él 2 veces o más
// y hoy no han salido, escoge UNO. Puntos: las veces juntos + si también sale con los otros mayores que ya salieron hoy
// + si está en la tabla de Jaladera + si ese día de la semana sale más + si está saliendo más en los últimos 30 días.
function claveCuenta_(filas, hijos, hora) {
  var D = {}, S = {}, N = {}, MS = 864e5, ms = function (f) { return Date.parse(f + 'T12:00:00Z'); }, mas = function (f, k) { return new Date(ms(f) + k * MS).toISOString().slice(0, 10); }, wd = function (f) { return new Date(ms(f)).getUTCDay(); };
  filas.forEach(function (r) { if (r[2] == null || r[2] === '') return; var n = ('0' + r[2]).slice(-2); (D[r[0]] = D[r[0]] || []).push({ s: r[1], n: n, h: hora(r[1]) }); var u = S[r[0]] = S[r[0]] || {}; if (!u[n]) { u[n] = 1; (N[n] = N[n] || []).push(r[0]); } });
  var F = Object.keys(D).sort();
  return function (f, s) {
    var dia = D[f] || [], yo = dia.filter(function (r) { return r.s === s; })[0]; if (!yo) return null;
    var ini = mas(f, -365), hace30 = mas(f, -30), va = function (d) { return d < f && d >= ini; }, dias = F.filter(va), w = wd(f), nW = dias.filter(function (d) { return wd(d) === w; }).length, n30 = dias.filter(function (d) { return d >= hace30; }).length;
    var junto = function (a) { var m = {}; (N[a] || []).forEach(function (d) { if (va(d)) for (var b in S[d]) if (b !== a) (m[b] = m[b] || []).push(d); }); return m; };
    var ya = {}, otros = []; dia.forEach(function (r) { if (r.h <= yo.h) { ya[r.n] = 1; if (r.n !== yo.n && otros.indexOf(r.n) < 0) otros.push(r.n); } });
    var J = junto(yo.n), JO = otros.map(function (z) { return [z, junto(z)]; }), hx = hijos(yo.n), L = [];
    for (var y in J) { if (J[y].length < 2 || ya[y]) continue; var sal = (N[y] || []).filter(va), tot = sal.length, r = tot / Math.max(1, dias.length), cw = sal.filter(function (d) { return wd(d) === w; }).length, c30 = sal.filter(function (d) { return d >= hace30; }).length;
      var e = { f: f, s: s, x: yo.n, y: y, k: J[y].length, d: J[y].slice().sort().reverse(), otros: JO.filter(function (o) { return (o[1][y] || []).length > 1; }).map(function (o) { return { z: o[0], k: o[1][y].length }; }), tabla: hx.indexOf(y) >= 0, dia: cw >= 2 && cw > 1.25 * r * nW ? cw : 0, mes: c30 >= 2 && c30 > 1.25 * r * n30 ? c30 : 0 };
      e.pts = e.k + e.otros.reduce(function (t, o) { return t + (o.k - 1) * .5; }, 0) + (e.tabla ? 1 : 0) + (e.dia ? .5 : 0) + (e.mes ? .5 : 0); L.push(e); }
    if (!L.length) return { f: f, s: s, x: yo.n, y: null, n: 0 };
    L.sort(function (a, b) { return b.pts - a.pts || b.k - a.k || (a.d[0] < b.d[0] ? 1 : a.d[0] > b.d[0] ? -1 : a.y < b.y ? -1 : 1); });
    var g = L[0], des = dia.filter(function (r) { return r.h > yo.h; }), v = {}; des.forEach(function (r) { v[r.n] = 1; }); g.n = L.length; g.sigue = L[1] ? L[1].y : null; g.sal = des.filter(function (r) { return r.n === g.y; }).map(function (r) { return r.s; }); g.azar = Object.keys(v).length / 100; g.faltan = des.length; return g;
  };
}
async function aviso41() {
  const ver = (t, b) => self.registration.showNotification(t, { body: b, icon: 'icono-192.png', badge: 'icono-192.png', tag: 'clave40', renotify: true, vibrate: [250, 120, 250, 120, 500], data: { ver40: 1 } });
  try {
    const vs = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.visibilityState === 'visible'); if (vs.length) { vs[0].postMessage({ nuevo41: 1 }); return; }
    const K = await caches.open('loteria-rd-aviso'), u = await (await K.match('./url')).text(), hoy = new Date(Date.now() - 144e5).toISOString().slice(0, 10), ya = {};
    const c = new AbortController(), t = setTimeout(() => c.abort(), 2e4), d = await (await fetch(u + '?formato=json&t=' + Date.now(), { signal: c.signal })).json(); clearTimeout(t);
    const F = d.filas.map(f => f[1] === 'Loteka' ? [f[0], 'Loteka Noche', f[2], f[3], f[4]] : f).filter(f => { const k = f[0] + '|' + f[1]; if (f[0] > hoy || ya[k]) return false; ya[k] = 1; return true; }), cuenta = claveCuenta_(F, hijos41, hora41), orden = (a, b) => hora41(b[1]) - hora41(a[1]);
    let r = null; try { r = await (await K.match('./vistos')).json(); } catch (e) {} if (!r || r.d !== hoy) r = { d: hoy, v: [] };
    const N = F.filter(f => f[0] === hoy && f[2] && !r.v.includes(f[1] + ('0' + f[2]).slice(-2))).sort(orden); let L = N.map(f => cuenta(hoy, f[1])).filter(e => e && e.y && !e.sal.length), pr = '';
    r.v.push(...N.map(f => f[1] + ('0' + f[2]).slice(-2))); await K.put('./vistos', new Response(JSON.stringify(r)));
    if (!L.length) { pr = 'Prueba · '; for (const f of [...F].sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : orden(a, b)).slice(0, 80)) { const e = cuenta(f[0], f[1]); if (e && e.y) { L = [e]; break; } } }
    const e = L[0]; await ver(`🔔 ${pr}Más clave: ${e.y}`, `Salió el ${e.x} en ${e.s}. Han salido juntos ${e.k} veces y es el más fuerte que falta.` + (L.length > 1 ? `\nTambién: ${L.slice(1, 5).map(z => `${z.x} → ${z.y}`).join(', ')}` : ''));
  } catch (e) { await ver('🔔 Salió un sorteo', 'Toca para ver el más clave.'); }
}
self.addEventListener('push', e => e.waitUntil(aviso41()));
