/* ============================================================
   DezoMax — kichik QR kod yasovchi (televizorga kirish uchun)
   Bayt rejimi, xato tuzatish L, 1–5 versiya (106 baytgacha). dzxQR(matn) → SVG satri.
   Matn hech qayerga yuborilmaydi — kod qurilmaning o'zida chiziladi.
   ============================================================ */
function dzxQR(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const DATA = [19, 34, 55, 80, 108], ECC = [7, 10, 15, 20, 26];   // har versiyada bitta blok
  const ver = DATA.findIndex(n => bytes.length + 2 <= n) + 1;
  if (!ver) throw new Error('QR: matn uzun');
  const size = 17 + 4 * ver, cap = DATA[ver - 1];

  // ma'lumot: rejim (0100), uzunlik, baytlar, yakun, to'ldirgich
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; data.length < cap; p ^= 0xEC ^ 0x11) data.push(p);

  // Rid–Solomon (GF(256), 0x11D)
  const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >>> 7) * 0x11D); r ^= ((b >>> i) & 1) * a; } return r; };
  const n = ECC[ver - 1], gen = new Array(n).fill(0);
  gen[n - 1] = 1;
  for (let i = 0, root = 1; i < n; i++, root = mul(root, 2)) {
    for (let j = 0; j < n; j++) { gen[j] = mul(gen[j], root); if (j + 1 < n) gen[j] ^= gen[j + 1]; }
  }
  const rem = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ rem.shift();
    rem.push(0);
    gen.forEach((g, i) => { rem[i] ^= mul(g, f); });
  }
  const code = data.concat(rem);

  // matritsa: xizmat naqshlari (fn), keyin ma'lumot
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, on) => { m[y][x] = !!on; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const square = (cx, cy, r, light) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  };
  square(3, 3, 4, [2, 4]); square(size - 4, 3, 4, [2, 4]); square(3, size - 4, 4, [2, 4]);
  if (ver > 1) square(size - 7, size - 7, 2, [1]);
  // format: daraja L, niqob 0
  let f = 8, r = f;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  const fmt = ((f << 10) | r) ^ 0x5412, bit = i => (fmt >>> i) & 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);

  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - v : v;
      if (fn[y][x]) continue;
      let on = k < code.length * 8 ? (code[k >>> 3] >>> (7 - (k & 7))) & 1 : 0;
      k++;
      if ((x + y) % 2 === 0) on ^= 1;   // niqob 0
      m[y][x] = !!on;
    }
  }

  let d = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
