/* DẠY MÁY NGHE và NHẬT KÝ NÓI: phần tính toán. Phần vẽ màn hình nằm trong app.js */
'use strict';
const TapNghe = (() => {
  const nho = typeof require === 'function';
  const M = () => nho ? require('./tu-mien-nam.js') : TuMienNam, L = () => nho ? require('./loi-noi.js') : LoiNoi;
  /* Câu gợi ý để tập, toàn là câu hay gặp ngoài nền nấm */
  const CAU = ['hôm nay ủ rơm', 'mô sáng ba mươi ba độ', 'tưới hai thùng không mưa', 'hái hai chục ký', 'bữa qua xuống meo'];
  const gon = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
  const hieu = c => { const k = L().docHet(M().sua(c), '2026-01-02', 9); return k.muc.length || k.viec.length ? JSON.stringify([k.muc, k.viec]) : ''; };
  /* Nghe đúng: ghi ra cùng một số liệu, hoặc nếu câu không có số liệu gì thì phải đúng từng chữ */
  function dung(nghe, chuan) { if (!gon(nghe)) return false; const h = hieu(chuan); return h ? hieu(nghe) === h : gon(nghe) === gon(chuan); }

  const SO = /^(\d.*|không|một|mốt|hai|ba|bốn|tư|năm|lăm|sáu|bảy|bẩy|tám|chín|mười|mươi|hăm|băm|chục|trăm|ngàn|nghìn|triệu|rưỡi|phẩy)$/u;
  /* So câu máy nghe với câu đúng, rút ra "nghe thế này thì hiểu là thế kia".
     Chữ lệch đơn lẻ thì kèm chữ đứng cạnh, để không sửa bậy chỗ khác. Không bao giờ học đè lên con số */
  function luat(nghe, chuan) {
    const a = gon(nghe).split(' ').filter(Boolean), b = gon(chuan).split(' ').filter(Boolean); if (!a.length || a.length > 60 || b.length > 60) return [];
    const T = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const doan = []; let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; continue; }
      const d = { i, j };
      while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) { if (j >= b.length || (i < a.length && T[i + 1][j] >= T[i][j + 1])) i++; else j++; }
      doan.push({ ...d, i2: i, j2: j });
    }
    const ra = [];
    for (let { i, i2, j, j2 } of doan) {
      if (i2 === i || j2 === j || i2 - i > 4 || j2 - j > 4 || a.slice(i, i2).some(w => SO.test(w))) continue;
      if (i2 - i < 2) { if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) { i--; j--; } else if (i2 < a.length && a[i2] === b[j2]) { i2++; j2++; } else continue; }
      ra.push([a.slice(i, i2).join(' '), b.slice(j, j2).join(' ')]);
    }
    return ra;
  }

  /* Nhật ký: câu mới đứng đầu, giữ 400 câu gần nhất */
  const them = (ds, x) => [x, ...ds].slice(0, 400);
  const theoNgay = (ds, ngay) => { const g = new Map(); for (const x of ds) { const n = ngay(x.luc); if (!g.has(n)) g.set(n, []); g.get(n).push(x); } return [...g]; };
  return { CAU, gon, dung, luat, them, theoNgay };
})();
if (typeof module !== 'undefined') module.exports = TapNghe;
