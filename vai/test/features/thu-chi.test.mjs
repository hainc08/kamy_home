// CR-018: màn Thu chi, thu khác, chi đầu tư, ghi nhiều khoản, quyền, trang chủ (docs/01 mục 4.1, 4.12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { FIXTURE_DIR } from '../fixtures/shop-basic/index.mjs';

const PIN = '2468', liqh = crypto.createHash('sha256').update('kv:' + PIN).digest('hex');
const phut = n => Date.now() - n * 6e4; // vài phút trước, để luôn nằm trong hôm nay
const sach = s => s.replace(/\s+/g, ' ').trim();
const so = s => +String(s).replace(/[^\d−-]/g, '').replace('−', '-');

/** Shop nhỏ: khách trả 1.000.000 (mặt, theo phiếu B1), trả NCC 300.000 (CK), trả xe 50.000, tiền điện 100.000, bổ sung quỹ 500.000. */
const duLieu = {
  fabrics: { f1: { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000 } },
  partners: { kh: { kind: 'customer', name: 'Khách Thử', at: 1 }, ncc: { kind: 'supplier', name: 'Xưởng Thử', at: 1, ob: 900000 }, xe: { kind: 'service', role: 'ship', name: 'Xe Thử', at: 1, ob: 50000 } },
  moves: { b1: { type: 'out', no: 'B1', partner: 'kh', sub: 1200000, disc: 0, total: 1200000, cost: 800000, at: phut(5), by: 'Demo', lines: [{ fab: 'f1', color: 'Đen', qty: 20, price: 60000, amt: 1200000, cost: 800000, cuts: [] }] } },
  payments: {
    p1: { partner: 'kh', move: 'b1', dir: 'in', amount: 1000000, method: 'cash', at: phut(5), by: 'Demo' },
    p2: { partner: 'ncc', dir: 'out', amount: 300000, method: 'transfer', note: 'đợt một', at: phut(4), by: 'Demo' },
    p3: { partner: 'xe', dir: 'out', amount: 50000, method: 'cash', at: phut(3), by: 'Demo' },
  },
  expenses: { e1: { cat: 'util', amount: 100000, method: 'cash', note: 'Tiền điện', partner: '', at: phut(2), by: 'Demo' } },
  funds: { q1: { acc: 'cash', kind: 'add', amount: 500000, note: 'Góp thêm', at: phut(1), by: 'Demo' } },
};

async function shop(run, { rights, extra = {} } = {}) {
  const s = await startServer(rights ? {} : { env: { KAMY_AUTH: 'none' } });
  let app;
  try {
    const chu = rights ? await admin(s) : undefined;
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: chu, body: { c, id, data } })).status, 200);
    await put('settings', 'shop', { name: 'Shop thử', liqh });
    for (const c of Object.keys({ ...extra, ...duLieu })) for (const [id, d] of Object.entries({ ...duLieu[c], ...extra[c] })) await put(c, id, d);
    const cookie = rights ? (await taoTk(s, chu, { username: 'nhanvien', rights })).cookie : undefined;
    app = await openApp(s.url, { cookie });
    const p = app.page, goi = [];
    p.on('request', r => { if (/\/api\/(set|batch)$/.test(r.url())) goi.push(JSON.parse(r.postData())); });
    const mo = async () => { await p.click('#nav [data-v="thuchi"]'); await p.waitForSelector('#v-thuchi.on'); };
    const dong = () => p.locator('#tclist .pr').allInnerTexts().then(L => L.map(sach));
    const kp = () => p.locator('#tckp').innerText().then(sach);
    const pin = async () => { await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };
    const het = () => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
    const quy = () => p.evaluate(() => { const f = window.__kamy.fundBal(); return [f.cash, f.bank]; });
    await run({ s, p, put, goi, mo, dong, kp, pin, het, quy });
    assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
}

