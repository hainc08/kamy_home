// CR-015: xem và khôi phục phiếu đã hủy. Hủy rồi khôi phục thì mọi bảng dữ liệu phải y như trước khi hủy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { FIXTURE_DIR, CN1 } from '../fixtures/shop-basic/index.mjs';

const PIN = '2468', CN = 'b1', NGAY = Date.now() - 1000;
const bam = { liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') };
const cay = (left, o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left, cost: 40000, unit: 'm', at: 1, ...o });
const BAN = (o = {}) => ({ type: 'out', no: 'B1', partner: 'kh', sub: 3000000, disc: 0, total: 3000000, cost: 2000000, at: NGAY, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 50, price: 60000, amt: 3000000, cost: 2000000, whole: 1, cuts: [{ roll: 'r1', qty: 50, cost: 40000, whole: 1 }] }], ...o });

/** Chạy bằng tài khoản đã đăng nhập (mặc định chủ shop): admin được miễn kiểm ở server nên không chứng minh được gì. */
async function shop(fn, { seed = async () => {}, may = [''], fixture, choPhep = /^$/, tk = { role: 'owner' } } = {}) {
  const s = await startServer(fixture ? { seedDir: FIXTURE_DIR } : {}), apps = [], ad = await admin(s);
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  const bo = async (c, id) => assert.equal((await api(s.url, '/api/delete', { cookie: ad, body: { c, id, raw: true } })).status, 200); // raw: bỏ được cả mẫu vải (CR-017)
  try {
    const { cookie } = await taoTk(s, ad, { username: 'nguoithu', ...tk });
    if (fixture) { const cu = (await import('node:fs')).readFileSync(FIXTURE_DIR + '/settings.json', 'utf8'); await put('settings', 'shop', { ...JSON.parse(cu).shop, ...bam }); } else {
      await put('settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh Thử' }], at: 1 });
      await put('settings', 'shop', { name: 'Shop thử', ...bam });
      await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
      await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 }); await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
      await put('partners', 'xe', { kind: 'service', role: 'ship', name: 'Xe Thử', at: 1 });
      await put('rolls', 'r1', cay(50));
    }
    await seed(put);
    for (const branch of may) { const a = await openApp(s.url, { branch, cookie, viewport: { width: 430, height: 900 } }); a.page.setDefaultTimeout(6000); apps.push(a); }
    await fn(...apps.map(a => a.page), put, bo);
    for (const a of apps) assert.deepEqual(a.errors.filter(e => !choPhep.test(e)), []);
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
/** Mọi bảng (trừ nhật ký, phiếu đã hủy) và các số tính ra. */
const chup = p => p.evaluate(() => {
  const k = window.__kamy, m = L => Object.fromEntries(L.map(x => [x.id, x])), R = k.RAW;
  return JSON.parse(JSON.stringify({ F: k.F, RL: R.RL, MV: m(R.MV), PY: m(R.PY), EX: m(R.EX), H: R.H, PA: R.PA, FU: m(R.FU), quy: k.fundBal(), von: k.realCap(), dau: k.capInfo(), lai: { ...k.pnl(0, Infinity), sd: 0 }, no: Object.fromEntries(Object.keys(k.PA).map(i => [i, [k.balance(i), k.cnyBal(i)]])) }));
});
const xem = (p, id) => p.evaluate(i => window.__kamy.slipView(i), id);
const huy = async (p, id, lyDo = 'Nhập sai') => { await xem(p, id); await p.click('#sh [data-cancel]'); await p.fill('#gt-w', lyDo); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForFunction(i => window.__kamy.VO.some(v => v.id === i) && !window.__kamy.RAW.MV.some(m => m.id === i) && !document.querySelector('#ov').classList.contains('on'), id); };
const moHuy = async (p, id) => { await p.evaluate(i => window.__kamy.voidView(i), id); await p.waitForSelector('#sh .vdh'); };
const khoiPhuc = async (p, id) => { await moHuy(p, id); await p.click('#sh [data-back]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
const ve = (p, id) => p.waitForFunction(i => window.__kamy.RAW.MV.some(m => m.id === i) && !window.__kamy.VO.some(v => v.id === i), id);
const toast = (p, re) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#toast').textContent), re.source);

// ---------- từng loại phiếu, bộ mẫu ghi bằng app thật ----------
for (const [ten, br] of [['cửa hàng chính', ''], ['chi nhánh', CN1]]) test('bộ mẫu, ' + ten + ': hủy rồi khôi phục từng phiếu, dữ liệu y như cũ', () => shop(async p => {
  const dau = await chup(p), L = await p.evaluate(b => window.__kamy.RAW.MV.filter(m => (m.br || '') === b && m.type !== 'tr').map(m => ({ id: m.id, type: m.type })), br);
  const xong = new Set();
  for (const { id, type } of L) {
    await xem(p, id); if (!await p.locator('#sh [data-cancel]').count()) continue;
    const duoc = await p.evaluate(i => { const k = window.__kamy, m = k.RAW.MV.find(x => x.id === i); return !['in', 'ret', 'open'].includes(m.type) || m.lines.flatMap(l => l.rolls || []).every(r => !k.RL[r] || Math.abs(k.RL[r].left - k.RL[r].len) < .005); }, id);
    if (!duoc) continue;
    if (type === 'adj' && await p.evaluate(i => { const k = window.__kamy; return k.RAW.MV.find(x => x.id === i).lines.some(l => Math.abs(k.RL[l.roll].left - l.to) > .005); }, id)) continue;
    await huy(p, id); assert.notDeepEqual(await chup(p), dau, type);
    await khoiPhuc(p, id); await ve(p, id); await p.waitForSelector('#sh .okb');
    assert.deepEqual(await chup(p), dau, type + ' ' + id); xong.add(type);
  }
  for (const t of br ? ['out'] : ['out', 'ret', 'rs', 'adj']) assert.ok(xong.has(t), 'bộ mẫu có phiếu ' + t);
}, { fixture: true, may: [br] }));

const LOAI = {
  'bán có thu tiền, cước trả ngay, hoa hồng ghi nợ': async put => {
    await put('rolls', 'r1', cay(0)); await put('moves', 'm1', BAN());
    await put('payments', 'p1', { partner: 'kh', dir: 'in', amount: 1000000, method: 'cash', move: 'm1', at: NGAY, note: '' });
    await put('expenses', 'e1', { cat: 'ship', amount: 50000, method: 'cash', partner: 'xe', move: 'm1', at: NGAY, note: '' }); await put('payments', 'p2', { partner: 'xe', dir: 'out', amount: 50000, method: 'cash', move: 'm1', exp: 'e1', at: NGAY, note: '' });
  },
  'bán từ hàng đặt cọc': async put => {
    await put('rolls', 'r1', cay(0)); await put('moves', 'm1', BAN());
    await put('holds', 'h1', { partner: 'kh', lines: [], status: 'done', move: 'm1', doneAt: NGAY, at: 2, by: 'A', note: '', until: 0 });
    await put('payments', 'p1', { partner: 'kh', dir: 'in', amount: 500000, method: 'transfer', hold: 'h1', move: 'm1', at: 2, note: '' });
  },
  'nhập giá tệ, đổi giá vốn mẫu vải': async put => {
    await put('rolls', 'r2', cay(50, { cost: 45000, src: 'm1', at: NGAY, n: 2 })); await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 45000 });
    await put('moves', 'm1', { type: 'in', no: 'N1', partner: 'ncc', shipTo: 'xe', ship: 250000, total: 2250000, at: NGAY, by: 'A', note: '', buy: [{ code: 'K01', cur: 'cny', cny: 10, rate: 4000, vnd: 2000000, kg: 0, kgp: 0, ship: 250000, k: 1 }], lines: [{ fab: 'f1', color: 'Đen', lot: 'L2', lens: [50], qty: 50, price: 45000, cost: 45000, rolls: ['r2'] }] });
    await put('payments', 'p1', { partner: 'ncc', dir: 'out', amount: 400000, cny: 100, rate: 4000, method: 'transfer', move: 'm1', at: NGAY, note: '' }); await put('payments', 'p2', { partner: 'xe', dir: 'out', amount: 100000, method: 'cash', move: 'm1', ship: 1, at: NGAY, note: '' });
  },
  'đầu kỳ, không chia cây': async put => { await put('rolls', 'r2', cay(70, { len: 70, bulk: 1, n: 0, src: 'm1', open: 1 })); await put('moves', 'm1', { type: 'open', no: 'DK1', partner: '', total: 2800000, at: NGAY, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', lot: 'Tồn kỳ trước', lens: [70], qty: 70, price: 40000, cost: 40000, rolls: ['r2'], bulk: 1 }] }); },
  'đo lại cây mất số': async put => { await put('rolls', 'r1', cay(47, { lostOld: { at: NGAY, lostAt: 3 } })); await put('moves', 'm1', { type: 'adj', no: 'K1', total: 0, at: NGAY, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', roll: 'r1', from: 50, to: 47, cost: 40000 }] }); },
};
for (const [ten, seed] of Object.entries(LOAI)) test('hủy rồi khôi phục phiếu ' + ten, () => shop(async p => {
  const dau = await chup(p); await huy(p, 'm1'); await khoiPhuc(p, 'm1'); await ve(p, 'm1'); assert.deepEqual(await chup(p), dau);
  assert.ok(await p.evaluate(() => window.__kamy.LOGS.some(l => l.act === 'back' && l.ref === 'm1')), 'có nhật ký');
}, { seed }));

// ---------- màn Phiếu, xem trước ----------
test('mục Đã hủy: đủ lý do, người, giờ; xem trước kho, nợ, quỹ; ngày đã chốt sổ thì cảnh báo', () => shop(async p => {
  await huy(p, 'm1', 'Khách đổi ý <b>'); await p.click('#nav [data-v="don"]'); await p.click('#dtype [data-t="void"]');
  const d = await p.innerText('#dlist'); assert.match(d, /B1/); assert.match(d, /Khách Thử/); assert.match(d, /3\.000\.000/); assert.match(d, /Khách đổi ý <b>/);
  assert.equal(await p.locator('#dxp').isVisible(), false);
  await p.click('#dlist [data-vid="m1"]'); const t = (await p.innerText('#sh')).replace(/\s+/g, ' ');
  assert.match(t, /Kho trừ 50 m K01 Đen/); assert.match(t, /Khách Thử: nợ thêm 2\.000\.000/); assert.match(t, /Xe Thử/); assert.match(t, /Quỹ tiền mặt cộng 950\.000/); assert.match(t, /đã chốt sổ/);
  const rong = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(rong[0] <= rong[1]);
  await p.click('#shbk'); await p.click('#dtype [data-t="out"]'); assert.equal(await p.locator('#dxp').isVisible(), true); assert.equal(await p.locator('#dlist [data-vid]').count(), 0);
}, { seed: async put => { await LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'](put); await put('closings', await ngay(NGAY), { date: NGAY, at: NGAY }); } }));
const ngay = async t => { const d = new Date(t + 7 * 3600e3); return d.toISOString().slice(0, 10).replace(/-/g, ''); };

// ---------- không đủ điều kiện ----------
const KHONG = {
  'cây đã bán bớt cho người khác': [async put => { await put('rolls', 'r1', cay(20)); }, /K01 Đen.*còn 20 m.*cần 50 m/],
  'cây vải không còn': [async (put, del) => del('rolls', 'r1'), /cây vải.*không còn/i],
  'khách đã xóa': [async (put, del) => del('partners', 'kh'), /Khách Thử.*đã bị xóa/],
  'mẫu vải đã xóa': [async (put, del) => del('fabrics', 'f1'), /K01.*đã bị xóa/],
  'đặt cọc không còn giữ': [async put => put('holds', 'h1', { partner: 'kh', lines: [], status: 'cancel', at: 2 }), /cọc/, 'bán từ hàng đặt cọc'],
};
for (const [ten, [doi, re, loai = 'bán có thu tiền, cước trả ngay, hoa hồng ghi nợ']] of Object.entries(KHONG)) test('không khôi phục được khi ' + ten + ', không ghi gì', () => shop(async (p, put, bo) => {
  await huy(p, 'm1');
  const truoc = JSON.stringify(await chup(p)); await doi(put, bo);
  await assert.doesNotReject(async () => { for (let i = 0; i < 50 && JSON.stringify(await chup(p)) === truoc; i++) await p.waitForTimeout(40); });
  const sau = await chup(p); await moHuy(p, 'm1');
  assert.match((await p.innerText('#sh')).replace(/\s+/g, ' '), re); assert.equal(await p.locator('#sh [data-back]').count(), 0); assert.deepEqual(await chup(p), sau);
}, { seed: LOAI[loai] }));

test('đang nhập mật mã thì máy khác bán cây đó: không khôi phục, không ghi dở', () => shop(async (p, put) => {
  await huy(p, 'm1'); await moHuy(p, 'm1'); await p.click('#sh [data-back]'); await put('rolls', 'r1', cay(10)); await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 10);
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await toast(p, /còn 10 m/);
  assert.deepEqual(await p.evaluate(() => [window.__kamy.RAW.MV.length, window.__kamy.RAW.PY.length, window.__kamy.VO.length]), [0, 0, 1]);
}, { seed: LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'] }));

test('hai máy cùng khôi phục: chỉ ghi một lần', () => shop(async (a, b) => {
  await huy(a, 'm1'); await b.waitForFunction(() => window.__kamy.VO.length === 1);
  for (const p of [a, b]) { await moHuy(p, 'm1'); await p.click('#sh [data-back]'); await p.fill('#gt-p', PIN); }
  await Promise.all([a.click('#sh2 [data-y]'), b.click('#sh2 [data-y]')]); await ve(a, 'm1'); await ve(b, 'm1');
  assert.deepEqual(await b.evaluate(() => [window.__kamy.RAW.RL.r1.left, window.__kamy.RAW.PY.length]), [0, 2]);
}, { seed: LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'], may: ['', ''], choPhep: /409/ }));

// ---------- kiểm kho ----------
test('hủy phiếu kiểm kho sau khi đã bán bớt: chỉ bỏ phần chênh, không cộng lại số đã bán; khôi phục về đúng số', () => shop(async p => {
  await huy(p, 'm1'); assert.equal(await p.evaluate(() => window.__kamy.RAW.RL.r1.left), 40);
  await khoiPhuc(p, 'm1'); await ve(p, 'm1'); assert.equal(await p.evaluate(() => window.__kamy.RAW.RL.r1.left), 37);
}, { seed: async put => { await LOAI['đo lại cây mất số'](put); await put('rolls', 'r1', cay(37)); } }));

// ---------- đơn chuyển ----------
const CK = (o = {}) => ({ type: 'tr', no: 'CK1', to: CN, partner: '', total: 0, sub: 0, disc: 0, cost: 1800000, ship: 150000, shipTo: 'xe', shipPaid: 1, shipM: 'cash', at: 5, by: 'A', st: 'done', recvAt: 6, recvBy: 'B', recvNote: '', doneAt: 7, doneBy: 'A', lines: [{ fab: 'f1', color: 'Đen', qty: 45, price: 0, amt: 0, cost: 1800000, whole: 1, cuts: [{ roll: 'r1', qty: 45, sq: 50, rq: 45, nr: 'r9', cost: 40000, whole: 1 }] }], ...o });
const phi = async put => { await put('expenses', 'e1', { cat: 'ship', amount: 150000, method: 'cash', partner: 'xe', move: 'ck', note: '', at: 5 }); await put('payments', 'p1', { partner: 'xe', dir: 'out', amount: 150000, method: 'cash', move: 'ck', exp: 'e1', note: '', at: 5 }); };
const soat = async (p, q) => {
  await p.waitForFunction(() => window.__kamy.RAW.MV.find(m => m.id === 'ck')?.st === 'wait' && !window.__kamy.VO.length);
  const r = await p.evaluate(() => { const k = window.__kamy, m = k.RAW.MV.find(x => x.id === 'ck'); return { ton: Object.values(k.RAW.RL).map(r => [r.br || '', r.left]), m, n: [k.RAW.EX.length, k.RAW.PY.length] }; });
  assert.deepEqual(r.ton, [['', 0]]); assert.deepEqual(r.n, [1, 1]); assert.equal(r.m.lines[0].qty, q); assert.equal(r.m.cost, q * 40000);
  for (const f of ['recvAt', 'doneAt', 'askWhy', 'was', 'rejWhy']) assert.equal(r.m[f], undefined, f);
  for (const f of ['sq', 'rq', 'nr', 'bad']) assert.equal(r.m.lines[0].cuts[0][f], undefined, f);
};
test('đơn chuyển đã xong: hủy, khôi phục về chờ duyệt với đúng số đã gửi, rồi duyệt và chốt lại được', () => shop(async (gui, nhan) => {
  await huy(gui, 'ck'); await khoiPhuc(gui, 'ck'); await soat(gui, 50);
  await nhan.waitForSelector('#trn-kho .red'); await nhan.click('#trn-kho .red'); await nhan.click('#sh [data-ok]');
  await gui.waitForSelector('#trn-kho .hot'); await gui.evaluate(() => document.querySelector('#shbk').click()); await gui.click('#trn-kho .hot'); await gui.click('#sh [data-fin]');
  await nhan.waitForFunction(() => window.__kamy.RAW.MV[0].st === 'done'); assert.equal(await nhan.evaluate(() => Object.values(window.__kamy.RAW.RL).reduce((a, r) => a + r.left, 0)), 50);
}, { may: ['', CN], seed: async put => { await put('rolls', 'r1', cay(5)); await put('rolls', 'r9', cay(45, { len: 45, br: CN, tr: 1, from: '', src: 'ck' })); await put('moves', 'ck', CK()); await phi(put); } }));

test('đơn chuyển bị hủy theo hai bước: nơi gửi khôi phục được, nơi nhận chỉ xem', () => shop(async (gui, nhan) => {
  await nhan.click('#trn-kho .red'); await nhan.click('#sh [data-dy]'); await gui.waitForFunction(() => window.__kamy.VO.length === 1 && window.__kamy.RAW.MV[0].st === 'cx');
  await nhan.evaluate(() => window.__kamy.voidView('ck')); assert.match(await nhan.innerText('#sh'), /Cửa hàng chính/); assert.equal(await nhan.locator('#sh [data-back]').count(), 0);
  await khoiPhuc(gui, 'ck'); await soat(gui, 50);
}, { may: ['', CN], seed: async put => { await put('rolls', 'r1', cay(0)); const m = CK({ st: 'ask', was: 'wait', askAt: 7, askBy: 'A', askWhy: 'Nhầm', cost: 2000000 }); for (const k of ['recvAt', 'recvBy', 'recvNote', 'doneAt', 'doneBy']) delete m[k]; m.lines = [{ ...m.lines[0], qty: 50, cost: 2000000, cuts: [{ roll: 'r1', qty: 50, cost: 40000, whole: 1 }] }]; await put('moves', 'ck', m); await phi(put); } }));

// ---------- sửa phiếu ----------
// Từ CR-107 phiếu cũ chỉ bị hủy lúc lưu (edSwap). Các ca dưới dựng đúng lúc đó: đã hủy phiếu cũ mà phiếu mới chưa ghi được.
const moSua = async p => { await xem(p, 'm1'); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#bedit:not([hidden])'); await p.evaluate(() => window.__kamy.edSwap()); await p.waitForFunction(() => window.__kamy.EDITNO === 'B1' && window.__kamy.VO.length === 1); };
test('bấm Sửa rồi bỏ dở: phiếu cũ nằm ở Đã hủy, khôi phục được và phần đang sửa được bỏ', () => shop(async p => {
  const dau = await chup(p); await moSua(p); await moHuy(p, 'm1'); assert.match(await p.innerText('#sh'), /Đang sửa, chưa lưu/);
  await khoiPhuc(p, 'm1'); await ve(p, 'm1'); await p.waitForFunction(() => window.__kamy.EDITNO === ''); assert.deepEqual(await chup(p), dau);
}, { seed: LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'] }));

const luuSua = async p => { await p.click('#bsave'); await p.click('#sh [data-sv]'); };
test('sửa và đã lưu: phiếu cũ ghi đã thay bằng phiếu mới, không khôi phục được', () => shop(async p => {
  await moSua(p); await p.click('#bx [data-bxon="ship"]').catch(() => {}); await luuSua(p); await p.waitForFunction(() => window.__kamy.VO[0]?.rep); await p.waitForSelector('#sh .okb');
  const no = await p.evaluate(() => window.__kamy.RAW.MV[0].no); await moHuy(p, 'm1'); assert.ok((await p.innerText('#sh')).includes('Đã thay bằng phiếu ' + no)); assert.equal(await p.locator('#sh [data-back]').count(), 0);
}, { seed: LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'] }));

test('máy khác đã khôi phục phiếu cũ: máy đang sửa không lưu thêm phiếu mới', () => shop(async (a, b, put) => {
  await moSua(a); await b.waitForFunction(() => window.__kamy.VO.length === 1); await khoiPhuc(b, 'm1'); await ve(a, 'm1');
  await a.evaluate(() => { const k = window.__kamy; k.SL.forEach(l => { l.mode = 'cut'; l.sel = []; l.qty = '1'; }); });
  await put('rolls', 'r3', cay(50, { n: 3 })); await a.waitForFunction(() => window.__kamy.RAW.RL.r3); await a.evaluate(() => window.__kamy.renderBan());
  await luuSua(a); await toast(a, /đã được khôi phục/); assert.equal(await a.evaluate(() => window.__kamy.RAW.MV.length), 1);
}, { seed: LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'], may: ['', ''] }));

test('sửa phiếu nhập: bỏ dở thì khôi phục về y như cũ; lưu thì phiếu cũ chỉ còn để xem', () => shop(async p => {
  const dau = await chup(p); await moSuaN(p); await khoiPhuc(p, 'm1'); await ve(p, 'm1'); assert.deepEqual(await chup(p), dau);
  await p.waitForSelector('#sh .okb'); await moSuaN(p); await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.VO[0]?.rep); await p.waitForSelector('#sh .okb');
  await moHuy(p, 'm1'); assert.equal(await p.locator('#sh [data-back]').count(), 0); assert.equal(await p.evaluate(() => window.__kamy.RAW.MV.length), 1);
}, { seed: LOAI['nhập giá tệ, đổi giá vốn mẫu vải'] }));
const moSuaN = async p => { await xem(p, 'm1'); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#nedit:not([hidden])'); await p.evaluate(() => window.__kamy.edSwap()); await p.waitForFunction(() => window.__kamy.EDITNO === 'N1' && window.__kamy.VO.length === 1); };

// ---------- review CR-015 ----------
const CUOC = LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'];
test('đang sửa phiếu bán mà lưu một phiếu nhập khác: phiếu bán cũ vẫn khôi phục được', () => shop(async p => {
  await moSua(p);
  await p.evaluate(() => window.__kamy.go('nhap')); await p.evaluate(() => window.__kamy.applyIn({ partner: 'Xưởng Thử', fabrics: [{ code: 'K99', name: 'Voan', price: 30000, colors: [{ color: 'Đỏ', rolls: [20] }] }] }, ''));
  assert.equal(await p.locator('#nedit').isVisible(), false); await p.click('#nsave'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.RAW.MV.some(m => m.type === 'in')); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy; return [k.VO[0].rep || '', k.RAW.MV[0].edited || '', k.EDITNO]; }), ['', '', 'B1']);
}, { seed: CUOC }));

test('đang sửa phiếu bán mà bấm Làm lại: phiếu bán sau không bị coi là bản thay', () => shop(async p => {
  await moSua(p); await p.click('#bclear'); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => window.__kamy.EDITNO === '');
  assert.equal(await p.locator('#bedit').isVisible(), false);
}, { seed: CUOC }));

test('phiếu vừa lưu ở chi nhánh (bản tạm chưa có mã chi nhánh) vẫn hủy và khôi phục được', () => shop(async p => {
  await p.evaluate(() => { const k = window.__kamy, i = k.MV.findIndex(m => m.id === 'm1'); k.MV[i] = { ...k.MV[i] }; delete k.MV[i].br; });
  await huy(p, 'm1'); assert.equal(await p.evaluate(() => window.__kamy.VO[0].m.br), CN); await khoiPhuc(p, 'm1'); await ve(p, 'm1');
}, { may: [CN], seed: async put => { await put('partners', 'kh2', { kind: 'customer', name: 'Khách Nhánh', br: CN, at: 1 }); await put('rolls', 'r1', cay(0, { br: CN })); await put('moves', 'm1', BAN({ partner: 'kh2', br: CN })); } }));

for (const [thuTu, gia] of [['ba, hai', [50000, 50000]], ['hai, ba', [45000, 50000]]]) test('hủy hai phiếu nhập rồi khôi phục theo thứ tự ' + thuTu + ': giá vốn mẫu vải về đúng', () => shop(async p => {
  const g = () => p.evaluate(() => window.__kamy.F.f1.cost); await huy(p, 'n3'); await huy(p, 'n2'); assert.equal(await g(), 40000);
  for (const [i, n] of thuTu.split(', ').entries()) { const id = n === 'ba' ? 'n3' : 'n2'; await khoiPhuc(p, id); await ve(p, id); await p.waitForSelector('#sh .okb'); assert.equal(await g(), gia[i]); }
}, { seed: async put => {
  for (const [i, c] of [[2, 45000], [3, 50000]]) { await put('rolls', 'x' + i, cay(50, { n: i, cost: c, src: 'n' + i, at: i * 10 })); await put('moves', 'n' + i, { type: 'in', no: 'N' + i, partner: 'ncc', total: c * 50, at: i * 10, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', lot: 'L', lens: [50], qty: 50, price: c, cost: c, rolls: ['x' + i] }] }); }
  await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 50000 });
} }));

test('máy khác khôi phục rồi hủy hẳn phiếu cũ: máy đang sửa được báo và bỏ được phần đang sửa', () => shop(async (a, b) => {
  await moSua(a); await b.waitForFunction(() => window.__kamy.VO.length === 1); await khoiPhuc(b, 'm1'); await ve(b, 'm1'); await b.waitForSelector('#sh .okb'); await huy(b, 'm1');
  await a.waitForFunction(() => window.__kamy.VO[0] && !window.__kamy.VO[0].edit); await luuSua(a); await toast(a, /đã được khôi phục rồi hủy/);
  await a.click('#sh2 [data-y]'); await a.waitForFunction(() => window.__kamy.EDITNO === ''); assert.equal(await a.evaluate(() => window.__kamy.RAW.MV.length), 0);
}, { seed: CUOC, may: ['', ''] }));

test('nhân viên có quyền hủy phiếu khôi phục được dù không có quyền bán; không có quyền hủy thì chỉ xem', async () => {
  const seed = LOAI['bán có thu tiền, cước trả ngay, hoa hồng ghi nợ'];
  await shop(async p => { const dau = await chup(p); await huy(p, 'm1'); await khoiPhuc(p, 'm1'); await ve(p, 'm1'); assert.deepEqual(await chup(p), dau); }, { seed, tk: { rights: ['d_view', 'd_cancel'] } });
  await shop(async p => { await moHuy(p, 'm1'); assert.equal(await p.locator('#sh [data-back]').count(), 0); assert.match(await p.innerText('#sh'), /Cần quyền Hủy phiếu/); },
    { tk: { rights: ['d_view', 'b_out'] }, seed: async put => put('voids', 'm1', { no: 'B1', type: 'out', br: '', why: 'x', vAt: NGAY, vBy: 'A', nm: {}, m: BAN(), py: [], ex: [], rl: [], ho: [] }) });
});

// ---------- quyền, server ----------
test('server: khôi phục cần quyền hủy phiếu và mật mã; phiếu ghi lại phải đúng bản đã cất; không ai tự tạo, xóa bản đã hủy', async () => {
  const s = await startServer();
  try {
    const ad = await admin(s), g = (cookie, ops) => api(s.url, '/api/batch', { cookie, body: { ops } }).then(r => r.json.error || r.status), pin = c => api(s.url, '/api/pin', { cookie: c, body: { pin: PIN } });
    const set = (c, id, data) => ({ type: 'set', c, id, data }), del = (c, id) => ({ type: 'del', c, id });
    for (const o of [set('settings', 'shop', { name: 'S', ...bam }), set('moves', 'm1', BAN()), set('partners', 'kh', { kind: 'customer', name: 'K' })]) assert.equal(await g(ad, [o]), 200);
    const { cookie: ban } = await taoTk(s, ad, { username: 'nvban', rights: ['b_out', 'd_view'] }), { cookie: hs } = await taoTk(s, ad, { username: 'nvhuy', rights: ['d_view', 'd_cancel'] }), { cookie: ch } = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const V = { no: 'B1', type: 'out', m: BAN(), why: 'x', br: '', vAt: 1, vBy: 'a', py: [], ex: [], rl: [], ho: [] };
    for (const c of [ban, hs, ch]) assert.equal(await g(c, [set('voids', 'm1', V)]), 'permission-denied', 'không kèm lệnh hủy');
    await pin(hs); assert.equal(await g(hs, [del('moves', 'm1'), set('voids', 'm1', { ...V, m: BAN({ total: 1 }) })]), 'permission-denied', 'bản cất khác phiếu');
    assert.equal(await g(hs, [del('moves', 'm1'), set('voids', 'm1', { ...V, py: [{ id: 'bia', d: { dir: 'in', amount: 9e9, move: 'm1' } }] })]), 'permission-denied', 'khoản tiền không có thật');
    for (const hong of [{ py: {} }, { ex: undefined }, { rl: 'x' }]) assert.equal(await g(hs, [del('moves', 'm1'), set('voids', 'm1', { ...V, ...hong })]), 'permission-denied', 'bản cất hỏng');
    await g(ad, [set('payments', 'sot', { dir: 'in', amount: 5, move: 'm1', at: 1 })]); assert.equal(await g(hs, [del('moves', 'm1'), set('voids', 'm1', V)]), 'permission-denied', 'bỏ sót khoản tiền'); await g(ad, [del('payments', 'sot')]);
    await g(ad, [set('voids', 'm1', { ...V, why: 'bản cũ còn sót sau khi khôi phục sao lưu' })]);
    assert.equal(await g(hs, [del('moves', 'm1'), set('voids', 'm1', V)]), 200, 'bản cất cũ còn sót không chặn việc hủy phiếu đang có');
    for (const c of [hs, ch]) { await pin(c); assert.equal(await g(c, [del('voids', 'm1')]), 'permission-denied'); assert.equal(await g(c, [set('voids', 'm1', { ...V, why: 'y' })]), 'permission-denied'); }
    const back = [set('moves', 'm1', BAN()), del('voids', 'm1')];
    await pin(ban); assert.equal(await g(ban, back), 'permission-denied', 'không có quyền hủy phiếu');
    assert.equal(await g(hs, [set('moves', 'm1', BAN({ total: 1 })), del('voids', 'm1')]), 'permission-denied');
    const { cookie: hs2 } = await taoTk(s, ad, { username: 'nvhuy2', rights: ['d_cancel'] });
    assert.equal(await g(hs2, back), 'pin-required'); await pin(hs2); assert.equal(await g(hs2, back), 200);
    assert.notEqual(await g(hs2, back), 200, 'lần hai');
    // đang sửa rồi lưu: người bán đánh dấu đã thay, sau đó không ai khôi phục được
    assert.equal(await g(hs2, [del('moves', 'm1'), set('voids', 'm1', { ...V, edit: 1 })]), 200);
    assert.equal(await g(ban, [set('voids', 'm1', { ...V, edit: 1, rep: 'B2', repId: 'm2', why: 'doi' })]), 'permission-denied');
    assert.equal(await g(ban, [set('voids', 'm1', { ...V, edit: 1, rep: 'B2', repId: 'm2' })]), 'permission-denied', 'không kèm phiếu thay');
    assert.equal(await g(ch, [set('moves', 'm2', BAN({ type: 'adj', no: 'B2', edited: 'B1' })), set('voids', 'm1', { ...V, edit: 1, rep: 'B2', repId: 'm2' })]), 'permission-denied', 'phiếu thay khác loại');
    assert.equal(await g(ban, [set('moves', 'm2', BAN({ no: 'B2', edited: 'B1' })), set('voids', 'm1', { ...V, edit: 1, rep: 'B2', repId: 'm2' })]), 200);
    await pin(ch); assert.equal(await g(ch, back), 'permission-denied', 'đã thay bằng phiếu khác');
  } finally { await s.stop(); }
});
