// CR-107: bấm Sửa phiếu thì phiếu cũ còn nguyên trong sổ; chỉ lúc lưu bản sửa mới thay. Đối tác còn nợ thì không xóa được.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import fs from 'node:fs';
import { openApp } from '../helpers/app.mjs';

// Trong Kamyhome server ghép luật câu báo thành /vai/kamy-cau.js; bản chạy riêng của test thì nạp tay.
const CAU = '(function () {\n' + fs.readFileSync(new URL('../../../local/suaphieu.mjs', import.meta.url), 'utf8').replace(/^export /gm, '') + '\nwindow.kpCau = { spCau, spDong, spKho };\n})();';

const PIN = '2468', T = Date.now() - 60000;
async function shop(fn) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 }); await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 }); await put('partners', 'no', { kind: 'customer', name: 'Khách Nợ', at: 1, ob: 500000 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 10, cost: 40000, unit: 'm', at: 1, src: 'n0' });
    await put('moves', 'm1', { type: 'out', no: 'B1', partner: 'kh', sub: 2400000, disc: 0, total: 2400000, cost: 1600000, at: T, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 40, price: 60000, amt: 2400000, cost: 1600000, whole: 0, cuts: [{ roll: 'r1', qty: 40, cost: 40000 }] }] });
    await put('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'L2', n: 1, len: 20, left: 20, cost: 40000, unit: 'm', at: 2, src: 'm2' });
    await put('moves', 'm2', { type: 'in', no: 'N1', partner: 'ncc', total: 800000, at: T - 5000, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', lot: 'L2', lens: [20], qty: 20, price: 40000, cost: 40000, rolls: ['r2'] }], buy: [{ code: 'K01', cur: 'vnd', cny: 0, rate: 0, vnd: 800000, kg: 0, kgp: 0, ship: 0, k: 1 }] });
    const cookie = (await taoTk(s, ad, { username: 'chu', role: 'owner' })).cookie;
    a = await openApp(s.url, { cookie }); const p = a.page; p.setDefaultTimeout(6000); await p.addInitScript(CAU); await p.evaluate(CAU);
    const so = () => p.evaluate(() => { const k = window.__kamy, R = k.RAW; return { phieu: R.MV.map(m => m.no).sort(), kho: Object.fromEntries(Object.entries(R.RL).filter(([i]) => i[0] === 'r').map(([i, r]) => [i, r.left])), no: k.balance('kh'), ncc: k.balance('ncc') }; });
    const sua = async id => { await p.evaluate(i => window.__kamy.slipView(i), id); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
    await fn({ p, so, sua, s, cookie }); assert.deepEqual(a.errors.filter(e => !/requestfailed .*\/api\/events/.test(e)), []); // tải lại trang thì luồng cũ tự đứt
  } finally { await a?.close(); await s.stop(); }
}
const khoMoi = (p, n) => p.waitForFunction(n => window.__kamy.RAW.MV.filter(m => m.type === n[0]).some(m => m.edited === n[1]), n);

test('sửa phiếu bán: bỏ dở thì sổ không đổi; lưu thì báo một câu rồi mới thay', () => shop(async ({ p, so, sua }) => {
  const dau = await so(); await sua('m1'); await p.waitForSelector('#bedit:not([hidden])'); assert.match(await p.textContent('#bedit'), /giữ nguyên/);
  await p.waitForTimeout(400); await p.click('#nav [data-v=kho]'); await p.waitForTimeout(300); assert.deepEqual(await so(), dau, 'bỏ dở'); assert.equal(await p.evaluate(() => document.querySelector('#edw').hidden), true, 'không báo sửa dở');
  await p.reload(); await p.waitForFunction(() => window.__kamy?.loaded === true); await p.waitForTimeout(900); assert.deepEqual(await so(), dau, 'tải lại trang');
  await p.evaluate(() => window.__kamy.go('ban')); await p.waitForSelector('#bedit:not([hidden])'); await p.fill('#blines [data-k=qty]', '45'); await p.click('#bsave'); await p.click('#sh [data-sv]');
  const cau = await p.textContent('#sh2 [data-kpcau]'); assert.equal(cau, 'K01 Đen 40 → 45 m: khách Khách Thử tăng nợ 300.000 đ, kho K01 Đen −5.');
  if (await p.$('#sh2 #gt-p')) await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#sh .okb'); await khoMoi(p, ['out', 'B1']);
  const sau = await so(); assert.deepEqual([sau.kho.r1 + sau.kho.r2, sau.no, sau.phieu.length], [25, 2700000, 2]);
}));
test('sửa phiếu nhập: bỏ dở thì cây vải còn nguyên; lưu thì nợ nhà cung cấp theo', () => shop(async ({ p, so, sua }) => {
  const dau = await so(); await sua('m2'); await p.waitForSelector('#nedit:not([hidden])'); await p.waitForTimeout(300); assert.deepEqual((await so()).kho, dau.kho, 'chưa đổi kho');
  await p.evaluate(() => { const k = window.__kamy; k.NB[0].cols[0].rl = ['15']; k.renderNhap(); }); await p.click('#nsave'); await p.click('#sh [data-sv]'); assert.match(await p.textContent('#sh2 [data-kpcau]'), /^K01 Đen 20 → 15 m.*: nhà cung cấp Xưởng Thử bớt nợ .* đ, kho K01 Đen −5\.$/);
  if (await p.$('#sh2 #gt-p')) await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await khoMoi(p, ['in', 'N1']); const sau = await so(); assert.equal(sau.kho.r2, undefined); assert.equal(sau.phieu.length, 2);
}));
test('máy khác đổi phiếu trong lúc đang sửa: không ghi đè', () => shop(async ({ p, so, sua, s, cookie }) => {
  await sua('m1'); await p.waitForSelector('#bedit:not([hidden])'); const ad = await admin(s), m = await p.evaluate(() => { const { id, ...d } = window.__kamy.RAW.MV.find(m => m.id === 'm1'); return d; });
  assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c: 'moves', id: 'm1', data: { ...m, total: 2300000, disc: 100000 } } })).status, 200); await p.waitForFunction(() => window.__kamy.RAW.MV.find(m => m.id === 'm1').total === 2300000);
  await p.click('#bsave'); await p.click('#sh [data-sv]'); if (await p.$('#sh2 [data-kpcau]')) await p.click('#sh2 [data-y]'); await p.waitForFunction(() => /sửa ở máy khác/.test(document.body.innerText)); assert.equal((await so()).phieu.length, 2);
}));
test('khách còn nợ đầu kỳ: màn hình và server đều không cho xóa', () => shop(async ({ p, s, cookie }) => {
  assert.equal((await api(s.url, '/api/pin', { cookie, body: { pin: PIN } })).status, 200);
  const r = await api(s.url, '/api/delete', { cookie, body: { c: 'partners', id: 'no' } }); assert.equal(r.status, 409);
  await p.evaluate(() => window.__kamy.partnerView('no')); await p.click('#sh [data-del]'); await p.waitForFunction(() => /còn công nợ/.test(document.querySelector('#toast').textContent)); assert.ok(await p.evaluate(() => !!window.__kamy.RAW.PA.no));
}));
