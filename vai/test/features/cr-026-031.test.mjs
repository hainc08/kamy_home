// CR-026 rút tiền có lý do; CR-027 nút nhanh trang chủ; CR-028 sắp xếp tồn kho; CR-029 nên nhập lại; CR-030 xóa mẫu tạo nhầm; CR-031 vị trí để hàng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', D = (n) => Date.now() - n * 864e5;
async function shop(fn) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const put = async (c, id, data, ck = ad) => { const r = await api(s.url, '/api/set', { cookie: ck, body: { c, id, data } }); return r; };
    const ok = async (...a) => { const r = await put(...a); assert.equal(r.status, 200, a[0] + '/' + a[1] + JSON.stringify(r.json)); };
    await ok('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await ok('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000, at: 1 });
    await ok('fabrics', 'f2', { code: 'K02', name: 'Lụa', unit: 'm', colors: ['Kem'], cost: 40000, price: 60000, at: 2 });
    await ok('fabrics', 'f3', { code: 'K03', name: 'Voan', unit: 'm', colors: ['Trắng'], cost: 40000, price: 60000, at: 3 });
    await ok('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 8, cost: 40000, unit: 'm', at: D(40) });
    await ok('rolls', 'r2', { fab: 'f2', color: 'Kem', lot: 'L1', n: 1, len: 90, left: 90, cost: 40000, unit: 'm', at: D(40) });
    await ok('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 });
    await ok('moves', 'b1', { type: 'out', no: 'B1', partner: 'kh', total: 1800000, sub: 1800000, at: D(5), lines: [{ fab: 'f1', color: 'Đen', qty: 30, price: 60000, amt: 1800000, cost: 1200000, cuts: [{ roll: 'r1', qty: 30 }] }] });
    const moApp = async (ck, viewport = { width: 390, height: 844 }) => { const a = await openApp(s.url, { cookie: ck, viewport }); mo.push(a); a.page.setDefaultTimeout(8000); return a.page; };
    const db = (c) => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    await fn({ s, ad, chu, put, ok, moApp, db });
    for (const a of mo) assert.deepEqual(a.errors.filter((e) => !/40[0-9]|requestfailed|ERR_FAILED/.test(e)), []);
  } finally { for (const a of mo) await a.close(); await s.stop(); }
}
// file dữ liệu ghi sau câu trả lời một nhịp: chờ tới khi đúng
const den = async (get, want) => { for (let i = 0; i < 40 && JSON.stringify(get()) !== JSON.stringify(want); i++) await new Promise((r) => setTimeout(r, 50)); assert.deepEqual(get(), want); };
const co = (p, re, sel) => p.waitForFunction(([r, q]) => new RegExp(r).test(document.querySelector(q)?.innerText || ''), [re.source, sel]);

test('CR-026: rút ra phải chọn lý do, Khác phải ghi chú; lịch sử quỹ có tổng theo lý do; vốn thực tế có dòng đã rút', () => shop(async ({ chu, ok, moApp, db }) => {
  await ok('funds', 'o', { acc: 'cash', kind: 'open', amount: 20000000, at: D(30) });
  const p = await moApp(chu.cookie);
  await p.evaluate(() => window.__kamy.go('baocao')); await p.click('[data-fadd]'); await p.click('#sh [data-md="out"]');
  await p.fill('#fu-a', '2000000'); await p.click('#sh [data-sv]'); await co(p, /Chọn lý do rút/, '#toast');
  await p.selectOption('#fu-why', 'other'); await p.click('#sh [data-sv]'); await co(p, /ghi chú/, '#toast');
  await p.selectOption('#fu-why', 'profit'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => Object.values(window.__kamy.RAW.FU).some((x) => x.kind === 'out'));
  await den(() => Object.values(db('funds')).filter((x) => x.kind === 'out').map((r) => [r.why, r.amount]), [['profit', -2000000]]);
  await p.click('[data-fhist]'); await co(p, /Đã rút theo lý do[\s\S]*Chủ lấy lãi[\s\S]*2\.000\.000/, '#sh');
  await p.click('#sh [data-x]'); await p.evaluate(() => { document.querySelector('#rvtd').open = true; }); await co(p, /Chủ đã rút khỏi shop[\s\S]*2\.000\.000/, '#rvt');
}));

