/* 曲谱平台 Service Worker: 页面 network-first 保证更新, 图片 cache-first 加速 */
const CACHE = 'score-cache-v2';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  /* 页面壳/清单: network-first, 离线时回退缓存 —— 保证发新版后刷新即生效 */
  const isShell = url.endsWith('index.html') || url.includes('manifest') || url.includes('sw.js');
  if (isShell) {
    e.respondWith(
      fetch(e.request).then(resp => {
        if (resp.ok) {
          const c = resp.clone();
          caches.open(CACHE).then(cc => cc.put(url, c));
        }
        return resp;
      }).catch(() => caches.match(url))
    );
    return;
  }
  /* 曲谱图片: cache-first + 网络回填 */
  if (url.includes('/page-')) {
    e.respondWith(
      caches.match(url).then(r => r || fetch(e.request).then(resp => {
        if (resp.ok) {
          const c = resp.clone();
          caches.open(CACHE).then(cc => cc.put(url, c));
        }
        return resp;
      }))
    );
  }
});
