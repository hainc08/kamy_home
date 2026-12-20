// Chuyển hàng hai bên xác nhận (CR-004, docs/spec/04 mục 4.1): hai máy, đăng nhập thật, bấm nút như người dùng
import { tc, eq, has, yes, nz, stock as st, base, move } from "./tc.mjs";
import { shop, ON, SALES } from "./c-quyen.mjs";
import { mkAcc } from "../helpers.mjs";

const O = { ...ON, raw: true, ms: 90000 }, D = "Đen__S", Dy = 86400000;
const bs = async (p, b = "b1") => nz(await p.ev(`brStock('${b}')['AO-01']||{}`));
const data = (o = {}) => ({ ...base({ [D]: 20 }), ...o });
// Cửa hàng có Admin, nhân viên Q1 (nv), chi nhánh Q1, Q2. Trả trang của từng người.
async function two({ s, page }, d = data(), rights = SALES) {
  const { own, nv, uid } = await shop(s, rights, d);
  for (const [id, b] of [["b1", { name: "Cửa hàng Q1", staff: [uid], at: 1 }], ["b2", { name: "Cửa hàng Q2", staff: [], at: 2 }]]) await s.post("/api/set", { c: "branches", id, data: b }, own);
  const p = await page({ cookie: own }), q = await page({ cookie: nv });
  for (const x of [p, q]) await x.run(() => T.until(() => __ev("!!BRS.b1&&!!P['AO-01']")));
  return { own, nv, uid, p, q };
}
const tao = async (s, p, o = {}) => { const r = await p.run((o) => T.br(o), { type: "in", cells: { "Đen|S": 10 }, ...o }); const t = s.list("transfers").sort((a, b) => b.at - a.at)[0]; if (!t) throw new Error("không có phiếu: " + JSON.stringify(r)); return t.id; };
const mo = (p, id) => p.run((id) => T.xfOpen(id), id);
const lam = async (p, id, a) => { await mo(p, id); await p.run((a) => T.xf(a), a); };
const nhan = async (p, id, n) => { await mo(p, id); await p.run((n) => { T.set('#kpxd [data-rq="0"]', n); }, n); await p.run(() => T.xf("accept")); };
const t = (s, id) => s.all("transfers")[id];

