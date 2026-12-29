// CR-018: đối chiếu thừa, thiếu lúc hoàn thiện nhập kho; chọn nơi chịu; danh sách ở phần công nợ
import { tc, eq, has, yes, stock as st } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";
import { S0 } from "./d-sanxuat.mjs";

const T0 = Date.now() - 86400000;
const mp = (n, op, stage, from, lines, o = {}) => ({ op, stage, from, lines: lines.map(([qty, to, x = {}]) => ({ code: "AO-01", color: "Đen", qty, to, ...x })), by: "demo-owner", byName: "Demo", at: T0 + n * 1000, ...o });
// Giá thành: vải và NVL 60.000, in 5.000, may 15.000, giặt 4.000 (ví dụ của CR)
const SEED = (may = 100, o = {}) => S0({
  mats: { V: { code: "V", name: "Vải và NVL", unit: "cái", buyUnit: "cái", per: 1, price: 60000, stock: 500, norm: 0, createdAt: 1 } },
  bom: { "AO-01": { mats: [{ mat: "V", qty: 1 }], wage: { theu: 5000, may: 15000, giat: 4000 }, other: 0, lock: true } },
  mprod: { a: mp(1, "in", "cat", "", [[100, "CUT"]]), b: mp(2, "in", "theu", "CUT", [[100, "t1"]]), c: mp(3, "move", "theu", "t1", [[100, "m1", { wage: 5000 }]], { wage: 500000 }),
    d: mp(4, "move", "may", "m1", [[may, "g1", { wage: 15000 }]], { wage: may * 15000 }), e: mp(5, "move", "giat", "g1", [[may, "h1", { wage: 4000 }]], { wage: may * 4000 }) }, ...o });
const ready = (p, n = 5) => p.run((n) => T.until(() => __ev(`!!P['AO-01']&&!!BOM['AO-01']&&!!MU.h1&&MP.length>=${n}`), 8000, "dữ liệu"), n);
const nhap = (p, sizes) => p.run(async (o) => { T.prod(o).catch(() => {}); await T.until(() => T.q("#sh [data-mxskip]") || T.q("#kpdc"), 12000, "bảng đối chiếu"); if (T.q("#sh [data-mxskip]")) { await T.sel("#sh [data-mxskip]"); await T.until(() => T.q("#kpdc"), 6000, "bảng đối chiếu"); } await T.sl(300); return T.text("#sh"); }, { tab: "ht", op: "out", src: "h1", sizes });
const dien = (p, o) => p.run(async (o) => { for (const [k, v] of Object.entries(o)) { const i = T.qa("#kpdc [data-dq]").find((x) => x.dataset.dq === k); if (!i) throw new Error("không có ô " + k + ": " + T.qa("#kpdc [data-dq]").map((x) => x.dataset.dq).join(" ")); T.set(i, v); } await T.sl(150); return T.text("#kpdc"); }, o);
const luu = (p) => p.run(async () => { await T.sel("#sh [data-dcsave]"); await T.sl(900); return T.toasts.map((x) => x.s).join("|"); });
const so = (p) => p.ev("(()=>({no:['t1','m1','g1','h1'].map(u=>Math.round(mOwe(u))),giu:['t1','m1','g1','h1'].map(u=>mSum(MH[u])),cho:dmgPool()['AO-01|Đen']||0}))()");
const pens = (s) => s.list("mpay").map((y) => [y.unit, y.amount]).sort();

