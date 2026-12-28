/* HÌNH VẼ: dòng nấm trên màn hình Hôm nay và các biểu đồ. Chỉ trả về chuỗi SVG hoặc HTML. */
'use strict';
const HinhVe = (() => {
  const T = TienIch;

  /* Bầu trời phía sau đầu trang: mây, mưa hoặc sao, vẽ nhạt để chữ vẫn rõ */
  function bauTroi(kieu, mua) {
    const may = (x, y, k, o) => `<path transform="translate(${x} ${y}) scale(${k})" d="M10 28a8 8 0 0 1 0-16 11 11 0 0 1 21-2 9 9 0 0 1 2 18Z" fill="#fff" opacity="${o}"/>`;
    let r = 5; const ng = () => (r = (r * 16807) % 2147483647) / 2147483647; let ve = '';
    if (kieu === 'toi') for (let i = 0; i < 34; i++) ve += `<circle cx="${(ng() * 360).toFixed(0)}" cy="${(ng() * 190).toFixed(0)}" r="${(.6 + ng() * 1.1).toFixed(1)}" fill="#ffe9ad" opacity="${(.35 + ng() * .5).toFixed(2)}"/>`;
    else ve = may(206, -8, 1.7, .3) + may(-20, 128, 1.6, .3) + may(270, 122, 1.5, .4);
    if (mua) for (let i = 0; i < 46; i++) { const x = ng() * 380, y = ng() * 250; ve += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-4 13" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".5"/>`; }
    return `<svg class="bautroi" viewBox="0 0 360 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ve}</svg>`;
  }

  /* Một dòng nấm nhìn ngang, dài 30 ngày. Nấm mọc dần tới ngày hiện tại. Phía xa là vườn cây, phía dưới là các mốc của vụ. */
  function dongNam(n, chuaVu) {
    const W = 360, x = i => 18 + i * (W - 36) / 30, co = n !== null && n >= 0;
    let r = 9; const ng = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const matY = px => 66 + 5 * Math.sin(px / 27) + 3 * Math.sin(px / 9);
    let mo = 'M0 122 L0 82'; for (let p = 0; p <= W; p += 6) mo += ` L${p} ${matY(p).toFixed(1)}`; mo += ` L${W} 122 Z`;
    let rom = '', romS = '';
    for (let i = 0; i < 170; i++) { const a = ng() * W, b = matY(a) + 5 + ng() * 46, d = 8 + ng() * 17, g = (ng() - .5) * 11, t = `M${a.toFixed(0)} ${b.toFixed(0)}l${d.toFixed(0)} ${g.toFixed(0)}`; if (i % 3) rom += t; else romS += t; }
    /* cọng rơm lòa xòa trên mép dòng */
    let mep = ''; for (let p = 4; p < W; p += 11) mep += `M${p} ${(matY(p) + 2).toFixed(1)}l${(3 + ng() * 8).toFixed(0)} ${(-3 - ng() * 5).toFixed(0)}`;
    const dua = (px, k) => `<g transform="translate(${px} 62) scale(${k})"><path d="M0 0C2-16 1-28 5-40" stroke-width="3.400"/><path d="M5-40C-3-47-13-45-18-37M5-40C-1-51-9-54-17-51M5-40C6-51 13-55 20-52M5-40C12-46 22-43 25-35M5-40C-2-40-9-35-10-27M5-40C11-38 16-33 16-26" stroke-width="3"/></g>`;
    const xa = `<path class="xa" d="M0 84V52C14 44 26 48 36 52 46 40 66 40 78 50 92 44 104 48 114 54 130 46 150 46 164 53 182 42 206 44 218 53 234 47 250 48 262 54 278 42 304 42 316 51 330 46 346 46 360 52V84Z"/><g class="xacay" fill="none" stroke-linecap="round">${dua(52, .8)}${dua(74, .62)}${dua(292, .86)}${dua(322, .66)}</g>`;
    let nam = '';
    const cay = (px, py, s) => `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${s})"><path d="M-7 3C-8-5-5-9 0-9S8-5 7 3C6 7-6 7-7 3Z" fill="#fbf6ea"/><path d="M-7.4 0C-8-10-4-15 0-15S8-10 7.4 0C4 2.500-4 2.500-7.400 0Z" fill="#6a5648"/><path d="M-4-7C-3-11-1-12 1-12" stroke="#a08a78" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>`;
    if (co) for (let i = 8; i <= Math.min(n, 27); i++) {
      const tuoi = n - i, s = n < 12 ? .6 + tuoi * .14 : Math.min(1.3, .7 + tuoi * .15);
      nam += cay(x(i) + (ng() - .5) * 5, matY(x(i)) + 1, s) + (i % 2 ? cay(x(i) + 6, matY(x(i)) + 9, s * .72) : '');
    }
    const moc = [[0, 'Meo'], [8, 'Nụ'], [13, 'Hái 1'], [20, 'Hái 2'], [27, 'Dọn']];
    const vach = chuaVu ? '' : `<path d="M${x(0)} 131H${x(30)}" stroke="#8d6d58" stroke-width="4" stroke-linecap="round"/>${co ? `<path d="M${x(0)} 131H${x(Math.min(n, 30)).toFixed(1)}" stroke="#f5c63c" stroke-width="4" stroke-linecap="round"/>` : ''}` + moc.map(([i, t]) => { const roi = co && n >= i; return `<circle cx="${x(i)}" cy="131" r="6" fill="${roi ? '#f5c63c' : '#5b4030'}" stroke="${roi ? '#f5c63c' : '#b79a86'}" stroke-width="2"/>${roi ? `<path d="M${x(i) - 2.800} 131l2 2.200 3.600-4" stroke="#2b211b" stroke-width="1.800" fill="none"/>` : ''}<text x="${i === 0 ? 8 : x(i)}" y="153" text-anchor="${i === 0 ? 'start' : 'middle'}" fill="#fff">${t}</text>`; }).join('');
    const c = !co || chuaVu ? '' : (() => { const px = x(Math.min(n, 30)); return `<path d="M${px} 34V122" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${px} 34V122" stroke="#2b211b" stroke-width="2.500"/><path d="M${px} 36l-8-11a10 10 0 1 1 16 0Z" fill="#df5237" stroke="#fff" stroke-width="2"/><circle cx="${px}" cy="19" r="3.600" fill="#fff"/>`; })();
    return `<svg class="dongnam" viewBox="0 0 ${W} 162" role="img" aria-label="Dòng nấm ${co ? 'ngày thứ ' + n : 'chưa xuống meo'}">${xa}<path d="${mo}" fill="#c98f22"/><path d="${mep}" stroke="#e3b23c" stroke-width="2" fill="none" stroke-linecap="round"/><path d="${romS}" stroke="#a87414" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="${rom}" stroke="#f3cd64" stroke-width="1.800" fill="none" stroke-linecap="round"/>${nam}<path d="M0 119C40 115 90 121 140 117S260 121 360 116V162H0Z" fill="#5b4030"/>${c}${vach}</svg>`;
  }

  /* Nhiệt độ mô theo ngày, có dải tốt 30–35 °C */
  function bieuDoMo(ds, ng) {
    // ds: [{n, sang, chieu}]
    if (!ds.length) return '';
    const W = 360, H = 210, L = 34, R = 10, Tt = 12, B = 28;
    const v = ds.flatMap(d => [d.sang, d.chieu]).filter(x => x !== null);
    const lo = Math.min(24, Math.floor(Math.min(...v) - 1)), hi = Math.max(42, Math.ceil(Math.max(...v) + 1)), nm = Math.max(14, ...ds.map(d => d.n));
    const x = n => L + n / nm * (W - L - R), y = t => Tt + (hi - t) / (hi - lo) * (H - Tt - B);
    const duong = k => { let s = '', bo = true; for (const d of ds) { if (d[k] === null) { bo = true; continue; } s += (bo ? 'M' : 'L') + x(d.n).toFixed(1) + ' ' + y(d[k]).toFixed(1); bo = false; } return s; };
    const cham = (k, m) => ds.filter(d => d[k] !== null).map(d => `<circle cx="${x(d.n).toFixed(1)}" cy="${y(d[k]).toFixed(1)}" r="4" fill="${m}" stroke="#fff" stroke-width="1.500"><title>Ngày ${d.n}: ${k === 'sang' ? 'sáng' : 'chiều'} ${T.viet(d[k])} °C</title></circle>`).join('');
    const vach = [25, 30, 35, 40, 45].filter(t => t > lo && t < hi).map(t => `<path d="M${L} ${y(t)}H${W - R}" stroke="#e4ddd3"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('');
    const buoc = nm > 20 ? 5 : 2, truc = []; for (let i = 0; i <= nm; i += buoc) truc.push(`<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${i}</text>`);
    return `<div class="chugiai"><span><i style="background:#1f6fb2"></i>Sáng</span><span><i style="background:#c2410c"></i>Chiều</span><span><i class="dai"></i>Khoảng tốt ${ng.moTotTu}–${ng.moTotDen} °C</span></div>
    <svg class="bieudo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nhiệt độ mô theo ngày"><rect x="${L}" y="${y(ng.moTotDen)}" width="${W - L - R}" height="${y(ng.moTotTu) - y(ng.moTotDen)}" fill="#dcebd3"/>${vach}<path d="M${L} ${y(ng.moCao)}H${W - R}" stroke="#a61b1b" stroke-width="1.500" stroke-dasharray="5 4"/><path d="${duong('sang')}" fill="none" stroke="#1f6fb2" stroke-width="2"/><path d="${duong('chieu')}" fill="none" stroke="#c2410c" stroke-width="2"/>${cham('sang', '#1f6fb2')}${cham('chieu', '#c2410c')}${truc.join('')}</svg>
    <p class="nho">Trục ngang là ngày sau khi xuống meo. Vạch đỏ: ${ng.moCao} °C, mức cần mở bớt áo. Ngày đo nhiều lần thì chấm là số trung bình.</p>`;
  }

  /* Thanh ngang: ds = [{ten, v, chu, chinh}] */
  function thanh(ds) {
    const m = Math.max(...ds.map(d => d.v), 0.001);
    return `<div class="thanh">${ds.map(d => `<div class="hang${d.chinh ? ' chinh' : ''}"><span class="ten">${T.sach(d.ten)}</span><span class="ray"><i style="width:${Math.max(1, d.v / m * 100).toFixed(1)}%"></i></span><b>${T.sach(d.chu)}</b></div>`).join('')}</div>`;
  }

  /* Mỗi chấm là một dòng nấm, vạch đậm là trung bình nhóm */
  function chamNhom(ds) {
    const tat = ds.flatMap(d => d.v), lo = Math.floor(Math.min(...tat)), hi = Math.max(lo + 1, Math.ceil(Math.max(...tat))), p = v => ((v - lo) / (hi - lo) * 96 + 2).toFixed(1);
    return `<div class="nhom">${ds.map(d => `<div class="hang"><span class="ten">${T.sach(d.ten)}</span><span class="duong">${d.v.map(v => `<i style="left:${p(v)}%" title="${T.viet(v)} kg"></i>`).join('')}<b style="left:${p(d.tb)}%"></b></span><span class="so">trung bình ${T.viet(d.tb)}, ${d.n} dòng</span></div>`).join('')}<div class="nho truc"><span>${lo}</span><span>kg nấm trên 100 kg rơm</span><span>${hi}</span></div></div>`;
  }

  /* Biểu đồ chấm: mỗi chấm là một cặp số đo. qh là đường kẻ qua các chấm (nếu có) */
  function tanXa(cap, { tx, ty, qh, dai }) {
    const W = 360, H = 236, L = 40, R = 14, Tt = 26, B = 44, xs = cap.map(p => p.x), ys = cap.map(p => p.y);
    const kh = v => { let lo = Math.floor(Math.min(...v)), hi = Math.ceil(Math.max(...v)); if (hi - lo < 3) { lo--; hi++; } const b = [1, 2, 5, 10, 20].find(k => (hi - lo) / k <= 5) || 50; return [Math.floor(lo / b) * b, Math.ceil(hi / b) * b, b]; };
    const [x0, x1, bx] = kh(xs), [y0, y1, by] = kh(ys), x = v => L + (v - x0) / (x1 - x0) * (W - L - R), y = v => Tt + (y1 - v) / (y1 - y0) * (H - Tt - B), day = (a, b, k) => { const r = []; for (let i = a; i <= b + 1e-9; i += k) r.push(i); return r; };
    const nen = dai && dai[1] > x0 && dai[0] < x1 ? `<rect x="${x(Math.max(x0, dai[0]))}" y="${Tt}" width="${x(Math.min(x1, dai[1])) - x(Math.max(x0, dai[0]))}" height="${H - Tt - B}" fill="#dcebd3"/>` : '';
    let duong = ''; if (qh) { const a = Math.min(...xs), b = Math.max(...xs), g = v => Math.max(y0, Math.min(y1, qh.cat + qh.doc * v)); duong = `<path d="M${x(a).toFixed(1)} ${y(g(a)).toFixed(1)}L${x(b).toFixed(1)} ${y(g(b)).toFixed(1)}" stroke="#2b211b" stroke-width="2" stroke-dasharray="6 4" fill="none"/>`; }
    return `<svg class="bieudo" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T.sach(ty)} theo ${T.sach(tx)}">${nen}${day(y0, y1, by).map(v => `<path d="M${L} ${y(v).toFixed(1)}H${W - R}" stroke="#e4ddd3"/><text x="${L - 7}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${T.viet(v)}</text>`).join('')}${day(x0, x1, bx).map(v => `<text x="${x(v).toFixed(1)}" y="${H - B + 18}" text-anchor="middle">${T.viet(v)}</text>`).join('')}${duong}${cap.map(p => `<circle cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="5" fill="#c2410c" stroke="#fff" stroke-width="1.500"><title>${T.sach(p.chu || '')} ${T.viet(p.x)}; ${T.viet(p.y)}</title></circle>`).join('')}<text x="4" y="14">${T.sach(ty)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${T.sach(tx)}</text></svg>`;
  }

  const HINH = { dong2: 'M6 6l12 12M18 6L6 18', tailai: 'M20 11.500A8 8 0 1 0 18 17M20 5v6.500h-6.500' };
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HINH[k]}"/></svg>`;
  /* Giá qua các lần báo ghi: mỗi hàng một khoảng giá, nghìn đồng một kg */
  function khoangGia(ds) {
    const max = Math.ceil(Math.max(...ds.map(x => x.b)) / 20) * 20, p = v => (v / max * 100).toFixed(1);
    return `<div class="giabao">${ds.map(x => `<div><span class="ten"><b>${T.sach(x.t)}</b>${T.sach(x.noi)}</span><span class="duong"><i class="${x.cho ? 'cho' : ''}" style="left:${p(x.a)}%;width:${Math.max(2.5, (x.b - x.a) / max * 100).toFixed(1)}%"></i></span><span class="so">${x.a === x.b ? x.a : x.a + '–' + x.b}</span></div>`).join('')}</div>`;
  }

  return { khoangGia, bauTroi, dongNam, bieuDoMo, thanh, chamNhom, tanXa, icon };
})();
