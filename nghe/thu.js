/* Thu tiếng từ micro, chuyển từng khúc nhỏ về trang */
registerProcessor('thu-tieng', class extends AudioWorkletProcessor {
  constructor() { super(); this.k = new Float32Array(2048); this.n = 0; }
  process([vao]) {
    const x = vao[0]; if (x) for (const v of x) { this.k[this.n++] = v; if (this.n === 2048) { this.port.postMessage(this.k); this.k = new Float32Array(2048); this.n = 0; } }
    return true;
  }
});