test('CR-027: trang chủ có nút Khách trả lại, Trả vải lỗi NCC, Chốt sổ; thiếu quyền thì ẩn', () => shop(async ({ s, ad, chu, moApp }) => {
  const p = await moApp(chu.cookie);
  assert.deepEqual(await p.$$eval('#hq button', (L) => L.filter((b) => b.offsetParent).map((b) => b.textContent.trim())), ['↩ Khách trả lại', '⚠ Trả vải lỗi NCC', '🔒 Chốt sổ']);
  await p.click('#hq [data-q="ret"]'); await p.waitForSelector('#v-nhap.on'); assert.equal(await p.getAttribute('#nmode [data-m="ret"]', 'class'), 'on');
  await p.evaluate(() => window.__kamy.go('kho')); await p.click('#hq [data-q="rs"]'); await co(p, /Trả vải lỗi/, '#sh');
  await p.evaluate(() => window.__kamy.go('kho')); await p.click('#hq [data-q="close"]'); await co(p, /Chốt sổ/, '#sh');
  const nv = await taoTk(s, ad, { username: 'nvnhap', rights: ['n_in'] }); const q = await moApp(nv.cookie);
  assert.deepEqual(await q.$$eval('#hq button', (L) => L.filter((b) => b.offsetParent).map((b) => b.dataset.q)), ['rs']);
}));

test('CR-028, CR-029: xếp tồn ít → nhiều, nhiều → ít, nhớ lựa chọn; lọc Nên nhập chỉ ra mã bán chạy sắp hết', () => shop(async ({ chu, moApp }) => {
  const p = await moApp(chu.cookie), thu = () => p.$$eval('#klist [data-fab]', (L) => L.map((x) => x.dataset.fab));
  assert.deepEqual(await thu(), ['f1', 'f2', 'f3']);
  await p.selectOption('#ksort', 'asc'); await p.waitForFunction(() => document.querySelector('#klist [data-fab]').dataset.fab === 'f3'); assert.deepEqual(await thu(), ['f3', 'f1', 'f2']);
  await p.selectOption('#ksort', 'desc'); await p.waitForFunction(() => document.querySelector('#klist [data-fab]').dataset.fab === 'f2');
  await p.reload(); await p.waitForFunction(() => window.__kamy?.loaded); assert.equal(await p.inputValue('#ksort'), 'desc');
  await co(p, /^Nên nhập \(1\)$/, '#kf [data-f="re"]');
  await p.click('#kf [data-f="re"]'); await p.waitForFunction(() => document.querySelectorAll('#klist [data-fab]').length === 1);
  assert.match(await p.innerText('#klist [data-fab="f1"]'), /Nên nhập: bán 30 ngày 30 m · còn đủ khoảng 8 ngày · gợi ý nhập thêm 22 m/);
}));

test('CR-030: mẫu chưa dùng xóa được sau mật mã; mẫu đã dùng không có nút, server cũng chặn', () => shop(async ({ chu, put, moApp, db }) => {
  const p = await moApp(chu.cookie);
  await p.click('#klist [data-fab="f1"]'); await co(p, /K01/, '#sh'); assert.equal(await p.locator('#sh [data-fdel]').count(), 0);
  await p.evaluate(() => window.__kamy.go('kho')); await p.click('#klist [data-fab="f3"]'); await p.click('#sh [data-fdel]');
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => !window.__kamy.F.f3); assert.equal(db('fabrics').f3, undefined);
  const del = await put('fabrics', 'f1', null);
  assert.notEqual(del.status, 200);
}));

