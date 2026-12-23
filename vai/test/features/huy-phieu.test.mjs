// CR-012: hủy phiếu nào cũng phải ghi lý do. CR-011: đơn chuyển đang làm dở muốn hủy phải được bên kia xác nhận.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', CN = 'b1';
const dong = (them = {}) => ({ fab: 'f1', color: 'Đen', qty: 50, price: 0, cost: 2000000, cuts: [{ roll: 'r1', qty: 50, cost: 40000 }], ...them });
const CK = (them = {}) => ({ type: 'tr', no: 'CK1', to: CN, st: 'wait', partner: '', total: 0, cost: 2000000, ship: 150000, shipTo: 'xe', shipPaid: 1, shipM: 'cash', lines: [dong()], at: 5, by: 'A', ...them });

async function shop(fn, { seed = async () => {}, may = [''] } = {}) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } }), apps = [];
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh Thử' }], at: 1 });
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 }); await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await put('partners', 'xe', { kind: 'service', role: 'ship', name: 'Xe Thử', at: 1 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', at: 1 });
    await seed(put);
    for (const branch of may) { const a = await openApp(s.url, { branch, viewport: { width: 430, height: 900 } }); a.page.setDefaultTimeout(6000); apps.push(a); }
    await fn(...apps.map(a => a.page), put);
    for (const a of apps) assert.deepEqual(a.errors, []);
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
/** Đơn chuyển đã lưu: cây r1 đã rời kho chính, cước 150.000 đã trả tiền mặt. */
const dangDi = (them) => async put => {
  await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 0, cost: 40000, unit: 'm', at: 1 });
  await put('moves', 'ck', CK(them));
  await put('expenses', 'e1', { cat: 'ship', amount: 150000, method: 'cash', partner: 'xe', move: 'ck', note: '', at: 5 });
  await put('payments', 'p1', { partner: 'xe', dir: 'out', amount: 150000, method: 'cash', move: 'ck', exp: 'e1', note: '', at: 5 });
};
const XIN = { st: 'ask', was: 'wait', askAt: 7, askBy: 'A', askWhy: 'Nhầm' };
const NHAN = { st: 'recv', recvAt: 6, recvBy: 'B', recvNote: '', lines: [dong({ cuts: [{ roll: 'r1', qty: 50, cost: 40000, rq: 45 }] })] };

const xem = (p, id = 'ck') => p.evaluate(i => window.__kamy.slipView(i), id);
const phieu = (p, id = 'ck') => p.evaluate(i => window.__kamy.RAW.MV.find(m => m.id === i) || null, id);
const st = (p, s, id = 'ck') => p.waitForFunction(([i, s]) => (window.__kamy.RAW.MV.find(m => m.id === i)?.st || 'mất') === s, [id, s]);
/** Máy khác có thể nhận dữ liệu trước khi máy bấm đóng hộp: chờ hộp đóng rồi mới mở hộp khác. */
const dongHop = p => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
const ton = p => p.evaluate(() => Object.values(window.__kamy.RAW.RL).reduce((a, r) => { a[r.br || ''] = (a[r.br || ''] || 0) + r.left; return a; }, {}));
const phi = p => p.evaluate(() => [window.__kamy.RAW.EX.length, window.__kamy.RAW.PY.length]);
/** Chờ khung cảnh báo ở trang chủ vẽ lại rồi trả chữ trong đó. */
const khung = async (p, re) => { await p.waitForFunction(s => new RegExp(s).test(document.querySelector('#trn-kho').textContent), re.source); return p.innerText('#trn-kho'); };
const nhatKy = p => p.evaluate(() => window.__kamy.LOGS.map(l => [l.act, l.why || '', l.what]));
const toast = (p, re) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#toast').textContent), re.source);
const huy = async (p, lyDo) => { await p.click('#sh [data-cancel]'); if (lyDo) await p.fill('#gt-w', lyDo); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };

