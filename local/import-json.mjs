/*
 * Nạp file "Tải toàn bộ dữ liệu (JSON)" của kamyhome (hoặc file từ tools/xlsx-to-seed.py) vào nơi lưu của server.
 * Dùng:  node local/import-json.mjs <file.json|file.json.gz> [--replace]   (.json.gz: file sao lưu tự động trong <KAMY_DATA_DIR>/backups)
 *   --replace: xóa sạch các nhóm dữ liệu có trong file trước khi nạp (mặc định: ghi đè theo id, giữ bản ghi khác).
 * Đọc cùng cấu hình với server (local/.env, KAMY_DB, MYSQL_* / DB_*, KAMY_DATA_DIR). Nên tắt server trước khi nạp:
 * server giữ dữ liệu trong bộ nhớ, chỉ đọc lại khi khởi động.
 * Bỏ qua secure, pin của file xuất từ claude.ai (mã băm hệ cũ: đặt lại trên hệ thống mới).
 * File sao lưu của server (by: "server-backup") thì nạp đủ, kể cả secure, pin.
 * Tài khoản (accounts) không bao giờ nạp từ file: bản cũ có thể mở lại tài khoản đã khóa.
 * Lịch sử thay đổi (audit) không bao giờ bị nạp đè hay xóa: khôi phục xong vẫn xem được ai đã sửa gì trước đó.
 */
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore, okName, AUDIT, ACCOUNTS } from "./store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const replace = args.includes("--replace");
if (!file) { console.error("Dùng: node local/import-json.mjs <file.json> [--replace]"); process.exit(2); }

const config = (() => { try { return JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8")); } catch { return {}; } })();
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");

// File xuất từ claude.ai: bỏ secure, pin (mã băm của hệ cũ). Bản sao lưu của chính server (by: "server-backup") thì giữ.
const raw = fs.readFileSync(file);
const dump = JSON.parse((file.endsWith(".gz") ? zlib.gunzipSync(raw) : raw).toString("utf8"));
const SKIP = new Set(dump?.by === "server-backup" ? [] : ["secure", "pin"]);
if (!dump || typeof dump.cols !== "object") { console.error("File không đúng định dạng: thiếu cols"); process.exit(1); }

const store = (process.env.KAMY_DB || config.db || "mysql") === "mysql" ? await mysqlStore(process.env) : fileStore(DATA);
const state = await store.init();
const db = state.docs;
const rows = [];
let bad = 0;
for (const [c, list] of Object.entries(dump.cols)) {
  if (SKIP.has(c)) { console.log(`Bỏ nhóm ${c} (${Array.isArray(list) ? list.length : 0} bản ghi): mã băm của hệ cũ, đặt lại trên hệ thống mới`); continue; }
  if (!Array.isArray(list)) continue;
  if (c === AUDIT) { console.log("Giữ nguyên lịch sử thay đổi đang có (không nạp từ file)"); continue; }
  if (c === ACCOUNTS) { console.log("Giữ nguyên tài khoản đang có (không nạp từ file: tránh mở lại tài khoản đã khóa)"); continue; }
  if (!okName(c)) { console.warn("Bỏ nhóm tên lạ:", c); continue; }
  const ok = new Map();
  let n = 0;
  for (const r of list) {
    const id = String(r?.id ?? "");
    if (!okName(id) || r.data === null || typeof r.data !== "object") { bad++; continue; }
    ok.set(id, r.data);
    n++;
  }
  const has = new Set([...(replace ? [] : Object.keys(db[c] || {})), ...ok.keys()]).size;
  await store.importDocs(c, [...ok], replace);
  rows.push([c, n, dump.counts?.[c] ?? "", has]);
}
await store.close();

console.log(`Đã nạp ${file} vào ${store.kind}${replace ? " (thay toàn bộ các nhóm có trong file)" : ""}`);
console.log("nhóm".padEnd(12), "đã nạp".padStart(7), "file ghi".padStart(9), "đang có".padStart(8));
for (const [c, n, want, has] of rows)
  console.log(c.padEnd(12), String(n).padStart(7), String(want).padStart(9), String(has).padStart(8), want !== "" && +want !== n ? "  ← lệch" : "");
if (bad) console.log(`Bỏ qua ${bad} bản ghi lỗi (id rỗng hoặc lạ, data không phải object).`);
