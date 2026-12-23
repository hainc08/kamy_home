// CR-040: khung chọn mẫu vải 50 mã đầu, gõ để tìm; Kho hiện 50 thẻ đầu.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { api, startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, A } from './seed.mjs';

let s, app, p;
before(async () => {
  s = await startServer({ env: { KAMY_AUTH: 'none' } });
  await seedShop(s);
  for (let i = 1; i <= 120; i++) {
    const n = String(i).padStart(3, '0');
    const r = await api(s.url, '/api/set', { body: { c: 'fabrics', id: 'm' + n, data: { code: 'M' + n, name: i === 117 ? 'Lụa Hồng' : 'Vải ' + n, unit: 'm', colors: ['Đỏ'], cost: 1, price: 1, imgs: [], at: 1 } } });
    assert.equal(r.status, 200);
  }
  app = await openApp(s.url); p = app.page;
});
after(async () => { await app?.close(); await s?.stop(); });
const n = (q) => p.locator(q).count();

test('khung chọn: 50 mã đầu, mã còn hàng đứng trước, xem thêm từng 50', async () => {
  await p.evaluate(() => window.__kamy.go('ban'));
  assert.equal(await n('#blines option[value="m001"]'), 0, 'dòng bán không còn chứa sẵn mọi mã');
  await p.click('#blines [data-k="fab"]');
  assert.equal(await n('#sh2 [data-pf]'), 50);
  assert.equal(await p.locator('#sh2 [data-pf]').first().getAttribute('data-pf'), A);
  assert.match(await p.locator(`#sh2 [data-pf="${A}"]`).innerText(), /100 m/);
  await p.click('#sh2 [data-pm]'); assert.equal(await n('#sh2 [data-pf]'), 100);
  await p.click('#sh2 [data-pm]'); assert.equal(await n('#sh2 [data-pf]'), 121);
  assert.equal(await n('#sh2 [data-pm]'), 0);
});

test('gõ tìm ra mã ngoài 50 mã đầu, theo mã hoặc tên không dấu; chọn là vào dòng bán', async () => {
  await p.fill('#sh2 input', 'm11'); assert.equal(await n('#sh2 [data-pf]'), 10);
  await p.fill('#sh2 input', 'khong co ma nay'); assert.match(await p.innerText('#sh2'), /Không có mã nào khớp/);
  await p.fill('#sh2 input', 'lua hong'); assert.equal(await n('#sh2 [data-pf]'), 1);
  await p.press('#sh2 input', 'Enter');
  assert.equal(await p.evaluate(() => window.__kamy.SL[0].fab), 'm117');
  assert.equal(await p.locator('#ov2.on').count(), 0);
  assert.match(await p.innerText('#blines [data-k="fab"]'), /M117/);
});

test('đóng khung không đổi gì', async () => {
  await p.click('#blines [data-k="fab"]'); await p.keyboard.press('Escape');
  assert.equal(await p.locator('#ov2.on').count(), 0);
  assert.equal(await p.evaluate(() => window.__kamy.SL[0].fab), 'm117');
});

test('Kho: 50 thẻ đầu, xem thêm; tìm được thẻ ở cuối', async () => {
  await p.evaluate(() => window.__kamy.go('kho'));
  assert.equal(await n('#klist [data-fab]'), 50);
  await p.click('#klist [data-kmore]'); assert.equal(await n('#klist [data-fab]'), 100);
  await p.fill('#kq', 'M118'); assert.equal(await n('#klist [data-fab]'), 1);
  await p.fill('#kq', ''); assert.equal(await n('#klist [data-fab]'), 50);
  assert.deepEqual(app.errors, []);
});
