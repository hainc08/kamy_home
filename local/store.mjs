/*
 * Lớp lưu trữ cho server.mjs. Hai loại:
 *  - "mysql": MySQL 8 (docker-compose.yml) hoặc MariaDB (Hostinger), bảng docs/users/sessions/meta (mysql-init/01-schema.sql).
 *    SQL chỉ dùng cú pháp chung của hai bên: không CAST(? AS JSON), không "VALUES (...) AS n" (MariaDB không có).
 *  - "file":  file JSON trong data/ (dự phòng, không cần MySQL)
 * Cả hai có chung giao diện: init() nạp toàn bộ lên bộ nhớ; các hàm saveX / delX ghi xuống nơi lưu.
 * Riêng lịch sử thay đổi (bảng "audit") tăng mãi nên KHÔNG nạp lên bộ nhớ: addAudit ghi, listAudit đọc từng trang từ nơi lưu.
 */
import fs from "node:fs";
import path from "node:path";

const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } };
const writeJson = (f, v) => { const t = f + ".tmp"; fs.writeFileSync(t, JSON.stringify(v)); fs.renameSync(t, f); };

// Tên bảng, id hợp lệ. Cấm tên có sẵn trong Object.prototype (__proto__, constructor...): db["__proto__"] là gốc của mọi object.
const SAFE = /^[A-Za-z0-9_\-@.+]{1,200}$/;
export const okName = (s) => typeof s === "string" && SAFE.test(s) && s !== "." && s !== ".." && !(s in {});

export const AUDIT = "audit";
export const ACCOUNTS = "accounts"; // tài khoản (accounts.mjs): chỉ server ghi qua /api/accounts, không nạp lại từ file sao lưu

// Dấu vết của mỗi lần xóa lịch sử: mã kết thúc bằng _keep, không lệnh xóa nào đụng tới.
const KEEP = "_keep";
// q = { ids } (xóa từng mục) hoặc { before } (mọi dòng ghi trước mốc này)
const auditPick = (q) => { const S = q.ids && new Set(q.ids); return (id) => !id.endsWith(KEEP) && (S ? S.has(id) : id < q.before); };
const auditWhere = (q) => (q.ids ? ["coll = ? AND RIGHT(id, 5) <> ? AND id IN (?)", [AUDIT, KEEP, q.ids]] : ["coll = ? AND RIGHT(id, 5) <> ? AND id < ?", [AUDIT, KEEP, q.before]]);

