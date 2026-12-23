// CR-019: hàng đã giao, chờ chủ shop chốt: kho đã trừ nhưng vẫn là vốn của cửa hàng (docs/02 mục 14.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const lines = q => [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: q }] }];
const base = (left, deliv) => ({
  fabrics: { f1: { code: 'K01', colors: ['Đen'] } }, partners: { kh: { kind: 'customer', name: 'A' } }, settings: { branches: { list: [{ id: 'b1', name: 'CN' }] } },
  rolls: { c1: { fab: 'f1', color: 'Đen', n: 1, len: 20, left, cost: 50000 }, x1: { fab: 'f1', color: 'Đen', n: 1, len: 5, left: 5, cost: 1000, br: 'b1' } }, deliv,
});
const xem = t => { const { set, k } = loadCore(); set(t); const V = k.realCap(), P = k.pnlR(0, 9e15); return { k, ton: k.stockOf('f1').q, sv: V.sv, no: k.balance('kh'), dt: P.rev, cho: k.dueQ('f1', 'Đen'), gap: k.capGap().d }; };

test('đơn chờ giao, xin hủy: kho chưa trừ, có số đang chờ giao', () => {
  for (const st of ['wait', 'ask']) {
    const x = xem(base(20, { d: { partner: 'kh', st, lines: lines(8) } }));
    assert.deepEqual([x.ton, x.sv, x.no, x.dt, x.cho, x.k.sentVal()], [20, 1000000, 0, 0, 8, 0], st);
    assert.equal(x.k.dueQ('f1'), 8); assert.equal(x.k.dueQ('f1', 'Đỏ'), 0);
  }
});

test('đơn chờ xác nhận: kho trừ theo số thật, vốn hàng và chênh vốn không đổi, chưa có doanh thu hay nợ', () => {
  const truoc = xem(base(20, { d: { partner: 'kh', st: 'wait', lines: lines(10) } }));
  const x = xem(base(12, { d: { partner: 'kh', st: 'sent', lines: lines(10), real: lines(8) } }));
  assert.deepEqual([x.ton, x.sv, x.no, x.dt, x.cho, x.k.sentVal()], [12, 1000000, 0, 0, 0, 400000]);
  assert.equal(x.gap, truoc.gap);
});

test('đơn xong, đã hủy thì không tính; mỗi nơi tính đơn của mình, tổng mọi nơi khớp', () => {
  for (const st of ['done', 'cancel']) assert.equal(xem(base(12, { d: { partner: 'kh', st, lines: lines(8), real: lines(8) } })).sv, 600000, st);
  const { set, k } = loadCore();
  const t = base(12, { d: { partner: 'kh', st: 'sent', lines: lines(8), real: lines(8) }, e: { br: 'b1', dest: '', st: 'sent', lines: [], real: [{ fab: 'f1', color: 'Đen', cuts: [{ roll: 'x1', qty: 2 }] }] } });
  set({ ...t, br: 'b1' });
  assert.equal(k.sentVal(), 2000); assert.equal(k.realCap().sv, 7000);
  const R = k.repPlaces(0, 9e15);
  assert.deepEqual([R.L[0].sv, R.L[1].sv, R.T.sv], [1000000, 7000, 1007000]);
});

test('đang mở chốt đơn đã giao: kho hiện như trước khi đơn đó trừ, vốn không tính hai lần', () => {
  const { set, k } = loadCore();
  set({ ...base(12, { d: { partner: 'kh', st: 'sent', lines: lines(8), real: lines(8) } }), closing: 'd' });
  assert.deepEqual([k.stockOf('f1').q, k.realCap().sv, k.sentVal()], [20, 1000000, 0]);
});
