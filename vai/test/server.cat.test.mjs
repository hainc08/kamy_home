// CR-004 đợt 2: việc cắt đi cùng gói với đơn bàn giao, phiếu lập thẳng; máy người cắt chỉ nhận việc của mình.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const LE = (qty = 10, roll = 'r1') => ({ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll, qty }] });
const CAY = { fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'r2', qty: 30, whole: 1 }] };
async function shop(fn, { crew = true } = {}) {
  const s = await startServer();
  try {
    const ad = await admin(s);
    const [chu, ban, giao, a, b] = await Promise.all([['chushop', 'owner'], ['banhang'], ['giao1', 'shipper'], ...(crew ? [['cat1', 'cutter'], ['cat2', 'cutter']] : [])].map(([username, role]) => taoTk(s, ad, { username, ...(role ? { role } : {}) })));
    const post = (p, body, ck = ad) => api(s.url, p, { cookie: ck, body });
    const ops = (L, ck) => post('/api/batch', { ops: L }, ck);
    const ok = (r) => { assert.equal(r.status, 200, JSON.stringify(r.json)); return r; };
    const set = async (c, id, data, ck) => ok(await ops([{ type: 'set', c, id, data }], ck));
    const db = (c) => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    await set('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Một' }] });
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 40000 });
    for (const [id, n, left] of [['r1', 1, 50], ['r2', 2, 30]]) await set('rolls', id, { fab: 'f1', color: 'Đen', lot: 'L1', n, len: left, left, cost: 40000 });
    await set('partners', 'kh', { kind: 'customer', name: 'Khách Thử' });
    const don = (id, lines, o = {}, ck) => ops([{ type: 'set', c: 'deliv', id, data: { partner: 'kh', lines, who: giao.uid, ...o } }], ck);
    const phieu = (lines, o = {}) => ({ type: 'out', no: 'B-' + (o.no || 1), partner: 'kh', lines: lines.map((l) => ({ ...l, price: 70000, qty: l.cuts[0].qty, amt: 1, cost: 1 })), total: 1, at: 1, by: 'x', ...o });
    const ban1 = (id, lines, o, ck) => ops([{ type: 'set', c: 'moves', id, data: phieu(lines, o) }], ck);
    const cat = (id, act, args, ck) => post('/api/cut/' + id, { act, ...args }, ck);
    const di = (id, act, args, ck = giao.cookie) => post('/api/deliv/' + id, { act, ...args }, ck);
    const viec = (id) => db('cutjobs')[id];
    await fn({ s, ad, chu, ban, giao, a, b, post, ops, ok, set, db, don, phieu, ban1, cat, di, viec });
  } finally { await s.stop(); }
}

test('báo hàng, bán thẳng, chuyển thẳng có cắt lẻ thì có việc; nguyên cây thì không; chưa có người cắt thì như trước', async () => {
  await shop(async ({ chu, ban, a, ok, don, ban1, phieu, set, viec, db }) => {
    ok(await don('d1', [LE(), CAY], { cut: { to: a.uid, note: 'Cắt thẳng' } }, chu.cookie));
    assert.deepEqual([viec('d1').who, viec('d1').note, viec('d1').st, viec('d1').lines.length, viec('d1').no], [a.uid, 'Cắt thẳng', 'wait', 1, db('deliv').d1.no]);
    ok(await don('d2', [CAY], {}, ban.cookie)); assert.equal(viec('d2'), undefined);
    const r = ok(await ban1('m1', [LE(5)], { cut: { to: a.uid } }, chu.cookie));
    assert.equal(viec('m1').who, a.uid);
    assert.equal('cut' in db('moves').m1, false, 'lựa chọn người cắt không nằm trong phiếu');
    assert.equal('cut' in r.json.d[0], false);
    ok(await ban1('m2', [LE(5)], { no: 2 }, ban.cookie)); assert.equal(viec('m2').who, '', 'nhân viên lập: chưa giao cho ai');
    await set('moves', 't1', { ...phieu([LE(4)], { no: 3 }), type: 'tr', to: 'b1', st: 'wait' }); assert.equal(viec('t1').st, 'wait');
    assert.doesNotMatch(JSON.stringify(db('cutjobs')), /price|cost|70000/);
  });
  await shop(async ({ ok, don, ban1, db }) => { ok(await don('d1', [LE()])); ok(await ban1('m1', [LE()])); assert.deepEqual(db('cutjobs'), {}); }, { crew: false });
});

