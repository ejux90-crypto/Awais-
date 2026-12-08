// App shell: served instantly from the phone's cache, refreshed in the background (stale-while-revalidate).
// Each deploy bumps C, so a new sw.js installs fresh files and the page reloads once onto them. API calls are never cached.
// Also receives photos/PDFs shared from other apps (Android "Share → eLog Helper").
const C = "elh-v67", SHARE = "elh-share";
const SHELL = ["./", "index.html", "app.css?v=39", "app.js?v=62", "competencies.js", "prompt.js", "shifa.js", "rules.js", "catalog.js", "catalog2.js", "rotations.js", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== SHARE && k !== "elh-meta").map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.pathname.endsWith("/share-target")) {
    e.respondWith((async () => {
      const fd = await e.request.formData();
      const cache = await caches.open(SHARE);
      for (const k of await cache.keys()) await cache.delete(k);
      const files = fd.getAll("files").filter(f => f && f.size);
      let i = 0;
      for (const f of files) await cache.put(`/shared/${i++}`, new Response(f, { headers: { "Content-Type": f.type || "application/octet-stream", "X-Name": encodeURIComponent(f.name || "shared") } }));
      await cache.put("/shared/meta", new Response(JSON.stringify({ n: i, text: [fd.get("title"), fd.get("text")].filter(Boolean).join("\n") })));
      return Response.redirect("./?shared=1", 303);
    })());
    return;
  }
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/") || u.origin !== location.origin) return;
  const nav = e.request.mode === "navigate";
  // Just after a deploy the host can briefly answer a new script with the app page: never keep or use that.
  const wrongType = r => /\.(js|css|webmanifest)$/.test(u.pathname) && /text\/html/i.test(r.headers.get("content-type") || "");
  const key = nav ? "./" : e.request; // every page load uses the one cached index
  const live = (nav ? fetch(e.request.url, { cache: "no-store", credentials: "same-origin" }) : fetch(e.request, { cache: "no-cache" }))
    .then(r => { if (r.ok && !u.search.includes("shared=") && !wrongType(r)) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, copy))); } return r; });
  e.respondWith(caches.match(key, { ignoreSearch: nav }).then(hit => {
    if (hit && !wrongType(hit)) { e.waitUntil(live.catch(() => {})); return hit; } // instant open; refresh quietly
    return live.catch(() => caches.match(key, { ignoreSearch: true }));
  }));
});

// Pushes carry no text. Ask the server what to say (a reminder); if there is nothing, it was the
// background sender finishing a batch.
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let m = {};
    try {
      const k = await (await caches.open("elh-meta")).match("/dev-key").then(r => r ? r.text() : "");
      if (k) m = await (await fetch("/api/reminders/inbox?k=" + encodeURIComponent(k), { cache: "no-store" })).json();
    } catch {}
    const title = m.title || "eLog Helper";
    const body = m.body || "Your CPSP entries have been processed. Tap to see the results.";
    await self.registration.showNotification(title, { body, icon: "icon-192.png", badge: "icon-192.png", tag: m.tag || "elh-send" });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then(ws => ws.length ? ws[0].focus() : clients.openWindow("./")));
});
