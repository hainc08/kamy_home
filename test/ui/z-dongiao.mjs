// Đơn giao từ phiếu sắp hàng: người giao chốt số thực tế, cửa hàng xác nhận cuối (CR-012)
import { tc, eq, has, yes, base, stock as st } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, only } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => ({ ...base(), branches: { b1: { name: "Q1", createdAt: 1 } } }); // AO-01 Đen S 10, M 20
async function team(s, n = 1) {
  const { own } = await shop(s, null, SEED()), g = await mkAcc(s.base, own, { user: "giao1", name: "Tuấn giao", role: "ship" });
  return { own, g, g2: n > 1 ? await mkAcc(s.base, own, { user: "giao2", name: "Hải giao", role: "ship" }) : null };
}
const viec = async (page, ck) => { const a = await page({ raw: true, cookie: ck }); await a.goto(); await a.run(() => T.until(() => T.q('[data-tab="kho"]'), 6000, "trang việc")); return a; };
const app = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']") && !!window.kpGh, 8000, "app")); return p; };
const so = (p) => p.ev("(()=>{const v=vtData();return {net:v.net,ban:MV.filter(m=>m.type==='out').length,kho:P['AO-01'].stock['Đen__S'],giao:kpGh.total('AO-01')}})()");
// Phiếu sắp hàng đã giao cho giao1, ghi thẳng qua server
const pick = async (s, t, o = {}) => { const id = o.id || "pk1", r = await s.post("/api/set", { c: "picks", id, data: { partner: "k1", br: "", reason: "store", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10 }], note: "gọi trước khi tới", status: "open", by: "x", byName: "Chủ", at: Date.now(), ...o, giao: t.g.uid } }, t.own); eq(r.status, 200, "lập phiếu: " + JSON.stringify(r.body)); return id; };
const v = (s, id) => { const k = s.list("picks").find((x) => x.id === id); return +k.editedAt || +k.at; };
const xong = async (s, t, id, qty = 8) => { const r = await s.post("/api/viec/giao", { a: "done", id, v: v(s, id), lines: [{ code: "AO-01", color: "Đen", size: "S", qty }] }, t.g.cookie); eq(r.status, 200, "người giao hoàn thành: " + JSON.stringify(r.body)); };
const huy = async (s, t, id) => eq((await s.post("/api/viec/giao", { a: "cancel", id, v: v(s, id), reason: "Hết hàng" }, t.g.cookie)).status, 200, "người giao xin hủy");
const mo = (p, re) => p.run(async (re) => { __ev("close()"); __ev("show('home')"); const b = await T.until(() => T.q("#kpxgiao"), 6000, "thanh báo đơn giao"); if (!new RegExp(re).test(T.n(b))) throw new Error(T.n(b)); b.click(); await T.until(() => T.q("#kpghl [data-ghid]"), 4000, "danh sách"); T.q("#kpghl [data-ghid]").click(); await T.until(() => T.q("#kpgh"), 4000, "đơn giao"); return T.text("#kpgh"); }, re);

