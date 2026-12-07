/* Small QR code maker (byte mode, error level M, versions 1–6, up to 106 bytes).
   window.ALB_QR(text) → { size, dark(x, y) }   ·   window.ALB_QR.svg(text) → '<svg …>' (black modules, 4-module quiet zone) */
(() => {
  const DATA = [0, 16, 28, 44, 64, 86, 108];   // data codewords per version (level M)
  const EC = [0, 10, 16, 26, 18, 24, 16];      // error codewords per block
  const BLOCKS = [0, 1, 1, 1, 2, 2, 4];
  const ALIGN = [0, 0, 18, 22, 26, 30, 34];    // the one alignment centre for versions 2–6

  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z;
  };
  const divisor = (deg) => {
    const r = new Array(deg).fill(0); r[deg - 1] = 1;
    let root = 1;
    for (let i = 0; i < deg; i++) {
      for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  };
  const remainder = (data, div) => {
    const r = div.map(() => 0);
    for (const b of data) {
      const f = b ^ r.shift(); r.push(0);
      div.forEach((c, i) => { r[i] ^= mul(c, f); });
    }
    return r;
  };

  function make(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
    while (v <= 6 && 4 + 8 + bytes.length * 8 > DATA[v] * 8) v++;
    if (v > 6) throw new Error('QR text too long');
    const cap = DATA[v] * 8;
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8));
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
    const words = [];
    for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

    // split into blocks, add error words, interleave
    const nb = BLOCKS[v], per = DATA[v] / nb, div = divisor(EC[v]);
    const blocks = [];
    for (let b = 0; b < nb; b++) { const d = words.slice(b * per, (b + 1) * per); blocks.push([d, remainder(d, div)]); }
    const stream = [];
    for (let i = 0; i < per; i++) blocks.forEach(([d]) => stream.push(d[i]));
    for (let i = 0; i < EC[v]; i++) blocks.forEach(([, e]) => stream.push(e[i]));

    const size = 17 + 4 * v;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };

    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, m = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, m !== 2 && m !== 4);
      }
    });
    if (v > 1) {
      const c = ALIGN[v];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const format = (mask) => {
      const data = (0 << 3) | mask;                       // level M = 00
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const f = ((data << 10) | rem) ^ 0x5412;
      const bit = (i) => ((f >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    format(0);

    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && k < stream.length * 8) { mod[y][x] = ((stream[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
        }
      }
    }

    const MASKS = [
      (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
    ];
    const flip = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const line = (get) => {
        for (let a = 0; a < size; a++) {
          let run = 1;
          const row = [];
          for (let b = 0; b < size; b++) row.push(get(a, b));
          for (let b = 1; b <= size; b++) {
            if (b < size && row[b] === row[b - 1]) run++;
            else { if (run >= 5) p += run - 2; run = 1; }
          }
          const s = row.map((d) => (d ? 1 : 0)).join('');
          p += 40 * ((`0000${s}0000`).split('10111010000').length - 1 + (`0000${s}0000`).split('00001011101').length - 1);
        }
      };
      line((a, b) => mod[a][b]); line((a, b) => mod[b][a]);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (mod[y][x]) dark++;
        if (x < size - 1 && y < size - 1) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      }
      return p + 10 * Math.floor(Math.abs(dark * 20 / (size * size) - 10));
    };
    let best = 0, low = Infinity;
    for (let m = 0; m < 8; m++) { flip(m); format(m); const s = penalty(); if (s < low) { low = s; best = m; } flip(m); }
    flip(best); format(best);
    return { size, version: v, mask: best, dark: (x, y) => mod[y][x] };
  }

  make.svg = (text) => {
    const q = make(text), n = q.size + 8;
    let d = '';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR: ${text}"><path d="${d}"/></svg>`;
  };
  window.ALB_QR = make;
})();
