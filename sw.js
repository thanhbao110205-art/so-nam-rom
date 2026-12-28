/* Chạy ngầm: cất sẵn phần mềm trong máy để mất mạng vẫn mở được.
   Mỗi lần sửa phần mềm, tăng số ở BAN để điện thoại tải bản mới. */
const BAN = 'nam-rom-v11';
const TEP = ['./', 'index.html', 'css/giao-dien.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'fonts/lexend-latin-wght-normal.woff2', 'fonts/lexend-vietnamese-wght-normal.woff2',
  'js/tien-ich.js', 'js/tu-mien-nam.js', 'js/loi-noi.js', 'js/phan-tich.js', 'js/kho.js', 'js/thoi-tiet.js', 'js/dong-bo.js', 'js/thu-vien.js', 'js/so-mau.js', 'js/hinh-ve.js', 'js/hinh-mau.js', 'js/app.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ds => Promise.all(ds.filter(k => k.startsWith('nam-rom-') && k !== BAN).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // thời tiết và Google Sheet đi thẳng ra mạng
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(c => c || fetch(e.request).catch(() => caches.match('index.html'))));
});
