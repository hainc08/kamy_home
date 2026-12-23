// CR-019: màn "Đơn giao của tôi", màn duy nhất của nhân viên giao.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn, viewport = { width: 375, height: 800 }) {
  const s = await startServer();
  try {
    const ad = await admin(s), g = await taoTk(s, ad, { username: 'giao1', role: 'shipper' });
    const set = async (c, id, data) => { const r = await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000 });
    for (const [id, n, left] of [['c1', 1, 50], ['c2', 2, 30]]) await set('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n, len: left, left, cost: 40000 });
    await set('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101' });
    await set('partners', 'xe', { kind: 'service', name: 'Xe Thử' });
    const don = (id, o = {}) => set('deliv', id, { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 10 }, { roll: 'c2', qty: 30, whole: 1 }] }], shipTo: 'xe', ship: 150000, phone: '0900 000 101', addr: 'Số 1 đường Thử', note: 'Gọi trước', who: g.uid, ...o });
    const buoc = async (id, act, args) => { const r = await api(s.url, '/api/deliv/' + id, { cookie: ad, body: { act, ...args } }); assert.equal(r.status, 200, JSON.stringify(r.json)); };
    const xem = async () => { const n = {}; for (const c of ['deliv', 'rolls']) n[c] = null; const { default: fs } = await import('node:fs'); for (const c of Object.keys(n)) n[c] = JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); return n; };
    await don('d1');
    const app = await openApp(s.url, { cookie: g.cookie, viewport }), p = app.page;
    await p.waitForSelector('#v-giao [data-w="d1"]');
    const so = () => p.$$eval('#wk-n b', L => L.map(b => +b.textContent));
    try { await fn({ p, s, g, set, don, buoc, xem, so }); assert.deepEqual(app.errors.filter(e => !/40[0-9]|requestfailed .*\/api\/events$/.test(e)), []); } finally { await app.close(); }
  } finally { await s.stop(); }
}

test('chỉ có màn đơn giao; đủ nơi nhận, điện thoại bấm gọi, địa chỉ, bên vận chuyển, ghi chú; không có giá và cước', () => shop(async ({ p, so }) => {
  assert.deepEqual(await so(), [1, 1, 0]);
  const t = await p.innerText('body');
  assert.match(t, /Đơn giao của tôi[\s\S]*Khách Thử[\s\S]*0900 000 101[\s\S]*Số 1 đường Thử[\s\S]*Xe Thử[\s\S]*Gọi trước[\s\S]*K01 Kate · Đen[\s\S]*Lô L1 · cây 1/);
  assert.equal(await p.getAttribute('#v-giao a[href^="tel:"]', 'href'), 'tel:0900000101');
  assert.doesNotMatch(t, /150|40\.000|đ\b/);
  assert.equal(await p.locator('#nav:visible, #brbar:visible, #v-kho:visible, #gear:visible, #apps:visible').count(), 0);
  await p.goto(p.url().split('#')[0] + '#ban');
  assert.equal(await p.locator('main>section:visible').count(), 1, 'gõ địa chỉ màn khác vẫn chỉ có màn này');
}));

test('sửa số thật rồi hoàn thành: kho trừ đúng số thật, đơn sang phần đã giao hôm nay', () => shop(async ({ p, xem, so }) => {
  const o = p.locator('#v-giao [data-q]');
  assert.deepEqual(await o.evaluateAll(L => L.map(x => x.value)), ['10', '30']);
  await o.nth(0).fill('8,5'); await o.nth(1).fill('');
  await p.click('#v-giao [data-wd]');
  assert.match(await p.innerText('#sh2'), /8,5 m[\s\S]*báo 40 m/);
  await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => document.querySelectorAll('#wk-n b')[2].textContent === '1');
  assert.deepEqual(await so(), [1, 0, 1]);
  const { deliv, rolls } = await xem();
  assert.deepEqual([deliv.d1.st, deliv.d1.real[0].cuts, rolls.c1.left, rolls.c2.left], ['sent', [{ roll: 'c1', qty: 8.5 }], 41.5, 30]);
  assert.match(await p.innerText('#v-giao'), /Đã giao hôm nay[\s\S]*Khách Thử[\s\S]*8,5 m/);
  assert.equal(await p.locator('#v-giao [data-wd]').count(), 0);
}));