// ---------- CR-012 ----------
const LOAI = {
  in: { partner: 'ncc', total: 400000, lines: [{ fab: 'f1', color: 'Đen', lot: 'L2', lens: [10], qty: 10, price: 40000, cost: 40000, rolls: ['rm'] }] },
  ret: { partner: 'kh', total: 400000, lines: [{ fab: 'f1', color: 'Đen', lot: 'L2', lens: [10], qty: 10, price: 40000, cost: 40000, rolls: ['rm'] }] },
  open: { partner: '', total: 400000, lines: [{ fab: 'f1', color: 'Đen', lot: 'Đầu kỳ', lens: [10], qty: 10, price: 40000, cost: 40000, rolls: ['rm'] }] },
  out: { partner: 'kh', total: 600000, lines: [dong({ qty: 10, price: 60000, cuts: [{ roll: 'r1', qty: 10, cost: 40000 }] })] },
  rs: { partner: 'ncc', total: 400000, lines: [dong({ qty: 10, price: 40000, cuts: [{ roll: 'r1', qty: 10, cost: 40000 }] })] },
  adj: { partner: '', total: 0, lines: [{ fab: 'f1', color: 'Đen', roll: 'r1', from: 60, to: 50 }] },
};
for (const br of ['', CN]) test('hủy mọi loại phiếu phải có lý do, lý do vào nhật ký · ' + (br ? 'chi nhánh' : 'cửa hàng chính'), () => shop(async (p, put) => {
  const B = br ? { br } : {};
  for (const [type, d] of Object.entries(LOAI)) {
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 60, left: 50, cost: 40000, unit: 'm', at: 1, ...B });
    const nhap = ['in', 'ret', 'open'].includes(type);
    if (nhap) await put('rolls', 'rm', { fab: 'f1', color: 'Đen', lot: 'L2', n: 1, len: 10, left: 10, cost: 40000, unit: 'm', src: 'm-' + type, at: 5, ...B });
    await put('moves', 'm-' + type, { type, no: 'P-' + type, ...d, at: 5, by: 'A', ...B });
    await p.waitForFunction(([i, r]) => window.__kamy.MV.some(m => m.id === i) && (!r || window.__kamy.RL.rm) && window.__kamy.RL.r1?.left === 50, ['m-' + type, nhap]);
    await xem(p, 'm-' + type); await huy(p, '');
    await p.waitForFunction(() => /lý do/i.test(document.querySelector('#gt-e').textContent));
    assert.ok(await phieu(p, 'm-' + type), type + ': thiếu lý do thì còn nguyên');
    await p.click('#sh2 [data-gw]'); assert.equal(await p.inputValue('#gt-w'), 'Nhập sai');
    await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await toast(p, new RegExp('Đã hủy phiếu P-' + type));
    assert.equal(await phieu(p, 'm-' + type), null);
    assert.equal(await p.evaluate(() => window.__kamy.stockOf('f1').q), type === 'in' || type === 'ret' || type === 'open' ? 50 : 60, type);
    assert.ok((await nhatKy(p)).some(l => l[0] === 'cancel' && l[1] === 'Nhập sai' && l[2].includes('P-' + type)), type);
  }
}, { may: [br] }));

test('hủy giữ hàng phải có lý do; sửa phiếu không hỏi lý do', () => shop(async p => {
  await p.evaluate(() => window.__kamy.holdView('h1')); await p.click('#sh [data-un]');
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => /lý do/i.test(document.querySelector('#gt-e').textContent));
  await p.fill('#gt-w', 'Khách đổi ý'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.click('#sh [data-k="keep"]'); await toast(p, /Đã hủy giữ hàng/);
  assert.ok((await nhatKy(p)).some(l => l[0] === 'unhold' && l[1] === 'Khách đổi ý'));
  await xem(p, 'b1'); await p.click('#sh [data-edit]'); await p.waitForSelector('#gt-p'); assert.equal(await p.locator('#gt-w').count(), 0);
}, { seed: async put => {
  await put('holds', 'h1', { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: 5, sel: [], price: '60000' }], status: 'open', at: 5, by: 'A' });
  await put('moves', 'b1', { type: 'out', no: 'P-out', ...LOAI.out, at: 5, by: 'A' });
} }));

// ---------- CR-011 ----------
test('đơn chờ duyệt ở đầu trang chủ nơi nhận, không còn ở Nhập vải', () => shop(async p => {
  const t = await p.innerText('#trn-kho .red');
  for (const s of ['CK1', 'Cửa hàng chính', '50 m']) assert.ok(t.includes(s), s + ' trong: ' + t);
  assert.ok(await p.evaluate(() => document.querySelector('#v-kho').firstElementChild.id === 'trn-kho'));
  await p.evaluate(() => window.__kamy.go('nhap')); assert.equal(await p.locator('#v-nhap [data-trlist]').count(), 0);
  await p.click('#nav [data-v="kho"]'); await p.click('#trn-kho .red'); await p.waitForSelector('#sh [data-ok]');
}, { seed: dangDi(), may: [CN] }));

