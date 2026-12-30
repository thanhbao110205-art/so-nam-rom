/* KIỂM TRA cách nói số và cách nói miền Tây, đi đủ các bước như khi nói thật.
   Chạy: node --test kiem-tra/cach-noi.test.js. Nghe cha mẹ nói câu nào máy hiểu sai thì thêm một dòng vào đây */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const TuMienNam = require('../js/tu-mien-nam.js'), LoiNoi = require('../js/loi-noi.js');
const doc = (cau, gio = 9) => LoiNoi.docHet(TuMienNam.sua(cau), '2026-12-30', gio);
const nen = (cau, mong) => test('Nói: ' + cau, () => assert.deepEqual(doc(cau).muc, Object.keys(mong).length ? [{ dong: '', ...mong }] : []));
const dong = (cau, ds) => test('Nói: ' + cau, () => assert.deepEqual(doc(cau).muc, ds));

// chục, trăm, tạ, rưỡi, nửa
for (const [c, n] of [['hái được chục ký', 10], ['hái hai chục ký', 20], ['hái năm chục ký', 50], ['hái 2 chục ký', 20], ['hái chục rưỡi ký', 15], ['hái hai chục rưỡi ký', 25], ['hái trăm hai ký', 120], ['hái một trăm hai ký', 120], ['hái một trăm lẻ hai ký', 102], ['hái một trăm hai lăm ký', 125], ['hái trăm rưỡi ký', 150], ['hái trăm ký', 100],
  ['hái tạ rưỡi', 150], ['hái tạ hai', 120], ['hái một tạ hai', 120], ['hái 1 tạ 20 ký', 120], ['hái nửa tạ', 50], ['hái nửa ký', 0.5], ['hái ký rưỡi', 1.5], ['hái ba ký rưỡi', 3.5], ['hái 2 ký 3', 2.3], ['hái ba ký hai', 3.2], ['hái 2 ký 3 lạng', 2.3], ['hái một trăm lẻ năm ký', 105]]) nen(c, { hai: n });
