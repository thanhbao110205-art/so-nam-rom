/* SỐ MẪU: hai vụ giả để xem thử phần mềm. Mọi bản ghi đều mang dấu mau: true và xóa được bằng một nút. */
'use strict';
const SoMau = {
  tao(homNay, coTroi) {
    const T = TienIch, d = { vu: [], rom: [], dong: [], nhatky: [], hai: [], chi: [], anh: [], troi: [] };
    let h = 77; const ngau = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648;
    const lech = b => (ngau() - 0.5) * 2 * b;
    const them = (b, x) => { d[b].push({ mau: true, nguoi: 'Số mẫu', capNhat: 1, choGui: false, ...x, id: 'mau-' + b + '-' + (x.id || d[b].length) }); return d[b].at(-1).id; };
    const vuMot = (ma, ten, ngayMeo, denNgay, soDong, xong) => {
      const vuId = them('vu', { id: ma, ten, ngayVoi: T.congNgay(ngayMeo, -13), ngayAo: T.congNgay(ngayMeo, 3), ngayNu: xong ? T.congNgay(ngayMeo, 9) : '', uBatDau: T.congNgay(ngayMeo, -11), uDao1: T.congNgay(ngayMeo, -8), uDao2: T.congNgay(ngayMeo, -5), uXong: T.congNgay(ngayMeo, -1), ngayMeo, ketThuc: xong ? T.congNgay(ngayMeo, 28) : '', nenDienTich: '500', nenGia: '1500000', nenVoi: '40', nenTruoc: 'Lúa', giaBan: '60000', ghiChu: 'Số giả để xem thử' });
      const r1 = them('rom', { id: ma + 'r1', vuId, noi: 'Đồng Tháp', loai: 'Cắt máy', tinhTrang: 'Khô', soCuon: '200', kgCuon: '20', gia: '32000', ngay: T.congNgay(ngayMeo, -13) });
      const r2 = them('rom', { id: ma + 'r2', vuId, noi: 'Long An', loai: 'Cắt máy', tinhTrang: 'Dính mưa', soCuon: '150', kgCuon: '19', gia: '29000', ngay: T.congNgay(ngayMeo, -12) });
      const dong = [];
      for (let i = 1; i <= soDong; i++) dong.push({ id: them('dong', { id: ma + 'd' + i, vuId, ten: String(i), soCuon: '28', dai: '20', meo: 'Trại A', soMeo: '30', viTriMeo: 'Giữa dòng', luoi: i % 2 ? 'Có lưới' : 'Không lưới', nhom: '', romId: i <= 7 ? r1 : r2 }), i, he: (i % 2 ? 7.4 : 6.1) * (i <= 7 ? 1.03 : 0.96) + lech(0.55) });
      for (let n = 0; n <= Math.min(denNgay, 26); n++) {
        const nen = n < 2 ? 31 + n : n < 7 ? 34 : n < 12 ? 32 : 30.5;
        them('nhatky', { vuId, dongId: '', ngay: T.congNgay(ngayMeo, n), moSang: String(+(nen - 1 + lech(1.2)).toFixed(1)), moChieu: String(+(nen + 1.6 + lech(1.4) + (n === 5 ? 4 : 0)).toFixed(1)), am: n === 6 ? 'khô' : n === 14 ? 'ướt' : 'vừa', tuoi: n < 4 ? '0' : n % 2 ? '4' : '2', mua: ngau() > 0.75 ? 'nhỏ' : 'không', ghiChu: n === 9 ? 'Bắt đầu thấy nụ trắng ở đầu dòng 3' : '' });
      }
      const phan = { 12: .12, 13: .18, 14: .2, 15: .16, 16: .1, 17: .05, 21: .06, 22: .07, 23: .04, 24: .02 };
      for (const [n, p] of Object.entries(phan)) if (Number(n) <= denNgay) for (const x of dong) them('hai', { vuId, dongId: x.id, ngay: T.congNgay(ngayMeo, Number(n)), loai: 'Búp', kg: String(+(x.he / 100 * 560 * p).toFixed(1)), gia: Number(n) < 18 ? '62000' : '55000' });
      them('chi', { vuId, ngay: ngayMeo, khoan: 'Meo giống', tien: '2500000' }); them('chi', { vuId, ngay: ngayMeo, khoan: 'Công chất dòng', tien: '3000000' }); them('chi', { vuId, ngay: T.congNgay(ngayMeo, -10), khoan: 'Vôi, phân, vi sinh', tien: '600000' });
      /* Số đo thêm, dùng dãy ngẫu nhiên riêng */
      let g = 41; const ng2 = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648, l2 = b => (ng2() - 0.5) * 2 * b, mot = x => String(+x.toFixed(1));
      for (const x of d.nhatky.filter(y => y.vuId === vuId)) {
        const max = 31.5 + (Number(x.moChieu) - 34) * 0.7 + l2(0.7); Object.assign(x, { ngoaiSang: mot(24.5 + (Number(x.moSang) - 31) * 0.5 + l2(0.8)), ngoaiChieu: mot(max), amSang: String(Math.round(88 + l2(4))), amChieu: String(Math.round(66 + l2(9))) });
        if (!d.troi.some(t => t.ngay === x.ngay)) them('troi', { id: 'ngay-' + x.ngay, ngay: x.ngay, max: +(max + l2(0.5)).toFixed(1), min: +(23 + l2(1.2)).toFixed(1), am: Math.round(79 + l2(6)), mua: x.mua === 'nhỏ' ? 3 : 0 });
      }
      for (const n of [2, 4, 6]) if (n <= denNgay) for (const x of dong) them('nhatky', { vuId, dongId: x.id, ngay: T.congNgay(ngayMeo, n), moChieu: mot(33.2 + (x.he - 6.7) * 1.3 + l2(0.8)) });
      for (const [n, u] of [[-8, 62], [-5, 68], [-2, 61]]) them('nhatky', { vuId, dongId: '', ngay: T.congNgay(ngayMeo, n), nhietU: String(u), ...(n === -2 ? { phRom: '7.6', phNuoc: '6.8', manNuoc: '0.4' } : {}) });
      return vuId;
    };
    vuMot('v1', 'Vụ mẫu đã xong', T.congNgay(homNay, -52), 99, 12, true);
    vuMot('v2', 'Vụ mẫu đang chạy', T.congNgay(homNay, -9), 9, 12, false);
    /* Ảnh ví dụ để xem thử album, mượn từ ảnh mẫu */
    const anh = (vu, n, k, loai, dong = '') => them('anh', { vuId: 'mau-vu-' + vu, dongId: dong && `mau-dong-${vu}d${dong}`, ngay: T.congNgay(d.vu.find(v => v.id === 'mau-vu-' + vu).ngayMeo, n), loai, ghiChu: 'Ảnh ví dụ, không phải ảnh của nhà', du: `anh/${k}.jpg` });
    anh('v1', 0, 'meoRom', 'meo'); anh('v1', 9, 'nu', 'nu', 4); anh('v1', 13, 'cho', 'bup'); anh('v1', 15, 'trung', 'nut', 6); anh('v1', 21, 'bup', 'bup');
    anh('v2', 0, 'meo', 'meo'); anh('v2', 5, 'muc', 'benh', 3); anh('v2', 8, 'nuRom', 'nu', 5); anh('v2', 9, 'nu', '', 7);
    if (coTroi) { // bản xem thử không gọi được dự báo thật
      const ng = Array.from({ length: 8 }, (_, i) => T.congNgay(homNay, i - 1));
      d.troi.push({ id: 'nay', mau: true, ngay: ng, max: [32, 32, 31, 30, 31, 32, 33, 32], min: [22, 22, 21, 20, 21, 22, 22, 23], mua: [0, 0, 24, 6, 0, 0, 0, 2], gio: [18, 20, 32, 24, 18, 16, 18, 20], xs: [], am: [], luc: Date.now(),
        nay: { t: 31.2, am: 72, mua: 0, gio: 9, ma: 2 },
        gio24: (() => { const g = { t: [], nhiet: [], am: [], mua: [], xs: [], ma: [] }, bay = new Date().getHours(); for (let i = 0; i < 72; i++) { const h = i % 24, uot = i >= bay + 4 && i <= bay + 6; g.t.push(T.congNgay(homNay, Math.floor(i / 24)) + 'T' + String(h).padStart(2, '0') + ':00'); g.nhiet.push(Math.round(27 + 5 * Math.sin((h - 9) / 24 * 2 * Math.PI))); g.am.push(75); g.mua.push(uot ? 3 : 0); g.xs.push(uot ? 75 : 10); g.ma.push(uot ? 80 : 2); } return g; })() });
    }
    return d;
  },
};
