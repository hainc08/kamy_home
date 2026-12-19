/*
 * Đặt lại mật khẩu cho một tài khoản, hoặc tạo Admin đầu tiên trên máy chủ mới.
 * Dùng:  node local/reset-password.mjs <tài khoản | email Admin>
 * - Tài khoản đã có (gõ tên tài khoản hoặc email đăng nhập cũ): đổi sang mật khẩu mới, đăng xuất mọi máy của tài khoản đó.
 * - Email nằm trong OWNER_EMAILS mà chưa có tài khoản: tạo Admin. Không đặt OWNER_EMAILS và chưa có ai: email này thành Admin.
 * In hai dòng: tên tài khoản và mật khẩu mới (12 ký tự). Đọc cùng cấu hình với server (local/.env, KAMY_DB, MYSQL_* / DB_*, KAMY_DATA_DIR).
 * Nên tắt server trước khi chạy: server giữ tài khoản trong bộ nhớ, chỉ đọc lại khi khởi động.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore, ACCOUNTS } from "./store.mjs";
import { hashPw } from "./auth.mjs";
import { migrateAccounts, checkEmail } from "./accounts.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = String(process.argv[2] || "").trim().toLowerCase();
if (!arg) { console.error("Dùng: node local/reset-password.mjs <tài khoản | email Admin>"); process.exit(2); }

const config = (() => { try { return JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8")); } catch { return {}; } })();
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");

const store = (process.env.KAMY_DB || config.db || "mysql") === "mysql" ? await mysqlStore(process.env) : fileStore(DATA);
const state = await store.init();
const { users, docs, sessions } = state;
const envOwners = [...(config.ownerEmails || []), ...String(process.env.OWNER_EMAILS || "").split(",")].map((e) => String(e).trim().toLowerCase()).filter(Boolean);
let owners = envOwners.length ? envOwners : state.owners;

const uid = Object.entries(docs[ACCOUNTS] || {}).find(([, a]) => a.user === arg)?.[0];
let key = uid ? Object.keys(users).find((k) => users[k].uid === uid) : Object.hasOwn(users, arg) ? arg : "";
if (!key) {
  const first = !owners.length && !Object.keys(users).length;
  if (checkEmail(arg) || !(owners.includes(arg) || first)) { console.error(`Không có tài khoản ${arg}`); await store.close(); process.exit(1); }
  if (first) { await store.setOwners([arg]); owners = [arg]; }
  key = arg;
  users[key] = { uid: crypto.randomBytes(14).toString("hex"), name: "", salt: "", hash: "" };
}
const u = users[key];
// 12 ký tự, bỏ các chữ dễ nhầm (0/O, 1/l/I)
const A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const pw = Array.from(crypto.randomBytes(12), (b) => A[b % A.length]).join("");
u.salt = crypto.randomBytes(16).toString("hex");
u.hash = hashPw(pw, u.salt);
await store.saveUser(key, u);
// Tài khoản email chưa có tên: đặt tên luôn, cùng luật với server lúc khởi động.
const mig = migrateAccounts({ users, docs, ownerEmails: owners });
for (const [c, d] of [["staff", mig.staff[u.uid]], [ACCOUNTS, mig.accounts[u.uid]]])
  if (d) { (docs[c] ||= {})[u.uid] = d; await store.saveDoc(c, u.uid, d); }
for (const [tok, s] of Object.entries(sessions)) {
  if (s.email === key) { delete sessions[tok]; await store.delSession(tok); }
}
await store.close();
console.log(`Tài khoản: ${docs[ACCOUNTS][u.uid].user}`);
console.log(`Mật khẩu mới: ${pw}`);
