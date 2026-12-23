// Sao lưu hằng ngày ra file nén trong <dữ liệu>/backup, và dọn bản cũ. Xem docs/06-THIET-KE-DB.md.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DAILY = /^kamy-(\d{8})\.json\.gz$/;
const KEEP_DAYS = 30, KEEP_MONTHS = 12;

/** YYYYMMDD theo giờ Việt Nam. */
export const dayKey = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "");

export function writeBackup(dir, state, now, name = `kamy-${dayKey(now)}.json.gz`) {
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, name);
  const gz = zlib.gzipSync(JSON.stringify({ kamy: 1, at: now, docs: state.docs, accounts: state.accounts }));
  fs.writeFileSync(f + ".tmp", gz, { mode: 0o600 });
  fs.renameSync(f + ".tmp", f);
  return f;
}

export function readBackup(file) {
  let b;
  try { b = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString("utf8")); }
  catch (e) { throw new Error(`Không phải file sao lưu của Kamy: ${file} (${e.message})`); }
  if (b?.kamy !== 1 || !b.docs || typeof b.docs !== "object") throw new Error(`Không phải file sao lưu của Kamy: ${file}`);
  return b;
}

/** Giữ 30 ngày gần nhất và bản đầu tiên của mỗi tháng trong 12 tháng; chỉ xóa file kamy-YYYYMMDD. */
export function pruneBackups(dir, now) {
  const days = fs.readdirSync(dir).map((f) => DAILY.exec(f)?.[1]).filter(Boolean).sort();
  const oldest = dayKey(now - (KEEP_DAYS - 1) * 864e5);
  const today = dayKey(now), m = +today.slice(0, 4) * 12 + (+today.slice(4, 6) - 1) - (KEEP_MONTHS - 1);
  const oldestMonth = String(Math.floor(m / 12)) + String((m % 12) + 1).padStart(2, "0");
  const months = new Set();
  for (const d of days) {
    const mon = d.slice(0, 6), first = !months.has(mon);
    months.add(mon);
    if (d >= oldest || (first && mon >= oldestMonth)) continue;
    fs.rmSync(path.join(dir, `kamy-${d}.json.gz`));
  }
}

/** Việc hằng ngày: sao lưu nếu hôm nay chưa có, dọn bản cũ, rồi gọi `after`. Lỗi chỉ ghi ra log, app vẫn chạy. */
export function startDaily(dir, state, after = async () => {}) {
  let done = "";
  const run = async () => {
    const now = Date.now(), day = dayKey(now);
    if (done === day) return;
    try {
      if (!fs.existsSync(path.join(dir, `kamy-${day}.json.gz`))) writeBackup(dir, state, now);
      pruneBackups(dir, now);
      await after();
      done = day;
    } catch (e) { console.error("Lỗi sao lưu hằng ngày:", e.message); }
  };
  run();
  setInterval(run, 10 * 60e3).unref();
}
