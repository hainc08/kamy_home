/*
 * Nạp ảnh cũ tải từ claude.ai vào server (ảnh giữ nguyên id, app gọi /_blob/<id> như cũ).
 * Dùng:  node local/import-assets.mjs <thư-mục-ảnh> [file-export.json]
 *   Thư mục ảnh: các file tên <id>.<đuôi> (jpg, png, webp, gif, heic, pdf). Chép vào <KAMY_DATA_DIR>/assets/legacy.
 *   Có file export ("Tải toàn bộ dữ liệu (JSON)") thì in thêm các id ảnh dữ liệu đang dùng mà chưa có file.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [src, exp] = process.argv.slice(2);
if (!src || !fs.existsSync(src)) { console.error("Dùng: node local/import-assets.mjs <thư-mục-ảnh> [file-export.json]"); process.exit(2); }
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");
const LEGACY = path.join(DATA, "assets", "legacy");
fs.mkdirSync(LEGACY, { recursive: true });

const ID = /^[A-Za-z0-9_\-.]{1,200}$/;
const EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "heic", "pdf"]);
const have = new Set();
let n = 0;
for (const f of fs.readdirSync(src)) {
  const m = f.match(/^(.+)\.([A-Za-z0-9]+)$/);
  if (!m || !EXT.has(m[2].toLowerCase()) || !ID.test(m[1]) || m[1] === "." || m[1] === "..") continue;
  fs.copyFileSync(path.join(src, f), path.join(LEGACY, `${m[1]}.${m[2].toLowerCase()}`));
  have.add(m[1]); n++;
}
for (const f of fs.readdirSync(LEGACY)) have.add(f.replace(/\.[^.]+$/, ""));
console.log(`Đã chép ${n} ảnh vào ${LEGACY}`);

if (exp) {
  const raw = fs.readFileSync(exp);
  const dump = JSON.parse((exp.endsWith(".gz") ? zlib.gunzipSync(raw) : raw).toString("utf8"));
  const want = (dump.assets || []).map((a) => String(a?.id ?? "")).filter((id) => id && !id.startsWith("local/"));
  const missing = want.filter((id) => !have.has(id));
  console.log(`Dữ liệu dùng ${want.length} ảnh, còn thiếu ${missing.length}:`);
  for (const id of missing) console.log("  " + id);
}
