// CR-034: vai Quản lý, Kế toán, Chỉ xem kho. Gọi thẳng API, không qua giao diện.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const PIN = '2468';
/** Mở /api/events, gom mọi chữ server gửi xuống. */
async function nghe(s, cookie) {
  const ac = new AbortController(), r = await fetch(s.url + '/api/events', { headers: { cookie }, signal: ac.signal }), o = { raw: '', dong: () => ac.abort() };
  (async () => { try { for await (const b of r.body.pipeThrough(new TextDecoderStream())) o.raw += b; } catch {} })();
  o.evs = () => o.raw.split('\n\n').map((x) => [/^event: (.*)$/m.exec(x)?.[1], /^data: (.*)$/m.exec(x)?.[1]]).filter((x) => x[0]).map(([ev, d]) => ({ ev, data: JSON.parse(d) }));
  o.doi = async (dk) => { for (let i = 0; i < 80; i++) { if (o.raw.endsWith('\n\n') && dk(o.evs())) return o.evs().at(-1).data; await new Promise((x) => setTimeout(x, 50)); } throw new Error('chờ quá lâu'); };
  await o.doi((e) => e.length); return o;
}
async function shop(fn) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const ghi = (ck, c, id, data) => api(s.url, '/api/set', { cookie: ck, body: { c, id, data } }), xoa = (ck, c, id) => api(s.url, '/api/delete', { cookie: ck, body: { c, id } });
    const ok = async (c, id, data) => { const r = await ghi(ad, c, id, data); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    await ok('settings', 'shop', { name: 'Shop thử', phone: 'BIMAT-dt', bank: 'BIMAT-nganhang', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await ok('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Một', addr: 'BIMAT-diachi' }] });
    await ok('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 777001, price: 60000, priceSi: 777002, note: 'BIMAT-vai', imgs: ['local/vai.jpg'], min: 5, locs: { '': 'Kệ A' } });
    await ok('fabrics', 'f2', { code: 'K02', name: 'BIMAT-dung', unit: 'm', colors: [], cost: 777001, price: 1, off: 5 });
    await ok('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 40, cost: 777003, unit: 'm', at: 1, src: 'BIMAT-phieu' });
    await ok('partners', 'kh', { kind: 'customer', name: 'BIMAT-khach', at: 1 });
    await ok('moves', 'm1', { type: 'out', no: 'BIMAT-so', partner: 'kh', total: 777004, at: 1, lines: [{ fab: 'f1', color: 'Đen', qty: 10, price: 60000, amt: 600000, cost: 777003, cuts: [{ roll: 'r1', qty: 10 }] }] });
    await ok('payments', 'p1', { partner: 'kh', dir: 'in', amount: 777005, method: 'cash', at: 1, move: 'm1' });
    await fn({ s, ad, chu, ghi, xoa, ok, tk: (username, role, by = chu.cookie) => taoTk(s, by, { username, role }), nghe: async (ck) => { const n = await nghe(s, ck); mo.push(n); return n; }, pin: (ck) => api(s.url, '/api/pin', { cookie: ck, body: { pin: PIN } }) });
  } finally { mo.forEach((n) => n.dong()); await s.stop(); }
}
const PHIEU = (type, o = {}) => ({ type, no: 'X' + type, partner: 'kh', total: 60000, sub: 60000, at: 2, by: 'A', lines: [{ fab: 'f1', color: 'Đen', qty: 1, price: 60000, amt: 60000, cost: 1, cuts: [{ roll: 'r1', qty: 1 }] }], ...o });

