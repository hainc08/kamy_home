// Xóa công nợ về 0, khôi phục và xóa toàn bộ cần mật khẩu 3 lần, sao lưu do server làm (CR-114, docs/spec/02, 06 mục 6.6)
import { tc, eq, yes, has, base, move } from "./tc.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";

const CR = "CR-114", N = 864e5, B = { by: "x", byName: "Demo" }, T0 = Date.now() - 9 * N;
const l = (q, o = {}) => ({ code: "AO-01", color: "Đen", size: "S", qty: q, ...o });
const DB = () => ({
  ...base(), branches: { b1: { name: "Cửa hàng Q1", at: 1 } }, munits: { m1: { stage: "may", name: "Xưởng May" }, g1: { stage: "giat", name: "Giặt A", nd: 70000, ndAt: T0 } },
  partners: { k1: { kind: "customer", name: "Khách Một", phone: "0901", nd: 150000, ndAt: T0, createdAt: 1 }, k2: { kind: "customer", name: "Khách Hai", createdAt: 2 }, kq: { kind: "customer", name: "Khách Q1", branch: "b1", createdAt: 3 }, n1: { kind: "supplier", name: "NCC Một", createdAt: 3 } },
  msup: { v1: { name: "NCC Vải", fab: 1, at: 1 }, p1: { name: "NCC Cúc", at: 1 } }, mats: { F: { code: "F", name: "Vải bò", fab: 1, unit: "m", colors: ["Xanh"], stock: 10, price: 30000, at: 1 }, C: { code: "C", name: "Cúc", unit: "cái", stock: 100, price: 500, at: 1 } },
  moves: { a: { ...move("out", [["Đen", "S", 2, 200000]], { partner: "k1" }), at: T0 + N, ...B }, n: { ...move("in", [["Đen", "S", 5, 90000, 90000]], { partner: "n1", reason: "buy" }), at: T0 + 2, ...B } },
  payments: { t: { partner: "k2", dir: "in", amount: 80000, method: "cash", at: T0 + 2 * N, ...B } },
  bmoves: { i: { br: "b1", type: "in", partner: "", lines: [l(6, { unit: 0, cost: 90000 })], at: T0 + N, ...B }, o: { br: "b1", type: "out", partner: "kq", lines: [l(3, { unit: 250000, cost: 90000 })], at: T0 + 2 * N, ...B } },
  matmv: { f: { type: "buy", supId: "v1", supplier: "NCC Vải", lines: [{ mat: "F", qty: 10, price: 30000, color: "Xanh" }], paid: 100000, method: "cash", at: T0 + 3, ...B }, c: { type: "buy", supId: "p1", supplier: "NCC Cúc", lines: [{ mat: "C", qty: 100, price: 500 }], paid: 0, at: T0 + 4, ...B } },
  mprod: { x: { op: "in", stage: "may", nv: 1, from: "", lines: [l(20, { to: "m1" })], at: T0 + 5, ...B }, y: { op: "move", stage: "may", nv: 1, from: "m1", lines: [l(20, { to: "g1", wage: 10000 })], wage: 200000, at: T0 + N, ...B } },
});
const san = (p) => p.run(() => T.until(() => __ev("!!P['AO-01']&&PY.length>0&&BM.length>1&&MP.length>1&&MMV.length>1&&!!MSUP.v1&&loaded"), 8000, "app"));
const NO = "[balance('k1'),balance('k2'),balance('n1'),brBal('b1','kq'),supStat('v1').owe,supStat('p1').owe,mOwe('m1'),mOwe('g1')].map(Math.round)";
// số không được đổi khi xóa nợ: tồn quỹ, lãi so với vốn ban đầu, giá trị kho
const YEN = "(()=>{const t=tqData(Date.now()),v=vtData();return [t.cash,t.bank,v.kho,v.brT,v.wip,v.fab,v.nvl].map(Math.round)})()";
const LECH = "(()=>{const v=vtData();return Math.round(v.diff)})()";
const mo = (p) => p.run(async () => { __ev("close();openSettings()"); await T.until(() => T.q("#sh [data-kpxn]"), 5000, "nút Xóa công nợ"); await T.sel("#sh [data-kpxn]"); await T.until(() => T.q("#kpxn .xnr"), 4000, "danh sách"); });
const tich = (p, ten) => p.run((ten) => { const r = T.qa("#kpxn .xnr").find((x) => T.n(x).includes(ten)); if (!r) throw new Error("không có " + ten + ": " + T.text("#kpxn .xnm")); r.querySelector("input").click(); }, ten);
const xoa = (p) => p.run(async () => { await T.sel("#kpxn [data-xoa]"); await T.sel("#kpxnh [data-y]"); await T.toast(/Đã xóa công nợ của/, 8000); await T.sl(700); });

