// CR-018: thu khác (cat 'inc', lưu số âm) và chi đầu tư (cat 'inv'), docs/02 mục 9.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const D0 = new Date(2026, 11, 18).getTime(), T = D0 + 36e5 * 9; // 18/12/2026 giờ VN (core.mjs đặt TZ)
const sach = o => JSON.parse(JSON.stringify(o));
const mo = s => { const c = loadCore(); c.set(s); return c.k; };
const ban = {
  fabrics: { f: { code: 'K', unit: 'm' } },
  moves: { b: { type: 'out', no: 'B1', partner: '', sub: 1000000, disc: 0, total: 1000000, cost: 600000, at: T, lines: [{ fab: 'f', color: '', qty: 10, price: 100000, cost: 600000, cuts: [] }] } },
  payments: { p: { partner: '', move: 'b', dir: 'in', amount: 1000000, method: 'cash', at: T } },
};
const chi = (cat, amount, o = {}) => ({ cat, amount, method: 'cash', partner: '', at: T, ...o });
const ex = { a: chi('util', 100000), b: chi('inc', -50000), c: chi('inv', 2000000) };

test('lãi lỗ: thu khác cộng vào lợi nhuận, chi đầu tư không trừ, cả hai không nằm trong chi phí', () => {
  const k = mo({ ...ban, expenses: ex });
  for (const P of [k.pnl(0, Infinity), k.pnlR(0, Infinity)].map(sach)) {
    assert.deepEqual([P.exT, P.oi, P.inv, P.np], [100000, 50000, 2000000, 350000]);
    assert.deepEqual(P.ex, { util: 100000 });
    assert.equal(P.rev, 1000000); // thu khác không phải doanh thu vải
  }
});

test('quỹ và vốn thực tế: thu khác cộng, chi đầu tư trừ đúng số đã chi', () => {
  const k = mo({ ...ban, expenses: ex });
  assert.equal(k.fundBal().cash, 1000000 - 100000 + 50000 - 2000000);
  assert.equal(k.realCap().net, -1050000);
  assert.equal(mo({ ...ban, expenses: { b: chi('inc', -50000, { method: 'transfer' }) } }).fundBal().bank, 50000);
});

test('chi đầu tư ghi nợ: quỹ chỉ trừ khi trả, chi phí không đổi', () => {
  const partners = { m: { kind: 'service', name: 'Bên bán máy', at: 1 } };
  const no = { ...ban, partners, expenses: { c: chi('inv', 2000000, { partner: 'm' }) } };
  let k = mo(no);
  assert.deepEqual([k.fundBal().cash, k.balance('m'), k.pnl(0, Infinity).exT, k.pnl(0, Infinity).np], [1000000, 2000000, 0, 400000]);
  k = mo({ ...no, payments: { ...ban.payments, t: { partner: 'm', dir: 'out', amount: 2000000, method: 'cash', exp: 'c', at: T } } });
  assert.deepEqual([k.fundBal().cash, k.balance('m'), k.pnl(0, Infinity).exT], [-1000000, 0, 0]);
  const S = sach(k.cashFlow(0, Infinity));
  assert.deepEqual([S.inv, S.exPaid], [2000000, 0]);
  const N = sach(k.daySum(D0)); // chốt sổ cũng xếp vào Chi đầu tư
  assert.deepEqual([N.ivC, N.outC, N.netC], [2000000, 0, -1000000]);
});

test('dòng tiền trong kỳ tách thu khác, chi đầu tư khỏi chi phí đã trả', () => {
  const S = sach(mo({ ...ban, expenses: ex }).cashFlow(0, Infinity));
  assert.deepEqual([S.cin, S.exPaid, S.oi, S.inv], [1000000, 100000, 50000, 2000000]);
});

test('chốt sổ: thu khác ở phần thu, chi đầu tư ở phần chi, tiền mặt phải có khớp quỹ', () => {
  const k = mo({ ...ban, expenses: { ...ex, d: chi('inc', -30000, { method: 'transfer' }) } }), S = sach(k.daySum(D0));
  assert.deepEqual([S.inC, S.oiC, S.oiT, S.exC, S.ivC, S.netC, S.netT], [1000000, 50000, 30000, 100000, 2000000, -1050000, 30000]);
  assert.equal(S.netC, k.fundBal().cash);
  const r = S.rows.map(x => [x[1], x[4]]);
  assert.ok(r.some(([t, v]) => t === 'Thu khác' && v === 50000));
  assert.ok(r.some(([t, v]) => t === 'Chi đầu tư' && v === -2000000));
  assert.ok(r.some(([t, v]) => t === 'Chi phí' && v === -100000));
});

test('báo cáo mọi nơi: thu khác của từng nơi cộng bằng dòng tổng', () => {
  const k = mo({ ...ban, settings: { branches: { list: [{ id: 'b1', name: 'CN' }] } }, expenses: { ...ex, d: chi('inc', -70000, { br: 'b1' }), e: chi('inv', 500000, { br: 'b1' }) } });
  const S = sach(k.repPlaces(0, Infinity)), P = sach(k.sumPlaces(() => k.pnlR(0, Infinity)));
  assert.deepEqual(S.L.map(x => x.np), [350000, 70000]);
  assert.deepEqual([S.T.np, P.np, P.oi, P.inv], [420000, 420000, 120000, 2500000]);
});

test('khách bỏ cọc (số âm, loại khác) vẫn tính như cũ', () => {
  const P = mo({ expenses: { h: chi('other', -200000, { hold: 'h1' }) } }).pnl(0, Infinity);
  assert.deepEqual([P.exT, P.oi, P.np], [-200000, 0, 200000]);
});
