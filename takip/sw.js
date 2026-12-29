/* Özcan Yapı Takip: arayüzü telefonda saklar. Yalnızca /takip/ altındaki aşağıdaki dosyalara karışır.
   Kayıtlar, oturum ve Google'a giden istekler buradan geçmez, saklanmaz. Bu dosyayı site/yap.js üretir. */
const SURUM = '30f9b8f04c20', DOSYALAR = {"":"febac7690907d2d38c3b58649d2b69066612902b8653c9e182819da7299a7083","archivo-latin.woff2":"7150c0ec5ad356453013d11affec1fbab95de0dd2dcecb043b4f1cb7f87c4ba4","archivo-latin-ext.woff2":"a999e009fdcd0f939c138e04043b3b2ad083b26252b644e8f94c083d48b77af0","manifest.webmanifest":"f5cb32d46dddeeebc95d28cf485775a89f216d654333493578a940709234b3a0"}; // dosya: SHA-256
const AD = 'takip-' + SURUM, KOK = new URL('./', self.location).href;

/* Sunucu birkaç dakika eski dosya verebiliyor. Özeti tutmayan dosya varsa sürüm hiç kurulmaz, eskisi çalışmaya devam eder, sonra yine denenir. */
async function indir(depo, [ad, ozet]) {
  const c = await fetch(KOK + ad + '?v=' + ozet.slice(0, 12), { cache: 'reload', credentials: 'omit' });
  const veri = await c.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', veri))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (!c.ok || h !== ozet) throw new Error('Yeni sürüm henüz hazır değil: ' + ad);
  await depo.put(KOK + ad, new Response(veri, { headers: { 'Content-Type': c.headers.get('Content-Type') || 'application/octet-stream' } }));
}
self.addEventListener('install', e => e.waitUntil(
  caches.open(AD).then(d => Promise.all(Object.entries(DOSYALAR).map(x => indir(d, x))))
    .then(() => self.skipWaiting(), async h => { await caches.delete(AD); throw h; })));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(a => a.startsWith('takip-') && a !== AD).map(a => caches.delete(a)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(KOK)) return;
  const ad = u.pathname.slice(new URL(KOK).pathname.length).replace(/^index\.html$/, '');
  if (!Object.hasOwn(DOSYALAR, ad)) return;
  e.respondWith(caches.open(AD).then(d => d.match(KOK + ad)).then(c => c || fetch(e.request)));
});
