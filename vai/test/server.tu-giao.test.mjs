// CR-021: phải chọn người giao; người giao, nhân viên bán hàng tự giao thì lập đơn thẳng vào "Chờ xác nhận". CR-020: xóa hết, tự xóa tin nhắn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const L = (qty = 10, roll = 'c1', o = {}) => ({ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll, qty, ...o }] });
async function shop(fn) {
  const s = await startServer();
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const [ban, kho, g1, cat] = await Promise.all([taoTk(s, ad, { username: 'banhang' }), taoTk(s, ad, { username: 'thukho', role: 'stock' }), taoTk(s, ad, { username: 'giao1', role: 'shipper' }), taoTk(s, ad, { username: 'cat1', role: 'cutter' })]);
    const goi = (ops, ck) => api(s.url, '/api/batch', { cookie: ck, body: { ops } });
    const set = async (c, id, data, more) => { const r = await goi([{ type: 'set', c, id, data, ...more }], ad); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    await set('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Một' }] });
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000, price: 60000 });
    await set('rolls', 'c1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000 });
    await set('rolls', 'c2', { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 30, cost: 40000 });
    await set('rolls', 'x1', { fab: 'f1', color: 'Đen', n: 9, len: 20, left: 20, cost: 40000, br: 'b1' });
    await set('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1 đường Thử', ob: 5000000 });
    await set('partners', 'ncc', { kind: 'supplier', name: 'Nhà Cung Cấp' });
    const db = (c) => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    const buoc = (id, act, args, ck) => api(s.url, '/api/deliv/' + id, { cookie: ck, body: { act, ...args } });
    const bao = (id, o, ck) => goi([{ type: 'set', c: 'deliv', id, data: { partner: 'kh', lines: [L()], ...o } }], ck);
    const don = (b, ck) => api(s.url, '/api/chat-clean', { cookie: ck, body: b });
    await fn({ s, ad, chu, ban, kho, g1, cat, goi, set, db, buoc, bao, don });
  } finally { await s.stop(); }
}

test('báo hàng phải chọn người giao hoặc Shop tự giao; nhân viên bán chọn được lúc lập, không đổi được sau đó', () => shop(async ({ chu, ban, g1, db, bao, buoc }) => {
  for (const ck of [chu.cookie, ban.cookie]) { const r = await bao('d0', {}, ck); assert.deepEqual([r.status, r.json.error], [400, 'giao-chon']); }
  assert.equal((await bao('d1', { who: g1.uid }, ban.cookie)).status, 200); assert.deepEqual([db('deliv').d1.who, db('deliv').d1.whoName], [g1.uid, 'giao1']);
  assert.equal((await bao('d2', { who: '@shop' }, ban.cookie)).status, 200); assert.deepEqual([db('deliv').d2.who, db('deliv').d2.shop], ['', 1]);
  assert.equal((await bao('d1', { who: '@shop', note: 'mới' }, ban.cookie)).status, 200); assert.deepEqual([db('deliv').d1.who, db('deliv').d1.shop, db('deliv').d1.note], [g1.uid, undefined, 'mới']);
  assert.equal((await bao('d2', { who: '', note: 'x' }, ban.cookie)).status, 200); assert.equal(db('deliv').d2.shop, 1);
  assert.equal((await buoc('d1', 'assign', { to: '@shop' }, ban.cookie)).status, 403);
  assert.equal((await buoc('d1', 'assign', { to: '@shop' }, chu.cookie)).status, 200); assert.deepEqual([db('deliv').d1.who, db('deliv').d1.shop], ['', 1]);
  assert.equal((await buoc('d1', 'assign', { to: g1.uid }, chu.cookie)).status, 200); assert.equal(db('deliv').d1.shop, undefined);
}));

test('người giao tự lập đơn: kho trừ ngay, chờ chủ shop xác nhận, không sinh việc cắt; hủy thì hàng về kho', () => shop(async ({ g1, chu, db, buoc }) => {
  const r = await buoc('s1', 'self', { partner: 'kh', lines: [L(12.5), L(30, 'c2', { whole: 1 })], note: 'Giao tối', shipTo: 'x', ship: 9, price: 5 }, g1.cookie);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const d = db('deliv').s1;
  assert.deepEqual([d.st, d.who, d.whoName, d.by, d.partner, d.phone, d.addr, d.note, d.ship, d.shipTo, d.price, d.shop], ['sent', g1.uid, 'giao1', 'giao1', 'kh', '0900000101', 'Số 1 đường Thử', 'Giao tối', 0, '', undefined, undefined]);
  assert.deepEqual(d.hist.map((h) => h.act), ['self']); assert.deepEqual(d.real, d.lines); assert.match(d.no, /^BG/);
  assert.deepEqual([db('rolls').c1.left, db('rolls').c2.left], [37.5, 0]); assert.deepEqual([db('cutjobs'), db('moves')], [{}, {}]);
  assert.match(Object.values(db('chat')).at(-1).text, /^Tự giao BG/);
  assert.equal((await buoc('s1', 'self', { partner: 'kh', lines: [L()] }, g1.cookie)).status, 409, 'bấm hai lần không trừ kho hai lần');
  assert.equal((await buoc('s1', 'cancel', { why: 'Sai khách' }, chu.cookie)).status, 200); assert.deepEqual([db('rolls').c1.left, db('rolls').c2.left], [50, 30]);
}));

