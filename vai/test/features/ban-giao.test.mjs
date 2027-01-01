// CR-019: màn Bàn giao. Báo hàng không giá, chốt thành phiếu bán hoặc phiếu chuyển, lịch sử, sao lưu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', CN = 'b1', T0 = Date.UTC(2026, 11, 1, 3);

/** Cửa hàng thật có đăng nhập: chủ shop mở app, một người giao gọi API. `fn({ p, u, s, ad, chu, giao, put })`. */
async function shop(fn, { crew = true } = {}) {
  const s = await startServer();
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const giao = crew ? await taoTk(s, ad, { username: 'giao1', role: 'shipper' }) : null;
    const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh Thử', addr: 'Số 9 đường Thử', phone: '0900000009' }], at: T0 });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000 });
    await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', at: 1 });
    await put('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 30, cost: 40000, unit: 'm', at: 2 });
    await put('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1 đường Thử', at: 1 });
    await put('partners', 'vc1', { kind: 'service', role: 'ship', name: 'Xe Chính', at: 1 });
    await put('moves', 'cu', { type: 'out', no: 'B-CU', partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', qty: 1, price: 70000, amt: 70000, cost: 40000, whole: 0, cuts: [] }], sub: 70000, disc: 0, total: 70000, cost: 40000, note: '', at: T0, by: 'Demo' });
    const app = await openApp(s.url, { cookie: chu.cookie, viewport: { width: 430, height: 900 } });
    try { await fn({ p: app.page, u: ui(app.page), s, ad, chu, giao, put }); assert.deepEqual(app.errors.filter(e => !/40[39]|requestfailed .*\/api\/events$/.test(e)), []); } finally { await app.close(); }
  } finally { await s.stop(); }
}

function ui(p) {
  const toast = re => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const closed = () => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
  return {
    toast, closed,
    home: () => p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()),
    go: async () => { await p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()); await p.click('#hdv'); await p.waitForSelector('#v-bangiao.on'); },
    lines: L => p.evaluate(L => { window.__kamy.SL = L.map(l => ({ fab: 'f1', color: 'Đen', mode: 'cut', qty: '', roll: '', sel: [], price: '', ...l })); window.__kamy.renderBan(); }, L),
    /** Báo hàng: `to` là id khách hoặc '@br:<nơi>'. */
    bao: async (to, L, { ship, who } = {}) => {
      await p.evaluate(() => document.querySelector('#nav [data-v="kho"]').click()); await p.click('#hdv'); await p.click('#dvnew');
      await p.waitForSelector('#v-ban.dv');
      if (to.startsWith('@br:')) await p.click('#bmode [data-bm="tr"]');
      await p.selectOption('#bpart', to);
      await ui(p).lines(L);
      if (ship) { await p.selectOption('#bx [data-trp]', 'vc1'); await p.fill('#bx [data-trs]', ship); }
      if (await p.locator('#dv-w').count()) await p.selectOption('#dv-w', who || '@shop');
      await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
    },
    deliv: (i = 0) => p.evaluate(i => Object.entries(window.__kamy.RAW.DL).sort((a, b) => a[1].at - b[1].at).map(([id, d]) => ({ ...d, id }))[i], i),
    left: id => p.evaluate(id => window.__kamy.RAW.RL[id].left, id),
    open: async id => { await p.click(`#v-bangiao [data-dvo="${id}"]`); await p.waitForSelector('#sh [data-dvw]'); },
    luu: async () => { await p.click('#bsave'); await p.waitForSelector('#sh [data-sv]'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb'); await p.click('#sh [data-x]'); await closed(); },
    so: () => p.evaluate(() => { const k = window.__kamy, x = k.pnl(0, Infinity); return { ton: Object.values(k.RAW.RL).map(r => r.left), no: k.balance('kh'), xe: k.balance('vc1'), quy: k.fundBal(), lai: JSON.parse(JSON.stringify(x)), chi: k.RAW.EX.map(e => [e.cat, e.amount, e.partner]) }; }),
  };
}
const buoc = async (s, id, act, args, cookie) => { const r = await api(s.url, '/api/deliv/' + id, { cookie, body: { act, ...args } }); assert.equal(r.status, 200, JSON.stringify(r.json)); return r; };

test('báo hàng: không có ô giá, kho và nợ chưa đổi, trang chủ đếm đơn; thiếu bên vận chuyển thì báo; bán vượt phần chờ giao được nhắc mà vẫn bán được', () => shop(async ({ p, u, giao }) => {
  const truoc = await u.so();
  await u.go();
  assert.match(await p.innerText('#dv-open'), /Không có đơn nào đang chờ/);
  await p.click('#dvnew'); await p.waitForSelector('#v-ban.dv');
  await u.lines([{ qty: '45', roll: 'r1' }]);
  assert.equal(await p.locator('#v-ban .lpr:visible, #v-ban .lps:visible, #bhold:visible').count(), 0, 'không có ô giá');
  assert.equal(await p.locator('#bpart option[value="@le"]').count(), 0);
  await p.click('#bsave');
  assert.match(await p.innerText('#v-ban'), /Chưa chọn khách hàng/);
  await p.selectOption('#bpart', 'kh');
  assert.deepEqual([await p.inputValue('#dv-p'), await p.inputValue('#dv-a')], ['0900000101', 'Số 1 đường Thử'], 'lấy sẵn theo khách');
  await p.fill('#bx [data-trs]', '150k'); await p.click('#bsave');
  assert.match(await p.innerText('#v-ban'), /vận chuyển/);
  assert.equal(await p.evaluate(() => Object.keys(window.__kamy.RAW.DL).length), 0);
  await p.selectOption('#bx [data-trp]', 'vc1');
  await p.fill('#dv-n', 'Gọi trước'); await p.selectOption('#dv-w', giao.uid);
  await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  const d = await u.deliv();
  assert.deepEqual([d.st, d.partner, d.ship, d.shipTo, d.phone, d.addr, d.note, d.who, d.lines[0].cuts], ['wait', 'kh', 150000, 'vc1', '0900000101', 'Số 1 đường Thử', 'Gọi trước', giao.uid, [{ roll: 'r1', qty: 45 }]]);
  assert.equal(JSON.stringify(d).includes('price'), false);
  assert.deepEqual(await u.so(), truoc, 'tồn, nợ, quỹ, lãi, chi phí y nguyên');
  assert.match(await p.innerText('#dv-open'), /Chờ giao \(1\)[\s\S]*Khách Thử[\s\S]*K01 Đen 45 m[\s\S]*Xe Chính/i);
  await u.home();
  assert.match(await p.innerText('#hdv'), /Bàn giao\s*1/);
  assert.match(await p.innerText('#v-kho'), /Đang chờ giao 45 m/);

  await p.evaluate(() => window.__kamy.go('ban'));
  await p.selectOption('#bpart', 'kh');
  await u.lines([{ qty: '40', price: '70000' }]);
  assert.match(await p.innerText('#v-ban'), /Lấy vào phần đang chờ giao của đơn khác \(45 m\)/);
  assert.equal(await p.locator('#v-ban.dv, #dvx:visible, #dvn:visible').count(), 0, 'bán bình thường trở lại như cũ');
  await u.luu();
  assert.equal(await u.left('r1') + await u.left('r2'), 40);
}));

test('chốt một bước khi shop không có người giao: mọi con số bằng phiếu bán thẳng cùng nội dung', async () => {
  const kq = [];
  const thang = shop(async ({ p, u }) => {
    await p.evaluate(() => window.__kamy.go('ban')); await p.selectOption('#bpart', 'kh');
    await u.lines([{ mode: 'roll', sel: ['r2'], price: '70000' }, { qty: '9', roll: 'r1', price: '70000' }]);
    await p.click('#bx [data-bxon="ship"]'); await p.selectOption('#bx [data-bxp="ship"]', 'vc1'); await p.fill('#bx [data-bxa="ship"]', '150k'); await p.click('#bx [data-bxpd="ship|0"]');
    await u.luu(); kq[0] = await u.so();
  }, { crew: false });
  const chot = shop(async ({ p, u }) => {
    await u.bao('kh', [{ mode: 'roll', sel: ['r2'] }, { qty: '10', roll: 'r1' }], { ship: '150k' });
    assert.equal(await p.locator('#dv-w').count(), 0, 'chưa có người giao thì không hiện ô chọn');
    await u.open((await u.deliv()).id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
    assert.equal(await p.inputValue('#v-ban .lpr input >> nth=0'), '70000', 'giá điền sẵn theo lần bán trước');
    await p.evaluate(() => { window.__kamy.SL[1].qty = '9'; window.__kamy.renderBan(); });
    await u.luu(); kq[1] = await u.so();
  }, { crew: false });
  await Promise.all([thang, chot]);
  assert.deepEqual(kq[1], kq[0]);
  assert.deepEqual([kq[0].ton, kq[0].xe], [[41, 0], 150000]);
});

test('người giao giao 8 trên 10 báo, chủ shop sửa 7: kho giảm đúng 7, chỗ lệch tô màu; trả lại thì kho đủ', () => shop(async ({ p, u, s, giao }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }], { who: giao.uid });
  const d = await u.deliv();
  await buoc(s, d.id, 'sent', { real: [[8]] }, giao.cookie);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 42);
  await p.waitForFunction(() => /Đã giao, chờ chủ shop chốt/i.test(document.querySelector('#dv-open').innerText));
  await u.open(d.id);
  assert.match(await p.innerText('#sh .dvtb .dvd'), /8 m/);
  await p.click('#sh [data-dvb="back"]'); await p.fill('#gt-w', 'Khách chưa nhận'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 50);
  assert.match(await p.innerText('#sh'), /Khách chưa nhận/, 'hộp đơn tự vẽ lại');
  await p.click('#sh [data-x]'); await u.closed();

  await buoc(s, d.id, 'sent', { real: [[8]] }, giao.cookie);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 42);
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  assert.match(await p.innerText('#dvn'), /báo 10, giao 8/);
  assert.equal(await p.isDisabled('#bpart'), true);
  assert.deepEqual(await p.evaluate(() => window.__kamy.SL.map(l => [l.mode, l.qty, l.roll])), [['cut', '8', 'r1']]);
  assert.equal(await p.evaluate(() => window.__kamy.RL.r1.left), 50, 'màn chốt thấy kho như trước khi giao');
  await p.evaluate(() => { window.__kamy.SL[0].qty = '7'; window.__kamy.renderBan(); });
  await u.luu();
  assert.equal(await u.left('r1'), 43);
  const x = await u.deliv(), m = await p.evaluate(id => window.__kamy.RAW.MV.find(m => m.id === id), x.move);
  assert.deepEqual([x.st, m.deliv, m.lines[0].qty, m.lines[0].price], ['done', d.id, 7, 70000], 'giá theo lần bán trước');
  assert.equal(await p.evaluate(() => window.__kamy.DVM), null);
}));

