// CR-024: người giao tìm mã hàng xem tồn, vị trí (chỉ xem, không giá); kênh bán trên đơn giao, phiếu bán; khổ vải.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' }), giao = await taoTk(s, ad, { username: 'giao1', role: 'shipper' });
    const put = async (c, id, data) => { const r = await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', width: '1m6', colors: ['Đen', 'Trắng'], cost: 40000, price: 60000 });
    await put('fabrics', 'f2', { code: 'L22', name: 'Lụa', unit: 'm', colors: ['Kem'], cost: 41000, price: 61000 });
    for (const [id, color, n, left, br] of [['r1', 'Đen', 1, 50], ['r2', 'Đen', 2, 30], ['r3', 'Trắng', 3, 20], ['x1', 'Đen', 9, 25, 'b1'], ['l1', 'Kem', 1, 10]])
      await put('rolls', id, { fab: id === 'l1' ? 'f2' : 'f1', color, lot: 'L1', n, len: left, left, cost: 40000, unit: 'm', at: n, ...(br ? { br } : {}) });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1', at: 1 });
    await put('holds', 'h1', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 10 }], at: 1 });
    const moApp = async (ck) => { const a = await openApp(s.url, { cookie: ck, viewport: { width: 375, height: 800 } }); mo.push(a); a.page.setDefaultTimeout(8000); return a.page; };
    const db = (c) => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    await fn({ s, ad, chu, giao, put, moApp, db });
    for (const a of mo) assert.deepEqual(a.errors.filter((e) => !/40[0-9]|requestfailed|ERR_FAILED/.test(e)), []);
  } finally { for (const a of mo) await a.close(); await s.stop(); }
}
const co = (p, re, sel) => p.waitForFunction(([r, q]) => new RegExp(r).test(document.querySelector(q)?.innerText || ''), [re.source, sel]);

test('người giao tìm mã hàng: thấy từng màu còn bao nhiêu, ở nơi nào, lô, cây, đang giữ; không giá, không sửa được', () => shop(async ({ giao, moApp }) => {
  const p = await moApp(giao.cookie);
  await p.fill('#wk-q', 'k01'); await co(p, /K01 Kate/, '#wk-sr');
  const t = await p.innerText('#wk-sr');
  for (const re of [/Đen[\s\S]*còn 105 m/, /đang giữ, chờ giao 10 m/, /Cửa hàng chính[\s\S]*80 m/, /Chi nhánh Thử[\s\S]*25 m/, /Lô L1 · cây 1[^\n]*50 m/, /Trắng[\s\S]*20 m/]) assert.match(t, re);
  assert.doesNotMatch(t, /L22|Lụa|40[.,]?000|60[.,]?000/);
  assert.equal(await p.locator('#wk-sr button, #wk-sr input, #wk-sr select').count(), 0);
  await p.fill('#wk-q', 'lụa'); await co(p, /L22 Lụa[\s\S]*Kem[\s\S]*10 m/, '#wk-sr');
  await p.fill('#wk-q', 'zzz'); await co(p, /Không có mã nào/, '#wk-sr');
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]');
  assert.ok(await p.isVisible('#wk-q'));                       // lập đơn vẫn tìm được
}));

test('người giao lập đơn chọn kênh bán (CR-025: có sẵn, không bắt chọn); chủ shop chốt: kênh đi theo phiếu bán, công nợ theo giá chủ shop điền', () => shop(async ({ chu, giao, moApp, db }) => {
  const p = await moApp(giao.cookie);
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]');
  assert.deepEqual(await p.$$eval('#wf-k option', (L) => L.map((o) => o.textContent)), ['Tại shop', 'Zalo', 'Facebook', 'TikTok', 'Shopee', 'Khác']);
  await p.fill('#wf-c', 'Khách Thử'); await p.selectOption('#wf-f0', 'f1');
  await p.selectOption('#wf-m0', 'Đen'); await p.fill('#wf-q0', '12');
  await p.selectOption('#wf-k', 'Zalo'); await p.click('#wk-f [data-wfs]'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => !document.querySelector('#wk-f:not([hidden])'));
  const d = Object.values(db('deliv'))[0]; assert.deepEqual([d.chan, d.st], ['Zalo', 'sent']);
  const q = await moApp(chu.cookie); await q.click('#hdv'); await q.click('#dv-open [data-dvo]'); await q.click('#sh [data-dvb="close"]'); await q.waitForSelector('#v-ban.dvc');
  assert.equal(await q.inputValue('#bchan'), 'Zalo');
  await q.evaluate(() => { window.__kamy.SL.forEach((l) => { l.price = '70000'; }); window.__kamy.renderBan(); }); await q.click('#bsave'); await q.click('#sh [data-sv]'); await q.waitForSelector('#sh .okb');
  assert.match(await q.innerText('#sh'), /Kênh bán: Zalo/);
  const m = Object.values(db('moves')).find((x) => x.type === 'out'); assert.deepEqual([m.chan, m.total], ['Zalo', 840000]);
  assert.equal(await q.evaluate(() => window.__kamy.balance('kh')), 840000);
}));