for (const vp of ["phone", "pc"]) tc("XN-01" + (vp === "pc" ? "b" : "a"), CR, "Cao", `Xóa hết công nợ${vp === "pc" ? " (máy tính)" : ""}: mọi bên về 0, tồn quỹ, kho, phiếu, lãi so với vốn không đổi; hoàn lại thì như cũ`, { vp, seed: DB(), ms: 60000, given: "Khách cửa hàng chính, khách chi nhánh, NCC hàng, NCC vải, NCC phụ liệu, xưởng may, xưởng giặt đều còn nợ; một khách trả dư", steps: "Cài đặt → Xóa công nợ → tích từng nhóm → Xóa; rồi hoàn lại cả 8", expect: "Các nhóm tách riêng; nợ về 0; số khác đứng yên; hoàn lại đúng số cũ" }, async ({ s, p }) => {
  await san(p); const no = await p.ev(NO), yen = await p.ev(YEN), lech = await p.ev(LECH), phieu = JSON.stringify(["moves", "bmoves", "payments", "matmv", "mprod", "products", "mats"].map((c) => s.all(c)));
  eq(no, [550000, -80000, -450000, 750000, 200000, 50000, 200000, 70000], "nợ lúc đầu"); await mo(p);
  const nhom = await p.run(() => T.qa("#kpxn .xngh .xnn").map((e) => e.firstChild.textContent.trim())); eq(nhom.slice(0, 5), ["Khách cửa hàng chính", "Khách chi nhánh Cửa hàng Q1", "Nhà cung cấp hàng", "Nhà cung cấp vải", "Nhà cung cấp nguyên phụ liệu"], "nhóm"); eq([nhom.length, nhom.slice(5).every((x) => x.startsWith("Gia công: "))], [7, true], "nhóm gia công");
  eq(await p.run(() => { const m = document.querySelector("#kpxn .xnm"); return m.scrollWidth <= m.clientWidth + 1; }), true, "không tràn ngang"); await p.run(() => T.qa("#kpxn [data-het]").forEach((i) => i.click())); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/xn-${vp}.png`);
  has(await p.run(() => T.text("#kpxn .xnf")), /Đã chọn 8/, "đếm"); await xoa(p);
  eq([await p.ev(NO), await p.ev(YEN), await p.ev(LECH)], [[0, 0, 0, 0, 0, 0, 0, 0], yen, lech], "sau khi xóa"); eq(JSON.stringify(["moves", "bmoves", "payments", "matmv", "mprod", "products", "mats"].map((c) => s.all(c))), phieu, "phiếu, kho");
  has(await p.run(() => T.text("#kpxn .xnm")), "Không còn ai đang nợ", "danh sách rỗng"); yes(s.list("backups").some((b) => b.kind === "before-xoano"), "sao lưu trước khi xóa");
  await p.run(async () => { await T.sel("#kpxn [data-tab=da]"); await T.until(() => T.qa("#kpxn [data-hoan]").length === 8, 3000, "8 dòng đã xóa"); }); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/xn-da-${vp}.png`);
  for (let i = 8; i > 0; i--) await p.run(async (i) => { await T.sel("#kpxn [data-hoan]"); await T.until(() => T.qa("#kpxn [data-hoan]").length === i - 1, 8000, "hoàn lại " + i); }, i);
  eq([await p.ev(NO), await p.ev(YEN), await p.ev(LECH)], [no, yen, lech], "sau khi hoàn lại");
});
tc("XN-02", CR, "Cao", "Xóa nợ một khách, một xưởng: sổ nợ có dòng Xóa công nợ, bán và giao tiếp thì chỉ tính nợ mới", { seed: DB(), ms: 60000, given: "Khách Một nợ 550.000, Xưởng May 200.000", steps: "Xóa hai người; mở sổ; bán thêm 100.000 cho Khách Một", expect: "Khách Hai và bên khác giữ nguyên; nợ mới đúng 100.000" }, async ({ s, p }) => {
  await san(p); await mo(p); await p.run(async () => { T.set("#kpxnq", "khach mot"); await T.sl(100); if (T.qa("#kpxn .xnr:not([hidden])").length !== 1) throw new Error("lọc tên"); T.set("#kpxnq", ""); await T.sl(100); });
  await tich(p, "Khách Một"); await tich(p, "Xưởng May"); await xoa(p); eq(await p.ev(NO), [0, -80000, -450000, 750000, 200000, 50000, 0, 70000], "chỉ hai người về 0");
  const so = async (js) => p.run(async (js) => { document.querySelector("#kpxn")?.remove(); __ev(js); await T.sl(500); return T.text("#sh"); }, js); has(await so("openPartner('k1')"), /[Xx]óa công nợ/, "sổ khách"); has(await so("mUnitView('m1')").catch(() => so("openUnit('m1')")), /[Xx]óa công nợ/, "sổ xưởng");
  const r = await s.post("/api/set", { c: "moves", id: "moi", data: { ...move("out", [["Đen", "S", 1, 100000]], { partner: "k1" }), at: Date.now(), ...B } }); eq(r.status, 200, "bán thêm"); await p.run(() => T.until(() => __ev("MV.length") === 3, 4000)); eq(await p.ev("Math.round(balance('k1'))"), 100000, "nợ mới");
});
tc("XN-03", CR, "Cao", "Nhân viên thường không thấy nút, gọi thẳng cũng bị chặn; Chủ shop xóa được, phải nhập mật mã", { ...ON, raw: true, ms: 60000, given: "Nhân viên bán hàng", steps: "Mở Cài đặt; gọi API", expect: "Không có nút, 403, nợ giữ nguyên" }, async ({ s, page }) => {
  const { nv, own } = await shop(s, SALES, DB()), p = await page({ cookie: nv }); await p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&permReady"), 8000, "app"); __ev("openSettings()"); await T.sl(500); }); eq(await p.run(() => !!T.q("[data-kpxn]")), false, "nút");
  eq((await s.post("/api/xoano", { a: "xoa", rows: [{ k: "pa", id: "k1", br: "", v: 5, n: 0 }] }, nv)).status, 403, "API"); eq((await fetch(s.base + "/api/xoano", { method: "POST", headers: { "Content-Type": "application/json", Cookie: own }, body: JSON.stringify({ a: "xoa", rows: [{ k: "pa", id: "k1", br: "", v: 5, n: 0 }], act: {} }) })).status, 428, "thiếu mật mã"); eq(s.all("partners").k1.xn, undefined, "không đổi");
});
tc("XN-04", CR, "Cao", "Khôi phục theo ngày: gõ mật khẩu 3 lần, sai một lần thì không chạy; ngày không có bản thì báo", { seed: DB(), ms: 60000, given: "Server đã tự sao lưu hôm nay", steps: "Xóa một khách; chọn hôm nay → Khôi phục; gõ sai rồi đúng 3 lần", expect: "Khách trở lại; ngày khác báo không có bản" }, async ({ s, p }) => {
  await san(p); await p.run(() => T.datMk()); await p.run(async () => { await __ev("makeBackup('manual')"); await T.sl(300); }); eq((await s.post("/api/delete", { c: "partners", id: "k2", bulk: true })).status, 200, "xóa khách");
  await p.run(async () => { __ev("close();openSettings()"); await T.until(() => T.q("#kpbkn"), 5000, "ô chọn ngày"); T.set("#kpbkn", "2020-02-03"); await T.sel("#kpbkg"); }); has(await p.run(() => T.text("#kpbkt")), "03/02/2020 không có bản sao lưu", "ngày trống");
  if (process.env.SHOT) { await p.run(async () => { document.querySelector("#kpbkd").scrollIntoView(); await T.sl(200); }); await p.shot(`${process.env.SHOT}/sl-ngay.png`); }
  await p.run(async () => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); T.set("#kpbkn", `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`); await T.sel("#kpbkg"); await T.asks(1, 600); await T.until(() => T.q("#kpslp"), 5000, "hộp mật khẩu"); T.set("#kpslp", "sai"); document.querySelector("#kpsl [data-ok]").click(); await T.until(() => /không đúng/.test(T.text("#kpsl")), 5000, "báo sai"); });
  if (process.env.SHOT) await p.shot(`${process.env.SHOT}/sl-mk.png`); eq(s.all("partners").k2, undefined, "chưa khôi phục"); await p.run(async () => { await T.mk3(); await T.toast(/Đã khôi phục dữ liệu/, 20000); }); yes(s.all("partners").k2, "khách trở lại"); eq(await p.run(async () => { await T.until(() => __ev("!!PA.k2"), 4000); return true; }), true, "màn hình");
});
tc("XN-05", CR, "Vừa", "Báo cáo không còn ô Hỏi AI", { seed: DB(), given: "Mở Báo cáo", steps: "Nhìn đầu màn", expect: "Không thấy ô" }, async ({ p }) => { await san(p); eq(await p.run(async () => { show("baocao"); await T.sl(300); return T.vis(document.querySelector("#rq")); }), false, "ô hỏi AI"); });
