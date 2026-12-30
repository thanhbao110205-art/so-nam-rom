/* KIỂM TRA phần lõi của bộ nghe riêng. Chạy: node --test kiem-tra/loi-nghe.test.js */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const N = require('../nghe/loi-nghe.js'), TU = require('../nghe/tu-nghe.js');
test('Đặc trưng âm thanh: tiếng cao thì dải cao vọt lên, mỗi giây 100 khung', () => {
  const dinh = hz => { const { so, x } = N.dai(Float32Array.from({ length: 16000 }, (_, i) => Math.sin(2 * Math.PI * hz * i / 16000) * 0.3)); assert.equal(so, 100); const k = [...x.slice(50 * 80, 51 * 80)]; return k.indexOf(Math.max(...k)); };
  assert.ok(dinh(300) < dinh(1000) && dinh(1000) < dinh(4000)); const mel = f => 1127 * Math.log(1 + f / 700), b = (mel(1000) - mel(20)) / ((mel(7600) - mel(20)) / 81) - 1; assert.ok(Math.abs(dinh(1000) - b) <= 1);
});
test('Cây từ nghề: khớp đủ được giữ điểm, khớp nửa chừng thì trả lại hết', () => {
  const c = N.cay([[5, 6]], 3), di = ds => { let tt = c.dau, d = 0; for (const t of ds) { const r = c.di(tt, t); d += r.d; tt = r.tt; } return d - tt.no; };
  assert.equal(di([5, 6]), 6); assert.equal(di([5, 7]), 0); assert.equal(di([5]), 0); assert.equal(di([5, 5, 6]), 6); assert.equal(di([5, 6, 7]), 6);
});
const do2 = (khung, tu, diem) => N.do_({ ma: Float32Array.from(khung.keys()), soKhung: khung.length, chieu: 1 }, { coChu: 5, doan: async () => new Float32Array(1), ghep: async (e, ds) => Float32Array.from(ds.flatMap(() => khung[e[0]])) }, N.cay(tu, diem));
test('Dò câu: không cộng điểm thì theo tai nghe, cộng điểm thì nghiêng về từ nghề', async () => {
  const k = [[0, 0, 0, 5, 4], [9, 0, 0, 0, 0]]; assert.deepEqual((await do2(k, [], 3))[0].y, [3]); assert.deepEqual((await do2(k, [[4]], 3))[0].y, [4]);
});
test('Từ nghề và bảng chữ đọc đúng', () => { assert.ok(TU.length > 100 && TU.every(x => x.length && !x.includes(2))); assert.equal(N.thanhChu([3, 4, 5], N.docBang('<blk> 0\n▁Ủ 3\n▁R 4\nƠM 5')), 'ủ rơm'); });
test('Tệp của bộ nghe được phép tải và cất đúng chỗ', () => {
  const doc = t => fs.readFileSync(path.join(__dirname, '..', t), 'utf8'); for (const t of ['js/nghe-may.js', 'nghe/tho.js', 'nghe/thu.js', 'nghe/loi-nghe.js', 'nghe/tu-nghe.js', 'nghe/ort.wasm.min.js', 'nghe/ort-wasm-simd-threaded.mjs']) assert.ok(doc('sw.js').includes(`'${t}'`), t);
  assert.match(doc('index.html'), /'wasm-unsafe-eval'/); assert.doesNotMatch(doc('js/nghe-may.js').match(/KHO = '([^']+)'/)[1], /^nam-rom-/); // tên bắt đầu bằng nam-rom- thì mỗi lần cập nhật sẽ bị xóa
});
test('Cắt khoảng im hai đầu, cả đoạn chỉ có tiếng ồn đều thì bỏ', () => {
  const on = (n, d) => Array.from({ length: n * 16000 }, (_, i) => Math.sin(i * 7919) * d), x = N.catIm(Float32Array.from([...on(2, .004), ...on(1, .2), ...on(3, .004)]));
  assert.ok(x.length > 16000 && x.length < 32000, String(x.length)); assert.equal(N.catIm(Float32Array.from(on(3, .004))).length, 0); assert.equal(N.catIm(new Float32Array(48000)).length, 0);
});
test('Dò câu: tai nghe không thấy giống thì dù là từ nghề cũng không thêm vào', async () => assert.deepEqual((await do2([[8, 0, 0, 0, 0.5]], [[4]], 9))[0].y, []));
test('Nói rất nhỏ vẫn được nghe', () => { const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i * 7919) * (i > 16000 && i < 32000 ? .004 : .0003)); assert.ok(N.catIm(x).length > 16000); });
test('Dò câu: từ vừa nói xong không được cộng điểm lần nữa, để bảy ký không thành bảy bảy ký', async () => assert.deepEqual((await do2([[0, 0, 0, 0, 9], [4, 0, 0, 0, 2]], [[4]], 3))[0].y, [4]));
