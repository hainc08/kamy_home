// Màn Tài khoản (CR-004 đợt 1): danh sách → chi tiết từng người, đăng nhập bằng tên tài khoản, ai thấy gì.
import { pickFab } from '../helpers/chon-ma.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, dangNhap, admin, taoTk, ADMIN_PW } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, A, Y } from './seed.mjs';

const ds = async (s, ck) => Object.fromEntries((await api(s.url, '/api/accounts', { cookie: ck })).json.list.map(a => [a.username, a]));
const toast = async (p, re) => { await p.waitForFunction(x => new RegExp(x).test(document.querySelector('#toast').textContent) && document.querySelector('#toast').style.display !== 'none', re.source, { timeout: 5000 }); };

async function shop(fn) {
  const s = await startServer(), apps = [];
  const mo = async (cookie, opts) => { const a = await openApp(s.url, { cookie, ...opts }); apps.push(a); return a; };
  try {
    const ad = await admin(s);
    await seedShop(s, ad);
    const chu = (await taoTk(s, ad, { username: 'chushop', role: 'owner' })).cookie;
    await fn(s, { ad, chu, mo });
  } finally { for (const a of apps) await a.close(); await s.stop(); }
}
const vaoTk = async (p, ten) => {
  await p.click('#nav [data-v="nhanvien"]');
  await p.waitForSelector('#tkb [data-tk]');
  if (ten) { await p.click(`#tkb [data-tk]:has-text("${ten}")`); await p.waitForSelector('#tk-name'); }
};
const luu = async (p, khoi, re) => {
  await p.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await p.click(`#tkb [data-blk="${khoi}"] [data-ok]`);
  await toast(p, re);
  await p.waitForSelector(`#tkb [data-blk="${khoi}"] [data-ok]:not([disabled])`);
};
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('đăng nhập bằng tên tài khoản, sai thì báo, có nút đăng xuất', () => shop(async (s, { mo, chu }) => {
  const { page: p, errors } = await mo(chu);
  await p.context().clearCookies();
  await p.reload();
  assert.equal(await p.locator('input[name="email"], input[name="name"]').count(), 0);
  assert.match(await p.locator('form').innerText(), /Quên mật khẩu thì báo chủ shop/);
  await p.fill('input[name="username"]', 'chushop');
  await p.fill('input[name="password"]', 'sai-roi');
  await p.click('form button:has-text("Đăng nhập")');
  await p.waitForFunction(() => /Sai tài khoản hoặc mật khẩu/.test(document.body.innerText));
  await p.fill('input[name="password"]', '123456');
  await p.click('form button:has-text("Đăng nhập")');
  await p.waitForFunction(() => /chushop · chủ shop/.test(document.querySelector('#who').textContent));
  await p.click('#who');
  await p.click('#sh [data-out]');
  await p.waitForSelector('input[name="username"]');
  assert.equal((await api(s.url, '/api/me', { cookie: (await p.context().cookies()).map(c => c.name + '=' + c.value).join(';') })).status, 401);
  assert.deepEqual(errors.filter(e => !/401|requestfailed/.test(e)), []); // tải lại trang làm đứt kết nối đang mở: bình thường
}));

