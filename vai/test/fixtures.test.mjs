// Kiểm tra bộ dữ liệu mẫu shop-basic: đủ loại phiếu, tham chiếu đúng, chỉ dữ liệu giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FIXTURE_DIR, CN1 } from './fixtures/shop-basic/index.mjs';

const load = c => JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, c + '.json'), 'utf8'));
const moves = () => Object.values(load('moves'));

test('dữ liệu mẫu có đủ loại phiếu', () => {
  const types = new Set(moves().map(m => m.type));
  for (const t of ['open', 'in', 'out', 'ret', 'rs', 'adj', 'tr']) assert.ok(types.has(t), t);
});

test('mọi phiếu tham chiếu mẫu vải và đối tác có thật', () => {
  const fabs = load('fabrics'), pas = load('partners');
  for (const m of moves()) {
    for (const l of m.lines || []) assert.ok(l.fab in fabs, `${m.no}: mẫu vải ${l.fab}`);
    if (m.partner && !String(m.partner).startsWith('@')) assert.ok(m.partner in pas, `${m.no}: đối tác ${m.partner}`);
  }
});

test('có dữ liệu ở cả cửa hàng chính và CN1', () => {
  assert.ok(moves().some(m => !m.br), 'cửa hàng chính');
  assert.ok(moves().some(m => m.br === CN1), 'CN1');
});

test('có NCC tính theo tệ', () => {
  assert.ok(Object.values(load('partners')).some(p => p.cur === 'cny'));
});

test('có phiếu bán lúc 23:30 giờ Việt Nam', () => {
  const vn = t => new Date(t + 7 * 3600e3).toISOString().slice(11, 16);
  assert.ok(moves().some(m => m.type === 'out' && vn(m.at) === '23:30'));
});

test('không có email thật', () => {
  for (const f of fs.readdirSync(FIXTURE_DIR)) {
    const emails = fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    assert.deepEqual(emails.filter(e => e !== 'demo@kamy.local'), [], f);
  }
});
