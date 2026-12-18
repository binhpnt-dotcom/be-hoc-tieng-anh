// TỰ SINH bởi tools/build-sw.mjs — đừng sửa tay.
const VERSION = 'be-hoc-0695363cd60b';
const MEDIA_CACHE = 'be-hoc-media'; // hình và giọng, do js/offline.js tải dần vào
const SHELL = ["./","./THIRD-PARTY-NOTICES.txt","./audio/index.json","./css/app.css","./data/words.json","./img/e/LICENSE-fluent-emoji.txt","./img/icons/apple-touch-icon.png","./img/icons/icon-192.png","./img/icons/icon-512.png","./index.html","./js/audio.js","./js/data.js","./js/main.js","./js/mystickers.js","./js/nav.js","./js/offline.js","./js/screens/bye.js","./js/screens/find.js","./js/screens/home.js","./js/screens/memory.js","./js/screens/parent.js","./js/screens/reward.js","./js/screens/stickers.js","./js/screens/topic.js","./js/speech.js","./js/store.js","./js/ui.js","./manifest.webmanifest","./offline.json"];
const MATCH = { ignoreSearch: true, ignoreVary: true };

// Khi cài chỉ lưu phần khung (nhẹ) nên xong trong vài giây, kể cả mạng chậm.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== MEDIA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Safari trên iPhone đòi phản hồi từng đoạn (206) khi phát âm thanh thẳng từ địa chỉ file.
async function partial(req, res) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  const size = buf.byteLength;
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    let hit = await caches.match(req, MATCH);
    if (!hit && req.mode === 'navigate') hit = await caches.match('./', MATCH);
    if (hit) return req.headers.has('range') ? partial(req, hit) : hit;
    return fetch(req);
  })());
});
