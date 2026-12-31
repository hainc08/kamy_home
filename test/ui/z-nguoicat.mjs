// Nhân viên cắt tự hoàn thành phiếu cắt, vải trừ ngay (CR-011)
import { tc, eq, has, yes, base, units } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";

const vai = (code, name, o = {}) => ({ code, name, unit: "m", buyUnit: "m", per: 1, price: 41234, stock: 0, fab: true, colors: ["Đen"], at: 1, ...o });
const buy = (at, price, cols) => { const C = cols.map(([color, rl]) => ({ color, rolls: rl.length, q: rl.reduce((a, x) => a + x, 0), rl, m: rl.reduce((a, x) => a + x, 0) })), m = C.reduce((a, c) => a + c.m, 0); return { type: "buy", at, by: "x", byName: "X", supId: "v2", supplier: "NCC Vải Kín", method: "cash", paid: 0, lines: [{ mat: "V1", qty: m, price }], fab: { unit: "m", factor: 1, total: m * price, rolls: C.length, q: m, cols: C } }; };
const cord = (o = {}) => ({ status: "open", at: 5, note: "Cắt gấp", by: "x", byName: "Kho", lines: [{ code: "AO-01", color: "Đen", qty: 100 }, { code: "AO-01", color: "Trắng", qty: 50 }], fabs: ["V1"], fper: { V1: { "AO-01": 1.2 } }, froll: { V1: ["b1:0:0", "b2:0:0", "b1:1:0"] }, hist: [], ...o });
export const DB = (o = {}) => ({ ...base({}, { cost: 88777, costLock: true }), ...units,
  mats: { V1: vai("V1", "Kaki", { stock: 360, colors: ["Đen", "Trắng"] }), C1: { code: "C1", name: "Cúc áo", unit: "cái", buyUnit: "cái", per: 1, price: 533, stock: 5000, at: 1 } },
  matmv: { b1: buy(2, 40111, [["Đen", [100, 90]], ["Trắng", [70]]]), b2: buy(3, 45222, [["Đen", [100]]]) }, msup: { v2: { name: "NCC Vải Kín", fab: true, createdAt: 1 } },
  bom: { "AO-01": { wage: { may: 7111 }, other: 311, lock: true, mats: [{ mat: "C1", qty: 5, lp: 533 }], at: 1 } }, cutords: { k1: cord() }, ...o });
export const O = { ...ON, raw: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function team(s, db) {
  const { own } = await shop(s, null, db), T = { own };
  for (const [k, role] of [["kho", "stock"], ["cat1", "cut"], ["cat2", "cut"]]) T[k] = await mkAcc(s.base, own, { user: k, name: "Bạn " + k, role });
  return T;
}
export const give = (s, t, id, w) => s.post("/api/job/assign", { k: "cut", id, uid: t[w].uid }, t.own);
export const mo = async (page, t, w = "cat1", id = "k1") => { const p = await page({ raw: true, cookie: t[w].cookie }); await p.goto("/viec/cat?id=" + id); await p.run(() => T.until(() => T.q("#msave") && !/Đang mở/.test(T.text("#kpcatbar")) && document.querySelectorAll("#mlines input").length, 15000, "màn cắt")); await p.run(() => T.sl(500)); return p; };
// dm: định mức người cắt tự điền (CR-056), {} là để trống
export const so = (p, den, trang, dm = { V1: "1,2", V2: "0,5" }) => p.run(async (den, trang, dm) => { for (const f of Object.keys(dm)) { const i = T.q(`#mlines input[data-fper^="${f}|"]`); if (i) { T.set(i, dm[f]); await T.sl(150); } } const o = (c) => [...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === `AO-01|${c}|CUT`); T.set(o("Đen"), den); T.set(o("Trắng"), trang); await T.sl(500); }, den, trang, dm);
// tra: trả lời ở hộp vải thừa (keep, sell, loss); chọn là lưu luôn. Không thừa thì bấm ở hộp xác nhận.
export const xong = (p, tra = "keep") => p.run(async (tra) => { await T.sel("#msave"); const b = await T.until(() => T.q("#ov2.on [data-lc]") || (!T.ov2() && T.q("#sh [data-mok]")), 6000, "hộp xác nhận").catch((e) => { throw new Error(e.message + JSON.stringify([T.toasts.slice(-4), T.dump().txt.slice(0, 1500)])); }); await T.sl(200); const h = T.ov2() ? "#sh2" : "#sh", t = document.querySelector(h).innerText.replace(/\s+/g, " "); await T.sel(h === "#sh" ? "#sh [data-mok]" : `#sh2 [data-lc="${tra}"]`); await T.sl(200); if (tra === "loss") { const w = await T.until(() => T.q("#ov2.on textarea"), 3000, "ô lý do hao hụt"); T.set(w, "Vải lỗi loang màu"); await T.click(/^Xác nhận ghi hao hụt/); await T.sl(200); } if (h === "#sh2") { await T.until(() => !T.ov2() && T.q("#sh [data-mok]"), 5000, "hộp xác nhận sau khi chọn vải thừa"); await T.sl(250); } const x = document.querySelector("#sh").innerText.replace(/\s+/g, " "); if (h === "#sh2") await T.sel("#sh [data-mok]"); await T.asks(1, 2000); return h === "#sh2" ? x : t; }, tra);
// Bỏ giờ, người làm, mã ngẫu nhiên: phần còn lại phải giống nhau
export const sach = (s) => {
  const ids = Object.fromEntries(s.list("mprod").map((x) => [x.id, "PC"]));
  const f = (v, k) => (["at", "by", "byName", "doneAt", "doneBy", "doneByName", "id", "editedAt", "updatedAt"].includes(k) ? undefined : Array.isArray(v) ? v.map((x) => f(x)) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, f(v[x], x)]).filter(([, x]) => x !== undefined)) : ids[v] || v);
  return { mprod: s.list("mprod").map((x) => f(x)), matmv: s.list("matmv").filter((x) => x.type === "use").map((x) => f(x)).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))), mats: f(s.all("mats")), bom: f(s.all("bom")), cutords: f(s.all("cutords")), products: f(s.all("products")) };
};