test('bộ mẫu shop-basic: tổng thu trừ tổng chi của mọi thời gian bằng tồn quỹ', async () => {
  const s = await startServer({ seedDir: FIXTURE_DIR, env: { KAMY_AUTH: 'none' } });
  const app = await openApp(s.url);
  try {
    const [ds, quy, n, m] = await app.page.evaluate(() => { const k = window.__kamy, L = k.tcLines(0, Infinity), f = k.fundBal(); return [L.filter(x => x.on).reduce((a, x) => a + x.v, 0), f.cash + f.bank, L.length, L.filter(x => !x.kind).length]; });
    assert.ok(n > 5); assert.equal(m, 0); assert.equal(Math.round(ds), quy);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});

test('danh sách, tổng và các bộ lọc', () => shop(async ({ p, mo, dong, kp }) => {
  await mo();
  assert.match(await kp(), /1\.500\.000 đ tiền vào.*450\.000 đ tiền ra.*1\.350\.000 đ.*tiền mặt.*300\.000 đ.*tài khoản/i);
  assert.equal((await dong()).length, 5);
  const loc = async k => { await p.selectOption('#tck', k); return dong(); };
  for (const [k, re] of [['cin', /Khách Thử.*B1/], ['sout', /Xưởng Thử/], ['svc', /Xe Thử/], ['exp', /Tiền điện/], ['fund', /Góp thêm/]]) { const L = await loc(k); assert.equal(L.length, 1, k); assert.match(L[0], re); }
  assert.deepEqual(await loc('inc'), []);
  await loc('');
  await p.click('#tca [data-a="bank"]'); assert.match((await dong()).join('|'), /^[^|]*Xưởng Thử[^|]*$/);
  await p.click('#tca [data-a=""]');
  await p.fill('#tcq', 'dien'); assert.match((await dong()).join('|'), /^[^|]*Tiền điện[^|]*$/);
  assert.match(await kp(), /0 đ tiền vào.*100\.000 đ tiền ra/); // tổng theo bộ lọc
}));

test('bấm dòng mở đúng phiếu, khoản gốc; đóng lại vẫn ở Thu chi', () => shop(async ({ p, mo, het }) => {
  await mo();
  const bam = async (t, re) => { await p.locator('#tclist .pr', { hasText: t }).click(); await p.waitForSelector('#ov.on'); assert.match(sach(await p.innerText('#sh')), re); await p.click('#sh [data-x]'); await het(); assert.equal(await p.isVisible('#v-thuchi'), true); };
  await bam('Khách Thử', /B1/);
  await bam('Xưởng Thử', /Khoản chi.*300\.000/);
  await p.locator('#tclist .pr', { hasText: 'Tiền điện' }).click();
  assert.equal(await p.inputValue('#ex-n'), 'Tiền điện');
}));

test('thu khác: lưu số âm, cộng quỹ; sửa và xóa cần mật mã', () => shop(async ({ p, mo, dong, pin, het, quy }) => {
  await mo();
  await p.click('#tcb [data-tc="inc"]');
  assert.equal(await p.isVisible('#ex-c'), false); // không chọn loại chi phí
  assert.equal(await p.isVisible('#ex-p'), false);
  await p.fill('#ex-a', '-50.000'); await p.click('#sh [data-sv]'); await p.waitForTimeout(150); // không nhận số âm, kẻo thành khoản chi
  assert.equal(await p.isVisible('#ex-a'), true); assert.equal(await p.evaluate(() => window.__kamy.EX.length), 1);
  await p.fill('#ex-a', '50.000'); await p.fill('#ex-n', 'Bán vải vụn');
  await p.click('#sh [data-sv]'); await het();
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 1400000);
  const e = await p.evaluate(() => { const { id, by, at, br, ...e } = window.__kamy.EX.find(x => x.cat === 'inc'); return e; });
  assert.deepEqual([e.amount, e.partner, e.note, e.method], [-50000, '', 'Bán vải vụn', 'cash']);
  await p.waitForFunction(() => /vải vụn/.test(document.querySelector('#tclist').textContent));
  assert.match((await dong())[0], /Thu khác.*Bán vải vụn.*\+ ?50\.000/);
  await p.locator('#tclist .pr', { hasText: 'Bán vải vụn' }).click();
  assert.equal(await p.inputValue('#ex-a'), '50.000');
  await p.fill('#ex-a', '80.000'); await p.click('#sh [data-sv]'); await pin(); await het();
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 1430000);
  await p.locator('#tclist .pr', { hasText: 'Bán vải vụn' }).click();
  await p.click('#sh [data-del]'); await pin(); await het();
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 1350000);
  assert.deepEqual(await quy(), [1350000, -300000]);
}));

