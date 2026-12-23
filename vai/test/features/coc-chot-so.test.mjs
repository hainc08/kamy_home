// LT-010: trả lại cọc đúng quỹ, bấm hai nút liền không ghi hai lần. LT-008: tiền đầu ngày theo đúng nơi. LT-011: phiếu rất nhiều cây vẫn sao lưu được.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
async function shop(seed, fn, branch) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }], at: 1 });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 });
    await seed(put);
    a = await openApp(s.url, { branch, cookie: (await taoTk(s, ad, { username: 'chu', role: 'owner' })).cookie });
    a.page.setDefaultTimeout(6000); await fn(a.page); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const COC = async put => {
  await put('holds', 'h1', { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: 5, sel: [], price: '60000' }], status: 'open', at: 5, by: 'A' });
  await put('payments', 'c1', { partner: 'kh', dir: 'in', amount: 1000000, method: 'transfer', hold: 'h1', at: 5 });
};
const moHuy = async p => { await p.evaluate(() => window.__kamy.holdView('h1')); await p.click('#sh [data-un]'); await p.fill('#gt-w', 'Khách đổi ý'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#sh [data-k="keep"]'); };
const quy = p => p.evaluate(() => { const f = window.__kamy.fundBal(); return [f.cash, f.bank, window.__kamy.balance('kh')]; });

for (const [m, muon] of [['transfer', [0, 0, 0]], ['cash', [-1000000, 1000000, 0]]])
  test('trả lại cọc bằng ' + m + ': trừ đúng quỹ đã chọn', () => shop(COC, async p => {
    await moHuy(p); await p.click(`#sh [data-k="refund"][data-m="${m}"]`); await p.waitForFunction(() => window.__kamy.PY.length === 2);
    assert.deepEqual(await quy(p), muon);
  }));
test('bấm liền trả cọc rồi bỏ cọc: chỉ một cách xử lý được ghi', () => shop(COC, async p => {
  await moHuy(p); await p.evaluate(() => { document.querySelector('#sh [data-k="refund"]').click(); document.querySelector('#sh [data-k="lose"]').click(); });
  await p.waitForFunction(() => /Đã hủy giữ hàng/.test(document.querySelector('#toast').innerText));
  assert.deepEqual(await p.evaluate(() => [window.__kamy.PY.length, window.__kamy.EX.length]), [2, 0]);
}));

const CHOT = async put => {
  for (const [id, counted] of [['20261210', 2000000], ['b1_20261211', 700000], ['20261212', 2500000]]) await put('closings', id, { date: id, opening: 0, expected: counted, counted, diff: 0, at: 5, by: 'A', sum: { out: 0 } });
};
for (const [br, dau, ngay] of [['', '2.500.000', ['12/12/2026', '10/12/2026']], ['b1', '700.000', ['11/12/2026']]])
  test('chốt sổ ' + (br || 'cửa hàng chính') + ': tiền đầu ngày và các ngày đã chốt chỉ của nơi đó', () => shop(CHOT, async p => {
    await p.click('#nav [data-v="baocao"]'); await p.click('#rclose'); if (!br) await p.click('#sh [data-at=""]'); await p.waitForSelector('#cd-o');
    assert.equal(await p.inputValue('#cd-o'), dau);
    assert.deepEqual(await p.$$eval('#sh [data-day] .nm', e => e.map(x => x.textContent)), ngay);
    if (br) { await p.click('#sh [data-day]'); await p.waitForFunction(() => document.querySelector('#cd-d').value === '2026-12-11'); }
  }, br));

test('sao lưu: bản ghi dài hơn sức chứa một ô Excel được cắt ra nhiều cột rồi nối lại', () => shop(async () => {}, async p => {
  const r = await p.evaluate(() => { const k = window.__kamy, v = { rolls: Array.from({ length: 4000 }, (_, i) => 'cay-' + i + 'đ🧵') }, o = k.bkRow('m1', v);
    return { n: o.length, dai: Math.max(...o.slice(1).map(x => x.length)), le: o.slice(1).some(x => /[\ud800-\udbff]$/.test(x)), dung: JSON.stringify(k.bkVal(o)) === JSON.stringify(v), ngan: k.bkRow('a', { x: 1 }), cu: k.bkVal(['a', '{"x":1}']) }; });
  assert.ok(r.n > 2 && r.dai <= 32767); assert.deepEqual([r.le, r.dung, r.ngan, r.cu], [false, true, ['a', '{"x":1}'], { x: 1 }]);
}));