test('chủ shop tạo tài khoản bán hàng qua màn hình; người đó bán cho khách mới và khách lẻ bằng giá niêm yết', () => shop(async (s, { mo, chu }) => {
  const { page: p, errors } = await mo(chu);
  await p.click('#nav [data-v="nhanvien"]');
  await p.click('#tkb [data-new]');
  assert.deepEqual(await p.locator('#sh #tk-role option').evaluateAll(L => L.map(o => o.value)), ['manager', 'accountant', 'sales', 'stock', 'viewer', 'cutter', 'shipper'], 'chủ shop không tạo được chủ shop');
  await p.selectOption('#sh #tk-role', 'sales');
  await p.fill('#tk-user', 'BanHang1');
  await p.fill('#tk-name', 'Bán Hàng Một');
  await p.fill('#tk-email', 'bh1@x.vn');
  await p.fill('#tk-pw', '12345');
  await p.click('#sh [data-create]');
  await p.waitForFunction(() => /ít nhất 6 ký tự/.test(document.querySelector('#sh [role="alert"]').textContent));
  assert.equal(await p.inputValue('#tk-user'), 'BanHang1', 'báo lỗi trong hộp, không mất chữ đã gõ');
  await p.fill('#tk-pw', '123456');
  await p.click('#sh [data-create]');
  await p.waitForSelector('#tkb [data-tk]:has-text("Bán Hàng Một")');
  assert.match(await p.locator('#tkb [data-tk]:has-text("Bán Hàng Một")').innerText(), /banhang1[\s\S]*Bán hàng/);
  assert.deepEqual(errors.filter(e => !/400/.test(e)), []);

  const nv = await mo((await dangNhap(s, 'banhang1')).cookie), q = nv.page;
  assert.match(await q.locator('#who').innerText(), /Bán Hàng Một · bán hàng/);
  assert.equal(await q.isVisible('#nav [data-v="nhanvien"]'), false, 'nhân viên không thấy mục Tài khoản');
  for (const khach of [Y, '']) {
    await q.evaluate(() => window.__kamy.go('ban'));
    await q.selectOption('#bpart', khach || '@le');
    const ln = () => q.locator('#blines .ln').first();
    await pickFab(ln(), A);
    await ln().locator('select[data-k="color"]').selectOption('Đen');
    await ln().locator('[data-mode="cut"]').click();
    await ln().locator('input[data-k="qty"]').fill('2');
    await ln().locator('input[data-k="qty"]').press('Tab');
    assert.equal(await ln().locator('input[data-k="price"]').inputValue(), '60000', 'khách ' + (khach || 'lẻ'));
    await q.click('#bsave');
    await q.click('#sh [data-sv]');
    await q.waitForFunction(k => window.__kamy.MV.some(m => m.type === 'out' && (m.partner || '') === k && m.total === 120000), khach, { timeout: 5000 });
    await q.waitForSelector('#sh .inv'); // hóa đơn mở sau khi phiếu đã vào bộ nhớ
    await q.evaluate(() => document.querySelector('#sh [data-x]')?.click());
  }
  assert.deepEqual(nv.errors, []);
}));

test('không có giá niêm yết thì nhắc báo chủ shop', () => shop(async (s, { mo, ad }) => {
  const f = (await api(s.url, '/api/set', { cookie: ad, body: { c: 'fabrics', id: A, data: { code: 'A01', name: 'Vải A', unit: 'm', cost: 40000, price: 0, colors: ['Đen'], at: 1 } } }));
  assert.equal(f.status, 200);
  const { page: q } = await mo((await taoTk(s, ad, { username: 'banhang' })).cookie);
  await q.evaluate(() => window.__kamy.go('ban'));
  const ln = () => q.locator('#blines .ln').first();
  await pickFab(ln(), A);
  await ln().locator('select[data-k="color"]').selectOption('Đen');
  await ln().locator('[data-mode="cut"]').click();
  await ln().locator('input[data-k="qty"]').fill('2');
  await q.click('#bsave');
  assert.match(await q.innerText('#bmiss'), /A01 Đen: chưa có giá bán, báo chủ shop đặt giá/);
}));