tc("DG-01", "CR-012 nghiệm thu 1, 2, 3", "Cao", "Phiếu trở hàng 10 cái cho khách hiện ngay ở máy người giao; giao 8 thì kho trừ 8; chủ shop xác nhận mới thành đơn bán", { ...O, given: "AO-01 Đen S còn 10, có một tài khoản giao hàng", steps: "Lưu phiếu trở hàng 10 cái cho khách; người giao mở đơn, sửa 8, Hoàn thành; chủ shop bấm thanh báo, giá 180.000, khách trả 0, Xác nhận", expect: "Sau khi lưu: kho 10. Sau khi giao: kho 2, đang giao khách 8, chưa có đơn bán, vốn không đổi. Sau xác nhận: một đơn bán 8 cái, nợ 1.440.000" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie), p = await app(page, t.own), v0 = await so(p);
  const to = await p.run(async () => {
    __ev("shEdit(null)"); await T.sl(400); __ev("SHIP.tp='k1';SHIP.tb=''"); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), 10); await T.sel("#psave");
    const e = await T.until(() => T.q("#kpgh-to"), 4000, "ô người giao"), x = e.selectedOptions[0].textContent; await T.sel("#sh [data-shok]"); await T.toast(/Đã lưu phiếu trở hàng/); return x;
  });
  has(to, /Tuấn giao/, "một người giao thì chọn sẵn");
  await a.run(() => T.until(() => T.q("[data-don]"), 5000, "đơn hiện ở máy người giao"));
  eq((await so(p)).kho, 10, "kho sau khi lưu phiếu");
  has(await p.ev("kpGh.held('AO-01')"), /Đang giữ cho phiếu: <b>10/, "đang giữ");
  const r = await a.run(async () => {
    let hoi = ""; window.confirm = (x) => { hoi = x; return true; };
    await T.sel('[data-a="gopen"]'); const i = await T.until(() => T.q(".gh input"), 3000, "ô số thực tế"), d = i.value; T.set(i, "8"); await T.sl(100);
    const txt = T.text("main"); await T.sel('[data-a="gdone"]'); await T.until(() => /Chờ chủ shop xác nhận/.test(T.text("main")), 5000, "chờ xác nhận"); return [d, txt, hoi, !!T.q('[data-a="gopen"]')];
  });
  eq([r[0], r[3]], ["10", false], "điền sẵn số cần giao, xong thì không mở lại được"); has(r[1], /Cần giao 10, thực tế 8/, "tổng"); has(r[2], /Cần giao 10, thực tế 8/, "câu hỏi lại");
  yes(!/200\.000|180\.000|100\.000|giá|tiền/i.test(r[1]), "trang việc lộ giá");
  await p.run(() => T.until(() => __ev("kpGh.total('AO-01')===8&&P['AO-01'].stock['Đen__S']===2"), 6000, "đang giao khách 8, kho 2"));
  const v1 = await so(p); eq([v1.kho, v1.giao, v1.ban, v1.net], [2, 8, v0.ban, v0.net], "kho, đang giao, đơn bán, vốn thực tế");
  has(await p.ev("kpTong.line('AO-01')"), /Đang giao khách 8/, "tổng thực tế");
  const x = await mo(p, "Có 1 đơn giao chờ xác nhận, 0 đơn xin hủy"); has(x, /Cần 10 · Thực tế 8/, "số cạnh nhau");
  const k = await p.run(async () => { const o = [T.qa("#kpgh .kpxdiff").length, T.q("#kpgh-pd").value]; T.set(T.q("[data-ghu]"), 180000); await T.sl(100); o.push(T.text("#kpgh-tt"), T.text("#kpgh-no")); await T.sel('[data-gha="confirm"]'); await T.asks(1, 400); await T.toast(/thành đơn bán/); return o; });
  eq(k, [1, "0", "1.440.000 đ", "Khách nợ thêm 1.440.000 đ."], "dòng lệch, khách trả, tiền hàng, nợ");
  const M = s.list("moves").filter((m) => m.type === "out"); eq(M.map((m) => [m.partner, m.lines.map((l) => [l.qty, l.unit])]), [["k1", [[8, 180000]]]], "đơn bán");
  eq([s.list("payments").length, st(s)["Đen__S"], (await so(p)).giao, s.list("picks")[0].status], [0, 2, 0, "done"], "tiền thu, kho, đang giao, phiếu sắp hàng");
  await p.run(async () => { __ev("close()"); __ev("show('home')"); await T.sl(300); if (T.q("#kpxgiao")) throw new Error("thanh báo chưa mất"); });
});

tc("DG-02", "CR-012 nghiệm thu 4, 7", "Cao", "Người giao hủy đơn phải có lý do; chủ shop đồng ý thì kho không đổi, không có đơn bán", { ...O, given: "Đơn giao 10 cái", steps: "Người giao bấm Hủy đơn, gửi khi chưa chọn lý do; chọn Hết hàng rồi gửi; chủ shop Đồng ý hủy", expect: "Chưa có lý do thì không gửi. Đồng ý xong kho vẫn 10, phiếu sắp hàng mất, còn trong nhật ký" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); const a = await viec(page, t.g.cookie), p = await app(page, t.own);
  const e = await a.run(async () => {
    await T.sel('[data-a="gopen"]'); await T.sel('[data-a="gk"]'); await T.sel('[data-a="gcancel"]'); const e = T.text(".e");
    const w = T.q("#gwhy"); w.value = "Hết hàng"; w.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(100); await T.sel('[data-a="gcancel"]'); await T.until(() => /Đang xin hủy/.test(T.text("main")), 5000, "đang xin hủy"); return e;
  });
  has(e, /Chọn lý do/, "câu báo");
  has(await mo(p, "0 đơn giao chờ xác nhận, 1 đơn xin hủy"), /Lý do hủy: Hết hàng/, "lý do");
  await p.run(async () => { await T.sel('[data-gha="agree"]'); await T.asks(1, 400); await T.toast(/Đã hủy đơn/); });
  eq([st(s)["Đen__S"], s.list("moves").filter((m) => m.type === "out").length, s.list("picks").length, s.list("delis")[0].st, s.list("logs").filter((l) => l.kind === "pick").length], [10, 0, 0, "cancel", 1], "kho, đơn bán, phiếu, đơn giao, nhật ký");
});