test('chốt bỏ hẳn một cây đã giao: cây đó về đủ kho; giữ lại đơn khi bấm bỏ', () => shop(async ({ p, u, s, giao }) => {
  await u.bao('kh', [{ mode: 'roll', sel: ['r1', 'r2'] }], { who: giao.uid });
  const d = await u.deliv();
  await buoc(s, d.id, 'sent', { real: [[50, 30]] }, giao.cookie);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r2.left === 0);
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  assert.deepEqual(await p.evaluate(() => window.__kamy.SL.map(l => [l.mode, l.sel])), [['roll', ['r1', 'r2']]]);
  await p.click('#dvn [data-dvq]'); await p.click('#ov2 [data-y], #sh2 [data-y]'); await p.waitForSelector('#v-bangiao.on');
  assert.deepEqual([(await u.deliv()).st, await p.evaluate(() => window.__kamy.RL.r1.left)], ['sent', 0]);
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await p.evaluate(() => { window.__kamy.SL[0].sel = ['r1']; window.__kamy.renderBan(); });
  await u.luu();
  assert.deepEqual([await u.left('r1'), await u.left('r2')], [0, 30]);
}));

test('máy khác vừa hủy đơn đang chốt: màn Bán vải bỏ phần đang mở và nói rõ, không lưu phiếu', () => shop(async ({ p, u, s, chu }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }]);
  const d = await u.deliv();
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await buoc(s, d.id, 'cancel', { why: 'Khách thôi' }, chu.cookie);
  await u.toast(/vừa được thay đổi ở máy khác/);
  assert.deepEqual([await p.evaluate(() => window.__kamy.DVM), await p.evaluate(() => window.__kamy.SL.some(l => l.fab)), await u.left('r1')], [null, false, 50]);
}));

