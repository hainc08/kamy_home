// CR-083 (mục 65): khung Kênh bán / chi phí phát sinh trên phiếu bán, khách trả hàng, chi nhánh, báo cáo, Trang chủ
import { tc, eq, has, yes, base } from "./tc.mjs";
import { ON, SALES, shop } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => ({ ...base({ "Đen__S": 100, "Đen__M": 100 }), branches: { b1: { name: "Quận 1", createdAt: 1 } }, partners: { hoa: { kind: "customer", name: "Chị Hoà", createdAt: 5 }, kb: { kind: "customer", name: "Khách Quận 1", branch: "b1", share: ["b1"], createdAt: 6 } },
  carriers: { xt: { name: "Xe Tùng", at: 1, share: ["b1"] }, mai: { name: "Mai", kind: "sale", at: 1, share: ["b1"] } },
  bmoves: { n1: { br: "b1", type: "in", partner: "", note: "", by: "x", byName: "x", at: 1000, lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 50, unit: 100000, cost: 100000 }] } } });
const vao = async (page, ck, o = {}) => { const p = await page({ cookie: ck, ...o }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!PA.hoa&&permReady&&loaded&&BM.length>0"), 9000, "app")); return p; };
// Điền khung đang mở: o = { kenh, moi, vc: [bên, phí, trả đủ], sl: [...], giam, pt }
const dien = (p, o) => p.run(async (o) => {
  const B = "#kpkbov"; await T.until(() => T.q(B), 3000, "khung kênh bán");
  if (o.moi) { await T.sel(B + " [data-kenhmoi]"); T.set("#kpkbm", o.moi); await T.sel(B + " [data-kenhok]"); }
  if (o.kenh) await T.sel(`${B} [data-kenh="${o.kenh}"]`);
  for (const k of ["vc", "sl"]) if (o[k]) {
    const c = document.querySelector(`${B} [data-on][data-k="${k}"]`); if (!c.checked) c.click(); await T.sl(80);
    await T.sel(`${B} [data-nguoi][data-k="${k}"]`); await T.until(() => T.qa("button").some((b) => T.n(b).startsWith(o[k][0]) && !b.closest(B)), 3000, "danh sách " + k); T.qa("button").find((b) => T.n(b).startsWith(o[k][0]) && !b.closest(B)).click(); await T.sl(150);
    T.set(`${B} [data-k="${k}"][data-so="fee"]`, String(o[k][1])); if (o[k][2]) await T.sel(`${B} [data-du][data-k="${k}"]`);
  }
  if (o.giam != null) T.set(B + " [data-giam=d]", String(o.giam)); if (o.pt != null) T.set(B + " [data-giam=p]", String(o.pt));
  return T.n(T.q(B));
}, o).then(async (chu) => { if (process.env.SHOT) await p.shot(`${process.env.SHOT}/khung-${o.kenh || o.moi || "x"}.png`); await p.run(async () => { await T.sel("#kpkbov [data-xong]"); await T.sl(200); }); return chu; });
const luu = (p) => p.run(() => T.slipSave());
const chi = (s) => Object.fromEntries(s.list("capital").filter((x) => x.trip).map((x) => [x.trip.slice(0, 2) + (x.paid === false ? "-no" : "-tra"), x.amount]));
const ban = async (p, o, paid) => {
  await p.run(async () => { if (window.kpGd) __ev("openConfirm({type:'out',reason:'store',partner:'hoa',items:[{code:'AO-01',color:'Đen',size:'S',qty:2,unit:200000},{code:'AO-01',color:'Đen',size:'M',qty:1,unit:200000}]})"); else await T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 2, "Đen|M": 1 } }); await T.until(() => T.q("#sh [data-kpkb]"), 4000, "nút Kênh bán"); await T.sel("#sh [data-kpkb]"); });
  await dien(p, o); const chu = await p.run(() => T.n(T.q("#sh"))); if (paid != null) await p.run((v) => T.set("#ct-paid,#sh [data-paid]", v), String(paid)); await luu(p); return chu;
};