test('bấm vào một người: thấy đúng quyền đang gán, đổi thông tin, vai, quyền tại chỗ', () => shop(async (s, { mo, chu, ad }) => {
  await taoTk(s, chu, { username: 'banhang', rights: ['b_out', 'r_view'] });
  const { page: p, errors } = await mo(chu);
  await vaoTk(p, 'banhang');
  const tich = () => p.locator('#tkb [data-rk]:checked').evaluateAll(L => L.map(x => x.dataset.rk).sort());
  assert.deepEqual(await tich(), ['b_out', 'r_view']);
  assert.equal(await p.inputValue('#tk-email'), 'banhang@x.vn');
  const dem = (nhom) => p.locator(`#tkb .tkq:has-text("${nhom}") [data-n]`).innerText();
  assert.deepEqual([await dem('Bán vải'), await dem('Khách, công nợ')], ['1/2', '0/3'], 'số quyền đang tích của từng nhóm');
  await p.fill('#tk-name', 'Tên Mới');
  await p.check('#tkb [data-rk="p_pay"]');
  assert.equal(await dem('Khách, công nợ'), '1/3');
  // Máy khác ghi dữ liệu làm app vẽ lại: phần đang điền dở phải còn.
  await api(s.url, '/api/set', { cookie: ad, body: { c: 'partners', id: 'moi', data: { kind: 'customer', name: 'Z', at: 1 } } });
  await p.waitForTimeout(500);
  assert.equal(await p.inputValue('#tk-name'), 'Tên Mới');
  // Lưu từng khối: lưu thông tin không mất, cũng không lưu hộ quyền đang tích dở.
  await luu(p, 'info', /Đã lưu thông tin/);
  let a = (await ds(s, ad)).banhang;
  assert.deepEqual([a.name, Object.keys(a.rights).filter(k => a.rights[k]).sort()], ['Tên Mới', ['b_out', 'r_view']]);
  assert.match(await p.locator('#tkb .tkt').innerText(), /Tên Mới/);
  assert.ok(await p.isChecked('#tkb [data-rk="p_pay"]'), 'quyền đang tích dở còn nguyên');
  await luu(p, 'quyen', /Đã lưu quyền/);
  a = (await ds(s, ad)).banhang;
  assert.deepEqual(Object.keys(a.rights).filter(k => a.rights[k]).sort(), ['b_out', 'p_pay', 'r_view']);
  // Email sai: lỗi hiện trong khối Thông tin.
  await p.fill('#tk-email', 'sai');
  await p.click('#tkb [data-blk="info"] [data-ok]');
  await p.waitForFunction(() => /[Ee]mail/.test(document.querySelector('#tkb [data-blk="info"] [role="alert"]').textContent));
  await p.fill('#tk-email', 'banhang@x.vn');
  await p.selectOption('#tk-role', 'stock');
  assert.deepEqual(await tich(), ['d_view', 'k_edit', 'n_in', 'n_ret'], 'đổi vai về quyền mẫu');
  await p.click('#tkb [data-back]');
  await p.click('#sh2 [data-n]');
  assert.ok(await p.isVisible('#tk-name'), 'đang sửa dở thì hỏi trước khi bỏ');
  await luu(p, 'quyen', /Đã lưu quyền/);
  a = (await ds(s, ad)).banhang;
  assert.deepEqual([a.role, a.rights.k_edit], ['stock', true]);
  await p.click('#tkb [data-back]');
  await p.waitForSelector('#tkb [data-tk]:has-text("Tên Mới")');
  assert.deepEqual(errors.filter(e => !/400/.test(e)), []);
}));

test('đặt lại mật khẩu và khóa từ màn chi tiết; máy đang mở của người đó về màn đăng nhập', () => shop(async (s, { mo, chu }) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  const { page: p } = await mo(chu), { page: q } = await mo(nv.cookie);
  await vaoTk(p, 'banhang');
  await p.fill('#tk-pw', 'mat-khau-2');
  await p.click('#tkb [data-blk="mk"] [data-ok]');
  await p.click('#sh2 [data-y]');
  await toast(p, /Đã đặt lại mật khẩu/);
  await q.waitForSelector('input[name="username"]', { timeout: 10000 });
  await q.fill('input[name="username"]', 'banhang');
  await q.fill('input[name="password"]', 'mat-khau-2');
  await q.click('form button:has-text("Đăng nhập")');
  await q.waitForFunction(() => window.__kamy?.loaded && /bán hàng/.test(document.querySelector('#who').textContent));
  await p.click('#tkb [data-lock]');
  await p.click('#sh2 [data-y]');
  await p.waitForSelector('#tkb [data-unlock]');
  await q.waitForSelector('input[name="username"]', { timeout: 10000 });
  assert.equal((await dangNhap(s, 'banhang', 'mat-khau-2')).status, 401);
  await p.click('#tkb [data-unlock]');
  await p.waitForSelector('#tkb [data-lock]');
  assert.equal((await dangNhap(s, 'banhang', 'mat-khau-2')).status, 200);
}));

test('đổi vai người đang mở app: máy đó tải lại theo vai mới', () => shop(async (s, { mo, ad }) => {
  const nv = await taoTk(s, ad, { username: 'banhang' });
  const { page: q } = await mo(nv.cookie);
  assert.equal(await q.isVisible('#nav [data-v="nhanvien"]'), false);
  await api(s.url, '/api/accounts/' + nv.uid, { cookie: ad, body: { role: 'owner' } });
  await q.waitForFunction(() => /chủ shop/.test(document.querySelector('#who')?.textContent), null, { timeout: 8000 });
  await q.waitForSelector('#nav [data-v="nhanvien"]:not([hidden])');
  await q.waitForTimeout(1500);
  assert.match(await q.locator('#who').innerText(), /chủ shop/, 'không tải lại liên tục');
}));

