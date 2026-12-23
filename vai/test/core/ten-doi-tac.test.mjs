// CR-016: so tên đối tác, trùng tên ở mọi nơi, xem công nợ của người được nối ở nơi khác.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const KHO = {
  settings: { branches: { list: [{ id: 'cn1', name: 'Chi nhánh thử' }] } },
  partners: {
    lan: { kind: 'customer', name: 'Chị Lan', same: 'g', ob: 2000000 },
    lan1: { kind: 'customer', name: 'Chị Lan CN1', same: 'g', br: 'cn1' },
    hung: { kind: 'customer', name: 'Anh Hùng' },
    xuong: { kind: 'supplier', name: 'Minh Phát' },
  },
  moves: { b1: { type: 'out', partner: 'lan1', total: 1400000, lines: [], at: 5, br: 'cn1' } },
  payments: { p1: { partner: 'lan1', dir: 'in', amount: 400000, method: 'cash', at: 6, br: 'cn1' } },
};

test('so tên: bỏ qua hoa thường, khoảng trắng, chấm, gạch; dấu tiếng Việt thì khác', () => {
  const { k } = loadCore();
  for (const s of ['chị lan', 'Chị  Lan', 'Chị Lan.', ' CHỊ-LAN ', 'Chị Lan'.normalize('NFD')]) assert.equal(k.nameKey(s), k.nameKey('Chị Lan'), s);
  for (const [a, b] of [['Anh Hùng', 'Anh Hưng'], ['Hùng', 'Hung'], ['Chị Lan', 'Chị Lan 2']]) assert.notEqual(k.nameKey(a), k.nameKey(b));
});

test('trùng tên: so mọi nơi, mọi loại, trừ chính mình; "Khách lẻ" không dùng được', () => {
  const { set, k } = loadCore(); set(KHO);
  assert.equal(k.nameClash('chị lan.', '').id, 'lan');
  assert.equal(k.nameClash('Chị Lan', 'lan'), null);
  assert.equal(k.nameClash('minh phát').id, 'xuong');
  assert.equal(k.nameClash('Anh Hưng'), null);
  assert.equal(k.nameClash('khach le').le, 1);
  assert.equal(k.freeName('Chị Lan'), 'Chị Lan 2');
});

test('người được nối: tính công nợ ở nơi kia, số của nơi đang làm không đổi', () => {
  const { set, k } = loadCore(); set(KHO);
  const truoc = [k.balance('lan'), k.realCap().total ?? JSON.stringify(k.realCap()), k.PA, k.MV, k.BR];
  assert.deepEqual([...k.linkedOf('lan')], ['lan1']);
  assert.equal(k.atPlace('cn1', () => k.balance('lan1')), 1000000);
  assert.deepEqual([k.balance('lan'), k.realCap().total ?? JSON.stringify(k.realCap()), k.PA, k.MV, k.BR], truoc);
  assert.equal(k.PA, truoc[2], 'trả lại đúng dữ liệu nơi đang làm');
  assert.throws(() => k.atPlace('cn1', () => { throw new Error('x'); })); assert.equal(k.BR, '');
});

test('nối hay bỏ nối không đổi công nợ, vốn, lãi lỗ ở cả hai nơi', () => {
  const so = partners => ['', 'cn1'].map(br => { const { set, k } = loadCore(); set({ ...structuredClone(KHO), partners, br }); return JSON.stringify([k.balance(br ? 'lan1' : 'lan'), k.realCap(), k.capInfo(), k.pnl(0, 1e15)]); });
  const roi = structuredClone(KHO.partners); delete roi.lan.same; delete roi.lan1.same;
  assert.deepEqual(so(KHO.partners), so(roi));
});

test('"Khách Lê" là tên người, không phải Khách lẻ', () => {
  const { set, k } = loadCore(); set(KHO);
  assert.equal(k.nameClash('Khách Lê'), null);
  for (const t of ['khách lẻ', 'Khach le', 'KHÁCH  LẺ']) assert.equal(k.nameClash(t).le, 1, t);
});
