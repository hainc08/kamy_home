// CR-017: không đổi, không xóa mã vải đã phát sinh; dừng kinh doanh mã đã hết hàng, mở lại được, hàng quay về thì tự mở.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', NGAY = Date.now() - 1000;
const bam = { liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') };
const VAI = (o = {}) => ({ code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000, at: 1, ...o });
const DUNG = { off: 1700000000000, offBy: 'Người Thử' };
const cay = (left, o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left, cost: 40000, unit: 'm', at: 1, ...o });
const BAN = (o = {}) => ({ type: 'out', no: 'B1', partner: 'kh', sub: 3000000, disc: 0, total: 3000000, cost: 2000000, at: NGAY, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 50, price: 60000, amt: 3000000, cost: 2000000, whole: 1, cuts: [{ roll: 'r1', qty: 50, cost: 40000, whole: 1 }] }], ...o });
const CHUYEN = { type: 'tr', no: 'C1', st: 'wait', to: 'b1', at: NGAY, by: 'A', note: '', total: 0, cost: 200000, lines: [{ fab: 'f1', color: 'Đen', qty: 5, cost: 200000, cuts: [{ roll: 'r1', qty: 5, cost: 40000 }] }] };

/** Mẫu f1 (K01) đã bán hết ở phiếu m1; f2 (K02) còn 50 m. fn(trang…, {put, goi, pin, s}) */
async function shop(fn, { f1 = {}, seed = async () => {}, tk = { role: 'owner' }, may = [''] } = {}) {
  const s = await startServer({}), apps = [], ad = await admin(s);
  const put = async (c, id, data) => { const r = await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + ' ' + JSON.stringify(r.json)); };
  try {
    const { cookie } = await taoTk(s, ad, { username: 'nguoithu', ...tk });
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }], at: 1 });
    await put('settings', 'shop', { name: 'Shop thử', ...bam });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 }); await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await put('fabrics', 'f2', VAI({ code: 'K02', name: 'Lụa' })); await put('rolls', 'r2', cay(50, { fab: 'f2' }));
    await put('fabrics', 'f1', VAI(f1)); await put('rolls', 'r1', cay(0)); await put('moves', 'm1', BAN());
    await seed(put);
    const goi = (ops, ck = cookie) => api(s.url, '/api/batch', { cookie: ck, body: { ops, origin: 't' } });
    const pin = () => api(s.url, '/api/pin', { cookie, body: { pin: PIN } });
    for (const branch of may) { const a = await openApp(s.url, { branch, cookie, viewport: { width: 430, height: 900 } }); a.page.setDefaultTimeout(6000); apps.push(a); }
    await fn(...apps.map(a => a.page), { put, goi, pin, ad, s });
    for (const a of apps) assert.deepEqual(a.errors.filter(e => !/40[39]/.test(e)), []);
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
const set = (c, id, data) => ({ type: 'set', c, id, data }), del = (c, id) => ({ type: 'del', c, id });
const ma = (p, id = 'f1') => p.evaluate(i => window.__kamy.F[i], id);
const moVai = (p, id = 'f1') => p.evaluate(i => window.__kamy.fabView(i), id);
const nhapPin = async p => { await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
const toast = (p, re) => p.waitForFunction(x => new RegExp(x).test(document.querySelector('#toast').textContent), re.source);
const dong = p => p.waitForFunction(() => window.__kamy.F.f1.off > 0), mo = p => p.waitForFunction(() => !window.__kamy.F.f1.off);
const khoCo = p => p.$$eval('#klist [data-fab]', L => L.map(x => x.dataset.fab));
const cho = (p, sel) => p.waitForSelector(sel);

// ---------- server ----------
test('server: đổi mã đã phát sinh bị từ chối, thông tin khác sửa được; mã chưa phát sinh đổi được', () => shop(async ({ goi, pin, put, ad, s }) => {
  await pin();
  const r = await goi([set('fabrics', 'f1', VAI({ code: 'K09' }))]); assert.deepEqual([r.status, r.json.error], [409, 'fab-lock']);
  assert.equal((await goi([set('fabrics', 'f1', VAI({ name: 'Kate mới', price: 1 }))])).status, 200);
  await put('fabrics', 'f3', VAI({ code: 'K3' }));
  assert.equal((await goi([set('fabrics', 'f3', VAI({ code: 'K03' }))])).status, 200);
  for (const [c, id, d] of [['rolls', 'rx', cay(1, { fab: 'f3' })], ['holds', 'hx', { partner: 'kh', status: 'cancel', lines: [{ fab: 'f3', qty: 1 }], at: 1 }], ['voids', 'vx', { no: 'X', type: 'in', m: { lines: [{ fab: 'f3' }] } }]]) {
    await put(c, id, d); assert.equal((await goi([set('fabrics', 'f3', VAI({ code: 'K33' }))])).json.error, 'fab-lock', c);
    await api(s.url, '/api/delete', { cookie: ad, body: { c, id } });
  }
}, { may: [] }));

test('server: không ai xóa được mẫu vải đã dùng, trừ admin xóa toàn bộ dữ liệu', () => shop(async ({ goi, pin, ad }) => {
  await pin();
  for (const ck of [undefined, ad]) { const r = await goi([del('fabrics', 'f1')], ck); assert.deepEqual([r.status, r.json.error], [409, 'fab-del']); }
  assert.equal((await goi([{ ...del('fabrics', 'f1'), raw: true }])).json.error, 'fab-del', 'chủ shop gửi raw');
  assert.equal((await goi([{ ...del('fabrics', 'f1'), raw: true }], ad)).status, 200);
}, { may: [] }));

test('server (CR-030): mẫu chưa từng dùng thì xóa được sau mật mã; có giữ hàng, phiếu đã hủy thì không; phiếu mới trỏ vào mẫu đã xóa bị từ chối', () => shop(async ({ goi, pin, put, ad, s }) => {
  await put('fabrics', 'f3', VAI({ code: 'K3' }));
  assert.equal((await goi([del('fabrics', 'f3')])).json.error, 'pin-required');
  await pin();
  const L = { lines: [{ fab: 'f3', qty: 1 }] };
  for (const [c, id, d] of [['holds', 'hx', { partner: 'kh', status: 'cancel', at: 1, ...L }], ['voids', 'vx', { no: 'X', type: 'in', m: L }]]) {
    await put(c, id, d); assert.equal((await goi([del('fabrics', 'f3')])).json.error, 'fab-del', c);
    assert.equal((await api(s.url, '/api/delete', { cookie: ad, body: { c, id } })).status, 200);
  }
  assert.equal((await goi([del('fabrics', 'f3'), set('rolls', 'r7', cay(4, { fab: 'f3' }))])).json.error, 'fab-del', 'xóa mẫu cùng gói với cây mới');
  assert.equal((await goi([del('fabrics', 'f3')])).status, 200);
  const r = await goi([set('holds', 'h7', { partner: 'kh', status: 'open', lines: [{ fab: 'f3', color: 'Đen', qty: 1 }], at: 1 })]);
  assert.deepEqual([r.status, r.json.error], [409, 'fab-gone']);
  assert.equal((await goi([set('moves', 'kt', { type: 'ret', no: 'KT1', partner: 'kh', total: 1, lines: [{ fab: 'f3', color: 'Đen', qty: 1, price: 1, rolls: ['rk'] }], at: 1 }), set('rolls', 'rk', cay(1, { fab: 'f3' }))])).json.error, 'fab-gone', 'khách trả');
}, { may: [] }));

test('server: dừng cần quyền Kho vải, mật mã, và hết hàng ở mọi nơi', () => shop(async ({ goi, pin, put, ad, s }) => {
  const dung = set('fabrics', 'f1', VAI(DUNG)), bo = (c, id) => api(s.url, '/api/delete', { cookie: ad, body: { c, id } });
  assert.equal((await goi([dung])).json.error, 'pin-required');
  await pin();
  for (const [c, id, d] of [['rolls', 'r9', cay(3, { br: 'b1' })], ['moves', 'c1', CHUYEN], ['holds', 'h1', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 2 }], at: 1 }]]) {
    await put(c, id, d); const r = await goi([dung]); assert.deepEqual([r.status, r.json.error], [409, 'fab-stock'], c);
    // admin bỏ hẳn bản ghi thử
    if (c === 'moves') await put(c, id, { ...CHUYEN, st: 'done' }); else await bo(c, id);
  }
  assert.equal((await goi([dung, set('rolls', 'r8', cay(4))])).json.error, 'fab-stock', 'hàng về trong cùng gói');
  assert.equal((await goi([dung])).status, 200);
}, { may: [] }));

