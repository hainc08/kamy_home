// Bán vải: sửa giá phiếu nhập đã có cây bán, lãi các phiếu đã bán tính lại theo (CR-117, docs/spec/06 mục 6.16)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { tc, eq, has, yes, base } from "./tc.mjs";
import { ON, shop } from "./c-quyen.mjs";

const O = { ...ON, env: { ...ON.env, VAI_DB: "file" }, raw: true, ms: 60000 }, PIN = "2468", sl = (ms) => new Promise((r) => setTimeout(r, ms)), T = Date.now() - 36e5;
const cho = async (p, code, what, ms = 12000) => { for (const t = Date.now(); ;) { const v = await p.run(`Promise.resolve(${code})`).catch(() => false); if (v) return v; if (Date.now() - t > ms) throw new Error("Đợi quá lâu: " + what); await sl(80); } };
const DB = (shopMore = {}) => ({
  settings: { shop: { name: "Vải thử", liqh: crypto.createHash("sha256").update("kv:" + PIN).digest("hex"), ...shopMore } }, partners: { ncc: { kind: "supplier", name: "Xưởng Thử", at: 1 }, kh: { kind: "customer", name: "Khách Thử", at: 1 } },
  fabrics: { f1: { code: "K01", name: "Kate", unit: "m", colors: ["Đen"], price: 60000, cost: 40000 } }, rolls: { r1: { fab: "f1", color: "Đen", lot: "L1", n: 1, len: 50, left: 20, cost: 40000, unit: "m", at: T, src: "n1" } },
  moves: { n1: { type: "in", no: "N1", partner: "ncc", total: 2000000, at: T, by: "A", note: "", lines: [{ fab: "f1", color: "Đen", lot: "L1", lens: [50], qty: 50, price: 40000, cost: 40000, rolls: ["r1"] }], buy: [{ code: "K01", cur: "vnd", cny: 0, rate: 0, vnd: 2000000, kg: 0, kgp: 0, ship: 0, k: 1 }] },
    b1: { type: "out", no: "B1", partner: "kh", sub: 1800000, disc: 0, total: 1800000, cost: 1200000, at: T + 1000, by: "A", note: "", lines: [{ fab: "f1", color: "Đen", qty: 30, price: 60000, amt: 1800000, cost: 1200000, whole: 0, cuts: [{ roll: "r1", qty: 30, cost: 40000 }] }] } },
});
async function vao(s, page, vp, db) {
  const { own } = await shop(s, null, base()), dir = path.join(s.dir, "vai", "db"); fs.mkdirSync(dir, { recursive: true }); for (const [c, x] of Object.entries(db)) fs.writeFileSync(path.join(dir, c + ".json"), JSON.stringify(x));
  await s.restart(); for (let i = 0; i < 80 && (await (await fetch(s.base + "/healthz")).json()).vai !== "on"; i++) await sl(100);
  const p = await page({ cookie: own, raw: true, vp }); await p.S("Page.navigate", { url: p.base + "/vai/" }); await cho(p, "location.pathname==='/vai/'&&!!window.__kamy&&__kamy.loaded===true", "dữ liệu Bán vải"); await sl(400); return p;
}
const so = (p) => p.run(() => { const k = __kamy, L = k.pnl(0, 9e15); return [k.balance("ncc"), L.gp, k.stockOf("f1").v, k.stockOf("f1").q, k.RAW.MV.length]; });
const mo = async (p) => { await p.run(() => { __kamy.slipView("n1"); T.q("#sh [data-edit]").click(); }); await cho(p, "!!document.querySelector('#sh [data-gn]')", "màn sửa giá"); };

