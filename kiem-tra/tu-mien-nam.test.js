/* KIỂM TRA phần sửa từ miền Nam và phần nhận việc từ câu nói. Chạy: node --test kiem-tra/tu-mien-nam.test.js */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const TuMienNam = require('../js/tu-mien-nam.js'), LoiNoi = require('../js/loi-noi.js'), PhanTich = require('../js/phan-tich.js');
const NAY = '2026-12-28'; // thứ hai

const sua = (nghe, dung) => test('Sửa từ: ' + nghe, () => assert.equal(TuMienNam.sua(nghe), dung));
sua('hôm nay ủ gom', 'hôm nay ủ rơm'); sua('ngày ủ gơm xuống mail', 'ngày ủ rơm xuống meo'); sua('đẩy gom', 'đậy rơm'); sua('gơm gạ', 'rơm rạ'); sua('tro chấu', 'tro trấu');
sua('vòng 3 mô 41, vòng 5 hái 7 ki', 'dòng 3 mô 41, dòng 5 hái 7 ký'); sua('thấy móc sanh ở giòng 4', 'thấy mốc xanh ở dòng 4'); sua('rải dôi', 'rải vôi'); sua('200 cuốn gơm', '200 cuộn rơm');
sua('độ ấm 75', 'độ ẩm 75'); sua('bóp nắm gơm', 'bóp nắm rơm'); sua('hổng tưới', 'không tưới');
/* Những câu đúng sẵn thì không được đụng tới */
for (const c of ['gom rơm vô một chỗ', 'mai xuống meo', 'mô sáng 33, chiều 35', 'dọn bã rơm', 'tủ rơm lại', 'mua cơm trưa', 'dòng 3 hái 7 ký', 'mưa vừa', 'bán 60 ngàn đồng', 'tới 5 giờ chiều', 'cho 3 người làm', 'hai người hái dòng 2', 'nước mặn 2 phần ngàn', 'thuê nền 2 triệu', 'đo nhiệt độ ngoài trời', 'ủ xong rồi'])
  test('Giữ nguyên: ' + c, () => assert.equal(TuMienNam.sua(c), c));

test('Từ riêng của nhà được dùng trước', () => assert.equal(TuMienNam.sua('hôm nay ủ rồm', [['rồm', 'rơm']]), 'hôm nay ủ rơm'));
test('Học từ: chỉ nhớ khi chữ lạ được sửa thành chữ của nghề', () => {
  assert.deepEqual(TuMienNam.hoc('hôm nay ủ đơm', 'hôm nay ủ rơm'), [['đơm', 'rơm']]);
  assert.deepEqual(TuMienNam.hoc('mô sáng 33', 'mô chiều 33'), []); assert.deepEqual(TuMienNam.hoc('hái 5 ký', 'hái 7 ký'), []); assert.deepEqual(TuMienNam.hoc('tưới dòng 3', 'hái dòng 3'), []); assert.deepEqual(TuMienNam.hoc('mô ba ba', 'mô rơm'), []);
});
test('Chọn cách nghe có nhiều chữ của nghề nhất', () => assert.equal(TuMienNam.chonNghe(['ủng hộ hôm nay', 'ủ gom hôm nay']), 'ủ rơm hôm nay'));

const viec = (cau, ds) => test('Việc: ' + cau, () => assert.deepEqual(LoiNoi.docHet(TuMienNam.sua(cau), NAY, 9).viec.map(x => x.loai === 'moc' ? [x.k + (x.lan || ''), x.ngay] : x.loai === 'rom' ? ['rom', x.soCuon, x.gia, x.noi] : [x.loai, x.khoan || '', x.tien]), ds));
viec('hôm nay ủ gom', [['uBatDau', NAY]]); viec('bữa qua xuống mail', [['ngayMeo', '2026-12-27']]); viec('bữa kia đảo rơm lần hai', [['dao2', '2026-12-26']]); viec('xuống meo được năm bữa rồi', [['ngayMeo', '2026-12-23']]);
viec('ngày 20 tháng 12 chất dòng', [['ngayMeo', '2026-12-20']]); viec('ngày 30 ủ rơm', [['uBatDau', '2026-11-30']]); viec('chủ nhật đậy rơm', [['ngayAo', '2026-12-27']]); viec('thấy lụ rồi', [['ngayNu', null]]); viec('dọn bã rơm xong', [['don', null]]); viec('rải dôi xử lý nền', [['ngayVoi', null]]);
viec('hôm nay ủ rơm xong', [['uXong', NAY]]); viec('đảo rơm rồi tưới 2 thùng', [['dao', null]]);
viec('mua 200 cuốn gom ở Long An hết 6 triệu rưỡi', [['rom', 200, 32500, 'Long An']]); viec('mua hai trăm cuộn rơm ở Đồng Tháp, giá ba mươi hai ngàn một cuộn', [['rom', 200, 32000, 'Đồng Tháp']]);
viec('mua meo hai triệu rưỡi, trả tiền công năm trăm ngàn', [['chi', 'Meo giống', 2500000], ['chi', 'Công thuê', 500000]]); viec('thuê nền một triệu rưỡi', [['nen', '', 1500000]]);
/* Chưa làm, hoặc chỉ là số đo, thì không phải mốc */
for (const c of ['chưa ủ rơm', 'mai mới đảo rơm', 'ngày mốt xuống meo', 'không thấy nụ', 'thấy nụ chết ở dòng 2', 'đậy rơm lại', 'mưa lớn che bạt', 'đống ủ 65 độ', 'dòng 3 mô 41', 'hôm nay sạc dòng', 'hái 20 ký bán 65 ngàn một ký']) viec(c, []);

