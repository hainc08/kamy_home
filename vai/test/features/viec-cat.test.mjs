// CR-004 đợt 2: việc cắt trên máy chủ shop, nhân viên bán và người giao.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468';
async function shop(fn, { crew = true, vai = 'chu' } = {}) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' }), ban = await taoTk(s, ad, { username: 'banhang' }), giao = await taoTk(s, ad, { username: 'giao1', role: 'shipper' });
    const a = crew ? await taoTk(s, ad, { username: 'cat1', role: 'cutter' }) : null, b = crew ? await taoTk(s, ad, { username: 'cat2', role: 'cutter' }) : null;
    const put = async (c, id, data, ck = ad) => { const r = await api(s.url, '/api/set', { cookie: ck, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    const cat = async (id, act, args, ck) => { const r = await api(s.url, '/api/cut/' + id, { cookie: ck, body: { act, ...args } }); assert.equal(r.status, 200, JSON.stringify(r.json)); };
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Thử' }] });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000 });
    for (const [id, n, left] of [['r1', 1, 50], ['r2', 2, 30]]) await put('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n, len: left, left, cost: 40000, unit: 'm', at: n });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', at: 1 });
    const don = (id, o = {}) => put('deliv', id, { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'r1', qty: 10 }] }], who: giao.uid, ...o });
    const moApp = async (cookie, viewport = { width: 430, height: 900 }) => { const app = await openApp(s.url, { cookie, viewport }); mo.push(app); return app.page; };
    const p = await moApp({ chu, ban }[vai].cookie);
    const lines = (L) => p.evaluate((L) => { window.__kamy.SL = L.map((l) => ({ fab: 'f1', color: 'Đen', mode: 'cut', qty: '', roll: '', sel: [], price: '70000', ...l })); window.__kamy.renderBan(); }, L);
    const banv = async (L, to = 'kh') => { await p.evaluate(() => window.__kamy.go('ban')); if (to.startsWith('@br')) await p.click('#bmode [data-bm="tr"]'); await p.selectOption('#bpart', to); await lines(L); await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); };
    const viec = () => p.evaluate(() => window.__kamy.RAW.CJ);
    const go = async (tab) => { await p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()); await p.click('#hdv'); if (tab) await p.click(`#dvtab [data-dvt="${tab}"]`); };
    await fn({ p, s, ad, chu, ban, giao, a, b, put, cat, don, moApp, lines, banv, viec, go });
    for (const app of mo) assert.deepEqual(app.errors.filter((e) => !/40[39]|requestfailed .*\/api\/events$/.test(e)), []);
  } finally { for (const app of mo) await app.close(); await s.stop(); }
}
const LE = [{ qty: '10', roll: 'r1' }], CAY = [{ mode: 'roll', sel: ['r2'] }];
const co = (p, re, sel = '#sh') => p.waitForFunction(([r, s]) => new RegExp(r).test(document.querySelector(s)?.innerText || ''), [re.source, sel]);

test('bán thẳng: có cắt lẻ thì chủ shop chọn người cắt và dặn; nguyên cây thì không hỏi; phiếu hiện việc cắt, đổi người, bấm hộ, mở lại', () => shop(async ({ p, a, b, banv, viec }) => {
  await banv(CAY); assert.equal(await p.locator('#sh [data-ctw]').count(), 0); await p.click('#sh [data-x]');
  await banv(LE); await p.selectOption('#sh [data-ctw]', a.uid); await p.fill('#sh [data-ctn]', 'Cắt thẳng canh');
  await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  await co(p, /Cắt vải[\s\S]*Chờ cắt[\s\S]*Cắt thẳng canh/);
  const [id, j] = Object.entries(await viec())[0];
  assert.deepEqual([j.who, j.note, j.st], [a.uid, 'Cắt thẳng canh', 'wait']);
  assert.equal(await p.evaluate((id) => 'cut' in window.__kamy.RAW.MV.find((m) => m.id === id), id), false);
  await p.selectOption('#sh [data-ctb] select', b.uid); await p.waitForFunction(([id, u]) => window.__kamy.RAW.CJ[id].who === u, [id, b.uid]);
  await p.click('#sh [data-cta="done"]'); await co(p, /Đã cắt/);
  await p.click('#sh [data-cta="reopen"]'); await co(p, /Chờ cắt/);
}));

