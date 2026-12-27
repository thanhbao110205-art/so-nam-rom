/* THỜI TIẾT: lấy dự báo miễn phí của Open-Meteo (không cần đăng ký). Mất mạng thì dùng bản lưu gần nhất. */
'use strict';
const ThoiTiet = {
  async lay(viTri, soNgayQua = 3) {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + viTri.lat + '&longitude=' + viTri.lon +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max' +
      '&hourly=relative_humidity_2m&current=temperature_2m,relative_humidity_2m,precipitation' +
      '&timezone=Asia%2FHo_Chi_Minh&forecast_days=7&past_days=' + Math.min(92, Math.max(1, soNgayQua));
    const r = await fetch(u);
    if (!r.ok) throw new Error('Dự báo trả lỗi ' + r.status);
    return this.gon(await r.json());
  },
  gon(j) {
    const d = j.daily, h = j.hourly;
    const am = d.time.map(ng => {
      const v = h ? h.time.map((t, i) => t.startsWith(ng) ? h.relative_humidity_2m[i] : null).filter(x => x !== null) : [];
      return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
    });
    return {
      ngay: d.time, max: d.temperature_2m_max, min: d.temperature_2m_min, mua: d.precipitation_sum,
      xs: d.precipitation_probability_max, gio: d.wind_gusts_10m_max, am,
      nay: j.current ? { t: j.current.temperature_2m, am: j.current.relative_humidity_2m, mua: j.current.precipitation } : null,
      luc: Date.now(),
    };
  },
};
if (typeof module !== 'undefined') module.exports = ThoiTiet;
