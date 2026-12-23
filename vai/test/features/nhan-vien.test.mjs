// Nhân viên dùng giao diện với quyền của mình: server (kế hoạch 3) không được chặn nhầm thao tác hợp lệ,
// và chặn đúng khi gọi thẳng API vượt quyền.
import { pickFab } from '../helpers/chon-ma.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, seedSale, X, A } from './seed.mjs';

const PIN = '2468';
const ROLE = { sales: ['b_out', 'p_view', 'd_view'], viewer: [] };

/** Server chế độ mật khẩu, dữ liệu mẫu, PIN của shop, nhân viên với các quyền `rights`; mở app bằng phiên nhân viên. */
async function staffApp(rights) {
  const s = await startServer();
  const chu = await admin(s);
  await seedShop(s, chu);
  // Nhân viên không có b_price thì ô giá khóa, chỉ tự điền giá lần trước bán cho khách (LT-002): cho X một lần mua trước.
  await seedSale(s, { partner: X, price: 60000, at: Date.now() - 864e5 }, chu);
  const set = (c, id, data) => api(s.url, '/api/set', { cookie: chu, body: { c, id, data } });
  assert.equal((await set('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') })).status, 200);
  const { cookie: nv } = await taoTk(s, chu, { username: 'nhanvien', rights });
  const app = await openApp(s.url, { cookie: nv });
  const denied = [];
  app.page.on('response', r => { if (/\/api\/(set|delete|batch)$/.test(r.url()) && r.status() >= 400) denied.push(r.status() + ' ' + r.request().postData()); });
  const done = async () => { await app.close(); await s.stop(); };
  return { s, chu, app, page: app.page, denied, done };
}

/** Bán 2 m vải A cho khách X qua màn Bán, lưu phiếu. */
async function sell(p) {
  await p.evaluate(() => window.__kamy.go('ban'));
  await p.selectOption('#bpart', X);
  const ln = p.locator('#blines .ln').first();
  await pickFab(ln, A);
  await ln.locator('select[data-k="color"]').selectOption('Đen');
  await p.locator('#blines .ln').first().locator('[data-mode="cut"]').click();
  await p.locator('#blines .ln').first().locator('input[data-k="qty"]').fill('2');
  await p.locator('#blines .ln').first().locator('input[data-k="qty"]').press('Tab');
  await p.click('#bsave');
  await p.click('#sh [data-sv]');
}

test('nhân viên bán hàng lập phiếu bán qua giao diện', async () => {
  const t = await staffApp(ROLE.sales);
  try {
    await sell(t.page);
    await t.page.waitForTimeout(1500);
    assert.deepEqual(t.denied, []);
    assert.deepEqual(t.app.errors, []);
    const sale = await t.page.evaluate(() => window.__kamy.MV.find(m => m.type === 'out'));
    assert.ok(sale, 'không thấy phiếu bán');
  } finally { await t.done(); }
});

test('nhân viên có quyền hủy phiếu hủy được bằng PIN', async () => {
  const t = await staffApp([...ROLE.sales, 'd_cancel']);
  try {
    const p = t.page;
    await sell(p);
    const id = await p.waitForFunction(() => window.__kamy.MV.find(m => m.type === 'out' && !/^B-TEST/.test(m.no))?.id, null, { timeout: 5000 }).then(h => h.jsonValue());
    await p.click('#sh [data-cancel]');
    await p.fill('#gt-w', 'Nhập sai');
    await p.fill('#gt-p', PIN);
    await p.click('#sh2 [data-y]');
    await p.waitForFunction(id => !window.__kamy.MV.some(m => m.id === id), id, { timeout: 5000 });
    assert.deepEqual(t.denied, []);
    assert.deepEqual(t.app.errors, []);
  } finally { await t.done(); }
});

test('nhân viên chỉ xem không thấy màn bán và không ghi được qua API', async () => {
  const t = await staffApp(ROLE.viewer);
  try {
    assert.equal(await t.page.isVisible('#v-kho [data-go="ban"]'), false);
    assert.deepEqual(t.app.errors, [], 'mở app không lỗi');
    const st = await t.page.evaluate(async () => (await fetch('/api/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ c: 'moves', id: 'x1', data: { type: 'out' } }) })).status);
    assert.equal(st, 403); // trình duyệt ghi lỗi 403 này vào console: có chủ ý
  } finally { await t.done(); }
});

test('khung công nợ nơi khác: chỉ hiện khi có quyền xem công nợ; chỉ nối, bỏ nối được khi có thêm quyền sửa khách', async () => {
  for (const [rights, khung, nut] of [[['p_edit'], 0, 0], [['p_view'], 1, 0], [['p_view', 'p_edit'], 1, 1]]) {
    const t = await staffApp(rights);
    try {
      const ghi = async (c, id, data) => assert.equal((await api(t.s.url, '/api/set', { cookie: t.chu, body: { c, id, data } })).status, 200);
      await ghi('settings', 'branches', { list: [{ id: 'cn1', name: 'Chi nhánh thử' }], at: 1 });
      await ghi('partners', 'n1', { kind: 'customer', name: 'Cô Tư', same: 'g', at: 1 });
      await ghi('partners', 'n2', { kind: 'customer', name: 'Cô Tư nhánh', same: 'g', br: 'cn1', ob: 5000, at: 1 });
      await t.page.waitForFunction(() => window.__kamy.RAW.PA.n2 && window.__kamy.RAW.PA.n1);
      await t.page.evaluate(() => window.__kamy.partnerView('n1'));
      const dem = q => t.page.locator('#sh ' + q).count();
      assert.deepEqual([await dem('.lkb'), await dem('[data-lkdel]'), await dem('[data-lkadd]')], [khung, nut, nut], rights.join());
      assert.deepEqual(t.app.errors, []);
    } finally { await t.done(); }
  }
});