test('nhân viên chọn người cắt, hoặc chọn sai người: từ chối và không ghi gì', () => shop(async ({ chu, ban, giao, a, don, ban1, db }) => {
  assert.equal((await ban1('m1', [LE()], { cut: { to: a.uid } }, ban.cookie)).status, 403);
  assert.equal((await don('d1', [LE()], { cut: { to: a.uid } }, ban.cookie)).status, 403);
  const r = await ban1('m1', [LE()], { cut: { to: giao.uid } }, chu.cookie);
  assert.deepEqual([r.status, r.json.error], [400, 'cat-who']);
  for (const c of ['moves', 'deliv', 'cutjobs']) assert.deepEqual(db(c), {});
}));

test('đơn chờ cắt thì chưa giao được, kho giữ nguyên; cắt xong thì giao được; giao rồi không mở lại việc cắt', () => shop(async ({ chu, a, b, ok, don, cat, di, db, viec }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie));
  const x = await di('d1', 'sent', { real: [[10]] });
  assert.deepEqual([x.status, x.json.error, db('rolls').r1.left], [409, 'giao-cut', 50]);
  assert.equal((await cat('d1', 'start', {}, b.cookie)).status, 403);
  ok(await cat('d1', 'start', { from: 1 }, a.cookie));
  assert.equal((await cat('d1', 'done', { from: 1 }, a.cookie)).status, 409, 'máy thấy bản cũ');
  assert.equal((await di('d1', 'sent', { real: [[10]] })).json.error, 'giao-cut');
  ok(await cat('d1', 'done', { say: 'Đủ' }, a.cookie));
  ok(await cat('d1', 'reopen', {}, chu.cookie)); ok(await cat('d1', 'done', {}, chu.cookie));
  ok(await di('d1', 'sent', { real: [[9]] }));
  assert.deepEqual([db('rolls').r1.left, viec('d1').st], [41, 'done']);
  assert.equal((await cat('d1', 'reopen', {}, chu.cookie)).status, 409);
}));

test('đổi người, giữ đơn không làm mất việc; sửa hàng thì cắt lại; hủy đơn thì bỏ việc', () => shop(async ({ chu, ban, a, ok, don, cat, di, viec, giao }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie)); ok(await cat('d1', 'start', {}, a.cookie));
  ok(await di('d1', 'assign', { to: '' }, chu.cookie)); assert.equal(viec('d1').st, 'doing');
  ok(await don('d1', [LE()], { note: 'Gọi trước' }, ban.cookie)); assert.equal(viec('d1').st, 'doing');
  ok(await don('d1', [LE(8)], {}, ban.cookie)); assert.deepEqual([viec('d1').st, viec('d1').who], ['wait', a.uid]);
  ok(await di('d1', 'cancel', { why: 'Khách đổi ý' }, chu.cookie)); assert.equal(viec('d1').st, 'cancel');
  assert.equal((await cat('d1', 'start', {}, a.cookie)).status, 409);
}));

test('chủ shop chốt thẳng: việc cắt tự xong, phiếu của đơn không sinh việc thứ hai', () => shop(async ({ chu, a, ok, ops, don, phieu, db, viec }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie));
  ok(await ops([{ type: 'set', c: 'moves', id: 'm1', data: phieu([LE()], { deliv: 'd1' }) }, { type: 'set', c: 'deliv', id: 'd1', data: { ...db('deliv').d1, st: 'done', move: 'm1' } }, { type: 'set', c: 'rolls', id: 'r1', data: { ...db('rolls').r1, left: 40 } }], chu.cookie));
  assert.deepEqual([db('deliv').d1.st, viec('d1').st, viec('m1')], ['done', 'done', undefined]);
}));

