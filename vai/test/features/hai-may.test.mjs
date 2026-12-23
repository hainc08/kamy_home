// Hai máy cùng thao tác trên một phiếu, một cây: hộp thoại mở sẵn với số cũ không được làm sai tồn kho, công nợ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const CN = 'b1', PIN = '2468';
const CK = (them = {}) => ({ type: 'tr', no: 'CK1', partner: '', br: '', to: CN, st: 'wait', sub: 0, disc: 0, total: 0, cost: 2000000, ship: 0, shipM: 'debt', shipPaid: 0, note: '', at: 5, by: 'A',
  lines: [{ fab: 'f1', color: 'Đen', qty: 50, price: 0, amt: 0, cost: 2000000, whole: 1, cuts: [{ roll: 'r1', qty: 50, cost: 40000, whole: 1 }] }], ...them });
const NHAN = () => { const m = CK({ st: 'recv', recvAt: 6, recvBy: 'B', recvNote: '' }); m.lines[0].cuts[0].rq = 50; return m; };

/** Cây r1 50 m, r2 30 m ở cửa hàng chính; mở máy A, B (mỗi máy một chi nhánh). */
async function haiMay(brA, brB, seed, fn, choPhep = /^$/) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
  const apps = [];
  try {
    await put('settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh Thử' }], at: 1 });
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    for (const [id, n, len] of [['r1', 1, 50], ['r2', 2, 30]]) await put('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n, len, left: len, cost: 40000, unit: 'm', at: 1 });
    await seed(put);
    for (const branch of [brA, brB]) apps.push(await openApp(s.url, { branch }));
    await fn(apps[0].page, apps[1].page, put);
    for (const a of apps) assert.deepEqual(a.errors.filter(e => !choPhep.test(e)), []);
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
const ton = p => p.evaluate(() => Object.values(window.__kamy.RAW.RL).reduce((a, r) => { a[r.br || ''] = (a[r.br || ''] || 0) + r.left; return a; }, {}));
const st = (p, s) => p.waitForFunction(s => (window.__kamy.RAW.MV.find(m => m.id === 'ck')?.st || 'mất') === s, s);
const huy = async (p) => { await p.click('#sh [data-cancel]'); await p.fill('#gt-w', 'Nhập sai'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
const thay = (p, re) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#toast')?.innerText || ''), re.source);
const mo = (p) => p.evaluate(() => window.__kamy.slipView('ck'));
const dangDi = async (put) => { await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 0, cost: 40000, unit: 'm', at: 1 }); };

test('nơi gửi xin hủy phiếu khi nơi nhận đang mở hộp duyệt: không duyệt nhận được nữa', () => haiMay('', CN, async put => { await dangDi(put); await put('moves', 'ck', CK()); }, async (gui, nhan) => {
  await nhan.click('#trn-kho .red');
  await nhan.waitForSelector('#sh [data-ok]');
  await mo(gui); await huy(gui);
  await st(nhan, 'ask');
  await nhan.click('#sh [data-ok]');
  await thay(nhan, /máy khác/);
  assert.equal(await nhan.evaluate(() => window.__kamy.RAW.MV[0].st), 'ask');
  assert.deepEqual(await ton(nhan), { '': 30 });
}));

test('hai máy cùng mở hộp chốt đơn: hàng chỉ vào kho nơi nhận một lần', () => haiMay('', '', async put => { await dangDi(put); await put('moves', 'ck', NHAN()); }, async (a, b) => {
  for (const p of [a, b]) { await p.click('#trn-kho .hot'); await p.waitForSelector('#sh [data-fin]'); }
  await a.click('#sh [data-fin]');
  await st(b, 'done');
  await b.click('#sh [data-fin]');
  await thay(b, /máy khác/);
  assert.deepEqual(await ton(b), { '': 30, [CN]: 50 });
}));

test('hủy phiếu từ hộp mở trước khi đơn được chốt: cây ở nơi nhận cũng bị gỡ', () => haiMay('', '', async put => { await dangDi(put); await put('moves', 'ck', NHAN()); }, async (a, b) => {
  await mo(b); await b.waitForSelector('#sh [data-cancel]');
  await a.click('#trn-kho .hot'); await a.click('#sh [data-fin]');
  await st(b, 'done');
  await huy(b);
  await st(b, 'mất');
  await a.waitForFunction(() => !window.__kamy.RAW.MV.length);
  assert.deepEqual(await ton(b), { '': 80 });
}));

test('nơi nhận hủy phiếu đã xong: khoản trả đơn vị vận chuyển của nơi gửi cũng bị xóa', () => haiMay('', CN, async put => {
  const m = NHAN(); m.st = 'done'; Object.assign(m.lines[0].cuts[0], { sq: 50, nr: 'r9' }); Object.assign(m, { ship: 150000, shipTo: 'vc1', shipPaid: 1, shipM: 'cash' });
  await dangDi(put); await put('moves', 'ck', m);
  await put('rolls', 'r9', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', src: 'ck', at: 7, br: CN, tr: 1 });
  await put('partners', 'vc1', { kind: 'service', role: 'ship', name: 'Xe Chính', at: 1 });
  await put('expenses', 'e1', { cat: 'ship', amount: 150000, method: 'cash', partner: 'vc1', move: 'ck', note: '', at: 5 });
  await put('payments', 'p1', { partner: 'vc1', dir: 'out', amount: 150000, method: 'cash', move: 'ck', exp: 'e1', note: '', at: 5 });
}, async (gui, nhan) => {
  await mo(nhan); await huy(nhan);
  await st(gui, 'mất');
  await gui.waitForFunction(() => !window.__kamy.RAW.EX.length && !window.__kamy.RAW.PY.length, null, { timeout: 5000 });
  assert.deepEqual(await ton(gui), { '': 80 });
}));

for (const [ten, mode] of [['chuyển hàng', 'tr'], ['bán nguyên cây', 'sale']]) test(ten + ' với cây vừa bị máy khác bán bớt: không lưu số cũ', () => haiMay('', '', async () => {}, async (a, b, put) => {
  await a.evaluate(() => window.__kamy.go('ban'));
  if (mode === 'tr') await a.click('#bmode [data-bm="tr"]');
  await a.evaluate(() => { window.__kamy.SL = [{ fab: 'f1', color: 'Đen', mode: 'roll', qty: '', roll: '', sel: ['r1'], price: '60000' }]; window.__kamy.renderBan(); });
  if (mode === 'sale') await a.selectOption('#bpart', '@le');
  await a.click('#bsave');
  await a.waitForSelector('#sh [data-sv]');
  await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 20, cost: 40000, unit: 'm', at: 1 });
  for (const p of [a, b]) await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 20);
  await a.click('#sh [data-sv]');
  await thay(a, /Tồn kho vừa thay đổi/);
  assert.equal(await a.evaluate(() => window.__kamy.RAW.MV.length), 0);
  assert.deepEqual(await ton(b), { '': 50 });
}));