tc("KB-01", "CR-083 mục 65", "Cao", "Bán hàng: chọn kênh, phí vận chuyển, hoa hồng, giảm giá trong một khung; công nợ, chi phí, số khách nợ đúng", { ...O, seed: undefined, given: "Áo 200.000 đ", steps: "Bán 3 áo, mở khung: Shopee, Xe Tùng 30.000 chưa trả, Mai 20.000 trả đủ, giảm 60.000, Lưu", expect: "Khách phải trả 540.000; phiếu giữ giá gốc và tiền giảm; nợ Xe Tùng 30.000; hoa hồng đã trả 20.000" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own), t = await ban(p, { kenh: "Shopee", vc: ["Xe Tùng", 30000], sl: ["Mai", 20000, 1], giam: 60000 });
  if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb01.png");
  has(t, /Shopee/, "tóm tắt kênh"); has(t, /Tiền hàng\s*600\.000/, "tiền hàng"); has(t, /Giảm giá\s*[−-]60\.000/, "giảm giá"); has(t, /Khách phải trả\s*540\.000/, "phải trả");
  const m = s.list("moves").find((x) => x.type === "out"); eq([m.reason, m.kenh, m.disc, m.vcf.fee, m.vcf.paid, m.slf.fee, m.slf.paid, m.slf.car], ["online", "Shopee", 60000, 30000, 0, 20000, 20000, "mai"], "phiếu");
  eq(m.lines.map((l) => [l.unit0, Math.round(l.unit)]), [[200000, 180000], [200000, 180000]], "giá trên dòng"); eq(chi(s), { "mv-no": 30000, "sl-tra": 20000 }, "khoản chi");
  eq(await p.ev("Math.round(amt(MV.find(m=>m.type==='out')))"), 540000, "tiền phiếu");
  const v = await p.run(async () => { const id = __ev("MV.find(m=>m.type==='out').id"); __ev(`viewOrder('${id}')`); await T.sl(400); return [T.n(T.q("#sh")), T.n(T.q("#sh .kpkbnoi")), T.n(document.querySelector("#sh .inv,#sh [id*=inv]") || document.createElement("i"))]; });
  if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb01b.png");
  has(v[0], /200\.000/, "giá gốc trên phiếu"); has(v[0], /Khách phải trả\s*540\.000/, "tổng trên phiếu"); has(v[1], /Xe Tùng/, "phần nội bộ"); yes(!/Xe Tùng|Mai/.test(v[2]), "không in phí cho khách");
});

tc("KB-02", "CR-083 mục 65", "Cao", "Kênh tự tạo và giảm theo %; sửa đơn giữ nguyên kênh, phí, hoa hồng, giảm giá", { ...O, given: "Đơn 3 áo", steps: "Thêm kênh Lazada, giảm 10%, hoa hồng Mai 15.000 chưa trả; mở Sửa đơn, lưu lại không đổi", expect: "Phiếu và khoản chi như cũ, không sinh thêm khoản nào; lần sau Lazada có sẵn trong khung" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await ban(p, { moi: "Lazada", sl: ["Mai", 15000], pt: 10 });
  const m = s.list("moves").find((x) => x.type === "out"), g = (x) => [x.kenh, x.disc, x.slf.fee, x.lines.map((l) => [l.unit0, l.unit])]; eq([m.kenh, m.disc, chi(s)], ["Lazada", 60000, { "sl-no": 15000 }], "phiếu mới");
  await p.run(async () => { __ev("editOrder(MV.find(m=>m.type==='out').id)"); await T.until(() => T.q("#sh [data-kpkb]"), 4000, "màn sửa đơn"); }); const t = await p.run(() => T.n(T.q("#sh"))); has(t, /Lazada/, "kênh cũ"); has(t, /Khách phải trả\s*540\.000/, "tổng cũ");
  await p.run(async () => { await T.sel("#sh [data-kpkb]"); await T.until(() => T.q('#kpkbov [data-kenh="Lazada"].on'), 2000, "Lazada trong khung"); await T.sel("#kpkbov [data-bo]"); }); await luu(p);
  const n = s.list("moves").find((x) => x.type === "out"); eq(g(n), g(m), "phiếu sau khi sửa"); eq(chi(s), { "sl-no": 15000 }, "khoản chi sau khi sửa");
});

