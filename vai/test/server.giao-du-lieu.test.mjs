// CR-019: máy của nhân viên giao chỉ nhận đúng phần đơn của mình, không có giá, nợ, cước, đơn người khác.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';
import { workView } from '../server/giao.mjs';

/** Mở /api/events và gom mọi thứ server gửi xuống. */
async function nghe(s, cookie) {
  const ac = new AbortController(), evs = [], cho = new Set();
  const r = await fetch(s.url + '/api/events', { headers: { cookie }, signal: ac.signal });
  let het = false;
  (async () => {
    let buf = '';
    try {
      for await (const b of r.body.pipeThrough(new TextDecoderStream())) {
        buf += b;
        for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
          const x = buf.slice(0, i), ev = /^event: (.*)$/m.exec(x)?.[1], data = /^data: (.*)$/m.exec(x)?.[1];
          if (ev) evs.push({ ev, raw: data, data: JSON.parse(data) });
        }
        cho.forEach(f => f());
      }
    } catch {}
    het = true; cho.forEach(f => f());
  })();
  const doi = (dk) => new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('chờ quá lâu: ' + evs.map(e => e.ev))), 4000);
    const f = () => { if (dk()) { clearTimeout(t); cho.delete(f); ok(); } };
    cho.add(f); f();
  });
  const cuoi = () => evs.at(-1).data;
  return { evs, doi, cuoi, het: () => het, dong: () => ac.abort() };
}

async function shop(fn) {
  const s = await startServer(), mo = [];
  try {
    const ad = await admin(s);
    const [chu, ban, g1, g2] = await Promise.all([taoTk(s, ad, { username: 'chushop', role: 'owner' }), taoTk(s, ad, { username: 'banhang' }), taoTk(s, ad, { username: 'giao1', role: 'shipper' }), taoTk(s, ad, { username: 'giao2', role: 'shipper' })]);
    const set = async (c, id, data, ck = ad) => { const r = await api(s.url, '/api/set', { cookie: ck, body: { c, id, data } }); assert.equal(r.status, 200, c + '/' + id + JSON.stringify(r.json)); };
    const buoc = async (id, act, args, ck) => { const r = await api(s.url, '/api/deliv/' + id, { cookie: ck, body: { act, ...args } }); assert.equal(r.status, 200, JSON.stringify(r.json)); };
    await set('settings', 'branches', { list: [{ id: 'b1', name: 'Chi nhánh Một' }] });
    await set('settings', 'shop', { name: 'BIMAT-shop' });
    await set('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], cost: 777001, price: 777002, note: 'BIMAT-vai' });
    await set('rolls', 'c1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 777003 });
    await set('rolls', 'c2', { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 30, cost: 777003 });
    await set('partners', 'kh', { kind: 'customer', name: 'Khách Thử', phone: '0900000101', addr: 'Số 1', ob: 777004, note: 'BIMAT-khach' });
    await set('partners', 'k2', { kind: 'customer', name: 'BIMAT-khach-hai' });
    await set('partners', 'xe', { kind: 'service', name: 'Xe Thử', note: 'BIMAT-xe' });
    const don = (o = {}) => ({ partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 10 }] }], shipTo: 'xe', ship: 777005, phone: '0900000101', addr: 'Số 1', note: 'Gọi trước', who: g1.uid, ...o });
    await fn({ s, ad, chu, ban, g1, g2, set, buoc, don, nghe: async ck => { const n = await nghe(s, ck); mo.push(n); await n.doi(() => n.evs.length); return n; } });
  } finally { mo.forEach(n => n.dong()); await s.stop(); }
}
const DON = { no: 'x', st: 'wait', to: 'Khách Thử', from: 'Cửa hàng chính', phone: '0900000101', addr: 'Số 1', ship: 'Xe Thử', note: 'Gọi trước', why: '', n: 1, at: 1,
  lines: [{ name: 'K01 Kate', color: 'Đen', unit: 'm', cuts: [{ roll: 'Lô L1 · cây 1', qty: 10, left: 50 }] }] };

