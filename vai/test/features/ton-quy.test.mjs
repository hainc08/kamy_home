// CR-013: bán thu tiền thì tồn quỹ hiện ngay, ở cửa hàng chính và chi nhánh, kể cả khi chưa nhập số dư đầu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(run) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
  let app;
  try {
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'CN Thử', addr: '' }], at: 1 });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000 });
    for (const [id, br] of [['r1'], ['r2'], ['n1', 'b1'], ['n2', 'b1']]) await put('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 10, left: 10, cost: 40000, unit: 'm', at: 1, ...(br ? { br } : {}) });
    await put('partners', 'khb', { kind: 'customer', name: 'Khách CN', at: 1, br: 'b1' });
    app = await openApp(s.url);
    const p = app.page;
    const closed = () => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
    const go = async (br, v) => {
      await p.evaluate(b => window.__kamy.brSet(b), br); await p.waitForFunction(b => window.__kamy.BR === b, br);
      await p.evaluate((v) => window.__kamy.go(v), v); await p.waitForSelector(`#v-${v}.on`);
      // các ca ở đây xem số của riêng cửa hàng chính (CR-014: mặc định là Tất cả)
      if (v === 'baocao' && !br && await p.locator('#rall').isVisible()) await p.click('#rscope [data-s="one"]');
    };
    const ban = async (br, roll, { pid = '', pay } = {}) => {
      await go(br, 'ban');
      await p.evaluate(({ roll, pid }) => { const k = window.__kamy; k.BP = pid; k.SL = [{ fab: 'f1', color: 'Đen', mode: 'roll', qty: '', roll: '', sel: [roll], price: '60.000' }]; k.renderBan(); }, { roll, pid });
      if (!pid) await p.selectOption('#bpart', '@le');
      await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]');
      if (pay) await p.fill('#bp-pay', pay);
      await p.click('#bp-m [data-m="cash"]'); await p.click('#sh [data-sv]');
      await p.waitForSelector('#sh .inv'); await p.click('#sh [data-x]'); await closed();
    };
    const the = async br => { await go(br, 'baocao'); return (await p.innerText('#rfund')).replace(/\s+/g, ' '); };
    const dat = async (br, acc, v) => { await go(br, 'baocao'); await p.click(`#rfund [data-fac="${acc}"]`); await p.waitForSelector('#fu-a'); await p.click('#fu-b [data-md="set"]'); await p.fill('#fu-a', v); await p.click('#sh [data-sv]'); await closed(); };
    await run({ p, put, ban, the, dat, go, closed, quy: () => p.evaluate(() => { const f = window.__kamy.fundBal(); return [f.cash, f.bank]; }), von: () => p.evaluate(() => [window.__kamy.capInfo().tot, window.__kamy.realCap().net]) });
    assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
}

test('chi nhánh chưa nhập quỹ: bán thu tiền mặt thì quỹ hiện ngay, có nhắc nhập số dư đầu', () => shop(async ({ ban, the, quy, p }) => {
  await ban('b1', 'n1');
  const t = await the('b1');
  assert.match(t, /Tiền mặt 600\.000/);
  assert.match(t, /Chưa nhập số dư đầu/);
  await ban('b1', 'n2', { pid: 'khb', pay: '250.000' });
  assert.deepEqual(await quy(), [850000, 0]);
  assert.equal(await p.evaluate(() => window.__kamy.balance('khb')), 350000);
  assert.match(await the(''), /Tiền mặt 0/); // quỹ cửa hàng chính không đổi
}));

test('đặt số tiền thật sau khi đã bán: đúng số vừa nhập, bán tiếp thì cộng; vốn không nhảy', () => shop(async ({ ban, the, dat, quy, von, p }) => {
  await ban('', 'r1');
  await the('');
  const [v0, t0] = await von();
  await dat('', 'cash', '600.000'); // đếm két khớp với sổ
  assert.deepEqual(await quy(), [600000, 0]);
  assert.deepEqual(await von(), [v0, t0]); // khớp thì vốn ban đầu, vốn thực tế giữ nguyên
  assert.doesNotMatch(await the(''), /Chưa nhập số dư đầu/);
  await dat('', 'cash', '1.000.000');
  await ban('', 'r2');
  assert.deepEqual(await quy(), [1600000, 0]);
  await the('');
  await p.click('[data-fhist]'); await p.waitForSelector('#sh .fur');
  const h = (await p.innerText('#sh')).replace(/\s+/g, ' ');
  assert.match(h, /phiếu B\d{6}-\d{6}/); // lịch sử có tiền từ phiếu bán
  assert.match(h, /trước lúc nhập số dư/i);
}));

test('tiền dư kỳ trước nhập sau khi đã bán: cộng vào, không mất tiền đã thu', () => shop(async ({ ban, the, quy, p, put }) => {
  // tiền thu từ ba ngày trước: ngày chốt gợi ý phải lùi về đó
  await put('payments', 'cu', { partner: '', dir: 'in', amount: 600000, method: 'cash', at: Date.now() - 3 * 864e5 });
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 600000);
  await the('');
  await p.click('#rhero [data-obh]'); await p.waitForSelector('#sh [data-oc]');
  await p.click('#sh [data-oc]'); await p.waitForSelector('#c0-c');
  await p.fill('#c0-c', '5.000.000'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 5600000, null, { timeout: 5000 });
  assert.deepEqual(await quy(), [5600000, 0]);
}));

test('hủy phiếu bán: quỹ trở về như trước', () => shop(async ({ ban, the, quy, p }) => {
  await ban('', 'r1');
  const id = await p.evaluate(() => window.__kamy.MV.find(m => m.type === 'out').id);
  const pays = await p.evaluate(() => Object.values(window.__kamy.RAW.PY).map(y => y.id));
  await p.evaluate(async ([id, pays]) => { const { db } = window.__kamy; await db.doc('moves/' + id).delete(); for (const x of pays) await db.doc('payments/' + x).delete(); }, [id, pays]);
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 0);
  assert.deepEqual(await quy(), [0, 0]);
}));

for (const [ten, quyCu, mong] of [
  ['sửa số đã nhập bằng bản cũ', { kind: 'open', open: 1, amount: 10000000, to: 10000000 }, 12000000],
  ['nhập sau khi đã bổ sung quỹ', { kind: 'add', amount: 5000000 }, 17000000],
]) test('tiền dư tài khoản kỳ trước, ' + ten + ': không mất tiền đã có trong quỹ', () => shop(async ({ the, quy, p, put }) => {
  const ngay = n => Date.now() - n * 864e5;
  await put('settings', 'shop', { liqh: crypto.createHash('sha256').update('kv:2468').digest('hex') });
  await put('funds', 'a', { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, at: ngay(5) });
  await put('funds', 'b', { acc: 'bank', ...quyCu, at: ngay(3) });
  await p.waitForFunction(() => window.__kamy.fundBal().bank > 0);
  await the(''); await p.click('#rhero [data-obh]'); await p.click('#sh [data-oc]'); await p.waitForSelector('#c0-b');
  await p.waitForFunction(() => document.activeElement?.id === 'c0-c');
  await p.fill('#c0-b', '12.000.000'); await p.fill('#c0-d', await p.getAttribute('#c0-d', quyCu.open ? 'max' : 'value'));
  await p.click('#sh [data-sv]');
  if (quyCu.open) { await p.waitForSelector('#gt-p'); await p.fill('#gt-p', '2468'); await p.click('#sh2 [data-y]'); }
  await p.waitForFunction(() => /Đã lưu/.test(document.querySelector('#toast').textContent));
  assert.deepEqual(await quy(), [1000000, mong]);
}));
