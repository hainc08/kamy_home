// Đăng nhập sai 5 lần trong 15 phút với cùng tên tài khoản → khóa tài khoản đó 15 phút (429).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, dangNhap as login, admin, taoTk } from './helpers/server.mjs';

async function withServer(fn) { const s = await startServer(); try { const ad = await admin(s); for (const username of ['ban1', 'ban2']) await taoTk(s, ad, { username }); return await fn(s); } finally { await s.stop(); } }

test('sai mật khẩu 5 lần thì khóa, đúng mật khẩu cũng bị chặn', () => withServer(async s => {
  assert.equal((await login(s, 'ban1')).status, 200);
  for (let i = 0; i < 5; i++) assert.equal((await login(s, 'ban1', 'sai-mat-khau')).status, 401);
  const r = await fetch(s.url + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'ban1', password: '123456' }) });
  assert.equal(r.status, 429);
  assert.ok(+r.headers.get('retry-after') > 0, 'thiếu Retry-After');
  assert.match((await r.json()).error, /Thử lại sau/);
}));

test('khóa theo tài khoản: người khác vẫn đăng nhập được', () => withServer(async s => {
  await login(s, 'ban1'); await login(s, 'ban2');
  for (let i = 0; i < 5; i++) await login(s, 'ban1', 'sai-mat-khau');
  assert.equal((await login(s, ' BAN1 ')).status, 429, 'viết hoa, thừa khoảng trắng vẫn là ban1');
  assert.equal((await login(s, 'ban2')).status, 200);
}));

test('đăng nhập đúng xóa đếm lần sai', () => withServer(async s => {
  await login(s, 'ban1');
  for (let i = 0; i < 4; i++) await login(s, 'ban1', 'sai-mat-khau');
  assert.equal((await login(s, 'ban1')).status, 200);
  for (let i = 0; i < 4; i++) await login(s, 'ban1', 'sai-mat-khau');
  assert.equal((await login(s, 'ban1')).status, 200);
}));

const tu = (s, ip, username, password) => fetch(s.url + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ username, password }) }).then(r => r.status);

test('người khác đoán mật khẩu từ máy khác không khóa được chủ', () => withServer(async s => {
  assert.equal(await tu(s, '10.1.1.1', 'ban1', '123456'), 200);
  for (let i = 0; i < 6; i++) await tu(s, '10.2.2.2', 'ban1', 'sai-mat-khau');
  assert.equal(await tu(s, '10.2.2.2', 'ban1', '123456'), 429, 'máy đoán sai bị khóa');
  assert.equal(await tu(s, '10.1.1.1', 'ban1', '123456'), 200);
}));

test('đoán mật khẩu từ rất nhiều địa chỉ: tài khoản bị khóa với địa chỉ lạ, địa chỉ từng vào đúng vẫn vào được', () => withServer(async s => {
  assert.equal(await tu(s, '10.1.1.1', 'ban1', '123456'), 200);
  for (let i = 0; i < 50; i++) await tu(s, '10.3.0.' + i, 'ban1', 'sai-mat-khau');
  assert.equal(await tu(s, '10.4.4.4', 'ban1', '123456'), 429);
  assert.equal(await tu(s, '10.1.1.1', 'ban1', '123456'), 200);
}));

test('địa chỉ do người gọi tự khai thêm vào X-Forwarded-For không giúp né khóa', () => withServer(async s => {
  await tu(s, '10.1.1.1', 'ban1', '123456');
  for (let i = 0; i < 5; i++) await tu(s, `9.9.9.${i}, 10.2.2.2`, 'ban1', 'sai-mat-khau');
  assert.equal(await tu(s, '9.9.9.99, 10.2.2.2', 'ban1', '123456'), 429);
}));