test('server: người chỉ có quyền Nhập vải không dừng, không mở lại được', () => shop(async ({ goi, pin, put }) => {
  await pin();
  assert.equal((await goi([set('fabrics', 'f1', VAI(DUNG))])).json.error, 'permission-denied');
  await put('fabrics', 'f1', VAI(DUNG));
  assert.equal((await goi([set('fabrics', 'f1', VAI())])).json.error, 'permission-denied');
}, { may: [], tk: { role: 'stock', rights: ['n_in', 'n_ret'] } }));

test('server: phiếu nhập, đầu kỳ vào mã đã dừng bị từ chối trọn gói; khách trả thì mã tự mở và ghi nhật ký', () => shop(async p0 => {
  const { goi } = p0;
  const phieu = (type, id) => [set('rolls', 'n' + id, cay(20, { src: id })), set('moves', id, { type, no: 'N' + id, partner: type === 'ret' ? 'kh' : 'ncc', at: NGAY, by: 'A', total: 800000, note: '', lines: [{ fab: 'f1', color: 'Đen', lens: [20], qty: 20, price: 40000, cost: 40000, rolls: ['n' + id] }] })];
  for (const t of ['in', 'open']) { const r = await goi(phieu(t, t)); assert.deepEqual([r.status, r.json.error], [409, 'fab-off'], t); }
  const r = await goi([...phieu('ret', 'ret'), set('fabrics', 'f1', VAI({ ...DUNG, colors: ['Đen', 'Đỏ'] }))]);
  assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.v.length >= 3, true);
  const { page, close } = await openApp(p0.s.url, { cookie: p0.ad }); await page.waitForFunction(() => window.__kamy.LOGS.length > 0);
  const f = await ma(page); assert.equal('off' in f || 'offBy' in f, false); assert.deepEqual(f.colors, ['Đen', 'Đỏ']);
  assert.ok(await page.evaluate(() => window.__kamy.LOGS.some(l => l.act === 'fabopen' && /K01/.test(l.what)))); await close();
}, { may: [], f1: DUNG, tk: { role: 'stock', rights: ['n_in', 'n_ret'] } }));

