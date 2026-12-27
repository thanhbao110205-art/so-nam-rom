/* HÌNH VẼ: dòng nấm trên màn hình Hôm nay và các biểu đồ. Chỉ trả về chuỗi SVG hoặc HTML. */
'use strict';
const HinhVe = (() => {
  const T = TienIch;

  /* Một dòng nấm nhìn ngang, dài 30 ngày. Nấm mọc dần tới ngày hiện tại. */
  function dongNam(n) {
    const W = 360, x = i => 14 + i * (W - 28) / 30;
    let r = 9; const ng = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const matY = px => 46 + 5 * Math.sin(px / 27) + 3 * Math.sin(px / 9);
    let mo = 'M0 104 L0 62'; for (let p = 0; p <= W; p += 6) mo += ` L${p} ${matY(p).toFixed(1)}`; mo += ` L${W} 104 Z`;
    let rom = '';
    for (let i = 0; i < 150; i++) { const a = ng() * W, b = matY(a) + 5 + ng() * 46, d = 8 + ng() * 17, g = (ng() - .5) * 11; rom += `M${a.toFixed(0)} ${b.toFixed(0)}l${d.toFixed(0)} ${g.toFixed(0)}`; }
    let nam = '';
    const cay = (px, py, s) => `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${s})"><path d="M-7 3C-8-5-5-9 0-9S8-5 7 3C6 7-6 7-7 3Z" fill="#fbf6ea"/><path d="M-7.4 0C-8-10-4-15 0-15S8-10 7.4 0C4 2.500-4 2.500-7.400 0Z" fill="#6a5648"/><path d="M-4-7C-3-11-1-12 1-12" stroke="#a08a78" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>`;
    if (n !== null) for (let i = 8; i <= Math.min(n, 27); i++) {
      const tuoi = n - i, s = n < 12 ? .45 + tuoi * .12 : Math.min(1.15, .6 + tuoi * .14);
      nam += cay(x(i) + (ng() - .5) * 5, matY(x(i)) + 1, s) + (i % 2 ? cay(x(i) + 6, matY(x(i)) + 9, s * .72) : '');
    }
    const moc = [[0, 'Meo'], [8, 'Nụ'], [13, 'Hái 1'], [20, 'Hái 2'], [27, 'Dọn']];
    const vach = moc.map(([i, t]) => `<path d="M${x(i)} 106v7" stroke="#2b211b" stroke-width="1.500"/><text x="${i === 0 ? 4 : x(i)}" y="127" text-anchor="${i === 0 ? 'start' : 'middle'}">${t}</text>`).join('');
    const c = n === null || n < 0 ? '' : (() => { const px = x(Math.min(n, 30)); return `<path d="M${px} 19v85" stroke="#2b211b" stroke-width="2.500"/><circle cx="${px}" cy="15" r="6" fill="#2b211b"/>`; })();
    return `<svg class="dongnam" viewBox="0 0 ${W} 134" role="img" aria-label="Dòng nấm ${n === null || n < 0 ? 'chưa xuống meo' : 'ngày thứ ' + n}"><path d="${mo}" fill="#c08a22"/><path d="${rom}" stroke="#e9bf55" stroke-width="1.800" fill="none" stroke-linecap="round"/>${nam}${c}${vach}</svg>`;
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

  const HINH = {
    but: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', ro: 'M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3', anh: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z',
    mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8', nha: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', dong: 'M3 18c1-7 4-10 9-10s8 3 9 10zM8 8c0-3 2-4 4-4s4 1 4 4', kq: 'M4 20h16M6 20v-7M11 20V6M16 20v-10M20 20V4',
    sach: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', cai: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', dong2: 'M6 6l12 12M18 6L6 18', canh: 'M12 3l10 18H2zM12 10v5M12 17.500v.500', viec: 'M4 12l5 5L20 6', biet: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.500v.500', chi: 'M3 7h18v11H3zM12 15.200a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400z',
  };
  Object.assign(HINH, {
    xong: 'M4 12.500l5.500 5.500L20 7',
    nang: 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19',
    trang: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z',
    may: 'M7 18.500a4.200 4.200 0 0 1-.4-8.400 5.500 5.500 0 0 1 10.700 1.100A3.700 3.700 0 0 1 17 18.500z',
    mua: 'M7 14.500a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.700 1 3.500 3.500 0 0 1-.3 7M8 17.500l-1 3.500M12.500 17.500l-1 3.500M17 17.500l-1 3.500',
    set: 'M7 14a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.700 1A3.500 3.500 0 0 1 17 14M12.500 11l-3 5h4.500l-3 5',
    tailai: 'M20 11.500A8 8 0 1 0 18 17M20 5v6.500h-6.500', loa: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', kho: 'M4 5h16v14H4zM4 15.500l4.500-4.500 4 4 3-2.500 4.500 4M15 9.500v.100',
  });
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${HINH[k]}"/></svg>`;
  return { dongNam, bieuDoMo, thanh, chamNhom, icon };
})();
