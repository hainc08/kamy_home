// CR-037: lịch sử khách lẻ; sửa phiếu đã bán từ lịch sử của từng khách.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', T = Date.now() - 60000, NGAY = 864e5;
const ban = (no, partner, qty, o = {}) => ({ type: 'out', no, partner, sub: qty * 60000, disc: 0, total: qty * 60000, cost: qty * 40000, at: T, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty, price: 60000, amt: qty * 60000, cost: qty * 40000, whole: 0, cuts: [{ roll: 'r1', qty, cost: 40000 }] }], ...o });
async function shop(fn, seed = async () => {}) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 100, left: 80, cost: 40000, unit: 'm', at: 1 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 });
    await seed(put);
    a = await openApp(s.url, { cookie: (await taoTk(s, ad, { username: 'chu', role: 'owner' })).cookie });
    const p = a.page; p.setDefaultTimeout(8000);
    const mo = async () => { await p.evaluate(() => window.__kamy.go('khach')); await p.waitForSelector('#v-khach.on'); };
    const sua = async (gia) => { await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#bedit:not([hidden])'); await p.evaluate((g) => { window.__kamy.SL[0].price = g; window.__kamy.renderBan(); }, gia); await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); };
    const luu = async () => { await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); };
    await fn({ p, put, mo, sua, luu }); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const LE = async (put) => {
  await put('moves', 'm1', ban('B-LE-1', '', 10, { note: 'áo dài' })); await put('payments', 'p1', { partner: '', dir: 'in', amount: 600000, method: 'cash', move: 'm1', at: T, note: '' });
  await put('moves', 'm2', ban('B-LE-CU', '', 5, { at: T - 800 * NGAY })); await put('payments', 'p2', { partner: '', dir: 'in', amount: 300000, method: 'cash', move: 'm2', at: T - 800 * NGAY, note: '' });
  await put('moves', 'm3', ban('B-TEN-1', 'kh', 5));
};

test('chưa bán cho khách lẻ thì không có dòng Khách lẻ', () => shop(async ({ p, mo }) => { await mo(); assert.equal(await p.locator('#plist [data-le]').count(), 0); assert.equal(await p.locator('#plist [data-pid]').count(), 1); }));

test('trang Khách lẻ: chỉ phiếu không ghi tên, lọc thời gian, tìm; sửa phiếu từ đây thì kho, tiền đúng và vẫn là khách lẻ', () => shop(async ({ p, mo, sua, luu }) => {
  await mo(); assert.match(await p.innerText('#pkp'), /^1\s/); await p.fill('#pq', 'khach le'); assert.equal(await p.locator('#plist [data-le]').count(), 1); assert.equal(await p.locator('#plist [data-pid]').count(), 0);
  await p.fill('#pq', 'zzz'); assert.equal(await p.locator('#plist [data-le]').count(), 0); await p.fill('#pq', '');
  await p.click('#plist [data-le]'); await p.click('#sh [data-p="all"]');
  assert.deepEqual(await p.$$eval('#sh [data-mid]', (L) => L.map((x) => x.dataset.mid)), ['m1', 'm2']);
  await p.click('#sh [data-p="today"]'); assert.equal(await p.locator('#sh [data-mid="m2"]').count(), 0); await p.click('#sh [data-p="all"]');
  await p.fill('#le-q', 'ao dai'); assert.deepEqual(await p.$$eval('#sh [data-mid]', (L) => L.map((x) => x.dataset.mid)), ['m1']);
  await p.click('#sh [data-mid="m1"]'); await sua('70000'); await p.fill('#bp-pay', '700000'); await luu();
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy, m = k.RAW.MV.filter((x) => !x.partner && x.id !== 'm2'); return [m.length, m[0].total, k.RL.r1.left, k.RAW.PY.filter((y) => y.move === m[0].id).map((y) => y.amount)]; }), [1, 700000, 80, [700000]]);
}, LE));

test('khách có tên: mở lịch sử, sửa phiếu, công nợ theo số mới', () => shop(async ({ p, mo, sua, luu }) => {
  await mo(); await p.click('#plist [data-pid="kh"]'); await p.click('#sh [data-mid="m3"]'); await sua('80000'); await luu();
  assert.deepEqual(await p.evaluate(() => [window.__kamy.balance('kh'), window.__kamy.RL.r1.left]), [400000, 80]);
}, LE));

test('nhiều phiếu: hiện 100 phiếu, bấm Xem thêm ra hết', () => shop(async ({ p, mo }) => {
  await mo(); await p.click('#plist [data-le]'); await p.click('#sh [data-p="all"]'); assert.equal(await p.locator('#sh [data-mid]').count(), 100);
  await p.click('#sh [data-more]'); assert.equal(await p.locator('#sh [data-mid]').count(), 105);
}, async (put) => { for (let i = 0; i < 105; i++) await put('moves', 'x' + i, ban('B' + i, '', 1, { at: T - i * 1000 })); }));
