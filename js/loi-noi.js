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

  /* "mười hai ba" là 12 rồi 3, "ba mươi ba năm" là 33 rồi 5. Sau chữ "dòng" thì "ba năm" là dòng 3 rồi số 5 */
  function tachCum(ws, sauDong) {
    if (ws.some(w => ['trăm', 'phẩy', 'chấm', 'linh', 'lẻ'].includes(w))) return [ws];
    const ra = []; let i = 0; const so = w => w in DONVI && w !== 'không';
    while (i < ws.length) {
      let n = 1;
      if (ws[i] === 'mười' || ws[i] === 'hăm') n = so(ws[i + 1]) ? 2 : 1;
      else if (ws[i + 1] === 'mươi') n = so(ws[i + 2]) ? 3 : 2;
      else if (ws[i] in DONVI && ws[i + 1] in DONVI && (!sauDong || i > 0 || ['lăm', 'mốt', 'nhăm'].includes(ws[i + 1]))) n = 2;
      if (ws[i + n] === 'rưỡi') n++;
      ra.push(ws.slice(i, i + n)); i += n;
    }
    return ra;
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
      } else ra.push(...tachCum(cum, /^(?:dòng|luống|số|thứ|hàng)$/.test(ra.at(-1) || '')).map(c => String(docCum(c))));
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

  /* Nhiệt độ của đống ủ và của trời không phải nhiệt độ mô */
  const boNhietKhac = s => s
    .replace(/ (?:đống ủ|đống rơm|rơm ủ|ủ rơm)(?: (?:nóng|nhiệt|độ|đo|được|là|lên|tới|khoảng|giữa|ở))* \d+(?:\.\d+)?(?: độ)?(?=\s)/g, ' ')
    .replace(/ (?:ngoài trời|trời)(?: (?:nóng|nắng|lạnh|mát|tới|khoảng|là))* \d+(?:\.\d+)? độ(?=\s)/g, ' ');

  function doc(cau, gio = new Date().getHours()) {
    const s = boSoPhu(boNhietKhac(' ' + doiSo(cau) + ' '));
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
    /* Máy nghe sót từ khóa ("tới 2 thùng", "được 5 ký") thì đoán theo đơn vị đứng sau số */
    const donVi = (dv, cam) => { const m = s.match(new RegExp(' ' + SO + ' (?:' + dv + ')(?=\\s)')); return m && !cam.test(s) ? Number(m[1]) : null; };
    if (kq.moSang === undefined && kq.moChieu === undefined) { v = donVi('độ(?! ẩm)', /ủ|trời|đêm/); if (v !== null && v >= 20 && v <= 60) kq[gio < 12 ? 'moSang' : 'moChieu'] = v; }
    if (kq.tuoi === undefined) { v = donVi('thùng', /mua|thuốc|phân|vôi/); if (v !== null) kq.tuoi = v; }
    if (kq.hai === undefined) { v = donVi('ký|kí|kỹ|ki|kg|cân|kilô', /mua|bán|vôi|phân|cám|urê|rơm|thuốc|không hái|chưa hái/); if (v !== null && v <= 3000) kq.hai = v; }
    /* Bệnh, sâu. "Không thấy mốc" thì thôi */
    const la = [['Mốc xanh', 'mốc xanh'], ['Mốc đen', 'mốc đen'], ['Nấm mực', 'nấm mực|nấm gió'], ['Nấm con chết', '(?:nấm con|nụ)[^,]{0,14}chết|chết (?:nấm con|nụ)'], ['Nhện, côn trùng', 'nhện|côn trùng|ruồi|con mạt']]
      .find(([, t]) => new RegExp(t).test(s) && !new RegExp('(?:không|hổng|chưa|hết)(?: (?:có|thấy|còn|bị))? (?:' + t + ')').test(s));
    if (la) kq.laThuong = la[0];
    return kq;
  }

  /* NÓI NHIỀU DÒNG MỘT LẦN: "dòng 3 mô 41, dòng 5 hái 7 ký, mấy dòng còn lại 33"
     trả về { hom: 0, muc: [{ dong: '3', moSang: 41 }, { dong: '5', hai: 7 }, { dong: '', moSang: 33 }] }.
     dong rỗng nghĩa là ghi chung cho cả nền. hom là -1 khi nói về hôm qua. */
  const DONG_TU = '(?:hái|cắt|thu hoạch|thu|tưới|mô|đo|nhiệt độ|sáng|chiều|nụ|nấm con)', DEM = '(?: (?:ở|của|được|tại|cho|là|buổi|nay|sáng|chiều|thêm|rồi|nấm|nhiệt|độ))*';
  function docNhieu(cau, gio = new Date().getHours()) {
    let s = ' ' + doiSo(cau) + ' ';
    const hom = /hôm qua|bữa qua|bữa hôm qua/.test(s) && !/hôm nay|bữa nay|sáng nay|chiều nay/.test(s) ? -1 : 0;
    s = s.replace(/ (?:hôm|bữa) qua(?=\s)/g, ' ').replace(/ (?:luống|hàng|rò) (?=(?:số |thứ )?\d)/g, ' dòng ').replace(/ dòng (?:số|thứ) (?=\d)/g, ' dòng ');
    const day = (a, b) => { a = +a; b = +b; return b >= a && b - a <= 100 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a, b]; };
    s = s.replace(/ (?:từ )?dòng (\d+) (?:cho )?(?:đến|tới) (?:dòng )?(\d+)(?=\s)/g, (_, a, b) => ' @' + day(a, b).join('|') + '@')
      .replace(new RegExp(' dòng (\\d+)((?: (?:,|và|với) (?:dòng )?\\d+)+)(?=(?: ,)?(?: (?:đều|cùng|thì|là|bị|có|cũng))* (?:' + DONG_TU + '|khô|vừa|ướt|nóng|thấy|mỗi|không) )', 'g'), (_, a, b) => ' @' + [a, ...b.match(/\d+/g)].join('|') + '@')
      .replace(/ dòng (\d+)(?=\s)/g, ' @$1@')
      .replace(/ (?:(?:các|mấy|những) )?dòng (?:còn lại|khác|kia)(?=\s)| (?:hết )?cả nền(?=\s)| tất cả(?: các| mấy)? dòng(?=\s)/g, ' @@');
    const manh = s.split('@'), doan = [{ dong: [''], chu: manh[0] }];
    for (let i = 1; i < manh.length; i += 2) doan.push({ dong: manh[i].split('|'), chu: manh[i + 1] || ' ' });
    const rong = t => !/\d|khô|vừa|ướt|mốc|không|chưa|nhện|côn trùng|chết|mưa|nấm/.test(t);
    for (let i = 1; i < doan.length; i++) {
      const tr = doan[i - 1], nay = doan[i], dauCau = i === 1;
      // "thấy mốc xanh ở dòng 3", "tưới 2 thùng cho dòng 3": lời kể đứng trước tên dòng
      const veCau = tr.chu.match(/(^|,)([^,]*) (?:ở|tại|trên|của|cho)(?: chỗ)? $/);
      if (veCau && rong(nay.chu.split(',')[0]) && !rong(veCau[2])) { 
        // chỉ mang theo việc cuối: "mô 35 tưới 3 thùng cho dòng 4" thì mô 35 vẫn của dòng trước
        const c = veCau[2].match(/^(.*\d.*?) ((?:hái|cắt|thu|tưới|thấy|bóp) .*)$/), viec = c ? c[2] : veCau[2];
        nay.chu = ' ' + viec + ' ' + nay.chu; tr.chu = tr.chu.slice(0, veCau.index) + veCau[1] + (c ? c[1] : '') + ' '; continue;
      }
      // "hái dòng 3 được 5 ký": động từ đứng trước tên dòng
      const m = tr.chu.match(new RegExp(' ((?:không |chưa )?)(' + DONG_TU + DEM + ') $'));
      if (m && (!m[1] || dauCau) && !new RegExp(' ' + m[2].trim().split(' ')[0] + ' ').test(nay.chu)) { nay.chu = ' ' + m[1] + m[2] + ' ' + nay.chu; tr.chu = tr.chu.slice(0, m.index) + ' '; }
    }
    // "dòng 3 dòng 4 mô 33": tên dòng đứng không thì gộp vào dòng kế
    for (let i = 1; i < doan.length - 1; i++) if (doan[i].dong[0] !== '' && !/[a-zà-ỹ\d]/.test(doan[i].chu.replace(/ (?:và|với|rồi|là) /g, ' '))) { doan[i + 1].dong = [...doan[i].dong, ...doan[i + 1].dong]; doan[i].dong = []; }
    const gop = new Map(); let truoc = '';
    const TU = { moSang: 'sáng', moChieu: 'chiều', hai: 'hái', tuoi: 'tưới' };
    for (const { dong, chu } of doan) {
      const buoi = chu.match(/ (sáng|chiều)(?= )/g)?.at(-1); // "sáng nay mô 33, dòng 3 mô 41": dòng 3 cũng là đo buổi sáng
      let k = doc(chu, gio);
      // "dòng 3 mô 41, dòng 4 40": dòng sau chỉ nói số thì hiểu như dòng trước
      if (!Object.keys(k).length && truoc && /^[^\d]*\d+(?:\.\d+)?[^\d]*$/.test(chu)) k = doc(truoc + ' ' + chu, gio);
      // "dòng 1 33": tên dòng rồi một số trơn cỡ nhiệt độ mô thì hiểu là nhiệt độ
      else if (!Object.keys(k).length && dong[0] && /^[^\d]*(\d+)(?:\.\d+)?[^\d]*$/.test(chu) && +chu.match(/\d+/)[0] >= 25 && +chu.match(/\d+/)[0] <= 50) k = doc((gio < 12 ? 'sáng ' : 'chiều ') + chu, gio);
      if (buoi) gio = buoi === ' sáng' ? 8 : 16;
      const so = Object.keys(k).filter(x => TU[x]); if (so.length) truoc = TU[so.at(-1)];
      for (const t of dong) { const c = gop.get(t) || {}; gop.set(t, { ...c, ...k, ...(c.hai !== undefined && k.hai !== undefined ? { hai: c.hai + k.hai } : {}) }); }
    }
    return { hom, muc: [...gop].filter(([, k]) => Object.keys(k).length).map(([dong, k]) => ({ dong, ...k })) };
  }

  /* Vài máy Android gửi lặp: "mô", "mô sáng", "mô sáng 33". Chỉ giữ câu đầy đủ nhất */
  function gopNghe(ds) {
    const ra = [], gon = x => x.trim().toLowerCase();
    for (const x of ds) {
      const t = x.trim(); if (!t) continue;
      const c = ra.at(-1);
      if (c !== undefined && gon(t).startsWith(gon(c))) ra[ra.length - 1] = t; else if (c === undefined || !gon(c).endsWith(gon(t)) || gon(t).length < 6) ra.push(t);
    }
    return ra.join(' ');
  }
  return { doc, docNhieu, gopNghe, doiSo };
})();
if (typeof module !== 'undefined') module.exports = LoiNoi;