for (const [ten, them, luc] of [['chưa duyệt', {}, 'wait'], ['đã nhận', NHAN, 'recv']]) {
  test('nơi gửi xin hủy đơn ' + ten + ': bên kia đồng ý thì hàng về, bỏ phí vận chuyển', () => shop(async (gui, nhan) => {
    await xem(gui); await huy(gui, 'Gửi nhầm màu'); await toast(gui, /chờ Chi nhánh Thử xác nhận/); await st(nhan, 'ask');
    assert.deepEqual([await ton(gui), await phi(gui)], [{ '': 0 }, [1, 1]], 'chưa đồng ý thì chưa đổi gì');
    const t = await khung(nhan, /yêu cầu hủy/); await khung(gui, /^\s*$/);
    assert.equal(await nhan.locator('#trn-kho [data-trlist="in"]').count(), 0, 'đơn bị khóa');
    assert.match(t, /Cửa hàng chính yêu cầu hủy đơn CK1/); assert.match(t, /Gửi nhầm màu/);
    await nhan.click('#trn-kho [data-trlist="ask"]'); await nhan.click('#sh [data-dy]'); await st(gui, 'cx');
    await toast(nhan, /Chi phí cửa hàng/);
    assert.deepEqual([await ton(gui), await phi(gui)], [{ '': 50 }, [0, 0]]);
    await xem(gui); assert.match(await gui.innerText('#sh'), /Đã hủy[\s\S]*Gửi nhầm màu/);
    assert.ok((await nhatKy(gui)).some(l => l[0] === 'cancel' && l[1] === 'Gửi nhầm màu'));
  }, { seed: dangDi(them), may: ['', CN] }));

  test('đơn ' + ten + ': bên kia không đồng ý hoặc nơi gửi rút lại thì về đúng bước cũ', () => shop(async (gui, nhan) => {
    const goc = await phieu(gui);
    await xem(gui); await huy(gui, 'Bấm thử'); await st(nhan, 'ask'); await dongHop(gui);
    await xem(gui); assert.equal(await gui.locator('#sh [data-cancel]').count(), 0); await gui.click('#sh [data-trw]'); await st(nhan, luc); await dongHop(gui);
    assert.deepEqual(await phieu(nhan), goc, 'rút lại thì phiếu y như trước');
    await xem(gui); await huy(gui, 'Gửi nhầm'); await st(nhan, 'ask'); await dongHop(gui);
    await nhan.click('#trn-kho [data-trlist="ask"]'); await nhan.fill('#ak-note', 'Hàng đang bán'); await nhan.click('#sh [data-kdy]'); await st(gui, luc);
    const t = await khung(gui, /không đồng ý/); assert.match(t, /Chi nhánh Thử không đồng ý hủy đơn CK1/); assert.match(t, /Hàng đang bán/);
    if (luc === 'wait') { await nhan.click('#trn-kho .red'); await nhan.click('#sh [data-ok]'); await st(gui, 'recv'); }
    await gui.click('#trn-kho .hot'); await gui.click('#sh [data-fin]'); await st(nhan, 'done');
    const g = luc === 'wait' ? 50 : 45; assert.deepEqual([await ton(nhan), await phi(nhan)], [{ '': 50 - g, [CN]: g }, [1, 1]]);
  }, { seed: dangDi(them), may: ['', CN] }));
}

test('nơi nhận hủy đơn: phải ghi lý do, nơi gửi xác nhận thì cũng bỏ phí vận chuyển', () => shop(async (gui, nhan) => {
  await nhan.click('#trn-kho .red'); await nhan.click('#sh [data-rej]'); await nhan.click('#sh2 [data-y]');
  await nhan.waitForFunction(() => /lý do/i.test(document.querySelector('#gt-e').textContent)); assert.equal((await phieu(nhan)).st, 'wait');
  await nhan.fill('#gt-w', 'Không đặt hàng này'); await nhan.click('#sh2 [data-y]'); await st(gui, 'rej');
  await xem(gui); assert.equal(await gui.locator('#sh [data-cancel]').count(), 0, 'bên kia đã hủy, chỉ còn xác nhận');
  await gui.evaluate(() => document.querySelector('#sh [data-x]').click());
  await gui.click('#trn-kho .hot'); assert.match(await gui.innerText('#sh'), /Không đặt hàng này/);
  await gui.click('#sh [data-fin]'); await st(nhan, 'cx'); await toast(gui, /Chi phí cửa hàng/);
  assert.deepEqual([await ton(nhan), await phi(nhan)], [{ '': 50 }, [0, 0]]);
}, { seed: dangDi(), may: ['', CN] }));

