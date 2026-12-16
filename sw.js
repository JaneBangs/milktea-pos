// Leaf Lane POS: service worker (makes the site installable as an app).
// It stores NOTHING: every page load and every database request goes to the internet as usual,
// so the app always shows the newest uploaded index.html and live data.
// Only if the phone has no internet when the app is opened, it shows a short message instead of an error page.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;   // images, scripts, Supabase: handled by the browser as normal
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Leaf Lane POS</title>'
    + '<body style="margin:0;font-family:system-ui,sans-serif;background:#f4f1ec;color:#222;display:grid;place-items:center;min-height:100vh;text-align:center;padding:16px">'
    + '<div><h2 style="color:#8b5e3c">No internet connection</h2><p>Leaf Lane POS needs internet to load sales and save orders.</p>'
    + '<button onclick="location.reload()" style="font:inherit;padding:10px 16px;border-radius:8px;border:0;background:#8b5e3c;color:#fff">Try again</button></div></body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
