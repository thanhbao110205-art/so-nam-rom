/* ĐỒNG BỘ: gửi dữ liệu trong máy về Google Sheet của nhà và lấy phần máy khác đã ghi.
   Địa chỉ và mã nhà do người dùng nhập trong Cài đặt, không nằm trong mã nguồn. */
'use strict';
const DongBo = {
  async goi(cd, than) {
    // Gửi dạng chữ thường để Google Apps Script nhận được mà không bị trình duyệt chặn
    const r = await fetch(cd.url, { method: 'POST', body: JSON.stringify({ ma: cd.ma, ...than }), redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.loi || 'Google Sheet không nhận');
    return j;
  },
  async chay(cd) {
    const gui = {}; let soGui = 0, soNhan = 0;
    for (const b of Kho.BANG) {
      if (b === 'anh' || b === 'troi') continue;
      const cho = (await Kho.tatCa(b)).filter(x => x.choGui);
      if (cho.length) gui[b] = cho.map(({ choGui, ...x }) => x);
    }
    const j = await this.goi(cd, { viec: 'dongbo', gui, tu: cd.moc || 0 });
    for (const [b, ds] of Object.entries(gui)) {
      // Chỉ bỏ dấu "chờ gửi" nếu trong lúc gửi không ai sửa bản đó
      const xong = [];
      for (const x of ds) { const m = await Kho.lay(b, x.id); if (m && m.capNhat === x.capNhat) xong.push({ ...m, choGui: false }); soGui++; }
      await Kho.ghiTho(b, xong);
    }
    for (const [b, ds] of Object.entries(j.nhan || {})) if (Kho.BANG.includes(b)) soNhan += await Kho.gop(b, ds, true);
    for (const a of (await Kho.tatCa('anh')).filter(x => x.choGui)) {
      const { choGui, ...x } = a;
      const k = await this.goi(cd, { viec: 'anh', anh: x });
      const m = await Kho.lay('anh', a.id);
      if (m && m.capNhat === a.capNhat) await Kho.ghiTho('anh', [{ ...m, link: k.link || m.link || '', choGui: false }]);
      soGui++;
    }
    return { moc: j.moc, soGui, soNhan };
  },
};
