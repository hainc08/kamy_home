// CR-044: đơn đặt NCC, số đã về tính từ phiếu nhập có trường po; tồn, nợ, quỹ, vốn không đọc bảng porders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

const { set, k } = loadCore();
const L = (more) => ({ fab: 'f1', code: 'A01', name: '', color: 'Đen', qty: 100, unit: 'm', price: 0, ...more });
const nhap = (lines, more = {}) => ({ type: 'in', no: 'N1', partner: 'ncc', po: 'd1', at: 10, total: 0, lines, ...more });
const F = { f1: { code: 'A01', unit: 'm', colors: ['Đen'] }, f2: { code: 'B-02', unit: 'm' }, fy: { code: 'Y1', unit: 'yd' } };
const run = (lines, moves, more = {}) => { set({ fabrics: F, partners: { ncc: { kind: 'supplier', name: 'N' } }, moves, porders: { d1: { no: 'DH1', partner: 'ncc', st: 'open', at: 1, lines, ...more } } }); return k.poLeft({ id: 'd1', lines }).map((l) => [l.got, l.left]); };

test('về nhiều lần, về dư, phiếu không gắn đơn thì không tính', () => {
  assert.deepEqual(run([L()], {}), [[0, 100]]);
  assert.deepEqual(run([L()], { a: nhap([{ fab: 'f1', color: 'đen', qty: 60 }]), b: nhap([{ fab: 'f1', color: 'Đen', qty: 30 }], { po: '' }) }), [[60, 40]]);
  assert.deepEqual(run([L()], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 60 }]), b: nhap([{ fab: 'f1', color: 'Đen', qty: 70 }]) }), [[130, 0]]);
  assert.deepEqual(run([L()], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 60 }], { type: 'rs' }) }), [[0, 100]]);
});
test('dòng không ghi màu nhận phần các dòng có màu không nhận', () => {
  const M = { a: nhap([{ fab: 'f1', color: 'Đen', qty: 20 }, { fab: 'f1', color: 'Be', qty: 30 }, { fab: 'f1', color: '', qty: 5 }]) };
  assert.deepEqual(run([L(), L({ color: '', qty: 50 })], M), [[20, 80], [35, 15]]);
});
test('đặt theo yard, nhập theo yard hoặc mét; đặt mét nhập yard', () => {
  assert.deepEqual(run([L({ unit: 'yd' })], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 91.44, yd: [60, 40], k: 0.9144 }]) }), [[100, 0]]);
  assert.deepEqual(run([L({ unit: 'yd' })], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 45.72 }]) }), [[50, 50]]);
  assert.deepEqual(run([L()], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 45.72, yd: [50], k: 0.9144 }]) }), [[45.72, 54.28]]);
});
test('đặt mã mới: khớp theo mã chữ sau khi nhập tạo mã', () => {
  assert.deepEqual(run([L({ fab: '', code: 'b02' })], { a: nhap([{ fab: 'f2', color: 'Đen', qty: 40 }]) }), [[40, 60]]);
});
test('đang về: đơn mở còn thiếu; đóng hoặc đủ thì thôi; nơi khác không tính', () => {
  run([L()], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 60 }]) }, { eta: '2026-12-30' });
  assert.equal(k.poOpen({ id: 'd1', st: 'open', lines: [L()] }), true);
  assert.deepEqual({ ...k.poMap().f1 }, { q: 40, eta: '2026-12-30' });
  run([L({ unit: 'yd' })], {}); assert.equal(k.poMap().f1.q, 91.44);
  run([L()], {}, { st: 'closed' }); assert.equal(k.poMap().f1, undefined);
  run([L()], { a: nhap([{ fab: 'f1', color: 'Đen', qty: 100 }]) }); assert.equal(k.poMap().f1, undefined);
  run([L()], {}, { br: 'cn' }); assert.equal(k.poMap().f1, undefined);
});
test('đơn đặt không đổi tồn, nợ, vốn', () => {
  run([L({ price: 50000 })], {});
  assert.equal(k.stockOf('f1').q, 0); assert.equal(k.balance('ncc'), 0); assert.equal(k.realCap().sv, 0);
});
test('mẫu có đơn vị kho là yard: đặt yard khớp thẳng, đặt mét quy đổi, đang về ghi theo yard', () => {
  const y = L({ fab: 'fy', code: 'Y1', unit: 'yd' });
  assert.deepEqual(run([y], { a: nhap([{ fab: 'fy', color: 'Đen', qty: 92 }]) }), [[92, 8]]); assert.equal(k.poMap().fy.q, 8);
  assert.deepEqual(run([{ ...y, unit: 'm' }], { a: nhap([{ fab: 'fy', color: 'Đen', qty: 50 }]) }), [[45.72, 54.28]]); assert.equal(k.poMap().fy.q, 59.36);
});
