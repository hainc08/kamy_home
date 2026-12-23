// CR-021: chọn người giao lúc báo hàng, nhân viên bán và người giao tự lập đơn. CR-020: dọn tin nhắn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn, { crew = true } = {}) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' }), ban = await taoTk(s, ad, { username: 'banhang' });
    const giao = crew ? await taoTk(s, ad, { username: 'giao1', role: 'shipper' }) : null;
    const put = async (c, id, data, ck = ad, more) => { const r = await api(s.url, '/api/set', { cookie: ck, body: { c, id, data, ...more } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen', 'Trắng'], cost: 40000, price: 60000 });
    for (const [id, color, n, left] of [['r1', 'Đen', 1, 50], ['r2', 'Đen', 2, 30], ['r3', 'Trắng', 3, 20]]) await put('rolls', id, { fab: 'f1', color, lot: 'L1', n, len: left, left, cost: 40000, unit: 'm', at: n });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1', at: 1 });
    const moApp = async (ck, viewport = { width: 375, height: 800 }) => { const a = await openApp(s.url, { cookie: ck, viewport }); mo.push(a); return a.page; };
    const bao = async (p, qty = '10') => {
      await p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()); await p.click('#hdv'); await p.click('#dvnew'); await p.waitForSelector('#v-ban.dv');
      await p.selectOption('#bpart', 'kh'); await p.evaluate((qty) => { window.__kamy.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty, roll: 'r1', sel: [], price: '' }]; window.__kamy.renderBan(); }, qty);
    };
    const don1 = (p) => p.evaluate(() => Object.values(window.__kamy.RAW.DL)[0]);
    await fn({ s, ad, chu, ban, giao, put, moApp, bao, don1 });
    for (const a of mo) assert.deepEqual(a.errors.filter((e) => !/40[0-9]|requestfailed .*\/api\/(events$|deliv\/)|ERR_FAILED/.test(e)), []);
  } finally { for (const a of mo) await a.close(); await s.stop(); }
}
// CR-024: đơn người giao phải có kênh bán
const guiK = async (p) => { if (await p.locator('#wf-k').count() && !(await p.inputValue('#wf-k'))) await p.selectOption('#wf-k', 'Zalo'); await p.click('#wk-f [data-wfs]'); };
const co = (p, re, sel) => p.waitForFunction(([r, q]) => new RegExp(r).test(document.querySelector(q)?.innerText || ''), [re.source, sel]);

test('báo hàng chưa chọn người giao thì không lưu được, bấm vào câu nhắc là tới ô; Shop tự giao thì đơn nằm nhóm riêng và chốt một bước', () => shop(async ({ chu, moApp, bao, don1 }) => {
  const p = await moApp(chu.cookie); await bao(p);
  assert.deepEqual(await p.$$eval('#dv-w option', (L) => L.map((o) => o.textContent)), ['— Chọn người giao —', 'Shop tự giao', 'giao1']);
  await p.click('#bsave'); assert.match(await p.innerText('#bmiss'), /Chưa chọn người giao/); assert.equal(await don1(p), undefined);
  await p.selectOption('#dv-w', '@shop'); await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  assert.equal((await don1(p)).shop, 1); assert.match(await p.innerText('#dv-open'), /Shop tự giao/i); assert.doesNotMatch(await p.innerText('#dv-open'), /Chưa giao cho ai/i);
  await p.click('#dv-open [data-dvo]'); assert.equal(await p.inputValue('#dv-as'), '@shop'); assert.equal(await p.locator('#sh [data-dvb="close"]').count(), 1);
}));

