// CR-026: tổng đã rút khỏi shop theo lý do. CR-029: mã nên nhập lại.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const D = (d, h = 9) => new Date(2026, 11, d, h).getTime();

test('drawSum: cộng các lần rút theo lý do, rút cũ không lý do vào "none"; bổ sung, đặt lại không tính; chi nhánh riêng', () => {
  const { set, k } = loadCore();
  set({ funds: {
    a: { acc: 'cash', kind: 'out', amount: -2000000, why: 'self', at: D(1) },
    b: { acc: 'bank', kind: 'out', amount: -5000000, why: 'profit', at: D(2) },
    c: { acc: 'cash', kind: 'out', amount: -1000000, why: 'self', at: D(3) },
    d: { acc: 'cash', kind: 'out', amount: -300000, at: D(4) },
    e: { acc: 'cash', kind: 'add', amount: 9000000, at: D(5) },
    f: { acc: 'cash', kind: 'set', amount: -400000, at: D(6) },
    g: { acc: 'cash', kind: 'out', amount: -700000, why: 'lend', at: D(7), br: 'b1' },
  } });
  const r = k.drawSum();
  assert.equal(r.tot, 8300000);
  assert.deepEqual({ ...r.by }, { self: 3000000, profit: 5000000, none: 300000 });
});

test('rút tiền không đổi lãi lỗ', () => {
  const { set, k } = loadCore();
  set({ funds: { a: { acc: 'cash', kind: 'open', amount: 10000000, at: D(1) } } }); const p0 = k.pnl(D(1, 0), D(28));
  set({ funds: { a: { acc: 'cash', kind: 'open', amount: 10000000, at: D(1) }, b: { acc: 'cash', kind: 'out', amount: -4000000, why: 'profit', at: D(2) } } });
  assert.deepEqual(JSON.stringify(k.pnl(D(1, 0), D(28))), JSON.stringify(p0));
});

const NOW = D(28, 12);
const ban = (id, day, fab, qty, type = 'out', more = {}) => [id, { type, no: id, partner: 'kh', total: 0, at: D(day), lines: [{ fab, color: 'Đen', qty, cuts: [] }], ...more }];
const kho = (left) => ({ r1: { fab: 'f1', color: 'Đen', len: 100, left, cost: 1, at: D(1) } });
const F = { fabrics: { f1: { code: 'K01', unit: 'm' }, f2: { code: 'K02', unit: 'm' } } };

test('restock: bán 30 m trong 30 ngày, còn 10 m thì nên nhập, gợi ý 20 m, còn đủ 10 ngày', () => {
  const { set, k } = loadCore();
  set({ ...F, rolls: kho(10), moves: Object.fromEntries([ban('b1', 5, 'f1', 18), ban('b2', 20, 'f1', 12)]) });
  assert.deepEqual({ ...k.restock(NOW).f1 }, { b30: 30, q: 10, days: 10, add: 20 });
});

test('restock: bán ít hơn 10, hoặc còn đủ quá 15 ngày, hoặc bán ngoài 30 ngày thì không nhắc; khách trả trừ vào số bán', () => {
  const { set, k } = loadCore();
  set({ ...F, rolls: kho(1), moves: Object.fromEntries([ban('b1', 20, 'f1', 9)]) }); assert.equal(k.restock(NOW).f1, undefined);
  set({ ...F, rolls: kho(20), moves: Object.fromEntries([ban('b1', 20, 'f1', 30)]) }); assert.equal(k.restock(NOW).f1, undefined);
  set({ ...F, rolls: kho(1), moves: Object.fromEntries([ban('b0', 3, 'f1', 0), ['old', { type: 'out', no: 'old', at: new Date(2026, 10, 20).getTime(), lines: [{ fab: 'f1', color: 'Đen', qty: 50 }] }]]) }); assert.equal(k.restock(NOW).f1, undefined);
  set({ ...F, rolls: kho(5), moves: Object.fromEntries([ban('b1', 10, 'f1', 15), ban('t1', 12, 'f1', 6, 'ret')]) }); assert.equal(k.restock(NOW).f1, undefined);
  set({ ...F, rolls: kho(5), moves: Object.fromEntries([ban('b1', 10, 'f1', 15), ban('t1', 12, 'f1', 2, 'ret')]) }); assert.deepEqual({ ...k.restock(NOW).f1 }, { b30: 13, q: 5, days: 11, add: 8 });
});

test('restock: thanh lý tính là bán; hết hàng hẳn vẫn nhắc', () => {
  const { set, k } = loadCore();
  set({ ...F, rolls: kho(0), moves: Object.fromEntries([ban('b1', 25, 'f1', 12, 'out', { liq: 1 })]) });
  assert.deepEqual({ ...k.restock(NOW).f1 }, { b30: 12, q: 0, days: 0, add: 12 });
});
