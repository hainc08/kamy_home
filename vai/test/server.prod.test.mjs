// Bản thật: từ chối cấu hình hở, chủ phải có mật khẩu đầu tiên, phiên hết hạn (kế hoạch 4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prodProblems } from '../server/cau-hinh.mjs';
import { startServer, api, dangNhap, admin, taoTk } from './helpers/server.mjs';

const OK = { auth: 'password', admin: { user: 'admin', password: 'mat-khau-dau-dai', email: 'admin@x.vn' }, db: 'mysql', dataDir: path.join(os.tmpdir(), 'kamy-that'), codeDir: path.resolve('.') };

test('cấu hình bản thật: từng chỗ hở bị nêu tên', () => {
  assert.deepEqual(prodProblems(OK), []);
  for (const [sai, ten] of [[{ auth: 'none' }, /KAMY_AUTH/], [{ admin: { ...OK.admin, user: '' } }, /KAMY_ADMIN_USER/], [{ admin: { ...OK.admin, user: 'Có Dấu' } }, /KAMY_ADMIN_USER/], [{ admin: { ...OK.admin, password: 'ngan' } }, /KAMY_ADMIN_PASSWORD/], [{ admin: { ...OK.admin, email: '' } }, /KAMY_ADMIN_EMAIL/], [{ db: 'file' }, /KAMY_DB/], [{ dataDir: '' }, /KAMY_DATA_DIR/], [{ dataDir: path.resolve('local/data') }, /KAMY_DATA_DIR/]]) {
    const p = prodProblems({ ...OK, ...sai });
    assert.equal(p.length, 1, JSON.stringify(sai)); assert.match(p[0], ten);
  }
});

test('KAMY_ENV=prod với cấu hình hở thì server không chạy', async () => {
  await assert.rejects(startServer({ env: { KAMY_ENV: 'prod', KAMY_AUTH: 'none' } }), /KAMY_AUTH[\s\S]*KAMY_DB/);
});

test('KAMY_ENV viết sai (production…) thì server không chạy, không lặng lẽ bỏ chốt chặn', async () => {
  for (const v of ['production', 'PROD', 'live']) await assert.rejects(startServer({ env: { KAMY_ENV: v } }).then(s => s.stop()), /KAMY_ENV/, v);
});

test('admin tạo từ biến môi trường; khởi động lại không đè, KAMY_ADMIN_RESET=1 thì đặt lại và đăng xuất máy cũ', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-admin-'));
  const chay = async (env, fn) => { const s = await startServer({ env: { KAMY_DATA_DIR: d, ...env } }); try { return await fn(s); } finally { await s.stop(); } };
  try {
    const ck = await chay({}, async s => {
      const c = await admin(s);
      const m = (await api(s.url, '/api/me', { cookie: c })).json;
      assert.deepEqual([m.username, m.role], ['admin', 'admin']);
      return c;
    });
    await chay({ KAMY_ADMIN_PASSWORD: 'mat-khau-khac' }, async s => {
      assert.equal((await dangNhap(s, 'admin', 'mat-khau-khac')).status, 401);
      assert.equal((await api(s.url, '/api/me', { cookie: ck })).status, 200, 'phiên cũ còn');
    });
    await chay({ KAMY_ADMIN_PASSWORD: 'mat-khau-khac', KAMY_ADMIN_RESET: '1' }, async s => {
      assert.equal((await dangNhap(s, 'admin', 'mat-khau-khac')).status, 200);
      assert.equal((await api(s.url, '/api/me', { cookie: ck })).status, 401, 'phiên cũ mất');
    });
    assert.equal(fs.readFileSync(path.join(d, 'accounts.json'), 'utf8').includes('mat-khau'), false, 'không lưu mật khẩu đọc được');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('KAMY_ADMIN_RESET không nâng tài khoản thường thành admin', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-admin-'));
  try {
    const s = await startServer({ env: { KAMY_DATA_DIR: d } });
    try { await taoTk(s, await admin(s), { username: 'banhang' }); } finally { await s.stop(); }
    await assert.rejects(startServer({ env: { KAMY_DATA_DIR: d, KAMY_ADMIN_USER: 'banhang', KAMY_ADMIN_RESET: '1' } }).then(x => x.stop()), /KAMY_ADMIN_USER/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('phiên quá 180 ngày hết hiệu lực', async () => {
  const seed = (at) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-phien-'));
    fs.writeFileSync(path.join(d, 'accounts.json'), JSON.stringify({ u1: { uid: 'u1', username: 'cu', name: 'A', role: 'admin', salt: 's', hash: 'h' } }));
    fs.writeFileSync(path.join(d, 'sessions.json'), JSON.stringify({ tok: { uid: 'u1', at } }));
    return d;
  };
  for (const [ngay, status] of [[179, 200], [181, 401]]) {
    const d = seed(Date.now() - ngay * 864e5);
    const s = await startServer({ env: { KAMY_DATA_DIR: d } });
    try { assert.equal((await api(s.url, '/api/me', { cookie: 'kamy_sid=tok' })).status, status, ngay + ' ngày'); } finally { await s.stop(); fs.rmSync(d, { recursive: true, force: true }); }
  }
});

test('mọi phản hồi có header bảo mật', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  try {
    for (const p of ['/', '/app.js', '/api/me']) {
      const h = (await fetch(s.url + p)).headers;
      assert.deepEqual([h.get('x-content-type-options'), h.get('x-frame-options'), h.get('referrer-policy')], ['nosniff', 'SAMEORIGIN', 'same-origin'], p);
    }
  } finally { await s.stop(); }
});
