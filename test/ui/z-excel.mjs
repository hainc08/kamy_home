// Nút Xuất Excel ở mọi mục có Xuất PDF và ở các danh sách khác (CR-074)
import { tc, eq, yes, has } from "./tc.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
import { D } from "./z-socai.mjs";
const DL = "window.__dl=[];(function w(){const c=window.claude;if(!c||!c.use)return setTimeout(w,5);const u=c.use;c.use=async n=>{const r=await u(n);return n==='downloads'?{save:async o=>{window.__dl.push({name:o.filename,size:o.data.size})}}:r}})()";
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded&&!!P['AO-01']") && window.kpXls, 9000, "dữ liệu"));
const G = (o = {}) => ({ init: DL, ms: 120000, seed: D(), ...o });
// Mở màn bằng lệnh, bấm nút Excel trong phần tử, trả nội dung đã xuất
const xuat = (p, ma, sel = "[data-xl],[data-xlt]") => p.run(async (ma, sel) => {
  __ev("sheetDirty=false;close();show('kho')"); T.qa(".kpov.on").forEach((x) => x.remove()); await T.sl(80); __ev(ma + ";0"); await T.sl(450);
  const r = T.q("#ov.on") ? T.q("#sh") : T.q("main>section.on"); if (!T.qa(sel, r).length) { T.q(".gdvk", r)?.click(); await T.sl(80); } const b = T.qa(sel, r).filter((x) => x.dataset.xl != null || x.dataset.xlt != null)[0]; if (!b) return { loi: "không có nút Excel", pdf: T.qa("button", r).filter((x) => /Xuất PDF/.test(x.textContent)).length };
  const n = __dl.length; kpXls.cuoi = null; b.click(); await T.until(() => __dl.length > n || /chưa có số liệu|Chưa xuất/.test(T.toasts.at(-1)?.s || ""), 15000, "file"); return { ten: __dl.at(-1)?.name, c: kpXls.cuoi, h: b.getBoundingClientRect().height, tb: T.toasts.at(-1)?.s };
}, ma, sel);
const MAN = { "Đơn hàng": "show('don')", "Khách": "show('khach')", "Thu chi": "show('tien')", "Báo cáo": "show('baocao')", "Bàn giao": "show('chat')", "Nhân viên": "show('nhanvien')", "Sản xuất": "show('phieu');setType('prod');PRD.tab='all';renderProd()", "Nhà may": "RG.mp={d:0};show('phieu');setType('prod');PRD.tab='may';renderProd()", "Vải": "fabHub('ton')", "Từng cây vải": "fabHub('cay')",
  "Tổng quan": "show('phieu');setType('inv');IV.tab='all';renderInv()", "NVL": "show('phieu');setType('inv');IV.tab='mat';renderInv()", "Giá thành": "show('phieu');setType('inv');IV.tab='cost';renderInv()", "Kết sổ": "ksView()", "Mã hàng": "openProduct('AO-01')", "Hàng hỏng": "dmgView()", "Tồn quỹ": "tqView()", "Tổng công nợ": "debtAll()", "Khách đang nợ": "dbList('customer')", "Báo cáo cắt": "fcView()", "Chi nhánh": "brHub?.()" };