tc("KB-03", "CR-083 câu 2, 3 khách trả lời", "Cao", "Khách trả hàng: mặc định hoàn giá gốc, giữ hoa hồng; bấm nút thì hoàn giá sau giảm, trừ lại hoa hồng", { ...O, given: "Đơn 3 áo giảm 60.000, hoa hồng Mai 30.000 chưa trả", steps: "Khách trả 1 áo; chọn Giá sau giảm, Trừ lại; Lưu", expect: "Giá trả 200.000 thành 180.000; gợi ý trừ 10.000; hoa hồng còn nợ 20.000" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await ban(p, { sl: ["Mai", 30000], giam: 60000 });
  await p.run(() => T.slipFill({ type: "ret", partner: "hoa", cells: { "Đen|S": 1 } })); await p.run(() => T.until(() => T.q("#sh [data-kptra]"), 4000, "nút Hoàn theo"));
  const gia = () => p.run(() => [T.q('#sh [data-f="unit"]').value.replace(/\D/g, ""), T.qa("#sh [data-kptra].on").map(T.n)]); eq(await gia(), ["200000", ["Giá gốc", "Giữ nguyên"]], "mặc định");
  await p.run(async () => { await T.sel('#sh [data-kptra="gia"][data-v="giam"]'); await T.sel('#sh [data-kptra="hh"][data-v="tru"]'); }); eq(await gia(), ["180000", ["Giá sau giảm", "Trừ lại"]], "sau khi chọn"); eq(await p.run(() => T.q("#kptru").value), "10.000", "gợi ý");
  if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb03.png"); await luu(p).catch(async (e) => { throw new Error(e.message + " || " + (await p.run(() => T.n(T.root()).slice(0, 900) + " ok:" + T.q("#sh [data-ok]")?.disabled))); });
  const r = s.list("moves").find((x) => x.type === "ret"); eq([r.lines[0].unit, r.slr.car, r.slr.amount], [180000, "mai", 10000], "phiếu trả"); eq(await p.run(async () => { kpVc.open("sale"); await T.sl(300); return /20\.000/.test(T.n(T.q("#sh"))) && /Mai/.test(T.n(T.q("#sh"))); }), true, "nợ hoa hồng còn 20.000");
});

tc("KB-04", "CR-083 mục 65", "Cao", "Phiếu bán ở chi nhánh có cùng khung, ghi công nợ và báo cáo của chi nhánh", { ...O, given: "Quận 1 có 50 áo", steps: "Bán 2 áo giá 150.000 ở Quận 1: TikTok, Xe Tùng 25.000, Mai 10.000, giảm 20.000", expect: "Khách nợ 280.000, khoản chi có nơi là Quận 1, báo cáo chi nhánh có kênh TikTok" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(() => T.br({ type: "out", partner: "kb", cells: { "Đen|S": 2 }, price: 150000, dry: true })); await p.run(async () => { __ev("typeof BS"); await T.sl(100); });
  if (!(await p.run(() => !!T.q("#bsw [data-kpkb], #sh [data-kpkb]")))) throw new Error("không có nút Kênh bán: " + (await p.run(() => T.n(T.q("#sh")).slice(0, 300))));
  await p.run(() => T.sel("[data-kpkb]:not(#kpkbp)")); await dien(p, { kenh: "TikTok", vc: ["Xe Tùng", 25000], sl: ["Mai", 10000], giam: 20000 }); if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb04.png");
  await p.run(async () => { await T.sel("#sh [data-bsok]"); await T.sl(300); const y = T.q("#sh2 [data-y]") || T.q("#sh [data-y]"); if (y) y.click(); await T.asks(3); await T.sl(900); });
  const m = s.list("bmoves").find((x) => x.type === "out"); eq([m.kenh, m.disc, m.vcf.fee, m.slf.fee, m.lines[0].unit0, m.lines[0].unit], ["TikTok", 20000, 25000, 10000, 150000, 140000], "phiếu chi nhánh");
  eq(s.list("capital").filter((x) => x.trip).map((x) => [x.trip.slice(0, 2), x.amount, x.br]).sort(), [["bm", 25000, "b1"], ["sl", 10000, "b1"]], "khoản chi của Quận 1");
  has(await p.run(() => { const d = document.createElement("div"); d.innerHTML = kpKb.bang(["b1"], 0, Date.now() + 1e6); return T.n(d); }), /TikTok.*280\.000/, "báo cáo chi nhánh");
});

