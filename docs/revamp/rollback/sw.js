/* global self, caches */
// v1 に戻すときだけ、v1 の public/sw.js に置く（07-release.md 3章）。
// v2 の Service Worker を外して、v1 の画面を読み直させる。
// 消すキャッシュは java-study-tracker で始まるものだけ（同じオリジンのほかのサイトのものは消さない）。
// IndexedDB（学習の記録）には触らない
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('java-study-tracker')).map((k) => caches.delete(k)),
      );
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const c of clients) c.navigate(c.url);
    })(),
  );
});