test('hai máy ghi cùng lúc từ cùng một bản: một máy được, máy kia bị từ chối và về đúng số của server', () => haiMay('', '', async () => {}, async (a, b, put) => {
  const r = await a.evaluate(async () => {
    const { db } = window.__kamy;
    const doc = db.doc('rolls/r1'), cu = (await doc.get()).data();
    await fetch('/api/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ c: 'rolls', id: 'r1', data: { ...cu, left: 7 } }) });
    return cu.left;
  });
  assert.equal(r, 50);
  await a.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 7);
  const ghi = (p, left) => p.evaluate(left => window.__kamy.db.doc('rolls/r2').set({ ...window.__kamy.RAW.RL.r2, left }).then(() => 'ok', e => e.code), left);
  for (let i = 1; i <= 5; i++) {
    const kq = await Promise.all([ghi(a, i), ghi(b, i + 10)]);
    const so = kq[0] === 'ok' && kq[1] !== 'ok' ? i : i + 10;
    if (kq.includes('conflict')) assert.equal(kq.filter(x => x === 'ok').length, 1, kq.join());
    for (const p of [a, b]) await p.waitForFunction(n => window.__kamy.RAW.RL.r2.left === n, kq.includes('conflict') ? so : await b.evaluate(async () => (await window.__kamy.db.doc('rolls/r2').get()).data().left));
  }
}, /409 \(Conflict\)|requestfailed .*\/api\/events$/)); // trình duyệt ghi 409 và lần nối lại vào console: có chủ ý

test('sửa khoản tiền: hỏi mật mã lúc lưu, không hỏi trước khi mở', () => haiMay('', '', async put => {
  await put('partners', 'k1', { kind: 'customer', name: 'Khách Thử', at: 1 });
  await put('payments', 'p1', { partner: 'k1', dir: 'in', amount: 100000, method: 'cash', note: '', at: 5, by: 'A' });
}, async (a) => {
  await a.evaluate(() => window.__kamy.payView('p1'));
  await a.click('#sh [data-ed]');
  await a.waitForFunction(() => document.activeElement?.id === 'py-a'); // form tự đặt con trỏ sau 50 ms; gõ sớm hơn thì mật mã rơi vào ô tiền
  await a.fill('#py-a', '200000', { timeout: 3000 });
  await a.click('#sh [data-sv]');
  await a.fill('#gt-p', PIN);
  await a.click('#sh2 [data-y]');
  await a.waitForFunction(() => window.__kamy.RAW.PY.find(y => y.id === 'p1').amount === 200000);
}));
