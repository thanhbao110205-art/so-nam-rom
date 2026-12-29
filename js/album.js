/* ALBUM ẢNH NHÀ MÌNH: xếp ảnh theo lứa nấm, tìm ảnh để so. Không đụng tới giao diện.
   k: mã lưu trong ô loai của ảnh, đừng đổi. mau: mã ảnh mẫu trong vung.js. tu, den: khoảng ngày sau xuống meo để đoán giùm */
'use strict';
const Album = (() => {
  const LUA = [
    { k: 'u', ten: 'Rơm, đống ủ', hinh: 'u', mau: [], khi: 'Chụp lúc đảo rơm và lúc ủ xong, để vụ sau so màu rơm.' },
    { k: 'nen', ten: 'Nền, chất dòng', hinh: 'dong', mau: [], khi: 'Chụp ngày xuống meo, lấy cả bề ngang dòng.' },
    { k: 'meo', ten: 'Meo, tơ trắng', hinh: 'meo', mau: ['meo', 'meoRom'], khi: 'Chụp lúc mở bịch meo và khi vạch rơm xem tơ, ngày 1–7.' },
    { k: 'nu', ten: 'Nụ, đinh ghim', hinh: 'nu', mau: ['nu', 'nuRom'], khi: 'Chụp khi thấy nụ, thường ngày 8–12.' },
    { k: 'bup', ten: 'Búp tròn', hinh: 'caynam', mau: ['bup', 'cho'], khi: 'Chụp rổ nấm mỗi lần hái.' },
    { k: 'nut', ten: 'Sắp nở, rách bao', hinh: 'rachbao', mau: ['trung', 'nut'], khi: 'Chụp khi rổ nấm có nhiều tai như vầy.' },
    { k: 'gia', ten: 'Nấm đã xòe', hinh: 'xoe', mau: ['gia'], khi: 'Chụp tai sót lại trên dòng.' },
    { k: 'benh', ten: 'Mốc, nấm lạ', hinh: 'mocxanh', mau: ['moc', 'muc', 'doc'], khi: 'Thấy lạ là chụp liền, ghi luôn dòng số mấy.' },
    { k: 'khac', ten: 'Khác', hinh: 'khac', mau: [], khi: '' },
  ];
  const lua = k => LUA.find(x => x.k === k) || null;
  /* Ảnh ghi từ bản cũ để loại ở đầu lời mô tả */
  const CU = [['Dòng nấm', 'nen'], ['Mốc, bệnh', 'benh'], ['Rơm, đống ủ', 'u'], ['Nhãn meo, vi sinh', 'meo'], ['Khác', 'khac']];
  const luaCua = x => lua(x.loai) || lua(CU.find(([t]) => x.ghiChu === t || String(x.ghiChu || '').startsWith(t + '. '))?.[1]);
  /* Đoán theo ngày. Chỉ để gợi ý, người dùng bấm mới tính */
  const goiY = n => n === null || n === undefined ? null : lua(n < 0 ? 'u' : n === 0 ? 'nen' : n <= 7 ? 'meo' : n <= 11 ? 'nu' : n <= 26 ? 'bup' : '');
  /* Đoán theo lời mô tả. Bệnh xét trước, vì "nụ bị mốc" là ảnh bệnh */
  const TU = [['benh', 'mốc|bệnh|nấm mực|nấm lạ|nấm dại|côn trùng|nhện|kiến|mạt|chết|thối'], ['nut', 'rách bao|nứt bao|sắp nở|sắp nứt'], ['gia', 'xòe|xoè|nấm dù|bung dù|nở'], ['nu', 'nụ|đinh ghim'], ['bup', 'búp'], ['meo', 'meo|tơ'], ['u', 'đống ủ|ủ rơm|đảo rơm|rơm ủ'], ['nen', 'chất dòng|mặt nền|rải vôi']]
    .map(([k, r]) => [k, new RegExp('(^|[^\\p{L}])(' + r + ')(?![\\p{L}])', 'iu')]);
  const doan = cau => TU.find(([, r]) => r.test(String(cau || '').normalize('NFC')))?.[0] || '';

  /* Ngày thứ mấy sau xuống meo */
  const ngayThu = (x, vu) => vu?.ngayMeo && x.ngay ? TienIch.soNgay(vu.ngayMeo, x.ngay) : null;
  const moiTruoc = (a, b) => b.ngay.localeCompare(a.ngay) || (b.capNhat || 0) - (a.capNhat || 0);
  const xep = ds => {
    const ra = { chua: [], nhom: LUA.map(l => ({ lua: l, anh: [] })) };
    for (const x of [...ds].sort(moiTruoc)) { const l = luaCua(x); (l ? ra.nhom.find(n => n.lua === l).anh : ra.chua).push(x); }
    return ra;
  };
  const theoNgay = ds => { const m = new Map(); for (const x of [...ds].sort(moiTruoc)) { const k = x.vuId + '|' + x.ngay; m.has(k) || m.set(k, []); m.get(k).push(x); } return [...m.values()]; };
  /* Ảnh cùng lứa ở vụ khác, gần ngày nhất đứng trước. Mỗi vụ một tấm */
  const vuKhac = (x, ds, dsVu) => {
    const l = luaCua(x), vu = id => dsVu.find(v => v.id === id), n = ngayThu(x, vu(x.vuId)); if (!l) return [];
    const co = ds.filter(y => y.vuId !== x.vuId && y.du && luaCua(y) === l && vu(y.vuId)).map(y => { const m = ngayThu(y, vu(y.vuId)); return { anh: y, vu: vu(y.vuId), ngay: m, lech: n === null || m === null ? 999 : Math.abs(m - n) }; }).sort((a, b) => a.lech - b.lech || moiTruoc(a.anh, b.anh));
    return co.filter((a, i) => co.findIndex(b => b.vu === a.vu) === i).slice(0, 3);
  };

  /* Đọc ngày chụp máy ghi sẵn trong tệp JPEG. Không có thì trả về rỗng */
  function ngayChup(buf) {
    try {
      const v = new DataView(buf); if (v.getUint16(0) !== 0xffd8) return '';
      let p = 2;
      while (p + 4 < v.byteLength) {
        const dau = v.getUint16(p), dai = v.getUint16(p + 2); if ((dau & 0xff00) !== 0xff00 || dau === 0xffda) return '';
        if (dau === 0xffe1 && v.getUint32(p + 4) === 0x45786966) {
          const g = p + 10, le = v.getUint16(g) === 0x4949, u2 = o => v.getUint16(g + o, le), u4 = o => v.getUint32(g + o, le);
          const tim = (o, the) => { for (let i = 0, n = u2(o); i < n; i++) { const e = o + 2 + i * 12; if (u2(e) === the) return u4(e + 8); } return 0; };
          const con = tim(u4(4), 0x8769), o = con && tim(con, 0x9003); if (!o) return '';
          let t = ''; for (let i = 0; i < 10; i++) t += String.fromCharCode(v.getUint8(g + o + i));
          const m = /^(20\d\d):(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])$/.exec(t); return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
        }
        p += 2 + dai;
      }
    } catch (e) { }
    return '';
  }
  return { LUA, lua, luaCua, goiY, doan, ngayThu, xep, theoNgay, vuKhac, ngayChup };
})();
if (typeof module !== 'undefined') { if (typeof TienIch === 'undefined') globalThis.TienIch = require('./tien-ich.js'); module.exports = Album; }
