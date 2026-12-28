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
    amThap: 60,      // % độ ẩm không khí đo được, tạm đặt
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

  /* LÀM THỬ: hai dòng kề nhau là một cặp, bốc thăm dòng nào làm cách mới.
     Làm vậy thì chỗ đất tốt, chỗ đất xấu chia đều cho cả hai cách. */
  function chiaThu(dongs, soCap, ngau = Math.random) {
    const ra = [];
    for (let i = 0; i < soCap && 2 * i + 1 < dongs.length; i++) { const m = ngau() < 0.5; ra.push({ id: dongs[2 * i].id, moi: m }, { id: dongs[2 * i + 1].id, moi: !m }); }
    return ra;
  }
  /* Xem bài thử của vụ tới đâu: mấy dòng mỗi bên, mấy dòng đã cân riêng, hai bên còn khác nhau ở điểm nào ngoài điều đang thử */
  const KHACNHAU = { noiRom: 'nơi mua rơm', meo: 'nơi mua meo', soMeo: 'số bịch meo', viTriMeo: 'chỗ rải meo', luoi: 'lưới', viSinh: 'vi sinh, phụ gia' };
  function xetThu(d, vu) {
    const q = vu.thu; if (!q || !q.cu || !q.moi) return null;
    const lo = Object.fromEntries((d.rom || []).map(r => [r.id, r])), tat = (d.dong || []).filter(x => !x.xoa && x.vuId === vu.id && (x.nhom === q.cu || x.nhom === q.moi)).map(x => ({ ...x, noiRom: lo[x.romId]?.noi || '' }));
    const nhom = t => tat.filter(x => x.nhom === t), a = nhom(q.cu), b = nhom(q.moi), co = nangSuatDong(d, vu.id).filter(x => x.nhom === q.cu || x.nhom === q.moi), idCan = new Set(co.map(x => x.id));
    const dem = (ds, k) => ds.reduce((m, x) => { const g = String(x[k] ?? '').trim(); m[g] = (m[g] || 0) + 1; return m; }, {});
    const khac = !a.length || !b.length ? [] : Object.keys(KHACNHAU).filter(k => k !== q.truong && !(q.ma === 'meo' && k === 'soMeo')).filter(k => { const p = dem(a, k), r = dem(b, k); return [...new Set([...Object.keys(p), ...Object.keys(r)])].some(g => Math.abs((p[g] || 0) / a.length - (r[g] || 0) / b.length) >= 0.4); }).map(k => KHACNHAU[k]);
    return { ...q, a, b, canA: a.filter(x => idCan.has(x.id)).length, canB: b.filter(x => idCan.has(x.id)).length, khac, ...soSanh(co, 'nhom') };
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
      if (n >= 8 && n <= 11 && !vu.ngayNu) them('nhac', 'Vạch áo rơm xem có nụ chưa', `Ngày ${n} sau xuống meo, nụ thường ra vào ngày 8–12.`);
      if (n >= 12 && n <= 26) them('nhac', 'Hái sáng và chiều, lúc nấm còn hình trứng', 'Cân rồi ghi vào mục Hái nấm.');
      if (n >= 27 && n <= 40) them('nhac', 'Dọn bã rơm và gốc nấm, xử lý nền', 'Bã để lâu là chỗ ở của mốc và côn trùng. Dọn xong thì bấm Kết thúc vụ.');
      if (!nhatky.some(x => !x.xoa && x.vuId === vu.id && x.ngay === homNay) && n <= 33) them('nhac', 'Hôm nay chưa ghi số liệu', 'Bấm nút Nói để ghi, khoảng một phút.');
    }

    /* Số đo thêm: độ ẩm không khí, đống ủ, nước */
    const moiNhat = (...ks) => { for (const x of [...gan].reverse()) for (const k of ks) if (T.so(x[k]) !== null) return T.so(x[k]); return null; };
    const amKK = moiNhat('amChieu', 'amSang'), u = moiNhat('nhietU'), ph = moiNhat('phNuoc');
    if (n !== null && n >= 1 && n <= 26 && amKK !== null && amKK < ng.amThap && !sapMua) them('nhac', 'Không khí khô, giữ ẩm quanh dòng', `Độ ẩm đo được ${T.viet(amKK, 0)} %. Tài liệu ghi nấm rơm hợp với 70–90 %.`);
    if (vu.uBatDau && !vu.uXong && !(n >= 0 && n !== null) && u !== null && T.soNgay(vu.uBatDau, homNay) >= 3 && u < 55) them('nhac', 'Đống ủ chưa đủ nóng, xem lại độ ẩm và gói kín', `Đo được ${T.viet(u, 0)} °C. Giữa đống thường nóng 65–70 °C khi tới lúc đảo.`);
    if (ph !== null && (ph < 6 || ph > 8.5)) them('nhac', 'Xem lại nước tưới', `pH nước đo được ${T.viet(ph)}. Tơ nấm mọc tốt ở khoảng pH 6–8.`);
    if (ganMua) them('gap', 'Sắp mưa, che dòng nấm và hoãn tưới', `Dự báo ${dotMua.dong ? 'mưa dông' : 'mưa'} ${dotMua.chu}, khả năng ${dotMua.xs} %.`);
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

  /* ---------- MÔI TRƯỜNG VÀ NẤM ---------- */
  /* Những thứ đo được. tot: khoảng tốt theo tài liệu (nguồn ở phần Tài liệu), null là chưa có mức chuẩn */
  const THONGSO = [
    { ten: 'Nhiệt độ mô', k: ['moSang', 'moChieu'], dv: '°C', hinh: 'do', tot: [30, 35], tu: 1, den: 26 },
    { ten: 'Nhiệt độ ngoài trời', k: ['ngoaiSang', 'ngoaiChieu'], dv: '°C', hinh: 'ngoai', tot: [25, 40], loai: 'Nấm chịu được', tu: 0, den: 33 },
    { ten: 'Độ ẩm không khí', k: ['amSang', 'amChieu'], dv: '%', hinh: 'doam', tot: [70, 90], tu: 0, den: 33 },
    { ten: 'Nhiệt độ đống ủ', k: ['nhietU'], dv: '°C', hinh: 'u', tot: null, ghi: 'giữa đống thường 65–70 °C khi tới lúc đảo' },
    { ten: 'pH rơm', k: ['phRom'], dv: '', hinh: 'ph', tot: [6, 8] },
    { ten: 'pH nước tưới', k: ['phNuoc'], dv: '', hinh: 'ph', tot: null, ghi: 'tơ nấm hợp với môi trường pH 6–8' },
    { ten: 'Độ mặn nước', k: ['manNuoc'], dv: '‰', hinh: 'man', tot: null, ghi: 'chưa tìm được mức chuẩn cho nấm rơm' },
  ];
  function moiTruong(vu, nk) {
    const cua = nk.filter(x => !x.xoa && x.vuId === vu.id), n = x => vu.ngayMeo ? T.soNgay(vu.ngayMeo, x.ngay) : null;
    return THONGSO.map(t => {
      const v = cua.filter(x => t.tu === undefined || n(x) === null || (n(x) >= t.tu && n(x) <= t.den)).flatMap(x => t.k.map(k => T.so(x[k]))).filter(x => x !== null);
      return { ...t, n: v.length, tb: trungBinh(v), min: v.length ? Math.min(...v) : null, max: v.length ? Math.max(...v) : null, dat: t.tot && v.length ? v.filter(x => x >= t.tot[0] && x <= t.tot[1]).length / v.length * 100 : null };
    }).filter(t => t.n);
  }

  /* QUAN HỆ GIỮA HAI SỐ ĐO: kẻ một đường thẳng đi gần các chấm nhất.
     doc: x tăng 1 thì y đổi bao nhiêu. r: các chấm bám đường tới đâu (0 là rời rạc, 1 hoặc -1 là thẳng hàng).
     may: khả năng chỉ do may rủi, tính bằng cách xáo bừa y rồi xem r có lớn được như vậy không. saiSo: chấm lệch đường trung bình bao nhiêu */
  function quanHe(cap, lan = 2000) {
    const n = cap.length; if (n < 3) return null;
    const mx = trungBinh(cap.map(p => p.x)), my = trungBinh(cap.map(p => p.y)), xs = cap.map(p => p.x - mx), ys = cap.map(p => p.y - my), sxx = xs.reduce((a, b) => a + b * b, 0), syy = ys.reduce((a, b) => a + b * b, 0);
    if (sxx < 1e-9 || syy < 1e-9) return null;
    const sxy = xs.reduce((a, b, i) => a + b * ys[i], 0), r = sxy / Math.sqrt(sxx * syy), doc = sxy / sxx, cat = my - doc * mx;
    let h = 20271, dem = 0; const ngau = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648, y = [...ys];
    for (let k = 0; k < lan; k++) { for (let i = n - 1; i > 0; i--) { const j = Math.floor(ngau() * (i + 1)); [y[i], y[j]] = [y[j], y[i]]; } if (Math.abs(xs.reduce((a, b, i) => a + b * y[i], 0)) >= Math.abs(sxy) - 1e-9) dem++; }
    return { n, r, doc, cat, may: dem / lan, saiSo: Math.sqrt(cap.reduce((a, p) => a + (p.y - cat - doc * p.x) ** 2, 0) / Math.max(1, n - 2)) };
  }
  const DUCAP = 8; // ít hơn 8 cặp số thì chưa nói gì

  /* Trời và mô. Ưu tiên số nhà tự đo cùng buổi; không có thì dùng nhiệt độ cao nhất ngày của dự báo với mô buổi chiều */
  function troiVaMo(vu, nk, lichSu = []) {
    const theo = {}, ngoai = {};
    for (const x of nk) {
      if (x.xoa || x.vuId !== vu.id || !vu.ngayMeo) continue; const n = T.soNgay(vu.ngayMeo, x.ngay); if (n < 1 || n > 26) continue;
      for (const b of ['Sang', 'Chieu']) { const m = T.so(x['mo' + b]), t = T.so(x['ngoai' + b]), k = x.ngay + b; if (m !== null) (theo[k] ||= []).push(m); if (t !== null) (ngoai[k] ||= []).push(t); }
    }
    /* Sáng luôn mát, chiều luôn nóng. Trộn hai buổi thì đường kẻ chỉ cho thấy sáng khác chiều, nên chỉ lấy một buổi, buổi nào nhiều số hơn */
    const capBuoi = b => Object.keys(theo).filter(k => k.endsWith(b) && ngoai[k]).map(k => ({ x: trungBinh(ngoai[k]), y: trungBinh(theo[k]), ten: k })), sang = capBuoi('Sang'), chieu = capBuoi('Chieu'), buoi = sang.length > chieu.length ? 'sáng' : 'chiều', doTay = buoi === 'sáng' ? sang : chieu;
    const max = Object.fromEntries(lichSu.map(t => [t.ngay, t.max])), duBao = Object.keys(theo).filter(k => k.endsWith('Chieu') && T.so(max[k.slice(0, 10)]) !== null).map(k => ({ x: max[k.slice(0, 10)], y: trungBinh(theo[k]), ten: k }));
    return { doTay, buoi, duBao, qh: doTay.length >= DUCAP ? quanHe(doTay) : null, qhDuBao: duBao.length >= DUCAP ? quanHe(duBao) : null };
  }
  /* Đoán mô chiều mai từ dự báo. Chỉ đoán khi các ngày trước cho thấy mô đi theo trời khá rõ */
  function doanMo(tm, maxMai) {
    const q = tm.qhDuBao; if (!q || q.may >= 0.05 || q.r < 0.5 || maxMai === null || maxMai === undefined) return null;
    const xs = tm.duBao.map(p => p.x); if (maxMai < Math.min(...xs) - 1.5 || maxMai > Math.max(...xs) + 1.5) return null; // trời khác hẳn những ngày đã ghi thì thôi
    return { mo: q.cat + q.doc * maxMai, lech: Math.max(1, 1.5 * q.saiSo), max: maxMai };
  }
  /* Từng dòng: nhiệt độ mô lúc nuôi tơ (ngày 1 đến 7) và năng suất của chính dòng đó */
  function moVaNangSuat(vu, d) {
    if (!vu.ngayMeo) return { cap: [], qh: null };
    const mo = {}; for (const x of d.nhatky || []) { if (x.xoa || x.vuId !== vu.id || !x.dongId) continue; const n = T.soNgay(vu.ngayMeo, x.ngay); if (n < 1 || n > 7) continue; for (const k of ['moSang', 'moChieu']) if (T.so(x[k]) !== null) (mo[x.dongId] ||= []).push(T.so(x[k])); }
    const cap = nangSuatDong(d, vu.id).filter(x => mo[x.id]?.length >= 2).map(x => ({ x: trungBinh(mo[x.id]), y: x.nangSuat, ten: 'Dòng ' + x.ten }));
    return { cap, qh: cap.length >= DUCAP ? quanHe(cap) : null };
  }
  /* Mỗi lần thấy bệnh: ba ngày trước đó mô, độ ẩm, mưa và rơm ra sao */
  function truocBenh(vu, nk, lichSu = []) {
    const cua = nk.filter(x => !x.xoa && x.vuId === vu.id), da = new Set();
    return cua.filter(x => x.laThuong).sort((a, b) => a.ngay.localeCompare(b.ngay)).filter(x => { const k = x.laThuong + x.ngay + (x.dongId || ''); return !da.has(k) && da.add(k); }).map(x => {
      const trong = y => { const k = T.soNgay(y, x.ngay); return k >= 0 && k <= 3; }, gan = cua.filter(y => trong(y.ngay) && (!y.dongId || y.dongId === x.dongId)), so = (...ks) => gan.flatMap(y => ks.map(k => T.so(y[k]))).filter(v => v !== null);
      const mo = so('moSang', 'moChieu'), am = so('amSang', 'amChieu'), ls = lichSu.filter(t => trong(t.ngay)), mua = ls.map(t => T.so(t.mua)).filter(v => v !== null), amTroi = ls.map(t => T.so(t.am)).filter(v => v !== null);
      return { x, mo: trungBinh(mo), am: trungBinh(am.length ? am : amTroi), mua: mua.length ? mua.reduce((a, b) => a + b, 0) : null, uot: gan.filter(y => y.am === 'ướt').length, kho: gan.filter(y => y.am === 'khô').length };
    });
  }

  return { THONGSO, moiTruong, quanHe, troiVaMo, doanMo, moVaNangSuat, truocBenh, DUCAP, NGUONG, MOC, GIAIDOAN, giaiDoan, trungBinh, kgRomDong, tongKet, nangSuatDong, mayRui, soSanh, chiaThu, xetThu, canhBao };
})();
if (typeof module !== 'undefined') module.exports = PhanTich;
