/* KIỂM TRA thao tác bấm, chạy bằng trình duyệt giả lập điện thoại.
   Cần cài Playwright. Chạy: node --test kiem-tra/thao-tac.test.js */
'use strict';
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium, devices } = require('playwright');

const GOC = path.join(__dirname, '..'), KIEU = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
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
const luu = async () => { await p.click('#to button[type=submit]'); await p.waitForSelector('#to', { state: 'hidden' }); };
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
