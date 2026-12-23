// Móc test window.__kamy: chèn vào app khi mở trong Chromium, để test gọi được hàm nghiệp vụ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers/server.mjs';
import { openApp, HOOK_NAMES } from './helpers/app.mjs';

test('móc test có đủ tên và app mở không lỗi', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  const app = await openApp(s.url);
  try {
    const got = await app.page.evaluate(n => n.filter(k => !(k in window.__kamy)), HOOK_NAMES);
    assert.deepEqual(got, []);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});
