// LT-004: nợ tệ của phiếu đã trả, đã trả hàng không đổi khi các phiếu sau mua ở tỷ giá khác (docs/02 mục 5.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const IN = (rate, at, o = {}) => ({ type: 'in', partner: 'q', at, total: 1200 * rate, buy: [{ code: 'A01', cur: 'cny', cny: 12, rate, vnd: 1200 * rate, ship: 0 }], lines: [{ fab: 'fa', color: 'Đen', qty: 100, price: 12 * rate, cost: 12 * rate }], ...o });
const tra = (amount, o = {}) => ({ partner: 'q', dir: 'out', amount, method: 'transfer', move: 'm1', at: 1, ...o });
const S = (o = {}) => ({ fabrics: { fa: { code: 'A01', unit: 'm' } }, partners: { q: { kind: 'supplier', cur: 'cny' }, xe: { kind: 'service' } }, moves: { m1: IN(3500, 1), m2: IN(3600, 2) }, ...o });
const no = s => { const c = loadCore(); c.set(s); return [c.k.cnyBal('q'), c.k.balance('q')]; };

test('trả đủ lúc mua rồi mua tiếp tỷ giá khác: chỉ còn nợ phiếu sau', () => {
  assert.deepEqual(no(S({ payments: { p: tra(4200000) } })), [1200, 4320000]);
});
test('trả một phần lúc mua: đổi ra tệ theo tỷ giá của chính phiếu đó', () => {
  assert.deepEqual(no(S({ payments: { p: tra(2100000) } })), [1800, 6420000]);
});
test('khoản trả đã ghi số tệ, và khoản trả không kèm phiếu: như cũ', () => {
  assert.deepEqual(no(S({ payments: { p: tra(3600000, { move: undefined, cny: 1000 }) } })), [1400, 4920000]);
  assert.deepEqual(no(S({ payments: { p: tra(3600000, { move: undefined }) } })), [1400, 4920000]);
});
test('cước gộp trong nợ NCC và cước ghi cho người khác: trả đủ thì hết nợ tệ của phiếu', () => {
  const gop = S({ payments: { p: tra(4700000) } }); gop.moves.m1.total = 4700000;
  assert.equal(no(gop)[0], 1200);
  const rieng = S({ payments: { p: tra(4200000), s: tra(500000, { partner: 'xe', ship: 1 }) } }); Object.assign(rieng.moves.m1, { total: 4700000, shipTo: 'xe', ship: 500000 });
  assert.equal(no(rieng)[0], 1200);
});
const RS = o => ({ type: 'rs', partner: 'q', at: 3, total: 4200000, cost: 4200000, lines: [{ fab: 'fa', color: 'Đen', qty: 100, price: 42000, amt: 4200000, cost: 4200000, cuts: [{ roll: 'r1', qty: 100 }] }], ...o });
test('trả lại hết hàng của phiếu đầu: trừ đúng số tệ đã mua', () => {
  const s = S({ rolls: { r1: { fab: 'fa', color: 'Đen', len: 100, left: 0, cost: 42000, src: 'm1' } } }); s.moves.t = RS();
  assert.deepEqual(no(s), [1200, 4320000]);
});
test('trả lại hàng không rõ phiếu nhập: dùng tỷ giá đang dùng, như cũ', () => {
  const s = S(); s.moves.t = RS({ total: 3600000, lines: [{ fab: 'fa', qty: 100, price: 36000, amt: 3600000, cuts: [{ roll: 'mat', qty: 100 }] }] });
  assert.equal(no(s)[0], 1400);
});
