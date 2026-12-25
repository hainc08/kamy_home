// CR-050 xóa để thử, CR-051 tồn đầu kỳ từ Excel và ở chi nhánh, CR-052 ô giá chung màn bán
import crypto from "node:crypto";
import { tc, eq, has, yes, base, move, stock as st } from "./tc.mjs";
import { ON, SALES, shop } from "./c-quyen.mjs";
import { SEED } from "./z-rieng.mjs";

const O = { ...ON, raw: true }, SEC = "khoa-thu-1", BR = { branches: { b1: { name: "Q1", at: 1 } } };
const vp = (width) => ({ width, height: 844, deviceScaleFactor: 1, mobile: true });
const app = (p, x = "true") => p.run((x) => T.until(() => __ev(`loaded&&!!P['AO-01']&&(${x})`), 9000, "app"), x);
const ghi = async (s, own) => { const salt = crypto.randomBytes(16), iter = 1000; const r = await s.post("/api/set", { c: "secure", id: "owner", data: { salt: salt.toString("base64"), iter, hash: crypto.pbkdf2Sync(SEC, salt, iter, 32, "sha256").toString("base64"), at: 1 } }, own); eq(r.status, 200, "đặt mật khẩu bảo mật"); };
const xoa = (p, nut, keys) => p.run(async (nut, keys, SEC) => {
  __ev("openSettings()"); await T.until(() => T.vis(document.querySelector(nut)), 6000, "nút xóa"); document.querySelector(nut).click(); await T.until(() => document.querySelector("#kpxt"), 4000, "hộp xóa");
  for (const k of keys) document.querySelector(k === "*" ? "#kpxt [data-xall]" : `#kpxt [data-xk="${k}"]`).click();
  document.querySelector("#kpxpw").value = SEC; document.querySelector("#kpxt [data-xok]").click();
  await T.until(() => !document.querySelector("#kpxt") || document.querySelector("#kpxt [data-xe]").textContent, 12000, "xóa xong"); const e = document.querySelector("#kpxt [data-xe]")?.textContent || ""; await T.sl(700); return e;
}, nut, keys, SEC);
const SO = "(()=>{RCOST=null;const x=vtData();return {ton:Object.values(P['AO-01'].stock).reduce((a,b)=>a+(+b||0),0),cn:brSum(brStock('b1')['AO-01']),no:Object.keys(PA).reduce((a,id)=>a+brBal('b1',id),0),mv:MV.length,tq:x.tq,rev:brRepData(['b1'],0,Infinity).rev}})()";

tc("XT-01", "CR-050", "Cao", "Xóa tồn kho: chọn một nơi thì chỉ nơi đó về 0; chọn tất cả thì mọi nơi về 0; doanh thu, công nợ, quỹ không đổi", { ...O, given: "Cửa hàng chính và Q1 đều có hàng, có nợ", steps: "Xóa tồn ở cửa hàng chính; rồi xóa tất cả", expect: "Lần đầu chỉ cửa hàng chính về 0, lần hai Q1 về 0; doanh thu, nợ, quỹ giữ nguyên" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()); await ghi(s, own); const p = await page({ cookie: own }); await app(p, "BM.length>0"); const a = await p.ev(SO); yes(a.ton > 0 && a.cn > 0 && a.no > 0, "có số để xóa " + JSON.stringify(a));
  eq(await xoa(p, "#kpxt1", ["kho"]), "", "lần 1"); const b = await p.ev(SO); eq([b.ton, b.cn, b.no, b.rev, b.tq], [0, a.cn, a.no, a.rev, a.tq], "xóa cửa hàng chính");
  eq(await xoa(p, "#kpxt1", ["*"]), "", "lần 2"); const c = await p.ev(SO); eq([c.ton, c.cn, c.no, c.rev, c.tq], [0, 0, a.no, a.rev, a.tq], "xóa tất cả");
});
tc("XT-02", "CR-050", "Cao", "Xóa dữ liệu báo cáo: doanh thu, công nợ, quỹ về 0, số tồn giữ nguyên", { ...O, given: "Như trên", steps: "Bấm Xóa dữ liệu báo cáo", expect: "Doanh thu, nợ, quỹ 0; tồn từng nơi như cũ" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()); await ghi(s, own); const p = await page({ cookie: own }); await app(p, "BM.length>0"); const a = await p.ev(SO);
  eq(await xoa(p, "#kpxt2", []), "", "xóa"); const b = await p.ev(SO); eq([b.ton, b.cn, b.no, b.rev, b.tq], [a.ton, a.cn, 0, 0, 0], "sau khi xóa");
});

