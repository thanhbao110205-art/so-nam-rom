/* LỜI NÓI: đổi câu nói tiếng Việt thành số liệu.
   Ví dụ "mô sáng ba mươi ba độ, chiều ba lăm, tưới hai thùng rưỡi, hái năm ký"
   thành { moSang: 33, moChieu: 35, tuoi: 2.5, hai: 5 } */
'use strict';
const LoiNoi = (() => {
  const DONVI = { 'không': 0, 'một': 1, 'mốt': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4, 'năm': 5, 'lăm': 5, 'nhăm': 5, 'sáu': 6, 'bảy': 7, 'bẩy': 7, 'tám': 8, 'chín': 9 };
  const laSo = w => w in DONVI || ['mười', 'mươi', 'trăm', 'hăm', 'băm', 'rưỡi', 'phẩy', 'chấm', 'linh', 'lẻ'].includes(w);

  /* Đổi một chuỗi chữ số liền nhau, ví dụ ['ba','mươi','ba'] thành 33 */
  function docCum(ws) {
    let le = null;
    const p = ws.findIndex(w => w === 'phẩy' || w === 'chấm');
    if (p > 0 && p < ws.length - 1) { le = ws.slice(p + 1); ws = ws.slice(0, p); }
    let ruoi = false;
    if (ws[ws.length - 1] === 'rưỡi') { ruoi = true; ws = ws.slice(0, -1); }
    let tong = 0, i = 0;
    const it = ws.indexOf('trăm');
    if (it >= 0) { tong += (it ? DONVI[ws[it - 1]] : 1) * 100; i = it + 1; if (ruoi && i >= ws.length) { return tong + 50; } } // "trăm rưỡi" là 150
    let r = ws.slice(i).filter(w => w !== 'linh' && w !== 'lẻ');
    if (it >= 0 && r.length === 1 && r[0] in DONVI && ws.length - i === 1) return tong + DONVI[r[0]] * 10; // "trăm hai" là 120, "trăm lẻ hai" mới là 102
    if (r.length) {
      if (r[0] === 'hăm') tong += 20 + (r[1] in DONVI ? DONVI[r[1]] : 0);
      else if (r[0] === 'băm') tong += 30 + (r[1] in DONVI ? DONVI[r[1]] : 0);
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
      if (['mười', 'hăm', 'băm'].includes(ws[i])) n = so(ws[i + 1]) ? 2 : 1;
      else if (ws[i + 1] === 'mươi') n = so(ws[i + 2]) ? 3 : 2;
      else if (ws[i] in DONVI && ws[i + 1] in DONVI && (!sauDong || i > 0 || ['lăm', 'mốt', 'nhăm'].includes(ws[i + 1]))) n = 2;
      if (ws[i + n] === 'rưỡi') n++;
      ra.push(ws.slice(i, i + n)); i += n;
    }
    return ra;
  }

  /* Cách nói số ở chợ, đổi trước khi đọc: "hai chục rưỡi" 25, "chục ký" 10, "nửa ký" 0.5, "3 trăm" 300 */
  const DV = 'ký|kí|kg|cân|thùng|xô|bình|gánh|đôi|triệu|tạ|cuộn|bịch|bao';
  function soCho(s) {
    const n = x => x in DONVI ? DONVI[x] : +x, MOT = '\\d+|một|hai|ba|bốn|tư|năm|sáu|bảy|bẩy|tám|chín';
    return s.replace(new RegExp(`(^|\\s)((?:dòng|luống|hàng|số) (?:${MOT}) )?(?:(${MOT}|mấy|vài) )?chục(?: (rưỡi|mốt|hai|ba|bốn|tư|lăm|sáu|bảy|tám|chín)(?=\\s|$))?(?=\\s|$|[,.])`, 'g'), (ca, a, d, b, c) => b === 'mấy' || b === 'vài' ? ca : a + (d || '') + ((b ? n(b) : 1) * 10 + (c ? c === 'rưỡi' ? 5 : n(c) : 0)))
      .replace(/(^|\s)(\d+) trăm(?: (rưỡi)(?=\s|$))?(?=\s|$|[,.])/g, (_, a, b, c) => a + (+b * 100 + (c ? 50 : 0)))
      .replace(new RegExp(`(^|\\s)nửa (?=(?:${DV})(?:\\s|$|[,.]))`, 'g'), '$10.5 ')
      .replace(/(^|\s)năm (?=(?:nay|ngoái|trước|sau|kia|rồi)(?:\s|$|[,.]))/g, '$1mùa ').replace(/(^|\s)hai (?=(?:bên|mép|đầu|phía)(?:\s|$|[,.]))/g, '$1cả ');
  }

  /* Thay mọi cụm chữ số bằng chữ số thường */
  function doiSo(cau) {
    const ws = soCho(cau.normalize('NFC').toLowerCase()).replace(/(\d+) (?:phẩy|chấm) (\d+|một|hai|ba|bốn|tư|năm|lăm|sáu|bảy|tám|chín)(?=\s|$|[,.])/g, (_, a, b) => a + '.' + (DONVI[b] ?? b)).replace(/\b(\d{1,3})\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2').replace(/%/g, ' phần trăm ').replace(/[,;!?]/g, ' , ').replace(/\.(?!\d)/g, ' , ').split(/\s+/).filter(Boolean);
    const ra = []; let cum = [];
    const xa = ke => {
      if (!cum.length) return;
      if (cum[0] === 'trăm' && ra.at(-1) === 'phần') { ra.push(cum.shift()); if (!cum.length) return; } // "75 phần trăm"
      if (cum.length === 1 && cum[0] === 'trăm' && /^(?:ngàn|nghìn|ký|kí|kg|cuộn)$/.test(ke || '')) { ra.push('100'); cum = []; return; }
      // "không" đứng một mình thường là "không tưới", "không mưa": giữ nguyên chữ
      if (cum.length === 1 && cum[0] === 'không') ra.push('không');
      else if (cum.every(w => ['linh', 'lẻ', 'phẩy', 'chấm', 'trăm', 'mươi'].includes(w))) ra.push(...cum);
      else if (cum[0] === 'rưỡi' && cum.length === 1) {
        // "ký rưỡi" không có số đứng trước là 1 ký rưỡi. "2 thùng rưỡi" thì cộng nửa vào số đứng trước đơn vị
        if (new RegExp(`^(?:${DV})$`).test(ra.at(-1) || '') && !/^\d+(\.\d+)?$/.test(ra.at(-2) || '')) ra.splice(-1, 0, '1.5');
        else for (let k = ra.length - 1; k >= 0 && k >= ra.length - 3; k--) if (/^\d+(\.\d+)?$/.test(ra[k])) { ra[k] = String(Number(ra[k]) + 0.5); break; }
      } else ra.push(...tachCum(cum, /^(?:dòng|luống|số|thứ|hàng)$/.test(ra.at(-1) || '')).map(c => String(docCum(c))));
      cum = [];
    };
    for (const w of ws) { if (laSo(w)) cum.push(w); else { xa(w); ra.push(w); } }
    xa();
    return ra.join(' ');
  }

  /* Bỏ những số không phải số đo: "dòng 3", "đợt 1", "2 lần", "10 giờ", "3 người", "500 nghìn".
     Nếu để lại, câu "hái dòng 3 được 5 ký" sẽ bị hiểu thành hái 3 ký. Tạ thì đổi ra ký. */
  const boSoPhu = s => s
    .replace(/( [^\s\d]\S*) tạ(?= )/g, '$1 1 tạ').replace(/ (\d+(?:\.\d+)?) tạ (\d{1,2})(?= (?:,|búp|dù|rồi|nữa|nấm|$)| $)/g, (_, ta, le) => ' ' + (+ta * 100 + (le.length === 1 ? +le * 10 : +le)) + ' ký') // "tạ hai" là 120 ký
    .replace(/ (\d+) (ký|kí|kg|cân) ([1-9])(?: lạng| lượng)?(?= (?:,|búp|dù|rồi|nữa|nấm|tưới|mô|sáng|chiều|$)| $)/g, ' $1.$3 $2') // "2 ký 3" là 2,3 ký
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

  /* SỐ ĐO NGOÀI TRỜI, NƯỚC, ĐỐNG Ủ: đọc riêng rồi bỏ khỏi câu, để không lẫn với nhiệt độ mô.
     Trả về [phần câu còn lại, các số đọc được] */
  const DEMDO = '(?:nóng|nắng|lạnh|mát|nhiệt|độ|đo|được|là|lên|tới|còn|khoảng|giữa|ở|có|của|hôm|bữa|nay|buổi|sáng|chiều|trưa|không|khí|ngoài|trời|nước|tưới|kênh|sông|rơm|đống)';
  function doNgoai(s, gio) {
    const k = {}, buoi = t => { const m = t.match(/ (sáng|chiều|trưa)(?= )/g); return m ? (m.at(-1) === ' sáng' ? 'Sang' : 'Chieu') : gio < 12 ? 'Sang' : 'Chieu'; };
    const lay = (re, f) => { s = s.replace(re, (...a) => f(...a) === false ? a[0] : ' '); };
    lay(new RegExp(` (?:p ?h|ph)((?: ${DEMDO})*) (\\d+(?:\\.\\d+)?)(?=\\s)`, 'g'), (_, t, n) => { n = +n; if (n < 2 || n > 12) return false; k[/rơm|đống/.test(t) ? 'phRom' : 'phNuoc'] = n; });
    lay(new RegExp(` (?:độ mặn|nước mặn|mặn)((?: ${DEMDO})*) (\\d+(?:\\.\\d+)?)(?: phần (?:ngàn|nghìn|nghin)| gam| chấm)?(?=\\s)`, 'g'), (_, t, n) => { if (+n > 40) return false; k.manNuoc = +n; });
    lay(new RegExp(` (?:đống ủ|đống rơm|rơm ủ|ủ rơm|ủ)((?: ${DEMDO})*) (\\d+(?:\\.\\d+)?)( độ(?! ẩm))?(?=\\s)`, 'g'), (_, t, n, dv) => { n = +n; if (!(dv || /nhiệt|nóng/.test(t)) || n < 25 || n > 90) return false; k.nhietU = n; });
    lay(new RegExp(` (?:nhiệt độ |nhiệt kế )?(?:ngoài trời|bên ngoài|ở ngoài|không khí|môi trường|ngoài|trời)((?: ${DEMDO})*) (\\d+(?:\\.\\d+)?)( độ(?! ẩm))?(?: ,)?(?:(?: ngoài trời)? (sáng|chiều|trưa)(?: tới| là| nóng)* (\\d+(?:\\.\\d+)?)(?: độ(?! ẩm))?)?(?= (?!ký|kg|kí|thùng|cuộn|ly|mm|phần|giờ|người))`, 'g'), (_, t, n, dv, b2, n2) => {
      if (/ẩm/.test(t) || +n < 12 || +n > 48) return false; k['ngoai' + buoi(t + ' ')] = +n; if (n2 && +n2 >= 12 && +n2 <= 48) k['ngoai' + (b2 === 'sáng' ? 'Sang' : 'Chieu')] = +n2; else if (n2) return false; });
    lay(new RegExp(` (?:độ ẩm|ẩm độ|ẩm)((?: ${DEMDO})*) (\\d+(?:\\.\\d+)?)(?: phần trăm)?(?:(?: ,)? (sáng|chiều|trưa) (\\d+)(?: phần trăm)?)?(?=\\s)`, 'g'), (_, t, n, b2, n2, i, ca) => {
      if (/rơm|đống/.test(t) || / rơm$/.test(ca.slice(0, i)) || +n < 20 || +n > 100) return false; k['am' + buoi(t + ' ')] = +n; if (n2 && +n2 >= 40 && +n2 <= 100) k['am' + (b2 === 'sáng' ? 'Sang' : 'Chieu')] = +n2; });
    return [s, k];
  }
  const CUANEN = ['ngoaiSang', 'ngoaiChieu', 'amSang', 'amChieu', 'phNuoc', 'phRom', 'manNuoc', 'nhietU']; // những số đo chung cho cả nền, không riêng dòng nào

  /* Sổ chỉ có buổi sáng và buổi chiều. Trưa, xế, tối tính là chiều, trừ khi câu đã nói riêng số buổi chiều */
  function doiBuoi(s) {
    s = s.replace(/ (?:hồi |lúc |buổi |bữa )?(?:sớm mai|sớm mơi|sáng sớm|sớm bửng|bửng sáng|hừng sáng|ban mai|hồi sớm)(?= )/g, ' sáng').replace(/ (?:xế chiều|chiều tối|chiều xế|xẩm tối|chạng vạng)(?= )/g, ' chiều');
    return / chiều(?= )/.test(s) ? s.replace(/ (?:trưa|xế|tối)(?: nay)?( [^\d,]*)?( \d+(?:\.\d+)?)(?= .* chiều )/g, ' ') : s.replace(/ (?:xế trưa|trưa|xế|tối)(?= )/g, ' chiều');
  }
  function doc(cau, gio = new Date().getHours()) {
    const [con, kq] = doNgoai(' ' + doiSo(cau) + ' ', gio), s = boSoPhu(doiBuoi(con)).replace(/ (?:xịt|phun|xối)(?=(?: thêm| được)? \d+(?:\.\d+)? (?:thùng|xô|bình|gánh|đôi) )/g, ' tưới')
      .replace(/ (đôi|gánh) nước(?= )/g, ' $1').replace(/( [^\s\d]\S*) (?:đôi|gánh)(?= )/g, '$1 1 đôi').replace(/ (\d+(?:\.\d+)?) (?:đôi|gánh)(?= )/g, (_, n) => ` ${n * 2} thùng`) // một đôi, một gánh là hai thùng
      .replace(/ \d+(?:\.\d+)? (lít|khối)(?= )/g, ' $1'); // sổ ghi theo thùng, không đoán số lít ra thùng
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
      const m = s.match(/mưa[^0-9,]{0,12}?(nhỏ|nhẹ|lâm râm|râm râm|lâm thâm|lất phất|lắc rắc|lác đác|rỉ rả|phùn|bụi|sơ sơ|sương sương|chút|xíu|ít|vừa|lớn|to|bự|dữ|quá trời|tầm tã|trút|xối xả|ào ào|nhiều|nặng)(?=\s)/);
      v = sau(s, 'mưa', /tưới|hái|độ|mô/);
      if (m) kq.mua = /nhỏ|nhẹ|râm|thâm|lất phất|lắc rắc|lác đác|rỉ rả|phùn|bụi|sơ|sương|chút|xíu|ít/.test(m[1]) ? 'nhỏ' : m[1] === 'vừa' ? 'vừa' : 'lớn';
      else if (v !== null && v <= 500) kq.mua = v === 0 ? 'không' : v < 5 ? 'nhỏ' : v < 20 ? 'vừa' : 'lớn'; // số mm
    }
    v = sau(s, 'hái|cắt|thu', /tưới|mưa|độ|mô|lần/); if (v !== null && v <= 3000) kq.hai = v;
    /* Rơm khô, vừa, ướt. "Chưa khô" thì chưa biết ra sao nên thôi. Đang nói mua hay chở rơm thì không phải số đo */
    const t = s.replace(/ (?:không|chưa|hết|đỡ|bớt)(?: (?:bị|còn|quá|thấy))? (?:khô|ướt|vừa)(?= )/g, ' ,').replace(/ (?:sũng nước|ướt sũng|(?:nước )?chảy (?:nước|thành|ròng)|nhão|đẫm)(?= )/g, ' ướt queo').replace(/ ráo (?:quảnh|queo|hoảnh)(?= )/g, ' khô queo').replace(/ rịn(?: nước)?(?= )/g, ' vừa tay');
    const a = t.match(/ (khô|ướt|vừa) (?:queo|rang|khốc|ran|nhẹp|mem|nhem|chèm|tay)(?= )/) || t.match(/(?:ẩm|mô|bóp|dòng)[^0-9,]{0,20}?(khô|vừa|ướt)(?=\s)/)
      || (/ (?:mua|chở|phơi|lô|cuộn|lấy|nhập)(?= )/.test(t) ? null : t.match(/ rơm[^0-9,]{0,14}? (khô|vừa|ướt)(?= )/)) || t.match(/^ *(?:bị |hơi |thấy |còn |thì )*(khô|ướt)(?= )/);
    if (a) kq.am = a[1];
    /* Máy nghe sót từ khóa ("tới 2 thùng", "được 5 ký") thì đoán theo đơn vị đứng sau số */
    const donVi = (dv, cam) => { const m = s.match(new RegExp(' ' + SO + ' (?:' + dv + ')(?=\\s)')); return m && !cam.test(s) ? Number(m[1]) : null; };
    if (kq.moSang === undefined && kq.moChieu === undefined) { v = donVi('độ(?! ẩm)', / ủ |trời|đêm|ngoài/); if (v !== null && v >= 20 && v <= 60) kq[gio < 12 ? 'moSang' : 'moChieu'] = v; }
    if (kq.tuoi === undefined) { v = donVi('thùng', /mua|thuốc|phân|vôi/); if (v !== null) kq.tuoi = v; }
    if (kq.hai === undefined) { v = donVi('ký|kí|kỹ|ki|kg|cân|kilô', /mua|bán|vôi|phân|cám|urê|rơm|thuốc|không hái|chưa hái/); if (v !== null && v <= 3000) kq.hai = v; }
    /* Nhiều lần hái trong một câu thì cộng: "sáng hái 5 ký chiều hái 7 ký", "5 ký búp 3 ký dù". Nói "tổng cộng" hoặc nói lộn thì lấy số sau */
    if (kq.tuoi && (s.match(/ tưới(?= )/g) || []).length > 1) { const ds = [...s.matchAll(new RegExp(` tưới[^\\d,]{0,14} ${SO} (?:thùng|xô|bình)(?= )`, 'g'))].map(m => +m[1]); if (ds.length > 1) kq.tuoi = ds.reduce((x, y) => x + y, 0); }
    if (kq.hai !== undefined) {
      const sua = s.match(new RegExp(` (?:lộn|nhầm|tổng cộng|tổng|cộng lại|cả thảy|hết thảy)[^\\d]{0,14} ${SO}(?= (?:ký|kí|kg|cân))`));
      const KG = new RegExp(` ${SO} (?:ký|kí|kg|cân)(?= )(?! (?:phân|vôi|cám|urê|rơm|meo|thuốc|tro|trấu))`, 'g'), ds = []; let m;
      while ((m = KG.exec(s))) if (!/ (?:bán|giá|ngàn|nghìn|đồng|triệu|mỗi|còn|bỏ|hư|trừ|mua|vôi|phân|cám|urê)(?: [^\s\d,]+)? ?$| (?:cho|biếu|tặng|để)(?: [^\s\d,]+){0,4} ?$/.test(s.slice(0, m.index))) ds.push(+m[1]);
      if (sua) kq.hai = +sua[1]; else if (ds.length > 1) kq.hai = Math.round(ds.reduce((x, y) => x + y, 0) * 100) / 100;
    }
    /* Bệnh, sâu. "Không thấy mốc" thì thôi */
    const la = [['Mốc xanh', 'mốc xanh'], ['Mốc đen', 'mốc đen'], ['Nấm mực', 'nấm mực|nấm gió'], ['Nấm con chết', '(?:nấm con|nụ|đinh ghim)[^,]{0,14}(?:chết|teo|rụng)|(?:chết|rụng|teo) (?:nấm con|nụ|đinh)|chết non'], ['Nhện, côn trùng', '(?:nhện|côn trùng|ruồi|mạt|kiến|mối|dòi|cuốn chiếu|ốc sên|bọ)(?= )']]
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
    if (/ (?:hôm|bữa) qua /.test(s) && hom === 0) s = s.replace(/ (?:hôm|bữa) qua .*?(?= (?:hôm|bữa|sáng|chiều) nay |$)/g, ' ') + ' '; // kể cả hôm qua lẫn hôm nay thì chỉ ghi hôm nay
    s = doiBuoi(s).replace(/( (?:mấy|các|những|\d+))? dòng đầu(?: tiên)?(?= )/g, (ca, a) => a ? ca : ' dòng 1').replace(/ (?:hôm|bữa) qua(?=\s)/g, ' ').replace(/ (?:luống|hàng|rò) (?=(?:số |thứ )?\d)/g, ' dòng ').replace(/ dòng (?:số|thứ) (?=\d)/g, ' dòng ');
    const day = (a, b) => { a = +a; b = +b; return b >= a && b - a <= 100 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a, b]; };
    s = s.replace(/ (?:từ )?dòng (\d+) (?:cho )?(?:đến|tới) (?:dòng )?(\d+)(?=\s)/g, (_, a, b) => ' @' + day(a, b).join('|') + '@')
      .replace(new RegExp(' dòng (\\d+)((?: (?:,|và|với) (?:dòng )?\\d+)+)(?=(?: ,)?(?: (?:đều|cùng|thì|là|bị|có|cũng))* (?:' + DONG_TU + '|khô|vừa|ướt|nóng|thấy|mỗi|không) )', 'g'), (_, a, b) => ' @' + [a, ...b.match(/\d+/g)].join('|') + '@')
      .replace(/ dòng (\d+)(?=\s)/g, ' @$1@')
      .replace(/ (?:(?:các|mấy|những) )?dòng (?:còn lại|khác|kia)(?=\s)| (?:hết )?cả nền(?=\s)| tất cả(?: các| mấy)? dòng(?=\s)/g, ' @@');
    const manh = s.split('@'), doan = [{ dong: [''], chu: manh[0] }];
    for (let i = 1; i < manh.length; i += 2) doan.push({ dong: manh[i].split('|'), chu: manh[i + 1] || ' ' });
    const rong = t => !/\d|khô|vừa|ướt|mốc|không|chưa|nhện|côn trùng|chết|mưa|nấm/.test(t);
    // "bị mốc xanh dòng 5", "hái 5 ký dòng 2 hái 3 ký dòng 3": tên dòng nói sau cùng thì lời kể đứng trước là của dòng đó
    const trong = t => !/[a-zà-ỹ\d]/.test(t), cuoi = doan.length - 1;
    if (cuoi > 0 && doan.every(x => x.dong[0] !== '' || x === doan[0]) && trong(doan[cuoi].chu) && !/, *$/.test(doan[cuoi - 1].chu) && doan.slice(0, -1).every(x => Object.keys(doc(x.chu, gio)).length)) {
      for (let i = cuoi; i > 0; i--) doan[i].chu = doan[i - 1].chu.replace(/ (?:ở|tại|trên|của|cho)(?: chỗ)? $/, ' '); doan[0].chu = ' ';
    }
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
      const chung = Object.fromEntries(CUANEN.filter(x => x in k).map(x => { const v = k[x]; delete k[x]; return [x, v]; }));
      if (Object.keys(chung).length) gop.set('', { ...(gop.get('') || {}), ...chung });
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

  /* ---------- NÓI VIỆC ĐÃ LÀM: "hôm nay ủ rơm", "bữa qua xuống meo", "mua 200 cuộn rơm giá 32 ngàn" ---------- */
  /* Các mốc của một vụ. Thứ tự là thứ tự làm. k là tên ô trong bảng vụ */
  const MOC = [
    { k: 'ngayVoi', ten: 'Rải vôi, xử lý nền', hinh: 'nen' }, { k: 'uBatDau', ten: 'Bắt đầu ủ rơm', hinh: 'u' }, { k: 'uDao1', ten: 'Đảo rơm lần 1', hinh: 'cuon' }, { k: 'uDao2', ten: 'Đảo rơm lần 2', hinh: 'cuon' },
    { k: 'uXong', ten: 'Ủ xong', hinh: 'nhac' }, { k: 'ngayMeo', ten: 'Chất dòng, xuống meo', hinh: 'meo' }, { k: 'ngayAo', ten: 'Đậy lưới, áo rơm', hinh: 'phu' }, { k: 'ngayNu', ten: 'Thấy nụ lần đầu', hinh: 'nu' }, { k: 'ketThuc', ten: 'Dọn xong, kết thúc vụ', hinh: 'dondep' },
  ];
  const XEN = '(?: (?!chưa|không|hổng)[^\\s,]+){0,2}';
  const NHANVIEC = [
    ['ngayVoi', `(?:rải|rắc|bón|rưới)${XEN} vôi|xử lý${XEN} nền|(?:phơi|rửa|cày|xới) nền`],
    ['dao', `(?:đảo|trở|lật|xới|trộn)${XEN} (?:rơm|đống ủ|đống)|đảo ủ|đảo lần|đảo (?:xong|rồi)`],
    ['uXong', `(?:ủ|ủ rơm|rơm ủ)(?: đã| cũng)? xong|xong ủ|rơm(?: đã)? chín|hết ủ|(?:dỡ|gỡ|ra|xả|bung)(?: đống)? ủ`],
    ['ngayMeo', `(?:xuống|rải|gieo|cấy|bỏ|vô|rắc|thả|vào|cho)${XEN} (?:meo|giống)|(?:chất|lên|xếp|đắp|vô|đóng)(?: xong| hết)? (?:dòng|mô|luống)(?! (?:\\d|sáng|chiều))`],
    ['ngayAo', `(?:đậy|phủ|tủ|che|đắp|giăng|trùm|kéo|căng|mặc)${XEN} (?:rơm|áo|lưới)(?! (?:lại|thêm|dày))`],
    ['ngayNu', `(?:thấy|ra|có|lên|nhú|đậu)${XEN} (?:nụ|đinh ghim)`],
    ['don', `(?:dọn|dẹp|hốt|gom)${XEN} (?:vụ|bã|nền|dòng)|kết thúc vụ|hết vụ|xong vụ`],
    ['uBatDau', `(?:bắt đầu|đem|bỏ|vô|đi|mới)${XEN} ủ|(?:chất|đánh|lên)(?: rơm)? đống|ủ (?:rơm|rạ|mẻ|lô|được|đống)(?! (?:nóng|\\d+ độ))|(?:nay|qua|kia|\\d) ủ(?= ?(?:$|,))|^ ?ủ(?= ?(?:$|,))`],
  ];
  /* "chưa ủ", "mai mới đảo" thì chưa phải việc đã làm */
  const CHUALAM = '(?:chưa|không|khỏi|đừng|sắp|chuẩn bị|tính|định|mai|cần|phải|chừng nào|khi nào)(?: [^\\s,]+){0,3}$';

  const THU = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6 };
  /* Ngày trong câu nói, đổi ra dạng 2027-01-04. Không nói ngày thì trả về null */
  function docNgay(t, homNay) {
    const [y, m, d] = homNay.split('-').map(Number), ra = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'), lui = n => ra(new Date(y, m - 1, d - n)); let a;
    if ((a = t.match(/ (?:cách đây|cách nay|được) (\d+) (?:ngày|bữa|hôm|bửa)(?= )/)) || (a = t.match(/ (\d+) (?:ngày|bữa|hôm) (?:trước|rồi|nay)(?= )/))) return +a[1] <= 120 ? lui(+a[1]) : null;
    if (/ (?:hôm|bữa) kia(?= )/.test(t)) return lui(2);
    if (/ (?:hôm|bữa|ngày|tối|chiều|sáng) qua(?= )/.test(t)) return lui(1);
    if ((a = t.match(/ (?:ngày|hôm|bữa)(?: mùng| mồng)? (\d{1,2})(?:(?: tháng |\/|-)(\d{1,2}))?(?= )/)) || (a = t.match(/ (\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?(?= )/)) || (a = t.match(/ (?:mùng|mồng) (\d{1,2})(?: tháng (\d{1,2}))?(?= )/))) {
      const ng = +a[1]; let th = a[2] ? +a[2] : m, na = y; if (ng < 1 || ng > 31 || th < 1 || th > 12) return null;
      if (!a[2] && ng > d) th--; else if (a[2] && (th > m || (th === m && ng > d))) na--; // nói "ngày 28" lúc đang mùng 3 là nói tháng trước
      const x = new Date(na, th - 1, ng); return x.getDate() === ng ? ra(x) : null;
    }
    const cn = / chủ nhật(?= )/.test(t); if (cn || (a = t.match(/ (?:hôm |bữa |ngày )?thứ (\d)(?= )/))) { const w = cn ? 0 : THU[a[1]]; if (w === undefined) return null; const nay = new Date(y, m - 1, d).getDay(); return lui((nay - w + 7) % 7); }
    if (/ (?:hôm|bữa|sáng|chiều|trưa|tối|hồi) nay(?= )| (?:mới|vừa) (?:nãy|xong)(?= )/.test(t)) return homNay;
    return null;
  }

  /* Số tiền: "2 triệu rưỡi", "1 triệu 2", "500 ngàn", "32 ngàn" */
  function docTien(t) {
    let a = t.match(/ (\d+(?:\.\d+)?) triệu(?: (\d+(?:\.\d+)?)(?: (?:trăm|ngàn|nghìn))?)?(?= )/);
    if (a) { const le = a[2] ? +a[2] : 0; return Math.round(+a[1] * 1e6 + (le ? (le < 10 ? le * 1e5 : le * 1e3) : 0)); }
    a = t.match(/ (\d+(?:\.\d+)?) ?(?:ngàn|nghìn|k)(?= )/); if (a) return Math.round(+a[1] * 1e3);
    a = t.match(/ (\d{4,9})(?: đồng| đ)?(?= )/); return a ? +a[1] : null;
  }
  const KHOAN = [['Meo giống', 'meo|giống'], ['Vôi, phân, vi sinh', 'vôi|phân|vi sinh|cám|thuốc|urê|men'], ['Lưới, dụng cụ', 'lưới|bạt|dụng cụ|thùng|máy|dao|ống|nhiệt kế'], ['Xe chở', 'xe|chở|ghe|xăng|dầu|vận chuyển'], ['Công thuê', 'công|người làm|nhân công|thuê người|bốc vác']];
  const hoaDau = x => x.trim().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

  /* Đọc cả câu. Trả về:
     viec: [{ loai: 'moc', k, ngay }] các mốc của vụ; [{ loai: 'rom', soCuon, gia, noi }]; [{ loai: 'chi', khoan, tien }]; [{ loai: 'nen', tien }]
     ngay: ngày nói trong câu (hoặc null); muc: số đo và nấm hái, như docNhieu */
  function docHet(cau, homNay, gio = new Date().getHours()) {
    const goc = ' ' + doiSo(String(cau).replace(/(ngày|bữa|hôm|mai) mốt/gi, 'ngày mai')) + ' ', viec = [], giu = [];
    const ngayChung = docNgay(goc, homNay); let ngayTruoc = null;
    // tách câu ở dấu phẩy và ở chữ "rồi" nối hai việc
    const ve = goc.replace(/ (?:rồi|xong rồi|sau đó) (?=(?:đảo|xuống|rải|chất|đậy|phủ|ủ|tưới|hái|mua|trả|dọn|thấy) )/g, ' , ').split(' , ').map(x => ' ' + x.trim() + ' ').filter(x => x.trim());
    for (let i = 0; i < ve.length; i++) {
      const t = ve[i], ng = docNgay(t, homNay), ngay = ng || ngayTruoc || ngayChung; if (ng) ngayTruoc = ng;
      // mua rơm: có số cuộn. Giá có thể nằm ở vế sau: "mua 200 cuộn rơm ở Đồng Tháp, giá 32 ngàn một cuộn"
      let a = t.match(/ (?:mua|chở|nhập|lấy|về|thêm|đặt)[^\d]{0,24} (\d+) cuộn(?= )/);
      if (a) {
        let u = t; if (!docTien(u) && ve[i + 1] && docTien(ve[i + 1]) && / giá|hết|cuộn|tốn/.test(ve[i + 1]) && !/ meo| vôi| công/.test(ve[i + 1])) u = (u + ve[++i]).replace(/ {2,}/g, ' ');
        const tien = docTien(u), soCuon = +a[1], tong = tien !== null && (/ (?:hết|tổng|tốn|cộng|trả)/.test(u) || tien >= 5e5) && !/(?:một|mỗi|1) cuộn/.test(u.slice(u.indexOf('cuộn') + 4));
        const noi = u.match(/ (?:ở|từ|tại|bên|dưới|trên) (?!nhà|đây)(\p{L}+(?: \p{L}+){0,2}?)(?= (?:giá|mỗi|hết|về|được|với|tổng|\d|hôm|bữa|$)|$| $)/u);
        viec.push({ loai: 'rom', soCuon, gia: tien === null ? '' : tong ? Math.round(tien / soCuon) : tien, noi: noi ? hoaDau(noi[1]) : '', ngay }); giu.push(false); continue;
      }
      const tien = docTien(t);
      if (tien !== null && !/ (?:bán|hái|cắt|ký|kg|búp|dù)(?= )/.test(t)) {
        if (/ (?:thuê|mướn|trả|tiền)[^,]* (?:nền|đất|ruộng)(?= )/.test(t)) { viec.push({ loai: 'nen', tien, ngay }); continue; }
        const kh = KHOAN.find(([, m]) => new RegExp(` (?:${m})(?= )`).test(t));
        if (kh && !/ cuộn(?= )/.test(t)) { viec.push({ loai: 'chi', khoan: kh[0], tien, ngay }); continue; }
        if (/ (?:mua|trả|tốn|chi|đóng|thuê|mướn)(?= )/.test(t)) { viec.push({ loai: 'chi', khoan: 'Khác', tien, ngay }); continue; }
      }
      // các mốc của vụ
      const co = []; for (const [k, m] of NHANVIEC) { const x = new RegExp(` (?:${m})(?=[ ,]|$)`).exec(t); if (x && !new RegExp(` ${CHUALAM}`).test(t.slice(0, x.index)) && !/ (?:ngày|sáng|chiều) mai(?= )/.test(t)) co.push([k, x.index]); }
      const ten = co.map(x => x[0]);
      for (const [k] of co) {
        if (k === 'ngayNu' && / chết/.test(t)) continue;
        if (k === 'uBatDau' && (ten.includes('dao') || ten.includes('uXong'))) continue;
        if (k === 'ngayAo' && ten.includes('uBatDau') && !/ (?:áo|lưới)/.test(t)) continue; // "ủ rơm rồi phủ bạt" là đậy đống ủ
        const lan = k === 'dao' ? +(t.match(/ lần(?: thứ)? (\d)(?= )/)?.[1] || (/ lần đầu(?= )/.test(t) ? 1 : 0)) : 0;
        if (!viec.some(v => v.loai === 'moc' && v.k === k && v.lan === lan)) viec.push({ loai: 'moc', k, lan, ngay });
      }
      ve[i] = t; giu[i] = true;
    }
    // phần còn lại là số đo và nấm hái. Bỏ chữ chỉ ngày để số ngày không lẫn vào số đo
    const haiNgay = / (?:hôm|bữa) (?:qua|kia)(?= )/.test(goc) && / (?:hôm|bữa|sáng|chiều) nay(?= )/.test(goc);
    const con = (haiNgay ? ve.filter((_, i) => giu[i]).join(' , ').replace(/ (?:hôm|bữa) (?:qua|kia)(?= ).*?(?= (?:hôm|bữa|sáng|chiều) nay |$)/g, ' ') + ' ' : ve.filter((_, i) => giu[i]).join(' , ')).replace(/ (?:ngày|hôm|bữa)(?: mùng| mồng)? \d{1,2}(?: tháng |\/|-)\d{1,2}(?= )| \d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?= )| (?:hôm |bữa |ngày )?thứ \d(?= )| (?:hôm|bữa) kia(?= )| (?:cách đây|cách nay) \d+ (?:ngày|bữa|hôm)(?= )/g, ' ');
    const muc = docNhieu(con, gio).muc, hai = muc.filter(m => m.hai !== undefined), ban = goc.match(/ (?:bán|giá)[^,\d]{0,14} \d[^,]*/);
    if (hai.length && ban) { const g = docTien(ban[0] + ' '); if (g && g >= 5000 && g <= 300000) for (const m of hai) m.gia = g; }
    // "hôm qua mưa lớn hôm nay hái 5 ký": số đo đang giữ là của hôm nay
    return { viec, ngay: haiNgay ? homNay : ngayChung, muc };
  }
  return { doc, docNhieu, gopNghe, doiSo, docNgay, docTien, docHet, MOC };
})();
if (typeof module !== 'undefined') module.exports = LoiNoi;