test('nhân viên bán tự giao: không ô giá, kho trừ ngay, chủ shop điền giá rồi chốt; chi nhánh thì không có lựa chọn này', () => shop(async ({ chu, ban, moApp, bao, don1 }) => {
  const p = await moApp(ban.cookie); await bao(p, '12,5');
  assert.deepEqual(await p.$$eval('#dv-w option', (L) => L.map((o) => o.value)).then((L) => L.slice(0, 3)), ['', '@me', '@shop']);
  await p.selectOption('#dv-w', '@me'); await co(p, /trừ ngay/, '#dvn'); assert.equal(await p.innerText('#bsave'), 'Đã giao, gửi chủ shop');
  assert.equal(await p.locator('#v-ban .lpr:visible').count(), 0);
  await p.click('#bmode [data-bm="tr"]'); assert.equal(await p.locator('#dv-w option[value="@me"]').count(), 0); assert.equal(await p.inputValue('#dv-w'), '');
  await p.click('#bmode [data-bm="sale"]'); await p.selectOption('#bpart', 'kh'); await p.selectOption('#dv-w', '@me'); await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  const d = await don1(p); assert.deepEqual([d.st, d.whoName, d.phone], ['sent', 'banhang', '0900000101']);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 37.5); await co(p, /chờ chủ shop chốt|CHỜ CHỦ SHOP CHỐT/, '#dv-open');
  const q = await moApp(chu.cookie); await q.click('#hdv'); await q.click('#dv-open [data-dvo]'); await co(q, /Tự giao hàng/, '#sh'); await q.click('#sh [data-dvb="close"]'); await q.waitForSelector('#v-ban.dvc');
  await q.evaluate(() => { window.__kamy.SL[0].price = '70000'; window.__kamy.renderBan(); }); await q.click('#bsave'); await q.waitForSelector('#sh [data-sv]'); await q.click('#sh [data-sv]'); await q.waitForSelector('#sh .okb');
  assert.deepEqual(await q.evaluate(() => [window.__kamy.balance('kh'), window.__kamy.RAW.RL.r1.left, Object.values(window.__kamy.RAW.DL)[0].st]), [875000, 37.5, 'done']);
}));

test('shop chưa có tài khoản giao: chủ shop không thấy ô người giao; nhân viên bán mặc định Shop tự giao', () => shop(async ({ chu, ban, moApp, bao, don1 }) => {
  const p = await moApp(chu.cookie); await bao(p); assert.equal(await p.locator('#dv-w').count(), 0);
  const b = await moApp(ban.cookie); await bao(b); assert.equal(await b.inputValue('#dv-w'), '@shop'); await b.click('#bsave'); await b.waitForSelector('#v-bangiao.on'); assert.equal((await don1(b)).st, 'wait');
}, { crew: false }));

test('người giao lập đơn: tìm khách, chọn vải, máy tự lấy cây; thiếu gì báo nấy; gửi xong đơn ở phần đã giao', () => shop(async ({ s, ad, giao, moApp }) => {
  const p = await moApp(giao.cookie); assert.equal(await p.locator('#wk-f:visible').count(), 0);
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]');
  assert.doesNotMatch(await p.innerText('#wk-f'), /40[.,]?000|60[.,]?000|0900/);
  await guiK(p); await co(p, /Chưa có khách hàng/, '#wk-f [role="alert"]');
  await p.fill('#wk-f [data-f="cust"]', 'khach'); await p.click('#wk-f [data-c="kh"]'); assert.equal(await p.inputValue('#wk-f [data-f="cust"]'), 'Khách Thử');
  await p.selectOption('#wk-f [data-l="fab"]', 'f1'); await p.selectOption('#wk-f [data-l="color"]', 'Đen'); await p.fill('#wk-f [data-l="qty"]', '90'); await guiK(p);
  await co(p, /chỉ còn 80/, '#wk-f [role="alert"]'); assert.equal(await p.inputValue('#wk-f [data-l="qty"]'), '90');
  await p.fill('#wk-f [data-l="qty"]', '60'); await p.click('#wk-f [data-wfa]');
  await p.selectOption('#wk-f [data-i="1"] [data-l="fab"]', 'f1'); await p.selectOption('#wk-f [data-i="1"] [data-l="color"]', 'Trắng'); await p.selectOption('#wk-f [data-i="1"] [data-l="roll"]', 'r3'); assert.equal(await p.inputValue('#wk-f [data-i="1"] [data-l="qty"]'), '20');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'không tràn ngang');
  await guiK(p); await p.waitForSelector('#sh2 button'); await co(p, /80 m[\s\S]*Khách Thử/, '#sh2'); await p.click('#sh2 [data-y]');
  await p.waitForSelector('#wk-l .wk.ok'); assert.match(await p.innerText('#wk-l'), /Khách Thử/); assert.equal(await p.locator('#wk-f:visible').count(), 0);
  const t = await openApp(s.url, { cookie: ad }); try { assert.deepEqual(await t.page.evaluate(() => ['r1', 'r2', 'r3'].map((r) => window.__kamy.RAW.RL[r].left)), [20, 0, 0]); } finally { await t.close(); }
}));

