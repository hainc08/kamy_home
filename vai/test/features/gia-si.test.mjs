// CR-033: giá lẻ, giá sỉ theo nhóm khách.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn, vai = { role: 'owner' }) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => { const r = await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
  try {
    for (const [id, o] of [['f1', { priceSi: 52000 }], ['f2', {}]]) {
      await put('fabrics', id, { code: 'K' + id, name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000, ...o });
      await put('rolls', 'r' + id, { fab: id, color: 'Đen', lot: 'L1', n: 1, len: 100, left: 80, cost: 40000, unit: 'm', at: 1 });
    }
    for (const [id, tier] of [['si', 'si'], ['cu', 'si'], ['le', 'le'], ['ko', '']]) await put('partners', id, { kind: 'customer', name: 'Mối ' + id, at: 1, ...(tier ? { tier } : {}) });
    await put('moves', 'm1', { type: 'out', no: 'B1', partner: 'cu', sub: 550000, disc: 0, total: 550000, cost: 400000, at: Date.now() - 60000, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 10, price: 55000, amt: 550000, cost: 400000, whole: 0, cuts: [{ roll: 'rf1', qty: 10, cost: 40000 }] }] });
    const tk = await taoTk(s, ad, { username: 'nhanvien', ...vai });
    a = await openApp(s.url, { cookie: tk.cookie }); const p = a.page; p.setDefaultTimeout(8000);
    const o = '#blines input[data-k="price"]', gia = () => p.inputValue(o);
    const chon = async (kh, fab = 'f1') => { await p.selectOption('#bpart', kh); await p.evaluate((f) => { const k = window.__kamy; if (k.SL[0].fab !== f) k.SL = [{ fab: f, color: 'Đen', mode: 'cut', qty: '5', roll: '', sel: [], price: '' }]; k.renderBan(); }, fab); return gia(); };
    await p.evaluate(() => window.__kamy.go('ban'));
    await fn({ p, put, chon, gia, o }); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}

test('điền giá: lần trước của khách, rồi giá theo nhóm, không thì để trống; đổi khách điền lại; sửa tay thì giữ', () => shop(async ({ p, chon, gia, o }) => {
  assert.equal(await chon('si'), '52000'); assert.equal(await chon('le'), '60000'); assert.equal(await chon('cu'), '55000', 'đã từng mua: giá lần trước');
  assert.equal(await chon('ko'), '', 'chưa chọn nhóm: như cũ'); assert.match(await p.getAttribute(o, 'placeholder'), /niêm yết 60k/);
  assert.equal(await chon('@le'), ''); assert.equal(await chon('si', 'f2'), '', 'mẫu chưa có giá sỉ'); assert.match(await p.getAttribute(o, 'placeholder'), /chưa có giá sỉ/i);
  await p.fill(o, '51000'); assert.equal(await chon('le', 'f2'), '51000'); assert.equal(await gia(), '51000');
}));

test('đổi nhóm của khách khi phiếu đang mở thì giá tự điền đổi theo', () => shop(async ({ p, put, chon, o }) => {
  assert.equal(await chon('si'), '52000'); await put('partners', 'si', { kind: 'customer', name: 'Mối si', at: 1, tier: 'le' });
  await p.waitForFunction((o) => document.querySelector(o).value === '60000', o);
}));

test('người không được sửa giá: khách sỉ lấy giá sỉ, khách khác lấy giá lẻ', () => shop(async ({ chon }) => {
  assert.equal(await chon('si'), '52000'); assert.equal(await chon('ko'), '60000'); assert.equal(await chon('@le'), '60000'); assert.equal(await chon('si', 'f2'), '');
}, { role: 'sales' }));

test('ghi giá sỉ ở mẫu vải, nhóm giá ở khách; sửa thông tin khác không mất', () => shop(async ({ p }) => {
  const luu = async () => { await p.click('#sh [data-sv]'); await p.waitForFunction(() => !document.querySelector('#sh [data-sv]')); };
  await p.evaluate(() => window.__kamy.fabView('f2')); await p.click('#sh [data-edit]'); assert.equal(await p.inputValue('#ff-si'), ''); await p.fill('#ff-si', '50k'); await luu();
  assert.equal(await p.evaluate(() => window.__kamy.F.f2.priceSi), 50000); assert.match(await p.innerText('#sh'), /50\.000 đ\s*giá sỉ/);
  await p.click('#sh [data-edit]'); await p.fill('#ff-note', 'x'); await luu(); assert.equal(await p.evaluate(() => window.__kamy.F.f2.priceSi), 50000);
  await p.click('#sh [data-edit]'); await p.fill('#ff-si', ''); await luu(); assert.equal(await p.evaluate(() => 'priceSi' in window.__kamy.F.f2), false);
  await p.evaluate(() => window.__kamy.partnerView('ko')); await p.click('#sh [data-edit]'); assert.equal(await p.locator('#pf-t .on').innerText(), 'Chưa chọn'); await p.click('#pf-t [data-tier="si"]'); await luu();
  assert.equal(await p.evaluate(() => window.__kamy.PA.ko.tier), 'si'); assert.match(await p.innerText('#sh'), /Khách sỉ/);
  await p.click('#sh [data-edit]'); await p.click('#pf-t [data-tier=""]'); await luu(); assert.equal(await p.evaluate(() => 'tier' in window.__kamy.PA.ko), false);
}));

test('sau rà: giá mẫu vải đổi khi phiếu đang mở thì giá tự điền đổi theo, giá gõ tay thì giữ', () => shop(async ({ p, put, chon, gia, o }) => {
  const doi = async (priceSi) => { await put('fabrics', 'f1', { code: 'Kf1', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000, priceSi }); await p.waitForFunction((v) => window.__kamy.F.f1.priceSi === v, priceSi); };
  assert.equal(await chon('si'), '52000'); await doi(50000); await p.waitForFunction((o) => document.querySelector(o).value === '50000', o);
  await p.fill(o, '50000'); await doi(48000); await p.evaluate(() => window.__kamy.renderBan()); assert.equal(await gia(), '50000');
}));

test('sau rà: khách trả lại điền giá đúng khách; đổi khách điền lại; gõ tay thì giữ', () => shop(async ({ p }) => {
  await p.evaluate(() => window.__kamy.go('nhap')); await p.click('#nmode [data-m="ret"]'); await p.fill('#bc-0', 'Kf1'); await p.keyboard.press('Tab');
  const cho = (v) => p.waitForFunction((v) => document.querySelector('#bp-0')?.value === v, v);
  await cho('60000'); await p.selectOption('#npart', 'si'); await cho('52000'); await p.selectOption('#npart', 'cu'); await cho('55000'); await p.selectOption('#npart', 'ko'); await cho('60000');
  await p.fill('#bp-0', '51000'); await p.selectOption('#npart', 'si'); await cho('51000');
}));

test('sau rà: người không sửa được giá, không sửa được khách thì không chọn được nhóm giá', () => shop(async ({ p }) => {
  await p.click('#bpartn'); await p.waitForSelector('#pf-n'); assert.equal(await p.locator('#pf-t').count(), 0);
  await p.fill('#pf-n', 'Mối mới'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => Object.values(window.__kamy.PA).some((x) => x.name === 'Mối mới'));
}, { role: 'sales' }));
