// Ghi trọn gói có kiểm phiên bản (/api/batch): hai máy cùng thao tác không ghi đè lên nhau, một lệnh hỏng thì không lệnh nào vào.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';

const batch = (s, ops, cookie) => api(s.url, '/api/batch', { body: { ops, origin: 't' }, cookie });
const setOp = (c, id, data, base) => ({ type: 'set', c, id, data, ...(base === undefined ? {} : { base }) });
const delOp = (c, id, base) => ({ type: 'del', c, id, ...(base === undefined ? {} : { base }) });
const onDisk = (s, c) => { try { return JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db', c + '.json'), 'utf8')); } catch { return {}; } };

/** Sự kiện SSE đầu tiên (snapshot). */
async function snapshot(s, cookie) {
  const ac = new AbortController();
  const r = await fetch(s.url + '/api/events', { headers: cookie ? { cookie } : {}, signal: ac.signal });
  const rd = r.body.getReader(), dec = new TextDecoder();
  let buf = '';
  while (!buf.includes('\n\n')) buf += dec.decode((await rd.read()).value, { stream: true });
  ac.abort();
  return JSON.parse(/^data: (.*)$/m.exec(buf)[1]);
}
async function demo(fn) { const s = await startServer({ env: { KAMY_AUTH: 'none' } }); try { await fn(s); } finally { await s.stop(); } }

test('ghi nhiều bản ghi một lần, trả phiên bản từng bản ghi', () => demo(async s => {
  const r = await batch(s, [setOp('rolls', 'r1', { left: 5 }), setOp('moves', 'm1', { type: 'out' })]);
  assert.equal(r.status, 200);
  assert.equal(r.json.v.length, 2);
  assert.ok(r.json.v[1] > r.json.v[0]);
  assert.deepEqual([onDisk(s, 'rolls').r1, onDisk(s, 'moves').m1], [{ left: 5 }, { type: 'out' }]);
}));

test('phiên bản cũ: 409 và không bản ghi nào của gói được ghi', () => demo(async s => {
  const v1 = (await batch(s, [setOp('rolls', 'r1', { left: 50 })])).json.v[0];
  const v2 = (await batch(s, [setOp('rolls', 'r1', { left: 20 }, v1)])).json.v[0];
  const r = await batch(s, [setOp('moves', 'm1', { type: 'tr' }), setOp('rolls', 'r1', { left: 0 }, v1)]);
  assert.deepEqual([r.status, r.json.error], [409, 'conflict']);
  assert.deepEqual([onDisk(s, 'rolls').r1.left, onDisk(s, 'moves').m1], [20, undefined]);
  assert.equal((await batch(s, [delOp('rolls', 'r1', v1)])).status, 409, 'xóa bằng bản cũ');
  assert.equal((await batch(s, [delOp('rolls', 'r1', v2)])).status, 200);
  assert.equal((await batch(s, [setOp('rolls', 'r1', { left: 20 }, v2)])).status, 409, 'bản ghi đã bị xóa không sống lại');
}));

test('snapshot kèm phiên bản: bản ghi có từ trước khi server chạy dùng mốc chung', () => demo(async s => {
  const v = (await batch(s, [setOp('rolls', 'r1', { left: 1 })])).json.v[0];
  const $v = (await snapshot(s)).$v;
  assert.equal($v.docs['rolls/r1'], v);
  assert.equal((await batch(s, [setOp('rolls', 'moi', { left: 1 }, $v.start)])).status, 200, 'chưa từng có');
  assert.equal((await batch(s, [setOp('rolls', 'moi', { left: 2 }, $v.start)])).status, 409, 'máy khác vừa tạo');
}));

test('nhiều lệnh cùng một bản ghi trong gói chạy lần lượt', () => demo(async s => {
  const v = (await snapshot(s)).$v.start;
  assert.equal((await batch(s, [setOp('rolls', 'r1', { left: 1 }, v), setOp('rolls', 'r1', { left: 2 })])).status, 200);
  assert.equal(onDisk(s, 'rolls').r1.left, 2);
}));

test('gói sai dạng: 400, không ghi gì', () => demo(async s => {
  for (const ops of [undefined, [], 'x', [null], [{ type: 'lạ', c: 'rolls', id: 'r1' }], [setOp('rolls', 'r1', { a: 1 }), setOp('rolls', '__proto__', {})], [setOp('rolls', 'r1', null)], [setOp('rolls', 'r1', [])]])
    assert.equal((await batch(s, ops)).status, 400, JSON.stringify(ops));
  assert.deepEqual(onDisk(s, 'rolls'), {});
}));

test('hai lệnh đến cùng lúc với cùng phiên bản: chỉ một lệnh vào', () => demo(async s => {
  const v = (await batch(s, [setOp('rolls', 'r1', { left: 50 })])).json.v[0];
  const rs = await Promise.all([1, 2, 3, 4].map(i => batch(s, [setOp('rolls', 'r1', { left: i }, v), setOp('moves', 'm' + i, { type: 'out' })])));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 409, 409, 409]);
  assert.equal(Object.keys(onDisk(s, 'moves')).length, 1);
}));

test('một lệnh không có quyền thì cả gói bị từ chối; nhật ký không sửa được', async () => {
  const s = await startServer();
  try {
    const { cookie: nv } = await taoTk(s, await admin(s), { username: 'nhanvien', rights: ['b_out'] });
    assert.equal((await batch(s, [setOp('rolls', 'r1', { left: 1 }), setOp('funds', 'f1', { amount: 1 })], nv)).status, 403);
    assert.deepEqual(onDisk(s, 'rolls'), {});
    assert.equal((await batch(s, [setOp('logs', 'l1', { what: 'hủy phiếu' })], nv)).status, 200);
    assert.equal((await batch(s, [setOp('logs', 'l1', { what: 'x' })], nv)).status, 403);
    assert.equal((await batch(s, [setOp('logs', 'l2', { what: 'a' }), setOp('logs', 'l2', { what: 'b' })], nv)).status, 403, 'trong cùng gói');
  } finally { await s.stop(); }
});