test('quản lý: làm việc cửa hàng như chủ shop, mọi API tài khoản trả 403', () => shop(async ({ s, ad, chu, tk, ghi, xoa, pin }) => {
  const ql = await tk('quanly', 'manager'), nv = await tk('banhang', 'sales'), ck = ql.cookie, g = (p, body) => api(s.url, '/api/accounts' + p, { cookie: ck, body });
  const me = (await api(s.url, '/api/me', { cookie: ck })).json;
  assert.deepEqual([me.role, me.admin, me.owner, me.accounts, me.member], ['manager', false, true, false, true]);
  assert.equal((await g('')).status, 403);
  for (const role of ['owner', 'manager', 'sales', 'viewer']) assert.equal((await g('', { username: 'moi-' + role, name: 'M', role, email: 'a@x.vn', password: '123456' })).status, 403, role);
  for (const uid of [nv.uid, ql.uid, chu.uid]) { for (const b of [{ name: 'X' }, { role: 'manager' }, { rights: { p_pay: true } }, { locked: true }]) assert.equal((await g('/' + uid, b)).status, 403); assert.equal((await g('/' + uid + '/password', { password: 'abcdef' })).status, 403); }
  await pin(ck); assert.equal((await g('/' + nv.uid + '/delete', {})).status, 403, 'có mật mã cũng không xóa được tài khoản');
  assert.equal((await ghi(ck, 'staff', nv.uid, { rights: { p_pay: true } })).status, 403);
  assert.equal((await ghi(ck, 'moves', 'x1', PHIEU('out'))).status, 200); assert.equal((await ghi(ck, 'funds', 'q1', { acc: 'cash', kind: 'in', amount: 5, at: 1 })).status, 200);
  assert.equal((await ghi(ck, 'settings', 'shop', { name: 'Đổi tên' })).status, 200); assert.equal((await ghi(ck, 'settings', 'shop', { name: 'Đổi tên', liqh: 'x' })).status, 403, 'không đổi mật mã chung');
  assert.equal((await api(s.url, '/api/chat-clean', { cookie: ck, body: { act: 'keep', days: 7 } })).status, 200);
}));

test('quản lý vẫn phải nhập mật mã khi hủy phiếu', () => shop(async ({ tk, xoa, pin }) => {
  const ck = (await tk('quanly', 'manager')).cookie; let r = await xoa(ck, 'moves', 'm1'); assert.deepEqual([r.status, r.json.error], [403, 'pin-required']);
  await pin(ck); r = await xoa(ck, 'moves', 'm1'); assert.equal(r.status, 200);
}));

test('chỉ admin, chủ shop tạo ba vai mới; vai cố định không tích được quyền', () => shop(async ({ s, ad, chu, tk }) => {
  for (const [ten, by] of [['ad', ad], ['chu', chu.cookie]]) for (const role of ['manager', 'accountant', 'viewer']) {
    const { uid } = await tk(ten + '-' + role, role, by);
    assert.equal((await api(s.url, '/api/accounts/' + uid, { cookie: by, body: { rights: { b_out: true, a_shop: true } } })).status, 200);
    const a = (await api(s.url, '/api/accounts', { cookie: by })).json.list.find((x) => x.uid === uid), on = Object.keys(a.rights).filter((k) => a.rights[k]);
    assert.equal(on.length, { accountant: 2, viewer: 0, manager: 15 }[role], role); // quản lý: luôn đủ quyền, không theo ô tích
  }
  const nv = await tk('banhang', 'sales'); assert.equal((await api(s.url, '/api/accounts', { cookie: nv.cookie, body: { username: 'len', name: 'L', role: 'manager', password: '123456' } })).status, 403);
}));

