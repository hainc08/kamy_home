// CR-019: khung nhắn tin chung của admin, chủ shop, Bán hàng, Thủ kho ở mọi nơi. Người giao không thấy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

async function shop(fn) {
  const s = await startServer();
  try {
    const ad = await admin(s);
    const [chu, ban, kho, giao] = await Promise.all([taoTk(s, ad, { username: 'chushop', role: 'owner' }), taoTk(s, ad, { username: 'banhang' }), taoTk(s, ad, { username: 'thukho', role: 'stock' }), taoTk(s, ad, { username: 'giao1', role: 'shipper' })]);
    const goi = (type, c, id, data, ck, more) => api(s.url, '/api/batch', { cookie: ck, body: { ops: [{ type, c, id, data, ...more }] } });
    const tin = (id, text, ck, more) => goi('set', 'chat', id, { text, ...more }, ck);
    const bang = c => { try { return JSON.parse(fs.readFileSync(s.dataDir + '/db/' + c + '.json', 'utf8')); } catch { return {}; } };
    await fn({ s, ad, chu, ban, kho, giao, goi, tin, bang });
  } finally { await s.stop(); }
}

test('server: tự ghi tên, vai, giờ của người gửi; tin rỗng, quá dài, sửa tin đều bị từ chối; người giao không gửi được', () => shop(async ({ ban, chu, giao, ad, tin, bang }) => {
  const t0 = Date.now();
  assert.equal((await tin('t1', '  Chào cả nhà  ', ban.cookie, { by: 'Chủ', byId: 'x', role: 'owner', at: 5, auto: 1, thua: 1 })).status, 200);
  const x = bang('chat').t1;
  assert.deepEqual({ ...x, at: 0 }, { text: 'Chào cả nhà', by: 'banhang', byId: ban.uid, role: 'sales', at: 0 });
  assert.ok(x.at >= t0);
  for (const t of ['', '   ', 'a'.repeat(2001), 5]) assert.equal((await tin('t2', t, ban.cookie)).status, 400, String(t).slice(0, 5));
  for (const ck of [ban.cookie, chu.cookie, ad]) assert.equal((await tin('t1', 'sửa', ck)).status, 403);
  assert.equal((await tin('t3', 'x', giao.cookie)).status, 403);
  assert.deepEqual(Object.keys(bang('chat')), ['t1']);
}));

test('server: người gửi xóa tin mình; người khác không; chủ shop, admin xóa mọi tin và có nhật ký', () => shop(async ({ ban, kho, chu, ad, goi, tin, bang }) => {
  for (const id of ['a', 'b', 'c']) await tin(id, 'tin ' + id, ban.cookie);
  assert.equal((await goi('del', 'chat', 'a', undefined, kho.cookie)).status, 403);
  assert.equal((await goi('del', 'chat', 'a', undefined, ban.cookie)).status, 200);
  assert.equal(Object.values(bang('logs')).filter(l => l.act === 'chat').length, 0);
  assert.equal((await goi('del', 'chat', 'b', undefined, chu.cookie)).status, 200, 'không cần mật mã');
  assert.equal((await goi('del', 'chat', 'c', undefined, ad)).status, 200);
  assert.deepEqual(Object.values(bang('logs')).filter(l => l.act === 'chat').map(l => l.by).sort(), ['Admin', 'chushop']);
  assert.deepEqual(bang('chat'), {});
  const cu = { text: 'cũ', by: 'Ai đó', byId: 'z', role: 'sales', at: 9 };
  assert.equal((await goi('set', 'chat', 'cu', cu, ad, { raw: 1 })).status, 200);
  assert.deepEqual(bang('chat').cu, cu, 'khôi phục sao lưu giữ nguyên');
}));

async function donHang({ goi, ad, giao }) {
  for (const [c, id, d] of [['fabrics', 'f1', { code: 'K01', unit: 'm', colors: ['Đen'] }], ['rolls', 'c1', { fab: 'f1', color: 'Đen', n: 1, len: 50, left: 50, cost: 40000 }], ['partners', 'kh', { kind: 'customer', name: 'Khách Thử' }]]) assert.equal((await goi('set', c, id, d, ad)).status, 200);
  const r = await goi('set', 'deliv', 'd1', { partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 10 }] }], who: giao.uid }, ad);
  assert.equal(r.status, 200, JSON.stringify(r.json));
}

test('server: báo hàng, hủy đơn tự có một dòng trong khung chat, kèm mã đơn, không có giá', () => shop(async x => {
  await donHang(x);
  const { s, ad, bang } = x;
  assert.equal((await api(s.url, '/api/deliv/d1', { cookie: ad, body: { act: 'cancel', why: 'Khách thôi' } })).status, 200);
  const L = Object.values(bang('chat')).sort((a, b) => a.at - b.at), no = bang('deliv').d1.no;
  assert.deepEqual(L.map(t => [t.deliv, t.auto, t.byId]), [['d1', 1, L[0].byId], ['d1', 1, L[0].byId]]);
  assert.match(L[0].text, new RegExp('^Báo hàng ' + no + '.*Khách Thử.*K01 Đen 10 m$'));
  assert.match(L[1].text, new RegExp('^Hủy đơn ' + no + '.*Khách thôi'));
}));

