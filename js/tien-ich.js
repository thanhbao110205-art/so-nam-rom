/* TIỆN ÍCH: các hàm nhỏ dùng chung. Không đụng tới giao diện. */
'use strict';
const TienIch = {
  /* Mã riêng cho mỗi bản ghi, để hai máy ghi cùng lúc không trùng nhau */
  maMoi() {
    const r = (globalThis.crypto && crypto.getRandomValues)
      ? Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('')
      : Math.random().toString(16).slice(2, 14);
    return Date.now().toString(36) + '-' + r;
  },
  /* Ngày theo giờ máy, dạng 2027-01-04. Không dùng toISOString vì nó theo giờ quốc tế */
  homNay(d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  congNgay(ngay, n) {
    const [y, m, d] = ngay.split('-').map(Number);
    return this.homNay(new Date(y, m - 1, d + n));
  },
  /* Số ngày từ a tới b */
  soNgay(a, b) {
    const t = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
    return Math.round((t(b) - t(a)) / 864e5);
  },
  ngayVN(s) { if (!s) return ''; const [, m, d] = s.split('-'); return Number(d) + '/' + Number(m); },
  ngayDu(s) { if (!s) return ''; const [y, m, d] = s.split('-'); return Number(d) + '/' + Number(m) + '/' + y; },
  /* Chuyển chữ người dùng gõ thành số. Nhận cả "2,5" và "1.500.000" */
  so(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    let t = String(v).trim().replace(/\s|đ$/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, ''); // "1.500.000" là một triệu rưỡi
    const n = Number(t.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  },
  viet(n, le = 1) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '–';
    return n.toLocaleString('vi-VN', { maximumFractionDigits: le });
  },
  tien(n) { return n === null || n === undefined ? '–' : Math.round(n).toLocaleString('vi-VN') + ' đ'; },
  /* Tiền viết gọn cho dễ đọc: 28,1 triệu */
  tienGon(n) { return n !== null && n !== undefined && Math.abs(n) >= 1e6 ? this.viet(n / 1e6, 2) + ' triệu' : this.tien(n); },
  /* Chặn mã độc: mọi chữ người dùng nhập đều đi qua đây trước khi hiện lên trang */
  sach(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
};
if (typeof module !== 'undefined') module.exports = TienIch;