test('hai máy cùng trả lời một yêu cầu hủy: hàng chỉ về một lần', () => shop(async (a, b) => {
  for (const p of [a, b]) { await p.click('#trn-kho [data-trlist="ask"]'); await p.waitForSelector('#sh [data-dy]'); }
  await a.click('#sh [data-dy]'); await st(b, 'cx'); await b.click('#sh [data-dy]'); await toast(b, /máy khác/);
  assert.deepEqual(await ton(b), { '': 50 });
}, { seed: dangDi({ st: 'ask', was: 'wait', askAt: 7, askBy: 'A', askWhy: 'Nhầm' }), may: [CN, CN] }));

test('đơn đã xong: hủy ngay khi hàng còn nguyên, hàng đã bán bớt thì không', () => shop(async (p, put) => {
  const cay = left => put('rolls', 'r9', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left, cost: 40000, unit: 'm', src: 'ck', at: 7, br: CN, tr: 1 });
  await cay(30); await p.waitForFunction(() => window.__kamy.RAW.RL.r9?.left === 30);
  await xem(p); await p.click('#sh [data-cancel]'); await toast(p, /đã bán/);
  await cay(50); await p.waitForFunction(() => window.__kamy.RAW.RL.r9.left === 50);
  await xem(p); await huy(p, 'Trùng phiếu'); await st(p, 'mất'); assert.deepEqual([await ton(p), await phi(p)], [{ '': 50 }, [0, 0]]);
}, { seed: dangDi({ st: 'done', lines: [dong({ cuts: [{ roll: 'r1', qty: 50, sq: 50, cost: 40000, nr: 'r9' }] })] }) }));

test('server: nhân viên chỉ có quyền nhập trả lời được yêu cầu hủy, chỉ bỏ được phí của chính đơn đó', async () => {
  const s = await startServer();
  try {
    const chu = await admin(s), put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data }, cookie: chu })).status, 200);
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    const m = CK({ st: 'ask', was: 'wait', askAt: 7, askBy: 'A', askWhy: 'Nhầm' }); await dangDi()(put); await put('moves', 'ck', m);
    await put('expenses', 'e2', { cat: 'ship', amount: 9000, method: 'cash', partner: 'xe', move: 'khac', at: 5 });
    const nv = (await taoTk(s, chu, { username: 'kho', rights: ['n_in', 'd_view'] })).cookie;
    const cx = { type: 'set', c: 'moves', id: 'ck', data: { ...m, st: 'cx', cost: 0, doneAt: 8, doneBy: 'K', lines: [dong({ qty: 0, cost: 0, cuts: [{ roll: 'r1', qty: 0, sq: 50, cost: 40000 }] })] } };
    const xoa = (c, id) => ({ type: 'del', c, id }), goi = ops => api(s.url, '/api/batch', { body: { ops, origin: 't' }, cookie: nv });
    assert.equal((await goi([xoa('expenses', 'e1')])).status, 403, 'xóa phí mà không chốt hủy');
    assert.equal((await goi([cx, xoa('expenses', 'e2')])).status, 403, 'phí của đơn khác');
    assert.equal((await goi([xoa('moves', 'ck')])).status, 403, 'xóa thẳng phiếu');
    assert.equal((await goi([xoa('expenses', 'e1'), xoa('payments', 'p1'), cx])).status, 200);
  } finally { await s.stop(); }
});

test('hộp trả lời đang mở mà phiếu vừa được thêm ảnh: không ghi đè bản cũ, mở lại thì trả lời được', () => shop(async (p, put) => {
  await p.click('#trn-kho [data-trlist="ask"]'); await p.waitForSelector('#sh [data-dy]');
  await put('moves', 'ck', CK({ ...XIN, imgs: ['a1'] })); await p.waitForFunction(() => window.__kamy.RAW.MV[0].imgs);
  await p.click('#sh [data-dy]'); await toast(p, /máy khác/); assert.equal((await phieu(p)).st, 'ask');
  await p.click('#trn-kho [data-trlist="ask"]'); await p.click('#sh [data-dy]'); await st(p, 'cx'); assert.deepEqual((await phieu(p)).imgs, ['a1']);
}, { seed: dangDi(XIN), may: [CN] }));

test('bấm Enter trên nút Thôi trong hộp lý do thì không hủy', () => shop(async p => {
  await p.click('#trn-kho .red'); await p.click('#sh [data-rej]'); await p.fill('#gt-w', 'Nhầm'); await p.focus('#sh2 [data-n]'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => !document.querySelector('#ov2').classList.contains('on')); await p.waitForTimeout(300);
  assert.equal((await phieu(p)).st, 'wait');
}, { seed: dangDi(), may: [CN] }));
