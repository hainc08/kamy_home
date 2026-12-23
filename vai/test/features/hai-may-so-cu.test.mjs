// LT-012: màn mở sẵn ở máy này giữ số cũ trong lúc máy khác bán, hủy giữ, trả hàng. Lưu bằng số cũ không được làm sai kho, tiền.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
const cay = (o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', at: 1, ...o });
async function haiMay(fn, { coc = 500000 } = {}) {
  const s = await startServer({}), ad = await admin(s), apps = [];
  const put = async (c, id, data) => { const r = await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id); };
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'costs', { items: [{ key: 'k1', cat: 'rent', name: 'Thuê', amount: 5000000 }] });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    for (const [id, kind, name] of [['kh', 'customer', 'Khách Thử'], ['ncc', 'supplier', 'Xưởng Thử']]) await put('partners', id, { kind, name, at: 1 });
    await put('moves', 'n1', { type: 'in', no: 'N1', partner: 'ncc', total: 2000000, at: 1, lines: [{ fab: 'f1', color: 'Đen', qty: 50, price: 40000, cost: 40000, rolls: ['r1'] }] }); await put('rolls', 'r1', cay({ src: 'n1' })); await put('rolls', 'rb', cay({ n: 0, bulk: 1, open: 1, lot: 'Tồn kỳ trước', len: 200, left: 200, color: 'Đỏ' }));
    await put('holds', 'h1', { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: 10, sel: [], price: '60000' }], status: 'open', at: 5, by: 'A' });
    if (coc) await put('payments', 'c1', { partner: 'kh', dir: 'in', amount: coc, method: 'cash', hold: 'h1', at: 5 });
    for (const username of ['chu1', 'chu2']) { const a = await openApp(s.url, { cookie: (await taoTk(s, ad, { username, role: 'owner' })).cookie }); a.page.setDefaultTimeout(6000); apps.push(a); }
    const [a, b] = apps.map(x => x.page);
    /** máy khác bán: cây còn n */
    const banBot = async (id, left) => { const d = await a.evaluate(i => { const { id, ...d } = window.__kamy.RAW.RL[i]; return d; }, id); await put('rolls', id, { ...d, left }); for (const p of [a, b]) await p.waitForFunction(([i, n]) => window.__kamy.RAW.RL[i].left === n, [id, left]); };
    const con = id => a.evaluate(i => window.__kamy.RAW.RL[i].left, id);
    await fn({ a, b, put, banBot, con });
    for (const x of apps) assert.deepEqual(x.errors.filter(e => !/409|api\/events/.test(e)), []);
  } finally { for (const x of apps) await x.close(); await s.stop(); }
}
const toast = (p, re) => p.waitForFunction(s => new RegExp(s, 'i').test(document.querySelector('#toast')?.innerText || ''), re.source);
const pin = async p => { await p.waitForSelector('#gt-p'); if (await p.locator('#gt-w').count()) await p.fill('#gt-w', 'Lý do thử'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
const layHang = async p => { await p.evaluate(() => window.__kamy.holdView('h1')); await p.click('#sh [data-take]'); await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); };
const moHuy = async p => { await p.evaluate(() => window.__kamy.holdView('h1')); await p.click('#sh [data-un]'); await pin(p); await p.waitForSelector('#sh [data-k="keep"]'); };
const dem = p => p.evaluate(() => { const k = window.__kamy; return [k.MV.filter(m => m.type === 'out').length, k.RAW.RL.r1.left, k.PY.filter(y => y.dir === 'out').length, k.RAW.H.h1.status]; });

test('hai máy cùng lấy một phần hàng giữ: chỉ một phiếu bán', () => haiMay(async ({ a, b }) => {
  await layHang(a); await layHang(b);
  await a.click('#sh [data-sv]'); await a.waitForSelector('#sh .okb'); await b.waitForFunction(() => window.__kamy.RAW.H.h1.status === 'done');
  await b.click('#sh [data-sv]'); await toast(b, /giữ hàng.*máy khác/); assert.deepEqual(await dem(b), [1, 40, 0, 'done']);
}, { coc: 0 }));

test('máy kia đã hủy giữ, trả cọc: không lấy hàng theo phần giữ đó nữa', () => haiMay(async ({ a, b }) => {
  await layHang(b); await moHuy(a); await a.click('#sh [data-k="refund"][data-m="cash"]'); await b.waitForFunction(() => window.__kamy.RAW.H.h1.status === 'cancel');
  await b.click('#sh [data-sv]'); await toast(b, /giữ hàng.*máy khác/); assert.deepEqual(await dem(b), [0, 50, 1, 'cancel']);
}));

test('hai máy cùng hủy giữ: trả cọc một lần', () => haiMay(async ({ a, b }) => {
  await moHuy(a); await moHuy(b); await a.click('#sh [data-k="refund"][data-m="cash"]'); await b.waitForFunction(() => window.__kamy.RAW.H.h1.status === 'cancel');
  await b.click('#sh [data-k="refund"][data-m="cash"]'); await toast(b, /giữ hàng.*máy khác/); assert.deepEqual(await dem(b), [0, 50, 1, 'cancel']);
}));

test('trả NCC cây vừa bớt ở máy khác: không cho trả quá số còn', () => haiMay(async ({ a, banBot, con }) => {
  await a.evaluate(() => window.__kamy.rsForm('ncc', 'f1')); await a.click('#sh [data-r="r1"] [data-on]');
  await banBot('r1', 20); await a.click('#sh [data-sv]'); await toast(a, /vừa thay đổi/);
  assert.equal(await con('r1'), 20); assert.equal(await a.evaluate(() => window.__kamy.MV.filter(m => m.type === 'rs').length), 0);
  await a.click('#sh [data-sv]'); await a.waitForFunction(() => window.__kamy.MV.some(m => m.type === 'rs')); assert.equal(await con('r1'), 0); // xem lại rồi lưu: trả đúng 20 còn lại
  assert.equal(await a.evaluate(() => window.__kamy.MV.find(m => m.type === 'rs').total), 800000);
}));

test('kiểm kê trong lúc máy khác bán: bắt đếm lại', () => haiMay(async ({ a, banBot, con }) => {
  for (const luc of ['trước khi bấm lưu', 'trong lúc hỏi lại']) {
    const goc = await con('r1'); await a.evaluate(() => window.__kamy.fabCount('f1')); await a.fill('#fkl [data-fkr="r1"] [data-fkm]', String(goc - 2));
    if (luc === 'trong lúc hỏi lại') { await a.click('#sh [data-fkok]'); await a.waitForSelector('#sh2 [data-y]'); }
    await banBot('r1', goc - 20); await a.click(luc === 'trong lúc hỏi lại' ? '#sh2 [data-y]' : '#sh [data-fkok]'); await toast(a, /vừa thay đổi/);
    assert.equal(await con('r1'), goc - 20, luc); assert.equal(await a.inputValue('#fkl [data-fkr="r1"] [data-fkm]'), '', luc);
  }
  await a.fill('#fkl [data-fkr="r1"] [data-fkm]', '9'); await a.click('#sh [data-fkok]'); await a.click('#sh2 [data-y]'); await a.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 9);
}));