// nhiều lần hái trong một câu thì cộng lại; giá và bán thì không
for (const [c, n] of [['sáng hái 5 ký chiều hái 7 ký', 12], ['sáng hái 5 ký, chiều hái 7 ký', 12], ['hái 5 ký búp 3 ký dù', 8], ['hái 5 ký với 7 ký tổng cộng 12 ký', 12], ['hái 5 ký à lộn 6 ký', 6], ['hái 20 ký bán 15 ký', 20]]) nen(c, { hai: n });
nen('hái 20 ký bán 65 ngàn một ký', { hai: 20, gia: 65000 });
nen('hái năm nay ít', {}); nen('hái hai bên mép dòng', {});
// nhiệt độ và buổi
nen('mô sáng băm ba độ', { moSang: 33 }); nen('mô băm lăm', { moSang: 35 }); nen('mô hăm chín độ', { moSang: 29 });
nen('sớm mai mô 33 xế chiều 35', { moSang: 33, moChieu: 35 }); nen('sớm mơi mô 33', { moSang: 33 }); nen('mô trưa 38', { moChieu: 38 }); nen('xế mô 36', { moChieu: 36 }); nen('tối mô 31', { moChieu: 31 }); nen('mô trưa 38 chiều 36', { moChieu: 36 });
// tưới
nen('hem tưới', { tuoi: 0 }); nen('hổng có tưới', { tuoi: 0 }); nen('tưới nửa thùng', { tuoi: 0.5 }); nen('tưới thùng rưỡi', { tuoi: 1.5 }); nen('xịt hai bình', { tuoi: 2 }); nen('phun 3 thùng', { tuoi: 3 });
nen('tưới đôi nước', { tuoi: 2 }); nen('tưới hai đôi nước', { tuoi: 4 }); nen('tưới 20 lít', {}); nen('phun thuốc 2 bình', {});
// mưa
for (const c of ['mưa lất phất', 'mưa lắc rắc', 'mưa phùn', 'mưa sơ sơ', 'mưa chút xíu', 'mưa rỉ rả', 'mưa lâm râm']) nen(c, { mua: 'nhỏ' });
for (const c of ['mưa bự', 'mưa quá trời', 'mưa dữ lắm', 'mưa tầm tã', 'mưa như trút', 'mưa xối xả']) nen(c, { mua: 'lớn' });
nen('hem mưa', { mua: 'không' });
// rơm
for (const c of ['rơm khô queo', 'rơm khô rang', 'rơm hơi khô', 'bóp rơm thấy khô', 'rơm ráo quảnh']) nen(c, { am: 'khô' });
for (const c of ['rơm ướt nhẹp', 'rơm ướt mem', 'rơm sũng nước', 'bóp nắm rơm nước chảy thành dòng']) nen(c, { am: 'ướt' });
nen('rơm vừa tay', { am: 'vừa' }); nen('bóp rơm rịn nước', { am: 'vừa' }); nen('rơm chưa khô', {}); nen('rơm không ướt', {}); nen('chở rơm khô về', {}); nen('vừa hái xong', {});
dong('dòng 3 khô queo, dòng 5 ướt nhẹp', [{ dong: '3', am: 'khô' }, { dong: '5', am: 'ướt' }]);
// thấy lạ
for (const c of ['có mạt', 'bị kiến', 'bị mối ăn', 'có dòi', 'thấy cuốn chiếu']) nen(c, { laThuong: 'Nhện, côn trùng' });
for (const c of ['nấm chết non', 'nụ bị teo', 'rụng đinh']) nen(c, { laThuong: 'Nấm con chết' });
nen('không thấy kiến', {}); nen('mở cửa mới ăn cơm', {});
// dòng
dong('dòng đầu mô 33', [{ dong: '1', moSang: 33 }]); dong('dòng 3 hái hai chục ký dòng 4 chục rưỡi ký', [{ dong: '3', hai: 20 }, { dong: '4', hai: 15 }]);
// tiền
test('Nói: mua trăm rưỡi cuộn rơm giá ba hai ngàn', () => { const [v] = doc('mua trăm rưỡi cuộn rơm giá ba hai ngàn').viec; assert.deepEqual([v.loai, v.soCuon, v.gia], ['rom', 150, 32000]); });
for (const [c, t] of [['mua meo nửa triệu', 500000], ['trả tiền công 3 trăm ngàn', 300000], ['trả tiền công ba trăm ngàn', 300000], ['mua meo triệu rưỡi', 1500000], ['mua vôi trăm ngàn', 100000]]) test('Nói: ' + c, () => assert.equal(doc(c).viec[0]?.tien, t));
nen('độ ẩm bảy lăm phần trăm', { amSang: 75 }); nen('ẩm sáng 80 phần trăm chiều 65 phần trăm', { amSang: 80, amChieu: 65 });
// chỉ cộng nấm hái, không cộng phân, vôi hay số của hôm qua
nen('bón 2 ký phân, hái 10 ký', { hai: 10 }); nen('mua 5 ký vôi hái 3 ký', { hai: 3 }); nen('hôm qua hái 5 ký hôm nay hái 7 ký', { hai: 7 }); nen('hôm nay hái 7 ký hôm qua hái 5 ký', { hai: 7 });
nen('sáng tưới 2 thùng chiều tưới 3 thùng', { tuoi: 5 }); nen('tưới 2 thùng mỗi dòng', { tuoi: 2 });
// tên dòng nói sau cùng
dong('bị mốc xanh dòng 5', [{ dong: '5', laThuong: 'Mốc xanh' }]); dong('hái 5 ký dòng 2', [{ dong: '2', hai: 5 }]); dong('hái 5 ký dòng 2 hái 3 ký dòng 3', [{ dong: '2', hai: 5 }, { dong: '3', hai: 3 }]);
dong('sáng nay mô 33, dòng 3 mô 41', [{ dong: '', moSang: 33 }, { dong: '3', moSang: 41 }]);
// đem cho không phải hái thêm
nen('hái 5 ký cho bà ngoại 1 ký', { hai: 5 }); nen('hái 5 ký để nhà ăn 1 ký', { hai: 5 });
// kể cả hôm qua lẫn hôm nay: số đo ghi vào hôm nay, mốc của vụ vẫn đúng ngày của nó
const ngay = (cau, n) => test('Ngày của câu: ' + cau, () => assert.equal(doc(cau).ngay, n));
ngay('hôm qua mưa lớn hôm nay hái 5 ký', '2026-12-30'); ngay('hôm nay hái 7 ký hôm qua hái 5 ký', '2026-12-30'); ngay('hôm qua hái 5 ký', '2026-12-29'); ngay('hôm kia hái 5 ký', '2026-12-28');
nen('hôm qua mưa lớn hôm nay hái 5 ký', { hai: 5 });
test('Nói: hôm qua xuống meo hôm nay tưới 2 thùng', () => { const k = doc('hôm qua xuống meo hôm nay tưới 2 thùng'); assert.equal(k.viec[0].k, 'ngayMeo'); assert.equal(k.viec[0].ngay, '2026-12-29'); assert.deepEqual(k.muc, [{ dong: '', tuoi: 2 }]); assert.equal(k.ngay, '2026-12-30'); });
nen('hôm kia hái 9 ký hôm nay hái 5 ký', { hai: 5 });