// ---------- giao diện ----------
test('sửa mẫu vải: mã đã có phiếu thì khóa ô mã; mã chưa phát sinh thì sửa được; không còn nút xóa', () => shop(async (p, { put }) => {
  await moVai(p); assert.equal(await p.locator('#sh [data-del]').count(), 0);
  await p.click('#sh [data-edit]'); assert.equal(await p.locator('#ff-code').evaluate(e => e.readOnly), true);
  await p.fill('#ff-name', 'Kate Ý'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.F.f1.name === 'Kate Ý'); assert.equal((await ma(p)).code, 'K01');
  await put('fabrics', 'f3', VAI({ code: 'K3' })); await p.waitForFunction(() => window.__kamy.F.f3);
  await moVai(p, 'f3'); await p.click('#sh [data-edit]'); await p.fill('#ff-code', 'K03'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.F.f3.code === 'K03');
}));

test('còn hàng ở chi nhánh, đang chuyển, đang giữ: không dừng, báo đúng nơi và số lượng', () => shop(async p => {
  await moVai(p); await p.click('#sh [data-stop]'); await cho(p, '#sh .offno');
  const t = await p.innerText('#sh .offno');
  assert.match(t, /Chi nhánh Thử.*12 m/); assert.match(t, /[Đđ]ang chuyển.*5 m/); assert.match(t, /giữ.*2 m/);
  assert.equal(await p.locator('#ov2.on').count(), 0); assert.equal((await ma(p)).off, undefined);
}, { seed: async put => { await put('rolls', 'r9', cay(12, { br: 'b1' })); await put('moves', 'c1', CHUYEN); await put('holds', 'h1', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 2 }], at: 1, until: 0, by: 'A', note: '' }); } }));

