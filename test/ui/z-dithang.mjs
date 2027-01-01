// Phiếu đi chi nhánh chuyển thẳng, không chờ duyệt lần đầu (CR-123)
import { tc, eq, has, yes, base, stock as st } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";

const O = { ...ON, raw: true, ms: 90000 }, S = "Đen__S";
const SEED = (app = {}) => ({ ...base({ [S]: 20 }), settings: { app } });
async function mo({ s, page }, app, giao) {
  const { own, nv, uid } = await shop(s, SALES, SEED(app));
  for (const [id, n, staff] of [["b1", "Quận 1", [uid]], ["b2", "Quận 2", []]]) await s.post("/api/set", { c: "branches", id, data: { name: n, staff, at: 1 } }, own);
  const g = giao ? await mkAcc(s.base, own, { user: "giao1", name: "Tuấn giao", role: "ship" }) : null;
  const p = await page({ cookie: own }); await p.run(() => T.until(() => __ev("permReady&&loaded&&!!BRS.b2&&!!P['AO-01']") && window.kpXf, 9000, "app"));
  return { own, nv, g, p };
}
const tro = (p, br, q = 10, xong = true) => p.run(async (br, q, xong) => {
  __ev("close();0"); __ev("shEdit(null)"); await T.sl(400); __ev(`SHIP.tp='';SHIP.tb='${br}'`); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), q); await T.sel("#psave");
  await T.until(() => T.q("#sh [data-shok]"), 4000, "hộp lưu"); await T.sl(300); const t = T.text("#sh"); if (xong) { await T.sel("#sh [data-shok]"); await T.sl(1500); } return t;
}, br, q, xong);
const tt = (s) => s.list("transfers").map((x) => [x.br, x.st, x.lines.reduce((a, l) => a + l.qty, 0)]).sort();

