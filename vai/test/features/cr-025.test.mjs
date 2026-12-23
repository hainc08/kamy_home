// CR-025: trang chủ có nút to Nhập vải, Bán vải; Thu chi, Bàn giao vào thanh menu; kênh bán người giao có sẵn; bỏ khổ vải.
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
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', width: '1m6', colors: ['Đen'], cost: 40000, price: 60000 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', at: 1 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1', at: 1 });
    const moApp = async (ck, viewport = { width: 390, height: 844 }) => { const a = await openApp(s.url, { cookie: ck, viewport }); mo.push(a); a.page.setDefaultTimeout(8000); return a.page; };
    const db = (c) => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    await fn({ s, ad, chu, giao, moApp, db });
    for (const a of mo) assert.deepEqual(a.errors.filter((e) => !/40[0-9]|requestfailed|ERR_FAILED/.test(e)), []);
  } finally { for (const a of mo) await a.close(); await s.stop(); }
}
const navs = (p) => p.$$eval('#nav button', (L) => L.filter((b) => b.offsetParent).map((b) => b.dataset.v));

test('trang chủ: nút to Nhập vải, Bán vải ở đầu; thanh menu có Thu chi, Bàn giao ở chỗ cũ (điện thoại và máy tính)', () => shop(async ({ chu, moApp }) => {
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const p = await moApp(chu.cookie, vp);
    assert.deepEqual(await p.$$eval('#v-kho .go2 button', (L) => L.filter((b) => b.offsetParent).map((b) => b.textContent.trim())), ['⬇ Nhập vải', '✂ Bán vải', '🏪 Chi nhánh cửa hàng']);
    assert.deepEqual(await navs(p), ['kho', 'thuchi', 'bangiao', 'khach', 'don', 'baocao', 'nhanvien']);
    await p.click('#v-kho [data-go="ban"]'); await p.waitForSelector('#v-ban.on');
    await p.click('#nav [data-v="thuchi"]'); await p.waitForSelector('#v-thuchi.on');
    await p.click('#hdv'); await p.waitForSelector('#v-bangiao.on'); assert.match(await p.innerText('#hdv'), /Bàn giao/);
    await p.click('#nav [data-v="kho"]'); await p.click('#v-kho [data-go="nhap"]'); await p.waitForSelector('#v-nhap.on');
  }
}));

test('nhân viên chỉ có quyền nhập: thấy nút Nhập vải, không thấy Bán vải, Thu chi; Bàn giao vẫn có như trước (nhắn tin)', () => shop(async ({ s, ad, moApp }) => {
  const nv = await taoTk(s, ad, { username: 'nvnhap', rights: ['n_in'] });
  const p = await moApp(nv.cookie);
  assert.deepEqual(await p.$$eval('#v-kho .go2 button', (L) => L.filter((b) => b.offsetParent).map((b) => b.dataset.go)), ['nhap', undefined]);
  assert.equal(await p.evaluate(() => document.querySelector('#hbr').offsetTop === document.querySelector('.go2 [data-go=nhap]').offsetTop), true, 'Chi nhánh đứng cạnh Nhập vải, không để ô trống');
  assert.deepEqual((await navs(p)).filter((v) => ['thuchi', 'bangiao'].includes(v)), ['bangiao']);
}));

test('người giao lập đơn: kênh bán có sẵn Tại shop như màn Bán vải, gửi được không cần chọn; không còn khổ vải', () => shop(async ({ giao, moApp, db }) => {
  const p = await moApp(giao.cookie);
  await p.fill('#wk-q', 'k01'); await p.waitForFunction(() => /K01 Kate/.test(document.querySelector('#wk-sr').innerText));
  assert.doesNotMatch(await p.innerText('#wk-sr'), /Khổ|1m6/);
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]');
  assert.equal(await p.inputValue('#wf-k'), 'Tại shop');
  await p.fill('#wf-c', 'Khách Thử'); await p.selectOption('#wf-f0', 'f1'); await p.fill('#wf-q0', '5');
  assert.doesNotMatch(await p.innerText('#wk-f'), /Khổ|1m6/);
  await p.click('#wk-f [data-wfs]'); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => !document.querySelector('#wk-f:not([hidden])'));
  assert.equal(Object.values(db('deliv'))[0].chan, 'Tại shop');
}));
