/* Chạy ngầm: cất sẵn phần mềm trong máy để mất mạng vẫn mở được.
   Mỗi lần sửa phần mềm, tăng số ở BAN để điện thoại tải bản mới. */
const BAN = 'nam-rom-v21';
const TEP = ['./', 'index.html', 'css/giao-dien.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'fonts/lexend-latin-wght-normal.woff2', 'fonts/lexend-vietnamese-wght-normal.woff2',
  'js/tien-ich.js', 'js/tu-mien-nam.js', 'js/loi-noi.js', 'js/phan-tich.js', 'js/kho.js', 'js/thoi-tiet.js', 'js/dong-bo.js', 'js/thu-vien.js', 'js/vung.js', 'js/album.js', 'js/so-mau.js', 'js/hinh-ve.js', 'js/hinh-mau.js', 'js/tap-nghe.js', 'js/nghe-may.js', 'js/app.js',
  'nghe/tho.js', 'nghe/thu.js', 'nghe/loi-nghe.js', 'nghe/tu-nghe.js', 'nghe/ort.wasm.min.js', 'nghe/ort-wasm-simd-threaded.mjs'];
self.addEventListener('install', e => e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ds => Promise.all(ds.filter(k => k.startsWith('nam-rom-') && k !== BAN).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => { catAnh().catch(() => { }); })));
/* Ảnh thật cất riêng, đổi bản phần mềm không phải tải lại. Có ảnh nào tải hỏng thì phần mềm vẫn chạy */
const KHOANH = 'anh-that-v1', ANH = ['nu', 'nuRom', 'bup', 'trung', 'nut', 'cho', 'gia', 'meo', 'meoRom', 'muc', 'moc', 'doc', 'baotu', 'trong'].map(t => `anh/${t}.jpg`);
const catAnh = async () => { const kho = await caches.open(KHOANH); for (const t of ANH) if (!await kho.match(t)) await kho.add(t).catch(() => { }); };
const layAnh = async q => { const co = await caches.match(q); if (co) return co; const r = await fetch(q); if (r.ok) { const sao = r.clone(); caches.open(KHOANH).then(k => k.put(q, sao)).catch(() => { }); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // thời tiết và Google Sheet đi thẳng ra mạng
  if (u.pathname.includes('/anh/')) return e.respondWith(layAnh(e.request));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(c => c || fetch(e.request).catch(() => caches.match('index.html'))));
});
