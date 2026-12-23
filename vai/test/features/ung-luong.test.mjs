// CR-036: ô Ứng lương trong khung Lương nhân viên.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
const nhapPin = async (p) => { await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
async function shop(fn, ex = {}) {
  const s = await startServer(); let a;
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200);
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'costs', { items: [], staff: { _: { days: 30, list: [{ name: 'Hoa', sal: 6000000 }, { name: 'Lan', sal: 1000000 }] } } });
    for (const [id, d] of Object.entries(ex)) await put('expenses', id, d);
    a = await openApp(s.url, { cookie: chu.cookie, viewport: { width: 390, height: 844 } }); const p = a.page; p.setDefaultTimeout(8000); p.ghi = (id, d) => put('expenses', id, d); // như một máy khác vừa ghi
    const db = () => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/expenses.json', 'utf8')); } catch { return {}; } };
    // chờ server ghi xong file rồi mới đọc
    const dbCho = async (dk) => { for (let i = 0; i < 100; i++) { const x = db(); if (dk(x)) return x; await new Promise((r) => setTimeout(r, 50)); } return db(); };
    await p.waitForFunction((n) => window.__kamy.EX.length === n, Object.keys(ex).length);
    // hộp cũ phải đóng hẳn: máy nhận dữ liệu mới có thể sớm hơn lúc lệnh lưu trả lời và đóng hộp
    const mo = async () => { await p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on')); await p.evaluate(() => { window.__kamy.go('khach'); window.__kamy.expForm(null, { cat: 'salary' }); }); await yen(p); };
    const ung = async (i, so) => { await p.click(`[data-stadv="${i}"]`); await p.fill(`[data-stav="${i}"]`, so); await p.click(`[data-stok="${i}"]`); await p.click('#sh2 [data-y]'); };
    await fn({ p, dbCho, mo, ung });
    assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const chu = (p, sel) => p.innerText(sel).then((t) => t.replace(/\s+/g, ' '));
const cho = (p, re, sel) => p.waitForFunction(([r, q]) => new RegExp(r).test((document.querySelector(q)?.innerText || '').replace(/\s+/g, ' ')), [re.source, sel]);
// app đặt con trỏ vào ô lương 50 ms sau khi mở hộp; gõ sớm hơn thì chữ rơi vào đó
const yen = (p) => p.waitForFunction(() => document.activeElement?.dataset.stk === 'sal');
const soLuong = (p) => p.inputValue('#ex-a');

test('ứng hai lần: xác nhận xong ô ẩn, dưới tên có đủ hai dòng, còn lại và số tiền trừ đi, lưu ngay', () => shop(async ({ p, dbCho, mo, ung }) => {
  await mo(); assert.equal(await soLuong(p), '7.000.000');
  await p.click('[data-stadv="0"]'); await p.click('[data-stok="0"]'); await cho(p, /Gõ số tiền ứng/, '#toast');
  await p.click('[data-stadv="0"]');
  await ung(0, '500k'); await cho(p, /Ứng \d+\/\d+: 500\.000 đ/, '[data-stdue="0"]'); assert.equal(await p.locator('[data-stav]').count(), 0, 'ô ứng ẩn đi');
  await ung(0, '200k'); await cho(p, /500\.000 đ.*200\.000 đ/, '[data-stdue="0"]');
  assert.equal(await chu(p, '[data-stnet="0"]'), '5.300.000 đ'); assert.equal(await soLuong(p), '6.300.000');
  const L = Object.values(await dbCho((x) => Object.keys(x).length === 2)); assert.equal(L.length, 2);
  assert.ok(L.every((x) => x.cat === 'salary' && x.adv === 'Hoa' && x.method === 'cash' && x.partner === '' && !x.staff));
  await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.EX.length === 3);
  const x = Object.values(await dbCho((o) => Object.values(o).some((e) => e.staff))).find((e) => e.staff); assert.equal(x.amount, 6300000);
  assert.deepEqual([x.staff.list[0].adv, x.staff.list[0].advs.length, x.staff.list[0].net, x.staff.list[1].adv], [700000, 2, 5300000, undefined]);
  await mo(); assert.equal(await soLuong(p), '7.000.000', 'lần sau không trừ lại');
}));

test('ứng quá lương: còn lại đỏ, có dấu −; người khác vẫn nhận đủ; tháng sau trừ tiếp', () => shop(async ({ p, mo, ung }) => {
  await mo(); await ung(1, '1tr5'); await cho(p, /-500\.000 đ/, '[data-stnet="1"]');
  assert.equal(await p.$eval('[data-stnet="1"]', (e) => getComputedStyle(e).color), 'rgb(220, 38, 38)');
  assert.equal(await soLuong(p), '6.000.000');
  await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.EX.length === 2);
  await mo(); await cho(p, /Âm lần lương trước: 500\.000 đ/, '[data-stdue="1"]'); assert.equal(await chu(p, '[data-stnet="1"]'), '500.000 đ');
}));