test('CR-031: ghi vị trí từng nơi không hỏi mật mã; thẻ mã, Bán vải, ô tìm của người giao đều thấy', () => shop(async ({ s, ad, chu, ok, moApp, db }) => {
  await ok('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
  const p = await moApp(chu.cookie);
  await p.click('#klist [data-fab="f1"]'); await p.click('#sh [data-loc]'); await p.fill('#loc-i', '  Kệ A2 '); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.F.f1.locs?.[''] === 'Kệ A2'); await den(() => db('fabrics').f1.locs, { '': 'Kệ A2' });
  await co(p, /📍 Kệ A2/, '#klist [data-fab="f1"]');
  await p.evaluate(() => { window.__kamy.go('ban'); window.__kamy.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '', roll: '', sel: [], price: '' }]; window.__kamy.renderBan(); });
  await co(p, /📍 Kệ A2/, '#v-ban');
  const g = await taoTk(s, ad, { username: 'giao1', role: 'shipper' }); const q = await moApp(g.cookie);
  await q.fill('#wk-q', 'k01'); await co(q, /Cửa hàng chính[^\n]*📍 Kệ A2/, '#wk-sr');
}));

test('CR-031: sửa thông tin mẫu vải không làm mất vị trí của nơi nào, kể cả vị trí máy khác vừa ghi', () => shop(async ({ ok, chu, moApp, db }) => {
  await ok('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
  const f = { ...db('fabrics').f1 }; await ok('fabrics', 'f1', { ...f, locs: { '': 'Kệ A2' } });
  const p = await moApp(chu.cookie); await p.click('#klist [data-fab="f1"]'); await p.click('#sh [data-edit]'); await p.fill('#ff-name', 'Kate mới');
  await ok('fabrics', 'f1', { ...f, locs: { '': 'Kệ A2', b1: 'Kho sau' } }); await p.waitForFunction(() => window.__kamy.F.f1.locs?.b1);
  await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.F.f1.name === 'Kate mới');
  await den(() => db('fabrics').f1.locs, { '': 'Kệ A2', b1: 'Kho sau' });
}));

test('CR-030: phiếu nhập đang điền dở có mẫu vừa bị xóa: báo, không ghi cây nào; lưu lại thì tạo mẫu mới', () => shop(async ({ s, ad, chu, moApp, db }) => {
  const p = await moApp(chu.cookie), truoc = Object.keys(db('rolls')).length;
  await p.evaluate(() => { const k = window.__kamy, b = (fab) => { const x = k.newNB(fab); x.price = '40000'; x.cols = [{ color: fab === 'f1' ? 'Đen' : 'Trắng', rl: ['50'] }]; x.ok = true; return x; }; k.go('nhap'); k.NB = [b('f1'), b('f3')]; k.renderNhap(); });
  const xoa = await api(s.url, '/api/delete', { cookie: ad, body: { c: 'fabrics', id: 'f3' } }); assert.equal(xoa.status, 200, JSON.stringify(xoa.json));
  await p.waitForFunction(() => !window.__kamy.F.f3);
  await p.click('#nsave'); await co(p, /K03.*vừa bị xóa/, '#toast');
  assert.equal(Object.keys(db('rolls')).length, truoc); assert.equal(Object.values(db('moves')).filter((m) => m.type === 'in').length, 0);
  assert.equal(await p.evaluate(() => window.__kamy.NB[1].fab), '');
}));

test('CR-026: báo cáo Tất cả các nơi cộng tiền rút của mọi nơi', () => shop(async ({ ok, chu, moApp }) => {
  await ok('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
  await ok('funds', 'w1', { acc: 'cash', kind: 'out', amount: -1000000, why: 'self', at: D(2) }); await ok('funds', 'w2', { acc: 'cash', kind: 'out', amount: -3000000, why: 'profit', br: 'b1', at: D(2) });
  const p = await moApp(chu.cookie); await p.evaluate(() => { window.__kamy.go('baocao'); document.querySelector('#rvtd').open = true; });
  await co(p, /Chủ đã rút khỏi shop[\s\S]*4\.000\.000/, '#rvt');
}));

test('CR-027: shop có chi nhánh, Chốt sổ ở trang chủ mở thẳng sổ của nơi đang xem', () => shop(async ({ ok, chu, moApp }) => {
  await ok('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
  const p = await moApp(chu.cookie); await p.click('#hq [data-q="close"]'); await co(p, /Chốt sổ/, '#sh h2'); assert.doesNotMatch(await p.innerText('#sh'), /Làm ở nơi nào/);
}));