test('hủy, khôi phục, sửa phiếu bán: một việc cho một phiếu, giữ người và bước đang làm', () => shop(async ({ ad, chu, a, ok, ops, ban1, phieu, cat, db, viec }) => {
  ok(await ban1('m1', [LE()], { cut: { to: a.uid } }, chu.cookie)); ok(await cat('m1', 'start', {}, a.cookie));
  const huy = (id, edit) => ops([{ type: 'del', c: 'moves', id }, { type: 'set', c: 'voids', id, data: { m: db('moves')[id], type: 'out', no: db('moves')[id].no, py: [], ex: [], rl: [], ho: [], at: 1, ...(edit ? { edit: 1 } : {}) } }], ad);
  ok(await huy('m1')); assert.deepEqual([viec('m1').st, viec('m1').was], ['cancel', 'doing']);
  ok(await ops([{ type: 'set', c: 'moves', id: 'm1', data: db('voids').m1.m }, { type: 'del', c: 'voids', id: 'm1' }], ad));
  assert.deepEqual([viec('m1').st, viec('m1').who], ['doing', a.uid]);
  ok(await huy('m1', 1)); const v = db('voids').m1;
  ok(await ops([{ type: 'set', c: 'moves', id: 'm2', data: phieu([LE()], { no: 'B-2', edited: v.no }) }, { type: 'set', c: 'voids', id: 'm1', data: { ...v, rep: 'B-2', repId: 'm2' } }], ad));
  assert.deepEqual([viec('m1').st, viec('m2').st, viec('m2').who, viec('m2').no], ['cancel', 'doing', a.uid, 'B-2']);
}));

test('sửa phiếu đã chốt từ đơn bàn giao: không sinh việc cắt mới', () => shop(async ({ ad, a, ok, ops, don, phieu, db, viec }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }));
  ok(await ops([{ type: 'set', c: 'moves', id: 'm1', data: phieu([LE()], { deliv: 'd1' }) }, { type: 'set', c: 'deliv', id: 'd1', data: { ...db('deliv').d1, st: 'done', move: 'm1' } }, { type: 'set', c: 'rolls', id: 'r1', data: { ...db('rolls').r1, left: 40 } }]));
  let cu = 'm1';
  for (const moi of ['m2', 'm3']) {
    const m = db('moves')[cu], v = { m, type: 'out', no: m.no, py: [], ex: [], rl: [], ho: [], at: 1, edit: 1 };
    ok(await ops([{ type: 'del', c: 'moves', id: cu }, { type: 'set', c: 'voids', id: cu, data: v }]));
    ok(await ops([{ type: 'set', c: 'moves', id: moi, data: phieu([LE(9)], { no: moi, edited: m.no }) }, { type: 'set', c: 'voids', id: cu, data: { ...v, rep: moi, repId: moi } }]));
    assert.equal(viec(moi), undefined, moi); cu = moi;
  }
}));

test('không ai ghi thẳng việc cắt, trừ admin khôi phục sao lưu; người cắt không gọi được gì khác', () => shop(async ({ ad, chu, ban, a, giao, ok, post, ops, don, viec, di, cat }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie));
  for (const ck of [ad, chu.cookie, ban.cookie, a.cookie, giao.cookie]) {
    assert.equal((await ops([{ type: 'set', c: 'cutjobs', id: 'x', data: { st: 'done' } }], ck)).status, 403);
    assert.equal((await ops([{ type: 'del', c: 'cutjobs', id: 'd1' }], ck)).status, 403);
  }
  assert.equal((await ops([{ type: 'set', c: 'cutjobs', id: 'x', raw: 1, data: { st: 'done' } }], chu.cookie)).status, 403);
  ok(await ops([{ type: 'set', c: 'cutjobs', id: 'x', raw: 1, data: { st: 'done', lines: [] } }], ad)); assert.equal(viec('x').st, 'done');
  // Khôi phục đơn, phiếu cũ (raw) không tự sinh việc.
  ok(await ops([{ type: 'set', c: 'moves', id: 'cu', raw: 1, data: { type: 'out', no: 'B9', partner: 'kh', lines: [LE()] } }], ad)); assert.equal(viec('cu'), undefined);
  for (const [p, body] of [['/api/batch', { ops: [{ type: 'set', c: 'chat', id: 'c', data: { text: 'x' } }] }], ['/api/pin', { pin: '2468' }], ['/api/assets', {}], ['/api/accounts', {}]]) assert.equal((await post(p, body, a.cookie)).status, 403, p);
  assert.equal((await di('d1', 'cancel', { why: 'x' }, a.cookie)).status, 403);
  assert.equal((await cat('d1', 'done', {}, ban.cookie)).status, 403);
  assert.equal((await cat('d1', 'done', {}, giao.cookie)).status, 403);
  assert.equal((await cat('khong', 'done', {}, chu.cookie)).status, 409);
  assert.equal((await cat('d1/x', 'done', {}, chu.cookie)).status, 400);
}));

