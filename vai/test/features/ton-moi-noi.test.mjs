// CR-010: danh sách Kho và trang mã vải hiện tổng hàng ở mọi nơi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function mo(cn, fn) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } }); let app;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
  try {
    if (cn) await put('settings', 'branches', { list: [{ id: 'a', name: 'Chi nhánh A' }], at: 1 });
    for (const [id, code] of [['f', 'K01'], ['g', 'K02']]) await put('fabrics', id, { code, name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000 });
    const cay = (fab, left, o) => ({ fab, color: 'Đen', lot: 'L1', n: 1, len: 320, left, cost: 40000, unit: 'm', at: 1, ...o });
    await put('rolls', 'r1', cay('f', 270)); await put('rolls', 'r2', cay('f', 80, cn ? { br: 'a' } : {})); await put('rolls', 'r3', cay('g', 60, cn ? { br: 'a' } : {}));
    if (cn) await put('moves', 'm', { type: 'tr', no: 'CK1', to: 'a', st: 'wait', total: 0, cost: 1, at: 5, lines: [{ fab: 'f', color: 'Đen', qty: 50, cost: 1, cuts: [{ roll: 'r1', qty: 50, cost: 1 }] }] });
    app = await openApp(s.url, { viewport: { width: 390, height: 844 } });
    await fn(app.page); assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
}
const chu = (p, sel) => p.innerText(sel).then(t => t.replace(/\s+/g, ' '));

test('cửa hàng chính và chi nhánh đều thấy tổng mọi nơi, gồm hàng đang chuyển', () => mo(true, async p => {
  for (const br of ['', 'a']) {
    if (br) { await p.evaluate(b => window.__kamy.brSet(b), br); await p.waitForFunction(() => window.__kamy.BR === 'a'); await p.waitForFunction(() => /cây · 80 m/.test(document.querySelector('[data-fab="f"] .tt').textContent)); }
    assert.equal(await chu(p, '[data-fab="f"] .alq'), '🏪 Cửa hàng chính 270 m · Chi nhánh A 80 m · Đang chuyển 50 m · Tổng 400 m', br);
    await p.evaluate(() => window.__kamy.fabView('f'));
    const t = await chu(p, '#sh');
    assert.match(t, /400 m tổng mọi nơi/); assert.match(t, /Đang chuyển/);
    assert.match(await chu(p, '#sh .alc tfoot'), /270 m.*80 m.*50 m.*400 m/);
    await p.click('#shbk');
    const rong = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(rong[0] <= rong[1], 'không tràn ngang');
  }
  await p.evaluate(() => window.__kamy.brSet('')); await p.waitForFunction(() => /Hết hàng/.test(document.querySelector('[data-fab="g"]').textContent));
  assert.equal(await chu(p, '[data-fab="g"] .alq'), '🏪 Chi nhánh A 60 m · Tổng 60 m');
}));

test('chưa có chi nhánh: trang Kho như cũ', () => mo(false, async p => {
  await p.waitForSelector('[data-fab="f"]'); assert.equal(await p.locator('.alq').count(), 0);
  await p.evaluate(() => window.__kamy.fabView('f')); assert.doesNotMatch(await p.innerText('#sh'), /mọi nơi/);
}));
