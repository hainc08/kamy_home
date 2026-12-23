// CR-009: mỗi mã vải chỉ có một mẫu; nhập thêm vào mã đã có phải bấm xác nhận. Các ca nối tiếp nhau trên một trang.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

let s, app, p;
const set = (c, id, data) => api(s.url, '/api/set', { body: { c, id, data } });
const soMau = () => p.evaluate(() => Object.keys(window.__kamy.F).length);
const thieu = () => p.$$eval('#nmiss button', L => L.map(x => x.textContent));
const moNhap = async () => { await p.evaluate(() => window.__kamy.go('nhap')); await p.waitForSelector('#v-nhap.on'); };
const goMa = async v => { await p.fill('#bc-0', v); await p.locator('#bc-0').press('Tab'); await p.waitForFunction(() => /đã có|Mã mới/.test(document.querySelector('#nblocks').innerText)); };
const dien = async () => {
  await p.click('[data-bu="0|m"]'); await p.click('[data-bcur="0|vnd"]');
  await p.fill('[data-fc="0|0"]', 'Đen'); await p.fill('[data-fp="0|0"]', '30'); await p.locator('[data-fp="0|0"]').press('Tab');
  await p.waitForFunction(() => document.querySelector('#nblocks').innerText.includes('tổng 30 m'));
  await p.fill('#bp-0', '20000'); await p.selectOption('#npart', 'ncc');
};

