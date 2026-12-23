// CR-022: vốn trừ tiền khách trả trước, tiền đầu ngày cộng ngày quên chốt, hiện số lượng, giá vải khi trả NCC, giá nhớ của phiếu sửa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const D = (d, h = 0) => new Date(2026, 11, d, h).getTime();
const pay = (at, amount, o = {}) => ({ partner: 'kh', dir: 'in', amount, method: 'cash', at, ...o });

test('vốn thực tế: nhận cọc, tiền trả trước của khách không làm vốn tăng', () => {
  const { set, k } = loadCore();
  const t = { partners: { kh: { kind: 'customer', name: 'A' }, no: { kind: 'customer', name: 'B', ob: 300000 } }, payments: {} };
  set(t); const dau = k.realCap(); assert.deepEqual([dau.net, dau.cp], [300000, 0]);
  set({ ...t, payments: { c: pay(D(1), 9000000, { hold: 'h1' }) } }); const V = k.realCap();
  assert.deepEqual([V.cash, V.kd, V.cp, V.gross, V.net], [9000000, 300000, 9000000, 9300000, 300000]);
});

test('số lượng hiện không có dấu chấm hàng nghìn, gõ lại đọc ra đúng số đó', () => {
  const { k } = loadCore();
  for (const [n, s] of [[1250, '1250'], [1.25, '1,25'], [12500.5, '12500,5'], [-1250, '-1250'], [0, '0']]) { assert.equal(k.qf(n), s); assert.equal(k.dec(s), n); }
  for (const [s, n] of [['1.250', 1.25], ['1,250', 1.25], ['1250', 1250]]) assert.equal(k.dec(s), n, s);
  assert.equal(k.money(1250000), '1.250.000 đ');
});

test('tiền mặt đầu ngày: cộng thu chi từ lần chốt trước, kể cả ngày quên chốt và sau giờ chốt', () => {
  const { set, k } = loadCore();
  set({ partners: { kh: { kind: 'customer', name: 'A' } }, payments: {
    a: pay(D(10, 10), 700000), b: pay(D(10, 20), 100000), c: pay(D(11, 9), 500000), d: pay(D(11, 9), 5e6, { method: 'transfer' }), e: pay(D(12, 9), 40000) },
    expenses: { x: { cat: 'other', amount: 200000, method: 'cash', at: D(11, 15) } }, funds: { q: { acc: 'cash', kind: 'out', amount: -50000, at: D(11, 16) } } });
  const mo = (at, a) => { const r = k.tillOpen({ counted: 2000000, at }, '20261210', a); return [r.counted, r.more, r.open]; };
  assert.deepEqual(mo(D(10, 18), D(12)), [2000000, 350000, 2350000]);  // 100k sau giờ chốt + ngày 11: 500k − 200k − 50k
  assert.deepEqual(mo(D(10, 18), D(11)), [2000000, 100000, 2100000]);
  assert.deepEqual(mo(D(11, 8), D(11)), [2000000, 0, 2000000]);        // chốt trễ sang hôm sau: tính từ hết ngày đã chốt
  assert.deepEqual(mo(D(11, 10), D(12)), [2000000, 250000, 2250000]);
  assert.deepEqual([k.tillOpen(null, '', D(12)).open, k.tillOpen(null, '', D(12)).more], [0, 0]);
});

test('giá vải của cây trên phiếu nhập, không gồm cước', () => {
  const { set, k } = loadCore();
  const line = (fab, q, cost, rolls) => ({ fab, color: '', qty: q, price: cost, cost, rolls });
  set({ fabrics: { f1: { code: 'K01', unit: 'm' }, f2: { code: 'K02', unit: 'm' } },
    rolls: { r1: { fab: 'f1', src: 'n1', left: 50, len: 50, cost: 43500 }, r2: { fab: 'f2', src: 'n1', left: 10, len: 10, cost: 90000 }, r3: { fab: 'f1', src: 'dk', left: 5, len: 5, cost: 41000 } },
    moves: { n1: { type: 'in', partner: 'ncc', total: 5250000, at: 1, lines: [line('f1', 60, 43500, ['r1']), line('f1', 40, 43500, ['rx']), line('f2', 10, 90000, ['r2'])], buy: [{ code: 'k-01', cur: 'vnd', vnd: 4000000, ship: 350000 }, { code: 'K02', cur: 'vnd', vnd: 900000, ship: 0 }] }, dk: { type: 'open', at: 1, lines: [] } } });
  assert.deepEqual(['r1', 'r2', 'r3'].map(i => k.fabPrice({ ...k.RL[i], id: i })), [40000, 90000, 41000]);
});

test('giá nhớ theo khách: phiếu sửa giữ ngày cũ vẫn là giá mới nhất', () => {
  const { set, k } = loadCore();
  const ban = (at, price, o = {}) => ({ type: 'out', partner: 'kh', at, lines: [{ fab: 'f1', color: 'Đen', qty: 1, price }], ...o });
  set({ fabrics: { f1: { code: 'K01' } }, partners: { kh: { kind: 'customer', name: 'A' } }, moves: { a: ban(D(1), 70000, { edAt: D(9) }), b: ban(D(5), 60000) } }); k.BP = 'kh';
  assert.equal(k.lastSale('f1', 'Đen').price, 70000);
});
