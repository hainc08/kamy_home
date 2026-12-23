// CR-038: lệnh "khách trả lại" ở mọi ô lệnh phải ra phiếu khách trả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
async function shop(fn, { role } = {}) {
  const s = await startServer({ env: role ? {} : { KAMY_AUTH: 'none' } }); let a;
  try {
    const ad = role ? await admin(s) : undefined;
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200);
    await put('settings', 'shop', { liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 40000 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 38, cost: 40000, unit: 'm', at: 1 });
    for (const [id, name] of [['lan', 'Lan'], ['tra', 'Trà']]) await put('partners', id, { kind: 'customer', name, at: 1 });
    await put('partners', 'x', { kind: 'supplier', name: 'Xưởng Thử', at: 1 });
    await put('moves', 'm1', { type: 'out', no: 'B0001', partner: 'lan', at: Date.now() - 1e6, sub: 720000, total: 720000, lines: [{ fab: 'f1', color: 'Đen', qty: 12, price: 60000, cost: 40000, cuts: [{ roll: 'r1', qty: 12, cost: 40000 }] }] });
    const cookie = role ? (await taoTk(s, ad, { username: 'nhanvien', role })).cookie : undefined;
    a = await openApp(s.url, { cookie, viewport: { width: 390, height: 844 } }); const p = a.page; p.setDefaultTimeout(6000);
    const go = (v) => p.evaluate((x) => window.__kamy.go(x), v);
    const lenh = async (o, t) => { await p.fill(o, t); await p.press(o, 'Enter'); };
    const nhap = () => p.evaluate(() => { const o = JSON.parse(window.__kamy.dSnap()); return { v: o.v, m: o.n.NMODE, kh: o.n.NP, vai: o.n.NB.filter((b) => b.fab || b.code).map((b) => [b.fab, b.price, b.cols.map((c) => [c.color, c.rl.filter(Boolean)])]), ban: o.b.SL.filter((l) => l.fab).map((l) => [l.fab, l.qty]) }; });
    const man = (v) => p.waitForSelector(`#v-${v}.on`);
    await fn({ p, go, lenh, nhap, man }); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const TRA = { v: 'nhap', m: 'ret', kh: 'lan', vai: [['f1', '60000', [['Đen', ['12']]]]] };
const bo = ({ ban, ...x }) => x;

test('màn Bán: "khách trả lại" ra phiếu khách trả, phần đang bán còn nguyên; lưu thì kho cộng, nợ giảm', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('ban'); await lenh('#bq', 'K01 đen 5'); await lenh('#bq', 'khách trả lại chị Lan K01 đen 12m'); await man('nhap');
  const n = await nhap(); assert.deepEqual(bo(n), TRA); assert.deepEqual(n.ban, [['f1', '5']]); assert.equal(await p.inputValue('#bq'), '');
  assert.equal(await p.evaluate(() => window.__kamy.balance('lan')), 720000);
  await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => window.__kamy.MV.some((m) => m.type === 'ret'));
  await p.waitForFunction(() => window.__kamy.balance('lan') === 0 && window.__kamy.stockOf('f1').q === 50);
}));

test('các cách nói; tên Trà, câu bắt đầu bằng bán vẫn là bán', () => shop(async ({ go, lenh, nhap, man }) => {
  for (const t of ['tra lai Lan K01 den 12', 'Lan trả lại K01 đen 12', 'trả hàng Lan K01 đen 12', 'Khách trả Lan K01 đen 12']) {
    await go('nhap'); await go('ban'); await lenh('#bq', t); await man('nhap'); const n = bo(await nhap()); assert.deepEqual([n.m, n.kh], ['ret', 'lan'], t);
  }
  for (const [i, t] of ['khách Trà K01 đen 12', 'bán cho Lan K01 đen 7'].entries()) { await go('ban'); await lenh('#bq', t); const n = await nhap(); assert.deepEqual([n.v, n.ban.length], ['ban', i + 1], t); }
}));

test('màn Nhập: đang chọn NCC gõ khách trả lại thì đổi sang Khách trả lại, và ngược lại', () => shop(async ({ go, lenh, nhap }) => {
  await go('nhap'); await lenh('#nq', 'khách trả lại Lan K01 đen 12'); assert.deepEqual(bo(await nhap()), TRA);
}));

