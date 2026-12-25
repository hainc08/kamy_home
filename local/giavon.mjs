/*
 * Giá vốn từng dòng phiếu chi nhánh, tính ở server (CR-009 đợt 1). Không viết lại công thức: chạy đúng hàm rcBuild của app
 * (đã vá bằng HTML_FIXES) trong node:vm trên dữ liệu đủ, rồi chỉ lấy phần của một chi nhánh.
 */
import vm from "node:vm";

// Lấy nguyên văn "function <tên>(...){...}" bằng cách thử biên dịch tới dấu } đúng.
function cut(html, name) {
  const at = html.indexOf(`function ${name}(`);
  if (at < 0) throw new Error("Không thấy hàm " + name + " trong trang");
  for (let i = html.indexOf("}", at), n = 0; i > 0 && n < 5000; i = html.indexOf("}", i + 1), n++) {
    const s = html.slice(at, i + 1);
    try { new vm.Script("(" + s + ")"); return s; } catch { /* chưa đủ ngoặc */ }
  }
  throw new Error("Không cắt được hàm " + name);
}
let script = null, fabScript = null;
export const costReady = (html) => { script = new vm.Script(`let RCOST=null;const setTimeout=()=>{};\n${cut(html, "rcBuild1")}\n${cut(html, "rcBuild")}\nOUT=rcBuild();`); fabScript = new vm.Script(`const fabLe=()=>false;\n${cut(html, "otFabFake")}\n${cut(html, "fabRolls")}\n${cut(html, "fabCols")}\nMMV=MMV.concat(otFabFake());OUT=IDS.map(id=>[id,{rolls:fabRolls(id),cols:fabCols(id)}]);`); };

// Như shim xếp cho orderBy('at','desc'): bằng nhau giữ thứ tự cũ, thiếu at xuống cuối.
const desc = (t) => Object.entries(t || {}).map(([id, d]) => ({ ...d, id })).sort((a, b) => (a.at === b.at ? 0 : a.at === undefined ? 1 : b.at === undefined ? -1 : a.at < b.at ? 1 : -1));
export function costAll(db) {
  if (!script) throw new Error("Chưa gọi costReady");
  const box = { OUT: null, window: {}, MP: desc(db.mprod), MV: desc(db.moves), MMV: desc(db.matmv), BM: desc(db.bmoves), MATS: db.mats || {}, MU: db.munits || {} };
  script.runInNewContext(box, { timeout: 10000 });
  const R = JSON.parse(JSON.stringify(box.OUT));
  if (R.err) throw new Error(R.err);
  return R;
}
// Vải còn theo từng cây, từng màu, bằng chính hàm của app (CR-050): { mã vải: { rolls: [{ key, color, left }], cols: [{ color, left }] } }
export function fabAll(db) {
  if (!fabScript) throw new Error("Chưa gọi costReady");
  const box = { OUT: null, MMV: desc(db.matmv), MATS: db.mats || {}, OT: { rows: db.settings?.openstock?.rows || [] }, IDS: Object.entries(db.mats || {}).filter(([, m]) => m.fab).map(([id]) => id) };
  fabScript.runInNewContext(box, { timeout: 10000 });
  return Object.fromEntries(JSON.parse(JSON.stringify(box.OUT)));
}
export function costOf(db, br, R = costAll(db)) {
  const line = {}, codes = new Set(), last = {};
  for (const [id, m] of Object.entries(db.bmoves || {})) if (m?.br === br) (m.lines || []).forEach((l, i) => { const v = R.line[`b${id}#${i}`]; if (v != null) line[`b${id}#${i}`] = v; codes.add(l.code + "|" + (l.color || "")); });
  for (const k of codes) if (R.last?.[k] != null) last[k] = R.last[k];
  return { line, last, S: { ["B" + br]: R.S?.["B" + br] || {} } };
}
