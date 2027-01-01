// Sao lưu toàn bộ dữ liệu thành file full-export nén gzip (nạp lại bằng local/import-json.mjs).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const VN = 7 * 3600 * 1000; // giờ Việt Nam = UTC+7, không đổi giờ mùa hè
// Bản hằng ngày: kamyhome-<ngày>-<giờ>.json.gz. Bản tạo ngay trước khi khôi phục, xóa (CR-114) có thêm -<loại>-<giây>, không bao giờ trùng tên nên không đè nhau.
export const BACKUP_RE = /^kamyhome-\d{8}-\d{4}(-[a-z]+(?:-[a-z]+)*-\d+)?\.json\.gz$/;
export const KEEP_DAYS = 30, KEEP_MIN = 3;

const stamp = (now) => {
  const d = new Date(now + VN), p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

export function writeBackup(dir, docs, now = Date.now(), kind = "auto") {
  fs.mkdirSync(dir, { recursive: true });
  const cols = {}, counts = {};
  for (const [c, m] of Object.entries(docs)) {
    if (["botchat", "botkh", "botst", "botnb"].includes(c)) continue; // chat và số điện thoại khách của bot Zalo (CR-120)
    if (c === "pin") continue; // mật mã thao tác không nằm trong sao lưu (CR-005): khôi phục sang máy mới thì Admin đặt lại
    cols[c] = Object.entries(m || {}).map(([id, data]) => ({ id, data }));
    counts[c] = cols[c].length;
  }
  const dump = { v: 1, kind: "full-export", app: "kamyhome", at: new Date(now).toISOString(), by: "server-backup", cols, counts };
  const f = path.join(dir, `kamyhome-${stamp(now)}${kind === "auto" ? "" : `-${kind}-${now}`}.json.gz`);
  const tmp = f + ".tmp";
  fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(dump)));
  fs.renameSync(tmp, f); // ghi xong mới đổi tên: không để lại file sao lưu dở dang
  return f;
}

export const listBackups = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => BACKUP_RE.test(f)).sort() : []);

// Thời điểm và loại đọc từ tên file.
export function infoOf(f) {
  const m = f.match(/^kamyhome-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(?:-(.+)-(\d+))?\.json\.gz$/);
  return { at: m[7] ? +m[7] : Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - VN, kind: m[6] || "auto" };
}
export const readBackup = (dir, f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, f))).toString("utf8"));

// Bỏ bản quá 30 ngày; luôn giữ 3 bản hằng ngày mới nhất, kể cả khi server tắt lâu ngày.
export function pruneBackups(dir, now = Date.now(), days = KEEP_DAYS, min = KEEP_MIN) {
  const L = listBackups(dir), giu = new Set(L.filter((f) => infoOf(f).kind === "auto").slice(-min));
  const old = L.filter((f) => !giu.has(f) && infoOf(f).at < now - days * 864e5).map((f) => path.join(dir, f));
  for (const f of old) fs.unlinkSync(f);
  return old;
}

// Thời điểm (ms) của bản sao lưu mới nhất, hoặc 0 nếu chưa có.
export function latestBackupAt(dir) {
  const L = listBackups(dir).filter((f) => infoOf(f).kind === "auto");
  return L.length ? fs.statSync(path.join(dir, L.at(-1))).mtimeMs : 0;
}

// Số ms tới 02:00 giờ Việt Nam kế tiếp.
export function msUntilNext2am(now = Date.now()) {
  const d = new Date(now + VN);
  let next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 2, 0) - VN;
  if (next <= now) next += 24 * 3600 * 1000;
  return next - now;
}
