// Server phục vụ mã nguồn trong web/: CSS, JS ghép, file tĩnh. Không lộ file ngoài web/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './helpers/server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');

// Gửi đường dẫn thô (fetch sẽ tự rút gọn "..", nên không thử được tấn công đường dẫn).
function rawGet(url, p) {
  const { hostname, port } = new URL(url);
  return new Promise((resolve, reject) => {
    http.get({ hostname, port, path: p }, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => resolve({ status: res.statusCode, body: b })); }).on('error', reject);
  });
}

test('/app.css là web/app.css, không lưu đệm', async () => {
  const s = await startServer({});
  try {
    const r = await fetch(s.url + '/app.css');
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/css/);
    assert.equal(r.headers.get('cache-control'), 'no-cache');
    assert.equal(await r.text(), fs.readFileSync(path.join(WEB, 'app.css'), 'utf8'));
  } finally { await s.stop(); }
});

test('không lộ file ngoài web/', async () => {
  const s = await startServer({});
  try {
    for (const p of ['/%2e%2e/local/.env', '/app.css/../local/.env', '/..%2Flocal%2F.env', '/web/../package.json', '/..%5Cpackage.json', '/package.json', '/server/server.mjs']) {
      const r = await rawGet(s.url, p);
      assert.equal(r.status, 404, p);
      assert.doesNotMatch(r.body, /MYSQL|"devDependencies"|createServer/, p);
    }
  } finally { await s.stop(); }
});

test('server chạy từ thư mục khác vẫn tìm thấy web/', async () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-cwd-'));
  const s = await startServer({ cwd });
  try { assert.equal((await fetch(s.url + '/app.css')).status, 200); }
  finally { await s.stop(); fs.rmSync(cwd, { recursive: true, force: true }); }
});

test('/app.js ghép web/js/*.js theo tên thành một khối, không lưu đệm', async () => {
  const s = await startServer({});
  try {
    const r = await fetch(s.url + '/app.js');
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/javascript/);
    assert.equal(r.headers.get('cache-control'), 'no-cache');
    const body = await r.text();
    const dir = path.join(WEB, 'js');
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
    assert.ok(files.length > 5, 'web/js phải có các file đã tách');
    assert.equal(body, '{\n' + files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') + '\n}\n');
    assert.ok(!body.includes('\r'), 'không có CR');
    assert.ok(!body.includes('\uFEFF'), 'không có BOM');
  } finally { await s.stop(); }
});

test('/app.js bỏ BOM và \\r dù file lỡ lưu kiểu Windows', async () => {
  // Bản sao server + web/ trong thư mục tạm, thêm một file JS có BOM và CRLF.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-web-'));
  fs.mkdirSync(path.join(tmp, 'server'));
  for (const f of fs.readdirSync(path.join(ROOT, 'server')).filter(f => /\.(mjs|js|json)$/.test(f))) fs.copyFileSync(path.join(ROOT, 'server', f), path.join(tmp, 'server', f));
  fs.cpSync(WEB, path.join(tmp, 'web'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'web', 'js', '99-thu.js'), '\uFEFFconst thuA=1;\r\nconst thuB=2;\r\n');
  const srv = await startServer({ script: path.join(tmp, 'server', 'server.mjs'), cwd: tmp });
  try {
    const js = await (await fetch(srv.url + '/app.js')).text();
    assert.ok(!js.includes('\r'), 'còn \\r');
    assert.ok(!js.includes('\uFEFF'), 'còn BOM');
    assert.ok(js.includes('const thuA=1;\nconst thuB=2;'));
  } finally { await srv.stop(); fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('/app.js và /app.css có ETag: mở lại trang không tải lại khi mã không đổi', async () => {
  const srv = await startServer();
  try {
    for (const p of ['/app.js', '/app.css']) {
      const r1 = await fetch(srv.url + p);
      const tag = r1.headers.get('etag');
      assert.ok(tag, `${p} thiếu ETag`);
      assert.equal(r1.headers.get('cache-control'), 'no-cache');
      await r1.arrayBuffer();
      const r2 = await fetch(srv.url + p, { headers: { 'If-None-Match': tag } });
      assert.equal(r2.status, 304, p);
      assert.equal((await r2.text()).length, 0);
      const r3 = await fetch(srv.url + p, { headers: { 'If-None-Match': '"khac"' } });
      assert.equal(r3.status, 200);
      await r3.arrayBuffer();
    }
  } finally { await srv.stop(); }
});
