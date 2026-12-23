// CR-013: tồn quỹ chạy từ phiếu đầu tiên, mốc riêng cho tiền mặt và tài khoản (docs/02 mục 6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const T = h => Date.UTC(2026, 11, 18, h);
const pay = (h, amount, o = {}) => ({ partner: '', dir: 'in', amount, method: 'cash', at: T(h), ...o });
const ck = { method: 'transfer' };
const quy = s => { const c = loadCore(); c.set(s); const { cash, bank } = c.k.fundBal(); return [cash, bank]; };

test('chưa nhập số dư đầu: quỹ cộng trừ từ phiếu đầu tiên', () => {
  const c = loadCore();
  c.set({
    payments: { a: pay(1, 600000), b: pay(2, 200000, ck), c: pay(3, 150000, { dir: 'out' }), d: pay(4, 99000, { method: 'none' }) },
    expenses: { e: { amount: 50000, cat: 'util', method: 'cash', at: T(5) }, g: { amount: 70000, cat: 'ship', partner: 'xe', at: T(5) } },
  });
  const f = c.k.fundBal();
  assert.deepEqual([f.cash, f.bank, f.on], [400000, 200000, false]);
  assert.deepEqual({ ...f.t0 }, { cash: null, bank: null });
  assert.equal(c.k.realCap().gross, 600000); // vốn thực tế có tiền đã thu
});

test('chi nhiều hơn thu: quỹ âm', () => assert.deepEqual(quy({ payments: { a: pay(1, 300000, { dir: 'out' }) } }), [-300000, 0]));

test('đặt số tiền thật: lấy đúng số đó, không cộng lại phiếu cũ, rồi cộng tiếp', () => {
  const funds = { f: { acc: 'cash', kind: 'set', amount: 400000, to: 1000000, note: 'Số dư ban đầu', at: T(2) } };
  const payments = { a: pay(1, 600000) };
  assert.deepEqual(quy({ funds, payments }), [1000000, 0]);
  assert.deepEqual(quy({ funds, payments: { ...payments, b: pay(3, 600000) } }), [1600000, 0]);
});

test('nhập số dư tiền mặt không làm mất chuyển khoản trước đó', () => {
  const funds = { f: { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, at: T(2) } };
  assert.deepEqual(quy({ funds, payments: { a: pay(1, 200000, ck), b: pay(1, 600000) } }), [1000000, 200000]);
});

test('bổ sung, rút khi chưa nhập số dư đầu: cộng trừ thêm, không tạo mốc', () => {
  const funds = { f: { acc: 'cash', kind: 'add', amount: 500000, at: T(2) }, g: { acc: 'cash', kind: 'out', amount: -100000, at: T(3) } };
  assert.deepEqual(quy({ funds, payments: { a: pay(1, 600000) } }), [1000000, 0]);
});

test('dữ liệu cũ: đặt lại tài khoản sau khi tiền mặt đã có mốc, bản ghi chỉ lưu phần chênh', () => {
  const funds = {
    f: { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, at: T(1) },
    g: { acc: 'bank', kind: 'set', amount: 300000, to: 500000, at: T(3) },
  };
  assert.deepEqual(quy({ funds, payments: { a: pay(2, 200000, ck), b: pay(4, 50000, ck) } }), [1000000, 550000]);
});

test('đặt lại lần sau: cộng phần chênh', () => {
  const funds = {
    f: { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, at: T(1) },
    g: { acc: 'cash', kind: 'set', amount: -100000, to: 1100000, at: T(3) },
  };
  assert.deepEqual(quy({ funds, payments: { a: pay(2, 200000) } }), [1100000, 0]);
});

test('tiền dư kỳ trước: mốc là ngày chốt, gồm dữ liệu cũ không có cờ moc', () => {
  for (const moc of [{}, { moc: 1 }]) {
    const funds = { f: { acc: 'cash', kind: 'open', open: 1, amount: 5000000, to: 5000000, at: T(2), ...moc } };
    assert.deepEqual(quy({ funds, payments: { a: pay(1, 100000), b: pay(3, 600000) } }), [5600000, 0]);
  }
});

test('tiền dư kỳ trước nhập bổ sung về sau chỉ cộng thêm, không mất tiền đã thu', () => {
  const funds = {
    f: { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, at: T(1) },
    g: { acc: 'bank', kind: 'open', open: 1, amount: 5000000, to: 5000000, at: T(4) },
    h: { acc: 'cash', kind: 'open', open: 1, amount: 200000, to: 1200000, at: T(4) },
  };
  assert.deepEqual(quy({ funds, payments: { a: pay(2, 300000, ck), b: pay(3, 50000) } }), [1250000, 5300000]);
});

test('chi nhánh chưa nhập quỹ vẫn có tiền ngay, cửa hàng chính không đổi', () => {
  const s = { settings: { branches: { list: [{ id: 'b1', name: 'CN' }] } }, payments: { a: pay(1, 600000, { br: 'b1' }) } };
  assert.deepEqual(quy({ ...s, br: 'b1' }), [600000, 0]);
  assert.deepEqual(quy(s), [0, 0]);
});

test('các dòng quỹ cộng lại đúng bằng tồn quỹ', () => {
  const c = loadCore();
  c.set({
    funds: { z: { acc: 'cash', kind: 'add', amount: 7000, at: T(0) }, f: { acc: 'cash', kind: 'set', amount: 1, to: 1000000, at: T(2) } },
    payments: { a: pay(1, 600000), b: pay(3, 250000), c: pay(3, 90000, ck) }, expenses: { e: { amount: 50000, at: T(4) } },
  });
  const L = c.k.fundLines(), sum = acc => L.filter(x => x.acc === acc && x.on).reduce((a, x) => a + x.v, 0);
  assert.deepEqual([sum('cash'), sum('bank')], [1200000, 90000]);
  assert.equal(L.filter(x => !x.on).length, 2); // bổ sung và phiếu trước mốc
});