test('nhân viên bán: không có ô chọn người cắt, việc nằm ở "Chưa giao cho ai", chỉ xem', () => shop(async ({ p, banv, viec, go }) => {
  await banv(LE); assert.equal(await p.locator('#sh [data-ctw]').count(), 0);
  await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb'); await co(p, /Cắt vải[\s\S]*Chưa giao cho ai/);
  assert.equal(await p.locator('#sh [data-cta], #sh [data-ctb] select').count(), 0);
  assert.equal(Object.values(await viec())[0].who, '');
  await p.click('#sh [data-x]'); await go('cat'); assert.match(await p.innerText('#dv-cat'), /Chưa giao cho ai \(1\)[\s\S]*K01 Đen 10 m/i);
}, { vai: 'ban' }));

test('chưa có tài khoản cắt: Bán vải, Bàn giao y như cũ', () => shop(async ({ p, banv, viec, go }) => {
  await banv(LE); assert.equal(await p.locator('#sh [data-ctw]').count(), 0);
  await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb'); assert.doesNotMatch(await p.innerText('#sh'), /Cắt vải/);
  assert.deepEqual(await viec(), {});
  await p.click('#sh [data-x]'); await go(); assert.equal(await p.locator('#dvtab [data-dvt="cat"]').count(), 0);
}, { crew: false }));

test('báo hàng: ô người cắt chỉ hiện khi có phần cắt lẻ; sửa đơn giữ người cũ; đổi hàng khi đang cắt thì được nhắc', () => shop(async ({ p, a, cat, lines, viec, go }) => {
  await go(); await p.click('#dvnew'); await p.waitForSelector('#v-ban.dv'); await p.selectOption('#bpart', 'kh');
  await lines(CAY); assert.equal(await p.locator('#dvx [data-ctw]:visible').count(), 0);
  await lines(LE); await p.selectOption('#dvx [data-ctw]', a.uid); await p.fill('#dvx [data-ctn]', 'Gấp đôi'); await p.selectOption('#dv-w', '@shop'); await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  await p.waitForFunction(() => Object.values(window.__kamy.RAW.CJ)[0]?.note === 'Gấp đôi');
  const id = Object.keys(await viec())[0]; await cat(id, 'start', {}, a.cookie);
  await co(p, /Đang cắt/, '#dv-open');
  await p.click(`#dv-open [data-dvo="${id}"]`); await co(p, /Cắt vải[\s\S]*Đang cắt/);
  await p.click('#sh [data-dvb="edit"]'); await p.waitForSelector('#v-ban.dv'); assert.match(await p.innerText('#dvn'), /đang cắt/i);
  assert.equal(await p.inputValue('#dvx [data-ctw]'), a.uid);
  await lines([{ qty: '8', roll: 'r1' }]); await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  await p.waitForFunction((id) => window.__kamy.RAW.CJ[id].st === 'wait', id); assert.equal((await viec())[id].who, a.uid);
}));

test('máy người giao: đơn chờ cắt chưa bấm hoàn thành được, cắt xong thì mở ngay', () => shop(async ({ p, a, chu, giao, don, cat, moApp, go }) => {
  await don('d1', { cut: { to: a.uid } });
  const g = await moApp(giao.cookie, { width: 375, height: 800 }); await g.waitForSelector('#v-giao [data-w="d1"]');
  assert.match(await g.innerText('#v-giao'), /Chờ cắt/); assert.equal(await g.isDisabled('#v-giao [data-wd]'), true);
  await cat('d1', 'done', {}, chu.cookie);
  await g.waitForFunction(() => document.querySelector('#v-giao [data-wd]')?.disabled === false); assert.doesNotMatch(await g.innerText('#v-giao'), /Chờ cắt/);
  await go('cat'); assert.match(await p.innerText('#dv-cat'), /Không có việc cắt nào/);
}));