test('nhân viên bán tự giao được; thủ kho, người cắt, chủ shop thì không; sai khách, thiếu hàng, đơn đi chi nhánh thì không ghi gì', () => shop(async ({ ban, kho, cat, chu, g1, db, buoc }) => {
  assert.equal((await buoc('s1', 'self', { partner: 'kh', lines: [L()] }, ban.cookie)).status, 200); assert.deepEqual([db('deliv').s1.who, db('deliv').s1.st], [ban.uid, 'sent']);
  for (const ck of [kho.cookie, cat.cookie, chu.cookie]) assert.equal((await buoc('s2', 'self', { partner: 'kh', lines: [L()] }, ck)).status, 403);
  for (const [b, e] of [[{ partner: 'ncc', lines: [L()] }, 'giao-to'], [{ partner: 'la', lines: [L()] }, 'giao-to'], [{ dest: 'b1', lines: [L()] }, 'giao-to'], [{ partner: 'kh', lines: [L(41)] }, 'giao-stock'], [{ partner: 'kh', lines: [L(5, 'x1')] }, 'giao-stock'], [{ partner: 'kh', lines: [] }, 'invalid-argument'], [{ partner: '__proto__', lines: [L()] }, 'giao-to']])
    assert.equal((await buoc('s2', 'self', b, g1.cookie)).json.error, e, JSON.stringify(b));
  assert.equal(db('deliv').s2, undefined); assert.equal(db('rolls').c1.left, 40);
  const r = await buoc('s1', 'back', { why: 'Sửa số' }, chu.cookie); assert.equal(r.status, 200); assert.deepEqual([db('deliv').s1.st, db('deliv').s1.who, db('rolls').c1.left], ['wait', '', 50]);
  assert.deepEqual(db('cutjobs'), {});
}));

test('người giao gõ tên khách mới: tạo khách cùng gói; trùng tên ở nơi nào cũng không nhận; nhân viên bán không đi đường này', () => shop(async ({ g1, ban, db, buoc }) => {
  assert.equal((await buoc('s1', 'self', { newName: ' Chị  Mới ', phone: '0900000202', lines: [L()] }, g1.cookie)).status, 200);
  const d = db('deliv').s1, p = db('partners')[d.partner]; assert.deepEqual([p.kind, p.name, p.phone], ['customer', 'Chị Mới', '0900000202']);
  assert.deepEqual([(await buoc('s2', 'self', { newName: 'khách thử', lines: [L()] }, g1.cookie)).json.error, (await buoc('s2', 'self', { newName: '  ', lines: [L()] }, g1.cookie)).json.error], ['dup-name', 'giao-to']);
  assert.equal((await buoc('s2', 'self', { newName: 'Anh Khác', lines: [L()] }, ban.cookie)).json.error, 'giao-to');
  assert.equal((await buoc('s2', 'self', { newName: 'Anh Khác', lines: [L(99)] }, g1.cookie)).json.error, 'giao-stock');
  assert.equal(Object.values(db('partners')).filter((x) => x.kind === 'customer').length, 2, 'đơn hỏng thì không tạo khách');
}));

test('danh sách để lập đơn: chỉ người giao lấy được; không giá, giá vốn, nợ, điện thoại, nhà cung cấp', () => shop(async ({ s, g1, ban, cat }) => {
  const get = (ck) => api(s.url, '/api/deliv-form', { cookie: ck, method: 'GET' });
  for (const u of [ban, cat]) assert.equal((await get(u.cookie)).status, 403);
  const r = await get(g1.cookie); assert.equal(r.status, 200);
  assert.deepEqual(r.json.customers, [{ id: 'kh', name: 'Khách Thử', br: '' }]);
  assert.deepEqual(r.json.places, [{ id: '', name: 'Cửa hàng chính' }, { id: 'b1', name: 'Chi nhánh Một' }]);
  assert.deepEqual(r.json.rolls.find((x) => x.id === 'c1'), { id: 'c1', br: '', fab: 'f1', name: 'K01 Kate', color: 'Đen', roll: 'Lô L1 · cây 1', left: 50, unit: 'm' });
  assert.doesNotMatch(JSON.stringify(r.json), /40000|60000|5000000|0900|Cung Cấp/);
}));