test('bán thẳng: kênh mặc định Tại shop, chọn kênh khác được; danh sách kênh theo Cài đặt', () => shop(async ({ chu, put, moApp, db }) => {
  const q = await moApp(chu.cookie);
  await q.evaluate(() => window.__kamy.go('ban')); assert.equal(await q.inputValue('#bchan'), 'Tại shop');
  await q.selectOption('#bpart', 'kh'); await q.selectOption('#bchan', 'Facebook');
  await q.evaluate(() => { window.__kamy.SL = [{ fab: 'f1', color: 'Trắng', mode: 'cut', qty: '2', roll: 'r3', sel: [], price: '65000' }]; window.__kamy.renderBan(); });
  assert.equal(await q.inputValue('#bchan'), 'Facebook');
  await q.click('#bsave'); await q.click('#sh [data-sv]'); await q.waitForSelector('#sh .okb');
  assert.equal(Object.values(db('moves')).find((x) => x.type === 'out').chan, 'Facebook');
  await q.evaluate(() => document.querySelector('#ov.on') && document.querySelector('#ov').click());
  await q.waitForFunction(() => document.querySelector('#bchan').value === 'Tại shop');
  await put('settings', 'shop', { name: 'Shop', chans: ['Tại shop', 'Live'] });
  await q.waitForFunction(() => [...document.querySelectorAll('#bchan option')].map((o) => o.value).join() === 'Tại shop,Live');
}));

test('Cài đặt: chủ shop sửa danh sách kênh bán (cách nhau dấu phẩy), để trống thì về 6 kênh mặc định', () => shop(async ({ chu, moApp, db }) => {
  const q = await moApp(chu.cookie);
  await q.click('#gear'); assert.equal(await q.inputValue('#st-ch'), 'Tại shop, Zalo, Facebook, TikTok, Shopee, Khác');
  await q.fill('#st-ch', ' Tại shop , Live,, Zalo ,Live'); await q.click('#sh [data-sv]'); await q.evaluate(() => window.__kamy.go('ban'));
  await q.waitForFunction(() => [...document.querySelectorAll('#bchan option')].map((o) => o.value).join() === 'Tại shop,Live,Zalo');
  assert.deepEqual(db('settings').shop.chans, ['Tại shop', 'Live', 'Zalo']);
  await q.click('#gear'); await q.fill('#st-ch', ''); await q.click('#sh [data-sv]');
  await q.waitForFunction(() => document.querySelectorAll('#bchan option').length === 6);
}));

test('kênh bán không mất khi tải lại trang hoặc mở lại phiếu lỗi; giữ hàng xong thì phiếu sau về kênh mặc định', () => shop(async ({ chu, moApp }) => {
  const q = await moApp(chu.cookie);
  await q.evaluate(() => window.__kamy.go('ban'));
  assert.equal(await q.evaluate(() => { const k = window.__kamy; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '2', roll: 'r1', sel: [], price: '' }]; k.BCH = 'Zalo'; const s = k.dSnap(); k.BCH = ''; k.dPut(JSON.parse(s)); return k.BCH; }), 'Zalo');
  await q.selectOption('#bpart', 'kh'); await q.evaluate(() => { window.__kamy.SL = [{ fab: 'f1', color: 'Trắng', mode: 'cut', qty: '2', roll: 'r3', sel: [], price: '65000' }]; window.__kamy.BCH = 'Shopee'; window.__kamy.renderBan(); });
  await q.click('#bhold'); await q.click('#sh [data-sv]'); await q.waitForFunction(() => Object.keys(window.__kamy.RAW.H).length === 2);
  await q.waitForFunction(() => document.querySelector('#bchan').value === 'Tại shop');
}));

test('người giao gửi đơn xong: ô tìm mã thấy ngay số còn mới, không đợi 60 giây', () => shop(async ({ giao, moApp }) => {
  const p = await moApp(giao.cookie);
  await p.fill('#wk-q', 'k01'); await co(p, /Lô L1 · cây 1: 50 m/, '#wk-sr');
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]');
  await p.fill('#wf-c', 'Khách Thử'); await p.selectOption('#wf-k', 'Zalo'); await p.selectOption('#wf-f0', 'f1'); await p.selectOption('#wf-m0', 'Đen'); await p.selectOption('#wf-r0', 'r1'); await p.fill('#wf-q0', '12');
  await p.click('#wk-f [data-wfs]'); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => !document.querySelector('#wk-f:not([hidden])'));
  await p.fill('#wk-q', ''); await p.fill('#wk-q', 'k01'); await co(p, /Lô L1 · cây 1: 38 m/, '#wk-sr');
}));
