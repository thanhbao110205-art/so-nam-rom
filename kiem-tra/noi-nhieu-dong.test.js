/* KIỂM TRA nói nhiều dòng một lần và thời tiết lúc này. Chạy: node --test kiem-tra/noi-nhieu-dong.test.js */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const LoiNoi = require('../js/loi-noi.js');
const ThoiTiet = require('../js/thoi-tiet.js');
const PhanTich = require('../js/phan-tich.js');

/* ---------- Nói nhiều dòng ---------- */
const nghe = (cau, muc, hom = 0) => test('Nghe: ' + cau, () => assert.deepEqual(LoiNoi.docNhieu(cau, 9), { hom, muc }));
nghe('dòng 3 mô 41, dòng 5 hái 7 ký', [{ dong: '3', moSang: 41 }, { dong: '5', hai: 7 }]);
nghe('dòng ba mô bốn mốt dòng năm hái bảy ký', [{ dong: '3', moSang: 41 }, { dong: '5', hai: 7 }]);
nghe('mô sáng 33, chiều 35, tưới 2 thùng, không mưa', [{ dong: '', moSang: 33, moChieu: 35, tuoi: 2, mua: 'không' }]);
nghe('hái dòng 3 được 5 ký', [{ dong: '3', hai: 5 }]);
nghe('hái dòng 3 5 ký, dòng 4 7 ký rưỡi', [{ dong: '3', hai: 5 }, { dong: '4', hai: 7.5 }]);
nghe('dòng 1 mô 33, dòng 2 34, dòng 3 40', [{ dong: '1', moSang: 33 }, { dong: '2', moSang: 34 }, { dong: '3', moSang: 40 }]);
nghe('dòng 1 chiều 33 dòng 2 34', [{ dong: '1', moChieu: 33 }, { dong: '2', moChieu: 34 }]);
nghe('từ dòng 1 đến dòng 3 mô 33', [{ dong: '1', moSang: 33 }, { dong: '2', moSang: 33 }, { dong: '3', moSang: 33 }]);
nghe('dòng 1 và 2 mô 33', [{ dong: '1', moSang: 33 }, { dong: '2', moSang: 33 }]);
nghe('dòng 1, dòng 2 mô 33', [{ dong: '1', moSang: 33 }, { dong: '2', moSang: 33 }]);
nghe('dòng 3 mô 41, mấy dòng còn lại 33', [{ dong: '', moSang: 33 }, { dong: '3', moSang: 41 }]);
nghe('thấy mốc xanh ở dòng số 3', [{ dong: '3', laThuong: 'Mốc xanh' }]);
nghe('tưới 2 thùng cho dòng 4', [{ dong: '4', tuoi: 2 }]);
nghe('dòng 3 mô khô, dòng 4 mô ướt', [{ dong: '3', am: 'khô' }, { dong: '4', am: 'ướt' }]);
nghe('dòng 3 không tưới dòng 4 tưới 2 thùng', [{ dong: '3', tuoi: 0 }, { dong: '4', tuoi: 2 }]);
nghe('hôm qua mô sáng 32', [{ dong: '', moSang: 32 }], -1);
nghe('bữa nay trời mưa lớn, hái được 12 ký', [{ dong: '', mua: 'lớn', hai: 12 }]);
nghe('hái dòng 3 được 5 ký rồi hái thêm dòng 3 2 ký', [{ dong: '3', hai: 7 }]);
nghe('sáng nay dòng 3 mô 42 dòng 4 mô 35 tưới 3 thùng cho cả nền', [{ dong: '', tuoi: 3 }, { dong: '3', moSang: 42 }, { dong: '4', moSang: 35 }]);
nghe('sáng dòng 1 33, chiều dòng 1 35', [{ dong: '1', moSang: 33, moChieu: 35 }]);
nghe('mô dòng 2 41 độ, dòng 7 hái 12 ký 5', [{ dong: '2', moSang: 41 }, { dong: '7', hai: 12.5 }]);
nghe('nụ dòng 6 bị chết nhiều', [{ dong: '6', laThuong: 'Nấm con chết' }]);
nghe('cắt được dòng mười hai ba ký rưỡi', [{ dong: '12', hai: 3.5 }]);
nghe('dòng ba năm ký, dòng bốn bảy ký', [{ dong: '3', hai: 5 }, { dong: '4', hai: 7 }]);
nghe('hái dòng ba năm ký dòng bốn bảy ký', [{ dong: '3', hai: 5 }, { dong: '4', hai: 7 }]);
nghe('mô ba lăm rưỡi', [{ dong: '', moSang: 35.5 }]);
nghe('mô hai chín dòng hai mốt ba ba', [{ dong: '', moSang: 29 }, { dong: '21', moSang: 33 }]);
test('Buổi nói ở đầu câu dùng cho cả các dòng sau, dù ghi lúc tối', () => assert.deepEqual(LoiNoi.docNhieu('sáng nay mô 33 độ, dòng 3 mô 41', 21).muc, [{ dong: '', moSang: 33 }, { dong: '3', moSang: 41 }]));
// Máy nghe sót từ khóa thì đoán theo đơn vị
nghe('tới 2 thùng', [{ dong: '', tuoi: 2 }]);
nghe('được 5 kí', [{ dong: '', hai: 5 }]);
nghe('dòng 2 41 độ', [{ dong: '2', moSang: 41 }]);
// Không được hiểu bậy
nghe('đống ủ nóng 65 độ', [{ dong: '', nhietU: 65 }]);
nghe('ngoài trời 35 độ, mô 33', [{ dong: '', ngoaiSang: 35, moSang: 33 }]);
nghe('không thấy mốc xanh, mô 33', [{ dong: '', moSang: 33 }]);
nghe('mua 5 ký vôi', []);
nghe('bữa nay khỏe', []);

