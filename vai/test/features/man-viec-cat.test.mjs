// CR-004 đợt 2: màn "Việc cắt của tôi", màn duy nhất của nhân viên cắt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn, viewport = { width: 375, height: 800 }) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), a = await taoTk(s, ad, { username: 'cat1', role: 'cutter' }), b = await taoTk(s, ad, { username: 'cat2', role: 'cutter' });
    const post = async (p, body, ck = ad) => { const r = await api(s.url, p, { cookie: ck, body }); assert.equal(r.status, 200, JSON.stringify(r.json)); };
    const set = (c, id, data) => post('/api/set', { c, id, data }), cat = (id, act, args = {}) => post('/api/cut/' + id, { act, ...args });
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000 });
    for (const [id, n, left] of [['c1', 1, 50], ['c2', 2, 30]]) await set('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n, len: left, left, cost: 40000 });
    await set('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101' });
    const don = (id, to = a.uid, note = '', qty = 10) => set('deliv', id, { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty }] }, { fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'c2', qty: 30, whole: 1 }] }], addr: 'Số 1 đường Thử', cut: { to, note } });
    await don('d1', a.uid, 'Cắt thẳng canh');
    const app = await openApp(s.url, { cookie: a.cookie, viewport }), p = app.page; mo.push(app);
    await p.waitForSelector('#v-cat [data-w="d1"]');
    const so = () => p.$$eval('#ct-n b', (L) => L.map((b) => +b.textContent)), cho = (n) => p.waitForFunction((n) => [...document.querySelectorAll('#ct-n b')].map((b) => b.textContent).join() === n, n.join());
    await fn({ p, s, a, b, don, cat, set, so, cho });
    assert.deepEqual(app.errors.filter((e) => !/40[0-9]|requestfailed .*\/api\/events$/.test(e)), []);
  } finally { for (const x of mo) await x.close(); await s.stop(); }
}

test('chỉ có màn việc cắt; đủ số phiếu, mã, màu, số mét, cây, lời dặn; không giá, không khách, không cây nguyên', () => shop(async ({ p, so }) => {
  assert.deepEqual(await so(), [1, 0, 1]);
  const t = await p.innerText('body');
  assert.match(t, /Việc cắt của tôi[\s\S]*Tổng cần làm[\s\S]*Đang làm[\s\S]*Chưa làm[\s\S]*BG[\s\S]*Cắt thẳng canh[\s\S]*K01 Kate · Đen[\s\S]*Lô L1 · cây 1[\s\S]*10 m/);
  assert.doesNotMatch(t, /Khách Thử|0900|Số 1|40\.000|cây 2/);
  assert.equal(await p.locator('#nav:visible, #brbar:visible, #v-kho:visible, #gear:visible, #apps:visible').count(), 0);
  await p.goto(p.url().split('#')[0] + '#ban'); await p.waitForSelector('#v-cat');
  assert.equal(await p.locator('main>section:visible').count(), 1);
}));

test('bắt đầu, ghi chú, cắt xong: ba số khớp từng bước, việc xong nằm ở mục thu gọn', () => shop(async ({ p, don, cho }) => {
  await don('d2'); await cho([2, 0, 2]);
  await p.click('[data-w="d1"] [data-cs]'); await cho([2, 1, 1]);
  await p.fill('[data-w="d1"] [data-cn]', 'Thiếu 0,5 m');
  await don('d3'); await cho([3, 1, 2]); assert.equal(await p.inputValue('[data-w="d1"] [data-cn]'), 'Thiếu 0,5 m', 'việc mới về không mất chữ đang gõ');
  await p.click('[data-w="d1"] [data-cd]'); await p.click('#sh2 [data-y]'); await cho([2, 0, 2]);
  assert.match(await p.innerText('#ct-l summary'), /Đã cắt hôm nay \(1\)/);
  assert.equal(await p.locator('#ct-l details [data-w="d1"]:visible').count(), 0);
  await p.click('#ct-l summary'); assert.match(await p.innerText('#ct-l details'), /Thiếu 0,5 m/);
}));

test('việc của người khác không thấy; đổi người, sửa số, hủy đơn thì màn tự đổi', () => shop(async ({ p, b, don, cat, cho }) => {
  await don('d2', b.uid); await don('d3'); await cho([2, 0, 2]); assert.equal(await p.locator('[data-w="d2"]').count(), 0);
  await cat('d3', 'assign', { to: b.uid }); await cho([1, 0, 1]);
  await p.click('[data-w="d1"] [data-cs]'); await cho([1, 1, 0]);
  await don('d1', undefined, '', 7); await cho([1, 0, 1]); assert.match(await p.innerText('[data-w="d1"]'), /7 m/);
}));

for (const width of [375, 1366]) test('bố cục ' + width + ': không tràn ngang, nút đủ cao, lời dặn dài xuống dòng', () => shop(async ({ p, don }) => {
  await don('d1', undefined, 'x'.repeat(200)); await p.waitForFunction(() => /xxxx/.test(document.querySelector('#v-cat').innerText));
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const h of await p.$$eval('#v-cat button, #who', (L) => L.map((x) => x.getBoundingClientRect().height))) assert.ok(h >= 44, h);
}, { width, height: 800 }));

test('CR-035: số cắt thật điền sẵn, sửa được; gõ sai thì báo; giữ số đang gõ khi dữ liệu về', () => shop(async ({ p, s, don, cho }) => {
  await p.click('[data-w="d1"] [data-cs]'); await cho([1, 1, 0]);
  const o = '[data-w="d1"] [data-cq]'; assert.equal(await p.inputValue(o), '10');
  await p.fill(o, '0'); await p.click('[data-w="d1"] [data-cd]'); await p.waitForFunction(() => /phải lớn hơn 0/.test(document.querySelector('[data-w="d1"]').innerText));
  await p.fill(o, '60'); await p.click('[data-w="d1"] [data-cd]'); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => /không còn đủ/.test(document.body.innerText)); await cho([1, 1, 0]);
  await p.fill(o, '9,5'); await don('d2'); await cho([2, 1, 1]); assert.equal(await p.inputValue(o), '9,5');
  await p.click('[data-w="d1"] [data-cd]'); assert.match(await p.innerText('#sh2'), /9,5 m[\s\S]*10 m/); await p.click('#sh2 [data-y]'); await cho([1, 0, 1]);
  await p.click('#ct-l summary'); assert.match(await p.innerText('#ct-l details'), /cắt thật 9,5 m/i);
}));

test('CR-035 sau rà: chủ shop đổi lời dặn thì số cắt thật đang gõ vẫn còn', () => shop(async ({ p, don, cho }) => {
  await p.click('[data-w="d1"] [data-cs]'); await cho([1, 1, 0]); const o = '[data-w="d1"] [data-cq]'; await p.fill(o, '9,5');
  await don('d1', undefined, 'Lời dặn mới'); await p.waitForFunction(() => /Lời dặn mới/.test(document.querySelector('[data-w="d1"]').innerText)); assert.equal(await p.inputValue(o), '9,5');
}));
