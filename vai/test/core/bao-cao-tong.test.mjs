// CR-014: báo cáo tổng hợp mọi nơi = cộng số của từng nơi + hàng đang chuyển (docs/02 mục 8.1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const CN = { branches: { list: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] } };
const cay = (left, o = {}) => ({ fab: 'f', color: 'Đen', len: left, left, cost: 40000, at: 1, ...o });
const ban = (total, o = {}) => ({ type: 'out', sub: total, total, disc: 0, at: 5, lines: [{ fab: 'f', color: 'Đen', qty: 1, price: total, cost: total / 2, cuts: [] }], ...o });
const CK = (st, qty = 10) => ({ type: 'tr', no: 'CK1', to: 'a', st, at: 2, total: 0, lines: [{ fab: 'f', color: 'Đen', qty, cuts: [{ roll: 'r1', qty, cost: 40000 }] }] });
const mo = (t) => { const { set, k } = loadCore(); set({ fabrics: { f: { code: 'K01', unit: 'm' } }, settings: CN, ...t }); return k; };
const sach = x => JSON.parse(JSON.stringify(x));

test('cửa hàng chính bán 1.800.000, chi nhánh bán 600.000: tổng 2.400.000, từng nơi giữ số riêng', () => {
  const k = mo({ moves: { x: ban(1800000), y: ban(600000, { br: 'a' }) } });
  const S = sach(k.repPlaces(0, Infinity));
  assert.deepEqual(S.L.map(x => [x.id, x.rev, x.np, x.nOut]), [['', 1800000, 900000, 1], ['a', 600000, 300000, 1], ['b', 0, 0, 0]]);
  assert.deepEqual([S.T.rev, S.T.np, S.T.nOut], [2400000, 1200000, 2]);
});

test('tổng từng cột bằng cộng các nơi, ở mọi khoảng thời gian và xem từ nơi nào cũng vậy', () => {
  for (const br of ['', 'a']) {
    const k = mo({ br, rolls: { r1: cay(10), r2: cay(7.5, { br: 'a' }), r3: cay(3, { br: 'b' }) },
      moves: { x: ban(100000), y: ban(200000, { br: 'a', at: 50 }), z: ban(400000, { br: 'b', at: 500 }) },
      payments: { p: { dir: 'in', amount: 100000, at: 5, method: 'cash', move: 'x' }, q: { dir: 'in', amount: 50000, at: 50, method: 'transfer', br: 'a' } },
      expenses: { e: { cat: 'rent', amount: 30000, at: 50, br: 'b', method: 'cash' } } });
    for (const [a, z, rev, np] of [[0, Infinity, 700000, 320000], [0, 10, 100000, 50000], [10, 100, 200000, 70000], [1000, 2000, 0, 0]]) {
      const S = sach(k.repPlaces(a, z));
      for (const c of ['rev', 'np', 'nOut', 'fund', 'sv']) assert.equal(S.T[c], S.L.reduce((s, x) => s + x[c], 0), c);
      assert.deepEqual([S.T.rev, S.T.np, S.T.fund, S.T.sv], [rev, np, 120000, 820000]);
    }
    assert.equal(k.balance('khong'), 0); assert.equal(sach(k.repPlaces(0, 1)).L.length, 3);
  }
});

test('sumPlaces cộng cả phần lồng nhau: chi phí theo loại, số lượng theo đơn vị, theo mã, theo khách', () => {
  const k = mo({ moves: { x: ban(100000), y: ban(300000, { br: 'a', partner: 'kh' }) }, expenses: { e: { cat: 'ship', amount: 10, at: 5 }, g: { cat: 'ship', amount: 20, at: 5, br: 'a' }, h: { cat: 'rent', amount: 5, at: 5, br: 'b' } } });
  const P = sach(k.sumPlaces(() => k.pnl(0, Infinity)));
  assert.deepEqual([P.ex, P.q, P.byF.f, P.byC], [{ ship: 30, rent: 5 }, { m: 2 }, { q: 2, amt: 400000, cost: 200000 }, { '': 100000, kh: 300000 }]);
  assert.equal(k.sumPlaces(() => 2), 6, 'ba nơi');
});

test('chuyển hàng giá vốn 400.000: tổng vốn không đổi trước khi chuyển, đang chờ, đã nhận, đã hủy', () => {
  const R = { truoc: [{ r1: cay(30) }, {}, 0], done: [{ r1: cay(20), r2: cay(10, { br: 'a' }) }, { m: CK('done') }, 0], cu: [{ r1: cay(20), r2: cay(10, { br: 'a' }) }, { m: CK(undefined) }, 0], cx: [{ r1: cay(30) }, { m: CK('cx', 0) }, 0] };
  for (const st of ['wait', 'recv', 'rej', 'ask']) R[st] = [{ r1: cay(20) }, { m: CK(st) }, 400000];
  for (const [ten, [rolls, moves, go]] of Object.entries(R)) {
    const S = sach(mo({ rolls, moves }).repPlaces(0, Infinity));
    assert.deepEqual([S.go, S.T.sv], [go, 1200000], ten);
  }
});