const K = Object.entries(MAN).filter(([k]) => k !== "Chi nhánh");
for (const [n, gd] of [["a", 1], ["b", 0]]) for (const i of [0, 1]) tc("EXC-01" + n + (i + 1), "CR-074", "Cao", `Mỗi màn có nút Xuất Excel, bấm ra file .xlsx có số liệu (${gd ? "giao diện mới" : "giao diện cũ"}, phần ${i + 1}/2)`, { ...G(gd ? { env: { KAMY_GD: "moi" }, gd: 1 } : { env: { KAMY_GD: "cu" } }), vp: i ? "pc" : "phone", given: "Shop đủ dữ liệu", steps: "Mở từng màn, bấm Xuất Excel", expect: "Lưu một file .xlsx, không ra PDF" }, async ({ p }) => {
  await san(p); const bad = [];
  for (const [ten, ma] of K.filter((_, x) => x % 2 === i)) { const r = await xuat(p, ma); if (r.loi) bad.push(ten + ": " + JSON.stringify(r)); else if (!r.c?.sheets?.length || !/\.xlsx$/.test(r.ten || "") || !/Đã lưu file Excel/.test(r.tb)) bad.push(ten + ": " + JSON.stringify([r.ten, r.tb, r.c?.sheets?.length])); else if (process.env.XEM) console.log(ten, r.ten, JSON.stringify(r.c.sheets.map((s) => [s.name, s.rows.length, s.rows.slice(0, 3)])).slice(0, 500)); }
  eq(bad, [], "màn lỗi");
});
tc("EXC-02", "CR-074", "Cao", "Số trong file đúng: tồn từng ô, tiền vốn, công nợ khách; số điện thoại giữ số 0; theo đúng mã đang tìm", { ...G({ env: { KAMY_GD: "moi" }, gd: 1 }), given: "Kho nhiều mã", steps: "Xuất Kho, xuất Khách; tìm AO-01 rồi xuất lại", expect: "Khớp số của app" }, async ({ p }) => {
  await san(p); const kho = "show('kho');window.kpGd&&kpGd.mode('kho');$('#q').value='';renderKho()";
  const nut = "#gdkho0,#v-kho [data-xl]"; const lay = async (ma) => p.run(async (ma) => { __ev(ma + ";0"); await T.sl(400); const n = __dl.length; document.querySelector("#v-kho .krow3 [data-xl]").click(); await T.until(() => __dl.length > n, 15000, "file"); return kpXls.cuoi.sheets[0].rows; }, ma);
  const R = await lay(kho), A = await p.ev("Object.values(P).reduce((a,p)=>a+Object.values(p.stock||{}).reduce((x,v)=>x+(+v||0),0),0)"); eq(R[0].slice(0, 5), ["Mã", "Tên hàng", "Màu", "Size", "Tồn"], "tiêu đề"); eq(R.slice(1).reduce((a, r) => a + r[4], 0), A, "tổng tồn"); yes(R[0].includes("Giá vốn"), "có giá vốn");
  const F = await lay(kho.replace("value=''", "value='AO-01'")); eq([...new Set(F.slice(1).map((r) => r[0]))], ["AO-01"], "theo ô tìm");
  const k = await xuat(p, "show('khach')", "[data-xl]"), L = k.c.sheets[0].rows, c = L[0].length - 1; const app = await p.ev("Object.entries(PA).filter(([,x])=>x.kind==='customer').map(([i,x])=>[x.name,Math.round(x.branch?brBal(x.branch,i):balance(i))]).sort()"); eq(L.slice(1).map((r) => [r[1], r[c]]).sort(), app, "công nợ khách"); yes(L.slice(1).filter((r) => r[2]).every((r) => typeof r[2] === "string"), "số điện thoại là chữ");
  eq(await p.ev("[exVal('0901234567'),exVal('1.250.000 đ'),exVal('−5'),exVal('+300.000 đ'),exVal('0'),exVal('0,5'),exVal('8934567890123')]"), ["0901234567", 1250000, -5, 300000, 0, 0.5, "8934567890123"], "đổi số");
});
tc("EXC-03", "CR-074", "Cao", "Không có quyền Xuất file thì không có nút; không có quyền Xem giá vốn thì file không có cột giá vốn", { ...ON, raw: true, init: DL, ms: 90000, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, given: "Hai nhân viên", steps: "Mở Kho, Đơn hàng", expect: "Đúng quyền" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "k_view", "o_view", "x_pdf"), D()), p = await page({ cookie: nv, init: DL }); await san(p);
  const r = await p.run(async () => { show("kho"); await T.sl(500); document.querySelector("#v-kho .krow3 [data-xl]").click(); await T.until(() => kpXls.cuoi, 9000, "xuất"); return kpXls.cuoi.sheets[0].rows[0]; }); yes(!r.some((x) => /vốn/i.test(x)), "cột giá vốn: " + r);
});
tc("EXC-04", "CR-074", "Cao", "Nhân viên không có quyền Xuất file không thấy nút Excel nào", { ...ON, raw: true, ms: 90000, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, given: "Nhân viên bán hàng", steps: "Mở Kho, Đơn, Khách, công nợ", expect: "Không có nút" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "k_view", "o_view"), D()), p = await page({ cookie: nv }); await san(p);
  eq(await p.run(async () => { let n = 0; for (const c of ["show('kho')", "show('don')", "show('khach')", "dbList('customer')", "viewOrder(MV[0].id)"]) { try { __ev(c + ";0"); } catch {} await T.sl(400); n += T.qa("[data-xl],[data-xlt]").length; } return n; }), 0, "số nút");
});
tc("EXC-05", "CR-074", "Cao", "Bấm Xuất Excel xong thì Xuất PDF vẫn ra PDF; phiếu bán xuất Excel đủ dòng hàng", { ...G({ env: { KAMY_GD: "moi" }, gd: 1 }), given: "Một phiếu bán", steps: "Mở phiếu, Xuất Excel, rồi Xuất PDF", expect: "Mỗi nút ra đúng loại file" }, async ({ p }) => {
  await san(p); const r = await xuat(p, "viewOrder(MV.find(m=>m.type==='out').id)"); has(JSON.stringify(r.c?.sheets), /AO-01/, "dòng hàng"); has(await p.run(async () => { const n = __dl.length; T.q("#sh [data-pdfsh]").click(); await T.until(() => __dl.length > n, 30000, "pdf"); return __dl.at(-1).name; }), /\.pdf$/, "PDF"); if (process.env.SHOT) for (const [n, m] of [["phieu", "viewOrder(MV[0].id)"], ["don", "close();show('don')"], ["kho", "show('kho');kpGd.mode('kho')"], ["no", "dbList('customer')"], ["sap", "close();show('phieu');setType('pick')"]]) { await p.run(async (m) => { __ev(m + ";0"); await T.sl(500); }, m); await p.shot(`${process.env.SHOT}/ex-${n}.png`); }
});
