/* KIỂM TRA thao tác bấm, chạy bằng trình duyệt giả lập điện thoại.
   Cần cài Playwright. Chạy: node --test kiem-tra/thao-tac.test.js */
'use strict';
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium, devices } = require('playwright');

const GOC = path.join(__dirname, '..'), KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
let may, tb, c, p, loi, dia;
before(async () => {
  may = http.createServer((q, r) => { const t = path.join(GOC, new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); fs.readFile(t, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': KIEU[path.extname(t)] || 'text/plain' }); r.end(b); }); });
  await new Promise(ok => may.listen(0, '127.0.0.1', ok)); dia = `http://127.0.0.1:${may.address().port}/index.html`;
  tb = await chromium.launch();
});
after(async () => { await tb?.close(); may?.close(); });
beforeEach(async () => {
  c = await tb.newContext({ ...devices['Pixel 5'], locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' }); p = await c.newPage(); p.setDefaultTimeout(5000); loi = [];
  p.on('pageerror', e => loi.push(e.message)); await p.route('https://api.open-meteo.com/**', r => r.abort());
  await p.goto(dia); await p.waitForSelector('#nav button');
  await p.evaluate(async () => { const v = await Kho.ghi('vu', { ten: 'Vụ thật', ngayMeo: TienIch.congNgay(TienIch.homNay(), -13), giaBan: '60000' }, ''); for (let i = 1; i <= 4; i++) await Kho.ghi('dong', { vuId: v.id, ten: String(i), soCuon: '28' }, ''); });
  await taiLai();
});
afterEach(async () => { await c.close(); assert.deepEqual(loi, [], 'trang không được báo lỗi'); });

const taiLai = async () => { await p.reload(); await p.waitForSelector('#nav button'); };
const moGhi = () => p.click('.khoi [data-lam=ghiNgay]:not([data-id])');
/* Tờ ghi đóng trước, màn hình vẽ lại sau, nên phải chờ thông báo hoặc bảng "đã ghi" hiện ra rồi mới xem kết quả */
const luu = async () => { await p.evaluate(() => { document.querySelector('#bao').hidden = true; }); await p.click('#to button[type=submit]'); await p.waitForSelector('#to', { state: 'hidden' }); await p.waitForFunction(() => ['#bao', '#hoi'].some(x => { const o = document.querySelector(x); return o && !o.hidden && o.textContent.trim(); })); };
const con = bang => p.evaluate(async b => { const ten = Object.fromEntries((await Kho.tatCa('dong')).map(x => [x.id, x.ten])); return (await Kho.tatCa(b)).filter(x => !x.xoa).map(x => ({ ...x, dong: ten[x.dongId] || '' })); }, bang);
const homQua = () => p.evaluate(() => TienIch.congNgay(TienIch.homNay(), -1));

test('Sáng nói "hái 5 ký", chiều mở ra ghi thêm thì vẫn chỉ có một lần hái 5 kg', async () => {
  await moGhi(); await p.fill('#cauNoi', 'mô sáng 33, hái 5 ký'); await luu();
  await moGhi(); await p.fill('#cauNoi', (await p.inputValue('#cauNoi')) + ' chiều 35'); await luu();
  assert.deepEqual((await con('hai')).map(x => x.kg), ['5']);
  const [n, ...du] = await con('nhatky'); assert.equal(du.length, 0); assert.equal(n.moSang, '33'); assert.equal(n.moChieu, '35');
  assert.match(n.cauNoi, /hái 5 ký/); assert.match(n.cauNoi, /chiều 35/);
});
test('Ghi cả nền rồi ghi riêng dòng 3 thì giữ được cả hai', async () => {
  await moGhi(); await p.fill('#moSang', '33'); await luu();
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 3' }); assert.equal(await p.inputValue('#moSang'), '', 'số của cả nền không được dính sang dòng 3');
  await p.fill('#moSang', '41'); await luu();
  assert.deepEqual((await con('nhatky')).map(x => [x.dong, x.moSang]).sort(), [['', '33'], ['3', '41']]);
});
test('Ghi bù cho hôm qua không làm mất số hôm nay', async () => {
  await moGhi(); await p.fill('#moSang', '33'); await luu();
  const hq = await homQua(); await moGhi(); await p.fill('#ngay', hq); await p.fill('#moSang', '30'); await luu();
  assert.deepEqual((await con('nhatky')).map(x => [x.ngay === hq, x.moSang]).sort(), [[false, '33'], [true, '30']]);
});
test('Nhập số trước rồi mới chọn dòng thì số vừa nhập còn nguyên', async () => {
  await moGhi(); await p.fill('#cauNoi', 'mô sáng 41, tưới 2 thùng, bóp rơm khô'); await p.selectOption('#dongId', { label: 'Dòng 3' }); await luu();
  const [n] = await con('nhatky'); assert.deepEqual([n.dong, n.moSang, n.tuoi, n.am], ['3', '41', '2', 'khô']);
});
test('Mở lại đúng dòng đã ghi thì sửa tiếp bản cũ, không tạo bản thứ hai', async () => {
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 3' }); await p.fill('#moSang', '41'); await luu();
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 3' }); assert.equal(await p.inputValue('#moSang'), '41'); await p.fill('#moChieu', '34'); await luu();
  const ds = await con('nhatky'); assert.equal(ds.length, 1); assert.deepEqual([ds[0].moSang, ds[0].moChieu], ['41', '34']);
});
test('Sửa từ danh sách Vừa ghi thì vẫn đổi được dòng của bản đó', async () => {
  await moGhi(); await p.fill('#moSang', '33'); await luu();
  await p.click('.ds [data-lam=ghiNgay]'); await p.selectOption('#dongId', { label: 'Dòng 2' }); await luu();
  assert.deepEqual((await con('nhatky')).map(x => [x.dong, x.moSang]), [['2', '33']]);
});
test('Xóa dòng 1 rồi thêm dòng mới thì không trùng số với dòng đang có', async () => {
  await p.evaluate(async () => { const x = (await Kho.tatCa('dong')).find(y => y.ten === '1'); await Kho.xoa('dong', x.id); }); await taiLai();
  await p.evaluate(() => App.LAM.moDong()); assert.equal(await p.inputValue('#ten'), '5');
});
test('Đang có vụ thật thì mở lên là vụ thật, không phải vụ mẫu', async () => {
  await p.evaluate(() => App.LAM.thumau()); await taiLai(); assert.equal(await p.evaluate(() => App.vuNay().ten), 'Vụ thật');
});
test('Excel không lẫn số mẫu và vụ đã xóa vào số thật', async () => {
  await p.evaluate(async () => { const v = await Kho.ghi('vu', { ten: 'Vụ bỏ' }, ''); await Kho.ghi('nhatky', { vuId: v.id, dongId: '', ngay: TienIch.homNay(), moSang: '30' }, ''); await Kho.xoa('vu', v.id); await App.LAM.thumau(); });
  await moGhiThat(); const [ngay, dong] = await p.evaluate(() => [App.csvNgay(), App.csvDong()]);
  assert.match(ngay, /Vụ thật/); assert.doesNotMatch(ngay, /Vụ mẫu|Vụ bỏ/); assert.match(dong, /Vụ thật/); assert.doesNotMatch(dong, /Vụ mẫu/);
});
const moGhiThat = async () => { await taiLai(); await p.evaluate(async () => { const v = (await Kho.tatCa('vu')).find(x => x.ten === 'Vụ thật'); await Kho.ghi('nhatky', { vuId: v.id, dongId: '', ngay: TienIch.homNay(), moSang: '33' }, ''); }); await taiLai(); };
test('Tạo link cài sẵn thì phải thấy lời dặn chỉ gửi người trong nhà', async () => {
  await c.grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.evaluate(async () => { App.LAM.taolink(); await new Promise(ok => setTimeout(ok, 300)); }); assert.match(await p.textContent('#bao'), /người trong nhà/);
});
test('Dòng nóng được nêu tên ở màn hình Hôm nay', async () => {
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 3' }); await p.fill('#moSang', '42'); await luu();
  assert.match(await p.textContent('.viec li.gap'), /Dòng 3 đo được 42/);
});

/* ---------- Bảng đo nhanh ---------- */
const moBang = () => p.click('[data-lam=doNhanh]');
const oDo = ten => p.locator('#to .dodong', { hasText: 'Dòng ' + ten }).locator('input');
test('Bảng đo: điền vài dòng, lưu một lần, chỉ ghi dòng có điền', async () => {
  await moBang(); await p.check('input[name=buoi][value=moSang]', { force: true });
  await oDo(1).fill('33'); await oDo(3).fill('42,5'); assert.match(await p.locator('#to .dodong', { hasText: 'Dòng 3' }).textContent(), /Nóng/); await luu();
  assert.deepEqual((await con('nhatky')).map(x => [x.dong, x.moSang, x.moChieu || '']).sort(), [['1', '33', ''], ['3', '42.5', '']]);
  assert.match(await p.textContent('.viec li.gap'), /Dòng 3 đo được 42,5/);
});
test('Bảng đo: buổi chiều ghi thêm vào bản buổi sáng, không mất số sáng', async () => {
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 1' }); await p.fill('#moSang', '33'); await p.fill('#tuoi', '2'); await luu();
  await moBang(); await p.check('input[name=buoi][value=moSang]', { force: true }); assert.equal(await oDo(1).inputValue(), '33');
  await p.check('input[name=buoi][value=moChieu]', { force: true }); assert.equal(await oDo(1).inputValue(), ''); await oDo(1).fill('35'); await luu();
  const ds = await con('nhatky'); assert.equal(ds.length, 1); assert.deepEqual([ds[0].moSang, ds[0].moChieu, ds[0].tuoi], ['33', '35', '2']);
});
test('Bảng đo: điền rồi mới đổi buổi thì số vừa điền còn nguyên', async () => {
  await moBang(); await p.check('input[name=buoi][value=moSang]', { force: true }); await oDo(2).fill('34'); await p.check('input[name=buoi][value=moChieu]', { force: true }); await luu();
  const [x] = await con('nhatky'); assert.deepEqual([x.dong, x.moSang || '', x.moChieu], ['2', '', '34']);
});
test('Bảng đo: số lạ thì hỏi lại, bấm Thôi thì chưa lưu gì', async () => {
  await moBang(); await oDo(1).fill('33'); await oDo(2).fill('333'); await p.click('#to button[type=submit]');
  assert.match(await p.textContent('#hoichu'), /Dòng 2.*333/); await p.click('#hoi [data-v=""]'); assert.equal((await con('nhatky')).length, 0);
});
test('Bảng đo: xóa số ghi nhầm thì bản chỉ có số đó cũng mất', async () => {
  await moBang(); await oDo(1).fill('33'); await luu(); await moBang(); await oDo(1).fill(''); await luu(); assert.equal((await con('nhatky')).length, 0);
});
test('Bảng đo: người khác đã đo dòng nào thì thấy số của họ', async () => {
  await p.evaluate(async () => { const g = App.d.dong.find(x => x.ten === '4'); await Kho.ghi('nhatky', { vuId: g.vuId, dongId: g.id, ngay: TienIch.homNay(), moSang: '31', moChieu: '31' }, 'Mẹ'); }); await taiLai();
  await moBang(); assert.match(await p.locator('#to .dodong', { hasText: 'Dòng 4' }).textContent(), /Mẹ đo 31/); assert.equal(await oDo(4).inputValue(), '');
});
test('Bảng đo: phím Enter nhảy xuống dòng kế, chưa lưu', async () => {
  await moBang(); await oDo(1).fill('33'); await oDo(1).press('Enter'); assert.equal(await oDo(2).evaluate(e => e === document.activeElement), true); assert.equal((await con('nhatky')).length, 0);
});
test('Nhật ký gộp ngày có nhiều dòng đo, bấm vào xem từng dòng', async () => {
  await moBang(); for (const i of [1, 2, 3, 4]) await oDo(i).fill('3' + i); await luu();
  await p.click('#nav [data-man=vu]'); await p.click('summary:has-text("Nhật ký")'); await p.click('[data-lam=nkngay]'); assert.equal(await p.locator('#to [data-lam=ghiNgay]').count(), 4);
});

/* ---------- Nói để ghi ---------- */
/* Máy nghe giả: mỗi lần mở nghe thì chờ bài kiểm tra đưa chữ vào bằng noi(), rồi tự ngắt như điện thoại thật */
const mayNghe = async () => { await p.addInitScript(() => { window.soLan = 0; window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.may = this; window.soLan++; } stop() { setTimeout(() => this.onend(), 5); } abort() { } }; }); await taiLai(); };
const noi = (...ds) => p.evaluate(async ds => { const m = window.may, n = window.soLan; m.onresult({ results: ds.map(x => [{ transcript: x }]) }); m.onend(); for (let i = 0; i < 60 && window.soLan === n; i++) await new Promise(ok => setTimeout(ok, 10)); return window.soLan > n; }, ds);
const mon = () => p.evaluate(() => [...document.querySelectorAll('#hieu .mon')].map(x => x.querySelector('label').textContent.replace(/\s+/g, ' ').trim() + ' = ' + (x.querySelector('input')?.value ?? x.querySelector('.chumon').textContent)));
const batDauNoi = async () => { await mayNghe(); await p.click('[data-lam=noiGhi]'); };
test('Nói: bấm một nút là nghe luôn, ngừng giữa câu vẫn nghe tiếp', async () => {
  await batDauNoi(); assert.match(await p.textContent('#nutnoi'), /Nói xong/);
  assert.equal(await noi('dòng 3 mô 41'), true, 'máy tự ngắt thì phải mở nghe tiếp'); await noi('dòng 4 hái 7 ký'); await p.click('#nutnoi'); await p.waitForSelector('#nutnoi:not(.dang)');
  assert.deepEqual((await mon()).map(x => x.replace(/ ?Mô (sáng|chiều)/, 'Mô')), ['Dòng 3Mô (°C) = 41', 'Dòng 4Hái (kg) = 7']);
  await luu(); assert.deepEqual((await con('hai')).map(x => [x.dong, x.kg]), [['4', '7']]);
  const n = await con('nhatky'); assert.equal(n.length, 1); assert.equal(n[0].dong, '3'); assert.equal(n[0].moSang || n[0].moChieu, '41'); assert.match(n[0].cauNoi, /dòng 4 hái 7 ký/);
});
test('Nói: máy Android trả chữ lặp thì không ghi hai lần', async () => { await batDauNoi(); await noi('hái', 'hái 5', 'hái 5 ký'); assert.equal(await p.inputValue('#cauNoi'), 'hái 5 ký'); assert.deepEqual(await mon(), ['Cả nềnHái (kg) = 5']); });
test('Nói: số đã sửa tay còn nguyên khi nói thêm', async () => {
  await batDauNoi(); await noi('mô sáng 33'); await p.fill('#hieu input', '34'); await noi('tưới 2 thùng'); assert.deepEqual(await mon(), ['Cả nềnMô sáng (°C) = 34', 'Cả nềnTưới (thùng) = 2']);
  await luu(); const [n] = await con('nhatky'); assert.deepEqual([n.moSang, n.tuoi], ['34', '2']);
});
test('Nói: món bấm Bỏ thì không lưu, đổi được buổi', async () => {
  await batDauNoi(); await noi('mô sáng 33 hái 5 ký'); await p.click('.mon:has-text("Hái") [data-lam=boMon]'); await p.click('[data-lam=doiBuoi]'); await luu();
  assert.equal((await con('hai')).length, 0); const [n] = await con('nhatky'); assert.deepEqual([n.moSang || '', n.moChieu], ['', '33']);
});
test('Nói: dòng không có trong vụ thì báo, chưa lưu', async () => { await batDauNoi(); await noi('dòng 9 mô 35'); await p.click('#to button[type=submit]'); assert.match(await p.textContent('#bao'), /chưa có dòng 9/); assert.equal((await con('nhatky')).length, 0); });
test('Nói: hôm qua thì ghi vào hôm qua', async () => { await batDauNoi(); await noi('hôm qua hái 6 ký'); await luu(); assert.equal((await con('hai'))[0].ngay, await homQua()); });
test('Nói: câu không có số vẫn giữ được làm ghi chú', async () => { await batDauNoi(); await noi('hôm nay có người tới coi nấm'); await luu(); const [n] = await con('nhatky'); assert.match(n.cauNoi, /người tới coi nấm/); });
test('Nói: Hoàn tác trả lại đúng số cũ', async () => {
  await moGhi(); await p.fill('#moSang', '33'); await luu(); await batDauNoi(); await noi('mô sáng 40, hái 5 ký'); await luu(); assert.equal((await con('nhatky'))[0].moSang, '40');
  assert.match(await p.textContent('#hoi'), /Đã lưu 2 món/); await p.click('#hoi [data-v="1"]'); await p.waitForFunction(() => /Đã bỏ/.test(document.querySelector('#bao').textContent)); assert.equal((await con('nhatky'))[0].moSang, '33'); assert.equal((await con('hai')).length, 0);
});
test('Nói: ghi thêm vào bản buổi sáng, không mất số sáng', async () => { await moGhi(); await p.fill('#moSang', '33'); await luu(); await batDauNoi(); await noi('mô chiều 35'); await luu(); const ds = await con('nhatky'); assert.equal(ds.length, 1); assert.deepEqual([ds[0].moSang, ds[0].moChieu], ['33', '35']); });
/* Android có ba chỗ phải cho dùng micro: trang web, Chrome và ứng dụng giọng nói của Google. Thiếu chỗ nào Chrome cũng báo cùng một lỗi */
const giaMic = (moDuoc, quyen, loi = 'NotAllowedError') => p.evaluate(([moDuoc, quyen, loi]) => { navigator.mediaDevices.getUserMedia = async () => { if (!moDuoc) throw new DOMException('x', loi); return { getTracks: () => [{ stop() { window.daTat = true; } }] }; }; navigator.permissions.query = async () => ({ state: quyen }); }, [moDuoc, quyen, loi]);
const tuChoi = () => p.evaluate(() => { const m = window.may; m.onerror({ error: 'not-allowed' }); m.onend(); });
test('Nói: trang bị chặn micro thì chỉ cách bật cho trang và cách khác', async () => { await batDauNoi(); await giaMic(false, 'denied'); await tuChoi(); await p.waitForFunction(() => /Trang này đang bị chặn/.test(document.querySelector('#nghe').textContent)); assert.match(await p.textContent('#nghe'), /Quyền[^]*Micro[^]*micro trên bàn phím/); assert.match(await p.textContent('#nutnoi'), /Bấm để nói/); });
test('Nói: trang đã cho mà Chrome chưa có quyền thì chỉ vào quyền của Chrome', async () => { await batDauNoi(); await giaMic(false, 'granted'); await tuChoi(); await p.waitForFunction(() => /Ứng dụng.*Chrome/.test(document.querySelector('#nghe').textContent)); });
test('Nói: micro mở được thì tự thử lại, vẫn bị từ chối thì chỉ vào ứng dụng giọng nói của Google', async () => {
  await batDauNoi(); await giaMic(true, 'granted'); const n = await p.evaluate(() => window.soLan); await tuChoi(); await p.waitForFunction(n => window.soLan === n + 1, n); assert.equal(await p.evaluate(() => window.daTat), true, 'phải nhả micro trước khi nghe lại');
  await tuChoi(); await p.waitForFunction(() => /Speech Services by Google/.test(document.querySelector('#nghe').textContent)); assert.equal(await p.evaluate(() => window.soLan), n + 1); assert.match(await p.textContent('#nutnoi'), /Bấm để nói/);
});
test('Nói: đang nghe nối tiếp mà máy từ chối thì giữ phần đã nghe, không báo thiếu quyền', async () => {
  await batDauNoi(); const n = await p.evaluate(() => window.soLan); await p.evaluate(() => { const m = window.may, x = [{ transcript: 'mô sáng 33' }]; x.isFinal = true; m.onresult({ results: [x] }); m.onend(); }); await p.waitForFunction(n => window.soLan === n + 1, n); await tuChoi();
  await p.waitForFunction(() => /Nghe xong/.test(document.querySelector('#nghe').textContent)); assert.equal(await p.inputValue('#cauNoi'), 'mô sáng 33');
});

/* ---------- Chụp ảnh ---------- */
const ANH = path.join(GOC, 'icon-192.png');
const chup = async (o = '#mayanh', ...t) => { await p.setInputFiles(o, t.length ? t : [ANH]); };
test('Ảnh: chụp xong là đã lưu, đóng ngang không mất', async () => {
  await chup(); await p.waitForSelector('#xemtruoc img'); assert.equal((await con('anh')).length, 1); await p.click('[data-lam=dongto]'); await p.waitForSelector('#to', { state: 'hidden' });
  await taiLai(); const [a] = await con('anh'); assert.match(a.du, /^data:image\/jpeg/); assert.equal(a.ngay, await p.evaluate(() => TienIch.homNay()));
});
test('Ảnh: nói mô tả thì tự chọn dòng và loại, chụp thêm vẫn giữ mô tả', async () => {
  await chup(); await p.waitForSelector('#xemtruoc img'); await p.fill('#ghiChu', 'dòng 3 bị mốc xanh'); await chup(); await p.waitForFunction(() => document.querySelectorAll('#xemtruoc img').length === 2); await luu();
  const ds = await con('anh'); assert.deepEqual(ds.map(x => [x.dong, x.loai, x.ghiChu]), [['3', 'benh', 'dòng 3 bị mốc xanh'], ['3', 'benh', 'dòng 3 bị mốc xanh']]); assert.ok(ds.every(x => x.du));
});
test('Ảnh: chọn nhiều ảnh có sẵn, bỏ một tấm', async () => {
  await chup('#khoanh', ANH, ANH, ANH); await p.waitForFunction(() => document.querySelectorAll('#xemtruoc img').length === 3);
  await p.click('#xemtruoc button'); await p.click('#hoi [data-v="1"]'); await p.waitForFunction(() => document.querySelectorAll('#xemtruoc img').length === 2); await luu(); assert.equal((await con('anh')).length, 2);
});
test('Ảnh: điện thoại đóng trang khi mở máy ảnh thì mở lại có lời chỉ dẫn', async () => { await p.evaluate(() => sessionStorage.setItem('dangchup', Date.now())); await taiLai(); assert.match(await p.textContent('#to'), /chưa lưu được/); });

/* ---------- Thời tiết ---------- */
const troiGia = (them = 0) => p.evaluate(async them => {
  const g = { t: [], nhiet: [], am: [], mua: [], xs: [], ma: [] }, bay = new Date().getHours(), N = TienIch.homNay();
  for (let i = 0; i < 72; i++) { const u = i >= bay + 2 && i <= bay + 3; g.t.push(TienIch.congNgay(N, Math.floor(i / 24)) + 'T' + String(i % 24).padStart(2, '0') + ':00'); g.nhiet.push(29); g.am.push(80); g.mua.push(u ? 3 : 0); g.xs.push(u ? 80 : 5); g.ma.push(u ? 95 : 3); }
  const ngay = Array.from({ length: 8 }, (_, i) => TienIch.congNgay(N, i - 1));
  await Kho.ghi('troi', { id: 'nay', ngay, max: ngay.map(() => 32), min: ngay.map(() => 24), mua: ngay.map(() => 0), xs: [], gio: ngay.map(() => 15), nay: { t: 31.4, am: 71, mua: 0, gio: 9, ma: 2 }, gio24: g, luc: Date.now() - them });
}, them);
test('Trời: thấy ngay số lúc này và giờ sắp mưa ở đầu trang, có nhắc che', async () => {
  await troiGia(); await taiLai(); assert.match(await p.textContent('.troinay'), /31°.*Ẩm 71 %/); assert.match(await p.textContent('.mua1'), /Mưa dông từ \d+ giờ/); assert.match(await p.textContent('.viec'), /Sắp mưa, che dòng nấm/); assert.equal(await p.locator('.troi.gio > div').count(), 12);
});
test('Trời: mất mạng lâu thì nói rõ là số cũ', async () => { await troiGia(2 * 36e5); await taiLai(); assert.match(await p.textContent('#muctroi'), /chưa có số mới/); assert.match(await p.textContent('.troinay'), /29°/); });
test('Trời: chưa có số thì có nút lấy, không báo lỗi', async () => { assert.match(await p.textContent('.troinay'), /Xem thời tiết/); await p.click('.troinay'); await p.waitForFunction(() => /Chưa lấy được/.test(document.querySelector('#bao').textContent)); });

/* ---------- Giao diện ---------- */
test('Ô nhỏ dưới nút cho biết hôm nay đã ghi tới đâu', async () => {
  assert.match(await p.textContent('.o1[data-lam=ghiHai]'), /Cân xong thì ghi/); await moGhi(); await p.fill('#moSang', '33'); await p.fill('#hai', '5'); await luu();
  assert.match(await p.textContent('.o1[data-lam=ghiHai]'), /5 kg hôm nay/); assert.match(await p.textContent('.o1[data-lam=ghiNgay]'), /Hôm nay có ghi/);
});
test('Máy mới thì hỏi ai đang dùng, chọn xong không hỏi nữa', async () => {
  await p.click('input[name=cd-nguoi][value="Mẹ"]', { force: true }); assert.equal(await p.locator('input[name=cd-nguoi]').count(), 0); await taiLai(); assert.equal(await p.locator('input[name=cd-nguoi]').count(), 0);
});
test('Nói chỉ có hái thì không sinh ra dòng nhật ký trống, câu nói nằm ở lần hái', async () => {
  await batDauNoi(); await noi('dòng 2 hái 8 ký, dòng 3 thấy mốc đen'); await luu(); await p.click('#hoi [data-v=""]');
  let n = await con('nhatky'); assert.equal(n.length, 1); assert.equal(n[0].dong, '3'); assert.match(n[0].cauNoi, /dòng 2 hái/); assert.doesNotMatch(await p.textContent('#man'), /Đã ghi/);
});
test('Nói một lần hái duy nhất thì chỉ có lần hái, có giữ câu nói', async () => {
  await batDauNoi(); await noi('dòng 2 hái 8 ký'); await luu(); assert.equal((await con('nhatky')).length, 0);
  const h = await con('hai'); assert.equal(h.length, 1); assert.match(h[0].ghiChu, /Đã nói: dòng 2 hái 8 ký/);
});

/* ---------- Nói việc đã làm ---------- */
const vuDS = () => con('vu');
test('Nói "hôm nay ủ gom": hiện đúng mục và ngày, bấm OK mới ghi', async () => {
  await p.evaluate(async () => { const v = (await Kho.tatCa('vu'))[0]; await Kho.ghi('vu', { ...v, ngayMeo: '' }, ''); }); await taiLai();
  await batDauNoi(); await noi('hôm nay ủ gom'); assert.equal(await p.inputValue('#cauNoi'), 'hôm nay ủ rơm'); assert.match(await p.textContent('.viecmon'), /Hôm nay là ngàyBắt đầu ủ rơm/); assert.match(await p.textContent('#to button[type=submit]'), /OK, hôm nay bắt đầu ủ rơm/);
  assert.equal((await vuDS())[0].uBatDau, undefined, 'chưa bấm OK thì chưa ghi'); await luu(); assert.match(await p.textContent('#hoi'), /Bắt đầu ủ rơm, hôm nay/); await p.click('#hoi [data-v=""]');
  const v = await vuDS(); assert.equal(v.length, 1); assert.equal(v[0].uBatDau, await p.evaluate(() => TienIch.homNay())); assert.equal((await con('nhatky')).length, 0); assert.match(await p.textContent('#man'), /mốc của vụ/);
});
test('Vụ cũ đã xuống meo mà nói ủ rơm thì mở vụ mới, lấy lại thì vụ cũ còn nguyên', async () => {
  await batDauNoi(); await noi('bữa qua ủ rơm'); assert.equal(await p.evaluate(() => document.querySelector('.haivu input[value="1"]').checked), true); await luu();
  let v = await vuDS(); assert.equal(v.length, 2); assert.equal(v.find(x => x.uBatDau).uBatDau, await homQua()); assert.equal(v.find(x => x.ngayMeo).uBatDau, undefined);
  await p.click('#hoi [data-v="1"]'); await p.waitForFunction(async () => (await Kho.tatCa('vu')).filter(x => !x.xoa).length === 1); v = await vuDS(); assert.equal(v[0].ten, 'Vụ thật');
});
test('Máy đoán sai mục thì đổi được, rồi lưu vào mục đã đổi', async () => {
  await batDauNoi(); await noi('hôm nay đậy rơm'); await p.selectOption('.viecmon select', { label: 'Thấy nụ lần đầu' }); assert.match(await p.textContent('.viecmon'), /Thấy nụ lần đầu/); await luu(); const [v] = await vuDS(); assert.ok(v.ngayNu); assert.equal(v.ngayAo, undefined);
});
test('Nói mua rơm, mua meo thì vào đúng Lô rơm và Chi phí', async () => {
  await batDauNoi(); await noi('mua 200 cuốn gom ở Long An hết 6 triệu rưỡi, mua mail 2 triệu rưỡi'); await luu();
  const [r] = await con('rom'), [k] = await con('chi'); assert.deepEqual([r.soCuon, r.gia, r.noi], ['200', '32500', 'Long An']); assert.deepEqual([k.khoan, k.tien], ['Meo giống', '2500000']); assert.equal((await con('nhatky')).length, 0);
});
test('Nói số đo ngoài trời kèm việc và nấm hái trong một câu', async () => {
  await batDauNoi(); await noi('thấy nụ rồi, ngoài trời 32 độ, độ ẩm 75, dòng 2 hái 4 ký'); await luu();
  const [v] = await vuDS(), nk = await con('nhatky'), h = await con('hai'); assert.ok(v.ngayNu); assert.equal(nk.length, 1); assert.equal(nk[0].ngoaiSang || nk[0].ngoaiChieu, '32'); assert.equal(nk[0].amSang || nk[0].amChieu, '75'); assert.deepEqual([h[0].dong, h[0].kg], ['2', '4']);
});
test('Sửa chữ máy nghe sai thì máy nhớ, lần sau tự hiểu, bỏ được trong Cài đặt', async () => {
  await batDauNoi(); await noi('hôm nay thấy nụ đậy đơm'); await p.click('#nutnoi'); await p.waitForSelector('#nutnoi:not(.dang)'); await p.fill('#cauNoi', 'hôm nay thấy nụ đậy rơm'); await luu(); assert.match(await p.textContent('#hoi'), /nghe “đơm” hiểu là “rơm”/); await p.click('#hoi [data-v=""]');
  await p.click('[data-lam=noiGhi]'); await noi('bữa qua đậy đơm'); assert.equal(await p.inputValue('#cauNoi'), 'bữa qua đậy rơm'); await luu(); await p.click('#hoi [data-v=""]');
  await p.click('#nav [data-man=caidat]'); assert.match(await p.textContent('.turieng'), /đơm/); await p.click('.turieng button'); assert.equal(await p.locator('.turieng').count(), 0);
});
test('Chưa có vụ nào vẫn nói để bắt đầu được', async () => {
  await p.evaluate(async () => { for (const v of await Kho.tatCa('vu')) await Kho.xoa('vu', v.id, ''); }); await taiLai(); await batDauNoi(); await noi('hôm nay ủ rơm'); await luu(); const v = await vuDS(); assert.equal(v.length, 1); assert.equal(v[0].ten, 'Vụ 1'); assert.ok(v[0].uBatDau);
});
test('Hai việc cùng một mục thì không cho lưu', async () => {
  await batDauNoi(); await noi('hôm nay thấy nụ, đậy rơm'); await p.selectOption('.viecmon ~ .viecmon select', { label: 'Thấy nụ lần đầu' }); await p.click('#to button[type=submit]'); assert.match(await p.textContent('#bao'), /cùng ghi vào một mục/); assert.equal(await p.evaluate(() => document.querySelector('#to').hidden), false);
});
test('Việc kế tiếp trên màn hình đầu: bấm rồi OK là ghi ngày', async () => {
  await p.evaluate(async () => { const v = (await Kho.tatCa('vu'))[0]; await Kho.ghi('vu', { ...v, ngayMeo: TienIch.congNgay(TienIch.homNay(), -6) }, ''); }); await taiLai();
  await p.click('.viecnhanh [data-k=ngayAo]'); assert.match(await p.textContent('#to button[type=submit]'), /OK, đã làm/); await luu(); assert.ok((await vuDS())[0].ngayAo); assert.equal(await p.locator('.viecnhanh [data-k=ngayAo]').count(), 0);
});
test('Ghi số: phần Đo thêm lưu và mở lại đúng', async () => {
  await moGhi(); await p.click('.dothem > summary'); await p.fill('#ngoaiSang', '27,5'); await p.fill('#phRom', '7'); await luu(); const [n] = await con('nhatky'); assert.deepEqual([n.ngoaiSang, n.phRom], ['27.5', '7']); await moGhi(); assert.equal(await p.inputValue('#ngoaiSang'), '27,5');
});
test('Mở vụ mới kèm số đo: nền đang chạy giữ số đo của nó và máy nói rõ vụ nào', async () => {
  await batDauNoi(); await noi('hôm nay ủ rơm, ngoài trời 32 độ'); await luu(); const v = await vuDS(), nk = await con('nhatky'), cu = v.find(x => !x.uBatDau); assert.equal(nk[0].vuId, cu.id); assert.ok((await p.textContent('#hoi')).includes('32 độ, ' + cu.ten));
});
test('Mở vụ mới khi đang xem số mẫu: số đo thật không được lẫn vào vụ mẫu', async () => {
  await p.evaluate(async () => { const v = (await Kho.tatCa('vu'))[0]; await Kho.ghi('vu', { ...v, mau: true }, ''); }); await taiLai(); await batDauNoi(); await noi('hôm nay ủ rơm, ngoài trời 32 độ'); await luu();
  const m = (await vuDS()).find(x => x.uBatDau), nk = await con('nhatky'); assert.ok(!m.mau); assert.equal(nk.length, 1); assert.equal(nk[0].vuId, m.id); assert.match(await p.textContent('#man'), /Ngoài trời/i);
});

test('Làm thử: chia 5 cặp, thiếu dòng thì thêm, mỗi cặp một cũ một mới, bỏ được', async () => {
  await p.click('[data-man=vu]'); await p.evaluate(() => App.LAM.lamThu('luoi')); await p.click('#to button[type=submit]'); await p.waitForSelector('.chiadong');
  const ds = (await con('dong')).sort((a, b) => a.ten - b.ten); assert.equal(ds.length, 10);
  for (let i = 0; i < 10; i += 2) assert.deepEqual([ds[i].nhom, ds[i + 1].nhom].sort(), ['Có lưới', 'Không lưới']);
  assert.ok(ds.every(x => x.luoi === x.nhom)); assert.equal((await con('vu'))[0].thu.ma, 'luoi');
  await p.evaluate(() => { App.LAM.dongto(); App.LAM.boThu(); }); await p.click('#hoi [data-v="1"]'); await p.evaluate(() => new Promise(r => setTimeout(r, 200)));
  assert.ok((await con('dong')).every(x => !x.nhom)); assert.ok(!(await con('vu'))[0].thu);
});
test('Làm thử: hai cách trùng tên thì chặn', async () => {
  await p.evaluate(() => App.LAM.lamThu('khac')); await p.fill('#moi', 'Cách cũ'); await p.click('#to button[type=submit]');
  assert.match(await p.textContent('#bao'), /tên khác nhau/); assert.ok((await con('dong')).every(x => !x.nhom));
});
test('Tài liệu: bốn ngăn mở được, tìm một từ ra cả kinh nghiệm lẫn nghiên cứu', async () => {
  await p.click('[data-man=tailieu]'); assert.match(await p.textContent('#dsbai'), /Rút ra/);
  await p.click('[data-lam=ngantl][data-id=anh]'); assert.match(await p.textContent('#dsbai'), /Bịch meo giống nấm rơm/);
  await p.click('[data-lam=ngantl][data-id=tin]'); assert.match(await p.textContent('#dsbai'), /Giá nấm rơm báo đã ghi/);
  await p.fill('#tim', 'meo'); const t = await p.textContent('#dsbai'); assert.match(t, /Kinh nghiệm/); assert.match(t, /Nghiên cứu/);
});

/* ---------- Album ---------- */
const DU = 'data:image/jpeg;base64,AAAA';
const themAnh = ds => p.evaluate(async ([ds, du]) => { const [v] = (await Kho.tatCa('vu')).filter(x => x.ten === 'Vụ thật'); for (const { n, ...x } of ds) await Kho.ghi('anh', { vuId: v.id, dongId: '', ghiChu: '', du, ngay: TienIch.congNgay(v.ngayMeo, n), ...x }, 'Cha'); }, [ds, DU]);
test('Album: ảnh xếp đúng lứa, ảnh cũ ghi loại trong mô tả vẫn vào đúng chỗ', async () => {
  await themAnh([{ n: 9, loai: 'nu' }, { n: 5, ghiChu: 'Mốc, bệnh. dòng 2 lên mốc' }, { n: 12 }]); await taiLai(); await p.click('.lienket[data-lam=moAlbum]');
  const t = await p.textContent('#man'); assert.match(t, /3 ảnh/); assert.match(t, /1 ảnh chưa xếp lứa/); assert.match(t, /Nụ, đinh ghim1 ảnh/); assert.match(t, /Mốc, nấm lạ1 ảnh/);
  await p.click('[data-lam=albxem][data-id=ngay]'); assert.match(await p.textContent('#man'), /Ngày 12.*Ngày 9.*Ngày 5/s);
});
test('Album: xếp nhanh từng tấm, có gợi ý theo ngày, để sau thì ảnh vẫn chưa xếp', async () => {
  await themAnh([{ n: 13 }, { n: 9 }, { n: 0 }]); await taiLai(); await p.click('.lienket[data-lam=moAlbum]'); await p.click('[data-lam=xepanh]');
  assert.match(await p.textContent('.nutlua .goiy'), /Búp tròn/); await p.click('.nutlua [data-id=nut]'); await p.waitForFunction(() => /Còn 2 ảnh/.test(document.querySelector('#xepto').textContent));
  assert.match(await p.textContent('.nutlua .goiy'), /Nụ/); await p.click('.nutlua .goiy'); await p.waitForFunction(() => /Còn 1 ảnh/.test(document.querySelector('#xepto').textContent));
  await p.click('[data-lam=xepsau]'); await p.waitForSelector('#to', { state: 'hidden' }); assert.deepEqual((await con('anh')).sort((a, b) => b.ngay.localeCompare(a.ngay)).map(x => x.loai || ''), ['nut', 'nu', '']);
});
test('Album: mở ảnh thì có ảnh mẫu bên cạnh, đổi lứa là đổi ảnh mẫu, lưu giữ nguyên tấm ảnh', async () => {
  await themAnh([{ n: 9, loai: 'nu' }]); await taiLai(); await p.click('.lienket[data-lam=moAlbum]'); await p.click('[data-lam=xemanh]');
  assert.match(await p.textContent('#benphai'), /Ảnh mẫu/); const m1 = await p.textContent('#loiso'); await p.click('[data-lam=doiso]'); assert.notEqual(await p.textContent('#loiso'), m1);
  await p.evaluate(() => { const o = document.querySelector('#to [name=loai][value=gia]'); o.checked = true; o.dispatchEvent(new Event('change', { bubbles: true })); }); assert.match(await p.textContent('#loiso'), /Nấm già đã xòe hết/);
  await luu(); const [a] = await con('anh'); assert.equal(a.loai, 'gia'); assert.equal(a.du, DU);
});
test('Album: vụ trước có ảnh cùng lứa thì cũng đem ra so', async () => {
  await themAnh([{ n: 9, loai: 'nu' }]); await p.evaluate(async du => { const v = await Kho.ghi('vu', { ten: 'Vụ trước', ngayMeo: '2026-09-01', ketThuc: '2026-10-01' }, ''); await Kho.ghi('anh', { vuId: v.id, ngay: '2026-09-09', loai: 'nu', dongId: '', ghiChu: '', du }, ''); }, DU);
  await taiLai(); await p.click('.lienket[data-lam=moAlbum]'); await p.click('[data-lam=xemanh]'); assert.match(await p.textContent('#loiso'), /1\/3/);
  await p.click('[data-lam=doiso]'); await p.click('[data-lam=doiso]'); assert.match(await p.textContent('#benphai'), /Vụ trước/); assert.match(await p.textContent('#loiso'), /Ngày 8/);
});

test('Album: bấm nút lùi của điện thoại thì về lại màn hình trước, lọc theo vụ chỉ còn ảnh vụ đó', async () => {
  await themAnh([{ n: 9, loai: 'nu' }]); await p.evaluate(async du => { const v = await Kho.ghi('vu', { ten: 'Vụ trước', ngayMeo: '2026-09-01', ketThuc: '2026-10-01' }, ''); await Kho.ghi('anh', { vuId: v.id, ngay: '2026-09-09', loai: 'nu', dongId: '', ghiChu: '', du }, ''); }, DU);
  await taiLai(); await p.click('.lienket[data-lam=moAlbum]'); assert.match(await p.textContent('#man'), /2 ảnh của 2 vụ/);
  await p.evaluate(() => { [...document.querySelectorAll('[data-lam=albvu]')].find(b => /Vụ trước/.test(b.textContent)).click(); }); assert.equal(await p.evaluate(() => document.querySelectorAll('[data-lam=xemanh]').length), 1);
  await p.evaluate(() => history.back()); await p.waitForFunction(() => !/Album ảnh nhà/.test(document.querySelector('#man').textContent)); assert.match(await p.textContent('#man'), /Nói để ghi/);
});
/* Giao diện trên điện thoại hẹp: không tràn ngang, chữ không đè hình, ô ngày đủ chỗ, thanh dưới không dính chữ */
for (const [w, h] of [[320, 568], [360, 640], [390, 750]]) test(`Giao diện ${w}x${h}: không tràn, không đè, không cắt chữ`, async () => {
  await p.setViewportSize({ width: w, height: h });
  const rong = () => p.evaluate(() => document.documentElement.scrollWidth);
  for (const k of ['homnay', 'noiky', 'vu', 'ketqua', 'tailieu', 'caidat']) {
    await p.click(`#nav [data-man=${k}]`); assert.ok(await rong() <= w, k + ' tràn ngang');
    if (k === 'homnay') assert.ok(await p.evaluate(() => { const o = document.querySelector('.haidau h1'); return o.offsetHeight < parseFloat(getComputedStyle(o).fontSize) * 1.6 && o.scrollWidth <= o.clientWidth + 1; }), 'Ngày 13 phải nằm một hàng');
    if (k === 'homnay' && h >= 640) assert.ok(await p.evaluate(() => document.querySelector('.luoi .o1:nth-child(2)').getBoundingClientRect().bottom <= document.querySelector('nav.duoi').getBoundingClientRect().top), 'hàng nút đầu phải thấy trọn, khỏi cuộn');
    if (k === 'ketqua') assert.ok(await p.evaluate(() => { const r = document.createRange(), h = document.querySelector('.sochinh .lon .hm').getBoundingClientRect(); r.selectNodeContents(document.querySelector('.sochinh .lon b')); return [...r.getClientRects()].every(x => x.right <= h.left || x.top >= h.bottom); }), 'giỏ nấm đè lên chữ');
    assert.ok(await p.evaluate(() => { const o = [...document.querySelectorAll('nav.duoi span')].map(x => x.getBoundingClientRect()); return o.every((x, i) => x.left >= 0 && x.right <= innerWidth && (!i || x.left >= o[i - 1].right)); }), 'chữ thanh dưới dính nhau');
  }
  await p.click('#nav [data-man=homnay]'); await moGhi(); assert.ok(await p.evaluate(() => document.querySelector('#to input[type=date]').offsetWidth) >= 160, 'ô ngày bị cắt mất năm');
});
test('Lưu: đang nhập mà máy tắt trang thì mở lại nhập tiếp được, lưu xong thì hết nhắc', async () => {
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '7'); await p.selectOption('#dongId', { label: 'Dòng 3' }); await p.fill('#ghiChu', 'nấm to'); await taiLai();
  assert.equal((await con('hai')).length, 0); assert.match(await p.textContent('.nhapdo'), /chưa lưu/); await p.click('[data-lam=nhapTiep]');
  assert.equal(await p.inputValue('#kg'), '7'); assert.equal(await p.inputValue('#ghiChu'), 'nấm to'); await luu();
  const h = await con('hai'); assert.equal(h.length, 1); assert.equal(h[0].dong, '3'); assert.equal(await p.locator('.nhapdo').count(), 0); await taiLai(); assert.equal(await p.locator('.nhapdo').count(), 0);
});
test('Lưu: Ghi số nhập dở lấy lại đúng dòng, đúng số, bấm cộng trừ cũng được giữ', async () => {
  await moGhi(); await p.selectOption('#dongId', { label: 'Dòng 2' }); await p.click('[data-tang=moSang][data-b="1"]'); await p.fill('#tuoi', '3'); const so = await p.inputValue('#moSang'); await taiLai(); await p.click('[data-lam=nhapTiep]');
  assert.equal(await p.inputValue('#moSang'), so); assert.equal(await p.inputValue('#tuoi'), '3'); await luu(); const n = await con('nhatky'); assert.equal(n.length, 1); assert.equal(n[0].dong, '2');
});
test('Lưu: câu nói dở lấy lại được, bấm Bỏ thì thôi nhắc', async () => {
  await batDauNoi(); await p.fill('#cauNoi', 'dòng 3 hái 5 ký'); await taiLai(); await p.click('[data-lam=nhapTiep]'); assert.equal(await p.inputValue('#cauNoi'), 'dòng 3 hái 5 ký'); assert.match(await p.textContent('#hieu'), /3/);
  await taiLai(); await p.click('[data-lam=boNhap]'); assert.equal(await p.locator('.nhapdo').count(), 0); await taiLai(); assert.equal(await p.locator('.nhapdo').count(), 0);
});
test('Lưu: đóng tờ và chọn không lưu thì không nhắc lại', async () => {
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '7'); await p.click('[data-lam=dongto]'); await p.click('#hoi [data-v="1"]'); await taiLai(); assert.equal(await p.locator('.nhapdo').count(), 0);
});
test('Lưu: điện thoại cắt kết nối kho thì tự nối lại, vẫn lưu được', async () => {
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '5');
  await p.evaluate(() => { const g = IDBDatabase.prototype.transaction; let cu = null; IDBDatabase.prototype.transaction = function (...a) { cu ||= this; if (this === cu) throw new DOMException('mất', 'InvalidStateError'); return g.apply(this, a); }; });
  await luu(); assert.equal((await con('hai')).length, 1);
});
test('Lưu: máy đầy thì nói rõ, số vừa nhập còn nguyên', async () => {
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '5'); await p.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('x', 'QuotaExceededError'); }; });
  await p.click('#to button[type=submit]'); await p.waitForSelector('#bao:not([hidden])'); assert.match(await p.textContent('#bao'), /Chưa lưu được.*hết chỗ.*còn nguyên/); assert.equal(await p.inputValue('#kg'), '5');
});
test('Lưu: bấm dòng trạng thái thì biết số nằm ở đâu, lâu chưa sao lưu thì nhắc', async () => {
  assert.match(await p.textContent('.dau .tt'), /Đã lưu trong máy/); assert.equal(await p.locator('.nhacsao').count(), 0);
  await p.click('.dau .tt'); const c = await p.textContent('#to'); assert.match(c, /Trong máy này/); assert.match(c, /Tệp sao lưu/); assert.match(c, /Google Sheet/); await p.click('[data-lam=dongto]');
  await p.evaluate(async () => { for (const x of await Kho.tatCa('dong')) await Kho.ghiTho('dong', [{ ...x, capNhat: Date.now() - 9 * 864e5 }]); }); await taiLai(); assert.match(await p.textContent('.nhacsao'), /sao lưu/i);
  const [t] = await Promise.all([p.waitForEvent('download'), p.click('.nhacsao [data-lam=saoluu]')]); assert.match(t.suggestedFilename(), /\.txt$/); await p.click('[data-lam=dongto]'); await p.waitForSelector('.nhacsao', { state: 'detached' });
});
test('Lưu: chưa có vụ nào mà đang tạo vụ dở thì cũng lấy lại được', async () => {
  await p.evaluate(() => Kho.xoaSach()); await taiLai(); await p.evaluate(() => App.LAM.moVu()); await p.fill('#ten', 'Vụ Tết'); await taiLai(); await p.click('[data-lam=nhapTiep]'); assert.equal(await p.inputValue('#ten'), 'Vụ Tết');
});
const anTrang = () => p.evaluate(async () => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 300)); delete document.hidden; });
test('Sao lưu: cất ứng dụng là máy tự sao một bản, lỡ xóa hết thì lấy lại được', async () => {
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '9'); await luu(); await anTrang(); assert.equal((await p.evaluate(() => Kho.banSao())).length, 1);
  await p.evaluate(() => Kho.xoaSach()); await taiLai(); assert.match(await p.textContent('.laysao'), /bản tự sao/); assert.equal((await con('hai')).length, 0);
  await p.click('.laysao [data-lam=laySao]'); await p.click('#hoi [data-v="1"]'); await p.waitForSelector('.o1[data-lam=ghiHai]'); assert.equal((await con('hai'))[0].kg, '9'); assert.equal((await con('dong')).length, 4);
});
test('Sao lưu: vài phút sau khi ghi thì tự sao và nhắc gửi, đang nhập thì không chen ngang', async () => {
  await p.clock.install(); await taiLai(); await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '9'); await p.click('#to button[type=submit]'); await p.waitForSelector('#to', { state: 'hidden' }); assert.equal((await p.evaluate(() => Kho.banSao())).length, 0);
  await p.clock.runFor(181000); await p.waitForFunction(() => /Gửi Zalo/.test(document.querySelector('#bao:not([hidden])')?.textContent)); assert.equal((await p.evaluate(() => Kho.banSao())).length, 1); assert.match(await p.textContent('.nhacsao'), /mục mới chưa gửi/);
  await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '3'); await p.click('#to button[type=submit]'); await p.waitForSelector('#to', { state: 'hidden' }); await p.click('.o1[data-lam=ghiHai]'); await p.fill('#kg', '4');
  await p.clock.runFor(200000); assert.ok(await p.locator('#bao').isHidden(), 'đang nhập thì không nhắc'); assert.equal(await p.inputValue('#kg'), '4');
});
test('Sao lưu: điện thoại tắt hẳn trước khi kịp tự sao thì lần mở sau sao bù', async () => {
  await p.clock.install(); await taiLai(); assert.equal((await p.evaluate(() => Kho.banSao())).length, 0); await p.clock.runFor(6000); await p.waitForFunction(async () => (await Kho.banSao()).length === 1);
});
test('Sao lưu: máy cho chia sẻ thì gửi thẳng tệp txt, gửi xong hết nhắc, tệp đó nhập lại được cả ảnh', async () => {
  await p.evaluate(async () => { const v = App.vuNay(); await Kho.ghi('anh', { vuId: v.id, ngay: TienIch.homNay(), du: 'data:image/jpeg;base64,/9j/AAAA' }, ''); }); await taiLai();
  await p.evaluate(() => { navigator.canShare = o => o.files.every(f => /\.(txt|csv)$/.test(f.name) && /^text\//.test(f.type)); navigator.share = async o => { window.daGui = { ten: o.files[0].name, chu: await o.files[0].text() }; }; });
  await p.click('.dau .tt'); await p.click('#to [data-lam=saoluu]'); await p.waitForFunction(() => window.daGui); const g = await p.evaluate(() => window.daGui); assert.match(g.ten, /\.txt$/);
  await p.evaluate(() => Kho.xoaSach()); await taiLai(); await p.click('#nav [data-man=caidat]'); await p.setInputFiles('#tepnhap', { name: g.ten, mimeType: 'text/plain', buffer: Buffer.from(g.chu) }); await p.waitForFunction(() => /Đã nhập/.test(document.querySelector('#bao').textContent));
  assert.equal((await con('anh'))[0].du, 'data:image/jpeg;base64,/9j/AAAA'); assert.equal((await con('dong')).length, 4);
});
test('Sao lưu: ghi số Zalo người nhận thì có nút mở đúng Zalo người đó, số sai thì không nhận', async () => {
  await p.click('#nav [data-man=caidat]'); await p.click('[data-lam=soZalo]'); await p.fill('#zalo', '12345'); await p.click('#to button[type=submit]'); assert.match(await p.textContent('#bao'), /10 số/);
  await p.fill('#zalo', '0900 000 000'); await p.click('#to button[type=submit]'); await p.waitForSelector('#to', { state: 'hidden' });
  await Promise.all([p.waitForEvent('download'), p.click('#man [data-lam=saoluu]')]); assert.equal(await p.getAttribute('#to a.nut', 'href'), 'https://zalo.me/0900000000');
});
test('Cài đặt: hiện số phiên bản, bấm kiểm tra thì biết đã mới nhất hay chưa', async () => {
  await p.click('#nav [data-man=caidat]'); assert.match(await p.textContent('.dau'), /Phiên bản \d+, ngày \d+\/\d+\/\d{4}/);
  await p.click('[data-lam=xemBan]'); await p.waitForFunction(() => /mới nhất/.test(document.querySelector('#bao:not([hidden])')?.textContent));
  await p.route('**/sw.js*', r => r.fulfill({ contentType: 'text/javascript', body: "const BAN = 'nam-rom-v999';" })); await p.click('[data-lam=xemBan]'); await p.waitForFunction(() => /bản 999/.test(document.querySelector('#bao').textContent));
  await p.unroute('**/sw.js*'); await p.route('**/sw.js*', r => r.abort()); await p.click('[data-lam=xemBan]'); await p.waitForFunction(() => /Chưa kiểm tra được/.test(document.querySelector('#bao').textContent));
});
test('Nói: máy nghe mà không trả chữ thì sau ít giây báo rõ, kèm mã để gửi người nhà', async () => {
  await p.clock.install(); await batDauNoi(); await p.evaluate(() => { window.may.onstart?.(); window.may.onaudiostart?.(); });
  await p.clock.runFor(13000); const c = await p.textContent('#nghe'); assert.match(c, /không trả chữ/); assert.match(c, /Mã máy: mở, thu được tiếng/); assert.match(c, /bộ nghe riêng/); assert.match(await p.textContent('#nutnoi'), /Bấm để nói/);
});
test('Nói: đang ra chữ thì đồng hồ canh không ngắt ngang', async () => {
  await p.clock.install(); await batDauNoi();
  for (const chu of ['mô', 'mô sáng', 'mô sáng 33']) { await p.clock.runFor(5000); await p.evaluate(t => { const x = [{ transcript: t }]; window.may.onresult({ results: [x] }); }, chu); }
  assert.match(await p.textContent('#nutnoi'), /Nói xong/);
});
/* Bộ nghe riêng: máy không nhờ được Google thì tải một lần rồi tự nghe */
const giaBoNghe = (co, chu = 'hái hai chục ký') => p.evaluate(([co, chu]) => {
  window.co = co; NgheMay.co = async () => window.co; NgheMay.tai = async bao => { bao(40); await new Promise(r => { window.taiXong = r; }); window.co = true; };
  NgheMay.san = async () => { if (!window.co) throw new Error('thieu'); }; NgheMay.nghe = async () => chu;
  NgheMay.thu = async (muc, het) => { window.het = het; return { dung: async () => new Float32Array(16000), bo() { window.daBo = true; } }; };
}, [co, chu]);
test('Bộ nghe: Google nghe mà không ra chữ thì mời tải bộ nghe riêng, tải xong nói được luôn', async () => {
  await p.clock.install(); await batDauNoi(); await giaBoNghe(false); await p.evaluate(() => { window.may.onspeechstart?.(); }); await p.clock.runFor(13000);
  await p.click('[data-lam=taiNghe]'); await p.waitForFunction(() => /40%/.test(document.querySelector('#nghe').textContent)); await p.evaluate(() => window.taiXong());
  await p.waitForFunction(() => /Tải xong/.test(document.querySelector('#nghe').textContent)); assert.equal(await p.locator('[data-lam=taiNghe]').count(), 0);
  const n = await p.evaluate(() => window.soLan); await p.click('#nutnoi'); await p.waitForFunction(() => window.het); assert.match(await p.textContent('#nutnoi'), /Nói xong/); await p.click('#nutnoi');
  await p.waitForFunction(() => document.querySelector('#cauNoi').value === 'hái hai chục ký'); assert.match(await p.textContent('#nghe'), /Nghe xong/); assert.equal(await p.evaluate(() => window.soLan), n, 'không gọi Google nữa');
});
test('Bộ nghe: im một lúc thì tự dừng và ra chữ', async () => {
  await batDauNoi(); await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('nam-caidat') || '{}'); c.cachNghe = 'may'; localStorage.setItem('nam-caidat', JSON.stringify(c)); }); await taiLai(); await giaBoNghe(true, 'không mưa');
  await p.click('[data-lam=noiGhi]'); await p.waitForFunction(() => window.het); await p.evaluate(() => window.het()); await p.waitForFunction(() => document.querySelector('#cauNoi').value === 'không mưa');
});
test('Bộ nghe: đóng tờ lúc đang thu thì tắt micro', async () => {
  await p.evaluate(() => localStorage.setItem('nam-caidat', JSON.stringify({ cachNghe: 'may' }))); await taiLai(); await giaBoNghe(true); await p.click('[data-lam=noiGhi]'); await p.waitForFunction(() => window.het);
  await p.click('#to [data-lam=dongto]'); await p.waitForFunction(() => window.daBo);
});
test('Bộ nghe: tải hỏng thì nói rõ và cho tải lại', async () => {
  await p.evaluate(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; window.SpeechRecognition = window.webkitSpeechRecognition = undefined; }); await giaBoNghe(false); await p.evaluate(() => { NgheMay.tai = async () => { throw new Error('mang'); }; });
  await p.click('[data-lam=noiGhi]'); await p.waitForSelector('[data-lam=taiNghe]').catch(async () => { await p.click('#nutnoi'); }); await p.click('[data-lam=taiNghe]'); await p.waitForFunction(() => /Chưa tải được/.test(document.querySelector('#nghe').textContent)); assert.equal(await p.locator('[data-lam=taiNghe]').count(), 1);
});
test('Bộ nghe: chọn được cách nghe trong Cài đặt', async () => {
  await giaBoNghe(false); await p.click('#nav [data-man=caidat]'); await p.click('.cachnghe [data-lam=taiNghe]'); await p.waitForFunction(() => window.taiXong); await p.evaluate(() => window.taiXong());
  await p.waitForSelector('.cachnghe [data-lam=ngheGoogle]'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('nam-caidat')).cachNghe), 'may'); await p.click('.cachnghe [data-lam=ngheGoogle]'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('nam-caidat')).cachNghe), '');
});
/* Nhật ký nói và tập cho máy nghe */
const noiRa = async chu => { if (!/Nói xong/.test(await p.textContent('#nutnoi'))) await p.click('#nutnoi'); await p.evaluate(t => { const x = [{ transcript: t }]; x.isFinal = true; window.may.onresult({ results: [x] }); }, chu); await p.click('#nutnoi'); await p.waitForFunction(() => /Nghe xong/.test(document.querySelector('#nghe').textContent)); };
test('Nhật ký: nằm cạnh Hôm nay, lưu lời nói thì hiện theo ngày, kèm câu máy nghe khi đã sửa', async () => {
  assert.deepEqual((await p.locator('#nav button').allTextContents()).slice(0, 2), ['Hôm nay', 'Nhật ký']);
  await p.evaluate(() => App.LAM.thumau()); await taiLai(); await batDauNoi(); await noiRa('rơm khô quéo'); await p.fill('#cauNoi', 'rơm khô'); await luu(); await p.click('#hoi button[data-v=""]');
  await p.click('#nav [data-man=noiky]'); const c = await p.textContent('#man'); assert.match(c, /Hôm nay/); assert.equal(await p.textContent('.nhatnoi q'), 'rơm khô'); assert.match(c, /Máy nghe: “rơm khô quéo”/);
  await taiLai(); await p.click('#nav [data-man=noiky]'); assert.equal(await p.textContent('.nhatnoi q'), 'rơm khô');
});
test('Nhật ký: bỏ lần ghi vừa rồi thì câu đó cũng rời nhật ký', async () => {
  await p.evaluate(() => App.LAM.thumau()); await taiLai(); await p.click('[data-lam=noiGhi]'); await p.fill('#cauNoi', 'mưa lớn'); await luu(); await p.click('#hoi button[data-v]:not([data-v=""])');
  await p.click('#nav [data-man=noiky]'); assert.equal(await p.locator('.nhatnoi q').count(), 0);
});
test('Tập cho máy nghe: nghe sai thì dạy một lần, lần sau nghe đúng', async () => {
  await mayNghe(); await p.click('#nav [data-man=noiky]'); await p.fill('#cauMoi', 'thấy nụ dòng một'); await p.click('[data-lam=themCau]'); await p.click('[data-lam=tap][data-id="0"]');
  assert.match(await p.textContent('#to'), /thấy nụ dòng một/); await noiRa('thấy mù dòng một'); assert.match(await p.textContent('#kq'), /Chưa đúng/);
  await p.click('[data-lam=dayMay]'); assert.match(await p.textContent('#kq'), /Đã nhớ/);
  await noiRa('thấy mù dòng một'); assert.match(await p.textContent('#kq'), /Nghe đúng/); assert.equal(await p.inputValue('#cauNoi'), 'thấy nụ dòng một');
  await p.click('#to [data-lam=dongto]'); assert.match(await p.textContent('#man'), /Đã nghe đúng/); assert.equal(await p.locator('.nhapdo').count(), 0);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('nam-caidat')).cauTap.map(x => x.c)), ['thấy nụ dòng một']);
});
test('Tập cho máy nghe: có sẵn vài câu, bỏ được câu không dùng', async () => {
  await p.click('#nav [data-man=noiky]'); const n = await p.locator('[data-lam=tap]').count(); assert.ok(n >= 4); await p.click('[data-lam=boCau][data-id="0"]'); assert.equal(await p.locator('[data-lam=tap]').count(), n - 1);
});