test('sửa đơn chờ giao, giao cho người khác, hủy đơn', () => shop(async ({ p, u, giao }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }], { ship: '100k' });
  let d = await u.deliv();
  assert.match(await p.innerText('#dv-open'), /Shop tự giao \(1\)/i);
  await u.open(d.id); await p.selectOption('#dv-as', giao.uid); await u.toast(/giao cho/);
  await p.waitForFunction(() => /Giao cho/.test(document.querySelector('#sh .dvh')?.innerText || ''));
  await p.click('#sh [data-dvb="edit"]'); await p.waitForSelector('#v-ban.dv');
  assert.deepEqual([await p.inputValue('#bpart'), await p.inputValue('#bx [data-trs]'), await p.inputValue('#dv-w')], ['kh', '100.000', giao.uid]);
  await p.evaluate(() => { window.__kamy.SL[0].qty = '12,5'; window.__kamy.renderBan(); });
  await p.click('#bsave'); await p.waitForSelector('#v-bangiao.on');
  d = await u.deliv();
  assert.deepEqual([d.lines[0].cuts[0].qty, d.who, d.hist.map(h => h.act)], [12.5, giao.uid, ['new', 'assign', 'edit']]);
  await u.open(d.id); await p.click('#sh [data-dvb="cancel"]'); await p.fill('#gt-w', 'Khách thôi'); await p.click('#sh2 [data-y]');
  await p.waitForFunction(() => Object.values(window.__kamy.RAW.DL)[0].st === 'cancel');
  await p.click('#sh [data-x]'); await u.closed();
  await p.click('#dvtab [data-dvt="hist"]');
  assert.match(await p.innerText('#dvlist'), /Đã hủy[\s\S]*Khách thôi/);
}));