tc("KB-05", "CR-083 mục 65", "Cao", "Báo cáo theo kênh, Trang chủ báo nợ vận chuyển và nợ sale, Vốn thực tế trừ cả hai", { ...O, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, given: "Đơn Facebook có phí 30.000 và hoa hồng 20.000 chưa trả", steps: "Mở Báo cáo, Trang chủ", expect: "Có dòng Facebook; Trang chủ có Nợ vận chuyển, Nợ nhân viên sale; hủy đơn thì hết" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); const co = () => p.run(async () => { __ev("close()"); show("kho"); kpGd.mode("home"); await T.sl(3400); show("khach"); show("kho"); kpGd.mode("home"); await T.sl(500); const t = T.n(T.q("#v-kho")); return [/Nợ vận chuyển/.test(t), /Nợ nhân viên sale/.test(t)]; });
  eq(await co(), [false, false], "chưa phát sinh thì không hiện"); await ban(p, { kenh: "Facebook", vc: ["Xe Tùng", 30000], sl: ["Mai", 20000] }); eq(await co(), [true, true], "có nợ thì hiện"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb05.png");
  eq(await p.ev("(()=>{const v=vtData();return [v.vc,v.sl]})()"), [30000, 20000], "Vốn thực tế"); has(await p.run(async () => { __ev("close()"); show("baocao"); await T.sl(600); return T.n(T.q("#kpkbr")); }), /Facebook/, "báo cáo kênh"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/kb05b.png");
});

tc("KB-06", "CR-083 mục 65", "TB", "Khung báo thiếu và không cho lưu số sai; bỏ dở thì phiếu không đổi", { ...O, given: "Đang bán 3 áo", steps: "Tích sale mà không chọn người; giảm bằng cả tiền hàng", expect: "Báo rõ, khung không đóng" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(() => T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 3 } }));
  const r = await p.run(async () => { await T.sel("#sh [data-kpkb]"); const B = "#kpkbov"; document.querySelector(B + " [data-on][data-k=sl]").click(); await T.sl(80); T.set(B + ' [data-k="sl"][data-so="fee"]', "5000"); await T.sel(B + " [data-xong]"); const a = await T.toast(/Chọn nhân viên sale/); document.querySelector(B + " [data-on][data-k=sl]").click(); await T.sl(80); T.set(B + " [data-giam=d]", "600000"); await T.sel(B + " [data-xong]"); const b = await T.toast(/nhỏ hơn tiền hàng/); const c = !!T.q(B); await T.sel(B + " [data-bo]"); return [!!a, !!b, c, /Giảm giá/.test(T.n(T.q("#sh")))]; });
  eq(r, [true, true, true, false], "câu báo"); eq(s.list("capital").length, 0, "chưa ghi gì");
});

tc("KB-07", "CR-083 mục 65", "Cao", "Nhân viên bán hàng không có quyền sửa giá: ghi được kênh, phí, hoa hồng; không giảm giá được; thêm nhanh nhân viên sale", { ...O, given: "Tài khoản nhân viên bán hàng", steps: "Bán 3 áo, chọn Zalo, thêm mới sale Lan ngay trong khung, hoa hồng 12.000", expect: "Không có ô giảm giá; đơn lưu được, nợ Lan 12.000" }, async ({ s, page }) => {
  const { nv } = await shop(s, { ...SALES, s_price: false }, SEED()), p = await vao(page, nv); await p.run(() => T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 3 } }));
  const r = await p.run(async () => { await T.sel("#sh [data-kpkb]"); const B = "#kpkbov", o = !!T.q(B + " [data-giam]"); await T.sel(B + ' [data-kenh="Zalo"]'); document.querySelector(B + " [data-on][data-k=sl]").click(); await T.sl(80); await T.sel(B + " [data-nguoi]"); await T.sel("#kpvcov [data-kpvcnew]"); T.set("#vc-n", "Lan"); await T.sel("#kpvcov [data-kpvcsave]"); await T.until(() => /Lan/.test(T.n(T.q(B + " [data-nguoi]"))), 4000, "chọn Lan"); T.set(B + ' [data-k="sl"][data-so="fee"]', "12000"); await T.sel(B + " [data-xong]"); return o; });
  eq(r, false, "ô giảm giá"); await luu(p); const L = Object.entries(s.all("carriers")).find(([, x]) => x.name === "Lan"); eq(L[1].kind, "sale", "danh bạ"); eq(s.list("capital").map((x) => [x.car === L[0], x.amount, x.paid]), [[true, 12000, false]], "nợ hoa hồng"); eq(s.list("moves").find((x) => x.type === "out").kenh, "Zalo", "kênh");
});

