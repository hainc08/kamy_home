// CR-010: tổng tồn một mã ở mọi nơi = tồn từng nơi + hàng đang chuyển (docs/02 mục 2, 14).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const cay = (left, o = {}) => ({ fab: 'f', color: 'Đen', len: left, left, cost: 1, at: 1, ...o });
const CK = (st, qty = 50, o = {}) => ({ type: 'tr', to: 'a', st, at: 1, lines: [{ fab: 'f', color: 'Đen', qty, cuts: [{ roll: 'r1', qty, ...o }] }] });
const nen = (rolls, moves = {}, br = '') => ({ fabrics: { f: { code: 'K01', unit: 'm' }, g: { code: 'K02', unit: 'kg' } }, settings: { branches: { list: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] } }, rolls, moves, br });
const tinh = (...a) => { const { set, k } = loadCore(); set(nen(...a)); return JSON.parse(JSON.stringify(k.stockAll())); };

test('xem từ nơi nào tổng cũng như nhau', () => {
  for (const br of ['', 'a', 'b']) {
    const { f } = tinh({ r1: cay(320), r2: cay(80, { br: 'a' }) }, {}, br);
    assert.deepEqual([f.at[''].q, f.at.a.q, f.go, f.q, f.n], [320, 80, 0, 400, 2], br);
  }
});

test('hàng đang chuyển vẫn nằm trong tổng ở mọi bước, chốt hoặc hủy thì về 0', () => {
  const truoc = { r1: cay(270), r2: cay(80, { br: 'a' }) };
  for (const st of ['wait', 'recv', 'rej', 'ask']) {
    const { f } = tinh(truoc, { m: CK(st, 50, st === 'wait' ? {} : { rq: 45 }) });
    assert.deepEqual([f.at[''].q, f.at.a.q, f.go, f.q, f.goBy['Đen']], [270, 80, 50, 400, 50], st);
  }
  const xong = tinh({ r1: cay(275), r2: cay(80, { br: 'a' }), r3: cay(45, { br: 'a' }) }, { m: CK('done', 45) }).f;
  assert.deepEqual([xong.go, xong.q], [0, 400], 'nhận thiếu 5 m thì 5 m về nơi gửi');
  for (const m of [CK('cx', 0), CK(undefined)]) assert.equal(tinh({ r1: cay(400) }, { m }).f.go, 0);
});

test('ba nơi, màu chỉ có ở một nơi, tồn kỳ trước không chia cây, mã đang hết', () => {
  const t = tinh({ r1: cay(10), r2: cay(20.5, { br: 'a', color: 'Đỏ' }), r3: cay(30, { br: 'b', bulk: 1 }), r4: cay(0, { br: 'b' }) });
  assert.deepEqual([t.f.at[''].q, t.f.at.a.q, t.f.at.b.q, t.f.at.b.n, t.f.q, t.f.n], [10, 20.5, 30, 0, 60.5, 2]);
  assert.equal(t.g, undefined);
});