tc("DC-01", "CR-018 nghiệm thu 1, 5, 9", "Cao", "Ví dụ của CR: thiếu 5, nhà may mất 3, giặt hỏng 2", { given: "Cắt 100, in, may, giặt đủ 100; giá thành 60.000 + 5.000 + 15.000 + 4.000", steps: "Hoàn thiện nhập kho 95, thiếu 5; bảng tự mở; chọn may 3 giặt 1 rồi Lưu; sửa giặt 2 rồi Lưu", expect: "Lần đầu báo còn 1 cái; sau đó nhà may trừ 240.000, giặt 168.000, kho +95, chờ thanh lý +2; không tràn ngang ở điện thoại 360", seed: SEED() }, async ({ s, p }) => {
  await p.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true }); await ready(p); const a = await so(p);
  const t = await nhap(p, { "Đen|S": 95, "Đen|LOSS": 5 }); has(t, /Đã cắt 100 · đã nhập kho 95/, "tóm tắt"); has(t, /nhận 100 · trả 100/, "từng nơi"); eq(st(s)["Đen__S"], 95, "kho đã nhập trước khi đối chiếu");
  await dien(p, { "0|m1|mat": 3, "0|g1|hong": 1 }); has(await luu(p), /còn 1 cái chưa chọn/, "câu báo"); eq(pens(s), [], "chưa ghi gì");
  has(await dien(p, { "0|g1|hong": 2 }), /408\.000/, "tổng trừ"); yes((await p.run(() => { const x = T.q("#kpdc"); return Math.max(document.documentElement.scrollWidth - innerWidth, x.scrollWidth - x.clientWidth); })) <= 0, "bảng tràn ngang");
  await luu(p); const b = await so(p);
  eq([pens(s), b.no.map((x, i) => x - a.no[i]), b.cho, b.giu], [[["g1", 168000], ["m1", 240000]], [0, -240000, -168000, 0], 2, [0, 0, 0, 0]], "khoản đền, công nợ, chờ thanh lý, đang giữ");
  const L = await p.run(async () => { __ev("debtAll()"); await T.sl(200); await T.sel("#sh [data-kpdcs]"); await T.sl(200); const x = T.q("#kpdcl"); return [T.text("#kpdcl"), T.qa("#kpdcl .kpdcl").length, x.scrollWidth - x.clientWidth]; });
  has(L[0], /408\.000/, "tổng danh sách"); eq([L[1], L[2] <= 0], [2, true], "số dòng, không tràn");
  has(await p.run(async () => { __ev("debtUnit('m1')"); await T.sl(200); return T.text("#sh"); }), /Thừa, thiếu, đền \(1\)[\s\S]*Mất 3/, "sổ nhà may");
});
tc("DC-02", "CR-018 nghiệm thu 2", "Cao", "Đã trừ đền ở công đoạn may, hoàn thiện nhập đủ: không hỏi, không trừ lần nữa", { given: "Nhà may trả 95, báo thiếu 5 và đã bị trừ đền", steps: "Hoàn thiện nhập kho đủ 95", expect: "Không mở bảng, vẫn một khoản đền", seed: (() => { const d = SEED(95); d.mprod.d.lines.push({ code: "AO-01", color: "Đen", qty: 5, to: "LOSS" }); d.mpay = { y: { unit: "m1", amount: 325000, method: "pen", kind: "pen", prod: "d", lines: [{ code: "AO-01", qty: 5, per: 65000, cols: ["Đen 5"] }], at: T0 + 4500, by: "demo-owner" } }; return d; })() }, async ({ s, p }) => {
  await ready(p); await p.run((o) => T.prod(o), { tab: "ht", op: "out", src: "h1", sizes: { "Đen|S": 95 } }); await p.run(() => T.sl(800)); eq([await p.ev("!!document.querySelector('#kpdc')"), pens(s), st(s)["Đen__S"]], [false, [["m1", 325000]], 95], "bảng, khoản đền, kho");
});
tc("DC-03", "CR-018 nghiệm thu 3, 7", "Cao", "Thừa 3, bù cho nhà may còn giữ 10; xóa phiếu nhập kho thì mọi số về như trước", { given: "Nhà may trả 90/100, 10 cái chưa rõ", steps: "Hoàn thiện đếm 93, bù thừa 3 cho nhà may; sau đó xóa phiếu nhập kho", expect: "Nhà may còn giữ 7 và thêm công 45.000, hoàn thiện 0, kho 93; xóa xong giữ lại 10 và 90, công nợ như trước", seed: SEED(90) }, async ({ s, p }) => {
  await ready(p); const a = await so(p); eq(a.giu, [0, 10, 0, 90], "trước"); await nhap(p, { "Đen|S": 93, "Đen|EXTRA": 3 }); has(await dien(p, { "0|m1|": 3 }), /Số đang giữ 10 → 7[\s\S]*45\.000/, "gợi ý"); await luu(p); const b = await so(p);
  eq([b.giu, b.no[1] - a.no[1], st(s)["Đen__S"]], [[0, 7, 0, 0], 45000, 93], "đang giữ, công thêm, kho");
  const id = s.list("mprod").find((d) => d.op === "done").id; await p.run(async (id) => { __ev("close()"); await T.openProd(id); await T.click(/^Xóa/); await T.asks(2); await T.sl(900); }, id);
  eq([await so(p), s.list("mprod").length, s.list("recons").length, +st(s)["Đen__S"] || 0], [a, 5, 0, 0], "như trước");
});
tc("DC-04", "CR-018 nghiệm thu 4", "Cao", "Nhà may đã đền 5, tìm thấy 2: hoàn đúng tiền của 2 cái", { given: "Nhà may trả 95, thiếu 5 đã trừ đền 65.000 một cái", steps: "Hoàn thiện đếm được 97, bù 2 cho nhà may, không tính công", expect: "Hoàn 130.000; nhà may và hoàn thiện giữ 0", seed: (() => { const d = SEED(95); d.mprod.d.lines.push({ code: "AO-01", color: "Đen", qty: 5, to: "LOSS" }); d.mpay = { y: { unit: "m1", amount: 325000, method: "pen", kind: "pen", prod: "d", lines: [{ code: "AO-01", qty: 5, per: 65000, cols: ["Đen 5"] }], at: T0 + 4500, by: "demo-owner" } }; return d; })() }, async ({ s, p }) => {
  await ready(p); const a = await so(p); await nhap(p, { "Đen|S": 97, "Đen|EXTRA": 2 }); has(await dien(p, { "0|m1|": 2, "0|m1|w": 0 }), /Hoàn tiền đền 130\.000/, "gợi ý"); await luu(p); const b = await so(p); eq([b.no[1] - a.no[1], b.giu, st(s)["Đen__S"]], [130000, [0, 0, 0, 0], 97], "hoàn, đang giữ, kho");
});
tc("DC-05", "CR-018 nghiệm thu 6, 8; G1", "Cao", "Để sau thì vào Chưa xác định, xử lý sau ra cùng kết quả; người không có quyền trả công bị server chặn", { ...ON, raw: true, given: "Thiếu 5 lúc nhập kho", steps: "Bấm Để sau; Thủ kho không có quyền trả công gọi thẳng server; Chủ mở từ danh sách, chọn nhà may 5, Lưu; sửa sang shop chịu", expect: "Kho đã +95, có một khoản Chưa xác định; server trả 403; sau đó nhà may trừ 400.000; sửa thì hỏi mật mã" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), k = await mkAcc(s.base, own, { user: "kho1", name: "Kho", role: "stock" }), p = await page({ cookie: own }); await ready(p);
  await nhap(p, { "Đen|S": 95, "Đen|LOSS": 5 }); await p.run(async () => { await T.click(/^Để sau/); await T.sl(500); if (T.ov2()) T.q("#sh2 [data-n]")?.click(); }); eq([st(s)["Đen__S"], await p.ev("kpDc.count()"), pens(s)], [95, 1, []], "kho, đang chờ, chưa trừ");
  const id = s.list("mprod").find((d) => d.op === "done").id, body = (sh) => ({ id, rows: [{ kind: "thieu", code: "AO-01", color: "Đen", shares: sh }] });
  eq((await s.post("/api/doichieu", body([{ to: "m1", qty: 5, t: "mat", amount: 1 }]), k.cookie)).status, 403, "thủ kho"); eq((await s.post("/api/set", { c: "recons", id, data: { rows: [] } }, k.cookie)).status, 403, "ghi thẳng");
  await p.run(async () => { __ev("close()"); __ev("kpDc.list('wait')"); await T.sl(200); await T.sel("#kpdcl .kpdcl"); await T.until(() => T.q("#kpdc"), 5000, "bảng"); }); await dien(p, { "0|m1|mat": 5 }); await luu(p); eq([pens(s), await p.ev("kpDc.count()")], [[["m1", 400000]], 0], "sau đối chiếu");
  eq((await s.raw("/api/doichieu", body([{ to: "shop", qty: 5, t: "mat" }]), own)).status, 428, "đổi nơi chịu cần mật mã"); eq((await s.post("/api/delete", { c: "mpay", id: s.list("mpay")[0].id }, own)).status, 409, "không xóa thẳng khoản đền");
});

