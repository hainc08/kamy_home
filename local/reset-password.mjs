/*
 * Đặt lại mật khẩu cho một tài khoản (chủ shop hoặc nhân viên quên mật khẩu).
 * Dùng:  node local/reset-password.mjs <email>
 * In đúng một dòng chứa mật khẩu mới (12 ký tự) và đăng xuất mọi máy đang dùng tài khoản đó.
 * Đọc cùng cấu hình với server (local/.env, KAMY_DB, MYSQL_* / DB_*, KAMY_DATA_DIR). Nên tắt server trước khi chạy:
 * server giữ tài khoản trong bộ nhớ, chỉ đọc lại khi khởi động.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore } from "./store.mjs";
import { hashPw } from "./auth.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const email = String(process.argv[2] || "").trim().toLowerCase();
if (!email) { console.error("Dùng: node local/reset-password.mjs <email>"); process.exit(2); }

const config = (() => { try { return JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8")); } catch { return {}; } })();
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");

const store = (process.env.KAMY_DB || config.db || "mysql") === "mysql" ? await mysqlStore(process.env) : fileStore(DATA);
const state = await store.init();
const u = state.users[email];
if (!u) { console.error(`Không có tài khoản ${email}`); await store.close(); process.exit(1); }

// 12 ký tự, bỏ các chữ dễ nhầm (0/O, 1/l/I)
const A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const pw = Array.from(crypto.randomBytes(12), (b) => A[b % A.length]).join("");
u.salt = crypto.randomBytes(16).toString("hex");
u.hash = hashPw(pw, u.salt);
await store.saveUser(email, u);
for (const [tok, s] of Object.entries(state.sessions)) {
  if (s.email === email) { delete state.sessions[tok]; await store.delSession(tok); }
}
await store.close();
console.log(`Mật khẩu mới của ${email}: ${pw}`);
