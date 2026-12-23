// CR-041: server chặn ghi lùi vào ngày đã chốt và bán lấn hàng đang giữ khi chưa nhập mật mã; đọc lại số mét.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

const PIN = '2468', DAY = 864e5, now = Date.now();
const key = (t, br = '') => (br ? br + '_' : '') + new Date(t + 7 * 36e5).toISOString().slice(0, 10).replaceAll('-', '');
const OLD = now - 3 * DAY;
async function shop(fn) {
  const s = await startServer();
  try {
    const chu = await admin(s);
    const set = (ck, c, id, data) => api(s.url, '/api/set', { cookie: ck, body: { c, id, data } });
    const batch = (ck, ...ops) => api(s.url, '/api/batch', { cookie: ck, body: { ops: ops.map(([c, id, data]) => (data ? { type: 'set', c, id, data } : { type: 'del', c, id })) } });
    const ok = async (r) => assert.equal((await r).status, 200);
    await ok(set(chu, 'settings', 'shop', { name: 'S', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') }));
    await ok(set(chu, 'fabrics', 'f', { code: 'K01', colors: ['Đen'], unit: 'm' }));
    await ok(set(chu, 'rolls', 'r1', { fab: 'f', color: 'Đen', len: 50, left: 50, cost: 1 }));
    await ok(set(chu, 'rolls', 'r2', { fab: 'f', color: 'Đen', len: 30, left: 30, cost: 1 }));
    await ok(set(chu, 'closings', key(OLD), { date: key(OLD) }));
    await ok(set(chu, 'closings', key(now), { date: key(now) }));
    const nv = (await taoTk(s, chu, { username: 'nhanvien', rights: ['b_out', 'e_edit', 'p_pay', 'd_cancel', 'n_in'] })).cookie;
    await fn({ s, chu, nv, set, batch, pin: () => api(s.url, '/api/pin', { cookie: nv, body: { pin: PIN } }) });
  } finally { await s.stop(); }
}
const sale = (roll, qty, at = now, more = {}) => ({ type: 'out', no: 'B' + at + roll + qty, partner: '', at, total: qty, lines: [{ fab: 'f', color: 'Đen', qty, price: 1, cuts: [{ roll, qty, ...more }] }] });
const roll = (left, len = 50) => ({ fab: 'f', color: 'Đen', len, left, cost: 1 });

test('ghi thêm vào ngày đã qua và đã chốt phải có mật mã; hôm nay đã chốt thì vẫn bán được', () => shop(async ({ nv, set, batch, pin }) => {
  const r = await batch(nv, ['moves', 's1', sale('r1', 5, OLD)], ['rolls', 'r1', roll(45)]);
  assert.equal(r.status, 403); assert.equal(r.json.error, 'closed-day');
  assert.equal((await set(nv, 'expenses', 'e1', { cat: 'other', amount: 5, at: OLD })).json.error, 'closed-day');
  assert.equal((await set(nv, 'payments', 'p1', { dir: 'in', amount: 5, at: OLD })).json.error, 'closed-day');
  assert.equal((await set(nv, 'expenses', 'e2', { cat: 'other', amount: 5, at: OLD - DAY })).status, 200, 'ngày chưa chốt');
  assert.equal((await batch(nv, ['moves', 's2', sale('r1', 5)], ['rolls', 'r1', roll(45)])).status, 200, 'hôm nay');
  await pin();
  assert.equal((await batch(nv, ['moves', 's1', sale('r1', 5, OLD)], ['rolls', 'r1', roll(40)])).status, 200);
}));

test('phiếu sửa giữ ngày gốc đã chốt: không đòi mật mã lần hai; đổi sang ngày chốt khác thì đòi', () => shop(async ({ chu, nv, set, batch }) => {
  const m = { ...sale('r1', 5, OLD), no: 'B1' };
  const v = { no: 'B1', type: 'out', br: '', edit: 1, vAt: now, m, py: [], ex: [], rl: [], ho: [] };
  await set(chu, 'voids', 'm1', v); await set(chu, 'closings', key(OLD - DAY), { date: 'x' });
  const n = { ...sale('r1', 6, OLD), no: 'B2', edited: 'B1' }, pay = { dir: 'in', amount: 6, at: OLD, move: 'm2' };
  const go = (at) => batch(nv, ['moves', 'm2', { ...n, at }], ['voids', 'm1', { ...v, rep: 'B2', repId: 'm2' }], ['payments', 'p2', { ...pay, at }]);
  assert.equal((await go(OLD - DAY)).json.error, 'closed-day');
  assert.equal((await go(OLD)).status, 200);
}));

test('bán lấn phần đang giữ cho khách: chặn khi chưa có mật mã; lấy đúng phần giữ thì không', () => shop(async ({ chu, nv, set, batch, pin }) => {
  await set(chu, 'partners', 'k', { kind: 'customer', name: 'Khách K' });
  await set(chu, 'holds', 'h1', { status: 'open', partner: 'k', lines: [{ fab: 'f', color: 'Đen', qty: 60, sel: ['r2'] }] });
  assert.equal((await batch(nv, ['moves', 'a', sale('r1', 20)], ['rolls', 'r1', roll(30)])).status, 200, 'còn đúng 60 cho phần giữ');
  assert.equal((await batch(nv, ['moves', 'b', sale('r1', 1)], ['rolls', 'r1', roll(29)])).json.error, 'held-stock');
  const h = { status: 'done', partner: 'k', move: 'c', lines: [{ fab: 'f', color: 'Đen', qty: 60, sel: ['r2'] }] };
  assert.equal((await batch(nv, ['deliv', 'd', { st: 'wait', partner: 'k', lines: [{ fab: 'f', color: 'Đen', cuts: [{ roll: 'r1', qty: 5 }] }] }])).json.error, 'held-stock', 'báo hàng');
  assert.equal((await batch(nv, ['moves', 'c', sale('r1', 30)], ['rolls', 'r1', roll(0)], ['holds', 'h1', h])).status, 200, 'chính khách đó lấy');
  await set(chu, 'holds', 'h2', { status: 'open', partner: 'k', lines: [{ fab: 'f', color: 'Đen', qty: 30, sel: ['r2'] }] });
  await pin();
  assert.equal((await batch(nv, ['moves', 'e', sale('r2', 5)], ['rolls', 'r2', roll(25, 30)])).status, 200);
}));

test('bán đúng cây đã chọn giữ cho khách khác cũng bị chặn, dù tổng còn đủ; nơi khác không tính', () => shop(async ({ chu, nv, set, batch }) => {
  await set(chu, 'holds', 'h1', { status: 'open', partner: 'k', lines: [{ fab: 'f', color: 'Đen', qty: 30, sel: ['r2'] }] });
  assert.equal((await batch(nv, ['moves', 'b', sale('r2', 30, now, { whole: 1 })], ['rolls', 'r2', roll(0, 30)])).json.error, 'held-stock');
  await set(chu, 'rolls', 'x', { ...roll(10), br: 'cn' });
  assert.equal((await batch(nv, ['moves', 'cn1', { ...sale('x', 10), br: 'cn' }], ['rolls', 'x', { ...roll(0), br: 'cn' }])).status, 200);
}));

test('/api/left: số mét mới nhất của đúng các cây hỏi; người ngoài quyền không đọc được', () => shop(async ({ s, chu, nv }) => {
  const r = await api(s.url, '/api/left', { cookie: nv, body: { ids: ['r1', 'r2', 'khong-co'] } });
  assert.deepEqual(r.json, { left: { r1: 50, r2: 30, 'khong-co': null } });
  assert.equal((await api(s.url, '/api/left', { cookie: nv, body: { ids: 'r1' } })).status, 400);
  const giao = (await taoTk(s, chu, { username: 'nguoigiao', role: 'shipper' })).cookie;
  assert.equal((await api(s.url, '/api/left', { cookie: giao, body: { ids: ['r1'] } })).status, 403);
}));

test('cắt lẻ từ cây đang giữ cho khách khác cũng bị chặn, kể cả máy gửi không ghi là nguyên cây', () => shop(async ({ chu, nv, set, batch }) => {
  await set(chu, 'holds', 'h1', { status: 'open', partner: 'k', lines: [{ fab: 'f', color: 'Đen', qty: 30, sel: ['r2'] }] });
  assert.equal((await batch(nv, ['moves', 'b', sale('r2', 5)], ['rolls', 'r2', roll(25, 30)])).json.error, 'held-stock');
  assert.equal((await batch(nv, ['moves', 'b', sale('r1', 5)], ['rolls', 'r1', roll(45)])).status, 200);
}));

test('dữ liệu hỏng bị trả về: ngày hẹn không phải ngày, đơn đặt không có dòng, thời điểm quá lớn', () => shop(async ({ chu, nv, set }) => {
  const d = { no: 'DH1', partner: 'k', st: 'open', at: now, eta: '', lines: [{ code: 'K01', color: '', qty: 1, unit: 'm' }] };
  for (const x of [{ eta: '<img src=x onerror=alert(1)>' }, { eta: 5 }, { eta: '2026-1-2' }, { lines: 'x' }, { lines: [null] }]) for (const ck of [nv, chu]) assert.equal((await set(ck, 'porders', 'd', { ...d, ...x })).status, 400, JSON.stringify(x));
  assert.equal((await set(nv, 'porders', 'd', { ...d, eta: '2026-12-30' })).status, 200);
  assert.equal((await set(nv, 'expenses', 'e', { cat: 'other', amount: 1, at: 1e18 })).status, 400);
}));
