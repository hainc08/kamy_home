// CR-045: ô trò chuyện chỉ đường. Gõ tên là ra nút mở đúng chỗ, theo quyền từng người, không cần AI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, seedSale, X, A, CN } from './seed.mjs';

const T0 = Date.UTC(2026, 11, 1, 3);
async function shop() {
  const s = await startServer();
  const chu = await admin(s);
  await seedShop(s, chu);
  const set = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: chu, body: { c, id, data } })).status, 200);
  await seedSale(s, { partner: X, price: 60000, at: T0 }, chu);
  await set('partners', 'khLan', { kind: 'customer', name: 'Chị Lan', phone: '0900000103', addr: '', note: '', ob: 1250000, obAt: T0, at: T0 });
  await set('partners', 'khCN', { kind: 'customer', name: 'Anh Tuấn', phone: '', addr: '', note: '', ob: 300000, obAt: T0, at: T0, br: CN });
  await set('partners', 'nccP', { kind: 'supplier', name: 'NCC Phương', phone: '', addr: '', note: '', at: T0 });
  return { s, chu, set };
}
const ask = async (page, t) => {
  if (!await page.locator('#mci').isVisible()) await page.click('#mus');
  await page.fill('#mci', t);
  await page.press('#mci', 'Enter');
  await page.waitForFunction(q => { const m = [...document.querySelectorAll('#mchat .msg')]; return m.length > 1 && m.at(-2).querySelector('.pv')?.textContent === q; }, t);
  const last = page.locator('#mchat .msg').last();
  return { last, txt: await last.locator('.pv').innerText(), btn: await last.locator('.tdgo').allInnerTexts(), nut: h => last.locator('.tdgo', { hasText: h }).first() };
};