test('chốt đơn khi chưa cắt xong: được nhắc, lưu là việc cắt xong luôn; phiếu không hỏi người cắt nữa', () => shop(async ({ p, a, don, viec, go }) => {
  await don('d1', { cut: { to: a.uid } }); await go(); await p.click('#dv-open [data-dvo="d1"]'); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  assert.match(await p.innerText('#dvn'), /chưa cắt xong/i);
  await p.evaluate(() => { window.__kamy.SL[0].price = '70000'; window.__kamy.renderBan(); }); await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]');
  assert.equal(await p.locator('#sh [data-ctw]').count(), 0);
  await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  await p.waitForFunction(() => window.__kamy.RAW.CJ.d1.st === 'done'); assert.deepEqual(Object.keys(await viec()), ['d1']);
}));

test('hủy phiếu đang cắt: câu hỏi nói rõ; sửa phiếu: người cắt cũ được chọn sẵn', () => shop(async ({ p, a, cat, banv, viec }) => {
  await banv(LE); await p.selectOption('#sh [data-ctw]', a.uid); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  await p.waitForFunction(() => Object.keys(window.__kamy.RAW.CJ).length === 1);
  const id = Object.keys(await viec())[0]; await cat(id, 'start', {}, a.cookie); await co(p, /Đang cắt/);
  await p.click('#sh [data-edit]'); await co(p, /đang cắt/, '#sh2'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]');
  await p.waitForSelector('#v-ban.on'); await p.waitForFunction(() => window.__kamy.SL[0]?.fab === 'f1');
  await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); assert.equal(await p.inputValue('#sh [data-ctw]'), a.uid);
  await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); await p.waitForFunction(() => Object.keys(window.__kamy.RAW.CJ).length === 2);
  assert.deepEqual(Object.entries(await viec()).map(([k, j]) => [k === id, j.st, j.who === a.uid]).sort(), [[false, 'doing', true], [true, 'cancel', true]]);
}));

test('sao lưu có việc cắt; tạo tài khoản Nhân viên cắt không có ô tích quyền', () => shop(async ({ p, a, don }) => {
  await don('d1', { cut: { to: a.uid } }); await p.waitForFunction(() => window.__kamy.RAW.CJ.d1);
  assert.equal((await p.evaluate(() => window.__kamy.bkData())).cutjobs.d1.st, 'wait');
  await p.evaluate(() => document.querySelector('#nav [data-v="nhanvien"]').click()); await p.click('#tkb [data-new]'); await p.selectOption('#tk-role', 'cutter');
  assert.match(await p.innerText('#sh'), /việc cắt của mình/); assert.equal(await p.locator('#sh [data-rk]').count(), 0);
}));

test('sửa địa chỉ khi máy khác vừa đổi người cắt: không kéo việc về người cũ; đổi người trong đơn rồi thì trang đơn vẫn tự cập nhật', () => shop(async ({ p, a, b, chu, giao, s, don, cat, viec, go }) => {
  await don('d1', { cut: { to: a.uid } }); await go(); await p.click('#dv-open [data-dvo="d1"]'); await p.click('#sh [data-dvb="edit"]'); await p.waitForSelector('#v-ban.dv');
  await cat('d1', 'assign', { to: b.uid }, chu.cookie); await cat('d1', 'start', {}, b.cookie); await p.waitForFunction(() => window.__kamy.RAW.CJ.d1.st === 'doing');
  await p.fill('#dvx [data-dv="addr"]', 'Số 5 đường Thử'); await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on'); await p.waitForFunction(() => window.__kamy.RAW.DL.d1.addr === 'Số 5 đường Thử');
  assert.deepEqual([(await viec()).d1.who, (await viec()).d1.st], [b.uid, 'doing']);
  await p.click('#dv-open [data-dvo="d1"]'); await p.selectOption('#sh [data-cts]', a.uid); await p.waitForFunction((u) => window.__kamy.RAW.CJ.d1.who === u, a.uid); await co(p, /Chờ cắt/);
  await cat('d1', 'done', {}, chu.cookie); assert.equal((await api(s.url, '/api/deliv/d1', { cookie: giao.cookie, body: { act: 'sent', real: [[10]] } })).status, 200);
  await co(p, /Chờ xác nhận/);
}));

