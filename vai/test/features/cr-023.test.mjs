// CR-023: vốn có tiền trả trước NCC, nhập Excel không nhầm cột, dải phiếu lưu lỗi, rà soát dữ liệu, mất mạng, hết phiên.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', CU = Date.now() - 3 * 864e5;
async function shop(seed, fn, tk = { username: 'chu', role: 'owner' }) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 43500 });
    for (const [id, kind, name] of [['kh', 'customer', 'Khách Thử'], ['ncc', 'supplier', 'Xưởng Thử'], ['xe', 'service', 'Xe Thử']]) await put('partners', id, { kind, name, at: 1 });
    await seed(put);
    a = await openApp(s.url, { cookie: tk ? (await taoTk(s, ad, tk)).cookie : ad });
    a.page.setDefaultTimeout(6000); await fn(a.page, { s, ad, put }); assert.deepEqual(a.errors.filter(e => !/requestfailed|Failed to load resource/.test(e)), []); // lỗi mạng do test cố ý chặn
  } finally { await a?.close(); await s.stop(); }
}
const cay = (o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 43500, unit: 'm', at: CU, src: 'n1', ...o });

test('vốn thực tế: có dòng tiền shop trả trước NCC, vốn không đổi khi trả trước', () => shop(async put => {
  await put('funds', 'q', { acc: 'cash', kind: 'in', amount: 20000000, at: CU });
  await put('payments', 't', { partner: 'ncc', dir: 'out', amount: 10000000, method: 'cash', at: CU, note: '' });
}, async p => {
  const V = await p.evaluate(() => window.__kamy.realCap());
  assert.deepEqual([V.ap, V.net], [10000000, 20000000]);
  await p.evaluate(() => document.querySelector('[data-v="baocao"]').click());
  await p.click('#rhero [data-vtd]');
  assert.match(await p.locator('#rvt').innerText(), /trả trước NCC, chi phí[^\n]*\n?\s*\+10\.000\.000/);
}));

test('nhập Excel: cột Màu trước Mã vải, Nội dung trước Số tiền vẫn nhận đúng cột', () => shop(async () => {}, async p => {
  const r = await p.evaluate(() => {
    const k = window.__kamy;
    return {
      s: k.obStockFromRows([['Màu', 'Mã vải', 'Tên vải', 'Số mét từng cây', 'Giá vốn'], ['Đen', 'Z5', 'Kate', '50 48', 45000]]),
      d: k.obDebtFromRows([['Tên', 'Nội dung', 'Số tiền'], ['Khách Một', 'nợ tháng 11', '12500000']]),
      m: k.obStockFromRows([['Mã', 'Màu', 'Số mét từng cây'], ['Z6', 'Kem', '30']]),
      t: k.obStockFromRows([['Mã vải', 'Tên vải', 'Đơn vị (m / yd / kg)', 'Màu', 'Số mét từng cây (cách nhau dấu cách, VD: 50 48,5 52 hoặc 10x50)', 'Tồn kỳ trước: tổng, không kiểm từng cuộn (VD: 1250,5)', 'Giá vốn 1 đơn vị (đ)', 'Giá bán 1 đơn vị (đ)'], ['K01', 'Kate Ý', 'yd', 'Đen', '50 48,5', '', '45000', '70000'], ['K02', 'Lụa', 'm', 'Kem', '', '1250,5', '30000', '']]),
    };
  });
  assert.deepEqual(r.s.map(x => [x.code, x.color, x.name, x.lens, x.cost]), [['Z5', 'Đen', 'Kate', [50, 48], 45000]]);
  assert.deepEqual(r.d.map(x => [x.name, x.amount, x.note]), [['Khách Một', 12500000, '']]);
  assert.deepEqual(r.m.map(x => [x.code, x.color, x.lens]), [['Z6', 'Kem', [30]]]);
  assert.deepEqual(r.t.map(x => [x.code, x.name, x.unit, x.color, x.lens, x.bulk, x.cost, x.price]), [['K01', 'Kate Ý', 'yd', 'Đen', [50, 48.5], 0, 45000, 70000], ['K02', 'Lụa', 'm', 'Kem', [], 1250.5, 30000, 0]]);
}));

