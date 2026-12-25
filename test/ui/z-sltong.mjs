// CR-047: màn bán, nhập luôn hiện đủ màu, size; màu ở SL tổng thì bán, nhập theo size, kho tính vào SL tổng. CR-046: duyệt phiếu sắp hàng giữ đủ số
import { tc, eq, has, yes, nz, base, stock as st } from "./tc.mjs";

const T30 = { "Đen__": 30, "Trắng__S": 12 };
const pick = (lines) => ({ picks: { p1: { status: "open", reason: "store", partner: "k1", note: "", by: "nv", byName: "Kho", at: 5, lines: lines.map(([color, size, qty]) => ({ code: "AO-01", color, size, qty })) } } });
const br = (stk) => ({ branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } }, bmoves: { x: { br: "b1", type: "xin", lines: Object.entries(stk).map(([k, qty]) => ({ code: "AO-01", color: k.split("__")[0], size: k.split("__")[1], qty, unit: 0, cost: 1 })), at: 5, hist: [] } } });
const cn = (p) => p.ev("brStock('b1')['AO-01']").then(nz);
const phone = { width: 360, height: 800, deviceScaleFactor: 1, mobile: true };
const seen = (p, sel) => p.run((sel) => T.qa(sel + " table.mx tbody tr").map((r) => [...r.querySelectorAll("input")].filter((i) => T.vis(i)).map((i) => (i.dataset.s ?? i.dataset.k.split("__")[1]) + (i.disabled ? "!" : ""))), sel);
const fill = (p, type) => p.run(async (t) => { await T.home(); await T.sel(`#v-kho [data-ht="${t}"]`); await T.pickCode("#pq", "AO-01"); await T.sl(250); }, type);