test('sửa phiếu chốt từ đơn: không hỏi người cắt; sửa phiếu cắt từ tồn kỳ trước: giữ đúng chỗ lấy, việc cắt không làm lại', () => shop(async ({ p, a, don, put, cat, chu, viec, go }) => {
  const sua = async () => { await p.click('#sh [data-edit]'); await p.waitForSelector('#sh2 #gt-p'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForSelector('#v-ban.on'); await p.waitForFunction(() => window.__kamy.SL[0]?.fab === 'f1'); };
  const luu = async () => { await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); };
  await don('d1', { cut: { to: a.uid } }); await go(); await p.click('#dv-open [data-dvo="d1"]'); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await p.evaluate(() => { window.__kamy.SL[0].price = '70000'; window.__kamy.renderBan(); }); await luu(); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  await sua(); await luu(); assert.equal(await p.locator('#sh [data-ctw]').count(), 0); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); assert.deepEqual(Object.keys(await viec()), ['d1']); await p.click('#sh [data-x]');
  await put('rolls', 'kt', { fab: 'f1', color: 'Đen', lot: 'Tồn kỳ trước', n: 0, bulk: 1, len: 100, left: 100, cost: 40000, unit: 'm', at: 9 }); await p.waitForFunction(() => window.__kamy.RAW.RL.kt);
  await p.evaluate(() => window.__kamy.go('ban')); await p.selectOption('#bpart', 'kh'); await p.evaluate(() => { window.__kamy.SL = [{ fab: 'f1', color: 'Đen', mode: 'cut', qty: '20', roll: 'kt', sel: [], price: '70000' }]; window.__kamy.renderBan(); });
  await luu(); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb'); await p.waitForFunction(() => Object.keys(window.__kamy.RAW.CJ).length === 2);
  const id = Object.keys(await viec()).find((k) => k !== 'd1'); await cat(id, 'done', {}, chu.cookie); await co(p, /Đã cắt/);
  await sua(); assert.equal(await p.evaluate(() => window.__kamy.SL[0].roll), 'kt'); await luu(); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); await p.waitForFunction(() => Object.keys(window.__kamy.RAW.CJ).length === 3);
  const moi = Object.keys(await viec()).find((k) => k !== 'd1' && k !== id); assert.equal((await viec())[moi].st, 'done');
}));

test('CR-035: số cắt thật điền sẵn cho người giao và màn chốt; người chốt cuối cùng quyết định số trên phiếu', () => shop(async ({ p, a, giao, don, cat, moApp, go }) => {
  await don('d1', { cut: { to: a.uid } }); const g = await moApp(giao.cookie); await g.waitForSelector('[data-w="d1"] [data-q]'); assert.equal(await g.inputValue('[data-w="d1"] [data-q]'), '10');
  await cat('d1', 'start', {}, a.cookie); await cat('d1', 'done', { real: [[9.5]] }, a.cookie);
  await g.waitForFunction(() => document.querySelector('[data-w="d1"] [data-q]')?.value === '9,5'); assert.match(await g.innerText('[data-w="d1"]'), /báo 10 m[\s\S]*cắt thật 9,5 m/);
  await go(); await p.click('#dv-open [data-dvo="d1"]'); await co(p, /Cắt thật[\s\S]*9,5 m/i);
  await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc'); assert.equal(await p.evaluate(() => window.__kamy.SL[0].qty), '9,5');
  await p.evaluate(() => { Object.assign(window.__kamy.SL[0], { price: '70000', qty: '9' }); window.__kamy.renderBan(); }); await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await p.evaluate(() => { const m = window.__kamy.RAW.MV.find((m) => m.deliv === 'd1'); return [m.total, window.__kamy.RL.r1.left]; }), [630000, 41]);
}));