test('admin thấy mọi tài khoản, tự đổi mật khẩu phải gõ mật khẩu cũ; chủ shop không thấy admin', () => shop(async (s, { mo, ad, chu }) => {
  await taoTk(s, chu, { username: 'banhang' });
  const { page: c } = await mo(chu);
  await vaoTk(c);
  assert.equal(await c.locator('#tkb [data-tk]').count(), 1);
  const { page: p } = await mo(ad);
  await vaoTk(p);
  assert.equal(await p.locator('#tkb [data-tk]').count(), 3);
  await p.click('#tkb [data-tk]:has-text("chushop")');
  assert.equal(await p.locator('#tkb [data-rk]').count(), 0, 'chủ shop có mọi quyền, không có ô tích');
  await p.click('#tkb [data-back]');
  await p.click('#tkb [data-tk]:has-text("admin")');
  assert.equal(await p.locator('#tkb [data-lock], #tkb #tk-role').count(), 0);
  await p.fill('#tk-old', ADMIN_PW);
  await p.fill('#tk-pw', 'mat-khau-moi');
  await p.click('#tkb [data-blk="mk"] [data-ok]');
  await p.click('#sh2 [data-y]');
  await toast(p, /Đã đổi mật khẩu/);
  assert.equal((await dangNhap(s, 'admin', 'mat-khau-moi')).status, 200);
  assert.equal((await api(s.url, '/api/me', { cookie: ad })).status, 200, 'máy đang dùng không bị đăng xuất');
}));

test('chủ shop không thấy đổi mật mã, khôi phục, xóa toàn bộ; admin thấy', () => shop(async (s, { mo, ad, chu }) => {
  for (const [ck, n] of [[chu, 0], [ad, 1]]) {
    const { page: p } = await mo(ck);
    await p.click('#gear');
    await p.waitForSelector('#sh [data-bk]');
    for (const sel of ['#st-pn', '#st-rs', '#sh [data-wipe]']) assert.equal(await p.locator(sel).count(), n, sel);
  }
}));

test('màn Tài khoản không tràn ngang ở điện thoại và máy tính', () => shop(async (s, { mo, chu }) => {
  await taoTk(s, chu, { username: 'a'.repeat(30), name: 'Tên rất dài '.repeat(6), email: 'x'.repeat(60) + '@x.vn' });
  for (const width of [375, 1366]) {
    const { page: p } = await mo(chu, { viewport: { width, height: 800 } });
    assert.ok(await p.isVisible('#who'), 'nút tài khoản của mình luôn thấy');
    await vaoTk(p);
    assert.ok(await tran(p) <= 0, 'danh sách ' + width);
    await p.click('#tkb [data-tk]');
    await p.waitForSelector('#tk-name');
    assert.ok(await tran(p) <= 0, 'chi tiết ' + width);
    if (process.env.KAMY_CHUP) await p.screenshot({ path: `${process.env.KAMY_CHUP}/tk-${width}.png`, fullPage: true });
  }
}));

test('chủ shop nhập file nợ đầu kỳ đè số đã có: hỏi mật mã rồi lưu được; không đổi số cũ thì không hỏi', () => shop(async (s, { mo, ad, chu }) => {
  const LIQH = crypto.createHash('sha256').update('kv:2468').digest('hex');
  for (const [c, id, data] of [['settings', 'shop', { name: 'Shop thử', liqh: LIQH }], ['partners', Y, { kind: 'customer', name: 'Khách Y', phone: '', ob: 1000000, obAt: 1, at: 1 }]])
    assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200);
  const { page: p, errors } = await mo(chu);
  const nap = (amount) => p.evaluate((amount) => {
    const k = window.__kamy; k.obView();
    k.OBD = [{ kind: 'customer', name: 'Khách Y', phone: '', amount, date: '', note: '' }, { kind: 'customer', name: 'Khách Mới ' + amount, phone: '', amount: 5000, date: '', note: '' }];
    k.obDPrev();
  }, amount);
  await nap(2000000);
  await p.click('#ob-ds');
  await p.fill('#gt-p', '2468');
  await p.click('#sh2 [data-y]');
  await toast(p, /Đã ghi nợ đầu kỳ cho 2 người/);
  assert.equal(await p.evaluate((y) => window.__kamy.PA[y].ob, Y), 2000000);
  await p.evaluate(() => { document.querySelector('#toast').style.display = 'none'; });
  await nap(2000000);
  await p.click('#ob-ds');
  await toast(p, /Đã ghi nợ đầu kỳ cho 2 người/);
  assert.equal(await p.locator('#ov2.on').count(), 0);
  assert.deepEqual(errors, []);
}));

