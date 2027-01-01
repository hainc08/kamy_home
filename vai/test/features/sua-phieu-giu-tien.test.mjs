// LT-005, LT-006: bấm Sửa phiếu rồi lưu lại y nguyên thì công nợ, quỹ, giá vốn, phần giữ hàng không được đổi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', T = Date.now() - 60000;
async function shop(seed, fn) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    for (const [id, kind, name] of [['kh', 'customer', 'Khách Thử'], ['ncc', 'supplier', 'Xưởng Thử'], ['xe', 'service', 'Xe Thử']]) await put('partners', id, { kind, name, at: 1 });
    await seed(put);
    a = await openApp(s.url, { cookie: (await taoTk(s, ad, { username: 'chu', role: 'owner' })).cookie });
    const p = a.page; p.setDefaultTimeout(6000);
    const so = () => p.evaluate(() => { const k = window.__kamy, f = k.fundBal(); return { no: Object.fromEntries(Object.keys(k.PA).map(i => [i, k.balance(i)])), cash: f.cash, bank: f.bank, ton: k.stockOf('f1').q, von: k.stockOf('f1').v, giu: Object.values(k.RAW.H).map(h => h.status) }; });
    const sua = async id => { await p.evaluate(i => window.__kamy.slipView(i), id); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
    await fn({ p, so, sua }); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const cay = (left, o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left, cost: 40000, unit: 'm', at: 1, ...o });

const COC = async put => {
  await put('rolls', 'r1', cay(40));
  await put('moves', 'm1', { type: 'out', no: 'B1', partner: 'kh', sub: 600000, disc: 0, total: 600000, cost: 400000, at: T, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 10, price: 60000, amt: 600000, cost: 400000, whole: 0, cuts: [{ roll: 'r1', qty: 10, cost: 40000 }] }] });
  await put('holds', 'h1', { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: 10, sel: [], price: '60000' }], status: 'done', move: 'm1', doneAt: T, at: 2, by: 'A', note: '', until: 0 });
  await put('payments', 'coc', { partner: 'kh', dir: 'in', amount: 500000, method: 'transfer', hold: 'h1', move: 'm1', at: 2, note: 'Đặt cọc giữ hàng' });
  await put('payments', 'them', { partner: 'kh', dir: 'in', amount: 30000, method: 'cash', move: 'm1', at: T, note: '' });
};
test('sửa phiếu bán lấy từ hàng đặt cọc: cọc không bị thu hai lần, phần giữ hàng vẫn là đã lấy', () => shop(COC, async ({ p, so, sua }) => {
  const dau = await so(); assert.deepEqual([dau.no.kh, dau.cash, dau.bank, dau.giu], [70000, 30000, 500000, ['done']]);
  await sua('m1'); await p.waitForSelector('#bedit:not([hidden])'); await p.click('#bsave');
  assert.equal(await p.inputValue('#bp-pay'), '30.000'); // chỉ phần trả thêm, không gồm cọc
  await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb');
  await p.waitForFunction(() => Object.values(window.__kamy.RAW.H)[0].status === 'done');
  assert.deepEqual(await so(), dau);
  assert.equal(await p.evaluate(() => { const R = window.__kamy.RAW; return R.PY.find(y => y.id === 'coc').move === R.MV.find(m => m.type === 'out').id; }), true);
}));

test('đang sửa phiếu có cọc mà chuyển sang giữ hàng: cọc của khách này không dính vào phiếu bán cho khách khác', () => shop(async put => { await COC(put); await put('partners', 'kh2', { kind: 'customer', name: 'Khách Hai', at: 1 }); }, async ({ p, sua }) => {
  await sua('m1'); await p.waitForSelector('#bedit:not([hidden])'); await p.click('#bhold'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => Object.keys(window.__kamy.RAW.H).length === 2);
  await p.waitForFunction(() => !document.querySelector('#ov.on'));
  await p.evaluate(() => { const k = window.__kamy; k.BP = 'kh2'; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '3', roll: '', sel: [], act: {}, price: '60000' }]; k.renderBan(); });
  await p.click('#bsave'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy; return [k.RAW.H.h1.status, k.PY.find(y => y.id === 'coc').move ?? '', k.balance('kh2')]; }), ['open', '', 180000]);
}));

const NHAP = buy => async put => {
  const tot = 4000000 + buy.ship, cost = Math.round(tot / 100);
  await put('rolls', 'r1', cay(50, { cost, src: 'n1', at: T })); await put('rolls', 'r2', cay(50, { cost, src: 'n1', n: 2, at: T }));
  await put('moves', 'n1', { type: 'in', no: 'N1', partner: 'ncc', total: tot, shipTo: 'xe', ship: buy.ship, note: '', at: T, by: 'A', buy: [{ code: 'K01', cur: 'vnd', cny: 0, rate: 0, vnd: 4000000, k: 1, ...buy }], lines: [{ fab: 'f1', color: 'Đen', lot: 'L1', lens: [50, 50], qty: 100, price: cost, cost, rolls: ['r1', 'r2'] }] });
};
for (const [ten, buy] of Object.entries({ 'cước gõ tay khác kg × giá': { kg: 20, kgp: 10000, ship: 350000 }, 'cước đúng kg × giá': { kg: 20, kgp: 10000, ship: 200000 }, 'chỉ gõ tiền cước': { kg: 0, kgp: 0, ship: 350000 } }))
  test('sửa phiếu nhập, ' + ten + ': cước, nợ hai bên và giá vốn giữ nguyên', () => shop(NHAP(buy), async ({ p, so, sua }) => {
    const dau = await so();
    await sua('n1'); await p.waitForSelector('#nedit:not([hidden])'); await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb');
    assert.deepEqual(await so(), dau);
  }));