test('xóa hết tin nhắn: chủ shop, admin; đơn, kho giữ nguyên, nhật ký ghi số tin', () => shop(async ({ chu, ban, g1, goi, db, bao, don }) => {
  await bao('d1', { who: g1.uid }, chu.cookie); for (const i of [1, 2]) await goi([{ type: 'set', c: 'chat', id: 't' + i, data: { text: 'tin ' + i } }], ban.cookie);
  const cu = [db('deliv'), db('rolls')];
  for (const ck of [ban.cookie, g1.cookie]) assert.equal((await don({ act: 'all' }, ck)).status, 403);
  assert.equal(Object.keys(db('chat')).length, 3); assert.equal((await don({ act: 'all' }, chu.cookie)).status, 200);
  assert.deepEqual(db('chat'), {}); assert.deepEqual([db('deliv'), db('rolls')], cu);
  assert.ok(Object.values(db('logs')).some((l) => l.act === 'chat' && /Xóa hết 3 tin/.test(l.what) && l.by === 'chushop'));
}));

test('tự xóa theo ngày: đặt hạn là xóa ngay tin quá hạn, khởi động lại cũng xóa; hạn 0 thì không xóa', async () => {
  await shop(async ({ s, ad, chu, ban, set, db, don }) => {
    const cu = (id, ngay) => set('chat', id, { text: id, by: 'x', byId: 'y', role: 'sales', at: Date.now() - ngay * 864e5 }, { raw: 1 });
    await cu('a', 8); await cu('b', 6); await cu('c', 0);
    for (const days of [2, -1, '7', null]) assert.equal((await don({ act: 'keep', days }, chu.cookie)).status, 400);
    assert.equal((await don({ act: 'keep', days: 7 }, ban.cookie)).status, 403);
    assert.equal((await don({ act: 'keep', days: 7 }, chu.cookie)).status, 200); assert.deepEqual(Object.keys(db('chat')).sort(), ['b', 'c']); assert.equal(db('settings').chat.keep, 7);
    await cu('d', 9); const s2 = await startServer({ seedDir: s.dataDir + "/db" });
    try { const den = Date.now() + 5000; let con; do { con = Object.keys(JSON.parse(fs.readFileSync(s2.dataDir + '/db/chat.json', 'utf8'))).sort().join(); if (con !== 'b,c') await new Promise((r) => setTimeout(r, 100)); } while (con !== 'b,c' && Date.now() < den); assert.equal(con, 'b,c'); } finally { await s2.stop(); }
    assert.equal((await don({ act: 'keep', days: 0 }, chu.cookie)).status, 200); await cu('e', 400); await don({ act: 'keep', days: 0 }, chu.cookie); assert.ok(db('chat').e);
  });
});

test('mã gửi lên sai kiểu thì bị từ chối 400, không trừ kho; tin tự động ghi đúng tên khách mới', () => shop(async ({ g1, ban, db, buoc, bao }) => {
  const xau = [{ partner: ['kh'], lines: [L()] }, { partner: { toString: 1 }, lines: [L()] }, { partner: 'kh', lines: [{ ...L(), fab: { toString: 1 } }] }, { partner: 'kh', lines: [{ ...L(), fab: ['f1'] }] }, { partner: 'kh', lines: [{ ...L(), cuts: [{ roll: { toString: 1 }, qty: 1 }] }] }, { partner: 'kh', lines: [{ ...L(), cuts: [{ roll: ['c1'], qty: 1 }] }] }];
  for (const b of xau) { for (const u of [g1, ban]) assert.equal((await buoc('s9', 'self', b, u.cookie)).status, 400, JSON.stringify(b)); assert.equal((await bao('s9', { ...b, who: '@shop' }, ban.cookie)).status, 400, JSON.stringify(b)); }
  assert.deepEqual([db('deliv').s9, db('rolls').c1.left], [undefined, 50]);
  assert.equal((await buoc('s1', 'self', { newName: 'Chị Mới', lines: [L()] }, g1.cookie)).status, 200);
  assert.match(Object.values(db('chat')).at(-1).text, /Chị Mới/);
}));

