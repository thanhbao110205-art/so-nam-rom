/* KHO: cất dữ liệu ngay trong điện thoại (IndexedDB), nên mất mạng vẫn ghi được.
   Mỗi bản ghi có: id, capNhat (lúc sửa cuối), nguoi (ai ghi), xoa (đã xóa chưa), choGui (chưa gửi về Google Sheet). */
'use strict';
const Kho = (() => {
  const BANG = ['vu', 'rom', 'dong', 'nhatky', 'hai', 'chi', 'anh', 'troi'];
  let db = null, nho = null; // nho: bộ nhớ tạm khi trình duyệt không cho cất dữ liệu
  const hua = r => new Promise((ok, loi) => { r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error); });

  let tenKho = 'nam-rom';
  async function mo(ten = 'nam-rom') {
    tenKho = ten; if (db) { db.close(); db = null; }
    nho = null;
    try {
      const r = indexedDB.open(ten, 1);
      r.onupgradeneeded = () => BANG.forEach(b => r.result.createObjectStore(b, { keyPath: 'id' }));
      db = await hua(r); db.onversionchange = () => db?.close();
    } catch (e) { nho = Object.fromEntries(BANG.map(b => [b, new Map()])); }
    return { tam: !!nho };
  }
  /* iPhone và một số máy tự cắt kết nối kho khi ứng dụng nằm nền lâu. Gặp vậy thì nối lại rồi làm lại một lần.
     Không rơi về bộ nhớ tạm, vì như vậy là báo đã lưu mà thật ra chưa cất */
  async function voiKho(viec) {
    try { return await viec(); } catch (e) {
      if (!/InvalidState|Unknown|TransactionInactive/.test(e?.name) && !/connection|closing/i.test(e?.message)) throw e;
      try { db.close(); } catch (x) { }
      db = await hua(indexedDB.open(tenKho, 1)); return viec();
    }
  }
  async function tatCa(bang) {
    return nho ? [...nho[bang].values()] : voiKho(() => hua(db.transaction(bang).objectStore(bang).getAll()));
  }
  async function lay(bang, id) {
    return nho ? nho[bang].get(id) : voiKho(() => hua(db.transaction(bang).objectStore(bang).get(id)));
  }
  async function ghiTho(bang, ds) {
    if (nho) { ds.forEach(x => nho[bang].set(x.id, x)); return; }
    // 'strict': chỉ báo xong khi số đã nằm hẳn trong bộ nhớ máy, tắt nguồn ngay sau đó cũng không mất
    return voiKho(() => new Promise((ok, loi) => { const t = db.transaction(bang, 'readwrite', { durability: 'strict' }), s = t.objectStore(bang); t.oncomplete = () => ok(); t.onerror = t.onabort = () => loi(t.error); ds.forEach(x => s.put(x)); }));
  }
  /* Ghi một bản ghi do người dùng nhập */
  async function ghi(bang, x, nguoi) {
    if (String(x.vuId || x.id || '').startsWith('mau-')) x = { ...x, mau: true }; // ghi thử vào vụ mẫu thì cũng là số mẫu
    const b = { ...x, id: x.id || TienIch.maMoi(), capNhat: Date.now(), nguoi: nguoi || x.nguoi || '', choGui: bang !== 'troi' && !x.mau };
    await ghiTho(bang, [b]);
    if (bang !== 'troi' && !x.mau) ra.khiGhi?.();
    return b;
  }
  /* Xóa mềm: chỉ đánh dấu, để máy khác cũng biết là đã xóa */
  async function xoa(bang, id, nguoi) { const x = await lay(bang, id); if (x) await ghi(bang, { ...x, xoa: true, ...(bang === 'anh' ? { du: '' } : {}) }, nguoi); }

  /* Nhập dữ liệu từ máy khác: bản nào sửa sau thì giữ bản đó */
  async function gop(bang, ds, daGui) {
    let them = 0;
    const cu = new Map((await tatCa(bang)).map(x => [x.id, x])), luu = [];
    for (const x of ds) {
      if (!x || typeof x.id !== 'string') continue;
      const c = cu.get(x.id);
      if (!c || (x.capNhat || 0) > (c.capNhat || 0)) { luu.push({ ...(bang === 'anh' && c?.du && !x.du && !x.xoa ? { du: c.du } : {}), ...x, choGui: !daGui }); them++; }
    }
    if (luu.length) await ghiTho(bang, luu);
    return them;
  }
  async function tatCaBang(coAnh = false) {
    const ra = {};
    for (const b of BANG) if (b !== 'anh' || coAnh) ra[b] = await tatCa(b);
    return ra;
  }
  /* Xóa hẳn các bản ghi mẫu (số giả) */
  async function xoaMau() {
    for (const b of BANG) for (const x of await tatCa(b)) if (x.mau) { if (nho) nho[b].delete(x.id); else await hua(db.transaction(b, 'readwrite').objectStore(b).delete(x.id)); }
  }
  async function xoaSach() { for (const b of BANG) { if (nho) nho[b].clear(); else await hua(db.transaction(b, 'readwrite').objectStore(b).clear()); } }
  /* BẢN TỰ SAO: một kho riêng trong máy, mỗi ngày một bản, giữ 7 ngày. Dùng khi lỡ xóa hết hoặc kho chính hỏng.
     Không sao ảnh vì quá nặng. Nằm cùng máy nên mất máy là mất theo, vẫn cần gửi tệp cho người nhà */
  async function voiSao(kieu, viec) {
    const r = indexedDB.open('nam-rom-sao', 1); r.onupgradeneeded = () => r.result.createObjectStore('ban', { keyPath: 'ngay' }); const k = await hua(r);
    try { const t = k.transaction('ban', kieu), xong = new Promise((ok, loi) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => loi(t.error); }), kq = await viec(t.objectStore('ban')); await xong; return kq; } finally { k.close(); }
  }
  async function tuSao(ngay) {
    if (nho) return null; const du = {}; let so = 0;
    for (const b of BANG) if (b !== 'anh' && b !== 'troi') { du[b] = (await tatCa(b)).filter(x => !x.mau); so += du[b].length; }
    if (!so) return null; const ban = { ngay, luc: Date.now(), so, du };
    await voiSao('readwrite', async s => {
      const cu = await hua(s.get(ngay)); if (cu && cu.so > so) s.put({ ...cu, ngay: ngay + ' trước khi xóa' }); // số mục tụt xuống là vừa bị xóa hết: giữ cả bản đầy hơn
      s.put(ban); const ds = await hua(s.getAllKeys()); ds.sort().slice(0, -7).forEach(x => s.delete(x));
    });
    return ban;
  }
  const banSao = async () => nho ? [] : (await voiSao('readonly', s => hua(s.getAll()))).sort((a, b) => b.luc - a.luc);
  const xoaBanSao = () => voiSao('readwrite', s => { s.clear(); });
  const ra = { BANG, mo, tatCa, lay, ghi, ghiTho, xoa, gop, tatCaBang, xoaMau, xoaSach, tuSao, banSao, xoaBanSao, khiGhi: null };
  return ra;
})();
