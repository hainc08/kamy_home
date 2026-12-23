/*
 * Lớp lưu trữ cho server.mjs. Hai loại:
 *  - "mysql": MySQL 8 (docker-compose.yml) hoặc MariaDB (Hostinger), bảng docs, accounts, account_sessions (db/NNN-*.sql).
 *    SQL chỉ dùng cú pháp chung của hai bên: không CAST(? AS JSON), không "VALUES (...) AS n" (MariaDB không có).
 *  - "file":  file JSON trong data/ (dự phòng, không cần MySQL)
 * Cả hai có chung giao diện: init() nạp toàn bộ lên bộ nhớ; apply(ops, by) ghi một gói bản ghi (MySQL: một giao dịch),
 * không đụng bộ nhớ của server; các hàm saveX / delX ghi tài khoản, phiên.
 */
import fs from "node:fs";
import path from "node:path";

const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } };
const writeJson = (f, v) => { const t = f + ".tmp"; fs.writeFileSync(t, JSON.stringify(v)); doiTen(t, f); };
/** Windows không cho đổi tên đè lên file đang có chương trình khác đọc (test, phần mềm diệt virus): chờ một chút rồi thử lại. */
function doiTen(t, f) {
  for (let i = 0; ; i++) try { return fs.renameSync(t, f); } catch (e) {
    if (i >= 20 || !["EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
  }
}

export function fileStore(DATA) {
  const DB_DIR = path.join(DATA, "db");
  fs.mkdirSync(DB_DIR, { recursive: true });
  const F = { accounts: path.join(DATA, "accounts.json"), sessions: path.join(DATA, "sessions.json") };
  let st;
  return {
    kind: "file",
    async init() {
      const docs = {};
      for (const f of fs.readdirSync(DB_DIR)) if (f.endsWith(".json")) docs[f.slice(0, -5)] = readJson(path.join(DB_DIR, f), {});
      st = { docs, accounts: readJson(F.accounts, {}), sessions: readJson(F.sessions, {}) };
      return st;
    },
    async apply(ops) {
      const next = {};
      for (const o of ops) {
        const t = (next[o.c] ||= { ...st.docs[o.c] });
        if (o.type === "set") t[o.id] = o.data; else delete t[o.id];
      }
      for (const [c, t] of Object.entries(next)) writeJson(path.join(DB_DIR, c + ".json"), t);
    },
    async saveAccount(a, keep) {
      if (Object.values(st.accounts).some((x) => x.username === a.username && x.uid !== a.uid)) throw new Error("Trùng tên tài khoản");
      if (keep !== undefined) writeJson(F.sessions, Object.fromEntries(Object.entries(st.sessions).filter(([t, s]) => s.uid !== a.uid || t === keep)));
      writeJson(F.accounts, { ...st.accounts, [a.uid]: a });
    },
    async delAccount(uid) {
      writeJson(F.sessions, Object.fromEntries(Object.entries(st.sessions).filter(([, s]) => s.uid !== uid)));
      writeJson(F.accounts, Object.fromEntries(Object.entries(st.accounts).filter(([id]) => id !== uid)));
    },
    async saveSession(token, s) { writeJson(F.sessions, { ...st.sessions, [token]: s }); },
    async delSession(token) { writeJson(F.sessions, Object.fromEntries(Object.entries(st.sessions).filter(([t]) => t !== token))); },
    async replaceAll({ docs, accounts }) {
      for (const c of new Set([...Object.keys(st.docs), ...Object.keys(docs)])) writeJson(path.join(DB_DIR, c + ".json"), docs[c] || {});
      if (accounts) { writeJson(F.accounts, accounts); writeJson(F.sessions, {}); }
    },
    async purge() {}, // kho file không có lịch sử
    async close() {},
  };
}

const DB_SQL = new URL("./db/", import.meta.url);
const NO_HISTORY = new Set(["logs", "members"]); // nhật ký không bị sửa; members ghi lại mỗi lần mở app
const ACC_COLS = ["username", "name", "email", "role", "locked", "salt", "hash", "created_at", "created_by"];
const NEW_ACCOUNT = `INSERT INTO accounts (${ACC_COLS.join(", ")}, uid) VALUES (${ACC_COLS.map(() => "?").join(", ")}, ?)`;
const accArgs = (a) => [a.username, a.name || "", a.email || "", a.role, a.locked ? 1 : 0, a.salt, a.hash, a.at || 0, a.by || "", a.uid];

/** Các câu lệnh trong một file SQL của server/db (bỏ dòng ghi chú; không có dấu ; trong chuỗi). */
const statements = (name) => fs.readFileSync(new URL(name, DB_SQL), "utf8")
  .split("\n").filter((l) => !l.trim().startsWith("--")).join("\n").split(";").map((x) => x.trim()).filter(Boolean);

/** Chạy các file NNN-*.sql chưa có trong schema_migrations, lần lượt; khóa để hai tiến trình không chạy cùng lúc. */
async function migrate(pool) {
  const cn = await pool.getConnection();
  try {
    const [[lock]] = await cn.query("SELECT GET_LOCK('kamy_migrate', 30) AS ok");
    if (+lock.ok !== 1) throw new Error("Một tiến trình khác đang nâng cấp DB");
    await cn.query("CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(120) NOT NULL PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    const done = new Set((await cn.query("SELECT name FROM schema_migrations"))[0].map((r) => r.name));
    for (const f of fs.readdirSync(DB_SQL).filter((f) => /^\d{3}-.*\.sql$/.test(f)).sort()) {
      if (done.has(f)) continue;
      for (const s of statements(f)) await cn.query(s);
      await cn.query("INSERT INTO schema_migrations (name) VALUES (?)", [f]);
    }
  } finally {
    await cn.query("DO RELEASE_LOCK('kamy_migrate')").catch(() => {});
    cn.release();
  }
}

/** VIEW chỉ phục vụ báo cáo: không tạo được thì cảnh báo, app vẫn chạy. */
async function createViews(pool) {
  for (const s of statements("bao-cao.sql")) {
    try { await pool.query(s); }
    catch (e) { console.error("Không tạo được VIEW báo cáo:", e.message); }
  }
}

export async function mysqlStore(env) {
  const mysql = (await import("mysql2/promise")).default;
  const host = env.MYSQL_HOST || env.DB_HOST || "127.0.0.1";
  const pool = mysql.createPool({
    // MYSQL_* (docker trên máy) hoặc DB_* (Hostinger hosting_databases_setup-website tự ghi)
    host,
    // MySQL 8 hỏi khóa công khai khi đăng nhập không TLS: chỉ cho phép khi DB ở cùng máy (không qua mạng).
    allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "::1"].includes(host),
    port: +(env.MYSQL_PORT || env.DB_PORT || 3306),
    user: env.MYSQL_USER || env.DB_USER,
    password: env.MYSQL_PASSWORD || env.DB_PASSWORD,
    database: env.MYSQL_DATABASE || env.DB_NAME,
    charset: "utf8mb4",
    connectionLimit: 5,
    waitForConnections: true,
  });
  // Ghi tuần tự: hai lần ghi cùng một bản ghi luôn xuống DB đúng thứ tự.
  let chain = Promise.resolve();
  const inTurn = (fn) => {
    const p = chain.then(fn);
    chain = p.catch(() => {});
    return p;
  };
  const q = (sql, args) => inTurn(() => pool.execute(sql, args));
  const tx = (fn) => inTurn(async () => {
    const cn = await pool.getConnection();
    try { await cn.beginTransaction(); await fn(cn); await cn.commit(); }
    catch (e) { await cn.rollback().catch(() => {}); throw e; }
    finally { cn.release(); }
  });
  // Đổi một bản ghi: cất bản cũ vào doc_history rồi ghi.
  const change = async (cn, { type, c, id, data }, by) => {
    if (!NO_HISTORY.has(c)) await cn.execute("INSERT INTO doc_history (coll, id, op, data, by_uid, by_name) SELECT coll, id, ?, data, ?, ? FROM docs WHERE coll = ? AND id = ?",
      [type, by?.uid || "", String(by?.name || "").slice(0, 80), c, id]);
    if (type === "set") await cn.execute("INSERT INTO docs (coll, id, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)", [c, id, JSON.stringify(data)]);
    else await cn.execute("DELETE FROM docs WHERE coll = ? AND id = ?", [c, id]);
  };
  const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);
  return {
    kind: "mysql",
    async init() {
      await migrate(pool);
      await createViews(pool);
      const [d] = await pool.query("SELECT coll, id, data FROM docs");
      const docs = {};
      for (const r of d) (docs[r.coll] ||= {})[r.id] = parse(r.data);
      const [u] = await pool.query("SELECT * FROM accounts");
      const accounts = {};
      for (const r of u) accounts[r.uid] = { uid: r.uid, username: r.username, name: r.name, email: r.email, role: r.role, locked: !!r.locked, salt: r.salt, hash: r.hash, at: +r.created_at, by: r.created_by };
      const [s] = await pool.query("SELECT token, uid, UNIX_TIMESTAMP(created_at)*1000 AS at FROM account_sessions");
      const sessions = {};
      for (const r of s) sessions[r.token] = { uid: r.uid, at: +r.at };
      return { docs, accounts, sessions };
    },
    apply: (ops, by) => tx(async (cn) => { for (const o of ops) await change(cn, o, by); }),
    /** Thêm hoặc sửa tài khoản theo uid. Trùng tên với người khác thì báo lỗi, không đè (nên không dùng ON DUPLICATE KEY).
     *  `keep` có giá trị thì xóa luôn mọi phiên của người đó trừ phiên này, trọn gói: không có chuyện mật khẩu đã đổi mà phiên cũ còn. */
    saveAccount: (a, keep) => tx(async (cn) => {
      const [old] = await cn.execute("SELECT uid FROM accounts WHERE uid = ?", [a.uid]);
      await cn.execute(old.length ? `UPDATE accounts SET ${ACC_COLS.map((c) => c + " = ?").join(", ")} WHERE uid = ?` : NEW_ACCOUNT, accArgs(a));
      if (keep !== undefined) await cn.execute("DELETE FROM account_sessions WHERE uid = ? AND token <> ?", [a.uid, keep]);
    }),
    delAccount: (uid) => tx(async (cn) => {
      await cn.execute("DELETE FROM account_sessions WHERE uid = ?", [uid]);
      await cn.execute("DELETE FROM accounts WHERE uid = ?", [uid]);
    }),
    saveSession: (token, s) => q("INSERT INTO account_sessions (token, uid) VALUES (?, ?)", [token, s.uid]),
    delSession: (token) => q("DELETE FROM account_sessions WHERE token = ?", [token]),
    /** Thay toàn bộ dữ liệu bằng bản sao lưu, trọn gói. Bản sao lưu cũ không có accounts thì giữ tài khoản đang có. */
    replaceAll: ({ docs, accounts }) => tx(async (cn) => {
      await cn.query("DELETE FROM docs");
      for (const [c, t] of Object.entries(docs)) for (const [id, data] of Object.entries(t))
        await cn.execute("INSERT INTO docs (coll, id, data) VALUES (?, ?, ?)", [c, id, JSON.stringify(data)]);
      if (!accounts) return;
      await cn.query("DELETE FROM account_sessions");
      await cn.query("DELETE FROM accounts");
      for (const a of Object.values(accounts)) await cn.execute(NEW_ACCOUNT, accArgs(a));
    }),
    /** Dọn lịch sử và phiên đăng nhập quá `days` ngày. */
    async purge(days) {
      await q("DELETE FROM doc_history WHERE at < NOW() - INTERVAL ? DAY", [String(days)]);
      await q("DELETE FROM account_sessions WHERE created_at < NOW() - INTERVAL ? DAY", [String(days)]);
    },
    close: () => pool.end(),
  };
}