test('cây không còn đủ, số để trống hết: báo tại đơn, giữ nguyên số đã gõ', () => shop(async ({ p, set, xem }) => {
  const o = p.locator('#v-giao [data-q]');
  await o.nth(0).fill(''); await o.nth(1).fill('0'); await p.click('#v-giao [data-wd]');
  assert.match(await p.innerText('#v-giao .wke'), /Chưa nhập số/);
  await o.nth(0).fill('60'); await p.click('#v-giao [data-wd]'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => /cây 1 chỉ còn 50 m/.test(document.querySelector('#v-giao .wke')?.textContent || ''));
  assert.equal(await o.nth(0).inputValue(), '60');
  await set('rolls', 'c1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 6, cost: 40000 });
  await p.waitForFunction(() => /còn 6 m/.test(document.querySelector('#v-giao').innerText));
  assert.equal(await o.nth(0).inputValue(), '60', 'dữ liệu mới về vẫn giữ số đang gõ');
  assert.equal((await xem()).deliv.d1.st, 'wait');
}));

test('không giao được: phải ghi lý do, chờ chủ shop; chủ shop giữ đơn hoặc trả lại thì giao tiếp', () => shop(async ({ p, buoc, xem }) => {
  await p.click('#v-giao [data-wn]'); await p.click('#sh2 [data-y]');
  assert.match(await p.innerText('#gt-e'), /lý do/i);
  await p.fill('#gt-w', 'Khách đi vắng'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => /Đã báo không giao được/.test(document.querySelector('#v-giao').innerText));
  assert.equal((await xem()).deliv.d1.why, 'Khách đi vắng');
  assert.equal(await p.locator('#v-giao [data-wd]').count(), 0);
  await buoc('d1', 'keep');
  await p.waitForSelector('#v-giao [data-wd]');
  await p.click('#v-giao [data-wd]'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => document.querySelectorAll('#wk-n b')[2].textContent === '1');
  await buoc('d1', 'back', { why: 'Thiếu một cây' });
  await p.waitForFunction(() => /Chủ shop trả lại: Thiếu một cây/.test(document.querySelector('#v-giao').innerText));
}));

test('đơn vừa được sửa trên máy chủ shop: số mới hiện ra, không gửi số cũ', () => shop(async ({ p, don }) => {
  await p.locator('#v-giao [data-q]').nth(0).fill('7');
  await don('d1', { lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c2', qty: 12 }] }] });
  await p.waitForFunction(() => document.querySelectorAll('#v-giao [data-q]').length === 1);
  assert.equal(await p.inputValue('#v-giao [data-q]'), '12');
}));

test('ẩn trang thì ngắt kết nối, mở lại thì nhận đơn mới', () => shop(async ({ p, don }) => {
  const an = v => p.evaluate(v => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await an('hidden'); await don('d2', { note: 'Đơn thứ hai' }); await p.waitForTimeout(500);
  assert.equal(await p.locator('#v-giao [data-w="d2"]').count(), 0);
  await an('visible'); await p.waitForSelector('#v-giao [data-w="d2"]');
}));

for (const viewport of [{ width: 375, height: 800 }, { width: 1366, height: 800 }]) test('không tràn ngang, nút và ô cao ít nhất 44px ở ' + viewport.width, () => shop(async ({ p, don }) => {
  await don('d2', { addr: 'Số 123 đường rất dài '.repeat(8), note: 'x'.repeat(300) });
  await p.waitForSelector('#v-giao [data-w="d2"]');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(await p.$$eval('#v-giao button, #v-giao input, #v-giao a, #who', L => L.filter(x => x.getBoundingClientRect().height < 43.5).map(x => x.outerHTML.slice(0, 80))), []);
}, viewport));