const BAN = async (p) => {
  await p.evaluate(() => { const k = window.__kamy; k.BP = 'kh'; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '10', roll: '', sel: [], act: {}, price: '60000' }]; k.renderBan(); });
  await p.evaluate(() => window.__kamy.go('ban')); await p.click('#bsave'); await p.click('#sh [data-sv]');
};
test('bán lúc mất mạng: đầu trang báo phiếu chưa lưu, tải lại vẫn còn, Làm lại ra đúng phiếu, lưu được thì hết báo', () => shop(async put => { await put('rolls', 'r1', cay()); }, async p => {
  p.setDefaultTimeout(20000);
  await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 50);
  for (const u of ['**/api/batch', '**/api/me']) await p.route(u, r => r.abort()); await BAN(p); // chặn cả /api/me: còn hỏi thăm được thì app coi là có mạng lại
  await p.waitForSelector('#warn [data-fl]');
  assert.match(await p.innerText('#warn'), /1[\s\S]*phiếu chưa lưu được[\s\S]*Bán vải[\s\S]*Khách Thử[\s\S]*600\.000/);
  await p.waitForSelector('#warn [data-net]');                       // mất kết nối: dải đỏ
  for (const u of ['**/api/batch', '**/api/me']) await p.unroute(u);
  await p.waitForSelector('#warn [data-net]', { state: 'detached' }); // nối lại thì tự ẩn
  await p.reload(); await p.waitForFunction(() => window.__kamy?.loaded);
  await p.waitForSelector('#warn [data-fl]');
  await p.evaluate(() => { const k = window.__kamy; k.SL = []; k.BP = ''; k.renderBan(); });
  await p.click('#warn [data-fl]'); assert.match(await p.innerText('#sh'), /chưa rõ đã vào sổ/);
  await p.click('#sh [data-flredo]');
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy; return [k.BP, k.SL.map(l => [l.fab, l.qty, l.price])]; }), ['kh', [['f1', '10', '60000']]]);
  assert.ok(await p.isVisible('#v-ban'));
  await p.click('#bsave'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.MV.some(m => m.type === 'out'));
  await p.waitForSelector('#warn [data-fl]', { state: 'detached' });
  assert.equal(await p.evaluate(() => window.__kamy.stockOf('f1').q), 40);
}));

test('phiếu lưu lỗi: Bỏ phải xác nhận; lưu lại ngay được thì tự hết báo', () => shop(async put => { await put('rolls', 'r1', cay()); }, async p => {
  p.setDefaultTimeout(20000);
  await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 50);
  let n = 0; await p.route('**/api/batch', r => (n++ < 1 ? r.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"conflict"}' }) : r.continue()));
  await BAN(p); await p.waitForSelector('#warn [data-fl]');
  assert.match(await p.innerText('#warn'), /máy khác vừa thay đổi/);
  await p.click('#sh [data-sv]');                                     // vẫn ở phiếu, bấm Lưu lại
  await p.waitForSelector('#warn [data-fl]', { state: 'detached' });
  await p.evaluate(() => document.querySelector('#ov.on') && document.querySelector('#ov').click());
  await p.route('**/api/batch', r => r.fulfill({ status: 403, contentType: 'application/json', body: '{"error":"permission-denied"}' }));
  await p.evaluate(async () => { try { await window.__kamy.db.collection('payments').doc().set({ partner: 'kh', dir: 'in', amount: 250000, method: 'cash', at: Date.now(), note: '' }); } catch {} });
  await p.waitForSelector('#warn [data-fl]'); assert.match(await p.innerText('#warn'), /Thu tiền[\s\S]*250\.000[\s\S]*quyền/);
  await p.click('#warn [data-fl]'); await p.click('#sh [data-flx]'); await p.click('#sh2 [data-n]');
  assert.ok(await p.isVisible('#warn [data-fl]'));
  await p.click('#sh [data-flx]'); await p.click('#sh2 [data-y]');
  await p.waitForSelector('#warn [data-fl]', { state: 'detached' });
}));