tc("DTH-01", "CR-123", "Cao", "Bật công tắc ở Cài đặt rồi lưu phiếu trở hàng cho chi nhánh: chi nhánh thấy ngay, kho tổng đã trừ", { ...O, given: "Kho 20 cái; hai công tắc đang tắt", steps: "Lưu phiếu 4 cái cho Quận 1; vào Cài đặt chọn Có ở Trở hàng, Lưu; lưu phiếu 10 cái", expect: "Phiếu đầu nằm chờ; phiếu sau tới Quận 1, kho còn 10, máy chi nhánh có đơn cần duyệt" }, async (c) => {
  const { s, page } = c, { nv, p } = await mo(c, {});
  yes(!/đi thẳng/.test(await tro(p, "b1", 4)), "tắt: không có dòng báo"); eq([tt(s), st(s)[S], s.list("ships")[0].status], [[], 20, "open"], "tắt thì chờ");
  await p.run(async () => { __ev("close();0"); __ev("openSettings()"); const d = await T.until(() => document.querySelector("#setw #kpdi"), 5000, "mục trong Cài đặt"); if (d.open) throw new Error("mặc định phải gập"); d.querySelector("summary").click(); await T.sl(200); });
  eq(await p.run(() => T.qa('#kpdi [data-dith][aria-pressed="true"]').map((b) => b.dataset.dith)), ["goShip|0", "goPick|0"], "mặc định Không");
  const rong = await p.run(async () => { T.q('#kpdi [data-dith="goShip|1"]').click(); await T.sl(200); const d = document.querySelector("#kpdi"); d.scrollIntoView({ block: "center" }); return [d.open, T.qa('#kpdi [data-dith][aria-pressed="true"]').map((b) => b.dataset.dith).join(), document.documentElement.scrollWidth <= innerWidth + 1]; });
  eq(rong, [true, "goShip|1,goPick|0", true], "chọn Có, mục còn mở, không tràn ngang"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/dt-caidat.png");
  await p.run(async () => { await T.sel("#setw [data-setok]"); await T.sl(800); }); eq([!!s.all("settings").app.goShip, !!s.all("settings").app.goPick], [true, false], "đã lưu"); eq(tt(s), [], "phiếu chờ từ trước không tự đi");
  has(await tro(p, "b1", 10), /đi thẳng tới Quận 1/, "dòng báo trong hộp lưu"); await p.run(() => T.toast(/Đã chuyển thẳng 10 cái tới Quận 1/)); if (process.env.SHOT) await p.shot(process.env.SHOT + "/dt-tro.png");
  eq([tt(s), st(s)[S]], [[["b1", "wait_br", 10]], 10], "phiếu chuyển, kho"); has(await p.run(() => T.text("#sh")), /10 sản phẩm · đã chuyển hàng/, "nhãn trong phiếu trở hàng"); eq(s.list("chat").filter((m) => /Phiếu trở hàng/.test(m.text)).length, 1, "phiếu đi thẳng không gửi tin nhờ chia");
  const q = await page({ cookie: nv }); await q.run(() => T.until(() => /1 đơn mới cần duyệt/.test(document.body.textContent), 9000, "chi nhánh có đơn"));
});
tc("DTH-02", "CR-123", "Cao", "Chia phiếu trở hàng cho khách và hai chi nhánh: phần chi nhánh đi thẳng, phần khách vẫn chờ bán", { ...O, given: "Công tắc Trở hàng bật, kho 20", steps: "Lưu phiếu 12 cái không chọn nơi nhận; chia Lan 3, Quận 1 4, Quận 2 5", expect: "Hai phiếu chuyển 4 và 5, kho 11, phiếu của Lan chờ bán" }, async (c) => {
  const { s } = c, { p } = await mo(c, { goShip: true }); await tro(p, "", 12); const id = s.list("ships")[0].id;
  await p.run(async (id) => { __ev("close();0"); __ev(`shView('${id}')`); await T.sel("#sh [data-shdist]"); __ev("window.__q=['k1','br:b1','br:b2'];shPickTo=async()=>__q.shift()"); for (const [u, q] of [["k1", 3], ["br:b1", 4], ["br:b2", 5]]) { await T.sel("#sh [data-sdadd]"); await T.sl(200); T.set(T.q(`#sh [data-sdq^="${u}|"]`), q); await T.sl(800); } await T.sel("#sh [data-sdok]"); await T.sl(1800); }, id);
  eq([tt(s), st(s)[S]], [[["b1", "wait_br", 4], ["b2", "wait_br", 5]], 11], "phiếu chuyển, kho"); eq(s.list("picks").filter((k) => k.status === "open").map((k) => [k.partner, k.lines[0].qty]), [["k1", 3]], "phiếu của khách"); eq(s.list("ships")[0].status, "done", "phiếu trở hàng chia hết");
  has(await p.run(() => T.toasts.map((x) => x.s).join("|")), /4 cái tới Quận 1, 5 cái tới Quận 2/, "báo gộp");
});
tc("DTH-03", "CR-123", "Cao", "Kho tổng không đủ: phiếu vẫn lưu, nằm chờ như cũ và báo rõ", { ...O, given: "Công tắc bật, kho 20", steps: "Lưu phiếu trở hàng 30 cái cho Quận 1", expect: "Báo chưa chuyển thẳng được, kho không đổi, phiếu chờ chia" }, async (c) => {
  const { s } = c, { p } = await mo(c, { goShip: true, goPick: true }); await tro(p, "b1", 30); await p.run(() => T.toast(/Chưa chuyển thẳng được.*Kho tổng không đủ/)); eq([tt(s), st(s)[S], s.list("ships")[0].status], [[], 20, "open"], "không đổi");
});
tc("DTH-04", "CR-123, CR-012", "Cao", "Shop có tài khoản giao hàng: đi chi nhánh không bắt buộc chọn người giao; chọn thì đi theo đơn giao", { ...O, given: "Một tài khoản giao hàng, công tắc bật", steps: "Lưu phiếu 5 cái không chọn ai; lưu phiếu 6 cái chọn Tuấn", expect: "Phiếu đầu tới chi nhánh ngay; phiếu sau là đơn giao, chưa trừ kho" }, async (c) => {
  const { s } = c, { p } = await mo(c, { goShip: true }, true); has(await tro(p, "b1", 5), /không bắt buộc/, "nhãn"); eq([tt(s), st(s)[S]], [[["b1", "wait_br", 5]], 15], "đi thẳng");
  await tro(p, "b1", 6, false); await p.run(async () => { const e = T.q("#kpgh-to"); T.set(e, e.options[1].value); await T.sel("#sh [data-shok]"); await T.sl(1500); }); eq([tt(s).length, st(s)[S], s.list("delis").map((d) => d.st)], [1, 15, ["todo"]], "đơn giao");
});
tc("DTH-05", "CR-123, CR-027", "Cao", "Nhân viên giao lập phiếu sắp hàng cho chi nhánh: bật thì tới chi nhánh ngay", { ...O, given: "Công tắc Phiếu sắp hàng bật", steps: "Trang việc: phiếu mới, chọn Quận 1, 2 cái, Lưu", expect: "Trang việc báo đã chuyển thẳng, phiếu ghi Đã chuyển hàng; kho 18" }, async (c) => {
  const { s, page } = c, { g } = await mo(c, { goPick: true }, true), a = await page({ raw: true, cookie: g.cookie }); await a.goto(); await a.run(() => T.until(() => T.q('[data-tab="kho"]'), 6000, "trang việc"));
  const r = await a.run(async () => { await T.sel('[data-tab="pk"]'); await T.sl(200); await T.sel('[data-a="pknew"]'); T.set(await T.until(() => T.q('[data-k="kq"]'), 3000, "ô khách"), "quan 1"); await T.sl(150); await T.sel('[data-a="kh"][data-v="b1"]');
    T.set(await T.until(() => T.q('[data-k="pq"]'), 3000, "ô mã"), "AO-01"); await T.sl(200); await T.sel('[data-a="add"]'); await T.sl(200); T.set(await T.until(() => T.q(`[data-k='${JSON.stringify(["n", "AO-01", "Đen__S"])}']`), 3000, "ô số"), "2"); await T.sel('[data-a="save"]'); await T.until(() => /Đã chuyển hàng/.test(T.text("main")), 6000, "nhãn"); return document.body.textContent; });
  has(r, /Đã chuyển thẳng 2 cái tới Quận 1/, "câu báo"); eq([tt(s), st(s)[S]], [[["b1", "wait_br", 2]], 18], "phiếu chuyển, kho");
});
