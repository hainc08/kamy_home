// Dữ liệu gửi cho vai Chỉ xem kho (CR-034). Hàm thuần. Chỉ liệt kê trường được gửi: trường mới của app mặc định không lộ ra.
// Không có: giá vốn, giá sỉ, ghi chú, mã phiếu nhập của cây, khách, phiếu, tiền, thông tin liên hệ của cửa hàng.
const FAB = ["code", "name", "comp", "width", "unit", "colors", "price", "imgs", "min", "locs"];
const ROLL = ["fab", "color", "lot", "n", "len", "left", "unit", "at", "br", "bulk", "ret"];
const pick = (d, keys) => Object.fromEntries(keys.filter((k) => d[k] !== undefined).map((k) => [k, d[k]]));

/** Mẫu vải đang kinh doanh và các cây còn hàng ở mọi nơi. */
export function stockView(db) {
  const fabrics = {}, rolls = {};
  for (const [id, f] of Object.entries(db.fabrics || {})) if (!f.off) fabrics[id] = pick(f, FAB);
  for (const [id, r] of Object.entries(db.rolls || {})) if (fabrics[r.fab] && (r.left > 0 || r.lost)) rolls[id] = { ...pick(r, ROLL), ...(r.lost ? { lost: 1 } : {}) };
  return {
    fabrics, rolls,
    settings: { shop: { name: db.settings?.shop?.name || "" }, branches: { list: (db.settings?.branches?.list || []).filter((b) => b?.id).map((b) => ({ id: b.id, name: b.name })) } },
  };
}

/** Ảnh `id` có phải ảnh mẫu vải đang kinh doanh không (ảnh chứng từ thì không). */
export const isFabImg = (db, id) => Object.values(db.fabrics || {}).some((f) => !f.off && Array.isArray(f.imgs) && f.imgs.includes(id));
