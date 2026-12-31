// Chi nhánh như cửa hàng riêng (CR-009, docs/spec/04 mục 4.1)
import { tc, eq, yes, base, units, move } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";
import { lui, nv, mo, the, bam, xong } from "./luong-chung.mjs";

const O = { ...ON, raw: true }, T0 = Date.now() - 9e6;
const L = (q, o = {}) => [{ code: "AO-01", color: "Đen", size: "S", qty: q, unit: 0, cost: 100000, ...o }];
const bm = (br, type, q, i, o = {}) => ({ br, type, partner: "", lines: L(q, o.l), note: "", by: "x", byName: "Demo", at: T0 + i * 1000, ...o });
export const SEED = () => ({
  ...base({ "Đen__S": 60 }), ...units, branches: { b1: { name: "Cửa hàng Q1", at: 1 }, b2: { name: "Cửa hàng Q2", at: 2 } },
  partners: { k1: { kind: "customer", name: "Khách Q1", branch: "b1", createdAt: 1 }, k2: { kind: "customer", name: "Khách Q2", branch: "b2", createdAt: 1 }, kc: { kind: "customer", name: "Khách chính", createdAt: 1 } },
  moves: {
    n1: { type: "in", reason: "buy", partner: "", lines: L(20, { unit: 90000, cost: 90000 }), by: "x", at: T0 }, n2: { type: "in", reason: "buy", partner: "", lines: L(20, { unit: 130000, cost: 130000 }), by: "x", at: T0 + 500 },
    x1: { type: "out", reason: "store", partner: "kc", lines: L(15, { unit: 200000 }), by: "x", at: T0 + 900 }, r1: { type: "ret", reason: "", partner: "kc", restock: true, lines: L(2, { unit: 200000 }), by: "x", at: T0 + 4500 },
  },
  bmoves: {
    a1: bm("b1", "in", 12, 1), a2: bm("b1", "out", 5, 2, { partner: "k1", l: { unit: 250000 } }), a3: bm("b2", "in", 6, 3), a4: bm("b1", "ret", 1, 5, { partner: "k1", restock: true, l: { unit: 250000 } }),
    a5: bm("b1", "back", 2, 6, { dest: "good" }), a6: bm("b1", "xin", 3, 7), a7: bm("b1", "xout", 1, 8), a8: bm("b2", "out", 2, 9, { partner: "k2", l: { unit: 240000 } }), a9: bm("b1", "out", 6, 10, { partner: "k1", l: { unit: 250000 } }),
  },
});
const gan = async (s, own, uid) => { const r = await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own); eq(r.status, 200, "gán chi nhánh"); };
const vao = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&BM.length>0"), 8000, "app")); return p; };
const LAI = "(()=>{const x=brRepData(['b1'],0,Infinity),z=brStat('b1',0,Infinity);return [x.sold,x.retQ,x.rev,Math.round(x.cogs),z.q,z.debt,Math.round(z.cogs),fifoVal('Bb1','b1')]})()";

tc("CR-01", "CR-009 A6", "Cao", "Lãi gộp, giá vốn, tồn, nợ của chi nhánh trên máy nhân viên chi nhánh khớp máy Chủ shop", { ...O, given: "Q1 có đủ loại phiếu, hai lô giá khác nhau ở cửa hàng chính; nhân viên Q1 được xem lợi nhuận", steps: "Mở báo cáo Q1 trên hai máy; bán thêm một phiếu", expect: "Mọi số bằng nhau, trước và sau" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { ...SALES, r_view: true, r_profit: true }, SEED()); await gan(s, own, uid);
  const p = await vao(page, nv), o = await vao(page, own);
  await p.run(() => T.until(() => window.kpBrc(), 5000, "giá vốn từ server"));
  const a = await o.ev(LAI); eq(await p.ev(LAI), a, "trước"); yes(a[3] > 0 && a[3] !== a[0] * 100000, "giá vốn theo lô thật: " + a[3]);
  eq(await p.ev("[MV.length,CAPS.length,Object.keys(PA).length]"), [0, 0, 1], "không có phiếu, vốn, khách nơi khác");
  const r = await s.post("/api/set", { c: "bmoves", id: "z1", data: bm("b1", "out", 1, 20, { partner: "k1", l: { unit: 250000 } }) }, nv); eq(r.status, 200, "bán");
  for (const q of [p, o]) await q.run(() => T.until(() => __ev("BM.some(m=>m.id==='z1')"), 4000, "phiếu mới"));
  await p.run(() => T.until(() => window.kpBrc().line["bz1#0"] != null, 4000, "giá vốn phiếu mới"));
  eq(await p.ev(LAI), await o.ev(LAI), "sau");
});
tc("CR-02", "CR-009 A2, A3", "Cao", "Nhân viên chi nhánh bán hàng bình thường, máy không có giá vốn, thấy tồn cửa hàng chính", { ...O, given: "Nhân viên bán hàng gán vào Q1", steps: "Mở chi nhánh, bán 2 cái cho Khách Q1", expect: "Lưu được; phiếu trên server có giá vốn; máy không có giá vốn" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES, SEED()); await gan(s, own, uid); const p = await vao(page, nv);
  eq(await p.ev("[P['AO-01'].cost??null,P['AO-01'].stock['Đen__S'],BM.every(m=>m.br==='b1'&&m.lines.every(l=>l.cost===undefined)),R('p_cost'),R('r_profit'),brList().length]"), [null, 60, true, false, false, 1], "dữ liệu trên máy");
  const n = s.list("bmoves").length; await p.run((o) => T.br(o), { type: "out", cells: { "Đen|S": 2 }, price: 250000, partner: "k1" });
  const L2 = s.list("bmoves"); eq(L2.length, n + 1, "có phiếu"); const m = L2.sort((a, b) => b.at - a.at)[0]; eq([m.br, m.lines[0].qty, m.lines[0].cost], ["b1", 2, s.all("products")["AO-01"].cost], "phiếu trên server");
});

