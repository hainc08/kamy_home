// Kho MySQL trên máy chủ DB thật: MySQL 8.4 (máy phát triển) và MariaDB (Hostinger). Chạy: npm run test:db (cần Docker).
// Mỗi máy chủ là một container tạm, cổng ngẫu nhiên, xóa sau khi chạy; không dùng container kamy-mysql.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import { mysqlStore } from '../../server/store.mjs';
import { startServer, api } from '../helpers/server.mjs';

const docker = (...a) => execFileSync('docker', a, { encoding: 'utf8' }).trim();
const luu = (s, c, id, data, by) => s.apply([{ type: 'set', c, id, data }], by);
const U = { uid: 'u1', name: 'Người Thử' };

async function withDb(image, fn) {
  const pw = crypto.randomBytes(12).toString('hex');
  const id = docker('run', '-d', '--rm', '-p', '127.0.0.1::3306', '-e', 'MYSQL_ROOT_PASSWORD=' + pw, '-e', 'MYSQL_DATABASE=kamy', '-e', 'MYSQL_USER=kamy', '-e', 'MYSQL_PASSWORD=' + pw, image);
  try {
    const env = { MYSQL_HOST: '127.0.0.1', MYSQL_PORT: docker('port', id, '3306/tcp').split(':').pop(), MYSQL_USER: 'kamy', MYSQL_PASSWORD: pw, MYSQL_DATABASE: 'kamy' };
    const open = () => mysql.createConnection({ host: env.MYSQL_HOST, port: +env.MYSQL_PORT, user: 'kamy', password: pw, database: 'kamy', charset: 'utf8mb4', allowPublicKeyRetrieval: true });
    let cn;
    for (const end = Date.now() + 90_000; !cn;) {
      try { cn = await open(); } catch (e) { if (Date.now() > end) throw e; await new Promise(r => setTimeout(r, 500)); }
    }
    try { await fn(env, async (sql, args) => (await cn.query(sql, args))[0]); } finally { await cn.end(); }
  } finally { docker('rm', '-f', id); }
}

