// CR-085: Chủ shop vẫn chuyển khi kho tổng thiếu, bớt phần lẻ cho khách lẻ, hàng tặng trên từng dòng phiếu bán
import { tc, eq, has, yes, base } from "./tc.mjs";
import { ON, SALES, shop } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => ({ ...base({ "Đen__S": 20, "Đen__M": 20 }), branches: { b1: { name: "Quận 1", createdAt: 1 } }, partners: { hoa: { kind: "customer", name: "Chị Hoà", createdAt: 5 }, kb: { kind: "customer", name: "Khách Quận 1", branch: "b1", share: ["b1"], createdAt: 6 } },
  bmoves: { n1: { br: "b1", type: "in", partner: "", note: "", by: "x", byName: "x", at: 1000, lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10, unit: 100000, cost: 100000 }] } } });
const vao = async (page, ck, o = {}) => { const p = await page({ cookie: ck, ...o }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!PA.hoa&&permReady&&loaded&&BM.length>0"), 9000, "app")); return p; };
const ton = (s) => s.all("products")["AO-01"].stock, anh = async (p, n) => { if (process.env.SHOT) await p.run(async (q) => { document.querySelector("#toast").style.display = "none"; document.querySelector(q)?.scrollIntoView({ block: "center" }); await T.sl(150); }, /^(tang|bot|tra)/.test(n) ? '#sh [data-f="tang"]' : "#zz"), await p.shot(`${process.env.SHOT}/${n}.png`); };
const don = (s, t = "out") => s.list("moves").find((m) => m.type === t), chu = (p, q = "#sh") => p.run((q) => T.n(document.querySelector(q)), q);

for (const vp of ["phone", "pc"]) tc(`CTB-01${vp === "pc" ? "b" : "a"}`, "CR-085", "Cao", `Chủ shop chuyển hàng khi kho tổng thiếu: có cảnh báo, bấm Vẫn chuyển thì kho âm (${vp})`, { ...O, vp, given: "Kho tổng 20", steps: "Chủ shop chuyển 25 cái sang Quận 1; quay lại; làm lại rồi Vẫn chuyển; hai bên xác nhận", expect: "Quay lại thì chưa lưu; Vẫn chuyển thì kho −5, chi nhánh nhận đủ 25" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own, { vp }); await p.run(() => T.br({ type: "in", cells: { "Đen|S": 25 }, dry: true }));
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.until(() => T.q("#ov2.on #sh2 [data-y]"), 3000, "bước kiểm tra"); }); const t = await chu(p, "#sh2"); has(t, /Vượt tồn kho tổng.*sẽ âm/, "cảnh báo"); has(t, /Vẫn chuyển/, "nút"); await anh(p, "chuyen-" + vp);
  await p.run(() => T.sel("#sh2 [data-n]")); eq([ton(s)["Đen__S"], s.list("transfers").length], [20, 0], "chưa lưu");
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.sel("#sh2 [data-y]"); await T.until(() => T.q("#kpxd"), 5000, "phiếu chuyển"); }); eq(ton(s)["Đen__S"], -5, "kho tổng"); await p.run(() => T.xfAll());
  eq([ton(s)["Đen__S"], s.list("bmoves").find((m) => m.id !== "n1").lines[0].qty], [-5, 25], "sau khi hai bên xác nhận");
});
tc("CTB-02", "CR-085", "Cao", "Nhân viên chuyển quá tồn kho tổng vẫn bị chặn", { ...O, given: "Kho tổng 20", steps: "Nhân viên bán hàng chuyển 25 cái", expect: "Báo vượt tồn, nhờ Chủ shop; không lưu" }, async ({ s, page }) => {
  const { nv } = await shop(s, SALES, SEED()), p = await vao(page, nv), r = await p.run(() => T.br({ type: "in", cells: { "Đen|S": 25 } }));
  has(r.toasts.join("|"), /vượt tồn kho tổng.*nhờ Chủ shop/i, "thông báo"); eq([ton(s)["Đen__S"], s.list("transfers").length], [20, 0], "không lưu");
});
for (const vp of ["phone", "pc"]) tc(`CTB-03${vp === "pc" ? "b" : "a"}`, "CR-085", "Cao", `Tặng 1 trong 3 áo: không tính tiền cái tặng, vẫn trừ đủ kho; sửa đơn giữ nguyên (${vp})`, { ...O, vp, given: "Áo 200.000", steps: "Bán Chị Hoà 3 áo S, điền Tặng 1; quay lại bổ sung rồi tiếp; lưu; mở phiếu; sửa, lưu không đổi", expect: "Khách phải trả 400.000, kho trừ 3, phiếu ghi (tặng 1)" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own, { vp }); await p.run(async () => { await T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 3 } }); await T.until(() => T.q('#sh [data-f="tang"]'), 4000, "ô Tặng"); T.set('#sh [data-f="tang"]', 1); await T.sl(100); });
  const t = await chu(p); has(t, /Tiền hàng\s*600\.000.*Hàng tặng \(1 cái\)\s*[−-]200\.000.*Khách phải trả\s*400\.000/, "tổng"); eq(await p.run(() => T.q('#sh [data-f="line"]').value), "400.000", "thành tiền"); await anh(p, "tang-" + vp);
  await p.run(async () => { await T.sel("#sh [data-pback]"); await T.sl(300); await T.sel("#psave"); await T.until(() => T.q('#sh [data-f="tang"]')?.value === "1", 4000, "số tặng còn giữ"); });
  const r = await p.run(() => T.slipSave()); has(r.rc, /3 \(tặng 1\)/, "biên lai"); const m = don(s), g = (x) => x.lines.map((l) => [l.qty, l.tang, l.unit0, Math.round(l.unit)]);
  eq([g(m), ton(s)["Đen__S"], await p.ev("amt(MV.find(m=>m.type==='out'))"), await p.ev("balance('hoa')")], [[[3, 1, 200000, 133333]], 17, 400000, 400000], "phiếu, kho, tiền, nợ");
  await p.run(async () => { await T.sl(500); document.querySelectorAll("#ov2").forEach((e) => e.classList.remove("on")); __ev("close();viewOrder(MV.find(m=>m.type==='out').id)"); await T.sl(400); }); const v = await chu(p); has(v, /\(tặng 1\)/, "phiếu in"); has(v, /Khách phải trả\s*400\.000/, "tổng phiếu in"); await anh(p, "phieu-" + vp);
  await p.run(async () => { __ev("editOrder(MV.find(m=>m.type==='out').id)"); await T.until(() => T.q('#sh [data-f="tang"]')?.value === "1", 4000, "ô Tặng khi sửa"); await T.slipSave(); }); eq([g(don(s)), ton(s)["Đen__S"]], [g(m), 17], "sau khi sửa");
});
tc("CTB-04", "CR-085", "Cao", "Khách lẻ trả thiếu phần lẻ: bấm Bớt thì thành giảm giá, lưu được; tặng hết phiếu thì không phải trả", { ...O, given: "Áo 200.000", steps: "Khách lẻ mua 3 áo trả 595.000, bấm Bớt 5.000; phiếu sau tặng cả 1 áo", expect: "Giảm giá 5.000, tiền thu 595.000; phiếu tặng 0 đ" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(async () => { await T.slipFill({ type: "out", cells: { "Đen|S": 3 } }); T.set("#ct-paid", 595000); await T.until(() => T.q("#sh [data-kpbot]"), 3000, "nút Bớt"); }); await anh(p, "bot"); has(await chu(p), /Bớt 5\.000 đ/, "nút"); yes(await p.run(() => T.q("#sh [data-ok]").disabled), "chưa bớt thì chưa lưu được");
  await p.run(async () => { await T.sel("#sh [data-kpbot]"); await T.slipSave(); }); const m = don(s); eq([m.disc, m.paidNow, s.list("payments").reduce((a, y) => a + y.amount, 0)], [5000, 595000, 595000], "phiếu và tiền thu");
  await p.run(async () => { await T.sl(500); await T.slipFill({ type: "out", cells: { "Đen|M": 1 } }); T.set('#sh [data-f="tang"]', 1); await T.sl(100); await T.slipSave(); }); const n = s.list("moves").find((x) => x.type === "out" && x.lines[0].size === "M"); eq([n.lines[0].unit, n.lines[0].tang, n.paidNow, ton(s)["Đen__M"]], [0, 1, 0, 19], "phiếu tặng");
});
tc("CTB-05", "CR-085", "Cao", "Chi nhánh: hàng tặng và bớt phần lẻ như cửa hàng chính", { ...O, given: "Quận 1 có 10 áo", steps: "Khách lẻ lấy 4 áo giá 150.000, tặng 1, trả 445.000, bấm Bớt 5.000, Xác nhận", expect: "Giảm giá 5.000, thu 445.000, tồn chi nhánh 6" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(async () => { await T.br({ type: "out", cells: { "Đen|S": 4 }, price: 150000, paid: 445000, dry: true }); await T.sel("#sh [data-kptang]"); await T.until(() => T.q("#kpqtov [data-tg]"), 3000, "hộp Hàng tặng"); }); await anh(p, "cn-tang");
  await p.run(async () => { T.set("#kpqtov [data-tg]", 1); await T.sel("#kpqtov [data-xong]"); await T.sl(150); }); has(await chu(p), /Tặng 1 cái, trừ 150\.000 đ/, "tóm tắt");
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.sel("#sh2 [data-kpbot]"); await T.until(() => /Giảm giá/.test(T.n(document.querySelector("#sh2"))), 3000, "đã bớt"); }); await anh(p, "cn-bot"); has(await chu(p, "#sh2"), /4 \(tặng 1\)/, "dòng hàng");
  await p.run(async () => { await T.sel("#sh2 [data-y]"); await T.until(() => __ev("!BS"), 6000, "lưu"); await T.sl(200); }); const m = s.list("bmoves").find((x) => x.type === "out");
  eq([m.disc, m.paidNow, m.lines[0].tang, m.lines[0].unit0, await p.ev("Math.round(bAmt(BM.find(m=>m.type==='out')))"), await p.ev("brStock('b1')['AO-01']['Đen__S']")], [5000, 445000, 1, 150000, 445000, 6], "phiếu");
});
tc("CTB-06", "CR-085", "Cao", "Khách trả lại cái được tặng: nhắc, điền Tặng thì không hoàn tiền, hàng về kho", { ...O, given: "Chị Hoà mua 3 áo, 1 cái tặng", steps: "Trả lại 1 áo, điền Tặng 1", expect: "Có câu nhắc; nợ giữ 400.000; kho cộng 1" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(async () => { await T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 3 } }); T.set('#sh [data-f="tang"]', 1); await T.sl(100); await T.slipSave(); await T.sl(500); await T.slipFill({ type: "ret", partner: "hoa", cells: { "Đen|S": 1 } }); await T.sl(200); });
  has(await chu(p), /Lần bán gần nhất có tặng AO-01/, "câu nhắc"); await anh(p, "tra"); await p.run(async () => { T.set('#sh [data-f="tang"]', 1); await T.sl(100); await T.slipSave(); });
  const r = don(s, "ret"); eq([r.lines[0].unit, r.lines[0].tang, await p.ev("balance('hoa')"), ton(s)["Đen__S"]], [0, 1, 400000, 18], "phiếu trả, nợ, kho");
});
tc("CTB-07", "CR-085", "Cao", "Nhân viên không có quyền sửa giá: không có ô Tặng, không có nút Bớt", { ...O, given: "Nhân viên bán hàng, tắt Sửa giá bán", steps: "Soạn phiếu khách lẻ trả thiếu 5.000", expect: "Không thấy Tặng, Bớt; phải trả đủ" }, async ({ s, page }) => {
  const { nv } = await shop(s, { ...SALES, s_price: false }, SEED()), p = await vao(page, nv); await p.run(async () => { await T.slipFill({ type: "out", cells: { "Đen|S": 3 } }); T.set("#ct-paid", 595000); await T.sl(200); });
  eq(await p.run(() => [!!T.q('#sh [data-f="tang"]'), !!T.q("#sh [data-kpbot]"), !!T.q("#sh [data-kle]"), T.q("#sh [data-ok]").disabled]), [false, false, true, true], "ô Tặng, nút Bớt, câu báo, khóa lưu");
});
