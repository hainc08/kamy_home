// Tài khoản (CR-004 đợt 1): ai tạo, sửa, khóa, đặt lại mật khẩu được ai. Gọi thẳng API, không qua giao diện.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { startServer, api, dangNhap, admin, taoTk, ADMIN_PW } from './helpers/server.mjs';

const tk = (s, cookie, p, body) => api(s.url, '/api/accounts' + p, { cookie, body });
const me = (s, cookie) => api(s.url, '/api/me', { cookie });
const MOI = { username: 'moi1', name: 'Người Mới', email: 'moi1@x.vn', role: 'sales', password: '123456' };
async function shop(fn) {
  const s = await startServer();
  try {
    const ad = await admin(s);
    const chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    return await fn(s, ad, chu.cookie, chu.uid);
  } finally { await s.stop(); }
}
/** Mở /api/events; het() trả true khi server đóng kết nối, false nếu sau 3 giây vẫn mở. */
async function moSse(s, cookie) {
  const r = await fetch(s.url + '/api/events', { headers: { cookie } });
  const rd = r.body.getReader();
  await rd.read();
  const dong = (async () => { while (!(await rd.read()).done); return true; })().catch(() => true);
  return { het: async () => {
    let t; const cho = new Promise(res => { t = setTimeout(res, 3000, false); });
    const kq = await Promise.race([dong, cho]); clearTimeout(t); if (!kq) await rd.cancel(); return kq;
  } };
}

/** Gửi nửa đầu nội dung rồi dừng; trả hàm gửi nốt và nhận mã trả lời. */
async function guiDo(s, cookie, p, body) {
  const txt = JSON.stringify(body), req = http.request(s.url + p, { method: 'POST', headers: { cookie, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(txt) } });
  const xong = new Promise((ok, no) => { req.on('response', r => { r.resume(); ok(r.statusCode); }); req.on('error', no); });
  req.write(txt.slice(0, 5));
  await new Promise(r => setTimeout(r, 150)); // để server nhận phần đầu trước khi tài khoản bị khóa
  return () => { req.end(txt.slice(5)); return xong; };
}

test('admin tạo được chủ shop và member; chủ shop chỉ tạo được member', () => shop(async (s, ad, chu) => {
  for (const [by, ten, role, status] of [[ad, 'a1', 'owner', 200], [ad, 'a2', 'stock', 200], [chu, 'c1', 'sales', 200], [chu, 'c2', 'stock', 200], [chu, 'c3', 'owner', 403], [chu, 'c4', 'admin', 403], [ad, 'a3', 'admin', 403], [ad, 'a4', 'vai-la', 400]])
    assert.equal((await tk(s, by, '', { ...MOI, username: ten + '-tk', role })).status, status, ten + ' ' + role);
}));

test('nhân viên và người chưa đăng nhập không đụng được API tài khoản', () => shop(async (s, ad) => {
  const nv = await taoTk(s, ad, { username: 'banhang', rights: ['b_out', 'a_shop', 'd_cancel'] });
  for (const [ck, st] of [[nv.cookie, 403], [undefined, 401]]) {
    assert.equal((await tk(s, ck, '')).status, st);
    assert.equal((await tk(s, ck, '', MOI)).status, st);
    assert.equal((await tk(s, ck, '/' + nv.uid, { rights: { p_pay: true } })).status, st);
    assert.equal((await tk(s, ck, '/' + nv.uid + '/password', { password: 'abcdef' })).status, st);
  }
}));

test('chủ shop không sửa, khóa, đặt lại mật khẩu admin, chủ shop khác hay chính mình; không nâng member lên chủ shop', () => shop(async (s, ad, chu, chuUid) => {
  const adUid = (await me(s, ad)).json.uid;
  const khac = await taoTk(s, ad, { username: 'chukhac', role: 'owner' });
  for (const uid of [adUid, khac.uid, chuUid]) {
    for (const body of [{ name: 'X' }, { locked: true }, { role: 'sales' }]) assert.equal((await tk(s, chu, '/' + uid, body)).status, 403, JSON.stringify(body));
    assert.equal((await tk(s, chu, '/' + uid + '/password', { password: 'abcdef', old: '123456' })).status, 403);
  }
  const nv = await taoTk(s, chu, { username: 'banhang' });
  for (const role of ['owner', 'admin']) assert.equal((await tk(s, chu, '/' + nv.uid, { role })).status, 403, role);
  assert.equal((await me(s, nv.cookie)).json.role, 'sales');
  assert.equal((await tk(s, chu, '/khong-co', { name: 'X' })).status, 404);
}));