const excel = (p, aoa) => p.run(async (aoa) => { window.kpXl.show(aoa); await T.until(() => document.querySelector("#kpxl"), 3000, "xem trước"); return { red: [...document.querySelectorAll("#kpxl tr.e")].map((r) => T.n(r)), dup: document.querySelectorAll("#kpxl tr.d").length, nut: T.n(document.querySelector("#kpxl [data-xy]")), w: document.documentElement.scrollWidth }; }, aoa);
const luu = (p) => p.run(async () => { document.querySelector("#kpxl [data-xy]").click(); const a = await T.asks(2, 700); await T.sl(900); return a.join("|"); });
tc("XL-01", "CR-051", "Cao", "Nhập tồn từ Excel ở cửa hàng chính: dòng sai báo đỏ, không nhập; dòng đúng vào tồn", { given: "AO-01 màu Đen, Trắng", steps: "Đưa bảng 4 dòng: 2 đúng, 1 trùng, 1 sai mã", expect: "1 dòng đỏ; lưu xong Đen S 12, Trắng M 3; chưa bấm lưu thì chưa ghi gì", seed: base({}) }, async ({ s, p }) => {
  await p.vp(vp(390)); await app(p); await p.run(async () => { __ev("otView()"); await T.until(() => T.q('#otw [data-kpxl="file"]'), 4000, "nút Nhập từ Excel"); });
  yes(await p.run(() => !!T.q('#otw [data-kpxl="mau"]')), "nút tải file mẫu");
  const x = await excel(p, [["Mã hàng", "Màu", "Size", "Số lượng"], ["ao-01", "đen", "S", 10], ["AO-01", "Trắng", "M", 3], ["AO-01", "Đen", "S", 2], ["SAI-9", "Đen", "S", 5]]);
  eq([x.red.length, x.dup, x.nut, x.w], [1, 1, "Nhập 3 dòng đúng", 390], "xem trước"); has(x.red[0], "Không có mã SAI-9", "lý do"); eq(s.list("moves").length, 0, "chưa lưu");
  await luu(p); eq([+st(s)["Đen__S"], +st(s)["Trắng__M"]], [12, 3], "tồn");
});
tc("XL-02", "CR-051", "Cao", "Nhân viên chi nhánh có quyền thì có khu nhập tồn đầu kỳ riêng: chỉ chi nhánh mình, không thấy giá vốn", { ...O, given: "Nhân viên Q1 được bật Nhập tồn đầu kỳ của chi nhánh, không xem giá vốn", steps: "Màn chi nhánh → Nhập tồn đầu kỳ → nhập từ Excel → Lưu", expect: "Chỉ có tab chi nhánh, chỉ Q1; tồn Q1 tăng đúng; không có chữ giá trị; người không có quyền không có nút" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { ...SALES, f_edit: true }, SEED()); await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own);
  const p = await page({ cookie: nv }); await app(p, "permReady&&BM.length>0"); const a = await p.ev("brSum(brStock('b1')['AO-01'])");
  const t = await p.run(async () => { await (T.until(() => T.q("#brw [data-cnot]"), 6000, "nút Nhập tồn đầu kỳ")); T.q("#brw [data-cnot]").click(); await T.until(() => T.q("#otw"), 5000, "màn tồn đầu kỳ"); return T.text("#otw"); });
  yes(!/Q2|Nguyên vật liệu|giá trị|đ\/cái/i.test(t), "lộ nơi khác hoặc giá: " + t.slice(0, 400));
  await excel(p, [["AO-01", "Đen", "S", 7]]); const h = await luu(p); yes(!/giá trị/i.test(h), "hộp hỏi có giá trị: " + h); eq(await p.ev("brSum(brStock('b1')['AO-01'])"), a + 7, "tồn Q1");
  yes(!/giá trị/i.test(await p.run(() => T.text("#otw"))), "lịch sử có giá trị");
  await s.post("/api/update", { c: "staff", id: uid, data: { rights: { ...s.all("staff")[uid].rights, f_edit: false } } }, own); const q = await page({ cookie: nv }); await app(q, "permReady&&BM.length>0"); await q.run(() => T.sl(1200)); eq(await q.run(() => !!T.q("#brw [data-cnot]")), false, "hết quyền còn nút");
});