// ---------- hàng sửa (CR-082) ----------
const WAGE = SEED(); WAGE.bom["AO-01"].wage.ht = 2000; WAGE.products["AO-01"].mrates = { ht: 2000 };
const guiSua = async (p, o = { "0|m1|sua": 3, "0|g1|hong": 2 }) => { await ready(p); await nhap(p, { "Đen|S": 95, "Đen|LOSS": 5 }); const t = await dien(p, o); await luu(p); await p.run(async () => { await T.until(() => T.ov2(), 5000, "hộp hỏi NVL hỏng"); T.q("#sh2 [data-n]").click(); await T.sl(300); __ev("sheetDirty=false;close()"); await T.sl(350); }); return t; };
const moSua = (p, u = "m1") => p.run(async (u) => { __ev(`sheetDirty=false;close();mUnitView('${u}')`); await T.until(() => T.q("#sh [data-kpsua]"), 5000, "khung hàng sửa"); const t = T.text(T.q("#sh .kpsu") ? "#sh .kpsu" : "#sh tr.sosua"); T.q("#sh [data-kpsua]").click(); await T.until(() => T.q("#kpsua"), 5000, "bảng hàng sửa"); await T.sl(150); const x = T.q("#kpsua"); return [t, T.text("#kpsua"), x.scrollWidth - x.clientWidth]; }, u);
for (const [n, g] of [["a", {}], ["b", { env: { KAMY_GD: "moi" }, gd: 1 }]]) {
  tc("DC-06" + n, "CR-082", "Cao", "Hàng sửa: gửi về nhà may, sửa xong vào thẳng kho, công hoàn thiện theo giá lô" + (n === "b" ? " (giao diện mới)" : ""), { ...g, given: "Thiếu 5 lúc nhập kho, công hoàn thiện 2.000", steps: "Ở bảng đối chiếu điền Sửa 3 cho Xưởng May, Hỏng 2 cho giặt; mở Xưởng May, bấm dòng hàng sửa, nhập kho 2 cái; xóa phiếu nhập đó", expect: "Nhà may giữ 3, công nợ không đổi; sửa xong kho +2, hoàn thiện thêm 4.000, nhà may không thêm công; xóa phiếu thì về như trước", seed: WAGE, ms: 90000 }, async ({ s, p }) => {
    await p.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true }); await ready(p); const a = await so(p);
    has(await guiSua(p), /Gửi 3 cái về sửa/, "gợi ý"); const b = await so(p);
    eq([b.giu, b.no[1] - a.no[1], b.no[2] - a.no[2], b.cho, st(s)["Đen__S"]], [[0, 3, 0, 0], 0, -168000, 2, 95], "sau khi gửi sửa: đang giữ, nợ may, nợ giặt, chờ thanh lý, kho");
    const [khung, bang, tran] = await moSua(p); has(khung, /Hàng sửa[\s\S]*3/, "khung"); has(bang, /2\.000 đ/, "giá công của lô"); yes(tran <= 0, "bảng tràn ngang " + tran);
    await p.run(async () => { const i = T.qa("#kpsua [data-sz]").find((x) => x.dataset.sz === "M"); T.set(i, 2); await T.sel("#kpsua [data-suok]"); await T.sl(1500); });
    const c = await so(p); eq([c.giu, c.no[1] - b.no[1], c.no[3] - b.no[3], +st(s)["Đen__M"], st(s)["Đen__S"]], [[0, 1, 0, 0], 0, 4000, 2, 95], "sửa xong: đang giữ, nợ may, nợ hoàn thiện, kho M, kho S");
    const id = s.list("mprod").find((d) => d.op === "done" && d.sx).id;
    await p.run(async (id) => { __ev("sheetDirty=false;close()"); await T.openProd(id); await T.click(/^Xóa/); await T.asks(2); await T.sl(1000); }, id);
    const d = await so(p); eq([d.giu, d.no, +st(s)["Đen__M"] || 0], [b.giu, b.no, 0], "xóa phiếu nhập hàng sửa");
  });
}
tc("DC-07", "CR-082", "Cao", "Hàng sửa bị hỏng: không trừ tiền thì công nợ giữ nguyên; trừ tiền thì vào công nợ; bỏ được", { given: "Xưởng May đang giữ 3 cái hàng sửa", steps: "Hỏng không trừ tiền 1; Hỏng trừ tiền 2 với 160.000; bỏ lần sau", expect: "Lần đầu nợ giữ nguyên, còn 2; lần sau trừ 160.000, còn 0; bỏ thì như trước", seed: WAGE, ms: 90000 }, async ({ s, p }) => {
  await guiSua(p); const a = await so(p);
  const hong = async (k, q, t) => { await moSua(p); await p.run(async (o) => { await T.sel(`#kpsua [data-suh="${o.k}"]`); T.set(T.q("#kpsua [data-hq]"), o.q); if (o.t) T.set(T.q("#kpsua [data-ha]"), o.t); await T.sel("#kpsua [data-suhok]"); await T.sl(1000); }, { k, q, t }); };
  await hong("0", 1); const b = await so(p); eq([b.giu[1], b.no[1] - a.no[1]], [2, 0], "không trừ tiền");
  await hong("1", 1, 80000); const c = await so(p); eq([c.giu[1], c.no[1] - a.no[1]], [1, -80000], "trừ tiền");
  await moSua(p); await p.run(async () => { await T.sel("#kpsua [data-subo]"); await T.asks(2); await T.sl(1200); }); const d = await so(p); eq([d.giu[1], d.no[1] - a.no[1]], [2, 0], "bỏ báo hỏng");
});
tc("DC-08", "CR-082", "Cao", "Phiếu trả hàng thường không lấy hàng sửa; đã báo hỏng thì không xóa được phiếu gốc", { given: "Xưởng May giữ 3 hàng sửa, không còn hàng khác", steps: "Mở phiếu nhà may trả hàng; ghi hỏng 1; xóa phiếu nhập kho gốc", expect: "Phiếu trả không có mã nào; xóa bị chặn, kho không đổi", seed: WAGE, ms: 90000 }, async ({ s, p }) => {
  await guiSua(p); eq(await p.ev("(PRD.src='m1',Object.values(kpMH('m1')['AO-01']||{}).reduce((a,v)=>a+v,0))"), 0, "số giao được");
  await moSua(p); await p.run(async () => { await T.sel('#kpsua [data-suh="0"]'); T.set(T.q("#kpsua [data-hq]"), 1); await T.sel("#kpsua [data-suhok]"); await T.sl(1000); });
  const id = s.list("mprod").find((d) => d.op === "done").id, k = JSON.stringify(st(s));
  const t = await p.run(async (id) => { __ev("sheetDirty=false;close()"); await T.openProd(id); await T.click(/^Xóa/); await T.asks(2); await T.sl(900); return T.toasts.map((x) => x.s).join("|"); }, id);
  has(t, /đã nhập kho hoặc đã báo hỏng/, "câu báo"); eq([JSON.stringify(st(s)), s.list("mprod").some((d) => d.id === id)], [k, true], "kho, phiếu gốc");
});
tc("DC-09", "CR-082", "Cao", "Giá vốn, vốn thực tế khi gửi sửa, sửa xong", { given: "Thiếu 5, gửi sửa 5", steps: "So giá vốn từng cái và giá trị hàng dở dang qua từng bước", expect: "Gửi sửa không ghi lỗ; 5 cái sửa xong có giá vốn bằng 95 cái đã nhập", seed: WAGE, ms: 90000 }, async ({ s, p }) => {
  await guiSua(p, { "0|m1|sua": 5 }); const lo = () => p.ev("(()=>{const r=rcBuild();return Math.round(Object.values(r.lost||{}).reduce((a,v)=>a+(+v||0),0))})()"); eq(await lo(), 0, "gửi sửa không phải lỗ");
  await moSua(p); await p.run(async () => { T.set(T.qa("#kpsua [data-sz]")[0], 5); await T.sel("#kpsua [data-suok]"); await T.sl(1500); });
const v = await p.ev(`(()=>{const r=rcBuild();return ${JSON.stringify(s.list("mprod").filter((d) => d.op === "done").sort((a, b) => a.at - b.at).map((d) => d.moveId))}.map(i=>Math.round(Object.values(r.imp[i])[0]))})()`); eq([await lo(), v[0], v[1]], [0, v[0], v[0]], "sửa xong không lỗ, giá vốn hai lần nhập bằng nhau"); yes(v[0] > 0, "giá vốn " + v);
});
