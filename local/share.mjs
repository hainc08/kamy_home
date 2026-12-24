/*
 * Tách tệp khách, đơn vị vận chuyển theo nơi (CR-014 phần A, docs/spec/02 mục 2.1). Dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-chung.js, nên trong đó không import).
 * Mỗi người thuộc một nơi: khách theo partners.branch, đơn vị vận chuyển theo carriers.br; trống là cửa hàng chính (MAIN).
 * share: những nơi khác được dùng người đó, do Admin, Chủ shop tích. Công nợ vẫn tính riêng từng nơi như cũ.
 * NCC chưa chia theo nơi (chủ dự án chốt 22/12/2026, làm ở CR-009).
 */
export const MAIN = "main";
const isO = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const liveDoc = (x) => isO(x) && x.status !== "deleted";
export const homeOf = (p, c) => (c === "carriers" ? p?.br : p?.branch) || MAIN;
export const usableAt = (p, place, c) => liveDoc(p) && (homeOf(p, c) === (place || MAIN) || (Array.isArray(p.share) && p.share.includes(place || MAIN)));
const placeName = (db, pl) => (pl === MAIN ? "cửa hàng chính" : "chi nhánh " + (db.branches?.[pl]?.name || pl));

// Dữ liệu cũ: app tự hiện khách ở nơi đã có phiếu, thanh toán (paWsSet, paBrSet). Giữ đúng những nơi đó thành dùng chung.
// Thêm phiếu sắp hàng, phiếu trở hàng đang có ở cửa hàng chính, để chuyển thành phiếu bán không bị chặn. Đi qua phiếu một lần: khách → các nơi.
export function legacyIndex(db) {
  const M = new Map(), add = (id, pl) => { if (id && typeof id === "string") (M.get(id) || M.set(id, new Set()).get(id)).add(pl); };
  for (const c of ["moves", "payments"]) for (const x of Object.values(db[c] || {})) add(x?.partner, MAIN);
  for (const x of Object.values(db.picks || {})) if (x && !x.br) add(x.partner, x.pbr || MAIN);
  for (const x of Object.values(db.ships || {})) { add(x?.tp, MAIN); add(x?.partner, MAIN); }
  for (const c of ["bmoves", "bpays"]) for (const x of Object.values(db[c] || {})) if (x?.br && x.status !== "deleted") add(x.partner, x.br);
  return M;
}
export function legacyShare(db, id, p, idx = legacyIndex(db)) {
  if (p?.kind !== "customer") return [];
  const S = new Set(idx.get(id) || []);
  S.delete(homeOf(p, "partners"));
  return [...S].sort();
}

// Ghi share: 403 nếu không phải Admin, Chủ shop; 400 nếu nơi không hợp lệ; "" nếu được.
export function shareBad(db, c, prev, next, boss) {
  if (c !== "partners" && c !== "carriers") return "";
  if (prev && next && homeOf(prev, c) !== homeOf(next, c) && !boss) return 403; // đổi nơi tạo cũng như đổi nơi dùng
  const a = next?.share, b = prev?.share;
  if (JSON.stringify(a ?? []) === JSON.stringify(b ?? [])) return "";
  if (!boss) return 403;
  if (a === undefined) return "";
  if (!Array.isArray(a) || a.length > 50) return 400;
  const old = new Set(Array.isArray(b) ? b : []);
  for (const pl of a) {
    if (typeof pl !== "string") return 400;
    if (pl === MAIN || old.has(pl)) continue;
    if (!liveDoc(db.branches?.[pl])) return 400;
  }
  return "";
}

// Lập phiếu chọn người không dùng ở nơi đó: trả câu báo. Chỉ xét khi tạo mới hoặc đổi người.
export function placeBlock(db, c, prev, next) {
  if (!isO(next)) return "";
  const chk = (key, pl, coll) => {
    const id = next[key];
    if (!id || typeof id !== "string" || (prev && prev[key] === id)) return "";
    const p = db[coll]?.[id];
    if (!liveDoc(p) || (coll === "partners" && p.kind !== "customer")) return "";
    return usableAt(p, pl, coll) ? "" : `${p.name || id} không dùng ở ${placeName(db, pl)}. Admin, Chủ shop bật "Dùng chung" cho nơi này trước`;
  };
  if (c === "moves") return chk("partner", MAIN, "partners");
  if (c === "bmoves") return next.br ? chk("partner", next.br, "partners") : "";
  if (c === "matmv") { const id = next.frt?.car, p = id ? db.carriers?.[id] : null; return !liveDoc(p) || prev?.frt?.car === id || usableAt(p, MAIN, "carriers") ? "" : `${p.name || id} không dùng ở ${placeName(db, MAIN)}. Admin, Chủ shop bật "Dùng chung" cho nơi này trước`; } // cước nhập vải (CR-041)
  if (c === "ships") return chk("tp", MAIN, "partners") || chk("partner", MAIN, "partners") || chk("car", MAIN, "carriers");
  if (c === "picks") return (next.br ? "" : chk("partner", next.pbr || MAIN, "partners")) || chk("car", MAIN, "carriers");
  return "";
}
