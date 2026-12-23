// CR-001 ý 3: ngôn ngữ phiếu bán (Việt, Anh, Trung) và cỡ chữ màn Bán vải (spec 4.9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

test('phiếu bán theo ngôn ngữ và cỡ chữ trong Cài đặt, phiếu nhập giữ tiếng Việt', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
  const at = Date.UTC(2026, 11, 1, 3);
  await put('fabrics', 'f1', { code: 'K01', name: 'Kate lụa', unit: 'm', price: 50000 });
  await put('partners', 'k1', { kind: 'customer', name: 'Khách Thử', phone: '0900000000' });
  await put('moves', 'mv1', { type: 'out', no: 'B0001', at, partner: 'k1', by: 'Chủ', sub: 700000, disc: 75000, total: 625000, lines: [{ fab: 'f1', color: 'Đen', qty: 12.5, price: 56000, cuts: [{ qty: 12.5, whole: false }] }] });
  await put('moves', 'mv2', { type: 'in', no: 'N0001', at, total: 100000, lines: [{ fab: 'f1', color: 'Đen', qty: 2, price: 50000, lens: [1, 1] }] });
  const app = await openApp(s.url, { viewport: { width: 420, height: 900 } });
  try {
    const p = app.page;
    const slip = (id) => p.evaluate(id => window.__kamy.slipText(window.__kamy.MV.find(m => m.id === id), id), id);
    const setUp = async (lang, size) => {
      await p.click('#gear');
      await p.selectOption('#st-lg', lang);
      await p.locator('#st-fs').fill(String(size));
      assert.equal(await p.textContent('#st-fsv'), size + '%');
      await p.click('#sh [data-sv]');
      await p.waitForFunction(l => window.__kamy.SHOP.saleLang === l && !document.querySelector('#ov').classList.contains('on'), lang);
    };
    const vi = await slip('mv1'), nhap = await slip('mv2');
    assert.match(vi, /PHIẾU TẠM TÍNH B0001/);

    await setUp('en', 130);
    const en = await slip('mv1');
    for (const r of [/PRO FORMA INVOICE B0001/, /Customer: Khách Thử/, /Subtotal: 700\.000 VND/, /TOTAL: 625\.000 VND/, /cut 12,5 from 1 roll/]) assert.match(en, r);
    assert.doesNotMatch(en, /Khách:|Tiền hàng|Đã trả/);
    assert.equal(await slip('mv2'), nhap, 'phiếu nhập không đổi');
    await p.evaluate(() => window.__kamy.slipView('mv1'));
    await p.waitForSelector('#sh .inv');
    assert.equal(await p.evaluate(() => document.querySelector('#sh .inv').style.zoom), '1.3');
    await p.click('#sh [data-x]');
    const spec = await p.evaluate(() => { const S = window.__kamy.slipSpec('mv1', window.__kamy.MV.find(m => m.id === 'mv1')); return { lang: S.lang, fs: S.fs, title: S.title, html: window.__kamy.specHTML(S) }; });
    assert.deepEqual([spec.lang, spec.fs, spec.title], ['en', 1.3, 'PRO FORMA INVOICE']);
    assert.ok(spec.html.includes('Seller') && spec.html.includes('625.000 VND'));
    assert.equal(await p.evaluate(() => document.getElementById('v-ban').style.zoom), '1.3');

    await setUp('zh', 100);
    const zh = await slip('mv1');
    for (const r of [/临时结算单 B0001/, /12,5 米/, /合计: 625\.000 VND/]) assert.match(zh, r);
    assert.equal(await p.evaluate(() => document.getElementById('v-ban').style.zoom), '');

    await setUp('vi', 100);
    assert.equal(await slip('mv1'), vi, 'về tiếng Việt giống hệt ban đầu');
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});
