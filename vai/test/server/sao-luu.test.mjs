// Sao lưu hằng ngày và khôi phục (server/sao-luu.mjs, server/khoi-phuc.mjs), kho file, không cần MySQL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { writeBackup, readBackup, pruneBackups, dayKey } from '../../server/sao-luu.mjs';
import { startServer, api, baseEnv } from '../helpers/server.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-sl-'));
const STATE = { docs: { fabrics: { f1: { code: 'K01', name: 'Vải thử' } } }, accounts: { u1: { uid: 'u1', username: 'a', name: 'A', role: 'admin', salt: 's', hash: 'h' } }, sessions: { bimat: { uid: 'u1' } } };

test('ngày sao lưu theo giờ Việt Nam', () => {
  assert.equal(dayKey(Date.UTC(2026, 11, 18, 16, 59)), '20261218');
  assert.equal(dayKey(Date.UTC(2026, 11, 18, 17, 0)), '20261219');
});

test('ghi rồi đọc lại đủ dữ liệu, không lưu phiên đăng nhập', () => {
  const d = tmp();
  const f = writeBackup(d, STATE, Date.UTC(2026, 11, 18, 3));
  assert.equal(path.basename(f), 'kamy-20261218.json.gz');
  const b = readBackup(f);
  assert.deepEqual([b.docs, b.accounts], [STATE.docs, STATE.accounts]);
  assert.equal(JSON.stringify(b).includes('bimat'), false);
  assert.deepEqual(fs.readdirSync(d), ['kamy-20261218.json.gz'], 'không để lại file tạm');
  fs.rmSync(d, { recursive: true });
});

test('giữ 30 ngày và bản đầu tháng trong 12 tháng, không đụng file khác', () => {
  const d = tmp(), now = Date.UTC(2026, 11, 18, 3);
  for (let i = 0; i < 500; i++) fs.writeFileSync(path.join(d, `kamy-${dayKey(now - i * 864e5)}.json.gz`), '');
  fs.writeFileSync(path.join(d, 'truoc-khoi-phuc-1.json.gz'), '');
  pruneBackups(d, now);
  const left = fs.readdirSync(d).filter(f => f.startsWith('kamy-')).map(f => f.slice(5, 13)).sort();
  assert.ok(left.includes('20261218') && left.includes('20261119'), 'đủ 30 ngày');
  assert.ok(!left.includes('20261118'), 'quá 30 ngày');
  assert.ok(left.includes('20261101') && left.includes('20260101'), 'bản đầu tháng');
  assert.ok(!left.includes('20251201'), 'quá 12 tháng');
  assert.ok(fs.existsSync(path.join(d, 'truoc-khoi-phuc-1.json.gz')));
  fs.rmSync(d, { recursive: true });
});

test('file hỏng hoặc không phải bản sao lưu thì báo lỗi', () => {
  const d = tmp(), f = path.join(d, 'x.json.gz');
  fs.writeFileSync(f, 'linh tinh');
  assert.throws(() => readBackup(f), /không phải file sao lưu/i);
  fs.rmSync(d, { recursive: true });
});

test('server tự sao lưu khi khởi động, file không tải được qua web', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  try {
    const f = path.join(s.dataDir, 'backup', `kamy-${dayKey(Date.now())}.json.gz`);
    assert.ok(fs.existsSync(f));
    assert.equal((await fetch(`${s.url}/backup/${path.basename(f)}`)).status, 404);
  } finally { await s.stop(); }
});

test('lệnh khôi phục: không đè dữ liệu đang có trừ khi --ghi-de, và lưu bản cũ trước', async () => {
  const d = tmp(), src = tmp();
  const file = writeBackup(src, STATE, Date.now());
  const run = (...a) => spawnSync(process.execPath, ['server/khoi-phuc.mjs', ...a], { env: { ...baseEnv(), KAMY_DB: 'file', KAMY_DATA_DIR: d }, encoding: 'utf8' });
  const code = () => JSON.parse(fs.readFileSync(path.join(d, 'db', 'fabrics.json'), 'utf8'));
  let r = run(file);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(code(), STATE.docs.fabrics);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, 'accounts.json'), 'utf8')), STATE.accounts);

  fs.writeFileSync(path.join(d, 'db', 'fabrics.json'), JSON.stringify({ f9: { code: 'MOI' } }));
  fs.writeFileSync(path.join(d, 'db', 'holds.json'), JSON.stringify({ h1: { note: 'chỉ có ở bản mới' } }));
  r = run(file);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--ghi-de/);
  assert.ok(code().f9, 'chưa đụng dữ liệu');

  r = run(file, '--ghi-de');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(code(), STATE.docs.fabrics);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, 'db', 'holds.json'), 'utf8')), {});
  const old = fs.readdirSync(path.join(d, 'backup')).find(f => f.startsWith('truoc-khoi-phuc-'));
  assert.ok(readBackup(path.join(d, 'backup', old)).docs.fabrics.f9);
  fs.rmSync(d, { recursive: true }); fs.rmSync(src, { recursive: true });
});
