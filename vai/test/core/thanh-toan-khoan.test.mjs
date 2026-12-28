// CR-079: khoản chi ghi chưa trả; quỹ, chốt sổ, thu chi tính theo ngày trả, lãi lỗ theo ngày của khoản chi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const T11 = new Date(2026, 10, 20, 12).getTime(), T12 = new Date(2026, 11, 5, 12).getTime(), d0 = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const M = (y, m) => [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()];
const mo = o => { const { set, k } = loadCore(); set({ expenses: { e: { cat: 'rent', amount: 5e6, method: 'cash', at: T11, partner: '', ...o } } }); return k; };

test('chưa trả: đã là chi phí của tháng, quỹ chưa trừ, nằm trong nợ chi phí', async () => {
  const f = await mo({ paid: false });
  assert.equal(f.pnl(...M(2026, 11)).exT, 5e6);
  assert.equal(f.fundBal().cash, 0);
  assert.deepEqual([f.debtSum().xd, f.realCap().xd, f.realCap().net], [5e6, 5e6, -5e6]);
  assert.equal(f.daySum(d0(T11)).exC, 0);
  assert.equal(f.cashFlow(...M(2026, 11)).exPaid, 0);
});
test('trả sang tháng sau: lãi lỗ vẫn ở tháng 11, tiền ra ở ngày trả', async () => {
  const f = await mo({ paid: true, paidAt: T12, method: 'transfer' });
  assert.deepEqual([f.pnl(...M(2026, 11)).exT, f.pnl(...M(2026, 12)).exT], [5e6, 0]);
  assert.deepEqual([f.fundBal().bank, f.debtSum().xd, f.realCap().net], [-5e6, 0, -5e6]);
  assert.deepEqual([f.daySum(d0(T11)).exT, f.daySum(d0(T12)).exT], [0, 5e6]);
  assert.deepEqual([f.cashFlow(...M(2026, 11)).exPaid, f.cashFlow(...M(2026, 12)).exPaid], [0, 5e6]);
  assert.equal(f.fundLines()[0].at, T12);
});
test('khoản cũ không có ngày trả: như trước', async () => {
  const f = await mo({});
  assert.deepEqual([f.fundBal().cash, f.daySum(d0(T11)).exC, f.debtSum().xd], [-5e6, 5e6, 0]);
});
test('khoản ứng đã trừ ở bảng lương mới thì tính là đã dùng', async () => {
  const { set, k } = loadCore(); set({ expenses: { u: { cat: 'salary', adv: 'Lan', amount: 1, at: 1 }, s: { cat: 'salary', amount: 0, at: 2, staff: { days: 30, list: [{ name: 'Lan', net: -5 }] } }, t: { cat: 'salary', eid: 'a', salm: '2026-12', amount: 1, at: 3, advs: { u: 1, 's#0-': 5 } } } });
  assert.deepEqual([k.stUsed('u')?.id, k.stUsed('s')?.id, k.stUsed('t')], ['t', 't', undefined]);
});