test('chủ shop muốn đổi mật khẩu thì được nhắc báo admin, nhân viên thì báo chủ shop', () => shop(async (s, { mo, chu }) => {
  const nv = (await taoTk(s, chu, { username: 'banhang' })).cookie;
  for (const [ck, re] of [[chu, /báo admin đặt lại/], [nv, /báo chủ shop đặt lại/]]) {
    const { page: p } = await mo(ck);
    await p.click('#who');
    assert.match(await p.locator('#sh').innerText(), re);
  }
}));

test('danh sách nhóm theo vai trò, người bị khóa vẫn nằm trong nhóm; nhiều người mới có ô tìm', () => shop(async (s, { mo, ad, chu }) => {
  const nv = await taoTk(s, ad, { username: 'banhang' });
  await taoTk(s, ad, { username: 'thukho', role: 'stock' });
  await api(s.url, '/api/accounts/' + nv.uid, { cookie: ad, body: { locked: true } });
  const { page: p } = await mo(ad);
  await vaoTk(p);
  assert.deepEqual(await p.locator('#tkb .tkh').allInnerTexts(), ['Admin (1)', 'Chủ shop (1)', 'Thủ kho (1)', 'Bán hàng (1)']);
  assert.match(await p.locator('#tkb').innerText(), /4 tài khoản/);
  assert.match(await p.locator('#tkb [data-tk]:has-text("banhang")').innerText(), /Đã khóa/);
  assert.match(await p.locator('#tkb [data-tk]:has-text("admin")').innerText(), /\(bạn\)/);
  assert.equal(await p.locator('#tk-q').count(), 0);
  for (let i = 0; i < 5; i++) await taoTk(s, chu, { username: 'them' + i });
  await p.reload();
  await p.waitForFunction(() => window.__kamy?.loaded);
  await vaoTk(p);
  await p.fill('#tk-q', 'them3');
  assert.equal(await p.locator('#tkb [data-tk]').count(), 1);
}));

test('chi tiết: máy tính hai cột, quyền bên trái; điện thoại một cột, thông tin trước', () => shop(async (s, { mo, chu }) => {
  await taoTk(s, chu, { username: 'banhang' });
  for (const width of [1366, 375]) {
    const { page: p } = await mo(chu, { viewport: { width, height: 800 } });
    await vaoTk(p, 'banhang');
    const B = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#tkb [data-blk]')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.blk, { x: r.x, y: r.y, r: r.right }]; })));
    assert.deepEqual(Object.keys(B), ['info', 'quyen', 'mk', 'khoa']);
    if (width > 900) {
      assert.ok(B.quyen.r < B.info.x && B.info.x === B.mk.x && B.mk.x === B.khoa.x && B.quyen.y === B.info.y, JSON.stringify(B));
      assert.ok(B.info.y < B.mk.y && B.mk.y < B.khoa.y);
    } else assert.ok(B.info.y < B.quyen.y && B.quyen.y < B.mk.y && B.mk.y < B.khoa.y && B.info.x === B.quyen.x, JSON.stringify(B));
    assert.ok(await p.locator('#tkb .tkq label').evaluateAll(L => L.every(l => l.getBoundingClientRect().height >= 44)), 'ô tích đủ to để chạm');
  }
}));