test('kế toán: thu chi, sửa khách được; bán, nhập, sửa kho, hủy phiếu thì không, kể cả gọi thẳng', () => shop(async ({ tk, ghi, xoa, pin, s }) => {
  const ck = (await tk('ketoan', 'accountant')).cookie; await pin(ck);
  for (const [c, id, d] of [['partners', 'kh', { kind: 'customer', name: 'Đổi tên', at: 1 }], ['payments', 'p2', { partner: 'kh', dir: 'in', amount: 5, method: 'cash', at: 1 }], ['expenses', 'e1', { cat: 'other', amount: 5, method: 'cash', at: 1 }]]) assert.equal((await ghi(ck, c, id, d)).status, 200, c);
  for (const t of ['out', 'in', 'ret', 'rs', 'tr', 'adj', 'open']) assert.equal((await ghi(ck, 'moves', 'x' + t, PHIEU(t))).status, 403, t);
  for (const [c, id, d] of [['fabrics', 'f1', { code: 'K01', name: 'Đổi' }], ['rolls', 'r1', { fab: 'f1', left: 1 }], ['holds', 'h1', { status: 'open' }], ['deliv', 'd1', { st: 'wait' }]]) assert.equal((await ghi(ck, c, id, d)).status, 403, c);
  assert.equal((await xoa(ck, 'moves', 'm1')).status, 403); assert.equal((await api(s.url, '/api/accounts', { cookie: ck })).status, 403);
}));

