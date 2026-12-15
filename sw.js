/* Service worker: o app abre sem internet depois da primeira visita. */
const VERSAO = 'mc-v3';
const BASE = ['./', 'index.html', 'style.css', 'app.js', 'obd.js', 'eletrica.js', 'carro3d.js', 'manifest.webmanifest',
  'data/base.json', 'data/conteudo.json', 'data/modelos.json', 'data/catalogo.json', 'data/componentes.json',
  'icones/icone-192.png', 'icones/icone-512.png'];
const EXTRA = ['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE).then(() => Promise.all(EXTRA.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== 'mc-dados').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  const externo = url.origin !== location.origin;
  if (externo && !/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host)) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(VERSAO).then(c => c.put('index.html', cp)); return res; }).catch(() => caches.match('index.html')));
    return;
  }
  if (externo) { // bibliotecas e fontes: cache primeiro
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); return res; })));
    return;
  }
  // arquivos do app: responde do cache e atualiza em segundo plano
  e.respondWith(caches.open(VERSAO).then(c => c.match(r, { ignoreSearch: true }).then(m => {
    const rede = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m);
    return m || rede;
  })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => { const u = e.notification.data && e.notification.data.url || './'; for (const c of l) { if ('focus' in c) { c.navigate(u); return c.focus(); } } return self.clients.openWindow(u); }));
});
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'revisoes') return;
  e.waitUntil(caches.open('mc-dados').then(c => c.match('lembretes.json')).then(r => r ? r.json() : null).then(d => {
    if (!d || !d.on || !d.p.length) return;
    const x = d.p[0];
    const corpo = d.p.length === 1 ? `${x.nome}: ${x.venc.concat(x.prox).join(', ').toLowerCase()}` : `${d.p.length} veículos com revisões vencidas ou perto de vencer.`;
    return self.registration.showNotification('Revisões pedindo atenção', { body: corpo, icon: 'icones/icone-192.png', tag: 'revisoes', data: { url: './#' + (d.p.length === 1 ? 'g-' + x.id : 'garagem') } });
  }).catch(() => {}));
});