test('cả tháng đã ứng hết: khoản lương 0 đ vẫn lưu được để chốt tiền ứng', () => shop(async ({ p, mo, ung, dbCho }) => {
  await mo(); await p.click('[data-strm="0"]'); await ung(0, '1tr'); await cho(p, /^0 đ$/, '[data-stnet="0"]');
  await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.EX.length === 2);
  assert.equal(Object.values(await dbCho((o) => Object.values(o).some((e) => e.staff))).find((e) => e.staff).amount, 0);
}));

test('bỏ lần ứng ghi nhầm cần mật mã; ứng đã trừ thì không sửa, xóa được; đổi tên còn tiền ứng thì nhắc', () => shop(async ({ p, dbCho, mo }) => {
  await mo(); await p.fill('[data-sti="0"][data-stk="name"]', 'Hoa mới'); await cho(p, /chưa trừ.*Hoa.*300\.000 đ/, '[data-stlac]');
  await p.fill('[data-sti="0"][data-stk="name"]', 'Hoa'); await cho(p, /300\.000 đ/, '[data-stdue="0"]');
  await p.click('[data-stbo="u2"]'); await nhapPin(p); await p.waitForFunction(() => !window.__kamy.EX.some((e) => e.id === 'u2'));
  assert.equal((await dbCho((o) => o.u1 && !o.u2)).u2, undefined); assert.equal(await soLuong(p), '7.000.000');
  await p.evaluate(() => window.__kamy.expForm('u1')); await cho(p, /Đã trừ vào lương/, '#sh'); assert.equal(await p.locator('#sh [data-sv], #sh [data-del]').count(), 0);
}, {
  u1: { cat: 'salary', adv: 'Hoa', amount: 100000, method: 'cash', partner: '', note: 'Ứng lương Hoa', at: Date.now() - 9e8 },
  A: { cat: 'salary', amount: 5900000, method: 'cash', partner: '', note: 'Lương', at: Date.now() - 8e8, staff: { days: 30, list: [{ name: 'Hoa', sal: 6000000, off: 0, adv: 100000, advs: ['u1'], net: 5900000 }] } },
  u2: { cat: 'salary', adv: 'Hoa', amount: 300000, method: 'cash', partner: '', note: 'Ứng lương Hoa', at: Date.now() - 1e8 },
}));

test('sửa khoản ứng chưa trừ: vẫn là khoản ứng, không hiện khung lương', () => shop(async ({ p, dbCho }) => {
  await p.evaluate(() => window.__kamy.go('baocao')); await p.evaluate(() => window.__kamy.expForm('u2'));
  assert.equal(await p.locator('#ex-st .stc').count(), 0); assert.equal(await p.isVisible('#ex-c'), false);
  await p.fill('#ex-a', '250k'); await p.click('#sh [data-sv]'); await nhapPin(p);
  await p.waitForFunction(() => window.__kamy.EX.find((e) => e.id === 'u2')?.amount === 250000);
  const { u2 } = await dbCho((o) => o.u2.amount === 250000); assert.deepEqual([u2.adv, u2.staff], ['Hoa', undefined]);
}, { u2: { cat: 'salary', adv: 'Hoa', amount: 300000, method: 'cash', partner: '', note: 'Ứng lương Hoa', at: Date.now() - 1e8 } }));

// ---------- sau rà CR-036 ----------
const U1 = (them = {}) => ({ cat: 'salary', adv: 'Hoa', amount: 500000, method: 'cash', partner: '', note: 'Ứng lương Hoa', at: Date.now() - 1e8, ...them });
const AM = (them = {}) => ({ cat: 'salary', amount: 0, method: 'cash', partner: '', note: 'Lương cũ', at: Date.now() - 8e8, staff: { days: 30, list: [{ name: 'Lan', sal: 1000000, off: 0, adv: 1500000, advs: ['x'], net: -500000 }] }, ...them });
const luu = (p) => p.click('#sh [data-sv]');
const ghi = (p, id, d) => p.ghi(id, d);
const co = (p, n) => p.waitForFunction((k) => window.__kamy.EX.length === k, n);

test('sửa ghi chú khoản lương không có danh sách: không nuốt tiền ứng', () => shop(async ({ p, mo }) => {
  await p.evaluate(() => { window.__kamy.go('khach'); window.__kamy.expForm('bv'); }); await yen(p); await p.fill('#ex-n', 'Lương bảo vệ tháng 12'); await luu(p); await nhapPin(p);
  await p.waitForFunction(() => window.__kamy.EX.find((e) => e.id === 'bv').note === 'Lương bảo vệ tháng 12');
  assert.equal(await p.evaluate(() => window.__kamy.EX.find((e) => e.id === 'bv').staff), undefined);
  await mo(); assert.equal(await soLuong(p), '6.500.000');
}, { bv: { cat: 'salary', amount: 3000000, method: 'cash', partner: '', note: 'Lương bảo vệ', at: Date.now() - 2e8 }, u1: U1() }));

