// Dựng dữ liệu tối thiểu cho test tính năng, ghi qua API server (cùng đường app ghi).
// Dạng bản ghi chép từ dữ liệu mẫu shop-basic (do app tạo). Chỉ dữ liệu giả.
import assert from 'node:assert/strict';
import { api } from '../helpers/server.mjs';

export const A = 'fabA';        // mẫu vải A01, màu Đen
export const X = 'khachX';      // khách X
export const Y = 'khachY';      // khách Y (chưa mua)
export const CN = 'cnTest';     // chi nhánh

const T0 = Date.UTC(2026, 11, 1, 3);
let seq = 0;

async function put(s, c, id, data, cookie) {
  const r = await api(s.url, '/api/set', { body: { c, id, data }, cookie });
  assert.equal(r.status, 200, `ghi ${c}/${id}: ${JSON.stringify(r.json)}`);
}

/** Mẫu vải A (còn 1 cây Đen 100 m ở cửa hàng chính), khách X, Y, chi nhánh CN. Server chạy KAMY_AUTH=none, hoặc truyền cookie của chủ. */
export async function seedShop(s, cookie) {
  await put(s, 'settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh test', addr: '', phone: '' }], at: T0 }, cookie);
  await put(s, 'fabrics', A, { code: 'A01', name: 'Vải A', comp: '', width: '', unit: 'm', cost: 40000, price: 60000, colors: ['Đen'], min: 0, note: '', imgs: [], at: T0 }, cookie);
  await put(s, 'rolls', 'rollA1', { fab: A, color: 'Đen', lot: 'test', n: 1, len: 100, left: 100, cost: 40000, unit: 'm', src: 'mvIn', at: T0 }, cookie);
  await put(s, 'partners', X, { kind: 'customer', name: 'Khách X', phone: '0900000101', addr: '', note: '', at: T0 }, cookie);
  await put(s, 'partners', Y, { kind: 'customer', name: 'Khách Y', phone: '0900000102', addr: '', note: '', at: T0 }, cookie);
}

/**
 * Phiếu bán tối thiểu đủ cho lastSale: type 'out', partner, at, no, liq, br, lines[{fab,color,price}].
 * @param {{ partner: string, price: number, at: number, fab?: string, color?: string, br?: string, liq?: boolean }} o
 * @returns {Promise<object>} bản ghi đã ghi
 */
export async function seedSale(s, { partner, price, at, fab = A, color = 'Đen', br, liq }, cookie) {
  const id = 'sale' + (++seq);
  const qty = 1;
  const rec = {
    type: 'out', no: 'B-TEST-' + seq, partner,
    lines: [{ fab, color, qty, price, amt: qty * price, cost: 40000, whole: 0, cuts: [] }],
    sub: qty * price, disc: 0, total: qty * price, cost: 40000, note: '', at, by: 'Demo',
  };
  if (br) rec.br = br;
  if (liq) rec.liq = 1;
  await put(s, 'moves', id, rec, cookie);
  return rec;
}
