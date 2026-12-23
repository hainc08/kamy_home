// loadCore() phải cư xử như app trong trình duyệt mới mở (chưa chọn khách, chưa lưu tỉ giá),
// và dọn dữ liệu cũ y như phần KẾT NỐI DỮ LIỆU (web/js/88-ket-noi-du-lieu.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

test('NCC tệ chưa có tỉ giá, chưa nhập hàng: công nợ tệ 0 như trình duyệt mới', () => {
  const { set, k } = loadCore();
  set({ partners: { q2: { kind: 'supplier', cur: 'cny' } } });
  assert.equal(k.cnyBal('q2'), 0);
});

test('nhớ giá khi chưa chọn khách: null như trình duyệt mới', () => {
  const { set, k } = loadCore();
  set({ fabrics: { fa: { code: 'A01', unit: 'm' } } });
  assert.equal(k.lastSale('fa', 'Đen'), null);
});

test('lô cũ "Tồn gộp" đổi thành "Tồn kỳ trước" như app', () => {
  const { set, k } = loadCore();
  set({
    rolls: { r1: { fab: 'fa', color: 'Đen', len: 10, left: 10, lot: 'Tồn gộp' } },
    moves: { m1: { type: 'in', partner: 'ncc', at: 1, note: 'Nhập Tồn gộp', lines: [{ fab: 'fa', lot: 'Tồn gộp' }] } },
  });
  assert.equal(k.RL.r1.lot, 'Tồn kỳ trước');
  assert.equal(k.MV[0].lines[0].lot, 'Tồn kỳ trước');
  assert.equal(k.MV[0].note, 'Nhập Tồn kỳ trước');
});