const so = (cau, ra) => test('Số đo: ' + cau, () => assert.deepEqual(LoiNoi.docHet(TuMienNam.sua(cau), NAY, 9).muc, ra));
so('ngoài trời ba mươi hai độ, độ ẩm bảy mươi lăm phần trăm', [{ dong: '', ngoaiSang: 32, amSang: 75 }]); so('nhiệt độ ngoài trời sáng 27 chiều 33 độ ẩm 80', [{ dong: '', ngoaiSang: 27, ngoaiChieu: 33, amSang: 80 }]);
so('mô sáng 33 ngoài trời 27, chiều mô 35', [{ dong: '', ngoaiSang: 27, moSang: 33, moChieu: 35 }]); so('độ mặn nước 2 phần ngàn, ph nước 6 phẩy 5', [{ dong: '', phNuoc: 6.5, manNuoc: 2 }]); so('pê hát rơm bảy rưỡi', [{ dong: '', phRom: 7.5 }]);
so('dòng 3 mô 41, ngoài trời 35 độ', [{ dong: '', ngoaiSang: 35 }, { dong: '3', moSang: 41 }]); so('hái 20 ký bán 65 ngàn một ký', [{ dong: '', hai: 20, gia: 65000 }]); so('ngày 25 hái dòng 3 được 5 ký', [{ dong: '3', hai: 5 }]);
test('Ngày nói trong câu', () => { assert.equal(LoiNoi.docHet('ngày 25 hái 5 ký', NAY).ngay, '2026-12-25'); assert.equal(LoiNoi.docHet('hái 5 ký', NAY).ngay, null); assert.equal(LoiNoi.docHet('ngày 28 tháng 12 ủ rơm', '2027-01-03').ngay, '2026-12-28'); assert.equal(LoiNoi.docHet('ngày 28 ủ rơm', '2027-01-03').ngay, '2026-12-28'); });

test('Quan hệ: tìm đúng đường thẳng, và không nhận bừa khi số rời rạc', () => {
  const q = PhanTich.quanHe([25, 26, 27, 28, 29, 30, 31, 32].map((x, i) => ({ x, y: 10 + 0.8 * x + (i % 2 ? .1 : -.1) }))); assert.ok(Math.abs(q.doc - 0.8) < 0.03 && q.may < 0.01 && q.r > 0.99);
  const k = PhanTich.quanHe([[25, 33], [26, 30], [27, 34], [28, 31], [29, 33], [30, 30], [31, 34], [32, 31]].map(([x, y]) => ({ x, y }))); assert.ok(k.may > 0.3);
  assert.equal(PhanTich.quanHe([{ x: 1, y: 2 }, { x: 1, y: 3 }, { x: 1, y: 4 }]), null);
});
test('Đoán mô: chỉ đoán khi trời gần giống những ngày đã ghi', () => {
  const vu = { id: 'v', ngayMeo: '2026-12-01' }, nk = [], ls = []; for (let i = 1; i <= 10; i++) { const ngay = '2026-12-' + String(i + 1).padStart(2, '0'), max = 28 + (i * 7) % 6; nk.push({ vuId: 'v', ngay, moChieu: String(20 + max * .5 + (i % 2) * .2) }); ls.push({ ngay, max }); }
  const tm = PhanTich.troiVaMo(vu, nk, ls), g = PhanTich.doanMo(tm, 30); assert.ok(Math.abs(g.mo - 35.1) < 0.4); assert.equal(PhanTich.doanMo(tm, 39), null); assert.equal(PhanTich.doanMo(PhanTich.troiVaMo(vu, nk.slice(0, 5), ls), 30), null);
});
test('Trời và mô: không trộn buổi sáng với buổi chiều', () => {
  const nk = []; for (let i = 1; i <= 9; i++) nk.push({ vuId: 'v', ngay: '2026-12-0' + i, moSang: '30', ngoaiSang: '24', moChieu: String(33 + i % 3), ngoaiChieu: String(31 + i % 3) });
  const tm = PhanTich.troiVaMo({ id: 'v', ngayMeo: '2026-11-30' }, nk); assert.equal(tm.buoi, 'chiều'); assert.equal(tm.doTay.length, 9); assert.ok(tm.doTay.every(c => c.x >= 31));
});
