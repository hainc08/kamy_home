// Unit test công thức nghiệp vụ, chạy trong Node (không trình duyệt) qua loadCore().
// Dữ liệu tay nhỏ, số tính sẵn; mọi mốc trong ngày 18/12/2026 giờ Việt Nam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const D = Date.UTC(2026, 11, 17, 17); // 0 giờ 18/12/2026 giờ VN
const H = 36e5;
const S = {
  fabrics: { fa: { code: 'A01', unit: 'm', colors: ['Đen', 'Trắng', 'Đỏ'], cost: 40000 } },
  rolls: {
    r1: { fab: 'fa', color: 'Đen', len: 50, left: 50, cost: 40000 },
    r2: { fab: 'fa', color: 'Đen', len: 30, left: 10, cost: 40000 },
    r3: { fab: 'fa', color: 'Đen', len: 20, left: 0, cost: 40000 },
    b1: { fab: 'fa', color: 'Trắng', bulk: 1, left: 25, cost: 42000 },
  },
  partners: {
    kh: { kind: 'customer', ob: 100000 },
    ncc: { kind: 'supplier' },
    xe: { kind: 'service' },
    q: { kind: 'supplier', cur: 'cny', rate: '3500' },
  },
  moves: {
    m1: { type: 'out', partner: 'kh', sub: 520000, disc: 20000, total: 500000, lines: [{ fab: 'fa', color: 'Đen', qty: 10, price: 52000, cost: 400000 }], at: D + 10 * H },
    m2: { type: 'ret', partner: 'kh', total: 50000, lines: [{ fab: 'fa', color: 'Đen', qty: 1, cost: 40000 }], at: D + 11 * H },
    m3: { type: 'in', partner: 'ncc', total: 1000000, shipTo: 'xe', ship: 100000, at: D + 8 * H },
    m4: { type: 'in', partner: 'q', total: 3500000, buy: [{ cur: 'cny', rate: 3500, vnd: 3500000 }], at: D + 9 * H },
  },
  payments: {
    p1: { partner: 'kh', dir: 'in', amount: 200000, method: 'cash', move: 'm1', at: D + 12 * H },
    p2: { partner: 'ncc', dir: 'out', amount: 300000, method: 'transfer', at: D + 13 * H },
    p3: { partner: 'q', dir: 'out', amount: 700000, method: 'cash', at: D + 14 * H },
  },
  expenses: {
    e1: { partner: 'xe', amount: 50000, cat: 'ship', at: D + 15 * H },
    e2: { amount: 30000, cat: 'util', method: 'cash', at: D + 16 * H },
  },
  funds: { f1: { acc: 'cash', amount: 1000000, kind: 'set', note: 'Số dư ban đầu', at: D + 1 * H } },
};

const app = (s = S) => { const c = loadCore(); c.set(structuredClone(s)); return c.k; };
const pick = (o, keys) => Object.fromEntries(keys.map(x => [x, o[x]]));
const like = (got, want) => assert.deepEqual(pick(got, Object.keys(want)), want);

test('tồn theo mẫu', () => {
  const s = app().stockOf('fa');
  like(s, { n: 2, q: 85, bq: 25, v: 3450000, ln: 0 });
  like(s.by['Đen'], { n: 2, q: 60 });
  like(s.by['Trắng'], { n: 0, q: 25, bq: 25 });
  like(s.by['Đỏ'], { n: 0, q: 0 });
});

test('công nợ khách', () => assert.equal(app().balance('kh'), 350000));
test('công nợ NCC trừ cước', () => assert.equal(app().balance('ncc'), 600000));
test('công nợ dịch vụ: chi phí + cước', () => assert.equal(app().balance('xe'), 150000));

test('NCC tính theo tệ', () => {
  const k = app();
  assert.equal(k.cnyBal('q'), 800);
  assert.equal(k.balance('q'), 2800000);
  assert.equal(k.cnyBal('kh'), null);
});

test('lãi lỗ', () => {
  like(app().pnl(D, D + 864e5), { sales: 520000, disc: 20000, retv: 50000, rev: 450000, cogs: 360000, gp: 90000, exT: 80000, np: 10000, nOut: 1, buy: 4500000 });
});

test('tồn quỹ', () => like(app().fundBal(), { cash: 470000, bank: -300000, on: true }));

test('chốt ngày', () => {
  const k = app();
  const d = k.daySum(D);
  like(d, { nOut: 1, out: 500000, ret: 50000, nIn: 2, inv: 4500000, debt: 300000 });
  assert.deepEqual({ ...d.q }, { m: 10 });
  assert.equal(k.daySum(D + 864e5).nOut, 0);
  assert.equal(k.dkey(D), '20261218');
});

test('lương', () => {
  const k = app();
  assert.equal(k.stNet({ sal: 6000000, off: '2' }, 30), 5600000);
  assert.equal(k.stNet({ sal: 6000000, off: '1,5' }, 30), 5700000);
  assert.equal(k.stNet({ sal: 6000000, off: '2' }, 0), 6000000);
  assert.equal(k.stNet({ sal: 6000000, off: '40' }, 30), 0);
});

test('cửa hàng rỗng', () => {
  const k = app({});
  like(k.fundBal(), { cash: 0, bank: 0, on: false });
  assert.equal(k.pnl(0, 1e15).np, 0);
  assert.equal(k.balance('khong-co'), 0);
});
