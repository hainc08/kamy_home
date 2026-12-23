// Nhân viên gọi thẳng API: server kiểm quyền chi tiết (server/quyen.mjs), không chỉ giao diện.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const set = (s, cookie, c, id, data) => api(s.url, '/api/set', { cookie, body: { c, id, data } });
const SALES = ['b_out', 'p_view', 'd_view'];

async function withStaff(rights, fn) {
  const s = await startServer();
  try {
    const chu = await admin(s);
    const { cookie: nv, uid } = await taoTk(s, chu, { username: 'nhanvien', rights });
    return await fn(s, chu, nv, uid);
  } finally { await s.stop(); }
}

test('nhân viên bán hàng ghi phiếu bán được', () => withStaff(SALES, async (s, chu, nv) => {
  assert.equal((await set(s, nv, 'moves', 'm1', { type: 'out', total: 100 })).status, 200);
}));

test('nhân viên bán hàng không nhập hàng được', () => withStaff(SALES, async (s, chu, nv) => {
  const r = await set(s, nv, 'moves', 'm2', { type: 'in', total: 100 });
  assert.equal(r.status, 403);
  assert.equal(r.json.error, 'permission-denied');
}));

test('chủ thu hồi quyền thì nhân viên bị chặn ngay', () => withStaff(SALES, async (s, chu, nv, uid) => {
  assert.equal((await set(s, nv, 'moves', 'm1', { type: 'out' })).status, 200);
  assert.equal((await api(s.url, '/api/accounts/' + uid, { cookie: chu, body: { rights: {} } })).status, 200);
  assert.equal((await set(s, nv, 'moves', 'm3', { type: 'out' })).status, 403);
}));

test('nhân viên có quyền sửa thông tin cửa hàng lưu được', () => withStaff(['a_shop'], async (s, chu, nv) => {
  assert.equal((await set(s, nv, 'settings', 'shop', { name: 'Shop thử' })).status, 200);
}));
