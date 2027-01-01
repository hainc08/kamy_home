// CR-007: màn Nhập vải có hai ô thanh toán riêng cho bên bán vải và bên vận chuyển. Các ca nối tiếp nhau trên một trang.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
let s, app, p;
const text = async q => (await p.innerText(q)).replace(/\s+/g, ' ');
const no = () => p.evaluate(() => [window.__kamy.balance('ncc'), window.__kamy.balance('xe'), window.__kamy.fundBal().cash + window.__kamy.fundBal().bank]);
const closed = () => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
const pays = () => p.evaluate(() => Object.values(window.__kamy.RAW.PY).map(y => [y.partner, y.amount, y.method, y.ship || 0]).sort());

async function dien({ code, ship = true }) {
  await p.evaluate(() => window.__kamy.go('nhap')); await p.waitForSelector('#v-nhap.on');
  await p.selectOption('#npart', 'ncc');
  await p.fill('#bc-0', code); await p.locator('#bc-0').press('Tab');
  await p.waitForFunction(() => /đã có|Mã mới/.test(document.querySelector('#nblocks').innerText));
  if (await p.locator('#nblocks [data-bok="0"]').count()) await p.click('#nblocks [data-bok="0"]');
  await p.click('[data-bu="0|m"]'); await p.click('[data-bcur="0|vnd"]');
  await p.fill('[data-fc="0|0"]', 'Đen'); await p.fill('[data-fp="0|0"]', '100'); await p.locator('[data-fp="0|0"]').press('Tab');
  await p.waitForFunction(() => document.querySelector('#nblocks').innerText.includes('tổng 100 m'));
  await p.fill('#bp-0', '100000');
  if (ship) { await p.fill('[data-ship="0"]', '500000'); await p.waitForSelector('#nshipw:not([hidden])'); }
}
const luu = async () => {
  await p.click('#sh [data-sv]');
  await p.waitForFunction(() => /Đã tạo mã|Đã nhập \d+ cây/.test(document.querySelector('#sh').innerText));
};
const xem = async () => { if (await p.locator('#sh [data-nview]').count()) await p.click('#sh [data-nview]'); await p.waitForSelector('#sh .inv'); };