test('chi đầu tư ghi ở hộp chi phí: trừ quỹ, báo cáo có dòng riêng, chi phí không đổi', () => shop(async ({ p, mo, het }) => {
  await mo();
  await p.click('#tcb [data-tc="ex"]');
  assert.equal(await p.locator('#ex-c [data-c="inc"]').count(), 0);
  await p.click('#ex-c [data-c="inv"]'); await p.fill('#ex-a', '700.000'); await p.fill('#ex-n', 'Kệ để vải');
  await p.dblclick('#sh [data-sv]'); await het();
  await p.waitForFunction(() => window.__kamy.fundBal().cash === 650000);
  assert.equal(await p.evaluate(() => window.__kamy.EX.filter(x => x.cat === 'inv').length), 1); // bấm hai lần không ghi đôi
  await p.click('#tcb [data-tc="inc"]'); await p.fill('#ex-a', '50.000'); await p.click('#sh [data-sv]'); await het();
  await p.click('#nav [data-v="baocao"]');
  const t = sach(await p.innerText('#rpl'));
  assert.match(t, /Thu khác[^+−]*\+50\.000/); assert.match(t, /Lợi nhuận ròng 350\.000/); assert.match(t, /Chi đầu tư[^+−]*700\.000/);
  assert.match(sach(await p.innerText('#rkp')), /700\.000 đ chi đầu tư/);
  const x = await p.evaluate(() => { const S = window.__kamy.reportSpec().sections; return { kq: S.find(s => /Kết quả/.test(s.h)).rows, cp: S.find(s => /Chi phí/.test(s.h)), k: S.find(s => /Thu khác/.test(s.h))?.rows.length }; });
  assert.deepEqual(x.kq.filter(r => /Thu khác|RÒNG|đầu tư/.test(r[0])).map(r => r[1]), [50000, 350000, -700000]);
  assert.equal(x.cp.rows.length, 1); assert.equal(x.cp.foot.at(-1), 100000); assert.equal(x.k, 2);
  await p.click('#rclose'); await p.waitForSelector('#cd-c');
  const c = sach(await p.innerText('#sh'));
  assert.match(c, /Thu khác 50\.000/); assert.match(c, /Chi đầu tư 700\.000/); assert.match(c, /Chi phí trong ngày 100\.000/);
}));

test('ghi nhiều khoản: một gói, bỏ dòng trống, bấm hai lần không ghi đôi', () => shop(async ({ p, mo, het, goi }) => {
  await mo();
  await p.click('#tcb [data-tc="many"]');
  await p.click('#sh [data-add]');
  assert.equal(await p.locator('#sh .fxr').count(), 4);
  const o = (i, k) => p.locator(`#sh [data-i="${i}"][data-k="${k}"]`);
  await o(0, 'name').fill('Túi ni lông'); await o(0, 'cat').selectOption('pack');
  await p.click('#sh [data-sv]'); // có nội dung mà chưa có tiền: không lưu, chỉ ra dòng
  assert.match(await p.innerText('#toast'), /Dòng 1/); assert.equal(goi.length, 0);
  await o(0, 'amount').fill('20.000');
  await o(1, 'name').fill('Kệ'); await o(1, 'cat').selectOption('inv'); await o(1, 'amount').fill('300k');
  await o(3, 'name').fill('Cà phê khách'); await o(3, 'amount').fill('30.000');
  assert.match(await p.innerText('#tcmt'), /350\.000/);
  await p.click('#tcmm [data-m="transfer"]');
  await p.dblclick('#sh [data-sv]'); await het();
  await p.waitForFunction(() => window.__kamy.EX.length === 4);
  const ghi = goi.filter(g => JSON.stringify(g).includes('expenses'));
  assert.equal(ghi.length, 1); assert.equal(ghi[0].ops.filter(x => x.c === 'expenses').length, 3);
  assert.deepEqual(await p.evaluate(() => window.__kamy.EX.filter(e => e.note !== 'Tiền điện').map(e => [e.cat, e.amount, e.method, e.note]).sort()), [['inv', 300000, 'transfer', 'Kệ'], ['other', 30000, 'transfer', 'Cà phê khách'], ['pack', 20000, 'transfer', 'Túi ni lông']]);
}));

test('thu tiền, trả tiền: chọn người rồi ghi, xong về lại Thu chi', () => shop(async ({ p, mo, het }) => {
  await mo();
  await p.click('#tcb [data-tc="in"]');
  assert.match(sach(await p.innerText('#tcpl')), /^Khách Thử.*200\.000/);
  await p.click('#tcpl [data-pid="kh"]'); await p.fill('#py-a', '200.000'); await p.click('#sh [data-sv]'); await het();
  assert.equal(await p.isVisible('#v-thuchi'), true);
  assert.equal(await p.evaluate(() => window.__kamy.balance('kh')), 0);
  await p.click('#tcb [data-tc="out"]');
  const L = sach(await p.innerText('#tcpl')); assert.match(L, /Xưởng Thử.*600\.000/); assert.match(L, /Xe Thử/); assert.doesNotMatch(L, /Khách Thử/);
  await p.fill('#tcpq', 'xuong'); assert.equal(await p.locator('#tcpl [data-pid]').count(), 1);
}));

