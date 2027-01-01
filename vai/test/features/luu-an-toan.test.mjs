// CR-041, CR-042: đọc lại số mét trước khi lưu, phiếu sửa dở, hàng giữ, ngày đã chốt, lỗi ngầm sau chốt sổ, ngày phiếu bán.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { api, startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, A, X, Y } from './seed.mjs';

const PIN = '2468', DAY = 864e5;
const vn = (t) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
async function shop(fn) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  let app;
  try {
    await seedShop(s);
    const set = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await set('settings', 'shop', { name: 'S', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    app = await openApp(s.url);
    await fn(app.page, { s, set, app });
    assert.deepEqual(app.errors.filter((e) => !/requestfailed .*\/api\/events/.test(e)), []); // test tự ngắt kênh nhận dữ liệu
  } finally { await app?.close(); await s.stop(); }
}
const fill = (p, o = {}) => p.evaluate(({ A, X, o }) => {
  const k = window.__kamy; k.go('ban'); k.BP = o.bp ?? X;
  k.SL = [{ fab: A, color: 'Đen', mode: 'cut', qty: '20', roll: '', sel: [], price: '60000', ...o.l }]; k.renderBan();
}, { A, X, o });
const toast = (p) => p.innerText('#toast');
const save = async (p) => { await p.click('#bsave'); await p.click('#sh [data-sv]'); };
const outs = (p) => p.evaluate(() => window.__kamy.MV.filter((m) => m.type === 'out'));

test('máy khác vừa bán bớt mà máy này chưa kịp nhận: báo đúng số còn lại, không lưu', () => shop(async (p, { set }) => {
  await fill(p); await p.evaluate(() => window.claude.live(false));
  await set('rolls', 'rollA1', { fab: A, color: 'Đen', n: 1, len: 100, left: 8, cost: 40000, unit: 'm', at: 1 });
  await save(p);
  await p.waitForFunction(() => /chỉ còn 8 m.*cần 20 m/.test(document.querySelector('#toast').textContent));
  assert.match(await toast(p), /A01 Đen/); assert.equal((await outs(p)).length, 0);
}));

test('bán lấn hàng đang giữ: không mật mã không lưu, có mật mã thì lưu', () => shop(async (p, { set }) => {
  await set('holds', 'h1', { status: 'open', partner: Y, at: 1, lines: [{ fab: A, color: 'Đen', mode: 'cut', qty: 90, sel: [] }] });
  await p.waitForFunction(() => Object.keys(window.__kamy.RAW.H).length === 1);
  await fill(p); await save(p); await p.waitForSelector('#gt-p');
  assert.match(await p.innerText('#sh2'), /đang giữ 90 m cho Khách Y/);
  await p.click('#sh2 [data-n]'); assert.equal((await outs(p)).length, 0);
  await p.click('#sh [data-sv]'); await p.waitForSelector('#ov2.on #gt-p'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
  await p.waitForSelector('#sh .okb'); assert.equal((await outs(p)).length, 1);
}));

test('ngày bán: phiếu và tiền thu ghi ngày đã chọn; không nhận ngày mai; lưu xong về hôm nay', () => shop(async (p) => {
  const q = vn(Date.now() - 2 * DAY), today = vn(Date.now());
  await fill(p); assert.equal(await p.inputValue('#bdate'), today);
  await p.fill('#bdate', vn(Date.now() + DAY)); await p.locator('#bdate').dispatchEvent('change');
  assert.equal(await p.inputValue('#bdate'), today);
  await p.fill('#bdate', q); await p.locator('#bdate').dispatchEvent('change');
  await p.click('#bsave'); assert.match(await p.innerText('#sh'), new RegExp(q.split('-').reverse().join('/')));
  await p.fill('#bp-pay', '100k'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  const [m] = await outs(p), y = await p.evaluate(() => window.__kamy.PY[0]);
  assert.equal(vn(m.at), q); assert.equal(y.at, m.at);
  await p.waitForFunction((t) => document.querySelector('#bdate').value === t, today);
}));

test('ngày đã chốt: bán ghi lùi vào đó phải có mật mã', () => shop(async (p, { set }) => {
  const t = Date.now() - 2 * DAY, k = vn(t).replaceAll('-', '');
  await set('closings', k, { date: k, at: t, counted: 0, sum: {} }); await p.waitForTimeout(200);
  await fill(p); await p.fill('#bdate', vn(t)); await p.locator('#bdate').dispatchEvent('change');
  await save(p); await p.waitForSelector('#gt-p'); assert.match(await p.innerText('#sh2'), /đã chốt sổ/);
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#sh .okb');
  // sửa, hủy phiếu của ngày đã chốt: hộp mật mã nói rõ
  await p.click('#sh [data-cancel]'); assert.match(await p.innerText('#sh2'), /đã chốt sổ/);
}));

test('sửa dở: trang chủ báo đỏ; Sửa tiếp mở đúng phiếu, Đưa về như cũ trả lại nguyên trạng', () => shop(async (p) => {
  await fill(p); await p.click('#bsave'); await p.fill('#bp-pay', '100k'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  const before = await p.evaluate((X) => ({ b: window.__kamy.balance(X), q: window.__kamy.stockOf('fabA').q }), X);
  await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => !!window.__kamy.EDITNO); await p.evaluate(() => window.__kamy.edSwap()); // hủy phiếu cũ rồi mà chưa ghi được phiếu mới (CR-107)
  await p.evaluate(() => window.__kamy.go('kho')); assert.equal(await p.isHidden('#edw'), true, 'đang sửa trên máy này thì chưa báo');
  await p.evaluate(() => window.__kamy.go('ban')); await p.click('#bclear'); await p.click('#sh2 [data-y]');
  await p.evaluate(() => window.__kamy.go('kho')); await p.waitForSelector('#edw [data-edc]');
  assert.match(await p.innerText('#edw'), /Khách X/); assert.match(await p.innerText('#edw'), /1\.200\.000/);
  await p.click('#edw [data-edc]'); await p.waitForFunction(() => window.__kamy.SL[0].qty === '20');
  assert.equal(await p.evaluate(() => window.__kamy.BP), X); assert.equal(await p.isVisible('#bedit'), true);
  await p.click('#bclear'); await p.click('#sh2 [data-y]');
  await p.evaluate(() => window.__kamy.go('kho')); await p.click('#edw [data-edb]');
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await p.evaluate((X) => ({ b: window.__kamy.balance(X), q: window.__kamy.stockOf('fabA').q }), X), before);
  await p.evaluate(() => window.__kamy.go('kho')); await p.waitForFunction(() => document.querySelector('#edw').hidden);
}));

test('chốt sổ đang lưu mà chuyển màn: khung không bật lại; khung khác không chạy mã cũ', () => shop(async (p) => {
  await p.evaluate(() => window.__kamy.closeDay());
  await p.fill('#cd-c', '0'); let go; const wait = new Promise((r) => (go = r));
  await p.route('**/api/batch', async (r) => { await wait; await r.continue(); });
  await p.click('#sh [data-sv]'); await p.evaluate(() => document.querySelector('#nav [data-v=khach]').click()); go();
  await p.waitForFunction(() => /Đã chốt sổ/.test(document.querySelector('#toast').textContent)); await p.waitForTimeout(150);
  assert.equal(await p.locator('#ov.on').count(), 0);
  await p.evaluate(() => { window.__kamy.closeDay(); window.__kamy.holdView('x'); window.__kamy.payView('x'); });
  await p.evaluate((X) => window.__kamy.partnerView(X), X);
  await p.evaluate(() => { const i = document.createElement('input'); document.querySelector('#sh').append(i); i.dispatchEvent(new Event('input', { bubbles: true })); });
}));
