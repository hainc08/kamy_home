// CR-023: vốn thực tế cộng tiền shop trả trước NCC, đơn vị chi phí; rà soát dữ liệu (audit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const D = (d, h = 9) => new Date(2026, 11, d, h).getTime();

test('vốn thực tế: trả trước NCC rồi hàng về, vốn không đổi ở cả hai bước', () => {
  const { set, k } = loadCore();
  const P = { ncc: { kind: 'supplier', name: 'NCC A' }, xe: { kind: 'service', role: 'ship', name: 'Xe B' } };
  const F = { fabrics: { f1: { code: 'K01', unit: 'm' } } };
  const tien = { q: { acc: 'cash', kind: 'in', amount: 20000000, at: D(1) } };
  set({ ...F, partners: P, funds: tien }); const dau = k.realCap();
  set({ ...F, partners: P, funds: tien, payments: { t: { partner: 'ncc', dir: 'out', amount: 10000000, method: 'cash', at: D(2) }, x: { partner: 'xe', dir: 'out', amount: 500000, method: 'cash', at: D(2) } } });
  const tra = k.realCap();
  assert.deepEqual([tra.cash, tra.ap, tra.sd, tra.net], [9500000, 10500000, 0, dau.net]);
  set({ ...F, partners: P, funds: tien,
    payments: { t: { partner: 'ncc', dir: 'out', amount: 10000000, method: 'cash', at: D(2) } },
    moves: { n: { type: 'in', no: 'N1', partner: 'ncc', total: 10000000, at: D(3), lines: [{ fab: 'f1', color: '', qty: 100, price: 100000, cost: 100000, rolls: ['r1'] }] } },
    rolls: { r1: { fab: 'f1', color: '', len: 100, left: 100, cost: 100000, src: 'n', at: D(3) } } });
  const ve = k.realCap();
  assert.deepEqual([ve.sv, ve.ap, ve.sd, ve.net], [10000000, 0, 0, dau.net]);
});

/* Bộ dữ liệu đúng: nhập 2 cây, bán nguyên 1 cây và cắt 10 m cây kia, thu tiền, phí xe, giữ hàng đã lấy. */
const SACH = () => ({
  fabrics: { f1: { code: 'K01', unit: 'm' } },
  partners: { kh: { kind: 'customer', name: 'Khách' }, ncc: { kind: 'supplier', name: 'NCC' }, xe: { kind: 'service', name: 'Xe' } },
  rolls: { r1: { fab: 'f1', color: 'Đen', len: 50, left: 0, cost: 40000, src: 'n1', at: D(1) }, r2: { fab: 'f1', color: 'Đen', len: 50, left: 40, cost: 40000, src: 'n1', at: D(1) },
    b1: { fab: 'f1', color: 'Đen', len: 300, left: 300, cost: 40000, bulk: 1, at: D(1) } },
  moves: {
    n1: { type: 'in', no: 'N1', partner: 'ncc', total: 4000000, at: D(1), lines: [{ fab: 'f1', color: 'Đen', qty: 100, price: 40000, cost: 40000, rolls: ['r1', 'r2'] }] },
    b1: { type: 'out', no: 'B1', partner: 'kh', sub: 3600000, disc: 100000, total: 3500000, at: D(2), lines: [
      { fab: 'f1', color: 'Đen', qty: 50, price: 60000, amt: 3000000, cost: 2000000, whole: 1, cuts: [{ roll: 'r1', qty: 50, cost: 40000, whole: 1 }] },
      { fab: 'f1', color: 'Đen', qty: 10, price: 60000, amt: 600000, cost: 400000, whole: 0, cuts: [{ roll: 'r2', qty: 10, cost: 40000 }] }] },
  },
  payments: { y1: { partner: 'kh', dir: 'in', amount: 1000000, method: 'cash', move: 'b1', at: D(2) }, y2: { partner: 'ncc', dir: 'out', amount: 500000, method: 'cash', at: D(2) } },
  expenses: { e1: { cat: 'ship', amount: 50000, method: 'cash', partner: 'xe', move: 'b1', at: D(2) } },
  holds: { h1: { partner: 'kh', status: 'done', move: 'b1', lines: [], at: D(1) } },
});
const kinds = (k) => [...k.audit().map(x => x.k + ':' + x.id)].sort();

test('rà soát: dữ liệu đúng thì không báo gì', () => {
  const { set, k } = loadCore(); set(SACH()); assert.equal(k.audit().length, 0, JSON.stringify(k.audit()));
});

