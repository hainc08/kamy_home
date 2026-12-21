// Gợi ý mã ngay dưới ô tìm ở trang chủ (CR-006 C)
import { tc, eq, has, yes, base, prod } from "./tc.mjs";

const list = [["7601", "Áo Thun Cổ Tròn"], ["7602", "Quần Jean"], ["A76", "Váy"], ["B1", "Đầm 76 nút"], ["C9", "Áo thun tay dài"], ...Array.from({ length: 9 }, (_, i) => ["76" + (10 + i), "Hàng"])];
const DB = { ...base(), products: Object.fromEntries(list.map(([c, name]) => [c, prod(c, { name, stock: { "Đen__S": 3, "Đen__M": 4 } })])) };
const type = (p, v) => p.run(async (v) => { await T.until(() => __ev("Object.keys(P).length>3")); T.set("#q", v); await T.sl(80); const b = document.querySelector("#kpgy"); return { on: !b.hidden, L: T.qa("#kpgy [data-kpgy]").map((x) => x.dataset.kpgy), t: T.n(b), r: b.hidden ? null : (({ top, bottom, left, right }) => ({ top, bottom, left, right }))(b.getBoundingClientRect()), q: document.querySelector("#q").getBoundingClientRect().bottom, w: document.documentElement.scrollWidth - innerWidth }; }, v);

tc("GY-01", "CR-006 C", "Cao", "Gõ mã ở trang chủ: gợi ý ngay dưới ô, bấm mở đúng mã", { given: "14 mã, 12 mã có số 76", steps: "Gõ 76, bấm mã đầu", expect: "8 mã, bắt đầu bằng 76 trước; có số còn; có nút xem tất cả; mở đúng chi tiết", seed: DB }, async ({ p }) => {
  const a = await type(p, "76"); eq(a.L, ["7601", "7602", "7610", "7611", "7612", "7613", "7614", "7615"], "thứ tự"); has(a.t, "Áo Thun Cổ Tròn", "tên"); has(a.t, "còn 7", "số còn"); has(a.t, "Xem tất cả 13 mã", "nút xem tất cả"); yes(a.r.top >= a.q && a.w <= 0, "bảng che ô gõ hoặc tràn ngang");
  eq((await type(p, "a7")).L, ["A76"], "chữ thường"); await type(p, "7601"); const t = await p.run(async () => { await T.sel("#kpgy [data-kpgy]"); await T.sl(250); return { t: T.text("#sh"), on: !document.querySelector("#kpgy").hidden }; }); has(t.t, "7601", "chi tiết"); eq(t.on, false, "bảng đóng");
});
tc("GY-02", "CR-006 C", "Vừa", "Tìm theo tên không dấu; không khớp thì báo", { given: "Có hai mã Áo thun", steps: "Gõ ao thun; gõ zzz", expect: "Hai mã; câu Không có mã nào khớp", seed: DB }, async ({ p }) => {
  eq((await type(p, "ao thun")).L, ["7601", "C9"], "theo tên"); has((await type(p, "zzz")).t, "Không có mã nào khớp", "không khớp");
  eq((await type(p, "den")).L.length > 0, true, "theo màu, như danh sách bên dưới");
});
tc("GY-03", "CR-006 C", "Cao", "Câu lệnh không hiện bảng; xóa trắng, Esc, bấm ra ngoài thì đóng", { given: "Trang chủ", steps: "Gõ lệnh bán; gõ mã rồi đóng bằng ba cách", expect: "Không hiện khi là lệnh; đóng đủ ba cách", seed: DB }, async ({ p }) => {
  eq([(await type(p, "bán A01 đỏ M 2")).on, (await type(p, "76")).on, (await type(p, "")).on], [false, true, false], "lệnh, mã, xóa trắng"); await type(p, "76");
  eq(await p.run(() => { document.querySelector("#q").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return document.querySelector("#kpgy").hidden; }), true, "Esc"); await type(p, "76");
  eq(await p.run(() => { document.querySelector("#qhint").click(); return document.querySelector("#kpgy").hidden; }), true, "bấm ra ngoài");
});
tc("GY-04", "CR-006 C", "Vừa", "Màn 360 px đang mở bàn phím; 2.000 mã vẫn nhanh", { given: "2.000 mã", steps: "Thu màn còn 360 × 420, gõ 1", expect: "Bảng nằm trong màn, không che ô gõ; mỗi phím dưới 50 ms", solo: true, files: () => ({ ...base(), products: Object.fromEntries(Array.from({ length: 2000 }, (_, i) => ["M" + (1000 + i), prod("M" + (1000 + i), { name: "Áo thun số " + i })])) }) }, async ({ p }) => {
  await p.vp({ width: 360, height: 420, deviceScaleFactor: 1, mobile: true }); await p.run(() => T.sl(200)); const a = await type(p, "m1"); yes(a.on && a.r.top >= a.q && a.r.bottom <= 420 && a.r.left >= 0 && a.r.right <= 360 && a.w <= 0, "bảng ra ngoài màn: " + JSON.stringify(a));
  const ms = await p.run(() => { const q = document.querySelector("#q"), t = []; for (const v of ["m", "m1", "m10", "ao thun 7", "so 19"]) { q.value = v; const s = performance.now(); document.querySelector("#q").dispatchEvent(new FocusEvent("focus")); t.push(performance.now() - s); } return Math.max(...t); }); yes(ms < 50, "chậm: " + ms + " ms"); // chỉ đo phần gợi ý
});