test('khóa, xóa người cắt: việc về chưa giao cho ai; còn việc dở thì chưa đổi vai được', () => shop(async ({ chu, a, b, ok, post, don, cat, viec }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie)); ok(await don('d2', [LE(3)], { cut: { to: b.uid } }, chu.cookie)); ok(await cat('d1', 'start', {}, a.cookie));
  const r = await post('/api/accounts/' + a.uid, { role: 'sales' }, chu.cookie);
  assert.equal(r.status, 409); assert.match(r.json.error, /1 việc cắt/);
  ok(await post('/api/accounts/' + a.uid, { locked: true }, chu.cookie)); assert.deepEqual([viec('d1').st, viec('d1').who], ['wait', '']);
  ok(await post('/api/accounts/' + b.uid + '/delete', {})); assert.equal(viec('d2').who, '');
}));

test('đơn chuyển thẳng: nơi nhận nhận hàng thì việc cắt xong, từ chối thì bỏ việc', () => shop(async ({ ok, set, phieu, db, viec }) => {
  for (const id of ['t1', 't2']) await set('moves', id, { ...phieu([LE(4)], { no: id }), type: 'tr', to: 'b1', st: 'wait' });
  const m = db('moves').t1; await set('moves', 't1', { ...m, st: 'recv', lines: m.lines.map((l) => ({ ...l, cuts: l.cuts.map((x) => ({ ...x, rq: 4 })) })) });
  await set('moves', 't2', { ...db('moves').t2, st: 'rej', rejWhy: 'Sai màu' });
  assert.deepEqual([viec('t1').st, viec('t2').st], ['done', 'cancel']);
}));

test('máy người cắt chỉ nhận việc của mình; máy người giao thấy đơn còn chờ cắt', () => shop(async ({ s, chu, a, b, giao, ok, don }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid }, addr: 'BIMAT' }, chu.cookie)); ok(await don('d2', [LE(3)], { cut: { to: b.uid } }, chu.cookie));
  const dau = async (ck) => { const ac = new AbortController(), r = await fetch(s.url + '/api/events', { headers: { cookie: ck }, signal: ac.signal }); let t = ''; for await (const x of r.body.pipeThrough(new TextDecoderStream())) { t += x; if (t.includes('\n\n')) break; } ac.abort(); return JSON.parse(/^data: (.*)$/m.exec(t)[1]); };
  const x = await dau(a.cookie);
  assert.deepEqual(Object.keys(x).sort(), ['$v', 'staff', 'work']); assert.deepEqual(Object.keys(x.work), ['d1']);
  assert.doesNotMatch(JSON.stringify(x), /BIMAT|Khách Thử|\b40000\b/);
  assert.equal((await dau(giao.cookie)).work.d1.cut, 'wait');
}));