test('kiểm dữ liệu khi tạo', () => shop(async (s, ad) => {
  for (const [sai, gi] of [[{ username: 'ab' }, 'tên ngắn'], [{ username: 'a'.repeat(31) }, 'tên dài'], [{ username: 'có dấu' }, 'tên có dấu'], [{ username: '_abc' }, 'tên bắt đầu bằng gạch'], [{ username: 5 }, 'tên là số'], [{ password: '12345' }, 'mật khẩu 5 ký tự'], [{ password: 123456 }, 'mật khẩu là số'], [{ role: 'owner', email: '' }, 'chủ shop thiếu email'], [{ email: 'abc' }, 'email sai'], [{ name: ' ' }, 'thiếu tên hiển thị']]) {
    const r = await tk(s, ad, '', { ...MOI, ...sai });
    assert.equal(r.status, 400, gi); assert.ok(r.json.error, gi);
  }
  assert.equal((await tk(s, ad, '', { ...MOI, username: ' Moi1 ', password: 'sau-ky' })).status, 200, 'đúng 6 ký tự, tên được đổi sang chữ thường');
  assert.equal((await dangNhap(s, 'MOI1', 'sau-ky')).status, 200);
  assert.equal((await tk(s, ad, '', { ...MOI, username: 'MOI1' })).status, 409, 'trùng tên');
  assert.equal((await tk(s, ad, '', { ...MOI, username: 'moi2' })).status, 200, 'trùng email thì được');
}));

test('hai người cùng tạo một tên: một người được, một người báo trùng', () => shop(async (s, ad, chu) => {
  const r = await Promise.all([tk(s, ad, '', MOI), tk(s, chu, '', { ...MOI, name: 'Khác' })]);
  assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
  assert.equal((await tk(s, ad, '')).json.list.filter(a => a.username === 'moi1').length, 1);
}));

test('danh sách: không có dữ liệu mật khẩu, chủ shop chỉ thấy member', () => shop(async (s, ad, chu) => {
  await taoTk(s, chu, { username: 'banhang' });
  const a = (await tk(s, ad, '')).json.list, c = (await tk(s, chu, '')).json.list;
  assert.deepEqual(a.map(x => x.username).sort(), ['admin', 'banhang', 'chushop']);
  assert.deepEqual(c.map(x => x.username), ['banhang']);
  assert.deepEqual(Object.keys(c[0]).sort(), ['at', 'by', 'email', 'locked', 'name', 'rights', 'role', 'uid', 'username']);
  assert.deepEqual([c[0].rights.b_out, c[0].rights.n_in], [true, false], 'không chọn quyền thì theo quyền mẫu của vai');
}));

test('khóa tài khoản: mất phiên, đóng kết nối, không đăng nhập lại được; mở khóa thì vào lại', () => shop(async (s, ad, chu) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  const sse = await moSse(s, nv.cookie);
  assert.equal((await tk(s, chu, '/' + nv.uid, { locked: true })).status, 200);
  assert.equal(await sse.het(), true, 'kết nối đang mở bị đóng');
  assert.equal((await me(s, nv.cookie)).status, 401);
  const r = await dangNhap(s, 'banhang');
  assert.deepEqual([r.status, r.json.error], [401, 'Sai tài khoản hoặc mật khẩu']);
  assert.equal((await tk(s, chu, '/' + nv.uid, { locked: false })).status, 200);
  assert.equal((await me(s, nv.cookie)).status, 401, 'phiên cũ không sống lại');
  assert.equal((await dangNhap(s, 'banhang')).status, 200);
}));

test('đặt lại mật khẩu: mật khẩu cũ hết dùng, máy đang mở bị đăng xuất', () => shop(async (s, ad, chu) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  const sse = await moSse(s, nv.cookie);
  assert.equal((await tk(s, chu, '/' + nv.uid + '/password', { password: '12345' })).status, 400);
  assert.equal((await tk(s, chu, '/' + nv.uid + '/password', { password: 'mat-khau-2' })).status, 200);
  assert.equal(await sse.het(), true);
  assert.equal((await me(s, nv.cookie)).status, 401);
  assert.equal((await dangNhap(s, 'banhang')).status, 401);
  assert.equal((await dangNhap(s, 'banhang', 'mat-khau-2')).status, 200);
}));

