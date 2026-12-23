// Server thử không được nhận cấu hình của máy đang chạy test.
// server/server.mjs đọc local/.env (không ghi đè biến đã đặt) và server/config.json (auth, signup, host),
// nên bộ khởi động phải đặt rõ mọi biến cấu hình, không chỉ xóa đi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseEnv } from './helpers/server.mjs';

test('server thử đặt rõ cấu hình mặc định, không lấy từ local/.env hay config.json', () => {
  const saved = { ...process.env };
  Object.assign(process.env, { KAMY_AUTH: 'none', KAMY_ADMIN_USER: 'nguoi-khac', KAMY_ADMIN_RESET: '1', KAMY_NOINDEX: '1', HOST: '0.0.0.0', MYSQL_PASSWORD: 'x' });
  try {
    const env = baseEnv();
    assert.equal(env.KAMY_AUTH, 'password');
    assert.equal(env.KAMY_ADMIN_USER, 'admin');
    assert.equal(env.KAMY_ADMIN_RESET, '');
    assert.equal(env.KAMY_NOINDEX, '');
    assert.equal(env.HOST, '127.0.0.1');
    assert.equal(env.MYSQL_PASSWORD, undefined);
  } finally { for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k]; Object.assign(process.env, saved); }
});