test('hai máy: tin hiện ngay, đếm chưa đọc ở nút Bàn giao, chuông tắt bật được; tin có mã HTML hiện nguyên chữ', () => shop(async ({ s, chu, ban }) => {
  const [a, b] = await Promise.all([openApp(s.url, { cookie: chu.cookie, viewport: { width: 375, height: 800 } }), openApp(s.url, { cookie: ban.cookie, viewport: { width: 375, height: 800 } })]);
  try {
    const p = a.page, q = b.page;
    await q.click('#hdv'); await q.click('#dvtab [data-dvt="chat"]');
    await q.fill('#cht', '<img src=x onerror=alert(1)> Chiều nay giao nhé'); await q.click('#chs');
    await q.waitForFunction(() => document.querySelector('#cht').value === '');
    await p.waitForFunction(() => /💬\s*1/.test(document.querySelector('#hdv').textContent));
    await p.click('#hdv');
    assert.match(await p.innerText('#dvtab [data-dvt="chat"]'), /1/);
    await p.click('#dvtab [data-dvt="chat"]');
    const t = await p.innerText('#chl');
    assert.match(t, /Hôm nay[\s\S]*banhang · bán hàng[\s\S]*<img src=x onerror=alert\(1\)> Chiều nay giao nhé/i);
    assert.equal(await p.locator('#chl img').count(), 0);
    await p.click('#nav [data-v="kho"]');
    assert.doesNotMatch(await p.innerText('#hdv'), /💬/, 'đọc rồi thì hết đếm');
    assert.doesNotMatch(await q.innerText('#dvtab [data-dvt="chat"]'), /\d/, 'tin mình gửi không tính chưa đọc');
    await p.click('#hdv');
    const chuong = await p.getAttribute('#chb', 'aria-pressed'); await p.click('#chb');
    assert.notEqual(await p.getAttribute('#chb', 'aria-pressed'), chuong);
    // chủ shop xóa tin của người khác; người bán không thấy nút xóa trên tin của chủ shop
    await p.fill('#cht', 'Ok'); await p.click('#chs');
    await q.waitForFunction(() => /Ok/.test(document.querySelector('#chl').innerText));
    assert.equal(await q.locator('#chl [data-chd]').count(), 1);
    assert.equal(await p.locator('#chl [data-chd]').count(), 2);
    await p.locator('#chl [data-chd]').first().click(); await p.click('#sh2 [data-y]');
    await q.waitForFunction(() => !/Chiều nay/.test(document.querySelector('#chl').innerText));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual([...a.errors, ...b.errors], []);
  } finally { await Promise.all([a.close(), b.close()]); }
}));

test('chia theo ngày, tìm không dấu, dòng của đơn bấm mở được đơn; đang gõ mà tin mới về vẫn còn chữ', () => shop(async x => {
  const { s, ad, chu, goi, tin, ban } = x;
  const t = (id, text, at) => goi('set', 'chat', id, { text, by: 'Cũ', byId: 'z', role: 'sales', at }, ad, { raw: 1 });
  await t('t1', 'Vải Kate về rồi', Date.UTC(2026, 10, 2, 3)); await t('t2', 'Nhớ khóa cửa', Date.UTC(2026, 10, 3, 3)); await donHang(x);
  const a = await openApp(s.url, { cookie: chu.cookie, viewport: { width: 1366, height: 800 } }), p = a.page;
  try {
    await p.click('#hdv'); await p.click('#dvtab [data-dvt="chat"]');
    assert.match(await p.innerText('#chl'), /02\/11\/2026[\s\S]*Vải Kate[\s\S]*03\/11\/2026[\s\S]*Nhớ khóa[\s\S]*Hôm nay[\s\S]*Báo hàng BG/);
    await p.fill('#cht', 'đang gõ'); await tin('t9', 'tin mới', ban.cookie);
    await p.waitForFunction(() => /tin mới/.test(document.querySelector('#chl').innerText));
    assert.equal(await p.inputValue('#cht'), 'đang gõ');
    await p.fill('#chq', 'vai kate');
    assert.deepEqual(await p.$$eval('#chl .msg', L => L.length), 1);
    await p.fill('#chq', '');
    await p.click('#chl [data-cho]'); await p.waitForSelector('#sh [data-dvw]');
    assert.deepEqual(a.errors, []);
  } finally { await a.close(); }
}));

test('server: gói khôi phục sao lưu (raw) của admin vẫn không ghi được bảng quyền nhân viên', () => shop(async ({ goi, ad, ban, bang }) => {
  const cu = bang('staff')[ban.uid];
  assert.equal((await goi('set', 'staff', ban.uid, { rights: { r_all: true } }, ad, { raw: 1 })).status, 403);
  assert.deepEqual(bang('staff')[ban.uid], cu);
}));

test('đồng hồ máy chạy nhanh 10 phút: gửi tin xong vẫn đếm được tin trả lời', () => shop(async ({ s, chu, ban, tin }) => {
  const a = await openApp(s.url, { cookie: chu.cookie }), p = a.page;
  try {
    await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 600e3; });
    await p.route('**/api/batch', async r => { await new Promise(f => setTimeout(f, 300)); await r.continue(); });
    await p.click('#hdv'); await p.click('#dvtab [data-dvt="chat"]'); await p.fill('#cht', 'Chào'); await p.click('#chs');
    await p.waitForFunction(() => document.querySelector('#cht').value === '');
    await p.click('#nav [data-v="kho"]'); await tin('t1', 'Chào lại', ban.cookie);
    await p.waitForFunction(() => /💬\s*1/.test(document.querySelector('#hdv').textContent), null, { timeout: 3000 });
  } finally { await a.close(); }
}));
