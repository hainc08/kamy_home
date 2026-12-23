// Cấu hình chung của server.mjs và khoi-phuc.mjs: đọc local/.env, biến môi trường, config.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore } from "./store.mjs";
import { USERNAME, EMAIL, cleanUsername } from "./tai-khoan.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CODE_DIR = path.join(HERE, "..");
const LOCAL = path.join(CODE_DIR, "local"); // .env và dữ liệu khi chạy trên máy

export function loadConfig() {
  let file = {};
  try { file = JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8")); } catch {}
  const envFile = path.join(LOCAL, ".env");
  if (typeof process.loadEnvFile === "function" && fs.existsSync(envFile)) process.loadEnvFile(envFile); // không đè biến đã đặt
  const env = process.env;
  return {
    env: env.KAMY_ENV || "",
    prod: env.KAMY_ENV === "prod",
    port: +(env.PORT || file.port || 8080),
    host: env.HOST || file.host || "127.0.0.1",
    // none: không đăng nhập, mọi người vào là admin "Demo". Chỉ cho máy phát triển và test.
    auth: env.KAMY_AUTH || file.auth || "password",
    noindex: env.KAMY_NOINDEX === "1",
    db: env.KAMY_DB || file.db || "mysql",
    // Tài khoản admin tạo lúc khởi động nếu chưa có. reset: đặt lại mật khẩu admin theo biến môi trường.
    admin: { user: env.KAMY_ADMIN_USER || "", password: env.KAMY_ADMIN_PASSWORD || "", email: (env.KAMY_ADMIN_EMAIL || "").trim().toLowerCase(), reset: env.KAMY_ADMIN_RESET === "1" },
    // Thư mục ảnh, sao lưu (và dữ liệu khi db=file); trên hosting đặt ngoài thư mục code
    dataDir: env.KAMY_DATA_DIR || "",
    codeDir: CODE_DIR,
  };
}
export const dataDirOf = (cfg) => cfg.dataDir || path.join(LOCAL, "data");
export const openStore = async (cfg) => (cfg.db === "mysql" ? mysqlStore(cfg.mysql || process.env) : fileStore(dataDirOf(cfg)));

/** Giá trị KAMY_ENV được nhận. Viết sai (production…) mà cứ chạy là lặng lẽ bỏ hết chốt chặn của bản thật. */
export const ENVS = ["", "dev", "demo", "prod"];

/** Các chỗ hở của cấu hình khi chạy bản thật (KAMY_ENV=prod); rỗng = chạy được. */
export function prodProblems(c) {
  const p = [];
  if (c.auth !== "password") p.push("KAMY_AUTH phải là password (đang cho vào không cần đăng nhập)");
  if (!USERNAME.test(cleanUsername(c.admin.user))) p.push("KAMY_ADMIN_USER chưa đúng: 3 đến 30 ký tự, chữ không dấu, số, dấu chấm, gạch");
  if (c.admin.password.length < 12) p.push("KAMY_ADMIN_PASSWORD cần ít nhất 12 ký tự");
  if (!EMAIL.test(c.admin.email)) p.push("KAMY_ADMIN_EMAIL chưa có email đúng");
  if (c.db !== "mysql") p.push("KAMY_DB phải là mysql");
  const rel = c.dataDir && path.relative(path.resolve(c.codeDir), path.resolve(c.dataDir));
  const inside = !!c.dataDir && !(rel.startsWith("..") || path.isAbsolute(rel));
  if (!c.dataDir || inside) p.push("KAMY_DATA_DIR phải là thư mục ngoài thư mục code (deploy lại là mất ảnh, bản sao lưu)");
  return p;
}
