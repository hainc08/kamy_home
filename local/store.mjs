/*
 * Lớp lưu trữ cho server.mjs. Hai loại:
 *  - "mysql": MySQL 8 (docker-compose.yml) hoặc MariaDB (Hostinger), bảng docs/users/sessions/meta (mysql-init/01-schema.sql).
 *    SQL chỉ dùng cú pháp chung của hai bên: không CAST(? AS JSON), không "VALUES (...) AS n" (MariaDB không có).
 *  - "file":  file JSON trong data/ (dự phòng, không cần MySQL)
 * Cả hai có chung giao diện: init() nạp toàn bộ lên bộ nhớ; các hàm saveX / delX ghi xuống nơi lưu.
 */
import fs from "node:fs";
import path from "node:path";

const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } };
const writeJson = (f, v) => { const t = f + ".tmp"; fs.writeFileSync(t, JSON.stringify(v)); fs.renameSync(t, f); };

export function fileStore(DATA) {
  const DB_DIR = path.join(DATA, "db");
  fs.mkdirSync(DB_DIR, { recursive: true });
  const F = { users: path.join(DATA, "users.json"), sessions: path.join(DATA, "sessions.json"), owner: path.join(DATA, "owner.json") };
  let st;
  return {
    kind: "file",
    async init() {
      const docs = {};
      for (const f of fs.readdirSync(DB_DIR)) if (f.endsWith(".json")) docs[f.slice(0, -5)] = readJson(path.join(DB_DIR, f), {});
      st = { docs, users: readJson(F.users, {}), sessions: readJson(F.sessions, {}), owners: readJson(F.owner, []) };
      return st;
    },
    async saveDoc(c) { writeJson(path.join(DB_DIR, c + ".json"), st.docs[c] || {}); },
    async delDoc(c) { writeJson(path.join(DB_DIR, c + ".json"), st.docs[c] || {}); },
    async saveUser() { writeJson(F.users, st.users); },
    async saveSession() { writeJson(F.sessions, st.sessions); },
    async delSession() { writeJson(F.sessions, st.sessions); },
    async setOwners(list) { writeJson(F.owner, list); },
    async close() {},
  };
}

export async function mysqlStore(env) {
  const mysql = (await import("mysql2/promise")).default;
  const pool = mysql.createPool({
    // MYSQL_* (docker trên máy) hoặc DB_* (Hostinger hosting_databases_setup-website tự ghi)
    host: env.MYSQL_HOST || env.DB_HOST || "127.0.0.1",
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
  const q = (sql, args) => {
    const p = chain.then(() => pool.execute(sql, args));
    chain = p.catch(() => {});
    return p;
  };
  const parse = (v) => (typeof v === "string" ? JSON.parse(v) : v);
  return {
    kind: "mysql",
    async init() {
      // Tạo bảng nếu chưa có (mysql-init/01-schema.sql)
      const sql = fs.readFileSync(new URL("./mysql-init/01-schema.sql", import.meta.url), "utf8")
        .split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
      for (const stmt of sql.split(";").map((x) => x.trim()).filter(Boolean)) await pool.query(stmt);
      const [d] = await pool.query("SELECT coll, id, data FROM docs");
      const docs = {};
      for (const r of d) (docs[r.coll] ||= {})[r.id] = parse(r.data);
      const [u] = await pool.query("SELECT email, uid, name, salt, hash FROM users");
      const users = {};
      for (const r of u) users[r.email] = { uid: r.uid, name: r.name, salt: r.salt, hash: r.hash };
      const [s] = await pool.query("SELECT token, email, UNIX_TIMESTAMP(created_at)*1000 AS at FROM sessions");
      const sessions = {};
      for (const r of s) sessions[r.token] = { email: r.email, at: +r.at };
      const [m] = await pool.query("SELECT v FROM meta WHERE k='owners'");
      return { docs, users, sessions, owners: m.length ? parse(m[0].v) : [] };
    },
    saveDoc: (c, id, data) =>
      q("INSERT INTO docs (coll, id, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)", [c, id, JSON.stringify(data)]),
    delDoc: (c, id) => q("DELETE FROM docs WHERE coll = ? AND id = ?", [c, id]),
    saveUser: (email, u) =>
      q("INSERT INTO users (email, uid, name, salt, hash) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), salt = VALUES(salt), hash = VALUES(hash)",
        [email, u.uid, u.name || "", u.salt, u.hash]),
    saveSession: (token, s) => q("INSERT INTO sessions (token, email) VALUES (?, ?)", [token, s.email]),
    delSession: (token) => q("DELETE FROM sessions WHERE token = ?", [token]),
    setOwners: (list) =>
      q("INSERT INTO meta (k, v) VALUES ('owners', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [JSON.stringify(list)]),
    close: () => pool.end(),
  };
}
