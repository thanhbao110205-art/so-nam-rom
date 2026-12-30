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


/* LÀM THỬ */
test('Chia dòng làm thử: mỗi cặp kề nhau có đúng một dòng cũ, một dòng mới', () => {
  const ds = Array.from({ length: 11 }, (_, i) => ({ id: 'd' + i })); let k = 0;
  const c = PhanTich.chiaThu(ds, 5, () => [0.1, 0.9][k++ % 2]);
  assert.equal(c.length, 10); for (let i = 0; i < 10; i += 2) assert.notEqual(c[i].moi, c[i + 1].moi);
  assert.equal(PhanTich.chiaThu(ds.slice(0, 3), 5).length, 2);
});
const boThu = (cu, moi, them = () => ({})) => {
  const dong = [...cu.map(() => 'Cũ'), ...moi.map(() => 'Mới')].map((nhom, i) => ({ id: 'd' + i, vuId: 'v', ten: String(i + 1), soCuon: '10', romId: 'r', nhom, luoi: 'Có lưới', ...them(nhom, i) }));
  return { rom: [{ id: 'r', noi: 'A', soCuon: '100', kgCuon: '20' }, { id: 'r2', noi: 'B', soCuon: '100', kgCuon: '20' }], dong, hai: [...cu, ...moi].flatMap((kg, i) => kg === null ? [] : [{ id: 'h' + i, vuId: 'v', dongId: 'd' + i, kg: String(kg) }]) };
};
test('Bài thử: đủ 5 cặp và chênh rõ thì kết luận, chưa đủ thì nói chưa đủ', () => {
  const vu = { id: 'v', thu: { cu: 'Cũ', moi: 'Mới', ma: 'khac' } };
  const a = PhanTich.xetThu(boThu([10, 11, 10, 12, 11], [16, 17, 15, 18, 16]), vu);
  assert.equal(a.ket.muc, 'ro'); assert.match(a.ket.chu, /"Mới" hơn "Cũ"/); assert.equal(a.canA + a.canB, 10); assert.deepEqual(a.khac, []);
  const b = PhanTich.xetThu(boThu([10, null, null, 12, null], [16, 17, null, null, null]), vu); assert.equal(b.ket.muc, 'thieu'); assert.equal(b.canA, 2);
  assert.equal(PhanTich.xetThu(boThu([10], [11]), { id: 'v' }), null);
});
test('Bài thử: hai bên khác nơi mua rơm thì báo, còn điều đang thử thì không báo', () => {
  const kho = boThu([10, 11, 10, 12, 11], [16, 17, 15, 18, 16], n => ({ romId: n === 'Mới' ? 'r2' : 'r', luoi: n === 'Mới' ? 'Có lưới' : 'Không lưới' }));
  assert.deepEqual(PhanTich.xetThu(kho, { id: 'v', thu: { cu: 'Cũ', moi: 'Mới', ma: 'luoi', truong: 'luoi' } }).khac, ['nơi mua rơm']);
});

