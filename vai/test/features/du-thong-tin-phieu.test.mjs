// CR-008: phiếu phải đủ tên, giá mới cho xác nhận; báo một lần đủ mọi điểm thiếu. Các ca nối tiếp nhau trên một trang.
import { pickFab } from '../helpers/chon-ma.mjs';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
let s, app, p;
const mo = async v => { await p.evaluate((v) => window.__kamy.go(v), v); await p.waitForSelector(`#v-${v}.on`); };
const thieu = box => p.$$eval(`${box} button`, L => L.map(x => x.textContent));
const dem = () => p.evaluate(() => ['MV', 'PY', 'EX'].map(k => Object.keys(window.__kamy.RAW[k]).length));
const moHop = () => p.evaluate(() => document.querySelector('#ov').classList.contains('on'));
const dong = async () => { await p.click('#shbk'); await p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on')); };
const cat = async (qty, gia = '150000') => {
  await pickFab(p.locator('#blines .ln').first(), 'f1');
  if (!await p.locator('#blines [data-mode="cut"]').count()) await p.selectOption('#blines [data-k="color"]', 'Đen');
  await p.click('#blines [data-mode="cut"]'); await p.fill('#blines [data-k="qty"]', qty);
  if (gia != null) await p.fill('#blines [data-k="price"]', gia);
};

describe('phiếu phải đủ thông tin', () => {
  before(async () => {
    s = await startServer({ env: { KAMY_AUTH: 'none' } });
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'branches', { list: [{ id: 'cn1', name: 'Chi nhánh thử', addr: '', phone: '' }], at: 1 });
    await put('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 });
    await put('partners', 'xe', { kind: 'service', role: 'ship', name: 'Xe Thử', at: 1 });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 100000, price: 0 });
    await put('moves', 'cu', { type: 'in', no: 'N-CU', partner: '', at: 1000, total: 10000000, lines: [{ fab: 'f1', color: 'Đen', lot: 'cũ', lens: [100], qty: 100, price: 100000, cost: 100000, rolls: ['r1'] }], buy: [{ code: 'K01', cur: 'vnd', vnd: 10000000, k: 1 }] });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'cũ', n: 1, len: 100, left: 100, cost: 100000, unit: 'm', src: 'cu', at: 1000 });
    app = await openApp(s.url); p = app.page; p.setDefaultTimeout(6000);
  });
  after(async () => { await app?.close(); await s?.stop(); });

  test('nhập thiếu NCC, giá, đơn vị vận chuyển: hiện đủ ba dòng, viền đỏ, không ghi gì', async () => {
    const t0 = await dem();
    await mo('nhap');
    await p.fill('#bc-0', 'M01'); await p.locator('#bc-0').press('Tab');
    await p.waitForFunction(() => document.querySelector('#nblocks').innerText.includes('Mã mới'));
    await p.click('[data-bu="0|m"]'); await p.click('[data-bcur="0|vnd"]');
    await p.fill('[data-fc="0|0"]', 'Đỏ'); await p.fill('[data-fp="0|0"]', '50'); await p.locator('[data-fp="0|0"]').press('Tab');
    await p.waitForFunction(() => document.querySelector('#nblocks').innerText.includes('tổng 50 m'));
    await p.fill('[data-ship="0"]', '500000');
    await p.click('#nsave');
    assert.deepEqual(await thieu('#nmiss'), ['Mã M01: chưa có giá', 'Chưa chọn nhà cung cấp', 'Cước 500.000 đ: chưa chọn đơn vị vận chuyển']);
    assert.equal(await moHop(), false); assert.deepEqual(await dem(), t0);
    assert.equal(await p.locator('#v-nhap .miss').count(), 3);
    await p.locator('#nmiss button').first().click();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'bp-0');
  });

  test('điền dần thì dòng thiếu mất dần; đủ rồi lưu được, để trống tiền trả là ghi nợ', async () => {
    await p.fill('#bp-0', '20000');
    assert.equal((await thieu('#nmiss')).length, 2);
    await p.selectOption('#npart', 'ncc');
    assert.equal(await p.isVisible('#nmiss'), false);
    await p.selectOption('#nship', 'xe');
    const [, py] = await dem();
    await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh [data-nno]'); await p.click('#sh [data-nno]');
    assert.equal((await dem())[1], py);
    assert.deepEqual(await p.evaluate(() => [window.__kamy.balance('ncc'), window.__kamy.balance('xe')]), [1000000, 500000]);
  });

  test('bán: chưa chọn khách, thiếu giá, phí chỉ có tiền hoặc chỉ có tên', async () => {
    await mo('ban'); await cat('10', '');
    await p.check('#bx [data-bxon="ship"]'); await p.fill('#bx [data-bxa="ship"]', '50000');
    assert.equal(await p.locator('#bx [data-bxpd="ship|0"]').getAttribute('class'), 'on', 'mặc định ghi nợ');
    await p.check('#bx [data-bxon="comm"]'); await p.selectOption('#bx [data-bxp="comm"]', 'xe');
    await p.click('#bsave');
    assert.deepEqual(await thieu('#bmiss'), ['Chưa chọn khách hàng (khách không ghi tên thì chọn Khách lẻ)', 'K01 Đen: chưa có giá bán', 'Phí vận chuyển 50.000 đ: chưa chọn đơn vị vận chuyển', 'Hoa hồng của Xe Thử: chưa có số tiền']);
    assert.equal(await moHop(), false);
  });

  test('phí trống cả tên và tiền: cho qua. Khách lẻ phải tự chọn và trả đủ', async () => {
    await p.fill('#blines [data-k="price"]', '150000'); await p.fill('#bx [data-bxa="ship"]', ''); await p.selectOption('#bx [data-bxp="comm"]', '');
    assert.equal((await thieu('#bmiss')).length, 1);
    await p.selectOption('#bpart', '@le'); assert.equal(await p.isVisible('#bmiss'), false);
    const t0 = await dem();
    await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]');
    assert.equal(await p.inputValue('#bp-pay'), '1.500.000');
    await p.fill('#bp-pay', '1000000'); await p.click('#sh [data-sv]');
    await p.waitForFunction(() => /Khách lẻ phải trả đủ/.test(document.body.innerText));
    assert.deepEqual(await dem(), t0);
    await p.fill('#bp-pay', '1500000'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .inv');
    assert.deepEqual(await dem(), [t0[0] + 1, t0[1] + 1, t0[2]]);
    await dong();
    await p.waitForFunction(() => document.querySelector('#bpart').value !== '@le'); // màn bán vẽ lại sau một nhịp
    assert.equal(await p.inputValue('#bpart'), '', 'phiếu sau không chọn sẵn Khách lẻ');
  });

  test('chuyển hàng: giá 0 vẫn lưu được; chi phí thiếu tên hoặc thiếu tiền thì chặn', async () => {
    await p.click('#bmode [data-bm="tr"]'); await cat('5', null);
    assert.match(await p.locator('#bx [data-trm="debt"]').getAttribute('class'), /on/);
    await p.fill('#bx [data-trs]', '30000'); await p.click('#bsave');
    assert.deepEqual(await thieu('#bmiss'), ['Chi phí vận chuyển 30.000 đ: chưa chọn đơn vị vận chuyển']);
    await p.fill('#bx [data-trs]', ''); await p.selectOption('#bx [data-trp]', 'xe');
    await p.click('#bsave');
    assert.deepEqual(await thieu('#bmiss'), ['Vận chuyển của Xe Thử: chưa có số tiền']);
    await p.selectOption('#bx [data-trp]', '');
    const t0 = await dem();
    await p.click('#bsave'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .inv'); await dong();
    assert.deepEqual(await dem(), [t0[0] + 1, t0[1], t0[2]]);
  });

  test('phiếu nhập cũ không ghi NCC: xem được, sửa thì phải bổ sung tên', async () => {
    // cây của phiếu cũ đã bán nên lập một phiếu cũ khác còn nguyên cây
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await put('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'cũ', n: 1, len: 20, left: 20, cost: 100000, unit: 'm', src: 'cu2', at: 2000 });
    await put('moves', 'cu2', { type: 'in', no: 'N-CU2', partner: '', at: 2000, total: 2000000, lines: [{ fab: 'f1', color: 'Đen', lot: 'cũ', lens: [20], qty: 20, price: 100000, cost: 100000, rolls: ['r2'] }], buy: [{ code: 'K01', cur: 'vnd', vnd: 2000000, k: 1 }] });
    await p.waitForFunction(() => window.__kamy.MV.some(m => m.id === 'cu2') && window.__kamy.RL.r2);
    await p.evaluate(() => window.__kamy.slipView('cu2')); await p.waitForSelector('#sh .inv');
    await p.click('#sh [data-edit]'); await p.waitForSelector('#gt-p'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
    await p.waitForSelector('#nedit:not([hidden])');
    await p.click('#nsave');
    assert.deepEqual(await thieu('#nmiss'), ['Chưa chọn nhà cung cấp']);
    await p.selectOption('#npart', 'ncc'); await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .inv'); await dong();
    assert.deepEqual(app.errors, []);
  });
});
