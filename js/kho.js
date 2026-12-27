/* KHO: cất dữ liệu ngay trong điện thoại (IndexedDB), nên mất mạng vẫn ghi được.
   Mỗi bản ghi có: id, capNhat (lúc sửa cuối), nguoi (ai ghi), xoa (đã xóa chưa), choGui (chưa gửi về Google Sheet). */
'use strict';
const Kho = (() => {
  const BANG = ['vu', 'rom', 'dong', 'nhatky', 'hai', 'chi', 'anh', 'troi'];
  let db = null, nho = null; // nho: bộ nhớ tạm khi trình duyệt không cho cất dữ liệu
  const hua = r => new Promise((ok, loi) => { r.onsuccess = () => ok(r.result); r.onerror = () => loi(r.error); });

  async function mo(ten = 'nam-rom') {
    if (db) { db.close(); db = null; }
    nho = null;
    try {
      const r = indexedDB.open(ten, 1);
      r.onupgradeneeded = () => BANG.forEach(b => r.result.createObjectStore(b, { keyPath: 'id' }));
      db = await hua(r);
    } catch (e) { nho = Object.fromEntries(BANG.map(b => [b, new Map()])); }
    return { tam: !!nho };
  }
  async function tatCa(bang) {
    return nho ? [...nho[bang].values()] : hua(db.transaction(bang).objectStore(bang).getAll());
  }
  async function lay(bang, id) {
    return nho ? nho[bang].get(id) : hua(db.transaction(bang).objectStore(bang).get(id));
  }
  async function ghiTho(bang, ds) {
    if (nho) { ds.forEach(x => nho[bang].set(x.id, x)); return; }
    const t = db.transaction(bang, 'readwrite'), s = t.objectStore(bang);
    ds.forEach(x => s.put(x));
    return new Promise((ok, loi) => { t.oncomplete = ok; t.onerror = t.onabort = () => loi(t.error); });
  }
  /* Ghi một bản ghi do người dùng nhập */
  async function ghi(bang, x, nguoi) {
    if (String(x.vuId || x.id || '').startsWith('mau-')) x = { ...x, mau: true }; // ghi thử vào vụ mẫu thì cũng là số mẫu
    const b = { ...x, id: x.id || TienIch.maMoi(), capNhat: Date.now(), nguoi: nguoi || x.nguoi || '', choGui: bang !== 'troi' && !x.mau };
    await ghiTho(bang, [b]);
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
  return { BANG, mo, tatCa, lay, ghi, ghiTho, xoa, gop, tatCaBang, xoaMau, xoaSach };
})();
