// CR-007: phiếu nhập trả riêng cho bên bán vải và bên vận chuyển (docs/02 mục 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const S = (o = {}) => ({
  partners: { ncc: { kind: 'supplier' }, q: { kind: 'supplier', cur: 'cny', rate: 3500 }, xe: { kind: 'service', role: 'ship' } },
  moves: { m: { type: 'in', partner: 'ncc', total: 10500000, shipTo: 'xe', ship: 500000, at: 1000, ...o } },
});
const pay = (partner, amount, o = {}) => ({ partner, dir: 'out', amount, method: 'cash', move: 'm', at: 1000, ...o });
const run = s => { const c = loadCore(); c.set(s); return c.k; };

test('không trả gì: nợ đủ hai bên', () => {
  const k = run(S());
  assert.deepEqual([k.balance('ncc'), k.balance('xe'), k.paidOf('m'), k.paidShip('m')], [10000000, 500000, 0, 0]);
});

test('trả riêng hai bên: mỗi bên giảm đúng nợ của mình, quỹ giảm bằng tổng', () => {
  const k = run({ ...S(), payments: { a: pay('ncc', 4000000), b: pay('xe', 500000, { ship: 1, method: 'transfer' }) } });
  assert.deepEqual([k.balance('ncc'), k.balance('xe'), k.paidOf('m'), k.paidShip('m')], [6000000, 0, 4000000, 500000]);
  const f = k.fundBal(); assert.deepEqual([f.cash, f.bank], [-4000000, -500000]);
});

test('chỉ trả vận chuyển: bên bán vải chưa được trả', () => {
  const k = run({ ...S(), payments: { b: pay('xe', 500000, { ship: 1 }) } });
  assert.deepEqual([k.paidOf('m'), k.paidShip('m'), k.balance('ncc')], [0, 500000, 10000000]);
});

test('NCC tính theo tệ: khoản trả vận chuyển không làm lệch nợ tệ', () => {
  const s = S({ partner: 'q', total: 3550000, ship: 50000, buy: [{ cur: 'cny', rate: 3500, vnd: 3500000 }] });
  assert.equal(run(s).cnyBal('q'), 1000);
  assert.equal(run({ ...s, payments: { b: pay('xe', 50000, { ship: 1 }) } }).cnyBal('q'), 1000);
});

test('NCC tính theo tệ đứng ra chở hàng cho NCC khác: cước tăng nợ tệ, trả cước thì nợ tệ về như cũ', () => {
  const s = S({ shipTo: 'q', ship: 700000 }); s.partners.q.obCny = 1000; s.partners.q.ob = 3500000;
  assert.deepEqual([run(s).cnyBal('q'), run(s).balance('q')], [1200, 4200000]);
  const tra = run({ ...s, payments: { b: pay('q', 700000, { ship: 1 }) } });
  assert.deepEqual([tra.cnyBal('q'), tra.balance('q')], [1000, 3500000]);
});