test('đặt lại mật khẩu mở luôn khóa do gõ sai nhiều lần', () => shop(async (s, ad, chu) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  for (let i = 0; i < 5; i++) await dangNhap(s, 'banhang', 'quen-mat');
  assert.equal((await dangNhap(s, 'banhang')).status, 429);
  await tk(s, chu, '/' + nv.uid + '/password', { password: 'mat-khau-2' });
  assert.equal((await dangNhap(s, 'banhang', 'mat-khau-2')).status, 200);
}));

test('admin tự đổi mật khẩu phải gõ mật khẩu cũ; máy đang dùng không bị đăng xuất, máy khác thì có', () => shop(async (s, ad) => {
  const may2 = await admin(s), uid = (await me(s, ad)).json.uid, p = '/' + uid + '/password';
  assert.equal((await tk(s, ad, p, { password: 'mat-khau-moi' })).status, 400);
  assert.equal((await tk(s, ad, p, { password: 'mat-khau-moi', old: 'sai-roi' })).status, 400);
  assert.equal((await tk(s, ad, p, { password: 'mat-khau-moi', old: ADMIN_PW })).status, 200);
  assert.deepEqual([(await me(s, ad)).status, (await me(s, may2)).status], [200, 401]);
  assert.equal((await tk(s, ad, '/' + uid, { locked: true })).status, 403, 'không tự khóa mình');
  assert.equal((await tk(s, ad, '/' + uid, { role: 'sales' })).status, 403, 'không tự bỏ vai admin');
  assert.equal((await tk(s, ad, '/' + uid, { name: 'Tên Mới', email: 'moi@x.vn' })).status, 200);
}));

test('đổi quyền có hiệu lực ngay; đổi vai lấy quyền mẫu của vai mới', () => shop(async (s, ad, chu) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  const ghi = (type) => api(s.url, '/api/set', { cookie: nv.cookie, body: { c: 'moves', id: 'm' + type, data: { type, partner: 'x' } } });
  assert.deepEqual([(await ghi('out')).status, (await ghi('in')).status], [200, 403]);
  await tk(s, chu, '/' + nv.uid, { role: 'stock' });
  assert.deepEqual([(await me(s, nv.cookie)).json.role, (await ghi('in')).status], ['stock', 200]);
  await tk(s, chu, '/' + nv.uid, { rights: { b_out: true, quyen_la: true } });
  const a = (await tk(s, chu, '')).json.list[0];
  assert.deepEqual([a.rights.b_out, a.rights.n_in, 'quyen_la' in a.rights], [true, false, false]);
}));

test('hạ chủ shop xuống nhân viên: mất toàn quyền ngay', () => shop(async (s, ad, chu, chuUid) => {
  assert.equal((await api(s.url, '/api/set', { cookie: chu, body: { c: 'funds', id: 'q1', data: { amount: 1 } } })).status, 200);
  assert.equal((await tk(s, ad, '/' + chuUid, { role: 'sales' })).status, 200);
  assert.equal((await api(s.url, '/api/set', { cookie: chu, body: { c: 'funds', id: 'q2', data: { amount: 1 } } })).status, 403);
  assert.equal((await tk(s, chu, '')).status, 403);
}));