test('đơn đi chi nhánh: người giao xong là có phiếu chuyển chờ duyệt, giống phiếu lập ở Bán vải; mỗi nơi chỉ thấy đơn của mình', () => shop(async ({ p, u, s, giao }) => {
  await p.evaluate(() => window.__kamy.go('ban')); await p.click('#bmode [data-bm="tr"]'); await p.selectOption('#bpart', '@br:' + CN);
  await u.lines([{ qty: '10', roll: 'r1' }]); await p.selectOption('#bx [data-trp]', 'vc1'); await p.fill('#bx [data-trs]', '150k'); await p.click('#bx [data-trm="debt"]');
  await u.luu();
  await u.bao('@br:' + CN, [{ qty: '10', roll: 'r1' }], { ship: '150k', who: giao.uid });
  const d = await u.deliv();
  assert.deepEqual([d.dest, d.partner, d.phone, d.addr], [CN, undefined, '0900000009', 'Số 9 đường Thử']);
  await buoc(s, d.id, 'sent', { real: [[10]] }, giao.cookie);
  await p.waitForFunction(() => window.__kamy.RAW.MV.filter(m => m.type === 'tr').length === 2);
  const [a, b] = await p.evaluate(() => window.__kamy.RAW.MV.filter(m => m.type === 'tr').sort((a, b) => a.at - b.at));
  const bo = ({ id, no, at, by, deliv, ...m }) => m;
  assert.deepEqual(bo(b), bo(a)); assert.equal(b.deliv, d.id);
  assert.equal(await u.left('r1'), 30);
  assert.equal(await p.evaluate(() => window.__kamy.pnl(0, Infinity).rev), 70000, 'chuyển hàng không phải doanh thu');
  await p.evaluate(b => window.__kamy.brSet(b), CN); await p.waitForFunction(b => window.__kamy.BR === b, CN);
  await u.home();
  assert.match(await p.innerText('#trn-kho .red'), /2 đơn chuyển hàng mới cần duyệt/);
  assert.doesNotMatch(await p.innerText('#hdv'), /Bàn giao\s*\d/, 'chi nhánh không đếm đơn của cửa hàng chính');
  await p.click('#hdv'); await p.click('#dvtab [data-dvt="hist"]');
  assert.match(await p.innerText('#dvlist'), /Chưa có đơn nào/);
}));

test('chốt đơn chi nhánh ở Bán vải: ra phiếu chuyển có tên đơn, không ra phiếu bán', () => shop(async ({ p, u }) => {
  await u.bao('@br:' + CN, [{ mode: 'roll', sel: ['r2'] }]);
  const d = await u.deliv();
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  assert.equal(await p.isVisible('#bmode'), false);
  await u.luu();
  const x = await u.deliv(), m = await p.evaluate(id => window.__kamy.RAW.MV.find(m => m.id === id), x.move);
  assert.deepEqual([x.st, m.type, m.to, m.deliv, m.lines[0].whole, await u.left('r2')], ['done', 'tr', CN, d.id, 1, 0]);
}));

