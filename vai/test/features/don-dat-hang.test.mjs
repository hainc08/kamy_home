// CR-044: đơn đặt hàng NCC, hàng đang về, lập phiếu nhập từ đơn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api, startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, A, CN } from './seed.mjs';

async function shop(fn, opt = {}) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  let app;
  try {
    await seedShop(s);
    const set = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await set('partners', 'ncc1', { kind: 'supplier', name: 'NCC Một', phone: '', addr: '', note: '', at: 1 });
    await set('partners', 'ncc2', { kind: 'supplier', name: 'NCC Hai', phone: '', addr: '', note: '', at: 1 });
    await opt.seed?.(set);
    app = await openApp(s.url, opt.app);
    await fn(app.page, { s, set });
    assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
}
const so = (p) => p.evaluate((A) => { const k = window.__kamy; return [k.stockOf(A).q, k.balance('ncc1'), JSON.stringify(k.realCap())]; }, A);
const don = (p) => p.evaluate(() => Object.entries(window.__kamy.RAW.PO).map(([id, o]) => ({ id, ...o })));
const ngay = (d) => { const x = new Date(Date.now() + d * 864e5); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

test('đặt 100, về 60 còn 40, hủy phiếu nhập thì còn 100; đặt không đổi tồn, nợ, vốn', () => shop(async (p) => {
  const truoc = await so(p);
  await p.evaluate(() => window.__kamy.go('nhap')); await p.click('#npob'); await p.click('#sh [data-pon]');
  await p.click('#sh [data-sv]'); assert.match(await p.innerText('#toast'), /Chọn nhà cung cấp/);
  await p.selectOption('#po-p', 'ncc1'); await p.fill('#po-e', ngay(5));
  await p.fill('#po-r [data-k="code"]', 'a01'); await p.fill('#po-r [data-k="color"]', 'Đen'); await p.fill('#po-r [data-k="qty"]', '100'); await p.fill('#po-r [data-k="price"]', '45.000');
  await p.click('#sh [data-sv]'); await p.waitForSelector('#sh [data-poin]');
  const [o] = await don(p); assert.equal(o.lines[0].fab, A); assert.equal(o.lines[0].price, 45000);
  assert.deepEqual(await so(p), truoc);
  await p.evaluate(() => window.__kamy.go('kho')); await p.waitForFunction((A) => /Đang về 100 m/.test(document.querySelector(`[data-fab="${A}"]`).textContent), A);
  await p.evaluate((id) => window.__kamy.poView(id), o.id); await p.click('#sh [data-poin]');
  await p.waitForFunction(() => document.querySelector('#v-nhap').classList.contains('on'));
  assert.equal(await p.inputValue('#npart'), 'ncc1'); assert.match(await p.innerText('#npo'), new RegExp(o.no));
  await p.selectOption('#npart', 'ncc2'); assert.match(await p.innerText('#npo'), /nhà cung cấp khác/); await p.selectOption('#npart', 'ncc1');
  await p.evaluate(() => { const k = window.__kamy; k.NB[0].cols[0].rl = ['60']; k.renderNhap(); });
  await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.RAW.MV.some((m) => m.po) && /Đã nhập 1 cây/.test(document.querySelector('#sh').textContent));
  const mv = await p.evaluate(() => window.__kamy.RAW.MV.find((m) => m.po)); assert.equal(mv.po, o.id); assert.equal(mv.total, 2700000);
  await p.evaluate((id) => window.__kamy.poView(id), o.id); assert.match(await p.innerText('#sh table.it tbody tr'), /100 m\s+60\s+40/);
  await p.evaluate(() => window.__kamy.go('nhap')); assert.equal(await p.isHidden('#npo'), true, 'phiếu sau không còn gắn đơn');
  await p.evaluate(async (id) => { const k = window.__kamy; await k.db.doc('moves/' + id).delete(); }, mv.id);
  await p.waitForFunction(() => !window.__kamy.RAW.MV.some((m) => m.po));
  await p.evaluate((id) => window.__kamy.poView(id), o.id); assert.match(await p.innerText('#sh table.it tbody tr'), /100 m\s+0\s+100/);
}));

const D = (more) => ({ no: 'DH1', partner: 'ncc1', st: 'open', at: 1, by: 'Demo', eta: '', note: '', cur: 'vnd', lines: [{ fab: A, code: 'A01', name: '', color: 'Đen', qty: 100, unit: 'm', price: 0 }], ...more });
test('quá hẹn tô đỏ; đóng đơn rồi mở lại; mỗi nơi một danh sách', () => shop(async (p) => {
  await p.evaluate(() => window.__kamy.go('nhap')); assert.match(await p.innerText('#npob'), /2 đơn đang về · 1 quá hẹn/);
  await p.click('#npob'); assert.equal(await p.locator('#po-l [data-poid]').count(), 2); assert.equal(await p.getAttribute('#po-l .polate', 'data-poid'), 'tre');
  await p.click('[data-poid="tre"]'); await p.click('#sh [data-pocl]'); await p.click('#sh2 [data-y]'); await p.waitForSelector('#sh [data-poop]');
  assert.equal((await don(p)).find((o) => o.id === 'tre').st, 'closed');
  await p.click('#sh [data-poop]'); await p.waitForSelector('#sh [data-pocl]');
}, { seed: async (set) => { await set('porders', 'tre', D({ eta: ngay(-2) })); await set('porders', 'som', D({ no: 'DH2', eta: ngay(3) })); await set('porders', 'cn', D({ no: 'DH3', br: CN })); } }));

test('điện thoại 360 px: khung đặt hàng không tràn ngang', () => shop(async (p) => {
  await p.evaluate(() => window.__kamy.poForm()); await p.click('#sh [data-poa]');
  assert.ok(await p.evaluate(() => { const s = document.querySelector('#sh'); return s.scrollWidth <= s.clientWidth + 1; }));
  await p.screenshot({ path: process.env.ANH_DD || undefined });
}, { app: { viewport: { width: 360, height: 740 } } }));

test('+ Mới nhà cung cấp khi đang sửa đơn: hủy hay lưu đều giữ phần đã gõ', () => shop(async (p) => {
  await p.evaluate(() => window.__kamy.poForm('d')); await p.fill('#po-r [data-k="qty"]', '77');
  await p.click('#sh [data-popn]'); await p.waitForSelector('#pf-n'); await p.click('#shbk'); await p.waitForSelector('#po-p');
  assert.equal(await p.inputValue('#po-r [data-k="qty"]'), '77');
  await p.click('#sh [data-popn]'); await p.fill('#pf-n', 'NCC Ba'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => document.querySelector('#po-p')?.selectedOptions[0]?.textContent === 'NCC Ba');
  assert.equal(await p.inputValue('#po-r [data-k="qty"]'), '77');
  await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.RAW.PO.d.lines[0].qty === 77);
}, { seed: (set) => set('porders', 'd', D()) }));

test('hai màu hai giá trong một mã: phiếu nhập để trống giá và báo', () => shop(async (p) => {
  await p.evaluate(() => window.__kamy.poView('d')); await p.click('#sh [data-poin]'); await p.waitForFunction(() => document.querySelector('#v-nhap').classList.contains('on'));
  assert.equal(await p.evaluate(() => window.__kamy.NB[0].price || ''), ''); assert.match(await p.innerText('#toast'), /A01[\s\S]*khác giá/);
}, { seed: (set) => { const l = D().lines[0]; return set('porders', 'd', D({ lines: [{ ...l, price: 50000 }, { ...l, color: 'Đỏ', price: 60000 }] })); } }));