test('mọi thao tác vào nhật ký, không kèm mật khẩu; mật khẩu không nằm trong dữ liệu lưu', () => shop(async (s, ad, chu) => {
  const nv = await taoTk(s, chu, { username: 'banhang', password: 'bi-mat-1' });
  await tk(s, chu, '/' + nv.uid, { locked: true });
  await tk(s, chu, '/' + nv.uid + '/password', { password: 'bi-mat-2' });
  const logs = Object.values(JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db', 'logs.json'), 'utf8'))).filter(l => l.act === 'account' && /banhang/.test(l.what));
  assert.equal(logs.length, 3);
  assert.ok(logs.every(l => l.by === 'chushop' && l.at > 0));
  const all = fs.readdirSync(s.dataDir, { recursive: true }).map(f => path.join(s.dataDir, f)).filter(f => f.endsWith('.json')).map(f => fs.readFileSync(f, 'utf8')).join('');
  assert.equal(/bi-mat-/.test(all), false);
}));

test('tên trùng thuộc tính gốc của object không làm hỏng gì', () => shop(async (s, ad) => {
  for (const u of ['constructor', 'tostring', '__proto__']) assert.equal((await dangNhap(s, u)).status, 401, u);
  for (const u of ['constructor', '__proto__', 'toString']) assert.equal((await tk(s, ad, '/' + u, { name: 'x' })).status, 404, u);
}));

test('lệnh ghi gửi dở lúc bị khóa, bị hạ vai thì không ghi được nữa', () => shop(async (s, ad, chu, chuUid) => {
  const nv = await taoTk(s, ad, { username: 'banhang', rights: ['p_edit', 'p_pay'] });
  const khach = (ten) => ({ c: 'partners', id: ten, data: { kind: 'customer', name: ten } });
  const A = await guiDo(s, nv.cookie, '/api/set', khach('k1'));
  const P = await guiDo(s, nv.cookie, '/api/pin', { pin: '0000' });
  const F = await guiDo(s, nv.cookie, '/api/assets', { anh: 'gia' });
  const B = await guiDo(s, chu, '/api/set', { c: 'settings', id: 'branches', data: { list: [] } });
  assert.equal((await tk(s, ad, '/' + nv.uid, { locked: true })).status, 200);
  assert.equal((await tk(s, ad, '/' + chuUid, { role: 'sales' })).status, 200);
  assert.deepEqual([await A(), await P(), await F(), await B()], [401, 401, 401, 403]);
}));

test('đăng xuất thì kết nối dữ liệu của chính phiên đó đóng lại, máy khác vẫn mở', () => shop(async (s, ad, chu) => {
  const may2 = (await dangNhap(s, 'chushop')).cookie;
  const a = await moSse(s, chu), b = await moSse(s, may2);
  await fetch(s.url + '/logout', { headers: { cookie: chu }, redirect: 'manual' });
  assert.equal(await a.het(), true);
  assert.equal(await b.het(), false);
}));

test('email chỉ bắt buộc với chủ shop, kể cả khi đổi vai hay xóa trắng email sau đó', () => shop(async (s, ad, chu, chuUid) => {
  const { email, ...khong } = MOI;
  assert.equal((await tk(s, chu, '', khong)).status, 200, 'không gửi email');
  const r = await tk(s, chu, '', { ...MOI, username: 'moi2', email: '' });
  assert.equal(r.status, 200, 'email trống');
  assert.equal((await tk(s, ad, '/' + r.json.uid, { role: 'owner' })).status, 400);
  assert.equal((await tk(s, ad, '/' + chuUid, { email: '' })).status, 400);
  assert.equal((await tk(s, ad, '/' + r.json.uid, { email: 'sai' })).status, 400);
  assert.equal((await tk(s, ad, '/' + r.json.uid, { email: null })).status, 400, 'email không phải chữ');
  assert.equal((await tk(s, ad, '/' + r.json.uid, { role: 'owner', email: 'moi2@x.vn' })).status, 200);
  const nv = await taoTk(s, chu, { username: 'banhang' });
  assert.equal((await tk(s, chu, '/' + nv.uid, { email: '' })).status, 200, 'nhân viên xóa trắng được');
}));

test('đổi tên đăng nhập: tên cũ hết dùng, phiên và mật khẩu giữ nguyên; trùng thì báo', () => shop(async (s, ad, chu, chuUid) => {
  const nv = await taoTk(s, chu, { username: 'banhang' });
  await taoTk(s, chu, { username: 'nguoi-khac' });
  assert.equal((await tk(s, chu, '/' + nv.uid, { username: 'Nguoi-Khac' })).status, 409);
  assert.equal((await tk(s, chu, '/' + nv.uid, { username: 'có dấu' })).status, 400);
  assert.equal((await tk(s, chu, '/' + nv.uid, { username: ' BanHang2 ' })).status, 200);
  assert.equal((await tk(s, chu, '/' + nv.uid, { username: 'banhang2' })).status, 200, 'gửi lại tên của chính mình');
  assert.equal((await me(s, nv.cookie)).json.username, 'banhang2');
  assert.equal((await dangNhap(s, 'banhang')).status, 401);
  assert.equal((await dangNhap(s, 'banhang2')).status, 200);
  assert.equal((await tk(s, chu, '/' + chuUid, { username: 'ten-moi' })).status, 403, 'chủ shop không tự đổi được');
  const adUid = (await me(s, ad)).json.uid;
  assert.equal((await tk(s, ad, '/' + adUid, { username: 'admin2' })).status, 200);
  assert.equal((await dangNhap(s, 'admin2', ADMIN_PW)).status, 200);
}));

test('xóa tài khoản: đòi PIN với chủ shop, mất phiên, tên dùng lại được mà không có quyền cũ, nhật ký còn', () => shop(async (s, ad, chu, chuUid) => {
  const xoa = (by, uid) => tk(s, by, '/' + uid + '/delete', {});
  const nv = await taoTk(s, chu, { username: 'banhang', rights: ['b_out', 'p_pay'] });
  const khac = await taoTk(s, ad, { username: 'chukhac', role: 'owner' });
  const adUid = (await me(s, ad)).json.uid;
  assert.equal((await xoa(nv.cookie, khac.uid)).status, 403);
  const r = await xoa(chu, nv.uid);
  assert.deepEqual([r.status, r.json.error], [403, 'pin-required']);
  const crypto = await import('node:crypto');
  assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c: 'settings', id: 'shop', data: { name: 'S', liqh: crypto.createHash('sha256').update('kv:2468').digest('hex') } } })).status, 200);
  assert.equal((await api(s.url, '/api/pin', { cookie: chu, body: { pin: '2468' } })).json.ok, true);
  for (const uid of [khac.uid, adUid, chuUid]) assert.equal((await xoa(chu, uid)).status, 403, 'chủ shop chỉ xóa được nhân viên');
  assert.equal((await xoa(ad, adUid)).status, 403, 'không xóa được admin');
  await api(s.url, '/api/set', { cookie: nv.cookie, body: { c: 'members', id: nv.uid, data: { name: 'x', seenAt: 1 } } });
  const sse = await moSse(s, nv.cookie);
  const dangGui = await guiDo(s, nv.cookie, '/api/set', { c: 'partners', id: 'k9', data: { kind: 'customer', name: 'k9' } });
  assert.equal((await xoa(chu, nv.uid)).status, 200);
  assert.equal(await sse.het(), true);
  assert.equal(await dangGui(), 401, 'lệnh gửi dở không ghi được');
  assert.equal((await me(s, nv.cookie)).status, 401);
  assert.equal((await dangNhap(s, 'banhang')).status, 401);
  assert.equal((await xoa(chu, nv.uid)).status, 404);
  const doc = (c) => { const f = path.join(s.dataDir, 'db', c + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };
  for (const c of ['staff', 'members']) assert.equal(doc(c)[nv.uid], undefined, c);
  assert.ok(Object.values(doc('logs')).some(l => /Xóa tài khoản banhang/.test(l.what)));
  const moi = await taoTk(s, chu, { username: 'banhang' });
  const a = (await tk(s, chu, '')).json.list.find(x => x.uid === moi.uid);
  assert.equal(a.rights.p_pay, false);
  assert.equal((await xoa(ad, khac.uid)).status, 200, 'admin xóa được chủ shop');
}));

