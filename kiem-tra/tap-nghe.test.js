/* KIỂM TRA phần dạy máy nghe. Chạy: node --test kiem-tra/tap-nghe.test.js */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const T = require('../js/tap-nghe.js'), M = require('../js/tu-mien-nam.js');
test('Đúng: hiểu ra cùng một việc thì tính là đúng, dù viết khác', () => { assert.ok(T.dung('hái 20 ký', 'hái hai chục ký')); assert.ok(!T.dung('hái hai ký', 'hái hai chục ký')); assert.ok(T.dung('Rơm khô.', 'rơm khô')); assert.ok(!T.dung('luân khu', 'rơm khô')); assert.ok(!T.dung('', 'rơm khô')); });
const day = (nghe, chuan) => T.luat(nghe, chuan);
test('Học: nghe lệch cả cụm thì nhớ cả cụm, và lần sau sửa được', () => { const l = day('luân khu', 'rơm khô'); assert.deepEqual(l, [['luân khu', 'rơm khô']]); assert.equal(M.sua('luân khu', l), 'rơm khô'); });
test('Học: lệch một chữ thì nhớ kèm chữ bên cạnh, để không sửa bậy chỗ khác', () => { const l = day('thấy mù dòng một', 'thấy nụ dòng một'); assert.deepEqual(l, [['thấy mù', 'thấy nụ']]); assert.equal(M.sua('mù mịt', l), 'mù mịt'); });
test('Học: không học đè lên con số', () => { assert.deepEqual(day('mô sáng ba', 'mô sáng bảy'), []); assert.deepEqual(day('hái 2 ký', 'hái 7 ký'), []); });
test('Học: nghe đúng hết hoặc không nghe được gì thì không có gì để nhớ', () => { assert.deepEqual(day('rơm khô', 'rơm khô'), []); assert.deepEqual(day('', 'rơm khô'), []); });
test('Nhật ký: mới nhất đứng đầu, gom theo ngày, chỉ giữ 400 câu', () => {
  let ds = []; for (let i = 0; i < 405; i++) ds = T.them(ds, { id: String(i), luc: new Date(2026, 11, i < 404 ? 29 : 30, 8).getTime(), cau: 'c' + i });
  assert.equal(ds.length, 400); assert.equal(ds[0].id, '404'); const g = T.theoNgay(ds, t => new Date(t).getDate()); assert.deepEqual(g.map(([n, x]) => [n, x.length]), [[30, 1], [29, 399]]);
});