for (const [n, vp, gd] of [["a", "360", "cu"], ["b", "pc", "moi"]]) tc("GNV-01" + n, "CR-117", "Cao", `Bán vải: sửa giá phiếu nhập đã có cây bán, lãi và nợ tính lại (giao diện ${gd === "moi" ? "mới, máy tính" : "cũ, điện thoại"})`, { ...O, env: { ...O.env, ...(gd === "moi" ? { KAMY_GD: "moi" } : {}) }, vp, given: "N1 nhập 50 m giá 40.000; đã bán 30 m giá 60.000", steps: "Mở N1, Sửa phiếu, gõ giá 50.000, Lưu, xem câu báo, Thôi; Lưu lại, nhập mật mã", expect: "Thôi thì không đổi gì. Lưu: nợ 2.500.000, lãi gộp 600.000 → 300.000, còn 20 m vốn 1.000.000" }, async ({ s, page }) => {
  const p = await vao(s, page, vp, DB()); eq(await so(p), [2e6, 6e5, 8e5, 20, 2], "trước"); await mo(p);
  eq(await p.run(() => [T.q("#sh [data-gs]").disabled, T.q('#sh [data-gn="price"]').value]), [true, "40.000"], "chưa sửa thì chưa lưu được");
  const t = await p.run(async () => { T.set('#sh [data-gn="price"]', "50000"); await T.sl(100); return [T.text("#sh [data-gk]"), T.text("#gn-t"), document.documentElement.scrollWidth <= innerWidth && document.querySelector("#sh").scrollWidth <= document.querySelector("#sh").clientWidth + 1]; });
  has(t[0], /40\.000 đ → 50\.000 đ/, "giá vốn mới"); has(t[1], /2\.500\.000/, "tổng mới"); yes(t[2], "tràn ngang"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/gnv-${n}.png`);
  const luu = async () => { await p.run(() => T.q("#sh [data-gs]").click()); await cho(p, "document.querySelector('#ov2').classList.contains('on')&&!!document.querySelector('[data-gncau]')", "câu báo"); return p.run(() => T.text("[data-gncau]")); };
  eq(await luu(), "K01 giá vốn 40.000 đ → 50.000 đ. Nợ nhà cung cấp Xưởng Thử tăng 500.000 đ. Tính lại giá vốn 1 phiếu bán. Lãi giảm 300.000 đ. Vốn hàng còn tăng 200.000 đ.", "câu báo");
  await p.run(() => T.q("#sh2 [data-n]").click()); await sl(300); eq(await so(p), [2e6, 6e5, 8e5, 20, 2], "bấm Thôi");
  await luu(); await p.run((x) => { const i = document.querySelector("#gt-p"); if (i) T.set("#gt-p", x); T.q("#sh2 [data-y]").click(); }, PIN); await cho(p, "!!document.querySelector('#sh .okb')", "đã lưu"); await sl(300);
  eq(await so(p), [25e5, 3e5, 1e6, 20, 2], "sau khi lưu"); eq(p.errors, [], "lỗi trên trang");
});
tc("GNV-02", "CR-117", "Cao", "Bán vải: đổi sang giá tệ có cước; ô tiền gõ gọn theo nghìn khi bật Bớt 3 số cuối", { ...O, vp: "360", given: "Bật Bớt 3 số cuối; N1 đã bán một phần", steps: "Giá tệ 12,5, tỷ giá 3.600, cước gõ 250", expect: "Cước là 250.000, tổng 2.500.000, giá vốn 50.000" }, async ({ s, page }) => {
  const p = await vao(s, page, "360", DB({ money3: true })); await mo(p); await sl(300);
  await p.run(async () => { T.q('#sh [data-gc="cny"]').click(); await T.sl(200); T.set('#sh [data-gn="cny"]', "12,5"); T.set('#sh [data-gn="rate"]', "3600"); const i = T.q('#sh [data-gn="ship"]'), P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value"); i.focus(); P.set.call(i, "250"); i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(200); T.q("#sh [data-gs]").click(); });
  await cho(p, "document.querySelector('#ov2').classList.contains('on')&&!!document.querySelector('[data-gncau]')", "câu báo"); await p.run((x) => { if (document.querySelector("#gt-p")) T.set("#gt-p", x); T.q("#sh2 [data-y]").click(); }, PIN); await cho(p, "!!document.querySelector('#sh .okb')", "đã lưu"); await sl(300);
  eq(await so(p), [25e5, 3e5, 1e6, 20, 2], "số liệu"); eq(await p.run(() => { const b = __kamy.RAW.MV.find((m) => m.id === "n1").buy[0]; return [b.cur, b.cny, b.rate, b.vnd, b.ship]; }), ["cny", 12.5, 3600, 2250000, 250000], "phần giá nhập");
});
tc("GNV-03", "CR-117", "Cao", "Bán vải: phiếu nhập chưa bán cây nào vẫn sửa đủ thông tin như trước", { ...O, vp: "360", given: "N1 còn nguyên", steps: "Sửa phiếu, nhập mật mã", expect: "Mở màn Nhập điền sẵn, không phải màn chỉ sửa giá" }, async ({ s, page }) => {
  const d = DB(); delete d.moves.b1; d.rolls.r1.left = 50; const p = await vao(s, page, "360", d); await p.run(() => { __kamy.slipView("n1"); T.q("#sh [data-edit]").click(); }); await cho(p, "document.querySelector('#ov2').classList.contains('on')", "hỏi");
  await p.run((x) => { if (document.querySelector("#gt-p")) T.set("#gt-p", x); T.q("#sh2 [data-y]").click(); }, PIN); await cho(p, "!document.querySelector('#nedit').hidden", "màn Nhập"); eq(await p.run(() => !!document.querySelector("#sh [data-gn]")), false, "không mở màn sửa giá");
});