describe('thanh toán riêng trên phiếu nhập', () => {
  before(async () => {
    s = await startServer({ env: { KAMY_AUTH: 'none' } });
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await put('partners', 'xe', { kind: 'service', role: 'ship', name: 'Xe Thử', at: 1 });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 100000, price: 150000 });
    app = await openApp(s.url); p = app.page; p.setDefaultTimeout(6000);
  });
  after(async () => { await app?.close(); await s?.stop(); });

  test('có cước nhưng gộp vào NCC: chỉ một ô thanh toán', async () => {
    await dien({ code: 'K01' });
    assert.equal(await p.isVisible('#nspayw'), false);
    await p.selectOption('#nship', 'xe');
    assert.equal(await p.isVisible('#nspayw'), true);
    assert.match(await text('#npayl'), /bên bán vải/i);
    assert.equal(await p.inputValue('#npay'), ''); assert.equal(await p.inputValue('#nspay'), '');
  });

  test('trả vận chuyển nhiều hơn cước thì chặn', async () => {
    await p.fill('#nspay', '600000'); await p.click('#nsave');
    await p.waitForFunction(() => /nhiều hơn tiền cước/.test(document.body.innerText));
    assert.equal(await p.evaluate(() => document.querySelector('#ov').classList.contains('on')), false);
  });

  test('trả riêng từng bên, ghi đúng hai khoản', async () => {
    await p.fill('#npay', '4000000');
    await p.click('#nspayf'); assert.equal(await p.inputValue('#nspay'), '500.000');
    await p.click('#nsmeth [data-m="transfer"]');
    await p.click('#nsave'); await p.waitForSelector('#sh [data-sv]');
    const t = await text('#sh');
    assert.match(t, /Trả Xưởng Thử.*4\.000\.000.*Còn nợ.*6\.000\.000/); assert.match(t, /Trả Xe Thử.*500\.000 đ · chuyển khoản/);
    await luu(); await xem();
    assert.deepEqual(await no(), [6000000, 0, -4500000]);
    assert.deepEqual(await pays(), [['ncc', 4000000, 'cash', 0], ['xe', 500000, 'transfer', 1]]);
    const h = await text('#sh');
    assert.match(h, /Đã trả Xưởng Thử.*4\.000\.000/); assert.match(h, /Đã trả Xe Thử.*500\.000/); assert.match(h, /Còn nợ Xưởng Thử.*6\.000\.000/);
  });

  test('hóa đơn chữ và file PDF, Excel ghi riêng từng bên', async () => {
    const r = await p.evaluate(() => { const k = window.__kamy, m = k.MV.find(x => x.type === 'in'); return [k.slipText(m, m.id), JSON.stringify(k.slipSpec(m.id, m))]; });
    for (const t of r) { assert.match(t, /Đã (trả|thanh toán) Xưởng Thử/); assert.match(t, /Đã (trả|thanh toán) Xe Thử/); }
  });

  test('sửa phiếu: điền lại đúng hai ô, lưu lại thì công nợ như cũ', async () => {
    await p.click('#sh [data-edit]'); await p.waitForSelector('#gt-p'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
    await p.waitForSelector('#nedit:not([hidden])');
    assert.deepEqual([await p.inputValue('#npay'), await p.inputValue('#nspay')], ['4.000.000', '500.000']);
    assert.equal(await p.locator('#nsmeth .on').getAttribute('data-m'), 'transfer');
    assert.equal(await p.locator('#nmeth .on').getAttribute('data-m'), 'cash');
    await p.click('#nsave'); await p.waitForSelector('#sh [data-sv]'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); await xem();
    assert.deepEqual(await no(), [6000000, 0, -4500000]);
    await p.click('#shbk'); await closed();
  });

  test('trả NCC nhiều hơn tiền phiếu: cảnh báo; quay lại không ghi gì, vẫn tiếp tục thì trừ nợ cũ', async () => {
    await dien({ code: 'K01', ship: false });
    await p.fill('#npay', '12000000');
    await p.click('#nsave'); await p.waitForFunction(() => document.querySelector('#ov2').classList.contains('on'));
    const t = await text('#sh2');
    assert.match(t, /nhiều hơn.*2\.000\.000/); assert.match(t, /còn 4\.000\.000/);
    await p.locator('#sh2 [data-n]').click();
    assert.deepEqual(await no(), [6000000, 0, -4500000]);
    await p.click('#nsave'); await p.waitForFunction(() => document.querySelector('#ov2').classList.contains('on'));
    await p.locator('#sh2 [data-y]').click(); await p.waitForSelector('#sh [data-sv]');
    await luu(); await xem();
    assert.deepEqual(await no(), [4000000, 0, -16500000]);
    await p.click('#shbk'); await closed();
  });

  test('tạo mã tiếp: hai ô tiền trả để trống, giữ đơn vị vận chuyển', async () => {
    await dien({ code: 'M09' }); await p.selectOption('#nship', 'xe');
    await p.fill('#npay', '1000000'); await p.fill('#nspay', '100000');
    await p.click('#nsave'); await p.waitForSelector('#sh [data-sv]'); await luu();
    await p.click('#sh [data-nyes]'); await closed();
    assert.deepEqual([await p.inputValue('#npay'), await p.inputValue('#nspay'), await p.inputValue('#nship')], ['', '', 'xe']);
    assert.deepEqual(app.errors, []);
  });

  test('hủy phiếu: bỏ cả hai khoản trả, công nợ và quỹ về như chưa nhập', async () => {
    await p.fill('#bc-0', ''); // bỏ phiếu "tạo mã tiếp" đang dở
    await p.evaluate(() => { const k = window.__kamy, m = k.MV.find(x => x.type === 'in' && k.paidShip(x.id) === 500000); k.slipView(m.id); });
    await p.click('#sh [data-cancel]'); await p.fill('#gt-w', 'Nhập sai'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
    await p.waitForFunction(() => !Object.values(window.__kamy.RAW.PY).some(y => y.ship && y.amount === 500000));
    // còn lại: phiếu trả dư 12.000.000 (nợ -2.000.000) và phiếu M09 (nợ vải 9.000.000, cước 400.000)
    assert.deepEqual(await no(), [7000000, 400000, -13100000]);
    assert.deepEqual(app.errors, []);
  });
});