// Cùng dữ liệu: người cắt tự báo, dựng lại dữ liệu, thủ kho báo; so từng trường.
async function soSanh(s, page, db, { tra, sau = () => {} }) {
  const t = await team(s, db); await give(s, t, "k1", "cat1");
  const truoc = Object.fromEntries(["mprod", "matmv", "mats", "bom", "cutords", "products", "cutjobs"].map((c) => [c, s.all(c)]));
  const p = await mo(page, t); await so(p, 98, 50); const box = await xong(p, tra);
  has(box, /Kiểm lại trước khi xác nhận/, "bảng tóm tắt"); has(box, /Đen\s*100\s*98/, "phiếu ghi, đã cắt");
  await sleep(2500); await p.run(() => T.until(() => T.q(".st") && /Đã lưu phiếu cắt/.test(T.text("main")), 12000, "về danh sách việc")).catch(async (e) => { throw new Error(e.message + " | " + JSON.stringify(await p.run(() => T.toasts.slice(-3)))); });
  const cat = sach(s); sau(cat); eq(cat.cutords.k1.status, "done", "phiếu cắt"); yes(cat.mats.V1.stock < 360, "vải chưa trừ");
  // trả dữ liệu về như đầu rồi làm lại bằng thủ kho
  for (const c of ["mprod", "matmv"]) for (const x of s.list(c)) if (!truoc[c][x.id]) await s.post("/api/delete", { c, id: x.id, bulk: true }, t.own);
  for (const [c, m] of Object.entries(truoc)) for (const [id, data] of Object.entries(m)) await s.post("/api/set", { c, id, data, bulk: true }, t.own);
  eq(s.all("mats").V1.stock, db.mats.V1.stock, "dựng lại dữ liệu");
  const q = await page({ cookie: t.kho.cookie }); await q.run(async () => { await T.until(() => { try { return __ev("CO.length===1&&INV_FULL"); } catch { return false; } }, 8000); __ev("coView('k1')"); await T.sel("#sh [data-cocut]"); await T.sl(700); });
  await so(q, 98, 50); await xong(q, tra); await q.run(() => T.sl(2000));
  const kho = sach(s), dif = [], di = (a, b, d) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === "object" && typeof b === "object") for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) di(a[k], b[k], d + "." + k); else dif.push(`${d}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`); };
  di(cat, kho, ""); eq(dif, [], "khác nhau, người cắt / thủ kho");
}
tc("NG-01", "CR-011", "Cao", "Người cắt bấm xong thì vải trừ ngay, mọi số giống hệt khi thủ kho báo cắt", { ...O, given: "Vải V1 còn 360 m, bốn cây hai giá; phiếu 150 cái, 1,2 m mỗi cái", steps: "Người cắt báo 98 + 50, vải thừa cộng lại kho; dựng lại dữ liệu, thủ kho báo y như vậy", expect: "Tồn vải 360 → 182,4 m; phiếu cắt, phiếu báo cắt, tồn, giá vải, định mức giống nhau từng trường" }, async ({ s, page }) => soSanh(s, page, DB(), { tra: "keep", sau: (c) => eq(c.mats.V1.stock, 182.4, "tồn vải") }));
tc("NG-02", "CR-011", "Cao", "Hai loại vải, vải lót chỉ dùng cho một màu, phần thừa ghi hao hụt: vẫn giống hệt thủ kho báo", { ...O, given: "Màu Đen dùng V1 và vải lót V2, màu Trắng chỉ dùng V1", steps: "Như NG-01, vải thừa chọn Không còn vải: ghi hao hụt", expect: "Phiếu trừ vải, phiếu hao hụt, tồn hai loại vải giống nhau từng trường" }, async ({ s, page }) => {
  const d = DB(); d.mats.V2 = vai("V2", "Lót", { stock: 60 }); d.matmv.b3 = { ...buy(4, 9100, [["Đen", [60]]]) }; d.matmv.b3.lines[0].mat = "V2";
  d.cutords.k1 = cord({ fabs: ["V1", "V2"], fper: { V1: { "AO-01": 1.2 }, V2: { "AO-01": 0.5 } }, froll: { ...cord().froll, V2: ["b3:0:0"] }, cfab: { "AO-01|Đen": [{ f: "V1", fc: "" }, { f: "V2", fc: "" }], "AO-01|Trắng": [{ f: "V1", fc: "" }] } });
  await soSanh(s, page, d, { tra: "loss", sau: (c) => { eq([c.mats.V1.stock, c.mats.V2.stock], [90, 0], "tồn hai loại vải"); yes(c.mprod[0].fbal.V2.cc, "nhớ màu dùng vải lót"); yes(c.matmv.length > 1, "phiếu hao hụt"); } });
});
tc("NG-02b", "CR-053", "Cao", "Mã có NVL khai riêng theo màu: báo cắt chưa trừ NVL (CR-068), người cắt và thủ kho báo giống hệt nhau", { ...O, given: "Cúc C1 dùng 5 cái mỗi áo; màu Trắng thêm 2 tem T1", steps: "Người cắt báo Đen 98, Trắng 50; dựng lại dữ liệu, thủ kho báo y như vậy", expect: "Tem, cúc còn nguyên, trừ lúc giao may; mọi phiếu giống nhau từng trường" }, async ({ s, page }) => {
  const d = DB(); d.mats.T1 = { code: "T1", name: "Tem", unit: "cái", buyUnit: "cái", per: 1, price: 1234, stock: 900, at: 1 }; d.bom["AO-01"].cmats = { Trắng: [{ mat: "T1", qty: 2 }] };
  await soSanh(s, page, d, { tra: "keep", sau: (c) => { eq([c.mats.T1.stock, c.mats.C1.stock], [900, 5000], "tồn tem, cúc"); eq(c.bom["AO-01"].cmats, { Trắng: [{ mat: "T1", qty: 2 }] }, "định mức theo màu"); } });
});
tc("NG-03", "CR-011", "Cao", "Lưu phiếu cắt phải chọn người cắt; lưu xong về Bàn giao, người cắt thấy phiếu ngay", { ...O, given: "Thủ kho tạo phiếu Đen 20; cat1 đang có 1 phiếu", steps: "Bấm Lưu khi chưa chọn; chọn cat2 rồi Lưu; tạo phiếu nữa, chọn Tôi tự cắt", expect: "Chưa chọn thì không lưu; chọn cat2 thì phiếu hiện ở máy cat2; tự cắt thì không giao ai" }, async ({ s, page }) => {
  const t = await team(s, DB()); await give(s, t, "k1", "cat1"); const b = await page({ raw: true, cookie: t.cat2.cookie }), q = await page({ cookie: t.kho.cookie }); await b.goto();
  const soan = () => q.run(async () => { await T.until(() => { try { return __ev("CO.length>0&&INV_FULL"); } catch { return false; } }, 8000); T.toasts.length = 0; __ev("coEdit(null)"); await T.sl(500); T.set("#gq", "AO-01"); await T.sel('#prodw [data-madd="AO-01"]'); await T.sl(200); T.set([...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === "AO-01|Đen|CUT"), 20); __ev("PRD.cfab={'AO-01|Đen':[{f:'V1',fc:''}]};cfSync();PRD.fper={V1:{'AO-01':'1,2'}};renderProd()"); await T.sl(200); await T.sel("#msave"); await T.asks(1, 400); await T.until(() => T.q("#kpcatto") && document.querySelectorAll("#kpcatto option").length === 4, 5000, "ô người cắt"); return [...document.querySelectorAll("#kpcatto option")].map((o) => o.textContent); });
  const L = await soan(); has(L.join("|"), /Bạn cat1 · đang có 1 phiếu/, "số phiếu đang chờ"); has(L.join("|"), /Bạn cat2 · chưa có phiếu nào/, "người rảnh");
  await q.run(async () => { await T.sel("#sh [data-cook]"); await T.toast(/Chọn người cắt/); }); eq(s.list("cutords").length, 1, "chưa chọn thì chưa lưu");
  await q.run(async (u) => { T.set("#kpcatto", u); await T.sel("#sh [data-cook]"); await T.toast(/Đã lưu phiếu cắt hàng/); await T.sl(900); }, t.cat2.uid);
  yes(await q.run(() => T.vis(document.querySelector("#v-chat"))), "không về Bàn giao"); await b.run(() => T.until(() => T.qa("[data-card]").length === 1, 5000, "phiếu ở máy cat2"));
  await soan(); await q.run(async () => { T.set("#kpcatto", "me"); await T.sel("#sh [data-cook]"); await T.toast(/Đã lưu phiếu cắt hàng/); await T.sl(500); }); eq([s.list("cutords").length, s.list("cutjobs").length], [3, 2], "phiếu, việc");
});
tc("NG-04", "CR-011", "Cao", "Màn cắt không lộ giá, tiền, nhà cung cấp; chưa chọn vải thì không cho xong", { ...O, okErr: /400|409|422/, given: "Vải V1 giá 41.234; phiếu có sẵn vải", steps: "Đọc chữ ở màn cắt, hộp chọn cây, hộp xác nhận; thử bỏ hết vải rồi bấm Tiếp tục", expect: "Không có số tiền nào; bỏ vải thì bị chặn" }, async ({ s, page }) => {
  const t = await team(s, DB()); await give(s, t, "k1", "cat1"); const p = await mo(page, t), lo = /41\.?234|40\.?111|45\.?222|88\.?777|\d đ\b|₫|NCC Vải Kín/;
  const x = await p.run(async () => { const a = [document.body.innerText]; __ev("fabRollPick('V1','Đen')"); await T.sl(300); a.push(document.body.innerText); document.querySelector("#ov2").classList.remove("on"); const b = T.q("#mlines .cfb"); if (b) { b.click(); await T.sl(300); a.push(document.body.innerText); document.querySelector("#ov2").classList.remove("on"); } a.push(JSON.stringify([__ev("MATS"), __ev("P"), __ev("MMV"), __ev("BOM")])); return a; });
  x.forEach((y, i) => yes(!lo.test(y), `lộ ở phần ${i}: ${(y.match(lo) || [])[0]}`));
  await so(p, 98, 50); const tr = JSON.stringify(s.all("mats"));
  const h = await p.run(async () => { await T.sel("#msave"); await T.sel('#ov2.on [data-lc="keep"]'); await T.until(() => !T.ov2() && T.q("#sh [data-mok]"), 5000); await T.sl(250); const r = document.querySelector("#sh").innerText; __ev("close()"); __ev("PRD.fabs=[];PRD.cfab={};PRD.froll={};PRD.fper={};renderProd()"); await T.sl(300); await T.sel("#msave"); await T.asks(2, 500); await T.sl(500); return [r, !!T.q("#sh [data-mok]")]; });
  yes(!lo.test(h[0]), "lộ ở hộp xác nhận: " + (h[0].match(lo) || [])[0]); eq([h[1], s.list("mprod").length, JSON.stringify(s.all("mats")) === tr], [false, 0, true], "không có vải thì chưa tới xác nhận, chưa ghi");
});
tc("NG-05", "CR-011", "Cao", "Số vải vừa đổi ở máy khác lúc đang xác nhận: không ghi, số đã điền còn nguyên, bấm lại thì được", { ...O, okErr: /409/, given: "cat1 đang ở hộp xác nhận", steps: "Shop sửa định mức ghi nhớ của mã đúng lúc bấm Xác nhận", expect: "Báo xem lại; số 98 còn nguyên; bấm lại thì lưu, vải trừ một lần" }, async ({ s, page }) => {
  const t = await team(s, DB()); await give(s, t, "k1", "cat1"); const p = await mo(page, t); await so(p, 98, 50);
  await p.run(() => { const f = window.fetch; window.__cu = 1; window.fetch = (u, o) => { if (window.__cu && u === "/api/viec/cut") { window.__cu = 0; const b = JSON.parse(o.body); b.rev = "cu"; o = { ...o, body: JSON.stringify(b) }; } return f(u, o); }; });
  await xong(p); await p.run(() => T.toast(/vừa đổi ở máy khác/)); await p.run(() => T.sl(500));
  eq([s.list("mprod").length, s.all("mats").V1.stock, await p.run(() => [...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === "AO-01|Đen|CUT").value)], [0, 360, "98"], "chưa ghi, số còn nguyên");
  await xong(p); await sleep(2500); await p.run(async () => { await T.until(() => T.q('[data-a="xem"]'), 8000, "nút phiếu đã xong"); await T.sel('[data-a="xem"]'); await T.until(() => T.q("[data-done]"), 3000, "mục Đã cắt xong"); }); eq([s.list("mprod").length, s.all("mats").V1.stock], [1, 182.4], "đã ghi một lần");
});