test('Android gửi câu lặp thì không ghi đôi', () => {
  assert.equal(LoiNoi.gopNghe(['mô', 'mô sáng', 'mô sáng 33']), 'mô sáng 33');
  assert.equal(LoiNoi.gopNghe(['mô sáng 33', ' chiều 35']), 'mô sáng 33 chiều 35');
});

/* ---------- Thời tiết lúc này ---------- */
const gio = Array.from({ length: 48 }, (_, i) => `2027-01-0${4 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`);
const troi = them => ({ luc: Date.parse('2027-01-04T14:05:00'), nay: { t: 31.4, am: 70, mua: 0, gio: 8, ma: 2 }, gio24: { t: gio, nhiet: gio.map(() => 30), am: gio.map(() => 75), mua: gio.map(() => 0), xs: gio.map(() => 5), ma: gio.map(() => 2) }, ...them });
const luc = s => new Date(s);

test('Giờ mưa của Open-Meteo là mưa trong giờ liền trước: cột 16:00 là từ 15 đến 16 giờ', () => {
  const t = troi(); t.gio24.mua[16] = 4; t.gio24.xs[16] = 80;
  const m = ThoiTiet.sapMua(t, luc('2027-01-04T14:10:00')); assert.deepEqual([m.tu, m.den, m.xs], [15, 16, 80]);
});
test('Nhiều giờ mưa liền nhau thì gộp thành một đợt', () => {
  const t = troi(); for (const i of [17, 18, 19]) { t.gio24.mua[i] = 2; t.gio24.xs[i] = 70; }
  const m = ThoiTiet.sapMua(t, luc('2027-01-04T14:10:00')); assert.deepEqual([m.tu, m.den, m.mm], [16, 19, 6]);
});
test('Trời khô thì nói 12 giờ tới ít khả năng mưa', () => assert.equal(ThoiTiet.sapMua(troi(), luc('2027-01-04T14:10:00')), null));
test('Mưa đã qua thì không báo sắp mưa', () => { const t = troi(); t.gio24.mua[10] = 9; t.gio24.xs[10] = 90; assert.equal(ThoiTiet.sapMua(t, luc('2027-01-04T14:10:00')), null); });
test('Số cũ quá một giờ thì lấy theo dự báo của giờ hiện tại và báo là số cũ', () => {
  const t = troi(); t.gio24.nhiet[20] = 25;
  assert.equal(ThoiTiet.bayGio(t, luc('2027-01-04T14:30:00')).t, 31.4); assert.equal(ThoiTiet.bayGio(t, luc('2027-01-04T14:30:00')).cu, false);
  const k = ThoiTiet.bayGio(t, luc('2027-01-04T20:10:00')); assert.equal(k.t, 25); assert.equal(k.cu, true);
  assert.equal(ThoiTiet.bayGio(t, luc('2027-01-09T20:10:00')), null);
});
test('Mười hai giờ tới bắt đầu từ giờ kế tiếp', () => { const g = ThoiTiet.gioToi(troi(), luc('2027-01-04T14:10:00')); assert.equal(g.length, 12); assert.equal(g[0].tu, 14); assert.equal(g[11].den, 2); });
test('Sắp mưa trong 3 giờ tới thì nhắc che dòng, không nhắc hai lần', () => {
  const vu = { id: 'v', ngayMeo: '2026-12-28' }, m = { chu: 'từ 3 giờ chiều đến 4 giờ chiều', tu: 15, den: 16, xs: 80, mm: 4, cach: 1 };
  const ds = PhanTich.canhBao({ vu, homNay: '2027-01-04', sapMua: m }); assert.equal(ds.filter(x => /[Cc]he/.test(x.chu)).length, 1); assert.equal(ds[0].muc, 'gap'); assert.match(ds[0].vi, /từ 3 giờ chiều đến 4 giờ chiều/);
  const troiNgay = { ngay: ['2027-01-04', '2027-01-05'], mua: [30, 0], min: [24, 24], max: [31, 31], gio: [10, 10] };
  assert.equal(PhanTich.canhBao({ vu, homNay: '2027-01-04', sapMua: m, troi: troiNgay }).filter(x => /[Cc]he/.test(x.chu)).length, 1);
  assert.equal(PhanTich.canhBao({ vu, homNay: '2027-01-04', sapMua: { ...m, cach: 7 } }).some(x => /Sắp mưa/.test(x.chu)), false);
});

/* ---------- Bộ hình ---------- */
test('Mọi hình được gọi tên trong app.js đều có trong bộ hình', () => {
  const co = new Set(require('../js/hinh-mau.js').ten), ma = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/app.js'), 'utf8');
  const goi = [...ma.matchAll(/hm\('(\w+)'\)/g), ...ma.matchAll(/, '([a-z]+)'\](?=[,\]])/g)].map(x => x[1]);
  for (let ma2 = 0; ma2 < 100; ma2++) for (const g of [3, 12]) goi.push(ThoiTiet.moTa(ma2, g).mau);
  assert.ok(goi.length > 60); assert.deepEqual([...new Set(goi)].filter(x => !co.has(x)), []);
});