/* TÀI LIỆU VÙNG MÌNH */
test('Tài liệu: mục nào cũng có nguồn https, ảnh nào cũng có người chụp và giấy phép', () => {
  const V = require('../js/vung.js');
  for (const o of [...V.buoc.flatMap(b => b.y), ...V.tin]) { assert.match(o.u, /^https:\/\//); assert.ok(o.s); }
  for (const b of V.buoc) if (b.anh) assert.ok(V.anh.some(a => a.k === b.anh), b.k);
  for (const a of V.anh) { assert.ok(a.tg && a.g && a.chu, a.k); assert.ok(require('node:fs').statSync(require('node:path').join(__dirname, '..', V.src(a))).size > 5000, a.k); assert.match(V.giayPhep(a), /^https:\/\/(creativecommons|commons\.wikimedia)\.org\//); }
  const sw = require('node:fs').readFileSync(require('node:path').join(__dirname, '../sw.js'), 'utf8');
  for (const a of V.anh) assert.ok(sw.includes(`'${a.k}'`), 'sw.js thiếu ảnh ' + a.k);
  assert.equal(new Set(V.anh.map(a => a.k)).size, V.anh.length);
});

/* ALBUM */
const Album = require('../js/album.js');
test('Album: ảnh mẫu nào cũng có thật, hình nào cũng có trong bộ hình, mã lứa không trùng', () => {
  const V = require('../js/vung.js'), H = require('../js/hinh-mau.js').ten;
  for (const l of Album.LUA) { assert.ok(H.includes(l.hinh), l.hinh); for (const m of l.mau) assert.ok(V.anh.some(a => a.k === m), m); }
  assert.equal(new Set(Album.LUA.map(l => l.k)).size, Album.LUA.length);
});
for (const [cau, k] of [['nụ bị mốc', 'benh'], ['dòng 2 ra nụ rồi', 'nu'], ['búp đẹp', 'bup'], ['nhiều tai rách bao', 'nut'], ['nấm xòe hết', 'gia'], ['tơ ăn trắng', 'meo'], ['đống ủ hôi', 'u'], ['chất dòng xong', 'nen'], ['trời đẹp', ''], ['tới mơ', '']]) test('Album đoán lứa: ' + cau, () => assert.equal(Album.doan(cau), k));
test('Album: gợi ý theo ngày sau xuống meo', () => assert.deepEqual([-3, 0, 4, 9, 14, 40, null].map(n => Album.goiY(n)?.k || ''), ['u', 'nen', 'meo', 'nu', 'bup', '', '']));
test('Album: đọc ngày chụp trong tệp JPEG, cả hai kiểu xếp byte, tệp lạ thì bỏ qua', () => {
  const tao = le => {
    const t = Buffer.alloc(70), u2 = (v, o) => le ? t.writeUInt16LE(v, o) : t.writeUInt16BE(v, o), u4 = (v, o) => le ? t.writeUInt32LE(v, o) : t.writeUInt32BE(v, o);
    t.write(le ? 'II' : 'MM', 0, 'latin1'); u2(42, 2); u4(8, 4); u2(1, 8); u2(0x8769, 10); u2(4, 12); u4(1, 14); u4(26, 18); u4(0, 22);
    u2(1, 26); u2(0x9003, 28); u2(2, 30); u4(20, 32); u4(44, 36); u4(0, 40); t.write('2026:12:20 08:15:00', 44, 'latin1');
    const d = Buffer.alloc(4); d.writeUInt16BE(0xffe1, 0); d.writeUInt16BE(2 + 6 + t.length, 2); const app0 = Buffer.from([0xff, 0xe0, 0, 4, 1, 1]);
    const b = Buffer.concat([Buffer.from([0xff, 0xd8]), app0, d, Buffer.from([0x45, 0x78, 0x69, 0x66, 0, 0]), t, Buffer.from([0xff, 0xda, 0, 2])]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  };
  assert.equal(Album.ngayChup(tao(true)), '2026-12-20'); assert.equal(Album.ngayChup(tao(false)), '2026-12-20');
  assert.equal(Album.ngayChup(new ArrayBuffer(3)), ''); assert.equal(Album.ngayChup(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]).buffer), '');
});
test('Album: ảnh vụ khác cùng lứa, mỗi vụ một tấm, gần ngày nhất đứng trước', () => {
  const vu = [{ id: 'a', ngayMeo: '2026-12-01' }, { id: 'b', ngayMeo: '2026-09-01' }, { id: 'c', ngayMeo: '2026-06-01' }], an = (id, vuId, ngay, loai = 'nu') => ({ id, vuId, ngay, loai, du: 'x' });
  const x = an('1', 'a', '2026-12-10'), ds = [x, an('2', 'b', '2026-09-13'), an('3', 'b', '2026-09-11'), an('4', 'c', '2026-06-10'), an('5', 'c', '2026-06-10', 'bup'), an('6', 'a', '2026-12-09')];
  assert.deepEqual(Album.vuKhac(x, ds, vu).map(y => y.anh.id), ['4', '3']);
});
test('Số phiên bản hiện trong Cài đặt phải trùng với bản trong sw.js', () => {
  const doc = t => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', t), 'utf8');
  const so = doc('sw.js').match(/nam-rom-v(\d+)/)[1]; assert.equal(doc('js/app.js').match(/PHIENBAN = \{ so: (\d+)/)?.[1], so);
});