test('dừng rồi mở lại: ẩn khỏi Kho, Bán, Nhập; có trong Cài đặt; số liệu và phiếu cũ không đổi', () => shop(async p => {
  const so = () => p.evaluate(() => { const k = window.__kamy; return JSON.stringify([k.balance('kh'), k.fundBal(), k.realCap(), k.capInfo(), { ...k.pnl(0, Infinity), sd: 0 }, k.slipText ? k.RAW.MV.length : 0]); });
  const dau = await so(); assert.deepEqual(await khoCo(p), ['f1', 'f2']);
  await moVai(p); await p.click('#sh [data-stop]'); await nhapPin(p); await dong(p);
  assert.equal((await ma(p)).offBy.length > 0, true); await p.waitForFunction(() => document.querySelectorAll('#klist [data-fab]').length === 1);
  assert.deepEqual(await khoCo(p), ['f2']); assert.equal(await so(), dau);
  await p.evaluate(() => window.__kamy.slipView('m1')); assert.match(await p.innerText('#sh'), /K01/); await p.click('#shbk');
  await p.evaluate(() => window.__kamy.go('ban')); assert.doesNotMatch(await p.innerHTML('#blines [data-k=fab]'), /K01/);
  await p.evaluate(() => window.__kamy.go('nhap')); await p.waitForFunction(() => !/K01/.test(document.querySelector('#fabcodes').innerHTML));
  assert.doesNotMatch(await p.innerText('#nquick'), /K01/);
  await p.click('#gear'); await p.click('#sh [data-offs]'); await cho(p, '#sh #of-q');
  await p.fill('#of-q', 'khong co'); assert.equal(await p.locator('#of-l [data-off]').count(), 0);
  await p.fill('#of-q', 'kate'); assert.equal(await p.locator('#of-l [data-off]').count(), 1); assert.match(await p.innerText('#of-l'), /K01[\s\S]*Dừng/);
  await p.click('#of-l [data-off]'); assert.match(await p.innerText('#sh'), /B1/);
  await p.click('#sh [data-mid]'); await cho(p, '#sh .inv'); await p.click('#shbk');
  await moVai(p); assert.equal(await p.locator('#sh [data-sell], #sh [data-buy], #sh [data-edit]').count(), 0);
  await p.click('#sh [data-open]'); await nhapPin(p); await mo(p);
  await p.click('#shbk').catch(() => {}); await p.click('#nav [data-v="kho"]'); await p.waitForFunction(() => document.querySelectorAll('#klist [data-fab]').length === 2);
}));

test('máy khác vừa nhập thêm trong lúc gõ mật mã: không dừng', () => shop(async (p, { put }) => {
  await moVai(p); await p.click('#sh [data-stop]'); await cho(p, '#gt-p'); await put('rolls', 'r7', cay(9)); await p.waitForFunction(() => window.__kamy.RL.r7);
  await nhapPin(p); await cho(p, '#sh .offno'); assert.equal((await ma(p)).off, undefined);
}));

test('nhập vào mã đã dừng: bị chặn, báo rõ; mở lại ngay tại chỗ thì nhập được', () => shop(async p => {
  await p.evaluate(() => window.__kamy.go('nhap')); await p.fill('#bc-0', 'k-01'); await p.locator('#bc-0').press('Tab');
  await p.waitForFunction(() => /K01 đã dừng kinh doanh/.test(document.querySelector('#nblocks').innerText));
  assert.equal(await p.locator('#nblocks [data-bok]').count(), 0);
  await p.click('#nsave'); assert.match(await p.innerText('#nmiss'), /K01 đã dừng kinh doanh/);
  await p.click('#nblocks [data-bop]'); await nhapPin(p); await mo(p); await cho(p, '#nblocks [data-bok]');
}, { f1: DUNG }));

test('thêm mẫu mới trùng mã đã dừng: báo đã dừng kinh doanh', () => shop(async p => {
  await p.click('#fnew'); await p.fill('#ff-code', 'K01'); await p.click('#sh [data-sv]'); await toast(p, /đã dừng kinh doanh/);
}, { f1: DUNG }));

test('khách trả vải của mã đã dừng: vẫn nhận, báo trước, mã tự kinh doanh lại, không hỏi mật mã', () => shop(async p => {
  await p.evaluate(() => window.__kamy.go('nhap')); await p.click('#nmode [data-m="ret"]');
  await p.evaluate(() => window.__kamy.applyIn({ partner: 'Khách Thử', fabrics: [{ code: 'K01', price: 60000, colors: [{ color: 'Đen', rolls: [10] }] }] }, ''));
  await p.click('#nsave'); await cho(p, '#sh [data-sv]'); assert.match(await p.innerText('#sh'), /K01 đang dừng kinh doanh/);
  await p.click('#sh [data-sv]'); await cho(p, '#sh .okb'); await mo(p); assert.match(await p.innerText('#sh .okb'), /K01 đã kinh doanh lại/);
  assert.equal(await p.locator('#ov2.on').count(), 0);
}, { f1: DUNG }));