for (const [nut, ten] of [['data-sv', 'ghi số mới'], ['data-lost', 'đánh dấu mất số']])
  test('kiểm một cây, ' + ten + ' trong lúc máy khác bán: không ghi đè số đã bán', () => haiMay(async ({ a, banBot, con }) => {
    await a.evaluate(() => window.__kamy.rollAdj('r1')); await a.fill('#ra-v', '48'); await banBot('r1', 30);
    await a.click(`#sh [${nut}]`); await toast(a, /vừa thay đổi/); assert.equal(await con('r1'), 30);
    assert.equal(await a.inputValue('#ra-v'), '30');
  }));

test('kiểm tồn kỳ trước trong lúc máy khác bán: không ghi đè', () => haiMay(async ({ a, banBot, con }) => {
  await a.evaluate(() => window.__kamy.bulkForm('f1', 'Đỏ')); await a.fill('#bk-q', '198'); await banBot('rb', 150);
  await a.click('#sh [data-fix]'); await toast(a, /vừa thay đổi/); assert.equal(await con('rb'), 150);
}));

test('hai máy cùng ghi chi phí cố định của tháng: chỉ một lần', () => haiMay(async ({ a, b }) => {
  for (const p of [a, b]) { await p.click('#nav [data-v="kho"]'); await p.click('#nav [data-v="thuchi"]'); await p.waitForSelector('#tcfix [data-fixgo]'); }
  await Promise.all([a, b].map(p => p.evaluate(() => document.querySelector('#tcfix [data-fixgo]').click())));
  await a.waitForFunction(() => window.__kamy.EX.length > 0); await a.waitForTimeout(500);
  assert.deepEqual(await a.evaluate(() => window.__kamy.EX.map(e => e.amount)), [5000000]);
}));

test('server chặn dùng lại phần giữ hàng đã xong', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  try {
    const put = data => api(s.url, '/api/set', { body: { c: 'holds', id: 'h', data } }).then(r => r.status);
    const o = { partner: 'kh', lines: [], at: 1 };
    assert.deepEqual([await put({ ...o, status: 'open' }), await put({ ...o, status: 'done', move: 'm1' }), await put({ ...o, status: 'done', move: 'm2' }), await put({ ...o, status: 'cancel' }), await put({ ...o, status: 'done', move: 'm1', note: 'x' }), await put({ ...o, status: 'open' }), await put({ ...o, status: 'cancel' }), await put({ ...o, status: 'cancel', dep: 'lose' })], [200, 200, 409, 409, 200, 200, 200, 409]);
  } finally { await s.stop(); }
});
