/* TỪ MIỀN NAM: sửa những chữ máy hay nghe lệch vì giọng miền Tây, trước khi hiểu câu nói.
   Ở nhiều nơi miền Tây, chữ r đọc gần như g, tr như ch, v như d. Máy nghe "ủ gom" nhưng người nói là "ủ rơm".
   Muốn thêm từ: thêm một dòng vào LUAT, dạng [cách máy hay viết, chữ đúng]. Từ riêng của nhà thì thêm trong Cài đặt. */
'use strict';
const TuMienNam = (() => {
  const SO = '(?:\\d+(?:[.,]\\d+)?|không|một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|bẩy|tám|chín|mười|mươi|hăm|băm|chục|trăm|rưỡi|phẩy)';
  const ROM = 'gom|gơm|gôm|gồm|rom|rôm|dơm|giơm|rơn|hơm|cơm|gương|rum', MEO = 'mai|mao|mẹo|bèo|neo|miu|mẻo|mêu|meu|mấy ô|me';
  /* Trong khuôn mẫu, mỗi cặp ngoặc tròn được giữ lại và gọi bằng $1, $2 ở phần chữ đúng */
  const LUAT = [
    // rơm, rạ, trấu
    ['gơm|dơm|giơm', 'rơm'], ['gạ', 'rạ'],
    [`(ủ|ụ|ù|ngủ|đảo|đạo|đáo|đậy|đẩy|đầy|nắm|bóp|áo|cuộn|cuốn|đống|đóng|nấm|bã|xác) (?:${ROM})`, '$1 rơm'],
    ['(che|phủ|tủ|chất|lô|mua|chở|phơi|rải|trở|lật|xới|tưới|ngâm|gỡ|dỡ|tháo|bó|mẻ|đem|bỏ) (?:gom|gôm|rom|rôm|rơn)', '$1 rơm'],
    ['(?:gom|gôm|rom|rôm) (khô|ướt|vừa|ẩm|rạ|ủ|mục|thơm|cuộn|mốc)', 'rơm $1'], ['rơm (?:dạ|giạ|gạ|ra)', 'rơm rạ'],
    ['chấu', 'trấu'], ['(tro|vỏ|bao|lớp) (?:chậu|châu|trâu|chẩu)', '$1 trấu'], ['cho trấu', 'tro trấu'],
    // ủ, đảo, đậy
    ['(?:ụ|ù|ũ|u|ngủ|hủ|ủi) rơm', 'ủ rơm'], ['(?:đạo|đáo|đào|dảo|đảm) rơm', 'đảo rơm'],
    ['(?:đẩy|đầy|đây|đấy|dậy|dạy|đại|đợi|đại) (rơm|áo|lưới|bạt)', 'đậy $1'], ['(?:đóng|đốn|động) (ủ|rơm)', 'đống $1'],
    // meo giống
    ['mail|email|meow|mèo', 'meo'], [`(xuống|suống|xuốn|luống|xuồng|rải|rãi|gieo|cấy|thả|rắc|bịch|bịt|bỏ|vô|giống|trại|mua) (?:${MEO})`, '$1 meo'],
    ['(?:suống|xuốn|luống|xuồng|suốn) meo', 'xuống meo'], ['(?:rãi|gải|dải|giải|rảy|gảy) (meo|vôi|trấu|tro)', 'rải $1'], ['(?:bịt|bịnh|bệch) meo', 'bịch meo'],
    // vôi, lưới, độ ẩm, ngoài trời
    ['(rải|rãi|gải|rắc|bón|rưới|mua|bao) (?:dôi|zôi|giôi|rôi|gôi|vội|dội|vơi|voi)', 'rải vôi'], ['(giăng|căng|phủ|đậy|che|kéo) (?:lứi|lưỡi|lứa|lửi|lối)', '$1 lưới'],
    ['(?:độ|đồ|đổ) (?:ấm|ẫm|ậm|âm|ẩn)', 'độ ẩm'], ['(?:quài|goài|ngòi|ngoại) (?:trời|chời)|ngoài chời', 'ngoài trời'],
    ['(?:pê|bê|pi|phê) (?:hát|hắt|hắc|ết|hách)', 'pH'],
    // dòng, mô
    [`(?:giòng|dồng|giồng|vòng|rồng|ròng|dọng|giọng|dòn|giòn|rong) ((?:số |thứ )?${SO})`, 'dòng $1'], ['(mấy|các|những) (?:giòng|dồng|vòng|rồng|giọng|đồng) (còn lại|khác|kia)', '$1 dòng $2'],
    ['(?:chất|chấc|chắt|chấp|trất) (?:dòng|giòng|dồng|vòng|rồng|đồng|giọng)', 'chất dòng'],
    [`(?:mộ|mồ|mố|mo|mổ|môi|mâu) (sáng|chiều|trưa|${SO})`, 'mô $1'],
    // tưới, hái, ký, cuộn
    [`(?:tới|tươi|tười|tứi|tuổi|cưới|tưởi) ((?:${SO} )+(?:thùng|xô|gánh|lần))`, 'tưới $1'], [`(?:hải|hát|hãi|hại|hài|hay|hái) ((?:${SO} )+(?:ký|kí|ki|kỹ|kỳ|kg|cân))`, 'hái $1'],
    [`(${SO}) (?:ki lô|kí lô|ký lô|kilô|ki|kỉ|kĩ|kỹ|kỳ|kì|kí|cí)`, '$1 ký'], [`(${SO}) (?:cuốn|cuồn|cuộng|quận|cuống)`, '$1 cuộn'],
    // bệnh, nụ, nấm
    ['(?:móc|mộc|mất|mốt|mốc|mức) (?:xanh|sanh|xăn|xăng|san)', 'mốc xanh'], ['(?:móc|mộc|mất|mốt|mốc|mức) (?:đen|đeng|đeo)', 'mốc đen'],
    ['(?:nắm|nám|nâm) (mực|dù|búp|con|gió|rơm)', 'nấm $1'], ['(hái|cắt|bán|cân|trồng|thấy) (?:nắm|nám|nâm)', '$1 nấm'], ['(thấy|ra|lên|nhú) (?:lụ|nự|mụ)', '$1 nụ'],
    // cách nói miền Nam
    ['(?:hổng|hông|hong|hỏng|hổn|hem|hêm|hôn) (tưới|mưa|có|thấy|hái|ủ|đảo)', 'không $1'], ['bửa (nay|qua|kia|hổm)', 'bữa $1'],
  ];
  const NHO = LUAT.map(([m, d]) => [new RegExp(`(^|[^\\p{L}\\d])(?:${m})(?=$|[^\\p{L}\\d])`, 'giu'), d]);
  /* "bóp nắm rơm" là nắm tay, không phải nấm rơm */
  const GIU = /(^|[^\p{L}])bóp nấm rơm/giu;

  const gon = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
  function sua(cau, rieng = []) {
    let s = String(cau || '').normalize('NFC');
    for (const [sai, dung] of rieng) { const t = gon(sai); if (t) s = s.replace(new RegExp(`(^|[^\\p{L}\\d])${t.replace(/ /g, '\\s+')}(?=$|[^\\p{L}\\d])`, 'giu'), (_, a) => a + dung); }
    for (let lan = 0; lan < 2; lan++) for (const [m, d] of NHO) s = s.replace(m, (_, a, ...g) => a + d.replace(/\$(\d)/g, (_, i) => g[i - 1] ?? '')); // hai lượt, vì sửa chữ này xong chữ kia mới rõ
    return s.replace(GIU, '$1bóp nắm rơm');
  }

  /* Những chữ của nghề. Máy trả về vài cách nghe thì chọn cách có nhiều chữ này nhất */
  const TUVUNG = new Set('rơm rạ meo trấu ủ đảo đậy mô dòng tưới hái nụ mốc nấm vôi lưới áo bạt chất xuống rải cuộn bịch đống nhện tro bã nền thùng ký độ ẩm mặn sạc rẫy lục bình'.split(' '));
  const CAUSO = new RegExp(`^${SO}$`, 'u');
  const diem = cau => { const w = gon(cau).split(' '); return w.reduce((n, x) => n + (TUVUNG.has(x) ? 2 : CAUSO.test(x) ? 1 : 0), 0) - w.length * 0.1; };
  const chonNghe = (ds, rieng) => ds.map(x => sua(x, rieng)).reduce((a, b) => diem(b) > diem(a) + 0.5 ? b : a);

  /* HỌC TỪ MỚI: so câu máy nghe với câu người dùng sửa lại, tìm chữ nào bị thay.
     Chỉ nhớ khi chữ mới là chữ của nghề và chữ cũ thì không, để khỏi học nhầm lúc người dùng đổi ý hoặc đổi số */
  function hoc(nghe, dung) {
    const a = gon(nghe).split(' '), b = gon(dung).split(' '); if (a.length > 80 || b.length > 80) return [];
    const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ra = []; let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; continue; }
      const x = [], y = [];
      while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) { if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) x.push(a[i++]); else y.push(b[j++]); }
      if (x.length && y.length && x.length <= 2 && y.length <= 2 && y.some(w => TUVUNG.has(w)) && !x.some(w => TUVUNG.has(w) || CAUSO.test(w)) && !y.some(w => CAUSO.test(w)) && x.join('').length > 1) ra.push([x.join(' '), y.join(' ')]);
    }
    return ra;
  }
  return { sua, hoc, chonNghe, TUVUNG };
})();
if (typeof module !== 'undefined') module.exports = TuMienNam;