test('tên vừa xóa hoặc vừa đổi: người mới nhận tên đó không bị khóa vì lần sai cũ', () => shop(async (s, ad) => {
  const sai5 = async (u) => { for (let i = 0; i < 5; i++) await dangNhap(s, u, 'sai-mat-khau'); assert.equal((await dangNhap(s, u)).status, 429); };
  const a = await taoTk(s, ad, { username: 'banhang' });
  await sai5('banhang');
  assert.equal((await tk(s, ad, '/' + a.uid + '/delete', {})).status, 200);
  await sai5('banhang');
  const b = await taoTk(s, ad, { username: 'banhang' });
  await sai5('kho-moi');
  assert.equal((await tk(s, ad, '/' + b.uid, { username: 'kho-moi' })).status, 200);
  assert.equal((await dangNhap(s, 'kho-moi')).status, 200);
}));

test('nhân viên giao (CR-019): chủ shop tạo được, không cần email, không có quyền nào dù gửi kèm; khóa thì ghi ở bảng staff', () => shop(async (s, ad, chu) => {
  const r = await tk(s, chu, '', { username: 'giao1', name: 'Giao Một', role: 'shipper', password: '123456', rights: { b_out: true, k_cost: true } });
  assert.equal(r.status, 200);
  const uid = r.json.uid, xem = async () => (await tk(s, chu, '')).json.list.find(a => a.uid === uid);
  assert.equal((await xem()).role, 'shipper');
  assert.deepEqual(Object.values((await xem()).rights).filter(Boolean), []);
  assert.equal((await tk(s, chu, '/' + uid, { rights: { p_pay: true } })).status, 200);
  assert.deepEqual(Object.values((await xem()).rights).filter(Boolean), []);
  const giao = await dangNhap(s, 'giao1');
  assert.equal((await me(s, giao.cookie)).json.member, false);
  const staff = () => JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db', 'staff.json'), 'utf8'))[uid];
  assert.equal(staff().locked, undefined);
  assert.equal((await tk(s, chu, '/' + uid, { locked: true })).status, 200);
  assert.equal(staff().locked, 1);
  assert.equal((await tk(s, chu, '/' + uid, { locked: false })).status, 200);
  assert.equal(staff().locked, undefined);
}));
