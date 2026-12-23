// LT-009: server đã ghi nhưng trả lời bị rớt giữa đường. Máy tự gửi lại đúng gói đó, không sinh phiếu, tiền lần hai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const TIEN = (amount, partner = 'kh') => ({ partner, dir: 'in', amount, method: 'cash', at: 5, by: 'A' });
async function may(fn) {
  const s = await startServer({}), ad = await admin(s); let a;
  try {
    assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c: 'partners', id: 'kh', data: { kind: 'customer', name: 'Khách Thử', at: 1 } } })).status, 200);
    a = await openApp(s.url, { cookie: (await taoTk(s, ad, { username: 'chu', role: 'owner' })).cookie });
    const p = a.page; let rot = 0, gui = 0;
    await p.route('**/api/batch', async r => { gui++; if (rot > 0) { rot--; if (rot % 2 === 0 || rot > 50) await r.fetch(); return r.abort(); } return r.continue(); });
    const luu = (n, partner) => p.evaluate(async d => { const { db } = window.__kamy; try { await db.collection('payments').doc().set(d); return 'ok'; } catch (e) { return e.code; } }, TIEN(n, partner));
    await fn({ s, p, luu, rot: n => { rot = n; }, gui: () => gui, so: () => p.evaluate(() => window.__kamy.PY.map(y => y.amount).sort()) });
  } finally { await a?.close(); await s.stop(); }
}

test('rớt trả lời một, hai lần: tự gửi lại, chỉ một khoản tiền', () => may(async ({ p, luu, rot, gui, so }) => {
  rot(1); assert.equal(await luu(100), 'ok'); assert.equal(gui(), 2);
  rot(3); assert.equal(await luu(200), 'ok');
  await p.waitForFunction(() => window.__kamy.PY.length === 2); assert.deepEqual(await so(), [100, 200]);
}));

test('mất mạng lâu: báo chưa lưu; bấm Lưu lại thì báo đã vào sổ, không ghi đôi', () => may(async ({ p, luu, rot, so }) => {
  rot(999); assert.equal(await luu(100), 'unavailable');
  rot(0); assert.equal(await luu(100), 'sent-before');
  await p.waitForFunction(() => window.__kamy.PY.length === 1); assert.deepEqual(await so(), [100]);
  assert.equal(await luu(100), 'ok'); // cố ý thu thêm một khoản y hệt
  await p.waitForFunction(() => window.__kamy.PY.length === 2);
}));

test('mất mạng lâu rồi lưu việc khác: việc khác vẫn lưu được, khoản cũ còn nguyên', () => may(async ({ p, luu, rot, so }) => {
  rot(999); assert.equal(await luu(100), 'unavailable');
  rot(0); assert.equal(await luu(300), 'ok');
  await p.waitForFunction(() => window.__kamy.PY.length === 2); assert.deepEqual(await so(), [100, 300]);
}));

const dat = (p, c, id, d) => p.evaluate(async ([c, id, d]) => { const { db } = window.__kamy; try { await (id ? db.doc(c + '/' + id) : db.collection(c).doc()).set(d); return 'ok'; } catch (e) { return e.code; } }, [c, id, d]);
test('câu hỏi lại cũng bị rớt trả lời: có mạng là lưu được, không kẹt', () => may(async ({ p, luu, rot, so }) => {
  await p.route('**/api/batch', r => r.abort()); assert.equal(await luu(100), 'unavailable'); await p.unroute('**/api/batch');
  await p.route('**/api/batch', async r => { await r.fetch(); await r.abort(); }); assert.equal(await luu(200), 'unavailable'); await p.unroute('**/api/batch');
  rot(0); assert.equal(await luu(300), 'ok'); await p.waitForFunction(() => window.__kamy.PY.length === 1); assert.deepEqual(await so(), [300]);
}));

test('việc khác cùng loại không bị nhận nhầm là đã vào sổ', () => may(async ({ p, rot }) => {
  const vai = code => ({ code, name: code, unit: 'm', colors: [], at: 5 });
  rot(999); assert.equal(await dat(p, 'fabrics', '', vai('X1')), 'unavailable'); rot(0); assert.equal(await dat(p, 'fabrics', '', vai('X2')), 'ok');
  rot(999); assert.equal(await dat(p, 'chat', '', { text: 'một' }), 'unavailable'); rot(0); assert.equal(await dat(p, 'chat', '', { text: 'hai' }), 'ok');
}));

test('bán hàng qua giao diện: rớt trả lời rồi mở lại, lưu lại, lần sau cắt từ cây khác: báo rõ, không ghi đôi', () => may(async ({ s, p, rot }) => {
  await dat(p, 'fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
  for (const [id, n] of [['r1', 15], ['r2', 6]]) assert.equal(await dat(p, 'rolls', id, { fab: 'f1', color: 'Đen', lot: 'L', n: n, len: n, left: n, cost: 40000, unit: 'm', at: 1 }), 'ok');
  await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 21); p.setDefaultTimeout(15000);
  await p.evaluate(() => { const k = window.__kamy; k.BP = 'kh'; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '10', roll: '', sel: [], act: {}, price: '60000' }]; k.renderBan(); });
  const toast = re => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#toast')?.innerText || ''), re.source);
  await p.evaluate(() => window.__kamy.go('ban')); await p.click('#bsave'); rot(999); await p.click('#sh [data-sv]'); await toast(/mất kết nối máy chủ/);
  rot(0); await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 11);
  await p.click('#sh [data-x]'); await p.click('#bsave'); await p.click('#sh [data-sv]'); await toast(/đã vào sổ/);
  assert.deepEqual(await p.evaluate(() => { const k = window.__kamy; return [k.MV.length, k.balance('kh'), k.stockOf('f1').q]; }), [1, 600000, 11]);
}));

test('server: cùng mã gói chỉ ghi một lần; hỏi gói chưa tới thì gói đó bị bỏ', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  try {
    const gui = body => api(s.url, '/api/batch', { body }), op = (id, data) => ({ type: 'set', c: 'payments', id, data });
    const a = await gui({ rid: 'g1', ops: [op('p1', TIEN(1))] }), b = await gui({ rid: 'g1', ops: [op('p1', TIEN(1))] });
    assert.equal(a.status, 200); assert.deepEqual(b.json, a.json);
    assert.deepEqual((await gui({ rid: 'g1', check: 1 })).json, a.json);
    for (let i = 0; i < 2; i++) assert.deepEqual((await gui({ rid: 'g2', check: 1 })).json, { none: true });
    assert.equal((await gui({ rid: 'g2', ops: [op('p2', TIEN(2))] })).status, 409); // gói đến muộn sau khi máy đã coi là chưa gửi
    // server vừa khởi động lại, quên mã gói: nhận ra nhờ bản ghi mới của gói đã có
    assert.deepEqual((await gui({ rid: 'g3', check: 1, probe: ['payments', 'p1'] })).json, { ok: true });
    assert.deepEqual((await gui({ rid: 'g4', again: 1, probe: ['payments', 'p1'], ops: [op('p1', TIEN(9))] })).json, { ok: true });
    assert.equal((await gui({ rid: 'g5', ops: [op('p1', { ...TIEN(1), note: 'sửa' })] })).status, 200);
  } finally { await s.stop(); }
});
