// CR-042: Nhân viên giao phải chọn khách hoặc chi nhánh nhận hàng; người duyệt chỉ còn xem giá, ghi được chi phí phát sinh (shop chịu)
import { tc, eq, has, yes, base, stock as st } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => {
  const d = base();
  d.branches = { b1: { name: "Quận 1", createdAt: 1 } };
  d.partners = { ...d.partners, hoa: { kind: "customer", name: "Chị Hoà", phone: "0912345678", createdAt: 5 }, kb: { kind: "customer", name: "Hoà chi nhánh", branch: "b1", createdAt: 6 } };
  d.carriers = { xt: { name: "Xe Tùng", at: 1 } };
  d.moves = { ...(d.moves || {}), cu: { type: "out", reason: "store", partner: "hoa", restock: null, note: "", by: "x", byName: "x", at: 1000, lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 150000, cost: 0 }] } };
  return d;
};
async function team(s) { const { own } = await shop(s, null, SEED()); return { own, g: await mkAcc(s.base, own, { user: "giao1", name: "Bạn giao1", role: "ship" }) }; }
const viec = async (page, ck) => { const a = await page({ raw: true, cookie: ck }); await a.goto(); await a.run(async () => { await T.until(() => T.q('[data-tab="pk"]'), 6000, "trang việc"); await T.sel('[data-tab="pk"]'); }); return a; };
const app = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!PA.hoa&&Object.keys(BRS).length>0"), 8000, "app")); return p; };
const lay = async (s, p, ck) => (await fetch(s.base + p, { headers: { cookie: ck } })).json();
const moi = (s, t, o = {}) => s.post("/api/viec/pick", { a: "new", reason: "store", partner: "hoa", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2 }], ...o }, t.g.cookie);
const them = (a) => a.run(async () => { T.set(await T.until(() => T.q('[data-k="pq"]'), 4000, "ô mã"), "ao 01"); await T.sel('[data-a="add"][data-code="AO-01"]'); T.set(await T.until(() => T.q(`[data-k='${JSON.stringify(["n", "AO-01", "Đen__S"])}']`), 3000, "ô số"), "2"); });
const duyet = (p, id) => p.run(async (id) => { await T.until(() => __ev(`PK.some(k=>k.id==='${id}')`), 6000, "phiếu ở app"); __ev(`viewPick(PK.find(k=>k.id==='${id}'))`); await T.sel("#sh [data-pkconv]"); await T.sl(400); }, id);
const tien = (p) => p.ev("(()=>{const v=vtData();return {tq:v.tq,chi:CAPS.filter(x=>x.kind==='exp').reduce((a,x)=>a+(+x.amount||0),0)}})()");

