// Mục 72, 73, 74 của khách (CR-093): ô SL tổng tự cộng size, giá 1 cái trên phiếu chi nhánh, tồn theo màu của cửa hàng chính, màn nơi gia công gọn
import { tc, eq, has, yes, nz, base, stock as st } from "./tc.mjs";
import { S0 } from "./d-sanxuat.mjs";
import { LK } from "./z-nvlgiao.mjs";

const br = (stk) => ({ branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } }, bmoves: { x: { br: "b1", type: "xin", lines: Object.entries(stk).map(([k, qty]) => ({ code: "AO-01", color: k.split("__")[0], size: k.split("__")[1], qty, unit: 0, cost: 1 })), at: 5, hist: [] } } });
const KHO = { "Đen__S": 10, "Đen__M": 12, "Trắng__": 30 }, phone = { width: 360, height: 800, deviceScaleFactor: 1, mobile: true };
// Trạng thái một dòng màu: [ô size khóa?, ô tổng khóa?, chữ hiện ở ô tổng, giá trị ô tổng, ô tổng nhìn thấy, nút − + của ô tổng khóa?]
const dong = (p, c) => p.run(async (c) => { await T.sl(120); const tr = T.qa(":is(#plines,#bsl) tbody tr").find((r) => T.n(r.children[0]).includes(c)), I = [...tr.querySelectorAll("input")], t = I.find((i) => "tz" in i.dataset); return [I.filter((i) => i !== t).every((i) => i.disabled), t.disabled, t.placeholder, t.value, T.vis(t), [...t.parentElement.querySelectorAll("button")].every((b) => b.disabled)]; }, c);
const go = (p, c, z, v) => p.run((c, z, v) => { const i = T.qa(":is(#plines,#bsl) input").find((i) => (i.dataset.c === c && i.dataset.s === z) || i.dataset.k === c + "__" + z); T.set(i, v); }, c, z, v);
const LUAT = async (p) => {
  eq(await dong(p, "Đen"), [false, true, "", "", true, true], "Đen chưa gõ"); await go(p, "Đen", "S", 3); await go(p, "Đen", "M", 2); eq(await dong(p, "Đen"), [false, true, "5", "", true, true], "Đen gõ size: tổng tự cộng");
  await p.run(() => { const t = T.qa(":is(#plines,#bsl) input[data-tz]")[0]; t.parentElement.querySelectorAll("button")[1].click(); }); eq((await dong(p, "Đen")).slice(2, 4), ["5", ""], "bấm + ở ô khóa không đổi gì");
  eq(await dong(p, "Trắng"), [false, false, "", "", true, false], "Trắng chưa gõ"); await go(p, "Trắng", "", 4); eq(await dong(p, "Trắng"), [true, false, "", "4", true, false], "Trắng gõ tổng: size khóa");
  await go(p, "Trắng", "", ""); await go(p, "Trắng", "M", 6); eq(await dong(p, "Trắng"), [false, true, "6", "", true, true], "đổi sang gõ size"); await go(p, "Trắng", "M", ""); await go(p, "Trắng", "", 4);
  yes(await p.run(() => document.documentElement.scrollWidth <= innerWidth), "không tràn ngang");
};
tc("TSZ-01", "CR-093 mục 73", "Cao", "Bán ở cửa hàng chính: gõ size thì ô tổng tự cộng và khóa, gõ tổng thì khóa size; tồn trừ đúng một lần", { vp: "phone", given: "Đen S 10, M 12; Trắng SL tổng 30", steps: "Đen S 3, M 2; Trắng gõ tổng 4; lưu", expect: "Ô tổng Đen hiện 5; phiếu 9 cái; Đen S 7, M 10; Trắng 26", seed: base(KHO) }, async ({ s, p }) => {
  await p.vp(phone); await p.run(async () => { await T.home(); await T.sel('#v-kho [data-ht="out"]'); await T.pickCode("#pq", "AO-01"); await T.sl(250); }); await LUAT(p); if (process.env.SHOT) { await p.run(() => T.q("#plines").scrollIntoView()); await p.shot(`${process.env.SHOT}/ban-chinh.png`); }
  await p.run(async () => { await T.sel("#psave"); await T.slipMoney({ unit: 200000 }); await T.slipSave(); });
  eq(s.list("moves")[0].lines.map((l) => [l.color, l.size, l.qty]), [["Đen", "S", 3], ["Đen", "M", 2], ["Trắng", "", 4]], "dòng phiếu"); eq(nz(st(s)), { "Đen__S": 7, "Đen__M": 10, "Trắng__": 26 }, "tồn");
});
tc("TSZ-02", "CR-093 mục 73", "Cao", "Bán ở chi nhánh: như cửa hàng chính; hộp Kiểm tra và dòng Mã này có giá 1 cái", { vp: "phone", given: "Q1: Đen S 10, M 12; Trắng SL tổng 30", steps: "Đen S 3, M 2; Trắng gõ tổng 4; giá 200.000; kiểm tra; lưu", expect: "Mã này: 9 cái × 200.000 = 1.800.000 đ; bảng có cột Giá 1 cái; tồn trừ đúng một lần", seed: { ...base({}), ...br(KHO) } }, async ({ s, p }) => {
  await p.vp(phone); await p.run((o) => T.br(o), { type: "out", cells: {}, dry: true }); await LUAT(p); await p.run(() => T.set('#sh [data-bsp="AO-01"]', 200000)); has(await p.run(() => T.text("#bsl [data-bsct]")), /^Mã này: 9 cái × 200\.000 = 1\.800\.000 đ$/, "dòng Mã này");
  if (process.env.SHOT) { await p.run(() => T.q("#bsl").scrollIntoView()); await p.shot(`${process.env.SHOT}/ban-cn.png`); }
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.until(() => T.q("#sh2 .inv-tb"), 4000, "kiểm tra"); }); eq(await p.run(() => [T.qa("#sh2 .inv-tb th").map(T.n), [...T.q("#sh2 .inv-tb tbody tr").children].map(T.n)]), [["Mã", "Màu · size", "SL", "Giá 1 cái", "Thành tiền"], ["AO-01", "Đen · S", "3", "200.000", "600.000 đ"]], "bảng kiểm tra");
  yes(await p.run(() => { const w = T.q("#sh2 .wrapx"); return w.scrollWidth <= w.clientWidth + 1; }), "bảng vừa màn 360"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/kiemtra-cn.png`);
  await p.run(async () => { await T.sel("#sh2 [data-y]"); await T.sl(700); }); eq(s.list("bmoves").find((x) => x.type === "out").lines.map((l) => [l.color, l.size, l.qty, l.unit]), [["Đen", "S", 3, 200000], ["Đen", "M", 2, 200000], ["Trắng", "", 4, 200000]], "phiếu"); eq(await p.ev("brStock('b1')['AO-01']").then(nz), { "Đen__S": 7, "Đen__M": 10, "Trắng__": 26 }, "tồn");
});
tc("TSZ-03", "CR-093 mục 73", "Cao", "Chi nhánh bán hai màu hai giá: dòng Mã này ghi từng giá", { given: "Q1 Đen S 10, Trắng S 10", steps: "Đen 2 giá 200.000, Trắng 1 giá riêng 250.000", expect: "2 cái × 200.000 + 1 cái × 250.000 = 650.000 đ", seed: { ...base({}), ...br({ "Đen__S": 10, "Trắng__S": 10 }) } }, async ({ p }) => {
  await p.run((o) => T.br(o), { type: "out", cells: { "Đen|S": 2, "Trắng|S": 1 }, price: 200000, dry: true }); await p.run(async () => { __ev("BS.prc={'AO-01|Trắng':250000};bsTot()"); await T.sl(100); });
  has(await p.run(() => T.text("#bsl [data-bsct]")), /2 cái × 200\.000 \+ 1 cái × 250\.000 = 650\.000 đ/, "từng giá");
});
tc("TSZ-04", "CR-093 mục 74", "Cao", "Thẻ mã ở chi nhánh hiện số từng màu của cửa hàng chính", { vp: "phone", given: "Cửa hàng chính Đen 22, Trắng 30; Q1 Đen 3", steps: "Mở chi nhánh Q1; bấm vào mã", expect: "Thẻ có Chi nhánh: Đen 3 và Cửa hàng chính: Đen 22 · Trắng 30; bên trong có bảng màu, size", seed: { ...base(KHO), ...br({ "Đen__S": 3 }) } }, async ({ p }) => {
  await p.run(async () => { await T.until(() => __ev("!!BRS['b1']&&BM.length>0"), 6000, "chi nhánh"); __ev("brView('b1')"); await T.until(() => T.q("#brtv .cnc"), 4000, "thẻ"); });
  eq(await p.run(() => [...T.q("#brtv .cnc").children].map(T.n)), ["Chi nhánh: Đen 3", "Cửa hàng chính: Đen 22 · Trắng 30"], "thẻ"); if (process.env.SHOT) { await p.run(() => T.q("#brtv .tag").scrollIntoView()); await p.shot(`${process.env.SHOT}/the-cn.png`); }
  await p.run(async () => { T.q("#brtv [data-brcode]").click(); await T.sl(300); }); has(await p.run(() => T.text("#bcall")), /Kho chính phẩm: 52.*Đen\s*10\s*12.*Trắng/, "bảng màu, size");
});
const L = (code, color, qty, to) => ({ code, color, qty, to }), mp = (stage, from, lines, gio) => ({ op: "in", stage, from, lines, at: Date.now() - gio * 36e5, by: "demo-owner", byName: "Demo" });
for (const vp of ["phone", "pc"]) tc("TSZ-05" + (vp === "pc" ? "b" : "a"), "CR-093 mục 72", "Cao", "Bấm vào Nhà may chỉ còn tên các nhà, chữ đậm rõ; Trang chủ không lặp hàng cắt ở dòng Nhà may (" + vp + ")", { env: { KAMY_GD: "moi" }, gd: 1, vp, ms: 60000, seed: (() => { const b = S0({ settings: { stages: LK } }); return { ...b, mprod: { a: mp("cat", "", [L("AO-01", "Đen", 40, "CUT")], 5), g: mp("may", "", [L("AO-01", "Đen", 25, "m1")], 9) } }; })(), given: "Kho cắt 40 cái, Xưởng May cầm 25", steps: "Xem Trang chủ; bấm Nhà may", expect: "Dòng Nhà may: 1 phiếu, 25 cái, số đỏ 1; màn chỉ có hai nhà, không có mục chờ giao đến" }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("permReady&&loaded&&MP.length>=2&&Object.keys(MU).length>5") && window.kpLo, 9000, "dữ liệu")); await p.run(() => T.sl(400));
  const d = await p.run(() => { const r = [...document.querySelectorAll('#gdds [data-r="may"],#gdluoi [data-k="may"]')].find((x) => T.vis(x)); const t = T.n(r); r.click(); return t; }); yes(/1/.test(d) && !/chờ giao/.test(d), "Trang chủ: " + d);
  await p.run(() => T.until(() => T.q("#loview"), 4000, "màn")); const r = await p.run(() => { const B = T.qa("#loview .lonha button"); return [T.text("#loview"), B.map(T.n), B.map((b) => { const c = getComputedStyle(b.querySelector("span")); return [parseFloat(c.fontSize) >= 18, +c.fontWeight >= 700, +c.opacity]; }), !!T.q("#loview [data-loi]")]; });
  yes(!/chờ giao đến/i.test(r[0]), "không còn mục chờ giao đến"); eq(r.slice(1), [["Xưởng Mayđang cầm 25 cái", "Xưởng May 2chưa cầm hàng"], [[true, true, 1], [true, true, 1]], false], "tên các nhà"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/nha-may-${vp}.png`);
});
