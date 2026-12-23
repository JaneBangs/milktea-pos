// Leaf Lane POS: service worker (installable app + opening without internet).
// - The app page: always the newest from the internet; the copy saved on this phone only when offline.
// - App files, the Supabase library and item photos: the saved copy at once, refreshed in the background.
// - Database and login requests are NEVER stored here (sales made offline are kept by the app itself).
const C = 'llpos-v2', LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
self.addEventListener('install', e => { self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => Promise.all([
    c.add('./').catch(() => {}), c.add('manifest.json').catch(() => {}), c.add('icon-192.png').catch(() => {}),
    fetch(new Request(LIB, { mode: 'no-cors' })).then(r => c.put(LIB, r)).catch(() => {})]))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const offlinePage = () => new Response(
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Leaf Lane POS</title>'
  + '<body style="margin:0;font-family:system-ui,sans-serif;background:#f4f1ec;color:#222;display:grid;place-items:center;min-height:100vh;text-align:center;padding:16px">'
  + '<div><h2 style="color:#8b5e3c">No internet connection</h2><p>Open Leaf Lane POS once with internet so it can be used offline.</p>'
  + '<button onclick="location.reload()" style="font:inherit;padding:10px 16px;border-radius:8px;border:0;background:#8b5e3c;color:#fff">Try again</button></div></body>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    // C15: no-store, so the phone's browser never hands back an older copy of the page while online
    e.respondWith(fetch(r.url, { cache: 'no-store', credentials: 'same-origin' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(C).then(c => c.put('./', copy)); } return res; })
      .catch(() => caches.match('./').then(m => m || offlinePage())));
    return;
  }
  const u = new URL(r.url), keep = u.origin === location.origin || u.hostname === 'cdn.jsdelivr.net' || u.pathname.includes('/storage/v1/object/public/');
  if (!keep || u.searchParams.has('llv')) return;   // database and login, and the app's update check: straight to the internet
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); } return res; }).catch(() => m || Response.error());
    return m || net; }));
});
