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