for (const vp of ["phone", "pc"]) tc(`KB-08${vp === "pc" ? "b" : "a"}`, "CR-083", "Cao", `Mạng chậm: bấm Xác nhận, Quay lại, Lưu lần nữa thì phiếu chi nhánh chỉ ghi một lần (${vp === "pc" ? "máy tính" : "điện thoại"})`, { ...O, vp, given: "Quận 1, mỗi lần ghi mất 1,5 giây", steps: "Bán 2 áo thu 100.000, Xác nhận, Quay lại, Lưu, Xác nhận", expect: "Một phiếu bán, một khoản thu, đúng khách" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(() => T.br({ type: "out", partner: "kb", cells: { "Đen|S": 2 }, price: 150000, paid: 100000, dry: true }));
  await p.run(async () => { const f = window.fetch; window.fetch = async (u, o) => { if (o?.method === "POST") await T.sl(1500); return f(u, o); }; const y = async () => { (await T.until(() => T.q("#ov2.on #sh2 [data-y]"), 3000, "hộp Kiểm tra")).click(); await T.sl(150); }; await T.sel("#sh [data-bsok]"); await y(); document.querySelector("#sh2 [data-n]")?.click(); await T.sl(100); const b = T.q("#sh [data-bsok]"); if (b) { b.click(); await T.sl(100); if (T.q("#ov2.on #sh2 [data-y]")) await y(); } await T.sl(8000); });
  eq(s.list("bmoves").filter((x) => x.type === "out").map((x) => [x.partner, x.lines[0].qty]), [["kb", 2]], "phiếu bán"); eq(s.list("bpays").filter((x) => x.status !== "deleted").map((x) => [x.partner, x.amount]), [["kb", 100000]], "khoản thu");
});
tc("KB-09", "CR-062", "TB", "Nút đính kèm luôn là ghim giấy, kể cả khi app thêm nút sau khi trang đã vẽ", { ...O, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, given: "Giao diện mới", steps: "Thêm nút đính kèm vào thanh nhập sau khi mở trang", expect: "Nút đổi sang ghim giấy" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); eq(await p.run(async () => { const m = document.querySelector(".ib.satt"), b = m.cloneNode(false); delete b.dataset.gdk; b.id = "thu"; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'; m.parentElement.append(b); await T.sl(200); return [...document.querySelectorAll(".ib.satt")].filter((x) => /M12 5v14/.test(x.innerHTML)).length; }), 0, "nút còn dấu +");
});
tc("KB-10", "CR-083", "Cao", "Mạng chậm ở cửa hàng chính: đang lưu mà quay lại, lưu lần nữa thì chỉ một phiếu", { ...O, given: "Mỗi lần ghi mất 1,5 giây", steps: "Bán 2 áo, Xác nhận, Quay lại, xem biên lai, Xác nhận", expect: "Một phiếu bán, trừ kho một lần" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own); await p.run(() => T.slipFill({ type: "out", partner: "hoa", cells: { "Đen|S": 2 } }));
  await p.run(async () => { const f = window.fetch; window.fetch = async (u, o) => { if (o?.method === "POST") await T.sl(1500); return f(u, o); }; await T.sel("#sh [data-ok]"); await T.sel("#sh [data-done]"); await T.asks(3); for (const q of ["back", "ok", "done"]) { document.querySelector(`#sh [data-${q}]`)?.click(); await T.sl(150); } await T.asks(3); await T.sl(8000); });
  eq(s.list("moves").filter((x) => x.type === "out").length, 1, "số phiếu"); eq(s.all("products")["AO-01"].stock["Đen__S"], 98, "tồn");
});