test('hết phiên lúc đang làm: khung đăng nhập hiện trên màn đang làm, không tải lại trang, đăng nhập xong lưu tiếp', () => shop(async () => {}, async p => {
  p.setDefaultTimeout(15000);
  await p.evaluate(() => { window.__chua_tai_lai = 1; });
  await p.click('#nav [data-v="kho"]'); await p.click('#nav [data-v="thuchi"]'); await p.click('#tcb [data-tc="ex"]');
  await p.fill('#ex-a', '85k'); await p.fill('#ex-n', 'mua kéo cắt vải');
  let n = 0; await p.route('**/api/batch', r => (n++ < 1 ? r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"session_expired"}' }) : r.continue()));
  await p.click('#sh [data-sv]');
  await p.waitForSelector('input[name="username"]');
  assert.match(await p.innerText('body'), /Phiên đăng nhập đã hết/);
  await p.fill('input[name="username"]', 'chu'); await p.fill('input[name="password"]', '123456'); await p.click('form button');
  await p.waitForFunction(() => window.__kamy.EX.some(e => e.note === 'mua kéo cắt vải' && e.amount === 85000));
  assert.equal(await p.evaluate(() => window.__chua_tai_lai), 1);
  await p.evaluate(() => fetch('/api/logout', { method: 'POST' }));   // phiên hết hẳn: kết nối nhận dữ liệu báo 401
  await p.waitForSelector('input[name="username"]');
  await p.fill('input[name="username"]', 'chu'); await p.fill('input[name="password"]', '123456'); await p.click('form button');
  await p.waitForSelector('input[name="username"]', { state: 'detached' });
  assert.equal(await p.evaluate(() => window.__chua_tai_lai), 1);
  await p.evaluate(() => window.__kamy.db.collection('payments').doc().set({ partner: 'kh', dir: 'in', amount: 1000, method: 'cash', at: Date.now(), note: 'sau khi đăng nhập lại' }));
  await p.waitForFunction(() => window.__kamy.PY.some(y => y.note === 'sau khi đăng nhập lại'));
}));

test('rà soát: chủ shop thấy báo mục cần rà soát ở trang chủ, mở ra thấy từng mục và xem được phiếu', () => shop(async put => {
  await put('rolls', 'r1', cay({ left: 50 }));
  await put('moves', 'b1', { type: 'out', no: 'B-loi', partner: 'kh', sub: 3000000, disc: 0, total: 3000000, cost: 1, at: CU, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 50, price: 60000, amt: 3000000, cost: 1, whole: 1, cuts: [{ roll: 'r1', qty: 50, cost: 43500, whole: 1 }, { roll: 'khong-co', qty: 1, cost: 1 }] }] });
}, async p => {
  await p.click('#nav [data-v="kho"]');
  await p.waitForSelector('#audit [data-au]');
  assert.match(await p.innerText('#audit'), /2[\s\S]*mục cần rà soát/);
  await p.click('#audit [data-au]');
  const t = await p.innerText('#sh'); assert.match(t, /B-loi[\s\S]*cây không còn/); assert.match(t, /bán nguyên cây/);
  await p.click('#sh [data-auv="0"]'); await p.waitForFunction(() => /B-loi/.test(document.querySelector('#sh')?.innerText || ''));
}));

test('rà soát: nhân viên bán hàng không thấy dải rà soát', () => shop(async put => {
  await put('payments', 'y', { partner: 'kh', dir: 'in', amount: 1, method: 'cash', move: 'khong-co', at: CU, note: '' });
}, async p => {
  await p.click('#nav [data-v="kho"]'); await p.waitForTimeout(1500);
  assert.equal(await p.locator('#audit [data-au]').count(), 0);
}, { username: 'nvban', role: 'sales' }));

test('review: phiếu khách A chưa lưu được vẫn còn khi lưu được phiếu khách B; hủy phiếu lỗi ghi đúng là Hủy phiếu', () => shop(async put => {
  await put('rolls', 'r1', cay()); await put('partners', 'kh2', { kind: 'customer', name: 'Khách Hai', at: 1 });
}, async p => {
  p.setDefaultTimeout(20000);
  await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 50);
  await p.route('**/api/batch', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal"}' }));
  await BAN(p); await p.waitForSelector('#warn [data-fl]');
  await p.evaluate(() => document.querySelector('#ov.on') && document.querySelector('#ov').click());
  await p.unroute('**/api/batch');
  await p.evaluate(() => { const k = window.__kamy; k.BP = 'kh2'; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '5', roll: '', sel: [], act: {}, price: '60000' }]; k.renderBan(); });
  await p.click('#bsave'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.MV.some(m => m.type === 'out' && m.partner === 'kh2'));
  await p.waitForTimeout(500);
  assert.match(await p.innerText('#warn'), /1[\s\S]*phiếu chưa lưu được[\s\S]*Khách Thử/);
  const w = await p.evaluate(() => window.__kamy.flDesc([{ c: 'rolls', id: 'r1', d: { fab: 'f1' } }, { c: 'holds', id: 'h', d: { partner: 'kh' } }, { c: 'moves', id: 'm', d: null }, { c: 'voids', id: 'm', d: { no: 'B-9', type: 'out' } }]).what);
  assert.equal(w, 'Hủy phiếu B-9');
}));