test('đang nhập dở loại kia thì hỏi trước; Không thì giữ nguyên, Đồng ý thì phiếu trả không lẫn hàng nhập', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('nhap'); await lenh('#nq', 'nhập từ Xưởng Thử K01 đen 45 48'); const cu = await nhap(); assert.deepEqual([cu.m, cu.kh], ['in', 'x']);
  await go('ban'); await lenh('#bq', 'khách trả lại Lan K01 đen 12'); await p.click('#sh2 [data-n]');
  assert.deepEqual({ ...(await nhap()), v: 'nhap' }, cu); assert.equal(await p.inputValue('#bq'), 'khách trả lại Lan K01 đen 12', 'câu lệnh còn đó');
  await p.press('#bq', 'Enter'); await p.click('#sh2 [data-y]'); await man('nhap'); assert.deepEqual(bo(await nhap()), TRA);
  await lenh('#nq', 'nhập từ Xưởng Thử K01 đen 45'); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => JSON.parse(window.__kamy.dSnap()).n.NMODE === 'in');
  const n = await nhap(); assert.deepEqual([n.kh, n.vai[0][2]], ['x', [['Đen', ['45']]]]);
}));

test('số cây không có số mét: không điền bừa; có số mét thì bỏ chữ số đếm', () => shop(async ({ p, go, lenh, nhap }) => {
  await go('nhap'); await lenh('#nq', 'khách trả lại Lan K01 đen 2 cây'); await p.waitForSelector('#nmsg:not([hidden])');
  assert.match(await p.innerText('#nmsg'), /số mét/); assert.deepEqual((await nhap()).vai, []);
  await lenh('#nq', 'khách trả lại Lan K01 đen 2 cây 45 48'); assert.deepEqual((await nhap()).vai[0][2], [['Đen', ['45', '48']]]);
}));

test('trả NCC mở khung trả vải lỗi; khách lẻ thì nhắc chọn khách', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('ban'); await lenh('#bq', 'trả lại NCC K01 đen 12'); await p.waitForSelector('#sh h2'); assert.match(await p.innerText('#sh h2'), /Trả vải lỗi/); assert.deepEqual((await nhap()).vai, []);
  await go('ban'); await lenh('#bq', 'khách lẻ trả lại K01 đen 12'); await man('nhap'); assert.match(await p.innerText('#nmsg'), /Khách lẻ.*chọn/i); assert.equal(await p.locator('#nmsg [data-mkp]').count(), 0); assert.equal((await nhap()).kh, '');
}));

test('không có quyền nhận khách trả: báo, không thêm dòng bán', () => shop(async ({ p, go, lenh, nhap }) => {
  await go('ban'); await lenh('#bq', 'khách trả lại Lan K01 đen 12'); await p.waitForSelector('#bmsg:not([hidden])');
  assert.match(await p.innerText('#bmsg'), /chưa được cấp quyền/); const n = await nhap(); assert.deepEqual([n.v, n.ban, n.vai], ['ban', [], []]);
}, { role: 'sales' }));

test('số cây lệch số mét thì hỏi lại; "3 cây mỗi cây 50" là ba cây; đổi khách giữa phiếu dở thì báo', () => shop(async ({ p, go, lenh, nhap }) => {
  await go('nhap'); await lenh('#nq', 'khách trả lại Lan K01 đen 2 cây 45'); assert.match(await p.innerText('#nmsg'), /2 cây.*1 cây/); assert.deepEqual((await nhap()).vai, []);
  await lenh('#nq', 'khách trả lại Lan K01 đen 3 cây mỗi cây 50'); assert.deepEqual((await nhap()).vai[0][2], [['Đen', ['50', '50', '50']]]);
  await lenh('#nq', 'khách trả lại Trà K01 đen 7'); assert.equal((await nhap()).kh, 'tra'); assert.match(await p.innerText('#nmsg'), /đổi từ Lan sang Trà/);
}));

test('tên khách trùng chữ đệm khi bỏ dấu (Trà, Hằng) vẫn nhận đúng ở lệnh bán; gõ có dấu hay không dấu câu lệnh đều được', () => shop(async ({ p, go, lenh, nhap }) => {
  await go('ban'); await lenh('#bq', 'bán cho khách Trà K01 đen 5'); assert.equal(await p.evaluate(() => window.__kamy.BP), 'tra');
  await lenh('#bq', 'bán cho Hằng K01 đen 5'); assert.match(await p.innerText('#bmsg'), /Chưa có khách "Hằng"/);
  await lenh('#bq', 'Bán hàng cho khách LAN K01 đen 5'); assert.equal(await p.evaluate(() => window.__kamy.BP), 'lan'); assert.equal((await nhap()).ban.length, 3);
}));

test('ô Kho: khách trả lại ra phiếu khách trả; "khách trả tiền" không phải trả vải', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('kho'); await lenh('#kq', 'khách trả lại Lan K01 đen 12'); await man('nhap'); assert.deepEqual(bo(await nhap()), TRA); assert.equal(await p.inputValue('#kq'), '');
  await go('ban'); await lenh('#bq', 'khách trả tiền Lan K01 đen 5'); assert.equal((await nhap()).v, 'ban');
}));

