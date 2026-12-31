// Giao sang hoàn thiện chia thêm màu (CR-090)
import { tc, eq, has, yes, prod } from "./tc.mjs";
import { S0 } from "./d-sanxuat.mjs";

const D = (o = {}) => S0({ products: { "AO-01": prod("AO-01", { colors: ["Đậm", "Vừa", "Nhạt", "Rêu"] }) }, mprod: { i: { op: "ot", ot: "z", stage: "giat", from: "", lines: [{ code: "AO-01", color: "Đậm", qty: 300, to: "g1", ov: 30000000 }], by: "demo-owner", byName: "Demo", at: Date.now() - 7200000 } }, ...o });
const mo = (p, dst = "h1") => p.run(async (dst) => { await T.until(() => __ev("permReady&&loaded&&!!MH.g1"), 8000, "dữ liệu"); __ev("mReset();0"); show("phieu"); setType("prod"); await T.sl(80); await T.sel('#prodw [data-mt="giat"]'); await T.sel('#prodw [data-mop="out"]'); await T.sel('#prodw [data-msrc="g1"]'); await T.sel(`#prodw [data-mdst="${dst}"]`); await T.sl(150); }, dst);
const o = (k) => `#mlines input[data-k="AO-01|Đậm|${k}"]`;

for (const vp of ["pc", "phone"]) tc("MT-01" + (vp === "pc" ? "a" : "b"), "CR-090", "Cao", "Giặt trả hoàn thiện: một màu chia ra ba màu, số đang cầm, tiền công, giá vốn đúng (" + vp + ")", { vp, ms: 90000, seed: D(), given: "Giặt A cầm 300 Đậm, giá trị 100.000 một cái", steps: "Chọn hoàn thiện; bấm Thêm màu khác, chọn Vừa, Nhạt; điền 100, 120, 80; giá giặt 2.000; xác nhận; hoàn thiện nhập kho 120 Vừa", expect: "Danh sách màu ẩn cho tới khi bấm; Giặt A còn 0; hoàn thiện 100 Đậm, 120 Vừa, 80 Nhạt; công 600.000; giá vốn Vừa 102.000" }, async ({ s, p }) => {
  await mo(p);
  eq(await p.run(() => [T.qa("#mlines [data-kpmo]").length, T.qa("#mlines [data-kpmc]").length]), [1, 0], "lúc đầu chỉ có nút");
  await p.run(async () => { T.q("#mlines [data-kpmo]").click(); await T.sl(80); });
  eq(await p.run(() => T.qa("#mlines [data-kpmc]").map((x) => x.textContent)), ["Vừa", "Nhạt", "Rêu"], "các màu khác của mã");
  await p.run(async () => { for (const x of ["Vừa", "Nhạt", "Rêu", "Rêu"]) { T.qa("#mlines [data-kpmc]").find((b) => b.textContent === x).click(); await T.sl(60); } T.q("#mlines [data-kpmo]").click(); await T.sl(60); });
  await p.run(async (a, b, c) => { T.set(a, "100"); T.set(b, "120"); T.set(c, "70"); await T.sl(80); }, o("h1"), o("h1|Vừa"), o("h1|Nhạt"));
  has(await p.run(() => T.text("#mlines [data-kpmr]")), /Còn 10 cái/, "số còn lại"); await p.run(async (c) => { T.set(c, "80"); await T.sl(80); }, o("h1|Nhạt")); has(await p.run(() => T.text("#mlines [data-kpmr]")), /Đã chia hết/, "đủ số");
  eq(await p.run(() => document.documentElement.scrollWidth <= innerWidth), true, "không tràn ngang"); if (process.env.SHOT) { await p.run(async () => { T.q("#mlines [data-kpmo]").click(); await T.sl(80); T.q("#mlines .card").scrollIntoView({ block: "start" }); scrollBy(0, -140); await T.sl(200); }); await p.shot(`${process.env.SHOT}/mt-${vp}.png`); }
  await p.run(async () => { await T.sel("#msave"); await T.until(() => T.q("#sh [data-mok]"), 4000, "hộp xác nhận"); }); has(await p.run(() => T.text("#sh")), /Vừa \(từ Đậm\)/, "hộp xác nhận ghi màu gốc"); eq(await p.run(() => /không khớp/.test(T.text("#sh"))), false, "không báo lệch");
  await p.run(async () => { for (const i of T.qa("#sh [data-wage]")) T.set(i, "2000"); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(600); });
  eq(await p.ev("[MH.g1['AO-01'],MH.h1['AO-01'],mOwe('g1')]"), [{ "Đậm": 0 }, { "Đậm": 100, "Vừa": 120, "Nhạt": 80 }, 600000], "đang cầm, nợ công");
  const d = s.list("mprod").find((x) => x.op === "move"); eq(d.lines.map((l) => [l.color, l.qty, l.c0 || ""]), [["Đậm", 100, ""], ["Vừa", 120, "Đậm"], ["Nhạt", 80, "Đậm"]], "phiếu");
  await p.run(async (id) => { await T.openProd(id); }, d.id); has(await p.run(() => T.text("#sh")), /Nhạt \(từ Đậm\)/, "phiếu đã lưu");
  await p.run((x) => T.prod(x), { tab: "ht", op: "out", src: "h1", cells: { "Vừa|S": 120 }, rate: null }); eq(s.all("products")["AO-01"].stock["Vừa__S"], 120, "tồn kho"); const v = s.list("mprod").find((x) => x.op === "done"); eq(await p.ev(`Math.round(rcBuild().imp['${v.moveId}']['AO-01|Vừa'])`), 102000, "giá vốn đi theo màu gốc");
});
tc("MT-02", "CR-090", "Cao", "Chỉ hiện khi giao sang hoàn thiện; bỏ chọn màu thì bỏ số; chia quá số thì cảnh báo; xóa rồi khôi phục phiếu đúng số", { ms: 90000, seed: D({ settings: { stages: { list: [], order: ["cat", "theu", "may", "giat", "ht"], off: [], links: ["giat|may"] } } }), given: "Giặt A cầm 300 Đậm", steps: "Giao nhà may; giao hoàn thiện, chọn Vừa điền 310; bỏ chọn; chọn lại điền 300; lưu; xóa; khôi phục", expect: "Giao may không có nút; 310 báo vượt 10; bỏ chọn thì hết số; khôi phục lại 300 Vừa" }, async ({ s, p }) => {
  await mo(p, "h1"); await p.run(async (c) => { T.q("#mlines [data-kpmo]").click(); await T.sl(60); const v = () => T.qa("#mlines [data-kpmc]").find((b) => b.textContent === "Vừa"); v().click(); await T.sl(60); T.set(c, "310"); await T.sl(80); }, o("h1|Vừa"));
  has(await p.run(() => T.text("#mlines [data-kpmr]")), /Vượt 10/, "vượt"); eq(await p.run((c) => T.q(c).classList.contains("over"), o("h1|Vừa")), true, "chữ đỏ");
  await p.run(async () => { T.qa("#mlines [data-kpmc]").find((b) => b.textContent === "Vừa").click(); await T.sl(60); }); eq(await p.ev("Object.keys(PRD.q).length"), 0, "bỏ chọn thì bỏ số");
  await p.run(async (c) => { T.qa("#mlines [data-kpmc]").find((b) => b.textContent === "Vừa").click(); await T.sl(60); T.set(c, "300"); await T.sel("#msave"); await T.until(() => T.q("#sh [data-mok]"), 4000, "hộp xác nhận"); for (const i of T.qa("#sh [data-wage]")) T.set(i, "2000"); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(600); }, o("h1|Vừa"));
  const cam = () => p.ev("[MH.g1?.['AO-01']?.['Đậm']||0,MH.h1?.['AO-01']?.['Vừa']||0]"); eq(await cam(), [0, 300], "sau khi lưu"); const id = s.list("mprod").find((x) => x.op === "move").id;
  await p.run(async (id) => { await T.openProd(id); await T.click(/^Xóa/); await T.asks(2); await T.sl(700); }, id); eq(await cam(), [300, 0], "sau khi xóa"); await p.run(() => T.restore("xoa")); await p.run(() => T.sl(900)); eq(await cam(), [0, 300], "sau khi khôi phục");
});