describe('không trùng mã vải', () => {
  before(async () => {
    s = await startServer({ env: { KAMY_AUTH: 'none' } });
    await set('settings', 'branches', { list: [{ id: 'cn1', name: 'Chi nhánh thử' }], at: 1 });
    await set('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 20000, price: 50000 });
    await set('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'a', n: 1, len: 50, left: 50, cost: 20000, unit: 'm', at: 1 });
    app = await openApp(s.url); p = app.page; p.setDefaultTimeout(6000);
  });
  after(async () => { await app?.close(); await s?.stop(); });

  test('gõ mã đã có: hiện thông tin mã cũ, chưa chọn thì không lưu được', async () => {
    await moNhap(); await goMa('k-01'); await dien();
    const t = await p.innerText('#nblocks .fbdup');
    assert.match(t, /Mã K01 đã có/); assert.match(t, /Kate/); assert.match(t, /50 m/);
    await p.click('#nsave');
    assert.deepEqual(await thieu(), ['Mã K01 đã có: chọn Nhập thêm vào mã này, hoặc đổi mã khác']);
  });

  test('bấm Nhập thêm: hàng cộng vào mã cũ, số mẫu không tăng', async () => {
    await p.click('#nblocks [data-bok="0"]'); assert.equal(await p.locator('#nblocks .fbdup [data-bok]').count(), 0);
    await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .inv');
    assert.equal(await soMau(), 1);
    assert.deepEqual(await p.evaluate(() => [window.__kamy.stockOf('f1').n, window.__kamy.stockOf('f1').q]), [2, 80]);
    await p.click('#shbk'); await p.waitForFunction(() => document.querySelector('#bc-0').value === ''); // form vẽ lại xong sau khi lưu
  });

  test('bấm Đổi mã khác: ô mã trống, gõ tên vải trùng không bị đổi sang mẫu kia', async () => {
    await goMa('K01'); await p.click('#nblocks [data-bno="0"]');
    assert.equal(await p.inputValue('#bc-0'), ''); assert.equal(await p.evaluate(() => document.activeElement.id), 'bc-0');
    await goMa('KATE');
    assert.match(await p.innerText('#nblocks'), /Mã mới/);
    await p.click('#nclear'); await p.click('#sh2 [data-y]');
  });

  test('thêm mẫu ở Kho: mã chỉ khác dấu gạch, khoảng trắng bị chặn, ở chi nhánh cũng vậy', async () => {
    for (const br of ['', 'cn1']) {
      await p.evaluate(b => window.__kamy.brSet(b), br); await p.click('#nav [data-v="kho"]');
      await p.click('#fnew'); await p.fill('#ff-code', 'k 0-1'); await p.click('#sh [data-sv]');
      await p.waitForFunction(() => /đã có rồi/.test(document.querySelector('#toast').textContent));
      assert.equal(await soMau(), 1); await p.click('#sh [data-x]');
      await p.evaluate(() => { document.querySelector('#toast').textContent = ''; });
      if (await p.evaluate(() => document.querySelector('#ov2').classList.contains('on'))) await p.click('#sh2 [data-y]');
    }
    await p.evaluate(() => window.__kamy.brSet(''));
  });

  test('server: mã trùng thì cả gói không ghi; sửa mẫu không đổi mã thì được', async () => {
    const goi = ops => api(s.url, '/api/batch', { body: { ops, origin: 't' } });
    const r = await goi([{ type: 'set', c: 'fabrics', id: 'f2', data: { code: 'k.01', name: 'X' } }, { type: 'set', c: 'rolls', id: 'r9', data: { fab: 'f2', left: 1 } }]);
    assert.deepEqual([r.status, r.json.error], [409, 'dup-code']);
    await p.waitForTimeout(200); assert.equal(await p.evaluate(() => !!window.__kamy.RL.r9), false);
    const hai = await goi([{ type: 'set', c: 'fabrics', id: 'a1', data: { code: 'Z1' } }, { type: 'set', c: 'fabrics', id: 'a2', data: { code: 'z-1' } }]);
    assert.equal(hai.status, 409, 'hai mẫu trùng nhau trong cùng một gói');
    assert.equal((await set('fabrics', 'f1', { code: 'K01', name: 'Kate mới', unit: 'm', colors: ['Đen'], cost: 20000, price: 60000 })).status, 200);
    const kp = ops => goi(ops.map(o => ({ ...o, raw: true })));
    assert.equal((await kp([{ type: 'set', c: 'fabrics', id: 'cu1', data: { code: 'K01', name: 'Trùng sẵn' } }])).status, 200, 'khôi phục sao lưu có mã trùng');
    assert.equal((await set('fabrics', 'cu1', { code: 'K01', name: 'Trùng sẵn, đổi tên' })).status, 200, 'mẫu đang trùng vẫn sửa được thông tin khác');
  });

  test('máy khác vừa tạo mã: phiếu đang nhập không lưu, mã hiện là đã có', async () => {
    await moNhap(); await goMa('M77'); await dien();
    await p.click('#nsave'); await p.waitForSelector('#sh [data-sv]');
    assert.equal((await set('fabrics', 'may2', { code: 'M-77', name: 'Máy hai', unit: 'm', colors: [], cost: 1, price: 1 })).status, 200);
    const truoc = await p.evaluate(() => [window.__kamy.MV.length, Object.keys(window.__kamy.RL).length]);
    await p.click('#sh [data-sv]');
    await p.waitForFunction(() => /mã vải này đã có/.test(document.querySelector('#toast').textContent));
    await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => [window.__kamy.RAW.MV.length, Object.keys(window.__kamy.RAW.RL).length]), truoc);
    await p.click('#sh [data-x]'); await p.click('#nsave');
    assert.deepEqual(await thieu(), ['Mã M-77 đã có: chọn Nhập thêm vào mã này, hoặc đổi mã khác']);
    assert.deepEqual(app.errors.filter(e => !/409/.test(e)), []);
    await p.click('#nclear'); await p.click('#sh2 [data-y]');
  });

  test('AI điền nhanh: mã đã có thì phải xác nhận, mã mới trùng tên vải khác vẫn là mã mới', async () => {
    await p.evaluate(() => window.__kamy.applyIn({ fabrics: [{ code: 'm 77', colors: [{ color: 'Đen', rolls: [10] }] }, { code: 'K55', name: 'Máy hai', colors: [{ color: 'Đỏ', rolls: [5] }] }] }, ''));
    await p.waitForSelector('#nblocks .fbdup');
    assert.deepEqual(await p.$$eval('#nblocks .fbdup b', L => L.map(x => x.textContent)), ['Mã M-77 đã có']);
    assert.equal(await p.inputValue('#bc-1'), 'K55');
    await p.click('#nclear'); await p.click('#sh2 [data-y]');
  });

  test('nhập tồn đầu kỳ: mã chỉ khác cách gõ thì vào mã cũ, hai dòng cùng mã mới chỉ tạo một mẫu', async () => {
    const truoc = await soMau(), dong = (code, n) => ({ code, name: '', unit: 'm', color: 'Đen', lens: [n], bulk: 0, cost: 1000, price: 0 });
    await p.evaluate(L => { window.__kamy.obView(); window.__kamy.OBS = L; window.__kamy.obSPrev(); }, [dong('M.77', 20), dong('N1', 5), dong('n-1', 7)]);
    await p.click('#ob-ss'); await p.waitForFunction(() => /Đã nhập 3 cây/.test(document.querySelector('#toast').textContent));
    assert.equal(await soMau(), truoc + 1);
    assert.equal(await p.evaluate(() => window.__kamy.stockOf('may2').q), 20);
    assert.deepEqual(app.errors.filter(e => !/409/.test(e)), []);
  });
});