test('lịch sử: đơn bàn giao, bán thẳng, chuyển thẳng chung danh sách; phiếu hủy thì ghi rõ, khôi phục thì trở lại', () => shop(async ({ p, u }) => {
  await p.evaluate(() => window.__kamy.go('ban')); await p.selectOption('#bpart', 'kh'); await u.lines([{ qty: '5', roll: 'r1', price: '70000' }]); await u.luu();
  await p.click('#bmode [data-bm="tr"]'); await p.selectOption('#bpart', '@br:' + CN); await u.lines([{ qty: '4', roll: 'r1' }]); await u.luu();
  await u.bao('kh', [{ qty: '10', roll: 'r1' }]);
  const d = await u.deliv();
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  await p.evaluate(() => { window.__kamy.SL[0].qty = '7'; window.__kamy.renderBan(); }); await u.luu();
  const ds = async () => { await u.go(); await p.click('#dvtab [data-dvt="hist"]'); await p.click('#dvper [data-p="all"]'); return p.innerText('#dvlist'); }; // phiếu mẫu B-CU có ngày cố định, lọc Tháng này thì sang tháng là mất
  let t = await ds();
  assert.match(t, /Đã xong[\s\S]*báo K01 Đen 10 m → chốt K01 Đen 7 m[\s\S]*Chuyển thẳng[\s\S]*Bán thẳng/);
  assert.equal((t.match(/Bán thẳng/g) || []).length, 2, 'phiếu của đơn không hiện thêm lần nữa');
  await u.open(d.id); await p.click('#sh [data-dvb="slip"]');
  await p.click('#sh [data-dvo]'); await p.waitForSelector('#sh [data-dvw]'); await p.click('#sh [data-dvb="slip"]');
  await p.click('#sh [data-cancel]'); await p.fill('#gt-w', 'Nhầm'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await u.toast(/Đã hủy phiếu/);
  assert.match(await ds(), /Đã xong phiếu đã hủy/);
  assert.equal(await u.left('r1'), 41);
  await u.open(d.id); await p.click('#sh [data-dvb="slip"]'); await p.click('#sh [data-back]');
  await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => /Đã khôi phục phiếu/.test(document.querySelector('#sh')?.textContent || ''));
  assert.doesNotMatch(await ds(), /phiếu đã hủy/);
  assert.equal(await u.left('r1'), 34);
}));

test('sao lưu rồi khôi phục: đơn còn đủ, kho không trừ thêm', () => shop(async ({ p, u, s, ad, giao }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }], { who: giao.uid });
  const d = await u.deliv();
  await buoc(s, d.id, 'sent', { real: [[8]] }, giao.cookie);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 42);
  const x = await u.deliv(), { id, ...data } = x;
  const luu = await p.evaluate(() => window.__kamy.bkData());
  assert.deepEqual(luu.deliv[id], data, 'file sao lưu có đơn bàn giao');
  for (const op of [{ type: 'del' }, { type: 'set', data }]) {
    const r = await api(s.url, '/api/batch', { cookie: ad, body: { ops: [{ c: 'deliv', id, raw: 1, ...op }] } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
  }
  await p.waitForTimeout(300);
  assert.deepEqual([await u.deliv(), await u.left('r1')], [x, 42]);
}));

test('đang báo hàng mà tải lại trang: phần đã nhập còn nguyên và vẫn là báo hàng, không thành phiếu bán', () => shop(async ({ p, u }) => {
  await u.go(); await p.click('#dvnew'); await p.waitForSelector('#v-ban.dv');
  await p.selectOption('#bpart', 'kh'); await u.lines([{ qty: '10', roll: 'r1' }]); await p.fill('#dv-n', 'Gọi trước');
  await p.waitForTimeout(1500);
  await p.reload(); await p.waitForFunction(() => window.__kamy?.loaded); await p.waitForFunction(() => window.__kamy.DVM?.m === 'new');
  await p.evaluate(() => window.__kamy.go('ban')); await p.waitForSelector('#v-ban.dv');
  assert.deepEqual([await p.inputValue('#bpart'), await p.inputValue('#dv-n'), await p.evaluate(() => window.__kamy.SL[0].qty)], ['kh', 'Gọi trước', '10']);
}));

test('người bán hàng: báo hàng và hủy đơn mình lập được, không thấy nút chốt, lập xong thì không đổi người giao được', () => shop(async ({ s, ad }) => {
  const ban = await taoTk(s, ad, { username: 'banhang' });
  const app = await openApp(s.url, { cookie: ban.cookie, viewport: { width: 375, height: 800 } }), p = app.page, u = ui(p);
  try {
    await u.bao('kh', [{ qty: '10', roll: 'r1' }]);
    const d = await u.deliv();
    assert.deepEqual([d.by, d.who, d.shop], ['banhang', '', 1]);
    await u.open(d.id);
    assert.equal(await p.locator('#sh [data-dvb="close"], #dv-as').count(), 0);
    assert.equal(await p.locator('#sh [data-dvb="cancel"]').count(), 1);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); }
}));