test('người giao gõ khách mới; trùng tên khách nơi khác thì báo, giữ nguyên phần đã gõ; bỏ thì đóng', () => shop(async ({ put, giao, moApp }) => {
  await put('partners', 'k2', { kind: 'customer', name: 'Khách Xa', br: 'b1', at: 1 }); await put('partners', 'ncc', { kind: 'supplier', name: 'Nhà Cung Cấp', at: 1 });
  const p = await moApp(giao.cookie), gui = async () => { await guiK(p); await p.click('#sh2 [data-y]'); };
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-f="cust"]'); await p.fill('#wk-f [data-f="cust"]', 'Khách Xa'); await p.selectOption('#wk-f [data-l="fab"]', 'f1'); await p.selectOption('#wk-f [data-l="color"]', 'Đen'); await p.fill('#wk-f [data-l="qty"]', '5');
  await guiK(p); await co(p, /thuộc Chi nhánh Thử/, '#wk-f [data-cl]'); await co(p, /thuộc Chi nhánh Thử/, '#wk-f [role="alert"]'); assert.equal(await p.inputValue('#wk-f [data-l="qty"]'), '5');
  await p.fill('#wk-f [data-f="cust"]', 'Nhà Cung Cấp'); await gui(); await co(p, /Tên này đã có trong sổ/, '#wk-f [role="alert"]');
  await p.fill('#wk-f [data-f="cust"]', 'Anh Mới'); await gui(); await p.waitForSelector('#wk-l .wk.ok'); assert.match(await p.innerText('#wk-l'), /Anh Mới/);
  await p.click('#wk-new'); await p.waitForSelector('#wk-f [data-wfx]'); await p.click('#wk-f [data-wfx]'); assert.equal(await p.locator('#wk-f:visible').count(), 0);
}));

test('dọn tin nhắn: chủ shop xóa hết thì máy khác trống ngay, đặt hạn tự xóa nhớ được; nhân viên không thấy nút', () => shop(async ({ chu, ban, put, moApp }) => {
  await put('chat', 't1', { text: 'Tin thử một' }, ban.cookie);
  const p = await moApp(chu.cookie), b = await moApp(ban.cookie), vao = async (x) => { await x.click('#hdv'); await x.click('#dvtab [data-dvt="chat"]'); };
  await vao(p); await vao(b); assert.match(await b.innerText('#chl'), /Tin thử một/); assert.equal(await b.locator('#chw:visible').count(), 0);
  await p.click('#chw summary'); await p.selectOption('#chk', '7'); await co(p, /sau 7 ngày/, '#toast'); await b.waitForTimeout(100);
  await p.click('#cha'); await co(p, /đơn, phiếu, kho, tiền giữ nguyên/, '#sh2'); await p.click('#sh2 [data-y]');
  for (const x of [p, b]) await co(x, /Chưa có tin nhắn/, '#chl'); await p.reload(); await p.waitForFunction(() => window.__kamy?.loaded); await p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()); await vao(p); assert.equal(await p.inputValue('#chk'), '7');
}));

/** Server đã ghi nhưng trả lời không về tới máy. */
const rot = (p) => p.route('**/api/deliv/*', async (r) => { await r.fetch(); await r.abort(); }, { times: 1 });
test('rớt mạng lúc gửi rồi sửa, gửi lại: không sinh đơn thứ hai, nói rõ đơn đã gửi từ trước', () => shop(async ({ ban, giao, moApp, bao }) => {
  const p = await moApp(ban.cookie), dem = () => p.evaluate(() => [Object.keys(window.__kamy.RAW.DL).length, window.__kamy.RAW.RL.r1.left]);
  await bao(p); await p.selectOption('#dv-w', '@me'); await rot(p); await p.click('#bsave'); await co(p, /Chưa lưu được/, '#toast'); await p.waitForFunction(() => Object.keys(window.__kamy.RAW.DL).length === 1);
  await p.selectOption('#dv-w', '@shop'); await p.evaluate(() => { window.__kamy.SL[0].qty = '15'; }); await p.click('#bsave'); await co(p, /đã gửi từ lần trước/, '#toast'); await p.waitForSelector('#v-bangiao.on'); assert.deepEqual(await dem(), [1, 40]);
  const g = await moApp(giao.cookie); await g.click('#wk-new'); await g.fill('#wf-c', 'Khách Thử'); await g.selectOption('#wf-f0', 'f1'); await g.selectOption('#wf-m0', 'Trắng'); await g.fill('#wf-q0', '4'); await rot(g);
  await guiK(g); await g.click('#sh2 [data-y]'); await g.waitForSelector('#wk-f [role="alert"]:not([hidden])'); await g.waitForFunction(() => document.querySelector('#wk-l .wk.ok'));
  await g.fill('#wf-q0', '6'); await guiK(g); await co(g, /đã gửi từ lần trước/, '#toast'); assert.equal(await g.locator('#wk-f:visible').count(), 0); await p.waitForFunction(() => window.__kamy.RAW.RL.r3.left === 16);
}));