test('hàng chuyển giữa các nơi không tính là tăng hay giảm so với vốn ban đầu', () => {
  const dau = { d: { type: 'open', at: 1, lines: [{ fab: 'f', qty: 30, cost: 40000 }] } };
  const gap = (rolls, moves) => { const k = mo({ rolls, moves: { ...dau, ...moves } }); return sach(['', 'a', 'b'].map(b => k.atPlace(b, () => k.capGap()))); };
  assert.deepEqual(gap({ r1: cay(30) }, {}).map(x => x.d), [0, 0, 0]);
  const cho = gap({ r1: cay(20) }, { m: CK('wait') });
  assert.deepEqual(cho, [{ in: 0, out: 400000, d: 0 }, { in: 0, out: 0, d: 0 }, { in: 0, out: 0, d: 0 }]);
  const xong = gap({ r1: cay(20), r2: cay(10, { br: 'a' }) }, { m: CK('done') });
  assert.deepEqual(xong, [{ in: 0, out: 400000, d: 0 }, { in: 400000, out: 0, d: 0 }, { in: 0, out: 0, d: 0 }]);
  // chi nhánh bán hết hàng nhận được, lãi 100.000 thì tăng đúng 100.000
  const lai = gap({ r1: cay(20), r2: cay(0, { br: 'a' }) }, { m: CK('done'), y: ban(500000, { br: 'a', partner: 'kh' }) });
  assert.equal(lai[1].d, -400000, 'chưa thu tiền và khách không có sổ nợ');
  const k = mo({ rolls: { r1: cay(20), r2: cay(0, { br: 'a' }) }, moves: { ...dau, m: CK('done'), y: ban(500000, { br: 'a', partner: 'kh' }) }, payments: { p: { dir: 'in', amount: 500000, at: 6, method: 'cash', br: 'a', partner: 'kh', move: 'y' } }, partners: { kh: { name: 'K', kind: 'customer', br: 'a' } } });
  assert.equal(k.atPlace('a', () => k.capGap()).d, 100000);
});

test('công nợ: mỗi khoản nợ tính một lần dù hai tên được nối với nhau', () => {
  const k = mo({ partners: { x: { name: 'Lan', kind: 'customer', ob: 2000000, same: 'g' }, y: { name: 'Lan 2', kind: 'customer', ob: 1000000, br: 'a', same: 'g' }, n: { name: 'NCC', kind: 'supplier', ob: 700, br: 'b' }, v: { name: 'VC', kind: 'service', ob: 50 } } });
  const D = sach(k.sumPlaces(() => k.debtSum()));
  assert.deepEqual([D.kd, D.nk, D.sd, D.xd], [3000000, 2, 700, 50]);
  assert.equal(k.debtSum().kd, 2000000);
});

test('phí vận chuyển của đơn chuyển chỉ tính một lần, ở nơi gửi', () => {
  const k = mo({ rolls: { r1: cay(20) }, moves: { m: { ...CK('wait'), ship: 50000 } }, expenses: { e: { cat: 'ship', amount: 50000, at: 2, move: 'm', method: 'cash' } } });
  const S = sach(k.repPlaces(0, Infinity));
  assert.deepEqual(S.L.map(x => x.np), [-50000, 0, 0]); assert.deepEqual([S.T.rev, S.T.np], [0, -50000]);
  const F = sach(k.sumPlaces(() => k.cashFlow(0, Infinity))); assert.equal(F.exPaid, 50000);
});

test('làm tròn: khung tổng và bảng lãi lỗ ra cùng một số, lãi gộp trừ chi phí bằng lợi nhuận', () => {
  const tra = o => ({ type: 'ret', total: 0, at: 5, lines: [{ fab: 'f', qty: 1.5, cost: 33333 }], ...o });
  const k = mo({ moves: { x: tra({}), y: tra({ br: 'a' }) } });
  const P = sach(k.sumPlaces(() => k.pnlR(0, Infinity))), S = sach(k.repPlaces(0, Infinity));
  assert.equal(P.np, S.T.np); assert.equal(P.gp, P.np); assert.equal(P.rev - P.cogs, P.gp);
});

test('chuyển số mét lẻ: không hiện tăng giảm vốn 1 đồng', () => {
  const dau = { d: { type: 'open', at: 1, lines: [{ fab: 'f', qty: 100, cost: 33333 }] } };
  for (const st of ['wait', 'done', undefined]) {
    const m = CK(st, 10.5); m.lines[0].cuts[0].cost = 33333;
    const k = mo({ rolls: { r1: cay(89.5, { cost: 33333 }), ...(st === 'wait' ? {} : { r2: cay(10.5, { cost: 33333, br: 'a' }) }) }, moves: { ...dau, m } });
    assert.deepEqual(sach(['', 'a'].map(b => k.atPlace(b, () => k.capGap().d))), [0, 0], String(st));
  }
});