test('chốt sau khi hàng khác quay về cây đó: vẫn điền đúng số đã giao, không thành cả cây', () => shop(async ({ p, u, s, giao, put }) => {
  const cay = left => put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left, cost: 40000, unit: 'm', at: 1 });
  await cay(40); await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 40);
  await u.bao('kh', [{ mode: 'roll', sel: ['r1'] }], { who: giao.uid });
  const d = await u.deliv();
  await buoc(s, d.id, 'sent', { real: [[40]] }, giao.cookie); await cay(10);
  await p.waitForFunction(() => window.__kamy.RAW.RL.r1.left === 10);
  await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc');
  assert.deepEqual(await p.evaluate(() => window.__kamy.SL.map(l => [l.mode, l.qty, l.roll])), [['cut', '40', 'r1']]);
  await u.luu(); assert.equal(await u.left('r1'), 10);
}));

test('sửa đơn, đổi sang khách khác: điện thoại, địa chỉ theo khách mới; chỗ tự gõ thì giữ', () => shop(async ({ p, u, put }) => {
  await put('partners', 'kh2', { kind: 'customer', name: 'Khách Hai', phone: '0900000202', addr: 'Số 2 đường Thử', at: 1 });
  await u.bao('kh', [{ qty: '10', roll: 'r1' }]);
  await u.open((await u.deliv()).id); await p.click('#sh [data-dvb="edit"]'); await p.waitForSelector('#v-ban.dv');
  await p.fill('#dv-a', 'Kho riêng của khách'); await p.selectOption('#bpart', 'kh2');
  assert.deepEqual([await p.inputValue('#dv-p'), await p.inputValue('#dv-a')], ['0900000202', 'Kho riêng của khách']);
}));

test('đang báo hàng hoặc chốt đơn mà bán từ Kho, từ trang khách: hỏi trước, không lẫn vào đơn', () => shop(async ({ p, u }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }]);
  const d = await u.deliv(), mo = async () => { await u.go(); await u.open(d.id); await p.click('#sh [data-dvb="close"]'); await p.waitForSelector('#v-ban.dvc'); await u.home(); };
  const loi = {
    'lệnh ở ô Kho': async () => { await p.fill('#kq', 'bán K01 đen 5'); await p.click('.bar.cmd[data-kind="k"] .go'); },
    'nút Bán ở mã vải': async () => { await p.click('#klist [data-fab="f1"]'); await p.click('#sh [data-sell]'); },
    'nút Bán ở trang khách': async () => { await p.evaluate(() => window.__kamy.partnerView('kh')); await p.click('#sh [data-sell]'); },
  };
  for (const [ten, lam] of Object.entries(loi)) {
    await mo(); await lam(); await p.waitForSelector('#sh2 [data-n]');
    await p.click('#sh2 [data-n]'); await p.waitForTimeout(150);
    assert.deepEqual(await p.evaluate(() => [window.__kamy.DVM?.m, window.__kamy.SL.map(l => l.qty)]), ['close', ['10']], ten + ': không thì giữ nguyên');
    await p.evaluate(() => document.querySelector('#ov')?.classList.contains('on') && document.querySelector('#sh [data-x]')?.click());
    await u.home(); await lam(); await p.click('#sh2 [data-y]'); await p.waitForSelector('#v-ban.on');
    await p.waitForFunction(() => window.__kamy.DVM === null);
    assert.equal(await p.locator('#v-ban.dv, #v-ban.dvc').count(), 0, ten);
    await p.waitForTimeout(150); await p.evaluate(() => { window.__kamy.SL = [{ fab: '', color: '', mode: 'cut', qty: '', sel: [], roll: '', price: '' }]; window.__kamy.renderBan(); });
  }
  assert.equal((await u.deliv()).st, 'wait');
}));

test('khách, bên vận chuyển đang có trong đơn thì không xóa được', () => shop(async ({ p, u }) => {
  await u.bao('kh', [{ qty: '10', roll: 'r1' }], { ship: '100k' });
  await p.evaluate(() => window.__kamy.partnerView('vc1')); await p.click('#sh [data-del]');
  await u.toast(/không xóa được/);
}));