export function fileStore(DATA) {
  const DB_DIR = path.join(DATA, "db");
  fs.mkdirSync(DB_DIR, { recursive: true });
  const F = { users: path.join(DATA, "users.json"), sessions: path.join(DATA, "sessions.json"), owner: path.join(DATA, "owner.json") };
  const AUDIT_F = path.join(DB_DIR, AUDIT + ".json");
  let st, auditMap;
  const dropAudit = (q) => {
    auditMap ||= readJson(AUDIT_F, {});
    const L = Object.keys(auditMap).filter(auditPick(q));
    if (L.length) { const next = { ...auditMap }; for (const id of L) delete next[id]; writeJson(AUDIT_F, next); auditMap = next; }
    return L.length;
  };
  return {
    kind: "file",
    async init() {
      const docs = {};
      for (const f of fs.readdirSync(DB_DIR)) if (f.endsWith(".json") && f !== AUDIT + ".json") docs[f.slice(0, -5)] = readJson(path.join(DB_DIR, f), {});
      st = { docs, users: readJson(F.users, {}), sessions: readJson(F.sessions, {}), owners: readJson(F.owner, []) };
      return st;
    },
    async saveDoc(c) { writeJson(path.join(DB_DIR, c + ".json"), st.docs[c] || {}); },
    async delDoc(c) { writeJson(path.join(DB_DIR, c + ".json"), st.docs[c] || {}); },
    // Ghi nhiều bản thuộc nhiều nhóm như một lần ghi: lỗi giữa chừng thì trả các file đã ghi về như cũ.
    async saveMany(ops) {
      const next = {}, undo = [];
      for (const o of ops) { const t = (next[o.c] ||= { ...st.docs[o.c] }); if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; }
      try {
        for (const [c, t] of Object.entries(next)) {
          const f = path.join(DB_DIR, c + ".json"), old = fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f) : null;
          writeJson(f, t);
          undo.push([f, old]);
        }
      } catch (e) { for (const [f, old] of undo) if (old) fs.writeFileSync(f, old); else fs.unlinkSync(f); throw e; }
      Object.assign(st.docs, next);
    },
    // Nạp cả nhóm (import-json): rows = [[id, data]]; replace: xóa sạch nhóm trước.
    async importDocs(c, rows, replace) {
      st.docs[c] = { ...(replace ? {} : st.docs[c]), ...Object.fromEntries(rows) };
      writeJson(path.join(DB_DIR, c + ".json"), st.docs[c]);
    },
    async addAudit(id, e) { auditMap ||= readJson(AUDIT_F, {}); auditMap[id] = e; writeJson(AUDIT_F, auditMap); },
    // Bỏ trường was (bản đầy đủ trước khi sửa, có thể dài) trừ khi gọi với full.
    async listAudit({ lo, hi, limit, full }) {
      auditMap ||= readJson(AUDIT_F, {});
      return Object.entries(auditMap).filter(([id]) => id >= lo && id < hi).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, limit).map(([id, e]) => { if (full || !("was" in e)) return [id, e]; const { was, ...o } = e; return [id, o]; });
    },
    async countAudit(q) { auditMap ||= readJson(AUDIT_F, {}); return Object.keys(auditMap).filter(auditPick(q)).length; },
    async delAudit(ids) { return dropAudit({ ids }); },
    async wipeAudit(before) { return dropAudit({ before }); },
    async saveUser() { writeJson(F.users, st.users); },
    async delUser() { writeJson(F.users, st.users); },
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
      const [d] = await pool.query("SELECT coll, id, data FROM docs WHERE coll <> ?", [AUDIT]);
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
    // Ghi nhiều bản thuộc nhiều nhóm trong một giao dịch, xếp hàng chung với các lần ghi khác.
    saveMany(ops) {
      const p = chain.then(async () => {
        const cn = await pool.getConnection();
        try {
          await cn.beginTransaction();
          for (const o of ops) {
            if (o.kind === "del") await cn.execute("DELETE FROM docs WHERE coll = ? AND id = ?", [o.c, o.id]);
            else await cn.execute("INSERT INTO docs (coll, id, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)", [o.c, o.id, JSON.stringify(o.data)]);
          }
          await cn.commit();
        } catch (e) { await cn.rollback().catch(() => {}); throw e; }
        finally { cn.release(); }
      });
      chain = p.catch(() => {});
      return p;
    },
    // Nạp cả nhóm (import-json) trong một giao dịch, gộp nhiều dòng mỗi lệnh: lỗi giữa chừng thì nhóm giữ nguyên như cũ.
    async importDocs(c, rows, replace) {
      const cn = await pool.getConnection();
      try {
        await cn.beginTransaction();
        if (replace) await cn.query("DELETE FROM docs WHERE coll = ?", [c]);
        let vals = [], size = 0;
        const flush = async () => {
          if (vals.length) await cn.query("INSERT INTO docs (coll, id, data) VALUES ? ON DUPLICATE KEY UPDATE data = VALUES(data)", [vals]);
          vals = []; size = 0;
        };
        for (const [id, data] of rows) {
          const j = JSON.stringify(data);
          if (vals.length && (vals.length >= 500 || size + j.length > 1e6)) await flush();
          vals.push([c, id, j]); size += j.length;
        }
        await flush();
        await cn.commit();
      } catch (e) { await cn.rollback(); throw e; }
      finally { cn.release(); }
    },
    // id của lịch sử bắt đầu bằng thời điểm ghi (hệ 36) nên lọc, sắp theo khóa chính (coll, id) là theo thời gian.
    addAudit: (id, e) => q("INSERT INTO docs (coll, id, data) VALUES (?, ?, ?)", [AUDIT, id, JSON.stringify(e)]),
    async listAudit({ lo, hi, limit, full }) {
      const [r] = await pool.query("SELECT id, " + (full ? "data" : "JSON_REMOVE(data, '$.was') AS data") + " FROM docs WHERE coll = ? AND id >= ? AND id < ? ORDER BY id DESC LIMIT ?", [AUDIT, lo, hi, limit]);
      return r.map((x) => [x.id, parse(x.data)]);
    },
    async countAudit(q) { const [w, a] = auditWhere(q); const [r] = await pool.query("SELECT COUNT(*) AS n FROM docs WHERE " + w, a); return +r[0].n; },
    async delAudit(ids) { const [w, a] = auditWhere({ ids }); return (await pool.query("DELETE FROM docs WHERE " + w, a))[0].affectedRows; },
    async wipeAudit(before) { const [w, a] = auditWhere({ before }); return (await pool.query("DELETE FROM docs WHERE " + w, a))[0].affectedRows; },
    saveUser: (email, u) =>
      q("INSERT INTO users (email, uid, name, salt, hash) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), salt = VALUES(salt), hash = VALUES(hash)",
        [email, u.uid, u.name || "", u.salt, u.hash]),
    delUser: (key) => q("DELETE FROM users WHERE email = ?", [key]),
    saveSession: (token, s) => q("INSERT INTO sessions (token, email) VALUES (?, ?)", [token, s.email]),
    delSession: (token) => q("DELETE FROM sessions WHERE token = ?", [token]),
    setOwners: (list) =>
      q("INSERT INTO meta (k, v) VALUES ('owners', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [JSON.stringify(list)]),
    close: () => pool.end(),
  };
}