tc("CH-01", "CR-004, US-CNH-01", "Cao", "Chuyển hàng: kho trừ ngay, chi nhánh chưa cộng, phiếu chờ duyệt", { ...O, given: "Kho tổng 20 cái", steps: "Chuyển 10 cái sang Q1", expect: "Kho 10, Q1 0, phiếu hiện “Chờ chi nhánh duyệt”" }, async (c) => {
  const { p, q } = await two(c), id = await tao(c.s, p); has(await p.run(() => T.text("#kpxd")), /Chờ chi nhánh duyệt/, "trạng thái"); eq([st(c.s)[D], (await bs(p))[D] || 0, (await bs(q))[D] || 0, t(c.s, id).st], [10, 0, 0, "wait_br"], "kho, Q1");
});
tc("CH-02", "CR-004", "Cao", "Chi nhánh sửa số nhận, kho tổng xác nhận thì tồn mới theo số thật", { ...O, given: "Đã gửi 10 cái", steps: "Nhân viên Q1 sửa thành 8, xác nhận; cửa hàng chính xác nhận hoàn tất", expect: "Cửa hàng chính thấy Gửi 10 · Nhận 8 tô màu; xong: kho 12, Q1 8" }, async (c) => {
  const { p, q } = await two(c), id = await tao(c.s, p); await nhan(q, id, 8); eq(st(c.s)[D], 10, "kho trước khi xác nhận"); await p.run((id) => T.until(() => document.querySelector("#kpxd")?.dataset.st === "wait_main" || kpXf.open(id) && document.querySelector("#kpxd")?.dataset.st === "wait_main", 4000, "máy chủ cập nhật"), id);
  const d = await p.run(() => ({ t: T.text("#kpxd"), n: document.querySelectorAll("#kpxd .kpxdiff").length })); has(d.t, /Gửi 10 · Nhận 8/, "tổng"); eq(d.n, 1, "dòng tô màu"); await p.run(() => T.xf("confirm")); eq([st(c.s)[D], (await bs(p))[D]], [12, 8], "kho, Q1"); await q.run(() => T.until(() => (__ev("brStock('b1')['AO-01']||{}")["Đen__S"] || 0) === 8, 4000, "máy Q1"));
});
tc("CH-03", "CR-004", "Cao", "Chi nhánh hủy, kho tổng đồng ý thì hàng về kho", { ...O, given: "Đã gửi 10 cái, phí 30.000", steps: "Q1 bấm Hủy phiếu (mật mã, lý do); cửa hàng chính Đồng ý hủy", expect: "Kho 20, Q1 0, không có khoản phí; phiếu ghi lý do" }, async (c) => {
  const { p, q } = await two(c), id = await tao(c.s, p, { fee: 30000 }); await lam(q, id, "cancel"); eq([t(c.s, id).st, st(c.s)[D]], ["x_br", 10], "chờ kho tổng"); await mo(p, id); has(await p.run(() => T.text("#kpxd")), /Chi nhánh xin hủy: Nhập sai số lượng/, "lý do"); await p.run(() => T.xf("agree")); eq([st(c.s)[D], (await bs(p))[D] || 0, c.s.list("capital").length, t(c.s, id).st], [20, 0, 0, "cancel"], "sau hủy");
});
tc("CH-04", "CR-004", "Cao", "Không đồng ý hủy: phiếu về bước trước", { ...O, given: "Đã gửi 10 cái", steps: "Cửa hàng chính xin hủy; Q1 bấm Không đồng ý hủy; Q1 xác nhận nhận đủ", expect: "Phiếu về Chờ chi nhánh duyệt, làm tiếp được" }, async (c) => {
  const { p, q } = await two(c), id = await tao(c.s, p); await lam(p, id, "cancel"); eq(t(c.s, id).st, "x_main", "xin hủy"); await lam(q, id, "refuse"); eq([t(c.s, id).st, st(c.s)[D]], ["wait_br", 10], "về bước trước"); await q.run(() => T.xf("accept")); await lam(p, id, "confirm"); eq([st(c.s)[D], (await bs(p))[D]], [10, 10], "hoàn tất");
});
tc("CH-05", "CR-004", "Cao", "Hủy phiếu đã hoàn tất có phí", { ...O, given: "Phiếu 10 cái nhận 8, phí 30.000, đã xong", steps: "Cửa hàng chính hủy; Q1 đồng ý", expect: "Trước hủy có 1 khoản phí; sau: kho 20, Q1 0, mất khoản phí" }, async (c) => {
  const { p, q } = await two(c), id = await tao(c.s, p, { fee: 30000 }); await nhan(q, id, 8); await lam(p, id, "confirm"); eq(c.s.list("capital").map((x) => [x.amount, x.cat, x.paid]), [[30000, "Chuyển hàng chi nhánh", true]], "khoản phí"); await lam(p, id, "cancel"); eq((await bs(p))[D], 8, "chưa đồng ý thì chưa đổi"); await lam(q, id, "agree"); eq([st(c.s)[D], (await bs(p))[D] || 0, c.s.list("capital").length], [20, 0, 0], "sau hủy"); await p.run(() => T.until(() => __ev("!CAPS.length"), 4000, "khoản chi biến mất trên máy"));
});
const has10 = (o) => data({ bmoves: { x0: { br: "b1", type: "in", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10, unit: 0, cost: 100000 }], at: Date.now() - 900000 } }, ...o });
tc("CH-06", "CR-004", "Cao", "Chi nhánh trả hàng tốt: kho xác nhận một lần", { ...O, given: "Q1 có 10, kho 20", steps: "Q1 trả 3 cái hàng tốt; cửa hàng chính bấm Đã nhận hàng", expect: "Q1 còn 7 ngay, kho vẫn 20; xác nhận xong kho 23" }, async (c) => {
  const { p, q } = await two(c, has10()), id = await tao(c.s, q, { type: "back", cells: { "Đen|S": 3 }, dest: "good" }); eq([(await bs(q))[D], st(c.s)[D], t(c.s, id).st], [7, 20, "wait_main"], "chờ kho"); await lam(p, id, "confirm"); eq([(await bs(q))[D], st(c.s)[D]], [7, 23], "xong");
});
tc("CH-07", "CR-004", "Cao", "Hai máy cùng bấm xác nhận: chỉ tính một lần", { ...O, given: "Phiếu chờ kho tổng", steps: "Hai máy của chủ cùng bấm Xác nhận hoàn tất", expect: "Một máy báo vừa được xử lý ở máy khác; Q1 cộng một lần", okErr: /409/ }, async (c) => {
  const { p, q, own } = await two(c), id = await tao(c.s, p); await lam(q, id, "accept"); const p2 = await c.page({ cookie: own }); for (const x of [p, p2]) await mo(x, id);
  await Promise.all([p, p2].map((x) => x.run(async () => { T.q('#kpxd [data-xa="confirm"]').click(); await T.sl(900); }))); eq([(await bs(p))[D], st(c.s)[D]], [10, 10], "Q1, kho"); const L = (await Promise.all([p, p2].map((x) => x.run(() => T.toasts.map((y) => y.s).join("|"))))).join("|"); has(L, /Đã hoàn tất phiếu/, "máy thắng"); has(L, /vừa được xử lý ở máy khác/, "máy thua");
});
tc("CH-08", "CR-004", "Cao", "Lập từ màn Xuất hàng và từ phiếu sắp hàng: đều chờ duyệt", { ...O, given: "Kho 20 cái, có phiếu sắp hàng 4 cái cho Q1", steps: "Màn Xuất hàng chọn Chuyển hàng đi chi nhánh 5 cái; mở phiếu sắp hàng bấm chuyển", expect: "Hai phiếu chờ duyệt, kho còn 11, phiếu sắp hàng xong" }, async (c) => {
  const { p } = await two(c, data({ picks: { k1: { type: "br", br: "b1", status: "open", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 4 }], at: Date.now(), by: "x" } } }));
  await p.run(async () => { await T.home(); await T.sel('#v-kho [data-ht="out"]'); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), 5); T.set("#preason", "branch"); await T.until(() => T.q("#bsw"), 4000, "form chuyển"); await T.sel('#sh [data-bsbr="b1"]'); await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.until(() => T.q("#kpxd"), 4000, "phiếu chuyển"); });
  eq([st(c.s)[D], c.s.list("transfers").map((x) => x.st)], [15, ["wait_br"]], "từ màn Xuất hàng");
  await p.run(async () => { __ev("close()"); await __ev("brNew('in','b1',{lines:[{code:'AO-01',color:'Đen',size:'S',qty:4}]})"); __ev("BS.pick='k1'"); await T.sl(150); await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.sl(600); });
  eq([st(c.s)[D], c.s.list("transfers").length, c.s.all("picks").k1.status], [11, 2, "done"], "từ phiếu sắp hàng");
});
const bar = (p, id) => p.run((id) => { const b = T.q("#" + id); return b ? T.n(b) : ""; }, id);
const cho = (p, id, re, ms = 2500) => p.run((id, re, ms) => T.until(() => { const b = T.q("#" + id); return b && new RegExp(re).test(T.n(b)); }, ms, "thanh báo " + re), id, re, ms);
tc("CH-09", "CR-004", "Cao", "Có đơn mới: màn chi nhánh hiện thanh đỏ, không cần tải lại", { ...O, given: "Q1 đang mở app; Q2 có nhân viên khác", steps: "Cửa hàng chính chuyển hàng sang Q1", expect: "Q1 hiện “Có 1 đơn mới cần duyệt”, bấm vào thấy phiếu; Q2 không hiện" }, async (c) => {
  const { p, q, own } = await two(c), n2 = await mkAcc(c.s.base, own, { user: "nvhai", role: "sales", rights: SALES }); await c.s.post("/api/set", { c: "branches", id: "b2", data: { name: "Cửa hàng Q2", staff: [n2.uid], at: 2 } }, own); const q2 = await c.page({ cookie: n2.cookie }); await q2.run(() => T.until(() => document.querySelector('#brw[data-brv="view"]'), 5000, "màn Q2"));
  await tao(c.s, p); await cho(q, "kpxbr", "Có 1 đơn mới cần duyệt"); eq(await bar(q2, "kpxbr"), "", "Q2"); eq(await q.run(() => getComputedStyle(T.q("#kpxbr")).backgroundColor), "rgb(200, 30, 30)", "màu đỏ");
  await q.run(async () => { await T.sel("#kpxbr"); await T.sel("#kpxl [data-xid]"); await T.xf("accept"); __ev("close()"); await T.until(() => document.querySelector('#brw[data-brv="view"]'), 3000, "về màn chi nhánh"); await T.sl(200); }); eq(await bar(q, "kpxbr"), "", "làm xong thì hết thanh");
});
tc("CH-10", "CR-004", "Cao", "Trang chủ cửa hàng chính hiện thanh cam khi chi nhánh trả lời", { ...O, given: "Hai phiếu đã gửi", steps: "Q1 xác nhận một phiếu, hủy một phiếu", expect: "“Có 2 đơn từ chi nhánh chờ xác nhận (1 xác nhận, 1 xin hủy)”; xử lý xong thanh mất" }, async (c) => {
  const { p, q } = await two(c), a = await tao(c.s, p, { cells: { "Đen|S": 5 } }), b = await tao(c.s, p, { cells: { "Đen|S": 4 } }); await p.run(() => T.home()); eq(await bar(p, "kpxmain"), "", "chưa có gì"); await lam(q, a, "accept"); await lam(q, b, "cancel"); await cho(p, "kpxmain", "Có 2 đơn từ chi nhánh chờ xác nhận \\(1 xác nhận, 1 xin hủy\\)");
  eq(await p.run(async () => { await T.sel("#kpxmain"); return document.querySelectorAll("#kpxl [data-xid]").length; }), 2, "danh sách"); await lam(p, a, "confirm"); await lam(p, b, "agree"); await p.run(() => T.home()); await p.run(() => T.until(() => !T.q("#kpxmain"), 2500, "thanh mất"));
});
tc("CH-11", "CR-004", "Cao", "Kho tổng xin hủy: chi nhánh được báo", { ...O, given: "Đã gửi 10 cái", steps: "Cửa hàng chính hủy phiếu", expect: "Q1 thấy “Có 1 phiếu kho tổng xin hủy, chờ xác nhận”" }, async (c) => { const { p, q } = await two(c), id = await tao(c.s, p); await lam(p, id, "cancel"); await cho(q, "kpxbx", "Có 1 phiếu kho tổng xin hủy, chờ xác nhận"); eq(await bar(q, "kpxbr"), "", "không còn đơn mới"); });
tc("CH-12", "CR-004, 06", "Cao", "Người không có quyền Xác nhận chuyển hàng không thấy thanh và nút", { ...O, given: "Nhân viên kho tổng không được tích quyền; sau đó được tích", steps: "Q1 xác nhận một phiếu; mở app nhân viên kho tổng", expect: "Chưa tích: không có thanh, phiếu không có nút xác nhận; tích rồi thì có" }, async (c) => {
  const { p, q, own } = await two(c), id = await tao(c.s, p); await lam(q, id, "accept"); const n = await mkAcc(c.s.base, own, { user: "nvkho", role: "sales", rights: SALES }), k = await c.page({ cookie: n.cookie }); await k.run(() => T.sl(1800)); eq(await bar(k, "kpxmain"), "", "thanh"); await mo(k, id); eq(await k.run(() => T.qa("#kpxd [data-xa]").map((x) => x.dataset.xa)), [], "nút");
  await c.s.post("/api/accounts/update", { uid: n.uid, rights: { ...SALES, t_ok: true } }, own); await k.open(); await cho(k, "kpxmain", "Có 1 đơn", 5000); await lam(k, id, "confirm"); eq(t(c.s, id).st, "done", "xác nhận được");
});
for (const vp of ["phone", "pc"]) tc("CH-13" + (vp === "pc" ? "B" : "A"), "NFR giao diện", "Vừa", `Thanh báo, danh sách, phiếu không tràn ngang (${vp === "pc" ? "1440" : "390"} px)`, { ...O, vp, given: "Phiếu chờ duyệt và phiếu chờ xác nhận", steps: "Xem màn chi nhánh, trang chủ, danh sách, chi tiết phiếu", expect: "Không phần nào rộng quá màn hình" }, async (c) => {
  const { p, q } = await two(c), a = await tao(c.s, p, { cells: { "Đen|S": 5 } }); await lam(q, a, "accept"); await tao(c.s, p, { cells: { "Đen|S": 4 }, note: "Giao buổi chiều, gọi trước khi tới cửa hàng để có người nhận hàng" }); await p.run(() => T.home()); await cho(p, "kpxmain", "Có 1 đơn"); await q.run(async () => { __ev("close()"); await T.sl(300); }); await cho(q, "kpxbr", "Có 1 đơn");
  const w = (x, s) => x.run((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && r.right <= innerWidth + 1 && r.left >= -1 && e.scrollWidth <= e.clientWidth + 1; }, s), dir = new URL("./ket-qua/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"), shot = (x, n) => x.shot(`${dir}CH-13-${vp}-${n}.png`);
  const r = {}; r.main = await w(p, "#kpxmain"); await shot(p, "trangchu"); r.br = await w(q, "#kpxbr"); await shot(q, "chinhanh"); await p.run(() => T.sel("#kpxmain")); r.list = await w(p, "#kpxl"); await shot(p, "danhsach"); await p.run(() => T.sel("#kpxl [data-xid]")); r.doc = await w(p, "#kpxd"); await shot(p, "phieu"); await q.run(async () => { await T.sel("#kpxbr"); await T.sel("#kpxl [data-xid]"); T.set('#kpxd [data-rq="0"]', 3); }); r.edit = await w(q, "#kpxd"); await shot(q, "nhan"); eq(r, { main: true, br: true, list: true, doc: true, edit: true }, "vừa màn hình");
});
const LOTS = () => data({ moves: { i1: move("in", [["Đen", "S", 10, 100000, 100000]], { partner: "n1", at: Date.now() - 3 * Dy }), i2: move("in", [["Đen", "S", 10, 120000, 120000]], { partner: "n1", at: Date.now() - 2 * Dy }) } });
const von = (p) => p.run(async () => { await T.sl(250); const v = __ev("vtData()"); return v.all; });
tc("CH-14", "CR-004, BC 5.5", "Cao", "Vốn thực tế không đổi ở mọi bước chuyển hàng", { ...O, given: "Kho 20 cái: 10 cái vốn 100.000, 10 cái vốn 120.000", steps: "Gửi 10; nhận 8; kho xác nhận; hủy; đồng ý hủy", expect: "Vốn thực tế sau từng bước bằng số ban đầu 2.200.000; màn Vốn thực tế có dòng Hàng đang chuyển" }, async (c) => {
  const { p, q } = await two(c, LOTS()); await p.run(() => T.until(() => __ev("MV.length===2"))); const v0 = await von(p), L = []; eq(v0, 2200000, "ban đầu"); const id = await tao(c.s, p); L.push(await von(p)); const x = await p.run(async () => { __ev("vtView()"); await T.sl(150); return T.text("#sh"); }); has(x, /Hàng đang chuyển[^0-9]*1\.000\.000/, "dòng Hàng đang chuyển"); has(x, /Hàng, NVL, vải \(theo giá vốn\): 2\.200\.000/, "tổng mục");
  await nhan(q, id, 8); L.push(await von(p)); await lam(p, id, "confirm"); L.push(await von(p)); await lam(p, id, "cancel"); L.push(await von(p)); await lam(q, id, "agree"); L.push(await von(p)); eq(L, Array(5).fill(v0), "gửi, nhận, xác nhận, xin hủy, đồng ý");
});
tc("CH-15", "CR-004", "Cao", "Chi tiết mã hiện số đang chuyển, tổng không đổi", { ...O, given: "Kho 20 cái, đã gửi 10", steps: "Mở mã AO-01 ở kho và ở chi nhánh; thử xóa mã, đổi mã", expect: "“Đang chuyển: 10 cái”, tổng 20; xóa và đổi mã bị chặn" }, async (c) => {
  const { p } = await two(c); await tao(c.s, p); const a = await p.run(async () => { __ev("openProduct('AO-01')"); await T.sl(200); return T.text("#opbr .note"); }); has(a, /Tổng kho chính \+ 2 chi nhánh: 20 cái/, "tổng"); has(a, /kho chính 10 · 🚚 Đang chuyển: 10 cái/, "đang chuyển"); const b = await p.run(async () => { __ev("brCode('b1','AO-01')"); await T.sl(200); return T.text("#bcall .note"); }); has(b, /các chi nhánh: 20 cái/, "tổng ở chi nhánh"); has(b, /Đang chuyển: 10 cái/, "ở chi nhánh");
  await p.run(async () => { __ev("close();delProduct('AO-01')"); await T.toast(/đang có hàng chuyển đi chi nhánh/); }); eq(await p.run(() => T.ov2()), false, "không hỏi xóa"); eq(!!c.s.all("products")["AO-01"], true, "mã còn");
});
tc("CH-16", "CR-004, BC 5.5", "Cao", "Chi nhánh trả hàng đang chờ: Vốn thực tế không đổi", { ...O, given: "Q1 có 10 cái, kho 20", steps: "Q1 trả 3 cái hàng tốt; kho xác nhận", expect: "Vốn thực tế giữ nguyên ở cả hai bước" }, async (c) => {
  const d = LOTS(); d.products["AO-01"].stock[D] = 10; const { p, q } = await two(c, { ...d, bmoves: has10().bmoves }); await p.run(() => T.until(() => __ev("MV.length===2&&BM.length===1"))); const v0 = await von(p), id = await tao(c.s, q, { type: "back", cells: { "Đen|S": 3 }, dest: "good" }); await p.run(() => T.until(() => __ev("BM.length===2"), 3000, "phiếu trả")); const v1 = await von(p); await lam(p, id, "confirm"); eq([v1, await von(p)], [v0, v0], "chờ, xong");
});
tc("CH-17", "CR-004", "Cao", "Phiếu có từ trước: hủy cũng phải bên kia đồng ý", { ...O, given: "Phiếu nhận hàng 10 cái lập trước khi có luồng mới", steps: "Cửa hàng chính mở phiếu, Xóa phiếu; Q1 đồng ý", expect: "Chưa đồng ý thì tồn giữ nguyên; đồng ý rồi kho 30, Q1 0; không có nút khôi phục" }, async (c) => {
  const { p, q } = await two(c, has10()); await p.run((i) => T.brAct(i, "del"), "x0"); eq([t(c.s, "x0").st, st(c.s)[D], (await bs(p))[D]], ["x_main", 20, 10], "chờ"); await lam(q, "x0", "agree"); eq([st(c.s)[D], (await bs(p))[D] || 0, c.s.all("bmoves").x0.status], [30, 0, "deleted"], "sau đồng ý");
});
tc("CH-18", "CR-004", "Vừa", "Mất mạng lúc gửi: phiếu đang soạn còn nguyên, gửi lại không trừ kho hai lần", { ...O, okErr: /ERR_|Failed/, given: "Server nhận lệnh nhưng trả lời bị mất", steps: "Chuyển 10 cái, lỗi mạng; bấm Xác nhận lần nữa", expect: "Báo chưa kết nối; lần hai ra đúng phiếu cũ, kho 10" }, async (c) => {
  const { p } = await two(c); await p.run(() => { const f = window.fetch; let n = 0; window.fetch = async (u, o) => { const r = await f(u, o); if (u === "/api/transfer" && !n++) throw new TypeError("mất mạng"); return r; }; }); const r = await p.run((o) => T.br(o), { type: "in", cells: { "Đen|S": 10 } }); has(r.toasts.join("|"), /Chưa kết nối được server/, "báo lỗi"); await p.run(async () => { await T.until(() => T.q("#kpxd"), 4000, "phiếu"); }); eq([st(c.s)[D], c.s.list("transfers").length], [10, 1], "kho, số phiếu");
});
