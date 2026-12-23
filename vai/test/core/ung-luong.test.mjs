// CR-036: ứng lương trừ vào lương cuối tháng (docs/02 mục 10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const J = (x) => JSON.parse(JSON.stringify(x));
const ung = (name, amount, at) => ({ cat: 'salary', adv: name, amount, method: 'cash', partner: '', at });
const luong = (at, list, amount = 0) => ({ cat: 'salary', amount, method: 'cash', partner: '', at, staff: { days: 30, list } });
const nap = (expenses) => { const { set, k } = loadCore(); set({ expenses }); return k; };

test('tiền ứng chưa trừ gộp theo tên, không phân biệt hoa thường; người khác không lẫn', () => {
  const k = nap({ u1: ung('Hoa', 500000, 10), u2: ung('hoa', 200000, 20), u3: ung('Lan', 100000, 30) });
  const d = J(k.stDue('Hoa'));
  assert.deepEqual([d.adv, d.advs, d.owe], [700000, ['u1', 'u2'], 0]);
  assert.equal(k.stDue('Mai').adv, 0);
  assert.equal(k.stDue('').adv, 0);
});

test('còn lại = lương − ngày nghỉ − ứng − âm tháng trước, âm được; số tiền trả chỉ cộng người dương', () => {
  const k = nap({}), hoa = { sal: 6000000, off: 1, adv: 700000 }, lan = { sal: 1000000, adv: 1500000 };
  assert.equal(k.stRest(hoa, 30), 5100000);
  assert.equal(k.stRest(lan, 30), -500000);
  assert.equal(k.stRest({ ...hoa, owe: 100000 }, 30), 5000000);
  assert.equal(k.stPay([hoa, lan], 30), 5100000);
  assert.equal(k.stRest({ sal: 6000000 }, 30), k.stNet({ sal: 6000000 }, 30), 'không ứng thì như cũ');
});

test('ứng đã nằm trong khoản lương thì không trừ lại; phần âm chuyển sang lần sau đúng một lần; xóa khoản lương thì trở lại', () => {
  const A = luong(50, [{ name: 'Hoa', sal: 1000000, off: 0, adv: 1500000, advs: ['u1'], net: -500000 }]);
  const u1 = ung('Hoa', 1500000, 10), u2 = ung('Hoa', 300000, 60);
  let d = J(nap({ u1, u2, A }).stDue('Hoa'));
  assert.deepEqual(d, { adv: 300000, advs: ['u2'], owe: 500000, oweOf: ['A'] });
  const B = luong(80, [{ name: 'Hoa', sal: 1000000, off: 0, adv: 300000, advs: ['u2'], owe: 500000, oweOf: ['A'], net: 200000 }]);
  d = J(nap({ u1, u2, A, B }).stDue('Hoa'));
  assert.deepEqual(d, { adv: 0, advs: [], owe: 0, oweOf: [] });
  assert.equal(J(nap({ u1, u2 }).stDue('Hoa')).adv, 1800000);
});

test('khoản đã được lần lương khác dùng thì khóa; khoản tự do thì không', () => {
  const A = luong(50, [{ name: 'Hoa', sal: 1, adv: 9, advs: ['u1'], net: -8 }]), B = luong(80, [{ name: 'Hoa', sal: 100, owe: 8, oweOf: ['A'], net: 92 }]);
  const k = nap({ u1: ung('Hoa', 9, 10), u2: ung('Hoa', 5, 90), A, B });
  assert.deepEqual(['u1', 'u2', 'A', 'B'].map((id) => !!k.stUsed(id)), [true, false, true, false]);
});

test('ứng rồi trả lương: tổng chi lương và quỹ đúng bằng lương phải trả', () => {
  const t = Date.UTC(2026, 11, 5), k = nap({ u1: ung('Hoa', 700000, t), A: luong(t + 1e9, [{ name: 'Hoa', sal: 6000000, off: 0, adv: 700000, advs: ['u1'], net: 5300000 }], 5300000) });
  assert.equal(k.fundBal().cash, -6000000);
});
