// CR-019: đơn bàn giao qua API thật: ai được làm gì, hai máy cùng bấm, khóa tài khoản, mã dừng kinh doanh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const BR = { list: [{ id: 'b1', name: 'Chi nhánh Một' }] };
async function shop(fn) {
  const s = await startServer();
  try {
    const ad = await admin(s), chu = await taoTk(s, ad, { username: 'chushop', role: 'owner' });
    const [ban, g1, g2] = await Promise.all([taoTk(s, ad, { username: 'banhang' }), taoTk(s, ad, { username: 'giao1', role: 'shipper' }), taoTk(s, ad, { username: 'giao2', role: 'shipper' })]);
    const set = (c, id, data, ck = ad) => api(s.url, '/api/set', { cookie: ck, body: { c, id, data } });
    for (const [c, id, d] of [['settings', 'branches', BR], ['fabrics', 'f1', { code: 'K01', unit: 'm', colors: ['Đen'] }], ['partners', 'kh', { kind: 'customer', name: 'Khách Thử' }], ['partners', 'xe', { kind: 'service', name: 'Xe Thử' }],
      ['rolls', 'c1', { fab: 'f1', color: 'Đen', n: 1, len: 50, left: 50, cost: 40000 }]]) assert.equal((await set(c, id, d)).status, 200, c);
    const bang = c => { try { return JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db', c + '.json'), 'utf8')); } catch { return {}; } };
    const LINES = [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 10 }] }];
    const bao = (id, o = {}, ck = chu.cookie) => set('deliv', id, { partner: 'kh', lines: LINES, who: g1.uid, ...o }, ck);
    const buoc = (id, act, args, ck) => api(s.url, '/api/deliv/' + id, { cookie: ck, body: { act, ...args } });
    const goi = (ops, ck) => api(s.url, '/api/batch', { cookie: ck, body: { ops } });
    /** Gói chốt đơn `id` với số mét q; kho sau gói = left. */
    const chot = (id, mid, q, left, ck) => goi([
      { type: 'set', c: 'moves', id: mid, data: { type: 'out', no: 'B-' + mid, partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', qty: q, price: 70000, amt: q * 70000, cost: q * 40000, cuts: [{ roll: 'c1', qty: q, cost: 40000 }] }], sub: q * 70000, total: q * 70000, at: 1, deliv: id } },
      { type: 'set', c: 'rolls', id: 'c1', data: { ...bang('rolls').c1, left } },
      { type: 'set', c: 'deliv', id, data: { ...bang('deliv')[id], st: 'done', move: mid } }], ck);
    await fn({ s, ad, chu, ban, g1, g2, set, bang, bao, buoc, goi, chot });
  } finally { await s.stop(); }
}

test('báo hàng qua gói ghi thường: server tự đặt người lập, trả bản đã đặt; người giao, người không có quyền bán không lập được', () => shop(async ({ s, ad, ban, g1, bang, bao, set }) => {
  const r = await bao('d1', { by: 'Giả', st: 'done', price: 9, who: g1.uid }, ban.cookie);
  assert.equal(r.status, 200);
  const d = bang('deliv').d1;
  assert.deepEqual([d.by, d.st, d.who, d.price], ['banhang', 'wait', g1.uid, undefined]);
  assert.deepEqual(r.json.d['0'], d);
  assert.equal(bang('rolls').c1.left, 50);
  const kho = await taoTk(s, ad, { username: 'thukho', role: 'stock' });
  for (const ck of [g1.cookie, kho.cookie]) assert.equal((await bao('d2', {}, ck)).status, 403);
  assert.equal((await bao('d2', { partner: '' }, ban.cookie)).json.error, 'giao-to');
  for (const ck of [ban.cookie, g1.cookie]) assert.equal((await api(s.url, '/api/delete', { cookie: ck, body: { c: 'deliv', id: 'd1' } })).status, 403);
  assert.equal((await set('deliv', 'd1', { ...d, st: 'cancel' }, ban.cookie)).status, 200);
  assert.equal(bang('deliv').d1.st, 'wait', 'ghi thường không đổi được trạng thái');
}));

test('hai lần bấm hoàn thành cùng lúc: một lần được, kho trừ một lần', () => shop(async ({ bang, bao, buoc, g1, g2, ban }) => {
  await bao('d1');
  assert.equal((await buoc('d1', 'sent', { real: [[8]] }, g2.cookie)).status, 403, 'không phải đơn của mình');
  assert.equal((await buoc('d1', 'sent', { real: [[60]] }, g1.cookie)).json.error, 'giao-stock');
  const r = await Promise.all([1, 2].map(() => buoc('d1', 'sent', { real: [[8]] }, g1.cookie)));
  assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
  assert.equal(bang('rolls').c1.left, 42);
  assert.deepEqual(Object.keys(r.find(x => x.status === 200).json), ['ok'], 'không trả gì thêm cho người giao');
  assert.equal((await buoc('d1', 'cancel', { why: 'x' }, ban.cookie)).status, 403);
  assert.equal(bang('rolls').c1.left, 42);
}));

test('chốt: người bán bị từ chối, không ghi gì; hai máy cùng chốt chỉ ra một phiếu', () => shop(async ({ bang, bao, buoc, chot, goi, chu, g1, ban, ad }) => {
  await bao('d1'); await buoc('d1', 'sent', { real: [[8]] }, g1.cookie);
  assert.equal((await chot('d1', 'm0', 7, 43, ban.cookie)).status, 403);
  assert.deepEqual([bang('moves').m0, bang('rolls').c1.left, bang('deliv').d1.st], [undefined, 42, 'sent']);
  assert.equal((await chot('d1', 'm0', 7, 35, chu.cookie)).status, 409, 'trừ kho lần nữa thì không nhận');
  const r = await Promise.all([chot('d1', 'm1', 7, 43, chu.cookie), chot('d1', 'm2', 7, 43, ad)]);
  assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
  assert.equal(Object.keys(bang('moves')).length, 1);
  assert.deepEqual([bang('rolls').c1.left, bang('deliv').d1.st], [43, 'done']);
  const m = Object.values(bang('moves'))[0];
  assert.equal((await goi([{ type: 'set', c: 'moves', id: 'm9', data: { ...m, no: 'x' } }], chu.cookie)).status, 409, 'phiếu ghi tên đơn mà không chốt đơn thì không nhận');
}));

test('đơn đi chi nhánh: người giao hoàn thành là có phiếu chuyển chờ duyệt và cước ghi nợ một lần', () => shop(async ({ bang, bao, buoc, g1, chu }) => {
  await bao('d1', { partner: undefined, dest: 'b1', shipTo: 'xe', ship: 60000 });
  const r = await Promise.all([1, 2].map(() => buoc('d1', 'sent', { real: [[10]] }, g1.cookie)));
  assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
  const [[mid, m]] = Object.entries(bang('moves')), ex = Object.values(bang('expenses'));
  assert.deepEqual([m.type, m.st, m.to, m.deliv, bang('rolls').c1.left], ['tr', 'wait', 'b1', 'd1', 40]);
  assert.deepEqual(ex.map(e => [e.cat, e.amount, e.partner, e.move]), [['ship', 60000, 'xe', mid]]);
  assert.deepEqual([bang('deliv').d1.st, bang('deliv').d1.move], ['done', mid]);
  assert.equal((await buoc('d1', 'cancel', { why: 'x' }, chu.cookie)).status, 409);
}));

test('khóa, xóa người giao: đơn chờ về chưa giao cho ai; đổi vai khi còn đơn thì không được', () => shop(async ({ s, bang, bao, chu, g1, g2 }) => {
  await bao('d1'); await bao('d2', { who: g2.uid });
  const tk = (uid, body, p = '') => api(s.url, '/api/accounts/' + uid + p, { cookie: chu.cookie, body });
  const doi = await tk(g1.uid, { role: 'sales' });
  assert.equal(doi.status, 409); assert.match(doi.json.error, /1 đơn giao/);
  assert.equal((await tk(g1.uid, { locked: true })).status, 200);
  assert.deepEqual([bang('deliv').d1.who, bang('deliv').d2.who], ['', g2.uid]);
  assert.equal((await bao('d3')).json.error, 'giao-who', 'không giao cho tài khoản đang khóa');
  await tk(g1.uid, { locked: false });
  assert.equal((await tk(g1.uid, { role: 'sales' })).status, 200, 'hết đơn thì đổi vai được');
  await api(s.url, '/api/pin', { cookie: chu.cookie, body: { pin: '2468' } });
  const ad = await admin(s);
  assert.equal((await api(s.url, '/api/accounts/' + g2.uid + '/delete', { cookie: ad, body: {} })).status, 200);
  assert.equal(bang('deliv').d2.who, '');
}));

test('mã đang nằm trong đơn chưa xong thì không dừng kinh doanh được; mã đã dừng không vào đơn mới; không đổi được mã', () => shop(async ({ bang, set, bao, buoc, ad, chu, g1 }) => {
  await bao('d1', { lines: [{ fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'c1', qty: 50, whole: 1 }] }] });
  await buoc('d1', 'sent', { real: [[50]] }, g1.cookie);
  assert.equal(bang('rolls').c1.left, 0);
  const f = bang('fabrics').f1;
  assert.equal((await set('fabrics', 'f1', { ...f, off: 5 })).json.error, 'fab-stock');
  assert.equal((await set('fabrics', 'f1', { ...f, code: 'K99' })).json.error, 'fab-lock');
  await buoc('d1', 'cancel', { why: 'thử' }, chu.cookie);
  assert.equal(bang('rolls').c1.left, 50);
  await set('rolls', 'c1', { ...bang('rolls').c1, left: 0 });
  assert.equal((await set('fabrics', 'f1', { ...f, off: 5 })).status, 200);
  await set('fabrics', 'f2', { code: 'K02', off: 5 }); // mã dừng mà cây còn: chỉ có ở dữ liệu cũ
  const r = await bao('d2', { lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 1 }] }] });
  assert.ok(['giao-stock', 'fab-off'].includes(r.json.error));
}));

test('người giao gọi thẳng các API khác đều bị từ chối', () => shop(async ({ s, g1, bao }) => {
  await bao('d1');
  const goi = async (p, body) => (await api(s.url, p, { cookie: g1.cookie, body })).status;
  for (const [p, b] of [['/api/batch', { ops: [{ type: 'set', c: 'logs', id: 'l1', data: { act: 'x' } }] }], ['/api/set', { c: 'members', id: g1.uid, data: {} }], ['/api/pin', { pin: '1' }], ['/api/assets', {}], ['/_blob/local/x.jpg'], ['/api/accounts'], ['/api/accounts', {}]]) assert.equal(await goi(p, b), 403, p);
  for (const act of ['assign', 'keep', 'back', 'cancel']) assert.equal((await api(s.url, '/api/deliv/d1', { cookie: g1.cookie, body: { act, why: 'x' } })).status, 403, act);
  assert.equal((await api(s.url, '/api/deliv/d1', { body: { act: 'sent' } })).status, 401);
}));