test('chủ shop: khách, vải, phiếu, tên việc đều ra nút mở đúng chỗ, không cần AI', async () => {
  const { s, chu } = await shop();
  const app = await openApp(s.url, { cookie: chu }); const { page } = app;
  try {
    let r = await ask(page, 'xem công nợ khách Lan');
    assert.match(r.btn[0], /Chị Lan[\s\S]*1\.250\.000/, 'nút có số nợ');
    await r.nut('Chị Lan').click();
    await page.waitForFunction(() => /Chị Lan/.test(document.querySelector('#sh h2')?.textContent || ''));
    await page.evaluate(() => window.__kamy.go('kho'));

    r = await ask(page, 'a01');
    await r.nut('A01').click();
    await page.waitForFunction(() => /A01/.test(document.querySelector('#sh')?.textContent || '') && !document.querySelector('#mchat'));
    await page.evaluate(() => window.__kamy.go('kho'));

    r = await ask(page, 'chốt sổ');
    await r.nut('Chốt sổ').click();
    await page.waitForFunction(() => /Chốt sổ/.test(document.querySelector('#sh h2')?.textContent || ''));
    await page.evaluate(() => window.__kamy.go('kho'));

    r = await ask(page, 'phieu cua khach x');
    assert.ok(r.btn.some(b => /B-TEST-/.test(b)), 'có phiếu của khách: ' + r.btn);
    r = await ask(page, 'Phượng hoàng zzz');
    assert.equal(r.btn.length, 0); assert.match(r.txt, /Không tìm thấy/);
    r = await ask(page, 'doanh thu');
    await r.nut('Báo cáo').click();
    await page.waitForFunction(() => document.querySelector('#v-baocao').classList.contains('on') && !document.querySelector('#ov').classList.contains('on'));
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

test('mục ở chi nhánh: bấm thì chuyển nơi rồi mở; tin cũ không lưu số nợ', async () => {
  const { s, chu } = await shop();
  const app = await openApp(s.url, { cookie: chu }); const { page } = app;
  try {
    const r = await ask(page, 'tuấn');
    assert.match(r.btn[0], /Anh Tuấn[\s\S]*Chi nhánh test/);
    const luu = await page.evaluate(() => localStorage.getItem('kv_mchat'));
    assert.doesNotMatch(luu, /300\.?000/);
    await r.nut('Anh Tuấn').click();
    await page.waitForFunction(() => /Anh Tuấn/.test(document.querySelector('#sh h2')?.textContent || ''));
    assert.match(await page.textContent('#brsw'), /Chi nhánh test/);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

test('nhân viên: chủ tìm ra tài khoản; người bán chỉ thấy phần mình được cấp', async () => {
  const { s, chu } = await shop();
  const { cookie: nv } = await taoTk(s, chu, { username: 'nhanvien', rights: ['b_out'] });
  let app = await openApp(s.url, { cookie: chu });
  try {
    const r = await ask(app.page, 'nhân viên nhanvien');
    await r.nut('nhanvien').click();
    await app.page.waitForFunction(() => document.querySelector('#v-nhanvien').classList.contains('on') && document.querySelector('#tkb .tkt h2'));
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); }
  app = await openApp(s.url, { cookie: nv });
  try {
    let r = await ask(app.page, 'báo cáo');
    assert.equal(r.btn.length, 0); assert.match(r.txt, /chưa được cấp quyền/);
    r = await ask(app.page, 'công nợ Lan');
    assert.ok(!r.btn.some(b => /Chị Lan/.test(b))); assert.match(r.txt, /chưa được cấp quyền/);
    r = await ask(app.page, 'a01');
    assert.match(r.btn[0], /A01/);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

for (const role of ['shipper', 'cutter', 'viewer']) test(role + ': có ô trò chuyện, chỉ ra việc của mình', async () => {
  const { s, chu } = await shop();
  const { cookie } = await taoTk(s, chu, { username: 'nguoi1', role });
  const app = await openApp(s.url, { cookie, viewport: { width: 390, height: 844 } });
  try {
    await app.page.waitForSelector('#mus', { state: 'visible' });
    let r = await ask(app.page, 'công nợ Lan');
    assert.equal(r.btn.length, 0);
    r = await ask(app.page, role === 'viewer' ? 'a01' : 'việc của tôi');
    assert.equal(r.btn.length, 1);
    await r.nut(role === 'viewer' ? 'A01' : 'Việc của tôi').click();
    await app.page.waitForFunction(() => !document.querySelector('#mchat'));
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

test('tên trùng chữ thường dùng, gõ không dấu, tên việc trùng tên người; mọi nút việc mở không lỗi', async () => {
  const { s, chu, set } = await shop();
  for (const [i, n] of ['Anh Minh', 'Chị Hiền', 'Chị Hằng', 'Anh Bảo', 'Cô Như', 'Anh Lượng', 'Chị Lan Anh', 'Xưởng Minh Phát'].entries()) await set('partners', 'k' + i, { kind: i === 7 ? 'supplier' : 'customer', name: n, phone: '', addr: '', note: '', at: T0 });
  await set('fabrics', 'fLanh', { code: 'LANH01', name: 'Lanh tơ', comp: '', width: '', unit: 'm', cost: 1, price: 2, colors: [], min: 0, note: '', imgs: [], at: T0 });
  await set('settings', 'costs', { items: [], staff: { _: { days: 30, list: [{ name: 'Thợ Sáu', sal: 5000000 }] } } });
  const app = await openApp(s.url, { cookie: chu }); const { page } = app;
  try {
    const tim = (t) => page.evaluate((q) => window.__kamy.tdFind(q).go.map((g) => g.k === 'pa' ? window.__kamy.RAW.PA[g.id].name : g.k === 'f' ? '#' + g.id : g.k + ':' + g.id), t);
    for (const [q, dau, khong] of [
      ['công nợ Minh', 'Anh Minh', 'Chị Lan'], ['cong no hien', 'Chị Hiền'], ['xem khách Hằng', 'Chị Hằng'], ['nợ của Bảo', 'Anh Bảo'], ['cô Như còn nợ bao nhiêu', 'Cô Như'], ['Lượng', 'Anh Lượng'],
      ['cho mình xem công nợ khách Lan', 'Chị Lan', 'Anh Minh'], ['hiện báo cáo', '#bc', 'Chị Hiền'], ['ncc minh phát', 'Xưởng Minh Phát'], ['bán hàng', '#ban', 'Chị Hằng'], ['lanh01', 'fab:fLanh', 'Chị Lan'],
      ['nợ nhà cung cấp', '#noncc'], ['nhân viên', '#nv'], ['trả tiền', '#thu'], ['chi nhánh test', 'br:cnTest'], ['0900000103', 'Chị Lan'], ['đơn đặt hàng', '#dat'], ['tồn kho', '#kho'],
    ]) { const r = await tim(q); assert.equal(r[0], dau, q + ' → ' + r); if (khong) assert.ok(!r.includes(khong), q + ' không ra ' + khong + ': ' + r); }
    assert.ok((await tim('lương Sáu')).some((x) => x.startsWith('sal:')), 'người trong bảng lương');

    for (const q of ['sổ công nợ khách', 'nợ ncc', 'nhắc nợ', 'bán vải', 'giữ hàng', 'nhập vải', 'đơn đặt', 'khách trả lại', 'trả vải lỗi', 'xem kho', 'thêm mẫu', 'kiểm kê', 'quét tem', 'thu chi', 'tồn quỹ', 'chi phí', 'bảng lương', 'khách hàng', 'nhà cung cấp', 'danh sách phiếu', 'báo cáo', 'chốt sổ', 'bàn giao', 'phân quyền', 'chi nhánh', 'cài đặt', 'nhật ký', 'đầu kỳ', 'hướng dẫn']) {
      await page.evaluate(() => { document.querySelector('#ov2').classList.remove('on'); window.__kamy.go('kho'); });
      const r = await ask(page, q); assert.ok(r.btn.length, q);
      await r.last.locator('.tdgo').first().click();
      await page.waitForFunction(() => !document.querySelector('#mchat'));
      const mo = await page.evaluate(() => document.querySelector('#ov').classList.contains('on') || document.querySelector('#ov2').classList.contains('on') || !document.querySelector('#v-kho').classList.contains('on'));
      assert.ok(mo || q === 'xem kho', q + ': bấm xong không mở gì');
    }
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

test('đang bán dở mà bấm mục ở nơi khác: hỏi trước, không bỏ phiếu; đổi nơi thì ngày bán về hôm nay', async () => {
  const { s, chu } = await shop();
  const app = await openApp(s.url, { cookie: chu }); const { page } = app;
  try {
    await page.evaluate((A) => { const k = window.__kamy; k.go('ban'); k.SL = [{ ...k.SL[0], fab: A, color: 'Đen', qty: '5' }]; k.renderBan(); }, A);
    await page.fill('#bdate', '2026-12-01'); await page.dispatchEvent('#bdate', 'change');
    let r = await ask(page, 'tuấn'); await r.nut('Anh Tuấn').click();
    await page.waitForSelector('#sh2 [data-n]'); await page.click('#sh2 [data-n]');
    assert.equal(await page.evaluate(() => window.__kamy.SL[0].qty), '5'); assert.equal(await page.evaluate(() => window.__kamy.BR), '');
    r = await ask(page, 'tuấn'); await r.nut('Anh Tuấn').click(); await page.click('#sh2 [data-y]');
    await page.waitForFunction(() => /Anh Tuấn/.test(document.querySelector('#sh h2')?.textContent || ''));
    await page.evaluate(() => window.__kamy.go('ban')); assert.notEqual(await page.inputValue('#bdate'), '2026-12-01');
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});
