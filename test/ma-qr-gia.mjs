// Tạo mã QR cho ca kiểm (CR-072): phiên bản 6, mức L, mặt nạ 0, kiểu byte, tối đa 134 byte. Trả mảng chuỗi 0/1, 41 × 41.
export function taoQr(s) {
  const N = 41, B = [...new TextEncoder().encode(s)]; if (B.length > 134) throw new Error("dài quá");
  let bits = "0100" + B.length.toString(2).padStart(8, "0") + B.map((b) => b.toString(2).padStart(8, "0")).join("") + "0000"; bits = bits.slice(0, 1088); while (bits.length % 8) bits += "0";
  const D = bits.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; D.length < 136; i++) D.push(i % 2 ? 17 : 236);
  const E = [], G = []; for (let i = 0, x = 1; i < 255; i++) { E[i] = x; G[x] = i; x <<= 1; if (x > 255) x ^= 285; } const nh = (a, b) => (a && b ? E[(G[a] + G[b]) % 255] : 0);
  let g = [1]; for (let i = 0; i < 18; i++) { const r = Array(g.length + 1).fill(0); g.forEach((c, j) => { r[j] ^= c; r[j + 1] ^= nh(c, E[i]); }); g = r; }
  const ec = (d) => { const r = [...d, ...Array(18).fill(0)]; for (let i = 0; i < d.length; i++) { const c = r[i]; if (c) g.forEach((q, j) => (r[i + j] ^= nh(q, c))); } return r.slice(d.length); };
  const K = [D.slice(0, 68), D.slice(68)], C = K.map(ec), W = []; for (let i = 0; i < 68; i++) for (const k of K) W.push(k[i]); for (let i = 0; i < 18; i++) for (const c of C) W.push(c[i]);
  const M = Array.from({ length: N }, () => Array(N).fill(null)), dat = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = v ? 1 : 0; };
  for (const [y, x] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const m = Math.max(Math.abs(i - 3), Math.abs(j - 3)); dat(y + i, x + j, m !== 2 && m !== 4); }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) dat(34 + i, 34 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < N - 8; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
  const F = "111011111000100"; for (let i = 0; i < 15; i++) { const v = +F[i]; dat(8, i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, v); dat(i < 7 ? N - 1 - i : i < 9 ? 15 - i : 14 - i, 8, v); } dat(8, N - 8, +F[7]); dat(N - 8, 8, 1);
  const L = W.map((b) => b.toString(2).padStart(8, "0")).join(""); let i = 0, len = true;
  for (let x = N - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < N; k++) { const y = len ? N - 1 - k : k; for (const c of [x, x - 1]) if (M[y][c] === null) M[y][c] = +(L[i++] || 0) ^ ((y + c) % 2 === 0 ? 1 : 0); } len = !len; }
  return M.map((r) => r.join(""));
}