test('rà soát: báo phiếu trỏ tới cây, phiếu, khách không còn; cây lệch số; tổng tiền sai; giữ hàng mồ côi', () => {
  const { set, k } = loadCore(); const s = SACH();
  s.moves.b1.lines[1].cuts[0].roll = 'mat';                     // phiếu bán trỏ tới cây không còn
  s.moves.n1.lines[0].rolls.push('khong');                      // phiếu nhập thiếu cây
  s.rolls.r1.left = 50;                                          // bán nguyên cây mà cây vẫn đủ mét
  s.rolls.r3 = { fab: 'f1', color: 'Đen', len: 50, left: -2, cost: 1, src: 'n1', at: D(1) };   // số còn âm
  s.rolls.r4 = { fab: 'f1', color: 'Đen', len: 50, left: 60, cost: 1, src: 'n1', at: D(1) };   // còn nhiều hơn lúc vào kho
  s.payments.y3 = { partner: 'kh', dir: 'in', amount: 1, method: 'cash', move: 'mo-coi', at: D(3) };
  s.expenses.e2 = { cat: 'ship', amount: 1, method: 'cash', move: 'mo-coi', at: D(3) };
  s.moves.b2 = { type: 'out', no: 'B2', partner: 'ai-do', sub: 100, disc: 0, total: 999, at: D(3), lines: [{ fab: 'f1', color: 'Đen', qty: 1, price: 100, amt: 100, cost: 1, cuts: [{ roll: 'r2', qty: 1, cost: 1 }] }] };
  s.holds.h2 = { partner: 'kh', status: 'done', move: 'khong-co', lines: [], at: D(1) };
  set(s);
  assert.deepEqual(kinds(k), ['cut-miss:b1', 'exp-orphan:e2', 'hold-orphan:h2', 'in-miss:n1', 'left-neg:r3', 'left-over:r4', 'partner-miss:b2', 'pay-orphan:y3', 'total:b2', 'whole-left:r1'].sort());
  for (const x of k.audit()) assert.ok(x.msg && x.c, x.k);
});

test('rà soát: cây sửa tồn bằng phiếu kiểm kho được còn nhiều hơn lúc vào kho; tồn kỳ trước không xét', () => {
  const { set, k } = loadCore(); const s = SACH();
  s.rolls.r2.left = 55; s.rolls.b1.left = 900;
  s.moves.a1 = { type: 'adj', no: 'KK1', partner: '', total: 0, at: D(3), lines: [{ fab: 'f1', color: 'Đen', roll: 'r2', from: 40, to: 55, cost: 40000 }] };
  set(s); assert.equal(k.audit().length, 0, JSON.stringify(k.audit()));
});

test('rà soát: bộ mẫu shop-basic (app thật tạo ra) không báo gì, ở mọi nơi', async () => {
  const fs = await import('node:fs'), path = await import('node:path');
  const dir = path.join(import.meta.dirname, '../fixtures/shop-basic/db'), s = {};
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) s[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const { set, k } = loadCore();
  for (const br of ['', ...(s.settings?.branches?.list || []).map(b => b.id)]) { set({ ...s, br }); assert.equal(k.audit().length, 0, br + ': ' + JSON.stringify(k.audit())); }
});

test('tốc độ: trong một lượt vẽ (chỉ mục) và ngoài lượt vẽ ra số y hệt, mọi nơi, mọi khách, mọi mẫu vải', async () => {
  const fs = await import('node:fs'), path = await import('node:path');
  const dir = path.join(import.meta.dirname, '../fixtures/shop-basic/db'), s = {};
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) s[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const { set, k } = loadCore();
  for (const br of ['', ...(s.settings?.branches?.list || []).map(b => b.id)]) {
    set({ ...s, br });
    const all = () => JSON.stringify({ b: Object.keys(k.PA).map(id => k.balance(id)), st: Object.keys(k.F).map(f => [k.stockOf(f)]), cap: k.realCap(), d: k.debtSum() });
    const a = all(), b = k.inPass(all);
    assert.equal(b, a, br); if (!br) assert.ok(Object.keys(k.PA).length > 2);
  }
});

test('review: tổng mọi nơi trong một lượt vẽ ra đúng số từng nơi cộng lại (không dùng chỉ mục của nơi khác)', () => {
  const { set, k } = loadCore();
  set({ settings: { branches: { list: [{ id: 'b2', name: 'Chi nhánh 2' }] } }, fabrics: { f1: { code: 'K01', unit: 'm' } },
    partners: { kA: { kind: 'customer', name: 'A', ob: 100000 }, kB: { kind: 'customer', name: 'B', ob: 700000, br: 'b2' } },
    rolls: { r1: { fab: 'f1', color: '', len: 50, left: 50, cost: 1000, at: D(1) }, r2: { fab: 'f1', color: '', len: 30, left: 30, cost: 1000, br: 'b2', at: D(1) } } });
  const f = () => [k.sumPlaces(() => k.realCap().kd), k.sumPlaces(() => k.stockOf('f1').q)];
  const a = f(); assert.deepEqual([...a], [800000, 80]); assert.deepEqual([...k.inPass(f)], [800000, 80]);
});

test('review: rà soát không báo phiếu chuyển đã hủy, cây đã về kho rồi bị sửa, dòng cắt 0', () => {
  const { set, k } = loadCore(); const s = SACH();
  s.moves.t1 = { type: 'tr', no: 'CK1', partner: '', to: 'b2', st: 'cx', total: 0, at: D(3), lines: [{ fab: 'f1', color: 'Đen', qty: 5, cuts: [{ roll: 'da-sua', qty: 5, cost: 1 }] }] };
  s.moves.t2 = { type: 'tr', no: 'CK2', partner: '', to: 'b2', st: 'done', total: 0, at: D(3), lines: [{ fab: 'f1', color: 'Đen', qty: 0, cuts: [{ roll: 'da-sua-2', qty: 0, sq: 5, bad: 1, cost: 1 }] }] };
  set(s); assert.equal(k.audit().length, 0, JSON.stringify(k.audit()));
});
