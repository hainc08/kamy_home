// Đếm lần sai theo khóa: 5 lần sai trong 15 phút → khóa 15 phút. Đồng hồ giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLimiter } from '../../server/gioi-han.mjs';

const M = 60e3;
const mk = () => { const c = { t: 0 }; return { c, l: makeLimiter({ now: () => c.t }) }; };
const fails = (l, k, n) => { for (let i = 0; i < n; i++) l.fail(k); };

test('4 lần sai chưa khóa', () => { const { l } = mk(); fails(l, 'a', 4); assert.equal(l.blocked('a'), 0); });

test('lần sai thứ 5 khóa 15 phút', () => {
  const { c, l } = mk(); fails(l, 'a', 5);
  assert.equal(l.blocked('a'), 15 * M);
  c.t += M; assert.equal(l.blocked('a'), 14 * M);
});

test('hết khóa thì đếm lại', () => {
  const { c, l } = mk(); fails(l, 'a', 5);
  c.t += 15 * M; assert.equal(l.blocked('a'), 0);
  l.fail('a'); assert.equal(l.blocked('a'), 0);
});

test('lần sai cũ quá 15 phút không tính', () => {
  const { c, l } = mk(); fails(l, 'a', 4);
  c.t += 15 * M + 1; l.fail('a'); assert.equal(l.blocked('a'), 0);
});

test('reset xóa đếm', () => { const { l } = mk(); fails(l, 'a', 4); l.reset('a'); fails(l, 'a', 4); assert.equal(l.blocked('a'), 0); });

test('khóa riêng từng key', () => { const { l } = mk(); fails(l, 'a', 5); assert.equal(l.blocked('b'), 0); });