tc("DG-03", "CR-012 nghiệm thu 5", "Cao", "Chủ shop trả lại đơn đã giao: kho cộng lại, đơn về máy người giao kèm lý do", { ...O, given: "Người giao đã hoàn thành 8 trên 10", steps: "Chủ shop bấm Trả lại, ghi lý do", expect: "Kho về 10; máy người giao hiện lại đơn chờ giao và lý do" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); await xong(s, t, "pk1"); eq(st(s)["Đen__S"], 2, "kho sau khi giao");
  const a = await viec(page, t.g.cookie), p = await app(page, t.own); await mo(p, "Có 1 đơn giao");
  await p.run(async () => { window.__pinTay = 1; await T.sel('[data-gha="back"]'); await T.sel("#kpxwhy [data-ok]"); if (!/Chưa ghi lý do/.test(T.text("#kpxwhy"))) throw new Error("không báo thiếu lý do"); T.set("#kpxw", "đếm lại giúp"); await T.sel("#kpxwhy [data-ok]"); await T.toast(/hàng về kho/); });
  has(await a.run(async () => { await T.until(() => T.q('[data-a="gopen"]'), 5000, "đơn về máy người giao"); return T.text("main"); }), /Shop trả lại: đếm lại giúp/, "lý do");
  eq([st(s)["Đen__S"], await p.ev("kpGh.total('AO-01')")], [10, 0], "kho, đang giao khách");
});

tc("DG-04", "CR-012 C, CR-005", "Cao", "Chủ shop hủy đơn đang chờ xác nhận cần mật mã và lý do; hàng về kho", { ...O, given: "Người giao đã hoàn thành 8", steps: "Bấm Hủy đơn, nhập mật mã và lý do", expect: "Kho về 10, đơn giao Đã hủy, không có đơn bán" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); await xong(s, t, "pk1"); const p = await app(page, t.own); await mo(p, "Có 1 đơn giao");
  await p.run(async () => { await T.sel('[data-gha="cancel"]'); await T.asks(3, 500); await T.toast(/Đã hủy đơn/); });
  eq([st(s)["Đen__S"], s.list("delis")[0].st, s.list("moves").filter((m) => m.type === "out").length], [10, "cancel", 0], "kho, trạng thái, đơn bán");
});

tc("DG-05", "CR-012 nghiệm thu 6", "Cao", "Phiếu đi chi nhánh: người giao hoàn thành thì thành phiếu chuyển hàng chờ chi nhánh duyệt, chủ shop không phải xác nhận thêm", { ...O, given: "Phiếu sắp hàng 10 cái sang Q1", steps: "Người giao hoàn thành 8", expect: "Kho 2, một phiếu chuyển 8 cái chờ chi nhánh duyệt, không có thanh đơn giao; Cần kiểm tra không báo lệch" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t, { partner: "", br: "b1" }); await xong(s, t, "pk1"); const p = await app(page, t.own);
  eq(s.list("transfers").map((x) => [x.br, x.st, x.lines.map((l) => l.qty)]), [["b1", "wait_br", [8]]], "phiếu chuyển");
  eq([st(s)["Đen__S"], s.list("picks")[0].status, s.list("delis")[0].st], [2, "done", "done"], "kho, phiếu, đơn giao");
  await p.run(async () => { __ev("show('home')"); await T.sl(500); if (T.q("#kpxgiao")) throw new Error("có thanh đơn giao"); });
});