for (const image of ['mysql:8.4', 'mariadb:10.11']) {
  test(image, { concurrency: false }, () => withDb(image, async (env, sql) => {
    // DB có sẵn từ trước khi có schema_migrations (như demo): nâng cấp giữ nguyên dữ liệu
    await sql('CREATE TABLE docs (coll VARCHAR(64) NOT NULL, id VARCHAR(200) NOT NULL, data JSON NOT NULL, updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), PRIMARY KEY (coll, id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin');
    await sql("INSERT INTO docs (coll, id, data) VALUES ('fabrics', 'f1', '{\"code\":\"K01\",\"name\":\"Lụa\",\"unit\":\"m\"}')");
    let s = await mysqlStore(env);
    assert.equal((await s.init()).docs.fabrics.f1.name, 'Lụa');
    const files = (await sql('SELECT name FROM schema_migrations ORDER BY name')).map(r => r.name);
    assert.deepEqual(files, ['001-bang-goc.sql', '002-lich-su.sql', '003-tai-khoan.sql']);
    await s.close();
    s = await mysqlStore(env);
    await s.init(); // chạy lần hai không lỗi, không chạy lại
    assert.equal((await sql('SELECT COUNT(*) AS n FROM schema_migrations'))[0].n, 3);

    // Lịch sử: bản trước khi đổi, ai đổi; tạo mới không sinh dòng; logs, members không ghi
    const at = Date.UTC(2026, 11, 18, 17, 30); // 00:30 ngày 19 giờ VN
    const ban = { type: 'out', no: 'B1', at, partner: 'k1', total: 150000.5, lines: [{ fab: 'f1', color: 'Đen', qty: 2.5, price: 60000, amt: 150000 }, { fab: 'f1', color: 'Đỏ', qty: 1, price: 1, amt: 1 }] };
    await luu(s, 'moves', 'm1', ban, U);
    await luu(s, 'moves', 'm1', { ...ban, total: 1 }, U);
    await luu(s, 'moves', 'm1', ban, U);
    await s.apply([{ type: 'del', c: 'moves', id: 'm1' }], U);
    for (let i = 0; i < 2; i++) { await luu(s, 'logs', 'l1', { i }, U); await luu(s, 'members', 'u1', { i }, U); }
    const h = await sql('SELECT coll, id, op, data, by_uid, by_name FROM doc_history ORDER BY seq');
    const J = v => (typeof v === 'string' ? JSON.parse(v) : v);
    assert.deepEqual(h.map(r => [r.coll, r.op, J(r.data).total, r.by_uid, r.by_name]), [['moves', 'set', 150000.5, 'u1', 'Người Thử'], ['moves', 'set', 1, 'u1', 'Người Thử'], ['moves', 'del', 150000.5, 'u1', 'Người Thử']]);

    // Ghi hỏng thì cả giao dịch hoàn tác
    await assert.rejects(luu(s, 'x'.repeat(65), 'a', {}, U));
    await assert.rejects(luu(s, 'fabrics', 'f1', undefined, U));
    // Một lệnh trong gói hỏng: lệnh đứng trước cũng không vào
    await assert.rejects(s.apply([{ type: 'set', c: 'rolls', id: 'rx', data: { left: 1 } }, { type: 'set', c: 'x'.repeat(65), id: 'a', data: {} }], U));
    assert.equal((await sql("SELECT COUNT(*) AS n FROM docs WHERE coll = 'rolls'"))[0].n, 0);
    assert.equal((await sql('SELECT COUNT(*) AS n FROM doc_history'))[0].n, 3);

    // VIEW báo cáo
    await luu(s, 'moves', 'm1', ban, U);
    await luu(s, 'rolls', 'r1', { fab: 'f1', color: 'Đen', left: 10.5, len: 20, cost: 40000 }, U);
    await luu(s, 'rolls', 'r2', { fab: 'f1', color: 'Đen', left: 4, len: 4, cost: 40000, bulk: 1 }, U);
    await luu(s, 'rolls', 'r3', { fab: 'f1', color: 'Đen', left: 0, len: 4, cost: 40000 }, U);
    await luu(s, 'rolls', 'r4', { fab: 'f1', color: 'Đen', left: 7, len: 7, cost: 40000, br: 'b1' }, U);
    await luu(s, 'payments', 'p1', { dir: 'in', method: 'cash', amount: 5000, at }, U);
    await luu(s, 'expenses', 'e1', { cat: 'ship', amount: 7000, at }, U);
    await luu(s, 'partners', 'k1', { kind: 'customer', name: 'Khách Thử', ob: 9 }, U);
    const ton = await sql('SELECT chi_nhanh, ma, mau, so_cay, so_luong, gia_tri FROM v_ton_kho ORDER BY chi_nhanh');
    assert.deepEqual(ton.map(r => [r.chi_nhanh, r.ma, r.mau, +r.so_cay, +r.so_luong, +r.gia_tri]), [['', 'K01', 'Đen', 1, 14.5, 580000], ['b1', 'K01', 'Đen', 1, 7, 280000]]);
    const [p] = await sql("SELECT so_phieu, tong_tien, DATE_FORMAT(luc, '%Y-%m-%d %H:%i') AS luc FROM v_phieu");
    assert.deepEqual([p.so_phieu, +p.tong_tien, p.luc], ['B1', 150000.5, '2026-12-19 00:30']);
    assert.deepEqual((await sql('SELECT dong, mau, so_luong, thanh_tien FROM v_phieu_dong ORDER BY dong')).map(r => [+r.dong, r.mau, +r.so_luong, +r.thanh_tien]), [[1, 'Đen', 2.5, 150000], [2, 'Đỏ', 1, 1]]);
    for (const [v, so] of [['v_thu_chi', 5000], ['v_chi_phi', 7000]]) assert.equal(+(await sql(`SELECT so_tien FROM ${v}`))[0].so_tien, so);
    assert.equal(+(await sql('SELECT no_dau_ky FROM v_doi_tac'))[0].no_dau_ky, 9);

    // Dọn bản quá hạn
    const TK = { uid: 'u1', username: 'ban1', name: 'A', email: 'a@x.vn', role: 'sales', locked: false, salt: 's', hash: 'h', at: 1766000000000, by: 'admin' };
    await s.saveAccount(TK);
    await s.saveAccount({ ...TK, name: 'Người Đổi', locked: true });
    await assert.rejects(s.saveAccount({ ...TK, uid: 'u2' }), undefined, 'trùng tên tài khoản');
    assert.deepEqual((await sql('SELECT uid, name, locked FROM accounts')).map(r => [r.uid, r.name, +r.locked]), [['u1', 'Người Đổi', 1]], 'tên trùng không đè tài khoản cũ');
    for (const t of ['cu', 'moi', 'khac']) await s.saveSession(t, { uid: t === 'khac' ? 'u9' : 'u1' });
    await sql("UPDATE account_sessions SET created_at = NOW() - INTERVAL 181 DAY WHERE token = 'cu'");
    await sql('UPDATE doc_history SET at = NOW() - INTERVAL 181 DAY ORDER BY seq LIMIT 2');
    const before = (await sql('SELECT COUNT(*) AS n FROM doc_history'))[0].n;
    await s.purge(180);
    assert.deepEqual((await sql('SELECT token FROM account_sessions ORDER BY token')).map(r => r.token), ['khac', 'moi']);
    assert.equal((await sql('SELECT COUNT(*) AS n FROM doc_history'))[0].n, before - 2);
    await s.saveSession('may2', { uid: 'u1' });
    await s.saveAccount({ ...TK, name: 'Người Đổi', locked: true }, 'moi'); // đổi mật khẩu, khóa: lưu và xóa phiên trong một giao dịch
    assert.deepEqual((await sql('SELECT token FROM account_sessions ORDER BY token')).map(r => r.token), ['khac', 'moi']);

    await s.saveAccount({ ...TK, uid: 'u5', username: 'ban5', email: '' });
    await s.saveSession('p5', { uid: 'u5' });
    await s.delAccount('u5');
    assert.equal((await sql("SELECT 1 FROM accounts WHERE uid = 'u5'")).length + (await sql("SELECT 1 FROM account_sessions WHERE uid = 'u5'")).length, 0, 'xóa tài khoản kèm phiên');

    // Khôi phục: trọn gói, hỏng giữa chừng thì giữ dữ liệu cũ
    await assert.rejects(s.replaceAll({ docs: { fabrics: { f9: { code: 'K09' } }, ['x'.repeat(65)]: { a: {} } } }));
    assert.ok((await sql("SELECT 1 FROM docs WHERE id = 'r1'")).length, 'còn dữ liệu cũ');
    await s.replaceAll({ docs: { fabrics: { f9: { code: 'K09' } } }, accounts: { u7: { ...TK, uid: 'u7', name: 'B' } } });
    await s.close();
    s = await mysqlStore(env);
    const st = await s.init();
    assert.deepEqual([st.docs, st.accounts], [{ fabrics: { f9: { code: 'K09' } } }, { u7: { ...TK, uid: 'u7', name: 'B' } }]);
    await s.close();

    // Server thật trên DB này: người ghi vào lịch sử là người đăng nhập
    const srv = await startServer({ env: { ...env, KAMY_DB: 'mysql', KAMY_AUTH: 'none' } });
    try {
      for (const code of ['K10', 'K11']) assert.equal((await api(srv.url, '/api/set', { body: { c: 'fabrics', id: 'f9', data: { code } } })).status, 200);
    } finally { await srv.stop(); }
    const [last] = await sql('SELECT data, by_name FROM doc_history ORDER BY seq DESC LIMIT 1');
    assert.deepEqual([J(last.data).code, last.by_name], ['K10', 'Demo']);
  }));
}