test('gõ tay số khác tổng: hỏi có trừ tiền ứng không; không thì tiền ứng để lần sau', () => shop(async ({ p, mo }) => {
  await mo(); await p.fill('#ex-a', '200k'); await luu(p); await cho(p, /khác tổng còn lại/, '#sh2'); await p.click('#sh2 [data-n]'); await co(p, 2);
  const x = await p.evaluate(() => window.__kamy.EX.find((e) => e.id !== 'u1')); assert.deepEqual([x.amount, x.staff], [200000, undefined]);
  await mo(); assert.equal(await soLuong(p), '6.500.000');
  await p.fill('#ex-a', '6tr6'); await luu(p); await p.click('#sh2 [data-y]'); await co(p, 3); await mo(); assert.equal(await soLuong(p), '7.000.000');
}, { u1: U1() }));

test('máy khác sửa số tiền ứng lúc hộp lương đang mở: tính lại, chưa lưu', () => shop(async ({ p, mo }) => {
  await mo(); await ghi(p, 'u1', U1({ amount: 2000000 })); await p.waitForFunction(() => window.__kamy.EX[0].amount === 2000000);
  await luu(p); await cho(p, /vừa đổi/, '#toast'); assert.equal(await soLuong(p), '5.000.000'); assert.equal(await p.evaluate(() => window.__kamy.EX.length), 1);
}, { u1: U1() }));

test('phần âm đã được máy khác trừ thì không trừ lần hai', () => shop(async ({ p, mo }) => {
  await mo(); await cho(p, /Âm lần lương trước/, '[data-stdue="1"]');
  await ghi(p, 'B', { cat: 'salary', amount: 500000, method: 'cash', partner: '', note: 'x', at: Date.now(), staff: { days: 30, list: [{ name: 'Lan', sal: 1000000, off: 0, owe: 500000, oweOf: ['A'], net: 500000 }] } }); await co(p, 2);
  await luu(p); await cho(p, /vừa đổi/, '#toast'); assert.equal(await soLuong(p), '7.000.000');
}, { A: AM() }));

test('khoản ứng vừa được máy khác trừ vào lương: máy đang mở khoản đó không xóa, không sửa được', () => shop(async ({ p }) => {
  await p.evaluate(() => { window.__kamy.go('khach'); window.__kamy.expForm('u1'); });
  await ghi(p, 'B', { cat: 'salary', amount: 5500000, method: 'cash', partner: '', note: 'x', at: Date.now(), staff: { days: 30, list: [{ name: 'Hoa', sal: 6000000, off: 0, adv: 500000, advs: ['u1'], net: 5500000 }] } }); await co(p, 2);
  await p.click('#sh [data-del]'); await nhapPin(p); await cho(p, /đã trừ vào lương/, '#toast'); assert.equal(await p.evaluate(() => window.__kamy.EX.length), 2);
  await p.fill('#ex-a', '1tr'); await luu(p); await p.click('#sh2 [data-y]').catch(() => {}); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => window.__kamy.EX.find((e) => e.id === 'u1').amount), 500000);
}, { u1: U1() }));

test('đổi tên hoặc bỏ người còn âm: có dòng nhắc', () => shop(async ({ p, mo }) => {
  await mo(); await p.fill('[data-sti="1"][data-stk="name"]', 'Lan Anh'); await cho(p, /Lan âm 500\.000 đ/, '[data-stlac]');
  await p.click('[data-strm="1"]'); await cho(p, /Lan âm 500\.000 đ/, '[data-stlac]');
}, { A: AM() }));

test('đóng hộp khi ứng đang lưu: báo đã ghi, không báo lỗi; ứng không ghi đè danh sách nhân viên đang sửa dở', () => shop(async ({ p, mo }) => {
  await mo(); await p.click('[data-strm="1"]');
  await p.route('**/api/**', async (r) => { if (r.request().method() === 'POST') await new Promise((k) => setTimeout(k, 700)); await r.continue(); });
  await p.click('[data-stadv="0"]'); await p.fill('[data-stav="0"]', '500k'); await p.click('[data-stok="0"]'); await p.click('#sh2 [data-y]'); await p.evaluate(() => window.__kamy.go('khach'));
  await cho(p, /Đã ghi ứng lương Hoa/, '#toast'); await p.waitForTimeout(1200); assert.doesNotMatch(await p.innerText('#toast'), /Chưa lưu/);
  await mo(); assert.deepEqual(await p.$$eval('#ex-st [data-stk="name"]', (L) => L.map((x) => x.value)), ['Hoa', 'Lan']);
}));

test('ghi lương từ Ghi nhiều khoản khi còn tiền ứng: hỏi trước', () => shop(async ({ p }) => {
  await p.evaluate(() => window.__kamy.go('thuchi')); await p.locator('button', { hasText: 'Ghi nhiều khoản' }).first().click();
  await p.fill('#tcmw [data-i="0"][data-k="name"]', 'Lương Hoa'); await p.selectOption('#tcmw [data-i="0"][data-k="cat"]', 'salary'); await p.fill('#tcmw [data-i="0"][data-k="amount"]', '6tr');
  await luu(p); await cho(p, /500\.000 đ tiền ứng lương chưa trừ/, '#sh2'); await p.click('#sh2 [data-n]'); assert.equal(await p.evaluate(() => window.__kamy.EX.length), 1);
  await luu(p); await p.click('#sh2 [data-y]'); await co(p, 2);
}, { u1: U1() }));