tc("KG-01", "CR-042 nghiệm thu 1, 2, 5", "Cao", "Chưa chọn khách thì không gửi được phiếu; tìm khách không dấu và theo số điện thoại; không thấy khách riêng của chi nhánh", { ...O, given: "Có Chị Hoà (0912345678) ở cửa hàng chính, Hoà chi nhánh là khách riêng của Quận 1", steps: "Lập phiếu không chọn khách, Lưu; gõ “hoa”; gõ “2345”; chọn Chị Hoà, Lưu", expect: "Lần đầu báo chọn khách; “hoa” chỉ ra Chị Hoà; số điện thoại cũng ra; phiếu lưu đúng khách; dữ liệu trang việc không có giá, công nợ" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  await a.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await a.run(() => T.sel('[data-a="pknew"]')); await them(a);
  const e = await a.run(async () => { await T.sel('[data-a="save"]'); await T.sl(300); return T.text(".e"); });
  has(e, /Chọn khách nhận hàng/, "câu báo"); eq(s.list("picks").length, 0, "chưa có phiếu");
  eq((await moi(s, t, { partner: "" })).status, 400, "server chặn thiếu khách"); eq((await moi(s, t, { partner: "kb" })).status, 400, "server chặn khách chi nhánh");
  const r = await a.run(async () => { const f = async (v) => { T.set(T.q('[data-k="kq"]'), v); await T.sl(100); return T.qa('[data-a="kh"]').map((x) => T.n(x)); }; return [await f("hoa"), await f("2345")]; });
  eq(r, [["Chị Hoà 0912345678"], ["Chị Hoà 0912345678"]], "kết quả tìm");
  yes((await a.run(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "tràn ngang");
  await a.run(async () => { await T.sel('[data-a="kh"][data-v="hoa"]'); await T.sel('[data-a="save"]'); await T.until(() => /Chờ duyệt/.test(T.text("main")), 5000, "đã lưu"); });
  eq(s.list("picks").map((k) => [k.partner, k.br, k.lines[0].qty]), [["hoa", "", 2]], "phiếu");
  const j = JSON.stringify((await lay(s, "/api/viec", t.g.cookie))); yes(!/150000|unit|price|cost|open(ing)?Debt|"kb"/.test(j), "lộ giá hoặc khách chi nhánh");
});
tc("KG-02", "CR-042 nghiệm thu 3; câu 2", "Cao", "Người duyệt thấy sẵn khách và giá gần nhất, ghi chi phí phát sinh 30.000: vào chi phí shop, không cộng nợ khách", { ...O, given: "Chị Hoà từng mua AO-01 giá 150.000; phiếu sắp hàng 2 cái", steps: "Chuyển thành phiếu bán → Tiếp tục → chi phí 30.000 “bốc xếp” → xác nhận", expect: "Khách, giá 150.000 điền sẵn; đơn 300.000, khách nợ 300.000; chi phí +30.000, Tồn quỹ −30.000" }, async ({ s, page }) => {
  const t = await team(s), id = (await moi(s, t)).body.id, p = await app(page, t.own), v0 = await tien(p);
  await duyet(p, id);
  const r = await p.run(async () => {
    await T.sel("#psave"); await T.until(() => T.q("#kpex-f"), 4000, "ô chi phí"); const o = [T.q('#sh [data-f="unit"]').value, /Chị Hoà/.test(T.text("#sh"))];
    T.set("#kpex-f", "30000"); T.set("#kpex-n", "bốc xếp"); await T.sl(100); o.push(T.text("#kpex-st"));
    await T.sel("#sh [data-ok]"); await T.sl(400); await T.sel("#sh [data-done]"); await T.asks(2, 400); await T.until(() => __ev("CAPS.some(x=>x.trip)"), 6000, "khoản chi"); return o;
  });
  eq(r.slice(0, 2), ["150.000", true], "giá, khách điền sẵn"); has(r[2], /30\.000 đ vào chi phí của shop, không cộng vào tiền khách nợ\. Đã trả đủ/, "giải thích");
  const m = s.list("moves").find((x) => x.type === "out" && x.at > 2000), v1 = await tien(p);
  eq([m.partner, m.lines[0].unit, m.lines[0].qty, s.list("picks")[0].status], ["hoa", 150000, 2, "done"], "đơn bán");
  eq(s.list("capital").filter((x) => x.trip).map((x) => [x.amount, x.paid, x.trip === "mv-" + m.id, /^bốc xếp/.test(x.note)]), [[30000, true, true, true]], "khoản chi");
  eq([v1.chi - v0.chi, v1.tq - v0.tq], [30000, -30000], "chi phí, tồn quỹ"); eq(s.list("payments").length, 0, "không tự ghi thu tiền");
});
tc("KG-03", "CR-042 câu 2", "Cao", "Chi phí phát sinh chưa trả thì phải chọn đơn vị nhận tiền, ghi nợ đơn vị đó", { ...O, given: "Phiếu sắp hàng của Chị Hoà", steps: "Duyệt, chi phí 40.000, Chưa trả, Tiếp; chọn Xe Tùng rồi xác nhận", expect: "Lần đầu báo chọn đơn vị; sau đó nợ Xe Tùng 40.000, Tồn quỹ không đổi" }, async ({ s, page }) => {
  const t = await team(s), id = (await moi(s, t)).body.id, p = await app(page, t.own), v0 = await tien(p); await duyet(p, id);
  await p.run(async () => {
    await T.sel("#psave"); await T.until(() => T.q("#kpex-f"), 4000, "ô chi phí"); T.set("#kpex-f", "40000"); await T.sl(50); await T.sel("[data-kpex0]"); await T.sel("#sh [data-ok]"); await T.toast(/chọn đơn vị vận chuyển/);
    await T.sel("[data-kpexp]"); await T.sel('[data-kpvcto="xt"]'); await T.sl(150); await T.sel("#sh [data-ok]"); await T.sl(400); await T.sel("#sh [data-done]"); await T.asks(2, 400); await T.until(() => __ev("CAPS.some(x=>x.trip)"), 6000, "khoản chi");
  });
  const v1 = await tien(p); eq([v1.chi - v0.chi, v1.tq - v0.tq, await p.ev("kpVc.stat('xt').owe")], [40000, 0, 40000], "chi phí, tồn quỹ, nợ Xe Tùng");
});
tc("KG-04", "CR-042 câu 1", "Cao", "Chở sang chi nhánh: chọn chi nhánh làm nơi nhận, người duyệt chuyển hàng như phiếu chuyển chi nhánh", { ...O, given: "Chi nhánh Quận 1", steps: "Nhân viên giao tìm “quan 1”, chọn, 2 cái, Lưu; chủ shop bấm Chuyển hàng sang chi nhánh, lưu", expect: "Phiếu ghi chi nhánh, không hỏi kênh bán; thành phiếu chuyển 2 cái chờ chi nhánh nhận; trang việc ghi Đã chuyển hàng" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  const k = await a.run(async () => { await T.sel('[data-a="pknew"]'); T.set(await T.until(() => T.q('[data-k="kq"]'), 3000, "ô khách"), "quan 1"); await T.sl(100); await T.sel('[data-a="kh"][data-v="b1"]'); return !!T.q('[data-a="kenh"]'); });
  eq(k, false, "không hỏi kênh bán"); await them(a); await a.run(async () => { await T.sel('[data-a="save"]'); await T.until(() => /Chuyển chi nhánh/.test(T.text("main")), 5000, "đã lưu"); });
  const pk = s.list("picks")[0]; eq([pk.br, pk.partner], ["b1", ""], "phiếu");
  const p = await app(page, t.own); await duyet(p, pk.id);
  await p.run(async () => { await T.until(() => T.q("#sh [data-bsok]"), 4000, "phiếu chuyển"); await T.sel("#sh [data-bsok]"); await T.asks(2, 400); });
  await p.run(() => T.until(() => __ev("PK[0]?.status==='done'"), 6000, "phiếu xong"));
  eq(s.list("transfers").map((x) => [x.br, x.st, x.lines.map((l) => l.qty)]), [["b1", "wait_br", [2]]], "phiếu chuyển"); eq(st(s)["Đen__S"], 8, "kho");
  await a.run(() => T.until(() => /Đã chuyển hàng/.test(T.text("main")), 5000, "nhãn trang việc"));
});
tc("KG-05", "CR-042, CR-027 (việc nhỏ)", "Cao", "Nhân viên giao sửa phiếu đúng lúc người duyệt đang mở: báo và không bán theo số cũ", { ...O, given: "Chủ shop đang duyệt phiếu 2 cái", steps: "Nhân viên giao sửa thành 5 cái; chủ shop bấm xác nhận", expect: "Báo “vừa sửa phiếu sắp hàng này”, không có đơn bán, kho không đổi" }, async ({ s, page }) => {
  const t = await team(s), id = (await moi(s, t)).body.id, p = await app(page, t.own); await duyet(p, id);
  await p.run(async () => { await T.sel("#psave"); await T.until(() => T.q("#kpex-f"), 4000, "phiếu bán"); await T.sel("#sh [data-ok]"); await T.sl(400); });
  eq((await moi(s, t, { a: "edit", id, lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 5 }] })).status, 200, "sửa");
  await p.run(async () => { await T.until(() => __ev("PK[0].lines[0].qty===5"), 5000, "app nhận bản sửa"); await T.sel("#sh [data-done]"); await T.toast(/vừa sửa phiếu sắp hàng này/); });
  eq([s.list("moves").filter((m) => m.type === "out").length, st(s)["Đen__S"], s.list("picks")[0].status], [1, 10, "open"], "đơn bán (chỉ đơn cũ), kho, phiếu");
});
tc("KG-06", "CR-042 câu 2, CR-012", "Cao", "Đơn đã giao cho người đi giao: lúc xác nhận cuối cũng ghi được chi phí phát sinh", { ...O, given: "Phiếu của Chị Hoà giao cho Bạn giao1, đã giao xong 2 cái", steps: "Chủ shop mở đơn giao, chi phí 25.000, Xác nhận", expect: "Đơn bán 300.000 và một khoản chi 25.000 đã trả" }, async ({ s, page }) => {
  const t = await team(s), id = (await moi(s, t)).body.id;
  eq((await s.post("/api/giao", { a: "assign", id, uid: t.g.uid }, t.own)).status, 200, "giao việc");
  const d = (await lay(s, "/api/viec", t.g.cookie)).giao[0]; eq((await s.post("/api/viec/giao", { a: "done", id, v: d.v, lines: d.lines.map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.need })) }, t.g.cookie)).status, 200, "giao xong");
  const p = await app(page, t.own);
  const g = await p.run(async (id) => { await T.until(() => __ev(`kpGh.locked('${id}')`), 6000, "đơn"); __ev(`kpGh.open('${id}')`); await T.until(() => T.q("#kpex-f"), 4000, "ô chi phí"); const g = T.q("[data-ghu]").value; T.set("#kpex-f", "25000"); await T.sl(50); await T.sel('[data-gha="confirm"]'); await T.asks(1, 400); await T.toast(/thành đơn bán/); return g; }, id);
  eq(g, "150.000", "giá điền sẵn"); eq(s.list("capital").filter((x) => x.trip).map((x) => [x.amount, x.paid]), [[25000, true]], "khoản chi");
});
