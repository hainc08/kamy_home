// CR-043: mã QR tự tạo phải giải ngược ra đúng chữ. Bộ giải ở đây viết riêng theo chuẩn, không dùng lại mã của app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/js/13-ma-qr.js');
const ctx = vm.createContext({ TextEncoder });
const qrMake = vm.runInContext(fs.readFileSync(src, 'utf8') + ';qrMake', ctx);

const FORMAT = { M: ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'],
  L: ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'] }; // bảng C.1 của chuẩn
const MASK = [(i, j) => (i + j) % 2 === 0, (i) => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0, (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0, (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0];
const DATA = { 2: 28, 3: 44, 4: 80, 5: 108 };
function mul(a, b) { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 256) a ^= 285; } return r; }

function decode(m) {
  const n = m.length, v = (n - 17) / 4, at = (i, j) => (m[i][j] ? '1' : '0');
  const f1 = [0, 1, 2, 3, 4, 5, 7, 8].map((j) => at(8, j)).join('') + [7, 5, 4, 3, 2, 1, 0].map((i) => at(i, 8)).join('');
  const f2 = [1, 2, 3, 4, 5, 6, 7].map((k) => at(n - k, 8)).join('') + [8, 7, 6, 5, 4, 3, 2, 1].map((k) => at(8, n - k)).join('');
  assert.equal(f1, f2, 'hai bản thông tin định dạng');
  const lv = Object.keys(FORMAT).find((k) => FORMAT[k].includes(f1)), mask = FORMAT[lv]?.indexOf(f1);
  assert.equal(lv, v < 4 ? 'M' : 'L');
  const fixed = (i, j) => (i < 9 && j < 9) || (i < 9 && j >= n - 8) || (i >= n - 8 && j < 9) || i === 6 || j === 6 || (Math.abs(i - (n - 7)) < 3 && Math.abs(j - (n - 7)) < 3);
  let bits = '', up = true;
  for (let c = n - 1; c > 0; c -= 2, up = !up) {
    if (c === 6) c--;
    for (let k = 0; k < n; k++) for (const j of [c, c - 1]) { const i = up ? n - 1 - k : k; if (!fixed(i, j)) bits += (m[i][j] ? 1 : 0) ^ (MASK[mask](i, j) ? 1 : 0); }
  }
  const all = bits.match(/.{8}/g).map((b) => parseInt(b, 2)), ne = all.length - DATA[v];
  for (let k = 0, x = 1; k < ne; k++, x = mul(x, 2)) assert.equal(all.reduce((s, c) => mul(s, x) ^ c, 0), 0, 'byte sửa lỗi ' + k);
  assert.equal(bits.slice(0, 4), '0100');
  const len = parseInt(bits.slice(4, 12), 2);
  return Buffer.from(Array.from({ length: len }, (_, i) => parseInt(bits.slice(12 + i * 8, 20 + i * 8), 2))).toString('utf8');
}

test('giải ngược ra đúng chữ, mọi phiên bản dùng tới', () => {
  const cỡ = new Set();
  for (const n of [4, 20, 26, 27, 42, 43, 78, 79, 106]) for (const c of ['x', 'Az9_-']) {
    const s = 'KV:' + c.repeat(200).slice(0, n - 3);
    const m = qrMake(s); cỡ.add(m.length); assert.equal(decode(m), s);
  }
  for (let i = 0; i < 60; i++) { const s = 'KV:' + Math.random().toString(36).slice(2) + i; assert.equal(decode(qrMake(s)), s); }
  assert.deepEqual([...cỡ].sort(), [25, 29, 33, 37]);
});
test('quá dài thì trả null, không tạo mã sai', () => assert.equal(qrMake('x'.repeat(107)), null));