test('hủy phiếu bán cũ của mã đã dừng: báo trước, mã tự mở; khôi phục phiếu nhập cũ cũng vậy', () => shop(async (p, { put }) => {
  await p.evaluate(() => window.__kamy.slipView('m1')); await p.click('#sh [data-cancel]'); assert.match(await p.innerText('#sh2'), /K01 đang dừng kinh doanh/);
  await p.fill('#gt-w', 'Nhập sai'); await nhapPin(p); await mo(p); await toast(p, /K01 đã kinh doanh lại/);
  assert.equal(await p.evaluate(() => window.__kamy.stockOf('f1').q), 50);
  // phiếu nhập đã hủy của mã đã dừng
  await put('rolls', 'r1', cay(0)); await put('fabrics', 'f1', VAI(DUNG)); await dong(p);
  const m = { type: 'in', no: 'N9', partner: 'ncc', total: 400000, at: NGAY, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', lot: 'x', lens: [10], qty: 10, price: 40000, cost: 40000, rolls: ['r5'] }] };
  await put('voids', 'm5', { no: 'N9', type: 'in', br: '', why: 'Nhập sai', vAt: NGAY, vBy: 'A', m, nm: {}, py: [], ex: [], rl: [{ id: 'r5', d: cay(10, { len: 10, src: 'm5', at: NGAY }) }], ho: [] });
  await p.waitForFunction(() => window.__kamy.VO.some(v => v.id === 'm5')); await p.evaluate(() => window.__kamy.voidView('m5'));
  assert.match(await p.innerText('#sh'), /K01 đang dừng kinh doanh/); await p.click('#sh [data-back]'); await nhapPin(p); await cho(p, '#sh .okb'); await mo(p);
}, { f1: DUNG }));

test('review: danh sách mã đã dừng đóng được, không quay vòng với Cài đặt', () => shop(async p => {
  await p.click('#gear'); await p.click('#sh [data-offs]'); await p.click('#of-l [data-off]'); await cho(p, '#sh [data-open]');
  await p.click('#shbk'); await cho(p, '#of-q'); for (let i = 0; i < 2 && await p.locator('#ov.on').count(); i++) await p.click('#shbk');
  assert.equal(await p.locator('#ov.on').count(), 0);
}, { f1: DUNG }));

test('review: sửa phiếu bán cũ của mã đã dừng: báo trước và báo sau khi mã tự mở', () => shop(async p => {
  await p.evaluate(() => window.__kamy.slipView('m1')); await p.click('#sh [data-edit]'); assert.match(await p.innerText('#sh2'), /K01 đang dừng kinh doanh/);
  await nhapPin(p); await cho(p, '#bedit:not([hidden])'); assert.equal(await p.evaluate(() => !!window.__kamy.F.f1.off), true, 'mở ra xem thì mã vẫn dừng');
  await p.click('#bsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await toast(p, /K01 đã kinh doanh lại/); await mo(p);
}, { f1: DUNG }));

test('review: hai mẫu trùng mã cũ, một mẫu đã dừng: gõ mã ra mẫu đang kinh doanh; khách trả gõ tên mẫu đã dừng vẫn ra', () => shop(async (p, { goi, ad }) => {
  assert.equal((await goi([{ ...set('fabrics', 'z1', VAI({ name: 'Kate mới' })), raw: true }, { ...set('rolls', 'rz', cay(30, { fab: 'z1' })), raw: true }], ad)).status, 200);
  await p.waitForFunction(() => window.__kamy.RL.rz);
  await p.evaluate(() => window.__kamy.go('nhap')); await p.fill('#bc-0', 'K01'); await p.locator('#bc-0').press('Tab'); await cho(p, '#nblocks [data-bok]'); assert.match(await p.innerText('#nblocks'), /Kate mới/);
  await p.click('#nmode [data-m="ret"]');
  assert.equal((await p.evaluate(() => window.__kamy.localParse('Kate đen 20', 'in')))?.lines?.length, 1);
}, { f1: DUNG }));

test('review: server không cho giữ hàng mới, chuyển hàng mới với mã đã dừng', () => shop(async ({ goi }) => {
  for (const op of [set('holds', 'hm', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 2 }], at: 1 }), set('moves', 'cm', CHUYEN)]) {
    const r = await goi([op]); assert.deepEqual([r.status, r.json.error], [409, 'fab-off'], op.c);
  }
}, { may: [], f1: DUNG, tk: { role: 'sales', rights: ['b_out'] } }));

test('không có quyền Kho vải: không có nút dừng, không có nút mở lại', () => shop(async p => {
  await moVai(p, 'f2'); assert.equal(await p.locator('#sh [data-stop]').count(), 0); await moVai(p); assert.equal(await p.locator('#sh [data-open]').count(), 0);
}, { f1: DUNG, tk: { role: 'stock', rights: ['n_in', 'd_view'] } }));

test('server: gói khôi phục sao lưu của admin (raw) ghi đúng như file, không kiểm luật dừng', () => shop(async ({ goi, ad }) => {
  assert.equal((await goi([{ ...set('rolls', 'r4', cay(7)), raw: true }, { ...set('fabrics', 'f1', VAI({ ...DUNG, code: 'K1' })), raw: true }], ad)).status, 200);
}, { may: [], f1: DUNG }));