test('mã phiếu không được trùng mã đơn: không mượn phiếu khác để đóng việc cắt của đơn', () => shop(async ({ a, chu, ban, ok, don, ban1, ops, phieu, viec, di }) => {
  ok(await don('d1', [LE()], { cut: { to: a.uid } }, chu.cookie));
  const tr = { ...phieu([LE()], { no: 'T1' }), type: 'tr', to: 'b1', st: 'wait' };
  assert.equal((await ops([{ type: 'set', c: 'moves', id: 'd1', data: tr }], ban.cookie)).status, 409);
  ok(await ban1('m1', [LE(5)], {}, chu.cookie));
  assert.equal((await don('m1', [CAY], {}, ban.cookie)).status, 409);
  assert.equal((await ops([{ type: 'set', c: 'moves', id: 'z', data: tr }, { type: 'set', c: 'deliv', id: 'z', data: { partner: 'kh', lines: [LE()], who: '' } }], chu.cookie)).status, 409);
  assert.deepEqual([viec('d1').src, viec('d1').st, viec('m1').src, viec('m1').st, viec('z')], ['deliv', 'wait', 'move', 'wait', undefined]);
  assert.equal((await di('d1', 'sent')).status, 409);
}));

test('nhân viên cắt không hủy được đơn mình lập hồi còn bán hàng; thủ kho không sửa được lời dặn trên phiếu bán', () => shop(async ({ s, ad, chu, ban, a, ok, post, ops, don, ban1, di, db, viec }) => {
  ok(await don('d3', [LE()], { who: '@shop' }, ban.cookie));
  ok(await post('/api/accounts/' + ban.uid, { role: 'cutter' }, ad));
  assert.equal((await di('d3', 'cancel', { why: 'x' }, ban.cookie)).status, 403); assert.equal(db('deliv').d3.st, 'wait');
  const kho = await taoTk(s, ad, { username: 'thukho', role: 'stock' });
  ok(await ban1('m1', [LE(5)], { cut: { to: a.uid, note: 'Cắt thẳng' } }, chu.cookie));
  assert.equal((await ops([{ type: 'set', c: 'moves', id: 'm1', data: { ...db('moves').m1, cut: { note: 'Sai' } } }], kho.cookie)).status, 403);
  assert.equal(viec('m1').note, 'Cắt thẳng');
}));

test('đơn, phiếu có từ trước khi có người cắt: sửa mà phần cắt không đổi thì không sinh việc, trừ khi chủ shop chọn người cắt', async () => {
  await shop(async ({ s, ad, chu, ok, ops, phieu, ban1, don, db, viec }) => {
    ok(await ban1('m1', [LE(5)])); ok(await ban1('m2', [LE(6)], { no: 2 })); ok(await don('d1', [LE()], {}, chu.cookie)); ok(await don('d2', [LE(2)], {}, chu.cookie));
    const a = await taoTk(s, ad, { username: 'cat1', role: 'cutter' });
    const sua = async (cu, moi, lines, cut) => { const m = db('moves')[cu], v = { m, type: 'out', no: m.no, py: [], ex: [], rl: [], ho: [], at: 1, edit: 1 };
      ok(await ops([{ type: 'del', c: 'moves', id: cu }, { type: 'set', c: 'voids', id: cu, data: v }], ad));
      ok(await ops([{ type: 'set', c: 'moves', id: moi, data: { ...phieu(lines, { no: moi, edited: m.no }), ...(cut ? { cut } : {}) } }, { type: 'set', c: 'voids', id: cu, data: { ...v, rep: moi, repId: moi } }], ad)); };
    await sua('m1', 'm1b', [LE(5)], { to: '', note: '' }); assert.equal(viec('m1b'), undefined);
    await sua('m1b', 'm1c', [LE(4)]); assert.equal(viec('m1c').st, 'wait', 'đổi số mét thì phải cắt');
    await sua('m2', 'm2b', [LE(6)], { to: a.uid }); assert.equal(viec('m2b').who, a.uid);
    ok(await don('d1', [LE()], { addr: 'mới', cut: { to: '', note: '' } }, chu.cookie)); assert.equal(viec('d1'), undefined);
    ok(await don('d2', [LE(2)], { cut: { to: a.uid } }, chu.cookie)); assert.equal(viec('d2').who, a.uid);
  }, { crew: false });
});
