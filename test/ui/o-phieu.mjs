// Mục Phiếu đã hủy, xóa, sửa trong Cài đặt (CR-015)
import { tc, eq, has, yes, nz, stock as st, base, move, units } from "./tc.mjs";
import { shop, ON, only } from "./c-quyen.mjs";
import { mkAcc } from "../helpers.mjs";

const D = "Đen__S", Dy = 86400000, K = (o = {}) => ({ status: "open", hist: [], by: "demo-owner", byName: "Demo", at: Date.now() - 9000, ...o });
const ln = (o = {}) => ({ code: "AO-01", color: "Đen", size: "S", qty: 5, unit: 200000, cost: 100000, ...o });
const br = { branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 }, b2: { name: "Cửa hàng Q2", staff: [], at: 2 } } };
const sale = (o = {}) => ({ ...base({ [D]: 20 }), moves: { m1: move("out", [["Đen", "S", 5, 200000]], { partner: "k1", note: "đơn gốc", ...o }) } });
const put = (s, c, id, data) => s.post("/api/update", { c, id, data }), bal = (p) => p.ev("balance('k1')");
const T1 = { steps: "", expect: "" };

tc("PH2-01", "CR-015", "Cao", "Hủy đơn bán, khôi phục ở mục mới", { ...T1, given: "Đơn 3 cái, khách trả 100.000", steps: "Cài đặt → Phiếu đã hủy, xóa, sửa → Đã hủy → mở phiếu → Khôi phục", expect: "Tồn, công nợ, khoản thu về đúng số trước khi hủy; dòng ghi Đã khôi phục", seed: base({ [D]: 20 }) }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|S": 3 }, unit: 200000, paid: 100000 }); const id = s.list("moves")[0].id, b0 = await bal(p);
  await p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); await T.asks(2); await T.sl(400); __ev("close();openSettings()"); await T.sel("#kpsb1"); await T.until(() => T.q("#kps [data-kpsk]"), 4000, "danh sách"); }, id);
  eq([st(s)[D], s.list("moves").length, s.list("payments").length], [20, 0, 0], "đã hủy");
  const t = await p.run(() => T.slips("huy")); for (const x of [/AO-01 Đen S/, /3 × 200\.000/, /Khách Một/, /100\.000 đ/]) has(t, x, "nội dung");
  await p.run(() => T.restore()); eq([st(s)[D], s.list("moves").length, s.list("payments").length, await bal(p)], [17, 1, 1, b0], "sau khôi phục");
  has(await p.run(() => T.n(T.q("#kps"))), /Đã khôi phục/, "dòng đã khôi phục"); yes(await p.run(async () => { await T.slips("huy"); return !T.q("#sh [data-kpsr]"); }), "còn nút khôi phục");
});
tc("PH2-02", "CR-015", "Cao", "Kho không đủ thì không khôi phục, không đổi gì", { ...T1, given: "Đã hủy đơn 5 cái, kho còn 2", steps: "Khôi phục đơn", expect: "Báo không đủ hàng; kho, phiếu giữ nguyên", seed: { ...base({ [D]: 2 }), logs: { l1: { at: Date.now(), kind: "move", title: "Bán hàng thử", detail: "", by: "demo-owner", byName: "Demo", data: { move: { id: "m9", ...move("out", [["Đen", "S", 5, 200000]]) }, pays: [] } } } } }, async ({ s, p }) => {
  const t = await p.run(async () => { await T.slips("huy"); await T.sel("#sh [data-kpsr]"); await T.asks(1); await T.until(() => /Không khôi phục được/.test(T.n(document.querySelector("#sh"))), 4000, "báo thiếu"); return T.n(document.querySelector("#sh")); });
  has(t, /AO-01/, "tên dòng thiếu"); eq([st(s)[D], s.list("moves").length, s.all("logs").l1.restoredAt ?? 0], [2, 0, 0], "không đổi");
});
tc("PH2-03", "CR-015", "Cao", "Xóa phiếu chi nhánh, phiếu cắt, phiếu trở hàng rồi khôi phục", { ...T1, given: "Mỗi loại một phiếu", steps: "Xóa từng phiếu ở màn cũ; khôi phục ở thẻ Đã xóa", expect: "Phiếu có lại, tồn chi nhánh đúng; dòng ghi Đã khôi phục", seed: { ...base({ [D]: 20 }), ...br, bmoves: { x1: { br: "b1", type: "xin", lines: [ln({ qty: 9 })], hist: [], by: "demo-owner", at: 5 }, o1: { br: "b1", type: "out", partner: "k1", lines: [ln({ qty: 4 })], hist: [], by: "demo-owner", at: 6 } }, cutords: { c1: K({ lines: [{ code: "AO-01", color: "Đen", qty: 50 }] }) }, ships: { h1: K({ lines: [ln()], picks: [] }) } } }, async ({ s, p }) => {
  const q = () => p.ev(`brStock('b1')['AO-01']['${D}']`);
  for (const [v, del, c, id, re] of [["brDoc('o1')", "[data-bddel]", "bmoves", "o1", /Bán hàng/], ["slLoad();coView('c1')", "[data-codel]", "cutords", "c1", /cắt hàng/], ["shView('h1')", "[data-shdel]", "ships", "h1", /trở hàng/]]) {
    await p.run(async (v, del) => { __ev("slLoad()"); await T.until(() => __ev("CO.length&&SH.length&&BM.length"), 5000, "nạp phiếu"); __ev("close();" + v); await T.sel("#sh " + del); await T.asks(1); await T.sl(400); }, v, del);
    eq(s.all(c)[id].status, "deleted", "đã xóa " + c);
    await p.run(async (src) => { await T.slips("xoa", new RegExp(src, "i")); await T.sel("#sh [data-kpsr]"); await T.asks(1); await T.until(() => T.q("#kps .kpsok"), 5000, "dòng đã khôi phục"); }, re.source);
    yes(s.all(c)[id].status !== "deleted", "chưa khôi phục " + c); yes(s.list("logs").some((l) => l.data?.id === id && l.restoredAt), "nhật ký chưa ghi khôi phục " + c);
  }
  eq(await q(), 5, "tồn chi nhánh");
});
tc("PH2-04", "CR-015", "Cao", "Lọc theo ngày, nơi, loại, chữ", { ...T1, given: "Nhật ký: hôm nay ở kho tổng, 10 ngày trước ở Q1, 60 ngày trước", steps: "Bấm 7 ngày, 30 ngày, Tất cả; chọn nơi, loại; gõ chữ không dấu", expect: "Đúng dòng mỗi lần", seed: { ...base({ [D]: 20 }), ...br, logs: Object.fromEntries([["a", 0, "pay", "Thu một"], ["b", 10, "bmove", "Phiếu hai Quận"], ["c", 60, "pay", "Thu ba"]].map(([id, d, kind, title]) => [id, { at: Date.now() - d * Dy - 1000, kind, title, detail: "", by: "demo-owner", byName: "Demo", data: { id: "z" + id, at: 1, amount: 1000, ...(kind === "bmove" ? { br: "b1", type: "out", lines: [ln()] } : {}) } }])) } }, async ({ p }) => {
  const n = (f, ...a) => p.run(async (f, a) => { await (0, eval)("(" + f + ")")(...a); await T.sl(350); return T.qa("#kps [data-kpsk] .nm").map(T.n); }, f.toString(), a), day = (d) => T.sel(`#kps [data-kpsd="${d}"]`), pick = (k, v) => T.set(`#kps [data-${k}]`, v);
  eq(await n(() => { __ev("close()"); kpPhieu.open("xoa"); }), ["Thu một", "Phiếu hai Quận"], "30 ngày");
  eq(await n(day, 7), ["Thu một"], "7 ngày"); eq((await n(day, 0)).length, 3, "tất cả");
  eq(await n(pick, "kpsbr", "b1"), ["Phiếu hai Quận"], "chi nhánh"); eq(await n(pick, "kpsbr", "main"), ["Thu một", "Thu ba"], "kho tổng"); await n(pick, "kpsbr", "");
  eq(await n(pick, "kpskind", "payments"), ["Thu một", "Thu ba"], "loại"); await n(pick, "kpskind", ""); eq(await n(pick, "kpsq", "phieu hai"), ["Phiếu hai Quận"], "tìm không dấu"); eq(await n(pick, "kpsq", "ao-01"), ["Phiếu hai Quận"], "tìm theo mã");
  eq(await n(pick, "kpsq", "khong co"), [], "không có");
});
tc("PH2-05", "CR-015", "Cao", "Chủ shop khôi phục được; nút cũ và nút mới khớp nhau", { ...ON, raw: true, ms: 90000, ...T1, given: "Tài khoản Chủ shop", steps: "Xóa khoản thu; khôi phục ở mục mới", expect: "Khoản thu có lại, ghi Đã khôi phục" }, async ({ s, page }) => {
  const { nv } = await shop(s, { a_staff: true }, { ...base({ [D]: 20 }), payments: { y1: { partner: "k1", dir: "in", amount: 70000, method: "cash", note: "", at: Date.now() } }, logs: { l1: { at: Date.now() - 5000, kind: "pay", title: "Thu 50.000", detail: "", data: { id: "y0", partner: "k1", dir: "in", amount: 50000, method: "cash", at: 1 } } } });
  const p = await page({ cookie: nv }); await p.run(() => T.until(() => __ev("PY.length===1"), 6000, "nạp"));
  await p.run(() => T.restore("xoa")); eq(s.list("payments").length, 2, "đã khôi phục"); has(await p.run(() => T.n(T.q("#kps"))), /Đã khôi phục/, "dòng");
  yes(await p.run(async () => { __ev("close()"); show("nhanvien"); await T.sel("#kpsb3"); return !!(await T.until(() => T.q("#kps"), 3000, "mở từ Nhân viên")) && !T.vis(document.querySelector("#lgw")); }), "màn Nhân viên");
});
tc("PH2-06", "CR-015", "Cao", "Nhân viên chi nhánh chỉ thấy phần mình, không có nút", { ...ON, raw: true, ms: 90000, okErr: /403/, ...T1, given: "Nhân viên Q1 có quyền Xem lịch sử; nhật ký của Q1 và kho tổng", steps: "Mở mục từ cuối màn chi nhánh", expect: "Chỉ thấy phiếu Q1, không có Khôi phục; bỏ quyền thì không còn nút" }, async ({ s, page }) => {
  const lg = (id, b) => ({ at: Date.now() - 5000, kind: "bmove", title: "Bán ở " + b, detail: "", data: { id, br: b, type: "out", lines: [ln()], at: 1 } });
  const { own, nv, uid } = await shop(s, { ...only("s_out", "s_in"), h_view: true }, { ...base({ [D]: 20 }), bmoves: { o1: { br: "b1", type: "out", status: "deleted", lines: [ln()], hist: [], at: 5 } }, logs: { l1: lg("o1", "b1"), l2: lg("o2", "b2") } });
  for (const [id, n] of [["b1", [uid]], ["b2", []]]) await s.post("/api/set", { c: "branches", id, data: { name: "CH " + id, staff: n, at: 1 } }, own);
  const p = await page({ cookie: nv });
  const r = await p.run(async () => { await T.sel("#kpsb2"); await T.sel('#kps [data-kpst="xoa"]'); await T.until(() => T.q("#kps [data-kpsk]"), 4000, "dòng"); const l = T.qa("#kps [data-kpsk] .nm").map(T.n); await T.slips("xoa"); return [l, !!T.q("#sh [data-kpsr]"), T.n(T.q("#kps1"))]; });
  eq(r.slice(0, 2), [["Bán ở b1"], false], "danh sách, nút"); has(r[2], /Chỉ Admin, Chủ shop/, "ghi chú");
  yes(await p.run(async () => { __ev("close();brDoc('o1')"); await T.sl(200); return !T.q("#sh [data-bdrs]"); }), "nút khôi phục trong phiếu");
});
tc("PH2-07", "CR-015", "Cao", "Phiếu 40 dòng bị sửa vẫn xem đủ bản cũ, không tràn màn", { ...T1, given: "Đơn 40 dòng, sửa số lượng dòng 40", steps: "Thẻ Đã sửa → mở", expect: "Đủ 40 dòng, dòng đổi được tô; không cuộn ngang", seed: (() => { const b = base(); const colors = Array.from({ length: 40 }, (_, i) => "Màu dài số " + (i + 1)); b.products["AO-01"].colors = colors; return { ...b, moves: { m1: { ...move("out", colors.map((c) => [c, "S", 2, 200000])), partner: "k1" } } }; })() }, async ({ s, p }) => {
  const L = s.all("moves").m1.lines.map((l) => ({ ...l })); L[39].qty = 7; await put(s, "moves", "m1", { lines: L });
  const r = await p.run(async () => { await T.slips("sua"); const w = document.querySelector("#sh"); return [T.qa("#kps1 tbody tr").filter((x) => /Màu dài/.test(T.n(x))).length, T.qa("#kps1 .kpsdf").map(T.n), w.scrollWidth - w.clientWidth, document.documentElement.scrollWidth - innerWidth]; });
  eq([r[0], r[1].length], [40, 1], "dòng"); has(r[1][0], /số 40 S.*2.*7/, "dòng đổi"); yes(r[2] <= 1 && r[3] <= 1, "tràn ngang " + r.slice(2));
});
tc("PH2-08", "CR-015", "TB", "Chưa lưu Cài đặt thì hỏi trước khi mở", { ...T1, given: "Đang gõ tên mục trong Cài đặt", steps: "Bấm Phiếu đã hủy, xóa, sửa → Quay lại", expect: "Hỏi trước, chữ đang gõ còn nguyên", seed: base() }, async ({ p }) => {
  const r = await p.run(async () => { __ev("openSettings()"); await T.until(() => T.q("#kpsb1"), 3000, "nút"); T.set("#setw [data-nm]", "Tên mới"); T.q("#kpsb1").click(); await T.until(() => T.ov2(), 3000, "hộp hỏi"); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); return [document.querySelector("#setw [data-nm]")?.value, !!T.q("#kps")]; });
  eq(r, ["Tên mới", false], "giữ nguyên");
});
const reopen = async (p, re) => p.run(async (src) => { await T.slips("sua", src && new RegExp(src)); await T.sel("#sh [data-kpse]"); await T.until(() => !T.q("#kps1"), 4000, "form sửa"); await T.sl(250); }, re?.source);
tc("PH2-09", "CR-015", "Cao", "Đơn 5 sửa thành 3: mở bản cũ, đóng thì vẫn 3, lưu thì về 5", { ...T1, given: "Đơn 5 cái đã sửa còn 3, khách đổi sang Khách Hai", steps: "Đã sửa → Sửa lại theo bản cũ → đóng; mở lại → Lưu", expect: "Chưa lưu thì không đổi gì; lưu thì 5 cái, tồn, công nợ đúng, giữ mã và ngày phiếu", seed: sale() }, async ({ s, p }) => {
  const at = s.all("moves").m1.at; await put(s, "products", "AO-01", { stock: { [D]: 17 } }); await put(s, "moves", "m1", { partner: "k2", note: "sửa nhầm", lines: [ln({ qty: 3 })] }); await p.run(() => T.until(() => __ev("MV[0].lines[0].qty===3"), 4000, "nhận bản sửa"));
  await reopen(p); eq(await p.run(() => [T.q('#ct-lines input[data-f="qty"]').value, document.querySelector("#ct-n").value, T.n(T.q("#ct-p"))].map(String)).then((r) => [r[0], r[1], /Khách Một/.test(r[2])]), ["5", "đơn gốc", true], "số cũ trong form");
  eq([s.all("moves").m1.lines[0].qty, st(s)[D]], [3, 17], "chưa lưu"); await p.run(async () => { T.q("#sh [data-x]")?.click(); await T.asks(1); __ev("close()"); }); eq(s.all("moves").m1.lines[0].qty, 3, "đóng không lưu");
  await reopen(p); await p.run(() => T.slipSave()); const m = s.all("moves").m1; eq([m.lines[0].qty, m.partner, m.at, st(s)[D], await bal(p)], [5, "k1", at, 15, 1000000], "sau lưu");
});
tc("PH2-10", "CR-015", "Cao", "Phiếu bán chi nhánh: mở bản cũ và lưu", { ...T1, given: "Q1 bán 4 cái, sửa còn 1", steps: "Sửa lại theo bản cũ → Lưu", expect: "Phiếu về 4 cái, tồn chi nhánh đúng", seed: { ...base({ [D]: 20 }), ...br, bmoves: { x1: { br: "b1", type: "xin", lines: [ln({ qty: 9 })], hist: [], at: 5 }, o1: { br: "b1", type: "out", partner: "k1", note: "gốc", lines: [ln({ qty: 4 })], hist: [], at: 6 } } } }, async ({ s, p }) => {
  await put(s, "bmoves", "o1", { lines: [ln({ qty: 1 })] }); await reopen(p); eq(await p.run(() => [...document.querySelectorAll("#bsw [data-bq]")].map((i) => i.value).filter(Boolean)), ["4"], "số cũ"); eq(s.all("bmoves").o1.lines[0].qty, 1, "chưa lưu");
  await p.run(async () => { await T.click(/^(Lưu|Tiếp tục)/, T.q("#sh")); await T.asks(2); await T.sl(300); if (T.q("#sh [data-bsok],#sh [data-done],#sh [data-bssv]")) { T.q("#sh [data-bsok],#sh [data-done],#sh [data-bssv]").click(); await T.asks(2); } await T.sl(400); });
  eq([s.all("bmoves").o1.lines[0].qty, await p.ev(`brStock('b1')['AO-01']['${D}']`)], [4, 5], "sau lưu");
});
const mats = { mats: { v1: { code: "V1", name: "Vải", unit: "m", stock: 50, price: 1000 } } };
tc("PH2-11", "CR-015", "Cao", "Thu chi, chi phí, NVL, sắp hàng, cắt, trở hàng mở ra đúng số cũ", { ...T1, given: "Mỗi loại một phiếu đã sửa", steps: "Sửa lại theo bản cũ từng phiếu", expect: "Form có số cũ, chưa lưu gì", ms: 120000, seed: { ...base({ [D]: 20 }), ...units, ...mats, payments: { y1: { partner: "k1", dir: "in", amount: 70000, method: "transfer", note: "cọc", at: 5 } }, capital: { c1: { kind: "exp", cat: "Điện", amount: 300000, method: "transfer", note: "tháng 1", at: Date.now() - 40 * Dy, paid: true } }, matmv: { n1: { type: "buy", lines: [{ mat: "v1", qty: 12.5, price: 1000 }], method: "cash", supplier: "Chợ", note: "", paid: 0, at: 5 } }, picks: { p1: K({ partner: "k1", lines: [ln({ qty: 6 })] }) }, cutords: { c1: K({ note: "cắt gấp", csz: { "AO-01|Đen": { S: 50 } }, lines: [{ code: "AO-01", color: "Đen", qty: 50 }] }) }, ships: { h1: K({ note: "trở sớm", lines: [ln({ qty: 8 })], picks: [] }) } } }, async ({ s, p }) => {
  const was = {}, go = async (c, id, data, f) => { was[c] = s.all(c)[id]; await put(s, c, id, data); await p.run(() => T.sl(250)); await p.run((c) => { __ev("close()"); kpPhieu.open("sua"); T.set("#kps [data-kpskind]", c); }, c); await p.run(async () => { await T.sl(400); await T.sel("#kps [data-kpsk]"); await T.sel("#sh [data-kpse]"); await T.asks(1, 400); await T.until(() => !T.q("#kps1"), 4000, "form"); await T.sl(300); }); const r = await p.run(f); eq(JSON.stringify(s.all(c)[id]) === JSON.stringify({ ...was[c], ...data }), true, c + " chưa lưu"); await p.run(async () => { __ev("sheetDirty=false;close()"); }); return r; };
  const V = () => [...document.querySelectorAll("#plines input[data-code], #mform input, #v-phieu input[inputmode]")].filter((i) => T.vis(i) && i.value && /^\d+$/.test(i.value)).map((i) => i.value);
  eq(await go("payments", "y1", { amount: 1, note: "x", method: "cash" }, () => [T.q("#vp-a").value, T.q("#vp-n").value, T.q("#vp-m .on").dataset.m]), ["70.000", "cọc", "transfer"], "thu chi");
  eq(await go("capital", "c1", { amount: 9, cat: "Khác", kind: "inv", at: Date.now(), paid: false }, () => [T.q("#ica").value, T.q("#icc2").value, T.q("#ick .on").dataset.k, T.q("#icm .on").dataset.m, T.q("#icp .on").dataset.pd]), ["300.000", "Điện", "exp", "transfer", "1"], "chi phí");
  eq(await go("matmv", "n1", { lines: [{ mat: "v1", qty: 3, price: 1000 }] }, () => [T.q('#mml [data-f="qty"]').value, T.q('#mml [data-f="price"]').value]), ["12,5", "1.000"], "NVL");
  has((await go("picks", "p1", { lines: [ln({ qty: 1 })] }, V)).join(), /\b6\b/, "sắp hàng"); eq(await go("cutords", "c1", { note: "sai", csz: { "AO-01|Đen": { S: 2 } }, lines: [{ code: "AO-01", color: "Đen", qty: 2 }] }, async () => { const r = [__ev("PRD.q['AO-01|Đen|CUT']"), __ev("szSum('AO-01|Đen')")]; __ev("coSave()"); await T.sl(300); return [...r, T.q("#sh #co-n").value]; }), ["50", 50, "cắt gấp"], "cắt: số, size, ghi chú");
  has((await go("ships", "h1", { note: "sai", lines: [ln({ qty: 1 })] }, async () => { const v = [...document.querySelectorAll("#plines input[data-code]")].map((i) => i.value).filter(Boolean); T.q("#psave").click(); await T.until(() => T.q("#sh #sh-n"), 4000, "ô ghi chú"); await T.sl(200); return [...v, T.q("#sh #sh-n").value]; })).join(), /^8,trở sớm$/, "trở hàng: số, ghi chú");
});
tc("PH2-12", "CR-015", "Cao", "Phiếu đã hủy sau khi sửa thì báo, không cho sửa", { ...T1, given: "Đơn sửa rồi hủy", steps: "Thẻ Đã sửa → mở", expect: "Ghi phiếu đã bị hủy, xóa sau đó; không có nút sửa", seed: sale() }, async ({ s, p }) => {
  await put(s, "moves", "m1", { note: "đổi" }); await s.post("/api/delete", { c: "moves", id: "m1" }); const t = await p.run(async () => [await T.slips("sua"), !!T.q("#sh [data-kpse]")]);
  has(t[0], /khôi phục ở thẻ Đã hủy/, "ghi chú"); eq(t[1], false, "nút");
});
tc("PH2-13", "CR-015", "Cao", "Mã, màu không còn thì bỏ dòng đó và báo tên", { ...T1, given: "Đơn cũ có dòng màu Đỏ, nay mã không còn màu Đỏ", steps: "Sửa lại theo bản cũ", expect: "Form còn dòng Đen, thông báo nêu Đỏ", seed: sale({ lines: [ln(), ln({ color: "Đỏ", qty: 2 })] }) }, async ({ s, p }) => {
  await put(s, "moves", "m1", { lines: [ln({ qty: 1 })] }); await reopen(p); eq(await p.run(() => document.querySelectorAll('#ct-lines input[data-f="qty"]').length), 1, "số dòng"); has(await p.run(() => T.toast(/Đã bỏ/)), /AO-01 Đỏ S/, "thông báo");
});
tc("PH2-14", "CR-015", "Cao", "Phiếu chuyển đã hủy: lập lại thành phiếu mới", { ...T1, given: "Phiếu chuyển 6 cái cho Q1 đã hủy, phí 30.000", steps: "Đã hủy → Lập lại phiếu → Lưu", expect: "Có phiếu mới chờ duyệt 6 cái, kho trừ 6, phí giữ nguyên; phiếu cũ vẫn đã hủy", seed: { ...base({ [D]: 20 }), ...br, transfers: { t1: { br: "b1", type: "in", dest: "", st: "cancel", lines: [ln({ qty: 6 })], recv: null, hold: [], note: "gấp", fee: 30000, feeM: "transfer", by: "demo-owner", byName: "Demo", at: Date.now() - Dy, x: { by: "demo-owner", byName: "Demo", reason: "Nhầm nơi", at: Date.now() - 5000 }, hist: [{ at: Date.now() - 5000, act: "Đồng ý hủy" }] } } } }, async ({ s, p }) => {
  const t = await p.run(() => T.slips("huy")); has(t, /Nhầm nơi/, "lý do"); await p.run(async () => { await T.sel("#sh [data-kpsn]"); await T.until(() => T.q("#bsw"), 4000, "form chuyển"); await T.sl(200); await T.click(/^(Lưu|Gửi|Tiếp tục)/, T.q("#sh")); await T.asks(2); await T.sl(500); });
  const L = s.list("transfers"), n = L.find((x) => x.id !== "t1"); yes(n, "chưa có phiếu mới"); eq([n.st, n.lines[0].qty, n.fee, n.note, s.all("transfers").t1.st, st(s)[D]], ["wait_br", 6, 30000, "gấp", "cancel", 14], "phiếu mới");
});
tc("PH2-15", "CR-015", "Cao", "Màu của phiếu không còn thì không khôi phục nửa chừng", { ...T1, given: "Phiếu nhập 5 Tím đã hủy, mã không còn màu Tím", steps: "Khôi phục", expect: "Báo tên dòng; tồn, công nợ, phiếu không đổi", seed: { ...base({ [D]: 20 }), logs: { l1: { at: Date.now(), kind: "move", title: "Nhập thử", detail: "", data: { move: { id: "m9", ...move("in", [["Tím", "S", 5, 100000]], { partner: "n1" }) }, pays: [] } } } } }, async ({ s, p }) => {
  const t = await p.run(async () => { await T.slips("huy"); await T.sel("#sh [data-kpsr]"); await T.asks(1, 300); return T.toast(/Tím/); }); has(t, /AO-01 Tím S/, "tên dòng");
  eq([st(s)[D], s.list("moves").length, await p.ev("balance('n1')+0")], [20, 0, 0], "không đổi");
});