test('máy người giao nhận đúng từng trường của đơn mình, không gì khác', () => shop(async ({ g1, g2, set, don, ban, nghe }) => {
  await set('deliv', 'd1', don()); await set('deliv', 'd2', don({ partner: 'k2', who: g2.uid }));
  await set('deliv', 'd3', don({ partner: 'k2', who: '@shop' }));
  await set('chat', 't1', { text: 'BIMAT-tin' });
  const n = await nghe(g1.cookie), { $v, ...x } = n.cuoi();
  const { no, at } = x.work.d1;
  assert.match(no, /^BG/);
  assert.deepEqual(x, { work: { d1: { ...DON, no, at } }, staff: { [g1.uid]: { role: 'shipper' } } });
  assert.deepEqual(Object.keys($v.docs), []);
  assert.doesNotMatch(n.evs[0].raw, /77700|BIMAT/);
  // Việc của người khác không làm máy này nhận gì; việc của mình thì chỉ nhận ảnh chụp.
  await set('deliv', 'd2', don({ partner: 'k2', who: g2.uid, note: 'x' })); await set('partners', 'k3', { kind: 'customer', name: 'BIMAT-ba' }, ban.cookie);
  await set('rolls', 'c1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 6, cost: 777003 });
  await n.doi(() => n.cuoi().work.d1.lines[0].cuts[0].left === 6);
  assert.equal(n.evs.length, 2);
  assert.deepEqual(n.evs.map(e => e.ev), ['snapshot', 'snapshot']);
  assert.doesNotMatch(n.evs.map(e => e.raw).join(), /77700|BIMAT/);
}));

test('đổi người giao, hủy đơn: đơn mất khỏi máy cũ ngay; giao xong thì đủ số thật; đổi vai thì nhận dữ liệu của vai mới', () => shop(async ({ s, ad, chu, g1, g2, set, buoc, don, nghe }) => {
  await set('deliv', 'd1', don());
  const [a, b] = await Promise.all([nghe(g1.cookie), nghe(g2.cookie)]);
  assert.deepEqual(b.cuoi().work, {});
  await buoc('d1', 'assign', { to: g2.uid }, chu.cookie);
  await Promise.all([a.doi(() => !a.cuoi().work.d1), b.doi(() => b.cuoi().work.d1)]);
  await buoc('d1', 'sent', { real: [[8]] }, g2.cookie);
  await b.doi(() => b.cuoi().work.d1.st === 'sent');
  assert.deepEqual([b.cuoi().work.d1.lines[0].cuts[0].real, typeof b.cuoi().work.d1.end], [8, 'number']);
  await buoc('d1', 'back', { why: 'Thiếu cây' }, chu.cookie);
  await b.doi(() => b.cuoi().work.d1.st === 'wait');
  assert.deepEqual([b.cuoi().work.d1.why, b.cuoi().work.d1.lines[0].cuts[0]], ['Thiếu cây', { roll: 'Lô L1 · cây 1', qty: 10, left: 50 }]);
  await buoc('d1', 'cancel', { why: 'Thôi' }, chu.cookie);
  await b.doi(() => !b.cuoi().work.d1);
  assert.equal((await api(s.url, '/api/accounts/' + g2.uid, { cookie: ad, body: { role: 'sales' } })).status, 200);
  await b.doi(() => b.het() || b.cuoi().staff[g2.uid]?.role === 'sales');
}));

test('đơn đã giao chỉ hiện trong ngày (giờ Việt Nam); chủ shop chốt thay cũng tính là đã giao', () => {
  const now = Date.UTC(2026, 11, 21, 18, 30); // 01:30 ngày 22 giờ VN
  const db = { settings: {}, partners: { kh: { name: 'K' } }, fabrics: { f1: { code: 'K01', unit: 'yard' } }, rolls: { r: { left: 5, bulk: 1 } } };
  const d = (st, act, at, who = 'g') => ({ no: 'BG', st, who, partner: 'kh', lines: [{ fab: 'f1', color: '', cuts: [{ roll: 'r', qty: 2, bulk: 1 }, { roll: 'mất', qty: 1 }] }], real: [{ fab: 'f1', color: '', cuts: [{ roll: 'mất', qty: 1 }] }], hist: [{ at: 1, act: 'new' }, { at, act }], at: 1 });
  db.deliv = { nay: d('sent', 'sent', now - 3600e3), qua: d('sent', 'sent', now - 2 * 3600e3), chot: d('done', 'done', now - 60e3), huy: d('cancel', 'cancel', now), khac: d('wait', 'new', now, 'h') };
  const v = workView('g', db, now);
  assert.deepEqual(Object.keys(v).sort(), ['chot', 'nay']);
  assert.deepEqual(v.nay.lines[0].cuts, [{ roll: 'Tồn kỳ trước', qty: 2, left: 5, real: 0 }, { roll: 'cây ?', qty: 1, left: 0, real: 1 }]);
});
