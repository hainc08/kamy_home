// CR-034: giao diện của vai Quản lý, Kế toán, Chỉ xem kho.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, admin, taoTk, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop } from './seed.mjs';

async function shop(fn) {
  const s = await startServer(), apps = [];
  try {
    const ad = await admin(s); await seedShop(s, ad); const chu = (await taoTk(s, ad, { username: 'chushop', role: 'owner' })).cookie;
    const mo = async (cookie, opts) => { const a = await openApp(s.url, { cookie, ...opts }); apps.push(a); a.page.setDefaultTimeout(8000); return a.page; };
    await fn({ s, ad, chu, mo, tk: (username, role) => taoTk(s, chu, { username, role }) });
    for (const a of apps) assert.deepEqual(a.errors.filter((e) => !/^requestfailed .*\/api\/events$/.test(e)), []); // tải lại trang thì kết nối cũ bị ngắt
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
const MAN = ['nhap', 'ban', 'thuchi', 'bangiao', 'khach', 'don', 'baocao', 'nhanvien'];
const thay = (p) => p.evaluate((M) => M.filter((v) => { const b = document.querySelector(`#nav [data-v=${v}]`) || document.querySelector(`.go2 [data-go=${v}]`); return b && !b.hidden; }), MAN);

test('quản lý thấy mọi màn trừ Tài khoản, gõ thẳng địa chỉ cũng về Kho', () => shop(async ({ mo, tk }) => {
  const p = await mo((await tk('quanly', 'manager')).cookie); await p.waitForFunction(() => /quản lý/.test(document.querySelector('#who').textContent));
  assert.deepEqual(await thay(p), MAN.filter((v) => v !== 'nhanvien'));
  await p.evaluate(() => window.__kamy.go('nhanvien')); await p.waitForSelector('#v-kho.on');
  assert.equal(await p.evaluate(() => /Tài khoản nhân viên, phân quyền/.test(document.body.innerText)), false);
}));

test('kế toán: thấy khách, phiếu, thu chi, báo cáo; không có nhập, bán', () => shop(async ({ mo, tk }) => {
  const p = await mo((await tk('ketoan', 'accountant')).cookie); await p.waitForFunction(() => /kế toán/.test(document.querySelector('#who').textContent));
  const T = await thay(p); for (const v of ['khach', 'don', 'baocao', 'thuchi']) assert.ok(T.includes(v), v); for (const v of ['nhap', 'ban', 'nhanvien']) assert.ok(!T.includes(v), v);
}));

test('chỉ xem kho: chỉ màn Kho, thấy tồn và giá lẻ, không giá vốn, không nút ghi, không lời nhắc chưa được cấp quyền', () => shop(async ({ mo, tk }) => {
  const p = await mo((await tk('xemkho', 'viewer')).cookie, { viewport: { width: 390, height: 844 } }); await p.waitForSelector('#klist [data-fab]');
  assert.deepEqual(await thay(p), []); assert.equal(await p.isVisible('#pend'), false);
  assert.doesNotMatch(await p.innerText('#v-kho'), /vốn/i); for (const x of ['#fnew', '#fkk', '#fob', '#gear']) assert.equal(await p.isVisible(x), false, x);
  await p.click('#klist [data-fab]'); await p.waitForSelector('#sh h2'); assert.doesNotMatch(await p.innerText('#sh'), /vốn/i);
  assert.equal(await p.locator('#sh [data-edit],#sh [data-sell],#sh [data-buy],#sh [data-kk],#sh [data-qadj],#sh [data-stop]').count(), 0);
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy; return [Object.keys(k.RAW.PA).length, k.RAW.MV.length, k.RAW.PY.length]; }), [0, 0, 0]);
}));

test('màn Tài khoản: chủ shop chọn được ba vai mới; Quản lý, Chỉ xem kho không có ô tích quyền', () => shop(async ({ s, chu, mo }) => {
  const p = await mo(chu); await p.click('#nav [data-v="nhanvien"]'); await p.click('#tkb [data-new]');
  for (const [k, v] of [['#tk-user', 'xem1'], ['#tk-name', 'Người Xem'], ['#tk-pw', '123456']]) await p.fill('#sh ' + k, v);
  await p.selectOption('#sh #tk-role', 'viewer'); assert.match(await p.innerText('#sh [data-rh]'), /Kho/); await p.click('#sh [data-create]'); await p.click('#tkb [data-tk]:has-text("Người Xem")');
  assert.equal(await p.locator('#tkb [data-rk]').count(), 0); await p.selectOption('#tkb #tk-role', 'manager'); assert.equal(await p.locator('#tkb [data-rk]').count(), 0);
  await p.selectOption('#tkb #tk-role', 'accountant'); assert.deepEqual(await p.$$eval('#tkb [data-rk]:checked', (L) => L.map((x) => x.dataset.rk).sort()), ['d_view', 'e_edit', 'k_cost', 'p_edit', 'p_pay', 'p_view', 'r_view']);
  await p.click('#tkb [data-blk="quyen"] [data-ok]'); await p.waitForFunction(() => /Đã lưu quyền/.test(document.querySelector('#toast').textContent));
  assert.equal((await api(s.url, '/api/accounts', { cookie: chu })).json.list.find((a) => a.username === 'xem1').role, 'accountant');
}));

test('chỉ xem kho: không có nút, lời nhắc cho việc không làm được; bỏ nháp cũ; ẩn app thì ngắt kết nối', () => shop(async ({ s, ad, mo, tk }) => {
  const v = await tk('xemkho', 'viewer'), p = await mo(v.cookie, { viewport: { width: 390, height: 844 } }); await p.waitForSelector('#klist [data-fab]');
  assert.equal(await p.isVisible('#kf [data-f="re"]'), false, 'Nên nhập cần số bán'); assert.equal(await p.isVisible('#khint'), false); assert.equal(await p.isVisible('#kf [data-f="low"]'), true);
  assert.doesNotMatch(await p.innerText('#v-kho'), /bán cho/);
  await p.click('#help'); await p.waitForSelector('#sh h2'); assert.doesNotMatch(await p.innerText('#sh'), /Bàn giao: báo hàng|Sau khi lưu phiếu/); await p.evaluate(() => window.__kamy.go('kho'));
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify({ at: Date.now(), d: JSON.stringify({ v: 'ban', b: { BP: 'kh', SL: [{ fab: 'x' }] } }) })), 'kv_draft_' + v.uid);
  await p.reload(); await p.waitForSelector('#klist [data-fab]'); await p.waitForTimeout(600);
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), 'kv_draft_' + v.uid), null); assert.doesNotMatch(await p.textContent('#toast'), /đang làm dở/);
  assert.deepEqual(await p.evaluate(() => { const L = []; window.claude.live = (x) => L.push(x); for (const st of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: st, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } return L; }), [false, true]);
}));
