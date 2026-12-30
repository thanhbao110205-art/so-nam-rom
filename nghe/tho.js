/* Chạy mô hình nghe ở luồng riêng để màn hình không bị khựng */
'use strict';
importScripts('ort.wasm.min.js', 'loi-nghe.js', 'tu-nghe.js');
let nghe = null;
onmessage = async ({ data: d }) => {
  try {
    if (d.viec === 'mo') {
      ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = d.tep.wasm; ort.env.wasm.wasmPaths = new URL('./', location.href).href;
      nghe = await LoiNghe.mo(ort, { ...d.tep, bang: new TextDecoder().decode(d.tep.bang) }, TuNghe); postMessage({ id: d.id });
    } else postMessage({ id: d.id, ra: await nghe(d.tieng) });
  } catch (e) { postMessage({ id: d.id, loi: String(e?.message || e) }); }
};
