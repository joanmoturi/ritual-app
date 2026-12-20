const BASE = "/ritual-app/";
const PREFIX = BASE === "/" ? "ritual" : `ritual:${BASE}`;
const CACHE = `${PREFIX}-shell-8f59e861b447cfac`;
const ASSETS = ["/ritual-app/","/ritual-app/index.html","/ritual-app/manifest.webmanifest","/ritual-app/icon.svg","/ritual-app/icon-192.png","/ritual-app/icon-512.png","/ritual-app/assets/index-D-EWC0F-.js","/ritual-app/assets/DesignStudy-Dx4h4lAI.js","/ritual-app/assets/dist-C8iMVlV6.js","/ritual-app/assets/dm-mono-latin-400-normal--0xN8mdc.woff","/ritual-app/assets/dm-mono-latin-400-normal-4GdczIuU.woff2","/ritual-app/assets/dm-sans-latin-400-normal-BwCSEQnW.woff","/ritual-app/assets/dm-sans-latin-400-normal-CW0RaeGs.woff2","/ritual-app/assets/dm-sans-latin-500-normal-B9HHJjqV.woff2","/ritual-app/assets/dm-sans-latin-500-normal-Dr3UlScf.woff","/ritual-app/assets/dm-sans-latin-600-normal-Aqo67rzb.woff2","/ritual-app/assets/dm-sans-latin-600-normal-BmdmIIQ2.woff","/ritual-app/assets/index-Ci5kg_TO.css","/ritual-app/assets/instrument-serif-latin-400-italic-DKMiL14s.woff2","/ritual-app/assets/instrument-serif-latin-400-italic-u__WvvIK.woff","/ritual-app/assets/instrument-serif-latin-400-normal-BVbkICAY.woff","/ritual-app/assets/instrument-serif-latin-400-normal-DnYpCC2O.woff2"];
let pendingPush = Promise.resolve();
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith(`${PREFIX}-shell-`) && key !== CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(BASE) ||
    url.pathname.startsWith(`${BASE}api/`)
  )
    return;
  event.respondWith(
    caches.open(CACHE).then(
      async (cache) =>
        (await cache.match(event.request)) ||
        fetch(event.request).catch(() => {
          if (event.request.mode === "navigate")
            return cache.match(`${BASE}index.html`);
          return Response.error();
        }),
    ),
  );
});
self.addEventListener("push", (event) => {
  const task = pendingPush.then(async () => {
    let data;
    try {
      data = event.data?.json();
    } catch {
      return;
    }
    if (
      !data ||
      typeof data.id !== "string" ||
      typeof data.ownerId !== "string" ||
      typeof data.occurrenceId !== "string" ||
      Date.parse(data.expiresAt) <= Date.now() ||
      !Number.isFinite(Date.parse(data.expiresAt))
    )
      return;
    const accountCache = await caches.open(`${PREFIX}-session-v1`);
    const owner = await accountCache.match(`${BASE}__owner`);
    if (!owner || (await owner.text()) !== data.ownerId) return;
    const ids = await caches.open(`${PREFIX}-push-dedup-v1`);
    const key = new Request(
      `${self.location.origin}${BASE}__seen/${encodeURIComponent(data.id)}`,
    );
    if (await ids.match(key)) return;
    const title =
      typeof data.title === "string" && data.title.trim()
        ? data.title.slice(0, 120)
        : "A little reminder from RITUAL";
    await self.registration.showNotification(title, {
      body:
        typeof data.body === "string" ? data.body.slice(0, 200) : "Reminder",
      icon: `${BASE}icon-192.png`,
      badge: `${BASE}icon-192.png`,
      tag: data.id,
      data: { occurrenceId: data.occurrenceId, ownerId: data.ownerId },
    });
    await ids.put(key, new Response("seen"));
    const keys = await ids.keys();
    await Promise.all(
      keys
        .slice(0, Math.max(0, keys.length - 200))
        .map((item) => ids.delete(item)),
    );
  });
  pendingPush = task.catch(() => undefined);
  event.waitUntil(task);
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const target = new URL(BASE, self.location.origin);
      target.searchParams.set(
        "occurrence",
        event.notification.data?.occurrenceId ?? "",
      );
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const client = clients.find(
        (item) =>
          new URL(item.url).origin === self.location.origin &&
          new URL(item.url).pathname.startsWith(BASE),
      );
      if (client) {
        await client.navigate(target.href);
        await client.focus();
      } else await self.clients.openWindow(target.href);
    })(),
  );
});
