/* KIỂM TRA phần tính toán. Chạy trên máy tính: node --test kiem-tra/tinh-toan.test.js
   Mỗi bài là một tình huống thật ngoài nền nấm. Sửa phần mềm xong mà có bài báo "not ok" thì đừng đưa lên. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const LoiNoi = require('../js/loi-noi.js');
const PhanTich = require('../js/phan-tich.js');

/* ---------- Lời nói ---------- */
const nghe = (cau, mongDoi) => test('Nghe: ' + cau, () => assert.deepEqual(LoiNoi.doc(cau, 9), mongDoi));
// Đang đúng, phải giữ đúng
nghe('mô sáng 33, chiều 35, tưới 2 thùng, không mưa', { moSang: 33, moChieu: 35, tuoi: 2, mua: 'không' });
nghe('mô sáng ba mươi ba độ, chiều ba lăm, tưới hai thùng rưỡi, hái năm ký', { moSang: 33, moChieu: 35, tuoi: 2.5, hai: 5 });
nghe('thu hoạch 20 ký', { hai: 20 });
nghe('sáng tưới 2 thùng, mô 33', { moSang: 33, tuoi: 2 });
nghe('tưới 2 lần', {});
// Số của dòng, đợt, giờ không phải là số kg hay số thùng
nghe('hái dòng 3 được 5 ký', { hai: 5 });
nghe('hái dòng ba được năm ký', { hai: 5 });
nghe('hái đợt 1 được 20 ký', { hai: 20 });
nghe('hái 3 dòng được 20 ký', { hai: 20 });
nghe('tưới dòng 4 hai thùng', { tuoi: 2 });
nghe('tưới 2 lần 3 thùng', { tuoi: 3 });
nghe('sáng 10 giờ mô 33', { moSang: 33 });
nghe('mưa 2 tiếng', {});
// "thuê", "thuốc" có chữ "thu" ở đầu nhưng không phải thu hoạch
nghe('thuê 3 người tưới', {});
nghe('mua thuốc 2 lít', {});
nghe('thu 500 nghìn tiền nấm', {});
nghe('hái 1 tạ rưỡi', { hai: 150 });

/* ---------- Cảnh báo ---------- */
const vu = { id: 'v', ngayMeo: '2026-12-20' }, homNay = '2026-12-27', TEN = { d3: 'Dòng 3', d4: 'Dòng 4', d5: 'Dòng 5' };
const nhac = (nk, them = {}) => PhanTich.canhBao({ vu, homNay, tenDong: id => TEN[id], nhatky: nk.map((x, i) => ({ vuId: 'v', dongId: '', ngay: homNay, capNhat: i + 1, ...x })), ...them });
const co = (ds, chu) => ds.find(x => x.chu.includes(chu));

test('Dòng 3 nóng 42 vẫn được nhắc dù sau đó đo dòng 4 bình thường', () => {
  const x = co(nhac([{ dongId: 'd3', moSang: '42' }, { dongId: 'd4', moSang: '33' }]), 'Mở bớt áo');
  assert.ok(x, 'phải nhắc mở bớt áo'); assert.match(x.vi, /Dòng 3/); assert.doesNotMatch(x.vi, /Dòng 4/);
});
test('Hai dòng cùng nóng thì nêu cả hai trong một lời nhắc', () => {
  const ds = nhac([{ dongId: 'd3', moSang: '42' }, { dongId: 'd5', moSang: '41' }]).filter(x => x.chu.includes('Mở bớt áo'));
  assert.equal(ds.length, 1); assert.match(ds[0].vi, /Dòng 3.*42.*[dD]òng 5.*41/);
});
test('Người khác ghi thêm lần tưới thì không làm mất lời nhắc mô nóng', () => assert.ok(co(nhac([{ moSang: '42' }, { tuoi: '2' }]), 'Mở bớt áo')));
test('Đo lại cùng dòng thấy đã nguội thì thôi nhắc', () => assert.equal(co(nhac([{ dongId: 'd3', moSang: '42' }, { dongId: 'd3', moChieu: '34' }]), 'Mở bớt áo'), undefined));
test('Sáng nguội, chiều nóng: chỉ nhắc theo số đo mới nhất, không nhắc hai việc ngược nhau', () => {
  const ds = nhac([{ moSang: '27', moChieu: '41' }]); assert.ok(co(ds, 'Mở bớt áo')); assert.equal(co(ds, 'Phủ thêm rơm'), undefined);
});
test('Số đo từ hai hôm trước không còn dùng để nhắc', () => assert.equal(co(nhac([{ ngay: '2026-12-25', moSang: '42' }]), 'Mở bớt áo'), undefined));
test('Sắp mưa lớn thì không vừa bảo hoãn tưới vừa bảo tưới', () => {
  const troi = { ngay: [homNay, '2026-12-28'], mua: [30, 0], min: [24, 24], max: [31, 31], gio: [10, 10] };
  const ds = nhac([{ am: 'khô' }], { troi }); assert.ok(co(ds, 'hoãn tưới')); assert.equal(co(ds, 'Tưới nhẹ'), undefined);
  assert.ok(co(nhac([{ am: 'khô' }]), 'Tưới nhẹ'), 'trời không mưa thì vẫn nhắc tưới');
});