test('màn Nhập đang sửa phiếu cũ: không chuyển, câu lệnh còn đó, phần đang sửa giữ nguyên', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('ban'); await lenh('#bq', 'khách trả lại Lan K01 đen 12'); await man('nhap'); await p.click('#nsave'); await p.click('#sh [data-sv]');
  await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 50 && window.__kamy.MV.some((m) => m.type === 'ret')); await p.waitForFunction(() => !JSON.parse(window.__kamy.dSnap()).n.NB.some((b) => b.fab));
  await p.evaluate(() => window.__kamy.slipView(window.__kamy.MV.find((m) => m.type === 'ret').id)); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => !!window.__kamy.EDITNO && JSON.parse(window.__kamy.dSnap()).n.NB.some((b) => b.fab)); const cu = await nhap();
  for (const t of ['khách trả lại Trà K01 đen 7', 'nhập từ Xưởng Thử K01 đen 45']) {
    await go('ban'); await lenh('#bq', t); await p.waitForSelector('#bmsg:not([hidden])'); assert.match(await p.innerText('#bmsg'), /đang sửa phiếu/);
    assert.equal(await p.inputValue('#bq'), t); assert.deepEqual({ ...(await nhap()), v: 'nhap' }, cu);
  }
}));

test('câu nói nào ra loại phiếu nào', () => shop(async ({ p }) => {
  const C = { ret: ['Lan trả hàng K01 đen 12', 'khách Lan trả K01 đen 12', 'nhập hàng khách trả Lan K01 đen 12', 'nhận hàng khách trả lại Lan K01 đen 12', 'bạn Lan trả lại K01 đen 12', 'Lan K01 đen 12 trả lại'],
    in: ['nhập từ Xưởng Thử K01 đen 45, hàng lỗi trả lại sau', 'nhap K01 den 45'], ncc: ['xuất trả lại NCC K01 đen 12', 'trả hàng nhà cung cấp K01'],
    out: ['bán cho Lan K01 đen 5', 'xuất cho Lan K01 đen 5'], '': ['Lan K01 đen 5, trả lại tiền thừa 20k', 'khách Lan lấy K01 đen 5 trả 200k', 'khách trả tiền Lan', 'khách Trà K01 đen 5', 'K01 đen 5'] };
  for (const [v, L] of Object.entries(C)) for (const t of L) assert.equal(await p.evaluate((x) => window.__kamy.verbOf(x), t), v, t);
}));

test('cửa hàng Lan, bạn Lan vẫn là Lan; khách tên Minh không bị bỏ', () => shop(async ({ p, go, lenh }) => {
  await go('ban');
  for (const t of ['bán cho cửa hàng Lan K01 đen 5', 'bán cho bạn Lan K01 đen 5']) { await lenh('#bq', t); assert.equal(await p.evaluate(() => { const b = window.__kamy.BP; window.__kamy.BP = ''; return b; }), 'lan', t); }
  await lenh('#bq', 'bán cho Minh K01 đen 5'); assert.match(await p.innerText('#bmsg'), /Chưa có khách "Minh"/);
}));

test('nhập: "3 cây x 50" là ba cây; đếm lệch thì nói không khớp', () => shop(async ({ p, go, lenh, nhap }) => {
  await go('nhap'); await lenh('#nq', 'K01 đen 10x50 2 cây 45 48'); assert.match(await p.innerText('#nmsg'), /không khớp/); assert.deepEqual((await nhap()).vai, []);
  await lenh('#nq', 'K01 đen 3 cây x 50'); assert.deepEqual((await nhap()).vai[0][2], [['Đen', ['50', '50', '50']]]);
}));

test('màn Nhập còn file hoặc câu lệnh chưa điền: hỏi trước, Đồng ý thì không lẫn vào phiếu trả; ngày và ghi chú không theo sang', () => shop(async ({ p, go, lenh, nhap, man }) => {
  await go('nhap'); await p.setInputFiles('#naif', { name: 'bang-ke.txt', mimeType: 'text/plain', buffer: Buffer.from('K01 xanh 99') }); await p.waitForSelector('#nath .attc');
  await go('ban'); await lenh('#bq', 'khách trả lại Lan K01 đen 12'); await p.click('#sh2 [data-n]'); assert.equal(await p.locator('#nath .attc').count(), 1);
  await p.press('#bq', 'Enter'); await p.click('#sh2 [data-y]'); await man('nhap'); assert.deepEqual(bo(await nhap()), TRA); assert.equal(await p.locator('#nath .attc').count(), 0);
  await p.fill('#nq', 'K01 đen 7'); await go('ban'); await lenh('#bq', 'khách trả lại Lan K01 đen 5'); await p.click('#sh2 [data-n]'); assert.equal(await p.inputValue('#nq'), 'K01 đen 7');
}));