test('trả lại đơn nhân viên bán tự giao: câu hỏi nói đúng là đơn về Chưa giao cho ai; máy người giao không tự lấy cây mất số', () => shop(async ({ s, chu, ban, giao, put, moApp }) => {
  await api(s.url, '/api/deliv/s1', { cookie: ban.cookie, body: { act: 'self', partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'r1', qty: 5 }] }] } });
  const p = await moApp(chu.cookie); await p.click('#hdv'); await p.click('#dv-open [data-dvo="s1"]'); assert.doesNotMatch(await p.innerText('#sh [data-dvb="back"]'), /người giao/); await p.click('#sh [data-dvb="back"]'); await co(p, /Chưa giao cho ai/, '#sh2');
  await put('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 30, cost: 40000, unit: 'm', at: 2, lost: 1 });
  const g = await moApp(giao.cookie); await g.click('#wk-new'); await g.fill('#wf-c', 'Khách Thử'); await g.selectOption('#wf-f0', 'f1'); await g.selectOption('#wf-m0', 'Đen'); await g.fill('#wf-q0', '10'); await guiK(g); await g.click('#sh2 [data-y]'); await g.waitForSelector('#wk-l .wk.ok');
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 35 && window.__kamy.RAW.RL.r2.left === 30);
}));

const dien = async (g, q) => { await g.fill('#wf-c', 'Khách Thử'); await g.selectOption('#wf-f0', 'f1'); await g.selectOption('#wf-m0', 'Đen'); await g.fill('#wf-q0', q); };
const lai = async (g) => { await g.reload(); await g.waitForFunction(() => window.__kamy?.loaded); };
test('người giao đang lập đơn mà tải lại trang: còn nguyên phần đã gõ; gửi xong hoặc bỏ thì không hiện lại', () => shop(async ({ giao, moApp }) => {
  const g = await moApp(giao.cookie); await g.click('#wk-new'); await dien(g, '7,5'); await g.fill('#wf-n', 'Giao tối');
  await lai(g); await g.waitForSelector('#wf-q0'); await co(g, /Đã mở lại đơn đang lập dở/, '#toast');
  assert.deepEqual(await g.evaluate(() => ['wf-c', 'wf-f0', 'wf-m0', 'wf-q0', 'wf-n'].map((i) => document.getElementById(i).value)), ['Khách Thử', 'f1', 'Đen', '7,5', 'Giao tối']);
  await guiK(g); await g.click('#sh2 [data-y]'); await g.waitForSelector('#wk-l .wk.ok'); await lai(g); await g.waitForSelector('#wk-l .wk.ok'); await g.waitForTimeout(400); assert.equal(await g.locator('#wk-f:visible').count(), 0);
  await g.click('#wk-new'); await dien(g, '3'); await g.click('[data-wfx]'); await g.click('#sh2 [data-y]'); await lai(g); await g.waitForTimeout(400); assert.equal(await g.locator('#wk-f:visible').count(), 0);
}));

test('đơn đã tới server mà rớt trả lời, rồi tải lại trang: không mở lại nháp, không gửi hai lần; cây trong nháp đã hết thì bỏ chọn cây', () => shop(async ({ s, ad, giao, put, moApp }) => {
  const g = await moApp(giao.cookie); await g.click('#wk-new'); await dien(g, '5'); await rot(g); await guiK(g); await g.click('#sh2 [data-y]'); await g.waitForSelector('#wk-f [role="alert"]:not([hidden])');
  await lai(g); await co(g, /đã gửi từ lần trước/, '#toast'); assert.equal(await g.locator('#wk-f:visible').count(), 0);
  await g.click('#wk-new'); await dien(g, '5'); await g.selectOption('#wf-r0', 'r2'); assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c: 'rolls', id: 'r2', data: { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 0, cost: 1, unit: 'm', at: 2 } } })).status, 200);
  await lai(g); await g.waitForSelector('#wf-r0'); assert.deepEqual([await g.inputValue('#wf-r0'), await g.inputValue('#wf-q0')], ['', '25']);
}));

test('người giao lấy vào hàng đang giữ, đang chờ giao: có câu nhắc, vẫn gửi được', () => shop(async ({ giao, put, moApp }) => {
  await put('holds', 'h1', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 60 }], at: 1 });
  const g = await moApp(giao.cookie); await g.click('#wk-new'); await dien(g, '20'); assert.equal((await g.innerText('#wk-f [data-wn]')).trim(), '');
  await g.fill('#wf-q0', '21'); await co(g, /đang giữ hoặc chờ giao[\s\S]*60 m/, '#wk-f [data-wn]');
  await guiK(g); await g.click('#sh2 [data-y]'); await g.waitForSelector('#wk-l .wk.ok');
}));
