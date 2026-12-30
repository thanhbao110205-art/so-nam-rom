/* GIAO DIỆN: vẽ các màn hình và nhận thao tác bấm.
   Đọc theo thứ tự: 1 trạng thái, 2 đồ dùng, 3 các màn hình, 4 các tờ nhập liệu, 5 giọng nói và ảnh, 6 cài đặt, 7 khởi động. */
'use strict';
const App = (() => {
  const T = TienIch, H = HinhVe, s = T.sach, ic = H.icon, hm = HinhMau.ve, $ = q => document.querySelector(q);

  /* Số phiên bản hiện trong Cài đặt. Phải trùng số ở dòng BAN trong sw.js, có bài kiểm tra canh việc này */
  const PHIENBAN = { so: 21, ngay: '30/12/2026' };

  /* ---------- 1. TRẠNG THÁI ---------- */
  let man = 'homnay', vuXem = null, d = {}, tam = false, dangGui = false, loiGui = '', caiNgay = null, dangTroi = false, loiTroi = '', tim = '', albVu = '', albXem = 'lua', nhomTL = -1, nganTL = 'kn', yeuTo = 'luoi';
  const NOI0 = 'Cần Thơ (mặc định)';
  const CD0 = { nguoi: '', url: '', ma: '', moc: 0, lat: 10.03, lon: 105.78, noi: NOI0, nguong: {}, saoLuu: 0, zalo: '', docLai: true, tuRieng: [], cachNghe: '', cauTap: [], boCau: [], cauDung: [] }; // tuRieng: những từ máy hay nghe sai ở nhà này, dạng [máy nghe, đúng là]
  let cd = { ...CD0 };
  const docCD = () => { try { cd = { ...CD0, ...JSON.parse(localStorage.getItem('nam-caidat') || '{}') }; } catch (e) { } };
  const luuCD = () => { try { localStorage.setItem('nam-caidat', JSON.stringify(cd)); } catch (e) { } };
  const nguong = () => ({ ...PhanTich.NGUONG, ...cd.nguong });
  const napLai = async () => { d = await Kho.tatCaBang(true); };
  const con = b => (d[b] || []).filter(x => !x.xoa);
  const cua = (b, vuId) => con(b).filter(x => x.vuId === vuId);
  const dsVu = () => con('vu').sort((a, b) => (b.ngayMeo || b.uBatDau || '9999').localeCompare(a.ngayMeo || a.uBatDau || '9999'));
  /* Vụ đang xem. Đã có vụ thật thì không tự mở vụ mẫu, để khỏi ghi nhầm số thật vào đó rồi bị xóa theo */
  const vuNay = () => { const ds = dsVu(), that = ds.filter(v => !v.mau), nguon = that.length ? that : ds; return ds.find(v => v.id === vuXem) || nguon.find(v => !v.ketThuc) || nguon[0] || null; };
  const tenDong = id => { const x = (d.dong || []).find(y => y.id === id); return x ? 'Dòng ' + x.ten : 'Cả nền'; };
  const lichSuTroi = () => con('troi').filter(x => x.ngay && !Array.isArray(x.ngay)); // thời tiết từng ngày đã qua
  const troi = () => (d.troi || []).find(x => x.id === 'nay') || null;

  /* Mọi số đo ghi theo ngày. Phần DOTHEM là đo thêm, không bắt buộc */
  const DOTHEM = [['ngoaiSang', 'Ngoài trời sáng (°C)'], ['ngoaiChieu', 'Ngoài trời chiều (°C)'], ['amSang', 'Độ ẩm sáng (%)'], ['amChieu', 'Độ ẩm chiều (%)'], ['nhietU', 'Giữa đống ủ (°C)'], ['manNuoc', 'Nước mặn (‰)'], ['phRom', 'pH rơm'], ['phNuoc', 'pH nước tưới']];
  const COSO = ['moSang', 'moChieu', 'am', 'tuoi', 'mua', 'laThuong', 'ghiChu', 'cauNoi', ...DOTHEM.map(x => x[0])];
  /* Khoảng hợp lý của từng số. Ngoài khoảng này thì hỏi lại, vì thường là nghe nhầm hoặc gõ nhầm */
  const HOPLY = { moSang: [10, 80], moChieu: [10, 80], ngoaiSang: [10, 48], ngoaiChieu: [10, 48], amSang: [15, 100], amChieu: [15, 100], nhietU: [20, 90], phRom: [3, 11], phNuoc: [3, 11], manNuoc: [0, 35] };
  const soLa = (k, v) => { const n = T.so(v), h = HOPLY[k]; return !!h && n !== null && (n < h[0] || n > h[1]); };

  /* ---------- 2. ĐỒ DÙNG ---------- */
  let hen;
  function bao(chu, nut, lam) {
    const b = $('#bao'); b.innerHTML = `${/^Đã (lưu|thêm|cập nhật|gửi|nhập)/.test(chu) ? hm('luu') : ''}<span>${s(chu)}</span>${nut ? `<button type="button">${s(nut)}</button>` : ''}`; b.hidden = false;
    if (nut) b.querySelector('button').onclick = () => { b.hidden = true; lam(); };
    clearTimeout(hen); hen = setTimeout(() => { b.hidden = true; }, nut ? 9000 : 3500);
  }
  function hoi(chu, dong, nguyHiem) {
    return new Promise(ok => {
      const h = $('#hoi'), truoc = document.activeElement;
      h.innerHTML = `<div><h2 id="hoichu">${s(chu)}</h2><button type="button" class="nut ${nguyHiem ? 'do' : 'to'}" data-v="1">${s(dong)}</button><button type="button" class="nut nhe" data-v="">Thôi</button></div>`;
      h.hidden = false; h.querySelector('[data-v=""]').focus();
      h.onclick = e => { const b = e.target.closest('button'); if (b || e.target === h) { h.hidden = true; truoc?.focus?.(); ok(!!b?.dataset.v); } };
    });
  }
  /* Lưu xong thì hiện to giữa màn hình: đã lưu những gì, và nút lấy lại nếu lưu nhầm */
  async function xongRo(chu, ds, hoanTac) {
    try { navigator.vibrate?.(40); } catch (e) { }
    const h = $('#hoi');
    h.innerHTML = `<div class="xongro">${hm('luu')}<h2 id="hoichu">${s(chu)}</h2>${ds.length ? `<ul>${ds.slice(0, 8).map(([k, t]) => `<li>${hm(k)}<span>${s(t[0].toUpperCase() + t.slice(1))}</span></li>`).join('')}</ul>${ds.length > 8 ? `<p class="nho">và ${ds.length - 8} món nữa</p>` : ''}` : ''}<button type="button" class="nut to" data-v="">Xong</button><button type="button" class="nut nhe" data-v="1">Lưu nhầm, lấy lại</button></div>`;
    h.hidden = false; h.querySelector('[data-v=""]').focus();
    const lay = await new Promise(ok => { h.onclick = e => { const b = e.target.closest('button'); if (b || e.target === h) { h.hidden = true; ok(!!b?.dataset.v); } }; });
    if (lay) hoanTac();
  }
  async function chep(chu, xong = 'Đã chép. Mở Zalo rồi dán vào.') {
    try { await navigator.clipboard.writeText(chu); bao(xong); }
    catch (e) { moTo('Chép tay', `<p>Bấm giữ vào ô dưới, chọn tất cả rồi chép.</p><textarea class="o" rows="12" id="chepo" readonly>${s(chu)}</textarea>`, null); $('#chepo').select(); }
  }
  async function guiTep(ten, noiDung, kieu) {
    if (window.BAN_XEM_THU) { moTo('Bản xem thử', `<p>Bản xem thử không tải tệp về được. Đây là nội dung của tệp ${s(ten)}:</p><textarea class="o" rows="14" readonly>${s(noiDung.slice(0, 20000))}</textarea>`, null); return false; }
    const f = new File([noiDung], ten, { type: kieu });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: ten }); return 'gui'; } catch (e) { if (e.name === 'AbortError') return false; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = ten; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    bao('Đã lưu tệp ' + ten + ' vào mục Tải về'); return 'tai';
  }

  /* Hình đứng cạnh tên ô, để không đọc chữ cũng biết ô nào */
  const HO = { moSang: 'do', moChieu: 'do', tuoi: 'tuoi', hai: 'hai', kg: 'hai', gia: 'tien', am: 'vua', mua: 'muavua', laThuong: 'mocxanh', dongId: 'dong', ngay: 'lich', ghiChu: 'ghi', loai: 'nhan', soCuon: 'cuon', kgCuon: 'cuon', noi: 'vitri', tien: 'tien', khoan: 'chi', meo: 'meo', soMeo: 'meo', giaBan: 'tien', nenGia: 'tien', nenDienTich: 'nen', hom: 'lich', buoi: 'nang', ngoaiSang: 'ngoai', ngoaiChieu: 'ngoai', amSang: 'doam', amChieu: 'doam', nhietU: 'u', phRom: 'ph', phNuoc: 'ph', manNuoc: 'man' };
  const nh = (id, nhan) => (HO[id] ? hm(HO[id]) : '') + `<span>${nhan}</span>`;
  /* Các loại ô nhập */
  const oChu = (id, nhan, v = '', goi = [], thuoc = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><input class="o" id="${id}" name="${id}" value="${s(v)}" autocomplete="off" ${goi.length ? `list="${id}-l"` : ''} ${thuoc}>${goi.length ? `<datalist id="${id}-l">${goi.map(g => `<option value="${s(g)}">`).join('')}</datalist>` : ''}</div>`;
  const oNgay = (id, nhan, v = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><input class="o" type="date" id="${id}" name="${id}" value="${s(v)}"></div>`;
  const oSo = (id, nhan, v = '', buoc = 1, dau = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><div class="tang"><button type="button" data-tang="${id}" data-b="${-buoc}" data-dau="${dau}" aria-label="Bớt ${buoc}">−</button><input class="o" id="${id}" name="${id}" value="${s(String(v ?? '').replace('.', ','))}" inputmode="decimal" autocomplete="off" data-so><button type="button" data-tang="${id}" data-b="${buoc}" data-dau="${dau}" aria-label="Thêm ${buoc}">+</button></div></div>`;
  const oSoTron = (id, nhan, v = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><input class="o" id="${id}" name="${id}" value="${s(String(v ?? '').replace('.', ','))}" inputmode="decimal" autocomplete="off" data-so></div>`;
  const oChon = (id, nhan, ds, v = '') => `<fieldset><legend>${nh(id, nhan)}</legend><div class="oc${Array.isArray(ds[0]) && ds[0][2] ? ' cohinh' + (ds.length === 4 ? ' bon' : '') : ''}">${ds.map(x => { const [g, t, h] = Array.isArray(x) ? x : [x, x]; return `<label><input type="radio" name="${id}" value="${s(g)}" ${g === v ? 'checked' : ''}><span>${h ? hm(h) : ''}${s(t)}</span></label>`; }).join('')}</div></fieldset>`;
  const oLoc = (id, nhan, ds, v = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><select class="o" id="${id}" name="${id}">${ds.map(([g, t]) => `<option value="${s(g)}" ${g === v ? 'selected' : ''}>${s(t)}</option>`).join('')}</select></div>`;
  const oDai = (id, nhan, v = '', goi = '') => `<div><label class="o" for="${id}">${nh(id, nhan)}</label><textarea class="o" id="${id}" name="${id}" rows="3" placeholder="${s(goi)}">${s(v)}</textarea></div>`;
  const oDong = (vuId, v) => oLoc('dongId', 'Dòng nào', [['', 'Cả nền'], ...xepDong(vuId).map(x => [x.id, 'Dòng ' + x.ten + (x.luoi ? ', ' + x.luoi.toLowerCase() : '')])], v || '');
  const xepDong = vuId => cua('dong', vuId).sort((a, b) => String(a.ten).localeCompare(String(b.ten), 'vi', { numeric: true }));
  const goiCu = (b, k) => [...new Set(con(b).map(x => x[k]).filter(Boolean))].slice(0, 12);

  /* Tờ nhập liệu phủ kín màn hình */
  const HTO = [[/^Làm thử|^Cách chia/, 'thu'], [/^Ảnh thật/, 'chup'], [/^Xếp ảnh/, 'khoanh'], [/^Nói/, 'mic'], [/^Ảnh|^Chụp/, 'chup'], [/^Đo/, 'do'], [/hái/i, 'hai'], [/rơm/i, 'cuon'], [/dòng/i, 'dong'], [/chi /i, 'chi'], [/vụ/i, 'caynam'], [/Google/, 'gui'], [/^Ghi|ngày/i, 'ghi']];
  let to = null, canVe = false; // canVe: có số mới trong lúc đang nhập, đóng tờ thì vẽ lại
  function moTo(ten, than, luu, them = {}) {
    dungNoi();
    if (!to) { try { history.pushState({ to: 1 }, ''); } catch (e) { } }
    to = { luu, truoc: to ? to.truoc : document.activeElement, daSua: false, ...them };
    const o = $('#to');
    o.innerHTML = `<header><div class="rong">${hm(HTO.find(x => x[0].test(ten))?.[1] || 'lich')}<h2 id="toten">${s(ten)}</h2><button type="button" data-lam="dongto" aria-label="Đóng">${ic('dong2')}</button></div></header>
      <form class="rong" novalidate>${than}${them.xoa ? `<button type="button" class="nut do" data-lam="xoato">Xóa mục này</button>` : ''}${luu ? `<div class="chan"><div class="rong"><button class="nut to" type="submit">${s(them.nut || 'Lưu')}</button></div></div>` : ''}</form>`;
    o.hidden = false; o.scrollTop = 0; document.body.style.overflow = 'hidden';
    o.querySelector('header button').focus();
  }
  function dongTo(tuLui) {
    if (!to) return;
    if (to.mo) xoaNhap();
    dungNoi(); imDi(); const tr = to.truoc, khi = to.khiDong; to = null; $('#to').hidden = true; $('#to').innerHTML = ''; document.body.style.overflow = '';
    if (khi) khi(); else if (canVe) giuCuon(ve); canVe = false;
    if (!tuLui) { try { if (history.state?.to) history.back(); } catch (e) { } }
    tr?.isConnected && tr.focus();
  }
  const thuDong = async tuLui => {
    if (to?.daSua && to.luu && !await hoi(to.hoiBo || 'Bỏ những gì vừa nhập?', 'Bỏ, không lưu', true)) { if (tuLui) try { history.pushState({ to: 1 }, ''); } catch (e) { } return; }
    dongTo(tuLui);
  };
  /* Đọc các ô trong tờ, đồng thời kiểm tra ô số */
  function docTo() {
    const f = $('#to form'), r = {}; let sai = null;
    for (const e of f.elements) {
      if (!e.name || (e.type === 'radio' && !e.checked)) continue;
      let v = e.value.trim();
      if ('so' in e.dataset && v !== '') { const n = T.so(v); if (n === null || n < 0) { sai ||= e; continue; } v = String(Math.round(n * 100) / 100); }
      r[e.name] = v;
    }
    if (sai) { bao('Ô này cần là số, ví dụ 33 hoặc 33,5'); sai.focus(); return null; }
    return r;
  }
  /* NHẬP DỞ: mỗi lần gõ, bấm hay nói đều chép tờ đang mở ra một chỗ tạm. Điện thoại có tắt trang giữa chừng thì mở lại nhập tiếp */
  const layNhap = () => { try { const n = JSON.parse(localStorage.getItem('nam-nhap')); return n && Date.now() - n.luc < 3 * 864e5 && LAM[n.mo?.[0]] ? n : null; } catch (e) { return null; } };
  const xoaNhap = () => { try { localStorage.removeItem('nam-nhap'); } catch (e) { } };
  function luuNhap() {
    if (!to?.mo || !to.daSua) return; const o = {};
    for (const e of $('#to form').elements) if (e.name && (e.type !== 'radio' || e.checked)) o[e.name] = e.value;
    try { localStorage.setItem('nam-nhap', JSON.stringify({ luc: Date.now(), mo: to.mo, ten: $('#toten').textContent, vu: vuNay()?.id || '', o })); } catch (e) { }
  }
  function moNhap() {
    const n = layNhap(); if (!n) return ve(); if (n.vu && con('vu').some(v => v.id === n.vu)) vuXem = n.vu;
    LAM[n.mo[0]](n.mo[1]); dungNoi(); const f = $('#to form'); if (!f) return;
    // ngày, dòng, buổi đặt trước, vì đổi các ô này sẽ nạp số đã ghi vào những ô còn lại
    const dau = ['ngay', 'dongId', 'buoi']; for (const k of dau) if (k in n.o && f.elements[k]) { const e = f.elements[k]; datO(e, n.o[k]); (e instanceof RadioNodeList ? e[0] : e).dispatchEvent(new Event('change', { bubbles: true })); }
    if (n.mo[0] === 'noiGhi') { f.elements.cauNoi.value = n.o.cauNoi || ''; f.elements.cauNoi.dispatchEvent(new Event('input', { bubbles: true })); }
    for (const [k, v] of Object.entries(n.o)) { const e = f.elements[k]; if (!e || dau.includes(k) || (n.mo[0] === 'noiGhi' && k === 'cauNoi')) continue; if (e instanceof RadioNodeList) datO(e, v); else { e.value = v; if (v) e.closest('details')?.setAttribute('open', ''); } }
    if (n.mo[0] === 'doNhanh') for (const e of f.elements) if (/^do\d/.test(e.name)) e.dispatchEvent(new Event('input', { bubbles: true }));
    to.daSua = true; luuNhap();
  }
  /* Bao lâu rồi chưa có bản sao nào ngoài máy này. Đã nối Google Sheet thì khỏi nhắc */
  const mucThat = () => ['vu', 'rom', 'dong', 'nhatky', 'hai', 'chi', 'anh'].flatMap(b => (d[b] || []).filter(x => !x.mau && !x.xoa));
  function canSaoLuu() {
    if (cd.url || tam) return 0; const m = mucThat().filter(x => (x.capNhat || 0) > cd.saoLuu);
    return m.some(x => Date.now() - (x.capNhat || 0) >= CHOSAO) ? m.length : 0; // vừa ghi xong thì khoan nhắc, để ghi cho hết đã
  }
  /* TỰ SAO LƯU: ghi xong 3 phút không ghi thêm, hoặc vừa cất ứng dụng, thì tự sao một bản trong máy rồi nhắc gửi cho người nhà */
  const CHOSAO = 18e4; let henSao = 0, dsSao = [];
  const xemSao = async () => { try { dsSao = (await Kho.banSao()).map(({ du, ...x }) => x); } catch (e) { dsSao = []; } };
  async function tuSao(nhac) {
    clearTimeout(henSao); henSao = 0;
    try { if (!await Kho.tuSao(T.homNay())) return; await xemSao(); } catch (e) { return; }
    if (!nhac || to || !$('#hoi').hidden) return; const n = canSaoLuu(); if (!n) return;
    if (!document.activeElement?.matches?.('input,textarea,select')) giuCuon(ve); bao(`Đã tự sao một bản trong máy. Còn ${n} mục chưa gửi người nhà`, 'Gửi Zalo', () => LAM.saoluu());
  }
  const theLaySao = () => dsSao.length && !mucThat().length ? `<section class="khoi"><div class="rong laysao"><h2>${hm('saoluu')}Lấy lại số cũ</h2><p>Sổ đang trống nhưng máy còn bản tự sao lúc ${gioPhut(dsSao[0].luc)}, có ${dsSao[0].so} mục.</p><button class="nut to" data-lam="laySao" data-id="${s(dsSao[0].ngay)}" style="margin-top:10px">Lấy lại</button></div></section>` : '';
  const gioPhut = l => new Date(l).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ', ' + T.ngayVN(T.homNay(new Date(l)));
  function theNhap() {
    const n = layNhap();
    return n ? `<section class="khoi"><div class="rong nhapdo"><h2>${hm('ghi')}Có số nhập dở, chưa lưu</h2><p>${s(n.ten)}, lúc ${gioPhut(n.luc)}.</p><div class="haicot"><button class="nut to" data-lam="nhapTiep">Nhập tiếp</button><button class="nut nhe" data-lam="boNhap">Bỏ</button></div></div></section>` : '';
  }
  function theSao() {
    const k = canSaoLuu();
    return k ? `<section class="khoi"><div class="rong nhacsao"><h2>${hm('saoluu')}Nên gửi sao lưu</h2><p>Có ${k} mục mới chưa gửi cho người nhà. Số đã lưu trong máy, nhưng mất máy là mất sổ.</p><button class="nut" data-lam="saoluu" style="margin-top:10px">Gửi qua Zalo</button></div></section>` : '';
  }
  const loiLuu = x => 'Chưa lưu được: ' + (/Quota/i.test(x?.name) ? 'máy hết chỗ chứa. Xóa bớt ảnh hoặc ứng dụng' : 'máy đang bận') + ' rồi bấm Lưu lại. Số vừa nhập còn nguyên.';
  async function xongGhi(chu) { dongTo(); await napLai(); ve(); bao(chu); dongBo(true); }

  /* ---------- 3. CÁC MÀN HÌNH ---------- */
  function ttGui() {
    const cho = ['vu', 'rom', 'dong', 'nhatky', 'hai', 'chi', 'anh'].reduce((n, b) => n + (d[b] || []).filter(x => x.choGui && !x.mau).length, 0);
    const o = (chu, xong) => `<button type="button" class="tt ${xong ? '' : 'cho'}" data-lam="luuDau"><i></i>${chu}</button>`;
    if (tam) return o('Máy không giữ số');
    if (!cd.url) return o('Đã lưu trong máy', true);
    if (dangGui) return o('Đã lưu, đang gửi');
    if (loiGui) return o('Đã lưu, chưa gửi được');
    return cho ? o(`Đã lưu, chờ gửi ${cho}`) : o('Đã lưu, đã gửi', true);
  }
  const bangMau = () => vuNay()?.mau ? `<div class="maubao"><div class="rong"><span>Đang xem số mẫu, không phải số thật</span><button data-lam="xoamau">Xóa số mẫu</button></div></div>` : '';

  function veHomNay() {
    const v = vuNay(), nay = T.homNay();
    if (!v) return `${canhTroi(`<div class="haidau"><div><h1>Sổ nấm rơm</h1><p class="gd">Nói một câu là ghi xong</p></div></div>`, 17, true)}${theLaySao()}${theNhap()}
      <section class="khoi"><div class="rong"><ul class="gioithieu"><li>${hm('mic')}<b>Nói</b><span>Kể hôm nay làm gì</span></li><li>${hm('chup')}<b>Chụp</b><span>Thấy lạ thì chụp</span></li><li>${hm('chuong')}<b>Máy nhắc</b><span>Tưới, che, hái</span></li></ul>
      <button class="noito" data-lam="noiGhi" style="margin-bottom:12px">${hm('noi')}<span><b>Nói để bắt đầu</b><small>Ví dụ: “Hôm nay ủ rơm”</small></span></button><button class="nut" data-lam="moVu">Tạo vụ đầu tiên bằng tay</button>
      <div class="haicot"><button class="nut" data-lam="thumau">Xem thử với số mẫu</button><button class="nut" data-man="caidat">Cài đặt</button></div>
      ${tam ? '<p class="trong" style="margin-top:14px">Trình duyệt này đang không cho cất dữ liệu (có thể do chế độ ẩn danh). Đóng trang là mất số.</p>' : ''}</div></section>`;
    const n = v.ngayMeo ? T.soNgay(v.ngayMeo, nay) : null, g = n !== null && n >= 0 ? PhanTich.giaiDoan(n) : null, u = v.uBatDau ? T.soNgay(v.uBatDau, nay) : null;
    const to1 = v.ketThuc ? 'Đã xong vụ' : n !== null && n >= 0 ? 'Ngày ' + n : v.uBatDau && !v.uXong ? 'Ủ ngày ' + u : 'Chuẩn bị';
    const nho = v.ketThuc ? 'Kết thúc ngày ' + T.ngayDu(v.ketThuc) : g ? g.ten + ', xuống meo ngày ' + T.ngayVN(v.ngayMeo) : n !== null ? 'Còn ' + (-n) + ' ngày tới ngày xuống meo' : 'Chưa xuống meo';
    const viec = v.ketThuc ? [] : PhanTich.canhBao({ vu: v, homNay: nay, nhatky: con('nhatky'), troi: troi(), sapMua: ThoiTiet.sapMua(troi()), ng: nguong(), tenDong });
    const TEN = { gap: 'Làm ngay', nhac: 'Nên làm', biet: 'Biết thêm' };
    const HV = [[/^Sắp mưa|^Che/, 'che'], [/Mở bớt|Trưa nay/, 'nong'], [/Phủ thêm|đậy rơm/, 'phu'], [/Ngưng tưới/, 'uot'], [/mặn|triều/, 'man'], [/^Tưới|^Phun|tưới/, 'tuoi'], [/nụ/, 'nu'], [/^Hái/, 'hai'], [/^Dọn/, 'dondep'], [/chưa ghi/, 'mic'], [/ủ|đảo/, 'u'], [/Chằn/, 'gio']];
    const oViec = x => `<li class="${x.muc}">${hm(HV.find(h => h[0].test(x.chu))?.[1] || x.muc)}<div><span class="muc">${TEN[x.muc]}</span><b>${s(x.chu)}</b><p class="nho">${s(x.vi)}</p></div></li>`;
    /* Dòng nhỏ dưới mỗi nút cho biết hôm nay đã ghi tới đâu */
    const nkN = cua('nhatky', v.id).filter(x => x.ngay === nay), kgN = cua('hai', v.id).filter(x => x.ngay === nay).reduce((a, h) => a + (T.so(h.kg) || 0), 0), anhN = cua('anh', v.id).filter(x => x.ngay === nay).length, soD = cua('dong', v.id).length, doN = new Set(nkN.filter(x => x.dongId && (T.so(x.moSang) ?? T.so(x.moChieu)) !== null).map(x => x.dongId)).size;
    const o = (lam, mau, hinh, ten, xong, cho) => `<button class="o1 ${mau}" data-lam="${lam}">${hm(hinh)}<b>${ten}</b><small class="${xong ? 'roi' : ''}">${xong || cho}</small></button>`;
    const nutO = [o('chupAnh', 'xanhtroi', 'chup', 'Chụp ảnh', anhN && `${anhN} ảnh hôm nay`, 'Thấy lạ thì chụp'), o('ghiHai', 'vangrom', 'hai', 'Hái nấm', kgN && `${T.viet(kgN)} kg hôm nay`, 'Cân xong thì ghi'), ...(!v.ketThuc && soD > 1 ? [o('doNhanh', 'hongdat', 'do', 'Đo từng dòng', doN && `Đã đo ${doN}/${soD}`, 'Nhiệt độ mô')] : []), o('ghiNgay', 'timnhat', 'ghi', 'Ghi số', nkN.length && 'Hôm nay có ghi', 'Mô, tưới, mưa')];
    const lietKe = (l, x) => l === 'ghiHai' ? 'hai' : HLA[x.laThuong] || (T.so(x.moSang) ?? T.so(x.moChieu) ?? null) !== null && 'do' || T.so(x.tuoi) && 'tuoi' || (T.so(x.ngoaiSang) ?? T.so(x.ngoaiChieu) ?? null) !== null && 'ngoai' || (T.so(x.amSang) ?? T.so(x.amChieu) ?? null) !== null && 'doam' || T.so(x.nhietU) && 'u' || 'ghi';
    const gan = [...cua('nhatky', v.id).map(x => ['ghiNgay', x, `${T.ngayVN(x.ngay)}, ${tenDong(x.dongId).toLowerCase()}`, cauNgay(x)]), ...cua('hai', v.id).map(x => ['ghiHai', x, `${T.ngayVN(x.ngay)}, hái ${tenDong(x.dongId).toLowerCase()}`, T.viet(T.so(x.kg)) + ' kg']),
      ...MOC.filter(m => v[m.k] && T.soNgay(v[m.k], nay) >= 0 && T.soNgay(v[m.k], nay) <= 2).map(m => ['moc', { id: '', k: m.k, hinh: m.hinh, ngay: v[m.k], capNhat: v.capNhat }, T.ngayVN(v[m.k]) + ', mốc của vụ', m.ten])]
      .sort((a, b) => b[1].ngay.localeCompare(a[1].ngay) || (b[1].capNhat - a[1].capNhat)).slice(0, 4);
    return `${canhTroi(`<div class="tren"><button class="vu" data-lam="chonvu">${s(v.ten)}<i></i></button>${ttGui()}</div><div class="haidau"><div><h1>${to1}</h1><p class="gd">${s(nho)}</p></div>${veTroiNay()}</div>${cauMua() ? `<p class="mua1">${s(cauMua())}</p>` : ''}`, v.ketThuc ? 27 : n)}
      ${theNhap()}<section class="khoi chinh"><div class="rong"><button class="noito" data-lam="noiGhi">${hm('noi')}<span><b>Nói để ghi</b><small>Bấm rồi kể hôm nay làm gì</small></span></button>
      <div class="luoi">${nutO.join('')}${nutO.length < 4 ? o('anhCoSan', 'lanon', 'khoanh', 'Ảnh có sẵn', '', 'Lấy từ trong máy') : ''}</div>${nutO.length < 4 ? '' : `<button class="lienket" data-lam="anhCoSan">${hm('khoanh')}Lấy ảnh có sẵn trong máy</button>`}${anhAlbum().length ? `<button class="lienket" data-lam="moAlbum">${hm('caynam')}Xem album ảnh nhà mình</button>` : ''}${viecNhanh(v, n)}</div></section>
      ${theSao()}
      ${cd.nguoi || v.mau ? '' : `<section class="khoi"><div class="rong">${oChon('cd-nguoi', 'Ai đang dùng máy này?', NGUOI, '')}</div></section>`}
      ${viec.length ? `<section class="khoi"><div class="rong"><h2>${hm('chuong')}Việc hôm nay</h2><ul class="viec">${viec.slice(0, 3).map(oViec).join('')}</ul>${viec.length > 3 ? `<details class="muc them"><summary>Xem thêm ${viec.length - 3} việc</summary><ul class="viec">${viec.slice(3).map(oViec).join('')}</ul></details>` : ''}<p class="nho" style="margin-top:10px">Phần mềm chỉ nhắc. Người trồng là người quyết định.</p></div></section>` : ''}
      ${veTroi()}
      <section class="khoi"><div class="rong"><h2>${hm('nhatky')}Vừa ghi</h2>${gan.length ? `<ul class="ds">${gan.map(([l, x, a, b]) => `<li><button data-lam="${l}" data-id="${s(x.id)}" ${x.k ? `data-k="${x.k}"` : ''}>${hm(x.hinh || lietKe(l, x))}<span>${s(b)}<small>${s(a)}${x.nguoi ? ', ' + s(x.nguoi) + ' ghi' : ''}</small></span></button></li>`).join('')}</ul>` : `<div class="trong giua">${hm('trong')}<p>Chưa có gì. Bấm nút xanh Nói để ghi, rồi kể hôm nay làm gì.</p></div>`}</div></section>`;
  }
  /* Bầu trời ở đầu trang đổi theo giờ và thời tiết thật: ngày, chiều, tối, mưa */
  function canhTroi(than, n, chuaVu) {
    const k = ThoiTiet.bayGio(troi()), h = new Date().getHours(), mua = !!k && (k.mua > 0 || k.ma >= 51), kieu = h >= 18 || h < 5 ? 'toi' : mua ? 'mua' : h >= 16 || h < 6 ? 'chieu' : 'ngay';
    return `<div class="dau ${kieu}">${H.bauTroi(kieu, mua)}<div class="rong">${than}</div>${H.dongNam(n, chuaVu)}</div>`;
  }
  function cauNgay(x) {
    const p = []; const sg = T.so(x.moSang), ch = T.so(x.moChieu);
    if (sg !== null) p.push('mô sáng ' + T.viet(sg) + '°'); if (ch !== null) p.push('chiều ' + T.viet(ch) + '°');
    if (x.am) p.push('rơm ' + x.am); if (T.so(x.tuoi) !== null) p.push(T.so(x.tuoi) ? 'tưới ' + T.viet(T.so(x.tuoi)) + ' thùng' : 'không tưới'); if (x.mua && x.mua !== 'không') p.push('mưa ' + x.mua); if (x.laThuong) p.push('thấy ' + x.laThuong.toLowerCase());
    const cap = (a, b, t, dv) => { const m = T.so(x[a]), n = T.so(x[b]); if (m !== null || n !== null) p.push(t + ' ' + (m !== null && n !== null ? T.viet(m) + dv + ' sáng, ' + T.viet(n) + dv + ' chiều' : T.viet(m ?? n) + dv)); };
    cap('ngoaiSang', 'ngoaiChieu', 'ngoài trời', '°'); cap('amSang', 'amChieu', 'ẩm', ' %');
    for (const [k, t, dv] of [['nhietU', 'đống ủ', '°'], ['phRom', 'pH rơm', ''], ['phNuoc', 'pH nước', ''], ['manNuoc', 'nước mặn', '‰']]) if (T.so(x[k]) !== null) p.push(t + ' ' + T.viet(T.so(x[k])) + dv);
    const c = p.join(', ') || x.ghiChu || (x.cauNoi ? 'Đã nói: ' + x.cauNoi : 'Đã ghi'); return c[0].toUpperCase() + c.slice(1);
  }
  /* Việc kế tiếp của vụ: làm rồi thì bấm một cái là ghi, khỏi vào phần Vụ nấm */
  function viecNhanh(v, n) {
    if (v.ketThuc) return ''; const chua = k => !v[k];
    const ds = (n === null || n < 0 ? (chua('uBatDau') ? ['ngayVoi', 'uBatDau', 'ngayMeo'] : [chua('uDao1') ? 'uDao1' : 'uDao2', 'uXong', 'ngayMeo']) : n < 12 ? ['ngayAo', ...(n >= 5 ? ['ngayNu'] : [])] : n < 20 ? ['ngayNu'] : ['ketThuc']).filter(chua).slice(0, 3);
    return ds.length ? `<h3 class="cach">Việc này làm chưa?</h3><div class="viecnhanh">${ds.map(k => { const m = MOC.find(x => x.k === k); return `<button data-lam="moc" data-k="${k}">${hm(m.hinh)}<span>${m.ten}</span></button>`; }).join('')}</div>` : '';
  }
  const MOC = LoiNoi.MOC;
  /* Trời lúc này, nằm ngay đầu trang */
  const gioVN = l => new Date(l).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  function cauMua() {
    const t = troi(), m = ThoiTiet.sapMua(t), k = ThoiTiet.bayGio(t);
    if (!ThoiTiet.gioToi(t).length) return '';
    if (k && k.mua > 0) return m && m.cach === 0 ? `Đang có mưa, có thể kéo dài tới ${ThoiTiet.gioNoi(m.den)}` : 'Đang có mưa, sắp tạnh';
    return m ? `${m.dong ? 'Mưa dông' : 'Có thể mưa'} ${m.chu}` : '12 giờ tới ít khả năng mưa';
  }
  function veTroiNay() {
    const k = ThoiTiet.bayGio(troi()); if (!k) return `<button class="troinay" data-lam="layTroi">${hm('nangmay')}<span><b class="nhoh">Xem thời tiết</b><small>${loiTroi ? 'Bấm để thử lại' : 'Cần có mạng'}</small></span></button>`;
    return `<button class="troinay" data-lam="xemTroi" aria-label="Ngoài trời ${T.viet(k.t, 0)} độ, ẩm ${T.viet(k.am, 0)} phần trăm. Bấm để xem thêm">${hm(ThoiTiet.moTa(k.ma, new Date().getHours()).mau)}<span><b>${T.viet(k.t, 0)}°</b><small>Ẩm ${T.viet(k.am, 0)} %</small></span></button>`;
  }
  function veTroi() {
    const t = troi(), dau = '<section class="khoi" id="muctroi"><div class="rong"><h2>' + hm('nangmay') + 'Thời tiết lúc này</h2>', nutTai = `<button class="nut gon" data-lam="layTroi" ${dangTroi ? 'disabled' : ''}>${ic('tailai')}${dangTroi ? 'Đang lấy' : 'Cập nhật'}</button>`;
    if (!t) return dau + `<p class="trong" style="margin-bottom:12px">Chưa lấy được thời tiết. ${loiTroi ? s(loiTroi) + '.' : 'Phần này cần có mạng.'}</p>${nutTai}</div></section>`;
    const k = ThoiTiet.bayGio(t), gio = ThoiTiet.gioToi(t), h = new Date().getHours(), mt = k && ThoiTiet.moTa(k.ma, h);
    const lucNay = k ? `<div class="troilon">${hm(mt.mau)}<b>${T.viet(k.t, 0)}°</b><p><strong>${mt.chu}</strong><br>${[`Ẩm ${T.viet(k.am, 0)} %`, k.gio !== null && k.gio !== undefined && `gió ${T.viet(k.gio, 0)} km/h`, k.mua > 0 && `mưa ${T.viet(k.mua)} mm`].filter(Boolean).join(', ')}</p></div><p class="caumua">${s(cauMua())}</p>` : '';
    const bangGio = gio.length ? `<div class="troi gio" tabindex="0" role="group" aria-label="12 giờ tới">${gio.map((x, i) => `<div class="${x.xs >= 50 && x.mm >= .2 || x.mm >= 1 ? 'uot' : ''}"><span>${i ? x.tu + ' giờ' : 'Bây giờ'}</span>${hm(ThoiTiet.moTa(x.ma, x.tu).mau)}<b>${T.viet(x.nhiet, 0)}°</b><span>${x.xs} % mưa</span></div>`).join('')}</div>` : '';
    const i0 = Math.max(0, t.ngay.indexOf(T.homNay())), thu = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const o = t.ngay.slice(i0, i0 + 7).map((ng, k) => { const i = i0 + k, [y, m, a] = ng.split('-').map(Number), mm = t.mua[i] ?? 0; return `<div class="${ng === T.homNay() ? 'nay' : ''}"><span>${ng === T.homNay() ? 'Hôm nay' : thu[new Date(y, m - 1, a).getDay()] + ' ' + a + '/' + m}</span>${hm(mm >= 20 ? 'mualon' : mm >= 5 ? 'muavua' : mm >= .5 ? 'muanho' : 'nang')}<b>${T.viet(t.max[i], 0)}°</b><span>đêm ${T.viet(t.min[i], 0)}°</span><span class="${mm >= 5 ? 'nhieu' : ''}">${mm >= 0.5 ? 'mưa ' + T.viet(mm, 0) + ' mm' : 'không mưa'}</span></div>`; }).join('');
    const phut = Math.round((Date.now() - t.luc) / 6e4), khi = phut < 2 ? 'Vừa cập nhật' : phut < 60 ? `Cập nhật ${phut} phút trước` : `Số lấy lúc ${gioVN(t.luc)}${phut > 1080 ? ' ngày ' + T.ngayVN(T.homNay(new Date(t.luc))) : ''}, chưa có số mới`;
    return dau + `${lucNay}${bangGio}
      <div class="dong troichan"><span class="nho">${s(cd.noi)}. ${t.mau ? 'Số mẫu để xem thử.' : khi + '.'}${loiTroi && phut >= 15 ? ' ' + s(loiTroi) + ', trang sẽ tự thử lại.' : ''}</span>${nutTai}</div>
      ${cd.noi === NOI0 && !t.mau ? `<button class="nut" data-lam="vitri">${hm('vitri')}Lấy đúng thời tiết ở nền nấm</button>` : ''}
      <h3 class="cach">Bảy ngày tới</h3><div class="troi" tabindex="0" role="group" aria-label="Dự báo 7 ngày">${o}</div>
      <p class="nho">Nguồn: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Số do máy tính ước lượng cho cả vùng, không phải máy đo tại nền. Mưa rào nhỏ dễ bị sót, nên nhìn trời thêm.</p></div></section>`;
  }

  const HMUC = { 'Ngày tháng': 'lich', 'Nền và giá bán': 'nen', 'Lô rơm': 'cuon', 'Dòng nấm': 'dong', 'Làm thử hai cách': 'thu', 'Nhật ký': 'nhatky', 'Hái nấm': 'hai', 'Chi phí khác': 'chi', 'Ảnh': 'chup' };
  const dauPhu = (mau, hinh, ten, phu = '') => `<div class="dau phu ${mau}"><div class="rong"><div><h1>${ten}</h1>${phu ? `<p>${phu}</p>` : ''}</div>${hm(hinh)}</div></div>`;
  const muc = (ten, dem, than, mo) => `<details class="muc" data-muc="${s(ten)}" ${mo ? 'open' : ''}><summary>${hm(HMUC[ten] || 'ghi')}<span>${ten}</span><span class="dem">${dem}</span></summary><div>${than}</div></details>`;
  const moMuc = new Set(['Ngày tháng']);
  const li = (lam, x, a, b, phai = '') => `<li><button data-lam="${lam}" data-id="${s(x.id)}"><span>${s(a)}<small>${s(b)}</small></span>${phai ? `<span class="phai">${s(phai)}</span>` : ''}</button></li>`;
  function veVu() {
    const v = vuNay();
    const chon = `<div class="chon">${dsVu().map(x => `<button data-lam="xemvu" data-id="${s(x.id)}" aria-pressed="${x.id === v?.id}">${s(x.ten)}</button>`).join('')}<button data-lam="moVu">Thêm vụ</button></div>`;
    if (!v) return `${dauPhu('vangrom', 'caynam', 'Vụ nấm')}<section class="khoi"><div class="rong"><p class="trong" style="margin-bottom:12px">Chưa có vụ nào.</p><button class="nut to" data-lam="moVu">Tạo vụ đầu tiên</button></div></section>`;
    const rom = cua('rom', v.id), dong = xepDong(v.id), nk = cua('nhatky', v.id).sort((a, b) => b.ngay.localeCompare(a.ngay)), hai = cua('hai', v.id).sort((a, b) => b.ngay.localeCompare(a.ngay)), chi = cua('chi', v.id), anh = cua('anh', v.id).sort((a, b) => b.ngay.localeCompare(a.ngay));
    const cot = MOC.map(m => [m.k, m.ten, m.hinh]);
    const nkNgay = Object.entries(nk.reduce((m, x) => { (m[x.ngay] ||= []).push(x); return m; }, {}));
    const keGop = hai.reduce((m, x) => { (m[x.ngay] ||= []).push(x); return m; }, {});
    const M = (t, dem, than) => muc(t, dem, than, moMuc.has(t));
    return `${dauPhu('vangrom', 'caynam', s(v.ten), v.ketThuc ? 'Đã xong vụ' : v.ngayMeo ? 'Xuống meo ngày ' + T.ngayDu(v.ngayMeo) : 'Chưa xuống meo')}<section class="khoi"><div class="rong">${chon}
      ${M('Ngày tháng', cot.filter(c => v[c[0]]).length + '/' + cot.length, `<ul class="ds">${cot.map(([k, t, h]) => `<li class="${v[k] ? 'roi' : ''}"><button data-lam="moc" data-k="${k}">${hm(h)}<span>${t}</span><span class="phai">${v[k] ? T.ngayDu(v[k]) : 'Bấm khi làm'}</span></button></li>`).join('')}</ul>`)}
      ${M('Nền và giá bán', T.so(v.nenDienTich) ? T.viet(T.so(v.nenDienTich)) + ' m²' : '', `<p>${[v.nenGia && 'Thuê ' + T.tien(T.so(v.nenGia)), v.nenVoi && 'vôi ' + T.viet(T.so(v.nenVoi)) + ' kg', v.nenTruoc && 'vụ trước: ' + v.nenTruoc, v.giaBan && 'giá bán chung ' + T.tien(T.so(v.giaBan)) + ' mỗi kg'].filter(Boolean).map(s).join('; ') || 'Chưa ghi gì.'}</p><button class="nut gon" style="margin-top:10px" data-lam="moVu" data-id="${s(v.id)}">Sửa thông tin vụ</button>`)}
      ${M('Lô rơm', rom.length, (rom.length ? `<ul class="ds">${rom.map(x => li('moRom', x, x.noi || 'Chưa ghi nơi mua', [x.loai, x.tinhTrang, x.gia && T.tien(T.so(x.gia)) + ' mỗi cuộn'].filter(Boolean).join(', '), T.viet(T.so(x.soCuon)) + ' cuộn')).join('')}</ul>` : '') + '<button class="nut" data-lam="moRom">Thêm lô rơm</button>')}
      ${M('Dòng nấm', dong.length, (dong.length ? `<ul class="ds">${dong.map(x => li('moDong', x, 'Dòng ' + x.ten, [T.so(x.soCuon) && T.viet(T.so(x.soCuon)) + ' cuộn', x.meo && 'meo ' + x.meo, x.luoi && x.luoi.toLowerCase(), x.nhom && 'thử: ' + x.nhom].filter(Boolean).join(', '), T.viet(cua('hai', v.id).filter(h => h.dongId === x.id).reduce((a, h) => a + (T.so(h.kg) || 0), 0)) + ' kg')).join('')}</ul>` : '') + `<div class="haicot"><button class="nut" data-lam="moDong">Thêm một dòng</button><button class="nut" data-lam="nhieuDong">Thêm nhiều dòng</button></div>`)}
      ${M('Làm thử hai cách', v.thu ? s(v.thu.moi) : '', veThu(v))}
      ${M('Nhật ký', nk.length, nk.length ? `<ul class="ds">${nkNgay.slice(0, 40).map(([ng, ds]) => ds.length > 3 ? `<li><button data-lam="nkngay" data-id="${s(ng)}"><span>Ngày ${T.ngayVN(ng)}<small>${ds.length} lần ghi, bấm để xem từng dòng</small></span></button></li>` : ds.map(x => li('ghiNgay', x, cauNgay(x), T.ngayVN(x.ngay) + ', ' + tenDong(x.dongId).toLowerCase() + (x.ghiChu ? '. ' + x.ghiChu : ''))).join('')).join('')}</ul>${nkNgay.length > 40 ? '<p class="nho">Đang hiện 40 ngày gần nhất. Bản đầy đủ có trong tệp Excel ở Cài đặt.</p>' : ''}` : '<p class="trong">Chưa ghi ngày nào.</p>')}
      ${M('Hái nấm', T.viet(hai.reduce((a, h) => a + (T.so(h.kg) || 0), 0)) + ' kg', (hai.length ? `<ul class="ds">${Object.entries(keGop).map(([ng, ds]) => ds.length > 3 ? `<li><button data-lam="haingay" data-id="${ng}"><span>Ngày ${T.ngayVN(ng)}<small>${ds.length} lần cân</small></span><span class="phai">${T.viet(ds.reduce((a, h) => a + (T.so(h.kg) || 0), 0))} kg</span></button></li>` : ds.map(x => li('ghiHai', x, tenDong(x.dongId), 'Ngày ' + T.ngayVN(x.ngay) + (x.loai ? ', ' + x.loai.toLowerCase() : ''), T.viet(T.so(x.kg)) + ' kg')).join('')).join('')}</ul>` : '') + '<button class="nut" data-lam="ghiHai">Ghi lần hái</button>')}
      ${M('Chi phí khác', T.tien(chi.reduce((a, c) => a + (T.so(c.tien) || 0), 0)), (chi.length ? `<ul class="ds">${chi.map(x => li('moChi', x, x.khoan || 'Khác', T.ngayVN(x.ngay) + (x.ghiChu ? ', ' + x.ghiChu : ''), T.tien(T.so(x.tien)))).join('')}</ul>` : '') + '<button class="nut" data-lam="moChi">Thêm khoản chi</button><p class="nho" style="margin-top:8px">Tiền rơm và tiền thuê nền đã ghi ở mục riêng, đừng ghi lại ở đây.</p>')}
      ${M('Ảnh', anh.length, (anh.length ? luoiAnh(anh.slice(0, 6)) : '') + `<div class="haicot"><button class="nut" data-lam="moAlbum" data-id="${s(v.id)}">${hm('khoanh')}Mở album</button><button class="nut" data-lam="chupAnh">${hm('chup')}Chụp thêm</button></div>`)}
      </div></section>`;
  }

  /* ALBUM ẢNH NHÀ MÌNH */
  const vuCua = x => con('vu').find(v => v.id === x.vuId), anhAlbum = () => xuat('anh').filter(x => vuCua(x));
  const nhanNgay = x => { const n = Album.ngayThu(x, vuCua(x)); return n === null ? T.ngayVN(x.ngay) : n < 0 ? `Trước meo ${-n} ngày` : 'Ngày ' + n; };
  const oAnh = x => `<button data-lam="xemanh" data-id="${s(x.id)}" aria-label="${s(['Ảnh', Album.luaCua(x)?.ten.toLowerCase(), 'ngày', T.ngayVN(x.ngay), tenDong(x.dongId).toLowerCase()].filter(Boolean).join(' '))}">${x.du ? `<img src="${s(x.du)}" alt="" loading="lazy">` : '<span>Ảnh trên máy khác</span>'}<em class="ngaychup">${nhanNgay(x)}</em></button>`;
  const luoiAnh = ds => `<div class="anhds album">${ds.map(oAnh).join('')}</div>`;
  const anhMau = k => { const a = anhCua(k); return a && `<button class="omau" data-lam="anhthat" data-id="${a.k}">${khungAnh(a)}<span><b>Ảnh mẫu</b>${s(a.ten.replace(/ \(.*\)/, ""))}</span></button>`; };
  function veAlbum() {
    const het = anhAlbum(), dsV = dsVu().filter(v => het.some(x => x.vuId === v.id)); if (albVu && !dsV.some(v => v.id === albVu)) albVu = '';
    const ds = albVu ? het.filter(x => x.vuId === albVu) : het, a = Album.xep(ds), dau = dauPhu('xanhtroi', 'khoanh', 'Album ảnh nhà mình', ds.length ? `${ds.length} ảnh${albVu ? '' : dsV.length > 1 ? ` của ${dsV.length} vụ` : ''}` : 'Chụp rồi xếp theo lứa nấm');
    const nut = `<div class="haicot" style="margin-top:0"><button class="nut" data-lam="chupAnh">${hm('chup')}Chụp ảnh</button><button class="nut" data-lam="anhCoSan">${hm('khoanh')}Ảnh có sẵn</button></div>`;
    const loc = dsV.length > 1 ? `<div class="chon" style="margin-top:12px"><button data-lam="albvu" data-id="" aria-pressed="${!albVu}">Mọi vụ</button>${dsV.map(v => `<button data-lam="albvu" data-id="${s(v.id)}" aria-pressed="${v.id === albVu}">${s(v.ten)}</button>`).join('')}</div>` : '';
    const kieu = ds.length ? `<div class="haicach"><button data-lam="albxem" data-id="lua" aria-pressed="${albXem === 'lua'}">${hm('caynam')}Theo lứa nấm</button><button data-lam="albxem" data-id="ngay" aria-pressed="${albXem === 'ngay'}">${hm('lich')}Theo ngày</button></div>` : '';
    const chua = a.chua.length ? `<button class="chuaxep" data-lam="xepanh">${hm('khoanh')}<span><b>${a.chua.length} ảnh chưa xếp lứa</b>Bấm để xếp, mỗi ảnh một cái chạm</span></button>` : '';
    const than = albXem === 'ngay' && ds.length
      ? `<section class="khoi"><div class="rong">${Album.theoNgay(ds).map(n => { const v = vuCua(n[0]), so = Album.ngayThu(n[0], v); return `<h3 class="ngayalb">${so === null ? 'Ngày ' + T.ngayDu(n[0].ngay) : (so < 0 ? `Trước xuống meo ${-so} ngày` : `Ngày ${so}`) + `<small>${T.ngayDu(n[0].ngay)}${!albVu && dsV.length > 1 ? ', ' + s(v.ten) : ''}</small>`}</h3>${luoiAnh(n)}`; }).join('')}</div></section>`
      : a.nhom.filter(n => n.lua.k !== 'khac' || n.anh.length).map(({ lua: l, anh }) => `<section class="khoi"><div class="rong"><h2>${hm(l.hinh)}<span>${l.ten}</span>${anh.length ? `<span class="dem">${anh.length} ảnh</span>` : ''}</h2>
          ${anh.length ? luoiAnh(anh) : `<p class="nho">Chưa có ảnh. ${l.khi}</p>`}${l.mau.length ? `<div class="haimau">${l.mau.slice(0, 2).map(anhMau).join('')}</div>` : ''}</div></section>`).join('');
    return `${dau}<section class="khoi"><div class="rong">${nut}${loc}${kieu}${chua}</div></section>${than}`;
  }

  function veTongKet() {
    const v = vuNay(); if (!v) return `${dauPhu('lanon', 'bieudo', 'Tổng kết')}<section class="khoi"><div class="rong"><div class="trong giua">${hm('trong')}<p>Có vụ và có số cân nấm thì phần này sẽ tự tính.</p></div></div></section>`;
    const k = PhanTich.tongKet(v, d), ng = nguong();
    const ngay = {}; for (const x of cua('nhatky', v.id)) { if (!v.ngayMeo) continue; const n = T.soNgay(v.ngayMeo, x.ngay); if (n < 0 || n > 60) continue; const o = ngay[n] ||= { sang: [], chieu: [] }; if (T.so(x.moSang) !== null) o.sang.push(T.so(x.moSang)); if (T.so(x.moChieu) !== null) o.chieu.push(T.so(x.moChieu)); }
    const ds = Object.entries(ngay).map(([n, o]) => ({ n: +n, sang: PhanTich.trungBinh(o.sang), chieu: PhanTich.trungBinh(o.chieu) })).filter(x => x.sang !== null || x.chieu !== null).sort((a, b) => a.n - b.n);
    const theoNgay = Object.entries(cua('hai', v.id).reduce((m, h) => { m[h.ngay] = (m[h.ngay] || 0) + (T.so(h.kg) || 0); return m; }, {})).sort();
    const kvu = con('vu').map(x => ({ x, k: PhanTich.tongKet(x, d) })).filter(o => o.k.nangSuat && o.k.kgNam).sort((a, b) => (a.x.ngayMeo || '').localeCompare(b.x.ngayMeo || ''));
    const YT = [['luoi', 'Lưới'], ['noiRom', 'Nơi mua rơm'], ['meo', 'Meo'], ['viTriMeo', 'Chỗ rải meo'], ['viSinh', 'Vi sinh, phụ gia'], ['nhom', 'Nhóm thử']], sv = PhanTich.soSanh(PhanTich.nangSuatDong(d, v.id), yeuTo);
    const lech = cua('nhatky', v.id).flatMap(x => [T.so(x.moSang), T.so(x.moChieu)]).filter(x => x !== null), ngoai = lech.filter(x => x < ng.moThap || x > ng.moCao).length;
    return `${dauPhu('lanon', 'bieudo', 'Tổng kết', s(v.ten))}<section class="khoi"><div class="rong"><div class="chon">${dsVu().map(x => `<button data-lam="xemvu" data-id="${s(x.id)}" aria-pressed="${x.id === v.id}">${s(x.ten)}</button>`).join('')}</div>
      <div class="sochinh"><div class="lon">${hm('hai')}<span>Năng suất: nấm trên 100 kg rơm</span><b>${k.nangSuat && k.kgNam ? T.viet(k.nangSuat) + ' kg' : 'Chưa tính được'}</b><span>${k.kgNam && k.kgRom ? `${T.viet(k.kgNam, 0)} kg nấm từ ${T.viet(k.kgRom, 0)} kg rơm${k.uocKgCuon ? ' (tạm tính 20 kg một cuộn)' : ''}` : 'Cần ghi số cuộn rơm và số kg nấm hái được'}</span></div>
      <div>${hm('tien')}<span>Tiền bán nấm</span><b>${T.tienGon(k.thu)}</b></div><div>${hm('chi')}<span>Tiền đã chi</span><b>${T.tienGon(k.tongChi)}</b></div><div>${hm(k.lai >= 0 ? 'luu' : 'gap')}<span>${k.lai >= 0 ? 'Còn lời' : v.ketThuc ? 'Bị lỗ' : 'Chưa bù đủ vốn'}</span><b class="${k.lai < 0 ? 'am' : ''}">${T.tienGon(Math.abs(k.lai))}</b></div><div>${hm('lich')}<span>Số ngày có ghi</span><b>${k.ngayGhi}</b></div></div>
      <p class="nho" style="margin-top:10px">Chưa trừ công nhà, trừ khi có ghi vào Chi phí khác.${k.thieuGia ? ' Có lần hái chưa ghi giá nên tiền bán đang thiếu.' : ''}</p>
      <div class="haicot"><button class="nut gon" style="width:100%" data-lam="cheptt">Chép bản tóm tắt</button><button class="nut gon" style="width:100%" data-lam="csvngay">Tải Excel (CSV)</button></div></div></section>
      ${k.nangSuat && k.kgNam ? `<section class="khoi"><div class="rong"><h2>${hm('bieudo')}So với nơi khác</h2>${H.thanh([{ ten: v.ten + (v.ketThuc ? '' : ' (đang hái, chưa đủ)'), v: k.nangSuat, chu: T.viet(k.nangSuat) + ' kg', chinh: true }, ...PhanTich.MOC.map(m => ({ ten: m.ten, v: m.kg, chu: T.viet(m.kg) + ' kg' }))])}<p class="nho" style="margin-top:10px">Kg nấm tươi trên 100 kg rơm khô. Nguồn ở phần Tài liệu.</p></div></section>` : ''}
      <section class="khoi"><div class="rong"><h2>${hm('do')}Nhiệt độ mô</h2>${ds.length ? H.bieuDoMo(ds, ng) + `<p style="margin-top:8px">${ngoai ? `${ngoai} trong ${lech.length} lần đo nằm ngoài khoảng ${ng.moThap}–${ng.moCao} °C.` : `Cả ${lech.length} lần đo đều nằm trong khoảng ${ng.moThap}–${ng.moCao} °C.`}</p><details class="muc"><summary>Xem bảng số</summary><div class="cuon"><table><tr><th>Ngày</th><th>Sáng °C</th><th>Chiều °C</th></tr>${ds.map(x => `<tr><td>${x.n}</td><td>${T.viet(x.sang)}</td><td>${T.viet(x.chieu)}</td></tr>`).join('')}</table></div></details>` : '<p class="trong">Ghi nhiệt độ mô vài ngày là có biểu đồ.</p>'}</div></section>
      ${veMoiTruong(v, ng)}
      <section class="khoi"><div class="rong"><h2>${hm('hai')}Hái theo ngày</h2>${theoNgay.length ? H.thanh(theoNgay.map(([a, b]) => ({ ten: 'Ngày ' + T.ngayVN(a) + (v.ngayMeo ? `, sau xuống meo ${T.soNgay(v.ngayMeo, a)} ngày` : ''), v: b, chu: T.viet(b) + ' kg', chinh: true }))) : '<p class="trong">Chưa có lần hái nào.</p>'}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('thu')}Làm thử hai cách</h2>${veThu(v)}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('nu')}Cách nào ra nhiều nấm hơn</h2><p class="nho">Mỗi chấm là một dòng nấm, vạch đứng là trung bình. Chỉ tính những dòng có cân nấm riêng.</p><div class="chon" style="margin-top:10px">${YT.map(([a, b]) => `<button data-lam="yeuto" data-id="${a}" aria-pressed="${a === yeuTo}">${b}</button>`).join('')}</div>${sv.ds.length ? H.chamNhom(sv.ds) + (sv.ket ? `<p class="ket ${sv.ket.muc}">${s(sv.ket.chu)}</p>` : '<p class="ket">Mới có một nhóm nên chưa so được.</p>') : '<p class="trong">Chưa có dòng nào ghi mục này và có cân nấm riêng.</p>'}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('lich')}So các vụ</h2>${kvu.length > 1 ? H.thanh(kvu.map(o => ({ ten: `${o.x.ten}, meo ngày ${T.ngayDu(o.x.ngayMeo) || 'chưa ghi'}, ${o.k.lai < 0 ? 'lỗ' : 'lời'} ${T.tienGon(Math.abs(o.k.lai))}`, v: o.k.nangSuat, chu: T.viet(o.k.nangSuat) + ' kg', chinh: true }))) + '<p class="nho" style="margin-top:10px">Các vụ khác mùa nên khác thời tiết. Muốn biết cách làm nào hơn thì so các dòng trong cùng một vụ.</p>' : '<p class="trong">Cần ít nhất hai vụ có cân nấm.</p>'}</div></section>`;
  }

  /* MÔI TRƯỜNG VÀ NẤM: gom số nhà tự đo với thời tiết đã qua để xem cái gì đi cùng cái gì */
  function veMoiTruong(v, ng) {
    const nk = cua('nhatky', v.id), ls = lichSuTroi().filter(t => !!t.mau === !!v.mau), ts = PhanTich.moiTruong(v, nk), tm = PhanTich.troiVaMo(v, nk, ls), nd = PhanTich.moVaNangSuat(v, d), benh = PhanTich.truocBenh(v, nk, ls);
    const muc = q => Math.abs(q.r) >= 0.7 ? 'khá rõ' : Math.abs(q.r) >= 0.4 ? 'vừa phải' : 'yếu', so = n => T.viet(n, 1);
    const khoang = t => { const lo = Math.min(t.min, t.tot[0]) - 2, hi = Math.max(t.max, t.tot[1]) + 2, p = x => ((x - lo) / (hi - lo) * 100).toFixed(1); return `<span class="khoangdo"><i class="tot" style="left:${p(t.tot[0])}%;width:${(p(t.tot[1]) - p(t.tot[0])).toFixed(1)}%"></i><i class="co" style="left:${p(t.min)}%;width:${Math.max(1.5, p(t.max) - p(t.min)).toFixed(1)}%"></i><b style="left:${p(t.tb)}%"></b></span>`; };
    const bang = ts.length ? `<ul class="thongso">${ts.map(t => `<li>${hm(t.hinh)}<div><div class="dong"><b>${t.ten}</b><strong>${so(t.tb)}${t.dv ? ' ' + t.dv : ''}</strong></div>${t.tot ? khoang(t) : ''}<p class="nho">${t.n} lần đo${t.n > 1 ? `, từ ${so(t.min)} đến ${so(t.max)}` : ''}. ${t.tot ? `${t.loai || 'Khoảng tốt'} ${t.tot[0]}–${t.tot[1]}${t.n >= 5 ? `, đạt ${Math.round(t.dat)} %` : ''}.` : t.ghi[0].toUpperCase() + t.ghi.slice(1) + '.'}</p></div></li>`).join('')}</ul>${ts.some(t => t.tot) ? '<p class="nho"><span class="mautot"></span>khoảng tốt theo tài liệu <span class="mauco"></span>số nhà mình đo, vạch đứng là trung bình</p>' : ''}` : `<p class="trong">Chưa có số đo nào. Nói “ngoài trời 32 độ, độ ẩm 75” hoặc mở Ghi số, phần Đo thêm.</p>`;
    /* Trời và mô: có số tự đo thì dùng, không thì dùng thời tiết đã qua */
    const tay = tm.qh ? [tm.doTay, tm.qh, `Ngoài trời buổi ${tm.buoi} (°C), nhà tự đo`] : tm.qhDuBao ? [tm.duBao, tm.qhDuBao, 'Trời nóng nhất trong ngày (°C)'] : null;
    const ii = troi()?.ngay?.indexOf(T.congNgay(T.homNay(), 1)) ?? -1, doan = !v.ketThuc && ii >= 0 && T.soNgay(v.ngayMeo || T.homNay(), T.homNay()) <= 25 ? PhanTich.doanMo(tm, T.so(troi().max[ii])) : null;
    const loi = q => q.may >= 0.05 ? { m: 'chua', t: `Chưa thấy mô đi theo trời, qua ${q.n} lần đo.` } : { m: 'ro', t: `Trời nóng thêm 1 °C thì mô ${q.doc >= 0 ? 'nóng thêm' : 'giảm'} khoảng ${so(Math.abs(q.doc))} °C, mức liên hệ ${muc(q)} (${q.n} lần đo).` };
    const veTM = tay ? H.tanXa(tay[0], { tx: tay[2], ty: `Mô buổi ${tm.qh ? tm.buoi : 'chiều'} (°C)`, qh: tay[1].may < 0.05 ? tay[1] : null }) + `<p class="ket ${loi(tay[1]).m}">${loi(tay[1]).t}</p>${doan ? `<p class="doan">${hm('do')}<span><b>Chiều mai mô khoảng ${so(doan.mo - doan.lech)}–${so(doan.mo + doan.lech)} °C</b>Đoán theo dự báo trời ${so(doan.max)} °C. ${doan.mo + doan.lech > ng.moCao ? 'Nên coi chừng mô quá nóng, trưa mai đo lại.' : doan.mo - doan.lech < ng.moThap ? 'Nên coi chừng mô nguội, chuẩn bị thêm rơm phủ.' : 'Nằm trong mức an toàn.'}</span></p>` : ''}` : `<p class="trong">Cần ít nhất ${PhanTich.DUCAP} lần đo mô có kèm nhiệt độ ngoài trời. Đang có ${Math.max(tm.doTay.length, tm.duBao.length)}.</p>`;
    const q = nd.qh, veND = q ? H.tanXa(nd.cap.map(c => ({ ...c, chu: c.ten })), { tx: 'Mô trung bình ngày 1–7 (°C)', ty: 'Kg nấm trên 100 kg rơm', qh: q.may < 0.05 ? q : null, dai: [ng.moTotTu, ng.moTotDen] }) + `<p class="ket ${q.may < 0.05 ? 'ro' : 'chua'}">${q.may < 0.05 ? `Dòng có mô ${q.doc > 0 ? 'ấm hơn' : 'mát hơn'} lúc nuôi tơ thường ra nhiều nấm hơn, mức liên hệ ${muc(q)}. Chưa chắc nhiệt độ là nguyên nhân, vì các dòng còn khác nhau về rơm và lưới.` : `Qua ${q.n} dòng, chưa thấy nhiệt độ mô lúc nuôi tơ đi cùng năng suất.`}</p>` : `<p class="trong">Cần ít nhất ${PhanTich.DUCAP} dòng có cân nấm riêng và có đo mô trong tuần đầu (bảng Đo từng dòng). Đang có ${nd.cap.length}.</p>`;
    return `<section class="khoi"><div class="rong"><h2>${hm('ngoai')}Môi trường của vụ này</h2>${bang}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('nong')}Trời nóng thì mô nóng theo bao nhiêu</h2>${veTM}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('dong')}Nhiệt độ mô và năng suất từng dòng</h2>${veND}</div></section>
      ${benh.length ? `<section class="khoi"><div class="rong"><h2>${hm('mocxanh')}Trước khi thấy bệnh</h2><p class="nho">Ba ngày trước mỗi lần thấy bệnh, để tìm điểm giống nhau.</p><ul class="thongso">${benh.slice(-6).reverse().map(b => `<li>${hm(HLA[b.x.laThuong] || 'khac')}<div><b>${s(b.x.laThuong)}, ${T.ngayVN(b.x.ngay)}, ${s(tenDong(b.x.dongId).toLowerCase())}</b><p class="nho">${[b.mo !== null && `mô trung bình ${so(b.mo)} °C`, b.am !== null && `độ ẩm ${T.viet(b.am, 0)} %`, b.mua !== null && `mưa ${T.viet(b.mua, 0)} mm`, b.uot && `rơm ướt ${b.uot} lần`, b.kho && `rơm khô ${b.kho} lần`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Chưa có số đo mấy ngày đó'}.</p></div></li>`).join('')}</ul></div></section>` : ''}`;
  }

  /* LÀM THỬ: mỗi bài so một cách mới với cách cũ. truong: ô của dòng nấm được điền sẵn theo cách đã chọn */
  const BAITHU = {
    meo: { ten: 'Rải thêm meo', cu: 'Meo như cũ', moi: 'Thêm meo', dan: 'Dòng làm mới rải nhiều hơn khoảng một phần ba, ví dụ 30 bịch thành 40 bịch.', luc: 'meo' },
    vitri: { ten: 'Rải meo hai mép', cu: 'Meo giữa dòng', moi: 'Meo hai mép', truong: 'viTriMeo', gt: ['Giữa dòng', 'Hai mép'], dan: 'Cùng số bịch meo, chỉ đổi chỗ rải.', luc: 'meo' },
    luoi: { ten: 'Phủ lưới', cu: 'Không lưới', moi: 'Có lưới', truong: 'luoi', gt: ['Không lưới', 'Có lưới'], dan: 'Phủ và gỡ lưới cùng ngày cho mọi dòng làm mới.' },
    rom: { ten: 'Rơm chỗ mới mua', cu: 'Rơm chỗ quen', moi: 'Rơm chỗ mới', truong: 'noiRom', dan: 'Hai loại rơm ủ cùng ngày, cùng cách. Mở từng dòng chọn đúng lô rơm.', luc: 'meo' },
    xop: { ten: 'Khều nhẹ cho rơm thoáng', cu: 'Để yên', moi: 'Khều rơm', dan: 'Lấy cây khều nhẹ mặt rơm trước khi ra nụ, đừng động vào chỗ tơ đã bện.' },
    tuoi: { ten: 'Đổi giờ hoặc số lần tưới', cu: 'Tưới như cũ', moi: 'Tưới chiều mát', dan: 'Tổng lượng nước hai bên bằng nhau, chỉ đổi giờ tưới.' },
    khac: { ten: 'Cách khác, tự đặt tên', cu: 'Cách cũ', moi: 'Cách mới', dan: 'Chỉ đổi đúng một thứ. Đổi hai thứ một lúc thì không biết nhờ cái nào.' },
  };
  function veThu(v) {
    const q = PhanTich.xetThu(d, v);
    if (!q) return `<p>Muốn biết cách mới có hơn không thì làm thử trên vài dòng, để dòng cũ bên cạnh mà so. Máy chia dòng và tính kết quả giùm.</p><button class="nut" style="margin-top:12px" data-lam="lamThu">${hm('thu')}Bắt đầu làm thử</button>`;
    const can = q.canA + q.canB, tong = q.a.length + q.b.length, so = ds => ds.map(x => x.ten).sort((a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true })).map(x => s(x)).join(', ') || 'chưa có';
    return `<div class="haiben"><div><b>${s(q.cu)}</b><span>Dòng ${so(q.a)}</span></div><div class="moi"><b>${s(q.moi)}</b><span>Dòng ${so(q.b)}</span></div></div>
      ${q.dan ? `<p class="nho">${s(q.dan)}</p>` : ''}<p class="ket ${can >= tong && tong ? 'ro' : ''}">Đã cân riêng ${can} trong ${tong} dòng. ${can < tong ? 'Mỗi lần hái nhớ cân riêng từng dòng này, cân chung thì không so được.' : ''}</p>
      ${q.khac.length ? `<p class="ket chua">Hai bên còn khác nhau về ${s(q.khac.join(', '))}. Nếu ghi đúng vậy thì kết quả có thể do chỗ đó, không phải do cách mới.</p>` : ''}
      ${q.ds.length ? H.chamNhom(q.ds) + (q.ket ? `<p class="ket ${q.ket.muc}">${s(q.ket.chu)}</p>` : '') : ''}
      <div class="haicot"><button class="nut gon" data-lam="xemThu">Xem cách chia</button><button class="nut gon nhe" data-lam="boThu">Bỏ bài thử</button></div>`;
  }

  /* TÀI LIỆU: bốn ngăn. Gõ vào ô tìm thì tìm trong cả bốn */
  const NGAN = [['kn', 'Kinh nghiệm', 'xanhla', 'cha'], ['anh', 'Ảnh thật', 'xanhtroi', 'chup'], ['nc', 'Nghiên cứu', 'tim', 'sach'], ['tin', 'Tin và giá', 'vang', 'tien']];
  const anhCua = k => VungMinh.anh.find(a => a.k === k);
  const khungAnh = (a, them = '') => `<span class="khunganh ${them}"><img data-that src="${s(VungMinh.src(a))}" alt="${s(a.ten + '. ' + a.chu)}" ${them ? '' : 'loading="lazy"'} decoding="async"><span class="cho">Đang tải ảnh</span><span class="hong">Chưa tải được ảnh. Có mạng thì mở lại phần này.</span></span>`;
  const theAnh = a => `<button class="theanh ${a.gap ? 'gap' : ''}" data-lam="anhthat" data-id="${a.k}">${khungAnh(a)}<b>${s(a.ten)}</b><span>${s(a.noi)}</span></button>`;
  const nguonLi = o => `<a href="${s(o.u)}" target="_blank" rel="noopener noreferrer">${s(o.s)}</a>`;
  const veLoi = o => `<li class="${o.m}">${o.m ? `<em>${VungMinh.MUC[o.m]}</em>` : ''}<p><b>${s(o.noi)}:</b> ${s(o.chu)}</p>${nguonLi(o)}${o.thu ? `<button class="nut gon" data-lam="lamThu" data-id="${o.thu}">${hm('thu')}Làm thử cách này</button>` : ''}</li>`;
  const veBuoc = (b, mo) => { const a = b.anh && anhCua(b.anh); return `<details class="muc buoc" data-muc="kn-${b.k}" ${mo ? 'open' : ''}><summary>${hm(b.hinh)}<span>${b.ten}</span><span class="dem">${b.y.length} lời kể</span></summary><div>${a ? `<button class="anhbuoc" data-lam="anhthat" data-id="${a.k}">${khungAnh(a)}<span>${s(a.ten)}</span></button>` : ''}<div class="rutra"><h3>Rút ra</h3><p>${s(b.rut)}</p><h3>Ở nhà mình</h3><p>${s(b.lam)}</p></div><ul class="loike">${b.y.map(veLoi).join('')}</ul></div></details>`; };
  const veBai = b => `<article class="bai ${b.gap ? 'gap' : ''}"><h3>${s(b.t)}</h3><p>${s(b.y)}</p>${b.a ? `<p class="ad">${s(b.a)}</p>` : ''}${nguonLi(b)}</article>`;
  const veTin = b => `<article class="bai"><p class="ngaytin">${s(b.ngay)}</p><h3>${s(b.t)}</h3><p>${s(b.y)}</p>${nguonLi(b)}</article>`;
  const veNgan = {
    kn: () => `<section class="khoi"><div class="rong"><h2>${hm('cha')}Nhà nông quanh vùng làm sao</h2><p class="nho">Gom từ nhà nông và báo ở Hậu Giang, Cần Thơ, Vĩnh Long, Đồng Tháp. Đây là lời kể, chưa phải thí nghiệm, nên thử vài dòng trước.</p><div class="cacbuoc">${VungMinh.buoc.map(b => veBuoc(b, moMuc.has('kn-' + b.k))).join('')}</div></div></section>`,
    anh: () => `<section class="khoi"><div class="rong"><button class="nut" data-lam="moAlbum">${hm('khoanh')}Mở album ảnh nhà mình</button></div></section>` + VungMinh.NHOMANH.map((t, i) => `<section class="khoi"><div class="rong"><h2>${hm(['caynam', 'meo', 'gap'][i])}${t}</h2><div class="luoianh">${VungMinh.anh.filter(a => a.nhom === i).map(theAnh).join('')}</div></div></section>`).join('') + '<section class="khoi"><div class="rong"><p class="nho">Bấm vào ảnh để xem lớn. Ảnh lấy từ kho ảnh tự do Wikimedia Commons, đã thu nhỏ, giữ tên người chụp và giấy phép. Phần lớn chụp ở nước khác, nên màu nấm có thể khác nấm nhà mình.</p></div></section>',
    nc: () => `<section class="khoi"><div class="rong"><div class="chon"><button data-lam="nhomtl" data-id="-1" aria-pressed="${nhomTL < 0}">Tất cả</button>${ThuVien.nhom.map((t, i) => `<button data-lam="nhomtl" data-id="${i}" aria-pressed="${i === nhomTL}">${hm(['u', 'meo', 'do', 'contrung', 'tien', 'nen'][i])}${t}</button>`).join('')}</div>${ThuVien.bai.filter(b => nhomTL < 0 || b.n === nhomTL).map(veBai).join('')}<p class="nho">Xem ngày ${ThuVien.xem}. Nghiên cứu làm ở nơi khác, nên thử trên vài dòng trước khi làm cả nền.</p></div></section>`,
    tin: () => `<section class="khoi"><div class="rong"><h2>${hm('tien')}Giá nấm rơm báo đã ghi</h2><p class="nho">Nghìn đồng một kg. <span class="maugia"></span>thu mua tại vùng trồng <span class="maugia cho"></span>bán ở chợ TP.HCM</p>${H.khoangGia(VungMinh.gia)}<p class="ket">Giá lên xuống theo rằm, Tết và mưa nhiều hay ít. Mỗi lần báo ghi một nơi, một loại nấm khác nhau, nên chỉ xem để ước chừng.</p></div></section><section class="khoi"><div class="rong"><h2>${hm('nhatky')}Tin gần đây</h2>${VungMinh.tin.map(veTin).join('')}<p class="nho">Xem ngày ${ThuVien.xem}. Tin không tự cập nhật.</p></div></section>`,
  };
  function veTimTL() {
    const q = tim.trim().toLowerCase(), hop = (...c) => c.join(' ').replace(/\u00a0/g, ' ').toLowerCase().includes(q), lay = (t, h, ds, f) => ds.length ? `<h2>${hm(h)}${t}</h2>${f(ds)}` : '';
    const loi = VungMinh.buoc.flatMap(b => b.y.filter(o => hop(b.ten, o.noi, o.chu, o.s)));
    return `<section class="khoi"><div class="rong kqtim">${lay('Kinh nghiệm', 'cha', loi, d => `<ul class="loike">${d.map(veLoi).join('')}</ul>`) + lay('Ảnh thật', 'chup', VungMinh.anh.filter(a => hop(a.ten, a.chu, a.noi)), d => `<div class="luoianh">${d.map(theAnh).join('')}</div>`) + lay('Nghiên cứu', 'sach', ThuVien.bai.filter(b => hop(b.t, b.y, b.a, b.s)), d => d.map(veBai).join('')) + lay('Tin và giá', 'tien', VungMinh.tin.filter(b => hop(b.t, b.y, b.s, b.ngay)), d => d.map(veTin).join('')) || '<p class="trong">Không có bài nào khớp. Thử gõ một từ thôi, ví dụ: meo.</p>'}</div></section>`;
  }
  function veTaiLieu() {
    return `${dauPhu('xanhtroi', 'sach', 'Tài liệu', 'Kinh nghiệm, ảnh, nghiên cứu và giá, có đường dẫn tới bản gốc')}<section class="khoi"><div class="rong"><label class="o" for="tim">Tìm trong tài liệu</label><input class="o" id="tim" type="search" value="${s(tim)}" autocomplete="off">
      <div class="ngan">${NGAN.map(([k, t, m, h]) => `<button class="${m}" data-lam="ngantl" data-id="${k}" aria-pressed="${k === nganTL && !tim.trim()}">${hm(h)}<span>${t}</span></button>`).join('')}</div></div></section><div id="dsbai">${tim.trim() ? veTimTL() : veNgan[nganTL]()}</div>`;
  }

  function veCaiDat() {
    const g = nguong(), N = [['moThap', 'Mô nguội hơn mức này thì nhắc phủ thêm (°C)'], ['moCao', 'Mô nóng hơn mức này thì nhắc mở áo (°C)'], ['demLanh', 'Đêm lạnh dưới mức này thì nhắc đậy rơm (°C)'], ['truaNong', 'Trưa nóng từ mức này thì nhắc đo mô (°C)'], ['muaLon', 'Mưa từ mức này thì nhắc che (mm một ngày)'], ['gioManh', 'Gió giật từ mức này thì nhắc chằn áo rơm (km/h)'], ['amThap', 'Độ ẩm không khí đo dưới mức này thì nhắc giữ ẩm (%)']];
    return `${dauPhu('xamnhat', 'rang', 'Cài đặt', `Phiên bản ${PHIENBAN.so}, ngày ${PHIENBAN.ngay}`)}
      <section class="khoi"><div class="rong"><h2>${hm('con')}Ai đang dùng máy này</h2>${oChon('cd-nguoi', 'Người ghi', NGUOI, cd.nguoi)}</div></section>
      <section class="khoi"><div class="rong"><h2>${hm('loa')}Đọc to lại</h2>${oChon('cd-doc', 'Sau khi nghe, đọc to những gì đã hiểu', [['1', 'Có'], ['0', 'Không']], cd.docLai ? '1' : '0')}<p class="nho" style="margin-top:8px">Chỉ đọc được khi điện thoại có giọng tiếng Việt.</p></div></section>
      <section class="khoi"><div class="rong cachnghe"><h2>${hm('mic')}Cách nghe giọng nói</h2>${cd.cachNghe === 'may' ? '<p style="margin-bottom:12px">Đang dùng <b>bộ nghe riêng</b> trong máy. Không cần Google, không cần mạng, tiếng nói không gửi đi đâu.</p><button class="nut nhe" data-lam="ngheGoogle">Quay về cách nghe của Google</button>' : '<p style="margin-bottom:12px">Đang nhờ <b>Google</b> nghe. Nếu nói mà không ra chữ thì tải bộ nghe riêng, khoảng 35 MB, chỉ tải một lần. Nên dùng wifi.</p><button class="nut" data-lam="taiNghe">Tải bộ nghe riêng</button>'}<p class="nghe" id="tienTai" aria-live="polite"></p></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('mic')}Từ máy hay nghe sai</h2><p style="margin-bottom:12px">Máy đã biết sẵn các từ như gom là rơm, mail là meo, gạ là rạ. Bạn sửa chữ nào trong ô nghe được thì máy tự nhớ thêm vào đây.</p>${cd.tuRieng.length ? `<ul class="ds turieng">${cd.tuRieng.map(([a, b], i) => `<li><button data-lam="botu" data-id="${i}"><span>${s(a)}<small>hiểu là ${s(b)}</small></span><span class="phai">Bỏ</span></button></li>`).join('')}</ul>` : ''}<button class="nut" data-lam="themtu" style="margin-top:10px">Dạy máy một từ</button></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('gui')}Gửi về một chỗ chung</h2><p style="margin-bottom:12px">Nối với Google Sheet của nhà thì mọi điện thoại cùng ghi vào một nơi. Không nối thì số liệu chỉ nằm trong máy này.</p>${ttGui()}${loiGui ? `<p class="am">Lần gửi vừa rồi không được: ${s(loiGui)}</p>` : ''}
        <div class="xep" style="margin-top:12px">${cd.url ? `<button class="nut" data-lam="guingay">Gửi ngay</button><button class="nut" data-lam="taolink">Tạo link cài sẵn cho máy khác</button><button class="nut nhe" data-lam="noi">Sửa địa chỉ và mã nhà</button>` : `<button class="nut" data-lam="noi">Nối với Google Sheet</button>`}</div></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('saoluu')}Sao lưu</h2><p style="margin-bottom:12px">Trình duyệt có thể tự xóa số liệu của trang lâu ngày không mở. Ghi xong ít phút là máy tự sao một bản để phòng xóa nhầm, và nhắc bạn gửi một tệp qua Zalo để phòng mất máy. ${cd.saoLuu ? 'Lần gần nhất: ' + T.ngayDu(T.homNay(new Date(cd.saoLuu))) + '.' : 'Máy này chưa sao lưu lần nào.'}</p>
        <div class="xep"><button class="nut" data-lam="saoluu">Gửi tệp sao lưu qua Zalo</button><button class="nut" data-lam="soZalo">${cd.zalo ? 'Zalo người nhận: ' + s(cd.zalo) : 'Ghi số Zalo người nhận'}</button><button class="nut" data-lam="nhaptep">Nhập tệp từ máy khác</button><input type="file" id="tepnhap" accept=".txt,.json,text/plain,application/json" hidden><div class="haicot" style="margin:0"><button class="nut nhe" data-lam="csvngay">Excel: nhật ký</button><button class="nut nhe" data-lam="csvdong">Excel: từng dòng</button></div></div></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('vitri')}Vị trí để xem thời tiết</h2><p style="margin-bottom:12px">${s(cd.noi)}: ${T.viet(cd.lat, 2)}, ${T.viet(cd.lon, 2)}</p><button class="nut" data-lam="vitri">Lấy vị trí ở nền nấm</button><p class="nho" style="margin-top:8px">Vị trí làm tròn khoảng 1 km, lưu trong máy, gửi cho Open-Meteo để hỏi thời tiết và đi kèm link cài sẵn cho người nhà.</p></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('chuong')}Mức cảnh báo</h2><form id="fnguong" class="xep">${N.map(([a, b]) => oSoTron('ng-' + a, b, g[a])).join('')}<button class="nut" type="submit">Lưu mức cảnh báo</button><button class="nut nhe" type="button" data-lam="ngbandau">Về mức ban đầu</button></form><p class="nho" style="margin-top:8px">Mức mô lấy từ Khuyến nông TP.HCM. Mức đêm lạnh, trưa nóng, mưa, gió và độ ẩm là số tạm đặt, sửa theo kinh nghiệm của nhà.</p></div></section>
      <section class="khoi"><div class="rong"><h2>${hm('dienthoai')}Khác</h2><div class="xep"><button class="nut" data-lam="xemBan">Kiểm tra bản mới</button>${caiNgay ? '<button class="nut" data-lam="caimay">Cài lên màn hình điện thoại</button>' : '<p>Muốn mở như một ứng dụng: trong menu của trình duyệt chọn “Thêm vào màn hình chính”.</p>'}${con('vu').some(v => v.mau) ? '<button class="nut" data-lam="xoamau">Xóa số mẫu</button>' : '<button class="nut" data-lam="thumau">Xem thử với số mẫu</button>'}<button class="nut do" data-lam="xoahet">Xóa hết số liệu trong máy này</button></div></div></section>`;
  }

  /* NHẬT KÝ NÓI: mỗi câu đã lưu, máy nghe ra sao, và chỗ tập cho máy quen giọng nhà */
  const layKy = () => { try { return JSON.parse(localStorage.getItem('nam-noiky')) || []; } catch (e) { return []; } };
  const luuKy = ds => { try { localStorage.setItem('nam-noiky', JSON.stringify(ds)); } catch (e) { } };
  function ghiKy(cau, may, hieu) { if (!cau) return ''; const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); luuKy(TapNghe.them(layKy(), { id, luc: Date.now(), nguoi: cd.nguoi, cau, may: may || '', hieu })); return id; }
  const dsCau = () => [...cd.cauTap.map(x => x.c), ...TapNghe.CAU.filter(c => !cd.boCau.includes(c) && !cd.cauTap.some(x => x.c === c))];
  const themCauTap = c => { if (!cd.cauTap.some(x => x.c === c)) cd.cauTap = [{ c }, ...cd.cauTap].slice(0, 60); cd.boCau = cd.boCau.filter(x => x !== c); luuCD(); };
  function veNoiKy() {
    const nay = T.homNay(), ngay = TapNghe.theoNgay(layKy(), t => T.homNay(new Date(t)));
    return `${dauPhu('lanhat', 'ghi', 'Nhật ký nói', 'Xem máy đã nghe gì mỗi ngày')}
      <section class="khoi"><div class="rong"><h2>${hm('mic')}Tập cho máy nghe</h2><p style="margin-bottom:12px">Bấm một câu rồi đọc. Máy nghe sai thì bấm <b>Dạy máy</b>, lần sau máy sẽ nhớ. Thêm những câu cha mẹ hay nói nhất.</p>
        <ul class="cautap">${dsCau().map((c, i) => `<li><button class="nut" data-lam="tap" data-id="${i}">${s(c)}${cd.cauDung.includes(c) ? '<small>Đã nghe đúng</small>' : ''}</button><button class="nut nhe" data-lam="boCau" data-id="${i}" aria-label="Bỏ câu ${s(c)}">Bỏ</button></li>`).join('')}</ul>
        <label class="ov">Thêm câu cha mẹ hay nói<input class="o" id="cauMoi" autocomplete="off" placeholder="Ví dụ: dòng ba bị mốc xanh"></label><button class="nut" data-lam="themCau">Thêm câu này</button></div></section>
      <section class="khoi"><div class="rong nhatnoi"><h2>${hm('lich')}Đã nói</h2>${ngay.length ? ngay.map(([n, ds]) => `<h3>${n === nay ? 'Hôm nay' : n === T.congNgay(nay, -1) ? 'Hôm qua' : T.ngayDu(n)}</h3><ul>${ds.map(x => `<li><small>${new Date(x.luc).toTimeString().slice(0, 5)}${x.nguoi ? ', ' + s(x.nguoi) : ''}</small><q>${s(x.cau)}</q>${x.may && TapNghe.gon(x.may) !== TapNghe.gon(x.cau) ? `<small>Máy nghe: “${s(x.may)}”</small>` : ''}${x.hieu?.length ? `<small>Đã ghi: ${s(x.hieu.join('; '))}</small>` : ''}<button class="nut nhe" data-lam="dayCau" data-id="${x.id}">Máy nghe sai câu này</button></li>`).join('')}</ul>`).join('') : '<p>Chưa có câu nào. Bấm Nói để ghi ở trang Hôm nay, lưu xong câu đó sẽ hiện ở đây.</p>'}</div></section>`;
  }
  /* Sau khi đọc một câu tập: so với câu đúng rồi cho dạy */
  function chamCau(cau) {
    const o = $('#cauNoi'), kq = $('#kq'), may = o.value; if (!kq) return;
    if (TapNghe.dung(may, cau)) { if (!cd.cauDung.includes(cau)) { cd.cauDung = [...cd.cauDung, cau].slice(-80); luuCD(); } kq.innerHTML = '<p class="caudoc" style="color:var(--noi)">Nghe đúng rồi</p>'; return; }
    to.mayNghe = may; kq.innerHTML = `<p class="nghe loi">Chưa đúng. Bấm Dạy máy, rồi đọc lại câu này.</p><button type="button" class="nut to" data-lam="dayMay">Dạy máy</button>`;
  }

  const MAN = { homnay: [veHomNay, 'nha', 'Hôm nay'], noiky: [veNoiKy, 'ghi', 'Nhật ký'], vu: [veVu, 'caynam', 'Vụ nấm'], ketqua: [veTongKet, 'bieudo', 'Tổng kết'], tailieu: [veTaiLieu, 'sach', 'Tài liệu'], caidat: [veCaiDat, 'rang', 'Cài đặt'] };
  function ve() {
    $('#man').innerHTML = bangMau() + (man === 'album' ? veAlbum : MAN[man][0])();
    $('#nav').innerHTML = Object.entries(MAN).map(([k, [, i, t]]) => `<button data-man="${k}" ${k === (man === 'album' ? 'vu' : man) ? 'aria-current="page"' : ''}>${hm(i)}<span>${t}</span></button>`).join('');
  }

  /* ---------- 4. CÁC TỜ NHẬP LIỆU ---------- */
  const DICHBENH = ['Mốc xanh', 'Mốc đen', 'Nấm mực', 'Nấm con chết', 'Nhện, côn trùng'], HLA = { 'Mốc xanh': 'mocxanh', 'Mốc đen': 'mocden', 'Nấm mực': 'nammuc', 'Nấm con chết': 'namchet', 'Nhện, côn trùng': 'contrung' };
  const NGUOI = [['Cha', 'Cha', 'cha'], ['Mẹ', 'Mẹ', 'me'], ['Con', 'Con', 'con'], ['Người khác', 'Người khác', 'nguoikhac']];
  /* Tìm bản đã ghi của đúng ngày đó, đúng dòng đó, do chính người này ghi */
  const banCu = (vuId, ngay, dongId) => cua('nhatky', vuId).filter(x => x.ngay === ngay && (x.dongId || '') === dongId && (!x.nguoi || x.nguoi === cd.nguoi)).at(-1);
  const LAM = {
    nhapTiep: () => moNhap(), boNhap() { xoaNhap(); giuCuon(ve); },
    /* Trả lời câu "số liệu của tôi đang nằm ở đâu" */
    luuDau() {
      const m = mucThat(), cuoi = Math.max(0, ...m.map(x => x.capNhat || 0)), cho = m.filter(x => x.choGui).length;
      const o = (h, t, c, nut = '') => `<section class="noiluu">${hm(h)}<div><h3>${t}</h3><p>${c}</p>${nut}</div></section>`;
      moTo('Số liệu lưu ở đâu', (tam ? o('gap', 'Trong máy này', 'Trình duyệt này không cho cất dữ liệu, đóng trang là mất số. Hãy tắt chế độ ẩn danh, hoặc mở bằng Chrome hay Safari.') : o('dienthoai', 'Trong máy này', `${m.length ? `Đang giữ ${m.length} mục. Lần lưu cuối lúc ${gioPhut(cuoi)}.` : 'Chưa có số nào.'} Bấm Lưu là số vào đây ngay, mất mạng vẫn lưu được.`))
        + o('saoluu', 'Tệp sao lưu', `${cd.saoLuu ? 'Lần gần nhất: ' + gioPhut(cd.saoLuu) + '.' : 'Chưa sao lưu lần nào.'} Gửi tệp cho người nhà qua Zalo, đổi máy thì nhập lại được cả ảnh.`, '<button type="button" class="nut" data-lam="saoluu">Gửi qua Zalo</button>')
        + o('thu', 'Bản tự sao trong máy', dsSao.length ? `Ghi xong ít phút là máy tự sao, giữ 7 ngày, không gồm ảnh. Lỡ xóa nhầm hết thì lấy lại ở đây. Bản mới nhất lúc ${gioPhut(dsSao[0].luc)}, có ${dsSao[0].so} mục.` : 'Chưa có. Ghi xong ít phút là máy tự sao, không cần bấm gì.', dsSao.length ? `<button type="button" class="nut nhe" data-lam="laySao" data-id="${s(dsSao[0].ngay)}">Lấy lại bản này</button>` : '')
        + o('gui', 'Google Sheet của nhà', cd.url ? (loiGui ? 'Lần gửi vừa rồi không được: ' + s(loiGui) : cho ? `Còn ${cho} mục chờ gửi. Có mạng là tự gửi.` : 'Đã gửi đủ.') : 'Chưa nối. Nối một lần thì mỗi lần lưu đều tự gửi thêm một bản lên Google.', cd.url ? '<button type="button" class="nut" data-lam="guingay">Gửi ngay</button>' : '<button type="button" class="nut nhe" data-lam="noi">Nối với Google Sheet</button>'), null);
    },
    dongto: () => thuDong(), xoato: async () => { if (!await hoi('Xóa mục này?', 'Xóa', true)) return; const { bang, id } = to.xoa; to.daSua = false; await Kho.xoa(bang, id, cd.nguoi); xongGhi('Đã xóa'); },

    ghiNgay(id) {
      const v = vuNay(); if (!v) return LAM.moVu();
      const nay = T.homNay(); let cu = id ? con('nhatky').find(x => x.id === id) : banCu(v.id, nay, ''); const x = cu || { ngay: nay, dongId: '' };
      moTo(cu && cu.ngay !== nay ? 'Sửa ngày ' + T.ngayVN(cu.ngay) : 'Ghi hôm nay', `
        <div class="noi"><button type="button" class="nut" data-lam="noi_bat" id="nutnoi">${hm('mic')}<span>Bấm để nói</span></button><label class="nho" for="cauNoi" style="color:var(--dat)">Ví dụ: “Mô sáng 33, chiều 35, tưới 2 thùng, không mưa”. Gõ cũng được.</label><textarea class="o" id="cauNoi" name="cauNoi" rows="2"></textarea><p class="nghe" id="nghe" aria-live="polite"></p><p class="nho" id="cauCu" style="color:var(--dat)" hidden></p></div>
        <div class="haicot" style="margin:0">${oNgay('ngay', 'Ngày', x.ngay)}${oDong(v.id, x.dongId)}</div>
        ${oSo('moSang', 'Mô buổi sáng (°C)', x.moSang, 1, 32)}${oSo('moChieu', 'Mô buổi chiều (°C)', x.moChieu, 1, 34)}
        ${oChon('am', 'Bóp nắm rơm thấy', [['khô', 'Khô', 'kho'], ['vừa', 'Vừa', 'vua'], ['ướt', 'Ướt', 'uot']], x.am)}${oSo('tuoi', 'Tưới mấy thùng', x.tuoi, 1, 0)}
        ${oChon('mua', 'Trời mưa', [['không', 'Không', 'khongmua'], ['nhỏ', 'Nhỏ', 'muanho'], ['vừa', 'Vừa', 'muavua'], ['lớn', 'Lớn', 'mualon']], x.mua)}${oSo('hai', 'Hái được mấy kg (nếu có)', '', 1, 0)}
        ${oChon('laThuong', 'Thấy gì lạ', [['', 'Không có', 'khongla'], ...DICHBENH.map(x => [x, x, HLA[x]])], x.laThuong || '')}<details class="muc dothem" ${DOTHEM.some(([k]) => x[k]) ? 'open' : ''}><summary>${hm('ngoai')}<span>Đo thêm: ngoài trời, độ ẩm, nước</span></summary><div class="xep"><p class="nho">Có dụng cụ gì thì ghi cái đó. Nên đặt nhiệt kế trong bóng mát, cao ngang ngực, đo cùng lúc với đo mô.</p><div class="haicot dodoi">${DOTHEM.map(([k, t]) => oSoTron(k, t, x[k])).join('')}</div></div></details>${oDai('ghiChu', 'Ghi chú', x.ghiChu, 'Ví dụ: đầu dòng 3 bị gió tốc áo rơm')}`,
        async r => {
          const { hai, ...nk } = r; if (!nk.ngay) return bao('Chưa chọn ngày');
          nk.cauNoi = [cu?.cauNoi, nk.cauNoi].filter(Boolean).join('. '); // câu mới nối vào câu cũ
          for (const [k, t] of [['moSang', 'Mô sáng (°C)'], ['moChieu', 'Mô chiều (°C)'], ...DOTHEM]) if (soLa(k, nk[k]) && !await hoi(`${t}: ${T.viet(T.so(nk[k]))} nghe lạ. Vẫn lưu?`, 'Vẫn lưu')) return;
          const coGi = COSO.some(k => nk[k]);
          if (!coGi && !T.so(hai)) return bao('Chưa nhập gì để lưu');
          if (coGi) await Kho.ghi('nhatky', { ...(cu || {}), ...nk, vuId: v.id }, cd.nguoi);
          if (T.so(hai)) await Kho.ghi('hai', { vuId: v.id, dongId: nk.dongId, ngay: nk.ngay, kg: hai, loai: '', gia: '' }, cd.nguoi);
          if ($('#cauNoi')?.value.trim()) ghiKy($('#cauNoi').value.trim(), to.mayNghe, []);
          xongGhi('Đã lưu');
        }, { xoa: cu && id ? { bang: 'nhatky', id: cu.id } : null });
      const c = $('#cauNoi'), f = $('#to form'); c.addEventListener('input', () => dienTuCau(c.value));
      /* Câu cũ chỉ để xem. Không đọc lại nó, nếu không "hái 5 ký" buổi sáng sẽ bị cộng thêm lần nữa */
      const veCauCu = () => { const o = $('#cauCu'); o.hidden = !cu?.cauNoi; o.textContent = cu?.cauNoi ? 'Đã nói lúc trước: “' + cu.cauNoi + '”' : ''; };
      veCauCu();
      /* Đổi ngày hoặc đổi dòng là sang bản ghi khác: ô nào chưa đụng tới thì lấy theo bản đó, ô vừa nhập thì giữ */
      if (!id) for (const k of ['ngay', 'dongId']) f.elements[k].addEventListener('change', () => {
        const moi = banCu(v.id, f.elements.ngay.value, f.elements.dongId.value), chu = z => String(z ?? '').replace(',', '.');
        for (const o of COSO.filter(k => k !== 'cauNoi')) if (chu(f.elements[o].value) === chu(cu?.[o])) datO(f.elements[o], moi?.[o] ?? '');
        cu = moi; veCauCu();
      });
    },
    /* NÓI ĐỂ GHI: bấm một nút là nghe luôn. Máy tự nhận câu nói thuộc mục nào (mốc của vụ, lô rơm, khoản chi, số đo, nấm hái)
       rồi hiện từng món để xem lại, bấm OK một lần là lưu hết */
    noiGhi() {
      const v = vuNay(), nay = T.homNay();
      const mon = new Map(), viec = new Map(); let cuoi = {}, homCu = 0; // mon: số đo; viec: việc đã làm; cuoi: lần hiểu trước, để giữ chỗ người dùng đã sửa tay
      moTo('Nói để ghi', `<div class="noi lon"><button type="button" class="micto" data-lam="noi_bat" id="nutnoi">${hm('noi')}<span>Bấm để nói</span></button><p id="nghe" class="nghe" aria-live="polite"></p>
          <label class="nho" for="cauNoi">Chữ máy nghe được. Sai thì sửa thẳng vào đây, gõ tay cũng được.</label><textarea class="o" id="cauNoi" name="cauNoi" rows="3"></textarea></div>
        <div id="hieu"></div>
        <div id="vidu"><h3>Nói như thường ngày</h3><p>${hm('u')}“Hôm nay ủ rơm”</p><p>${hm('meo')}“Bữa qua xuống meo”</p><p>${hm('do')}“Mô sáng 33, chiều 35”</p><p>${hm('ngoai')}“Ngoài trời 32 độ, độ ẩm 75”</p><p>${hm('hai')}“Dòng 5 hái 7 ký”</p><p>${hm('tien')}“Mua meo 2 triệu rưỡi”</p></div>
        <div id="ohom"></div>`,
        async r => {
          const ds = [...mon.values()].filter(x => !x.bo), vs = [...viec.values()].filter(x => !x.bo), ngay = T.congNgay(nay, Number(r.hom || 0)), cau = r.cauNoi, idDong = v ? Object.fromEntries(xepDong(v.id).map(x => [String(parseInt(x.ten) || x.ten), x.id])) : {};
          const lo = ds.filter(x => x.dong && !idDong[x.dong]); if (lo.length) return bao(`Vụ này chưa có dòng ${[...new Set(lo.map(x => x.dong))].join(', ')}. Bấm Bỏ ở món đó hoặc sửa lại số dòng.`);
          if (!ds.length && !vs.length && !cau) return bao('Chưa có gì để lưu. Bấm nút micro rồi nói.');
          for (const x of ds) if (SO[x.k]) { const n = T.so(x.v); if (n === null || n < 0) { bao('Ô này cần là số'); return $(`[data-mon="${x.id}"]`)?.focus(); } }
          for (const x of vs) { if (!x.ngay) return bao('Có việc chưa chọn ngày'); if (x.loai === 'rom' && !T.so(x.soCuon)) return bao('Lô rơm chưa có số cuộn'); if (/chi|nen/.test(x.loai) && !T.so(x.tien)) return bao('Khoản chi chưa có số tiền'); }
          const mocs = vs.filter(x => x.loai === 'moc'), trung = mocs.find((x, i) => mocs.some((y, j) => j < i && y.k === x.k && y.moi === x.moi)); if (trung) return bao('Có hai việc cùng ghi vào một mục. Bỏ bớt một việc.');
          const la = ds.filter(x => soLa(x.k, x.v));
          if (la.length && !await hoi(la.map(x => `${x.dong ? 'Dòng ' + x.dong + ', ' : ''}${TEN[x.k].toLowerCase()} ${T.viet(T.so(x.v))} ${SO[x.k]}`).join('; ') + ' nghe lạ. Vẫn lưu?', 'Vẫn lưu')) return;

          const hoan = [], ghiLai = async (b, x, cu) => { const m = await Kho.ghi(b, x, cd.nguoi); hoan.push([b, m.id, cu]); return m; };
          /* 1. Việc của vụ. Chưa có vụ, hoặc là việc mở đầu vụ mới, thì tạo vụ */
          let vuGhi = v, vuMoi = null; const taoVu = async them => ghiLai('vu', { ten: 'Vụ ' + (con('vu').filter(x => !x.mau).length + 1), giaBan: v && !v.mau ? v.giaBan || '' : '', ...them }, null);
          const moi = Object.fromEntries(mocs.filter(x => x.moi || !v).map(x => [x.k, x.ngay])), cu = Object.fromEntries(mocs.filter(x => !x.moi && v).map(x => [x.k, x.ngay])), nen = vs.find(x => x.loai === 'nen');
          if (nen) (Object.keys(moi).length || !v ? moi : cu).nenGia = giaDu(nen.tien);
          if (Object.keys(moi).length || !v) { vuMoi = await taoVu(moi); vuGhi = v ? v : vuMoi; }
          if (Object.keys(cu).length) await ghiLai('vu', { ...v, ...cu }, v);
          const vuTien = vuMoi || vuGhi; // mua rơm, mua meo nói cùng câu với việc mở đầu vụ mới thì vào vụ mới
          for (const x of vs) {
            if (x.loai === 'rom') await ghiLai('rom', { vuId: vuTien.id, noi: x.noi || '', soCuon: String(T.so(x.soCuon)), kgCuon: '', gia: giaDu(x.gia), loai: '', tinhTrang: '', ngay: x.ngay, ghiChu: 'Đã nói: ' + cau }, null);
            if (x.loai === 'chi') await ghiLai('chi', { vuId: vuTien.id, khoan: x.khoan, tien: giaDu(x.tien), ngay: x.ngay, ghiChu: 'Đã nói: ' + cau }, null);
          }
          /* 2. Số đo và nấm hái, gom theo từng dòng */
          const nhom = {}; for (const x of ds) (nhom[x.dong] ||= []).push(x); if (!ds.length && !vs.length) nhom[''] = [];
          const nhat = Object.keys(nhom).find(dg => !nhom[dg].length || nhom[dg].some(x => x.k !== 'hai')); let ghiCau = nhat === undefined && cau ? 'Đã nói: ' + cau : ''; // câu nói đi theo dòng có số đo; chỉ có hái thì nằm ở ghi chú của lần hái
          /* Vừa mở vụ mới thì số đo thường vẫn của nền đang chạy. Nhưng vụ cũ là số mẫu, đã kết thúc, hoặc số đo là nhiệt đống ủ, thì vào vụ mới */
          const vuCua = (dg, xs) => vuMoi && v && !dg && (v.mau || v.ketThuc || (xs.length && xs.every(x => x.k === 'nhietU'))) ? vuMoi : vuGhi, veCu = new Set();
          for (const [dg, xs] of Object.entries(nhom)) {
            const vuDo = vuCua(dg, xs); if (vuMoi && vuDo !== vuMoi) xs.forEach(x => veCu.add(x));
            const dongId = dg ? idDong[dg] : '', nk = {}; for (const x of xs) if (x.k !== 'hai') nk[x.k] = SO[x.k] ? String(T.so(x.v)) : x.v;
            const gia = cua('hai', vuDo.id).at(-1)?.gia || '';
            if (Object.keys(nk).length || dg === nhat) { const c = banCu(vuDo.id, ngay, dongId); await ghiLai('nhatky', { ...(c || { vuId: vuDo.id, dongId, ngay }), ...nk, ...(dg === nhat && cau ? { cauNoi: [c?.cauNoi, cau].filter(Boolean).join('. ') } : {}) }, c); }
            for (const x of xs) if (x.k === 'hai' && T.so(x.v)) { await ghiLai('hai', { vuId: vuDo.id, dongId, ngay, kg: String(T.so(x.v)), loai: '', gia: x.gia ? String(x.gia) : gia, ...(ghiCau ? { ghiChu: ghiCau } : {}) }, null); ghiCau = ''; }
          }
          const hoc = to.mayNghe ? TuMienNam.hoc(to.mayNghe, cau) : [], tuCu = cd.tuRieng; if (hoc.length) nhoTu(hoc);
          if (vuMoi && v) vuXem = vuMoi.id;
          const ky = ghiKy(cau, to.mayNghe, [...vs.map(docViec), ...ds.map(docMon)]);
          dongTo(); await napLai(); ve(); dongBo(true);
          const ke = [...vs.map(x => [HVIEC(x), docViec(x)]), ...ds.map(x => [HMON(x), docMon(x) + (veCu.has(x) ? ', ' + v.ten : '')]), ...hoc.map(([a, b]) => ['mic', `Nhớ rồi: nghe “${a}” hiểu là “${b}”`])], so = ds.length + vs.length;
          xongRo(so ? `Đã lưu ${so} món` : 'Đã lưu lời nói', ke, async () => { for (const [b, id, c] of hoan.reverse()) if (c) await Kho.ghi(b, c, c.nguoi); else await Kho.xoa(b, id, cd.nguoi); if (vuMoi && v) vuXem = v.id; if (hoc.length) { cd.tuRieng = tuCu; luuCD(); } luuKy(layKy().filter(y => y.id !== ky)); await napLai(); ve(); bao('Đã bỏ lần ghi vừa rồi'); dongBo(true); });
        }, { nut: 'OK, lưu', ngheXong: () => { $('#hieu').scrollIntoView?.({ block: 'center', behavior: 'smooth' }); const c = [...[...viec.values()].filter(x => !x.bo).map(docViec), ...[...mon.values()].filter(x => !x.bo).map(docMon)]; docTo2(c.length ? c.join('. ').replace(/(\d),(\d)/g, '$1 phẩy $2') + '. Đúng thì bấm OK.' : ''); } });

      const TEN = { moSang: 'Mô sáng', moChieu: 'Mô chiều', am: 'Bóp rơm', tuoi: 'Tưới', mua: 'Mưa', hai: 'Hái', laThuong: 'Thấy', ngoaiSang: 'Ngoài trời sáng', ngoaiChieu: 'Ngoài trời chiều', amSang: 'Độ ẩm sáng', amChieu: 'Độ ẩm chiều', nhietU: 'Đống ủ', phRom: 'pH rơm', phNuoc: 'pH nước', manNuoc: 'Nước mặn' };
      const SO = { moSang: '°C', moChieu: '°C', tuoi: 'thùng', hai: 'kg', ngoaiSang: '°C', ngoaiChieu: '°C', amSang: '%', amChieu: '%', nhietU: '°C', phRom: 'pH', phNuoc: 'pH', manNuoc: '‰' }, DOC = { '°C': 'độ', kg: 'ký', '%': 'phần trăm', '‰': 'phần ngàn', pH: '' };
      const docMon = x => `${x.dong ? 'Dòng ' + x.dong + ', ' : ''}${TEN[x.k].replace(/^(?!pH)./, c => c.toLowerCase())} ${String(x.v).toLowerCase().replace('.', ',')} ${SO[x.k] ? DOC[SO[x.k]] ?? SO[x.k] : ''}${x.gia ? ', giá ' + T.tien(x.gia) : ''}`.trim();
      const ngayNoi = ng => ng === nay ? 'hôm nay' : ng === T.congNgay(nay, -1) ? 'hôm qua' : 'ngày ' + T.ngayVN(ng);
      const docViec = x => x.loai === 'moc' ? `${MOC.find(m => m.k === x.k).ten}, ${ngayNoi(x.ngay)}${x.moi && v ? ', vụ mới' : ''}` : x.loai === 'rom' ? `Lô rơm ${T.viet(T.so(x.soCuon))} cuộn${T.so(x.gia) ? ', ' + T.tien(T.so(giaDu(x.gia))) + ' một cuộn' : ''}` : `${x.loai === 'nen' ? 'Thuê nền' : x.khoan}, ${T.tien(T.so(giaDu(x.tien)))}`;
      const HVIEC = x => x.loai === 'moc' ? MOC.find(m => m.k === x.k).hinh : { rom: 'cuon', chi: 'chi', nen: 'nen' }[x.loai];
      const coDong = new Set(v ? xepDong(v.id).map(x => String(parseInt(x.ten) || x.ten)) : []);
      const HMON = x => ({ moSang: 'do', moChieu: 'do', tuoi: 'tuoi', hai: 'hai', ngoaiSang: 'ngoai', ngoaiChieu: 'ngoai', amSang: 'doam', amChieu: 'doam', nhietU: 'u', phRom: 'ph', phNuoc: 'ph', manNuoc: 'man', am: { khô: 'kho', vừa: 'vua', ướt: 'uot' }[x.v], mua: { không: 'khongmua', nhỏ: 'muanho', vừa: 'muavua', lớn: 'mualon' }[x.v], laThuong: HLA[x.v] })[x.k] || 'ghi';
      const KHOAN = ['Meo giống', 'Vôi, phân, vi sinh', 'Công thuê', 'Lưới, dụng cụ', 'Xe chở', 'Khác'];
      const veViec = x => {
        const i = s(x.id), bo = `<button type="button" class="bomon" data-lam="boMon" data-id="${i}">Bỏ</button>`, o = (k, nhan, kieu = 'inputmode="decimal"') => `<label class="ov">${nhan}<input class="o" data-viec="${i}" data-o="${k}" value="${s(String(x[k] ?? '').replace('.', ','))}" autocomplete="off" ${kieu}></label>`;
        const ngay = `<label class="ov">Ngày làm<input class="o" type="date" data-viec="${i}" data-o="ngay" value="${s(x.ngay)}"></label>`, dau = (nhan, ten) => `<div class="dong">${hm(HVIEC(x))}<div class="tenviec">${nhan}<b>${ten}</b></div>${bo}</div>`;
        if (x.loai === 'rom') return `<div class="mon viecmon">${dau('Ghi vào mục Lô rơm', 'Mua rơm')}<div class="haicot" style="margin:0">${o('soCuon', 'Số cuộn')}${o('gia', 'Đồng một cuộn')}${o('noi', 'Mua ở đâu', '')}${ngay}</div></div>`;
        if (x.loai !== 'moc') return `<div class="mon viecmon">${dau(x.loai === 'nen' ? 'Ghi vào mục Nền' : 'Ghi vào mục Chi phí', x.loai === 'nen' ? 'Tiền thuê nền' : s(x.khoan))}${x.loai === 'chi' ? `<label class="ov">Chi cho<select class="o" data-viec="${i}" data-o="khoan">${KHOAN.map(k => `<option ${k === x.khoan ? 'selected' : ''}>${k}</option>`).join('')}</select></label>` : ''}<div class="haicot" style="margin:0">${o('tien', 'Số tiền (đồng)')}${ngay}</div></div>`;
        const m = MOC.find(y => y.k === x.k), cu = v && !x.moi && v[x.k] && v[x.k] !== x.ngay;
        return `<div class="mon viecmon">${dau(`${ngayNoi(x.ngay)[0].toUpperCase() + ngayNoi(x.ngay).slice(1)} là ngày`, m.ten)}${v && /^(ngayVoi|uBatDau|uXong|ngayMeo)$/.test(x.k) && (x.moi || v[x.k] || v.ngayMeo || v.ketThuc) ? `<div class="oc haivu"><label><input type="radio" name="vu-${i}" data-viec="${i}" data-o="moi" value="1" ${x.moi ? 'checked' : ''}><span>Vụ mới</span></label><label><input type="radio" name="vu-${i}" data-viec="${i}" data-o="moi" value="" ${x.moi ? '' : 'checked'}><span>Vụ đang có</span></label></div>` : ''}${cu ? `<p class="cuco">Đang ghi ngày ${T.ngayVN(v[x.k])}. Bấm OK là đổi thành ngày ${T.ngayVN(x.ngay)}.</p>` : ''}
          <div class="haicot docmuc" style="margin:0">${ngay}<label class="ov">Đổi mục khác<select class="o" data-viec="${i}" data-o="k">${MOC.map(y => `<option value="${y.k}" ${y.k === x.k ? 'selected' : ''}>${y.ten}</option>`).join('')}</select></label></div></div>`;
      };
      const veMon = () => {
        const ds = [...mon.values()].filter(x => !x.bo), vs = [...viec.values()].filter(x => !x.bo), h = $('#hieu'); if (!h) return; const co = !!$('#cauNoi').value.trim(); $('#vidu').hidden = co; $('#to .noi.lon').classList.toggle('gonlai', co);
        const mocs = vs.filter(x => x.loai === 'moc'), gan = mocs.some(x => x.k === 'uBatDau') && mocs.some(x => x.k === 'ngayMeo' && mocs.some(y => y.k === 'uBatDau' && y.ngay === x.ngay && !!y.moi === !!x.moi));
        h.innerHTML = !co ? '' : !ds.length && !vs.length ? '<p class="ket">Chưa nhận ra việc hay số nào. Bấm Lưu thì câu này vẫn được giữ lại trong nhật ký.</p>' : `<h3>Máy hiểu là</h3>${gan ? '<p class="cuco">Ủ rơm và xuống meo thường cách nhau vài ngày. Việc nào máy nghe dư thì bấm Bỏ.</p>' : ''}${vs.map(veViec).join('')}${ds.map(x => {
          const lo = x.dong && !coDong.has(x.dong), ten = `${x.dong ? 'Dòng ' + x.dong : 'Cả nền'}<b>${TEN[x.k]}${SO[x.k] && SO[x.k] !== 'pH' ? ` (${SO[x.k]})` : ''}</b>${x.gia ? `<small>giá ${T.tien(x.gia)} một ký</small>` : ''}${lo ? '<em>Vụ này chưa có dòng này</em>' : ''}`, bo = `<button type="button" class="bomon" data-lam="boMon" data-id="${s(x.id)}">Bỏ</button>`;
          return `<div class="mon ${lo ? 'loi' : ''}"><div class="dong">${hm(HMON(x))}<label for="mon-${s(x.id)}">${ten}</label>${bo}</div>${SO[x.k] ? `<div class="tang"><button type="button" data-tang="mon-${s(x.id)}" data-b="-1" aria-label="Bớt 1">−</button><input class="o" id="mon-${s(x.id)}" data-mon="${s(x.id)}" value="${s(String(x.v).replace('.', ','))}" inputmode="decimal" autocomplete="off"><button type="button" data-tang="mon-${s(x.id)}" data-b="1" aria-label="Thêm 1">+</button></div>` : `<p class="chumon" id="mon-${s(x.id)}">${s(x.v[0].toUpperCase() + x.v.slice(1))}</p>`}${/(Sang|Chieu)$/.test(x.k) ? `<button type="button" class="doibuoi" data-lam="doiBuoi" data-id="${s(x.id)}">Đổi sang buổi ${/Sang$/.test(x.k) ? 'chiều' : 'sáng'}</button>` : ''}</div>`;
        }).join('')}`;
        $('#ohom').hidden = !ds.length && !!vs.length; // chỉ có việc thì mỗi việc đã có ô ngày riêng
        const nut = $('#to button[type=submit]'); nut.textContent = vs.length === 1 && !ds.length && vs[0].loai === 'moc' ? 'OK, ' + ngayNoi(vs[0].ngay) + ' ' + MOC.find(m => m.k === vs[0].k).ten.replace(/^./, c => c.toLowerCase()) : ds.length + vs.length ? `OK, lưu ${ds.length + vs.length} món` : 'Lưu lời nói';
      };
      const veHom = n => { $('#ohom').innerHTML = oChon('hom', 'Số đo này của ngày', [['0', 'Hôm nay'], ['-1', 'Hôm qua'], ...(n < -1 ? [[String(n), 'Ngày ' + T.ngayVN(T.congNgay(nay, n))]] : [])], String(n)); };
      /* Máy đoán việc này ghi vào ô nào, của vụ nào */
      const xepViec = x => {
        const ra = { ...x, ngay: x.ngay || nay, moi: false }; if (x.loai !== 'moc') return ra;
        if (x.k === 'don') ra.k = v && (v.ngayMeo || v.ketThuc) ? 'ketThuc' : 'ngayVoi';
        if (x.k === 'dao') ra.k = x.lan >= 2 ? 'uDao2' : x.lan === 1 || !v?.uDao1 || v.uDao1 === ra.ngay ? 'uDao1' : 'uDao2';
        ra.moi = !v || (/^(ngayVoi|uBatDau)$/.test(ra.k) && !!(v.ngayMeo || v.ketThuc) && v[ra.k] !== ra.ngay) || (ra.k === 'ngayMeo' && !!v.ketThuc);
        return ra;
      };
      const hieu = () => {
        const o = $('#cauNoi'); o.style.height = 'auto'; if (o.scrollHeight) o.style.height = o.scrollHeight + 6 + 'px'; // ô chữ tự cao theo câu nói
        const k = LoiNoi.docHet(TuMienNam.sua($('#cauNoi').value, cd.tuRieng), nay), moi = {}, vMoi = {};
        for (const { dong, gia, ...o } of k.muc) for (const [key, gt] of Object.entries(o)) { const id = (dong || 'nen') + '_' + key, dau = String(gt) + (key === 'hai' && gia ? '@' + gia : ''); moi[id] = dau; if (cuoi[id] !== dau) mon.set(id, { id, dong, k: key, v: String(gt), ...(key === 'hai' && gia ? { gia } : {}) }); }
        for (const id of [...mon.keys()]) if (!(id in moi)) mon.delete(id);
        k.viec.forEach((x, i) => { const id = 'viec' + i + x.loai + (x.k || '') + (x.lan || ''), dau = JSON.stringify(x); vMoi[id] = 1; if (viec.get(id)?.goc !== dau) viec.set(id, { ...xepViec(x), id, goc: dau }); });
        for (const id of [...viec.keys()]) if (!(id in vMoi)) viec.delete(id);
        const lui = k.ngay ? Math.min(0, T.soNgay(nay, k.ngay)) : 0;
        cuoi = moi; if (lui !== homCu) { homCu = lui; veHom(lui); } veMon();
      };
      to.mon = mon; to.viec = viec; to.veMon = veMon; veHom(0);
      $('#cauNoi').addEventListener('input', hieu);
      $('#hieu').addEventListener('input', e => { const x = mon.get(e.target.dataset.mon), y = viec.get(e.target.dataset.viec); if (x) x.v = e.target.value; if (y && e.target.type !== 'radio' && e.target.tagName !== 'SELECT' && e.target.type !== 'date') y[e.target.dataset.o] = e.target.value; });
      $('#hieu').addEventListener('change', e => { const y = viec.get(e.target.dataset.viec), o = e.target.dataset.o; if (!y || !(e.target.type === 'radio' || e.target.type === 'date' || e.target.tagName === 'SELECT')) return; y[o] = o === 'moi' ? !!e.target.value : e.target.value; if (o === 'k' && !/^(ngayVoi|uBatDau|uXong|ngayMeo)$/.test(y.k)) y.moi = !v; veMon(); });
      batNoi();
    },
    boMon(id) { const x = to?.mon?.get(id) || to?.viec?.get(id); if (x) { x.bo = true; to.daSua = true; to.veMon(); } },
    doiBuoi(id) { const x = to?.mon?.get(id); if (!x) return; const cu = x.k, moi = /Sang$/.test(cu) ? cu.replace('Sang', 'Chieu') : cu.replace('Chieu', 'Sang'); for (const y of to.mon.values()) if (y !== x && !y.bo && y.dong === x.dong && y.k === moi) y.k = cu; x.k = moi; to.daSua = true; to.veMon(); },
    /* Bảng đo nhanh: mọi dòng trên một màn hình, điền xong lưu một lần */
    doNhanh() {
      const v = vuNay(); if (!v) return LAM.moVu();
      const dong = xepDong(v.id), ng = nguong(), chu = z => String(z ?? '').replace('.', ',');
      moTo('Đo từng dòng', `<div class="haicot" style="margin:0">${oNgay('ngay', 'Ngày', T.homNay())}${oChon('buoi', 'Buổi', [['moSang', 'Sáng'], ['moChieu', 'Chiều']], new Date().getHours() < 12 ? 'moSang' : 'moChieu')}</div>
        <p class="nho">Nhiệt độ mô, °C. Dòng nào không đo thì bỏ trống.</p>
        <div>${dong.map((x, i) => `<div class="dodong"><label for="do${i}">Dòng ${s(x.ten)}<small></small></label><input class="o" id="do${i}" name="do${i}" inputmode="decimal" enterkeyhint="next" autocomplete="off" data-so></div>`).join('')}</div>`,
        async r => {
          if (!r.ngay) return bao('Chưa chọn ngày');
          const ghi = dong.map((x, i) => ({ x, cu: banCu(v.id, r.ngay, x.id), so: r['do' + i] })).filter(o => o.so !== String(o.cu?.[r.buoi] ?? ''));
          if (!ghi.length) return bao('Chưa điền số nào mới');
          const la = ghi.filter(o => o.so && (T.so(o.so) < 10 || T.so(o.so) > 80));
          if (la.length && !await hoi(la.map(o => `Dòng ${o.x.ten}: ${T.viet(T.so(o.so))} °C`).join(', ') + ' nghe lạ. Vẫn lưu?', 'Vẫn lưu')) return;
          for (const { x, cu, so } of ghi) {
            const m = { ...(cu || {}), vuId: v.id, dongId: x.id, ngay: r.ngay, [r.buoi]: so };
            const conGi = COSO.some(k => m[k]);
            if (conGi) await Kho.ghi('nhatky', m, cd.nguoi); else await Kho.xoa('nhatky', cu.id, cd.nguoi); // xóa hết số thì bỏ luôn bản ghi
          }
          xongGhi('Đã lưu ' + ghi.length + ' dòng');
        });
      const f = $('#to form'), n = i => f.elements['do' + i]; let goc = dong.map(() => '');
      const danhDau = i => {
        const ngay = f.elements.ngay.value, buoi = f.elements.buoi.value, t = T.so(n(i).value), tuoi = v.ngayMeo && ngay ? T.soNgay(v.ngayMeo, ngay) : 0;
        const khac = cua('nhatky', v.id).filter(y => y.ngay === ngay && y.dongId === dong[i].id && y.nguoi && y.nguoi !== cd.nguoi && T.so(y[buoi]) !== null).at(-1);
        const la = t === null ? '' : t > ng.moCao ? 'Nóng, cần mở bớt áo' : t < ng.moThap && tuoi <= 11 ? 'Nguội, cần phủ thêm' : '';
        const o = n(i).closest('.dodong'); o.classList.toggle('la', !!la); o.querySelector('small').textContent = la || (khac ? `${khac.nguoi} đo ${T.viet(T.so(khac[buoi]))} °C` : '');
      };
      /* Đổi ngày hoặc buổi: ô chưa đụng tới lấy theo số đã ghi, ô vừa điền thì giữ */
      const nap = () => dong.forEach((x, i) => { const moi = chu(banCu(v.id, f.elements.ngay.value, x.id)?.[f.elements.buoi.value]); if (n(i).value === goc[i]) n(i).value = moi; goc[i] = moi; danhDau(i); });
      nap(); f.addEventListener('change', e => { if (e.target.name === 'ngay' || e.target.name === 'buoi') nap(); });
      dong.forEach((x, i) => { n(i).addEventListener('input', () => danhDau(i)); n(i).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (n(i + 1)) n(i + 1).focus(); else n(i).blur(); } }); });
    },
    nkngay(ng) { const v = vuNay(); moTo('Nhật ký ngày ' + T.ngayVN(ng), `<ul class="ds">${cua('nhatky', v.id).filter(x => x.ngay === ng).sort((a, b) => tenDong(a.dongId).localeCompare(tenDong(b.dongId), 'vi', { numeric: true })).map(x => li('ghiNgay', x, cauNgay(x), tenDong(x.dongId) + (x.nguoi ? ', ' + x.nguoi + ' ghi' : ''))).join('')}</ul>`, null); },
    ghiHai(id) {
      const v = vuNay(); if (!v) return LAM.moVu();
      const x = id ? con('hai').find(y => y.id === id) : { ngay: T.homNay(), dongId: cuoiDong, loai: 'Búp', gia: cua('hai', v.id).at(-1)?.gia || v.giaBan || '' };
      moTo(id ? 'Sửa lần hái' : 'Hái nấm', `${oDong(v.id, x.dongId)}${oSo('kg', 'Cân được (kg)', x.kg, 1, 0)}${oChon('loai', 'Loại nấm', ['Búp', 'Dù', 'Lẫn lộn'], x.loai)}${oSoTron('gia', 'Giá bán mỗi kg (đồng)', x.gia)}${oNgay('ngay', 'Ngày', x.ngay)}${oDai('ghiChu', 'Ghi chú', x.ghiChu)}`,
        async r => { if (!T.so(r.kg)) return bao('Chưa nhập số kg'); cuoiDong = r.dongId; await Kho.ghi('hai', { ...x, ...r, gia: giaDu(r.gia), vuId: v.id }, cd.nguoi); await xongGhi('Đã lưu ' + T.viet(T.so(r.kg)) + ' kg, ' + tenDong(r.dongId).toLowerCase()); if (!id && cua('dong', v.id).length > 1) bao('Đã lưu ' + T.viet(T.so(r.kg)) + ' kg, ' + tenDong(r.dongId).toLowerCase(), 'Ghi dòng kế', () => { const ds = xepDong(v.id), i = ds.findIndex(y => y.id === r.dongId); cuoiDong = ds[(i + 1) % ds.length].id; LAM.ghiHai(); }); }, { xoa: id ? { bang: 'hai', id } : null });
    },
    haingay(ng) { const v = vuNay(); moTo('Hái ngày ' + T.ngayVN(ng), `<ul class="ds">${cua('hai', v.id).filter(x => x.ngay === ng).map(x => li('ghiHai', x, tenDong(x.dongId), x.loai || '', T.viet(T.so(x.kg)) + ' kg')).join('')}</ul>`, null); },
    moVu(id) {
      const x = id ? con('vu').find(y => y.id === id) : { ten: 'Vụ ' + (con('vu').filter(v => !v.mau).length + 1), giaBan: dsVu()[0]?.giaBan || '' };
      moTo(id ? 'Sửa vụ' : 'Vụ mới', `${oChu('ten', 'Tên vụ', x.ten)}${oNgay('uBatDau', 'Ngày bắt đầu ủ rơm (nếu đã ủ)', x.uBatDau)}${oNgay('ngayMeo', 'Ngày xuống meo (nếu đã biết)', x.ngayMeo)}<h2>Nền</h2>${oSoTron('nenDienTich', 'Diện tích (m²)', x.nenDienTich)}${oSoTron('nenGia', 'Tiền thuê nền cho vụ này (đồng)', x.nenGia)}${oSoTron('nenVoi', 'Vôi rải nền (kg)', x.nenVoi)}${oChu('nenTruoc', 'Nền này vụ trước trồng gì', x.nenTruoc, ['Lúa', 'Nấm rơm', 'Rau màu', 'Bỏ trống'])}${oSoTron('giaBan', 'Giá bán chung mỗi kg (đồng)', x.giaBan)}${oDai('ghiChu', 'Ghi chú', x.ghiChu, 'Nền từng ngập chưa, xử lý thế nào')}`,
        async r => { if (!r.ten) return bao('Chưa đặt tên vụ'); const m = await Kho.ghi('vu', { ...x, ...r, giaBan: giaDu(r.giaBan) }, cd.nguoi); vuXem = m.id; xongGhi('Đã lưu ' + r.ten); }, { xoa: id ? { bang: 'vu', id } : null });
    },
    moRom(id) {
      const v = vuNay(), x = id ? con('rom').find(y => y.id === id) : { ngay: T.homNay() };
      moTo(id ? 'Sửa lô rơm' : 'Lô rơm mới', `${oChu('noi', 'Mua ở đâu', x.noi, goiCu('rom', 'noi'))}${oSo('soCuon', 'Số cuộn', x.soCuon, 10, 0)}${oSoTron('kgCuon', 'Mỗi cuộn nặng mấy kg (cân thử 5 cuộn)', x.kgCuon)}${oSoTron('gia', 'Giá mỗi cuộn, tính cả chở (đồng)', x.gia)}${oChon('loai', 'Loại rơm', ['Cắt máy', 'Cắt tay'], x.loai)}${oChon('tinhTrang', 'Tình trạng', ['Khô', 'Dính mưa', 'Có mốc'], x.tinhTrang)}${oNgay('ngay', 'Ngày chở về', x.ngay)}${oDai('ghiChu', 'Ghi chú', x.ghiChu)}`,
        async r => { if (!T.so(r.soCuon)) return bao('Chưa nhập số cuộn'); await Kho.ghi('rom', { ...x, ...r, gia: giaDu(r.gia), vuId: v.id }, cd.nguoi); xongGhi('Đã lưu lô rơm'); }, { xoa: id ? { bang: 'rom', id } : null });
    },
    moDong(id, nhieu) {
      const v = vuNay(), co = xepDong(v.id), cu = co.at(-1) || {}, soCuoi = Math.max(0, ...co.map(y => parseInt(y.ten) || 0)), x = id ? co.find(y => y.id === id) : { ...cu, id: undefined, mau: undefined, ghiChu: '', nhom: '', ten: String(soCuoi + 1) }, rom = cua('rom', v.id);
      moTo(id ? 'Sửa dòng ' + x.ten : nhieu ? 'Thêm nhiều dòng' : 'Dòng mới', `${nhieu ? oSo('soDong', 'Thêm mấy dòng', '10', 1, 0) + '<p class="nho">Các dòng này lấy chung thông tin bên dưới. Sau đó sửa riêng dòng nào làm khác.</p>' : oChu('ten', 'Số dòng', x.ten)}${oSoTron('soCuon', 'Số cuộn rơm mỗi dòng', x.soCuon)}${rom.length ? oLoc('romId', 'Rơm lấy từ lô', [['', 'Chưa chọn'], ...rom.map(r => [r.id, (r.noi || 'Lô rơm') + ', ' + T.viet(T.so(r.soCuon)) + ' cuộn'])], x.romId) : ''}${oSoTron('dai', 'Dài (m)', x.dai)}${oChu('meo', 'Meo mua ở đâu', x.meo, goiCu('dong', 'meo'))}${oSoTron('soMeo', 'Số bịch meo', x.soMeo)}${oChon('viTriMeo', 'Rải meo', ['Giữa dòng', 'Hai mép'], x.viTriMeo)}${oChon('luoi', 'Lưới', ['Có lưới', 'Không lưới'], x.luoi)}${oChu('viSinh', 'Vi sinh, phụ gia (tên và lượng)', x.viSinh, goiCu('dong', 'viSinh'))}${oChu('nhom', 'Nhóm thử (nếu đang thử cách mới)', x.nhom, goiCu('dong', 'nhom'))}${nhieu ? '' : oDai('ghiChu', 'Ghi chú', x.ghiChu)}`,
        async r => {
          const { soDong, ...q } = r;
          if (nhieu) { const k = Math.round(T.so(soDong) || 0); if (k < 1 || k > 100) return bao('Số dòng từ 1 đến 100'); let so = soCuoi; for (let i = 0; i < k; i++) await Kho.ghi('dong', { ...q, ten: String(++so), vuId: v.id }, cd.nguoi); return xongGhi('Đã thêm ' + k + ' dòng'); }
          if (!q.ten) return bao('Chưa nhập số dòng'); await Kho.ghi('dong', { ...x, ...q, vuId: v.id }, cd.nguoi); xongGhi('Đã lưu dòng ' + q.ten);
        }, { xoa: id ? { bang: 'dong', id } : null });
    },
    nhieuDong: () => LAM.moDong('', true),
    lamThu(ma) {
      const v = vuNay(); if (!v || v.ketThuc) return bao(v ? 'Vụ này đã xong, mở vụ mới rồi làm thử' : 'Mở vụ trước rồi mới làm thử được', 'Mở vụ mới', () => LAM.moVu());
      const m0 = BAITHU[ma] ? ma : 'meo', b = BAITHU[m0], n = xepDong(v.id).length;
      const nhac = k => { const x = BAITHU[k]; return s(x.dan) + (x.luc === 'meo' && v.ngayMeo && v.ngayMeo <= T.homNay() ? ' <b>Vụ này đã xuống meo rồi, nên để dành bài này cho vụ sau.</b>' : ''); };
      moTo('Làm thử hai cách', `<p>Chỉ đổi một thứ, còn lại làm y như nhau. Hai dòng kề nhau là một cặp, máy bốc thăm dòng nào làm cách mới.</p>${oLoc('bai', 'Muốn thử gì', Object.entries(BAITHU).map(([k, x]) => [k, x.ten]), m0)}<p class="ket" id="danthu">${nhac(m0)}</p>${oChu('cu', 'Gọi cách cũ là', b.cu)}${oChu('moi', 'Gọi cách mới là', b.moi)}${oSo('soCap', 'Số cặp dòng', '5', 1, 0)}<p class="nho">5 cặp là 10 dòng, ít hơn thì khó kết luận. ${n ? `Vụ này đang có ${n} dòng, thiếu bao nhiêu máy thêm cho đủ.` : 'Vụ này chưa có dòng nào, máy sẽ thêm cho đủ.'}</p>`,
        async r => {
          const x = BAITHU[r.bai], k = Math.round(T.so(r.soCap) || 0), cu = r.cu.trim(), moi = r.moi.trim();
          if (!cu || !moi || cu === moi) return bao('Hai cách cần có tên khác nhau'); if (k < 2 || k > 30) return bao('Số cặp từ 2 đến 30');
          let ds = xepDong(v.id); const dinh = ds.slice(0, 2 * k).filter(y => y.nhom && y.nhom !== cu && y.nhom !== moi || y.nhom && v.thu);
          if (dinh.length && !await hoi(`${dinh.length} dòng đã có nhóm thử trước đó. Chia lại từ đầu?`, 'Chia lại')) return;
          for (const y of v.thu ? ds.filter(y => y.nhom === v.thu.cu || y.nhom === v.thu.moi) : []) await Kho.ghi('dong', { ...y, nhom: '' }, cd.nguoi);
          let so = Math.max(0, ...ds.map(y => parseInt(y.ten) || 0)); const mau = ds.at(-1) || {};
          for (let i = ds.length; i < 2 * k; i++) await Kho.ghi('dong', { ...mau, id: undefined, mau: v.mau, ghiChu: '', nhom: '', ten: String(++so), vuId: v.id }, cd.nguoi);
          await napLai(); ds = xepDong(v.id);
          for (const c of PhanTich.chiaThu(ds, k)) await Kho.ghi('dong', { ...ds.find(y => y.id === c.id), nhom: c.moi ? moi : cu, ...(x.gt ? { [x.truong]: x.gt[c.moi ? 1 : 0] } : {}) }, cd.nguoi);
          await Kho.ghi('vu', { ...con('vu').find(y => y.id === v.id), thu: { ma: r.bai, cu, moi, dan: x.dan, truong: x.truong || '', luc: T.homNay() } }, cd.nguoi);
          await xongGhi('Đã chia ' + 2 * k + ' dòng'); LAM.xemThu();
        }, { nut: 'Chia dòng', hoiBo: 'Thôi, không làm thử?' });
      $('#bai').addEventListener('change', e => { const x = BAITHU[e.target.value]; $('#danthu').innerHTML = nhac(e.target.value); $('#cu').value = x.cu; $('#moi').value = x.moi; });
    },
    xemThu() {
      const v = vuNay(), q = v && PhanTich.xetThu(d, v); if (!q) return;
      moTo('Cách chia dòng', `<p>${s(q.dan || '')}</p><ul class="chiadong">${xepDong(v.id).filter(x => x.nhom === q.cu || x.nhom === q.moi).map(x => `<li class="${x.nhom === q.moi ? 'moi' : ''}"><b>Dòng ${s(x.ten)}</b><span>${s(x.nhom)}</span></li>`).join('')}</ul><div class="rutra"><h3>Để so cho đúng</h3><p>Cắm cây que có buộc dây ở dòng làm mới cho khỏi lộn.</p><p>Tưới, đậy, mở áo, hái cùng lúc cho cả hai bên.</p><p>Mỗi lần hái cân riêng từng dòng, ghi vào Hái nấm.</p></div>`, null);
    },
    async boThu() {
      const v = vuNay(); if (!v?.thu || !await hoi('Bỏ bài thử này? Số cân và số đo vẫn còn, chỉ bỏ phần chia nhóm.', 'Bỏ bài thử', true)) return;
      for (const y of cua('dong', v.id).filter(y => y.nhom === v.thu.cu || y.nhom === v.thu.moi)) await Kho.ghi('dong', { ...y, nhom: '' }, cd.nguoi);
      await Kho.ghi('vu', { ...v, thu: null }, cd.nguoi); xongGhi('Đã bỏ bài thử');
    },
    ngantl(k) { nganTL = k; tim = ''; ve(); },
    anhthat(k) {
      const a = anhCua(k); if (!a) return;
      moTo('Ảnh thật', `${khungAnh(a, 'lon')}<h2>${s(a.ten)}</h2><p>${s(a.chu)}</p><p class="nho">Nơi chụp: ${s(a.noi)}. Người chụp: ${s(a.tg)}. Giấy phép: <a href="${s(VungMinh.giayPhep(a))}" target="_blank" rel="noopener noreferrer">${s(a.g)}</a>. <a href="${s(VungMinh.trang(a))}" target="_blank" rel="noopener noreferrer">Bản gốc trên Wikimedia Commons</a>, ở đây đã thu nhỏ.</p><button type="button" class="nut" data-lam="anhke" data-id="${a.k}">Ảnh kế tiếp</button>`, null);
    },
    anhke(k) { const ds = VungMinh.anh, i = ds.findIndex(a => a.k === k); LAM.anhthat(ds[(i + 1) % ds.length].k); },
    moChi(id) {
      const v = vuNay(), x = id ? con('chi').find(y => y.id === id) : { ngay: T.homNay() };
      moTo(id ? 'Sửa khoản chi' : 'Khoản chi mới', `${oChon('khoan', 'Chi cho', ['Meo giống', 'Vôi, phân, vi sinh', 'Công thuê', 'Lưới, dụng cụ', 'Xe chở', 'Khác'], x.khoan)}${oSoTron('tien', 'Số tiền (đồng)', x.tien)}${oNgay('ngay', 'Ngày', x.ngay)}${oDai('ghiChu', 'Ghi chú', x.ghiChu)}`,
        async r => { if (!T.so(r.tien)) return bao('Chưa nhập số tiền'); await Kho.ghi('chi', { ...x, ...r, tien: giaDu(r.tien), vuId: v.id }, cd.nguoi); xongGhi('Đã lưu khoản chi'); }, { xoa: id ? { bang: 'chi', id } : null });
    },
    moc(id, b) {
      const v = vuNay(), k = b.dataset.k, m = MOC.find(x => x.k === k), ten = m.ten;
      moTo(ten, `<div class="mocto">${hm(m.hinh)}<p>${v[k] ? 'Đang ghi ngày ' + T.ngayDu(v[k]) + '.' : k === 'ngayNu' ? 'Thấy hôm nay thì bấm luôn nút dưới. Thấy hôm khác thì đổi ngày.' : 'Làm hôm nay thì bấm luôn nút dưới. Làm hôm khác thì đổi ngày.'}</p></div>${oNgay(k, k === 'ngayNu' ? 'Ngày thấy' : 'Ngày làm', v[k] || T.homNay())}${v[k] ? '<p class="nho">Bỏ trống ngày rồi lưu để xóa mốc này.</p>' : ''}`, async r => { await Kho.ghi('vu', { ...v, ...r }, cd.nguoi); xongGhi('Đã lưu: ' + ten.toLowerCase()); }, { nut: v[k] ? 'Lưu' : k === 'ngayNu' ? 'OK, thấy rồi' : 'OK, đã làm' });
    },
    /* CHỤP ẢNH: bấm một nút là mở máy ảnh. Chụp xong ảnh vào sổ ngay, phần mô tả bên dưới để trống cũng được */
    chupAnh() { if (!vuNay()) return LAM.moVu(); dungNoi(); try { sessionStorage.setItem('dangchup', Date.now()); } catch (e) { } $('#mayanh').click(); },
    anhCoSan() { if (!vuNay()) return LAM.moVu(); dungNoi(); $('#khoanh').click(); },
    async boanh(id) {
      if (!await hoi('Bỏ ảnh này?', 'Bỏ ảnh', true) || !to?.anh) return;
      await Kho.xoa('anh', id, cd.nguoi); to.anh = to.anh.filter(x => x.id !== id); await napLai(); to.anh.length ? veXemTruoc() : dongTo();
    },
    moAlbum(id) { if (man !== 'album') { tuAlbum = man; cuonCu = scrollY; try { history.pushState({ album: 1 }, ''); } catch (e) { } } if (to) dongTo(true); man = 'album'; albVu = id || ''; ve(); scrollTo(0, 0); },
    albvu(id) { albVu = id; giuCuon(ve); }, albxem(k) { albXem = k; giuCuon(ve); },
    /* Mở một ảnh: ảnh nhà bên trái, ảnh để so bên phải */
    xemanh(id) {
      const x = con('anh').find(y => y.id === id); if (!x) return; const v = vuCua(x), link = /^https:\/\/drive\.google\.com\//.test(x.link || '') ? x.link : '', l0 = Album.luaCua(x), ngay = nhanNgay(x);
      const boTruoc = l0 && !x.loai ? String(x.ghiChu || '').replace(/^(Dòng nấm|Mốc, bệnh|Rơm, đống ủ|Nhãn meo, vi sinh|Khác)(\. |$)/, '') : x.ghiChu;
      moTo('Ảnh ngày ' + T.ngayVN(x.ngay), `<div class="sosanh"><button type="button" class="benso" data-lam="phong" aria-label="Phóng to ảnh nhà mình">${x.du ? `<img src="${s(x.du)}" alt="Ảnh nhà mình"><em>Ảnh nhà${ngay ? ', ' + s(ngay).toLowerCase() : ''}</em>` : '<span class="kophai">Ảnh gốc nằm trên máy đã chụp</span>'}</button><div id="benphai"></div></div>
        <p class="nho" style="margin-top:-8px">${s([v?.ten, tenDong(x.dongId).toLowerCase(), x.nguoi && x.nguoi + ' ghi'].filter(Boolean).join(', '))}. Bấm vào ảnh để phóng to.</p>${link ? `<a class="nut" href="${s(link)}" target="_blank" rel="noopener">Mở ảnh trên Google Drive</a>` : ''}
        ${oChon('loai', 'Ảnh này là lứa nào', LOAIANH, l0?.k || '')}${oNgay('ngay', 'Ngày chụp', x.ngay)}${oDong(x.vuId, x.dongId)}${oDai('ghiChu', 'Mô tả', boTruoc)}`,
        async r => { if (!r.ngay || r.ngay > T.homNay()) return bao('Ngày chụp chưa đúng'); await Kho.ghi('anh', { ...x, ...r, loai: r.loai || '', dongId: r.dongId || '' }, cd.nguoi); xongGhi('Đã lưu ảnh'); }, { xoa: { bang: 'anh', id }, soAnh: { x, i: 0 } });
      veBenPhai();
      $('#to form').addEventListener('change', e => { if (e.target.name === 'loai') { to.soAnh.x = { ...to.soAnh.x, loai: e.target.value }; to.soAnh.i = 0; veBenPhai(); } });
    },
    doiso() { to.soAnh.i++; veBenPhai(); },
    phong(id, b) { b.closest('.sosanh').classList.toggle(b.classList.contains('benso') && b.parentElement.id !== 'benphai' ? 'totrai' : 'tophai'); },
    /* Xếp nhanh những ảnh chưa có lứa: hiện từng tấm, bấm một cái là sang tấm sau */
    xepanh() { const ds = Album.xep(albVu ? anhAlbum().filter(x => x.vuId === albVu) : anhAlbum()).chua; if (!ds.length) return bao('Ảnh nào cũng đã xếp'); moTo('Xếp ảnh', '<div id="xepto" class="xep"></div>', null, { xep: ds, khiDong: ve }); veXep(); },
    async xeplua(k) { const x = to?.xep?.[0]; if (!x || to.dang) return; to.dang = true; const t = to; try { await Kho.ghi('anh', { ...await Kho.lay('anh', x.id), loai: k }, cd.nguoi); await napLai(); t.xep.shift(); t.so = (t.so || 0) + 1; } finally { t.dang = false; } if (to !== t) return; if (t.xep.length) return veXep(); dongTo(); bao(`Đã xếp ${t.so} ảnh`); dongBo(true); },
    xepsau() { to.xep.shift(); to.xep.length ? veXep() : dongTo(); },
    chonvu() { moTo('Chọn vụ', `<ul class="ds">${dsVu().map(v => li('xemvu', v, v.ten, v.ngayMeo ? 'Xuống meo ' + T.ngayDu(v.ngayMeo) : 'Chưa xuống meo', v.ketThuc ? 'Đã xong' : '')).join('')}</ul><button type="button" class="nut" data-lam="moVu">Thêm vụ mới</button>`, null); },
    xemvu(id) { vuXem = id; if (to) dongTo(); ve(); },
    yeuto(id) { giuCuon(() => { yeuTo = id; ve(); }); }, nhomtl(id) { nhomTL = +id; ve(); },
    cheptt: () => chep(tomTat(vuNay())),
    csvngay: () => guiTep('nhat-ky-nam-rom.csv', csvNgay(), 'text/csv'), csvdong: () => guiTep('tung-dong-nam-rom.csv', csvDong(), 'text/csv'),

    /* ---------- 6. CÀI ĐẶT ---------- */
    noi() {
      moTo('Nối với Google Sheet', `<p>Làm theo tệp HUONG-DAN.md để có hai thứ dưới đây. Người ở nhà không cần làm bước này, chỉ cần mở link cài sẵn.</p>${oChu('url', 'Địa chỉ ứng dụng web', cd.url, [], 'inputmode="url" placeholder="https://script.google.com/macros/s/…/exec"')}${oChu('ma', 'Mã nhà', cd.ma)}${cd.url ? '<button type="button" class="nut do" data-lam="bonoi">Thôi nối</button>' : ''}`,
        async r => { if (!urlDung(r.url)) return bao('Địa chỉ phải bắt đầu bằng https://script.google.com/macros/s/ và kết thúc bằng /exec'); if (r.ma.length < 10) return bao('Mã nhà cần ít nhất 10 ký tự'); cd = { ...cd, url: r.url, ma: r.ma, moc: 0 }; luuCD(); dongTo(); ve(); dongBo(false); });
    },
    async bonoi() { if (await hoi('Thôi nối máy này với Google Sheet? Số liệu trong máy vẫn còn.', 'Thôi nối', true)) { cd = { ...cd, url: '', ma: '', moc: 0 }; luuCD(); dongTo(); ve(); } },
    themtu() {
      moTo('Dạy máy một từ', `${oChu('sai', 'Máy hay viết thành', '', [], 'placeholder="Ví dụ: gơm"')}${oChu('dung', 'Đúng ra là', '', [], 'placeholder="Ví dụ: rơm"')}<p class="nho">Từ này chỉ dùng trên máy này. Đừng dạy những chữ hay dùng như “sáng”, “hai”, vì câu nào có chữ đó cũng bị đổi.</p>`,
        async r => { const a = r.sai.toLowerCase(), b = r.dung.toLowerCase(); if (!a || !b || a === b) return bao('Điền cả hai ô'); if (/\d/.test(a + b)) return bao('Chỉ dạy chữ, không dạy số'); nhoTu([[a, b]]); dongTo(); ve(); bao(`Đã lưu: ${a} hiểu là ${b}`); });
    },
    botu(i) { cd.tuRieng = cd.tuRieng.filter((_, k) => k !== +i); luuCD(); giuCuon(ve); bao('Đã bỏ từ này'); },
    guingay: () => dongBo(false),
    taolink() { const g = btoa(unescape(encodeURIComponent(JSON.stringify({ url: cd.url, ma: cd.ma, lat: cd.lat, lon: cd.lon, noi: cd.noi })))); chep(location.href.split('#')[0] + '#caidat=' + g.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), 'Đã chép link. Chỉ gửi cho người trong nhà, vì ai có link cũng ghi được vào sổ.'); },
    async laySao(ngay) {
      const b = (await Kho.banSao()).find(x => x.ngay === ngay); if (!b) return bao('Không còn bản này');
      if (!await hoi(`Lấy lại ${b.so} mục từ bản sao lúc ${gioPhut(b.luc)}? Số ghi sau đó vẫn giữ.`, 'Lấy lại')) return;
      let n = 0; for (const k of Kho.BANG) if (b.du[k]) n += await Kho.gop(k, b.du[k], false);
      if (to) dongTo(); await napLai(); ve(); bao(n ? `Đã lấy lại ${n} mục` : 'Không thiếu mục nào');
    },
    soZalo() {
      moTo('Zalo người nhận', `<p>Số Zalo của người trong nhà giữ tệp sao lưu. Số này chỉ nằm trong máy này.</p>${oChu('zalo', 'Số điện thoại Zalo', cd.zalo, [], 'inputmode="tel" placeholder="Để trống nếu không cần"')}`,
        async r => { const so = r.zalo.replace(/[\s.+-]/g, '').replace(/^84(?=\d{9}$)/, '0'); if (so && !/^0\d{9}$/.test(so)) return bao('Số điện thoại cần đủ 10 số, bắt đầu bằng 0'); cd.zalo = so; luuCD(); dongTo(); ve(); bao(so ? 'Đã lưu số Zalo' : 'Đã bỏ số Zalo'); });
    },
    async saoluu() { const luc = Date.now(), o = { loai: 'nam-rom', ban: 1, luc, du: Object.fromEntries(Kho.BANG.filter(b => b !== 'troi').map(b => [b, (d[b] || []).filter(x => !x.mau)])) }; 
      const cach = await guiTep('nam-rom-' + T.homNay() + '.txt', JSON.stringify(o), 'text/plain'); if (!cach) return; // đuôi txt vì trình duyệt không cho chia sẻ tệp json
      cd.saoLuu = luc; luuCD(); ve();
      if (cach === 'gui') { if (to && $('.noiluu')) LAM.luuDau(); return bao('Đã gửi tệp sao lưu'); }
      moTo('Gửi tệp qua Zalo', `<p>Máy này không mở thẳng Zalo được, nên tệp <b>nam-rom-${T.homNay()}.txt</b> đã nằm trong mục Tải về.</p><p>Mở Zalo, chọn người nhận, bấm nút đính kèm, chọn Tài liệu rồi chọn tệp đó.</p>${cd.zalo ? `<a class="nut to" href="https://zalo.me/${s(cd.zalo)}" target="_blank" rel="noopener noreferrer">Mở Zalo người nhận</a>` : '<button type="button" class="nut" data-lam="soZalo">Ghi số Zalo người nhận</button>'}`, null);
    },
    nhaptep: () => $('#tepnhap').click(),
    vitri() {
      if (!navigator.geolocation) return bao('Máy này không cho lấy vị trí');
      bao('Đang lấy vị trí'); navigator.geolocation.getCurrentPosition(p => { cd = { ...cd, lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2), noi: 'Nền nấm của nhà' }; luuCD(); ve(); bao('Đã lưu vị trí'); layTroi(true); }, () => bao('Chưa lấy được vị trí. Kiểm tra quyền Vị trí của trình duyệt.'), { timeout: 15000 });
    },
    /* Có mạng thì máy tự cập nhật. Nút này để biết chắc đang ở bản mới nhất, và tải ngay nếu chưa */
    async xemBan() {
      bao('Đang kiểm tra');
      try {
        const moi = +(await (await fetch('sw.js?luc=' + Date.now(), { cache: 'no-store' })).text()).match(/nam-rom-v(\d+)/)[1];
        if (moi <= PHIENBAN.so) return bao(`Đang dùng bản ${PHIENBAN.so}, là bản mới nhất`);
        bao(`Có bản ${moi}, đang tải về. Chờ ít giây, trang sẽ tự mở lại.`); (await navigator.serviceWorker?.getRegistration())?.update().catch(() => { });
      } catch (e) { bao(`Chưa kiểm tra được, xem lại mạng. Đang dùng bản ${PHIENBAN.so}.`); }
    },
    ngbandau() { cd.nguong = {}; luuCD(); ve(); bao('Đã về mức ban đầu'); },
    async caimay() { caiNgay.prompt(); await caiNgay.userChoice; caiNgay = null; ve(); },
    async thumau() { const m = SoMau.tao(T.homNay(), !!window.BAN_XEM_THU); for (const b of Object.keys(m)) if (m[b].length) await Kho.ghiTho(b, m[b]); vuXem = 'mau-vu-v2'; man = 'homnay'; await napLai(); ve(); scrollTo(0, 0); },
    async xoamau() { if (!await hoi('Xóa hết số mẫu? Số thật của nhà vẫn còn nguyên.', 'Xóa số mẫu', true)) return; await Kho.xoaMau(); vuXem = null; man = 'homnay'; await napLai(); ve(); bao('Đã xóa số mẫu'); },
    async xoahet() { if (!await hoi('Xóa hết số liệu trong máy này? Ảnh chưa gửi sao lưu sẽ mất. Số thì máy còn giữ bản tự sao 7 ngày.', 'Xóa hết', true)) return; await tuSao(); await Kho.xoaSach(); luuKy([]); vuXem = null; cd.moc = 0; luuCD(); await napLai(); ve(); bao('Đã xóa'); },
    noi_bat() { if (to?.tap && !nghe) { $('#cauNoi').value = ''; $('#kq').innerHTML = ''; } batNoi(); },
    themCau() { const c = $('#cauMoi').value.trim().toLowerCase(); if (c.length < 3) return bao('Gõ câu cha mẹ hay nói vào ô trước'); themCauTap(c); giuCuon(ve); bao('Đã thêm. Bấm vào câu để tập.'); },
    boCau(i) { const c = dsCau()[+i]; cd.cauTap = cd.cauTap.filter(x => x.c !== c); if (TapNghe.CAU.includes(c)) cd.boCau = [...cd.boCau, c]; luuCD(); giuCuon(ve); },
    tap(i) {
      const cau = dsCau()[+i]; if (!cau) return;
      moTo('Tập cho máy nghe', `<p style="text-align:center">Bấm nút rồi đọc to câu này:</p><p class="caudoc">${s(cau)}</p><div class="noi lon"><button type="button" class="micto" data-lam="noi_bat" id="nutnoi">${hm('noi')}<span>Bấm để nói</span></button><p id="nghe" class="nghe" aria-live="polite"></p><label class="nho" for="cauNoi">Máy nghe được</label><textarea class="o" id="cauNoi" rows="2" readonly></textarea></div><div id="kq"></div>`,
        null, { tap: cau, ngheXong: () => chamCau(cau), khiDong: () => giuCuon(ve) });
    },
    dayMay() {
      const cau = to.tap, hoc = TapNghe.luat(to.mayNghe, cau); if (hoc.length) nhoTu(hoc); themCauTap(cau);
      $('#kq').innerHTML = `<p class="nghe">Đã nhớ. ${hoc.length ? hoc.map(([a, b]) => `Nghe “${s(a)}” sẽ hiểu là “${s(b)}”.`).join(' ') : 'Chỗ sai là con số hoặc chỉ có một chữ nên máy không nhớ, để khỏi sửa bậy. Thử đọc lại chậm và rõ.'} Bấm nút micro đọc lại để kiểm tra.</p>`;
    },
    dayCau(id) {
      const x = layKy().find(y => y.id === id); if (!x) return;
      moTo('Dạy máy câu này', `<p>Máy đã nghe: <b>“${s(x.may || x.cau)}”</b></p>${oDai('dung', 'Câu đúng là', x.cau, 'Sửa lại cho đúng lời cha mẹ nói')}`,
        async r => { const c = (r.dung || '').trim().toLowerCase(); if (!c) return bao('Điền câu đúng'); const hoc = TapNghe.luat(x.may || x.cau, c); if (hoc.length) nhoTu(hoc); themCauTap(c); dongTo(); ve(); bao(hoc.length ? 'Đã nhớ cách nghe này' : 'Đã thêm câu vào phần Tập cho máy nghe'); }, { nut: 'Dạy máy' });
    },
    taiNghe: () => taiNghe(),
    ngheGoogle() { cd.cachNghe = ''; luuCD(); NgheMay.tat(); giuCuon(ve); bao('Đã quay về cách nghe của Google'); },
    xemTroi() { $('#muctroi')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
    async layTroi() { if (navigator.onLine === false) return bao('Đang mất mạng. Có mạng lại sẽ tự cập nhật.'); if (dangTroi) return bao('Đang lấy thời tiết, chờ một chút'); bao(await layTroi(true) ? 'Đã cập nhật thời tiết' : `Chưa lấy được thời tiết. ${loiTroi}. Thử lại sau ít phút.`); },
  };
  const nhoTu = ds => { for (const [a, b] of ds) cd.tuRieng = [...cd.tuRieng.filter(x => x[0] !== a), [a, b]].slice(-80); luuCD(); };
  let cuoiDong = '', tuAlbum = 'vu', cuonCu = 0;
  const LOAIANH = Album.LUA.map(l => [l.k, l.ten, l.hinh]);
  const docNgay = async f => { try { const n = Album.ngayChup(await f.slice(0, 131072).arrayBuffer()); return n && n <= T.homNay() ? n : T.homNay(); } catch (e) { return T.homNay(); } };
  function veBenPhai() {
    const o = $('#benphai'), { x, i } = to.soAnh, l = Album.luaCua(x), ds = l ? [...l.mau.map(k => { const a = anhCua(k); return { src: VungMinh.src(a), nhan: 'Ảnh mẫu', chu: a.ten + '. ' + a.chu }; }), ...Album.vuKhac(x, anhAlbum(), con('vu')).map(y => ({ src: y.anh.du, nhan: y.vu.ten, chu: `${nhanNgay(y.anh)}, ${tenDong(y.anh.dongId).toLowerCase()}. ${y.anh.ghiChu || ''}` }))] : [], a = ds[i % (ds.length || 1)];
    $('.sosanh').classList.remove('tophai');
    o.innerHTML = a ? `<button type="button" class="benso" data-lam="phong" aria-label="Phóng to ảnh để so"><img src="${s(a.src)}" alt="${s(a.chu)}"><em>${s(a.nhan)}</em></button>` : `<div class="benso trongso"><span>${l ? 'Lứa này chưa có ảnh để so' : 'Chọn lứa ở dưới để có ảnh mẫu'}</span></div>`;
    $('#loiso')?.remove(); if (a) $('.sosanh').insertAdjacentHTML('afterend', `<div id="loiso" class="loiso"><p>${s(a.chu)}</p>${ds.length > 1 ? `<button type="button" class="nut gon" data-lam="doiso">So với ảnh khác (${i % ds.length + 1}/${ds.length})</button>` : ''}</div>`);
  }
  function veXep() {
    const x = to.xep[0], g = Album.goiY(Album.ngayThu(x, vuCua(x)));
    $('#xepto').innerHTML = `<p><b>Còn ${to.xep.length} ảnh.</b> ${s([nhanNgay(x), T.ngayVN(x.ngay), tenDong(x.dongId).toLowerCase()].join(', '))}</p>${x.du ? `<img class="xemanh" src="${s(x.du)}" alt="Ảnh đang xếp">` : '<p class="trong">Ảnh gốc nằm trên máy đã chụp.</p>'}
      <h3>Ảnh này là lứa nào?</h3><div class="nutlua">${Album.LUA.map(l => `<button type="button" data-lam="xeplua" data-id="${l.k}" class="${l === g ? 'goiy' : ''}">${hm(l.hinh)}<span>${l.ten}</span>${l === g ? '<small>Đoán theo ngày</small>' : ''}</button>`).join('')}</div><button type="button" class="nut nhe" data-lam="xepsau">Để sau</button>`;
    $('#to').scrollTop = 0;
  }
  function veXemTruoc() {
    const o = $('#xemtruoc'); if (!o) return; const n = to.anh.length;
    o.innerHTML = to.anh.map((x, i) => `<button type="button" data-lam="boanh" data-id="${s(x.id)}" aria-label="Bỏ ảnh ${i + 1}"><img src="${s(x.du)}" alt="Ảnh vừa chụp"><em>Bỏ</em></button>`).join('');
    o.classList.toggle('mot', n === 1); $('#daluu').textContent = `Đã lưu ${n} ảnh vào sổ. ${to.anh.some(x => x.ngay !== T.homNay()) ? 'Ngày chụp lấy theo ảnh: ' + [...new Set(to.anh.map(x => T.ngayVN(x.ngay)))].join(', ') + '. ' : ''}Phần dưới không bắt buộc.`;
  }
  async function nhanAnh(files) {
    const v = vuNay(), ds = [...files]; if (!v || !ds.length) return;
    bao(ds.length > 1 ? `Đang lưu ${ds.length} ảnh` : 'Đang lưu ảnh'); const moi = [];
    for (const f of ds) {
      let du; try { du = await nenAnh(f); } catch (e) { bao('Có một ảnh không đọc được. Thử chụp lại.'); continue; }
      try { moi.push(await Kho.ghi('anh', { vuId: v.id, dongId: '', ngay: await docNgay(f), loai: '', ghiChu: '', du }, cd.nguoi)); } catch (e) { bao('Máy hết chỗ chứa ảnh. Hãy sao lưu rồi xóa bớt ảnh cũ.'); break; }
    }
    if (!moi.length) return; await napLai();
    if (to?.anh) { to.anh.push(...moi); veXemTruoc(); return bao('Đã lưu thêm ' + moi.length + ' ảnh'); }
    const dongs = xepDong(v.id);
    moTo('Ảnh đã lưu', `<p class="daluu">${hm('luu')}<span id="daluu"></span></p><div class="anhds" id="xemtruoc"></div>
        <div class="haicot" style="margin:0"><button type="button" class="nut" data-lam="chupAnh">${hm('chup')}Chụp thêm</button><button type="button" class="nut" data-lam="anhCoSan">${hm('khoanh')}Ảnh có sẵn</button></div>
        <div class="o2">${oChon('loai', 'Ảnh này là lứa nào', LOAIANH, '')}</div>
        <div class="o4">${dongs.length > 24 ? oDong(v.id, '') : dongs.length ? oChon('dongId', 'Ở dòng nào', [['', 'Cả nền'], ...dongs.map(x => [x.id, x.ten])], '') : ''}</div>
        <div class="noi"><button type="button" class="nut" data-lam="noi_bat" id="nutnoi">${hm('mic')}<span>Bấm để nói mô tả</span></button><p class="nghe" id="nghe" aria-live="polite"></p>${oDai('ghiChu', 'Mô tả', '', 'Thấy gì, từ hôm nào')}</div>`,
      async r => {
        const q = { ...r, loai: r.loai || '' };
        for (const x of to.anh) { const c = await Kho.lay('anh', x.id); if (c) await Kho.ghi('anh', { ...c, ...q, dongId: q.dongId || '' }, cd.nguoi); }
        xongGhi('Đã lưu ' + to.anh.length + ' ảnh');
      }, { nut: 'Xong', cauVao: 'ghiChu', anh: moi, hoiBo: 'Ảnh đã lưu rồi. Bỏ phần mô tả vừa nhập?', khiDong: () => { ve(); dongBo(true); } });
    veXemTruoc();
    /* Nói "dòng 3 bị mốc xanh" thì tự chọn dòng 3 và lứa Mốc, nấm lạ */
    const f = $('#to form'); let tuChon = {};
    $('#ghiChu').addEventListener('input', e => {
      const cau = TuMienNam.sua(e.target.value, cd.tuRieng), k = LoiNoi.docNhieu(cau).muc, dg = k.find(x => x.dong)?.dong || LoiNoi.doiSo(cau).match(/dòng(?: số)? (\d+)/)?.[1], co = dg && dongs.find(x => String(parseInt(x.ten) || x.ten) === dg);
      const chon = (ten, v2) => { const o = f.elements[ten]; if (!o || (o.value && o.value !== tuChon[ten])) return; datO(o, v2); tuChon[ten] = v2; };
      if (co) chon('dongId', co.id); const lo = k.some(x => x.laThuong) ? 'benh' : Album.doan(cau); if (lo) chon('loai', lo);
    });
  }
  /* Gõ 60 hiểu là 60.000 đồng */
  const giaDu = v => { const n = T.so(v); return n === null ? '' : String(n > 0 && n < 1000 ? n * 1000 : n); };
  const urlDung = u => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u || '');
  const giuCuon = f => { const y = scrollY; f(); scrollTo(0, y); };

  function tomTat(v) {
    const k = PhanTich.tongKet(v, d), n = v.ngayMeo ? T.soNgay(v.ngayMeo, T.homNay()) : null, la = cua('nhatky', v.id).filter(x => x.laThuong || x.ghiChu).sort((a, b) => a.ngay.localeCompare(b.ngay));
    return [`${v.ten}${v.mau ? ' (SỐ MẪU)' : ''}`, v.ketThuc ? `Kết thúc ${T.ngayDu(v.ketThuc)}` : n !== null && n >= 0 ? `Đang ở ngày ${n}, ${PhanTich.giaiDoan(n).ten.toLowerCase()}` : 'Chưa xuống meo',
      v.ngayMeo && `Xuống meo: ${T.ngayDu(v.ngayMeo)}`, `Rơm: ${T.viet(k.kgRom, 0)} kg, ${k.soDong} dòng`, `Nấm: ${T.viet(k.kgNam)} kg${k.nangSuat && k.kgNam ? `, được ${T.viet(k.nangSuat)} kg trên 100 kg rơm` : ''}`,
      `Bán: ${T.tien(k.thu)}; chi: ${T.tien(k.tongChi)}; ${k.lai < 0 ? 'lỗ' : 'lời'}: ${T.tien(Math.abs(k.lai))} (chưa trừ công nhà)`, k.moTB !== null && `Mô trung bình: ${T.viet(k.moTB)} °C qua ${k.soLanDo} lần đo`,
      ...la.map(x => `- ${T.ngayVN(x.ngay)}, ${tenDong(x.dongId).toLowerCase()}: ${[x.laThuong, x.ghiChu].filter(Boolean).join('. ')}`)].filter(Boolean).join('\n');
  }
  const csv = hang => '\ufeff' + hang.map(h => h.map(v => { let t = String(v ?? ''); if (/^[=+@]/.test(t) || (/^-/.test(t) && T.so(t) === null)) t = "'" + t; return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }).join(',')).join('\r\n');
  const tenVu = id => (d.vu || []).find(v => v.id === id);
  /* Chỉ xuất vụ còn trong sổ. Đã có vụ thật thì bỏ số mẫu ra */
  const xuat = b => { const ds = con('vu'), that = ds.filter(v => !v.mau), giu = new Set((that.length ? that : ds).map(v => v.id)); return con(b).filter(x => giu.has(x.vuId)); };
  function csvNgay() {
    const h = [['Vụ', 'Ngày', 'Ngày sau xuống meo', 'Dòng', 'Mô sáng', 'Mô chiều', 'Ẩm rơm', 'Tưới (thùng)', 'Mưa', 'Hái (kg)', 'Giá', 'Thấy lạ', ...DOTHEM.map(x => x[1]), 'Thời tiết: cao nhất (°C)', 'Thời tiết: thấp nhất (°C)', 'Thời tiết: ẩm (%)', 'Thời tiết: mưa (mm)', 'Ghi chú', 'Người ghi']], ls = Object.fromEntries(lichSuTroi().map(t => [t.ngay, t])), tt = x => ['max', 'min', 'am', 'mua'].map(k => ls[x.ngay]?.[k] ?? '');
    const n = x => { const v = tenVu(x.vuId); return v?.ngayMeo ? T.soNgay(v.ngayMeo, x.ngay) : ''; };
    for (const x of xuat('nhatky')) h.push([tenVu(x.vuId)?.ten, x.ngay, n(x), tenDong(x.dongId), x.moSang, x.moChieu, x.am, x.tuoi, x.mua, '', '', x.laThuong, ...DOTHEM.map(([k]) => x[k]), ...tt(x), x.ghiChu, x.nguoi]);
    for (const x of xuat('hai')) h.push([tenVu(x.vuId)?.ten, x.ngay, n(x), tenDong(x.dongId), '', '', '', '', '', x.kg, x.gia, '', ...DOTHEM.map(() => ''), ...tt(x), x.ghiChu, x.nguoi]);
    return csv([h[0], ...h.slice(1).sort((a, b) => String(a[1]).localeCompare(String(b[1])))]);
  }
  function csvDong() {
    const lo = Object.fromEntries((d.rom || []).map(r => [r.id, r]));
    return csv([['Vụ', 'Dòng', 'Số cuộn', 'Kg rơm', 'Nơi mua rơm', 'Tình trạng rơm', 'Meo', 'Số bịch meo', 'Rải meo', 'Lưới', 'Vi sinh', 'Nhóm thử', 'Kg nấm', 'Kg nấm trên 100 kg rơm'], ...xuat('dong').map(x => { const r = lo[x.romId], k = PhanTich.kgRomDong(x, r), hs = con('hai').filter(h => h.dongId === x.id), kg = hs.reduce((a, h) => a + (T.so(h.kg) || 0), 0); return [tenVu(x.vuId)?.ten, x.ten, x.soCuon, k, r?.noi, r?.tinhTrang, x.meo, x.soMeo, x.viTriMeo, x.luoi, x.viSinh, x.nhom, hs.length ? kg.toFixed(1) : '', k && hs.length ? (kg / k * 100).toFixed(2) : '']; })]);
  }
  async function nhapTep(f) {
    try {
      const o = JSON.parse(await f.text()); if (o.loai !== 'nam-rom' || !o.du) throw 0;
      let n = 0; for (const b of Kho.BANG) if (b !== 'troi' && Array.isArray(o.du[b])) n += await Kho.gop(b, o.du[b].filter(x => b !== 'anh' || !x.du || /^data:image\/(jpeg|png|webp);base64,/.test(x.du)), false);
      await napLai(); ve(); bao('Đã nhập thêm ' + n + ' mục'); dongBo(true);
    } catch (e) { bao('Tệp này không phải tệp sao lưu của Sổ nấm rơm'); }
  }

  /* ---------- 5. GIỌNG NÓI VÀ ẢNH ---------- */
  let nghe = null;
  const datO = (o, v) => { if (o instanceof RadioNodeList) { for (const r of o) r.checked = r.value === String(v); } else { o.value = String(v).replace('.', ','); o.classList.remove('vuadien'); } };
  function dienTuCau(cau) {
    const k = LoiNoi.doc(TuMienNam.sua(cau, cd.tuRieng)), f = $('#to form'); if (!f) return;
    const doc = [], TEN = { moSang: 'mô sáng', moChieu: 'mô chiều', am: 'rơm', tuoi: 'tưới', mua: 'mưa', hai: 'hái', laThuong: 'thấy', ...Object.fromEntries(DOTHEM.map(([a, b]) => [a, b.replace(/ \(.*/, '').toLowerCase()])) };
    for (const [ten, v] of Object.entries(k)) {
      const o = f.elements[ten]; if (!o) continue;
      datO(o, v); o.classList?.add('vuadien'); o.closest?.('details')?.setAttribute('open', '');
      doc.push(TEN[ten] + ' ' + String(v).replace('.', ','));
    }
    const n = $('#nghe'); if (n) n.textContent = doc.length ? 'Đã điền: ' + doc.join(', ') + '. Xem lại bên dưới rồi bấm Lưu.' : cau.trim() ? 'Chưa nhận ra số nào. Câu này vẫn được lưu lại.' : '';
  }
  /* Nghe liền mạch: máy tự ngắt sau mỗi câu, nên mỗi lần ngắt thì tự mở nghe tiếp.
     Dừng khi người nói bấm Nói xong, hoặc im khoảng 6 giây. */
  const THAY = 'Cách khác: bấm vào ô chữ bên dưới, rồi bấm hình micro trên bàn phím để nói.';
  const LOINGHE = {
    'not-allowed': 'Điện thoại chưa cho dùng micro. ' + THAY,
    'service-not-allowed': 'Điện thoại không cho trang này nghe trực tiếp. ' + THAY, 'language-not-supported': 'Trình duyệt này chưa nghe được tiếng Việt. ' + THAY,
    'audio-capture': 'Không thấy micro. Có thể ứng dụng khác đang dùng. ' + THAY, network: 'Mạng yếu nên chưa nghe được. ' + THAY,
  };
  /* Trên Android, Chrome nhờ ứng dụng giọng nói của Google nghe hộ. Trang, Chrome hay ứng dụng Google thiếu quyền micro
     thì Chrome đều báo 'not-allowed', nên phải tự mở thử micro để biết thiếu ở đâu */
  const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const QUYEN = {
    trang: iPhone ? 'Safari đang chặn micro của trang này.\n1. Bấm nút bên trái địa chỉ trang.\n2. Chọn Cài đặt trang web.\n3. Micro: chọn Cho phép.' : 'Trang này đang bị chặn micro.\n1. Bấm hình hai thanh trượt (hoặc ổ khóa) bên trái địa chỉ trang.\n2. Chọn Quyền.\n3. Bật Micro.',
    chrome: iPhone ? 'Trình duyệt chưa có quyền dùng micro.\nMở Cài đặt của iPhone, tìm tên trình duyệt đang dùng, bật Micro.' : 'Trang đã được phép, nhưng Chrome chưa có quyền dùng micro.\n1. Mở Cài đặt của điện thoại.\n2. Vào Ứng dụng, chọn Chrome.\n3. Chọn Quyền, Micro, Cho phép.',
    google: iPhone ? 'Trang đã được phép, nhưng iPhone chưa cho nhận giọng nói.\nMở Cài đặt của iPhone, vào Cài đặt chung, Bàn phím, bật Đọc chính tả.' : 'Trang và Chrome đã được phép, nhưng ứng dụng giọng nói của Google thì chưa. Chrome nhờ nó nghe hộ.\n1. Mở Cài đặt của điện thoại, vào Ứng dụng.\n2. Tìm chữ Speech, chọn Speech Services by Google (có máy ghi tên tiếng Việt).\n3. Chọn Quyền, Micro, Cho phép.\n4. Làm y vậy với ứng dụng Google.\n5. Đóng hẳn Chrome rồi mở lại.',
  };
  async function doMicro(p) {
    let thieu = 'google';
    try { const m = await navigator.mediaDevices.getUserMedia({ audio: true }); m.getTracks().forEach(x => x.stop()); }
    catch (e) {
      if (e.name === 'NotReadableError' || e.name === 'NotFoundError') { if (nghe === p) { noiTb(LOINGHE['audio-capture'], true); ketNoi(p); } return; }
      thieu = 'chrome'; try { if ((await navigator.permissions.query({ name: 'microphone' })).state === 'denied') thieu = 'trang'; } catch (x) { }
    }
    if (nghe !== p) return;
    if (thieu === 'google' && !p.thuLai) { p.thuLai = true; p.loi = false; p.luc = Date.now(); p.hen = setTimeout(() => { if (nghe === p) try { moNghe(p); } catch (e) { p.loi = true; ketNoi(p); } }, 400); return; } // vừa được cho phép xong thì nghe lại luôn
    ketNoi(p); if (thieu === 'google') moiTai(QUYEN.google); else noiTb(QUYEN[thieu] + '\n' + THAY, true);
  }
  /* Mời tải bộ nghe riêng, dùng khi Google không trả chữ */
  const MOI = 'Tải bộ nghe riêng để máy tự nghe, khỏi cần Google. Khoảng 35 MB, chỉ tải một lần, nên dùng wifi.';
  function moiTai(chu) { noiTb(chu + '\n' + MOI, true); if (!dangTaiNghe && !$('#to [data-lam=taiNghe]')) $('#to #nghe')?.insertAdjacentHTML('afterend', '<button type="button" class="nut" data-lam="taiNghe">Tải bộ nghe riêng</button>'); }
  let dangTaiNghe = false;
  async function taiNghe() {
    if (dangTaiNghe) return bao('Đang tải rồi, chờ chút'); dangTaiNghe = true; $('#to [data-lam=taiNghe]')?.remove();
    const ke = chu => { if ($('#to #nghe')) noiTb(chu); const n = $('#tienTai'); if (n) n.textContent = chu; };
    ke('Đang tải bộ nghe');
    try {
      await NgheMay.tai(so => ke(`Đang tải bộ nghe: ${so}%. Đừng đóng trang.`)); cd.cachNghe = 'may'; luuCD(); dangTaiNghe = false;
      if ($('#to #nghe')) noiTb('Tải xong. Bấm nút micro rồi nói.'); else { giuCuon(ve); bao('Đã tải xong bộ nghe riêng'); }
    } catch (e) { dangTaiNghe = false; if ($('#to #nghe')) moiTai('Chưa tải được. Xem lại mạng và chỗ trống trong máy.'); else { ke(''); bao('Chưa tải được. Xem lại mạng rồi bấm tải lại, phần đã tải vẫn còn.'); } }
  }
  /* Nghe bằng bộ nghe riêng: thu cả câu, im 2 giây hoặc bấm Nói xong thì mới ra chữ */
  async function batNoiMay() {
    imDi(); const o = oNoi(), p = nghe = { may: true, o, goc: o.value.trim(), xong: '', nay: '', vet: [] }; let t = null, dungSom = false;
    p.r = { abort() { t?.bo(); }, stop() { if (t) xong(); else dungSom = true; } };
    const hong = (chu, moi) => { if (nghe !== p) return; t?.bo(); p.loi = true; ketNoi(p); if (moi) moiTai(chu); else noiTb(chu, true); };
    let daXong = false;
    async function xong() {
      if (daXong || nghe !== p) return; daXong = true;
      try {
        const tieng = await t.dung(); noiTb('Đang đổi ra chữ, chờ chút'); const chu = await NgheMay.nghe(tieng); if (nghe !== p) return;
        p.vet.push(chu ? 'có chữ' : 'không ra chữ', (tieng.length / 16000).toFixed(0) + ' giây'); p.xong = chu;
        if (chu) { o.value = [p.goc, TuMienNam.sua(chu, cd.tuRieng)].filter(Boolean).join(', '); if (to) { to.daSua = true; to.mayNghe = o.value; luuNhap(); } }
        ketNoi(p);
      } catch (e) { if (e.message === 'thieu') { cd.cachNghe = ''; luuCD(); hong('Điện thoại đã dọn mất bộ nghe.', true); } else hong('Bộ nghe bị lỗi, thử bấm nói lại.\nMã máy: ' + e.message); }
    }
    nutNoi(true); noiTb('Đang mở micro'); NgheMay.san().catch(() => { }); // nạp sẵn trong lúc nói
    try { t = await NgheMay.thu(m => { const b = $('#nutnoi'); if (b && nghe === p) b.style.setProperty('--muc', m.toFixed(2)); }, xong); }
    catch (e) {
      if (nghe !== p) return; if (e.name !== 'NotAllowedError') return hong(LOINGHE['audio-capture']);
      let q = 'chrome'; try { if ((await navigator.permissions.query({ name: 'microphone' })).state === 'denied') q = 'trang'; } catch (x) { } return hong(QUYEN[q] + '\n' + THAY);
    }
    if (nghe !== p) return t.bo(); // tờ đã đóng trong lúc xin micro
    noiTb('Đang nghe, mời nói. Nói xong thì im 2 giây.'); if (dungSom) xong();
  }
  const noiTb = (chu, loi) => { const n = $('#nghe'); if (n) { n.textContent = chu; n.classList.toggle('loi', !!loi); } };
  const oNoi = () => $('#' + (to?.cauVao || 'cauNoi'));
  function dungNoi() { const p = nghe; nghe = null; if (p) { clearTimeout(p.hen); clearTimeout(p.canh); try { p.r?.abort ? p.r.abort() : p.r?.stop(); } catch (e) { } } nutNoi(false); } // bỏ ngang, không nghe nữa
  function nutNoi(dang) { const b = $('#nutnoi'); if (b) { b.classList.toggle('dang', dang); b.querySelector('span').textContent = dang ? 'Nói xong' : oNoi()?.value.trim() ? 'Nói thêm' : to?.cauVao === 'ghiChu' ? 'Bấm để nói mô tả' : 'Bấm để nói'; } }
  /* Có máy (nhất là điện thoại không đủ dịch vụ Google) nhận lệnh nghe rồi im luôn, không chữ, không báo lỗi.
     Canh 12 giây không ra chữ thì tự dừng và nói rõ. "Mã máy" ghi lại máy đã làm tới bước nào, để người nhà gửi đi nhờ sửa */
  function canh(p) {
    clearTimeout(p.canh);
    p.canh = setTimeout(() => {
      if (nghe !== p || p.xong || p.nay) return;
      try { p.r.abort(); } catch (e) { }
      p.loi = true; ketNoi(p); moiTai('Máy nghe nhưng Google không trả chữ về.\n' + maMay(p));
    }, 12000);
  }
  const maMay = p => 'Mã máy: ' + ([...new Set(p.vet)].join(', ') || 'không phản hồi') + '.';
  function batNoi() {
    if (nghe?.may) return nghe.r.stop(); if (!nghe && cd.cachNghe === 'may') return batNoiMay();
    if (nghe) { const p = nghe; p.xongRoi = true; clearTimeout(p.hen); p.hen = setTimeout(() => ketNoi(p), 1200); try { p.r.stop(); } catch (e) { } return; } // chờ máy trả nốt chữ cuối
    imDi(); const SR = window.SpeechRecognition || window.webkitSpeechRecognition, o = oNoi();
    if (!SR) return moiTai('Trình duyệt này chưa nghe trực tiếp được.');
    nghe = { SR, o, goc: o.value.trim(), xong: '', nay: '', luc: Date.now(), dau: Date.now(), trong: 0, vet: [] };
    noiTb('Đang nghe, mời nói'); nutNoi(true); canh(nghe); moNghe(nghe);
  }
  function moNghe(p) {
    const r = p.r = new p.SR(); r.lang = 'vi-VN'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 5; // xin vài cách nghe, rồi chọn cách có nhiều chữ của nghề nhất
    for (const [sk, ten] of [['onstart', 'mở'], ['onaudiostart', 'thu được tiếng'], ['onsoundstart', 'có tiếng'], ['onspeechstart', 'có nói']]) r[sk] = () => p.vet.push(ten);
    r.onresult = e => {
      if (nghe !== p) return; clearTimeout(p.canh); p.vet.push('có chữ');
      p.nay = LoiNoi.gopNghe(Array.from(e.results, x => TuMienNam.chonNghe(Array.from(x, y => y.transcript), cd.tuRieng))); p.luc = Date.now(); p.trong = 0;
      p.o.value = [p.goc, TuMienNam.sua([p.xong, p.nay].filter(Boolean).join(' '), cd.tuRieng)].filter(Boolean).join(', '); if (to) { to.daSua = true; to.mayNghe = p.o.value; luuNhap(); }
      noiTb('Đang nghe, cứ nói tiếp'); p.o.dispatchEvent(new Event('input', { bubbles: true }));
    };
    r.onerror = e => {
      if (nghe !== p) return; p.vet.push('lỗi ' + e.error);
      if (/^(service-)?not-allowed$/.test(e.error)) { if (p.xong || p.nay) p.xongRoi = true; else { p.loi = p.doQuyen = true; noiTb('Đang xem quyền dùng micro'); } return; } // đã nghe được rồi mới bị từ chối là do mở lại nhiều lần, không phải thiếu quyền
      if (LOINGHE[e.error]) { p.loi = true; noiTb(LOINGHE[e.error], true); }
    };
    r.onend = () => {
      if (nghe !== p) return;
      if (p.doQuyen) { p.doQuyen = false; doMicro(p); return; }
      if (!p.nay) p.trong++; p.xong = [p.xong, p.nay].filter(Boolean).join(' '); p.nay = '';
      if (p.loi || p.xongRoi || p.trong >= 3 || Date.now() - p.luc > 6000 || Date.now() - p.dau > 180000) return ketNoi(p);
      p.hen = setTimeout(() => { if (nghe === p) try { moNghe(p); } catch (e) { ketNoi(p); } }, 120);
    };
    try { r.start(); } catch (e) { p.loi = true; noiTb('Chưa nghe được. ' + THAY, true); ketNoi(p); }
  }
  function ketNoi(p) {
    if (nghe !== p) return; clearTimeout(p.hen); clearTimeout(p.canh); nghe = null; nutNoi(false);
    if (p.loi) return;
    if (!p.xong && !p.nay && !p.may && p.vet.includes('có nói')) return moiTai('Máy có nghe tiếng nhưng Google không trả chữ về.\n' + maMay(p));
    if (!p.xong && !p.nay) return noiTb('Chưa nghe thấy gì. Đưa điện thoại lại gần rồi bấm nói lại.\n' + maMay(p), true);
    noiTb('Nghe xong rồi. Xem lại rồi bấm lưu.'); if (to?.ngheXong) to.ngheXong(); else p.o.dispatchEvent(new Event('input', { bubbles: true }));
  }
  /* Đọc to lại cho người khó đọc chữ. Máy không có giọng tiếng Việt thì thôi */
  function docTo2(chu) {
    try {
      const S = window.speechSynthesis; if (!cd.docLai || !S || !chu) return; const g = S.getVoices().find(x => /^vi/i.test(x.lang)); if (!g) return;
      S.cancel(); const u = new SpeechSynthesisUtterance(chu); u.voice = g; u.lang = 'vi-VN'; u.rate = .95; S.speak(u);
    } catch (e) { }
  }
  const imDi = () => { try { window.speechSynthesis?.cancel(); } catch (e) { } };
  /* Thu nhỏ ảnh còn cạnh dài 1280 điểm để nhẹ máy và gửi nhanh */
  function nenAnh(f) {
    return new Promise((ok, loi) => {
      const u = URL.createObjectURL(f), i = new Image();
      i.onload = () => { const k = Math.min(1, 1280 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const r = c.toDataURL('image/jpeg', .72); r.length > 100 ? ok(r) : loi(new Error('rỗng')); };
      i.onerror = () => { URL.revokeObjectURL(u); loi(new Error('không đọc được')); }; i.src = u;
    });
  }

  /* ---------- 7. KHỞI ĐỘNG ---------- */
  async function dongBo(im) {
    if (!cd.url || dangGui || navigator.onLine === false) { if (!im && cd.url) bao('Đang mất mạng. Có mạng lại sẽ tự gửi.'); return; }
    dangGui = true;
    try { const k = await DongBo.chay(cd); cd.moc = k.moc; loiGui = ''; luuCD(); await napLai(); if (!im) bao(`Đã gửi ${k.soGui} mục, nhận ${k.soNhan} mục`); }
    catch (e) { loiGui = e instanceof TypeError ? '' : e.message || 'không rõ lý do'; if (!im) bao('Chưa gửi được: ' + (loiGui || 'không tới được Google Sheet. Xem lại mạng hoặc địa chỉ.')); }
    dangGui = false; if (!to && !(document.activeElement?.matches?.('input,textarea,select'))) giuCuon(ve);
  }
  /* Cần lấy bù mấy ngày thời tiết: tính từ lúc bắt đầu vụ thật, trừ những ngày đã có. Nhờ vậy ít mở trang vẫn đủ số để phân tích */
  function canLui() {
    const v = con('vu').filter(x => !x.mau && !x.ketThuc).map(x => x.uBatDau || x.ngayMeo).filter(Boolean).sort()[0], nay = T.homNay(); if (!v || v >= nay) return 1;
    const co = new Set(lichSuTroi().filter(x => !x.mau).map(x => x.ngay)); let xa = 1; for (let i = 1; i <= Math.min(92, T.soNgay(v, nay)); i++) if (!co.has(T.congNgay(nay, -i))) xa = i; return xa;
  }
  /* Đang mở trang thì cứ 15 phút lấy số mới một lần */
  const dangNhap = () => !!to || !!document.activeElement?.matches?.('input,textarea,select');
  async function layTroi(ep) {
    const t = troi(); if (dangTroi || (!ep && t && !t.mau && t.gio24 && Date.now() - t.luc < 9e5 && t.ngay.includes(T.homNay()))) return;
    dangTroi = true; if (ep && !dangNhap()) giuCuon(ve);
    let loi = ''; loiTroi = '';
    try { const { lichSu = [], ...m } = await ThoiTiet.lay(cd, canLui(), T.homNay()); await Kho.ghi('troi', { ...m, id: 'nay' }); await Kho.ghiTho('troi', lichSu.map(x => ({ ...x, id: 'ngay-' + x.ngay, noi: cd.lat + ',' + cd.lon }))); await napLai(); } catch (e) { loi = loiTroi = e.name === 'TimeoutError' ? 'Mạng chậm quá 20 giây' : e.name === 'TypeError' ? 'Không tới được nơi cho số thời tiết' : e.message || 'Lỗi lạ'; }
    dangTroi = false; if (!dangNhap()) giuCuon(ve); else canVe = true; return !loi;
  }
  async function linkCaiDat() {
    const m = /^#caidat=([\w-]+)$/.exec(location.hash); if (!m) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (!urlDung(o.url) || String(o.ma || '').length < 10) throw 0;
      if (await hoi('Nối máy này với sổ nấm của nhà? Chỉ bấm nếu link do người nhà gửi.', 'Nối máy này')) { cd = { ...cd, url: o.url, ma: String(o.ma), moc: 0, lat: T.so(o.lat) ?? cd.lat, lon: T.so(o.lon) ?? cd.lon, noi: String(o.noi || cd.noi).slice(0, 60) }; luuCD(); ve(); dongBo(false); layTroi(true); }
    } catch (e) { bao('Link cài sẵn không đúng. Nhờ người nhà gửi lại.'); }
  }
  const boDauChup = () => { try { sessionStorage.removeItem('dangchup'); } catch (e) { } };
  /* Máy yếu có thể đóng trang trong lúc mở máy ảnh. Khi đó báo để người dùng biết ảnh chưa vào sổ */
  function kiemDangChup() {
    let l = 0; try { l = Number(sessionStorage.getItem('dangchup')) || 0; } catch (e) { } boDauChup();
    if (l && Date.now() - l < 6e5) moTo('Ảnh chưa vào sổ', `<p>Điện thoại đã đóng trang trong lúc mở máy ảnh, nên tấm vừa chụp chưa lưu được.</p><p>Hãy chụp bằng máy ảnh của điện thoại như bình thường, rồi bấm nút dưới để chọn tấm đó.</p><button type="button" class="nut to" data-lam="anhCoSan">Chọn ảnh có sẵn</button>`, null);
  }
  /* Nhớ tờ nào đang mở, để nhập dở thì mở lại đúng tờ đó */
  for (const k of ['noiGhi', 'ghiNgay', 'doNhanh', 'ghiHai', 'moVu', 'moRom']) { const g = LAM[k]; LAM[k] = (id, b) => { const cu = to, r = g(id, b); if (to && to !== cu && !to.mo) to.mo = [k, id || '']; return r; }; }
  function ganSuKien() {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-man],[data-lam],[data-tang]'); if (!b) return;
      if (b.dataset.man) { man = b.dataset.man; ve(); scrollTo(0, 0); }
      else if (b.dataset.tang) { const o = $('#' + b.dataset.tang), c = T.so(o.value); o.value = String(Math.max(0, c === null ? (T.so(b.dataset.dau) || 0) + (T.so(b.dataset.dau) ? 0 : Math.max(0, +b.dataset.b)) : +(c + +b.dataset.b).toFixed(1))).replace('.', ','); if (to) to.daSua = true; if (o.dataset.mon) o.dispatchEvent(new Event('input', { bubbles: true })); luuNhap(); }
      else LAM[b.dataset.lam]?.(b.dataset.id || '', b);
    });
    document.addEventListener('submit', async e => {
      e.preventDefault();
      if (e.target.id === 'fnguong') { const r = {}; for (const o of e.target.elements) if (o.name) { const n = T.so(o.value); if (n === null) return bao('Mức cảnh báo phải là số'); r[o.name.slice(3)] = n; } if (r.moThap >= r.moCao) return bao('Mức nguội phải thấp hơn mức nóng'); cd.nguong = r; luuCD(); return bao('Đã lưu mức cảnh báo'); }
      if (!to?.luu || to.dang) return; const r = docTo(); if (!r) return;
      const t = to; t.dang = true; try { await t.luu(r); } catch (x) { bao(loiLuu(x)); } finally { t.dang = false; }
    });
    document.addEventListener('input', e => {
      if (to && e.target.closest('#to')) { to.daSua = true; luuNhap(); }
      if (e.target.id === 'tim') { tim = e.target.value; const c = e.target.selectionStart; giuCuon(ve); const o = $('#tim'); o.focus(); o.setSelectionRange(c, c); }
    });
    document.addEventListener('change', e => { if (e.target.name === 'cd-nguoi') { cd.nguoi = e.target.value; luuCD(); bao('Máy này ghi tên: ' + cd.nguoi); if (man === 'homnay') giuCuon(ve); } if (e.target.id === 'tepnhap' && e.target.files[0]) nhapTep(e.target.files[0]);
      if (e.target.id === 'mayanh' || e.target.id === 'khoanh') { boDauChup(); nhanAnh(e.target.files); e.target.value = ''; }
      if (e.target.name === 'cd-doc') { cd.docLai = e.target.value === '1'; luuCD(); bao(cd.docLai ? 'Sẽ đọc to lại sau khi nghe' : 'Không đọc to nữa'); } });
    /* Ảnh thật tải từ Wikimedia: hỏng thì thử lại một lần kiểu thường, vẫn hỏng thì hiện chữ thay ảnh */
    document.addEventListener('load', e => { if (e.target.matches?.('img[data-that]')) e.target.parentElement.classList.add('xong'); }, true);
    document.addEventListener('error', e => { const o = e.target; if (!o.matches?.('img[data-that]')) return; o.parentElement.classList.add('loi'); }, true);
    document.addEventListener('toggle', e => { const m = e.target.dataset?.muc; if (m) moMuc[e.target.open ? 'add' : 'delete'](m); }, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('#hoi').hidden) $('#hoi [data-v=""]').click(); else if (to) thuDong(); }
      if (e.key === 'Tab') { const h = !$('#hoi').hidden ? $('#hoi') : to ? $('#to') : null; if (!h) return; const f = [...h.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.hidden); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
    });
    window.addEventListener('popstate', e => { if (to) thuDong(true); else if (man === 'album' && !e.state?.album) { man = tuAlbum; ve(); scrollTo(0, cuonCu); } });
    window.addEventListener('online', () => { dongBo(true); layTroi(); });
    setInterval(() => { if (!document.hidden) layTroi(); }, 3e5);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { dungNoi(); luuNhap(); if (henSao) tuSao(); return; } if (!to) giuCuon(ve); dongBo(true); layTroi(); boDauChup(); });
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); caiNgay = e; if (man === 'caidat') ve(); });
  }
  async function batDau() {
    docCD(); tam = (await Kho.mo()).tam; await napLai(); await xemSao(); Kho.khiGhi = () => { clearTimeout(henSao); henSao = setTimeout(() => tuSao(true), CHOSAO); }; ganSuKien(); ve();
    try { navigator.storage?.persist?.(); } catch (e) { }
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.BAN_XEM_THU) {
      const cu = navigator.serviceWorker.controller; // có bản mới thì tự tải lại, trừ khi đang nhập dở
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!cu) return; if (to) bao('Có bản mới', 'Tải lại', () => location.reload()); else location.reload(); });
      navigator.serviceWorker.register('sw.js').catch(() => { });
    }
    kiemDangChup(); await linkCaiDat(); layTroi(); dongBo(true);
    if (mucThat().some(x => (x.capNhat || 0) > (dsSao[0]?.luc || 0))) setTimeout(() => tuSao(true), 5000); // lần trước điện thoại tắt hẳn trước khi kịp tự sao
  }
  return { batDau, LAM, ve, dongBo, layTroi, get d() { return d; }, get cd() { return cd; }, csvNgay, csvDong, tomTat, vuNay, nhapTep };
})();
App.batDau();