const doi = (x, to = 5000) => T.until(() => __ev(x), to, x);
const NV_CN = async (s, own) => (await mkAcc(s.base, own, { user: "cnq1", role: "branch", br: "b1" })).cookie;
tc("CR-03", "CR-009 mục 25", "Cao", "Admin tạo tài khoản Cửa hàng chi nhánh, phải chọn chi nhánh; đăng nhập vào thẳng trang chủ chi nhánh", { ...O, given: "Hai chi nhánh Q1, Q2", steps: "Nhân viên → Tạo tài khoản → vai trò Cửa hàng chi nhánh, chọn Q1; đăng nhập bằng tài khoản đó", expect: "Trang chủ Q1 có nút bán, sắp hàng, menu 7 mục; mỗi mã có tồn chi nhánh và cửa hàng chính; không có vải, sản xuất" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()); const o = await vao(page, own), pw = "cn-" + Date.now();
  const r = await o.run(async (pw) => { show("nhanvien"); await T.sel('[data-kpa="new"]'); const f = T.q(".kpbox"), an = f.querySelector("[data-rbr]").hidden; T.set(".kpbox [name=user]", "cuahang1"); T.set(".kpbox [name=role]", "branch"); const hien = !f.querySelector("[data-rbr]").hidden; T.set(".kpbox [name=pw]", pw); f.querySelector(".btn:not([type])").click(); await T.sl(200); const con = !!T.q(".kpbox"); T.set(".kpbox [name=rbr]", "b1"); f.querySelector(".btn:not([type])").click(); await T.until(() => !T.q(".kpbox"), 4000, "tạo xong"); return [an, hien, con]; }, pw);
  eq(r, [true, true, true], "ô chi nhánh ẩn, hiện, chưa chọn thì chưa tạo");
  const { login } = await import("../helpers.mjs"); const p = await vao(page, (await login(s.base, "cuahang1", pw)).cookie);
  const t = await p.run(async () => { await T.until(() => T.q("#brw .cnnav"), 5000, "menu"); return { nav: T.qa("#brw .cnnav button span").map(T.n), act: T.qa("#brw [data-cnact] [data-bnew]").map((x) => x.dataset.bnew), ma: T.n(T.q('#brtv [data-brcode="AO-01"] .cnq')), chon: !!T.q("[data-cnsw]"), txt: T.text("#sh"), tran: document.documentElement.scrollWidth > innerWidth + 1 }; });
  eq(t.nav, ["Trang chủ", "Khách", "Đơn hàng", "Thanh toán", "Chi phí", "Báo cáo", "Bàn giao"], "menu"); eq(t.act, ["out", "pick", "ret", "back", "xout"], "nút việc (nhận hàng từ kho tổng do cửa hàng chính lập)");
  eq([t.ma, t.chon, t.tran], ["Chi nhánh 2 · Cửa hàng chính 60", false, false], "tồn hai nơi, không có ô đổi nơi làm việc, không tràn"); yes(/Cửa hàng Q1/.test(t.txt) && !/vải|xưởng may|Giá vốn/i.test(t.txt), "chữ trên màn");
});
tc("CR-04", "CR-009 B", "Cao", "Phiếu sắp hàng riêng của chi nhánh: lập, sửa, chuyển thành phiếu bán; cửa hàng chính không lẫn", { ...O, given: "Tài khoản Cửa hàng chi nhánh Q1", steps: "Lập phiếu sắp 2 cái cho Khách Q1, sửa thành 1, chuyển thành phiếu bán", expect: "Tồn không đổi khi sắp; bán xong tồn trừ 1, phiếu sắp ghi Đã bán; danh sách phiếu sắp của cửa hàng chính trống" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), ck = await NV_CN(s, own), p = await vao(page, ck), o = await vao(page, own);
  await p.run((x) => T.br(x), { type: "pick", cells: { "Đen|S": 2 }, partner: "k1", note: "Giao chiều" });
  let L = s.list("picks"); eq(L.length, 1, "có phiếu"); eq([L[0].pbr, L[0].br, L[0].partner, L[0].lines[0].qty, L[0].status, L[0].lines[0].unit], ["b1", undefined, "k1", 2, "open", undefined], "phiếu sắp");
  yes(await p.run(() => /PHIẾU SẮP HÀNG/.test(T.text("#cnpk")) && /Cửa hàng Q1/.test(T.text("#cnpk"))), "mở phiếu"); eq(await p.ev("brSum(brStock('b1')['AO-01'])"), 2, "tồn không đổi");
  await o.run(() => T.until(() => (window.kpCnPk || []).length, 4000, "Admin nhận phiếu")); eq(await o.ev("PK.length"), 0, "cửa hàng chính không lẫn");
  await p.run(async () => { await T.sel("[data-cned]"); await T.sl(200); T.set('#sh [data-bq="AO-01"]', 1); await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.sl(500); });
  eq(s.list("picks")[0].lines[0].qty, 1, "đã sửa");
  await p.run(async () => { await T.until(() => T.q("[data-cnconv]"), 4000, "nút chuyển"); await T.sel("[data-cnconv]"); await T.sl(250); await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.sl(700); });
  const k = s.list("picks")[0], m = s.all("bmoves")[k.bmove]; eq([k.status, m?.type, m?.br, m?.partner, m?.lines[0].qty, m?.lines[0].unit], ["done", "out", "b1", "k1", 1, 250000], "phiếu bán, giá gần nhất của khách"); eq(await p.ev("brSum(brStock('b1')['AO-01'])"), 1, "tồn sau bán");
});
tc("CR-05", "CR-009 B2", "Cao", "Thanh toán, Bàn giao của chi nhánh tách riêng", { ...O, given: "Tài khoản Q1 và Admin cùng mở", steps: "Q1 thu nợ 100.000, gửi tin bàn giao; Admin chọn nơi làm việc Q1", expect: "Khoản thu nằm ở Thanh toán của Q1; tin không vào Bàn giao cửa hàng chính; Admin thấy cả hai khi chọn Q1" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), p = await vao(page, await NV_CN(s, own)), o = await vao(page, own);
  await p.run(async () => { await T.sel('.cnnav [data-brt="pay"]'); await T.sel("[data-cncol]"); await T.sel('#sh2 [data-pick="k1"]'); await T.until(() => T.q("#bc-a"), 3000, "ô thu nợ"); T.set("#bc-a", 100000); await T.sel("#sh2 [data-y]"); await T.sl(500); __ev("BRT='pay';brView('b1')"); await T.until(() => /100\.000/.test(T.text("#brtv")), 3000, "khoản thu");
    await T.sel('.cnnav [data-brt="chat"]'); T.set("#cnin", "Còn 2 đơn chưa giao"); await T.sel("[data-cnsend]"); await T.until(() => /Còn 2 đơn/.test(T.text("#cnchat")), 3000, "tin"); });
  eq([s.list("bpays").at(-1).br, s.list("chat")[0].br], ["b1", "b1"], "trên server");
  const r = await o.run(async () => { await T.until(() => /1 tin mới/.test(T.text("#cnwork")), 5000, "báo tin mới"); const cm = __ev("CM.length"); T.set("#cnwsel", "b1"); await T.until(() => T.q("#brw .cnnav"), 3000, "màn chi nhánh"); await T.sel('.cnnav [data-brt="chat"]'); const c = T.text("#cnchat"); await T.sel('.cnnav [data-brt="pay"]'); const y = T.text("#brtv"); T.set("#brw [data-cnsw]", ""); await T.sl(300); return { cm, c, y, dong: !T.q("#ov.on"), tin: /tin mới/.test(T.text("#cnwork")) }; });
  eq([r.cm, r.dong, r.tin], [0, true, false], "không lẫn vào cửa hàng chính, về lại cửa hàng chính, đã đọc"); yes(/Còn 2 đơn/.test(r.c) && /100\.000/.test(r.y), "Admin thấy");
});
tc("CR-06", "CR-009 B5", "Cao", "Bán hàng gán vào chi nhánh: mục không có quyền thì ẩn; in tem phiếu chi nhánh có tên chi nhánh, số đã trả", { ...O, given: "Nhân viên Q1 không có quyền Xem báo cáo, Xem khách", steps: "Mở chi nhánh, mở một phiếu bán, In tem", expect: "Không có Khách, Thanh toán, Báo cáo; tem ghi Cửa hàng Q1" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { ...SALES, k_view: false }, SEED()); await gan(s, own, uid); const p = await vao(page, nv);
  eq(await p.run(async () => { await T.until(() => T.q("#brw .cnnav"), 5000, "menu"); return T.qa("#brw .cnnav button span").map(T.n); }), ["Trang chủ", "Đơn hàng", "Bàn giao"], "menu");
  const t = await p.run(async () => { __ev("brDoc('a9')"); await T.sel("[data-bdtem]"); return [T.q("#temsz") ? 1 : 0, __ev("temBill(BM.find(m=>m.id==='a9'))")]; }); eq(t[0], 1, "màn in tem"); yes(/Cửa hàng Q1/.test(t[1]), t[1].slice(0, 300));
});
tc("CR-07", "CR-009 B1", "Vừa", "Màn chi nhánh không tràn ngang ở 360 px và trên máy tính", { ...O, given: "Admin", steps: "Mở từng mục của chi nhánh ở 360 px và trên máy tính", expect: "Không tràn, nút cao từ 44 px" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED());
  for (const vp of ["360", "pc"]) { const p = await page({ cookie: own, vp }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&BM.length>0"), 8000, "app"));
    const r = await p.run(async () => { __ev("brView('b1')"); const o = []; for (const t of ["stock", "cust", "slips", "pick", "pay", "rep", "chat"]) { __ev(`BRT='${t}';brView('b1',true)`); await T.sl(120); const s = T.q("#sh"), hd = document.querySelector("header").getBoundingClientRect().bottom; if (t === "stock" && T.q("#brw .cnnav").getBoundingClientRect().top < hd - 1) o.push("menu bị đầu trang che"); if (T.q("#brw h2").getBoundingClientRect().top > T.q("#brtv").getBoundingClientRect().top) o.push(t + " tên nằm dưới"); if (s.scrollWidth > s.clientWidth + 1) o.push(t + " tràn " + s.scrollWidth + ">" + s.clientWidth); for (const b of T.qa(".cnnav button, .cnb .btn")) if (T.vis(b) && b.getBoundingClientRect().height < 44) o.push(t + " nút thấp " + T.n(b)); } return o; }); eq(r, [], vp); }
});
const TONG = "(()=>{const f=0,t=Infinity,p=invProfit(f,t);return Math.round(p.rev-p.cogs-p.loss-capSum(CAPS,'exp'))})()", NOI = `(()=>{const f=0,t=Infinity,d=document.createElement('div');d.innerHTML=kpCn.places(f,t);return [...d.querySelectorAll('tbody tr')].map(r=>+r.querySelector('td.r').textContent.replace(/[^\\d-]/g,'').replace('−','-')*(/[−]/.test(r.querySelector('td.r').textContent)?-1:1))})()`;
tc("CR-08", "CR-009 C, E", "Cao", "Ghi chi phí cho chi nhánh: lãi ròng chi nhánh và báo cáo tổng cùng giảm đúng số đó, nơi khác không đổi", { ...O, given: "Q1, Q2 có bán hàng", steps: "Chọn Q1 → Chi phí → Ghi chi phí điện 500.000; xem báo cáo từng nơi", expect: "Q1 −500.000, tổng −500.000, Q2 và cửa hàng chính không đổi; máy Cửa hàng chi nhánh Q1 thấy khoản này, Q2 không thấy" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), o = await vao(page, own), p = await vao(page, await NV_CN(s, own)), z = (await mkAcc(s.base, own, { user: "cnq2", role: "branch", br: "b2" })).cookie, p2 = await vao(page, z);
  const a = await o.ev(NOI), t = await o.ev(TONG); eq([a.length, a.at(-1), a[0] + a[1] + a[2]], [4, t, t], "tổng các nơi bằng tổng của app");
  await o.run(async () => { __ev("BRT='cost';brView('b1')"); await T.sel('[data-cncapnew="exp"]'); await T.until(() => T.q("#icbr"), 3000, "ô nơi chịu"); if (T.q("#icbr").value !== "b1") throw new Error("nơi mặc định: " + T.q("#icbr").value); const i = T.qa("#icml .exr").find((x) => /Điện/.test(x.textContent)).querySelector("input"); T.set(i, "500000"); await T.sel("#sh [data-icok]"); await T.until(() => /500\.000/.test(T.text("#brtv")), 4000, "về lại mục Chi phí"); });
  const c = s.list("capital"); eq([c.length, c[0].br, c[0].amount, c[0].kind], [1, "b1", 500000, "exp"], "khoản chi");
  const b = await o.ev(NOI); eq([b[0], b[1], b[2], b[3]], [a[0], a[1] - 500000, a[2], a[3] - 500000], "chính, Q1, Q2, tổng"); eq(await o.ev(TONG), b[3], "lợi nhuận ròng của app");
  eq(await p.run(async () => { await T.until(() => __ev("CAPS.length"), 4000, "Q1 nhận"); __ev("BRT='rep';brView('b1')"); await T.until(() => window.kpBrc(), 4000, "giá vốn"); __ev("brTab()"); const t = T.text("#brtv"); return [/500\.000 đ ?chi phí/.test(t), /lãi ròng/.test(t), !!T.q("[data-cncapnew]")]; }), [true, true, false], "máy Q1"); eq(await p2.ev("CAPS.length"), 0, "máy Q2 không nhận");
  eq((await s.post("/api/set", { c: "capital", id: "z", data: { kind: "exp", cat: "Điện", amount: 1, br: "b2", at: 1 } }, z)).status, 403, "chi nhánh tự ghi"); eq((await s.post("/api/set", { c: "capital", id: "z", data: { kind: "cap", amount: 1, br: "b2", at: 1 } }, own)).status, 400, "góp vốn ở chi nhánh");
});
tc("CR-09", "CR-009 D, CR-077", "Cao", "Bảng lương riêng từng chi nhánh; trả rồi không trả trùng", { ...O, given: "Lan làm ở Q1, lương 7.800.000, nghỉ 2 ngày tháng trước", steps: "Q1 → Lương, chấm công → tháng trước → Trả lương; mở lương cửa hàng chính", expect: "Một khoản 7.280.000 của Q1; thẻ báo Đã trả, không còn nút trả; cửa hàng chính không thấy Lan" }, async ({ s, page }) => {
  const m = lui(1), D = SEED(); D.emps = { a: nv("Lan", 7800000, { br: "b1", from: m }) }; D.attend = Object.fromEntries(["01", "02"].map((d) => [`b1__${m}-${d}`, { br: "b1", day: `${m}-${d}`, s: { a: 1 }, c: { a: 1 }, t: {}, at: 1 }]));
  const { own } = await shop(s, SALES, D), o = await vao(page, own);
  await o.run(async () => { await T.until(() => window.kpLg && Object.keys(kpRaw("emps")).length, 6000, "nhân viên"); __ev("BRT='cost';brView('b1')"); await T.sel('[data-cncapnew="sal"]'); await T.until(() => T.q("#kplgw .lge"), 4000, "bảng lương"); });
  await mo(o, "b1", "luong", m); await bam(o, "Lan", "pay"); await xong(o);
  eq(s.list("capital").map((x) => [x.br, x.amount, x.emp, x.cat]), [["b1", 7280000, "Lan", "Lương nhân viên"]], "khoản lương"); const t = await the(o, "Lan"); eq(t.st, "Đã trả lương", "thẻ"); eq(await o.run(() => T.qa(`#kplgw .lge [data-lg="mo"][data-k="pay"]`).length), 0, "không còn nút trả");
  await o.run(async () => { __ev("close()"); kpLg.mo("", "luong"); await T.until(() => T.q("#kplgw"), 4000, "cửa hàng chính"); await T.sl(200); }); eq(await the(o, "Lan"), null, "cửa hàng chính");
});
tc("CR-10", "CR-009 C3", "Vừa", "Phí chuyển hàng tính cho chi nhánh nhận; sửa nơi chịu, lọc theo nơi ở Vốn và chi phí", { ...O, given: "Một khoản phí chuyển hàng của phiếu nhận Q1, một khoản điện của cửa hàng chính", steps: "Xem chi phí Q1; đổi khoản điện sang Q2; lọc Q2", expect: "Phí nằm ở Q1; điện nằm ở Q2; danh sách lọc còn 1 khoản" }, async ({ s, page }) => {
  const D = SEED(); D.capital = { f1: { kind: "exp", cat: "Chuyển hàng chi nhánh", amount: 30000, paid: true, bmove: "a1", at: T0 + 9000, by: "x" }, e1: { kind: "exp", cat: "Điện", amount: 200000, paid: true, at: T0 + 9000, by: "x" } };
  const { own } = await shop(s, SALES, D), o = await vao(page, own);
  const r = await o.run(async () => { __ev("BRT='cost';brView('b1')"); await T.sl(200); const a = T.text("#brtv"); __ev("close()"); await T.sl(50); __ev("close();capForm('exp',{id:'e1'})"); T.set("#icbr", "b2"); await T.sel("#sh [data-icok]"); await T.asks(3, 800); await T.sl(500); return a; });
  yes(/30\.000 đ ?chi phí/.test(r), r.slice(0, 300)); eq([s.all("capital").e1.br, s.all("capital").f1.br], ["b2", undefined], "đổi nơi");
  const l = await o.run(async () => { __ev("show('phieu');setType('inv');IV.tab='cap';RG.iv={d:0};renderInv()"); await T.sl(300); const n = T.qa("#ilist [data-ivd]").length; T.set("#cncapf", "b2"); await T.sl(300); return [n, T.qa("#ilist [data-ivd]").length, T.text("#ilist [data-ivd]")]; });
  eq([l[0], l[1]], [2, 1], "lọc"); yes(/Cửa hàng Q2/.test(l[2]), l[2]);
});
// Vốn thực tế sau khi trả hết nợ NCC, tồn quỹ, nợ NCC s1, tồn kho chính, giá vốn mã, tồn Q1
const TIEN = "(()=>[Math.round(vtData().all-vtData().nccH),tqData(Date.now()).all,balance('s1'),total(P['AO-01']),P['AO-01'].cost,brSum(brStock('b1')['AO-01'])])()";
const NCC = () => { const D = SEED(); D.partners.s1 = { kind: "supplier", name: "NCC Vải Hà", phone: "0909", createdAt: 1 }; D.moves.n0 = { type: "in", reason: "", partner: "s1", lines: L(1, { unit: 50000, cost: 50000 }), by: "x", at: T0 - 9000 }; D.moves.n9 = { type: "out", reason: "store", partner: "kc", lines: L(1, { unit: 200000 }), by: "x", at: T0 - 8000 }; return D; };
const nhap = async (o) => {
  __ev("close();BRT='stock';brView('b1')"); await T.sl(150); await T.sel('#sh [data-bnew="buy"]'); await T.sl(200); T.set("#bsq", "AO-01"); await T.sl(150); await T.sel('#sh [data-bsadd="AO-01"]'); await T.sl(100);
  const gia = T.q('#sh [data-bsp="AO-01"]').value; T.set([...document.querySelectorAll('#sh [data-bq="AO-01"]')].find((x) => x.dataset.k === "Đen__S"), o.q); await T.sel("#sh [data-bsok]"); await T.sl(200); const chan = [T.toasts.at(-1)?.s];
  await T.sel("#cnsup"); await T.until(() => T.q("#sh2 [data-s]"), 4000, "danh sách NCC"); const ds = T.text("#sh2"); T.q('#sh2 [data-s="s1"]').click(); await T.sl(200);
  await T.sel("#sh [data-bsok]"); await T.sl(200); chan.push(T.toasts.at(-1)?.s); T.set('#sh [data-bsp="AO-01"]', o.p); T.set("#bs-pd", o.paid); await T.sel("#sh [data-bsok]"); await T.until(() => T.q("#ov2.on #sh2 [data-y]"), 3000, "kiểm tra"); const kt = T.text("#sh2"); T.q("#sh2 [data-y]").click(); await T.until(() => T.q("#cnbuy"), 5000, "phiếu nhập"); return { gia, chan, ds, kt, ph: T.text("#sh") };
};
tc("CR-11", "CR-009 F", "Cao", "Chi nhánh nhập hàng nhà cung cấp: tồn, nợ, tồn quỹ, giá vốn đúng, Vốn thực tế không đổi", { ...O, given: "Tài khoản Cửa hàng chi nhánh Q1 được tích quyền nhập hàng, không xem lãi", steps: "Nhập 10 cái giá 100.000, trả 400.000; bán hết hàng cũ rồi bán 1 cái; hủy khi đã bán; sửa giá; bỏ phiếu bán rồi hủy", expect: "Tồn Q1 +10, quỹ −400.000, nợ +600.000, Vốn thực tế giữ nguyên, kho chính không đổi; giá vốn cái vừa bán 100.000; hủy bị chặn khi đã bán" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, NCC()), a = await mkAcc(s.base, own, { user: "cnq1", role: "branch", br: "b1" }), up = await s.post("/api/accounts/update", { uid: a.uid, rights: { ...s.all("staff")[a.uid].rights, b_in: true, r_profit: false } }, own); eq(up.status, 200, "tích quyền");
  const o = await vao(page, own), p = await vao(page, a.cookie), t0 = await o.ev(TIEN), r = await p.run(nhap, { q: 10, p: 100000, paid: 400000 });
  eq(r.gia, "", "không gợi ý giá bán"); yes(/Chọn nhà cung cấp/.test(r.chan[0]) && /giá/.test(r.chan[1]), r.chan.join(" | ")); yes(/NCC Vải Hà/.test(r.ds) && !/0909|50\.000/.test(r.ds), "chỉ thấy tên: " + r.ds); yes(/Còn nợ NCC Vải Hà 600\.000/.test(r.kt), r.kt); yes(/NCC Vải Hà.*1\.000\.000.*400\.000.*600\.000/.test(r.ph), r.ph);
  const m = s.list("bmoves").find((x) => x.buy); await o.run((i) => T.until(() => __ev(`MV.some(m=>m.id==='${i}')&&BM.some(m=>m.id==='${i}')&&PY.some(y=>y.move==='${i}')`), 5000, "máy chủ shop nhận"), m.id);
  const t1 = await o.ev(TIEN); eq(t1, [t0[0], t0[1] - 400000, t0[2] === 0 ? 0 : t1[2], t0[3], t0[4], t0[5] + 10], "vốn, quỹ, kho chính, giá vốn mã, tồn Q1"); eq(Math.abs(t1[2] - t0[2]), 600000, "nợ NCC");
  eq(await p.ev("[MV.length,PY.length,Object.values(PA).some(x=>x.kind!=='customer')]"), [0, 0, false], "máy chi nhánh không có phiếu mua, thanh toán, nhà cung cấp");
  const cu = t0[5], ban = (id, q, at) => s.post("/api/set", { c: "bmoves", id, data: { ...bm("b1", "out", q, 0, { partner: "k1", l: { unit: 250000 } }), at } }, own);
  eq((await ban("s1", cu, Date.now())).status, 200, "bán hàng cũ"); eq((await ban("s2", 1, Date.now() + 5)).status, 200, "bán 1 cái lô mới"); await o.run(() => T.until(() => __ev("BM.some(m=>m.id==='s2')"), 4000, "phiếu bán"));
  eq(await o.ev("lcost(BM.find(m=>m.id==='s2').lines[0],BM.find(m=>m.id==='s2'))"), 100000, "giá vốn cái vừa bán");
  const h = await p.run(async (i) => { await T.until(() => __ev("BM.some(m=>m.id==='s2')"), 4000, "phiếu bán"); __ev(`brDoc('${i}')`); await T.sel("[data-cnbx]"); await T.asks(3, 800); await T.sl(600); return T.toasts.at(-1)?.s; }, m.id); yes(/Không hủy được/.test(h), h);
  await p.run(async (i) => { __ev(`brDoc('${i}')`); await T.sel("[data-cnbed]"); await T.sl(250); T.set('#sh [data-bsp="AO-01"]', 90000); await T.sel("#sh [data-bsok]"); await T.asks(3, 800); await T.sl(700); }, m.id);
  eq([s.all("moves")[m.id].lines[0].unit, s.all("bmoves")[m.id].lines[0].cost, s.list("payments").filter((y) => y.move === m.id).map((y) => y.amount)], [90000, 90000, [400000]], "đã sửa giá");
  for (const i of ["s1", "s2"]) eq((await s.post("/api/update", { c: "bmoves", id: i, data: { status: "deleted" } }, own)).status, 200, "bỏ phiếu bán " + i);
  await p.run(async (i) => { await T.until(() => __ev("!BM.some(m=>m.id==='s2'&&m.status!=='deleted')"), 4000, "bỏ phiếu bán"); __ev(`brDoc('${i}')`); await T.sel("[data-cnbx]"); await T.asks(3, 800); await T.until(() => /Đã hủy/.test(T.text("#cnbuy")), 4000, "đã hủy"); }, m.id);
  await o.run((i) => T.until(() => __ev(`!MV.some(m=>m.id==='${i}')`), 4000, "hủy"), m.id); eq(await o.ev(TIEN), t0, "hủy xong mọi số về như cũ");
  const l = s.list("logs").at(-1); eq([l.kind, l.data.move.id, !!l.why], ["move", m.id, true], "nhật ký hủy có lý do");
});
tc("CR-88", "CR-088", "Cao", "Chủ shop hủy phiếu nhập ở chi nhánh khi hàng đã bán bớt: hỏi lại, tồn âm màu đỏ, nợ và quỹ về như chưa nhập", { ...O, given: "Q1 nhập 10 cái giá 100.000 đã trả 400.000, rồi bán hết tồn cũ và 4 cái của phiếu", steps: "Tài khoản Q1 hủy; Chủ shop hủy: Quay lại, rồi Vẫn hủy", expect: "Q1 bị chặn. Chủ shop thấy câu hỏi nêu mã, số còn; Quay lại thì phiếu còn nguyên; Vẫn hủy thì tồn Q1 −4, quỹ, nợ NCC về như cũ; giá vốn hàng đã bán giữ 100.000" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, NCC()), a = await mkAcc(s.base, own, { user: "cnq1", role: "branch", br: "b1" }), R = s.all("staff")[a.uid].rights; eq((await s.post("/api/accounts/update", { uid: a.uid, rights: { ...R, b_in: true, o_cancel: true } }, own)).status, 200, "tích quyền");
  const o = await vao(page, own), p = await vao(page, a.cookie), t0 = await o.ev(TIEN);
  eq((await s.post("/api/nhapcn", { a: "save", id: "nx", br: "b1", sup: "s1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10, unit: 100000 }], paid: 400000, method: "cash" }, own)).status, 200, "nhập");
  eq((await s.post("/api/set", { c: "bmoves", id: "sx", data: { ...bm("b1", "out", t0[5] + 4, 0, { partner: "k1", l: { unit: 250000, cost: 100000 } }), at: Date.now() } }, own)).status, 200, "bán");
  const cho = (q) => q.run(() => T.until(() => __ev("BM.some(m=>m.id==='sx')&&BM.some(m=>m.id==='nx')"), 5000, "phiếu")); await cho(o); await cho(p);
  const h = await p.run(async () => { __ev("brDoc('nx')"); await T.sel("[data-cnbx]"); await T.asks(3, 800); await T.sl(600); return T.toasts.at(-1)?.s; }); yes(/Không hủy được/.test(h), h);
  const hoi = () => o.run(async () => { __ev("close()"); __ev("brDoc('nx')"); await T.sel("[data-cnbx]"); await T.until(() => T.q("#ov2.on #sh2 [data-y]"), 3000, "hỏi hủy"); T.q("#sh2 [data-y]").click(); await T.until(() => T.q("#ov2.on #sh2 [data-y]") && /Vẫn hủy/.test(T.text("#sh2")), 5000, "hỏi vẫn hủy"); return T.text("#sh2"); });
  yes(/AO-01 Đen size S \(còn 6\)/.test(await hoi()), "câu hỏi"); if (process.env.SHOT) await o.shot(`${process.env.SHOT}/cn-van-huy.png`); await o.run(async () => { T.q("#sh2 [data-n]").click(); await T.sl(400); }); eq(s.all("bmoves").nx.status, undefined, "quay lại không hủy");
  await hoi(); await o.run(async () => { T.q("#sh2 [data-y]").click(); await T.sl(300); await T.asks(3, 800); await T.until(() => /Đã hủy/.test(T.text("#cnbuy")), 5000, "đã hủy"); });
  const t1 = await o.ev(TIEN); eq([t1[1], t1[2], t1[3], t1[4], t1[5]], [t0[1], t0[2], t0[3], t0[4], -4], "quỹ, nợ NCC, kho chính, giá vốn mã, tồn Q1");
  eq(await o.ev("lcost(BM.find(m=>m.id==='sx').lines[0],BM.find(m=>m.id==='sx'))"), 100000, "giá vốn hàng đã bán"); const am = await o.run(async () => { __ev("close();BRT='stock';brView('b1')"); await T.sl(400); const L = T.qa("#brtv *").filter((x) => !x.children.length && /^[−-]4( cái)?$/.test(x.textContent.trim()) && x.offsetParent); L[0]?.scrollIntoView({ block: "center" }); await T.sl(200); return L.map((x) => getComputedStyle(x).color); }); if (process.env.SHOT) await o.shot(`${process.env.SHOT}/cn-am.png`);
  yes(((c) => { const [r, g, b] = (c || "0,0,0").match(/\d+/g).map(Number); return r > 150 && g < 80 && b < 80; })(am.at(-1)), "tồn của mã màu đỏ: " + am.join(" | "));
});
tc("CR-12", "CR-009 F1", "Cao", "Quyền Chi nhánh nhập hàng nhà cung cấp mặc định tắt, server chặn", { ...O, given: "Tài khoản Q1 mới tạo; Q2 được tích quyền", steps: "Q1 mở trang chủ, gửi thẳng lệnh nhập; Q2 gửi lệnh cho Q1; ghi thẳng, sửa thẳng phiếu", expect: "Không có nút; mọi lệnh bị từ chối, dữ liệu không đổi; máy không có quyền không nhận giá nhập, tên nhà cung cấp" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, NCC()), q1 = await mkAcc(s.base, own, { user: "cnq1", role: "branch", br: "b1" }), ck = q1.cookie, z = await mkAcc(s.base, own, { user: "cnq2", role: "branch", br: "b2" }), p = await vao(page, ck);
  eq((await s.post("/api/accounts/update", { uid: z.uid, rights: { ...s.all("staff")[z.uid].rights, b_in: true } }, own)).status, 200, "tích quyền Q2");
  eq([s.all("staff")[q1.uid].rights.b_in, (await s.post("/api/accounts/update", { uid: q1.uid, rights: { ...s.all("staff")[q1.uid].rights, r_profit: false } }, own)).status], [false, 200], "mặc định tắt; Q1 không xem lãi");
  eq(await p.run(async () => { await T.until(() => T.q("#brw .cnnav"), 5000, "menu"); return !!T.q('[data-bnew="buy"]'); }), false, "không có nút");
  const b = { a: "save", id: "nq", br: "b1", sup: "s1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 3, unit: 70000 }], paid: 0, method: "cash" }, P = (x, c) => s.post("/api/nhapcn", x, c).then((r) => r.status);
  eq([await P(b, ck), await P(b, z.cookie), s.list("bmoves").some((m) => m.buy)], [403, 403, false], "server từ chối"); eq(await P(b, own), 200, "Admin nhập cho Q1");
  await p.run(() => T.until(() => __ev("BM.some(m=>m.id==='nq')"), 4000, "phiếu tới máy Q1")); eq(await p.ev("(()=>{const m=BM.find(m=>m.id==='nq');return [m.sup??null,m.supName??null,m.lines[0].unit??null,m.lines[0].cost??null,m.lines[0].qty]})()"), [null, null, null, null, 3], "máy Q1 chỉ thấy số lượng");
  const w = (c, d, k = own) => s.post("/api/update", { c, id: "nq", data: d }, k).then((r) => r.status);
  eq([await w("moves", { note: "x" }), await w("bmoves", { note: "x" }), await w("bmoves", { note: "x" }, ck), (await s.post("/api/transfer", { a: "cancel", id: "nq", st: "done", reason: "x" }, own)).status], [409, 409, 409, 409], "chỉ ghi qua đường riêng");
  eq([s.all("moves").nq.toBr, s.all("moves").nq.partner], ["b1", "s1"], "phiếu mua ở sổ chung");
});
tc("CR-13", "CR-009 F", "Vừa", "Phiếu nhập NCC của chi nhánh ở cửa hàng chính: Sửa phiếu mở đúng phiếu chi nhánh; form không tràn ở 360 px", { ...O, given: "Admin, Q1 có một phiếu nhập NCC", steps: "Mở phiếu ở danh sách của cửa hàng chính, bấm Sửa phiếu; mở form nhập ở 360 px", expect: "Mở phiếu ở chi nhánh; form không tràn, nút cao từ 44 px" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, NCC()); eq((await s.post("/api/nhapcn", { a: "save", id: "nq", br: "b1", sup: "s1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 3, unit: 70000 }], paid: 0 }, own)).status, 200, "nhập");
  const p = await page({ cookie: own, vp: "360" }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&MV.some(m=>m.id==='nq')"), 8000, "app"));
  const r = await p.run(async () => { __ev("viewOrder('nq')"); await T.sl(200); const a = T.text("#sh"); await T.sel("[data-edm]"); await T.asks(2, 400); await T.until(() => T.q("#cnbuy"), 3000, "phiếu chi nhánh"); const c1 = document.documentElement.scrollWidth > innerWidth + 1; await T.sel("[data-cnbed]"); await T.sl(300); return [a, c1, document.documentElement.scrollWidth > innerWidth + 1, T.q("#cnsup").offsetHeight >= 44, T.q('#sh [data-bsp="AO-01"]').value, T.text("#cnsup")]; });
  yes(/Nhập thẳng vào Cửa hàng Q1/.test(r[0]), r[0].slice(0, 300)); eq(r.slice(1, 5), [false, false, true, "70.000"], "tràn, tràn, nút, giá"); yes(/NCC Vải Hà/.test(r[5]), r[5]);
});
