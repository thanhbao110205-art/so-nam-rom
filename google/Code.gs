/* SỔ NẤM RƠM: phần nhận dữ liệu, chạy trên Google Apps Script.
   Dữ liệu ghi vào chính Google Sheet này, ảnh vào thư mục Drive "Anh nam rom".
   Xem các bước cài trong tệp HUONG-DAN.md. */

const MA_NHA = 'DOI-MA-NAY';   // Đổi thành mã riêng của nhà bạn, ít nhất 10 ký tự. Không đưa mã này lên GitHub.

const COT = {
  vu: ['ten', 'ngayVoi', 'uBatDau', 'uDao1', 'uDao2', 'uXong', 'ngayMeo', 'ngayAo', 'ngayNu', 'ketThuc', 'nenDienTich', 'nenGia', 'nenVoi', 'nenTruoc', 'giaBan', 'ghiChu'],
  rom: ['vuId', 'noi', 'loai', 'tinhTrang', 'soCuon', 'kgCuon', 'gia', 'ngay', 'ghiChu'],
  dong: ['vuId', 'ten', 'soCuon', 'dai', 'meo', 'soMeo', 'viTriMeo', 'luoi', 'viSinh', 'nhom', 'romId', 'ghiChu'],
  nhatky: ['vuId', 'dongId', 'ngay', 'moSang', 'moChieu', 'am', 'tuoi', 'mua', 'laThuong', 'ngoaiSang', 'ngoaiChieu', 'amSang', 'amChieu', 'nhietU', 'phRom', 'phNuoc', 'manNuoc', 'ghiChu', 'cauNoi'],
  hai: ['vuId', 'dongId', 'ngay', 'loai', 'kg', 'gia', 'ghiChu'],
  chi: ['vuId', 'ngay', 'khoan', 'tien', 'ghiChu'],
  anh: ['vuId', 'dongId', 'ngay', 'ghiChu', 'link'],
};

function doGet() { return ra({ ok: true, chu: 'So nam rom dang chay' }); }

function doPost(e) {
  const khoa = LockService.getScriptLock();
  try {
    if (MA_NHA === 'DOI-MA-NAY' || MA_NHA.length < 10) return ra({ ok: false, loi: 'Chưa đổi MA_NHA trong mã Apps Script' });
    const q = JSON.parse(e.postData.contents);
    if (q.ma !== MA_NHA) { Utilities.sleep(800); return ra({ ok: false, loi: 'Sai mã nhà' }); }
    khoa.waitLock(25000); // hai máy gửi cùng lúc thì máy sau chờ
    if (q.viec === 'anh') return ra(nhanAnh(q.anh));
    if (q.viec === 'dongbo') return ra(dongBo(q.gui || {}, Number(q.tu) || 0));
    return ra({ ok: false, loi: 'Không hiểu yêu cầu' });
  } catch (loi) {
    return ra({ ok: false, loi: String(loi && loi.message || loi) });
  } finally { try { khoa.releaseLock(); } catch (x) {} }
}

function ra(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function bang(ten) {
  const so = SpreadsheetApp.getActiveSpreadsheet();
  let s = so.getSheetByName(ten);
  if (!s) {
    s = so.insertSheet(ten);
    s.appendRow(['id'].concat(COT[ten], ['nguoi', 'suaLuc', 'daXoa', 'nhanLuc', 'duLieu']));
    s.setFrozenRows(1);
  }
  return s;
}

/* Chữ bắt đầu bằng = + - @ có thể bị Sheet hiểu là công thức, nên thêm dấu nháy phía trước */
function anToan(v) {
  if (v === null || v === undefined) return '';
  return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v;
}

function ghiVao(ten, ds, luc) {
  const s = bang(ten), cot = COT[ten], rong = cot.length + 6;
  const cu = s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, rong).getValues() : [];
  const viTri = {}; cu.forEach(function (h, i) { viTri[h[0]] = i; });
  const moi = [];
  ds.forEach(function (x) {
    if (!x || typeof x.id !== 'string' || x.id.length > 80) return;
    const hang = [anToan(x.id)].concat(cot.map(function (c) { return anToan(x[c]); }),
      [anToan(x.nguoi), new Date(Number(x.capNhat) || luc), x.xoa ? 'đã xóa' : '', luc, JSON.stringify(x)]);
    const i = viTri[x.id];
    if (i === undefined) { viTri[x.id] = -1 - moi.length; moi.push(hang); }
    else if (i < 0) moi[-1 - i] = hang;
    else {
      const truoc = JSON.parse(cu[i][rong - 1] || '{}');
      if ((Number(x.capNhat) || 0) >= (Number(truoc.capNhat) || 0)) s.getRange(i + 2, 1, 1, rong).setValues([hang]);
    }
  });
  if (moi.length) s.getRange(s.getLastRow() + 1, 1, moi.length, rong).setValues(moi);
}

function dongBo(gui, tu) {
  const luc = Date.now(), nhan = {};
  Object.keys(gui).forEach(function (ten) { if (COT[ten] && ten !== 'anh') ghiVao(ten, gui[ten], luc); });
  SpreadsheetApp.flush();
  Object.keys(COT).forEach(function (ten) {
    const s = bang(ten), rong = COT[ten].length + 6;
    if (s.getLastRow() < 2) return;
    const h = s.getRange(2, rong - 1, s.getLastRow() - 1, 2).getValues()
      .filter(function (r) { return Number(r[0]) > tu - 60000 && r[1]; }).map(function (r) { return JSON.parse(r[1]); });
    if (h.length) nhan[ten] = h;
  });
  return { ok: true, moc: luc, nhan: nhan };
}

function nhanAnh(a) {
  if (!a || !a.id) return { ok: false, loi: 'Thiếu ảnh' };
  let link = a.link || '';
  if (a.du && !a.xoa) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(a.du);
    if (!m) return { ok: false, loi: 'Ảnh không đúng dạng' };
    if (!link) { // ảnh này đã có trong Drive (điện thoại sửa mô tả rồi gửi lại) thì dùng lại, không tạo tệp thứ hai
      const s = bang('anh'), h = s.getLastRow() > 1 ? s.getRange(2, COT.anh.length + 6, s.getLastRow() - 1, 1).getValues() : [];
      h.forEach(function (r) { const x = JSON.parse(r[0] || '{}'); if (x.id === a.id && x.link) link = x.link; });
    }
    if (!link) {
      const it = DriveApp.getFoldersByName('Anh nam rom');
      const thuMuc = it.hasNext() ? it.next() : DriveApp.createFolder('Anh nam rom');
      link = thuMuc.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], (a.ngay || '') + ' ' + a.id + '.jpg')).getUrl();
    }
  }
  const gon = {}; Object.keys(a).forEach(function (k) { if (k !== 'du') gon[k] = a[k]; });
  gon.link = link;
  ghiVao('anh', [gon], Date.now());
  return { ok: true, link: link };
}