test('đơn tự giao bị trả lại rồi sửa số: không sinh việc cắt, người giao bấm Hoàn thành được; chủ shop chọn người cắt thì có', () => shop(async ({ g1, cat, chu, db, buoc, goi }) => {
  await buoc('s1', 'self', { partner: 'kh', lines: [L(12)] }, g1.cookie); await buoc('s1', 'back', { why: 'Sai số' }, chu.cookie);
  const sua = (o) => goi([{ type: 'set', c: 'deliv', id: 's1', data: { ...db('deliv').s1, lines: [L(13)], ...o } }], chu.cookie);
  assert.equal((await sua({})).status, 200); assert.deepEqual(db('cutjobs'), {});
  assert.equal((await buoc('s1', 'sent', { real: [[13]] }, g1.cookie)).status, 200); assert.equal(db('rolls').c1.left, 37);
  await buoc('s1', 'back', { why: 'Cắt thêm' }, chu.cookie); assert.equal((await sua({ lines: [L(14)], cut: { to: cat.uid } })).status, 200); assert.equal(db('cutjobs').s1.who, cat.uid);
}));

test('danh sách lập đơn kèm tổng đang giữ, đang chờ giao theo vải màu từng nơi; không lộ khách, giá, cọc', () => shop(async ({ s, g1, chu, set, bao, buoc }) => {
  await set('holds', 'h1', { partner: 'kh', status: 'open', lines: [{ fab: 'f1', color: 'Đen', qty: 12, price: 61234 }], dep: 98765, note: 'BIMAT', at: 1 });
  await set('holds', 'h2', { partner: 'kh', status: 'cancel', lines: [{ fab: 'f1', color: 'Đen', qty: 7 }], at: 1 });
  await set('holds', 'h3', { partner: 'kh', status: 'open', br: 'b1', lines: [{ fab: 'f1', color: 'Đen', qty: 3 }], at: 1 });
  await bao('d1', { who: '@shop', lines: [L(10.5)] }, chu.cookie); await bao('d2', { who: '@shop', lines: [L(4)] }, chu.cookie); await buoc('d2', 'cancel', { why: 'x' }, chu.cookie);
  await buoc('s1', 'self', { partner: 'kh', lines: [L(2)] }, g1.cookie);
  const r = await api(s.url, '/api/deliv-form', { cookie: g1.cookie });
  assert.deepEqual(r.json.busy.sort((a, b) => a.q - b.q), [{ br: 'b1', fab: 'f1', color: 'Đen', q: 3 }, { br: '', fab: 'f1', color: 'Đen', q: 22.5 }]);
  assert.doesNotMatch(JSON.stringify(r.json), /61234|98765|BIMAT/);
}));

// CR-024: kênh bán trên đơn giao; danh sách tồn cho người giao có khổ vải, danh sách kênh; vẫn không giá.
test('kênh bán: người giao tự lập đơn, báo hàng đều lưu kênh (cắt 40 chữ); danh sách tồn có kênh, không khổ (CR-025), không giá', () => shop(async ({ s, g1, ban, set, db, buoc, bao }) => {
  assert.equal((await buoc('s1', 'self', { partner: 'kh', lines: [L()], chan: 'Zalo' }, g1.cookie)).status, 200); assert.equal(db('deliv').s1.chan, 'Zalo');
  assert.equal((await bao('d1', { who: '@shop', chan: 'x'.repeat(60) }, ban.cookie)).status, 200); assert.equal(db('deliv').d1.chan, 'x'.repeat(40));
  assert.equal((await bao('d2', { who: '@shop', chan: 5 }, ban.cookie)).status, 200); assert.equal(db('deliv').d2.chan, undefined);
  await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', width: '1m6', colors: ['Đen'], cost: 40000, price: 60000 });
  let r = await api(s.url, '/api/deliv-form', { cookie: g1.cookie, method: 'GET' });
  assert.equal('width' in r.json.rolls.find((x) => x.id === 'c2'), false); // CR-025: bỏ khổ
  assert.deepEqual(r.json.chans, ['Tại shop', 'Zalo', 'Facebook', 'TikTok', 'Shopee', 'Khác']);
  await set('settings', 'shop', { name: 'Shop', chans: ['Tại shop', 'Live'], liqh: 'abc' });
  r = await api(s.url, '/api/deliv-form', { cookie: g1.cookie, method: 'GET' });
  assert.deepEqual(r.json.chans, ['Tại shop', 'Live']); assert.doesNotMatch(JSON.stringify(r.json), /40000|60000|abc/);
}));