tc("DG-06", "CR-012 A5", "Cao", "Bán vào hàng đang giữ cho đơn giao thì cảnh báo; phiếu đang chờ xác nhận không bán, sửa, xóa được ở chỗ khác", { ...O, given: "Đen S còn 10, đang giữ 10 cho đơn giao", steps: "Hỏi bán 3 cái Đen S; rồi người giao hoàn thành, mở phiếu sắp hàng", expect: "Có câu hỏi hàng đang giữ. Phiếu sắp hàng chỉ còn nút Mở đơn giao" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); const p = await app(page, t.own);
  await p.run(() => T.until(() => __ev("kpGh.live('pk1')"), 5000, "đơn giao ở app"));
  const q = await p.run(async () => { const r = kpGh.saleOk({}, [{ code: "AO-01", color: "Đen", size: "S", qty: 3 }]); const o = await T.until(() => T.qa("body *").find((e) => /đang giữ cho đơn giao/.test(e.textContent) && e.children.length < 40 && e.querySelector("button")), 3000, "câu hỏi"); const x = T.n(o); T.qa("button").find((b) => T.n(b) === "Vẫn bán").click(); return [x, await r, await kpGh.saleOk({}, [{ code: "AO-01", color: "Đen", size: "M", qty: 3 }])]; });
  has(q[0], /còn 10, giữ 10, bán 3/, "số"); eq(q.slice(1), [true, true], "vẫn bán được, size khác không hỏi");
  await xong(s, t, "pk1");
  const b = await p.run(async () => { await T.until(() => __ev("kpGh.locked('pk1')"), 5000, "khóa"); __ev("viewPick(PK.find(k=>k.id==='pk1'))"); await T.until(() => T.q("#sh [data-ghopen]"), 4000, "nút Mở đơn giao"); return ["pkconv", "pked", "pkdel"].map((k) => T.qa(`#sh [data-${k}]`).length); });
  eq(b, [0, 0, 0], "nút bán, sửa, xóa");
  for (const [u, d] of [["/api/set", { c: "picks", id: "pk1", data: { status: "done" } }], ["/api/delete", { c: "picks", id: "pk1" }]]) yes([409, 428].includes((await s.post(u, d, t.own)).status), u + " không bị chặn");
});

tc("DG-07", "CR-012 A3, nghiệm thu 8, E", "Cao", "Giao, đổi người ở phiếu sắp hàng cũ; người giao khác và người không có quyền bị server từ chối", { ...O, given: "Hai người giao, một nhân viên không có quyền xác nhận", steps: "Mở phiếu sắp hàng, chọn Tuấn rồi đổi Hải; Tuấn gửi lệnh hoàn thành; Hải tự gửi xác nhận cuối; nhân viên gửi xác nhận", expect: "Đơn theo người mới; mọi lệnh sai người đều 403" }, async ({ s, page }) => {
  const t = await team(s, 2), nv = await mkAcc(s.base, t.own, { user: "nv", name: "Nhân viên", role: "sales", rights: only("s_out", "k_view") });
  eq((await s.post("/api/set", { c: "picks", id: "pk1", data: { partner: "k1", br: "", reason: "store", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 5 }], status: "open", by: "x", at: Date.now() } }, t.own)).status, 200, "phiếu cũ");
  const p = await app(page, t.own);
  for (const [uid, ten] of [[t.g.uid, "Tuấn giao"], [t.g2.uid, "Hải giao"]]) {
    await p.run(async (uid) => { await T.until(() => __ev("PK.length===1"), 5000, "phiếu"); __ev("viewPick(PK[0])"); const e = await T.until(() => T.q("#sh [data-kpgh] select"), 5000, "ô người giao"); e.value = uid; e.dispatchEvent(new Event("change", { bubbles: true })); await T.toast(/Đã giao cho/); await T.sl(600); }, uid);
    eq(s.list("delis").map((d) => [d.toName, d.st]), [[ten, "todo"]], "đơn giao");
  }
  const L = [{ code: "AO-01", color: "Đen", size: "S", qty: 5 }];
  eq((await s.post("/api/viec/giao", { a: "done", id: "pk1", v: v(s, "pk1"), lines: L }, t.g.cookie)).status, 403, "người giao cũ");
  eq((await s.post("/api/viec/giao", { a: "done", id: "pk1", v: v(s, "pk1"), lines: L }, t.g2.cookie)).status, 200, "người giao mới");
  const c = { a: "confirm", id: "pk1", st: "wait", units: { "AO-01|Đen|S": 100000 }, paid: 0 };
  eq([(await s.post("/api/giao", c, t.g2.cookie)).status, (await s.post("/api/giao", c, nv.cookie)).status], [403, 403], "tự xác nhận, không có quyền");
});