test('khoản trước mốc nhập số dư: hiện mờ, không cộng', () => shop(async ({ p, mo, dong, kp }) => {
  await mo();
  assert.match(await kp(), /1\.000\.000 đ tiền vào/);
  assert.match((await dong()).find(x => /Khách Thử/.test(x)), /trước lúc nhập số dư/);
}, { extra: { funds: { q1: { acc: 'cash', kind: 'set', amount: 1000000, to: 1000000, note: 'Số dư ban đầu', at: phut(4.5) } } } }));

test('nhân viên không có quyền tiền: không thấy nút, không mở được màn', () => shop(async ({ p }) => {
  assert.equal(await p.isVisible('#nav [data-v="thuchi"]'), false);
  assert.equal(await p.isVisible('#hbr'), true);
  await p.evaluate(() => { location.hash = '#thuchi'; }); await p.waitForTimeout(200);
  assert.equal(await p.isVisible('#v-thuchi'), false);
}, { rights: ['b_out', 'p_view', 'd_view'] }));

test('chỉ có quyền ghi chi phí: chỉ thấy chi phí, đầu tư, thu khác; ghi được', () => shop(async ({ p, mo, dong, het }) => {
  await mo();
  assert.equal((await dong()).length, 1); assert.match((await dong())[0], /Tiền điện/);
  const t = sach(await p.innerText('#v-thuchi'));
  assert.doesNotMatch(t, /Khách Thử|Xưởng Thử|1\.350\.000|Góp thêm/);
  assert.deepEqual(await p.locator('#tcb button:visible').evaluateAll(L => L.map(b => b.dataset.tc)), ['ex', 'many', 'inc', 'sal', 'fix']);
  assert.deepEqual(await p.locator('#tck option').evaluateAll(L => L.map(o => o.value)), ['', 'svc', 'exp', 'inv', 'inc']);
  await p.click('#tcb [data-tc="inc"]'); await p.fill('#ex-a', '10.000'); await p.click('#sh [data-sv]'); await het();
  await p.waitForFunction(() => document.querySelectorAll('#tclist .pr').length === 2);
}, { rights: ['e_edit'] }));

test('chỉ có quyền thu trả tiền: thấy quỹ và mọi khoản, không ghi được chi phí', () => shop(async ({ p, mo, dong, kp }) => {
  await mo();
  assert.equal((await dong()).length, 5); assert.match(await kp(), /tài khoản/i);
  assert.deepEqual(await p.locator('#tcb button:visible').evaluateAll(L => L.map(b => b.dataset.tc)), ['in', 'out', 'fund']);
}, { rights: ['p_pay'] }));

test('chi nhánh: chỉ thấy tiền của nơi đang làm', () => shop(async ({ p, mo, dong }) => {
  await p.evaluate(() => window.__kamy.brSet('b1')); await p.waitForFunction(() => window.__kamy.BR === 'b1');
  await mo();
  const L = await dong(); assert.equal(L.length, 1); assert.match(L[0], /Bán bìa/);
  assert.match(sach(await p.innerText('#v-thuchi h2')), /CN Thử/);
}, { extra: { settings: { branches: { list: [{ id: 'b1', name: 'CN Thử' }], at: 1 } }, expenses: { e1: duLieu.expenses.e1, x: { cat: 'inc', amount: -40000, method: 'cash', note: 'Bán bìa', partner: '', at: phut(1), br: 'b1' } } } }));

test('xuất file theo bộ lọc', () => shop(async ({ p, mo }) => {
  await mo(); await p.selectOption('#tck', 'exp');
  const S = await p.evaluate(() => window.__kamy.tcSpec());
  assert.equal(S.sections[0].rows.length, 1); assert.equal(S.sections[0].rows[0].length, S.sections[0].cols.length);
  assert.deepEqual(S.sections[0].foot.slice(-3), ['', 100000, '']);
  assert.match(S.sub, /Chi phí/);
}));

test('trang chủ (CR-025 đổi lại CR-018): nút to Nhập vải, Bán vải; Thu chi ở thanh menu; vẫn mở được hai màn', () => shop(async ({ p }) => {
  const t = sach(await p.innerText('#v-kho .go2'));
  assert.match(t, /Nhập vải[\s\S]*Bán vải/); assert.doesNotMatch(t, /Thu chi/); assert.match(t, /Chi nhánh/); assert.equal(await p.isVisible('#nav [data-v="thuchi"]'), true);
  for (const v of ['ban', 'nhap']) { await p.evaluate((v) => window.__kamy.go(v), v); assert.equal(await p.isVisible('#v-' + v), true); }
}));

