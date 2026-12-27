/* PHÂN TÍCH: mọi phép tính nằm ở đây, tách khỏi giao diện để dễ kiểm tra. */
'use strict';
const PhanTich = (() => {
  const T = typeof TienIch !== 'undefined' ? TienIch : require('./tien-ich.js');

  /* Ngưỡng ban đầu, lấy từ tài liệu trong Thư viện. Sửa được trong Cài đặt. */
  const NGUONG = {
    moThap: 28,      // dưới mức này khi nuôi tơ thì phủ thêm (Khuyến nông TP.HCM)
    moTotTu: 30, moTotDen: 35,
    moCao: 40,       // trên mức này thì mở bớt áo (VUSTA, Khuyến nông TP.HCM)
    demLanh: 22,     // tạm đặt, cần chỉnh theo thực tế
    truaNong: 36,    // tạm đặt
    muaLon: 20,      // mm một ngày, tạm đặt
    gioManh: 40,     // km/h gió giật, tạm đặt
  };

  /* Các mốc năng suất để so, đơn vị kg nấm tươi trên 100 kg rơm khô */
  const MOC = [
    { kg: 3.5, ten: 'Khảo sát 180 hộ trồng ngoài trời, Hậu Giang (2017)' },
    { kg: 7.5, ten: 'Cục Trồng trọt, mức giữa của khoảng 5–10 (2023)' },
    { kg: 9, ten: 'IRRI, trồng ngoài trời, mức giữa của khoảng 8–10 (2024)' },
  ];

  const GIAIDOAN = [
    { tu: -99, den: -1, ten: 'Chờ xuống meo' },
    { tu: 0, den: 0, ten: 'Chất dòng, xuống meo' },
    { tu: 1, den: 7, ten: 'Nuôi tơ' },
    { tu: 8, den: 11, ten: 'Ra nụ' },
    { tu: 12, den: 18, ten: 'Hái đợt 1' },
    { tu: 19, den: 26, ten: 'Hái đợt 2' },
    { tu: 27, den: 33, ten: 'Dọn vụ' },
    { tu: 34, den: 9999, ten: 'Đã qua kỳ hái' },
  ];
  const giaiDoan = n => GIAIDOAN.find(g => n >= g.tu && n <= g.den);

  const trungBinh = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

  /* Khối lượng rơm khô của một dòng = số cuộn × kg mỗi cuộn của lô rơm đó */
  function kgRomDong(dong, lo) {
    const kg = lo && T.so(lo.kgCuon) ? T.so(lo.kgCuon) : 20; // 20 kg là mức giữa của 18–23 kg (ĐH Cần Thơ, 2021)
    return T.so(dong.soCuon) ? T.so(dong.soCuon) * kg : null;
  }

  /* Tổng kết một vụ */
  function tongKet(vu, d) {
    const cua = b => (d[b] || []).filter(x => x.vuId === vu.id && !x.xoa);
    const rom = cua('rom'), dong = cua('dong'), hai = cua('hai'), chi = cua('chi'), nk = cua('nhatky');
    const kgNam = hai.reduce((s, h) => s + (T.so(h.kg) || 0), 0);
    const thu = hai.reduce((s, h) => s + (T.so(h.kg) || 0) * (T.so(h.gia) ?? T.so(vu.giaBan) ?? 0), 0);
    const thieuGia = hai.some(h => T.so(h.kg) && T.so(h.gia) === null && T.so(vu.giaBan) === null);
    const tienRom = rom.reduce((s, r) => s + (T.so(r.soCuon) || 0) * (T.so(r.gia) || 0), 0);
    const tienNen = T.so(vu.nenGia) || 0;
    const tienKhac = chi.reduce((s, c) => s + (T.so(c.tien) || 0), 0);
    const tongChi = tienRom + tienNen + tienKhac;
    let kgRom = rom.reduce((s, r) => s + (T.so(r.soCuon) || 0) * (T.so(r.kgCuon) || 20), 0);
    if (!kgRom) kgRom = dong.reduce((s, x) => s + (kgRomDong(x, null) || 0), 0);
    const mo = nk.flatMap(x => [T.so(x.moSang), T.so(x.moChieu)]).filter(x => x !== null);
    const ngayGhi = new Set(nk.map(x => x.ngay)).size;
    return {
      kgNam, thu, thieuGia, tongChi, tienRom, tienNen, tienKhac, lai: thu - tongChi, kgRom,
      nangSuat: kgRom ? kgNam / kgRom * 100 : null,
      moTB: trungBinh(mo), soLanDo: mo.length, ngayGhi, soDong: dong.length,
      ngayHaiDau: hai.map(h => h.ngay).sort()[0] || null,
      uocKgCuon: rom.some(r => T.so(r.soCuon) && !T.so(r.kgCuon)),
    };
  }

  /* Năng suất từng dòng, chỉ tính dòng có cân nấm riêng và có số cuộn rơm */
  function nangSuatDong(d, vuId) {
    const lo = Object.fromEntries((d.rom || []).map(r => [r.id, r]));
    return (d.dong || []).filter(x => !x.xoa && (!vuId || x.vuId === vuId)).map(x => {
      const kgRom = kgRomDong(x, lo[x.romId]);
      const hai = (d.hai || []).filter(h => !h.xoa && h.dongId === x.id);
      const kg = hai.reduce((s, h) => s + (T.so(h.kg) || 0), 0);
      return { ...x, kgRom, kg, coHai: hai.length > 0, nangSuat: kgRom && hai.length ? kg / kgRom * 100 : null, noiRom: lo[x.romId]?.noi || '' };
    }).filter(x => x.nangSuat !== null);
  }

  /* So hai nhóm bằng cách xáo ngẫu nhiên: nếu xáo bừa mà vẫn hay ra chênh lệch lớn như vậy
     thì chênh lệch đó có thể chỉ do may rủi. Trả về xác suất do may rủi (0 đến 1). */
  function mayRui(a, b, lan = 4000) {
    const tat = [...a, ...b], goc = Math.abs(trungBinh(a) - trungBinh(b));
    let h = 20271; const ngau = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648;
    let dem = 0;
    for (let k = 0; k < lan; k++) {
      for (let i = tat.length - 1; i > 0; i--) { const j = Math.floor(ngau() * (i + 1)); [tat[i], tat[j]] = [tat[j], tat[i]]; }
      if (Math.abs(trungBinh(tat.slice(0, a.length)) - trungBinh(tat.slice(a.length))) >= goc - 1e-9) dem++;
    }
    return dem / lan;
  }

  /* So sánh theo một yếu tố: nhóm thử, nguồn rơm, vị trí meo, lưới */
  function soSanh(dongs, truong) {
    const nhom = {};
    for (const x of dongs) { const k = (x[truong] || '').trim(); if (k) (nhom[k] ||= []).push(x.nangSuat); }
    const ds = Object.entries(nhom).map(([ten, v]) => ({ ten, n: v.length, tb: trungBinh(v), min: Math.min(...v), max: Math.max(...v), v }))
      .sort((p, q) => q.tb - p.tb);
    let ket = null;
    if (ds.length >= 2) {
      const [p, q] = ds;
      if (p.n < 5 || q.n < 5) ket = { muc: 'thieu', chu: `Chưa đủ dữ liệu để kết luận. Cần ít nhất 5 dòng mỗi nhóm, hiện có ${p.n} và ${q.n}.` };
      else {
        const pr = mayRui(p.v, q.v), hon = (p.tb / q.tb - 1) * 100;
        ket = pr < 0.05
          ? { muc: 'ro', pr, chu: `"${p.ten}" hơn "${q.ten}" khoảng ${T.viet(hon, 0)} %. Chênh lệch này khó là do may rủi. Nên thử lại một vụ nữa cho chắc.` }
          : { muc: 'chua', pr, chu: `"${p.ten}" đang nhỉnh hơn, nhưng chênh lệch còn nhỏ so với độ dao động giữa các dòng, chưa kết luận được.` };
      }
    }
    return { ds, ket };
  }

  /* CẢNH BÁO: ghép ngày của vụ, số đo gần nhất và dự báo thời tiết thành việc cần làm.
     muc: 'gap' làm ngay, 'nhac' việc nên làm, 'biet' thông tin */
  function canhBao({ vu, homNay, nhatky = [], troi = null, sapMua: dotMua = null, ng = NGUONG, tenDong = () => '' }) {
    const ra = [], them = (muc, chu, vi) => ra.push({ muc, chu, vi });
    const n = vu.ngayMeo ? T.soNgay(vu.ngayMeo, homNay) : null;
    const thang = Number(homNay.split('-')[1]);
    const gan = nhatky.filter(x => !x.xoa && x.vuId === vu.id && T.soNgay(x.ngay, homNay) >= 0 && T.soNgay(x.ngay, homNay) <= 1)
      .sort((a, b) => (a.ngay + (a.capNhat || 0)).localeCompare(b.ngay + (b.capNhat || 0)));
    /* Mỗi dòng nấm lấy số mới nhất của riêng nó, để đo dòng sau không che mất dòng trước đang nóng */
    const doMo = {}, doAm = {};
    for (const x of gan) {
      const t = T.so(x.moChieu) ?? T.so(x.moSang), k = x.dongId || ''; // có số buổi chiều thì đó là số mới nhất
      if (t !== null) doMo[k] = t;
      if (x.am) doAm[k] = x.am;
    }
    const ke = ds => { const c = ds.join(', '); return c[0].toUpperCase() + c.slice(1); };
    const moNao = dk => Object.entries(doMo).filter(([, t]) => dk(t)).map(([k, t]) => `${(k && tenDong(k) || 'mô').toLowerCase()} đo được ${T.viet(t)} °C`);
    const amNao = am => Object.keys(doAm).filter(k => doAm[k] === am).map(k => (k && tenDong(k) || 'cả nền').toLowerCase());

    /* Mưa hôm nay và ngày mai theo dự báo */
    const i = troi && troi.ngay ? troi.ngay.indexOf(homNay) : -1, mai = i < 0 ? -1 : Math.min(i + 1, troi.ngay.length - 1);
    const mua = i < 0 ? 0 : Math.max(troi.mua[i] ?? 0, troi.mua[mai] ?? 0), ganMua = dotMua && dotMua.cach <= 3, sapMua = ganMua || (i >= 0 && mua >= ng.muaLon);

    if (n === null || n < 0) {
      if (vu.uBatDau && !vu.uXong) {
        const u = T.soNgay(vu.uBatDau, homNay);
        if (u >= 3 && !vu.uDao1) them('nhac', 'Tới lúc đảo rơm lần 1', `Đống ủ được ${u} ngày. Thường đảo sau 3–4 ngày, khi giữa đống nóng 65–70 °C.`);
        else if (u >= 6 && !vu.uDao2) them('nhac', 'Xem lại đống ủ, đảo lần 2 nếu rơm còn cứng', `Đống ủ được ${u} ngày.`);
        if (u >= 6) them('biet', 'Rơm ủ đủ lâu sẽ bớt chất kìm tơ nấm', 'Rơm ủ 6–8 ngày gần như hết chất kìm tơ (nghiên cứu 2025). Xong khi rơm mềm, thơm, hết mùi khai và chua.');
      }
    } else {
      const nong = moNao(t => t > ng.moCao), nguoi = moNao(t => t < ng.moThap), uot = amNao('ướt'), kho = amNao('khô');
      if (nong.length) them('gap', 'Mở bớt áo rơm cho mô thoát nhiệt', `${ke(nong)}. Mức cần mở áo là trên ${T.viet(ng.moCao)} °C.`);
      if (nguoi.length && n <= 11) them('gap', 'Phủ thêm rơm, chắn gió cho mô ấm lại', `${ke(nguoi)}. Mức cần phủ thêm là dưới ${T.viet(ng.moThap)} °C.`);
      if (uot.length) them('nhac', 'Ngưng tưới, tháo bớt áo cho ráo', `${ke(uot)}: lần bóp rơm gần nhất ra nước thành dòng.`);
      if (kho.length && !sapMua) { // sắp mưa lớn thì đã có lời nhắc hoãn tưới
        if (n >= 4) them('nhac', 'Tưới nhẹ lúc sáng sớm hoặc chiều mát', `${ke(kho)}: lần bóp rơm gần nhất thấy khô.`);
        else them('nhac', 'Phun ẩm quanh dòng, đừng tưới thẳng lên meo', `${ke(kho)}: rơm khô nhưng meo mới xuống dưới 4 ngày.`);
      }
      if (n >= 1 && n <= 3 && !kho.length) them('biet', 'Ba ngày đầu thường chưa tưới', 'Giữ kín để meo bắt vào rơm.');
      if (n >= 8 && n <= 11) them('nhac', 'Vạch áo rơm xem có nụ chưa', `Ngày ${n} sau xuống meo, nụ thường ra vào ngày 8–12.`);
      if (n >= 12 && n <= 26) them('nhac', 'Hái sáng và chiều, lúc nấm còn hình trứng', 'Cân rồi ghi vào mục Hái nấm.');
      if (n >= 27 && n <= 40) them('nhac', 'Dọn bã rơm và gốc nấm, xử lý nền', 'Bã để lâu là chỗ ở của mốc và côn trùng. Dọn xong thì bấm Kết thúc vụ.');
      if (!nhatky.some(x => !x.xoa && x.vuId === vu.id && x.ngay === homNay) && n <= 33) them('nhac', 'Hôm nay chưa ghi số liệu', 'Bấm nút Ghi hôm nay, khoảng một phút.');
    }

    if (ganMua) them('gap', 'Sắp mưa, che dòng nấm và hoãn tưới', `Dự báo ${dotMua.dong ? 'mưa dông' : 'mưa'} khoảng ${dotMua.tu} đến ${dotMua.den} giờ, khả năng ${dotMua.xs} %.`);
    if (i >= 0) {
      const ngayMua = (troi.mua[mai] ?? 0) > (troi.mua[i] ?? 0) ? 'ngày mai' : 'hôm nay';
      if (sapMua && !ganMua) them('gap', `Che dòng nấm, khơi rãnh, hoãn tưới`, `Dự báo ${ngayMua} mưa khoảng ${T.viet(mua, 0)} mm.`);
      if (n !== null && n >= 0 && n <= 11 && (troi.min[mai] ?? 99) < ng.demLanh) them('nhac', 'Tối nay đậy rơm dày hơn, chắn gió', `Dự báo đêm xuống ${T.viet(troi.min[mai])} °C.`);
      if (n !== null && n >= 0 && (troi.max[i] ?? 0) >= ng.truaNong) them('nhac', 'Trưa nay đo lại nhiệt độ mô', `Trời nóng tới ${T.viet(troi.max[i], 0)} °C.`);
      if ((troi.gio?.[i] ?? 0) >= ng.gioManh) them('nhac', 'Chằn lại áo rơm và lưới', `Gió giật tới ${T.viet(troi.gio[i], 0)} km/h.`);
    }
    if (thang === 12 || thang <= 5) them('biet', 'Mùa khô: thử độ mặn nước kênh trước khi tưới', 'Nhiều vùng ở miền Tây có nguy cơ nước mặn từ tháng 12 đến tháng 5.');
    if (thang === 10 || (thang === 9 && Number(homNay.slice(8)) > 20)) them('biet', 'Mùa triều cường: coi chừng ngập nền', 'Tháng 10/2024 có nơi ở miền Tây được cảnh báo ngập 4–7 ngày.');
    const thuTu = { gap: 0, nhac: 1, biet: 2 };
    return ra.sort((a, b) => thuTu[a.muc] - thuTu[b.muc]);
  }

  return { NGUONG, MOC, GIAIDOAN, giaiDoan, trungBinh, kgRomDong, tongKet, nangSuatDong, mayRui, soSanh, canhBao };
})();
if (typeof module !== 'undefined') module.exports = PhanTich;
