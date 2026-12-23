// Đặc tả hành vi hiện tại của server (server/server.mjs). Mỗi test chạy một server riêng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, api, dangNhap as login, admin, taoTk } from './helpers/server.mjs';

// Ảnh chụp mọi file trong thư mục dữ liệu (đường dẫn → nội dung) để khẳng định "không ghi gì".
// Tên bảng "../x" sẽ thành <dữ liệu>/db/../x.json, vẫn nằm trong thư mục này nên ảnh chụp bắt được.
function dirSnap(dir) {
  const out = {};
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8'); } };
  walk(dir); return out;
}
async function noWrite(s, fn) {
  const before = dirSnap(s.dataDir);
  await fn();
  await new Promise(r => setTimeout(r, 100));
  assert.deepEqual(dirSnap(s.dataDir), before, 'bị từ chối nhưng thư mục dữ liệu đã đổi');
}

test('server phục vụ trang app có chèn shim', async () => {
  const s = await startServer();
  try {
    const r = await fetch(s.url + '/');
    assert.equal(r.status, 200);
    // shim phải nạp trước mã app (app gọi window.claude ngay khi chạy)
    assert.match(await r.text(), /<script src="\/kamy-shim\.js"><\/script>\s*<script src="\/app\.js"><\/script>/);
  } finally { await s.stop(); }
});

/* ---------- tiện ích ---------- */
const me = (s, cookie) => api(s.url, '/api/me', { cookie });
const set = (s, cookie, c, id, data) => api(s.url, '/api/set', { cookie, body: { c, id, data } });
async function withServer(opts, fn) {
  const s = await startServer(opts);
  try { return await fn(s); } finally { await s.stop(); }
}
// Admin đăng nhập, tạo nhân viên với đúng các quyền `rights`.
async function chuVaNhanVien(s, rights = []) {
  const chu = await admin(s);
  const nv = await taoTk(s, chu, { username: 'nhanvien', rights });
  return { chu, nv: nv.cookie, nvUid: nv.uid };
}

// Đọc luồng SSE: trả về hàm next() lấy sự kiện kế tiếp {event, data}, và close().
async function openEvents(s, cookie) {
  const ac = new AbortController();
  const r = await fetch(s.url + '/api/events', { headers: { cookie }, signal: ac.signal });
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  async function next(ms = 3000) {
    const deadline = Date.now() + ms;
    for (;;) {
      const i = buf.indexOf('\n\n');
      if (i >= 0) {
        const raw = buf.slice(0, i); buf = buf.slice(i + 2);
        if (raw.startsWith(':')) continue; // ping
        const ev = /^event: (.*)$/m.exec(raw)?.[1];
        const data = JSON.parse(/^data: (.*)$/m.exec(raw)?.[1] ?? 'null');
        return { event: ev, data };
      }
      const left = deadline - Date.now();
      if (left <= 0) throw new Error('Không nhận được sự kiện SSE');
      const chunk = await Promise.race([reader.read(), new Promise((_, rej) => setTimeout(() => rej(new Error('Không nhận được sự kiện SSE')), left))]);
      if (chunk.done) throw new Error('SSE đóng');
      buf += dec.decode(chunk.value, { stream: true });
    }
  }
  return { next, close: () => ac.abort() };
}

/* ---------- đăng nhập ---------- */
test('chưa đăng nhập thì /api/me trả 401', () => withServer({}, async s => {
  const r = await me(s);
  assert.equal(r.status, 401);
  assert.equal(r.json.error, 'login');
}));

test('sai mật khẩu, sai tên tài khoản: cùng một câu báo', () => withServer({}, async s => {
  for (const [u, p] of [['admin', '654321'], ['khong-co', '123456'], ['admin@x.vn', 'mat-khau-admin']]) {
    const r = await login(s, u, p);
    assert.deepEqual([r.status, r.json.error], [401, 'Sai tài khoản hoặc mật khẩu'], u);
  }
}));

test('không tự đăng ký được: tên lạ không tạo gì', () => withServer({}, async s => {
  await noWrite(s, () => login(s, 'nguoi-la', '123456'));
}));

test('thiếu tên tài khoản hoặc mật khẩu, hoặc sai kiểu', () => withServer({}, async s => {
  for (const body of [{}, { username: 'admin' }, { password: 'x' }, { username: { a: 1 }, password: ['x'] }])
    assert.equal((await api(s.url, '/api/login', { body })).status, 401, JSON.stringify(body));
}));

test('KAMY_AUTH=none: không cần đăng nhập, là chủ Demo', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  const r = await me(s);
  assert.equal(r.status, 200);
  assert.equal(r.json.role, 'admin');
  assert.equal(r.json.owner, true);
}));