test('chi phí cố định: mạng chậm, màn vẽ lại, bấm lần nữa vẫn không ghi đôi', () => shop(async ({ p, mo, goi }) => {
  await p.route(/\/api\/(set|batch)$/, async r => { await new Promise(x => setTimeout(x, 300)); await r.continue(); });
  await mo(); await p.click('#tcfix [data-fixgo]');
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(100); await p.evaluate(() => document.querySelector('#tcfix [data-fixgo]')?.click()); await p.fill('#tcq', String(i % 2 || '')); }
  await p.waitForFunction(() => !document.querySelector('#tcfix [data-fixgo]')); await p.waitForTimeout(700);
  assert.deepEqual(await p.evaluate(() => window.__kamy.EX.filter(e => e.fixed).map(e => e.fixed).sort()), ['k1', 'k2', 'k3', 'k4']);
  assert.equal(goi.filter(g => JSON.stringify(g).includes('"fixed"')).length, 1);
}, { extra: { settings: { costs: { items: [1, 2, 3, 4].map(i => ({ key: 'k' + i, cat: 'rent', name: 'Khoản ' + i, amount: 1000 * i })) } } } }));

const traNgay = {
  expenses: { may: { cat: 'inv', amount: 500000, method: 'cash', note: 'Máy may', partner: 'xe', at: phut(2), by: 'Demo' } },
  payments: { pm: { partner: 'xe', dir: 'out', amount: 500000, method: 'cash', exp: 'may', note: 'Trả Máy may', at: phut(2), by: 'Demo' } },
};
const khoan = p => p.evaluate(() => { const k = window.__kamy, y = k.PY.find(x => x.id === 'pm'); return { y: y && [y.amount, y.method, y.partner], no: k.balance('xe') }; });

test('khoản "Trả ngay": bấm dòng mở khoản gốc; sửa, xóa thì khoản trả đi theo', () => shop(async ({ p, mo, pin, het, quy }) => {
  const [m0, b0] = await quy();
  await mo(); await p.locator('#tclist .pr', { hasText: 'Máy may' }).click();
  assert.match(await p.innerText('#sh h2'), /Sửa chi phí/);
  await p.fill('#ex-a', '700000'); await p.click('#ex-m [data-m="transfer"]'); await p.click('#sh [data-sv]'); await pin(); await het();
  assert.deepEqual(await khoan(p), { y: [700000, 'transfer', 'xe'], no: 0 });
  assert.deepEqual(await quy(), [m0 + 500000, b0 - 700000]);
  await p.locator('#tclist .pr', { hasText: 'Máy may' }).click(); await p.click('#sh [data-del]'); await pin(); await het();
  assert.deepEqual(await khoan(p), { y: undefined, no: 0 });
  assert.deepEqual(await quy(), [m0 + 500000, b0]);
}, { extra: traNgay }));

test('khoản "Trả ngay" bỏ tên người nhận: quỹ chỉ trừ một lần', () => shop(async ({ p, mo, pin, het, quy }) => {
  const q0 = await quy();
  await mo(); await p.locator('#tclist .pr', { hasText: 'Máy may' }).click();
  await p.selectOption('#ex-p', ''); await p.click('#sh [data-sv]'); await pin(); await het();
  assert.deepEqual(await quy(), q0); assert.equal((await khoan(p)).y, undefined);
}, { extra: traNgay }));

test('tên bên vận chuyển có mã HTML không chạy ở hộp trả tiền', () => shop(async ({ p, mo }) => {
  await mo(); await p.click('[data-tc="out"]'); await p.click('#tcpl [data-pid="xau"]'); await p.waitForTimeout(200);
  assert.equal(await p.locator('#sh h2 img').count(), 0);
  assert.match(await p.innerText('#sh h2'), /<img/);
}, { extra: { partners: { xau: { kind: 'service', role: 'other', name: 'Thợ <img src=x>', at: 1 } } } }));

test('chỉ có quyền ghi chi phí: không xuất được báo cáo kinh doanh', () => shop(async ({ p }) => {
  await p.evaluate(() => { location.hash = '#baocao'; }); await p.waitForSelector('#v-baocao.on');
  assert.equal(await p.locator('#rxp').isVisible(), false);
}, { rights: ['e_edit'] }));
