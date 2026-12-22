// Rút tiền ra khỏi gian hàng (CR-025): trừ tồn quỹ, vào tiền ra của Kết sổ, không đổi lãi, Vốn thực tế giảm và ghi rõ đã rút
import { tc, eq, has, yes, base } from "./tc.mjs";
import { shop, ON, only } from "./c-quyen.mjs";

const AT = Date.now() - 3600e3;
const rut = (id, amount, cat, method = "cash") => [id, { kind: "draw", cat, amount, method, paid: true, note: "", at: AT, by: "demo-owner" }];
const so = (p) => p.ev("(()=>{RCOST=null;const T=Date.now()+1e6,q=tqData(T),f=new Date().setHours(0,0,0,0),k=ksData(f,T),i=invProfit(0,T),v=vtData();return {cash:q.cash,ra:k.cout.cash,lai:Math.round(i.rev-i.cogs-i.loss-capSum(CAPS,'exp')),vt:v.all}})()");
const G = { env: { KAMY_GUARD: "on" }, init: "window.__pinTay=1" };

tc("RT-01", "CR-025", "Cao", "Chủ rút 5.000.000 tiền mặt lý do Chủ lấy lãi: tồn quỹ và Vốn thực tế giảm, Kết sổ có tiền ra, lãi giữ nguyên", { given: "Cửa hàng có hàng, chưa rút lần nào", steps: "Báo cáo → Tồn quỹ → Rút tiền → 5.000.000, Tiền mặt, Chủ lấy lãi → Lưu; mở Vốn thực tế", expect: "Tiền mặt −5.000.000, Kết sổ tiền ra +5.000.000, lãi không đổi, Vốn thực tế −5.000.000 và có dòng Đã rút 5.000.000", seed: base() }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "dữ liệu"));
  const a = await so(p);
  await p.run(async () => { __ev("tqView()"); await T.sl(250); await T.sel("#sh [data-tqrut]"); await T.sl(250); T.set("#ica", 5000000); await T.sel("#icm [data-m=cash]"); await T.sel('#iccs [data-cc="Chủ lấy lãi"]'); await T.sel("#sh [data-icok]"); await T.sl(500); });
  const b = await so(p);
  eq([b.cash - a.cash, b.ra - a.ra, b.lai - a.lai, b.vt - a.vt], [-5000000, 5000000, 0, -5000000], "tiền mặt, kết sổ tiền ra, lãi, vốn thực tế");
  eq(await p.ev("CAPS.filter(x=>x.kind==='draw').map(x=>[x.cat,x.amount,x.method])"), [["Chủ lấy lãi", 5000000, "cash"]], "khoản đã ghi");
  has(await p.run(async () => { __ev("close();vtView()"); await T.sl(400); return T.n(document.querySelector("#sh")); }), /Đã rút[^0-9]*5\.000\.000/, "dòng Đã rút trong Vốn thực tế");
});
tc("RT-02", "CR-025", "Vừa", "Lịch sử rút tìm được theo lý do, có tổng theo từng lý do", { given: "Đã rút 1.000.000 và 2.000.000 lý do Chủ lấy lãi, 500.000 lý do Cho mượn", steps: "Phiếu → Vốn và chi phí; gõ tìm Chủ lấy lãi", expect: "Bảng tổng có Rút tiền · Chủ lấy lãi 3.000.000 và Cho mượn 500.000; tìm theo lý do chỉ còn hai khoản Chủ lấy lãi", seed: { ...base(), capital: Object.fromEntries([rut("r1", 1000000, "Chủ lấy lãi"), rut("r2", 2000000, "Chủ lấy lãi"), rut("r3", 500000, "Cho mượn")]) } }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("CAPS.length===3"), 8000, "dữ liệu"));
  const t = await p.run(async () => { __ev("show('phieu');setType('inv');IV.tab='cap';renderInv()"); await T.sl(400); return T.n(document.querySelector("#ilist")); });
  has(t, /Rút tiền\s*Chủ lấy lãi\s*3\.000\.000/, "tổng Chủ lấy lãi"); has(t, /Rút tiền\s*Cho mượn\s*500\.000/, "tổng Cho mượn"); has(t, /3\.500\.000\s*đ\s*rút tiền/i, "ô tổng rút tiền");
  eq(await p.run(async () => { __ev("invCaps(norm('Chủ lấy lãi'))"); await T.sl(200); return T.n(document.querySelector("#ilist")).includes("Cho mượn"); }), false, "lọc theo lý do vẫn còn Cho mượn");
});
tc("RT-03", "CR-025", "Cao", "Sửa khoản rút phải có mật mã và lý do", { ...G, given: "Đã rút 1.000.000, đã đặt mật mã", steps: "Mở khoản rút → sửa thành 1.200.000 → Lưu; gọi thẳng server không có vé", expect: "Hỏi mật mã và lý do trước khi lưu; điền đúng thì lưu 1.200.000; server không có vé trả 428", seed: { ...base(), capital: Object.fromEntries([rut("r1", 1000000, "Chủ lấy lãi")]) } }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("CAPS.length===1"), 8000, "dữ liệu"));
  eq((await s.raw("/api/update", { c: "capital", id: "r1", data: { amount: 1 } })).status, 428, "server không có vé");
  await p.run(async () => { __ev("capForm('draw',{id:'r1'})"); await T.sl(250); T.set("#ica", 1200000); await T.sel("#sh [data-icok]"); await T.until(() => T.q("#kppin"), 3000, "hộp mật mã"); T.pin(); await T.until(() => !T.q("#kppin"), 3000, "hộp đóng"); await T.sl(500); });
  eq(s.all("capital").r1.amount, 1200000, "số đã lưu");
});
tc("RT-04", "CR-025", "Cao", "Nhân viên không rút được tiền, kể cả người có quyền ghi vốn, chi phí", { ...ON, raw: true, given: "Nhân viên Bán hàng có thêm quyền ghi vốn, chi phí", steps: "Mở Tồn quỹ và form ghi khoản; gọi thẳng server ghi khoản rút", expect: "Không có nút Rút tiền; server trả 403; khoản chi phí thường vẫn ghi được" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "i_view", "i_edit", "r_view", "r_profit"));
  const p = await page({ cookie: nv }); await p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "dữ liệu"));
  eq(await p.run(async () => { __ev("capForm('exp')"); await T.sl(250); const a = !!T.q('#ick [data-k="draw"]'); __ev("close();tqView()"); await T.sl(250); return [a, !!T.q("#sh [data-tqrut]")]; }), [false, false], "nút Rút tiền trong form, trong Tồn quỹ");
  const ghi = (kind) => s.post("/api/set", { c: "capital", id: "x" + kind, data: { kind, cat: "Khác", amount: 1000, method: "cash", paid: true, at: Date.now() } }, nv);
  eq([(await ghi("draw")).status, (await ghi("exp")).status], [403, 200], "rút tiền, chi phí thường");
});