test('CR-035: phiếu lập thẳng chỉ ghi thêm số cắt thật, số lượng và tiền giữ nguyên', () => shop(async ({ p, a, banv, viec, cat }) => {
  await banv(LE); await p.selectOption('#sh [data-ctw]', a.uid); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb'); await co(p, /Chờ cắt/);
  const [id] = Object.keys(await viec()); await cat(id, 'start', {}, a.cookie); await cat(id, 'done', { real: [[9.5]] }, a.cookie);
  await co(p, /Cắt thật[\s\S]*9,5 m/i); assert.doesNotMatch(await p.innerText('#sh'), /Cắt lệch|Đã xem/);
  assert.deepEqual(await p.evaluate((id) => [window.__kamy.RAW.MV.find((m) => m.id === id).total, window.__kamy.RL.r1.left], id), [700000, 40]);
}));

const HAI = [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'r1', qty: 10 }] }, { fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'r2', qty: 30, whole: 1 }] }];
test('CR-035 sau rà: cắt xong lúc người giao đang gõ thì chỉ điền ô chưa sửa', () => shop(async ({ a, giao, don, cat, moApp }) => {
  await don('d1', { cut: { to: a.uid }, lines: HAI }); const g = await moApp(giao.cookie); await g.waitForSelector('[data-w="d1"] [data-q="1"]'); await g.fill('[data-w="d1"] [data-q="1"]', '28');
  await cat('d1', 'start', {}, a.cookie); await cat('d1', 'done', { real: [[9.5]] }, a.cookie);
  await g.waitForFunction(() => document.querySelector('[data-w="d1"] [data-q="0"]')?.value === '9,5'); assert.equal(await g.inputValue('[data-w="d1"] [data-q="1"]'), '28');
}));

test('CR-035 sau rà: đang mở màn chốt mà cắt xong thì điền số cắt thật, báo rõ; số chủ shop đã sửa thì giữ', () => shop(async ({ p, a, don, cat, go }) => {
  await don('d1', { cut: { to: a.uid } }); await cat('d1', 'start', {}, a.cookie);
  await go(); await p.click('#dv-open [data-dvo="d1"]'); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await cat('d1', 'done', { real: [[9.5]] }, a.cookie); await co(p, /Người cắt ghi[\s\S]*9,5 m/, '#dvn'); assert.equal(await p.evaluate(() => window.__kamy.SL[0].qty), '9,5');
  await p.evaluate(() => { window.__kamy.SL[0].qty = '10'; window.__kamy.renderBan(); }); assert.equal(await p.evaluate(() => window.__kamy.SL[0].qty), '10', 'chủ shop gõ lại 10 thì giữ 10');
}));

test('CR-035 sau rà: màn chốt đã sửa số thì số cắt thật về sau không đè', () => shop(async ({ p, a, don, cat, go }) => {
  await don('d1', { cut: { to: a.uid } }); await cat('d1', 'start', {}, a.cookie);
  await go(); await p.click('#dv-open [data-dvo="d1"]'); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await p.evaluate(() => { window.__kamy.SL[0].qty = '9'; window.__kamy.renderBan(); });
  await cat('d1', 'done', { real: [[9.5]] }, a.cookie); await co(p, /Người cắt ghi/, '#dvn'); assert.equal(await p.evaluate(() => window.__kamy.SL[0].qty), '9');
}));