const mo = (p, partner) => p.run(async (partner) => { await T.home(); await T.sel('#v-kho [data-ht="out"]'); if (partner) { await T.sel("#ppart"); await T.sel(`#sh2 [data-pick="${partner}"]`); } await T.pickCode("#pq", "AO-01"); await T.sl(250); return T.q("#plines [data-kpgc]").value; }, partner);
const tiep = (p) => p.run(async () => { await T.sel("#psave"); await T.until(() => T.q('#sh [data-f="unit"]'), 4000, "màn tính tiền"); return T.qa('#sh [data-f="unit"]').map((i) => i.value); });
const S2 = (o = {}) => base({ "Đen__S": 50, "Trắng__S": 50 }, { price: 200000, ...o });
tc("GC-01", "CR-052", "Cao", "Ô giá chung cạnh mã: tự hiện giá lẻ, sửa một lần thì mọi dòng ở bước sau theo giá đó", { given: "Giá lẻ 200.000", steps: "Bán, chọn mã, điền Đen S 2, Trắng S 1; đổi giá chung 185.000; Tiếp tục; sửa Trắng 170.000; Quay lại; Tiếp tục", expect: "Ô hiện 200.000; bước sau hai dòng 185.000; quay lại rồi đi tiếp vẫn giữ Trắng 170.000", seed: S2() }, async ({ s, p }) => {
  await p.vp(vp(390)); await app(p); eq(await mo(p), "200.000", "tự hiện");
  await p.run(async () => { T.set(T.cell("#plines", "Đen", "S"), 2); T.set(T.cell("#plines", "Trắng", "S"), 1); T.set("#plines [data-kpgc]", 185000); await T.sl(100); });
  eq(await tiep(p), ["185.000", "185.000"], "bước sau"); eq(await p.run(() => T.qa('#sh [data-f="qty"]').map((i) => i.value)), ["2", "1"], "ô giá không thành dòng hàng");
  await p.run(async () => { T.set(T.qa('#sh [data-f="unit"]')[1], 170000); await T.sl(200); await T.sel("#sh [data-pback]"); await T.sl(400); }); has(await p.run(() => T.text("#plines .kpgcs")), /Đen 185\.000.*Trắng 170\.000/, "ghi giá từng màu"); eq(await tiep(p), ["185.000", "170.000"], "giữ giá màu");
  await p.run(async () => { await T.sel("#sh [data-pback]"); await T.sl(400); T.set("#plines [data-kpgc]", 160000); }); eq(await tiep(p), ["160.000", "160.000"], "gõ lại giá chung");
  await p.run(async () => { await T.slipMoney({ paid: 480000 }); await T.slipSave(); }); eq(s.list("moves")[0].lines.map((l) => l.unit), [160000, 160000], "phiếu lưu");
  eq(await mo(p), "200.000", "phiếu sau không dính giá cũ");
});
tc("GC-02", "CR-052", "Cao", "Khách đã mua thì hiện giá lần trước; đổi khách thì giá đổi theo; mã chưa có giá thì lấy lần bán gần nhất", { given: "Khách Một từng mua 180.000; B9 chưa có giá, đã bán 90.000", steps: "Chọn khách rồi chọn mã", expect: "180.000; khách lẻ 200.000; B9 90.000", seed: (() => { const d = S2(); d.products.B9 = { ...d.products["AO-01"], code: "B9", price: 0 }; d.moves = { a: move("out", [["Đen", "S", 1, 180000]], { partner: "k1" }), b: { ...move("out", [["Đen", "S", 1, 90000]], { partner: "k2" }) } }; d.moves.b.lines = d.moves.b.lines.map((l) => ({ ...l, code: "B9" })); return d; })() }, async ({ p }) => {
  await app(p, "MV.length===2"); eq(await mo(p, "k1"), "180.000", "khách Một"); eq(await p.run(async () => { __ev("PP='';partSel();renderPhieu()"); await T.sl(200); return T.q("#plines [data-kpgc]").value; }), "200.000", "khách lẻ");
  eq(await p.run(async () => { await T.pickCode("#pq", "B9"); await T.sl(200); return T.q('#plines [data-kpgc="B9"]').value; }), "90.000", "mã chưa có giá");
  eq(await p.run(async () => { __ev("setType('in')"); await T.sl(200); return T.qa("#plines [data-kpgc]").length; }), 0, "phiếu nhập không có ô giá bán");
});
tc("GC-03", "CR-052", "Cao", "Phiếu bán chi nhánh: ô giá chung cạnh mã, giá riêng từng màu lưu đúng, mở sửa vẫn đúng", { given: "Q1 có Đen, Trắng", steps: "Giá chung 210.000, riêng Trắng 190.000, bán mỗi màu 1; mở sửa phiếu", expect: "Phiếu lưu Đen 210.000, Trắng 190.000; tổng 400.000; mở sửa còn đủ hai giá", seed: { ...S2(), ...BR, bmoves: { x: { br: "b1", type: "xin", lines: ["Đen", "Trắng"].map((color) => ({ code: "AO-01", color, size: "S", qty: 9, unit: 0, cost: 1 })), at: 5, hist: [] } } } }, async ({ s, p }) => {
  await p.vp(vp(390)); await app(p, "BM.length>0"); await p.run(() => T.br({ type: "out", cells: { "Đen|S": 1, "Trắng|S": 1 }, dry: true }));
  eq(await p.run(async () => { const i = T.q('#sh [data-bsp="AO-01"]'), v = i.value, a = i.getBoundingClientRect(), t = document.querySelector("#bsl table.mx").getBoundingClientRect(); T.set(i, 210000); document.querySelector("#bsl .kpgm").open = true; T.set('#bsl [data-bspc="AO-01|Trắng"]', 190000); await T.sl(100); return [v, a.bottom <= t.top, T.text("#bstot")]; }).then((x) => [x[0], x[1], /400\.000/.test(x[2])]), ["200.000", true, true], "màn soạn");
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.sl(600); }); const m = s.list("bmoves").find((x) => x.type === "out"), g = () => Object.fromEntries(m.lines.map((l) => [l.color, l.unit])); eq(g(), { "Đen": 210000, "Trắng": 190000 }, "phiếu lưu");
  eq(await p.run(async (id) => { __ev(`brDoc('${id}')`); await T.sl(200); await T.sel("#sh [data-bded]"); await T.until(() => T.q("#bsl [data-bsp]"), 4000, "phiếu sửa"); await T.sl(200); return JSON.parse(__ev("JSON.stringify(Object.fromEntries(bsLines().map(l=>[l.color,l.unit])))")); }, m.id), { "Đen": 210000, "Trắng": 190000 }, "mở sửa");
});
tc("GC-04", "CR-052", "Vừa", "Không có quyền sửa giá bán thì ô giá chung chỉ xem", { ...O, given: "Nhân viên bán hàng, tắt Sửa giá bán", steps: "Mở phiếu bán", expect: "Ô hiện giá, không gõ được" }, async ({ s, page }) => {
  const { nv } = await shop(s, { ...SALES, s_price: false }, S2()); const p = await page({ cookie: nv }); await app(p, "permReady"); eq(await mo(p), "200.000", "giá"); eq(await p.run(() => T.q("#plines [data-kpgc]").readOnly), true, "khóa");
});
tc("GC-05", "CR-052", "Cao", "Bảng bán trên điện thoại: tên màu bên trái, size thành cột, nút + − trên ô nhập, không vuốt ngang", { given: "Mã 3 size, màn 390", steps: "Mở phiếu bán", expect: "Các ô cùng một hàng ngang, + trên −, − trên ô nhập; không tràn", seed: base({ "Đen__S": 9, "Đen__M": 9, "Đen__L": 9 }, { colors: ["Đen", "Trắng"], sizes: ["S", "M", "L"] }) }, async ({ p }) => {
  await p.vp(vp(390)); await app(p); await mo(p);
  eq(await p.run(() => { const t = document.querySelector("#plines table.mx"), r = t.querySelector("tbody tr"), B = (e) => e.getBoundingClientRect(), I = [...r.querySelectorAll("input")].filter((i) => T.vis(i)), s = I[0].closest(".stp"), [m, , c] = s.children; return [new Set(I.map((i) => Math.round(B(i).top))).size, B(c).top < B(m).top && B(m).top < B(I[0]).top, B(r.children[0]).right <= B(I[0]).left + 1, B(t.querySelector("thead th:nth-child(2)")).height > 0, document.documentElement.scrollWidth]; }), [1, true, true, true, 390], "bố cục");
});