tc("DG-08", "CR-012 nghiệm thu 9", "Cao", "Hai máy cùng xác nhận một đơn: chỉ có một đơn bán", { ...O, given: "Đơn chờ xác nhận mở ở hai máy", steps: "Cùng gửi xác nhận", expect: "Một lần được, một lần báo đơn vừa xử lý; một đơn bán" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); await xong(s, t, "pk1"); const c = { a: "confirm", id: "pk1", st: "wait", units: { "AO-01|Đen|S": 180000 }, paid: 0 };
  const r = await Promise.all([s.post("/api/giao", c, t.own), s.post("/api/giao", c, t.own)]);
  eq([r.map((x) => x.status).sort(), s.list("moves").filter((m) => m.type === "out").length], [[200, 409], 1], "kết quả, số đơn bán");
  const p = await app(page, t.own); await p.run(async () => { kpGh.open("pk1"); await T.until(() => /Hoàn tất/.test(T.text("#kpgh")), 4000, "hoàn tất"); if (!T.q('[data-gha="mv"]')) throw new Error("thiếu nút Xem hóa đơn"); });
});

tc("DG-09", "CR-012 C4", "Cao", "Đơn của khách lẻ: khách trả điền sẵn đủ tiền, trả thiếu thì không xác nhận được; không đồng ý hủy thì giao người khác", { ...O, given: "Đơn khách lẻ 10 cái, người giao xin hủy", steps: "Không đồng ý, giao Hải; Hải giao 8; chủ shop sửa khách trả thiếu rồi Trả đủ, chuyển khoản, xác nhận", expect: "Đơn sang Hải; thiếu tiền thì báo; xong có đơn bán và phiếu thu chuyển khoản đủ tiền" }, async ({ s, page }) => {
  const t = await team(s, 2); await pick(s, t, { partner: "" }); await huy(s, t, "pk1"); const p = await app(page, t.own); await mo(p, "1 đơn xin hủy");
  await p.run(async (uid) => { window.__pinTay = 1; await T.sel('[data-gha="refuse"]'); const e = await T.until(() => T.q("#kpgh-r"), 3000, "ô người giao"); e.value = uid; await T.sel("#kpxwhy [data-ok]"); await T.toast(/quay lại máy người giao/); }, t.g2.uid);
  eq(s.list("delis").map((d) => [d.toName, d.st]), [["Hải giao", "todo"]], "người giao mới");
  await xong(s, { g: t.g2 }, "pk1"); await p.run(() => T.until(() => __ev("kpGh.locked('pk1')"), 5000, "chờ xác nhận")); await mo(p, "Có 1 đơn giao");
  const r = await p.run(async () => { T.set(T.q("[data-ghu]"), 200000); await T.sl(100); const d = T.q("#kpgh-pd").value; T.set("#kpgh-pd", 1000); await T.sel('[data-gha="confirm"]'); await T.toast(/Khách lẻ phải trả đủ/); await T.sel('[data-gha="full"]'); await T.sel('[data-ghm="transfer"]'); await T.sel('[data-gha="confirm"]'); await T.asks(1, 400); await T.toast(/thành đơn bán/); return d; });
  eq([r, s.list("payments").map((x) => [x.amount, x.method])], ["1.600.000", [[1600000, "transfer"]]], "điền sẵn, phiếu thu");
});

tc("DG-10", "CR-012 nghiệm thu 11", "Vừa", "Điện thoại 360: trang việc và màn xác nhận không tràn ngang, ô nhập đủ to", { ...O, given: "Màn rộng 360", steps: "Người giao mở đơn; chủ shop mở đơn chờ xác nhận", expect: "Không tràn ngang, ô cao từ 40px" }, async ({ s, page }) => {
  const t = await team(s); await pick(s, t); const a = await viec(page, t.g.cookie), V = { width: 360, height: 780, deviceScaleFactor: 1, mobile: true }; await a.vp(V);
  const f = await a.run(async () => { await T.sel('[data-a="gopen"]'); await T.until(() => T.q(".gh input"), 3000, "ô số"); return [document.documentElement.scrollWidth - innerWidth, T.q(".gh input").getBoundingClientRect().height]; });
  yes(f[0] <= 0 && f[1] >= 40, "trang việc: " + f);
  if (process.env.SHOT) await a.shot(process.env.SHOT + "/dg-viec.png");
  await xong(s, t, "pk1"); const p = await app(page, t.own); await p.vp(V); await mo(p, "Có 1 đơn giao");
  const g = await p.run(() => { const e = document.querySelector("#kpgh .wrapx"); return [document.documentElement.scrollWidth - innerWidth, e.scrollWidth - e.clientWidth, T.q("[data-ghu]").getBoundingClientRect().height]; });
  if (process.env.SHOT) await p.shot(process.env.SHOT + "/dg-xacnhan.png");
  yes(g[0] <= 0 && g[1] <= 0 && g[2] >= 40, "màn xác nhận: " + g);
});