tc("SLT-01", "CR-047, BR-PH-05", "Cao", "Bán theo size khi màu còn ở SL tổng", { given: "Đen SL tổng 30", steps: "Bán Đen S 3, M 2; khách trả lại S 1", expect: "Phiếu ghi đúng size, SL tổng còn 25; khách trả thì 26", seed: base(T30) }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|S": 3, "Đen|M": 2 }, unit: 200000, paid: 0 });
  eq([nz(st(s)), s.list("moves")[0].lines.map((l) => [l.size, l.qty])], [{ "Đen__": 25, "Trắng__S": 12 }, [["S", 3], ["M", 2]]], "tồn, phiếu"); eq(await p.ev("balance('k1')"), 1000000, "nợ");
  await p.run((o) => T.slip(o), { type: "ret", partner: "k1", cells: { "Đen|S": 1 }, unit: 200000, paid: 0 }); eq(nz(st(s)), { "Đen__": 26, "Trắng__S": 12 }, "khách trả");
});
tc("SLT-02", "CR-047", "Cao", "Nhập theo size: màu ở SL tổng cộng vào tổng, màu đã chia size cộng đúng size", { given: "Đen SL tổng 30, Trắng S 12", steps: "Nhập Đen M 5, Trắng M 4", expect: "Đen SL tổng 35; Trắng S 12, M 4", seed: base(T30) }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "in", partner: "n1", cells: { "Đen|M": 5, "Trắng|M": 4 }, unit: 100000, paid: 0 }); eq(nz(st(s)), { "Đen__": 35, "Trắng__S": 12, "Trắng__M": 4 }, "tồn");
});
for (const [k, d] of [["out", "bán"], ["in", "nhập"]]) tc("SLT-03" + k, "CR-047", "Cao", `Màn ${d}: đủ màu, đủ size, nút − + bấm được, vừa điện thoại 360`, { given: "Đen SL tổng 30; Trắng S 12; Be hết hàng", steps: `Mở màn ${d}, bấm + ở Đen S hai lần, − một lần`, expect: "Mọi size hiện và mở; ô Đen S là 1", seed: base(T30, { colors: ["Đen", "Trắng", "Be"], sizes: ["S", "M", "L", "XL"] }) }, async ({ p }) => {
  await p.vp(phone); await fill(p, k); const Z = ["S", "M", "L", "XL"], v = await seen(p, "#plines"); eq(v, k === "out" ? [[...Z, ""], Z, Z] : [[...Z, ""], [...Z, "!"], [...Z, ""]], "ô hiện");
  const r = await p.run(async () => { const b = T.cell("#plines", "Đen", "S").parentElement.querySelectorAll("button"); b[1].click(); b[1].click(); b[0].click(); await T.sl(150); const q = [...b].map((x) => x.getBoundingClientRect()); return [T.cell("#plines", "Đen", "S").value, document.documentElement.scrollWidth, Math.min(...q.map((x) => x.width)) >= 30, Math.min(...q.map((x) => x.height)) >= 36, Math.max(...T.qa("#plines .stp>button").map((x) => x.getBoundingClientRect().right)) <= 360]; });
  eq(r, ["1", 360, true, true, true], "nút");
});
tc("SLT-04", "CR-046", "Cao", "Duyệt phiếu sắp hàng: số nhân viên điền còn nguyên", { given: "Đen SL tổng 30, phiếu sắp Đen S 2, M 3, Trắng S 4", steps: "Mở phiếu, Chuyển thành phiếu bán, lưu", expect: "Ô có sẵn 2, 3, 4; lưu xong SL tổng 25, Trắng S 8", seed: { ...base(T30), ...pick([["Đen", "S", 2], ["Đen", "M", 3], ["Trắng", "S", 4]]) } }, async ({ s, p }) => {
  await p.run(async () => { __ev("viewPick({id:'p1'})"); await T.sel("#sh [data-pkconv]"); await T.until(() => T.q("#plines input"), 4000, "bảng"); await T.sl(400); });
  eq(await p.run(() => [["Đen", "S"], ["Đen", "M"], ["Trắng", "S"]].map(([c, z]) => T.cell("#plines", c, z).value)), ["2", "3", "4"], "số điền sẵn");
  await p.run(async () => { await T.sel("#psave"); await T.slipMoney({ unit: 200000, paid: 0 }); return T.slipSave(); }); eq([nz(st(s)), s.list("picks")[0].status], [{ "Đen__": 25, "Trắng__S": 8 }, "done"], "tồn");
});
tc("SLT-05", "CR-046", "Cao", "Phiếu sắp theo SL tổng, sau đó màu đã chia size: không mất số, báo rõ", { given: "Phiếu sắp Đen SL tổng 5, kho Đen S 10", steps: "Chuyển thành phiếu bán", expect: "Số 5 còn ở ô SL tổng, sửa được; màn kiểm tra báo đã chia size", seed: { ...base({ "Đen__S": 10 }), ...pick([["Đen", "", 5]]) } }, async ({ p }) => {
  await p.run(async () => { __ev("viewPick({id:'p1'})"); await T.sel("#sh [data-pkconv]"); await T.until(() => T.q("#plines input"), 4000, "bảng"); await T.sl(400); });
  eq(await p.run(() => { const i = T.cell("#plines", "Đen", ""); return [i.value, i.disabled, T.vis(i)]; }), ["5", false, true], "ô SL tổng");
  await p.run(async () => { await T.sel("#psave"); await T.sl(300); }); has(await p.run(() => T.text("#sh")), /đã chia size/, "báo");
});
tc("SLT-06", "CR-047", "Cao", "Bán vượt SL tổng: báo số còn của SL tổng", { given: "Đen SL tổng 30", steps: "Bán S 20, M 15", expect: "Viền đỏ, ghi vượt 5; lưu thì SL tổng −5", seed: base(T30) }, async ({ s, p }) => {
  await fill(p, "out"); await p.run(async () => { T.set(T.cell("#plines", "Đen", "S"), 20); T.set(T.cell("#plines", "Đen", "M"), 15); await T.sl(150); });
  has(await p.run(() => T.n(T.cell("#plines", "Đen", "").closest("td"))), /còn 30.*vượt 5/, "ô SL tổng"); yes(await p.run(() => T.cell("#plines", "Đen", "S").classList.contains("over")), "viền đỏ");
  const r = await p.run(async () => { await T.sel("#psave"); const t = await T.until(() => /Vượt tồn/.test(T.text("#sh")) && T.text("#sh"), 4000, "cảnh báo"); await T.slipMoney({ unit: 200000 }); await T.slipSave(); return t; }); has(r, /SL tổng.*còn 30, bán 35/, "cảnh báo"); eq(nz(st(s)), { "Đen__": -5, "Trắng__S": 12 }, "tồn");
});
tc("SLT-07", "CR-047", "Cao", "Chi nhánh bán, khách trả theo size khi màu ở SL tổng", { given: "Q1 Đen SL tổng 8", steps: "Bán Đen M 3, khách trả Đen S 1", expect: "SL tổng còn 5 rồi 6; đủ size trên màn", seed: { ...base(T30), ...br({ "Đen__": 8 }) } }, async ({ p }) => {
  await p.vp(phone); await p.run((o) => T.br(o), { type: "out", cells: { "Đen|M": 3 }, price: 200000, dry: true }); eq(await seen(p, "#bsl"), [["S", "M", ""], ["S", "M"]], "ô hiện");
  await p.go?.(); await p.run((o) => T.br(o), { type: "out", cells: { "Đen|M": 3 }, price: 200000 }); eq(await cn(p), { "Đen__": 5 }, "bán"); await p.run((o) => T.br(o), { type: "ret", cells: { "Đen|S": 1 }, price: 200000 }); eq(await cn(p), { "Đen__": 6 }, "trả");
});
tc("SLT-08", "CR-047, CR-004", "Cao", "Chuyển sang chi nhánh theo size, mỗi nơi tính theo cách đang để", { given: "Kho Đen SL tổng 30, Q1 Đen S 2", steps: "Chuyển Đen S 10, hai bên xác nhận", expect: "Kho SL tổng 20, Q1 Đen S 12", seed: { ...base(T30), ...br({ "Đen__S": 2 }) } }, async ({ s, p }) => {
  await p.run((o) => T.br(o), { type: "in", cells: { "Đen|S": 10 }, xong: true }); eq([nz(st(s)), await cn(p)], [{ "Đen__": 20, "Trắng__S": 12 }, { "Đen__S": 12 }], "tồn");
});
tc("SLT-09", "CR-046", "Cao", "Máy khác bán cùng mã: ô đang gõ không mất con trỏ, màn không nhảy", { given: "Đang gõ số ở màn bán", steps: "Máy khác bán Trắng S 2", expect: "Con trỏ, số đang gõ giữ nguyên; số còn thành 10", seed: base(T30) }, async ({ s, p, page }) => {
  await fill(p, "out"); await p.run(() => { const i = T.cell("#plines", "Đen", "S"); i.focus(); T.set(i, 7); window.kpI = i; });
  const b = await page(); await b.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Trắng|S": 2 }, unit: 200000, paid: 0 }); eq(st(s)["Trắng__S"], 10, "máy kia");
  eq(await p.run(async () => { await T.until(() => T.cell("#plines", "Trắng", "S").dataset.have === "10", 4000, "số còn mới"); return [T.cell("#plines", "Đen", "S") === window.kpI, document.activeElement === window.kpI, window.kpI.value, /còn 10/.test(T.n(T.cell("#plines", "Trắng", "S").closest("td")))]; }), [true, true, "7", true], "ô đang gõ");
});