/* ---------- quyền ghi (mau-code/firestore.rules) ---------- */
test('nhân viên không ghi được settings, staff, invites', () => withServer({}, async s => {
  const { nv } = await chuVaNhanVien(s);
  for (const c of ['settings', 'staff', 'invites']) {
    let r; await noWrite(s, async () => { r = await set(s, nv, c, 'x', { a: 1 }); });
    assert.equal(r.status, 403, c);
    assert.equal(r.json.error, 'permission-denied', c);
  }
}));

test('nhân viên có quyền kho ghi được mẫu vải', () => withServer({}, async s => {
  // Từ kế hoạch 3 nhân viên cần quyền chi tiết (k_edit để sửa mẫu vải); không quyền thì 403 (test/server.quyen.test.mjs).
  const { nv } = await chuVaNhanVien(s, ['k_edit']);
  assert.equal((await set(s, nv, 'fabrics', 'f1', { code: 'K01' })).status, 200);
}));

test('nhân viên chỉ ghi members của chính mình', () => withServer({}, async s => {
  const { nv, nvUid } = await chuVaNhanVien(s);
  assert.equal((await set(s, nv, 'members', nvUid, { name: 'NV' })).status, 200);
  assert.equal((await set(s, nv, 'members', 'khac', { name: 'X' })).status, 403);
}));

test('tên bảng hoặc id lạ bị từ chối', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  await noWrite(s, async () => {
    const a = await set(s, null, '../x', 'a', { a: 1 });
    assert.equal(a.status, 400);
    assert.equal(a.json.error, 'invalid-argument');
    for (const [c, id] of [['fabrics', 'a/b'], ['..', 'a'], ['fabrics', '..'], ['.', 'a']])
      assert.equal((await set(s, null, c, id, { a: 1 })).status, 400, c + '/' + id);
  });
}));

test('đối chứng: ghi hợp lệ thì thư mục dữ liệu đổi', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  await assert.rejects(noWrite(s, () => set(s, null, 'fabrics', 'f1', { code: 'K01' })), /thư mục dữ liệu đã đổi/);
}));

test('data không phải object bị từ chối', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  await noWrite(s, async () => assert.equal((await set(s, null, 'fabrics', 'f1', 5)).status, 400));
}));

test('xóa bản ghi', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  assert.equal((await set(s, null, 'holds', 'f1', { status: 'open' })).status, 200);
  const r = await api(s.url, '/api/delete', { body: { c: 'holds', id: 'f1' } });
  assert.equal(r.status, 200);
  const saved = JSON.parse(fs.readFileSync(path.join(s.dataDir, 'db', 'holds.json'), 'utf8'));
  assert.equal('f1' in saved, false);
}));

/* ---------- đồng bộ thời gian thực ---------- */
test('SSE gửi snapshot ngay khi kết nối', () => withServer({ env: { KAMY_AUTH: 'none' } }, async s => {
  await set(s, null, 'fabrics', 'f1', { code: 'K01' });
  const ev = await openEvents(s);
  try {
    const e = await ev.next();
    assert.equal(e.event, 'snapshot');
    assert.deepEqual(e.data.fabrics.f1, { code: 'K01' });
  } finally { ev.close(); }
}));

test('ghi xong thì máy khác nhận op', () => withServer({}, async s => {
  const { chu, nv } = await chuVaNhanVien(s);
  const ev = await openEvents(s, nv);
  try {
    assert.equal((await ev.next()).event, 'snapshot');
    await set(s, chu, 'fabrics', 'f2', { code: 'K02' });
    const e = await ev.next();
    assert.equal(e.event, 'op');
    assert.equal(e.data.type, 'set');
    assert.equal(e.data.c, 'fabrics');
    assert.equal(e.data.id, 'f2');
  } finally { ev.close(); }
}));

/* ---------- chặn Google, giao diện ---------- */
test('chặn index khi KAMY_NOINDEX=1', () => withServer({ env: { KAMY_NOINDEX: '1' } }, async s => {
  const r = await fetch(s.url + '/');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(await (await fetch(s.url + '/robots.txt')).text(), /Disallow: \//);
}));

test('trang app không chèn CSS giao diện', () => withServer({}, async s => {
  assert.doesNotMatch(await (await fetch(s.url + '/')).text(), /theme-[a-z0-9-]+\.css/);
}));

test('tên bảng, id trùng thuộc tính gốc của object bị từ chối', async (t) => {
  const srv = await startServer({ env: { KAMY_AUTH: 'none' } });
  t.after(() => srv.stop());
  for (const bad of ['__proto__', 'constructor', 'prototype', 'toString']) {
    assert.equal((await api(srv.url, '/api/set', { body: { c: bad, id: 'x', data: { a: 1 } } })).status, 400, 'bảng ' + bad);
    assert.equal((await api(srv.url, '/api/set', { body: { c: 'fabrics', id: bad, data: { a: 1 } } })).status, 400, 'id ' + bad);
    assert.equal((await api(srv.url, '/api/delete', { body: { c: 'fabrics', id: bad } })).status, 400, 'xóa ' + bad);
  }
});
