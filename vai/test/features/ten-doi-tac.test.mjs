// CR-016: đối tác riêng từng nơi, không trùng tên, nối hai tên của cùng một người để xem chéo công nợ. Các ca nối tiếp nhau.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

let s, app, p;
const goi = ops => api(s.url, '/api/batch', { body: { ops, origin: 't' } });
const set = (c, id, data) => api(s.url, '/api/set', { body: { c, id, data } });
const PA = () => p.evaluate(() => window.__kamy.RAW.PA);
const tim = async ten => Object.entries(await PA()).filter(([, x]) => x.name === ten).map(([id]) => id);
const noi = br => p.evaluate(b => window.__kamy.brSet(b), br);
const toast = re => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#toast').textContent), re.source);
const form = async (kind, id) => {
  await p.evaluate(([k, i]) => window.__kamy.partnerForm(k, i || null), [kind, id]);
  await p.waitForFunction(() => document.activeElement?.id === 'pf-n'); // form tự đặt con trỏ sau 50 ms; gõ sớm hơn thì chữ rơi nhầm ô
};
const xem = id => p.evaluate(i => window.__kamy.partnerView(i), id);
const luu = () => p.click('#sh [data-sv]');
const bao = () => p.innerText('#pf-dup');

describe('tên đối tác không trùng, nối người ở hai nơi', () => {
  before(async () => {
    s = await startServer({ env: { KAMY_AUTH: 'none' } });
    await set('settings', 'branches', { list: [{ id: 'cn1', name: 'Chi nhánh thử' }], at: 1 });
    await set('partners', 'lan', { kind: 'customer', name: 'Chị Lan', phone: '0900000001', ob: 2000000, obAt: 1, at: 1 });
    await set('partners', 'hung', { kind: 'customer', name: 'Anh Hùng', at: 1 });
    await set('partners', 'ncc', { kind: 'supplier', name: 'Xưởng Chính', at: 1 });
    await set('partners', 'xe', { kind: 'service', role: 'ship', name: 'Xe Chính', at: 1 });
    await set('partners', 'ncc1', { kind: 'supplier', name: 'Xưởng Nhánh', at: 1, br: 'cn1' });
    await set('partners', 'xe1', { kind: 'service', role: 'ship', name: 'Xe Nhánh', at: 1, br: 'cn1' });
    app = await openApp(s.url); p = app.page; p.setDefaultTimeout(6000);
  });
  after(async () => { await app?.close(); await s?.stop(); });

  test('mọi ô chọn ở Nhập, Bán, Chuyển hàng chỉ có người của nơi đang làm', async () => {
    for (const [br, la] of [['', /Nhánh/], ['cn1', /Xưởng Chính|Xe Chính|Chị Lan|Anh Hùng/]]) {
      await noi(br);
      await p.evaluate(() => window.__kamy.go('nhap'));
      const nhap = await p.$$eval('#v-nhap select', L => L.map(x => x.innerHTML).join());
      await p.evaluate(() => window.__kamy.go('ban')); await p.check('#bx [data-bxon="ship"]'); await p.check('#bx [data-bxon="comm"]');
      const ban = await p.$$eval('#v-ban select', L => L.map(x => x.innerHTML).join());
      await p.click('#bmode [data-bm="tr"]'); const ck = await p.innerHTML('#bx');
      await p.click('#bmode [data-bm="sale"]');
      for (const h of [nhap, ban, ck]) assert.doesNotMatch(h, la);
      assert.match(nhap, br ? /Xưởng Nhánh/ : /Xưởng Chính/); assert.match(ck, br ? /Xe Nhánh/ : /Xe Chính/);
    }
  });

  test('chi nhánh đặt tên trùng: báo dưới ô tên, chỉ nêu tên và nơi; thêm số thì lưu được', async () => {
    await noi('cn1');
    for (const ten of ['chị lan', 'Chị  Lan', 'Chị Lan.']) {
      await form('customer'); await p.fill('#pf-n', ten); await luu();
      const t = await bao();
      assert.match(t, /Tên Chị Lan đã có ở Cửa hàng chính/); assert.match(t, /ví dụ .*2/); assert.doesNotMatch(t, /0900|2\.000\.000/);
      assert.equal(await p.locator('#ov.on').count(), 1, 'hộp vẫn mở');
    }
    assert.deepEqual(await tim('chị lan'), []);
    await p.fill('#pf-n', 'Chị Lan 2'); assert.equal(await p.isVisible('#pf-dup'), false); await luu(); await toast(/Đã lưu Chị Lan 2/);
    assert.equal((await tim('Chị Lan 2')).length, 1);
  });

  test('khác dấu là tên khác; khác loại vẫn là trùng; không đặt được "Khách lẻ"', async () => {
    await noi('');
    await form('customer'); await p.fill('#pf-n', 'Anh Hưng'); await luu(); await toast(/Đã lưu Anh Hưng/);
    await form('supplier'); await p.fill('#pf-n', 'anh hùng'); await luu();
    assert.match(await bao(), /Tên Anh Hùng đã có ở Cửa hàng chính \(Khách hàng\)/);
    assert.equal(await p.locator('#pf-dup [data-lky]').count(), 0, 'khác loại thì không hỏi nối');
    await form('customer'); await p.fill('#pf-n', 'khách lẻ'); await luu(); assert.match(await bao(), /Khách lẻ/);
    assert.deepEqual(await tim('khách lẻ'), []);
  });

  test('sửa người cũ: giữ tên thì lưu được, đổi sang tên đã có thì không', async () => {
    await form('customer', 'hung'); await p.fill('#pf-p', '0900000009'); await luu(); await toast(/Đã lưu Anh Hùng/);
    await form('customer', 'hung'); await p.fill('#pf-n', 'Chị Lan'); await luu(); assert.match(await bao(), /đã có/);
    assert.deepEqual([(await PA()).hung.name, (await PA()).hung.phone], ['Anh Hùng', '0900000009']);
  });

  test('cùng một người ở hai nơi: chọn Đúng rồi ghi thêm chữ, hai tên được nối', async () => {
    await noi('cn1'); await form('customer'); await p.fill('#pf-n', 'Chị Lan');
    assert.match(await bao(), /Đây là cùng một người với Chị Lan ở Cửa hàng chính\?/);
    await p.click('#pf-dup [data-lky]'); await luu(); assert.equal(await p.locator('#ov.on').count(), 1, 'vẫn phải đổi tên');
    await p.fill('#pf-n', 'Chị Lan CN1'); assert.match(await bao(), /Sẽ nối với Chị Lan ở Cửa hàng chính/);
    await luu(); await toast(/Đã lưu Chị Lan CN1/);
    const A = await PA(), [moi] = await tim('Chị Lan CN1');
    assert.ok(A.lan.same); assert.equal(A[moi].same, A.lan.same); assert.equal(A[moi].br, 'cn1'); assert.equal(A.lan.br, undefined);
    assert.equal(A.lan.ob, 2000000);
  });

  test('xem chéo: thấy riêng số nợ và các lần trả của nơi kia, chỉ xem, không cộng', async () => {
    const [moi] = await tim('Chị Lan CN1');
    await set('moves', 'b1', { type: 'out', no: 'B-CN1', partner: moi, total: 1000000, lines: [], at: 5, by: 'A', br: 'cn1' });
    await p.waitForFunction(() => window.__kamy.RAW.MV.length === 1);
    await noi(''); const truoc = await p.evaluate(() => JSON.stringify([window.__kamy.balance('lan'), window.__kamy.realCap(), window.__kamy.fundBal()]));
    await xem('lan'); let t = await p.innerText('#sh');
    assert.match(t, /Chi nhánh thử · Chị Lan CN1/); assert.match(t, /1\.000\.000/); assert.match(t, /B-CN1/); assert.match(t, /2\.000\.000/); assert.doesNotMatch(t, /3\.000\.000/);
    await set('payments', 't1', { partner: moi, dir: 'in', amount: 400000, method: 'cash', at: 6, by: 'A', br: 'cn1' });
    await p.waitForFunction(() => window.__kamy.RAW.PY.length === 1); await xem('lan'); t = await p.innerText('#sh .lkb');
    assert.match(t, /600\.000/); assert.match(t, /400\.000/);
    assert.equal(await p.locator('#sh .lkb').locator('[data-mid],[data-yid],[data-pay],[data-edit],[data-del]').count(), 0);
    assert.equal(await p.evaluate(() => JSON.stringify([window.__kamy.balance('lan'), window.__kamy.realCap(), window.__kamy.fundBal()])), truoc);
    await noi('cn1'); await xem(moi); assert.match(await p.innerText('#sh .lkb'), /Cửa hàng chính · Chị Lan[\s\S]*2\.000\.000/);
  });

  test('bỏ nối, nối lại từ trang của người đó', async () => {
    const [moi] = await tim('Chị Lan CN1'); await xem(moi);
    await p.click('#sh [data-lkdel]'); await p.click('#sh2 [data-y]'); await toast(/Đã bỏ nối/);
    assert.deepEqual([(await PA()).lan.same, (await PA())[moi].same], [undefined, undefined]);
    assert.equal(await p.locator('#sh .lkb').count(), 0);
    await p.click('#sh [data-lkadd]');
    const ds = await p.innerText('#lk-l'); assert.match(ds, /Chị Lan/); assert.doesNotMatch(ds, /Xưởng|Xe |0900|2\.000\.000/);
    await p.click('#lk-l [data-lk="lan"]'); await p.click('#sh2 [data-y]'); await toast(/Đã nối/);
    assert.equal((await PA()).lan.same, (await PA())[moi].same); assert.ok((await PA()).lan.same);
    assert.equal(await p.locator('#sh .lkb').count(), 1);
  });

  test('server: tên trùng bị từ chối cả gói; khôi phục bản có tên trùng thì được', async () => {
    const ten = (id, name, them = {}) => ({ type: 'set', c: 'partners', id, data: { kind: 'customer', name }, ...them });
    const r = await goi([ten('a1', 'Bác Ba'), ten('a2', 'bác ba.')]); assert.deepEqual([r.status, r.json.error], [409, 'dup-name']);
    assert.equal((await goi([ten('a1', 'CHỊ LAN')])).json.error, 'dup-name');
    assert.equal((await goi([ten('a1', 'Khách lẻ')])).json.error, 'dup-name');
    assert.equal((await goi([ten('tr', 'Anh Hùng', { raw: true })])).status, 200);
  });

  test('tên trùng có sẵn: đánh dấu, vẫn thu tiền, nhập nợ; sửa thông tin thì phải đổi tên', async () => {
    await noi(''); await p.waitForFunction(() => !!window.__kamy.PA.tr);
    await p.click('#nav [data-v="khach"]');
    assert.match(await p.innerText('#plist [data-pid="tr"]'), /trùng tên/); assert.match(await p.innerText('#plist [data-pid="hung"]'), /trùng tên/);
    assert.doesNotMatch(await p.innerText('#plist [data-pid="lan"]'), /trùng tên/);
    assert.equal((await set('payments', 't2', { partner: 'tr', dir: 'in', amount: 1000, method: 'cash', at: 7, by: 'A' })).status, 200);
    assert.equal((await set('partners', 'tr', { kind: 'customer', name: 'Anh Hùng', ob: 5000, obAt: 1 })).status, 200);
    await form('customer', 'tr'); await p.fill('#pf-p', '0900000002'); await luu(); assert.match(await bao(), /đã có/);
    await p.fill('#pf-n', 'Anh Hưng'); await luu(); assert.match(await bao(), /đã có/);
    await p.fill('#pf-n', 'Anh Hùng chợ'); await luu(); await toast(/Đã lưu Anh Hùng chợ/);
    assert.doesNotMatch(await p.innerText('#plist [data-pid="hung"]'), /trùng tên/);
  });

  test('nợ đầu kỳ từ file: "Anh Hung" không vào "Anh Hùng"; tên nơi khác, tên lặp thì báo và không ghi gì', async () => {
    const dong = (name, amount, kind = 'customer') => ({ kind, name, phone: '', amount, date: '', note: '' });
    const nap = L => p.evaluate(x => { window.__kamy.obView(); window.__kamy.OBD = x; window.__kamy.obDPrev(); }, L);
    const soNguoi = async () => Object.keys(await PA()).length, truoc = await soNguoi();
    await nap([dong('Cô Bảy', 1000), dong('Chị Lan CN1', 2000), dong('Cô  Bảy.', 3000), dong('Anh Hùng', 9000, 'supplier')]);
    const bang = await p.$$eval('#ob-dp tbody tr', L => L.map(x => x.innerText));
    assert.match(bang[1], /đã có ở Chi nhánh thử/); assert.match(bang[2], /hai dòng/); assert.match(bang[3], /đã có ở Cửa hàng chính/);
    await p.click('#ob-ds'); await toast(/3 dòng trùng tên/); assert.equal(await soNguoi(), truoc);
    await nap([dong('Anh Hung', 7000), dong('chị lan', 2000000)]); await p.click('#ob-ds'); await toast(/Đã ghi nợ đầu kỳ cho 2 người/);
    assert.equal(await soNguoi(), truoc + 1); assert.equal((await PA()).hung.ob, undefined); assert.equal((await PA())[(await tim('Anh Hung'))[0]].ob, 7000);
  });

  test('AI tìm tên: gõ có dấu thì "Hưng" không ra "Hùng"; gõ không dấu mà hai người cùng khớp thì không tự chọn', async () => {
    const tim2 = L => p.evaluate(x => x.map(n => { const id = window.__kamy.findPartner(n, 'customer'); return id && window.__kamy.PA[id].name; }), L);
    assert.deepEqual(await tim2(['anh hưng', 'Hưng', 'Hùng chợ', 'chi lan', 'Lan', 'Chị Lân']), ['Anh Hưng', 'Anh Hưng', 'Anh Hùng chợ', 'Chị Lan', 'Chị Lan', null]);
  });

  test('nợ đầu kỳ gõ tay: tên của nơi khác thì không lưu', async () => {
    await p.evaluate(() => window.__kamy.obQuick('customer')); await p.click('[data-oqadd]'); await p.waitForFunction(() => document.activeElement?.dataset.k === 'name'); // như form(): chờ app đặt con trỏ
    await p.fill('#oq-n [data-k="name"]', 'chị lan cn1'); await p.fill('#oq-n [data-k="amt"]', '5000'); await p.click('[data-oqsv]');
    await toast(/Chị Lan CN1 đã có ở Chi nhánh thử/); assert.deepEqual(await tim('chị lan cn1'), []);
    assert.deepEqual(app.errors.filter(e => !/409/.test(e)), []);
  });
});

test('lệnh nhanh "bán cho khách lẻ": chọn Khách lẻ, không chọn nhầm người tên gần giống', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } }); let app;
  try {
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data } })).status, 200);
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'] });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 1, unit: 'm', at: 1 });
    await put('partners', 'lm', { kind: 'customer', name: 'Le Hoa', at: 1 }); await put('partners', 'kl', { kind: 'customer', name: 'Anh Lê', at: 1 });
    app = await openApp(s.url); const p = app.page;
    await p.evaluate(() => window.__kamy.go('ban'));
    const chon = cau => p.evaluate(c => { const k = window.__kamy; k.applyCmd('out', k.localParse(c, 'out')); k.renderBan(); return document.querySelector('#bpart').value; }, cau);
    for (const c of ['bán cho khách lẻ K01 đen 2 m', 'ban cho khach le K01 den 2 m', 'bán lẻ K01 đen 2 m']) assert.equal(await chon(c), '@le', c);
    assert.equal(await chon('bán cho khách Lê K01 đen 2 m'), 'kl');
    assert.equal(await chon('bán cho Le Hoa K01 đen 2 m'), 'lm');
    assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
});
