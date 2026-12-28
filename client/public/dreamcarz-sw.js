// Network only. Never cache application data or replay checkout requests.
self.addEventListener("fetch", event => {
  const r = event.request;
  if (r.method !== "GET" || r.mode !== "navigate" || new URL(r.url).origin !== self.location.origin) return;
  event.respondWith(fetch(r).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DreamCarz offline</title><main style="font:18px/1.55 system-ui;margin:12vh auto;padding:24px;max-width:440px"><h1>DreamCarz</h1><h2>Check your connection</h2><p>Reconnect and refresh this page. If you just made a payment, check your payment status before trying again.</p><a href="/dashboard/payments">View payments</a></main></html>',
    {headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"},status:503}
  )));
});
