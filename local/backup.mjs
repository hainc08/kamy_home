// Sao lưu toàn bộ dữ liệu thành file full-export nén gzip (nạp lại bằng local/import-json.mjs).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const VN = 7 * 3600 * 1000; // giờ Việt Nam = UTC+7, không đổi giờ mùa hè
export const BACKUP_RE = /^kamyhome-\d{8}-\d{4}\.json\.gz$/;

const stamp = (now) => {
  const d = new Date(now + VN), p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

export function writeBackup(dir, docs, now = Date.now()) {
  fs.mkdirSync(dir, { recursive: true });
  const cols = {}, counts = {};
  for (const [c, m] of Object.entries(docs)) {
    if (c === "pin") continue; // mật mã thao tác không nằm trong sao lưu (CR-005): khôi phục sang máy mới thì Admin đặt lại
    cols[c] = Object.entries(m || {}).map(([id, data]) => ({ id, data }));
    counts[c] = cols[c].length;
  }
  const dump = { v: 1, kind: "full-export", app: "kamyhome", at: new Date(now).toISOString(), by: "server-backup", cols, counts };
  const f = path.join(dir, `kamyhome-${stamp(now)}.json.gz`);
  const tmp = f + ".tmp";
  fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(dump)));
  fs.renameSync(tmp, f); // ghi xong mới đổi tên: không để lại file sao lưu dở dang
  return f;
}

const listBackups = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => BACKUP_RE.test(f)).sort() : []);

export function pruneBackups(dir, keep = 14) {
  if (!(keep > 0)) return [];
  const old = listBackups(dir).slice(0, -keep).map((f) => path.join(dir, f));
  for (const f of old) fs.unlinkSync(f);
  return old;
}

// Thời điểm (ms) của bản sao lưu mới nhất, hoặc 0 nếu chưa có.
export function latestBackupAt(dir) {
  const L = listBackups(dir);
  return L.length ? fs.statSync(path.join(dir, L.at(-1))).mtimeMs : 0;
}

// Số ms tới 02:00 giờ Việt Nam kế tiếp.
export function msUntilNext2am(now = Date.now()) {
  const d = new Date(now + VN);
  let next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 2, 0) - VN;
  if (next <= now) next += 24 * 3600 * 1000;
  return next - now;
}
