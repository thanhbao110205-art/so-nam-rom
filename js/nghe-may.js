/* BỘ NGHE RIÊNG: nghe tiếng Việt ngay trong điện thoại, không nhờ Google, không gửi tiếng nói đi đâu.
   Tải một lần khoảng 35 MB rồi cất trong máy. Mô hình Zipformer-30M-RNNT-6000h của hynt, giấy phép CC BY-NC-ND 4.0
   (chỉ dùng phi thương mại, không sửa), tải thẳng từ trang của tác giả. Thư viện chạy mô hình: onnxruntime-web, giấy phép MIT. */
'use strict';
const NgheMay = (() => {
  const KHO = 'nghe-tieng-v1', G = 'https://huggingface.co/hynt/Zipformer-30M-RNNT-6000h/resolve/ad6f873b5f5b6ed083821253a88d81afed2505c4/';
  /* tên, địa chỉ, số byte, dấu vân tay: tải về mà lệch dấu là tệp hỏng, không dùng */
  const TEP = [
    ['encoder', G + 'encoder-epoch-20-avg-10.int8.onnx', 27699063, '8ef5286dd427eb108055c2ddc1982aa31e544706072d5ea228729292dacade68'],
    ['decoder', G + 'decoder-epoch-20-avg-10.int8.onnx', 1308690, 'b491630c33e76146b7296ab68cee5ae3a8d572732d36a552ee231d4419e06d32'],
    ['joiner', G + 'joiner-epoch-20-avg-10.int8.onnx', 1033417, '7311d2e17b810ecea515d79c71cc4668af8759256a06fa01d27047772320c821'],
    ['bang', G + 'config.json', 23238, 'ca8171f8bbd516c050b627582f2125c8f5f1f6ed967ab41b0fa9aae2cf61b492'],
    ['wasm', 'nghe/ort-wasm-simd-threaded.wasm', 14848852, '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
  ];
  const TONG = TEP.reduce((n, t) => n + t[2], 0), khoa = t => new URL('nghe/cat/' + t[0], document.baseURI).href;

  async function co() { try { const k = await caches.open(KHO); for (const t of TEP) if (!await k.match(khoa(t))) return false; return true; } catch (e) { return false; } }
  /* Tệp nào có rồi thì khỏi tải lại, nên rớt mạng giữa chừng bấm tải tiếp được */
  async function tai(bao) {
    const k = await caches.open(KHO); let xong = 0;
    for (const t of TEP) {
      if (!await k.match(khoa(t))) {
        const r = await fetch(t[1]); if (!r.ok) throw new Error('tải ' + t[0] + ' lỗi ' + r.status);
        const doc = r.body.getReader(), b = new Uint8Array(t[2]); let n = 0;
        for (;;) { const { done, value } = await doc.read(); if (done) break; if (n + value.length > t[2]) throw new Error('tệp sai cỡ'); b.set(value, n); n += value.length; bao(Math.min(99, Math.floor((xong + n) / TONG * 100))); }
        const dau = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); if (n !== t[2] || dau !== t[3]) throw new Error('tệp hỏng');
        await k.put(khoa(t), new Response(b));
      }
      xong += t[2];
    }
  }
  const xoa = () => { tat(); return caches.delete(KHO); };

  let tho = null, moXong = null, so = 0; const cho = new Map();
  function tat() { tho?.terminate(); tho = moXong = null; for (const [, { hong }] of cho) hong(new Error('đã tắt')); cho.clear(); }
  const nho = (d, kem = []) => new Promise((ok, hong) => { d.id = ++so; cho.set(d.id, { ok, hong }); tho.postMessage(d, kem); });
  /* Nạp mô hình vào bộ nhớ, chỉ làm một lần mỗi khi mở phần mềm */
  function san() {
    return moXong ||= (async () => {
      const k = await caches.open(KHO), tep = {}; for (const t of TEP) { const r = await k.match(khoa(t)); if (!r) throw new Error('thieu'); tep[t[0]] = await r.arrayBuffer(); }
      tho = new Worker('nghe/tho.js'); tho.onmessage = ({ data: d }) => { const c = cho.get(d.id); cho.delete(d.id); if (d.loi) c?.hong(new Error(d.loi)); else c?.ok(d.ra); };
      tho.onerror = () => tat(); await nho({ viec: 'mo', tep }, Object.values(tep));
    })().catch(e => { tat(); throw e; });
  }
  async function nghe(tieng) { await san(); return (await nho({ viec: 'nghe', tieng }, [tieng.buffer]))?.[0] || ''; }

  /* Thu tiếng. muc(0..1) báo tiếng to nhỏ, het() gọi khi đã nói rồi im khoảng 2 giây, hoặc chờ 10 giây không ai nói, hoặc quá 1 phút */
  async function thu(muc, het) {
    const A = window.AudioContext || window.webkitAudioContext, a = new A(); let m;
    try { m = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false } }); await a.audioWorklet.addModule('nghe/thu.js'); await a.resume(); }
    catch (e) { m?.getTracks().forEach(t => t.stop()); a.close(); throw e; }
    const nut = new AudioWorkletNode(a, 'thu-tieng'), khuc = [], canh = nghiCho(a.sampleRate, het); let tatRoi = false;
    nut.port.onmessage = ({ data: x }) => { if (tatRoi) return; khuc.push(x); let e = 0; for (const v of x) e += v * v; e = Math.sqrt(e / x.length); muc(Math.min(1, e * 8)); canh(e, x.length); };
    a.createMediaStreamSource(m).connect(nut); nut.connect(a.destination);
    const bo = () => { if (tatRoi) return; tatRoi = true; m.getTracks().forEach(t => t.stop()); a.close().catch(() => { }); };
    return { bo, async dung() { const hz = a.sampleRate; bo(); return doiHz(khuc, hz); } };
  }
  function nghiCho(hz, het) {
    let nen = 1, noi = false, im = 0, tong = 0, goi = false;
    return (e, n) => { const g = n / hz; tong += g; nen = Math.min(nen * (1 + g * .2), Math.max(e, .0005)); if (e > Math.max(.008, nen * 3)) { noi = true; im = 0; } else im += g; if (!goi && ((noi && im > 2) || (!noi && tong > 10) || tong > 60)) { goi = true; het(); } };
  }
  async function doiHz(khuc, hz) {
    const n = khuc.reduce((t, x) => t + x.length, 0); if (!n) return new Float32Array(0);
    const o = new OfflineAudioContext(1, Math.ceil(n * 16000 / hz), 16000), b = o.createBuffer(1, n, hz), d = b.getChannelData(0); let i = 0; for (const x of khuc) { d.set(x, i); i += x.length; }
    const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0).slice();
  }
  return { co, tai, xoa, san, nghe, thu, tat };
})();
