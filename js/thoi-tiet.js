/* THỜI TIẾT: lấy số lúc này và dự báo miễn phí của Open-Meteo (không cần đăng ký). Mất mạng thì dùng bản lưu gần nhất.
   Số "lúc này" do mô hình thời tiết tính ra, không phải máy đo đặt ở nền nấm. */
'use strict';
const ThoiTiet = {
  /* lui: lấy thêm mấy ngày đã qua, để bù những ngày không mở trang. homNay dạng 2027-01-04 */
  async lay(viTri, lui = 1, homNay = '') {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + viTri.lat + '&longitude=' + viTri.lon +
      '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m' +
      '&hourly=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code' +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max' +
      '&timezone=Asia%2FHo_Chi_Minh&forecast_days=7&past_days=' + Math.max(1, Math.min(92, Math.round(lui) || 1));
    const r = await fetch(u, globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(20000) } : {}); // mạng yếu quá 20 giây thì thôi, lần sau lấy lại
    if (!r.ok) throw new Error(r.status === 429 ? 'Nơi cho số thời tiết đang quá tải' : 'Nơi cho số thời tiết báo lỗi ' + r.status);
    return this.gon(await r.json(), homNay);
  },
  /* Chỉ giữ phần cần dùng: bảy ngày, và từng giờ của hôm nay, ngày mai, ngày mốt */
  gon(j, homNay = '') {
    const d = j.daily, h = j.hourly, c = j.current, i0 = Math.max(0, d.time.indexOf(homNay) < 0 ? 0 : d.time.indexOf(homNay) - 1), hn = d.time[i0 + 1];
    const tu = Math.max(0, h ? h.time.indexOf(hn + 'T00:00') : 0), cat = a => (a || []).slice(tu, tu + 72), tuQua = a => (a || []).slice(i0);
    /* Độ ẩm trung bình của từng ngày, tính từ số từng giờ */
    const am = {}; if (h) h.time.forEach((t, i) => { const v = h.relative_humidity_2m?.[i]; if (v !== null && v !== undefined) (am[t.slice(0, 10)] ||= []).push(v); });
    const lichSu = d.time.map((ngay, i) => ({ ngay, max: d.temperature_2m_max?.[i] ?? null, min: d.temperature_2m_min?.[i] ?? null, mua: d.precipitation_sum?.[i] ?? null, am: am[ngay] ? Math.round(am[ngay].reduce((a, b) => a + b, 0) / am[ngay].length) : null })).slice(0, i0 + 2);
    return {
      lichSu, ngay: tuQua(d.time), max: tuQua(d.temperature_2m_max), min: tuQua(d.temperature_2m_min), mua: tuQua(d.precipitation_sum),
      xs: tuQua(d.precipitation_probability_max), gio: tuQua(d.wind_gusts_10m_max),
      nay: c ? { t: c.temperature_2m, am: c.relative_humidity_2m, mua: c.precipitation, gio: c.wind_speed_10m, ma: c.weather_code } : null,
      gio24: h ? { t: cat(h.time), nhiet: cat(h.temperature_2m), am: cat(h.relative_humidity_2m), mua: cat(h.precipitation), xs: cat(h.precipitation_probability), ma: cat(h.weather_code) } : null,
      luc: Date.now(),
    };
  },
  /* Vị trí của giờ hiện tại trong bảng từng giờ */
  viTriGio(t, luc) {
    const hai = x => String(x).padStart(2, '0');
    return t?.gio24 ? t.gio24.t.indexOf(`${luc.getFullYear()}-${hai(luc.getMonth() + 1)}-${hai(luc.getDate())}T${hai(luc.getHours())}:00`) : -1;
  },
  /* Trời lúc này. Số lấy quá một giờ thì thay bằng dự báo của đúng giờ này và đánh dấu là số cũ */
  bayGio(t, luc = new Date()) {
    if (!t) return null;
    if (t.nay && t.nay.ma !== undefined && luc - t.luc < 36e5) return { ...t.nay, cu: false };
    const i = this.viTriGio(t, luc); if (i < 0) return null;
    const g = t.gio24; return { t: g.nhiet[i], am: g.am[i], mua: g.mua[i + 1] ?? 0, gio: null, ma: g.ma[i], cu: true };
  },
  /* Mười hai giờ tới. Lượng mưa ghi ở 16:00 là mưa từ 15 đến 16 giờ */
  gioToi(t, luc = new Date(), so = 12) {
    const i = this.viTriGio(t, luc); if (i < 0) return [];
    const g = t.gio24, ra = [];
    for (let k = i + 1; k <= i + so && k < g.t.length; k++) { const den = Number(g.t[k].slice(11, 13)); ra.push({ tu: (den + 23) % 24, den, nhiet: g.nhiet[k], mm: g.mua[k] ?? 0, xs: g.xs[k] ?? 0, ma: g.ma[k] }); }
    return ra;
  },
  /* 1 thành "1 giờ khuya", 14 thành "2 giờ chiều" */
  gioNoi: h => h === 0 ? '12 giờ khuya' : h < 4 ? h + ' giờ khuya' : h < 11 ? h + ' giờ sáng' : h < 13 ? h + ' giờ trưa' : h < 18 ? h - 12 + ' giờ chiều' : h - 12 + ' giờ tối',
  /* Đợt mưa gần nhất trong mười hai giờ tới, hoặc null. cach là số giờ nữa thì bắt đầu */
  sapMua(t, luc = new Date()) {
    const g = this.gioToi(t, luc), co = x => (x.xs >= 50 && x.mm >= 0.2) || x.mm >= 1, a = g.findIndex(co);
    if (a < 0) return null;
    let b = a; while (g[b + 1] && co(g[b + 1])) b++;
    const dot = g.slice(a, b + 1);
    return { chu: `từ ${this.gioNoi(g[a].tu)} đến ${this.gioNoi(g[b].den)}`, tu: g[a].tu, den: g[b].den, cach: a, xs: Math.max(...dot.map(x => x.xs)), mm: Math.round(dot.reduce((s, x) => s + x.mm, 0) * 10) / 10, dong: dot.some(x => x.ma >= 95) };
  },
  /* Mã thời tiết quốc tế đổi ra lời và tên hình trong hinh-mau.js */
  moTa(ma, gio = 12) {
    const dem = gio >= 18 || gio < 6, mau = ma >= 95 ? 'set' : ma === 65 || ma === 82 ? 'mualon' : ma >= 61 ? 'muavua' : ma >= 51 ? 'muanho' : ma >= 45 ? 'suong' : ma === 3 ? 'may' : ma >= 1 ? (dem ? 'dem' : 'nangmay') : dem ? 'trang' : 'nang';
    return { chu: this.loiTa(ma, dem), mau };
  },
  loiTa(ma, dem) {
    if (ma >= 95) return 'Mưa dông';
    if (ma >= 80) return ma === 82 ? 'Mưa rào lớn' : 'Mưa rào';
    if (ma >= 61) return ma >= 65 ? 'Mưa lớn' : 'Có mưa';
    if (ma >= 51) return 'Mưa phùn';
    if (ma >= 45) return 'Sương mù';
    if (ma === 3) return 'Nhiều mây';
    if (ma === 2) return 'Có mây';
    return dem ? 'Trời quang' : 'Trời nắng';
  },
};
if (typeof module !== 'undefined') module.exports = ThoiTiet;