test('chỉ xem kho: dữ liệu tải về không có khách, phiếu, tiền, giá vốn; theo kịp khi kho đổi', () => shop(async ({ tk, ok, nghe }) => {
  const v = await tk('xemkho', 'viewer'), n = await nghe(v.cookie), d = n.evs()[0].data;
  assert.deepEqual(Object.keys(d).sort(), ['$v', 'fabrics', 'rolls', 'settings', 'staff']);
  assert.deepEqual(d.fabrics, { f1: { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, imgs: ['local/vai.jpg'], min: 5, locs: { '': 'Kệ A' } } });
  assert.deepEqual(d.rolls, { r1: { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 40, unit: 'm', at: 1 } });
  assert.deepEqual(d.settings, { shop: { name: 'Shop thử' }, branches: { list: [{ id: 'b1', name: 'Chi nhánh Một' }] } });
  assert.deepEqual(d.staff, { [v.uid]: { role: 'viewer' } }); assert.deepEqual(d.$v.docs, {});
  await ok('payments', 'p9', { partner: 'kh', dir: 'in', amount: 777009, method: 'cash', at: 2 }); await ok('chat', 'c1', { text: 'BIMAT-tin' });
  await ok('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 33, cost: 777003, unit: 'm', at: 1, lost: { note: 'BIMAT-mat' } });
  const c = await n.doi((e) => e.at(-1).data.rolls?.r1.left === 33); assert.equal(c.rolls.r1.lost, 1);
  assert.equal(n.evs().length, 2, 'việc khác của cửa hàng không làm máy này nhận gì'); assert.doesNotMatch(n.raw, /BIMAT|7770/);
}));

test('chỉ xem kho: không ghi, không mật mã, không ảnh ngoài ảnh vải, không đơn giao, không tài khoản', () => shop(async ({ s, tk, ghi, xoa, pin }) => {
  const { cookie: ck, uid } = await tk('xemkho', 'viewer');
  for (const [c, id, d] of [['fabrics', 'f1', { code: 'K01' }], ['rolls', 'r1', { left: 1 }], ['moves', 'x', PHIEU('out')], ['partners', 'x', { name: 'A' }], ['chat', 'x', { text: 'a' }], ['logs', 'x', { act: 'a' }], ['members', uid, { name: 'A' }], ['settings', 'costs', {}]]) assert.equal((await ghi(ck, c, id, d)).status, 403, c);
  assert.equal((await xoa(ck, 'moves', 'm1')).status, 403); assert.equal((await pin(ck)).status, 403);
  for (const [p, body] of [['/api/deliv/d1', { act: 'self', partner: 'kh', lines: [] }], ['/api/cut/m1', { act: 'done' }], ['/api/chat-clean', { act: 'all' }], ['/api/accounts', undefined], ['/api/deliv-form', undefined], ['/api/assets', { a: 1 }]]) assert.equal((await api(s.url, p, { cookie: ck, body })).status, 403, p);
  assert.equal((await api(s.url, '/_blob/' + encodeURIComponent('local/phieu.jpg'), { cookie: ck })).status, 403, 'ảnh chứng từ');
  assert.equal((await api(s.url, '/_blob/' + encodeURIComponent('local/vai.jpg'), { cookie: ck })).status, 404, 'ảnh vải: được xem (test không có file)');
}));

test('đang mở app mà bị đổi sang chỉ xem kho: từ đó chỉ nhận dữ liệu đã lọc', () => shop(async ({ s, chu, tk, ok, nghe }) => {
  const nv = await tk('banhang', 'sales'), n = await nghe(nv.cookie); assert.match(n.raw, /BIMAT-khach/); const cu = n.raw.length;
  assert.equal((await api(s.url, '/api/accounts/' + nv.uid, { cookie: chu.cookie, body: { role: 'viewer' } })).status, 200);
  const d = await n.doi((e) => e.at(-1).data.staff?.[nv.uid]?.role === 'viewer'); assert.equal(d.partners, undefined);
  await ok('payments', 'p9', { partner: 'kh', dir: 'in', amount: 777009, method: 'cash', at: 2 }); await ok('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'L2', n: 1, len: 9, left: 9, cost: 777003, at: 1 });
  await n.doi((e) => e.at(-1).data.rolls?.r2); assert.doesNotMatch(n.raw.slice(cu), /BIMAT|7770/);
}));

test('nhật ký tài khoản, quyền của người khác chỉ admin, chủ shop nhận', () => shop(async ({ s, chu, tk, nghe }) => {
  const nv = await tk('banhang', 'sales'), ql = await tk('quanly', 'manager'), kt = await tk('ketoan', 'accountant');
  const nQ = await nghe(ql.cookie), nK = await nghe(kt.cookie), nC = await nghe(chu.cookie), nk = (d) => Object.values(d.logs || {}).filter((l) => l.act === 'account').length;
  assert.ok(nk(nC.evs()[0].data) >= 3, 'chủ shop vẫn xem được');
  for (const n of [nQ, nK]) assert.equal(nk(n.evs()[0].data), 0);
  assert.deepEqual(nQ.evs()[0].data.staff[nv.uid], { role: 'sales', name: nQ.evs()[0].data.staff[nv.uid].name }, 'chỉ tên và vai, để chọn người giao, người cắt');
  assert.ok(nQ.evs()[0].data.staff[ql.uid].rights, 'của chính mình thì đủ');
  assert.equal((await api(s.url, '/api/accounts/' + nv.uid + '/password', { cookie: chu.cookie, body: { password: 'moi123456' } })).status, 200);
  assert.equal((await api(s.url, '/api/accounts/' + nv.uid, { cookie: chu.cookie, body: { locked: true } })).status, 200);
  for (const n of [nQ, nK]) { const d = await n.doi((e) => e.at(-1).data.staff?.[nv.uid]?.locked); assert.equal(nk(d), 0); assert.doesNotMatch(n.raw, /mật khẩu|Tạo tài khoản|"act":"account"/); }
  await nC.doi((e) => /mật khẩu/.test(nC.raw));
}));

test('chỉ xem kho mở được ảnh vải thật, không mở được ảnh chứng từ thật', () => shop(async ({ s, ad, tk, ok }) => {
  const up = async () => (await (await fetch(s.url + '/api/assets', { method: 'POST', headers: { cookie: ad, 'content-type': 'image/png' }, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') })).json());
  const a = await up(), b = await up(), id = (x) => x.id || x.asset?.id; assert.ok(id(a) && id(b), JSON.stringify(a));
  await ok('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: [], imgs: [id(a)] });
  const ck = (await tk('xemkho', 'viewer')).cookie, xem = async (x) => (await fetch(s.url + '/_blob/' + encodeURIComponent(id(x)), { headers: { cookie: ck } })).status;
  assert.deepEqual([await xem(a), await xem(b)], [200, 403]);
}));