test('màn chi tiết: sửa tên đăng nhập, để trống email nhân viên, xóa tài khoản bằng mật mã', () => shop(async (s, { mo, ad, chu }) => {
  const LIQH = crypto.createHash('sha256').update('kv:2468').digest('hex');
  await api(s.url, '/api/set', { cookie: ad, body: { c: 'settings', id: 'shop', data: { name: 'Shop thử', liqh: LIQH } } });
  await taoTk(s, chu, { username: 'banhang' });
  await taoTk(s, chu, { username: 'thukho', role: 'stock' });
  const { page: p, errors } = await mo(chu);
  await vaoTk(p, 'banhang');
  await p.fill('#tk-user', 'thukho');
  await p.click('#tkb [data-blk="info"] [data-ok]');
  await p.waitForFunction(() => /đã có người dùng/.test(document.querySelector('#tkb [data-blk="info"] [role="alert"]').textContent));
  await p.fill('#tk-user', 'BanHang2');
  await p.fill('#tk-email', '');
  await luu(p, 'info', /Đã lưu thông tin/);
  assert.match(await p.locator('#tkb .tkt').innerText(), /banhang2/);
  assert.equal((await ds(s, ad)).banhang2.email, '');
  await p.click('#tkb [data-del]');
  assert.match(await p.locator('#sh2').innerText(), /banhang2[\s\S]*không khôi phục được/);
  await p.click('#sh2 [data-n]');
  assert.ok((await ds(s, ad)).banhang2, 'bấm Không thì không xóa');
  await p.click('#tkb [data-del]');
  await p.fill('#gt-p', '2468');
  await p.click('#sh2 [data-y]');
  await toast(p, /Đã xóa tài khoản banhang2/);
  await p.waitForSelector('#tkb [data-tk]:has-text("thukho")');
  assert.equal(await p.locator('#tkb [data-tk]').count(), 1);
  assert.equal((await ds(s, ad)).banhang2, undefined);
  assert.deepEqual(errors.filter(e => !/409/.test(e)), []);
}));

test('tạo tài khoản: email bắt buộc hay không đổi theo vai trò', () => shop(async (s, { mo, ad }) => {
  const { page: p } = await mo(ad);
  await vaoTk(p);
  await p.click('#tkb [data-new]');
  const nhan = () => p.locator('#sh label[for="tk-email"]').innerText();
  assert.match(await nhan(), /không bắt buộc/);
  await p.selectOption('#tk-role', 'owner');
  assert.match(await nhan(), /\(bắt buộc/);
  await p.fill('#tk-user', 'chumoi'); await p.fill('#tk-name', 'Chủ Mới'); await p.fill('#tk-pw', '123456');
  await p.click('#sh [data-create]');
  await p.waitForFunction(() => /[Ee]mail/.test(document.querySelector('#sh [role="alert"]').textContent));
  await p.selectOption('#tk-role', 'sales');
  await p.click('#sh [data-create]');
  await toast(p, /Đã tạo chumoi/);
}));

test('lưu email không trả lại tên đăng nhập cũ khi người khác vừa đổi tên', () => shop(async (s, { mo, ad, chu }) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  const { page: p } = await mo(chu);
  await vaoTk(p, 'banhang');
  await p.fill('#tk-email', 'moi@x.vn');
  await api(s.url, '/api/accounts/' + nv.uid, { cookie: ad, body: { username: 'banhang2' } });
  await luu(p, 'info', /Đã lưu thông tin/);
  const m = await ds(s, ad);
  assert.equal(m.banhang, undefined);
  assert.equal(m.banhang2.email, 'moi@x.vn');
}));

test('vai Nhân viên giao: tạo trên màn hình không cần email, màn chi tiết không có ô tích quyền (CR-019)', () => shop(async (s, { mo, chu }) => {
  const { page: p, errors } = await mo(chu);
  await p.click('#nav [data-v="nhanvien"]');
  await p.click('#tkb [data-new]');
  await p.selectOption('#tk-role', 'shipper');
  assert.match(await p.locator('#sh label[for="tk-email"]').innerText(), /không bắt buộc/);
  await p.fill('#tk-user', 'giao1'); await p.fill('#tk-name', 'Giao Một'); await p.fill('#tk-pw', '123456');
  await p.click('#sh [data-create]');
  await toast(p, /Đã tạo giao1/);
  await p.click('#tkb [data-tk]:has-text("Giao Một")');
  await p.waitForSelector('#tk-role');
  assert.equal(await p.locator('#tkb [data-rk]').count(), 0);
  assert.match(await p.locator('#tkb [data-rh]').innerText(), /đơn giao/i);
  await p.selectOption('#tk-role', 'sales');
  assert.ok(await p.locator('#tkb [data-rk]').count() > 10);
  assert.deepEqual(errors, []);
}));
