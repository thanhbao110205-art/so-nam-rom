/* NGHE TRONG MÁY, phần lõi: đổi tiếng nói thành chữ mà không cần dịch vụ Google.
   Gồm ba bước: âm thanh -> 80 dải tần mỗi 10 mili giây (dai), mô hình đoán chữ, rồi dò câu hợp lý nhất (do_).
   Khi dò có cộng điểm cho từ của nghề nấm (tệp tu-nghe.js), để "ủ rơm" không thành "vũ rân". */
'use strict';
const LoiNghe = (() => {
  const HZ = 16000, DAI = 400, BUOC = 160, N = 512, SO = 80, NHO = 1.1920929e-7;
  const CUA = Float64Array.from({ length: DAI }, (_, i) => Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * i / (DAI - 1)), 0.85));
  const mel = f => 1127 * Math.log(1 + f / 700);
  const LOC = (() => { // 80 bộ lọc tam giác từ 20 đến 7600 Hz
    const a = mel(20), d = (mel(7600) - a) / (SO + 1), ra = [];
    for (let b = 0; b < SO; b++) {
      const l = a + b * d, g = l + d, p = g + d, w = []; let dau = -1;
      for (let i = 0; i < N / 2; i++) { const m = mel(i * HZ / N); if (m > l && m < p) { if (dau < 0) dau = i; w.push(m <= g ? (m - l) / d : (p - m) / d); } }
      ra.push([dau, w]);
    }
    return ra;
  })();
  const COS = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), SIN = Float64Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
  function fft(r, m) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = r[i]; r[i] = r[j]; r[j] = t; t = m[i]; m[i] = m[j]; m[j] = t; } }
    for (let L = 2; L <= N; L <<= 1) for (let i = 0, h = L >> 1, q = N / L; i < N; i += L) for (let k = 0; k < h; k++) {
      const c = COS[k * q], s = SIN[k * q], u = i + k, v = u + h, x = r[v] * c - m[v] * s, y = r[v] * s + m[v] * c;
      r[v] = r[u] - x; m[v] = m[u] - y; r[u] += x; m[u] += y;
    }
  }
  /* Tiếng thu 16.000 mẫu mỗi giây -> bảng số [số khung x 80] */
  function dai(x) {
    const n = x.length, so = Math.floor((n + BUOC / 2) / BUOC), ra = new Float32Array(so * SO), r = new Float64Array(N), m = new Float64Array(N);
    for (let k = 0; k < so; k++) {
      r.fill(0); m.fill(0); const dau = k * BUOC + BUOC / 2 - DAI / 2; let tb = 0;
      for (let i = 0; i < DAI; i++) { let j = dau + i; while (j < 0 || j >= n) j = j < 0 ? -j - 1 : 2 * n - 1 - j; r[i] = x[j]; tb += r[i]; }
      tb /= DAI; for (let i = 0; i < DAI; i++) r[i] -= tb;
      for (let i = DAI - 1; i > 0; i--) r[i] -= 0.97 * r[i - 1]; r[0] -= 0.97 * r[0];
      for (let i = 0; i < DAI; i++) r[i] *= CUA[i];
      fft(r, m);
      for (let b = 0; b < SO; b++) { const [d, w] = LOC[b]; let e = 0; for (let i = 0; i < w.length; i++) e += w[i] * (r[d + i] * r[d + i] + m[d + i] * m[d + i]); ra[k * SO + b] = Math.log(Math.max(e, NHO)); }
    }
    return { so, x: ra };
  }

  /* Bỏ khoảng im ở hai đầu, chừa lại một chút. Để khoảng im dài thì máy dễ tự nghĩ ra chữ. Không có tiếng nói thì trả về rỗng */
  function catIm(x) {
    const G = 320, e = []; for (let i = 0; i + G <= x.length; i += G) { let t = 0; for (let j = i; j < i + G; j++) t += x[j] * x[j]; e.push(Math.sqrt(t / G)); }
    const nen = [...e].sort((a, b) => a - b)[Math.floor(e.length * .1)] || 0, to = Math.max(0, ...e), nguong = Math.max(.0008, Math.min(nen * 2.5, to * .3)); if (to < Math.max(.0015, nen * 2)) return x.slice(0, 0);
    const d = e.findIndex(v => v > nguong), c = e.findLastIndex(v => v > nguong); return x.slice(Math.max(0, d * G - 4800), Math.min(x.length, (c + 1) * G + 4800));
  }

  /* Cây từ nghề. Mỗi mẩu chữ khớp được cộng điểm; khớp nửa chừng rồi trật thì trừ lại đủ phần đã cộng */
  function cay(ds, diem) {
    const goc = { c: new Map() };
    for (const tu of ds) { let n = goc; for (const t of tu) { if (!n.c.has(t)) n.c.set(t, { c: new Map() }); n = n.c.get(t); } n.het = true; }
    const di = (tt, t) => {
      const c = tt.n.c.get(t); if (c) return { d: diem, tt: { n: c, no: c.het ? 0 : tt.no + diem } };
      const g = goc.c.get(t); return g ? { d: diem - tt.no, tt: { n: g, no: g.het ? 0 : diem } } : { d: -tt.no, tt: { n: goc, no: 0 } };
    };
    return { dau: { n: goc, no: 0 }, di };
  }

  const cong = (a, b) => { const m = Math.max(a, b); return m + Math.log1p(Math.exp(Math.min(a, b) - m)); };
  /* Dò câu: giữ RONG câu khả dĩ nhất qua từng khung. Trả về các câu, hay nhất đứng trước */
  async function do_({ ma, soKhung, chieu }, { doan, ghep, coChu }, c, RONG = 4, CATDUOI = -7) {
    const nho = new Map();
    const lay = async y => { const k = y[0] + ',' + y[1]; let v = nho.get(k); if (!v) { v = await doan(y); nho.set(k, v); } return v; };
    let H = [{ y: [], ctx: [-1, 0], p: 0, b: 0, tt: c.dau }];
    for (let t = 0; t < soKhung; t++) {
      const L = await ghep(ma.subarray(t * chieu, (t + 1) * chieu), await Promise.all(H.map(h => lay(h.ctx)))), moi = [];
      for (let i = 0; i < H.length; i++) {
        const h = H[i], o = i * coChu; let m = -Infinity, s = 0; for (let k = 0; k < coChu; k++) if (L[o + k] > m) m = L[o + k]; for (let k = 0; k < coChu; k++) s += Math.exp(L[o + k] - m);
        const z = m + Math.log(s);
        for (let k = 0; k < coChu; k++) {
          const p = L[o + k] - z; if (p < -12) continue;
          if (k === 0 || k === 2) moi.push({ ...h, p: h.p + p }); else { const { d, tt } = h.y.slice(-3).includes(k) ? { d: -h.tt.no, tt: c.dau } : c.di(h.tt, k); if (d > 0 && p < CATDUOI) continue; moi.push({ y: [...h.y, k], ctx: [h.ctx[1], k], p: h.p + p, b: h.b + d, tt }); }
        }
      }
      const gom = new Map(); for (const h of moi) { const k = h.y.join(), g = gom.get(k); if (g) g.p = cong(g.p, h.p); else gom.set(k, h); }
      H = [...gom.values()].sort((a, b) => b.p + b.b - a.p - a.b).slice(0, RONG);
    }
    return H.map(h => ({ y: h.y, d: h.p + h.b - h.tt.no })).sort((a, b) => b.d - a.d);
  }

  const docBang = chu => { const b = []; for (const d of chu.split('\n')) { const i = d.lastIndexOf(' '); if (i > 0) b[+d.slice(i + 1)] = d.slice(0, i); } return b; };
  const thanhChu = (y, bang) => y.map(t => bang[t] || '').join('').replace(/▁/g, ' ').replace(/</g, '').trim().toLowerCase().normalize('NFC');

  /* Nối mô hình thật vào. ort là thư viện onnxruntime-web, tep là ba tệp mô hình và bảng chữ */
  async function mo(ort, tep, tuNghe, diem = 3) {
    const op = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }, ts = (k, d, s) => new ort.Tensor(k, d, s);
    const E = await ort.InferenceSession.create(tep.encoder, op), D = await ort.InferenceSession.create(tep.decoder, op), J = await ort.InferenceSession.create(tep.joiner, op);
    const bang = docBang(tep.bang), coChu = bang.length, c = cay(tuNghe, diem);
    const doan = async y => { const r = await D.run({ y: ts('int64', BigInt64Array.from(y, BigInt), [1, 2]) }); return Float32Array.from(r.decoder_out.data); };
    const ghep = async (e, ds) => {
      const n = ds.length, a = new Float32Array(n * e.length), b = new Float32Array(n * ds[0].length); ds.forEach((d, i) => { a.set(e, i * e.length); b.set(d, i * d.length); });
      const r = await J.run({ encoder_out: ts('float32', a, [n, e.length]), decoder_out: ts('float32', b, [n, ds[0].length]) }); return Float32Array.from(r.logit.data);
    };
    return async tieng => {
      const { so, x } = dai(catIm(tieng)); if (so < 20) return [];
      const r = await E.run({ x: ts('float32', x, [1, so, SO]), x_lens: ts('int64', BigInt64Array.from([BigInt(so)]), [1]) }), o = r.encoder_out;
      return (await do_({ ma: o.data, soKhung: Number(r.encoder_out_lens.data[0]), chieu: o.dims[2] }, { doan, ghep, coChu }, c)).map(h => thanhChu(h.y, bang));
    };
  }
  return { dai, catIm, cay, do_, docBang, thanhChu, mo };
})();
if (typeof module !== 'undefined') module.exports = LoiNghe;
