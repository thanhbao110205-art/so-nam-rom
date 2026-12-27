/* LỜI NÓI: đổi câu nói tiếng Việt thành số liệu.
   Ví dụ "mô sáng ba mươi ba độ, chiều ba lăm, tưới hai thùng rưỡi, hái năm ký"
   thành { moSang: 33, moChieu: 35, tuoi: 2.5, hai: 5 } */
'use strict';
const LoiNoi = (() => {
  const DONVI = { 'không': 0, 'một': 1, 'mốt': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4, 'năm': 5, 'lăm': 5, 'nhăm': 5, 'sáu': 6, 'bảy': 7, 'bẩy': 7, 'tám': 8, 'chín': 9 };
  const laSo = w => w in DONVI || ['mười', 'mươi', 'trăm', 'hăm', 'rưỡi', 'phẩy', 'chấm', 'linh', 'lẻ'].includes(w);

  /* Đổi một chuỗi chữ số liền nhau, ví dụ ['ba','mươi','ba'] thành 33 */
  function docCum(ws) {
    let le = null;
    const p = ws.findIndex(w => w === 'phẩy' || w === 'chấm');
    if (p > 0 && p < ws.length - 1) { le = ws.slice(p + 1); ws = ws.slice(0, p); }
    let ruoi = false;
    if (ws[ws.length - 1] === 'rưỡi') { ruoi = true; ws = ws.slice(0, -1); }
    let tong = 0, i = 0;
    const it = ws.indexOf('trăm');
    if (it > 0) { tong += DONVI[ws[it - 1]] * 100; i = it + 1; if (ruoi && i >= ws.length) { return tong + 50; } }
    let r = ws.slice(i).filter(w => w !== 'linh' && w !== 'lẻ');
    if (r.length) {
      if (r[0] === 'hăm') tong += 20 + (r[1] in DONVI ? DONVI[r[1]] : 0);
      else if (r[0] === 'mười') tong += 10 + (r[1] in DONVI ? DONVI[r[1]] : 0);
      else if (r[1] === 'mươi') tong += DONVI[r[0]] * 10 + (r[2] in DONVI ? DONVI[r[2]] : 0);
      else if (r.length >= 2 && r[0] in DONVI && r[1] in DONVI) tong += DONVI[r[0]] * 10 + DONVI[r[1]]; // "ba lăm" là 35
      else if (r[0] in DONVI) tong += DONVI[r[0]];
    }
    if (ruoi) tong += 0.5;
    if (le) { const s = le.map(w => DONVI[w]).filter(x => x !== undefined).join(''); if (s) tong = Number(tong + '.' + s); }
    return tong;
  }

  /* Thay mọi cụm chữ số bằng chữ số thường */
  function doiSo(cau) {
    const ws = cau.normalize('NFC').toLowerCase().replace(/\b(\d{1,3})\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2').replace(/[,;!?]/g, ' , ').replace(/\.(?!\d)/g, ' , ').split(/\s+/).filter(Boolean);
    const ra = []; let cum = [];
    const xa = () => {
      if (!cum.length) return;
      // "không" đứng một mình thường là "không tưới", "không mưa": giữ nguyên chữ
      if (cum.length === 1 && cum[0] === 'không') ra.push('không');
      else if (cum.every(w => ['linh', 'lẻ', 'phẩy', 'chấm', 'trăm', 'mươi'].includes(w))) ra.push(...cum);
      else if (cum[0] === 'rưỡi' && cum.length === 1) {
        // "2 thùng rưỡi": cộng nửa vào số đứng trước đơn vị
        for (let k = ra.length - 1; k >= 0 && k >= ra.length - 3; k--) if (/^\d+(\.\d+)?$/.test(ra[k])) { ra[k] = String(Number(ra[k]) + 0.5); break; }
      } else ra.push(String(docCum(cum)));
      cum = [];
    };
    for (const w of ws) { if (laSo(w)) cum.push(w); else { xa(); ra.push(w); } }
    xa();
    return ra.join(' ');
  }

  /* Bỏ những số không phải số đo: "dòng 3", "đợt 1", "2 lần", "10 giờ", "3 người", "500 nghìn".
     Nếu để lại, câu "hái dòng 3 được 5 ký" sẽ bị hiểu thành hái 3 ký. Tạ thì đổi ra ký. */
  const boSoPhu = s => s
    .replace(/ (\d+(?:\.\d+)?) tạ(?: (\d+(?:\.\d+)?)(?= (?:ký|kí|kg|cân)\s))?(?=\s)/g, (_, ta, le) => ' ' + (Number(ta) * 100 + Number(le || 0)))
    .replace(/ \d+(?:\.\d+)? (dòng|luống|lần|đợt|lứa|người|công|giờ|tiếng|phút|ngày|bữa|buổi|nghìn|ngàn|triệu|đồng)(?=\s)| (dòng|luống|lần|đợt|lứa|ngày|tháng|lô)(?: số| thứ)? \d+(?:\.\d+)?(?=\s)/g, (_, a, b) => ' ' + (a || b));

  const SO = '(\\d+(?:\\.\\d+)?)';
  /* Tìm số đứng sau một từ khóa, nhưng không nhảy qua từ khóa khác.
     Từ khóa phải đứng riêng một tiếng, để "thuê", "thuốc" không bị hiểu là "thu" */
  function sau(s, khoa, chan, xa = 24) {
    const re = new RegExp('\\s(?:' + khoa + ')(?=[\\s\\d:])([^0-9,]{0,' + xa + '})' + SO, 'g');
    let m;
    while ((m = re.exec(s))) if (!chan.test(m[1])) return Number(m[2]);
    return null;
  }

  function doc(cau, gio = new Date().getHours()) {
    const s = boSoPhu(' ' + doiSo(cau) + ' ');
    const kq = {};
    const nhiet = n => n !== null && n >= 10 && n <= 80;
    const chanNhiet = /tưới|hái|mưa|chiều|bán/;
    let v = sau(s, 'sáng', chanNhiet); if (nhiet(v)) kq.moSang = v;
    v = sau(s, 'chiều', /tưới|hái|mưa|sáng|bán/); if (nhiet(v)) kq.moChieu = v;
    if (kq.moSang === undefined && kq.moChieu === undefined) {
      v = sau(s, 'mô|nhiệt độ|nóng', chanNhiet);
      if (nhiet(v)) kq[gio < 12 ? 'moSang' : 'moChieu'] = v;
    }
    if (/không (có )?tưới|chưa tưới|khỏi tưới/.test(s)) kq.tuoi = 0;
    else { v = sau(s, 'tưới', /hái|mưa|độ|mô/); if (v !== null && v <= 500) kq.tuoi = v; }
    if (/không (có )?mưa|hổng mưa|chưa mưa/.test(s)) kq.mua = 'không';
    else {
      const m = s.match(/mưa[^0-9,]{0,12}?(nhỏ|nhẹ|lâm râm|ít|vừa|lớn|to|nhiều|nặng)(?=\s)/);
      v = sau(s, 'mưa', /tưới|hái|độ|mô/);
      if (m) kq.mua = /nhỏ|nhẹ|râm|ít/.test(m[1]) ? 'nhỏ' : m[1] === 'vừa' ? 'vừa' : 'lớn';
      else if (v !== null && v <= 500) kq.mua = v === 0 ? 'không' : v < 5 ? 'nhỏ' : v < 20 ? 'vừa' : 'lớn'; // số mm
    }
    v = sau(s, 'hái|cắt|thu', /tưới|mưa|độ|mô|lần/); if (v !== null && v <= 3000) kq.hai = v;
    const a = s.match(/(?:ẩm|mô|bóp|dòng)[^0-9,]{0,20}?(khô|vừa|ướt)(?=\s)/);
    if (a) kq.am = a[1];
    return kq;
  }
  return { doc, doiSo };
})();
if (typeof module !== 'undefined') module.exports = LoiNoi;
